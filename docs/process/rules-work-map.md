# 作業の種類ごとの「読むルール」と「回すテスト」（ワークマップ）

| 項目 | 内容 |
|------|------|
| 文書ID | RULES-WORK-MAP |
| 文書種別 | **規約の分冊**（`AGENTS.md` §5 から指す。**正本は本書**。`AGENTS.md` 側はポインタ 1 行だけを持つ） |
| バージョン | **1.4.0**（2026-11-18。§2.1 の E2E の行と §3.3 に、部品のファイルから幅の検査の spec を引く `scripts/e2e-specs-for-files.sh`〔`make test-web-related` も出す〕を足した＝改善レーン 束 10・followup `table-width-specs-in-stage-i`・`D-1372`）／ **1.3.0**（2026-10-21。§4.46 の表の行 2 に `web/src/` を足した＝`E-773`・`D-1187`）／ **1.2.0**（2026-10-16。1.2.0＝改善レーン 見直し 1 回目の束（followup `rules-work-map-version-after-bundle-2`＝束 2 ・`M45-02` のマージ後に版を上げる、を兼ねる）。1.1.1 の後に規則の文書が変わった 4 つの手番を受けた——**束 2**（2026-10-04〜05。プロセス見直しの手順 `docs/process/20261004-process-review-cadence.md` ・playbook 3.2.0）／ **`M45-02`**（2026-10-04。Go のテストの `-count=1` ・`pnpm typecheck:e2e` ・CI の debug タグ。本書の §1.2 と §2.2 はマージの時点で反映済み）／ **束 3**（2026-10-11。`playwright.config.ts` が `pnpm typecheck:e2e` の対象へ）／ **本束**（`check-change-number-sync.sh` の新設 ・`/next_milestone_kit` の `old/` への退避 ・`check-go-test-count1.sh` の PR checks への結線）。本書で変えたのは 3 行＝`web/` のその他（`playwright.config.ts`）・設計卓 CHANGE（`check-change-number-sync.sh`）・設計卓 起動キット（`/next_milestone_kit`）。1.1.1＝2026-09-25。1.1.1＝`M46-04`：設計卓の 4 行と §1.1 の冒頭に、digest の作業の種類ごとのファイルを名指した（索引 ＋ 作業のファイル）。1.1.0＝2026-09-24・`M46-03`：§1.2 に設計卓の 4 行を埋めた ／ §1.1 に `rules-verify-and-report.md` を足した ／ §4 に playbook から §4.46・§4.47 を移した。1.0.0＝2026-09-23・`M46-02`） |
| 由来 | `M46-02`（`D-968`）／ 開発者決定 `D-966`・`D-967`（テストは 3 段 ／ 導線は `AGENTS.md` のポインタ ＋ 製造 CLI の手順 ／ debug タグのテストはサブ完了の段で回す）／ 材料＝`docs/progress/phase5/M46-RESEARCH-01-report.md` |
| **いつ読むか** | **計画を立てる前**（作業の種類と触る面を決め、その行の「回すテスト」を計画に書く）**・完了報告を書く前**（段 (ii) を回したかを確かめる）**・レビューの前**（完了報告が段 (ii) を満たしているかを見る） |
| 改訂 | 自由改訂（CHANGE 不要の運用文書）。内容を直すときは本書を直す。`AGENTS.md` 側には書き足さない（`E-76`）。書くテストの基準（何のテストを書くか）は `SUPP-001` §5.5 が正本であり、本書は変えない。 本書が決めるのは「**いつ・何を回すか**」だけである |

> `AGENTS.md` は全作業で全文が読まれている。本書の「読むルール」列は、それに*加えて*開くものを示す。
> ⇒ 列に名前が無い `AGENTS.md` の節を「読まなくてよい」と読まないこと（playbook §4.64＝規約の一部を名指しすると、名指ししなかった規約が「読まなくてよい」信号になる）。
> **設計卓の行も同じである**（`M46-03`）。設計卓は `AGENTS.md` に加えて、playbook の共通の前提 `docs/handover/playbook-common.md` を*常に*読む。 設計卓の行の「読むルール」列は、それに*さらに加えて*開くものである。⇒ 列に名前が無い playbook の節を「読まなくてよい」と読まないこと。 他のファイルに在る節は索引 `docs/handover/design-instruction-playbook.md` で引く。
> 指示書 §3.1 に必読の指定があれば、そちらを優先する。

