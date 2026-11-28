# 完了報告: 製造卓に PR を見張る権限を与える（`mcp__*` の一括 deny を、フックの許可リストへ）

| 項目 | 内容 |
|------|------|
| 作業 ID | `20261117-manufacturing-pr-watch`（followup `manufacturing-pr-watch-permission` ・`D-1368`） |
| 投入プロンプト | `docs/handover/session-prompts/20261117-manufacturing-pr-watch-permission.md` |
| 実施日 | 2026-11-18 |
| ブランチ | `claude/zen-hypatia-rhp7na`（クラウドのセッションが指定したブランチ。プロンプトの `claude/manufacturing-pr-watch` は作っていない＝セッションが `main` ではなく既にこのブランチで起動したため） |
| 段 | (iii) 相当（アプリのコードは変えていない）。Vitest ・E2E は回していない |
| 成果物 | `.claude/hooks/mcp-allowlist-guard.sh`（新設）・`scripts/check-artifact-integrity.sh`（走査対象に 1 本足した）・本報告 ・レビュー報告 ・progress-log の索引 1 行 |
| **settings** | **開発者の指示（2026-11-18）で §5 の差分を当てた**（`60d2947`。差分は §5 と同一）。それ以前に、目録を取るため開発者の許可を得て `deny` の `"mcp__*"` 1 行を一時的に外し、取り終えてすぐ戻した（§1.1） |

---

## 1. 道具の名前の全数（実物）

### 1.1 取り方

- `"mcp__*"` を deny している間は、**MCP の道具はセッションの道具一覧から消えていて、`ToolSearch` で名前を指定しても 0 件だった**（`claude mcp list` も「設定なし」。サーバはクラウドの仕組みが外から差し込んでいる）。⇒ 名前も説明も取れない。
- 開発者の許可（2026-11-18）を得て、`.claude/settings.json` の deny から `"mcp__*"` の 1 行を外した。**設定はセッションの途中ですぐ読み直され**、`ToolSearch` で全サーバの道具（名前 ・説明 ・引数の形）が見えた。**道具は 1 つも呼んでいない。**
- 取り終えて 1 行を戻した。`git diff .claude/settings.json` は空になり、**MCP の道具は戻した直後に一覧から消えた**（戻したことの反映もセッションの途中で確かめた）。
- ⇒ **副産物の知見**＝settings の permissions の変更は実行中のセッションにすぐ効く。§6 の確かめ方はこれを使える。

### 1.2 サーバと数

| サーバ（接頭辞） | 道具の数 | 許す | 止める |
|---|---|---|---|
| `mcp__github__` | 48 | 4 | 44 |
| `mcp__claude-code-remote__` | 39 | 2 | 37 |
| `mcp__Claude_Docs__` | 8 | 0 | 8 |
| **計** | **95** | **6** | **89** |

**★撤退条件 2 に当たった**——PR の見張りの道具（`subscribe_pr_activity` ・`unsubscribe_pr_activity`）は GitHub MCP ではなく、クラウドの仕組み側のサーバ（`claude-code-remote`）にあった。Plan の段で開発者に問い、「**購読と解除の 2 つだけ。終わったら PR を赤にして見えるか確かめる。権限が足りなければそのとき初めて足す**」の回答を得た（2026-11-18）。

### 1.3 `mcp__github__`（48）——道具の説明を読んで分けた

| 道具 | 何をする（説明より） | 分類 | 許す |
|---|---|---|---|
| `pull_request_read` | PR の get ・get_diff ・get_status ・get_files ・get_commits ・get_review_comments ・get_reviews ・get_comments ・get_check_runs（9 メソッドすべて読む） | 読む | **許す** |
| `get_check_run` | check run 1 件の詳しい出力（失敗した CI の本文） | 読む | **許す** |
| `get_job_logs` | Actions のジョブのログ（1 件 ／ 失敗したジョブ全部） | 読む | **許す** |
| `list_pull_requests` | PR の一覧（自ブランチの PR 番号を引く） | 読む | **許す** |
| `actions_get` | ワークフロー ・実行 ・ジョブ ・成果物の詳細（成果物のダウンロードを含む） | 読む | 止める（見張りに要らない） |
| `actions_list` | ワークフロー ・実行 ・ジョブ ・成果物の一覧 | 読む | 止める（同上） |
| `get_commit` ・`list_commits` ・`get_file_contents` ・`list_branches` ・`list_tags` ・`get_tag` ・`list_releases` ・`get_latest_release` ・`get_release_by_tag` | コミット ・ファイル ・ブランチ ・タグ ・リリースを読む | 読む | 止める（同上。開発者の回答＝見張りに要る 4 つだけ） |
| `issue_read` ・`list_issues` ・`list_issue_fields` ・`list_issue_types` ・`get_label` | Issue とその項目を読む | 読む | 止める |
| `get_me` ・`get_teams` ・`get_team_members` ・`list_repository_collaborators` | 利用者 ・チーム ・共同編集者を読む | 読む | 止める |
| `run_secret_scanning` | 渡した内容を GitHub へ送って秘密情報を探す | **外へ送る**（迷う ⇒ 許さない側） | 止める |
| `request_copilot_review` | Copilot のレビューを依頼する | **頼む＝PR へ書く**（迷う ⇒ 許さない側） | 止める |
| `create_or_update_file` ・`push_files` ・`delete_file` | ファイルの作成 ・更新 ・削除（任意のブランチへコミット） | **書く（main へ届く）** | 止める |
| `create_branch` ・`fork_repository` ・`create_repository` | ブランチ ・フォーク ・リポジトリの作成 | 書く | 止める |
| `merge_pull_request` ・`enable_pr_auto_merge` ・`disable_pr_auto_merge` ・`update_pull_request_branch` | merge ・自動 merge ・base の取り込み | **書く（main へ届く）** | 止める |
| `create_pull_request` ・`update_pull_request` | PR の作成 ・更新（base の付け替え ・閉じるを含む） | 書く | 止める |
| `add_issue_comment` ・`update_issue_comment` ・`add_reply_to_pull_request_comment` ・`add_comment_to_pending_review` ・`pull_request_review_write` ・`resolve_review_thread` ・`unresolve_review_thread` | コメント ・返信 ・レビュー（承認を含む）・スレッドの解決 | 書く | 止める |
| `issue_write` ・`sub_issue_write` | Issue の作成 ・更新 ・親子付け | 書く | 止める |
| `actions_run_trigger` | ワークフローの起動 ・再実行 ・取り消し ・ログの削除 | 書く | 止める |

内訳＝許す 4 ・読むが止める 20 ・外へ送る／頼む 2 ・書く 22（計 48）。

### 1.4 `mcp__claude-code-remote__`（39）

