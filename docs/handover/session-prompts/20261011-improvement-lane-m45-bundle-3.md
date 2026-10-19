# 投入プロンプト: 改善レーン M45 束 3 — E2E ・CI の運用 ・テンプレート ・規約の小さな残り

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（**★指示書ではない**） |
| バージョン | **1.0.0**（2026-10-11・`D-1119`） |
| 由来 | `M45-02` ・`M45-04` ・束 2 ・スマホの PoC の受理で出た followup の生きている行（11 行） |
| いつ投入するか | **今すぐ**。`M45-05`（依存の更新）・`M52-RESEARCH-01`（read-only）と並列可 |
| 実機確認 | **一部あり**＝§2.1 の 1 行目（devContainer で `make e2e` が全数緑になるかを開発者が確かめる） |
| 使い方 | **★下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る** |

---

## 0. 先に読むこと（**★貼る対象ではない**）

- **ブランチの手当ては書いていない**（`D-1118`＝web 側の不具合が直った）。
- **並列の手当て**＝`M45-05` は `web/package.json` ・lockfile ・`go.mod` ・`go.sum` を直す。本束はそれらを触らない。

---

## 1. そのまま貼るブロック

---- ここから ----

改善レーンの作業を 1 件お願いします。**E2E ・CI の運用 ・テンプレート ・規約**に残っている、台帳の生きている行を片づける作業です。アプリの振る舞いは変えません。

## 1. 守ること

### 1.1 触ってよい所 ・触らない所

- **触ってよい**＝`web/e2e/`（spec ・`tsconfig.json`）・`web/playwright.config.ts`（型検査に入れるための最小の直し）・`.github/workflows/pr-checks.yml` ・`Makefile`（E2E の呼び方だけ）・`docs/instructions/templates/` ・`.claude/commands/`（コード例の直しだけ）・`.codex/`（`/sync_codex_config` の出力だけ）・`docs/handover/playbook-*.md` ・`docs/handover/design-instruction-playbook.md`（索引）・`docs/process/rules-*.md` ・`AGENTS.md`（§2.2 の 1 行だけ）・`README.md` ・`docs/usermanual/`（§2.2 の 1 行だけ）・`docs/progress/`（報告）。
- **触らない**＝実装（`internal/` ・`web/src/` ・`cmd/` ・`migrations/` ・`character_data/`）／ **`web/package.json` ・`web/pnpm-lock.yaml` ・`go.mod` ・`go.sum`（`M45-05` が直す）** ／ `.devcontainer/` ／ `release.yml` ・`nightly-crossbuild.yml` ／ `docs/design/` ／ **`CLAUDE.md`（1 文字も触らない。`@AGENTS.md` のインポートの形を維持する＝開発者の決定）** ／ **`docs/handover/followup-backlog.md` ・`docs/process/parallel-board.md` ・`docs/handover/change-number-registry.md` ・`docs/instructions/*-overview.md`（設計卓の文書）** ／ `docs/handover/docs-map.md`。
- **番号は自分で振らないでください。** 要るときは報告に書いてください。

### 1.2 ★本束の決まりごと

1. **1 行ずつ、まず台帳の今の状態を確かめてください。** `docs/handover/followup-backlog.md` を**読んで**、その行の状態欄の最後の注記と、名指しされたファイルの今の中身を突き合わせてください。**すでに解消していたら直さず、「解消済み（根拠）」と報告に書いてください。**
2. **直すのは、その行の「内容」欄が求めていることだけです。** 広げたほうがよいと思ったら、報告に「候補」として書いてください。
3. **依存の版を上げる ・足す変更はしないでください**（`AGENTS.md` §6）。新しい道具が要るなら、提案として報告に書いてください。
4. **CI の変更は、この環境では回せません。** 変えた `pr-checks.yml` は、PR の CI で確かめる点を報告に書いてください。**★job の名前（必須 check の登録名）は変えないでください。**
5. **否定形確認は「変えた形の逐語」と「旧い前提の語」の 2 系統で、リポジトリ全体（歴史の記録を除く）を走査してください。**
6. **heredoc やコミットの本文に、git のサブコマンド名（merge ・fetch ・pull ・stash など）をそのまま書かないでください。**

## 2. やること

### 2.1 E2E ・CI（★先に）

| スラッグ | やること |
|---|---|
| `m44-05-nav-overflow-depends-on-environment` | **★優先。** `web/e2e/m44-05-layout-and-titles.spec.ts` の「幅 800 でナビがはみ出す」前提を、**はみ出す幅をその場で測ってから使う形**に直す（フォントに依らない）。**devContainer に日本語のフォントを入れる案は、道具の追加なので提案だけ**（`.devcontainer/` は触らない）。**直したら、開発者に devContainer で `make e2e` を回してもらい、全数が緑か（flaky 0）を確かめてもらう** |
| `pr-checks-skip-docs-only` | `pr-checks.yml` に (1) **最初に軽い job で変わったファイルを調べ、docs だけなら重い job（`go test` ・`go test (debug tag)` ・`web test (Vitest)`）を `if:` で飛ばす**（**ワークフロー全体の `paths` ・`paths-ignore` は使わない**＝飛ばされた必須 check が pending のまま止まる。`if:` で飛ばした job は skipped＝成功扱い）／ (2) **`workflow_dispatch` を足し、手動で走らせられるようにする**。「docs だけ」の判定の範囲（`docs/` ・`*.md` 等）を報告に書く。**★`.github/` ・`scripts/` ・`.claude/hooks/` ・`Makefile` の変更は「docs だけ」に入れない** |
| `playwright-config-not-type-checked` | `web/playwright.config.ts` を型検査（`pnpm typecheck:e2e`）の対象に入れる（`web/e2e/tsconfig.json` の `include` 等）。出た型の誤りは、振る舞いを変えない範囲で直す |
| `pnpm-e2e-interrupted-exits-zero` | `pnpm e2e` をプロセスグループへの SIGINT で止めると、途中でも終了コードが 0 になる件。**`make e2e` ・`e2e-only` の経路で、途中で止まったら非 0 になるようにする**（`node_modules/.bin/playwright` を直接呼ぶ ／ ログの `interrupted` を見る、のどちらか。選んだ理由を書く） |

