#!/usr/bin/env python3
"""Serve AI Learning Lab; choose a free port and optionally write its URL."""
from __future__ import annotations

import argparse
import gzip
import io
import json
import os
import socket
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parent
PREFERRED_PORT = 8765
MAX_PORT = 8790
BLOCKED_SEGMENTS = {".git", ".venv", "node_modules", "engines", "logs", "scripts", "deploy"}

# Text assets are compressed on the fly. The 5.7 MB SvelteKit bundle shrinks to
# roughly 1.9 MB, which is the difference between a usable and an unusable page
# on a slow intranet link. Binary formats (png/jpg/woff2/mp4) are already
# compressed, so re-compressing them only burns CPU.
COMPRESSIBLE_EXTENSIONS = {
    ".js", ".mjs", ".css", ".html", ".htm", ".svg", ".json",
    ".txt", ".xml", ".map", ".wasm",
}
GZIP_MIN_BYTES = 1024
GZIP_LEVEL = 6
GZIP_CACHE_LIMIT = 64
_GZIP_CACHE: dict[tuple[str, int, int], bytes] = {}
_GZIP_LOCK = threading.Lock()

ENGINE_STATUS = [
    {"id": "transformer", "name": "Transformer 内部教学实验", "folder": None, "port": None, "route": "transformer", "icon": "▦", "license": "Project", "role": "AI Learning Lab 原有的分步教学计算界面，保持独立并完整保留"},
    {"id": "transformer-model", "name": "Transformer Explainer Model UI", "folder": "transformer-explainer", "port": None, "route": "model", "icon": "◎", "license": "MIT", "role": "额外集成的 GitHub 原版静态 Model 界面，使用五组预计算示例"},
    {"id": "rag", "name": "RAG-Play", "folder": "rag-play", "port": 3000, "route": "rag", "icon": "▤", "license": "MIT", "role": "可选参考引擎；当前 RAG 课程使用本地可解释教学算法"},
    {"id": "inference", "name": "LLM Inference Explained", "folder": "llm-inference-explained", "port": 4173, "route": "inference", "icon": "◈", "license": "MIT", "role": "可选参考引擎；当前推理课程使用透明的参数估算"},
    {"id": "agent-loop", "name": "Agent Loop Visualizer", "folder": "agent-loop-visualizer", "port": 8501, "route": "agent-loop", "icon": "⟳", "license": "Apache-2.0", "role": "可选参考引擎；当前 Agent 课程使用分步执行模拟"},
]
ROOT_DIR = Path(__file__).resolve().parent


def _gzip_cached(path: Path, size: int, mtime: int) -> bytes:
    """Compress a file once per (path, size, mtime) and reuse the result.

    The cache key includes size and mtime so an edited file is re-compressed
    automatically instead of serving a stale payload.
    """
    key = (str(path), size, mtime)
    with _GZIP_LOCK:
        cached = _GZIP_CACHE.get(key)
    if cached is not None:
        return cached
    payload = gzip.compress(path.read_bytes(), compresslevel=GZIP_LEVEL)
    with _GZIP_LOCK:
        if len(_GZIP_CACHE) >= GZIP_CACHE_LIMIT:
            _GZIP_CACHE.clear()
        _GZIP_CACHE[key] = payload
    return payload


