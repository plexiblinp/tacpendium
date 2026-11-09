# 設計伝達レポート（例外レポート） — eMudhra の中間 CA の鍵の漏えいへの対応（`D-1193` 作業 1 ・2 ・4 ／ `D-1194` 作業 5）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-22。作業と同じセッションの中で作成。開発者の要望＝「決めたらこのセッションで完遂できる事」を一覧にする＝§4-1） |
| 指示書 | 投入プロンプト `docs/handover/session-prompts/20261021-emudhra-go-1-26-10.md` v1.0.0（`D-1193`）／ `docs/handover/session-prompts/20261022-emudhra-node-update.md` v1.0.0（`D-1194`） |
| 実装コミット | ブランチ `claude/nifty-cannon-w4fnpa` ／ 着手基点 `a224371`（PR #391 のマージ。fast-forward で取り込んだ）。本レポートの前までのコミットは 3 本（`e4bfa60` ・`dbabbb9` ・`eaf5b0e`）。すべて push 済み。**PR は作っていない** |
| 関連 | 完了報告 `docs/progress/20261022-emudhra-node-update-completion-report.md`（作業 1 ・2 ・4 ・5 を 1 本にまとめた） |
| レビュー集計 | **レビュー未実施**（`/review_plan` を回していない。緊急対応のプロンプトにレビューの手番が無かったため）。高 0 / 中 0 / 低 0 ＝全 0 件・再レビューの往復 0 回 |
| CHANGE / マイグレ / 依存 | CHANGE 0 本 ／ マイグレ 0 本 ／ 新規依存 0 件 ／ **版の変更＝Go の `toolchain` 行 go1.26.9 → go1.26.10 ・Node 22 → 22.23.4（どちらも依頼による例外）** ／ `go.sum` ・`web/package.json` ・`web/pnpm-lock.yaml` ・`docs/design/` ・`followup-backlog.md` ・`parallel-board.md` の差分 0 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。投入プロンプトどおりに行った部分は割愛する。

- **§2 は 4 件**（完了報告の置き方 ・ブランチ ・`DEVELOPMENT.md` の編集 ・**★§2-4＝D-1199 の B1 の取り消しと凍結の例外**。受理か差し戻しの裁定が要る）。
- **最重要は §4-1**（開発者の要望＝決めれば本セッションで完遂できる事の一覧）と **§4-2**（決めても本セッションでは完遂できない事）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 版の固定の形

| 箇所 | 確定した形 | 根拠 |
|---|---|---|
| CI の `setup-node`（5 か所） | `node-version: 22.23.4`（**パッチまで固定**。プロンプトは「22.23.4 以上」） | `actions/setup-node` はメジャーだけの指定だとランナーのツールキャッシュの 22.x を使い（`check-latest` は既定 false）、修正の前の版が選ばれうる。`.github/workflows/pr-checks.yml:417-422` に理由の注記 |
| devContainer の Node | ベースのイメージは替えず、`ARG NODE_VERSION=22.23.4` ・`ARG NODE_SHA256=<x64 のハッシュ>` で公式の配布物を取り、**ARG に固定したハッシュで照合して `/usr/local` へ上書き**し、最後に `test "$(node --version)" = "v${NODE_VERSION}"` | どのイメージのタグにも 22.23.4 がまだ無い（`1-22-bookworm`＝22.16.0 ・`5-22-bookworm`＝22.23.3。MCR の実測）。`.devcontainer/Dockerfile:9-18 ・:147-155` |
| `go.mod` | `toolchain go1.26.10`。**`go 1.26.4` の行は据え置き** | 使う版を決めるのは `toolchain` 行（`GOTOOLCHAIN=auto`）。`go` 行は最低の版で、上げても守りは増えずに `GOTOOLCHAIN=local` の 1.26.4〜1.26.9 を締め出す |
| 文書 | `AGENTS.md` §2 ＝`devContainer / CI は 1.26.10` と来歴 ／ `DEVELOPMENT.md:9-10` ＝Go 1.26.10 ・**Node の下限 20 → 22**（開発者の承認） | §2-3 |

