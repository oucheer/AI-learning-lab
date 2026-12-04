"""Regression tests for the loopback-only runtime diagnostics API."""
from __future__ import annotations

import json
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen

import serve


class RuntimeStatusApiTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.old_root = serve.ROOT_DIR
        serve.ROOT_DIR = Path(self.temp.name)
        (Path(self.temp.name) / "engines").mkdir()
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), serve.PortalHandler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.server.server_port}"

    def tearDown(self) -> None:
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)
        serve.ROOT_DIR = self.old_root
        self.temp.cleanup()

    def test_status_api_reports_all_engines_and_loopback_only(self) -> None:
        with urlopen(self.base + "/api/status", timeout=2) as response:
            self.assertEqual(response.status, 200)
            self.assertIn("application/json", response.headers.get("Content-Type", ""))
            data = json.loads(response.read().decode("utf-8"))
        self.assertTrue(data["ok"])
        self.assertTrue(data["localOnly"])
        self.assertEqual(data["portalPort"], self.server.server_port)
        self.assertEqual({x["id"] for x in data["engines"]}, {x["id"] for x in serve.ENGINE_STATUS})
        self.assertTrue(all(x["online"] is False for x in data["engines"]))

    def test_status_api_detects_vendored_source_and_static_build(self) -> None:
        upstream = Path(self.temp.name) / "vendor" / "transformer-explainer"
        (upstream / "src" / "routes").mkdir(parents=True)
        (upstream / "src" / "routes" / "+page.svelte").write_text("<main />", encoding="utf-8")
        (upstream / "LICENSE").write_text("MIT", encoding="utf-8")
        with urlopen(self.base + "/api/status", timeout=2) as response:
            data = json.loads(response.read().decode("utf-8"))
        item = next(x for x in data["engines"] if x["id"] == "transformer")
        self.assertTrue(item["installed"])
        self.assertFalse(item["dependenciesReady"])
        self.assertFalse(item["online"])
        self.assertTrue(item["buildRequired"])

        route = Path(self.temp.name) / "transformer-explainer"
        (route / "_app" / "immutable").mkdir(parents=True)
        (route / "index.html").write_text("<html />", encoding="utf-8")
        with urlopen(self.base + "/api/status", timeout=2) as response:
            data = json.loads(response.read().decode("utf-8"))
        item = next(x for x in data["engines"] if x["id"] == "transformer")
        self.assertTrue(item["installed"])
        self.assertTrue(item["dependenciesReady"])
        self.assertTrue(item["online"])
        self.assertFalse(item["buildRequired"])

        model = next(x for x in data["engines"] if x["id"] == "transformer-model")
        self.assertTrue(model["installed"])
        self.assertTrue(model["dependenciesReady"])
        self.assertTrue(model["online"])

    def test_private_directories_are_not_served(self) -> None:
        for path in ("/scripts/doctor.py", "/engines/", "/logs/", "/.git/config"):
            with self.subTest(path=path):
                with self.assertRaises(HTTPError) as caught:
                    urlopen(self.base + path, timeout=2)
                self.assertEqual(caught.exception.code, 404)


if __name__ == "__main__":
    unittest.main()
