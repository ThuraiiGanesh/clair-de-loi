"""
opportunities.py — Opportunities portal API for Clair De Loi.

Students browse short-term opportunities (ages set in Admin -> Site content, 15-19 by default). Organisations submit
listings through a public form; each submission is saved as 'pending' and the
team is emailed at ADMIN_EMAIL. Staff approve, request changes or reject from
Admin -> Opportunities, and the organisation is emailed the outcome.

Email settings (Vercel -> Project -> Settings -> Environment Variables):
  MAIL_USERNAME      the Gmail address that sends mail, e.g. clairdeloisingapore@gmail.com
  MAIL_APP_PASSWORD  a Google "App password" for that account (not the normal password)
  ADMIN_EMAIL        where new submissions are announced (default clairdeloisingapore@gmail.com)
  SITE_URL           public address used in email links (default https://clair-de-loi-sg.vercel.app)
Without MAIL_USERNAME / MAIL_APP_PASSWORD, submissions are still saved and shown
in Admin; only the emails are skipped.
"""

import os
import re
import ssl
import html
import smtplib
from datetime import date, datetime, timedelta
from email.message import EmailMessage

from flask import request, jsonify, session

import site_content

ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'clairdeloisingapore@gmail.com')
SITE_URL = os.environ.get('SITE_URL', 'https://clair-de-loi-sg.vercel.app').rstrip('/')

TYPES = ['Internship', 'Work attachment', 'Job shadowing', 'Fellowship', 'Volunteering', 'Mentorship', 'Other']
INTERESTS = ['Law & Justice', 'Policy & Government', 'Social Impact', 'Media & Writing', 'Business & Finance',
             'Technology', 'Science & Health', 'Education & Arts']
MODES = ['On-site', 'Hybrid', 'Remote']
STATUSES = ['pending', 'published', 'changes_requested', 'rejected']
DURATION_KINDS = ['fixed', 'range', 'ongoing']

# Singapore UEN formats (format check only; staff confirm the entity on BizFile):
#   businesses  8 digits + letter          e.g. 53412345X
#   companies   year + 5 digits + letter   e.g. 201912345K
#   others      T/S/R + yy + 2 letters + 4 digits + letter   e.g. T16SS0123A
UEN_RE = re.compile(r'^(\d{8}[A-Z]|(18|19|20)\d{2}\d{5}[A-Z]|[TSR]\d{2}[A-Z]{2}\d{4}[A-Z])$')
EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')

LIMITS = {
    'title': 140, 'org_name': 160, 'uen': 12, 'org_type': 60, 'website': 300, 'contact_name': 140,
    'contact_email': 200, 'duration_text': 80, 'start_text': 80, 'apply_url': 500, 'location': 160,
    'allowance': 120, 'hours': 160, 'summary': 300, 'description': 6000, 'admin_note': 2000,
    'tasks': 2000, 'posting_url': 500, 'type_other': 60,
}

PUBLIC_FIELDS = ['id', 'ref', 'title', 'org_name', 'org_type', 'website', 'opp_type', 'interest', 'duration_kind',
                 'duration_min_weeks', 'duration_max_weeks', 'duration_text', 'start_text', 'deadline', 'apply_url',
                 'location', 'work_mode', 'age_min', 'age_max', 'allowance', 'hours', 'summary', 'description',
                 'created_at', 'uen_verified', 'uen', 'featured', 'places', 'tasks', 'posting_url', 'photo_urls', 'type_other']


def uen_valid(uen):
    return bool(UEN_RE.match((uen or '').strip().upper()))


def _s(data, key):
    return str(data.get(key) or '').strip()[:LIMITS.get(key, 500)]


def _num(v):
    try:
        f = float(v)
        return f if 0 <= f <= 520 else None
    except (TypeError, ValueError):
        return None


