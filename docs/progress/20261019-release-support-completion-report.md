# リリース支援 完了報告：v0.3.0（アルジュンの版）を公開リポ `tacpendium` へ出す

| 項目 | 内容 |
|------|------|
| 状態 | **完了（2026-10-20）**——本番 `v0.3.0` を公開した。2026-10-19 夜に公開リポの `PR checks` が Queued のまま走らず rc の手前で中断し、翌朝に緑を確かめて再開した（§5 は中断時の再開手順として残す） |
| 投入プロンプト | `docs/handover/session-prompts/20261019-release-support-arjun.md` 1.1.0 |
| 手順の正本 | `docs/process/public-release-runbook.md` v1.10.0 |
| 版 | **`0.3.0`**（開発者確定。公開側の最新タグは `v0.2.0`） |
| 確定 SHA（`combomgr`） | **`6830387b62c16d6bd2fdf226e5bbe7006dd358e2`**（PR #385 のマージ） |
| rc を通すか | **通す**（`v0.3.0-rc.1`。§1 の 8）——**打刻 ・Release の run 緑 ・Windows で起動確認済み** |
| タグ | `v0.3.0-rc.1` → 本番 **`v0.3.0`**（同じ公開側 commit `5840f6e`「Release 0.3.0」・SSH 署名の annotated タグ） |
| リリースページの URL | `https://github.com/plexiblinp/tacpendium/releases/tag/v0.3.0`（Latest ・Pre-release 表記なし） |
| 作業ブランチ | `claude/release-support-arjun`（本報告はこのブランチにだけ在る。**確定 SHA の後に `main` を変えないため、マージはリリースの後**） |

---

## 1. やること 1〜12 の結果

