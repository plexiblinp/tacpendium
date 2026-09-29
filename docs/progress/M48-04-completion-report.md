# M48-04 完了報告：設定画面の整理（プリセット管理のボタン ／ ログファイルの絶対パス ／ バージョンとログのパスを先頭へ ／「初回ガイドを見る」を消す）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M48-04-settings-screen-tidy.md` v1.0.0 |
| 実行 | `/ipf M48-04`（`implement_plan_full`）。Plan Mode で計画を示し、§9.4 の 2 点を開発者が選んでから実装した |
| 着手基点 | `bab3ca8`（ブランチ `claude/admiring-bohr-0u9kzh`） |
| 実施日 | 2026-09-27 |
| 段 | **段 (ii)**（API と画面、E2E spec に触れた） |
| スキーマ ・マイグレ | **変更なし。消費 0 本** |
| 新規依存 | **なし**（`go.mod`・`web/package.json` の差分は 0） |
| CHANGE | `CHANGE-251`（起票済み。**反映は設計卓**。本サブは `docs/design/` を編集していない） |

---

## 1. 要約

- **#2 ログのパス**：`GET /api/config` と `PUT /api/config` の応答の `logging` に **`resolvedFile`（string）** を足した。書き込み側（`internal/infra/log` の `Init`）と**同じ `config.ResolveAppPath`** で解決した絶対パスである。
  - 今の欄 `logging.file`（設定の値）は、意味も値も変えていない。
  - 解決した値は `cfg` にも `config.toml` にも書き戻さない。
  - 解決して絶対パスにならなかったとき（設定の値が空など）は空文字を返し、画面は `logging.file` へ戻す。
- **#3 先頭の表示**：設定画面の先頭（節の前）に、小さい灰色の文字で 2 行を出す。1 行目はバージョン、2 行目はログファイルである（新部品 `SettingsHeaderInfo`）。
  - パスは `break-all` で折り返す。選択してコピーできる通常の文字である。
  - バージョンは今までどおり `GET /api/health` から取る。
- **#1 プリセット管理**：節を消した。基本設定の「デフォルトプリセット」の見出しと同じ行の右に、文字のリンク「プリセット管理へ →」を置いた。リンク先は `/presets`、testid は `settings-goto-presets` のままである。
- **#4 初回ガイド**：設定画面の「初回ガイドを見る」を消した。そのボタンだけが使っていた部品 `OnboardingGuideDialog` と i18n のキー `settings.details.onboardingShow` も消した。
  - ホームの初回の自動表示（`OnboardingBanner`）と既読の印 `onboarding-seen-v1` には触れていない。
- **#5 詳細情報の節**：中身が残らないため、節ごと消した（`SettingsSectionDetails` とそのテスト）。

## 2. 開発者の選択（Plan の承認の引用）

Plan は 2026-09-27 に承認された。§9.4 の 2 点は AskUserQuestion で選ばれた。最初の問いは英語で出してしまい、開発者から「正確に回答するため日本語で表示してください。」と返された。日本語で出し直した問いへの回答が次の表である。

| # | 選択（逐語） | 実装 |
|---|---|---|
| §9.4-1 | 「隣へ移す（推奨）」 | 節を消し、デフォルトプリセットの見出しの行の右に「プリセット管理へ →」を置いた |
| §9.4-2 | 「2 行に分ける（推奨）」 | 1 行目「バージョン: x.y.z」、2 行目「ログファイル: <絶対パス>」 |

**撮影は添えていない。** 指示書 §9.4 は「今の画面と案の撮影を添える」を求めていた。Plan Mode ではファイルを作れないため、問いの preview に文字の見取り図を載せて選んでもらった。今の画面の撮影は `docs/progress/M48-01-mock/settings-log.html` に在る。

## 3. 着手前の確認（指示書 §3.3）の結果

