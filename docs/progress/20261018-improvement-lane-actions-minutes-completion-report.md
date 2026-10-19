# 改善レーン GitHub Actions の分の削減 — 完了報告

| 項目 | 内容 |
|---|---|
| 種別 | 改善レーンの束（非武装・1 手番。設計卓ではない） |
| 実施日 | 2026-10-18 |
| 投入プロンプト | `docs/handover/session-prompts/20261018-improvement-lane-actions-minutes.md`（`D-1170`） |
| 追跡 | followup `actions-minutes-usage-review`（本報告は同行を編集しない） |
| 起点 | `935d07f`（`origin/main` の Merge pull request #372） |
| ブランチ | `claude/nice-cerf-8zep5r`（下の §0） |
| 出力 | 本報告 ・`docs/progress/progress-log.md` の索引 1 件 ・ワークフロー 4 本 ・`DEVELOPMENT.md` の CI の節 |

---

## 0. 前提の確認

```
$ git branch --show-current
claude/nice-cerf-8zep5r
```

**main でも空でもなかった**（クラウドのセッションが `claude/` のブランチを作ってから始まった）。⇒ プロンプトの「`main` か空なら名前を付ける」に当たらないため、`claude/improvement-lane-actions-minutes` は作らず、**このブランチへコミットし、このブランチへ push した**（セッションの指定ブランチも同じ）。**★開発者へ**: 名前を `claude/improvement-lane-actions-minutes` に揃えたいなら、開発者の手番で付け替えてほしい。

```
$ bash scripts/check-artifact-integrity.sh
  検査 29 件 / ALLOW 除外 1 件
結果: 違反なし
```

---

## 1. 直す前の事実（`.github/workflows/` 全 5 本・起点 `935d07f`）

### 1.1 ワークフローと job

| ワークフロー（ファイル） | `on:` | `concurrency`（直す前） | job ID ＝ 表示名 | `runs-on` | `if:` | `needs` | `upload-artifact` | キャッシュ |
|---|---|---|---|---|---|---|---|---|
| PR checks（`pr-checks.yml`） | `pull_request` ／ `push: [main]` ／ `workflow_dispatch` | group `${{ github.workflow }}-${{ github.ref }}` ・**`cancel-in-progress: true`（全イベント）** | `changes` ＝ `changed files` | ubuntu-24.04 | — | — | — | — |
| 〃 | 〃 | 〃 | `go-vet-build` ＝ **`go vet + go build`**（必須） | ubuntu-24.04 | — | — | — | Go（`actions/cache/restore`・key `go.sum`） |
| 〃 | 〃 | 〃 | `go-test` ＝ **`go test`**（必須） | ubuntu-24.04 | `!cancelled() && needs.changes.outputs.docs_only != 'true'` | `changes` | — | Go（`actions/cache`＝**保存はこの job だけ**） |
| 〃 | 〃 | 〃 | `go-test-debug` ＝ **`go test (debug tag)`**（必須） | ubuntu-24.04 | 同上 | `changes` | — | Go（restore） |
| 〃 | 〃 | 〃 | `web-test` ＝ **`web test (Vitest)`**（必須） | ubuntu-24.04 | 同上 | `changes` | — | pnpm（`setup-node` の `cache: pnpm`） |
| Nightly（`nightly-crossbuild.yml`） | `schedule`（`0 18 * * *`＝毎晩）／ `workflow_dispatch` | group `${{ github.workflow }}` ・`cancel-in-progress: false` | `crossbuild` ＝ `cross-build (windows / macos / linux)` | ubuntu-latest（カナリア） | — | — | `tacpendium-crossbuild`（`dist/`・**14 日**） | Go（`setup-go` 内蔵の既定）・pnpm |
| 〃 | 〃 | 〃 | `e2e` ＝ `E2E (Playwright)` | ubuntu-latest | — | — | `playwright-failure`（失敗時だけ・**14 日**） | Go（`actions/cache`）・pnpm |
| Release（`release.yml`） | `push: tags: v*` ／ `workflow_dispatch` | group `…-${{ github.ref }}` ・`false` | `vuln-gate` ＝ `vuln gate (before release)` | （`security-vuln.yml` を呼ぶ） | `github.event.repository.private == false` | — | — | — |
| 〃 | 〃 | 〃 | `release` ＝ `release (build / attest / publish)` | ubuntu-24.04 | 同上 | `vuln-gate` | **無し**（資産は Releases へ直接） | pnpm |
| Security - secrets（`secret-scan.yml`） | `pull_request` ／ `workflow_dispatch` | group `…-${{ github.ref }}` ・`true` | `betterleaks` ＝ `secret scan (betterleaks)` | ubuntu-24.04 | — | — | — | — |
| Security - dependency vulnerabilities（`security-vuln.yml`） | `pull_request`（`paths`＝依存 4 ・検査 3）／ `workflow_dispatch` ／ `schedule`（週 1）／ `workflow_call` | **無し**（`workflow_call` での衝突を避けるため・ファイルの注記） | `vuln-scan` ＝ `vuln scan (govulncheck + pnpm audit)` | ubuntu-24.04 | `schedule` は公開リポのときだけ | — | — | — |

