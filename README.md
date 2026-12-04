# AI Learning Lab · 交互式 AI 原理教学实验室

## 这个项目做什么

这是一套面向内部培训的**离线交互式教学网站**。它把 AI 原理里看不见、摸不着的过程——Token 切分、注意力计算、向量检索、Agent 执行、推理耗时——做成可以点击、调参、逐步播放的浏览器演示。

目的是让学员通过"动手操作 + 看中间结果"建立直觉，而不是靠读概念文字记住术语。项目是纯静态站点，所有资源都在本地，**不访问外网、不需要 GPU、不需要模型权重、不需要 API Key**。

## 能看到哪些内容

- **Prompt 与 Token**：输入文本后，观察切分结果、Token 编号与上下文关系。
- **Transformer 内部**：逐步播放 Embedding、Q/K/V、Attention、MLP、logits 到下一个 Token 的计算过程，可查看矩阵和向量细节。
- **Transformer Model**：以完整窗口打开的离线可视化，展示数据流、注意力曲线和概率分布；使用内置预计算示例。该界面来自开源项目 [Transformer Explainer](https://github.com/poloclub/transformer-explainer)，由本项目离线集成，不是本项目开发的内容。
- **RAG 数据流水线**：从文档清洗、切块、向量化到检索命中，逐阶段展示产生的数据。
- **语义空间与向量库**：可拖动的三维 Embedding 空间（点选句子看最近邻与余弦分数），配合 HNSW 分层索引动画（元数据过滤、最近邻查询路径、与暴力扫描的访问次数对比）。
- **Agent 演进路径**：分步展示任务拆解、工具调用与状态变化。
- **LLM 推理工程**：用可视化数据解释显存、吞吐、延迟与并行策略之间的关系。
- **AI 进化图谱**：把关键技术脉络整理成可浏览的时间线。
- **概念知识库**：可搜索的术语词典；实验正文里的已登记术语可直接点击跳转，详情页还能返回关联实验。

所有数字都是**教学模拟数据**，用于说明机制和数量级，不代表真实模型内部读数。

## 培训内容界面速览

### 教学实验室首页

![教学实验室首页](docs/screenshots/readme/home.png)

默认首页。六个实验入口按学习顺序排列，点卡片进入对应演示；顶部一句话说明站点目标：不只看 AI 的回答，还要看它如何思考。

### Prompt 与 Token

![Prompt 与 Token](docs/screenshots/readme/tokens.png)

输入一段 Prompt，观察分词结果、Token 编号和对应的向量示意；示例文本可直接切换，用于讲解"模型看到的不是文字而是 Token"。

### Transformer 内部

![Transformer 内部](docs/screenshots/readme/transformer.png)

本项目的交互式 Transformer 教学实验。选择示例或输入文本后，逐步播放 Embedding、Self-Attention、MLP / FFN 和概率输出，每一步都能展开查看矩阵与向量细节。

### RAG 数据流水线

![RAG 数据流水线](docs/screenshots/readme/rag.png)

从加载文档开始，依次演示解析、切块、Embedding 和向量入库；调节 Chunk 大小后可以看到切块数量与检索命中结果的变化。

### 语义空间与向量库

![语义空间与向量库](docs/screenshots/readme/semantic.png)

上半部分是三维语义空间，句子按语义距离聚成簇，可拖动旋转、点选查看最近邻；下半部分是 HNSW 三层索引动画，演示元数据过滤和逐层缩小查询范围的访问次数对比。

### Agent 演进路径

![Agent 演进路径](docs/screenshots/readme/agent.png)

用阶段能力模型串起 Prompt、Context、Loop、Harness 与工具边界，并展示同一个任务在不同工程阶段的执行轨迹差异。

### LLM 推理工程

![LLM 推理工程](docs/screenshots/readme/inference.png)

调整上下文长度、生成长度、并发数和量化位数，右侧实时估算权重、KV Cache 与总显存占用，用于理解"为什么长上下文很贵"。

### AI 进化图谱

![AI 进化图谱](docs/screenshots/readme/evolution.png)

按时间线梳理从早期神经网络到大模型工程的关键节点；下面的能力地图把 LLM、Transformer、RAG、Agent 等概念连成一张可点击的关系图。

### 概念知识库

![概念知识库](docs/screenshots/readme/glossary.png)

独立术语词典。支持搜索与分类浏览，点开概念可查看定义、原理、常见误区和关联实验；实验正文里的技术名词也会链接到这里。

## 运行方式

### Windows（最简单）

1. 把整个项目目录拷到本机。
2. 双击 `start_windows.bat`。
3. 浏览器打开命令行里显示的地址，默认是 `http://127.0.0.1:8765/`。
4. 如果 8765 被占用，脚本会顺延尝试 8766–8790，并在窗口里打印实际端口。
5. 停止服务：双击 `stop_windows.bat`，或在启动窗口按 `Ctrl+C`。

此方式只需 Windows PowerShell 5.1 + .NET，无需 Python、Node.js 或管理员权限。

### 跨平台 / 开发调试（Python）

```bash
python serve.py
```

然后访问 `http://127.0.0.1:8765/`。常用参数：

```bash
python serve.py --no-browser              # 不自动打开浏览器
python serve.py --port 8080               # 指定端口
python serve.py --host 0.0.0.0            # 允许同一网络内的其他设备访问
python serve.py --host 0.0.0.0 --port 80  # 作为固定入口
python serve.py --strict-port             # 端口被占用时直接报错，不自动换端口
```

> 不要直接双击 `index.html` 用 `file://` 打开，浏览器会阻止页面里的模块加载。必须通过 HTTP 访问。

### Linux 服务器长期运行（通过服务器 IP 代理访问）

适合部署到内网服务器，让多人随时访问，断开终端也持续运行。

```bash
bash deploy/check-env.sh        # 只读自检：端口、依赖、防火墙、SELinux 等
sudo bash deploy/install.sh     # 一键安装
```

默认把站点放到 `/opt/ai-learning-lab`，由 nginx 监听 80 端口反向代理到本机的 `serve.py:8765`，systemd 负责开机自启与崩溃重启。用户只需访问 `http://<服务器IP>/`。

常用变体：

```bash
sudo bash deploy/install.sh --http-port 8080        # 80 被占用
sudo bash deploy/install.sh --mode direct           # 没有 nginx，服务直接对外
sudo bash deploy/install.sh --app-dir /data/ailab   # 换安装目录
```

卸载：`sudo bash deploy/uninstall.sh`（加 `--purge` 会一并删除安装目录和运行用户）。完整说明见 `deploy/README.md`。

## 教学边界

- 不运行真实 LLM、Embedding 模型或 GPT-2 推理。
- Token ID、向量、注意力权重、检索分数、Agent 轨迹和推理资源指标均为教学模拟数据。
- Transformer Model 使用内置的预计算示例，界面上的自由文本输入不会产生真实推理结果。
- 页面不请求 CDN、字体服务或任何外部接口；断网可完整使用。

## 项目结构

```text
index.html                  主站页面与全部实验
app.js                      演示交互、术语关联与可视化逻辑
styles.css                  全站样式
transformer-explainer/      离线 Transformer Model 静态产物
serve.py                    跨平台静态服务器
start_windows.bat            Windows 启动入口
stop_windows.bat             Windows 停止入口
scripts/                     启动、诊断、构建校验等工具
tests/                       回归测试
deploy/                      Linux 部署脚本与配置模板
docs/                        设计与验证文档
vendor/                      参考上游源码与构建输入
```

## 开发检查

```bash
node --check app.js
python scripts/doctor.py
python -m unittest discover -s tests -p "test_*.py"
python scripts/test_windows_launcher.py
```

## 许可与上游

项目内教学代码与内容按项目自身声明使用。离线 Transformer Model 基于开源项目 [Transformer Explainer](https://github.com/poloclub/transformer-explainer)，其 MIT 许可证保留在 `vendor/transformer-explainer/LICENSE`，相关说明见 `docs/OPEN_SOURCE_NOTICES.md`。