---

## 1. 作業の種類 → 読むルール → 回すテスト

段 (i) ／ (ii) ／ (iii) の中身は §2。 §1.1 の「段 (i) に足すもの」列は、§2.1 の共通の中身（**Go 全数**〔ソースに触れたら常に〕・触った面の常設検査）に**足すもの**だけを書く。「段 (ii) の E2E 全数」列は、§2.2 の E2E 行の条件（`web/` か Go の `internal/api/`・`internal/service/`・`internal/repository/`・`internal/model/`・`internal/infra/` に触れたか）を面ごとに引いたものである。

### 1.1 製造（`/implement_plan` ／ `/implement_plan_full`）——**触る面で分ける**

どの面でも、`docs/process/rules-verify-and-report.md` を読む（`M46-03` で playbook から移した製造の規則＝検索・検査で「無い」と報告する前〔§4.35・§4.37〕と、完了報告・設計伝達レポートを書く前〔§4.42・§4.43・§4.45・§11〕）。下表の「読むルール」列はそれに加えて開くものである。過去に同型の事故があった領域に触れるときは、教訓の蒸留版 `docs/handover/retrospective-digest-verify-and-report.md`（テスト・破壊確認・計測・完了報告）を引く（索引は `retrospective-digest.md`。`M46-04`）。

`docs/handover/docs-map.md`（生成物）は再生成しない（製造 ・RESEARCH とも。`D-979` ・`D-981`＝設計卓と同時に存在する担当が作り直すと、設計卓の受理の手番の再生成とマージで競合する。**作り直すのは設計卓と、設計卓がいないときに動く担当**＝改善レーン ・`next_milestone_kit` ・`next_phase_kit`）。索引として**読む**のは構わない。

**触る面が複数なら、該当する行をすべて足し合わせる**（例＝API と画面を両方触る → 両方の行。**E2E 全数は 1 行でも「回す」なら回す**）。どの行にも当たらない面を触ったら、最も近い行に倣い、迷ったら §2.2 を全部回す。

