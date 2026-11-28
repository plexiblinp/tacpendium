#!/usr/bin/env bash
# e2e-specs-for-files.sh — 触った部品のファイルから、段 (i) で回す E2E spec を引く(改善レーン 束 10・read-only)
#
# 背景 / なぜ要るか:
#   scripts/e2e-specs-for-route.sh は「画面(ルート)」から spec を引く。部品を触ったとき、どの画面に効くかは
#   製造が判断していた。⇒ 共有の表の部品(ComboTable 系)を触った M56-02 ・M56-05 は、幅の検査の E2E を
#   段 (i) で回さず、段 (ii) の全数で初めて表のはみ出しを見つけた(M56-02＝63px ・M56-05＝39〜117px。
#   E-957 ・E-962)。開発者の決定(2026-11-17・D-1372)＝playbook の規則にせず機械にする。
#   followup `table-width-specs-in-stage-i`。
#
# 対応表の正本は 2 つに分けて持つ:
#   (1) spec の側の目印 —— spec の冒頭のコメント `// @e2e-watch: <グループ名>`。
#       ★spec を改名しても目印は spec と一緒に動く(名前の一覧を持たない)。
#   (2) グループの表 —— 下の GROUPS。グループごとに「起点の部品」と「目印の最小本数(floor)」を持つ。
#       ★監視するファイルは手で並べない。起点から import をたどって届く .tsx を毎回計算する
#         (部品が増えれば自動で入る)。.ts まで含めると lib/utils 等が入り、ほぼ何を触っても出るため .tsx に絞る。
#         .ts で幅に効くもの(列の定義)だけを extra に足す。
#
# 黙って外れないための検査(--check。scripts/check-e2e-watch.sh が呼ぶ。1 つでも当たれば exit 1):
#   [R] 起点 ・extra のファイルが無い(部品の改名 ・削除)
#   [F] 目印の付いた spec がグループの floor に届かない(spec の削除 ・目印の消失)。★ベースライン固定型。
#       増えたら知らせるだけ(floor を上げるのは並走の無い手番)
#   [U] 表に無いグループ名の目印 ・exempt(綴りの誤り)
#   [S] `@e2e-watch` を含むのに正しい形でない行(コロンが無い ・後ろに語が続く ・ブロックコメントの中 等。
#       付けたつもりで外れるのを止める。束 10 レビュー 中-2)。行末の CRLF は読むときに LF へ畳む
#   [M] 目印を持つ spec が幅を測っていない(scrollWidth も pageOverflowsHorizontally も無い＝目印が古い)
#   [C] 目印の無い spec がグループの「候補の形」を持つ(新しく足した幅の spec の付け忘れ)。
#       除くときは `// @e2e-watch-exempt: <グループ名> <理由>`
#
# 限界(過信しないこと):
#   - **起点から import で届かないものは見ない。** 行の中で開くエディタ(ComboEditor。ComboListPage が
#     render prop で渡す)と、表を載せるページ(ComboListPage ・MyComboPage ・GameUpdateCombosPage)は入らない。
#     ページは e2e-specs-for-route.sh の /combos 等から引ける。エディタの幅は製造が判断する(迷ったら make e2e)。
#   - [C] の候補の形は文字列の照合である。表の幅を別の書き方で測る spec は付け忘れても赤にならない
#     (floor が床になる)。
#   - 目印の付いた spec が「その部品の幅」を測っていることまでは見ない([M] は測る語があるかだけ)。
#   - **ロケールの文言(web/src/locales/*.json)だけの変更では出ない。** 操作の列の文言 1 つで列が広がった
#     E-957 の型である。ロケールはほぼ全ての画面の変更で触るため、入れると毎回出て意味を失う(束 10 で入れない
#     と判断した)。⇒ 表に出る文言を変えたら、自分で `make e2e-only` を回すこと。
#   - .ts は extra に名指ししたものだけ(列の定義 ・レシピの見せ方 ・表の値の整形)。他の .ts は出ない。
#   - import の解決は `@/` と相対だけ。動的 import(`import("…")`)・require は追わない。
#     文の切り出しは行頭の import / export から `;` までで見る(文字列の中の from に釣られないため)。
#   - 同じ spec に同じ目印が何行あっても 1 本と数える。目印の床を割らない exempt は件数だけ出す。
#
# 使い方:
#   bash scripts/e2e-specs-for-files.sh <ファイル>...     … 触ったファイルから spec と make e2e-only 行
#       ファイルはリポジトリのルートからでも web/ からでも(src/… も web/src/… も通る)
#   bash scripts/e2e-specs-for-files.sh --list            … グループごとの監視ファイルと目印の spec
#   bash scripts/e2e-specs-for-files.sh --check           … 上の [R][F][U][M][C](検査)
#   bash scripts/e2e-specs-for-files.sh --self-test       … 合成のツリーで陰性 ・陽性の対照
#   ★出力の最終行の `make e2e-only P="…"` をそのまま回す。**playwright を直接叩かない**(D-599)。
#   ★make test-web-related F=… の最後でも本スクリプトが呼ばれ、該当があれば E2E の行が出る。
#
# 終了コード: 0=成功(該当 0 本でも 0) / 1=--check ・--self-test の不合格 / 2=実行エラー(引数なし ・python3 不在)
#
# 依存: python3。**未導入なら exit 2。**

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if ! command -v python3 >/dev/null 2>&1; then
  echo "e2e-specs-for-files: python3 が見つからない(未実行)" >&2
  exit 2
