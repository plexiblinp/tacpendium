# 投入プロンプト: 改善レーン M45 束 2 — playbook ・digest ・テンプレート ・運用の文書 ・code-facts

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（**★指示書ではない**） |
| バージョン | **1.2.1**（2026-10-04・`D-1107`＝`M45-02` ・`M45-04` と並列で投入するため、`docs/process/rules-*.md` の触り方を絞った ・報告の行数）／ **1.2.0**（2026-10-04・`D-1104`＝§2.1 に playbook の改訂 P-1〜P-7 を足した）／ **1.1.0**（2026-10-01・`D-1096`＝§2.3 に retrospective-digest の再蒸留を足した）／ 1.0.0（2026-10-01・`D-1084`） |
| 由来 | `M45-overview` §3 の「改善レーンの束」54 行のうち、**文書を触る 19 行**（束 1 ＝検査 ・`.claude/` の 27 行の残り。`D-1081` の分け方を `D-1084` で直した） |
| いつ投入するか | **★束 1 のマージの後**（束 1 が `scripts/generate-code-facts.sh` を直す。本束はその後で code-facts を再生成する）。`M45-01` ・`M49-01` ・`M43-07` とは並列可 |
| 実機確認 | 不要 |
| 使い方 | **★下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る** |

---

## 0. 先に読むこと（**★貼る対象ではない**）

### 0.1 分け方の修正（`D-1084`）

`D-1081` は束 2 を 21 行としたが、**設計卓の文書を触る 2 行を台帳の掃除へ移した**＝`m40-01-instruction-cites-nonexistent-change-notifica`（`change-number-registry.md` を触る）／ `autonomous-acceptance-criteria-phase5-reference`（`phase5-overview.md` を触る）。**⇒ 束 2 は 19 行、台帳の掃除は 6 行**（27 ＋ 19 ＋ 6 ＋ 2 ＝ 54）。

### 0.2 ブランチ

本書 §0 にセッション自身の手当てを書いた（`D-1082` の保留中も、プロンプトに直接書く形は残す）。

---

## 1. そのまま貼るブロック

---- ここから ----

改善レーンの作業を 1 件お願いします。**playbook ・retrospective-digest ・指示書のテンプレート ・運用の文書 ・code-facts** にまとまっている、台帳の生きている行を片づける作業です。

## 0. ★最初に、作業ブランチを用意してください

1. `git status -sb` を打ってください。
2. 先頭が `## claude/…` なら、そのブランチを使ってください。
3. `## main…` または `## HEAD (no branch)` なら、**作業ブランチを 1 本だけ作ってよい**です（開発者の明示の指示）。名前は、このセッションのシステムの指示が名前を指定していればその名前、無ければ `claude/improve-m45-bundle-2` にしてください。
   - `git branch <作業ブランチ名>` で作り、**切り替えないでください**（`checkout` ・`switch` は禁止です）。
   - **コミットのたびに**、別の呼び出しとして `git branch -f <作業ブランチ名> HEAD` を打ってください。
   - push は `git push origin <作業ブランチ名>` の単一形だけです。
4. **どの状態で始まり、どのブランチを使ったかを、最初の報告と完了報告に書いてください。**
5. **★作業の区切りごとに commit と push をしてください。**

## 1. 守ること

### 1.1 触ってよい所 ・触らない所

- **触ってよい**＝`docs/handover/playbook-*.md` ・`docs/handover/design-instruction-playbook.md`（索引）・`docs/handover/retrospective-digest*.md` ・`docs/instructions/templates/` ・`docs/process/`（`remote-ops.md` を除く）・`docs/handover/code-facts.md`（**再生成だけ**）・本書 §2 の行が名指しした文書 ・`docs/progress/`（報告）。
- **触らない**＝実装（`internal/` ・`web/` ・`cmd/` ・`migrations/` ・`character_data/`）／ `scripts/` ・`.claude/` ・`AGENTS.md` ・`docs/process/remote-ops.md`（束 1 が触った）／ `docs/design/` ／ `go.mod` ・`web/package.json` ／ **`docs/handover/followup-backlog.md` ・`docs/process/parallel-board.md` ・`docs/handover/change-number-registry.md` ・`docs/instructions/*-overview.md`（設計卓の文書。1 文字も編集しない）**／ `docs/handover/docs-map.md`（設計卓が再生成する）。
- **番号は自分で振らないでください。** 要るときは報告に書いてください。

### 1.2 ★本束の決まりごと

