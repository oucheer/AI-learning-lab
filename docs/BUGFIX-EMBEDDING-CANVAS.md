# Bugfix v2.2.1：Embedding 3D 点云横向拖影

## 现象

进入「Prompt 与 Token」模块后，向量空间画布没有显示离散点，而出现横向蓝色拖影、模糊椭圆或少数长条。

## 根因

Token 页面在门户初始加载时处于 `.page { display: none }`。旧版 `initEmbeddingSpace()` 在页面尚不可见时立即读取 `canvas.getBoundingClientRect().width`，得到 0，然后把 Canvas 的内部位图宽度兜底设为 20 CSS px（高 DPI 屏幕上约 40 个位图像素）。用户进入 Token 页面后，CSS 将这张极小位图拉伸至数百或上千像素，于是出现横向模糊拖影。

## 修复

- 用 `ResizeObserver` 观察 Canvas 尺寸；隐藏页面切换为可见时重新测量。
- 从 `getBoundingClientRect()` 读取真实宽高，不再使用固定宽度兜底。
- 根据 `devicePixelRatio` 设置内部位图大小并重置 Canvas transform，确保清晰度。
- 避免重复启动动画循环；页面进入后台时暂停，返回前台后恢复。
- 尊重系统 `prefers-reduced-motion` 设置。

## 验证

使用 Chromium + Playwright 将完整 `legacy-demo.html`、`styles.css` 与 `app.js` 内联，模拟首页初始状态和页面切换：

| 场景 | 结果 |
|---|---|
| 桌面初始隐藏 | CSS 宽度为 0，不再错误写入 20px 位图 |
| 桌面进入 Token 页面（1361px 视口） | CSS 宽度 634px，内部位图宽度 634px（DPR 1） |
| 移动端进入 Token 页面（390px 视口，DPR 2） | CSS 宽度 334px，内部位图宽度 668px，比例正确 |
| Tokenize 后更新点数 | 正常，显示 9 points |
| 离开再重新进入页面 | 位图尺寸保持正确 |
| 浏览器页面错误 | 0 |

## 用户升级方式

1. 关闭当前 AI Learning Lab 服务。
2. 使用完整修复版 ZIP 解压到新目录（推荐），或将 `app.js` 覆盖到原项目根目录。
3. 重新运行 `start_windows.bat`，浏览器按 `Ctrl + F5` 强制刷新。

本次只修复 Embedding Canvas 的初始化时序与尺寸问题，不修改 Embedding 的教学数据和概念内容。
