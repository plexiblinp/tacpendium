# M52-17 完了報告——TS の波 2：`ComboEditorBasicFields.tsx` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-17-split-combo-editor-basic-fields.md` v1.0.0 |
| ブランチ | `claude/determined-turing-oas1e3`（main ・detached ではないため `git switch -c` は打っていない） |
| 着手基点 | `80477fb`（Merge PR #444） |
| コミット | 段 0 `efd6be0` ／ 段 1 `7b49575` ／ 報告 ・取り込み ・記録は §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-08 |

---

## 1. 要約

- **段 0**＝描画の結果と外へ出したものの全体を凍結する golden（`ComboEditorBasicFields.golden.test.tsx`。**52 本＝シナリオ 51 ＋ 集合の一致 1**。期待値 `components/testdata/combo-editor-basic-fields.golden.json`）。必須の観点（キーボードの順送り ・言語 ・入力の検証とクランプ ・節の絞り込み）を覆う。**期待値は分ける前の実装で作り、prod を触る前にコミットした**（`efd6be0`）。
- **段 1**＝本体 1,265 行（自身の複雑度 20 ・内側込み 78）の部品を、**節の部品 4 ファイル ・欄の行 1 ・フック 4 ・手続き 1 ・型と表 2** へ分けた（`7b49575`）。**分けた後の最大は 130 行（`useStartPositionInput`）・自身の複雑度の最大は 9（`ComboEditorBasicFields`）**。（★初版は「10」と書いた＝`useBasicFieldsSections` を切り出す前の `scc` の値と取り違えた。レビュー 中-1 で是正）§5.2-8 の目安（150 行 ・30）を超えるものは 0。
- **段 0 の golden は段 1 の後も差 0**（期待値を再生成していない）。識別子（`--dump`）・className ・testid ・ロケールのキーの多重集合も前後で差 0。
- `scc`＝`ComboEditorBasicFields.tsx` 97 / 1,650 / 1,115 → **8 / 190 / 135**。TS の「Complexity 60 超 または Lines 600 超」の表から本ファイルは外れるが、**入れ替わりに `BasicInfoSection.tsx`（603 行）が Lines の条件で入る**。⇒ 本数は `M52-16` の後の **12 本 → 12 本**（RESEARCH-02 の 13 本から数えると 13 → 12 は `M52-16` の分である。§5.3 の注）。（★初版は「10 / 190 / 135」「13 本 → 12 本」と書いた＝レビュー 中-1 ・中-2 で是正）

## 1.1 Plan の承認（§9.4-1・開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-08）:

- §9.4-1 置き場＝「**(a) 新しいファイル（推奨）**」

その後、計画（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

| # | 確認 | 結果 |
|---|---|---|
| 1 | 作業ブランチ ・依存 ・`check-code-doc-refs.sh` | `claude/determined-turing-oas1e3` ／ `M52-16` はマージ済み（受理 `68d274f`）／ EXIT=0「どの種類もベースラインから増えていない」。`web/node_modules` に `@vitest/coverage-v8` が未導入だったため、最初に `pnpm install --frozen-lockfile`（EXIT=0。`+ @vitest/coverage-v8 4.1.12`） |
| 2 | `scc`（3.7.0。`GOBIN=<scratchpad>/bin go install github.com/boyter/scc/v3@v3.7.0`） | **97 / 1,650 / 1,115**（RESEARCH-02 §2.1 と一致。`611c253..HEAD` でこのファイルを変えたコミットは 0） |
| 2 | 関数 ・部品（`fnlines.js`。RESEARCH-02 §1.4 から逐語で写した） | §5.3 の「前」の表（RESEARCH-02 §2.2 と一致） |
| 3 | golden のシナリオ | §3.1 |
| 4 | 切れ目の案 | §5.1（Plan のとおり。1 点だけ足した＝§5.1 の注） |
| 5 | `--dump` の前 ・多重集合の前 | `--dump` 830 行 ／ className 40 ・testid ・testIdPrefix 42 ・ロケールのキー 90（式は §5.2） |
| 6 | 段 (ii) の基準値（何も変える前に採った） | Vitest 302 ファイル ・4,235 本 EXIT=0 ／ `go test -count=1 ./...` EXIT=0（`ok` 72 行 ・FAIL 0）／ `make test-go-debug` EXIT=0（`ok` 73 行 ・FAIL 0）／ `make e2e` EXIT=0 **595 passed**（10.2m）・`✘` 0 |

**読んだ設計書の節**＝`DES-005` §5.7（見出しを `grep` で確かめた＝784 行。CHANGE-217 の as-built の差し替えの範囲）。

## 3. 段 0——安全網（prod を触る前にコミット `efd6be0`）

### 3.1 golden の形（§5.2-1〜6 を写した）

- **1 シナリオ＝操作の列。各手番の後に `{ step, dom, effects }` を 1 つ積む。**
  - `dom`＝`document.body` を木の順に 1 行ずつ（確認ダイアログ ・タグの候補は Portal で body 直下へ出るため）。タグ ・`data-testid` ・`type` ・`role` ・`aria-label` ・`aria-checked` ・`aria-pressed` ・`aria-expanded` ・`aria-selected` ・`aria-multiselectable` ・`data-state` ・`data-seq-section` ・`data-seq-stop` ・`data-seq-open-on-arrival` ・`data-option-index` ・`tabindex` ・`title` ・`placeholder` ・`min` ・`max` ・`step` ・`maxlength` ・`rows` ・`for` ・`lang` ・入力の値 ／ checked ・`option` の selected ・disabled ・focus と、自身の文言。**className は持たない。** Radix が振る id は描画の回数で変わるため持たない。`svg` の中身は持たない。
  - `effects`＝**1 本の列に呼ぶ順で**：`onChange` に渡した次の値（キーを並べた形。配列の順はそのまま＝起き攻め ・タグの並びは保存される値の一部）・`onSequenceEnd` ・`onCreateTag` ・`tagApi.list` の引数 ・キー入力の既定動作を止めたか（`fireEvent.keyDown` の返り値）。
