# 投入プロンプト: 改善レーン M45 束 1 — 検査のスクリプト ・`.claude/` ・`AGENTS.md` ・`remote-ops.md`

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（**★指示書ではない**） |
| バージョン | **1.1.1**（2026-10-01・`D-1084`＝§0.1 の数を直した）／ 1.1.0（2026-10-01・`D-1082`＝**ブランチ ・git まわりの 3 件を保留**）／ 1.0.0（2026-10-01・`D-1081`） |
| 由来 | `M45-overview` §3 の「改善レーンの束」（`M45-RESEARCH-01` が「改善レーンで済む」とした 54 行）のうち、**検査 ・`.claude/` ・`AGENTS.md` ・`remote-ops.md` を触る 27 行** ＋ **設計卓の棚卸し `D-1078` の F1〜F3**。**★うち F1 と 2 行 ・`cloud-session-detached-head` は保留**（§0.15） |
| 並列 | **`M45-01` ・`M49-01` ・`M43-07` と並列可**（触るのは `docs/` ・`scripts/` ・`.claude/` だけ）。**★`D-335`＝並走中は検査のベースラインの定数を動かさない**（§1.2-4） |
| 実機確認 | 不要（`.claude/settings.json` の変更だけは開発者が当てる＝§1.2-5） |
| 使い方 | **★下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る** |

---

## 0. 先に読むこと（**★貼る対象ではない**）

### 0.1 54 行の分け方（設計卓）

| 束 | 行数 | 中身 | 状態 |
|---|---|---|---|
| **束 1（本書）** | 27 ＋ F1〜F3 ＋ 1 | 検査のスクリプト ・`.claude/` ・`AGENTS.md` ・`remote-ops.md` | **投入できる** |
| 束 2 | 19 | playbook ・digest ・テンプレート ・運用の文書 ・code-facts | **束 1 のマージの後**（`docs/handover/session-prompts/20261001-improvement-lane-m45-bundle-2.md`） |
| 台帳の掃除（設計卓） | 6 | `followup-backlog.md` ・ボード ・registry ・overview を直す行 | **済み**（`D-1084`） |
| `M45-02` | 2 | `stop-test-hook-lacks-count-1` ・`ci-count1-machine-check`（`Makefile` ・`.github/workflows` を触る。**`M49-01` が `Makefile` を触るため改善レーンに入れない**） | `M45-02` の三点セット |

**計 54 行**（27 ＋ 19 ＋ 6 ＋ 2）。

### 0.15 ★保留（2026-10-01・`D-1082`）

**開発者の連絡**＝Claude Code on the web の「各タスクに独立したセッションと独立したブランチが与えられる」挙動が壊れているようで、**web 側の一時的な不具合を疑っている。⇒ ハーネスを直すのではなく、`ipf` の起動時の一時的な手当てで対処する。改善レーンのうちブランチ（checkout）まわりはいったん保留。**

**⇒ 本束から外して保留にしたもの**＝**F1**（開始時のブランチの手順を `remote-ops.md` §6 に正本化）／ followup `cloud-session-detached-head` ／ `manufacturing-branch-base-lags-design-desk` ・`design-desk-armed-cannot-integrate`（git のフック ・取り込みの規律を触るため。web 側の挙動が分かってから決める）。**F2 は残す**（`AGENTS.md` §7 と食い違う commit ・push の古い規則を、`AGENTS.md` §7 を指す形に直すだけ。ブランチの手順は書かない）。**本書 §0 の手順は残す**（本束のセッション自身の一時的な手当てであり、ハーネスの変更ではない）。

### 0.2 ブランチ（`M-239` ・`D-1078` F1）

**依頼文にブランチの扱いを書く**——本書の §0 がそれに当たる。**F1 を直すのが本束なので、本束のセッションはまだ直っていないコマンドで動く。⇒ 手順をプロンプトに直接書いた。**

---

## 1. そのまま貼るブロック

---- ここから ----

改善レーンの作業を 1 件お願いします。**検査のスクリプト ・`.claude/` のコマンドとフック ・`AGENTS.md` ・`docs/process/remote-ops.md`** にまとまっている、台帳の生きている行を片づける作業です。

## 0. ★最初に、作業ブランチを用意してください

1. `git status -sb` を打ってください。
2. 先頭が `## claude/…` なら、そのブランチを使ってください。
3. `## main…` または `## HEAD (no branch)` なら、**作業ブランチを 1 本だけ作ってよい**です（開発者の明示の指示）。名前は、このセッションのシステムの指示が名前を指定していればその名前、無ければ `claude/improve-m45-bundle-1` にしてください。
   - `git branch <作業ブランチ名>` で作り、**切り替えないでください**（`checkout` ・`switch` は禁止です）。
   - **コミットのたびに**、別の呼び出しとして `git branch -f <作業ブランチ名> HEAD` を打ってください。
   - push は `git push origin <作業ブランチ名>` の単一形だけです（フラグ ・`cd` ・パイプと組み合わせない）。
