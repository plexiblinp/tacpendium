# 改善レーン 束 8b 完了報告 — 仕組みと運用の小さな直し

| 項目 | 内容 |
|---|---|
| 投入プロンプト | `docs/handover/session-prompts/20261115-improvement-lane-bundle-8b.md` 1.0.0（`D-1351`。決定 `D-1327` ・`D-1328`） |
| ブランチ | `claude/inspiring-johnson-lmy3yw`（起点 `3decd02`。**プロンプトの `claude/improvement-lane-bundle-8b` ではない**＝セッションが `main` ではなくこのブランチで始まったため `switch -c` は打たず、環境の指定ブランチへ push した） |
| 日付 | 2026-11-16 |
| 担当 | 改善レーン（武装しない） |

## 開発者がやること（先に読む）

1. **`.claude/settings.json` に Stop フックを 1 つ足す**（§B #4 の差分。当てるまで `stop-checks.sh` は動かない）。**レビューの高-1（打ち切りがターンをまたいで足し上がる）と中-5（読み取りだけのセッションを閉じ込める）は直してある**＝今の版のまま当ててよい。
   - **【2026-11-16 開発者が実機で確認】** 差分を手元で当て、新しい Claude Code のセッションで検証用のファイルを 1 つ作って手番を終えたところ、**本物の Stop イベントで `tmp/stop-checks-result.md` が生成された**＝結果は緑 ・検査 13 本すべて EXIT=0 ・記載の HEAD `a3a5391085aa6c714aaac188e1aec5c1ddd80e89` が現在の HEAD と一致。**settings の変更はまだリポジトリに入っていない**（本ブランチ ・`origin/main` とも `stop-checks` を含まない）＝コミットは開発者の手番。当てたら `/sync_codex_config to-codex` で `.codex/hooks.json` の Stop にも同じ 1 本を足すか決める（§D）。
2. **§A #1 ・#2 の表を見て、退避の候補を承認するか決める**（推し＝検査は 0 本、コマンドは `old/` の 2 本だけ削除の候補。**何も動かしていない**）。
3. 新しいエージェント `tacpendium-reviewer` は**次のセッションから**読み込まれる（本セッションのレビューは general-purpose で回した）。
4. 本セッションで動かした `tmp/hook-fires.log` には、直す前の `fire-log.sh` が書いた UTF-8 の壊れた行が数行ある（追跡されないファイル。レビュー 中-1 の再現そのもの）。手元で数えるなら `rm tmp/hook-fires.log` してから使い始めてよい（消すのは開発者）。

## 0. Plan の承認（引用）

Plan（`/root/.claude/plans/jiggly-roaming-glacier.md` の内容。§A の表 ・§B の差分を含む）を ExitPlanMode で提示し、**開発者が承認した**（2026-11-16、「User has approved your plan」）。未決事項 3 つ（push 先＝環境のブランチ ・#4 の打ち切り 3 回と結果ファイルを `tmp/` ・#1 の「退避の候補 0 本」）は推しのまま進め、**開発者が明示的に確定した**（2026-11-16、「プラン上の未決事項3つはすべて推しでよい」）。

入口の確認: `git status -sb` ＝ `## claude/inspiring-johnson-lmy3yw` ／ `grep -n 'D-1351' docs/process/parallel-board.md` ＝ 580 行 ほか ／ `check-artifact-integrity.sh` ＝ 違反なし。

---

## A. 退避の候補（表だけ。動かしていない）

### #1 呼ばれない検査（C8）

呼び元の数え方＝CI（`.github/workflows/*`）・Makefile ・フック（`.claude/hooks/*` の**実行行**。コメント ・自己検査の例文は除く）／ コマンド（`.claude/commands`）／ ほかの検査（`scripts/*`）／ 規約の文（`AGENTS.md` ・`web/CLAUDE.md` ・`docs/process` ・playbook）。最後の赤＝`docs/progress` ・`docs/handover/design-reports` ・`docs/process` の grep（破壊確認 ・自己検査 ・「赤なら」等の仮定の文は除いた）。**clone が浅い（340 コミット）ため git log では数えていない。「記録なし」は grep の範囲での無記録であり、赤にならなかった証明ではない。**

`scripts/check-*` 27 本のうち、CI ・Makefile ・フックのどこからも呼ばれないのは **18 本**（監査の時点は 17 本。差＝`check-doc-refs.sh` は `design-desk-guard.sh` の自己検査の例文に名前が在るだけで、呼び元ではなかった）。

