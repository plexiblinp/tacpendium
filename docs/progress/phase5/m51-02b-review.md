# M51-02b レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `claude/m51-02b`（`15d52a5..f7a225f`・9 コミット） |
| 指示書 / チェックリスト | `docs/instructions/M51-02b-hardcode-punish-intake-export.md` v1.0.0 ／ `docs/instructions/reviews/M51-02b-review-checklist.md` v1.0.0 |
| 完了報告 | `docs/progress/M51-02b-completion-report.md`（§5.4 ・§7 ・§9 ・「併せて更新が要るもの」は未記入のプレースホルダ。Phase C/D で埋める前提） |
| レビュー担当 | 品質レビュー担当（コード変更なし） / 2026-11-02 |

## 総評

最重要ゲートの 4 つ（ja の文言・照合用の日本語・書き出しの機械の値・見張り）は、コード上で確かめられる範囲ではすべて満たしている。ja の文言は、JSX の改行で詰まる空白（`選択中 (OK`・`解決  {{resolved}}`・`のため、 照合後`）・`&gt;` の展開・`{" "}` の扱いまで突き合わせ、移す前と同じだった。プロンプト本文は旧テンプレートリテラルと `prompt-body.ja.txt` が 1 文字も違わない（2,499 文字が一致。末尾の改行は落としている）。`ja.json` に既存の行の削除・変更は無い。
一方で、改名・挙動の変更に追いついていない注記がコードに残っている（高-1・高-2）。E2E の除外については、UI の語との重なりを数えているのがタグ・入力・レシピの 3 種だけで、技名・別名・プリセット名は数えていない（中-1）。加えて、`<header>` 要素を一律に除いている（中-2）。見張りの検査は `.txt` を見ないので、そこに日本語を移せば検査をすり抜けられる（中-3）。完了報告は E2E 全数の最終値・手動確認・progress-log への追記が未記入で、いま `check-progress-log-index.sh` が EXIT=1 になる（高-3）。

## 設計準拠性レビュー結果

### §1 振り分け ・移し替え — ○

- ◎ §3.3-1: `15d52a5` で 470 行・印 28 を取り直している（報告 §3 #1）。本サブに振った行は 443 行で、撤退条件 1（450 行超）には当たらない。
- ○ §4.1 の振り分け表（報告 §2.1）は全ファイル分そろっている。ただし書き出しダイアログの置き場の理由に「一覧 ・詳細の両方から開く」とあるが、実際に `ExportDialog` を開くのは `ComboListPage.tsx` と `MyComboPage.tsx` で、詳細画面は開いていない（中-5。振り先〔本サブ〕の結論は変わらない）。
- ◎ 本サブに振ったファイルに、印の無い直書きは残っていない。自分で `bash scripts/check-ui-japanese-literals.sh --list` を回した結果は「現在 27 行 / ベースライン 27 行（印 43）・違反なし」、EXIT=0。残り 27 行はすべて `Header.tsx` 13・`schema.ts` 6・一覧／詳細／比較／ゴミ箱の部品 8 で、すべて 02c の範囲である。
- ◎ `Trans` の `values` に入れているのは `IntakeHelperPage.tsx` の `{ n: i + 1 }`（数）だけで、データの名前（見本の技名）は `components` の子として渡している（`E-851`）。差分の `locales/` に `_one` / `_other` は 0 件。
- ○ `i18n-allow` の印 15 行の内訳: 開発用の `throw` 8 行はすべて `runExport` が握り、`ExportDialog` は `results[].error` を表示しない（`ExportDialog.tsx:221-240` で確かめた）。`copyPlainText` の失敗は `IntakeHelperPage` が自前の文で出す。プロンプトの文 5 行はクリップボードへ行くだけである。見本の技名 2 行（`examples.ts:19-20`）は画面に出るが、`data-i18n-data` の中にあるデータとしての扱いであり、理由は妥当。

### §2 変えてはいけないもの — ◎

