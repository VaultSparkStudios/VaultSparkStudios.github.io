#!/usr/bin/env python3
"""Forced-command receiver for the staging-only Desk release key.

Install root-owned at /usr/local/sbin/vss-desk-content-receiver with the
matching root-owned path rules at /usr/local/etc/vss-desk-content-paths.json.
The SSH key can invoke only this program; no caller-provided command or path is
executed. The served logical staging site is resolved only from its root-owned canonical vhost; production is unreachable here.
"""
import hashlib
import io
import json
import os
import re
import shutil
import stat
from contextlib import contextmanager
import sys
import tarfile
import tempfile
from datetime import datetime, timezone
from pathlib import Path

VHOST = Path('/etc/caddy/conf.d/website-origin-staging.caddy')
HEADERS = Path('/etc/caddy/vaultspark-staging-headers.caddy')
STATIC_LOCK = Path('/run/lock/vaultspark-S418-static.lock')
RULES = Path('/usr/local/etc/vss-desk-content-paths.json')
MANIFEST = '.cache/staging-desk-release.json'
# S423, founder-approved 2026-12-12: the Desk overlay reached 872 of 1,024 files, so
# the release limits are three times their old values. Per-file limits are unchanged.
MAX_ARCHIVE_BYTES = 150 * 1024 * 1024
MAX_FILE_BYTES = 15 * 1024 * 1024
MAX_TOTAL_BYTES = 450 * 1024 * 1024
MAX_FILES = 300
MAX_VARIANT_FILES = 3072
MAX_MANIFEST_BYTES = 200_000
MAX_VARIANT_MANIFEST_BYTES = 1_572_864
SHA = re.compile(r'^[0-9a-f]{40}$')


class LimitedReader:
    def __init__(self, source):
        self.source = source
        self.total = 0

    def read(self, size=-1):
        chunk = self.source.read(size)
        self.total += len(chunk)
        if self.total > MAX_ARCHIVE_BYTES:
            raise ValueError('compressed archive exceeds limit')
        return chunk


def allowed_path(value, rules):
    if not isinstance(value, str) or len(value) > 240:
        return False
    if value.startswith('/') or '\\' in value or '\x00' in value:
        return False
    if any(part in ('', '.', '..') for part in value.split('/')):
        return False
    return value in rules['exact'] or any(re.fullmatch(pattern, value) for pattern in rules['patterns'])


def trusted_metadata(value, directory=False):
    kind = stat.S_ISDIR if directory else stat.S_ISREG
    if not kind(value.st_mode) or value.st_uid != 0 or value.st_mode & 0o022 or (not directory and value.st_nlink != 1):
        raise ValueError('untrusted staging path metadata')


def owned_path(file, directory=False):
    trusted_metadata(os.lstat(file), directory)
    for parent in file.parents:
        trusted_metadata(os.lstat(parent), True)


def owned_config(file):
    maximum = 524288 if file == HEADERS else 65536
    owned_path(file)
    fd = os.open(file, os.O_RDONLY | os.O_NOFOLLOW)
    try:
        current = os.fstat(fd)
        trusted_metadata(current)
        if (current.st_dev, current.st_ino) != (os.lstat(file).st_dev, os.lstat(file).st_ino):
            raise ValueError('staging config identity changed')
        with os.fdopen(fd, 'rb', closefd=False) as stream:
            raw = stream.read(maximum + 1)
        if len(raw) > maximum:
            raise ValueError('staging config exceeds bound')
        return raw
    finally:
        os.close(fd)


def parse_origin_root(text):
    # Exact existing origin producer grammar, with only the owned root variable.
    lines = [line.strip() for line in text.splitlines() if line.strip() and not line.lstrip().startswith('#')]
    tail = ['import /etc/caddy/vaultspark-staging-headers.caddy', 'encode zstd gzip',
            'file_server', 'handle_errors {', 'rewrite * /404.html', 'file_server', '}', '}']
    if len(lines) != 10 or lines[0] != 'website-origin.staging.vaultsparkstudios.com {' or lines[2:] != tail:
        raise ValueError('ambiguous or unsupported staging vhost')
    match = re.fullmatch(r'root \* (/opt/studio/staging/(?:website|website-variant-S[0-9]+-[a-f0-9]{24}))', lines[1])
    if not match:
        raise ValueError('staging root outside owned website family')
    return Path(match.group(1))


