"""
app.py — Main Flask backend server for Clair De Loi Singapore.
"""

import os
import sqlite3
import urllib.request
import urllib.parse
import json
from datetime import datetime
from functools import wraps
from flask import (
    Flask, send_from_directory, request, jsonify, session, abort
)
from werkzeug.security import check_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, 'database.db')

app = Flask(__name__)
app.config['SECRET_KEY'] = 'change-me-in-env'

# Load environment variables if .env exists
env_path = os.path.join(BASE_DIR, '.env')
if os.path.exists(env_path):
    with open(env_path, 'r', encoding='utf-8') as f:
        for line in f:
            if '=' in line and not line.strip().startswith('#'):
                key, val = line.strip().split('=', 1)
                os.environ[key.strip()] = val.strip()

# Gemini Config
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY')
GEMINI_MODEL = 'gemini-2.5-flash'
GEMINI_ENDPOINT = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY or ''}"
print(f"DEBUG STARTUP: Loaded GEMINI_API_KEY={'Configured' if GEMINI_API_KEY else 'None'}...", flush=True)

# ─── DATABASE CONNECTION ───────────────────────────────────────────
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn

# ─── DECORATORS ────────────────────────────────────────────────────
def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not session.get('authenticated') or session.get('role') not in ('admin', 'editor', 'writer'):
            return jsonify({'error': 'Unauthorized access'}), 401
        return f(*args, **kwargs)
    return decorated_function

# ─── STATIC ROUTING ────────────────────────────────────────────────
@app.route('/')
def index():
    return send_from_directory(BASE_DIR, 'index.html')

@app.route('/js/<path:path>')
def send_js(path):
    return send_from_directory(os.path.join(BASE_DIR, 'js'), path)

@app.route('/styles/<path:path>')
def send_styles(path):
    return send_from_directory(os.path.join(BASE_DIR, 'styles'), path)

@app.route('/static/<path:path>')
def send_static(path):
    return send_from_directory(os.path.join(BASE_DIR, 'static'), path)

# ─── AUTHENTICATION API ────────────────────────────────────────────
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json or {}
    username = data.get('username', '').strip()
    email = data.get('email', '').strip()
    display_name = data.get('display_name', '').strip()
    password = data.get('password', '')

    if not username or not email or not display_name or not password:
        return jsonify({'error': 'All fields are required'}), 400

    if len(username) < 3:
        return jsonify({'error': 'Username must be at least 3 characters'}), 400
    if '@' not in email or '.' not in email:
        return jsonify({'error': 'Invalid email address'}), 400
    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400

    conn = get_db()
    try:
        existing = conn.execute(
            "SELECT id FROM users WHERE username = ? OR email = ?",
            (username, email)
        ).fetchone()
        if existing:
            conn.close()
            return jsonify({'error': 'Username or email already registered'}), 400

        from werkzeug.security import generate_password_hash
        pwd_hash = generate_password_hash(password, method='pbkdf2:sha256')
        
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO users (username, email, display_name, password_hash, role) VALUES (?, ?, ?, ?, 'user')",
            (username, email, display_name, pwd_hash)
        )
        conn.commit()
        new_id = cursor.lastrowid
        user = conn.execute("SELECT id, username, email, display_name, role FROM users WHERE id = ?", (new_id,)).fetchone()
        conn.close()
        return jsonify(dict(user)), 201
    except Exception as e:
        conn.close()
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json or {}
    username_or_email = data.get('username', '').strip()
    password = data.get('password', '')

    if not username_or_email or not password:
        return jsonify({'error': 'Missing credentials'}), 400

    conn = get_db()
    user = conn.execute(
        "SELECT * FROM users WHERE username = ? OR email = ?",
        (username_or_email, username_or_email)
    ).fetchone()
    conn.close()

    if user and check_password_hash(user['password_hash'], password):
        session['authenticated'] = True
        session['user_id'] = user['id']
        session['username'] = user['username']
        session['role'] = user['role']
        session['display_name'] = user['display_name']
        return jsonify({
            'success': True,
            'message': 'Logged in successfully',
            'role': user['role'],
            'display_name': user['display_name']
        })
    
    return jsonify({'error': 'Invalid credentials'}), 401

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'success': True, 'message': 'Logged out successfully'})

