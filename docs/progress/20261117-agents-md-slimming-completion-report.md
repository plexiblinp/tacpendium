# AGENTS.md を軽くする 完了報告（監査 C3 ・C4 ・C5 ／ Git の重複 ・経緯の段落 ・強調の密度）

| 項目 | 内容 |
|------|------|
| 作業 ID | `20261117-agents-md-slimming`（改善レーン） |
| 依頼 | `docs/handover/session-prompts/20261117-agents-md-slimming.md` 1.0.0（`D-1371`） |
| 監査 | `docs/audits/20261110-independent-process-audit.md` の C3 ・C4 ・C5（いずれも「高」） |
| ブランチ | `claude/gifted-hawking-kw59v4`（起点 `5d11a26`＝PR #499 のマージ。セッションは claude/ ブランチで始まったので `switch -c` は打っていない） |
| 前提の確認 | `grep -n 'D-1371' docs/process/parallel-board.md` が 3 行（L581 ほか）。`check-artifact-integrity.sh` は違反なし |
| レビュー | `docs/progress/20261117-agents-md-slimming-review.md`（高 3 ・中 3 ・低 5。§9 で取り込み） |
| 結果 | `AGENTS.md` 23,445 → 19,896 字（-15%）・★ 47 → 6 ・太字 156 → 70。分冊 5 本 ・コマンド 38 本の★ 750 → 10（残りはすべてフェンスの中）・描画後の 1 文まるごとの太字 1,007 → 15。規則の文 125 件はすべて対応あり。節番号 ・見出しは不変 |

## 0. Plan の承認（引用）

Plan Mode で (a)〜(e) を示し、開発者が ExitPlanMode で承認した（2026-11-17）。Plan の前に AskUserQuestion で次を選んでもらった。

- **★の件数**: 開発者の回答＝「**推しの 5 件＋§8 設計書本体**」（逐語）。⇒ ★を残すのは 6 件＝§8 設計書間の矛盾で停止 ／ §7 取り込み規律 ／ §9 停止規律 ／ §10 セキュリティ ・破壊的マイグレーション ／ §6 依存は提案から ／ §8 設計書本体を直接編集しない。
  - 最初の問いへの回答は「おすすめはどれか、残したり消したりすることのメリットデメリットと共に教えて」（逐語）。利点 ・欠点の表を示して問い直した。
- **分冊 ・コマンドの範囲**: 「**★全部＋文まるごとの太字 (Recommended)**」（逐語）。退避済みの `old/` は対象外。
  - 最初の回答は「これはどういう作業だったか教えて、それから判断します」（逐語）。作業の中身を説明して問い直した。
- **移し先の無い経緯**: 「**消して git 履歴に任せる (Recommended)**」（逐語）。

Plan の本文（承認された版）の要点＝§7 を Git の正本にして §10 を禁止の一覧へ ／ 経緯は既存の分冊へ（新しいファイルは作らない）／ 落とさない検査 ／ `AGENTS.md` の文言を読む機械の表。

## 1. C3＝Git の重複（§7 を正本に、§10 を禁止の一覧へ）

| 内容 | 直す前 | 直した後 |
|---|---|---|
| 許可（コミット系 ・参照系 ・取り込み系） | §7 と §10 の両方 | §7 に 1 回 |
| push の単一形（`pre-push-guard.sh`） | §7（例外の段落）と §10 | §7 |
| `git switch -c claude/<名前>` の単一形と条件（`git-switch-guard.sh`）・ブランチ作成 ・切替は開発者（例外 2 つ） | §7 と §10 に 2 回ずつ | §7 に 1 回 |
| 取り込みの 5 形 ・main/detached/未解決マージで打てない ・refspec つき fetch を打たない（`git-integrate-guard.sh`） | §7 と §10 | §7 に 1 回（`--no-edit` 可を書き足した＝レビュー低-4。`remote-ops.md` §6.3 に在る既存の形） |
| 取り込みの規律 4 点（★） | §7 | §7 |
| 武装中は fetch/pull/merge/switch を使わない（`design-desk-guard.sh`） | §7 に 1 回 ・§10 に 2 回 | §7 に 1 回 |
| 禁止（deny）の一覧 ／ `mcp__*` ・`gh pr merge` ・`gh api` ／ claude/ 以外への push ／ 許可系以外は提案に留める | §10 | §10「Git 操作」＝この一覧 ＋「許可と形の正本は §7」 |
| 経緯（2026-06-11 ・2026-07-20 ・`D-929` の実害 ・`D-1272` ・3 層 ・残余リスク） | §7 と §10 | `docs/process/remote-ops.md` §6 ・§6.1.1 ・§6.3 を指す 1 行（3 か所とも既に全文が在る。2026-06-11 は `deny-rules-inventory.md` §3） |

`AGENTS.md` §7 は 2,383 → 2,497 字（吸収したぶん増えた）、§10 は 5,939 → 3,875 字。§13 の「§10 の Git 制限」は「§7・§10 の Git 制限」へ追随させた。

**PR を見張る権限のセッションとの重なり**: 向こうの原稿（§7 ・§10 の「`mcp__*` は deny」の直し）は、本変更が先に main へ入れば、縮めた後の §10「Git 操作」の 2 つ目の箇条（`mcp__*` ・`gh pr merge` ・`gh api`）と、§9 から消した「`mcp__*` は今も deny」の注記（消えたので直す対象が 1 つ減る）に当てて書き直す。後にマージする側が数え直す。

## 2. C4＝経緯の段落と移し先

| # | 外した経緯 | 移し先（在中を確認済み） |
|---|---|---|
| 1 | 冒頭の `CLAUDE.md` 3 段の説明 ・保留の理由 | `CLAUDE.md`（既に在る）。`AGENTS.md` は 1 段落に縮めた |
| 2 | §2 Go の版上げ履歴（`M45-05` ・`D-1193` ・`D-1357`） | `docs/process/dependency-pin-ops.md` #2（1.26.9 ＝`M45-05` ・1.26.11 ＝`D-1357`）。1.26.10 は通り過ぎた途中の版で、いまの版（1.26.11）とその理由は #2 に在るので、`D-1193` は外した（ボード ・progress-log に残る。§11 の追補） |
| 3 | §4 import 順の `M24-08` の事故 | `docs/process/rules-machine-checks.md` の `check-import-order.sh` 行 |
| 4 | §4 JSON タグの「M1-02 / M1-03 で統一された」 | 削除（git 履歴）。規則と理由（フロントの型と整合させるため）は残した |
| 5 | §7 ・§10 の Git の経緯 | §1 の最後の行 |
| 6 | §8 「指示書テンプレート側にしか無く `M19-04b`/04c/04d で落ちた」・「2026-08-11 開発者裁定④」 | `scripts/check-progress-log-index.sh` の冒頭 L4-9 |
| 7 | §9 「なぜ一本化したか」（`D-838` ・`D-828` ・`D-382`） | 理由 1 文を残し、`docs/process/archive/parallel-board-rulings-phase5-20261110.md` の `D-838`（L122）・`D-828`（L132）を指す。`D-382` はボード本体 ・archive に在る |
| 8 | §1「前例 2 回」／ §9 Plan Mode の「旧版は M0/M1」注記 ／ §10.Y の「2026-09-23 開発者要求」等の日付 | 削除（開発者の決定）。規則の 1 行は残した |
| 9 | §10.Y `m19-desk-status.md` の実測 | ボード P-24（`parallel-board.md` L1044）を指す |
| 10 | §13 followup `web-claude-md-codex-invisibility` 解決済みの注記 | 削除（同 followup は `docs/handover/archive/followup-backlog-M20.md` に在る）。規則（移す規則には lint を付ける）は残した |

新しいファイルは報告 2 本（本書 ・レビュー報告）だけ。

## 3. C5＝★と強調

### 3-1. AGENTS.md（節ごと）

| 節 | 字数 前 → 後 | ★ 前 → 後 | 太字 前 → 後 |
|---|---|---|---|
| 冒頭 | 1,701 → 1,165 | 8 → 0 | 15 → 3 |
| 1. プロジェクト概要 | 650 → 537 | 0 → 0 | 2 → 0 |
| 2. 技術スタック | 777 → 689 | 0 → 0 | 0 → 0 |
| 3. ディレクトリ構成 | 2,017 → 2,017 | 0 → 0 | 0 → 0 |
| 4. コーディング規約 | 2,131 → 2,027 | 1 → 0 | 11 → 8 |
| 5. テスト規約 | 876 → 860 | 2 → 0 | 5 → 2 |
| 6. 依存ライブラリ追加ポリシー | 531 → 511 | 3 → 1 | 6 → 2 |
| 7. コミット規約 | 2,383 → 2,497 | 4 → 1 | 15 → 12 |
| 8. 設計書との関係 | 1,139 → 1,084 | 2 → 2 | 8 → 5 |
| 9. 協同方針 | 2,376 → 1,852 | 12 → 1 | 32 → 12 |
| 10. 禁止事項 | 5,939 → 3,875 | 11 → 1 | 46 → 19 |
| 11. 実行環境・コマンド | 535 → 522 | 3 → 0 | 3 → 1 |
| 12. 参照ドキュメント | 820 → 820 | 0 → 0 | 2 → 2 |
| 13. Codex 固有の補足 | 1,570 → 1,440 | 1 → 0 | 11 → 4 |
| 計 | 23,445 → 19,896（UTF-8 43,388 → 36,810 バイト） | 47 → 6 | 156 → 70 |