def resolve_staging_root():
    vhost, headers = owned_config(VHOST), owned_config(HEADERS)
    if re.search(rb'^[ \t]*(?:root|import)[ \t]', headers, re.M):
        raise ValueError('staging headers cannot select another root or import')
    root = parse_origin_root(vhost.decode('utf8'))
    owned_path(root, True)
    return root, (vhost, headers)


@contextmanager
def static_lock():
    # Same already-established coordination lock as the S418 static activator.
    import fcntl
    fd = os.open(STATIC_LOCK, os.O_CREAT | os.O_NOFOLLOW | os.O_RDWR, 0o600)
    acquired = False
    try:
        trusted_metadata(os.fstat(fd))
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            acquired = True
        except BlockingIOError:
            raise ValueError('staging static activation already active')
        yield
    finally:
        if acquired:
            fcntl.flock(fd, fcntl.LOCK_UN)
        os.close(fd)


def require_baseline(root, baseline):
    served = json.loads(root.joinpath('api/build-sha.json').read_text(encoding='utf8'))
    if served.get('sha') != baseline:
        raise ValueError('staging baseline changed')


def within_root(value, root):
    target = root.joinpath(value)
    parent = str(target.parent.resolve())
    root = str(root.resolve())
    if parent != root and not parent.startswith(root + os.sep):
        raise ValueError('path leaves staging root')
    if target.is_symlink():
        raise ValueError('symlink target refused')
    return target


def validate_variant(root, manifest, received):
    proof = manifest.get('variant')
    stamp = manifest.get('variantStamp')
    if not isinstance(proof, dict) or not isinstance(stamp, dict):
        raise ValueError('variant proof missing')
    def hashed(value):
        return hashlib.sha256(json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode('utf8')).hexdigest()
    body = {key: value for key, value in proof.items() if key != 'associationSha256'}
    if proof.get('associationSha256') != hashed(body):
        raise ValueError('variant association digest')
    baseline = proof.get('baseline', {})
    if (proof.get('kind') != 'desk-baseline-shell-variant-v1' or proof.get('role') != 'staging'
            or proof.get('origin') != 'https://website-origin.staging.vaultsparkstudios.com'
            or proof.get('sourceCommit') != manifest['headSha'] or baseline.get('sha') != manifest['baselineSha']
            or not re.fullmatch(r'[a-f0-9]{64}', str(proof.get('planId', '')))):
        raise ValueError('variant role/source/baseline')
    source, prepared = proof.get('sourceRows'), proof.get('preparedRows')
    if not isinstance(source, list) or not isinstance(prepared, list) or not source or len(source) != len(prepared):
        raise ValueError('variant source/prepared rows')
    for rows in (source, prepared):
        if ([row.get('file') for row in rows] != sorted(received)
                or any(not re.fullmatch(r'[a-f0-9]{64}', str(row.get('sha256', '')))
                       or type(row.get('bytes')) is not int or not 0 <= row['bytes'] <= MAX_FILE_BYTES for row in rows)):
            raise ValueError('variant row set or bounds')
    for row in prepared:
        file, digest = received[row['file']]
        if digest != row['sha256'] or file.stat().st_size != row['bytes']:
            raise ValueError('variant prepared file mismatch')
    raw_equal = all(a['sha256'] == b['sha256'] and a['bytes'] == b['bytes'] for a, b in zip(source, prepared))
    if proof.get('rawSourceEqual') is not raw_equal:
        raise ValueError('variant source-equality claim')
    expected = {'kind': proof['kind'], 'role': 'staging', 'planId': proof['planId'], 'sourceCommit': proof['sourceCommit'],
                'baselineSha': baseline['sha'], 'baselineMarkerSha256': baseline.get('markerSha256'),
                'baselineShellManifestSha256': baseline.get('shellManifestSha256'),
                'sourceManifestSha256': proof.get('sourceManifestSha256'),
                'sourceSetSha256': hashed([[r['file'], r['sha256']] for r in source]),
                'preparedSetSha256': hashed([[r['file'], r['sha256']] for r in prepared]),
                'associationSha256': proof['associationSha256'], 'rawSourceEqual': raw_equal}
    if stamp != expected:
        raise ValueError('variant stamp differs')
    marker_bytes = within_root('api/build-sha.json', root).read_bytes()
    shell_bytes = within_root('assets/shell-manifest.json', root).read_bytes()
    if (hashlib.sha256(marker_bytes).hexdigest() != baseline.get('markerSha256')
            or hashlib.sha256(shell_bytes).hexdigest() != baseline.get('shellManifestSha256')):
        raise ValueError('staging raw marker or shell manifest changed')
    shell = json.loads(shell_bytes).get('assets', {})
    assets = proof.get('baselineAssets')
    if not isinstance(assets, list) or len({a.get('path') for a in assets}) != len(assets):
        raise ValueError('variant baseline assets invalid')
    import base64
    for asset in assets:
        row = shell.get(asset.get('key'), {})
        if row.get('path') != asset.get('path') or row.get('source') != asset.get('source'):
            raise ValueError('variant baseline logical role')
        file = within_root(asset['path'], root)
        info = file.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_size > MAX_FILE_BYTES:
            raise ValueError('variant baseline asset file')
        data = file.read_bytes()
        if (len(data) != asset.get('bytes') or hashlib.sha256(data).hexdigest() != asset.get('sha256')
                or 'sha384-' + base64.b64encode(hashlib.sha384(data).digest()).decode('ascii') != asset.get('sri')):
            raise ValueError('variant baseline asset changed')
    return expected


