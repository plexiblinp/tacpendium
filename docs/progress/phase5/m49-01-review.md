# M49-01 レビュー報告書

| 項目 | 内容 |
|------|------|
| 対象 | `M49-01`（版の正本: ビルド時にタグから版を埋め込む） |
| 着手基点 | `829f2b6` ／ レビュー時の HEAD `59d1001` |
| 指示書 | `docs/instructions/M49-01-version-single-source.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M49-01-review-checklist.md` v1.0.0 |
| 完了報告 | `docs/progress/M49-01-completion-report.md`（§7 ・§8 の索引行は後工程のプレースホルダ＝仕様どおり） |
| レビュー日 | 2026-10-01 |

## 総評

最重要ゲートは 3 つとも満たしている。(1) 版を渡したビルドは渡した値を名乗り、照合の段は食い違うと赤になる（破壊確認が貼られている）。(2) リンクの門は緑で、赤くなる 3 条件（G1〜G3）を保っている。(3) `/api/health` の形 ・二重起動の判定 ・画面は、版の値のほかは変わっていない。§9.4 の開発者決定（`0.0.0-dev` ／ package.json の欄を外す ／ make の引数 ／ linux 版を起動）は、どれも決定どおりに実装されている。既定値を Go 側の 1 か所だけに置き、`APP_VERSION` が空なら `-X` を付けない作りは、`E-76` に沿った良い設計である。

一方で、門には新しい穴が 1 つ開いた。本サブで Windows のレシピは 2 つの変数を `-ldflags` へ渡す形になったが、「`-ldflags` を 2 回書く」形は 2 つの門をどちらも緑のまま通り、配布 exe を CUI に戻すか、版を落とす（手元で実測した）。もう 1 つ、照合の段の期待値はビルドへ渡した値と同じ変数から取っている。このため、照合は「タグと一致するか」ではなく「make に渡した値が届いたか」を見る形になっている。どちらも今のコードは正しく動くので「高」ではなく「中」に置いた。撤回済みの記述がコード上に残っている箇所は見つからなかった。

## 設計準拠性レビュー結果

| # | 項目（チェックリスト節） | 評価 | 所見 |
|---|---|---|---|
| 1 | 版の変数（§1） | ◎ | `var Version = DefaultVersion`、`const DefaultVersion = "0.0.0-dev"`（空でない）。godoc は「ビルド時に `-X` で上書きする」「正本はタグ」「手で直さない」と書かれ、`const` にしない理由も添えてある。旧 godoc の「将来検討」は消えている。渡したとき ・渡さないときの両方を `TestBuiltBinaryReportsVersion` が見ており、レビュー担当が実走して緑を確認した（下の「確認したコマンド」） |
| 2 | Makefile（§2 前半） | ○ | 配布 3 レシピ（＋手元用の `build` ・`build-debug`）がすべて `-ldflags="…$(VERSION_LDFLAGS)…"` を渡す。`-H=windowsgui` は Windows だけのまま。破壊確認 D1〜D3 が貼られている。**ただし `-ldflags` を 2 回書く形を検出できない**（中-1） |
| 3 | リンクの門（§2 後半） | ○ | 門の読み方は変えていない。G1〜G3 の陽性対照を取り直して貼っている。`TestWindowsBuildIsGUISubsystem` はレビュー担当の実走でも緑。**ただし本サブで生まれたレシピの形（変数 2 つ）に対して、門の `strings.Contains` 判定は緩い**（中-1） |
| 4 | リリースの CI（§3） | ○ | 「版を決める」で `${GITHUB_REF_NAME#v}` を `GITHUB_ENV` に書き、`make build-all APP_VERSION=…` へ渡す。照合の段は SBOM ・attestation ・公開より前に置かれている。rc（`0.3.0-rc.1`）の実測あり。M43-06 の段（本文 ・`--changes`）には差分が無い。タグ名は `${{ }}` ではなく環境変数で受けているので、式の注入は起きない。**ただし照合の期待値がタグから独立していない**（中-2） |
| 5 | `web/package.json`（§4 前半） | ◎ | §9.4-2 (c) のとおり `"version"` の欄だけを外した。`"private": true` は残っている。`web/src` ・`vite.config.ts` ・`scripts/` に `npm_package_version` などの読み手は無い（grep で確認した） |
| 6 | 否定形確認（§4 後半） | ○ | 完了報告 §6 に走査コマンドと件数（413 行 ／ 115 行）があり、残したものには理由が付いている（N-5 の `instance_test.go`、`forward_compat_v010_test.go` ほか）。`docs/design/` と runbook の箇所は「設計伝達レポート §1 に書く」とされているが、同レポートはまだ無い（後工程。下の「不明」を参照） |
| 7 | テスト ・段 (ii)（§5） | ○ | 触った面は `internal/api/` と `web/` を含むため、E2E 全数が要る。基準 456 passed（前景）と終了時 456 passed がどちらも `EXIT=` 付きで貼られている。Go（debug ・非 debug）と Vitest も `EXIT=` と失敗件数がある。**ただし常設の検査 16 本は「すべて EXIT=0」の要約 1 文だけで、コマンドごとの出力が無い**（中-3） |
| 8 | Plan の承認の引用（§5） | ◎ | §9.4 の 3 点と §3.3-4 の回答が逐語で引かれている。(a) から (c) へ変わった経緯も書かれている |
| 9 | 触ってはならないもの（§6） | ◎ | `git diff --stat 829f2b6` で確認した。`docs/design/` ・`followup-backlog.md` ・`go.mod` ・`migrations/` ・runbook に差分は無い |
| 10 | 新規ファイルの deletions（`E-225`） | ◎ | 新規 4 本（`version_ldflags_test.go` ・`handler_test.go` ・`check-release-version.sh` ・完了報告）はどれも `+` だけ。deletions 13 行の出所は、すべて既存ファイルの書き換え行だった |
| 11 | 指示書 §2.1 の nightly ・pr-checks の確認 | △ | `nightly-crossbuild.yml:91` は引数なしで `make build-all` を呼ぶ（＝`0.0.0-dev` で組まれる）。`pr-checks.yml` は `go build ./...` だけを呼ぶ。どちらも実害は無いが、指示書が求めた「既定値で作られることを確かめる」が完了報告に書かれていない（中-4） |

