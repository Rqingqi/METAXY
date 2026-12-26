#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
config="${1:-../服务器填写表.env}"
get_field(){
  sed -n "s/^$1=//p" "$config" | tr -d '\r'
}
export GAME_ORIGIN="$(get_field GAME_ORIGIN)"
export GAME_DATA="$(get_field GAME_DATA)"
case "$GAME_ORIGIN" in *[[:space:]]*|*/) echo "Check GAME_ORIGIN"; exit 1;; http://?*|https://?*) ;; *) echo "Set GAME_ORIGIN"; exit 1;; esac
case "$GAME_DATA" in /?*) ;; *) echo "Set absolute GAME_DATA"; exit 1;; esac
umask 077
node -e "require('node:sqlite'); if(new URL(process.env.GAME_ORIGIN).origin!==process.env.GAME_ORIGIN)process.exit(1)"
if [ "${2:-}" = backup ]; then exec node backup.js; fi
exec node server.js
