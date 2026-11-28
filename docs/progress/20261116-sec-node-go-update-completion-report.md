# 完了報告: セキュリティの版の更新——Node.js 22.23.5 ・Go 1.26.11（devContainer ・CI ・`go.mod`）

| 項目 | 内容 |
|------|------|
| 文書種別 | 完了報告 |
| 日付 | 2026-11-16 |
| 依頼 | 投入プロンプト `docs/handover/session-prompts/20261116-sec-node-22-23-5-go-1-26-11.md`（`D-1357`。followup `sec-node-22-23-5` ・`sec-go-1-26-11`） |
| ブランチ | `claude/zealous-wozniak-eiiw70`（§0） |
| 確かめた環境 | クラウドのセッション（Claude Code on the web のコンテナ）。素の go は `go1.24.7` ＋ `GOTOOLCHAIN=auto` ⇒ `toolchain` 行の `go1.26.11` を proxy.golang.org から取得して使った。Node は `v22.23.4`（§5） |
| レビュー | `docs/progress/20261116-sec-node-go-update-review.md`（§8） |

---

## §0 前提と、投入プロンプトからの逸脱

- **ブランチ**: セッションは最初から `claude/zealous-wozniak-eiiw70` に居た（`git status -sb` ⇒ `## claude/zealous-wozniak-eiiw70`。`main` でも detached でもない）。⇒ プロンプトの手順 1 の `git switch -c claude/sec-node-go-update` には当たらず、打っていない。**push 先はこのブランチ**（名前がプロンプトの例と違う）。
- **束 8a**: main に入っている（HEAD `93952fe`。`pr-checks.yml` の job `lint`＝shellcheck ・actionlint ・zizmor が在る）。
- `bash scripts/check-artifact-integrity.sh` ⇒ `結果: 違反なし`（開始時と変更後）。
- **Plan の承認**: Plan Mode で §1〜§4 の全数表 ・SHA の取り方 ・CVE の表を示し、**開発者が承認した**（2026-11-16、ExitPlanMode で「User has approved your plan」）。計画にない変更は 1 つ（§1.3 の CI キャッシュの鍵）。プロンプトの #1-1 が「CI（`setup-go` の版 ・キャッシュの鍵）」を変える所に挙げており、その範囲で読んだ。
- **外へ出られない先**: この環境では `dl.google.com` ・`go.dev` ・`groups.google.com` が拒否された（プロキシの 403 ／ DNS）。⇒ Go の公式の配布の一覧の SHA-256 と、Go の公告の本文は**取れていない**（§2.2 ・§3）。`nodejs.org` は届いた。

## §1 変える所の全数

走査の語＝`1.26.10` ・`go1.26.10` ・`22.23.4`（`grep -rln --exclude-dir=node_modules --exclude-dir=.git`）。加えて `go-version` ・`node-version` ・`GO_VERSION` ・`NODE_VERSION` ・`features/go` ・`features/node` ・`engines` ・`.nvmrc`。

### §1.1 Go 1.26.10 → 1.26.11

| # | ファイル | 変更 |
|---|---|---|
| G1 | `go.mod:5` | `toolchain go1.26.10` → `go1.26.11`（**`go 1.26.4` は不変**） |
| G2 | `.devcontainer/Dockerfile:18` | `ARG GO_VERSION=1.26.11` |
| G3 | `.devcontainer/devcontainer.json:11` | build arg `"GO_VERSION": "1.26.11"` |
| G4 | `.devcontainer/mobile-preview/devcontainer.json:19` | go feature `1.26.11` |
| G5 | `AGENTS.md:45`（§2） | `1.26.11`、経緯に「2026-11-16 に 1.26.11 ＝net/http の CVE-2026-97054 ほか・`D-1357`」を足した |
| G6 | `DEVELOPMENT.md:9` | `1.26.11` |
| G7 | `docs/process/dependency-pin-ops.md:56`（台帳 #2） | **`go1.26.9` のままだった**（2026-10-22 の 1.26.10 のときの写しの更新漏れ）。`go1.26.11` へ直し、漏れを注記。文書の版 1.5.0 → 1.5.1 |
| — | CI の `setup-go` | 4 workflow ・6 か所すべて `go-version-file: go.mod` ⇒ 直書きなし（G1 が正本） |

### §1.2 Node 22.23.4 → 22.23.5

