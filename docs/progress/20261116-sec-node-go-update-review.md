# レビュー報告: セキュリティの版の更新——Node.js 22.23.5 ・Go 1.26.11

| 項目 | 内容 |
|---|---|
| 文書種別 | レビュー報告 |
| 日付 | 2026-11-16 |
| 対象 | commit `1de80fd`（親 `93952fe` との差分。11 ファイル ・+25 / −22） |
| 依頼 | 投入プロンプト `docs/handover/session-prompts/20261116-sec-node-22-23-5-go-1-26-11.md`（`D-1357`） |
| レビュアー | 独立したサブエージェント（製造のセッションの文脈を持たない。コードは変えていない） |
| 参考に見たもの | 完了報告 `docs/progress/20261116-sec-node-go-update-completion-report.md`（commit `0c5587f`。**本レビューの対象外**。照合のために読んだだけ） |

## §1 確かめたこと（レビュー側で打ったもの）

### §1.1 全数（取り残し）

`grep -rnI --exclude-dir=node_modules --exclude-dir=.git -e '1\.26\.10' -e '22\.23\.4' .` は 36 ファイルに当たった。全部を次のように分けた。

| 分類 | ファイル | 判定 |
|---|---|---|
| 生きた設定 ・写し | `go.mod` ・`.devcontainer/Dockerfile` ・`.devcontainer/devcontainer.json` ・`.devcontainer/mobile-preview/devcontainer.json` ・`.github/workflows/*.yml` ・`AGENTS.md` ・`DEVELOPMENT.md` ・`docs/process/dependency-pin-ops.md` | **旧い版は値として残っていない**。残る当たりは経緯の注記（`pr-checks.yml:452-453` ・`Dockerfile:19` ・`AGENTS.md:45` ・`dependency-pin-ops.md:6,56`）だけで、正しい |
| 変えてはいけない所 | `docs/design/01-tech-stack.md`（120 ・137 ・145 ・159 ・160 ・165 行ほか）・`docs/handover/followup-backlog.md` ・`docs/process/parallel-board.md` | 差分 0 行。`DES-001` は設計卓が CHANGE で直す（完了報告 §10 に原稿があり、上の行を網羅している） |
| 歴史の記録 | `docs/progress/**`（完了報告 ・レビュー ・RESEARCH ・`progress-log.md` ・`progress-summary.md`）・`docs/change-notes/**` ・`docs/handover/session-prompts/**`（`README.md` の索引を含む）・`docs/handover/design-reports/**` ・`docs/audits/**` ・`docs/instructions/**` ・`docs/handover/change-number-registry.md` | 直さないのが正しい |

ほかの形も探した。

- `go-version` は全部 `go-version-file: go.mod`（`pr-checks.yml:157,295,388` ・`nightly-crossbuild.yml:190,326` ・`release.yml:255` ・`security-vuln.yml:83`）⇒ 直すべき直書きの版は無い。
- `node-version` は 5 か所とも `22.23.5`（`pr-checks.yml:457` ・`nightly-crossbuild.yml:198,345` ・`release.yml:265` ・`security-vuln.yml:95`）。
- `.nvmrc` は無い。`web/package.json` に `engines` は無い（`packageManager` だけ）。
- `scripts/` ・`.claude/` ・`.codex/` ・`.agents/` ・`Makefile` に `22.23` ・`1.26.1x` の直書きは無い。`scripts/devcontainer-supplychain-prompt.sh` は Dockerfile の ARG を実行時に読むため、直す所は無い。
- 生きた文書（`README*` ・`CONTRIBUTING*` ・`SECURITY.md` ・`SUPPORT.md` ・`docs/usermanual/` ・`docs/process/` ・`docs/handover/*.md` ・`web/CLAUDE.md`）で、ほかに旧い版を書いている所は無い（`remote-ops.md:50` は `Go 1.26.x` ＝版の範囲なので直さなくてよい）。
- `go.mod` の差分は `toolchain` 行だけ（`go 1.26.4` は不変）。

**⇒ 取り残しは無い。**

