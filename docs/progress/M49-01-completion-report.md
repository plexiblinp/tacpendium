# M49-01 完了報告: 版の正本（ビルド時にタグから版を埋め込む）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M49-01-version-single-source.md` v1.0.0 |
| CHANGE | `CHANGE-259`（`DES-001` §4.4 ・`DES-002` §11.2 ・§11.3。**反映は設計卓**。as-built は §3 と設計伝達レポート §1） |
| 着手基点 | `829f2b6`（detached HEAD で始まったため、許可された動詞だけで作業ブランチ `claude/m49-01-version-single-source` を作り、コミットごとに `git branch -f` で進めた。引き継ぎ 1.2.0 の手順 −1 に従った） |
| 実施日 | 2026-10-01 |
| 型 | Go ・Makefile ・CI ・`scripts/` ・`web/package.json` ・`docs/process/`。**スキーマ変更なし ・マイグレ消費 0 ・`/api/health` の応答の形は不変** |

---

## 1. Plan の承認（§9.4 ほか）

Plan で §9.4 の 3 点と §3.3-4 を示し、開発者の回答を得た。回答の逐語は次のとおり。

- §9.4-1 既定値＝「**0.0.0-dev (推奨)**」
- §9.4-2 `web/package.json`＝最初の回答は「**欄を外すべきに思えるが、推奨案がそうではないのはなぜ？**」。製造が実査した事実（`version` を読む所は Go ・画面 ・`scripts/` ・CI のどこにも無い。`pnpm/action-setup` が読むのは `packageManager` だけ。`"private": true` あり。(a) では失効した 0.1.0 が残る）を示し、推しを (c) に改めて再質問した。回答＝「**(c) 欄を外す (推奨)**」。**⇒ 設計卓の暫定案 (a) とは違う形になった。** 理由は設計伝達レポート §1 に書く
- §9.4-3 手元のビルドの版の出所＝「**make の引数 (推奨)**」
- §3.3-4 照合の方法＝「**linux 版を起動 (推奨)**」。**⇒ `--version` 引数は足していない**（利用者に見える振る舞いは増えていない）

そのうえで計画全体（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認（HEAD `829f2b6` で実査）

1. **§1.2 の 5 行は HEAD でも成り立っていた。** `M43-06` は着地済みだった（`718f238`）。`release.yml` の並びは、段 1 署名 → 段 2 門 → 段 3 `make build-all` ・`build-release-archives.sh` → 段 4 SBOM → 段 5 attest → 段 6 本文 → 段 7 公開。`workflow_dispatch` は dry-run（`ref_type != tag`）として動く。
2. **`Version` を参照している所は 2 か所**（`cmd/tacpendium/main.go:542` の起動ログと、`internal/api/health/handler.go` の応答）。二重起動の判定（`instance.go:86`）は `body.Version != ""` を条件にしており、既定値は空でないので変わらない。画面（`SettingsHeaderInfo.tsx`）と `/health` は `/api/health` の値を表示するだけで、変えていない。
3. **配布物を作るレシピは 3 本**（`build-windows` ・`build-darwin` ・`build-linux`）。手元用に `build` ・`build-debug` がある。門（`windows_gui_link_test.go`）は `WINDOWS_GUI_LDFLAGS` の行を正規表現で読み、`build-windows` のレシピが `$(WINDOWS_GUI_LDFLAGS)` と `-ldflags=` を含むかを `strings.Contains` で見ている。**⇒ 版の変数を同じ `-ldflags="…"` の中に足すだけで済み、門の読み方は変えていない**（陽性対照は §5.2 で取り直した）。
4. **照合の段**＝Plan で開発者が選んだ「linux 版を起動して `/api/health` を読む」にした。
5. **rc のタグ**＝`v0.3.0-rc.1` を渡すと `0.3.0-rc.1` が埋め込まれる（§5.4 で実測）。
6. **E2E の基準値**は、手を入れる前に前景で回した（§5.1）。

## 3. 実装（as-built）