- ◎ ja の文言: `IntakeHelperPage`・`ComboImportPage`・`ImportCommitConfirmDialog`・`PunishList`・`PunishTree`・`PunishSearchPage`・`ComboExportDocument`・`clipboard` について、`git show 15d52a5:<path>` の JSX と `ja.json` の値を突き合わせた。改行で詰まる空白・全角括弧・全角空白（`pageFooterWithRange` の `　`）・`(下書き)` の半角括弧まで一致する。§4.8-1 の破壊確認は報告 §4.1 にある。
- ◎ 照合の値・取込の入力: 照合はサーバ（`intake.Resolve`）が行い、フロントは貼り付けた文をそのまま送る。プロンプト（`prompt.ts`）は `MOVE_CATEGORY_LABEL_JA` と `nameJa` のままで、言語で変わらない。§4.8-3 の破壊確認は報告 §4.3 にある。
- ◎ 書き出しの機械の値: CSV はサーバ生成で、フロントは言語を送らない（`api.test.tsx` が ja と en で URL・メソッド・送る値が同じであることを確かめている）。§4.8-4 は「列名を変える」代わりに「言語を送る」という破れ方で赤を示しており、Go を変えない制約の下では妥当（報告 §4.4 に理由がある）。
- ◎ データの名前（技名・レシピ・タグ・メモ・セットプレイ名・プリセット名）は訳していない。`git diff --stat 15d52a5 -- internal/ cmd/ migrations/ docs/design/ docs/handover/ go.mod web/package.json` は空。

### §3 書き出し ・キャラ名 ・エラー — ○

- ◎ (a)/(b) の表（報告 §2.4）がある。PDF・PNG は `ComboExportDocument` が `useTranslation` を引く。クリップボードは `ExportDialog` から `t`・`lang` を受け取り、どちらも書き出す時点の画面の言語で出る。
- ◎ §9.4-1 (b)（プロンプトは日本語のまま）・§9.4-2 (a)（画面の言語）とも、報告 §0 の決定どおりである。
- ◎ キャラ名: `export-model.ts`（`characterDisplayName(c, lang)`）・`usePreviewNames.ts`・`PunishList`/`HiddenItemsPanel` の相手キャラ名が `characterDisplayName` を通る。プロンプトの `nameJa` は意図どおり。
- ○ エラー: `apiErrorReason` は 02a の形（ja はサーバの文面、en は汎用の訳文）に沿っている。ただし §3.3-6 が求める「経路に出るエラーコードの全数」が報告に無い。確定反撃の handler が返す `invalid_body`・`invalid_guard_type`・`invalid_verdict`（`internal/api/punish/handler.go:68,79,86` ほか）には `en.json` の `errors.api.*` に訳文が無く、en でもサーバの日本語がそのまま出る（中-4）。
- ○ `customStates.ts` の flag の名前を `customStateName(def, locale)` に変えた結果、共有の関数を通る 02c の詳細（`ComboDetailHeader`）・比較（`CompareTable`）でも、en では flag の名前が英語になる。報告 §8-2 は影響を明記しており、ja の見え方は変わらない。ただし共有の関数そのもののテスト（`customStates.test.ts`）は変更されておらず、注記の失効が 2 か所に残る（高-1・中-6）。

### §4 見張り ・`ja-label.ts` — ○

- ◎ E2E は 4 画面それぞれに 1 本ずつある。確定反撃サーチは成立ツリーを全部開き、作ったコンボの `#id`・「反撃候補」・「自動判定できない相手技」が出ていることを確かめている。取込はプレビューまで、他から引っ越しは照合結果を経て取込プレビューまで進む。書き出しは生成物の文字を取れないため部品テストで見ていると spec と報告 §2.4 に書いてある（§4.6 が認める代替）。
- ○ 除外: `[data-i18n-data]` は実在すること（件数 > 0 ・`|` を含む）を直接見ている。textarea の中身と、短いデータ（2 文字以下）は完全一致のときだけ除く。どちらも妥当。ただし UI の語との重なり（`E-852`）を数えているのはタグ・入力・レシピだけで、技の `nameJa`・プリセットの別名・`notes`・プリセット名は数えずに部分文字列として除いている（中-1）。また `closest("header,…")` は共通ヘッダに限らず、すべての `<header>` 要素を除く（中-2）。§4.8-2 の破壊確認（直書きを戻すと 2 本が赤）は報告 §4.2 にある。
- ◎ 床は `452b5e2` で 470 → 27 に下げてある。以降のコミットは床の件数を変えていないことを自分で確かめた（HEAD で 27 / 27）。
- ◎ `ja-label.ts` は残す判断で、残りの利用者 26 本の一覧がある（報告 §2.7。自分で `grep` した件数とも一致）。

### §5 全数 ・ドキュメント・進捗ログ — △

