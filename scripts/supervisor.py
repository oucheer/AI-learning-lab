#!/usr/bin/env python3
"""Cross-platform local process supervisor for AI Learning Lab and its engines."""
from __future__ import annotations

import argparse
import json
import os
import signal
import socket
import subprocess
import sys
import time
import webbrowser
from pathlib import Path
from typing import Any
from urllib.error import URLError
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
LOGS = ROOT / "logs"
ENGINES = ROOT / "engines"
STATE_FILE = LOGS / "supervisor-state.json"
URL_FILE = LOGS / "portal.url"

ENGINE_SPECS: list[dict[str, Any]] = [
    {
        "id": "transformer",
        "name": "Transformer Explainer",
        "folder": "transformer-explainer",
        "port": 5173,
        "command": ["npm", "run", "dev", "--", "--host", "127.0.0.1", "--port", "5173"],
        "ready": lambda p: (p / "node_modules").is_dir(),
        "log": "transformer",
    },
    {
        "id": "rag",
        "name": "RAG-Play",
        "folder": "rag-play",
        "port": 3000,
        "command": ["npm", "run", "dev", "--", "--hostname", "127.0.0.1", "--port", "3000"],
        "ready": lambda p: (p / "node_modules").is_dir(),
        "log": "rag",
    },
    {
        "id": "inference",
        "name": "LLM Inference Explained",
        "folder": "llm-inference-explained",
        "port": 4173,
        "command": ["pnpm", "dev", "--", "--hostname", "127.0.0.1", "--port", "4173"],
        "ready": lambda p: (p / "node_modules").is_dir(),
        "log": "inference",
    },
    {
        "id": "agent-loop",
        "name": "Agent Loop Visualizer",
        "folder": "agent-loop-visualizer",
        "port": 8501,
        "command": [
            "uv", "run", "streamlit", "run", "streamlit_app.py",
            "--server.address", "127.0.0.1", "--server.port", "8501",
        ],
        "ready": lambda p: (p / ".ailab-ready").is_file(),
        "log": "agent-loop",
    },
]


def tcp_open(port: int, host: str = "127.0.0.1", timeout: float = 0.5) -> bool:
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


def wait_port(port: int, process: subprocess.Popen[Any] | None = None, timeout: float = 35.0) -> bool:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if tcp_open(port):
            return True
        if process is not None and process.poll() is not None:
            return False
        time.sleep(0.4)
    return tcp_open(port)


def command_for_platform(parts: list[str]) -> tuple[Any, bool]:
    """Use cmd.exe only for Windows package-manager shims (.cmd files).

    The portal itself is launched with sys.executable and must NOT go through
    shell=True: that creates a second cmd.exe process. On some Windows systems
    that child cmd.exe fails during DLL initialization (0xc0000142), leaving the
    supervisor alive but the portal never started.
    """
    if os.name == "nt":
        executable = Path(parts[0]).name.lower()
        if executable in {"npm", "npm.cmd", "pnpm", "pnpm.cmd"}:
            return subprocess.list2cmdline(parts), True
    return parts, False


def open_browser(url: str) -> None:
    """Open the portal without spawning cmd.exe on Windows."""
    try:
        if os.name == "nt":
            # os.startfile delegates to the Windows shell directly; webbrowser's
            # fallback may spawn another cmd.exe on some installations.
            os.startfile(url)  # type: ignore[attr-defined]
        else:
            webbrowser.open(url)
    except Exception as exc:  # browser launch must not make the server look failed
        print(f"[warning] Could not open browser automatically: {exc}")
        print(f"[info] Open this address manually: {url}")


def load_state() -> dict[str, Any]:
    if not STATE_FILE.exists():
        return {"processes": {}}
    try:
        data = json.loads(STATE_FILE.read_text(encoding="utf-8"))
        if isinstance(data, dict) and isinstance(data.get("processes"), dict):
            return data
    except (OSError, json.JSONDecodeError):
        pass
    return {"processes": {}}


def save_state(state: dict[str, Any]) -> None:
    LOGS.mkdir(parents=True, exist_ok=True)
    tmp = STATE_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(STATE_FILE)