- **包み**＝本部品は制御部品なので、包みが `useState` で value を持ち、`onChange` を受けたら反映する（親の `ComboEditor` と同じ形）。`tagApi` は `vi.mock` で決まった fixture を返す（状態タグ 3 ・通常のタグ 2）。読み込み中のシナリオでは返さない。
- 比較は `toEqual` で丸ごと。期待値の更新＝`cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/combo/components/ComboEditorBasicFields.golden.test.tsx`。38,276 行 ・2.7 MB。
- 言語＝`react-i18next` をスタブにせず `@/lib/i18n` を読み、シナリオごとに `i18n.changeLanguage`。en は `en-all-sections` ・`en-custom-states` ・`en-oki-confirm` ・`en-basic-and-memo` の 4 本（＋ ja 47 本）。
- キーボード＝本部品は独自のキー処理を持つ（`useFieldSequence` の Enter ・↓ ・↑、`OptionButtonGroup` の数字キー、`blockNonNumericKeys`）。`fireEvent.keyDown` で 8 本、`user-event` のネイティブ操作（クリック ・打鍵 ・Tab ・Shift+Tab ・clear）で 1 本（`keyboard-native-user-event`）。
- **★落ち着かせ方に 1 つ足した**（§5.2-5 からの追加）＝`act(setTimeout 0)` ×5 の後に **1 フレーム（`requestAnimationFrame`）待ち、もう一度 ×5**。順送りでタグ欄へ着くと、`useFieldSequence` が候補を開いた次のフレームでフォーカスを開くボタンへ戻す。jsdom のフレームは約 16ms のタイマーで、×5 だけでは **3 回に 1 回届かず**、フォーカスの行が揺れた（初版の 3 回で 1 回赤＝`keyboard-memo-not-claimed-and-tag-opens`）。足した後は 6 回連続で緑。
- **シナリオ（51）**＝節の絞り込み（全節 ・定義あり ・`basic`＋`memo` ・`customStates` ・定義 0 件 ・`oki` ・`links` ・空 ・仮登録とトグル ・節の開閉）／ 数値の欄（入力 ・クランプ ・`1.3` ・負の小数 ・既定動作を止めるキー 15 種 ・必須の印）／ 始動位置（区分 ・同じ区分の押し直し ・方式の切り替え ・マス数 ・パーセント ・空で離れる ・旧データの食い違い）／ 運び量 ／ 状況（相手の状態 ・ヒット種別 ・持続当て ・相手の大きさ ・旧データの空 ・固定の理由）／ キャラ固有状態（flag ・①② ・min 1 ・旧スカラ ・選択肢 ・single_value ・min なし ・ラベルの無い選択肢 ・min > max ・キー）／ 起き攻め（トグルと DR 版の連動 ・「調べた」の確認の取消 ・確定 ・既存の値）／ メモ（マイコンボの状態 ・状態タグの欠け ・読み込み中 ・タグの選択と新規登録 ・登録なし ・メモ）／ リンク ／ キーボード 8 本 ／ en 4 本。

### 3.2 通っていない分岐の処遇の表（`--coverage` で実測。分ける前の実装 ・`ComboEditorBasicFields.test.tsx` ＋ golden）

段 0 の初版（シナリオ 47）の直後に測った値＝**行 186/186 ・分岐 146/158**。通っていない腕 12 のうち 5 は到達できたので足した。

| 行（基点） | 分岐 | 処遇 | 理由 |
|---|---|---|---|
| 511 ・539 ・1115 | `def.value_definition?.min ?? 0` の右 | **足した**（`custom-no-min-and-unlabeled-options`） | min を持たない int の定義で到達できる |
| 601 | `if (tagId !== undefined)` の偽 | **足した**（`memo-status-tag-missing`） | DB に状態タグが 1 つ欠けていると到達できる |
| 1122 | `optionLabelFor(…) ?? String(o.value)` の右 | **足した**（`custom-no-min-and-unlabeled-options`） | ラベルを持たない選択肢で到達できる |
| 340 | `representativeMassOf(band) ?? ""` の右 | **到達できない** | 区分のボタンが渡す値は 7 区分のコードだけ（空は直前の早期 return が受ける） |
| 352 | `positionFromMass(…) ?? value.position` の右 | **到達できない** | マス数の欄は `clampNumericString` で 0〜160 に丸まり、空は 3 項の左が受ける |
| 395 | 表示の区分の `?? value.position` の右 | **到達できない** | 同上（画面）＋ DB の CHECK が 0〜160（読み込む値も域内） |
| 518 ・546 | `if (!Number.isFinite(n)) return` の真 | **到達できない** | 数値の欄の `onChange` は空か有限の数の文字列、選択肢は `String(数)` しか渡さない |
| 571 | `openSections[key] ?? true` の右 | **到達できない** | 開閉の state は 5 節すべてのキーで初期化され、渡すキーは `ALL_BASIC_FIELDS_SECTIONS` から来る |
| 1367 | `if (!spec) return` の真 | **到達できない** | トグルの値は同じ `specs` から作った選択肢しか来ない |

足した後＝**行 186/186（100%）・分岐 151/158（95.6%）・関数 80/80**。残る 7 つは上の「到達できない」。

### 3.3 呼ぶ順の入れ替え（段 1 の前・基点の実装で。`M52-overview` §4-10 ・§4-11）

1 か所ずつ書き換えて golden を回し、scratchpad の控えから `cp` で戻した（`cmp` で同一を確認。`git status --short` は golden のテストと `testdata/` の 2 行だけ＝当時は未コミット）。最後の表は最終の golden（52 本）で取り直したもの。