- ○ 段 (ii): `pnpm install --frozen-lockfile` INSTALL_EXIT=0・`make test-go-debug` GO_EXIT=0（FAIL 0・ok 73）・`make test-web` WEB_EXIT=0（284 ファイル・3,867 件）は `3646b50` の時点の値で、EXIT= と件数が貼ってある。E2E は 1 回目が E2E_EXIT=2（2 failed / 502 passed）で、最終値の §5.4 が未記入（高-3）。`f108467`・`f7a225f` は `web/e2e/` だけの変更なので Vitest・Go の再実行は要らないが、E2E の最終値は要る。
- × 開発者の手動確認（§7.1-4）は未実施（開発者の手番。高-3）。
- ◎ `web/CLAUDE.md` §1 #9 の書き足しは指示書 §2.3 の文と一致し、他の行は変わっていない。
- ◎ `migrations/`・Go・`docs/design/`・`followup-backlog.md` の差分は 0。
- △ Plan の承認の引用は報告 §0 にある。`progress-log.md` への索引行は未追記で、HEAD で `check-progress-log-index.sh` が EXIT=1（「作業 ID `m51-02b` が progress-log.md に現れない」）。報告 §6 の「progress-log-index EXIT=0」は完了報告を作る前（`3646b50`）の値である（高-3）。

## 設計準拠性以外の指摘事項

- 型・規約: `pnpm exec tsc --noEmit -p tsconfig.json` EXIT=0、`pnpm typecheck:e2e` EXIT=0（`f7a225f` の後に自分で回した）。`check-import-order`・`check-enum-sync`・`check-browser-storage-keys`・`check-code-doc-refs`・`check-artifact-integrity`・`check-doc-inventory` はすべて EXIT=0。
- テスト: `pnpm exec vitest run`（本サブの 35 ファイル）は 452 passed、EXIT=0。
- セキュリティ: `escapeValue: false`（`lib/i18n.ts:20`）の下で、クリップボードの HTML は補間の後に `escapeHtml` を通している（`clipboard.ts`）。二重のエスケープも、エスケープ漏れも無い。
- 重複: `HTTP_ERROR_PREFIX` の正規表現と JSON 本文の解釈が 3 か所に重なっている（`lib/api-error-message.ts:167`・`features/punish/materializeError.ts:26`・`features/moves/MoveEditGrid.tsx:65`）。E2E の拾い方・除き方も、`m51-02a-editors-en.spec.ts` の中のコピーと `support/no-japanese.ts` の 2 系統に分かれている（低-2・低-3）。
- `git diff --stat 15d52a5`: 新規追加の 10 ファイルはすべて `A` で、既存のファイルを上書きしたものは無い（`E-225`）。

## 推奨修正（優先度別）

- 高（M51完了前に修正必須）:
  - **高-1** 失効した注記（キャラ固有状態の言語）。`web/src/features/combo/customStates.ts:319-320` に「呼び手が言語を選ぶ(詳細 / 比較 / エディタ＝画面の言語、エクスポート＝ja)」が残っているが、本サブで書き出しは画面の言語になった（同ファイル :417 と `export-model.ts:123` の記述と矛盾する）。あわせて `web/src/features/combo/components/ComboDetailHeader.tsx:36` の「code→name_ja を解決する」も、本サブの `resolveCustomStatesForDisplay` の変更で en では name_en になり、失効した（ファイルは 02c の範囲だが、失効させたのは本サブ）。根拠＝優先度の較正（失効した記述は高）。直し方: 前者を「エクスポートも画面の言語（M51-02b）」へ直す。後者は「customStateName で言語に従う名前を解決する（M51-02b）」へ直すか、02c への申し送りとして設計伝達レポート §4 に明記する。
  - **高-2** 失効した注記（消えた定数を指している）。`web/e2e/m43-13-punish-registration-lock.spec.ts:23`・`m43-14-punish-registration-return.spec.ts:18`・`m43-15-punish-tree-lane.spec.ts:21` の「`web/src/constants/punish.ts` の `PUNISH_LANE_LABELS` と同じ」が、本サブで削除された定数を指している（いまは `PUNISH_LANE_LABEL_KEYS` と `ja.json` の `punish.lane.*`）。根拠＝較正（高）。後任が定数を探して見つからない。直し方: 「`web/src/locales/ja.json` の `punish.lane.*`（キーは `constants/punish.ts` の `PUNISH_LANE_LABEL_KEYS`）と同じ」へ直す。
  - **高-3** 完了報告の未記入（既知のプレースホルダ。完了の承認の前に必須）。①§5.4 の E2E 全数の最終値（HEAD が `f7a225f` であれば、その値を EXIT= と件数で貼る。見出しの「`f108467` で回し直した＝最終」も直す）。②§7 の開発者の手動確認（チェックリスト §6「手動確認が無い」に当たる）。③`progress-log.md` の索引行（いま `check-progress-log-index.sh` が EXIT=1）。④設計伝達レポート（02a §1 の形。§1 に振り分けの表・床の前後・照合用の一覧・(a)/(b) の表・境界の as-built。§4 に 02c への申し送り）。⑤報告を書き終えた後の常設の検査の再実行（rules-work-map §2.2 の注記）。
