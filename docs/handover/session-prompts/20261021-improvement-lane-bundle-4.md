# 投入プロンプト: 改善レーン——検査と規約の文言の束（整理の回の後）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-10-21・`D-1189`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | 6 代目の設計卓の整理の回（`D-1185` ・`D-1186`）で「次の改善レーンの束」へ送った行のうち、検査 ・規約の文言 ・小さなテストと道具の直しを片付ける |
| 目的 | **検査が自分の前提と逆のことを言う ・環境で緑の意味が変わる ・規約の文言が実態とずれている。** 読み手が古い記述を信じて誤り、検査の「緑」の意味が薄れる。 |
| 前提 | (1) 開発者の決定＝次の改善レーンの束は `M43-15` の発行の後に並列で起こす（`D-1187` の後の回答）。「閉じた」を検査に読ませる件は本束に入れる（`D-1186`）。(2) `dependency-two-year-rule-transitive`＝**推移依存には当てない**（開発者）。(3) **`CLAUDE.md` を消さない**（`@AGENTS.md` のインポートを維持）。(4) **`.claude/settings.json` ・`.claude/hooks/` は本束で触らない。** |
| 追跡 | followup `followup-check-close-word` ・`check-import-order-message-contradicts-comment` ・`count1-check-d-covers-cli-commands` ・`md-emphasis-check-differs-by-environment` ・`stale-integration-deny-statements` ・`bundle3-stale-docs-claude-md-and-development-md` ・`enum-sync-rule-pointer-in-claude-rules` ・`research-plan-go-version-stale` ・`dependency-two-year-rule-transitive` ・`password-lan-line-en-and-usermanual`（`README.en.md` だけ）・`release-day-new-advisory-procedure` ・`e2e-delete-tags-called-with-ids` ・`roster-test-db-row-count-stale` ・`seed-roster-loader-duplicated` ・`surface-buckets-context-default-is-provisional` ・`ensure-web-deps-stale-node-modules` ・`move-detail-last-changed-game-version-always-nil` |
| 実施時期 | すぐ（`M43-15` と並列可。**本束は確定反撃の画面 ・`internal/service/punishfinder` に触らない**） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- `ci-paths-filter-recheck-after-required-checks`（paths フィルタ ・betterleaks を必須にするか）は開発者の判断の行＝本束に入れない。#6 は「今の事実へ直す」だけで、方針は変えない。
- `codex-session-start-warning-unmeasured` ・`codex-posttooluse-relative-path` は Codex の実機での計測が要る＝本束に入れない。
- `ci-crossbuild-e2e-not-on-pr` は Actions の分の判断（`D-1172`）が先＝本束に入れない。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います。

## 最初にすること

1. **`git branch --show-current` を単独で打つ。** `main` か空（detached HEAD）なら、作業を始める前に開発者へ「claude/ ブランチがありません。`claude/improvement-lane-bundle-4` を作ってよいですか」と聞く。許されたら `git branch claude/improvement-lane-bundle-4` を 1 回だけ打ち（切り替えない）、**コミットのたびに別の呼び出しとして `git branch -f claude/improvement-lane-bundle-4 HEAD`** を打ってから、push は `git push origin claude/improvement-lane-bundle-4` の単一形で行う。
2. **設計卓のブランチ `claude/phase5-design-desk-6-t3p86l` が main に入っていることを確かめる**＝`docs/handover/followup-backlog.md` に `## GV.` の節があること（`grep -n '^## GV' docs/handover/followup-backlog.md`）。**無ければ作業を始めずに開発者へ「設計卓のブランチのマージが届いていません」と伝える。**
3. `bash scripts/check-artifact-integrity.sh` を回す。

## 立ち位置