- ★の 6 件は §0 の開発者の選択どおり（§6 ・§7 ・§8 に 2 ・§9 ・§10）。
- 太字は 1 文の要の語だけに手で絞った。表の見出し語（`**禁止用途**` 等）と、§10.Y の冒頭など規則の要の短い文は残した（スクリプトの基準＝「。」を含むか 30 字以上は `AGENTS.md` には当てていない。レビューの指摘 4）。描画後の 1 文まるごとの太字は 12 か所残る。
- §11 の ```bash フェンスの中の 2 行（`# テスト(★-count=1 …`・`# E2E 全数。★絞り込み…`）からも★を外した（フェンスの中を変えたのは `AGENTS.md` のこの 2 行だけ。`check-go-test-count1.sh` は緑。レビューの指摘 1）。
- 「必ず」: 機械で守っている規則で「必ず」を使っていた箇所は無かった（Git の形の規則は元から「必ず」を持たない）。§13 の「必ず守ること」は機械が守らない場面の規則なので残した（初版で外し、レビュー中-2 で戻した）。守る機械の名前は §7 の各箇条に書いた（`pre-push-guard.sh` ・`git-switch-guard.sh` ・`git-integrate-guard.sh` ・`design-desk-guard.sh`）。

### 3-2. 分冊 ・コマンド（ファイルごと）

使い捨てのスクリプト `deemph.py`（§6-4 に全文）で当てた。フェンスの中とインラインのコードスパンの中は触らない。★を全部外し、対になった太字 `**X**` のうち X が「。」を含むか 30 字以上のものを外す。行をまたぐ太字は段落単位で対にする（初版は行単位だけで、複数行にまたがる 1 文まるごとの太字が約 30 件残っていた＝レビュー中-3。箇条の頭 ・引用の空行で段落を切り、箇条をまたいで対にしない）。

| ファイル | ★ 前 → 後 | 太字 前 → 後 |
|---|---|---|
| `.claude/commands/add_e2e_spec.md` | 18 → 0 | 82 → 41 |
| `.claude/commands/app_build_check.md` | 1 → 0 | 6 → 2 |
| `.claude/commands/ask_external_ai.md` | 0 → 0 | 27 → 23 |
| `.claude/commands/audit_resource_delta.md` | 0 → 0 | 12 → 12 |
| `.claude/commands/audit_scale_health.md` | 1 → 0 | 26 → 22 |
| `.claude/commands/audit_validation_coverage.md` | 0 → 0 | 6 → 6 |
| `.claude/commands/check_derived_docs.md` | 1 → 0 | 5 → 4 |
| `.claude/commands/cleanup_docs.md` | 23 → 0 | 146 → 115 |
| `.claude/commands/create_command.md` | 0 → 0 | 30 → 25 |
| `.claude/commands/design_handover_report.md` | 32 → 0 | 139 → 76 |
| `.claude/commands/devcontainer_rebuild_check.md` | 0 → 0 | 1 → 1 |
| `.claude/commands/docs_to_html.md` | 0 → 0 | 63 → 46 |
| `.claude/commands/implement_plan.md` | 79 → 2 | 194 → 116 |
| `.claude/commands/implement_plan_full.md` | 108 → 1 | 276 → 163 |
| `.claude/commands/implement_plan_full_wt.md` | 1 → 0 | 7 → 4 |
| `.claude/commands/implement_plan_wt.md` | 0 → 0 | 1 → 0 |
| `.claude/commands/incorporate_plan.md` | 82 → 0 | 151 → 79 |
| `.claude/commands/incorporate_plan_wt.md` | 0 → 0 | 1 → 0 |
| `.claude/commands/ipf.md` | 1 → 0 | 5 → 3 |
| `.claude/commands/memo.md` | 1 → 0 | 3 → 1 |
| `.claude/commands/memo_someday_cleanup.md` | 0 → 0 | 50 → 42 |
| `.claude/commands/next_phase_kit.md` | 17 → 0 | 250 → 183 |
| `.claude/commands/precheck_seed_data.md` | 30 → 1 | 186 → 134 |
| `.claude/commands/prompt-refine.md` | 1 → 0 | 34 → 32 |
| `.claude/commands/rcf.md` | 1 → 0 | 3 → 1 |
| `.claude/commands/rdm.md` | 1 → 0 | 3 → 1 |
| `.claude/commands/regen_code_facts.md` | 0 → 0 | 4 → 3 |
| `.claude/commands/regen_docs_map.md` | 0 → 0 | 13 → 11 |
| `.claude/commands/remote_ops.md` | 7 → 0 | 29 → 17 |
| `.claude/commands/research_plan.md` | 6 → 0 | 106 → 89 |
| `.claude/commands/research_plan_wt.md` | 0 → 0 | 0 → 0 |
| `.claude/commands/retrospective-digest-update.md` | 11 → 0 | 80 → 61 |
| `.claude/commands/review_plan.md` | 19 → 0 | 99 → 64 |
| `.claude/commands/review_plan_wt.md` | 0 → 0 | 0 → 0 |
| `.claude/commands/rsch.md` | 2 → 0 | 4 → 1 |
| `.claude/commands/sync_codex_config.md` | 5 → 0 | 29 → 17 |
| `.claude/commands/sync_command_catalog.md` | 5 → 0 | 23 → 15 |
| `.claude/commands/update_progress_summary.md` | 0 → 0 | 51 → 47 |
| `docs/process/rules-commands-and-env.md` | 11 → 5 | 13 → 12 |
| `docs/process/rules-dependency-policy.md` | 32 → 0 | 83 → 57 |
| `docs/process/rules-machine-checks.md` | 71 → 0 | 192 → 129 |
| `docs/process/rules-verify-and-report.md` | 89 → 1 | 167 → 88 |
| `docs/process/rules-work-map.md` | 94 → 0 | 198 → 111 |
| 計 | 797 → 16 | 2954 → 1924 |

- 残る★10 件はすべてフェンスの中。`progress-log` の索引行の書式 `- **★横断課題**:`（`progress-log.md` で 262 回使われている）や、`precheck_seed_data.md` の Python のラベル `'★対象(要処置)'` は書式 ・コードなので触っていない。
- 描画後（markdown-it-py ・CommonMark）の 1 文まるごとの太字＝**1,007 → 15**（全 44 本。うち `AGENTS.md` 12 ・`sync_command_catalog.md` 1 ・`rules-machine-checks.md` 1 ・`rules-work-map.md` 1）。
- 手で直した 1 か所: `docs/process/rules-dependency-policy.md` の `**inbound（取り込む依存）**の規定` を `**inbound**（取り込む依存）の規定` へ（周りの太字を外したことで閉じ側の `**` が閉じられなくなり、`check-md-emphasis.sh` が 1 行増を出したため。同検査の直し方の例のとおり）。
- 副作用で直ったもの: `implement_plan.md` ・`implement_plan_full.md` ・`incorporate_plan.md` の旧来の閉じない強調（`check-md-emphasis.sh` のファイル指定で各 1 行 → 0 行。`implement_plan_full.md` の旧 `****★` の連鎖を含む）。描画テキストの差はこの 3 本だけで、差の中身は「字としての `**` が消えた」ことだけ（§6-3）。

### 3-3. 束 9 との重なり

束 9 は `rules-machine-checks.md` ・`rules-dependency-policy.md` ・コマンドを直す。本変更はスクリプトで当てたので、衝突したら**後にマージする側**が `deemph.py` を回し直せばよい（規則の文は変えないので、回し直しで中身は変わらない）。束 9 が先に main に入っていたら、マージの前に束 9 の 8 本の検査を手元で回す（`E-965`）。

### 3-4. Codex の側（`/sync_codex_config to-codex` の要否）

**不要**。根拠＝`docs/human-notes/codex/README.md` §5 の同期トリガー表。
- `AGENTS.md` の Git ・危険操作ルール（§7 ・§10）の写し先は `.codex/rules/default.rules` だけで、本変更は規則の中身を変えていない。
- 製造系コマンドの本文の変更は「原則同期不要。Skill が同じファイルを直接読む」（`.agents/skills/tacpendium-manufacturing-workflow/SKILL.md` L23）。
- `merge-state-check.sh` はメッセージの文言だけで、`.codex/hooks.json` に載っていない（Codex は fetch/pull/merge が forbidden）。
- `AGENTS.md` は同期元であり上書きしない。

## 4. `AGENTS.md` の文言を読む機械（`grep -rln 'AGENTS.md' scripts/ .claude/hooks/ .claude/commands/ .codex/` ほか `.github/` の全数）

| 機械 | 照合しているもの | 結果 |
|---|---|---|
| `scripts/check-stop-discipline.sh` | `AGENTS.md` ・`review_plan` ・`incorporate_plan` ・`implement_plan_full` の `<!-- STOP-DISCIPLINE -->` | マーカーは §9 停止規律に残した。違反なし |
| `scripts/check-progress-log-index.sh` | 3 コマンドの `<!-- PROGRESS-LOG-INDEX -->` と手順 | 違反なし。`--self-test` 緑。コメントと ALLOW の理由欄の「`CLAUDE.md` §8 が名指し」を直した（レビュー高-3） |
| `scripts/check-go-test-count1.sh` | `AGENTS.md` ・`rules-commands-and-env.md` ・3 コマンドの `go test` 行の `-count=1` | 違反なし |
| `scripts/check-doc-refs.sh` | `CLAUDE.md` ・`AGENTS.md` のパス参照 | dead reference なし |
| `scripts/check-md-emphasis.sh` | 閉じない強調 | 違反なし（ベースライン 49 行のまま）。ファイル指定は §6-5 |
| `scripts/check-doc-inventory.sh` ・`collect-doc-refs.sh` ・`public-snapshot-manifest.txt` ・`generate-release-notes.sh` ・`check-code-doc-refs.sh` | ファイル名 `AGENTS.md` と節番号の言及（コメント） | 影響なし |
| `.claude/hooks/git-integrate-guard.sh` ・`git-switch-guard.sh` ・`pre-push-guard.sh` | メッセージ「AGENTS.md §7/§10」 | §7 に許可、§10 に禁止が在るので指し先は有効 |
| `.claude/hooks/merge-state-check.sh` | 正本の注記とメッセージ「AGENTS.md §10」 | 「コンフリクトは解決せず `--abort`」は §7 だけになったので「§7・§10」「§7/§10」へ直した（レビュー高-1）。`--self-test` 緑 |
| `.claude/hooks/session-start.sh` ・`stop-test.sh` ・`post-edit-check.sh` | 「AGENTS.md §6 ・§10 の趣旨」等のコメント | 影響なし |
| `.codex/rules/default.rules` | テスト文字列 `git add AGENTS.md` | 影響なし |
| `.github/workflows/pr-checks.yml` ・`secret-scan.yml` | 「AGENTS.md §6 ・§10」のコメント | 影響なし（§6 依存 ・§10 の `curl … | sh` は残る） |
| `docs/process/remote-ops.md` §6.3 | 「(`AGENTS.md` §7・§10 に同文)」 | 規律 4 点が §7 だけになったので「§7 に同文」へ直した（レビュー高-2） |

