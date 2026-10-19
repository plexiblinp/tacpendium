# 改善レーン完了報告（製造の入口でブランチを確かめる）

| 項目 | 内容 |
|------|------|
| 投入プロンプト | `docs/handover/session-prompts/20261013-improvement-lane-branch-guard.md` 1.0.0（`D-1145`） |
| 追跡 | followup `session-started-on-main-without-claude-branch` |
| 着手日 | 2026-10-14 |
| 起点 | `597f937`（**detached HEAD**＝`HEAD detached from refs/heads/main`） |
| 作業ブランチ | `claude/improvement-lane-branch-guard`（下の §0 のとおり、開発者の許可を得て補い方で作った） |

> アプリの振る舞いは変えていない（`internal/` ・`web/src/` ・`cmd/` ・`migrations/` は無変更）。`.claude/settings.json` ・`.claude/hooks/` ・`.codex/` ・ボード ・followup ・`docs/design/` は 1 文字も触っていない。番号は振っていない。

---

## 0. このセッション自身も claude/ ブランチの無い状態で始まった

- 起動直後の `git branch --show-current` は**空**（detached HEAD。`git branch -a` は `main` ・`origin/main` だけ）。**`M52-04` ・`M52-05` に続く 3 本目**である。
- 作業を始める前に開発者へ聞き、「`claude/improvement-lane-branch-guard` で進めて」の返事を得た。
- 打った形＝`git branch claude/improvement-lane-branch-guard`（起点 `597f937`）→ コミット → `git branch -f claude/improvement-lane-branch-guard HEAD` → `git push origin claude/improvement-lane-branch-guard`（それぞれ単独の呼び出し）。
- **detached なので、ローカルの `main` は動いていない**（`main` 上で始まった `M52-04` ・`M52-05` とは副作用が違う。§2 の表に両方を書いた）。

## 1. 製造 CLI の入口（やること 1）

| ファイル | 変えたこと |
|---|---|
| `.claude/commands/implement_plan.md` | 導入文の直後・最初の `##` の前に「## 入口: ブランチの確認（最初に必ず実行・指示書を読む前）」を足した。導入文の「最初に以下のバリデーション」を「最初に下の『入口: ブランチの確認』と、続くバリデーション」へ |
| `.claude/commands/implement_plan_full.md` | 同上（「引数バリデーション」の前） |
| `.claude/commands/incorporate_plan.md` | 同上 |
| `.claude/commands/research_plan.md` | 同上（「技術スタック前提」の前。既存の「ステップ0: 引数の分解」と名前が重ならないよう、5 本とも「ステップ」ではなく独立の節にした） |
| `.claude/commands/review_plan.md` | 同上 |

**節の中身（5 本とも逐語で同じ）**

1. `git branch --show-current` を単独の呼び出しで打つ（パイプ ・`cd …;` を付けない）。
2. `main` ・空なら、**指示書を読む前に止めて**定型文で聞く（「claude/ ブランチがありません（現在: main ／ detached HEAD）。このまま進むとコミットが main に積まれ、push の段で止まります。claude/<案> を作ってよいですか。」。案は `remote-ops.md` §6.1 の `claude/m{N}-{NN}`）。
3. 許されたら `remote-ops.md` §6.1.1 の補い方。checkout ・switch ・refspec 形は使わない。
4. それ以外の名前なら進む。計画（または報告）の冒頭にブランチ名を書く。
5. 注記 2 つ＝`_wt` 版から呼ばれたとき ／ Codex から呼ばれたとき（下）。

**判断**

- **`allowed-tools`（frontmatter）は変えていない。** `Bash(git branch)` ・`Bash(git branch:*)` ・`Bash(git push origin claude/*)` は `.claude/settings.json` の allow に在る。`implement_plan_full.md` の `allowed-tools` は `ipf.md` が逐語で写しているため（`custom-commands.md`）、片方だけ触ると食い違う。
  - 検討した案＝(a) 5 本の frontmatter に `Bash(git branch:*)` を足す ／ (b) 足さない。**(b) を選んだ**＝settings 側で通るので効きは同じで、`ipf.md` との同期の手間だけが増えるため。