| # | ファイル | 変更 |
|---|---|---|
| N1 | `.devcontainer/Dockerfile:19-22` | `NODE_VERSION=22.23.5` ・`NODE_SHA256=cdeb8670…40f8`（§2.1）・コメントの経緯 |
| N2 | `.devcontainer/mobile-preview/devcontainer.json:20` | node feature `22.23.5` |
| N3 | `setup-node` の `node-version` 5 か所 | `pr-checks.yml:457` ・`nightly-crossbuild.yml:198,345` ・`release.yml:265` ・`security-vuln.yml:95`。`pr-checks.yml:453` に経緯の 1 行 |
| N4 | `DEVELOPMENT.md:10` | `22.23.5`、推奨の下限も `22.23.5 以上`（2026-11-11 のセキュリティリリース） |
| — | `.nvmrc` ・`web/package.json` の `engines` | どちらも無い |

### §1.3 CI の Go のキャッシュの鍵（計画の外の 1 件）

`pr-checks.yml:174,306,398` ・`nightly-crossbuild.yml:337` の鍵を `hashFiles('go.sum')` → `hashFiles('go.mod', 'go.sum')` にした。

- **理由**: `toolchain` 行だけを上げると `go.sum` は動かない ⇒ 鍵が既存のキャッシュと完全一致し、`actions/cache` は保存を飛ばす。⇒ 復元されるのは 1.26.10 のビルド結果（`~/.cache/go-build` の項目は Go の版ごとに別の鍵で、1.26.11 では全部が外れる）のままになり、鍵が変わるまで毎回冷えたキャッシュで回る。正しさは損なわない（遅くなるだけ）。
- `restore-keys: ${{ runner.os }}-go-` は前方一致のまま ⇒ 初回は旧いキャッシュの `~/go/pkg/mod` を部分的に拾い、go-test job が新しい鍵で保存する。
- `release.yml` はキャッシュを切ってある（束 8a）・`security-vuln.yml` は `actions/cache` を使っていない（`grep -n 'actions/cache'`）。
- **検討した別案**: (a) `setup-go` の出力 `go-version` を鍵に入れる＝版を直接たどるが、鍵の式が 4 か所で step の id に依存し、restore 専用 job と保存 job で同じ値になることを別に確かめる手間が要る。(b) 何もしない＝遅いだけで正しさは損なわない。⇒ `go.mod` を足す形を選んだ（`toolchain` 行の正本が `go.mod` であり、式が 1 語増えるだけ。`go.mod` の他の行の変更でも鍵が変わるが、その頻度は低い）。
- **推測**: 1.26.9 → 1.26.10 のときも同じ状態が起きていたと見る（CI の job summary の hit/miss で確かめられる。未確認）。

### §1.4 直さなかったもの（歴史の記録）

`docs/progress/**` ・`docs/change-notes/**` ・`docs/handover/session-prompts/**` ・`docs/handover/design-reports/**` ・`docs/audits/**` ・`docs/instructions/**` ・`docs/handover/change-number-registry.md` の `1.26.10` ・`22.23.4`。`docs/design/01-tech-stack.md` ・`followup-backlog.md` ・`parallel-board.md` は**プロンプトの指定で変えていない**（§10 の CHANGE の原稿）。`security-vuln.yml:19` の `go1.26.8` は実績の記録。

## §2 SHA-256 の取得

### §2.1 Node（取得 ・照合済み）

```
$ curl -fsS https://nodejs.org/dist/v22.23.5/SHASUMS256.txt | grep 'linux-x64.tar.xz'
cdeb8670a0c81f51b4dc4ac61919f9b1ad917b304bf8221eb939570663d240f8  node-v22.23.5-linux-x64.tar.xz
$ curl -fsSLO https://nodejs.org/dist/v22.23.5/node-v22.23.5-linux-x64.tar.xz && sha256sum node-v22.23.5-linux-x64.tar.xz
cdeb8670a0c81f51b4dc4ac61919f9b1ad917b304bf8221eb939570663d240f8  node-v22.23.5-linux-x64.tar.xz
```

一覧の値と本体の実測が一致。`Dockerfile` は `sha256sum -c` で照合し、`test "$(node --version)" = "v${NODE_VERSION}"` で版も確かめる（既存の段）。

### §2.2 Go（公式の一覧の値は**未取得**）

- `.devcontainer/Dockerfile:143-146` は Go の hash を**固定していない**。ビルドのときに `https://dl.google.com/go/go${GO_VERSION}.linux-amd64.tar.gz.sha256` を取って照合する（先例 `CHANGE-276` と同じ）。⇒ 版の ARG を変えるだけでよい。
- この環境から `dl.google.com` ・`go.dev/dl/?mode=json` は 403 ／ DNS 拒否。⇒ **tarball の SHA-256 は書けない。** devContainer を再ビルドすると公式の `.sha256` で照合される（開発者の手番。§9）。
- 代わりの証拠（同じ版が公開されていること）:

```
$ go mod download -json golang.org/toolchain@v0.0.1-go1.26.11.linux-amd64 | grep -E '"(Version|Sum)"'
	"Version": "v0.0.1-go1.26.11.linux-amd64",
	"Sum": "h1:KyINmJ/FQdKRmDYGuTAAXkumyeR2DyUlSNHZj7XaLFg=",
$ cat $(go env GOMODCACHE)/golang.org/toolchain@v0.0.1-go1.26.11.linux-amd64/VERSION
go1.26.11
time 2026-11-02T20:36:21Z
```

（`h1:` は module zip の hash で、sum.golang.org で検証された値。tarball の SHA-256 とは別物。）

## §3 CVE-2026-97054 の確かめ

**公告の本文**（`https://groups.google.com/g/golang-announce/c/iY8TY0wWgbM`）は取れなかった。⇒ 1.26.10 と 1.26.11 の標準ライブラリを実物で比べた（両方の toolchain モジュールの `src/` を `diff -r`）。

- `net/http` で変わったのは `server.go` ・`transfer.go` の 2 本だけ（他は `net/dial.go`）。
- 中身: `MaxBytesReader` が上限を超えたときに呼ぶ `response.requestTooLarge()` が、`closeAfterReply` ・非 atomic の `requestBodyLimitHit` ・`Header().Set("Connection", "close")` を**読み取りの側から**書いていた ⇒ `atomic.Bool` 1 つだけにし、接続を閉じる判断を応答の書き出し時と再利用の判定へ移した。`body.Close` の読み捨ての上限判定（`maxPostHandlerReadBytes+1`）と、読み残した本文があるときの接続の再利用の判定も直っている。**HTTP/1 のサーバ側だけの変更**（推測: 公告の題の「上限を超える入力」はこの経路を指す）。

| 使う所 | 上限 ・経路 | HTTP/1 のサーバか | 上限を超える入力が外から届くか |
|---|---|---|---|
| `internal/api/auth/bodylimit.go:53` `http.MaxBytesReader` | 8KiB（`MaxBodyBytes`）。`routes.go:33` で `/api/auth/login` ・`logout` ・`status` ・`password` の 4 経路 | **はい**（Echo v5 の `StartConfig` ＝平文の `http.Server`。TLS ・h2c なし） | **はい**。未認証で届く。`server.mode = "lan"` なら LAN の他の端末からも届く |
| `http.MaxBytesHandler` | 使用なし（`internal/` ・`cmd/` を `grep`） | — | — |
| （参考）`internal/api/comboio/handler.go:263,284` | `io.LimitReader`（`MaxBytesReader` ではない） | — | 対象外 |

⇒ **当たる。上げれば直る**（Go の側の修正。コードは変えていない）。

**テストは足していない**（Plan で示し承認済み）: 既存の `cmd/tacpendium/http_contract_test.go:225` `TestHTTPContract_BodyLimit413` が、本物の HTTP/1 サーバへ Content-Length ありと chunked の両方で上限超えを送り、413 と `error.code` を確かめている。⇒ 1.26.11 で `-race` 付きで回した（§5）。

### §3.1 cgo の 11 件

- 配布のレシピ `Makefile:105,109,113`（`build-windows` ・`build-darwin` ・`build-linux`）はすべて `CGO_ENABLED=0`。`import "C"` はリポジトリに 0 件（SQLite は純 Go の modernc.org/sqlite）。
- 作った 3 本の配布物を `go version -m` で読むと、3 本とも `CGO_ENABLED=0`（§6）。⇒ 本体は当たらない。
- 1.26.11 の差分でも cgo 関連は `cmd/cgo` ・`cmd/go/internal/work/security.go` 等のビルドの道具の側だけ。

## §4 Node の勧告（参考）

`https://nodejs.org/en/blog/vulnerability/november-2026-security-releases`: 22.x の最も高い重要度は High（CVE-2026-123864 HTTPS の再入 ・123865 ／ 123866 HTTP/2 ・123872 TLS 1.2 の再ネゴ）。ほか Medium 4 ・Low 3。Node は開発 ・ビルドの道具であり、配布物には入らない（配布は Go の単一バイナリ）。

