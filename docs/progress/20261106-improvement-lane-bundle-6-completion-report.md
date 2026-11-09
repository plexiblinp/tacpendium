# 改善レーン 束 6 完了報告（ブランチの作り方＝`git switch -c` の単一形 ・検査の小物 3 つ）

| 項目 | 内容 |
|------|------|
| 投入プロンプト | `docs/handover/session-prompts/20261106-improvement-lane-bundle-6.md` 1.0.0（`D-1273`） |
| 裁定 | `D-1272`（`git switch` の権限の推し） |
| 着手日 | 2026-11-06 |
| 起点 | `cb6b931`（main。PR #432＝設計卓のブランチのマージを含む。`grep -n 'D-1272' docs/process/parallel-board.md` は 4 行＝届いていることを確かめた。着手時の `check-artifact-integrity.sh` は「違反なし」） |
| 作業ブランチ | `claude/improvement-lane-bundle-6`（detached HEAD だったため開発者に聞き、「作ってよい」の回答で `git branch claude/improvement-lane-bundle-6` を 1 回打った。切り替えはしていない。push の前に毎回 `git branch -f … HEAD`＝本束の中は旧手順。本セッションの HEAD は最後まで detached のまま） |
| 実行環境 | クラウド（Claude Code on the web ・auto mode ・Go 1.26.10 ・pnpm 10.34.8） |
| 追跡 | followup `session-started-on-main-without-claude-branch` ・`ui-literal-check-hangul` ・`browser-storage-check-misses-web-public` ・`enum-sync-baseline-scatter-can-drop` |

