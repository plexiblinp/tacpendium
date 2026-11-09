# M51-01 完了報告 — 言語の仕組み（保存 ・既定 ・フォールバック ・`<html lang>` ・ハードコードの見張り ・エラーのコードから訳文 ・起動時の案内の日英併記）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M51-01-language-foundation.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M51-01-review-checklist.md` v1.0.0 |
| 実施日 | 2026-10-24 |
| ブランチ | `claude/determined-carson-mihv1k`（着手基点 `9a674f6`＝`f9f3f6b` より後であることを `git merge-base --is-ancestor` で確かめた） |
| 製造 CLI | `/ipf M51-01`（`implement_plan_full`） |
| 段 | 段 (ii)（Go ・debug タグ ・Windows のビルド ・Vitest ・E2E の全数 ＋ 常設の検査） |

---

## 0. Plan の承認（§9.4 ・開発者の決定の引用）

Plan Mode で §3.3 の実査と §9.4 の 3 点を示し、開発者が次を選んで承認した（2026-10-24）。

| 点 | 開発者の回答（逐語） | 決まった形 |
|---|---|---|
| §9.4-1 言語の保存の置き場 | 「ブラウザストレージ (推奨)」 | localStorage の `ui-language-v1`。`web/CLAUDE.md` §1 の台帳 #14 |
| §9.4-2 エラーの訳文の範囲（★撤退条件 §9.3-1 に当たった＝共通の経路が無い） | 「仕組み＋共通部品へ適用 (推奨)」 | 訳文を引く関数 ＋ 検証を描く共通の部品 4 つ ・保存の分類へ適用。訳文は `VAL-*` 8 件 ・1 コード 1 文面の 43 件。画面ごとの request 関数への適用はハードコードを直すサブ（`M51-overview` §3）へ送る |
| §9.4-3 検査の置き場 | 「scripts/ に Python 字句解析 (推奨)」 | `scripts/check-ui-japanese-literals.sh`。行単位 ・ベースライン固定型 |

**★作業中にもう 1 件、開発者に確かめた**: コミット `9e48f69` にビルドの生成物 `cmd/tacpendium/tacpendium`（22MB）を誤って入れた（`cmd/tacpendium` の中で `go build ./` を打った。ルートの `.gitignore` は `/tacpendium` だけを無視する）。push の前であり、開発者の回答「--amend で外す (推奨)」に従って `git commit --amend` で外した（`084c1db`。`git show --stat HEAD` にバイナリが無いことを確かめた）。

---

## 1. 作ったもの（§1.2 の 1〜6）

| # | 作ったもの | 主なファイル |
|---|---|---|
| 1 | 選んだ言語を保存する（設定画面 ・初回ウィザードの両方が `selectLanguage` を通す） | `web/src/lib/language.ts`（新規）・`SettingsSectionBasic.tsx` ・`Step02Language.tsx` ・`web/CLAUDE.md` §1 #14 |
| 2 | 保存が無いときは `navigator.languages` から推定（`ja*` → ja ／ `en*` → en ／ それ以外 → en）。`fallbackLng` を `en` にした | `web/src/lib/language.ts` ・`web/src/lib/i18n.ts` |
| 3 | `<html lang>` を初期の言語と切り替えに合わせる | `web/src/lib/i18n.ts`（`applyHtmlLang` を初期化の直後と `languageChanged` で呼ぶ） |
| 4 | ロケールの外の日本語を見張る検査（床 994 行 ・印で除いた行 7） | `scripts/check-ui-japanese-literals.sh`（新規）・`docs/process/rules-machine-checks.md` |
| 5 | API のエラーを、コードに訳文が在れば訳文、無ければサーバの `message` で出す | `web/src/lib/api-error-message.ts`（新規）・`ValidationDisplay.tsx` ・`DuplicateWarning.tsx` ・`materializeError.ts` ・`saveError.ts` ・locales の `errors.val` / `errors.api` |
| 6 | トレイ ・MessageBox ・起動時の案内 ・コンソールの起動案内を日英併記にする（ログの文言は変えない） | `cmd/tacpendium/{notify,tray,instance,args,main,startup_schema}.go` ・`internal/desktop/*` ・`internal/config/{config,allowed_hosts}.go` ・`internal/infra/datadir/migrate.go` |

あわせて、テストの環境を日本語のブラウザに揃えた（下の §8-1）: `web/src/test/setup-language.ts`（新規。`vite.config.ts` の `test.setupFiles`）・`web/playwright.config.ts` の `locale: "ja-JP"`。

### 1.1 変更統計（`E-225`＝新規のつもりのファイルが `+` だけか）

`git diff --stat 9a674f6 -- . ':!docs'`（コード ・テスト ・検査。報告書類は除く。**最終のコード `9899cc5` で採った**＝レビュー 高-1 の取り込み）:

