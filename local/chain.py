"""One trusted installation, operational records only. Run behind the loopback server."""
from contextlib import closing
from datetime import datetime, timezone, date
from http.cookies import SimpleCookie, CookieError
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
import hashlib
import hmac
import json
import math
import os
import re
import secrets
import sqlite3
import time

DB = Path(os.environ.get('CHAIN_DB', Path(__file__).with_name('workspace.sqlite')))
ROLES = ('manager', 'student', 'farmer', 'processor', 'driver', 'store', 'cook')
COOKIE = 'ng_chain'
LIFETIME = 8 * 3600
SCHEMA = """
CREATE TABLE IF NOT EXISTS accounts(
 name TEXT PRIMARY KEY, role TEXT NOT NULL, salt BLOB NOT NULL, verifier BLOB NOT NULL,
 failures INTEGER DEFAULT 0, retry INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions(
 digest BLOB PRIMARY KEY, owner TEXT NOT NULL REFERENCES accounts(name), expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS ledger(
 room TEXT NOT NULL, version INTEGER NOT NULL, id TEXT NOT NULL UNIQUE,
 kind TEXT NOT NULL, data TEXT NOT NULL CHECK(json_valid(data)),
 actor TEXT NOT NULL REFERENCES accounts(name), at TEXT NOT NULL,
 PRIMARY KEY(room, version)
);
"""


class Problem(Exception):
    def __init__(self, message, status=400):
        self.status = status
        super().__init__(message)


def check(condition, message='Check the required fields.', status=400):
    if not condition:
        raise Problem(message, status)


def initialize(path=DB):
    if not path.exists():
        path.touch(mode=0o600, exist_ok=True)
    with closing(sqlite3.connect(path)) as db:
        db.executescript(SCHEMA)


def label(value):
    check(isinstance(value, str) and re.fullmatch(r'[\w. -]{1,64}', value)
          and value == value.strip(), 'Use a short name with letters, numbers, spaces or . _ -')
    return value


def number(x, low=0, high=1e9, integer=False):
    check(type(x) in ((int,) if integer else (int, float)) and low <= x <= high,
          'Check the quantities and units.')
    return x


def day(value):
    try:
        check(isinstance(value, str) and date.fromisoformat(value).isoformat() == value, 'Check the date.')
    except ValueError:
        raise Problem('Check the date.')
    return value


def text(value, blank=False):
    check(isinstance(value, str) and len(value) <= 1000 and (blank or value.strip()))
    return value