fi

if [ "$#" -eq 0 ]; then
  echo "usage: bash scripts/e2e-specs-for-files.sh <ファイル>... | --list | --check | --self-test" >&2
  exit 2
fi

exec python3 - "$ROOT" "$@" <<'PY'
import glob
import os
import re
import shutil
import sys
import tempfile

# グループの表(正本)。★spec の名前は書かない——spec の側の目印で引く。
GROUPS = {
    "combo-table-width": {
        "desc": "共有の表(ComboTable 系)の幅の検査",
        "roots": ["web/src/features/combo/components/ComboTable.tsx"],
        # 列の定義(どの列があるか)は .ts だが表の幅を決める。
        # 表に出る値を組む .ts(レシピの見せ方 ・値の整形)も幅に効く(束 10 レビュー 中-3)。
        "extra": [
            "web/src/constants/combo-list.ts",
            "web/src/features/combo/recipeDisplay.ts",
            "web/src/features/combo/utils.ts",
        ],
        # 2026-11-18 の実査で 4 本(m24-03 ・m44-02 ・m56-03 ・m56-05)。
        "floor": 4,
        # [C] の候補の形＝本文に両方が在る spec(表の枠の scrollWidth を測る形)。
        "candidate": [r"""locator\(\s*["']table["']\s*\)""", r"\bscrollWidth\b"],
    },
}

MARK = re.compile(r"^[ \t]*//[ \t]*@e2e-watch:[ \t]*([\w-]+)[ \t]*$", re.M)
EXEMPT = re.compile(r"^[ \t]*//[ \t]*@e2e-watch-exempt:[ \t]*([\w-]+)[ \t]+\S", re.M)
MEASURES = re.compile(r"\bscrollWidth\b|\bpageOverflowsHorizontally\b")
LOOSE = re.compile(r"@e2e-watch")
# 文の頭(行頭の import / export)。文は次の `;` か、次の行頭の import / export の手前までとする。
STMT_HEAD = re.compile(r"^[ \t]*(?:import|export)\b", re.M)
FROM = re.compile(r"""\bfrom\s+["']([^"']+)["']|^[ \t]*import\s+["']([^"']+)["']""", re.M)


class Fatal(Exception):
    pass


def resolve(root, frm, spec):
    web_src = os.path.join(root, "web", "src")
    if spec.startswith("@/"):
        base = os.path.join(web_src, spec[2:])
    elif spec.startswith("."):
        base = os.path.normpath(os.path.join(os.path.dirname(frm), spec))
    else:
        return None
    for ext in ("", ".tsx", ".ts", "/index.tsx", "/index.ts"):
        p = base + ext
        if os.path.isfile(p):
            return os.path.normpath(p)
    return None


def import_specs(src):
    heads = [m.start() for m in STMT_HEAD.finditer(src)] + [len(src)]
    out = []
    for i in range(len(heads) - 1):
        stmt = src[heads[i]:heads[i + 1]]
        stmt = stmt.split(";", 1)[0]
        m = FROM.search(stmt)
        if m:
            out.append((m.group(1) or "", m.group(2) or ""))
    return out


