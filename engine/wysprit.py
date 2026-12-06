"""Wysprit Mod Menu: the admin code, the send history (Supabase) and the developer mode.

Admin code: the app keeps only a PBKDF2 hash of it (ADMIN_SALT, ADMIN_HASH). A right code gives the page a token for
12 hours; five wrong ones in a row lock the check for 60 seconds. The code itself is kept in memory only while the admin
panel is open, because the Supabase history function checks it again on the server.

Send history: when a send back to the PS5 ends (sent or failed), the app adds one row to the Supabase table
wysprit_sends: a random install ID made on this computer, the app version, the system, the result, how many saves and
the list of changes. Nothing that names the player, the PSN account, the console or the network. The player can turn it
off (shareHistory in wysprit-settings.json, a switch on the page). Reading the history needs the admin code, checked by
the database function wysprit_admin_history (supabase/migrations).

Supabase address and public key: wysprit-config.json next to the app (the GitHub build writes it from the repository's
secrets), or the environment variables WYSPRIT_SUPABASE_URL and WYSPRIT_SUPABASE_KEY. Without them the history is off.
"""
import hashlib
import hmac
import json
import os
import platform
import re
import secrets
import subprocess
import threading
import time
import uuid
from pathlib import Path

ADMIN_SALT = '68f6bdec90a4aac5dff7186114120c2f'
ADMIN_HASH = 'fa4e4ea64421fd24988d719a11f4f77b4ab2a9b0dd0a9d3e8b2c66705bec011a'
ITERATIONS = 600000
TOKEN_LIFE = 12 * 3600
TABLE = 'wysprit_sends'

_lock = threading.Lock()
_tokens = {}                      # token -> (expires, code)
_fails = {'n': 0, 'until': 0.0}


class Ctx:
    root = None                   # set by app.py: the app folder (ROOT) and the data folder (DATA)
    data = None
    version = '?'
    curl = None                   # updater.curl_path


def setup(root, data, version, curl_path):
    Ctx.root, Ctx.data, Ctx.version, Ctx.curl = Path(root), Path(data), version, curl_path


# ---------------- settings and config ----------------
def _settings_path():
    return Ctx.data / 'wysprit-settings.json'


def settings():
    try:
        s = json.loads(_settings_path().read_text('utf-8'))
        return s if isinstance(s, dict) else {}
    except (OSError, ValueError):
        return {}


def save_settings(**kw):
    s = settings()
    s.update(kw)
    Ctx.data.mkdir(parents=True, exist_ok=True)
    _settings_path().write_text(json.dumps(s, indent=1), 'utf-8')
    return s


def config():
    url = os.environ.get('WYSPRIT_SUPABASE_URL', '')
    key = os.environ.get('WYSPRIT_SUPABASE_KEY', '')
    if not (url and key):
        for p in (Ctx.data / 'wysprit-config.json', Ctx.root / 'wysprit-config.json'):
            try:
                c = json.loads(p.read_text('utf-8'))
                url, key = c.get('supabaseUrl', ''), c.get('supabaseKey', '')
                if url and key:
                    break
            except (OSError, ValueError, AttributeError):
                continue
    if not re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co', url or '') or not key:
        return None
    return {'url': url, 'key': key}


def install_id():
    s = settings()
    iid = s.get('installId')
    if not (isinstance(iid, str) and re.fullmatch(r'[0-9a-f-]{36}', iid)):
        iid = str(uuid.uuid4())
        save_settings(installId=iid)
    return iid


def share_history():
    return settings().get('shareHistory', True) is not False


def public():
    """What the page shows: whether the history is on, set up, and whether the notice was seen."""
    s = settings()
    return {'shareHistory': share_history(), 'historyReady': config() is not None, 'noticeSeen': bool(s.get('noticeSeen'))}


# ---------------- admin code ----------------
def unlock(code):
    now = time.time()
    with _lock:
        if now < _fails['until']:
            return {'ok': False, 'error': 'locked', 'wait': int(_fails['until'] - now) + 1}
    code = str(code or '').strip().upper()
    good = 0 < len(code) <= 64 and hmac.compare_digest(
        hashlib.pbkdf2_hmac('sha256', code.encode(), bytes.fromhex(ADMIN_SALT), ITERATIONS).hex(), ADMIN_HASH)
    with _lock:
        if not good:
            _fails['n'] += 1
            if _fails['n'] >= 5:
                _fails.update(n=0, until=now + 60)
            return {'ok': False, 'error': 'wrong_code'}
        _fails['n'] = 0
        token = secrets.token_urlsafe(24)
        for t in [t for t, (exp, _) in _tokens.items() if exp < now]:
            del _tokens[t]
        _tokens[token] = (now + TOKEN_LIFE, code)
    return {'ok': True, 'token': token, 'expires': int(now + TOKEN_LIFE)}


