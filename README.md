# AI Learning Lab v2.4.9 — Original Transformer UI restored + separate GitHub Model page

AI Learning Lab 是面向公司内部培训的中文交互式 AI 技术演示网站。本次以历史归档 `v2.4.4` 为基准，恢复原有 Transformer 教学界面和交互，再额外接入 GitHub `poloclub/transformer-explainer` 编译后的 Model 页面。两个界面分开存在，Model 页面不替换原教学页面。GitHub Model 以独立全屏路径打开，不嵌入 iframe。

## v2.4.9：Model 独立全屏打开（基于 v2.4.8 恢复版）

- 修复 v2.4.8 中 Model 界面嵌入 iframe 后宽度不足的问题。原项目明确设置最小 1300px 画布，主站侧栏与 iframe 会压缩可视区域，并被外层 `overflow:hidden` 裁切。
- 侧栏「Transformer Model」和首页 Model 按钮现在直接导航至 `/transformer-explainer/`，以完整浏览器窗口显示原版页面。
- 移除 iframe，原版页面顶部「返回 AI Learning Lab」按钮继续返回主站根路径。
- 明确展示当前离线模式边界：五组预计算示例、Temperature、Top-K/Top-P 和可视化可交互；未包含 GPT-2 权重，故不提供自由文本真实推理。
- 原 Transformer 教学页面、`renderTxe()` / `initTxe()`、`.txe-*` 样式和 v2.4.4 恢复基准不做修改。

## v2.4.8：恢复原有 Transformer 教学 UI

- 从历史归档 `AI-Learning-Lab-v2.4.4-transformer-explainer-offline.zip` 恢复原始 `index.html`、`app.js`、`styles.css` 和 `transformer-explainer-offline.html`，不再从错误的 v2.4.7 文件继续打补丁。
- 完整恢复原页面可见的 TXE 教学可视化：Prompt 输入、英文/中文/论文示例、运行按钮、Token 序列、Embedding / Attention / MLP / Probability 四个交互阶段、细节向量卡片、Attention 矩阵选择、Temperature 与下一 Token 概率。
- 完整恢复 `renderTxe()`、`renderTxeDetail()`、`initTxe()` 初始化和事件绑定，以及原有 `.txe-*` 样式与响应式规则。
- 保留 v2.4.4 中原有的 Transformer 计算工作台 DOM 与计算逻辑，不删除 `buildTransformerMath()`、Q/K/V、Attention、MLP、Logits、Decode 等代码。工作台的显示状态遵循 v2.4.4 原始样式，不在恢复时擅自重排原页面。
- 恢复旧的独立离线教学页 `transformer-explainer-offline.html`。
- 只新增一个独立的 `Transformer Model` 导航入口与 `#page-model` 页面；侧栏点击后直接全屏打开用户提供的 GitHub 项目静态编译产物 `/transformer-explainer/`，不再放入 iframe，避免原版 1300px 画布被主站内容区裁切。原版 Model 顶栏提供返回主站按钮。
- 修正 Model 页面深链接路由。门户日常运行仍无需 Node.js、npm、GPU、模型权重或外网。

## 关于 v2.4.7 的恢复说明

v2.4.7 的整合过程错误地删除了 `txe-lab` 页面区块、`renderTxe()` / `initTxe()` 交互实现和 `.txe-*` 样式，所以虽然保留了部分旧计算工作台代码，但并没有保留用户实际使用的原版 Transformer 教学 UI。v2.4.8 已从历史 v2.4.4 归档恢复这些文件与功能，并把 GitHub Model 页面作为新增页面。

## 本版本的产品结构

### 1. 教学实验室（默认首页）

首页直接使用原有完整教学演示界面，不再套一层 iframe 门户或独立加载壳。首页展示六个实验入口：

- Prompt 与 Token
- Transformer 内部
- RAG 数据流水线
- Agent 演进路径
- LLM 推理工程
- AI 进化图谱

进入实验后，只保留输入、参数、动态流程、矩阵/图表、执行轨迹和结果。概念长文、术语定义、历史背景不再混在演示页面里。

侧栏「扩展演示 → 语义空间与向量库」另有一个独立实验，把 Embedding 与向量库这两个抽象环节做成可拖动的 3D 空间和可播放的 HNSW 三层图；入口同时出现在 RAG 页面底部的深度演示卡片。首页仍只保留上述六个实验入口，学习进度口径不变。

### 2. 独立概念知识库

侧边栏提供独立“概念知识库”页面，支持搜索、分类、详情和相关概念跳转。概念详情包含定义、解决的问题、流程位置、通俗类比、常见误区、发展脉络、关联概念以及关联实验入口。

### 3. 实验术语自动关联

所有实验页使用统一 Concept Registry（`app.js` 中的 `concepts` 与 `conceptAliases`）：

- 页面正文、动态流程输出和数据说明中的已登记术语会自动显示为可点击链接。
- 已有 `data-concept` 按钮继续支持显式链接。
- 点击术语进入独立知识库并定位对应概念。
- 知识库中的相关概念可以继续跳转，详情页也可以返回关联实验。
- 代码块、输入框、Token 芯片和矩阵单元格不会被自动替换，避免破坏交互。

## 教学运行边界

本项目坚持纯教学模拟：

- 不运行真实 LLM 或 Embedding 模型。
- 不下载模型权重，不需要 GPU、API Key 或联网。
- Token ID、向量、Attention、Logits、RAG 检索分数、Agent 执行轨迹及推理资源指标均为教学模拟数据。
- 页面上明确保留“教学模拟”提示，不把示意数字描述为真实模型内部读数。

## v2.4.9 验证结果

