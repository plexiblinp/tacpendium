# 投入プロンプト: 製造卓に PR を見張る権限を与える（`mcp__*` の一括 deny を、フックの許可リストへ）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-17・`D-1368`） |
| 宛先 | **武装しない** Claude Code セッション（`main` から起こす。`.claude/` が見える作業ツリー）。**GitHub MCP の道具が見えるクラウドのセッション**（道具の名前の全数を実物で取るため） |
| 題 | `.claude/settings.json` の `mcp__*` の一括 deny を外し、PreToolUse フックで「名指しで許した MCP の道具だけを通す」形にする差分と確かめ方を作る |
| 目的 | 製造のセッションが自分の PR を見張り（CI の赤 ・レビューのコメントを受け取り）、`claude/` ブランチへの push で直せるようにする（followup `manufacturing-pr-watch-permission`。開発者の要望 2026-11-17） |
| 前提 | **開発者の決定（2026-11-17）**＝(1) 許すのは**見張りと読むだけ**（PR の見張りの購読 ・解除 ・PR ・CI ・コメントを読む道具）。コメントの返信 ・PR の作成 ・merge ・ファイルの作成 ・更新 ・push ・ブランチの作成は許さない ／ (2) **漏れの防ぎ方＝フックの許可リスト**（`design-desk-guard.sh` と同じ型。GitHub MCP に新しい書く道具が増えても通らない）／ (3) **揃えるのは製造（Claude）だけ**（設計卓は武装中は今のまま止める ・Codex は使ってみてから）。**セキュリティは無料の範囲**＝ブランチ保護を前提にしない |
| 並列 | 【2026-11-17】AGENTS.md を軽くするセッションは main に入った（`D-1377`）。**main から起こせば、その変更の上で作業するので重なりは無い**（`AGENTS.md` §7 が Git の正本 ・§10 は禁止の一覧。分冊 ・コマンドの★は外れた）。 改善レーン 束 9（`.claude/hooks/stop-test.sh` を触る）とは**同じ `.claude/` を触る** ⇒ 並べるなら後にマージする側が取り込みの後に数え直す。画面のサブ（`M58-02` ・`M56-03`）とは並列でよい。**AGENTS.md を軽くするセッションが §7 ・§10 を縮める** ⇒ 文書の追随の原稿は、向こうが先に main に入っていたら縮めた後の §7 に当てて書く |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- **settings の変更は開発者が当てる**（束 8b の Stop フックと同じ型）。セッションはフックの本体 ・自己検査 ・settings の差分 ・確かめ方を作り、開発者が当てて実機で確かめる。
- 受理で設計卓が `docs/process/remote-ops.md` §6 ・`AGENTS.md` §10 の「MCP ツール（`mcp__*`）は deny」の記述を直す手番を決める（`AGENTS.md` は改善レーンの束か、このセッションの差分として開発者が当てる）。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。製造のセッションが自分の PR を見張れるように、MCP の道具の許し方を変える差分を作ります。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/manufacturing-pr-watch` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。push は `git push origin <作業ブランチ名>` の単一形だけ。
2. `bash scripts/check-artifact-integrity.sh` を回す。
3. 読む＝`.claude/settings.json`（`permissions` の `deny` ・`allow` ・`hooks` ・冒頭の注記の「push 例外と MCP deny（2026-07-20）」）・`.claude/hooks/design-desk-guard.sh`（許可リストの型 ・自己検査）・`.claude/hooks/fire-log.sh` ・`docs/process/remote-ops.md` §6 ・`AGENTS.md` §7 ・§10 ・followup の行 `manufacturing-pr-watch-permission`（`grep -n` で引く）。

## 立ち位置

- **開発者の決定**（2026-11-17）:
  1. **許すのは見張りと読むだけ**＝PR の活動の購読 ・購読の解除 ・PR の中身 ・差分 ・CI の結果 ・レビューとコメントを読む道具。
  2. **許さない**＝PR へのコメント ・レビューの書き込み ・PR の作成 ・更新 ・merge ・ファイルの作成 ・更新 ・削除 ・push ・ブランチ ・タグの作成 ・Issue の書き込み ・リポジトリの作成。**GitHub 以外の MCP サーバの道具もすべて通さない**（今の一括 deny と同じ）。
  3. **漏れの防ぎ方＝PreToolUse フックの許可リスト**。settings の `deny` から `mcp__*` を外し、新しいフックが `mcp__` で始まる道具を「名指しで許したものだけ通し、ほかはすべて止める」。**GitHub MCP に新しい書く道具が増えても、名前が許可リストに無ければ通らない。**
  4. **揃えるのは製造（Claude）だけ。** **設計卓の武装中（`tmp/.design-desk-armed` が在る）は、許可リストの道具も含めて `mcp__` をすべて止める**（今と同じ）。Codex（`.codex/`）は変えない。
- **`gh api` ・`gh pr merge` の deny は外さない。**
- **改善レーン 束 9 が CI に検査の段（8 本）を足す。** 束 9 が先に main に入っていたら、マージの前にその 8 本を手元で回す（`E-965`）。
- **settings は開発者が当てる。** あなたは `.claude/settings.json` を変えない。差分を完了報告に載せる（束 8b の Stop フックと同じ型）。フックの本体と自己検査はコミットしてよい（settings に登録されるまで動かない）。
- **`docs/design/` ・`docs/handover/followup-backlog.md` ・`docs/process/parallel-board.md` を変えない。**
- **Plan Mode で始める。** 許可リストの道具の全数（名前 ・何をする道具か ・書くか読むか）と、止める道具の数、フックの形、自己検査の表を示し、開発者の承認を得てから作る。
- 出力は**完了報告 1 本**＝`docs/progress/20261117-manufacturing-pr-watch-completion-report.md`。`docs/progress/progress-log.md` に索引の 1 行。**レビュー**は独立したレビューを 1 回通し、`docs/progress/20261117-manufacturing-pr-watch-review.md` に置く。

## やること

1. **道具の名前の全数を実物で取る。** このセッションで見える GitHub MCP の道具を全数並べ（`ToolSearch` で引く。サーバ名の接頭辞 `mcp__<サーバ>__` まで含めた正確な名前）、1 つずつ「読む ／ 書く ／ 見張り」に分けた表を作る。**名前から推して分けない。道具の説明を読んで分ける。** 迷うものは許さない側に置く。
2. **フック**＝`.claude/hooks/mcp-allowlist-guard.sh`（名前は推測。変えるなら理由を書く）。
   - 入力の道具の名前が `mcp__` で始まるときだけ判定する。許可リストは**完全一致**（前方一致 ・ワイルドカードを使わない）。
   - 武装中は全部止める。止めたときは理由を出し、`fire-log.sh` で 1 行残す（束 8b の形）。
   - **`--self-test`** を持つ。表＝許す道具の全数が通る ／ 書く道具の代表（ファイルの作成 ・更新 ・push ・merge ・PR の作成 ・コメント）が止まる ／ **許可リストに無い架空の名前**（例＝`mcp__github__future_write_tool`）が止まる ／ GitHub 以外のサーバの道具が止まる ／ 武装中は許す道具も止まる ／ 長い入力でも判定が倒れない（`printf … | grep -q` の SIGPIPE の型を使わない＝束 7 ・8a）。
3. **settings の差分**（完了報告に逐語）＝`deny` から `mcp__*` を外す ・PreToolUse に `matcher` が MCP の道具に当たる形でフックを足す（**matcher の書き方は Claude Code の公式の文書で確かめ、出典を書く**）・冒頭の注記の「MCP deny」の段を直す。
4. **確かめ方**（開発者が当てた後に回す手順）＝新しいセッションで (a) 許した読む道具が通る ・(b) 書く道具が止まる ・(c) 架空の名前が止まる、を確かめる手順を完了報告に書く。**当てる前に、手元でフックへ JSON を直に渡して同じことを確かめた出力を貼る。**
5. **文書の追随の原稿**＝`AGENTS.md` §7 ・§10 と `docs/process/remote-ops.md` §6 の「`mcp__*` は deny」の記述の直しを、完了報告に原稿として書く（**本文は変えない**。当てるのは settings と同じ手番で開発者）。

## テスト

- `bash .claude/hooks/mcp-allowlist-guard.sh --self-test` の出力を逐語で貼る。
- **破壊確認**＝(1) 許可リストに書く道具を 1 つ一時的に足すと、自己検査の「書く道具が止まる」が赤になる ／ (2) 完全一致を前方一致へ一時的に替えると、架空の名前の行が赤になる。戻して `git status --short` を貼る。
- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）。shellcheck を CI と同じ版で回す（`pr-checks.yml` の job `lint` の `run:` をそのまま。`-S warning` で 0 件）。
- 段は (iii) 相当（コードは変えない）。Vitest ・E2E は回さなくてよいが、回さなかったことを書く。

## 撤退条件（Plan の段で当たったら報告して止める）

1. **PreToolUse フックで MCP の道具を止められない**（matcher が MCP に当たらない ・止めても道具が走る）ことが公式の文書か手元の確かめで分かった。⇒ settings の名指し deny の案（道具の全数を `deny` に列挙）を表つきで並べる。
2. **見張りの道具（PR の活動の購読）が GitHub MCP ではなく別のサーバにある**（クラウドの仕組みの側など）。⇒ そのサーバの道具の表を作り、許す範囲を開発者に問う。

## 完了報告に書くもの

- 道具の全数の表（読む ／ 書く ／ 見張り ・許すか）・フックの形 ・自己検査の出力 ・破壊確認 ・settings の差分（逐語）・確かめ方 ・文書の追随の原稿 ・Codex を変えていないこと ・`gh api` ・`gh pr merge` の deny を残したこと。
- **設計伝達レポートは作らなくてよい**（運用の変更。受理で設計卓が `remote-ops.md` ほかの追随を決める）。

---- ここまで ----