## §5 テスト（各コマンドの前に版を出した）

| コマンド | 版 | 結果 |
|---|---|---|
| `go test -count=1 ./...` | `go version go1.26.11 linux/amd64`（`go env GOVERSION`＝`go1.26.11`） | 緑（`FAIL` 0） |
| `go test -count=1 -tags=debug ./...` | 同上 | 緑（`FAIL` 0） |
| `go test -count=1 -race -v ./cmd/tacpendium/ -run TestHTTPContract_BodyLimit413` | 同上 | `PASS`（Content-Length あり ・chunked） |
| `go test -count=1 -race ./internal/api/auth/` | 同上 | `ok`（136.4s） |
| `cd web && pnpm install --frozen-lockfile && pnpm test --run` | `node v22.23.4` ・pnpm 10.34.8 | 321 files ・4731 tests passed |
| `make e2e` | go1.26.11 ・node v22.23.4 | **615 passed**（11.3m）。1 回目は私が置いた 10 分の時間切れで止まり（574/615 まで緑 ・失敗 0）、時間を延ばして全数を取り直した |
| `scripts/check-*.sh` 全数（27 本。`check-artifact-integrity.sh` を最初に） | — | 全部 exit 0。`check-release-version.sh` は引数が要る検査で、`--self-test` 合格 ・§6 で実物に当てた |

**★この環境の Node は 22.23.4**（devContainer の外のため。差し替えていない）。22.23.5 での動きは CI（`setup-node` が 22.23.5 を入れる）と devContainer の再ビルドで確かめる（§9）。

## §6 配布のビルドの通し（公開していない）

```
$ make release-archives APP_VERSION=0.0.0-sec   # EXIT=0
dist/release/ tacpendium-{darwin-arm64.tar.gz, linux-amd64.tar.gz, windows-amd64.zip} ＋ .sha256
$ bash scripts/check-release-archive.sh      → 違反なし(検査したアーカイブ: 3 本)
$ bash scripts/check-release-extraneous.sh   → 誤混入なし(検査したアーカイブ: 3 本)
$ bash scripts/check-release-version.sh 0.0.0-sec → OK 配布物が名乗る版 = 0.0.0-sec
$ go version dist/tacpendium-*               → 3 本とも go1.26.11 ・CGO_ENABLED=0
```

`dist/` は `.gitignore` の対象（`git status` に出ない）。

## §7 CI の実物

**PR を作っていない**（作業の指示に無い）ため、PR の検査はまだ走っていない。⇒ **開発者が PR を開いたら**、`go-test` 等の `Setup Go` のログに `go1.26.11`、`setup-node` のログに `22.23.5` が出て緑になることを確かめる。確かめられていないことを残す（followup の原稿 F-1）。

## §8 レビュー

独立したレビュー（fresh subagent）を 1 回通した ⇒ `docs/progress/20261116-sec-node-go-update-review.md`。取り込みは §8.1。

### §8.1 取り込み（高 0 ・中 0 ・低 6）

| # | 指摘 | 扱い |
|---|---|---|
| L-1 | `pr-checks.yml` の前置きのコメントが「go.sum のハッシュ」のまま | **取り込み**（go.mod ・go.sum と書き直した） |
| L-2 | `nightly-crossbuild.yml` の鍵の変更に注記が無い ・nightly と pr-checks の go-test が同じ鍵で保存する | **注記を取り込み**。同じ鍵の共有は本変更の前からの形で、変えていない |
| L-3 | 別案（`setup-go` の `go-version` 出力）を検討した記録が無い | **取り込み**（§1.3 に別案と選定理由） |
| L-4 | Go の tarball を同じサーバの `.sha256` で照合している（差し替えを見抜けない） | **不採用（申し送り）**。本変更の前からの形で、hash を固定するかは開発者の判断。F-2 に足した |
| L-5 | 台帳 #2 の言い回しが文書の慣用と違う | **取り込み**（「以下は前回の記述：」へ） |
| L-6 | 本報告の `pr-checks.yml` の行番号が 2 行ずれ | **取り込み** |

## §9 リリースの手番（開発者）

1. PR をマージ（main）。
2. devContainer を再ビルド ⇒ Dockerfile が Go の公式 `.sha256` ・Node の固定した SHA-256 で照合する。`go version` ＝`go1.26.11`、`node --version` ＝`v22.23.5` を確かめる。
3. タグを打って `release.yml` で配布物を作り直して公開する（版の採番 ・リリースノートは開発者 ・設計卓。材料は followup の `release-notes-*-drafts`）。**拒否 ・修正は組み直したバイナリにだけ効く。** リリースノートに書く材料: 「Go 1.26.11 で組み直した（net/http の HTTP/1 サーバの本文の上限の扱いの修正＝CVE-2026-97054。本アプリは認証 API の本文の上限に使っており、LAN 共有のときは他の端末から届く経路）」。