- **武装しないこと**（`scripts/design-desk-arm.sh` を実行しない）。
- **`docs/process/parallel-board.md` と `docs/handover/followup-backlog.md` を編集しないこと**（書き手は設計卓だけ）。番号を自分で振らないこと。
- **`CLAUDE.md` ・`web/CLAUDE.md` を消さない。** `web/CLAUDE.md` の中身を直すのはよい（#6）。
- **`.claude/settings.json` と `.claude/hooks/` は編集しない。**
- **ファイルを消さない**（移す ・改名は可。消すのは開発者）。
- **`docs/design/` を編集しない**（設計書の直しが要ると分かったら、報告の §4 に原稿を書く）。
- **確定反撃の画面（`web/src/features/punish/`）と `internal/service/punishfinder` に触らない**（`M43-15` が並列で触る）。
- 出力は**完了報告 1 本**＝`docs/progress/20261021-improvement-lane-bundle-4-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。報告の §4 に「設計卓への申し送り（followup の各行の処遇の原稿）」を置く。

## やること

| # | followup | やること |
|---|---|---|
| 1 | `followup-check-close-word` | `scripts/check-followup-backlog.sh` の完了の語（`DONE_WORDS`）に「閉じた」を足す。**自己検査（陽性対照）に「【日付 閉じた＝…】」の 1 行を足す。** 足す前と後の「開いている ／ 解決済み ／ 判定不能」の数を報告に貼る。`AGENTS.md` ・playbook ・`docs/handover/session-prompts/README.md` で「閉じるときの語」を書いている箇所があれば、検査と揃っているかを見る |
| 2 | `check-import-order-message-contradicts-comment`（`import-order-baseline-message-contradicts-header` を統合済み） | `scripts/check-import-order.sh` の実行時のメッセージを、冒頭のコメント（レーンごとに測って下げてはならない）と同じ向きへ直す。メッセージだけで、判定は変えない |
| 3 | `count1-check-d-covers-cli-commands` | `scripts/check-go-test-count1.sh` の [D] の対象に製造 CLI 3 本（`.claude/commands/implement_plan.md` ・`implement_plan_full.md` ・`incorporate_plan.md`）を足す。**3 本のフェンスの中には意図して置いた悪い例がある**＝行末の印（例＝`# 悪い例`）を検査が読んで除く形にし、印を 3 本の該当行へ足す。自己検査に「印のある行は除く ・印の無い行は拾う」を 1 組足す。**Codex の Skill へ同期が要るなら `/sync_codex_config` の手順で** |
| 4 | `md-emphasis-check-differs-by-environment`（関連＝`check-md-emphasis-baseline-stale` ・`md-emphasis-baseline-renderer-version-dependent`） | `scripts/check-md-emphasis.sh` が描画に使う部品（`markdown-it-py` 等）の版を、検査の出力に 1 行で出す。ベースラインを測った版と違えば、**緑 ／ 赤の判定の前に「版が違うので比べられない」と出して止める**（exit は 2 などの別の値）。ベースラインのファイルに測った版を記録する。**ローカルの devContainer とクラウドで版を確かめた結果を、確かめた環境と一緒に報告に書く**（playbook §4.82） |
| 5 | `stale-integration-deny-statements` | 「取り込み系も `mcp__*` もすべて `deny`」の旧い記述を今の事実へ直す＝`AGENTS.md` §9（`D-828` の説明。**歴史の説明として残し、今は取り込み系が allow であることを括弧で添える形**）・`.claude/commands/implement_plan_full.md` ・`.claude/commands/incorporate_plan.md`・playbook §4.69（`docs/handover/playbook-*.md` のどれかにある。索引 `design-instruction-playbook.md` の版を 3.4.1 へ上げ、更新履歴を 1 行足す）。`phase4-to-phase5-handover.md` は歴史の記録のため直さない |
| 6 | `bundle3-stale-docs-claude-md-and-development-md` | (1) `web/CLAUDE.md` §3 の「`playwright.config.ts` はまだどの経路でも型検査されない」を「`pnpm typecheck:e2e` が見る」へ（**今の `web/package.json` の scripts で確かめてから**）。(2) `DEVELOPMENT.md` の「全 job を毎 PR 回す（`paths` フィルタを入れない判断）」を、今の `changes` job（docs だけの PR では重い job を飛ばす）の事実へ直す。**方針（paths フィルタを入れるか ・betterleaks を必須にするか）は変えない＝開発者の判断の行が別に在る。** あわせて「コンフリクトがある間は `pull_request` のワークフローが起動しない」を 1 行 |
| 7 | `enum-sync-rule-pointer-in-claude-rules` | `.claude/rules/enum-sync.md` の「関連」に、`docs/process/rules-machine-checks.md` の `internal/model` の外の値の同期の注記へのポインタを 1 行足す |
| 8 | `research-plan-go-version-stale` | `.claude/commands/research_plan.md` の Go の版を `AGENTS.md` §2 と同じ書き方へ（版の数字を写すなら、`AGENTS.md` §2 を指す形にして写しを増やさない）。Codex の Skill への同期を `/sync_codex_config` の手順で |
| 9 | `dependency-two-year-rule-transitive` | `docs/process/rules-dependency-policy.md` の「最終更新が 2 年以上前は原則不使用」に、**推移依存には当てない**（直接依存が保守されていて、その直接依存が要求する版なら可）を明記する（開発者の決定）。実例として `@dnd-kit/utilities` を 1 行 |
| 10 | `password-lan-line-en-and-usermanual`（`README.en.md` の分だけ） | `README.en.md` に、`README.md` と同じ「LAN で開く前にパスワードを決める」旨の 1 行を英語で足す。**操作説明書は触らない**（`usermanual-final-edition` の手番） |
| 11 | `release-day-new-advisory-procedure` | `docs/process/public-release-runbook.md` に「リリースの当日に新しい high の勧告が出たとき」の手順を 1 段足す（除外の行を足すには新しいコミットとタグが要る ・rc から打ち直す 等。今の runbook の流れの言葉で）。runbook の版を上げる |
| 12 | `e2e-delete-tags-called-with-ids` | `web/e2e/m27-02a-reachability.spec.ts` の `deleteTags` の呼び方が今も id の配列を渡しているかを確かめる。**`pnpm typecheck:e2e`（`M45-02` で入った）が今これを見ているかも確かめる。** 残っていれば直し、`typecheck:e2e` が赤 → 緑になる出力を貼る。もう直っていれば、直した commit を報告に書く |
| 13 | `roster-test-db-row-count-stale` ・`seed-roster-loader-duplicated` ・`surface-buckets-context-default-is-provisional` | `web/src/features/combo/` の 3 件（前提の `M30-05` ・`M31-06` はどちらも入っている）。(a) `moveSurfacing.roster.test.ts` 冒頭の行数を時点つきの実測へ ／ (b) 同ファイルのモジュール内ローダを `seedRoster.fixture.ts` へ寄せて 1 本に（置き場を決めた理由を書く）／ (c) `surfaceBuckets` の第 4 引数 `context` を必須にし、呼び元すべてに面を宣言させる（型検査で止まる形）。**テストの件数が変わるなら、基準値と差を報告に書く** |
| 14 | `ensure-web-deps-stale-node-modules` | `Makefile` の `ensure-web-deps` を、`web/node_modules/.pnpm/lock.yaml` と `web/pnpm-lock.yaml` が違うときにも `pnpm install --frozen-lockfile` を回す形にする（**pnpm 9.13 での `lock.yaml` の置き場を確かめてから**。`docs/process/rules-commands-and-env.md` の pnpm の注意を読む） |
| 15 | `move-detail-last-changed-game-version-always-nil` | `model.Move.LastChangedGameVersion` を `GetByID` が返さない件。**先に「今これを読む consumer が居るか」を確かめる。** 居れば `getByIDSQL` と `scanMoveDetail` に足し、Go のテストを 1 本足す。居なければ「いま使われていない」と型の godoc に 1 行書いて据え置き、報告に理由を書く |
| 16 | 仕上げ | `docs/process/rules-work-map.md` ほか規則の文書の版を、本束で変えたものだけ上げる ／ `docs/handover/docs-map.md` と `docs/handover/code-facts.md` を再生成する（`/regen_docs_map` ・`/regen_code_facts`） |