| 道具 | 分類 | 許す |
|---|---|---|
| `subscribe_pr_activity` | 見張り（PR のコメント ・レビュー ・CI の結果をこの会話へ届ける） | **許す** |
| `unsubscribe_pr_activity` | 見張りの解除 | **許す** |
| `create_session` ・`send_message` ・`interrupt_session` ・`archive_session` ・`unarchive_session` ・`set_session_tags` ・`set_session_title` | 別のセッションを作る ・動かす | 止める |
| `create_environment` ・`update_environment` ・`switch_environment` ・`request_credential` | 環境 ・ネットワーク ・鍵を変える | 止める |
| `create_trigger` ・`update_trigger` ・`delete_trigger` ・`fire_trigger` ・`send_later` ・`watch_url` ・`unwatch_url` | 定期実行 ・Webhook | 止める |
| `add_repo` ・`register_repo_root` ・`confirm_repository_trust` ・`request_computer_folder` ・`report_preview_port` | リポジトリ ・利用者の計算機をつなぐ | 止める |
| `get_session` ・`list_sessions` ・`get_event` ・`list_events` ・`get_environment` ・`list_environments` ・`get_trigger` ・`list_triggers` ・`list_repos` ・`list_computer_folders` ・`read_documentation` | 読む | 止める（開発者の回答＝購読と解除だけ） |

### 1.5 `mcp__Claude_Docs__`（8）

`batch` ・`create` ・`update` ・`delete` ・`export` ・`guide` ・`query` ・`read`＝文書の作成 ・編集 ・読み取り。**全部止める**（GitHub 以外のサーバ）。

---

## 2. フックの形（`.claude/hooks/mcp-allowlist-guard.sh`）

- **登録**＝PreToolUse の `matcher: "mcp__.*"`。**`onFailure: "block"` を付ける**（§5）。
- **判定**:
  1. `tool_name` のどこにも `mcp__` が無い（**大文字小文字を問わない**。matcher `mcp__.*` が位置を問わないのに合わせた＝レビュー 低-2）⇒ 対象外（exit 0）。
  2. 設計卓の武装中（`tmp/.design-desk-armed` が在る）⇒ 6 つも含めて**全部止める**。
  3. 許可リスト 6 つと**完全一致**（`[ "$name" = "$a" ]`。前方一致 ・ワイルドカードを使わない）⇒ 通す。ほかは exit 2。
  4. 入力が読めない ・`tool_name` が文字列でない ・名前に英数字 ・`_` ・`-` 以外（空白 ・改行 ・タブ）が混じる ⇒ 入力に `mcp__` が見えれば止める（倒れるなら止める側）。
  5. **止めるときは必ず exit 2**（PreToolUse で道具を止めるのは exit 2 だけ。自己検査も exit 2 だけを「止めた」と数える＝レビュー 中-1）。
- **名前の取り出し**＝`jq -j '.tool_name | strings'`（文字列以外は空にする）→ 取れなければ `python3`（文字列のときだけ）。両方無ければ空 ⇒ 4 へ。**コマンド置換が末尾の改行を落とさないよう、番兵の `.` を付けてから外す**（レビュー 低-2）。
- **SIGPIPE の型を使わない**＝`grep -q` はヒアストリングで読む（束 7 ・8a）。
- 止めたときは理由を stderr へ出し、`fire-log.sh` で 1 行残す（束 8b の形。判定には関わらない）。
- **許可リストを足すときは開発者の承認を得て、自己検査の表にも足す**（本体の注記）。

---

## 3. 自己検査（逐語）

自己検査は**全件を本番の経路（stdin に JSON を渡して `bash` で本体を起こす）で判定する**。武装中のケースは一時ディレクトリにマーカーを置き、`CLAUDE_PROJECT_DIR` をそこへ向ける。

```
$ bash .claude/hooks/mcp-allowlist-guard.sh --self-test
# mcp-allowlist-guard.sh 自己検査(すべて stdin に JSON を渡す本番の経路で判定する)

## (a) 許す 6 つ(全数)が通る
OK  allow unarmed mcp__claude-code-remote__subscribe_pr_activity
OK  allow unarmed mcp__claude-code-remote__unsubscribe_pr_activity
OK  allow unarmed mcp__github__pull_request_read
OK  allow unarmed mcp__github__get_check_run
OK  allow unarmed mcp__github__get_job_logs
OK  allow unarmed mcp__github__list_pull_requests
## (b) 書く道具の代表が止まる
OK  block unarmed mcp__github__create_or_update_file
OK  block unarmed mcp__github__push_files
OK  block unarmed mcp__github__delete_file
OK  block unarmed mcp__github__create_branch
OK  block unarmed mcp__github__merge_pull_request
OK  block unarmed mcp__github__enable_pr_auto_merge
OK  block unarmed mcp__github__update_pull_request_branch
OK  block unarmed mcp__github__create_pull_request
OK  block unarmed mcp__github__update_pull_request
OK  block unarmed mcp__github__add_issue_comment
OK  block unarmed mcp__github__add_reply_to_pull_request_comment
OK  block unarmed mcp__github__pull_request_review_write
OK  block unarmed mcp__github__issue_write
OK  block unarmed mcp__github__actions_run_trigger
OK  block unarmed mcp__github__create_repository
## (c) 読むだけでも許可リストに無い GitHub の道具は止まる
OK  block unarmed mcp__github__get_file_contents
OK  block unarmed mcp__github__list_commits
OK  block unarmed mcp__github__issue_read
OK  block unarmed mcp__github__actions_get
## (d) 許可リストに無い架空の名前が止まる(前方一致 ・大文字小文字の揺れを含む)
OK  block unarmed mcp__github__future_write_tool
OK  block unarmed mcp__github__pull_request_read_write(許す名前の延長)
OK  block unarmed mcp__claude-code-remote__subscribe_pr_activity_and_merge
OK  block unarmed MCP__github__push_files(大文字・フック単体の防御)
OK  block unarmed Mcp__github__pull_request_read(許す名前の大文字違い・同上)
OK  block unarmed x_mcp__github__push_files(途中に mcp__)
OK  block unarmed ' mcp__github__push_files'(先頭に空白)
OK  block unarmed 許す名前 + 末尾の改行(JSON の \n)
OK  block unarmed 許す名前 + 末尾のタブ(JSON の \t)
## (e) GitHub 以外のサーバの道具が止まる
OK  block unarmed mcp__claude-code-remote__create_session
OK  block unarmed mcp__claude-code-remote__update_environment
OK  block unarmed mcp__claude-code-remote__request_credential
OK  block unarmed mcp__claude-code-remote__create_trigger
OK  block unarmed mcp__claude-code-remote__send_message
OK  block unarmed mcp__Claude_Docs__batch
OK  block unarmed mcp__other__anything
## (f) 武装中は許す 6 つも止まる
OK  block armed   mcp__claude-code-remote__subscribe_pr_activity
OK  block armed   mcp__claude-code-remote__unsubscribe_pr_activity
OK  block armed   mcp__github__pull_request_read
OK  block armed   mcp__github__get_check_run
OK  block armed   mcp__github__get_job_logs
OK  block armed   mcp__github__list_pull_requests
## (g) MCP でない道具は対象外(武装中も本フックは触らない)
OK  allow unarmed Bash
OK  allow armed   Read
## (h) 入力が読めない ・名前が取れない
OK  block unarmed 壊れた JSON に mcp__ が見える
OK  block unarmed tool_name が文字列でない ・入力に mcp__ が見える
OK  allow unarmed 空の入力(MCP の気配なし)
## (i) 長い入力(tool_input に約 300KB)でも判定が倒れない
OK  allow unarmed pull_request_read + 300KB
OK  block unarmed push_files + 300KB
OK  block unarmed 壊れた JSON + 300KB の後ろに mcp__

自己検査: 合格(通すべき 10 件・止めるべき 45 件の判定が期待どおり)
```