def is_test(path):
    return bool(re.search(r"\.test\.tsx?$", path))


def watched_files(root, group):
    """起点から import でたどって届く .tsx(テスト以外)＋ extra を、リポジトリからの相対パスで返す。"""
    errors = []
    for rel in group["roots"] + group["extra"]:
        if not os.path.isfile(os.path.join(root, rel)):
            errors.append(f"[R] {rel} が無い(部品の改名 ・削除？ GROUPS の表を直すこと)")
    if errors:
        return None, errors
    seen = set()
    todo = [os.path.join(root, r) for r in group["roots"]]
    while todo:
        f = todo.pop()
        if f in seen:
            continue
        seen.add(f)
        with open(f, encoding="utf-8") as fh:
            src = fh.read()
        for a, b in import_specs(src):
            r = resolve(root, f, a or b)
            if r and r.endswith((".ts", ".tsx")) and not is_test(r):
                todo.append(r)
    files = {os.path.relpath(f, root) for f in seen if f.endswith(".tsx")}
    files |= set(group["extra"])
    return sorted(files), []


def scan_specs(root):
    specs = {}
    for p in sorted(glob.glob(os.path.join(root, "web", "e2e", "*.spec.ts"))):
        with open(p, encoding="utf-8") as fh:
            specs[os.path.basename(p)] = fh.read().replace("\r\n", "\n")
    return specs


def analyze(root, groups):
    """(errors, report_lines, members) を返す。members はグループ名 → 目印の付いた spec 名の一覧。"""
    errors, lines = [], []
    specs = scan_specs(root)
    lines.append(f"# 走査: web/e2e/*.spec.ts {len(specs)} 本")
    members = {g: [] for g in groups}
    for name, src in specs.items():
        for ln, line in enumerate(src.split("\n"), 1):
            if LOOSE.search(line) and not (MARK.match(line) or EXEMPT.match(line)):
                errors.append(f"[S] {name}:{ln}: @e2e-watch の形が違う(`// @e2e-watch: <グループ>` だけの行にする): {line.strip()}")
        for g in EXEMPT.findall(src):
            if g not in groups:
                errors.append(f"[U] {name}: 表に無いグループ名の exempt @e2e-watch-exempt: {g}")
        for g in sorted(set(MARK.findall(src))):
            if g not in groups:
                errors.append(f"[U] {name}: 表に無いグループ名の目印 @e2e-watch: {g}")
                continue
            members[g].append(name)
            if not MEASURES.search(src):
                errors.append(f"[M] {name}: @e2e-watch: {g} を持つが幅を測っていない(scrollWidth / pageOverflowsHorizontally が無い)")
    for g, conf in groups.items():
        files, errs = watched_files(root, conf)
        errors += errs
        n = len(members[g])
        lines.append(f"# グループ {g}({conf['desc']}): 目印 {n} 本(floor {conf['floor']}) ・監視ファイル {len(files) if files else 0} 本")
        for m in members[g]:
            lines.append(f"#   {m}")
        if n < conf["floor"]:
            errors.append(f"[F] {g}: 目印の付いた spec が {n} 本で floor {conf['floor']} に届かない(spec の削除 ・目印の消失？)")
        elif n > conf["floor"]:
            lines.append(f"# 情報: {g} の目印が floor より多い({n} > {conf['floor']})。並走の無い手番で floor を上げてよい")
        cand = [re.compile(c) for c in conf.get("candidate", [])]
        exempted = 0
        stale = [n for n, s in specs.items() if g in EXEMPT.findall(s) and not all(c.search(s) for c in cand)]
        if cand:
            for name, src in specs.items():
                if name in members[g] or not all(c.search(src) for c in cand):
                    continue
                if g in EXEMPT.findall(src):
                    exempted += 1
                    continue
                errors.append(f"[C] {name}: {g} の候補の形(表の幅を測る)なのに目印が無い。付けるか、@e2e-watch-exempt: {g} <理由> を書く")
            lines.append(f"# 候補の形の照合: 目印なしで除いた(exempt) {exempted} 本 ・候補の形を持たない exempt {len(stale)} 本{(' ＝ ' + ' '.join(stale)) if stale else ''}")
    return errors, lines, members


