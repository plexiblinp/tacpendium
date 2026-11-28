#!/usr/bin/env bash
# check-e2e-watch.sh — 部品 → 幅の検査の E2E の対応(spec の目印 @e2e-watch)が黙って外れていないか(改善レーン 束 10)
#
# 中身は scripts/e2e-specs-for-files.sh --check である(判定の本体を 2 か所に持たない＝E-76)。
# 何を赤にするか([R] 部品の消失 ・[F] 目印の本数が床を割る ・[U] 未知のグループ ・[M] 幅を測らない目印
# ・[C] 目印の付け忘れ)と限界は、同スクリプトの冒頭にある。
#
# 使い方: bash scripts/check-e2e-watch.sh              … 検査
#         bash scripts/check-e2e-watch.sh --self-test  … 対照(合成のツリー)
# 終了コード: 0=違反なし / 1=違反あり / 2=実行エラー
# 回す契機: web/e2e/ の spec を足す ・消す ・改名するとき、共有の表の部品を改名 ・移すとき(常設の検査の全数にも入る)。

set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [ "${1:-}" = "--self-test" ]; then
  exec bash "$ROOT/scripts/e2e-specs-for-files.sh" --self-test
fi
if [ "$#" -ne 0 ]; then
  echo "usage: bash scripts/check-e2e-watch.sh [--self-test]" >&2
  exit 2
fi
exec bash "$ROOT/scripts/e2e-specs-for-files.sh" --check
