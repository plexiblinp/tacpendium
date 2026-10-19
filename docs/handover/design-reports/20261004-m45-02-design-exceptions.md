# 設計伝達レポート（例外レポート） — `M45-02`（テスト基盤 ・CI：`-count=1` ・本番の配信を通る E2E ・型検査 ・debug タグ ・ポート ・flaky）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-04。`/ipf M45-02` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M45-02-test-infra-and-ci.md` v1.2.0 |
| 実装コミット | ブランチ `claude/m45-02-work`、着手基点 `295fbfe`。順に `45dd29d` `-count=1` と検査 ／ `98c4c06` embed 配信の E2E ・`e2e-build` ・ポート ・ブラウザの口 ／ `72330c2` CI の型検査 ・debug タグの job ／ `117e1df` `failOnFlakyTests` ／ `60990c4` 手順書 ／ `1169a12` m31-02 の flaky の根 ／ `b1627aa` ・`b00b604` 完了報告 ／ `a6c69fe` レビュー取り込み ／ 以降、完了報告 ・レビュー報告 ・本レポート ・索引行。detached HEAD で始まったため、`git branch` で作り（切り替えず）、コミットのたびに `git branch -f` と push で進めた（開発者の指示） |
| 関連 | 完了報告 `docs/progress/M45-02-completion-report.md` ／ レビュー `docs/progress/m45-02-review.md` |
| レビュー集計 | **高 5 / 中 4 / 低 6 ＝ 全 15 件。採用 14 / 不採用 1（低-6）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）** |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0（as-built は §1。たたき台は §6）／ マイグレ 0 本 ／ 新規依存 0 件（`web/package.json` は scripts の 1 行だけ）／ `docs/design/` ・`docs/handover/`（本レポートを除く）・`followup-backlog.md` ・`go.mod` ・`.devcontainer/` ・`release.yml` ・`internal/` ・`web/src/` ・`migrations/` は不変 |
| Plan の承認 | 2026-10-04。§9.4-1＝**(b) embed 配信を通る spec を 1 本足す** ／ §9.4-2＝**retries 1 ＋ flaky で赤** ／ §9.4-3＝**shellcheck は提案だけ** ／ §9.4-4＝**tsc 2 本を同じ段へ** ／ §9.4-5＝**(a) フックも `-count=1`** ／ embed 版のブラウザ＝**debug 限定の env 口** |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- 最重要は §1-1（CI の段の変化＝`DES-002` §11.3）と §1-2（E2E の形の変化＝`SUPP-001` の失効 6 か所）。§4-1（PR の CI で確かめてほしいこと）は、このブランチの PR が回った後に見てほしい。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 CI の段（`DES-002` §11.3。区分表の「PR 検査」の内容欄と契約）

`.github/workflows/pr-checks.yml` の as-built（job は並列）:

| job（表示名 ＝ 必須 check の登録名） | 中身 | 本サブで |
|---|---|---|
| `go vet + go build` | `go vet` ・`gofmt` ・`go build` ・`make check-windows` | 不変 |
| `go test` | `go test -count=1 ./...` | 不変（失効コメントだけ直した） |
| **`go test (debug tag)`** | **`go test -count=1 -tags=debug ./...`**（`pipefail` ・summary に所要 ・ok ・FAIL ・(cached)） | **新設**。debug タグ付きの 3 テストファイル（`internal/api/debug/{users,handler}_test.go` ・`cmd/tacpendium/*_debug_test.go`）は CI で 1 度も回っていなかった |
| `web test (Vitest)` | `pnpm test -- --run` → **`pnpm lint`（`tsc --noEmit`。`web/src`）** → **`pnpm typecheck:e2e`（`tsc -p e2e --noEmit`）** | **2 段を足した**。型検査は Vitest の後に置き `if: !cancelled() && install 成功`（片方の赤で他方の結果を失わない）。job 名は登録名なので変えていない |

⇒ **`DES-002` §11.3 の区分表の「PR 検査」の内容に、debug タグの `go test` と型検査 2 本を足してほしい。** 契約 1（`go test` は結果キャッシュを無効にする）は、**`Makefile` の `test-go` ・`test-go-debug` と Stop フック（`make test-go` 経由）にも及び、`scripts/check-go-test-count1.sh` が検査する**ようになった（Makefile のレシピ ・`.github/workflows/*.yml` ・フック ・`AGENTS.md` と `rules-commands-and-env.md` のコード例）。⇒ 契約 1 に検査の名前を足してほしい。