def validate(kind, d, actor, events):
    """Every foreign key is resolved within one room. Never accept a client actor or event ID."""
    check(type(d) is dict and type(kind) is str)
    member = actor['name']

    def require(*roles):
        check(actor['role'] in roles, 'This role cannot record that action.', 403)

    def only(fields):
        check(set(d) == set(fields.split()))

    def rows(k):
        return [e['data'] for e in events if e['kind'] == k]

    def link(k, ref):
        e = next((e for e in events if e['kind'] == k and e['id'] == ref), None)
        check(e, 'Choose a record in this service.')
        return e

    def owned(e):
        check(e['actor'] == member, 'Use your own lot or offer.', 403)

    def unique(k, key):
        check(not any(row[key] == d[key] for row in rows(k)), 'Already recorded.', 409)

    if rows('review'):
        check(kind in ('feedback', 'payment'), 'This service is closed.', 409)
    plans = rows('plan')
    plan = plans[0] if plans else None

    if kind == 'vote':
        require('student')
        only('date meal attend preference')
        check(not plan, 'Attendance has closed.')
        day(d['date'])
        text(d['meal'])
        text(d['preference'], True)
        check(type(d['attend']) is bool)
    elif kind == 'feedback':
        require('student')
        only('rating comment')
        check(rows('review'), 'Wait for the service review.')
        number(d['rating'], 1, 5, True)
        text(d['comment'], True)
    elif kind == 'plan':
        require('manager')
        only('date meal menu forecast servings needs source batch buffer')
        number(d['buffer'], 0, 100)
        check(not plan, 'This service already has a plan.', 409)
        day(d['date'])
        for key in ('source', 'meal', 'menu'):
            text(d[key])
        number(d['forecast'], 1, 1000000)
        count = number(d['servings'], 1, 1000000, True)
        check(d['forecast'] <= count)
        number(d['batch'], 1, 1000000, True)
        check(type(d['needs']) is list and 1 <= len(d['needs']) <= 200)
        crops = set()
        for item in d['needs']:
            check(type(item) is dict and set(item) == {'crop', 'price', 'grams', 'yieldPct', 'stock', 'kg'})
            crop = text(item['crop']).strip().casefold()
            check(crop not in crops, 'Combine duplicate crops.')
            crops.add(crop)
            number(item['price'])
            edible = number(item['grams'], .1, 5000)
            pct = number(item['yieldPct'], .01, 100)
            stock = number(item['stock'])
            expected = max(0, math.ceil(round(count * edible / (10 * pct) - stock, 9) * 1000) / 1000)
            check(abs(number(item['kg']) - expected) < .000001, 'Check yield, stock and purchase mass.')
    elif kind == 'price':
        require('manager', 'farmer')
        only('crop location date price source')
        for key in ('crop', 'location', 'source'):
            text(d[key])
        day(d['date'])
        number(d['price'])
    elif kind == 'lot':
        require('farmer')
        only('crop farm location kg ready expiry cost freight price')
        for key in ('crop', 'farm', 'location'):
            text(d[key])
        check(day(d['ready']) <= day(d['expiry']), 'Expiry precedes harvest.')
        number(d['kg'], .001)
        for key in ('cost', 'freight', 'price'):
            number(d[key])
    elif kind == 'quote':
        only('lot buyer kg price')
        lot = link('lot', d['lot'])
        if d['buyer'] == 'hostel':
            require('farmer')
            owned(lot)
        else:
            require('processor')
            check(d['buyer'] == 'processor')
        number(d['kg'], .001, lot['data']['kg'])
        number(d['price'])
    elif kind == 'order':
        only('quote kg extra')
        unique(kind, 'quote')
        quote = link('quote', d['quote'])['data']
        lot = link('lot', quote['lot'])
        offer = lot['data']
        if quote['buyer'] == 'hostel':
            require('manager')
            check(plan and offer['ready'] <= plan['date'] <= offer['expiry'],
                  'The crop must be available on the service date.')
            check(any(offer['crop'].strip().casefold() == n['crop'].strip().casefold()
                      for n in plan['needs']), 'This crop is outside the plan.')
        else:
            require('farmer')
            owned(lot)
        requested = number(d['kg']) + number(d['extra'])
        if d['extra']:
            check(quote['buyer'] == 'hostel', 'Only the hostel can request a top-up.')
            crop = offer['crop'].strip().casefold()
            outstanding = next(n['kg'] for n in plan['needs'] if n['crop'].strip().casefold() == crop)
            for prior in (e for e in events if e['kind'] == 'order'):
                prev = prior['data']
                bid = link('quote', prev['quote'])['data']
                if bid['buyer'] != 'hostel' or link('lot', bid['lot'])['data']['crop'].strip().casefold() != crop:
                    continue
                sent = next((e for e in events if e['kind'] == 'dispatch' and
                             e['data']['order'] == prior['id']), None)
                if sent is None:
                    outstanding -= prev['kg'] + prev['extra']
                else:
                    outstanding -= next((r['accepted'] for r in rows('receipt')
                                         if r['dispatch'] == sent['id']), sent['data']['kg'])
            check(d['extra'] <= outstanding + 1e-8, 'Top-up exceeds the open requirement.')
        check(.001 <= requested <= quote['kg'] + 1e-8, 'Check booked and extra quantities against the quote.')
        committed = sum(o['kg'] + o['extra'] for o in rows('order')
                        if link('quote', o['quote'])['data']['lot'] == quote['lot'])
        check(committed + requested <= offer['kg'] + 1e-8, 'Insufficient unbooked crop.')
    elif kind == 'dispatch':
        require('driver')
        only('order kg')
        unique(kind, 'order')
        order = link('order', d['order'])['data']
        number(d['kg'], .001, order['kg'] + order['extra'] + 1e-8)
    elif kind == 'receipt':
        only('dispatch accepted rejected')
        unique(kind, 'dispatch')
        dispatch = link('dispatch', d['dispatch'])['data']
        order = link('order', dispatch['order'])['data']
        quote = link('quote', order['quote'])
        if quote['data']['buyer'] == 'hostel':
            require('store')
        else:
            require('processor')
            owned(quote)
        check(abs(number(d['accepted']) + number(d['rejected']) - dispatch['kg']) < 1e-8,
              'Accepted plus rejected must equal dispatched kg.')
    elif kind == 'payment':
        only('order paid')
        unique(kind, 'order')
        order = link('order', d['order'])['data']
        quote = link('quote', order['quote'])
        if quote['data']['buyer'] == 'hostel':
            require('manager')
        else:
            require('processor')
            owned(quote)
        receipt = next((r for r in rows('receipt')
                        if link('dispatch', r['dispatch'])['data']['order'] == d['order']), None)
        check(receipt, 'Confirm delivery before recording payment.')
        number(d['paid'], 0, receipt['accepted'] * quote['data']['price'] + .005)
    elif kind == 'batch':
        require('cook')
        only('servings lots')
        check(plan, 'Publish a plan first.')
        count = number(d['servings'], 1, plan['batch'], True)
        check(count + sum(r['servings'] for r in rows('batch')) <= plan['servings'], 'Over planned servings.')
        check(type(d['lots']) is list and len(d['lots']) == len(set(d['lots'])))
        available = {}
        for ref in d['lots']:
            receipt = link('receipt', ref)['data']
            dispatch = link('dispatch', receipt['dispatch'])['data']
            order = link('order', dispatch['order'])['data']
            quote = link('quote', order['quote'])['data']
            check(quote['buyer'] == 'hostel' and receipt['accepted'] > 0)
            crop = link('lot', quote['lot'])['data']['crop'].strip().casefold()
            available[crop] = available.get(crop, 0) + receipt['accepted']
        for item in plan['needs']:
            check(available.get(item['crop'].strip().casefold(), 0) + 1e-8 >= item['kg'],
                  'Confirm all required receipts before cooking.')
    elif kind == 'review':
        require('cook')
        only('served short pan plate redistributed compost')
        cooked = sum(r['servings'] for r in rows('batch'))
        check(cooked, 'Cook a batch first.')
        number(d['served'], 0, cooked, True)
        number(d['short'], 0, 1000000, True)
        number(d['redistributed'])
        number(d['compost'], 0, number(d['pan']) + number(d['plate']) + 1e-8)
    else:
        raise Problem('Unknown action.')