def normalize_input(root, arg):
    p = arg
    if os.path.isabs(p):
        p = os.path.relpath(p, root)
    p = os.path.normpath(p)
    if not p.startswith("web" + os.sep) and (p.startswith("src" + os.sep) or p.startswith("e2e" + os.sep)):
        p = os.path.join("web", p)
    return p


def lookup(root, groups, args):
    out = []
    targets = [normalize_input(root, a) for a in args]
    specs = scan_specs(root)
    members = {g: [n for n, s in specs.items() if g in set(MARK.findall(s))] for g in groups}
    hits = {}
    for g, conf in groups.items():
        files, errs = watched_files(root, conf)
        if errs:
            raise Fatal("; ".join(errs) + "(--check で確かめること)")
        touched = [t for t in targets if t in files]
        if touched:
            for m in members[g]:
                hits.setdefault(m, set()).add(f"{g} ← {', '.join(os.path.basename(t) for t in touched)}")
    out.append(f"# 入力: {' '.join(targets)}")
    if hits:
        out.append(f"# 該当 {len(hits)} 本(部品のグループから)")
        for n in sorted(hits):
            out.append(f"{n}\t{' / '.join(sorted(hits[n]))}")
        out.append(f'make e2e-only P="{" ".join(sorted(hits))}"')
    else:
        out.append("# 該当 0 本(監視する部品に触れていない)。画面から引くのは e2e-specs-for-route.sh")
    return out