| 面 | as-built |
|---|---|
| **版の変数** | `internal/api/health/handler.go`: **`const DefaultVersion = "0.0.0-dev"` と `var Version = DefaultVersion`**。godoc に「ビルド時に `-X` で上書きする。正本はタグ。手で直さない。`web/package.json` も版を持たない」と、`const` にしない理由（`-X` は string の var にしか効かない）と、既定値を空にしない理由（二重起動の判定）を書いた |
| **Makefile**（変数名は推測で決めた） | `APP_VERSION ?=`（既定は空）と、**`VERSION_LDFLAGS = $(if $(strip $(APP_VERSION)),-X github.com/plexiblinp/tacpendium/internal/api/health.Version=$(strip $(APP_VERSION)))`**。**`APP_VERSION` が空なら `-X` を付けない。⇒ 既定値は Go 側の 1 か所だけに在る。** `build-windows` は `-ldflags="$(WINDOWS_GUI_LDFLAGS) $(VERSION_LDFLAGS)"`、`build-darwin` ・`build-linux` ・`build` ・`build-debug` は `-ldflags="$(VERSION_LDFLAGS)"`。**`-H=windowsgui` は Windows だけのまま** |
| **リリースの CI** | `release.yml` 段 3 に **「版を決める」** を足した。タグなら `${GITHUB_REF_NAME#v}`、dry-run なら `0.0.0-dryrun` を `APP_VERSION` として `$GITHUB_ENV` に書く。そのあと `make build-all APP_VERSION="$APP_VERSION"`。アーカイブを組んだ後、SBOM ・attestation ・公開より前に **「Gate — 配布物が名乗る版がタグと一致するか」** を置き、`bash scripts/check-release-version.sh "$APP_VERSION"` を呼ぶ。**M43-06 の段（本文 ・`--changes`）には触れていない** |
| **照合のスクリプト** | 新規 `scripts/check-release-version.sh <期待する版> [archive]`。linux のアーカイブ名と実行ファイル名を正本 `scripts/release-targets.sh` から引く。展開した実行ファイルを、展開先のフォルダの中の DB ・設定（不在）・空きポートで起動して `GET /api/health` の `version` を読み、比べる。不一致 ・応答前の終了 ・未応答は exit 1。期待値の先頭に `v` が残っているときは exit 2。配布ビルドが起動時にブラウザを開くのを防ぐため、`xdg-open` ・`x-www-browser` ・`www-browser` の何もしない版を `PATH` の先頭に置く。`--self-test` で陰性 2 ・陽性 4 の対照を持つ。対照は、応答を返すだけの代用の実行ファイルを入れた tar.gz で、展開 → 起動 → 読む → 比べる の全経路を通す |
| **`web/package.json`** | **`"version": "0.1.0"` の欄を外した**（§9.4-2 (c)）。`pnpm install --frozen-lockfile --offline` は EXIT=0 で、lockfile に差分は出ない |
| **検査の台帳** | `docs/process/rules-machine-checks.md` に行を足した。`docs/process/rules-work-map.md` のリリースの行と §2.2 の「リリース系の 4 本」を「5 本」にした（新スクリプトは期待値を引数に取るため、段 (ii) の全数には含めない） |

**変えていないもの**: `/api/health` の応答の形（2 キー）／ `instance.go` ／ 画面 ／ `docs/design/` ／ `docs/process/public-release-runbook.md` ／ `followup-backlog.md` ／ `go.mod` ／ README ／ スキーマ。`-s -w` も足していない（§1.3）。

## 4. 変更統計（`git diff --stat 829f2b6`。Phase A 終了時点）

```
 .github/workflows/release.yml          |  36 ++++-
 Makefile                               |  29 +++-
 cmd/tacpendium/version_ldflags_test.go | 180 +++++++++++++++++++++++++
 docs/process/rules-machine-checks.md   |   1 +
 docs/process/rules-work-map.md         |   4 +-
 internal/api/health/handler.go         |  19 ++-
 internal/api/health/handler_test.go    |  41 ++++++
 scripts/check-release-version.sh       | 236 +++++++++++++++++++++++++++++++++
 web/package.json                       |   1 -
 9 files changed, 534 insertions(+), 13 deletions(-)
```

**新規ファイルは 3 本**（`version_ldflags_test.go` ・`handler_test.go` ・`check-release-version.sh`）で、**どれも `+` だけ**だった（教訓 `E-225`。作る前に `ls` で同名が無いことを確かめた）。deletions の出所は `web/package.json` の 1 行、`rules-work-map.md` の書き換え 2 行、`handler.go` ・`Makefile` ・`release.yml` の書き換え行。

## 5. テスト ・破壊確認（逐語）

