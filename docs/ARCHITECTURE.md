# AI Learning Lab v2 — 完整网站架构与开源复用方案

> 目标：建设一个中文优先、交互优先、可本地运行的 AI 原理培训实验室。不是把多个 GitHub 项目的首页简单拼接，而是用统一课程、统一导航、统一概念解释、统一实验协议，把成熟的可视化引擎组合成一个完整产品。
>
> 版本：v2.0 架构设计稿  
> 日期：2026-12-01

---

## 1. 产品定位与设计原则

### 1.1 产品定位

AI Learning Lab 是面向 AI 初学者、开发工程师和内部培训讲师的交互式 AI 教学平台。学习者在一个网站中完成：

1. **看懂全貌**：理解 LLM、Transformer、RAG、Agent、模型训练与推理服务之间的关系。
2. **亲手操作**：输入 Prompt、上传文档、调整 Chunk 参数、运行 Agent、切换模型和 Harness。
3. **看见过程**：不仅看到输入和最终输出，还能逐步查看 Token、Embedding、Attention、检索结果、工具调用、状态变化和评估结果。
4. **查阅原理**：任意技术名词均可点击，打开统一的中文解释、公式、类比、图示、历史、代码和相关实验。
5. **用于培训**：支持讲师逐步播放、暂停、回退、重点标注、课堂问题和课后练习。

### 1.2 核心设计原则

- **复用成熟引擎，不重复造轮子**：能直接运行的开源项目优先集成；适合移植的组件再做适配；没有明确许可证的代码不复制。
- **统一体验，不强求统一技术栈**：门户统一使用一种设计语言，但内部可运行 React、Next.js、Streamlit、静态 Canvas 等不同引擎。
- **过程可见**：每个实验必须有可观察的中间状态、步骤说明、输入输出和可重复操作。
- **事实与教学简化分开**：真实模型计算、离线导出的真实模型数据、玩具模型模拟，必须明确标记，不能混为一谈。
- **离线优先**：基础课程不需要 API Key；需要下载模型或在线 API 的高级实验单独标识，不影响基础课程运行。
- **中文优先**：简体中文为默认语言，保留英文术语；项目原有繁体中文或英文内容不能直接视为已经完成简体中文本地化。
- **模块隔离**：各开源引擎独立运行，门户只通过明确的集成协议协调，避免一个项目的依赖冲突拖垮整个网站。

### 1.3 不做什么

- 不把门户做成一个普通 AI 聊天网站。
- 不为了统一界面而重写所有成熟算法和可视化。
- 不把演示动画中的权重、概率或向量伪装成真实模型的实时内部数据。
- 第一阶段不开放任意 Python、Shell 或主机文件执行。
- 不默认强制依赖 Pinecone、OpenRouter、商业模型 API 或 Docker。

---

## 2. 产品信息架构（IA）

建议采用左侧主导航 + 顶部课程路径 + 中间实验舞台 + 右侧概念讲解的结构。

```text
AI Learning Lab
├── 首页 / Learning Dashboard
│   ├── 推荐学习路径
│   ├── 最近学习
│   ├── 技术全景图
│   └── 今日实验
│
├── 01. LLM 基础与内部机制
│   ├── Prompt → Token
│   ├── Tokenizer 与 Token ID
│   ├── Embedding 与向量空间
│   ├── Position Embedding / RoPE
│   ├── Transformer 总体结构
│   ├── Self-Attention / Q、K、V
│   ├── Multi-Head Attention
│   ├── FFN / MLP / Residual / LayerNorm
│   ├── Logits / Softmax / Top-K / Top-P
│   └── Autoregressive Token Generation
│
├── 02. 模型训练与架构演进
│   ├── Next Token Prediction
│   ├── Loss / Backpropagation / Optimizer
│   ├── Pretraining → SFT → RLHF → DPO
│   ├── LoRA / 参数高效微调
│   ├── GPT / BERT / T5
│   ├── LLaMA / MoE / DeepSeek 类架构
│   └── Transformer → Mamba 等架构对比
│
├── 03. LLM 推理与部署
│   ├── Prefill / Decode
│   ├── KV Cache
│   ├── Quantization
│   ├── FlashAttention / PagedAttention
│   ├── Batching / Continuous Batching
│   ├── Speculative Decoding
│   ├── GPU / 显存 / 带宽 / Roofline
│   └── 推理服务指标：TTFT / TPOT / TPS
│
├── 04. RAG 全流程实验室
│   ├── RAG 全景
│   ├── 文档导入与解析
│   ├── 数据清洗与结构化
│   ├── Chunking Lab
│   ├── Embedding Lab
│   ├── 向量数据库与索引
│   ├── Dense / BM25 / Hybrid Retrieval
│   ├── RRF / Metadata Filter / Rerank
│   ├── Query Rewrite / Multi-Query / HyDE
│   ├── Context Assembly / Prompt / Generation
│   ├── Citation / Grounding / Reflection
│   ├── Naive / Advanced / Agentic / Self-Reflective RAG
│   └── RAG Evaluation：RAGAS / DeepEval
│
├── 05. Agent 工程实验室
│   ├── Chatbot 与 Agent 的差异
│   ├── Tool Calling / Function Calling
│   ├── ReAct Loop
│   ├── Agent Loop Visualizer
│   ├── Context / Working Memory / Long-term Memory
│   ├── Tool Router / Skill / Workflow
│   ├── Harness：状态、权限、预算、重试、恢复
│   ├── Observability / Trace / Eval
│   ├── MCP / A2A
│   ├── Multi-Agent / Handoff
│   └── Always-on Agent
│
├── 06. Agent Engineering 演进路线
│   ├── Prompt Engineering
│   ├── Context Engineering
│   ├── Loop Engineering
│   ├── Harness Engineering
│   └── Bounded RSI / Self-Improving Agent
│
├── 07. 概念库 / 技术时间线
│   ├── 全量术语搜索
│   ├── 概念关系图
│   ├── 技术发展时间线
│   ├── 公式与张量形状速查
│   └── 相关实验入口
│
└── 08. 培训与考核
    ├── 讲师模式
    ├── 演示播放列表
    ├── 章节测验
    ├── 实验任务
    └── 学习进度与课程报告
```

