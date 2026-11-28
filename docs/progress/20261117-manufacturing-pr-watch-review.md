# レビュー報告: manufacturing-pr-watch（MCP の道具の許可リストのフック）

| 項目 | 内容 |
|------|------|
| 対象 | `f115154`（`.claude/hooks/mcp-allowlist-guard.sh` ・`scripts/check-artifact-integrity.sh`）・未適用の settings の差分 ・完了報告（`40a869c`） |
| レビュアー | 独立したサブエージェント（`tacpendium-reviewer`。メイン会話の文脈を持たない新しい文脈。読み取り専用） |
| 実施日 | 2026-11-18 |
| 件数 | 高 1 ・中 3 ・低 4（ほか段 (iii) の確かめの注記 1） |
| 取り込み | 完了報告 §12 |

以下はレビュアーが返した本文（見出しの階層だけ本ファイルに合わせた）。

---

## 総評

フック本体は堅く作られています。許可リストは完全一致で、武装中は全部止めます。入力が読めないときは止める側へ倒し、jq と python3 の両方が無ければ許す 6 つも含めて全部止めます。長い入力は here-string で渡しており、SIGPIPE も避けています。止めたときの実際の exit は 2 で、fire-log が書けなくても判定は変わりません。

settings 差分の JSON・matcher・`onFailure`・allow/deny も、狙いどおりに組まれています。

直すべき点は 3 つあります。

- 高: 差分を当てた後も、同じ `.claude/settings.json` の中に「MCP を一括 deny した」と書いた現在形の注記が 1 行残ります。完了報告 §7.4 の追随表からも漏れています。
- 中: 自己検査は「止まる」を「exit が 0 でない」で判定しており、「exit 2」とは確かめていません。止める経路が exit 1 で落ちても合格を返します（変異で確認済み）。
- 中: 一括 deny を外すと、クラウドで MCP から main へ書く道具を止めるのはこのフック 1 層だけになります。理由は 3 つ重なるためです。ask はクラウドで素通り（V-2）、branch protection は見送り（remote-ops §6 第0層）、名指しの deny も置かない。

## 設計準拠性レビュー結果

| 項目 | 判定 | 根拠 |
|---|---|---|
| 許すのは見張りと読むだけの 6 つ | ○ | `ALLOWED_TOOLS` は開発者が確定した 6 つと一致する。読むだけかどうかは、道具の説明とメソッド名から読む系と判断した。ただし引数スキーマは見ていない（制約事項） |
| 許可リストは完全一致 | ◎ | `[ "$name" = "$a" ]`。前方一致へ変えると自己検査の 2 件が赤になる（変異で確認） |
| GitHub 以外のサーバも止める | ◎ | 自己検査 (e)。`claude-code-remote` の残り 37 と `Claude_Docs` の 8 は許可リストに無い |
| 設計卓の武装中は全部止める | ◎ | (f)。武装の判定を外すと 6 件が赤になる |
| Codex を変えない・`gh api` と `gh pr merge` の deny を残す | ◎ | `.codex/` に差分なし。新しい settings の deny に `Bash(gh pr merge:*)` と `Bash(gh api:*)` が残る |
| settings の差分（JSON・matcher・onFailure・allow/deny） | ○ | `jq` で JSON として読める。`settings.diff` と適用後の全文の差は一致する（変更 16 行）。`"matcher": "mcp__.*"` は正規表現として扱われ、どの位置に `mcp__` があっても当たるので、MCP の道具を全部覆う。`onFailure: "block"` も付いている |
| 自己検査が本番の経路を通るか・壊したら赤になるか | △ | stdin に JSON を渡して `bash "$SELF"` を起動しており、本番の経路を通っている。変異 6 種のうち 5 種は赤になった。ただし止める経路を exit 1 へ変えても合格する（中-1） |
| `check-artifact-integrity.sh` の走査対象への追加 | ◎ | 回して `OK  mcp-allowlist-guard.sh の自己検査が通る`・EXIT=0 |
| 既存文書との整合（追随の原稿） | △ | 原稿が対象にする文書は多いが、`.claude/settings.json:21` が漏れている（高-1） |
| 新しいファイルに削除行が付いていないか（E-225） | ◎ | `git diff --stat 53171a0 f115154` は 2 ファイル・199 行の追加だけ |