### 5.1 E2E の基準値（手を入れる前・前景）

```
make e2e > e2e-base.txt 2>&1; echo "EXIT=$?"
EXIT=0
  456 passed (8.1m)
```

### 5.2 リンクの門と、版を渡すレシピの門（破壊確認）

`Makefile` を壊し、テストを回し、保存しておいた写しで戻す、を 6 通り行った（最後に `cmp` で一致を確認）。

```
## D1: build-darwin から $(VERSION_LDFLAGS) を外す
EXIT=1
--- FAIL: TestMakefileRecipesPassVersion (0.00s)
    version_ldflags_test.go:65: build-darwin の go build が -ldflags="…" の中で $(VERSION_LDFLAGS) を渡していない:
## D2: build-linux で $(VERSION_LDFLAGS) を引用の外へ出す
EXIT=1
--- FAIL: TestMakefileRecipesPassVersion (0.00s)
    version_ldflags_test.go:65: build-linux の go build が -ldflags="…" の中で $(VERSION_LDFLAGS) を渡していない:
## D3: VERSION_LDFLAGS の -X 先を打ち間違える
EXIT=1
--- FAIL: TestMakefileRecipesPassVersion (0.00s)
    version_ldflags_test.go:55: VERSION_LDFLAGS が github.com/plexiblinp/tacpendium/internal/api/health.Version を -X していない: "$(if $(strip $(APP_VERSION)),-X github.com/plexiblinp/tacpendium/internal/api/health.Versoin=$(strip $(APP_VERSION)))"
## G1: WINDOWS_GUI_LDFLAGS から -H=windowsgui を落とす
EXIT=1
--- FAIL: TestWindowsBuildIsGUISubsystem (0.00s)
    windows_gui_link_test.go:48: Makefile の WINDOWS_GUI_LDFLAGS に -H=windowsgui が無い: ""
## G2: WINDOWS_GUI_LDFLAGS の行を消す
EXIT=1
--- FAIL: TestWindowsBuildIsGUISubsystem (0.00s)
    windows_gui_link_test.go:45: Makefile に WINDOWS_GUI_LDFLAGS の行が無い。⇒ 黒窓が復活する変更である
## G3: build-windows が $(WINDOWS_GUI_LDFLAGS) を渡さない
EXIT=1
--- FAIL: TestWindowsBuildIsGUISubsystem (1.44s)
    windows_gui_link_test.go:60: build-windows が $(WINDOWS_GUI_LDFLAGS) を渡していない。⇒ 配布 exe で黒窓が復活する。レシピ:
Makefile restored
```

**リンクの門が赤くなる 3 条件（G1 〜 G3）は、どれも保たれている。**

### 5.3 リンクしたバイナリが名乗る版（在る条件と無い条件）

`TestBuiltBinaryReportsVersion` は `-X …=9.9.9-test` を渡したビルドと、何も渡さないビルドを実際にリンクし、起動して `/api/health` を読む。どちらも緑だった（§5.6 の全数に含まれる）。破壊確認として、テストの中の `-X` 先をわざと `health.Versoin` に打ち間違えた。

```
21:const versionSymbol = "github.com/plexiblinp/tacpendium/internal/api/health.Versoin"
EXIT=1
--- FAIL: TestBuiltBinaryReportsVersion (2.70s)
    --- FAIL: TestBuiltBinaryReportsVersion/版を渡したビルド (1.44s)
        version_ldflags_test.go:120: /api/health の version = "0.0.0-dev", want "9.9.9-test"
FAIL
```

**⇒ リンカは存在しない `-X` 先を黙って無視する**（ビルドは通る）。文字列を照合するだけでは足りず、起動して読む門が要ることが実測で分かった。

### 5.4 照合の段（手元での再現。★公開リポでタグは打っていない）

`make build-all APP_VERSION=0.3.0` → `bash scripts/build-release-archives.sh`（どちらも EXIT=0）。レシピの実際の行は次のとおり。

```
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -tags=embed_web -ldflags="-H=windowsgui -X github.com/plexiblinp/tacpendium/internal/api/health.Version=0.3.0" -o dist/tacpendium-windows-amd64.exe ./cmd/tacpendium
GOOS=darwin GOARCH=arm64 CGO_ENABLED=0 go build -tags=embed_web -ldflags="-X github.com/plexiblinp/tacpendium/internal/api/health.Version=0.3.0" -o dist/tacpendium-darwin-arm64 ./cmd/tacpendium
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -tags=embed_web -ldflags="-X github.com/plexiblinp/tacpendium/internal/api/health.Version=0.3.0" -o dist/tacpendium-linux-amd64 ./cmd/tacpendium
```

