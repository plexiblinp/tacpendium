# M52-21 完了報告——TS の波 6：`PunishTree.tsx` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-21-split-punish-tree.md` v1.0.0 |
| ブランチ | `claude/vigilant-planck-6uieub`（main ・detached ではないため `git switch -c` は打っていない） |
| 着手基点 | `80477fb0e18e787d6168b1e53d986fa2c3f52d1e` |
| コミット | 段 0 `32fff1b` ・`4ff28f3`（import の順）／ 段 1 `f7f9cce` ／ 取り込み・報告は §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-08 |

---

## 1. 要約

- **段 0**＝描画の結果と外へ出したものの全体を凍結する golden（`PunishTree.golden.test.tsx`・**49 本＝シナリオ 48 ＋ 集合の一致 1**。★段 0 のコミット `32fff1b` のメッセージの「49 シナリオ（ja 45）」は誤りで、正しくは本行の数（レビュー 低-3。履歴は書き換えていない）。期待値 `components/testdata/punish-tree.golden.json`）。本物の i18n（ja 44 ＋ en 4 シナリオ）。API のフックは差し替えず `fetch` を差し替えた（既存の `PunishTree.test.tsx` と同じ型）。
- **段 1**＝本体 734 行の部品と `renderStarter` 260 行を、**部品 5 ファイル（8 部品）・フック 2 本 ・純粋関数 1 ファイル ・型 1 ファイル**へ分けた（置き場＝§9.4-1 (a)）。**分けた後の最大は 132 行（`usePunishTreeActions`）・自身の複雑度の最大は 15（フォーカスの effect）**（目安＝150 行 ・30）。
- **段 0 の golden は段 1 の後も差 0**（期待値を再生成していない）。className ・testid ・`t("…")` ・`data-*` ／ `aria-*` ／ `role` ／ `tabIndex` の属性の多重集合も前後で差 0。分けたファイル群の識別子の多重集合も差 0。
- `scc`＝`PunishTree.tsx` 97 / 862 / 768 → **4 / 137 / 113**。TS の「Complexity 60 超 または Lines 600 超」の表から外れた。分けた 10 ファイルの合計は 97 / 1,167 / 1,014（複雑度の合計は前と同じ 97）。
- `theme-color-map.ts` の `where`（`PunishTree.tsx#dismissJustRegistered`）を移し先 `JustRegisteredBadge.tsx#dismissJustRegistered` へ直した（§2.3）。同じファイルの注記の部品名も直した（コメントだけ）。
- **段 0 で固定した怪しい振る舞い 2 件**（§8.3。直していない）。

## 1.1 Plan の承認（§9.4 の 1 点・開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-08）:

- 指示書の確定＝「**そのファイルであっています。のちの質問は日本語で教えてください**」
- §9.4-1 置き場＝「**(a) New files (Recommended)**」（同じ feature の新しいファイルへ移す。入口のファイルのパスと export は残す）

その後、計画（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

| # | 項目 | 結果 |
|---|---|---|
| 1 | 作業ブランチ ・依存 ・識別子の検査 | ブランチ＝`claude/vigilant-planck-6uieub`。依存 `M52-16` はマージ済み（`SetplaySuggestionSection.golden.test.tsx` と `@vitest/coverage-v8` が在る）。`check-code-doc-refs.sh` は EXIT=0 |
| 2 | 今の数 | `PunishTree.tsx` は基準 `611c253` の後に変わっていない（`git log --oneline 611c253..HEAD -- <file>` が 0 行）。`scc` 97 / 862 / 768、`fnlines.js` も RESEARCH-02 §3 と同じ値（本体 734 ・4 / 67 ／ `renderStarter` 260 ・12 / 25 ／ `renderCombo` 93 ・12 / 13 ／ 2 つの map の関数 80 ・88 ／ フォーカスの effect 62 ・15 / 15） |
| 3 | golden のシナリオの案 | §3.1 |
| 4 | 切れ目の案 | §5.1 |
| 5 | `--dump` ・多重集合の前の値 | 基点の `git show` から取った（§5.2） |
| 6 | 段 (ii) の基準値 | Vitest＝302 ファイル ・4,235 本（`make test-web` EXIT=0）。E2E は §7 |

## 3. 段 0——安全網（prod を触る前にコミット `32fff1b`）

### 3.1 golden の形（`M52-overview` §5.2 の型を写した。違う所だけ書く）