契約 4（E2E の `flaky > 0` は緑ではない）: **`web/playwright.config.ts` に `failOnFlakyTests: true` が入り、終了コードで満たすようになった**（`retries: 1` は残す。flaky と恒常的な失敗を見分けるため）。⇒ nightly の e2e job は flaky が出た夜に赤になる。**「nightly の summary の flaky 行で読む」から「job の赤で知る」へ変わった**ことを契約 4 に書いてほしい。

### §1-2 E2E の形（`DES-002` §12 ・`SUPP-001` の E2E の節）

| 項目 | as-built | 根拠 |
|---|---|---|
| ビルドの段 | `Makefile` の **`e2e-build`**（`cd web && pnpm build` → `go build -tags=debug -o web/e2e/.tmp/bin/tacpendium-e2e` → `go build -tags=debug,embed_web -o …/tacpendium-e2e-embed`）。**呼ぶのはバックエンドの webServer**（`make e2e` の前段ではない）⇒ `pnpm e2e` 直叩きでも必ず再ビルドされる（CHANGE-135 §5-1 を保つ） | `Makefile` の `e2e-build` ・`web/playwright.config.ts` の webServer[1] |
| バックエンド | `go run -tags=debug` ではなく、ビルド済みのバイナリを **`exec setpriv --pdeathsig TERM -- …`** で起動。起動枠は 60 秒 → **300 秒**（ビルドを含むため） | 同上 |
| vite preview | ビルドしない。`./node_modules/.bin/vite preview` を同じく `exec`（`pnpm exec` を挟まない） | webServer[3] |
| **本番と同じ配信のサーバ（新設）** | `-tags=debug,embed_web` のバイナリ。ポート **E2E バックエンド + 2000**（既定 49390）。DB と設定は `web/e2e/.tmp/embed/`（他の spec と状態を共有しない）。`TACPENDIUM_NO_BROWSER=1` ・更新の確認は偽の GitHub | webServer[2] ・`E2E_EMBED_PORT` |
| 本番の配信を通る spec | `web/e2e/m45-02-production-static-serving.spec.ts`（2 件）。index の `Cache-Control: no-cache` ・`#root` ・`/@vite/client` が無い ／ `/assets/*.js` の `immutable` ／ SPA フォールバック ／ 欠けた `/assets` は 404 ／ 同じオリジンの `/api` ／ 画面のオリジンと全要求が embed のオリジン。**破壊確認**: `staticapi.Register` を外すと 2 件とも赤 | 完了報告 §5 B2 |
| 再試行 | `retries: 1` ＋ **`failOnFlakyTests: true`** | §1-1 |
| ポート | 各サーバに親の死の信号（PR_SET_PDEATHSIG）。`make e2e` ・`e2e-only` の最後に `scripts/e2e-ports-free.sh`（4 ポート。IPv4 と `::1`。残れば PID を出して非 0。テストの終了コードは保つ） | §3-2 |

**`SUPP-001` の失効（広げた走査で全数を拾った。製造は直さない）**:

- `:794`「`web/playwright.config.ts` は 1 行も変えていない」（nightly とローカルで同一設定、の趣旨は保たれている）
- `:802`「E2E バックエンドは `go run -tags=debug ./cmd/tacpendium`」→ 上表
- `:805-808` ・`:817`「本番の配信経路が E2E で一度も検査されていない」→ embed 配信を通る spec が 1 本ある（代償は「1 本だけ」に縮んだ）
- `:815`「フロント側 webServer のコマンドは `pnpm build && pnpm exec vite preview`」→ ビルドはバックエンドの webServer の `make e2e-build`
- `:1119`「`retries: 1` のままだと…終了コードが 0」→ `failOnFlakyTests` の下では非 0。`retries: 0` を残す理由は「検出器の赤を flaky ではなく failed として数えさせるため」（`aa-interference-probe-{a,b}.spec.ts:26-31` を同じ形に直した）

⇒ **`DES-002` §12 に「E2E は vite preview が配る 1 本の stack に加え、本番と同じ embed 配信のサーバを 1 本起こし、spec 1 本を向ける」と、上表のビルドの段 ・再試行の扱いを書いてほしい。`SUPP-001` の上の 6 か所を直してほしい。**

### §1-3 debug ビルドだけの口 `TACPENDIUM_NO_BROWSER`（`DES-002` の debug ビルドの差分の列挙）

