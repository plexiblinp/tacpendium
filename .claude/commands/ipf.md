---
description: implement_plan_full の短縮エイリアス
argument-hint: <指示書ファイル名 または接頭語 例: M20-01>
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(ls:*), Bash(find:*), Bash(grep:*), Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git add:*), Bash(git commit:*), Agent
---

本コマンドは `implement_plan_full` の**短縮エイリアス**です。**独自の手順は一切ありません。**

引数 `$ARGUMENTS` をそのまま用いて `.claude/commands/implement_plan_full.md` を Read し、その手順（引数バリデーション・**Phase A / B / C / D-0 / D** の全 Phase・fresh subagent でのレビュー・自動トリアージ取り込み・**完了報告と `progress-log` 索引行の記録**を含む）に厳密に従って実行してください。

> **★本ファイルに手順を複製しないこと。** 正本は `.claude/commands/implement_plan_full.md` の 1 本だけです（同じ規則を複数箇所へ重ねて書くと、覆ったときに同時に腐る＝計測点 `M-196`）。