def clean_payload(data, staff=False, ages=(15, 19)):
    """Validate a submission or an admin edit. Returns (fields, errors)."""
    f, errors = {}, {}
    for k in LIMITS:
        f[k] = _s(data, k)
    f['uen'] = f['uen'].upper().replace(' ', '')
    f['opp_type'] = data.get('opp_type') if data.get('opp_type') in TYPES else ''
    f['interest'] = data.get('interest') if data.get('interest') in INTERESTS else ''
    f['work_mode'] = data.get('work_mode') if data.get('work_mode') in MODES else 'On-site'
    f['duration_kind'] = data.get('duration_kind') if data.get('duration_kind') in DURATION_KINDS else 'fixed'
    f['duration_min_weeks'] = _num(data.get('duration_min_weeks'))
    f['duration_max_weeks'] = _num(data.get('duration_max_weeks'))
    if f['duration_kind'] == 'ongoing':
        f['duration_min_weeks'] = f['duration_max_weeks'] = None
    elif f['duration_kind'] == 'fixed':
        f['duration_max_weeks'] = f['duration_min_weeks']
    try:
        lo, hi = ages
        f['age_min'] = max(10, min(30, int(data.get('age_min') or lo)))
        f['age_max'] = max(f['age_min'], min(30, int(data.get('age_max') or hi)))
        if not staff and (f['age_min'] < lo or f['age_max'] > hi):
            errors['age_min'] = f'Clair De Loi lists opportunities for students aged {lo} to {hi}.'
    except (TypeError, ValueError):
        errors['age_min'] = 'Ages must be whole numbers.'
    try:
        f['places'] = max(1, min(500, int(data.get('places')))) if str(data.get('places') or '').strip() else None
    except (TypeError, ValueError):
        f['places'] = None
    photos = data.get('photo_urls') or ''
    photos = photos if isinstance(photos, list) else str(photos).splitlines()
    f['photo_urls'] = '\n'.join(u.strip() for u in photos if re.match(r'^https://\S+$', u.strip()))[:1200]
    if f['posting_url'] and not re.match(r'^https?://', f['posting_url'], re.I):
        f['posting_url'] = 'https://' + f['posting_url']
    if staff:
        f['featured'] = bool(data.get('featured')) and str(data.get('featured')).lower() not in ('false', '0', 'no', '')
    d = _s(data, 'deadline')
    try:
        f['deadline'] = date.fromisoformat(d[:10]) if d else None
    except ValueError:
        errors['deadline'] = 'Use a valid date.'
        f['deadline'] = None

    for key, label in [('title', 'Title'), ('org_name', 'Registered name'), ('summary', 'Short summary')]:
        if not f[key]:
            errors[key] = f'{label} is required.'
    if not f['opp_type']:
        errors['opp_type'] = 'Choose the type of opportunity.'
    if f['opp_type'] == 'Other' and not f['type_other']:
        errors['opp_type'] = 'Tell us what kind of opportunity it is.'
    if f['opp_type'] != 'Other':
        f['type_other'] = ''
    if not f['interest']:
        errors['interest'] = 'Choose an area of interest.'
    if f['apply_url'] and not re.match(r'^https?://', f['apply_url'], re.I):
        f['apply_url'] = 'https://' + f['apply_url']
    if f['website'] and not re.match(r'^https?://', f['website'], re.I):
        f['website'] = 'https://' + f['website']
    if f['duration_kind'] != 'ongoing' and not f['duration_min_weeks']:
        errors['duration_min_weeks'] = 'Give the length of the placement.'
    if (f['duration_kind'] == 'range' and f['duration_max_weeks'] is not None
            and f['duration_min_weeks'] is not None and f['duration_max_weeks'] < f['duration_min_weeks']):
        errors['duration_max_weeks'] = 'The maximum must be longer than the minimum.'

    if not staff:  # organisations must give everything the team needs to review
        if not uen_valid(f['uen']):
            errors['uen'] = 'Enter a valid UEN, e.g. 201912345K or 53412345X.'
        if not EMAIL_RE.match(f['contact_email']):
            errors['contact_email'] = 'Enter a valid work email.'
        if not f['contact_name']:
            errors['contact_name'] = 'Tell us who to contact.'
        if not f['apply_url']:
            errors['apply_url'] = 'Add the link where students apply.'
        if not f['location']:
            errors['location'] = 'Add the workplace location.'
        if len(f['description'].split()) < 150:
            errors['description'] = 'Please describe the intern you are looking for in at least 150 words.'
        if f['deadline'] and f['deadline'] < date.today():
            errors['deadline'] = 'The deadline has already passed.'
        if not data.get('confirm'):
            errors['confirm'] = 'Please confirm the declaration.'
    return f, errors