| 触る面 | 読むルール（追加で開くもの） | 段 (i) に足すもの | 段 (ii) の E2E 全数 |
|---|---|---|---|
| **Go のサービス層**（`internal/service/`） | `SUPP-001` §5.5（書くテスト）／ `docs/handover/code-facts.md` の該当節 | その API を使う画面の E2E（§3.3 で引く） | **回す** |
| **API**（`internal/api/`。`internal/api/debug/` を含む） | 同上 ／ DTO を変えたら `web/CLAUDE.md` §2（コンボ型の 3 分岐） | その API を使う画面の E2E（§3.3）。`internal/api/debug/` を触ったら `make test-go-debug`（段 (i) の `make test-go` では走らない） | **回す** |
| **Go のリポジトリ・モデル・infra**（`internal/repository/`・`internal/model/`・`internal/infra/`） | 同上 ／ 列挙定数を足したら `AGENTS.md` §4 の同期規約（`check-enum-sync.sh`） | — | **回す**（開発者決定 2026-09-23。SQL・JSON タグ等は `internal/api/` に触れずに API の応答を変えうるため） |
| **Go のその他**（`cmd/`・`internal/config/` 等） | `AGENTS.md` §2・§3 | — | 段の定めでは不要。**推測で置いた推奨**: 起動・設定の読み込みを変えたなら回す（E2E スタックはバイナリを起動する） |
| **マイグレ・seed**（`migrations/`・`character_data/`） | `AGENTS.md` §10（データ破壊の事前確認）／ `scripts/check-migration-license.sh` の冒頭（命名 `_data_` 規約）／ seed の突合は `/precheck_seed_data` | `bash scripts/check-migration-license.sh`（Go 全数のうち `internal/infra/migration` が 26% を占める＝`M46-RESEARCH-01` §3.3） | 段の定めでは不要。**推測で置いた推奨**: 画面に出るデータ（技・プリセット等）を変えたなら回す |
| **画面**（`web/src/`） | `web/CLAUDE.md`（§1 ブラウザストレージ台帳 ／ §1.5 `queryKey` ／ §2 コンボ型 ／ §3 型検査の範囲）／ `AGENTS.md` §10.X | `make test-web-related F=…`（§3.2）／ 触った画面の E2E（§3.3）／ `bash scripts/check-import-order.sh`・`check-enum-sync.sh`・`check-browser-storage-keys.sh` | **回す** |
| **E2E spec を足す・直す**（`web/e2e/`） | `/add_e2e_spec` ／ `docs/process/rules-commands-and-env.md`（**`playwright` を直接叩かない**＝`D-599`） | その spec だけ `make e2e-only P=<spec 名>` ／ **`cd web && pnpm typecheck:e2e`**（spec の型検査。`M45-02`。E2E が緑でも型は確かめていない） | **回す**（`web/` に触れている） |
| **`web/` のその他**（`web/package.json`・`web/vite.config.ts`・`web/playwright.config.ts` 等） | `docs/process/rules-commands-and-env.md` ／ 依存なら `docs/process/rules-dependency-policy.md` | `make test-web`（全数。設定は全テストに効く）／ `playwright.config.ts` を触ったら `cd web && pnpm typecheck:e2e`（束 3 から同コマンドが型検査する＝`web/CLAUDE.md` §3） | **回す**（`web/` に触れている） |
| **依存を足す・固定する** | `docs/process/rules-dependency-policy.md`（**先に開発者へ提案**＝`AGENTS.md` §6） | 触った側の全数（Go ／ `make test-web`） | `web/` 側なら回す |
| **`docs/`・`scripts/`・`.claude/` だけ** | `docs/process/rules-machine-checks.md` ／ `AGENTS.md` §10.Y（`docs/` へのファイル新設） | **段 (iii)**（Go 全数も回さない） | 不要（段 (iii)） |
| **`Makefile` を変える** | `docs/process/rules-commands-and-env.md` | 変えた・足したターゲットそのものを回し、出力を完了報告へ逐語で貼る | 既存ターゲットの振る舞いを変えたら、そのターゲットが属する段の全数を回す |

### 1.2 製造以外

