#!/bin/bash
# 古韵造物空工作台。只监听 127.0.0.1，数据在隔离目录。
# 不加载作者示例，不接账号，不采集，不发通知，不开隧道。
# 启动：scripts/phase1-demo.sh
# 分发演示（仍不接号、不发布；页面会标明测试夹具）：scripts/phase1-demo.sh --fixture
# 数据统计读本机已采到的数。没登录时显示未接入，不显示夹具假数字。
# 网页上的「刷新数据」不打开平台。真正只读采集要在登录之后，用隔离目录里的 hub 命令。
# 然后打开 http://127.0.0.1:8788/?key=guyun
# 停止：scripts/phase1-stop.sh
# 清空后重来：先停止，再 scripts/phase1-demo.sh --reset --fixture
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
export MAITIAN_DEMO_DIR="${MAITIAN_DEMO_DIR:-/tmp/guyun-phase1-74ad}"
export MAITIAN_DEMO_PORT="${MAITIAN_DEMO_PORT:-8788}"
export MAITIAN_BIND=127.0.0.1
export MAITIAN_DEMO=1
cd "$ROOT"
exec node src/guyun.mjs "$@"