```
 README.txt                                         |  12 +-
 cmd/tacpendium/args.go                             |   6 +-
 cmd/tacpendium/bilingual_startup_test.go           | 221 +++++++++++
 cmd/tacpendium/instance.go                         |   6 +-
 cmd/tacpendium/main.go                             |  21 +-
 cmd/tacpendium/notify.go                           |  36 +-
 cmd/tacpendium/startup_schema.go                   |   5 +-
 cmd/tacpendium/tray.go                             |  39 +-
 internal/config/allowed_hosts.go                   |  10 +-
 internal/config/bilingual_startup_test.go          |  59 +++
 internal/config/config.go                          |  35 +-
 internal/desktop/bilingual_test.go                 |  27 ++
 internal/desktop/desktop.go                        |  12 +-
 internal/desktop/desktop_other.go                  |   2 +-
 internal/desktop/tray_windows.go                   |   6 +-
 internal/infra/datadir/migrate.go                  |  11 +-
 scripts/check-ui-japanese-literals.sh              | 409 +++++++++++++++++++++
 web/CLAUDE.md                                      |   2 +
 web/e2e/m51-01-language-persistence.spec.ts        | 119 ++++++
 web/playwright.config.ts                           |   3 +
 .../features/combo/components/DuplicateWarning.tsx |   3 +-
 .../features/combo/components/ModifiersEditor.tsx  |   2 +-
 .../features/combo/components/RecipeBuilder.tsx    |   2 +-
 .../combo/components/ValidationDisplay.tsx         |   8 +-
 web/src/features/combo/inputResolution.ts          |   6 +-
 web/src/features/combo/saveError.ts                |   8 +-
 web/src/features/config/SettingsSectionBasic.tsx   |  10 +-
 .../navigation-guard/NavigationGuardProvider.tsx   |   2 +-
 web/src/features/punish/materializeError.test.ts   |   5 +-
 web/src/features/punish/materializeError.ts        |  18 +-
 .../setup/components/SetupRecipeEditor.tsx         |   2 +-
 web/src/features/wizard/Step02Language.test.tsx    |  33 ++
 web/src/features/wizard/Step02Language.tsx         |  15 +-
 web/src/lib/api-error-message.test.tsx             | 102 +++++
 web/src/lib/api-error-message.ts                   |  64 ++++
 web/src/lib/i18n.test.ts                           |  28 ++
 web/src/lib/i18n.ts                                |  10 +-
 web/src/lib/language.test.ts                       | 122 ++++++
 web/src/lib/language.ts                            |  92 +++++
 web/src/locales/en.json                            |  57 +++
 web/src/locales/ja.json                            |  57 +++
 web/src/locales/locales.test.ts                    |   3 +-
 web/src/test/setup-language.ts                     |  14 +
 web/vite.config.ts                                 |   2 +
 44 files changed, 1617 insertions(+), 89 deletions(-)
```

**新規ファイル（12 本）はどれも `+` だけである**（`bilingual_startup_test.go` ・`internal/config/bilingual_startup_test.go` ・`internal/desktop/bilingual_test.go` ・`check-ui-japanese-literals.sh` ・`m51-01-language-persistence.spec.ts` ・`api-error-message.{ts,test.tsx}` ・`i18n.test.ts` ・`language.{ts,test.ts}` ・`setup-language.ts` ・`Step02Language.test.tsx`）。`README.txt` は `docs/usermanual/dist-readme.txt` からの生成物である（`check-dist-readme.sh --write`）。docs の側は `docs/process/rules-machine-checks.md`（+2/-1）・`docs/usermanual/dist-readme.txt`（6 行の置き換え）だけ。作る前に同名が無いことを `ls` で確かめた（`web/src/test/` は空のディレクトリも無かった）。

### 1.2 変えていないもの（§2.2 ・§7.1-2）

- `migrations/` ・`docs/design/` ・`docs/handover/`（`followup-backlog.md` を含む）・`go.mod` ・`web/package.json`: 差分なし。新規依存なし（言語の検出は `navigator.languages` を自前で読む）。
- **サーバの `message` の文面**: 変えていない。`internal/api/` の差分は 0 行。`ValidationDisplay` 等が表示する `VAL-*` の文面（`internal/service/validation` ・`internal/service/setup`）も 0 行。**★`config.ValidateDataPath` の戻り値は PUT /api/config の `message` でもあるため、文面を定数へ移しただけで 1 字も変えていない**（`TestValidateDataPath_APIMessageUnchanged`）。英語は起動の経路（`validate`）でだけ足す。
- **画面の文言の直書き**: 変えていない（7 行に行末の印 `// i18n-allow:` を足しただけ。文字列は不変）。

---

## 2. 仕様（as-built）

### 2.1 言語の決まり方（`web/src/lib/language.ts`）

1. 保存した言語（`ui-language-v1`。JSON の文字列）→ 2. `navigator.languages`（空なら `navigator.language`）を先頭から見て、`ja` か `en` で始まる最初のもの → 3. `en`。
- 読めない値 ・壊れた値（JSON でない）・対応しない値（`zh` 等）・文字列でない値は「保存が無い」として 2 へ落ちる（エラーにしない）。
- 選ぶ箇所（設定画面の `select` ・ウィザードの 2 ボタン）はすべて `selectLanguage(i18n, lang)` を通し、切り替えと保存を同時に行う。選択中の判定は `normalizeLanguage(i18n.resolvedLanguage ?? i18n.language)`（`en-US` 等の地域つきの値も `en` に寄せる）。
- `<html lang>` は `applyHtmlLang` が `ja` / `en`（未対応は `en`）で書く。初期化の直後と `languageChanged` のたび。
- **★言語の一覧は `ja` ・`en` のまま**（中国語 ・韓国語のサブ＝`M51-overview` §3 の手番）。