## テスト

- 触った面ごとに `docs/process/rules-work-map.md` の段に従う。**Go を触ったら（#15）`go test -count=1 ./...`、`web/src/` を触ったら（#13）`cd web && pnpm test` と `pnpm typecheck`・`pnpm typecheck:e2e`、`web/e2e/` を触ったら（#12）該当の spec を `make e2e-only P=<パターン>`。** 出力はコマンド自身のものを逐語で貼る。
- 検査を直したもの（#1 ・#2 ・#3 ・#4）は、**直す前に赤 ／ 誤った出力になる入力を作り、直した後に正しく出ることを示す。** 自己検査があるものは `--self-test` を回す。

## 完了条件

- 1〜16 の結果がある（やらなかったものは理由）。
- 検査が緑＝`check-artifact-integrity.sh` を最初に、`check-*.sh` の全数（自己検査を含む）。
- `git diff --stat` を報告に貼る（`.claude/settings.json` ・`.claude/hooks/` ・`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`CLAUDE.md` ・`web/src/features/punish/` ・`internal/service/punishfinder/` は 0 行のはず）。
- 報告の §4 に、追跡の各行の処遇の原稿（解消 ／ 部分解消と残り）がある。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- ボード ・followup ・`docs/design/` の編集 ／ `CLAUDE.md` の削除 ・移動 ／ settings ・フックの編集 ／ ファイルの削除 ／ 上の表に無い検査の新設 ／ 教訓のバッチ ／ 番号の自採番 ／ 確定反撃の画面と走査への変更。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