def process_alive(pid: int) -> bool:
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def tail(path: Path, lines: int = 14) -> str:
    try:
        return "\n".join(path.read_text(encoding="utf-8", errors="replace").splitlines()[-lines:])
    except OSError:
        return "(no log output yet)"


def launch(name: str, cwd: Path, command: list[str], log_name: str, port: int | None = None) -> dict[str, Any] | None:
    if port is not None and tcp_open(port):
        print(f"[occupied] {name}: 127.0.0.1:{port} is already listening; leaving the existing process untouched.")
        return None

    LOGS.mkdir(parents=True, exist_ok=True)
    stdout_path = LOGS / f"{log_name}.out.log"
    stderr_path = LOGS / f"{log_name}.err.log"
    stdout = stdout_path.open("w", encoding="utf-8", errors="replace")
    stderr = stderr_path.open("w", encoding="utf-8", errors="replace")
    cmd, use_shell = command_for_platform(command)
    kwargs: dict[str, Any] = {
        "cwd": str(cwd),
        "stdout": stdout,
        "stderr": stderr,
        "stdin": subprocess.DEVNULL,
        "shell": use_shell,
        "text": True,
    }
    if os.name == "nt":
        kwargs["creationflags"] = getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
    else:
        kwargs["start_new_session"] = True

    try:
        proc = subprocess.Popen(cmd, **kwargs)
    except OSError as exc:
        stdout.close()
        stderr.close()
        print(f"[failed] {name}: cannot start ({exc})")
        return None

    print(f"[start] {name} (PID {proc.pid})" + (f" on :{port}" if port else ""))
    record = {
        "name": name,
        "pid": proc.pid,
        "port": port,
        "cwd": str(cwd),
        "command": command,
        "stdout": str(stdout_path),
        "stderr": str(stderr_path),
        "started_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
    }
    if port is not None and not wait_port(port, proc):
        print(f"[not-ready] {name}: did not open port {port}; see {stderr_path}")
        output = tail(stderr_path)
        if output:
            print(output)
    else:
        print(f"[ready] {name}" if port is not None else f"[spawned] {name}")
    return record


def start(args: argparse.Namespace) -> int:
    LOGS.mkdir(parents=True, exist_ok=True)
    state = load_state()
    processes = state.setdefault("processes", {})

    if args.include_engines and not args.portal_only:
        for spec in ENGINE_SPECS:
            engine_dir = ENGINES / spec["folder"]
            if not engine_dir.is_dir():
                print(f"[skip] {spec['name']}: not cloned; run scripts/bootstrap.ps1 first.")
                continue
            if not spec["ready"](engine_dir):
                print(f"[skip] {spec['name']}: dependencies are not installed.")
                continue
            pid_key = spec["id"]
            current = processes.get(pid_key)
            if current and isinstance(current.get("pid"), int) and process_alive(current["pid"]):
                print(f"[online] {spec['name']} (managed PID {current['pid']})")
                continue
            record = launch(spec["name"], engine_dir, spec["command"], spec["log"], spec["port"])
            if record:
                processes[pid_key] = record
                save_state(state)

    # If a portal process is already managed and still owns a live URL, reuse it.
    old = processes.get("portal")
    if old and isinstance(old.get("pid"), int) and process_alive(old["pid"]) and URL_FILE.exists():
        url = URL_FILE.read_text(encoding="utf-8").strip()
        if url:
            print(f"[online] Portal already running at {url}")
            if args.open_browser:
                open_browser(url)
            return 0

    URL_FILE.unlink(missing_ok=True)
    portal_command = [sys.executable, str(ROOT / "serve.py"), "--no-browser", "--write-url", str(URL_FILE)]
    record = launch("AI Learning Lab Portal", ROOT, portal_command, "portal", None)
    if not record:
        print("[failed] Portal process could not be started.")
        return 1
    processes["portal"] = record
    save_state(state)

    deadline = time.monotonic() + 12
    url = ""
    while time.monotonic() < deadline:
        if URL_FILE.exists():
            url = URL_FILE.read_text(encoding="utf-8").strip()
            if url:
                break
        if not process_alive(record["pid"]):
            break
        time.sleep(0.2)

    if not url:
        print("[failed] Portal did not write logs/portal.url. Check logs/portal.err.log.")
        print(tail(LOGS / "portal.err.log"))
        stop_process(record)
        processes.pop("portal", None)
        save_state(state)
        return 1

    # Writing portal.url is not enough: verify that the HTTP listener is alive.
    # This catches shell / interpreter startup failures rather than reporting a
    # spawned wrapper process as a ready website.
    try:
        from urllib.parse import urlsplit
        portal_port = urlsplit(url).port
    except ValueError:
        portal_port = None
    if not portal_port or not wait_port(portal_port, timeout=8.0):
        print(f"[failed] Portal process started but HTTP port is not responding: {url}")
        print(tail(LOGS / "portal.err.log"))
        stop_process(record)
        processes.pop("portal", None)
        save_state(state)
        return 1

    record["port"] = portal_port
    processes["portal"] = record
    save_state(state)
    print(f"[ready] Portal: {url}")
    if args.open_browser:
        open_browser(url)
    print("[info] Local-only mode. Engine logs are in the logs/ directory.")
    return 0


