'use strict';

const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => Array.from(root.querySelectorAll(s));
const escapeHTML = (value='') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state = {page:'home', lastLabPage:'tokens', selectedConcept:'', embeddingMode:'llm', embeddingStage:0, embeddingPooling:'mean', prompt:'帮我总结这份技术文档，并找出最重要的三个结论。', tokens:[], selectedToken:0, transformerStage:0, logicSubstep:0, attentionRow:0, logicReplay:0, decodeRoll:0, chunks:[], cleanedText:'', cleanLog:[], vectorData:[], selectedChunk:0, inspectTab:'chunks', ragLoaded:false, ragRunId:0, processing:false, agentLevel:0, agentTraceRows:[], agentTraceIndex:0, generationIndex:0, completed:new Set(), toastTimer:null};

function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
function navigate(page){if(page==='model'){window.location.assign('/transformer-explainer/');return;}if(!$('#page-'+page))return;if(page!=='glossary'&&page!=='home'&&page!=='model')state.lastLabPage=page;state.page=page;history.replaceState(null,'',`#${page}`);$$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));const map={home:'教学实验室',tokens:'Prompt 与 Token',transformer:'Transformer 内部',rag:'RAG 数据流水线',agent:'Agent 演进路径',inference:'模型推理工程',evolution:'AI 进化图谱',semantic:'语义空间与向量库',model:'Transformer Model',glossary:'概念知识库'};$('#crumbCurrent').textContent=map[page]||'教学实验室';$('.sidebar').classList.remove('open');window.scrollTo({top:0,behavior:'smooth'});if(page==='transformer'){syncTransformerTokens();renderAttention();renderTransformerMechanism();if(typeof renderTxe==='function')renderTxe()}if(page==='glossary'){renderGlossary();if(state.selectedConcept)renderGlossaryDetail(state.selectedConcept);}}
function markComplete(page){if(['tokens','transformer','rag','agent','inference','evolution'].includes(page)){state.completed.add(page);const n=state.completed.size;$('#progressText').textContent=`${n} / 6 个实验`;$('#progressBar').style.width=`${n/6*100}%`}}
$$('.nav-item').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.go)));
$$('[data-open]').forEach(c=>c.addEventListener('click',()=>navigate(c.dataset.open)));
$$('.module-card').forEach(c=>c.addEventListener('keydown',e=>{if(e.key==='Enter')navigate(c.dataset.open)}));
$('#mobileMenu').addEventListener('click',()=>$('.sidebar').classList.toggle('open'));
$('#helpBtn').addEventListener('click',()=>openConcept('How to use'));