### 2.2 エラーのコードから訳文（`web/src/lib/api-error-message.ts`）

- `translateValidationIssue(issue, t?)`: `errors.val.<code>` に訳文が在れば訳文、無ければ `issue.message`。
- `translateApiErrorCode(code, serverMessage, t?)`: `errors.api.<code>` に訳文が在れば訳文、無ければ `serverMessage`。
- キーが在るかは `t(key, { defaultValue: "" })` が空（またはキーそのもの）かどうかで見る（`combo-io/formatIssue.ts` と同じ形）。`t` を渡さないときは **i18next の既定のインスタンス**（`@/lib/i18n` が初期化するもの）の今の言語で引く。
- **★`@/lib/i18n` を import しない**（`460f33a`）。同モジュールは react-i18next の `initReactI18next` を読むため、純関数の `classifySaveError` から届くと、react-i18next をモックするテスト（`ComboDetailPage` ・`SetupEditorPage` ・`PromoteToFinalButton` 等の 5 ファイル）が「モックに無い export」で落ちた（段 (ii) の Vitest で実際に踏んだ）。i18next の既定のインスタンスは `@/lib/i18n` と同じ物であり、アプリの動きは変わらない。初期化されていないとき（i18n を読まないテスト）は `t` がキーを返し、サーバの `message` へ落ちる。
- **適用した経路（4 つ ＋ 保存の分類）**: `ValidationDisplay`（コンボ編集 ・コンボ詳細の昇格 ・セットプレイ編集）・`DuplicateWarning` の issue の行 ・`materializeError`（確定反撃の生成 ／ 採用の失敗）・`classifySaveError`（コンボ ・セットプレイの保存の失敗の `message`）。
- **訳文を用意したもの**:
  - `errors.val`（8 件）: `VAL-C03` ・`C09` ・`C17` ・`C18` ・`S02` ・`S04` ・`S05` ・`S06`（どれもサーバの文面が 1 つで、値を埋め込まない）。
  - `errors.api`（43 件）: 1 コード 1 文面で、文面が日本語の固定の文字列のもの（`alias_move_not_found` 〜 `user_not_found`。全数は `web/src/locales/ja.json` の `errors.api`）。
  - **`ja` の訳文はサーバの文面と同じ文字列である。** 作るときに Go の AST で `NewAPIError` / `NewAPIErrorWithDetails` の呼び出しを全数拾い（scratchpad の自作ツール。リポジトリには置いていない）、コードごとの文面を突き合わせて 51 件すべての一致を確かめた（不一致 0）。
- **訳さなかった `code` の一覧**（ハードコードを直すサブの材料。§9.4-2 の範囲の外）:
  - **1 つのコードに複数の文面**: `internal_error`（60 呼び出し ・24 文面）・`not_found`（32 ・8）・`invalid_id`（28 ・4 ＋ 確定反撃の `badRequest` 経由）・`invalid_request`（27 ・8 ＋ auth の `badRequest`）・`invalid_query`（9 ・9）・`invalid_query_parameter`（10 ・9）・`invalid_query_param`（6 ・6）・`invalid_character_id`（4 ・2 ＋ 確定反撃）・`invalid_game_id`（2 ・2）・`database_busy`（5 ・2）・`version_conflict`（3 ・2）・`validation_failed`（2 ・2）
  - **文面が動的（`err.Error()` ・変数）**: `alias_conflict` ・`preset_limit_exceeded` ・`rush_target_invalid` ・確定反撃の `invalid_guard_type` ・`invalid_verdict`、auth の `password_*`（`badRequestCode` 経由）、`invalid_body`（確定反撃。文面は 1 つだが `badRequest` 経由で数えから漏れた。次のサブで足せる）
  - **サーバの文面が英語**: `combo_not_in_trash` ・`not_implemented` ・`request_body_too_large` ・`too_many_attempts`（画面は既に専用の文言を持つ＝`M53-03`）
  - **`VAL-*` で訳さなかったもの**: 値を文面に埋め込むもの（`C04` ・`C05` ・`C10` ・`C13` ・`RANGE` ・`C11` ・`C15`〔欄の名前〕・`C08` ・`C12` ・`S03`〔id ・番号〕）・文面が 2 つ（`C01` ・`C02` ・`S01`）・件数を埋め込む警告（`C14` ・`R01`〜`R04` ・`S07`）。CSV の取込の `VAL-I*` ・`VAL-ENUM` は既存の `comboImport.val.*`（`formatIssue`）が受け持つ。
- **★適用していない経路**（画面ごとの request 関数。次のサブ）: `preset/errorMessage.ts` ・`useTagFormDialog` ・`backup` ・`auth` ・`fetchJSON`（code を失う）・`useRestoreCombo` / `usePermanentDelete` ・`MoveEditGrid` ・`PunishList` ・`HiddenItemsPanel` 等。
- **★サーバの通知の API の文面（データ移行の告知 `res.Message`）も訳していない**（`internal/infra/datadir` の `migrate.go` ・`decide.go` ・`stranded.go` ・`verify.go` ・`copy.go` と `cmd/tacpendium/main.go:172,192,195`。告知は `reason` ・`status` のコードを持つので、次のサブで画面がコードから引ける）。

### 2.3 ハードコードの見張り（`scripts/check-ui-japanese-literals.sh`）

