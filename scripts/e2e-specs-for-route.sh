#!/usr/bin/env bash
# e2e-specs-for-route.sh — 画面(ルート)から、その画面を開く E2E spec を引く(M46-02・read-only)
#
# 背景 / なぜ要るか:
#   M46-RESEARCH-01 §4 D-5 ——直近の完了報告 10 本で `make e2e-only` を使った記載は 0 本。
#   E2E の全数は 377 秒(同 §3.2)かかるのに、「触った画面の spec だけ」を引く手段が無かった。
#   ⇒ テストの段 (i) 作業中(docs/process/rules-work-map.md §2)の E2E はここから引く。
#
#   ★spec × ルートの表を文書へ貼らず、毎回ここで引く(指示書 M46-02 §3.3-4)。
#     81 行の表は spec が増えるたびに古くなる。
#
# 何を拾うか:
#   (a) spec 本文の文字列リテラル("…" / '…' / `…`)のうち `/` で始まるもの。
#       `${…}` は 1 セグメントとして扱い、`?` 以降(クエリ)は落とす。`/api/` は除く。
#       ⇒ `page.goto("/trash")` のほか、`const PRESETS_URL = "/presets"` や
#         `{ path: "/combos" }` のように定数・表を経由する遷移も拾う。
#   (b) web/e2e/support/ の遷移ヘルパの呼び出し(HELPERS 表)。
#       ★`goto(` だけを見ると 81 本中 22 本を取りこぼす(M46-02 着手前の実査)。
#
# 限界(過信しないこと):
#   - **URL を本文に書かずクリックだけで到達する spec・リダイレクトは拾わない。** ⇒ 拾うのは
#     「その画面の URL を本文に書いている spec」であり、「その画面に到達する spec」の全部ではない。
#   - (a) はリテラルを見るため、遷移せず `toHaveURL("/combos")` と比べるだけの spec や
#     `a[href="/trash/combos/…"]` のようなセレクタも拾う(多めに出る向き。取りこぼしより安全なため許容)。
#   - **コンポーネントを触ったとき、どの画面に効くかは判断しない。** 製造が判断する。
#     ★迷ったら `make e2e`(全数)。
#   - HELPERS 表は手で持っている。ヘルパの名前が support/ から消えたら exit 2 で止まる
#     (黙って取りこぼさないため)。**ヘルパの遷移先が変わったことは検出しない。**
#
# 使い方:
#   bash scripts/e2e-specs-for-route.sh /trash                 … /trash を開く spec
#   bash scripts/e2e-specs-for-route.sh /combos/:id /compare   … 複数ルート(和集合)
#   bash scripts/e2e-specs-for-route.sh --list-routes          … router.tsx のルート一覧
#   ★ルートは web/src/router.tsx の path をそのまま渡す(`:id` 等のパラメータ込み)。
#   ★出力の最終行の `make e2e-only P="…"` をそのまま回す。**playwright を直接叩かない**(D-599)。
#
# 終了コード: 0=成功(0 本でも 0) / 2=実行エラー(未定義ルート・ヘルパ消失・python3 不在)
#
# 依存: python3。**未導入なら exit 2。**

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if ! command -v python3 >/dev/null 2>&1; then
  echo "e2e-specs-for-route: python3 が見つからない(未実行)" >&2
  exit 2
fi

if [ "$#" -eq 0 ]; then
  echo "usage: bash scripts/e2e-specs-for-route.sh <ルート>... | --list-routes" >&2
  echo "  例: bash scripts/e2e-specs-for-route.sh /trash" >&2
  echo "      bash scripts/e2e-specs-for-route.sh /combos/:id /compare" >&2
  exit 2
fi

exec python3 - "$ROOT" "$@" <<'PY'
import glob
import os
import re
import sys

root = sys.argv[1]
args = sys.argv[2:]

ROUTER = os.path.join(root, "web/src/router.tsx")
SPEC_GLOB = os.path.join(root, "web/e2e/*.spec.ts")
SUPPORT_GLOB = os.path.join(root, "web/e2e/support/*.ts")

