#!/usr/bin/env bash
# AI Learning Lab - Linux server installer.
#
# Registers the portal as a systemd service (starts on boot, restarts on crash)
# and, when nginx is available, publishes it on port 80 through a reverse proxy
# bound to 127.0.0.1 so the app itself is never exposed directly.
#
#   sudo bash deploy/install.sh
#   sudo bash deploy/install.sh --http-port 8080
#   sudo bash deploy/install.sh --mode direct --http-port 80   # no nginx
#
# Re-running the script upgrades an existing install in place.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

APP_DIR="/opt/ai-learning-lab"
BACKEND_PORT="8765"
HTTP_PORT="80"
MODE="auto"
RUN_USER="ailab"
SERVER_NAME="_"
SKIP_FIREWALL=0
SERVICE_NAME="ailab"

RED=$'\033[31m'; GRN=$'\033[32m'; YEL=$'\033[33m'; CYN=$'\033[36m'; DIM=$'\033[2m'; RST=$'\033[0m'

info() { printf '%s\n' "${CYN}[info]${RST} $*"; }
ok()   { printf '%s\n' "${GRN}[ ok ]${RST} $*"; }
warn() { printf '%s\n' "${YEL}[warn]${RST} $*"; }
die()  { printf '%s\n' "${RED}[fail]${RST} $*" >&2; exit 1; }

trap 'die "第 $LINENO 行执行失败，安装已中止。已完成的步骤不会自动回滚，请查看上面的报错。"' ERR

usage() {
    cat <<'EOF'
用法: sudo bash deploy/install.sh [选项]

  --app-dir DIR        安装目录（默认 /opt/ai-learning-lab）
  --port PORT          后端监听端口（默认 8765，仅 proxy 模式使用）
  --http-port PORT     对外访问端口（默认 80）
  --mode MODE          auto | proxy | direct（默认 auto）
                        auto   : 有 nginx 走反代，没有则直绑对外端口
                        proxy  : 强制 nginx 反向代理，要求已安装 nginx
                        direct : 不使用代理，服务直接监听对外端口
  --user USER          运行服务的系统用户（默认 ailab）
  --server-name NAME   nginx server_name（默认 _，即匹配任意主机名）
  --no-firewall        不修改防火墙规则
  -h, --help           显示本帮助

示例:
  sudo bash deploy/install.sh                          # 有 nginx 时装到 80 端口
  sudo bash deploy/install.sh --http-port 8080         # 内网 80 被占用时换端口
  sudo bash deploy/install.sh --mode direct            # 无 nginx，直绑 80
  sudo bash deploy/install.sh --app-dir /data/ailab    # 换安装目录
EOF
}

while [ $# -gt 0 ]; do
    case "$1" in
        --app-dir)      APP_DIR="${2:?--app-dir 需要参数}"; shift 2 ;;
        --port)         BACKEND_PORT="${2:?--port 需要参数}"; shift 2 ;;
        --http-port)    HTTP_PORT="${2:?--http-port 需要参数}"; shift 2 ;;
        --mode)         MODE="${2:?--mode 需要参数}"; shift 2 ;;
        --user)         RUN_USER="${2:?--user 需要参数}"; shift 2 ;;
        --server-name)  SERVER_NAME="${2:?--server-name 需要参数}"; shift 2 ;;
        --no-firewall)  SKIP_FIREWALL=1; shift ;;
        -h|--help)      usage; exit 0 ;;
        *)              die "未知参数: $1（用 --help 查看用法）" ;;
    esac
done

case "$MODE" in auto|proxy|direct) ;; *) die "--mode 只能是 auto / proxy / direct" ;; esac
case "$BACKEND_PORT" in ''|*[!0-9]*) die "--port 必须是数字" ;; esac
case "$HTTP_PORT" in ''|*[!0-9]*) die "--http-port 必须是数字" ;; esac
[ "$BACKEND_PORT" -ge 1 ] && [ "$BACKEND_PORT" -le 65535 ] || die "--port 超出范围"
[ "$HTTP_PORT" -ge 1 ] && [ "$HTTP_PORT" -le 65535 ] || die "--http-port 超出范围"

