# M56-06 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `docs/instructions/M56-06-inline-edit-dropdowns-and-move-dialog.md` v1.0.0 ／ チェックリスト `docs/instructions/reviews/M56-06-review-checklist.md` v1.0.0 |
| ブランチ ・基点 | `claude/funny-babbage-5kxpf8` ／ 着手基点 `3decd02` ／ 見た先頭 `b4c3f16` |
| 見たもの | `git diff 3decd02`（28 ファイル）・完了報告 `docs/progress/M56-06-completion-report.md` ・撮影 ・`git status --short` ・常設の検査（下記）|
| レビュー担当 | 品質レビュー担当（Claude Code。fresh subagent）/ 2026-11-16 |

## 総評

決定 A〜E の実装は指示書と Plan の決定どおりに入っており、最重要ゲート 4 つ（マス ・％の値を保つ ・選ぶと閉じて置き換えは正しい行 ・専用画面の盤 ・入力方式 ・物理入力が不変 ・新しい依存なし）はコード上すべて満たしている。`RecipeBuilder` の `boardPresentation` で出し分け、共有のダイアログのプリミティブに手を入れずに `style` の上書きで動かす形は、撤退条件 1 ・2 をきれいに避けている。
一方で、新規 E2E spec が**追跡されている撮影ファイルを毎回の E2E で上書きする**作りになっており、現にワークツリーが汚れている（高-1）。また M56-05 の godoc に、本サブで変えた「キャラ固有状態は今の節のまま」が残っている（高-2）。progress-log の索引行と設計伝達レポートはまだ無い（Phase D の予定。中-1）。

## 設計準拠性レビュー結果

### チェックリスト §1 中身

| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3-1〜6 の結果が報告にあるか | ◎ | 完了報告 §2 に 6 項目すべて。盤の部品の共有（`RecipeBuilder` 1 本）・物理入力を切る手間（小さい）・プリミティブ（`style` を受ける）・折れの原因（`flex-1` に `min-w-0` が無い）が具体的。撤退条件に当たらない根拠も書かれている |
| 区分のプルダウン（§4.1 ・§9.4-2）・マス ・％の値を保つテスト | ○ | `InlineStartPositionSelect` は 8 択 ・入力方式なし ・代表値と違うときだけ読み表示。選んだときの処理は専用画面と同じ `setPositionBand`（Plan で開発者が「専用画面と同じ」を選んだ形＝完了報告 §1.1）。PATCH で 85 マスを保つテストあり。★破壊確認 (1) が赤にしたのは「同じ区分を選び直す」経路で、ネイティブの `select` では UI から到達しない（中-2）|
| ダイアログ（§4.2）| ◎ | ＋ 技を足す ・技変更 ・選ぶと閉じる（`closeBoardAfterPick` を `handleVCStepAdd` ・`handleAdd` の後）・上部のレシピの 1 行と「（ここに足す）」・置き換えの強調 ・Esc ／［閉じる］／後ろで閉じ `cancelReplace` ・PC のみドラッグ（`useIsMobile` で無効）・閉じたら中央 ・ストレージ不使用 ・スマホはほぼ全画面。置き換えは `stepList.add` の 1 か所の分岐を通るので「違う行に当たる」経路は無い |
| ステップの行（§4.3）・幅 390 のテスト | ◎ | `flex-wrap sm:flex-nowrap` ＋ 操作の群 `basis-full sm:basis-auto` ＋ 技名 `min-w-0 break-words`。E2E が技名の要素 ≤ 24px ・行 < 80px をその場の編集と専用画面の両方で見る。`dense` はその場の編集だけ |
| 物理入力（§4.4 ・§9.4-1）| ◎ | 開発者の決定＝「説明を隠すだけ」（完了報告 §1.1）。`showPhysicalInputUi` 既定 true で専用画面は不変、`usePhysicalRecipeInput` は不変。ダイアログの外では VC が描かれない（Radix は閉じると中身を外す）ので届かず、開いている間は `ModalPresenceMarker` が止める——説明どおり |
| 頭の 1 行 ・キャラ固有状態の 1 行（§4.5）・ロケール 5 言語 | ○ | 頭の 1 行・枠なしの 1 行とも指示どおり。ロケール 5 言語に同じキー。★ただし `ComboEditorBasicFields.tsx` の godoc が旧のまま（高-2）|

### チェックリスト §2 破壊確認 ・手動確認 ・全数 ・ドキュメント

