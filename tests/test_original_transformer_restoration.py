from hashlib import sha256
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]

# SHA256 fingerprints captured from the archived v2.4.4 original UI before any additive Model-page edits.
# The page-transformer fingerprint includes the "打开 Transformer Explainer 独立演示" anchor; it was
# re-captured after that single link was intentionally repointed from the local
# `transformer-explainer-offline.html` relative path to the absolute route `/transformer-explainer/`.
# Nothing else inside #page-transformer changed.
ORIGINAL_TRANSFORMER_PAGE_SHA256 = "232ddd5367f5773edd24ee958e4058176a8800b549b273e10d7c7117ff87f33c"
ORIGINAL_TXE_LOGIC_SHA256 = "bbfd1059295a58f8cc5bb551136444280e914c2ff00bd3b0a6183f165a91d8da"
ORIGINAL_CSS_PREFIX_BYTES = 115480
ORIGINAL_CSS_PREFIX_SHA256 = "5eb9c4cbde54bc7f135d85218fcc4246c94502b7385a859b20933da273af2835"
ORIGINAL_OFFLINE_PAGE_SHA256 = "6d6441a3444a0f0525963b60d77cc2ea86ac26f79644f0597aa8b0b5b2cee642"


class OriginalTransformerRestorationTests(unittest.TestCase):
    def test_original_transformer_page_matches_archived_baseline(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        start = '<section class="page" id="page-transformer">'
        end = "<!-- ADDITIONAL TRANSFORMER MODEL PAGE -->"
        block = html[html.index(start):html.index(end, html.index(start))].rstrip()
        block = block.removesuffix("<!-- RAG -->").rstrip()
        self.assertEqual(sha256(block.encode("utf-8")).hexdigest(), ORIGINAL_TRANSFORMER_PAGE_SHA256)

    def test_original_txe_interaction_logic_matches_archived_baseline(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        start = "// Transformer Explainer-inspired visual layer."
        end = "function setLogicSubstep"
        block = app[app.index(start):app.index(end, app.index(start))]
        self.assertEqual(sha256(block.encode("utf-8")).hexdigest(), ORIGINAL_TXE_LOGIC_SHA256)

    def test_original_stylesheet_is_preserved_and_only_extended(self):
        css = (ROOT / "styles.css").read_bytes()
        prefix = css[:ORIGINAL_CSS_PREFIX_BYTES]
        self.assertEqual(sha256(prefix).hexdigest(), ORIGINAL_CSS_PREFIX_SHA256)

    def test_original_offline_explainer_file_matches_archived_baseline(self):
        payload = (ROOT / "transformer-explainer-offline.html").read_bytes()
        self.assertEqual(sha256(payload).hexdigest(), ORIGINAL_OFFLINE_PAGE_SHA256)

    def test_model_interface_is_additive_and_separate(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('data-page="model"', html)
        self.assertIn('id="page-model"', html)
        self.assertIn('href="/transformer-explainer/"', html)
        self.assertNotIn('<iframe', html.lower())
        self.assertIn('id="page-transformer"', html)

if __name__ == "__main__":
    unittest.main(verbosity=2)
