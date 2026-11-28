# M49-03 完了報告：更新通知に「目玉の一言」を出す

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M49-03-update-notice-highlight.md` v1.0.0 |
| 実行 | `/implement_plan_full M49-03`。§3.3 の実査と §9.4 の 3 点を Plan Mode で示し、承認を得てから実装した |
| 着手基点 | `597f937`（detached HEAD。ブランチの経緯は §8.1） |
| ブランチ | `claude/m49-03-update-notice-highlight`（`git branch` で作ったラベル。§8.1） |
| 実施日 | 2026-10-14 |
| 段 | 段 (ii)（Go のサービス層 ・API ・画面 ・E2E spec に触れた） |
| スキーマ ・マイグレ | 変更なし ・消費なし |
| 通信 | **変えていない**（取得先 ・回数 ・送るもの ・ヘッダは不変。同じ 1 回の応答の `body` を読むだけ） |
| 新規依存 | なし |
| CHANGE | 要る（`DES-002` §4.2 ・§10.1 ・§11 ／ `DES-005` §5.2 ・§5.4 ・§5.16）。**設計卓が受理の手番で起票する**。原稿は設計伝達レポート §6 |

---

## 1. 要約

- サーバ（`internal/service/appupdate/`）が、版を確かめるのと**同じ 1 回の** `releases/latest` の応答の `body` から、印の行 `<!-- highlight-ja: … -->` ／ `<!-- highlight-en: … -->` の一言を取り出す。
- 一言は**プレーンテキスト**として扱う。壊れた UTF-8 ・制御文字（改行を含む）・双方向の書式制御を除き、前後の空白を落とし、**60 文字**を超えたら 59 文字 ＋「…」に切る。
- 一言は**メモリの結果**（最後に成功した問い合わせ）に持つ。版と同じ単位であり、確かめ直すたびに丸ごと入れ替わる。**新しい版のときだけ**状態に載る。**告知ファイルの形は変えていない**（一言を書かない）ので、旧い告知ファイルはそのまま読める。
- API（`GET /api/notices/app-update` ・`POST …/check`）の応答に `highlightJa` ・`highlightEn` を足した。どちらも `omitempty` で、書かれた言語だけが出る。
- 画面には 3 か所に出す。いずれも React のテキストとして描く（`dangerouslySetInnerHTML` は使わず、i18n の補間にも通さない）。
  - 大きいバナー: 見出しの下に「主な変更: …」の 1 段落。
  - 畳んだ 1 行: 版の文の後ろ。
  - 設定画面: 版の横の知らせの後ろ。
- 言語は画面の言語の一言を選び、無ければもう一方、どちらも無ければ一言の要素を出さない（今の表示のまま）。
- 本文が無い ・`null` ・文字列でない ・印が無い ・一言が空のどの場合も、**エラーにせず通知は今のまま出る**。
- `docs/process/public-release-runbook.md` §3 の原稿の段に、書式と例（ja ・en ・上限）を 1 か所書いた。

## 1.1 Plan の承認（§9.4）

AskUserQuestion で 3 点を示し、開発者がそれぞれ選んだ（2026-10-14）。続く ExitPlanMode で計画が承認された。

| # | 問い | 開発者の選択（逐語） |
|---|---|---|
| 1 | 印の行の形 | 「(a) HTML コメント (Recommended)」 |
| 2 | 言語 | 「(a) 日本語と英語の両方 (Recommended)」 |
| 3 | 長さの上限 | 「60 文字 (Recommended)」 |

1 回目の ExitPlanMode では、開発者から次の返答があった。「claude/ブランチはあなたの方で用意して進めてもらえますか？」（§8.1）。計画にブランチの節を足して 2 回目で承認された。

## 2. as-built

### 2.1 印の行の書式

```
<!-- highlight-ja: 新キャラ アルジュンに対応 -->
<!-- highlight-en: Adds support for the new character Arjun -->
```

- 正規表現は `^\s*<!--\s*highlight-(ja|en)\s*:(.*?)-->\s*$` で、1 行ずつ当てる（`\r` は落とす）。**行全体が印であるときだけ**採る。文の途中のコメントは拾わない。
- 言語の名前は小文字の `ja` ／ `en` だけ。同じ言語が複数あれば最初の行を採る。ただし空の印は無いものと同じ扱いで、後ろの行を採る。

### 2.2 本文に運ばれる形（§3.3-2）

- `scripts/generate-release-notes.sh` の `generate_with_changes` は、原稿を `cat -- "$f"` でそのまま先頭に置く（フィルタなし）。`.github/workflows/release.yml` は `gh release create --notes-file` で渡す。⇒ HTML のコメントは API の `body` に生のまま残る。
- 実走: `bash scripts/generate-release-notes.sh --changes <原稿> v0.0.0-m4903` で EXIT=0。出力の先頭 2 行が印の行のままであることを見た。
- **スクリプトは変えていない。**

### 2.3 API の応答のフィールド

| フィールド | 型 | いつ在るか |
|---|---|---|
| `highlightJa` | string | `updateAvailable` が true で、本文に日本語の一言があるとき |
| `highlightEn` | string | 同上（英語） |

`internal/api/notice/app_update.go` の `AppUpdateResponse` にある。フィールド名は推測で決めた（指示書 §9.2）。

### 2.4 告知ファイル

**変えていない**（`{"collapsedVersion","at"}` のまま）。一言はメモリの `result.highlights` に持ち、`Status()` が `UpdateAvailable` のときだけ `Status.Highlights` へ写す。旧い形との互換は `TestStatus_LegacyNoticeFileStillWorks` で固定した（旧い形のファイルで畳みが効き、一言も載る。畳み直しても一言はファイルに書かれない）。

### 2.5 表示の面と文言

| 面 | 置き場 | testid |
|---|---|---|
| 大きいバナー（ホーム ・コンボ一覧） | 見出しの下。「主な変更: 〈一言〉」（en は「Highlights: 〈一言〉」） | `app-update-banner-highlight` |
| 畳んだ 1 行 | 「新しい版 x.y.z があります」の後ろ | `app-update-compact-highlight` |
| 設定画面の版の横 | 「新しい版 x.y.z があります」の後ろ（畳んでいれば灰色） | `app-update-settings-highlight` |

- i18n のキーは `appUpdate.highlightLabel` を 1 つ足した（ja「主な変更:」／ en「Highlights:」。文言は推測）。
- 一言そのものは i18n を通さない。
- 選び方は `web/src/features/app-update/highlight.ts` の `pickAppUpdateHighlight`。`en` で始まれば en → ja、それ以外は ja → en の順に見る（`toCustomStateLocale` と同じ判定）。

### 2.6 上限

`HighlightMaxRunes = 60`（rune 数）。超えたら 59 rune ＋ `…`（省略の印は推測）。

## 3. §3.3 の確認結果

1. **今の取得の経路**: `service.go` の `release` 構造体は `tag_name` ・`html_url` だけを持っていた。`body` は応答に在るが、デコーダが読み飛ばしていた。応答は 1 MiB で打ち切られ、これは本文を含めても足りる。
2. **本文に運ばれる形**: §2.2。
3. **告知ファイル**: 中身は `collapsedVersion` と `at` だけで、最新の版の結果はメモリにある。⇒ 一言をメモリに持てば、ファイルの形を変えずに済む（§2.4）。
4. **通知を出す面**: バナー 2 か所（`HomePage.tsx` ・`ComboListPage.tsx` に置かれた `AppUpdateBanner`）と、設定画面（`SettingsHeaderInfo.tsx` の `AppUpdateVersionNote`）。
5. **偽の取得先**: Go は `httptest`。E2E は `web/e2e/support/fake-github.mjs` で、これは `body` を返さなかった。⇒ `POST /__control` で `body` を任意で受け、受けたときだけ返すようにした（既存の M49-02 の spec は `body` を渡さないので応答は不変）。
6. **段 (ii) の基準値**（実装の前、`597f937`）:

```
make test-go-debug > base-go.txt 2>&1; echo "GO EXIT=$?"     → GO EXIT=0
grep -cE "^--- FAIL" base-go.txt → 0     grep -cE "^ok " base-go.txt → 71
make test-web > base-web.txt 2>&1; echo "WEB EXIT=$?"        → WEB EXIT=0
 Test Files  255 passed (255)
      Tests  3349 passed (3349)