⇒ **反映の依頼**：DES-001（技術スタック選定書）に Node の版の記述があれば、**「22 系 ・22.23.4 以上」へ**。Go は DES-001 に版の記述があれば `1.26.10`。（製造は `docs/design/` を読んでも書かない。どの節に版が在るかは確かめていない＝**要確認**）

---

## §2 契約・設計に反する独自判断

### §2-1 完了報告を 1 本にまとめた

- **何に反したか**：作業 1 ・2 ・4 のプロンプト＝「出力は完了報告 1 本＝`docs/progress/20261021-emudhra-response-completion-report.md`」。作業 5 のプロンプト＝続きならそこへ §5 を足す ／ 新しいセッションなら `20261022-emudhra-node-update-completion-report.md`。
- **なぜ**：作業 1 ・2 ・4 は開発者の停止の指示で着手前に止まり、作業 5 を先に行った。そのため作業 5 を新しいセッションの形の名前で書き、後から作業 1 ・2 ・4 を同じファイルの §1〜§4 へ足した（節の番号は両方のプロンプトに合わせた）。2 本に割ると凍結の解除の材料（Node ／ Go ／ Python）がまたがるため。
- **実装の状態**：`docs/progress/20261022-emudhra-node-update-completion-report.md` の 1 本だけ。`20261021-emudhra-response-completion-report.md` は無い。
- **裁定**：受理なら何もしない。差し戻しなら §4-1 の A3。

### §2-2 ブランチ

- **何に反したか**：プロンプトの指定＝`claude/emudhra-go-1-26-10`（続き）／ `claude/emudhra-node-update`（新しいセッション）。
- **なぜ**：プロンプトの手順は「`main` か空なら」ブランチを聞く、であり、本セッションは開始時から `claude/nifty-cannon-w4fnpa`（クラウドのセッションが割り当てたもの）に居た。ブランチの作成は開発者の手番（`AGENTS.md` §10）なので作っていない。
- **実装の状態**：`claude/nifty-cannon-w4fnpa` に 3 本＋本レポート。
- **裁定**：受理ならマージの時にこのブランチ名で扱う。

### §2-3 `DEVELOPMENT.md` の編集

- **何に反したか**：開発者の指摘＝「`DEVELOPMENT.md` の修正は設計卓の手番の可能性がある」（2026-10-22）。作業 1 ・5 のプロンプトは走査の対象に `DEVELOPMENT.md` を挙げている。
- **なぜ**：走査の対象に在り、「全数を同じ手番で同期する」がプロンプトの要求だった。Node の下限（20 → 22）は開発者の承認を得て書いた（20 系は 2026-04-30 にサポート終了 ・修正版なし。`web` の依存の `engines` に 22 以上を求めるものは無い）。
- **実装の状態**：`DEVELOPMENT.md:9`＝`Go 1.26.4 以上(devContainer / CI は 1.26.10)`（旧＝`1.26.8`。もともと実態の 1.26.9 とずれていた）／ `:10`＝`Node.js 22 以上(devContainer / CI は 22.23.4。22 系は 22.23.4 以上を推奨…)`。
- **裁定**：受理なら何もしない。差し戻しなら §4-1 の A2。
- ★改善レーン 束 4 のブランチも `DEVELOPMENT.md` を変えている（103 行の付近）。本ブランチの 9 ・10 行とは hunk が重ならない（`git diff -U0` で確かめた）。

---

### §2-4 ★D-1199 の B1 を取り消し、凍結（D-1193）の例外として pip で markdown-it-py 4.2.0 を入れた（2026-10-22 追記）