- 中（M52着手と並行可）:
  - **中-1** E2E の除外と UI の語の重なりを、一部の種類しか数えていない（`E-852`・指示書 §4.6）。`web/e2e/support/no-japanese.ts:62-90` は、技の `nameJa`・プリセットの別名・`notes`・プリセット名を UI の語と照らさずに除く集合へ入れている。`character_data/ryu.csv`・`ken.csv` だけでも「ドライブインパクト」「ドライブパリィ」「前投げ」「後ろ投げ」が `ja.json` の値と一致する。とくに「ドライブインパクト」は `moveCategory.drive_impact` であり、本サブの `IntakeHelperPage` の技の選択肢（`intake.moveOption` の `{{category}}`）に出る。報告 §5.3 は「UI の語と同じタグ名 3 件 ・入力 0 件」と書くだけで、この重なりに触れていない。直し方: 技名・別名・notes・プリセット名にも `UI_WORDS` の照合を当て、重なった件数を出力に出す。重なる語は除く集合から外し、必要なら §4.6 のとおり「目当ての値が DOM に在ること」を直接見る。報告 §5.3 にも件数を書く。
  - **中-2** `<header>` を一律に除いている。`no-japanese.ts` の `skip`（`closest("header,[data-i18n-data]")`）は、注記の「共通ヘッダ `<header>`」に限らず、すべての `<header>` 要素を除く。本サブの 4 画面では `<header>` が `components/Header.tsx` しか無いので、いま見落としは無い。しかし `ComboDetailHeader.tsx`（詳細の本体）も `<header>` であり、02c がこの下ごしらえを再利用すると、詳細の見出し部分を丸ごと見落とす。直し方: 共通ヘッダに目印（`data-testid` 等）を付けてそれで除くか、`body > … > header` の位置で絞る。少なくとも注記に「すべての `<header>` を除く」と正確に書き、02c へ申し送る。
  - **中-3** 見張りの検査を `.txt` ですり抜けられる。`scripts/check-ui-japanese-literals.sh` は `*.ts` / `*.tsx` だけを見る。本サブは日本語を `features/intake/*.ja.txt` へ移し、`?raw` で読んで画面（「取り込める例」）にも出している。今回は開発者の決定（§9.4-1 (b)）に基づく正当な使い方だが、同じ手で UI の日本語を移しても床は増えず、検査は緑のままになる。直し方: 検査が `web/src` の `?raw` で読まれる `.txt` を数えて、許可の一覧（いまの 3 本）と照らす。または注記と `rules-machine-checks.md` の該当行に、この抜け道と許可の一覧を明記する（改善レーンへ回す候補）。
  - **中-4** エラーコードの全数（§3.3-6）が報告に無く、en の訳文の無いコードが残っている。`internal/api/punish/handler.go` の `invalid_body`（:79,97,112,135,186,202,217）・`invalid_guard_type`（:68,175）・`invalid_verdict`（:86）は `en.json` の `errors.api.*` に無く、`apiErrorReason` は en でもサーバの日本語（例「リクエストボディが不正です」）を返す。通常の操作では起きにくいコードだが、§3.3-6 は全数と受け取る側の表を求めている。直し方: 本サブの経路（punish・intake・comboio の handler とミドルウェア）のコードを表にし、en に訳文が在るかの列を足す。足りないものは 02a の形で `errors.api.*` に足すか、02c への申し送りとして設計伝達レポート §4 に書く。
  - **中-5** 完了報告の記述が実装に追いついていない。①§5.1 の「(`f108467`。UI の語との重なりを数えて出す＝0 件)」と §5.3 の「UI の語と同じレシピのステップは 0 件」は、`f7a225f` でレシピ全体だけを除く形に変わった後では当たらない（いまの出力は「レシピ n 件」）。②§1.1 の変更統計は `f108467` の時点の値である。③§2.1 の「一覧 ・詳細の両方から開く」は、正しくは「コンボ一覧とマイコンボから開く」（`ComboListPage.tsx:10`・`MyComboPage.tsx:10`。詳細画面は `ExportDialog` を開かない）。③は設計伝達レポート §1 の as-built を経て CHANGE へ写されるので、写す前に直す。
  - **中-6** 共有の関数の挙動を変えたが、その関数のテストが無い。`resolveCustomStatesForDisplay` の flag の名前を言語に従わせた（報告 §8-2）。en の確認は `export-model.test.ts:422` だけで、`customStates.test.ts` は変更されていない。この関数は詳細（`ComboDetailHeader.tsx:42`）・比較（`CompareTable.tsx:133`）からも呼ばれる。直し方: `customStates.test.ts` の `resolveCustomStatesForDisplay` に「flag: ja は name_ja、en は name_en（空なら name_ja）」の 2 件を足す。