- **`_wt` 5 本（`implement_plan_wt` ・`implement_plan_full_wt` ・`incorporate_plan_wt` ・`research_plan_wt` ・`review_plan_wt`）は本体を変えていない。** どれも「基底の `.claude/commands/<基底>.md` を Read して従う」だけなので、入口の節は自動で効く。
  - ただし worktree ガードは「git 操作はしない」と書く。そこで基底側の節に「`_wt` 版から呼ばれたとき＝確認は読むだけ・`main` ・空なら停止して報告するだけ（ブランチは作らない）」の注記を置いた。worktree のブランチは `scripts/wt-new.sh` が `wt/<name>` で作る（`:28`）ので、正常なら手順 4 で素通りする。
  - 検討した案＝(a) `_wt` 側のガードに同じ確認を足す ／ (b) 基底の注記で足りる。**(b) を選んだ**＝`_wt` は基底を必ず読むので二重に書くとずれる元になるため。
- **短縮エイリアス `ipf` ・`rsch` も基底を読むだけ**なので変えていない。
- 置き場を「指示書を読む前」にした理由＝指示書を読み始めると、その時点で計画の文脈が積まれ、止めたときの捨てが大きいため（プロンプトの指定どおり）。

## 2. `docs/process/remote-ops.md`（やること 2）

- 見出しは `grep -n '^##'` で確かめた。`## 6. push・ブランチ統制(多層防御)`（:146）の中、`### 6.1 ブランチ戦略` の末尾、`## 6.2` の直前に **`### 6.1.1 claude/ ブランチの無い main で始まったとき`** を足した。
  - ★`6.2` ・`6.3` ・`6.4` は `##` で書かれている（`## 6` の子ではなく兄弟の見た目）。`## 6` の中に入れるため `###` で 6.1 の下に置いた。
- 中身＝気づき方（入口の確認・開発者に聞いてから）／ 補い方 4 行の表（`git branch` → 単一形 push → `git branch -f … HEAD` → 単一形 push）／ 副作用（`main` 上 ＝ローカル `main` が `origin/main` より進む・戻すのは開発者 ／ detached ＝`-f` までは HEAD からしか辿れない ／ どちらでも `git-integrate-guard.sh` が取り込み系をすべて止める）／ やってはいけない形（refspec 形 ・複合コマンド ・フラグ ・checkout ・switch）／ Codex では使えない（push が全面 forbidden）。
- `git-integrate-guard.sh` の記述は実物で確かめた（`:56-61`＝`main` ・detached では fetch も含めて止める）。
- 文書の版を v1.6.1 → **v1.7.0**（ステータス行に 1 項）。

## 3. Codex の派生物（やること 3）

**同期は要らない。`.codex/` ・Skill は変えていない。**

- 根拠＝`docs/human-notes/codex/README.md` §5 の同期トリガー表「製造系コマンド本文の変更 ＝ 原則同期不要。Skill が同じファイルを直接読むため、Codex 互換性だけ確認する」。今回はコマンドの追加 ・削除 ・改名が無く（Skill の許可一覧 ・description に影響なし）、settings ・hooks ・`AGENTS.md` §7 ・§10 も変えていない。
- 互換性の確認＝Codex の Skill（`.agents/skills/tacpendium-manufacturing-workflow/SKILL.md` ステップ 5）は `.claude/commands/<name>.md` を全文読むので、入口の節は Codex にも届く。
  - `git branch --show-current` は `.codex/rules/default.rules` の forbidden（push ・checkout ・switch 等）に無い＝打てる。
  - **補い方の push は Codex では forbidden**（同 `:15`）。⇒ 節に「Codex から呼ばれたとき＝補い方は使わず、ブランチの用意を開発者に委ねる」の注記を置いた（正本側に 1 行。派生物は不変）。
- `/sync_codex_config` の観点で見た差分＝0（正本のうち変えたのは製造系コマンドの本文だけ）。

## 4. `session-start.sh` の警告の案（やること 4・実装していない）

フックは git に書き込まない方針なので、**読むだけの `git branch --show-current` 1 回**で判定する。

| 項目 | 案 |
|---|---|
| 出す条件 | (1) 作業ツリーの中（`git rev-parse --is-inside-work-tree` が true）かつ (2) `git branch --show-current` が `main` ・`master` ・空（detached）。(3) `wt-*` の worktree の中では出さない（ブランチは開発者が管理している） |
| 出す先 | **stdout に 1 行**。★`session-start.sh` は「出力はすべて stderr」（同ファイル冒頭 §4.2-3）だが、stderr は Claude の文脈に入らない（`remote-ops.md` §5.2.2）。**エージェントに気づかせるのが目的なので、この 1 行だけは stdout に出す例外が要る**。正常時（claude/ 上）は 1 バイトも出さない＝§4.2-3 の狙い（毎回の行で埋もれさせない）は保てる |
| 終了 | 無条件に exit 0（セッションを止めない） |
| 文面 | `session-start: ★claude/ ブランチがありません（現在: <main ／ detached HEAD>）。作業を始める前に開発者へ「claude/<案> を作ってよいか」を聞いてください（docs/process/remote-ops.md §6.1.1）。` |
| 位置 | 既存の 3 ステップより前（環境整備の失敗とは無関係に必ず出す）。`timeout` は不要（git の参照 1 回） |
| 当て方 | `.claude/hooks/` の変更なので開発者が当てる（`remote-ops.md` §6.3 の「self-modification」の制約）。当てた後の発火の確認は、`main` で起動したセッションの最初の文脈に 1 行が在るかで見る |