1. **識別子**
   - 画面：`web/src/pages/SettingsPage.tsx`
   - 節：`features/config/SettingsSectionBasic.tsx` ／ `SettingsSectionPresetLink.tsx`（消した）／ `SettingsSectionDetails.tsx`（消した）
   - API：`internal/api/config/handler.go` の `toConfigResponse` ／ `dto.go` の `LoggingDTO`
   - テストの足場：`pages/SettingsPage.test.tsx` は節の部品をモックせず実物で描く（モックは `useConfig`・プリセットの API・バックアップの API だけ）。**⇒ 節を消すと見出しの主張が落ちるため、主張を反転させた**（§5）。`SettingsSectionDetails.test.tsx` は初回ガイドのボタンだけを見ていたため、部品と一緒に消した。
2. **ログの実際の書き込み先**：`internal/infra/log/log.go:54` の `config.ResolveAppPath(cfg.File)` である。基準は実行ファイルの置き場で、`go run` と `go test` のときだけ作業ディレクトリになる。
   - 画面が今まで出していたのは、解決する前の `logging.file` であった。
   - 本サブは `resolveLogFile`（`handler.go`）から同じ `appconfig.ResolveAppPath` を呼ぶ。組み立て直しはしていない。
3. **DB ファイルのパス**（事実だけ。直していない）：画面（データ管理の節）は `config.database.path` を出す。これは解決する前の設定の値であり、既定では空なので `(default)` と出る。
   - 実際の DB の置き場は `internal/infra/db/db.go` の `ResolveDBPath` が決める。空なら OS のデータフォルダを使い、値が書いてあればそのまま返す。
   - `ResolveAppPath` は通らない。**⇒ 設定に相対の値を書くと、実行ファイルの置き場ではなく作業ディレクトリを基準に開かれ、画面には相対の値のまま出る。**
   - さらに `main` の `prepareDataDir` が、移行先と旧来の置き場のどちらかへ最終的なパスを決める。画面はこれも出していない。
4. **初回ガイドの部品**：共有していない。
   - ホームは `features/onboarding/OnboardingBanner.tsx`（`HomePage.tsx:36`）を使い、既読の印は `onboarding-storage.ts` が持つ。
   - 設定画面の `OnboardingGuideDialog` は `SettingsSectionDetails` からしか import されておらず、印を読み書きしていなかった。
   - 共有していたのは i18n の `onboarding.bannerTitle` ／ `onboarding.bannerBody` だけで、ホームが使うため残した。
   - ホームの自動表示を守るテストは `features/onboarding/OnboardingBanner.test.tsx`（初回表示・既読・閉じると印が立つ・再マウント後も出ない）と `pages/HomePage.test.tsx:50-55` で、どちらも無変更で緑である（§6 の Vitest 全数）。
5. **プリセット管理への他の導線**：
   - ヘッダの `NAV_LINKS`（`components/Header.tsx:46`。PC のナビとスマホのシートの両方）
   - ホームの「プリセット管理」ボタン（`HomePage.tsx:20`）
   - プリセット編集画面の戻る導線（`PresetEditPage.tsx:152`・`:167`・`:264`）
   - 設定画面の導線は、移した後も 1 件残っている。
6. **スマホ幅**：**実装にアコーディオンは無い。** 節は縦に積まれた `section` である。`DES-005` §5.16 の「スマホはアコーディオン折りたたみ」は実体と違う（設計卓へ申し送る。§9）。
   - 先頭の表示は縦 2 行の文字で、パスは `break-all` で折り返す。
   - 幅 375 で横のはみ出しが 0 であることを E2E で確かめた（`m48-04-settings-tidy.spec.ts` の 3 本目）。
7. **E2E の全数の基準値**：**着手時の基準値は取れていない。** 着手直後に `make e2e` を裏で走らせたが、走っている間に Go のファイルを編集したため、E2E のバックエンドの `go run` がコンパイルで落ちた（`could not import path/filepath (open : no such file or directory)`、EXIT=2）。
   - 取り直すには作業ツリーを基点へ戻す必要があり、それには許可されていない git 操作が要るため、取り直していない。
   - 代わりに、完了時の全数の結果を §6 に貼る（418 passed ／ 失敗 0）。

## 4. 変更したファイル

`git diff --stat bab3ca8`（本報告を書く前の時点。コード 3 コミット分）:

```text
 internal/api/config/dto.go                         |  14 ++-
 internal/api/config/handler.go                     |  30 ++++-
 internal/api/config/handler_test.go                | 125 +++++++++++++++++++++
 web/e2e/m48-04-settings-tidy.spec.ts               |  81 +++++++++++++
 .../features/config/SettingsHeaderInfo.test.tsx    |  74 ++++++++++++
 web/src/features/config/SettingsHeaderInfo.tsx     |  45 ++++++++
 web/src/features/config/SettingsSectionBasic.tsx   |  17 ++-
 .../config/SettingsSectionDetails.test.tsx         |  40 -------
 web/src/features/config/SettingsSectionDetails.tsx |  49 --------
 .../features/config/SettingsSectionPresetLink.tsx  |  20 ----
 web/src/features/config/types.ts                   |   3 +
 .../features/onboarding/OnboardingGuideDialog.tsx  |  27 -----
 web/src/locales/en.json                            |  11 +-
 web/src/locales/ja.json                            |  11 +-
 web/src/pages/SettingsPage.test.tsx                |  58 +++++++---
 web/src/pages/SettingsPage.tsx                     |   7 +-
 16 files changed, 430 insertions(+), 182 deletions(-)
```

- **新規のファイルは `+` だけである**（`SettingsHeaderInfo.tsx`・`SettingsHeaderInfo.test.tsx`・`m48-04-settings-tidy.spec.ts`）。どれも作る前に同名が無いことを `ls` で確かめた（E-225）。
- **`-` だけのファイル 4 本は、意図して消したもの**（§1 の #1・#4・#5）。
- `dto.go`・`handler.go` の削除行は、`gofmt` が構造体とリテラルの桁を揃え直した分である。

## 5. テスト

| 指示書 §5 の行 | テスト |
|---|---|
| ログのパス（Go） | `handler_test.go`：`TestHandler_Get_LoggingResolvedFile_RelativeBecomesAbsolute`（相対なら絶対。`ResolveAppPath` の結果と一致し、`file` は変わらない）／ `_AbsoluteIsVerbatim`（絶対ならそのまま）／ `_EmptyWhenUnresolvable`（空なら空）／ `TestHandler_Update_LoggingResolvedFile_NotWrittenBack`（PUT の本文に `resolvedFile` を書いても、サービスへ渡る `logging.file` は nil で、応答の `file` は既定値のまま） |
| ログのパス（画面） | `SettingsHeaderInfo.test.tsx`：`resolvedFile` を出す ／ 空なら `file` へ戻す ／ 欄が無くても `file` へ戻す ／ 長いパスは `break-all` |
| 先頭の表示 | `SettingsPage.test.tsx`：先頭の表示が最初の節より前にある ／ 節の見出しは 4 つで「詳細情報」は無い。`SettingsHeaderInfo.test.tsx`：2 行でバージョンが先。E2E の 1 本目：画面の座標で基本設定より上にある |
| プリセット管理 | `SettingsPage.test.tsx`：`settings-goto-presets` が基本設定の節の中の、デフォルトプリセットと同じ行にあり、`/presets` へのリンクである。E2E の 2 本目：押すと `/presets` へ移る |
| 初回ガイド | `SettingsPage.test.tsx`：「初回ガイドを見る」も初回ガイドのボタンも無い。E2E の 2 本目も同じ。ホームは既存の `OnboardingBanner.test.tsx`・`HomePage.test.tsx` が無変更で緑 |

**反転させた既存の主張**（`SettingsPage.test.tsx`）：
- 「renders all 6 sections」を「4 つの節で、プリセット管理・詳細情報は無い」に反転した。
- 「renders preset link button as an enabled link to /presets」は、テキストでの取得を testid での取得に変え、置き場の主張を足した。

どちらも旧の主張を注記に残した。

### 5.1 画面のパスと実際の書き込み先の一致（指示書 §7.1-2）

E2E の 1 本目 `設定画面の先頭に、実際に書き込んでいるログファイルの絶対パスとバージョンが出る` で確かめた。
- `GET /api/config` の `logging.file` が `logs/tacpendium.log` のままで、`resolvedFile` が絶対パスであることを見る。
- 画面の 2 行目がその値と一致することを見る。
- **そのパスのファイルが実在し、API を叩くと大きさが増える**ことを Node の `fs` で見る。

