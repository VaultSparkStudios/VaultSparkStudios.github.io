"""Local real-filesystem transaction tests; Caddy calls are mocked, never SSH."""
import hashlib
import importlib.util
import io
import json
import os
import stat
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('immutable', Path(__file__).parents[1] / 'scripts/lib/staging-immutable.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class ImmutableStaging(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.base = Path(self.temp.name)
        m.BASE = self.base
        m.ARCHIVE_BASE = self.base
        m.VHOST = self.base / 'website-origin-staging.caddy'
        self.old = self.base / ('website-variant-S415-' + 'b' * 24)
        self.new = self.base / ('website-variant-S420-' + 'a' * 24)
        self.old.mkdir()
        (self.old / 'index.html').write_text('preserved original')
        self.pre = ('website-origin.staging.vaultsparkstudios.com {\n root * ' + str(self.old) + '\n file_server\n}\n').encode()
        m.VHOST.write_bytes(self.pre)
        self.archive = self.base / 'vaultspark-staging-20261208090000.tgz'
        with tarfile.open(self.archive, 'w:gz') as tar:
            info = tarfile.TarInfo('index.html')
            info.size = 13
            tar.addfile(info, io.BytesIO(b'new candidate'))
        self.request = dict(mode='activate', oldRoot=str(self.old), newRoot=str(self.new), stamp='20261208090000',
                            archive=str(self.archive), archiveSha256=hashlib.sha256(self.archive.read_bytes()).hexdigest(),
                            vhostSha256=m.digest(self.pre), count=1)
        self.before = m.inventory(self.old)

    def tearDown(self):
        self.temp.cleanup()

    def test_switch_preserves_old_tree_and_real_rollback(self):
        with patch.object(m, 'caddy') as caddy:
            result = m.run(self.request)
            self.assertTrue(result['oldRootPreserved'])
            self.assertEqual(m.inventory(self.old), self.before)
            self.assertEqual((self.new / 'index.html').read_bytes(), b'new candidate')
            self.assertEqual(m.VHOST.read_bytes(), self.pre.replace(str(self.old).encode(), str(self.new).encode()))
            m.run(dict(self.request, mode='finish'))
            m.run(dict(self.request, mode='rollback'))
            self.assertEqual(m.VHOST.read_bytes(), self.pre)
            self.assertEqual(caddy.call_count, 2)

    def test_caddy_failure_restores_vhost(self):
        with patch.object(m, 'caddy', side_effect=[RuntimeError('validate failed'), None]):
            with self.assertRaisesRegex(RuntimeError, 'validate failed'):
                m.run(self.request)
        self.assertEqual(m.VHOST.read_bytes(), self.pre)
        self.assertEqual(m.inventory(self.old), self.before)

    def test_changed_vhost_refuses_before_root_allocation(self):
        m.VHOST.write_bytes(self.pre + b'# peer\n')
        with self.assertRaisesRegex(ValueError, 'preimage hash'):
            m.run(self.request)
        self.assertFalse(self.new.exists())

    def test_wrong_archive_refuses_before_root_allocation(self):
        with self.assertRaisesRegex(ValueError, 'archive hash'):
            m.run(dict(self.request, archiveSha256='0' * 64))
        self.assertFalse(self.new.exists())
        self.assertEqual(m.inventory(self.old), self.before)

    def test_existing_new_root_refuses(self):
        self.new.mkdir()
        with self.assertRaisesRegex(ValueError, 'already exists'):
            m.run(self.request)
        self.assertEqual(m.VHOST.read_bytes(), self.pre)

    def test_rollback_never_overwrites_peer_vhost(self):
        with patch.object(m, 'caddy'):
            m.run(self.request)
            peer = b'# another writer\n' + m.VHOST.read_bytes()
            m.VHOST.write_bytes(peer)
            with self.assertRaisesRegex(ValueError, 'another writer'):
                m.run(dict(self.request, mode='rollback'))
        self.assertEqual(m.VHOST.read_bytes(), peer)

    def test_finish_detects_old_root_mutation(self):
        with patch.object(m, 'caddy'):
            m.run(self.request)
        (self.old / 'index.html').write_text('peer changed old tree')
        with self.assertRaisesRegex(ValueError, 'postimage changed'):
            m.run(dict(self.request, mode='finish'))

    def test_archive_traversal_cannot_touch_old_tree_or_switch(self):
        with tarfile.open(self.archive, 'w:gz') as tar:
            info = tarfile.TarInfo('../escape')
            info.size = 3
            tar.addfile(info, io.BytesIO(b'bad'))
        self.request['archiveSha256'] = hashlib.sha256(self.archive.read_bytes()).hexdigest()
        with self.assertRaisesRegex(ValueError, 'unsafe archive'):
            m.run(self.request)
        self.assertEqual(m.VHOST.read_bytes(), self.pre)
        self.assertEqual(m.inventory(self.old), self.before)
        self.assertFalse((self.base / 'escape').exists())

    def test_hardlinked_archive_refused_before_mutation(self):
        os.link(self.archive, self.base / 'archive-copy')
        with self.assertRaisesRegex(ValueError, 'unsafe transaction file'):
            m.run(self.request)
        self.assertFalse(self.new.exists())
        self.assertEqual(m.VHOST.read_bytes(), self.pre)
        self.assertEqual(m.inventory(self.old), self.before)

    def symlink(self, link, target, directory=False):
        try:
            link.symlink_to(target, target_is_directory=directory)
        except OSError as error:
            self.skipTest('host cannot create symlinks: ' + str(error))

    def test_symlinked_archive_refused_before_mutation(self):
        real = self.base / 'real-archive.tgz'
        self.archive.rename(real)
        self.symlink(self.archive, real)
        with self.assertRaisesRegex(ValueError, 'unsafe transaction file'):
            m.run(self.request)
        self.assertFalse(self.new.exists())
        self.assertEqual(m.VHOST.read_bytes(), self.pre)
        self.assertEqual(m.inventory(self.old), self.before)

    def test_archive_parent_symlink_refused(self):
        directory = self.base / 'actual-archives'
        directory.mkdir()
        self.archive.rename(directory / self.archive.name)
        alias = self.base / 'archive-alias'
        self.symlink(alias, directory, True)
        m.ARCHIVE_BASE = alias
        with self.assertRaisesRegex(ValueError, 'unsafe transaction parent'):
            m.run(dict(self.request, archive=str(alias / self.archive.name)))
        self.assertFalse(self.new.exists())
        self.assertEqual(m.VHOST.read_bytes(), self.pre)
        self.assertEqual(m.inventory(self.old), self.before)

    def test_archive_symlink_metadata_refuses_without_host_symlink_privilege(self):
        actual = Path.is_symlink
        # Exercise the refusal even on Windows hosts unable to create a link.
        # The real symlink test above separately measures kernel behavior.
        with patch.object(Path, 'is_symlink', lambda p: p == self.archive.parent or actual(p)):
            with self.assertRaises(ValueError):
                m.run(self.request)
        self.assertFalse(self.new.exists())
        self.assertEqual(m.VHOST.read_bytes(), self.pre)
        self.assertEqual(m.inventory(self.old), self.before)

    def test_symlinked_state_parent_refuses_finish_and_rollback(self):
        with patch.object(m, 'caddy'):
            m.run(self.request)
        parent = self.new / '.rollback' / self.request['stamp']
        moved = self.base / 'moved-state'
        parent.rename(moved)
        self.symlink(parent, moved, True)
        post = m.VHOST.read_bytes()
        for mode in ['finish', 'rollback']:
            with self.assertRaisesRegex(ValueError, 'unsafe immutable transaction directory'):
                m.run(dict(self.request, mode=mode))
        self.assertEqual(m.VHOST.read_bytes(), post)
        self.assertEqual(m.inventory(self.old), self.before)

    def test_finish_and_rollback_guard_linked_transaction_directory(self):
        with patch.object(m, 'caddy'):
            m.run(self.request)
        parent = self.new / '.rollback' / self.request['stamp']
        actual = Path.is_symlink
        post = m.VHOST.read_bytes()
        with patch.object(Path, 'is_symlink', lambda p: p == parent or actual(p)):
            for mode in ['finish', 'rollback']:
                with self.assertRaisesRegex(ValueError, 'unsafe immutable transaction directory'):
                    m.run(dict(self.request, mode=mode))
        self.assertEqual(m.VHOST.read_bytes(), post)
        self.assertEqual(m.inventory(self.old), self.before)

    @unittest.skipIf(os.name == 'nt', 'POSIX permission semantics')
    def test_root_switch_and_rollback_preserve_vhost_permissions(self):
        m.VHOST.chmod(0o640)
        with patch.object(m, 'caddy'):
            m.run(self.request)
            self.assertEqual(stat.S_IMODE(m.VHOST.stat().st_mode), 0o640)
            m.run(dict(self.request, mode='rollback'))
            self.assertEqual(stat.S_IMODE(m.VHOST.stat().st_mode), 0o640)


if __name__ == '__main__':
    unittest.main()
