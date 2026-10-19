# 投入プロンプト: 改善レーン——製造の入口でブランチを確かめる（`main` で始まったセッションの検出と補い方）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-10-13・`D-1145`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす） |
| 題 | 製造 CLI の入口で「いまどのブランチか」を確かめ、`main` ・detached HEAD なら止めて開発者に聞く ／ 補い方を `remote-ops.md` に書く |
| 目的 | **製造のセッションが claude/ ブランチの無い `main` で起動する事象が、直近の 2 本（`M52-04` ・`M52-05`）で続けて起きた。** 製造 CLI の手順にブランチの確認が無く、2 本とも開発者が「いまのブランチはどこか」と問うまで誰も気づかなかった。気づかないまま進むと、コミットが `main` に積まれ、push の段で止まる |
| 前提 | (1) `git branch` は allow、`git checkout` ・`git switch` は deny（`.claude/settings.json`）。(2) push は `git push origin claude/<名前>` の単一形だけ（`pre-push-guard.sh`）。(3) **`.claude/settings.json` ・フックの挙動を変えない**（触るなら開発者が当てる＝`remote-ops.md` §6.3）。**どれかが崩れていたら、作業を始めずに報告する** |
| 追跡 | followup `session-started-on-main-without-claude-branch` |
| 実施時期 | すぐ（プロセスの文書だけ。リリースのサブと並列可） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- **原因はプラットフォームの側**（セッションの起動で claude/ ブランチが作られなかった）。コンテナからは確かめられない。本束は「起きても気づける ・補える」を作る。
- **補い方は実測で機能した形**（`M52-04` ・`M52-05`・設計卓の交代の手順 −1）＝`git branch <名前>` → 単一形の push → 追加のコミットの後は `git branch -f <名前> HEAD` → 再 push。
- **寿命**: 完了報告が設計卓に受理されたら、本ファイルを削除する（README §5）。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。小さな束を 1 つだけ行います。

## 立ち位置

- **武装しないこと**（`scripts/design-desk-arm.sh` を実行しない）。
- **`docs/process/parallel-board.md` と `docs/handover/followup-backlog.md` を編集しないこと**（書き手は設計卓だけ＝裁定 `D-838`）。
- **番号を自分で振らないこと**（CHANGE ・裁定 ・計測点 等）。
- **`.claude/settings.json` ・`.claude/hooks/` の挙動を変えないこと**（変えたほうがよい点は報告に案として書く）。
- 出力は**完了報告 1 本**＝`docs/progress/20261013-improvement-lane-branch-guard-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。

## 何が困っているか

製造のセッション（`/ipf` 等）が、claude/ ブランチの無い `main` のまま始まることがある（直近の 2 本で続けて起きた）。

- `git checkout` ・`git switch` は deny のため、エージェントはブランチを作って切り替えられない。
- `git push origin HEAD:claude/…` の refspec 形は `.claude/hooks/pre-push-guard.sh` が止める。`cd …;` を前置きした push や、パイプへ通した push も複合コマンドとして止まる。
- **製造 CLI の手順にブランチの確認が無い**ため、開発者が問うまで誰も気づかなかった。

実測で機能した補い方＝`git branch claude/<名前>`（今の HEAD に名前を付ける。切り替えない）→ `git push origin claude/<名前>`（単一形）→ 追加のコミットの後は `git branch -f claude/<名前> HEAD` を別の呼び出しで打ってから、また単一形で push。副作用＝ローカルの `main` が `origin/main` より進む（リモートの `main` には届かない）。

## やること

1. **製造 CLI の入口にブランチの確認を足す。** 対象＝`.claude/commands/` の `implement_plan.md` ・`implement_plan_full.md` ・`incorporate_plan.md` ・`research_plan.md` ・`review_plan.md`（`_wt` 版は worktree のガードを持つので、同じ確認が要るかを見て判断し、報告に書く）。
   - 手順の最初（指示書を読む前）に `git branch --show-current` を打つ。
   - 結果が `main` ・空（detached HEAD）なら、**作業を始めずに開発者へ聞く**（「claude/ ブランチがありません。`claude/<案>` を作ってよいか」）。開発者が許したら上の補い方で進める。
   - 文面は既存の手順の書き方に揃える。
2. **`docs/process/remote-ops.md` の見出し「## 6」の中に、「`main` で始まったとき」の手順を書く**（上の補い方 ・副作用 ・やってはいけない形＝refspec 形 ・複合コマンド）。見出しの文字列は `grep -n '^##' docs/process/remote-ops.md` で確かめてから書く。
3. **Codex の側の派生物**（`.codex/` ・リポジトリ Skill `tacpendium-manufacturing-workflow`）に同じ確認が要るかを `docs/human-notes/codex/README.md` の同期の規則で判断し、要るなら `/sync_codex_config` の手順で反映する。要らなければ理由を報告に書く。
4. **`.claude/hooks/session-start.sh` が `main` での起動を警告する案**は、実装せずに報告に案として書く（フックは git に書き込まない方針。警告の文面と出す条件だけ）。

## 完了条件

- 1〜4 の結果がある。
- 検査が緑＝`bash scripts/check-artifact-integrity.sh` を最初に、`check-md-emphasis.sh` ・`check-doc-refs.sh`。コマンドの一覧に関わるなら `/sync_command_catalog` の観点で `docs/human-notes/custom-commands.md` との食い違いが無いこと。
- `git diff --stat` を報告に貼る（`.claude/commands/` ・`docs/process/remote-ops.md` ・必要なら `.codex/` ・報告 ・progress-log だけのはず）。
- コミットして、自分の `claude/` ブランチへ push する（`git push origin <ブランチ名>` の単一形。**このセッション自身が `main` で始まったら、まず開発者に聞いてから上の補い方で進める**）。

## やらないこと

- ボード ・followup ・`docs/design/` の編集。
- `.claude/settings.json` ・フックの挙動の変更。
- 番号の自採番。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