- `{ step, dom, effects }` ・`dom` は className を持たない ・比較は `toEqual` で丸ごと ・`TACPENDIUM_UPDATE_GOLDEN=1` ・`flush` 5 回 ・本物の `@/lib/i18n`——**`M52-16` と同じ**。
- **API は差し替えない。** `fetch` を `vi.spyOn` で差し替え、**GET 以外**の要求（採否 ・pruning ・採用 ・変換）を `{method, url, body}` で積む。GET は子の部品（技の別名の表示 `PunishMovePresetAlias`）が引くものなので積まない（応答は返す。別名は自キャラ 1 の `hadoken`＝236P ・相手 2 の `fireball`＝214P だけが持ち、**どちらの id で引いたかが DOM に出る**）。
- `QueryClient.invalidateQueries` は実物を包んで積む（mutation の `onSuccess` の無効化の順）。
- `sonner` の `toast` は `vi.mock` で積む（種類 ・文言 ・オプション。関数は `"[fn]"`）。トーストの「開く」は手番から押す。
- 遷移＝`/combos/new` ・`/combos/:id` に、マウントした時点の場所と `state`（キーを並べた形）を積む部品を置いた。
- フォーカス＝`HTMLElement.prototype.focus` を包んで対象を積む ＋ `dom` の `focused`。`scrollIntoView` は jsdom に無いので、`scroll: true` のシナリオだけ記録用に定義する（無い環境の経路も 1 本残した）。
- testid が 0 なので、要素は構造 ・`aria-*` ・`data-punish-*` ・翻訳の文で引く。

**必須の観点の覆い方**:

| 観点 | シナリオ |
|---|---|
| 3 階層の描画 ・レーンの区別 | 「3 階層の展開と畳み」（ground ・dash ・jump ・同じ始動技の別レーン ・始動技 0 件の相手技 ・変換済みの畳み）・「空のツリー」 |
| ボタンの出し分け | just_parry ・block ・未知のタブ × 採用のボタン 4 通り（adopt ・adopted ・adopted_other〔タブ ／ 通常版〕・none）・変換のボタンの有無 ・要求中の disabled |
| 採用 ・変換 ・隠す（mutation の引数と呼ぶ順） | 採否 3 本 ・pruning 2 本 ・採用 3 本 ・変換 7 本 ・今だけ隠す 1 本 |
| 新規登録へ渡す `state` | 成立ツリー（ground ・dash で名前なし ・jump で DI ・block）・手動確認の「登録して採用」・コンボ詳細への遷移 2 本 |
| 戻り先のフォーカス（`focus()` ・`scrollIntoView` の対象） | 「戻り先:」17 本（保存 ・キャンセル ・取り直しを待つ ・諦める ・目印が捨てられる ・ノードが消える ・変換済みの畳み ・閉じた相手技 ・手動確認の各経路） |
| キーボード（`onActivateKey`） | Enter ・Space で開閉 ・a ・Escape では動かない ／ user-event で見出しとネイティブのボタン |
| 言語 | en 4 本（3 階層 ・トースト ・札 ・空） |

### 3.2 通っていない分岐の処遇の表（`--coverage` で実測。分ける前の実装 ・golden だけ）

最初の golden（47 本）を置いた直後に測った結果: 行 98.85%・分岐 96.85%（未通過＝188〜191 行 ・213 行 ・241 行）。

| 行（基点） | 分岐 | 処遇 | 理由 |
|---|---|---|---|
| 188〜191 | フォーカスの effect の `found == null`（待っている目印のノードがツリーから消えた） | **足した** | 「戻り先: 取り直したツリーから目印のノードが消えたら、取り直しの間は待ち、済んだら諦める」 |
| 241 | 成立ツリーの `row == null`（データには行があるが DOM に描かれていない） | **足した** | 「戻り先: 待っている間に相手技を閉じたら…」。★このシナリオで怪しい振る舞いを 1 件見つけた（§8.3-1） |
| 213 | 手動確認の `row == null` | **到達できない** | 手動確認の行は開閉を持たず、データの `registeredCombos` をそのまま描く。effect は commit の後に同じ `tree` で走るので、データに在る行は必ず DOM に在る |

足した後: **行 100%・分岐 99.37%・関数 100%**（golden だけ。未通過は 213 行の 1 腕）。既存のテスト 2 本だけでは 行 81.71%・分岐 82.38%（基点）。

### 3.3 呼ぶ順の入れ替え（段 1 の前・基点の実装で。`M52-overview` §4-10 ・§4-11）