| # | 入れ替え | 結果 | 判定 |
|---|---|---|---|
| 1 | `toggleOki` の `[...rest, spec, paired]` → `[paired, spec]` | **赤 3 本** | 観測できる（配列の順） |
| 2 | `toggleOki` の `onChange` で `...value` を末尾へ | **赤 5 本** | 観測できる |
| 3 | マイコンボの状態タグを `push` → `unshift` | **赤 2 本** | 観測できる（タグの並び） |
| 4 | `setPositionBand` の不問の早期 return を `keepsMass` の後へ | 緑 | **原理的に観測できない**（不問なら `keepsMass` は必ず偽〔`positionFromMass` は空を返さない〕、`representativeMassOf("")` は null で、どの入力でも同じ値になる）。`E-872` |
| 5 | `setPositionBand` の `...value` を末尾へ | **赤 2 本** | 観測できる |
| 6 | `setIntField` の min ・max のクランプの順 | 初版は**緑** → **入力を足して赤 1 本** | min ≤ max の定義では結果が同じ。**min > max の定義（データとしては誤り）だけで差が出る** ⇒ `custom-inverted-range` を足した（期待値は基点の実装で作った） |
| 7 | `set` の `...value` を末尾へ | **赤 24 本** | 観測できる |
| 8 | JSX の節の並び basic ↔ customStates | **赤 3 本** | 観測できる |
| 9 | JSX のヒット種別 ↔ 持続当て | **赤 22 本** | 観測できる |
| 10 | フック `useMyComboStatusTags` を `useFieldSequence` の前へ | 緑 | **golden はフックの呼ぶ順を記録しない**（互いの結果を読まない別のフック。描画 ・外へ出す値は変わらない） |
| 11 | `setCustomState` の削除と代入（undefined も代入してから消す） | 緑 | **原理的に観測できない**（どの入力でも同じ値） |

`build-errs`（`error TS` ・`SyntaxError` ・`Transform failed` ・`build failed`）は 11 本とも 0。

最終の 11 本を回した直後の `git status --short`（逐語。当時は段 0 のテストが未コミット）:

```
?? web/src/features/combo/components/ComboEditorBasicFields.golden.test.tsx
?? web/src/features/combo/components/testdata/
```

あわせて `cmp <scratchpad の控え> web/src/features/combo/components/ComboEditorBasicFields.tsx` → 同一（出力 `SAME`）。

### 3.4 段 0 の 3 回（基点の実装）

```bash
pnpm exec vitest run src/features/combo/components/ComboEditorBasicFields.golden.test.tsx  # ×3
# run1 EXIT=0  Tests 52 passed (52)  warn=0
# run2 EXIT=0  Tests 52 passed (52)  warn=0
# run3 EXIT=0  Tests 52 passed (52)  warn=0
```

警告（`act` ・key ・stderr）は 0 行（`grep -ciE "warning|not wrapped in act|stderr"` → 0）。

## 4. 道具

新規の依存は 0（`@vitest/coverage-v8` 4.1.12 は `M52-16` が入れたもの）。

## 5. 段 1——分割（`7b49575`）と前後の比較

### 5.1 切れ目（名前と形は推測で置いた＝§9.2）

| 新しい単位 | 置き場 | 中身（書き順を変えずに移した） |
|---|---|---|
| `BasicFieldsValue` ・`BasicFieldsSection` ・`ALL_BASIC_FIELDS_SECTIONS` ・`SetBasicField`（型） | `features/combo/basicFieldsValue.ts` | 値の型 ・節の型 ・節の並び（注記ごと）。入口から同じ名前で再 export |
| 入力方式の表と型 ・キー定数 ・`FLAG_*` ・`STARTER_MEATY_OPTIONS` ・`mycomboStatusButtonOptions` ・`withUnspecifiedFirst` | `features/combo/basicFieldsOptions.ts` | 2 つ以上の部品が使う表（`export` を足しただけ） |
| `Field` | `components/BasicFieldsField.tsx` | そのまま（`export` を足しただけ） |
| `useStartPositionInput` | `hooks/useStartPositionInput.ts` | 区分 ・マス数 ・離れたときの補完 ・表示の区分 ・入力方式の state 2 つ |
| `useOkiFieldHandlers` | `hooks/useOkiFieldHandlers.ts` | 確認の state ・「調べた」の付け外し ・トグル |
| `useBasicFieldsSections` | `hooks/useBasicFieldsSections.ts` | 節の開閉の state ・描く節 ・順送りの結線（**Plan に無かった 1 点**。入口が 151 行で目安を 1 行超えたため、§5.2-10 のとおり state ごと移した） |
| `useMyComboStatusField` | `hooks/useMyComboStatusField.ts` | 状態タグのフック ・今の状態 ・変えたときの手続き |
| `createCustomStateHandlers` | `features/combo/customStateHandlers.ts` | キャラ固有状態の 4 手続き（state を持たないので `use` を付けない関数にした＝推測） |
| `BasicInfoSection` ＋ 内部の 5 部品 | `components/BasicInfoSection.tsx` | 結果と開始残量 ／ 始動位置 ／ 状況 ／ 運び量 ／ ドライブダメージと消費。群は Fragment で返す（DOM は不変） |
| `CustomStatesSection` ＋ 内部の 4 部品 | `components/CustomStatesSection.tsx` | 200 行の `map` の関数を flag ／ int の振り分け ／ 1 欄 ／ ①② へ。`key={def.code}` は `map` が返す要素へ移した |
| `OkiSection` ・`OkiAttackTypeGroup` ・`OkiVerifiedConfirmDialog` | `components/OkiSection.tsx` | 起き攻めの節と確認ダイアログ。`key={attackType}` は `map` が返す要素へ |
| `MemoSection` ・`LinksSection` | `components/MemoAndLinksSections.tsx` | マイコンボ ・タグ ・メモ ／ リンク 3 欄 |
| `ComboEditorBasicFields`（残り） | 元のファイル（パス不変） | Props ・`set` ・`requirementFor` ・フックの組み立て ・節の並び ・仮登録トグル ・再 export |