### 1.2 Nightly が何を回しているか

| job | 中身 | 所要の実測 |
|---|---|---|
| `cross-build` | `make build-all`（フロントを 3 回ビルド ＋ 3 OS の `go build`）→ 3 点の実在と `file(1)` → artifact | ローカル 127 秒（ファイルの注記） |
| `E2E (Playwright)` | `pnpm install` → `playwright install --with-deps chromium` → `go build -tags=debug` で温める → `make e2e`（workers 1 ・flaky 1 件で赤） | ランナー 322 秒（2026-09-06・247 件の時点。今は 470 件規模で 8〜9 分＝ローカル） |

**★毎晩、`main` が動いていなくても両方を全部回していた**（判定の段が無い）。

### 1.3 読んだ文書

- `DEVELOPMENT.md` の「CI」節：必須 check の 4 つ（`go vet + go build` ／ `go test` ／ `go test (debug tag)` ／ `web test (Vitest)`）は **job の表示名**で登録する ・nightly は必須にしない ・artifact の保存期間の正本は `retention-days`。
- `docs/process/public-release-runbook.md`：CI に触れるのは §2 の B-8（CodeQL は公開側の default setup）・`private staging の CI 実走` ・§2.C/§2.D（Release の実走）・§3 の Ubuntu 26 の注記。**`.github/**` は公開リポ `tacpendium` へ運ばれる**（`ALLOW .github/**`）。⇒ 本束の変更はリポジトリ名に依らない形にした（§2.6）。
- 実測の材料：`D-1127`（PR #348 の run `38198500149`＝`changed files` **7 秒** ・`go vet + go build` **1 分** ・重い 3 job は skipped）。

### 1.4 直す前の時点で既に効いていたもの（★正直に書く）

**`pr-checks.yml` と `secret-scan.yml` は、直す前から PR の古い run を取り消していた。** PR の `github.ref` は `refs/pull/<N>/merge` であり PR ごとに一意だから、group `…-${{ github.ref }}` ＋ `cancel-in-progress: true` で同じことが起きる。⇒ **#1 の「古い run を止める」で新しく減る分は `security-vuln.yml`（依存を変える PR）だけである。** 一方、直す前は **`main` への push の run も途中で取り消されていた**（続けてマージすると先の run が止まる）。#1 の主な変化はこちらを止めないようにしたこと（分は僅かに増える側）。

---

## 2. 結果（#1〜#6）

### 2.1 #1 同じ PR ・同じブランチの古い run を止める — 実施

