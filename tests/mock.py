"""Local stand-in for the Apps Script backend and Ghost, for clicking through the pages.
Serves tests/.www (built by tests/demo.sh: a copy of site/ with config pointing here) on 127.0.0.1:8790,
or on the port given as the first argument. The merch ladder and matching come from tests/.www/config.js and
matching.js (read with node), so a demo config with another ladder works as is. Keys: kiosk-demo, dash-demo.
  /set?status=open|closed                        closed = every visitor action answers {ok:true, closed:true}
  /set?claimed=email|x|linkedin|telegram|review|  force the next check-ins' claim (telegram: once the bot checks); by default
                                                 the same email, X, LinkedIn or name + company as an earlier check-in decides
  /set?tg=joined|not_member|error|offline|       what the bot finds when the page waits on Telegram
  /set?tgid=123|                                 the Telegram account ID the bot sees (same ID on two check-ins = Already claimed)
  /set?fail=lock|invalid|                        check-ins fail: lock = transient (the page retries), invalid = permanent
  /set?reset=1                                   forget every check-in, Connect request and log line
  /state                                         current state and request log
"""
import http.server, json, os, random, re, subprocess, sys, threading, urllib.parse
from datetime import datetime, timezone

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.www')
DASH, AGENT, KIOSK = 'dash-demo', 'agent-demo', 'kiosk-demo'
ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
PERMANENT = ('bad request', 'invalid check-in', 'invalid email', 'kiosk unauthorised', 'invalid request')
AGENT_COLS = ('Ticket', 'Name', 'Company', 'Student', 'Role', 'Team size', 'Website', 'Work domain', 'LinkedIn', 'X', 'Main focus', 'Interests',
              'Working on', 'Wants call', 'Pipeline', 'Primary use case', 'Level', 'Fit score', 'Priority', 'Research status')
STATE = {'status': 'open', 'claimed': '', 'tg': 'joined', 'tgid': '', 'fail': '', 'rows': [], 'hot': [], 'log': []}
LOCK = threading.Lock()
DEFAULT_TIERS = [{'name': 'Teal', 'needs': ['checkin']}, {'name': 'Purple', 'needs': ['checkin', 'telegram', 'x', 'linkedin']},
                 {'name': 'Gold', 'needs': ['checkin', 'telegram', 'x', 'linkedin', 'quiz']}]
NODE = r"""
var vm = require('vm'), fs = require('fs'), path = require('path'), c = {};
vm.createContext(c);
['config.js', 'matching.js'].forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(process.argv[1], f), 'utf8'), c); });
var req = JSON.parse(fs.readFileSync(0, 'utf8')), out = {};
if (req.config) out.config = { event: c.KLEROS_BOOTH_CONFIG.event, tiers: c.KLEROS_BOOTH_CONFIG.merch.tiers, version: c.MATCHING_VERSION };
if (req.lead) { out.match = c.matchLead(req.lead); out.keys = c.identityKeys(req.lead); out.email = c.emailProblem(req.lead.email || '');
  out.x = c.xHandle(req.lead.x); out.li = c.linkedinSlug(req.lead.linkedin); out.liUrl = out.li ? c.linkedinUrl(out.li) : ''; out.norm = c.normEmail(req.lead.email || ''); }
process.stdout.write(JSON.stringify(out));
"""
_cfg = {'mtime': None, 'value': None}


def node(req):
    """config.js + matching.js answers via node; None when node or the demo folder is missing."""
    try:
        out = subprocess.run(['node', '-e', NODE, ROOT], input=json.dumps(req), capture_output=True, text=True, timeout=15)
        return json.loads(out.stdout) if out.returncode == 0 else None
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


def config():
    try:
        m = os.path.getmtime(os.path.join(ROOT, 'config.js'))
    except OSError:
        m = None
    if _cfg['mtime'] != m or _cfg['value'] is None:
        got = (node({'config': True}) or {}).get('config') or {}
        _cfg.update(mtime=m, value={'event': got.get('event', 'Demo event'), 'tiers': got.get('tiers') or DEFAULT_TIERS, 'version': got.get('version', 'demo')})
    return _cfg['value']