### 確認したコマンド（レビュー担当が実走。作業ツリーは変えていない）

```
go test ./cmd/tacpendium/ -run 'TestMakefileRecipesPassVersion|TestBuiltBinaryReportsVersion|TestWindows' -count=1 -v
--- PASS: TestMakefileRecipesPassVersion (0.00s)
--- PASS: TestBuiltBinaryReportsVersion (2.35s)
    --- PASS: TestBuiltBinaryReportsVersion/版を渡したビルド (1.18s)
    --- PASS: TestBuiltBinaryReportsVersion/版を渡さないビルド (1.17s)
--- PASS: TestWindowsBuildIsGUISubsystem (1.88s)
ok  	github.com/plexiblinp/tacpendium/cmd/tacpendium	4.233s
EXIT=0

go test ./internal/api/health/ -count=1 -v
--- PASS: TestDefaultVersionIsNonEmptyDevVersion (0.00s)
--- PASS: TestHandlerResponseShape (0.00s)
ok  	github.com/plexiblinp/tacpendium/internal/api/health	0.004s

bash scripts/check-release-version.sh --self-test
（陰性 A ・B、陽性 C〜F の 6 行がすべて OK）
自己検査: 合格
EXIT=0

bash scripts/check-artifact-integrity.sh
OK  check-release-version.sh の自己検査が通る
結果: 違反なし
EXIT=0

git diff --stat 829f2b6 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/
 internal/api/health/handler.go      | 19 +++++++++++++++--
 internal/api/health/handler_test.go | 41 +++++++++++++++++++++++++++++++++++++
 web/package.json                    |  1 -
（空ではない ⇒ E2E 全数が要る面であり、完了報告は実際に回している）
```

中-1 の根拠として、`go build` に `-ldflags` を 2 回渡したときの振る舞いを一時ディレクトリで実測した（リポジトリのファイルには触れていない）。

```
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -ldflags="-H=windowsgui" -ldflags="-X github.com/plexiblinp/tacpendium/internal/api/health.Version=1.2.3" -o $D/a.exe ./cmd/tacpendium
subsystem 3        ← CUI。先の -H=windowsgui は後の -ldflags に上書きされた
has 1.2.3 True
```