E2E のバックエンドは `go run` でリポジトリのルートから起動するため、作業ディレクトリが基準になる。この経路は配布物の実行ファイルの置き場を基準にする経路とは違う。どちらの経路も同じ `ResolveAppPath` の中で分かれるだけである。

### 5.2 破壊確認（playbook §4.32）

`handler.go` の `resolveLogFile` を、型の通る形で「解決せずに設定の値を返す」へ壊した（`resolved := file // BREAK` とし、絶対パスの判定を `if false && …` にした）。`go test ./internal/api/config/` の赤の行は次のとおりである。

```text
EXIT=1
--- FAIL: TestHandler_Get_LoggingResolvedFile_RelativeBecomesAbsolute (0.00s)
    handler_test.go:537: logging.resolvedFile = "logs/tacpendium.log", want "/tmp/TestHandler_Get_LoggingResolvedFile_RelativeBecomesAbsolute2495898904/001/logs/tacpendium.log"
    handler_test.go:540: logging.resolvedFile = "logs/tacpendium.log" is not absolute
    handler_test.go:544: logging.resolvedFile = "logs/tacpendium.log", want ResolveAppPath result "/tmp/TestHandler_Get_LoggingResolvedFile_RelativeBecomesAbsolute2495898904/001/logs/tacpendium.log"
--- FAIL: TestHandler_Update_LoggingResolvedFile_NotWrittenBack (0.00s)
    handler_test.go:618: logging.resolvedFile = "logs/tacpendium.log", want absolute "/tmp/TestHandler_Update_LoggingResolvedFile_NotWrittenBack1994951924/001/logs/tacpendium.log"
```

赤になったのは狙った 2 本だけである。戻した後は `ok` になった。

## 6. 段 (ii) の実行記録

**取り込み後（Phase C の後、コミット `3ec06cc` の上）に回し直した値である。** 取り込み前の値は括弧に残した。

```bash
make test-go-debug > go.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" go.txt
# EXIT=0 / FAIL 0 件（取り込み前も EXIT=0 / 0 件・ok 64 パッケージ）
make test-go > go-nodebug.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" go-nodebug.txt
# EXIT=0 / FAIL 0 件（取り込み前も同じ）
make test-web > web.txt 2>&1; echo "EXIT=$?"
# EXIT=0 / Test Files 246 passed (246) / Tests 3208 passed (3208)（取り込み前も同じ）
make e2e > e2e.txt 2>&1; echo "EXIT=$?"
# EXIT=0 / 418 passed (7.5m) / ✘ 0 件（取り込み前は 418 passed (7.7m)。本サブの spec 3 本を含む）
```

段 (i) で回したもの：
- `make test-web-related`（EXIT=0 ／ 129 ファイル ・1867 テスト）
- `make e2e-only P="<e2e-specs-for-route.sh /settings の 7 spec>"`（EXIT=0 ／ 59 passed）
- `pnpm exec tsc -b`（EXIT=0 ／ 出力 0 行）

常設の検査は `docs/process/rules-machine-checks.md` に名のある 20 本から、リリース系の 4 本を除いた 16 本を回した。1 本目は `check-artifact-integrity.sh` である。

```text
check-artifact-integrity.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
```

**★上の検査は、本報告を書く前の値である。** 本報告を入力に取る検査は、報告と索引行を書いた後にもう一度回し、その結果を §12 に貼る。

## 7. 否定形確認（指示書 §4.5）

`web/src` と `web/e2e` を走査した。

```bash
grep -rnE "onboardingShow|presetLink|settings\.details|OnboardingGuideDialog|SettingsSectionDetails|SettingsSectionPresetLink" web/src web/e2e   # 8 行
grep -rn "初回ガイド" web/src web/e2e      # 8 行
grep -rn "詳細情報" web/src web/e2e        # 8 行
grep -rn "プリセット管理" web/src web/e2e  # 31 行
```