| # | 結果 |
|---|---|
| 1 版 | 公開側のタグ＝`v0.2.0` ・`v0.2.0-rc.1`（同じ commit `ffdb69e`「Release 0.2.0」）／ `v0.1.0` ・`v0.1.0-rc.1`。README の「最近の更新」の最新は 0.2.0（2026-09-29）。**開発者が `0.3.0` に確定** |
| 2 一覧 | `v0.2.0` より後に足された完了報告は約 40 本（`M43-05`〜`M43-14` ・`M45-01`〜`05` ・`M49-01`〜`03` ・`M52-01`〜`08` ・`M53-01` ・`02` ・改善レーン各束）。`M49-02` は `v0.2.0` より後 ⇒ **「この版からお知らせします」の行は残した**。原稿に無く利用者に見えるもの＝`M43-05`（表記の訂正）・`M45-03`（重複の警告のリンク ・更新日時順の不具合）・`M52-05`（取込の確定の順）・`M53-02` の残り（iframe ・タイムアウト）・`M52-04` ・`M45-01`。**開発者の判断＝前の 3 つを足し、残りは載せない** |
| 3 原稿 | `docs/release-notes/v0.3.0.md` を新設（日付 2026-10-20）。`--resolve-changes v0.3.0` → `docs/release-notes/v0.3.0.md`（rc の `v0.3.0-rc.1` も同じ原稿を拾う）／ `--changes … v0.3.0` → rc=0 ・113 行 ・先頭 2 行が `<!-- highlight-ja: 新キャラ「アルジュン」に対応 -->` ・`<!-- highlight-en: Adds the new character Arjun -->` |
| 4 フォーム | `SUPPORT.md` §2 ・§3 ／ `CONTRIBUTING.md` ・`.en.md` §2 ／ `README.md` ・`.en.md` の「開発について」／ `docs/usermanual/dist-readme.txt`（→ `README.txt` を `check-dist-readme.sh --write` で再生成 ・照合緑）。いずれも「返信できない ・個人情報を書かない ・回答が要るものはメール ・脆弱性は `SECURITY.md`」を併記。URL の末尾に `?usp=` を付けていない |
| 5 見直す文書 | 「最近の更新」に 0.3.0 の 3 行を足した（直近 3 回＝0.3.0 ・0.2.0 ・0.1.0）。**`SECURITY.md` §3 は変更なし**＝開発者の確認で開いている警告は `GHSA-337j-9hxr-rhxg` ×1 ・`GHSA-82fw-gwwq-j7x9` ×3 ・`GHSA-wrjc-x8rr-h8h6` ×1（push の時の表示「5 moderate」と一致）で、3 種とも表に在る。`NOTICE` の連絡先は伏せ字でない |
| 6 確定 SHA | 3〜5 を `a18fd2b5` でコミット → PR #385 → 開発者がマージ → **`6830387b`** |
| 7 テスト | 4 種とも緑（§2） |
| 8 rc | `v0.2.0` の後に `release.yml` ・リリース経路が変わっている（`66f103e0` `718f238e` M43-06 ／ `f588741b` `8b3aa7dd` M49-01 ／ `f9bbc277` M49-02 ／ `01883448` M53-01 ／ `96575d5e` 見直し 1 回目）。加えて Ubuntu 26 への移行（2026-10-19〜）。**⇒ rc を通す**（なお `release.yml` ・`pr-checks.yml` の runner は `ubuntu-24.04` に固定されている。`ubuntu-latest` は `nightly-crossbuild.yml` だけ） |
| 9 同期 | §3。dry-run → `-Apply` → commit `Release 0.3.0` → push 済み（公開側 `ffdb69e..5840f6e`） |
| 10 公開リポの検査 | **(1) 緑**（2026-10-20 朝に開発者が確認＝`Release 0.3.0` の push の run と `Security`〔dependency vulnerabilities ・secrets〕・`Nightly` ・Dependency graph の更新がすべて緑。前夜は 12 分以上 Queued だったが、一晩で走り終えた）／ (2) 門 `check-release-extraneous.sh`＝**手元の練習で緑**（§2.1）。公開リポの CI では rc の run で見る |
| 11 タグ | **rc `v0.3.0-rc.1`**＝開発者が打刻 ・push。Release の run はすべて緑。Pre-release のページで変更点が本文の先頭に在り、配布物 7 件がそろう（開発者の確認 2026-10-20）：`tacpendium-darwin-arm64.tar.gz`（23.3MB ・sha256 `a402e190…4e79`）／ `tacpendium-linux-amd64.tar.gz`（23.6MB ・`71d692dc…7bd8`）／ `tacpendium-windows-amd64.zip`（23.8MB ・`18fd3556…5e2f`）／ `tacpendium.spdx.json`（1.02MB ・`df8cc4d0…f0fa`）／ `.sha256` 3 本。**本番 `v0.3.0`**＝開発者が `5840f6e` に打刻 ・`verify-tag` ・push。Release の run はすべて緑。リリースページは Latest ・Pre-release 表記なし ・配布物 7 件（開発者の確認 2026-10-20） |
| 12 配布物の起動 | **rc の Windows 版で緑**（2026-10-20 ・開発者）＝(a) 起動してブラウザで画面が開く ／ (b) 0.2.0 のデータがそのまま見え、設定画面の版が `0.3.0-rc.1` ／ (c) アルジュンが選べ、技の一覧が出る。★起動の前に**ノートンの検知で、安全の判定が出るまでしばらく実行できなかった**（§4 の 9）。**更新のお知らせ**＝本番の後に rc の exe を起動し直し、「0.3.0 が出ました」と目玉の一言「新キャラ「アルジュン」に対応」が出た（緑）。**D-3（利用者の立場での検証）**＝本番のページから 3 アーカイブを落とし、`Get-FileHash` と `.sha256` の照合が 3 本とも OK ／ `gh attestation verify --repo plexiblinp/tacpendium` が 3 本とも `Verification succeeded`（`release.yml@refs/tags/v0.3.0`）。本番の sha256＝windows `d81e4c85…b40a3` ／ linux `26451e48…9098` ／ darwin `a12cafaa…a488`（rc と値が違うのは版の文字列が違う別ビルドのため。`tacpendium.spdx.json` は落とさずに検証から外した） |