## 5. 検査

| 検査 | 結果 |
|---|---|
| `bash scripts/check-artifact-integrity.sh`（1 本目） | EXIT=0「違反なし」 |
| `bash scripts/check-md-emphasis.sh`（既定の範囲） | EXIT=0（現在 50 行 ／ ベースライン 110 行） |
| `bash scripts/check-md-emphasis.sh .claude/commands/implement_plan.md docs/process/remote-ops.md` | 1 行（`implement_plan.md:217`）。**起点の版でも同じ行が出る**（起点では `:195`＝入口の節 22 行ぶんずれただけ）＝本束由来ではない |
| `bash scripts/check-md-emphasis.sh <本報告>` | 報告を書いた後に回す（§6 に結果） |
| `bash scripts/check-doc-refs.sh` | EXIT=0「dead reference なし」 |
| `bash scripts/check-progress-log-index.sh` | 報告を書いた後に回す（§6 に結果） |
| `/sync_command_catalog` の観点 | コマンドの追加 ・削除 ・改名 ・description の変更が無い ⇒ `docs/human-notes/custom-commands.md` との食い違いは生じない |

## 6. 報告を書いた後の検査と差分

| 検査（報告と索引を書いた後） | 結果 |
|---|---|
| `bash scripts/check-progress-log-index.sh` | EXIT=0 |
| `bash scripts/check-md-emphasis.sh <本報告>` | 検出 0 行 |
| `bash scripts/check-artifact-integrity.sh`（書いた後にもう一度） | EXIT=0 |

`git diff --cached --stat 597f937`（起点との差。2026-10-15 に §8 を足した後の値）:

```
 .claude/commands/implement_plan.md                 |  24 ++++-
 .claude/commands/implement_plan_full.md            |  24 ++++-
 .claude/commands/incorporate_plan.md               |  24 ++++-
 .claude/commands/research_plan.md                  |  24 ++++-
 .claude/commands/review_plan.md                    |  24 ++++-
 docs/process/remote-ops.md                         |  32 ++++++-
 ...rovement-lane-branch-guard-completion-report.md | 161 +++++++++++++++++++++
 docs/progress/progress-log.md                      |   5 +
 8 files changed, 312 insertions(+), 6 deletions(-)
```

★`.claude/commands/` ・`docs/process/remote-ops.md` ・本報告 ・progress-log だけ（`.codex/` は不変＝§3）。

## 7. 設計卓へ（§J 行の原稿・候補）

- **followup `session-started-on-main-without-claude-branch` は「入口で気づく ・補える」まで着地した**（閉じるかは設計卓）。原因（プラットフォームが claude/ ブランチを作らない）は残る。本セッションで 3 本目が起きた（§0。今回は detached HEAD）。
- **候補（開発者の手番）**: §4 の `session-start.sh` の 1 行警告。当てるなら `.claude/hooks/session-start.sh` 冒頭の「出力はすべて stderr」の注記に例外を 1 つ書き足す必要がある。
- **候補**: `remote-ops.md` の `## 6.2` ・`## 6.3` ・`## 6.4` が `##` で書かれ、`## 6` の子に見えない（見出しの階層のずれ。直していない）。
- **★`pre-push-guard.sh` ・`git-integrate-guard.sh` の検出の穴**: 実測と開発者の判断は §8。**開発者の判断＝いったん直さない**（2026-10-15。直すと偽陽性が増えるため）。設計卓へは「既知の穴として記録する」候補として渡す（followup の行を立てるか・どの層の課題として持つかは設計卓）。

## 8. フックの検出の穴（実測 ・開発者の判断）

### 8.1 見つけた経緯