- 低（将来対応）:
  - **低-1** 本番の読み手が 0 の日本語の写しと定数が残っている。`features/combo/labels.ts:272,276` の `GAUGE_AT_START_LABEL_JA`・`GAUGE_CONSUMED_LABEL_JA`（本サブで 0 になった。注記で撤去の候補と明記済み）と、`constants/punish.ts:86` の `PUNISH_VERDICT_LABEL_KEYS`（着手前から使われていない）。撤去するか、`ja-label-removal-and-type-home` の申し送りに並べる。
  - **低-2** E2E の拾い方の重複。`web/e2e/m51-02a-editors-en.spec.ts` の中の `leftovers`/`dataNames` と、`web/e2e/support/no-japanese.ts` が別々に進化し始めている（後者だけが `data-i18n-data`・textarea・レシピの処理を持つ）。02a の spec を `support/no-japanese.ts` へ寄せる。
  - **低-3** `HTTP_ERROR_PREFIX` と本文の解釈が 3 か所に重なっている（上の「重複」）。`apiErrorReason` を `materializeError`・`MoveEditGrid` の本体から呼ぶ形へ寄せられる。
  - **低-4**（質問）指示書 §9.4-1 / 報告 §0・§2.3 に対し、実装は画面の「取り込める例」（AI の出力の見本・例の 2 本・注記の技名）も日本語のまま残している。開発者が承認した「プロンプトは日本語のまま」をここまで広げた判断であり、見本の列見出しは日本語のプロンプトの出力そのものなので、筋は通っている。§7.1-4 の手動確認で、開発者がこの見え方を認めたことを記録しておくと、受理の手番での問い返しが減る。

## 良かった点

- プロンプト本文を `?raw` の `.txt` へ移しても 1 文字も変わらないことを、末尾の改行の扱いまで含めて担保している。本文の中に印のコメントを置けないという制約から逆算した解決であり、筋が良い。
- 文の断片の連結をすべて 1 キーの補間へまとめている（`importCsv.confirm.body` / `bodyWithDrafts`、`punish.materialize.skipped` の `{{skip}}`・`{{notice}}`、`exportDoc.headerWithSubtitle` で括弧の形を言語に任せる等）。
- `Trans` の `<link>` が HTML の空要素として読まれる罠を踏み、`<a>` へ直した経緯をコメントに残している（`PunishList.tsx`）。
- 全数の E2E で初めて出た赤（他の spec のコンボのレシピ）を、範囲外の語として除くだけで終わらせていない。`f7a225f` で「ステップ単位では除かない＝UI の語と同じステップを飲み込む」点まで詰めている（`E-852`）。
- 破壊確認 4 点がどれも「壊すのは 1 か所・必ず戻す」の形で、§4.8-4 は Go を変えない制約に合わせて破れ方を選び直し、その理由を書いている。
- 統合の手番で、書き出しの flag の名前が ja のまま残る漏れを自分で見つけて直している（報告 §8-2）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 依頼の指示に従い、`make e2e*`・playwright は回していない。§4.6 の E2E が赤になることは、報告 §4.2 の出力でしか確かめていない。中-1 の重なりは `character_data/*.csv` との突き合わせであり、E2E の DB の実データ（プリセットの別名・notes を含む）での件数は測っていない。
- 設計伝達レポート（02b）は未作成（Phase D）のため、02a §1 の形を踏襲しているかは判定していない（高-3 ④）。
- 不明: 中-4 のコードのうち、サービス層からラップされて返るコード（`internal/service/` 側で決まるもの）の全数は、handler の文字列リテラルからは判断できない。

---

## 取り込み結果（自動トリアージ）

製造担当（`/ipf M51-02b` の Phase C・2026-11-02）。取り込みのコミット＝`40d2076`（ほか報告の直しは完了報告のコミット）。**「高」の不採用は 0 件**（エスカレーション不要）。再レビューの往復 0 回（上限 2）。