| 入れ替え | 結果 |
|---|---|
| 2 つの `useEffect`（目印が捨てられたら捨てる ／ フォーカスを置く）の順 | **素通り＝原理的に観測できない**（下） |
| 成立ツリーのフォーカスの `scrollIntoView` と `focus` の順 | 赤 4 本 |
| 手動確認のフォーカスの `scrollIntoView` と `focus` の順 | 赤 1 本 |
| 「変換済みの畳みを開く」判定と、行を探す処理の順 | 赤 1 本 |
| 2 つのセクション（反撃候補 ／ 自動判定できない相手技）の順 | 赤 46 本 |
| 孫のコンボと「変換済み」の畳みの順 | 赤 29 本 |

**観測できない理由（`E-872`）**＝前の effect は `setPendingFocus(null)` を予約するだけで外へ何も出さない。2 つの effect は同じ commit の同じ値（閉包の `pendingFocus`）を読むので、どちらを先に走らせてもフォーカスの副作用と最後の state は同じになる。

### 3.4 段 0 の 3 回（基点の実装）

```bash
cd web && for i in 1 2 3; do pnpm exec vitest run src/features/punish/components/PunishTree.golden.test.tsx > run$i.txt 2>&1; echo "run$i EXIT=$?"; grep -E "Tests " run$i.txt; grep -ciE "warning|act\(|stderr" run$i.txt; done
# run1 EXIT=0  Tests 47 passed (47)  警告 0
# run2 EXIT=0  Tests 47 passed (47)  警告 0
# run3 EXIT=0  Tests 47 passed (47)  警告 0
```

（この後に §3.2 の 2 シナリオを足して 49 本。期待値は 2 本とも基点の実装で生成した。）

最終の版（49 本。Phase C の取り込み `b24b117` の後）でも 3 回回した（レビュー 低-4）:

```bash
cd web && for i in 1 2 3; do pnpm exec vitest run src/features/punish/components/PunishTree.golden.test.tsx > gf$i.txt 2>&1; echo "run$i EXIT=$? $(grep -E 'Tests ' gf$i.txt) 警告 $(grep -ciE 'warning|act\(|stderr' gf$i.txt)"; done
# run1 EXIT=0       Tests  49 passed (49) 警告 0
# run2 EXIT=0       Tests  49 passed (49) 警告 0
# run3 EXIT=0       Tests  49 passed (49) 警告 0
```

## 4. 道具

`M52-16` が入れたものをそのまま使った（依存の追加なし）。`scc` 3.7.0 は `GOBIN=<scratchpad>/bin go install github.com/boyter/scc/v3@v3.7.0`、`fnlines.js` は `M52-RESEARCH-02` §1.4 を scratchpad へ逐語で写した。

## 5. 段 1——分割（`f7f9cce`）と前後の比較

### 5.1 切れ目（名前と形は推測で置いた＝§9.2）

すべて `web/src/features/punish/components/` に置いた。変更の履歴（RESEARCH-02 §2.3。`M43-09`〜`M43-15` ・`M48-03`）が集まる所で切った。

| ファイル | 中身（元の場所） | 変更の履歴が集まる所 |
|---|---|---|
| `PunishTree.tsx`（入口・パス ・export ・props の型は不変） | state の宣言（元の順）・`rootRef` ・2 つのフックの呼び出し ・開閉 ・隠すの小さなハンドラ ・部品へ渡す `view` ・2 つのセクション | — |
| `punishTreeHelpers.ts` | `moveLabel` ・`starterKey` ・`FoundReturnNode` ・`findReturnNode` ・`noteOrNull` ・`onActivateKey` ・`toggleClass` | 複数の部品で共有 |
| `punishTreeView.ts` | 部品へ渡す状態と操作の型 `PunishTreeView` | — |
| `JustRegisteredBadge.tsx` | `JustRegisteredBadge` をそのまま移した（export を付けた） | `M43-14` ・`M43-15` |
| `usePunishReturnFocus.ts` | 戻り先のフォーカスの `useEffect` 2 本（state は入口に残し、入口の同じ位置から呼ぶ） | `M43-14` ・`M43-15` |
| `usePunishTreeActions.ts` | mutation 6 種 ・`goNewCombo` ・`toggleVerdict` ・`doMaterialize` | `M43-09` ・`M43-12` ・`M43-13` |
| `PunishComboRow.tsx` | `renderCombo` → 部品 | `M43-09` ・`M43-10` |
| `PunishStarterRow.tsx` | `renderStarter` → 部品 `PunishStarterRow` ＋ 中の見出し `PunishStarterHeader` | 始動技ノード |
| `PunishCandidatesSection.tsx` | 反撃候補のセクション ＋ `tree.nodes.map` の関数 → `PunishOpponentRow` | 成立レーン |
| `PunishManualSection.tsx` | 自動判定できない相手技のセクション ＋ `manualReviewNodes.map` の関数 → `PunishManualRow` | `M43-15` |

