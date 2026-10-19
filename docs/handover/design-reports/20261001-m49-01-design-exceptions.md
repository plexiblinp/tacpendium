# 設計伝達レポート（例外レポート） — `M49-01`（版の正本: ビルド時にタグから版を埋め込む）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-01。`/ipf M49-01` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M49-01-version-single-source.md` v1.0.0 |
| 実装コミット | ブランチ `claude/m49-01-version-single-source`、着手基点 `829f2b6`。コミットは順に次のとおり。`1b5c1d1` Go ・Makefile ・package.json ／ `f588741` release.yml ・照合スクリプト ／ `59d1001` 完了報告 ／ `8b3aa7d` レビュー取り込み ／ 以降、完了報告 ・索引行 ・本レポート。セッションが detached HEAD で始まったため、`git branch` で作り、コミットごとに `git branch -f` で進めた |
| 関連 | 完了報告 `docs/progress/M49-01-completion-report.md` ／ レビュー `docs/progress/m49-01-review.md` ／ `docs/change-notes/CHANGE-259-notification.md` |
| レビュー集計 | 高 0 / 中 4 / 低 4 ＝ 全 8 件。採用 8 / 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0（`CHANGE-259` は起票済み。as-built は §1-1）／ マイグレ 0 本 ／ 新規依存 0 件 ／ `docs/design/` ・runbook ・`followup-backlog.md` ・`go.mod` は不変 |
| Plan の承認 | 2026-10-01。既定値＝`0.0.0-dev` ／ `web/package.json` の `version`＝**(c) 欄を外す**（設計卓の暫定案 (a) から変更。§3-1）／ 手元の版の出所＝make の引数 ／ 照合＝linux 版を起動して `/api/health` を読む（`--version` は足さない） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- 最重要は §1-1（`CHANGE-259` の as-built）と §1-2（runbook に書くべきこと。とくに rc と本番の配布物が別物になる点）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 `CHANGE-259` の as-built（版の出所）

| 面 | as-built |
|---|---|
| **版の変数** | `internal/api/health/handler.go`: `const DefaultVersion = "0.0.0-dev"` と `var Version = DefaultVersion`。`-X github.com/plexiblinp/tacpendium/internal/api/health.Version=<版>` で上書きする |
| **既定値** | **`0.0.0-dev`**。`go run` ・`go test` ・`APP_VERSION` を渡さない `make`、nightly の `make build-all`、pr-checks の `go build ./...` は、どれもこの値を名乗る |
| **Makefile** | `APP_VERSION ?=`（既定は空）。`VERSION_LDFLAGS = $(if $(strip $(APP_VERSION)),-X …health.Version=$(strip $(APP_VERSION)))`。**空なら `-X` を付けない。⇒ 既定値は Go 側の 1 か所だけ。** 配布レシピ（`build-all` の前提＝`build-windows` ・`build-darwin` ・`build-linux`）と手元用の `build` ・`build-debug` が、`-ldflags="…$(VERSION_LDFLAGS)…"` を**1 回だけ**渡す。`build-windows` は `-ldflags="$(WINDOWS_GUI_LDFLAGS) $(VERSION_LDFLAGS)"`。**`-H=windowsgui` は Windows だけのまま** |
| **リリースの CI**（`release.yml` 段 3） | **「版を決める」**: タグなら `${GITHUB_REF_NAME#v}`、dry-run（`workflow_dispatch`）なら `0.0.0-dryrun`。英数字と `. + -` 以外を含めば `::error::` で止める。`$GITHUB_ENV` の `APP_VERSION` に書く → **`make build-all APP_VERSION="$APP_VERSION"`** → アーカイブを組む → **「Gate — 配布物が名乗る版がタグと一致するか」**。この段は期待値を**タグから独立に**作り直す（dry-run のときは渡した値）。そのうえで `scripts/check-release-version.sh <期待値>` を呼ぶ。**SBOM ・attestation ・公開より前に赤で止まる** |
| **照合の方法** | `check-release-version.sh` は linux の tar.gz を展開する。中の実行ファイルを、展開先の中の DB ・不在の設定 ・空きポートで起動し、`GET /api/health` の `version` を読んで比べる。不一致 ・応答前の終了 ・90 秒以内に応答が無い、はどれも exit 1。期待値の先頭に `v` があれば exit 2。`--self-test` は陰性 2 ・陽性 5 |
| **windows ・darwin** | ubuntu では起動できないので、**`cmd/tacpendium/version_ldflags_test.go` の `TestMakefileRecipesPassVersion` が担う**。`build-all` の前提から配布レシピを導き、どのレシピも `-ldflags="…"` の中で `$(VERSION_LDFLAGS)` を 1 回だけ渡していることを見る |
| **rc のタグ** | `v0.3.0-rc.1` → **`0.3.0-rc.1`** を名乗る（手元で実測） |
| **`web/package.json`** | **`"version"` 欄を外した。** 版を持つ所はタグだけになった |
| **応答の形** | 不変（`{"status","version"}` の 2 キー。`TestHandlerResponseShape`） |