| 項目 | 評価 | 所見 |
|---|---|---|
| 破壊確認 3 つと戻した後の `git status --short` | ○ | 3 つとも出力と `git status --short` あり（完了報告 §6）。(1) の対象経路は中-2 |
| 開発者の手動確認（§7.1-4）と撮影 | ○ | (a)〜(e) が「開発者の手番（未実施）」として依頼の形で置かれている。撮影 6 枚あり。★うち 2 枚は E2E が上書きする（高-1）|
| 段 (ii) の全数 ・基準値 ・幅の検査（段 (i)）| ◎ | `rules-work-map` §2.2 の 4 行（`make test-go-debug` ・`make test-web` ・`make e2e` ・常設の検査 22 本）すべてに `EXIT=` と失敗件数（`--- FAIL` 0 ・`✘` 0）。基準値は編集前の `3decd02` で取得（§7.0）。幅の検査 3 本を段 (i) に含めている。件数の増分（+17 ・+4）の説明も整合。`52657f8`（import 順だけ）は段 (ii) 後の差であることを明記 |
| 変えてはいけない面 | ◎ | `git diff --stat 3decd02 -- internal migrations docs/design docs/handover go.mod web/package.json` と golden の期待値（`testdata/`）は空を自分で確認した |
| 新規ファイルの deletions（`E-225`）| ◎ | 新規 4 本（`RecipeBoardDialog.tsx` ・`useDraggableDialogOffset.ts` ・同 `.test.ts` ・`m56-06-…spec.ts`）は `+` のみ。`RecipeBuilder.tsx` の −は JSX のまとめ直しで、内容を突き合わせて欠落が無いことを確認した |
| 設計伝達レポート §1 ・§6 | × | まだ無い（`docs/handover/design-reports/` に M56-06 が無い）。Phase D の予定（中-1）|
| Plan の承認の引用 ・progress-log 索引行 | △ | 引用は §1.1 にあり ◎。索引行は無く、`check-progress-log-index.sh` が今 EXIT=1（中-1）|

### 自分で回した検査（`b4c3f16`）

```
check-artifact-integrity EXIT=0
check-import-order EXIT=0
check-browser-storage-keys EXIT=0
check-ui-japanese-literals EXIT=0
check-code-doc-refs EXIT=0
check-progress-log-index EXIT=1   （NG 作業 ID m56-06 が progress-log.md に現れない）
check-enum-sync EXIT=0
check-md-emphasis.sh docs/progress/M56-06-completion-report.md EXIT=0（検出 0 行）
$ git status --short
 M docs/progress/M56-06-shots/after-dialog-390.png
 M docs/progress/M56-06-shots/after-dialog-moved-1280.png
```

## 設計準拠性以外の指摘事項

- **テストの副作用がリポジトリへ漏れる**（高-1）: `web/e2e/m56-06-inline-edit-dropdowns-and-dialog.spec.ts` の 2 か所の `page.screenshot({ path: "../docs/progress/M56-06-shots/…png" })`。E2E は「dev 環境に影響しない独立スタック」（`AGENTS.md` §5）が前提であり、追跡ファイルを書き換えるのはその前提に反する。
- **コメントの不正確さ**: 中-3 ・低-1 ・低-4。
- 依存 ・ストレージ ・`console.log` ・`any` ・import 順 ・i18n は問題なし。新しい読み上げ名（始動位置のプルダウンの `aria-label` に読み表示を含める）は `E-963` に沿っている。

## 推奨修正（優先度別）

- 高（M56完了前に修正必須）:
  - **高-1**: 新規 E2E spec が、追跡されている撮影 `docs/progress/M56-06-shots/after-dialog-moved-1280.png` ・`after-dialog-390.png` を実行のたびに上書きする（spec の 136 行付近 ・190 行付近の `page.screenshot`）。
    - 起きること: `make e2e` ・`make e2e-only` ・CI を回すたびにワークツリーが汚れる（今まさに 2 枚が `M`）。後のサブが画面を変えると、M56-06 の証跡の撮影が黙って別の画面に置き換わる。チェックポイントコミットで `git add` すると無関係の差分が混ざる。
    - 完了報告 §9 は「一時の撮影 spec。spec は測った後に消した」と書くが、この 2 枚は常設の spec が撮っている（記述と実態の食い違い）。
    - 直し方: spec から `page.screenshot` を外す（要るなら `testInfo.outputPath()` へ）。2 枚はコミット済みのものへ戻す（`git checkout` は開発者の手番）。完了報告 §9 の撮影の出所を正す。
  - **高-2**: `web/src/features/combo/components/ComboEditorBasicFields.tsx` 57 行の godoc「キャラ固有状態は今の節のまま」が撤回済みの記述。M56-06 で `variant` を `CustomStatesSection` へ渡し、枠なしの 1 行に変えた（同ファイル 131 行）。後任がこの godoc を読むと、その場の編集のキャラ固有状態は節（折りたたみ）だと誤解する。⇒ 「キャラ固有状態は枠 ・見出し ・隠すなしの 1 行（M56-06）」へ直す。
