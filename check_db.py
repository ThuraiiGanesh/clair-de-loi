import os
import psycopg2
import psycopg2.extras

# Load .env if present
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
env_path = os.path.join(BASE_DIR, '.env')
if os.path.exists(env_path):
    with open(env_path, 'r', encoding='utf-8') as f:
        for line in f:
            if '=' in line and not line.strip().startswith('#'):
                key, val = line.strip().split('=', 1)
                os.environ.setdefault(key.strip(), val.strip())

DATABASE_URL = os.environ.get('DATABASE_URL', '')
if not DATABASE_URL:
    print("DATABASE_URL is not set.")
    exit(1)

conn = psycopg2.connect(DATABASE_URL)
cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)

cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema='public'")
tables = [row['table_name'] for row in cur.fetchall()]
print('Postgres Tables:', tables)

for table in tables:
    cur.execute(f"SELECT COUNT(*) as count FROM {table}")
    count = cur.fetchone()['count']
    print(f"  {table}: {count} rows")

print("\nUsers inside database:")
cur.execute("SELECT id, username, email, display_name, role FROM users")
for user in cur.fetchall():
    print(f"  ID: {user['id']}, Username: {user['username']}, Email: {user['email']}, Display Name: {user['display_name']}, Role: {user['role']}")

cur.close()
conn.close()