反映の依頼は次の 3 つ。

- ⇒ **`DES-001` §4.4**（L220）に「配布物を作るすべてのレシピが `-X` で版を渡す（`-ldflags` は 1 回にまとめる）。既定値は `0.0.0-dev`」を明文化してほしい。
- ⇒ **`DES-002` §11.2**（L1598〜）に「アプリの版の正本はタグ。手で直す所は無い。`web/package.json` は版を持たない」を明文化してほしい。
- ⇒ **`DES-002` §11.3**（L1724〜）に「リリースの CI は、作った linux 版を起動して名乗る版をタグと照合し、食い違えば SBOM ・公開の前に止まる」の契約を足してほしい。
- **`SUPP-001` §5.2**（リンクの門）は**変えていない**ので、反映は不要の見込み（`CHANGE-259` §2 d の条件に当たらない）。

### §1-2 リリースの手順で人がやることの変化（runbook に書くべきこと）

- **版を上げるために直すファイルは無い。** タグを打てば版が決まる。**以前も「`handler.go` を手で直す」手順は runbook に無かった**（だから 0.2.0 が 0.1.0 を名乗った）。⇒ runbook には「版はタグから自動で決まる」と書けば足りる。
- **★rc と本番のタグを同じ commit に打っても、配布物の中身は版の値だけ違うようになった**（rc は `0.3.0-rc.1`、本番は `0.3.0` を名乗る）。runbook §2.C ・§2.D の「rc と同一 commit」の記述（L135 ・L148 付近）が、「rc で確かめたバイナリをそのまま配る」と読める場合は、補正が要る。SHA-256 も rc と本番で別になる。
- **照合の段が赤になったとき**の見どころは 2 つ。(1) `make build-all` に `APP_VERSION` が渡っているか。(2) タグ名が `v` ＋ 英数字と `. + -` だけでできているか。⇒ §4「詰まったときの見どころ」に足すとよい。
- **手元で確かめるときは** `make build-all APP_VERSION=X.Y.Z` → `bash scripts/build-release-archives.sh` → `bash scripts/check-release-version.sh X.Y.Z`。
- **`release.yml` を変えたので、次のリリースは §2.C（rc の実走）が要る。** 照合の段は公開リポでしか走らない（job の `if:`）。そのため本サブでは手元での再現と、段の `run:` の模擬までしか行っていない。

### §1-3 §4.5 の走査で見つけた、設計書 ・runbook の場所（直していない）

- `docs/design/01-tech-stack.md` §4.4（L220〜）: 「`make build-windows` だけが `-H=windowsgui` を渡す」は**今も正しい**が、版の `-X` がまだ書かれていない（§1-1 の反映先）。
- `docs/design/02-architecture.md` §11.2 ・§11.3: 版の正本と照合の契約がまだ書かれていない（§1-1 の反映先）。
- `docs/process/public-release-runbook.md` §2.C ・§2.D（L135 ・L148）: 「rc と同一 commit」（§1-2）。
- `docs/design/supp-001-detailed-design.md:995`（リンクの門）・`docs/handover/code-facts.md:538`（`Response`）は**今も正しい**。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 事項 | 決定 |
|---|---|
| §9.4-1 既定値 | `0.0.0-dev`（設計卓の暫定案どおり） |
| §9.4-2 `web/package.json` | **(c) 欄を外す。** 開発者は最初に「欄を外すべきに思えるが、推奨案がそうではないのはなぜ？」と問い返した。製造が実査した結果は次のとおり。`version` を読む所は Go ・画面 ・`scripts/` ・CI のどこにも無い（`pnpm/action-setup` が読むのは `packageManager` だけ）。`"private": true` がある。(a) では失効した 0.1.0 が残る（本プロジェクトでは「高」の型）。**指示書 §9.4-2 の (a) の根拠（照合の対象を増やすと手で直す所が残る）は (b) を退けるが、(c) は退けない。** これを示して再質問し、(c) に決まった |
| §9.4-3 手元の版の出所 | make の引数 `APP_VERSION`（`git describe` は読まない） |
| §3.3-4 照合の方法 | linux 版を起動して `/api/health` を読む。**`--version` 引数は足していない**（利用者に見える振る舞いは増えていない） |

### §3-2 推測で進めた点（指示書 §9.2 の許容範囲）