printf '\n%s\n' "============================================================="
printf ' AI Learning Lab 部署\n'
printf '   源目录  : %s\n' "$SOURCE_DIR"
printf '   安装到  : %s\n' "$APP_DIR"
printf '   模式    : %s\n' "$MODE"
printf '%s\n\n' "============================================================="

# ---------------------------------------------------------------- 1. 前置检查
[ "$(id -u)" = "0" ] || die "需要 root 权限，请用 sudo 运行"

PY_BIN=""
for cand in python3.12 python3.11 python3.10 python3 python; do
    if command -v "$cand" >/dev/null 2>&1 \
       && "$cand" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)' 2>/dev/null; then
        PY_BIN="$(command -v "$cand")"
        break
    fi
done
[ -n "$PY_BIN" ] || die "未找到 Python 3.8+。Debian/Ubuntu: apt-get install -y python3；RHEL/CentOS: yum install -y python3"
ok "Python $("$PY_BIN" -c 'import sys;print("%d.%d.%d"%sys.version_info[:3])') ($PY_BIN)"

command -v systemctl >/dev/null 2>&1 && [ -d /run/systemd/system ] \
    || die "未检测到运行中的 systemd。容器内请改用宿主机部署，或直接运行 python3 serve.py 并用容器的重启策略保活"

[ -f "$SOURCE_DIR/serve.py" ] || die "源目录里没有 serve.py，请从项目根目录运行本脚本"
[ -f "$SCRIPT_DIR/ailab.service.template" ] || die "缺少 deploy/ailab.service.template"

# ---------------------------------------------------------------- 2. 运行用户
if id -u "$RUN_USER" >/dev/null 2>&1; then
    RUN_GROUP="$(id -gn "$RUN_USER")"
    ok "运行用户 $RUN_USER 已存在（组 $RUN_GROUP）"
else
    useradd --system --no-create-home --home-dir "$APP_DIR" --shell /bin/false "$RUN_USER" 2>/dev/null \
        || useradd -r --no-create-home -d "$APP_DIR" -s /bin/false "$RUN_USER"
    RUN_GROUP="$(id -gn "$RUN_USER")"
    ok "已创建系统用户 $RUN_USER（组 $RUN_GROUP，无登录权限）"
fi

# ---------------------------------------------------------------- 3. 复制文件
mkdir -p "$APP_DIR"
if [ "$(readlink -f "$SOURCE_DIR")" = "$(readlink -f "$APP_DIR")" ]; then
    info "源目录与安装目录相同，跳过复制（就地安装）"
else
    info "复制项目文件到 $APP_DIR ..."
    # 升级场景下 logs/ 可能正被服务写入，tar 会以退出码 1 报告 "file changed as
    # we read it"。那是警告不是失败，所以这里单独判断退出码而不是让 pipefail 中止。
    set +o pipefail
    tar -C "$SOURCE_DIR" \
        --exclude='./.git' \
        --exclude='./.workbuddy' \
        --exclude='*/__pycache__' \
        --exclude='./logs/*.log' \
        --exclude='./logs/shots' \
        --exclude='./logs/*.pid' \
        -cf - . 2>/dev/null | tar -C "$APP_DIR" -xf -
    TAR_RC="${PIPESTATUS[0]}"
    set -o pipefail
    [ "$TAR_RC" -le 1 ] || die "复制文件失败（tar 退出码 $TAR_RC）"
    ok "文件复制完成（$(du -sh "$APP_DIR" | cut -f1)）"
fi

# Windows 上打包再传过来的文件常带 CRLF，会让 service/nginx 解析异常。
find "$APP_DIR" -maxdepth 3 -type f \
    \( -name '*.sh' -o -name '*.service' -o -name '*.template' -o -name '*.conf' \) \
    -print0 2>/dev/null | xargs -0 -r sed -i 's/\r$//' 2>/dev/null || true