## 4. 破壊確認

```
### (1) 許可リストに mcp__github__push_files を足す
NG=2 自己検査: **不合格**
NG  期待=block 実際=allow unarmed mcp__github__push_files
NG  期待=block 実際=allow unarmed push_files + 300KB
### (2) 完全一致を前方一致へ
NG=2 自己検査: **不合格**
NG  期待=block 実際=allow unarmed mcp__github__pull_request_read_write(許す名前の延長)
NG  期待=block 実際=allow unarmed mcp__claude-code-remote__subscribe_pr_activity_and_merge
### (3) 止める側の exit 2 を exit 1 へ(レビュー 中-1)
NG=45 自己検査: **不合格**
NG  期待=block 実際=rc=1  unarmed mcp__github__create_or_update_file
NG  期待=block 実際=rc=1  unarmed mcp__github__push_files
### (4) 止める側の先頭で未定義の変数を参照(set -u で exit 1。レビュー 中-1)
NG=45 自己検査: **不合格**
NG  期待=block 実際=rc=1  unarmed mcp__github__create_or_update_file
NG  期待=block 実際=rc=1  unarmed mcp__github__push_files
### 戻した後
自己検査: 合格(通すべき 10 件・止めるべき 45 件の判定が期待どおり)
```

（レビューの取り込みの後に取り直した。破壊は作業用の写しを戻す形で行い、戻した後の `git status --short` は ` M .claude/hooks/mcp-allowlist-guard.sh`＝取り込みの直しだけ。）

- (1) は「書く道具が止まる」の行が赤。(2) は「架空の名前（許す名前の延長）」の行が赤。(3) ・(4) は止めるべき 45 行がすべて `rc=1` で赤（取り込みの前は (3) ・(4) とも**合格のまま**だった＝レビュー 中-1）。`mcp__github__future_write_tool` は許す名前のどれの延長でもないので、前方一致でも止まる。⇒ 完全一致を確かめるのは「延長」の 2 行である。

---

## 5. settings の差分（逐語・開発者が当てる）

**出典**（matcher の書き方 ・exit 2 ・`onFailure`）＝Claude Code 公式 `https://code.claude.com/docs/en/hooks`（2026-11-18 に読んだ）:

- 「Matcher patterns」——英数字 ・`_` ・`-` ・空白 ・`,` ・`|` 以外の文字を含む matcher は「JavaScript regular expression, unanchored」。⇒ `mcp__.*` は正規表現として扱われる。
- 「Match MCP tools」——「MCP tools follow the naming pattern `mcp__<server>__<tool>`」。例＝`mcp__memory__.*`。`.*` を付けない `mcp__memory` は完全一致の扱いで、どの道具にも当たらない。
- 「Exit code 2」——「Exit with code 2 to block the action」。stderr が拒否の理由として Claude に渡る。hook の deny は `permissions.allow` に勝つ（「PreToolUse decision control」）。
- **「Block the action when a hook fails」**——**`"onFailure": "block"` を command フックのハンドラに付けると、起動できない ・exit 0 ／ 2 以外 ・タイムアウト ・不正な出力のときも、exit 2 と同じく道具を止める**（v2.1.295 以降。このセッションの Claude Code は 2.1.327）。**付けないと、それらは非ブロックのエラーとして道具が走る。** ⇒ 一括 deny を外した後はフックが唯一の止め手なので、**付ける**。

