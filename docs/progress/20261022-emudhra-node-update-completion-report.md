# 完了報告: eMudhra の中間 CA の鍵の漏えいへの対応——Go 1.26.10（作業 1）・pip 等（作業 2）・依存の点検（作業 4）・Node.js（作業 5）

| 項目 | 内容 |
|------|------|
| 文書種別 | 完了報告 |
| 日付 | 2026-10-22 |
| 依頼 | 投入プロンプト `docs/handover/session-prompts/20261021-emudhra-go-1-26-10.md`（`D-1193`。作業 1 ・2 ・4）と `docs/handover/session-prompts/20261022-emudhra-node-update.md`（`D-1194`。作業 5） |
| ブランチ | `claude/nifty-cannon-w4fnpa`（下の §0） |
| 確かめた環境 | **クラウドのセッション**（Claude Code on the web のコンテナ。Ubuntu 24.04.5）。**devContainer は開発者が再ビルドして確かめた**（2026-10-22。§7） |

---

## §0 前提と、投入プロンプトからの逸脱

- **作業の順**：作業 1 ・2 ・4 の投入プロンプトは最初に開始時の確認だけを回し、開発者の指示（「まだマージが出来ていなかった。停止して」）で止めた。その後、作業 5 を先に行い（§5。コミット `e4bfa60` ・`dbabbb9`）、開発者の「作業の方は進めてもらって構いません」（2026-10-22）を受けて作業 1 ・2 ・4 を行った（§1〜§3）。**★最初に止まっていたのは指示による停止であり、技術的な障害ではない。**
- **完了報告は 1 本にまとめた**＝本ファイル。作業 1 ・2 ・4 のプロンプトが指す `20261021-emudhra-response-completion-report.md` は作っていない（同じ対応を 2 本に割ると、凍結の解除の材料が両方にまたがるため）。節の番号は両方のプロンプトに合わせた（§1〜§4 ＝作業 1 ・2 ・4 と判断 ／ §5 ＝作業 5 ／ §6 ＝設計卓の裁定 D-1199 への対応）。
- **ブランチ**：セッションの開始時から `claude/nifty-cannon-w4fnpa` にいた（`main` でも空でもない）。⇒ プロンプトの手順 1 の「`main` か空なら新しいブランチを聞く」には当たらない。`claude/emudhra-go-1-26-10` ・`claude/emudhra-node-update` は作っていない。
- **取り込み**：開始時、HEAD（`26eb70d`）には `D-1193` ・`D-1194` がまだ入っていなかった。`git fetch origin` の後、`origin/main` の §3.4 の本体に `D-1194`（579 行）・`D-1193`（580 行）が在ることを確かめた。そのうえで手順 2 に従って `git merge origin/main` を打った（fast-forward で、コンフリクトは無し）。
  - **★`grep -n 'D-1194'` が 1 行以上、だけでは判定にならない。** 149 行の「次の裁定番号 ＝ `D-119x`」の行にも当たるため（前の作業で `D-1193` がこの形で当たり、マージ前なのに条件を満たしてしまった）。今回は §3.4 の本体の行で判定した。

```
$ git log --oneline -3
a224371 Merge pull request #391 from plexiblinp/claude/phase5-design-desk-6-t3p86l
90ae01d docs(desk): eMudhra の続き＝Node.js の修正版へ上げる投入プロンプト ・凍結の解除の条件（D-1194）
2ec5f0d docs(desk): 緊急＝eMudhra の中間 CA の鍵の漏えいへの対応（D-1193）
$ git status --short
（空）
```

- `bash scripts/check-artifact-integrity.sh` → `結果: 違反なし`（取り込みの前と後の両方）。

---

## §1 作業 1：Go を 1.26.10 へ

### §1.1 実査（走査の語＝`1.26.9` ・`go1.26.9` ・`1.26` ・`GO_VERSION` ・`go-version`）

| 箇所 | 変更前 | 変更後 |
|---|---|---|
| `go.mod` `toolchain` | `go1.26.9` | `go1.26.10` |
| `go.mod` `go` | `1.26.4` | **変更なし**（§1.2） |
| `.github/workflows/*.yml` の `setup-go`（7 か所） | `go-version-file: go.mod` | 変更なし（`go.mod` に従う） |
| `.devcontainer/Dockerfile` `ARG GO_VERSION` | `1.26.9` | `1.26.10` |
| `.devcontainer/devcontainer.json` `build.args.GO_VERSION` | `1.26.9` | `1.26.10`（★こちらが Dockerfile の ARG の既定値より優先される） |
| `.devcontainer/mobile-preview/devcontainer.json` `features/go` | `1.26.9` | `1.26.10` |
| `AGENTS.md` §2 | `devContainer / CI は 1.26.9。…` | `devContainer / CI は 1.26.10。…`（来歴に 1.26.10 の理由を足した） |
| `DEVELOPMENT.md:9` | `devContainer / CI は 1.26.8`（★もともと実態とずれていた） | `devContainer / CI は 1.26.10` |
| `Makefile` ・`scripts/` ・`.codex/` ・`docs/process/rules-commands-and-env.md` ・`docs/process/public-release-runbook.md` | Go の版の記述なし | — |
| `.claude/hooks/session-start.sh:148` | 「素の go が 1.26.x」（版の数字なし） | 変更なし |
| `.claude/commands/research_plan.md:38` | `Go 1.26.2+`（下限の古い写し） | **変更なし**（改善レーン 束 4 のブランチがこの行を「`AGENTS.md` §2 が正本」へ書き換えている＝§3。触ると衝突する） |
| `.github/workflows/security-vuln.yml:19` | `go1.26.8` の勧告の来歴（注記） | 変更なし（歴史） |

### §1.2 `go 1.26.4` の行を上げなかった理由

- `go` の行は**ビルドに要る最低の版**であり、`toolchain` の行が**推奨の版**である。`GOTOOLCHAIN=auto`（既定）では、手元の go が `toolchain` より古ければ go1.26.10 を自動で取って使う（実測＝下の `go version`）。⇒ CI ・devContainer ・クラウドの版を決めているのは `toolchain` の行であり、ここを上げれば足りる。
- `go` の行まで 1.26.10 へ上げると、`GOTOOLCHAIN=local` の環境（1.26.4〜1.26.9）でビルドできなくなるが、守りは増えない（`toolchain` の行がすでに 1.26.10 を選ばせている）。
- `go.sum` は変わっていない（`toolchain` の行は go.sum に載らない）。

### §1.3 確かめた結果（環境＝クラウドのセッション。素の go は `go1.24.7`＝`GOTOOLCHAIN=local go version`）

```
$ go env GOTOOLCHAIN
auto
$ go version
go: downloading go1.26.10 (linux/amd64)
go version go1.26.10 linux/amd64
$ go build ./...
（exit=0）
$ go test -count=1 ./...
（exit=0。ok 70 パッケージ。ok ・no test files 以外の行なし）
$ go test -count=1 -tags=debug ./...
（exit=0。ok 71 パッケージ。ok ・no test files 以外の行なし）
$ govulncheck -version
Go: go1.26.10
Scanner: govulncheck@v1.1.4
DB: https://vuln.go.dev
$ govulncheck ./...
govulncheck: fetching vulnerabilities: Get "https://vuln.go.dev/index/modules.json.gz": Forbidden
（exit=1）
$ go run golang.org/x/vuln/cmd/govulncheck@v1.8.0 ./...
go: golang.org/x/vuln@v1.8.0 requires go >= 1.26.0; switching to go1.26.10
govulncheck: fetching vulnerabilities: Get "https://vuln.go.dev/index/modules.json.gz": Forbidden
exit status 1
```

- **★govulncheck は未実行である。** クラウドのセッションのプロキシが `vuln.go.dev` を 403 で止める（ネットワークの方針。リポジトリからは変えられない）。道具の版＝手元 `v1.1.4`（`.claude/hooks/session-start.sh:110`）／CI `v1.8.0`（`scripts/app-build-supplychain-check.sh:54` を `go run`）。**⇒ CI の `security-vuln`（`go.mod` を変えた PR で走る＝`on.pull_request.paths`）で確かめる。**
- `go.dev/dl` ・`dl.google.com` も 403。go1.26.10 は `proxy.golang.org`（プロキシの対象外）から取られた。

