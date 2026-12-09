"""Bounded static staging transaction. No operations on import."""
import hashlib
import json
import os
import re
import stat
import subprocess
import sys
import tarfile
from pathlib import Path

BASE = Path('/opt/studio/staging')
VHOST = Path('/etc/caddy/conf.d/website-origin-staging.caddy')
ARCHIVE_BASE = Path('/tmp')


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def inventory(root):
    rows = []
    for directory, dirs, files in os.walk(root, followlinks=False):
        for name in ['.'] + sorted(dirs) + sorted(files):
            file = Path(directory) / name
            s = file.lstat()
            if stat.S_ISLNK(s.st_mode) or not (stat.S_ISDIR(s.st_mode) or stat.S_ISREG(s.st_mode)):
                raise ValueError('unsupported preserved-root entry')
            row = [str(file.relative_to(root)), s.st_mode, s.st_uid, s.st_gid, s.st_size if file.is_file() else None, s.st_mtime_ns]
            if file.is_file():
                h = hashlib.sha256()
                with file.open('rb') as stream:
                    for chunk in iter(lambda: stream.read(1024 * 1024), b''):
                        h.update(chunk)
                row.append(h.hexdigest())
            rows.append(row)
    return digest(json.dumps(sorted(rows), separators=(',', ':')).encode())


def open_regular(file, maximum=None):
    for parent in file.parents:
        if parent.is_symlink() or not parent.is_dir():
            raise ValueError('unsafe transaction parent')
    s = file.lstat()
    if not stat.S_ISREG(s.st_mode) or s.st_nlink != 1 or maximum is not None and s.st_size > maximum:
        raise ValueError('unsafe transaction file')
    fd = os.open(file, os.O_RDONLY | getattr(os, 'O_NOFOLLOW', 0))
    actual = os.fstat(fd)
    if (actual.st_dev, actual.st_ino, actual.st_nlink, actual.st_size, actual.st_mtime_ns) != (s.st_dev, s.st_ino, 1, s.st_size, s.st_mtime_ns):
        os.close(fd)
        raise ValueError('transaction file changed during open')
    return os.fdopen(fd, 'rb')


def regular(file):
    with open_regular(file, 1024 * 1024) as stream:
        return stream.read()


def root_line(raw, root):
    matches = list(re.finditer(rb'(?m)^[ \t]*root[ \t]+\*[ \t]+([^\s]+)[ \t]*\r?$', raw))
    if len(matches) != 1 or matches[0].group(1).decode() != str(root):
        raise ValueError('vhost root preimage differs')
    return matches[0].span(1)


def atomic(file, raw, mode=0o644):
    temp = file.with_name(file.name + '.immutable-tmp')
    fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, mode)
    try:
        if hasattr(os, 'fchmod'):
            os.fchmod(fd, mode)
        else:
            os.chmod(temp, mode)
        with os.fdopen(fd, 'wb') as stream:
            stream.write(raw)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp, file)
    finally:
        if temp.exists():
            temp.unlink()


def caddy():
    subprocess.run(['caddy', 'validate', '--config', '/etc/caddy/Caddyfile'], check=True, stdout=subprocess.DEVNULL)
    subprocess.run(['systemctl', 'reload', 'caddy'], check=True)


def rollback(state):
    pre = bytes.fromhex(state['preimage'])
    post = bytes.fromhex(state['postimage'])
    now = regular(VHOST)
    if now == post:
        atomic(VHOST, pre, state['vhostMode'])
        caddy()
    elif now != pre:
        raise ValueError('rollback refused: vhost changed by another writer')
    if inventory(Path(state['oldRoot'])) != state['oldInventory']:
        raise ValueError('preserved old root inventory changed')


