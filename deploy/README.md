# Linux 服务器部署手册

把 AI Learning Lab 部署到内网 Linux 服务器，通过**服务器 IP 直接访问**，并**常驻运行**（开机自启、崩溃自动重启）。

---

## 一、部署后的形态

```
内网浏览器
    │  http://<服务器IP>/           ← 用户只看到这一个地址，不带端口号
    ▼
 nginx  :80                       ← 反向代理：gzip、长缓存、访问日志、并发
    │  proxy_pass http://127.0.0.1:8765
    ▼
 serve.py :8765  (systemd 守护)    ← 只监听本机回环，外部无法直接连
    │
    ▼
 /opt/ai-learning-lab/            ← 静态文件（index.html / app.js / transformer-explainer/）
```

为什么不让 Python 直接对外：代理层负责压缩、缓存和日志，应用层只负责发文件。应用端口不暴露，出问题时也更容易定位是"代理的问题"还是"应用的问题"。

「一直运行」由 systemd 保证，与终端窗口无关：

| 场景 | 行为 |
|---|---|
| 关闭 SSH / 断开终端 | 继续运行 |
| 进程崩溃 | 3 秒后自动重启，无限重试 |
| 服务器重启 | 开机自启 |
| 手动 `systemctl stop` | 停止，且不会自动拉起 |

---

## 二、部署前先自检

把项目拷到服务器后，先跑自检（只读，不改任何东西）：

```bash
bash deploy/check-env.sh
```

它会逐项检查并给出结论：操作系统、systemd 是否可用、Python 版本、nginx 是否已装、80/8765 端口是否被占、防火墙、SELinux、磁盘空间。

**重点看第 7 项 SELinux**：CentOS / RHEL / 麒麟默认 `Enforcing`，会拦下 nginx 到 `127.0.0.1` 的反向代理连接，表现为访问返回 **502**。安装脚本会自动执行 `setsebool -P httpd_can_network_connect 1`，但如果你手工部署，这一步不能漏。

自检显示「存在阻塞项」就先解决，别急着装。

---

## 三、一键部署

```bash
sudo bash deploy/install.sh
```

默认行为：装到 `/opt/ai-learning-lab`，nginx 监听 80，后端 8765，创建 `ailab` 系统用户。

常用变体：

```bash
# 80 端口已被别的站点占用，换 8080
sudo bash deploy/install.sh --http-port 8080

# 服务器上没有 nginx 且不方便装：服务直接监听 80
sudo bash deploy/install.sh --mode direct

# 装到别的盘
sudo bash deploy/install.sh --app-dir /data/ai-learning-lab

# 只绑某个域名/主机名
sudo bash deploy/install.sh --server-name ailab.corp.local

# 不想让脚本改防火墙
sudo bash deploy/install.sh --no-firewall
```

脚本做的事（按顺序，任一步失败会中止并打印原因）：

1. 检查 root、Python 3.8+、systemd
2. 创建无登录权限的系统用户 `ailab`
3. 复制项目到 `/opt/ai-learning-lab`（排除 `.git`、日志、缓存）
4. 修正从 Windows 打包带来的 CRLF 换行（不修会导致 `bad interpreter`）
5. 设置权限：文件归 root，只有 `logs/` 归 `ailab` 可写
6. 渲染并安装 systemd unit，`enable --now`
7. 轮询 `/api/status` 确认后端真的起来了（不是"进程活着"就算成功）
8. 配置 nginx 反代；**如果 Debian/Ubuntu 的默认站点也占着 80，会自动改名禁用**，`nginx -t` 失败则回滚
9. SELinux 放行 nginx 网络连接
10. 放行防火墙端口
11. 端到端验证 `http://127.0.0.1:80/`

看到这样的输出就成功了：

```
=============================================================
 部署完成
=============================================================
 访问地址 : http://192.168.1.50/
 服务名称 : ailab
 后端监听 : 127.0.0.1:8765
 模式     : proxy
```

---

## 四、两种模式怎么选

| | `proxy`（默认，推荐） | `direct` |
|---|---|---|
| 前置条件 | 需要 nginx | 不需要 |
| 对外端口 | nginx 监听 80 | 服务自己监听 80 |
| 非 root 绑 80 | nginx 以 root 启动，天然可以 | 靠 systemd `AmbientCapabilities=CAP_NET_BIND_SERVICE` 授权 |
| gzip | 由 nginx + 后端各管一段 | 由 serve.py 自己做（已内置） |
| 改端口/加 HTTPS | 改 nginx 即可，不动应用 | 要改服务本身 |
| 适用 | 生产内网 | 临时、极简环境 |

