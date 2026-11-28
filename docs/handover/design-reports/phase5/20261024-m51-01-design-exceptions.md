# 設計伝達レポート（例外レポート） — `M51-01`（言語の仕組み＝保存 ・既定 ・フォールバック ・`<html lang>` ・ハードコードの見張り ・エラーのコードから訳文 ・起動時の案内の日英併記）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-24。`/ipf M51-01` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M51-01-language-foundation.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/determined-carson-mihv1k`**。着手基点 `9a674f6`。言語の保存 `bcc3bed` ・エラーの訳文 `33873ae` ・日英併記 `084c1db` ・検査 `026f7eb` ・E2E `064f98a` ・修正 `5e54fd6` ・`460f33a` ・取り込み `9899cc5` ＋ docs |
| 関連 | 完了報告 `docs/progress/M51-01-completion-report.md` ／ レビュー `docs/progress/m51-01-review.md` |
| レビュー集計 | 高 1 / 中 5 / 低 4 ＝ 全 10 件。採用 10 / 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 要（`DES-002` §5.4 ・§3.1 の通知領域アイコンのメニュー（(e)） ・`DES-005` の i18n の境界 ・言語の節 ・`DES-006` §11.3 ・`web/CLAUDE.md` §1 #14 の addendum。原稿は §6）／ マイグレ 0 本 ／ 新規依存 0 ／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| API・画面 | API の経路 ・応答 ・サーバの `message` は不変（`internal/api/` の差分 0）。画面＝言語の保存 ・推定、検証のエラーの訳文 |
| Plan の承認 | 2026-10-24。§9.4-1 **(a) ブラウザストレージ** ／ §9.4-2 **撤退条件 §9.3-1 に当たり「仕組み＋共通部品へ適用」** ／ §9.4-3 **(a) `scripts/` に Python の字句解析**（3 点とも設計卓の推し） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- **最重要は §1-2（訳文の範囲と訳さなかったコード＝ハードコードを直すサブの材料）と §2-1（ログの `err` 属性）。**
- **開発者の手動確認（§7.1-4）は 5 項目とも済み**（2026-10-31。1〜4 は devContainer の dev ＋ ホストの Chrome、5 は Windows 11 の実機）。§4-1。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 言語の決まり方 ・保存（`web/src/lib/language.ts`）

- **決まる順**: (1) 保存した言語（localStorage `ui-language-v1`。値は JSON の文字列 `"ja"` / `"en"`）→ (2) `navigator.languages`（空なら `navigator.language`）を先頭から見て `ja` / `en` で始まる最初のもの → (3) `en`。
- **読めない ・壊れた（JSON でない）・対応しない（`zh` 等）・文字列でない値は「保存が無い」として (2) へ落ちる**（エラーにしない）。
- **書き手は 2 面**（設定画面の `select` ・初回ウィザードの 2 ボタン）で、どちらも `selectLanguage(i18n, lang)`＝切り替えと保存を同時に行う。**読み手は起動時の i18n の初期化だけ**（`lng: resolveInitialLanguage()`）。
- **`fallbackLng` = `en`**（訳の欠けは英語で出る）。
- **`<html lang>`** は初期化の直後と `languageChanged` のたびに `ja` / `en`（未対応は `en`）へ書き換える。`index.html` の `lang="ja"` は JS が読まれる前の値として残した。
- **★言語の一覧は `ja` ・`en` のまま**（中国語 ・韓国語のサブの手番）。
- ⇒ **`DES-002` §5.4** の「言語設定はユーザーごとに設定ファイルに保存」を「ブラウザ（端末）ごとにブラウザストレージへ保存。サーバは言語を知らない」へ、「未対応言語の場合は英語にフォールバック」に「訳の欠けも英語（`fallbackLng`）」を足してほしい。**`DES-005` の初回ウィザードの手順 2**（「ブラウザ言語から推定して初期選択」）は実装と一致した（as-built の注記で足りる）。

### §1-2 エラーのコードから訳文（`web/src/lib/api-error-message.ts`）

