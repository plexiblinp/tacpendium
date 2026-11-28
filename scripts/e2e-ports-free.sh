#!/usr/bin/env bash
# e2e-ports-free.sh — E2E の後に、E2E スタックのポートが空いたかを確かめる(道具。検査ではない)
#
# 背景(M45-02 §1.2-7 ／ followup `playwright-test-leaves-ports-occupied`):
#   E2E の後にポート(バックエンド 47390 ・vite preview 5273 等)が残ることがあり、次の起動が
#   `reuseExistingServer: false` ・`--strictPort` で「使用中」として落ちる。残ったことに
#   気づく手順が無かった。
#   根(M45-02 で実測): Ctrl-C・SIGTERM では Playwright が webServer を止めるが、Playwright 自身が
#   SIGKILL 等で突然死ぬと止める者が居らず、3 本とも init の子として残る。
#   ⇒ web/playwright.config.ts が各サーバを「親が死んだら SIGTERM」(setpriv --pdeathsig)で起こす。
#   本スクリプトはその結果を毎回確かめる(setpriv が無い環境・想定外の残り方の網)。
#
# ポートは web/playwright.config.ts と同じ規則で決める(★ここを変えたら両方を直すこと):
#   オフセット = config.toml の port - 47320(config.toml が無ければ 0)
#   バックエンド 47390 ・vite preview 5273 ・偽の GitHub 48390 ・embed 配信 49390(すべて + オフセット)
#
# 使い方: bash scripts/e2e-ports-free.sh          (Makefile の e2e / e2e-only が最後に呼ぶ)
# 終了コード: 0=すべて空いている / 1=残っている(PID を出す) / 2=実行エラー
#
# ★`ss` に依存しない(本リポジトリのクラウド環境には無い)。bash の /dev/tcp で接続を試みる。
set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "ERROR: git リポジトリ内で実行してください" >&2
  exit 2
}
cd "$ROOT" || exit 2

BASE_DEV_PORT=47320
dev_port=$BASE_DEV_PORT
if [ -f config.toml ]; then
  p="$(sed -nE 's/^[[:space:]]*port[[:space:]]*=[[:space:]]*([0-9]+).*/\1/p' config.toml | head -n 1)"
  [ -n "$p" ] && dev_port=$p
fi
off=$(( dev_port - BASE_DEV_PORT ))
PORTS=( $((47390 + off)) $((5273 + off)) $((48390 + off)) $((49390 + off)) )
GRACE_SEC=${E2E_PORTS_GRACE_SEC:-10}

# IPv4 と IPv6 の両方を試す(vite preview は localhost で listen し、::1 を先に解決する環境が在る。
# レビュー低-1)。どちらかで接続できれば「握られている」。
listening() {  # ポート
  (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null || (exec 3<>"/dev/tcp/::1/$1") 2>/dev/null
}

busy=()
for _ in $(seq 1 "$GRACE_SEC"); do
  busy=()
  for p in "${PORTS[@]}"; do
    listening "$p" && busy+=("$p")
  done
  [ "${#busy[@]}" -eq 0 ] && break
  sleep 1
done

if [ "${#busy[@]}" -eq 0 ]; then
  echo "E2E ports: free (${PORTS[*]})"
  exit 0
fi

echo "E2E ports: ★残っている: ${busy[*]}(${GRACE_SEC} 秒待っても空かない)" >&2
for p in "${busy[@]}"; do
  if command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"$p" -sTCP:LISTEN 2>/dev/null | sed 's/^/  /' >&2
  fi
done
echo "  次の E2E は「使用中」で落ちる。上の PID を止めてから回すこと。" >&2
exit 1