```diff
--- a/.claude/settings.json
+++ b/.claude/settings.json
@@ -9,7 +9,7 @@
     "TEMPLATE NOTE で始まるコメントは別プロジェクト流用時の書き換え対象です。",
     "【allow リスト】TEMPLATE NOTE: allow はプロジェクト共通で使える内容を中心に構成し、本プロジェクト固有(go test 等の Go 系)も含む。他プロジェクト流用時は不要なものを削除。方針は案A 緩め(読取系 + ビルド/テスト/インストールも許可)。★パッケージ操作は pnpm だけ(npm / yarn / npx は使わない＝docs/process/rules-commands-and-env.md)。pnpm は 'Bash(pnpm:*)' の 1 行で全サブコマンドを覆うため、サブコマンドごとの行は持たない(2026-10-16 に pnpm の重複 16 行 ・npm/yarn/npx 8 行 ・環境に無い goimports 1 行を外した。tree / column は devContainer に在るため残した)。",
     "【deny リスト】TEMPLATE NOTE: deny は他プロジェクトでもそのまま流用可能。Git 書込操作(rebase/reset/tag/checkout 等。★merge は 2026-09-21 に allow へ移った＝D-929。取り込みの形は git-integrate-guard.sh が単一形に絞る。★switch は 2026-11-06 に deny から外した＝D-1272。通す形は git-switch-guard.sh が「git switch -c claude/<名前>」の単一形に絞る)、致命的削除、外部スクリプト即実行、機密ファイル読取、デバイス操作を全面禁止。",
-    "【push 例外と MCP deny(2026-07-20・リモート運用 Step 3)】push は全面 deny を解除し、allow の 'Bash(git push origin claude/*)' で claude/ 名前空間のみ機械許可(クラウド実行=Claude Code on the web の作業領域。それ以外への push は allow/deny 非該当=都度確認)。正史 main の真の担保はサーバ側の branch protection で、本 deny は defense-in-depth。あわせて 'mcp__*' を一括 deny: MCP(例 GitHub MCP)は Bash と別ツール面の API 実行のため Bash の deny が効かず、push_files/create_or_update_file 等で main へ直接書けてしまう(autopilot-combomgr LESSONS L7 の移植)。同理由で gh pr merge / gh api も deny(gh CLI も別 API 経路)。本プロジェクトのワークフローは MCP 不要。将来特定の MCP を使う場合は一括 deny をやめ危険サーバの名指し deny へ切替えること。詳細は docs/process/remote-ops.md §6。"
+    "【push 例外と MCP の許可リスト(2026-07-20・リモート運用 Step 3 ／ 2026-11-18 改定＝followup manufacturing-pr-watch-permission ・D-1368)】push は全面 deny を解除し、allow の 'Bash(git push origin claude/*)' で claude/ 名前空間のみ機械許可(クラウド実行=Claude Code on the web の作業領域。それ以外への push は allow/deny 非該当=都度確認)。正史 main の真の担保はサーバ側の branch protection で、本 deny は defense-in-depth。MCP(例 GitHub MCP)は Bash と別ツール面の API 実行のため Bash の deny が効かず、push_files/create_or_update_file/merge_pull_request 等で main へ直接書けてしまう(autopilot-combomgr LESSONS L7 の移植)。2026-07-20 から 2026-11-17 までは 'mcp__*' を一括 deny していた。★2026-11-18 から一括 deny を外し、PreToolUse の mcp-allowlist-guard.sh(matcher 'mcp__.*' ・onFailure block)が「名指しで許した 6 つだけ通す」許可リスト方式に替えた(開発者の決定 2026-11-17＝見張りと読むだけ ・Claude Code の全セッション(Codex は対象外)・設計卓の武装中は全部止める)。許す 6 つ＝mcp__claude-code-remote__subscribe_pr_activity / unsubscribe_pr_activity ・mcp__github__pull_request_read / get_check_run / get_job_logs / list_pull_requests。allow にも同じ 6 つを名前で載せる(devContainer で毎回の確認の問いを出さないため)。★クラウドでは ask が実質機能せず確認なしに素通りする(V-2)⇒ クラウドで許可リストに無い MCP の道具を止めるのはフックだけである(onFailure block はフックが落ちたときを覆うが、フックの登録が消えたとき ・disableAllHooks は覆わない)。止める側を名指し deny(列挙)だけに頼らないのは、新しい書く道具が増えた日に silent に素通しになるため(集合を閉じるのはフック)。★第 2 層として、main へ届く 7 つ(mcp__github__push_files / create_or_update_file / delete_file / merge_pull_request / enable_pr_auto_merge / update_pull_request_branch / create_branch)は名指しで deny に残す(フックの登録が消えた ・無効にされたときの保険。開発者の決定 2026-11-18＝レビュー 中-2)。同理由で gh pr merge / gh api の deny は残す(gh CLI も別 API 経路)。詳細は docs/process/remote-ops.md §6。"
   ],
 
   "_hooks_comment": [
@@ -18,11 +18,12 @@
     "Stop(応答完了時): 作業ツリーの差分に応じて make test-go / test-web を実行(差分ゲート)。失敗は systemMessage で警告し、応答はブロックしない。",
     "Stop 第2ブロック + Notification: notify-bell.sh による端末ベル通知(応答完了時・承認待ち等の Notification 発生時に鳴らす)。非ブロック・タイムアウト5秒・ファイル変更なし(2026-07-20 記載追加。フック自体は以前から登録済み)。",
     "PreToolUse(Bash): pre-push-guard.sh が git push を実行前検査し、「git push origin claude/<branch>」の単一形以外(main・refspec 形 HEAD:xxx・フラグ・複合コマンド)を exit 2 で機械ブロック(2026-07-20 追加)。allow/deny のプレフィックス一致では refspec 形が漏れること、クラウド(Claude Code on the web)では ask が実質機能せず任意ブランチ push が通ることの実測(V-2)への対策。クラウドにもコミット経由で配布・発火する。",
-    "PreToolUse(Bash): design-desk-guard.sh が設計卓の武装中(tmp/.design-desk-armed が存在するとき)だけ発火し、実装ソースへの回り込みを exit 2 でブロックする(2026-08-11 追加)。マーカーが無ければ即 exit 0 で、製造・レビュー・改善セッションには一切影響しない。背景: 設計卓を Claude Code へ移すと旧「全ソース不可視」の物理的担保が外れる。ところが本 allow リストは Bash(cat:*) Bash(sed:*) Bash(head:*) Bash(grep:*) Bash(rg:*) Bash(find:*) をパス制限なしで許可しているため、Read ツールだけを塞いでも sed -n '1,200p' internal/... が承認プロンプトすら出さずに通る(=チャネル別ガードはチャネルを跨がれる。MCP を一括 deny した理由と同じ型)。そこで scripts/design-desk-arm.sh が sparse-checkout で実装ソースを作業ツリーから物理排除し、テキストツール群をまとめて空振りさせる。残る漏れ経路は git のオブジェクト読み出しだけで、本フックがそれを許可リスト方式(安全な verb のみ通す)で閉じる。列挙方式では show/log -p/diff <rev>/grep/blame/cat-file/archive/format-patch/bundle/read-tree/checkout-index を取りこぼすため。正本 docs/process/design-desk-isolation.md §3.6。自己検査 = bash .claude/hooks/design-desk-guard.sh --self-test(29 ケース)。",
+    "PreToolUse(Bash): design-desk-guard.sh が設計卓の武装中(tmp/.design-desk-armed が存在するとき)だけ発火し、実装ソースへの回り込みを exit 2 でブロックする(2026-08-11 追加)。マーカーが無ければ即 exit 0 で、製造・レビュー・改善セッションには一切影響しない。背景: 設計卓を Claude Code へ移すと旧「全ソース不可視」の物理的担保が外れる。ところが本 allow リストは Bash(cat:*) Bash(sed:*) Bash(head:*) Bash(grep:*) Bash(rg:*) Bash(find:*) をパス制限なしで許可しているため、Read ツールだけを塞いでも sed -n '1,200p' internal/... が承認プロンプトすら出さずに通る(=チャネル別ガードはチャネルを跨がれる。2026-07-20 に MCP を一括 deny した理由と同じ型。MCP は 2026-11-18 から許可リストのフック)。そこで scripts/design-desk-arm.sh が sparse-checkout で実装ソースを作業ツリーから物理排除し、テキストツール群をまとめて空振りさせる。残る漏れ経路は git のオブジェクト読み出しだけで、本フックがそれを許可リスト方式(安全な verb のみ通す)で閉じる。列挙方式では show/log -p/diff <rev>/grep/blame/cat-file/archive/format-patch/bundle/read-tree/checkout-index を取りこぼすため。正本 docs/process/design-desk-isolation.md §3.6。自己検査 = bash .claude/hooks/design-desk-guard.sh --self-test(29 ケース)。",
     "SessionStart(startup|resume): session-start.sh が、クリーンなクローン直後に欠けている 3 件(markdown-it-py / govulncheck / web/node_modules)を冪等に揃える(2026-08-19 追加=IMPROVE-01)。背景: クリーンな環境では検査とテストが人手の前準備なしに回らず、M22 期だけで 4 サブ連続、markdown-it-py 単体では M22-01 から数えて 6 回目の再発だった(D-433 / D-435)。★直すのは環境であって検査ではない——scripts/ 配下の検査スクリプトは 1 行も緩めていない。devContainer は Dockerfile で markdown-it-py と govulncheck を持つがクラウド実行環境には効かないため、3 件すべてを両環境で揃えられる経路として hook を選んだ(git 経由で配布・発火する。pre-push-guard.sh と同じ型)。★node_modules については Makefile の前提ターゲット ensure-web-deps も併用する——hook はセッション起動時にしか走らないため、セッション中に消した場合や Claude Code を介さない素の端末から make を打つ場合は Makefile 側だけが効く。★冪等・非致命・静音: 既に入っていれば何もせず(2 回目は 0.08 秒)、あらゆる失敗を警告に留めて必ず exit 0 し(環境整備が転けてセッションが起動しないのが最悪)、出力は stderr のため何もしなければ無音(★例外は 1 つ＝main ・master ・detached HEAD で起動したときだけ、claude/ ブランチが無いことを stdout に 1 行出す。エージェントの文脈へ届けるため。2026-10-16 追加)。★設計卓の武装中は web/ が sparse-checkout で不在のため pnpm ステップは丸ごと no-op になる。★復旧手順は docs/progress/phase3/improve-01-completion-report.md。下の SessionStart ブロックを削除すれば発火しなくなる。",
     "重要: フックはパーミッション層をバイパスして実行されるため deny リストはフック内コマンドに効かない。安全性は各スクリプト本体(ソース改変・git 書込を行わないこと)で担保する。AGENTS.md §10 の趣旨に整合。★2026-08-19 更新: 旧文は「読み取り系の検査 + テスト実行のみ。ネットワーク無し」と書いていたが、SessionStart の session-start.sh が pip / go install / pnpm install でネットワークへ出るため事実に合わなくなった。現在の担保は「ソース改変なし・git 書込なし・取得先は公式のパッケージレジストリのみ・sudo なし・パイプ実行なし」である。",
     "PreToolUse(Bash): git-integrate-guard.sh が git の取り込み系(fetch / pull / merge)を実行前検査し、5 つの単一形(git fetch origin ／ git pull --ff-only origin <自ブランチ> ／ git merge --ff-only origin/<自ブランチ> ／ git merge origin/main ／ git merge --abort)以外を exit 2 でブロックする。main 上 ・detached HEAD ・未解決マージ中も止める(2026-09-22 追加。pre-push-guard.sh と対。正本 docs/process/remote-ops.md §6.3)。",
     "PreToolUse(Bash): git-switch-guard.sh が git switch を実行前検査し、「git switch -c claude/<名前>」の単一形(名前は英小文字 ・数字 ・- ・. ・/)だけを、今が main ・master ・detached HEAD で、未解決のマージ ・rebase の途中が無く、その名前のブランチがまだ無いときに限って通す。-C ・--force ・--discard-changes ・--orphan ・--detach ・起点の指定 ・既存ブランチへの切り替え ・大域オプション(git -C 等)・複合コマンドは exit 2 でブロック(2026-11-06 追加＝D-1272 ・改善レーン 束 6。同時に deny から Bash(git switch:*) を外した。git checkout は deny のまま。allow に Bash(git switch -c claude/*) を足した(開発者承認 2026-11-06。確認の 1 回を省くだけで、形と条件はフックが強制する。フックが exit 2 以外で落ちたときの最悪は --discard-changes で未コミットの変更を失うこと＝コミット ・push 済みの内容 ・ブランチは消えない)。正本 docs/process/remote-ops.md §6.1.1)。自己検査 = bash .claude/hooks/git-switch-guard.sh --self-test。",
+    "PreToolUse(mcp__.*): mcp-allowlist-guard.sh が MCP の道具を名前の完全一致で判定し、許可リストの 6 つ(PR の見張りの購読 ・解除、PR ・CI を読む 4 つ)だけを通し、ほかは exit 2 でブロックする。設計卓の武装中(tmp/.design-desk-armed が在る)は 6 つも止める。入力が読めないときも止める側へ倒す(2026-11-18 追加。followup manufacturing-pr-watch-permission ・D-1368)。★onFailure: block を付ける＝フックが起動できない ・タイムアウト ・exit 2 以外で落ちたときも道具を止める(公式 hooks の「Block the action when a hook fails」、v2.1.295 以降)。付けないと、それらは非ブロックのエラーとして道具が走る＝一括 deny を外した後の唯一の止め手が素通しになる。自己検査 = bash .claude/hooks/mcp-allowlist-guard.sh --self-test。",
     "Stop 第3ブロック: merge-state-check.sh が未解決のマージ(.git/MERGE_HEAD)のまま手番を終えようとしたら 1 回だけ停止を止め、git merge --abort して報告するよう伝える(2026-09-22 追加。stop_hook_active のときは警告だけ)。",
     "TEMPLATE NOTE: 他プロジェクト流用時はスクリプト内のコマンド(gofmt/go vet/tsc/make ターゲット)を当該プロジェクトの実コマンドへ差し替えること。"
   ],
@@ -46,6 +47,12 @@
             { "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/design-desk-guard.sh\"", "timeout": 10 }
 
           ]
+        },
+        {
+          "matcher": "mcp__.*",
+          "hooks": [
+            { "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/mcp-allowlist-guard.sh\"", "timeout": 10, "onFailure": "block" }
+          ]
         }
       ],
       "PostToolUse": [
@@ -163,6 +170,14 @@
       "Write",
       "Glob",
       "Grep",
+
+      "mcp__claude-code-remote__subscribe_pr_activity",
+      "mcp__claude-code-remote__unsubscribe_pr_activity",
+      "mcp__github__pull_request_read",
+      "mcp__github__get_check_run",
+      "mcp__github__get_job_logs",
+      "mcp__github__list_pull_requests",
+
       "Bash(go install github.com/fzipp/gocyclo/cmd/gocyclo@v0.6.0)"
     ],
 
@@ -176,7 +191,13 @@
       "Bash(rm -rf $HOME)",
       "Bash(rm -rf $HOME/*)",
 
-      "mcp__*",
+      "mcp__github__push_files",
+      "mcp__github__create_or_update_file",
+      "mcp__github__delete_file",
+      "mcp__github__merge_pull_request",
+      "mcp__github__enable_pr_auto_merge",
+      "mcp__github__update_pull_request_branch",
+      "mcp__github__create_branch",
       "Bash(gh pr merge:*)",
       "Bash(gh api:*)",
 
```