```
$ cd web && pnpm install --frozen-lockfile
Lockfile is up to date, resolution step is skipped
Already up to date

Done in 4.8s
（exit=0）
$ CI=true pnpm test
 Test Files  262 passed (262)
      Tests  3511 passed (3511)
（exit=0）
$ make e2e
  487 passed (9.7m)
E2E ports: free (47390 5273 48390 49390)
（exit=0）
```

（Node は §5 と同じく scratchpad の `v22.23.4` を PATH の先頭に置いた。E2E のバックエンドは `go run` で、go1.26.10）

### §1.4 devContainer（開発者の手番）

- 再ビルドで go1.26.10 が入る（`devcontainer.json` の `GO_VERSION` ・Dockerfile の ARG）。Dockerfile は `dl.google.com` から `.tar.gz` と `.sha256` を取って照合する既存の手順のまま。
- 再ビルドの後に `go version` → `go1.26.10`、`bash .devcontainer/verify-env.sh` を確かめる。§5.4 の Node の確認と同じ再ビルドで済む。

---

## §2 作業 2：pip ・uv ・certifi を使っているか

### §2.1 走査した範囲と結果

| 範囲 | 結果 |
|---|---|
| Python の依存定義（`requirements*` ・`pyproject.toml` ・`setup.py` ・`setup.cfg` ・`Pipfile` ・`poetry.lock` ・`uv.lock` ・`.python-version`。`git ls-files`） | **無い** |
| Python のスクリプト | `scripts/verify-scanoss-import.py` の 1 本だけ。標準ライブラリしか import しない |
| CI（`.github/workflows/*.yml`） | **Python ・pip ・uv を使わない**（`pip` の当たりは `pipefail` だけ） |
| devContainer（`.devcontainer/Dockerfile`） | **apt の `python3-markdown-it` だけ**（`scripts/check-md-emphasis.sh` 用）。`python3-pip` は入れていない。pip を使わない理由の注記あり（PEP 668） |
| `.codex/` | Python の記述なし |
| **`.claude/hooks/session-start.sh:96`** | **★pip を使っている。** `markdown_it` が import できない環境で `python3 -m pip install --user --quiet --disable-pip-version-check markdown-it-py`（版の固定なし。理由の注記は同ファイル :80〜:88） |
| `scripts/check-md-emphasis.sh:46 ・:244` | 未導入時の案内に `pip install markdown-it-py` と書く（自分では入れない） |
| uv ・certifi | リポジトリの中に記述なし |

**⇒ pip を使っているのは、SessionStart フックが動く環境（実際にはクラウドのセッション）だけである。** devContainer では apt の `python3-markdown-it` が在るので、フックは `import markdown_it` に成功して pip を打たない（同ファイル :94）。

### §2.2 確かめた環境ごとの版

**クラウドのセッション**（Ubuntu 24.04.5。本セッションで実測）：

| もの | 版 ・場所 | 条件 |
|---|---|---|
| pip | `pip 24.0 from /usr/lib/python3/dist-packages/pip`（apt の `python3-pip 24.0+dfsg-1ubuntu1.3`） | ≥ 26.2.2 を**下回る** |
| pip が抱える certifi | `pip._vendor.certifi` `2023.07.22`。**ただし `where()` は `/etc/ssl/certs/ca-certificates.crt`**（Debian ／ Ubuntu は pip の同梱の証明書を OS の一覧へ差し替えている） | — |
| certifi（単体） | `2026.7.22`（`/usr/local/lib/python3.13/dist-packages`。プラットフォームが入れたもの） | ≥ 2026.10.19 を**下回る** |
| markdown-it-py | `4.2.0`（`/root/.local/…`＝フックが pip で入れたもの） | — |
| uv | `uv 0.11.32`（`/root/.local/bin/uv`。プラットフォームが入れたもの。リポジトリは使わない） | ≥ 0.13.4 を**下回る** |
| OS の証明書 | `ca-certificates 20260601~24.04.1` | （eMudhra の鍵を外したかは本作業で確かめていない） |
| TLS の信頼の元 | `PIP_CERT` ・`REQUESTS_CA_BUNDLE` ・`SSL_CERT_FILE` ・`NODE_EXTRA_CA_CERTS` ＝`/root/.ccr/ca-bundle.crt`、`UV_NATIVE_TLS=true` | — |

- **★クラウドのセッションでは、外への HTTPS はすべてエージェントのプロキシを通る。** pip ・uv ・Node が検証する相手はプロキシの証明書（`/root/.ccr/ca-bundle.crt`）であり、本物のサーバの証明書を検証するのはプロキシの側である。**⇒ クラウドでは、手元の pip ・certifi の版で守りが決まるのではない。** プロキシが eMudhra の鎖を拒むかは、本セッションからは確かめられない。

**devContainer**：**未確認**（本セッションでは組めない＝Docker のデーモンが無い）。Dockerfile から読めることだけ書く＝`python3-pip` は入れていない。Python 自体はベースのイメージ（`node:22-bookworm` の系統）に在る見込み。apt の Python は OS の証明書（`ca-certificates`）を使い、**apt の `ca-certificates` は Dockerfile の `apt-get install` で名前を挙げていないため、イメージの層の版のまま**である（§5.5 の 3）。

**CI**：Python を使わない。

### §2.3 提案（適用していない＝開発者の承認の後）

- **案 A（推し）**：`session-start.sh` の `ensure_markdown_it` を、pip の前に apt を試す形にする（`apt-get install -y --no-install-recommends python3-markdown-it`。クラウドは root で動く）。devContainer と同じ入れ方になり、**pip を使う箇所がリポジトリから消える**（同ファイル :84 の「devContainer 側と揃える」という方針にも沿う）。apt の版は OS の証明書を使うので、pip ・certifi の版の条件はかからない。
  - 気がかり＝apt の索引が無い環境では `apt-get update` が要り、セッションの開始が遅くなる（`run_capped` の上限の内に収まるかは未計測）。
- **案 B**：pip のまま、版の下限を付ける＝`python3 -m pip install --user 'pip>=26.2.2' 'certifi>=2026.10.19'` を先に打ち、その pip で `markdown-it-py` を入れる。**依存を足す ・更新する操作であり、凍結（`D-1193`）の下では打てない。** また Ubuntu の apt の pip を `--user` で上書きすることになり、PEP 668 の環境では `--break-system-packages` が要る可能性がある（未確認）。
- **案 C**：何もしない。理由＝クラウドでは TLS の検証がプロキシ側にあり（§2.2）、devContainer は pip を使わない。
- uv は、リポジトリが使っていないので提案は無い。

---

## §3 作業 4：進行中の作業の依存の点検

**点検の時刻**＝`2026-10-22T14:44:00Z`（`git fetch origin` の直後）。`origin/main` ＝`a224371`（PR #391 のマージ）。

**比べたファイル**＝`web/package.json` ・`web/pnpm-lock.yaml` ・`go.mod` ・`go.sum` ・`*requirements*.txt` ・`*pyproject.toml`（`git diff --stat origin/main...origin/<ブランチ> -- …`）。

| ブランチ | origin/main より先のコミット | 最後のコミット | 依存の変更 |
|---|---|---|---|
| `claude/improvement-lane-bundle-4`（改善レーン 束 4） | 3 | 2026-10-21 `0f55290` | **無し** |
| `claude/m43-15`（`M43-15`） | 10 | 2026-10-21 `359cd72` | **無し** |
| `claude/m53-03`（`M53-03`） | 6 | 2026-10-21 `036fe1d` | **無し** |
| `claude/m53-04`（`M53-04`） | 9 | 2026-10-21 `439053b` | **無し** |
| `claude/phase5-design-desk-6-t3p86l`（設計卓） | 4 | 2026-10-22 `9e261b1` | **無し** |
| `claude/nifty-cannon-w4fnpa`（本セッション） | 2（点検の時点） | 2026-10-22 `dbabbb9` | **無し**（`go.mod` の `toolchain` は §1 の変更で、点検の後のコミット） |
| マージ済み（先のコミット 0）＝`adoring-meitner-ysk303` ・`affectionate-archimedes-wnvksa` ・`charming-ramanujan-ysq8i7` ・`determined-lovelace-q809kh` ・`festive-ritchie-gmosgp` ・`friendly-gates-ldkshp` ・`hopeful-lovelace-q4g2ch` ・`m45-02-work-report` ・`release-support-arjun` ・`sleepy-shannon-8kt2dg` ・`friend` | 0 | — | 無し |

