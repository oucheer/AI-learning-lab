# AI Learning Lab v2.4.3 测试报告

## 自动化检查
- `node --check app.js`：通过
- `python -m unittest discover -s tests -p "test_*.py"`：23/23 通过
- `python scripts/test_windows_launcher.py`：4/4 通过
- `python scripts/doctor.py`：通过（静态项目诊断）

## 本轮新增覆盖
- Transformer Explainer 可视化模块及交互控件存在
- 4 个可交互可视化阶段存在
- 复用 `buildTransformerMath()` 同一教学计算快照
- Temperature 与概率重新计算逻辑存在
- 未引入 GPT-2 tokenizer 下载、ONNX 模型加载或远程权重
- 页面显示上游参考项目来源

## 未完成验证
当前执行环境 Chromium 导航本地 HTTP 与 file URL 均返回 `ERR_BLOCKED_BY_ADMINISTRATOR`，因此本轮未能完成真实浏览器 E2E 与截图验收。Windows 实机启动也未在本环境验证。不要将静态检查等同于实机通过。