- **state とフックの呼ぶ順は入口の部品の中に残した**（`useState` ×2 → ×1 → 開閉 ×1 → `useFieldSequence` → `useMyComboStatusTags` → `useMemo`。元と同じ順）。**理由**＝`ComboEditor` はタブごとに別のインスタンスを描き `hidden` で隠すだけなので、子の部品へ state を移すと寿命の前提が増える。子の部品は props だけで描く。
- 切り出した部品は `useTranslation()` を自分で呼ぶ（入口は `t` を使わなくなったので呼ばない）。描画は変わらない（言語の切り替えでは購読しているすべての部品が描き直す）。
- **`export` は名前と型を変えていない**（`ComboEditorBasicFields` ・`BasicFieldsValue` ・`BasicFieldsSection` ・`ALL_BASIC_FIELDS_SECTIONS` ・`blockNonNumericKeys` ・`clampNumericString`）。`ComboEditor` の 3 本の `vi.mock("./ComboEditorBasicFields")` も既存のテストの import も **1 行も直していない**。
- 移すときは base の行の範囲をそのまま切り出して書き出した（scratchpad の生成スクリプト。字下げだけを整えた）。新しく書いた TSDoc ・コメントに識別子は書いていない（§4-8）。
- **置き場の判断の材料**（§9.4-1・`M-278`）＝コメントの中のサブの ID が節ごとに集まる（始動位置 `M37-01` ・`M38-01` ／ キャラ固有状態 `M16-07` ・`M27-02b` ・`M31-05` ／ 起き攻め `M16-03` ・`M27-02b` ・`M31-01` ／ 節の絞り込み `M44-03` は入口）。その境目で切った。

### 5.2 前後の比較（§4.3）

| # | 見るもの | 前 | 後 | 判定 |
|---|---|---|---|---|
| 1 | Vitest ・E2E ・`go test` ・golden | §2（基準値） | §7 | §7 |
| 2 | `export` の名前と型 | 上の 6 つ | 同じ（型 2 つは `export type { … }` の再 export。`ComboEditor.tsx` の `import type` はそのまま通る） | 同じ |
| 3 | 移したコードを指す注記 | — | §5.4 | 走査済み |
| 4 | `scc` ・関数 ・部品 ・行のカバレッジ | §5.3 | §5.3 | 表 |
| 6 | 守られていない分岐 | §3.2 | 段 1 で新しく到達可能になった分岐は無い（未通過の 7 腕が移った先に同じ数だけ残る） | — |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0 ／ `--dump` 830 行 | EXIT=0 ／ `diff` → **差 0** | 同じ |
| 10 | 段 0 の golden | 52/52 | **52/52（期待値を再生成していない。`git diff` で `testdata/` の差 0）** | 差 0 |
| — | className（`className=` の属性の式） | 40 | 40 ・`diff` → 差 0 | 同じ |
| — | testid（`data-testid=` ・`testIdPrefix=`。静的 ・テンプレートとも） | 42 | 42 ・`diff` → 差 0 | 同じ |
| — | ロケールのキー（`t("…")` ・`t(定数` ・キーの文字列 `"comboEditor.…"` 等） | 90 | 90 ・`diff` → 差 0 | 同じ |

多重集合の式（前は scratchpad へ写した基点のファイル、後は §5.1 の 13 ファイルを `cat` でまとめたもの）:

```bash
grep -oE 'className=("[^"]*"|\{`[^`]*`\}|\{[^}]*\})' <files> | sort
grep -oE 'data-testid=\{?["`][^"`]+["`]|testIdPrefix=\{?["`][^"`]+["`]' <files> | sort
grep -oE 't\(["`][^"`]+["`]|t\([A-Z_]+[^a-z]|"(comboEditor|common|help)\.[A-Za-z.]+"' <files> | sort
```

### 5.3 複雑度 ・行数 ・行のカバレッジ（前 → 後）

`scc` 3.7.0（Complexity / Lines / Code）:

| ファイル（`features/combo/` 以下） | 前 | 後 |
|---|---|---|
| `components/ComboEditorBasicFields.tsx` | 97 / 1,650 / 1,115 | **8 / 190 / 135** |
| `components/BasicInfoSection.tsx` | — | 7 / 603 / 477（取り込みの後。段 1 の時点は 601 / 475） |
| `components/CustomStatesSection.tsx` | — | 16 / 356 / 304 |
| `components/OkiSection.tsx` | — | 5 / 212 / 172（取り込みで字下げだけ変えた） |
| `components/MemoAndLinksSections.tsx` | — | 0 / 158 / 137 |
| `components/BasicFieldsField.tsx` | — | 1 / 71 / 33 |
| `hooks/useStartPositionInput.ts` | — | 14 / 146 / 59 |
| `hooks/useOkiFieldHandlers.ts` | — | 8 / 89 / 45 |
| `hooks/useBasicFieldsSections.ts` | — | 2 / 46 / 34 |
| `hooks/useMyComboStatusField.ts` | — | 6 / 33 / 24 |
| `customStateHandlers.ts` | — | 29 / 93 / 68 |
| `basicFieldsOptions.ts` | — | 1 / 129 / 49 |
| `basicFieldsValue.ts` | — | 0 / 83 / 45 |
| 合計 | 97 / 1,650 / 1,115 | **97** / 2,209 / 1,582（import ・props の受け渡し ・型で行が増えた。★初版は合計の複雑度を 99 と書いた＝レビュー 中-1） |

**★`BasicInfoSection.tsx` は 603 行**（段 1 の時点は 601 行。取り込みで注記を 2 行伸ばした）で、RESEARCH の表の条件「Lines 600 超」に当たる（複雑度 7）。⇒ 表の本数は `M52-16` の後の 12 本のまま（本ファイルの入れ替わり）。中の部品はどれも 105 行以下で、§5.2-8 の目安（関数 ・部品の単位）には当たらない。ファイルの長さの大半は移したコメント（設計の経緯）である。⇒ 設計伝達レポート §4 に書く（次の観測で表に載る）。

関数 ・部品（`fnlines.js`。行数 ・自身の複雑度 ・内側込み。10 行以上のもの）:

| 前 | 行数 | 自身 | 内側込み |
|---|---|---|---|
| `ComboEditorBasicFields`（本体） | 1,265 | 20 | 78 |
| `supportedStateDefs.map` の関数 | 200 | 16 | 20 |
| `OKI_ATTACK_TYPES.map` の関数 | 51 | 1 | 2 |
| `Field` | 55 | 4 | 4 |
| `setIntField` ・`setPositionBand` ・`toggleOki` ・`setSingleIntField` ・`readIntPair` | 24 ・22 ・21 ・17 ・10 | 8 ・5 ・4 ・8 ・5 | 同じ |

| 後 | 行数 | 自身 | 内側込み |
|---|---|---|---|
| `ComboEditorBasicFields` | 126 | 9 | 10 |
| `BasicInfoSection` ・`BasicResultAndStartGaugeFields` ・`BasicStartPositionField` ・`BasicSituationFields` ・`BasicCarryDistanceField` ・`BasicDriveDamageAndConsumedFields` | 83 ・105 ・95 ・105 ・61 ・84 | 2 ・3 ・3 ・3 ・2 ・1 | 同じ |
| `CustomStatesSection` ・`CustomStateFlagField` ・`CustomStateIntField` ・`CustomStateSingleIntField` ・`CustomStateIntPairField` | 54 ・47 ・54 ・53 ・91 | 1 ・2 ・7 ・5 ・4 | 2 ・3 ・10 ・5 ・4 |
| `OkiSection` ・`OkiAttackTypeGroup` ・`OkiVerifiedConfirmDialog` | 81 ・59 ・35 | 1 ・1 ・1 | 1 ・2 ・1 |
| `MemoSection` ・`LinksSection` ・`Field` | 82 ・59 ・55 | 1 ・1 ・4 | 同じ |
| `useStartPositionInput` ・`useOkiFieldHandlers` ・`useBasicFieldsSections` ・`useMyComboStatusField` ・`createCustomStateHandlers` | 130 ・75 ・34 ・22 ・77 | 3 ・1 ・2 ・1 ・1 | 11 ・6 ・3 ・5 ・20 |

**§5.2-8 の目安（150 行超 または 自身 30 超）に当たるもの＝0。** 最大は `useStartPositionInput` 130 行（大半は移した注記）・自身の複雑度 `ComboEditorBasicFields` 9 ／ `setIntField` 8。**★途中で 1 度外れた**＝入口が 151 行になり、節の開閉と順送りを `useBasicFieldsSections` へ state ごと移して 126 行にした。

行のカバレッジ（`ComboEditorBasicFields.test.tsx` ＋ golden。v8 の json から、文の始まりの行 ・分岐の腕を数えた）:

| ファイル | 前 | 後 |
|---|---|---|
| `ComboEditorBasicFields.tsx` | 行 186/186 ・分岐 151/158 | 行 17/17 ・分岐 18/18 |
| `BasicInfoSection.tsx` | — | 行 29/29 ・分岐 16/16 |
| `CustomStatesSection.tsx` | — | 行 44/44 ・分岐 38/38 |
| `OkiSection.tsx` | — | 行 21/21 ・**分岐 1/2**（未通過＝`if (!spec) return`。§3.2 の 1367 行が移った先） |
| `MemoAndLinksSections.tsx` ・`BasicFieldsField.tsx` | — | 行 11/11 ・分岐 0/0 ／ 行 1/1 ・分岐 6/6 |
| `useStartPositionInput.ts` | — | 行 18/18 ・**分岐 17/20**（未通過＝§3.2 の 340 ・352 ・395 行） |
| `useBasicFieldsSections.ts` | — | 行 8/8 ・**分岐 3/4**（未通過＝§3.2 の 571 行） |
| `customStateHandlers.ts` | — | 行 40/40 ・**分岐 36/38**（未通過＝§3.2 の 518 ・546 行） |
| `useOkiFieldHandlers.ts` ・`useMyComboStatusField.ts` | — | 行 19/19 ・分岐 10/10 ／ 行 13/13 ・分岐 6/6 |
| `basicFieldsOptions.ts` ・`basicFieldsValue.ts` | — | 行 13/13 ／ 行 1/1（分岐 0） |

分岐の腕の総数は前後とも **158**、未通過は前後とも同じ 7 つ。

### 5.4 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 結果 |
|---|---|---|
| (1) 旧位置 `ComboEditorBasicFields.tsx:<行>` | リポジトリ全体を `grep` | コード ・テスト ・spec に 0 件。`docs/` の歴史記録（CHANGE ・設計伝達レポート ・followup 等 10 ファイル）と `docs/design/testid-convention.md` 115 行＝書き換えない（後者は (4)） |
| (2) 前提の語（`toggleOki` ・`setPositionBand` ・`setIntField` ・`readIntPair` ・`withUnspecifiedFirst` ・`mycomboStatusButtonOptions` ・`fillStartPositionMassOnBlur` ・`requestOkiVerifiedChange` ほか） | `web/src` ・`web/e2e` ・`internal` ・`cmd` ・`scripts` | 分けたファイルの外に 6 件。どれも今も正しい（`combo-list.ts` 120 ・`ComboEditor.tsx` 1611 ・`labels.ts` 145 は `withUnspecifiedFirst` の振る舞いの歴史 ／ `MassPercentInput.convention.test.ts` 45 は禁止語の表 ／ `m37-05` の spec 100 は補完の仕組みの名前） |
| (3) 素のファイル名の前後 | 同上で `ComboEditorBasicFields` | **5 件を直した**＝`constants/position.ts` 22（UI の在り処＝`BasicInfoSection.tsx` ・`useStartPositionInput.ts`）／ `constants/field-requirement.ts` 50（凡例のキーを引くのは `BasicInfoSection`）／ `constants/oki.ts` 102 ・131（起き攻めの欄は `OkiSection`）／ `MassPercentInput.tsx` 28（方式の state と描画の在り処）／ `e2e/m15-01-metadata-testid.spec.ts` 15（testid の源）。残り＝`numericInput.ts` 5 ・9（切り出し元の歴史 ・入口は今も import して再 export する＝正しい）・`ComboEditor.tsx` 359（節の描画と同じ判定＝入口が呼ぶ）・テストの名前を指す注記（`MassPercentInput.test.tsx` ・`.convention.test.ts` ・`schema.test.ts` ・`m27-02b` の spec ・`m31_01_c11_population_test.go`＝テストのファイルは動いていない） |
| (4) `docs/design/` の `<pkg>/<file>` | `grep -rn "ComboEditorBasicFields\|combo/components" docs/design` | **`docs/design/testid-convention.md` 90〜94 行**（`combo-editor-custom-state-{code}` ・`-draft-checkbox` ・`-image-path` ・`-link` ・`-video-path` の置き場の列）と 115 行（実測の行番号）。**設計書は直さない**（設計伝達レポート §1 に行を書く） |

**移したコメントの中で、指す先が変わった 4 か所は同じ手番で直した**（行は段 1 の後）＝`useStartPositionInput.ts`「下の JSX で `onBlur` を渡さない」→「描画の側（BasicInfoSection の運び量の欄）で」／ `useOkiFieldHandlers.ts`「（下記トグル）」→「（起き攻めの節の見出しの「調べた」トグル）」／ `BasicInfoSection.tsx`「（下記）」→「（OkiSection）」／ 同「始動残量（上記）」→「始動残量（同じ節の上の欄）」。その他の「下の ・上の ・ここ」は、同じファイルの中か画面の並びを指していて今も正しい（`grep` で全件を読んだ）。

### 5.5 変更統計（`E-225`。`git diff --stat 80477fb`。段 1 の後）

```
 web/e2e/m15-01-metadata-testid.spec.ts             |     2 +-
 web/src/constants/field-requirement.ts             |     2 +-
 web/src/constants/oki.ts                           |     4 +-
 web/src/constants/position.ts                      |     3 +-
 web/src/features/combo/basicFieldsOptions.ts       |   129 +
 web/src/features/combo/basicFieldsValue.ts         |    83 +
 .../features/combo/components/BasicFieldsField.tsx |    71 +
 .../features/combo/components/BasicInfoSection.tsx |   601 +
 .../ComboEditorBasicFields.golden.test.tsx         |  1064 +
 .../combo/components/ComboEditorBasicFields.tsx    |  1588 +-
 .../combo/components/CustomStatesSection.tsx       |   356 +
 .../features/combo/components/MassPercentInput.tsx |     3 +-
 .../combo/components/MemoAndLinksSections.tsx      |   158 +
 web/src/features/combo/components/OkiSection.tsx   |   212 +
 .../testdata/combo-editor-basic-fields.golden.json | 38276 +++++++++++++++++++
 web/src/features/combo/customStateHandlers.ts      |    93 +
 .../features/combo/hooks/useBasicFieldsSections.ts |    46 +
 .../features/combo/hooks/useMyComboStatusField.ts  |    33 +
 .../features/combo/hooks/useOkiFieldHandlers.ts    |    89 +
 .../features/combo/hooks/useStartPositionInput.ts  |   146 +
 20 files changed, 41429 insertions(+), 1530 deletions(-)