- **`M51-RESEARCH-01`**：対応するブランチは `origin` に無い（**点検の時点で未 push**、または未着手）。指示書は `docs/instructions/M51-RESEARCH-01-i18n-inventory.md` に在る。RESEARCH は read-only の型なので、依存を変えることは指示書の上で無い。
- **未マージの 6 本の依存の追加 ・更新は 0 件。** ⇒ 一覧にするパッケージは無い。
- 念のため `.devcontainer/` ・`.github/` ・`.codex/` ・`*.toml` ・`package.json` ・`Makefile` も比べた。変わっていたのは束 4 の `Makefile`（`ensure-web-deps` が「lockfile と食い違うときだけ `pnpm install --frozen-lockfile` を打ち直す」）だけで、**依存の版は動かさない**（frozen-lockfile のまま）。
- **★本ブランチと束 4 は `DEVELOPMENT.md` を両方とも変えている。** 束 4 は 103 行の付近、本ブランチは 9 ・10 行で、範囲は重ならない（`git diff -U0` の hunk で確かめた）。`.claude/commands/research_plan.md:38` は束 4 が書き換えるので、本ブランチは触っていない（§1.1）。
- **開いている PR は見ていない**＝本プロジェクトは `mcp__*` を deny しており（`AGENTS.md` §10）、`gh` も無い。ブランチの一覧で代えた。
- **見つけても差し戻していない**（見つかったものは無い）。

---

## §4 判断に迷った点（作業 1 ・2 ・4）

1. **完了報告を 1 本にまとめた**（§0）。
2. **`go` の行を上げなかった**（§1.2）。
3. **govulncheck が未実行**（§1.3）。CI の結果を受理の材料にしてほしい。
4. **作業 2 の「使っている」の判定**：pip を打つのはクラウドのセッションの SessionStart フックだけで、プロダクトのビルド ・CI ・devContainer は使わない。⇒ 「使っている」と判定し、提案を §2.3 に書いた（適用していない）。
5. **`DEVELOPMENT.md` の Go の行も直した**（作業 1 の走査の対象に挙がっていたため）。Node の行と同じく、設計卓の手番の文書である可能性がある（§5.2 の注記と同じ扱い）。

---

## §5 作業 5：Node.js を修正版へ

### §5.1 実査（走査の語＝`node` ・`NODE_VERSION` ・`node-version` ・`engines` ・`22.` ・`24.` ・`setup-node` ・`javascript-node` ・`features/node`）

| 箇所 | 変更前 | 系列 | 変更後 |
|---|---|---|---|
| `.nvmrc` ・`.node-version` | **無い** | — | — |
| `web/package.json` `engines` | **無い** | — | — |
| `web/package.json` `packageManager` | `pnpm@9.13.0`（Node の版ではない） | — | 変更なし |
| `.github/workflows/pr-checks.yml:420`（`web-test`） | `node-version: 22` | 22 | `22.23.4` |
| `.github/workflows/nightly-crossbuild.yml:195`（`crossbuild`） | `node-version: 22` | 22 | `22.23.4` |
| `.github/workflows/nightly-crossbuild.yml:339`（`e2e`） | `node-version: 22` | 22 | `22.23.4` |
| `.github/workflows/release.yml:256` | `node-version: 22` | 22 | `22.23.4` |
| `.github/workflows/security-vuln.yml:92`（`vuln-scan`） | `node-version: 22` | 22 | `22.23.4` |
| `.github/workflows/secret-scan.yml` | Node を使わない | — | — |
| `.devcontainer/Dockerfile` のベースのイメージ | `javascript-node:1-22-bookworm`＝**同梱の Node は `22.16.0`**（実測。下記） | 22 | イメージはそのまま。**Node 本体を公式の配布物 `22.23.4` で上書きする RUN を足した** |
| `.devcontainer/devcontainer.json` | Node の指定なし（features は `github-cli` だけ） | — | — |
| `.devcontainer/mobile-preview/devcontainer.json` | `features/node:1` `"version": "22"` | 22 | `"22.23.4"` |
| `DEVELOPMENT.md:10` | `Node.js 20 以上(devContainer は 22)` | 20（下限）／22 | `Node.js 22 以上(devContainer / CI は 22.23.4。…)`（**下限を 22 へ上げた**＝開発者の承認・§5.5 の 1） |
| `Makefile` ・`scripts/` ・`.claude/` ・`.codex/` ・`AGENTS.md` ・`docs/process/rules-commands-and-env.md` ・`docs/process/public-release-runbook.md` | Node の版の記述なし（`public-release-runbook.md` の当たりは KB の日付 `26.09.20` で、Node ではない） | — | — |

**⇒ 版を書いている箇所はすべて 22 系だった。系列はまたいでいない。20 系以前を「使っている」箇所は無い。**

**★ベースのイメージの実測**（MCR のレジストリから取ったイメージの設定。amd64）：

| タグ | 作成日 | `NODE_VERSION` |
|---|---|---|
| `1-22-bookworm`（今使っているもの） | 2025-05-30 | **22.16.0** |
| `5-22-bookworm`（＝`5.2.3-22-bookworm`。最新） | 2026-10-09 | 22.23.3 |

- **`1-` の系列のイメージは 2025-05 で更新が止まっている。** ⇒ 浮いたタグでも Node は上がらない。最新の `5-` の系列もまだ `22.23.3`（修正の前）である。**⇒ どのタグに替えても今は 22.23.4 にならない。** なので、イメージは替えずに Node 本体を差し替える形にした。
- イメージの PATH は `/usr/local/share/nvm/current/bin:…:/usr/local/bin:…`。nvm の `current` が先に引かれうるので、RUN の最後で `test "$(node --version)" = "v${NODE_VERSION}"` を確かめ、外れたらビルドを落とす。

### §5.2 変更したファイル

- `.github/workflows/{pr-checks,nightly-crossbuild,release,security-vuln}.yml`：`node-version: 22` → `22.23.4`（5 か所）。`pr-checks.yml` に理由の注記を足した。
- `.devcontainer/Dockerfile`：`ARG NODE_VERSION=22.23.4` ・`ARG NODE_SHA256=…` を足した。`nodejs.org/dist` から `node-v22.23.4-linux-x64.tar.xz` を取り、ARG に固定したハッシュで照合して `/usr/local` へ展開する RUN を足した（corepack の前）。Go の導入（同ファイル）と同じく amd64 だけ。
- `.devcontainer/mobile-preview/devcontainer.json`：`features/node` の版を `22.23.4` にした。
- `DEVELOPMENT.md`：下限を 20 → 22 へ上げ、括弧の中の版を直した（§5.5 の 1）。**★`DEVELOPMENT.md` は設計卓の手番の文書である可能性がある**（開発者の指摘・2026-10-22）。⇒ 本ブランチの変更として残すが、設計卓は受理の手番でこの 1 行を確かめ、設計卓側で書き直すなら本ブランチの変更を捨ててよい。

**★パッチまで固定した理由**：`actions/setup-node` はメジャーだけを指定すると、ランナーのツールキャッシュに在る 22.x をそのまま使う（`check-latest` は既定で false。ワークフローのどこにも指定が無い）。**⇒ キャッシュが修正の前の版なら、`22` のままでは修正版にならない。** `22.23.4` は `actions/node-versions` の manifest に載っていることを確かめた（`22.23.4` ・`22.23.3` ・…）。

ハッシュの出どころ（`https://nodejs.org/dist/v22.23.4/SHASUMS256.txt` から逐語）：

```
6287aa46b6c375d816e63ae66d024fbbfd70404825aabdfdf898a970871d2f4b  node-v22.23.4-linux-arm64.tar.xz
1805bcd35e6815559bd2eb97db438d3fdb0eb3a5e6a977b7c1badca76337e9ce  node-v22.23.4-linux-x64.tar.xz
```

`https://nodejs.org/dist/index.json` の該当の行：`v22.23.4 2026-10-20 security=True lts=Jod npm=10.9.9`（参考＝`v24.22.1 2026-10-20` ・`v26.12.1 2026-10-21`）。

### §5.3 確かめた結果（環境＝クラウドのセッション）

**★クラウドのセッションの Node は `/opt/node22/bin/node` の `v22.22.0`（修正の前）である。** 環境はプラットフォームのもので、リポジトリからは変えられない。⇒ 公式の配布物 `22.23.4` を scratchpad に展開して SHA256 を照合し（`node-v22.23.4-linux-x64.tar.xz: OK`）、PATH の先頭に置いて確かめた。