| 作業の種類 | 読むルール（追加で開くもの） | 回すテスト |
|---|---|---|
| **製造：RESEARCH**（`/research_plan`） | 指示書 ／ `docs/handover/docs-map.md`（索引）／ `docs/process/rules-verify-and-report.md` §4.35・§4.37（「無い」と報告する前） | **なし**（read-only）。**指示書が計測を求めたときだけ、指示書のコマンドを回す** |
| **レビュー**（`/review_plan`） | 指示書のレビュー観点 ／ レビューチェックリスト ／ `docs/handover/roles-and-routing.md` | 完了報告が段 (ii)（またはソースに触れていなければ段 (iii)）を満たしているかを見る（§2.4）。チェックリストがコマンドの実行を求めたら回す |
| **取り込み**（`/incorporate_plan` ／ `/implement_plan_full` Phase C） | レビュー報告書 ／ `AGENTS.md` §9（停止規律） | 直した面の段 (i) → **取り込み後にもう一度その面の段 (ii)**（取り込みでソースを変えたら、段 (ii) の記録は取り込み後のものに差し替える） |
| **リリース** | `docs/process/public-release-runbook.md` ／ `docs/process/rules-machine-checks.md` のリリース系の行 | `make release-archives` の後に `check-release-archive.sh`・`check-release-extraneous.sh`・`check-manual-images.sh`・`check-dist-readme.sh`。版を付けて組んだときは `check-release-version.sh <版>`(`M49-01`。`make build-all APP_VERSION=<版>` で組む) |
| **改善レーン**（検査・コマンド・フックの変更） | `docs/process/rules-machine-checks.md`（**新しい検査を足す前**）／ `AGENTS.md` §10.Y ／ `.claude/commands/` を変えたら `docs/human-notes/codex/README.md`（Codex の派生物の同期） | 段 (iii)。**検査を変えた・足したら、実際の事故で赤くなることを示す** |
| **Git の取り込み**（`fetch` / `pull` / `merge`） | `AGENTS.md` §7・§10 ／ `docs/process/remote-ops.md` §6.3 | 取り込んだ差分の面について段 (i)（コンフリクトは解決せず `git merge --abort` して報告する＝`AGENTS.md` §7） |
| **資料の保守**（docs 整理・派生資料の再生成） | `AGENTS.md` §10.Y ／ `/cleanup_docs` ／ `/check_derived_docs` | 段 (iii) |
| **設計卓：指示書・チェックリストを書く** | `docs/handover/playbook-writing-instructions.md` ／ `docs/instructions/templates/`（節の骨格の正本）／ `docs/handover/retrospective-digest.md`（索引 §0・§1）＋ `docs/handover/retrospective-digest-writing-instructions.md`（`M46-04`。他の作業の教訓は索引の表で引く） | **段 (iii)**（設計卓の 4 行で共通＝常設の検査の全数から `check-browser-storage-keys.sh` を除く。武装中は台帳の正本 `web/CLAUDE.md` が無く必ず落ちる＝playbook §4.62.3）。1 本目は `check-artifact-integrity.sh`。発行の前に `check-instruction-format.sh`（指示書の版数一致と禁則表現＝playbook §4.1）・`check-md-emphasis.sh`・`check-doc-refs.sh` |
| **設計卓：受理・台帳・ボード** | `docs/handover/playbook-acceptance-and-ledgers.md` ／ `docs/process/parallel-board.md` ／ `docs/handover/retrospective-digest-acceptance-and-ledgers.md`（教訓。索引 §0・§1 と併せて） | **段 (iii)**（設計卓の共通＝全数から `check-browser-storage-keys.sh` を除く）。**最低でも playbook §4.62.3 の標準セット**（1 本目は `check-artifact-integrity.sh`）。§J を書いたら `check-stop-discipline.sh`・`check-followup-backlog.sh` |
| **設計卓：CHANGE と設計書の改訂** | `docs/handover/playbook-change-and-design-docs.md` ／ `docs/handover/retrospective-digest-change-and-design-docs.md`（教訓。索引 §0・§1 と併せて）／ `docs/handover/change-number-registry.md` §1 ／ `docs/instructions/templates/` の CHANGE・change-report | **段 (iii)**（設計卓の共通＝全数から `check-browser-storage-keys.sh` を除く）。採番・registry の版上げをしたら `check-change-number-sync.sh`（写し 7 か所の一致。2026-10-16）。**最低でも playbook §4.62.3 の標準セット**（1 本目は `check-artifact-integrity.sh`）。表のセルに `\|` を書いたら `check-stop-discipline.sh`（playbook §16.4.1） |
| 設計卓：起動キット・引き継ぎ ／ Q&A ／ playbook の保守 | `docs/handover/playbook-kits-and-handover.md` ／ `docs/handover/retrospective-digest-kits-and-handover.md`（教訓。索引 §0・§1 と併せて）／ `/next_phase_kit` ／ `/check_derived_docs`（`/next_milestone_kit` は 2026-10-16 に `old/` へ退避＝M24 以降は使っていない） | **段 (iii)**（設計卓の共通＝全数から `check-browser-storage-keys.sh` を除く。1 本目は `check-artifact-integrity.sh`）。とくに `check-derived-docs.sh`（情報提供型）。新しい引き継ぎ書・本文のファイルを作ったら `check-doc-inventory.sh`（情報提供型） |

---

## 2. テストの 3 段

合否はパイプ越しに判定しない。 出力はファイルへ全量を落とし、`EXIT=` と失敗件数を完了報告へ貼る（製造 CLI の `<!-- FULL-TEST-RUN-EXIT-CODE -->` 節）。下のコマンドはその形で書いてある。

### 2.1 段 (i) 作業中——実装の途中・コミットの前