- **規則は 1 つ**: コードに訳のキーが在れば訳文、無ければサーバの `message`。キーは検証の issue が `errors.val.<VAL コード>`、API のエラーが `errors.api.<error.code>`。**`ja` の訳文はサーバの文面と同じ文字列**（Go の `NewAPIError` の全数と突き合わせ、51 件とも一致）。
- **訳文を持たせたもの**: `errors.val` 8 件（`VAL-C03` ・`C09` ・`C17` ・`C18` ・`S02` ・`S04` ・`S05` ・`S06`）／ `errors.api` 43 件（1 コード 1 文面で、文面が日本語の固定の文字列のもの）。
- **適用した経路**: `ValidationDisplay`（コンボ編集 ・詳細の昇格 ・セットプレイ編集）・`DuplicateWarning` の issue の行 ・確定反撃の生成 ／ 採用の失敗（`materializeError`）・コンボ ／ セットプレイの保存の失敗（`classifySaveError` の `message`）。
- **★共通の経路は無かった**（撤退条件 §9.3-1）。エラーを投げる関数は 9 系統 ・エラーのクラスは 5 種類（`lib/http-interceptor.ts:10-14` 自身が「統一していない」と書く）。
- **★訳さなかったコード（ハードコードを直すサブの材料）**:
  - **1 コードに複数の文面**: `internal_error`（60 呼び出し ・24 文面）・`not_found`（32 ・8）・`invalid_id`（28 ・4 ＋ 確定反撃の `badRequest`）・`invalid_request`（27 ・8 ＋ auth）・`invalid_query`（9 ・9）・`invalid_query_parameter`（10 ・9）・`invalid_query_param`（6 ・6）・`invalid_character_id`・`invalid_game_id`・`database_busy`・`version_conflict`・`validation_failed`
  - **文面が動的**: `alias_conflict` ・`preset_limit_exceeded` ・`rush_target_invalid` ・`invalid_guard_type` ・`invalid_verdict` ・auth の `password_*`。`invalid_body`（確定反撃。文面は 1 つだが `badRequest` 経由で数えから漏れた）
  - **サーバの文面が英語**: `combo_not_in_trash` ・`not_implemented` ・`request_body_too_large` ・`too_many_attempts`
  - **`VAL-*`**: 値を文面に埋め込む（`C04` ・`C05` ・`C10` ・`C13` ・`RANGE` ・`C11` ・`C15` ・`C08` ・`C12` ・`S03`）・文面が 2 つ（`C01` ・`C02` ・`S01`）・件数を埋め込む警告（`C14` ・`R01`〜`R04` ・`S07`）
- **★適用していない画面の経路**: `preset/errorMessage.ts` ・`useTagFormDialog` ・backup ・auth ・`fetchJSON`（code を失う）・`useRestoreCombo` / `usePermanentDelete` ・`MoveEditGrid` ・`PunishList` ・`HiddenItemsPanel`。**データ移行の告知の `message`**（`internal/infra/datadir` の `res.Message`）も訳していない（告知は `reason` ・`status` のコードを持つ）。
- ⇒ **`DES-006` §11.3**「エラー・警告メッセージは翻訳キー経由で管理し」に、as-built として「**サーバは日本語の `message` を返し、画面がコードから訳文を引く。訳文の無いコードはサーバの `message`**。キーは `errors.val` / `errors.api`」を足してほしい。**`DES-002` §4.3** に「`code` は画面の訳文のキーでもある＝**1 つのコードに 1 つの文面**を保つと訳せる」の注記を勧める（設計判断として申し送り）。

### §1-3 ハードコードの見張り（`scripts/check-ui-japanese-literals.sh`）

- 数えるもの: `git ls-files` の `web/src/**/*.ts(x)` から `.test.` ・`.spec.` ・`export-test-helpers.ts` ・`*.fixture.ts` を除いた 398 本で、**コメントの外に日本語の文字がある行**。Python の字句解析で、TypeScript の AST と行の集合が完全に一致することを確かめた（1001 ＝ 1001）。
- **床 994 行**（印で除いた 7 行を除く）。**印 `i18n-allow:<理由>` の行にも床 7**（増えたら赤）。減ったら「少ない」と出すだけで、床を下げよとは言わない。自己検査は `web/` 無しで走る（設計卓でも `check-artifact-integrity.sh` が緑）。
- `docs/process/rules-machine-checks.md` の表に 1 行足した（1.8.0）。
- ⇒ `DES-002` §5.4「UIテキストはすべて翻訳キー経由で参照し、ハードコードしない」の下に「**ロケールの外の日本語は本検査が床で見張る（増えたら赤）**」を足すことを勧める。

### §1-4 起動時の案内の日英併記（全数）

- **表題 ・トレイの項目名は「日本語 / English」の 1 行**（既存の `startup_schema.go` の表題と同じ形）。例「ブラウザで開く / Open in browser」「Tacpendium を起動できませんでした / Tacpendium could not start」。
- **ツールチップ**は `Tacpendium 稼働中 / running\n<URL>`（128 要素の UTF-16 に収まることをテストで固定）。
- **本文**は `bilingual(ja, en)`（日本語 → 空行 → 英語）か 1 行の併記。全数は完了報告 §2.4（表題 3 ・項目名 6 ・終了確認 ・ツールチップ ・本文 約 25 ・コンソールの起動案内 11 行 ・stderr 3）。
- **ログのメッセージ**は着手前の日本語のまま（`logTitle` が併記の日本語の側を返す。テストで 9 つの値を逐語で固定）。
- **★`config.ValidateDataPath` の文面は PUT /api/config の `message` でもあるため 1 字も変えず**、起動の経路（`validate`）でだけ英語を足す。
- **配布の README**（`docs/usermanual/dist-readme.txt` → `README.txt`）のトレイの項目一覧も併記にした。
- ⇒ **`DES-002` §3.1 の「(e) 通知領域アイコンのメニュー——6 項目」の表のラベル（6 件）とツールチップ（`Tacpendium 稼働中\n<URL>`）が失効した。** 併記の文字列へ直してほしい（`cmd/tacpendium/tray.go` の定数が正）。あわせて同節の近くに「起動時の案内 ・MessageBox ・トレイは日英併記（起動時はフロントの言語を読めない）」を 1 行足すことを勧める。

