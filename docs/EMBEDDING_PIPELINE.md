# Embedding 教学流水线（v2.2.2）

## 为什么重做

此前 Prompt / Token 模块主要显示 Token 分词结果、一个简化的向量转换示意条和 3D 点云。学员无法看到 Token ID 如何查表、向量的具体数值、位置向量如何参与、RAG 如何将多个 Token 表示聚合成一个检索向量。v2.2.2 将这些步骤拆成可点击的实验。

## 两种不同的 Embedding 路径

### A. LLM 输入 Token Embedding

`文本 → Tokenizer → Token IDs → Embedding Matrix Lookup → Position Mechanism → 输入张量 X → Transformer`

- Tokenizer 将文本切分为模型词表中的 Token。
- Token ID 是词表索引，不具有可解释的语义大小关系。
- Embedding Matrix 可表示为 `E ∈ R^(V×d)`。第 i 个 Token 的向量是 `e_i = E[id_i]`。
- 位置机制让模型利用序列顺序。演示公式采用正弦位置编码：`x_i = e_i + p_i`。这只是经典位置编码示例；GPT-2 采用可学习绝对位置 Embedding，很多现代 Decoder 使用 RoPE 等机制，不能把“位置向量相加”当成所有模型共同做法。
- 堆叠后形成 `X ∈ R^(sequence_length×d)`，进入 Transformer。之后 Attention / MLP 等层会继续产生上下文化的 Token 表示。
- LLM 的输入 Token Embedding 不会天然变成一个句向量；它通常保留为逐 Token 的向量矩阵。

### B. RAG 文本 / 句向量 Embedding

`Chunk → Tokenizer → Token IDs → Token Embedding → Transformer Encoder → Pooling →（可选投影）→（可选 L2 Normalize）→ Vector Store`

- 典型 RAG 流程先把文档解析、清洗并切成 Chunk，再编码每个 Chunk。
- 编码器生成逐 Token 的上下文化表示。
- Pooling 将 `[n_tokens × d]` 聚合为 `[1 × d]`。实验支持 Mean Pooling 和 CLS Pooling 切换。
- 一些模型会增加投影层或归一化；是否使用由模型训练方案及检索索引配置决定。
- 向量存储应同时保留原文、来源、chunk_id、页码、权限和模型版本等元数据，而不是只存一串浮点数。

## 数值与可视化的真实性边界

- 目前本地实验采用固定、可重复生成的 **8 维教学向量**，便于逐项观察矩阵计算；不代表任何真实模型的 Embedding Matrix 权重。
- 显示的 Token ID 是教学伪 ID，不是 GPT-2、Qwen 或其他模型的真实 Token ID。
- RAG Encoder 阶段使用明确的教学混合公式 `h_i = 0.78 x_i + 0.22 mean(x_j, j ≠ i)`，只用于说明“Encoder 输出仍是 Token 级矩阵”的形状变化，不是真实的 Transformer Attention。
- 3D 点云来自当前 8 维向量的固定线性投影，并按各轴范围缩放以方便观察；不是 PCA / t-SNE，也不应被解释为模型真实语义空间。可以点击点选中对应 Token。
- 真实 Embedding 值需要加载与之对应的模型权重与 Tokenizer，并执行实际前向计算。

## 如何操作

1. 进入「Prompt 与 Token」。
2. 在「Embedding 完整流水线」中选择「LLM 输入向量」或「RAG 文本向量」。
3. 编辑文本或点击「同步上方 Prompt」，再点「重新向量化」。
4. 点击流程节点或「下一步」，查看每一步的输入、操作、输出形状和公式。
5. 在数值观察区查看 Token ID、Embedding Matrix、Position Matrix、输入矩阵、Encoder 输出和最终向量。
6. RAG 模式可切换 Mean Pooling / CLS Pooling，并观察输出向量变化。
7. 3D 点云随当前向量数据更新；点击数值表中的 Token 行可切换观察对象。

## 验收项目

- LLM 模式共 7 步，能够显示 Token、ID、查表向量、位置向量、叠加后的输入矩阵和进入 Transformer 的张量形状。
- RAG 模式共 8 步，能够显示 Token、ID、查表向量、Encoder 输出、Pooling、归一化与 Vector Store 元数据结构。
- Mean / CLS Pooling 产生不同的 8 维向量。
- 最终 L2 Normalized Vector 的范数约为 1。
- 每个向量矩阵包含 8 个维度的可见数值；选中 Token 行可更新向量分量预览。
- 3D 点云使用同一教学向量的线性投影，不再生成独立随机点位；点击点可选中对应 Token。