- **名前**: `APP_VERSION` ・`VERSION_LDFLAGS` ・`DefaultVersion` ・`check-release-version.sh` ・テスト名。`VERSION` にしなかったのは、環境変数 `VERSION` を持つ CI や端末を Make の `?=` が拾ってしまうため。
- **dry-run の版を `0.0.0-dryrun`** にした（既定値と別の値）。dry-run でも「渡した値が届いた」ことを照合の段で確かめられるようにするため。
- **`build` ・`build-debug` にも版を通した**（手元用。渡さなければ従来どおり）。
- **照合のスクリプトを `scripts/check-*.sh` として置いた。** そのため `--self-test` を持ち、`check-artifact-integrity.sh` が毎回回す。`rules-machine-checks.md` に行を足し、`rules-work-map.md` の「リリース系の 4 本」を 5 本にした（期待値を引数に取るので、段 (ii) の全数には入れない）。

## §4 設計担当が未把握の残課題・申し送り

- **§4-1 followup `app-version-single-source`**（既存行の更新）: 本サブで閉じられる状態になった。**更新後の状態の案＝「解決（`M49-01`・`CHANGE-259`。版の正本はタグ。release.yml の照合の段で守る）」。** 閉じるのは設計卓の手番。
- **§4-2 照合の段は CI 上で一度も走っていない**（公開リポでしか走らない＝N-6）。根拠は、手元での再現（完了報告 §5.4 ・§5.7）と、`run:` の模擬である。**⇒ 次のリリースの rc の実走（runbook §2.C）で、段「版を決める」と「Gate — 配布物が名乗る版がタグと一致するか」の 2 つが緑になることを確かめてほしい。** 新規の followup 登録は不要の見込み（既存の「`release.yml` を変えたら rc の実走」の運用に乗る）。
- **§4-3 照合の段の実行時間**: 配布ビルドは起動時に DB を作り、マイグレと seed を当てる（手元ではおよそ 1 秒）。待つ上限は 90 秒にした。runner が遅いときに足りるかは、§4-2 の実走で見てほしい。
- **§4-4 レビューの繰越**: なし（8 件すべて採用）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 829f2b6 -- docs/design/ docs/handover/followup-backlog.md go.mod go.sum migrations/ docs/process/public-release-runbook.md` は空。
- `cmd/tacpendium/instance.go` は不変（二重起動の判定 `body.Version != ""`。既定値は空でない＝`TestDefaultVersionIsNonEmptyDevVersion`）。
- `cmd/tacpendium/windows_gui_link_test.go` は不変（G1 〜 G3 の陽性対照を取り直した。完了報告 §5.2）。
- `web/src/` は不変（`SettingsHeaderInfo.tsx` は `/api/health` の値を表示するだけ）。E2E 456 passed は着手前と同数。
- `nightly-crossbuild.yml` ・`pr-checks.yml` は不変（`0.0.0-dev` で組まれる）。
- M43-06 の段（`release.yml` 段 6 の本文 ・`--changes`）は不変。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `CHANGE-259` の反映: `DES-001` §4.4 ／ `DES-002` §11.2 ・§11.3（§1-1 の 3 つの依頼）。`SUPP-001` §5.2 は対象外の見込み。
- [ ] `CHANGE-259` §2 との差: **(a)〜(c) は反映案どおり。** 加えたものは 3 つ。`-ldflags` は 1 回にまとめる制約 ／ 照合の方法（linux 版の起動）／ `web/package.json` の欄を外したこと。
- [ ] runbook の補正（§1-2）。
- 番号は起票時に registry で採番する（本サブの自採番は 0）。マイグレ 0 本。

## §7 教訓（retrospective 行き）

（親は読まなくてよい。宛先は `retrospective-log` へのバッチ反映で、実施者は設計担当）

- **`-ldflags -X` は対象の名前を打ち間違えても、リンカが黙って無視する**（ビルドは通る）。**⇒ 埋め込みの正しさは、文字列の照合では確かめられない。実際にリンクして起動し、名乗らせる門が要る。**
- **`go build` は後の `-ldflags` で前を丸ごと上書きする。** 旗を変数へ分けて `-ldflags` を 2 回書くと、先の旗（`-H=windowsgui`）が黙って落ちる。そのとき「変数を渡しているか」を `strings.Contains` で見る門は緑のままになる。**⇒ 旗を足すときは「何回書かれているか」も門に入れる。**
- **照合の期待値を、ビルドへ渡した値と同じ変数から取ると、導き方の誤りが両辺に乗って緑のまま通る**（レビュー 中-2）。**⇒ 照合は独立した出所（ここではタグ）から期待値を作り直す。**
- **「推し。ただし指定ではない」案への開発者の問い返しには、推しの根拠が他の選択肢も退けているかを実査して答える。** 本件の (a) の根拠は (b) を退けるが、(c) は退けていなかった。