4. **どの状態で始まり、どのブランチを使ったかを、最初の報告と完了報告に書いてください。**
5. **★作業の区切りごとに commit と push をしてください。** クラウドの環境は回収されると消えます。

## 1. 守ること

### 1.1 触ってよい所 ・触らない所

- **触ってよい**＝`scripts/` ・`.claude/commands/` ・`.claude/hooks/` ・`AGENTS.md` ・`docs/process/remote-ops.md` ・`docs/process/rules-*.md` ・`docs/process/rules-machine-checks.md` ・本書 §2 の行が名指ししたファイル ・`docs/progress/`（報告）。
- **触らない**＝`internal/` ・`web/` ・`cmd/` ・`migrations/` ・`character_data/` ・`Makefile` ・`.github/` ・`go.mod` ・`web/package.json`（実装のサブが並走している）／ `docs/design/` ／ **`docs/handover/followup-backlog.md` と `docs/process/parallel-board.md`（1 文字も編集しない）**／ `CLAUDE.md`（消さない ・弱めない）。
- **番号**（裁定 ・CHANGE ・計測点）**は自分で振らないでください。** 要るときは報告に書いてください。

### 1.2 ★本束の決まりごと

1. **1 行ずつ、まず台帳の今の状態を確かめてください。** `docs/handover/followup-backlog.md` を**読んで**、その行の状態欄の最後の注記と、名指しされたファイルの今の中身を突き合わせてください。**すでに解消していたら直さず、「解消済み（根拠）」と報告に書いてください。** 台帳に行が見つからないときも、そう書いてください。
2. **直すのは、その行の「内容」欄が求めていることだけです。** 広げないでください。広げたほうがよいと思ったら、報告に「候補」として書いてください。
3. **同じことを 2 か所に書かないでください。** 手順や規則の正本は 1 か所に置き、ほかの所はそこを指す 1 行にしてください（このリポジトリでは、2 か所に持った情報は必ず片方が古くなります）。
4. **★検査のベースラインの定数**（`scripts/check-md-emphasis.sh` ・`scripts/check-instruction-format.sh` ・`scripts/check-enum-sync.sh` などの `BASELINE_*`）**は動かさないでください**（裁定 `D-335`。並走している実装のサブが、同じ定数で判定しています）。誤検知を直した結果、ベースラインを下げられるようになったら、**下げてよい値を報告に書くだけ**にしてください。設計卓が並走の無い手番で下げます。
5. **★`.claude/settings.json` は、自分では当てられません**（`[Self-Modification]` で止まります）。変更が要る行は、**当てる差分（JSON）を報告に書き、開発者が当てる**形にしてください。
6. **フックやスクリプトを直したら、その自己検査を回してください。** 自己検査が無いものは、直した振る舞いが変わったことを示す確認（壊すと赤 ・直すと緑）を報告に貼ってください。
7. **heredoc やコミットの本文に、git のサブコマンド名（merge ・fetch ・pull ・stash など）をそのまま書かないでください。** フックがコマンドの文字列全体を見て止めます。

## 2. やること

### 2.1 ★まず F1〜F3（設計卓の棚卸し `D-1078`）

| # | 直すこと |
|---|---|
| ~~**F1**~~ | **★保留（`D-1082`）。本束では触らない。** web 側の一時的な不具合が疑われるため、開始時のブランチの手順の正本化は、挙動が分かってから決める。 |
| **F2** | **`AGENTS.md` §7 ・§10 と食い違う古い git の規則**＝`next_milestone_kit` ・`next_phase_kit`（「commit / push … すべて開発者が行う」）／ `cleanup_docs`（「push … 行わない」）／ `memo_someday_cleanup`（「commit … 原則開発者」）。`AGENTS.md` は commit を許し、`claude/` への push を許している。⇒ **`AGENTS.md` に合わせる**（`AGENTS.md` §7 を指す 1 行にする。**★ブランチの作り方 ・切り替えの手順は書かない**＝F1 の保留）。 |
| **F3** | **「必要に応じて読む」**＝`implement_plan`（設計書）・`implement_plan_full`（同）・`research_plan`（指示書 §3.1 の設計書）・`update_progress_summary` ・`next_milestone_kit` と `next_phase_kit` の Step 7。⇒ **「何を ・いつ読むか」を言い切る形へ**（例＝「指示書 §3.1 が挙げた節は必ず読む」）。 |

**★直したコマンドは `/sync_command_catalog` の監査に当たるか、`.codex/` の同期**（`docs/human-notes/codex/README.md` の同期ルール）**に当たるかを確かめ、当たるなら報告に書いてください**（同期そのものは本束ではやらない）。

### 2.2 台帳の 25 行（**★27 行のうち 2 行は保留**＝§0.15）

**行ごとに §1.2-1 の確かめをしてから直してください。** 「主なファイル」は `M45-RESEARCH-01` の観測で、今と違うことがあります。

