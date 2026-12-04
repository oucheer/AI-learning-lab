import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VENDOR = ROOT / "vendor" / "transformer-explainer"


class TransformerBuildRepairTests(unittest.TestCase):
    def test_vite_peer_versions_are_compatible_and_locked_at_root(self):
        package = json.loads((VENDOR / "package.json").read_text(encoding="utf-8"))
        lock = json.loads((VENDOR / "package-lock.json").read_text(encoding="utf-8"))
        deps = package["devDependencies"]
        locked = lock["packages"][""]["devDependencies"]
        self.assertEqual(deps["@sveltejs/vite-plugin-svelte"], "6.2.4")
        self.assertEqual(deps["vite"], "6.4.6")
        self.assertEqual(locked["@sveltejs/vite-plugin-svelte"], "6.2.4")
        self.assertEqual(locked["vite"], "6.4.6")

    def test_sass_variables_are_inlined_without_windows_module_paths(self):
        config = (VENDOR / "vite.config.ts").read_text(encoding="utf-8")
        self.assertIn("api: 'modern'", config)
        self.assertIn("fs.readFileSync(sharedScssVariablesPath, 'utf8')", config)
        self.assertIn("additionalData: `${sharedScssVariables}\\n`", config)
        self.assertNotIn('@use "', config)
        self.assertNotIn("D:/", config)

    def test_build_script_syncs_sveltekit_before_vite_build(self):
        script = (ROOT / "scripts" / "build_transformer_explainer.bat").read_text(encoding="ascii")
        self.assertIn("npm install --package-lock-only", script)
        self.assertIn("npm ci", script)
        self.assertIn("Existing Vite and SvelteKit dependencies found; skipping npm ci.", script)
        self.assertIn('svelte-kit.cmd" sync', script)
        self.assertIn(r".svelte-kit\tsconfig.json", script)
        self.assertIn("npm run build:offline", script)
        self.assertIn("transformer-build.log", script)
        self.assertIn("-Tail 60", script)
        self.assertNotIn("call npm run check", script)


if __name__ == "__main__":
    unittest.main()
