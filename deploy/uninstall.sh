#!/usr/bin/env bash
# AI Learning Lab - Linux server uninstaller.
#
#   sudo bash deploy/uninstall.sh            # 停止服务、移除反代，保留文件
#   sudo bash deploy/uninstall.sh --purge    # 同时删除安装目录和运行用户
#
# 读取 install.sh 写下的 deploy/.installed；找不到时按默认值处理。

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

APP_DIR="/opt/ai-learning-lab"
SERVICE_NAME="ailab"
RUN_USER="ailab"
LISTEN_PORT="80"
PURGE=0
PURGE_USER=0

RED=$'\033[31m'; GRN=$'\033[32m'; YEL=$'\033[33m'; CYN=$'\033[36m'; RST=$'\033[0m'
info() { printf '%s\n' "${CYN}[info]${RST} $*"; }
ok()   { printf '%s\n' "${GRN}[ ok ]${RST} $*"; }
warn() { printf '%s\n' "${YEL}[warn]${RST} $*"; }
die()  { printf '%s\n' "${RED}[fail]${RST} $*" >&2; exit 1; }

while [ $# -gt 0 ]; do
    case "$1" in
        --purge)      PURGE=1; PURGE_USER=1; shift ;;
        --keep-user)  PURGE_USER=0; shift ;;
        -h|--help)    sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
        *)            die "未知参数: $1" ;;
    esac
done

[ "$(id -u)" = "0" ] || die "需要 root 权限，请用 sudo 运行"

if [ -f "$SCRIPT_DIR/.installed" ]; then
    # shellcheck disable=SC1091
    . "$SCRIPT_DIR/.installed"
    info "读取到安装记录：$SCRIPT_DIR/.installed"
else
    warn "未找到 deploy/.installed，按默认值卸载（$APP_DIR / $SERVICE_NAME）"
fi

if systemctl list-unit-files "${SERVICE_NAME}.service" >/dev/null 2>&1; then
    systemctl stop "$SERVICE_NAME" 2>/dev/null || true
    systemctl disable "$SERVICE_NAME" 2>/dev/null || true
    ok "服务已停止并取消开机自启"
fi

UNIT_PATH="/etc/systemd/system/${SERVICE_NAME}.service"
if [ -f "$UNIT_PATH" ]; then
    rm -f "$UNIT_PATH"
    systemctl daemon-reload
    ok "已删除 $UNIT_PATH"
fi

NGINX_CONF="/etc/nginx/conf.d/ailab.conf"
if [ -f "$NGINX_CONF" ]; then
    rm -f "$NGINX_CONF"
    for site in /etc/nginx/sites-enabled/default; do
        if [ -e "${site}.ailab-disabled" ]; then
            mv "${site}.ailab-disabled" "$site"
            ok "已恢复默认站点 $site"
        fi
    done
    if command -v nginx >/dev/null 2>&1 && nginx -t >/dev/null 2>&1; then
        nginx -s reload 2>/dev/null || systemctl reload nginx 2>/dev/null || true
        ok "nginx 已重新加载（反代配置已移除）"
    fi
fi

if [ "$PURGE" = "1" ]; then
    if [ -d "$APP_DIR" ]; then
        rm -rf "$APP_DIR"
        ok "已删除安装目录 $APP_DIR"
    fi
    if [ "$PURGE_USER" = "1" ] && id -u "$RUN_USER" >/dev/null 2>&1; then
        userdel "$RUN_USER" 2>/dev/null && ok "已删除用户 $RUN_USER" || warn "删除用户 $RUN_USER 失败（可能有进程占用）"
    fi
else
    info "安装目录 $APP_DIR 已保留（如需彻底清除请加 --purge）"
fi

printf '\n%s\n' "${GRN}卸载完成。${RST} 可用 bash deploy/install.sh 重新部署。\n"