```
$ node --version
v22.23.4
$ pnpm --version
9.13.0
$ cd web && pnpm install --frozen-lockfile
Lockfile is up to date, resolution step is skipped
Already up to date

Done in 1.4s
（exit=0）
$ pnpm run build
✓ built in 7.96s
（exit=0。chunk の大きさの警告は既存のもの）
$ pnpm typecheck
 ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL  Command "typecheck" not found

Did you mean "pnpm typecheck:e2e"?
（exit=254。★`web/package.json` に `typecheck` という script は無い。アプリの型検査は `build` の `tsc -b` が行う＝上の build が緑）
$ pnpm typecheck:e2e
> tacpendium-web@ typecheck:e2e /home/user/combomgr/web
> tsc -p e2e --noEmit
（exit=0）
$ CI=true pnpm test
 Test Files  262 passed (262)
      Tests  3511 passed (3511)
（exit=0）
$ make e2e
  ✓  487 [chromium] › e2e/moves-edit.spec.ts:30:3 › moves 編集グリッド(FR703) › 既存 seed 技を編集(recovery/total 手入力)→ 保存 → GET 反映 → ラッシュ版生成 (1.2s)

  487 passed (8.5m)
E2E ports: free (47390 5273 48390 49390)
（exit=0）
```

- **E2E のバックエンドは `go run` で、Go は `go1.26.9`**（作業 1 が未了なので）。

### §5.4 devContainer と CI（このセッションで確かめられないもの）

- **devContainer**：このセッションでは確かめていない。Docker の CLI は在るがデーモンが動いていない（`failed to connect to the docker API at unix:///var/run/docker.sock`）。差し替えの RUN と同じ手順（ハッシュの照合 → `/usr/local` へ展開 → `bin/node --version` が `v22.23.4`）は、scratchpad の中で `-C <仮の prefix>` に替えて通した（`PASS`。展開物は `bin/{corepack,node,npm,npx}` ・`include` ・`lib` ・`share` ＋ `CHANGELOG.md` ・`LICENSE` ・`README.md`）。
- **開発者の手番（devContainer の再ビルド）**：
  1. 本ブランチを取り込んだ作業ツリーで、VS Code の「Dev Containers: Rebuild Container」（キャッシュを使わない「Rebuild Without Cache」でなくてよい。変わった層から下が組み直される）。
  2. 中で `node --version` → `v22.23.4`、`pnpm --version` → `9.13.x`、`bash .devcontainer/verify-env.sh` を確かめる。
  3. ビルドが `test "$(node --version)" = …` で落ちたら、nvm の `current` が先に引かれている。`which -a node` の結果を添えて戻してほしい。
- **CI**：ワークフローの版を上げたのは本ブランチであり、PR の run（`pr-checks` の `web-test`）で確かめる。`Set up Node` の step のログに `Found in cache @ 22.23.4` か `Acquiring 22.23.4` が出ることを見る。nightly ・release ・security-vuln は PR では走らないので、次の定時の run または手動実行で確かめる。

---

### §5.5 判断に迷った点

1. **`DEVELOPMENT.md` の下限「Node.js 20 以上」を 22 へ上げた**（最初の版では上げずに開発者へ回した。開発者の返答＝「特にデメリットがないのであれば、22 系を下限に書き直してもいい」・2026-10-22）。確かめた事実：
   - **20 系はサポート終了済み**＝`nodejs/Release` の `schedule.json` で `v20 end 2026-04-30`（`v22 end 2027-04-30` ・`v24 end 2028-04-30`）。`nodejs.org/dist/index.json` の 20 系の最後は `v20.20.2`（2026-03-24）で、**今回の修正版は出ていない。**
   - **`web` の依存で 22 以上を求めるものは無い**（`node_modules/*/package.json` の `engines.node`）＝`vite 6.4.3`：`^18.0.0 || ^20.0.0 || >=22.0.0` ／ `vitest 4.1.11`：`^20.0.0 || ^22.0.0 || >=24.0.0` ／ `@playwright/test 1.63.0`：`>=20` ／ `typescript 5.9.3`：`>=14.17` ／ `jsdom 25.0.1`：`>=18`。**⇒ 下限を上げても壊れるものは無く、失うのは「20 系のままの貢献者がそのまま動かせる」ことだけである**（その 20 系は修正が出ない）。
   - 下限は「22.23.4 以上」ではなく「22 以上」とし、22.23.4 以上を推奨と書いた（開発者の指定＝「22 系を下限」）。`web/package.json` に `engines` は足していない（足すと pnpm の挙動が変わるため。範囲外）。
2. **CI はパッチまで固定した**（`22` ＋ `check-latest: true` の案もあった）。採った理由＝版がリポジトリに見え、検査できる。キャッシュの在る無しで結果が変わらない。代わりに、次の 22.x のセキュリティリリースでは手で上げる必要がある（Go の `toolchain` と同じ運用）。
3. **devContainer のベースのイメージは替えなかった。** `1-` から `5-` へは major の替わりであり、Debian ・同梱のツールが変わりうる。しかも今は `5-` でも 22.23.3 であり、修正の足しにならない。**★ただし `1-22-bookworm` が 2025-05 から更新されていないことは、Node とは別の問題として申し送る**（OS のパッケージは Dockerfile の `apt-get` が上げるが、イメージの層そのものは古い）。
   - **`1-22-bookworm` と `5-22-bookworm` の差**（イメージの設定の実測・amd64）：ユーザー（`remoteUser: node`）・`Entrypoint` ・PATH ・`NVM_DIR` ・Debian（bookworm）は同じ。違いは `LANG=C.UTF-8` が足されたこと、`features/node` が `:1` → `:2`、`dev.containers.release` が `v0.4.16` → `v0.4.35`、作成日が 2025-05-30 → 2026-10-09。上流の Dockerfile（`devcontainers/images` の `src/javascript-node`）は、`npm install -g eslint` と subversion の CVE 対応の入れ直しを持つ。
   - **マウントへの影響**：`devcontainer.json` の永続化は名前付きボリューム（`…-${devcontainerId}`）と作業ツリーの bind であり、`devcontainerId` はイメージではなく作業フォルダから決まる。⇒ イメージを替えても `~/.claude` ・`~/.codex` ・pnpm の store ・Go のモジュールのキャッシュ ・アプリの DB は残る見込み（**未検証**＝再ビルドで確かめる）。
   - **替える理由**：Node のためではない（どちらにしても Dockerfile で 22.23.4 へ差し替える）。イメージの層（OS のライブラリ ・git ・common-utils 等）が 17 か月更新されていないことであり、Dockerfile の `apt-get install` は名前を挙げたパッケージしか上げない（`apt-get upgrade` は打っていない）。**⇒ 急ぎではなく、別の変更として開発者が決める。**
4. **Dockerfile の差し替えは amd64 だけ**にした。同ファイルの Go の導入も amd64 だけで、合わせた。arm64 のホスト（Apple Silicon）で組むなら、両方に同じ手当てが要る。
5. **`pnpm typecheck` は存在しない。** プロンプトの列挙にあったので打ち、結果をそのまま貼った。代わりになるのは `build` の `tsc -b` である。

### §5.6 凍結の解除の材料（事実の列挙。判断は設計卓）

- **Node**：
  - 版を上げた箇所＝§5.1 の表（CI 5 か所 ・devContainer の Dockerfile ・mobile-preview ・DEVELOPMENT.md）。
  - クラウドのセッション＝プラットフォームの Node は `v22.22.0`（修正の前。リポジトリからは変えられない）。本作業は scratchpad の `v22.23.4` で確かめた。**⇒ クラウドのセッションで `pnpm add` ・`update` を打つと、修正の前の Node（とその npm ・pnpm の通信）で打つことになる。** 解除の条件に「クラウドで打つときは 22.23.4 を PATH に置く」を足すかは設計卓の判断。
  - devContainer＝**未確認**（再ビルドは開発者の手番。§5.4）。
  - CI＝**未確認**（本ブランチの PR の run で確かめる）。
