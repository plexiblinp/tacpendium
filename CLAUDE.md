# Tacpendium (SF6 Combo Manager) - Claude Code Instructions

@AGENTS.md

---

> **本ファイルの位置づけ**
>
> **★★★プロジェクト規約の正本は `AGENTS.md` である**（2026-09-21・改善レーン束 C で反転。followup `claude-md-to-agents-md-unification` 段 1・2）。上の `@AGENTS.md` は Claude Code のインポート記法で、**起動時に `AGENTS.md` の全文が展開されて読み込まれる**（公式推奨パターン）。
>
> **★なぜ `CLAUDE.md` を残すのか**——`CLAUDE.md` が存在すると Claude Code は `AGENTS.md` を*直接は*読まない仕様であり（`CLAUDE.md` が優先される）、インポートで橋渡しする必要があるため。**開発者の指定は 3 段で、(1) 正本化 と (2) `@AGENTS.md` インポート化 は済んでいる。(3) `CLAUDE.md` の削除は安定稼働を確認してから別手番で行う**（★前提＝`web/CLAUDE.md` が在ると `web/` 配下で `AGENTS.md` が読まれなくなる。root を消すだけでは完結しない）。
>
> **⇒ 規約を書き足す・直すときは `AGENTS.md` を編集すること。本ファイルは規約を 1 行も持たない。**
>
> **【2026-09-22】束 C が暫定で残していた 2 つのブロックは撤去した**——Git 権限の記述（§7・§10）は `.claude/settings.json` の変更（`D-929`）の着地を受けて実態へ直し `AGENTS.md` §7・§10 へ移した ／ 停止規律のポインタは `scripts/check-stop-discipline.sh` が `AGENTS.md` §9 を見るようになったため不要になった。

---

*以上。規約の本文は `AGENTS.md` にある。*
