# 投入プロンプト: 改善レーン 束 8b——仕組みと運用の小さな直し（検査の退避の候補 ・Stop フック ・レビューのエージェント ・フックの記録 ・`/ipf` ・Plan Mode ・溜まっていた直し）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-15・`D-1351`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | 開発プロセスの監査（2026-11-10）で採った「仕組み」の項目（C8 ・C6 ・T1 ・T2 ・T3 ・C2 ・H3 ・H6）と、溜まっていた小さな直し 5 つを入れる |
| 目的 | 「緑の自己申告」「レビューがコードを変えない」「フックが効いているか」を文章ではなく仕組みで守る。使われていない検査 ・コマンドを、確かめた上で退避の候補にする |
| 前提 | (1) 開発者の決定＝`D-1327`（C8 ・T1 ・T2 ・T3 を採る ・H6 ・C6 は条件で退避）・`D-1328`（C2 ・H3 を採る）。(2) **開発者の条件**＝**検査を退避する前に、本当に呼ばれていないか ・前提が満たされないだけの最終防壁ではないかを確かめる（赤にならない検査も同じ）** ／ **退避は完全自動にせず、移す前に開発者へ連絡する** ／ **消すのは開発者**（`D-196`）。(3) **`.claude/settings.json` ・`.claude/hooks/` ・`.claude/agents/` の変更は Plan で開発者の承認を得る**（`.claude/settings.json` を直接書けないときは、当てる差分を報告に置き、開発者が当てる＝束の先例 `D-1168`） |
| 追跡 | 裁定 `D-1351` ・followup `process-audit-defer-list`（C2 ・H3）・`archive-resolved-bold-rows-self-test` ・`makefile-e2e-only-multi-spec-pipe` ・`code-comments-cite-retired-change-008` ・`comboeditor-golden-dash-lead-impact-flaky` ・`combo-editor-golden-flaky-under-load` ・`combo-editor-golden-realtime-duplicate-flake` |
| 実施時期 | **整理のセッション（`phase5/` への移動）のマージの後**。コンボ詳細の調査 ・束 8a とは並列でよい（`scripts/` で重なったら後にマージする側が数え直す） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- 監査の表＝`docs/audits/20261110-independent-process-audit.md` §3（C2 ・C6 ・C8）・§4（T1 ・T2 ・T3）・§5（H3 ・H6）。
- **入れないもの**＝H5（PR の自動修正の試し＝開発者の操作）・C9（検査の検査の見直し＝T1 の後）・AGENTS.md を軽くする（C3 ・C4 ・C5＝別のセッション）。
- 束 8b の後、設計卓が playbook の指示書のテンプレートに「Plan Mode：不要」の書き方を入れる（H3）。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 8b＝仕組みと運用の小さな直し）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/improvement-lane-bundle-8b` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。push は `git push origin claude/improvement-lane-bundle-8b` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1351' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。
4. 読む＝`docs/audits/20261110-independent-process-audit.md` §3〜§5 ／ `docs/process/rules-machine-checks.md` ／ `docs/process/20261004-process-review-cadence.md` ／ `.claude/commands/implement_plan_full.md`（`/ipf`）・`review_plan.md`。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` を編集しない。** 番号を自分で振らない。
- **新しい道具 ・依存を入れない。** `internal/` ・`cmd/` ・`migrations/` ・`web/src` の prod のコードは **#11 のコメントだけ**を触る。
- **何も消さない。** 退避の候補は一覧にして開発者に見せる（`archive/` ・`old/` への移動も、開発者が一覧を承認してから）。
- **Plan Mode で始める。** 13 件の直し方 ・直すファイル、**#1 の検査ごとの確かめの表**、#3〜#5 の設定 ・フック ・エージェントの差分を示し、開発者の承認を得てから実装に入る。
- 出力は**完了報告 1 本**＝`docs/progress/20261115-improvement-lane-bundle-8b-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行。**レビュー**は独立したレビューを 1 回通し、`docs/progress/20261115-improvement-lane-bundle-8b-review.md` に置く。

## やること

### A. 退避の候補（確かめてから）

**#1 呼ばれない検査（C8）**＝`scripts/check-*` のうち、CI ・Makefile ・フックのどこからも呼ばれない検査（監査の時点で 17 本）を、検査ごとに次の表で確かめる：呼び元（`grep` の全数＝CI ・Makefile ・フック ・コマンド ・ほかの検査 ・規約の文）／ 最後に赤になった記録（`git log` ・完了報告）／ **前提が満たされないだけの最終防壁か**（例＝特定の変更のときだけ意味を持つ）／ 推し（CI に入れる ・コマンドから呼ぶ ・退避の候補 ・今のまま）。**赤にならない検査も同じ表に載せる。** 退避の候補は報告に並べるだけ（動かさない）。

**#2 使われていないコマンド（C6）**＝`.claude/commands/old/` の 2 本 ・`*_wt` の 5 本。使用の記録 ・`docs/human-notes/codex/README.md` と Codex の Skill からの参照を数え、退避の候補の表にする（**Codex の製造 Skill は残す＝開発者の決定 C7**。参照が残るなら、それを壊さない形を案に書く）。

**#3 退避の規則（H6）**＝「条件を満たしたら、退避の候補として開発者へ知らせる」規則を `docs/process/20261004-process-review-cadence.md` に足す。条件の例（Plan で決める）＝ 3 か月赤にならず呼び元も無い検査 ・90 日動かない followup の行。**完全自動にしない。移す前に開発者へ連絡する。消すのは開発者。**

### B. 仕組み（設定 ・フック ・エージェント）

**#4 Stop フックが検査を回して結果をファイルに書く（T1）**＝製造のセッションが止まるとき、決まった検査（`check-artifact-integrity.sh` ほか。Plan で選ぶ）を回し、コマンド ・終了コード ・件数 ・HEAD の SHA を 1 つのファイル（置き場は Plan。リポジトリに残す型か `tmp/` か）に書く。赤なら差し戻す（打ち切りの回数を持つ）。報告はそのファイルを貼る。**`.claude/settings.json` の差分は報告に置き、開発者が当てる。**

**#5 レビュー役をサブエージェント定義にする（T2）**＝`.claude/agents/` に、読み取りだけの道具を持つレビューのエージェントを 1 つ（`review_plan.md` の規則のうち、道具の制限で守れるものを移す）。`/ipf` のレビューの段がそれを呼ぶ形を Plan で示す。

**#6 フックの発火を記録する（T3）**＝止めたフックが 1 行を追記する（時刻 ・フック ・止めた理由 ・コマンドの先頭）。置き場は追跡されない場所（`tmp/` ほか）。次のプロセスの見直しで数えられること。**許す形 ・止める形は 1 つも変えない**（各フックの `--self-test` の前後の一覧を並べる）。

### C. 運用の小さな直し

**#7 `/ipf` の確認（C2）**＝「この指示書でよいか」は、引数に当たる指示書が **0 件か複数件のときだけ**問う。1 件なら選んだ指示書を画面に出して進む。`implement_plan_full.md` ・`ipf.md`（ほか同じ確認を持つコマンド）を直す。

**#8 「Plan Mode：不要」（H3）**＝指示書の冒頭の表の `Plan Mode` が「不要」のサブだけ、`/ipf` ・`/implement_plan` が Plan を外して進む。**撤退条件で止まる規則は残す。** 書き方の正本は設計卓の playbook（本束の後に設計卓が足す）。コマンドの側は「不要」の 1 語を読む形にする。

**#9 `archive-resolved.sh` の自己検査（`archive-resolved-bold-rows-self-test`）**＝太字の裁定 ・版の行（`| **D-xxx** |` ・`| **v2.xxx** |`）の陽性対照と、索引の行の強調の型（`**D-a〜D-b**（N 行）は`）の対照を自己検査に足す。直す前の正規表現で赤になることを示す。

**#10 `make e2e-only` の複数の spec（`makefile-e2e-only-multi-spec-pipe`）**＝`P="a|b"` の `|` は Makefile の中でパイプになり、テストが 1 本も走らない。`Makefile` のコメント ・`docs/process/rules-commands-and-env.md` の使い方の例に「複数は空白で区切る（`P="m54-01 m47-04"`）」を足す。`|` を渡したら止めて案内を出す形にできるなら Plan で示す。

**#11 欠番の `CHANGE-008` を指すコメント（`code-comments-cite-retired-change-008`）**＝`internal/api/combo/dto.go` ・`web/src/features/combo/types.ts` のコメントが、registry で欠番の `CHANGE-008`（M1-03 の誤用）を指す。**コメントだけ**を実在する参照（`M1-03` など）へ直す。`bash scripts/check-code-doc-refs.sh` が緑になること。

**#12 揺れるフロントのテスト（`comboeditor-golden-dash-lead-impact-flaky` ・`combo-editor-golden-flaky-under-load` ・`combo-editor-golden-realtime-duplicate-flake`＝同じ事象の 3 行）**＝`ComboEditor.golden.test.tsx` の `punish-dash-lead-drive-impact` が負荷の下で赤になる（場面の後ろに、リアルタイムの重複検知の `POST /api/combos/check-duplicate`〔350ms 待ってから送る〕が 1 件まぎれる）。6 サブで観測。**golden の期待を変えずに**、場面の記録の前に debounce が済むのを待つ（または fake timers）。直した後、そのファイルを負荷の下（全数を 3 回 ・`--pool` の並列を上げる など）で回して赤が出ないことを示す。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）・各フックの `--self-test`。
- **段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`cd web && pnpm test --run`（E2E は本束が画面に触らないので要らない。理由を報告に書く）。
- **破壊確認**＝#4（赤の検査で差し戻す）・#6（止めたときに 1 行が増える）・#9（直す前の正規表現で赤）・#12（待ちを外すと負荷の下で赤）。**必ず戻し、`git status --short` を貼る。**

## 完了条件

- #1〜#12 が報告にあり、Plan の承認（とくに #1 の表 ・#4〜#6 の差分）が引用されている。#1 ・#2 の退避の候補は表で、**動かしていない**。
- 段 (ii) ・`--self-test` ・`check-*.sh` が緑。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`migrations/` ・`go.mod` ・`web/package.json` は 0 行。`internal/` ・`web/src` の prod は #11 のコメントだけ）。
- `.claude/commands/` ・`.claude/hooks/` を変えたら、`/sync_codex_config to-codex` を回すか、要否を報告に書く（`AGENTS.md` §13）。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- 検査 ・コマンド ・followup の行を消す ・動かすこと（候補を出すまで）。フックの許す形を広げること。新しい道具を入れること。
- 報告に書く「申し送り」は followup の原稿の形で（設計卓が畳む）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