- `cmd/tacpendium/browser_launch_debug.go`（`//go:build debug`）: `TACPENDIUM_NO_BROWSER=1` のとき `browserLaunchSuppressed()` が true ⇒ 起動時の `launchBrowser` を呼ばない。
- `cmd/tacpendium/browser_launch_release.go`（`//go:build !debug`）: 常に false ＝ **本番の挙動は不変**（`TestBrowserLaunchSuppressed_ReleaseBuildIgnoresEnv` が環境変数を立てても false を固定）。
- `main.go` は `if !restarting && !browserLaunchSuppressed()` の 1 か所だけ。
- ⇒ `web/playwright.config.ts` の注記が数える「E2E が debug ビルドを検査する代償」の差分は **3 つ**になった（debug ルート ・更新の確認先 ・ブラウザの口）。`DES-002` / `SUPP-001` に debug ビルドの差分を列挙している箇所があれば足してほしい。

### §1-4 手順の変化（規約の分冊。製造が直した）

`AGENTS.md` §11 と `docs/process/rules-commands-and-env.md` の `go test` の例に `-count=1`。`rules-commands-and-env.md` に `make e2e` の新しい振る舞い（flaky で赤 ・ポート確認 ・`e2e-build`）・flaky の調べ方・`pnpm typecheck:e2e`。`rules-work-map.md` §1.1 の E2E spec の行に `pnpm typecheck:e2e`、§2.2 に CI の debug タグの job。`rules-machine-checks.md` に `check-go-test-count1.sh` の行。`web/CLAUDE.md` §3（spec は `typecheck:e2e` が見る ・`playwright.config.ts` はまだ見ない）。`DEVELOPMENT.md:79` の PR 検査の内容。**★`AGENTS.md` と `.claude/hooks/stop-test.sh` を変えたので、Codex の派生物の同期（`/sync_codex_config`）が要る**（`.codex/hooks.json` が Stop フックを呼ぶ。下の §4-2 のタイムアウトも同じ）。

## §2 契約・設計に反する独自判断

なし。

（`cmd/tacpendium` への変更は指示書 §2.2「テストのために触る必要が出たら Plan で示す」に従い、Plan で示して承認を得た。`nightly-crossbuild.yml` ・`DEVELOPMENT.md` ・`web/e2e/support/game-update.ts` ・`aa-interference-probe-{a,b}.spec.ts` は指示書 §2.1 の見込みに無いが、§2.2 の変更しないものにも無く、本サブの変更で偽になった記述をレビュー高-1〜4 に従って直したものである）

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 事項 | 開発者の回答 |
|---|---|
| §9.4 の 5 点 ・ブラウザの口 | ヘッダ表の「Plan の承認」 |
| detached HEAD でのコミットの置き場 | 「claude ブランチがあなたの手で作成できなかった場合は、main コミットは禁止です。また変更が宙に浮くことになるので停止してください」→ 作成と push ができることを確かめて報告 →「リモートへのコミット自体は可能ですね？なら実行していいです」 |

### 3-2 推測で進めた点 ・根を実測で決めた点

- **ポートが残る根**: 旧構成で 3 通りの止め方を試した（Ctrl-C 相当のグループ SIGINT ・最上位への SIGTERM ・Playwright 本体への SIGKILL）。**残るのは Playwright 自身が突然死んだときだけ**で、webServer が 3 本とも init の子として残った。新構成で同じ SIGKILL をすると 0 本。`globalTeardown` ・Makefile の trap は Playwright ・make が生きているときにしか動かないため採らず、カーネルが送る PR_SET_PDEATHSIG にした（サーバを Playwright の直の子にするため `go run` ・`pnpm exec` をやめて `exec`）。**途中で 1 度、実験の組み方を誤り（`setsid` の fork で信号が届いていなかった）「pnpm を挟むと残る」と見立てたが、撤回した。**
- **m31-02 の flaky の根**: 開いた直後の popover はアニメ（`zoom-in-95` ・`slide-in-from-top-2`）の途中で、測った入力欄は最終位置より 7.5px 上。その「中央」でドラッグすると最終位置の文字の行の上端ぎりぎりを通り、アニメが終わる瞬間に行より上と判定されると 1 行の `<input>` の native の挙動で選択の終点が先頭へ動く。先頭で押す「右」「下」だけが (0,0) へ collapse する（過去の観測と一致）。**アプリの不具合ではない。** 測る前に `Animation.finished` を待つ（`waitForPopoverSettled`）。直す前 2/200 失敗（診断）・1/120（spec）→ 直した後 0/300 ・0/800。
- `setpriv` は devContainer（bookworm）と CI の ubuntu に在る見込み（util-linux は必須パッケージ）。**この環境でしか実走していない**（§4-1）。
- 名前（検査 ・道具 ・job ・関数 ・環境変数）とポート（+2000）は指示書 §9.2 の範囲。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 PR の CI で確かめてほしいこと（未実走。指示書 §5 ・§7.4）