一致（緑）と食い違い（赤）:

```
### expected=0.3.0
EXIT=0
検査するアーカイブ: dist/release/tacpendium-linux-amd64.tar.gz
起動: tacpendium-linux-amd64 (port=51817)
応答: {"status":"ok","version":"0.3.0"}
OK  配布物が名乗る版 = 0.3.0(期待 0.3.0)
### expected=0.3.1
EXIT=1
検査するアーカイブ: dist/release/tacpendium-linux-amd64.tar.gz
起動: tacpendium-linux-amd64 (port=37773)
応答: {"status":"ok","version":"0.3.0"}
NG  配布物が名乗る版 = '0.3.0'(期待 '0.3.1')
    ⇒ タグと配布物の版が食い違っています。make build-all に APP_VERSION が渡っているかを確かめてください。
```

rc のタグ相当（`make build-linux APP_VERSION=0.3.0-rc.1` で組み直した）と、版を渡し忘れたビルド:

```
### rc: make build-linux APP_VERSION=0.3.0-rc.1
build EXIT=0
archives EXIT=0
EXIT=0
検査するアーカイブ: dist/release/tacpendium-linux-amd64.tar.gz
起動: tacpendium-linux-amd64 (port=40041)
応答: {"status":"ok","version":"0.3.0-rc.1"}
OK  配布物が名乗る版 = 0.3.0-rc.1(期待 0.3.0-rc.1)
### 版を渡し忘れた: make build-linux(APP_VERSION 無し)→ 期待 0.3.0
build EXIT=0
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -tags=embed_web -ldflags="" -o dist/tacpendium-linux-amd64 ./cmd/tacpendium
archives EXIT=0
EXIT=1
検査するアーカイブ: dist/release/tacpendium-linux-amd64.tar.gz
起動: tacpendium-linux-amd64 (port=42605)
応答: {"status":"ok","version":"0.0.0-dev"}
NG  配布物が名乗る版 = '0.0.0-dev'(期待 '0.3.0')
    ⇒ タグと配布物の版が食い違っています。make build-all に APP_VERSION が渡っているかを確かめてください。
```

CI の「版を決める」段の `run:` を YAML から取り出し、`GITHUB_REF_TYPE` ・`GITHUB_REF_NAME` ・`GITHUB_ENV` を与えて手元で実行した:

```
build run = make build-all APP_VERSION="$APP_VERSION"
gate run = bash scripts/check-release-version.sh "$APP_VERSION"
埋め込む版: 0.3.0
EXIT=0 GITHUB_ENV: APP_VERSION=0.3.0
埋め込む版: 0.3.0-rc.1
EXIT=0 GITHUB_ENV: APP_VERSION=0.3.0-rc.1
埋め込む版: 0.0.0-dryrun
EXIT=0 GITHUB_ENV: APP_VERSION=0.0.0-dryrun
```

（タグ `v0.3.0` ／ タグ `v0.3.0-rc.1` ／ ブランチ `main` の dry-run の順）

スクリプトの自己検査:

```
OK  self-test: 陰性対照 A = 名乗る版が期待と一致(0.3.0) (期待 0 / 実際 0)
OK  self-test: 陰性対照 B = rc のタグでも一致(0.3.0-rc.1) (期待 0 / 実際 0)
OK  self-test: 陽性対照 C = 版が食い違う(期待 0.3.1) (期待 1 / 実際 1)
OK  self-test: 陽性対照 D = 先頭の v を外し忘れた期待値(v0.3.0) (期待 1 / 実際 1)
OK  self-test: 陽性対照 E = 名乗る版が空 (期待 1 / 実際 1)
OK  self-test: 陽性対照 F = 実行ファイルが応答の前に終了する (期待 1 / 実際 1)
自己検査: 合格
EXIT=0
```