## 設計準拠性以外の指摘事項

1. **settings の中に、現在形の失効した注記が残る（→ 高-1）**——`.claude/settings.json` の `_hooks_comment`（21 行目、design-desk-guard の段）に「(=チャネル別ガードはチャネルを跨がれる。MCP を一括 deny した理由と同じ型)」とある。差分はこの行を変えないので、当てた後も残る。完了報告 §7.4 の追随の表には `remote-ops.md:427` ・`design-desk-isolation.md:38` ・`design-desk-arm.sh:12` が載っているが、同じ型の settings 21 行目は載っていない。再現: `grep -n 'MCP を一括 deny' .claude/settings.json` で 21 行目が出る。
2. **自己検査は exit 2 と「その他の非 0」を見分けない（→ 中-1）**——`run_case` は `if … bash "$SELF" …; then got=allow; else got=block; fi` と判定している。公式の仕様では、PreToolUse で道具を止めるのは exit 2 だけ。それ以外の非 0 は非ブロックで、道具はそのまま走る。`onFailure: block` はこの穴を塞ぐが、v2.1.295 以降でしか効かない。devContainer は `.devcontainer/Dockerfile:225` で `npm install -g @anthropic-ai/claude-code` と版を固定していない。古いイメージでは `onFailure` が黙って無視されうるが、実際の版は確かめていない。変異で再現した（止める関数の `exit 2` を `exit 1` に変えた → 自己検査は「合格」、rc=0 ／ 止める関数の先頭に未定義変数の参照を入れた → 自己検査は「合格」、rc=0）。実物の exit は正しい（push_files は rc=2）。兄弟のフック（design-desk-guard ・git-switch-guard ・pre-push-guard）も同じ判定の形だった。ただし今回のフックは、一括 deny を外した後の唯一の止め手なので、重みが違う。
3. **クラウドでは止め手が 1 層になる（→ 中-2）**——`docs/process/remote-ops.md:446`（V-2）によると、クラウドでは ask に当たる操作が素通りする。⇒ 差分を当てると、フックが登録されていないか動かない限り、許可リストに無い MCP の道具（`push_files` ・`merge_pull_request` 等）は確認なしに走る。`onFailure` は「フックが動かない」をカバーするが、「フックが登録されていない・無効にされた」はカバーしない（例: `disableAllHooks`、hooks の段を誤って消す）。第 0 層の branch protection は見送り中。プラットフォーム側の「デフォルトブランチ保護」が GitHub MCP の API 経由の書き込みにも効くかは不明。名指しの deny（例 `push_files` ・`create_or_update_file` ・`delete_file` ・`merge_pull_request` ・`enable_pr_auto_merge` ・`update_pull_request_branch` ・`create_branch`、使わないサーバ全体）を第 2 層として足しても、許可リスト方式とは矛盾しない。
4. **settings の注記の理由が、事実と逆に読める（→ 中-3）**——差分の注記は「allow にも同じ 6 つを名前で載せる(クラウドでは ask が実質機能しないため)」としている。V-2 の実測ではクラウドの ask は素通りなので、allow はクラウドでは要らない。必要なのは devContainer で確認の問いを出さないためである。この書き方だと、「クラウドでは許可リストに無い道具も ask で素通りする＝フックだけが止め手」という事実が読み取れない。
5. **フックの見出しのコメントが、HEAD の時点では事実と合わない（→ 低-1）**——5 行目「それまでは … deny が `mcp__*` を一括で止めていた」と、21 行目「permissions.allow に 6 つを名前で載せ」。HEAD の時点では deny はまだ有効で、allow にも載っていない。
6. **matcher が拾う範囲と、フックが判定する範囲がずれている（→ 低-2）**——matcher の `mcp__.*` はどの位置の `mcp__` にも当たり、大文字小文字を区別する。フックは「先頭が `mcp__`（大文字小文字を問わない）」だけを判定対象にする。実測（いずれも実在しない名前）: 先頭に空白 → rc=0 ／ 許す名前＋末尾の改行 → コマンド置換が改行を落とすので rc=0 ／ jq と python3 が両方無く `_` をエスケープした入力 → rc=0。自己検査 (d) の大文字の行は、本番では matcher が大文字小文字を区別するのでフックまで届かない。実害はほぼ無い。
7. **「製造(Claude)だけ」という書き方（→ 低-3）**——実際には武装していないすべての Claude Code セッションに効く。開発者の決定の意味は「Codex ではなく Claude 側」なので、読み違えを招く。
8. **許可した 6 つの中の書き込み（→ 低-4。不明を含む）**——名前とメソッドから見るかぎり書き込みは無い。ただし引数スキーマは見られていない。将来 `pull_request_read` に書く系のメソッドが足されたとき、名前の完全一致では気づけない（許可リスト方式が守るのは道具の単位まで）。対策の案: 当てた後の確かめで `pull_request_read` の `method` の enum を逐語で記録する。
9. **段 (iii) の確かめ**——§9 の結果が、どの HEAD の SHA で取ったものかが書かれていない。

