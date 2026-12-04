#!/usr/bin/env bash
# AI Learning Lab - deployment environment check.
#
# Read-only: this script changes nothing. Run it on the target server first so
# install.sh does not fail halfway through.
#
#   bash deploy/check-env.sh
#
# Exit code 0 = ready, 1 = at least one hard blocker found.

set -uo pipefail

OK_COUNT=0
BLOCKERS=0
NOTES=()

c_ok()   { printf '  \033[32m[OK]\033[0m   %s\n' "$*"; OK_COUNT=$((OK_COUNT + 1)); }
c_note() { printf '  \033[36m[提示]\033[0m %s\n' "$*"; NOTES+=("$*"); }
c_warn() { printf '  \033[33m[注意]\033[0m %s\n' "$*"; NOTES+=("$*"); }
c_bad()  { printf '  \033[31m[阻塞]\033[0m %s\n' "$*"; BLOCKERS=$((BLOCKERS + 1)); }

section() { printf '\n\033[1m%s\033[0m\n' "$*"; }

printf '=============================================================\n'
printf ' AI Learning Lab - 服务器部署环境自检\n'
printf ' 主机: %s   时间: %s\n' "$(hostname 2>/dev/null || echo unknown)" "$(date '+%Y-%m-%d %H:%M:%S')"
printf '=============================================================\n'

section '1. 操作系统'
if [ -r /etc/os-release ]; then
    # shellcheck disable=SC1091
    . /etc/os-release
    c_ok "${PRETTY_NAME:-$NAME $VERSION}"
    OS_ID="${ID:-unknown}"
    OS_LIKE="${ID_LIKE:-}"
else
    c_warn "无法读取 /etc/os-release（非标准 Linux 发行版？）"
    OS_ID=unknown
    OS_LIKE=""
fi
printf ' 内核: %s  架构: %s\n' "$(uname -r)" "$(uname -m)"

section '2. 服务管理器（决定能不能"一直运行"）'
if command -v systemctl >/dev/null 2>&1 && [ -d /run/systemd/system ]; then
    c_ok "systemd $(systemctl --version 2>/dev/null | head -1 | awk '{print $2}')"
else
    c_bad "未检测到运行中的 systemd，无法注册开机自启服务"
    c_note "容器环境（docker/podman）里通常没有 systemd，请改用宿主机部署或 --restart=always 容器策略"
fi

section '3. Python 运行时'
PY_BIN=""
for cand in python3.12 python3.11 python3.10 python3 python; do
    if command -v "$cand" >/dev/null 2>&1; then
        if "$cand" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)' 2>/dev/null; then
            PY_BIN="$(command -v "$cand")"
            break
        fi
    fi
done
if [ -n "$PY_BIN" ]; then
    PY_VER="$("$PY_BIN" -c 'import sys; print("%d.%d.%d" % sys.version_info[:3])')"
    c_ok "Python $PY_VER ($PY_BIN)"
    case "$PY_VER" in
        3.8.*|3.9.*) c_note "建议升级到 3.10+，性能更好；3.8/3.9 也能运行" ;;
    esac
else
    c_bad "未找到 Python 3.8+"
    c_note "安装：Debian/Ubuntu  apt-get install -y python3 ；RHEL/CentOS  yum install -y python3"
fi

section '4. 反向代理'
NGINX_BIN="$(command -v nginx 2>/dev/null || true)"
if [ -n "$NGINX_BIN" ]; then
    c_ok "nginx $("$NGINX_BIN" -v 2>&1 | awk -F/ '{print $2}')  ($NGINX_BIN)"
    if "$NGINX_BIN" -t >/dev/null 2>&1; then
        c_ok "nginx 现有配置语法检查通过"
    else
        c_warn "nginx 现有配置已存在问题，装我们的 server 块前应先修好"
    fi
else
    c_warn "未安装 nginx"
    c_note "有 nginx 时走反代（推荐）；没有则 install.sh 会退回直绑端口模式"
    c_note "安装：Debian/Ubuntu  apt-get install -y nginx ；RHEL/CentOS  yum install -y nginx"
fi

