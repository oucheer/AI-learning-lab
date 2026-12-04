from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
VENDOR = ROOT / "vendor" / "transformer-explainer"

class UpstreamTransformerIntegrationTests(unittest.TestCase):
    def test_upstream_source_and_license_are_vendored(self):
        for rel in ("src/routes/+page.svelte", "src/components/Sankey.svelte", "src/components/AttentionMatrix.svelte", "src/components/Embedding.svelte", "src/components/Mlp.svelte", "LICENSE"):
            self.assertTrue((VENDOR / rel).exists(), rel)

    def test_five_precomputed_examples_are_preserved(self):
        for i in range(5):
            file = VENDOR / f"src/constants/examples/ex{i}.js"
            self.assertTrue(file.exists())
            self.assertIn("probabilities", file.read_text(encoding="utf-8"))

    def test_original_native_transformer_lab_is_visible_and_interactive(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        for element_id in ("page-transformer", "txeLab", "txePrompt", "txeRun", "txeStageGrid", "txeTokens", "txeAttentionMap", "txeTemp", "txeProbabilities", "transformerFlow", "transformerNext", "transformerReset", "transformerLogicPanel", "logicStepNext", "attentionMatrix", "temperature", "topK", "sampleAgain", "generateNext"):
            self.assertIn(f'id="{element_id}"', html)
        self.assertNotRegex(css, r"\.txe-lab\s*\{[^}]*display\s*:\s*none")
        self.assertIn("function buildTransformerMath()", app)
        self.assertIn("function renderTransformerMechanism()", app)
        self.assertIn("function renderTxe()", app)
        self.assertIn("function initTxe()", app)
        self.assertIn("initTxe();", app)
        self.assertIn(".txe-lab", css)
        self.assertTrue((ROOT / "transformer-explainer-offline.html").exists())
        self.assertIn("$('#transformerNext').addEventListener", app)
        self.assertIn("$('#generateNext').addEventListener", app)

    def test_github_model_interface_is_an_additional_independent_page(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('data-page="model"', html)
        self.assertIn('id="page-model"', html)
        self.assertIn('href="/transformer-explainer/"', html)
        self.assertNotIn('<iframe', html.lower())
        self.assertIn("window.location.assign('/transformer-explainer/')", app)
        self.assertIn('href="/transformer-explainer/"', html)
        self.assertIn("model:'Transformer Model'", app)
        self.assertIn("'model'", app[app.find("DOMContentLoaded"):])

    def test_compiled_bundle_has_no_missing_local_assets(self):
        from scripts.verify_transformer_static_build import verify
        errors, checked, file_count = verify()
        self.assertEqual(errors, [])
        self.assertGreater(checked, 0)
        self.assertGreater(file_count, 0)

    def test_original_offline_teaching_visualizer_is_restored(self):
        self.assertTrue((ROOT / "transformer-explainer-offline.html").exists())
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn("function renderTxe()", app)
        self.assertIn("function initTxe()", app)
        self.assertIn("initTxe();", app)

if __name__ == "__main__":
    unittest.main(verbosity=2)