- **Go**：**作業 1 は完了**（§1）。`go.mod` の `toolchain go1.26.10` ・`.devcontainer/Dockerfile` ・`.devcontainer/devcontainer.json` ・`mobile-preview` を同じ手番で同期した。CI は `go-version-file: go.mod`（7 か所）で追従する。クラウド＝`go version go1.26.10 linux/amd64`（toolchain の自動取得）。devContainer ＝未確認（再ビルドの後）。govulncheck ＝クラウドでは未実行（CI の `security-vuln` で確かめる）。
- **Python**：**作業 2 は完了**（§2）。pip を使うのはクラウドのセッションの SessionStart フックだけ（`pip 24.0`。条件の 26.2.2 を下回る）。devContainer ・CI は pip を使わない。uv はリポジトリが使わない（クラウドに在る `uv 0.11.32` はプラットフォームのもの）。**⇒ 「pip ≥ 26.2.2 の環境でだけ解除」の条件を満たす環境は、本作業で確かめた範囲には無い。** クラウドの TLS の検証はプロキシ側にある（§2.2）。

### §5.7 設計卓への申し送り（followup の原稿）

| ID（仮・番号は設計卓） | 発生元 | 内容 | 再開の条件 | 記録日・状態 |
|---|---|---|---|---|
| 原稿-1 | 本作業 §5.1 | devContainer のベースのイメージ `javascript-node:1-22-bookworm` は 2025-05-30 から更新されていない（`1-` の系列の更新が止まっている）。`5-22-bookworm` へ替えるかの判断 | 開発者の判断（major が替わる＝Debian ・同梱のツールの差の確認が要る） | 2026-10-22・未着手 |
| 原稿-2 | 本作業 §5.5 の 1 ・§5.2 | `DEVELOPMENT.md` の Node の下限を 20 → 22 へ上げた（開発者の承認）。**`DEVELOPMENT.md` は設計卓の手番の文書である可能性がある**ため、受理の手番で確かめる | 設計卓の受理 | 2026-10-22・製造で適用済み・設計卓の確認待ち |
| 原稿-3 | 本作業 §2.3 | `.claude/hooks/session-start.sh` の `ensure_markdown_it` が pip（クラウドでは 24.0）で `markdown-it-py` を入れている。apt へ寄せる（案 A）か、pip の版の下限を付ける（案 B）か、そのままにする（案 C）か | 開発者の判断（案 B は凍結の解除の後） | 2026-10-22・未着手 |
| 原稿-5 | 本作業 §1.3 | クラウドのセッションのプロキシが `vuln.go.dev` を 403 で止めるため、govulncheck がクラウドで回らない（`app_build_check` も同じはず）。環境のネットワークの方針に足すかの判断 | 開発者の判断（クラウドの環境の設定） | 2026-10-22・未着手 |
| 原稿-4 | 本作業 §0 | 投入プロンプトの開始時の確認「`grep -n 'D-119x' parallel-board.md` が 1 行以上」は、149 行の「次の裁定番号」の行にも当たり、マージ前でも満たされる。§3.4 の本体の行（`^\| \*\*D-119x\*\* \|`）で引く形にするか | 設計卓が次の投入プロンプトを書くとき | 2026-10-22・未着手 |

---

## §6 設計卓の裁定（D-1199）

**受けた裁定**（2026-10-22。設計伝達レポート `docs/handover/design-reports/20261022-emudhra-response-design-exceptions.md` §4-1 への回答）：

| # | 裁定 | 本セッションでしたこと |
|---|---|---|
| A1 | 受理（`DEVELOPMENT.md` の 2 行はそのまま） | なし |
| A2 | 「22 以上（22.23.4 以上を推奨）」のまま | なし |
| A3 | 完了報告は 1 本のまま | なし |
| A4 | CI の Node はパッチまで固定のまま | なし |
| A5 | `go.mod` の `go` 行は 1.26.4 のまま | なし |
| **B1** | **案 A**。`ensure_markdown_it` を「apt の `python3-markdown-it` を先に試し、だめなときだけ従来の手段」に。凍結の「Python のパッケージの追加」には当たらない（devContainer が既に同じ入れ方で使う同じライブラリ）。pip の経路を残すなら、凍結中は pip で新しく入れない | **§6.1** |
| C1 | 今回は替えない | なし |
| C2 | 対応させない | なし |

### §6.1 B1 の変更（`.claude/hooks/session-start.sh` の `ensure_markdown_it`）

- **順番**：① `import markdown_it` が通れば何もしない（従来どおり）→ ② **root で `apt-get` が在れば apt**（`apt-get install -y -q --no-install-recommends python3-markdown-it`。索引が無くて失敗したときだけ `apt-get update -q` をしてから入れ直す）→ ③ **pip（従来の手段）**。
- **apt は root のときだけ**試す。sudo は使わない（`AGENTS.md` §10）。devContainer（ユーザー `node`）では、Dockerfile の apt で既に入っているので ① で抜ける。
- **pip の経路は残したが、`MARKDOWN_IT_PIP_FALLBACK=0` で止めてある**（凍結中は pip で新しく入れない＝D-1199）。0 の間は警告 2 行だけ出して抜ける。**★凍結の解除の裁定が出たら、この定数を 1 に戻す**（戻すかは設計卓の判断。§6.3）。
- **上限**：ステップ全体の 120 秒は変えず、apt 90 秒 ＋ pip 30 秒に分けた（`settings.json` の hook timeout 660 秒との整合＝同ファイル `run_capped` の上の注記を保つ）。
- 冒頭の「冪等 ・非致命 ・exit 0」の約束は変えていない。

### §6.2 手で動かした結果（環境＝クラウドのセッション。root。逐語）

**手順**：フックから `warn` ・`run_capped` ・`MARKDOWN_IT_PIP_FALLBACK` ・`ensure_markdown_it` だけを取り出して `source` した（他のステップを巻き込まないため）。このセッションには pip で入れた `markdown-it-py 4.2.0` が `~/.local` に在る。そこで `PYTHONNOUSERSITE=1` で見えなくして、import が失敗する状態を作った。さらに `APT_CONFIG` で apt の索引の置き場を空のディレクトリへ向け、索引の無い初回（クラウドの起動直後と同じ）を再現した。`/var/lib/apt/lists` は消していない。

```
--- before
ModuleNotFoundError: No module named 'markdown_it'
--- run 1 (cold)
session-start: installed python3-markdown-it via apt (scripts/check-md-emphasis.sh の前提)
rc=0

real	0m7.979s
--- after
3.0.0 /usr/lib/python3/dist-packages/markdown_it/__init__.py
--- run 2 (idempotent)
rc=0

real	0m0.067s
```

（索引の置き場は 1 → 24 項目に増えた＝`apt-get update` の分岐を通った。参考に、同じ環境で `apt-get update` を単独で計ると 29.5 秒だった。8 秒で済んだのはプロキシ側のキャッシュが効いたためと見られる＝**推測**）

**`import markdown_it`**（`PYTHONNOUSERSITE=1`＝apt で入れた方を読む）：

```
$ python3 -c 'import markdown_it; print(markdown_it.__version__, markdown_it.__file__)'
3.0.0 /usr/lib/python3/dist-packages/markdown_it/__init__.py
```

**`bash scripts/check-md-emphasis.sh --self-test`**（同じく `PYTHONNOUSERSITE=1`）：

```
## 自己検査(陽性対照・陰性対照)

OK  陽性対照(閉じない強調) → 赤
OK  陰性対照(正しい形) → 緑
OK  陰性対照(コードスパン内の **) → 緑
OK  陰性対照(フェンス内の **) → 緑
OK  陰性対照(行をまたいで閉じる強調) → 緑
OK  陽性対照(偶数個のまま壊れる行が隣と組む) → 赤
OK  陽性対照(依存欠落) → 未実行として非ゼロ終了・緑を返さない

自己検査: 合格(陽性は赤・陰性は緑)
self-test exit=0
```

**凍結中の pip の経路**（root でない環境を `id` の差し替えで模し、`python3 -S` の shim で markdown_it を見えなくした）：

```
--- non-root, frozen pip
session-start: WARN: markdown-it-py を導入できませんでした(apt で入らず、pip の経路は凍結中で止めてある＝D-1193)。
session-start:       check-md-emphasis.sh は「未実行」を返します。root で apt の python3-markdown-it を入れてください。
rc=0
--- pip invoked?
0
```

（`run_capped` を差し替えて呼び出しを数えた。pip の呼び出しは 0 回）

**フック全体**（既に入っている状態。冪等で無音）：

```
$ CLAUDE_PROJECT_DIR=$PWD bash .claude/hooks/session-start.sh; echo "hook exit=$?"
hook exit=0

real	0m0.112s
```

### §6.3 残ること