# 遷移ヘルパ → 開くルート。★遷移先は web/e2e/support/ の実装を読んで書いた(2026-09-23)。
HELPERS = {
    "gotoNewComboFor": "/combos/new",          # support/character.ts
    "gotoNewComboRecipeFor": "/combos/new",    # support/editor-input.ts(gotoNewComboFor を呼ぶ)
    "gotoComboListFor": "/combos",             # support/character.ts
    "previewComboFile": "/import/combo",       # support/combo-io.ts
    "previewComboCsv": "/import/combo",        # support/combo-io.ts(previewComboFile を呼ぶ)
    "saveNewComboAndOpenDetail": "/combos/:id",  # support/new-combo.ts
}


def die(msg):
    print(f"e2e-specs-for-route: {msg}", file=sys.stderr)
    sys.exit(2)


try:
    with open(ROUTER, encoding="utf-8") as f:
        router_src = f.read()
except OSError as e:
    die(f"{ROUTER} を読めない: {e}")

routes = [p for p in re.findall(r'<Route\s+path="([^"]+)"', router_src) if p != "*"]
if not routes:
    die("router.tsx からルートを 1 件も読めなかった(書式が変わった可能性)")

if "--list-routes" in args:
    if args != ["--list-routes"]:
        die("--list-routes は単独で使う(ルートと組み合わせない)")
    for r in routes:
        print(r)
    sys.exit(0)

for a in args:
    if a not in routes:
        die(f"未定義のルート: {a}(--list-routes で一覧を出せる。パラメータは :id 等のまま渡す)")

support_src = ""
for p in sorted(glob.glob(SUPPORT_GLOB)):
    with open(p, encoding="utf-8") as f:
        support_src += f.read()
for name in HELPERS:
    if not re.search(r"export\s+(async\s+)?function\s+" + re.escape(name) + r"\b", support_src):
        die(f"遷移ヘルパ {name} が web/e2e/support/ に見つからない。本スクリプトの HELPERS 表を直すこと")


def route_regex(route):
    parts = []
    for seg in route.strip("/").split("/"):
        parts.append("[^/]+" if seg.startswith(":") else re.escape(seg))
    return re.compile("^/" + "/".join(parts) + "$") if parts != [""] else re.compile("^/$")


route_rx = {r: route_regex(r) for r in routes}
targets = set(args)


def resolve(lit):
    """リテラルを 1 つのルートへ解決する。★静的なセグメントが多いルートを優先する
    (react-router と同じ向き。`/combos/new` を `/combos/:id` に数えないため)。"""
    cands = [r for r, rx in route_rx.items() if rx.match(lit)]
    if not cands:
        return None
    return min(cands, key=lambda r: sum(seg.startswith(":") for seg in r.split("/")))


LITERAL = re.compile(r"""["'`](/[^"'`\s]*)["'`]""")


def normalize(lit):
    lit = re.sub(r"\$\{[^}]*\}", "X", lit)
    lit = re.split(r"[?#]", lit, maxsplit=1)[0]
    if len(lit) > 1:
        lit = lit.rstrip("/")
    return lit


specs = sorted(glob.glob(SPEC_GLOB))
if not specs:
    die("web/e2e/*.spec.ts が 1 本も無い")

hits = []
for path in specs:
    with open(path, encoding="utf-8") as f:
        src = f.read()
    why = set()
    for lit in LITERAL.findall(src):
        if lit.startswith("/api/") or lit == "/api":
            continue
        r = resolve(normalize(lit))
        if r in targets:
            why.add(f"{r} ← リテラル")
    for name, route in HELPERS.items():
        if route in targets and re.search(r"\b" + re.escape(name) + r"\(", src):
            why.add(f"{route} ← {name}")
    if why:
        hits.append((os.path.basename(path), sorted(why)))

print(f"# 対象ルート: {' '.join(args)}")
print(f"# 走査: web/e2e/*.spec.ts {len(specs)} 本 → 該当 {len(hits)} 本")
for name, why in hits:
    print(f"{name}\t{' / '.join(why)}")
if hits:
    print(f'make e2e-only P="{" ".join(n for n, _ in hits)}"')
else:
    print("# 該当 0 本。クリック遷移で到達する spec は拾えない——迷ったら make e2e(全数)")
PY