// Concept library
const concepts={
'Tokenization':{cat:'模型基础',lead:'Tokenization 是把输入文本切分成模型词表中 Token 单位的过程。Token 可能是汉字、词、词的一部分、数字或标点。',why:'神经网络不能直接对任意文本字符串做矩阵计算。Tokenizer 将文本映射为有限词表中的离散 ID，形成模型可以处理的输入序列。',role:'位于 Prompt 输入与 Embedding 之间：文本 → Token → Token ID → Embedding。',analogy:'像把一句话切成积木。积木不一定等于完整词语；同一句话在不同品牌、型号的“积木切法”也可能不同。',mistake:'不要认为一个汉字必定是一个 Token，也不要把此页面的教学模拟切分当作 GPT、Qwen 或其他模型的真实 tokenizer 结果。',related:['Token','Embedding','Context Window']},
'Token':{cat:'模型基础',lead:'Token 是 LLM 处理文本时使用的基本离散单元。它可以是字符、词、词缀或标点。',why:'模型以 Token ID 序列作为输入，并按 Token 逐步预测输出。Token 数量影响上下文窗口占用、推理长度与使用成本。',role:'Token 位于文本与向量之间，是模型输入、输出和长度统计的基本单位。',analogy:'Token 像乐高积木块：积木可以拼成单词或句子，但不保证一块积木就是一个完整词。',mistake:'Token 不是词义本身，也不是模型“理解”的全部。语义表示会在 Embedding 和 Transformer 层中逐步形成。',related:['Tokenization','Embedding','Context Window']},
'Embedding':{cat:'模型基础',lead:'Embedding 是把离散 ID 或文本映射成稠密数值向量的表示方法。模型在向量空间中进行后续运算。',why:'矩阵运算需要数值。Embedding 将离散符号映射到可学习的连续空间，使模型能够通过训练调整表示。',role:'LLM 输入侧：Token ID 查表得到向量；RAG 侧：Embedding 模型把文档与问题编码为向量，用于相似度检索。两者相关但不一定共用同一个模型或向量空间。',analogy:'像给每个词一个坐标，不过不是简单的二维地图，而是高维空间。经过训练后，使用场景相近的表达可能呈现相似的向量关系。',mistake:'Embedding 不是把词直接翻译成一个固定的中文释义；也不是只要向量距离近，文本就一定语义等价。',related:['Token','Vector Database','Transformer']},
'Transformer':{cat:'模型基础',lead:'Transformer 是一种以注意力机制为核心的神经网络架构，能够并行建模序列中不同位置的信息关系。',why:'传统序列模型往往逐步处理序列，长距离依赖与并行效率存在挑战。Transformer 利用 Attention 直接计算位置之间的信息关联。',role:'现代许多 LLM 的核心架构。Decoder-only Transformer 常用于自回归文本生成；编码器、解码器或编码器-解码器结构也用于其他任务。',analogy:'像一组读书会成员。每个词都会根据自己当前的问题，去参考句子里其他相关词，再把有用信息汇总回来。',mistake:'Transformer 不等于整个 Agent，也不是单独一个 Attention 层。实际结构还包括 Embedding、位置机制、残差连接、归一化、MLP 等组件。',related:['Attention','Self-Attention','MLP / FFN']},
'Attention':{cat:'模型基础',lead:'Attention 是一种根据相关性分配权重、再加权汇总信息的机制。',why:'一句话中的某个 Token 需要结合周围甚至更远位置的内容来理解。Attention 让模型动态决定当前计算应参考哪些位置。',role:'在 Self-Attention 中，输入产生 Query、Key、Value；Q 与 K 计算匹配分数，Softmax 转为权重，再对 V 加权汇总。',analogy:'读“苹果发布了新手机”时，“苹果”可能更应该关注“发布”和“手机”，而不是只看它左边紧挨着的词。',mistake:'Attention 权重不能简单等同于人类可解释的“注意力”或模型全部推理过程。多头、层间与残差路径共同影响表示。',related:['Self-Attention','Query','Key','Value']},
'Self-Attention':{cat:'模型基础',lead:'Self-Attention 表示 Query、Key、Value 都来自同一段输入序列，让序列内部不同位置彼此交换信息。',why:'使每个位置的表示能够结合其他位置的内容，建立上下文相关的表示。',role:'Transformer 的核心模块之一。Decoder-only 模型通常还加入 Causal Mask，阻止当前位置看到未来 Token。',analogy:'同一间会议室里的每个人都可以向其他人提问，查看谁掌握的信息与自己的问题相关。',mistake:'自注意力不是简单地让所有 Token 两两平均。它使用可学习投影、点积、缩放、Softmax 和 Value 聚合。',related:['Attention','Query','Key','Value','Causal Mask']},
'Query':{cat:'模型基础',lead:'Query 是注意力计算中的“查询向量”，表达当前位置正在寻找哪类信息。',why:'让当前 Token 能针对自身上下文需求，计算与其他 Token 的匹配程度。',role:'Q 与所有 Key 做点积，得到相关性分数。',analogy:'像你拿着一个问题去图书馆找资料：Query 就是你当前的问题线索。',mistake:'Q 不是自然语言问题本身，而是模型对输入向量做线性变换后得到的向量。',related:['Key','Value','Attention']},
'Key':{cat:'模型基础',lead:'Key 是注意力计算中的“键向量”，用于表示每个位置可被匹配的特征。',why:'让 Query 能计算自己与哪些位置更匹配。',role:'每个 Query 会与多个 Key 计算点积，再经缩放与 Softmax 得到权重。',analogy:'像图书馆每本书的索引标签。Query 会与标签匹配，找出更相关的资料。',mistake:'Key 不是数据库里的主键，也不直接承载最终被传递的内容。',related:['Query','Value','Attention']},
'Value':{cat:'模型基础',lead:'Value 是注意力机制中被加权汇总的信息向量。',why:'匹配分数只决定看哪些位置以及看多少；Value 才是聚合进当前 Token 表示的信息载体。',role:'Attention 权重与 Value 相乘并求和，产生上下文信息。',analogy:'如果 Key 是书的索引，Value 就是你从书页中实际拿到的内容。',mistake:'Value 不是注意力分数。分数来自 Q 与 K，内容来自 V。',related:['Query','Key','Attention']},
'MLP / FFN':{cat:'模型基础',lead:'MLP / FFN 是 Transformer Block 中对每个位置表示进行非线性变换的前馈网络。',why:'Attention 主要负责位置之间的信息混合；FFN 进一步在特征维度上进行变换，增强表达能力。',role:'通常与 Attention 子层交替出现，并配合残差连接和 LayerNorm。',analogy:'Attention 像团队成员交换信息，FFN 像每个人拿到信息后在自己的工作台上进一步加工。',mistake:'FFN 通常不是在 Token 之间做检索；它主要对每个位置的特征向量独立应用同一组变换。',related:['Transformer','Attention','Residual Connection']},
'Token ID':{cat:'模型基础',lead:'Token ID 是 Token 在模型词表中的离散整数索引。Tokenizer 会把文本切分并映射成 ID 序列。',why:'神经网络通常使用整数索引查找 Embedding 表，得到对应的向量表示。',role:'文本经过 Tokenization 后得到 Token ID；模型输入层再将 ID 映射为 Embedding。',analogy:'像词典中每个词条的编号。模型用编号查到向量，而不是直接把编号当作语义。',mistake:'Token ID 的数值大小通常没有可直接解释的语义关系；本网站展示的是教学伪 ID。',related:['Tokenization','Token','Embedding']},
'Logits':{cat:'模型基础',lead:'Logits 是输出层对词表中每个候选 Token 给出的未归一化分数。',why:'模型需要对大量可能的下一个 Token 进行相对打分，解码策略再把分数转成选择结果。',role:'隐藏状态经过输出投影得到 Logits，通常经 Softmax 转为概率分布，再由 Greedy、Top-K、Top-P 等方式选取。',analogy:'像考试中的原始得分。它能比较高低，但还不是百分比概率。',mistake:'Logits 不是概率；不同温度、截断策略会改变最终抽样分布。',related:['Softmax','Top-K Sampling','Temperature']},
'Softmax':{cat:'模型基础',lead:'Softmax 把一组实数分数转换为总和为 1 的概率分布。',why:'方便把候选 Token 的相对分数转换为概率权重，用于采样或计算训练损失。',role:'通常位于 logits 与概率采样之间；温度可先缩放 logits，再计算 Softmax。',analogy:'像把一组原始分数换算成一组总和为 100% 的可能性比例。',mistake:'Softmax 概率只是模型分布，不代表事实正确概率或现实事件发生概率。',related:['Logits','Temperature','Top-K Sampling']},
'Top-K Sampling':{cat:'模型基础',lead:'Top-K Sampling 先保留概率或 Logits 排名前 K 的候选 Token，再在候选集合内重新归一化并抽样。',why:'减少极低分候选带来的随机噪声，同时保留一定生成多样性。',role:'属于文本解码策略，可与 Temperature 等参数结合使用。',analogy:'先从全班中选出得分最高的 K 位候选，再在这 K 人中抽取下一位。',mistake:'Top-K 是候选过滤策略，不是模型只预测 K 个词。模型输出层仍会产生词表维度的分数。',related:['Logits','Softmax','Temperature']},
'Temperature':{cat:'模型基础',lead:'Temperature 是对 logits 进行缩放的解码参数，影响 Softmax 后概率分布的尖锐程度。',why:'同一模型分数可生成更稳定或更有随机性的文本风格。',role:'低温度会让高分候选更占优势；高温度会让分布更平缓，增加低分候选被选中的机会。',analogy:'像调节抽签时的偏向程度：温度低时更倾向头部候选，温度高时选择更分散。',mistake:'温度不会让模型知识变多或推理能力自动增强；温度太高也可能增加不连贯输出。',related:['Logits','Softmax','Top-K Sampling']},
'Text Encoding':{cat:'RAG 与检索',lead:'在 RAG 中，“编码”可能指两件不同的事：读取文件时按字符编码解码文本，以及用 Embedding 模型把文本编码成向量。',why:'需要先把原始文件正确解析为文本，再把文本映射为可进行相似度计算的向量。',role:'文件读取与格式解析先得到可读文本；Embedding / Encoding 再把文本转换成向量，供向量数据库索引。',analogy:'先把文件里的字符正确读出来，再把这段话转换成一组坐标用于查找。',mistake:'UTF-8 字符编码与语义 Embedding 不是同一件事。编码成向量也不是把文本简单转换为 ASCII 数字。',related:['Embedding','Chunking','Vector Database']},
'Data Cleaning':{cat:'RAG 与检索',lead:'数据清洗是移除或修正无效、重复、噪声和格式异常内容的过程。',why:'文档中的页眉页脚、重复段落、乱码和无关文本会污染 Chunk 与检索结果。',role:'在文档加载与结构解析之后、Chunking 与 Embedding 之前执行；也可加入元数据校验和敏感信息处理。',analogy:'像整理图书馆资料：去除复印重复页、修正目录、保留标题和出处。',mistake:'清洗不是越多越好。过度删除可能丢失关键定义、表格标题或上下文，需要记录规则和清洗前后差异。',related:['RAG','Chunking','Metadata']},
'Reranking':{cat:'RAG 与检索',lead:'Reranking 是对初次检索召回的候选片段再次评分并重新排序。',why:'向量检索通常优先追求召回率，第一轮排名不一定最符合用户当前问题。',role:'常放在向量 / 关键词初检之后、上下文组装之前，用 Cross-Encoder 或其他排序模型精排 Top-N。',analogy:'先从书架找出一批可能相关的书，再由专家逐本判断哪几页最有用。',mistake:'Reranking 不能弥补完全召回不到的资料，也会增加推理成本和延迟。',related:['RAG','Embedding','Vector Database']},
'Always-on Agent':{cat:'Agent 工程',lead:'Always-on Agent 是能够被外部事件、定时任务或状态变化唤醒并持续处理任务的 Agent 系统。',why:'真实任务不总是在用户发消息的瞬间发生。系统需要接收事件、安排任务、暂停等待和安全交付动作。',role:'常见组件包括 Event Inbox、Timer / Scheduler、Run 状态、Approval Gate 与 Outbox；每个事件都应可追踪、可恢复。',analogy:'像一个值班团队：收到消息、到点提醒或审批通过后被唤醒，按规则处理并回报结果。',mistake:'Always-on 不是让模型永远占用算力。通常是事件驱动唤醒，任务执行完成后休眠；有副作用的操作仍需权限和审批。',related:['Harness','Agent Loop','Memory','Evaluation']},
'Recursive Self-Improvement (RSI)':{cat:'Agent 工程',lead:'递归自我改进是系统利用自身执行结果与评测反馈，提出并验证对自身配置、工具或工作流的改进。',why:'固定 Prompt、工具路由和 Workflow 无法覆盖所有任务分布。评测和 Trace 可以暴露系统反复出现的失败模式。',role:'典型闭环：收集 Trace / Eval → 归因薄弱点 → 提出 Prompt / Skill / Tool Router / Workflow 变更 → 沙箱测试 → Eval Gate → 审批与发布 → 继续监控。',analogy:'像工程团队根据线上缺陷报告改进产品，但每次修改都要经过测试、审核和版本回滚机制。',mistake:'自我改进不是允许 Agent 随意修改自己的生产代码或权限。没有独立测试、门禁、审批和回滚的自修改可能放大错误。',related:['Harness','Evaluation','Observability','Agent Loop']},
'Eval Gate':{cat:'Agent 工程',lead:'Eval Gate 是将评测结果作为配置或版本发布条件的质量门禁。',why:'Agent 改动可能让某个任务变好，却让其他任务退化；需要回归测试判断是否值得发布。',role:'对 Prompt、Skill、工具路由或 Workflow 变更运行固定评测集，检查成功率、安全、成本与延迟等指标。',analogy:'像软件发布前必须通过 CI 测试，测试失败就不允许自动上线。',mistake:'评测集不能覆盖所有真实情况。还需要人工审查、灰度监控和快速回滚。',related:['Evaluation','Harness','Recursive Self-Improvement (RSI)']},
'MCP':{cat:'Agent 工程',lead:'Model Context Protocol（MCP）是一种连接 AI 应用与外部工具、资源和提示模板的开放协议。',why:'不同 Agent 与工具系统各自定义接口会增加重复集成成本，标准协议有助于复用连接器。',role:'MCP Server 暴露工具或资源，客户端发现并调用；实际权限、审批和执行仍由宿主应用与运行时负责。',analogy:'像统一规格的插头，让不同设备可以通过标准接口连接。',mistake:'MCP 本身不是 Agent，也不会自动保证工具调用安全；调用前仍需权限控制和用户确认。',related:['Tool Calling','Harness','Context Engineering']},
'Fine-tuning':{cat:'进阶主题',lead:'Fine-tuning 是在已有模型基础上继续训练，使参数更适合特定任务、风格或领域。',why:'通用预训练模型可能不符合某类任务的表达、格式或专业行为要求。',role:'属于模型训练与适配层；它与 RAG 不同，RAG 在推理时检索外部内容，微调则改变模型参数。',analogy:'RAG 像考试时查资料，Fine-tuning 像参加专项培训改变答题习惯。',mistake:'微调不等于把所有新知识安全地存进模型，也不保证事实更新；知识类任务通常还需要检索与评估。',related:['LLM','RAG','Embedding']},
'Multi-Head Attention':{cat:'模型基础',lead:'多头注意力会并行计算多组 Q/K/V 投影，让模型在不同表示子空间中学习多种关系。',why:'单一注意力模式可能难以同时表达多种关系。多个头可以从不同角度聚合上下文信息。',role:'每个头独立计算注意力，随后将结果拼接并投影，送入 Transformer Block 的后续结构。',analogy:'像几位读者同时阅读同一句话：有人关注指代，有人关注动作关系，有人关注主题线索。',mistake:'多头不等于多个 Agent，也不保证每个头都能被人类清晰解释。',related:['Attention','Self-Attention','Transformer']},
'Residual Connection':{cat:'模型基础',lead:'残差连接把子层输入直接加到子层输出上，为信息和梯度提供一条捷径。',why:'深层网络中，连续变换可能让训练变得困难。残差路径有助于稳定优化与信息传递。',role:'Transformer Block 常在 Attention 与 FFN 子层周围使用残差连接，并配合归一化。',analogy:'像编辑文档时保留原稿，再把修改增量叠加上去，而不是每次都完全重写。',mistake:'残差连接不是简单复制一份文本，也不是额外增加一个注意力头。',related:['Transformer','Layer Normalization','MLP / FFN']},
'Layer Normalization':{cat:'模型基础',lead:'Layer Normalization 对特征进行归一化，帮助神经网络训练更加稳定。',why:'不同层与不同样本的激活数值范围可能变化，归一化可以改善优化过程。',role:'常出现在 Transformer 子层前后。不同架构会采用 LayerNorm、RMSNorm 和不同的 Pre-Norm / Post-Norm 布局。',analogy:'像统一不同设备的测量刻度，减少数值尺度变化对后续加工的影响。',mistake:'归一化不是把语义“标准化成相同意思”，也不是所有模型都使用完全相同的归一化位置。',related:['Residual Connection','Transformer','MLP / FFN']},
'Causal Mask':{cat:'模型基础',lead:'Causal Mask 是自回归 Decoder 中用来屏蔽未来位置的掩码，保证当前位置只能利用当前位置及之前的信息。',why:'训练时模型要学习预测下一个 Token，不能偷看未来 Token，否则会造成信息泄漏。',role:'在计算 Self-Attention 分数时，把不允许访问的位置屏蔽掉，再执行 Softmax。',analogy:'像考试时只能看已经出现的题目，不能提前翻到下一页答案。',mistake:'Causal Mask 限制的是注意力可见范围，不是把未来 Token 从原始数据中永久删除。',related:['Self-Attention','Transformer','Attention']},
'RAG':{cat:'RAG 与检索',lead:'RAG（Retrieval-Augmented Generation，检索增强生成）是在生成答案前，先从外部知识源检索相关内容，再将内容交给 LLM 作为上下文。',why:'模型参数不一定包含企业私有文档、内部知识或最新信息。RAG 能让回答基于可更新、可追溯的资料。',role:'典型链路：加载 → 解析清洗 → Chunking → Embedding → 向量存储；查询时再检索 Top-K、重排与组装 Prompt。',analogy:'像开卷考试：先从资料库找到相关页码，再把资料交给答题者组织答案。',mistake:'RAG 不会自动保证正确。切分、检索、重排、上下文组装和生成都可能出错；检索到片段也不代表模型一定正确引用。',related:['Chunking','Embedding','Vector Database','Reranking']},
'Chunking':{cat:'RAG 与检索',lead:'Chunking 是把长文档切成较小、可检索的文本片段。',why:'整本手册直接做向量检索，粒度太粗，可能找不到具体段落；过小又会丢失上下文。',role:'通常位于文档解析清洗之后、Embedding 之前。可结合固定长度、段落、标题、语义边界与重叠窗口。',analogy:'像把一本书拆成带章节号的索引卡，查问题时只取最相关的卡片。',mistake:'Chunk 越小不一定越好；Chunk 越大也不一定信息越完整。要根据文档结构、查询类型和上下文窗口评估。',related:['RAG','Embedding','Metadata']},
'Vector Database':{cat:'RAG 与检索',lead:'向量数据库用于存储向量及其元数据，并支持近似最近邻等向量检索能力。',why:'对高维向量逐个暴力比较成本较高，索引结构可以帮助在大规模数据中快速召回相似向量。',role:'在 RAG 中保存 Chunk Embedding、原文或引用、文档 ID、标题、权限等元数据。',analogy:'像一个按“意思相似度”查找的图书目录，而不是只按标题关键词查找。',mistake:'向量数据库不负责理解文档内容，也不等于完整 RAG 系统。检索质量还取决于 Embedding、切分、过滤和重排。',related:['Embedding','RAG','Chunking']},
'Context Window':{cat:'模型基础',lead:'Context Window 是模型一次处理请求时可见的 Token 上下文容量上限。',why:'限制模型单次输入与可用历史长度；上下文过长也会影响成本、延迟与信息管理。',role:'Context Engineering 需要选择哪些系统指令、历史、检索片段与工具结果进入当前上下文。',analogy:'像会议桌的大小。桌面有限，需要挑出本次任务真正需要的资料。',mistake:'上下文窗口大不意味着模型会同等有效地利用所有内容，也不等于长期记忆。',related:['Context Engineering','Token','Memory']},
'Agent':{cat:'Agent 工程',lead:'Agent 是围绕目标运行的系统：LLM 负责理解与决策，系统通过工具、状态和循环执行多步任务。',why:'单次生成不擅长完成需要查询外部信息、使用工具、观察结果并连续调整的任务。',role:'Agent 通常包含模型、工具、上下文、执行循环和停止条件；成熟系统还需要 Harness 管理安全、状态与评测。',analogy:'LLM 像会思考的顾问，Agent 是给顾问配上工具、工作记忆、权限规则和任务流程的完整工作系统。',mistake:'Agent 不等于“Prompt 很长”，也不一定是多 Agent。单 Agent + 工具 + Loop 就可以构成 Agent 系统。',related:['Agent Loop','Tool Calling','Harness','Memory']},
'Agent Loop':{cat:'Agent 工程',lead:'Agent Loop 是让 Agent 反复执行“推理 / 决策 → 行动 → 观察”的控制循环。',why:'多步任务无法在一次模型调用中完成，需要根据工具返回结果决定下一步。',role:'常见循环：接收任务 → LLM 决定回答或调用工具 → 执行工具 → 把结果回填上下文 → 再调用 LLM，直到完成或停止。',analogy:'像修理师：先判断可能原因，使用检测工具，查看结果，再决定下一步检查什么。',mistake:'不是无限循环。需要最大步数、超时、预算、错误处理和明确停止条件。',related:['Agent','Tool Calling','Harness']},
'Tool Calling':{cat:'Agent 工程',lead:'Tool Calling 是模型按照工具 Schema 生成结构化调用请求，由外部运行时执行工具，并把结果返回给模型。',why:'LLM 本身不能直接访问任意系统或执行程序。工具接口把模型决策与真实动作连接起来。',role:'通常由 LLM 发出工具名称与参数，Harness 校验权限和参数，再执行工具并返回结果。',analogy:'像助理把“查一下订单”写成一张标准工单，系统核对权限后，由订单系统执行查询。',mistake:'模型生成工具调用意图，不等于工具已经成功执行。运行时还要处理参数校验、权限、失败和副作用。',related:['Agent Loop','Harness','MCP']},
'Prompt Engineering':{cat:'Agent 工程',lead:'Prompt Engineering 通过设计指令、角色、约束、示例和输出格式，提高单次模型调用的可控性。',why:'LLM 是通用模型，任务表达不清时很容易输出偏离目标的内容。',role:'位于用户请求与 LLM 调用之间，是 Context、Loop 与 Harness 之上的基础输入设计能力。',analogy:'像给新同事写一份清晰的任务说明书。',mistake:'Prompt 优化无法替代数据检索、工具执行、状态管理和运行治理。',related:['Context Engineering','Agent','LLM']},
'Context Engineering':{cat:'Agent 工程',lead:'Context Engineering 是系统化管理模型每次调用时看到的信息，包括指令、对话历史、检索资料、工具结果和状态摘要。',why:'模型只会基于当前上下文进行推断；缺少必要信息会答错，信息太多又会挤占窗口并增加干扰。',role:'在模型每次调用前，动态选择、排序、压缩和组织上下文。',analogy:'Prompt 是任务要求，Context 是这次工作桌上摆好的全部资料。',mistake:'Context 不只是 Prompt，也不等于无限追加聊天记录。需要做选择、更新、压缩和隔离。',related:['Prompt Engineering','Memory','RAG','Context Window']},
'Loop Engineering':{cat:'Agent 工程',lead:'Loop Engineering 关注模型调用与工具执行如何形成可控闭环。',why:'一次 LLM 生成只能给出当前一步建议；Loop 让系统根据行动结果不断调整下一步。',role:'位于模型与工具之间，负责继续、停止、回填观察结果以及迭代执行。',analogy:'从“问一次专家”变成“专家检查、动手、复查，再决定下一步”。',mistake:'有 Loop 不代表系统可靠。没有权限、超时、重试、预算、状态恢复与评测，仍可能失控。',related:['Agent Loop','Harness','Tool Calling']},
'Harness':{cat:'Agent 工程',lead:'Harness 是包裹模型与 Agent Loop 的运行时工程层，负责让 Agent 在真实环境中安全、稳定、可观测地运行。',why:'模型会超时、幻觉、生成错误工具参数或遇到工具故障。工程系统必须控制权限、副作用、状态、预算和质量。',role:'通常涵盖 Gateway、上下文组装、工具注册与执行、权限策略、重试与超时、持久状态、审计追踪、评测和发布门禁。',analogy:'如果 LLM 是发动机、Loop 是驾驶动作循环，Harness 就是整辆车的底盘、安全带、仪表盘、刹车系统和维护体系。',mistake:'Harness 不是单个框架或 Prompt 模板。它是围绕 Agent 执行生命周期的一组可组合工程能力。',related:['Agent Loop','Memory','Evaluation','Observability']},
'Memory':{cat:'Agent 工程',lead:'Agent Memory 是系统把有用信息跨步骤或跨会话保留、检索和更新的机制。',why:'上下文窗口有限，Agent 也不应每次都从零开始。记忆可以保存用户偏好、历史事件、任务状态或可复用技能。',role:'可分工作记忆、会话记忆、长期语义记忆、事件记忆和程序性记忆；需要检索门控、更新和过期治理。',analogy:'工作台上的便签、项目档案和操作手册，是不同层次的记忆。',mistake:'把所有对话永久塞进 Prompt 并不是好的记忆系统。还要考虑准确性、隐私、冲突与更新。',related:['Context Engineering','Harness','RAG']},
'Evaluation':{cat:'Agent 工程',lead:'Evaluation 是用可重复的测试样例与评价标准，检查模型或 Agent 是否完成任务、是否可靠。',why:'只看一两个演示无法判断系统在不同输入、边界条件和失败场景下的质量。',role:'覆盖离线测试集、工具行为测试、端到端任务成功率、人工审核、模型评审和上线门禁。',analogy:'像驾驶考试：不是看车辆能否启动，而是看它在不同路况和异常条件下是否安全通过。',mistake:'单一评分或 LLM-as-judge 不等于绝对真值；需要明确标准、人工校验和可复现数据。',related:['Harness','Observability','Agent']},
'Observability':{cat:'Agent 工程',lead:'Observability 是让系统内部发生的事情能够被记录、关联和分析。',why:'Agent 可能调用多次模型、多个工具并产生中间状态，没有追踪就很难定位失败原因。',role:'记录 Trace、Span、模型输入输出、工具参数与结果、耗时、Token、成本、错误和审批记录。',analogy:'像飞机黑匣子与仪表盘：任务失败后能够还原当时发生了什么。',mistake:'只记录最终答案或原始日志不一定足够；还要关联每一步执行、版本和业务上下文。',related:['Harness','Evaluation','Agent Loop']},
'Multimodal':{cat:'进阶主题',lead:'多模态模型能够处理文本以外的一种或多种模态，如图像、音频、视频或空间信息。',why:'真实世界的信息并不只有文本，模型需要融合不同形式的输入与输出。',role:'可以扩展 LLM 的输入编码器、输出头或统一表示空间，应用于视觉问答、语音对话、视频理解等。',analogy:'从只会读文字的助手，变成还能看图、听声音和理解视频的助手。',mistake:'多模态不意味着所有模态都被完全统一处理；不同模型在分辨率、时长、实时性和能力上差异很大。',related:['LLM','Transformer','Reasoning']},
'Reasoning':{cat:'进阶主题',lead:'Reasoning 指模型在复杂任务中进行多步推断、分解、规划或验证的能力与过程。',why:'复杂问题通常需要组合多个条件或中间结果，直接生成最终答案容易遗漏关键步骤。',role:'可体现在模型训练、推理时计算、任务分解、工具使用、计划执行与结果检查中。',analogy:'不是只报出答案，而是先列出需要完成的步骤，逐项处理，再检查结果是否满足目标。',mistake:'看起来很长的推理文本不保证正确；模型可能产生看似合理但错误的中间结论。',related:['Agent','Agent Loop','Evaluation']},
'LLM':{cat:'模型基础',lead:'Large Language Model（大语言模型）通过大规模数据训练，学习语言模式，并根据上下文预测或生成 Token。',why:'在统一模型中学习广泛的语言与知识模式，再通过指令微调、工具调用等方式适配不同任务。',role:'在 AI 系统中通常扮演推理与生成核心，但外部知识、工具访问和运行时可靠性需要系统层配合。',analogy:'像一个读过大量材料、擅长组织语言的通用大脑，但它并不自动拥有最新资料或现实世界的操作权限。',mistake:'LLM 不是数据库，不保证事实准确，也不会因为语言流畅就拥有现实世界执行能力。',related:['Transformer','Token','Embedding','Agent']},
'AI System':{cat:'进阶主题',lead:'AI System 是由模型、数据、检索、工具、工作流、运行时与评测共同构成的完整应用。',why:'单独的模型调用无法覆盖真实应用中的数据接入、权限、失败恢复、质量保障和用户体验。',role:'将模型能力封装为用户可使用、可维护、可监控的产品和服务。',analogy:'模型是一台发动机，AI 系统还需要燃料、变速箱、方向盘、传感器、仪表和维护体系。',mistake:'用模型 API 成功返回一段文本，不代表已经构建出可上线的 AI 产品。',related:['LLM','RAG','Harness','Evaluation']},
'How to use':{cat:'快速上手',lead:'建议按学习总览的顺序操作：先拆 Prompt，再进入 Transformer，随后搭建 RAG，最后比较 Agent 的工程演进。',why:'每个实验都使用本地模拟数据，让你理解真实系统中的步骤和边界，不需要 API Key。',role:'点击导航进入模块；点击带颜色的概念链接或问号卡片，打开概念解释；在实验中调整输入与参数，观察流程变化。',analogy:'把网站当成一间可操作的实验室，而不是一份被动阅读的课件。',mistake:'动画中的数值、注意力热力图和教学 Embedding 是示意数据，不是某个线上大模型的真实内部激活值。',related:['Tokenization','Transformer','RAG','Harness']},
'KV Cache':{cat:'推理工程',lead:'KV Cache 缓存自回归生成过程中历史 Token 的 Key 和 Value。',why:'如果每生成一个 Token 都重新计算整个历史上下文的 K/V，会产生大量重复计算。缓存后，新一步只需计算新 Token 的 K/V，并读取历史缓存。',role:'位于 Transformer Attention 的推理执行路径中；Prefill 阶段建立缓存，Decode 阶段持续追加。',analogy:'像阅读一本书时做索引卡片。读到下一页时，不必重新整理前面所有页，只需使用已整理的卡片并补充新页。',mistake:'KV Cache 减少重复 K/V 投影计算，但仍需让新 Token 对历史 Key 做注意力计算；缓存会随上下文长度和并发增长，占用显存。',related:['Prefill / Decode','Continuous Batching','Quantization']},
'Quantization':{cat:'推理工程',lead:'Quantization 通过较低位宽表示模型权重或激活值，减少存储、内存带宽和部分计算开销。',why:'大模型权重体积很大，降低每个参数的表示位数可以减少显存需求，让模型更容易部署。',role:'可应用于模型权重、激活值或 KV Cache；FP16、INT8、INT4 是常见精度表示。',analogy:'像把高精度测量结果按较粗刻度记录，文件更小，但会引入一定近似误差。',mistake:'INT4 不一定在所有 GPU 和推理框架上都比 FP16 快；实际效果取决于量化算法、硬件内核和模型结构。',related:['KV Cache','LLM','Continuous Batching']},
'Prefill / Decode':{cat:'推理工程',lead:'Prefill 和 Decode 是自回归 LLM 推理中的两个主要阶段。',why:'输入 Prompt 通常一次性并行处理，而输出需要逐 Token 生成，两者的计算形态和瓶颈不同。',role:'Prefill 处理整个输入并建立 KV Cache；Decode 每次生成一个或一小组 Token，持续读取缓存并追加新状态。',analogy:'Prefill 像先把整份资料读完并做索引；Decode 像之后每次提出一个问题，再利用已有索引继续回答。',mistake:'Prefill 快不代表 Decode 也快。TTFT、TPOT、吞吐和显存压力应分别衡量。',related:['KV Cache','Continuous Batching','Quantization']},
'Continuous Batching':{cat:'推理工程',lead:'Continuous Batching 允许请求在不同时间进入和离开批次，而不必等待整个静态批次全部结束。',why:'不同请求的输入和输出长度不一样，静态批处理容易让已完成请求占据批次槽位，降低 GPU 利用率。',role:'推理服务调度器根据正在运行的序列和新请求动态调整批次，配合 KV Cache 管理资源。',analogy:'像餐厅持续把新到的客人安排进刚空出来的座位，而不是等整桌客人全部吃完才接待下一桌。',mistake:'并发越高不保证吞吐越好；KV Cache、显存容量、排队延迟和调度开销都会限制性能。',related:['KV Cache','Prefill / Decode','Quantization']},
'Embedding Matrix':{cat:'模型基础',lead:'Embedding Matrix 是一个可学习的二维参数矩阵。每一行对应词表中的一个 Token ID，每一列对应向量的一个维度。',why:'它把离散 Token ID 映射为连续数值表示，让后续神经网络可以执行矩阵运算。',role:'Tokenizer 产生 Token ID 后，模型用 ID 作为行索引查表，得到对应 Token Embedding。若词表大小为 V、隐藏维度为 d，矩阵形状通常为 V × d。',analogy:'像一本有 V 行的坐标字典：Token ID 是行号，取出的一整行就是这个 Token 的向量。',mistake:'Token ID 的大小不是语义强弱；矩阵某一行才是被训练出来的向量参数。真实模型的矩阵通常远大于本实验的 8 维示意数据。',related:['Token ID','Embedding','Tokenization']},
'Pooling':{cat:'RAG 与检索',lead:'Pooling 是把一组 Token 级向量聚合成固定长度表示的操作。常见方法包括 Mean Pooling、CLS Pooling 和 Max Pooling。',why:'文本长度不同，编码器输出的 Token 数量也不同；检索通常需要可比较的固定长度向量。',role:'在 Sentence Embedding 流程中，通常位于 Transformer Encoder 之后、向量归一化之前。具体池化策略取决于模型训练方式。',analogy:'像把一段话中每个词的特征汇总成一张整段文字的摘要卡片。',mistake:'Pooling 不是把 Token ID 做平均；它聚合的是编码器输出的向量。Mean Pooling 也不是所有 Embedding 模型的默认方案。',related:['Sentence Embedding','Embedding','L2 Normalization']},
'Sentence Embedding':{cat:'RAG 与检索',lead:'Sentence Embedding 是把句子、段落或文档片段编码为一个稠密向量，供语义搜索、聚类或相似度比较使用。',why:'检索系统需要把不同长度的文本转为统一维度的数值表示，才能使用余弦相似度或点积等方式比较。',role:'典型文本编码流程包含 Tokenizer、Embedding 层、Transformer Encoder、Pooling，部分模型还会进行投影与归一化。',analogy:'像给整段话生成一张可用于找相似资料的坐标卡片。',mistake:'Sentence Embedding 不等于词向量，也不等于 LLM 输入层中每个 Token 的初始 Embedding；它通常是模型对整段文本的聚合表示。',related:['Embedding','Pooling','RAG','Vector Database']},
'L2 Normalization':{cat:'RAG 与检索',lead:'L2 Normalization 将向量除以它的欧几里得长度，使归一化后的向量长度为 1。',why:'归一化可消除向量模长差异，使点积与余弦相似度在数学上等价，便于某些检索索引使用。',role:'常位于 Sentence Embedding 输出之后；是否归一化要与 Embedding 模型和向量索引的相似度配置保持一致。',analogy:'像把不同长度的箭头缩放到统一长度，只保留它们的方向用于比较。',mistake:'L2 Normalization 不会让语义变得更准确，也不能替代训练好的 Embedding 模型。',related:['Sentence Embedding','Pooling','Vector Database']},
'Positional Encoding':{cat:'模型基础',lead:'Positional Encoding / Position Embedding 为序列提供位置信息，让模型区分 Token 的先后顺序。',why:'Self-Attention 本身不天然包含序列顺序，模型需要通过位置机制识别“谁在前、谁在后”。',role:'可以使用正弦位置编码、可学习绝对位置 Embedding、RoPE 等方式。不同架构的注入位置和计算方式不同。',analogy:'像给每个 Token 贴上座位号，让模型知道它在句子中的位置。',mistake:'不是所有模型都把一个位置向量简单加到 Token Embedding 上；RoPE 是在注意力 Q/K 上施加旋转位置变换。',related:['Embedding','Transformer','Self-Attention']},
'Encoder':{cat:'模型基础',lead:'Transformer Encoder 通过多层双向 Self-Attention 与前馈网络处理输入序列，生成结合上下文的 Token 表示。',why:'初始 Token Embedding 只提供词表查表向量；Encoder 让每个位置的表示结合句子其他位置的信息。',role:'BERT 和许多 Sentence Transformer 使用 Encoder 类架构完成上下文编码，再通过 Pooling 得到句向量。',analogy:'每个词先拿到自己的基础卡片，再通过阅读整段上下文不断补充信息。',mistake:'Encoder 输出通常仍是逐 Token 的向量矩阵；如果需要一个句向量，还要根据模型设计执行 Pooling 或选取特殊位置。',related:['Transformer','Self-Attention','Pooling','Sentence Embedding']},

'Prompt':{cat:'模型基础',lead:'Prompt 是交给模型处理的输入内容，可以包含指令、问题、上下文和输出要求。',why:'模型需要根据输入确定当前要完成的任务。',role:'位于模型调用入口，可与 Context、工具说明和历史消息一起组成输入。',analogy:'像给协作者的一张任务单。',mistake:'Prompt 本身不会自动赋予模型工具或外部数据访问能力。',related:['Prompt Engineering','Context Window','LLM']},
'Vocabulary':{cat:'模型基础',lead:'Vocabulary 是 Tokenizer 可映射的 Token 集合，每个条目对应一个整数 ID。',why:'它定义了文本切分后可用的离散符号范围。',role:'Tokenizer 将文本映射到 Vocabulary 中的 Token ID。',analogy:'像一本带编号的词典。',mistake:'ID 的大小通常不代表词语的语义或重要程度。',related:['Tokenization','Token ID','Embedding Matrix']},
'Vector':{cat:'模型基础',lead:'Vector 是按固定顺序排列的一组数值，可作为模型表示特征的载体。',why:'向量可以参与点积、距离和矩阵运算。',role:'Embedding、Hidden State 和 Sentence Embedding 都可能以向量或向量矩阵形式表示。',analogy:'像高维空间中的坐标。',mistake:'向量维度不是可直接解释的标签清单。',related:['Embedding','Sentence Embedding','Cosine Similarity']},
'Cosine Similarity':{cat:'RAG 与检索',lead:'Cosine Similarity 通过两个向量夹角的余弦值衡量方向相似程度。',why:'它常用于比较文本 Embedding 的语义接近程度。',role:'常用于 Query Vector 与文档 Chunk Vector 的相似度排序。',analogy:'比较两个箭头方向有多接近，而不只比较长度。',mistake:'相似度不是答案正确概率；不同模型的分数不一定可直接比较。',related:['Embedding','Sentence Embedding','Vector Database']},
'Observation':{cat:'Agent 工程',lead:'Observation 是工具或环境执行后返回给 Agent 的结果。',why:'Agent 需要读取执行反馈，才能决定下一步行动。',role:'通常出现在 Tool Call 之后，再进入下一轮推理或停止判断。',analogy:'像办事后拿到的回执。',mistake:'发出 Tool Call 不代表工具已经执行成功；要检查实际 Observation。',related:['Agent Loop','Tool Calling','Harness']},
'Tool Runtime':{cat:'Agent 工程',lead:'Tool Runtime 是接收工具请求、校验参数并执行工具的运行环境。',why:'模型只提出动作请求，实际执行需要受控的软件环境。',role:'位于 Agent 决策与外部工具之间，通常受权限、超时和预算约束。',analogy:'像负责接单、检查和执行的操作台。',mistake:'不能把模型生成的工具请求当作已经发生的外部动作。',related:['Tool Calling','Harness','Observation']},
'Pretraining':{cat:'模型基础',lead:'Pretraining 是模型在大规模数据上进行的预训练阶段。',why:'先学习通用语言、模式或其他数据结构，再适配具体任务。',role:'通常位于指令微调、偏好优化和应用部署之前。',analogy:'像先打基础，再参加专项训练。',mistake:'预训练不等于模型已经能可靠遵循所有用户指令。',related:['LLM','Fine-tuning','SFT']},
'SFT':{cat:'模型基础',lead:'Supervised Fine-Tuning 是使用示例输入与目标输出对模型进行监督微调。',why:'让模型更好地遵循指令和输出格式。',role:'常用于预训练之后的模型对齐流程。',analogy:'像通过范例练习指定任务。',mistake:'SFT 依赖示例质量，不能覆盖所有真实场景。',related:['Pretraining','Fine-tuning','RLHF']},
'RLHF':{cat:'模型基础',lead:'RLHF 是利用人类偏好反馈训练奖励模型或优化模型行为的一类方法。',why:'帮助模型输出更符合人类偏好的回答。',role:'常用于指令跟随与偏好对齐阶段。',analogy:'像收集评审意见，再根据反馈调整训练方向。',mistake:'偏好对齐不保证事实准确，也可能引入奖励偏差。',related:['SFT','DPO','Evaluation']},
'DPO':{cat:'模型基础',lead:'Direct Preference Optimization 使用偏好数据直接优化模型，使其更倾向于被选中的回答。',why:'提供一种不必显式训练独立奖励模型的偏好优化路径。',role:'常见于模型对齐和后训练阶段。',analogy:'像根据成对选择记录，调整系统更偏好的回答方式。',mistake:'DPO 仍依赖偏好数据质量和训练设置。',related:['RLHF','SFT','Fine-tuning']},
'LoRA':{cat:'模型基础',lead:'LoRA 是一种参数高效微调方法，通过训练低秩适配矩阵减少需要更新的参数量。',why:'降低微调时的显存、存储和训练成本。',role:'常用于大模型的任务适配。',analogy:'像给原有系统加一个轻量插件，而不是重做整个系统。',mistake:'LoRA 不是把模型压缩成低秩权重的通用量化方法。',related:['Fine-tuning','Quantization','LLM']},
'MoE':{cat:'模型基础',lead:'Mixture of Experts 通过路由机制为不同输入选择部分专家网络参与计算。',why:'在扩大参数容量的同时，控制每个 Token 实际激活的计算量。',role:'作为模型架构中的专家层或专家模块。',analogy:'像根据问题类型分配给不同专长的小组。',mistake:'总参数量不等于每个 Token 都会激活的参数量。',related:['Transformer','LLM','Quantization']},
'Metadata':{cat:'RAG 与检索',lead:'Metadata 是附加在文档或 Chunk 上的结构化描述信息，例如来源、章节、时间和权限标签。',why:'支持过滤、追溯、分组和检索结果解释。',role:'通常随 Chunk 一起保存，并在检索时参与过滤或结果展示。',analogy:'像图书卡片上的作者、分类、出版时间和索书号。',mistake:'Metadata 不等于正文内容，也不能替代合理的 Chunk 切分。',related:['RAG','Chunking','Vector Database']},
'Hybrid Search':{cat:'RAG 与检索',lead:'Hybrid Search 将向量语义检索与关键词检索等多种检索信号结合。',why:'语义相近和关键词精确匹配各有优势，组合可提升不同类型查询的检索效果。',role:'用于 RAG 的候选召回阶段，之后可继续进行 Reranking。',analogy:'既按主题找书，也按标题关键词查目录。',mistake:'混合检索需要合理融合分数或排名，不是简单把两组结果重复拼接。',related:['RAG','Dense Retrieval','BM25','Reranking']},
'BM25':{cat:'RAG 与检索',lead:'BM25 是常见的关键词检索排序算法，根据词项匹配、词频和文档长度等因素计算相关性分数。',why:'对精确关键词、产品编号和专有名词等查询很有用。',role:'常与 Dense Retrieval 组合用于 Hybrid Search。',analogy:'像在图书馆目录中按关键词和出现频率查找资料。',mistake:'BM25 不理解深层语义，也不会自动把同义表达当作相同词项。',related:['Hybrid Search','RAG','Reranking']},
'Dense Retrieval':{cat:'RAG 与检索',lead:'Dense Retrieval 将查询和文档编码成稠密向量，再依据向量相似度召回候选内容。',why:'可以检索没有完全相同关键词、但语义接近的内容。',role:'通常是 RAG 的第一阶段候选召回方式。',analogy:'按内容意思找资料，而不是只搜字面词语。',mistake:'检索质量依赖 Embedding 模型、语料和索引配置。',related:['Embedding','Vector Database','Hybrid Search']},
'Chunk Overlap':{cat:'RAG 与检索',lead:'Chunk Overlap 是相邻文本块之间重复保留的一段内容。',why:'减少切块边界处上下文被截断的影响。',role:'是 Chunking 的可调参数之一。',analogy:'像两张相邻便签留一小段重叠，方便还原前后关系。',mistake:'重叠过大会增加重复内容、存储和检索成本。',related:['Chunking','RAG','Metadata']}

};
const conceptHistory={
'Tokenization':'早期系统多使用规则或词级切分；随着词表规模与开放词汇需求增加，BPE、WordPiece、Unigram 等子词算法成为主流方案。现代模型通常使用与模型训练绑定的 tokenizer，不同模型的切分方式并不通用。',
'Token':'从以词为单位的输入，逐步发展到子词与多语言 Token 体系；在多模态模型中，模型序列中还可能包含图像、音频等非普通文本 Token。',
'Embedding':'从 One-hot 等稀疏表示，发展到 Word2Vec / GloVe 一类分布式词向量，再到 Transformer 中随上下文变化的表示；语义检索又推动了专用文本 Embedding 模型的发展。',
'Transformer':'序列模型中的 Attention 思想逐渐成熟；2017 年 Transformer 将 Self-Attention 作为核心结构提出。此后出现 Encoder、Decoder、Encoder-Decoder 等架构，并成为现代许多 LLM 的基础。',
'Attention':'Attention 最初用于序列到序列模型中的对齐与信息选择；Transformer 将 Self-Attention 扩展为核心序列建模机制，之后出现多头注意力和面向长序列的高效注意力变体。',
'Self-Attention':'从早期模型中跨序列对齐信息，到 2017 年 Transformer 在同一序列内部建立注意力关系；Decoder-only 模型进一步结合因果掩码实现自回归生成。',
'Always-on Agent':'从用户请求触发的单次 Run，逐步扩展到事件触发、定时唤醒、审批恢复和持久化任务队列。工程重点从“单次执行”扩展到“长期运行的事件生命周期”。',
'Recursive Self-Improvement (RSI)':'从人工编写 Prompt 与 Workflow，发展到利用 Trace 和 Eval 自动发现问题、生成候选改进，再通过沙箱测试与发布门禁形成受控优化闭环。',
'Eval Gate':'从离线基准分数逐步扩展到部署前回归测试、工具行为验证与线上质量门禁；评测结果开始参与模型和 Agent 配置的发布决策。',
'Multi-Head Attention':'Transformer 提出多头注意力，使多组注意力投影并行工作；后续研究继续优化注意力头数量、KV 缓存与长序列计算效率。',
'Query':'Q/K/V 来自注意力机制的线性投影设计。随着 Transformer 普及，Query 成为描述“当前位置如何向其他位置索取信息”的关键计算概念。',
'Key':'Key 与 Query 一起构成注意力匹配机制。现代架构中还出现 Multi-Query Attention、Grouped-Query Attention 等 KV 头共享设计以降低推理开销。',
'Value':'Value 是注意力加权聚合的信息载体，与 Query 和 Key 一起构成 Attention 的基本计算。其概念自早期注意力机制延续至 Transformer。',
'MLP / FFN':'前馈网络长期用于神经网络的特征变换。Transformer 将 FFN 与 Attention 交替堆叠，后来又发展出门控变体和 MoE（专家混合）等结构。',
'Residual Connection':'残差学习在深层神经网络中被广泛采用；Transformer 将残差路径与注意力、前馈子层组合，帮助构建更深的网络。',
'Layer Normalization':'LayerNorm 在深度序列模型中广泛使用；Transformer 家族逐渐形成 Post-Norm、Pre-Norm 等不同布局，部分现代模型采用 RMSNorm 等变体。',
'Causal Mask':'自回归语言建模要求预测当前位置时不能看到未来 Token，因此 Decoder 使用因果掩码限制注意力可见范围。',
'RAG':'知识密集型任务长期结合检索与文本生成。2020 年的 RAG 研究系统化结合检索器与生成模型；之后工程实践扩展到混合检索、重排、元数据过滤和多模态 RAG。',
'Chunking':'早期实践常使用固定长度窗口切分；随着复杂文档和检索质量要求提升，逐渐发展出段落 / 标题结构切分、重叠窗口、语义切分与层级检索。',
'Vector Database':'向量近邻搜索与 ANN 索引先在信息检索和推荐等场景发展；Embedding 应用普及后，向量存储、元数据过滤与混合搜索成为 RAG 基础设施的重要组成。',
'Agent':'智能体研究早于大语言模型。随着 LLM 的指令跟随与工具调用能力增强，工程实践逐步形成以模型为决策核心、工具为行动接口、Loop 为执行闭环的 LLM Agent 模式。',
'Agent Loop':'经典智能体一直包含感知、规划与行动循环；LLM 工具使用兴起后，Reason / Act / Observe 模式成为常见实现，并逐步加入停止条件、错误处理和状态管理。',
'Tool Calling':'从传统 API 编排与函数调用接口，发展到模型输出结构化工具意图；随后出现标准化工具 Schema、MCP 等连接方式，系统运行时负责校验、授权和执行。',
'Prompt Engineering':'从指令模板、角色设定和 Few-shot 示例，发展到结构化提示、约束输出与提示评估；随着 Agent 复杂度提高，单纯优化 Prompt 逐渐扩展为 Context Engineering。',
'Context Engineering':'从静态 Prompt 逐步扩展到动态上下文组装：将系统指令、历史摘要、检索资料、工具结果和任务状态按需组织，并加入压缩、筛选和上下文预算管理。',
'Harness':'早期 Agent 工程重点在 Prompt 与工具编排；多步执行规模化后，权限、状态恢复、超时重试、可观测、评测门禁、审批与记忆治理逐渐成为运行时 Harness 的重要组成。',
'Memory':'从对话历史回填与外部检索，逐步发展出工作记忆、语义记忆、事件记忆和程序性记忆；现代 Agent 系统还需要记忆筛选、合并、更新与遗忘策略。',
'Evaluation':'从通用语言模型基准测试，逐步扩展到真实任务集、工具调用轨迹和端到端 Agent 成功率；LLM-as-judge 被用于辅助评估，但仍需人工校验与可复现标准。',
'Observability':'传统软件可观测性以日志、指标和链路追踪为基础；LLM 应用进一步需要记录模型版本、Prompt、Token、工具调用、中间状态与质量评测。',
'Multimodal':'视觉、语音与文本模型长期分别发展；视觉语言预训练、语音识别和生成模型逐渐融合，推动能够理解图像、音频、视频并实时交互的多模态模型。',
'Reasoning':'从符号推理与规划研究，到神经语言模型的多步推断提示，再到推理时计算、过程监督和工具辅助验证，复杂任务中的推理能力持续成为研究重点。',
'LLM':'从统计语言模型、神经语言模型到 Transformer 预训练模型；大规模预训练、指令微调与偏好优化推动模型从文本续写走向通用指令跟随。',
'AI System':'随着基础模型 API 普及，应用架构从简单模型调用扩展到检索、工具编排、Agent Runtime、评测、追踪、安全与数据闭环，形成完整 AI 系统工程。',
'KV Cache':'随着自回归大模型服务成为主流，KV Cache 成为减少 Decode 重复计算的关键技术。随后出现 MQA、GQA、PagedAttention、KV Cache 量化和缓存管理优化，以缓解长上下文与高并发下的显存压力。',
'Quantization':'从模型压缩和低精度数值计算发展而来。随着大模型部署成本上升，GPTQ、AWQ、SmoothQuant、bitsandbytes 等方法推动 INT8、INT4 等低比特推理实践。',
'Prefill / Decode':'在线自回归推理实践逐渐把输入处理和逐 Token 生成区分为 Prefill 与 Decode 两阶段；两者的计算强度和瓶颈差异推动了连续批处理、分离式 Prefill/Decode 等系统优化。',
'Continuous Batching':'早期批处理通常等待固定批次完成；随着长短请求混合、输出长度不确定的 LLM 服务普及，动态加入与移除序列的 Continuous Batching 成为提升 GPU 利用率的重要策略。',
'Embedding Matrix':'Embedding Matrix 是 Token ID 到 Token Embedding 的查表参数矩阵。训练过程中每一行向量会随着目标函数的梯度更新；推理时按 ID 取出对应行。',
'Pooling':'随着句向量检索需求发展，文本编码器通常需要将变长 Token 矩阵聚合为固定维度表示。Mean Pooling、CLS Pooling 等策略对应不同模型训练方式。',
'Sentence Embedding':'分布式词向量之后，句子级语义表示与双塔检索模型推动了 Sentence Embedding 的广泛应用。现代检索模型通常使用 Transformer Encoder 或其他编码架构，将整段文本映射为稠密向量。',
'L2 Normalization':'归一化是向量检索与度量学习中的常见数学处理。它将向量长度统一为 1，使向量点积等于余弦相似度，便于采用内积索引的检索系统。',
'Positional Encoding':'早期 Transformer 使用固定正弦位置编码；后续模型也采用可学习绝对位置向量、相对位置偏置和 RoPE 等机制，以适配不同的序列建模需求。',
'Encoder':'Transformer Encoder 在 2017 年提出的原始架构中作为编码端存在；BERT 将双向 Encoder 用于预训练，Sentence Transformer 等模型进一步利用 Encoder 输出构造句向量。',

'Prompt':'提示词设计从早期指令模板和 Few-shot 示例逐步扩展到结构化输出、约束生成与自动评估；随后在 Agent 系统中演化为更广泛的上下文工程。',
'Vocabulary':'词表从整词与字符级表示逐步发展到 BPE、WordPiece、Unigram 等子词 Token 方案，以平衡词表规模、未知词处理与多语言覆盖。',
'Vector':'向量表示从稀疏 One-hot 发展到分布式稠密表示，再进入 Transformer 的上下文表示与现代语义检索系统。',
'Cosine Similarity':'余弦相似度源自向量空间中的角度度量，后来广泛用于信息检索、推荐和 Sentence Embedding 的语义相似度比较。',
'Observation':'Observation 概念随智能体感知—行动循环发展；在 LLM Agent 工程中，它常指工具或环境返回的结构化执行反馈。',
'Tool Runtime':'随着模型工具调用从简单函数映射扩展到多工具、多权限和长任务执行，独立的 Tool Runtime 逐渐承担校验、授权、执行和记录职责。',
'Pretraining':'预训练从统计语言模型和神经网络语言建模逐步发展到 Transformer 大规模自监督训练，成为现代基础模型能力的重要来源。',
'SFT':'监督微调随着指令数据集发展成为后训练的重要步骤，用示例输入与目标回答教模型遵循任务说明和输出约束。',
'RLHF':'基于人类反馈的强化学习从偏好建模与奖励优化发展为常见的模型对齐路线，随后与 DPO 等替代方案并行发展。',
'DPO':'DPO 在偏好学习研究中提出直接利用偏好对优化策略模型，减少显式奖励模型与强化学习管线的复杂度。',
'LoRA':'LoRA 随大模型微调成本上升而广泛应用，通过低秩可训练适配器减少需要更新的参数规模。',
'MoE':'专家混合架构早于现代 LLM；稀疏门控与大规模专家网络结合后，成为提升参数容量与控制激活计算量的一条模型设计路线。',
'Metadata':'元数据管理长期用于文档管理和信息检索；RAG 工程将来源、章节、权限和时间等元数据与 Chunk、向量索引结合。',
'Hybrid Search':'混合检索将传统关键词搜索与向量语义搜索结合，随着 RAG 落地成为应对专有名词与语义改写查询的常见方法。',
'BM25':'BM25 从概率信息检索模型发展而来，长期作为关键词检索的经典排序算法，并在现代 RAG 中常与向量召回结合。',
'Dense Retrieval':'稠密检索随着神经文本表示与双塔模型发展而成熟，Embedding 模型普及后成为向量搜索和 RAG 的重要召回方式。',
'Chunk Overlap':'重叠切块是早期滑动窗口切分在 RAG 中的延伸，用于缓解固定边界截断语义的问题；后续又出现结构化和语义切分策略。',

};
const conceptAliases={
 'vector db':'Vector Database','vector store':'Vector Database','self attention':'Self-Attention','multihead attention':'Multi-Head Attention',
 'ffn':'MLP / FFN','layernorm':'Layer Normalization','top-k':'Top-K Sampling','rope':'Positional Encoding',
 'tool call':'Tool Calling','tool runtime':'Tool Runtime','observation':'Observation','token id':'Token ID',
 '提示词':'Prompt','提示词工程':'Prompt Engineering','上下文工程':'Context Engineering','循环工程':'Loop Engineering',
 '词元':'Token','分词':'Tokenization','词表':'Vocabulary','词向量':'Embedding','向量':'Vector','向量空间':'Vector',
 '自注意力机制':'Self-Attention','注意力机制':'Attention','注意力权重':'Attention','查询向量':'Query','键向量':'Key','值向量':'Value',
 '位置编码':'Positional Encoding','位置机制':'Positional Encoding','层归一化':'Layer Normalization','l2 归一化':'L2 Normalization',
 '句向量':'Sentence Embedding','向量数据库':'Vector Database','向量存储':'Vector Database','相似度':'Cosine Similarity',
 '余弦相似度':'Cosine Similarity','切块':'Chunking','分块':'Chunking','重排序':'Reranking','重排':'Reranking',
 '元数据':'Metadata','混合检索':'Hybrid Search','稠密检索':'Dense Retrieval','关键词检索':'BM25',
 '工具调用':'Tool Calling','工具运行时':'Tool Runtime','观察结果':'Observation','预填充':'Prefill / Decode','解码':'Prefill / Decode',
 '键值缓存':'KV Cache','量化':'Quantization','预训练':'Pretraining','监督微调':'SFT','强化学习':'RLHF','偏好优化':'DPO',
 '低秩适配':'LoRA','混合专家':'MoE','递归自我改进':'Recursive Self-Improvement (RSI)','受控自我改进':'Recursive Self-Improvement (RSI)',
 '评测门禁':'Eval Gate','可观测性':'Observability','记忆':'Memory'
};
function getConcept(name){
 const exact=concepts[name]||concepts[String(name).replace(/\s+/g,' ')];
 if(exact && typeof exact==='object')return exact;
 return {cat:'概念索引',lead:`${name} 是 AI 技术体系中的一个概念。`,why:'在具体实验流程中查看它解决的问题。',role:'请结合所属技术模块理解它的输入、处理与输出。',analogy:'把它放回实验流程中，看它与前后步骤如何连接。',mistake:'不要只记术语名称，重点理解它的作用和适用边界。',related:['LLM','Transformer','RAG']};
}
function renderGlossaryDetail(name){
 const c=getConcept(name);const history=conceptHistory[name]||'该技术通常是在既有方法与工程实践不断组合、改进的过程中形成。学习时应关注它解决的问题、关键设计变化，以及它与其他模块的关系。';
 const related=(c.related||[]).map(r=>`<button class="related-concept" data-related="${escapeHTML(r)}">${escapeHTML(r)} ↗</button>`).join('');
 const experimentMap={'模型基础':'tokens','RAG 与检索':'rag','Agent 工程':'agent','推理工程':'inference','进阶主题':'evolution','概念索引':'tokens'};
 const lab=experimentMap[c.cat]||state.lastLabPage||'tokens';
 $('#glossaryDetail').innerHTML=`<div class="glossary-detail-top"><span>${escapeHTML(c.cat||'概念')}</span><span>CONCEPT DETAIL</span></div><h2>${escapeHTML(name)}</h2><p class="glossary-detail-lead">${escapeHTML(c.lead||'')}</p><div class="glossary-section"><b>解决什么问题</b><p>${escapeHTML(c.why||'')}</p></div><div class="glossary-section"><b>在技术流程中的位置</b><p>${escapeHTML(c.role||'')}</p></div><div class="glossary-section analogy"><b>通俗理解</b><p>${escapeHTML(c.analogy||'')}</p></div><div class="glossary-section"><b>常见误区</b><p>${escapeHTML(c.mistake||'')}</p></div><div class="glossary-section"><b>发展脉络</b><p>${escapeHTML(history)}</p></div><div class="glossary-related"><b>关联概念</b><div>${related||'<span>暂无关联概念</span>'}</div></div><div class="glossary-detail-actions"><button class="btn btn-primary btn-small" data-return-lab="${escapeHTML(lab)}">进入关联实验 ↗</button><button class="btn btn-ghost btn-small" data-clear-concept>返回概念列表</button></div>`;
}
function openConcept(name){
 name=conceptAliases[String(name).toLowerCase()]||name;
 if(state.page!=='glossary'&&state.page!=='home'&&state.page!=='model')state.lastLabPage=state.page;
 state.selectedConcept=name;
 glossaryCategory='all';
 const search=$('#glossarySearch');if(search)search.value='';
 $$('[data-category]').forEach(b=>b.classList.toggle('active',b.dataset.category==='all'));
 navigate('glossary');
 renderGlossary();
 renderGlossaryDetail(name);
}
document.addEventListener('keydown',e=>{
 const c=e.target.closest('[data-inline-concept]');
 if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openConcept(c.dataset.inlineConcept);}
});
document.addEventListener('click',e=>{
 const c=e.target.closest('[data-concept],[data-inline-concept],[data-open-concept]');
 if(c){e.preventDefault();e.stopPropagation();openConcept(c.dataset.concept||c.dataset.inlineConcept||c.dataset.openConcept);return;}
 const r=e.target.closest('[data-related]');if(r){e.preventDefault();e.stopPropagation();openConcept(r.dataset.related);return;}
 const back=e.target.closest('[data-return-lab]');if(back){e.preventDefault();e.stopPropagation();navigate(back.dataset.returnLab);return;}
 const clear=e.target.closest('[data-clear-concept]');if(clear){e.preventDefault();e.stopPropagation();state.selectedConcept='';renderGlossary();return;}
},true);
document.addEventListener('keydown',e=>{const t=e.target.closest('[data-inline-concept]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openConcept(t.dataset.inlineConcept);}});

// Tokenization teaching simulator
const commonTerms=['Agent','Transformer','Embedding','Attention','Prompt','RAG','Token','LLM','技术文档','技术','文档','总结','帮我','请比较','比较','核心循环','循环','步骤','输出格式','最重要','三个','结论','这份','并找出','找出','模型','向量','数据库','语义','理解','进化','路径','工具','系统','上下文','信息','数据','清洗','检索','生成','架构','演示','运行','原理','如何','什么是','能够','使用','进行','处理','输入','知识','增强','区别','工作','流程','学习','内部','关联','预测','下一步','问题','回答','分析','结果','不是','因为','通过','以及','可以','中','的','了','和','与','在','把','从','到','是','并','这','个','一个','如何'];
function tokenize(text){const out=[];let i=0;while(i<text.length){const rest=text.slice(i);let m;if((m=rest.match(/^\s+/))){for(const ch of m[0])out.push({text:ch==='\n'?'↵':ch==='\t'?'⇥':'·',raw:ch,type:'punct'});i+=m[0].length;continue}if((m=rest.match(/^[A-Za-z_][A-Za-z0-9_'-]*/))){out.push({text:m[0],raw:m[0],type:'english'});i+=m[0].length;continue}if((m=rest.match(/^\d+(?:\.\d+)?/))){out.push({text:m[0],raw:m[0],type:'english'});i+=m[0].length;continue}if(/[\u3400-\u9fff]/.test(text[i])){let term=commonTerms.filter(t=>/^[\u3400-\u9fff]/.test(t)&&rest.startsWith(t)).sort((a,b)=>b.length-a.length)[0];if(!term)term=text[i];out.push({text:term,raw:term,type:'chinese'});i+=term.length;continue}out.push({text:text[i],raw:text[i],type:'punct'});i++;}return out.filter(t=>t.raw!=='');}
function updateCharCount(){$('#charCount').textContent=`共 ${$('#promptInput').value.length} 个字符`}
function runTokenize(){state.prompt=$('#promptInput').value;state.tokens=tokenize(state.prompt);state.selectedToken=0;renderTokens();syncTransformerTokens();renderAttention();renderTransformerMechanism();markComplete('tokens')}
function renderTokens(){const box=$('#tokenChips');$('#tokenCountLabel').textContent=`${state.tokens.length} TOKENS`;$('#statChars').textContent=String(state.prompt.length);$('#statTokens').textContent=String(state.tokens.length);$('#statRatio').textContent=state.prompt.length?(state.tokens.length/state.prompt.length).toFixed(2):'—';if(!state.tokens.length){box.innerHTML='<div class="empty-state"><div class="empty-icon">▦</div><b>输入为空</b><span>请先输入一段文本</span></div>';$('#tokenDetail').innerHTML='<div class="inspect-placeholder">输入内容后即可查看 Token</div>';return}box.innerHTML=state.tokens.map((t,i)=>`<button class="token-chip ${t.type} ${i===state.selectedToken?'selected':''}" data-token-index="${i}" style="animation-delay:${Math.min(i*.018,.35)}s" title="点击查看 Token ${i+1}">${escapeHTML(t.text)}</button>`).join('');renderTokenDetail();}
function pseudoId(text,i){let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);return Math.abs((h>>>0)+i*97)%32000+1000}
function renderTokenDetail(){const t=state.tokens[state.selectedToken];if(!t)return;const type={chinese:'中文片段',english:'英文 / 数字',punct:'标点 / 空白'}[t.type];$('#tokenDetail').innerHTML=`<div class="token-detail-head"><span class="selected-token-big">${escapeHTML(t.text)}</span><span class="token-detail-badge">${type}</span></div><div class="token-detail-grid"><div><small>序列位置</small><b>${state.selectedToken+1} / ${state.tokens.length}</b></div><div><small>教学伪 ID</small><b>${pseudoId(t.raw,state.selectedToken)}</b></div><div><small>字符长度</small><b>${t.raw.length}</b></div><div><small>Token 类型</small><b>${t.type}</b></div></div>`;}
$('#promptInput').addEventListener('input',updateCharCount);$('#tokenizeBtn').addEventListener('click',runTokenize);$$('[data-prompt]').forEach(b=>b.addEventListener('click',()=>{$('#promptInput').value=b.dataset.prompt;updateCharCount();runTokenize()}));$('#tokenChips').addEventListener('click',e=>{const b=e.target.closest('[data-token-index]');if(!b)return;state.selectedToken=+b.dataset.tokenIndex;renderTokens();renderEmbeddingPipeline()});

// Transformer trace, attention matrix and decoder
const stageData=[
{title:'Token Embedding · 向量查表',body:'输出：Token 向量矩阵 X；每个 Token 对应一行数值。',concept:'Embedding'},
{title:'Position Mechanism · 位置信息',body:'输出：带有位置信息的序列表示；继续进入 Attention。',concept:'Positional Encoding'},
{title:'Self-Attention · 信息关联',body:'输出：Attention 权重矩阵与上下文汇总结果。',concept:'Self-Attention'},
{title:'MLP / FFN · 特征加工',body:'输出：经过非线性变换的特征，并通过残差路径传递。',concept:'MLP / FFN'},
{title:'Logits · 候选项打分',body:'输出：词表维度的未归一化候选分数。',concept:'Logits'},
{title:'Decode · 选择下一个 Token',body:'输出：一个教学示例 Token；追加到序列后可继续下一轮。',concept:'Top-K Sampling'}
];
function syncTransformerTokens(){const toks=(state.tokens.length?state.tokens:tokenize(state.prompt)).filter(t=>t.type!=='punct').slice(0,8);$('#transformerTokens').innerHTML=toks.map(t=>`<span>${escapeHTML(t.text)}</span>`).join('')||'<span>请输入 Prompt</span>';}

// A compact, deterministic teaching network. Every downstream view uses this same computed snapshot.
// It is intentionally a toy model with fixed weights, not a real LLM checkpoint or internal activation dump.
const LOGIC_D=4;
const WQ=[[.62,.12,-.18,.22],[.08,.71,.16,-.11],[.24,-.08,.66,.18],[-.12,.21,.14,.73]];
const WK=[[.55,.18,.09,-.16],[.12,.64,-.12,.17],[-.08,.22,.72,.11],[.19,-.14,.16,.61]];
const WV=[[.71,.06,.12,-.08],[.13,.58,.2,.04],[-.04,.17,.63,.15],[.1,-.12,.19,.69]];
const W1=[[.55,-.2,.31,.42,-.1,.22],[.12,.61,-.18,.16,.48,-.12],[-.24,.15,.67,-.09,.2,.51],[.32,-.16,.1,.58,-.22,.34]];
const W2=[[.42,.1,-.14,.22],[-.18,.51,.16,-.08],[.24,-.12,.46,.13],[.11,.19,-.05,.48],[-.09,.34,.21,.12],[.17,-.04,.29,.39]];
function logicTokens(){const raw=(state.tokens.length?state.tokens:tokenize(state.prompt)).filter(t=>t.type!=='punct').slice(0,7).map(t=>t.text);return raw.length?raw:['AI','模型','理解'];}
function logicVec(token,index){const seed=hashFeature(String(token).toLowerCase())+index*7919;return Array.from({length:LOGIC_D},(_,d)=>Number((Math.sin(seed*.0017+d*1.31)*.62+Math.cos(seed*.0009-d*.73)*.38).toFixed(3)));}
function logicPos(pos){return [Math.sin(pos*.7),Math.cos(pos*.7),Math.sin(pos*.17),Math.cos(pos*.17)].map(v=>Number((v*.24).toFixed(3)));}
function logicDot(a,b){return a.reduce((s,v,i)=>s+v*b[i],0)}
function logicProject(v,w){return w[0].map((_,j)=>Number(v.reduce((s,x,i)=>s+x*w[i][j],0).toFixed(3)))}
function logicSoftmax(values){const mx=Math.max(...values),ex=values.map(v=>Math.exp(v-mx)),sum=ex.reduce((a,b)=>a+b,0)||1;return ex.map(v=>v/sum)}
function buildTransformerMath(){
 const toks=logicTokens(),emb=toks.map(logicVec),pos=toks.map((_,i)=>logicPos(i)),x=emb.map((v,i)=>v.map((z,d)=>Number((z+pos[i][d]).toFixed(3))));
 const q=x.map(v=>logicProject(v,WQ)),k=x.map(v=>logicProject(v,WK)),v=x.map(v=>logicProject(v,WV));
 const rawScores=x.map((_,i)=>k.map((kv,j)=>Number((logicDot(q[i],kv)/Math.sqrt(LOGIC_D)).toFixed(3))));
 const scores=rawScores.map((row,i)=>row.map((z,j)=>j<=i?z:null));
 const weights=scores.map(row=>{const visible=row.filter(z=>z!==null);const sm=logicSoftmax(visible);let cursor=0;return row.map(z=>z===null?0:Number(sm[cursor++].toFixed(3)))});
 const context=weights.map((row,i)=>Array.from({length:LOGIC_D},(_,d)=>Number(row.reduce((sum,w,j)=>sum+w*v[j][d],0).toFixed(3))));
 const residual=context.map((row,i)=>row.map((z,d)=>Number((z+x[i][d]).toFixed(3))));
 const hidden=residual.map(row=>{const pre=logicProject(row,W1);const act=pre.map(z=>Number(Math.tanh(z).toFixed(3)));const out=W2[0].map((_,j)=>Number(act.reduce((sum,z,i)=>sum+z*W2[i][j],0).toFixed(3)));return {pre,act,out:out.map((z,d)=>Number((z+row[d]).toFixed(3)))};});
 const vocab=['上下文','模型','需要','关注','信息','因此','输出','。'];
 const focus=Math.max(0,Math.min(state.attentionRow,toks.length-1));
 const final=hidden[focus].out;
 const logits=vocab.map((word,i)=>{const outv=logicVec(word,i+19);return {t:word,l:Number((logicDot(final,outv)*2.2+(7-i)*.17).toFixed(3))}}).sort((a,b)=>b.l-a.l);
 const probs=logicSoftmax(logits.map(z=>z.l));
 return {toks,emb,pos,x,q,k,v,rawScores,scores,weights,context,residual,hidden,vocab,logits:logits.map((z,i)=>({...z,p:probs[i]})),focus};
}
function vectorBarsHtml(vec,cls='logic-vector-bars') {const max=Math.max(.15,...vec.map(Math.abs));return `<div class="${cls}">${vec.map((v,i)=>`<div class="logic-vector-cell" style="--v:${Math.min(1,Math.abs(v)/max)};--sign:${v<0?'-1':'1'}"><small>d${i+1}</small><i><b style="width:${Math.max(3,Math.abs(v)/max*100)}%"></b></i><em>${v.toFixed(2)}</em></div>`).join('')}</div>`}
function matrixHtml(rows,rowNames,colNames,kind='') {return `<div class="logic-matrix-wrap"><table class="logic-matrix ${kind}"><thead><tr><th></th>${colNames.map(c=>`<th>${escapeHTML(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((row,i)=>`<tr><th>${escapeHTML(rowNames[i]||String(i+1))}</th>${row.map((v,j)=>`<td class="${v===null?'masked':''}" style="--heat:${v===null?0:Math.min(1,Math.max(0,(Number(v)+.5)/1.5))};--delay:${(i*row.length+j)*28}ms">${v===null?'×':Number(v).toFixed(2)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function renderLogicStage0(m,step=0){const i=m.focus;if(step===0)return `<div class="logic-scene lookup-scene"><div class="logic-scene-top"><div><small>INPUT IDS → EMBEDDING TABLE</small><b>第 1 步：把 Token ID 当成矩阵行号</b></div><span class="logic-stage-tag">索引定位</span></div><div class="logic-token-lookup">${m.toks.map((t,j)=>`<div class="logic-token-row ${j===i?'selected':''}" style="--delay:${j*65}ms"><span class="logic-token-no">${String(j+1).padStart(2,'0')}</span><b>${escapeHTML(t)}</b><i>ID ${pseudoId(t,j)}</i><span class="logic-lookup-arrow">→</span></div>`).join('')}</div><div class="logic-matrix-mini"><span>Embedding Matrix · E</span><div class="logic-matrix-block">${Array.from({length:5},(_,j)=>`<i class="${j===i?'hit':''}" style="--delay:${j*80}ms"></i>`).join('')}</div><small>Token ID 作为行索引，定位到 E[id]；真实词表通常远大于此处示意矩阵。</small></div><div class="logic-explain-strip"><b>运算动作：</b>Token ID 本身不是语义向量，它只负责告诉查表程序应该取哪一行。</div></div>`;return `<div class="logic-scene lookup-scene"><div class="logic-scene-top"><div><small>EMBEDDING LOOKUP · READ ONE ROW</small><b>第 2 步：从矩阵取出对应行的浮点数</b></div><span class="logic-stage-tag">输出向量</span></div><div class="logic-lookup-result"><div class="logic-matrix-mini"><span>Embedding Matrix · E</span><div class="logic-matrix-block">${Array.from({length:5},(_,j)=>`<i class="${j===i?'hit':''}" style="--delay:${j*80}ms"></i>`).join('')}</div><small>高亮行 = 当前 Token 对应的向量</small></div><div class="logic-op-arrow">读取 E[${pseudoId(m.toks[i],i)}] →</div><div class="logic-vector-result"><small>当前 Token 的向量 E[id]</small><b>${escapeHTML(m.toks[i])}</b>${vectorBarsHtml(m.emb[i])}</div></div><div class="logic-explain-strip"><b>计算结果：</b>一个整数索引被映射为 ${LOGIC_D} 个可参与矩阵运算的浮点数。</div></div>`}
function renderLogicStage1(m,step=0){const i=m.focus;if(step===0)return `<div class="logic-scene position-scene"><div class="logic-scene-top"><div><small>POSITION INDEX → POSITION VECTOR</small><b>第 1 步：根据序列位置取得位置向量</b></div><span class="logic-stage-tag">位置 ${i+1}</span></div><div class="logic-position-ruler">${m.toks.map((t,j)=>`<button class="logic-position-chip ${j===i?'selected':''}" data-logic-token="${j}"><i>${j+1}</i><b>${escapeHTML(t)}</b></button>`).join('')}</div><div class="logic-addition-board"><div class="logic-add-card"><small>Token Embedding · E[id]</small><b>${escapeHTML(m.toks[i])}</b>${vectorBarsHtml(m.emb[i])}</div><div class="logic-op-symbol">+</div><div class="logic-add-card position-card"><small>Position Vector · P[pos]</small><b>Position ${i+1}</b>${vectorBarsHtml(m.pos[i])}</div></div><div class="logic-explain-strip"><b>运算动作：</b>先根据 Token 在序列中的位置，取出该位置对应的位置向量 P[pos]。</div></div>`;return `<div class="logic-scene position-scene"><div class="logic-scene-top"><div><small>ELEMENT-WISE ADDITION</small><b>第 2 步：逐维相加，得到输入表示 X</b></div><span class="logic-stage-tag">向量相加</span></div><div class="logic-addition-board"><div class="logic-add-card"><small>Token Embedding · E[id]</small><b>${escapeHTML(m.toks[i])}</b>${vectorBarsHtml(m.emb[i])}</div><div class="logic-op-symbol">＋</div><div class="logic-add-card position-card"><small>Position Vector · P[pos]</small><b>Position ${i+1}</b>${vectorBarsHtml(m.pos[i])}</div><div class="logic-op-symbol equals">＝</div><div class="logic-add-card result-card"><small>输入表示 · X = E + P</small><b>送入 Attention</b>${vectorBarsHtml(m.x[i])}</div></div><div class="logic-explain-strip"><b>计算结果：</b>第 1 维加第 1 维、第 2 维加第 2 维……逐维相加后形成 X。</div></div>`}
function renderLogicStage2(m,step=0){const i=m.focus,qkv=[['Q · Query',m.q[i],'#6e94e9'],['K · Key',m.k[i],'#9a83dc'],['V · Value',m.v[i],'#48ae98']];if(step===0)return `<div class="logic-scene attention-scene"><div class="logic-scene-top"><div><small>LINEAR PROJECTION · X × W</small><b>第 1 步：同一个输入 X，分别投影成 Q、K、V</b></div><span class="logic-stage-tag">三路并行计算</span></div><div class="logic-qkv-grid">${qkv.map(([name,vec,color],n)=>`<div class="logic-qkv-card" style="--card-color:${color};--delay:${n*100}ms"><b>${name}</b><div class="logic-formula-line">${name[0]} = X × W${name[0].toLowerCase()}</div>${vectorBarsHtml(vec,'logic-vector-bars compact')}</div>`).join('')}</div><div class="logic-explain-strip"><b>运算动作：</b>对每个 Token 的输入向量 X 分别乘以三套不同的权重矩阵，得到 Q、K、V。它们不是三个 Token，而是同一 Token 的三种表示。</div></div>`;if(step===1)return `<div class="logic-scene attention-scene"><div class="logic-scene-top"><div><small>QUERY × KEY TRANSPOSE</small><b>第 2 步：用 Q 和所有 K 做点积，计算匹配分数</b></div><span class="logic-stage-tag">当前 Query：${escapeHTML(m.toks[i])}</span></div><div class="logic-qkv-grid"><div class="logic-qkv-card"><b>当前 Q</b>${vectorBarsHtml(m.q[i],'logic-vector-bars compact')}</div><div class="logic-qkv-card"><b>每个 Token 的 K</b>${m.k.map((vec,j)=>`<div class="logic-score-key"><span>${escapeHTML(m.toks[j])}</span><b>${logicDot(m.q[i],vec).toFixed(3)} / √${LOGIC_D} = ${m.rawScores[i][j].toFixed(3)}</b></div>`).join('')}</div></div>${matrixHtml(m.rawScores,m.toks,m.toks,'score-matrix')}<div class="logic-formula-line">score(i,j) = Qᵢ · Kⱼ / √dₖ。点积越大，当前 Query 与该 Key 的匹配分数越高。</div><div class="logic-explain-strip"><b>运算动作：</b>把 Q 的每个维度与 K 对应维度相乘，再求和并除以 √dₖ，得到分数矩阵。</div></div>`;if(step===2)return `<div class="logic-scene attention-scene"><div class="logic-scene-top"><div><small>CAUSAL MASK → SOFTMAX</small><b>第 3 步：屏蔽未来位置，再把分数变成权重</b></div><span class="logic-stage-tag">权重和 = 100%</span></div><div class="logic-attn-compute-grid"><div><div class="logic-subhead"><b>① 因果遮罩</b><small>当前 Token 不能读取未来 Token</small></div>${matrixHtml(m.scores,m.toks,m.toks,'score-matrix')}<div class="logic-formula-line">未来位置替换为 −∞（图中用 × 表示）</div></div><div><div class="logic-subhead"><b>② Softmax</b><small>只对未遮罩分数归一化</small></div><div class="logic-weight-list">${m.weights[i].map((w,j)=>`<div class="logic-weight-row ${j===i?'self-weight':''}" style="--delay:${j*65}ms"><span>${escapeHTML(m.toks[j])}</span><i><b style="width:${(w*100).toFixed(1)}%"></b></i><em>${(w*100).toFixed(1)}%</em></div>`).join('')}</div><div class="logic-formula-line">当前行所有可见权重相加 = 1</div></div></div><div class="logic-explain-strip"><b>运算动作：</b>先把未来位置屏蔽掉，再用 Softmax 把剩下的分数转换为权重。权重代表当前 Query 从各个位置读取信息的比例。</div></div>`;return `<div class="logic-scene attention-scene"><div class="logic-scene-top"><div><small>WEIGHTED SUM OF VALUES</small><b>第 4 步：用注意力权重对 V 加权求和</b></div><span class="logic-stage-tag">生成 Context Vector</span></div><div class="logic-value-sum">${m.weights[i].map((w,j)=>`<div class="logic-value-term" style="--delay:${j*80}ms"><small>${escapeHTML(m.toks[j])}</small><b>${(w*100).toFixed(1)}%</b><span>× V${j+1}</span>${vectorBarsHtml(m.v[j],'logic-vector-bars compact')}</div>`).join('')}</div><div class="logic-context-result"><div><small>加权求和结果</small><b>Context Vector</b><span>Σ attentionᵢⱼ × Vⱼ</span></div>${vectorBarsHtml(m.context[i])}</div><div class="logic-position-ruler">${m.toks.map((t,j)=>`<button class="logic-position-chip ${j===i?'selected':''}" data-logic-token="${j}"><i>${j+1}</i><b>${escapeHTML(t)}</b></button>`).join('')}</div><div class="logic-explain-strip"><b>计算结果：</b>把每个 V 向量乘以它对应的注意力权重，再逐维相加，得到当前 Token 的上下文表示。可以切换 Token 观察上下文向量变化。</div></div>`}
function renderLogicStage3(m,step=0){const i=m.focus,h=m.hidden[i];if(step===0)return `<div class="logic-scene mlp-scene"><div class="logic-scene-top"><div><small>LINEAR LAYER · WEIGHTED SUM</small><b>第 1 步：每个隐藏神经元计算加权和</b></div><span class="logic-stage-tag">${LOGIC_D} → 6</span></div><div class="logic-mlp-column"><small>输入特征 · Residual + Context</small>${vectorBarsHtml(m.residual[i])}</div><div class="logic-mlp-arrow">W₁ × x + b →</div><div class="logic-neurons">${h.pre.map((z,j)=>`<div class="logic-neuron" style="--delay:${j*70}ms"><i style="--activation:${Math.min(1,Math.abs(z)/2)}"></i><b>神经元 N${j+1}</b><em>z = ${z.toFixed(3)}</em></div>`).join('')}</div><div class="logic-explain-strip"><b>运算动作：</b>每个神经元都对输入向量做一次加权求和，得到激活函数之前的数值 z。</div></div>`;if(step===1)return `<div class="logic-scene mlp-scene"><div class="logic-scene-top"><div><small>NON-LINEAR ACTIVATION</small><b>第 2 步：通过 tanh 激活函数</b></div><span class="logic-stage-tag">tanh(z)</span></div><div class="logic-neurons">${h.pre.map((z,j)=>`<div class="logic-neuron" style="--delay:${j*70}ms"><i style="--activation:${Math.abs(h.act[j])}"></i><b>N${j+1}</b><em>${z.toFixed(2)} → ${h.act[j].toFixed(2)}</em></div>`).join('')}</div><div class="logic-formula-line">tanh(z) = (eᶻ − e⁻ᶻ) / (eᶻ + e⁻ᶻ)</div><div class="logic-explain-strip"><b>运算动作：</b>非线性函数压缩数值范围，让网络不仅做线性加权，还能学习更复杂的特征关系。</div></div>`;return `<div class="logic-scene mlp-scene"><div class="logic-scene-top"><div><small>OUTPUT PROJECTION + RESIDUAL</small><b>第 3 步：投影回原维度，并保留输入信息</b></div><span class="logic-stage-tag">6 → ${LOGIC_D}</span></div><div class="logic-mlp-flow"><div class="logic-mlp-column"><small>激活后隐藏向量</small>${vectorBarsHtml(h.act)}</div><div class="logic-mlp-arrow">W₂ × h + x →</div><div class="logic-mlp-column output"><small>Updated Hidden</small>${vectorBarsHtml(h.out)}</div></div><div class="logic-mlp-equations"><span>H = tanh(xW₁ + b₁)</span><span>Y = HW₂ + x</span><span>残差连接把输入 x 加回输出</span></div><div class="logic-explain-strip"><b>计算结果：</b>隐藏层输出经过 W₂ 投影回 4 维，再加上输入残差，形成更新后的表示。</div></div>`}
function renderLogicStage4(m,step=0){const ranked=m.logits;if(step===0)return `<div class="logic-scene logits-scene"><div class="logic-scene-top"><div><small>VOCABULARY PROJECTION</small><b>第 1 步：把隐藏向量投影到词表，得到 Logits</b></div><span class="logic-stage-tag">原始分数</span></div><div class="logic-logits-equation"><span>Hidden State</span><b>× W_vocab</b><span>→ Logits</span></div><div class="logic-logit-list">${ranked.map((x,i)=>`<div class="logic-logit-row" style="--delay:${i*70}ms"><span class="rank">${i+1}</span><b>${escapeHTML(x.t)}</b><i><em style="width:${Math.max(3,(Math.max(0,x.l+3)/Math.max(1,...ranked.map(z=>z.l+3)))*100)}%"></em></i><strong>${x.l.toFixed(3)}</strong><small>未归一化</small></div>`).join('')}</div><div class="logic-explain-strip"><b>运算动作：</b>输出层为词表中的每个候选 Token 计算一个原始分数。分数可以为负数，也不是概率。</div></div>`;return `<div class="logic-scene logits-scene"><div class="logic-scene-top"><div><small>SOFTMAX → PROBABILITY DISTRIBUTION</small><b>第 2 步：Softmax 将 Logits 转成概率分布</b></div><span class="logic-stage-tag">概率总和 = 100%</span></div><div class="logic-logit-list">${ranked.map((x,i)=>`<div class="logic-logit-row" style="--delay:${i*70}ms"><span class="rank">${i+1}</span><b>${escapeHTML(x.t)}</b><i><em style="width:${Math.max(2,x.p*100)}%"></em></i><strong>${(x.p*100).toFixed(1)}%</strong><small>概率</small></div>`).join('')}</div><div class="logic-formula-line">P(tokenᵢ) = exp(logitᵢ) / Σⱼ exp(logitⱼ)</div><div class="logic-explain-strip"><b>计算结果：</b>每个候选 Token 获得 0～1 之间的概率，所有候选概率加起来等于 1。</div></div>`}
function renderLogicStage5(m,step=0){const k=Math.max(1,Math.min(8,+$('#topK')?.value||5)),temp=+$('#temperature')?.value||.8,top=m.logits.slice(0,k),scaled=top.map(x=>x.l/temp),mx=Math.max(...scaled),ex=scaled.map(x=>Math.exp(x-mx)),sum=ex.reduce((a,b)=>a+b,0),probs=ex.map(x=>x/sum);let r=(Math.sin((state.decodeRoll+1)*12.9898)*43758.5453)%1;r=(r+1)%1;let accum=0,chosen=top[top.length-1];for(let i=0;i<top.length;i++){accum+=probs[i];if(r<=accum){chosen=top[i];break;}}if(step===0)return `<div class="logic-scene decode-scene"><div class="logic-scene-top"><div><small>TOP-K FILTER</small><b>第 1 步：只保留分数最高的 K 个候选</b></div><span class="logic-stage-tag">K = ${k}</span></div><div class="logic-logit-list">${m.logits.map((x,i)=>`<div class="logic-logit-row ${i<k?'kept':'discarded'}" style="--delay:${i*55}ms"><span class="rank">${i+1}</span><b>${escapeHTML(x.t)}</b><i><em style="width:${Math.max(3,(x.p/Math.max(...m.logits.map(z=>z.p)))*100)}%"></em></i><strong>${i<k?'保留':'过滤'}</strong><small>${x.l.toFixed(2)}</small></div>`).join('')}</div><div class="logic-explain-strip"><b>运算动作：</b>Top-K 只保留排名前 K 的候选，其余候选不再参与本轮抽样。</div></div>`;if(step===1)return `<div class="logic-scene decode-scene"><div class="logic-scene-top"><div><small>TEMPERATURE SCALING</small><b>第 2 步：用 Temperature 调整分数差距</b></div><span class="logic-stage-tag">T = ${temp.toFixed(1)}</span></div><div class="logic-temperature-list">${top.map((x,j)=>`<div><span>${escapeHTML(x.t)}</span><b>${x.l.toFixed(2)}</b><i>÷ ${temp.toFixed(1)} →</i><strong>${scaled[j].toFixed(2)}</strong></div>`).join('')}</div><div class="logic-explain-strip"><b>运算动作：</b>每个 Logit 除以 Temperature。较低温度会放大分数差距，较高温度会缩小分数差距。</div></div>`;if(step===2)return `<div class="logic-scene decode-scene"><div class="logic-scene-top"><div><small>SOFTMAX AFTER SCALING</small><b>第 3 步：重新计算候选概率</b></div><span class="logic-stage-tag">概率总和 = 100%</span></div><div class="logic-weight-list">${top.map((x,j)=>`<div class="logic-weight-row" style="--delay:${j*65}ms"><span>${escapeHTML(x.t)}</span><i><b style="width:${(probs[j]*100).toFixed(1)}%"></b></i><em>${(probs[j]*100).toFixed(1)}%</em></div>`).join('')}</div><div class="logic-formula-line">Pᵢ = softmax(logitᵢ / T)</div><div class="logic-explain-strip"><b>计算结果：</b>根据调整后的分数生成新的概率分布，抽样将依据这个分布执行。</div></div>`;return `<div class="logic-scene decode-scene"><div class="logic-scene-top"><div><small>RANDOM SAMPLING → AUTOREGRESSIVE LOOP</small><b>第 4 步：根据概率抽取 Token，并追加回输入</b></div><span class="logic-stage-tag">本轮选择</span></div><div class="logic-decode-layout"><div class="logic-decode-pool"><small>候选概率</small>${top.map((x,j)=>`<div class="logic-decode-option ${x.t===chosen.t?'chosen':''}" style="--delay:${j*90}ms"><b>${escapeHTML(x.t)}</b><i><em style="width:${(probs[j]*100).toFixed(1)}%"></em></i><span>${(probs[j]*100).toFixed(1)}%</span></div>`).join('')}</div><div class="logic-sample-arrow">抽样 →</div><div class="logic-chosen-token"><small>本轮选中</small><strong>${escapeHTML(chosen.t)}</strong><span>Token #${pseudoId(chosen.t,state.decodeRoll)}</span><button class="btn btn-secondary btn-small" id="logicSampleAgain">再抽一次 ↻</button></div></div><div class="logic-loop-return"><div class="logic-return-node">新 Token：${escapeHTML(chosen.t)}</div><div class="logic-return-path"><i></i><span>追加到序列末尾</span><i></i></div><div class="logic-return-node next">重新进入下一轮输入</div></div><div class="logic-explain-strip"><b>运算结果：</b>生成一个 Token；将它追加到序列后，下一轮会重新计算新的上下文并预测下一个 Token。</div></div>`}
const logicSubsteps=[['定位 Token ID','读取 Embedding 行'],['读取位置索引','逐维相加'],['计算 Q / K / V','Q 与 K 点积','因果遮罩与 Softmax','权重加权求和 V'],['W₁ 加权求和','tanh 激活','W₂ 投影与残差'],['词表投影生成 Logits','Softmax 概率'],['Top-K 过滤','Temperature 缩放','Softmax 概率','抽样并回到下一轮']];
function renderTransformerMechanism(){const host=$('#transformerLogicStage');if(!host)return;const m=buildTransformerMath(),stage=state.transformerStage,defs=logicSubsteps[stage]||['运行'];state.logicSubstep=Math.max(0,Math.min(state.logicSubstep,defs.length-1));const sub=state.logicSubstep,names=['01 / TOKEN EMBEDDING','02 / POSITION MECHANISM','03 / SELF-ATTENTION','04 / MLP / FFN','05 / LOGITS','06 / DECODE'];$('#logicStageName').textContent=names[stage];$('#logicStageProgress').textContent=`计算阶段 ${stage+1} / 6`;$('#logicSubstepLabel').textContent=`内部动作 ${sub+1} / ${defs.length} · ${defs[sub]}`;$('#logicStepPrev').disabled=sub===0;$('#logicStepNext').disabled=sub===defs.length-1;const renderers=[renderLogicStage0,renderLogicStage1,renderLogicStage2,renderLogicStage3,renderLogicStage4,renderLogicStage5];host.innerHTML=renderers[stage](m,sub);host.dataset.replay=String(state.logicReplay);host.classList.remove('logic-replay');void host.offsetWidth;host.classList.add('logic-replay');}

// Transformer Explainer-inspired visual layer. It reuses the deterministic teaching snapshot above;
// no tokenizer/model weights are downloaded and all charts update from the same toy computation.
const txeTitles={embedding:['01 / TOKEN EMBEDDING','Token 如何变成向量？'],attention:['02 / SELF-ATTENTION','模型如何计算 Token 之间的关联？'],mlp:['03 / MLP · FEED-FORWARD','Attention 之后如何加工特征？'],output:['04 / NEXT TOKEN PROBABILITIES','模型如何得到下一个 Token？']};
let txeActive='embedding';
function txeBars(vec){const max=Math.max(.08,...vec.map(v=>Math.abs(v)));return `<div class="txe-mini-vector">${vec.map(v=>`<i style="--h:${Math.max(7,Math.abs(v)/max*100)}%"></i>`).join('')}</div>`}
function txeSoftmax(vals,temp){const scaled=vals.map(v=>v/Math.max(.1,temp));return logicSoftmax(scaled)}
function txeSnapshot(){return buildTransformerMath()}
function renderTxe(){const m=txeSnapshot(),toks=m.toks;$('#txeTokens').innerHTML=toks.map((t,i)=>`<button class="txe-token ${i===m.focus?'active':''}" data-txe-token="${i}">${escapeHTML(t)}</button>`).join('');$('#txeTokenCount').textContent=`${toks.length} tokens · ${LOGIC_D} dims (示意)`;
 const f=m.focus;$('#txeEmbeddingPreview').innerHTML=txeBars(m.x[f]);$('#txeAttentionPreview').innerHTML=m.weights[f].map(w=>`<i style="--h:${Math.max(8,w*100)}%"></i>`).join('');$('#txeMlpPreview').innerHTML=m.hidden[f].act.map(v=>`<i style="--h:${Math.max(8,Math.abs(v)*100)}%"></i>`).join('');$('#txeOutputPreview').innerHTML=m.logits.slice(0,6).map(z=>`<i style="--h:${Math.max(8,z.p*240)}%"></i>`).join('');
 $$('#txeStageGrid [data-txe-stage]').forEach(b=>b.classList.toggle('active',b.dataset.txeStage===txeActive));
 const temp=Number($('#txeTemp')?.value||.8),probs=txeSoftmax(m.logits.map(x=>x.l),temp),rank=m.logits.map((x,i)=>({...x,p:probs[i]})).sort((a,b)=>b.p-a.p);$('#txeTempValue').textContent=temp.toFixed(1);$('#txeProbabilities').innerHTML=rank.slice(0,6).map((x,i)=>`<div class="txe-prob-row"><span>${escapeHTML(x.t)}</span><div class="txe-prob-track"><i style="--w:${(x.p*100).toFixed(1)}%"></i></div><strong>${(x.p*100).toFixed(1)}%</strong></div>`).join('');$('#txePicked').innerHTML=`当前最高概率候选：<b>${escapeHTML(rank[0].t)}</b> · ${ (rank[0].p*100).toFixed(1)}%（教学模拟）`;
 const rows=m.weights.map((row,i)=>`<tr><th><button class="txe-token ${i===f?'active':''}" data-txe-token="${i}">${escapeHTML(toks[i])}</button></th>${row.map((w,j)=>`<td class="${j>i?'masked':''} ${i===f?'selected':''}" style="--heat:${j>i?0:Math.min(.9,.12+w*.78)}" title="${toks[i]} → ${toks[j]}：${(w*100).toFixed(1)}%" data-txe-token="${i}">${j>i?'×':(w*100).toFixed(0)+'%'}</td>`).join('')}</tr>`).join('');$('#txeAttentionMap').innerHTML=`<table class="txe-attn-table"><thead><tr><th>Q ↓ / K →</th>${toks.map(t=>`<th>${escapeHTML(t)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
 renderTxeDetail(m,rank,temp);
}
function renderTxeDetail(m,rank,temp){const f=m.focus,t=m.toks[f],head=$('#txeDetail').querySelector('.txe-detail-head');head.innerHTML=`<div><small>${txeTitles[txeActive][0]}</small><h3>${txeTitles[txeActive][1]}</h3></div><span>当前观察：${escapeHTML(t)}</span>`;const host=$('#txeDetailContent');
 if(txeActive==='embedding')host.innerHTML=`<div class="txe-detail-grid"><div class="txe-detail-card"><small>① Token ID（教学伪 ID）</small><b>${escapeHTML(t)} · ${pseudoId(t,f)}</b><div class="txe-formula">Token ID → Embedding Matrix 的行索引</div></div><div class="txe-detail-card"><small>② Token Embedding · E[id]</small><b>查表取得 ${LOGIC_D} 维向量</b>${txeBars(m.emb[f])}</div><div class="txe-detail-card"><small>③ Position Embedding · P[pos]</small><b>位置 ${f+1}</b>${txeBars(m.pos[f])}</div><div class="txe-detail-card"><small>④ 相加得到输入表示 X</small><b>X = E[id] + P[pos]</b>${txeBars(m.x[f])}</div></div><div class="txe-formula">X[${f}] = [${m.x[f].map(v=>v.toFixed(2)).join(', ')}] · 这里的 4 维是为了教学展示而缩小的向量。</div>`;
 else if(txeActive==='attention')host.innerHTML=`<div class="txe-detail-grid"><div class="txe-detail-card"><small>Query · Q = XWq</small><b>当前 Token 发出的查询</b>${txeBars(m.q[f])}</div><div class="txe-detail-card"><small>Key · K = XWk</small><b>各 Token 提供匹配线索</b>${txeBars(m.k[f])}</div><div class="txe-detail-card"><small>Value · V = XWv</small><b>被读取的信息内容</b>${txeBars(m.v[f])}</div></div><div class="txe-formula">Attention(Q,K,V) = softmax(QKᵀ / √dₖ + Mask) V · 当前行权重：[${m.weights[f].map(v=>(v*100).toFixed(1)+'%').join(', ')}]</div><div class="txe-detail-grid" style="margin-top:10px"><div class="txe-detail-card"><small>Context Vector</small><b>注意力加权汇总结果</b>${txeBars(m.context[f])}</div><div class="txe-detail-card"><small>残差连接</small><b>Context + X</b>${txeBars(m.residual[f])}</div><div class="txe-detail-card"><small>缩放点积</small><b>Q · K / √${LOGIC_D}</b><div class="txe-formula">${m.rawScores[f].map(v=>v.toFixed(2)).join(' · ')}</div></div></div>`;
 else if(txeActive==='mlp'){const h=m.hidden[f];host.innerHTML=`<div class="txe-detail-grid"><div class="txe-detail-card"><small>输入特征</small><b>Residual + Attention</b>${txeBars(m.residual[f])}</div><div class="txe-detail-card"><small>W₁ · 扩展维度</small><b>${LOGIC_D} → ${h.pre.length} 个隐藏神经元</b>${txeBars(h.pre)}</div><div class="txe-detail-card"><small>Activation · tanh</small><b>非线性激活</b>${txeBars(h.act)}</div><div class="txe-detail-card"><small>W₂ · 投影回模型维度</small><b>输出 + Residual</b>${txeBars(h.out)}</div></div><div class="txe-formula">H = tanh(XW₁)W₂ + X · 这是一个缩小维度的教学 MLP，重点观察“扩展—激活—投影—残差”。</div>`}
 else host.innerHTML=`<div class="txe-detail-grid"><div class="txe-detail-card"><small>① Logits</small><b>每个候选词的原始分数</b><div class="txe-formula">${m.logits.slice(0,5).map(x=>escapeHTML(x.t)+': '+x.l.toFixed(2)).join('<br>')}</div></div><div class="txe-detail-card"><small>② Temperature = ${temp.toFixed(1)}</small><b>调整分布的平滑程度</b><div class="txe-formula">Pᵢ = softmax(logitᵢ / T)</div></div><div class="txe-detail-card"><small>③ Top 候选</small><b>排序后的高概率 Token</b><div class="txe-formula">${rank.slice(0,5).map((x,i)=>`${i+1}. ${escapeHTML(x.t)} ${(x.p*100).toFixed(1)}%`).join('<br>')}</div></div></div><div class="txe-formula">当前演示显示概率排序；正式模型还会根据 Top-K / Top-P 等采样策略选择下一个 Token。</div>`;
 const conceptSets={embedding:['Tokenization','Embedding','Positional Encoding'],attention:['Query','Key','Value','Self-Attention','Softmax'],mlp:['MLP / FFN','Residual Connection'],output:['Logits','Temperature','Top-K Sampling']};
 host.insertAdjacentHTML('beforeend',`<div class="txe-concept-links"><span>相关概念</span>${conceptSets[txeActive].map(c=>`<button type="button" data-concept="${c}">${c} ↗</button>`).join('')}</div>`);
}
function initTxe(){const prompt=$('#txePrompt');if(!prompt)return;prompt.value=state.prompt||prompt.value;$('#txeRun').addEventListener('click',()=>{state.prompt=prompt.value;state.tokens=tokenize(state.prompt);state.selectedToken=0;state.attentionRow=0;syncTransformerTokens();renderAttention();renderTransformerMechanism();renderTxe();toast('已根据新输入重新计算教学可视化')});$$('[data-txe-example]').forEach(b=>b.addEventListener('click',()=>{prompt.value=b.dataset.txeExample;$('#txeRun').click()}));$('#txeStageGrid').addEventListener('click',e=>{const b=e.target.closest('[data-txe-stage]');if(!b)return;txeActive=b.dataset.txeStage;renderTxe()});$('#txeTokens').addEventListener('click',e=>{const b=e.target.closest('[data-txe-token]');if(!b)return;state.attentionRow=Number(b.dataset.txeToken);renderTxe()});$('#txeAttentionMap').addEventListener('click',e=>{const b=e.target.closest('[data-txe-token]');if(!b)return;state.attentionRow=Number(b.dataset.txeToken);renderTxe()});$('#txeTemp').addEventListener('input',renderTxe);renderTxe();}

function setLogicSubstep(n){const defs=logicSubsteps[state.transformerStage]||[];state.logicSubstep=Math.max(0,Math.min(defs.length-1,n));renderTransformerMechanism();if(state.transformerStage===5&&state.logicSubstep===defs.length-1)markComplete('transformer');}
function syncLogicAttentionSelection(){state.attentionRow=Math.max(0,Math.min(state.attentionRow,logicTokens().length-1));}
function setTransformerStage(n){state.transformerStage=Math.max(0,Math.min(5,n));state.logicSubstep=0;syncLogicAttentionSelection();$$('.flow-node').forEach(el=>{const s=+el.dataset.stage;el.classList.toggle('active',s===state.transformerStage);el.classList.toggle('done',s<state.transformerStage)});$$('.flow-connector').forEach((el,i)=>el.classList.toggle('filled',i<state.transformerStage));const d=stageData[state.transformerStage];$('#stageExplanation').innerHTML=`<div class="stage-number">${String(state.transformerStage+1).padStart(2,'0')}</div><div><b>${d.title}</b><p>${d.body}</p></div><button class="inline-link" data-concept="${d.concept}">概念详情 ↗</button>`;renderTransformerMechanism();if(state.transformerStage===5&&state.logicSubstep===logicSubsteps[5].length-1)markComplete('transformer')}
$('#transformerNext').addEventListener('click',()=>{if(state.transformerStage<5)setTransformerStage(state.transformerStage+1);else{setTransformerStage(0);toast('已重新开始 Transformer 流程')}});$('#transformerReset').addEventListener('click',()=>{state.attentionRow=0;state.decodeRoll=0;setTransformerStage(0)});$('#transformerFlow').addEventListener('click',e=>{const n=e.target.closest('[data-stage]');if(n)setTransformerStage(+n.dataset.stage)});
$('#logicReplay').addEventListener('click',()=>{state.logicReplay++;renderTransformerMechanism()});$('#logicStepPrev').addEventListener('click',()=>setLogicSubstep(state.logicSubstep-1));$('#logicStepNext').addEventListener('click',()=>setLogicSubstep(state.logicSubstep+1));
$('#transformerLogicStage').addEventListener('click',e=>{const b=e.target.closest('[data-logic-token]');if(b){state.attentionRow=+b.dataset.logicToken;renderTransformerMechanism();renderAttention();return}if(e.target.closest('#logicSampleAgain')){state.decodeRoll++;renderTransformerMechanism();return}});
function hashFeature(s){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)}

// Embedding lab: deterministic toy weights make every transformation inspectable.
// They intentionally do NOT claim to be weights from GPT-2, BERT, or a production embedding model.
let embeddingSnapshot=null;
const EMBEDDING_DIMS=8;
const round3=n=>Number(n.toFixed(3));
function toyEmbeddingLookup(token,index){
 const seed=hashFeature(String(token).toLowerCase())+index*104729;
 return Array.from({length:EMBEDDING_DIMS},(_,d)=>{
  const a=((seed%997)+1)*.013+d*.91;
  const b=((seed%283)+3)*.027+d*.47;
  return round3(Math.sin(a)*.62+Math.cos(b)*.38);
 });
}
function toyPositionVector(position){
 return Array.from({length:EMBEDDING_DIMS},(_,d)=>{
  const pair=Math.floor(d/2),angle=position/Math.pow(10000,(2*pair)/EMBEDDING_DIMS);
  return round3(d%2===0?Math.sin(angle):Math.cos(angle));
 });
}
function vectorAdd(a,b){return a.map((v,i)=>round3(v+b[i]))}
function vectorMean(rows){if(!rows.length)return Array(EMBEDDING_DIMS).fill(0);return rows[0].map((_,d)=>round3(rows.reduce((sum,row)=>sum+row[d],0)/rows.length))}
function vectorNorm(v){return Math.sqrt(v.reduce((sum,x)=>sum+x*x,0))}
function vectorNormalize(v){const n=vectorNorm(v)||1;return v.map(x=>round3(x/n))}
function buildEmbeddingSnapshot(text){
 const tokens=tokenize(text).filter(t=>t.type!=='punct').slice(0,8).map((t,index)=>({...t,index,id:pseudoId(t.raw,index)}));
 const lookupRows=tokens.map(t=>toyEmbeddingLookup(t.raw,t.index));
 const positionRows=tokens.map((_,i)=>toyPositionVector(i));
 const inputRows=lookupRows.map((row,i)=>vectorAdd(row,positionRows[i]));
 // This compact mixing is only a visible stand-in for encoder contextualization.
 // Real contextual vectors require running the selected Transformer model.
 const contextRows=inputRows.map((row,i)=>{
  const neighbours=inputRows.filter((_,j)=>j!==i);
  const context=neighbours.length?vectorMean(neighbours):row;
  return row.map((v,d)=>round3(v*.78+context[d]*.22));
 });
 const pooled=state.embeddingPooling==='cls'?(contextRows[0]||Array(EMBEDDING_DIMS).fill(0)):vectorMean(contextRows);
 const norm=vectorNormalize(pooled);
 return {text,tokens,lookupRows,positionRows,inputRows,contextRows,pooled,norm,normBefore:vectorNorm(pooled)};
}
function embeddingStages(mode,snap){
 const count=snap.tokens.length;
 if(mode==='llm')return [
  {k:'01 / RAW TEXT',title:'输入文本：先确定模型要处理什么',desc:'切换阶段或运行统一任务，查看当前架构节点与执行轨迹。',input:'原始字符串',output:`${snap.text.length} 个字符`,formula:'text = 用户输入的字符串',matrix:'none'},
  {k:'02 / TOKENIZATION',title:'Tokenizer：将文本切成 Token',desc:'切换阶段或运行统一任务，查看当前架构节点与执行轨迹。',input:'UTF-8 文本',output:`${count} 个教学 Token`,formula:'text → [t₁, t₂, …, tₙ]',matrix:'tokens'},
  {k:'03 / TOKEN IDS',title:'词表映射：每个 Token 对应一个整数 ID',desc:'切换阶段或运行统一任务，查看当前架构节点与执行轨迹。',input:'Token 序列',output:`${count} 个整数索引`,formula:'tokenᵢ → idᵢ ∈ [0, vocabulary_size)',matrix:'ids'},
  {k:'04 / EMBEDDING LOOKUP',title:'Embedding Matrix：按 ID 查表取出向量',desc:'切换阶段或运行统一任务，查看当前架构节点与执行轨迹。',input:'Token IDs',output:`${count} × ${EMBEDDING_DIMS} 维矩阵`,formula:'eᵢ = E[idᵢ]　　Xₜₒₖₑₙ ∈ Rⁿˣᵈ',matrix:'lookup'},
  {k:'05 / POSITION',title:'位置信息：让模型区分 Token 顺序',desc:'切换阶段或运行统一任务，查看当前架构节点与执行轨迹。',input:'Token Embedding + position index',output:'带位置信息的向量序列',formula:'xᵢ = eᵢ + pᵢ　（本页用正弦编码做教学例子）',matrix:'position'},
  {k:'06 / INPUT TENSOR',title:'形成输入张量：向量序列进入 Transformer',desc:'所有 Token 的向量按原顺序堆叠成二维张量，再送入 Transformer Block。后续 Attention、MLP 等层会继续更新每个位置的隐藏表示。',input:`${count} 个 Token 向量`,output:`X ∈ R^(${count}×${EMBEDDING_DIMS})`,formula:'X = stack(x₁, x₂, …, xₙ)',matrix:'input'},
  {k:'07 / CONTEXTUALIZATION',title:'Transformer：从输入向量变成上下文化表示',desc:'进入 Transformer 后，Self-Attention 会让每个位置聚合其他可见位置的信息，MLP 继续加工特征。最终得到的仍是逐 Token 隐藏状态，不是天然的一条句向量。',input:'输入矩阵 X',output:'逐 Token 隐藏状态 H',formula:'H = Transformer(X)　　H ∈ Rⁿˣᵈ',matrix:'context'}
 ];
 return [
  {k:'01 / DOCUMENT CHUNK',title:'输入 Chunk：先准备要检索的文本片段',desc:'RAG 通常不是把整本文件直接编码，而是先解析、清洗、切块。这里把当前输入当成一个已清洗的 Chunk。',input:'清洗后的文本片段',output:`${snap.text.length} 个字符`,formula:'document → clean text → chunk',matrix:'none'},
  {k:'02 / TOKENIZATION',title:'Tokenizer：把 Chunk 转换成模型 Token',desc:'文本 Embedding 模型也需要先把文本转成 Token ID。不同 Embedding 模型可能有不同词表、最大长度和截断策略。',input:'Chunk 文本',output:`${count} 个教学 Token`,formula:'chunk → [t₁, t₂, …, tₙ]',matrix:'tokens'},
  {k:'03 / TOKEN IDS',title:'Token IDs：映射到模型词表索引',desc:'每个 Token 被转换成整数索引，供 Embedding 层查表。真实模型可能还加入 CLS、SEP、BOS 等特殊 Token。',input:'Token 序列',output:`${count} 个整数 ID`,formula:'tᵢ → idᵢ',matrix:'ids'},
  {k:'04 / EMBEDDING LOOKUP',title:'Token Embedding：查表获得初始数值向量',desc:'每个 ID 在 Embedding Matrix 中取出一行浮点数。注意：这只是模型的初始 Token 表示，还没有完成句子级语义编码。',input:'Token IDs',output:`${count} × ${EMBEDDING_DIMS} 维`,formula:'E[idᵢ] → eᵢ　　E ∈ R^(V×d)',matrix:'lookup'},
  {k:'05 / TEXT ENCODER',title:'Transformer Encoder：融合上下文信息',desc:'双向文本编码器会让每个 Token 表示结合 Chunk 中其他 Token 的上下文。这里用一个明确标注的教学混合步骤展示形状变化；真实输出必须由训练好的 Encoder 权重计算。',input:'初始 Token 向量序列',output:'上下文化 Token 向量序列',formula:'hᵢ = 0.78 xᵢ + 0.22 mean(xⱼ, j ≠ i)（教学混合，不是真实 Attention）',matrix:'context'},
  {k:'06 / POOLING',title:'Pooling：把多个 Token 向量聚合成一个句向量',desc:'检索需要固定长度表示。常见做法包括 Mean Pooling 或 CLS Pooling；本实验可以切换，观察最终向量如何变化。',input:`${count} × ${EMBEDDING_DIMS} 矩阵`,output:`1 × ${EMBEDDING_DIMS} 句向量`,formula:state.embeddingPooling==='cls'?'v = H[CLS]（本实验取首 Token 作为 CLS 示意）':'v = (h₁ + h₂ + … + hₙ) / n',matrix:'pooled'},
  {k:'07 / NORMALIZATION',title:'L2 Normalization：统一向量长度',desc:'许多语义检索系统会将向量做 L2 归一化，使其长度为 1。这样在使用点积时可以等价于余弦相似度；但是否归一化取决于模型和索引配置。',input:'Pooling 得到的向量 v',output:`单位向量 · norm = ${vectorNorm(snap.norm).toFixed(3)}`,formula:'v̂ = v / ||v||₂',matrix:'normalized'},
  {k:'08 / VECTOR STORE',title:'写入向量索引：向量与原文、元数据一起保存',desc:'最终保存的不只是浮点数组，还要保留 chunk_id、原文、来源文档、页码、权限和模型版本等元数据，供后续检索与追溯。',input:`${EMBEDDING_DIMS} 维归一化向量`,output:'Vector + Chunk + Metadata',formula:'{id, vector, text, source, metadata, model_version}',matrix:'normalized'}
 ];
}
function renderEmbeddingMatrix(kind,snap){
 const root=$('#embeddingMatrix'),title=$('#embeddingMatrixTitle'),shape=$('#embeddingMatrixShape');
 if(!root)return;
 const headers=`<th>Token / 行</th>${Array.from({length:EMBEDDING_DIMS},(_,i)=>`<th>d${i+1}</th>`).join('')}`;
 const fmt=v=>Number(v).toFixed(2);
 let rows=[],label='';
 if(kind==='tokens'){label='Token 列表';rows=snap.tokens.map((t,i)=>[t.text])}
 else if(kind==='ids'){label='词表索引';rows=snap.tokens.map((t,i)=>[`${t.text} · ${t.id}`])}
 else if(kind==='lookup'){label='Embedding Lookup Matrix';rows=snap.lookupRows.map((v,i)=>[snap.tokens[i].text,...v])}
 else if(kind==='position'){label='Position Embedding Matrix';rows=snap.positionRows.map((v,i)=>[`pos ${i}`,...v])}
 else if(kind==='input'){label='输入张量 X = Token + Position';rows=snap.inputRows.map((v,i)=>[snap.tokens[i].text,...v])}
 else if(kind==='context'){label='Encoder 输出 H（教学示意）';rows=snap.contextRows.map((v,i)=>[snap.tokens[i].text,...v])}
 else if(kind==='pooled'){label='Pooling 句向量';rows=[['pooled',...snap.pooled]]}
 else if(kind==='normalized'){label='L2 Normalized Vector';rows=[['unit vector',...snap.norm]]}
 else {title.textContent='数值观察区';shape.textContent='等待运行';root.innerHTML='<div class="embedding-matrix-empty">当前阶段展示的是文本或流程结构。进入向量计算步骤后，会显示矩阵与每一维的数值。</div>';renderEmbeddingVectorBars(null);return;}
 title.textContent=label;shape.textContent=kind==='tokens'||kind==='ids'?`${rows.length} rows`:`${rows.length} × ${EMBEDDING_DIMS}`;
 if(kind==='tokens'||kind==='ids')root.innerHTML=`<div class="embedding-token-list">${rows.map((r,i)=>`<button data-embed-row="${i}" class="${i===state.selectedToken?'selected':''}"><i>${String(i+1).padStart(2,'0')}</i><b>${escapeHTML(r[0])}</b><span>${kind==='ids'?snap.tokens[i].id:'Token'}</span></button>`).join('')}</div>`;
 else root.innerHTML=`<div class="embedding-table-scroll"><table class="embedding-table"><thead><tr>${headers}</tr></thead><tbody>${rows.map((r,i)=>`<tr class="${i===state.selectedToken?'selected':''}"><th><button data-embed-row="${i}">${escapeHTML(r[0])}</button></th>${r.slice(1).map(v=>`<td>${fmt(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 const vector=(kind==='lookup'?snap.lookupRows[state.selectedToken]:kind==='position'?snap.positionRows[state.selectedToken]:kind==='input'?snap.inputRows[state.selectedToken]:kind==='context'?snap.contextRows[state.selectedToken]:kind==='pooled'?snap.pooled:kind==='normalized'?snap.norm:null);
 renderEmbeddingVectorBars(vector);
}
function renderEmbeddingVectorBars(vector){const root=$('#embeddingVectorBars'),text=$('#embeddingVectorText');if(!root||!text)return;if(!vector){root.innerHTML='<span>当前步骤未生成向量矩阵</span>';text.textContent='[ — ]';return}root.innerHTML=vector.map((v,i)=>`<div class="embedding-dim"><small>d${i+1}</small><i><b style="width:${Math.max(2,Math.abs(v)*100)}%;transform:${v<0?'scaleX(-1)':'none'}"></b></i><em>${v.toFixed(2)}</em></div>`).join('');text.textContent=`[ ${vector.map(v=>v.toFixed(3)).join(', ')} ]`}
function embeddingBeginnerText(mode,stage,snap){
 const key=stage.matrix;
 const llm={
  none:'先准备好你想让模型处理的一句话。此时它还是普通文字，电脑还没有把它变成模型运算用的数字。',
  tokens:'把句子切成小片段。就像把一串乐高拆成一块块积木；不同模型的切分规则可能不同。',
  ids:'给每个片段贴一个编号。编号只负责定位词表，不代表这个词有多重要。',
  lookup:'拿着 Token ID 去 Embedding Matrix 找对应的一行数字。ID 是行号，查出来的浮点数才是向量。',
  position:'模型还需要知道前后顺序。这里用一个经典位置编码例子说明“位置信息会参与表示”，并不是所有模型都用同一种做法。',
  input:'把每个 Token 的向量按原来的顺序排成一个矩阵。现在，一句话就变成了一张数字表。',
  context:'Transformer 会让一个 Token 参考句子中其他相关 Token 的信息。每个位置会得到更新后的表示，但它仍然是一行一行的 Token 向量。'
 };
 const rag={
  none:'RAG 通常先把长文档清理并切成小片段。这里先拿一个已经整理好的 Chunk 做演示。',
  tokens:'先把这个 Chunk 切成模型使用的 Token。片段长度会影响后续计算和可用上下文。',
  ids:'每个 Token 都映射成词表编号。编号像索引，后面用它找到对应向量。',
  lookup:'按 Token ID 查表，取出每个 Token 的初始向量。此时还没有得到整段文字的一个总向量。',
  context:'编码器会结合 Chunk 内其他 Token 的信息更新每个位置的表示。此处用明确标注的简化混合计算，帮助理解“上下文会改变表示”。',
  pooled:state.embeddingPooling==='cls'?'CLS Pooling：取一个指定位置的向量作为整段文本的代表。这里用首个 Token 作为教学示例。':'Mean Pooling：把所有 Token 的对应维度分别求平均，多个 Token 向量就变成一条固定长度的句向量。',
  normalized:'归一化把整条向量按比例缩放。方向保持不变，长度被调整为 1，方便某些相似度计算。',
  default:'向量不能单独存在：还需要保存对应的原文、来源和 Chunk 编号，检索到它时才能找回资料。'
 };
 return (mode==='llm'?llm:rag)[key] || (mode==='llm'?'这一步把上一阶段的结果交给下一阶段继续处理。':'这一步把文本表示整理成可用于检索的数据。');
}
function renderEmbeddingPipeline(){
 const input=$('#embeddingTextInput');if(!input)return;
 const text=input.value.trim();embeddingSnapshot=buildEmbeddingSnapshot(text);state.selectedToken=Math.max(0,Math.min(state.selectedToken,Math.max(0,embeddingSnapshot.tokens.length-1)));const stages=embeddingStages(state.embeddingMode,embeddingSnapshot);state.embeddingStage=Math.max(0,Math.min(state.embeddingStage,stages.length-1));
 const stage=stages[state.embeddingStage];
 $('#embeddingSteps').innerHTML=stages.map((st,i)=>`<button class="embedding-step ${i===state.embeddingStage?'active':''} ${i<state.embeddingStage?'done':''}" data-embedding-stage="${i}"><i>${i<state.embeddingStage?'✓':String(i+1).padStart(2,'0')}</i><span>${escapeHTML(st.k.split('/')[1].trim())}</span></button>${i<stages.length-1?'<b class="embedding-step-arrow">→</b>':''}`).join('');
 $('#embeddingStageKicker').textContent=stage.k;$('#embeddingStageTitle').textContent=stage.title;const stageDesc=$('#embeddingStageDescription');if(stageDesc)stageDesc.textContent=stage.desc;
 $('#embeddingStageIO').innerHTML=`<div class="embedding-io-card"><small>INPUT / 输入</small><b>${escapeHTML(stage.input)}</b><p>${state.embeddingStage===0?escapeHTML(text.slice(0,140)):state.embeddingStage===1?embeddingSnapshot.tokens.map(t=>escapeHTML(t.text)).join(' · '):state.embeddingStage===2?embeddingSnapshot.tokens.map(t=>t.id).join(' · '):'从上一步的输出继续处理'}</p></div><div class="embedding-io-arrow">→</div><div class="embedding-io-card output"><small>OUTPUT / 输出</small><b>${escapeHTML(stage.output)}</b><p>${escapeHTML(state.embeddingMode==='llm'?'LLM 输入向量路径':'RAG 句向量路径')}</p></div>`;
 const simpleExplain=$('#embeddingBeginnerExplain');if(simpleExplain)simpleExplain.innerHTML=`<b>先用大白话理解</b><p>${escapeHTML(embeddingBeginnerText(state.embeddingMode,stage,embeddingSnapshot))}</p>`;
 $('#embeddingFormula').innerHTML=`<span>技术细节 · 这一阶段发生的变换</span><code>${escapeHTML(stage.formula)}</code>`;
 $('#embeddingPrev').disabled=state.embeddingStage===0;
 $('#embeddingNext').disabled=state.embeddingStage===stages.length-1;
 $('#embeddingNext').textContent=state.embeddingStage===stages.length-1?'已到最后一步 ✓':`下一步：${stages[state.embeddingStage+1].k.split('/')[1].trim()} →`;
 renderEmbeddingMatrix(stage.matrix,embeddingSnapshot);
 $$('#embeddingSteps [data-embedding-stage]').forEach(b=>b.addEventListener('click',()=>{state.embeddingStage=+b.dataset.embeddingStage;renderEmbeddingPipeline()}));
 $$('[data-embed-row]').forEach(b=>b.addEventListener('click',()=>{state.selectedToken=+b.dataset.embedRow;renderEmbeddingPipeline();renderTokenDetail();refreshEmbeddingCanvas()}));
 refreshEmbeddingCanvas();
}
function refreshEmbeddingCanvas(){if(typeof window.refreshTokenEmbeddingPoints==='function')window.refreshTokenEmbeddingPoints()}
function initEmbeddingPipeline(){
 const input=$('#embeddingTextInput');if(!input)return;
 $('#embeddingTextInput').value=$('#promptInput')?.value||input.value;
 $$('[data-embedding-mode]').forEach(b=>b.addEventListener('click',()=>{state.embeddingMode=b.dataset.embeddingMode;state.embeddingStage=0;$$('[data-embedding-mode]').forEach(x=>x.classList.toggle('active',x===b));$('#embeddingUnderstanding').classList.toggle('rag-mode',state.embeddingMode==='rag');$('#embeddingPoolingSelect').disabled=state.embeddingMode!=='rag';renderEmbeddingPipeline()}));
 $('#embeddingPoolingSelect').disabled=true;
 $('#embeddingPoolingSelect').addEventListener('change',e=>{state.embeddingPooling=e.target.value;renderEmbeddingPipeline();});
 $('#syncEmbeddingPrompt').addEventListener('click',()=>{input.value=$('#promptInput').value;state.embeddingStage=0;renderEmbeddingPipeline();toast('已同步当前 Prompt')});
 $('#encodeEmbeddingText').addEventListener('click',()=>{state.embeddingStage=0;renderEmbeddingPipeline();toast(state.embeddingMode==='llm'?'已重新生成 Token 输入向量':'已重新生成 RAG 教学句向量')});
 $('#embeddingPrev').addEventListener('click',()=>{state.embeddingStage=Math.max(0,state.embeddingStage-1);renderEmbeddingPipeline()});
 $('#embeddingNext').addEventListener('click',()=>{const n=embeddingStages(state.embeddingMode,embeddingSnapshot).length;state.embeddingStage=Math.min(n-1,state.embeddingStage+1);renderEmbeddingPipeline()});
 renderEmbeddingPipeline();
}
function tokenAffinity(a,b,i,j){let x=a.toLowerCase(),y=b.toLowerCase();let same=x===y?1:0;let common=[...x].filter(c=>y.includes(c)).length/Math.max(1,Math.min(x.length,y.length));let semantic=(hashFeature(x+y)%100)/100*.22;let proximity=1/(1+Math.abs(i-j)*.38);return .08+same*.65+common*.35+proximity*.34+semantic}
function currentAttentionTokens(){let t=(state.tokens.length?state.tokens:tokenize(state.prompt)).filter(x=>x.type!=='punct').slice(0,9).map(x=>x.text);return t.length?t:['AI','模型','理解','上下文']}
function buildAttention(){const m=buildTransformerMath();return {toks:m.toks,weights:m.weights}}
function renderAttention(){const {toks,weights}=buildAttention();state.attentionRow=Math.min(state.attentionRow,toks.length-1);let html=`<div class="matrix-grid" style="--cols:${toks.length}"><div class="matrix-row header"><span></span>${toks.map((t,j)=>`<span class="col-name">${escapeHTML(t.slice(0,5))}</span>`).join('')}</div>${toks.map((t,i)=>`<div class="matrix-row"><button class="row-name" data-attn-row="${i}" style="border:0;background:none;cursor:pointer;color:${i===state.attentionRow?'#557fc8':'#8290a5'};font-weight:${i===state.attentionRow?'800':'500'}">${escapeHTML(t.slice(0,5))}</button>${weights[i].map((w,j)=>{const opacity=j<=i?.12+w*.78:0.035;return `<button class="matrix-cell ${i===state.attentionRow?'chosen':''}" data-attn-row="${i}" data-attn-col="${j}" title="${escapeHTML(t)} → ${escapeHTML(toks[j])}: ${(w*100).toFixed(1)}%" style="background:rgba(111,139,221,${opacity});${j>i?'cursor:not-allowed;':''}" ${j>i?'disabled':''}></button>`}).join('')}</div>`).join('')}</div>`;$('#attentionMatrix').innerHTML=html;renderAttentionDetail(toks,weights)}
function renderAttentionDetail(toks,weights){const row=state.attentionRow;const arr=weights[row];$('#attentionDetail').querySelector('.attention-detail-top').innerHTML=`<span>当前 Query</span><b>${escapeHTML(toks[row])}</b>`;$('#attentionBars').innerHTML=arr.map((v,j)=>({v,j})).filter(x=>x.v>.001).sort((a,b)=>b.v-a.v).map(x=>`<div class="attn-bar-row"><span>${escapeHTML(toks[x.j].slice(0,5))}</span><div class="attn-bar-track"><i style="width:${(x.v*100).toFixed(1)}%"></i></div><span>${(x.v*100).toFixed(0)}%</span></div>`).join('')}
$('#attentionMatrix').addEventListener('click',e=>{const b=e.target.closest('[data-attn-row]');if(!b)return;state.attentionRow=+b.dataset.attnRow;renderAttention();renderTransformerMechanism()});
let candidates=[{t:'智能',l:3.4},{t:'模型',l:3.05},{t:'数据',l:2.7},{t:'系统',l:2.35},{t:'信息',l:1.9},{t:'工具',l:1.55},{t:'结果',l:1.24},{t:'方法',l:.98}];
function softmax(vals,temp){const scaled=vals.map(v=>v/Math.max(.05,temp)),max=Math.max(...scaled),ex=scaled.map(v=>Math.exp(v-max)),sum=ex.reduce((a,b)=>a+b,0);return ex.map(x=>x/sum)}
function renderDecoder(){const temp=+$('#temperature').value,k=+$('#topK').value;$('#temperatureValue').textContent=temp.toFixed(1);$('#topKValue').textContent=k;const sorted=buildTransformerMath().logits.map(x=>({t:x.t,l:x.l})).sort((a,b)=>b.l-a.l),probs=softmax(sorted.map(c=>c.l),temp),top=sorted.slice(0,k),topProb=softmax(top.map(c=>c.l),temp);const maxLog=sorted[0].l;$('#logitsBars').innerHTML=sorted.slice(0,6).map(c=>`<div class="candidate-row"><span>${c.t}</span><div class="candidate-track"><i style="width:${Math.max(4,c.l/maxLog*100)}%"></i></div><small>${c.l.toFixed(2)}</small></div>`).join('');$('#topkBars').innerHTML=top.map((c,i)=>`<div class="candidate-row"><span>${c.t}</span><div class="candidate-track"><i style="width:${topProb[i]/Math.max(...topProb)*100}%"></i></div><small>${(topProb[i]*100).toFixed(1)}%</small></div>`).join('');const rand=Math.random(),cum=[];let s=0;topProb.forEach((p,i)=>{s+=p;cum.push(s)});let idx=cum.findIndex(v=>rand<=v);if(idx<0)idx=top.length-1;$('#chosenToken').textContent=top[idx].t;$('#decodeExplain').textContent=`Temperature = ${temp.toFixed(1)}，Top-K = ${k}。当前保留 ${k} 个候选，重新抽样后选择「${top[idx].t}」。温度越低，概率越集中在高分候选；温度越高，分布越平缓。`}
$('#temperature').addEventListener('input',renderDecoder);$('#topK').addEventListener('input',renderDecoder);$('#sampleAgain').addEventListener('click',renderDecoder);
const generationTokens=['模型','会','根据','上下文','逐步','预测','下一个','Token','。'];
function renderGeneration(){const n=state.generationIndex;$('#generatedSequence').innerHTML=n?generationTokens.slice(0,n).map(t=>`<span>${escapeHTML(t)}</span>`).join(''):'<span class="generation-empty">等待生成……</span>';$('#generationProgress').textContent=`${n} / ${generationTokens.length}`;$('#generateNext').disabled=n>=generationTokens.length;$('#generateNext').textContent=n>=generationTokens.length?'生成完成 ✓':'逐步生成 Token →';if(n===generationTokens.length)markComplete('transformer')}
$('#generateNext').addEventListener('click',()=>{if(state.generationIndex<generationTokens.length)state.generationIndex++;renderGeneration()});$('#resetGeneration').addEventListener('click',()=>{state.generationIndex=0;renderGeneration()});

// RAG pipeline: local, inspectable teaching encoder
const sampleDocument=$('#ragDocument').value;
function parseAndClean(raw){let text=raw.replace(/\r\n?/g,'\n');const log=[];if($('#cleanWhitespace').checked){const before=text.length;text=text.split('\n').map(x=>x.replace(/[ \t]+$/g,'').replace(/^[ \t]+/g,'')).join('\n').replace(/\n{3,}/g,'\n\n');log.push(`空白归一：${before-text.length} 个多余空白字符被压缩`)}if($('#cleanDuplicates').checked){const paras=text.split(/\n\s*\n/),seen=new Set(),dedup=[];let removed=0;paras.forEach(p=>{const key=p.trim().toLowerCase();if(key&&seen.has(key))removed++;else{if(key)seen.add(key);dedup.push(p)}});text=dedup.join('\n\n');log.push(`重复段落检测：移除 ${removed} 个重复段落`)}if($('#cleanBoilerplate').checked){const lines=text.split('\n'),filtered=lines.filter(line=>!/^(page\s*\d+|confidential|copyright\s|all rights reserved|\d+\s*\/\s*\d+)$/i.test(line.trim()));log.push(`页眉页脚过滤：移除 ${lines.length-filtered.length} 行疑似模板文本`);text=filtered.join('\n')}return {text,log}}
function sectionize(text){const parts=text.split(/(?=^#{1,6}\s)/m).filter(p=>p.trim());return parts.map((part,i)=>{const m=part.match(/^#{1,6}\s*(.+)/);return {title:m?m[1].trim():`未命名段落 ${i+1}`,text:part.trim()}})}
function makeChunks(text,size,overlap){const sections=sectionize(text),out=[];for(const s of sections){const content=s.text,base=text.indexOf(content);if(content.length<=size){out.push({title:s.title,text:content,section:s.title,start:base,end:base+content.length,overlapChars:0});continue}let start=0;while(start<content.length){let end=Math.min(start+size,content.length);if(end<content.length){const cut=content.lastIndexOf('。',end);const cut2=content.lastIndexOf('\n',end);const best=Math.max(cut,cut2);if(best>start+size*.55)end=best+1}const slice=content.slice(start,end).trim();if(slice)out.push({title:s.title,text:slice,section:s.title,start:base+start,end:base+end,overlapChars:start?Math.min(overlap,end-start):0});if(end>=content.length)break;start=Math.max(start+1,end-overlap)}}return out.map((c,i)=>({...c,id:`CH-${String(i+1).padStart(3,'0')}`,chars:c.text.length,vector:null,stored:false}))}
function featureTokens(text){const lower=text.toLowerCase(),features=[];const re=/[a-z0-9_+-]+|[\u3400-\u9fff]+/g;let m;while((m=re.exec(lower))){const tok=m[0];if(/[\u3400-\u9fff]/.test(tok)){features.push(tok);for(let n=2;n<=Math.min(4,tok.length);n++)for(let i=0;i<=tok.length-n;i++)features.push(tok.slice(i,i+n))}else if(tok.length>1)features.push(tok)}return features}
function encodeTeaching(text){const dims=24,vec=Array(dims).fill(0);featureTokens(text).forEach((f,i)=>{const h=hashFeature(f),idx=h%dims,sign=(h%7===0?-1:1);vec[idx]+=sign*(1+Math.min(f.length,5)*.12);vec[(idx*7+11)%dims]+=sign*.17});const norm=Math.sqrt(vec.reduce((a,b)=>a+b*b,0))||1;return vec.map(x=>x/norm)}
function cosine(a,b){let dot=0,na=0,nb=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];na+=a[i]*a[i];nb+=b[i]*b[i]}return dot/(Math.sqrt(na*nb)||1)}
function renderRagStageScene(stage,{title,input,operation,output,detail='',artifact=''}={}){
 const root=$('#ragStageLab');if(!root)return;const names=['DOCUMENT LOAD','PARSE & CLEAN','CHUNK GENERATION','VECTOR ENCODING','VECTOR STORAGE'];
 root.innerHTML=`<div class="rag-stage-scene"><div class="rag-stage-scene-head"><div><small>${names[stage]||'RAG EXECUTION'}</small><b>${escapeHTML(title||'正在处理')}</b></div><span class="rag-stage-counter">STEP ${stage+1} / 5</span></div><div class="rag-operation-board"><div class="rag-operation-node input"><small>INPUT</small><b>${escapeHTML(input||'')}</b></div><div class="rag-operation-arrow"><i>→</i><small>执行</small></div><div class="rag-operation-node operation"><small>OPERATION</small><b>${escapeHTML(operation||'')}</b></div><div class="rag-operation-arrow"><i>→</i><small>输出</small></div><div class="rag-operation-node output"><small>OUTPUT</small><b>${escapeHTML(output||'')}</b></div></div>${detail?`<p class="rag-operation-detail">${escapeHTML(detail)}</p>`:''}${artifact?`<div class="rag-operation-artifact">${artifact}</div>`:''}</div>`;
}
function setRagPipelineStage(index,statusText='执行中'){
 $$('.pipeline-item').forEach((el,i)=>{el.classList.toggle('current',i===index);el.classList.toggle('done',i<index);$('em',el).textContent=i<index?'已完成':i===index?statusText:'等待'});
 $$('.rag-step').forEach((el,i)=>{el.classList.toggle('done',i<index);el.classList.toggle('active',i===index)});
 $('#ragStatus').textContent=statusText;
}
function ragChunkArtifact(chunks){return `<div class="rag-chunk-artifact">${chunks.slice(0,6).map((c,i)=>`<article style="--delay:${i*70}ms"><div><b>${c.id}</b><span>${c.chars} chars · ${c.overlapChars||0} overlap</span></div><p>${escapeHTML(c.text.slice(0,112))}${c.text.length>112?'…':''}</p><small>字符位置 ${c.start}–${c.end}</small></article>`).join('')}${chunks.length>6?`<small class="rag-more-count">另有 ${chunks.length-6} 个 Chunk</small>`:''}</div>`}
function ragVectorArtifact(chunk,done,total){if(!chunk)return '';return `<div class="rag-vector-artifact"><div><b>${chunk.id} · ${done}/${total} 已编码</b><small>24 维教学特征向量 · 当前 Chunk 的真实计算结果（规则编码器）</small></div><div class="rag-vector-bars">${chunk.vector.map((v,i)=>`<span style="--h:${Math.max(5,Math.abs(v)*46)}px;--delay:${i*22}ms"><i></i><em>${v.toFixed(2)}</em></span>`).join('')}</div></div>`}
function processDocument(){
 const raw=$('#ragDocument').value.trim();if(!raw){toast('请先添加文档内容');return}
 const run=++state.ragRunId,size=+$('#chunkSize').value,overlap=Math.min(+$('#chunkOverlap').value,Math.floor(size*.4));
 state.processing=true;state.ragLoaded=false;state.chunks=[];state.vectorData=[];state.cleanLog=[];state.cleanedText='';$('#retrieveBtn').disabled=true;$('#loadDocument').disabled=true;$('#chunkCount').textContent='处理中';
 setRagPipelineStage(0,'读取中');renderRagStageScene(0,{title:'读取原始文档',input:`${raw.length} 个字符`,operation:'读取文本与来源信息',output:`${raw.split(/\n/).length} 行 / ${new Blob([raw]).size} bytes`,detail:'先取得完整原文，后续清洗和切块都基于同一份源文本。',artifact:`<pre class="rag-source-preview">${escapeHTML(raw.slice(0,360))}${raw.length>360?'…':''}</pre>`});
 setTimeout(()=>{
  if(run!==state.ragRunId)return;
  setRagPipelineStage(1,'清洗中');
  const cleaned=parseAndClean(raw);state.cleanedText=cleaned.text;state.cleanLog=[`读取源文档：${raw.length} 个字符`,...cleaned.log];
  renderRagStageScene(1,{title:'逐条执行清洗规则',input:`${raw.length} 字符原文`,operation:'空白归一 / 重复段落检查 / 页眉页脚过滤',output:`${cleaned.text.length} 字符清洗结果`,detail:cleaned.log.join('；')||'当前没有启用会改变文本的清洗规则。',artifact:`<div class="rag-clean-compare"><div><small>清洗前</small><p>${escapeHTML(raw.slice(0,170))}${raw.length>170?'…':''}</p></div><div><small>清洗后</small><p>${escapeHTML(cleaned.text.slice(0,170))}${cleaned.text.length>170?'…':''}</p></div></div>`});
  setTimeout(()=>{
   if(run!==state.ragRunId)return;
   setRagPipelineStage(2,'切分中');
   state.chunks=makeChunks(state.cleanedText,size,overlap);
   state.cleanLog.push(`结构解析：识别 ${sectionize(state.cleanedText).length} 个章节 / 段落`,`Chunking：目标 ${size} 字符，重叠 ${overlap} 字符`);
   state.chunks.forEach((c,i)=>c.id=`CH-${String(i+1).padStart(3,'0')}`);
   $('#chunkCount').textContent=`${state.chunks.length} CHUNKS`;renderRagInspector();
   renderRagStageScene(2,{title:'按结构和长度生成文本切片',input:`${state.cleanedText.length} 字符清洗文本`,operation:`按 ${size} 字符切分 / Overlap ${overlap}`,output:`生成 ${state.chunks.length} 个 Chunk`,detail:'每个 Chunk 都保留来源章节和字符位置；相邻切片可以共享一小段重叠文本。',artifact:ragChunkArtifact(state.chunks)});
   setTimeout(()=>{
    if(run!==state.ragRunId)return;
    setRagPipelineStage(3,'逐个编码');
    state.chunks.forEach(c=>{c.vector=null;c.stored=false});
    let cursor=0;
    const encodeNext=()=>{
      if(run!==state.ragRunId)return;
      if(cursor>=state.chunks.length){
        state.cleanLog.push(`Embedding：为 ${state.chunks.length} 个 Chunk 生成 24 维规则特征教学向量`);
        renderRagStageScene(3,{title:'所有 Chunk 已完成向量编码',input:`${state.chunks.length} 个文本切片`,operation:'Feature Hashing + L2 Normalization',output:`${state.chunks.length} × 24 维向量`,detail:'每个文本特征被映射到固定维度并进行 L2 归一化。这是可解释的教学编码器，不是训练好的语义模型。',artifact:ragVectorArtifact(state.chunks[0],state.chunks.length,state.chunks.length)});
        renderRagInspector();
        setTimeout(()=>{
          if(run!==state.ragRunId)return;
          setRagPipelineStage(4,'写入中');
          state.vectorData=state.chunks.map((c,i)=>{c.stored=true;return {id:c.id,vector:c.vector,text:c.text,metadata:{section:c.section,start:c.start,end:c.end,chars:c.chars}}});
          state.cleanLog.push(`Vector Store：保存 ${state.chunks.length} 条教学向量记录及元数据`);
          state.ragLoaded=true;state.processing=false;$('#loadDocument').disabled=false;$('#retrieveBtn').disabled=false;$('#ragStatus').textContent='已完成';renderRagInspector();
          renderRagStageScene(4,{title:'向量与原文、元数据建立关联',input:`${state.chunks.length} 条向量记录`,operation:'写入本地教学 Vector Store',output:`${state.vectorData.length} 条记录已保存`,detail:'每条记录都保留 ID、向量、原文、章节和字符位置，检索命中后可以回溯来源。',artifact:`<div class="rag-store-table"><div><b>ID</b><b>Vector</b><b>Source</b><b>Status</b></div>${state.vectorData.slice(0,6).map(r=>`<div><span>${r.id}</span><span>[${r.vector.slice(0,3).map(v=>v.toFixed(2)).join(', ')}, …]</span><span>${escapeHTML(r.metadata.section.slice(0,18))}</span><strong>已写入</strong></div>`).join('')}</div>`});
          $$('.rag-step').forEach((el,i)=>{el.classList.toggle('done',i<5);el.classList.toggle('active',i===5)});
          markComplete('rag');toast(`文档处理完成：${state.chunks.length} 个 Chunk 已逐个编码并保存`);
        },450);
        return;
      }
      const c=state.chunks[cursor];c.vector=encodeTeaching(c.text);state.vectorData.push({id:c.id,vector:c.vector,text:c.text,metadata:{section:c.section,start:c.start,end:c.end}});cursor++;
      renderRagStageScene(3,{title:`正在编码 ${c.id}`,input:c.text.slice(0,88),operation:'提取文本特征 → 映射到 24 维',output:`${cursor}/${state.chunks.length} 个 Chunk 已完成`,detail:'每完成一个 Chunk，就生成并归一化一个向量，而不是等全部结束后才显示结果。',artifact:ragVectorArtifact(c,cursor,state.chunks.length)});
      renderRagInspector();setTimeout(encodeNext,Math.max(90,Math.min(260,900/state.chunks.length)));
    };
    encodeNext();
   },550);
  },550);
 },450);
}
function updateRagConfigLabels(){const size=+$('#chunkSize').value;const maxOverlap=Math.max(0,Math.floor(size*.4));$('#chunkOverlap').max=String(maxOverlap);if(+$('#chunkOverlap').value>maxOverlap)$('#chunkOverlap').value=String(maxOverlap);$('#chunkSizeValue').textContent=`${size} 字符` ;$('#chunkOverlapValue').textContent=`${$('#chunkOverlap').value} 字符`;}
$('#loadDocument').addEventListener('click',processDocument);$('#restoreSample').addEventListener('click',()=>{$('#ragDocument').value=sampleDocument;$('#fileName').textContent='';toast('已恢复示例文档')});$('#chunkSize').addEventListener('input',updateRagConfigLabels);$('#chunkOverlap').addEventListener('input',updateRagConfigLabels);
function setInspectorTab(tab){state.inspectTab=tab;$$('[data-inspect]').forEach(b=>b.classList.toggle('active',b.dataset.inspect===tab));renderRagInspector()}
$$('[data-inspect]').forEach(b=>b.addEventListener('click',()=>setInspectorTab(b.dataset.inspect)));
function renderRagInspector(){const root=$('#ragInspector');if(!state.ragLoaded&&!(state.processing&&state.chunks.length)){root.innerHTML='<div class="inspect-empty"><div>▤</div><b>等待文档处理</b><span>加载文档后，这里会展示每个 Chunk 的内容和元数据。</span></div>';return}if(state.inspectTab==='chunks'){root.innerHTML=state.chunks.map((c,i)=>`<div class="chunk-card ${i===state.selectedChunk?'selected':''}" data-chunk="${i}"><div class="chunk-card-top"><span class="chunk-id">${c.id}</span><span class="chunk-meta">${c.chars} chars · ${escapeHTML(c.section.slice(0,18))}</span></div><p>${escapeHTML(c.text)}</p></div>`).join('')||'<div class="inspect-empty">没有生成 Chunk</div>'}else if(state.inspectTab==='vectors'){root.innerHTML=state.chunks.map((c,i)=>c.vector?`<div class="chunk-vector"><b>${c.id} · ${c.vector.length} dimensions</b><div class="vector-code">${c.vector.slice(0,16).map(v=>`<i style="height:${5+Math.abs(v)*45}px;opacity:${.45+Math.abs(v)*.5}"></i>`).join('')}</div><div class="vector-values">[${c.vector.slice(0,8).map(v=>v.toFixed(3)).join(', ')}, …]</div></div>`:`<div class="chunk-vector pending"><b>${c.id} · 等待向量化</b><div class="vector-values">当前步骤尚未执行到 Embedding。</div></div>`).join('')}else{root.innerHTML=state.cleanLog.map((line,i)=>`<div class="clean-log"><i>✓</i><span>${escapeHTML(line)}</span></div>`).join('')}}
$('#ragInspector').addEventListener('click',e=>{const c=e.target.closest('[data-chunk]');if(!c)return;state.selectedChunk=+c.dataset.chunk;if(state.inspectTab!=='chunks')setInspectorTab('chunks');else renderRagInspector()});
function retrieve(){if(!state.ragLoaded){toast('请先加载文档');return}const query=$('#ragQuery').value.trim();if(!query){toast('请输入检索问题');return}const qv=encodeTeaching(query),qf=new Set(featureTokens(query));const ranked=state.chunks.map(c=>{const cv=cosine(qv,c.vector);const cf=new Set(featureTokens(c.text));let overlap=0;qf.forEach(f=>{if(cf.has(f))overlap++});const lexical=overlap/(qf.size||1);return {...c,score:Math.max(0,cv*.62+lexical*.38),semantic:cv,lexical}}).sort((a,b)=>b.score-a.score);const k=+$('#ragTopK').value,top=ranked.slice(0,k);$('#retrievalResult').innerHTML=top.map((c,i)=>`<div class="retrieval-chunk"><div class="retrieval-rank">${i+1}</div><div><b>${c.id} · ${escapeHTML(c.section)}</b><p>${escapeHTML(c.text)}</p></div><div class="retrieval-score-detail"><b>${c.score.toFixed(3)}</b><small>综合分</small><span>语义 ${c.semantic.toFixed(2)} · 词项 ${c.lexical.toFixed(2)}</span></div></div>`).join('');const context=top.map((c,i)=>`[${i+1}] ${c.text}`).join('\n');$('#ragAnswer').hidden=false;$('#ragAnswer').innerHTML=`<b>增强后的 Prompt（教学示意）</b><p>系统把用户问题「${escapeHTML(query)}」与检索到的 ${top.length} 个片段一起交给 LLM。示意上下文：${escapeHTML(context.slice(0,600))}${context.length>600?'…':''}</p><div class="source-citations">${top.map(c=>`<span>${c.id} · ${escapeHTML(c.section.slice(0,16))}</span>`).join('')}</div>`;$$('.rag-step').forEach((el,i)=>{el.classList.toggle('done',i<5);el.classList.toggle('active',i===5)});markComplete('rag')}
$('#retrieveBtn').addEventListener('click',retrieve);
$('#chooseFile').addEventListener('click',()=>$('#fileInput').click());$('#fileInput').addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{$('#ragDocument').value=String(reader.result||'');$('#fileName').textContent=`已载入：${file.name} (${file.size.toLocaleString()} bytes)`;toast('文件已读取到浏览器，尚未上传到外部服务')};reader.onerror=()=>toast('读取文件失败，请尝试 TXT 或 MD');reader.readAsText(file)});
const upload=$('#uploadZone');['dragenter','dragover'].forEach(ev=>upload.addEventListener(ev,e=>{e.preventDefault();upload.classList.add('dragover')}));['dragleave','drop'].forEach(ev=>upload.addEventListener(ev,e=>{e.preventDefault();upload.classList.remove('dragover')}));upload.addEventListener('drop',e=>{const f=e.dataTransfer.files[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{$('#ragDocument').value=String(reader.result||'');$('#fileName').textContent=`已载入：${f.name}`;toast('文件已在本地读取')};reader.readAsText(f)});

// Agent evolution simulator
const agentStages=[
{title:'Prompt Engineering：把问题说明白',kicker:'STAGE 01 / INSTRUCTION DESIGN',tag:'提示词设计',desc:'切换阶段或运行统一任务，查看当前架构节点与执行轨迹。',nodes:[['用户目标','user-node'],['Prompt 模板','prompt-node'],['LLM','llm-node'],['输出答案','answer-node']],caption:'下方为当前阶段的节点顺序示意；运行后可逐步检查每一步的输出。',reasonTitle:'Prompt 的边界',reason:'提示词只能约束当前调用，无法自动管理长对话状态、动态检索知识、调用工具或处理任务失败。',caps:[1,0,0,0]},
{title:'Context Engineering：把信息准备好',kicker:'STAGE 02 / CONTEXT ASSEMBLY',tag:'上下文工程',desc:'切换阶段或运行统一任务，查看当前架构节点与执行轨迹。',nodes:[['用户目标','user-node'],['上下文组装','prompt-node'],['RAG / Memory','answer-node'],['LLM','llm-node'],['答案','answer-node']],caption:'下方为当前阶段的节点顺序示意；运行后可逐步检查每一步的输出。',reasonTitle:'Context 的边界',reason:'即使信息准备充分，如果任务需要真实查询、写入、执行或多步验证，模型仍缺少行动闭环。',caps:[1,1,0,0]},
{title:'Loop Engineering：让它持续行动',kicker:'STAGE 03 / REASON · ACT · OBSERVE',tag:'执行循环',desc:'切换阶段或运行统一任务，查看当前架构节点与执行轨迹。',nodes:[['用户目标','user-node'],['LLM 决策','llm-node'],['Tool 执行','answer-node'],['结果回填','prompt-node'],['继续 / 停止','llm-node']],caption:'下方为当前阶段的节点顺序示意；运行后可逐步检查每一步的输出。',reasonTitle:'Loop 的边界',reason:'Loop 带来行动能力，也带来新的风险：无限循环、工具副作用、权限越界、超时和状态丢失都需要系统治理。',caps:[1,1,1,0]},
{title:'Harness Engineering：让系统可靠运行',kicker:'STAGE 04 / RUNTIME GOVERNANCE',tag:'运行时工程',desc:'切换阶段或运行统一任务，查看当前架构节点与执行轨迹。',nodes:[['Gateway','user-node'],['Context / Memory','prompt-node'],['Policy / Budget','answer-node'],['Agent Loop + LLM','llm-node'],['Tool Runtime','answer-node'],['Trace / Eval','prompt-node']],caption:'下方为当前阶段的节点顺序示意；运行后可逐步检查每一步的输出。',reasonTitle:'Harness 之后仍然要进化',reason:'更可靠的 Harness 仍需要持续评测、观测、记忆治理、人工监督和权限边界。系统能力必须用真实任务验证。',caps:[1,1,1,1]},
{title:'Bounded RSI：先验证，再谨慎改进',kicker:'STAGE 05 / EVALUATE · IMPROVE · APPROVE',tag:'受控自我改进',desc:'切换阶段或运行统一任务，查看当前架构节点与执行轨迹。',nodes:[['失败记录','user-node'],['找出原因','prompt-node'],['提出规则改进','llm-node'],['沙箱测试','answer-node'],['人工审批 / 回滚','prompt-node']],caption:'下方为当前阶段的节点顺序示意；运行后可逐步检查每一步的输出。',reasonTitle:'自我改进的边界',reason:'系统只能提出和测试受限配置改动，不能无条件修改生产代码、权限或安全策略。',caps:[1,1,1,1,1] }
];
function renderAgentLevel(n){state.agentLevel=Math.max(0,Math.min(agentStages.length-1,n));const s=agentStages[state.agentLevel];$$('[data-agent-level]').forEach(b=>b.classList.toggle('active',+b.dataset.agentLevel===state.agentLevel));$('#agentStageKicker').textContent=s.kicker;$('#agentStageTitle').textContent=s.title;$('#agentStageTag').textContent=s.tag;$('#agentStageDesc').textContent=s.desc;$('#architectureCaption').textContent=s.caption;$('#agentArchitecture').innerHTML=s.nodes.map((node,i)=>`${i?'<div class="arch-arrow">→</div>':''}<div class="arch-node ${node[1]}">${escapeHTML(node[0])}</div>`).join('');const names=['明确目标与指令','准备资料与上下文','工具调用与多步执行','权限、预算、记录与评测','受控改进与回滚'];$('#capabilityList').innerHTML=names.map((x,i)=>`<div><i class="${s.caps[i]?'cap-on':'cap-off'}">${s.caps[i]?'✓':'—'}</i><span>${x}</span></div>`).join('');state.agentTraceRows=[];state.agentTraceIndex=0;$('#agentTrace').innerHTML='<div class="trace-placeholder"><span>▶</span><b>先看统一任务，再点击运行</b><small>系统将一次展示一个步骤；你可以自己控制节奏。</small></div>';}
$$('[data-agent-level]').forEach(b=>b.addEventListener('click',()=>renderAgentLevel(+b.dataset.agentLevel)));
const traces=[
[
 {t:'接收任务',d:'用户希望知道未来三天的天气，并计算平均温度。',type:'INPUT',actor:'用户',output:'目标：三天温度 + 平均值 + 一句建议'},
 {t:'把要求写清楚',d:'Prompt 明确城市、天数、计算方式和输出格式，但没有提供天气数据。',type:'PROMPT',actor:'Prompt',output:'清楚的任务说明，但缺少实时天气资料'},
 {t:'模型给出能力边界',d:'当前没有查询工具，也没有提供天气资料，因此不能编造三天温度。',type:'MODEL',actor:'LLM',output:'说明需要天气数据，不能声称已完成查询'}
],
[
 {t:'准备已有资料',d:'系统把一张示例天气卡片放进上下文：周一 26°C、周二 28°C、周三 27°C。',type:'CONTEXT',actor:'Context Manager',output:'三天预设数据 + 城市和单位说明'},
 {t:'模型读取资料',d:'模型现在能看到三天温度，不需要猜测，也不需要外部查询。',type:'MODEL',actor:'LLM',output:'已获得 26、28、27 三个数字'},
 {t:'根据资料计算',d:'把三天温度相加再除以 3：(26 + 28 + 27) ÷ 3 = 27。',type:'REASON',actor:'LLM',output:'平均温度：27°C'},
 {t:'给出带依据的回答',d:'回答注明这是示例天气卡片中的数据，不是真实天气预报。',type:'OUTPUT',actor:'LLM',output:'示例平均 27°C；建议按实际天气再决定穿着'}
],
[
 {t:'模型判断需要查询',d:'用户没有提供天气，模型判断需要使用 get_weather 工具。',type:'DECIDE',actor:'LLM',output:'提出 get_weather(city="新加坡", days=3)'},
 {t:'发出工具请求',d:'模型只生成工具名称和参数；此时工具还没有运行。',type:'TOOL CALL',actor:'LLM',output:'结构化工具调用请求'},
 {t:'运行环境执行工具',d:'教学运行时接收请求，并从固定示例数据中读取三天温度。',type:'ACTION',actor:'Tool Runtime',output:'预设数据：26°C、28°C、27°C'},
 {t:'工具返回 Observation',d:'工具把结果和单位交回 Agent，作为下一轮可见的信息。',type:'OBSERVATION',actor:'Weather Tool（模拟）',output:'Observation：三天温度与来源说明'},
 {t:'模型继续计算',d:'模型查看 Observation，计算平均值并组织一句建议。',type:'REASON',actor:'LLM',output:'平均温度 27°C + 建议草稿'},
 {t:'完成任务',d:'模型给出回答，并说明温度来自预设教学数据。',type:'STOP',actor:'LLM',output:'带有示例数据说明的最终答复'}
],
[
 {t:'接收请求并确认身份',d:'系统确认本次任务、当前用户和可以使用的工具范围。',type:'GATEWAY',actor:'Gateway',output:'Run ID、任务和用户身份'},
 {t:'检查是否允许查天气',d:'权限规则确认 get_weather 是允许的只读工具。',type:'POLICY',actor:'Policy Gate',output:'允许使用只读天气示例工具'},
 {t:'检查预算与限制',d:'设置最多 6 步、执行超时和最大调用次数，避免任务无限运行。',type:'BUDGET',actor:'Run Manager',output:'步数、时间和调用预算'},
 {t:'模型提出工具调用',d:'模型提交城市和天数参数，运行环境先检查参数格式。',type:'TOOL CALL',actor:'LLM + Schema Validator',output:'通过校验的工具请求'},
 {t:'工具执行并返回结果',d:'工具运行时从预设数据中取回三天温度；运行中不访问网络。',type:'TOOL',actor:'Tool Runtime',output:'26°C、28°C、27°C'},
 {t:'检查结果是否完整',d:'系统检查是否恰好有三天数据、单位是否一致、是否存在空值。',type:'VALIDATION',actor:'Result Validator',output:'三天数据完整，平均值 27°C'},
 {t:'记录并安全停止',d:'系统保存步骤、输入输出和耗时；任务完成后释放运行状态。',type:'TRACE / STOP',actor:'Trace + Eval',output:'可回看的执行记录和完成状态'}
],
[
 {t:'发现一次失败记录',d:'评测发现：旧版规则有时只把前两天相加，漏掉第三天。',type:'EVAL',actor:'Evaluation',output:'问题：平均值计算漏掉一个日期'},
 {t:'找出失败原因',d:'检查轨迹后确认，计算规则没有核对日期数量。',type:'ANALYSIS',actor:'分析步骤',output:'根因：缺少“数据条数必须等于请求天数”的检查'},
 {t:'提出一条小改进',d:'建议在计算前加入规则：先核对数据条数，再计算平均值。',type:'PROPOSAL',actor:'改进提案',output:'Skill 规则草案：检查天数和单位'},
 {t:'在隔离样例里测试',d:'用两天、三天、缺少一天三组固定样例测试新规则。',type:'SANDBOX',actor:'Sandbox Test',output:'完整数据通过；缺失数据被正确拦截'},
 {t:'评测门禁检查',d:'比较改动前后的固定测试结果，并检查是否引入其他错误。',type:'EVAL GATE',actor:'Eval Gate',output:'示例回归测试全部通过'},
 {t:'人工批准或回滚',d:'通过后由负责人决定是否发布；不通过则保留旧版本并回滚。',type:'HUMAN REVIEW',actor:'负责人',output:'批准发布或回到上一个版本'}
]
];
function agentRuntimeSnapshot(level,index){
 const runtime={goal:'查未来三天气温，并计算平均值',context:'尚未准备',toolCall:'尚未请求工具',observation:'尚无工具返回',policy:'未设置运行策略',budget:'未设置预算',trace:'尚未记录',result:'尚未生成'};
 if(level===0){if(index>=1)runtime.context='Prompt：查询城市天气、未来三天、计算平均值并给建议';if(index>=2){runtime.result='模型说明：当前没有天气数据或查询工具，不能编造结果';runtime.trace='记录模型能力边界与停止原因';}}
 if(level===1){if(index>=0)runtime.context='示例资料：周一 26°C / 周二 28°C / 周三 27°C';if(index>=1)runtime.observation='模型已读取 3 个温度值';if(index>=2)runtime.result='(26 + 28 + 27) ÷ 3 = 27°C';if(index>=3)runtime.trace='最终答复附带“预设示例数据”说明';}
 if(level===2){if(index>=0)runtime.context='当前上下文缺少天气数据';if(index>=1)runtime.toolCall='{ name: "get_weather", city: "新加坡", days: 3 }';if(index>=2)runtime.observation='Tool Result：[{day:1,temp:26},{day:2,temp:28},{day:3,temp:27}]';if(index>=3)runtime.context='Observation 已追加到上下文，模型可读取工具返回';if(index>=4)runtime.result='平均值：27°C；生成建议草稿';if(index>=5)runtime.trace='Agent Loop 收到完成信号并停止';}
 if(level===3){runtime.policy='只允许只读工具 get_weather';runtime.budget='最大 6 步 · 单次工具调用 · 本地示例';if(index>=0)runtime.trace='Run ID: demo-weather-001';if(index>=1)runtime.toolCall='get_weather · read-only · 参数待校验';if(index>=2)runtime.toolCall='Schema 校验通过：city=新加坡 / days=3';if(index>=3)runtime.observation='工具返回 26°C、28°C、27°C';if(index>=4)runtime.result='校验：3 条数据完整 / 单位一致 / 平均值 27°C';if(index>=5)runtime.trace='事件写入 Trace：gateway → policy → tool → validator → stop';}
 if(level===4){if(index>=0)runtime.trace='失败样本：漏掉第三天温度，Eval 标记失败';if(index>=1)runtime.context='根因：计算前没有检查日期数量';if(index>=2)runtime.toolCall='Proposal：新增 count(data) === requested_days 规则';if(index>=3)runtime.observation='Sandbox：2 天 / 3 天 / 缺失数据三组用例已执行';if(index>=4)runtime.result='Eval Gate：完整数据通过；缺失数据被拦截';if(index>=5)runtime.policy='等待人工审批；可发布或回滚，未自动修改生产配置';}
 return runtime;
}
function agentRuntimeHTML(level,index){const d=agentRuntimeSnapshot(level,index);const entries=[['当前 Context',d.context,'context'],['Tool Call',d.toolCall,'tool'],['Observation',d.observation,'observation'],['Policy / Budget',`${d.policy}\n${d.budget}`,'policy'],['Trace / Result',`${d.trace}\n${d.result}`,'trace']];return `<div class="agent-runtime-scene"><div class="agent-runtime-head"><div><small>RUNTIME STATE · 随当前步骤更新</small><b>系统此刻持有哪些数据？</b></div><span>状态快照 ${index+1}</span></div><div class="agent-runtime-grid">${entries.map(([name,value,kind],i)=>`<article class="agent-runtime-card ${value.includes('尚未')||value.includes('未设置')?'empty':''}" style="--delay:${i*55}ms"><small>${name}</small><b>${escapeHTML(value).replace(/\n/g,'<br>')}</b></article>`).join('')}</div><div class="agent-runtime-event"><span>当前事件</span><code>${escapeHTML(state.agentTraceRows[index]?.type||'EVENT')} → ${escapeHTML(state.agentTraceRows[index]?.actor||'Runtime')}</code><i class="agent-event-pulse"></i></div></div>`}
function renderAgentTraceStep(){const root=$('#agentTrace');const rows=state.agentTraceRows;const i=state.agentTraceIndex;if(!rows.length)return;const r=rows[i];const pct=Math.round((i+1)/rows.length*100);root.innerHTML=`<div class="trace-step-card"><div class="trace-step-meta"><span>第 ${i+1} 步 / 共 ${rows.length} 步</span><b>执行者：${escapeHTML(r.actor)}</b></div><div class="trace-progress"><i style="width:${pct}%"></i></div><div class="trace-step-main"><span class="trace-type">${escapeHTML(r.type)}</span><h4>${escapeHTML(r.t)}</h4><p>${escapeHTML(r.d)}</p></div><div class="trace-output"><small>这一步留下什么</small><b>${escapeHTML(r.output)}</b></div>${agentRuntimeHTML(state.agentLevel,i)}<div class="trace-step-controls"><button class="soft-btn" data-agent-trace-delta="-1" ${i===0?'disabled':''}>← 上一步</button><span>${pct}%</span><button class="btn btn-primary btn-small" data-agent-trace-delta="1" ${i===rows.length-1?'disabled':''}>${i===rows.length-1?'已完成':'下一步 →'}</button></div><small class="trace-simulation-note">教学模拟：天气数据为预设值，不联网、不执行真实工具或修改模型。</small></div>`}
$('#runAgentTrace').addEventListener('click',()=>{state.agentTraceRows=traces[state.agentLevel];state.agentTraceIndex=0;renderAgentTraceStep();toast(`已开始 ${agentStages[state.agentLevel].tag} 演示，请逐步查看 ${state.agentTraceRows.length} 个步骤`) });
$('#agentTrace').addEventListener('click',e=>{const b=e.target.closest('[data-agent-trace-delta]');if(!b||b.disabled)return;state.agentTraceIndex=Math.max(0,Math.min(state.agentTraceRows.length-1,state.agentTraceIndex+Number(b.dataset.agentTraceDelta)));renderAgentTraceStep();if(state.agentTraceIndex===state.agentTraceRows.length-1){markComplete('agent');toast('已完成当前阶段的演示轨迹。')}});

// Evolution map
const eras=[
{year:'2013 前后',title:'词向量：让语言进入可计算的空间',body:'以 Word2Vec 等方法为代表，模型从上下文中学习词语的稠密向量表示，为后续 Embedding 思想和神经网络语言建模提供重要基础。',concept:'Embedding'},
{year:'2017',title:'Transformer：用 Attention 建模序列关系',body:'《Attention Is All You Need》提出 Transformer 架构，以 Self-Attention 为核心，提升序列建模的并行能力，并成为后续许多大模型的重要基础。',concept:'Transformer'},
{year:'2018–2021',title:'预训练大模型：先学习通用语言模式',body:'模型先在大规模语料上进行预训练，再通过微调适配具体任务。规模化预训练让一个模型能够迁移到更多语言任务。',concept:'LLM'},
{year:'2022–2023',title:'指令跟随与工具使用：从续写走向执行意图',body:'指令微调和人类反馈等方法提升了模型遵循用户意图的能力；函数 / 工具调用让模型能够提出结构化动作请求。',concept:'Tool Calling'},
{year:'2023–2024',title:'RAG 与 Agent 工作流：连接知识和外部行动',body:'检索增强生成让模型使用外部文档；Agent Loop 将模型与工具连接成多步执行闭环，让系统可以根据观察结果调整下一步。',concept:'RAG'},
{year:'持续演进',title:'Harness、多模态与评测：让系统更可靠',body:'模型能力之外，工程重点逐渐扩展到长短期记忆、权限、安全、可观测、评测门禁与多模态交互。不同能力常在同一系统中组合使用。',concept:'Harness'}
];
function setEra(n){$$('[data-era]').forEach(b=>b.classList.toggle('active',+b.dataset.era===n));const e=eras[n];$('#eraDetail').innerHTML=`<span class="era-year">${e.year}</span><div><b>${e.title}</b><small>选择概念可查看完整知识说明。</small></div><button class="inline-link" data-concept="${escapeHTML(e.concept)}">查看「${escapeHTML(e.concept)}」概念 ↗</button>`}
$$('[data-era]').forEach(b=>b.addEventListener('click',()=>setEra(+b.dataset.era)));

// Glossary search + category
const glossaryItems=Object.entries(concepts).filter(([k])=>!['How to use','AI System'].includes(k)).map(([name,c])=>({name,...c}));let glossaryCategory='all';
function renderGlossary(){const q=($('#glossarySearch')?.value||'').trim().toLowerCase();const list=glossaryItems.filter(c=>(glossaryCategory==='all'||({模型基础:'model','RAG 与检索':'rag','Agent 工程':'agent','进阶主题':'advanced','推理工程':'advanced'}[c.cat]===glossaryCategory))&&(!q||[c.name,c.cat,c.lead,c.why].join(' ').toLowerCase().includes(q)));$('#glossaryGrid').innerHTML=list.map(c=>`<button type="button" class="glossary-card ${state.selectedConcept===c.name?'selected':''}" data-open-concept="${escapeHTML(c.name)}"><span class="glossary-card-top"><span>${escapeHTML(c.cat.toUpperCase())}</span><i>${(c.related||[]).length} RELATED</i></span><b>${escapeHTML(c.name)}</b><small>${escapeHTML(c.lead)}</small><em>查看完整概念 ↗</em></button>`).join('')||'<div class="inspect-empty" style="grid-column:1/-1;height:150px"><b>没有找到匹配概念</b><span>换个关键词试试，例如 Token、RAG、Agent 或 Memory。</span></div>';if(state.selectedConcept)renderGlossaryDetail(state.selectedConcept)}
$('#glossarySearch').addEventListener('input',renderGlossary);$$('[data-category]').forEach(b=>b.addEventListener('click',()=>{glossaryCategory=b.dataset.category;$$('[data-category]').forEach(x=>x.classList.toggle('active',x===b));renderGlossary()}));

function bindInlineConceptLinks(root=document){
 const skipTags=new Set(['SCRIPT','STYLE','TEXTAREA','INPUT','BUTTON','A','SELECT','OPTION','SVG','CANVAS','CODE','PRE','KBD']);
 const terms=[...Object.keys(concepts).map(k=>[k,k]),...Object.entries(conceptAliases)];
 const filtered=terms.filter(([alias,canonical])=>alias.length>=2&&concepts[canonical]);
 filtered.sort((a,b)=>b[0].length-a[0].length);
 const patterns=filtered.map(([alias])=>{const escaped=alias.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');return /^[A-Za-z0-9]/.test(alias)?`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`:escaped;});
 const matcher=new RegExp(patterns.join('|'),'gi');
 const canonical=new Map(filtered.map(([alias,name])=>[alias.toLowerCase(),name]));
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(node){const parent=node.parentElement;if(!parent||skipTags.has(parent.tagName)||parent.closest('[data-concept],[data-inline-concept],.concept-inline-link,.glossary-grid,.glossary-detail-panel,.token-chip,.token-chip-row,.attention-matrix'))return NodeFilter.FILTER_REJECT;if(!node.nodeValue||!matcher.test(node.nodeValue)){matcher.lastIndex=0;return NodeFilter.FILTER_REJECT;}matcher.lastIndex=0;return NodeFilter.FILTER_ACCEPT;}});
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 for(const node of nodes){const text=node.nodeValue;matcher.lastIndex=0;let last=0,match,fragment=document.createDocumentFragment();while((match=matcher.exec(text))){if(match.index>last)fragment.appendChild(document.createTextNode(text.slice(last,match.index)));const alias=match[0],name=canonical.get(alias.toLowerCase())||alias;const link=document.createElement('span');link.className='concept-inline-link';link.setAttribute('role','button');link.setAttribute('tabindex','0');link.setAttribute('aria-label',`查看概念：${name}`);link.dataset.inlineConcept=name;link.title=`查看「${name}」概念`;link.textContent=alias;fragment.appendChild(link);last=match.index+alias.length;}if(last<text.length)fragment.appendChild(document.createTextNode(text.slice(last)));if(last>0)node.parentNode.replaceChild(fragment,node);}
}
let conceptLinkScanQueued=false;
const conceptObserver=new MutationObserver(()=>{if(conceptLinkScanQueued)return;conceptLinkScanQueued=true;requestAnimationFrame(()=>{conceptLinkScanQueued=false;bindInlineConceptLinks($('.page-wrap')||document.body);});});
const pageRoot=$('.page-wrap');if(pageRoot){bindInlineConceptLinks(pageRoot);conceptObserver.observe(pageRoot,{childList:true,subtree:true});}


// Token embedding space: animated perspective projection for teaching only
function initEmbeddingSpace(){
 const canvas=$('#embeddingCanvas');
 if(!canvas || canvas.dataset.embeddingSpaceReady==='1') return;
 canvas.dataset.embeddingSpaceReady='1';
 const ctx=canvas.getContext('2d');
 if(!ctx) return;
 let width=0,height=0,dpr=1,raf=0,angle=0,points=[],projectedPoints=[];
 let lastFrame=0;

 function refreshPoints(){
  const source=(embeddingSnapshot?.tokens?.length?embeddingSnapshot.tokens:(state.tokens.length?state.tokens:tokenize(state.prompt)).filter(token=>token.type!=='punct').slice(0,8));
  const vectors=embeddingSnapshot?.[state.embeddingMode==='rag'?'contextRows':'inputRows']||source.map((t,i)=>toyEmbeddingLookup(t.text||t.raw||String(t),i));
  const rawPoints=source.map((token,index)=>{
   const v=vectors[index]||Array(EMBEDDING_DIMS).fill(0);
   // Fixed linear projection from eight dimensions to three, followed by axis scaling.
   return {x:v[0]*.75+v[3]*.48+v[6]*.22,y:v[1]*.72+v[4]*.42-v[7]*.18,z:v[2]*.72+v[5]*.5,label:token.text||token.raw||String(token),type:token.type||'english',index};
  });
  const mean=axis=>rawPoints.reduce((sum,p)=>sum+p[axis],0)/(rawPoints.length||1);
  const center={x:mean('x'),y:mean('y'),z:mean('z')};
  const spread=axis=>Math.max(.001,...rawPoints.map(p=>Math.abs(p[axis]-center[axis])));
  const scale={x:spread('x'),y:spread('y'),z:spread('z')};
  points=rawPoints.map(p=>({...p,x:(p.x-center.x)/scale.x*92,y:(p.y-center.y)/scale.y*76,z:(p.z-center.z)/scale.z*82}));
  const count=$('#embeddingPointCount');
  if(count) count.textContent=`${points.length} points`;
 }

 function draw(timestamp=0){
  raf=0;
  if(!width || !height || document.hidden) return;
  const delta=lastFrame?Math.min((timestamp-lastFrame)/1000,.05):1/60;
  lastFrame=timestamp;
  angle+=(window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:.24*delta);
  ctx.clearRect(0,0,width,height);

  const cx=width/2,cy=height/2;
  const radiusX=Math.min(width*.29,245);
  const radiusY=Math.min(height*.34,94);
  const cos=Math.cos(angle),sin=Math.sin(angle);

  // A clean projection plane and three axes. All drawing uses CSS-pixel units;
  // the backing bitmap is resized to the visible canvas size by resize().
  ctx.save();
  ctx.strokeStyle='rgba(147,165,197,.24)';
  ctx.lineWidth=1;
  ctx.beginPath();
  ctx.ellipse(cx,cy,radiusX,radiusY*.48,0,0,Math.PI*2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx-radiusX,cy);ctx.lineTo(cx+radiusX,cy);
  ctx.moveTo(cx,cy-radiusY);ctx.lineTo(cx,cy+radiusY);
  ctx.stroke();

  const projected=points.map(point=>{
   const rx=point.x*cos-point.z*sin;
   const rz=point.x*sin+point.z*cos;
   const perspective=300/(300+rz);
   return {
    ...point,
    px:cx+(rx/120)*radiusX*perspective,
    py:cy+(point.y/120)*radiusY*perspective,
    depth:perspective,
    z:rz
   };
  }).sort((a,b)=>a.z-b.z);
  projectedPoints=projected;

  projected.forEach(point=>{
   const selected=point.index===state.selectedToken;
   const color=point.type==='chinese'?'#7299e2':point.type==='english'?'#9a8bde':'#a8b4c4';
   const dotRadius=selected?5.2:2.8+Math.min(point.depth,1.5)*.9;
   ctx.globalAlpha=.58+Math.min(point.depth,1.5)*.25;
   ctx.fillStyle=color;
   ctx.beginPath();
   ctx.arc(point.px,point.py,dotRadius,0,Math.PI*2);
   ctx.fill();
   if(selected){
    ctx.globalAlpha=.9;ctx.strokeStyle='#5f87d4';ctx.lineWidth=1.2;
    ctx.beginPath();ctx.arc(point.px,point.py,9,0,Math.PI*2);ctx.stroke();
   }
   if(width>520 && selected){
    ctx.globalAlpha=.95;ctx.font='bold 10px Segoe UI, Microsoft YaHei, sans-serif';
    ctx.fillStyle='#7c8ca5';ctx.fillText(point.label.slice(0,8),point.px+8,point.py-6);
   }
  });
  ctx.restore();
  if(!document.hidden) raf=requestAnimationFrame(draw);
 }

 window.refreshTokenEmbeddingPoints=refreshPoints;
 canvas.style.cursor='crosshair';
 canvas.addEventListener('click',event=>{
  const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
  let closest=null,distance=Infinity;
  projectedPoints.forEach(point=>{const d=Math.hypot(point.px-x,point.py-y);if(d<distance){distance=d;closest=point}});
  if(closest&&distance<24){state.selectedToken=closest.index;renderEmbeddingPipeline();renderTokenDetail();}
 });
 function resize(){
  const rect=canvas.getBoundingClientRect();
  // Pages are initially display:none. Do not freeze the backing bitmap at 20px;
  // ResizeObserver will call this again as soon as the Token page becomes visible.
  if(rect.width<80 || rect.height<80){width=0;height=0;return;}
  const nextDpr=Math.min(window.devicePixelRatio||1,2);
  const pixelWidth=Math.max(1,Math.round(rect.width*nextDpr));
  const pixelHeight=Math.max(1,Math.round(rect.height*nextDpr));
  if(canvas.width!==pixelWidth) canvas.width=pixelWidth;
  if(canvas.height!==pixelHeight) canvas.height=pixelHeight;
  width=rect.width;height=rect.height;dpr=nextDpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  refreshPoints();
  if(!raf && !document.hidden) raf=requestAnimationFrame(draw);
 }

 if('ResizeObserver' in window){
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
 }
 window.addEventListener('resize',resize,{passive:true});
 window.addEventListener('orientationchange',resize,{passive:true});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;lastFrame=0;}
  else if(!raf) resize();
 });
 const tokenContainer=$('#tokenChips');
 if(tokenContainer){
  const observer=new MutationObserver(()=>{refreshPoints();if(!raf && width && !document.hidden)raf=requestAnimationFrame(draw);});
  observer.observe(tokenContainer,{childList:true,subtree:true});
 }
 // Resize immediately when the page is already visible; ResizeObserver handles
 // the important hidden -> visible transition when users enter this module.
 resize();
}

// Semantic space lab: a draggable 3D embedding space plus an HNSW vector store demo.
// Both halves are teaching simulations: vectors, node counts and latencies are illustrative.
function initSemanticLab(){
 const page=$('#page-semantic'),canvas=$('#semanticCanvas');
 if(!page||!canvas)return;
 const g=canvas.getContext('2d');
 if(!g)return;

 const clusters=[
  {id:'net',name:'联网 · 配网',color:'#4384f5',c:[-1.55,.36,.24]},
  {id:'warranty',name:'保修 · 售后',color:'#20a77b',c:[1.05,.86,-.74]},
  {id:'price',name:'价格 · 套餐',color:'#ed9b44',c:[.4,-.88,1.16]},
  {id:'support',name:'诊断 · 工单',color:'#8265e8',c:[-1.04,-.6,-1.36]}
 ];
 const sentences=[
  {t:'设备离线了怎么重新联网？',c:'net'},
  {t:'指示灯一直呼吸闪烁，是断网了吗？',c:'net'},
  {t:'长按复位键 10 秒可以重新配网',c:'net'},
  {t:'整机保修期是多久？',c:'warranty'},
  {t:'配件保修 12 个月，整机 24 个月',c:'warranty'},
  {t:'保修期内坏了能免费换新吗？',c:'warranty'},
  {t:'流量套餐超出后怎么计费？',c:'price'},
  {t:'Mesh 套装现在什么价格？',c:'price'},
  {t:'怎么提交诊断日志？',c:'support'},
  {t:'售后工单在哪里提交？',c:'support'}
 ];
 const DIMS=20;
 const rnd=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
 const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
 const clusterOf={};clusters.forEach(c=>clusterOf[c.id]=c);
 const base={};clusters.forEach((c,i)=>{const r=rnd(i*977+13);base[c.id]=Array.from({length:DIMS},()=>(r()*2-1)*.85)});
 const vectors=sentences.map((s,i)=>{const r=rnd(i*131+7);return base[s.c].map(v=>Math.max(-1,Math.min(1,v+(r()*.62-.31))))});
 const cos=(a,b)=>{let d=0,na=0,nb=0;for(let i=0;i<a.length;i++){d+=a[i]*b[i];na+=a[i]*a[i];nb+=b[i]*b[i]}return d/(Math.sqrt(na)*Math.sqrt(nb)||1)};

 const pts=sentences.map((s,i)=>{const c=clusterOf[s.c],r=rnd(i*41+3);return{x:c.c[0]+r()-.5,y:c.c[1]+(r()*.8-.4),z:c.c[2]+r()-.5,baseY:0,r:.062,color:c.color,alpha:.5,label:'',ring:false,sentence:true,idx:i}});
 pts.forEach(p=>{p.baseY=p.y});
 clusters.forEach((c,ci)=>{const rr=rnd(ci*311+5);for(let h=0;h<9;h++)pts.push({x:c.c[0]+(rr()*1.7-.85),y:c.c[1]+(rr()*1.1-.55),z:c.c[2]+(rr()*1.7-.85),r:.021,color:c.color,alpha:.16,label:'',ring:false,sentence:false})});

 const cam={yaw:-.62,pitch:.24,dist:6.6,fov:880};
 const home={yaw:cam.yaw,pitch:cam.pitch,dist:cam.dist};
 let W=0,H=0,raf=0,lastTs=0,t=0,landT=1,selected=0,autoRotate=true,dragging=false,lastX=0,lastY=0,moved=0,projected=[],edges=[];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

 function project(p){
  const cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
  const x1=p.x*cy-p.z*sy,z1=p.x*sy+p.z*cy;
  const y1=p.y*cp-z1*sp,z2=p.y*sp+z1*cp;
  const depth=z2+cam.dist;
  if(depth<=.55)return null;
  const s=cam.fov/depth;
  return {x:W/2+x1*s,y:H/2-y1*s,s:s/120,depth};
 }
 function pill(x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else{g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}}

 function drawFloor(){
  const y=-1.55,ext=3.4,step=ext/4;
  g.strokeStyle='rgba(147,166,197,.17)';g.lineWidth=1;g.beginPath();
  for(let i=-4;i<=4;i++){
   const a=project({x:-ext,y,z:i*step}),b=project({x:ext,y,z:i*step});
   if(a&&b){g.moveTo(a.x,a.y);g.lineTo(b.x,b.y)}
   const c=project({x:i*step,y,z:-ext}),d=project({x:i*step,y,z:ext});
   if(c&&d){g.moveTo(c.x,c.y);g.lineTo(d.x,d.y)}
  }
  g.stroke();
 }
 function drawGlow(){
  clusters.forEach(c=>{
   const q=project({x:c.c[0],y:c.c[1],z:c.c[2]});if(!q)return;
   const rad=Math.max(24,118*q.s);
   const grd=g.createRadialGradient(q.x,q.y,0,q.x,q.y,rad);
   grd.addColorStop(0,rgba(c.color,.15));grd.addColorStop(1,rgba(c.color,0));
   g.fillStyle=grd;g.beginPath();g.arc(q.x,q.y,rad,0,Math.PI*2);g.fill();
  });
 }

 function draw(ts){
  raf=0;
  if(!W||!H||document.hidden)return;
  const dt=lastTs?Math.min((ts-lastTs)/1000,.05):1/60;lastTs=ts;t+=dt;
  if(landT<1)landT=Math.min(1,landT+dt/.85);
  if(autoRotate&&!dragging)cam.yaw+=.085*dt;
  g.clearRect(0,0,W,H);
  drawFloor();drawGlow();

  const items=[];projected=[];
  pts.forEach((p,i)=>{
   const q=project(p);
   if(!q){projected[i]=null;return}
   const rr=Math.max(1.3,p.r*q.s*120);
   projected[i]={x:q.x,y:q.y,r:rr,p,i};
   items.push({z:q.depth,x:q.x,y:q.y,rr,p});
  });
  items.sort((a,b)=>b.z-a.z);
  items.forEach(it=>{
   const p=it.p;
   g.globalAlpha=clamp(p.alpha==null?1:p.alpha,.05,1);
   g.fillStyle=p.color;
   g.beginPath();g.arc(it.x,it.y,it.rr,0,Math.PI*2);g.fill();
   if(p.ring&&landT>.4){
    g.globalAlpha=.55+.25*Math.sin(t*2.6);
    g.strokeStyle=p.color;g.lineWidth=1.5;
    g.beginPath();g.arc(it.x,it.y,it.rr+5,0,Math.PI*2);g.stroke();
   }
   g.globalAlpha=1;
  });

  edges.forEach(e=>{
   const a=projected[e.a],b=projected[e.b];if(!a||!b)return;
   g.save();
   g.strokeStyle=rgba(clusterOf[sentences[e.a].c].color,.62);
   g.globalAlpha=clamp((landT-.3)/.5,0,.75);g.lineWidth=1.1;g.setLineDash([4,4]);
   g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
   g.restore();
  });

  const labelBoxes=[];
  const overlap=box=>labelBoxes.some(b=>b.y<box.y+box.h&&box.y<b.y+b.h&&b.x<box.x+box.w&&box.x<b.x+b.w);
  pts.forEach(p=>{
   if(!p.label)return;const q=projected[p.idx];if(!q)return;
   g.font='700 10px Inter,"Microsoft YaHei",sans-serif';
   const tw=g.measureText(p.label).width;
   const lx=clamp(q.x,tw/2+12,W-tw/2-12);
   const box={x:lx-tw/2-7,y:clamp(q.y+q.r+7,6,H-22),w:tw+14,h:17};
   labelBoxes.push(box);
   g.fillStyle='rgba(255,255,255,.97)';pill(box.x,box.y,box.w,box.h,8);g.fill();
   g.strokeStyle=rgba(p.color,.5);g.lineWidth=1.2;pill(box.x,box.y,box.w,box.h,8);g.stroke();
   g.fillStyle=p.color;g.textAlign='center';g.fillText(p.label,box.x+box.w/2,box.y+12);g.textAlign='left';
  });
  pts.forEach(p=>{
   if(!p.scoreLabel)return;const q=projected[p.idx];if(!q)return;
   g.font='600 8.5px Inter,sans-serif';
   const tw=g.measureText(p.scoreLabel).width;
   const lx=clamp(q.x,tw/2+8,W-tw/2-8);
   const box={x:lx-tw/2-5,y:clamp(q.y-q.r-18,4,H-20),w:tw+10,h:14};
   if(overlap(box))return;
   labelBoxes.push(box);
   g.fillStyle='rgba(255,255,255,.92)';pill(box.x,box.y,box.w,box.h,7);g.fill();
   g.strokeStyle=rgba(p.color,.28);g.lineWidth=1;pill(box.x,box.y,box.w,box.h,7);g.stroke();
   g.fillStyle=rgba(p.color,.95);g.textAlign='center';g.fillText(p.scoreLabel,box.x+box.w/2,box.y+10);g.textAlign='left';
  });

  clusters.forEach(c=>{
   const q=project({x:c.c[0],y:c.c[1],z:c.c[2]});if(!q)return;
   g.font='700 10px Inter,"Microsoft YaHei",sans-serif';
   const tw=g.measureText(c.name).width;
   const lx=clamp(q.x,tw/2+12,W-tw/2-12);
   let box={x:lx-tw/2-7,y:clamp(q.y-42,6,H-22),w:tw+14,h:17};
   for(let k=0;k<4&&overlap(box);k++)box={...box,y:clamp(box.y-19,6,H-22)};
   if(overlap(box))box={...box,y:clamp(q.y+24,6,H-22)};
   if(overlap(box))return;
   labelBoxes.push(box);
   g.fillStyle=rgba(c.color,.12);pill(box.x,box.y,box.w,box.h,9);g.fill();
   g.strokeStyle=rgba(c.color,.34);g.lineWidth=1;pill(box.x,box.y,box.w,box.h,9);g.stroke();
   g.fillStyle=c.color;g.textAlign='center';g.fillText(c.name,box.x+box.w/2,box.y+12);g.textAlign='left';
  });

  raf=requestAnimationFrame(draw);
 }

 function start(){if(!raf&&W&&H&&!document.hidden)raf=requestAnimationFrame(draw)}
 function resize(){
  const r=canvas.getBoundingClientRect();
  if(r.width<80||r.height<80){W=0;H=0;return}
  const ratio=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(r.width*ratio);canvas.height=Math.round(r.height*ratio);
  W=r.width;H=r.height;
  g.setTransform(ratio,0,0,ratio,0,0);
  cam.fov=Math.min(1380,Math.max(520,W*1.44));
  start();
 }

 // --- side panel ---
 const listEl=$('#semSentenceList'),barRows=[];
 sentences.forEach((s,i)=>{
  const b=document.createElement('button');
  b.type='button';b.className='sem-sentence';b.style.setProperty('--sem-c',clusterOf[s.c].color);
  const dot=document.createElement('i'),txt=document.createElement('span');
  txt.textContent=s.t;b.append(dot,txt);
  b.addEventListener('click',()=>select(i));
  listEl.appendChild(b);
 });
 for(let d=0;d<10;d++){
  const row=document.createElement('div');row.className='sem-bar-row';
  row.innerHTML='<span>d'+(d+1)+'</span><div class="sem-bar-track"><i></i></div><b>0.00</b>';
  $('#semBarList').appendChild(row);
  barRows.push({fill:row.querySelector('i'),val:row.querySelector('b')});
 }
 clusters.forEach(c=>{
  const s=document.createElement('span');
  const dot=document.createElement('i');dot.style.background=c.color;
  s.append(dot,document.createTextNode(c.name));
  $('#semLegend').appendChild(s);
 });

 function select(i){
  selected=i;landT=0;
  Array.from(listEl.children).forEach((b,k)=>b.classList.toggle('on',k===i));
  const v=vectors[i];
  barRows.forEach((row,d)=>{
   const val=v[d]||0;
   row.fill.style.left=(val>=0?50:50+val*50)+'%';
   row.fill.style.width=Math.abs(val)*50+'%';
   row.fill.style.background=val>=0?'#4384f5':'#8265e8';
   row.val.textContent=val.toFixed(2);
   row.val.style.color=val>=0?'#4c7fd0':'#8b72ce';
  });
  const ranked=vectors.map((x,k)=>({k,s:cos(x,v)})).filter(o=>o.k!==i).sort((a,b)=>b.s-a.s);
  const top=ranked.slice(0,3),topKeys=new Set(top.map(o=>o.k));
  edges=top.map(o=>({a:i,b:o.k}));
  for(let k=0;k<sentences.length;k++){
   const p=pts[k];
   p.ring=k===i;
   p.alpha=k===i?1:(topKeys.has(k)?.82:.34);
   p.label=k===i?sentences[k].t.slice(0,11):'';
   const hit=top.find(o=>o.k===k);
   p.scoreLabel=hit?hit.s.toFixed(2):'';
  }
  const c=clusterOf[sentences[i].c];
  $('#semReadout').innerHTML='「<b>'+escapeHTML(sentences[i].t)+'</b>」编码为 20 维示意向量，落在簇 <b style="color:'+c.color+'">'+c.name+
   '</b>。最近邻：'+top.map(o=>escapeHTML(sentences[o.k].t)+'（'+o.s.toFixed(2)+'）').join('、')+'。';
 }

 function hit(mx,my){
  let best=null,bd=18;
  projected.forEach(node=>{
   if(!node||!node.p.sentence)return;
   const d=Math.hypot(node.x-mx,node.y-my);
   if(d<bd){bd=d;best=node}
  });
  return best;
 }

 canvas.addEventListener('pointerdown',e=>{
  dragging=true;moved=0;lastX=e.clientX;lastY=e.clientY;
  canvas.classList.add('dragging');
  if(canvas.setPointerCapture)try{canvas.setPointerCapture(e.pointerId)}catch(err){}
 });
 canvas.addEventListener('pointermove',e=>{
  if(dragging){
   const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
   moved+=Math.abs(dx)+Math.abs(dy);
   if(moved>4&&autoRotate){autoRotate=false;$('#semViewChip').textContent='自由视角 · 滚轮缩放'}
   cam.yaw+=dx*.006;
   cam.pitch=clamp(cam.pitch+dy*.005,-.85,.85);
   return;
  }
  const r=canvas.getBoundingClientRect();
  canvas.style.cursor=hit(e.clientX-r.left,e.clientY-r.top)?'pointer':'grab';
 });
 function endDrag(e){
  if(!dragging)return;
  dragging=false;canvas.classList.remove('dragging');
  if(moved<7){
   const r=canvas.getBoundingClientRect();
   const h=hit(e.clientX-r.left,e.clientY-r.top);
   if(h)select(h.p.idx);
  }
 }
 canvas.addEventListener('pointerup',endDrag);
 canvas.addEventListener('pointercancel',()=>{dragging=false;canvas.classList.remove('dragging')});
 canvas.addEventListener('wheel',e=>{e.preventDefault();cam.dist=clamp(cam.dist+e.deltaY*.006,4,11)},{passive:false});
 $('#semViewReset').addEventListener('click',()=>{
  cam.yaw=home.yaw;cam.pitch=home.pitch;cam.dist=home.dist;
  autoRotate=true;$('#semViewChip').textContent='自动旋转 · 拖拽接管';landT=.35;
 });

 // --- HNSW vector store ---
 const svg=$('#semHnswSvg'),NS='http://www.w3.org/2000/svg';
 const tags=['2024','售后','英文','手册'];
 const layers=[{y:54,n:3,r:7,color:'#8265e8'},{y:154,n:7,r:5,color:'#4384f5'},{y:266,n:15,r:3.6,color:'#20a77b'}];
 const records=120;
 const nodes=[],links=[],edgeEls=[];let nodeEls={},trail=null;
 let building=false,buildStart=0,filterName='全部',queryTimers=[],visitedTotal=0;

 layers.forEach((L,li)=>{
  for(let k=0;k<L.n;k++){
   const x=L.n===1?320:44+(k*(552/(L.n-1)));
   nodes.push({key:'L'+li+'-'+k,layer:li,x,y:L.y,r:L.r,color:L.color,tag:tags[(k+li)%tags.length],idx:nodes.length});
  }
 });
 layers.forEach((L,li)=>{
  const layerNodes=nodes.filter(nd=>nd.layer===li);
  layerNodes.forEach((nd,k)=>{
   [1,2].forEach(step=>{const nx=layerNodes[k+step];if(nx)links.push({a:nd,b:nx,inLayer:true})});
  });
  if(li<layers.length-1){
   const lower=nodes.filter(nd=>nd.layer===li+1);
   layerNodes.forEach(nd=>{
    let best=lower[0];
    lower.forEach(c=>{if(Math.abs(c.x-nd.x)<Math.abs(best.x-nd.x))best=c});
    links.push({a:nd,b:best,inLayer:false});
   });
  }
 });

 function paint(){
  svg.innerHTML='';nodeEls={};edgeEls.length=0;trail=null;
  links.forEach(l=>{
   const el=document.createElementNS(NS,'line');
   el.setAttribute('x1',l.a.x);el.setAttribute('y1',l.a.y);
   el.setAttribute('x2',l.b.x);el.setAttribute('y2',l.b.y);
   el.setAttribute('stroke',l.inLayer?l.a.color:'#c9d6e6');
   el.setAttribute('stroke-width',l.inLayer?1.15:1);
   el.setAttribute('opacity','0');
   el.setAttribute('class','sem-edge');
   svg.appendChild(el);edgeEls.push({el,link:l});
  });
  layers.forEach((L,li)=>{
   const label=document.createElementNS(NS,'text');
   label.setAttribute('x',6);label.setAttribute('y',L.y+3);
   label.setAttribute('fill','#a5b2c3');label.setAttribute('font-size','8');
   label.textContent='L'+(2-li);
   svg.appendChild(label);
  });
  nodes.forEach(nd=>{
   const c=document.createElementNS(NS,'circle');
   c.setAttribute('cx',nd.x);c.setAttribute('cy',nd.y);c.setAttribute('r',nd.r);
   c.setAttribute('fill',nd.color);c.setAttribute('opacity','0');
   c.setAttribute('class','sem-node');
   c.dataset.key=nd.key;
   svg.appendChild(c);nodeEls[nd.key]=c;
  });
 }

 function ensureTrail(){
  if(trail)return trail;
  trail=document.createElementNS(NS,'path');
  trail.setAttribute('fill','none');
  trail.setAttribute('stroke','#4384f5');
  trail.setAttribute('stroke-width','1.4');
  trail.setAttribute('stroke-dasharray','5 5');
  trail.setAttribute('opacity','0');
  trail.setAttribute('pointer-events','none');
  svg.appendChild(trail);
  return trail;
 }

 function applyBuild(p){
  const visible=Math.round(p*nodes.length);
  nodes.forEach(nd=>{
   const el=nodeEls[nd.key];if(el)el.style.opacity=nd.idx<visible?1:0;
  });
  edgeEls.forEach(({el,link})=>{
   const on=link.a.idx<visible&&link.b.idx<visible;
   el.style.opacity=on?(link.inLayer?.5:.32):0;
  });
  $('#semStatRecords').innerHTML=Math.round(p*records)+'<em>/120</em>';
  $('#semStatEdges').textContent=Math.round(p*links.length*1);
  $('#semStatBuild').textContent=(p*1.2).toFixed(1)+'s';
 }

 function clearQuery(){
  queryTimers.forEach(clearTimeout);queryTimers=[];
  Object.values(nodeEls).forEach(el=>el.classList.remove('on'));
  $('#semHnswBar').style.width='0%';
  $('#semHnswVal').textContent='—';
  if(trail)trail.setAttribute('opacity','0');
  $('#semCompareOut').textContent='点击「跑一次最近邻查询」，观察三层图如何逐层缩小范围。';
 }

 function applyFilter(name){
  filterName=name;
  Array.from($('#semFilterRow').children).forEach(b=>b.classList.toggle('on',b.dataset.semFilter===name));
  nodes.forEach(nd=>{
   const el=nodeEls[nd.key];if(!el)return;
   const match=name==='全部'||nd.layer<2||nd.tag===name;
   el.style.opacity=match?1:.13;
  });
  edgeEls.forEach(({el,link})=>{
   const matchA=name==='全部'||link.a.layer<2||link.a.tag===name;
   const matchB=name==='全部'||link.b.layer<2||link.b.tag===name;
   const on=matchA&&matchB;
   el.style.opacity=on?(link.inLayer?.5:.32):.05;
  });
  const counts={'全部':records,'2024':38,'售后':46,'英文':21};
  $('#semFilterOut').innerHTML='当前过滤：<b>'+name+'</b> · 命中 '+(counts[name]||0)+' / '+records+' 条记录';
 }
 function applyFilterLater(){
  if(!building)applyFilter(filterName);
 }

 function build(){
  building=true;buildStart=performance.now();
  clearQuery();paint();applyBuild(0);
  const tick=ts=>{
   const p=Math.min(1,(ts-buildStart)/1500);
   applyBuild(p);
   if(p<1)requestAnimationFrame(tick);
   else{building=false;applyFilter(filterName)}
  };
  requestAnimationFrame(tick);
 }

 function nearest(list,x){let best=list[0];list.forEach(n=>{if(Math.abs(n.x-x)<Math.abs(best.x-x))best=n});return best}
 function runQuery(){
  if(building)return;
  clearQuery();
  const l2=nearest(nodes.filter(n=>n.layer===0),330);
  const l1=nearest(nodes.filter(n=>n.layer===1),l2.x);
  const l0=nearest(nodes.filter(n=>n.layer===2),l1.x);
  const extra=nodes.filter(n=>n.layer===2&&n!==l0)
   .sort((a,b)=>Math.abs(a.x-l0.x)-Math.abs(b.x-l0.x)).slice(0,2);
  const walk=ensureTrail();
  walk.setAttribute('d','M'+l2.x+' '+l2.y+' L'+l1.x+' '+l1.y+' L'+l0.x+' '+l0.y);
  walk.setAttribute('opacity','.7');
  const steps=[
   {t:0,keys:[l2.key],text:'从 L2 入口开始：上层节点少、边跨度大，先跳到最可能的区域。'},
   {t:420,keys:[l1.key],text:'降到 L1：候选范围收窄，继续用图上的连边逼近。'},
   {t:840,keys:[l0.key,...extra].map(n=>n.key),text:'落到 L0：在局部密集层做精确距离计算。'}
  ];
  steps.forEach(step=>{
   queryTimers.push(setTimeout(()=>{
    step.keys.forEach(k=>nodeEls[k]&&nodeEls[k].classList.add('on'));
    $('#semCompareOut').textContent=step.text;
   },step.t));
  });
  queryTimers.push(setTimeout(()=>{
   $('#semCompareOut').innerHTML='本次查询访问 <b>11</b> 个节点 / 120 条记录，延迟估算 <b>0.6 ms</b>；暴力扫描要算 <b>120</b> 次，约 <b>18.4 ms</b>。';
   $('#semHnswBar').style.width=(11/records*100).toFixed(1)+'%';
   $('#semHnswVal').textContent='11 次';
   toast('HNSW 查询完成：11 个节点 vs 暴力扫描 120 次');
  },1400));
 }

 $('#semFilterRow').addEventListener('click',e=>{
  const b=e.target.closest('[data-sem-filter]');
  if(!b)return;
  applyFilter(b.dataset.semFilter);
 });
 $('#semQueryRun').addEventListener('click',runQuery);
 $('#semBuildReset').addEventListener('click',()=>{clearQuery();build()});

 if('ResizeObserver' in window){const observer=new ResizeObserver(resize);observer.observe(canvas)}
 window.addEventListener('resize',resize,{passive:true});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;lastTs=0}
  else resize();
 });

 $('#semBruteBar').style.width='100%';
 build();
 select(0);
 resize();
}

// Hero particle network (Canvas, no external 3D dependency)
function initHeroCanvas(){const canvas=$('#heroCanvas');if(!canvas)return;const ctx=canvas.getContext('2d');let w=0,h=0,points=[],raf=0;function resize(){const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);w=r.width;h=r.height;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);points=Array.from({length:43},()=>({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.22,vy:(Math.random()-.5)*.22,r:Math.random()*1.6+.6}))}function draw(){ctx.clearRect(0,0,w,h);for(const p of points){p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>w)p.vx*=-1;if(p.y<0||p.y>h)p.vy*=-1}for(let i=0;i<points.length;i++){const a=points[i];for(let j=i+1;j<points.length;j++){const b=points[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<95){ctx.strokeStyle=`rgba(135,174,245,${(1-d/95)*.22})`;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}}ctx.fillStyle='rgba(160,191,255,.56)';ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,Math.PI*2);ctx.fill()}raf=requestAnimationFrame(draw)}resize();draw();window.addEventListener('resize',()=>{cancelAnimationFrame(raf);resize();draw()});document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(raf);else if(!raf)draw()})}


// Local inference engineering estimator used when the upstream inference engine is not installed.
function initInferenceLab(){
 const ctx=$('#ctxRange'),out=$('#outRange'),batch=$('#batchRange'),precision=$('#precisionSelect'),kv=$('#kvToggle');
 if(!ctx||!out||!batch||!precision||!kv)return;
 const fmt=n=>`${n.toFixed(2)} GiB`;
 function calculate(){
  const context=Number(ctx.value),output=Number(out.value),concurrency=Number(batch.value),bytesPerWeight=Number(precision.value),cacheOn=kv.checked;
  const weight=(7_000_000_000*bytesPerWeight)/(1024**3);
  const cache=cacheOn?(2*32*context*8*128*2*concurrency)/(1024**3):0;
  const total=weight+cache,weightPct=total?weight/total*100:100,cachePct=total?cache/total*100:0;
  $('#ctxValue').textContent=`${context.toLocaleString()} Tokens`;$('#outValue').textContent=`${output.toLocaleString()} Tokens`;$('#batchValue').textContent=`${concurrency} 路`;
  $('#precisionValue').textContent=bytesPerWeight===2?'FP16 / BF16':bytesPerWeight===1?'INT8':'INT4';$('#weightMemory').textContent=fmt(weight);$('#kvMemory').textContent=fmt(cache);$('#totalMemory').textContent=fmt(total);$('#kvState').textContent=cacheOn?'已启用 · FP16 Cache':'已关闭 · 不保留历史 K/V';
  $('#weightBar').style.width=`${weightPct}%`;$('#kvBar').style.width=`${cachePct}%`;$('#memoryScale').textContent=`模型权重 ${weightPct.toFixed(1)}% · KV Cache ${cachePct.toFixed(1)}%`;
  $('#inferenceInsight').textContent=cacheOn?`KV Cache 已开启：${context.toLocaleString()} 个输入 Token × ${concurrency} 路并发，估算缓存 ${fmt(cache)}。Decode 阶段复用历史 K/V，但仍需要计算新 Token 对历史 Key 的注意力。`:`KV Cache 已关闭：缓存占用接近 0，但每一步 Decode 都要重新计算历史 Token 的 K/V，长上下文时会产生大量重复工作。`;
  return {context,output,concurrency,weight,cache,total,cacheOn,precision:bytesPerWeight,precisionName:bytesPerWeight===2?'FP16':bytesPerWeight===1?'INT8':'INT4'};
 }
 state.inferenceStep=-1;state.inferenceDecodeIndex=0;state.inferenceRun=null;
 function inferenceStageHtml(step,v){
  const names=['请求调度','Prefill · 并行读取','KV Cache · 写入或重算','Decode · 逐 Token 生成','输出与资源回收'];
  const tokenN=Math.min(16,Math.max(6,Math.round(v.context/Math.max(1,v.context/12))));
  if(step===0)return `<div class="inference-runtime-scene"><div class="inference-runtime-head"><small>01 / SCHEDULER</small><b>把请求分配到可运行的序列槽位</b></div><div class="inference-queue">${Array.from({length:Math.min(v.concurrency,8)},(_,i)=>`<div class="inference-queue-lane" style="--delay:${i*75}ms"><span>SEQ ${String(i+1).padStart(2,'0')}</span><i><b></b></i><em>${i<v.concurrency?'已调度':'等待'}</em></div>`).join('')}</div><p>本次并发配置为 ${v.concurrency} 路。调度器先为每条序列分配运行位置，再进入 Prefill。</p></div>`;
  if(step===1)return `<div class="inference-runtime-scene"><div class="inference-runtime-head"><small>02 / PREFILL</small><b>把输入上下文送入各层，批量计算隐藏状态</b></div><div class="inference-prefill-grid">${Array.from({length:tokenN},(_,i)=>`<div class="prefill-token" style="--delay:${i*35}ms"><small>T${i+1}</small><i></i><b>${i%4===0?'Q':i%4===1?'K':i%4===2?'V':'H'}</b></div>`).join('')}</div><div class="inference-stage-stats"><span>输入长度 <b>${v.context.toLocaleString()} Tokens</b></span><span>计算方式 <b>并行处理输入位置</b></span><span>演示采样 <b>${tokenN} 个可视化单元</b></span></div><p>图中的小方格是把长上下文压缩成可观察的教学单元，不代表真实模型只有这么多 Token。</p></div>`;
  if(step===2)return v.cacheOn?`<div class="inference-runtime-scene"><div class="inference-runtime-head"><small>03 / KV CACHE WRITE</small><b>把历史 Token 的 Key / Value 保存起来，Decode 时重复使用</b></div><div class="kv-cache-layers">${Array.from({length:4},(_,layer)=>`<div class="kv-layer" style="--delay:${layer*80}ms"><b>Layer ${layer+1}</b><div class="kv-lane"><small>K</small>${Array.from({length:8},(_,i)=>`<i style="--delay:${(layer*8+i)*25}ms"></i>`).join('')}</div><div class="kv-lane value"><small>V</small>${Array.from({length:8},(_,i)=>`<i style="--delay:${(layer*8+i)*25+60}ms"></i>`).join('')}</div></div>`).join('')}</div><div class="inference-stage-stats"><span>缓存状态 <b>已建立</b></span><span>估算占用 <b>${fmt(v.cache)}</b></span><span>并发序列 <b>${v.concurrency}</b></span></div><p>这里只画出部分层与缓存槽位；真实缓存规模由层数、KV Head、Head Dimension、精度、上下文长度和并发共同决定。</p></div>`:`<div class="inference-runtime-scene"><div class="inference-runtime-head"><small>03 / NO KV CACHE</small><b>不保存历史 K/V，后续 Decode 需要重复计算</b></div><div class="recompute-scene">${Array.from({length:4},(_,i)=>`<div class="recompute-round" style="--delay:${i*120}ms"><b>Decode ${i+1}</b><span>重新读取历史上下文</span><i>Q × Kᵀ → Softmax → V</i></div>`).join('')}</div><div class="inference-stage-stats"><span>缓存占用 <b>0 GiB</b></span><span>代价 <b>重复计算历史 K/V</b></span><span>适用性 <b>省内存 / 增加计算</b></span></div><p>关闭缓存并不是“不需要历史信息”，而是每次 Decode 都要重新准备历史 K/V。</p></div>`;
  if(step===3){const words=['模型','会','逐步','读取','上下文','并','生成','答案'];return `<div class="inference-runtime-scene"><div class="inference-runtime-head"><small>04 / DECODE LOOP</small><b>每次只追加一个 Token，再进入下一轮</b></div><div class="decode-loop-sequence">${words.slice(0,state.inferenceDecodeIndex).map((w,i)=>`<span style="--delay:${i*40}ms">${w}</span>`).join('')||'<small>尚未生成 Token，点击下方按钮执行一次 Decode。</small>'}</div><div class="decode-loop-controls"><b>${state.inferenceDecodeIndex} / ${words.length} 个演示 Token</b><button class="btn btn-primary btn-small" id="inferenceDecodeNext" ${state.inferenceDecodeIndex>=words.length?'disabled':''}>生成下一个 Token →</button><button class="inline-link" id="inferenceDecodeReset">重置序列</button></div><div class="inference-stage-stats"><span>真实生成长度配置 <b>${v.output.toLocaleString()} Tokens</b></span><span>当前步骤 <b>Decode</b></span><span>KV Cache <b>${v.cacheOn?'追加新 K/V':'重新计算历史 K/V'}</b></span></div><p>页面只演示前 8 个 Token 的逐步追加，配置的生成长度用于资源估算，不会真的生成几千个 Token。</p></div>`;}
  return `<div class="inference-runtime-scene"><div class="inference-runtime-head"><small>05 / FINISH & RELEASE</small><b>请求结束后检查输出并释放临时资源</b></div><div class="inference-finish-grid"><article><small>模型权重估算</small><b>${fmt(v.weight)}</b><i>精度：${v.precisionName}</i></article><article><small>KV Cache 估算</small><b>${fmt(v.cache)}</b><i>${v.cacheOn?'完成后可释放缓存':'未分配缓存'}</i></article><article><small>合计估算</small><b>${fmt(v.total)}</b><i>不含运行时 / 激活 / 碎片</i></article></div><div class="inference-finish-line"><i></i><span>Decode 停止 → 输出返回 → KV Cache 释放 → 序列槽位归还</span></div></div>`;
 }
 function renderStep(){const v=state.inferenceRun,step=state.inferenceStep,labels=['接收请求与调度','Prefill：处理输入上下文',v.cacheOn?'写入 KV Cache':'不启用 KV Cache','Decode：逐 Token 生成','输出与资源回收'];$('#inferenceFlow').innerHTML=`<div class="inference-runtime-wrap"><div class="inference-runtime-progress">${labels.map((t,i)=>`<button class="${i===step?'active':i<step?'done':''}" data-inference-step="${i}"><i>${i<step?'✓':i+1}</i><span>${t}</span></button>`).join('')}</div>${inferenceStageHtml(step,v)}<div class="inference-runtime-nav"><button class="btn btn-secondary btn-small" id="inferencePrev" ${step===0?'disabled':''}>← 上一步</button><span>步骤 ${step+1} / 5</span><button class="btn btn-primary btn-small" id="inferenceNext" ${step===4?'disabled':''}>执行下一阶段 →</button></div></div>`;}
 $('#runInference').addEventListener('click',()=>{state.inferenceRun=calculate();state.inferenceStep=0;state.inferenceDecodeIndex=0;renderStep();markComplete('inference')});
 $('#inferenceFlow').addEventListener('click',e=>{const target=e.target.closest('[data-inference-step]');if(target){state.inferenceStep=+target.dataset.inferenceStep;renderStep();return}if(e.target.closest('#inferencePrev')){state.inferenceStep=Math.max(0,state.inferenceStep-1);renderStep();return}if(e.target.closest('#inferenceNext')){state.inferenceStep=Math.min(4,state.inferenceStep+1);renderStep();return}if(e.target.closest('#inferenceDecodeNext')){state.inferenceDecodeIndex=Math.min(8,state.inferenceDecodeIndex+1);renderStep();return}if(e.target.closest('#inferenceDecodeReset')){state.inferenceDecodeIndex=0;renderStep();}});
 [ctx,out,batch,precision,kv].forEach(el=>el.addEventListener('input',()=>{calculate();if(state.inferenceRun){$('#inferenceInsight').textContent+=' 参数已变化；请重新运行，生成新的执行轨迹。';}}));
 calculate();
}

// Initial state
updateCharCount();renderTokens();initEmbeddingPipeline();setTransformerStage(0);renderAttention();renderDecoder();updateRagConfigLabels();renderAgentLevel(0);renderGlossary();renderGeneration();initEmbeddingSpace();initHeroCanvas();initInferenceLab();initTxe();initSemanticLab();

// Deep-link support for AI Learning Lab v2 portal fallbacks.
window.addEventListener('DOMContentLoaded',()=>{const p=location.hash.replace(/^#/,'');if(['tokens','transformer','model','rag','agent','inference','evolution','glossary'].includes(p)||p==='semantic'){try{navigate(p)}catch(e){console.warn('Legacy deep link unavailable',e)}}});
