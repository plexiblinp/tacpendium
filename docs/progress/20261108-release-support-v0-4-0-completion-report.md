# リリース支援 完了報告：v0.4.0（ダークモードと中国語 ・韓国語の版）を公開リポ `tacpendium` へ出す

| 項目 | 内容 |
|------|------|
| 状態 | **完了（2026-11-09）**——本番 `v0.4.0` を公開した（rc `v0.4.0-rc.1` で 1 巡 → 本番。Release の run は 2 回とも緑） |
| 手順の正本 | `docs/process/public-release-runbook.md` v1.13.0 |
| 版 | **`0.4.0`**（投入プロンプトの指定） |
| 確定 SHA（`combomgr`） | **`12e179bff4b8d619a9c5b24eb8f1ea5231cd31f2`**（PR #455 のマージ。本作業のコミット `f30742fb` とツリーの差は 0） |
| rc を通すか | **通す**（開発者の決定。§1 の 7） |
| タグ | `v0.4.0-rc.1` → 本番 **`v0.4.0`**（同じ公開側 commit `71c8d7a`「Release 0.4.0」・SSH 署名の annotated タグ） |
| リリースページの URL | **本番＝`https://github.com/plexiblinp/tacpendium/releases/tag/v0.4.0`**（Latest ・Pre-release 表記なし）／ rc＝`https://github.com/plexiblinp/tacpendium/releases/tag/v0.4.0-rc.1`（Pre-release） |
| 作業ブランチ | `claude/release-support-v0-4-0`（`main` で始まったセッションで `git switch -c` で作った＝`D-1272`）。本報告と progress-log の行は**確定 SHA の後に `main` を変えないため、リリースの後にマージする** |

---

## 1. やること 1〜12 の結果

