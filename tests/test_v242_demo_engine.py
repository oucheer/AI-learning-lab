from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]
APP = (ROOT / "app.js").read_text(encoding="utf-8")
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
CSS = (ROOT / "styles.css").read_text(encoding="utf-8")


class LogicDrivenDemoTests(unittest.TestCase):
    def test_transformer_uses_one_shared_teaching_computation(self):
        self.assertIn("function buildTransformerMath()", APP)
        for operation in (
            "logicProject(v,WQ)",
            "logicProject(v,WK)",
            "logicProject(v,WV)",
            "logicDot(q[i],kv)",
            "Math.sqrt(LOGIC_D)",
            "logicSoftmax(visible)",
            "weights.map((row,i)",
            "Math.tanh(z)",
        ):
            self.assertIn(operation, APP)

    def test_transformer_exposes_17_internal_calculation_actions(self):
        match = re.search(r"const logicSubsteps=\[(.*?)\];", APP, re.S)
        self.assertIsNotNone(match)
        labels = re.findall(r"'([^']+)'", match.group(1))
        self.assertEqual(len(labels), 17)
        for expected in ("Q 与 K 点积", "因果遮罩与 Softmax", "权重加权求和 V", "tanh 激活", "Top-K 过滤", "抽样并回到下一轮"):
            self.assertIn(expected, labels)
        self.assertIn('id="logicStepPrev"', HTML)
        self.assertIn('id="logicStepNext"', HTML)

    def test_rag_creates_intermediate_artifacts_sequentially(self):
        start = APP.index("function processDocument()")
        end = APP.index("$('#loadDocument').addEventListener", start)
        process = APP[start:end]
        for stage in ("读取原始文档", "逐条执行清洗规则", "按结构和长度生成文本切片", "正在编码", "写入本地教学 Vector Store"):
            self.assertIn(stage, process)
        self.assertIn("const encodeNext=()", process)
        self.assertIn("setTimeout(encodeNext", process)

    def test_agent_and_inference_scenes_derive_visible_runtime_state(self):
        self.assertIn("function agentRuntimeSnapshot(level,index)", APP)
        self.assertIn("agentRuntimeHTML(state.agentLevel,i)", APP)
        self.assertIn("function inferenceStageHtml(step,v)", APP)
        self.assertIn("state.inferenceDecodeIndex", APP)
        self.assertIn("decode-loop-sequence", APP)

    def test_mobile_transformer_grid_has_min_content_guard(self):
        self.assertIn(".transformer-workbench{grid-template-columns:minmax(0,1fr)!important", CSS)
        self.assertIn(".workbench-main{width:100%;overflow:hidden", CSS)


if __name__ == "__main__":
    unittest.main()