def public_row(r):
    out = {k: r.get(k) for k in PUBLIC_FIELDS if k in r or k == 'uen_verified'}
    out['uen_verified'] = uen_valid(r.get('uen'))
    out['photo_urls'] = [u for u in (r.get('photo_urls') or '').split('\n') if u]
    for k in ('deadline', 'created_at'):
        if out.get(k) is not None and hasattr(out[k], 'isoformat'):
            out[k] = out[k].isoformat()
    return out


def admin_row(r):
    out = dict(r)
    for k in ('deadline', 'created_at', 'updated_at', 'reviewed_at'):
        if out.get(k) is not None and hasattr(out[k], 'isoformat'):
            out[k] = out[k].isoformat()
    out['uen_valid'] = uen_valid(out.get('uen'))
    out.pop('submitter_ip', None)
    return out


# ─── EMAIL ──────────────────────────────────────────────────────────
def send_mail(to, subject, html_body, text_body, reply_to=None):
    user = os.environ.get('MAIL_USERNAME', '').strip()
    pwd = os.environ.get('MAIL_APP_PASSWORD', '').replace(' ', '').strip()
    if not user or not pwd or not to:
        print(f'[mail] skipped (not configured): {subject}', flush=True)
        return False
    msg = EmailMessage()
    msg['Subject'] = subject
    msg['From'] = f'Clair De Loi Portal <{user}>'
    msg['To'] = to
    if reply_to:
        msg['Reply-To'] = reply_to
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype='html')
    try:
        with smtplib.SMTP_SSL('smtp.gmail.com', 465, context=ssl.create_default_context(), timeout=12) as s:
            s.login(user, pwd)
            s.send_message(msg)
        return True
    except Exception as e:  # never block a submission on email trouble
        print(f'[mail] failed: {e}', flush=True)
        return False


def _email_shell(inner):
    return f"""<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#1A1A1A">
<div style="display:flex;align-items:center;gap:10px;padding:18px 0;border-bottom:2px solid #BC1E22">
<span style="display:inline-block;width:32px;height:32px;border-radius:50%;background:#BC1E22;color:#fff;text-align:center;line-height:32px;font:600 13px Georgia,serif">CL</span>
<span style="font:600 18px Georgia,'Playfair Display',serif;margin-left:10px">Clair De Loi</span></div>{inner}
<p style="font-size:12px;color:#888;margin-top:28px">Clair De Loi Singapore · {html.escape(SITE_URL)}</p></div>"""


def _detail_table(r):
    rows = [('Organisation', r['org_name']), ('UEN', r['uen'] + ('' if uen_valid(r['uen']) else ' (format looks wrong)')),
            ('Type', f"{(r.get('type_other') or r['opp_type'])} · {r['duration_text'] or 'Ongoing'}"), ('Ages', f"{r['age_min']}–{r['age_max']}"),
            ('Location', f"{r['location']} ({r['work_mode']})"), ('Contact', f"{r['contact_name']} · {r['contact_email']}"),
            ('Deadline', r['deadline'].isoformat() if r.get('deadline') else 'Rolling'), ('Reference', r['ref'])]
    trs = ''.join(f'<tr><td style="padding:6px 14px 6px 0;color:#6F6660;white-space:nowrap">{html.escape(a)}</td>'
                  f'<td style="padding:6px 0">{html.escape(str(b))}</td></tr>' for a, b in rows)
    return f'<table style="width:100%;background:#F9F7F2;padding:12px 16px;font-size:14px;border-collapse:collapse">{trs}</table>'


def notify_admin_new(r):
    excerpt = ' '.join(r['description'].split()[:40]) + ('…' if len(r['description'].split()) > 40 else '')
    review = f'{SITE_URL}/#/admin/opportunities'
    inner = (f'<p style="font-size:15px">A new opportunity has been submitted and is awaiting review.</p>'
             f'<h2 style="font:500 22px Georgia,serif;margin:14px 0">{html.escape(r["title"])}</h2>{_detail_table(r)}'
             f'<p style="font-style:italic;color:#4A423D;font-size:14px">“{html.escape(excerpt)}”</p>'
             f'<p><a href="{review}" style="display:inline-block;background:#BC1E22;color:#fff;padding:12px 20px;text-decoration:none;font:600 13px Inter,Arial;letter-spacing:.1em;text-transform:uppercase">Review in Admin</a>'
             f' &nbsp; <a href="https://www.bizfile.gov.sg/" style="color:#8F1A1F">Check UEN on BizFile</a></p>')
    text = (f"New opportunity awaiting approval: {r['title']}\n\nOrganisation: {r['org_name']}\nUEN: {r['uen']}\n"
            f"Contact: {r['contact_name']} <{r['contact_email']}>\nReference: {r['ref']}\n\nReview: {review}\n")
    return send_mail(ADMIN_EMAIL, f"New opportunity awaiting approval: {r['title']}", _email_shell(inner), text,
                     reply_to=r['contact_email'])