---

## §2 契約・設計に反する独自判断

### §2-1 エラーの文面を併記にしたため、ログの `err` 属性の中身も併記になった

- **何に反しうるか**: 指示書 §4.6「**ログの文言は変えない**（ログは `slog` のキーで読む）」。
- **実装**: **ログのメッセージ（キー）は不変**である（`logTitle`。`cmd/tacpendium/notify.go`）。ただし `reportFatal` ・`notifyProblem` は `slog.Error(msg, slog.String("err", errText(err)))` でエラーの文面を属性に載せる。**表示のために併記にしたエラー**（引数 ・LAN の IP ・`allowed_hosts` ・desktop のエラー ・移行中の `res.Err` 等）は、ログの `err` 属性にも併記で出る。
- **なぜ**: `err` 属性は表示と同じエラーの文面であり、ログ用に別の文面を持たせるにはエラーの型を分ける必要がある（全数で約 15 箇所）。指示書の括弧書き「slog のキーで読む」を「メッセージのキーを変えない」と読んだ。
- **裁定してほしいこと**: この読みでよいか。`err` 属性も変えてはならないなら、併記を表示の層（`fatalMessage` ・`notifyProblem` の `alert` の手前）へ移す形に直す。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 開発者の回答 | 結果 |
|---|---|---|
| §9.4-1 保存の置き場 | 「ブラウザストレージ (推奨)」 | `ui-language-v1`（台帳 #14） |
| §9.4-2 訳文の範囲（撤退条件に当たった） | 「仕組み＋共通部品へ適用 (推奨)」 | §1-2 |
| §9.4-3 検査の置き場 | 「scripts/ に Python 字句解析 (推奨)」 | §1-3 |
| 誤ってコミットしたビルドの生成物（22MB）の外し方 | 「--amend で外す (推奨)」 | push 前に `git commit --amend` で外した |

### 3-2 推測で進めた点（指示書 §9.2）

- 英語の訳文の文面 ・キー名（`errors.val` / `errors.api` ・`ui-language-v1`）・印の書式 `i18n-allow:` ・テストの名前。
- **テストの環境を日本語のブラウザに揃えた**（`web/src/test/setup-language.ts` を `vite.config.ts` の `test.setupFiles` に ・`web/playwright.config.ts` の `locale: "ja-JP"`）。jsdom ・Playwright の既定のブラウザ言語は英語で、既存のテスト（実物の i18n を読む Vitest 約 56 本 ・日本語の文言を見る E2E 97 本）が英語で走ってしまうため。
- **`ValidateDataPath` の英語**は、Plan で書いた sentinel error ではなく、文面の定数と英語の対の表で足した（同関数は `error` ではなく文字列を返すため）。
- E2E の (3)（検証のエラーが英語で出る）は、昇格の応答を `page.route` で `VAL-C09` に差し替えて見た（実物の昇格で出る `VAL-C15` は訳文を持たないため）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 開発者の手動確認（指示書 §7.1-4）— 5 項目とも済み（2026-10-31）

- 1〜4（設定で英語 → 再読み込み ・再起動 ／ ウィザードで英語 ／ 英語のブラウザの新しいプロファイルで初回が英語 ／ 検証のエラーが英語）: ○。devContainer の dev（`go run` ＋ `pnpm run dev`）とホストの Chrome。
- 5（Windows のトレイの項目名 ・ツールチップ ・終了の確認 ・起動の失敗の MessageBox ・二重起動）: ○。Windows 11 の実機（`make build-windows` の exe。本番のデータと分けた）。起動の失敗の本文の逐語は完了報告 §7。
- ★4 は `VAL-C18`（確定反撃に採用済みのコンボのヒット種別の変更）で確かめた。セットプレイの重複は既存の専用の文言で出るため、訳文の経路の確認にならない。

### §4-2 共通ヘッダの「言語切替」は実装に無い