| 検査 | コマンド / 検査 / 規約 | 最後の赤（実の検出） | 最終防壁か（前提） | 推し |
|---|---|---|---|---|
| `check-artifact-integrity` | 4 / 9 / 13 | M34-01 ・M36-01 ・M24-09b ほか多数 | 常に意味を持つ（検査の検査） | **Stop フック（#4）で回す** ＋ CI 候補 |
| `check-browser-storage-keys` | 0 / 0 / 11 | m24-01（赤で止めて台帳の側を直した）・M28-01 の設計判断 | **はい**（§10.X。storage を触るサブだけ） | Stop フック（web 変更時）＋ CI 候補 |
| `check-change-number-sync` | 0 / 0 / 5 | 記録なし（規約を足しても 11 件再発したため足した） | **はい**（設計卓が採番を書くときだけ） | 今のまま（設計卓の受理の手順） |
| `check-code-doc-refs` | 0 / 1 / 5 | **M57-02（2026-11-13）**・M56-05 ・M55-02a ほか | 常時 | Stop フック ＋ CI 候補 |
| `check-completion-report-md-emphasis` | 3 / 0 / 1 | 記録なし | **はい**（手順のマーカーが消えたときだけ。C9 の型） | Stop フック（0.02 秒） |
| `check-derived-docs` | 6 / 4 / 6 | —（情報提供・常に exit 0） | 情報提供 | 今のまま（コマンドから呼ばれる） |
| `check-doc-inventory` | 7 / 2 / 12 | —（情報提供） | 情報提供 | 今のまま |
| `check-doc-refs` | 7 / 3 / 11 | M46-03 ・m55-02a | 常時 | Stop フック ＋ CI 候補 |
| `check-enum-sync` | 0 / 2 / 9 | 記録なし（warning ・ベースライン型） | **はい**（列挙を足すサブだけ） | Stop フック（web 変更時） |
| `check-followup-backlog` | 1 / 0 / 5 | —（情報提供） | 情報提供 | 今のまま |
| `check-import-order` | 0 / 1 / 5 | **M53-03**・M48-08 ・M43-03 ほか | 常時（web） | Stop フック（web 変更時）＋ 将来 lint（監査 Q3） |
| `check-instruction-format` | 0 / 1 / 13 | 記録なし | **はい**（指示書を書く設計卓だけ） | 今のまま |
| `check-migration-license` | 0 / 0 / 5 | M33-02（違反 97 件）・m28-05 ・m33-03 | **はい**（`migrations/` を触るときだけ。AGPL の層への誤落ち） | Stop フック（migrations 変更時）＋ CI 候補 |
| `check-playbook-index` | 0 / 0 / 1 | 記録なし | **はい**（playbook を直す設計卓だけ） | 今のまま |
| `check-public-snapshot` | 0 / 3 / 4 | progress-log（2026-11-06。gitlink が未判定） | 常時（新しいパス） | Stop フック ＋ CI 候補 |
| `check-stop-discipline` | 3 / 1 / 9 | 記録なし（新設時の赤→緑だけ） | **はい**（マーカーが消えたとき。C9 の型） | Stop フック |
| `check-third-party-attribution` | 0 / 0 / 1 | 記録なし | **はい**（第三者素材を動かすときだけ。ライセンスの宣言） | Stop フック（migrations ・REUSE 変更時）＋ CI 候補 |
| `check-ui-japanese-literals` | 0 / 0 / 2 | M51-02c（床の超過） | 常時（web。ベースライン型） | Stop フック（web 変更時） |

**結論**: **退避の候補は 0 本**。赤の記録が無い 7 本（change-number-sync ・completion-report-md-emphasis ・enum-sync ・instruction-format ・playbook-index ・stop-discipline ・third-party-attribution）は、どれも前提（採番 ・指示書 ・playbook ・第三者素材 ・マーカーの消失 ・列挙の追加）が来たときだけ意味を持つ**最終防壁**であり、記録が無いのは前提が来ていないため。情報提供の 3 本はコマンドから呼ばれている。⇒ **18 本のうち 12 本を #4 の Stop フックが回す**（常に＝artifact-integrity ・code-doc-refs ・completion-report-md-emphasis ・doc-refs ・public-snapshot ・stop-discipline の 6 本、web の変更時＝import-order ・enum-sync ・browser-storage-keys ・ui-japanese-literals の 4 本、migrations の変更時＝migration-license ・third-party-attribution の 2 本。設計卓だけが使う 3 本＝change-number-sync ・instruction-format ・playbook-index と情報提供の 3 本は今のまま）。CI の 1 段にまとめるかは束 8a（CI）か次の束で。**次に #3 の規則で見るのは 90 日後**。

参考（呼ばれている 9 本）: CI＝`actions-sha-pin` ・`dist-readme` ・`go-test-count1` ・`manual-images` ・`release-archive` ・`release-extraneous` ・`release-version`（Makefile にも）／ フック＝`md-emphasis` ・`progress-log-index`（`post-edit-check.sh`）・`go-test-count1`（`stop-test.sh` は名前を引くだけ）。

### #2 使われていないコマンド（C6）

| コマンド | 使用の記録 | Codex からの参照 | 推し |
|---|---|---|---|
| `old/next_milestone_kit` | 最後のキット m23（2026-08-19）。2026-10-16 に `old/` へ | なし（他のコマンド 5 本 ・`scripts/generate-template-zip.sh` ・board ・`rules-work-map.md` が名前で引く） | **削除の候補**（消すのは開発者。消すなら引く側の書き換えが先） |
| `old/resume_milestone_kit` | 2026-09-21 頃まで | なし（`scripts/check-derived-docs.sh` ・コマンド 3 本 ・board が名前で引く） | **削除の候補**（同上。`check-derived-docs.sh` の参照を外すのが先） |
| `implement_plan_full_wt` | `docs/progress/phase3/m19-04-review.md`（2026-08）が最後 | `.agents/skills/tacpendium-manufacturing-workflow/SKILL.md` ・`docs/human-notes/codex/README.md` | **今のまま**（C7＝製造 Skill は残す） |
| `implement_plan_wt` ・`incorporate_plan_wt` ・`research_plan_wt` ・`review_plan_wt` | 記録 0（2026-09 以降） | 同上（README の例文 2 本が `implement_plan_wt` ・`review_plan_wt`） | **今のまま**。退避するなら Skill の一覧（16〜20 行）と README の例文 ・一覧（19 ・23 ・45〜53 行）を同じ手番で「`old/` へ移した」に替える（壊さない形） |