### §1.2 Node の SHA-256

```
$ curl -sS https://nodejs.org/dist/v22.23.5/SHASUMS256.txt | grep 'linux-x64.tar.xz'
cdeb8670a0c81f51b4dc4ac61919f9b1ad917b304bf8221eb939570663d240f8  node-v22.23.5-linux-x64.tar.xz
```

`.devcontainer/Dockerfile:22` の `ARG NODE_SHA256` と**一致する**。旧い値（`1805bcd3…e9ce`）は 22.23.4 の行と一致しており、差し替えの前後どちらも取り違えは無い。

### §1.3 CI の Go のキャッシュの鍵

`hashFiles('go.sum')` → `hashFiles('go.mod', 'go.sum')` の判断を、次の点で見た。

| 観点 | 結果 |
|---|---|
| 理由は正しいか | **正しい**。`toolchain` 行だけを上げると `go.sum` は動かず、鍵が既存のキャッシュと完全一致する。`actions/cache` は完全一致のとき保存しないため、1.26.10 で作ったキャッシュを復元し続ける。Go のビルドキャッシュの項目はコンパイラの版を鍵に含むので、**誤ったものが使われることは無い**（正しさの問題ではなく、毎回冷えたビルドになる性能の問題）。コメントの「新しい Go では使えない」はこの意味で正しい |
| 保存と復元の鍵が揃っているか | 揃っている。`pr-checks.yml` の 3 か所（`go-vet-build` の restore 専用 `:174` ・`go-test` の保存つき `:306` ・debug の restore 専用 `:398`）が同じ式。`go-vet-build` は `go-test` より前に走る（`go-test` が `needs: go-vet-build`）ので、新しい鍵での初回は restore-keys の前方一致で旧いキャッシュを拾い、`go-test` が新しい鍵で保存する。2 回目からは完全一致する |
| restore-keys | `${{ runner.os }}-go-` のまま ⇒ 前方一致で旧い鍵も拾える。壊れない |
| 漏れたワークフロー | 無い。`release.yml:256` と `security-vuln.yml:85` は `cache: false` で `actions/cache` を使わない。`nightly-crossbuild.yml:188` の `setup-go`（e2e の外の job）は内蔵のキャッシュを使っており、その鍵は setup-go 自身が Go の版を含めて作るので直す必要は無い。`nightly-crossbuild.yml:336` は直してある |
| 構文 | `hashFiles` に複数の引数を渡す形は正しい。4 本のワークフローを YAML として読み込めることを確かめた（`python3 -c 'yaml.safe_load(...)'`） |

**⇒ 正当で安全である。** 細かい点は §2 の L-1 ・L-2 ・L-3。

### §1.4 そのほか

- devContainer の 2 つの JSON は（`//` のコメントを除けば）JSON として読み込める。
- Dockerfile の Node の段（`:184-188`）は `sha256sum -c` と `test "$(node --version)" = "v${NODE_VERSION}"` で版とハッシュの両方を確かめる形のまま。ARG の 2 つを揃えて変えてある。
- `bash scripts/check-artifact-integrity.sh` は EXIT=0（違反なし）。
- 脆弱性の検査の除外の一覧に `GO-2026-6859` ・`CVE-2026-97054` は足されていない（followup の注記どおり）。

## §2 指摘

### L-1 キャッシュの鍵の前置きのコメントが古いまま

- **重要度**: 低
- **場所**: `.github/workflows/pr-checks.yml:162-163`
- **内容**: 「推測: キャッシュキーは go.sum のハッシュで作った。go.sum が動かない限り同じキャッシュを再利用する」が残っている。すぐ下の `:164-165` に 2026-11-16 の注記を足してあるので誤読はしにくいが、前置きの文は今の鍵と違う。
- **根拠**: `:174` の鍵は `hashFiles('go.mod', 'go.sum')`。
- **提案**: 前置きを「`go.mod` と `go.sum` のハッシュで作った。どちらも動かない限り…」へ直すか、前置きの末尾に「（2026-11-16 から `go.mod` も）」と足す。