| ワークフロー | 直した後 |
|---|---|
| PR checks | `group: ${{ github.workflow }}-${{ github.event.pull_request.number \|\| github.ref }}` ／ `cancel-in-progress: ${{ github.event_name == 'pull_request' }}` |
| Security - secrets | 同じ形 |
| Security - dependency vulnerabilities | **job の** `concurrency`：`group: security-vuln-${{ github.event.pull_request.number \|\| github.ref }}`（**固定の接頭辞**＝`github.workflow` を使わない。`workflow_call` で呼び出し元の名前になる問題を避ける）／ `cancel-in-progress` は PR のときだけ true |
| Nightly ・Release | **触っていない**（どちらも `cancel-in-progress: false` のまま） |

- **`main` への push ・手動起動 ・リリースから呼ばれた run は途中で止めない**（`cancel-in-progress` が false に評価される）。
- **★GitHub の仕様で残る挙動**：`cancel-in-progress: false` でも、同じ group に「待ち」の run が既にあるとき、さらに新しい run が来ると**待ちの方**は取り消される（走行中のものは止まらない）。⇒ `main` へ 3 本続けてマージすると、真ん中の run が待ちのまま取り消されうる。**走行中を止めることは無い。** 気になるなら `main` の group を `github.sha` で作る案があるが、プロンプトの group の形を優先した。

**確かめる手順（この PR か次の PR で）**：

1. コードを含む PR を開き、PR checks が走り始めたら、同じブランチへ 1 コミット足して push する（コンフリクト解消のコミットでもよい）。
2. Actions → PR checks の一覧で、**古い方の run が `Cancelled`** になり、注記に `Canceling since a higher priority waiting request for 'PR checks-<PR 番号>' exists` が出ること。新しい方が最後まで走ること。
3. PR の Checks 欄に出ているのが**最新のコミットの 4 つ**であること（必須 check は最新のコミットに付く）。
4. `main` 側：PR をマージした後の `push` の run が、続けて別の PR をマージしても `Cancelled` にならないこと。

### 2.2 #2 小さな job をまとめる — 実施（判定の job を `go vet + go build` の最初の step へ）

| 案 | 請求の分 | 必須 check の表示名 | docs だけで重い job が skipped | 代償 | 採否 |
|---|---|---|---|---|---|
| **(A) 判定を `go vet + go build` の最初の step へ移し、重い 3 job は `needs: go-vet-build`** | **毎 run −1 分**（`changed files` の 7 秒が 1 分に切り上がっていた） | 不変 | **保てる**（`if:` で飛ばす形はそのまま） | 重い 3 job の開始が `go vet + go build` の終わり（実測 1 分）まで遅れる。time-to-green は 10 分の内に収まる見込み | **採った** |
| (B) 判定を重い 3 job それぞれの最初の step へ入れ、docs だけなら残りの step を飛ばす | docs だけの PR で **+2 分**（skipped は 0 分だが、走って抜ける job は各 1 分） | 不変 | **保てない**（skipped ではなく success になる。中身を飛ばした緑） | 「走っていない緑」を作る | 不採用 |
| (C) そのまま残す | ±0 | 不変 | 保てる | — | 不採用（(A) が同じ性質で 1 分安い） |

- **失敗の倒れ方は変えていない**：判定の step は checkout より前に置き、API が取れないときは `docs_only=false`（回す側）。`go vet + go build` が後ろの step で赤になっても、重い 3 job は `!cancelled()` で走る（job の outputs は失敗した job でも書かれた step の分が渡る）。
- 判定の step は `continue-on-error` を持たない（足すのは禁止）。中身は旧 `changes` job と同一で、`gh api` の失敗は `if` で拾っており非 0 で抜ける経路は無い。
- `go vet + go build` に `pull-requests: read` を足した（PR の変更ファイルの一覧に要る。旧 `changes` job と同じ権限）。

**表示名の一覧（直す前 → 後。各ワークフローの `jobs.*.name` を `yaml.safe_load` で全数）**：

```
$ diff names-before.txt names-after.txt
0a1
> nightly-crossbuild.yml gate | new commits since last Nightly
3d3
< pr-checks.yml changes | changed files
```