### #3 退避の規則（H6）

`docs/process/20261004-process-review-cadence.md` に **§2.1 退避の候補を知らせる規則**を足した（§0 要約に 1 行 ・表の「作成」行に改訂）。条件＝検査（呼び元が無い ＋ 90 日赤なし。**最終防壁 ・情報提供は除く**）／ コマンド（90 日使用なし ＋ 他の面から引かれない）／ followup の行（90 日不変 ⇒「凍結」の候補。畳むのは設計卓）／ フック（発火の記録 0。機械強制の最後の層は除く）。手順＝候補の表 → **完了報告で開発者へ知らせる** → 承認したものだけ `archive/` ・`old/` へ → **消すのは開発者**。**完全自動にしない**。

---

## B. 仕組み

### #4 Stop フックが検査を回して結果ファイルを書く（T1）

新規 `.claude/hooks/stop-checks.sh`（`stop-test.sh` は非ブロックのテストのまま残した）。

- 回さない: 武装中 ／ 作業ツリーが clean で HEAD が前回と同じで前回が緑。
- 回す検査: 常に 9 本（`check-artifact-integrity` を最初に）＋ `web/` が変わったら 4 本 ＋ `migrations/` ・`REUSE.toml` が変わったら 2 本（`origin/main` との merge-base からの差 ＋ 未追跡）。本リポジトリの実測で 13 本 ・約 44 秒。
- 結果ファイル `tmp/stop-checks-result.md`（追跡しない）: 時刻 ・ブランチ ・HEAD の SHA ・dirty ・コマンドごとの EXIT と「結果:」の行 ・フックの発火の件数。
- 赤（EXIT が 0 ・2 ・124 でない）: **手元の仕事があるとき**（dirty か、上流より先のコミットがある）だけ exit 2 で差し戻す。手元の仕事が無い赤（読み取りだけのセッションが赤の HEAD の上にいる）は systemMessage だけ（レビュー 中-5）。**打ち切り＝1 つの停止の連鎖の中で連続 3 回**（`stop_hook_active=false` の新しいターンは 1 から数え直す＝レビュー 高-1）。緑で回数を 0 に。EXIT=2 ・時間切れは「未実行」と書いて止めない。全体の予算 150 秒。最初に「実行中」の行を書く（中断したときに前回の結果が残って見えない）。
- `--self-test`: 合格（24 件＝差し戻し ・打ち切りと JSON ・新しいターンの数え直し 4 回 ・手元の仕事の有無 ・WEB ・MIG の選び方 ・`|` のエスケープ ・全体の予算 ・武装中 ・結果ファイル）。

**`.claude/settings.json` の差分（開発者が当てる。実物の書式＝1 要素 1 行に合わせた＝レビュー 低-2）**——`hooks.Stop` の配列の `stop-test.sh` の要素の直後に 1 要素:

```diff
       "Stop": [
         {
           "hooks": [
             { "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/stop-test.sh\"", "timeout": 300 }
           ]
         },
+        {
+          "hooks": [
+            { "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/stop-checks.sh\"", "timeout": 180 }
+          ]
+        },
         {
           "hooks": [
             { "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/notify-bell.sh\"", "timeout": 5 }
```

（timeout 180 秒に対し、フックの中の全体の予算は 150 秒＝`STOP_CHECKS_BUDGET`。超えた分は「未実行（時間切れ）」と書いて止めない。説明の配列 `_hooks_doc` 等に 1 行足すかは開発者の流儀に合わせてください。）

**本セッションでの実走**（登録前に、フックへ入力を直に渡して回した）:

```
# 停止時の検査の結果（.claude/hooks/stop-checks.sh が書いた）
- ブランチ: `claude/inspiring-johnson-lmy3yw` ／ HEAD: `7906feedbf2dc802c107734a9203be4cc5e16a95` ／ 作業ツリー: 未コミットの変更あり
- 結果: **緑**（検査 13 本。未実行: なし）
| `bash scripts/check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-md-emphasis.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-progress-log-index.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-doc-refs.sh` | 0 | 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧) |
| `bash scripts/check-code-doc-refs.sh` | 0 | 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧) |
| `bash scripts/check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-completion-report-md-emphasis.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-go-test-count1.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-public-snapshot.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-import-order.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-enum-sync.sh` | 0 | 結果: ベースラインどおり(増加なし) |
| `bash scripts/check-browser-storage-keys.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-ui-japanese-literals.sh` | 0 | 結果: 違反なし |
```

（最終の HEAD での結果は §E に貼る。）

### #5 レビュー役のサブエージェント（T2）