### L-2 nightly の鍵の変更に理由の注記が無い ・鍵が `pr-checks` の `go-test` と同じ

- **重要度**: 低
- **場所**: `.github/workflows/nightly-crossbuild.yml:331-337`
- **内容**: (1) `pr-checks.yml` には理由のコメントがあるが、nightly の同じ変更には無い。(2) nightly の e2e の job と `pr-checks` の `go-test` は、どちらも `Linux-go-<hash>` という**同じ鍵**で保存する（前からある形で、本 commit が入れたものではない）。中身は違う（e2e は `-tags=debug` のビルド、go-test はテストのビルド）。先に保存した側が勝ち、後の側は完全一致で保存しない。鍵を変えたことで「どちらが先に保存するか」がもう一度決まり直す。
- **根拠**: main への push で `pr-checks` が先に走るのがふつうなので、実害は出にくい（e2e は schedule ・workflow_dispatch で走る）。ただ、新しい鍵の初回が nightly の手動起動だった場合は、`go-test` が e2e のキャッシュを完全一致で受け取り、テストのビルドは冷えたままになる。
- **提案**: nightly にも 1 行の注記（`pr-checks.yml:164` を指す）を置く。鍵の共有は本 commit の範囲の外なので、直すなら followup の原稿（例＝nightly の鍵に `-e2e-` を挟む）にする。

### L-3 鍵が Go の版を間接にしか見ていない（別案の記録）

- **重要度**: 低
- **場所**: `.github/workflows/pr-checks.yml:174,306,398` ・`nightly-crossbuild.yml:336`
- **内容**: `go.mod` のハッシュは `toolchain` 行を通して Go の版を**間接に**見ている。実際に使う Go の版は `setup-go` の出力 `go-version` で直接取れる（例＝`key: ${{ runner.os }}-go-${{ steps.<id>.outputs.go-version }}-${{ hashFiles('go.sum') }}`）。こちらは `go.mod` の版と無関係な変更（依存の追加は `go.sum` も動くので結果は同じ）で鍵が変わらない一方、`setup-go` に `id` を付ける変更が 4 か所要る。完了報告 §1.3 は採った案の理由を書いているが、検討した別案が無い（`AGENTS.md` §9 共通原則 3）。また restore-keys で旧いキャッシュを拾ってから保存するため、初回の保存には 1.26.10 の項目も入る（Go が使われていない項目を 5 日で消すので、一時的に大きくなるだけ）。
- **根拠**: 今の案で正しく働く。どちらを採っても壊れない。
- **提案**: 今の案のままでよい。完了報告に「別案＝`setup-go` の `go-version` を鍵に入れる。採らなかった理由＝変える所が増える ・`go.mod` で足りる」の 1 行を足すと、共通原則 3 を満たす。

### L-4 devContainer の Go の tarball は、同じサーバの `.sha256` でしか照合していない（前からある形）

- **重要度**: 低
- **場所**: `.devcontainer/Dockerfile:141-146`（Go）と `:181`（Node の段のコメント）
- **内容**: Node の段は「同じサーバから取ったハッシュでは差し替えを検知できないため」ARG に固定した値で照合する、と書いている。一方 Go の段は `dl.google.com` から tarball と `.sha256` を両方取って照合しており、同じ理由が当てはまる。投入プロンプト #1-1 は Go についても「Dockerfile（版と SHA-256）」と書いているが、Go の SHA-256 の固定値は Dockerfile に無いので、変える所が存在しない。本 commit が入れた形ではなく（先例 1.26.10 も同じ）、この sandbox からは `dl.google.com` ・`go.dev` に届かないので値も取れない。完了報告 §11 F-2 が記録している。
- **根拠**: `grep -n 'GO_SHA\|sha256' .devcontainer/Dockerfile` に Go の固定値は無い。
- **提案**: 本 commit では直さない。Node と同じ形（`ARG GO_SHA256`）にするかは開発者の判断（Dockerfile の構造の変更で、値は開発者の環境で取る）。F-2 の原稿に「Node の段と形を揃える案」を添えるとよい。

