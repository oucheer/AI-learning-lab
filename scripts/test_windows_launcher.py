from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class WindowsLauncherStaticTests(unittest.TestCase):
    def test_batch_files_are_ascii_crlf_without_bom(self):
        for name in ("start_windows.bat", "stop_windows.bat"):
            data = (ROOT / name).read_bytes()
            data.decode("ascii")
            self.assertFalse(data.startswith(b"\xef\xbb\xbf"), name)
            self.assertEqual(data.count(b"\r\n"), data.count(b"\n"), name)

    def test_startup_does_not_call_python(self):
        bat = (ROOT / "start_windows.bat").read_text(encoding="ascii").lower()
        ps = (ROOT / "scripts" / "start_portal.ps1").read_text(encoding="utf-8-sig").lower()
        self.assertIn("powershell.exe", bat)
        self.assertIn("start_portal.ps1", bat)
        self.assertNotIn("python.exe", bat)
        self.assertNotIn("py -3", bat)
        self.assertNotIn("sys.executable", ps)
        self.assertIn("tcplistener", ps)
        self.assertIn("127.0.0.1", ps)

    def test_api_and_private_path_guards_are_present(self):
        ps = (ROOT / "scripts" / "start_portal.ps1").read_text(encoding="utf-8-sig").lower()
        self.assertIn("/api/status", ps)
        self.assertIn("/api/health", ps)
        for blocked in ("scripts", "logs", "engines", "node_modules", ".git"):
            self.assertIn(f"'{blocked}'", ps)


    def test_static_server_serves_webassembly_with_correct_mime_type(self):
        ps = (ROOT / "scripts" / "start_portal.ps1").read_text(encoding="utf-8-sig").lower()
        self.assertIn("'.wasm' { return 'application/wasm' }", ps)
        self.assertIn("$stream.writetimeout = 120000", ps)

    def test_powershell_scripts_have_utf8_bom_and_crlf(self):
        for path in (ROOT / "scripts" / "start_portal.ps1", ROOT / "scripts" / "start_windows.ps1", ROOT / "scripts" / "stop_windows.ps1"):
            data = path.read_bytes()
            self.assertTrue(data.startswith(b"\xef\xbb\xbf"), str(path))
            self.assertEqual(data.count(b"\r\n"), data.count(b"\n"), str(path))


if __name__ == "__main__":
    unittest.main(verbosity=2)
