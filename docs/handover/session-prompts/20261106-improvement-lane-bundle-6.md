# 投入プロンプト: 改善レーン 束 6——ブランチの作り方（`git switch -c` の単一形）と検査の小物

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-06・`D-1273`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | 製造のセッションが claude/ ブランチの無い `main` ／ detached HEAD で始まる問題の補い方を、`git switch -c claude/<名前>` の単一形に替える ＋ 検査の小物 3 つ |
| 目的 | **毎回の「claude/ ブランチを作ってよいか」の問いを無くし、今の補い方の危ない形（ローカルの `main` にコミットが積まれる ・push の前の `git branch -f` の打ち忘れ ・取り込みのガードが止まったまま）を無くす。** あわせて、検査の走査の穴 2 つとベースライン 1 つを直す |
| 前提 | (1) 開発者は設計卓の推し（`D-1272`）で進めてよいとした（2026-11-06）。(2) **`.claude/settings.json` ・`.claude/hooks/` の変更は開発者の承認を Plan で得る**（権限の変更）。(3) 新しい依存 ・道具は入れない |
| 追跡 | 裁定 `D-1272` ・followup `session-started-on-main-without-claude-branch`（既存）・`ui-literal-check-hangul` ・`browser-storage-check-misses-web-public` ・`enum-sync-baseline-scatter-can-drop` |
| 実施時期 | すぐ（`M50-03` と並列可。**本束は `web/src` ・`internal/` ・`cmd/` に触らない**） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- **`git checkout` は deny のまま**（`checkout -- <path>` が作業を捨てる）。**`git symbolic-ref` は採らない**（HEAD を任意の参照へ向けられ、単一形で縛りにくい）。理由は `D-1272`。
- **本束の最初の手順は、まだ今の補い方**（`git branch` で名を付ける）である。本束がマージされた後のセッションから新しい形になる。
- `enum-sync` のベースラインは `M50` の後のサブでさらに下がりうる。本束は今の実測へ下げるだけ。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 6）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git branch --show-current` を単独で打つ。** `main` か空なら、開発者へ「claude/ ブランチがありません。`claude/improvement-lane-bundle-6` を作ってよいですか」と聞く。許されたら `git branch claude/improvement-lane-bundle-6` を 1 回だけ打つ（切り替えはしない。push の前に毎回、別の呼び出しで `git branch -f claude/improvement-lane-bundle-6 HEAD`）。push は `git push origin <ブランチ名>` の単一形だけ（`docs/process/remote-ops.md` §6.1.1。**本束が直すのはこの手順そのもの**だが、本束の中では今の手順を使う）。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1272' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` を編集しない。** 番号を自分で振らない。
- **新しい道具 ・新しい依存を入れない。**
- **Plan Mode で始める。** #1 のフックの許す形 ・止める形の表と、直すファイルの一覧を示し、開発者の承認を得てから実装に入る。**`.claude/settings.json` の変更は開発者の承認のうえで行う。**
- 出力は**完了報告 1 本**＝`docs/progress/20261106-improvement-lane-bundle-6-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。**レビュー**は独立したレビューを 1 回通し、`docs/progress/20261106-improvement-lane-bundle-6-review.md` に残す（「高」の不採用は開発者に確かめる）。

## やること

### #1 claude/ ブランチを `git switch -c` の単一形で作れるようにする（`D-1272`）

**事実**＝クラウドのセッションが claude/ ブランチの無い `main` ／ detached HEAD で始まることが続いている（原因はプラットフォームの側）。製造 CLI の入口の検査が拾い、`main` への直コミットは 0。ただし今の補い方（`remote-ops.md` §6.1.1）は `git branch` で名を付けるだけで HEAD が切り替わらない＝(a) `main` で始まるとローカルの `main` にコミットが積まれる ／ (b) push の前に毎回 `git branch -f` が要る ／ (c) HEAD が `main` ・detached の間は `git-integrate-guard.sh` が取り込み系を止めたまま。

**直し方**

1. **`.claude/settings.json` の `deny` から `Bash(git switch:*)` を外す。** `Bash(git checkout:*)` は deny のまま。`allow` に `Bash(git switch -c claude/:*)` 相当の行が要るかは実測で決める（要らなければ足さない）。
2. **新しいフック**（名前の推し `.claude/hooks/git-switch-guard.sh`。`git-integrate-guard.sh` に足す形でもよい＝Plan で示す）を `PreToolUse(Bash)` に置き、**`git switch` を含むコマンドは次の単一形だけを通し、ほかはすべて exit 2 で止める**：
   - 形＝`git switch -c claude/<名前>`（`<名前>` は英小文字 ・数字 ・`-` ・`.` ・`/` だけ。ほかのコマンドとつながない＝`;` ・`&&` ・`|` ・`$(` ・バッククォート ・リダイレクトなし）。
   - 条件＝今が `main` ・`master` ・detached HEAD のどれか ／ 未解決のマージ（`MERGE_HEAD`）・rebase の途中が無い ／ その名前のブランチがローカルにまだ無い。
   - 止める形の例＝`-C` ・`--force` ・`--discard-changes` ・`--orphan` ・`--detach` ・`-m` ・起点の指定（`git switch -c claude/x origin/main`）・claude/ 以外の名前 ・既存のブランチへの切り替え（`git switch claude/x`）・`git -C <dir> switch` などの大域オプションつき（`remote-ops.md` §6 の既知の穴と同じ扱い）。
   - **`pre-push-guard.sh` ・`git-integrate-guard.sh` と同じ「単一形だけ通す」型**で書き、`--self-test` を持たせる（通す形 ・止める形をケースで並べる。陽性対照を含む）。
3. **`.codex`** の写し＝`sync_codex_config` の手順で、Codex 側の規則に同じ扱いが要るかを確かめる（Codex は push を全面 forbidden ＝ブランチの用意は開発者に委ねる形のままでよいかを報告に書く）。
4. **製造 CLI の入口**（`.claude/commands/` の `implement_plan` ・`implement_plan_full` ・`incorporate_plan` ・`research_plan` ・`review_plan`。`_wt` の版も確かめる）＝`git branch --show-current` が `main` か空なら、**開発者に問わずに `git switch -c claude/<サブの ID の小文字>` を単独で打ち、打ったことを報告に書く**（例＝`M50-03` → `claude/m50-03`）。**その名前のブランチが既に在るときだけ開発者に問う。** Codex の製造 Skill の写しも同じ形に。
5. **文書**＝`docs/process/remote-ops.md` §6.1.1（補い方を `git switch -c` の 1 手へ。旧の 3 手は歴史として短く残す）・`AGENTS.md` §7 ・§10 の Git 操作の行（許可に「`git switch -c claude/<名前>` の単一形だけ（フックが強制）」を足し、禁止の列から `switch` の全面禁止を外す。`checkout` は禁止のまま）・`.claude/hooks/session-start.sh` が `main` ・detached で起動したときに出す 1 行の案内の文面。
6. **設計卓の武装中は変わらない**＝`design-desk-guard.sh` の許可リストに `switch` は無い＝武装中は止まったまま（変えない）。

**確かめ**＝フックの `--self-test` が緑 ／ 実機で、detached HEAD の一時的な複製（scratchpad に `git worktree` を作らず、テスト用の小さなリポジトリを作る形でよい）で `git switch -c claude/x` が通り、止める形が止まる出力 ／ 本束のセッション自身の HEAD は変えない。

### #2 `check-ui-japanese-literals.sh` がハングルの直書きを数えない（`ui-literal-check-hangul`）

- 事実＝検査は日本語の文字の範囲だけを見る。ハングルの直書きは数えない（中国語は漢字が範囲に入るので数える。簡体 ・繁体だけの字形の字は除く）。
- 直し方＝走査の文字の範囲にハングル（U+AC00–D7AF ・U+1100–11FF ・U+3130–318F）を足す。**床（印の無い行 0 ・印の床）が今のまま変わらないこと**を前後の出力で示す。陽性対照（ハングルを 1 行書いた一時ファイルで赤）を足す。検査の名前は変えない（参照が多い）。

### #3 ブラウザストレージの検査が `web/public` を走査しない（`browser-storage-check-misses-web-public`）

- 事実＝`scripts/check-browser-storage-keys.sh` は `SRC_DIR="web/src"` の `*.ts(x)` だけを走査する。`web/public/theme-init.js` の localStorage の直の読み取りと `ui-theme-v1` は検査の外（今の守りは `web/src/lib/theme-init.test.ts`）。
- 直し方＝走査に `web/public/*.js` を足し、`DIRECT_ALLOW` に `theme-init.js` を理由つきで足す（描画の前に同期で読むため専用ヘルパを通せない）。台帳のキーとの突き合わせに `ui-theme-v1` が入ること ・陽性対照（台帳に無いキーを `web/public` の一時ファイルに書いて赤）。**`web/public` の中身は変えない。**

### #4 `check-enum-sync.sh` のベースラインを今の実測へ（`enum-sync-baseline-scatter-can-drop`）

- 事実＝検査（情報提供型）が「ベースラインから 6 件減少。`BASELINE_SCATTER` を 23 へ更新してよい」と出した（`M50-02` の後）。今の値は `scripts/check-enum-sync.sh` の `BASELINE_SCATTER=29`。
- 直し方＝今の HEAD の実測の値へ下げる（実測をそのまま貼る。23 と決め打ちしない）。

## テスト

- **段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`make test-web`（または `cd web && pnpm test --run`）・`make e2e`。**段 (ii) の前に `cd web && pnpm install --frozen-lockfile`**。テストの成否はコマンド自身の出力で判定し、出力を逐語で貼る（コマンドはコードブロックへ）。
- フックの `--self-test`（新しいフック ・`pre-push-guard.sh` ・`git-integrate-guard.sh` ・`design-desk-guard.sh`）・`check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）。
- **破壊確認**＝(1) フックの単一形の判定を 1 か所緩める（例＝`-C` を通す）と `--self-test` が赤 ／ (2) #2 の範囲からハングルを外すと陽性対照が赤 ／ (3) #3 の走査から `web/public` を外すと陽性対照が赤。**必ず戻し、`git status --short` を貼る。** 赤が `build failed` ・構文の誤りでないことを確かめる。

## 完了条件

- #1〜#4 が報告にあり、Plan の承認（フックの許す形 ・止める形 ・`settings.json` の変更）が引用されている。
- 段 (ii) ・`--self-test` ・`check-*.sh` が緑。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`web/src` ・`web/public` ・`internal/` ・`cmd/` ・`go.mod` は 0 行のはず）。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- `git checkout` ・`git symbolic-ref` ・ほかの Git の操作を許すこと。`pre-push-guard.sh` ・`git-integrate-guard.sh` ・`design-desk-guard.sh` の許す形を広げること。
- 新しい道具 ・依存の導入。
- 報告に書く「申し送り」は followup の原稿の形で（設計卓が畳む）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