- 新規 `.claude/agents/tacpendium-reviewer.md`: **`tools: Read, Grep, Glob, Bash`**（Write ・Edit ・NotebookEdit ・Agent を持たない）。本文は道具で守れない残り（Bash は読み取りだけ ・優先度の較正 ・出力の型 ・報告書は最後のメッセージで全文を返す）。
- `/ipf`（`implement_plan_full.md`）Phase B に `<!-- REVIEWER-AGENT -->` の節: `subagent_type: "tacpendium-reviewer"` で起動（使えなければ従来の general-purpose。どちらかを完了報告に書く）／ **起動の前後で `{ git rev-parse HEAD; git status --porcelain; git diff HEAD; 未追跡の sha256; } | sha256sum` を比べ、変わっていたら止める**（HEAD の移動 ・ステージ済み ・未追跡の中身も見る＝レビュー 中-4）／ general-purpose のときは `tmp/review-before.status` との差が報告書 1 行の追加だけかを見る ／ 報告書は親が保存する。
- **注意**: 指紋のコマンド（`git rev-parse` ・`xargs` ・`sha256sum` の複合）は `/ipf` の `allowed-tools` に入っていないため、初回は許可を問われうる。`allowed-tools` を広げるかは開発者の判断（本束では広げていない）。
- `review_plan.md`（別チャットの手動レビュー）は道具の制限を持たない形のまま（#7 の直しだけ）。

### #6 フックの発火の記録（T3）

新規 `.claude/hooks/fire-log.sh`（関数 `hook_fire_log`。`tmp/hook-fires.log` へ「時刻 ・フック ・理由の先頭 160 文字 ・コマンドの先頭 120 文字」の TSV 1 行。**文字単位で切り、改行は ⏎**＝UTF-8 を壊さない（レビュー 中-1）。書けなくても黙って続ける。`--self-test` 合格 5 件）。各ガードは `. fire-log.sh 2>/dev/null || true` ＋ `declare -F … || hook_fire_log() { :; }` の形で読む＝**fire-log.sh が壊れていてもガードの判定は変わらない**（レビュー 中-2。自己検査に壊れた source の対照）。呼ぶのは**止める経路の exit 2 の直前だけ**: `pre-push-guard` ・`git-integrate-guard` ・`git-switch-guard` ・`design-desk-guard`（`block()` と前提崩れ。自己検査では `HOOK_FIRE_LOG_DISABLE=1`）・`merge-state-check` ・`stop-checks`。`decide` には手を入れていない。

**許す形 ・止める形は 1 つも変えていない**——直す前と後の `--self-test` の出力の `diff` は全フックで 0 行:

```
pre-push-guard       前: 合格(通すべき 12 件・塞ぐべき 43 件)  後: 同じ  diff_lines=0
git-integrate-guard  前: 合格(通すべき 11 件・塞ぐべき 21 件)  後: 同じ  diff_lines=0
git-switch-guard     前: 合格(通すべき 12 件・塞ぐべき 66 件)  後: 同じ  diff_lines=0
design-desk-guard    前: 合格(通すべき 12 件・塞ぐべき 17 件)  後: 同じ  diff_lines=0
merge-state-check    前: 合格(陰性 3 件・陽性 1 件)            後: 同じ  diff_lines=0
```

限界＝クラウドのコンテナでは `tmp/` がセッションと一緒に消える ⇒ 件数は #4 の結果ファイルに載り、完了報告に貼られて残る。

---

## C. 運用の小さな直し

- **#7 `/ipf` の確認（C2）**: `implement_plan_full.md` ・`implement_plan.md` ・`review_plan.md` ・`research_plan.md` のステップ3-1「候補が1件」を「**確認を求めず、解決した指示書を 1 行出して進む**」へ。0 件（停止）・複数件（選択）・ステップ3-2（実施済み ・レビュー済みの安全網の問い）は今のまま。`ipf.md` と `*_wt` 5 本は本体へ委譲するだけなので変更なし。**`incorporate_plan.md` は直していない**——その「候補が1件のみ」は、導出したレビュー結果のパスが無かったときの**あいまいな代替**であり、C2（指示書が前方一致で 1 件に当たった）とは性質が違うため。
- **#8「Plan Mode：不要」（H3）**: `implement_plan_full.md` Phase A 4 ・`implement_plan.md` 手順 4 に例外を足した——指示書の冒頭の表の `Plan Mode` の行が「不要」の 1 語のときだけ承認を待たずに進む。**「不要」でも残るもの**＝`AGENTS.md` §9 の Plan Mode 必須の性質（スキーマ ・API 契約 ・データ移行 ・全体に影響するリファクタリング）に当たる変更は承認を待つ ／ 指示書の撤退条件（§9.3 等）／ 重要な未決事項で止まる規則 ／ `AGENTS.md` §8 ・§10（レビュー 中-3）。「唯一の入口ゲート」の注記と手順 5 も例外の読み方に合わせた（低-7）。書き方の正本は設計卓の playbook（本束の後に設計卓が足す）。
- **#9 `archive-resolved.sh` の自己検査**: 合成の board §3 に `| **D-02** |`（退避）・`| **D-98** |`（残す）、§9 に `| **v2.10.0** |`（退避）・`| **v2.60.0** |`（残す）、registry §4 に `| **v1.6.0** |` を足して件数を更新し、§3 を閾値つきで apply する回を 1 つ足した（太字の行が実際に動く ・索引の行が `**D-1〜D-2**（2 行）は` の形）。
- **#10 `make e2e-only`**: `P` に `|` があれば止めて「複数は空白で区切る」と出す（`$(findstring |,$(P))` を**前提の `ensure-web-deps` より前**＝読み込みの段の `$(error)` で判定。レビュー 低-5。ほかのターゲットには効かない）。usage ・Makefile のコメント ・`rules-commands-and-env.md` の例に `P="m54-01 m47-04"` を足した。
- **#11 `CHANGE-008`**: `internal/api/combo/dto.go:149` ・`web/src/features/combo/types.ts:338` のコメントを `M1-03(PATCH のゲージ欄の欠落の直し):` へ（**コメントだけ**）。`check-code-doc-refs.sh` の `BASELINE[CHANGE]` 2→0 と実測コメント。
- **#12 揺れる golden**: 原因＝`punish-dash-lead-drive-impact` は fillBasic の後に入力が変わらず、残りの場面が 300ms のデバウンスより速く終わる前提で取られていた。golden の全シナリオを走査し、**realtime の `check-duplicate` はすべて「重複検知のデバウンスを待つ」の場面（と保存）にしか無い**ことを確かめた ⇒ `ComboEditor.golden.test.tsx` で**遅延 300ms の timer だけを預かり、`waitDebounce()` で走らせる**時計にした（`vi.stubGlobal` の `setTimeout` ・`clearTimeout`。ほかの遅延は本物へ）。**golden の JSON は 1 バイトも変えていない**。