mkdir -p "$APP_DIR/logs"
chown -R root:root "$APP_DIR"
chmod -R go-w "$APP_DIR"
chown "$RUN_USER:$RUN_GROUP" "$APP_DIR/logs"
chmod 755 "$APP_DIR/logs"
ok "目录权限已设置（root 所有，$RUN_USER 只写 logs/）"

# ---------------------------------------------------------------- 4. 决定模式
HAVE_NGINX=0
command -v nginx >/dev/null 2>&1 && HAVE_NGINX=1

EFFECTIVE="$MODE"
if [ "$MODE" = "auto" ]; then
    if [ "$HAVE_NGINX" = "1" ]; then EFFECTIVE="proxy"; else EFFECTIVE="direct"; fi
fi
if [ "$EFFECTIVE" = "proxy" ] && [ "$HAVE_NGINX" != "1" ]; then
    die "--mode proxy 要求已安装 nginx，但未找到。先执行 apt-get install -y nginx / yum install -y nginx，或改用 --mode direct"
fi

EXTRA_DIRECTIVES=""
BIND_HOST="127.0.0.1"
LISTEN_PORT="$HTTP_PORT"
NONEWPRIV="true"
if [ "$EFFECTIVE" = "direct" ]; then
    BIND_HOST="0.0.0.0"
    BACKEND_PORT="$HTTP_PORT"
    # 非 root 进程绑定 1024 以下端口所需的最小权限，不给完整 root。
    EXTRA_DIRECTIVES="$(printf 'AmbientCapabilities=CAP_NET_BIND_SERVICE\nCapabilityBoundingSet=CAP_NET_BIND_SERVICE')"
    # 旧版 systemd 在 NoNewPrivileges=yes 时会丢弃 AmbientCapabilities，
    # 那样进程就绑不了 80 端口，所以 direct 模式必须关掉它。
    NONEWPRIV="false"
    info "模式: direct —— 服务直接监听 ${BIND_HOST}:${BACKEND_PORT}"
else
    info "模式: proxy —— nginx :${LISTEN_PORT} -> 127.0.0.1:${BACKEND_PORT}"
fi

# ---------------------------------------------------------------- 5. 生成并启动服务
render() {
    local tpl="$1" out="$2"; shift 2
    "$PY_BIN" - "$tpl" "$out" "$@" <<'PYEOF'
import sys
tpl_path, out_path = sys.argv[1], sys.argv[2]
text = open(tpl_path, encoding="utf-8").read()
for pair in sys.argv[3:]:
    key, sep, value = pair.partition("=")
    if not sep:
        raise SystemExit(f"bad replacement: {pair}")
    text = text.replace(key, value)
open(out_path, "w", encoding="utf-8", newline="\n").write(text)
PYEOF
}

UNIT_PATH="/etc/systemd/system/${SERVICE_NAME}.service"
render "$SCRIPT_DIR/ailab.service.template" "$UNIT_PATH" \
    "@APP_DIR@=$APP_DIR" \
    "@RUN_USER@=$RUN_USER" \
    "@RUN_GROUP@=$RUN_GROUP" \
    "@PYTHON@=$PY_BIN" \
    "@BIND_HOST@=$BIND_HOST" \
    "@PORT@=$BACKEND_PORT" \
    "@NONEWPRIV@=$NONEWPRIV" \
    "@EXTRA_SERVICE_DIRECTIVES@=$EXTRA_DIRECTIVES"
chmod 644 "$UNIT_PATH"
ok "已生成 $UNIT_PATH"

systemctl daemon-reload
systemctl enable "$SERVICE_NAME" >/dev/null 2>&1 || warn "设置开机自启失败，请手动执行 systemctl enable $SERVICE_NAME"
systemctl restart "$SERVICE_NAME"
ok "服务已启动并设为开机自启"