| 走査 | 残った行 | 残す理由 |
|---|---|---|
| キー・部品名（8 行） | すべて変数名 `presetLink` / `presetLinks`（`Header.test.tsx:183-184`・`SettingsPage.test.tsx:195-202`） | i18n のキーでも部品でもない。**消したキー・部品・testid への参照は 0 件** |
| 初回ガイド（8 行） | `SettingsPage.test.tsx` の M48-04 の注記と「無いこと」の主張、`m48-04-settings-tidy.spec.ts` の注記・題・「無いこと」の主張 | 撤回を守る側の行である |
| 詳細情報（8 行） | `SettingsHeaderInfo.tsx:12`・`SettingsPage.tsx:38` の「旧〜から移した」の注記、テストと spec の「無いこと」の主張 | 同上 |
| プリセット管理（31 行） | ヘッダのナビ（`Header.tsx`・`Header.test.tsx`）、ホーム（`ja.json` の `home.presets`・`HomePage.test.tsx`）、`/presets` の画面（`PresetListPage.tsx:93`・`router.tsx:51`・`m20-04`・`m44-05` の spec）、新しい導線の語（`ja.json` の `settings.basic.goToPresets`）、M48-04 の注記と主張 | 設定画面の節ではない。どれも生きた導線か、その題である |

**語「詳細」を「詳細情報」へ絞った理由**（レビュー 低-2 を受けて追記）：語「詳細」だけで走査すると `web/src` と `web/e2e` の 121 ファイルに当たり、ほとんどがコンボの詳細画面の語である。設定の面（`pages/SettingsPage*`・`features/config/`・本サブの spec）に絞って「詳細」を走査し、「詳細情報」を除くと、残りは 0 行だった。

**`docs/` 側で見つけたもの**（直していない）：`docs/usermanual/tacpendium-readme.html:1031` の「読み返したいときは 設定 の「初回ガイドを見る」からいつでも開けます」は、本サブの変更で失効した。`docs/usermanual/` の既存の本文は書き換えない（指示書 §4.5・`D-274` (3)）。そのため §10 へ回した。
`docs/usermanual/dist-readme.txt:43` の「詳細情報」は Windows の SmartScreen の画面の話であり、無関係である。

## 8. CHANGE-251 §2 との突き合わせ（as-built）

| # | 通知書 §2 の反映案 | as-built |
|---|---|---|
| a | 「5. プリセット管理へのリンク」を消す ／ 隣へ移す。冒頭の注記「画面外への `Link` は `/presets` の 1 件のみ」を直す | **隣へ移した。** 節は消え、「1. 基本」のデフォルトプリセットの見出しの行の右に、文字のリンク「プリセット管理へ →」がある（`/presets`）。**画面外への `Link` は今も `/presets` の 1 件のみである**（置き場が変わっただけ）。**⇒ 冒頭の注記は数としては正しいまま** |
| b | 「6. 詳細」の「初回ガイドを見る」を消す。ログのパスとバージョンは先頭へ移す。中身が無くなれば節を消す | そのとおり。**「6. 詳細」は節ごと消えた。** ホームの初回の自動表示（`CHANGE-059` のホームの側）は変えていない |
| c | 先頭にバージョンとログのパスを小さく出す。ログは実際の書き込み先の絶対パス | **2 行**（1 行目バージョン ／ 2 行目ログファイル）。見出しの下、節の前である。ラベルは「バージョン」「ログファイル」 |
| d | `DES-002` §4.2：応答にログファイルの解決した絶対パスの欄を足す。今の欄の意味は変えない。書き戻さない | **`logging.resolvedFile`（string）**。`GET` と `PUT` の両方の応答に載る。解決できないときは `""`。PUT の本文では受け取らない（`UpdateConfigRequest` に欄が無く、捨てられる）。`logging.file` は不変 |

**画面の節の数**：6 から 4 になった（基本 ／ ユーザー ／ ネットワーク ／ データ）。

## 9. 設計卓へ申し送る事実（設計書は編集していない）

- **`DES-005` §5.16 の「レスポンシブ：スマホはアコーディオン折りたたみ」は実体と違う**（§3-6）。本サブの前から実装にアコーディオンは無い。
- **DB のパスの表示は、解決する前の設定の値である**（§3-3）。ログと同じ型の表示の問題だが、指示書 §1.3 のとおり直していない。
- `DES-005` §5.16 の「6. 詳細」に引いてある `CHANGE-059` / `M15-06` の記述（「初回ガイドを見る」はいつでも呼び出し可）は、本サブで設定の側だけが撤回された。