## 2. テストの全数（確定 SHA `6830387b` ・devContainer）

| コマンド | 結果 |
|---|---|
| `go test -count=1 ./...` | rc=0 ・`ok` 70 パッケージ ・FAIL 0 ・`(cached)` 0 |
| `go test -count=1 -tags=debug ./...`（`pr-checks.yml` の `go test (debug tag)` と同じ） | rc=0 ・`ok` 71 パッケージ ・FAIL 0 ・`(cached)` 0 |
| `(cd web && pnpm test)`（`CI=true` で 1 回だけ走らせた） | rc=0 ・`Test Files  262 passed (262)` ・`Tests  3511 passed (3511)` |
| `make e2e` | rc=0 ・`487 passed (6.8m)` ・失敗 0 ・flaky 0 ・終了後 `E2E ports: free` |

- 1 回目の web test は `pnpm test --run` と打ち、pnpm 9 が `Unknown option: 'run'` で拒否した（テストは走っていない）。`CI=true pnpm test` で回し直したものが上の結果。

### 2.1 Release の門の手元の練習（2026-10-20 ・`docs/progress` 以外は確定 SHA と同じツリー）

| 段 | 結果 |
|---|---|
| `check-manual-images.sh` | rc=0 ・説明書 2 本 ／ 図の参照 29 件 ・違反なし |
| `check-dist-readme.sh` | rc=0 ・一致 ・アーカイブ名 3 本 ✅ |
| `make build-all APP_VERSION=0.3.0-rc.1` | rc=0（ldflags `-X …/health.Version=0.3.0-rc.1`） |
| `build-release-archives.sh` → `check-release-archive.sh` | rc=0 ・違反なし（3 本） |
| `check-release-extraneous.sh` | rc=0 ・3 本とも exe 1 ／ README 1 ／ 追加同梱物 8 ／ 説明書 31 ／ **誤混入 0** |
| `check-release-version.sh 0.3.0-rc.1` | rc=0 ・linux 版を起動して `{"status":"ok","version":"0.3.0-rc.1"}` |

- 前日の全数の検査で赤だった `check-release-archive.sh` は、9/19 の古い `dist/release/` を見ていたためであり、組み直した後は緑。

## 3. 同期