1. **1 行ずつ、まず台帳の今の状態を確かめてください。** `docs/handover/followup-backlog.md` を**読んで**、その行の状態欄の最後の注記と、名指しされたファイルの今の中身を突き合わせてください。**すでに解消していたら直さず、「解消済み（根拠）」と報告に書いてください。** 台帳に行が見つからないときも、そう書いてください。
2. **直すのは、その行の「内容」欄が求めていることだけです。** 広げたほうがよいと思ったら、報告に「候補」として書いてください。
3. **同じことを 2 か所に書かないでください。** playbook の本文は分冊（`playbook-*.md`）が正本で、索引（`design-instruction-playbook.md`）は節の行き先だけを持ちます。
4. **★`AGENTS.md` を直す必要があると分かったら、直さずに案を報告に書いてください**（束 1 だけが触る取り決めです）。
5. **★依存の版を上げる ・足す変更はしないでください**（`AGENTS.md` §6）。文書に書くのは事実と提案だけです。
6. **★日付や判断の中身を開発者しか知らないもの**（例＝法務の判断の日付）**は、推測で書かず、「開発者に確かめる」として報告に書いてください。**
7. **heredoc やコミットの本文に、git のサブコマンド名（merge ・fetch ・pull ・stash など）をそのまま書かないでください。**
8. **★本束は `M45-02`（テスト基盤 ・CI）・`M45-04`（定数の二重持ち）と並列で走ります。** 両サブも `docs/process/rules-*.md` を直すため、次を守ってください。
   - **`docs/process/rules-commands-and-env.md` は触らない**（`M45-02` が直す）。
   - **`docs/process/rules-work-map.md` は §4.46（P-3）だけ**を直す。他の節は触らない。
   - **`docs/process/rules-machine-checks.md` は節 ・行を足すだけ**にし、既存の行を書き換えない（`M45-04` が列挙の検査の行を直しうる）。
   - これらのファイルで、§2 の行が上の範囲を超える直しを求めていたら、直さずに「候補」として報告に書いてください。

## 2. やること

**行ごとに §1.2-1 の確かめをしてから直してください。** 「主なファイル」は 2026-09-29 の観測で、今と違うことがあります。

### 2.1 playbook ・digest ・テンプレート

| スラッグ | 主なファイル |
|---|---|
| `meta-version-cell-accumulates-history` | `docs/instructions/phase3/M19-overview.md` ・`docs/instructions/phase4/phase4-overview.md`（**★アーカイブの文書。直すなら、版のセルに履歴を積まない規則をテンプレート側 ・playbook 側に置く形を先に検討する**） |
| `instruction-change-column-lacks-subject` | `docs/instructions/templates/M{N}-{NN}-data.template.md` |
| `data-template-dod-go-test-stale` | `docs/instructions/templates/M{N}-{NN}-data.template.md` |
| `e2e-measurement-env-not-representative` | `docs/handover/playbook-acceptance-and-ledgers.md` ・`docs/handover/retrospective-digest-verify-and-report.md` |
| `no-periodic-lesson-lint-review` | `docs/handover/playbook-kits-and-handover.md` ・`docs/process/rules-machine-checks.md`（**`.claude/commands/next_milestone_kit.md` は触らない**。要るなら案） |
| `design-desk-artifacts-are-all-advance-deliverables` | `docs/handover/playbook-change-and-design-docs.md` |
| `playbook-common-12b1-model-allocation-stale` | `docs/handover/playbook-common.md` |
| `playbook-retired-sections-still-referenced` | `docs/handover/playbook-common.md` ・`docs/handover/playbook-writing-instructions.md` |
| `digest-e620-desk-side-phrase` | `docs/handover/retrospective-digest-verify-and-report.md` ・`docs/handover/retrospective-digest-writing-instructions.md`（**★digest は log から蒸留した派生物。log を源泉に直す。`/retrospective-digest-update` の手順を読んでから**） |
| （行なし・`D-1104`） | **playbook の改訂 P-1〜P-7（開発者が承認した）**＝`docs/process/20261002-playbook-revision-proposal.md` の各案の「本文の案」「追記の案」を、そのとおりの置き場へ反映する。**★§4.78 を足すときは 2 か所を同じ手番で直す**（本文 `playbook-writing-instructions.md` と索引 `design-instruction-playbook.md`。索引の版を 3.1.1 → 3.2.0 にし更新履歴に書く＝playbook §18.7）。P-3 は `docs/process/rules-work-map.md` §4.46。テンプレートは `docs/instructions/templates/`。**★文言は案から変えてよいが、変えたら報告に理由を書く。** `retrospective-log` ・followup の閉じは設計卓が受理で行う。**★本行は §2.3 の digest の再蒸留より前に済ませる** |

### 2.2 運用の文書