## 10. ■ 併せて更新が要るもの

- **操作説明書の設定画面の記述**：
  - `docs/usermanual/tacpendium-readme.html:1031` の「設定 の「初回ガイドを見る」からいつでも開けます」は失効した。
  - 設定画面の節の並び（「プリセット管理」「詳細情報」の節が無くなった）と、先頭の 2 行も操作説明書に反映が要る。本サブは `docs/usermanual/` を書き換えていない。
- **`DES-005` §5.16 ・`DES-002` §4.2**：`CHANGE-251` の反映として設計卓が行う（§8 の as-built を正とする）。
- **`docs/design/testid-convention.md`**：本サブで足した testid は `settings-info` ・`settings-info-version` ・`settings-info-log-file` である。同書の一覧には `settings-goto-presets` も載っていない。載せるかどうかは設計卓が判断する。
- **`docs/handover/code-facts.md:120`**：消した部品 `SettingsSectionDetails` の行が残っている（レビュー 低-4）。同書は自動生成のため、手では直していない。次の再生成（`/rcf`）で消える。
- **消費した番号**：CHANGE 番号は払い出していない（`251` は設計卓が起票時に消費済み）。マイグレ連番の消費は 0 本。版を上げた文書は無い。

## 11. レビューと取り込み

- レビュー報告書：`docs/progress/m48-04-review.md`（fresh subagent・1 回）。指摘は **高 0 ・中 0 ・低 5**。
- **「高」の不採用は 0 件**（「高」が 0 件のため）。再レビューの往復は 0 回である。
- 採用は 2 件である。
  - 低-1：`resolvedFile` の注記 4 か所を、再起動待ちの間は実際の書き込み先と一致しない形へ直した（`3ec06cc`）。
  - 低-2：§7 に理由を追記した。
- 不採用は 3 件で、理由は次のとおりである。
  - 低-3：基準値は取り直せない（§3-7）。
  - 低-4：自動生成の文書であり、§10 へ申し送った。
  - 低-5：開発者は見取り図を見て選んでいる（§2）。
- 採否と理由の全文は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。
- 取り込みで注記を変えたため、段 (ii) を回し直した（§6）。

## 12. 完了報告を入力に取る検査（報告を書いた後）

`progress-log.md` の索引行と設計伝達レポート（`docs/handover/design-reports/20260927-m48-04-design-exceptions.md`）は、Phase D で書いた。書いた後に回した検査の結果は、下のコードブロックに追記する。

```text
check-progress-log-index.sh EXIT=0   （OK  検査した 149 件すべてが progress-log に現れる(ALLOW 除外 17 件)）
check-completion-report-md-emphasis.sh EXIT=0
check-doc-inventory.sh EXIT=0        （結果: 型に無いファイルなし）
check-artifact-integrity.sh EXIT=0
check-doc-refs.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-md-emphasis.sh M48-04-completion-report.md m48-04-review.md 20260927-m48-04-design-exceptions.md EXIT=0（検出: 0 行）
```

停止規律で記録する未解消の項目は無い（「高」0 件・往復 0 回で閉じた）。

## 13. 追補：開発者の手動確認と、プリセット管理へのリンクの削除（2026-09-27）

### 13.1 開発者の手動確認の結果（逐語）

> またシークレットウィンドウで開いても、初回案内がでませんでした・
> onboarding-seen-v1がそもそも見当たりません。
> ただそもそもあんまり役に立たない案内だったのでこのまま消えているならそれでもいいです。
>
> プリセット管理へ遷移するボタンですが、やはり削除してください。
> ちょっとスクロールすればすぐプリセット管理をヘッダから選べるのでやっぱりいらないです。
>
> 他は問題ない挙動でした。

**⇒ §9.4-1 の選択は「隣へ移す」から「消す」へ変わった。** ログのパス（配布物の置き方を含む手順 1）・先頭の表示・消した節・設定の他の項目・バックアップ・設定ファイルは「問題ない」である。

### 13.2 プリセット管理へのリンクを消した