def self_test():
    """合成のツリーで対照を取る。陽性＝通るべき ・陰性＝赤になるべき。"""
    groups = {
        "g": {
            "desc": "self-test",
            "roots": ["web/src/features/x/T.tsx"],
            "extra": ["web/src/constants/c.ts"],
            "floor": 1,
            "candidate": [r"""locator\(\s*["']table["']\s*\)""", r"\bscrollWidth\b"],
        }
    }
    base = {
        "web/src/features/x/T.tsx": 'import Row from "./Row";\nimport { u } from "@/lib/u";\nimport { C } from "@/constants/c";\n',
        "web/src/features/x/Row.tsx": 'import { B } from "@/components/ui/b";\nexport default function G() { const s = " from "; }\nimport Late from "./Late";\n',
        "web/src/features/x/Late.tsx": "",
        "web/src/features/x/Row.test.tsx": "",
        "web/src/components/ui/b.tsx": "",
        "web/src/lib/u.ts": "",
        "web/src/constants/c.ts": "",
        "web/src/features/y/Other.tsx": "",
        "web/e2e/a.spec.ts": '// @e2e-watch: g\nconst w = el.scrollWidth;\npage.locator("table");\n',
        "web/e2e/b.spec.ts": "page.goto('/x');\n",
    }

    def build(mut):
        d = tempfile.mkdtemp(prefix="e2e-watch-selftest-")
        files = dict(base)
        files.update(mut)
        for rel, body in files.items():
            if body is None:
                continue
            p = os.path.join(d, rel)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, "w", encoding="utf-8") as fh:
                fh.write(body)
        return d

    cases = []  # (名前, 陽性か, 確かめ)

    def check_case(name, positive, mut, expect_tag=None, floor=None):
        d = build(mut)
        gs = groups
        if floor is not None:
            gs = {"g": dict(groups["g"], floor=floor)}
        try:
            errs, _, _ = analyze(d, gs)
        finally:
            shutil.rmtree(d)
        ok = (not errs) if positive else any(e.startswith(expect_tag) for e in errs)
        cases.append((name, positive, ok, errs))

    def lookup_case(name, args, expect_specs):
        d = build({})
        try:
            out = lookup(d, groups, args)
        finally:
            shutil.rmtree(d)
        got = [l.split("\t")[0] for l in out if not l.startswith("#") and not l.startswith("make ")]
        cases.append((name, True, got == expect_specs, out))

    check_case("P1 健全なツリーは緑", True, {})
    check_case("P2 候補の形でも exempt なら緑", True, {"web/e2e/c.spec.ts": '// @e2e-watch-exempt: g 表ではない\nlocator("table"); x.scrollWidth;\n'})
    check_case("N1 目印を外すと [F]", False, {"web/e2e/a.spec.ts": 'const w = el.scrollWidth;\n'}, "[F]")
    check_case("N2 起点の部品が消えると [R]", False, {"web/src/features/x/T.tsx": None}, "[R]")
    check_case("N3 extra が消えると [R]", False, {"web/src/constants/c.ts": None}, "[R]")
    check_case("N4 表に無いグループ名は [U]", False, {"web/e2e/b.spec.ts": "// @e2e-watch: gg\n"}, "[U]")
    check_case("N5 幅を測らない目印は [M]", False, {"web/e2e/a.spec.ts": "// @e2e-watch: g\npage.goto('/x');\n"}, "[M]")
    check_case("N6 目印の無い候補の形は [C]", False, {"web/e2e/c.spec.ts": 'locator("table"); x.scrollWidth;\n'}, "[C]")
    check_case("N7 コロンの無い目印は [S]", False, {"web/e2e/d.spec.ts": "// @e2e-watch g\nx.scrollWidth;\n"}, "[S]")
    check_case("N8 後ろに語が続く目印は [S]", False, {"web/e2e/d.spec.ts": "// @e2e-watch: g 表の幅\nx.scrollWidth;\n"}, "[S]")
    check_case("N9 ブロックコメントの目印は [S]", False, {"web/e2e/d.spec.ts": "/* @e2e-watch: g */\nx.scrollWidth;\n"}, "[S]")
    check_case("N10 同じ spec の目印 2 行は 1 本(床 2 で [F])", False, {"web/e2e/a.spec.ts": '// @e2e-watch: g\n// @e2e-watch: g\nx.scrollWidth;\n'}, "[F]", floor=2)
    check_case("N11 表に無いグループの exempt は [U]", False, {"web/e2e/b.spec.ts": "// @e2e-watch-exempt: gg 理由\n"}, "[U]")
    check_case("P7 CRLF の目印も数える", True, {"web/e2e/a.spec.ts": '// @e2e-watch: g\r\nx.scrollWidth;\r\npage.locator("table");\r\n'})
    lookup_case("P3 推移的に届く部品(ui/b.tsx)で spec が出る", ["web/src/components/ui/b.tsx"], ["a.spec.ts"])
    lookup_case("P4 web/ からの相対(src/…)でも出る", ["src/features/x/Row.tsx"], ["a.spec.ts"])
    lookup_case("P5 extra の .ts で出る", ["web/src/constants/c.ts"], ["a.spec.ts"])
    lookup_case("P8 文字列の中の from の後ろの import も追う", ["web/src/features/x/Late.tsx"], ["a.spec.ts"])
    lookup_case("P6 届かない部品 ・.ts ・テストでは 0 本", ["web/src/features/y/Other.tsx", "web/src/lib/u.ts", "web/src/features/x/Row.test.tsx"], [])

    bad = 0
    for name, positive, ok, detail in cases:
        print(f"{'OK ' if ok else 'NG '} {'陽性' if positive else '陰性'} {name}")
        if not ok:
            bad += 1
            for d in detail:
                print(f"      {d}")
    npos = sum(1 for c in cases if c[1])
    print(f"\n結果: 陽性 {npos} ・陰性 {len(cases) - npos} ・不合格 {bad}")
    if bad:
        print("自己検査: 不合格")
        return 1
    # ★この語は scripts/check-artifact-integrity.sh が自己検査の通過の証拠として探す(変えないこと)。
    print("自己検査: 合格(陽性は緑・陰性は赤)")
    return 0


def main():
    root = sys.argv[1]
    args = sys.argv[2:]
    try:
        if args == ["--self-test"]:
            return self_test()
        if args == ["--check"]:
            errors, lines, _ = analyze(root, GROUPS)
            for l in lines:
                print(l)
            for e in errors:
                print(f"NG  {e}")
            print(f"\n結果: {'違反なし' if not errors else f'違反 {len(errors)} 件'}")
            return 1 if errors else 0
        if args == ["--list"]:
            for g, conf in GROUPS.items():
                files, errs = watched_files(root, conf)
                if errs:
                    raise Fatal("; ".join(errs))
                print(f"# {g}({conf['desc']}) 監視ファイル {len(files)} 本")
                for f in files:
                    print(f)
            return 0
        if any(a.startswith("--") for a in args):
            raise Fatal("--list / --check / --self-test は単独で使う(ファイルと組み合わせない)")
        for l in lookup(root, GROUPS, args):
            print(l)
        return 0
    except Fatal as e:
        print(f"e2e-specs-for-files: {e}", file=sys.stderr)
        return 2


sys.exit(main())
PY