```

**新規のファイル 14 本はすべて `+` だけ**（deletions を持つのは既存の 6 本だけ＝入口 ・注記 5）。

## 6. 破壊確認（指示書 §4.4。段 1 の後のコードで。1 か所ずつ壊し、scratchpad の控えから `cp` で戻した）

| # | 壊したもの | 結果（`ComboEditorBasicFields.golden.test.tsx` ＋ `ComboEditorBasicFields.test.tsx`） |
|---|---|---|
| 1 | **分けた後に親が決める順**＝入口の節の並び basic ↔ customStates | EXIT=1 ・**3 failed** / 213（`all-sections-with-defs` ・`collapse-sections` ・`en-all-sections`） |
| 2 | **分けた後に親が決める順**＝`BasicInfoSection` の中の 状況 ↔ 運び量 | EXIT=1 ・**22 failed** / 213（基本情報の節を描く golden のシナリオ） |
| 3 | 切り出したフックの分岐＝`useStartPositionInput` の `keepsMass` を常に偽 | EXIT=1 ・**2 failed**（既存「★同じ区分を押し直しても、域内のマス数は代表値で潰されない」・golden `position-band-keeps-mass`） |
| 4 | 切り出した部品の分岐＝`CustomStateIntField` の single_value の振り分けを外す | EXIT=1 ・**9 failed**（golden のキャラ固有状態のシナリオ） |

4 本とも **`error TS` ・`SyntaxError` ・`Transform failed` ・`build failed` の行は 0**（赤は比較の失敗）。差の抜粋（golden の差分の先頭。`+` が壊した後）：

```
# 1（節の並び）: キャラ固有状態の節が基本情報の節より前に出る
+       "      <div data-seq-section=\"customStates\">",
+       "        <section data-testid=\"combo-editor-custom-states-section\">",
# 2（状況 ↔ 運び量）: 運び量の欄が状況の欄より前に出る
+       "                <label> 運び量",
# 3（keepsMass）: 域内のマス数が代表値で潰れる
-           "startPositionMass": "85",
+           "startPositionMass": "80",
# 4（single_value の振り分け）: 1 欄の状態が ①② の 2 欄で描かれる
-       "                  <input data-testid=\"combo-editor-custom-state-single_level-value\" type=\"number\" min=\"0\" max=\"3\" value=\"\">",
+       "                  <input data-testid=\"combo-editor-custom-state-single_level-start\" type=\"number\" min=\"0\" max=\"3\" value=\"\">",
```

戻した後に `cmp` で 4 ファイルとも控えと同一（出力 `… restored` ×4）。そのときの `git status --short`（逐語。段 1 は未コミット＝壊した跡ではない。この後に段 1 をコミットした）:

```
 M web/e2e/m15-01-metadata-testid.spec.ts
 M web/src/constants/field-requirement.ts
 M web/src/constants/oki.ts
 M web/src/constants/position.ts
 M web/src/features/combo/components/ComboEditorBasicFields.tsx
 M web/src/features/combo/components/MassPercentInput.tsx