def tier_of(r):
    done = {'checkin': r['Claim'] == 'Claimed', 'telegram': r['Telegram check'] == 'Joined', 'x': r['Followed X'] == 'Tapped',
            'linkedin': r['Followed LinkedIn'] == 'Tapped', 'quiz': r['Kleros 101'] == 'Passed', 'connect': r['Wants call'] == 'Yes'}
    tiers, n = config()['tiers'], 0
    for i, t in enumerate(tiers):
        if all(done.get(s) for s in t.get('needs') or []):
            n = i + 1
    r['Tier'] = tiers[n - 1]['name'] if n else ''
    return n, done


TG = {'Joined': 'joined', 'Not joined yet': 'not_member', 'Check failed': 'error'}


def status(r):
    n, done = tier_of(r)
    claimed = ''
    if r['Claim'] == 'Already claimed':
        claimed = r['Claim reason'] or 'email'
    elif r['Claim'] == 'Check at booth':
        claimed = 'review'
    tg = TG.get(r['Telegram check'], '')
    if STATE['tg'] == 'offline' and not tg:
        tg = 'offline'
    return {'ok': True, 'tier': '' if claimed else r['Tier'], 'tierIndex': 0 if claimed else n, 'claimed': claimed, 'given': bool(r['Merch given']), 'telegram': tg,
            'telegramUser': r['Telegram account'], 'steps': done}


def ticket(want):
    used = {r['Ticket'] for r in STATE['rows']}
    if re.fullmatch(r'K-[%s]{6}' % ALPHABET, want or '') and want not in used:
        return want
    while True:
        t = 'K-' + ''.join(random.choice(ALPHABET) for _ in range(6))
        if t not in used:
            return t


def find(key):
    return next((r for r in STATE['rows'] if r['Client ID'] == key), None) or next((r for r in STATE['rows'] if r['Ticket'] == key), None)