def verifier(password, salt):
    return hashlib.pbkdf2_hmac('sha256', password.encode(), salt, 600000)


def ledger(db, room):
    return [dict(id=row[0], kind=row[1], data=json.loads(row[2]), actor=row[3], at=row[4])
            for row in db.execute('SELECT id,kind,data,actor,at FROM ledger WHERE room=? ORDER BY version',
                                  (room,))]


def process(action, body, token='', path=DB):
    """Returns (status, JSON, new cookie value or None). Failures roll back the whole write."""
    check(type(body) is dict)
    now = int(time.time())
    digest = hashlib.sha256(token.encode()).digest()
    with closing(sqlite3.connect(path, timeout=5)) as db, db:
        db.execute('PRAGMA foreign_keys=ON')
        db.execute('BEGIN' if action == 'state' else 'BEGIN IMMEDIATE')
        current = db.execute('''SELECT a.name,a.role FROM accounts a JOIN sessions s ON a.name=s.owner
                              WHERE digest=? AND expires>?''', (digest, now)).fetchone()
        actor = dict(zip(('name','role'), current)) if current else None
        setup = not db.execute('SELECT 1 FROM accounts LIMIT 1').fetchone()
        if action == 'state':
            room = label(body.get('room') or 'Lunch1')
            state = dict(actor=actor, setup=setup, events=[], rooms=[], users=[])
            if actor:
                state['events'] = ledger(db, room)
                state['rooms'] = [r[0] for r in db.execute(
                    'SELECT room FROM ledger GROUP BY room ORDER BY max(rowid) DESC')]
                if actor['role'] == 'manager':
                    state['users'] = [dict(name=x,role=y) for x,y in db.execute(
                        'SELECT name,role FROM accounts ORDER BY name')]
            return 200, state, None
        db.execute('DELETE FROM sessions WHERE expires<=?',(now,))
        if action == 'logout':
            db.execute('DELETE FROM sessions WHERE digest=?',(digest,))
            return 200, {}, ''
        if action in ('setup', 'user', 'login'):
            name = label(body['name'])
            password = body['password']
            check(type(password) is str and 12 <= len(password.strip()) <= len(password) <= 256,
                  'Choose a passphrase of 12–256 characters.')
            if action == 'login':
                row = db.execute('SELECT salt,verifier,failures,retry FROM accounts WHERE name=?',
                                 (name,)).fetchone()
                if row and row[3] > now:
                    raise Problem('Try again in a minute.',429)
                candidate = verifier(password, row[0] if row else secrets.token_bytes(16))
                if not row or not hmac.compare_digest(row[1], candidate):
                    if row:
                        failures = row[2] + 1
                        db.execute('UPDATE accounts SET failures=?,retry=? WHERE name=?',
                                   (failures % 6, now+60 if failures>=6 else 0, name))
                    return 401, {'error':'Check your account name and passphrase.'}, None
                db.execute('UPDATE accounts SET failures=0,retry=0 WHERE name=?',(name,))
            else:
                if action == 'setup':
                    check(setup, 'An installation manager already exists.',409)
                    role = 'manager'
                else:
                    check(actor and actor['role']=='manager','Manager account required.',403)
                    role = body['role']
                    check(role in ROLES,'Choose a supported role.')
                check(not db.execute('SELECT 1 FROM accounts WHERE name=?',(name,)).fetchone(),
                      'That name is already in use.',409)
                salt = secrets.token_bytes(16)
                db.execute('INSERT INTO accounts(name,role,salt,verifier) VALUES(?,?,?,?)',
                           (name,role,salt,verifier(password,salt)))
                if action == 'user':
                    return 200, {}, None
            new = secrets.token_urlsafe(32)
            db.execute('DELETE FROM sessions WHERE digest=?',(digest,))
            db.execute('INSERT INTO sessions VALUES(?,?,?)',
                       (hashlib.sha256(new.encode()).digest(),name,now+LIFETIME))
            return 200, {}, new
        check(actor,'Sign in to continue.',401)
        check(action=='event','Unknown endpoint.',404)
        room = label(body['room'])
        events = ledger(db, room)
        check(type(body['version']) is int and body['version'] == len(events),
              'Someone updated this service. Refresh and review it first.',409)
        validate(body['kind'], body['data'], actor, events)
        db.execute('INSERT INTO ledger VALUES(?,?,?,?,?,?,?)',
                   (room,len(events)+1,secrets.token_hex(8),body['kind'],
                    json.dumps(body['data'],allow_nan=False),actor['name'],
                    datetime.now(timezone.utc).isoformat(timespec='milliseconds')))
        return 200, {}, None


