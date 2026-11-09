# M52-RESEARCH-02 調査レポート: TS の波の前の棚卸し

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M52-RESEARCH-02-ts-wave-inventory.md` v1.0.0 |
| 調査日 | 2026-11-07 |
| 調査者 | 製造担当 Claude Code（`/rsch M52-02` ＝ `research_plan`・自動モード。引数 `M52-02` は `M52-RESEARCH-02` へ展開して解決し、開発者の承認を得た） |
| ブランチ | `claude/trusting-keller-4ihxxc`（既存の claude/ ブランチ。作成していない） |
| 基準コミット | `611c253`（`611c25399bef64b47d29ee47d311e1d2966cfb1d`・2026-11-08 01:27:49 +0900・Merge PR #440） |
| 比較の相手 | `M52-RESEARCH-01` の基準 `90765f7`（2026-10-11）。**本クローンに無い**（§1.1）。⇒ 比較の値は `M52-RESEARCH-01` 報告 §2.3 ・§3.2 の表の値を写して使った |
| 性質 | read-only・事実列挙のみ（判断 ・提案 ・推奨を含めない） |
| 書き込み | 本レポートと `docs/progress/progress-log.md` の索引行だけ。道具 ・一時のスクリプト ・テストの出力はすべて作業ツリーの外（セッションの scratchpad）に置いた |

---

## 0. 要旨（5 行以内）

1. TS の prod で Complexity 60 超 または Lines 600 超は 13 本で、`M52-RESEARCH-01` と同じ顔ぶれ。大きく変わったのは `ComboEditor.tsx`（198 / 1,699 → 242 / 1,899）と `PunishTree.tsx`（50 / 636 → 97 / 862。Lines だけの該当から両方の該当になった）。どちらも主に `M43-10`〜`M43-15`（確定反撃）で伸びた。
2. 6 本の中で 50 行を超える関数 ・部品は 21 個。最大は `ComboEditor` の本体（1,423 行・自身の分岐 63）。自身の分岐の最大は `SetplaySuggestionSection` の本体（673 行・76）。部品の外の大きな関数として `ComboEditor.tsx` の `initialBasic`（136 行）、`PunishTree` の中の `renderStarter`（260 行）、`PhysicalInputProvider` の中の `handleSources`（173 行・35）がある。
3. Vitest は 6 本に対して 20 ファイル ・623 本（実行して全数緑）。ただし ComboEditor の 3 本は `ComboEditorBasicFields` ・`RecipeBuilder` ほかを `vi.mock` で差し替えている（1 ファイルあたり 21〜23 個の `vi.mock`）。`ComboEditorPage.character`（ComboEditor）・`ComboDetailPage.setupDelete`（Setplay）・`KeyboardBindingDialog.i18n`（PhysicalInputProvider）は対象そのものを差し替えている。
4. E2E は全 122 本。testid で数えると ComboEditor 6 ・BasicFields 16 ・Setplay 8 ・SetupEditorPage 4 本。`PhysicalInputProvider` ・`PunishTree` は testid を持たない（`/punish/search` へ遷移する spec は 14 本。キーボード操作の spec は 15 本。`getGamepads` を差し替える spec は 0 本）。
5. 生の色は 6 本とも 0。`theme-color-map.ts` の `overrides` で 6 本を名指す行は 2 行（`ComboEditor.tsx#hover` ・`PunishTree.tsx#dismissJustRegistered`）。設計書の識別子の参照は 6 本で 607 件（種類ごとの合計。重なりは §4.3）。行のカバレッジは数えていない。

---

## 1. 調べ方

### 1.1 基準と環境

| 項目 | 値 |
|---|---|
| 基準 commit | `611c25399bef64b47d29ee47d311e1d2966cfb1d`（作業ツリーは変更なし＝`git status --short` が空） |
| shallow | `git rev-parse --is-shallow-repository` → `true`。`.git/shallow` の境界は 19 個。最古は `32fd951`（2026-10-20 14:59 UTC）。`git rev-list --count HEAD` は 482 |
| `90765f7` | `git cat-file -t 90765f7` → `fatal: Not a valid object name`。**本クローンに無い**。履歴を深くする取り込み（`--deepen` 等）は `git-integrate-guard.sh` が許す 5 つの形に無く、GitHub の MCP は `mcp__*` が deny（`AGENTS.md` §10）。⇒ 打っていない |
| 6 本の最古の版 | `ComboEditor.tsx` ・`PunishTree.tsx` は shallow root `e48bb32`（2026-10-21 01:58 UTC・`M43-15`）、残り 4 本は shallow root `9fa3186`（2026-10-21 10:28 +0900・Merge PR #389）で初めて現れる（root のため、その手番の差分は見えない） |
| `scc` | 3.7.0（`go install github.com/boyter/scc/v3@v3.7.0`。`GOBIN` は scratchpad。ビルドに使った go は `go1.24.7 linux/amd64`。リポジトリの依存に足していない） |
| TypeScript（数える一時のスクリプトで読むだけ） | 5.9.3（`web/node_modules/typescript` に既に在るもの） |
| Node | v22.23.4 |
| Vitest | 4.1.12（`npx vitest --version` → `vitest/4.1.12 linux-x64 node-v22.23.4`） |

### 1.2 使ったコマンド（逐語）

```bash
S=<scratchpad>
# A-1（M52-RESEARCH-01 §1.2 と同じ）
$S/bin/scc --by-file -f csv . > $S/scc.csv
awk -F, '($1=="TypeScript"||$1=="TSX") && $2!~/\.test\.|\/e2e\// && ($8>60 || $4>600){print $8"\t"$4"\t"$5"\t"$2}' $S/scc.csv | sort -rn
# A-1 の閾値の近く（参考）
awk -F, '($1=="TypeScript"||$1=="TSX") && $2!~/\.test\.|\/e2e\// && $2~/web\/src/ && ($8>40 || $4>450){print $8"\t"$4"\t"$5"\t"$2}' $S/scc.csv | sort -rn | head -30

# A-2 ・C-1（一時のスクリプト。全文は §1.4）
cd web/src && node $S/fnlines.js /home/user/combomgr/web/node_modules/typescript 50 <6 本> > $S/fn.tsv
node $S/fnlines.js /home/user/combomgr/web/node_modules/typescript 0 <6 本> > $S/fnall.tsv

# A-3 ・D-1（shallow root の版は git show で取り出して scc を当てた）
git log --no-merges --format='%h|%ad|%s' --date=short --numstat -- <file>
git show e48bb32:web/src/features/combo/components/ComboEditor.tsx > $S/root/e48bb32/ComboEditor.tsx   # 等
git log --since=2026-10-08 --format=%h --no-merges -- <file> | wc -l

# B-1 ・C-2（import ・import() ・vi.mock のパスを解決して一致したもの。一時のスクリプト）
python3 -I $S/imports.py tests ; python3 -I $S/imports.py prod ; python3 -I $S/impnames.py
# B-1 ・B-2（該当の 20 ファイルだけを実行。出力は scratchpad）
cd web && npx vitest run --reporter=json --outputFile=$S/vt.json <20 ファイル>
# B-1 ・D-4（testid。静的な文字列と、テンプレート文字列の静的な前置部。4 文字以上。spec の本文に部分一致）
python3 -I $S/tid.py <6 本>
grep -lE "/punish/search" e2e/*.spec.ts ; grep -lE 'keyboard\.(press|down)' e2e/*.spec.ts ; grep -rl 'getGamepads' e2e

# C-3（check-code-doc-refs.sh の KIND_RE をそのまま 6 本へ当てた）
LC_ALL=C grep -oE -- "<KIND_RE[種類]>" <file> | wc -l
bash scripts/check-code-doc-refs.sh ; bash scripts/check-code-doc-refs.sh --dump | wc -l
# C-4（M52-RESEARCH-01 §4.3 と同じ正規表現。丸数字は範囲ではなく列挙で書いた＝§1.3）
grep -cE '^\s*// [0-9]+\. ' ; grep -cE '^\s*// -{5,}' ; grep -cE '^\s*// ={5,}'
grep -cE '^\s*(//|\{/\*|\*) *(\(?[0-9]+\)|①|②|…|⑳)' ; grep -E '^\s*(//|\{/\*|\*|/\*)' | grep -cE '(—|─|━|═){4,}'

# D-2（referenced-keys.test.ts の KEY_LITERAL ・DYNAMIC_KEY と同じ正規表現。一時のスクリプト）
node $S/keys.cjs <6 本>
# D-3（src/test/raw-color-scan.ts の RAW_COLOR_RE と同じ正規表現を node -e で当てた）
grep -nE 'ComboEditor|ComboEditorBasicFields|SetplaySuggestionSection|PhysicalInputProvider|SetupEditorPage|PunishTree' src/lib/theme-color-map.ts
```

### 1.3 `M52-RESEARCH-01` と違う数え方（A-4）

| 項目 | `M52-RESEARCH-01` | 本調査 | 違いの値 |
|---|---|---|---|
| A-1 | `scc` 3.7.0 ・CSV の `$2`（フルパス）・`$8`（Cx）・`$4`（Lines）・`$5`（Code） | 同じ | — |
| 比較の相手 | `79ef198` を復元して数え直した | `90765f7` がクローンに無いため、`M52-RESEARCH-01` §2.3 の表の値を写した | 写しであり、数え直していない |
| A-2（関数 ・部品の行数 ・複雑度） | 数えていない（Go だけ） | TypeScript のコンパイラ API で数えた（§1.4）。**`scc` のファイルの Complexity とは定義が違う**（`scc` はファイル全体のキーワードを数える。本調査は関数ごとに分岐の点を数える） | 比較の系列は無い |
| B-1 の Vitest の本数 | `it(` / `test(` の行数 | 行数（`^\s*(it\|test)(\.each\(…\))?\s*\(`）**と**、実行した本数（JSON の reporter の `assertionResults`）を併記した | `it.each` 等の展開で、実行の本数は行数より多いことがある（例＝`ComboEditor.test.tsx` 102 行 ／ 108 本） |
| B-1 の Vitest の数え方 | import ・`import()` ・`vi.mock()` で直接指すもの | 同じ。**加えて、対象そのものを `vi.mock` で差し替えているものを分けて書いた** | §3.1 |
| E2E の全数 | 100 本 | 122 本 | +22 |
| C-4 の丸数字 | `①〜⑳` | `[①-⑳]` の範囲は UTF-8 のバイト列として日本語の文字まで拾った（`ComboEditor.tsx` で 220 行）。⇒ 丸数字を 20 個列挙した形で数えた | 列挙の形で 0 |

