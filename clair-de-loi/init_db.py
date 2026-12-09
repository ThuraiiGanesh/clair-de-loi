"""
init_db.py — Initialize the PostgreSQL database for Clair De Loi.
Run this once after setting up your Neon (or any PostgreSQL) database.

Usage:
  python init_db.py

Requires DATABASE_URL to be set in environment or .env file.
"""

import os
import json
import psycopg2


BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def initialize_database():
    # Load .env if present
    env_path = os.path.join(BASE_DIR, '.env')
    if os.path.exists(env_path):
        with open(env_path, 'r', encoding='utf-8') as f:
            for line in f:
                if '=' in line and not line.strip().startswith('#'):
                    key, val = line.strip().split('=', 1)
                    os.environ.setdefault(key.strip(), val.strip())

    DATABASE_URL = os.environ.get('DATABASE_URL', '')
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not set. Please set it in your environment or .env file.")

    if DATABASE_URL.startswith("postgres://"):
        DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

    conn = psycopg2.connect(DATABASE_URL)
    conn.autocommit = True
    cur = conn.cursor()

    # ─── CREATE TABLES ─────────────────────────────────────────────────

    cur.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id            SERIAL PRIMARY KEY,
        username      TEXT NOT NULL UNIQUE,
        email         TEXT NOT NULL UNIQUE,
        display_name  TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role          TEXT NOT NULL DEFAULT 'user',
        avatar_url    TEXT NOT NULL DEFAULT '',
        bio           TEXT NOT NULL DEFAULT '',
        phone         TEXT NOT NULL DEFAULT '',
        institution   TEXT NOT NULL DEFAULT '',
        location      TEXT NOT NULL DEFAULT '',
        created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
    """)

    # Migrations for existing database
    cur.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT NOT NULL DEFAULT '';")
    cur.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '';")
    cur.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '';")
    cur.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS institution TEXT NOT NULL DEFAULT '';")
    cur.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS location TEXT NOT NULL DEFAULT '';")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS articles (
        id               TEXT PRIMARY KEY,
        title            TEXT NOT NULL,
        slug             TEXT NOT NULL,
        excerpt          TEXT NOT NULL DEFAULT '',
        content          TEXT NOT NULL DEFAULT '',
        category         TEXT NOT NULL DEFAULT 'news',
        cover_image_url  TEXT NOT NULL DEFAULT '',
        video_url        TEXT NOT NULL DEFAULT '',
        instagram_link   TEXT NOT NULL DEFAULT '',
        author           TEXT NOT NULL DEFAULT 'Clair De Loi',
        is_featured      BOOLEAN NOT NULL DEFAULT FALSE,
        is_published     BOOLEAN NOT NULL DEFAULT FALSE,
        published_date   TEXT NOT NULL DEFAULT '',
        created_at       BIGINT NOT NULL DEFAULT 0
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS contacts (
        id         SERIAL PRIMARY KEY,
        name       TEXT NOT NULL,
        email      TEXT NOT NULL,
        subject    TEXT NOT NULL DEFAULT '',
        message    TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS quiz_questions (
        id                       SERIAL PRIMARY KEY,
        text                     TEXT NOT NULL,
        difficulty               TEXT NOT NULL DEFAULT 'medium',
        explanation              TEXT NOT NULL DEFAULT '',
        recommendation_article_id TEXT,
        options                  TEXT NOT NULL DEFAULT '[]',
        correct_answer           INTEGER NOT NULL DEFAULT 0,
        created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS glossary (
        id          SERIAL PRIMARY KEY,
        term        TEXT NOT NULL UNIQUE,
        explanation TEXT NOT NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id         SERIAL PRIMARY KEY,
        email      TEXT NOT NULL UNIQUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS comments (
        id         SERIAL PRIMARY KEY,
        article_id TEXT NOT NULL,
        user_id    INTEGER NOT NULL,
        content    TEXT NOT NULL,
        status     TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS quiz_attempts (
        id              SERIAL PRIMARY KEY,
        user_id         INTEGER NOT NULL,
        difficulty      TEXT NOT NULL DEFAULT 'medium',
        score           INTEGER NOT NULL DEFAULT 0,
        total_questions INTEGER NOT NULL DEFAULT 0,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
    """)

    # Opportunities portal: listings for students aged 15-19.
    # Organisations submit (status 'pending'); staff approve ('published'),
    # ask for changes ('changes_requested') or reject ('rejected').
    cur.execute("""
    CREATE TABLE IF NOT EXISTS opportunities (
        id                 SERIAL PRIMARY KEY,
        ref                TEXT UNIQUE,
        status             TEXT NOT NULL DEFAULT 'pending',
        title              TEXT NOT NULL,
        org_name           TEXT NOT NULL,
        uen                TEXT NOT NULL DEFAULT '',
        org_type           TEXT NOT NULL DEFAULT '',
        website            TEXT NOT NULL DEFAULT '',
        contact_name       TEXT NOT NULL DEFAULT '',
        contact_email      TEXT NOT NULL DEFAULT '',
        opp_type           TEXT NOT NULL DEFAULT 'Internship',
        interest           TEXT NOT NULL DEFAULT '',
        duration_kind      TEXT NOT NULL DEFAULT 'fixed',
        duration_min_weeks REAL,
        duration_max_weeks REAL,
        duration_text      TEXT NOT NULL DEFAULT '',
        start_text         TEXT NOT NULL DEFAULT '',
        deadline           DATE,
        apply_url          TEXT NOT NULL DEFAULT '',
        location           TEXT NOT NULL DEFAULT '',
        work_mode          TEXT NOT NULL DEFAULT 'On-site',
        age_min            INTEGER NOT NULL DEFAULT 15,
        age_max            INTEGER NOT NULL DEFAULT 19,
        allowance          TEXT NOT NULL DEFAULT '',
        hours              TEXT NOT NULL DEFAULT '',
        summary            TEXT NOT NULL DEFAULT '',
        description        TEXT NOT NULL DEFAULT '',
        admin_note         TEXT NOT NULL DEFAULT '',
        submitter_ip       TEXT NOT NULL DEFAULT '',
        created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        reviewed_at        TIMESTAMPTZ
    )
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS opportunities_status_idx ON opportunities (status)")
    # v2 fields: featured banner, places, tasks, the organisation's own posting, photos, custom type
    for col, ddl in [('featured', 'BOOLEAN NOT NULL DEFAULT FALSE'), ('places', 'INTEGER'), ('tasks', "TEXT NOT NULL DEFAULT ''"),
                     ('posting_url', "TEXT NOT NULL DEFAULT ''"), ('photo_urls', "TEXT NOT NULL DEFAULT ''"), ('type_other', "TEXT NOT NULL DEFAULT ''")]:
        cur.execute(f"ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS {col} {ddl}")

    # Site content edited from Admin -> Site content (text overrides, age range, pictures)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS site_settings (
        key        TEXT PRIMARY KEY,
        value      TEXT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
    """)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS site_images (
        key        TEXT PRIMARY KEY,
        mime       TEXT NOT NULL,
        data       BYTEA NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
    """)

    print("All tables created (or already exist).")

    # ─── SEED ADMIN USER ───────────────────────────────────────────────
    from werkzeug.security import generate_password_hash

    cur.execute("SELECT id FROM users WHERE username = 'admin'")
    if not cur.fetchone():
        pwd = generate_password_hash('admin123', method='pbkdf2:sha256')
        cur.execute(
            "INSERT INTO users (username, email, display_name, password_hash, role) VALUES (%s, %s, %s, %s, %s)",
            ('admin', 'admin@clairdeloi.sg', 'Administrator', pwd, 'admin')
        )
        print("Admin user created: username=admin, password=admin123")
    else:
        print("Admin user already exists, skipping.")

    # ─── SEED ARTICLES ─────────────────────────────────────────────────
    cur.execute("SELECT COUNT(*) FROM articles")
    if cur.fetchone()[0] == 0:
        import time
        articles = [
            {
                "id": "art-seed-001",
                "title": "Understanding Contract Law: A Beginner's Guide",
                "slug": "understanding-contract-law",
                "excerpt": "Contracts form the backbone of modern commerce and personal agreements. This article breaks down the key elements that make a contract valid under Singapore law.",
                "content": """<h2>What Is a Contract?</h2>
    <p>A contract is a legally binding agreement between two or more parties. In Singapore, contract law is primarily governed by common law principles inherited from English law, supplemented by statutes like the Contracts (Rights of Third Parties) Act.</p>
    <h2>Essential Elements of a Valid Contract</h2>
    <p>For a contract to be legally enforceable in Singapore, four key elements must be present:</p>
    <ol>
      <li><strong>Offer</strong> – A clear proposal made by one party (the offeror) to another (the offeree).</li>
      <li><strong>Acceptance</strong> – An unconditional agreement to the terms of the offer.</li>
      <li><strong>Consideration</strong> – Something of value exchanged between the parties (money, services, goods, etc.).</li>
      <li><strong>Intention to Create Legal Relations</strong> – Both parties must intend for the agreement to be legally binding.</li>
    </ol>
    <h2>Common Types of Contracts</h2>
    <p>Contracts appear in many forms in daily life — from employment agreements and tenancy contracts to sale-and-purchase agreements for property.</p>
    <p>Understanding these basics can help you make informed decisions and protect your rights.</p>""",
                "category": "contract",
                "cover_image_url": "",
                "video_url": "",
                "instagram_link": "",
                "author": "Clair De Loi Editorial Team",
                "is_featured": True,
                "is_published": True,
                "published_date": "2025-01-10",
                "created_at": int(time.time() * 1000) - 7200000
            },
            {
                "id": "art-seed-002",
                "title": "The Evolving Landscape of Digital Privacy Rights",
                "slug": "digital-privacy-rights-singapore",
                "excerpt": "As technology advances, our digital footprints grow. Explore how Singapore's PDPA protects your personal data and what the future of digital privacy looks like.",
                "content": """<h2>Digital Privacy in the Modern Era</h2>
    <p>In an increasingly connected world, personal data has become one of the most valuable commodities. Singapore has taken significant steps to protect citizens' digital privacy through the Personal Data Protection Act (PDPA).</p>
    <h2>What is the PDPA?</h2>
    <p>The Personal Data Protection Act 2012 (PDPA) governs the collection, use, disclosure, and care of personal data in Singapore. It establishes rules and a framework for protecting individuals' personal data.</p>
    <h2>Key Obligations Under the PDPA</h2>
    <ul>
      <li><strong>Consent Obligation</strong> – Organisations must obtain consent before collecting personal data.</li>
      <li><strong>Purpose Limitation Obligation</strong> – Data can only be collected for purposes that a reasonable person would consider appropriate.</li>
      <li><strong>Data Protection Obligation</strong> – Organisations must protect personal data from unauthorised access.</li>
      <li><strong>Retention Limitation Obligation</strong> – Data must not be retained longer than necessary.</li>
    </ul>
    <p>As digital technologies evolve, so too will the legal frameworks that govern them.</p>""",
                "category": "tech-law",
                "cover_image_url": "",
                "video_url": "",
                "instagram_link": "",
                "author": "Clair De Loi Editorial Team",
                "is_featured": False,
                "is_published": True,
                "published_date": "2025-01-15",
                "created_at": int(time.time() * 1000) - 3600000
            }
        ]
        for a in articles:
            cur.execute(
                """INSERT INTO articles (id, title, slug, excerpt, content, category, cover_image_url, video_url, instagram_link, author, is_featured, is_published, published_date, created_at)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                   ON CONFLICT (id) DO NOTHING""",
                (a['id'], a['title'], a['slug'], a['excerpt'], a['content'], a['category'],
                 a['cover_image_url'], a['video_url'], a['instagram_link'], a['author'],
                 a['is_featured'], a['is_published'], a['published_date'], a['created_at'])
            )
        print(f"Seeded {len(articles)} articles.")
    else:
        print("Articles already exist, skipping seed.")

    # ─── SEED QUIZ QUESTIONS ───────────────────────────────────────────
    cur.execute("SELECT COUNT(*) FROM quiz_questions")
    if cur.fetchone()[0] == 0:
        questions = [
            {
                "text": "Which of the following is NOT an essential element of a valid contract in Singapore?",
                "difficulty": "easy",
                "options": ["Offer", "Acceptance", "Witnesses", "Consideration"],
                "correct_answer": 2,
                "explanation": "A valid contract requires Offer, Acceptance, Consideration, and Intention to Create Legal Relations. Witnesses are not strictly required for most contracts.",
                "recommendation_article_id": "art-seed-001"
            },
            {
                "text": "What does the acronym 'PDPA' stand for in Singapore law?",
                "difficulty": "easy",
                "options": ["Personal Data Privacy Act", "Personal Data Protection Act", "Public Data Privacy Agreement", "Personal Digital Protection Act"],
                "correct_answer": 1,
                "explanation": "PDPA stands for the Personal Data Protection Act, enacted in 2012 to govern how personal data is collected, used, and disclosed in Singapore.",
                "recommendation_article_id": "art-seed-002"
            },
            {
                "text": "In contract law, what is 'consideration'?",
                "difficulty": "medium",
                "options": [
                    "The time taken to think about signing a contract",
                    "Something of value exchanged between the contracting parties",
                    "The number of clauses in the contract",
                    "Legal advice provided before signing"
                ],
                "correct_answer": 1,
                "explanation": "Consideration is something of value (money, goods, services, or a promise) that is exchanged between the contracting parties.",
                "recommendation_article_id": "art-seed-001"
            },
            {
                "text": "Which government agency administers the PDPA in Singapore?",
                "difficulty": "medium",
                "options": ["Ministry of Law", "Attorney-General's Chambers", "Personal Data Protection Commission (PDPC)", "Monetary Authority of Singapore"],
                "correct_answer": 2,
                "explanation": "The Personal Data Protection Commission (PDPC) is the statutory board responsible for administering and enforcing the PDPA in Singapore.",
                "recommendation_article_id": "art-seed-002"
            },
            {
                "text": "What is the Latin maxim 'Ubi societas ibi ius' translated as?",
                "difficulty": "hard",
                "options": [
                    "Where there is law, there is justice",
                    "Where there is society, there is law",
                    "Society is founded on law",
                    "Justice is the foundation of society"
                ],
                "correct_answer": 1,
                "explanation": "'Ubi societas ibi ius' translates to 'Where there is society, there is law.' This is the motto of Clair De Loi Singapore.",
                "recommendation_article_id": None
            }
        ]
        for q in questions:
            cur.execute(
                """INSERT INTO quiz_questions (text, difficulty, options, correct_answer, explanation, recommendation_article_id)
                   VALUES (%s, %s, %s, %s, %s, %s)""",
                (q['text'], q['difficulty'], json.dumps(q['options']),
                 q['correct_answer'], q['explanation'], q['recommendation_article_id'])
            )
        print(f"Seeded {len(questions)} quiz questions.")
    else:
        print("Quiz questions already exist, skipping seed.")

    # ─── SEED GLOSSARY ─────────────────────────────────────────────────
    cur.execute("SELECT COUNT(*) FROM glossary")
    if cur.fetchone()[0] == 0:
        terms = [
            ("plaintiff", "The party who brings a case against another in a court of law."),
            ("defendant", "The party against whom a claim or legal action is brought in a court."),
            ("tort", "A civil wrong that causes someone to suffer loss or harm, giving rise to legal liability."),
            ("injunction", "A court order requiring a party to do, or refrain from doing, a specific act."),
            ("consideration", "Something of value exchanged between parties to make a contract legally binding."),
            ("precedent", "A previous court decision that must be followed in similar future cases (stare decisis)."),
            ("jurisdiction", "The official power to make legal decisions and judgements, or the territory over which this power applies."),
            ("indemnity", "A contractual obligation of one party to compensate the loss incurred by another party."),
            ("liability", "The state of being legally responsible for something."),
            ("litigation", "The process of taking legal action through the courts."),
            ("statute", "A formal written law enacted by a legislative body."),
            ("affidavit", "A written statement confirmed by oath, used as evidence in court."),
        ]
        for term, explanation in terms:
            cur.execute(
                "INSERT INTO glossary (term, explanation) VALUES (%s, %s) ON CONFLICT (term) DO NOTHING",
                (term, explanation)
            )
        print(f"Seeded {len(terms)} glossary terms.")
    else:
        print("Glossary already exists, skipping seed.")

    cur.close()
    conn.close()

    print("\n[OK] Database initialization complete!")
    print("You can now start the server with: python app.py")

if __name__ == '__main__':
    initialize_database()