- `SettingsSectionBasic.tsx`：「デフォルトプリセット」の行を、M48-04 の前の形（見出しだけ）へ戻した。`Link` の import を外した。
- i18n：`settings.basic.goToPresets` を消した。キー数は `ja` ・`en` とも 982 で一致している。
- testid `settings-goto-presets` は無くなった。**⇒ 設定画面から画面外への `Link` は 0 件になった**（`DES-005` §5.16 冒頭の注記「`/presets` の 1 件のみ」は失効する。設計伝達レポート改訂①へ申し送った）。プリセット管理へは、ヘッダのナビ（PC のナビ ・スマホのシート）とホームのボタンから行ける。
- テスト：
  - `SettingsPage.test.tsx` のリンクのテストを「設定画面の中にプリセット管理へのリンクは無い」へ反転した（旧の主張は注記に残した）。ヘッダのナビのテストは既存のまま緑である。
  - `m48-04-settings-tidy.spec.ts` の 2 本目を「リンクが無く、ヘッダの「プリセット管理」から `/presets` へ移れる」へ変えた。
- 否定形確認：`grep -rn "goToPresets\|settings-goto-presets\|プリセット管理へ" web/src web/e2e` の結果は 9 行である。すべて追補の注記と「無いこと」を主張する行であり、消した導線を参照する行は 0 件である。

### 13.3 初回案内が出なかった理由（調査。M48-04 の変更によるものではない）

- 案内のバナー `OnboardingBanner` は、ホーム画面 `HomePage` にしか無い（`pages/HomePage.tsx:36`）。
- **`App.tsx:33-34` は、画面の幅が 640px 以上のとき `/` を `/combos` へ転送する。** **⇒ PC ではホーム画面が描かれず、バナーは一度も出ない。** スマホの幅（639px 以下）でだけ出る。
- `onboarding-seen-v1` は、バナーを**閉じたときに初めて**書かれるキーである（`OnboardingBanner.tsx` の `handleDismiss`）。**⇒ 未読のときにキーが無いのは正常である。**
- M48-04 が消したのは、設定画面から開くダイアログ `OnboardingGuideDialog` だけである。`OnboardingBanner.tsx` ・`HomePage.tsx` ・`App.tsx` の差分は `bab3ca8` から 0 である。
- 手動確認の手順 5 に「スマホ幅なら `/`」とだけ書き、**PC の幅ではホームへ行けないことを書かなかった**のは、手順を書いた製造の落ちである。
- **バナーは消していない。** 指示書 §1.3 でホームの自動表示は範囲外とされている。開発者の言葉も「消えているならそれでもいい」であり、消す指示ではない。**⇒ 「PC では出ない ／ 消すかどうか」を設計伝達レポート改訂① §4-6 へ新規登録の候補として申し送った。**

### 13.4 段 (ii) の再実行（追補の後。コミット `a35d606` の上）

```bash
make test-go-debug > go.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" go.txt
# EXIT=0 / FAIL 0 件
make test-web > web.txt 2>&1; echo "EXIT=$?"
# EXIT=0 / Test Files 246 passed (246) / Tests 3208 passed (3208)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"
# EXIT=0 / 418 passed (7.6m) / ✘ 0 件
```

段 (i) でも次を回した。

- `make test-web-related F="src/features/config/SettingsSectionBasic.tsx src/pages/SettingsPage.tsx"`（EXIT=0 ／ 2 ファイル ・23 テスト）
- `make e2e-only P=m48-04-settings-tidy.spec.ts`（EXIT=0 ／ 3 passed）
- `pnpm exec tsc -b`（EXIT=0）
- `check-import-order.sh` ・`check-enum-sync.sh` ・`check-browser-storage-keys.sh`（どれも EXIT=0）

**再レビューはしていない。** 変更はリンクを消すことだけで、開発者の指示どおりである（先例は `M48-02` の追補）。

### 13.5 開発者の最終確認（2026-09-27）

> そのままで大丈夫です。
> 修正確認も取れました。

- **初回案内**：据え置き（PC では出ないまま）。コードには触れていない。設計伝達レポート改訂② §4-6 は「対応不要」の記録候補へ変えた。
- **追補**（プリセット管理へのリンクの削除）：開発者が確認した。**⇒ 手動確認の範囲で、未解消の項目は無い。**