- **何に反したか**：(1) **`D-1199` B1**＝「apt の `python3-markdown-it` を先に試し、だめなときだけ従来の手段。凍結中は pip で新しく入れない」。(2) **`D-1193` の凍結**＝「Python のパッケージは pip ≥ 26.2.2 の環境でだけ解除」。
- **なぜ**：開発者の追加依頼（別のセッション発。2026-10-22）＝`scripts/check-md-emphasis.sh` の床（49 行）は markdown-it-py 4.2.0 で測った値で、apt の版（bookworm 2.1.0 ＝472 行 ／ Ubuntu 24.04 3.0.0 ＝475 行）では比べられない。改善レーン 束 4 が入ると版の違いで exit 3 が続く。⇒ 両環境を 4.2.0 に固定（**版の固定は開発者の承認つき**＝`AGENTS.md` §6）。凍結との関係を開発者へ確かめ、「**例外として進める**」の回答を得た。★B1 のままだと、束 4 のマージの後は新しいクラウドのセッションでも apt の 3.0.0 が入り exit 3 になっていた（B1 を実装した本セッションの見落とし）。
- **実装の状態**：`.devcontainer/Dockerfile`＝apt の `python3-markdown-it` をやめ、`python3-venv` ＋ `/opt/venv` に `pip==26.2.2` → `markdown-it-py==4.2.0`（PATH の先頭）。`.claude/hooks/session-start.sh` の `ensure_markdown_it`＝版が 4.2.0 でなければ、pip を 26.2.2 未満なら上げてから `markdown-it-py==4.2.0`（apt の経路と `MARKDOWN_IT_PIP_FALLBACK` は削除）。`.devcontainer/verify-env.sh`＝版を照合。**どちらの環境でも pip は 26.2.2 にしてから入れる**＝凍結の解除の条件は満たす形にした。逐語は完了報告 §8。
- **裁定**：受理なら `D-1199` の B1 に「取り消し（§2-4）」の注記と、凍結の例外の記録。差し戻しなら、B1 の形へ戻す（ただし束 4 と両立しない＝束 4 の側の扱いも要る）。
- ★devContainer の確認＝**済み**（開発者が再ビルド ・2026-10-22）。`python3` ＝`/opt/venv/bin/python3` ・markdown-it-py 4.2.0 ・`verify-env.sh` 21/21 ・`check-md-emphasis.sh` 現在 49 行 / ベースライン 49 行 ・`--self-test` 合格 ・`check-artifact-integrity.sh` 違反なし（逐語は完了報告 §8.5）。

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 事項 | 開発者の返答（要旨） | 反映 |
|---|---|---|
| 作業 1 ・2 ・4 の開始 | 「まだマージが出来ていなかった。停止して」→ 後に「作業の方は進めてもらって構いません」 | 作業 5 → 作業 1 ・2 ・4 の順で行った |
| Node の下限 | 「特にデメリットがないのであれば、22 系を下限に書き直してもいい」 | 根拠を確かめて 22 へ（§2-3） |
| `DEVELOPMENT.md` | 「設計卓の手番の可能性があるので、完了報告に含めて」 | 完了報告 §5.2 と本レポート §2-3 |
| ベースのイメージ | 理由と、開発 ・マウントへの影響を尋ねられた | 替えていない。差と影響の見込みを完了報告 §5.5 の 3 に書いた（§4-1 の C1） |

### §3-2 推測で進めた点

- **開始時の確認の判定**：`grep -n 'D-119x' parallel-board.md` が 1 行以上、は 149 行の「次の裁定番号」の行にも当たり、マージ前でも満たされる。⇒ §3.4 の本体の行（`| **D-119x** |`）で判定した（§4-3 の原稿-4）。
- **`pnpm typecheck`**：`web/package.json` に無い script（exit 254）。代わりは `pnpm run build` の `tsc -b`（緑）と見なした。
- **作業 2 の「使っている」の判定**：pip を打つのはクラウドのセッションの SessionStart フック（`.claude/hooks/session-start.sh:96`）だけ。プロダクト ・CI ・devContainer は使わないが、「使っている」と判定して提案だけ書いた。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 ★決めれば本セッションで完遂できる事

**本セッション＝`claude/nifty-cannon-w4fnpa` のクラウドのセッション。** 決まったら、開発者が本セッションへ一言（例＝「B1 は案 A で」）を貼れば、変更 ・確認 ・完了報告への追記 ・コミット ・push まで行う。