# ---------------------------------------------------------------- 6. 后端就绪检查
# 不依赖 curl（最小化安装的服务器常常没有），统一用 Python 探测。
http_probe() {
    local port="$1" path="$2" timeout="${3:-3}"
    "$PY_BIN" - "$port" "$path" "$timeout" >/dev/null 2>&1 <<'PYEOF'
import sys, urllib.request
port, path, timeout = sys.argv[1], sys.argv[2], float(sys.argv[3])
urllib.request.urlopen(f"http://127.0.0.1:{port}{path}", timeout=timeout).read()
PYEOF
}

info "等待后端响应 127.0.0.1:${BACKEND_PORT} ..."
BACKEND_OK=0
for _ in {1..30}; do
    if http_probe "$BACKEND_PORT" "/api/status" 2; then BACKEND_OK=1; break; fi
    sleep 1
done
if [ "$BACKEND_OK" != "1" ]; then
    printf '\n%s\n' "${RED}后端未在 30 秒内就绪。最近日志：${RST}"
    journalctl -u "$SERVICE_NAME" -n 30 --no-pager 2>/dev/null || true
    die "部署失败，请根据上面的日志排查（常见原因：端口被占、Python 版本过低、SELinux 拦截）"
fi
ok "后端 /api/status 返回正常"

# ---------------------------------------------------------------- 7. nginx 反代
NGINX_APPLIED=0
if [ "$EFFECTIVE" = "proxy" ]; then
    NGINX_CONF="/etc/nginx/conf.d/ailab.conf"
    mkdir -p /etc/nginx/conf.d

    # 记录需要回滚的状态
    DISABLED_SITE=""
    if [ -e "$NGINX_CONF" ]; then
        cp -a "$NGINX_CONF" "${NGINX_CONF}.bak.$(date +%s)"
        info "已备份原 $NGINX_CONF"
    fi

    # Debian/Ubuntu 自带 default 站点同样监听 80 且标记 default_server；
    # 两个 default_server 共存会让 nginx -t 直接失败。
    for site in /etc/nginx/sites-enabled/default; do
        if [ -e "$site" ] && grep -qE 'listen[[:space:]]+(\[::\]:)?'"${LISTEN_PORT}"'( |;|$)' "$site" 2>/dev/null; then
            mv "$site" "${site}.ailab-disabled"
            DISABLED_SITE="$site"
            warn "已临时禁用默认站点 $site（改名 .ailab-disabled），避免与 $LISTEN_PORT 端口冲突"
        fi
    done

    render "$SCRIPT_DIR/nginx-ailab.conf.template" "$NGINX_CONF" \
        "@LISTEN_PORT@=$LISTEN_PORT" \
        "@PORT@=$BACKEND_PORT" \
        "@SERVER_NAME@=$SERVER_NAME"

    if nginx -t >/dev/null 2>&1; then
        # 依次尝试：热加载 -> systemd 重载 -> systemd 启动。绝不裸跑 nginx，
        # 那会前台阻塞把安装脚本挂住。
        nginx -s reload 2>/dev/null \
            || systemctl reload nginx 2>/dev/null \
            || systemctl start nginx 2>/dev/null \
            || warn "nginx 已接受新配置，但未能自动重载，请手动执行 systemctl restart nginx"
        NGINX_APPLIED=1
        ok "nginx 已加载反代配置（:$LISTEN_PORT -> 127.0.0.1:$BACKEND_PORT）"
    else
        printf '\n%s\n' "${RED}nginx 配置检查失败：${RST}"
        nginx -t 2>&1 | sed 's/^/    /' || true
        rm -f "$NGINX_CONF"
        [ -n "$DISABLED_SITE" ] && [ -e "${DISABLED_SITE}.ailab-disabled" ] && mv "${DISABLED_SITE}.ailab-disabled" "$DISABLED_SITE"
        die "已回滚 nginx 配置。后端服务仍在运行，可直接访问 http://127.0.0.1:${BACKEND_PORT}/"
    fi

    # SELinux 会拦下 nginx 到 127.0.0.1 的反代连接。
    if command -v getenforce >/dev/null 2>&1 && [ "$(getenforce 2>/dev/null)" = "Enforcing" ]; then
        if command -v setsebool >/dev/null 2>&1; then
            setsebool -P httpd_can_network_connect 1 2>/dev/null \
                && ok "已允许 SELinux 下 nginx 发起网络连接（httpd_can_network_connect）" \
                || warn "setsebool 失败，若出现 502 请手动执行: setsebool -P httpd_can_network_connect 1"
        fi
    fi
