# M65-01 レビュー報告書

> 起動＝`tacpendium-reviewer`（`.claude/agents/tacpendium-reviewer.md`。fresh subagent ・fork ではない）。本文は同エージェントが最後のメッセージで返した全文を、呼び手（製造）が逐語で保存したもの。起動の前後の作業ツリーの指紋は同じ（`d439d6b1…f33`）。

## 総評
4 つの直しは、どれも指示書 §4 と開発者の決定（§1.1 と Plan の §9.4）のとおりに入っています。チェックリスト §0.2 の最重要ゲート (1)〜(4) は、コード上ではすべて満たしています。差分は小さく、範囲もはっきりしています。どのテストも「止める側」と「今のまま通る側」の両方を固定しています。破壊確認では、3 つとも「今のまま」の側が緑のまま残ることを示しています（E-950）。
「高」に当たる指摘はありません。ただし完了報告に 2 つ問題があり、Phase C・D の前に直す必要があります。
- 設計伝達レポートは、まだ作られていません（`docs/handover/design-reports/` に m65-01 のファイルが無い）。それなのに完了報告は、そこへ「書いた」「申し送った」と過去形で書いています。
- 段 (ii) の常設検査の全数がまだありません。E2E 全数は実行中なので対象外です。

## 設計準拠性レビュー結果

| # | 項目 | 評価 | 所見 |
|---|---|---|---|
| 1 | §3.3-1〜7 の結果が完了報告にあるか | ◎ | §2 に 7 点とも書かれています。私が確かめた主張は次のとおりで、すべて実物と一致しました。<br>・着手基点に `badInput` は 0 件（`git grep badInput 2cd1a80 -- web/src` が 0 行）<br>・`ComboEditorRecipePanel.tsx:89-93` は `mode === "new" \|\| "copy"`<br>・`ComboListPage.tsx` は 2 か所で `ComboEditor` を使う<br>・`MassPercentInput.test.tsx:60` は「props は 7 個ちょうど」<br>・`api-error-message.test.tsx:132-142` の 12 コードに `combo_not_in_trash` は入っていない |
| 2 | §4.1 数値欄（VAL-C27） | ○ | 対象は 9 欄すべてです。止める場所は `createSaveEntry` の `onSave` の中、`parseComboForm` の直後です。仮登録・本登録・PATCH・PUT・POST はすべてここを通ります（物理コントローラのショートカットも同じ関数）。欄の理由・`aria-invalid`・一覧・トースト・直すと保存できることは、Vitest の 8 件と E2E が見ています。<br>△の要素: 本登録への昇格のボタン（`PromoteToFinalButton`）を対象外にしています。理由（フォームの値を運ばない）は妥当ですが、§3.3-2 が名指しした経路なので、設計卓の判断材料として as-built に残すこと（低-3） |
| 3 | 撤退条件 1 と、インライン編集・簡易登録 | ○ | 数値欄の部品は作り直されていません。`MassPercentInput` の props も不変です。ただし、インライン編集と簡易登録でも「読めない中身があると止まる」ように振る舞いが変わります。完了報告 §2-1 はこれを開示しています。この経路を直接見るテストはありません（低-4） |
| 4 | §4.2 VAL-S06 の入口 | ◎ | `ValidateSetupUpdateName` に 1 本化され、レシピを送る経路と送らない経路の両方から呼ばれます。条件の写しはありません。空・空白・名前あり・名前なし・ステップありの 6 通りを、実 DB と Rollback 漏れの検査で固定しています |
| 5 | §4.3 VAL-C26 | ◎ | `len(input.Setups) > 0` のときだけ断り、トランザクションの前に返します。サービスのテストで、後継が無いこと・旧行の版と `deleted_at` が不変・行数 1 を確かめています。ハンドラのテストで、`null`・`[]`・未設定がサービスへ 0 件で届くことを確かめています。§3.3-3 の全数 0 という主張も、`comboEditorPayload.ts:207` と RecipePanel の条件から裏付けられます |
| 6 | §4.4 `combo_not_in_trash` の ja | ◎ | 文面は指示書のとおりです。ほかの 4 言語とサーバーの文（`permanent_delete_handler.go:27`）は変わっていません |
| 7 | §2.2 変えないもの | ◎ | `migrations/`・`docs/design/`・`docs/handover/`（followup-backlog を含む）・`go.mod`・`web/package.json` は差 0 です（`git diff --stat 2cd1a80` で確認）。ブラウザストレージの検査は EXIT=0 です |
| 8 | 破壊確認 3 つ・戻した後の `git status --short` | ◎ | §5.3 に出力があります。(1) は 5 件赤・3 件緑、(3) は nil と empty が緑で、E2E の破壊確認とも整合します |
| 9 | 開発者の手動確認（§7.1-4） | △ | 開発者による目視は未実施です。完了報告はこれを明記し、代わりに E2E と撮影 4 枚を付けています。(a)〜(d) の目視は開発者の手番として残ります。指摘ではなく、残項目の確認です |
| 10 | 段 (ii) の全数（rules-work-map §2.2・§2.4） | △ | 段 (ii) の必須のうち 1 つが未記載です（中-2）。<br>・Go（`make test-go-debug`）: EXIT=0。`tmp/m65-ii-go.txt` で FAIL 0・ok 74 を照合しました<br>・Vitest: 339 ファイル・4946 件で一致<br>・E2E 全数: 実行中（対象外）<br>・常設検査の全数（`check-artifact-integrity.sh` を 1 本目にした全数）: 「§9.2 に貼る」のまま未記載<br>・§7 の各行は `→ EXIT=0 ／ …` という要約で、出力の逐語ではありません（E-125）。私が tmp の生ファイルと照合したので数値は正しいですが、形式は満たしていません |
| 11 | 基準値を編集の前に取ったか（E-934） | ○ | §7.1 に書かれています。E2E の基準値で `m56-05:198` が赤ですが、着手前からある失敗で、並列の M63-01 の面だとしています。妥当です |
| 12 | Plan の承認の引用・progress-log | ○ | §1 に逐語で引用されています。progress-log は Phase D の後に追記する予定で、未追記であることは正しく書かれています |
| 13 | 設計伝達レポート §1・§6（指示書 §7.4） | × | ファイルがまだありません。それなのに完了報告 §1（24 行目「設計伝達レポート §2 に…書いた」）と §3.4（137 行目「§4 にも申し送った」）は過去形で書いています（中-1） |