---

## D. Codex への同期（`AGENTS.md` §13）

`/sync_codex_config to-codex` は**今は要らない**と判断した（回していない）。**settings の登録の後も Codex の Stop へは足さない**（2026-11-16 開発者の了承。理由と再開の条件は §H の `stop-checks-settings-apply`）:
- `.claude/settings.json` を変えていない ⇒ `.codex/hooks.json` が写すイベント ・スクリプトの対応は変わらない。**開発者が §B #4 の差分を当てたら、そのとき `to-codex` を回して Stop に `stop-checks.sh` を足すか決める**（Codex の Stop は `merge-state-check.sh` ・`notify-bell.sh` を呼んでいる）。
- ガード 5 本は `.codex/hooks.json` が同じスクリプトを呼ぶ ⇒ 発火の記録は Codex でも働く（`CLAUDE_PROJECT_DIR` を渡しているため `tmp/` の場所も同じ）。
- 製造 Skill は `.claude/commands/*.md` を読んで従う委譲型 ⇒ #7 ・#8 の直しはそのまま届く。`.claude/agents/` は Codex が読まない（エージェントの本文に明記。Codex は `review_plan.md` に従う）。

---

## E. テスト

### E.1 常設の検査（`check-artifact-integrity.sh` を最初に）

レビューの取り込み（`632e24c`）と progress-log の索引の行を足した後の作業ツリーで、全数と自己検査を回した。release 系 3 本の EXIT=2 は前提（`dist/release`）の不在で、本束の前から同じ。

```
## check-*.sh
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0 :: 結果: 違反なし
check-browser-storage-keys.sh EXIT=0 :: 結果: 違反なし
check-change-number-sync.sh EXIT=0 :: 結果: 一致
check-code-doc-refs.sh EXIT=0 :: 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--
check-completion-report-md-emphasis.sh EXIT=0 :: 結果: 違反なし
check-derived-docs.sh EXIT=0 :: 
check-dist-readme.sh EXIT=0 :: 
check-doc-inventory.sh EXIT=0 :: 結果: 型に無いファイルなし
check-doc-refs.sh EXIT=0 :: 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
check-enum-sync.sh EXIT=0 :: 結果: ベースラインどおり(増加なし)
check-followup-backlog.sh EXIT=0 :: 
check-go-test-count1.sh EXIT=0 :: 結果: 違反なし
check-import-order.sh EXIT=0 :: 結果: 違反なし
check-instruction-format.sh EXIT=0 :: 結果: 違反なし
check-manual-images.sh EXIT=0 :: 
check-md-emphasis.sh EXIT=0 :: 結果: 違反なし
check-migration-license.sh EXIT=0 :: 結果: 違反なし
check-playbook-index.sh EXIT=0 :: 結果: 違反なし
check-progress-log-index.sh EXIT=0 :: 結果: 違反なし
check-public-snapshot.sh EXIT=0 :: 結果: 違反なし
check-release-archive.sh EXIT=2 :: 
check-release-extraneous.sh EXIT=2 :: 
check-release-version.sh EXIT=2 :: 
check-stop-discipline.sh EXIT=0 :: 結果: 違反なし
check-third-party-attribution.sh EXIT=0 :: 結果: 違反なし
check-ui-japanese-literals.sh EXIT=0 :: 結果: 違反なし
## self-tests
pre-push-guard: 自己検査: 合格(通すべき 12 件・塞ぐべき 43 件の判定が期待どおり) EXIT=0
git-integrate-guard: 自己検査: 合格(通すべき 11 件・塞ぐべき 21 件の判定が期待どおり) EXIT=0
git-switch-guard: 自己検査: 合格(通すべき 12 件・塞ぐべき 66 件の判定が期待どおり) EXIT=0
design-desk-guard: 自己検査: 合格(通すべき 12 件・塞ぐべき 17 件の判定が期待どおり) EXIT=0
merge-state-check: 自己検査: 合格(陰性 3 件・陽性 1 件の判定が期待どおり) EXIT=0
stop-checks: 自己検査: 合格(差し戻し ・打ち切り ・数え直し ・手元の仕事 ・選び方 ・予算 ・結果ファイルの判定が期待どおり) EXIT=0
fire-log: 自己検査: 合格(UTF-8 ・1 行 ・文字単位 ・無効化 ・壊れた source の 5 件) EXIT=0
archive-resolved: 自己検査: 合格(陽性は赤・陰性は緑)
code-doc-refs: 自己検査: 合格(陽性は赤・陰性は緑)
```