## 設計準拠性以外の指摘事項

- **コーディング規約（`AGENTS.md` §4）**: 新しい公開識別子 `DefaultVersion` ・`Version` には godoc が付いている。テストの補助関数（`recipeBody` ・`healthVersionOf` ・`freeTCPPort`）にもコメントがある。エラーの wrap が要る本番コードは増えていない。問題なし。
- **セキュリティ**: タグ名は `${{ github.ref_name }}` ではなく環境変数 `GITHUB_REF_NAME` として受けており、YAML の式への注入は無い。ただし、その値は make 経由でレシピのシェル行（`-ldflags="… Version=<値>"`）へ文字列として展開される。git の ref 名には `$` ・`(` ・`` ` `` ・`"` ・`;` が使えるので、悪意のあるタグ名はレシピの中でシェルとして評価されうる。前段のタグ署名の検証（台帳の鍵が要る）を通る必要があるため、現実の危険は小さい（低-1）。
- **テストの所要時間**: `TestBuiltBinaryReportsVersion` は `go test ./...` のたびにバイナリを 2 回リンクして起動する（ウォーム時でおよそ 2〜3 秒）。`-short` で省けるようになっており、許容範囲である。`rules-work-map.md` §2.5 の「Go 全数 16.9 秒」は日付つきの計測値なので、失効した記述には当たらない。
- **依存**: 新規の依存は無い。`check-release-version.sh` は `python3` ・`jq` ・`curl` ・`tar` を使う（`ubuntu-24.04` のランナーには揃っている）。

## 推奨修正（優先度別）

- 高（M49完了前に修正必須）:
  - なし。撤回済み ・失効した記述がコード上に残っていないかを、`handler.go` の godoc、`Makefile` のコメント、`release.yml` のコメント、`rules-machine-checks.md` ・`rules-work-map.md` の行、`code-facts.md`、`docs/process/` の各所で走査した。該当は無かった。

- 中（M50着手と並行可）:
  - **中-1 レシピに `-ldflags` を 2 回書く形を、どちらの門も検出できない。** `cmd/tacpendium/windows_gui_link_test.go` の `assertRecipePassesLdflags` は、`$(WINDOWS_GUI_LDFLAGS)` と `-ldflags=` がレシピのどこかに在るかを `strings.Contains` で見るだけである。`version_ldflags_test.go:68` の `versionRefInLdflags` も、行のどこかに一致があれば通る。**再現手順**（作業ツリーを書き換える破壊確認なので、レビュー担当は実施していない）: `build-windows` の行を `-ldflags="$(WINDOWS_GUI_LDFLAGS)" -ldflags="$(VERSION_LDFLAGS)"` に書き換え、上の 3 テストを回す。予想は 3 本とも緑である。ところが上の実測のとおり、`go build` は後の `-ldflags` で前を上書きするので、配布 exe は CUI（黒窓）に戻る。順序を逆にすると、今度は Windows 版だけが `0.0.0-dev` を名乗り、linux しか起動しない照合の段も素通りする。本サブで Windows のレシピが「変数 2 つを 1 つの `-ldflags` へ渡す」形になったため、この書き損じが現実に起きうるようになった（指示書 §1.2-5「レシピの形を変えて門の読み方が合わなくなるなら、門も直し」の射程）。**修正案**: 両テストで、`go build` の行ごとに `-ldflags=` がちょうど 1 回だけ現れることを確かめる。Windows の行では、その 1 つの引用の中に `$(WINDOWS_GUI_LDFLAGS)` と `$(VERSION_LDFLAGS)` の両方が在ることを確かめる。そのうえで、上の 2 通りの陽性対照を貼る。
  - **中-2 照合の段の期待値が、ビルドへ渡した値と同じ変数から来ている。** `release.yml` の照合の段は `check-release-version.sh "$APP_VERSION"` を呼ぶ。`$APP_VERSION` は「版を決める」が `GITHUB_ENV` に書いた値で、`make build-all` に渡した値と同一である。このため、見ているのは「make に渡した値が配布物まで届いたか」であり、指示書 §1.2-3 ・§4.3 の「タグ（`v` を外したもの）と照合」ではない。たとえば「版を決める」の導き方を後で誤って直したり、dry-run の分岐がタグでも通るようにしてしまったりしても、照合の段は緑のままになる。**修正案**: タグのときは期待値をタグから独立に作る（`bash scripts/check-release-version.sh "${GITHUB_REF_NAME#v}"`。dry-run のときだけ `0.0.0-dryrun`）。あるいは、照合の段の中で `APP_VERSION == ${GITHUB_REF_NAME#v}` を先に確かめる。導き方が 2 か所になることが `E-76` に触れるかどうかは、取り込み担当の判断に委ねる。なお、照合の段のコメント（「タグと照合する」）は、どちらの直し方でも事実と一致するようになる。
  - **中-3 段 (ii) の常設の検査に、コマンドごとの出力が無い。** 完了報告 §5.6 は、16 本の名前を並べて「16 本すべて EXIT=0」と 1 文で書いているだけである。`rules-work-map.md` §2.4 の「コマンドごとの `EXIT=`」「緑とだけ書いて出力が無いものは確かめていないものとして扱う」に当たる。完了報告自身が「Phase D の後に回し直す」と書いているので、**回し直すときに 1 本ごとの `EXIT=` 行（情報提供型は件数の行も）をコードブロックで貼ること。**
  - **中-4 指示書 §2.1 の「nightly ・pr-checks が既定値で作られることを確かめる」が完了報告に無い。** 実態は、`nightly-crossbuild.yml:91` が引数なしの `make build-all`（＝`0.0.0-dev`）、`pr-checks.yml:117` が `go build ./...`（`-X` なし）であり、問題は無い。ただ、指示書が明示した確認項目なので、完了報告 §2 か §6 に 1 行で足すこと。