def serve(request, path=DB):
    """Cookie sessions are restricted to this local API, with origin checks on every write."""
    try:
        request.connection.settimeout(10)
        host=request.headers.get('Host','').lower()
        check(re.fullmatch(r'(?:localhost|127\.0\.0\.1)(?::\d+)?',host),'Use the local host.',403)
        target=urlsplit(request.path)
        action=target.path.removeprefix('/api/chain/')
        cookies=SimpleCookie(request.headers.get('Cookie',''))
        token=cookies[COOKIE].value if COOKIE in cookies else ''
        if request.command=='GET':
            check(action=='state','Unknown endpoint.',404)
            body={'room':parse_qs(target.query,max_num_fields=1).get('room',['Lunch1'])[0]}
        else:
            check(action in ('login','setup','user','logout','event'),'Unknown endpoint.',404)
            check(request.headers.get('Origin')=='http://'+host,'Use the local application.',403)
            check(request.headers.get_content_type()=='application/json','JSON required.',415)
            size=int(request.headers.get('Content-Length','0'))
            check(0<size<=131072,'Check request size.',413)
            body=json.loads(request.rfile.read(size))
        code, payload, session=process(action,body,token,path)
    except Problem as err:
        code,payload,session=err.status,{'error':str(err)},None
    except (KeyError,ValueError,TypeError,CookieError,OverflowError,RecursionError):
        code,payload,session=400,{'error':'Check the details supplied.'},None
    except sqlite3.Error:
        code,payload,session=503,{'error':'Workspace unavailable. Check the local database.'},None
    data=json.dumps(payload).encode()
    request.send_response(code)
    if session is not None:
        request.send_header('Set-Cookie',f'{COOKIE}={session}; Path=/api/chain/; HttpOnly; SameSite=Strict; Max-Age={LIFETIME if session else 0}')
    request.send_header('Content-Type','application/json')
    request.send_header('Content-Length',str(len(data)))
    request.end_headers()
    request.wfile.write(data)