- **`MARKDOWN_IT_PIP_FALLBACK` を 1 に戻すかは、凍結の解除の裁定のとき**に決める。戻さずに pip の経路を消す選択もある（apt の経路が、root で動くクラウドと、Dockerfile の apt で入れる devContainer の両方を覆うため）。
- **版の差**：クラウド（Ubuntu 24.04）の apt は `python3-markdown-it 3.0.0`。pip で入っていたのは 4.2.0。`check-md-emphasis.sh` の自己検査は 3.0.0 で合格した。devContainer（Debian bookworm）の apt の版は本セッションでは確かめていない。
- **このセッションの状態**：`~/.local` の pip の 4.2.0 は残っている（消していない）。`PYTHONNOUSERSITE` を付けない普段の実行では、こちらが先に読まれる。
- **Codex 側**：`.codex/hooks.json` は同じ `session-start.sh` を呼ぶので、追加の同期は要らない。

### §6.4 検査

`bash scripts/check-artifact-integrity.sh`（末尾。exit=0）：

```
OK  docs/handover/retrospective-digest-verify-and-report.md
OK  docs/human-notes/custom-commands.md

結果: 違反なし
```

`bash scripts/check-md-emphasis.sh docs/progress/20261022-emudhra-node-update-completion-report.md`（exit=0）：

```
# Markdown の閉じない強調の検査

対象 commit: `c9cb585` / 対象 1 ファイル
判定: CommonMark 実装で描画し(フェンス内は除外 ・行をまたぐ強調は段落で判定)、コードスパンを除いた出力にリテラルの `**` が残る行


検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

（`.claude/hooks/session-start.sh` は Markdown ではないので `check-md-emphasis.sh` の対象外。`bash -n` で構文を確かめた。本節を書き込んだ後にも両方を回し直し、結果は同じだった）

---

## §7 devContainer の再ビルドの確認（X1。開発者が実施 ・2026-10-22）

**環境**＝開発者の devContainer（ホストは Windows）。本ブランチ（`claude/nifty-cannon-w4fnpa`）をチェックアウトして「Rebuild Container」。以下は開発者が貼った出力の逐語（`verify-env.sh` は要所だけ抜いた）：

```
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ node --version
v22.23.4
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ go version
go version go1.26.10 linux/amd64
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ pnpm --version
10.11.0
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ claude --version
2.1.308 (Claude Code)
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ codex --version
codex-cli 0.144.6
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ bash .devcontainer/verify-env.sh
  ✓ Go: go1.26.10
  ✓ Node.js: v22.23.4
  ✓ pnpm: 10.11.0
  ✓ markdown-it-py: 2.1.0
（中略）
 すべてのチェックに合格しました (21/21)
```

- **Node ・Go は狙いどおり。** Dockerfile の Node の差し替え（`test "$(node --version)" = …`）はビルドで通った。`/usr/local/share/nvm/current/bin` は存在しない（nvm の `current` は無く、`/usr/local/bin/node` が使われている）。
- Claude Code 2.1.308（アドバイザリの修正版 2.1.179 以上）・Codex 0.144.6（固定どおり）・markdown-it-py 2.1.0（bookworm の apt）。

### §7.1 ★pnpm が 10.11.0 になっている（今回の変更の前から在った見込み）

```
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ which -a pnpm
/usr/local/share/npm-global/bin/pnpm
/usr/local/share/npm-global/bin/pnpm
/usr/local/bin/pnpm
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ ls -l $(which pnpm)
lrwxrwxrwx 1 root npm 37 May 30  2025 /usr/local/share/npm-global/bin/pnpm -> ../lib/node_modules/pnpm/bin/pnpm.cjs
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ corepack --version
0.36.0
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ (cd web && pnpm --version)
9.13.0
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ ls /usr/local/share/npm-global/bin
claude  codex  eslint  pnpm  pnpx
```

- **原因**：ベースのイメージ `1-22-bookworm` が、作成日（2025-05-30）の時点の pnpm 10.11.0 を `/usr/local/share/npm-global` に入れている（リンクの日付がイメージの作成日と一致）。PATH の上で `/usr/local/share/npm-global/bin` は `/usr/local/bin` より前にあるため、Dockerfile の `corepack prepare "pnpm@9.13" --activate`（`/usr/local/bin/pnpm`）が隠れる。**Node の差し替えとは関係しない**（Node の配布物は `/usr/local` に展開し、`npm-global` には触れない）。⇒ **再ビルドの前のコンテナでも同じだった見込み**（前のコンテナの出力は無い＝**推測**）。
- **`web/` の中では 9.13.0 で動く**。pnpm 10.11.0 が `web/package.json` の `packageManager: pnpm@9.13.0` を読んで切り替えている（pnpm の `manage-package-manager-versions`）。⇒ `make e2e` ・`pnpm test`（どちらも `web/` で打つ）は CI と同じ 9.13.0。**`web/` の外で打つ pnpm だけが 10.11.0。**
- **危険の評価**：10.11.0 も 9.13.0 も High のアドバイザリの範囲（`<10.34.5`）。とくに **10.11.0 は「切り替え役」としても動く**。そのため、`GHSA-w466-c33r-3gjp`（「Project env lockfile can short-circuit package-manager resolution and exec」・`<10.34.2`）のような、版の切り替えの経路の指摘が当たりうる。
- **`verify-env.sh` は pnpm の版を照合していない**（在れば ✓）。そのため 10.11.0 でも合格になる。
- **本セッションでは直していない。** pnpm の版をどうするかは設計伝達レポート §4-3 の `pnpm-9-unsupported-high-advisories` で設計卓の裁定を待っており、凍結（`D-1193`）の下でもある。直し方の候補は同レポートの原稿 `devcontainer-base-image-pnpm-shadows-corepack`。

---

## §8 markdown-it-py を 4.2.0 にそろえる（開発者の追加依頼 ・2026-10-22）

**依頼**（開発者。別のセッションからの依頼を、devContainer の変更のためマージを減らす目的で本ブランチへ）：`scripts/check-md-emphasis.sh` の床（49 行）は markdown-it-py 4.2.0 で測った値である。ところが devContainer は apt の 2.1.0（同じツリーで 472 行）であり、改善レーン 束 4 が入ると、版の違いで exit 3（比べられない）が続く。⇒ devContainer ・クラウドとも 4.2.0 に固定する。**版の固定は開発者の承認つき**（`AGENTS.md` §6）。

### §8.1 凍結 ・D-1199 との関係（開発者の判断）

- **凍結（`D-1193`）の例外として進めた**（開発者の回答＝「例外として進める」・2026-10-22）。凍結の解除の条件「Python は pip ≥ 26.2.2 の環境でだけ」に合わせ、**どちらの環境でも先に pip を 26.2.2 へ上げてから** markdown-it-py を入れる。
- **D-1199 の B1（apt を先に試し、凍結中は pip を止める）を取り消した。** apt の版は配布元で決まり、4.2.0 にならないため（Ubuntu 24.04 ＝3.0.0 ・Debian bookworm ＝2.1.0）。★B1 のままだと、束 4 のマージの後は**新しいクラウドのセッションでも** apt の 3.0.0 が入り、検査が exit 3 になっていた（B1 を入れた本セッションの見落とし）。設計卓への連絡は設計伝達レポート §2-4。

### §8.2 入れ方の選定理由（`AGENTS.md` §6 ・`docs/process/rules-dependency-policy.md`）

| 案 | 採否 | 理由 |
|---|---|---|
| **(b) venv（`/opt/venv`）に入れ、PATH の先頭に置く** | **採用** | Debian の Python（apt の管理下）を汚さない。PEP 668 の保護を外さない。足す apt のパッケージは `python3-venv` の 1 つで小さい。venv の中の pip だけを 26.2.2 へ上げられる（システムの pip に触れない） |
| (a) `python3-pip` を apt で入れ、`pip install --break-system-packages` | 不採用 | PEP 668 の保護をあえて外す。apt の pip（bookworm は 23.0 系）が依存を多く連れてくる。システムの dist-packages に apt と pip の管理が混ざる |

- **クラウド（`session-start.sh`）は従来どおり `pip install --user`**（venv の中なら `--user` なし）。クラウドの Python は Ubuntu の apt の管理下で、`--user` の導入はこれまでも動いていた。
- **推移的な依存の mdurl** は版を指定していない。pip が `0.1.2` を入れた（2022-08-14 以降で唯一の版。markdown-it-py 4.2.0 の要求は `mdurl~=0.1`）。「markdown-it-py 以外の版を動かさない」の依頼の範囲として、固定は足していない。
- **pip 26.2.2 は 2026-10-20 公開**（2 日前）。凍結の解除の条件が名指しする版なので採った。

### §8.3 変更

- `.devcontainer/Dockerfile`：apt の `python3-markdown-it` → `python3-venv`。新しい段「markdown-it-py（版固定 ・venv）」＝`ARG PIP_VERSION=26.2.2` ・`ARG MARKDOWN_IT_PY_VERSION=4.2.0`。`python3 -m venv /opt/venv` → venv の pip を `pip==26.2.2` へ → `markdown-it-py==4.2.0` → `test` で版を照合（違えばビルドを落とす）→ `ENV PATH="/opt/venv/bin:${PATH}"`。apt の段の注記（「★pip ではなく apt を使う」）を今回の理由へ書き換えた。
- `.devcontainer/verify-env.sh`：markdown-it-py の行で版を照合する（4.2.0 でなければ ✗。版と `python3` の場所を出す）。
- `.claude/hooks/session-start.sh`（`ensure_markdown_it` だけ）：`MARKDOWN_IT_PY_VERSION="4.2.0"` ・`PIP_MIN_VERSION="26.2.2"`。版が一致すれば何もしない。違う ・無ければ、pip が 26.2.2 未満なら先に `pip==26.2.2` を入れ、`markdown-it-py==4.2.0` を入れ、版を照合する。apt の経路と `MARKDOWN_IT_PIP_FALLBACK` は消した。上限は 120 秒のまま（60 ＋ 60）。冒頭の注記を「devContainer も 4.2.0 に固定したので、こちらも固定する」へ直した。
- `scripts/check-md-emphasis.sh` は触っていない（版の確認は束 4 の範囲。床の値も不変）。

### §8.4 確かめた結果（環境＝クラウドのセッション。逐語）

```
$ bash -n .claude/hooks/session-start.sh && echo syntax-ok
syntax-ok
```

**フックの関数**（`warn` ・`run_capped` ・2 つの定数 ・`ensure_markdown_it` だけを取り出して `source`。`PYTHONUSERBASE` を空のディレクトリへ向け、`~/.local` の 4.2.0 を見えなくした＝apt の 3.0.0 が見える「入っているが版が違う」状態）：

```
--- before
3.0.0 /usr/lib/python3/dist-packages/markdown_it/__init__.py
pip 24.0
--- run 1 (版が違う 3.0.0 → 4.2.0)
session-start: installed markdown-it-py 4.2.0 via pip (前: 3.0.0。scripts/check-md-emphasis.sh の前提)
rc=0