| # | 決める事 | 選択肢（★＝製造の推し） | 決まった後に本セッションがする事 | 本セッションで確かめられる範囲 |
|---|---|---|---|---|
| **A1** | `DEVELOPMENT.md` の 2 行を受理するか | ★受理 ／ 差し戻し（設計卓が書き直す） | 差し戻しなら 2 行を `origin/main` の文言へ戻す（ファイルの編集で戻す。`git restore` は使えない） | 全部 |
| **A2** | Node の下限の書き方 | ★`22 以上`（22.23.4 以上を推奨）＝今の形 ／ `22.23.4 以上` | `DEVELOPMENT.md:10` を書き換える | 全部 |
| **A3** | 完了報告の置き方（§2-1） | ★1 本のまま ／ 作業 1 ・2 ・4 を `20261021-emudhra-response-completion-report.md` へ分ける | 分けるなら新しい完了報告を作り、§1〜§4 を移し、progress-log の索引行を 2 行にする（元のファイルからの節の削除も含む） | 全部（`check-progress-log-index.sh` まで） |
| **A4** | CI の Node の版の指定 | ★パッチまで固定（今の形）／ `22` ＋ `check-latest: true` | 5 か所を書き換える | ワークフローの書き換えだけ（★実際の run は §4-2 の X2） |
| **A5** | `go.mod` の `go` 行 | ★`1.26.4` のまま ／ `1.26.10` へ上げる | 上げるなら `go.mod` を書き換え、`AGENTS.md` §2 ・`DEVELOPMENT.md` の「1.26.4 以上」も同期し、build ・test ・debug test ・E2E を回し直す | 全部（govulncheck を除く） |
| **B1** | pip を使う唯一の箇所（`session-start.sh` の `ensure_markdown_it`） | ★**案 A** ＝pip の前に apt の `python3-markdown-it` を試す（devContainer と同じ入れ方。pip の使用がリポジトリから消える）／ 案 B ＝pip ≥ 26.2.2 ・certifi ≥ 2026.10.19 を先に入れる（**凍結の解除の後でないと打てない**）／ 案 C ＝そのまま | 案 A ならフックを書き換え、本セッションで同じ関数を手で動かして `import markdown_it` と `check-md-emphasis.sh --self-test` を確かめる | 本セッションのコンテナでの動作まで（★別のクラウドのセッションの起動時の動作は、次のセッションで確かめる）。**★案 A も apt で Python のパッケージを入れる操作である。凍結（`D-1193`）の「Python のパッケージの追加をしない」に当たるかの判断が要る** |
| **C1** | devContainer のベースのイメージ | ★今回は替えない（別の変更）／ `5-22-bookworm` へ替える | 替えるなら `FROM` 行と注記を書き換え、イメージの設定の差（ユーザー ・PATH ・Entrypoint ・Debian が同じこと）を完了報告へ書く | **書き換えまで。ビルドは確かめられない**（Docker のデーモンが無い。§4-2 の X1） |
| **C2** | Dockerfile の Node ・Go の導入を arm64 にも対応させるか | ★対応させない（今は amd64 だけで、Go も同じ）／ 対応させる | `dpkg --print-architecture` で分け、arm64 のハッシュ（`6287aa46…`）を ARG に足す。Go も同じ形にする | 書き換えまで（ビルドは X1） |

### §4-2 決めても本セッションでは完遂できない事

| # | 事項 | 誰の手番か ・理由 |
|---|---|---|
| **X1** | **devContainer の再ビルドと確認** → **★済み（開発者・2026-10-22）**。Node v22.23.4 ・Go go1.26.10 ・Claude Code 2.1.308 ・Codex 0.144.6 ・`verify-env.sh` 21/21。**ただし pnpm が 10.11.0**（下の原稿 `devcontainer-base-image-pnpm-shadows-corepack`）。逐語は完了報告 §7 | 開発者（済み） |
| **X2** | **PR の作成と CI の確認**（`pr-checks` の `Set up Node` が 22.23.4 を使うこと ・`security-vuln` の govulncheck が緑であること） | **開発者**（PR の作成）。本プロジェクトは `mcp__*` を deny しており（`AGENTS.md` §10）、本セッションは PR を作れず、CI の結果も読めない。nightly ・release は PR では走らない |
| **X3** | **govulncheck をクラウドで回す** | **開発者**（環境のネットワークの方針）。クラウドのプロキシが `vuln.go.dev` を 403 で止める。許可してもこのコンテナに効くかは**要確認**（新しいセッションから効く可能性） |
| **X4** | **凍結（`D-1193`）の解除の裁定** | **設計卓**。材料は完了報告 §5.6。★「pip ≥ 26.2.2 の環境でだけ Python を解除」を満たす環境は、確かめた範囲には無い（クラウドは pip 24.0。devContainer ・CI は pip を使わない） |
| **X5** | **クラウドのセッションの Node を上げる**（備え付けは `/opt/node22` の v22.22.0） | **プラットフォーム**。リポジトリからは変えられない。本作業は scratchpad の 22.23.4 で確かめた。凍結を解いた後にクラウドで `pnpm add` 等を打つときの扱いは X4 と一緒に決める |
| **X6** | `followup-backlog.md` ・`parallel-board.md` への転記（§4-3 の原稿） | **設計卓** |