?? web/src/features/combo/basicFieldsOptions.ts
?? web/src/features/combo/basicFieldsValue.ts
?? web/src/features/combo/components/BasicFieldsField.tsx
?? web/src/features/combo/components/BasicInfoSection.tsx
?? web/src/features/combo/components/CustomStatesSection.tsx
?? web/src/features/combo/components/MemoAndLinksSections.tsx
?? web/src/features/combo/components/OkiSection.tsx
?? web/src/features/combo/customStateHandlers.ts
?? web/src/features/combo/hooks/useBasicFieldsSections.ts
?? web/src/features/combo/hooks/useMyComboStatusField.ts
?? web/src/features/combo/hooks/useOkiFieldHandlers.ts
?? web/src/features/combo/hooks/useStartPositionInput.ts
```

（★初版は様子を文で書いただけで出力を貼っていなかった＝レビュー 中-3 で是正）

## 7. テスト（段 (ii)）

段 1（`7b49575`）の後に、出力を全量ファイルへ落として回した（パイプで切っていない）。

```bash
S=<scratchpad>
(cd web && pnpm install --frozen-lockfile > $S/install-after.txt 2>&1; echo "EXIT=$?")   # EXIT=0
go test -count=1 ./... > $S/go-after.txt 2>&1; echo "EXIT=$?"                             # EXIT=0
grep -cE "^(--- FAIL|FAIL)" $S/go-after.txt                                               # 0（ok 72 行）
make test-go-debug > $S/godebug-after.txt 2>&1; echo "EXIT=$?"                            # EXIT=0
grep -cE "^(--- FAIL|FAIL)" $S/godebug-after.txt                                          # 0（ok 73 行）
make test-web > $S/web-after.txt 2>&1; echo "EXIT=$?"                                     # EXIT=0
#  Test Files  303 passed (303)
#       Tests  4287 passed (4287)        （前 302 / 4,235 → +1 ファイル ・+52 本＝golden）
(cd web && pnpm build > $S/build-after.txt 2>&1; echo "EXIT=$?")                          # EXIT=0
(cd web && pnpm lint > $S/lint-after.txt 2>&1; echo "EXIT=$?")                            # EXIT=0（tsc --noEmit）
(cd web && pnpm typecheck:e2e > $S/tce2e-after.txt 2>&1; echo "EXIT=$?")                  # EXIT=0
```

E2E の全数（build を含むターゲットは、これを回している間に回していない）:

```bash
make e2e > $S/e2e-after.txt 2>&1; echo "EXIT=$?"                                          # EXIT=0
#  595 passed (9.9m)     grep -c "✘" → 0        （前 595 passed ＝同じ）
#  基本情報の欄を使う spec の ✓ 行＝m15-01 1 ・m24-12 5 ・m27-02b 10 ・m37-01 9 ・m37-05 5 ・
#    m38-01 12 ・m44-03 4 ・m48-02 9 ・m50-02 4
```

常設の検査は §11.3。

## 8. 判断したこと ・推測で進めた点 ・段 0 で固定した怪しい振る舞い

- **推測**: 部品 ・フック ・ファイル ・テスト ・期待値の名前と置き場（§9.2）。`createCustomStateHandlers` を `use` の付かない関数にしたこと（中でフックを呼ばないため）。golden の落ち着かせ方に 1 フレームの待ちを足したこと（§3.1）。
- **state を子へ移さなかった**＝入口の部品のフックに残し、子は props だけで描く（§5.1）。
- **`key` の移動**＝`map` が返す要素に付いていた `key` を、切り出した部品の要素へ移した（中の `div` からは外した）。DOM は同じ（golden 差 0）。
- **段 0 で固定した怪しい振る舞い＝なし。** 検討した 2 点＝(a) min > max の定義（`custom-inverted-range`）では、入れた値が max へ丸まる（min を先に当て max を後に当てる）＝データとしての誤りであり、実データ（`character_data/`）には無い。クランプの順を守るためだけに置いた ／ (b) 状態タグが DB に欠けているとき、その状態を選ぶと状態タグがすべて外れる（`memo-status-tag-missing`）＝付けるタグが無いことの素直な帰結で、ほかのタグは残る。

## 9. 設計伝達レポートへ渡すもの（§7.4）

設計伝達レポートに書く（§1＝前後の数 ・golden の差 ・多重集合の差 ・怪しい振る舞い ・常設 golden の行の原稿 ・設計書の `<pkg>/<file>` の行 ／ §4＝§5.2 の型に足すこと）。

## 10. ■ 併せて更新が要るもの

- **CHANGE 番号の消費**＝なし（本サブは CHANGE を起票しない）
- **マイグレの連番**＝なし
- **版を上げた文書**＝なし
- **`M52-overview` §6 の常設の golden の行**＝設計卓が受理の手番で足す（原稿は設計伝達レポート §1）
- **`docs/design/testid-convention.md` 90〜94 ・115 行の置き場**＝設計卓が直す（設計伝達レポート §1）
- **`docs-map.md` ・`code-facts.md`**＝再生成しない（設計卓＝`D-979`）

（実施の状態＝索引行の追記 ・検査の結果は Phase D の後に §11.3 へ書く）

## 11. Phase B〜D（レビュー ・取り込み ・記録）

### 11.1 Phase B（レビュー）

fresh subagent（fork ではない）が `docs/progress/m52-17-review.md` を作った。指摘＝**高 1 ・中 3 ・低 4**（チェックリスト §6 の重大 0）。再レビューの往復＝0 回（上限 2）。レビュー担当は基点の実装へ一時的に戻した golden（52/52 緑）・Vitest の全数 ・`--dump` ・多重集合 ・カバレッジを自分で回し、戻した後の `git status --short` がレビュー報告の 1 行だけであることを確かめた（製造の側でも、レビューの後に作業ツリーが元に戻っていることを `git status --short` で確かめた＝`?? docs/progress/m52-17-review.md` の 1 行だけ）。

### 11.2 Phase C（取り込み・自動トリアージ）

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 `BasicInfoSection.tsx` の NO_SPINNER の注記の失効 | **採用** | 元の置き場と 13 欄の今の在り処を書いた（`ef90dad`）。`--dump` 差 0 を保った |
| 中-1 `scc` の値の誤り | **採用** | §1 ・§5.3 を実測へ直した（入口 8、合計 97） |
| 中-2 表の本数の基準 | **採用** | 「12 → 12（入れ替わり）」へ直した（§1 ・§5.3） |
| 中-3 破壊確認の後の `git status --short` | **採用** | 逐語の出力と差の抜粋を §3.3 ・§6 に貼った |
| 低-1 字下げ | **採用（一部）** | `OkiSection` の返り値を直した（`ef90dad`）。`<div data-seq-section>` と `<CollapsibleFieldset>` が同じ桁の形は分割の前から続く書き方で、逐語のまま残した |
| 低-2 `useStartPositionInput` の名前 | 不採用 | 名前は推測（§9.2）。運び量も持つことは TSDoc の 1 行目にある。設計伝達レポート §4 の候補 |
| 低-3 `IntView` の分け方 | 不採用 | 振る舞いに影響しない（`M52-16` の低-3 と同じ判断）。設計伝達レポート §4 の候補 |
| 低-4 `BasicInfoSection.tsx` が 600 行超 | 不採用 | 申告済み。設計伝達レポート §4 に書く |

**「高」の不採用は 0 件。**

取り込みでソースを変えたため、**段 (ii) を取り込みの後（`ef90dad`）にもう一度回した**（§7 は取り込みの前の記録。下が差し替えの記録）:

```bash
(cd web && pnpm install --frozen-lockfile > $S/install-c.txt 2>&1; echo "EXIT=$?")       # EXIT=0
go test -count=1 ./... > $S/go-c.txt 2>&1; echo "EXIT=$?"                                 # EXIT=0
grep -cE "^(--- FAIL|FAIL)" $S/go-c.txt                                                   # 0（ok 72 行）
make test-go-debug > $S/godebug-c.txt 2>&1; echo "EXIT=$?"                                # EXIT=0
grep -cE "^(--- FAIL|FAIL)" $S/godebug-c.txt                                              # 0（ok 73 行）
make test-web > $S/web-c.txt 2>&1; echo "EXIT=$?"                                         # EXIT=0
#  Test Files  303 passed (303)
#       Tests  4287 passed (4287)
(cd web && pnpm build > $S/build-c.txt 2>&1; echo "EXIT=$?")                              # EXIT=0
(cd web && pnpm lint > $S/lint-c.txt 2>&1; echo "EXIT=$?")                                # EXIT=0
(cd web && pnpm typecheck:e2e > $S/tce2e-c.txt 2>&1; echo "EXIT=$?")                      # EXIT=0
make e2e > $S/e2e-c.txt 2>&1; echo "EXIT=$?"                                              # EXIT=0
#  595 passed (10.3m)     grep -c "✘" → 0
```

取り込みの後も、golden ＋ 既存のテスト 213/213 ・`--dump` 差 0 ・className ／ testid ／ ロケールのキーの多重集合 差 0（同じ式で回し直した）。

### 11.3 Phase D（記録）と常設の検査

- `docs/progress/progress-log.md` の末尾へ索引行を追記した。
- 設計伝達レポート `docs/handover/design-reports/20261108-m52-17-design-exceptions.md` を作った（`/design_handover_report`）。
- 常設の検査（`check-artifact-integrity.sh` を最初に。リリースの検査 `check-release-*` ・`check-dist-readme` ・`check-public-snapshot` ・`check-manual-images` を除く 20 本）。**索引行 ・設計伝達レポート ・本節を書いた後に回した**:

```bash
for c in check-artifact-integrity check-browser-storage-keys check-change-number-sync check-code-doc-refs \
  check-completion-report-md-emphasis check-derived-docs check-doc-inventory check-doc-refs check-enum-sync \
  check-followup-backlog check-go-test-count1 check-import-order check-instruction-format \
  check-md-emphasis check-migration-license check-playbook-index check-progress-log-index check-stop-discipline \
  check-third-party-attribution check-ui-japanese-literals; do bash scripts/$c.sh > $S/chk/$c.txt 2>&1; echo "$c EXIT=$?"; done