**Stop フックの結果ファイル**（同じ作業ツリーで `stop-checks.sh` に入力を直に渡して回した。settings は未登録）:

# 停止時の検査の結果（.claude/hooks/stop-checks.sh が書いた）

- 時刻: 2026-11-16T06:17:04Z（所要 25 秒）
- ブランチ: `claude/inspiring-johnson-lmy3yw` ／ HEAD: `632e24ca1e98e758127211a902e55b7d7b7ac7ca` ／ 作業ツリー: 未コミットの変更あり ／ 手元の仕事: あり
- 結果: **緑**（検査 13 本。未実行: なし）
- フックの発火（tmp/hook-fires.log の行数）: 9

| コマンド | EXIT | 件数・結果の行 |
|---|---|---|
| `bash scripts/check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-md-emphasis.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-progress-log-index.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-doc-refs.sh` | 0 | 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧) |
| `bash scripts/check-code-doc-refs.sh` | 0 | 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧) |
| `bash scripts/check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-completion-report-md-emphasis.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-go-test-count1.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-public-snapshot.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-import-order.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-enum-sync.sh` | 0 | 結果: ベースラインどおり(増加なし) |
| `bash scripts/check-browser-storage-keys.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-ui-japanese-literals.sh` | 0 | 結果: 違反なし |


### E.2 段 (ii)

```
go test -count=1 ./...              EXIT=0  ok 72 パッケージ ・FAIL 0   (HEAD 7906fee の作業ツリー。以降のコミットは Go のファイルに触れていない)
go test -count=1 -tags=debug ./...  EXIT=0  ok 73 パッケージ ・FAIL 0
cd web && pnpm test --run           EXIT=0  Test Files 321 passed (321) ・Tests 4731 passed (4731)   (HEAD caf1121)
```

レビューの取り込みの後に web で変わったのは `ComboEditor.golden.test.tsx` のコメント 2 行だけ ⇒ 同ファイルを回し直した＝`Tests 76 passed (76)`。`cd web && pnpm run lint`（`tsc --noEmit`）EXIT=0。

E2E は回していない——本束は画面に触れない（prod の差分はコメント 2 行だけ）:

```
$ git diff --stat 3decd02 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/
 internal/api/combo/dto.go                          |  2 +-      ← コメント 1 行
 .../combo/components/ComboEditor.golden.test.tsx   | 37 ++++++++++++++++++++--   ← テストだけ
 web/src/features/combo/types.ts                    |  2 +-      ← コメント 1 行
```

画面 ・API の振る舞いに触れる差分は無い（prod はコメント 2 行だけ）。

### E.3 破壊確認（すべて戻した）

- **#4**: `docs/process/rules-machine-checks.md` の末尾へ指す先の無いパスの行を一時に足し、フックを回した → `stop-checks: 赤の検査があります: scripts/check-doc-refs.sh。…(差し戻し 1/3 回目)` ・**rc=2** ・結果ファイル `| bash scripts/check-doc-refs.sh | 1 | 結果: dead reference 1 件 |` ・状態 `… red 1`。行を外して回し直す → **rc=0** ・状態 `… green 0`。`git diff --stat -- docs/process/rules-machine-checks.md` は空。
- **#6**: 止める形を 3 つ（`push origin main` ・`fetch origin +main:main` ・`switch main`）フックへ直に渡す → rc=2 ・**`tmp/hook-fires.log` が 4 → 7 行**（各 1 行）。許す形（`status`）は rc=0 で行は増えない。**加えて本セッションの実際の操作で、生きているフックが自分の発火を記録した**（試験のコマンドの文字列に語が入っていたため `pre-push-guard` ・`git-switch-guard` が本物に止め、それぞれ 1 行を書いた）。
  ```
  2026-11-16T05:46:56Z	pre-push-guard	許可形でない push	git push origin main
  2026-11-16T05:46:56Z	git-integrate-guard	許可される取り込みは次の単一形のみです: …	git fetch origin +main:main
  2026-11-16T05:46:57Z	git-switch-guard	許可される switch は「git switch -c claude/<名前>」の単一形のみです…	git switch main
  ```