def check_in(d):
    if STATE['fail'] == 'lock':
        return {'ok': False, 'error': 'Lock timeout: another process was holding the lock for too long.'}
    if STATE['fail'] == 'invalid':
        return {'ok': False, 'error': 'invalid check-in'}
    if not re.fullmatch(r'[A-Za-z0-9_-]{8,64}', str(d.get('id') or '')) or not str(d.get('name') or '').strip():
        return {'ok': False, 'error': 'invalid check-in'}
    if d.get('kiosk') and d['kiosk'] != KIOSK:
        return {'ok': False, 'error': 'kiosk unauthorised'}
    old = find(d['id'])
    if old:
        return dict(status(old), ticket=old['Ticket'], duplicate=True)
    student = bool(d.get('student'))
    lead = {'company': d.get('university') if student else d.get('company'), 'position': 'Student' if student else d.get('position'), 'teamSize': d.get('teamSize'),
            'student': student, 'university': d.get('university'), 'email': d.get('email'), 'url': d.get('url'), 'interests': d.get('interests') or [],
            'focus': d.get('focus'), 'building': d.get('building'), 'name': d.get('name'), 'x': d.get('x'), 'linkedin': d.get('linkedin')}
    got = node({'lead': lead}) or {}
    if got.get('email'):
        return {'ok': False, 'error': 'invalid email'}
    m = got.get('match') or {}
    claimed, dup, reason, keys = '', '', '', got.get('keys') or []
    # The same identity check as the backend: email on an earlier row = Already claimed; X, LinkedIn or name + company = Check at booth.
    for kind, why in (('e:', 'email'), ('x:', 'x'), ('l:', 'linkedin'), ('n:', 'name')):
        hit = next((r for r in STATE['rows'] if r['Claim'] in ('Claimed', 'Check at booth')
                    and any(k.startswith(kind) and k in r['Identity keys'].split() for k in keys)), None)
        if hit:
            claimed, dup, reason = 'email' if why == 'email' else 'review', hit['Ticket'], why
            break
    returning = bool(claimed) or any(set(keys) & set(r['Identity keys'].split()) for r in STATE['rows'])
    if STATE['claimed'] in ('email', 'x', 'linkedin', 'review'):
        claimed, dup = STATE['claimed'], dup or 'K-DEMO22'
        reason = 'name' if claimed == 'review' else claimed
    now = datetime.now(timezone.utc).isoformat()
    r = {'Ticket': ticket(d.get('ticket')), 'Checked in at': now, 'Name': d.get('name', ''), 'Company': lead['company'] or '', 'Student': 'Yes' if student else '',
         'Graduation year': d.get('gradYear', '') if student else '', 'Role': lead['position'] or '', 'Team size': '' if student else d.get('teamSize', ''),
         'Email': d.get('email', ''), 'Website': d.get('url', ''), 'Telegram': '', 'LinkedIn': got.get('liUrl', ''), 'X': '@' + got['x'] if got.get('x') else '',
         'Main focus': d.get('focus', ''), 'Interests': ', '.join(d.get('interests') or []), 'Working on': d.get('building', ''), 'Wants call': 'No',
         'Newsletter': 'Yes' if d.get('newsletter') else 'No', 'Pipeline': m.get('pipeline', ''), 'Primary use case': m.get('primary', ''),
         'Secondary use case': m.get('secondary', ''), 'Level': m.get('level', ''), 'Fit score': m.get('fitScore', ''), 'Priority': m.get('priority', ''),
         'Suggested product': m.get('product', ''), 'Owner': m.get('owner', ''), 'Next step': m.get('nextStep', ''), 'Match reasons': m.get('reasons', ''),
         'Work domain': m.get('workDomain', ''), 'Research status': 'Skip' if student or claimed in ('email', 'x', 'linkedin') else 'Pending',
         'Status': 'New', 'Assigned to': '', 'Team notes': '', 'Merch given': False, 'Returning visitor': 'Yes' if returning else '',
         'Tier': '', 'Claim': {'': 'Claimed', 'review': 'Check at booth'}.get(claimed, 'Already claimed'), 'Claim reason': reason if claimed else '',
         'Duplicate of': dup if claimed else '', 'Telegram check': '', 'Telegram account': '', 'Telegram ID': '',
         'Followed X': '', 'Followed LinkedIn': '', 'Kleros 101': '', 'Quiz wrong picks': '', 'Source': 'kiosk' if d.get('kiosk') else 'qr',
         'Event': config()['event'], 'Client ID': d['id'], 'Client time': d.get('ts', ''), 'Identity keys': ' '.join(got.get('keys') or []),
         'Matching version': config()['version'], 'Priority rank': m.get('priorityRank', 3), 'Level rank': m.get('levelRank', 4)}
    STATE['rows'].append(r)
    return dict(status(r), ticket=r['Ticket'])


def verify(d):
    r = find(str(d.get('id') or ''))
    if not r:
        return {'ok': True, 'pending': True}
    if r['Claim'] == 'Claimed':
        s = d.get('steps') or {}
        if s.get('x'):
            r['Followed X'] = 'Tapped'
        if s.get('linkedin'):
            r['Followed LinkedIn'] = 'Tapped'
        if s.get('quiz'):
            r['Kleros 101'] = 'Passed'
            r['Quiz wrong picks'] = s.get('wrong', 0)
        if d.get('tg') and r['Telegram check'] != 'Joined' and STATE['tg'] != 'offline':
            tgid = STATE['tgid'] or str(1000000 + STATE['rows'].index(r))
            other = next((x for x in STATE['rows'] if x is not r and x['Claim'] in ('Claimed', 'Check at booth') and x['Telegram ID'] == tgid), None)
            if STATE['tg'] == 'joined':
                r['Identity keys'] = (r['Identity keys'] + ' t:' + tgid).strip()
            if STATE['claimed'] == 'telegram' or (STATE['tg'] == 'joined' and other):
                r.update({'Claim': 'Already claimed', 'Claim reason': 'telegram', 'Telegram check': 'Already used', 'Duplicate of': other['Ticket'] if other else 'K-DEMO22'})
            elif STATE['tg']:
                r['Telegram check'] = {'joined': 'Joined', 'not_member': 'Not joined yet', 'error': 'Check failed'}[STATE['tg']]
                if STATE['tg'] == 'joined':
                    r.update({'Telegram account': '@visitor', 'Telegram ID': tgid, 'Telegram': '@visitor'})
    return status(r)