### 1.4 一時のスクリプトの全文（A-2 ・C-1）

`fnlines.js`（scratchpad。リポジトリに置いていない）。引数＝TypeScript のパス ・行数の下限 ・ファイル。

- 関数様のノード＝`FunctionDeclaration` ・`ArrowFunction` ・`FunctionExpression` ・`MethodDeclaration`。
- 行数＝開始行（`getStart`）から終わりの行までの物理行数。
- 複雑度＝1 ＋ 分岐の点（`if` ・`?:` ・`&&` ・`||` ・`??` ・`case`（`default` を除く）・`for` ・`for-in` ・`for-of` ・`while` ・`do` ・`catch`）。「自身」は内側の関数の中を数えない。「内側込み」は数える。
- 名前＝宣言の名前。無ければ親（変数 ・プロパティ ・`useCallback` 等の呼び出しの引数 ・JSX の属性 ・JSX の子の式）から付けた。
- JSX の区画＝40 行以上の `JsxElement`（タグ名と `data-testid`）。深さは 40 行以上の区画の入れ子の数で、関数の境で 0 に戻る。

```js
// M52-RESEARCH-02 一時スクリプト（read-only。リポジトリに置かない）
// 使い方: node fnlines.js <typescript のパス> <minLines> <file>...
// 出力: 関数様のノードごとに  file \t kind \t name \t startLine \t lines \t cxOwn \t cxIncl \t depth
//       JSX の大きな区画（lines>=40）ごとに  file \t jsx \t <tag[ testid]> \t startLine \t lines \t - \t - \t jsxDepth
const [, , tsPath, minArg, ...files] = process.argv;
const ts = require(tsPath);
const fs = require('fs');
const MIN = Number(minArg);
const HOOK_WRAPPERS = new Set(['useCallback', 'useMemo', 'forwardRef', 'memo', 'React.memo', 'React.forwardRef']);

function isFn(n) {
  return ts.isFunctionDeclaration(n) || ts.isArrowFunction(n) || ts.isFunctionExpression(n) || ts.isMethodDeclaration(n);
}
// 分岐の数え方: if ・?: ・&& ・|| ・?? ・case（default を除く）・for ・for-in ・for-of ・while ・do ・catch
function branchPoint(n) {
  switch (n.kind) {
    case ts.SyntaxKind.IfStatement:
    case ts.SyntaxKind.ConditionalExpression:
    case ts.SyntaxKind.CaseClause:
    case ts.SyntaxKind.ForStatement:
    case ts.SyntaxKind.ForInStatement:
    case ts.SyntaxKind.ForOfStatement:
    case ts.SyntaxKind.WhileStatement:
    case ts.SyntaxKind.DoStatement:
    case ts.SyntaxKind.CatchClause:
      return 1;
    case ts.SyntaxKind.BinaryExpression: {
      const k = n.operatorToken.kind;
      return k === ts.SyntaxKind.AmpersandAmpersandToken || k === ts.SyntaxKind.BarBarToken || k === ts.SyntaxKind.QuestionQuestionToken ? 1 : 0;
    }
    default:
      return 0;
  }
}
function cx(fn, own) {
  let c = 1;
  const walk = (n) => {
    if (n !== fn && own && isFn(n)) return;
    c += branchPoint(n);
    ts.forEachChild(n, walk);
  };
  walk(fn);
  return c;
}
function calleeText(call, sf) {
  return call.expression.getText(sf);
}
function nameOf(fn, sf) {
  if (fn.name && ts.isIdentifier(fn.name)) return fn.name.text;
  if (fn.name) return fn.name.getText(sf);
  let p = fn.parent;
  if (ts.isVariableDeclaration(p)) return p.name.getText(sf);
  if (ts.isPropertyAssignment(p)) return p.name.getText(sf) + ':';
  if (ts.isCallExpression(p)) {
    const callee = calleeText(p, sf);
    const gp = p.parent;
    if (ts.isVariableDeclaration(gp)) return `${gp.name.getText(sf)} (${callee})`;
    if (ts.isJsxExpression(gp) || ts.isJsxExpression(gp?.parent)) return `(${callee} in JSX)`;
    return `(${callee} の引数)`;
  }
  if (ts.isJsxExpression(p)) {
    const attr = p.parent;
    if (ts.isJsxAttribute(attr)) return `(JSX ${attr.name.getText(sf)}=)`;
    return '(JSX 子の式)';
  }
  if (ts.isExportAssignment(p)) return '(export default)';
  return `(無名 ${ts.SyntaxKind[p.kind]})`;
}
function tagOf(el, sf) {
  const open = ts.isJsxElement(el) ? el.openingElement : el;
  let s = open.tagName.getText(sf);
  for (const a of open.attributes.properties) {
    if (ts.isJsxAttribute(a) && a.name.getText(sf) === 'data-testid' && a.initializer) {
      s += ` testid=${a.initializer.getText(sf)}`;
    }
  }
  return s;
}
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const line = (pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const visit = (n, depth, jsxDepth) => {
    let d = depth;
    let jd = jsxDepth;
    if (isFn(n)) {
      const s = line(n.getStart(sf));
      const e = line(n.getEnd());
      const L = e - s + 1;
      if (L > MIN) console.log([f, 'fn', nameOf(n, sf), s, L, cx(n, true), cx(n, false), depth].join('\t'));
      d = depth + 1;
      jd = 0;
    } else if (ts.isJsxElement(n)) {
      const s = line(n.getStart(sf));
      const L = line(n.getEnd()) - s + 1;
      if (L >= 40) {
        console.log([f, 'jsx', tagOf(n, sf), s, L, '-', '-', jsxDepth].join('\t'));
        jd = jsxDepth + 1;
      }
    }
    ts.forEachChild(n, (c) => visit(c, d, jd));
  };
  visit(sf, 0, 0);
}
```

- `HOOK_WRAPPERS` は宣言だけで使っていない（名前は `nameOf` の呼び出しの callee から付く）。
- フックの呼び出しの数（§4.1）は、同じ TypeScript で `CallExpression` の callee が識別子のものを数えた（`node -e` の 1 行。`useState` 等の 9 個を名前で数え、それ以外の `use[A-Z]…` を独自フックとして数えた）。
- `imports.py` ・`impnames.py` ・`tid.py` ・`keys.cjs` は、上の §1.2 の数え方を書いた短いスクリプトである（パスの解決＝`@/` → `web/src/`、相対パス、拡張子 `''` ・`.tsx` ・`.ts` ・`/index.*` の順に在るものに一致）。`keys.cjs` は `referenced-keys.test.ts` の 2 つの正規表現を写したもの。

---

## 2. A 今の数（RESEARCH-01 との差つき）

### 2.1 A-1 TS の prod のファイル（Complexity 60 超 または Lines 600 超）＝ 13 本

| ファイル（`web/src/` 以下） | RESEARCH-01（`90765f7`）Cx / Lines / Code | **HEAD Cx / Lines / Code** | 差 | 該当した条件 |
|---|---|---|---|---|
| `features/combo/components/ComboEditor.tsx` | 198 / 1,699 / 1,161 | **242 / 1,899 / 1,286** | +44 / +200 / +125 | 両方 |
| `features/setplay/components/SetplaySuggestionSection.tsx` | 156 / 1,019 / 912 | 156 / 1,019 / 912 | 0 | 両方 |
| `features/physical-input/PhysicalInputProvider.tsx` | 126 / 1,028 / 594 | 126 / 1,028 / 594 | 0 | 両方 |
| `features/combo/customStates.ts` | 104 / 468 / 306 | 108 / 522 / 339 | +4 / +54 / +33 | Cx |
| `pages/SetupEditorPage.tsx` | 98 / 650 / 461 | 98 / 650 / 461 | 0 | 両方 |
| `features/moves/MoveEditGrid.tsx` | 99 / 456 / 412 | 98 / 491 / 438 | −1 / +35 / +26 | Cx |
| `features/punish/components/PunishTree.tsx` | 50 / 636 / 594 | **97 / 862 / 768** | +47 / +226 / +174 | **両方**（RESEARCH-01 は Lines だけ） |
| `features/combo/utils.ts` | 98 / 414 / 261 | 97 / 411 / 252 | −1 / −3 / −9 | Cx |
| `features/combo/components/ComboEditorBasicFields.tsx` | 100 / 1,623 / 1,093 | 97 / 1,650 / 1,115 | −3 / +27 / +22 | 両方 |
| `features/gamepad/normalize.ts` | 79 / 261 / 172 | 79 / 261 / 172 | 0 | Cx |
| `features/gamepad/useGamepadPolling.ts` | 75 / 310 / 189 | 75 / 310 / 189 | 0 | Cx |
| `features/combo/hooks/useComboListFilters.ts` | 66 / 276 / 194 | 66 / 276 / 194 | 0 | Cx |
| `features/combo/components/ComboListFilters.tsx` | 64 / 616 / 462 | 64 / 618 / 463 | 0 / +2 / +1 | 両方 |

- 増えた ・消えたファイルは 0（新顔なし）。
- 閾値の近く（参考）: `pages/ComboImportPage.tsx` Cx 60（「60 超」に当たらない）／ Lines 576。`RecipeBuilder.tsx` 58 / 581。
- `M52-overview` §5 #6 の 5 本 ＋ `PunishTree.tsx` の 6 本は、すべて今も 13 本の中にいる。