## §10 設計卓への CHANGE の原稿（`DES-001` の版の行。番号は設計卓が振る）

> **CHANGE-XXX（原稿）: `DES-001` §2 ビルドに使う Go の版を `1.26.11` へ ・Node の固定の版を `22.23.5` へ**
>
> - §2 技術スタック表「バックエンド」行: 「ビルドに使う版＝`1.26.10`」→「`1.26.11`（`go.mod` の `toolchain` 行。**【2026-11-16・`D-1357`】** `1.26.10` から上げた＝net/http の CVE-2026-97054 ほか。以前＝`CHANGE-276` ・`CHANGE-266`）」。
> - 二層の表（137 行）の `toolchain` 行: `1.26.10` → `1.26.11`。
> - 【CHANGE-276】の Node の段落（145 行）と版の写しの表（159-160 行）: `22.23.4` → `22.23.5`（`setup-node` 5 か所 ・devContainer の上書き）。165 行「Node の上書き（22.23.4）は残す」→ `22.23.5`。
> - `go` 行 `1.26.4` は不変。写し＝`.devcontainer` 3 ファイル ・`AGENTS.md` §2 ・`DEVELOPMENT.md` ・`dependency-pin-ops.md` 台帳 #2。
> - 出典＝本完了報告 §1 ・§3。

## §11 設計卓への申し送り（followup の原稿）

| ID（案） | 発生元 | 内容 | 再開の条件 | 記録日 ・状態 |
|---|---|---|---|---|
| F-1 `sec-node-go-ci-run-unverified` | 本作業 §7 | PR の検査が 1.26.11 ・22.23.5 で緑になったかは未確認（PR が無い） | 開発者が PR を開いた後、`Setup Go` ・`setup-node` のログを見る | 2026-11-16 ・未着手 |
| F-2 `go-sha256-unfetched-from-sandbox` | 本作業 §2.2 | Go の tarball の SHA-256 をクラウドのセッションから取れない（dl.google.com ・go.dev が拒否）。devContainer の再ビルドが公式 `.sha256` で照合するので実害はないが、報告に値を書けない | 環境のネットワークの許可に go.dev を足すか、版の上げのたびに開発者の環境で値を取る。**あわせて**（レビュー L-4）Dockerfile が Go の tarball を同じサーバの `.sha256` で照合している形を、Node と同じく ARG に固定した値で照合する形へ変えるかは開発者の判断 | 2026-11-16 ・情報 |
| F-3 `pin-ledger-copy-drift` | 本作業 §1.1 G7 | 台帳 #2 は 1.26.10 のとき直されなかった。版の写しの全数を機械で揃える検査が無い（`no-check-for-version-string-sync` と同根） | `no-check-for-version-string-sync` を進めるときに台帳 #2 を対象へ入れる | 2026-11-16 ・未着手 |

## git diff --stat（起点 `93952fe`＝開始時の HEAD との差。本報告の追記を含む）

```
 .devcontainer/Dockerfile                           |   8 +-
 .devcontainer/devcontainer.json                    |   2 +-
 .devcontainer/mobile-preview/devcontainer.json     |   4 +-
 .github/workflows/nightly-crossbuild.yml           |   7 +-
 .github/workflows/pr-checks.yml                    |  13 +-
 .github/workflows/release.yml                      |   2 +-
 .github/workflows/security-vuln.yml                |   2 +-
 AGENTS.md                                          |   2 +-
 DEVELOPMENT.md                                     |   4 +-
 docs/process/dependency-pin-ops.md                 |   4 +-
 ...0261116-sec-node-go-update-completion-report.md | 192 +++++++++++++++++++++
 .../progress/20261116-sec-node-go-update-review.md | 129 ++++++++++++++
 docs/progress/progress-log.md                      |   6 +
 go.mod                                             |   2 +-
 14 files changed, 354 insertions(+), 23 deletions(-)
```

- `docs/design/` ・`docs/handover/followup-backlog.md` ・`docs/process/parallel-board.md` は **0 行**。`go.mod` は `toolchain` 行の 1 行だけ（`-toolchain go1.26.10` / `+toolchain go1.26.11`）。