### L-5 台帳 #2 の書き方が本文書のほかの行と少し違う ・状態の欄が古い日付のまま

- **重要度**: 低
- **場所**: `docs/process/dependency-pin-ops.md:56`
- **内容**: (1) 旧い記述を残すときの決まり文句は、本文書の §6 ほかでは「以下は前回の記述：」だが、#2 は「以下は 1.26.9 のときの記録：」と書いている。(2) 状態の欄は「運用中（2026-10-11・`M45-05` で実在を確認…）」のままで、本 commit で `toolchain` 行を実物で見たことが載っていない。版の行の更新漏れを直した注記（1.26.10 のとき直されなかった）は正確で、親 commit で `go1.26.9` だったことを確かめた。文書の版を 1.5.0 → **1.5.1** とした点（台帳の値の更新と注記だけで、規則は変えていない）と、最新の版だけを太字にする書き方は、本文書の慣行に合っている。
- **根拠**: `git show 93952fe:docs/process/dependency-pin-ops.md | sed -n 56p` は `go1.26.9`。
- **提案**: (1) は「以下は前回の記述：」へ揃えてもよい（意味は同じなので任意）。(2) 状態の欄の頭に「2026-11-16・`D-1357` で `go1.26.11` を確認」を足す。

### L-6 （対象外の参考）完了報告の行番号が 2 行ずれている

- **重要度**: 低
- **場所**: `docs/progress/20261116-sec-node-go-update-completion-report.md` §1.2 N3 ・§1.3（commit `0c5587f`）
- **内容**: `pr-checks.yml:455` ・`:451` ・`:172,304,396` と書いているが、`1de80fd` の実物は `:457` ・`:453` ・`:174,306,398`。`:164-165` に 2 行のコメントを足す前の行番号で書いたと見られる。
- **根拠**: `grep -n 'node-version\|hashFiles' .github/workflows/pr-checks.yml`。
- **提案**: 行番号を直す（報告はまだ受理前なので直してよい）。

## §3 観点ごとの所見

| 観点 | 評価 | 所見 |
|---|---|---|
| 1. 全数 | ◎ | 生きた設定 ・写しに旧い版の値は残っていない。歴史の記録 ・`docs/design/` ・followup ・ボードは手を付けていない |
| 2. 正しさ（Node の SHA-256） | ◎ | 公式の `SHASUMS256.txt` と一致 |
| 3. キャッシュの鍵 | ○ | 正当で安全。保存と復元の鍵も揃う。漏れたワークフローは無い。注記と別案の記録に小さな点（L-1〜L-3） |
| 4. `AGENTS.md` ・`DEVELOPMENT.md` ・`dependency-pin-ops.md` | ○ | 内容は正確で、経緯の書き足し方も先例（`D-1193`）と同じ。`AGENTS.md` §2 は「devContainer / CI は 1.26.11」と経緯の 1 段を足しただけで、節の番号にも触れていない。台帳 #2 の小さな点（L-5） |
| 5. CI ・devContainer ・リリースを壊すか | ◎ | 壊す所は見つからなかった。`setup-go` は全部 `go-version-file: go.mod` なので `toolchain` 行に従う。`setup-node` 5 か所は揃っている。`release.yml` はキャッシュを使わないので、鍵の変更の影響を受けない |

## §4 総評

版の更新そのもの（`toolchain` 行 ・devContainer の 3 ファイル ・`setup-node` 5 か所 ・写しの 3 文書）は**完全で正確**である。Node の SHA-256 は公式の一覧と一致し、歴史の記録と変えてはいけない 3 つの場所には手を付けていない。キャッシュの鍵の変更は、版だけを上げたときに保存が止まる問題への正しい手当てで、保存と復元の分担も壊していない。指摘はどれも注記 ・記録の書き方と、前からある形（L-2 の鍵の共有 ・L-4 の Go のハッシュの照合）の申し送りであり、**マージを止める指摘は無い**。

**件数**: 高 0 ／ 中 0 ／ 低 6（うち L-6 は対象外の完了報告への参考）