| # | 結果 |
|---|---|
| 0 着手前 | `git branch --show-current`＝`main` ⇒ `git switch -c claude/release-support-v0-4-0`。設計卓のマージ＝`grep -c 'D-1300' docs/process/parallel-board.md`＝4 ・`docs/change-notes/CHANGE-297-notification.md` 在り。`check-artifact-integrity.sh`＝違反なし |
| 1 一覧 | v0.3.0 の確定 SHA `6830387b` の後に足された報告は 46 本（完了報告 37 ・調査 ・RESEARCH ほか）。§1.1 に一覧。原稿に無く利用者に見えるもの＝(a) 英語 ・中国語 ・韓国語で組み込みプリセット名 ・マイコンボの状態のタグ ・キャラ名が画面の言語で出る（`CHANGE-284` ・`288` ・`291`）／ (b) macOS ・Linux でデータのフォルダ 0700 ・ファイル 0600（`M53-04` ・`CHANGE-277`）／ (c) 起動時の案内の日英併記（`M51-01`）／ (d) 読み込みの失敗の表示がサーバの文面に（`CHANGE-288` e）。**開発者の判断＝どれも載せない**。【要確認】の材料＝`M43-15` 完了報告 §2.1〜2.5（レーンの照合 ・jump の例外 ・手動確認の戻り ・もう一方のタブの PC 版 ・② の撤去と ③→② の繰り上げ）／ `M53-03` 完了報告 §2（5 回で 30 秒 ・倍々 ・上限 5 分 ・ループバックは数えない ・待ちの秒の表示） |
| 2 更新の前に | **マイグレは増えていない**（`git diff --stat 6830387b HEAD -- migrations/` が空。最新は `000015_data_seed_arjun`）。**`config.toml` の項目も増えていない**（`internal/config` の差は `TACPENDIUM_PORT` の判定を `PortFromEnv` に寄せた ・起動時の文面の日英併記 ・許可ホストの誤りの文面の日英併記だけ。`config.toml.example` は不変。`M53-03` の制限は値が固定で設定項目なし＝`CHANGE-278`。`TACPENDIUM_PORT` は開発 ・テスト用の環境変数＝`CHANGE-289` f）⇒ **「データの形を更新します」の行は入れない** |
| 3 原稿 | `docs/release-notes/v0.4.0.md` を新設（開発者が文言を確定。日付 2026-11-09。追加の項目なし）。出力は §1.2 |
| 4 見直す文書 | (a) `README.md` ・`README.en.md`＝「最近の更新」に 0.4.0 の 3 行を足し 0.1.0 を外した（直近 3 回）。「開発中の機能」の多言語の行を「画面は対応済み ・データは日本語のまま」へ。**誤りの連絡先が「GitHub の Issue」だったが公開リポは Issues を閉じている（`SUPPORT.md` §3）⇒ フィードバックのフォームへ**（開発者の決定＝案 A）。同じ文言が `docs/usermanual/tacpendium-readme.html` の 219 行目にもあり、開発者の決定で同じく直した ／ (b) `SECURITY.md` §3＝§1.3 ／ (c) `NOTICE` の連絡先＝`plexiblinp.contact@gmail.com`（伏せ字でない） |
| 5 確定 SHA | 3 ・4 を `f30742fb` でコミット → push → PR #455 → 開発者がマージ → **`12e179bf`**（`git diff --stat f30742fb 12e179bf` が空＝ツリーは同じ） |
| 6 テスト | 4 種とも緑（§2） |
| 7 rc の材料 | `git log --oneline 6830387b..12e179bf -- .github/workflows/ scripts/release-* scripts/check-release-*` ⇒ `cad236bd`（secret scan の取得の再試行・D-1295）／ **`40745548`（外部 Actions の `uses:` を 40 桁の SHA で固定。`release.yml` を含む 5 本）** ／ `360163b8` ・`01f9d733`（pnpm の版 ・`pr-checks.yml`）／ **`e4bfa609`（Node 22.23.4 へ固定。`release.yml` を含む）**。**開発者の決定＝rc を通す** |
| 8 同期 | §3 |
| 9 公開リポの検査 | 同期の push（`ebd2768..71c8d7a`）の後、`PR checks` ・secret scan ・`Security` が**すべて緑**（開発者の確認）。rc の Release の run も**すべて緑**（署名の検証 ・門 ・vuln gate ・クロスビルド ・照合 ・SBOM ・attestation ・作成。Actions を SHA で固定した `release.yml` の初の実走）。Code scanning に `web/e2e/support/fake-github.mjs:32`（Information exposure through a stack trace）が出ている＝`D-1225` で「Used in tests」で dismiss と決めた分。**開発者の見立て＝前回は公開側で dismiss していなかった**。開発者が dismiss する（再び出たら開発者が設計卓へ連絡） |
| 10 タグ | rc `v0.4.0-rc.1`＝開発者が打刻 ・`verify-tag` ・push。Release の run はすべて緑。リリースページは Pre-release ・変更点が本文の先頭 ・配布物 7 件（§1.4。開発者の確認 2026-11-09）。**本番 `v0.4.0`**＝開発者が `71c8d7a` に打刻 ・`verify-tag`＝`Good "git" signature for tacpendium-release`（ED25519 ・fingerprint `SHA256:DNUzCgb4rQfdgruuOyJHnBQAn1fm6xJEymA3DCn0fEE`。runbook §2.C の C-1 と同じ鍵。★出力の逐語は「… with ED25519 key SHA256:…」だが、そのまま写すと secret scan の `generic-api-key` に当たるため、runbook と同じ書き方にした）・push。**D-3（利用者の立場での検証）**＝本番のページから落とした `tacpendium-windows-amd64.zip`（sha256 `c7761ea76b3befe39a446e994b4b66f46e20bd2bac3500660affabfefd5632b3`。rc と違うのは版の文字列が違う別ビルドのため）が `Get-FileHash` と `.sha256` の照合で `True` ／ `gh attestation verify --repo plexiblinp/tacpendium`＝`✓ Verification succeeded!`（Build ・Signer workflow とも `.github/workflows/release.yml@refs/tags/v0.4.0`）。本番の Release の run は緑 ・リリースページは Latest ・Pre-release 表記なし ・変更点が本文の先頭 ・配布物 7 件（開発者の確認 2026-11-09） |
| 11 配布物の起動 | **rc の Windows 版で問題なし**（2026-11-09 ・開発者）＝(a) 起動 ・0.3.0 のデータがそのまま見える ・版 `0.4.0-rc.1`（マイグレなし）／ (b) OS を暗い設定にして起動すると暗い配色で始まり白い画面が出ない ・配色の 3 択 ・ヘッダの明暗の切り替え ／ (c) English ・简体中文 ・繁體中文 ・한국어 を選べ、再読み込みで保たれる ／ (e) 書き出しは明るい色 ・QR は白地で読み取れる。(d) **本番の後に手元の 0.3.0 の exe を起動し、「0.4.0 が出ました」と一言「ダークモードと中国語・韓国語に対応」が出た**（英語 ・中国語の画面では英語の一言。開発者の確認＝OK） |
| 12 リリースの後 | **公開リポの Dependabot alerts＝21 → 3**（`GHSA-337j-9hxr-rhxg` ・`GHSA-rj75-hqrm-r3gf` ・`GHSA-wrjc-x8rr-h8h6`。本番の後に開発者が再確認 ・同じ 3 件）。**Echo v4 の警告はすべて消えた**。内訳と `SECURITY.md` §3 とのずれは §1.3 |