- 低（将来対応）:
  - **低-1 `APP_VERSION` の形を検証していない。** 中身はレシピのシェル行へ展開される（上の「セキュリティ」を参照）。「版を決める」の段で `^[0-9A-Za-z.+-]+$` のような許可文字の検査を置き、外れたら `::error::` で止めるとよい。SemVer として正しいかは `M49-02` の射程（N-2）なので、ここでは文字の種類だけを見る。
  - **低-2 自己検査の対照 D は、本番の経路が通る `v*` の門を通っていない。** `check-release-version.sh:200` の対照 D（「先頭の v を外し忘れた期待値」）は `check_version` を直接呼び、exit 1 を期待している。本番の入口では `v*` が 222〜225 行目で先に exit 2 で止まるので、この門は自己検査の対象に入っていない。対照のラベルが表す事故（v を外し忘れた）を守っているのは、実際には自己検査されていない門である。入口を通す対照（期待 exit 2）を 1 つ足すか、ラベルを「名乗る版と 1 文字違う期待値」のような中立のものへ改めるとよい。
  - **低-3 `TestMakefileRecipesPassVersion` が見るレシピは、テストに直書きした 5 本だけである。** 配布レシピが増えたとき（例えば linux arm64）は、テストを直し忘れても緑のままになる。`build-all:` の前提に並ぶターゲットから導けば、`D-886`（名前を列挙しない）と同じ形になる。
  - **低-4 使い方の表示が行番号に依存している。** `check-release-version.sh:215` の `sed -n '22,27p' "$0"` は、ヘッダに行を足すと表示がずれる。体裁の問題である。

### 不明

- 不明: 設計伝達レポート（指示書 §7.4。§1 に版の出所の as-built、runbook に書くべきこと、§4.5 で見つけた設計書の場所）は、レビューの時点では `docs/handover/design-reports/` に無い。後工程（Phase D）で作る前提と読んだので、指摘には入れていない。チェックリスト §4 ・§5 の該当項目は、レビュー担当からは判定できない。取り込みの後に、設計卓の受理の手番で確かめる必要がある。

## 良かった点

