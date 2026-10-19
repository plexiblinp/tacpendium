# 投入プロンプト: 改善レーン——プロセスの見直し 1 回目の後始末の束

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-10-16・`D-1153`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | 見直し 1 回目（`docs/progress/20261012-process-review-1-completion-report.md`）で開発者が「直す」と決めたものを片付ける |
| 目的 | **規約 ・検査 ・設定に、失効した記述 ・効いていない例外 ・方針と矛盾する許可が残っている。** 読み手が古い記述を信じて誤る ・検査の「緑」の意味が薄れる。**黄信号 (b) ・(c)**（検査が増えすぎ ・改善がプロセスばかり）が点いたため、**本束は検査を新しく足さず、既存の検査の結線と掃除に寄せる**（検査の新設は 1 本だけ） |
| 前提 | (1) 開発者の決定＝見直しの報告 §6 は「だいたい推し」（`D-1152`）。(2) **`CLAUDE.md` の一本化は保留**（消さない ・中身を移さない ・判定日を書かない）。(3) **`.claude/settings.json` ・`.claude/hooks/` は差分の原稿を報告に書くだけで、当てるのは開発者。** どれかが崩れていたら、作業を始めずに報告する |
| 追跡 | followup `process-review-1-followups` ・`session-start-branch-warning` ・`pr-required-check-debug-tag` ・`remote-ops-611-branch-f-before-every-push` ・`model-combo-enum-sync-comment-stale` ・`remote-ops-heading-levels` ・`release-extraneous-check-not-wired` ・`emphasis-baseline-lower-to-49` ・`version-allow-table-dead` |
| 実施時期 | すぐ（リリースのサブ ・`M52` の波と並列可。アプリのコードは注記 1 か所だけ） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- 見直しの報告 §6 の #8（settings の迂回の穴）は、開発者が詳しい説明を求めた段階＝本束に入れない。決まったら別の束で。
- 教訓のバッチ反映 ・retrospective-digest の再蒸留は設計卓の手番（本束に入れない）。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います。

## 最初にすること

1. **`git branch --show-current` を単独で打つ。** `main` か空（detached HEAD）なら、作業を始める前に開発者へ「claude/ ブランチがありません。`claude/improvement-lane-review-1-bundle` を作ってよいですか」と聞く。許されたら `git branch claude/improvement-lane-review-1-bundle` で名前を付ける。**push の前には毎回 `git branch -f claude/improvement-lane-review-1-bundle HEAD` を別の呼び出しで打つ**（名前は付けた時点のコミットに留まり、後のコミットについてこない）。push は `git push origin claude/improvement-lane-review-1-bundle` の単一形だけ（他のコマンドとつながない）。
2. `bash scripts/check-artifact-integrity.sh` を回す。
3. `docs/progress/20261012-process-review-1-completion-report.md`（プロセスの見直し 1 回目の完了報告）を全文読む。下の表の番号はその報告の番号である。

## 立ち位置