### 1.1 v0.3.0 の後に足された報告（`git diff --diff-filter=A --name-only 6830387b HEAD -- docs/progress/`）

| ファイル | 題 |
|---|---|
| `20261021-improvement-lane-bundle-4-completion-report.md` | 改善レーン 束 4（検査と規約の文言の束） |
| `20261022-emudhra-node-update-completion-report.md` | eMudhra の中間 CA の鍵の漏えいへの対応（Go 1.26.10 ・Node.js ほか） |
| `20261101-tray-taskbar-created-fix-completion-report.md` | 通知領域のアイコンがエクスプローラーの再起動で戻らない不具合 |
| `20261102-improvement-lane-bundle-5-completion-report.md` | 改善レーン 束 5（vitest の上げ ・Actions の SHA 固定 ・依存の方針の古い注記） |
| `20261106-improvement-lane-bundle-6-completion-report.md` | 改善レーン 束 6（`git switch -c` の単一形 ・検査の小物 3 つ） |
| `20261108-punish-jp-exclusion-seed-check-report.md` | 調査: ジャストパリィのタブで外す技に damage が NULL のものが seed にあるか |
| `20261108-secret-scan-download-retry-report.md` | 改善レーン: secret scan の配布物の取得に再試行 |
| `M43-15-completion-report.md` | 確定反撃の改善の束（レーンの照合 ・手動確認の戻り ・もう一方のタブの PC 版 ・空の ② の撤去） |
| `M43-16-completion-report.md` | ダメージの範囲（0〜99999）をサーバ ・CSV ・確定反撃の生成に揃える |
| `M50-RESEARCH-01-report.md` ・`M50-01`〜`M50-06-completion-report.md` | ダークモード（仕組み ・画面の置き換え 1〜4 ・ゲートを開ける） |
| `M51-RESEARCH-01-report.md` ・`M51-01` ・`M51-02a` ・`02b` ・`02c` ・`M51-03-completion-report.md` | 多言語（言語の仕組み ・日本語のハードコードの撤去 ①〜③ ・中国語 ・韓国語） |
| `M52-09`〜`M52-21-completion-report.md` ・`M52-RESEARCH-02-report.md` | Go ・seedgen ・TS の分割の波（`M52-10` は待ち受けと停止の是正＝利用者に見える） |
| `M53-03`〜`M53-08-completion-report.md` ・`M53-RESEARCH-01-report.md` | ログインの試行回数の制限 ・データの置き場の権限 ・pnpm 10 ・Echo v5 ・依存の更新 ・zod 4 |
| `20261019-release-support-completion-report.md` | 前回（v0.3.0）のリリース支援（範囲の境にあるため一覧に出る） |