- 数えるもの: `git ls-files` の `web/src/**/*.ts(x)` のうち、`.test.` ・`.spec.` ・`export-test-helpers.ts` ・`*.fixture.ts` を除いた 398 本で、**コメントの外に日本語の文字**（`M51-RESEARCH-01` §1.2 の範囲）がある行（`ファイル:行`）。
- 字句解析（Python ・標準ライブラリだけ）: 行コメント ・ブロックコメントを外し、文字列 ・テンプレート（`${}` の入れ子）・正規表現リテラル（行内で閉じるときだけ）・JSX のテキストを区別する。
- **★数え方の検証**: TypeScript の AST（`web/node_modules/typescript` 5.9.3 で `StringLiteral` ・テンプレートの断片 ・`JsxText` ・`RegularExpressionLiteral` の日本語の字がある行を集めた。scratchpad の一時スクリプト）と、行の集合が**完全に一致した**（1001 行 ＝ 1001 行、片側だけの行 0）。一致させるまでに 1 度だけずれを直した（行内で閉じない `/` を正規表現として読み、改行を飛ばしていた）。
- 床 ＝ **994 行**。印 `i18n-allow:<理由>` で除いた行 ＝ **7 行**（開発用の `console.warn` 3 〔`ModifiersEditor.tsx:53` ・`RecipeBuilder.tsx:92` ・`SetupRecipeEditor.tsx:115`〕・Provider の外での `throw` 1 〔`NavigationGuardProvider.tsx:84`〕・入力の照合用の正規表現の断片 3 〔`inputResolution.ts:384,386,393`〕）。印で除いた行の件数は毎回出力に出る。
- 増えたら exit 1。減ったら「少ない」と出すだけで、床を下げよとは言わない。走れないとき（python3 が無い ・対象 0 本）は exit 2。
- **印の行にも床がある**（`ALLOW_BASELINE=7`。増えたら exit 1＝レビュー 中-1 の取り込み）。印を足して床を骨抜きにする経路を塞ぐ。
- 限界: `git ls-files` を基準にするため、追跡していない新規ファイルは数えない（コミットの前に回せば足りる）。
- `--self-test` は一時ファイルだけで走り、`web/` を必要としない（陽性 4 ・陰性 4 ・印 1 ・選別 1）。`check-artifact-integrity.sh` が自動で拾い「自己検査が通る」を確かめた。
- **★RESEARCH の 879 行より多い理由**: 同報告は開発用 ・照合用を別に数えた（＋11）うえ、基準の `f9f3f6b` の後に `M43-15` ・`M53-03` 等が直書きを足した。今回の数は今の HEAD を AST で数えた値と一致している。

### 2.4 起動時の案内の日英併記（全数）

| 面 | 箇所 | 形 |
|---|---|---|
| MessageBox の表題 | `notifyTitleStartupFailed` ・`notifyTitleTrayFailed`（`notify.go`）・`notifyTitleAlreadyRunning`（`instance.go`） | 「日本語 / English」の 1 行（`startup_schema.go` の既存の表題と同じ形） |
| トレイの項目名 | 6 件（`tray.go`） | 同上（例「ブラウザで開く / Open in browser」） |
| トレイの終了確認 ・ツールチップ | `trayQuitPrompt` ・`trayTooltipRunning`（「稼働中 / running」） | 本文は日本語 → 空行 → 英語（`bilingual` と同じ形）。ツールチップは 127 要素以内（テストで固定） |
| MessageBox の本文 | 設定ファイルの置き場（`fatalMessage`）・メニューの失敗（`tray.go:74,81`）・二重起動で開けなかった（`instance.go:96`）・アイコンを出せなかった（`tray.go` の `runResident`）・引数（`args.go`）・LAN の IP が無い（`main.go` の `buildAllowedOrigins`）・desktop のエラー 6（`desktop.go`）・Windows のトレイのエラー 3（`tray_windows.go`）・`allowed_hosts` の検証 4（`allowed_hosts.go`）・`database.path` / `logging.file` の検証 3（`config.go` の `validate`）・別のプロセスが移行中（`migrate.go` の `res.Err`） | `bilingual` か「日本語 / English」の 1 行 |
| コンソール | 起動案内 11 行（`printStartupNotice`）・移行の告知を保存できなかった（`main.go:214`）・移行中の案内（`migrate.go` の `res.Message`。`StatusBlocked` は告知の API に載らない）・確認ダイアログ非対応（`desktop_other.go`） | 各行の後に英語の行（起動案内）／ 1 行の併記 |

- **★ログの文言は変えていない**: 表題とトレイの項目名は `slog.Error(title, …)` のメッセージを兼ねていた（`notify.go:104,162` 相当）。併記にした値の日本語の側を返す `logTitle` を通して渡す（`TestLogTitle_KeepsLogMessagesUnchanged` が着手前の 9 つの値を逐語で固定 ・`TestReportFatal_LogsJapaneseTitleOnly` ・`TestNotifyProblem_LogsJapaneseLabelOnly`）。**★ただしエラーの文面を併記にしたものは、ログの `err` 属性の中身も併記になる**（メッセージのキーは不変。`err` 属性は表示と同じエラーの文面である）。
- 表示されない文言（`desktop.ErrUnsupported` ・ico の解析のエラー ・`stranded.go` ・`copy.go` の捨てられる値）は触っていない。
- **★計画からの変更 1 点**: Plan は `ValidateDataPath` を sentinel error にして `errors.Is` で英語を足すと書いたが、同関数は `error` ではなく文字列を返す。⇒ 文面を定数（`msgDataPath*`）へ移し、英語の対の表（`dataPathMessageEN`）を `validate` の中で引く形にした（API の文面は不変）。