この環境では GitHub Actions を回せない。PR の CI が回ったら次を見てほしい。

**★開発者の devContainer での確認（2026-10-07・`claude/m45-02-work`）**: `which setpriv` → `/usr/bin/setpriv`（在る）。`make e2e` → `462 passed` ・`1 failed`（`m44-05` の「幅 800」＝本サブの変更ではない。§4-4 の `m44-05-nav-overflow-depends-on-environment`）・flaky 0 ・最後に `E2E ports: free (47389 5272 48389 49389)`（テストが赤でも確認が走り、終了コードはテストの赤を保った）。IPv6 の `::1` も確かめた（`[::1]:5272` に listen させると `★残っている: 5272` ・`EXIT=1`。§4-4 の `e2e-ports-ipv6-unverified` は閉じてよい）。

1. `pr-checks.yml` の **`Type check (web/src)` ・`Type check (E2E specs)`** が緑。
2. **`go test (debug tag)`** が緑で、summary の `(cached) パッケージ` が 0。
3. nightly の e2e job（次の夜）: **(a) `setpriv` が `ubuntu-latest` に在るか**（無くても前置き無しで動くが、突然死のときの網が `e2e-ports-free.sh` だけになる）・**(b) flaky が出た夜は job が赤になる**（名前はログの末尾。summary は件数だけ）・(c) `E2E ports: free` が出る ・(d) 温めの段が `-tags=debug`。
4. **`DEVELOPMENT.md:184` の必須 check に `go test (debug tag)` を加えるか**（開発者の判断。branch protection はリポジトリの設定）。

### §4-2 Stop フックのタイムアウトと `-count=1`（§9.4-5 (a) の前提。レビュー中-3。開発者の判断）

`.claude/settings.json:58` ・`.codex/hooks.json:53` の Stop フックのタイムアウトは **300 秒**。`-count=1` の Go 全数はこの環境（4 CPU）で 35 秒だが、`DEVELOPMENT.md` は 4 コアで 142 秒 ・2 コア相当で 245.6 秒と記録している。Go と web の両方に変更がある手番では `make test-web`（この環境で約 100 秒）も直列に走る。**遅い開発機では 300 秒を超え、フックが打ち切られて警告が出ない恐れがある。** 値は変えていない（設定ファイルの変更であり、(a) を選んだ判断の前提に関わる）。⇒ タイムアウトを延ばすか、フックの web を絞るかを開発者に確かめてほしい。

**★【2026-10-07 解消】開発者の devContainer の実測**: `make test-go`（`-count=1`）＝**28 秒**、`make test-web`＝**27 秒**（合計約 55 秒）。300 秒に対して十分な余裕があるため、**タイムアウトは変えない**（開発者の確認）。

### §4-2a `-count=1` で表に出た既存のテストの不具合を直した（開発者の承認 2026-10-07）

`internal/aliasnorm/import_boundary_test.go` の `TestImportBoundary_NotReferencedFromDisplayPaths` は、リポジトリ全体の `.go` を走査するが、除外が `node_modules` ・`.git` ・`web` だけで、**`.gitignore` 済みの作業置き場 `tmp/` に入っていた**。開発者の devContainer には `scripts/make-public-snapshot.sh` が作るソースの丸ごとの写し（`tmp/public-snapshot/` ・`tmp/public-snapshot-final/`）が在り、写しの中の import を違反と数えて赤になった（CI ・クラウドには写しが無いので出ない）。**M45-02 が作った不具合ではないが、`-count=1` で毎回走るようになったため、Stop フックが Go の変更のたびにこの失敗を出し続けるところだった。** ⇒ 走査から `tmp` を除く 1 行を足した（テストのファイルだけ。アプリは不変）。確かめ: 直す前に `tmp/` へ写しを置くと赤 ／ 直した後は写しがあっても緑（走査 548 ・import 4＝本来の数）／ 本物の違反（`internal/service/combo` に import を置く）は直した後も赤。段 (ii) の Go は debug ・通常とも EXIT=0 ・FAIL 0 ・(cached) 0。