### 1.2 原稿の出力

```
$ bash scripts/generate-release-notes.sh --resolve-changes v0.4.0
docs/release-notes/v0.4.0.md
rc=0
$ bash scripts/generate-release-notes.sh --resolve-changes v0.4.0-rc.1
docs/release-notes/v0.4.0.md
rc=0
$ bash scripts/generate-release-notes.sh --changes docs/release-notes/v0.4.0.md v0.4.0 > notes.md
rc=0 lines=114
<!-- highlight-ja: ダークモードと中国語・韓国語に対応 -->
<!-- highlight-en: Adds dark mode and Chinese / Korean UI -->
0.4.0（2026-11-09）の変更点です。
```

印の行は先頭の 2 行。一言の長さ＝ja 17 文字 ・en 38 文字（上限 60）。

### 1.3 `SECURITY.md` §3 と Dependabot alerts（やること 4(b) ・12）

**同期の前（2026-11-09 ・開発者が公開リポの画面から写した 21 件）**。各 ID の対象は GitHub の勧告 API（`api.github.com/advisories/<ID>`。本セッションでは届いた）と `pnpm audit` で引いた。

| ID | パッケージ | 今の `main` | 見込み |
|---|---|---|---|
| `cxf3` ・`h7wr` ・`f48p` ・`9969`（`M53-07` §5 の 4 件）／ `h9g5` ・`v753` ・`3pmx` ・`2ffq` ・`246p` ・`99jh` ・`r7w9`（2026-10-28 公開の 7 件。リポ内に記録なし） | echo/v4（v0.3.0 は v4.15.4） | echo/v5 v5.4.2（v4 は `go.mod` ・`go.sum` に 0。v5 の対象範囲＝`<5.4.1` ・`<5.4.0` ・`<5.1.0` に当たらない） | 消える |
| `rq7h` ×2 ・`698v` | vite | 6.4.5（`M53-07`） | 消える |
| `mrhx` ×2 | zod | 4.6.7（`M53-08`） | 消える |
| `qxg6` ・`xp26` | @vitest/mocker | 4.1.12（束 5） | 消える |
| `337j` ・`wrjc` | react-router 6.30.6 | 同じ | 残る（表に在る） |
| `vfj7` | braces 3.0.3 | 同じ | 残る（**勧告は 2026-10-23 に取り下げ済み＝Withdrawn**） |

- 表の `GHSA-82fw`（Vitest）は 21 件に無い ⇒ 外した。`vfj7` は表に無い ⇒ 開発者の決定で足した（理由＝取り下げ済み ・ビルドの時だけ ・配布物に入らない ・修正版なし。見直す条件＝警告が閉じたとき ／ Tailwind CSS 4 へ移るとき）。
- 同期の push の時の表示＝`GitHub found 21 vulnerabilities on plexiblinp/tacpendium's default branch (1 critical, 7 high, 13 moderate)`（数え直しの前の数）。

**同期の後（2026-11-09 ・開発者の確認）＝3 件**：`GHSA-337j-9hxr-rhxg` ・`GHSA-rj75-hqrm-r3gf` ・`GHSA-wrjc-x8rr-h8h6`。

- 21 → 3。Echo v4 の 11 件は**消えた**（followup `public-echo-v4-advisories-until-next-release` の見込みどおり）。vite ・zod ・vitest の分も消えた。
- **想定と違った 2 点**：
  - `vfj7`（braces）は**閉じた**。取り下げの後の最初の数え直しで閉じたとみる。
  - `rj75`（postcss-selector-parser 6.1.4）が**新しく出た**。lockfile の版は v0.3.0 から同じ 6.1.4。勧告の `updated_at` は 2026-10-26 で、今の対象範囲は `>=7.0.0 <7.1.6` と `<6.1.5`。推測：10/26 の更新で 6 系が範囲に入り、今回の数え直しで当たった。判断は `scripts/vuln-exclusions.tsv` に既にある（ビルド時に自分たちの CSS を解析するだけ。見直す契機＝Tailwind 4 へ移るとき）。
