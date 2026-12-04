# 零基础教学优化 · 测试报告

## 本轮范围

- 导学步骤、白话解释和理解检查题一一对应。
- RAG 六步教学路线。
- Agent 五阶段工程演进和单步轨迹。
- 统一预设天气任务，不联网、不执行真实工具。
- 版本标识与离线教学说明。

## 已执行的检查

| 检查 | 结果 |
|---|---|
| `node --check portal.js` | 通过 |
| `node --check app.js` | 通过 |
| `node --check beginner-learning.js` | 通过 |
| 导学 / 解释 / 小测验数量匹配 | 通过：Transformer 5、RAG 6、Agent Loop 4、Inference 4 |
| Agent 阶段与轨迹匹配 | 通过：5 个阶段、26 个步骤 |
| `python scripts/doctor.py` | 通过 |
| Python 服务 API 单元测试 | 3/3 通过 |
| Windows 启动命令构造回归测试 | 3/3 通过 |

## 浏览器测试限制

尝试使用 Chromium / Playwright 打开本地门户时，运行环境返回 `net::ERR_BLOCKED_BY_ADMINISTRATOR`，浏览器策略禁止访问 `127.0.0.1`。因此本轮没有把浏览器 E2E 标记为通过，也没有声称已完成页面实机交互验收。

建议在目标 Windows 电脑打开项目后，逐项验证：切换四个导学模块、逐项点击所有步骤、回答小测验、完成进度持久化、打开 Agent Loop、切换五个阶段、运行轨迹并前进/后退，以及在 390px 左右的手机宽度检查横向溢出。