- 中（M57着手と並行可）:
  - **中-1**: `docs/progress/progress-log.md` の索引行と、設計伝達レポート（指示書 §7.4。§1 の as-built 5 点 ・§6 の CHANGE 原稿）がまだ無い。`check-progress-log-index.sh` が今 EXIT=1。Phase D の予定であれば欠陥ではないが、**DoD の項目なので、受理の前に必ず入ること**（入らないまま出すなら高に相当）。完了報告 §7.3 の「`check-progress-log-index.sh EXIT=0`」は完了報告を書く前の値であり、今は赤である点も §10 以降で書き直すこと。
  - **中-2**: 破壊確認 (1) の対象（`keepsMass`）は「同じ区分を選び直す」経路。ネイティブの `select` は同じ値を選んでも `change` を出さないので、利用者がこの経路に入ることは無い（テストは `fireEvent.change` で強制している）。決定 B の実際の担保（ほかの欄を直して保存しても 85 マスが PATCH に残る＝テスト「マス ・％で入れた値…保つ」）は破壊確認の対象になっていない。⇒ 例えば `comboEditorPayload.ts` の保持処理や、プルダウンが開いたときに値を正規化しないことを外して、そのテストが赤になるかを 1 本足すとよい。`keepsMass` の破壊確認は残してよい（M37 系の専用画面の規則を守る意味はある）。
  - **中-3**: `RecipeBuilder.tsx` 64 行の Props の godoc「`"panel"`（既定）: …（専用画面 ・セットプレイ以外の呼び手すべて）」が不正確。`RecipeBuilder` の呼び手は `ComboEditorRecipePanel` の 1 か所だけで、セットプレイは `SetupRecipeEditor` を使い `RecipeBuilder` を通らない。「セットプレイも panel で描く」と読める。⇒ 「既定。コンボの専用画面（登録 ・編集 ・コピー）」程度に直す。
- 低（将来対応）:
  - **低-1**: `StepRow.tsx` の `buttonPad` の注記「1280 で 1 手 42px → 約 32px」が、完了報告の実測 34px と食い違う。実測値へ揃える。
  - **低-2**: `StepRowOverlay`（ドラッグ中の浮かせた複製）は `dense` を受け取らず `py-2` のまま。その場の編集で 1 手をつかむと、複製が元の行より高く見える。
  - **低-3**: ダイアログは共有の `DialogContent` の `max-h-[85vh] overflow-y-auto` を引き継ぐため、中身が長いと見出し（つかむ所）がスクロールで隠れる。動かした後に窓を縮めると画面の外に残りうる（つかんだ時点でしか抑えない）。今の盤の高さで実害は小さいが、手動確認 (c) の折に見てほしい。
  - **低-4**: `RecipeBuilder.tsx` の「仮想コントローラ(レバーレス)」「M21-03: 物理コントローラの接続状態表示…」の注記が、`VirtualController` を `boardCore` へ移した後も `{!inDialog && board}` の上に残り、指す先から離れた。`boardCore` の `VirtualController` の上へ移す。
  - **低-5（質問）**: 指示書 §4.1 ／ 撮影 `after-inline-1280.png` に対し、その場の編集のキャラ固有状態（flag）のボタンに数字キーの手掛かり（「1 はい」「2 いいえ」）が残っている。§4.1 が「1〜9 の手掛かりは無くなる」と書くのは区分についてであり、指示違反ではないと判断したが、決定 E の趣旨（その場の編集では物理入力を使わない）と並べて意図確認したい。

## 良かった点