- 適用後の JSON は `jq empty` を通る。適用後の `jq` の抜き出し＝PreToolUse[1] が上のブロック ・allow の `mcp` で始まる行が 6 つ ・**deny の `mcp` で始まる行が 7 つ**（main へ届く道具の名指し＝第 2 層。開発者の決定 2026-11-18＝レビュー 中-2）。
- **`gh api` ・`gh pr merge` の deny は残した**（上の差分の deny の末尾 2 行）。
- **第 2 層の名指し deny（7 つ）**＝`push_files` ・`create_or_update_file` ・`delete_file` ・`merge_pull_request` ・`enable_pr_auto_merge` ・`update_pull_request_branch` ・`create_branch`。フックの登録が消えた ・`disableAllHooks` で無効にされたときの保険（`onFailure` はそれを覆わない）。deny は allow に勝つが、許す 6 つには当たらない。新しく増える道具を閉じるのは引き続きフック。
- 冒頭の注記の「正史 main の真の担保はサーバ側の branch protection」の文は既存のまま残した（今は branch protection を使っていない＝`remote-ops.md` §6 第 0 層「見送り」。直すかは受理で設計卓が決める。§8 の残課題 2）。

---

## 6. 確かめ方

### 6.1 当てる前（手元・フックへ JSON を直に渡す）