def redeem(d):
    r = find(str(d.get('id') or ''))
    if not r:
        return {'ok': False, 'error': 'ticket not found'}
    if not r['Merch given']:
        if r['Claim'] == 'Already claimed':
            return {'ok': False, 'error': 'Already claimed: this person got merch on another check-in.'}
        if r['Claim'] == 'Check at booth':
            r['Claim'] = 'Claimed'
            tier_of(r)
        r['Merch given'] = True
    return status(r)


def connect(d):
    if any(h['Request ID'] == d.get('rid') for h in STATE['hot']):
        return {'ok': True, 'duplicate': True}
    link = str(d.get('link') or '')
    if not all(str(d.get(k) or '').strip() for k in ('rid', 'name', 'company', 'email', 'project', 'timing')) or '.' not in link or len(link) > 300:
        return {'ok': False, 'error': 'invalid request'}
    # Like the backend: only the visitor's own check-in (client id, or ticket + same email) gets Wants call; an email
    # match alone only fills Check-in ticket. The answer never carries a ticket.
    email = str(d.get('email', '')).strip().lower()
    cid = str(d.get('checkin') or '')
    r = next((x for x in STATE['rows'] if cid and x['Client ID'] == cid), None) or \
        next((x for x in STATE['rows'] if d.get('ticket') and x['Ticket'] == d.get('ticket') and x['Email'].strip().lower() == email), None)
    if r:
        r['Wants call'] = 'Yes'
    else:
        r = next((x for x in reversed(STATE['rows']) if x['Email'].strip().lower() == email), None)
    STATE['hot'].append({'Sent at': datetime.now(timezone.utc).isoformat(), 'Name': d.get('name'), 'Company': d.get('company'), 'Email': d.get('email'),
                         'Their project': d.get('project'), 'Project link': link, 'Timing': d.get('timing'), 'Talked to at the booth': d.get('met', ''),
                         'Check-in ticket': r['Ticket'] if r else '', 'Status': 'New', 'Event': config()['event'], 'Request ID': d.get('rid')})
    return {'ok': True}


def keyed(d, a):
    key = d.get('key')
    if a == 'leads':
        if key != DASH:
            return {'ok': False, 'error': 'unauthorised'}
        return {'ok': True, 'rows': STATE['rows'], 'event': config()['event'], 'status': STATE['status'], 'matchingVersion': config()['version'],
                'tiers': [t['name'] for t in config()['tiers']]}
    if a in ('merch', 'hot'):
        if key != DASH:
            return {'ok': False, 'error': 'unauthorised'}
        r = find(str(d.get('id') or ''))
        if not r:
            return {'ok': False, 'error': 'ticket not found'}
        if a == 'hot':
            r['Wants call'] = 'Yes'
            r['Assigned to'] = r['Assigned to'] or d.get('by', '')
            r['Team notes'] = 'Flagged at booth by %s. %s' % (d.get('by', ''), r['Team notes'])
            return {'ok': True}
        giving = d.get('value') not in (False, 'false')
        if giving and r['Claim'] == 'Already claimed':
            return {'ok': False, 'error': 'Already claimed: this person got merch on another check-in.'}
        if giving and r['Claim'] == 'Check at booth':
            r['Claim'] = 'Claimed'
            tier_of(r)
        r['Merch given'] = giving
        return {'ok': True}
    if a == 'queue':
        if key not in (AGENT, DASH):
            return {'ok': False, 'error': 'unauthorised'}
        rows = sorted([r for r in STATE['rows'] if r['Research status'] == 'Pending'], key=lambda r: (r['Priority rank'], r['Level rank'], -(r['Fit score'] or 0)))
        rows = rows[:int(d.get('limit') or 25)]
        if key == AGENT:   # public professional fields and the email domain only, like the backend
            rows = [dict({k: r[k] for k in AGENT_COLS if k in r}, **{'Email domain': r['Email'].partition('@')[2]}) for r in rows]
        return {'ok': True, 'rows': rows, 'researchColumns': [], 'lists': {}, 'matchingVersion': config()['version']}
    if a == 'enrich':
        if key != AGENT:
            return {'ok': False, 'error': 'unauthorised'}
        r = next((x for x in STATE['rows'] if x['Ticket'] == d.get('ticket')), None)
        if not r:
            return {'ok': False, 'error': 'ticket not found'}
        return {'ok': True, 'written': list((d.get('fields') or {}).keys())}
    return None


