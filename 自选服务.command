#!/bin/zsh
set -eu
set +x
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
unset SILICONFLOW_API_KEY DEEPSEEK_API_KEY DASHSCOPE_API_KEY YJ_USE_LOCAL_GRANT DASHSCOPE_WORKSPACE
export YJ_NO_CLOUD=1
print '有据 3.1  ·  本次使用的服务'
print '1　本机核验与公开检索（默认）'
print '2　硅基流动 · DeepSeek-V4.1-Flash 问答与公开检索'
print '3　百炼 · Qwen3.8-Flash 问答与百炼联网搜索'
print '4　DeepSeek 官方网页搜索与本机核验'
print '5　硅基流动 DeepSeek 问答 + 百炼联网搜索（需要两个独立 Key）'
print '云服务由自己的账户付费。输入不会回显，只供本次进程使用。直接回车选 1。'
read -r 'choice?选项  '
case "${choice:-1}" in
  1) ;;
  2|3|4|5)
    if [[ "$choice" == 5 ]]; then
      read -rs 'secret?输入硅基流动 API Key 并按回车  '
      print
      [[ -n "$secret" ]] || { print '没有输入硅基流动 Key，已退出。'; exit 1; }
      export SILICONFLOW_API_KEY="$secret"
      unset secret
      read -rs 'secret?输入百炼 DashScope API Key 并按回车  '
      print
      [[ -n "$secret" ]] || { print '没有输入百炼 Key，已退出。'; exit 1; }
      export DASHSCOPE_API_KEY="$secret"
      unset secret
      read -r 'workspace?北京地域工作空间 ID（可留空）  '
      export DASHSCOPE_WORKSPACE="$workspace"
    else
      read -rs 'secret?输入所选平台的 API Key 并按回车  '
      print
      [[ -n "$secret" ]] || { print '没有输入，已退出。'; exit 1; }
      case "$choice" in
        2) export SILICONFLOW_API_KEY="$secret" ;;
        3) export DASHSCOPE_API_KEY="$secret"
           read -r 'workspace?北京地域工作空间 ID（可留空）  '
           export DASHSCOPE_WORKSPACE="$workspace" ;;
        4) export DEEPSEEK_API_KEY="$secret" ;;
      esac
      unset secret
    fi
    export YJ_NO_CLOUD=0
    ;; 
  *) print '选项无效，已退出。'; exit 1 ;;
esac
export YJ_USE_LOCAL_GRANT=0
exec ./启动有据.command "$@"