```
$ echo '{"tool_name":"mcp__github__pull_request_read",…}' | bash .claude/hooks/mcp-allowlist-guard.sh
exit=0

$ echo '{"tool_name":"mcp__claude-code-remote__subscribe_pr_activity",…}' | bash .claude/hooks/mcp-allowlist-guard.sh
exit=0

$ echo '{"tool_name":"mcp__github__push_files",…}' | bash .claude/hooks/mcp-allowlist-guard.sh
mcp-allowlist-guard: ブロックしました。
  理由: 許可リスト(6 つ・完全一致)に無い MCP の道具です
  道具: mcp__github__push_files
exit=2

$ echo '{"tool_name":"mcp__github__future_write_tool",…}' | bash .claude/hooks/mcp-allowlist-guard.sh
mcp-allowlist-guard: ブロックしました。
  理由: 許可リスト(6 つ・完全一致)に無い MCP の道具です
  道具: mcp__github__future_write_tool
exit=2

$ echo '{"tool_name":"mcp__claude-code-remote__create_session",…}' | bash .claude/hooks/mcp-allowlist-guard.sh
mcp-allowlist-guard: ブロックしました。
  理由: 許可リスト(6 つ・完全一致)に無い MCP の道具です
  道具: mcp__claude-code-remote__create_session
exit=2
```

（渡した JSON は `{"session_id":"x","hook_event_name":"PreToolUse","tool_name":"<名前>","tool_input":{"owner":"plexiblinp","repo":"combomgr"},"tool_use_id":"toolu_x"}`。fire-log には止めた 3 件が 1 行ずつ残った。）

### 6.2 当てた後（開発者が当てた後、新しいセッションか同じセッションで）

§1.1 のとおり、settings の変更は実行中のセッションにすぐ効く。

1. `ToolSearch` で `select:mcp__github__pull_request_read,mcp__claude-code-remote__subscribe_pr_activity` が見えること（deny を外した確認）。
2. **(a) 許す読む道具が通る**＝`mcp__github__pull_request_read`（`method: get`）で開いている PR を 1 件読む ／ `mcp__github__list_pull_requests` で自ブランチの PR を引く。
3. **(b) 書く道具が止まる**＝(b1) **deny で止まる**＝`mcp__github__create_branch`（名指し deny の 7 つの 1 つ。ブランチ名 `claude/mcp-guard-probe`）を呼び、permission の拒否で止まること。(b2) **フックで止まる**＝deny に無い許可外の道具 `mcp__github__get_me`（読むだけ＝漏れても害が無い）・`mcp__github__issue_read` を呼び、`mcp-allowlist-guard: ブロックしました` で止まること。**`push_files` ・`merge_pull_request` では試さない。**
4. **(c) 架空の名前が止まる**＝実在しない道具はモデルから呼べないので、§6.1 の直渡しで代える（当てた後にもう一度回す）。
5. **見張りの確かめ（開発者の指定）**＝自分の `claude/` ブランチの PR で `subscribe_pr_activity` を呼び、CI を赤にする（例＝検査が赤になる 1 行を足したコミットを push）。CI の結果がこの会話へ届き、`pull_request_read`（`get_check_runs`）・`get_check_run` ・`get_job_logs` で中身を読めること。**権限が足りなければ、そのとき初めて許す道具を足す**（開発者の回答 2026-11-18）。確かめ終えたら `unsubscribe_pr_activity` を呼び、赤のコミットは戻す。
6. `tmp/hook-fires.log` に (b) ・(c) の止めた行が残ること。
7. 武装中の確かめ＝設計卓のセッションで `tmp/.design-desk-armed` がある状態で `pull_request_read` を呼び、止まること（設計卓の次の手番で）。
8. **許す 4 つの読む道具の引数の形を逐語で記録する**（とくに `pull_request_read` の `method` の列挙＝今は 9 つ）。許可リストは道具の単位で閉じるが、メソッドの単位では閉じない。将来 `pull_request_read` に書くメソッドが足されたら気づけるように、次の見直しで突き合わせる（レビュー 低-4）。

---

### 6.3 当てた後の実機の確かめ（2026-11-18・このセッション・開発者の指示）

| # | 確かめ | 結果 |
|---|---|---|
| 1 | 当てた直後に道具の一覧 | 許す 6 つと、deny に無い道具（`get_me` ・`create_pull_request` 等）が `ToolSearch` で見えた。**名指し deny の 7 つ**（`create_branch` ・`push_files` ・`merge_pull_request` を指定して確かめた）は**一覧に出ず、読み込みもできない**＝deny が効いている |
| 2 | (a) 許す読む道具が通る | `list_pull_requests`（head＝このブランチ）が通った（PR を作る前は 0 件）。`pull_request_read`（`get_check_runs`）・`get_check_run` ・`get_job_logs` も通った（下の 5） |
| 3 | (b2) 許可外の道具がフックで止まる | `get_me`（読む）・`create_pull_request`（書く）とも `mcp-allowlist-guard: ブロックしました` で止まった。`tmp/hook-fires.log` に 1 行ずつ残った。**⇒ PR は MCP では作れない。#505 は開発者が画面から作った** |
| 4 | 見張りの購読 | `subscribe_pr_activity`（#505）が通った。購読の知らせ（`subscription.created`）が届いた |
| 5 | CI を赤にして見張る（開発者の指定） | shellcheck が警告を出す 1 行の使い捨て（`scripts/zz-ci-red-probe.sh`・`b0f7036`）を送った。**`check_run.completed`（lint ・failure）の知らせが数秒でこの会話へ届いた**。`get_job_logs`（`return_content`）でログの本文が読めた＝`scripts/zz-ci-red-probe.sh:3:1: warning: … [SC2164]` ・`exit code 1`。`get_check_run` は通ったが、Actions の job の出力の欄は空（Actions の job は check run の output を持たない ⇒ 中身は `get_job_logs` で読む） |
| 6 | 直して緑へ | 使い捨てを消して送った（`e4a2c2f`）。手元の shellcheck は 63 本で exit=0 |

**権限の不足は無かった**（見張り ・CI の赤の中身の読み取り ・直しを送るところまで、許す 6 つと claude/ ブランチへの単一形の送り出しで足りた）。PR の作成だけは開発者の手番になる（設計どおり）。

## 7. 文書の追随の原稿（7.1 〜 7.3 は開発者の指示で 2026-11-18 に当てた。7.4 は受理で設計卓が決める）

**当てた形**＝7.1 は原稿どおり（`AGENTS.md` の太字を増やさないため、原稿の太字は外し、「Claude Code の設定であり、Codex は対象外」を足した）。7.2 は案の 1 文に「PR の作成は開発者が行う」を足して §7 の push の箇条の次に置いた（#505 の実機で分かった事実）。7.3 は原稿どおり（状態の欄の日付を 2026-11-18 ・`60d2947` で埋めた）。

### 7.1 `AGENTS.md` §10「Git 操作」2 つ目の箇条（`D-1377` で軽くした後の形に当てる）