変わらなかった行（直す前も後も同じ）：

```
pr-checks.yml go-vet-build | go vet + go build
pr-checks.yml go-test | go test
pr-checks.yml go-test-debug | go test (debug tag)
pr-checks.yml web-test | web test (Vitest)
```

⇒ **必須 check の 4 つは不変。** 消えた `changed files` は必須 check ではない（`DEVELOPMENT.md` の 4 つに入っていない）。**★開発者へ：もし Ruleset に `changed files` を必須として足していたら外してほしい**（消えた check は pending のまま残り、マージを止める）。

**確かめる手順**：docs だけの PR（`docs/` か `*.md` だけ）を開き、`go vet + go build` の job summary の先頭に `## changed files` の表（`docs_only` **true**・変更ファイル数が数字）が出ること、`go test` ・`go test (debug tag)` ・`web test (Vitest)` が **skipped** で、PR がマージ可能になること。コードを含む PR では 3 job が `go vet + go build` の後に走ること。

### 2.3 #3 Nightly の空回りを止める — 実施

先頭に軽い job `gate`（表示名 `new commits since last Nightly`。checkout なし・API だけ）を足し、`cross-build` と `E2E` は `needs: gate` ＋ `if: ${{ !cancelled() && needs.gate.outputs.run_heavy != 'false' }}`。

| 場合 | 重い 2 job |
|---|---|
| `schedule` で、**直前の完了した run（自分 ・cancelled ・skipped を除く）が同じコミットで success** | **skipped** |
| 直前が同じコミットでも **failure** | 回す（**赤を緑の skip で覆わない**＝赤は毎晩出続ける） |
| 新しいコミットがある ／ 完了した run が無い | 回す |
| API が取れない | 回す（fail-open。観測を失わない側） |
| `workflow_dispatch`（手動の起動） | **常に回す** |

- skip した run も success で終わるので、翌晩は「同じコミットで success」を引き継ぐ。**鎖の起点は必ず重い 2 job が実際に緑だった run**。gate の job summary に直前の run の ID ・コミット ・結論を出す。
- ワークフローの id は今の run から引く（ファイル名 ・リポジトリ名を直書きしない＝公開側でも同じに動く）。
- **gate の判定の全分岐を手元で確かめた**（`gh` を差し替えた stub で 7 通り。全て exit 0）：

```
1 same+success  → run_heavy=false（前回の Nightly から新しいコミットが無く、前回は success）
2 same+failure  → run_heavy=true （前回が failure ⇒ 回す）
3 new commit    → run_heavy=true
4 none          → run_heavy=true （完了した run が 1 本も無い）
5 一覧の API 失敗 → run_heavy=true （::warning::）
6 run の API 失敗 → run_heavy=true （::warning::）
7 dispatch      → run_heavy=true （手動の起動は常に回す）
```

**頻度の材料（★変えるかは開発者。本束では毎晩のまま）**：

| 案 | 1 か月の重い run の上限 | 検出の遅れ | 備考 |
|---|---|---|---|
| 毎晩＋gate（**今回**） | 30 回 →「コミットがあった夜」だけ | 最大 1 日 | コミットの無い夜は gate の 1 分だけ |
| 隔日＋gate（`0 18 */2 * *`） | 約 15 回 | 最大 2 日 | 月末 ・月初で間隔が崩れる（cron の日付の刻み） |
| 週 2 回＋gate（例 `0 18 * * 2,5`） | 約 9 回 | 最大 3〜4 日 | E2E の回帰が複数 PR に紛れ、原因の PR を割るのが難しくなる |

**★`schedule` が 60 日の非アクティブで無効になる性質は変わらない**（gate は無効化を防がない）。

### 2.4 #4 成果物 ・キャッシュの保存 — 実施