- **#9**: 直す前（`bd60a80^`）の正規表現 `^\|\s*D-(\d+)\s*\|` ・`^\|\s*(\d+\.\d+\.\d+)\s*\|` と索引の型 `**D-a〜D-b（N 行）**は` へ戻した一時のコピーで自己検査:
  ```
  NG  board の退避件数が 2 でなく 1(太字の裁定の行 | **D-xxx** | を読めていない?)
  NG  board §9 の退避件数が 3 でなく 2(太字 ・v 付きの版の行 | **v2.xxx** | を読めていない?)
  NG  registry の退避件数が 3 でなく 2(太字 ・v 付きの版の行を読めていない?)
  NG  太字の裁定の行の退避がおかしい(| **D-xxx** | を読めていない?)
  NG  太字 ・v 付きの版の行の退避がおかしい
  NG  §3 の索引の行の強調の型が違う(**D-a〜D-b（N 行）**は は閉じない強調になる)
  NG  §9 の索引の行の強調の型が違う
  自己検査: 不合格
  ```
  今の版では `自己検査: 合格(陽性は赤・陰性は緑)`。
- **#12**: 「遅い機械」を決定的に作るため、`punish-dash-lead-drive-impact` の 3 つ目の場面の中に `act` で包んだ 400ms の待ちを一時に入れた。**直す前の形**＝同ファイルの全数で `× punish-dash-lead-drive-impact`（`Tests 1 failed | 75 passed`）・差分は 6 サブで観測された事象そのもの（その場面の `effects` に `"url": "/api/combos/check-duplicate"` が 1 件増える）。**直した後**（待ちを入れたまま）＝`Tests 76 passed (76)`。待ちを外して同ファイルを 5 回＝すべて `76 passed`。
  負荷の下の全数（`vitest run --maxWorkers=8`。4 コアに 8 並列）3 回:
  ```
  run1 EXIT=1  Test Files 2 failed | 319 passed (321)  Tests 7 failed | 4724 passed (4731)
  run2 EXIT=1  Test Files 2 failed | 319 passed (321)  Tests 3 failed | 4728 passed (4731)
  run3 EXIT=1  Test Files 2 failed | 319 passed (321)  Tests 7 failed | 4724 passed (4731)
  ```
  **3 回とも `ComboEditor.golden.test.tsx` は緑**（失敗の一覧に 0 回）。赤はすべて `ComboListPage.inline-edit.test.tsx` ・`ComboListPage.pagination.test.tsx` の 5 秒の時間切れ（本束の範囲外。§H の原稿）。レビューも同じ形で 1 回回し、golden は緑だった。
- **高-1（レビューの取り込み）**: 直す前の `stop-checks.sh` と今の版に、「新しいターン（`stop_hook_active=false`）の赤の停止を 4 回」与えた:
  ```
  old: 新しいターンの赤 4 回の exit = 2 2 2 0     ← 4 回目のターンで差し戻さなくなる(ターンをまたいで数えていた)
  new: 新しいターンの赤 4 回の exit = 2 2 2 2
  ```
- **#9 は取り込みの後にもう一度**（`v2.12.0` の行を足した後の版で）旧の正規表現へ戻したコピーを回し、上と同じ 7 件の NG ・不合格になることを確かめた。

最後の `git status --short`（破壊確認をすべて戻した後・本報告をコミットする前）＝本報告 ・レビュー報告 ・progress-log の 3 行だけ（いずれも ` M`。`tmp/` は追跡されない）。

---

## F. レビューと取り込み

- レビュー報告: [20261115-improvement-lane-bundle-8b-review.md](20261115-improvement-lane-bundle-8b-review.md)。**fresh の general-purpose** で起動した（`tacpendium-reviewer` は本束で足した定義で、本セッションには読み込まれていなかった）。報告書はサブエージェントが最後のメッセージで返し、親が保存した（新しい Phase B の手順を先取り）。起動の前後の指紋は同じ（作業ツリー clean）。
- 指摘: **高 1 ・中 8 ・低 10。すべて採用**（「高」の不採用は 0 件）。取り込みは `632e24c` ＋ progress-log の索引の行（中-6）。採否と理由はレビュー報告の末尾「取り込み結果」。
- 再レビューは回していない（往復 1 回）。

---

## G. `git diff --stat`（起点 `3decd02`）

```
 .claude/agents/tacpendium-reviewer.md              |  51 +++++
 .claude/commands/implement_plan.md                 |   7 +-
 .claude/commands/implement_plan_full.md            |  36 ++-
 .claude/commands/implement_plan_full_wt.md         |   2 +-
 .claude/commands/research_plan.md                  |   8 +-
 .claude/commands/review_plan.md                    |   8 +-
 .claude/hooks/design-desk-guard.sh                 |   7 +
 .claude/hooks/fire-log.sh                          |  61 +++++
 .claude/hooks/git-integrate-guard.sh               |   4 +
 .claude/hooks/git-switch-guard.sh                  |   4 +
 .claude/hooks/merge-state-check.sh                 |   8 +-
 .claude/hooks/pre-push-guard.sh                    |   4 +
 .claude/hooks/stop-checks.sh                       | 237 ++++++++++++++++++++
 Makefile                                           |  12 +
 docs/process/20261004-process-review-cadence.md    |  18 +-
 docs/process/rules-commands-and-env.md             |   2 +
 ...improvement-lane-bundle-8b-completion-report.md | (本報告)
 .../20261115-improvement-lane-bundle-8b-review.md  |  76 +++++++
 docs/progress/progress-log.md                      |   6 +
 internal/api/combo/dto.go                          |   2 +-
 scripts/archive-resolved.sh                        |  65 +++++-
 scripts/check-code-doc-refs.sh                     |   4 +-
 .../combo/components/ComboEditor.golden.test.tsx   |  37 +++-
 web/src/features/combo/types.ts                    |   2 +-
```