- 分岐の書き順 ・既存のコメント（設計書の識別子を含む）は変えずに移した。新しい TSDoc に識別子は書いていない。
- render 関数を部品にしたので、`key` は呼び手の要素へ付け直した（DOM は golden で差 0）。
- 入口の本体で `toggleVerdict` の定義が開閉のハンドラより前（フックの中）へ移ったが、どちらも描画中に呼ばれない閉包であり順は観測できない。
- `t` ・`navigate` は、操作のフックへは入口から渡し、行の部品は自分で `useTranslation` ・`useNavigate` を呼ぶ（`JustRegisteredBadge` の既存の形）。

### 5.2 前後の比較（§4.3）

| # | 見るもの | 結果 |
|---|---|---|
| 1 | Vitest の全数 ・E2E の全数 ・`go test` の全数 ・段 0 の golden ・既存の常設の golden | §7 |
| 2 | `export` の名前と型 | `PunishTree` の名前 ・props の型は同じ（入口のファイルのパスも同じ）。新しい export は移し先のファイルの中だけ。呼び手 `PunishSearchPage.tsx` は変えていない |
| 3 | 移したコードを指す注記 | §5.4 |
| 4 | `scc` ・関数 ・部品ごとの行数 ・複雑度 ・行のカバレッジ | §5.3 |
| 6 | 守られていない分岐 | §3.2（足した 2 ・到達できない 1） |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0。`--dump` の差＝`VAL-C15` +1 ・`VAL-C17` +2 ・`VALWORD VAL-X` +1。**4 件とも段 0 の golden（fixture の課題のコードとシナリオ名）が持つ分**である（同ファイルの `grep -o` で 1 ・2 ・1）。分けたファイル群の識別子の多重集合は、基点の `PunishTree.tsx` と差 0（下の式） |
| 10 | 段 0 の golden | 差 0（段 1 の後の 49 passed。再生成していない） |
| — | className ・testid ・`t("…")` ・属性の多重集合 | 差 0（下の式） |

