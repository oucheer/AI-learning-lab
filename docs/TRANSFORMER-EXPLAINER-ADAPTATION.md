# Transformer Explainer 可视化适配说明

## 参考项目
- 项目：poloclub/transformer-explainer
- 地址：https://github.com/poloclub/transformer-explainer
- 许可：MIT（原仓库 LICENSE）
- 主要参考：输入序列与模型内部状态联动、Embedding / Attention / MLP / Probability 分区、Sankey 式信息流、注意力矩阵与概率条形图。

## 本项目的实现边界
本次没有把上游 SvelteKit + ONNX Runtime + GPT-2 运行时直接并入 AI Learning Lab。上游 README 明确说明其交互工具可在浏览器运行 GPT-2；该方式需要下载模型资源，不符合本培训项目“内网低配置、离线、默认不运行真实模型”的约束。

因此，本次在现有零构建静态 SPA 中实现了中文教学适配层：
- 参考上游的可视化组织方式与交互结构；
- 复用 AI Learning Lab v2.4.2 已有的固定教学权重与 `buildTransformerMath()` 共享计算快照；
- 展示 Token/Embedding/Position、Q/K/V、Attention 权重、Context Vector、MLP 激活和下一 Token 概率；
- 输入文本、Token 选择、阶段切换、Temperature 调整均会驱动可视化刷新；
- 不下载模型、不请求 CDN、不使用 GPU、不要求 Node.js。

## 重要说明
图中数值是本项目固定教学权重计算得到的示意结果，不是 GPT-2 或其他真实模型的参数、激活值或预测结果。上游项目的源代码未直接复制；布局和教学交互模式作为设计参考。原项目作者与仓库链接已在页面底部标注。