- **武装しないこと**（`scripts/design-desk-arm.sh` を実行しない）。
- **`docs/process/parallel-board.md` と `docs/handover/followup-backlog.md` を編集しないこと**（書き手は設計卓だけ）。番号を自分で振らないこと。
- **`CLAUDE.md` ・`web/CLAUDE.md` を消さない ・中身を `AGENTS.md` へ移さない**（一本化は保留。開発者が週次で調べている）。
- **`.claude/settings.json` と `.claude/hooks/` は編集しない。** 変える内容は**差分の原稿**（そのまま当てられる形）を報告の節に書く。当てるのは開発者。
- **ファイルを消さない**（移す ・改名は可。消すのは開発者）。
- 出力は**完了報告 1 本**＝`docs/progress/20261016-improvement-lane-review-1-bundle-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。

## やること（報告の番号ごと）

| # | 報告の番号 | やること |
|---|---|---|
| 1 | §1.1 の 1-1 ・1-2 | `web/CLAUDE.md:109`（`playwright.config.ts` は型検査されない＝実態と逆）を直す。`AGENTS.md` §1 の「フェーズ3」を直す＝**フェーズ名を書かず、構成の正本 `docs/instructions/phase5-overview.md` と現在地の正本 `docs/progress/progress-summary.md` へのポインタにする** |
| 2 | §1.1 の 1-3 〜 1-5 ・1-7 〜 1-12 | `AGENTS.md` ・`web/CLAUDE.md` の古い記述を直す。**数は書かない**（例＝「754 箇所」→「数百箇所」）。1-6（`CLAUDE.md` の段 3）は、判定日を書かずに「保留（ISSUE が残る。解決が確かめられ次第、一本化する）」とだけ書く。**`AGENTS.md` の節番号 §1〜§12 は変えない**（冒頭の凍結の規則） |
| 3 | §1.2 の 2-1 〜 2-7 | **settings の原稿**＝allow から npm ・yarn ・npx の 8 件 ・pnpm の重複 16 件 ・環境に無い道具 3 件を外す差分と、`_comment` ・`_hooks_comment` の直し。`docs/process/deny-rules-inventory.md` の件数（2-7）は直してよい（settings を当てた後の数で書く＝原稿の数） |
| 4 | §1.3 の 3-1 ・3-2 ・3-3 | **フックのコメントの原稿**（3-1 ・3-2）。`docs/human-notes/custom-commands.md`（3-3）は直す。**★`check-artifact-integrity.sh:76` が同書の 68 行目を固定で参照する＝行がずれないよう確かめる** |
| 5 | §1.4 の 4-1 ・4-2 ・4-3 | `next_milestone_kit` を `.claude/commands/old/` へ移す（カタログ ・`rules-work-map.md:59` ・custom-commands.md を直す ・`/sync_command_catalog` の観点で食い違い 0）。`research_plan.md:201` の出力先を `docs/progress/` へ。custom-commands.md の 3 か所 |
| 6 | §1.5 の 5-1 ・5-2 ・5-3 | `check-md-emphasis.sh` のベースラインを今の値へ下げる ／ `check-instruction-format.sh` の死んだ `VERSION_ALLOW` 9 件を外し、自己検査は合成の 1 件で保つ ／ `check-doc-refs.sh` の不要な ALLOW 1 件を外す。**各検査の自己検査が緑であること** |
| 7 | §1.5 の 5-4 ・5-5 | **既存の検査の結線**＝`check-release-extraneous.sh` を `release.yml` へ ／ `check-go-test-count1.sh` を PR checks（`pr-checks.yml`）へ。docs だけの PR の判定（`changes` job）を壊さない |
| 8 | §1.6 の 6-1 ・6-2 ・6-3 | playbook の失効を直す（6-4 は次の退役の手番＝触らない）。playbook は索引の版を上げる |
| 9 | §1.7 の 7-1 ・7-2 | retrospective-digest の機械化済みの移し ・§番号の直し（**教訓の新しいバッチは入れない**＝設計卓の手番） |
| 10 | §1.8 の 8-1 ・8-2 ・§1.5 の 5-6 | `docs/progress/M48-08-alias-collisions-report.md` を型に合う名前へ改名（リンクを直す）／ `docs/process/20260929-release-notes-draft.md` を `docs/process/archive/` へ ／ June の整理レポート 2 本を `docs/progress/phase{N}/` へ（`check-doc-inventory.sh` の例外表も直す）。8-3 ・8-4 は残す |
| 11 | §2.2 の型 E | **検査の新設はこの 1 本だけ**＝採番の写し（`docs/handover/change-number-registry.md` の「次に採番する」・同書 §4 の履歴の最新 ・`parallel-board.md` の【採番の現在地】と §2.1 ・§2.4 の registry の版）が一致するかを見る `check-*.sh`（自己検査つき ・`rules-machine-checks.md` に行）。型 C は本束でやらない |
| 12 | 追加 | **`session-start.sh` の警告の原稿**＝`main` ・`master` ・detached HEAD で起動したら stdout に 1 行（`docs/progress/20261013-improvement-lane-branch-guard-completion-report.md` §4 の案のとおり。読むだけの `git branch --show-current` 1 回 ・`wt-*` では出さない ・exit 0 ・正常時は何も出さない ・冒頭の「出力はすべて stderr」に例外を 1 つ書き足す） |
| 13 | 追加 | `DEVELOPMENT.md:184` の必須 check の一覧に `go test (debug tag)` を足す（GitHub の設定は開発者が当てる＝報告に手順を書く） |
| 14 | 追加 | `docs/process/remote-ops.md` §6.1.1 の補い方を「push の前に毎回 `git branch -f <名前> HEAD`」の順に直す。製造 CLI 5 本（`.claude/commands/` の `implement_plan` ・`implement_plan_full` ・`incorporate_plan` ・`research_plan` ・`review_plan`）の入口の節も同じ語に揃える。`## 6.2` 〜 `## 6.4` の見出しの階層を `###` に揃え、§6 の表のフック層の行に「`git` と `push` の間に大域オプションが挟まる形は検出しない（既知の穴）」の注記を足す |
| 15 | 追加 | `internal/model/combo.go:48` の失効した注記（「`check-enum-sync.sh` は本ブロックを拾わない」）を今の事実に直す（**コメントだけ**） |
| 16 | 追加 | `docs/process/rules-work-map.md` の版を上げる（束 2 ・`M45-02` ・束 3 ・本束で規則の文書が変わった）／ `docs/handover/docs-map.md` と `docs/handover/code-facts.md` を再生成する（`/regen_docs_map` ・`/regen_code_facts`）／ `docs/process/20261004-process-review-cadence.md` §3.4 の表に今回の 3 行（`M45-02` `6239506` ・`M45-04` `4fdc2a6` ・`M45-05` `ea67bb2`）を足す |

## 完了条件

- 1〜16 の結果がある（やらなかったものは理由）。
- **settings ・フックの原稿**が、そのまま当てられる形（差分）で報告の 1 節にまとまっている。
- 検査が緑＝`check-artifact-integrity.sh` を最初に、`check-*.sh` の全数（自己検査を含む）。
- `git diff --stat` を報告に貼る（`.claude/settings.json` ・`.claude/hooks/` ・`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`CLAUDE.md` は 0 行のはず）。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- ボード ・followup ・`docs/design/` の編集 ／ `CLAUDE.md` の削除 ・移動 ／ settings ・フックの直接の編集 ／ ファイルの削除 ／ 検査の新設（#11 以外）／ 教訓のバッチ ／ 番号の自採番。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