### 2.2 A-2 6 本の中の関数 ・フック ・部品（50 行超の全数。行数の順はファイルの中の順）

「自身」＝内側の関数を除いた分岐の数 ＋ 1。「込み」＝内側を含む。深さ＝関数の入れ子（0＝ファイルの最上位）。

| ファイル | 名前 | 開始行 | 行数 | 複雑度 自身 / 込み | 深さ |
|---|---|---:|---:|---|---:|
| `ComboEditor.tsx` | `ComboEditor`（部品の本体） | 157 | 1,423 | 63 / 173 | 0 |
| | `onSave` | 643 | 73 | 12 / 12 | 1 |
| | `handleSaveSuccess` | 779 | 52 | 17 / 17 | 1 |
| | `runCreate` | 874 | 69 | 2 / 17 | 1 |
| | `runCreate` の中の `onSuccess:` | 878 | 59 | 16 / 16 | 2 |
| | `initialBasic`（部品の外） | 1,589 | 136 | 23 / 23 | 0 |
| `ComboEditorBasicFields.tsx` | `ComboEditorBasicFields`（部品の本体） | 271 | 1,265 | 20 / 78 | 0 |
| | `supportedStateDefs.map` の中の関数（JSX の中。キャラ固有状態の欄） | 1,066 | 200 | 16 / 20 | 1 |
| | `OKI_ATTACK_TYPES.map` の中の関数（JSX の中。起き攻めの欄） | 1,326 | 51 | 1 / 2 | 1 |
| | `Field`（ファイルの中の小さな部品・export なし） | 1,596 | 55 | 4 / 4 | 0 |
| `SetplaySuggestionSection.tsx` | `SetplaySuggestionSection`（部品の本体） | 63 | 673 | 76 / 96 | 0 |
| | `SuggestionRow`（ファイルの中の部品・export なし） | 774 | 246 | 21 / 31 | 0 |
| `PhysicalInputProvider.tsx` | `PhysicalInputProvider`（部品の本体） | 341 | 688 | 4 / 80 | 0 |
| | `handleSources`（`useCallback`） | 569 | 173 | 35 / 37 | 1 |
| `SetupEditorPage.tsx` | `SetupEditorPage`（部品の本体） | 39 | 598 | 45 / 84 | 0 |
| `PunishTree.tsx` | `PunishTree`（部品の本体） | 129 | 734 | 4 / 67 | 0 |
| | `useEffect` の関数（戻り先へのフォーカス） | 185 | 62 | 15 / 15 | 1 |
| | `renderStarter` | 388 | 260 | 12 / 25 | 1 |
| | `renderStarter` の中の `renderCombo` | 409 | 93 | 12 / 13 | 2 |
| | `tree.nodes.map` の中の関数（JSX の中。成立ツリー） | 678 | 80 | 5 / 6 | 1 |
| | `tree.manualReviewNodes.map` の中の関数（JSX の中。手動確認レーン） | 769 | 88 | 2 / 7 | 1 |

- 計 21 個。`SetupEditorPage.tsx` は本体だけ（中の関数はすべて 50 行以下。§4.1）。
- `PhysicalInputProvider` ・`PunishTree` の本体は「自身」が 4 で「込み」が 80 ・67＝分岐の多くが内側の関数（`useCallback` ・`render*` ・`map` の関数）にある。

### 2.3 A-3 6 本を `90765f7` の後に変えたコミット

**(a) 本クローンで見える範囲**（shallow root `e48bb32` ・`9fa3186` の後。`--no-merges`。変えた行数は `--numstat`）

| ファイル | コミット | 日付 | +/− | サブ |
|---|---|---|---|---|
| `ComboEditor.tsx` | `e6270b6` | 10-31 | +4/−4 | `M51-02a` |
| | `e4ed72e` | 10-31 | +74/−71 | `M51-02a`（wip） |
| | `452b5e2` | 11-02 | +5/−5 | `M51-02b` |
| | `7c337a9` | 11-03 | +1/−1 | `M51-02c` |
| | `b5e4010` | 11-05 | +13/−13 | `M50-02` |
| | `d45244b` | 11-05 | +1/−1 | `M50-02` |
| `ComboEditorBasicFields.tsx` | `e6270b6` | 10-31 | +45/−37 | `M51-02a` |
| | `e4ed72e` | 10-31 | +104/−92 | `M51-02a`（wip） |
| | `a53168d` | 11-01 | +5/−3 | `M51-02a` |
| | `7c337a9` | 11-03 | +1/−1 | `M51-02c` |
| | `b5e4010` | 11-05 | +15/−15 | `M50-02` |
| | `df904ef` | 11-05 | +1/−1 | `M50-02`（レビュー取り込み） |
| `SetplaySuggestionSection.tsx` | `6ad66d5` | 11-06 | +73/−73 | `M50-03` |
| `PhysicalInputProvider.tsx` | （0 件） | — | — | — |
| `SetupEditorPage.tsx` | `6ad66d5` | 11-06 | +11/−11 | `M50-03` |
| `PunishTree.tsx` | `452b5e2` | 11-02 | +70/−59 | `M51-02b` |
| | `40d2076` | 11-02 | +3/−2 | `M51-02b`（レビュー取り込み） |
| | `6ad66d5` | 11-06 | +49/−49 | `M50-03` |

- shallow root の手番（`e48bb32`＝`M43-15` ・`9fa3186`＝Merge PR #389）は「ファイル全体の追加」として見え、その手番の差分は見えない。

**(b) 見えない範囲（`90765f7` → shallow root）**

- root の版を `git show` で取り出して `scc` を当てた値: `ComboEditor.tsx` 242 / 1,896 / 1,287（`e48bb32`）・`PunishTree.tsx` 99 / 850 / 757（`e48bb32`）・`ComboEditorBasicFields.tsx` 100 / 1,628 / 1,095（`9fa3186`）・残り 3 本は HEAD と同じ値（`9fa3186`）。⇒ `90765f7` から root までに、`ComboEditor.tsx` は Lines +197、`PunishTree.tsx` は +214、`ComboEditorBasicFields.tsx` は +5 変わった。残り 3 本は Lines ・Cx とも変わっていない（変えて戻したかは確認不能）。
- この範囲のコミットは確認不能。**参考**として、完了報告（`docs/progress/`）の `git diff --stat` の行に 6 本が載るもの（報告の日付が 10-11〜10-21）:

| 完了報告（日付） | `ComboEditor.tsx` | `ComboEditorBasicFields.tsx` | `PunishTree.tsx` |
|---|---:|---:|---:|
| `M43-09`（10-14） | — | — | 8 |
| `M43-10`（10-16） | 47 | — | 53 |
| `M43-12`（10-18） | 5 | 12 | 23 |
| `M43-13`（10-18） | 134 | 3 | 11 |
| `M43-14`（10-18） | 13 | — | 122 |
| `M43-15`（10-21） | 3 | — | 106 |

- 数は各報告の diff stat の変更行数（+ と − の和）。報告の diff の起点は各サブのブランチの起点であり、`90765f7` との関係は確かめていない。`M43-11`（10-18）・`M45-05`（10-11）は本文でファイル名に触れるが diff stat の行は無い。

### 2.4 A-4 数え方

§1.2 ・§1.3 ・§1.4 のとおり。

---

## 3. B 振る舞いを固定するテスト

### 3.1 B-1 Vitest と E2E

探した範囲＝`web/src` 以下の `*.test.ts` ・`*.test.tsx` 全部（import ・`import()` ・`vi.mock()` のパスを解決して一致したもの）／ `web/e2e/*.spec.ts` 全 122 本 ＋ `web/e2e` の spec でない `*.ts`（helper）。

Vitest（括弧内＝`it(` / `test(` の行数 ／ 実行した本数。2026-11-07 に 20 ファイルを実行＝623 本すべて緑・失敗 0 ・skip 0）:

| ファイル | 対象を描画するテスト | 対象を `vi.mock` で差し替えているテスト（数えたが対象の行は通らない） | RESEARCH-01 との差 |
|---|---|---|---|
| `ComboEditor.tsx` | 3（`ComboEditor.test.tsx` 102 / 108 ・`.conflict` 29 / 29 ・`.preSaveDuplicate` 22 / 22） | 1（`pages/ComboEditorPage.character` 4 / 4） | `ComboEditor.test.tsx` 78 → 102 行 |
| `ComboEditorBasicFields.tsx` | 1（`ComboEditorBasicFields.test.tsx` 153 / 161） | 3（`ComboEditor.test` ・`.conflict` ・`.preSaveDuplicate` がスタブへ差し替え） | 139 → 153 行。RESEARCH-01 は 4 ファイルと数えていた（差し替えを区別していない） |
| `SetplaySuggestionSection.tsx` | 1（`SetplaySuggestionSection.test.tsx` 70 / 70） | 1（`pages/ComboDetailPage.setupDelete` 3 / 3） | 0 |
| `PhysicalInputProvider.tsx` | 5（`gamepadRecipeInput` 19 / 19 ・`gamepadShortcut` 22 / 22 ・`keyboardRecipeInput` 22 / 22 ・`commandMode` 25 / 25 ・`modalSuppression` 22 / 24） | 1（`keyboard/components/KeyboardBindingDialog.i18n` 6 / 6。新顔） | `commandMode` 23 → 25 行 ・`KeyboardBindingDialog.i18n` が増えた |
| `SetupEditorPage.tsx` | 4（`SetupEditorPage.test` 15 / 15 ・`.conflict` 17 / 17 ・`.copy` 9 / 9 ・`.preSaveDuplicate` 18 / 18） | 0 | 0 |
| `PunishTree.tsx` | 3（`PunishTree.test.tsx` 29 / 30 ・`PunishTree.returnTarget.test.tsx` 13 / 14 ・`PunishMovePresetAlias.test.tsx` 5 / 5） | 0 | `PunishTree.test` 17 → 29 行 ・`returnTarget`（`M43-14` ・`M43-15`）が増えた |