| ID | 採否 | 理由 ・何をしたか |
|---|---|---|
| 高-1 | **採用** | `customStates.ts` の locale 引数の注記を「書き出しも画面の言語（M51-02b）」へ、失効した記述の注記に M51-02b を足した。`ComboDetailHeader.tsx` の「code→name_ja」を「画面の言語の名前（flag も M51-02b から）」へ直した |
| 高-2 | **採用** | e2e 3 本（m43-13 ・14 ・15）の注記を `ja.json` の `punish.lane.*`（キーの表は `PUNISH_LANE_LABEL_KEYS`）へ直した。ほかに消した ・名を変えた定数（`PUNISH_GUARD_TYPE_LABELS` ・`MATERIALIZED_BADGE_LABEL` ・`SETUP_PARENT_OUTCOME_LABELS` 等）を `web/` ・`internal/` で grep し、参照 0 を確かめた |
| 高-3 | **採用** | 完了報告の §5.4（最終の段 (ii)）・§9 ・「併せて更新が要るもの」・報告を書いた後の検査の再実行を埋め、`progress-log.md` に索引行を足し、設計伝達レポートを作った（Phase D）。§7 の手動確認は開発者の手番として「未実施」を明記した（製造は実施できない） |
| 中-1 | **一部採用** | 除く集合のうち UI の語と同じものを**全種類で**数えて毎回出力に出すようにした（`no-japanese.ts`）。★重なる技名 ・技の表記は除く集合に残した（02a と同じ判断＝技の選択肢「ドライブインパクト (Drive Impact) — drive_impact」のようにデータとして同じテキストノードに出るため、外すとデータで赤になる）。その代わり、技の選択肢の英語のカテゴリ名が DOM に在ることを E2E で直接見る形を足した（§4.6「目当ての値を直接見る」） |
| 中-2 | **採用** | 除くのを共通ヘッダ（`<nav>` を持つ `<header>`）だけに絞った。詳細画面の `ComboDetailHeader`（`<header>`・nav なし）は除かれない |
| 中-3 | **一部採用** | 検査の注記の「限界」に `.txt` を見ないこと ・本サブの 3 本 ・「画面の文言を `.txt` へ移して床をすり抜けさせない」を書いた。検査自体を `.txt` へ広げるのは検査の仕様の変更なので改善レーンの候補として設計伝達レポート §4 に回した |
| 中-4 | **採用** | 確定反撃の `invalid_body` ・`invalid_guard_type` ・`invalid_verdict` に en の汎用の訳文を足した（ja は空文字＝サーバの文面。02a の形）。本サブの経路のコードの全数の表を設計伝達レポート §1 に置いた |
| 中-5 | **採用** | 完了報告の §1.1（最終の変更統計）・§2.1（書き出しダイアログを開くのは**コンボ一覧とマイコンボ**＝`ComboListPage` ・`MyComboPage`。詳細は開かない）・§5.1 ・§5.3（除外の最終の形＝レシピは `data-i18n-data="recipe"` の要素で除く）を直した |
| 中-6 | **採用** | `customStates.test.ts` に flag の名前の ja ・en ・name_en 無し ・名前無しの 4 つを足した |
| 低-1 | 不採用（申し送り） | `GAUGE_*_LABEL_JA` は注記で撤去の候補と明記済み。`PUNISH_VERDICT_LABEL_KEYS` は着手前から読み手 0（旧 `PUNISH_VERDICT_LABELS`）で、本サブで増やしたものではない。撤去は `ja-label-removal-and-type-home` と一緒に後続のサブへ（設計伝達レポート §4） |
| 低-2 | 不採用（申し送り） | 02a の spec を書き換えるのは本サブの範囲の外。後続のサブが `support/no-japanese.ts` へ寄せる候補として §4 に書いた |
| 低-3 | 不採用（申し送り） | `materializeError` は検証の issue を並べる独自の分岐を持ち、`MoveEditGrid` は 02a のファイル。挙動の同値を確かめる手間に対して得が小さい。§4 に候補として書いた |
| 低-4 | 回答 | 開発者の回答は「いったん日本語のまま」であり、見本はそのプロンプトの出力の見本である（列見出し ・技名が日本語のプロンプトの形）。⇒ 同じ決定の範囲として扱った。手動確認（§7）の項目に「取り込める例が日本語のままであること」を足し、開発者が認めたかを記録できるようにした |