## 5. テスト

### 5-1. 常設の検査（全数）

`scripts/check-*.sh` 27 本を直す前と後で回し、終了コードの表が一致した（`diff` が空）。`check-artifact-integrity.sh` は最初にも回して違反なし。

| 検査 | 前 | 後 |
|---|---|---|
| `scripts/check-actions-sha-pin.sh` | 0 | 0 |
| `scripts/check-artifact-integrity.sh` | 0 | 0 |
| `scripts/check-browser-storage-keys.sh` | 0 | 0 |
| `scripts/check-change-number-sync.sh` | 0 | 0 |
| `scripts/check-code-doc-refs.sh` | 0 | 0 |
| `scripts/check-completion-report-md-emphasis.sh` | 0 | 0 |
| `scripts/check-derived-docs.sh` | 0 | 0 |
| `scripts/check-dist-readme.sh` | 0 | 0 |
| `scripts/check-doc-inventory.sh` | 0 | 0 |
| `scripts/check-doc-refs.sh` | 0 | 0 |
| `scripts/check-enum-sync.sh` | 0 | 0 |
| `scripts/check-followup-backlog.sh` | 0 | 0 |
| `scripts/check-go-test-count1.sh` | 0 | 0 |
| `scripts/check-import-order.sh` | 0 | 0 |
| `scripts/check-instruction-format.sh` | 0 | 0 |
| `scripts/check-manual-images.sh` | 0 | 0 |
| `scripts/check-md-emphasis.sh` | 0 | 0 |
| `scripts/check-migration-license.sh` | 0 | 0 |
| `scripts/check-playbook-index.sh` | 0 | 0 |
| `scripts/check-progress-log-index.sh` | 0 | 0 |
| `scripts/check-public-snapshot.sh` | 0 | 0 |
| `scripts/check-release-archive.sh` | 2 | 2 |
| `scripts/check-release-extraneous.sh` | 2 | 2 |
| `scripts/check-release-version.sh` | 2 | 2 |
| `scripts/check-stop-discipline.sh` | 0 | 0 |
| `scripts/check-third-party-attribution.sh` | 0 | 0 |
| `scripts/check-ui-japanese-literals.sh` | 0 | 0 |

- `check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-release-version.sh` は引数（版 ・アーカイブ）が要るので、直す前も後も exit 2（使い方の表示）。代わりに `--self-test` を回して 3 本とも 0。
- フックの `--self-test`: `design-desk-guard.sh` ・`fire-log.sh` ・`git-integrate-guard.sh` ・`git-switch-guard.sh` ・`merge-state-check.sh` ・`pre-push-guard.sh` ・`stop-checks.sh` すべて 0。
- 段 (ii)（`go test` ・`pnpm test` ・E2E）は回していない。コード（`internal/` ・`web/src/` ・`migrations/`）を 1 行も変えていないため（`git diff --stat` §7）。スクリプトはコメントと ALLOW の理由欄だけ（`check-progress-log-index.sh`）、フックはコメントとメッセージだけ（`merge-state-check.sh`）で、どちらも `--self-test` を回した。

### 5-2. 破壊確認（すべて戻した）

1. `AGENTS.md` の写しから規則の文を 2 つ消して `nolose.py rules` に渡した（「設計書に記載のない機能を勝手に追加しない」と、§10 の「変更提案に留め、コマンドを直接実行しない」）。⇒ 2 件とも「対応なし」で出て exit 1（§6-2）。
   - **最初の破壊確認では、2 件目が「対応」と出て検出されなかった。** 原因＝対応表の移し先が `AGENTS.md` のとき、検査対象の写しではなくリポジトリの `AGENTS.md` を読んでいた。⇒ 移し先 `AGENTS.md` は検査対象のファイルを読むように直してから、本番の検査と破壊確認をやり直した。
2. `rules-work-map.md` の写しから「しない」を 1 か所消して `nolose.py same` に渡した。⇒ 「不一致 1 本」と差の行（L27）が出て exit 1。
   - 最初は「禁止」を消そうとしたが、同書に「禁止」が 0 件で何も変わらず、検査が空振りした。消す語を変えてやり直した。
3. 写しは scratchpad に作り、使い終えて消した。リポジトリの作業ツリーには触れていない。破壊確認の後の `git status --short` は §5 の検査の前と同じ（追跡済みの変更だけ。未追跡のファイル 0）。

```
 M .claude/commands/add_e2e_spec.md
 M .claude/commands/app_build_check.md
 M .claude/commands/ask_external_ai.md
 M .claude/commands/cleanup_docs.md
 M .claude/commands/design_handover_report.md
 M .claude/commands/docs_to_html.md
 M .claude/commands/memo_someday_cleanup.md
 M .claude/commands/next_phase_kit.md
 M .claude/commands/sync_command_catalog.md
 M .claude/hooks/merge-state-check.sh
 M AGENTS.md
 M docs/process/remote-ops.md
 M docs/process/rules-verify-and-report.md
 A docs/progress/20261117-agents-md-slimming-review.md
 M docs/progress/progress-log.md
 M scripts/check-progress-log-index.sh
```

## 6. 落とさない検査（使い捨てのスクリプト ・全文と出力）

スクリプトは scratchpad に置いた（リポジトリには入れない）。直す前の写し 44 本は scratchpad の `before/` に取った。

### 6-1. (c) 節の見出し

`python3 -I nolose.py heads before/AGENTS.md AGENTS.md` ⇒ 「見出し 40 / 欠け 0」（§1〜§13 の `## N. ` を含む、`#` で始まる行 40 本がすべて逐語で残る）。分冊 ・コマンドの見出しは★と太字の記号だけが変わった（レビューも「見出しの語は旧と同じ」と確認）。見出しの語（★入り）を照合する機械は無い（`scripts/` ・`.claude/` ・`.codex/` ・`.agents/` ・`.github/` を走査）。

### 6-2. (a) 規則の文の対応表（`AGENTS.md`）

直す前の `AGENTS.md` から、「しない」「する」「禁止」「許可」「こと」等を含む文を全数抜き出し（フェンスの中と HTML コメントは除く）、強調 ・空白 ・記号を剥いで正規化した。直した後の `AGENTS.md` に逐語で在れば「一致」。無ければ対応表（`map.tsv`）の行が要り、その行の語句が移し先に在れば「対応」。どちらでもなければ「対応なし」。

結果: **規則の文 125 件 / 逐語一致 84 / 対応表 41 / 対応なし 0**（exit 0）。