### §4-3 §J 行 ・followup の原稿（設計卓が転記する）

| スラッグ（案） | 何が起きるか | 根拠 | 割付の候補 | 新規 ／ 更新 |
|---|---|---|---|---|
| `devcontainer-base-image-1x-frozen` | ベースのイメージ `javascript-node:1-22-bookworm` は 2025-05-30 から更新されていない（`1-` の系列の更新が止まっている。Node 22.16.0）。Dockerfile の `apt-get install` は名前を挙げたパッケージしか上げない | MCR のイメージの設定（`dev.containers.release v0.4.16` ・`version 1.1.13`）。`5-22-bookworm` ＝`v0.4.35` ・2026-10-09 | 開発者の判断（§4-1 の C1） | 新規 |
| ~~`cloud-session-pip-markdown-it`~~ **（§2-4 で方針が変わった。pip ＋版固定へ。原稿は不要）** | クラウドのセッションの SessionStart フックが pip 24.0 で `markdown-it-py` を入れる（版の固定なし） | `.claude/hooks/session-start.sh:93-104` | §4-1 の B1 | 新規 |
| `cloud-govulncheck-blocked-by-proxy` | クラウドで govulncheck が回らない（`vuln.go.dev` が 403）。`app_build_check` も同じはず | 完了報告 §1.3 の逐語 | §4-2 の X3 | 新規 |
| `session-prompt-merge-check-hits-next-number` | 投入プロンプトの開始時の確認「`grep -n 'D-119x'` が 1 行以上」が「次の裁定番号」の行にも当たり、マージ前でも満たされる | `docs/process/parallel-board.md:149` | 設計卓が次の投入プロンプトを書くとき（§3.4 の本体の行で引く形） | 新規 |
| `session-prompt-pnpm-typecheck-missing` | プロンプトの確認の列挙に `pnpm typecheck` が在るが、`web/package.json` に無い | `web/package.json` の `scripts` | 設計卓（プロンプトの雛形の直し） | 新規 |
| **`pnpm-9-unsupported-high-advisories`** | **★急ぎ。** pnpm 9.13（`web/package.json` の `packageManager: pnpm@9.13.0` ・devContainer の `PNPM_VERSION=9.13` ・mobile-preview の `pnpm@9.13` ・CI は `packageManager` に従う）は、**High のアドバイザリが 13 件**（任意のファイルの書き込み ・lockfile の整合性の迂回 ・コマンドの注入 等）の影響範囲に入る。**9 系に修正版は無い**（`latest-9` ＝9.15.9 も範囲内）。全部が直るのは **10.34.5 以上**（`latest-10` ＝10.34.7 ・2026-10-12） | npm のレジストリのアドバイザリの一括照会（2026-10-22・本セッション）。例＝`GHSA-vq4v-j7r6-jq4m` ・`GHSA-c59q-g84q-2gj5`（`<10.34.5`）・`GHSA-7vhp-vf5g-r2fw`（`<10.26.0`）・`GHSA-2phv-j68v-wwqx`（`>=6.25.0 <10.27.0`）。外部の調査（開発者の Perplexity 2026-10-22）も同じ結論＝総合判定 WAIT の主因 | **設計卓 ・開発者**。メジャーの上げ（9 → 10）であり、凍結（`D-1193`）の解除と `AGENTS.md` §6 の提案が要る。10 系はライフサイクルスクリプトの既定の扱い等が変わるため、`pnpm install --frozen-lockfile` ・Vitest ・E2E ・CI の確認が要る。**★凍結中は「新しい依存を入れない ・lockfile を変えない」ので、悪意のある tarball や lockfile を取り込む経路は狭い**（既存の lockfile の integrity で入れる） | 新規 |
| **`devcontainer-base-image-pnpm-shadows-corepack`** | devContainer の `pnpm --version` が **10.11.0**（想定は 9.13.x）。ベースのイメージ `1-22-bookworm` が 2025-05-30 の時点の pnpm を `/usr/local/share/npm-global` に入れており、PATH の上でこれが `/usr/local/bin`（Dockerfile の corepack の pnpm）より前にある。`web/` の中では `packageManager` で 9.13.0 へ切り替わる（`(cd web && pnpm --version)` → 9.13.0）ため、テスト ・E2E は CI と同じ版で動く。**`web/` の外と、切り替えの役は 10.11.0**（High のアドバイザリの範囲）。`verify-env.sh` は版を照合しないので合格になる | 完了報告 §7.1（開発者の devContainer の逐語。`which -a pnpm` ・`ls -l` のリンクの日付が May 30 2025） | **`pnpm-9-unsupported-high-advisories` と一緒に裁定**。候補＝(a) Dockerfile で `npm-global` の pnpm を外し、corepack の pnpm だけにする（`npm uninstall -g pnpm` 相当。版は動かさない＝凍結に当たらない見込み）／(b) pnpm を 10.34.5 以上へ上げるときに、両方を同じ版に揃える ／(c) ベースのイメージの替え（C1）で解消するかを確かめる。あわせて `verify-env.sh` に「`web/package.json` の `packageManager` と `pnpm --version`（`web/` の外）が合うか」の照合を足すか | 新規 |
| `supplychain-prompt-latest-label-misplaced` | リビルド前の調査プロンプトが、「バージョンは latest 指定でインストール」を **npm の行の最後（Codex）に付けて**いる。実態は Claude Code が latest、Codex は `0.144.6` 固定。外部の調査がこれを読んで「Codex の `@latest` を廃止せよ」と誤った対応を挙げた | `scripts/devcontainer-supplychain-prompt.sh:60`（`${npm_globals} (バージョンは…)` が複数行の末尾にだけ付く） | 設計卓（`/devcontainer_rebuild_check` の生成器の直し） | 新規 |
| `devcontainer-codex-cli-version-stale` | Codex CLI は `0.144.6`（2026-07-18）で固定。最新は 0.163.0（2026-10-15）。開発者はコンテナの中で手で上げているが、リビルドのたびに 0.144.6 へ戻る。npm のアドバイザリは 0.144.6 に 0 件 | `.devcontainer/devcontainer.json:14` ・`.devcontainer/Dockerfile:24` | 凍結の解除の後に、公開から 2 週間ほど経った版へ（開発者の要望） | 新規 |