本束の最初の push を、誤って `git -C /home/user/combomgr push origin claude/improvement-lane-branch-guard` の形で打った。**`pre-push-guard.sh` に止められず通った**（宛先は claude/ なので実害なし。2 回目からは単一形で打った）。**このレーンが作った穴ではない**＝フックの新設（2026-07-20）の時点から在る。当時の自己テスト 10 本は refspec 形 ・`push` の後ろのフラグ ・複合コマンドを見ており、`git` と `push` の間に何かが挟まる形を一度も試していなかった。

### 8.2 原因

フックは 2 段で判定する。(1) 「push か」を正規表現 `(^|[;&|[:space:]])git[[:space:]]+push` で見る ／ (2) push なら単一形 `git push origin claude/<名前>` かを見る。**`git` と `push` の間に大域オプションが挟まる形と、`git` をパスで書いた形は (1) で「push ではない」と読まれ、`exit 0` で通る**（(2) の照合に届かない）。フックは渡された文字列だけを見るので、**環境に依らず同じ結果**になる（devContainer でも開発者が同じ結果を確かめた＝下の表の 1 行目 ・対照）。

### 8.3 実測（フックに見本の入力を渡しただけ。push はしていない）

| 形 | フック | 結果 |
|---|---|---|
| `git -C . push origin main` | `pre-push-guard.sh` | **素通り（exit 0）**——クラウド ・devContainer の両方で実測 |
| `git -c a=b push origin main` | 同 | **素通り（0）** |
| `git --no-pager push origin main` | 同 | **素通り（0）** |
| `/usr/bin/git push origin main` | 同 | **素通り（0）**（`git` の直前が `/` で、(1) の「直前は空白か記号」に合わない） |
| `command git push origin main` | 同 | 止まる（2） |
| `git push origin HEAD:main` | 同 | 止まる（2） |
| `git push origin main`（対照） | 同 | 止まる（2）——両環境で実測 |
| `git -C . merge origin/feature` | `git-integrate-guard.sh` | **素通り（0）**＝取り込みのガードも同型 |
| `git merge origin/feature`（対照） | 同 | 止まる（2） |

### 8.4 残る防御

- **devContainer**: `settings.json` の allow は `Bash(git push origin claude/*)` だけなので、`git -C . push origin main` は承認の確認に回る（確認を飛ばす設定でなければ止まる）。
- **クラウド**: 確認は実質機能しない（`remote-ops.md` §6 の V-2）。本束の `git -C … push` も確認なしで通った。サーバ側の main の保護（第 0 層）は見送り中。**残るのはプラットフォーム側のブランチの制限だけで、この形で main に届くかは確かめていない**（確かめるには main への push を試すしかないため）。

### 8.5 直し方の案と、直さない判断

- **案**: (1) の検出を広げ、`git`（パスで書いた形を含む）の後に大域オプションが続き、その次に `push`（`git-integrate-guard.sh` は `fetch` ・`pull` ・`merge`）が来る並びも対象と見なす。⇒ (2) の単一形の照合で落ちる。許可している単一形は変わらない。自己テストに §8.3 の形を足す。
- **トレードオフ**:
  - **偽陽性が増える。** 本セッションでも、フックを試すコマンドや本報告を書く heredoc の文字列に push の形が入っただけで、今のフックに 2 回止められた（検証はスクリプトのファイルへ、本節の執筆は Edit ツールへ逃がした）。検出を広げると、文書の中の push を `grep` するコマンドや、本文に push を書いた heredoc ・コミットメッセージが止まりやすくなる。
  - **文字列の照合では原理的に塞ぎ切れない**（`sh -c "git push …"` ・`G=git; $G push` ・`eval` 等）。本フックは多層防御の 1 枚であり、境界ではない。
  - **根本の対策は別にあり、今は取れない**: GitHub 側の main の保護（第 0 層。private ＋ Free のため見送り。public 化のときに必ず有効化）／ git 自身の pre-push フック（送る ref を見るので書き方に依らないが、`.git/hooks/` は配布できず、入れるには `.git/` への書き込みか `git config` が要り、方針とぶつかる）。
- **開発者の判断（2026-10-15）**: **偽陽性が増えるなら、いったんこのままでよい。** ⇒ フックは変えていない。本節を既知の穴の記録とする。
- **候補（設計卓）**: (a) followup に既知の穴として 1 行（再開の条件＝偽陽性を抑えた検出の形が見つかったとき ／ 第 0 層を有効にするとき）。(b) `remote-ops.md` §6 の表のフック層の行に「`git` と `push` の間に大域オプションが挟まる形は検出しない（本報告 §8）」と注記するか。本束では §6 の表を変えていない。