def stop_process(record: dict[str, Any]) -> bool:
    pid = record.get("pid")
    if not isinstance(pid, int) or not process_alive(pid):
        return False
    if os.name == "nt":
        result = subprocess.run(
            ["taskkill", "/PID", str(pid), "/T", "/F"],
            capture_output=True,
            text=True,
            check=False,
        )
        return result.returncode == 0
    try:
        os.killpg(pid, signal.SIGTERM)
        for _ in range(20):
            if not process_alive(pid):
                return True
            time.sleep(0.15)
        os.killpg(pid, signal.SIGKILL)
        return True
    except ProcessLookupError:
        return False
    except OSError:
        try:
            os.kill(pid, signal.SIGTERM)
            return True
        except OSError:
            return False


def stop(_: argparse.Namespace) -> int:
    state = load_state()
    processes = state.get("processes", {})
    if not processes:
        print("No AI Learning Lab managed processes were recorded.")
        return 0
    # Stop portal first, then the child engines.
    ordered = ["portal"] + [key for key in processes if key != "portal"]
    stopped = 0
    for key in ordered:
        record = processes.get(key)
        if isinstance(record, dict) and stop_process(record):
            print(f"[stopped] {record.get('name', key)}")
            stopped += 1
    STATE_FILE.unlink(missing_ok=True)
    URL_FILE.unlink(missing_ok=True)
    print(f"Stopped {stopped} managed process(es). Pre-existing processes on occupied ports were not touched.")
    return 0


def status(_: argparse.Namespace) -> int:
    print("AI Learning Lab runtime status")
    for spec in ENGINE_SPECS:
        engine_dir = ENGINES / spec["folder"]
        ready = engine_dir.is_dir() and bool(spec["ready"](engine_dir))
        online = tcp_open(spec["port"])
        print(f"- {spec['name']}: {'ONLINE' if online else 'OFFLINE'} | {'installed' if ready else 'not installed'} | 127.0.0.1:{spec['port']}")
    if URL_FILE.exists():
        print(f"- Portal URL: {URL_FILE.read_text(encoding='utf-8').strip()}")
    else:
        print("- Portal: no URL file")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    start_parser = sub.add_parser("start", help="Start the offline learning portal; optional engines require explicit opt-in")
    start_parser.add_argument("--portal-only", action="store_true", help="Start only the portal (default)")
    start_parser.add_argument("--include-engines", action="store_true", help="Explicitly start optional third-party engines")
    start_parser.add_argument("--open-browser", action="store_true", help="Open the portal in the default browser")
    start_parser.set_defaults(func=start)
    stop_parser = sub.add_parser("stop", help="Stop processes started by this supervisor")
    stop_parser.set_defaults(func=stop)
    status_parser = sub.add_parser("status", help="Show local engine readiness")
    status_parser.set_defaults(func=status)
    args = parser.parse_args()
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