## 設計準拠性以外の指摘事項

- **規約**: `ValidationIssue` への変換は既存の流儀（`code: "CLIENT"`）に沿っています。VAL-C27 の定数はフロントの `constants/api-error.ts` に置かれ、ロケール 5 言語もそろっています。CI の常設検査は、私が回した範囲ではすべて EXIT=0 でした。
- **フロントの型の罠（低）**: `web/src/features/combo/types.ts:363` の `PutComboRequest extends CreateComboRequest` は、まだ `setups?: CreateSetupInput[]` を受け付けます。今後 PUT の本文に `setups` を足すと、型検査は緑のまま 400 になります。今は画面が送らないので害はありません。
- **Go の godoc（低）**: `internal/api/combo/dto.go:196` の `PutRequest` の godoc は、埋め込んだ `CreateRequest.Setups`（70 行目「未指定/空配列で従来動作」）が PUT では VAL-C26 で断られることに触れていません。失効した記述ではありませんが、契約の注記が抜けています。
- **判定の順序（低）**: VAL-C26 は存在確認と版の確認より前に返ります。そのため、存在しない id や古い版に `setups` を付けると、404 や 409 ではなく 400 が返ります。「何も書かない」は満たしており、実害はありません。DES-002 §4.2 に反映するときに、順序をどう書くかを設計卓が決める材料として残すこと。
- **言語の逸脱（記録の確認）**:
  - `MessageC26PutSetupsNotAccepted` は日本語です。指示書 §4.3 は「英語の短い文」と書いていますが、開発者の決定（Plan の追加の問い）として正当です。設計伝達レポート §2 に必ず載せること（中-1 と連動）。
  - VAL-C27 の ja の文「数値ではありません」も開発者の決定です。設計卓の推しとは違います。
- **セキュリティ**: 影響はありません。
- **体裁（低）**: `ComboEditor.tsx` で `<UnreadableNumberProvider>` で包んだ子のインデントが直されていません。差分を小さくするためと読めますが、見た目のずれが残ります。

## 推奨修正（優先度別）

- 高（M65完了前に修正必須）:
  - なし