- **⇒ `SECURITY.md` §3 の表は 1 行ずれたまま出る**（表＝337j ・wrjc ・vfj7 ／ 実際に開いている＝337j ・wrjc ・rj75）。確定 SHA の後に `main` を変えないため、**開発者の決定＝この版はこのまま出し、次のリリースで直す**（§4 の 1）。

### 1.4 rc の配布物（2026-11-09 ・開発者がリリースページから写した）

| ファイル | 大きさ | sha256 |
|---|---|---|
| `tacpendium-darwin-arm64.tar.gz` | 23.4 MB | `a8e0d096a3b71f7f0456cf4b6f1a9195e15677155e252c8b185c0ee9e121585e` |
| `tacpendium-linux-amd64.tar.gz` | 23.7 MB | `c9db20312d30126a3702f52b434f0c75d7d981488d04ddb7c40eb3e0f7f98e14` |
| `tacpendium-windows-amd64.zip` | 24 MB | `c8d2730c99e877f5132d85416932cefcdd8d8ea7439727f0f337abbe9a16ab27` |
| `tacpendium.spdx.json` | 1.01 MB | `e8bacc4a02b4d439647eaa4c6c5ff80b6790ae8ed14721f294a1ca510bc748b2` |
| `.sha256` ×3 | 95〜97 Bytes | — |

---

## 2. テストの全数（確定 SHA `12e179bf` と同じツリー ・devContainer ・2026-11-09）

| コマンド | 結果 |
|---|---|
| `go test -count=1 ./...` | **rc=1**。FAIL 4 パッケージはすべて `tmp/astra-final-bcda558-evidence/tests/...`（`cmd/studyviewer` ・`internal/b1` ・`internal/gitsync` ・`internal/safepath`。`[build failed]`）。`tmp/` は `.gitignore` の `/tmp/` で無視され、確定 SHA に無い（`git ls-files tmp` が 0 件） |
| `go test -count=1 $(go list ./... \| grep -v /tmp/)`（82 パッケージ） | **rc=0 ・`ok` 72 ・FAIL 0 ・`(cached)` 0**（`no test files` 10） |
| `go test -count=1 -tags=debug $(go list -tags=debug ./... \| grep -v /tmp/)` | **rc=0 ・`ok` 73 ・FAIL 0 ・`(cached)` 0**（`no test files` 9） |
| `(cd web && CI=true pnpm test)` | **rc=0 ・`Test Files  308 passed (308)` ・`Tests  4500 passed (4500)`**（Duration 54.99s） |
| `make e2e` | **rc=0 ・`595 passed (8.1m)`** ・`E2E ports: free (47388 5271 48388 49388)` |

常設の検査（`scripts/check-*.sh` の全数 ・`f30742fb` の作業ツリー）：26 本すべて rc=0。`check-release-version.sh` は引数が要るため `--self-test`＝合格。**`check-release-*` は手元の `dist/release`（2026-10-20 の v0.3.0 の物）を見ているため合否に数えない**＝リリースの run の結果で代える（§1 の 9）。

---

## 3. 同期

