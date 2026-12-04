#!/usr/bin/env python3
"""Verify that the compiled Transformer Explainer route has all local assets."""
from __future__ import annotations

import re
import sys
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "transformer-explainer"
ENTRY = APP / "index.html"


def local_urls(source: str, suffix: str) -> list[str]:
    values: list[str] = []
    if suffix == ".html":
        values.extend(re.findall(r'(?:href|src)="([^"]+)"', source))
    elif suffix == ".css":
        values.extend(re.findall(r'url\((?:"|\')?([^"\')]+)', source))
    elif suffix == ".js":
        for pattern in (
            r'(?:import|from)\s*\(?\s*["\']([^"\']+)["\']',
            r'new URL\(["\']([^"\']+)["\']',
        ):
            values.extend(re.findall(pattern, source))
    return values


def verify_offline() -> list[str]:
    """Assert the route is self-contained: no remote script/style/asset at runtime.

    The portal is deployed on an isolated intranet, so any CDN, web-font host, or
    remote model download would leave the page blank there. Plain hyperlinks in the
    article text are attribution links, not resources, and are allowed.
    """
    errors: list[str] = []
    remote_tags = re.compile(
        r"""<(?:script|link|img|iframe|source)\b[^>]*?\b(?:src|href)\s*=\s*["'](?:https?:)?//""",
        re.IGNORECASE,
    )
    remote_css_url = re.compile(r"""url\(\s*['"]?(?:https?:)?//""", re.IGNORECASE)
    remote_runtime = re.compile(
        r"""(?:fetch|EventSource|WebSocket)\s*\(\s*['"`](?:https?:)?//"""
        r"""|\.open\s*\(\s*['"][A-Z]+['"]\s*,\s*['"](?:https?:)?//"""
        r"""|(?:import|from)\s*\(?\s*['"](?:https?:)?//""",
        re.IGNORECASE,
    )

    for source_path in [ENTRY, *APP.rglob("*.css"), *APP.rglob("*.js")]:
        text = source_path.read_text(encoding="utf-8", errors="replace")
        rel = source_path.relative_to(APP).as_posix()
        if remote_tags.search(text):
            errors.append(f"remote resource tag found (needs internet): {rel}")
        if source_path.suffix.lower() == ".css" and remote_css_url.search(text):
            errors.append(f"remote CSS url() found (needs internet): {rel}")
        if source_path.suffix.lower() == ".js" and remote_runtime.search(text):
            errors.append(f"remote runtime request found (needs internet): {rel}")

    # The offline edition drives the original visualization from precomputed examples
    # baked into the bundle; without them the page would render empty.
    bundle = "\n".join(
        p.read_text(encoding="utf-8", errors="replace") for p in APP.rglob("*.js")
    )
    for marker in ('"Data visualization empowers users to"', "tokenIds", "logits"):
        if marker not in bundle:
            errors.append(f"precomputed example data marker missing: {marker}")
    return errors


def verify_no_orphan_wasm() -> list[str]:
    """Fail if a .wasm file ships but nothing in the bundle references it.

    The upstream build emits the onnxruntime WebAssembly binary, but the offline
    edition never instantiates it (no fetch/import, no preload link). Shipping it
    adds ~22.6 MB to every intranet copy for zero benefit, so an unreferenced
    .wasm is treated as dead weight rather than a missing runtime.
    """
    errors: list[str] = []
    wasm_files = list(APP.rglob("*.wasm"))
    if not wasm_files:
        return errors
    haystack = "\n".join(
        p.read_text(encoding="utf-8", errors="replace")
        for p in [ENTRY, *APP.rglob("*.css"), *APP.rglob("*.js")]
    )
    for wasm in wasm_files:
        if wasm.name not in haystack:
            size_mb = wasm.stat().st_size / 1048576
            errors.append(
                f"orphan WebAssembly file is never referenced ({size_mb:.1f} MB wasted): "
                f"{wasm.relative_to(APP).as_posix()}"
            )
    return errors


def verify() -> tuple[list[str], int, int]:
    errors: list[str] = []
    if not ENTRY.is_file():
        return ["compiled transformer-explainer/index.html is missing"], 0, 0

    page = ENTRY.read_text(encoding="utf-8", errors="replace")
    if "Transformer Explainer" not in page:
        errors.append("compiled entry page title/content marker is missing")
    if './_app/immutable/entry/start.' not in page:
        errors.append("SvelteKit client entry import is missing")
    if 'assets: "/transformer-explainer"' not in page:
        errors.append("SvelteKit base asset path does not match /transformer-explainer")

    checked = 0
    sources = [ENTRY, *APP.rglob("*.css"), *APP.rglob("*.js")]
    for source_path in sources:
        text = source_path.read_text(encoding="utf-8", errors="replace")
        for raw_url in local_urls(text, source_path.suffix.lower()):
            if raw_url.startswith(("http:", "https:", "//", "data:", "blob:", "#", "mailto:", "javascript:")):
                continue
            url = unquote(raw_url.split("#", 1)[0].split("?", 1)[0])
            if not url or not url.startswith("."):
                # Ignore bare module identifiers and compiler-internal URLs; only
                # relative imports/assets are verifiable against this static tree.
                continue
            checked += 1
            target = (source_path.parent / url).resolve()
            try:
                target.relative_to(APP.resolve())
            except ValueError:
                errors.append(f"local reference escapes route: {source_path.relative_to(APP)} -> {url}")
                continue
            if not target.is_file():
                errors.append(f"missing local asset: {source_path.relative_to(APP)} -> {url}")

    errors.extend(verify_no_orphan_wasm())
    errors.extend(verify_offline())
    file_count = sum(1 for p in APP.rglob("*") if p.is_file())
    return errors, checked, file_count


def main() -> int:
    errors, checked, file_count = verify()
    print("Transformer Explainer static bundle verification")
    print(f"Route: {APP}")
    print(f"Files: {file_count}")
    print(f"Local references checked: {checked}")
    if errors:
        print(f"FAIL: {len(errors)} problem(s)")
        for error in errors:
            print(f" - {error}")
        return 1
    print("PASS: entry page, SvelteKit base path, local references, no orphan wasm")
    print("PASS: offline self-containment (no remote scripts/styles/fonts/runtime requests)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