**★初版のスクリプトは本物の配布物で赤になった。** DB を `/tmp/...` に置いたところ、`fatal: load config: config: invalid database.path "...": 絶対パスはアプリのデータディレクトリ、アプリ本体の在るフォルダ、または起動時のカレントディレクトリ配下のみ指定できます` で起動前に終了した。DB を展開したフォルダの中へ移して直した。**この誤りは赤（exit 1 ＋ 出力の全文）として表に出た**ので、照合の段が黙って緑になる形ではない。

### 5.5 手元での実走（§5）

`make build-linux APP_VERSION=0.3.0`（EXIT=0）。できた実行ファイルを作業用のフォルダへ写し、`TACPENDIUM_CONFIG_PATH` ・`TACPENDIUM_DB_PATH` ・`TACPENDIUM_PORT=47611` を与えて起動し、`curl -fsS http://127.0.0.1:47611/api/health` を打った。

```
{"status":"ok","version":"0.3.0"}
```

起動ログ（`logs/tacpendium.log`）の該当行:

```
{"time":"2026-10-01T02:54:53.656294384Z","level":"INFO","source":{"function":"main.runOnce","file":"/home/user/combomgr/cmd/tacpendium/main.go","line":541},"msg":"server starting","version":"0.3.0","mode":"local","addr":"127.0.0.1:47611","port":47611,"allowed_origins":["http://localhost:47611","http://127.0.0.1:47611"]}
```

### 5.6 段 (ii)（Phase A 終了時点）

触った面は API（`internal/api/health`）・`web/` ・`cmd/` ・Makefile ・CI ・`scripts/`。**⇒ E2E 全数を回した。**

```
make test-go-debug > go.txt 2>&1; echo "go-debug EXIT=$?"   → go-debug EXIT=0
grep -cE "^--- FAIL" go.txt                                  → 0
grep -cE "^ok" go.txt                                        → 67
make test-go > go-nd.txt 2>&1; echo "go EXIT=$?"             → go EXIT=0
grep -cE "^--- FAIL" go-nd.txt                               → 0
grep -cE "^ok" go-nd.txt                                     → 66
make test-web > web.txt 2>&1; echo "web EXIT=$?"             → web EXIT=0
  Test Files  252 passed (252)
      Tests  3315 passed (3315)
make e2e > e2e.txt 2>&1; echo "e2e EXIT=$?"                  → e2e EXIT=0
grep -cE "^\s+✘" e2e.txt                                     → 0
  456 passed (7.9m)
```

**E2E は基準値（456 passed）と同数。**

常設の検査（`rules-machine-checks.md` の表から、リリース系 5 本を除いた全数）は、1 本目に `check-artifact-integrity.sh` を回した。結果は 16 本すべて EXIT=0 だった。`check-artifact-integrity.sh` は新スクリプトについて「`OK  check-release-version.sh の自己検査が通る`」を出した。対象は `check-artifact-integrity` ・`check-stop-discipline` ・`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-instruction-format` ・`check-doc-refs` ・`check-browser-storage-keys` ・`check-third-party-attribution` ・`check-enum-sync` ・`check-import-order` ・`check-md-emphasis` ・`check-derived-docs` ・`check-doc-inventory` ・`check-migration-license` ・`check-public-snapshot` ・`check-followup-backlog` の 16 本。**★この結果は本報告を書く前のものである。報告を入力に取る検査は Phase D の後に回し直す（§8）。**

リリース系（`rm -rf dist; make release-archives APP_VERSION=0.3.0` → EXIT=0 のあと）:

```
check-release-archive.sh EXIT=0
check-release-extraneous.sh EXIT=0
check-manual-images.sh EXIT=0
check-dist-readme.sh EXIT=0
check-release-version.sh 0.3.0 EXIT=0
```

### 5.6.1 nightly ・pr-checks が既定値で組まれること（指示書 §2.1。レビュー 中-4）

- `nightly-crossbuild.yml:91` は引数なしで `make build-all` を呼ぶ。`APP_VERSION` が空なので `-X` は付かず、**`0.0.0-dev`** で組まれる。nightly の artifact は配布物ではない（`CHANGE-129`）ので、これで足りる。
- `pr-checks.yml` は `go build ./...`（`:117`）と `make check-windows`（`:139`）しか呼ばない。どちらも配布物を作らず、`-X` も付かない（**`0.0.0-dev`**）。
- **どちらのワークフローも変えていない。**

### 5.7 取り込み（Phase C）の破壊確認と模擬（逐語）

保存しておいた写しで `Makefile` を壊して戻した（最後に `cmp` で一致を確認）:

```
## D4: build-windows の -ldflags を 2 回に分ける(GUI が先＝黒窓に戻る形)
EXIT=1
--- FAIL: TestMakefileRecipesPassVersion (0.00s)
    version_ldflags_test.go:88: build-windows の go build に -ldflags が 2 回ある(1 回にまとめること。後の指定が前を上書きする):
## D5: build-all に版を渡さない配布レシピを足す
EXIT=1
--- FAIL: TestMakefileRecipesPassVersion (0.00s)
    version_ldflags_test.go:80: build-linux-arm64 の go build が -ldflags="…" の中で $(VERSION_LDFLAGS) を渡していない:
    version_ldflags_test.go:88: build-linux-arm64 の go build に -ldflags が 0 回ある(1 回にまとめること。後の指定が前を上書きする):
Makefile restored
```

D4 では `TestWindowsBuildIsGUISubsystem` は緑のままだった。その穴を版の門の側で塞いだ、ということである。

`release.yml` の 2 つの段の `run:` を YAML から取り出し、手元で模擬した:

```
## 低-1: 使えない文字を含むタグ
::error::版に使えない文字があります: '0.3.0";touch /tmp/x;"'(使えるのは英数字と . + - だけ)
EXIT=1 GITHUB_ENV: ''
埋め込む版: 0.3.0+build.5
EXIT=0 GITHUB_ENV: 'APP_VERSION=0.3.0+build.5'
## 中-2: 導き方を誤って 0.3.0 を渡したが、タグは v0.3.1(dist は 0.3.0 で組んだもの)
期待する版: 0.3.1(ref=v0.3.1 / ビルドへ渡した版=0.3.0)
検査するアーカイブ: dist/release/tacpendium-linux-amd64.tar.gz
起動: tacpendium-linux-amd64 (port=60163)
応答: {"status":"ok","version":"0.3.0"}
NG  配布物が名乗る版 = '0.3.0'(期待 '0.3.1')
    ⇒ タグと配布物の版が食い違っています。make build-all に APP_VERSION が渡っているかを確かめてください。
EXIT=1
## 中-2 対照: タグ v0.3.0 ・渡した版 0.3.0
応答: {"status":"ok","version":"0.3.0"}
OK  配布物が名乗る版 = 0.3.0(期待 0.3.0)
EXIT=0
```

自己検査（対照 G を足した後）:

```
OK  self-test: 陰性対照 A = 名乗る版が期待と一致(0.3.0) (期待 0 / 実際 0)
OK  self-test: 陰性対照 B = rc のタグでも一致(0.3.0-rc.1) (期待 0 / 実際 0)
OK  self-test: 陽性対照 C = 版が食い違う(期待 0.3.1) (期待 1 / 実際 1)
OK  self-test: 陽性対照 D = 先頭の v を外し忘れた期待値(v0.3.0) (期待 1 / 実際 1)
OK  self-test: 陽性対照 E = 名乗る版が空 (期待 1 / 実際 1)
OK  self-test: 陽性対照 F = 実行ファイルが応答の前に終了する (期待 1 / 実際 1)
OK  self-test: 陽性対照 G = 入口で v 付きの期待値を止める (期待 2 / 実際 2)
自己検査: 合格
EXIT=0
```

### 5.8 段 (ii)（取り込み後。§5.6 の記録をこれで差し替える）

取り込みで触ったのは `cmd/` のテスト ・`Makefile` ・`scripts/` ・`release.yml` ・`docs/process/` である。`web/` と API には触れていない:

```
git diff --stat 59d1001 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/
（出力なし）
```

**⇒ E2E 全数は §5.6 の結果（取り込みの前の HEAD `59d1001` で `456 passed`、EXIT=0）がそのまま当たる。**

```
make test-go-debug > go2.txt 2>&1; echo "go-debug EXIT=$?"   → go-debug EXIT=0
grep -cE "^--- FAIL" go2.txt                                  → 0
grep -cE "^ok" go2.txt                                        → 67
make test-go > go2nd.txt 2>&1; echo "go EXIT=$?"             → go EXIT=0
grep -cE "^--- FAIL" go2nd.txt                               → 0
grep -cE "^ok" go2nd.txt                                     → 66
make test-web > web2.txt 2>&1; echo "web EXIT=$?"            → web EXIT=0
  Test Files  252 passed (252)
      Tests  3315 passed (3315)
```