def handle(d):
    a = d.get('action') or ''
    out = keyed(d, a)
    if out is not None:
        return out
    if a not in ('', 'verify', 'connect', 'kiosk', 'redeem'):
        return {'ok': False, 'error': 'bad request'}
    if STATE['status'] != 'open':
        return {'ok': True, 'closed': True}
    if a == 'kiosk':
        return {'ok': True} if d.get('key') == KIOSK else {'ok': False, 'error': 'unauthorised'}
    if a == 'redeem':
        return redeem(d)
    return verify(d) if a == 'verify' else connect(d) if a == 'connect' else check_in(d)


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def _json(self, code, obj):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'content-type')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_OPTIONS(self):
        self._json(204, {})

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        q = dict(urllib.parse.parse_qsl(u.query, keep_blank_values=True))
        if u.path == '/set':
            with LOCK:
                STATE.update({k: v for k, v in q.items() if k in ('status', 'claimed', 'tg', 'tgid', 'fail')})
                if 'reset' in q:
                    STATE.update(rows=[], hot=[], log=[])
                return self._json(200, {k: v for k, v in STATE.items() if k not in ('rows', 'hot')})
        if u.path == '/state':
            return self._json(200, STATE)
        if u.path == '/exec':
            return self._json(200, {'ok': True, 'service': 'kleros-booth', 'status': STATE['status']} if 'hook' not in q else {'ok': False, 'error': 'gone'})
        if u.path.startswith('/blog/members/api/integrity-token'):
            self.send_response(200)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Content-Length', '3')
            self.end_headers()
            return self.wfile.write(b'tok')
        return super().do_GET()

    def do_POST(self):
        body = self.rfile.read(int(self.headers.get('Content-Length', 0) or 0)).decode('utf-8', 'replace')
        if self.path.startswith('/blog/members/api/send-magic-link'):
            try:
                email = json.loads(body).get('email', '')
            except ValueError:
                email = ''
            STATE['log'].append('ghost-signup ' + email)
            return self._json(201, {})
        if not self.path.startswith('/exec'):
            return self._json(404, {'ok': False, 'error': 'not found'})
        if 'hook=' in self.path:
            return self._json(200, {'ok': False, 'error': 'gone'})
        try:
            d = json.loads(body or 'null')
        except ValueError:
            d = None
        with LOCK:
            out = handle(d) if isinstance(d, dict) else {'ok': False, 'error': 'bad request'}
            STATE['log'].append('%s %s -> %s' % ((d or {}).get('action') or 'checkin' if isinstance(d, dict) else '?',
                                                 (d or {}).get('email', '') if isinstance(d, dict) else '', json.dumps(out)[:160]))
        return self._json(200, out)


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8790
    if not os.path.isdir(ROOT):
        sys.exit('tests/.www is missing: run bash tests/demo.sh first')
    print('mock backend on http://127.0.0.1:%d/ (serving %s)' % (port, ROOT))
    http.server.ThreadingHTTPServer(('127.0.0.1', port), H).serve_forever()