| 対象 | コマンド | 注記 |
|---|---|---|
| Go | `make test-go > /tmp/go.txt 2>&1; echo "EXIT=$?"` | 全数。絞らない（約 17 秒） |
| Vitest | `make test-web-related F="<web/ からの相対パス>..." > /tmp/web-rel.txt 2>&1; echo "EXIT=$?"` | 触ったファイルに関係するテストだけ（§3.2） |
| E2E | `bash scripts/e2e-specs-for-route.sh <ルート>...` → 最終行の `make e2e-only P="…"` を回す | 触った画面の spec だけ（§3.3）。**`playwright` を直接叩かない**（`D-599`） |
| E2E（部品から） | `bash scripts/e2e-specs-for-files.sh <触ったファイル>...` → 最終行の `make e2e-only P="…"` を回す（**`make test-web-related` も最後に同じ行を出す**） | 共有の表の部品（`ComboTable` 系）に触れたら、表の幅を測る spec が出る（§3.3）。画面から引く上の行と足し合わせる |
| 常設の検査 | 触った面の検査（§1 の表） | — |

> Stop フック（`.claude/hooks/stop-test.sh`）は未コミットの `*.go`・`migrations/*.sql` があれば `make test-go`、`web/**/*.ts(x)` があれば `make test-web` を全数で回す（`M46-RESEARCH-01` §4 D-4）。本段はそれを置き換えない。 本段は「コミットの前に自分で回すもの」である。

### 2.2 段 (ii) サブ完了——完了報告を書く前

| 対象 | コマンド | いつ回すか |
|---|---|---|
| Go | `make test-go-debug > /tmp/go.txt 2>&1; echo "EXIT=$?"` | **ソースに触れたら常に**。**テストの集合は `make test-go` の上位集合である**（`go test -count=1 -tags=debug ./...`。`-count=1` は `M45-02` で足した。2026-09-23 に実測＝`make test-go` の 60 パッケージ ＋ `internal/api/debug` の 61 パッケージ、どちらも EXIT=0。`M46-02` 完了報告）。⇒ テストを回す目的では `make test-go` を別に回さなくてよい。 **ただし `//go:build !debug` のファイル**（`internal/api/debug/routes_noop.go`）は debug ビルドではコンパイルされない。 非 debug ビルドは段 (i) の `make test-go`・Stop フック・PR の CI（`go test -count=1 ./...`）が見る（debug タグのテストも `M45-02` から PR の CI〔`go-test-debug` job〕で回る）。`!debug` のファイルを触ったら `make test-go` も回す |
| Vitest | `make test-web > /tmp/web.txt 2>&1; echo "EXIT=$?"` | **ソースに触れたら常に**（全数） |
| E2E | `make e2e > /tmp/e2e.txt 2>&1; echo "EXIT=$?"` | `web/` か API（`internal/api/`・`internal/service/`）に触れたときだけ（開発者決定 `D-966`）。2026-09-23 の開発者決定で `internal/repository/`・`internal/model/`・`internal/infra/` も加えた（API の応答を変えうるため） |
| 常設の検査 | `bash scripts/check-artifact-integrity.sh` を **1 本目**に、`docs/process/rules-machine-checks.md` の表の全数（リリース系の 5 本＝`check-release-archive.sh`・`check-release-extraneous.sh`・`check-manual-images.sh`・`check-dist-readme.sh`・`check-release-version.sh`(`M49-01` で追加) は除く。§1.2 のリリースの行で回す） | 常に |

- E2E 全数を回さないときは、触れていないことを完了報告に示す: `git diff --stat <着手基点> -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/`（**出力が空であること**を貼る）。
- **完了報告を入力に取る検査**（`check-progress-log-index.sh` 等）**は、完了報告を書き終えた後にもう一度回す**（製造 CLI の同名の節）。

### 2.3 段 (iii) 文書だけ——`docs/`・`scripts/`・`.claude/` だけを変えたとき

- **常設の検査だけ**（段 (ii) の「常設の検査」行と同じ）。Go・Vitest・E2E は回さない。
- `scripts/` の検査を変えた・足したときは、その検査が実際の事故で赤くなることを確かめる（既存の規律）。
- **`scripts/` に検査ではない道具を足した・変えたとき**（例＝`scripts/e2e-specs-for-route.sh`）は、それを実際に回して出力を完了報告へ貼る。
- `.claude/commands/` を変えたら、Codex の派生物の同期が要る箇所を完了報告に書く（`/sync_codex_config` は別の手番）。