- §3.3 の実査が具体的で、撤退条件 1 ・2 に当たらない根拠（`add()` の 1 か所の分岐 ・`DialogContent` が `style` を受ける）を示してから形を決めている。共有のプリミティブを触らずに動かす形は、他画面へ波及しない最小の手である。
- 閉じる時期を「手数の変化」でなく「`stepList.add` を呼んだ後」にした理由（置き換えは手数が変わらない ・最後の手を消すボタンでは閉じない）が注記と完了報告の両方にあり、読み手が迷わない。
- `transition: none` の発見（共有の `duration-200` で left ・top が遅れて付いて来る）を E2E の実測から拾い、理由ごと注記に残している。
- ネイティブ `select` を採った理由（Radix の `SelectItem` が `""` を値にできない等）を、Plan からの変更として正直に書いている（§9.2 の範囲）。
- 段 (ii) が基準値 ・段 (i) ・全数 ・常設の検査まで `EXIT=` と失敗件数つきで揃い、件数の増分の内訳まで整合している。
- 縦の長さを前後で実測し（1280＝1126→648px ・390＝2967→1444px）、手動確認 (a) の材料として出している。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- テスト ・E2E は自分では回していない（完了報告の出力で判定した）。常設の検査 7 本と `check-md-emphasis.sh` は自分で回した（上記）。
- 開発者の手動確認（指示書 §7.1-4）は開発者の手番であり、本レビューでは実施していない（完了報告 §9 に依頼として置かれていることを確認した）。
- 不明: 設計卓のモック（Artifact の「I-2 (b)」）は開けないため、ダイアログの見た目がモックと一致するかは判断できない。

## 取り込み結果（自動トリアージ）

製造担当（`implement_plan_full` Phase C）が 2026-11-16 に自動で採否を決めた。**全 10 件。採用 9 ／ 不採用 1（低-5＝質問への回答）。「高」の不採用 0 件。** 再レビューの往復 0 回（上限 2）。取り込みは `63dba94`。

| ID | 採否 | 理由 ・したこと |
|---|---|---|
| 高-1 | 採用 | E2E の撮影を `M5606_SHOTS=1` のときだけにした（ふだんの `make e2e` は追跡中の画像を書き換えない）。2 枚は取り込みの後の形（盤だけスクロールする形）で `M5606_SHOTS=1` を付けて撮り直してコミットした。★「ワークツリーの 2 枚を戻す」は不要になった（レビューの時点の `M` は段 (ii) の E2E が撮り直したもので、`51d5084` でコミット済みだった）。完了報告 §9 の撮影の説明を直した |
| 高-2 | 採用 | `ComboEditorBasicFields.tsx` の `variant` の godoc を、キャラ固有状態は枠なしの 1 行 ・区分はプルダウン（M56-06）へ直した |
| 中-1 | 採用 | Phase D で `progress-log.md` の索引行と設計伝達レポートを足す。完了報告 §7.3 の検査は、完了報告 ・索引行を書いた後に回し直した値を §10 に貼る |
| 中-2 | 採用 | 破壊確認 (1b) を足した＝`comboEditorPayload.ts` の PATCH の `startPositionMass` を `null`（NULL クリア）にすると、テスト「マス ・％で入れた値（代表値と違う 85 マス）は…保存しても保つ」が赤（`expected {…} to match object { startPositionMass: 85 }`）。戻して `git status --short` に `comboEditorPayload.ts` が無いことを確かめた。(1) の `keepsMass` は専用画面と同じ規則の確認として残す |
| 中-3 | 採用 | `boardPresentation` の godoc を「専用画面の登録 ・編集 ・コピー」に直し、セットプレイの入力面は `RecipeBuilder` を通らないと書き足した |
| 低-1 | 採用 | `StepRow.tsx` の注記を実測の 34px に揃えた |
| 低-2 | 採用 | `StepRowOverlay` に `dense` を通し、`RecipeBuilder` の `renderOverlay` から渡す |
| 低-3 | 採用 | 盤のダイアログは外枠をスクロールさせない（`flex flex-col overflow-hidden`）。盤の部分（`recipe-board-dialog-body`）だけがスクロールし、見出し ・［閉じる］は常に見える。★最初に見出しを `sticky` にしたが、盤の中の位置を持つ要素（タブの列）が見出しの上に描かれ、`z-index` を付けると共有の閉じるボタン（×）を覆うため、外枠と中身を分ける形に替えた（幅 1280 ・高さ 480 の窓で、盤だけがスクロールし × が押せることを一時の spec で確かめた）。あわせて、窓の大きさが変わったら中央へ戻す（単体テストを 1 本足した） |
| 低-4 | 採用 | 「仮想コントローラ(レバーレス)」「M21-03」の注記を `boardCore` の `VirtualController` の上へ移した |
| 低-5 | 不採用（回答） | キャラ固有状態のボタンの「1 はい ／ 2 いいえ」は、ボタン群（`OptionButtonGroup`）にフォーカスがあるときだけ効く数字キーの手掛かりで、決定 E の物理入力（コントローラ ・キーボードの割り当てでレシピへ技を入れる）とは別の系統。指示書 §4.5 が求めるのは枠 ・見出し ・「隠す」を外すことだけで、手掛かりを消すには共有部品 `OptionButtonGroup` に口を足すことになる。⇒ 今のまま残し、設計伝達レポート §4 に「消すかどうか」を開発者の判断として置く |