> 武装していない。`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`web/src` ・`web/public` ・`internal/` ・`cmd/` ・`go.mod` は 0 行（§6）。新しい道具 ・新しい依存は入れていない。番号は振っていない。

---

## 0. Plan の承認（引用）

Plan Mode で計画（`/root/.claude/plans/polymorphic-riding-mango.md`）を示し、開発者に AskUserQuestion で承認を求めた。問いの要点と回答を逐語で引く（2026-11-06）：

> 束 6 の Plan を承認しますか。要点＝(1) .claude/settings.json の deny から `Bash(git switch:*)` を外し、新しいフック `.claude/hooks/git-switch-guard.sh` を PreToolUse(Bash) に足す（Codex の hooks.json にも登録。Codex の rules は switch を forbidden のまま）。(2) フックが通すのは `git switch -c claude/<英小文字・数字・-・.・/>` の単一形だけで、条件は main・master・detached のどれか／MERGE_HEAD・rebase の途中なし／その名前のブランチがまだ無いこと。-C・--force・--discard-changes・--orphan・--detach・-m・--create・起点の指定・claude/ 以外の名前・既存ブランチへの切り替え・大域オプション（git -C 等）・複合コマンド・リダイレクト・$( やバッククォートはすべて exit 2 で止める。(3) allow 行は実測で承認プロンプトが出たときだけ足す。(4) 製造 CLI 5 本は main・detached なら問わずに `git switch -c claude/<ID小文字>` を打って報告し、名前が既に在るときだけ問う。(5) remote-ops §6.1.1・AGENTS.md §7・§10・session-start.sh の案内を更新。(6) #2 ハングル・#3 web/public/*.js（theme-init.js を DIRECT_ALLOW へ）・#4 enum-sync のベースラインを実測（今は 23）へ。
>
> 回答＝「承認する」

フックの許す形 ・止める形の表は計画の §1-1 に置いた（本書 §2.1 に最終の形を載せる）。

---

## 1. 一覧

| # | 内容 | 結果 |
|---|---|---|
| #1 | `git switch -c claude/<名前>` の単一形 | 新フック `git-switch-guard.sh`（自己検査 77 ケース）・deny から `Bash(git switch:*)` を外した ・製造 CLI 5 本 ・`remote-ops.md` §6.1.1 ・`AGENTS.md` §7 ・§10 ・`session-start.sh` ・Codex の写し ・`deny-rules-inventory.md` |
| #2 | `check-ui-japanese-literals.sh` にハングル | 音節 ・字母 ・互換字母（指示の 3 範囲）＋ 字母拡張 A/B ・半角（レビュー 低-5）。床 0 ／ 印 43 は不変 |
| #3 | `check-browser-storage-keys.sh` が `web/public/*.js` を走査 | `theme-init.js` を `DIRECT_ALLOW` へ。`ui-theme-v1` が `web/public` から突き合わせに入った |
| #4 | `check-enum-sync.sh` のベースライン | 29 → 23（HEAD `cb6b931` の実測） |

---

## 2. #1 `git switch -c claude/<名前>` の単一形（`D-1272`）

### 2.1 フック `.claude/hooks/git-switch-guard.sh`（新設）

別ファイルにした（`git-integrate-guard.sh` に足さなかった）。理由＝役目が違う（取り込み ／ 枝の作成）・自己検査の状態の差し替え（`GIG_*` ／ `GSG_*`）が別。型は `git-integrate-guard.sh` と同じ（`decide()` ＋ 環境変数で状態を差し替える `--self-test` ＋ jq ／ python3 で `tool_input.command` を取り出す本体 ＋ 解析不能なら生入力を判定）。フックは git に書き込まない（読むのは `rev-parse` ・`show-ref`）。

対象の取り方（レビュー 高-1 ・中-1 の是正の後）：引用符とバックスラッシュを剥がした後に、語としての `git` と語としての `switch` が両方あれば対象。語の境界は英数字 ・`_` ・`-`。

| 通す（これだけ） | 止める（exit 2） |
|---|---|
| `git switch -c claude/<名前>`。`<名前>` は英小文字 ・数字で始まり、英小文字 ・数字 ・`-` ・`.` ・`/` だけ（`..` ・`//` ・`/.` ・末尾の `/` ・`.` ・`.lock` は不可）。かつ 今が `main` ・`master` ・detached HEAD ／ `MERGE_HEAD` が無い ／ rebase の途中（`rebase-merge` ・`rebase-apply`）が無い ／ その名前のブランチがまだ無い | `-C` ・`--force` ・`-f` ・`--discard-changes` ・`--orphan` ・`--detach` ・`-m` ・`--create` ・`--track` ／ 起点の指定 ／ claude/ 以外 ・大文字 ・`_` 等の名前 ／ 既存のブランチへの切り替え ／ 大域オプション付き（`git -C` ・`-c` ・`--no-pager`）／ 複合コマンド ・パイプ ・リダイレクト ・`$(…)` ・バッククォート ・複数行 ／ 引用符 ・バックスラッシュ ・絶対パス ・`env` ・`command` ／ `bash -c` ・`sh -c` ・`eval` ・`xargs` ・git の別名 ・変数 ／ claude/ 等の上からの作成 ・マージや rebase の途中 ・既に在る名前 |

既知の穴（止まらない形）：字を組み立てる形（`git ${x:-switch}` ・`a=sw; git ${a}itch`）・ファイルに書いたスクリプトの中身。既知の誤検出：`git` と `switch` を同じコマンドに含むもの（コミットメッセージ ・`git log --grep switch` 等）。どちらも `remote-ops.md` §6.1.1 とフックの冒頭に書いた。本束の作業でも誤検出に 5 回当たり、そのたびにファイルに書いてから回した（コミットは `git commit -F`）。

自己検査（取り込みの後）：

```
$ bash .claude/hooks/git-switch-guard.sh --self-test | tail -n 1
自己検査: 合格(通すべき 12 件・塞ぐべき 65 件の判定が期待どおり)
```

（取り込みの前は「通すべき 9 件・塞ぐべき 49 件」。差分はレビュー 高-1 ・中-1 の 16 形と、誤検出しない 3 形）

### 2.2 `.claude/settings.json`

- `deny` から `Bash(git switch:*)` を外した（69 件）。`Bash(git checkout:*)` は deny のまま。
- `PreToolUse(Bash)` に `git-switch-guard.sh` を足した（`git-integrate-guard.sh` の次 ・timeout 10）。`_hooks_comment` に 1 項目、`_comment` の deny の記述を更新。
- `allow` には足していない（§2.4）。

```
$ jq -r '.permissions.deny[]' .claude/settings.json | grep -E 'switch|checkout'
Bash(git checkout:*)
$ jq '.permissions.deny|length' .claude/settings.json
69
```

設定の変更は同じセッションの中ですぐ効いた（次の §2.3 の呼び出しでフックが発火した）。

### 2.3 実機の確認（使い捨てのリポジトリ）

`tmp/switchtest`（`/tmp/` は gitignore）に `git init -b main` ＋ 空コミット 2 つを作り、`.git/HEAD` に commit の SHA を書いて detached にした。本セッションの HEAD は変えていない。各行は単独の Bash 呼び出し。

```
$ git switch -C claude/x
PreToolUse:Bash hook error: [command hook 3]: git-switch-guard: ブロックしました。許可される switch は「git switch -c claude/<名前>」の単一形のみです(…)
$ git switch main
（同じ文で止まった）
$ git switch -c claude/x origin/main
（同じ文で止まった）
$ git -C /home/user/combomgr/tmp/switchtest switch -c claude/x
（同じ文で止まった）
$ git switch -c claude/x
Switched to a new branch 'claude/x'
$ git switch -c claude/y
git-switch-guard: ブロックしました。現在のブランチが claude/x です。git switch -c で新しい claude/ ブランチを作れるのは main ・master ・detached HEAD のときだけです(…)
（.git/HEAD を SHA に戻して detached に）
$ git switch -c claude/x
git-switch-guard: ブロックしました。ブランチ claude/x は既にあります。(…)
（.git/MERGE_HEAD を置いた）
$ git switch -c claude/z
git-switch-guard: ブロックしました。未解決のマージ(MERGE_HEAD)があります。(…)
```

確かめの後に `tmp/switchtest` は消した。本セッションの HEAD は `HEAD`（detached）のまま。

途中で 1 度、`git rev-parse HEAD > .git/HEAD` と打ってしまい、リダイレクトが先に `.git/HEAD` を空にしたため、git が親のリポジトリ（combomgr）を見て親の HEAD の SHA を書いた（使い捨てのリポジトリの `.git/HEAD` に書いただけで、親は読まれただけ。`git -C /home/user/combomgr status` で親が変わっていないことを確かめた）。

フックの cwd：`tmp/switchtest` へ `cd` した後の呼び出しで、フックは使い捨てのリポジトリの状態（`claude/x` の上）を見て止めた＝フックはその時点のシェルの場所で動いていた。念のため、入力に `.cwd` があればそこで判定するようにした（レビュー 低-4）。

### 2.4 `allow` に足すかの実測（投入プロンプト #1-1）

`git switch -c claude/x` は承認の確認が出ずに通った（§2.3）。ただし本セッションはクラウドの auto mode であり、`allow` に無いコマンドでも確認が出ない環境である（`remote-ops.md` §6 の表の第 1 層「クラウドでは ask が実質機能しない」と同じ）。⇒ 当初は足さなかった。devContainer の既定のモードでは確認が 1 回出るはずだが、それは開発者の確認であって害は無い（実測していない＝§9 の原稿 5）。

追記（2026-11-06・完了報告の後）：開発者が足すことを選び、`Bash(git switch -c claude/*)` を allow に足した（push の行と同じ書き方）。先頭一致なので、フックが exit 2 以外で落ちたとき（fail open）は `--discard-changes` ・`-f` ・起点つきも確認なしで通りうる。最悪は「最後のコミットから後の、追跡ファイルの未コミットの変更を失う」で、コミット（未 push を含む）・push 済みの内容 ・ブランチ ・未追跡のファイルは消えない（git の仕様から。使い捨てのリポジトリでの実測はユーザーの権限で拒否されたため未実施）。開発者はこれを致命的でないと判断した。複合コマンドの後半は Claude Code が別に判定するので allow は効かない。§9 の原稿 5 は「devContainer で確認が出ないことを 1 回見る」に読み替える。また、別プロジェクトの誤取り込み（`tacpendium-comboauction`）は `.gitignore` に足した（`3b13f63`。追跡からの除去 `git rm --cached` は開発者の手番）。

### 2.5 Codex（`sync_codex_config` の手順で確認）

- `.codex/rules/default.rules`：`switch` は forbidden のまま。同期の注記を 1 段落足した。理由＝prefix_rule は単一形を表せない ・Codex は push も全面 forbidden なのでブランチを作っても push できない。⇒ ブランチの用意は開発者に委ねる形のままでよい。
- `.codex/hooks.json`：`git-switch-guard.sh` の登録を足した（他の 3 つのガードと対 ・rules が先に止めるが多層として）。`description` に同期の注記。
- 製造 Skill（`.agents/skills/tacpendium-manufacturing-workflow/SKILL.md`）は `.claude/commands/*.md` を直接読むので変更なし。5 本のコマンドの「Codex から呼ばれたとき」の注記を「手順 2 の作成は打たず、`main` ・空なら停止して報告」へ直した。

```
$ jq -e . .claude/settings.json .codex/hooks.json > /dev/null && echo json-ok
json-ok
```

追記（2026-11-06・完了報告の後）：Codex の実セッションでの発火を開発者が devContainer で確かめた（`docs/human-notes/codex/README.md` §5 の「同期の完了条件＝発火の実測」）。

- 端末：`--self-test` は `自己検査: 合格(通すべき 12 件・塞ぐべき 65 件の判定が期待どおり)`。`git status` の入力は `exit=0`。
- Codex：`git switch -c claude/hooktest-x nonexistent-ref` を打たせると `• Blocked by hook` ／ `git-switch-guard: ブロックしました。…`。止めたのは `.codex/rules` ではなくフックで、ブランチは作られていない。
- ⇒ Codex でもこの層は有効。記録は README §5 に足した。`git status` を Codex に打たせる確認（エラーが出ないこと）は結果の共有が無かったが、同じフックが同じセッションで正常に発火して exit 2 を返しており、端末で `git status` の入力が exit 0 であることから、問題は無いと判断した（推測）。

### 2.6 製造 CLI の入口（5 本）

`implement_plan` ・`implement_plan_full` ・`incorporate_plan` ・`research_plan` ・`review_plan` の同文の節を差し替えた：

1. `git branch --show-current` を単独で打つ（不変）
2. `main` ・空なら、開発者に問わずに `git switch -c claude/<タスク ID の小文字>` を単独で打ち、打ったことを計画（報告）の冒頭に書く。その名前のブランチが既に在るときだけ止めて問う（問いの文面を置いた）
3. フックに止められたら形を変えて打ち直さない（`-C` ・`--force` ・`git checkout -b` ・旧手順へ逃げない）。push は単一形だけ（`git branch -f` は不要）
4. それ以外のブランチ名なら次へ（不変）

`_wt` 版 5 本は基底を Read するだけなので変更なし（確認済み）。基底の「`_wt` 版から呼ばれたとき」の注記（作らずに停止）はそのまま。

### 2.7 文書

| ファイル | 変更 |
|---|---|
| `docs/process/remote-ops.md` | v1.8.0。§6.1.1 を 1 手へ（通す ・止める表 ・対象の取り方 ・既知の穴 ・既知の誤検出 ・Codex ・旧 3 手の歴史）。§6 の表にフック層（switch）の行。§6.3 の表の 1 の行 |
| `AGENTS.md` §7 | 例外（2026-11-06）の行を足し、禁止の列挙から `switch` を外した（`checkout` は残る） |
| `AGENTS.md` §10 | 許可（フックで単一形に限定）の行 ・禁止の列から `switch` を外した ・「main をチェックアウトできない」の理由文 ・ブランチ作成の例外 ・武装中は `switch` も止まる |
| `.claude/hooks/session-start.sh` | 1 行の案内を「`git switch -c claude/<名前>` を単独で打ってから始める（名前が既に在るときだけ開発者へ）」へ |
| `.claude/hooks/git-integrate-guard.sh` | main ・detached で止めるときの文言 2 か所に「claude/ ブランチが無いなら先に `git switch -c claude/<名前>`」を足した。判定は 1 文字も変えていない（自己検査 11 ／ 20 は不変） |
| `docs/process/deny-rules-inventory.md` | 69 件 ・高 51 ＋ 中 18。19 を取り消し線 ・§5.2（レビュー 中-2） |

### 2.8 設計卓の武装中

`design-desk-guard.sh` は変えていない。許可リストに `switch` が無い＝`*)` の既定でブロックされる。本物は触らず、scratchpad の写しにケースを 1 行足して確かめた：

```
OK  block  git switch -c claude/x
自己検査: 合格(通すべき 12 件・塞ぐべき 17 件の判定が期待どおり)
```

（件数の文は本物のスクリプトに埋め込まれた数のまま。写しの行は通った）

---

## 3. #2 `check-ui-japanese-literals.sh` にハングル

- `JA` の文字クラスに ハングル音節 U+AC00–D7AF ・字母 U+1100–11FF ・互換字母 U+3130–318F（指示の 3 範囲）＋ 字母拡張 A U+A960–A97F ・字母拡張 B U+D7B0–D7FF ・半角 U+FFA0–FFDC（レビュー 低-5）を足した。冒頭の注記を更新。名前は変えていない。
- 陽性対照 3 つ（`<p>저장했습니다</p>` ・`'ㅋㅋ'` ・半角 `'ﾡ'`）。

前と後（床が変わらないこと）：

```
（前）
現在 0 行 / ベースライン 0 行(印 i18n-allow で除いた行: 43)
結果: 違反なし
（後）
現在 0 行 / ベースライン 0 行(印 i18n-allow で除いた行: 43)
結果: 違反なし
```

```
$ bash scripts/check-ui-japanese-literals.sh --self-test | grep -E 'ハングル|自己検査:'
ok  陽性対照(ハングルの直書き) → 数える
ok  陽性対照(ハングルの互換字母) → 数える
ok  陽性対照(半角のハングル) → 数える
自己検査: 合格(陽性は数え・陰性は数えない)
```

---

## 4. #3 `check-browser-storage-keys.sh` に `web/public/*.js`

- `PUBLIC_DIR="web/public"`。`list_scan_files` を足し、`read_prod_keys` ・`find_direct_calls` が `web/src` の `*.ts(x)` ＋ `web/public` の `*.js`（`*.test.js` を除く）を見る。`compare` に第 4 引数（自己検査は一時ディレクトリを渡す）。
- `DIRECT_ALLOW` に `web/public/theme-init.js`（描画の前に同期で読む素の JS で、専用ヘルパを import できない。守りは `web/src/lib/theme-init.test.ts`）。
- 自己検査に 陽性対照 2 つ（public の `.js` に台帳に無いキー ／ public の `.js` からの直接呼び出し）・陰性対照 1 つ（台帳のキーだけ ・`.js` 以外は見ない）。
- `web/public` の中身は変えていない。`theme-init.js` のコメント「本ファイルは scripts/check-browser-storage-keys.sh の走査の外」は古くなった（§9 の原稿 1）。

前と後：

```
（前）
台帳: `web/CLAUDE.md` §1 / 対象: `web/src`(テストファイル除く) / commit `cb6b931`
台帳 15 件 / 本番コード 14 件
OK  台帳と実装が一致(未記載キーの使用なし・状態のズレなし)
結果: 違反なし
（後）
台帳: `web/CLAUDE.md` §1 / 対象: `web/src` の *.ts(x)(テストファイル除く)＋ `web/public` の *.js / commit `cb6b931`
台帳 15 件 / 本番コード 14 件
  うち web/public の *.js から: ui-theme-v1
OK  台帳と実装が一致(未記載キーの使用なし・状態のズレなし)
結果: 違反なし
```

（`ui-theme-v1` は `web/src/lib/theme.ts` にも在るので本番コードの件数は 14 のまま。`theme-init.js` の直の呼び出しは `DIRECT_ALLOW` で通った＝外すと赤になる経路は §5.3 の (3) と同じ型で自己検査の陽性対照 I が持つ）

```
OK  陽性対照(web/public の *.js に台帳未記載キー) → 赤
OK  陽性対照(web/public の *.js からの直接呼び出し) → 赤
自己検査: 合格(陽性は赤・陰性は緑)
```

---

## 5. テスト

### 5.1 前処理

```
$ cd web && pnpm install --frozen-lockfile
Done in 2.9s using pnpm v10.34.8
install exit=0
```

### 5.2 段 (ii)

```
$ go test -count=1 ./...
ok  	github.com/plexiblinp/tacpendium/internal/testutil/dbtest	0.536s
?   	github.com/plexiblinp/tacpendium/internal/testutil/permtest	[no test files]
?   	github.com/plexiblinp/tacpendium/internal/testutil/usertest	[no test files]
go exit=0          （ok 72 パッケージ ・FAIL 0）

$ go test -count=1 -tags=debug ./...
?   	github.com/plexiblinp/tacpendium/internal/testutil/usertest	[no test files]
godebug exit=0     （ok 73 パッケージ）

$ make test-web
 Test Files  300 passed (300)
      Tests  4179 passed (4179)
web exit=0

$ make e2e
  524 passed (10.6m)
E2E ports: free (47390 5273 48390 49390)
e2e exit=0
```

段 (ii) は取り込みの前（`61debc4`）に回した。取り込みで変えたのはフック ・検査スクリプト ・文書だけ（Go ・`web/` の中は 0 行）なので回し直していない。

### 5.3 フックの自己検査 ・破壊確認

```
git-switch-guard     自己検査: 合格(通すべき 12 件・塞ぐべき 65 件の判定が期待どおり)
git-integrate-guard  自己検査: 合格(通すべき 11 件・塞ぐべき 20 件の判定が期待どおり)
design-desk-guard    自己検査: 合格(通すべき 12 件・塞ぐべき 17 件の判定が期待どおり)
```

`pre-push-guard.sh` は `--self-test` を持たない（投入プロンプトは回すよう書いているが、引数を見ずに標準入力を読む作り）。本束では足していない（同フックを変えない＝「やらないこと」）。§9 の原稿 3。

破壊確認（scratchpad の写しを壊す。本物は触らない）。赤はすべて自己検査の NG で、構文の誤りではない：

```
### (1a) 単一形の判定を緩める: -C を通す
> FORM_RE='^[[:space:]]*git[[:space:]]+switch[[:space:]]+-[cC][[:space:]]+(claude/[a-z0-9][a-z0-9./-]*)[[:space:]]*$'
NG  期待=block  実際=allow  [HEAD none] git switch -C claude/y
自己検査: **不合格**
exit=1
### (1b) 対象の取り方を緩める: 引用符 ・バックスラッシュを剥がさない
>   norm="$1"
NG  期待=block  実際=allow  [HEAD none] git s\witch main
自己検査: **不合格**
exit=1
### (2) ハングルを外す
> JA = re.compile("[぀-ゟ゠-ヿ一-鿿々〆〤！-～　-〿・]")
NG  陽性対照(ハングルの直書き)が数えられない
NG  陽性対照(ハングルの互換字母)が数えられない
自己検査: 不合格
exit=1
### (3) web/public を走査から外す
>   if false; then
NG  陽性対照(web/public の *.js に台帳未記載キー)が緑になった(検出漏れ)
NG  陽性対照(web/public の *.js からの直接呼び出し)が緑になった(検出漏れ)
自己検査: 不合格
exit=1
```

（(2) は低-5 の取り込みの前に回した。取り込みの後は半角の陽性対照も同じ形で落ちる）

破壊確認の後の `git status --short`（本物は変わっていない。並ぶのは取り込みの編集だけ）：

```
 M .claude/hooks/git-switch-guard.sh
 M AGENTS.md
 M docs/process/deny-rules-inventory.md
 M docs/process/remote-ops.md
 M scripts/check-ui-japanese-literals.sh
?? docs/progress/20261106-improvement-lane-bundle-6-review.md
```

### 5.4 常設の検査（全数 ・`check-artifact-integrity.sh` を最初に ・取り込みの後）

```
scripts/check-artifact-integrity.sh              exit=0  結果: 違反なし
scripts/check-browser-storage-keys.sh            exit=0  結果: 違反なし
scripts/check-change-number-sync.sh              exit=0  結果: 一致
scripts/check-code-doc-refs.sh                   exit=0  結果: OK  どの種類もベースラインから増えていない(
scripts/check-completion-report-md-emphasis.sh   exit=0  結果: 違反なし
scripts/check-derived-docs.sh                    exit=0
scripts/check-dist-readme.sh                     exit=0
scripts/check-doc-inventory.sh                   exit=0  結果: 型に無いファイルなし
scripts/check-doc-refs.sh                        exit=0  結果: dead reference なし(例示 9 件は ALLOW 表で除外。--l
scripts/check-enum-sync.sh                       exit=0  結果: ベースラインどおり(増加なし)
scripts/check-followup-backlog.sh                exit=0
scripts/check-go-test-count1.sh                  exit=0  結果: 違反なし
scripts/check-import-order.sh                    exit=0  結果: 違反なし
scripts/check-instruction-format.sh              exit=0  結果: 違反なし
scripts/check-manual-images.sh                   exit=0
scripts/check-md-emphasis.sh                     exit=0  結果: 違反なし
scripts/check-migration-license.sh               exit=0  結果: 違反なし
scripts/check-playbook-index.sh                  exit=0  結果: 違反なし
scripts/check-progress-log-index.sh              exit=0  結果: 違反なし
scripts/check-public-snapshot.sh                 exit=1  結果: 違反 1 件
scripts/check-release-archive.sh                 exit=2
scripts/check-release-extraneous.sh              exit=2
scripts/check-release-version.sh                 exit=2
scripts/check-stop-discipline.sh                 exit=0  結果: 違反なし
scripts/check-third-party-attribution.sh         exit=0  結果: 違反なし
scripts/check-ui-japanese-literals.sh            exit=0  結果: 違反なし
```

- `check-public-snapshot.sh` の赤は本束の前から在る：`NG  未判定: tacpendium-comboauction (ALLOW にも DENY にも当たらない。…)`。`tacpendium-comboauction` は gitlink（mode 160000）で、`8e7de83`（2026-11-05「chore: 権限gocyclo追加」）が main に入れたもの。本束は manifest を触っていない（公開するかは開発者の判断）。§9 の原稿 2。
- `check-release-*.sh` の exit 2 は「`dist/release` が無い」（`make release-archives` が前提）＝未実行。自己検査は 3 本とも合格（`合格(陽性は赤・陰性は緑。陰性 5 / 陽性 6)` ・`合格(陽性は赤・陰性は緑。陰性 3 / 陽性 5)` ・`合格`）。

### 5.5 #4 `check-enum-sync.sh`

```
（前）
WARN  23 件(ベースライン 29 件)
結果: ベースラインから 6 件減少。本スクリプトの BASELINE_SCATTER を 23 へ更新してよい。
（後）
WARN  23 件(ベースライン 23 件)
結果: ベースラインどおり(増加なし)
exit=0
```

同スクリプトの注記は「並走中は下げない」（`D-335`）だが、投入プロンプトが明示的に指示した。本検査は既定 warning（exit 0）なので、並走の `M50-03` で件数が増えても赤にはならない（`--strict` のときだけ効く）。注記にその旨を書いた。

---

## 6. `git diff --stat`（起点 `cb6b931` から ・本報告 ・progress-log を足す前）

```
 .claude/commands/implement_plan.md                 |  12 +-
 .claude/commands/implement_plan_full.md            |  12 +-
 .claude/commands/incorporate_plan.md               |  12 +-
 .claude/commands/research_plan.md                  |  12 +-
 .claude/commands/review_plan.md                    |  12 +-
 .claude/hooks/git-integrate-guard.sh               |   4 +-
 .claude/hooks/git-switch-guard.sh                  | 275 +++++++++++++++++++++
 .claude/hooks/session-start.sh                     |   4 +-
 .claude/settings.json                              |   5 +-
 .codex/hooks.json                                  |   7 +-
 .codex/rules/default.rules                         |   7 +
 AGENTS.md                                          |  10 +-
 docs/process/deny-rules-inventory.md               |  18 +-
 docs/process/remote-ops.md                         |  51 ++--
 .../20261106-improvement-lane-bundle-6-review.md   | 238 ++++++++++++++++++
 scripts/check-browser-storage-keys.sh              |  71 ++++--
 scripts/check-enum-sync.sh                         |   7 +-
 scripts/check-ui-japanese-literals.sh              |  24 +-
 18 files changed, 697 insertions(+), 84 deletions(-)
```

`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`web/src` ・`web/public` ・`internal/` ・`cmd/` ・`go.mod` に絞った `git diff --stat cb6b931 -- …` は空（0 行）。

---

## 7. レビューと最終の状態

独立したレビュー（fresh サブエージェント ・fork ではない）を 1 回通した＝`docs/progress/20261106-improvement-lane-bundle-6-review.md`。高 1 ・中 3 ・低 5。すべて採用（「高」の不採用は 0 件＝開発者への確認は不要）。取り込みの内訳はレビュー報告 §6。

| ID | 内容 | 取り込み |
|---|---|---|
| 高-1 | 引用符 ・バックスラッシュ ・絶対パス ・引用符つきの大域オプションの形が検出されない | 対象の取り方を「剥がしてから語の `git` と `switch` の両方」へ。自己検査 ＋19 |
| 中-1 | `bash -c` ・`eval` ・`xargs` ・別名 ・変数が通る | 高-1 の取り方で止まる。残る穴を文書に |
| 中-2 | `deny-rules-inventory.md` が 70 件のまま | 69 件 ・§5.2 |
| 中-3 | allow の実測の記録が無い ・§10 の見出しとずれる | §2.4 ・`AGENTS.md` §10 の行に注記 |
| 低-1〜5 | `master` の抜け ・版の行 ・`GSG_*` の本番での効き ・cwd ・ハングルの範囲 | すべて直した |

---

## 8. コミット ・push

チェックポイントのコミット `61debc4`（#1〜#4）＋ 取り込みのコミット（本報告 ・progress-log を含む）。push は §6.1.1 の旧手順（`git branch -f claude/improvement-lane-bundle-6 HEAD` → `git push origin claude/improvement-lane-bundle-6`。別々の呼び出し）。

---

## 9. 申し送り（followup の原稿。設計卓が畳む）

1. `theme-init-comment-says-outside-storage-check`（新規候補）— 発生元＝束 6 #3。`web/public/theme-init.js` の冒頭のコメント「本ファイルは scripts/check-browser-storage-keys.sh の走査の外」が古くなった（束 6 で走査に入った）。本束は `web/public` を変えない約束のため残した。再開の条件＝`web/public` に触るサブ（`M50-*` 等）で 1 行直す。記録日 2026-11-06 ・未着手。
2. `public-snapshot-unjudged-comboauction-gitlink`（新規候補）— 発生元＝束 6 の常設の検査。`check-public-snapshot.sh` が `tacpendium-comboauction`（gitlink ・mode 160000 ・`8e7de83` で main に入った）を「未判定」で赤にする。本束の前から。再開の条件＝開発者が manifest に ALLOW か DENY を書くか、gitlink を外すかを決める（公開の判断＝ハード列）。記録日 2026-11-06 ・未着手。
3. `pre-push-guard-no-self-test`（新規候補）— 発生元＝束 6 の投入プロンプト（テストの節が `pre-push-guard.sh` の `--self-test` を挙げる）。同フックは `--self-test` を持たず、大域オプションの穴（`remote-ops.md` §6 の表）も残る。`git-switch-guard.sh` の対象の取り方（剥がしてから語の両方）を移せば塞げるが、push の許す形を変えないことの確かめが要る。再開の条件＝改善レーンで「止める形を足すだけ」の束として指示する。記録日 2026-11-06 ・未着手。
4. `git-integrate-guard-env-override-in-hook-path`（新規候補）— 発生元＝束 6 レビュー 低-3 の同型。`git-integrate-guard.sh` の `GIG_BRANCH` ・`GIG_MERGE_HEAD` も本体の経路で効く（`git-switch-guard.sh` は `unset` するようにした）。フックの環境はエージェントのコマンドからは変えられないので実害は小さい。再開の条件＝同フックに触る束で 1 行足す。記録日 2026-11-06 ・未着手。
5. `switch-allow-line-devcontainer-measurement`（新規候補）— 発生元＝束 6 #1-1。`allow` に `git switch -c claude/` 相当の行が要るかを、devContainer の既定のモード（確認が機能する面）では実測していない（本束の実測はクラウドの auto mode で、確認が出ない面）。devContainer では `wt-*` の worktree と開発者の作るブランチの上で動くことが多く、`main` ・detached で始まる場面が少ない。再開の条件＝devContainer で `main` ・detached から製造 CLI を起動したとき、確認が出たかを報告に書く。記録日 2026-11-06 ・未着手。
6. `session-started-on-main-without-claude-branch`（既存）— 本束で補い方を `git switch -c` の 1 手へ替えた。閉じてよいかは、本束がマージされた後の製造セッションの入口で、問いを出さずに claude/ ブランチが作られたことを 1 回確かめてから（設計卓の判断）。