| artifact | 直す前 | 後 | 使われ方 |
|---|---|---|---|
| `tacpendium-crossbuild`（Nightly） | 14 日 | **7 日** | macOS / Linux の実機起動の確認で**最新の 1 本**を落とすだけ。gate で新しい artifact が出ない夜があるため、消えていたら手動起動で作り直す（`DEVELOPMENT.md` に 1 文足した） |
| `playwright-failure`（Nightly・失敗時だけ） | 14 日 | **7 日** | 赤の翌朝に trace を読む。赤が続く間は gate が回すので毎晩新しい trace が出る |
| Release の資産 | — | 対象外 | `upload-artifact` を使っていない（Releases へ直接） |

- **キャッシュは変えていない**：Go のキャッシュは PR checks の `go test` だけが保存する形が既にある（約 228MB）。Nightly の `cross-build` は `setup-go` 内蔵のキャッシュ（既定）で別の項目を作る。**推測：Actions のキャッシュは Actions storage（artifact 等）とは別勘定で、リポジトリあたり 10GB までは課金されない**と理解している（★実査していない。Usage の画面で「Actions storage」に何が数えられているかを開発者に見てほしい）。
- **★開発者の手番**：Settings → Billing and plans → Usage で Actions storage の今の使用量（GB）と内訳を見る。過去の artifact（14 日で作られた分）は作られた時点の期限で消えるため、短縮の効果は最大 14 日かけて出る。急ぐなら Actions の各 run の Artifacts から手で消せる。

### 2.5 #5 Codespaces（材料だけ。★設定は開発者）

**出ている理由**：

- `M53-02` の開発者の手動確認 (d)（2026-10-17 合格）が Codespaces で行われた（`.devcontainer/mobile-preview/`＝外出先のスマホで画面を見る案 C。`D-1111` ・`D-1112`）。作ってから止める ・消すまでの間、**compute（2-core）は動いている時間**、**storage は止めていても codespace が在る限り**数えられる（`.devcontainer/mobile-preview/README.md` の「止めていてもストレージの無料枠を使う」）。

**手順（開発者）**：

1. **使っていない codespace を消す**：https://github.com/codespaces を開く → 各行の「…」→ **Delete**。止まっているだけ（Stopped）でも storage は数えられる。
2. **アイドルで止まるまでの時間を短くする**：https://github.com/settings/codespaces → **Default idle timeout**（既定 30 分）を短く（例 10 分）。新しく作る codespace から効く。
3. **止めた codespace が自動で消えるまでの期間を短くする**：同じ画面 → **Default retention period**（既定 30 日）を短く（例 1〜3 日）。
4. 作った codespace に prebuild を設定していないこと（prebuild も storage を使う）。リポジトリの Settings → Codespaces で確かめられる。

### 2.6 公開リポ（`tacpendium`）でも壊れないか

- concurrency の式 ・gate の API 呼び出しは**リポジトリ名に依らない**。公開側は Pull requests が無効で、PR checks は `main` への push と手動起動で走る（`cancel-in-progress` は false になり、止めない）。
- 公開側の Nightly も gate が効く（同期の push で `main` が動いた夜だけ重い job が走る）。
- `security-vuln.yml` の job の concurrency は、release.yml から呼ばれたとき group が `security-vuln-refs/tags/v…` になり、Release 自身の group（`Release-refs/tags/v…`）と別になる。`cancel-in-progress` は false（tag の push）。

### 2.7 #6 見込み（job の数 × 1 分単位の切り上げ）

所要の前提：`changed files` 7 秒 → 1 分 ・`go vet + go build` 1 分（`D-1127` の実測）。重い job は推測（`go test` ・`go test (debug tag)` 各 3〜4 分＝`go test` 単体 142〜245 秒にセットアップ ・キャッシュ復元を足した ／ `web test (Vitest)` 3〜4 分＝Vitest 96 秒 ＋ install ＋ tsc 2 本 ／ secret scan 1 分 ／ cross-build 3〜4 分 ／ E2E 9〜11 分）。**中央の値で数える。**