### 2.2 テンプレート ・コマンド ・規約

| スラッグ | やること |
|---|---|
| `templates-and-cli-go-test-count1-examples` | 行の「内容」欄に名指しされた箇所（テンプレート 3 本の行 ・製造コマンド 3 本のコード例 ・`add_e2e_spec.md` の `pnpm typecheck:e2e`）を直す。**直したら `scripts/check-go-test-count1.sh` の対象に製造コマンドを足すかを提案として書く**（`scripts/` は触らない） |
| `sync-codex-after-m45-02` | **`/sync_codex_config` を打つ**（`M45-02` で `AGENTS.md` と Stop フックが変わった。本束の `.claude/commands/` の直しも同じ手番で同期する）。差分の要旨を報告に書く |
| `enum-sync-rule-for-non-model-values` | 「`internal/model` の外の値は、正本の側のテストが写しのファイルを読んで突き合わせる」型を、**playbook §4.8（指示書を書く側）と `docs/process/rules-*.md` の適切な所（実装する側）**に書く。**★`.claude/rules/enum-sync.md` だけに書かない**（Codex から見えない＝`AGENTS.md` §13） |
| `playbook-460-mechanism-paragraph-stale` | playbook §4.60 の「製造は取り込み系の git 操作も `mcp__*` もすべて `deny`」を今の形に直す（取り込み系は 2026-09-21 に allow へ移った＝`AGENTS.md` §7） |
| `agents-md-process-review-line` | `AGENTS.md` に 1 行足す（文案＝`docs/progress/20261001-improvement-lane-m45-bundle-2-completion-report.md` §2-1）。**§9 の後か §10.Y の後。節番号は付け替えない。`CLAUDE.md` は触らない** |
| `password-initial-setup-unauthenticated-window` | `README.md` と、配布物の README（`docs/usermanual/dist-readme.txt`）の LAN の説明に「**LAN を有効にする前にパスワードを決める**」を 1 行ずつ足す（開発者の決定＝コードは変えない） |

**playbook ・テンプレートを直したら、索引（`design-instruction-playbook.md`）の版と更新履歴を上げてください**（playbook §18.7）。

## 3. 完了時にやること

1. 完了報告を `docs/progress/20261011-improvement-lane-m45-bundle-3-completion-report.md` に書いてください。報告に入れるもの：
   - **§2 の全行の一覧表**＝行ごとに「直した ／ 解消済み（根拠）／ 直さなかった（理由）」と、触ったファイル
   - **PR の CI で確かめること**（§1.2-4）
   - **開発者に確かめてもらうこと**（devContainer の `make e2e` の結果 ・道具の追加の提案）
   - **`followup-backlog.md` の更新の候補**（行ごとの「閉じる ／ 部分 ／ そのまま」。**★あなたは台帳を書かない**）
2. `docs/progress/progress-log.md` に索引の行を 1 行足してください。
3. 次の検査と、段 (ii) の全数（`make test-go` ・`make test-go-debug` ・`cd web && pnpm test -- --run && pnpm lint && pnpm typecheck:e2e` ・`make e2e`）を回し、出力を報告に貼ってください。
   ```
   bash scripts/check-artifact-integrity.sh
   bash scripts/check-md-emphasis.sh
   bash scripts/check-instruction-format.sh
   bash scripts/check-doc-refs.sh
   bash scripts/check-go-test-count1.sh
   bash scripts/check-progress-log-index.sh
   bash scripts/check-doc-inventory.sh
   bash scripts/check-md-emphasis.sh docs/progress/<本束の完了報告>
   ```
4. **時間切れ ・往復の上限で止めるときは、残りを完了報告の末尾に「§J 行の原稿」として書いて止めてください**（`AGENTS.md` §9。必須 5 フィールド）。**記録して止めるのは正規の完了の形です。**
5. commit と push をして、完了報告のパスとブランチ名を最後に書いてください。

---- ここまで ----

---

## 2. 渡すもの

| # | 何を | どう |
|---|---|---|
| 1 | §1 の貼るブロック | `---- ここから ----` から `---- ここまで ----` までをそのまま貼る |

---

*以上、改善レーン M45 束 3 の投入プロンプト 1.0.0。配置 `docs/handover/session-prompts/20261011-improvement-lane-m45-bundle-3.md`。*
