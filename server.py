"""Serve the Cepa site and collect physical-card launch requests in SQLite."""
import argparse
import json
import mimetypes
import os
import re
import sqlite3
import sys
from contextlib import closing
from http import HTTPStatus
from pathlib import Path
from socketserver import ThreadingMixIn
from wsgiref.simple_server import WSGIServer, make_server

ROOT = Path(__file__).resolve().parent
DB = Path(os.environ.get('CEPA_WAITLIST_DB', Path.home() / '.cepafin' / 'waitlist.sqlite3')).expanduser()
ASSETS = ROOT / 'assets'
PUBLIC = {'/' + p.name: p for p in ROOT.iterdir() if p.suffix in {'.html', '.js', '.css'} and p.is_file()}
PUBLIC['/'] = ROOT / 'index.html'
for asset in ASSETS.rglob('*'):
    if asset.suffix in {'.svg', '.png', '.jpg', '.jpeg', '.webp', '.ttf', '.woff2'} and asset.is_file():
        PUBLIC['/' + asset.relative_to(ROOT).as_posix()] = asset

LOCAL_PART = re.compile(r"[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}")
DOMAIN_LABEL = re.compile(r'[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?')


def valid_email(email):
    if not isinstance(email, str) or not 3 <= len(email) <= 254:
        return False
    name, _, domain = email.partition('@')
    return bool(LOCAL_PART.fullmatch(name) and not name.startswith('.') and not name.endswith('.')
                and '..' not in name and '.' in domain
                and all(DOMAIN_LABEL.fullmatch(part) for part in domain.split('.')))


def open_db():
    DB.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    DB.touch(mode=0o600, exist_ok=True)
    db = sqlite3.connect(DB, timeout=4)
    db.execute('''CREATE TABLE IF NOT EXISTS physical_card_waitlist (
        email TEXT PRIMARY KEY COLLATE NOCASE NOT NULL,
        joined_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    )''')
    return db


def join(environ):
    if environ.get('HTTP_SEC_FETCH_SITE') == 'cross-site':
        return 403, {'joined': False}
    if environ.get('CONTENT_TYPE', '').partition(';')[0].strip().lower() != 'application/json':
        return 415, {'joined': False}
    try:
        length = int(environ.get('CONTENT_LENGTH') or 0)
        if not 0 < length <= 1024:
            return 413 if length > 1024 else 400, {'joined': False}
        data = json.loads(environ['wsgi.input'].read(length))
    except (ValueError, UnicodeError):
        return 400, {'joined': False}
    value = data.get('email') if isinstance(data, dict) else None
    email = value.strip() if isinstance(value, str) else ''
    if not valid_email(email):
        return 422, {'joined': False}
    try:
        with closing(open_db()) as db, db:
            db.execute('INSERT INTO physical_card_waitlist (email) VALUES (?) ON CONFLICT(email) DO NOTHING', (email,))
    except (OSError, sqlite3.Error):
        return 503, {'joined': False}
    # New and repeated requests have the same response. Never expose the list.
    return 200, {'joined': True}


def application(environ, start_response):
    path, method = environ['PATH_INFO'], environ['REQUEST_METHOD']
    headers = [('X-Content-Type-Options', 'nosniff')]
    if path == '/api/waitlist':
        headers.append(('Cache-Control', 'no-store'))
        if method == 'POST':
            status, result = join(environ)
        else:
            headers.append(('Allow', 'POST'))
            status, result = 405, {'joined': False}
        body = json.dumps(result).encode()
        mime = 'application/json'
    elif path in PUBLIC and method in ('GET', 'HEAD'):
        file = PUBLIC[path]
        status, body = 200, file.read_bytes()
        mime = mimetypes.guess_type(file.name)[0] or 'application/octet-stream'
    else:
        status, body, mime = 404, b'Not found', 'text/plain'
    headers.extend([('Content-Type', mime), ('Content-Length', str(len(body)))])
    start_response(f'{status} {HTTPStatus(status).phrase}', headers)
    return [b'' if method == 'HEAD' else body]


class LocalServer(ThreadingMixIn, WSGIServer):
    daemon_threads = True


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8080)
    parser.add_argument('--export', action='store_true', help='Write a private JSON export to standard output.')
    args = parser.parse_args()
    if args.export:
        with closing(open_db()) as db:
            db.row_factory = sqlite3.Row
            rows = db.execute('SELECT email, joined_at FROM physical_card_waitlist ORDER BY joined_at')
            json.dump([dict(row) for row in rows], sys.stdout, indent=2)
    else:
        with make_server('127.0.0.1', args.port, application, server_class=LocalServer) as httpd:
            print(f'http://127.0.0.1:{httpd.server_port}/#cards', flush=True)
            httpd.serve_forever()