常設の検査は、Phase D（本報告と `progress-log` を書き終えた後）に 1 本ずつ回し直し、§10 に貼る。

## 6. 否定形確認（§4.5）

**撤回した前提**＝「アプリの版は `handler.go` の定数を手で直す」。

- **`0.1.0` の全数**: `git grep -n -I -F '0.1.0' -- ':!web/pnpm-lock.yaml' ':!go.sum' > scan-010.txt; wc -l` → **413 行**。走査は `--include` で絞っていない。
  - **コード ・設定**: `cmd/tacpendium/instance_test.go` の 2 行は**残す**（疑似サーバの応答で、定数とは結ばれていない＝N-5）。`internal/infra/migration/forward_compat_v010_test.go` は**残す**（「v0.1.0 で配布した DB」という歴史的な版を指し、アプリの版の定数とは無関係）。`.github/allowed_signers:27` は**残す**（`git tag -s v0.1.0` はタグの打ち方の例）。`scripts/sync-public-snapshot.ps1:7` は**残す**（初回公開の記録）。
  - **README ・`README.txt` ・`dist-readme.txt` ・`SECURITY.md`**: どれも公開済みの 0.1.0 の記録（更新履歴 ・実例 ・監査日）。**残す**（README は人が書く＝§1.3）。
  - **`docs/` の残り**: 大半は歴史記録（`docs/progress/` ・ボード ・指示書のアーカイブ）。**残す**（`D-274` (3)）。
- **版の手順の記述**: `git grep -n -I -E 'health/handler\.go|health\.Version|const Version|ビルド時上書き|-ldflags|ldflags|package\.json.{0,20}version|"version": "0\.1\.0"'` → **115 行**。歴史記録の置き場を除くと、残っていたのは本サブで書いた行と、次の 3 か所だけだった。
  - `docs/design/supp-001-detailed-design.md:995`: リンクの門の記述。**今も正しい**（門は変えていない）
  - `docs/handover/code-facts.md:538`: `Response` の 2 フィールド。**今も正しい**（派生資料。再生成は設計卓）
  - `docs/process/20260923-phase5-sorting-first-pass.md:819`: `dist-binary-ldflags-strip-not-applied` の仕分けの記録。**残す**
- **旧 godoc**（「M1 では固定文字列、ビルド時上書き対応は将来検討」）は本サブで置き換えた。
- **`docs/process/public-release-runbook.md`**: **「`handler.go` を手で直す」手順はもともと書かれていなかった**（だから 0.2.0 が 0.1.0 を名乗った）。**直していない。** 書き足すべきこと（版はタグだけで決まる ・照合の段 ・rc と本番のバイナリが版の値だけ違うこと）は設計伝達レポート §1 に書く。
- **`docs/design/`**: `DES-001` の配布ビルドの節（`01-tech-stack.md` の「`make build-windows` だけが `-H=windowsgui` を渡す」）は**今も正しい**が、版を `-X` で渡すことはまだ書かれていない。`DES-002` §11.2 ・§11.3 にも版の正本と照合の契約が無い。**直していない**（`CHANGE-259` の反映は設計卓）。

## 7. レビューと取り込み

- **レビュー報告**: `docs/progress/m49-01-review.md`（fresh subagent。往復 1 回）
- **指摘**: 高 0 ／ 中 4 ／ 低 4 の計 8 件。**8 件すべてを採用した。**「高」の不採用は 0 件（「高」の指摘自体が 0 件）。採否と理由は報告書末尾の「取り込み結果（自動トリアージ）」にある
- **取り込みのコミット**: `8b3aa7d`
  - 中-1: `-ldflags` は 1 回だけ
  - 中-2: 照合の期待値をタグから独立に作る
  - 低-1: 版に使える文字を限る
  - 低-2: 自己検査の対照 G
  - 低-3: 配布レシピを `build-all` から導く
  - 低-4: 使い方の表示
- **中-3**（常設の検査の出力）と**中-4**（nightly ・pr-checks の確認）は報告への追記で対応した（§10 ・§5.6.1）
- **再レビュー**: 行っていない。取り込んだ変更はどれも局所的で、破壊確認か模擬で赤と緑を確かめたため

## 8. 併せて更新が要るもの

（Phase D の後に記入した）

