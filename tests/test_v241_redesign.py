import re
import unittest
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / 'index.html').read_text(encoding='utf-8')
JS = (ROOT / 'app.js').read_text(encoding='utf-8')

class DocParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.pages = set()
        self.cards = []
        self.concept_refs = []
        self.assets = []
        self.iframes = 0
        self.current_page = None
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a: self.ids.append(a['id'])
        if tag == 'section' and a.get('class') and 'page' in a.get('class').split():
            self.current_page = a.get('id')
            if self.current_page: self.pages.add(self.current_page)
        if self.current_page == 'page-home' and tag == 'article' and 'module-card' in a.get('class','').split():
            self.cards.append(a.get('data-open'))
        if 'data-concept' in a: self.concept_refs.append(a['data-concept'])
        if tag == 'iframe': self.iframes += 1
        if tag == 'script' and a.get('src'): self.assets.append(a['src'])
        if tag == 'link' and a.get('rel') == 'stylesheet': self.assets.append(a.get('href'))
    def handle_endtag(self, tag):
        if tag == 'section': self.current_page = None

class RedesignTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.doc = DocParser(); cls.doc.feed(HTML)
        m = re.search(r'const concepts=\{(.*?)\n\};', JS, re.S)
        cls.concept_block = m.group(1) if m else ''
        cls.concepts = set(re.findall(r"^'([^']+)'\s*:\s*\{", cls.concept_block, re.M))
        am = re.search(r'const conceptAliases=\{(.*?)\n\};', JS, re.S)
        cls.alias_block = am.group(1) if am else ''
        cls.aliases = re.findall(r"'([^']+)'\s*:\s*'([^']+)'", cls.alias_block)

    def test_home_is_experiment_index(self):
        self.assertIn('page-home', self.doc.pages)
        self.assertEqual(len(self.doc.cards), 6)
        self.assertNotIn('glossary', self.doc.cards)
        self.assertIn('page-glossary', self.doc.pages)

    def test_model_page_uses_full_page_route_and_local_assets(self):
        # Do not embed the upstream 1300px layout in a narrow portal iframe.
        self.assertEqual(self.doc.iframes, 0)
        self.assertIn('href="/transformer-explainer/"', HTML)
        self.assertIn('id="page-model"', HTML)
        self.assertIn('app.js', self.doc.assets)
        self.assertIn('styles.css', self.doc.assets)
        for asset in self.doc.assets:
            if asset.startswith(('http://','https://')): continue
            self.assertTrue((ROOT / asset).is_file(), asset)

    def test_no_duplicate_ids(self):
        counts = Counter(self.doc.ids)
        self.assertEqual([x for x,n in counts.items() if n > 1], [])

    def test_all_explicit_concept_links_resolve(self):
        self.assertGreater(len(self.doc.concept_refs), 10)
        missing = sorted(set(self.doc.concept_refs) - self.concepts)
        self.assertEqual(missing, [])

    def test_alias_targets_resolve(self):
        missing = sorted({target for _,target in self.aliases} - self.concepts)
        self.assertEqual(missing, [])

    def test_related_concepts_resolve(self):
        related = []
        for match in re.finditer(r"related:\s*\[([^\]]*)\]", self.concept_block):
            related.extend(re.findall(r"'([^']+)'", match.group(1)))
        missing = sorted(set(related) - self.concepts)
        self.assertEqual(missing, [])

    def test_dynamic_term_linker_and_registry_present(self):
        self.assertIn('function bindInlineConceptLinks', JS)
        self.assertIn('new MutationObserver', JS)
        self.assertIn('data-inline-concept', JS)
        self.assertIn('function openConcept', JS)

    def test_inline_concept_link_keyboard_activation(self):
        self.assertIn("e.key==='Enter'||e.key===' '", JS)
        self.assertIn("setAttribute('tabindex','0')", JS)

    def test_progress_counts_only_six_labs(self):
        self.assertRegex(JS, r"\['tokens','transformer','model','rag','agent','inference','evolution','glossary'\]")
        self.assertNotRegex(JS, r"completed\.add\('glossary'\)")

    def test_no_outer_shell_loader(self):
        self.assertNotIn('正在打开本地教学模拟', HTML)
        self.assertIn('model-launch-card', HTML)
        self.assertNotIn('<iframe', HTML.lower())
        self.assertIn('Transformer Explainer', HTML)

if __name__ == '__main__':
    unittest.main()