- `DES-005` の共通ヘッダの表（125 行付近）は「言語切替 | 日本語/English切替」を置くが、実装のヘッダに言語の切り替えは無い（切り替えは設定画面 ・初回ウィザードだけ）。本サブでは足していない（設計書に無い機能を足さない＝`AGENTS.md` §10 の逆向きだが、指示書の範囲の外）。
- 候補: 新規の followup 行 `header-language-switch-missing`（何が起きるか＝設計書の表と実装が食い違う ／ 根拠＝`DES-005` 125 行 ・`web/src/components/Header.tsx` に `changeLanguage` が 0 件 ／ 割付の候補＝ハードコードを直すサブ、または表の行を消す CHANGE）。

### §4-3 リリースノートの原稿（1 行）

- 選んだ画面の言語を覚えるようになりました（ブラウザごと）。初めて開いたときはブラウザの言語に合わせ、日本語 ・英語以外のときは英語で開きます。入力の検証のエラーの一部と、通知領域のアイコン ・起動時の案内も英語で読めるようになりました。

### §4-4 followup の処遇の材料

- `i18n-missing-key-not-detected`（`M51-RESEARCH-01` §7）: 本サブで変えた点＝`fallbackLng` が `en` になり、`ja` に無いキーは英語で、`en` に無いキーはキーそのものが出る。参照しているキーが在るかを見る検査は今も無い（状態の更新の材料。既存行の更新は設計卓の手番）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff 9a674f6 -- internal/api/ migrations/ docs/design/ go.mod web/package.json` が空。
- サーバの `VAL-*` の文面: `internal/service/validation/` ・`internal/service/setup/` の差分 0。
- `ValidateDataPath` の API の文面: `TestValidateDataPath_APIMessageUnchanged`（`internal/config/bilingual_startup_test.go`）。
- ログのメッセージ: `TestLogTitle_KeepsLogMessagesUnchanged` ・`TestReportFatal_LogsJapaneseTitleOnly` ・`TestNotifyProblem_LogsJapaneseLabelOnly`（`cmd/tacpendium/bilingual_startup_test.go`）。
- 画面の直書きの文字列: 7 行に行末の印を足しただけ（`git diff 9a674f6 -- web/src/features` の該当行）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] **`DES-002` §5.4**: 保存の置き場を「ブラウザ（端末）ごと・`ui-language-v1`」へ。決まる順（保存 → ブラウザの言語 → 英語）・`fallbackLng` = en ・`<html lang>` の追随。ハードコードは `check-ui-japanese-literals.sh` が床で見張る（§1-1 ・§1-3）。
- [ ] **`DES-002` §3.1 の通知領域アイコンのメニュー（(e)）**: 6 項目のラベルとツールチップを日英併記の文字列へ。起動時の案内 ・MessageBox ・トレイは日英併記（§1-4）。
- [ ] **`DES-002` §4.3**（任意）: `code` が画面の訳文のキーでもあること・1 コード 1 文面の勧め（§1-2）。
- [ ] **`DES-006` §11.3**: 画面がコードから訳文を引く形 ・キーの置き場 ・訳文の無いコードはサーバの `message`（§1-2）。
- [ ] **`DES-005`**: 初回ウィザードの手順 2 ・設定画面の言語選択に「選んだ言語は保存される（ブラウザごと）」の as-built。「固定 ja」の境界の注記（1527 ・1586 ・2015 行）は本サブでは変えていない（直すのはハードコードを直すサブ。境界の注記を改めるのもその手番）。
- [ ] **`web/CLAUDE.md` §1 #14 の addendum**: 台帳へ `ui-language-v1` を足した（本サブで記入済み。CHANGE 番号は未採番＝`D-293`）。
- [ ] マイグレ: なし。
- 番号は起票時に registry で採番すること。

---

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい**（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

1. **ブラウザの言語を既定にすると、テストの環境の言語が効き始める。** jsdom の `navigator.languages` は `["en-US","en"]` 固定、Playwright も既定は英語である。既定を推定にする変更は、Vitest の `setupFiles` ・Playwright の `locale` でテストの言語を固定する作業と対で計画すること。
2. **純関数から i18n の初期化モジュール（`@/lib/i18n`）を import すると、react-i18next をモックするテストへ `initReactI18next` が届き、モックに無い export で落ちる。** 部品の外で訳文を引くときは i18next の既定のインスタンスを直に使う。★対象の数ファイルのテストは緑で、全数で初めて赤になった——触ったモジュールの import の推移閉包で落ちるため、段 (i) の絞り込みでは見えない。
3. **表題 ・ラベルがログのメッセージを兼ねる設計では、表示の文言を変えるとログが変わる。** 文言の多言語化の前に「その定数が slog のメッセージに渡っていないか」を grep する。
4. **`cmd/<name>` の中で `go build ./` を打つと、`<name>` という名前の実行ファイルができ、ルートの `.gitignore`（`/tacpendium`）に当たらない。** `git add <ディレクトリ>` で一緒にコミットされる。⇒ ビルドの確かめは `go build ./...`（出力を捨てる）か `go vet` で行う。
