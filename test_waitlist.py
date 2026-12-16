"""Exercise the waitlist without connecting to any email service."""
import io
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import server


class WaitlistTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        db = patch.object(server, 'DB', Path(temp.name) / 'waitlist.sqlite3')
        db.start()
        self.addCleanup(db.stop)

    def send(self, email, method='POST', path='/api/waitlist', **extra):
        raw = json.dumps({'email': email}).encode()
        env = {
            'REQUEST_METHOD': method, 'PATH_INFO': path, 'CONTENT_TYPE': 'application/json',
            'CONTENT_LENGTH': str(len(raw)), 'wsgi.input': io.BytesIO(raw), **extra
        }
        statuses = []
        result = b''.join(server.application(env, lambda status, headers: statuses.append(status)))
        return int(statuses[0][:3]), result

    def test_register_and_repeat(self):
        status, result = self.send(' one+card@Example.com ')
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(result), {'joined': True})
        self.assertEqual(self.send('one+card@example.com'), (status, result))
        with sqlite3.connect(server.DB) as db:
            rows = db.execute('SELECT email, joined_at FROM physical_card_waitlist').fetchall()
        db.close()
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0][0], 'one+card@Example.com')
        self.assertTrue(rows[0][1].endswith('Z'))

    def test_invalid(self):
        for email in [None, 42, '', 'j@', 'a@example', '.a@a.test', 'bad@@example.com',
                      'a..b@site.test', 'user@-demo.com', 'a' * 65 + '@example.com']:
            with self.subTest(email=email):
                self.assertEqual(self.send(email)[0], 422)
        self.assertEqual(self.send('x' * 1100)[0], 413)
        self.assertEqual(self.send('demo@example.com', CONTENT_TYPE='text/plain')[0], 415)
        self.assertEqual(self.send('demo@example.com', HTTP_SEC_FETCH_SITE='cross-site')[0], 403)
        self.assertFalse(server.DB.exists())

    def test_private_list(self):
        self.assertEqual(self.send('', method='GET')[0], 405)
        for path in ['/waitlist.sqlite3', '/server.py', '/assets/', '/README.md']:
            self.assertEqual(self.send('', method='GET', path=path)[0], 404)

    def test_failed_write(self):
        with patch.object(server, 'open_db', side_effect=sqlite3.OperationalError):
            status, body = self.send('test@example.com')
        self.assertEqual(status, 503)
        self.assertEqual(json.loads(body), {'joined': False})


if __name__ == '__main__':
    unittest.main()