@app.route('/api/auth/check', methods=['GET'])
def check_auth():
    return jsonify({
        'authenticated': session.get('authenticated', False),
        'username': session.get('username'),
        'role': session.get('role'),
        'display_name': session.get('display_name')
    })

# ─── ARTICLES API ──────────────────────────────────────────────────
@app.route('/api/articles', methods=['GET'])
def get_articles():
    conn = get_db()
    local_date = datetime.now().strftime('%Y-%m-%d')
    articles = conn.execute(
        "SELECT * FROM articles WHERE is_published = 1 AND (published_date <= ? OR published_date IS NULL OR published_date = '') ORDER BY published_date DESC",
        (local_date,)
    ).fetchall()
    conn.close()
    return jsonify([dict(a) for a in articles])

@app.route('/api/articles/admin', methods=['GET'])
@login_required
def get_articles_admin():
    conn = get_db()
    articles = conn.execute(
        "SELECT * FROM articles ORDER BY created_at DESC"
    ).fetchall()
    conn.close()
    return jsonify([dict(a) for a in articles])

@app.route('/api/articles/<id>', methods=['GET'])
def get_article(id):
    conn = get_db()
    article = conn.execute("SELECT * FROM articles WHERE id = ?", (id,)).fetchone()
    conn.close()
    if not article:
        return jsonify({'error': 'Article not found'}), 404
    return jsonify(dict(article))