def admin_code(token):
    """The code behind a valid token, or None."""
    with _lock:
        v = _tokens.get(str(token or ''))
        if not v or v[0] < time.time():
            return None
        return v[1]


def lock(token):
    with _lock:
        _tokens.pop(str(token or ''), None)


# ---------------- Supabase over HTTPS (curl: the system's certificates, as the updater does) ----------------
def _call(method, path, body=None, timeout=15, minimal=False):
    cfg = config()
    if not cfg:
        raise RuntimeError('history_not_set_up')
    args = [Ctx.curl() if Ctx.curl else 'curl', '-sS', '--max-time', str(timeout), '-X', method,
            '-H', 'apikey: ' + cfg['key'], '-H', 'Authorization: Bearer ' + cfg['key'],
            '-H', 'Content-Type: application/json', '-w', '\n%{http_code}', cfg['url'] + path]
    if body is not None:
        args[1:1] = ['--data-binary', '@-']
    if minimal:
        args[1:1] = ['-H', 'Prefer: return=minimal']
    p = subprocess.run(args, input=json.dumps(body) if body is not None else None, capture_output=True, text=True,
                       timeout=timeout + 5, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    out, _, status = p.stdout.rpartition('\n')
    if p.returncode != 0:
        raise RuntimeError('network: ' + (p.stderr.strip()[:200] or 'curl %d' % p.returncode))
    if not status.isdigit() or int(status) >= 300:
        raise RuntimeError('http %s: %s' % (status, out[:200]))
    return json.loads(out) if out.strip() else None


def _os_name():
    return {'Darwin': 'macOS', 'Windows': 'Windows', 'Linux': 'Linux'}.get(platform.system(), platform.system()) + \
        ' ' + platform.machine()


def _changes(slots):
    out = []
    for s in slots or []:
        for c in s.get('changes') or []:
            if not isinstance(c, dict):
                continue
            label = str(c.get('label') or c.get('kind') or '')[:80]
            if not label:
                continue
            out.append({'save': str(s.get('subtitle') or s.get('inner') or '')[:40], 'label': label,
                        'from': str(c.get('from', ''))[:60], 'to': str(c.get('to', ''))[:60]})
            if len(out) >= 60:
                return out
    return out


def record_send(ok, error_code=None, slots=None, other_account=False, platform_name=None, test=False):
    """One row in wysprit_sends, in the background; never fails the send itself."""
    if not test and not share_history():
        return
    if not config():
        return
    row = {'install_id': install_id(), 'app_version': str(Ctx.version)[:20], 'os': _os_name()[:40],
           'status': 'ok' if ok else 'error', 'error_code': (str(error_code)[:60] if error_code else None),
           'platform': (str(platform_name)[:20] if platform_name else 'ps5'),
           'saves': len([s for s in slots or [] if s.get('modified')]) or len(slots or []),
           'changes': _changes(slots), 'other_account': bool(other_account), 'test': bool(test)}

    def go():
        try:
            _call('POST', '/rest/v1/' + TABLE, row, minimal=True)
        except Exception as e:      # noqa: BLE001  the history is best effort
            print('wysprit history:', e, flush=True)
    threading.Thread(target=go, daemon=True).start()
    return row


def history(token, limit=200, offset=0):
    code = admin_code(token)
    if not code:
        return {'ok': False, 'error': 'locked'}
    if not config():
        return {'ok': False, 'error': 'history_not_set_up'}
    try:
        rows = _call('POST', '/rest/v1/rpc/wysprit_admin_history',
                     {'code': code, 'max_rows': max(1, min(int(limit), 1000)), 'skip': max(0, int(offset))})
    except Exception as e:          # noqa: BLE001
        return {'ok': False, 'error': str(e)[:300]}
    return {'ok': True, 'rows': rows or []}