make e2e > base-e2e.txt 2>&1; echo "E2E EXIT=$?"             → E2E EXIT=0
  463 passed (12.2m)
```

## 4. 破壊確認（§4.4）

一言の取り出し（`check` の中の 1 行）をコメントにした:

```
-		highlights: ParseHighlights(rel.bodyText()),
+		// highlights: ParseHighlights(rel.bodyText()), // 破壊確認
```

```
go test -count=1 ./internal/service/appupdate/ ./internal/api/notice/ > break.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestCheckNow_HighlightsFromSameResponse (0.00s)
--- FAIL: TestCheckNow_HighlightFollowsVersion (0.00s)
--- FAIL: TestCheckNow_FailureKeepsLastHighlight (0.00s)
--- FAIL: TestStatus_LegacyNoticeFileStillWorks (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/service/appupdate	0.241s
--- FAIL: TestAppUpdate_Highlights (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/api/notice	0.349s
```

代表の 1 件（逐語）:

```
service_test.go:463: status = {… UpdateAvailable:true … Highlights:{Ja: En:}}, want highlights {Ja:新キャラ アルジュンに対応 En:Adds support for Arjun}
```

戻した後:

```
git status --short
（出力なし）
go test -count=1 ./internal/service/appupdate/ ./internal/api/notice/
ok  	github.com/plexiblinp/tacpendium/internal/service/appupdate	0.252s
ok  	github.com/plexiblinp/tacpendium/internal/api/notice	0.403s
```

## 5. テスト

### 5.0 足したテスト（指示書 §5 の表との対応）

| 対象 | テスト |
|---|---|
| 取り出し | `TestParseHighlights`（16 通り）: ja と en の両方 ・片方ずつ ／ 印なし ／ 空の本文 ／ 空の印 ／ 同じ言語が 2 行 ／ CRLF ／ ちょうど 60 ・61（切る）／ 制御文字 ・双方向の書式制御 ／ HTML のタグ ・Markdown は文字のまま ／ 壊れた UTF-8 ／ 大文字の言語名 ・知らない言語 ／ 文の途中のコメント |
| 取得と保持 | `TestCheckNow_HighlightsFromSameResponse`（問い合わせは 1 回のまま ・`Status` は外へ出ない）／ `TestCheckNow_HighlightMissingOrUnreadableKeepsNotice`（`body` 無し ・`null` ・数値 ・空 ・印なし ・空の印）／ `TestCheckNow_HighlightFollowsVersion`（入れ替わり ・印の無い新版で消える ・最新では載らない）／ `TestCheckNow_FailureKeepsLastHighlight` |
| 告知ファイル | `TestStatus_LegacyNoticeFileStillWorks` |
| API | `TestAppUpdate_Highlights`（キーが出る ・HTML のタグは文字のまま ・印なしでキーが出ない） |
| 表示 | `highlight.test.ts`（言語の選び方 4 通り）／ `AppUpdate.test.tsx` の「目玉の一言(M49-03)」4 件（バナー ・設定で文字のまま、`<b>` 要素が作られない ／ 畳んだ 1 行 ／ 英語の画面 ・英語が無ければ日本語 ／ 一言なしで要素なし） |
| E2E | `web/e2e/m49-03-update-notice-highlight.spec.ts` の 2 本（偽の取得先が本文を返す → 一覧のバナー ・畳んだ 1 行 ・設定に文字のまま出て、`<b>` 要素は無い ・英語に切り替えると英語の一言 ／ 印なしの本文で要素なし） |

送るものが増えていないことは、既存の `TestRequest_SendsOnlyTheVersionQuery` と M49-02 の E2E test 3（ヘッダ）が緑のまま固定している。

### 5.1 段 (i)

```
make test-web-related F="src/features/app-update/AppUpdateBanner.tsx src/features/app-update/AppUpdateSettingsInfo.tsx src/features/app-update/highlight.ts src/locales/ja.json src/locales/en.json" > web-rel.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  134 passed (134)
      Tests  1981 passed (1981)
make e2e-only P="m49-0" > e2e-m49.txt 2>&1; echo "EXIT=$?"
EXIT=0
  5 passed (47.5s)
cd web && pnpm typecheck:e2e → typecheck:e2e EXIT=0
check-import-order EXIT=0（違反なし）／ check-enum-sync EXIT=0（ベースラインどおり）／ check-browser-storage-keys EXIT=0（違反なし）
```

### 5.2 Go 全数（debug タグ）

```
make test-go-debug > s2-go.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
grep -cE "^--- FAIL" s2-go.txt → 0
grep -cE "^ok " s2-go.txt     → 71
```

パッケージ数は基準値と同じ 71（新しいパッケージは無い）。`//go:build !debug` のファイルには触れていない。

### 5.3 Vitest 全数（E2E 全数の後に回した。CPU の取り合いで E2E の時間を揺らさないため）

```
make test-web > s2-web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  256 passed (256)
      Tests  3357 passed (3357)
```

基準値 255 ファイル ・3349 件 ＋ 足した 1 ファイル（`highlight.test.ts`）・8 件（`highlight.test.ts` 4 ＋ `AppUpdate.test.tsx` 4）＝ 256 ・3357。一致する。

### 5.4 E2E 全数（`258a551`＝実装の最後のコミット）

```
make e2e > s2-e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
grep -cE "✘" s2-e2e.txt → 0
  465 passed (11.8m)
```

基準値 463 ＋ 足した 2 本（`m49-03-update-notice-highlight.spec.ts`）＝ 465。一致する。更新通知の spec の行（逐語 ・行末は省略）:

```
  ✓  460 [chromium] › e2e/m49-02-update-notification.spec.ts:44:3 › M49-02 更新通知 › 新しい版が出ると設定画面とバ…
  ✓  461 [chromium] › e2e/m49-02-update-notification.spec.ts:117:3 › M49-02 更新通知 › 「今すぐ確かめる」の失敗は…
  ✓  462 [chromium] › e2e/m49-02-update-notification.spec.ts:136:3 › M49-02 更新通知 › ★送るのは版の問い合わせだ…
  ✓  463 [chromium] › e2e/m49-03-update-notice-highlight.spec.ts:45:3 › M49-03 更新通知の目玉の一言 › 一言を含む本…
  ✓  464 [chromium] › e2e/m49-03-update-notice-highlight.spec.ts:76:3 › M49-03 更新通知の目玉の一言 › 印の行が無い…
```

全出力はスクラッチ（`s2-e2e.txt`）に全量で落とした。

### 5.5 `go vet` ・常設の検査（1 本目 `check-artifact-integrity.sh`。リリース系 5 本は除く）

```
go vet ./... > s2-vet.txt 2>&1; echo "VET EXIT=$?"  → VET EXIT=0（出力 0 行）
```

完了報告を書く前の 1 回目（19 本すべて EXIT=0）。**報告を書き終えた後の 2 回目をコマンドごとの逐語で §10.3 に貼った（こちらが正）。**

## 6. 変更の統計

```
git diff --stat 597f937   （実装の 5 コミットの後。本報告を書く前）
 docs/process/public-release-runbook.md             |  14 ++
 internal/api/notice/app_update.go                  |   7 +
 internal/api/notice/app_update_test.go             |  37 +++++
 internal/service/appupdate/highlight.go            |  97 ++++++++++++
 internal/service/appupdate/highlight_test.go       | 119 +++++++++++++++
 internal/service/appupdate/service.go              |  26 +++-
 internal/service/appupdate/service_test.go         | 165 +++++++++++++++++++++
 web/e2e/m49-03-update-notice-highlight.spec.ts     |  88 +++++++++++
 web/e2e/support/app-update.ts                      |   7 +-
 web/e2e/support/fake-github.mjs                    |  11 +-
 web/src/features/app-update/AppUpdate.test.tsx     |  58 +++++++-
 web/src/features/app-update/AppUpdateBanner.tsx    |  20 ++-
 .../features/app-update/AppUpdateSettingsInfo.tsx  |  13 +-
 web/src/features/app-update/highlight.test.ts      |  38 +++++
 web/src/features/app-update/highlight.ts           |  22 +++
 web/src/features/app-update/types.ts               |   7 +
 web/src/locales/en.json                            |   1 +
 web/src/locales/ja.json                            |   1 +
 18 files changed, 722 insertions(+), 9 deletions(-)
```

**新規ファイル 5 本（`highlight.go` ・`highlight_test.go` ・`highlight.ts` ・`highlight.test.ts` ・`m49-03-…spec.ts`）は `+` だけ**。作る前に `ls` で同名が無いことを確かめた（E-225）。deletions の 9 行は既存ファイルの置き換え行（`release` 構造体 ・`useTranslation` の分割代入 ・import 行 ・`fake-github.mjs` の state ・`setFakeLatestRelease` の型）で、消えたテストは無い。

### 6.1 最終（Phase C ・D の後。最後の docs のコミットの直前にステージした状態）

```
git diff --stat 597f937 --cached
 .../20261014-m49-03-design-exceptions.md           | 220 +++++++++++++
 docs/process/public-release-runbook.md             |  14 +
 docs/progress/M49-03-completion-report.md          | 355 +++++++++++++++++++++
 docs/progress/m49-03-review.md                     | 198 ++++++++++++
 docs/progress/progress-log.md                      |  20 ++
 internal/api/notice/app_update.go                  |   7 +
 internal/api/notice/app_update_test.go             |  37 +++
 internal/service/appupdate/highlight.go            | 114 +++++++
 internal/service/appupdate/highlight_test.go       | 134 ++++++++
 internal/service/appupdate/service.go              |  26 +-
 internal/service/appupdate/service_test.go         | 165 ++++++++++
 web/e2e/m49-03-update-notice-highlight.spec.ts     |  88 +++++
 web/e2e/support/app-update.ts                      |   7 +-
 web/e2e/support/fake-github.mjs                    |  11 +-
 web/src/features/app-update/AppUpdate.test.tsx     |  58 +++-
 web/src/features/app-update/AppUpdateBanner.tsx    |  20 +-
 .../features/app-update/AppUpdateSettingsInfo.tsx  |  13 +-
 web/src/features/app-update/highlight.test.ts      |  38 +++
 web/src/features/app-update/highlight.ts           |  22 ++
 web/src/features/app-update/types.ts               |   7 +
 web/src/locales/en.json                            |   1 +
 web/src/locales/ja.json                            |   1 +
 22 files changed, 1547 insertions(+), 9 deletions(-)
```

新規ファイルは 9 本で、いずれも `+` だけ。内訳はコードとテストの 5 本、本報告、レビュー報告、設計伝達レポート、`m49-03` の spec。deletions は 9 行のままである（§6 の内訳と同じで、Phase C ・D で消えた行は無い）。

## 7. 判断したこと ・推測で進めた点

- **一言はメモリに持ち、告知ファイルには書かない**（指示書 §1.2-3「告知ファイル（または今の状態の持ち方）」の後者）。最新の版の結果がもともとメモリにあり、版と同じ単位で入れ替わることが自然に満たされる。ファイルに書くと、ファイルの形が変わって旧い形の扱いが要るうえ、再起動の後の 1 回目の確認までは古い一言が残りうる。
- **`body` を `json.RawMessage` で受けた**（推測）。`string` で受けると、本文が文字列でない応答で解釈全体が失敗し、`bad_response` で通知まで止まる（指示書 §9.1 に反する）。文字列として読めなければ一言なしにする。
- **双方向の書式制御（U+202A–202E ・U+2066–2069）も除いた**（推測）。制御文字（`unicode.IsControl`）ではないが、画面の並びを崩せるため。ZWJ 等のほかの書式文字は残した（絵文字を壊さないため）。
- **空の印は無いものと同じに扱い、後ろの同じ言語の行を採る**（推測）。
- **一言は新しい版のときだけ状態に載せる**（指示書 §4.1「新しい版の通知と同じ単位」）。最新である（版が同じ）ときに本文の一言を出す面は無い。
- **フィールド名 `highlightJa` ・`highlightEn`、ラベル「主な変更:」・「Highlights:」、省略の印「…」、testid** は推測で決めた（指示書 §9.2）。
- **Prettier の整形は、着手基点で整形済みだったファイル（`AppUpdateBanner.tsx`）と新規のテストにだけ掛けた**。`AppUpdateSettingsInfo.tsx` ・`AppUpdate.test.tsx` ・`api.ts` は基点の時点で Prettier に合っておらず、全体を整形すると本サブと無関係の差分が混ざる。リポの `lint` は `tsc --noEmit` であり、Prettier は検査されていない。

## 8. 進め方の記録

### 8.1 セッションが detached HEAD で始まった件

- 着手時は `HEAD detached from refs/heads/main`（`597f937`）で、`claude/` ブランチは無かった。Plan の未決事項に挙げたところ、開発者が「claude/ブランチはあなたの方で用意して進めてもらえますか？」と指示した。
- `git switch -c claude/m49-03-update-notice-highlight` は settings の deny で拒否された。
- 計画どおり、`git branch claude/m49-03-update-notice-highlight` でラベルだけを作った。detached HEAD のままコミットし、`git branch -f` でラベルを進めて `git push origin claude/m49-03-update-notice-highlight`（`pre-push-guard.sh` が通す単一形）で送った。
  - refspec 形（`HEAD:refs/heads/…`）は同フックが拒否した。パイプを付けた形も複合コマンドとして拒否された。
- `M52-04` ・`M52-05` と同型（クローン直後にブランチが無い ／ checkout ・switch の deny ／ push は単一形だけ）。設計伝達レポート §4 に載せる。

## 9. ■ 併せて更新が要るもの

- CHANGE 番号の消費：なし（設計卓が受理の手番で採番する。原稿は設計伝達レポート §6）。
- マイグレ連番の消費：なし。
- 版を上げた文書：なし（`public-release-runbook.md` は版の欄を持たない節への追記）。
- `docs-map.md` ・`code-facts.md`：再生成しない（`D-979`）。`code-facts.md` は新しいファイル（`highlight.go` ・`highlight.ts`）を拾っていない。次の再生成で入る。
- `progress-log.md` への索引行：Phase D で追記する（§10.3 に結果を書く）。

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

fresh subagent（fork ではない `general-purpose`）でレビューした。報告は `docs/progress/m49-03-review.md`。

- **高 0 ・中 2 ・低 5 ・質問 1**。チェックリスト §6 の「重大」は 0 件。
- レビュアーは次を自分で回し、どれも EXIT=0 だった。
  - 対象 2 パッケージの `go test` ・`go vet` ・`gofmt -l`
  - `features/app-update` の Vitest
  - 常設の検査 19 本（索引行が未追記の `check-progress-log-index.sh` だけ EXIT=1。手順どおり）

### 10.2 Phase C（取り込み・自動トリアージ）

| ID | 採否 | 要旨 |
|---|---|---|
| 中-1 | 採用 | 書き込みの段階で `\u202A` 等のエスケープが生の双方向制御文字になっていた（`highlight.go` 96 行 ・`highlight_test.go` 79 行）→ 範囲は数値、テスト入力は `\u` エスケープで書き直した |
| 中-2 | 採用 | 常設の検査をコマンドごとの `EXIT=` の逐語で §10.3 に貼った |
| 低-1 | 採用 | コードフェンスの中の印と、1 行に `-->` が 2 つある行を採らない（テスト 2 通り追加） |
| 低-2 | 不採用 | 書記素の途中で切れうる。直すには依存か自前の分割が要る。限界を godoc に明記した |
| 低-3 | 採用 | 空の印を飛ばす例外を godoc ・runbook に書いた |
| 低-4 | 採用 | LRM ・RLM ・ALM も除く（テスト 1 通り追加） |
| 低-5 | 採用 | E2E のバナーの一言を `toHaveText` の完全一致にした |
| 質問-1 | 回答 | 置き場は承認された計画に逐語で書いて示していた。区切り ・ラベルの有無は好みの決め手として設計伝達レポート §3-2 に挙げた |

- **「高」の不採用は 0 件。** 採否の理由の全文はレビュー報告の末尾「取り込み結果（自動トリアージ）」にある。
- 取り込みのコミットは `2508086`。
- 取り込みで触れた面は Go のサービス層と E2E spec なので、取り込み後に段 (ii) の Go ・E2E を回し直した（§5.2 ・§5.4 はこちらに差し替える）。

```
make test-go-debug > c-go.txt 2>&1; echo "go-debug EXIT=$?"
go-debug EXIT=0
grep -cE "^--- FAIL" c-go.txt → 0
grep -cE "^ok " c-go.txt     → 71
make e2e > c-e2e-full.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
grep -cE "✘" c-e2e-full.txt → 0
  465 passed (11.4m)
```

- `web/src/` には触れていないので、Vitest は §5.3（3357）を正とする。
- 再レビューは行っていない（往復 1 回＝上限 2 回の内）。
- 同じ型の文字がドキュメント側にも入っていた（設計伝達レポートの下書き ・レビュー報告の引用）。見える `\uXXXX` の表記へ置き換えた。変更したファイルの全数を 1 文字ずつ走査し、生の文字は 0 件である。

### 10.3 Phase D（記録）

- `docs/progress/progress-log.md` の末尾へ索引行を追記した（`### M49-03: …（2026-10-14）`。横断課題 4 件）。
- 設計伝達レポート `docs/handover/design-reports/20261014-m49-03-design-exceptions.md` を作成した（§2 は 0 件 ・§6 に CHANGE の原稿）。
- 完了報告 ・レビュー報告 ・索引行 ・設計伝達レポートを書き終えた後に、常設の検査を回し直した（下の逐語。§5.5 の 1 回目を差し替える。レビュー中-2 の取り込み）。

```
# bash scripts/<name>.sh > <scratch>/f/<name>.txt 2>&1; echo "<name> EXIT=$?"（1 本目 check-artifact-integrity。リリース系 5 本は除く）
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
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
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-md-emphasis(ファイル引数: 完了報告 ・レビュー) EXIT=0
# check-progress-log-index の結び: OK  検査した 187 件すべてが progress-log に現れる(ALLOW 除外 22 件) ／ 結果: 違反なし
```