# 20 本とも EXIT=0
#   ★索引行を足す前の 1 回目は check-progress-log-index が EXIT=1(m52-17 の索引行が無い)。足した後に EXIT=0
#   check-derived-docs は情報提供型(EXIT=0。docs-map ・code-facts の再生成は設計卓＝D-979)
bash scripts/check-md-emphasis.sh docs/progress/M52-17-completion-report.md docs/progress/m52-17-review.md \
  docs/handover/design-reports/20261108-m52-17-design-exceptions.md
# 検出: 0 行
#   ★1 回目は設計伝達レポート 45 行で 1 行(「**…（…）**を」＝閉じ ** の直前が約物)。「**…**（…）を」へ直して 0 行
```

## 12. 手動確認（開発者・2026-11-08）

- 結果＝**問題なし**（基本情報 ・キャラ固有状態 ・起き攻め ・リンク ・保存と編集の各タブ）。
- 指摘 1 件＝「ドライブダメージ欄に -6〜6 の範囲外を打ち込める」。**分割の前からの振る舞い**である（基点 `80477fb` の `ComboEditorBasicFields.tsx` 976〜993 行も `onChange` が値を丸めない。範囲外は保存の時点で zod〔`schema.ts` 89 行〕とサーバの `VAL-C13` が拒む）。開始 ・消費のゲージ 4 欄は打ち込みで丸めるため作法が割れている。
- 開発者の決定＝設計卓へ候補として回す（設計伝達レポート §4-6 ・候補スラッグ `drive-damage-no-input-clamp`）。本サブではコードを変えない（振る舞いを変えない分割のため）。