`--mode auto`（默认）会自己判断：有 nginx 就用 proxy，没有就退到 direct。

---

## 五、项目怎么传到服务器

内网服务器往往不能直连外网，三种方式任选：

**A. scp（能 SSH 就连）**

```bash
# 在本地项目根目录执行
scp -r . user@192.168.1.50:/tmp/ai-learning-lab
```

**B. 打包后上传（文件多时更快）**

```bash
# 本地：排除 git 和日志，生成约 11MB 的包
tar --exclude='.git' --exclude='logs/*.log' -czf ailab.tar.gz .

# 上传
scp ailab.tar.gz user@192.168.1.50:/tmp/

# 服务器上解压
mkdir -p /tmp/ai-learning-lab && tar -xzf /tmp/ailab.tar.gz -C /tmp/ai-learning-lab
```

**C. U 盘 / 共享目录**：直接拷整个目录，注意保持目录结构完整（`transformer-explainer/` 不能少）。

> ⚠️ 如果中途经过 Windows 的压缩软件或 FTP 文本模式，脚本会带上 CRLF 换行。`install.sh` 会自动修正，但你自己手工部署时要先跑一次 `sed -i 's/\r$//' deploy/*.sh`。

---

## 六、安装后验证清单

在**另一台内网电脑**上逐条确认，才算真的可用：

```bash
# 1. 首页能打开（应返回 200 和 HTML）
curl -I http://192.168.1.50/

# 2. 核心页面能打开
curl -I http://192.168.1.50/transformer-explainer/

# 3. gzip 生效（应看到 Content-Encoding: gzip 和约 1.9MB 的 Content-Length）
#    文件名带内容 hash，先从首页取当前值，避免硬编码过期
JS=$(curl -s http://192.168.1.50/transformer-explainer/ \
     | grep -o '_app/immutable/nodes/2\.[A-Za-z0-9_-]*\.js' | head -1)
echo "主 bundle: $JS"
curl -sI -H "Accept-Encoding: gzip" "http://192.168.1.50/transformer-explainer/$JS" \
  | grep -iE "content-encoding|content-length"

# 4. 服务状态
systemctl status ailab --no-pager
```

浏览器里还要确认三件事：

- 页面完整渲染出 Sankey 数据流、Embedding、Q·K·V 曲线、Attention、MLP、概率列表
- 点「运行可视化」有反应（不是点了没动静）
- 按 F12 打开 Network，刷新后**没有红色 404 / 500**

---

## 七、日常运维

```bash
systemctl status ailab          # 是否在跑、跑了多久、最近日志
systemctl restart ailab         # 重启（改完文件后用）
systemctl stop ailab            # 停
systemctl start ailab           # 起
systemctl disable ailab         # 取消开机自启（临时维护时用）

journalctl -u ailab -f          # 实时日志（相当于 tail -f）
journalctl -u ailab -n 100      # 最近 100 行
journalctl -u ailab --since "10 min ago"
journalctl -u ailab -p err      # 只看错误
```

**更新内容**：把新文件覆盖过去，再重启。

```bash
# 方式一：重新跑安装脚本（幂等，会覆盖文件并重启）
sudo bash deploy/install.sh

# 方式二：只覆盖静态文件
sudo rsync -a --exclude='.git' ./ /opt/ai-learning-lab/
sudo systemctl restart ailab
```

**验证服务真的会自愈**：

```bash
# 故意杀掉进程，3 秒内 systemd 应该拉起一个新的
sudo pkill -f "serve.py --host"
sleep 5
systemctl status ailab --no-pager | head -5   # Active: active (running)，且 PID 变了
```

**重启服务器后自动起来**：

```bash
sudo reboot
# 回来之后直接看，不需要登录启动任何东西
systemctl is-enabled ailab    # 应输出 enabled
systemctl is-active ailab     # 应输出 active
```

---

## 八、故障排查

### 访问返回 502 Bad Gateway

nginx 连不上后端。按顺序查：

```bash
systemctl status ailab --no-pager      # 后端活着吗
journalctl -u ailab -n 50              # 后端为什么起不来
ss -lntp | grep 8765                   # 端口在监听吗
getenforce                             # 是否 Enforcing
sudo setsebool -P httpd_can_network_connect 1   # SELinux 拦截的典型症状
```

### 访问返回 403 / 目录列表