real	0m5.802s
--- after
4.2.0 /tmp/claude-0/…/scratchpad/ubase/lib/python3.13/site-packages/markdown_it/__init__.py
pip 26.2.2
--- run 2 (idempotent)
rc=0

real	0m0.097s
```

**venv の中**（devContainer と同じ形。空の venv ＝markdown-it 無し ・ensurepip の pip 26.2.1）：

```
pip 26.2.1
ModuleNotFoundError: No module named 'markdown_it'
session-start: installed markdown-it-py 4.2.0 via pip (前: なし。scripts/check-md-emphasis.sh の前提)
rc=0
4.2.0 26.2.2 /tmp/claude-0/…/scratchpad/venv-empty
```

**Dockerfile の RUN と同じコマンドを scratchpad の venv で**（Docker のデーモンが無いため、ビルドそのものではない）：

```
Successfully installed pip-26.2.2
Successfully installed markdown-it-py-4.2.0 mdurl-0.1.2
RUN 相当: OK
--- PATH の先頭に venv を置いたとき
/tmp/claude-0/…/scratchpad/venv-test/bin/python3
4.2.0 26.2.2
--- hook (venv 内・版一致 → 何もしない)
rc=0
```

**`bash scripts/check-md-emphasis.sh`（既定モード）を版ごとに**：

```
renderer 4.2.0
exit=0
現在 49 行 / ベースライン 49 行

OK  ベースラインどおり(増加なし)

結果: 違反なし
=== apt 3.0.0
renderer 3.0.0
exit=1

NG  ベースラインから 426 行増加。今回書いた行に閉じない強調がある可能性が高い。
```

（3.0.0 では 475 行＝依頼の背景の「2.1.0 で 472 行」と同じ現象。本ブランチは束 4 を含まないので、版の違いは exit 3 ではなく「増加」の赤として出る）

### §8.5 devContainer で確かめること（開発者の手番＝再ビルドの後）

```
python3 -c 'import markdown_it; print(markdown_it.__version__)'   # → 4.2.0
command -v python3                                                # → /opt/venv/bin/python3
bash .devcontainer/verify-env.sh                                  # → markdown-it-py: 4.2.0 が ✓
bash scripts/check-md-emphasis.sh                                 # → 現在 49 行前後（472 行ではない）
bash scripts/check-md-emphasis.sh --self-test                     # → 合格
bash scripts/check-artifact-integrity.sh                          # → 違反なし
```

**結果（開発者が再ビルドして実施 ・2026-10-22。逐語。`verify-env.sh` ・`check-artifact-integrity.sh` は要所だけ抜いた）**：

```
node ➜ /workspaces/combomgr (claude/nifty-cannon-w4fnpa) $ python3 -c 'import markdown_it; print(markdown_it.__version__)'
4.2.0
$ command -v python3
/opt/venv/bin/python3
$ bash .devcontainer/verify-env.sh
  ✓ markdown-it-py: 4.2.0
（中略）
 すべてのチェックに合格しました (21/21)
$ bash scripts/check-md-emphasis.sh
対象 commit: `187539ca` / 対象 382 ファイル
現在 49 行 / ベースライン 49 行

OK  ベースラインどおり(増加なし)

結果: 違反なし
$ bash scripts/check-md-emphasis.sh --self-test
自己検査: 合格(陽性は赤・陰性は緑)
$ bash scripts/check-artifact-integrity.sh
対象 commit: `187539ca`
  検査 29 件 / ALLOW 除外 1 件