### 2.4 レビューが見ること

- 完了報告に、触った面から決まる段 (ii) のコマンドがすべてあり、それぞれ `EXIT=` と失敗件数が貼られているか。
- E2E 全数が無いなら、`git diff --stat <着手基点> -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/` が空であることが貼られているか。
- 「緑」とだけ書いて出力が無いものは、確かめていないものとして扱う。

### 2.5 所要時間の目安

目安であり、上限ではない。 環境と負荷で変わる。

| 対象 | 目安 | 出典・計測日・環境 |
|---|---|---|
| Go 全数 | **16.9 秒**（3 回の中央値。初回はビルド込みで 63.4 秒） | `M46-RESEARCH-01` §3.2 ／ 2026-09-23 ／ 4 論理 CPU のコンテナ・`go test -count=1 -json ./...` |
| Vitest 全数 | **95.7 秒**（3 回の中央値。234 ファイル・2,974 テスト） | 同上・`pnpm exec vitest run` |
| Vitest `related` | **33.7 秒**（例＝`src/lib/browser-storage.ts` → 54 ファイル・775 テスト） | `M46-RESEARCH-01` §4.0 ／ 2026-09-23 |
| E2E 全数 | **377.1 秒**（1 回。81 spec・364 テスト） | `M46-RESEARCH-01` §3.2 ／ 2026-09-23 ／ `make e2e` |

---

## 3. 変更 → テストの引き方

### 3.1 Go——引き方は置かない（全数を回す）

約 17 秒のため絞らない。**特定のパッケージの影響を知りたいときだけ**、次でそのパッケージに依存するテストを持つパッケージが並ぶ（例＝`internal/model` で 44 件。`M46-RESEARCH-01` §4 の値と一致）:

```bash
go list -test -f '{{if .ForTest}}{{.ForTest}} {{join .Deps " "}}{{end}}' ./... | grep -E " github.com/plexiblinp/tacpendium/internal/model( |$)" | awk '{print $1}' | sort -u
```

### 3.2 Vitest——`make test-web-related`

```bash
make test-web-related F=src/lib/browser-storage.ts
make test-web-related F="src/lib/a.ts src/components/B.tsx"
```

- **パスは `web/` からの相対**で渡す（先頭の `web/` は Makefile が外すため、リポジトリのルートからのパスでもよい）。**1 件も当たらなければ赤で終わる**（`--passWithNoTests=false`。付けないと `No test files found` のまま EXIT=0 になる）。`vitest related` は import を推移的にたどって関係するテストを選ぶ（Vitest の標準機能。新規依存なし。導入時は 3.2.7、`M45-05` で 4.1.11 へ上げた後も同じ形で動き、`--passWithNoTests=false` も 1 件も当たらなければ赤で終わる＝2026-10-11 実測）。
- 中身は `cd web && pnpm exec vitest related --run --passWithNoTests=false $(patsubst web/%,%,$(F))`。**その後に `scripts/e2e-specs-for-files.sh $(F)` を呼び、共有の表の部品に触れていれば `make e2e-only` 行を出す**（E2E は走らせない。終了コードは vitest のもの＝改善レーン 束 10・§3.3）。`pnpm exec` はローカルの vitest を解決するため、`pnpm` 本体の版（`packageManager` は 10.34.8＝`M53-05`。クラウドのセッションの備え付けは 10.28.0 を実測＝`M53-05`、`M46-RESEARCH-01` §0.4 の時点は 10.33.0）の食い違いに影響されない。

### 3.3 E2E——画面（ルート）から spec を引く

```bash
bash scripts/e2e-specs-for-route.sh --list-routes          # ルートの一覧（web/src/router.tsx）
bash scripts/e2e-specs-for-route.sh /trash                 # その画面を開く spec と、回す make e2e-only 行
bash scripts/e2e-specs-for-route.sh /combos/:id /compare   # 複数（和集合）
```