テストの側で差し替えているもの（対象を描画するテストのうち、分割の境に関わるもの）:

- `ComboEditor` の 3 本は、`ComboEditorBasicFields` ・`RecipeBuilder` ・`ValidationDisplay` ・`SetupRegistrationSection` ・`DuplicateWarning` ・`DuplicateRealtimeWarning` ・`PromoteToFinalButton` ・`PutConfirmDialog` ・`KnockdownAdvantageChangeModal` ・`ComboEditorCharacterField` ・`CharacterChangeConfirmDialog` ・`SetupRecipeEditor` ・api ・`useCharacters` ・`useCheckDuplicate` ・`useSetupLinks` ・`useCharacterSetups` ・`react-router-dom` 等を `vi.mock` している（`ComboEditor.test.tsx` 21 個 ・`.conflict` 22 個 ・`.preSaveDuplicate` 23 個の `vi.mock` 文）。`ComboEditorBasicFields` のスタブは `basic-fields` 等の testid を持つ観測用の部品である。
- `SetupEditorPage` の 4 本は `SetupBasicInfoForm` ・`SetupRecipeEditor` ・`useSetup` ・`useCreateSetup` ・`useUpdateSetup` ・api を差し替えている。`SetupEditorPage.test` ・`.copy` は `react-i18next` も差し替えている（`t` はキーを返す）。
- `SetplaySuggestionSection.test.tsx` は `useSetplaySuggestions` ・api ・`useCharacters` ・`setupApi` ・`react-i18next` を差し替えている。
- `PhysicalInputProvider` の 5 本は `useGamepadPolling` ・`useGamepadProfiles` を差し替え、本物の `RecipeBuilder` ・`SetupRecipeEditor`（`modalSuppression` は `RecipeBuilder` ・`popover`）を `PhysicalInputProvider` の中で描画する。`navigator.getGamepads` を差し替えるテストは 0。
- `ComboEditorBasicFields.test.tsx` ・`PunishTree.test.tsx` ・`PunishTree.returnTarget.test.tsx` ・`PunishMovePresetAlias.test.tsx` は `vi.mock` を持たない。

E2E（testid＝そのファイルが持つ `data-testid` の文字列を spec の本文に含む spec）:

| ファイル | testid で数えた spec | RESEARCH-01（全 100 本） | 経路 ・操作で数えた spec（参考。行を通るかは確かめていない） |
|---|---|---|---|
| `ComboEditor.tsx` | 6（`m24-04` ・`m24-12` ・`m24-13` ・`m27-02a` ・`m48-02` ・`m50-02-combo-dark`） | 5 | helper `e2e/editor-input.ts` が `combo-editor-panel-` ・`combo-editor-tab-` を持ち、それを import する spec は 47 本（helper のどの関数を呼ぶかは確かめていない） |
| `ComboEditorBasicFields.tsx` | 16（RESEARCH-01 の 14 ＋ `m50-02-combo-dark` ・`m50-03-punish-setplay-setup-dark`） | 14 | helper `editor-input.ts` が `combo-editor-damage` ・`combo-editor-knockdown-advantage` を持つ（同上 47 本） |
| `SetplaySuggestionSection.tsx` | 8（RESEARCH-01 の 7 ＋ `m50-03`） | 7 | — |
| `PhysicalInputProvider.tsx` | 0（testid を持たない） | 0 | `App.tsx` で全体を包む。`keyboard.press` / `.down` を使う spec 15 本（`m21-05` ・`m21-06` ・`m21-07` ・`m24-02` ・`m24-03` ・`m24-12` ・`m24-13` ・`m27-02a` ・`m31-02-tag-field-drag` ・`m31-03` ・`m38-01` ・`m43-11` ・`m48-02` ・`m51-02a` ・`m51-02c`。RESEARCH-01 は 12 本）。`getGamepads` を差し替える spec ・helper は 0 |
| `SetupEditorPage.tsx` | 4（RESEARCH-01 の 3 ＋ `m50-03`） | 3 | — |
| `PunishTree.tsx` | 0（testid を持たない） | 0 | `/punish/search` を含む spec 14 本（`m18-02` ・`m18-03c` ・`m31-02-character-picker-drag` ・`m43-05` ・`m43-10` ・`m43-12` ・`m43-13` ・`m43-14` ・`m43-15` ・`m44-05` ・`m48-08` ・`m50-03` ・`m50-06` ・`m51-02b`。RESEARCH-01 は 6 本） |

### 3.2 B-2 今のテストが見ているもの ・見ていないもの（`describe` ・テストの名前から読み取れる範囲）

| ファイル | 見ているもの（`describe` の例） | 名前から見ていると読み取れないもの |
|---|---|---|
| `ComboEditor.tsx` | 保存の流れ（PATCH の `version` ＝`M22-03` ・保存後の遷移先 `M24-01` ・暗黙引き継ぎのトースト）／ 版の不一致 ・404 の競合（`.conflict` 11 群）／ 保存前の重複（`.preSaveDuplicate` 3 群）／ 離脱ガード（`M24-04 CO-003`）／ タブの移動 ・エラーの在り処（`M48-02` ・`M24-04 SM-148`）／ レシピ 0 本の拒否（`M24-13`）／ 確定反撃サーチからの登録（`M18-03c` ・`M43-12` ・`M43-13`）／ キャラの切替（`M10-01` ・`M10-02`）／ キャラ固有状態 ・メディアの往復（`M11-01` ・`M17-01`）／ 言語（`M51-02a` 3 本）／ zod の結果の受け渡し（`M53-08`） | 基本情報の欄 ・レシピの入力の本物との結線（`ComboEditorBasicFields` ・`RecipeBuilder` はスタブ）。ゲームパッド ・キーボードの入力（物理入力の経路はスタブの側）。確定反撃サーチへ戻ったときのフォーカス（`PunishTree` 側のテストが見る） |
| `ComboEditorBasicFields.tsx` | 入力の検証 ・クランプ（`M16-02` ・`M16-06` ・`clampNumericString` ・`blockNonNumericKeys` ・`M24-12` のスピナー撤廃）／ 必須 ・既定（`M38-01` 4 群 ・`M24-12` 中立の既定）／ キャラ固有状態（`custom_states` ・`M24-12` flag のボタン群）／ 起き攻め（`M16-03` 16 本）／ 始動位置の 3 方式（`M37-01` ・`M37-05`）／ キーボードの順送り（`M24-12` 9 本 ・`M48-02` 追補②）／ 節の絞り込み（`M44-03`）／ 折りたたみ ・仮登録トグル ／ 言語（`M51-02a` 3 群。`i18n.changeLanguage("en")` で切り替える） | 保存の流れ（親の `ComboEditor` が持つ）。`ComboEditor` の中に置いたときの結線 |
| `SetplaySuggestionSection.tsx` | 提案の生成 ・条件の反映（`applied` ・モード ・n の範囲 ・種別 ・ダメージ 0）／ 採用 ・不採用（「確認できた条件」`M19-03` 31 本）／ 中断と警告（`M47-03`）／ 絞り込み（`M47-05`）／ さらに表示 ・打ち切り（§4.3.4） | 言語の切り替え（`react-i18next` はテストの中のスタブ。`M51` の名前の `describe` は無い）。キーボード操作の名前の付いたテストは無い |
| `PhysicalInputProvider.tsx` | ゲームパッドの入力（FR105 ・前置き ・修飾 ・保存 ・削除 ・受け手 1 面）／ キーボードの入力（未登録 ・フォーカスの抑止 ・キーリピート ・操作キー）／ コマンドモード（`commandMode` 10 群）／ モーダル中の抑止（`modalSuppression` 8 群） | 本物の `useGamepadPolling`（差し替え）＝`navigator.getGamepads` の読み取り ・`gamepaddisconnected`。言語（`KeyboardBindingDialog.i18n` は Provider をスタブにしている） |
| `SetupEditorPage.tsx` | 保存の流れ（新規 ・編集の `useCreateSetup` ・`useUpdateSetup` の呼び出し ・`version`）／ 入力の検証の表示（VAL-S02 ・C-04 の位置）／ 成立条件の 2×2 ／ 版の不一致（`.conflict` 8 群）／ 保存前の重複 ・復元（`.preSaveDuplicate` 18 本）／ コピー（`.copy` 9 本）／ 離脱ガード（`M24-04 CO-003` 4 本） | レシピの入力 ・基本情報の欄（`SetupRecipeEditor` ・`SetupBasicInfoForm` はスタブ）。言語（`react-i18next` がスタブの 2 本がある。`M51` の名前の `describe` は無い） |
| `PunishTree.tsx` | 描画（3 階層 ・レーンのバッジ ・手動確認の理由 ・変換済みの畳み ・帰属ラベル）／ ボタンの出し分け（採用 ・変換 ・隠す ・`M43-09` ・`M43-10`）／ 新規登録へ渡す値（`M43-12` ・`M43-13`）／ 戻り先のフォーカス ・札（`returnTarget` 14 本＝`M43-14` ・`M43-15`）／ 英語表示（`M51-02b` 2 本）／ プリセットの表記（`M48-08`） | キーボード操作の名前の付いたテストは無い（`onActivateKey` は在る＝§4.1）。E2E は testid を持たないため、文言 ・role で探していると読める（spec の中身は読んでいない） |

### 3.3 B-3 行のカバレッジ（数えていない）

数えるのに要るもの（事実）:

| 項目 | 事実 |
|---|---|
| 道具 | `@vitest/coverage-v8`（または `@vitest/coverage-istanbul`）。入っていない（`web/node_modules/.pnpm/` に `@vitest+coverage*` が 0 件 ・`web/node_modules/@vitest/` は無い）。`web/package.json` の devDependencies にも無い |
| 版の組み合わせ | `pnpm-lock.yaml` の `vitest@4.1.12` の `peerDependencies` は `'@vitest/coverage-v8': 4.1.12` ・`'@vitest/coverage-istanbul': 4.1.12`（`optional: true`）。⇒ 今の vitest と組むのは同じ版の 4.1.12 |
| 設定の場所 | `web/vite.config.ts` の `test:`（100〜112 行。`environment: "jsdom"` ・`globals` ・`clearMocks` ・`setupFiles` 2 本 ・`include` ・`exclude`）。`vitest.config.*` は無い。coverage の設定は今は無い |
| 出力の置き場 | ルートの `.gitignore` 61 行に `web/coverage/` が既に在る（Go の `coverage.out` ・`coverage.html` も 31 ・32 行） |
| 足すときに変わるもの | `web/package.json`（devDependencies）と `web/pnpm-lock.yaml`。CI（`pr-checks.yml` 434 行 ・`nightly-crossbuild.yml` 348 行）は `pnpm install --frozen-lockfile` のため、lockfile を一緒に更新しないと CI の install が落ちる。`AGENTS.md` §6 で、追加は開発者への提案が先 |
| CI のテストの実行 | `pr-checks.yml` 448〜452 行が `pnpm test --run 2>&1 \| tee vitest.log`。`--coverage` は付いていない（付けないかぎり CI の実行は変わらない） |
| 依存の検査 | `scripts/` にライセンスの検査は `check-migration-license.sh`（マイグレ用）だけで、npm の依存のライセンスを見る検査は無い（`ls scripts \| grep -i 'licen\|dep'`） |

### 3.4 B-4 6 本が使う共有の状態

| ファイル | 共有の状態 |
|---|---|
| `ComboEditor.tsx` | `useUnsavedChangesGuard(isUnsaved)`（402 行。`features/navigation-guard/NavigationGuardProvider.tsx` の context ＝ `document` の click（捕捉）・`window` の `popstate` ・`beforeunload` を購読）／ `useLocation` の `location.state`（160 行。確定反撃サーチから渡る値）／ `ModalPresenceMarker`（`lib/modal-presence.ts`＝`useSyncExternalStore` の外部ストア）／ `requestAnimationFrame` ・`document.getElementById` ・`window.scrollTo`（350〜353 行。タブの移動のフォーカス）／ `window.location.reload()`（1,026 行）／ TanStack Query（`useCreateCombo` ・`useUpdateComboWithKeyChange` ・`useUpdateComboMetadata` ・`useRestoreCombo` ・`useAddPunish` ・`useInvalidatePunish` ・`useCreateSetupLink` 等の hooks 経由）／ `sonner` の `toast` |
| `ComboEditorBasicFields.tsx` | TanStack Query（`useMyComboStatusTags`）。context ・window の購読は 0。`useFieldSequence`（`features/combo/useFieldSequence`。順送り）を 9 か所で使う |
| `SetplaySuggestionSection.tsx` | `useQueryClient()`（70 行）と `invalidateQueries({ queryKey: queryKeys.setplaySuggestions.all() })`（679 行。`lib/query-keys.invalidation.test.ts` 171 行がこの呼び出しを名指して見ている）／ `useMutation`（2）／ `useSetplaySuggestions` ・`useCharacters` ・`useMovesByCharacter` |
| `PhysicalInputProvider.tsx` | `createContext`（`PhysicalInputContext`・320 行）を提供する側。外の購読は `useAnyModalOpen`（`lib/modal-presence`＝`useSyncExternalStore`）／ `isAnyModalOpen`。`window.setTimeout` ・`clearTimeout`（前置きのタイマー）。内側で使う hooks のうち `useKeyboardInput` は `window` の `keydown` ・`keyup`（捕捉）・`blur` と `document` の `visibilitychange` を、`useGamepadPolling` は `window` の `gamepaddisconnected` を購読する。`useRef` 19 ・`useCallback` 14 ・`useEffect` 7 |
| `SetupEditorPage.tsx` | `useUnsavedChangesGuard(isUnsaved)`（157 行）／ `useParams` ・`useSearchParams`（`copyFrom`）・`useNavigate` ／ `window.location.reload()`（216 行）／ TanStack Query（`useSetup` ・`useCreateSetup` ・`useUpdateSetup` ・`useRestoreSetup` ・`useCombo`）／ `toast` |
| `PunishTree.tsx` | `useNavigate`（新規登録へ `state` を渡す）／ `useEffect` の中の `focus()` ・`scrollIntoView`（202 ・214 ・224 ・243 行）／ TanStack Query の mutation（`useMaterialize` ・`useAddPunish` ・`useRemovePunish` ・`useSetStarterVerdict` ・`useDeleteStarterVerdict` ・`useAddPruning`）／ `toast` |

- 6 本の間の import は `ComboEditor.tsx` → `ComboEditorBasicFields.tsx` の 1 本だけ（値の `ComboEditorBasicFields` と型の `BasicFieldsValue` ・`BasicFieldsSection`）。
- `PhysicalInputProvider` の context は、`ComboEditor` → `RecipeBuilder` → `VirtualController` → `usePhysicalRecipeInput` と、`SetupEditorPage` → `SetupRecipeEditor` → `VirtualController` → 同じの経路で読まれる（import をたどった事実。描画時の順は確かめていない）。
- ブラウザストレージ（`localStorage` ・`sessionStorage`）の呼び出しは 6 本とも 0（`ComboEditor.tsx` 756 行の `sessionStorage` はコメントの中）。

---

## 4. C 分ける単位の材料

### 4.1 C-1 名前のある塊

フックの呼び出しの数（TypeScript の AST で数えた。独自フック＝`use[A-Z]…` の識別子の呼び出しで `useTranslation` を含む）:

| ファイル | `useState` | `useEffect` | `useRef` | `useMemo` | `useCallback` | その他 | 独自フック（種類） |
|---|---:|---:|---:|---:|---:|---|---:|
| `ComboEditor.tsx` | 17 | 4 | 3 | 10 | 0 | — | 20（20） |
| `ComboEditorBasicFields.tsx` | 4 | 0 | 0 | 1 | 0 | — | 3（3） |
| `SetplaySuggestionSection.tsx` | 24 | 0 | 0 | 4 | 0 | — | 7（6） |
| `PhysicalInputProvider.tsx` | 6 | 7 | 19 | 3 | 14 | `useContext` 1 ・`useId` 1 | 6（6） |
| `SetupEditorPage.tsx` | 13 | 3 | 1 | 0 | 0 | — | 13（12） |
| `PunishTree.tsx` | 9 | 2 | 1 | 0 | 0 | — | 9（8） |

ファイルの最上位の名前と、部品の中の 20 行以上の関数（§2.2 の 50 行超を含む。行数）:

- `ComboEditor.tsx`（1,899 行）: 最上位＝`ComboEditor` 1,423 ・`initialBasic` 136 ・`fieldLabel` 19 ・`formDirtyKey` 16 ・`isFormDirty` 12 ・`dropAnchoredStarterIssue` 10 ・`lastItemInPanel` 8 ・`parsePunishHitType` 7 ・`firstItemInPanel` 7 ・`parseOptInt` 6 ・`parseOptFloat` 6 ・`nullIfEmpty` 5 ・`dropAnchoredStarterWarning` 4。部品の中＝`onSave` 73 ・`runCreate` 69 ・`handleSaveSuccess` 52 ・`buildPatchPayload` 41 ・`buildCreatePayload` 39 ・`renderFieldsPanel` 33 ・`visibleTabs.map` の関数 32 ・`handleTrashRestore` 31 ・`checkInput`（`useMemo`）30 ・`handleError` 28 ・`proceedSave` 24。JSX の区画＝返り値の `div`（1,215 行目から 363 行）の中に 44〜58 行の区画 5 つ（うち `combo-editor-save-row` 48 行）。
- `ComboEditorBasicFields.tsx`（1,650 行）: 最上位＝`ComboEditorBasicFields` 1,265 ・`Field` 55 ・`mycomboStatusButtonOptions` 9 ・`withUnspecifiedFirst` 6 ほか定数。部品の中＝`supportedStateDefs.map` の関数 200 ・`OKI_ATTACK_TYPES.map` の関数 51 ・`setIntField` 24 ・`setPositionBand` 22 ・`toggleOki` 21。JSX の区画＝返り値の `div`（607 行目から 927 行）の中の `CollapsibleFieldset` 5 つ＝`combo-editor-basic-section` 439 ・`-custom-states-section` 211 ・`-oki-section` 106 ・`-memo-section` 58 ・`-links-section` 42 行。
- `SetplaySuggestionSection.tsx`（1,019 行）: 最上位＝`SetplaySuggestionSection` 673 ・`SuggestionRow` 246 ・`parseIntInRange` 6 ・`suggestionKey` 5 ・`selectAllOnFocus` 3。部品の中＝`visibleItems.map` の関数 27 ・`confirmAdopt`（`SuggestionRow` の中）22 ・`buildParams` 20。JSX の区画＝`setplay-section` 484 行の中に `setplay-filler-panel` 65 ・条件の区画 122（中に `setplay-gap-range` 43 ・`setplay-n-range` 55）。`SuggestionRow` の `setplay-row` 136 行。
- `PhysicalInputProvider.tsx`（1,028 行）: 最上位＝`PhysicalInputProvider` 688 ・`heldChanged` 8 ・`isMotionCandidate` 5 ・`usePhysicalInputContext` 3 ・`usePhysicalInputSurfaceId` 3 ・`FALLBACK` の 1 行の関数 11 個（297〜315 行）。1〜340 行は型 ・定数 ・context の宣言。部品の中＝`handleSources` 173 ・`setCommandModeActive`（`useCallback`）45 ・`value`（`useMemo`）33 ・`useEffect` の関数 26（833 行）・20（878 行）。JSX の区画は 40 行以上が 0。
- `SetupEditorPage.tsx`（650 行）: 最上位＝`SetupEditorPage` 598 ・`setupDirtyKey` 8。部品の中＝`runCreate` 36 ・`handleError` 35 ・`handleSave` 33 ・`handleTrashRestore` 29 ・`runCreateWithTrashCheck` 25。JSX の区画＝`main` 180 行。
- `PunishTree.tsx`（862 行）: 最上位＝`PunishTree` 734 ・`JustRegisteredBadge` 16（部品・export なし）・`findReturnNode` 15 ・`toggleClass` 11 ・`onActivateKey` 8 ・`noteOrNull` 4 ・`moveLabel` 3 ・`starterKey` 3。部品の中＝`renderStarter` 260（中に `renderCombo` 93）・`tree.manualReviewNodes.map` の関数 88 ・`tree.nodes.map` の関数 80 ・`useEffect` の関数 62 ・`goNewCombo` 41 ・`doMaterialize` 33 ・`toggleVerdict` 23。JSX の区画＝返り値の `div`（650 行目から 211 行）の中に `section` 2 つ（109 ・95 行）。