- 中（M66着手と並行可。ただし中-1 と中-2 は本サブの Phase C・D の前に済ませること）:
  1. **設計伝達レポートを作るか、完了報告の過去形を直す。** 指示書 §7.4 のとおり §1・§6 を書き、§2 に「VAL-C26 のサーバーの文を日本語にした（指示書 §4.3 からの逸脱・開発者決定）」、§4 に「`check-code-doc-refs.sh` の ALLOW の 2 行を消す申し送り」を入れる。レポートを作るまでは、完了報告 §1（24 行目）と §3.4（137 行目）を「書く（未作成）」の形に直す（実行していない作業を済んだように書く型＝D-510 と同型）。
  2. **段 (ii) の常設検査の全数を完了報告に貼る。** `check-artifact-integrity.sh` を 1 本目にした全数で、§9.2 の予定どおりにする。あわせて §7.1〜§7.3 の要約の行に、`tmp/m65-*.txt` の末尾の逐語（`Test Files … Tests …`・`grep -c "^--- FAIL"` の出力）を貼る（E-125）。Stop フックの `tmp/stop-checks-result.md` は HEAD `757dcf1` と一致しており、赤は `check-progress-log-index.sh` の 1 件だけです。Phase D の索引行がまだ無いことによる想定どおりの赤です。

- 低（将来対応）:
  1. `PutComboRequest` から `setups` を外す（`Omit<CreateComboRequest, "setups">` など）か、VAL-C26 を注記する。同時に Go の `PutRequest` の godoc にも VAL-C26 を書く。
  2. VAL-C26 と 404・409 の判定順を、設計伝達レポートの as-built に明記する。
  3. 本登録への昇格のボタンを VAL-C27 の対象外にした判断（§2-2）を、設計伝達レポート §1 に書き、DES-005 に反映するかを設計卓に委ねる。
  4. インライン編集（`isInline`）と簡易登録の経路で、VAL-C27 で止まることを見る Vitest か E2E を 1 本足す。今は専用画面の `ComboEditor` だけが固定されています。
  5. `ComboEditor.tsx` の Provider の中のインデントを整える。

## 良かった点
- **拾う口に `onInput` を選んだ理由がよく調べてあります。** React の `onChange` は値が `""` のまま変わらないと発火しない、という事実を押さえています。この理由はコードのコメントとテストの冒頭に残されています。
- **`MassPercentInput` を変えずに済ませています。** props を固定する破壊確認のテストを守るため、包む `div` で泡立つ input イベントを拾う形にしました。撤退条件 1 を正面から避けています。
- **VAL-S06 の判定を写さず、1 本の関数にまとめました。** 2 つの経路から呼ぶ形で、条件の写し間違いの余地をなくしています。
- **テストが「常に拒否する」実装でも緑になる穴を自分で塞いでいます**（`name-only-named` のコメント）。Rollback 漏れも `db.Stats().InUse` で見ています。
- **zod の「必須」と VAL-C27 の二重表示を落とし、テスト #3 で固定しています。**
- **指示書の内部の食い違いを Plan で問いにしています。** 「英語」と「ほかと同じ書き方」がぶつかっていた点を、開発者に聞いて決めてもらっています。
- **ALLOW 表の行に、いつ消すかまで書いてあります。**
- **新規ファイルに deletions はありません**（E-225。`git diff --stat 2cd1a80` で確認）。deletions がある既存ファイルについても、中身の説明が §4 にあります。

## 制約事項
- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- E2E（`make e2e`・`make e2e-only`）は、別に走っている全数とポートが衝突するため回していません。E2E spec は読んだだけです。
- 自分で回したもの（コマンドと EXIT=）。
  - `go test -count=1 -run 'TestM6501|UpdateSetup|UpdateWithKeyChange' ./internal/service/setup/ ./internal/service/combo/ ./internal/api/combo/ ./internal/api/setup/` → EXIT=0（4 パッケージ ok）
  - `cd web && pnpm exec vitest run src/features/combo/components/ComboEditor.m65-01-unreadable.test.tsx src/lib/api-error-message.test.tsx src/features/combo/components/MassPercentInput.test.tsx` → EXIT=0（3 ファイル・50 件 passed）
  - `bash scripts/check-artifact-integrity.sh` EXIT=0 ／ `check-import-order.sh` EXIT=0 ／ `check-ui-japanese-literals.sh` EXIT=0 ／ `check-code-doc-refs.sh` EXIT=0（ALLOW 表 8 件）／ `check-enum-sync.sh` EXIT=0 ／ `check-browser-storage-keys.sh` EXIT=0 ／ `check-e2e-watch.sh` EXIT=0 ／ `check-md-emphasis.sh docs/progress/M65-01-completion-report.md` EXIT=0
  - レビューの後の `git status --porcelain` は空でした（作業ツリーは変えていません）。
- 不明: インライン編集の `MassPercentInput` で、すでに数が入っている状態からパーセント欄に「.」だけを打ち込んだとき、値の state が空になってから印が立つか（値の副作用が印を即座に消さないか）。実機で確かめていないため判断できません（テスト #5 は空の状態から始めています）。