@app.route('/api/articles', methods=['POST'])
@login_required
def create_article():
    data = request.json or {}
    title = data.get('title', 'Untitled').strip()
    slug = data.get('slug', '').strip()
    excerpt = data.get('excerpt', '').strip()
    content = data.get('content', '').strip()
    category = data.get('category', 'news')
    cover_image_url = data.get('cover_image_url', '').strip()
    video_url = data.get('video_url', '').strip()
    instagram_link = data.get('instagram_link', '').strip()
    author = data.get('author', 'Clair De Loi').strip()
    is_featured = 1 if data.get('is_featured') else 0
    is_published = 1 if data.get('is_published') else 0
    published_date = data.get('published_date', datetime.now().strftime('%Y-%m-%d'))
    
    # Generate unique ID
    import time
    art_id = f"art-{int(time.time() * 1000)}"
    if not slug:
        slug = title.lower().replace(' ', '-').replace('/', '-')

    conn = get_db()
    
    # If this article is featured, un-feature other articles
    if is_featured:
        conn.execute("UPDATE articles SET is_featured = 0")
        
    conn.execute(
        """INSERT INTO articles (id, title, slug, excerpt, content, category, cover_image_url, video_url, instagram_link, author, is_featured, is_published, published_date, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (art_id, title, slug, excerpt, content, category, cover_image_url, video_url, instagram_link, author, is_featured, is_published, published_date, int(time.time() * 1000))
    )
    conn.commit()
    
    article = conn.execute("SELECT * FROM articles WHERE id = ?", (art_id,)).fetchone()
    conn.close()
    return jsonify(dict(article)), 211

@app.route('/api/articles/<id>', methods=['PUT'])
@login_required
def update_article(id):
    data = request.json or {}
    title = data.get('title', '').strip()
    excerpt = data.get('excerpt', '').strip()
    content = data.get('content', '').strip()
    category = data.get('category', 'news')
    cover_image_url = data.get('cover_image_url', '').strip()
    video_url = data.get('video_url', '').strip()
    instagram_link = data.get('instagram_link', '').strip()
    author = data.get('author', '').strip()
    is_featured = 1 if data.get('is_featured') else 0
    is_published = 1 if data.get('is_published') else 0
    published_date = data.get('published_date', '').strip()

    conn = get_db()
    
    # Verify article exists
    existing = conn.execute("SELECT id FROM articles WHERE id = ?", (id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Article not found'}), 404

    # If featured, un-feature all others
    if is_featured:
        conn.execute("UPDATE articles SET is_featured = 0 WHERE id != ?", (id,))

    slug = title.lower().replace(' ', '-').replace('/', '-')

    conn.execute(
        """UPDATE articles 
           SET title = ?, slug = ?, excerpt = ?, content = ?, category = ?, cover_image_url = ?, video_url = ?, instagram_link = ?, author = ?, is_featured = ?, is_published = ?, published_date = ?
           WHERE id = ?""",
        (title, slug, excerpt, content, category, cover_image_url, video_url, instagram_link, author, is_featured, is_published, published_date, id)
    )
    conn.commit()
    
    article = conn.execute("SELECT * FROM articles WHERE id = ?", (id,)).fetchone()
    conn.close()
    return jsonify(dict(article))

@app.route('/api/articles/<id>', methods=['DELETE'])
@login_required
def delete_article(id):
    conn = get_db()
    existing = conn.execute("SELECT id FROM articles WHERE id = ?", (id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Article not found'}), 404

    conn.execute("DELETE FROM articles WHERE id = ?", (id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Article deleted successfully'})

# ─── CONTACT SUBMISSIONS API ───────────────────────────────────────
@app.route('/api/contact', methods=['POST'])
def save_contact():
    data = request.json or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    subject = data.get('subject', '').strip()
    message = data.get('message', '').strip()

    if not name or not email or not message:
        return jsonify({'error': 'Name, email, and message are required'}), 400

    conn = get_db()
    conn.execute(
        "INSERT INTO contacts (name, email, subject, message) VALUES (?, ?, ?, ?)",
        (name, email, subject, message)
    )
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Contact message submitted successfully'})

@app.route('/api/contacts', methods=['GET'])
@login_required
def get_contacts():
    conn = get_db()
    messages = conn.execute("SELECT * FROM contacts ORDER BY created_at DESC").fetchall()
    conn.close()
    return jsonify([dict(m) for m in messages])

# ─── QUIZ API ──────────────────────────────────────────────────────
@app.route('/api/quiz', methods=['GET'])
def get_quiz_questions():
    difficulty = request.args.get('difficulty', 'medium')
    conn = get_db()
    questions = conn.execute(
        "SELECT * FROM quiz_questions WHERE difficulty = ? ORDER BY id",
        (difficulty,)
    ).fetchall()
    conn.close()
    result = []
    for q in questions:
        d = dict(q)
        d['options'] = json.loads(d['options']) if isinstance(d['options'], str) else d['options']
        result.append(d)
    return jsonify(result)

@app.route('/api/quiz/admin', methods=['GET'])
@login_required
def get_quiz_admin():
    conn = get_db()
    questions = conn.execute("SELECT * FROM quiz_questions ORDER BY difficulty, id").fetchall()
    conn.close()
    result = []
    for q in questions:
        d = dict(q)
        d['options'] = json.loads(d['options']) if isinstance(d['options'], str) else d['options']
        result.append(d)
    return jsonify(result)

@app.route('/api/quiz/admin', methods=['POST'])
@login_required
def create_quiz_question():
    data = request.json or {}
    text = data.get('text', '').strip()
    difficulty = data.get('difficulty', 'medium')
    explanation = data.get('explanation', '').strip()
    recommendation_article_id = data.get('recommendation_article_id', '').strip() or None
    options = data.get('options', [])
    correct_answer = data.get('correct_answer', 0)

    if not text or len(options) < 2:
        return jsonify({'error': 'Question text and at least 2 options are required'}), 400
    if difficulty not in ('easy', 'medium', 'hard'):
        return jsonify({'error': 'Difficulty must be easy, medium, or hard'}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        """INSERT INTO quiz_questions (text, difficulty, explanation, recommendation_article_id, options, correct_answer)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (text, difficulty, explanation, recommendation_article_id, json.dumps(options), correct_answer)
    )
    conn.commit()
    new_id = cursor.lastrowid
    question = conn.execute("SELECT * FROM quiz_questions WHERE id = ?", (new_id,)).fetchone()
    conn.close()
    d = dict(question)
    d['options'] = json.loads(d['options']) if isinstance(d['options'], str) else d['options']
    return jsonify(d), 201