### 2.1 每个课程页面的统一布局

```text
┌──────────────────────────────────────────────────────────────────────┐
│ AI Learning Lab  /  LLM  /  Transformer / Self-Attention       语言  │
├─────────────┬──────────────────────────────────────┬─────────────────┤
│ 课程导航     │ 实验舞台                              │ 概念讲解面板     │
│             │                                      │                 │
│ 章节目录     │  输入 / 动画 / 架构 / 矩阵 / 数据流   │ 这是什么？      │
│ 学习进度     │                                      │ 为什么需要？    │
│ 先修概念     │                                      │ 大白话类比      │
│             │                                      │ 数学与代码      │
│             │                                      │ 历史与演进      │
├─────────────┴──────────────────────────────────────┴─────────────────┤
│ 上一步  |  播放 / 暂停  |  单步执行  |  速度  |  下一步  |  复位      │
└──────────────────────────────────────────────────────────────────────┘
```

每个实验至少支持三种学习深度：

- **入门视图**：只讲“发生了什么”和生活化类比。
- **原理视图**：显示数据结构、公式、矩阵和关键中间结果。
- **工程视图**：显示对应代码、配置、性能影响、真实实现位置。

---

## 3. 开源项目复用决策

### 3.1 项目矩阵

| 项目 | 核心价值 | 许可证/限制 | 在 AI Learning Lab 中的定位 | 建议集成方式 |
|---|---|---|---|---|
| [Token Trails](https://github.com/meyowu/llm-visualizer-token-trails) | 37 个页面，覆盖模型内部、训练、架构、推理服务、Agent；包含真实模型离线导出数据和中文内容 | **代码 MIT；课程文字、翻译、插图、Logo 为 CC BY-NC 4.0**；字体和模型数据另有 NOTICE | 全站课程骨架与模型演进内容的首选参考；优先验证其代码是否适合作为基础 | Fork 代码或独立部署；可复用 MIT 代码，内容按 CC BY-NC 条款处理，商业用途须取得额外授权或自行重写内容 |
| [Transformer Explainer](https://github.com/poloclub/transformer-explainer) | 浏览器中运行 GPT-2，输入 Prompt 后观察 Token、Embedding、Attention、Transformer 计算和下一个 Token | MIT；Node.js 20+ / npm | **Transformer 主实验引擎**，承担真实模型动态运行实验 | Fork 后独立运行；以 iframe 嵌入统一门户，补充简体中文讲解和课程链接 |
| [LLM Atlas](https://github.com/engineering87/llm-atlas) | 纯 Canvas、无依赖、无构建步骤；Token、Embedding、Attention、量化、采样、KV Cache | MIT；单文件网页 | 轻量视觉展示、量化/KV Cache 的补充实验，适合弱网络 | 静态页面独立部署；必要时移植特定 Canvas 交互到统一设计系统 |
| [LLM Inference Explained](https://github.com/BrendanJamesLynskey/llm-inference-explained) | 14 章推理服务实验：KV Cache、Roofline、Batching、PagedAttention、Attention Kernel、Speculative Decoding、量化、服务指标 | MIT；需要按其 LICENSE 与 NOTICE 保留声明；README 声明部分文件来自其他项目 | **推理工程进阶模块**，补齐模型“运行起来”之后的服务端工程 | 独立微前端部署；优先整站嵌入/反向代理，不复制其整套站点内容到门户 |
| [RAG-Play](https://github.com/Kain-90/RAG-Play) | RAG 文本切分、Embedding、向量相似度、语义检索和 Context Generation | MIT；Next.js 14、TypeScript、Transformers.js、LangChain；README 中部分高级能力仍列在 Roadmap | **RAG 基础实验引擎候选**，技术栈与门户较容易统一 | Fork 后评估代码完整性；复用现有可运行模块，补足尚未实现的功能，不把 Roadmap 当成已交付能力 |
| [The RAG Explainer](https://github.com/rudra2027/The-RAG-Explainer) | RAG 全流程、8 种 RAG 架构、BM25/Hybrid/RRF/Rerank、HyDE/MQE、RAGAS/DeepEval、3D 向量图 | GitHub 页面未显示明确 LICENSE 文件；默认按**不能复制代码**处理，需向作者确认授权。依赖 Pinecone、OpenRouter 和 CDN | **RAG 功能规格与流程设计参考**，功能覆盖最完整 | 不直接复制代码；自行实现对应流程，或取得明确授权后再 fork。默认教学模式不依赖云 API |
| [Agent Loop Visualizer](https://github.com/Agentic-System-Lab/agent-loop-visualizer) | Agent 每一步、Token 候选概率、工具调用、Harness 执行、上下文、停止条件；支持本地 Hugging Face / vLLM | Apache-2.0；Streamlit + Python；模型文件可达 1.8GB 或约 10GB，CPU 模式慢；代码工具实验需要 Docker | **Agent 运行过程主实验引擎**，展示真正的 Model ↔ Harness 循环 | 独立 Streamlit 服务，通过 iframe 集成；Docker Sandbox 默认关闭；模型运行作为高级模式 |
| [Waku Agent](https://github.com/ShenSeanChen/waku-agent) | 可读的 Agent Harness：Loop、Memory、Eval/LLM-Ops、Always-on、审批与 Outbox | `waku/` 核心代码 MIT；`hosted/` 为 Elastic License 2.0；品牌/Logo 不属于 MIT | **Harness Engineering 的真实代码案例**，不是门户 UI 引擎 | 只复用 MIT 范围内的核心代码/设计；不复用 hosted 目录和品牌视觉；优先做架构代码导览 |
| [Agent Atlas](https://agentic-system-lab.github.io/agent-atlas-learning/) | 12 单元 Agent 学习课程，与 Agent Loop Visualizer 配套 | 课程内容复用权需单独审查 | Agent 课程组织和学习路径参考 | 自行编写课程内容；用自己的概念关系、例子和实验串联 |
| [BertViz](https://github.com/jessevig/bertviz) | Attention Head / Token 关系可视化 | MIT；运行形态以 Python/Jupyter 为主 | Transformer 进阶 Attention 视图的可选插件 | 非 P0；若 Transformer Explainer 的视图已足够则不集成 |

**许可证结论：** 最适合直接作为代码基础的候选是 Token Trails（只复用 MIT 代码部分）、Transformer Explainer（MIT）、LLM Atlas（MIT）、LLM Inference Explained（MIT）、RAG-Play（MIT）、Agent Loop Visualizer（Apache-2.0）和 Waku 的 MIT 核心部分。The RAG Explainer 先作为功能蓝图，不复制其代码。Token Trails 的代码许可与教学内容许可不同，必须分开处理。

### 3.2 最终复用策略

不是把九个项目全部塞进一个页面。建议采用“一个统一门户 + 四个主实验引擎 + 两个辅助可视化 + 一个真实 Harness 案例”的组合：

1. **课程骨架：Token Trails** —— 吸收其 5 个知识分区和模型演进页面结构。
2. **Transformer 真实实验：Transformer Explainer** —— 学员输入 Prompt，直接观察真实 GPT-2 的推理计算。
3. **推理服务工程：LLM Inference Explained** —— 讲 KV Cache、量化、Batching、Speculative Decoding 等高级主题。
4. **RAG 实验：RAG-Play** —— 作为可维护代码基础；参考 The RAG Explainer 补充 Hybrid、RRF、Rerank、RAG Eval 等流程。
5. **Agent 运行：Agent Loop Visualizer** —— 提供真实 Agent 循环和 Token 级观察。
6. **视觉补充：LLM Atlas** —— 作为快速打开、轻依赖的模型结构/量化/KV Cache 辅助视图。
7. **Harness 案例：Waku Agent** —— 用代码映射、运行轨迹和架构图讲明 Loop、Memory、Eval、Always-on。

---

## 4. 整体技术架构

### 4.1 采用“统一门户 + 独立引擎”的模块化架构

```text
                         AI Learning Lab Portal
                    Next.js / TypeScript / Design System
                                   │
            ┌──────────────────────┼──────────────────────┐
            │                      │                      │
       Course Engine          Concept Engine          Progress Engine
      课程/章节/进度         概念/术语/知识图谱         学习记录/测验
            │                      │                      │
            └──────────────────────┼──────────────────────┘
                                   │
                        Embedded Lab Gateway
                      iframe + postMessage Contract
                                   │
       ┌───────────────┬────────────┼───────────────┬────────────────┐
       │               │            │               │                │
 Transformer       LLM Serving     RAG Lab       Agent Loop       Static Visuals
 Explainer          Explained      RAG-Play       Visualizer       LLM Atlas
       │               │            │               │                │
       └───────────────┴────────────┼───────────────┴────────────────┘
                                   │
                              Lab API
                          FastAPI / SSE / REST
                                   │
           ┌───────────────────────┼────────────────────────┐
           │                       │                        │
      Document Service        Local Model Adapter       Session/Event Store
      解析/清洗/切块           Embedding/LLM              SQLite
           │                       │                        │
           └───────────────────────┼────────────────────────┘
                                   │
                       Optional External Adapters
                  Qdrant / Chroma / Pinecone / vLLM / API
```

### 4.2 技术选型

| 层 | 推荐技术 | 原因 |
|---|---|---|
| 门户前端 | Next.js App Router + React + TypeScript | 路由、课程内容和组件化体验易于统一 |
| UI | Tailwind CSS + shadcn/ui（或统一自建 Design Tokens） | 易于维护统一视觉，避免每个引擎风格割裂 |
| 可视化 | D3.js / SVG / Canvas / Three.js（按需） | 不强制所有页面都用 3D；矩阵和流程用 SVG，Embedding 空间用 Three.js |
| 门户 API | FastAPI | 与 RAG、Agent Python 生态兼容，便于 SSE 流式传输 |
| 实验事件 | Server-Sent Events + postMessage | 后端步骤流式推送；iframe 与门户交换 UI 状态 |
| 本地存储 | SQLite | 学习记录、实验 Session、事件、测验结果 |
| 浏览器状态 | IndexedDB | 保存用户设置、草稿、轻量离线内容 |
| 文档解析 | pypdf / python-docx / CSV 标准解析 / Markdown parser | 文件解析服务统一化 |
| Embedding | Transformers.js（浏览器）或 sentence-transformers（本地服务） | 基础模式无需 API Key；高级模式可切换服务端模型 |
| 向量索引 | Chroma 本地模式；后续增加 Qdrant / Pinecone Adapter | 演示本地向量库并保留生产向量库扩展能力 |
| Agent Runtime | Agent Loop Visualizer 独立服务 + Waku 核心案例 | 一个用于观察真实执行，一个用于讲 Harness 结构 |
| 部署 | 开发用 npm + uv；可选 Docker Compose | 默认启动尽量少依赖；Docker 只用于可选沙箱/完整部署 |

### 4.3 为什么不把所有模块合并为一个 Next.js 项目

- Transformer Explainer、RAG-Play、Agent Loop Visualizer 的技术栈和运行依赖不同。
- Agent Loop Visualizer 是 Streamlit/Python 应用；强行改造成 React 会导致重复实现其核心功能。
- 大型模型加载、Python 推理、文档处理不能放到门户主进程里。
- 独立部署可以分别升级、测试、回滚，不影响课程首页。

因此采用微前端思路，但不引入复杂的 Module Federation；第一版用**独立服务 + iframe + 明确的 postMessage 协议**即可。

---

## 5. 开源引擎的集成设计

### 5.1 Transformer Explainer

**目标页面：** `/labs/transformer/live-gpt2`

集成内容：
- 用户输入自己的 Prompt。
- 观察 Tokenization 和 Token ID。
- 查看 Token Embedding、位置编码。
- 查看 Q/K/V、Attention Map、Head、Block、MLP。
- 观察 Logits、Softmax、Top-K 和下一个 Token。
- 提供“当前步骤在整体模型中的位置”提示。

门户需要补充：
- 简体中文逐步说明。
- 每个步骤对应的概念解释。
- 一键打开概念库中的 Token、Embedding、Q/K/V、Attention 等条目。
- “这是 GPT-2 的真实运行结果”标识和模型信息。
- 模型下载/首次加载/显存或内存占用提示。

集成方式：独立 Node 服务，门户通过 iframe 打开。第一阶段只要求能够无缝进入和退出，不修改其内部状态；第二阶段再通过 postMessage 同步输入 Prompt、语言、主题和步骤事件。

### 5.2 Token Trails

**目标页面：** `/learn/llm/inside-model`、`/learn/training`、`/learn/architectures`、`/learn/agents/overview`

建议将它作为课程页面和模型演进内容的主要参考。其仓库目前列有 37 个可暂停、拖动和逐步播放的页面，覆盖模型内部、训练、架构、推理服务和 Agent。内容数据来自离线真实模型导出；需要逐页面标明真实模型记录与玩具模型简化计算的区别。

许可处理：
- MIT 许可的代码可按 MIT 条款复用并保留版权/许可声明。
- 文字、翻译、插图和 Logo 受 CC BY-NC 4.0 约束。内部非商业培训可按许可要求署名和标注修改；若未来作为商业产品发布，不直接复用这些内容，改为独立编写或取得授权。
- 字体和模型衍生数据按 NOTICE.md 单独核验。

### 5.3 LLM Inference Explained

**目标页面：** `/learn/inference/*`

将其作为推理服务进阶内容。章节包括 Forward Pass 到 Generation Loop、KV Cache、Roofline、Batching、内存管理、Attention Kernel、Speculative Decoding、Quantization、Parallelism、Serving Metrics、Disaggregated Inference 等。

采用独立站点/模块形式集成，门户负责中文课程引导，不复制外部站点的导航作为门户导航。统一入口应标识当前课程路径，例如“LLM 推理 → KV Cache → 高级实验”。

### 5.4 RAG-Play + 自研 RAG 教学控制层

**目标页面：** `/labs/rag/playground`

RAG-Play 的技术栈是 Next.js 14、TypeScript、Transformers.js、LangChain，并包含文本切分、Embedding、语义搜索和 Context Generation 的基础实验。其 README 将一些 Chunking、Rerank、Hybrid、A/B Test 能力列在 Roadmap，所以集成前必须逐项检查真实代码，不能把 Roadmap 描述成已实现功能。

在 RAG-Play 基础上扩展以下模块：

1. 文档上传：TXT、MD、PDF、DOCX、CSV、JSON、HTML。
2. 文档解析：保留标题、段落、表格、页码、来源和结构层级。
3. 数据清洗：去除重复页眉页脚、空白、乱码、重复段落；展示清洗前后差异；允许用户撤销。
4. Chunking Lab：固定长度、递归、Markdown 标题、按句子、父子 Chunk；设置 Chunk Size 和 Overlap；并排对比。
5. Embedding Lab：展示文本向量、维度、归一化、余弦相似度；支持真实本地模型与教学向量两种模式。
6. Vector Store：可视化 ID、Vector、Payload/Metadata、Index、Distance；本地 Chroma 为默认适配器。
7. Retrieval Lab：Dense、BM25、Hybrid、RRF、Metadata Filter、MMR、Reranker。
8. Query Enhancement：Query Rewrite、Multi-Query、HyDE。
9. Generation：展示实际拼装给 LLM 的 Context 和 Prompt，逐条显示引用来源。
10. Evaluation：RAGAS / DeepEval 核心指标；本地规则评估与模型 Judge 分开标示。

**The RAG Explainer 的处理方式：** 借鉴它的八种架构、步骤化剧场、检索漏斗、Search Lens、Chunking Lab 和评估机制，但其 GitHub 页面未显示明确许可证，未获得作者授权前不复制代码、动画素材或页面实现。它 README 中要求 Pinecone、OpenRouter 和 CDN，不适合作为默认离线基础。

### 5.5 Agent Loop Visualizer

**目标页面：** `/labs/agent/loop-runtime`

采用独立 Streamlit 服务。它的价值是把用户看不到的 Agent Loop 展开：模型输出 Token、候选概率、特殊 Token、工具调用结构、Harness 执行、工具结果回填 Context、再次推理和终止条件。它支持本地 Hugging Face 模型和 vLLM，也支持切换自己的 Harness 或 pi Harness。

集成策略：
- 默认提供“可复现轨迹”教学模式，避免第一次打开页面就下载大模型。
- 高级模式允许选择本地 Qwen/Gemma 或 vLLM；首次下载模型前显示文件大小、RAM、磁盘和网络要求。
- 默认关闭 Docker Sandbox 和任意代码执行；培训模式只开启受控、只读工具。
- 门户右侧显示简体中文讲解，原模块界面先保留原语言；后续通过 fork 增加简体中文 locale。
- 可将每次 Agent 运行导出为统一的 `LabRunTrace` JSON，供门户生成步骤说明和课堂复盘。

### 5.6 Waku Agent

**目标页面：** `/learn/agent/harness/waku-case-study`

不把 Waku 的个人助理产品本身作为 AI Learning Lab 的底层框架，而是将其作为 Harness Engineering 的工程案例：
- Loop：Reason → Act → Repeat。
- Memory：Semantic / Episodic / Procedural。
- Eval / LLM-Ops：确定性测试、LLM Judge、Trace 和 Release Gate。
- Always-on：事件 Inbox、Timer、Approval、Outbox。
- Working Memory 与每轮 Run 的生命周期。

可以做代码导览：点击架构图中的模块，显示 Waku 对应文件、职责、关键函数和调用关系。

许可边界：只使用 MIT 范围内的 `waku/` 核心代码；`hosted/` 为 Elastic License 2.0，不能当作 MIT 代码复制到本项目；不复用 Waku 名称、Logo 和品牌设计系统作为 AI Learning Lab 的品牌资产。

---

## 6. 统一集成协议

### 6.1 门户与实验引擎通信

每个独立引擎嵌入 iframe。门户是课程状态的唯一拥有者；引擎只负责自己的实验状态。

**门户 → 引擎事件**

| 事件 | 用途 | 主要字段 |
|---|---|---|
| `LAB_INIT` | 初始化实验 | `lessonId`, `moduleId`, `locale`, `theme`, `sessionId` |
| `SET_LOCALE` | 切换简体中文/英文 | `locale` |
| `SET_THEME` | 同步主题 | `theme` |
| `LOAD_SCENARIO` | 加载课程示例 | `scenarioId`, `input` |
| `SET_PRESENTATION_MODE` | 进入讲师模式 | `enabled`, `autoplay=false` |
| `RESET_LAB` | 重置实验 | `sessionId` |

**引擎 → 门户事件**

| 事件 | 用途 | 主要字段 |
|---|---|---|
| `LAB_READY` | 引擎加载完成 | `engineVersion`, `capabilities` |
| `STEP_CHANGED` | 当前步骤变化 | `stepId`, `stepIndex`, `totalSteps` |
| `CONCEPT_OPEN` | 用户点击技术概念 | `conceptId` |
| `RUN_STARTED` | 实验开始 | `runId`, `scenarioId` |
| `RUN_COMPLETED` | 实验结束 | `runId`, `duration`, `summary` |
| `TRACE_READY` | 运行轨迹可用 | `traceId`, `traceSchemaVersion` |
| `LAB_ERROR` | 模块异常 | `code`, `message`, `recoverable` |
| `RESIZE_REQUEST` | 引擎建议调整高度 | `height` |

安全要求：
- 所有消息必须带 `protocolVersion`、`type`、`payload`。
- 校验 `event.origin` 和消息 Schema，不允许任意字符串执行。
- 不把 API Key、Cookie、服务器密钥发给 iframe。
- 生产环境不同引擎使用独立子域名或隔离 Origin；不要依赖 `allow-scripts + allow-same-origin` 的弱隔离组合。
- 运行轨迹只传必要数据；用户上传文档原文不能默认广播给其他模块。

### 6.2 统一实验数据结构

```ts
type LabRunTrace = {
  schemaVersion: "1.0";
  runId: string;
  lessonId: string;
  engineId: string;
  engineVersion: string;
  mode: "replay" | "simulated" | "local-model" | "remote-model";
  model?: { name: string; revision?: string; provider?: string };
  startedAt: string;
  completedAt?: string;
  steps: Array<{
    stepId: string;
    sequence: number;
    title: string;
    input?: unknown;
    output?: unknown;
    metrics?: Record<string, number | string | boolean>;
    conceptIds: string[];
    source?: { repo: string; path?: string; lineStart?: number; lineEnd?: number };
  }>;
};
```

`mode` 是必要字段，用来区分真实本地模型、远程模型、离线回放和教学模拟。

---

## 7. RAG 教学实验的细化架构

### 7.1 数据处理流水线

```text
Upload
  ↓
File Type Detection
  ↓
Parse / Extract
  ↓
Normalize & Clean
  ↓
Document Structure Tree
  ↓
Chunking Strategy
  ↓
Metadata Enrichment
  ↓
Embedding Model
  ↓
Vector Store + Keyword Index
  ↓
Retrieval: Dense / BM25 / Hybrid
  ↓
Fusion / Filtering / Rerank
  ↓
Context Assembly
  ↓
LLM Generation
  ↓
Citation / Grounding Check
  ↓
Evaluation
```

### 7.2 页面交互要求

**A. 文档加载与清洗**
- 左侧文件列表、文件类型、大小、解析状态。
- 中间展示原文、解析结构树和清洗后文本。
- 点击一个清洗规则，可以高亮显示被删除/归一化的内容。
- 提供清洗规则开关和前后 Diff。
- 显示无法解析的表格、图片、扫描 PDF 等内容，不得静默丢弃。

**B. Chunking Lab**
- 支持切换 fixed / recursive / markdown / sentence / parent-child。
- Chunk Size、Overlap、Separator 可调。
- Chunk 卡片显示字符数、Token 数估算、来源页码、Heading 路径、Metadata。
- 点击 Chunk 可回到文档原始位置。
- 并排比较两个策略的 Chunk 边界和检索结果。

**C. Embedding Lab**
- 展示实际 embedding 模型名称、版本、维度和归一化方式。
- 点击 Chunk 查看前若干维度、向量长度和相似度计算。
- 2D/3D 投影属于降维展示，UI 应明确说明投影会丢失部分维度信息。
- 教学向量只用于理解计算，不可显示为真实模型向量。

**D. Vector Store Lab**
- 显示向量记录：ID、Vector、Metadata、来源 Chunk。
- 显示距离度量：Cosine / Dot Product / Euclidean。
- 显示索引/集合名称、维度、记录数。
- 默认本地 Chroma；外部 Qdrant/Pinecone 为可选扩展。

**E. Retrieval Lab**
- 输入问题后显示 Query Rewrite（如启用）。
- Dense 与 BM25 分列展示候选结果与分数。
- Hybrid 显示 RRF 合并过程。
- Rerank 显示重排序前后排名变化。
- 最终 Top-K 结果可以回溯至文档、Chunk、原始段落。

**F. Generation & Evaluation**
- 展示最终发送给 LLM 的系统 Prompt、用户问题和 Context。
- 回答中的每个引用链接回原始 Chunk。
- Grounding / Faithfulness 结果要说明评估方式和局限。
- 模型 Judge 分数标记“非绝对真值”，提供人工核对入口。

### 7.3 RAG 两种运行模式

| 模式 | 默认能力 | 目的 |
|---|---|---|
| 教学离线模式 | 示例语料、确定性示例向量、可视化检索评分、无 API Key | 确保任何培训电脑开箱即用 |
| 本地真实模式 | 本地解析、Transformers.js 或本地 Embedding、Chroma/本地向量索引 | 用真实用户文档观察真正计算结果 |
| 扩展服务模式 | vLLM / OpenAI-compatible Endpoint / Qdrant / Pinecone | 面向进阶工程培训，不作为默认启动依赖 |

---

## 8. Agent Engineering 演进实验

### 8.1 不能只是四张架构图，应做“同一任务、五种实现”的可比较实验

统一示例任务：

> “读取项目说明文档，找出依赖版本冲突，检查指定测试是否通过，最后生成一份修改建议；未经确认不得修改文件。”

让学员在同一任务下切换五种工程方法：

| 阶段 | 架构变化 | 能力增加 | 主要限制 |
|---|---|---|---|
| Prompt Engineering | 单次 LLM Call + Prompt | 通过指令约束输出格式和任务目标 | 没有工具执行和持久状态；不能验证真实结果 |
| Context Engineering | Prompt + Context Builder + Memory/Retrieval | 能读取历史、资料、项目上下文和工具说明 | 上下文仍需工程侧构建；自身不等于执行闭环 |
| Loop Engineering | Model ↔ Tool ↔ Observation 循环 | 可以执行工具、观察结果、修正并继续 | 容易循环、超预算、误调用工具；控制能力有限 |
| Harness Engineering | Runtime + Loop + Tool Registry + State + Policy + Eval + Trace | 控制权限、预算、超时、重试、恢复、审批、审计和评估 | 系统设计和维护成本明显增加 |
| Bounded RSI | Eval Gate + Candidate Changes + Sandbox + Human Approval + Rollback | 可在约束内优化 Prompt、Skill、Router、Workflow | 评估集可能失真；不能让 Agent 自行放开安全策略或权限 |

说明：这是一条用于教学的工程能力递进路线，不代表所有团队都按固定顺序发展，也不是行业标准化历史分类。

### 8.2 比较页面布局

- 顶部：同一任务输入和测试数据。
- 左侧：五个工程阶段选择器。
- 中间：当前阶段的架构图和实时运行轨迹。
- 右侧：模型输入 Context、工具请求、执行结果、状态、评估。
- 底部：与上一阶段对比新增的模块、解决的问题、引入的新风险。

### 8.3 Harness 实验必须展示的内容

- Session / Run / Step 状态关系。
- Tool Registry 与 Tool Schema。
- Tool Router 的选择依据。
- Permission Policy：只读、可写、审批、拒绝。
- Budget：最大步数、Token、时间、成本。
- Timeout、Retry、Idempotency、Stop Condition。
- Working Memory、Episodic Memory、Semantic Memory、Procedural Memory。
- Trace、Eval、Release Gate。
- Crash Recovery / Durable Execution。

### 8.4 RSI 安全边界

RSI 只允许提交候选改动，不允许模型直接改写自身的权限和安全边界。

```text
Observe Failure
   ↓
Generate Improvement Candidate
   ↓
Create Prompt / Skill / Router / Workflow Diff
   ↓
Run Offline Evaluation Set
   ↓
Compare Baseline vs Candidate
   ↓
Policy & Security Check
   ↓
Human Approval
   ↓
Canary / Versioned Rollout
   ↓
Monitor → Keep or Rollback
```

必须记录：候选版本、变更差异、评估集版本、通过率、回归结果、批准人、发布时间、回滚点。

---

## 9. 课程内容、概念库与数据模型

### 9.1 课程内容模型

建议每节课以 Markdown/MDX 文件管理，使用统一 Frontmatter：

```yaml
id: transformer.self-attention
track: llm
unit: transformer
order: 6
title: 自注意力机制
subtitle: 模型如何判断当前 Token 应该关注哪些 Token
level: beginner
estimated_minutes: 12
prerequisites:
  - llm.token
  - llm.embedding
concepts:
  - attention
  - query-key-value
  - softmax
engine:
  type: embedded
  id: transformer-explainer
  path: /labs/transformer/live-gpt2
learning_objectives:
  - 能解释 Q、K、V 分别是什么
  - 能读懂 Attention Matrix
  - 能说明 Causal Mask 的作用
sources:
  - title: Attention Is All You Need
    url: https://arxiv.org/abs/1706.03762
```

### 9.2 概念库字段

每个概念至少包括：

- `id`：稳定唯一 ID。
- `name_zh` / `name_en` / `aliases`。
- `one_sentence`：一句话解释。
- `plain_explanation`：通俗讲解。
- `formal_definition`：严格定义。
- `analogy`：类比。
- `formula`：数学公式，可为空。
- `tensor_shape`：输入输出形状，可为空。
- `why_needed`：解决什么问题。
- `history`：技术来源和发展节点。
- `related_concepts`：关联术语。
- `related_lessons`：课程入口。
- `related_labs`：实验入口。
- `code_examples`：代码片段。
- `sources`：论文、官方文档、项目链接。

### 9.3 关系图谱

建议以概念为节点、关系为有向边：

- `prerequisite_of`：先修关系。
- `part_of`：组成关系。
- `evolved_into`：演进关系。
- `alternative_to`：替代/竞争关系。
- `used_by`：应用关系。

例如：

`Tokenization → Embedding → Positional Encoding → Transformer Block → Logits → Sampling`

`Prompt → Context → Loop → Harness → Bounded RSI`

`Document Parsing → Cleaning → Chunking → Embedding → Vector Store → Retrieval → Rerank → Generation → Evaluation`

### 9.4 数据表建议

| 表 | 关键字段 | 作用 |
|---|---|---|
| `courses` | id, title, track, description, version | 课程主数据 |
| `lessons` | id, course_id, order, content_path, engine_id | 章节和实验绑定 |
| `concepts` | id, name_zh, name_en, definition, history | 概念库 |
| `concept_edges` | source_id, target_id, relation | 概念关系 |
| `engines` | id, base_url, health_path, protocol_version | 实验引擎注册表 |
| `lab_sessions` | id, lesson_id, mode, created_at, updated_at | 实验会话 |
| `lab_events` | id, session_id, event_type, payload_json, created_at | 步骤轨迹 |
| `student_progress` | user_id/local_id, lesson_id, status, progress | 学习进度 |
| `quiz_attempts` | id, lesson_id, answers_json, score | 练习结果 |
| `documents` | id, filename, mime_type, size, status | RAG 上传文档 |
| `document_chunks` | id, document_id, chunk_index, text, metadata_json | RAG 文本块 |
| `embeddings` | chunk_id, model, dimensions, vector_ref | Embedding 元信息/向量引用 |
| `eval_runs` | id, dataset_id, strategy, metrics_json | RAG/Agent 评估记录 |

---

## 10. 培训体验与页面行为规范

### 10.1 三种使用模式

**自学模式**
- 自动记录学习进度。
- 允许自由跳转和反复实验。
- 每个概念可直接打开术语面板。

**讲师模式**
- 全屏隐藏复杂导航。
- 讲师控制播放、暂停、单步、回退、倍速。
- 支持演示脚本和重点标注。
- 每一步可以显示讲师备注和建议提问。
- 支持将一组章节加入“培训播放列表”。

**挑战模式**
- 先提出问题，再运行实验。
- 学员先预测结果，再揭晓真实结果。
- 记录回答和实验结果。
- 支持课后复习错题。

### 10.2 每个实验的必备控件

- 输入编辑器 / 示例输入。
- 运行、暂停、单步、上一步、下一步、重新运行。
- 进度条和当前步骤编号。
- 实验模式标签：真实模型 / 离线回放 / 教学模拟。
- 中间数据查看器。
- 一键打开相关概念。
- 查看对应论文/源码。
- 错误提示和恢复说明。

### 10.3 教学内容格式

每一个实验步骤按固定结构讲解：

1. **正在发生什么？**
2. **为什么需要这一步？**
3. **输入是什么？**
4. **输出是什么？**
5. **内部数据怎么变化？**
6. **如果没有这一步会怎样？**
7. **现实工程中在哪里实现？**
8. **下一步会发生什么？**

---

## 11. 部署方式与本地启动

### 11.1 推荐本地服务端口

| 服务 | 本地端口 | 是否默认启动 |
|---|---:|---|
| Portal / Next.js | 3000 | 是 |
| Lab API / FastAPI | 8000 | 是 |
| Transformer Explainer | 5173 | 按进入模块时启动或独立启动 |
| RAG-Play | 3001 | 按进入模块时启动或独立启动 |
| Agent Loop Visualizer | 8501 | 高级模式按需启动 |
| LLM Inference Explained | 3002 | 按需启动 |
| LLM Atlas | 由 Portal 静态托管 | 是 |

### 11.2 Windows 启动脚本要求

`start_windows.bat` 需要具备：
- 检测 Node.js、npm、Python/uv 版本。
- 明确报告缺少的依赖和安装命令，不允许无提示闪退。
- 检查端口占用并选择空闲端口，写入统一配置。
- 以独立窗口或后台进程启动各服务，并保存日志。
- 轮询健康检查成功后再打开浏览器。
- 支持 `--portal-only`、`--with-rag`、`--with-agent` 等启动参数。
- 关闭时能停止本次启动的进程，不误杀用户其他进程。
- 默认不自动下载大模型。

### 11.3 离线与联网说明

- 课程文本、静态动画、离线数据集和概念库可完全离线。
- Transformer Explainer、Agent 本地模型首次运行可能需要下载模型权重；模型缓存后可离线运行。
- 需要访问远程 LLM、Pinecone 或外部向量服务的实验必须有“联网/外部服务”提示。
- 默认不加载远程字体和 CDN 资源；依赖资源应本地打包或提供清晰降级方案。

---

## 12. 安全、隐私与许可证治理

### 12.1 安全

- 默认工具权限只读；涉及写文件、执行代码、网络访问必须单独授权。
- 不允许 Agent 实验访问用户整个主机文件系统。
- Docker Sandbox 默认关闭；开启时仅挂载临时工作目录，并限制 CPU、内存、执行时间和网络。
- API Key 只存服务器端环境变量或本地配置，不注入前端和 iframe。
- 用户上传文档默认保存在本地项目工作目录；支持一键删除，说明数据保留期限。
- 所有运行轨迹支持脱敏，默认不记录完整密钥或敏感原文。

### 12.2 许可证治理

建立 `THIRD_PARTY_NOTICES.md` 和 `third_party/manifest.yaml`，每个复用模块记录：

- 仓库地址、Commit SHA、获取日期。
- SPDX License Identifier。
- 修改的文件和修改说明。
- 是否包含第三方权重、字体、图片、音频或模型导出数据。
- 对应版权声明和许可证文本。
- 上游升级和漏洞检查责任人。

重点注意：
- Token Trails 的代码 MIT 与内容 CC BY-NC 4.0 是两种不同许可。
- Waku Agent 的 `hosted/` 是 Elastic License 2.0，品牌资产另有约束。
- The RAG Explainer 在确认许可证之前不得复制代码。
- Agent Loop Visualizer 使用 Apache-2.0，需保留版权和许可证声明，并遵守 NOTICE 要求（如有）。
- 每个 npm/Python 依赖都需要生成依赖清单和许可证报告。

---

## 13. 开发顺序与验收标准

### Phase 0：开源集成验证（必须先做）

目标：不要直接开始大规模开发，先用小型 Spike 验证核心项目能否在目标 Windows 环境运行并嵌入门户。

任务：
- Fork/下载并固定 Token Trails、Transformer Explainer、RAG-Play、Agent Loop Visualizer、Waku Agent 的 commit。
- 验证本地构建、启动和依赖下载。
- 验证 iframe 嵌入、滚动、全屏和跨域消息。
- 验证简体中文内容替换方式。
- 核对全部 LICENSE / NOTICE / 模型权重许可。

验收：五个候选模块均有可复现启动说明、资源要求、许可证结论和集成结论；不允许只凭 README 判断“完全可集成”。

### Phase 1：统一门户和课程系统

交付：
- 首页、侧边课程导航、课程目录、讲师模式。
- 统一概念库和概念详情抽屉。
- 模块注册表和 iframe 集成协议。
- 主题、语言、学习进度、健康检查。

验收：门户可在本地稳定启动；模块可加载、切换、返回；概念跳转正常；浏览器刷新后学习进度可恢复。

### Phase 2：LLM / Transformer

交付：
- Token Trails 课程骨架和模型演进页面。
- Transformer Explainer 实时 GPT-2 实验。
- LLM Atlas 量化、KV Cache、采样补充实验。
- Token、Embedding、Attention、Q/K/V、Top-K 概念库。

验收：学员输入自定义 Prompt 可完成从 Token 到下一个 Token 的观察；每步解释可点击；所有演示数据有真实/回放/模拟标签。

### Phase 3：RAG

交付：
- 文件上传、解析、清洗、结构化。
- Chunking Lab、Embedding Lab、Vector Store Lab。
- Dense / BM25 / Hybrid / RRF / Rerank。
- Context、引用、Grounding、Evaluation。

验收：上传一份 PDF/TXT/MD 后，可以逐步查看原文、清洗结果、Chunk、Embedding 元信息、向量记录、Top-K 检索和最终引用；失败的解析必须明确显示错误。

### Phase 4：Agent / Harness

交付：
- Agent Loop Visualizer 集成。
- 五阶段演进对比实验。
- Waku Harness 代码导览。
- Memory、Tool Router、Permission、Eval、Trace、Always-on 模块。

验收：相同任务能切换 Prompt / Context / Loop / Harness / Bounded RSI 五种结构，并比较运行步骤、工具调用、错误恢复和权限控制；未经授权不能执行写操作。

### Phase 5：完整培训体验

交付：
- 简体中文课程全量校对。
- 讲师播放列表、课堂提问、练习题。
- 学习报告和离线导出。
- 全站可访问性、性能和浏览器兼容优化。

验收：能够按一小时基础培训完整演示；讲师可以从首页按课程顺序进入实验；无网络时核心课程仍可运行。

---

## 14. MVP 最终验收清单

| 编号 | 验收项 | 必须通过 |
|---|---|---|
| A01 | 网站有统一简体中文门户和课程导航 | 是 |
| A02 | 所有实验共用统一标题、步骤控制、概念面板 | 是 |
| A03 | Tokenization 展示 Token、边界和 ID | 是 |
| A04 | Transformer 可观察至少一个真实 GPT-2 运行过程 | 是 |
| A05 | Attention 能查看矩阵或 Head 关系 | 是 |
| A06 | Logits / Softmax / Top-K / Sampling 可解释 | 是 |
| A07 | RAG 可上传 TXT、MD、PDF | 是 |
| A08 | 能看到清洗前后文本与结构化结果 | 是 |
| A09 | Chunking 参数可调并对比 | 是 |
| A10 | Embedding 显示模型、维度和向量样本 | 是 |
| A11 | Vector Store 能查看记录、元数据和相似度 | 是 |
| A12 | Dense、BM25、Hybrid 至少三种检索可比较 | 是 |
| A13 | Rerank 前后排名可比较 | 是 |
| A14 | 最终回答可回溯到原始文档片段 | 是 |
| A15 | Agent 运行轨迹展示 Model / Tool / Observation / Stop | 是 |
| A16 | 五阶段 Agent 演进能用同一任务进行对比 | 是 |
| A17 | Harness 有权限、预算、重试、停止和 Trace 演示 | 是 |
| A18 | RSI 演示必须经过评估门禁和人工审批 | 是 |
| A19 | 所有教学数据标记真实/离线回放/模拟 | 是 |
| A20 | 项目许可证、依赖和第三方素材可追溯 | 是 |
| A21 | Windows 启动失败时有明确错误和日志 | 是 |
| A22 | 核心教学内容不依赖外网或 API Key | 是 |

---

## 15. 参考项目与来源

以下项目资料在 2026-12-01 核查；上游会更新，正式集成时应重新核验默认分支、Commit SHA、许可证、依赖和模型要求。

1. Token Trails — https://github.com/meyowu/llm-visualizer-token-trails
2. Transformer Explainer — https://github.com/poloclub/transformer-explainer
3. LLM Atlas — https://github.com/engineering87/llm-atlas
4. LLM Inference Explained — https://github.com/BrendanJamesLynskey/llm-inference-explained
5. RAG-Play — https://github.com/Kain-90/RAG-Play
6. The RAG Explainer — https://github.com/rudra2027/The-RAG-Explainer
7. Agent Loop Visualizer — https://github.com/Agentic-System-Lab/agent-loop-visualizer
8. Waku Agent — https://github.com/ShenSeanChen/waku-agent
9. Agent Atlas Learning — https://agentic-system-lab.github.io/agent-atlas-learning/
10. BertViz — https://github.com/jessevig/bertviz

---

## 最终架构结论

AI Learning Lab v2 不应继续把所有技术用自制动画模拟一遍。建议采用：

- **Token Trails** 作为课程和知识图谱骨架；
- **Transformer Explainer** 作为真实 Transformer 运行实验；
- **LLM Inference Explained** 作为推理服务工程实验；
- **RAG-Play** 作为 RAG 前端实验基础，参考 The RAG Explainer 补齐完整流程；
- **Agent Loop Visualizer** 作为真实 Agent Loop 实验；
- **Waku Agent** 作为 Harness 代码案例；
- **LLM Atlas** 作为零依赖的轻量视觉补充；
- 由 AI Learning Lab 自己负责课程主线、简体中文、概念库、讲师模式、运行轨迹标准、学习进度、安全和许可证治理。

核心竞争力不是“把几个开源网站放进一个菜单”，而是让学习者从一个 Prompt 出发，沿着 Token → Transformer → Generation → RAG → Agent Loop → Harness → RSI 一路操作下去，并且在每一步都能看见真实机制、理解概念、查阅代码、验证结果。

---

# v2.2 Architecture Addendum — Guided Labs and Diagnostics

## Per-module learning guide

The portal now defines a Simplified Chinese guide sequence for each of the four independent engines (Transformer, RAG, Agent Loop and Inference). A guide step contains:

- `title`: concise task name;
- `instruction`: the operation the learner performs inside the embedded upstream engine;
- `observe`: the concept or output the learner should inspect;
- `concept`: a key in the portal concept library.

The guide is intentionally an outer teaching layer. It does not reach into or patch another-origin iframe DOM. Progress is stored locally per module in `localStorage` under `ailab.guide.<moduleId>`.

## Runtime status endpoint

The local portal exposes `GET /api/status`. The endpoint inspects registered engine folders and dependency markers and probes their loopback TCP ports. It reports three distinct states: source installed, dependencies ready, service online. It does not report process IDs, filesystem paths, log contents, environment variables or secrets.

The Environment & Engine Status page consumes the API and provides actionable install/start guidance. The portal server continues to bind only to `127.0.0.1`; private directories remain blocked by the static handler.

## Verification boundary

The v2.2 automated tests verify the portal guide UX, local status API, private path blocking and responsive layout. They do not substitute for running upstream engines, downloading model weights or validating Windows-specific install scripts on the user's target machine.
