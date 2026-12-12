"""
site_content.py — text, age range and images that admins can edit from
Admin -> Site content, without touching the code.

Storage
  site_settings  one row per key; key 'content' holds a JSON object of overrides,
                 e.g. {"opp.hero_line2": "Available for students", "ages.min": 15}.
                 A key that is missing or empty falls back to the default in js/content.js.
  site_images    uploaded replacements for the site's pictures (hero, desk, stickers),
                 kept in the database because Vercel's file system is read-only.

Endpoints
  GET    /api/site-content                 public: overrides + image versions
  PUT    /api/admin/site-content           admin/editor: save overrides
  POST   /api/admin/site-images/<key>      admin/editor: upload a picture (JPEG, PNG or WebP, up to 2 MB)
  DELETE /api/admin/site-images/<key>      admin/editor: go back to the original picture
  GET    /api/site-images/<key>            public: the uploaded picture
"""

import json
import re
from datetime import datetime

from flask import request, jsonify, session, Response

KEY_RE = re.compile(r'^[a-z0-9_.-]{1,80}$')
MAX_TEXT = 4000
MAX_KEYS = 300
MAX_IMAGE = 2 * 1024 * 1024
DEFAULT_AGES = (15, 19)
AGE_FLOOR, AGE_CEIL = 10, 30

STICKERS = ['advocate', 'books', 'briefcase', 'gavel', 'ink', 'pen', 'robe', 'scales', 'scroll', 'solicitor',
            'stamp', 'tape', 'watch', 'wig']
IMAGE_KEYS = ['hero', 'desk'] + [f'sticker-{s}' for s in STICKERS]


def _sniff(data):
    """Return the image type from the file's first bytes, or None."""
    if data[:3] == b'\xff\xd8\xff':
        return 'image/jpeg'
    if data[:8] == b'\x89PNG\r\n\x1a\n':
        return 'image/png'
    if data[:4] == b'RIFF' and data[8:12] == b'WEBP':
        return 'image/webp'
    return None


def _can_edit():
    return (session.get('authenticated') and session.get('role') in ('admin', 'editor')
            and not session.get('must_change_pw'))


def load_overrides(conn, fetchone):
    row = fetchone(conn, "SELECT value FROM site_settings WHERE key = 'content'")
    if not row:
        return {}
    try:
        v = json.loads(row['value'])
        return v if isinstance(v, dict) else {}
    except (TypeError, ValueError):
        return {}


def age_range(conn, fetchone):
    """The site-wide age range (min, max) set in Admin -> Site content."""
    try:
        o = load_overrides(conn, fetchone)
        lo, hi = int(o.get('ages.min') or DEFAULT_AGES[0]), int(o.get('ages.max') or DEFAULT_AGES[1])
        if AGE_FLOOR <= lo <= hi <= AGE_CEIL:
            return lo, hi
    except Exception:  # table missing or bad value: fall back quietly
        try:
            conn.rollback()
        except Exception:
            pass
    return DEFAULT_AGES


def clean_overrides(data):
    if not isinstance(data, dict):
        return None, 'Content must be an object.'
    if len(data) > MAX_KEYS:
        return None, 'Too many fields.'
    out = {}
    for k, v in data.items():
        if not isinstance(k, str) or not KEY_RE.match(k):
            return None, f'Unknown field: {str(k)[:40]}'
        if v is None or (isinstance(v, str) and not v.strip()):
            continue  # empty = use the default
        if k in ('ages.min', 'ages.max'):
            try:
                v = int(v)
            except (TypeError, ValueError):
                return None, 'Ages must be whole numbers.'
        elif isinstance(v, (int, float, bool)):
            v = str(v)
        elif not isinstance(v, str):
            return None, f'{k} must be text.'
        if isinstance(v, str):
            v = v.replace('\r\n', '\n').strip()[:MAX_TEXT]
        out[k] = v
    lo, hi = out.get('ages.min', DEFAULT_AGES[0]), out.get('ages.max', DEFAULT_AGES[1])
    if not (AGE_FLOOR <= lo <= hi <= AGE_CEIL):
        return None, f'The age range must be between {AGE_FLOOR} and {AGE_CEIL}, youngest first.'
    return out, None


def register(app, get_db, fetchone, fetchall, execute):

    @app.route('/api/site-content', methods=['GET'])
    def site_content():
        conn = get_db()
        try:
            content = load_overrides(conn, fetchone)
            imgs = fetchall(conn, 'SELECT key, updated_at FROM site_images')
        except Exception:
            conn.rollback()
            content, imgs = {}, []
        images = {r['key']: int(r['updated_at'].timestamp()) for r in imgs}
        resp = jsonify({'content': content, 'images': images})
        resp.headers['Cache-Control'] = 'no-store'
        return resp

    @app.route('/api/admin/site-content', methods=['PUT'])
    def save_site_content():
        if not _can_edit():
            return jsonify({'error': 'Only admins and editors can change site content.'}), 403
        body = request.get_json(silent=True) or {}
        out, err = clean_overrides(body.get('content'))
        if err:
            return jsonify({'error': err}), 400
        conn = get_db()
        execute(conn, """INSERT INTO site_settings (key, value, updated_at) VALUES ('content', %s, NOW())
                         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()""",
                (json.dumps(out),))
        conn.commit()
        return jsonify({'success': True, 'content': out})

    @app.route('/api/admin/site-images/<key>', methods=['POST'])
    def upload_site_image(key):
        if not _can_edit():
            return jsonify({'error': 'Only admins and editors can change pictures.'}), 403
        if key not in IMAGE_KEYS:
            return jsonify({'error': 'Unknown picture.'}), 404
        f = request.files.get('file')
        if not f:
            return jsonify({'error': 'Choose a picture to upload.'}), 400
        data = f.read(MAX_IMAGE + 1)
        if len(data) > MAX_IMAGE:
            return jsonify({'error': 'Pictures must be 2 MB or smaller.'}), 413
        mime = _sniff(data)
        if not mime:
            return jsonify({'error': 'Use a JPEG, PNG or WebP picture.'}), 400
        conn = get_db()
        execute(conn, """INSERT INTO site_images (key, mime, data, updated_at) VALUES (%s, %s, %s, NOW())
                         ON CONFLICT (key) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data, updated_at = NOW()""",
                (key, mime, data))
        conn.commit()
        row = fetchone(conn, 'SELECT updated_at FROM site_images WHERE key = %s', (key,))
        return jsonify({'success': True, 'version': int(row['updated_at'].timestamp())})

    @app.route('/api/admin/site-images/<key>', methods=['DELETE'])
    def reset_site_image(key):
        if not _can_edit():
            return jsonify({'error': 'Only admins and editors can change pictures.'}), 403
        conn = get_db()
        execute(conn, 'DELETE FROM site_images WHERE key = %s', (key,))
        conn.commit()
        return jsonify({'success': True})

    @app.route('/api/site-images/<key>', methods=['GET'])
    def get_site_image(key):
        if key not in IMAGE_KEYS:
            return Response(status=404)
        row = fetchone(get_db(), 'SELECT mime, data FROM site_images WHERE key = %s', (key,))
        if not row:
            return Response(status=404)
        resp = Response(bytes(row['data']), mimetype=row['mime'])
        # the page asks for ?v=<upload time>, so a new upload gets a new address
        resp.headers['Cache-Control'] = 'public, max-age=31536000, immutable'
        resp.headers['X-Content-Type-Options'] = 'nosniff'
        return resp