class PortalHandler(SimpleHTTPRequestHandler):
    # HTTP/1.1 keeps the connection open between requests. A single page load
    # issues 26 requests; without keep-alive each one pays a fresh TCP handshake.
    protocol_version = "HTTP/1.1"

    def _gzip_enabled(self) -> bool:
        return bool(getattr(self.server, "gzip_enabled", True))

    def send_head(self):  # noqa: C901 - mirrors the stdlib contract
        """Serve a static file, compressing compressible text assets with gzip.

        This mirrors ``SimpleHTTPRequestHandler.send_head`` because the base
        version emits ``end_headers()`` before the body is known, which makes it
        impossible to substitute a compressed body afterwards.
        """
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            parts = urlsplit(self.path)
            if not parts.path.endswith("/"):
                self.send_response(301)
                self.send_header("Location", urlunsplit((parts[0], parts[1], parts[2] + "/", parts[3])))
                self.send_header("Content-Length", "0")
                self.end_headers()
                return None
            for index in ("index.html", "index.htm"):
                candidate = os.path.join(path, index)
                if os.path.isfile(candidate):
                    path = candidate
                    break
            else:
                return self.list_directory(path)

        ctype = self.guess_type(path)
        try:
            handle = open(path, "rb")
        except OSError:
            self.send_error(404, "File not found")
            return None

        try:
            stat = os.fstat(handle.fileno())
            size = stat.st_size
            ext = os.path.splitext(path)[1].lower()
            accepts_gzip = "gzip" in self.headers.get("Accept-Encoding", "").lower()
            if (
                self._gzip_enabled()
                and accepts_gzip
                and ext in COMPRESSIBLE_EXTENSIONS
                and size >= GZIP_MIN_BYTES
            ):
                body = _gzip_cached(Path(path), size, int(stat.st_mtime))
                handle.close()
                self.send_response(200)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Encoding", "gzip")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Vary", "Accept-Encoding")
                self.send_header("Last-Modified", self.date_time_string(stat.st_mtime))
                self.end_headers()
                return io.BytesIO(body)

            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(size))
            self.send_header("Last-Modified", self.date_time_string(stat.st_mtime))
            self.end_headers()
            return handle
        except Exception:
            handle.close()
            raise

    def _json(self, status: int, data: dict) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def _port_open(self, port: int) -> bool:
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.25):
                return True
        except OSError:
            return False

    def _runtime_status(self) -> dict:
        engines = []
        engines_root = ROOT_DIR / "engines"
        for spec in ENGINE_STATUS:
            if spec["id"] == "transformer":
                # The original Svelte source is vendored; after a one-time build it is
                # served as static files by this same portal (no separate engine port).
                folder = ROOT_DIR / "vendor" / "transformer-explainer"
                installed = (folder / "src/routes/+page.svelte").is_file() and (folder / "LICENSE").is_file()
                route_index = ROOT_DIR / "transformer-explainer" / "index.html"
                build_ready = (ROOT_DIR / "transformer-explainer" / "_app").is_dir() and route_index.is_file()
                engines.append({
                    **spec,
                    "port": None,
                    "installed": installed,
                    "dependenciesReady": build_ready,
                    "online": build_ready,
                    "buildRequired": installed and not build_ready,
                    "mode": "vendored-original-static-after-build",
                })
                continue
            if spec["id"] == "transformer-model":
                route_index = ROOT_DIR / "transformer-explainer" / "index.html"
                build_ready = (ROOT_DIR / "transformer-explainer" / "_app" / "immutable").is_dir() and route_index.is_file()
                engines.append({
                    **spec,
                    "port": None,
                    "installed": route_index.is_file(),
                    "dependenciesReady": build_ready,
                    "online": build_ready,
                    "buildRequired": False,
                    "mode": "compiled-upstream-model-ui",
                })
                continue
            folder = engines_root / spec["folder"]
            cloned = folder.is_dir()
            has_package = (folder / "package.json").is_file() or (folder / "streamlit_app.py").is_file()
            if spec["id"] == "agent-loop":
                dependencies = (folder / ".ailab-ready").is_file()
            else:
                dependencies = (folder / "node_modules").is_dir()
            engines.append({
                **spec,
                "installed": cloned and has_package,
                "dependenciesReady": bool(dependencies),
                "online": self._port_open(spec["port"]),
            })
        portal_url = ""
        try:
            portal_url = (ROOT_DIR / "logs" / "portal.url").read_text(encoding="utf-8").strip()
        except OSError:
            pass
        public_mode = bool(getattr(self.server, "public_mode", False))
        bind_host = str(getattr(self.server, "bind_host", "127.0.0.1"))
        display_host = "server-ip" if bind_host in ("0.0.0.0", "::") else bind_host
        return {
            "ok": True,
            "portalUrl": portal_url or f"http://{display_host}:{self.server.server_port}/",
            "portalPort": self.server.server_port,
            "localOnly": not public_mode,
            "engines": engines,
        }

    def _blocked(self) -> bool:
        parts = [p for p in Path(unquote(urlsplit(self.path).path)).parts if p not in ("/", "")]
        return any(p == ".." or p.startswith(".") or p.lower() in BLOCKED_SEGMENTS for p in parts)

    def do_GET(self) -> None:
        if urlsplit(self.path).path == "/api/status":
            self._json(200, self._runtime_status())
            return
        if self._blocked():
            self.send_error(404, "Not found")
            return
        super().do_GET()

    def do_HEAD(self) -> None:
        if self._blocked():
            self.send_error(404, "Not found")
            return
        super().do_HEAD()