- **既定値の正本を 1 か所に寄せた**（`APP_VERSION` が空なら `-X` を付けない）。Makefile に既定値を写さず、「空のまま `-X` を付けると二重起動の判定が壊れる」理由もコメントに残してある。
- **`-X` の対象名を打ち間違えてもリンカは黙ってビルドを通すことを、破壊確認で実測した**（§5.3 の `Versoin`）。それを根拠に、文字列の照合ではなく「リンクして起動し、名乗らせる」テストを置いた。門の根拠を実測で示す姿勢が良い。
- **照合のスクリプトの自己検査が、比べる所だけでなく全経路を通る**（展開 → 起動 → 待機 → 片づけ）。代用の実行ファイルを使っているので速い。
- **初版のスクリプトが赤になった事実**（DB のパスの検証で起動前に終了した）を隠さず報告し、「黙って緑になる形ではない」ことの証拠に変えている。
- **dry-run に既定値と別の値（`0.0.0-dryrun`）を渡す工夫**により、タグの無い dry-run でも「渡した値が届いたか」を照合の段で確かめられる。
- 新規ファイルに deletions が無いことを、完了報告の側で `E-225` を名指して確かめている。
- タグ名を `${{ }}` ではなく環境変数で受けており、ワークフローの式への注入を避けている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 照合の段の CI 上での実走（タグの push ・`workflow_dispatch`）は行っていない（N-6）。Windows ・darwin の配布物が名乗る版は、レシピのテキストを読む門でしか担保されていない（中-1 を参照）。
- 中-1 の再現手順は作業ツリーを書き換えるため、レビュー担当は実施していない。根拠は、テストのコードを読んだ結果と、一時ディレクトリでの `go build` の実測である。

*以上*

## 取り込み結果（自動トリアージ）

（`/implement_plan_full` Phase C。製造担当が記入。取り込みのコミット＝`8b3aa7d`）

| ID | 優先度 | 採否 | 理由 ・対応 |
|---|---|---|---|
| 中-1 | 中 | **採用** | 指摘のとおり、`-ldflags` を 2 回書く形はどちらの門も緑で通る。`TestMakefileRecipesPassVersion` に「1 つの go build に `-ldflags` は 1 回だけ」を足し、Makefile の注記にも書いた。破壊確認 D4（`build-windows` を `-ldflags="$(WINDOWS_GUI_LDFLAGS)" -ldflags="$(VERSION_LDFLAGS)"` に分ける）で赤（`-ldflags が 2 回ある`）になることを確かめた。`windows_gui_link_test.go` 自体は変えていない（門の 3 条件は不変。版の門の側で塞いだ） |
| 中-2 | 中 | **採用** | 照合の段の期待値を、タグのときは `${GITHUB_REF_NAME#v}` から段の中で独立に作る形にした（dry-run はタグが無いので、渡した値を期待値にする）。手元の模擬（タグ `v0.3.1` ・渡した版 `0.3.0`）で EXIT=1、対照（`v0.3.0` ・`0.3.0`）で EXIT=0 |
| 中-3 | 中 | **採用** | Phase D の後に常設の検査を 1 本ずつ回し直し、コマンドごとの `EXIT=` を完了報告 §5.7 に貼る |
| 中-4 | 中 | **採用** | 完了報告 §5.6 に追記した（nightly は引数なしの `make build-all` なので `0.0.0-dev` で組まれる。pr-checks は `go build ./...` と `make check-windows` だけで、配布物を作らない）。コードの変更は無し |
| 低-1 | 低 | **採用** | 「版を決める」の段に、英数字と `. + -` 以外を含む値を `::error::` で止める検査を足した。模擬で `0.3.0";touch /tmp/x;"` は EXIT=1、`0.3.0+build.5` は EXIT=0 |
| 低-2 | 低 | **採用** | 自己検査に陽性対照 G（本番の入口を `bash "$0" v0.3.0 <archive>` で通し、exit 2 を期待する）を足した。自己検査は陰性 2 ・陽性 5 で合格 |
| 低-3 | 低 | **採用** | 配布レシピの一覧を `build-all` の前提から導く形にした（手元用の `build` ・`build-debug` だけを直書き）。破壊確認 D5（`build-all` に版を渡さない `build-linux-arm64` を足す）で赤 |
| 低-4 | 低 | **採用** | 使い方の表示を `usage()`（ヒアドキュメント）にした。引数なしは exit 2、`--help` は exit 0 |

- **「高」指摘の不採用**: **0 件**（「高」の指摘自体が 0 件）。
- **不明（設計伝達レポート）**: Phase D で `/design_handover_report` を作る。
- **再レビュー**: 行っていない（往復は初回 1 回）。取り込んだのはどれも局所的な変更で、それぞれ破壊確認か模擬で赤と緑を確かめたため、往復上限 2 回の範囲内で打ち切った。