| 場面 | 直す前 | 直した後 | 差 |
|---|---|---|---|
| コードの PR の 1 run（PR checks ＋ secret scan） | changed 1 ＋ vet 1 ＋ test 4 ＋ debug 4 ＋ web 4 ＋ secret 1 ＝ **15 分** | vet 1 ＋ 4 ＋ 4 ＋ 4 ＋ 1 ＝ **14 分** | **−1** |
| docs だけの PR の 1 run | changed 1 ＋ vet 1 ＋ secret 1 ＝ **3 分** | vet 1 ＋ secret 1 ＝ **2 分** | **−1（−33%）** |
| PR への追加の push 1 回（前の run が走行中） | 前の run は**既に取り消されていた**（§1.4）。取り消しまでの分（各 job 最低 1 分）＋ 新しい run 15 分 | 同じ ＋ 新しい run は 14 分 | −1（取り消しの効果は直す前から在った） |
| 依存を変える PR への追加の push（security-vuln） | 前の vuln scan（数分）は最後まで走る | **取り消される** | −（走った分の残り） |
| `main` への push 1 回（マージの後） | 15 分（続けてマージすると先の run が途中で取り消されていた） | 14 分（**途中で止めない**） | −1（止めない分、続けたマージでは増えうる） |
| Nightly 1 回（`main` にコミットがあった夜） | cross 4 ＋ E2E 10 ＝ **14 分** | gate 1 ＋ 14 ＝ **15 分** | **+1** |
| Nightly 1 回（コミットが無く前回が緑の夜） | **14 分** | gate 1 ＝ **1 分** | **−13** |

**1 か月の目安**（例：月 30 晩のうちコミットのある夜が 15 晩 ・PR 40 run〔コード 15 ・docs 25〕・main への push 20 回）：直す前 ≒ Nightly 420 ＋ PR 15×15＋25×3＝300 ＋ main 300 ＝ **1,020 分** → 後 ≒ Nightly 15×15＋15×1＝240 ＋ PR 15×14＋25×2＝260 ＋ main 280 ＝ **780 分**（**約 −24%**。最大の効き目は Nightly）。**★数字は前提の置き方で大きく動く。** 開発者の Usage の実数で置き換えてほしい。

**★本束で扱わなかった材料**（大きい順の見立て）：(1) **PR をマージした後の `main` への push の run**は、直前の PR の run とほぼ同じ内容を回し直している（1 回 14 分）。`D-1127` で「据え置き」とされた項目。(2) draft の PR では回さない（同じく据え置き）。いずれも検査の契機を減らす判断であり、開発者 ・設計卓の判断に回す。

---

## 3. この PR 自身の run での確認

**未確認。** 理由は 2 つ：(1) 本セッションは PR を作っていない（作成の指示が無い）。push だけでは `pull_request` の run は起きない。(2) **Actions の無料枠は 2026-10-17 に使い切られており**（プロンプトの補足）、PR を開いても run が走らない見込み。

**【2026-10-18 追記】** 開発者が Ruleset を開いて確かめた＝必須 check は 4 つだけで、`changed files` は入っていない（§2.2 のお願いは不要になった）。Usage（本束の前の分を含む）＝Actions Linux 1,039 分 ・請求 $0.58（無料枠を超えた約 97 分）。⇒ 超えた分も請求されて走っているので、PR の run は走る見込み。開発者が PR を作った。**本追記のコミットが §2.1 の手順 1 の「追加の push」である**（走行中の古い run が Cancelled になるかを見る）。結果は開発者の確認の後に書き足す。
- 1 回目（`d5e4fc8`）＝**`be2f486` の run は取り消されなかった**（開発者の観測）。開発者の見立ては「push が早すぎた」（★原因は確かめていない。run の状態 ・時刻は見ていない）。⇒ `d5e4fc8` の run が走っている間に 2 回目の追加の push をした（本行のコミット）。
- **【確認済み】追加の push で古い run が Cancelled になった**（開発者の観測）。1 回目に「取り消されなかった」としたのは開発者の見間違いだった（開発者の申告）。⇒ §2.1 の手順 1〜2 は済んだ。