すでに別ファイルにある部品 ・フック（6 本が import しているもの。`./` ・`../` は同じ feature の中）:

- `ComboEditor.tsx`（import 文 54）: `./ComboEditorBasicFields` ・`./RecipeBuilder` ・`./ValidationDisplay` ・`./SetupRegistrationSection` ・`./EditorTabNav` ・`./ComboDraftToggleField` ・`./CharacterChangeConfirmDialog` ・`./ComboEditorCharacterField` ・`./DuplicateRealtimeWarning` ・`./DuplicateWarning` ・`./PromoteToFinalButton` ・`./KnockdownAdvantageChangeModal` ・`./PutConfirmDialog` ／ `../customStates` ・`../api` ・`../saveError` ・`../schema` ・`../utils` ・`../lockedLead` ・`../editorTabs` ・`../hooks/useCheckDuplicate` ・`../hooks/useMoveAliasLookup` ・`../hooks/useResolvedCharacterId` ／ 外の feature ＝ moves ・character ・setup ・tag ・punish（`api` ・`returnTarget`）・navigation-guard ・trash（3 本）・`components/PreSaveDuplicateDialog` ・`components/ConflictDialog` ・`lib/modal-presence` 等。
- `ComboEditorBasicFields.tsx`（25）: `./CollapsibleFieldset` ・`./OptionButtonGroup` ・`./MassPercentInput` ・`./ComboDraftToggleField` ／ `../useFieldSequence` ・`../numericInput` ・`../customStates` ・`../labels` ・`../types` ／ `features/tag/components/TagSelector` ・`features/mycombo/hooks/useMyComboStatusTags` ・`components/ui/*` 等。
- `SetplaySuggestionSection.tsx`（19）: `./SetplayLimitationNotice` ・`./SetplayTargetPicker` ／ `../adoptName` ・`../safeJump` ・`../api/setplayApi` ・`../hooks/useSetplaySuggestions` ／ `features/setup/components/VerifiedConditionsField` ・`lib/query-keys` 等。
- `PhysicalInputProvider.tsx`（23）: `features/gamepad/*`（`normalize` ・`recipeInputResolution` ・`shortcut` ・`stepDetection` ・`useGamepadPolling` ・`useGamepadProfiles` ・`useStepDetection`）・`features/keyboard/*`（`mergeNormalized` ・`normalizeKeyboard` ・`useKeyboardBindings` ・`useKeyboardInput`）・`features/combo/inputResolutionStage2` ・`lib/modal-presence`。
- `SetupEditorPage.tsx`（23）: `features/setup/components/*`（`SetupBasicInfoForm` ・`SetupRecipeEditor` ・`VerifiedConditionsField`）・`features/setup/hooks/*`（4 本）・`features/combo/components/ValidationDisplay` ・navigation-guard ・trash（3 本）・`PreSaveDuplicateDialog` ・`ConflictDialog`。
- `PunishTree.tsx`（13）: `./PunishAttributionBadge` ・`./PunishMovePresetAlias` ／ `../api` ・`../types` ・`../materializeError` ・`../returnTarget` ／ `features/combo/lockedLead` ・`lucide-react`。

### 4.2 C-2 export と外から使われている数

数え方＝`web/src` の中で、そのファイルを指す `import { … } from` の名前（パスを解決して一致したもの）。「prod」は使っているテスト以外のファイルの数。

| ファイル | export | prod で import するファイル | テストで import するファイル |
|---|---|---|---|
| `ComboEditor.tsx` | `ComboEditor` | 1（`pages/ComboEditorPage.tsx`） | 3 |
| | `SAVE_BLOCKED_EMPTY_RECIPE_KEY` | 0 | 1 |
| | `SAVE_BLOCKED_REASON_ID` | 0 | 0 |
| `ComboEditorBasicFields.tsx` | `ComboEditorBasicFields` | 1（`ComboEditor.tsx`） | 1 |
| | `BasicFieldsValue`（型） | 1（`ComboEditor.tsx`） | 1 |
| | `BasicFieldsSection`（型） | 1（`ComboEditor.tsx`） | 1 |
| | `ALL_BASIC_FIELDS_SECTIONS` | 0 | 1 |
| | `blockNonNumericKeys` ・`clampNumericString`（再 export。1,539 ・1,543 行） | 0 | 1 |
| `SetplaySuggestionSection.tsx` | `SetplaySuggestionSection` | 1（`pages/ComboDetailPage.tsx`） | 1 |
| `PhysicalInputProvider.tsx` | `PhysicalInputProvider` | 1（`App.tsx`） | 5 |
| | `usePhysicalInputContext` | 3（`GamepadStatusControl` ・`KeyboardStatusControl` ・`usePhysicalRecipeInput`） | 0 |
| | `usePhysicalInputSurfaceId` ・`isMotionCandidate` ・`PhysicalInputActionEvent` ・`PhysicalInputCandidate` | 各 1（`usePhysicalRecipeInput`） | 0 |
| | `HeldInput` ・`CommandModeState` ・`ShortcutState` | 各 2（`GamepadRecipeReadout` ・`usePhysicalRecipeInput`） | 0 |
| | `MotionCandidate` ・`StepCandidateHandler` ・`PhysicalInputActionHandler` ・`KeyboardInputState` ・`PhysicalInputContextValue` | 0 | 0 |
| `SetupEditorPage.tsx` | `SetupEditorPage` | 1（`router.tsx`） | 4 |
| `PunishTree.tsx` | `PunishTree` | 1（`pages/PunishSearchPage.tsx`） | 3 |

- `vi.mock` でパスを指すテスト（名前の import ではない）: `ComboEditor` 1 ・`ComboEditorBasicFields` 3 ・`SetplaySuggestionSection` 1 ・`PhysicalInputProvider` 1。分割でパスが変わると、これらの `vi.mock` の指す先も変わる。
- `MotionCandidate` は型として `PhysicalInputCandidate` の定義（138 行）の中で使われる（ファイルの外の import は 0）。

### 4.3 C-3 設計書の識別子の参照

数え方＝`scripts/check-code-doc-refs.sh` の `KIND_RE`（`LC_ALL=C grep -oE`）をそのまま 6 本へ当てた出現数。**`SEC`（`DES-005 §5.7` 等）は `DOC`（`DES-005`）にも数えられる**（同じスクリプトの数え方と同じ）。「旧式」は `M52-RESEARCH-01` §4.4 の正規表現 `(REQ|DES|SUPP|VAL|SM|CHANGE|M)[0-9]*-[0-9]+`。

| ファイル | SEC | DOC | CHANGE | VAL | SUB | SUBDOC | D | E | SM | VALWORD | 種類の和 | 旧式（RESEARCH-01 の値） | 識別子の種類数 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|
| `ComboEditor.tsx` | 6 | 7 | 24 | 24 | 134 | 0 | 6 | 2 | 7 | 0 | 210 | 174（148） | 76 |
| `ComboEditorBasicFields.tsx` | 5 | 13 | 9 | 4 | 124 | 0 | 23 | 1 | 1 | 0 | 180 | 155（144） | 54 |
| `SetplaySuggestionSection.tsx` | 0 | 0 | 0 | 1 | 40 | 0 | 1 | 0 | 1 | 0 | 43 | 41（41） | 10 |
| `PhysicalInputProvider.tsx` | 0 | 11 | 0 | 0 | 45 | 0 | 2 | 3 | 0 | 0 | 61 | 56（56） | 12 |
| `SetupEditorPage.tsx` | 7 | 7 | 2 | 9 | 38 | 0 | 1 | 1 | 3 | 0 | 68 | 51（51） | 27 |
| `PunishTree.tsx` | 1 | 1 | 2 | 1 | 38 | 0 | 0 | 0 | 2 | 0 | 45 | 43（11） | 16 |

- `bash scripts/check-code-doc-refs.sh` は exit 0（「どの種類もベースラインから増えていない」）。NG の 2 件（`CHANGE-008`＝`internal/api/combo/dto.go:149` ・`web/src/features/combo/types.ts:338`）は 6 本の外。
- `--dump` は識別子ごとの件数（ツリー全体・830 行）を出し、ファイルごとには分けない（同スクリプト 61 行の注記）。6 本が持つ識別子（`--dump` の該当の行にあたるもの）:

| ファイル | 識別子（×は件数） |
|---|---|
| `ComboEditor.tsx` | SEC: DES-005 §5.7×3 ・DES-006 §2.3 ・DES-006 §11.2 ・SUPP-001 §3.2 ／ DOC: DES-005×4 ・DES-006×2 ・SUPP-001 ／ CHANGE: 036×5 ・043×3 ・125 ・138×2 ・139×2 ・162 ・240×3 ・244 ・247×6 ／ VAL: C02 ・C03×4 ・C08 ・C09×2 ・C14×5 ・C15×3 ・C17 ・D02×2 ・R01 ・R03×2 ・S07×2 ／ SUB: M2-02 ・M4-03 ・M10-02 ・M11-01×2 ・M15-05 ・M17-01×2 ・M18-02 ・M21-04 ・M21-07 ・M22-03×2 ・M22-04×7 ・M23-04 ・M23-05 ・M23-06 ・M23-09×7 ・M24-01×7 ・M24-04×15 ・M24-08 ・M24-12×11 ・M24-13×4 ・M27-02a ・M27-02b×4 ・M28-02c ・M29-01 ・M29-02 ・M37-01×5 ・M37-07 ・M38-01×7 ・M43-10×4 ・M43-12×6 ・M43-13×12 ・M43-14 ・M43-15 ・M44-03×5 ・M44-04 ・M44-05 ・M48-02×12 ・M51-02a×2 ／ D: 383 ・415 ・578 ・580 ・582×2 ／ E: 76×2 ／ SM: 068 ・084×3 ・093 ・118 ・148 |
| `ComboEditorBasicFields.tsx` | SEC: DES-005 §5.6 ・DES-005 §5.7 ・DES-006 §2.4 ・SUPP-001 §2.1 ・SUPP-001 §3.2 ／ DOC: DES-003×2 ・DES-005×5 ・DES-006×2 ・SUPP-001×4 ／ CHANGE: 040 ・200×2 ・240×5 ・247 ／ VAL: C11×2 ・C13 ・C15 ／ SUB: M10-01 ・M11-01×2 ・M12-02 ・M15-05×4 ・M16-01 ・M16-02×3 ・M16-03×4 ・M16-06×3 ・M16-07×5 ・M17-01×2 ・M24-03 ・M24-04 ・M24-05 ・M24-12×24 ・M27-01 ・M27-02 ・M27-02b×11 ・M27-03 ・M31-01 ・M31-05×5 ・M37-01×8 ・M37-05×4 ・M37-07×4 ・M38-01×9 ・M43-12 ・M43-13 ・M44-03×11 ・M48-02×5 ・M51-02a×8 ／ D: 577×2 ・582 ・583 ・730×5 ・731×11 ・864×2 ・874 ／ E: 76 ／ SM: 093 |
| `SetplaySuggestionSection.tsx` | VAL: S04 ／ SUB: M19-03×3 ・M19-07×2 ・M24-05 ・M47-02 ・M47-03×5 ・M47-04×23 ・M47-05×5 ／ D: 1052 ／ SM: 088 |
| `PhysicalInputProvider.tsx` | DOC: DES-005×11 ／ SUB: M21-01×2 ・M21-02×3 ・M21-03×2 ・M21-04×6 ・M21-05×12 ・M21-06×12 ・M21-07×8 ／ D: 375 ・383 ／ E: 76 ・84×2 |
| `SetupEditorPage.tsx` | SEC: DES-005 §5.6×5 ・DES-005 §5.9×2 ／ DOC: DES-005×7 ／ CHANGE: 137 ・244 ／ VAL: C14 ・R02 ・R04×2 ・S02 ・S03 ・S05 ・S07×2 ／ SUB: M19-07×3 ・M21-04×2 ・M22-04×8 ・M23-04 ・M23-05 ・M23-06 ・M23-09×7 ・M24-04×7 ・M24-05×3 ・M31-01 ・M44-05 ・M45-03×3 ／ D: 417 ／ E: 76 ／ SM: 011×3 |
| `PunishTree.tsx` | SEC: DES-005 §5.20 ／ DOC: DES-005 ／ CHANGE: 039 ・090 ／ VAL: C17 ／ SUB: M24-07×2 ・M31-01 ・M43-09 ・M43-10×2 ・M43-12×3 ・M43-13×2 ・M43-14×13 ・M43-15×10 ・M48-03×3 ・M51-02b ／ SM: 133×2 |

- `PunishTree.tsx` の `CHANGE-090` は、同スクリプト 319〜320 行が `--dump` の前後比較で名指している識別子である（同スクリプトの陽性対照の材料。中身は読んでいない）。

### 4.4 C-4 番号付きの手順の印 ・装飾の区切り

| ファイル | `// 1.` | `// -----` | `// =====` | `(1)` ・丸数字 | 行内の罫線（4 連以上） |
|---|---:|---:|---:|---:|---:|
| `ComboEditor.tsx` | 0 | 0 | 0 | 0 | 0 |
| `ComboEditorBasicFields.tsx` | 0 | 0 | 0 | 0 | 1（294 行 `// ── ★★★M37-01: 始動位置の 3 方式の連動(D-730 / D-731・指示書 §2.2)───────`） |
| `SetplaySuggestionSection.tsx` | 0 | 0 | 0 | 0 | 0 |
| `PhysicalInputProvider.tsx` | 0 | 0 | 0 | 0 | 0 |
| `SetupEditorPage.tsx` | 0 | 0 | 0 | 0 | 0 |
| `PunishTree.tsx` | 0 | 0 | 0 | 0 | 0 |

- 補足として、コメントの先頭の `──` ・`━━` ・`■` ・`◆` ・`▼` ・`【` ・`§数字` を数えた: `ComboEditorBasicFields.tsx` の `──` 1（上の 294 行と同じ行）だけ。JSX のコメント `{/* ── … */}` 形の区切りは 0。

---

## 5. D 他の作業との重なり

### 5.1 D-1 直近 30 日（2026-10-08〜11-07）に変更されたもの

| ファイル | 本クローンで見えるコミット（`--no-merges`。shallow root を除く） | 見えない範囲（10-08〜10-21）の参考（§2.3 (b) の完了報告） |
|---|---:|---|
| `ComboEditor.tsx` | 6 | `M43-10` ・`M43-12` ・`M43-13` ・`M43-14` ・`M43-15` |
| `ComboEditorBasicFields.tsx` | 6 | `M43-12` ・`M43-13` |
| `SetplaySuggestionSection.tsx` | 1 | — |
| `PhysicalInputProvider.tsx` | 0 | — |
| `SetupEditorPage.tsx` | 1 | — |
| `PunishTree.tsx` | 3 | `M43-09` ・`M43-10` ・`M43-12` ・`M43-13` ・`M43-14` ・`M43-15` |

- `git log --since=2026-10-08 --no-merges -- <file> | wc -l` の素の値は 7 ・7 ・2 ・1 ・2 ・4（shallow root の 1 本を含む）。
- 窓の 10-08〜10-20 は本クローンに無い（§1.1）。完了報告の欄は diff stat に載ることだけの事実で、コミット数ではない。

### 5.2 D-2 6 本が触るロケールのキー

数え方＝`web/src/locales/referenced-keys.test.ts` の `KEY_LITERAL`（ロケールの最上位の名前空間 ＋ `.` ＋ 続きの文字列リテラル）と `DYNAMIC_KEY`（`t(` の直後のテンプレートリテラルで `${` を含むもの）を写して当てた。

| ファイル | `t(` の呼び出し | キーの文字列（出現） | キーの種類 | 動的なキー | `t(変数)` | 名前空間（種類数） |
|---|---:|---:|---:|---:|---:|---|
| `ComboEditor.tsx` | 35 | 46 | 45 | 0 | 7 | `comboEditor` 40 ・`trash` 3 ・`common` 2 |
| `ComboEditorBasicFields.tsx` | 62 | 56 | 51 | 0 | 11 | `comboEditor` 45 ・`common` 3 ・`help` 3 |
| `SetplaySuggestionSection.tsx` | 90 | 86 | 78 | 4 | 0 | `setplay` 78 |
| `PhysicalInputProvider.tsx` | 0 | 0 | 0 | 0 | 0 | — |
| `SetupEditorPage.tsx` | 19 | 19 | 17 | 0 | 0 | `setup` 12 ・`trash` 3 ・`conflict` 2 |
| `PunishTree.tsx` | 45 | 45 | 37 | 0 | 0 | `punish` 37 |

- `referenced-keys.test.ts` は `web/src` のテスト以外の `*.ts` ・`*.tsx` 全部を `walk("src")` で読み、ファイルのパスで絞らない。`locales.test.ts` はロケールの JSON どうしを見る。どちらも 6 本のファイル名を持たない（`grep` で 0）。
- `t(変数)` は `t(` の直後が識別子のもの（キーの表から引く形。例＝`fieldLabel`）。

### 5.3 D-3 生の色と `theme-color-map.ts` の `overrides`

- 生の色のクラス（`src/test/raw-color-scan.ts` の `RAW_COLOR_RE`）: 6 本とも 0。`dark:` も 6 本とも 0。参考に `className=` の出現は `ComboEditor` 22 ・`ComboEditorBasicFields` 40 ・`SetplaySuggestionSection` 105 ・`SetupEditorPage` 18 ・`PunishTree` 68 ・`PhysicalInputProvider` 0。
- `web/src/lib/theme-color-map.ts` で 6 本を名指す行（`where`）は 2 行:
  - 103 行 `"features/punish/components/PunishTree.tsx#dismissJustRegistered"`（`bg-amber-50` の行 → `bg-warning/15`・`hover-same-step`）。対象は `PunishTree.tsx` 92 行の `hover:bg-warning/15`＝最上位の部品 `JustRegisteredBadge`（83〜98 行）の中。
  - 150 行 `"features/combo/components/ComboEditor.tsx#hover"`（`bg-gray-300` の行 → `bg-secondary/80`・`hover-same-step`）。`ComboEditor.tsx` の `hover:bg-secondary/80` は 1,558 行（`ComboEditor` の本体の返り値の中）。
  - ほかに 68 行のコメントが `PunishTree` を名指す（`M50-03` の注記）。
- `where` の文字列を読む処理は `theme-color-map.ts` の外に 0（`theme-color-map.test.ts` 43 行は `overrides` の `token` だけを集める）。⇒ ファイルが変わっても、テストは `where` を見ない。