`nginx` 的 `root` 指错了，或访问到了不该访问的路径。我们的配置是**纯反代**，不应该出现 403；出现就说明 `ailab.conf` 没生效，检查：

```bash
nginx -T | grep -A5 "server_name"      # 确认 ailab 的 server 块被加载
ls -l /etc/nginx/conf.d/ailab.conf
```

### 页面能打开但一片空白

99% 是静态资源路径问题，不是渲染问题。F12 → Network 看哪条是红的：

- `/_app/immutable/...` 返回 404 → `transformer-explainer/` 目录没传全
- 控制台报 `Failed to load module script` → 用了 `file://` 打开，或 MIME 类型不对

### 加载很慢

先确认 gzip 有没有生效（第六节第 3 条）。没有 `Content-Encoding: gzip` 说明代理把 `Accept-Encoding` 吃掉了，检查 `ailab.conf` 里有没有误加 `proxy_set_header Accept-Encoding ""`。

再用浏览器 F12 看总传输量：整页应该在 **3.7MB 左右**，如果接近 9MB 就是没压缩。

### 服务起来又马上退出

```bash
journalctl -u ailab -n 30
```

常见原因：端口被占（看 `--strict-port` 的报错）、Python 版本低于 3.8、`/opt/ai-learning-lab` 权限不对（`ailab` 用户读不到文件）。

### 改了配置不生效

```bash
sudo systemctl daemon-reload     # 改 unit 文件后必须执行
sudo nginx -t && sudo systemctl reload nginx   # 改 nginx 配置后
```

---

## 九、卸载

```bash
# 停止服务、移除反代、恢复 nginx 默认站点，保留文件
sudo bash deploy/uninstall.sh

# 连安装目录和运行用户一起删掉
sudo bash deploy/uninstall.sh --purge
```

---

## 十、手工部署（不用脚本）

如果你想把每一步都握在自己手里：

```bash
# 1. 复制文件
sudo mkdir -p /opt/ai-learning-lab
sudo tar -C /tmp/ai-learning-lab -cf - . | sudo tar -C /opt/ai-learning-lab -xf -

# 2. 建用户并授权
sudo useradd --system --no-create-home --shell /bin/false ailab
sudo mkdir -p /opt/ai-learning-lab/logs
sudo chown -R root:root /opt/ai-learning-lab
sudo chown ailab:ailab /opt/ai-learning-lab/logs

# 3. 装服务（把模板里的占位符换成实际值）
sudo sed -e 's|@APP_DIR@|/opt/ai-learning-lab|g' \
         -e 's|@RUN_USER@|ailab|g' -e 's|@RUN_GROUP@|ailab|g' \
         -e 's|@PYTHON@|/usr/bin/python3|g' \
         -e 's|@BIND_HOST@|127.0.0.1|g' -e 's|@PORT@|8765|g' \
         -e 's|@NONEWPRIV@|true|g' \
         -e 's|@EXTRA_SERVICE_DIRECTIVES@||g' \
         deploy/ailab.service.template | sudo tee /etc/systemd/system/ailab.service

sudo systemctl daemon-reload
sudo systemctl enable --now ailab

# 4. 装反代
sudo sed -e 's|@LISTEN_PORT@|80|g' -e 's|@PORT@|8765|g' -e 's|@SERVER_NAME@|_|g' \
  deploy/nginx-ailab.conf.template | sudo tee /etc/nginx/conf.d/ailab.conf
sudo nginx -t && sudo systemctl reload nginx

# 5. SELinux（仅 Enforcing 时需要）
sudo setsebool -P httpd_can_network_connect 1
```

---

## 十一、几个必须知道的限制

1. **不能用 `file://` 双击打开**。浏览器禁止在 `file://` 下加载 ES module，这与是否联网无关。必须走 HTTP。

2. **不需要外网**。所有资源（JS、CSS、KaTeX 字体、图片）都在本地，不请求任何 CDN。断网环境下页面照样完整渲染。

3. **Transformer Explainer 只支持预计算示例**。界面里的 `Examples` 下拉有 5 组预置句子，自由输入不生效——这是离线版的既定行为，要跑真实 GPT-2 推理还得额外几百 MB 的 ONNX 权重。

4. **HTTPS 需要自己加**。当前是纯 HTTP。内网若有证书，在 `ailab.conf` 里加 443 的 server 块即可，后端不用改。

5. **部署脚本在 Linux 上验证过语法，但未在真实服务器上跑过完整流程**（开发环境是 Windows）。首次部署时请留意每一步的输出，有报错直接看 `journalctl -u ailab`。
