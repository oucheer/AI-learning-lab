# Changelog

## Unreleased — 语义空间与向量库实验

### Added
- 新增页面 `#page-semantic`「语义空间与向量库」，整合自 `AI原理可视化实验室` 的 Embedding 与向量库演示，并按本站设计系统重做视觉（白底卡片、蓝色主色、14px 圆角、8–10px 说明文字）。
- **01 Embedding · 语义空间**：Canvas 手写透视投影渲染的 3D 语义空间，支持拖拽旋转、滚轮缩放、点击句子选中；同簇句子自动聚拢，选中句子带落点动画、与最近邻的虚线连线和余弦分数标签。
- 右侧「句子 → 向量」面板：10 条例句、选中句的前 10 维双极向量条（正向蓝 / 负向紫）、4 个簇图例，以及「所在簇 + Top-3 最近邻及分数」的文字读数。
- **02 Vector Store · HNSW**：SVG 三层图（L2 3 节点 / L1 7 节点 / L0 15 节点），入库时逐条揭示节点与连边，统计「已入库 / 图边数 / 构建耗时」同步增长。
- 元数据过滤（全部 / 2024 / 售后 / 英文）按标签淡化不匹配节点与连边，并显示命中记录数。
- 「跑一次最近邻查询」按 L2 → L1 → L0 逐层高亮访问路径，并与暴力扫描对比访问量（11 vs 120）与延迟（0.6 ms vs 18.4 ms）。
- 「一条记录的三件套」说明卡片：向量、原文片段、元数据各自的职责。
- RAG 页面底部新增深度演示入口卡片，可直接跳转到该实验。

### Changed
- 侧栏「扩展演示」新增 `语义空间与向量库`（07）入口，`navigate()` 面包屑映射与 `#semantic` 深链同步支持。
- 首页六个实验入口与「6 个实验」进度口径保持原样，未受影响。

## Unreleased — Linux 服务器部署

### Added
- `deploy/` 部署套件：`install.sh`（一键安装，systemd + nginx）、`uninstall.sh`、`check-env.sh`（部署前环境自检）、`ailab.service.template`、`nginx-ailab.conf.template`、`README.md`（中文部署手册）。
- systemd 服务支持开机自启与崩溃自动重启，`Restart=always` + `StartLimitIntervalSec=0`。
- nginx 反向代理配置：80 端口对外、后端只绑 `127.0.0.1:8765`，含 `_app/immutable` 长缓存与 SELinux 适配。
- `serve.py` 新增 `--host` / `--port` / `--port-range` / `--strict-port` / `--no-gzip` / `--no-warm` 参数。
- `serve.py` 内置 gzip 压缩（按 path+mtime 缓存压缩结果）与 HTTP/1.1 keep-alive。
- 启动时后台预热大文件压缩缓存，消除服务重启后第一个访客的等待。
- `/deploy/` 加入私有目录拦截，安装脚本不对外暴露。

### Changed
- `/api/status` 的 `localOnly` 与 `portalUrl` 改为按实际绑定地址计算（回环地址下行为不变，测试基线未受影响）。
- 整页传输量 9.14MB → 3.71MB，主 bundle 5.77MB → 1.91MB（gzip）。

## 2.4.9 — Transformer Model full-page navigation
- Removed embedded iframe from the Model route.
- Model sidebar/homepage entry now navigates directly to `/transformer-explainer/`.
- Avoids clipping the upstream app's 1300px minimum canvas inside the portal content column.
- Keeps original Transformer teaching UI and exact v2.4.4 recovery baseline unchanged.
- Clarified offline mode: five bundled examples and interactive sampling/visualization are available; free-text GPT-2 inference requires weights/tokenizer not included in the offline bundle.

## 2.4.8 — Original Transformer UI restored
- Restored the original Transformer teaching UI from the archived v2.4.4 package.
- Added upstream Transformer Explainer as a separate Model interface.