結果: 違反なし
```

- **1 回目の再ビルドは、ホストの作業ツリーが古いまま（`c9cb585a`）だった**ため、旧構成（apt の 2.1.0 ・`/usr/bin/python3`）で組まれた。そのときの `check-md-emphasis.sh` は「現在 475 行 / ベースライン 49 行」（426 行増の赤）。依頼の背景（2.1.0 で 472 行）と同じ現象を devContainer でも確かめた形になった。ホストで `git pull --ff-only` して `187539c` にしてから再ビルドしたのが上の結果である。
- pnpm は 10.11.0 のまま（§7.1 の件。本節の範囲外）。

### §8.6 Codex の派生物の同期

**不要。** `docs/human-notes/codex/README.md` §4：フックの実装は `.claude/hooks/*.sh` だけに置き、`.codex/hooks.json` から直接呼ぶ。§5 の同期トリガーのうち、フックに関わるのは「`settings.json` の hook 変更 → `.codex/hooks.json`」と「`.claude/hooks/*.sh` の入力形式や環境変数の変更 → 呼び出し互換性」の 2 行である。今回は関数の中身だけを変え、登録 ・入力（stdin）・読む環境変数は変えていない。

### §8.7 気づいたこと

- **devContainer の中の `pip` ・`python3` は venv のものになる**（PATH の先頭）。コンテナの中で手で `pip install` すると venv に入る。システムの Python は apt の管理のまま。
- **このクラウドのセッションには、D-1199 の確認で入れた apt の `python3-markdown-it 3.0.0` が残っている**（ユーザーのサイトの 4.2.0 が先に読まれるので実害はない。コンテナは使い捨て）。
- `scripts/devcontainer-supplychain-prompt.sh` は `ARG *_VERSION` を拾うので、次の調査プロンプトに `PIP_VERSION = 26.2.2` ・`MARKDOWN_IT_PY_VERSION = 4.2.0` が自動で載る。

---

## §9 CI の赤（security-vuln）への対応＝vite の勧告を期限つきで容認（設計卓の裁定 ・2026-10-23）

**事実**：PR の CI の job「vuln scan (govulncheck + pnpm audit)」の step「app-build-supplychain-check(CI mode)」が exit 2（＝WAIT）だった。開発者が渡した `vuln-scan.log`（2026-10-22 16:30）では、govulncheck の節は OK（`GO-2026-5932` は容認済み）で、除外の一覧に無く閾値（high）以上なのは **vite 6.4.3 の `GHSA-587h-7wmj-h5pm`**（launch-editor：Windows で `fs.existsSync()` の存在確認をすり抜けられる。範囲 `<=6.4.3`）の 1 件だけだった。**本 PR は `web/package.json` ・lockfile を変えていない**（前回の緑の後に勧告が増えた）。

**裁定**（設計卓 ・2026-10-23）：(b) ＝`scripts/vuln-exclusions.tsv` に、この ID だけを期限つきで容認する行を 1 行足す。理由＝launch-editor は開発サーバの問題で配布物に入らない ・開発は Linux の devContainer ・vite の更新は依存の凍結中（D-1193）。見直す契機＝M53-05 の受理（Node の依存の凍結の解除）の後に vite を 6.4.5 へ上げ、本行を外す。期限 2026-11-30。`GHSA-vfj7-8cjw-p6xm` の行は触らない（D-1204）。

### §9.1 足した行（`scripts/vuln-exclusions.tsv`。タブ区切り 7 列）

| 列 | 値 |
|---|---|
| id | `GHSA-587h-7wmj-h5pm` |
| ecosystem | `npm` |
| dependency | vite 6.4.3（開発依存。launch-editor は vite の dist に同梱） |
| severity | high |
| reason | launch-editor は開発サーバの機能（エディタで開く）で、配布物（Go embed の単一バイナリ）に入らない。問題は Windows 上の存在確認のすり抜けで、開発は Linux の devContainer で動かす。修正版（6.4.4 以上）への更新は依存の凍結中（D-1193）のため期限つきで容認（設計卓の裁定・2026-10-23） |
| revisit | 期限 2026-11-30。M53-05 の受理（Node の依存の凍結の解除）の後に vite を 6.4.5 へ上げて本行を外す |
| checked | 2026-10-23 |

- **一覧に期限の列は無い**（判定に使うのは 1 ・2 列目だけ）。期限は revisit の列に書いた。⇒ **期限が来ても検査は自動では赤にならない。** 外すのは人の手番（M53-05 の受理の後）。
- launch-editor は vite の `dist/node/chunks/` に同梱されていて、lockfile に独立したパッケージとしては現れない（`web/pnpm-lock.yaml` に `launch-editor` の行は無い）。vite は `web/package.json` の `devDependencies`。
- 裁定番号は、受けた連絡（D-1203 ・D-1204 ・D-1205）のどれが本件かを特定できなかったので、行には日付で書いた。
- `docs/process/rules-dependency-policy.md` の「容認している既知の勧告」の節は、「初期の 5 行」と「理由の逐語は TSV の各行」を書く形なので、本作業では触っていない。

### §9.2 確かめた結果（環境＝クラウドのセッション。逐語）

```
$ bash scripts/app-build-supplychain-check.sh --self-test
  [PASS] 6c CI: pnpm audit の出力が空 → ERROR (exit=1)
  [PASS] 7 CI: 一覧の書式の誤り → ERROR (exit=1)
self-test: 10 passed / 0 failed
```

```
$ bash scripts/app-build-supplychain-check.sh; echo "exit=$?"
アプリビルド前 サプライチェーン安全確認  (2026-10-23 15:42)
  WAIT 閾値(npm): high 以上 ／ Go: コードから呼ばれている勧告
  除外の一覧: scripts/vuln-exclusions.tsv (6 件)

=== 1. Go 依存の整合性 (go mod verify) ===
  OK: all modules verified

=== 2. Go 既知脆弱性 (govulncheck) ===
  実行エラー(exit 1。ネットワーク/FW で vuln.go.dev に到達できない可能性):
    | govulncheck: fetching vulnerabilities: Get "https://vuln.go.dev/index/modules.json.gz": Forbidden

=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
  検出した ID:
    - GHSA-337j-9hxr-rhxg [moderate] react-router → 除外の一覧で容認
    - GHSA-587h-7wmj-h5pm [high] vite → 除外の一覧で容認
    - GHSA-698v-4r3x-3vcv [moderate] vite launch-editor: escapeCmdArgs() omits % escaping on Windows
    - GHSA-9jrq-w75r-8gcw [low] vite Vite: Cross origin script execution through Vite custom middleware
    - GHSA-qxg6-89mg-rqv8 [moderate] @vitest/mocker Vitest: Code injection via unauthenticated manual mock registration
    - GHSA-r825-w8mm-5pxw [moderate] vite launch-editor: Editor CLI flag misinterpretation causing arbitrary command execution for some editors
    - GHSA-rj75-hqrm-r3gf [moderate] postcss-selector-parser → 除外の一覧で容認
    - GHSA-rq7h-c2jc-7f22 [moderate] vite Vite: Files outside `server.fs.allow` could be served when project paths match system paths on non-Windows machine
    - GHSA-wrjc-x8rr-h8h6 [moderate] react-router → 除外の一覧で容認
    - GHSA-xp26-3454-mjgp [moderate] @vitest/mocker Vitest: Windows backslash traversal bypasses the @vitest/mocker redirect allowlist fix
  除外の一覧に無いもの: critical=0 high=0 moderate=5 low=1
  詳細は: (cd web && pnpm audit) / 個別調査は pnpm why <pkg>

=== 4. 除外の一覧 (scripts/vuln-exclusions.tsv) ===
  除外した: GHSA-337j-9hxr-rhxg (npm)
  除外した: GHSA-587h-7wmj-h5pm (npm)
  除外した: GHSA-rj75-hqrm-r3gf (npm)
  一覧に在るが出ていない: GHSA-vfj7-8cjw-p6xm (npm) → 直った ・依存が外れた可能性。一覧の行を見直す
  除外した: GHSA-wrjc-x8rr-h8h6 (npm)
  未走査のため判定せず: GO-2026-5932 (go)

=== 総合判定 ===
CAUTION
  軽微な指摘またはスキップした検査があります。内容を確認の上で判断してください。
  ※ 本チェックは「既知 CVE + 整合性」の確認です。公開直後の速報的な侵害までは
    カバーしません。必要なら AI プロンプト版の併用を検討してください。
exit=0
exit=0
```

- **WAIT は外れた**（`除外の一覧に無いもの: critical=0 high=0`。総合判定 CAUTION ・exit 0）。
- **CAUTION になったのは手元の事情による。** govulncheck がクラウドのプロキシで止められて飛ばされたこと（§1.3）と、Moderate 以下の指摘が残ることの 2 つである。CI のモード（`APP_CHECK_CI=1`）は手元では govulncheck を回せず ERROR になるので、回していない。**CI の緑は開発者が確かめる**（govulncheck の節は前回の `vuln-scan.log` で OK だった）。
- 手元では `GHSA-vfj7-8cjw-p6xm`（braces）が「一覧に在るが出ていない」と出る。一方、CI の `vuln-scan.log`（2026-10-22）では検出され、容認されていた。**D-1204 に従い、その行は触っていない。**
- 残る Moderate 5 ・Low 1（vite 4 ・@vitest/mocker 2）は閾値の下で、判定を変えない。vite を 6.4.5 へ上げると、vite の 4 件も直る見込み（範囲がどれも `<=6.4.3`）。

---

## git diff --stat（`origin/main`（`a224371`）との差。作業 1 ・2 ・4 ・5 の全体）

```
 .devcontainer/Dockerfile                           |  18 +-
 .devcontainer/devcontainer.json                    |   2 +-
 .devcontainer/mobile-preview/devcontainer.json     |   4 +-
 .github/workflows/nightly-crossbuild.yml           |   4 +-
 .github/workflows/pr-checks.yml                    |   4 +-
 .github/workflows/release.yml                      |   2 +-
 .github/workflows/security-vuln.yml                |   2 +-
 AGENTS.md                                          |   2 +-
 DEVELOPMENT.md                                     |   4 +-
 ...261022-emudhra-node-update-completion-report.md | 353 +++++++++++++++++++++
 docs/progress/progress-log.md                      |   6 +
 go.mod                                             |   2 +-
 12 files changed, 390 insertions(+), 13 deletions(-)
```

（本報告の行数は、この節を書き込む前に取ったもの）

- `go.sum` ・`web/package.json` ・`web/pnpm-lock.yaml` ・`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` は 0 行（上の一覧に無い）。

*以上*