- `bash scripts/make-public-snapshot.sh --ref 12e179bff4b8d619a9c5b24eb8f1ea5231cd31f2 --out tmp/public-snapshot --force --zip tmp/public-snapshot.zip` ⇒ **4512 件 ・SHA-256 `360d96eb156daa0ff8828468125912693288eebe42b6c71b9fae9011c58f75b6`**（56,701,838 バイト）。`scripts/sync-public-snapshot.ps1` の SHA-256＝`585d8beb9143e00399c5756cfc57143293ca1fb1b3330e0eeaedd72c83bc0040`
- Windows の作業フォルダ＝`C:\Users\altle\tacpendium-20261109release`（ZIP ・`scripts\sync-public-snapshot.ps1` ・公開側の新しいクローン `tacpendium\`）。VS Code の「ダウンロード」で運び、`Get-FileHash` が 2 本とも一致（`True`）→ `Unblock-File`
- 公開側のクローン＝`main` ・clean ・`origin`＝`plexiblinp/tacpendium` ・先頭 `ebd2768 Release 0.3.0`（`v0.3.0` ・`v0.3.0-rc.1`。**v0.3.0 の報告の `5840f6e` は 10/25 の履歴の書き換え〔`D-1221`〕の前の SHA**）・`user.email`＝`137599042+plexiblinp@users.noreply.github.com`
- dry-run：SHA 一致 ／ 4512 件 ・ディレクトリ 254 ・`.git` 混入なし ・**必須ファイル 10 件すべて在り** ／ origin ・branch ・clean OK ／ 同期先 4019 件 → **削除 2 ・追加 495 ・上書き 554**
  - **手元の突き合わせ**：`make-public-snapshot.sh --ref 6830387b`（v0.3.0）を作って今回の出力と比べた ⇒ 4019 ／ 4512 ・削除 2 ・追加 495 ・上書き 554 で**完全一致**（公開側 `main` は v0.3.0 の同期の結果からずれていない）
  - 削除 2 件＝`web/src/lib/ja-label.ts` ・`ja-label.test.ts`（`M51-02c` で撤去＝`CHANGE-288` g）
  - 追加 495 件の内訳＝`web/src` 161 ・`docs/progress` 79 ・`docs/instructions` 70 ・`docs/handover` 48 ・`docs/change-notes` 44 ・`web/e2e` 15 ・`cmd/seedgen` 13 ・`cmd/tacpendium` 13 ・`internal/infra` 13 ・`internal/service` 13 ほか。秘密情報 ・DB ・`tmp/` ・`human-notes` なし。最大は M52 の golden（`combo-editor.golden.json` 6.8MB ほか＝`CHANGE-297`）
- `-Apply` → 確認（`ShouldProcess` は 1 回だけ）に `Y` → 同期完了
- `git add -A` → `git status --short` が **1050 行**（期待 1051）⇒ `R  web/src/lib/ja-label.test.ts -> web/src/test/ja-label.test.ts` の rename 検出で 1 行にまとまった。`git diff --cached --name-status --no-renames` は **1051**、`D` は意図した 2 件だけ
- `git diff --cached --check`＝**3 行**（`ComboEditorBasicFields.golden.test.tsx:1064` ・`PresetCopyDialog.test.tsx:90` ・`referenced-keys.test.ts:137`。いずれも `new blank line at EOF`）＝開発リポの `git diff --check 6830387b 12e179bf` と完全一致 ⇒ 同期由来ではない
- commit `Release 0.4.0`＝`71c8d7a`。`git log --format='%h %ae %ce %s' origin/main..HEAD` ⇒ 1 行 ・作者 ・コミッターとも noreply → push `ebd2768..71c8d7a main -> main`

---

## 4. 設計卓への申し送り（原稿）

1. **`SECURITY.md` §3 の表が 1 行ずれたまま 0.4.0 を出した**（§1.3）。次のリリースのサブで直す＝`GHSA-rj75-hqrm-r3gf`（postcss-selector-parser）の行を足す（`vuln-exclusions.tsv` の理由を写す）・`GHSA-vfj7-8cjw-p6xm`（braces）の行を外す。**followup の原稿**＝`security-md-table-rj75-vfj7-after-v040`（発生元＝本報告 §1.3 ／ 未解消の理由＝確定 SHA の後に `main` を変えない ／ 再開の条件＝次のリリースの「見直す文書」の手番 ／ 2026-11-09・未着手）
2. **`scripts/vuln-exclusions.tsv` の `GHSA-vfj7-8cjw-p6xm` の行**：勧告は 2026-10-23 に取り下げ済み（Withdrawn）・公開リポの警告も閉じた。行を外す候補（`M53-07` §4 でも「外す候補」）。**followup の原稿**＝`vuln-exclusions-vfj7-withdrawn`（発生元＝本報告 §1.3 ／ 未解消の理由＝リリースの担当は `scripts/` を直さない ／ 再開の条件＝依存の方針のサブか改善レーン ／ 2026-11-09・未着手）
3. **runbook §3「同期の前後で迷いやすいところ」の 1 に足す案**：`go test -count=1 ./...` は Git が無視している `tmp/` の下の `.go` も拾う（今回、別作業の置き場 `tmp/astra-final-bcda558-evidence/` が `[build failed]` で 4 パッケージ赤）。⇒ 全数は `go test -count=1 $(go list ./... | grep -v /tmp/)` と書くか、「`tmp/` の赤は確定 SHA に無いので除いて回し直す」の 1 行を足す。`make test-go` が同じ母集団かは確かめていない
4. **runbook §3 の 3（`git diff --cached --check`）の近くに足す案**：`git status --short` の行数は rename の検出で dry-run の合計（削除 ＋ 追加 ＋ 上書き）より少なく出ることがある。⇒ 件数の照合は `git diff --cached --name-status --no-renames | Measure-Object -Line` で行う
5. **runbook §3 の 4（rc の判断）・7（作者のアドレス）は今回そのまま効いた**。`.ps1` の確認（`ConfirmImpact = 'High'`）は `ShouldProcess` が 1 回だけなので `Y` と `A` は同じ、と §3 の同期の段に 1 行あると迷わない（開発者に聞かれた）
6. **Dependabot の勧告の更新で、依存を変えなくても警告が出入りする**（§1.3 の rj75 ・vfj7）。runbook §3 の表 2「`SECURITY.md` の表の見直し」は**同期の前の一覧**で行う形だが、同期の後の数え直しで変わりうる。⇒ 「同期の後の一覧でも突き合わせ、ずれたら次のリリースで直す（確定 SHA を動かさない）」を足すとよい。あわせて、同期の前に GitHub の勧告 API で各 ID の `withdrawn_at` ・`updated_at` を見ると予見できる（本セッションでは `api.github.com/advisories/<ID>` が 200 で返った。`M53-07` の時は 403）
7. **README とユーザーマニュアルの誤りの連絡先**：`D-1269` で足した多言語の行（README ・`README.en.md` ・`docs/usermanual/tacpendium-readme.html`）が「GitHub の Issue」を案内していたが、公開リポは Issues を閉じている。今回フォームへ直した。利用者向けの文書に連絡先を書くときは `SUPPORT.md` の窓口に揃える、を playbook の検収に足すかは設計卓の判断
8. **Code scanning の `fake-github.mjs:32`**（`D-1225`）：開発者の見立てで前回は公開側で dismiss していなかった。今回開発者が dismiss する。再び出たら開発者が設計卓へ連絡する
9. **報告の PR で secret scan が赤になった**（2026-11-09）。`verify-tag` の出力「`… with ED25519 key SHA256:<fingerprint>`」を逐語で写した行が `generic-api-key` に当たった（公開鍵の fingerprint で秘密ではない）。検査は弱めず、runbook と同じ「fingerprint `SHA256:…`」の書き方へ直した（手元で betterleaks 1.8.1 を checksum を照合して走らせ、`no leaks found` を確かめた）。⇒ リリース支援の投入プロンプトか runbook §3 の 7 の近くに「`verify-tag` の出力は『key』の語ごと逐語で写さない」を足すとよい
10. followup `public-echo-v4-advisories-until-next-release` は**消化**（Echo v4 の 11 件が閉じた。★畳むのは設計卓）

---

*以上。*