⇒ 開発者が PR を開き、枠が戻ったら §2.1 の手順 1〜3（追加の push で古い run が取り消される）を行う。**この PR はワークフローを変えるため docs だけではない**（`DOCS_ONLY_EXCLUDE` の `^\.github/`）。docs だけで skipped になることは、次の docs だけの PR（設計卓の PR で足りる）で §2.2 の手順を見る。Nightly の gate は、マージ後の最初の 2 晩で「1 晩目＝コミットがあるので回る」「2 晩目＝コミットが無ければ skipped」を job summary で見る。

---

## 3A. 開発者の決定を受けた追加（2026-10-18・同じ PR）

開発者の決定＝(1) **Nightly は非公開の開発リポで週 1 回、日曜**（赤が出たとき休日の方が対応しやすい）。(2) **`main` への push の run は §2.7 の案 (3)**（非公開リポでは止める）。理由（開発者）＝各マイルストーンでテストを回しており、ブランチは `main` から切るだけで入り組んでいない ・CI が無くてもそのうち気づき、直す費用は小さい ・品質を確実に担保したいのは公開リポ `tacpendium` だけ。**公開リポの Actions は無料**なので、守りは公開側へ寄せた。

| 変更 | 中身 |
|---|---|
| Nightly の cron を 2 本に | `0 18 * * 6`（土曜 UTC 18:00 ＝ **JST 日曜 03:00**。両方のリポ）／ `0 18 * * 0-5`（残りの 6 晩。**公開リポでだけ**）。★cron は UTC なので、JST の日曜の朝に結果が出るよう土曜の UTC にした |
| gate の `if:` | `github.event_name != 'schedule' \|\| github.event.schedule == '0 18 * * 6' \|\| github.repository == 'plexiblinp/tacpendium'`。非公開リポの平日は gate ごと skipped ＝ 全 job skipped ＝ **0 分** |
| 重い 2 job の `if:` | `needs.gate.result != 'skipped'` を足した（gate ごと skipped のとき出力が空になり、`!= 'false'` だけだと走ってしまうため） |
| gate の「直前の run」 | **gate が実際に走った run だけを数える**ようにした。★直さないと、平日の gate ごと skipped の run（新しいコミットで success と出る）を引き継ぎ、**日曜に新しいコミットの E2E を一度も回さずに飛ばす**穴があった。run ごとに job の一覧を引き、gate の結論が skipped の run は飛ばす。gate の job が無い run（gate を足す前）は数える。job の一覧が引けなければ回す側へ倒す |
| PR checks の 4 job の `if:` | `main` への push のときは公開リポでだけ走る。**重い 3 job にも同じ条件を置いた**（`!cancelled()` があるため、`go vet + go build` を飛ばすだけでは止まらない）。push のトリガは消していない（公開リポが使う） |

**gate の判定の全分岐を手元で確かめた**（`gh` を差し替えた stub。9 通り。全て exit 0）：

```
1 前の夜が gate ごと skipped(同じ sha) → その前(古い sha)を見て回す   → run_heavy=true
2 前が gate 実行 ・同 sha ・success                                → run_heavy=false
3 gate の job が無い古い run(同 sha success)                         → run_heavy=false
4 同 sha failure                                                     → run_heavy=true
5 全部 gate skipped                                                  → run_heavy=true
6 jobs API 失敗                                                      → run_heavy=true(::warning::)
7 runs API 失敗                                                      → run_heavy=true(::warning::)
8 run 0 本                                                           → run_heavy=true
9 dispatch                                                           → run_heavy=true
```

**見込みの差し替え**（§2.7 の 1 か月の例を置き換える）：非公開リポの Nightly ＝ 週 1 × 最大 15 分 ≒ **最大 60〜65 分／月**（平日は 0 分）／ `main` への push ＝ **0 分**。§2.7 の例（PR 40 run）だと直す前 ≒ 1,020 分 → **約 320 分／月**。