- **消費した番号**: CHANGE 番号の消費なし（`CHANGE-259` は設計卓が起票時に消費済み）。マイグレ消費 0。
- **番号の写し先**: なし。
- **`docs/progress/progress-log.md` の索引行**: **追記済み**（`### M49-01: 版の正本…（2026-10-01）`。直後の `check-progress-log-index.sh` は EXIT=0。§10 で回し直した）
- **設計伝達レポート**: **作成済み**（`docs/handover/design-reports/20261001-m49-01-design-exceptions.md`）
- **版を上げた文書の参照元**: `rules-machine-checks.md` ・`rules-work-map.md` は行を足しただけで、文書の版数は上げていない（どちらも自由改訂の運用文書）。
- **設計卓が受理の手番で行うもの**（製造は行わない）: `CHANGE-259` の反映（`DES-001` §4.4 ・`DES-002` §11.2 ・§11.3。`SUPP-001` §5.2 は門の読み方を変えていないので対象外の見込み）／ runbook ／ followup `app-version-single-source` を閉じる ／ `docs-map.md` ・`code-facts.md` の再生成。

## 9. 推測で決めたこと

- **名前**（§9.2）: `APP_VERSION` ・`VERSION_LDFLAGS` ・`DefaultVersion` ・`check-release-version.sh` ・テストの名前。**推測で決めた。** `VERSION` ではなく `APP_VERSION` にしたのは、環境変数として `VERSION` を持つ CI や端末がありうるためである（Make の `?=` は環境変数を拾う）。
- **dry-run の版 `0.0.0-dryrun`**: 既定値 `0.0.0-dev` と別の値にした。dry-run でも「渡した値が届いたか」を照合の段で確かめられるようにするため。
- **`build` ・`build-debug` にも版を通した**: 手元用だが、版の出所を 1 つの形に揃えた。値を渡さなければ従来どおり（既定値）。

## 10. 常設の検査（完了報告 ・`progress-log` ・設計伝達レポートを書き終えた後に回し直したもの。レビュー 中-3）

コマンドの形は `bash scripts/<検査> > fin-<検査>.txt 2>&1; echo "<検査> EXIT=$?"`。出力の最終行も添える。

```
check-artifact-integrity.sh EXIT=0          → 結果: 違反なし
check-stop-discipline.sh EXIT=0             → 結果: 違反なし
check-progress-log-index.sh EXIT=0          → 結果: 違反なし
check-completion-report-md-emphasis.sh EXIT=0 → 結果: 違反なし
check-instruction-format.sh EXIT=0          → 結果: 違反なし
check-doc-refs.sh EXIT=0                    → 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
check-browser-storage-keys.sh EXIT=0        → 結果: 違反なし
check-third-party-attribution.sh EXIT=0     → 結果: 違反なし
check-enum-sync.sh EXIT=0                   → 結果: ベースラインから 1 件増加。新規に追加した列挙値が web/src/constants を経由していない可能性がある。
check-import-order.sh EXIT=0                → 結果: 違反なし
check-md-emphasis.sh EXIT=0                 → 結果: 違反なし
check-derived-docs.sh EXIT=0                → (情報提供型・常に exit 0)
check-doc-inventory.sh EXIT=0               → (情報提供型・常に exit 0)
check-migration-license.sh EXIT=0           → 結果: 違反なし
check-public-snapshot.sh EXIT=0             → 結果: 違反なし
check-followup-backlog.sh EXIT=0            → (情報提供型)
```

- **`check-enum-sync.sh` の「1 件増加」は本サブ由来ではない。** 同検査の走査対象は `internal/model/` と `web/src/` である（`scripts/check-enum-sync.sh:36-37`）。`git diff --stat 829f2b6 -- web/src internal/model` は空だった。同じ「1 件増加」は Phase A の時点（§5.6）でも出ていた（警告型で EXIT=0）。
- この手番で `docs/progress/` に新しく作った報告（本報告 ・`m49-01-review.md`）は、`check-md-emphasis.sh` のファイル引数モードで下に記録する。

```
bash scripts/check-md-emphasis.sh docs/progress/M49-01-completion-report.md docs/progress/m49-01-review.md docs/handover/design-reports/20261001-m49-01-design-exceptions.md; echo "EXIT=$?"
検出: 0 行(ファイル指定のためベースライン比較を行わない)
EXIT=0
```