| 判定 | 直す前の文（先頭） | 移し先 ・語句 / 理由 |
|---|---|---|
| 対応 | **`AGENTS.md` は AI エージェント共通の規格であり、Claude Code も Codex も本ファイルを読む。 | → AGENTS.md 「AI エージェント共通の規格として Claude Code も Codex も読」 |
| 対応 | > - **Codex**: 本ファイルを最初に読む（`docs/human-notes/codex/README.md` §2）。 | → AGENTS.md 「Codex は最初に直接読む(`docs/human-notes/codex/R」 |
| 対応 | 解決が確かめられ次第、一本化する）。 | → CLAUDE.md 「(3) `CLAUDE.md` の削除は安定稼働を確認してから別手番で行う」 |
| 一致 | > 本書は **製造担当が最初に読む** プロジェクト指針です。 | — |
| 対応 | 2026-08-11 から Claude Code 上で動く)は概要把握のため参照してよいですが、設計担当向けの運用ルール(指示書テンプレー | → AGENTS.md 「設計卓(設計・指示書作成担当。Claude Code 上で動く)は概要把握のため」 |
| 対応 | > 機械的に強制したいルール(危険コマンドの拒否、Git操作禁止など)は Claude 側が `.claude/settings.json` | → AGENTS.md 「機械的に強制したいルール(危険コマンドの拒否、Git 操作の制限など)は Cla」 |
| 対応 | ** リポジトリ中の **数百箇所** が `CLAUDE.md §N` の形で参照しており、その多くは書き換えられない歴史記録(完了報告・ | → AGENTS.md 「リポジトリ中の多くの歴史記録が `CLAUDE.md §N` の形で参照し、書き」 |
| 対応 | > **<!-- TEMPLATE NOTE -->** で始まるコメントは、本ファイルを別プロジェクトに流用する際に書き換えるべき箇所を示 | → AGENTS.md 「で始まるコメントは、本ファイルを別プロジェクトに流用する際に書き換えるべき箇所を」 |
| 対応 | **★流用時にプロジェクト名を一括置換するとき**(`sed -i 's/<旧名>/<新名>/g'` 等)**は、`scripts/chec | → AGENTS.md 「`scripts/check-*.sh` の禁止語リストを置換の対象から外すこと」 |
| 一致 | ストリートファイター6(SF6)のコンボを管理・比較・共有するための Web アプリケーション。 | — |
| 一致 | 個人 OSS として開発する。 | — |
| 対応 | - **現在のフェーズ名は本ファイルに書かない**(書くと失効する。 | → AGENTS.md 「現在のフェーズ名と現在地(どのマイルストーンまで完了か)は本ファイルに書かない(」 |
| 対応 | - **現在地(どのマイルストーンまで完了か)は本ファイルに書かない**。 | → AGENTS.md 「現在のフェーズ名と現在地(どのマイルストーンまで完了か)は本ファイルに書かない」 |
| 対応 | `docs/progress/progress-summary.md` を参照すること(本ファイルへのハードコードは陳腐化する。 | → AGENTS.md 「現在地は `docs/progress/progress-summary.md`」 |
| 一致 | - エラーは必ず wrap する: `fmt.Errorf("...: %w", err)` | — |
| 一致 | **例外**: 呼び先(依存)が `ctx` を取らないため渡す先が無いメソッドは、取らない形に合わせてよい。 | — |
| 一致 | - パニックは原則使わない(回復不能な初期化エラーのみ可) | — |
| 一致 | - **JSON タグは camelCase で統一**: `json:"userId"` / `json:"comboId"` / `js | — |
| 一致 | DB カラム名(snake_case、`db:"user_id"` 等)とは命名規則を分離する。 | — |
| 一致 | フロントエンド側でも対応する定数を作成して同期する(下記 TypeScript セクション参照) | — |
| 一致 | - `strict` 有効、`any` は原則禁止 | — |
| 一致 | class コンポーネント禁止 | — |
| 一致 | - **API DTO 型は camelCase で統一**: バックエンド JSON タグと対応させ、`interface Tag { i | — |
| 一致 | - **バックエンド列挙定数との同期**: バックエンド `internal/model/` で列挙的文字列定数(`HitTypeNorma | — |
| 一致 | 新規列挙値の追加時は両側を同期する。 | — |
| 一致 | **フィールド追加時は該当する全 interface へ追加が必要**。 | — |
| 一致 | - **ブラウザストレージ API は機密情報・DB 永続化対象データに使用しない**。 | — |
| 一致 | - 不要なコメントアウトコードは削除する(Git 履歴で復元できる) | — |
| 一致 | \| フロントページ \| 原則テストしない(主要フローは E2E でカバー) \| | — |
| 一致 | ★絞り込みで `playwright` を直接叩かないこと＝§11)。 | — |
| 一致 | 使い捨て DB + 専用ポート(バックエンド 47390 / Vite 5273)の独立スタックで実行され、dev DB・dev サーバに影 | — |
| 一致 | - カバレッジ目標は設定しない(重要ロジック網羅優先) | — |
| 一致 | **★作業の種類ごとの「読むルール」と「回すテスト」(段 (i) 作業中 ／ (ii) サブ完了 ／ (iii) 文書だけ)は `docs/ | — |
| 一致 | ⇒ 計画を立てる前・完了報告を書く前に読むこと。 | — |
| 対応 | **「新しい依存は増えていない」「`go.sum` は不変」は理由にならない**）。 | → AGENTS.md 「「新しい依存は増えていない」「`go.sum` は不変」は理由にならない」 |
| 一致 | - 許可ライセンス（MIT / Apache-2.0 / BSD / ISC / CC0 等）・禁止ライセンス（GPL / LGPL / A | — |
| 一致 | **★inbound の規定であり、本体を AGPL で配ることとは別**）・条件付き（MPL-2.0）・重複機能／更新停止ライブラリの扱い | — |
| 一致 | **⇒ 依存を足す・固定する前に読むこと。 | — |
| 対応 | **許可される Git 操作はコミット系 ＋ 取り込み系**(2026-09-21 改訂・`D-929`): Claude Code が直接 | → AGENTS.md 「コミット系の `git status` / `git diff` / `git 」 |
| 対応 | 理由＝開発者がコンフリクト解消コミットを `claude/` ブランチへ push しても、当該ブランチのクラウドセッションが取り込めず動け | → docs/process/remote-ops.md 「開発者がコンフリクト解消コミットを `claude/` ブランチへ push す」 |
| 対応 | ** push / rebase / reset / checkout / restore / clean / tag / rm 等の履歴改 | → AGENTS.md 「それ以外の履歴改変・破壊的操作(§10 の禁止の一覧)はすべて開発者が行う」 |
| 対応 | コミットしても push は原則禁止のためリモートへは反映されない。 | → AGENTS.md 「それ以外への push は都度確認であり、原則実行しない」 |
| 対応 | 例外(2026-07-20): `claude/` 名前空間ブランチへの push のみ機械許可(クラウド実行の作業領域。 | → AGENTS.md 「`claude/` 名前空間ブランチへの `git push origin cl」 |
| 対応 | 例外(2026-11-06・`D-1272`): **`git switch -c claude/<名前>` の単一形だけ**を許可する(` | → AGENTS.md 「の単一形**で新しい claude/ ブランチを作る場合」 |
| 対応 | **★設計卓の武装中**(`tmp/.design-desk-armed` が在るとき)**は `fetch` / `pull` / `me | → AGENTS.md 「`merge` / `switch` を使わない」 |
| 対応 | 機械側は `.claude/hooks/git-integrate-guard.sh` が「単一形のみ通す」型で強制する＝`pre-push | → AGENTS.md 「取り込みは「開発者が指示したとき」か「自ブランチへの開発者のコミットを取り込むと」 |
| 一致 | 自発的に `git merge origin/main` を打たない**(とくに PR 提出後・レビュー中は打たない)。 | — |
| 一致 | (2) **コンフリクトが出たら解決しない。 | — |
| 一致 | `git merge --abort` して報告する。 | — |
| 一致 | 実装を止めて開発者に確認すること。 | — |
| 一致 | `docs/change-notes/CHANGE-XXX-<内容>.md` を作成して開発者に通知する。 | — |
| 対応 | 設計書本体は Claude Code が直接編集しない(設計担当 Claude が別チャットで対応)。 | → AGENTS.md 「設計書本体は Claude Code が直接編集しない**(設計担当が対応する)」 |
| 一致 | `docs/progress/progress-log.md` に記録する。 | — |
| 対応 | **指示書が明示的に求めていなくても追記する**——指示書テンプレート側にしか要求が無かった期間に M19-04b / 04c / 04d  | → AGENTS.md 「指示書が明示的に求めていなくても追記する(CLI 側へ二重化した経緯は `scr」 |
| 一致 | **検査**: `bash scripts/check-progress-log-index.sh`(完了報告に対応する追記の欠落と、CLI | — |
| 一致 | ⇒ 検査を回す前・新しい検査を足す前に読むこと。 | — |
| 一致 | 誰に聞くか・何を自分で決めてよいかは同書のハード列で判断する。 | — |
| 一致 | 呼称の揺れ(製造担当/実装担当 等)も同書の吸収表で解決する。 | — |
| 対応 | **原則は「止めて聞く」ではなく「進めて報告する」**(roles-and-routing 共通原則1。 | → AGENTS.md 「原則は「止めて聞く」ではなく「**進めて報告する**」(roles-and-ro」 |
| 一致 | 1. `roles-and-routing.md` の **ハード列**(ユーザー体験に影響 / 拡張性に関わる / 正解がなく好みが決め手 | — |
| 一致 | 2. ハード列に該当しない実装詳細は **自己判断で進めてよい**。 | — |
| 一致 | 3. 推測で進める場合は **「推測:〜と仮定した」** とコード内コメントまたは出力メッセージで明示する | — |
| 一致 | > **本節より優先されるもの**: §8「設計書間の矛盾を発見した場合は実装を止めて開発者に確認」と §10 の禁止事項は、上記の「進めて | — |
| 一致 | 矛盾・禁止事項に触れる場合は止めること。 | — |
| 対応 | 本プロジェクトでは、以下のケースで Plan Mode を必須とする。 | → AGENTS.md 「本プロジェクトでは、以下のケースで Plan Mode を必須とする(マイルスト」 |
| 一致 | - 全体に影響するリファクタリング | — |
| 対応 | マイルストーン番号ではなく**変更の性質**で判定する。 | → AGENTS.md 「マイルストーン番号ではなく変更の性質で判定する」 |
| 一致 | Plan Mode で計画を提示後、開発者の承認を待ってから実装に入ること。 | — |
| 一致 | 上限(**再レビュー往復上限 2 回** / タイムボックス / 開発者の終了指示)に達したら、未解消項目を**必須 5 フィールド**(I | — |
| 一致 | **⇒ `followup-backlog.md` は 1 文字も編集しない** \| | — |
| 一致 | **⇒ 製造の原稿を受理の手番で転記するのも設計卓である** \| | — |
| 対応 | ★場所が違うだけであり、durable であることは変わらない。 | → AGENTS.md 「場所が違うだけで durable であることは変わらない」 |
| 対応 | > **★`D-828` は「設計卓が未マージの変更を持つときだけ製造は書かない」という条件付きの回避を試みたが、成立しなかった**——** | → docs/process/archive/parallel-board-rulings-phase5-20261110.md 「\| **D-828** \| 2026-09-12 \|」 |
| 一致 | **記録して停止することは失敗ではなく正規の完了形式である**。 | — |
| 一致 | 記録せずに完成度の追求を続けることが規律違反にあたる。 | — |
| 一致 | ## 10. 禁止事項 | — |
| 一致 | - 設計書に記載のない機能を勝手に追加しない | — |
| 一致 | - ブラウザストレージ API(`localStorage` / `sessionStorage` / `IndexedDB`)を、機密情報 | — |
| 一致 | - `console.log` / `fmt.Println` を本番コードに残す(テストコード・開発時デバッグは除く) | — |
| 一致 | - **既存運用の型に無い恒久ファイルを、開発者の承認なしに `docs/` へ新設すること**(§10.Y。 | — |
| 一致 | 作業用に作ったつもりのファイルが永続化する) | — |
| 対応 | - **許可**: `git status` / `git diff` / `git log` / `git add` / `git com | → AGENTS.md 「コミット系の `git status` / `git diff` / `git 」 |
| 対応 | - **許可(フックで単一形に限定)**: `git switch -c claude/<名前>`(2026-11-06・`D-1272`。 | → AGENTS.md 「`.claude/hooks/git-switch-guard.sh` が形と条」 |
| 対応 | permission の層は `allow` の `Bash(git switch -c claude/*)`(先頭一致＝確認の 1 回を省 | → docs/process/remote-ops.md 「を足した(確認の 1 回を省くだけ」 |
| 一致 | - **禁止(deny で機械強制)**: rebase、reset(`--hard` 含む全モード)、checkout、restore、c | — |
| 対応 | - **★取り込み(`fetch` / `pull` / `merge`)は許可するが、正史 main への反映は引き続き人間のみである。 | → AGENTS.md 「軸は「取り込みは可・正史(main)への反映は不可」」 |
| 対応 | **refspec 付きの fetch は打たないこと**(`git-integrate-guard.sh` が機械的にも止める)**。 | → AGENTS.md 「ローカルの main 参照を書き換えうる)は打たない」 |
| 対応 | - **★★許可される取り込みの形は 5 つだけ**(`.claude/hooks/git-integrate-guard.sh`・2026 | → AGENTS.md 「取り込みの形は 5 つだけ**(`.claude/hooks/git-integ」 |
| 対応 | - push は `claude/` 名前空間ブランチのみ機械許可(2026-07-20 例外)、それ以外への push は都度確認で原則実 | → AGENTS.md 「名前空間以外への push は、都度確認であり原則実行しない」 |
| 対応 | - Claude Code は上記の許可系以外の Git 操作については変更提案に留め、コマンドを直接実行しない。 | → AGENTS.md 「Claude Code は §7 の許可系以外の Git 操作については変更提案」 |
| 対応 | **★設計卓の武装中は `switch` も止まる**(`design-desk-guard.sh` の許可リストに無い)。 | → AGENTS.md 「`merge` / `switch` を使わない」 |
| 対応 | - コミットは許可されるが、push は `claude/` 名前空間以外は禁止のため**正史(main)へは反映されない**。 | → AGENTS.md 「正史 main への反映とリモートの履歴整理は人間(開発者)だけが行う」 |
| 対応 | - **★設計卓の武装中は `fetch` / `pull` / `merge` も使わない**——`design-desk-guard.s | → AGENTS.md 「`.claude/hooks/design-desk-guard.sh` は許可」 |
| 一致 | 本ファイルは devContainer での開発を前提とするが、ホスト OS でも流用される可能性があるため、devContainer 内で | — |
| 一致 | 本 §10 の禁止事項は、以下を防ぐことを目的としている。 | — |
| 一致 | Claude Code は迷った際にこの目的に立ち返って判断すること。 | — |
| 一致 | - **データの不可逆な破壊の防止**: ユーザーが登録したコンボ・タグ・プリセット等の意図しない消失 | — |
| 一致 | コミット(履歴への追記)は Claude Code にも許可するが、履歴改変(reset/rebase 等)・リモート反映(push)は開発 | — |
| 一致 | ルール本文と上記目的に乖離が生じた場合は、ルール本文を優先しつつ開発者に報告すること。 | — |
| 一致 | 例えば「目的上は問題ないがルール本文に明記されていない操作」が必要になった場合、Plan Mode で開発者に確認する。 | — |
| 一致 | §4 TypeScript 規約および §10 実装関連の禁止事項で言及した「ブラウザストレージ API」の規則。 | — |
| 一致 | - **禁止用途**: ユーザー識別情報・認証情報・パスワードハッシュ等の機密情報 ／ 本来 DB に永続化すべきユーザー入力データ(コンボ | — |
| 一致 | - **台帳に未記載の UI 状態**を保持する必要が生じたら、CHANGE 通知書(または CHANGE addendum)経由で台帳へ追 | — |
| 一致 | 実装を先行させた場合も必ず addendum で通知して台帳へ反映する(未記載のまま運用しない) | — |
| 一致 | **新しいファイルを作る前に、継続更新ファイルへ「行として」足せないかを先に検討する。 | — |
| 一致 | \| 足す先 \| 何を置くか \| | — |
| 一致 | \| `docs/handover/followup-backlog.md` §J \| 未解決事項・停止時記録・「あとで判断する」。 | — |
| 対応 | **本表への登録は設計伝達レポート §4 へ候補を書き、設計卓が畳む**(理由＝同ファイルは設計卓と製造が書く唯一の共有ファイルであり、両方 | → AGENTS.md 「製造は停止時記録も本表への登録候補も設計伝達レポート §4 へ原稿として書き、設」 |
| 一致 | - **既存運用の型に合っているなら、そのまま作ってよい**(型の一覧は `bash scripts/check-doc-inventory | — |
| 対応 | **運用の裁定・調査・実験は `docs/process/`、監査・計測は `docs/audits/`、引き継ぎ書は `docs/hand | → AGENTS.md 「運用の裁定・調査・実験は `docs/process/`、監査・計測は `doc」 |
| 一致 | Claude ができるのは**候補と根拠を出すこと**と、**仕分け済みの置き場へ移すこと**(`docs/handover/phase{N | — |
| 一致 | **★本文は `docs/process/rules-commands-and-env.md` にある**（ビルド・デバッグビルド・**pn | — |
| 一致 | **⇒ サーバやテストを起動する前・パッケージを操作する前に読むこと。 | — |
| 一致 | ** エージェントの挙動を述べる箇所の「Claude Code」は、Codex から読むときは「Codex」と読み替えること。 | — |
| 一致 | - **`CLAUDE.md` / `.claude/settings.json` / `.claude/commands` / `.cla | — |
| 対応 | - **§10 の Git 制限と危険コマンド制限は、Codex のサンドボックスや `.codex/rules` が技術的に許していても必 | → AGENTS.md 「§7・§10 の Git 制限と §10 の危険コマンド制限は、Codex のサ」 |
| 一致 | **文章のルールは常にそちらに優先する。 | — |
| 一致 | - `.claude/commands` にある製造ワークフローを Codex から実行するときは、リポジトリ Skill `tacpend | — |
| 一致 | **Claude のスラッシュコマンドが Codex のネイティブなスラッシュコマンドとして使えるとは想定しない。 | — |
| 一致 | - `.claude/hooks` のスクリプトは両者で共有する資産である。 | — |
| 一致 | - 認証と個人設定は `CODEX_HOME`(通常 `/home/node/.codex`)に置く。 | — |
| 一致 | **`auth.json` ・トークン・セッション・`CODEX_HOME` の内容をリポジトリへコピーしない。 | — |
| 一致 | - `wt-*` worktree の中では、兄弟 worktree やメイン作業ツリーを読み書きしない。 | — |
| 一致 | - タスク固有の指示が §7 のチェックポイントコミット運用と衝突する場合は、明示的なタスク指示に従う。 | — |
| 一致 | とくに「レビュー可能な未コミット状態で止めてほしい」と言われたらコミットしない。 | — |

規則の文 125 件 / 逐語一致 84 / 対応表 41 / 対応なし 0

対応表（`map.tsv` の全文）:

```
# key(正規化後の先頭24字)	移し先	移し先に在るべき語句
AGENTS.mdはAIエージェント共通の規格で	AGENTS.md	AI エージェント共通の規格として Claude Code も Codex も読む
Codex:本ファイルを最初に読む(docs/h	AGENTS.md	Codex は最初に直接読む(`docs/human-notes/codex/README.md` §2)
解決が確かめられ次第、一本化する)。	CLAUDE.md	(3) `CLAUDE.md` の削除は安定稼働を確認してから別手番で行う
20260811からClaudeCode上で動く	AGENTS.md	設計卓(設計・指示書作成担当。Claude Code 上で動く)は概要把握のため参照してよいですが
機械的に強制したいルール(危険コマンドの拒否、G	AGENTS.md	機械的に強制したいルール(危険コマンドの拒否、Git 操作の制限など)は Claude 側が
リポジトリ中の数百箇所がCLAUDE.md§Nの	AGENTS.md	リポジトリ中の多くの歴史記録が `CLAUDE.md §N` の形で参照し、書き換えられない
<!TEMPLATENOTEで始まるコメントは、	AGENTS.md	で始まるコメントは、本ファイルを別プロジェクトに流用する際に書き換えるべき箇所を示します
流用時にプロジェクト名を一括置換するとき(sed	AGENTS.md	`scripts/check-*.sh` の禁止語リストを置換の対象から外すこと
現在のフェーズ名は本ファイルに書かない(書くと失	AGENTS.md	現在のフェーズ名と現在地(どのマイルストーンまで完了か)は本ファイルに書かない(書くと失効する)
現在地(どのマイルストーンまで完了か)は本ファイ	AGENTS.md	現在のフェーズ名と現在地(どのマイルストーンまで完了か)は本ファイルに書かない
docs/progress/progresssu	AGENTS.md	現在地は `docs/progress/progress-summary.md` を参照すること
「新しい依存は増えていない」「go.sumは不変	AGENTS.md	「新しい依存は増えていない」「`go.sum` は不変」は理由にならない
許可されるGit操作はコミット系+取り込み系(2	AGENTS.md	コミット系の `git status` / `git diff` / `git log` / `git add` / `git commit`、参照系の `git show` / `git branch` / `git remote`、取り込み系の `git fetch` / `git pull` / `git merge`
理由=開発者がコンフリクト解消コミットをclau	docs/process/remote-ops.md	開発者がコンフリクト解消コミットを `claude/` ブランチへ push すると、当該ブランチのクラウドセッションがそれを取り込めず動けなくなる
push/rebase/reset/checko	AGENTS.md	それ以外の履歴改変・破壊的操作(§10 の禁止の一覧)はすべて開発者が行う
コミットしてもpushは原則禁止のためリモートへ	AGENTS.md	それ以外への push は都度確認であり、原則実行しない
例外(20260720):claude/名前空間	AGENTS.md	`claude/` 名前空間ブランチへの `git push origin claude/<ブランチ名>` の単一形だけ(クラウド実行の作業領域
例外(20261106・D1272):gitsw	AGENTS.md	の単一形**で新しい claude/ ブランチを作る場合
設計卓の武装中(tmp/.designdeska	AGENTS.md	`merge` / `switch` を使わない
機械側は.claude/hooks/gitint	AGENTS.md	取り込みは「開発者が指示したとき」か「自ブランチへの開発者のコミットを取り込むとき」だけ打つ
設計書本体はClaudeCodeが直接編集しない	AGENTS.md	設計書本体は Claude Code が直接編集しない**(設計担当が対応する)
指示書が明示的に求めていなくても追記する——指示	AGENTS.md	指示書が明示的に求めていなくても追記する(CLI 側へ二重化した経緯は `scripts/check-progress-log-index.sh` の冒頭)
原則は「止めて聞く」ではなく「進めて報告する」(	AGENTS.md	原則は「止めて聞く」ではなく「**進めて報告する**」(roles-and-routing 共通原則1)
本プロジェクトでは、以下のケースでPlanMod	AGENTS.md	本プロジェクトでは、以下のケースで Plan Mode を必須とする(マイルストーン番号ではなく変更の性質で判定する)
マイルストーン番号ではなく変更の性質で判定する。	AGENTS.md	マイルストーン番号ではなく変更の性質で判定する
場所が違うだけであり、durableであることは	AGENTS.md	場所が違うだけで durable であることは変わらない
D828は「設計卓が未マージの変更を持つときだけ	docs/process/archive/parallel-board-rulings-phase5-20261110.md	| **D-828** | 2026-09-12 |
許可:gitstatus/gitdiff/git	AGENTS.md	コミット系の `git status` / `git diff` / `git log` / `git add` / `git commit`、参照系の
許可(フックで単一形に限定):gitswitch	AGENTS.md	`.claude/hooks/git-switch-guard.sh` が形と条件を強制
permissionの層はallowのBash(	docs/process/remote-ops.md	を足した(確認の 1 回を省くだけ
取り込み(fetch/pull/merge)は許	AGENTS.md	軸は「取り込みは可・正史(main)への反映は不可」
refspec付きのfetchは打たないこと(g	AGENTS.md	ローカルの main 参照を書き換えうる)は打たない
許可される取り込みの形は5つだけ(.claude	AGENTS.md	取り込みの形は 5 つだけ**(`.claude/hooks/git-integrate-guard.sh`)
pushはclaude/名前空間ブランチのみ機械	AGENTS.md	名前空間以外への push は、都度確認であり原則実行しない
ClaudeCodeは上記の許可系以外のGit操	AGENTS.md	Claude Code は §7 の許可系以外の Git 操作については変更提案に留め、コマンドを直接実行しない
設計卓の武装中はswitchも止まる(desig	AGENTS.md	`merge` / `switch` を使わない
コミットは許可されるが、pushはclaude/	AGENTS.md	正史 main への反映とリモートの履歴整理は人間(開発者)だけが行う
設計卓の武装中はfetch/pull/merge	AGENTS.md	`.claude/hooks/design-desk-guard.sh` は許可リスト方式(12 verb)であり、これらは許可リストに無いため settings 側が allow でもブロックされる
本表への登録は設計伝達レポート§4へ候補を書き、	AGENTS.md	製造は停止時記録も本表への登録候補も設計伝達レポート §4 へ原稿として書き、設計卓が畳む
運用の裁定・調査・実験はdocs/process	AGENTS.md	運用の裁定・調査・実験は `docs/process/`、監査・計測は `docs/audits/`、引き継ぎ書は `docs/handover/` へ置く
§10のGit制限と危険コマンド制限は、Code	AGENTS.md	§7・§10 の Git 制限と §10 の危険コマンド制限は、Codex のサンドボックスや `.codex/rules` が技術的に許していても必ず守ること
```

### 6-3. (a) 分冊 ・コマンド

`python3 -I nolose.py same before/ <43 本>` ⇒ **対象 43 本 / 強調を剥いだ本文の不一致 0 本**（exit 0）。★と `**` を除くと、直す前と完全に同じ。

描画でも確かめた（`render.py`。markdown-it-py ・CommonMark ＋ 表）。タグを除いた描画テキストを★を除いて比べると、差は `AGENTS.md`（書き換えたので当然）と 3 コマンドだけ。3 コマンドの差は、旧で閉じなかった強調が字として出していた `**` が消えたことだけだった。

```
.claude/commands/implement_plan.md: 差 1 行 / 旧の描画に字として残る ** = 2 個 → 後 0 個 / 旧から ** を除くと後と同一 = True
.claude/commands/implement_plan_full.md: 差 1 行 / 旧の描画に字として残る ** = 4 個 → 後 0 個 / 旧から ** を除くと後と同一 = True
.claude/commands/incorporate_plan.md: 差 1 行 / 旧の描画に字として残る ** = 2 個 → 後 0 個 / 旧から ** を除くと後と同一 = True
描画テキスト差	.claude/commands/implement_plan.md
描画テキスト差	.claude/commands/implement_plan_full.md
描画テキスト差	.claude/commands/incorporate_plan.md
残 1	.claude/commands/sync_command_catalog.md
残 12	AGENTS.md
描画テキスト差	AGENTS.md
残 1	docs/process/rules-machine-checks.md
残 1	docs/process/rules-work-map.md
1 文まるごとの太字(描画後): 1007 → 15 / 描画テキストの差 4 本
```

### 6-4. (b) `AGENTS.md` から消えたパス ・スクリプト名 ・裁定番号

`python3 -I nolose.py ids before/AGENTS.md AGENTS.md` ⇒ 直す前 85 / 直した後 76 / 消えた 13。

| 消えたもの | 在る場所 ・消してよい理由 |
|---|---|
| `AGENTS.md` | 自己参照（「本ファイル」へ言い換え） |
| `D-1357` ・`M45-05` | `docs/process/dependency-pin-ops.md` #2（§2 が指す） |
| `D-1193`（§11 の追補で外した） | ボード ・`docs/progress/progress-log.md`（`20261022-emudhra-node-update`）。1.26.10 は途中の版でいまの行動を決めない |
| `D-382` | ボード本体 ・`docs/process/archive/parallel-board-history-phase5-20261110.md`（§J カーブアウトの経緯。§9 が指す archive の `D-838` から辿れる） |
| `M1-02` ・`M1-03` | 削除（JSON タグの規則が決まった経緯。規則と理由は残した。git 履歴） |
| `M19-04b` | `scripts/check-progress-log-index.sh` 冒頭（§8 が指す） |
| `M24-08` | `docs/process/rules-machine-checks.md` の `check-import-order.sh` 行（§4 が指す） |
| `design-desk-guard.sh` ・`git-integrate-guard.sh` ・`git-switch-guard.sh` ・`pre-push-guard.sh` | 消えていない（抜き出しの正規表現が、ファイル名だけの形とパス付きの形を別に数えたため。直した後は `.claude/hooks/<名前>.sh` の形で §7 に在る） |
| `docs/handover/archive/followup-backlog-M20.md` | 削除（§13 の解決済み followup の注記。同ファイルは実在し、followup の行は残る） |

### 6-5. 強調の検査（直したファイルすべて）

`bash scripts/check-md-emphasis.sh <ファイル>` を直した Markdown 40 本（対象 44 本のうち変更 39 本 ＋ `remote-ops.md`）に当て、直す前の写しと比べた。**増えたファイルは 0 本**。減った（閉じない強調が直った）のは `implement_plan.md` ・`implement_plan_full.md` ・`incorporate_plan.md`（各 1 → 0）。前後とも 1 以上で変わらないもの＝`audit_scale_health.md` 1 ・`next_phase_kit.md` 2 ・`rules-dependency-policy.md` 1（旧来の行。本変更の起因ではない）。リポジトリ全体では「現在 49 行 / ベースライン 49 行・違反なし」。

### 6-6. スクリプトの全文

`nolose.py`:

```python
#!/usr/bin/env python3
"""落とさない検査(使い捨て)。

使い方:
  nolose.py same <before_root> <file>...          分冊 ・コマンド: 強調を剥いだ本文の完全一致
  nolose.py rules <before AGENTS.md> <after AGENTS.md> <map.tsv>
                                                  AGENTS.md: 規則の文の対応表
  nolose.py ids <before AGENTS.md> <after AGENTS.md> 消えたパス ・スクリプト名 ・裁定番号
  nolose.py heads <before AGENTS.md> <after AGENTS.md> 見出しの在中
map.tsv: 1 行 = <文の先頭 24 字(正規化後)>\t<移し先ファイル>\t<移し先に在るべき語句>
"""
import re
import sys
import unicodedata

RULE = re.compile(r"(しない|する|禁止|許可|こと|ならない|てよい|限る|使わない|打たない|書かない|残す|置く|読む)")


def norm(s):
    s = unicodedata.normalize("NFKC", s)
    s = s.replace("★", "").replace("**", "").replace("`", "")
    s = re.sub(r"[\s>|*\-⇒]+", "", s)
    return s


def strip_emph(t):
    return t.replace("★", "").replace("**", "")


def sentences(text):
    out, infence = [], False
    for ln in text.split("\n"):
        if re.match(r"^\s*(```|~~~)", ln):
            infence = not infence
            continue
        if infence or ln.startswith("<!--"):
            continue
        for s in re.split(r"(?<=。)", ln):
            if RULE.search(s) and len(norm(s)) >= 8:
                out.append(s.strip())
    return out


def cmd_same(root, files):
    bad = 0
    for f in files:
        a = strip_emph(open(f"{root}/{f}", encoding="utf-8").read())
        b = strip_emph(open(f, encoding="utf-8").read())
        if a != b:
            bad += 1
            al, bl = a.split("\n"), b.split("\n")
            for i, (x, y) in enumerate(zip(al, bl), 1):
                if x != y:
                    print(f"DIFF {f}:{i}\n  前: {x[:160]}\n  後: {y[:160]}")
            if len(al) != len(bl):
                print(f"DIFF {f}: 行数 {len(al)} → {len(bl)}")
    print(f"対象 {len(files)} 本 / 強調を剥いだ本文の不一致 {bad} 本")
    return bad


def cmd_rules(before, after, mapfile):
    b = open(before, encoding="utf-8").read()
    a_norm = norm(open(after, encoding="utf-8").read())
    maps = {}
    for ln in open(mapfile, encoding="utf-8"):
        ln = ln.rstrip("\n")
        if not ln or ln.startswith("#"):
            continue
        k, dest, phrase = ln.split("\t")
        maps[k] = (dest, phrase)
    auto = mapped = 0
    missing = []
    for s in sentences(b):
        n = norm(s)
        if n in a_norm:
            auto += 1
            print(f"一致\t{s[:70]}")
            continue
        key = n[:24]
        if key in maps:
            dest, phrase = maps[key]
            # 移し先が AGENTS.md のときは、検査対象の「直した後」のファイルを読む
            path = after if dest == "AGENTS.md" else dest
            if norm(phrase) in norm(open(path, encoding="utf-8").read()):
                mapped += 1
                print(f"対応\t{s[:70]}\t→ {dest} 「{phrase[:40]}」")
                continue
            missing.append((s, f"対応表の語句が {dest} に無い"))
            continue
        missing.append((s, "対応表に行が無い"))
    for s, why in missing:
        print(f"対応なし\t{s[:100]}\t({why})\tkey={norm(s)[:24]}")
    print(f"規則の文 {auto + mapped + len(missing)} 件 / 逐語一致 {auto} / 対応表 {mapped} / 対応なし {len(missing)}")
    return len(missing)


IDPAT = re.compile(r"`([^`]+\.(?:md|sh|json|toml|rules|ts|yml))`|\b([DMEP]-\d+[a-z]?)\b|\b(M\d+-\d+[a-z]?)\b|(docs/[\w./{}-]+)|(scripts/[\w.-]+)")


def ids(t):
    out = set()
    for m in IDPAT.finditer(t):
        out.add(next(g for g in m.groups() if g))
    return out


def cmd_ids(before, after):
    b = ids(open(before, encoding="utf-8").read())
    a = ids(open(after, encoding="utf-8").read())
    gone = sorted(b - a)
    for g in gone:
        print(f"消えた\t{g}")
    print(f"直す前 {len(b)} / 直した後 {len(a)} / 消えた {len(gone)}")


def cmd_heads(before, after):
    hb = [l for l in open(before, encoding="utf-8").read().split("\n") if l.startswith("#")]
    ha = set(l for l in open(after, encoding="utf-8").read().split("\n") if l.startswith("#"))
    bad = [h for h in hb if h not in ha]
    for h in bad:
        print(f"見出しが無い\t{h}")
    for n in range(1, 14):
        if not any(h.startswith(f"## {n}. ") for h in ha):
            print(f"節が無い\t§{n}")
            bad.append(n)
    print(f"見出し {len(hb)} / 欠け {len(bad)}")
    return len(bad)


if __name__ == "__main__":
    c = sys.argv[1]
    if c == "same":
        sys.exit(1 if cmd_same(sys.argv[2], sys.argv[3:]) else 0)
    if c == "rules":
        sys.exit(1 if cmd_rules(*sys.argv[2:5]) else 0)
    if c == "ids":
        cmd_ids(*sys.argv[2:4])
    if c == "heads":
        sys.exit(1 if cmd_heads(*sys.argv[2:4]) else 0)
```

`deemph.py`:

```python
#!/usr/bin/env python3
"""rules-*.md と commands の強調を減らす(使い捨て)。

- フェンス内は触らない。インラインのコードスパン内も触らない。
- フェンス外・コード外の ★ をすべて消す。
- 行内で対になった太字 `**X**` のうち「1 文まるごと」のもの
  (X が「。」を含む、または X の字数が LONG 以上)を外す。要の語の短い太字は残す。
- 行内の `**` の数が奇数(行をまたぐ強調)の行は、太字には触らず ★ だけ消す。
使い方: deemph.py <file>...
"""
import re
import sys

LONG = 30
FENCE = re.compile(r"^\s*(```|~~~)")
CODE = re.compile(r"(`+)(.+?)\1")


def split_code(line):
    """[(is_code, text)] に分ける。"""
    out, pos = [], 0
    for m in CODE.finditer(line):
        if m.start() > pos:
            out.append((False, line[pos:m.start()]))
        out.append((True, m.group(0)))
        pos = m.end()
    if pos < len(line):
        out.append((False, line[pos:]))
    return out


def visible_len(s):
    s = CODE.sub(lambda m: m.group(2), s)
    return len(s.replace("**", "").strip())


def process_line(line):
    parts = split_code(line)
    # ★ を消す(コード外だけ)
    parts = [(c, t if c else t.replace("★", "")) for c, t in parts]
    # コード外の ** の位置を(全体の文字列上で)集める
    text = "".join(t for _, t in parts)
    marks, pos = [], 0
    for c, t in parts:
        if not c:
            for m in re.finditer(r"\*\*", t):
                marks.append(pos + m.start())
        pos += len(t)
    if len(marks) % 2:
        return text  # 行をまたぐ強調: 太字は触らない
    drop = set()
    for a, b in zip(marks[0::2], marks[1::2]):
        inner = text[a + 2:b]
        if not inner.strip():
            drop.update((a, b))  # ★ だけだった太字(空になった)
        elif "。" in CODE.sub("", inner) or visible_len(inner) >= LONG:
            drop.update((a, b))
    if not drop:
        return text
    out, i = [], 0
    while i < len(text):
        if i in drop:
            i += 2
            continue
        out.append(text[i])
        i += 1
    return "".join(out)


def odd(line):
    return sum(t.count("**") for c, t in split_code(line) if not c) % 2 == 1


def flush(buf, res):
    """段落(空行・フェンス・見出し・表の行で区切る)単位で処理する。
    行内の ** が奇数の行を含む段落は、段落を 1 本の文字列として対にする(行をまたぐ太字)。"""
    if not buf:
        return
    if any(odd(l) for l in buf):
        joined = process_line("\n".join(buf))
        res.extend(joined.split("\n"))
    else:
        res.extend(process_line(l) for l in buf)
    buf.clear()


def main():
    for p in sys.argv[1:]:
        src = open(p, encoding="utf-8").read().split("\n")
        infence = False
        res, buf = [], []
        for l in src:
            if FENCE.match(l):
                flush(buf, res)
                infence = not infence
                res.append(l)
                continue
            if infence:
                res.append(l)
                continue
            if not l.strip() or l.startswith("#") or l.lstrip().startswith("|"):
                flush(buf, res)
                res.append(process_line(l))
                continue
            if re.match(r"^\s*(>\s*)*([-*+]|\d+\.)\s", l) or re.match(r"^\s*>\s*$", l):
                flush(buf, res)  # 箇条の頭 ・引用の空行で段落を切る(箇条をまたいで対にしない)
            buf.append(l)
        flush(buf, res)
        open(p, "w", encoding="utf-8").write("\n".join(res))


if __name__ == "__main__":
    main()
```

`render.py`:

```python
"""描画して比べる(使い捨て)。render.py <before_root> <file>...
- 描画後の <strong> のうち 1 文まるごと(「。」を含む or 30 字以上)の数(前 → 後)
- タグを除いた描画テキストが、★ を除いて同じか
"""
import re
import sys
from markdown_it import MarkdownIt

md = MarkdownIt("commonmark").enable("table")
root, files = sys.argv[1], sys.argv[2:]


def strongs(html):
    return [re.sub(r"<[^>]+>", "", s) for s in re.findall(r"<strong>(.*?)</strong>", html, re.S)]


def long_count(html):
    return sum(1 for s in strongs(html) if "。" in s or len(s.strip()) >= 30)


def text(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html)).replace("★", "")


tb = ta = bad = 0
for f in files:
    hb = md.render(open(f"{root}/{f}", encoding="utf-8").read())
    ha = md.render(open(f, encoding="utf-8").read())
    b, a = long_count(hb), long_count(ha)
    tb += b
    ta += a
    if a:
        print(f"残 {a}\t{f}")
    if text(hb) != text(ha):
        bad += 1
        print(f"描画テキスト差\t{f}")
print(f"1 文まるごとの太字(描画後): {tb} → {ta} / 描画テキストの差 {bad} 本")
```

## 7. `git diff --stat`（起点 `5d11a26` から。本報告 ・レビュー報告 ・progress-log を含む）

```
 .claude/commands/add_e2e_spec.md                   | 100 +++++-----
 .claude/commands/app_build_check.md                |  10 +-
 .claude/commands/ask_external_ai.md                |  10 +-
 .claude/commands/audit_scale_health.md             |  10 +-
 .claude/commands/check_derived_docs.md             |   2 +-
 .claude/commands/cleanup_docs.md                   |  72 ++++----
 .claude/commands/create_command.md                 |  10 +-
 .claude/commands/design_handover_report.md         | 118 ++++++------
 .claude/commands/docs_to_html.md                   |  42 ++---
 .claude/commands/implement_plan.md                 | 152 +++++++--------
 .claude/commands/implement_plan_full.md            | 204 ++++++++++-----------
 .claude/commands/implement_plan_full_wt.md         |   6 +-
 .claude/commands/implement_plan_wt.md              |   2 +-
 .claude/commands/incorporate_plan.md               | 134 +++++++-------
 .claude/commands/incorporate_plan_wt.md            |   2 +-
 .claude/commands/ipf.md                            |   4 +-
 .claude/commands/memo.md                           |   4 +-
 .claude/commands/memo_someday_cleanup.md           |  26 +--
 .claude/commands/next_phase_kit.md                 | 106 +++++------
 .claude/commands/precheck_seed_data.md             |  90 ++++-----
 .claude/commands/prompt-refine.md                  |   6 +-
 .claude/commands/rcf.md                            |   4 +-
 .claude/commands/rdm.md                            |   4 +-
 .claude/commands/regen_code_facts.md               |   2 +-
 .claude/commands/regen_docs_map.md                 |   4 +-
 .claude/commands/remote_ops.md                     |  12 +-
 .claude/commands/research_plan.md                  |  38 ++--
 .claude/commands/retrospective-digest-update.md    |  36 ++--
 .claude/commands/review_plan.md                    |  66 +++----
 .claude/commands/rsch.md                           |   6 +-
 .claude/commands/sync_codex_config.md              |  18 +-
 .claude/commands/sync_command_catalog.md           |  24 +--
 .claude/commands/update_progress_summary.md        |   8 +-
 .claude/hooks/merge-state-check.sh                 |   4 +-
 AGENTS.md                                          | 156 +++++++---------
 docs/process/remote-ops.md                         |   2 +-
 docs/process/rules-commands-and-env.md             |  10 +-
 docs/process/rules-dependency-policy.md            |  48 ++---
 docs/process/rules-machine-checks.md               | 102 +++++------
 docs/process/rules-verify-and-report.md            | 138 +++++++-------
 docs/process/rules-work-map.md                     | 158 ++++++++--------
 .../progress/20261117-agents-md-slimming-review.md |  89 +++++++++
 docs/progress/progress-log.md                      |   6 +
 scripts/check-progress-log-index.sh                |   7 +-
 44 files changed, 1067 insertions(+), 985 deletions(-)
（本報告 `docs/progress/20261117-agents-md-slimming-completion-report.md` を除く。本報告は新規 1 本）
```

`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・コード（`internal/` ・`web/` ・`migrations/` ・`cmd/`）は 0 行。`CLAUDE.md` ・`web/CLAUDE.md` ・`.claude/commands/old/` も 0 行。`.claude/settings.json` も 0 行。

## 8. 判断の記録（複数案と選定理由）

- **§7 に小節（`###`）を足すか**: 足さず、段落の頭の太字 1 文「Git 操作の規則は本節が正本である」で示した。小節を足すと見出しの一覧が変わり、節の構成を引く文書との対応が増えるため。
- **§10 の★（セキュリティ ・破壊的マイグレーション）**: 開発者の選択は 1 件としての指定だったので、2 つの箇条を 1 つにまとめて★を 1 つにした（★の数を 6 に保つため）。意味は旧の 2 つの禁止と同じ（レビュー低-2 は言い方の冗長さの指摘で、規則の後退ではないと確認された）。
- **分冊 ・コマンドの太字の基準**: 「。」を含むか 30 字以上。「要の語」を字数で切る機械の基準であり、30 字未満でも 1 文まるごとのものは残りうる（描画後に 15 か所残る）。手で全数を判断する案は、約 2,600 か所を前に見落としが増えるので採らなかった（開発者の選択も機械の案）。

## 9. レビューと取り込み

レビュー＝`docs/progress/20261117-agents-md-slimming-review.md`（`tacpendium-reviewer`。fresh な文脈）。

| 指摘 | 判断 | 対応 |
|---|---|---|
| 高-1 `merge-state-check.sh` が「§10」だけを指す | 採用 | 「§7・§10」「§7/§10」へ。`--self-test` 緑 |
| 高-2 `remote-ops.md` §6.3「§7・§10 に同文」 | 採用 | 「§7 に同文。2026-11-17 に §10 から外して §7 へ一本化した」へ |
| 高-3 `check-progress-log-index.sh` の「`CLAUDE.md` §8 が名指し」 | 採用 | コメントと ALLOW の理由欄を直した（判定は不変。`--self-test` 緑） |
| 中-1 1.26.10 の理由（`D-1193`）が移し先に無い | 不採用（§11 の追補で取り消し） | 一度は `AGENTS.md` §2 に「1.26.10 の理由は `D-1193`」を足したが、開発者の指摘（いまの版は 1.26.11）で取り消した。いまの版の理由（`D-1357`）は #2 に在る |
| 中-2 §13「必ず」を外した | 採用 | 戻した |
| 中-3 複数行にまたがる 1 文まるごとの太字が残る | 採用 | 段落単位で対にするよう `deemph.py` を直して回し直した（10 本 58 行）。描画後 43 → 15 か所 |
| 低-1 「push はしない(…原則実行しない)」の食い違い | 採用 | 「都度確認であり原則実行しない」へ（旧の言い方） |
| 低-2 「自己判断を事前確認なしに行わない」の冗長 | 不採用 | 意味は同じで、★1 件にまとめる形を保つため（§8） |
| 低-3 コマンド 3 本の「正本は §7・§10」 | 不採用 | 誤りではなく（禁止の一覧は §10）、コマンドの規則の文を変えない範囲を守るため |
| 低-4 `--no-edit` 可が無い | 採用 | §7 に書き足した（`remote-ops.md` §6.3 の既存の形） |
| 低-5 連続した空行 | 採用 | 2 か所を 1 行に |
| 指摘 1 ・2 ・4（報告に書くべき事実） | 採用 | §3-1 ・§3-2 に書いた |
| 指摘 5（`remote-ops.md` §6.1 の旧来の失効 2 件） | 採用（§11 の追補） | 本変更の起因ではないが、開発者の指示で本ブランチで直した |

「高」の不採用は 0 件。

## 10. 申し送り（followup の原稿。設計卓が畳む）

| ID（スラッグ） | 発生元 | 内容 | 再開に必要な条件 | 記録日 ・状態 |
|---|---|---|---|---|
| `deemph-rerun-after-bundle-9` | 本報告 §3-3 | 束 9 と `rules-machine-checks.md` ・`rules-dependency-policy.md` ・コマンドで重なる。後にマージする側が `deemph.py`（本報告 §6-6 に全文）を回し直し、`check-md-emphasis.sh` と「強調を剥いだ本文の一致」で確かめる | 束 9 と本変更のどちらかが main に入ったとき | 2026-11-17 ・待ち |
| `pr-watch-draft-recount-agents-7-10` | 本報告 §1 | PR を見張る権限のセッションの §7 ・§10 の原稿（`mcp__*` の扱い）は、本変更の後の §10「Git 操作」の 2 つ目の箇条に当てて書き直す（§9 の「`mcp__*` は今も deny」の注記は消えた） | 後にマージする側が数え直す | 2026-11-17 ・待ち |
| `bold-remaining-15` | 本報告 §3-2 | 描画後の 1 文まるごとの太字が 15 か所残る（`AGENTS.md` 12 は手で選んだ要の文。分冊 ・コマンド 3 は 30 字未満などの境目）。さらに減らすかは開発者の判断 | 次のプロセスの見直し（`docs/process/20261004-process-review-cadence.md`）で見る | 2026-11-17 ・情報 |

## 11. 追補（開発者の確認を受けて。2026-11-17）

開発者の指摘と指示（逐語）:「1.そもそもgoのバージョンは現在go1.26.11です」「1は取り消して、2もこのブランチで直してください」。

1. **`AGENTS.md` §2 の「1.26.10 の理由は `D-1193`」を取り消した。** いまの版は `go1.26.11` で、その理由（`D-1357`・net/http の CVE-2026-97054 ほか）は `dependency-pin-ops.md` #2 に在る。1.26.10 は通り過ぎた途中の版で、その理由はいまの行動を決めない（経緯は外すという本作業の方針どおり）。レビュー中-1 を受けて足したのは過剰だった。followup の原稿 `go-1-26-10-reason-missing-in-pin-ledger` は取り下げた。
2. **`docs/process/remote-ops.md` §6.1 の古い 2 行を直した**（レビューの指摘 5。本変更の前からの失効）。
   - 「マージは deny で人間限定である(CLAUDE.md §10)」→「正史 main へのマージは人間限定である(`AGENTS.md` §7)」。`D-929` 以降 `git merge` は deny ではなく、人間に限るのは正史 main へのマージ。結論（2 段マージで開発者の手間が倍）は不変。
   - 「`followup-backlog.md` は親と製造の両方が書く … ここだけコンフリクトしうる」→「設計卓だけが書く(`D-838`。製造 ・レビューの停止時記録は設計伝達レポート §4 へ原稿として書き、設計卓が §J へ転記する)。親と製造が同じファイルを書いてコンフリクトする構造は無い」。followup の原稿 `remote-ops-6-1-stale-notes` は取り下げた。
3. 規則の中身は変えていない（1 は経緯の指し先、2 は既存の規則〔`AGENTS.md` §7 ・§9〕に記述を合わせただけ）。直した後に回した検査は §11 の下の表。

| 検査 | 結果 |
|---|---|
| `scripts/check-artifact-integrity.sh` | exit 0（違反なし） |
| `scripts/check-md-emphasis.sh` | exit 0（違反なし） |
| `scripts/check-completion-report-md-emphasis.sh` | exit 0（違反なし） |
| `scripts/check-doc-refs.sh` | exit 0（dead reference なし） |
| `scripts/check-doc-inventory.sh` | exit 0（型に無いファイルなし） |
| `scripts/check-progress-log-index.sh` | exit 0（違反なし） |
| `scripts/check-stop-discipline.sh` | exit 0（違反なし） |
| `scripts/check-go-test-count1.sh` | exit 0（違反なし） |
| 落とさない検査 `nolose.py rules`（§6-2） | 規則の文 125 件 / 逐語一致 84 / 対応表 41 / 対応なし 0 |

*以上*
