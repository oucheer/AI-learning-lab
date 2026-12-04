#!/usr/bin/env python3
"""Static diagnostics for the demo-first AI Learning Lab (Python stdlib only)."""
from __future__ import annotations

import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HTML_PATH = ROOT / "index.html"
JS_PATH = ROOT / "app.js"
UPSTREAM = ROOT / "vendor" / "transformer-explainer"
UPSTREAM_ROUTE = ROOT / "transformer-explainer" / "index.html"


class IndexParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.ids: list[str] = []
        self.refs: list[str] = []
        self.concept_refs: list[str] = []
        self.iframes: list[str] = []
        self.home_cards: list[str] = []
        self.in_home = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if values.get("id"):
            self.ids.append(values["id"] or "")
        for attr in ("src", "href"):
            value = values.get(attr)
            if value and not value.startswith(("#", "http://", "https://", "mailto:", "data:", "javascript:")):
                self.refs.append(value.split("?", 1)[0])
        if tag == "iframe":
            self.iframes.append(values.get("src") or "")
        if tag == "section" and values.get("id") == "page-home":
            self.in_home = True
        if self.in_home and tag == "article" and "module-card" in (values.get("class") or "").split():
            self.home_cards.append(values.get("data-open") or "")
        if values.get("data-concept"):
            self.concept_refs.append(values["data-concept"] or "")

    def handle_endtag(self, tag: str) -> None:
        # The homepage section is the first section closed after its content; no nested section is used.
        if tag == "section" and self.in_home:
            self.in_home = False


def extract_object_block(source: str, declaration: str) -> str:
    match = re.search(rf"const {re.escape(declaration)}=\{{(.*?)\n\}};", source, re.S)
    return match.group(1) if match else ""


def check_project() -> list[str]:
    errors: list[str] = []
    if not HTML_PATH.is_file() or not JS_PATH.is_file():
        return ["index.html or app.js is missing"]
    required_upstream = [
        UPSTREAM / "src/routes/+page.svelte",
        UPSTREAM / "src/components/Sankey.svelte",
        UPSTREAM / "src/components/AttentionMatrix.svelte",
        UPSTREAM / "src/components/Embedding.svelte",
        UPSTREAM / "src/constants/examples/ex0.js",
        UPSTREAM / "package-lock.json",
        UPSTREAM / "LICENSE",
        UPSTREAM_ROUTE,
    ]
    missing_upstream = [str(p.relative_to(ROOT)) for p in required_upstream if not p.is_file()]
    if missing_upstream:
        errors.append("vendored Transformer Explainer files missing: " + ", ".join(missing_upstream))
    html = HTML_PATH.read_text(encoding="utf-8")
    js = JS_PATH.read_text(encoding="utf-8")
    parser = IndexParser()
    parser.feed(html)

    duplicates = sorted(k for k, n in Counter(parser.ids).items() if n > 1)
    if duplicates:
        errors.append(f"duplicate HTML IDs: {', '.join(duplicates)}")
    if parser.iframes:
        errors.append("Model UI must open as a standalone full-page route; embedded iframes can clip the upstream 1300px canvas")
    if len(parser.home_cards) != 6:
        errors.append(f"expected 6 homepage experiment cards, found {len(parser.home_cards)}")
    if "glossary" in parser.home_cards:
        errors.append("concept library must remain separate from the experiment index")
    if 'id="page-glossary"' not in html:
        errors.append("independent Concept Library page is missing")
    if 'id="page-model"' not in html or 'data-page="model"' not in html:
        errors.append("separate Transformer Model page/navigation is missing")
    if (
        'id="page-transformer"' not in html
        or 'id="txeLab"' not in html
        or 'id="txePrompt"' not in html
        or 'id="txeRun"' not in html
        or 'id="txeStageGrid"' not in html
        or 'id="txeAttentionMap"' not in html
        or 'id="txeTemp"' not in html
        or 'id="transformerFlow"' not in html
        or 'id="transformerLogicPanel"' not in html
        or 'id="attentionMatrix"' not in html
        or "function renderTxe()" not in js
        or "function initTxe()" not in js
        or "initTxe();" not in js
    ):
        errors.append("original Transformer teaching UI or its interactions are incomplete")
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    txe_rule = re.search(r"\.txe-lab\s*\{([^}]*)\}", css)
    if not txe_rule or re.search(r"display\s*:\s*none", txe_rule.group(1)):
        errors.append("original Transformer teaching visualizer is hidden or missing")

    for ref in parser.refs:
        target = (ROOT / ref.lstrip("/"))
        if not target.exists():
            errors.append(f"missing local asset: {ref}")

    concept_block = extract_object_block(js, "concepts")
    concepts = set(re.findall(r"^'([^']+)'\s*:\s*\{", concept_block, re.M))
    aliases_block = extract_object_block(js, "conceptAliases")
    aliases = re.findall(r"'([^']+)'\s*:\s*'([^']+)'", aliases_block)
    if not concepts:
        errors.append("Concept Registry is empty or unreadable")
    missing_explicit = sorted(set(parser.concept_refs) - concepts)
    if missing_explicit:
        errors.append(f"unknown data-concept target(s): {', '.join(missing_explicit)}")
    missing_aliases = sorted({target for _, target in aliases} - concepts)
    if missing_aliases:
        errors.append(f"unknown alias target(s): {', '.join(missing_aliases)}")
    related: list[str] = []
    for match in re.finditer(r"related:\s*\[([^\]]*)\]", concept_block):
        related.extend(re.findall(r"'([^']+)'", match.group(1)))
    missing_related = sorted(set(related) - concepts)
    if missing_related:
        errors.append(f"unknown related concept(s): {', '.join(missing_related)}")

    if "function bindInlineConceptLinks" not in js or "new MutationObserver" not in js:
        errors.append("automatic technical-term linking is missing")
    if "e.key==='Enter'||e.key===' '" not in js:
        errors.append("inline concept links are missing keyboard activation")
    if "正在打开本地教学模拟" in html:
        errors.append("obsolete iframe loading shell is still present")
    if 'href="/transformer-explainer/"' not in html or "window.location.assign('/transformer-explainer/')" not in js:
        errors.append("separate Model page is missing its full-page original-app route")
    if UPSTREAM_ROUTE.is_file() and "build required" in UPSTREAM_ROUTE.read_text(encoding="utf-8").lower():
        # Build output is an environment prerequisite, not a portal-source integrity failure.
        pass
    return errors


def main() -> int:
    errors = check_project()
    print("AI Learning Lab static diagnostics — demo-first redesign")
    print(f"Project: {ROOT}")
    if errors:
        print(f"FAIL: {len(errors)} issue(s)")
        for item in errors:
            print(f" - {item}")
        return 1
    print("PASS: local assets, unique IDs, 6 original lab cards, restored native Transformer UI, standalone Model route, independent glossary, concept registry, aliases, related links, and vendored upstream source")
    if UPSTREAM_ROUTE.is_file() and "build required" in UPSTREAM_ROUTE.read_text(encoding="utf-8").lower():
        print("BUILD PENDING: original Svelte static output has not been generated; run scripts\\build_transformer_explainer.bat once.")
    elif (ROOT / "transformer-explainer" / "_app").is_dir():
        print("BUILD READY: original Svelte static bundle is present.")
    print("Note: static diagnostics do not replace Windows launcher testing or browser E2E testing.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