---

## 3. 着手前の確認（§3.3）

1. 基準: HEAD `9a674f6` は `f9f3f6b` より後。報告の行番号は、触る箇所（`i18n.ts:11-12` ・`SettingsSectionBasic.tsx:43-55` ・`Step02Language.tsx:18,25` ・`index.html:2` ・`startup_schema.go:309` ・`tray.go:34-42` ・`notify.go:15-16` ・`instance.go:21` ・`main.go:777-807`）で今もそのとおりだった。
2. 重なり: `M43-15`（PR #399）・`M53-03`（PR #398）・`M53-04`（PR #397）はいずれも main へマージ済み ・受理済み（`D-1211` ・`D-1213` ・`D-1215`）。`cmd/tacpendium/main.go` は `M53-03` / `04` が触ったファイルだが、取り込み済みであり、本サブが触る行（`printStartupNotice` ・`buildAllowedOrigins` ・移行の告知の警告）は別の行である。
3. 保存の置き場の案: §0（開発者の決定）。
4. **言語を選ぶ箇所は 2 つ**（設定画面 ・初回ウィザード）。本番で `changeLanguage` を呼ぶのはこの 3 箇所だけで、どれも `selectLanguage` へ置き換えた。テストでは `AppUpdate.test.tsx` ・`TooManyAttempts.test.tsx` が呼ぶ（保存はしない。変えていない）。★`DES-005` の共通ヘッダの表にある「言語切替」は実装に無い（本サブでは足さない。設計伝達レポートへ）。
5. **API のエラーを描く共通の経路は無い**（`lib/http-interceptor.ts:10-14` 自身がそう書く）。エラーを投げる関数は 9 系統（`fetchJSON` ・combo の `ApiError` ＋ `requestJSON` ・setup ・preset ・auth ・backup ・tag ・`useRestoreCombo` / `usePermanentDelete` ・`useDeleteCombo` / combo-io）、エラーのクラスは 5 種類。`VAL-*` を描く箇所は 4 つ（`ValidationDisplay` ・`DuplicateWarning` ・`formatIssue` ・`materializeError`）。**⇒ 撤退条件 §9.3-1 に当たり、案を並べて開発者が §0 の形を選んだ。** コードの全数は §2.2。
6. 起動時の文言の全数: §2.4。既に併記だったのは `startup_schema.go` の 18 回（`bilingual`）と表題 2 つ。★表題が slog のメッセージを兼ねること ・`ValidateDataPath` が API の文面を兼ねること ・ツールチップが 128 要素で切れることを計画で示した。
7. 数え方: AST で数えることはできるが、設計卓のセッションには `web/` が無い（sparse-checkout）ため、AST に頼る自己検査は `check-artifact-integrity.sh` を赤にする。⇒ Python の字句解析を推し、開発者が選んだ（§0）。
8. 段 (ii) の基準値（着手基点 `9a674f6` で実測。全量をファイルへ落とした）:

```
$ make test-go-debug > go.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0            # ok 73 / --- FAIL 0
$ make test-web > web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  265 passed (265)
      Tests  3549 passed (3549)
$ make e2e > e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
  492 passed (11.5m)
```

9. **想定外の影響**: jsdom は `navigator.languages` を `["en-US","en"]` で固定して持ち、Playwright の既定もブラウザの言語が英語になる。既存のテストの多く（実物の i18n を読む Vitest 約 56 本 ・日本語の文言を見る E2E 97 本）が日本語を前提にしている。⇒ テストの環境を日本語のブラウザに揃えた（§1 の末尾）。

---

## 4. 破壊確認（§4.7）

### 4.1 (1) 保存の読み取りを外す

`resolveInitialLanguage` を `return detectLanguage(browserLanguages());`（保存を読まない）に一時的に替えた:

```
$ (cd web && pnpm exec vitest run src/lib/language.test.ts)
 FAIL  src/lib/language.test.ts > 保存(ui-language-v1) > 保存した言語はブラウザの言語より優先する
      Tests  1 failed | 21 passed (22)
VITEST EXIT=1
$ make e2e-only P="m51-01 -g 再読み込み"
  ✘  1 [chromium] › e2e/m51-01-language-persistence.spec.ts:25:3 › M51-01 言語の保存 ・推定 › (1) 設定で English を選ぶ → 再読み込み → 英語のまま ・<html lang="en"> (5.7s)
    Error: expect(locator).toBeVisible() failed
  1 failed
E2E EXIT=2
```

### 4.2 (2) 検査に日本語の直書きを 1 行足す ／ 印のある行は除かれる

`web/src/lib/language.ts` の末尾へ `export const BREAK_CHECK = "破壊確認の直書き";` を一時的に足した:

```
現在 995 行 / ベースライン 994 行(印 i18n-allow で除いた行: 7)
NG  ベースラインから 1 行増えた
結果: 違反あり
EXIT=1
```

同じ行に `// i18n-allow: 破壊確認` を付けた:

```
現在 994 行 / ベースライン 994 行(印 i18n-allow で除いた行: 8)
結果: 違反なし
EXIT=0
```

### 4.3 (3) 土台を壊す＝訳文の引き当てを「常にサーバの message」にする

`api-error-message.ts` の `lookup` の先頭に `if (key) return "";` を一時的に足した:

```
$ (cd web && pnpm exec vitest run src/lib/api-error-message.test.tsx)
 FAIL  src/lib/api-error-message.test.tsx > translateValidationIssue > 訳文の在るコードは、選んだ言語の訳文を出す
 FAIL  src/lib/api-error-message.test.tsx > translateApiErrorCode > 訳文の在るコードは訳文 ・無いコード ・空のコードはサーバの message
 FAIL  src/lib/api-error-message.test.tsx > 適用した経路 > ValidationDisplay は英語を選ぶと訳文で描く
 FAIL  src/lib/api-error-message.test.tsx > 適用した経路 > classifySaveError の message は訳文(訳文が無いコードはサーバの message)
 FAIL  src/lib/api-error-message.test.tsx > 適用した経路 > materializeErrorMessage の理由は訳文
      Tests  5 failed | 2 passed (7)
VITEST EXIT=1
$ make e2e-only P="m51-01 -g VAL-C09"
  ✘  1 [chromium] › e2e/m51-01-language-persistence.spec.ts:68:3 › M51-01 エラーのコードから訳文 › (3) 検証のエラー(VAL-C09)は英語を選ぶと英語の訳文で出る (6.2s)
  1 failed
E2E EXIT=2
```

### 4.4 戻した後の `git status --short`

3 つとも、触る前に scratchpad へ写したファイルで戻した（`git checkout` ・`restore` は使えない）。戻すたびに `git status --short` を打った。採った時点は HEAD `064f98a`（E2E の spec をコミットした直後。完了報告 ・レビュー報告はまだ作っていない）。3 回とも同じ出力である:

```
$ cp $S/language.ts.bak web/src/lib/language.ts; git status --short      # (1) の後
$ cp $S/language.ts.bak web/src/lib/language.ts; git status --short      # (2) の後
$ cp $S/aem.bak web/src/lib/api-error-message.ts; git status --short     # (3) の後
                                                                         # (3 回とも出力なし)
```

---

## 5. テスト

### 5.1 段 (ii)（最終のコード `9899cc5` で実測。出力はファイルへ全量を落とした）

```
$ make test-go-debug > go.txt 2>&1; echo "GO EXIT=$?"; grep -c "^ok" go.txt; grep -cE "^--- FAIL" go.txt
GO EXIT=0
73
0
$ make check-windows > win.txt 2>&1; echo "WIN EXIT=$?"
WIN EXIT=0          # GOOS=windows の build ・vet ・build -tags=debug
$ make test-web > web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  269 passed (269)
      Tests  3583 passed (3583)
$ make e2e > e2e.txt 2>&1; echo "E2E EXIT=$?"; grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped)" e2e.txt; grep -c "✘" e2e.txt
E2E EXIT=0
  495 passed (10.2m)
0
```

基準値（§3-8）との差: Go の ok は 73 → 73（新しいパッケージは無い。足したテストは既存のパッケージの中）。Vitest は 265 → 269 ファイル（`language.test.ts` ・`i18n.test.ts` ・`api-error-message.test.tsx` ・`Step02Language.test.tsx`）、3549 → 3583 件（+34）。E2E は 492 → 495（＋3＝`m51-01-language-persistence.spec.ts`。全数の出力に `m51-01-language-persistence.spec.ts:25:3` ・`:55:3` ・`:68:3` の `✓` がある）。

- **★段 (ii) で 1 度赤を踏んだ**: 取り込み前の `064f98a` で回した `make test-web` が `WEB EXIT=2`（`Test Files 5 failed | 263 passed`・`Tests 3 failed | 3539 passed`）。原因は §2.2 の `@/lib/i18n` の import（react-i18next をモックするテストへ `initReactI18next` が届いた）。`460f33a` で直し、上の全数を最終のコードで回し直した。★対象の部品のテストを絞って回した段 (i) では見えなかった（落ちたのは import の推移閉包で届く別のページのテストだった）。

### 5.2 段 (i)

```
$ make e2e-only P=m51-01; echo "EXIT=$?"
  3 passed (59.5s)
EXIT=0
$ make e2e-only P="m26-05 m48-04 m12-06"; echo "EXIT=$?"     # ウィザード ・設定画面 ・昇格
  8 passed (39.1s)
EXIT=0
$ cd web && pnpm typecheck:e2e; echo "EXIT=$?"
EXIT=0
$ cd web && pnpm lint; echo "EXIT=$?"
EXIT=0
$ go test -count=1 ./cmd/... ./internal/config/... ./internal/desktop/... ./internal/infra/datadir/... ./internal/service/config/... > g2.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" g2.txt
EXIT=0
0
```

### 5.3 足したテスト（指示書 §5 の表との対応）