### 5.4 D-4 `data-testid`

| ファイル | `data-testid` の出現 | 静的な種類 | E2E の spec が使う種類（spec 数） | helper だけが使う種類 | E2E で使われない種類 |
|---|---:|---:|---|---|---|
| `ComboEditor.tsx` | 7 | 7 | 7（6） | （`combo-editor-panel-` ・`combo-editor-tab-` は spec と `editor-input.ts` の両方） | 0 |
| `ComboEditorBasicFields.tsx` | 27 | 22 | 18（16） | （`combo-editor-damage` ・`combo-editor-knockdown-advantage` は `editor-input.ts` にも在る） | 4（`combo-editor-custom-states-section` ・`-links-section` ・`-oki-section` ・`-video-path`） |
| `SetplaySuggestionSection.tsx` | 55 | 53 | 38（8） | 0 | 15（`setplay-clear-move` ・`-filler-help` ・`-filler-panel` ・`-filter-fieldset` ・`-gap-range-help` ・`-include-zero-damage` ・`-n-max-hint` ・`-n-max-invalid` ・`-n-range` ・`-n-range-help` ・`-projectile-note` ・`-reject` ・`-safe-jump-no-jump-forward` ・`-safe-jump-unavailable` ・`-truncated`） |
| `PhysicalInputProvider.tsx` | 0 | 0 | 0 | 0 | — |
| `SetupEditorPage.tsx` | 4 | 4 | 4（4） | 0 | 0 |
| `PunishTree.tsx` | 0 | 0 | 0 | 0 | — |

- 「使う」は spec の本文に testid の文字列（またはテンプレートの静的な前置部）が含まれること（部分一致。`setplay-row` は `setplay-row-…` にも一致する）。「使われない」は E2E に無いだけで、Vitest が使っているかは数えていない。

---

## 6. 想定外の発見 ・矛盾の事実

1. `M52-RESEARCH-01` §3.2 は「ComboEditorBasicFields.tsx の Vitest＝4 ファイル」と数えたが、うち 3 本（`ComboEditor.test` ・`.conflict` ・`.preSaveDuplicate`）は `ComboEditorBasicFields` を `vi.mock` でスタブへ差し替えている。同様に `pages/ComboEditorPage.character`（ComboEditor）・`pages/ComboDetailPage.setupDelete`（Setplay）・`KeyboardBindingDialog.i18n`（PhysicalInputProvider）は対象そのものを差し替えている。⇒ 本物の `ComboEditorBasicFields` を描画する Vitest は `ComboEditorBasicFields.test.tsx` の 1 本だけである。
2. `ComboEditor` を描画する Vitest は、`RecipeBuilder` も差し替えている。`PhysicalInputProvider` の 5 本は本物の `RecipeBuilder` ・`SetupRecipeEditor` を描画するが、`ComboEditor` ・`SetupEditorPage` を描画しない。⇒ 物理入力 → レシピ → エディタの保存の通しは Vitest に無い（E2E の `m21-05` 等のキーボードの spec が通るかは確かめていない）。
3. `PunishTree.tsx` は `M52-RESEARCH-01` の時点の「Lines だけで入る」（50 / 636）から、今は Complexity でも入る（97 / 862）。伸びた分の大半（Lines +214）は shallow root（`e48bb32`＝`M43-15`）より前で、完了報告の diff stat では `M43-10`〜`M43-15` に当たる。`M52-overview` §5 #6 の決定の理由「`PunishTree` は `M50`（色が多い）と一緒に見る」の後、`M50-03` は色だけを置き換えた（+49 / −49）。
4. `M52-overview` §5 #6 の決定の理由「hooks ・純粋関数（`utils.ts` 等）は小さく、テストが在る」の対象のうち、`customStates.ts` は 104 / 468 → 108 / 522 に伸びた（13 本の中で `ComboEditor` ・`PunishTree` に次ぐ伸び）。
5. `ComboEditor.tsx` の `initialBasic`（136 行・複雑度 23）は部品の外の最上位の関数で、`ComboEditor` の本体（1,423 行）より後ろ（1,589 行目〜）にある。
6. `PhysicalInputProvider.tsx` は `90765f7` から HEAD まで、Lines ・Cx が変わっていない（本クローンで見える範囲でもコミット 0）。export のうち 5 つ（`MotionCandidate` ・`StepCandidateHandler` ・`PhysicalInputActionHandler` ・`KeyboardInputState` ・`PhysicalInputContextValue`）はファイルの外から import されていない。
7. `ComboEditor.tsx` の export `SAVE_BLOCKED_REASON_ID` は、prod からもテストからも import されていない（使うのは同じファイルの 1,389 ・1,440 行だけ）。
8. `research_plan.md` の技術スタック前提のディレクトリに `web/src/layouts` が在るが、`AGENTS.md` §3 は「`layouts/` は無い」と書く（本調査の範囲外の事実として記録だけする）。
9. `runbook` §1.3 の `scc` の版は「3.x」と書く。本調査は `M52-RESEARCH-01` と同じ 3.7.0 を使った（D-8 のとおり patch まで記録した）。

---

## 7. 要決定事項（開発者 ・設計卓が決めること。推奨は書かない）

1. **`PunishTree.tsx` を TS の波の範囲に入れるか。** 事実＝97 / 862 / 768（RESEARCH-01 の 50 / 636 から両方の条件に入った）。50 行超の塊 6 つ（`renderStarter` 260 ・中の `renderCombo` 93 ・`manualReviewNodes.map` 88 ・`nodes.map` 80 ・戻り先のフォーカスの `useEffect` 62 ・本体 734）。Vitest 3 ファイル ・49 本（差し替えなし）。testid 0 で、`/punish/search` を含む spec は 14 本。直近の変更は `M43-09`〜`M43-15` ・`M51-02b` ・`M50-03`。`theme-color-map.ts` の `where` に 1 行。
2. **6 本（または 5 本）を何本のサブに切るか。** 事実＝(a) 6 本の間の import は `ComboEditor` → `ComboEditorBasicFields` の 1 本だけ（値 1 ・型 2）／ (b) 共有の状態＝`ComboEditor` と `SetupEditorPage` が `NavigationGuardProvider` の context（`useUnsavedChangesGuard`）を使う。`PhysicalInputProvider` の context は `VirtualController` 経由で両エディタのレシピの入力から読まれる。`ComboEditor` と `PhysicalInputProvider` が `lib/modal-presence` の外部ストアを使う ／ (c) E2E の重なり＝`m50-03-punish-setplay-setup-dark` が `ComboEditorBasicFields` ・`SetplaySuggestionSection` ・`SetupEditorPage` の testid を使い、`/punish/search` も含む。`m24-12` ・`m48-02` ・`m50-02` は `ComboEditor` と `ComboEditorBasicFields` の両方。`m24-05` は `SetplaySuggestionSection` と `SetupEditorPage` の両方。`editor-input.ts` の helper を 47 本が import する ／ (d) Vitest の重なり＝`ComboEditor` の 3 本が `ComboEditorBasicFields` のパスを `vi.mock` する（分ける ・移すとパスが変わる）。
3. **分ける前に安全網だけのサブ（`M52-02` の型）が要るか。** 事実＝(a) 本物を描画する Vitest は `ComboEditorBasicFields` 1 ファイル（161 本）・`SetplaySuggestionSection` 1 ファイル（70 本）・`ComboEditor` 3 ファイル（159 本。子の部品の多くはスタブ）・`SetupEditorPage` 4 ファイル（59 本。子の部品はスタブ）・`PhysicalInputProvider` 5 ファイル（112 本。ゲームパッドの読み取りはスタブ）・`PunishTree` 3 ファイル（49 本）／ (b) 名前から読み取れない観点＝`SetplaySuggestionSection` ・`SetupEditorPage` の言語の切り替え（`react-i18next` をスタブにするテストがある）・`ComboEditor` と本物の `ComboEditorBasicFields` ・`RecipeBuilder` の結線・`useGamepadPolling` の本物（§3.2）／ (c) testid の無い 2 本（`PhysicalInputProvider` ・`PunishTree`）は E2E の通過を testid で数えられない ／ (d) 行のカバレッジは数えていない（4 番）。
4. **行のカバレッジの道具（B-3）。** 事実＝決定済み（`D-1122`＝TS の波の最初の分割のサブの Plan で `@vitest/coverage-v8` の追加を提案する）。組む版は `4.1.12`（`vitest@4.1.12` の peer）。設定は `web/vite.config.ts` の `test:`。足すと `web/package.json` と lockfile が変わり、CI は `--frozen-lockfile`。`web/coverage/` は既に `.gitignore` に在る。安全網のサブ（3 番）を置く場合に、そのサブで足すか最初の分割のサブで足すかは決定の文面（「最初の分割のサブの Plan」）と関わる。
5. **`ComboEditor.tsx` の部品の外の関数（`initialBasic` 136 行 ・ほか 12 個）と、`SetplaySuggestionSection.tsx` の `SuggestionRow`（246 行）・`ComboEditorBasicFields.tsx` の `Field`（55 行）・`PunishTree.tsx` の `JustRegisteredBadge` のように、すでにファイルの中で名前が分かれている塊を、分割の単位として数えるか。** 事実＝§4.1。`JustRegisteredBadge` は `theme-color-map.ts` 103 行の `where` が指す所（テストは `where` を読まない＝§5.3）。
6. **D-1 ・A-3 の欠け（2026-10-08〜10-21 の 6 本の変更のコミット）を埋めるか。** 埋めるには shallow を解く取り込みか GitHub 上の履歴の参照が要る（どちらも本調査の権限の外）。完了報告の diff stat からの参考は §2.3 (b)。

---

*以上、M52-RESEARCH-02 調査レポート。配置 `docs/progress/M52-RESEARCH-02-report.md`。基準 commit `611c253`。*