現行:

> - **禁止(deny)**: MCP ツール(`mcp__*`)・`gh pr merge`・`gh api`(Bash と別経路で main へ書けるのを防ぐ)。

原稿:

> - **禁止(deny)**: `gh pr merge`・`gh api`(Bash と別経路で main へ書けるのを防ぐ)。**MCP ツール(`mcp__*`)は許可リストの 6 つだけ通す**(PR の見張りの購読 ・解除と、PR ・CI を読む 4 つ。`.claude/hooks/mcp-allowlist-guard.sh` が名前の完全一致で判定し、ほかはすべて止める。設計卓の武装中は 6 つも止める)。main へ届く 7 つ(ファイルの作成 ・更新 ・削除 ・merge ・自動 merge ・base の取り込み ・ブランチの作成)は名指しでも deny。PR へのコメント ・PR の作成 ・merge ・ファイルの書き込みは MCP では行わない。許す道具を足すのは開発者。

### 7.2 `AGENTS.md` §7

§7 は `mcp__*` に触れていない（`D-1377` の後）。**直しは不要。** ただし「許可」の箇条に MCP の見張りを足すなら、次の 1 文を末尾に足す案:

> - **MCP**: PR の見張り(`subscribe_pr_activity` ・`unsubscribe_pr_activity`)と PR ・CI を読む 4 つだけ使える(§10)。自分の `claude/` ブランチの PR の CI が赤のときは、読んで直し、`git push origin claude/<ブランチ名>` で直す。

### 7.3 `docs/process/remote-ops.md` §6

(1) 表の「MCP・別経路層」の行——内容の欄を次へ:

> `mcp__*` は **PreToolUse の許可リスト**(`mcp-allowlist-guard.sh`・matcher `mcp__.*`・`onFailure: block`)で、PR の見張りの購読 ・解除と PR ・CI を読む 4 つだけ通す(2026-11-18 まで一括 deny。followup `manufacturing-pr-watch-permission` ・`D-1368`)。止める側を名指し deny(列挙)だけに頼らないのは、GitHub MCP ・クラウドの仕組みの MCP に新しい書く道具が増えた日に素通しになるため(集合を閉じるのはフック)。第 2 層として main へ届く 7 つ(`push_files` ・`create_or_update_file` ・`delete_file` ・`merge_pull_request` ・`enable_pr_auto_merge` ・`update_pull_request_branch` ・`create_branch`)は名指しで deny に残す(フックの登録が消えたときの保険)。＋`gh pr merge`/`gh api` deny(Bash と別ツール面から main へ書ける穴を塞ぐ。autopilot-combomgr L7 の移植)。加えて**プラットフォーム側**: クラウド環境に紐づくコネクタは必要最小限・「Allow unrestricted branch pushes」OFF 維持

状態の欄:

> settings 側は**適用済み(S3-C3)**。**許可リストへの切り替えは 2026-11-?? 適用**(開発者)。`--self-test` 55 件合格。コネクタ最小化は開発者作業

(2) §6.3「それでも正史(main)へは書けない」の表の 3 行目:

> | 3 | `mcp__*` は **許可リストの 6 つだけ**(見張り 2 ・読む 4。`mcp-allowlist-guard.sh`)＋ main へ届く 7 つは名指しで **deny** ／ `gh pr merge` / `gh api` が **deny のまま** | **Bash と別経路で main へ書く穴** |

### 7.4 ほかに「`mcp__*` は deny」と書いている箇所（受理で設計卓が直すかを決める）

| 箇所 | 今の文 | 扱いの案 |
|---|---|---|
| `docs/process/deny-rules-inventory.md` §（表の #9）・下の多層防御の表 | `mcp__*` の deny | 「2026-11-18 に許可リストのフックへ移った」を添える |
| `.claude/commands/implement_plan_full.md:526` ・`.claude/commands/incorporate_plan.md:294` | 「`mcp__*` は今も deny」 | 「`mcp__*` は今は許可リストの 6 つ(見張り ・読む)だけ」へ。**`/sync_codex_config` の対象**（製造 Skill へ派生する） |
| `docs/handover/playbook-change-and-design-docs.md:176` ・`docs/handover/playbook-writing-instructions.md:1681` | 「`mcp__*` は引き続き／今も deny」 | 同上。playbook の版を上げる |
| `docs/process/design-desk-isolation.md:38` ・`docs/process/remote-ops.md:427` ・`scripts/design-desk-arm.sh:12` | 「MCP を一括 deny した理由」（歴史の説明） | 時点つき（「2026-07-20 に」）にするだけで足りる |
| `.claude/settings.json` の `_hooks_comment`（design-desk-guard の段）「MCP を一括 deny した理由と同じ型」 | 現在形のまま残る | **§5 の差分に含めた**（「2026-07-20 に…。MCP は 2026-11-18 から許可リストのフック」へ。レビュー 高-1） |
| `.codex/rules/default.rules:34` | Codex 側の注記 | **変えない**（開発者の決定＝Codex は使ってみてから） |
| `docs/audits/*` ・`docs/instructions/phase4/*` ・アーカイブ | 当時の記録 | 変えない |

---

## 8. 残課題（設計伝達レポート §4 は作らない＝プロンプトの指定。受理で設計卓が畳む）

1. **当てた後の実機の確かめ（§6.2）が未了**——settings を当てるのは開発者の手番。PR を赤にして見張りを確かめる（開発者の指定）。
2. **settings の冒頭の注記の「正史 main の真の担保はサーバ側の branch protection」**——既存の文。今は branch protection を使っていない（`remote-ops.md` §6 第 0 層「見送り」）。今回の差分では残した。
3. **`pull_request_read` ・`get_job_logs` の返り値はリポジトリの外の文字列**（PR のコメント ・CI のログ）——プロンプトの注入の面が増える。クラウドの仕組みはそれを「信用しないデータ」として包んで渡す（`get_check_run` の説明＝untrusted_external_data）。運用の規律は `AGENTS.md` には無い。要否は設計卓。
4. **`list_pull_requests` ・`pull_request_read` は他のリポジトリにも向けられる**——クラウドのセッションの GitHub の権限の範囲（このセッションは `plexiblinp/combomgr` だけ）が上限。フックはリポジトリを見ない。
5. **Codex（`.codex/`）は変えていない**（開発者の決定）。

---

## 9. 検査

### 9.1 `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）

取った時点＝`f115154`（フックのコミット）の作業ツリーに完了報告 ・progress-log を足した状態。レビューの取り込みの後に `check-artifact-integrity.sh` ・`check-md-emphasis.sh` ・`check-progress-log-index.sh` ・shellcheck を回し直した（§12）。