## 推奨修正（優先度別）

- 高-1: settings 差分に `.claude/settings.json:21` の直しを含めること（時点を付ける）。完了報告 §7.4 の表にも 1 行足す。
- 中-1: 自己検査の止める側は rc==2 だけを block と数え、0 と 2 以外の rc は NG にすること。止める関数の `exit 2` を `exit 1` に替える変異が赤になることを破壊確認に足す。
- 中-2: 第 2 層として、main へ書ける GitHub MCP の道具と使わないサーバを名指しで deny に残すかを、開発者に判断を仰ぐこと。どちらでも、remote-ops §6 の原稿の「名指し deny にしないのは〜」を書き分ける。
- 中-3: settings の注記の「allow にも載せる理由」を事実に合わせること。
- 低-1: フックの見出しを、差分を当てる手番と合わせる。
- 低-2: `is_mcp_name` を「名前のどこかに `mcp__` を含むか」へ広げ、`extract_name` の結果に改行 ・空白が入っていたら止める。自己検査 (d) の大文字の行に注記する。
- 低-3: 「製造(Claude)だけ」を「Claude Code の全セッション（Codex は対象外）」へ。
- 低-4: 当てた後の確かめで、許す 4 つの読む道具の引数スキーマを記録する。

## 良かった点

- 倒れる方向が止める側に揃っている（読めない JSON ・`tool_name` が文字列でない ・jq と python3 の両方が無いとき、すべて止まる）。
- here-string で SIGPIPE を避けている。300KB の入力でも判定が正しい。
- fire-log は失敗しても判定へ響かない読み方をしており、実際に 1 行残る。
- `onFailure: "block"` を付け、付けない場合の危険も注記している。
- 完了報告の追随表は広く、Codex 側を変えない理由も書かれている。

## 制約事項

- コード上で判定できる範囲だけを対象にした。差分を当てた後の実機の確かめは別途必要。
- 公式 hooks 文書の内容は呼び手が確認済みとした事実に依った（再取得していない）。
- 道具の引数スキーマは見ていない。shellcheck はこの環境に無く回していない。
- 自分で回したもの: 自己検査（EXIT=0）・`check-artifact-integrity.sh`（EXIT=0）・本番の経路の直渡し（push_files rc=2 ／ pull_request_read rc=0 ／ jq と python3 が無い環境で許す道具 rc=2）・変異 8 種（前方一致 ・武装の判定の除去 ・push_files の追加 ・大小の正規化の除去 ・名前が取れないときの grep の除去 ・許可リスト外の素通し＝すべて赤 ／ 止める側を exit 1 ・未定義変数の参照＝合格のまま）・`jq` ・`diff` による差分の一致（変更 16 行）・`git status --porcelain` は空。

*以上*