def notify_org(r, kind, note=''):
    subjects = {
        'received': f"We received your opportunity: {r['title']} ({r['ref']})",
        'published': f"Your opportunity is now live: {r['title']}",
        'changes_requested': f"Changes requested for your opportunity: {r['title']}",
        'rejected': f"Update on your opportunity: {r['title']}",
    }
    bodies = {
        'received': 'Thank you for submitting an opportunity to Clair De Loi. Our team will check your UEN and review the description, usually within five working days. You will hear from us either way.',
        'published': f'Good news: your listing has been approved and is now visible to students at {SITE_URL}/#/opportunities until its deadline.',
        'changes_requested': 'Our team reviewed your listing and would like a few changes before it is published. Please reply to this email with the updated details.',
        'rejected': 'Thank you for your interest in working with Clair De Loi. After review, we are unable to publish this listing.',
    }
    note_html = (f'<div style="border-left:3px solid #BC1E22;padding:8px 14px;background:#F9F7F2;margin:12px 0">'
                 f'<b>Note from our team</b><br>{html.escape(note)}</div>') if note else ''
    inner = (f'<p style="font-size:15px">{bodies[kind]}</p>{note_html}{_detail_table(r)}'
             f'<p style="font-size:14px">Questions? Reply to this email or write to {html.escape(ADMIN_EMAIL)}.</p>')
    text = f"{bodies[kind]}\n\n{('Note from our team: ' + note + chr(10)) if note else ''}Reference: {r['ref']}\n"
    return send_mail(r['contact_email'], subjects[kind], _email_shell(inner), text, reply_to=ADMIN_EMAIL)