### §4-3 提案（本サブでは入れていない）

| # | 提案 | 理由 ・根拠 |
|---|---|---|
| 1 | **shellcheck を devContainer に入れる**（§9.4-3＝提案だけ。`AGENTS.md` §6 の道具の追加） | `.devcontainer/Dockerfile` に `apt-get install -y shellcheck`（Debian bookworm の公式パッケージ）。`scripts/*.sh` は 42 本（RESEARCH 時点）。入れる前に、既存の検出数を `shellcheck scripts/*.sh .claude/hooks/*.sh \| grep -c '^In '` で数え、ベースライン固定型にするかを決める（いきなり 0 を求めると大量の修正が要る見込み）。CI へ載せるかは別の判断 |
| 2 | **eslint を導入する**（依存の追加＝`AGENTS.md` §6） | §9.4-4 で CI に型検査は入ったが、lint（未使用 import ・hooks の規則等）は無い。`web/CLAUDE.md` §3 の「拾う経路が無い」の残り |
| 3 | **テンプレートを直す**（指示書 §4.5 で製造は直さない） | `docs/instructions/templates/M{N}-{NN}-{slug}.template.md:17 ・:457`「E2E は vite preview 上で回り本番の配信経路を通らない」→「embed 配信を通る spec は 1 本だけ」／ `:472` `retries: 0` の理由（§1-2 の `:1119` と同じ型）／ `:202` ・`:426` と `M{N}-{NN}-data.template.md:243` の `go test ./...` → `-count=1`（`:426` は `make test-go-debug` の中身の説明） |
| 4 | **製造 CLI の例を直す**（`.claude/commands/`。Codex の Skill の同期を伴う） | `implement_plan.md:225` ・`implement_plan_full.md:373` ・`incorporate_plan.md:168` の `go test ./... > /tmp/gotest.txt` を `-count=1` に。直したら `check-go-test-count1.sh` の [D] の対象へ足す（同スクリプトの冒頭の「限界」に書いた） |
| 5 | `.claude/commands/add_e2e_spec.md` に `pnpm typecheck:e2e` を足す（レビュー低-6。不採用にした） | 新しい spec を足す担当がこのコマンドを使う。CI が捕まえるので実害は小さい |

### §4-3a PR checks の運用（開発者の指示で追記。2026-10-11）

**事実**:

- PR #341 の Checks が 0 件だった。**`PR checks`（`pr-checks.yml`）のワークフローが GitHub の Actions の画面で手動で無効にされていた**（開発者が「時間がかかるから要所だけ有効にする」運用をしていた）。2026-10-11 に開発者が有効へ戻した。`Nightly` は止めていない。
- **ワークフローを止めている間、Checks は 0 件のままで、赤にも緑にもならない。⇒ マージを止める仕組みが無く、有効にし忘れた PR がそのまま通る。** 今回がその形だった。
- M45-02 で足した段（型検査 2 本 ・`go test (debug tag)`）は、CI でしか自動で回らない（手元にも同じコマンドはあるが、担当が打たない限り走らない）。⇒ PR checks を止めると、今回の追加はほぼ毎回素通りになる。
- 開発者のアカウントの Actions の使用量（2026-10-11 時点。combomgr だけの値ではない）: **755 分 / 2,000 分**（毎月リセット。残り 21 日）。ストレージ 0.3 GB / 0.5 GB。
- `pr-checks.yml` は `concurrency: cancel-in-progress` を持つ。同じブランチへ立て続けに push しても、古い run は止まり、ほぼ最後の 1 回だけが最後まで走る。

**推奨（製造の判断。決めるのは開発者）**: **PR checks は常に有効にする。** そのうえで分数を次の案で減らす（どれもワークフローの変更で、M45-02 とは別の手番）。