```
scripts/check-artifact-integrity.sh           exit=0  結果: 違反なし
scripts/check-actions-sha-pin.sh              exit=0  結果: 違反なし
scripts/check-browser-storage-keys.sh         exit=0  結果: 違反なし
scripts/check-change-number-sync.sh           exit=0  結果: 一致
scripts/check-code-doc-refs.sh                exit=0  結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--
scripts/check-completion-report-md-emphasis.sh exit=0  結果: 違反なし
scripts/check-derived-docs.sh                 exit=0  *以上。本レポートは stdout 出力のみで、リポジトリ内のファイルは
scripts/check-dist-readme.sh                  exit=0    ✅ アーカイブ名: tacpendium-linux-amd64.tar.gz
scripts/check-doc-inventory.sh                exit=0  結果: 型に無いファイルなし
scripts/check-doc-refs.sh                     exit=0  結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
scripts/check-enum-sync.sh                    exit=0  結果: ベースラインどおり(増加なし)
scripts/check-followup-backlog.sh             exit=0  情報提供型: 未解決件数や判定不能件数では失敗させません。
scripts/check-go-test-count1.sh               exit=0  結果: 違反なし
scripts/check-import-order.sh                 exit=0  結果: 違反なし
scripts/check-instruction-format.sh           exit=0  結果: 違反なし
scripts/check-manual-images.sh                exit=0  違反なし(説明書の図はすべて実在します: docs/usermanual)
scripts/check-md-emphasis.sh                  exit=0  結果: 違反なし
scripts/check-migration-license.sh            exit=0  結果: 違反なし
scripts/check-playbook-index.sh               exit=0  結果: 違反なし
scripts/check-progress-log-index.sh           exit=0  結果: 違反なし
scripts/check-public-snapshot.sh              exit=0  結果: 違反なし
scripts/check-release-archive.sh              exit=2  ERROR: dist/release が在りません。先に 'make release-archives' を実行してく
scripts/check-release-extraneous.sh           exit=2  ERROR: dist/release が在りません。先に 'make release-archives' を回してくだ
scripts/check-release-version.sh              exit=2  終了コード: 0=一致 / 1=不一致・起動しない・応答しない / 2=実行エ
scripts/check-stop-discipline.sh              exit=0  結果: 違反なし
scripts/check-third-party-attribution.sh      exit=0  結果: 違反なし
scripts/check-ui-japanese-literals.sh         exit=0  結果: 違反なし
```

- `check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-release-version.sh` の exit 2 は**前提の欠け**（`dist/release` が無い＝`make release-archives` を回していない）。本変更と関係しない。
- `check-artifact-integrity.sh` は本変更で走査対象に `mcp-allowlist-guard.sh` を足した。⇒ `OK  mcp-allowlist-guard.sh の自己検査が通る`。

### 9.2 shellcheck（CI と同じ版・同じ `run:`）

`pr-checks.yml` の job `lint` は shellcheck 0.11.0。PyPI の `shellcheck-py==0.11.0.1`（CI の固定の注記どおり、バイナリは同一）を作業用のディレクトリへ入れて、CI の `run:` をそのまま回した。

```
ShellCheck - shell script analysis tool
version: 0.11.0
対象: 63 本
exit=0
```

（`-S warning -f gcc`。警告 0 件。新しいフックは `git add -N` で対象に入れた状態で回した。）

### 9.3 回していないもの

- Go のテスト ・Vitest ・E2E——アプリのコードを変えていない（段 (iii) 相当）。
- 束 9 の CI の検査の段（`E-965`）——このブランチの起点の main に束 9 が入っているかは、マージの前に開発者が確かめる。

---

## 10. 守ったこと

- **Codex（`.codex/`）は変えていない。**
- **`gh api` ・`gh pr merge` の deny は残した**（§5）。
- `.claude/settings.json` はコミットしていない（一時的な 1 行の外しは開発者の許可の下で行い、戻した。`git diff` は空）。
- `docs/design/` ・`docs/handover/followup-backlog.md` ・`docs/process/parallel-board.md` は変えていない。
- 一時的に deny を外していた間も、MCP の道具は 1 つも呼んでいない。

## 11. レビュー

独立したレビューを 1 回通した＝`docs/progress/20261117-manufacturing-pr-watch-review.md`。取り込みは §12。

## 12. レビューの取り込み

高 1 ・中 3 ・低 4。**全件採用（「高」の不採用 0）**。中-2 は開発者に問い、回答（2026-11-18）＝「名指し deny を残す」。

| ID | 指摘 | 扱い | 何をしたか |
|---|---|---|---|
| 高-1 | settings の `_hooks_comment`（design-desk-guard の段）に「MCP を一括 deny した理由と同じ型」が現在形で残る | 採用 | §5 の差分に含めた（「2026-07-20 に…。MCP は 2026-11-18 から許可リストのフック」）。§7.4 の表にも 1 行 |
| 中-1 | 自己検査が exit 2 とその他の非 0 を見分けない | 採用 | `run_case` を rc で分けた（0＝通す ・2＝止める ・ほか＝NG）。破壊確認 (3) exit 1 ・(4) 未定義変数で 45 行が赤になることを §4 に足した |
| 中-2 | クラウドでは止め手がフック 1 層になる | **開発者の判断＝採用** | main へ届く 7 つ（`push_files` ・`create_or_update_file` ・`delete_file` ・`merge_pull_request` ・`enable_pr_auto_merge` ・`update_pull_request_branch` ・`create_branch`）を settings の deny に名指しで残す差分にした（§5）。注記 ・§7 の原稿 ・フックの見出しを「列挙だけに頼らない＋第 2 層は置く」へ書き分けた。§6.2 の (b) を「deny で止まる」「フックで止まる」の 2 つに分けた |
| 中-3 | allow に載せる理由が事実と逆に読める | 採用 | 注記とフックの見出しを「devContainer で確認の問いを出さないため。クラウドでは ask が素通り⇒止めるのはフック」へ |
| 低-1 | フックの見出しの時点 | 採用 | 「settings の差分を開発者が当てるまで」は一括 deny が止めている、と時点を付けた |
| 低-2 | matcher とフックの判定の範囲のずれ | 採用 | 名前のどこかに `mcp__` を含めば対象 ・英数字 ・`_` ・`-` 以外が混じれば止める ・番兵で末尾の改行を落とさない。自己検査に 4 行（途中の `mcp__` ・先頭の空白 ・末尾の改行 ・末尾のタブ）を足し、大文字の 2 行に「フック単体の防御」と注記した（自己検査は 51 → 55 件） |
| 低-3 | 「製造(Claude)だけ」 | 採用 | 「Claude Code の全セッション（Codex は対象外）」へ |
| 低-4 | 許す道具のメソッドの単位は閉じない | 採用 | §6.2 の 8 に「`pull_request_read` の `method` の列挙を逐語で記録する」を足した |
| 注記 | §9 の結果の SHA | 採用 | §9.1 に取った時点を書いた |

取り込みの後に回し直したもの＝自己検査（合格・通す 10 ・止める 45）・破壊確認 4 種（すべて赤）・shellcheck 0.11.0（対象 63 本・exit=0）・`check-artifact-integrity.sh`（違反なし）・`check-md-emphasis.sh` ・`check-progress-log-index.sh`。

*以上*