def require_manifest_bound(manifest, size):
    maximum = MAX_VARIANT_MANIFEST_BYTES if isinstance(manifest, dict) and manifest.get('schemaVersion') == 2 else MAX_MANIFEST_BYTES
    if size > maximum:
        raise ValueError('manifest version byte limit exceeded')


def require_member_bound(manifest, count, size):
    maximum = MAX_VARIANT_FILES if isinstance(manifest, dict) and manifest.get('schemaVersion') == 2 else MAX_FILES
    if size > MAX_FILE_BYTES or count >= maximum:
        raise ValueError('archive file limit exceeded')


def receive_locked():
    if os.geteuid() != 0:
        raise ValueError('receiver must run through its exact sudo rule')
    if os.environ.get('SSH_ORIGINAL_COMMAND', '') not in ('', 'deploy-desk-content'):
        raise ValueError('SSH command refused')
    root, config = resolve_staging_root()
    rules = json.loads(RULES.read_text(encoding='utf8'))
    if rules.get('schemaVersion') != 1:
        raise ValueError('path rules version mismatch')
    with tempfile.TemporaryDirectory(prefix='vss-desk-release-') as scratch:
        scratch_path = Path(scratch)
        archive = tarfile.open(fileobj=LimitedReader(sys.stdin.buffer), mode='r|gz')
        manifest = None
        received = {}
        total = 0
        for member in archive:
            if not member.isfile() or member.issym() or member.islnk():
                raise ValueError('archive contains a non-regular member')
            name = member.name
            if name == MANIFEST:
                if manifest is not None or member.size > MAX_VARIANT_MANIFEST_BYTES:
                    raise ValueError('duplicate or oversized manifest')
                manifest = json.loads(archive.extractfile(member).read().decode('utf8'))
                require_manifest_bound(manifest, member.size)
                continue
            if not allowed_path(name, rules) or name in received:
                raise ValueError('archive path refused')
            require_member_bound(manifest, len(received), member.size)
            total += member.size
            if total > MAX_TOTAL_BYTES:
                raise ValueError('archive total limit exceeded')
            source = archive.extractfile(member)
            target = scratch_path.joinpath(str(len(received)))
            digest = hashlib.sha256()
            with target.open('wb') as output:
                while True:
                    block = source.read(1024 * 1024)
                    if not block:
                        break
                    digest.update(block)
                    output.write(block)
            received[name] = (target, digest.hexdigest())
        archive.close()
        if not isinstance(manifest, dict) or manifest.get('schemaVersion') not in (1, 2):
            raise ValueError('manifest missing or invalid')
        baseline = manifest.get('baselineSha')
        head = manifest.get('headSha')
        files = manifest.get('files')
        if not SHA.fullmatch(str(baseline)) or not SHA.fullmatch(str(head)):
            raise ValueError('commit identifier invalid')
        if not isinstance(files, dict) or set(files) != set(received) or not files:
            raise ValueError('manifest file set differs from archive')
        for name, (_, digest) in received.items():
            if files[name] != digest:
                raise ValueError('file digest mismatch')
        pathset = hashlib.sha256(('\n'.join(sorted(received)) + '\n').encode('utf8')).hexdigest()
        if pathset != manifest.get('pathSetSha256'):
            raise ValueError('path set digest mismatch')
        if resolve_staging_root() != (root, config):
            raise ValueError('staging target changed during upload')
        require_baseline(root, baseline)
        variant_stamp = validate_variant(root, manifest, received) if manifest['schemaVersion'] == 2 else None
        stamp = datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')
        rollback = root.joinpath('.rollback', 'desk-' + stamp)
        for name in sorted(received):
            destination = within_root(name, root)
            destination.parent.mkdir(parents=True, exist_ok=True)
            if destination.exists():
                old = rollback.joinpath(name)
                old.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(destination, old)
            temp_fd, temp_name = tempfile.mkstemp(prefix='.desk-', dir=destination.parent)
            try:
                with os.fdopen(temp_fd, 'wb') as output, received[name][0].open('rb') as source:
                    shutil.copyfileobj(source, output)
                    output.flush()
                    os.fsync(output.fileno())
                os.chmod(temp_name, 0o644)
                os.replace(temp_name, destination)
            finally:
                if os.path.exists(temp_name):
                    os.unlink(temp_name)
        receipt = {
            'schemaVersion': '1.1',
            'generatedAt': datetime.now(timezone.utc).strftime('%Y-%m-%d'),
            'sha': baseline,
            'baselineSha': baseline,
            'builtAt': datetime.now(timezone.utc).isoformat(),
            'deployedBy': 'staging-desk-content-lane',
            'contentLaneHead': head,
            'contentLanePaths': f'{len(received)} paths',
            'contentLanePathSetSha256': pathset,
        }
        if variant_stamp is not None:
            receipt['contentLaneVariant'] = variant_stamp
        receipt_path = root.joinpath('api/build-sha.json')
        temp_fd, temp_name = tempfile.mkstemp(prefix='.desk-', dir=receipt_path.parent)
        with os.fdopen(temp_fd, 'w', encoding='utf8') as output:
            json.dump(receipt, output, indent=2)
            output.write('\n')
        os.chmod(temp_name, 0o644)
        os.replace(temp_name, receipt_path)
        print(f'STAGING_DESK_DEPLOYED {head[:12]} {len(received)} files')