| スラッグ | 主なファイル |
|---|---|
| `license-allowlist-missing-categories` | `docs/process/rules-dependency-policy.md` |
| `deps-upstream-stale-5` | `docs/process/rules-dependency-policy.md`（**`go.mod` ・`web/package.json` は触らない**。事実と提案だけ） |
| `instruction-ledger-stale-counts-m24-07` | `docs/progress/phase3/M24-RESEARCH-01-report.md`（**★過去の報告は歴史の記録。書き換えず、追記の注で足りるかを先に検討する**） |
| `repo-folder-structure-cleanup` | `docs/human-notes/codex/README.md`（**`AGENTS.md` §13 の参照を直す必要があれば案だけ**＝§1.2-4。**ファイルを消す ・移す変更は候補だけ**＝消すのは開発者の手番） |
| `process-review-cadence-undefined` | `docs/process/`（契機を置く文書）（**`AGENTS.md` は案だけ**） |
| `process-weight-observation` | `docs/process/`（実施の方法を置く文書）（**`progress-log.md` は索引の行の追記だけ**） |
| `legal-decision-docs-have-no-decision-date` | `docs/legal/combmgr-framedata-legal-decision.html` ・`docs/legal/combmgr-battlelog-source-decision.md`（**★日付は §1.2-6。リポジトリの履歴から言える日付と、開発者に確かめる日付を分ける**） |
| `field-test-blocked-by-devcontainer-port-forward` | `docs/process/public-release-runbook.md` |

### 2.3 code-facts ・digest（★最後に）

| スラッグ | やること |
|---|---|
| `code-facts-stale-17-percent` | **`/regen_code_facts` で再生成する**（束 1 が直した生成器で）。差分の要旨を報告に書く |
| `code-facts-stale-after-m44-05` | 同上（同じ再生成で閉じるか確かめる）。**★束 1 が生成器の取りこぼし（`/api/auth/*` の 4 ルート）を直したので、§4 に 4 行増え §4-1 の誤った 4 件が消える見込み** |
| （行なし・`D-1095`） | **`/retrospective-digest-update` で digest を再蒸留する**（`retrospective-log` §6.6.43＝`E-709`〜`E-727` を設計卓が足した）。差分の要旨を報告に書く |

**★再生成は、このセッションが武装していない（実装ソースが作業ツリーに在る）ことを確かめてから行ってください**（`bash scripts/design-desk-arm.sh --status`）。**`docs-map.md` は再生成しないでください**（設計卓が行います）。

## 3. 完了時にやること

1. 完了報告を `docs/progress/20261001-improvement-lane-m45-bundle-2-completion-report.md` に書いてください（日付は着手日でかまいません）。報告に入れるもの：
   - **開始時のブランチの状態と、使ったブランチ**
   - **§2 の全行の一覧表**＝行ごとに「直した ／ 解消済み（根拠）／ 直さなかった（理由）／ 台帳に無い」と、触ったファイル
   - **`AGENTS.md` の直しの案**（あった場合。§1.2-4）
   - **開発者に確かめること**（§1.2-6）
   - **消す ・移す候補**（あった場合）
   - **code-facts の再生成の差分の要旨**
   - **`followup-backlog.md` の更新の候補**（行ごとの「閉じる ／ 部分 ／ そのまま」。**★あなたは台帳を書かない**）
2. `docs/progress/progress-log.md` に索引の行を 1 行足してください。
3. 次の検査を回し、出力を報告に貼ってください。
   ```
   bash scripts/check-artifact-integrity.sh
   bash scripts/check-md-emphasis.sh
   bash scripts/check-instruction-format.sh
   bash scripts/check-doc-refs.sh
   bash scripts/check-stop-discipline.sh
   bash scripts/check-progress-log-index.sh
   bash scripts/check-doc-inventory.sh
   bash scripts/check-derived-docs.sh
   bash scripts/check-md-emphasis.sh docs/progress/<本束の完了報告>
   ```
4. **時間切れ ・往復の上限で止めるときは、残りを完了報告の末尾に「§J 行の原稿」として書いて止めてください**（`AGENTS.md` §9。必須 5 フィールド＝ID ／ 発生元 ／ 未解消の理由 ／ 再開に必要な条件 ／ 記録日 ・状態）。**記録して止めるのは正規の完了の形です。**
5. commit と push をして、完了報告のパスとブランチ名を最後に書いてください。

---- ここまで ----

---

## 2. 渡すもの

| # | もの | どうする |
|---|---|---|
| 1 | §1 の貼るブロック | `---- ここから ----` から `---- ここまで ----` までをそのまま貼る |

**添付は不要である。`main` から起動すれば、必要なファイルはツリーに在る。**

---

*以上、投入プロンプト 1.1.0。*