- ルートは `web/src/router.tsx` の path をそのまま渡す（`:id` 等のパラメータ込み）。
- 拾うのは spec 本文の `/` で始まる文字列リテラル（`goto` の引数のほか、`toHaveURL` の比較・`a[href="/trash/combos/…"]` のようなセレクタ・定数も含む）と、`web/e2e/support/` の遷移ヘルパ（`gotoNewComboFor` 等）の呼び出しである。⇒ 「その画面の URL を本文に書いている spec」を拾う。 URL を本文に書かずにクリックだけで到達する spec・リダイレクトは拾わない。
- コンポーネントを触ったとき、どの画面に効くかは製造が判断する。迷ったら全数（`make e2e`）。
- 限界の詳細はスクリプトの冒頭にある。
- **部品から引く**（改善レーン 束 10）：`bash scripts/e2e-specs-for-files.sh <触ったファイル>...`。いまのグループは 1 つ＝共有の表の部品（`ComboTable.tsx` から import で届く `.tsx` ＋ 名指しの `.ts` 3 本＝列の定義 ・レシピの見せ方 ・値の整形。`--list` で全数）→ 表の幅を測る spec（冒頭に `// @e2e-watch: combo-table-width` の目印を持つもの）。`make test-web-related F=…` の最後にも出る。目印 ・部品が黙って外れたら `scripts/check-e2e-watch.sh` が赤（`docs/process/rules-machine-checks.md`）。表の幅を測る spec を足したら目印を付ける。**出ないもの**＝ロケールの文言（`web/src/locales/*.json`）だけの変更 ・行の中で開くエディタ（`ComboEditor`）・名指しの外の `.ts`。表に出る文言を変えたら（`M56-02` の 63px はこの型）、出なくても幅の spec を `make e2e-only` で回す。

---

## 4. playbook から移した節（`D-969`）

> `M46-03`（2026-09-24）で playbook から移設した（開発者決定 `D-969`＝退役候補 B-2）。テストを回す段と基準値の採り方の規則であり、本書の §2 と同じ文脈で読むため。 **節番号は playbook の番号のまま**である（「playbook §4.46」は索引 `docs/handover/design-instruction-playbook.md` から本節へ解決する）。**本文は逐語**で移した。本文の中の「§N」は playbook の節を指す。

### 4.46 基準値は「比較のため」に採る。比較しないなら採らない（`D-594` 由来・2026-08-30 追加・v2.33.0）

指示書 §7.2 へ書いてきた「基準値は変更を入れる前に、切らずに採ること」は、無条件の要求ではない。

> **実例（`M24-13`）**——`make e2e` を 5 回回して 22 分を使った。うち 1 回は着手前の基準値である。
>
> **製造が実測を出して問うた**——直列投入中は省けないか。
>
> 設計卓の答えは「省ける」である。根拠は §4.37 が求めているものが「基準値」ではなく「同一セッション内の背中合わせ」だから。 ⇒ 後で引き算しないなら、前で採る理由が無い。

> 【2026-08-30 改訂＝`D-600`】判定は「直列か並列か」ではなく「合流したか」で行う。
>
> 初版は「並列投入中は従来どおり基準値を採る」と書いた。根拠は「並列では直前の緑が現在の緑を保証しない」だった。これは誤りである。
>
> 並列でも、分岐時点の main は 1 つに定まり、その直前にマージされたサブも定まる。⇒ 並列であること自体は基準値の理由にならない。
>
> **真の理由は「合流」である**——2 本が別々に緑になり、両方マージされた後の main は誰も回していない。

| # | 規約 |
|---|---|
| **1** | 着手時点の main について、直前に入ったマージが 1 本なら、そのサブの完了報告が全数緑を明記していることの確認で足りる。基準値は採らない |
| **2** | **直前に 2 本以上がまとまって入った場合**〔並列レーンの合流〕は基準値を採る。誰も合流後の main を回していないため |
| **3** | ただし合流した相手が本番コードにも E2E spec にも触らないサブ〔設計卓の資料のみ・プロセス改善の文書のみ 等〕**なら、規約 2 を免除する** |
| **4** | この判定は設計卓が行い、指示書 §7.2 へ「基準値を採る／採らない」を明示する。 **製造に判定させない**（**他サブの射程を読ませることになる**＝`D-217`） |
| **5** | 完了報告は「全数緑〔N 件〕」とだけ書く。前サブの報告の数字を引かない（**引くのは §4.37 が名指しで禁じた形である**） |