@app.route('/api/quiz/admin/<int:id>', methods=['PUT'])
@login_required
def update_quiz_question(id):
    data = request.json or {}
    conn = get_db()
    existing = conn.execute("SELECT id FROM quiz_questions WHERE id = ?", (id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Question not found'}), 404

    text = data.get('text', '').strip()
    difficulty = data.get('difficulty', 'medium')
    explanation = data.get('explanation', '').strip()
    recommendation_article_id = data.get('recommendation_article_id', '').strip() or None
    options = data.get('options', [])
    correct_answer = data.get('correct_answer', 0)

    conn.execute(
        """UPDATE quiz_questions SET text = ?, difficulty = ?, explanation = ?, recommendation_article_id = ?, options = ?, correct_answer = ?
           WHERE id = ?""",
        (text, difficulty, explanation, recommendation_article_id, json.dumps(options), correct_answer, id)
    )
    conn.commit()
    question = conn.execute("SELECT * FROM quiz_questions WHERE id = ?", (id,)).fetchone()
    conn.close()
    d = dict(question)
    d['options'] = json.loads(d['options']) if isinstance(d['options'], str) else d['options']
    return jsonify(d)

@app.route('/api/quiz/admin/<int:id>', methods=['DELETE'])
@login_required
def delete_quiz_question(id):
    conn = get_db()
    existing = conn.execute("SELECT id FROM quiz_questions WHERE id = ?", (id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Question not found'}), 404
    conn.execute("DELETE FROM quiz_questions WHERE id = ?", (id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Question deleted'})

# ─── BULK ARTICLE OPERATIONS ──────────────────────────────────────
@app.route('/api/articles/bulk', methods=['POST'])
@login_required
def bulk_articles():
    data = request.json or {}
    action = data.get('action', '')
    ids = data.get('ids', [])

    if not ids or not action:
        return jsonify({'error': 'Action and IDs are required'}), 400

    conn = get_db()
    placeholders = ','.join(['?'] * len(ids))

    if action == 'publish':
        conn.execute(f"UPDATE articles SET is_published = 1 WHERE id IN ({placeholders})", ids)
    elif action == 'unpublish':
        conn.execute(f"UPDATE articles SET is_published = 0 WHERE id IN ({placeholders})", ids)
    elif action == 'delete':
        conn.execute(f"DELETE FROM articles WHERE id IN ({placeholders})", ids)
    else:
        conn.close()
        return jsonify({'error': 'Invalid action. Use publish, unpublish, or delete.'}), 400

    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': f'Bulk {action} completed for {len(ids)} articles'})

# ─── ADMIN STATS API ──────────────────────────────────────────────
@app.route('/api/admin/stats', methods=['GET'])
@login_required
def get_admin_stats():
    conn = get_db()
    articles = conn.execute("SELECT category, is_published, is_featured, instagram_link FROM articles").fetchall()
    contacts = conn.execute("SELECT created_at FROM contacts ORDER BY created_at DESC").fetchall()
    quiz_count = conn.execute("SELECT COUNT(*) FROM quiz_questions").fetchone()[0]
    
    comments_total = conn.execute("SELECT COUNT(*) FROM comments").fetchone()[0]
    comments_pending = conn.execute("SELECT COUNT(*) FROM comments WHERE status = 'pending'").fetchone()[0]
    subs_total = conn.execute("SELECT COUNT(*) FROM newsletter_subscribers").fetchone()[0]
    quiz_attempts_total = conn.execute("SELECT COUNT(*) FROM quiz_attempts").fetchone()[0]
    conn.close()

    # Category distribution
    cat_counts = {}
    for a in articles:
        cat = a['category']
        cat_counts[cat] = cat_counts.get(cat, 0) + 1

    return jsonify({
        'articles': {
            'total': len(articles),
            'published': sum(1 for a in articles if a['is_published']),
            'featured': sum(1 for a in articles if a['is_featured']),
            'ig_linked': sum(1 for a in articles if a['instagram_link'])
        },
        'categories': cat_counts,
        'contacts_total': len(contacts),
        'quiz_questions_total': quiz_count,
        'comments_total': comments_total,
        'comments_pending': comments_pending,
        'subscribers_total': subs_total,
        'quiz_attempts_total': quiz_attempts_total
    })

# ─── GLOSSARY API ──────────────────────────────────────────────────
@app.route('/api/glossary', methods=['GET'])
def get_glossary():
    conn = get_db()
    terms = conn.execute("SELECT * FROM glossary ORDER BY term ASC").fetchall()
    conn.close()
    return jsonify([dict(t) for t in terms])

@app.route('/api/glossary/admin', methods=['POST'])
@login_required
def create_glossary_term():
    data = request.json or {}
    term = data.get('term', '').strip().lower()
    explanation = data.get('explanation', '').strip()
    if not term or not explanation:
        return jsonify({'error': 'Term and explanation are required'}), 400
    conn = get_db()
    try:
        cursor = conn.cursor()
        cursor.execute("INSERT INTO glossary (term, explanation) VALUES (?, ?)", (term, explanation))
        conn.commit()
        new_id = cursor.lastrowid
        term_row = conn.execute("SELECT * FROM glossary WHERE id = ?", (new_id,)).fetchone()
        conn.close()
        return jsonify(dict(term_row)), 201
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({'error': 'Term already exists'}), 400

@app.route('/api/glossary/admin/<int:id>', methods=['PUT'])
@login_required
def update_glossary_term(id):
    data = request.json or {}
    term = data.get('term', '').strip().lower()
    explanation = data.get('explanation', '').strip()
    if not term or not explanation:
        return jsonify({'error': 'Term and explanation are required'}), 400
    conn = get_db()
    try:
        conn.execute("UPDATE glossary SET term = ?, explanation = ? WHERE id = ?", (term, explanation, id))
        conn.commit()
        term_row = conn.execute("SELECT * FROM glossary WHERE id = ?", (id,)).fetchone()
        conn.close()
        if not term_row:
            return jsonify({'error': 'Term not found'}), 404
        return jsonify(dict(term_row))
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({'error': 'Term already exists'}), 400

@app.route('/api/glossary/admin/<int:id>', methods=['DELETE'])
@login_required
def delete_glossary_term(id):
    conn = get_db()
    existing = conn.execute("SELECT id FROM glossary WHERE id = ?", (id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Term not found'}), 404
    conn.execute("DELETE FROM glossary WHERE id = ?", (id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Glossary term deleted'})

# ─── NEWSLETTER API ────────────────────────────────────────────────
@app.route('/api/newsletter/subscribe', methods=['POST'])
def newsletter_subscribe():
    data = request.json or {}
    email = data.get('email', '').strip()
    if not email or '@' not in email or '.' not in email:
        return jsonify({'error': 'Invalid email address'}), 400
    conn = get_db()
    try:
        conn.execute("INSERT INTO newsletter_subscribers (email) VALUES (?)", (email,))
        conn.commit()
        conn.close()
        return jsonify({'success': True, 'message': 'Subscribed successfully'}), 201
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({'error': 'Email already subscribed'}), 400

@app.route('/api/newsletter/admin', methods=['GET'])
@login_required
def get_newsletter_subscribers():
    conn = get_db()
    subs = conn.execute("SELECT * FROM newsletter_subscribers ORDER BY created_at DESC").fetchall()
    conn.close()
    return jsonify([dict(s) for s in subs])

@app.route('/api/newsletter/admin/<int:id>', methods=['DELETE'])
@login_required
def delete_newsletter_subscriber(id):
    conn = get_db()
    existing = conn.execute("SELECT id FROM newsletter_subscribers WHERE id = ?", (id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Subscriber not found'}), 404
    conn.execute("DELETE FROM newsletter_subscribers WHERE id = ?", (id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Subscriber removed'})

# ─── COMMENTS API ──────────────────────────────────────────────────
@app.route('/api/articles/<article_id>/comments', methods=['GET'])
def get_comments(article_id):
    conn = get_db()
    comments = conn.execute(
        """SELECT c.id, c.content, c.status, c.created_at, u.display_name, u.username
           FROM comments c
           JOIN users u ON c.user_id = u.id
           WHERE c.article_id = ? AND c.status = 'approved'
           ORDER BY c.created_at ASC""",
        (article_id,)
    ).fetchall()
    conn.close()
    return jsonify([dict(c) for c in comments])

@app.route('/api/articles/<article_id>/comments', methods=['POST'])
def create_comment(article_id):
    if not session.get('authenticated'):
        return jsonify({'error': 'Authentication required'}), 401
    data = request.json or {}
    content = data.get('content', '').strip()
    if not content:
        return jsonify({'error': 'Comment content is required'}), 400
    
    user_id = session.get('user_id')
    role = session.get('role', 'user')
    status = 'approved' if role in ('admin', 'editor', 'writer') else 'pending'
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO comments (article_id, user_id, content, status) VALUES (?, ?, ?, ?)",
        (article_id, user_id, content, status)
    )
    conn.commit()
    new_id = cursor.lastrowid
    comment = conn.execute(
        """SELECT c.id, c.content, c.status, c.created_at, u.display_name, u.username
           FROM comments c
           JOIN users u ON c.user_id = u.id
           WHERE c.id = ?""",
          (new_id,)
    ).fetchone()
    conn.close()
    return jsonify(dict(comment)), 201

@app.route('/api/admin/comments', methods=['GET'])
@login_required
def get_all_comments():
    conn = get_db()
    comments = conn.execute(
        """SELECT c.id, c.content, c.status, c.created_at, c.article_id, a.title as article_title, u.display_name, u.username
           FROM comments c
           JOIN users u ON c.user_id = u.id
           JOIN articles a ON c.article_id = a.id
           ORDER BY c.created_at DESC"""
    ).fetchall()
    conn.close()
    return jsonify([dict(c) for c in comments])

@app.route('/api/admin/comments/<int:id>', methods=['PUT'])
@login_required
def moderate_comment(id):
    data = request.json or {}
    status = data.get('status', 'pending')
    if status not in ('pending', 'approved', 'rejected'):
        return jsonify({'error': 'Invalid status'}), 400
    conn = get_db()
    conn.execute("UPDATE comments SET status = ? WHERE id = ?", (status, id))
    conn.commit()
    comment = conn.execute(
        """SELECT c.id, c.content, c.status, c.created_at, u.display_name, u.username
           FROM comments c
           JOIN users u ON c.user_id = u.id
           WHERE c.id = ?""",
        (id,)
    ).fetchone()
    conn.close()
    if not comment:
        return jsonify({'error': 'Comment not found'}), 404
    return jsonify(dict(comment))

@app.route('/api/admin/comments/<int:id>', methods=['DELETE'])
@login_required
def delete_comment(id):
    conn = get_db()
    existing = conn.execute("SELECT id FROM comments WHERE id = ?", (id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Comment not found'}), 404
    conn.execute("DELETE FROM comments WHERE id = ?", (id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Comment deleted'})

# ─── QUIZ ATTEMPTS API ─────────────────────────────────────────────
@app.route('/api/quiz/attempt', methods=['POST'])
def create_quiz_attempt():
    if not session.get('authenticated'):
        return jsonify({'error': 'Authentication required'}), 401
    data = request.json or {}
    difficulty = data.get('difficulty', 'medium')
    score = data.get('score')
    total_questions = data.get('total_questions')
    if score is None or total_questions is None:
        return jsonify({'error': 'Score and total_questions are required'}), 400
    user_id = session.get('user_id')
    conn = get_db()
    conn.execute(
        "INSERT INTO quiz_attempts (user_id, difficulty, score, total_questions) VALUES (?, ?, ?, ?)",
        (user_id, difficulty, score, total_questions)
    )
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Quiz attempt saved'}), 201

@app.route('/api/quiz/my-attempts', methods=['GET'])
def get_my_attempts():
    if not session.get('authenticated'):
        return jsonify({'error': 'Authentication required'}), 401
    user_id = session.get('user_id')
    conn = get_db()
    attempts = conn.execute(
        "SELECT id, difficulty, score, total_questions, created_at FROM quiz_attempts WHERE user_id = ? ORDER BY created_at DESC",
        (user_id,)
    ).fetchall()
    conn.close()
    return jsonify([dict(a) for a in attempts])

@app.route('/api/quiz/leaderboard', methods=['GET'])
def get_quiz_leaderboard():
    conn = get_db()
    leaderboard = conn.execute(
        """SELECT u.display_name, u.username, qa.difficulty, MAX(qa.score) as max_score, qa.total_questions, MAX(qa.created_at) as date
           FROM quiz_attempts qa
           JOIN users u ON qa.user_id = u.id
           GROUP BY qa.user_id, qa.difficulty
           ORDER BY qa.difficulty, max_score DESC, date ASC
           LIMIT 50"""
    ).fetchall()
    conn.close()
    return jsonify([dict(l) for l in leaderboard])



# ─── CHATBOT GEMINI PROXY API ──────────────────────────────────────
def get_mock_reply(user_message):
    msg = user_message.lower()
    if 'contract' in msg:
        return "**Contract Law** is a foundational legal topic. A valid contract in Singapore requires four elements: **Offer**, **Acceptance**, **Consideration** (something of value exchanged), and **Intention to create legal relations**. If you'd like to learn more, check out our featured article: *Understanding Contract Law: A Beginner's Guide* in the Articles section!"
    elif 'privacy' in msg or 'data' in msg or 'pdpa' in msg:
        return "In Singapore, digital privacy and personal data protection are governed by the **Personal Data Protection Act (PDPA)**. It regulates the collection, use, and disclosure of personal data by organisations. For a deeper look, check out our article: *The Evolving Landscape of Digital Privacy Rights*!"
    elif 'clair' in msg or 'about' in msg or 'who are you' in msg or 'society' in msg:
        return "**Clair De Loi** (French for *Clarity of Law*) is a youth-led law society based in Singapore. Our mission is to make legal concepts accessible and engaging for everyone. Our motto is *'Ubi societas ibi ius'* (Where there is society, there is law). Feel free to browse our Articles, take our Legal Literacy Quiz, or reach out to us!"
    elif 'contact' in msg or 'email' in msg or 'join' in msg or 'contribute' in msg:
        return "You can get in touch with us through our **Contact Us** page or email us directly at **clairdeloisingapore@gmail.com**. You can also follow us on Instagram: **@clairdeloi.singapore**!"
    else:
        return "👋 Hello! I am the Clair De Loi AI Assistant running in **offline preview mode**.\n\nTo unlock my full AI capabilities powered by Google Gemini, please configure a valid `GEMINI_API_KEY` in the `.env` file.\n\nIn the meantime, feel free to ask me about **Clair De Loi**, **contract law**, or **digital privacy**!"

@app.route('/api/chat', methods=['POST'])
def chatbot_proxy():
    data = request.json or {}
    system_instruction = data.get('system_instruction', {})
    contents = data.get('contents', [])

    if not contents:
        return jsonify({'error': 'Chat contents empty'}), 400

    # Build the Gemini API payload
    body = {
        "system_instruction": system_instruction,
        "contents": contents,
        "generationConfig": {
            "temperature": 0.7,
            "maxOutputTokens": 800,
            "topP": 0.9
        }
    }

    try:
        req_data = json.dumps(body).encode('utf-8')
        req = urllib.request.Request(
            GEMINI_ENDPOINT,
            data=req_data,
            headers={'Content-Type': 'application/json'},
            method='POST'
        )

        with urllib.request.urlopen(req) as res:
            res_data = res.read().decode('utf-8')
            response_json = json.loads(res_data)
            
            # Extract reply text
            candidates = response_json.get('candidates', [])
            reply = 'I apologize, I couldn\'t generate a response. Please try again.'
            if candidates:
                parts = candidates[0].get('content', {}).get('parts', [])
                if parts:
                    reply = parts[0].get('text', reply)
                    
            return jsonify({'reply': reply})
            
    except Exception as e:
        import traceback, sys
        print(f"Chatbot server error: {e}. Falling back to offline mock reply.", file=sys.stderr, flush=True)
        traceback.print_exc(file=sys.stderr)
        sys.stderr.flush()
        user_message = ""
        try:
            if contents and len(contents) > 0:
                last_turn = contents[-1]
                if last_turn.get('parts'):
                    user_message = last_turn['parts'][0].get('text', '')
        except Exception:
            pass
            
        mock_reply = get_mock_reply(user_message)
        return jsonify({'reply': mock_reply})



if __name__ == '__main__':
    # Auto-initialize DB if not exists
    if not os.path.exists(DB_PATH):
        print("Database not found. Initializing database...")
        import subprocess
        subprocess.run(['python', 'init_db.py'], check=True)

    port = int(os.environ.get('PORT', 3000))
    print(f"Starting Flask web server on http://0.0.0.0:{port}...")
    app.run(host='0.0.0.0', port=port, debug=True)