- `make-public-snapshot.sh --ref 6830387b… --force --zip`：**4019 件 ・SHA-256 `336d6650463ebe8d602eb00b0a45bc4fa35785829e7bbfe241d17117b43f9a15`**。`check-public-snapshot.sh`＝違反なし（母数 4036 ／ 公開 4019 ／ 除外 17＝`.devcontainer/**` 8 ・`docs/seed-data/**` 8 ・SCANOSS chronology CSV 1。いずれも既定の除外）
- Windows 側の作業フォルダ＝`C:\Users\altle\tacpendium-20261020release`（ZIP ・`scripts\sync-public-snapshot.ps1` ・公開側の新しいクローン `tacpendium\`）
- dry-run：SHA 一致 ／ 4019 件 ・ディレクトリ 239 ・`.git` 混入なし ・**必須ファイル 10 件すべて在り** ／ origin ・branch ・clean OK ／ 同期先 3646 件 → **削除 5 ・追加 378 ・上書き 300**（3646 − 5 + 378 = 4019）
  - 削除 5 件はすべて移動（`0716c4e2` 見直し 1 回目）＝`.claude/commands/next_milestone_kit.md` → `old/` ／ `docs/process/20260929-release-notes-draft.md` → `archive/` ／ `cleanup-report-20260607.md` ・`-20260627.md` → `phase1/` ・`phase2/` ／ `M48-08-alias-collisions-report.md` → `20260927-M48-08-…`
- `-Apply -PublicVersion 0.3.0` → 確認に Y → 同期完了
- `git diff --cached --check`＝**227 件**（`trailing whitespace` 220 ・`new blank line at EOF` 7。`docs/process/20260929-screen-eval-research.md` 203 ・`20261016-improvement-lane-review-1-bundle-completion-report.md` 15 ・マイグレ `000014` ・`000015` の up/down 4 ほか）。`core.autocrlf=false`。**開発リポで `git diff --check <2026-09-29 時点の commit> 6830387b` を取ると、ファイル ・行番号 ・種類まで 227 件が完全一致** ⇒ 同期由来の差は無い。マイグレは `M43-07` で固定のため直さない。**開発者の判断で commit**
- commit `Release 0.3.0`：`678 files changed, 120831 insertions(+), 3893 deletions(-)`（683 − 移動 5 件の rename 検出）→ push `ffdb69e..5840f6e main -> main`

## 4. 設計卓への申し送り（原稿）

1. **runbook §4 に足す行の案**：「`.ps1` が `is not digitally signed` で止まる」⇒ VS Code の「ダウンロード」等で持ってきたファイルに Mark of the Web が付き、`RemoteSigned` が拒否する。**`Get-FileHash` で devContainer 側の `sha256sum` と一致を確かめてから `Unblock-File` する**（実行ポリシーは変えない）。2026-10-19 実測
2. **runbook §3 に足す行の案**：「`git diff --cached --check` が大量に出たら、開発リポで同じ範囲の `git diff --check` を取って突き合わせる。一致すれば同期由来ではないので止めない」。あわせて、Markdown の行末空白（`docs/process/20260929-screen-eval-research.md` に 203 件）を開発リポ側で直すかは設計卓の判断
3. **runbook §2.D / §3 に足す行の案**：新しい公開側クローンでは `gpg.ssh.allowedSignersFile` が未設定のことがある（今回は global に `gpg.format=ssh` ・`user.signingkey` だけ在った）。⇒ 検証は `git -c gpg.ssh.allowedSignersFile=.github/allowed_signers verify-tag <タグ>`
4. **runbook §3 の同期の段**：`.ps1` は ZIP と同じフォルダの `scripts\` に置いて相対パスで打つ形を明記するとよい（本番の配置を開発者に聞かれた）。`combomgr` の外へコピーすると「同期先が開発リポの配下か」の確認が効かなくなる点も
5. **投入プロンプトの「やること 7」**：`(cd web && pnpm test)` は非 TTY では `CI=true` を付けて 1 回だけ走らせる、と書くと迷わない
6. **公開リポの `PR checks` が Queued のまま走らなかった**（2026-10-19 夜。push から 12 分以上 Queued ・開発者の確認で githubstatus に赤は無し。runner は `ubuntu-24.04` 固定 ・`if:` の条件 ・`concurrency` に原因は見当たらない ⇒ GitHub 側の割り当ての遅れと推測）。結果は再開後に追記する
7. **GitHub の設定の突き合わせ（開発者の問い 2026-10-19）**：`combomgr` で変えたのは (a) `main` の必須 check へ `go test (debug tag)` を追加（`20261016-improvement-lane-review-1-bundle-completion-report.md` §3-2）と (b) Actions の使用量削減（`20261018-improvement-lane-actions-minutes-completion-report.md`。中身はワークフローの変更で、同期で `tacpendium` へ渡り済み。Billing ・Codespaces はアカウント単位）。**(a) は `tacpendium` に当てない**（同報告 §4-8(d) の推しと同じ＝PR が無く、必須 check は同期の push を止めうる）。ほかに当てる設定は記録から見つからなかった
8. followup `feedback-form-links` は 4 で消化（★畳むのは設計卓）。`public-repo-release-checks` は 10 の結果待ち。`release-notes-1017-drafts` は 3 で消化
9. **ノートンの検知（2026-10-20 ・rc の Windows 版）**：落とした exe をノートンが検査し、安全の判定が出るまで起動できなかった（時間を置くと起動できた）。利用者も同じ待ちに遭いうる。`dist-readme.txt` ・説明書の「起動できないとき」に、サードパーティのウイルス対策の判定待ちを足すかは設計卓の判断（ファイアウォールの手順でサードパーティのウイルス対策を考慮しているのと同じ系統の配慮）

## 5. 再開の手順（次のセッションへ）

**前提**：`combomgr` は確定 SHA `6830387b` から変えない。公開側 `main` は `5840f6e`（`Release 0.3.0`）で push 済み。Windows 側の作業フォルダは §3 のとおり残っている。

1. **公開リポの Actions を見る**（`https://github.com/plexiblinp/tacpendium/actions`）。`Release 0.3.0` の push の run が
   - **緑になっていれば** → 2 へ。`PR checks` の 4 job（`go vet + go build` ・`go test` ・`go test (debug tag)` ・`web test (Vitest)`）と `go test` の summary の「(cached) パッケージ」0、`CodeQL` ・`secret-scan` ・`security-vuln` の結果を本報告 §1 の 10 に追記する
   - **まだ Queued なら** → `githubstatus.com` を見る。動かなければ run を Cancel し、**Actions → PR checks → Run workflow（`main`）** で手動起動する
   - **赤なら** → 公開側を直さない（runbook §5-5）。ログを読み、直すのは `combomgr` 側（★その場合は確定 SHA が変わるので、テストの全数と同期をやり直す）