def warm_compressible_cache(limit: int = 10, min_bytes: int = 256 * 1024) -> None:
    """Pre-compress the largest text assets in the background at startup.

    A cold cache makes the first visitor wait for the 5.7 MB bundle to be
    compressed inline (measured ~2.5 s). Warming at boot keeps the first hit as
    fast as every later one, which matters for a service that restarts often.
    """
    # Source backups and test trees are never served, so compressing them only
    # delays the assets that actually matter.
    skip = BLOCKED_SEGMENTS | {"vendor", "tests", "docs", "integrations", "licenses"}
    candidates: list[tuple[int, Path]] = []
    for path in ROOT.rglob("*"):
        if not path.is_file():
            continue
        if path.suffix.lower() not in COMPRESSIBLE_EXTENSIONS:
            continue
        relative_parts = path.relative_to(ROOT).parts
        if any(part.lower() in skip or part.startswith(".") for part in relative_parts):
            continue
        try:
            size = path.stat().st_size
        except OSError:
            continue
        if size >= min_bytes:
            candidates.append((size, path))
    candidates.sort(reverse=True)
    for _, path in candidates[:limit]:
        try:
            stat = path.stat()
            _gzip_cached(path, stat.st_size, int(stat.st_mtime))
        except OSError:
            continue


def create_server(
    host: str = "127.0.0.1",
    port: int = PREFERRED_PORT,
    port_range: int = MAX_PORT - PREFERRED_PORT,
    gzip_enabled: bool = True,
) -> tuple[ThreadingHTTPServer, int]:
    os.chdir(ROOT)
    last_port = port + max(0, port_range)
    last_error: OSError | None = None
    for candidate in range(port, last_port + 1):
        try:
            httpd = ThreadingHTTPServer((host, candidate), PortalHandler)
            httpd.gzip_enabled = gzip_enabled  # type: ignore[attr-defined]
            httpd.bind_host = host  # type: ignore[attr-defined]
            httpd.public_mode = host not in ("127.0.0.1", "localhost", "::1")  # type: ignore[attr-defined]
            return httpd, candidate
        except OSError as exc:
            last_error = exc
            continue
    raise RuntimeError(
        f"cannot bind {host}:{port}"
        + (f"-{last_port}" if last_port > port else "")
        + f" ({last_error}). "
        + "The port is probably held by another program; free it or pass --port with a different value."
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-browser", action="store_true", help="Do not open the browser automatically")
    parser.add_argument("--write-url", type=Path, help="Write the selected local URL to a file")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default 127.0.0.1; use 0.0.0.0 to expose directly)")
    parser.add_argument("--port", type=int, default=PREFERRED_PORT, help=f"Preferred port (default {PREFERRED_PORT})")
    parser.add_argument(
        "--port-range",
        type=int,
        default=MAX_PORT - PREFERRED_PORT,
        help="How many ports to try after --port when it is busy (default tries up to 8790)",
    )
    parser.add_argument(
        "--strict-port",
        action="store_true",
        help="Bind exactly --port and fail if busy instead of drifting to another port (use behind a proxy)",
    )
    parser.add_argument("--no-gzip", action="store_true", help="Disable on-the-fly gzip compression")
    parser.add_argument("--no-warm", action="store_true", help="Skip pre-compressing large assets at startup")
    args = parser.parse_args()

    try:
        server, port = create_server(
            host=args.host,
            port=args.port,
            port_range=0 if args.strict_port else args.port_range,
            gzip_enabled=not args.no_gzip,
        )
    except Exception as exc:
        print(f"\n[AI Lab] Startup failed: {exc}", flush=True)
        raise SystemExit(1)

    display_host = "127.0.0.1" if args.host in ("0.0.0.0", "::") else args.host
    url = f"http://{display_host}:{port}/"
    if args.write_url:
        args.write_url.parent.mkdir(parents=True, exist_ok=True)
        args.write_url.write_text(url, encoding="utf-8")
    mode = "local only" if args.host in ("127.0.0.1", "localhost", "::1") else f"listening on {args.host}"
    print("=" * 58, flush=True)
    print("  AI LAB - Interactive AI Learning Laboratory", flush=True)
    print("=" * 58, flush=True)
    print(f"  Website: {url}", flush=True)
    print(f"  Mode:    {mode} (no portal API key, no external CDN)", flush=True)
    print(f"  Gzip:    {'off' if args.no_gzip else 'on'}", flush=True)
    print("  Stop:    Ctrl+C or run the stop script", flush=True)
    print("=" * 58, flush=True)

    if not args.no_warm and not args.no_gzip:
        threading.Thread(target=warm_compressible_cache, name="gzip-warmup", daemon=True).start()
    if not args.no_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url, new=2)).start()
    try:
        server.serve_forever(poll_interval=0.4)
    except KeyboardInterrupt:
        print("\n[AI Lab] Server stopped.", flush=True)
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