| # | 案 | 効果 | 注意 |
|---|---|---|---|
| 1 | **docs だけの変更では重い job を飛ばす**。最初に軽い job で変更ファイルを調べ（`git diff --name-only` ＝新しい依存は要らない）、`go-test` ・`go-test-debug` ・`web-test` に `if:` を付ける | **いちばん大きい**（`pr-checks.yml` の注記によれば直近 20 コミット中 16 本が `docs:`） | ワークフロー全体の `paths` ・`paths-ignore` は使わない。飛ばされた必須 check が「pending のまま」になり、マージできなくなる（`pr-checks.yml:18-24` の注記）。**`if:` で飛ばした job は「skipped」になり、必須 check でも成功として扱われる**ので、この問題が起きない |
| 2 | draft の PR では回さない（`pull_request` の `types` と `if: !github.event.pull_request.draft`） | 作業中の push が多いときに効く（Claude のセッションはコミットのたびに push する。M45-02 では 15 回ほど） | ready にしたときに 1 回走る |
| 3 | `main` への push での実行をやめる | マージ後の 1 回分 | PR で見た結果と main の結果がずれる余地が出る。採るなら 1 ・2 の後に |

**あわせて確かめてほしいこと**: 分数の内訳（Billing の使用量の内訳、またはリポジトリの Insights → Actions usage）。**`Nightly` は毎日 cross-build と E2E（ローカルで 8〜9 分）を回すので、月の分数で大きな割合を占めている可能性がある**（製造の見込み。計測していない）。減らす対象を決める前に、どのワークフローが何分使っているかを見てほしい。

**followup の候補**: `pr-checks-skip-docs-only`（上の表の 1。改善レーン）。新規登録。根拠は本節。

### §4-4 followup の行（製造は編集していない）

**閉じてよい見込みの既存行**（本サブで直した。§1 ・完了報告 §1）: `stop-test-hook-lacks-count-1` ／ `ci-count1-machine-check` ／ `e2e-does-not-exercise-production-static-serving` ／ `e2e-build-step-lives-only-in-playwright-config` ／ `e2e-specs-not-type-checked` ／ `e2e-retry-absorption-normalized-in-acceptance-criteria` ／ `playwright-test-leaves-ports-occupied` ／ `debug-tag-tests-not-in-ci` ／ **タグ欄のドラッグの flaky の 3 スラッグ**（`m31-02-tag-field-drag-e2e-flaky` ・`m31-02-tag-field-drag-flaky-in-full-run` ・`e2e-m31-02-tag-field-drag-flaky`。`followup-backlog.md` で同じ件を指す。根と数は §3-2）。
**状態の更新**: `shellcheck-not-in-devcontainer` ＝提案済み（§4-3 #1）・開発者の判断待ち。`cloud-e2e-browser-mismatch` ＝触っていない（指示書 §1.3）。

**新規の候補**:

| スラッグ | 何が起きるか | 根拠 | 割付の候補 |
|---|---|---|---|
| `playwright-config-not-type-checked` | `web/playwright.config.ts` はどの `tsconfig` の `include` にも入っておらず、型検査されない（本サブで 92 行変えた） | `web/tsconfig.json` の `include` ＝`src` ・`vite.config.ts` ／ `web/e2e/tsconfig.json` ＝`./**/*.ts`（`e2e/` の中だけ） | 改善レーン（`e2e/tsconfig.json` の `include` に `../playwright.config.ts` を足す案。`typecheck:e2e` がそのまま見る） |
| `pnpm-e2e-interrupted-exits-zero` | `pnpm e2e` をプロセスグループへの SIGINT（Ctrl-C 相当）で止めると、「1 interrupted ・460 did not run」でも **終了コードが 0** になる（旧構成 ・新構成とも）。対話の Ctrl-C では make も止まるため実害は小さいが、ラッパが終了コードだけを見る経路では「途中で止まった全数」を緑と読む | 完了報告 §3.2 の表（`exit=0` と `1 interrupted`）。scratchpad の `int2-*-groupint.txt` | 改善レーン（`pnpm` を挟まず `node_modules/.bin/playwright` を Makefile から呼ぶか、ログの `interrupted` を見て非 0 にする） |
| `e2e-ports-ipv6-unverified` | `e2e-ports-free.sh` の `::1` の経路は、この環境が IPv6 を持たないため陽性対照を回せていない | 完了報告 §5 | 低。IPv6 のある環境（devContainer）で 1 度 `::1` に listen して赤を確かめる。**★ポートは worktree のオフセット込みで選ぶこと**（開発者の devContainer は `config.toml` の `port = 47319` で、E2E は `47389 5272 48389 49389`） |
| `m44-05-nav-overflow-depends-on-environment` | `web/e2e/m44-05-layout-and-titles.spec.ts:243`「幅 800(ナビが横にはみ出す幅)でも現在地のリンクがナビの見える範囲にある」が、**開発者の devContainer では毎回落ちる**（1 回目 ・再試行とも `:255` の前提 `nav.scrollWidth > nav.clientWidth` が false ＝幅 800 でナビがはみ出さない）。クラウドの環境では通る（本サブの最終 463 passed）。**M45-02 の変更ではない**——`claude/m45-03-work` でも同じく落ちた（458 件中 1 件）。本サブは spec も画面も触っていない | 開発者の実行（2026-10-07・`claude/m45-02-work` で `make e2e` → `462 passed` ・`1 failed` ・`E2E ports: free (47389 5272 48389 49389)`）。**★確かめた事実＝devContainer には日本語のフォントが 1 つも無い**（`fc-list :lang=ja family` が空。Chromium 152・Debian）。クラウド（全数が通る）は IPA ゴシック ・WenQuanYi 等が在る（Chromium 141）。**推測**: 日本語が代わりの字形で描かれて文字幅が変わり、幅 800 でナビがはみ出さない | M44 レーン（spec の持ち主）。直し方の案は 2 つで、併用してよい: (a) **devContainer に日本語のフォントを入れる**（`.devcontainer/Dockerfile` に `fonts-noto-cjk` 等。道具の追加＝開発者の判断。E2E が見る画面が実際の利用者の画面に近づく）／ (b) spec を、幅 800 の決め打ちをやめ、ナビがはみ出す幅をその場で測ってから使う形にする（フォントに依らない）。**★M45-02 から `make e2e` は 1 件でも赤なので、devContainer の全数を緑にするにはこの手当てが要る** |

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 295fbfe -- docs/design docs/handover/followup-backlog.md go.mod go.sum .devcontainer .github/workflows/release.yml internal web/src migrations` ＝空
- `web/package.json` の差分は scripts の `typecheck:e2e` 1 行だけ
- 本番（非 debug）ビルドのブラウザ起動: `TestBrowserLaunchSuppressed_ReleaseBuildIgnoresEnv`
- 段 (ii)（取り込み後の最終）: 完了報告 §6（Go debug ・非 debug ・Vitest ・E2E 全数 ・常設の検査 18 本）

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

番号は起票時に registry で採番する。マイグレは消費していない。

- [ ] `DES-002` §11.3: 区分表の「PR 検査」の内容（§1-1）・契約 1 に `check-go-test-count1.sh` ・契約 4 を「終了コードで満たす」へ
- [ ] `DES-002` §12: E2E の形（§1-2 の表）。本番の配信を通る spec が 1 本ある
- [ ] `SUPP-001`: `:794` ・`:802` ・`:805-808` ・`:815` ・`:817` ・`:1119`（§1-2）
- [ ] debug ビルドの差分の列挙があれば `TACPENDIUM_NO_BROWSER`（§1-3）
- [ ] テンプレート（§4-3 #3）は設計卓 ・改善レーンの手番

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい**（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

1. **否定形確認の走査の範囲は「撤回した前提が書かれていそうな所」ではなく「変えた形の名前が書かれている所」で決める。** 本サブは最初、手順書 ・テンプレート ・コマンドだけを走査し、`.github/` ・`web/e2e/` ・`DEVELOPMENT.md` ・`docs/design/` に残った「`go run`」「`pnpm build && vite preview`」「終了コードが 0」を取りこぼした（レビュー高-1〜4 ・中-1）。**変えた形の逐語（コマンド ・設定値）を走査語にし、範囲はリポジトリ全体から歴史記録を除く形にすると漏れない。**
2. **flaky を「時々落ちる」で済ませず、失敗した回のイベント列をページの中で記録すると根が見える。** 本件は 1/80 程度の稀な失敗で、診断の記録を重くすると（ハンドラで矩形を読む＝強制レイアウト）タイミングが変わって 0/300 になった。**記録は軽く（時刻とイベント名だけ）・条件は spec と同じ（test ごとに新しいコンテキスト）にして初めて捉えられた。**
3. **プロセスの実験で信号を送るときは、送り先のプロセスグループが実在することを確かめる。** `setsid … &` の PID は fork で消えうる。届かなかった信号の結果から因果を語ると、誤った根に辿り着く（本サブで 1 度起きた）。
4. **「ポートの確かめ」に使う道具がその環境に在るかを先に確かめる。** `ss` が無く、`grep` が空になっただけで「空いている」と読んだ（基準値の報告を後で訂正した）。