```bash
# 前＝git show 80477fb:web/src/features/punish/components/PunishTree.tsx ／ 後＝分けた 10 ファイルを cat した全体
grep -oE 'className=("[^"]*"|\{`[^`]*`\}|\{[^}]*\})' | sort | uniq -c
grep -oE 'data-testid=\{?["`][^"`]+["`]' | sort | uniq -c          # 前後とも 0
grep -oE '\bt\(["`][^"`]+["`]' | sort | uniq -c
grep -oE '(data-[a-z-]+|aria-[a-z]+|role|tabIndex)=' | sort | uniq -c
diff ms-before.txt ms-after.txt; echo "EXIT=$?"     # EXIT=0(93 行が一致)
# 識別子(M..-.. ・SM- ・CHANGE- ・VAL- ・DES-00N §)の多重集合も同じ形で diff → EXIT=0
```

### 5.3 複雑度 ・行数 ・行のカバレッジ（前 → 後）

**`scc`**（3.7.0。Lines / Code / Complexity）:

| ファイル | 前 | 後 |
|---|---|---|
| `PunishTree.tsx` | 862 / 768 / 97 | **137 / 113 / 4** |
| `PunishStarterRow.tsx` | — | 235 / 219 / 15 |
| `usePunishTreeActions.ts` | — | 162 / 126 / 5 |
| `PunishCandidatesSection.tsx` | — | 145 / 135 / 5 |
| `PunishComboRow.tsx` | — | 132 / 120 / 14 |
| `PunishManualSection.tsx` | — | 132 / 118 / 9 |
| `usePunishReturnFocus.ts` | — | 102 / 85 / 28 |
| `punishTreeHelpers.ts` | — | 69 / 54 / 17 |
| `punishTreeView.ts` | — | 32 / 26 / 0 |
| `JustRegisteredBadge.tsx` | — | 21 / 18 / 0 |
| 計 | 862 / 768 / 97 | 1,167 / 1,014 / 97 |

**関数 ・部品**（`fnlines.js`。行数 ・自身 / 内側込みの複雑度。20 行以上）:

| 前 | 行 | 複雑度 | 後 | 行 | 複雑度 |
|---|---|---|---|---|---|
| `PunishTree`（本体） | **734** | 4 / 67 | `PunishTree`（本体） | 122 | 2 / 9 |
| `renderStarter` | **260** | 12 / 25 | `PunishStarterRow` ／ `PunishStarterHeader` | 108 ／ 104（Phase C で注記を 2 行移して 106 ／ 106） | 5 / 6 ／ 8 / 8 |
| `renderCombo` | 93 | 12 / 13 | `PunishComboRow` | 109 | 12 / 13 |
| `tree.manualReviewNodes.map` の関数 | 88 | 2 / 7 | `PunishManualRow` | 93 | 2 / 7 |
| `tree.nodes.map` の関数 | 80 | 5 / 6 | `PunishOpponentRow` ／ `PunishCandidatesSection` | 85 ／ 44 | 5 / 6 ／ 3 / 3 |
| フォーカスの `useEffect` | 62 | 15 / 15 | 同（`usePunishReturnFocus` の中） | 62 | 15 / 15 |
| — | — | — | `usePunishReturnFocus` | 90 | 1 / 16 |
| — | — | — | `usePunishTreeActions` | 132 | 1 / 7 |
| `goNewCombo` ／ `doMaterialize` ／ `toggleVerdict` | 41 ／ 33 ／ 23 | 3 ／ 1 / 2 ／ 4 | 同（`usePunishTreeActions` の中） | 41 ／ 33 ／ 23 | 同 |
| `JustRegisteredBadge` | 16 | 1 | 同 | 16 | 1 |

⇒ **150 行超 ・自身の複雑度 30 超はどちらも 0**（前は本体 734 と `renderStarter` 260 の 2 つ）。

**行のカバレッジ**（`--coverage`）:

| 測ったもの | 前（基点の `PunishTree.tsx`） | 後（分けた 10 ファイル） |
|---|---|---|
| golden だけ | 行 100% ・分岐 99.37% ・関数 100%（§3.2 の 2 本を足した後） | 行 100% ・分岐 99.36% ・関数 100%（未通過＝`usePunishReturnFocus.ts:68`＝基点の 213 行と同じ腕） |
| 既存の 2 本（`PunishTree.test` ・`returnTarget`）だけ | 行 81.71% ・分岐 82.38% ・関数 69.33% | 行 84.31% ・分岐 82.27% ・関数 71.95% |

### 5.4 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 結果 |
|---|---|---|
| (1) 旧位置（`PunishTree.tsx:<行>` ・`PunishTree:<行>`） | `git grep -nE "PunishTree(\.tsx)?:[0-9]"` | 当たるのは `docs/progress/` ・`docs/handover/design-reports/` の歴史記録だけ（直さない） |
| (2) 前提の語 ／ (3) 素のファイル名の前後に移した関数名 | `git grep -nE "\b(renderStarter|renderCombo|goNewCombo|doMaterialize|findReturnNode|JustRegisteredBadge|onActivateKey|toggleClass|noteOrNull|starterKey|toggleVerdict|pendingFocus)\b"`（`components/` の外）と `git grep -n "PunishTree\.tsx"` | コードでは **`web/src/lib/theme-color-map.ts` の 2 か所**（103 行の `where` ・68 行の注記の部品名）＝**直した**。ほかは歴史記録（完了報告 ・レビュー ・設計伝達レポート ・指示書 ・閉じた followup）と、別の機能の同名の変数（`useFieldSequence.ts` の `pendingFocus`） |
| (4) `docs/design/` の `<pkg>/<file>` | `git grep -n "PunishTree" docs/design/` | **`docs/design/05-screen-design.md` 696 行**「(i) (ii) とも 探す側の `PunishTree.tsx` に同居している」——(i) 今だけ隠す の state は今も `PunishTree.tsx` に在るが、(ii) 採否のトグルは `usePunishTreeActions.ts`（要求）と `PunishStarterRow.tsx`（ボタン）へ移った。**設計卓へ回す**（設計伝達レポート §1） |

### 5.5 変更統計（`E-225`。`git diff --stat 80477fb`）

```
 .../punish/components/JustRegisteredBadge.tsx      |    21 +
 .../punish/components/PunishCandidatesSection.tsx  |   145 +
 .../features/punish/components/PunishComboRow.tsx  |   132 +
 .../punish/components/PunishManualSection.tsx      |   132 +
 .../punish/components/PunishStarterRow.tsx         |   235 +
 .../punish/components/PunishTree.golden.test.tsx   |   871 +
 web/src/features/punish/components/PunishTree.tsx  |   821 +-
 .../punish/components/punishTreeHelpers.ts         |    69 +
 .../features/punish/components/punishTreeView.ts   |    32 +
 .../components/testdata/punish-tree.golden.json    | 27192 +++++++++++++++++++
 .../punish/components/usePunishReturnFocus.ts      |   102 +
 .../punish/components/usePunishTreeActions.ts      |   162 +
 web/src/lib/theme-color-map.ts                     |     4 +-
 13 files changed, 29143 insertions(+), 775 deletions(-)