**採ると決めたときの採り方**（`E-663` ・`E-671` ・`E-676` ・`E-678`・2026-10-02 追加・playbook 3.2.0 と同じ手番＝`D-1104`）

| # | 規則 | 理由 |
|---|---|---|
| 1 | **基準値は前景で回し終えてから編集に入る** | 新しい spec が基準値に混ざる（`E-671`） |
| 2 | 裏で回すなら、別のディレクトリ（worktree）で回す。 同じ作業ツリーで裏で回している間は **Go のファイルと `web/src/` を編集しない** | E2E のバックエンドは `go run` で起動し、画面は Vite が生のソースを配るため、編集が基準値に入る（`E-678` ・`E-773`。`web/src/` は 2026-10-21 に足した＝playbook 3.4.0） |
| 3 | 判定表の「直前のマージが 1 本か 2 本以上か」は `git log --merges` で数えてから判定する | 記憶で数えて誤った（`E-676`） |

**あわせて、判断の前提になった事実を明記する**——E2E は `pr-checks.yml` にも `nightly-crossbuild.yml` にも載っていない（`M24-13` 製造の実測）。⇒ main の E2E が緑かを知る経路は、人間が書いた完了報告の文言しかない。

これは規約 2 を成り立たせている土台であると同時に、それ自体が独立した穴である。報告は主張であって観測ではない。 ⇒ nightly への E2E 追加を `M24-09d` の射程へ入れた（`D-596`）。

**「テストが黙って減っていないか」の検知は別の機構が担う**——完了報告に `git diff --numstat` を貼る規則（教訓 `E-225`）。⇒ 基準値を省いても、この面は失われない。

---

### 4.47 「規則化しない代わりに材料を置く」と決めたら、その材料が既にどこかで残っていないかを先に確かめる（`D-602` 由来・2026-08-30 追加・v2.34.0）

判断を規則で縛らず材料だけ渡す、という設計はしばしば正しい。しかし「材料を新設する」ことまでが正しいとは限らない。

> **実例（テスト実行の単価表）**——製造が「絞り込み実行の振る舞いは規則化せず、単価表を置く」と提案し、設計卓は規則化しない点に同意した上で、置き場を「恒久ファイルは陳腐化するから `progress-log` へ」と決めた。
>
> その後、製造が自ら撤回した。3 つ目の理由が設計卓の判断より強かった——同じ情報が既に毎回記録されている。完了報告 §7.2 と `progress-log` の索引行がサブごとに実測値を残す規則になっており、別表を置くと `E-76`〔同じ情報を 2 か所に持つとドリフトする〕に触れる。
>
> **設計卓の見落としの機序**——「置くかどうか」を飛ばして「どこへ置くか」へ議論を進めた。 一段手前の「既に在るのではないか」を確かめなかった。

| # | 規約 |
|---|---|
| **1** | 材料を新設する前に、同じ情報を残している既存の記録が在るかを数える |
| **2** | 在るなら、それが「探しにくい」だけなのか「無い」のかを分ける。探しにくいだけなら、索引を足すのであって表を新設しない |
| **3** | 実測値の表を恒久ファイルへ置かない。母数が増えれば値が変わり、機械が変われば値が変わる（`CLAUDE.md` §1 が「現在地を本ファイルに書かない」と定めた形の同型） |
| **4** | 恒久側に残すのは「桁の差が在る」といった、値に依らない事実だけにする |

**関連**——`CLAUDE.md` §10.Y〔新しいファイルを作る前に、継続更新ファイルへ「行として」足せないかを先に検討する〕。**本節はその手前の問いである**——足す必要そのものが在るか。

---

*以上。配置 `docs/process/rules-work-map.md`。正本は本書。`AGENTS.md` §5 はポインタ。*