| 対象 | テスト |
|---|---|
| フロント（保存 ・推定 ・フォールバック ・`lang`） | `web/src/lib/language.test.ts`（推定 `ja-JP` → ja ・`en-US` → en ・`zh-CN` → en ・無し → en ほか ／ 保存の書き込み ・読み取り ・壊れた値 ・対応しない値 ／ `applyHtmlLang`）・`web/src/lib/i18n.test.ts`（`fallbackLng` = en ・初期の `lang` ・切り替えへの追随） |
| フロント（エラーの訳文） | `web/src/lib/api-error-message.test.tsx`（訳文が在る ・無い ・空のコード ／ `ja` がサーバの文面と同じ（代表 3）／ `ValidationDisplay` ・`classifySaveError` ・`materializeErrorMessage` を英語で） |
| Go（日英併記） | `cmd/tacpendium/bilingual_startup_test.go`（表題 ・項目名 ・終了確認 ・引数の併記 ／ ログのメッセージが不変 ／ 設定ファイルの置き場 ・起動案内 ・アイコンを出せないときの本文 ／ ツールチップ 127 要素以内）・`internal/config/bilingual_startup_test.go`（API の文面が不変 ・起動時は併記 ・`allowed_hosts`）・`internal/desktop/bilingual_test.go` |
| フロント（ウィザードの保存） | `web/src/features/wizard/Step02Language.test.tsx`（English → 保存 ・`aria-pressed` ／ 日本語も保存。レビュー 中-4 の取り込み） |
| 検査 | `bash scripts/check-ui-japanese-literals.sh --self-test`（陽性 4 ・陰性 4 ・印 1 ・選別 1。§2.3） |
| E2E | `web/e2e/m51-01-language-persistence.spec.ts` 3 本（(1) 設定で英語 → 再読み込み → 英語 ・`lang="en"` ／ (2) 英語のブラウザで初回が英語 ／ (3) `VAL-C09` が英語の訳文で出る） |

- **★既存のテストを 1 本直した**: `materializeError.test.ts` の「VAL-C17 の message を採用の失敗として出す」。fixture の文面が実際のサーバの文面（`MessageC17PunishAdoptRequiresPC`）の前半だけであり、`VAL-C17` が訳文を持ったため訳文（＝サーバの全文）に置き換わった。⇒ fixture と期待値を実際のサーバの文面にした（日本語の利用者の見え方は変わらない）。
- **★E2E (3) は昇格の応答を `page.route` で `VAL-C09` に差し替えた**。実物の昇格で出る検証は `VAL-C15`（値を文面に埋め込むため訳文を持たない）であり、訳文の在るコードを画面の経路で出すには応答の固定が確実だったため。文面はサーバの実際の文面と同じ。

---

## 6. 品質チェック（§7.3）・常設の検査（段 (ii)）

`check-artifact-integrity.sh` を 1 本目に、`docs/process/rules-machine-checks.md` の表の全検査（リリースの 5 本を除く）を最終のコード `9899cc5` で回した（完了報告 ・progress-log の索引行を書く前）:

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=1      # 索引行をまだ書いていないため(完了報告が在るのに索引行が無い)。§10 で回し直す
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
go-vet EXIT=0                        # go vet ./...
```

- `pnpm lint`（`web/src` の型検査）・`pnpm typecheck:e2e`: EXIT=0（§5.2）。
- `check-dist-readme.sh`（リリースの検査だが、`dist-readme.txt` を直したため回した）: `--write` の後に EXIT=0。
- ★`check-code-doc-refs.sh` は 1 度赤になった（`5e54fd6` の前）: コメントで未発行のサブ ID（`M51-02` ・`M51-03`）を名指ししていた。「ハードコードを直すサブ（`M51-overview` §3）」等へ言い換えた。

---

## 7. 開発者の手動確認（§7.1-4）— **5 項目とも済み（2026-10-31）**

本セッション（クラウドの Linux コンテナ）では Windows の実機も別のブラウザのプロファイルも使えないため、開発者に依頼した。手順は本セッションのチャットで示した。

| # | 確かめること | 結果 ・環境 |
|---|---|---|
| 1 | 設定画面で English → 再読み込み ・アプリの再起動の後も英語 | **○**（devContainer の dev〔`go run` ＋ `pnpm run dev`〕・ホストの Chrome） |
| 2 | 初回ウィザードで English → 同じ | **○**（同上） |
| 3 | ブラウザの言語を英語にした新しいプロファイルで、初回が英語 | **○**（同上。`chrome.exe --user-data-dir=… --lang=en-US` の使い捨てのプロファイル） |
| 4 | 検証のエラーが英語で出る（★依頼の手順を `VAL-C18`＝確定反撃に採用済みのコンボのヒット種別をパニッシュカウンター以外へ変えて保存、に差し替えた） | **○**（同上） |
| 5 | Windows で起動の失敗 ・二重起動の案内 ・トレイの項目名 ・ツールチップ ・終了の確認が日英併記 | **○**（Windows 11 の実機。`make build-windows` の exe を別のフォルダに置き、`database.path` を相対にして本番のデータと分けた。(a) メニュー ・(b) ツールチップ ・(c) 終了の確認 ・(d) 起動の失敗 ・(e) 二重起動の 5 点とも期待どおり） |

- **4 の手順を差し替えた理由**: 当初示した「セットプレイの重複」は既存の専用の文言（`conflict.duplicateSetup`）で出るため、今回の訳文の経路を通らない。依頼の前に気づいて差し替えた。
- **3 の注記**: PowerShell から起動するときは `& "…chrome.exe" --user-data-dir="$env:TEMP\tp-en" --lang=en-US` の形が要った（`Win + R` 向けに書いた形は PowerShell の構文エラーになった）。
- **5 (d) の MessageBox の本文**（開発者が書き写したもの。パスは伏せた）:

```
load config: config: invalid server.allowed_hosts entry "http://x"; 名前(mypc.local)・IPアドレス・"*.example.com" のいずれかで書いてください（スキーム・ポート・パスはかけません）/Write a name(mypc.local), an IP address, or "*.example.com" (no scheme, port, or path)

