#!/bin/zsh
set -eu
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
if ! command -v python3 >/dev/null 2>&1 || ! python3 -IB -c 'import sys; sys.exit(sys.version_info < (3, 9))' 2>/dev/null; then
    print '需要 Python 3.9 或更新版本。也可直接打开 web/index.html 使用手动核验。'
    read -r '?按回车退出。'
    exit 1
fi
# 仅原工作目录可以沿用本机开发授权。分发包固定关闭。
if [[ "${PWD:h:t}" == 'TRAE AI 全国大学生创造力大赛' && "${PWD:t}" == '有据V3.1' ]]; then
    export YJ_USE_LOCAL_GRANT="${YJ_USE_LOCAL_GRANT:-1}"
else
    export YJ_USE_LOCAL_GRANT=0
fi
exec python3 -IB local/server.py "$@"