**(b) 検査のスクリプト**

| スラッグ | 主なファイル |
|---|---|
| `doc-version-footer-drift` | `scripts/check-instruction-format.sh`（`docs/instructions/phase3/M14-overview.md` は読むだけ） |
| `md-emphasis-baseline-per-lane-drift` | `scripts/check-enum-sync.sh` |
| `check-guard-cannot-see-partial-extraction` | `scripts/generate-code-facts.sh` |
| `check-doc-inventory-except-only-references` | `scripts/check-doc-inventory.sh` |
| `check-enum-sync-misses-size-suffix` | `scripts/check-enum-sync.sh`（`internal/model/combo.go` は読むだけ） |
| `report-class-subs-outside-index-check` | `scripts/check-progress-log-index.sh` |
| `md-emphasis-check-fenced-block-false-positive` | `scripts/check-md-emphasis.sh` |
| `md-emphasis-multiline-emphasis-false-positive` | `scripts/check-md-emphasis.sh` |
| `docs-map-has-no-incomplete-tree-guard` | `scripts/generate-docs-map.sh` |
| `check-md-emphasis-is-not-portable` | `scripts/check-md-emphasis.sh`（**★版の固定や新しい依存が要るなら、足さずに提案だけ**＝`AGENTS.md` §6） |
| `followup-backlog-detached-rows-invisible-to-checker` | `scripts/check-followup-backlog.sh` |
| `code-facts-presets-note-stale` | `scripts/generate-code-facts.sh`（**code-facts の再生成は本束ではしない**。生成器を直すだけ） |
| `work-map-marker-unchecked` | `scripts/check-completion-report-md-emphasis.sh` |
| `playbook-index-body-sync-unchecked` | `scripts/`（新しい検査を足すなら、既存の検査で足りないことを先に示す） |
| `artifact-integrity-marker-message-generic` | `scripts/check-artifact-integrity.sh` |
| `doc-refs-check-skips-root-docs` | `scripts/collect-doc-refs.sh` ・`scripts/check-doc-refs.sh` |
| `check-baseline-history-comments-stale` | `scripts/check-instruction-format.sh` ・`scripts/check-md-emphasis.sh`（**コメントだけ。定数は §1.2-4**） |

**(d) `AGENTS.md` ・`remote-ops.md` ・`.claude/`**

| スラッグ | 主なファイル |
|---|---|
| `claude-md-ctx-convention-exception` | `AGENTS.md` |
| `bulk-rename-must-exclude-check-scripts` | `AGENTS.md`（TEMPLATE NOTE の部分） |
| `sqlite3-cli-absent-for-adhoc-db-inspection` | `.claude/hooks/session-start.sh` ・`docs/process/remote-ops.md`（**★ツールを入れる変更は提案だけ**） |
| `dev-db-absent-in-cloud-session` | `docs/process/remote-ops.md` ・`scripts/dev-throwaway-db.sh` ・`docs/instructions/templates/M{N}-RESEARCH-{NN}-{slug}.template.md` |
| `design-desk-rotation-relax` | `docs/process/remote-ops.md` ・`.claude/hooks/design-desk-guard.sh` |
| `messaging-bypasses-design-desk-guard` | `.claude/settings.json`（§1.2-5）・`.claude/hooks/design-desk-guard.sh` |
| `discipline-to-hook-promotion` | `.claude/settings.json`（§1.2-5）・`.claude/hooks/post-edit-check.sh` |
| `docs-map-regenerated-by-both-desk-and-manufacturing` | `.claude/commands/implement_plan.md` ・`.claude/commands/implement_plan_full.md` ・`docs/process/rules-work-map.md` |

**★`design-desk-guard.sh` ・`git-integrate-guard.sh` を緩める変更は、緩めた範囲と、それで開く経路を報告に書いてください。** 安全のための門なので、開発者が判断します。

## 3. 完了時にやること

1. 完了報告を `docs/progress/20261001-improvement-lane-m45-bundle-1-completion-report.md` に書いてください（日付は着手日でかまいません）。報告に入れるもの：
   - **開始時のブランチの状態と、使ったブランチ**（§0）
   - **F2 ・F3 と 25 行の一覧表**＝行ごとに「直した ／ 解消済み（根拠）／ 直さなかった（理由）／ 台帳に無い」と、触ったファイル
   - **下げてよいベースラインの値**（§1.2-4。下げていないこと）
   - **開発者が当てる `.claude/settings.json` の差分**（§1.2-5）
   - **門を緩めた範囲と開く経路**（あった場合）
   - **`followup-backlog.md` の更新の候補**（行ごとの「閉じる ／ 部分 ／ そのまま」。**★あなたは台帳を書かない**。設計卓が転記します）
   - **束 2 や `M45-02` に送ったほうがよいと気付いたこと**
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
   bash scripts/check-followup-backlog.sh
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

*以上、投入プロンプト 1.1.1。*