# ─── ROUTES ─────────────────────────────────────────────────────────
def register(app, get_db, fetchone, fetchall, execute, execute_returning, login_required):

    @app.route('/api/opportunities', methods=['GET'])
    def list_opportunities():
        conn = get_db()
        rows = fetchall(conn, """SELECT * FROM opportunities WHERE status = 'published'
                                 AND (deadline IS NULL OR deadline >= CURRENT_DATE - INTERVAL '30 days')
                                 ORDER BY created_at DESC""")
        return jsonify([public_row(r) for r in rows])

    @app.route('/api/opportunities/submit', methods=['POST'])
    def submit_opportunity():
        data = request.get_json(silent=True) or {}
        if data.get('company_fax'):  # honeypot field, invisible to people
            return jsonify({'success': True, 'ref': 'CDL-OP-0000'}), 200
        conn = get_db()
        f, errors = clean_payload(data, staff=False, ages=site_content.age_range(conn, fetchone))
        if errors:
            return jsonify({'error': 'Please check the highlighted fields.', 'fields': errors}), 400
        ip = (request.headers.get('X-Forwarded-For') or request.remote_addr or '').split(',')[0].strip()[:64]
        recent = fetchone(conn, """SELECT COUNT(*) AS n FROM opportunities
                                   WHERE (submitter_ip = %s OR contact_email = %s)
                                   AND created_at > NOW() - INTERVAL '1 hour'""", (ip, f['contact_email']))
        if recent and recent['n'] >= 5:
            return jsonify({'error': 'Too many submissions in the last hour. Please try again later.'}), 429
        cols = list(f.keys())
        new_id = execute_returning(conn, f"""INSERT INTO opportunities ({', '.join(cols)}, status, submitter_ip)
                                            VALUES ({', '.join(['%s'] * len(cols))}, 'pending', %s) RETURNING id""",
                                   tuple(f[c] for c in cols) + (ip,))
        ref = f'CDL-OP-{new_id:04d}'
        execute(conn, 'UPDATE opportunities SET ref = %s WHERE id = %s', (ref, new_id))
        conn.commit()
        row = fetchone(conn, 'SELECT * FROM opportunities WHERE id = %s', (new_id,))
        emailed = notify_admin_new(row)
        notify_org(row, 'received')
        return jsonify({'success': True, 'ref': ref, 'submitted_at': row['created_at'].isoformat(),
                        'admin_notified': emailed}), 201

    @app.route('/api/opportunities/admin', methods=['GET'])
    @login_required
    def admin_list_opportunities():
        rows = fetchall(get_db(), 'SELECT * FROM opportunities ORDER BY created_at DESC')
        return jsonify([admin_row(r) for r in rows])

    @app.route('/api/opportunities/admin/pending-count', methods=['GET'])
    @login_required
    def admin_pending_count():
        r = fetchone(get_db(), "SELECT COUNT(*) AS n FROM opportunities WHERE status = 'pending'")
        return jsonify({'pending': r['n'] if r else 0})

    @app.route('/api/opportunities/admin', methods=['POST'])
    @login_required
    def admin_create_opportunity():
        data = request.get_json(silent=True) or {}
        f, errors = clean_payload(data, staff=True, ages=site_content.age_range(get_db(), fetchone))
        if errors:
            return jsonify({'error': 'Please check the highlighted fields.', 'fields': errors}), 400
        conn = get_db()
        status = data.get('status') if data.get('status') in STATUSES else 'published'
        cols = list(f.keys())
        new_id = execute_returning(conn, f"""INSERT INTO opportunities ({', '.join(cols)}, status, reviewed_at)
                                            VALUES ({', '.join(['%s'] * len(cols))}, %s, NOW()) RETURNING id""",
                                   tuple(f[c] for c in cols) + (status,))
        execute(conn, 'UPDATE opportunities SET ref = %s WHERE id = %s', (f'CDL-OP-{new_id:04d}', new_id))
        conn.commit()
        return jsonify(admin_row(fetchone(conn, 'SELECT * FROM opportunities WHERE id = %s', (new_id,)))), 201

    @app.route('/api/opportunities/admin/<int:oid>', methods=['PUT'])
    @login_required
    def admin_update_opportunity(oid):
        conn = get_db()
        if not fetchone(conn, 'SELECT id FROM opportunities WHERE id = %s', (oid,)):
            return jsonify({'error': 'Not found'}), 404
        f, errors = clean_payload(request.get_json(silent=True) or {}, staff=True, ages=site_content.age_range(get_db(), fetchone))
        if errors:
            return jsonify({'error': 'Please check the highlighted fields.', 'fields': errors}), 400
        sets = ', '.join(f'{c} = %s' for c in f)
        execute(conn, f'UPDATE opportunities SET {sets}, updated_at = NOW() WHERE id = %s', tuple(f.values()) + (oid,))
        conn.commit()
        return jsonify(admin_row(fetchone(conn, 'SELECT * FROM opportunities WHERE id = %s', (oid,))))

    @app.route('/api/opportunities/admin/<int:oid>/status', methods=['POST'])
    @login_required
    def admin_set_status(oid):
        data = request.get_json(silent=True) or {}
        status = data.get('status')
        if status not in STATUSES:
            return jsonify({'error': 'Unknown status'}), 400
        note = str(data.get('note') or '').strip()[:2000]
        conn = get_db()
        row = fetchone(conn, 'SELECT * FROM opportunities WHERE id = %s', (oid,))
        if not row:
            return jsonify({'error': 'Not found'}), 404
        execute(conn, """UPDATE opportunities SET status = %s, admin_note = %s, reviewed_at = NOW(), updated_at = NOW()
                         WHERE id = %s""", (status, note, oid))
        conn.commit()
        row = fetchone(conn, 'SELECT * FROM opportunities WHERE id = %s', (oid,))
        emailed = False
        if data.get('notify', True) and status != 'pending' and row.get('contact_email'):
            emailed = notify_org(row, status, note)
        out = admin_row(row)
        out['org_notified'] = emailed
        return jsonify(out)

    @app.route('/api/opportunities/admin/<int:oid>', methods=['DELETE'])
    @login_required
    def admin_delete_opportunity(oid):
        conn = get_db()
        execute(conn, 'DELETE FROM opportunities WHERE id = %s', (oid,))
        conn.commit()
        return jsonify({'success': True})