**★残る性質（開発者が受け入れたもの）**：(1) PR の run とマージの間に `main` が進んでいた場合の組み合わせの不具合は、非公開リポでは**最大 1 週間**（次の日曜の Nightly）か次の PR の run まで気づかない。(2) Ubuntu 26 への移行の見張り（`D-945` のカナリア）は非公開リポでは週 1 になる。公開リポでは毎晩（同期した夜だけ重い job）。(3) 公開リポの名前を変えたら、gate と PR checks の 4 か所の名前も直す（ずれると公開側が週 1 になり、push の run が止まる＝守りが弱まる側に倒れる）。

**確かめる手順（マージの後）**：
- 非公開リポ：マージ後の `main` への push の run で、PR checks の 4 job が **skipped**（請求 0 分）。平日の Nightly の run は**全 job skipped**。日曜 03:00 JST の run で gate が走り、`run_heavy=true`（新しいコミットがある）で重い 2 job が走る。
- 公開リポ（同期の後）：push の run で 4 job が走る。毎晩の Nightly で gate が走り、同期の無かった夜は重い 2 job が skipped。

---

## 4. 検査

- ワークフローの読み込み：`python3 -c 'import yaml,sys;yaml.safe_load(open(sys.argv[1]))' <file>` を 5 本すべて OK。
- `actionlint` v1.7.7（`go run` で一時取得。`go.mod` は不変）：5 本すべて指摘 0（EXIT=0）。
- `bash scripts/check-artifact-integrity.sh` を最初に → EXIT=0。続けて `scripts/check-*.sh` の残り 24 本（報告と索引を足した後に回した）→ **21 本が EXIT=0**。**残り 3 本**（`check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-release-version.sh`）は **`dist/release/` を前提にしたリリース系**で（`docs/process/rules-machine-checks.md` の表＝「`make release-archives` の後に回す」「段 (ii) の全数には含めない」）、引数なしでは exit 2 ／ 使い方の表示で終わる。⇒ 3 本とも **`--self-test` で EXIT=0**。本束は配布物に触れていない。
- ★訂正：作業の途中で 1 回目に回した全数のループは、`echo "$(basename $f) EXIT=$?"` の形で **`$?` が `basename` の終了コードを拾っており、終了コードを読めていなかった**（全部 0 と出た）。上の数は 2 回目（各本の終了コードを直接見た）のものである。

---

## 5. 差分

```
$ git diff --stat 935d07f
 .github/workflows/nightly-crossbuild.yml           | 101 ++++++++-
 .github/workflows/pr-checks.yml                    |  92 ++++----
 .github/workflows/secret-scan.yml                  |   6 +-
 .github/workflows/security-vuln.yml                |   8 +-
 DEVELOPMENT.md                                     |  12 +-
 ...ement-lane-actions-minutes-completion-report.md | 244 +++++++++++++++++++++
 docs/progress/progress-log.md                      |   6 +
 7 files changed, 418 insertions(+), 51 deletions(-)
```

（★本報告自身の行数は、貼った後の書き足しの分だけ上の数より多い）

---

## 6. 設計卓への申し送り（原稿。`followup-backlog.md` は編集していない）

- **§J 行の原稿はなし**（停止規律に当たる未解消は無い）。
- 候補 1：`actions-minutes-usage-review` に「本束（2026-10-18）で concurrency ・判定の job の畳み込み ・Nightly の gate ・retention 7 日。この PR の run での確認は枠の回復待ち（§3）」を 1 行。
- 候補 2：Nightly の頻度（§2.3 の表）と、`main` への push の run をやめるか（§2.7 の材料 (1)）は開発者の判断待ち。
- 候補 3：`DEVELOPMENT.md` の「全 job を毎 PR 回すことについて（`paths` フィルタを入れない判断）」の節は、束 3（2026-10-11）の docs だけの skip が入った今は失効している（本束の範囲外のため直していない）。