def run(request):
    old = Path(request['oldRoot'])
    new = Path(request['newRoot'])
    stamp = request['stamp']
    if not re.fullmatch(r'\d{14}', stamp) or not re.fullmatch(r'website-variant-S[1-9]\d*-[a-f0-9]{24}', new.name):
        raise ValueError('invalid immutable root identity')
    if old.parent != BASE or new.parent != BASE or old == new:
        raise ValueError('immutable roots outside staging')
    if not re.fullmatch(r'website(?:-variant-S[1-9]\d*-[a-f0-9]{24})?', old.name):
        raise ValueError('old root outside website family')
    for root in [BASE, old, VHOST.parent, *BASE.parents, *VHOST.parent.parents]:
        if root.is_symlink() or not root.is_dir():
            raise ValueError('unsafe staging parent')
    state_file = new / '.rollback' / stamp / 'immutable-state.json'
    mode = request['mode']
    if mode in ['rollback', 'finish']:
        for directory in [new, new / '.rollback', state_file.parent]:
            if directory.is_symlink() or not directory.is_dir():
                raise ValueError('unsafe immutable transaction directory')
        state = json.loads(regular(state_file))
        if state['oldRoot'] != str(old) or state['newRoot'] != str(new):
            raise ValueError('transaction association mismatch')
        if mode == 'rollback':
            rollback(state)
        else:
            if regular(VHOST) != bytes.fromhex(state['postimage']) or inventory(old) != state['oldInventory']:
                raise ValueError('immutable postimage changed')
        return {'mode': mode, 'oldInventory': state['oldInventory'], 'oldRootPreserved': True}
    if mode != 'activate' or new.exists():
        raise ValueError('immutable root already exists or mode invalid')
    pre = regular(VHOST)
    if digest(pre) != request['vhostSha256']:
        raise ValueError('vhost preimage hash differs')
    start, end = root_line(pre, old)
    post = pre[:start] + str(new).encode() + pre[end:]
    old_inventory = inventory(old)
    archive = Path(request['archive'])
    if archive.parent != ARCHIVE_BASE or not re.fullmatch(r'vaultspark-staging-\d{14}\.tgz', archive.name):
        raise ValueError('archive path outside transaction')
    with open_regular(archive) as stream:
        h = hashlib.sha256()
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(chunk)
        if h.hexdigest() != request['archiveSha256']:
            raise ValueError('archive hash differs')
        stream.seek(0)
        new.mkdir(mode=0o755)
        with tarfile.open(fileobj=stream, mode='r:gz') as tar:
            members = tar.getmembers()
            if len(members) != request['count'] or len({m.name for m in members}) != len(members):
                raise ValueError('archive inventory count differs')
            for member in members:
                if not member.isfile() or member.name.startswith('/') or any(p in ['', '.', '..'] for p in member.name.split('/')):
                    raise ValueError('unsafe archive member')
                target = new / member.name
                target.parent.mkdir(parents=True, exist_ok=True)
                with tar.extractfile(member) as source, target.open('xb') as output:
                    for chunk in iter(lambda: source.read(1024 * 1024), b''):
                        output.write(chunk)
                target.chmod(0o644)
        stream.seek(0)
        after = hashlib.sha256()
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            after.update(chunk)
        if after.hexdigest() != request['archiveSha256']:
            raise ValueError('archive changed during extraction')
    for directory, _, _ in os.walk(new):
        Path(directory).chmod(0o755)
    state = {'oldRoot': str(old), 'newRoot': str(new), 'oldInventory': old_inventory,
             'preimage': pre.hex(), 'postimage': post.hex(), 'vhostMode': stat.S_IMODE(VHOST.stat().st_mode)}
    state_file.parent.mkdir(parents=True, mode=0o700)
    (new / '.rollback').chmod(0o700)
    atomic(state_file, (json.dumps(state) + '\n').encode(), 0o600)
    if regular(VHOST) != pre or inventory(old) != old_inventory:
        raise ValueError('preimage changed before activation')
    try:
        atomic(VHOST, post, state['vhostMode'])
        caddy()
        if regular(VHOST) != post or inventory(old) != old_inventory:
            raise ValueError('postimage differs')
    except BaseException:
        rollback(state)
        raise
    archive.unlink()
    return {'mode': mode, 'oldInventory': old_inventory, 'oldRootPreserved': True, 'count': len(members)}


if __name__ == '__main__':
    import base64
    import fcntl
    if os.geteuid() != 0:
        raise ValueError('root-owned static deployment required')
    owner = VHOST.lstat()
    if owner.st_uid != 0 or owner.st_gid != 0:
        raise ValueError('existing vhost ownership must remain root:root')
    request = json.loads(base64.b64decode(sys.argv[1], validate=True))
    with open('/var/lock/website-staging-rollback.lock', 'a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        print(json.dumps(run(request)))