def receive():
    if os.geteuid() != 0:
        raise ValueError('receiver must run through its exact sudo rule')
    with static_lock():
        receive_locked()


def self_test():
    rules = json.loads(Path('config/desk-content-paths.json').read_text(encoding='utf8'))
    good = ['index.html', 'news/index.html', 'news/2026-09-30/example/index.html',
            'news/archive/index.html', 'news/archive/2026-10/index.html',
            'news/personas/rex/index.html', 'news/directors-report/index.html',
            'assets/desk-personas/rex.webp', 'assets/news-desk.css',
            'assets/og/og-news-archive-2026-10.png',
            'assets/og/news/2026-09-30--example.png', 'api/news-desk-feed.json']
    bad = ['auth/index.html', 'news/../auth/index.html',
           'news/archive/../../auth/index.html', 'assets/desk-personas/rex.js',
           'api/security-posture.json', 'sw.js', '.github/workflows/x.yml']
    assert all(allowed_path(value, rules) for value in good)
    assert all(not allowed_path(value, rules) for value in bad)
    from types import SimpleNamespace
    from unittest.mock import patch
    template = 'website-origin.staging.vaultsparkstudios.com {\n  root * ROOT_VALUE\n  import /etc/caddy/vaultspark-staging-headers.caddy\n  encode zstd gzip\n  file_server\n  handle_errors {\n    rewrite * /404.html\n    file_server\n  }\n}\n'
    def refused(call):
        try:
            call()
        except (ValueError, FileNotFoundError):
            return True
        return False
    # Exercise the actual reader, with fake root-owned file metadata/FD only; no host read.
    # 472308 is the measured current headers byte count, not a fabricated claim about its body.
    def bounded_config_fixture(file, raw):
        metadata = SimpleNamespace(st_mode=stat.S_IFREG | 0o644, st_uid=0, st_nlink=1, st_dev=1, st_ino=2)
        with patch.object(os, 'O_NOFOLLOW', 0x20000, create=True), patch(__name__ + '.owned_path') as owner_check, patch('os.open', return_value=9) as opened, patch('os.fstat', return_value=metadata), patch('os.lstat', return_value=metadata), patch('os.fdopen', return_value=io.BytesIO(raw)), patch('os.close') as closed:
            result = owned_config(file)
            owner_check.assert_called_once_with(file)
            opened.assert_called_once_with(file, os.O_RDONLY | os.O_NOFOLLOW)
            closed.assert_called_once_with(9)
            return result
    for size in (472308, 524288):
        raw = b'#' * size
        assert bounded_config_fixture(HEADERS, raw) == raw
    assert refused(lambda: bounded_config_fixture(HEADERS, b'#' * 524289))
    for file in (VHOST, Path('/etc/caddy/unrecognized.caddy')):
        assert bounded_config_fixture(file, b'#' * 65536) == b'#' * 65536
        assert refused(lambda: bounded_config_fixture(file, b'#' * 65537))
    print('staging config bounds: measured-size472308 and headers524288 pass;524289 refuses;vhost/default65536 retained')
    legacy = '/opt/studio/staging/website'
    variant = legacy + '-variant-S415-' + 'a' * 24
    for root in (legacy, variant):
        assert parse_origin_root(template.replace('ROOT_VALUE', root)) == Path(root)
    invalid = ['/var/www/production', legacy + '/../production', legacy + '-variant-S415-' + 'a' * 23,
               legacy + '-variant-S415-' + 'A' * 24, legacy + '-other']
    for root in invalid:
        assert refused(lambda: parse_origin_root(template.replace('ROOT_VALUE', root)))
    for text in (template.replace('ROOT_VALUE', legacy).replace('  encode', '  root * ' + variant + '\n  encode'),
                 template.replace('website-origin.staging.vaultsparkstudios.com', 'vaultsparkstudios.com'),
                 template.replace('ROOT_VALUE', legacy).replace('import /etc/caddy/vaultspark-staging-headers.caddy', 'import /tmp/arbitrary.caddy')):
        assert refused(lambda: parse_origin_root(text))
    def meta(mode=stat.S_IFREG | 0o644, uid=0, links=1):
        return SimpleNamespace(st_mode=mode, st_uid=uid, st_nlink=links)
    trusted_metadata(meta())
    for row in (meta(stat.S_IFLNK | 0o777), meta(uid=1000), meta(stat.S_IFREG | 0o664), meta(links=2)):
        assert refused(lambda: trusted_metadata(row))
    with patch(__name__ + '.owned_config', side_effect=[template.replace('ROOT_VALUE', variant).encode(), b'header {\n X-Test yes\n}']), patch(__name__ + '.owned_path') as trusted:
        assert resolve_staging_root()[0] == Path(variant)
        trusted.assert_called_once_with(Path(variant), True)
    with patch(__name__ + '.owned_config', side_effect=[template.replace('ROOT_VALUE', variant).encode(), b'root * /tmp/elsewhere']):
        assert refused(resolve_staging_root)
    with tempfile.TemporaryDirectory(prefix='vss-desk-baseline-test-') as directory:
        root = Path(directory)
        root.joinpath('api').mkdir()
        root.joinpath('api/build-sha.json').write_text(json.dumps({'sha': 'a' * 40, 'baselineSha': 'b' * 40}))
        require_baseline(root, 'a' * 40)
        assert refused(lambda: require_baseline(root, 'b' * 40))
    # Contention fails before receive_locked or payload parsing; no real lock or host I/O.
    fake_fcntl = SimpleNamespace(LOCK_EX=2, LOCK_NB=4, LOCK_UN=8, flock=lambda *_: (_ for _ in ()).throw(BlockingIOError()))
    with patch.dict(sys.modules, {'fcntl': fake_fcntl}), patch.object(os, 'O_NOFOLLOW', 0x20000, create=True), patch('os.open', return_value=9), patch('os.fstat', return_value=meta(stat.S_IFREG | 0o600)), patch('os.close') as closed:
        assert refused(lambda: static_lock().__enter__())
        closed.assert_called_once_with(9)
    # A linked/writable config parent refuses even when the config leaf looks safe.
    for parent in (meta(stat.S_IFLNK | 0o777), meta(stat.S_IFDIR | 0o777), meta(stat.S_IFDIR | 0o755, uid=1000)):
        with patch('os.lstat', side_effect=[meta(), parent]):
            assert refused(lambda: owned_path(VHOST))
    # A stale fixed root cannot receive the candidate: the selected variant owns both CAS and writes.
    with tempfile.TemporaryDirectory(prefix='vss-desk-root-test-') as directory:
        fixture = Path(directory)
        legacy, selected = fixture / 'legacy', fixture / 'selected'
        for root, baseline in ((legacy, 'a' * 40), (selected, 'b' * 40)):
            root.joinpath('api').mkdir(parents=True)
            root.joinpath('news').mkdir()
            root.joinpath('api/build-sha.json').write_text(json.dumps({'sha': baseline}))
            root.joinpath('news/index.html').write_bytes(b'old original')
        rulefile = fixture / 'rules.json'
        rulefile.write_text(json.dumps(rules))
        def payload(baseline):
            data = b'fixture candidate only'
            manifest = {'schemaVersion': 1, 'baselineSha': baseline, 'headSha': 'c' * 40,
                        'files': {'news/index.html': hashlib.sha256(data).hexdigest()},
                        'pathSetSha256': hashlib.sha256(b'news/index.html\n').hexdigest()}
            stream = io.BytesIO()
            with tarfile.open(fileobj=stream, mode='w:gz') as archive:
                for name, value in ((MANIFEST, json.dumps(manifest).encode()), ('news/index.html', data)):
                    member = tarfile.TarInfo(name)
                    member.size = len(value)
                    archive.addfile(member, io.BytesIO(value))
            return stream.getvalue()
        with patch.object(os, 'geteuid', lambda: 0, create=True), patch.dict(os.environ, {'SSH_ORIGINAL_COMMAND': 'deploy-desk-content'}), patch(__name__ + '.RULES', rulefile), patch(__name__ + '.resolve_staging_root', return_value=(selected, (b'vhost', b'headers'))), patch('sys.stdin', SimpleNamespace(buffer=io.BytesIO(payload('b' * 40)))), patch('builtins.print'):
            receive_locked()
        assert selected.joinpath('news/index.html').read_bytes() == b'fixture candidate only'
        assert legacy.joinpath('news/index.html').read_bytes() == b'old original'
        assert json.loads(selected.joinpath('api/build-sha.json').read_text())['contentLaneHead'] == 'c' * 40
        with patch.object(os, 'geteuid', lambda: 0, create=True), patch.dict(os.environ, {'SSH_ORIGINAL_COMMAND': 'deploy-desk-content'}), patch(__name__ + '.RULES', rulefile), patch(__name__ + '.resolve_staging_root', return_value=(selected, (b'vhost', b'headers'))), patch('sys.stdin', SimpleNamespace(buffer=io.BytesIO(payload('a' * 40)))):
            assert refused(receive_locked)
        assert selected.joinpath('news/index.html').read_bytes() == b'fixture candidate only'
        assert legacy.joinpath('news/index.html').read_bytes() == b'old original'
    # Typed payload owns prepared bytes; marker CAS must include raw bytes, not only code SHA.
    with tempfile.TemporaryDirectory(prefix='vss-desk-variant-test-') as directory:
        import base64
        root = Path(directory)
        root.joinpath('api').mkdir()
        root.joinpath('assets').mkdir()
        marker = json.dumps({'sha': 'a' * 40, 'contentLaneHead': None}).encode()
        asset = b'body{color:white}'
        asset_sha = hashlib.sha256(asset).hexdigest()
        asset_path = 'assets/style.shell-' + asset_sha[:10] + '.css'
        shell = json.dumps({'schemaVersion': '1.0', 'assets': {'style': {'source': 'assets/style.css', 'path': asset_path, 'hash': asset_sha[:10]}}}).encode()
        root.joinpath('api/build-sha.json').write_bytes(marker)
        root.joinpath('assets/shell-manifest.json').write_bytes(shell)
        root.joinpath(asset_path).write_bytes(asset)
        candidate = root / 'candidate'
        candidate.write_bytes(b'prepared body')
        body_hash = hashlib.sha256(candidate.read_bytes()).hexdigest()
        def hashed(value):
            return hashlib.sha256(json.dumps(value, separators=(',', ':')).encode()).hexdigest()
        proof = {'kind': 'desk-baseline-shell-variant-v1', 'planId': 'b' * 64, 'sourceCommit': 'c' * 40, 'role': 'staging', 'origin': 'https://website-origin.staging.vaultsparkstudios.com',
                 'baseline': {'sha': 'a' * 40, 'markerSha256': hashlib.sha256(marker).hexdigest(), 'shellManifestSha256': hashlib.sha256(shell).hexdigest()}, 'sourceManifestSha256': 'd' * 64,
                 'sourceRows': [{'file': 'news/index.html', 'sha256': 'e' * 64, 'bytes': 8}],
                 'preparedRows': [{'file': 'news/index.html', 'sha256': body_hash, 'bytes': candidate.stat().st_size}],
                 'baselineAssets': [{'key': 'style', 'source': 'assets/style.css', 'path': asset_path, 'bytes': len(asset), 'sha256': asset_sha, 'sri': 'sha384-' + base64.b64encode(hashlib.sha384(asset).digest()).decode()}], 'sourceAssets': [], 'rawSourceEqual': False}
        proof['associationSha256'] = hashed(proof)
        stamp = {'kind': proof['kind'], 'role': 'staging', 'planId': proof['planId'], 'sourceCommit': proof['sourceCommit'], 'baselineSha': 'a' * 40,
                 'baselineMarkerSha256': proof['baseline']['markerSha256'], 'baselineShellManifestSha256': proof['baseline']['shellManifestSha256'], 'sourceManifestSha256': proof['sourceManifestSha256'],
                 'sourceSetSha256': hashed([['news/index.html', 'e' * 64]]), 'preparedSetSha256': hashed([['news/index.html', body_hash]]), 'associationSha256': proof['associationSha256'], 'rawSourceEqual': False}
        manifest = {'variant': proof, 'variantStamp': stamp, 'headSha': 'c' * 40, 'baselineSha': 'a' * 40}
        received = {'news/index.html': (candidate, body_hash)}
        assert validate_variant(root, manifest, received) == stamp
        root.joinpath('api/build-sha.json').write_bytes(json.dumps({'sha': 'a' * 40, 'contentLaneHead': 'f' * 40}).encode())
        assert refused(lambda: validate_variant(root, manifest, received))
        root.joinpath('api/build-sha.json').write_bytes(marker)
        root.joinpath('assets/shell-manifest.json').write_bytes(shell + b' ')
        assert refused(lambda: validate_variant(root, manifest, received))
        root.joinpath('assets/shell-manifest.json').write_bytes(shell)
        root.joinpath(asset_path).write_bytes(b'changed asset')
        assert refused(lambda: validate_variant(root, manifest, received))
        root.joinpath(asset_path).write_bytes(asset)
        stamp['preparedSetSha256'] = 'f' * 64
        assert refused(lambda: validate_variant(root, manifest, received))
    require_member_bound({'schemaVersion': 2}, 3071, MAX_FILE_BYTES)
    assert refused(lambda: require_member_bound({'schemaVersion': 2}, 3072, 1))
    require_member_bound({'schemaVersion': 1}, 299, MAX_FILE_BYTES)
    assert refused(lambda: require_member_bound({'schemaVersion': 1}, 300, 1))
    assert refused(lambda: require_member_bound(None, 300, 1))
    require_manifest_bound({'schemaVersion': 2}, 1_572_864)
    assert refused(lambda: require_manifest_bound({'schemaVersion': 2}, 1_572_865))
    require_manifest_bound({'schemaVersion': 1}, 200_000)
    assert refused(lambda: require_manifest_bound({'schemaVersion': 1}, 200_001))
    assert refused(lambda: require_member_bound({'schemaVersion': 2}, 0, MAX_FILE_BYTES + 1))
    print('staging schema-specific bounds: variant3072/1572864 and legacy300/200000 pass/refuse checks passed')
    print('staging typed variant: prepared positive + raw marker/shell/asset/stamp refusals passed')
    print('staging root resolver: focused positive/refusal checks passed; no host operation')

    print(f'staging-desk-receiver --self-test: {len(good) + len(bad)} paths passed')


if __name__ == '__main__':
    try:
        if sys.argv[1:] == ['--self-test']:
            self_test()
        elif len(sys.argv) == 1:
            receive()
        else:
            raise ValueError('arguments refused')
    except Exception as error:
        print(f'STAGING_DESK_REFUSED {error}', file=sys.stderr)
        sys.exit(1)