新規のファイル（`tacpendium-reviewer.md` ・`fire-log.sh` ・`stop-checks.sh` ・本報告 ・レビュー報告）は追加だけで deletions 0。0 行であるべき面: `docs/process/parallel-board.md` 0 ／ `docs/handover/followup-backlog.md` 0 ／ `docs/design/` 0 ／ `migrations/` 0 ／ `go.mod` 0 ／ `web/package.json` 0。

`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`migrations/` ・`go.mod` ・`web/package.json` は 0 行。`internal/` ・`web/src` の prod はコメント 2 行だけ。

---

## H. 申し送り（followup の原稿。設計卓が畳む）

| ID（案） | 内容 | 宛先 | 状態 |
|---|---|---|---|
| `stop-checks-settings-apply` | `stop-checks.sh` を `.claude/settings.json` の Stop に登録する（本報告 §B #4 の差分）。**【2026-11-16】開発者が当てて実機で確認し、push した**（緑 ・13 本 EXIT=0 ・HEAD 一致）。**`.codex/hooks.json` へは足さない（見送り。2026-11-16 開発者の了承）**。理由は 2 つ: (1) **Codex で止まらなくなる恐れ**——打ち切りの回数は Stop の入力の `stop_hook_active=true` で「同じ停止の連鎖の何回目か」を数え、`false` なら 1 から数え直す（レビュー 高-1 の直し）。Codex が Stop の入力に `stop_hook_active` を渡すか、exit 2 を差し戻しとして扱うかは確かめていない。渡さなければ回数が毎回 1 に戻り、赤のあいだ無限に差し戻す。(2) **今の Codex の使い方では得るものが少ない**——Codex は抜き打ちのレビューと雑務が主で実装はほぼしていない（監査 C7）。読み取りだけの作業は手元の仕事が無く赤でも差し戻さないため、止まるたびに 25〜45 秒の検査を回すだけになる。**再開の条件**＝Codex に再び実装させるとき。そのとき Codex の Stop の入力（`stop_hook_active` の有無）と exit 2 の扱いを実測してから `/sync_codex_config to-codex` で足す | 開発者（Codex の再開時） | settings は済み ・Codex は見送り |
| `checks-ci-one-stage` | 呼ばれない検査のうち CI に向く 8 本（code-doc-refs ・doc-refs ・public-snapshot ・import-order ・browser-storage-keys ・ui-japanese-literals ・migration-license ・third-party-attribution）を `pr-checks.yml` の 1 段で回すか（監査 C8 の推し。本束は推しまで） | 改善レーン（束 8a の後） | 未着手 |
| `old-kit-commands-delete-candidates` | `old/next_milestone_kit` ・`old/resume_milestone_kit` の削除の候補（引く側＝コマンド ・`check-derived-docs.sh` ・`generate-template-zip.sh` の書き換えが先） | 開発者 | 候補 |
| `playbook-plan-mode-not-required` | 指示書のテンプレートに「Plan Mode：不要」の書き方（コマンドは「不要」の 1 語を読む）。**括弧の注記を付けない**——既存の指示書 3 本は「**不要**（read-only・judgement-free）」の形で、1 語の判定に当たらない（安全側に倒れて承認を待つ。レビュー 低-8）。§9 の性質に当たる変更は「不要」でも承認を待つことも書く | 設計卓 | 未着手（投入プロンプトの補足どおり） |
| `combolistpage-tests-timeout-under-load` | `vitest run --maxWorkers=8`（4 コアに 8 並列）で `ComboListPage.inline-edit.test.tsx` ・`ComboListPage.pagination.test.tsx` の 3〜7 本が 5 秒の既定のタイムアウトで赤（既定の並列では緑）。本束の範囲外（観測だけ） | 改善レーン（テストの安定化） | 観測 |
| `reviewer-agent-first-use` | `tacpendium-reviewer` を最初に使うサブで、frontmatter の `tools` が効いている（Write を呼べない）ことと指紋の比較を確かめて報告に書く | 次の製造サブ | 未着手 |

閉じてよい followup（本束で直した）: `archive-resolved-bold-rows-self-test` ・`makefile-e2e-only-multi-spec-pipe` ・`code-comments-cite-retired-change-008` ・`code-comment-change-008-dangling`（同じ事象の別の行＝followup 3125 行。レビュー 中-7）・`comboeditor-golden-dash-lead-impact-flaky` ・`combo-editor-golden-flaky-under-load` ・`combo-editor-golden-realtime-duplicate-flake`、`process-audit-defer-list` のうち C2 ・H3。

## ■ 併せて更新が要るもの

- `docs/progress/progress-log.md` の索引の行——**追記した**（`check-progress-log-index.sh` EXIT=0、§E.1）
- `docs/process/rules-machine-checks.md` へ `stop-checks.sh` の 1 行を足すか——**settings に登録されてから**（未登録の間に「回る」と書くと誤る）。本束では足していない
- `docs/human-notes/custom-commands.md`: コマンドの増減なし ⇒ なし

*以上。*