- Python 自动化测试：35/35 通过。
- Windows 启动脚本静态测试：5/5 通过。
- `scripts/doctor.py` 项目静态诊断通过；`node --check app.js` 通过。
- 恢复基准比对：原 `#page-transformer` HTML 区块与 v2.4.4 字节级一致；`renderTxe()` / `initTxe()` 代码段与 v2.4.4 一致；原 `styles.css` 完整保留为新样式文件前缀；旧离线演示页 SHA256 一致。
- 原版 Model 页面本地资源引用：119 项检查，0 缺失；85 个编译文件完整。
- 本地 HTTP smoke test：门户、Model 路由、Model JS、配图、WASM 共 8 个端点全部 HTTP 200。
- 当前执行环境 Chromium 访问本地页面被策略阻止，未完成真实浏览器点击 E2E；仍需在目标 Windows 电脑确认视觉与点击交互。

## Windows 启动

1. 解压项目。
2. 双击 `start_windows.bat`。
3. 浏览器打开命令窗口显示的本地网址，默认 `http://127.0.0.1:8765/`；端口被占用时尝试 8766–8790。
4. 停止服务：双击 `stop_windows.bat`，或在启动窗口按 `Ctrl+C`。

门户使用 Windows PowerShell 5.1 + .NET 提供本地静态文件服务，不要求 Python、Node.js、管理员权限、模型文件或外网。

## 开发检查

```powershell
node --check app.js
python scripts/doctor.py
python -m unittest discover -s tests -p "test_*.py"
python scripts/test_windows_launcher.py
```

如果开发机没有 Node.js，可使用任意现代浏览器手动检查页面；Windows 用户可直接双击 `start_windows.bat`。

## 项目结构

```text
AI-Learning-Lab/
├── index.html                  # 默认首页与完整教学实验 SPA
├── app.js                      # 演示交互、Concept Registry、术语自动关联
├── styles.css                  # 原有教学界面视觉与本次样式优化
├── transformer-explainer/     # 原版 Transformer Explainer 的已编译静态页面
├── start_windows.bat           # Windows 原生启动入口（ASCII / CRLF / no BOM）
├── stop_windows.bat            # Windows 停止入口
├── scripts/
│   ├── start_portal.ps1        # PowerShell / .NET 本地静态服务
│   ├── stop_windows.ps1
│   └── ...                     # 可选诊断与测试工具
├── tests/
│   ├── test_v241_redesign.py   # Demo-first / Concept Library 回归测试
│   └── test_v242_demo_engine.py # 计算动作与逐步演示回归测试
└── docs/
    ├── UX-REDESIGN-v2.4.1.md
    └── TEST-REPORT-v2.4.1.md
```

## 版本记录

- v2.4.2：将演示从“阶段高亮”升级为“内部计算动作逐步执行”；Transformer 提供 17 个可查看的矩阵/向量运算动作；RAG 逐阶段生成清洗文本、Chunk、向量和存储记录；Agent Trace 与 Inference 展示变化的状态和执行结果；修复 390px 窄屏宽度溢出。自动化测试：18/18 单元测试通过，7/7 Windows 启动静态检查通过，并完成 Chromium 交互回归。
- v2.4.1：恢复上一版完整教学演示 SPA 作为默认首页；移除 iframe 外壳和重复概念介绍；首页只展示六个实验入口；独立概念知识库提供完整定义；增加统一术语别名映射和动态文本自动链接；修正概念相关链接和归一化术语映射。
- v2.4.0：初次尝试将演示页封装在独立门户中。此方案因加载壳增加空白风险，已在 v2.4.1 移除。
- v2.3.3：Windows 原生静态服务启动，不再要求 Python。

## 版本记录

- **v2.4.8**：从 v2.4.4 历史归档恢复原 TXE Transformer 教学 UI、全部交互函数与样式，保留旧离线教学页；GitHub 原版 Model 页面单独新增。35/35 自动化测试通过。
- v2.4.7：首次双界面整合，但误删了 TXE 教学层，已由 v2.4.8 修复。

## 许可证

本项目自己的教学模拟代码与内容以项目内 `LICENSE`（如存在）及各自声明为准。开源参考项目仅作为开发参考，不在本交付包内分发其源代码或模型权重。

## Transformer Explainer 离线演示

「Transformer 内部」页面恢复自 v2.4.4 原始 TXE 教学界面，保留 Prompt 输入、示例、Token、Embedding、Attention、MLP、概率输出、Attention 矩阵与 Temperature 控件及其交互。新增的「Transformer Model」页面单独嵌入 GitHub 原版 Svelte 可视化。两者通过侧边栏分别进入。Model 页面使用项目内的静态 JS/CSS、字体和图片资源，不需要外网加载；当前离线版本以预计算数据驱动界面，不执行真实 GPT-2 推理。


## 原版 Transformer Explainer（已编译集成）

本版本已经包含原版 SvelteKit 静态构建产物：`transformer-explainer/index.html` 及 `_app/`、`article_assets/` 等本地资源。打开侧边栏独立的「Transformer Model」页面，即可在主站内查看 GitHub 原版界面，也可以选择新窗口打开。原有「Transformer 内部」教学实验不受影响。日常使用只需双击 `start_windows.bat`，不需要 Node.js、npm 或网络。

如后续修改了 `vendor/transformer-explainer/` 中的上游源码，才需要在可安装 npm 依赖的开发电脑上运行 `scripts\build_transformer_explainer.bat`，重新生成并替换 `transformer-explainer/`。Node.js 版本要求为 20.19+、22.12+ 或 24+，npm 10+。`svelte-check` 历史类型诊断可通过 `npm run check:diagnostics` 单独查看，不是生产构建门禁。

上游项目：<https://github.com/poloclub/transformer-explainer>。MIT License 保留在 `vendor/transformer-explainer/LICENSE`。
