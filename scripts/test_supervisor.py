from __future__ import annotations

import importlib.util
import unittest
from pathlib import Path
from unittest.mock import patch

MODULE_PATH = Path(__file__).with_name("supervisor.py")
spec = importlib.util.spec_from_file_location("ailab_supervisor", MODULE_PATH)
assert spec and spec.loader
supervisor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(supervisor)


class WindowsLaunchTests(unittest.TestCase):
    def test_python_portal_does_not_spawn_cmd(self) -> None:
        with patch.object(supervisor.os, "name", "nt"):
            command, use_shell = supervisor.command_for_platform([
                r"C:\Python312\python.exe", r"C:\AILab\serve.py", "--no-browser"
            ])
        self.assertIsInstance(command, list)
        self.assertFalse(use_shell)

    def test_npm_cmd_uses_windows_shell_shim(self) -> None:
        with patch.object(supervisor.os, "name", "nt"):
            command, use_shell = supervisor.command_for_platform(["npm", "run", "dev"])
        self.assertIsInstance(command, str)
        self.assertTrue(use_shell)

    def test_uv_exe_does_not_spawn_cmd(self) -> None:
        with patch.object(supervisor.os, "name", "nt"):
            command, use_shell = supervisor.command_for_platform(["uv", "run", "streamlit"])
        self.assertIsInstance(command, list)
        self.assertFalse(use_shell)


if __name__ == "__main__":
    unittest.main(verbosity=2)