設定ファイル: パス
[OK]を押すと、このフォルダを開きます

Config file :パス
Press OK to open this folder.
```

  OK の後に設定ファイルのフォルダが開き、足した 1 行を消すと普通に起動した（手順 14 まで）。

---

## 8. 既知の影響 ・判断

1. **テストの環境を日本語のブラウザに揃えた**（`web/src/test/setup-language.ts`・`playwright.config.ts` の `locale: "ja-JP"`）。既定がブラウザから決まるようになり、何もしないと既存のテストの多くが英語で走るため。英語の振る舞いは、テストの中で言語を替えるか `test.use({ locale })` で見る。
2. **ブラウザが日本語以外の利用者は、初回の表示が日本語から英語に変わる**（指示書 §4.2・`DES-002` §5.4 のとおり。チェックリスト N-3）。
3. **訳の欠けは英語で出る**（`fallbackLng` = en）。`ja` ・`en` のキーの集合は `locales.test.ts` が一致を見ている。同テストの冒頭のコメント（`fallbackLng="ja"` 前提）は直した。
4. **ログの `err` 属性**: 併記にしたエラーの文面は、ログの `err` 属性にも併記で出る（メッセージのキーは不変。§2.4）。
5. **トレイの項目名が長くなった**（「設定画面をブラウザで開く / Open settings in browser」等）。Win32 のメニューは幅を項目名に合わせる。手動確認 5 (a) は期待どおりと報告された（文字の切れの指摘は無かった）。
6. **`index.html` の `<html lang="ja">` は残した**。JS が読まれる前の初期の値であり、i18n の初期化の直後に言語へ書き換わる。
7. 推測で決めたもの（§9.2）: 英語の訳文の文面 ・定数名 ・テストの名前 ・キー名（`errors.val` / `errors.api` ・`ui-language-v1`）・`i18n-allow:` の印の書式。

---

## 9. レビューと取り込み（Phase B ・C）

- レビュー報告書: `docs/progress/m51-01-review.md`（fresh subagent。指摘＝高 1 ・中 5 ・低 4）。
- 取り込み: `9899cc5`（コード ・検査 ・配布の README）と本報告の更新。採否と理由は同報告書の「取り込み結果（自動トリアージ）」節。**採用 10 ／ 不採用 0。「高」の不採用は 0 件。**
- 再レビューの往復: 0 回（初回のみ。停止規律の上限 2 回の内側）。
- ★取り込みでコードが変わったため、段 (ii) を最終の HEAD `9899cc5` で回し直した（§5.1）。

---

## 10. 報告を書いた後の検査

`progress-log.md` へ索引行を追記し、本報告 ・レビュー報告 ・設計伝達レポートを書き終えた後に回した:

```
check-progress-log-index EXIT=0             結果: 違反なし
check-completion-report-md-emphasis EXIT=0  結果: 違反なし
check-doc-inventory EXIT=0                  結果: 型に無いファイルなし
check-stop-discipline EXIT=0                結果: 違反なし
check-artifact-integrity EXIT=0             結果: 違反なし
check-md-emphasis docs/progress/M51-01-completion-report.md                        EXIT=0 検出: 0 行
check-md-emphasis docs/progress/m51-01-review.md                                   EXIT=0 検出: 0 行
check-md-emphasis docs/handover/design-reports/20261024-m51-01-design-exceptions.md EXIT=0 検出: 0 行
```

---

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 本サブでは起票しない（設計卓が受理の手番で起票＋同時反映＝指示書の CHANGE の行）。原稿は設計伝達レポート §6（`DES-002` §5.4 ・`DES-005` ・`DES-006` §11.3 ・`web/CLAUDE.md` §1 の addendum）。
- **マイグレ連番**: 消費なし（`migrations/` 不変）。
- **配布の README**: トレイの項目名を併記にした（`docs/usermanual/dist-readme.txt` を直し、`README.txt` を `check-dist-readme.sh --write` で生成し直した）。★同梱の説明書 `docs/usermanual/tacpendium-readme.html` は日本語の本文の中で「ブラウザで開く」等を日本語の側だけで引いている（284 ・376 ・1222 行）。併記の日本語の側と一致するため直していない。
- **版を上げた文書**: `docs/process/rules-machine-checks.md` 1.7.0 → 1.8.0（検査を 1 行足した）。版を写している箇所は無い（同書の外で `rules-machine-checks.md` と 1.7.0 を並べて書く行を `grep -rn` で探し 0 件）。
- **`progress-log.md` の索引行**: 追記した（`### M51-01:` の節。検査の結果は §10）。
- **設計伝達レポート**: 作った（`docs/handover/design-reports/20261024-m51-01-design-exceptions.md`。§2 に 1 件＝ログの `err` 属性）。
- `docs-map.md` は再生成しない（設計卓が行う＝`D-979`）。