（§J の停止時記録は無い。本セッションは停止していない）

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat origin/main -- go.sum web/package.json web/pnpm-lock.yaml docs/design docs/handover/followup-backlog.md docs/process/parallel-board.md` ＝空
- Go のテスト `go test -count=1 ./...` ok 70 ／ `-tags=debug` ok 71（go1.26.10）
- Vitest 262 files ・3511 tests ／ E2E 487 passed（Node 22.23.4 ・Go 1.26.10）
- 未マージの 6 本の依存の変更 0（完了報告 §3。点検 2026-10-22T14:44:00Z）

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- なし（設計書の変更を伴わない。DES-001 に版の記述があれば §1-1 の反映だけ＝要確認）。番号は起票時に registry で採番。

---

## §7 教訓（retrospective 行き）

> 親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映（実施者は設計担当）。

- **「マージ済みか」の確認を grep の件数で書くと、番号の予告の行に当たる。** 台帳が「次の番号＝X」を本文の外に持つときは、本体の行の形（表の行頭）で引く。
- **浮いたタグ（`1-22-bookworm` 等）は「最新を追う」とは限らない。** イメージの major の系列ごと更新が止まることがある。版の確認はタグの名前ではなく、イメージの設定（`NODE_VERSION` ・作成日）で行う。
- **`setup-*` のメジャーだけの指定は、キャッシュの版を使う。** セキュリティの修正版へ上げるときはパッチまで書くか `check-latest` を付ける。

*以上*