section '5. 端口占用'
port_holder() {
    local p="$1"
    if command -v ss >/dev/null 2>&1; then
        ss -lntp 2>/dev/null | awk -v p=":$p" '$4 ~ p"$" {print; found=1} END {exit !found}'
    elif command -v netstat >/dev/null 2>&1; then
        netstat -lntp 2>/dev/null | awk -v p=":$p" '$4 ~ p"$" {print; found=1} END {exit !found}'
    else
        return 2
    fi
}
for p in 80 8765; do
    if line="$(port_holder "$p")"; then
        c_warn "端口 $p 已被占用：$line"
        if [ "$p" = "80" ]; then
            c_note "80 被占用时可用 --http-port 8080 换端口，或先停掉占用者"
        else
            c_note "后端端口可用 --port 参数换一个"
        fi
    else
        rc=$?
        if [ "$rc" = "2" ]; then
            c_warn "没有 ss/netstat，无法检查端口 $p"
        else
            c_ok "端口 $p 空闲"
        fi
    fi
done

section '6. 防火墙'
FW_FOUND=0
if command -v firewall-cmd >/dev/null 2>&1 && firewall-cmd --state >/dev/null 2>&1; then
    FW_FOUND=1
    c_note "firewalld 运行中，安装后需要放行端口：firewall-cmd --permanent --add-port=80/tcp && firewall-cmd --reload"
fi
if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -qi active; then
    FW_FOUND=1
    c_note "ufw 已启用，安装后需要放行端口：ufw allow 80/tcp"
fi
if command -v iptables >/dev/null 2>&1; then
    POLICY="$(iptables -S INPUT 2>/dev/null | head -1)"
    [ -n "$POLICY" ] && printf '  iptables 默认策略: %s\n' "$POLICY"
fi
[ "$FW_FOUND" = "0" ] && c_ok "未检测到启用的 firewalld/ufw（iptables 规则仍可能拦截）"

section '7. SELinux（CentOS/RHEL/麒麟 关键项）'
if command -v getenforce >/dev/null 2>&1; then
    SE="$(getenforce 2>/dev/null)"
    if [ "$SE" = "Enforcing" ]; then
        c_warn "SELinux = Enforcing"
        c_note "nginx 反代到 127.0.0.1 需要执行：setsebool -P httpd_can_network_connect 1"
    else
        c_ok "SELinux = ${SE:-未知}"
    fi
else
    c_ok "未启用 SELinux"
fi

section '8. 磁盘与内存'
APP_TARGET="${1:-/opt}"
AVAIL_MB="$(df -Pm "$APP_TARGET" 2>/dev/null | awk 'NR==2 {print $4}')"
if [ -n "${AVAIL_MB:-}" ]; then
    if [ "$AVAIL_MB" -lt 100 ]; then
        c_bad "$APP_TARGET 仅剩 ${AVAIL_MB}MB，至少需要 100MB"
    else
        c_ok "$APP_TARGET 可用空间 ${AVAIL_MB}MB（本项目约 40MB）"
    fi
else
    c_warn "无法读取 $APP_TARGET 的磁盘空间"
fi
if [ -r /proc/meminfo ]; then
    MEM_MB="$(awk '/MemTotal/ {printf "%d", $2/1024}' /proc/meminfo)"
    if [ "$MEM_MB" -lt 256 ]; then
        c_warn "内存仅 ${MEM_MB}MB，gzip 预热可能较慢"
    else
        c_ok "内存 ${MEM_MB}MB"
    fi
fi

section '9. 当前身份'
if [ "$(id -u)" = "0" ]; then
    c_ok "root（可以注册 systemd 服务、配置 nginx）"
else
    c_warn "当前用户 $(id -un) 非 root；install.sh 需要 sudo 或 root"
fi

printf '\n=============================================================\n'
printf ' 汇总: %d 项通过, %d 项阻塞\n' "$OK_COUNT" "$BLOCKERS"
if [ "$BLOCKERS" -gt 0 ]; then
    printf ' \033[31m结论: 存在阻塞项，先解决再运行 install.sh\033[0m\n'
elif [ ${#NOTES[@]} -gt 0 ]; then
    printf ' \033[33m结论: 可以部署，但有 %d 条注意事项（见上）\033[0m\n' "${#NOTES[@]}"
else
    printf ' \033[32m结论: 环境干净，可以直接运行 bash deploy/install.sh\033[0m\n'
fi
printf '=============================================================\n'

[ "$BLOCKERS" -gt 0 ] && exit 1
exit 0