```

（Phase C より前の時点。）新規のつもりのファイル 11 本は、すべて `+` だけ（作る前に `ls` で同名が無いことを確かめた）。deletions があるのは書き換えた `PunishTree.tsx` と `theme-color-map.ts` の 2 本だけ。期待値の JSON は 1.3 MB（`M52-16` の期待値は 1.6 MB）。

## 6. 破壊確認（§4.4。段 1 の後のコードで。1 か所ずつ壊し、HEAD の版から戻した）

| # | 壊し方 | 型検査 | 結果 |
|---|---|---|---|
| 1 | **呼ぶ順の入れ替え**：入口が決める 2 つのセクションの順を入れ替えた | EXIT=0 | **赤 46 本**（golden） |
| 2 | 呼ぶ順の入れ替え：入口が呼ぶ 2 つのフック（`usePunishReturnFocus` ／ `usePunishTreeActions`）の順を入れ替えた | EXIT=0 | **素通り＝原理的に観測できない**（どちらのフックも描画中に外へ何も出さず、effect も互いの値を読まない） |
| 3 | **切り出した部品の分岐**：`PunishComboRow` の採用 ／ 解除の三項の条件を反転（`combo.adopted` → `!combo.adopted`） | EXIT=0 | **赤 7 本**（golden 5 ・既存 2） |
| 4 | **切り出したフックの分岐**：`usePunishReturnFocus` の「取り直し中は待つ」（`if (!refreshing)`）を落とした | EXIT=0 | **赤 3 本**（golden 2 ・既存 1） |

（三項の 2 つの腕を入れ替える案を先に試したが、型の誤り〔tsc EXIT=2〕になったので #3 の形へ替えた＝`E-884`。）

赤の出力（抜粋。`toEqual` の差分の行。期待値 `-` ／ 実際 `+`）:

```
# #3 採用: 採用 ・採用の解除 ・もう一方のタブの採用済みを押す
-         "method": "POST",
+         "method": "DELETE",
-       {
-         "ev": "toast.success",
-         "message": "確定反撃に採用しました",
# #4 戻り先: 取り直し中は待ち、取り直したツリーに現れたらフォーカス
-       "                <li tabindex=\"-1\" data-punish-combo-id=\"209\" focused>",
+       "                <li tabindex=\"-1\" data-punish-combo-id=\"209\">",
-     "effects": [
-       {
-         "ev": "scrollIntoView",
```

赤の理由はどれも、`build failed` ・型の誤り ・観測できない性質（キーの並び等）ではなく、外へ出した要求 ・DOM ・フォーカスの違いである。各回の後に HEAD の版から戻した：

```bash
git status --short
# (出力なし)
```

## 7. テスト（段 (ii)）

段 (ii) の前に `cd web && pnpm install --frozen-lockfile`（EXIT=0）。E2E の全数を裏で回している間は `pnpm build` を含むターゲットを回していない（Vitest の全数は E2E の後に回した）。

```bash
make test-go-debug > go.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" go.txt; grep -cE "^ok " go.txt; grep -cE "^FAIL" go.txt
# EXIT=0
# 0
# 73
# 0
```

```bash
make test-web > web.txt 2>&1; echo "EXIT=$?"; grep -E "Test Files|Tests " web.txt
# EXIT=0
#  Test Files  303 passed (303)
#       Tests  4284 passed (4284)        （前 302 / 4,235 → +1 ファイル ・+49 本＝段 0 の golden）
```

```bash
make e2e > e2e.txt 2>&1; echo "EXIT=$?"; grep -cE "✘" e2e.txt; grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped)" e2e.txt
# EXIT=0
# 0
#   595 passed (11.7m)
# /punish/search を含む 14 spec（m18-02 ・m18-03c ・m31-02-character-picker-drag ・m43-05 ・m43-10 ・m43-12 ・
#   m43-13 ・m43-14 ・m43-15 ・m44-05 ・m48-08 ・m50-03 ・m50-06 ・m51-02b）の ✓ 行 124
```

- 既存の常設の golden（`M52-06`〜`M52-16`）は上の Go ・Vitest の全数に含まれ、緑。
- 段 0 の golden は段 1 の後も 49 passed（差 0）。

## 8. 判断したこと ・推測で進めた点 ・段 0 で固定した怪しい振る舞い

### 8.1 判断したこと

- **部品へ渡す状態を 1 つの型 `PunishTreeView` にまとめた。** 案＝(a) 部品ごとに要る props を並べる ／ (b) 1 つの型で渡す ／ (c) React の context。(a) は 4 段の木を通して 15 前後の props を各段で並べ直すことになり、どれを渡し忘れたかが型でしか分からない。(c) は描画の木に provider が増え、テストの組み立ても変わる。**(b) は入口の state を 1 か所で持つ今の形をそのまま写せる**ので選んだ。
- **戻り先のフォーカスの state（`pendingFocus`）は入口に残し、effect だけフックへ移した。** state の初期値が他の state（開閉 ・札）と同じ `findReturnNode(tree, returnTarget)` から決まり、宣言の順を変えないためである。
- **既存のテスト 3 本は直していない。** どれも `./PunishTree` だけを import し、`vi.mock` を持たない。

### 8.2 推測で進めた点（§9.2）

- 推測: 部品 ・フック ・ファイルの名前（§5.1）と、golden のシナリオの名前と形は推測で置いた。
- 推測: golden で GET（子の部品の別名の取得）を積まないのは、本部品が外へ出すものではないと判断したため。別名の描画（どちらのキャラの id で引いたか）は DOM で見ている。

### 8.3 段 0 で固定した怪しい振る舞い（直していない）

1. **戻り先のフォーカスの effect は、相手技 ・始動技の開閉を依存に持たない。** 保存して戻り、取り直しを待っている間に利用者が相手技を閉じると、取り直したツリーが届いても行が DOM に無いので待ち続ける。**開き直しただけでは探し直さず、次に依存（ツリー ・取り直しの状態 ・変換済みの畳み）が変わったとき**（例＝次の取り直し）に、利用者の操作と無関係に行へスクロール ・フォーカスする。シナリオ「戻り先: 待っている間に相手技を閉じたら、開き直しただけでは探し直さず、次の取り直しでフォーカス」で凍結した。
2. **pruning ・採否 ・採用の解除の失敗は画面に何も出ない**（`onError` が無い。採用 ・変換の失敗はトーストで理由を出す）。シナリオ「pruning: 失敗してもトーストは出さない」で凍結した。

（参考・怪しくないと判断したもの：「今登録しました」の札はコンボの id だけで決まるので、同じコンボが別の相手技の手動確認ノードにも出ていれば、そこにも札が付く。注記「同じコンボが複数の相手技に出うる」と同じ前提であり、フォーカスは目印の相手技の中だけで探す。）

## 9. 設計伝達レポートへ渡すもの（§7.4）

設計伝達レポートに書く（§11.3 にパス）。§1＝前後の数 ・golden の差 ・多重集合の差 ・§8.3 ・`M52-overview` §6 の常設の golden の表の行の原稿 ・設計書の行（§5.4 (4)）。§4＝`M52-overview` §5.2 の型に足すこと。

## 10. ■ 併せて更新が要るもの

- **CHANGE 番号**: 消費なし（振る舞いを変えない）。
- **マイグレ連番**: 消費なし。
- **版を上げた文書**: なし。
- **`M52-overview` §6 の常設の golden の表**: 行を足すのは設計卓（受理の手番。原稿は設計伝達レポート §1）。
- **`docs/design/05-screen-design.md` 696 行**: 設計卓が直す（§5.4 (4)）。
- **`docs-map.md` ・`code-facts.md`**: 再生成しない（`D-979`。設計卓が行う）。
- **`progress-log.md` の索引行**: 足す（実施の状態は §11.3）。

## 11. Phase B〜D（レビュー ・取り込み ・記録）

### 11.1 Phase B（レビュー）

この会話の文脈を引き継がない別のエージェント（fork ではない）がレビューした。報告書＝`docs/progress/m52-21-review.md`。**高 0 ・中 2 ・低 7 ＝ 全 9 件**。往復 1 回（再レビューなし）。

### 11.2 Phase C（取り込み・自動トリアージ）

採否と理由の全文はレビュー報告書の末尾「取り込み結果（自動トリアージ）」。**採用 8 ・不採用 1（低-1）。「高」の不採用 0 件。**

| ID | 採否 | 要旨 |
|---|---|---|
| 中-1 | 採用 | 常設の検査の全数の EXIT= を §11.3 に貼った |
| 中-2 | 採用 | 範囲外のコメント `lockedLead.ts:41` を直した。同じ型を `git grep -nE "\bPunishTree\b"` で拾い直し、`RecipeText.tsx:59` も直した（`b24b117`）。★§5.4 の走査は拡張子つきのファイル名だけを拾い、部品名だけの言及を拾っていなかった |
| 低-1 | 不採用 | 置き場は開発者が §9.4-1 (a) で選んだ。分けた 4 ファイルは結果ツリーの部品だけが使う |
| 低-2 | 採用 | golden の `scrollIntoView` の後片付けを `finally` へ（期待値は不変） |
| 低-3 | 採用 | 「7 部品」→ 8。段 0 のコミットメッセージの数の誤りは §1 に書いた |
| 低-4 | 採用 | 49 本の版の 3 回を §3.4 に貼った |
| 低-5 | 採用 | 「注: 採否は…」を `PunishStarterHeader` へ移した |
| 低-6 | 採用 | 設計伝達レポート §1-3 に `DES-005` 696 行を載せた |
| 低-7 | 採用 | props 名 `starterKeyValue` → `rowKey` |

取り込みの後: `tsc` EXIT=0 ・punish ほか関係する Vitest 372 passed ・golden 3 回とも 49 passed ・期待値の JSON の差 0 ・`--dump` は段 1 の時点と差 0 ・import の順 EXIT=0。

### 11.3 Phase D（記録）と常設の検査

- 設計伝達レポート＝`docs/handover/design-reports/20261108-m52-21-design-exceptions.md`
- `docs/progress/progress-log.md` の末尾へ索引行を追記した。

完了報告 ・レビュー報告書 ・設計伝達レポート ・索引行を書き終えた後に回した（リリース系 5 本＝`check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-manual-images.sh` ・`check-dist-readme.sh` ・`check-release-version.sh` は除く）:

```bash
for c in check-artifact-integrity check-browser-storage-keys check-change-number-sync check-code-doc-refs \
  check-completion-report-md-emphasis check-derived-docs check-doc-inventory check-doc-refs check-enum-sync \
  check-followup-backlog check-go-test-count1 check-import-order check-instruction-format check-md-emphasis \
  check-migration-license check-playbook-index check-progress-log-index check-public-snapshot \
  check-stop-discipline check-third-party-attribution check-ui-japanese-literals; do
  bash scripts/$c.sh > chk-$c.txt 2>&1; echo "$c EXIT=$?"; done
# 21 本とも EXIT=0（check-artifact-integrity を 1 本目に回した）
#   check-progress-log-index は報告を書く前の 1 回目も EXIT=0 だったが、完了報告を作った時点で赤
#    （索引行が無い）になり、索引行を足した後の本回で EXIT=0
#   check-doc-inventory＝「型に無いファイルなし」（情報提供 ・EXIT=0）
#   check-derived-docs は code-facts ・docs-map ・retrospective-digest の陳腐化疑いを出す
#    （情報提供 ・EXIT=0。再生成は設計卓＝D-979）
```

```bash
bash scripts/check-md-emphasis.sh <この手番で作ったファイル>   # D-761
# docs/progress/M52-21-completion-report.md                        EXIT=0  検出: 0 行
# docs/progress/m52-21-review.md                                   EXIT=0  検出: 0 行
# docs/handover/design-reports/20261108-m52-21-design-exceptions.md EXIT=0  検出: 0 行
```

停止規律で未解消のまま止めた項目＝なし（レビュー報告書の「未解消のまま停止した項目」も「なし」）。

開発者の手動確認＝**2026-11-08 に受領・問題なし**（`/punish/search` で、3 階層の見た目 ・キーボードの開閉 ・新規登録から戻ったときのスクロールとフォーカスと札 ・手動確認レーンの「登録して採用」の戻り先 ・採用 ／ 変換 ／ 今だけ隠す の操作）。