fi

# ---------------------------------------------------------------- 8. 防火墙
if [ "$SKIP_FIREWALL" = "0" ]; then
    if command -v firewall-cmd >/dev/null 2>&1 && firewall-cmd --state >/dev/null 2>&1; then
        firewall-cmd --permanent --add-port="${LISTEN_PORT}/tcp" >/dev/null 2>&1
        firewall-cmd --reload >/dev/null 2>&1
        ok "firewalld 已放行 ${LISTEN_PORT}/tcp"
    elif command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -qi active; then
        ufw allow "${LISTEN_PORT}/tcp" >/dev/null 2>&1
        ok "ufw 已放行 ${LISTEN_PORT}/tcp"
    else
        info "未检测到启用的 firewalld/ufw，跳过防火墙配置（如无法访问请检查 iptables/云安全组）"
    fi
else
    info "已按 --no-firewall 跳过防火墙配置"
fi

# ---------------------------------------------------------------- 9. 端到端验证
info "验证对外访问 http://127.0.0.1:${LISTEN_PORT}/ ..."
FRONT_OK=0
for _ in {1..15}; do
    if http_probe "$LISTEN_PORT" "/" 3; then FRONT_OK=1; break; fi
    sleep 1
done
[ "$FRONT_OK" = "1" ] && ok "对外端口 ${LISTEN_PORT} 返回正常" \
    || warn "对外端口 ${LISTEN_PORT} 未响应，请检查 nginx 状态或防火墙"

# ---------------------------------------------------------------- 10. 记录与总结
cat > "$SCRIPT_DIR/.installed" <<EOF
APP_DIR=$APP_DIR
SERVICE_NAME=$SERVICE_NAME
RUN_USER=$RUN_USER
MODE=$EFFECTIVE
BIND_HOST=$BIND_HOST
BACKEND_PORT=$BACKEND_PORT
LISTEN_PORT=$LISTEN_PORT
NGINX_APPLIED=$NGINX_APPLIED
INSTALLED_AT=$(date '+%Y-%m-%d %H:%M:%S')
EOF

SERVER_IP="$(ip route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src"){print $(i+1); exit}}')"
[ -n "$SERVER_IP" ] || SERVER_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
[ -n "$SERVER_IP" ] || SERVER_IP="<服务器IP>"

printf '\n%s\n' "============================================================="
printf '%s\n' " ${GRN}部署完成${RST}"
printf '%s\n' "============================================================="
printf ' 访问地址 : %shttp://%s/%s\n' "$GRN" "$SERVER_IP" "$RST"
printf ' 服务名称 : %s\n' "$SERVICE_NAME"
printf ' 后端监听 : %s:%s\n' "$BIND_HOST" "$BACKEND_PORT"
printf ' 模式     : %s\n' "$EFFECTIVE"
printf '\n 常用命令：\n'
printf '   systemctl status %s        # 查看状态\n' "$SERVICE_NAME"
printf '   systemctl restart %s       # 重启\n' "$SERVICE_NAME"
printf '   journalctl -u %s -f       # 实时日志\n' "$SERVICE_NAME"
printf '   journalctl -u %s -n 100   # 最近 100 行\n' "$SERVICE_NAME"
printf '   bash deploy/uninstall.sh    # 卸载\n'
printf '\n 注意：页面必须通过 HTTP 访问，双击本地 html 文件（file://）无法加载。\n'
printf '%s\n\n' "============================================================="