1b. **（開発者が「明日」と指定）Release の門の手元の練習**＝確定 SHA のツリー（このブランチは `docs/progress` 以外 `6830387b` と同じ）で `bash scripts/check-manual-images.sh` → `bash scripts/check-dist-readme.sh` → `make build-all APP_VERSION=0.3.0-rc.1` → `bash scripts/build-release-archives.sh` → `bash scripts/check-release-extraneous.sh` → `bash scripts/check-release-version.sh 0.3.0-rc.1` → `bash scripts/check-release-archive.sh`。★1 本ずつ別の呼び出しで打つ（`git stash` などの禁止 verb を混ぜない。2026-10-19 に複合コマンドが拒否された）。生成物は `dist/`（git の外）
2. **rc のタグ**（開発者 ・Windows の公開側クローンで）：
   ```powershell
   cd C:\Users\altle\tacpendium-20261020release\tacpendium
   git tag -s v0.3.0-rc.1 -m "v0.3.0-rc.1"
   git -c gpg.ssh.allowedSignersFile=.github/allowed_signers verify-tag v0.3.0-rc.1
   git push origin v0.3.0-rc.1
   ```
   `Good "git" signature for tacpendium-release`（fingerprint `SHA256:DNUzCgb4rQfdgruuOyJHnBQAn1fm6xJEymA3DCn0fEE`）が出なければ push しない
3. **Release の run を見る**：署名の検証 → 門（**`check-release-extraneous.sh` は公開リポで初めて走る**）→ クロスビルド → 版の照合（`0.3.0-rc.1`）→ 配布物 → SBOM → attestation → リリース作成。Pre-release のページで **変更点が先頭に在る ・配布物 7 件**（3 アーカイブ ＋ 3 `.sha256` ＋ `tacpendium.spdx.json`）を見る
4. **rc の配布物を Windows で起動して見る**（runbook §4。VS Code の devContainer のポート転送 47318 を止めてから）＝起動 ・マイグレ `000015` まで ・アルジュンが選べる ・更新のお知らせ（`v0.2.0` から入れたとき。★`v0.2.0` は更新通知を持たないので、`v0.3.0-rc.1` → 本番 `v0.3.0` の間で見るのが現実的）
5. **本番のタグ `v0.3.0`** を同じ commit に打つ（2 と同じ手順で名前だけ変える）→ Release の run → リリースページ（Pre-release 表記なし）→ 配布物 1 本を SHA-256 と `gh attestation verify` で検証（runbook §2.D の D-3）
6. 本報告の冒頭の表（タグ ・URL ・状態）と §1 の 10〜12 を埋め、`docs/progress/progress-log.md` に索引の行を 1 行足して、`claude/release-support-arjun` から PR を出す

---

*以上。*
