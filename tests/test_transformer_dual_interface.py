from pathlib import Path
import json
import unittest

ROOT = Path(__file__).resolve().parents[1]

class TransformerDualInterfaceTests(unittest.TestCase):
    def test_legacy_transformer_teaching_ui_is_preserved(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        js = (ROOT / "app.js").read_text(encoding="utf-8")
        for element in ("txeLab", "txePrompt", "txeRun", "txeStageGrid", "txeTokens", "txeAttentionMap", "txeTemp", "txeProbabilities", "transformerFlow", "transformerNext", "transformerReset", "transformerLogicPanel", "logicStepNext", "attentionMatrix", "temperature", "topK", "sampleAgain", "generateNext"):
            self.assertIn(f'id="{element}"', html)
        self.assertIn("function renderTxe()", js)
        self.assertIn("function initTxe()", js)
        self.assertIn(".txe-lab", css)
        self.assertNotRegex(css, r"\.txe-lab\s*\{[^}]*display\s*:\s*none")
        self.assertIn("function buildTransformerMath()", js)
        self.assertIn("function renderTransformerMechanism()", js)

    def test_github_model_ui_is_an_additional_independent_page(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('data-page="model"', html)
        self.assertIn('id="page-model"', html)
        self.assertIn('href="/transformer-explainer/"', html)
        self.assertNotIn('<iframe', html.lower())
        self.assertIn("window.location.assign('/transformer-explainer/')", app)
        self.assertIn("model:'Transformer Model'", app)
        self.assertIn("'model'", app[app.find("DOMContentLoaded"):])

    def test_module_registry_lists_two_distinct_experiences(self):
        data = json.loads((ROOT / "integrations/modules.json").read_text(encoding="utf-8"))
        items = {item["id"]: item for item in data["engines"]}
        self.assertIn("transformer", items)
        self.assertIn("transformer-model", items)
        self.assertIn("不覆盖原有页面", items["transformer-model"]["role"])
        self.assertEqual(items["transformer"]["path"], "#transformer")
        self.assertEqual(items["transformer-model"]["portal_page"], "/transformer-explainer/")

if __name__ == "__main__":
    unittest.main(verbosity=2)
