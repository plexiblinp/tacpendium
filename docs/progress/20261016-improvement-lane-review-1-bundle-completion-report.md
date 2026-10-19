# 改善レーン 見直し 1 回目の束 — 完了報告

| 項目 | 内容 |
|---|---|
| 種別 | 改善レーンの束（非武装・1 手番。設計卓ではない） |
| 実施日 | 2026-10-16 |
| 投入プロンプト | `docs/handover/session-prompts/20261016-improvement-lane-review-1-bundle.md` |
| 源泉 | `docs/progress/20261012-process-review-1-completion-report.md`（プロセス見直し 1 回目。下の番号はその報告の番号） |
| 起点 | `fb31d38`（detached HEAD。`origin/main` と同じ） |
| ブランチ | `claude/improvement-lane-review-1-bundle`（開発者の許可を得て `git branch` で名前だけ付けた。切り替えていない） |
| 出力 | 本報告 ・`docs/progress/progress-log.md` の索引 1 件 ・各項目の直し（§1）・settings とフックの原稿（§2。当てていない） |

---

## 0. 前提の確認

```
$ git branch --show-current
（空＝detached HEAD）
```

空だったため開発者へ「claude/ ブランチがありません。`claude/improvement-lane-review-1-bundle` を作ってよいですか」と聞き、許可を得て `git branch claude/improvement-lane-review-1-bundle` を打った（`remote-ops.md` §6.1.1）。push の前には毎回 `git branch -f claude/improvement-lane-review-1-bundle HEAD` を別の呼び出しで打つ。

```
$ bash scripts/check-artifact-integrity.sh
  検査 28 件 / ALLOW 除外 1 件
結果: 違反なし
```

---

## 1. 項目ごとの結果

### 1.1 #1 — 1-1 ・1-2（最優先の 2 件）

| 番号 | 直したところ | 内容 |
|---|---|---|
| 1-2 | `web/CLAUDE.md` §3 | 「`playwright.config.ts` はまだどの経路でも型検査されない」を、実態どおり「`pnpm typecheck:e2e` が型検査する（`web/e2e/tsconfig.json` の include に `../playwright.config.ts`＝束 3 ・`47e19fa`）」へ。設定を直したら同コマンドを回す、の 1 文を足した |
| 1-1 | `AGENTS.md` §1 | 「フェーズ3」と `phase3-overview.md` を外し、**フェーズ名は書かない**と明記。構成の正本 `docs/instructions/phase5-overview.md` と、現在地の正本 `docs/progress/progress-summary.md`（既存の行）へのポインタだけにした |

### 1.2 #2 — 1-3 〜 1-5 ・1-7 〜 1-12 ・1-6

| 番号 | 直したところ | 内容 |
|---|---|---|
| 1-3 | `AGENTS.md` 冒頭 | 「754 箇所 / 293 ファイル」→「数百箇所」（数は書かない旨を括弧で）。**同じ数を写していた `rules-machine-checks.md` ・`rules-commands-and-env.md` ・`rules-dependency-policy.md` の冒頭表も「数百箇所」へ**（後の 2 本は版を 1.1.1 ・1.3.1 へ） |
| 1-4 ・1-5 | `AGENTS.md` §3 の木 | `docs/postmortem/` を外し `human-notes/`（反省資料は `archive/postmortem/`）へ。`process` ・`audits` ・`legal` ・`usermanual` ・`cmd/seedgen` と `cmd/genicon` ・`character_data` ・`scripts` ・`.github/workflows` を足し、「M1 で作成」を外した。並びの崩れ（`└──` の後の `└──`）も直した |
| 1-6 | `AGENTS.md` 冒頭 | 段 3 を「(3) 削除は保留（ISSUE が残る。解決が確かめられ次第、一本化する）」へ。**判定日は書いていない**。`CLAUDE.md` は 0 行 |
| 1-7 | `AGENTS.md` §9 | 「製造は取り込み系の git 操作も `mcp__*` もすべて `deny`」に「当時（2026-09-12）」と時点を付け、取り込み系は 2026-09-21 に allow へ移った（§7 ・`D-929`）・`mcp__*` は今も deny、を補った |
| 1-8 | `AGENTS.md` 冒頭 | 「設計・指示書作成担当 Claude(Web 版)」→「設計卓（2026-08-11 から Claude Code 上で動く）」 |
| 1-9 | `AGENTS.md` §10.Y の表 | 「（`CLAUDE.md` §9）」→「（`AGENTS.md` §9）」 |
| 1-10 | `AGENTS.md` §13 | 「追跡は followup `web-claude-md-codex-invisibility`」→ 解決済み＝`docs/handover/archive/followup-backlog-M20.md` の同名の行 |
| 1-11 | `web/CLAUDE.md` 冒頭 ・§1 | 「規約は root の `CLAUDE.md`」「恒久規則は root `CLAUDE.md` 側へ」「root `CLAUDE.md` §10.X」を `AGENTS.md` へ（4 か所）。移設元の記述は「当時の root CLAUDE.md」と時点を付けて残した |
| 1-12 | `web/CLAUDE.md` §1 台帳 #2 ・脚注 | 見込みの「フェーズ 3 以降」を「未定（実装の予定なし）」へ。**状態列「未実装」は変えていない**（`check-browser-storage-keys.sh` 緑） |

節番号 §1〜§12 は 1 つも変えていない（見出しの差分 0）。

### 1.3 #3 — 2-1 〜 2-7

- 2-1 〜 2-6: **settings の原稿**を §2 に置いた（当てていない。`.claude/settings.json` は 0 行）。原稿を当てた後の数は allow 92 → **65**（−27＝npm/npx/yarn 8 ・pnpm の重複 16 ・`tree` ・`column` ・`goimports` 3）、deny 70 のまま。JSON として読めることを `python3 json.loads` で確かめた。
- 2-7: `docs/process/deny-rules-inventory.md` の U-2 の「allow 側（89 件）」を**原稿を当てた後の数 65 件**へ直し、当てる前の実測 92 と内訳を括弧に書いた。

### 1.4 #4 — 3-1 ・3-2 ・3-3

- 3-1 ・3-2: **フックのコメントの原稿**を §2 に置いた（`notify-bell.sh` の「完全停止」の手順を `settings.json` と `.codex/hooks.json` の登録へ ／ `pre-push-guard.sh` ・`post-edit-check.sh` ・`stop-test.sh` の「CLAUDE.md §7 ・§10」を `AGENTS.md` へ。`pre-push-guard.sh` は出力メッセージの中の 1 か所も）。4 本とも `bash -n` 合格。
- 3-3: `docs/human-notes/custom-commands.md` の品質フック節を直した＝「唯一のブロック型フック」を外し、冒頭に**ブロックするフックは 4 本**（`pre-push-guard` ・`git-integrate-guard` ・`design-desk-guard` ・`merge-state-check`）と書いた ／ `git-integrate-guard` ・`design-desk-guard` ・SessionStart ・Stop 第 3 ブロックの行を足した ／ PostToolUse の対象に `docs/progress/*.md` を足し、留意点の「`.md` 編集は対象外」を「`docs/progress/*.md` 以外の `.md`」へ。
- **行の固定の確認**: `check-artifact-integrity.sh` の `"docs/human-notes/custom-commands.md :: 68 :: "` は「68 行目」ではなく **行数の床** である（68 行以上）（同スクリプトの表は `パス :: 最小行数 :: 見出し`）。直した後は 174 行（直す前 171）。integrity 緑。

### 1.5 #5 — 4-1 ・4-2 ・4-3

- 4-1: `.claude/commands/next_milestone_kit.md` を `.claude/commands/old/next_milestone_kit.md` へ移した（`mv`。git 上は rename）。frontmatter の description の頭に【old/ へ退避・現役ではない】、本文の冒頭に退避の理由 ・消さない理由（`next_phase_kit` が対で参照し変換規則の出典）・呼び出し名 `/old:next_milestone_kit` を置いた。直した参照＝`rules-work-map.md` の設計卓の行 ／ `custom-commands.md`（現役の並びから外し `old/` 節へ）／ `next_phase_kit.md`（2 か所）／ `docs/human-notes/phase-startup-kit/README.md` の表 ／ `scripts/generate-template-zip.sh` のコメント。**`/sync_command_catalog` の観点**＝`check-derived-docs.sh` の custom-commands の行が「**掲載差分 0**（実体 40 件）」。
- 4-2: `research_plan.md` のステップ 4 の導出値を `docs/progress/{ID}-report.md` へ（報告時の :201 は今 :223）。ステップ 3-3 の注記も合わせた。例の `docs/progress/M7-RESEARCH-04-report.md` は実在しないため、`check-doc-refs.sh` の ALLOW の例示行をこのパスへ付け替えた（旧パスの行は外した）。
- 4-3: `custom-commands.md` の :3（research_plan の出力先）・:30 と :33（「Web版Claude」→ 設計卓）・:170（`sync_codex_config` の正本は `AGENTS.md`。`AGENTS.md` を派生物の列から外した）。
- **Codex の同期**: `.claude/commands/` を変えた（`next_milestone_kit` の移動 ・`next_phase_kit` ・`research_plan` ・製造 CLI 5 本の入口）。`.agents/` ・`.codex/` を grep して `next_milestone_kit` と research_plan の出力先の写しは 0 件。製造 Skill への影響の有無は `/sync_codex_config --check` で開発者が確かめる（別の手番）。

### 1.6 #6 — 5-1 ・5-2 ・5-3

| 番号 | 検査 | 直したこと | 本番の出力 | 自己検査 |
|---|---|---|---|---|
| 5-1 | `check-md-emphasis.sh` | `BASELINE_BROKEN` 110 → **49**（実測「現在 49 行」。報告時の 50 から 1 行減っていた）。由来のコメントを 1 段足した | `OK  ベースラインどおり(増加なし)` | 合格 |
| 5-2 | `check-instruction-format.sh` | `VERSION_ALLOW` の 9 件を外して空に（9 件とも `phase3/` へ移り、直下しか見ない本検査では効いていなかった）。自己検査は `local -a VERSION_ALLOW=(合成の 1 件)` で ALLOW の仕組みを保つ | `結果: 違反なし` ／ `--list-allow` は表の見出しだけ | 合格（「ALLOW 表の既知不一致を除外できる」「ALLOW 表に無いファイルは除外しない」の 2 行とも OK） |
| 5-3 | `check-doc-refs.sh` | ALLOW の `web/src/constants/tag.ts` の 1 行を外した（4-2 に伴い research_plan の例示行を付け替え＝件数は 10 → 9） | `dead reference なし(例示 9 件は ALLOW 表で除外…)` | 合格 |

### 1.7 #7 — 5-4 ・5-5（既存の検査の結線）

- 5-4: `.github/workflows/release.yml` の「組んだものを一覧する」の直後（版の照合 ・SBOM ・attestation ・公開より前）に `Gate — 配布アーカイブに説明できないファイルが混入していないか` ＝ `bash scripts/check-release-extraneous.sh` を足した。**手元で実物を確かめた**＝`make build-all APP_VERSION=0.0.0-local` → `bash scripts/build-release-archives.sh` → 本検査で `結果: 誤混入なし(検査したアーカイブ: 3 本)`（各アーカイブ「★誤混入 0」）。同じ成果物で `check-release-version.sh 0.0.0-local` も OK。
- 5-5: `.github/workflows/pr-checks.yml` の `go vet + go build` job（gofmt の後）に `bash scripts/check-go-test-count1.sh` の step を足した。**この job を選んだ理由**＝`changes` の判定で飛ばない（docs だけの PR でも回る）・本検査は `AGENTS.md` ・手順書のコードフェンスも見るので docs だけの変更でも外れうる ・grep だけで Go も web も要らない。**`changes` job ・重い 3 job の `needs` と `if:` ・必須 check の job 名は 1 文字も変えていない**。
- 2 本とも `python3 yaml.safe_load` で読めることを確かめた。`rules-machine-checks.md` の 2 本の行に結線を書いた（1.5.0）。

### 1.8 #8 — 6-1 ・6-2 ・6-3（6-4 は触っていない）

- 6-1: `playbook-writing-instructions.md` §4.51 の契約台帳の `docs/process/m21-contract.md` の行に消し線と「失効（M21 のクローズまでが射程）・文書は `docs/process/archive/m21-contract.md`」。下の「実例（契約 F-1）」は失効の判定の実例として残した。
- 6-2: 同 §4.27 の「機械検査は無い」を「一部だけある」へ。`check-code-doc-refs.sh`（`M52-01`）が識別子の指す先の実在を見る ／ **本節の型（旧サブ名が指示書としては実在し、意味だけが写し先へ移った）は指す先が在るので拾えない ⇒ 実査項目は引き続き要る**、と書いた。
- 6-3: テンプレートの「§3.4 着手前確認」→ §3.3。`playbook-writing-instructions.md` 9 か所（§3 の骨格の 2 行は旧骨格の「§3.2 任意 / §3.3 参照不要」もテンプレートどおり「§3.2 参照不要」へ）・`playbook-common.md` 3 か所 ・索引 §6 の見出し。**M7-01 の「§3.4.10」（:1961）は過去の記録なので当時の番号のまま残した**。`DES-003` §3.4 ・ボード §3.4 は別物なので対象外。
- 索引 `design-instruction-playbook.md` を **3.3.1** へ（版の表に 1 行）。`check-playbook-index.sh` 緑。

### 1.9 #9 — 7-1 ・7-2（教訓の新しいバッチは入れていない）

- 7-1: `retrospective-digest-verify-and-report.md` の E-273 の項に「索引行の追記漏れの部分は機械化済み → mechanized」「一般則は本項のまま」を足し、`retrospective-digest-mechanized.md` に「2026-10-16 移し」の段落を新設して `E-273` の一部 → `post-edit-check.sh` を書いた（機械が見るのは索引行だけ、も明記）。
- 7-2: §3.4 → §3.3 を 3 ファイル（索引 :128 ・writing-instructions :139 ・mechanized :30）。
- digest は `/retrospective-digest-update` だけが編集する定め（mechanized の表）だが、本束の指定どおり手で直した。**その旨を索引の冒頭に【2026-10-16 追記】として 1 行残した**。integrity の見出し ・行数の床は緑。

### 1.10 #10 — 8-1 ・8-2 ・5-6（8-3 ・8-4 は残した）

| 番号 | 移す前 | 移した先 | 直したリンク |
|---|---|---|---|
| 8-1 | `docs/progress/M48-08-alias-collisions-report.md` | `docs/progress/20260927-M48-08-alias-collisions-report.md`（型＝日付つきの単発 報告。旧名がそのまま新名の後半に残るので、旧名で grep しても当たる） | `design-reports/20260927-m48-08-design-exceptions.md` の 3 か所（:103 は当時の観測なので旧名のまま、改名の注記を足した）／ `progress-log.md` の M48-08 の索引。報告本体の作成日の行に改名の注記 |
| 8-2 | `docs/process/20260929-release-notes-draft.md` | `docs/process/archive/20260929-release-notes-draft.md` | `design-reports` の m43-02（2 か所）・m43-06（1 か所）。本体の寿命の行の下に移した旨を 1 行 |
| 5-6 | `docs/progress/cleanup-report-20260607.md` ・`-20260627.md` | `docs/progress/phase1/` ・`docs/progress/phase2/`（フェーズ 1 完了 ・フェーズ 2 完了の手番の報告） | `check-doc-inventory.sh` の EXCEPT から 2 行を外した（残る `cleanup-report-20260922.md` の行は理由を自足する形へ） |

**直していないリンク（書き手が設計卓 ・`docs/design/` は禁止）**: `followup-backlog.md`（M48-08 の 3 か所）・`docs/design/04-notation-spec.md:765` ・`docs/instructions/M43-05-data-fixes-batch2-notation.md:12`。§4 に原稿を置いた。完了報告 ・レビュー報告の中の旧パス（検査の出力の写し等）は歴史記録として書き換えていない。`docs-map.md` は再生成で追従した（#16）。

`check-doc-inventory.sh`: `結果: 型に無いファイルなし`（着手時は 1 件）。自己検査合格。

### 1.11 #11 — 型 E の検査の新設（本束の新設はこの 1 本だけ）

`scripts/check-change-number-sync.sh` を足した。

| 写し | 読む所 | 今の値 |
|---|---|---|
| [R1] | registry §1 の最初の「次に採番するのは `N`」 | 269 |
| [R4] | registry §4 更新履歴の先頭行の「次は `N`」 | 269 |
| [B0] | ボード【採番の現在地】の「次に採番する CHANGE ＝ `N`」 | 269 |
| [B21] | ボード §2.1 の「次に採番するのは `N`」 | 269 |
| [R4v] | registry §4 先頭行の版 | 1.343.0 |
| [B0v] | ボード【採番の現在地】の CHANGE 行の「registry X.Y.Z」 | 1.343.0 |
| [B24] | ボード §2.4 の `change-number-registry` 行 | 1.343.0 |

- 各セルは「以下は前回…」より前（最新の値）だけを読む。**読めない写しも赤**（書式の変化に気づける）。番号が正しいかは見ず、写しどうしの一致だけを見る。
- `--self-test`: 合成の registry ・ボードで陰性 1（古い記述の値を読まないことを含む）・陽性 8（7 か所を 1 つずつずらす ＋ 読めない写し）。出力 `自己検査: 合格(陽性は赤・陰性は緑。陰性 1 / 陽性 8)`。`check-artifact-integrity.sh` が拾って「検査 29 件」。
- `rules-machine-checks.md` に行を足した（1.5.0）。`rules-work-map.md` の設計卓 CHANGE の行に「採番 ・版上げをしたら回す」。
- 型 C（`check-doc-refs.sh` の走査を広げる）は本束でやっていない（指定どおり）。

### 1.12 #12 — `session-start.sh` の警告の原稿

§2 の原稿のとおり。branch-guard 報告 §4 の案に合わせた——読むだけの `git branch --show-current` 1 回 ・`main` ・`master` ・空（detached）のときだけ stdout に 1 行 ・作業ツリーの外と `wt-*`（`$ROOT` の basename）では出さない ・既存 3 ステップより前 ・exit 0 は不変 ・冒頭の「出力はすべて stderr」に例外 1 つを書き足し。`settings.json` の `_hooks_comment` の SessionStart の説明にも同じ例外を足した（原稿の settings 側）。

**試した結果**（scratchpad のコピー。関数を取り出し、偽の `git` で枝を差し替えた）:

| 状況 | 出力 | 終了 |
|---|---|---|
| `main` ・`master` ・空 | `session-start: ★claude/ ブランチがありません（現在: main ／ master ／ detached HEAD）。…` の 1 行 | 0 |
| `claude/x` ・`feature` | なし | 0 |
| `$ROOT` が `wt-foo` | なし | 0 |
| 作業ツリーの外（`/tmp`） | なし | 0 |
| 実リポジトリ（今の detached HEAD） | 1 行 | 0 |
| 原稿のスクリプト全体を `CLAUDE_PROJECT_DIR=/home/user/combomgr` で実行 | stdout は上の 1 行だけ（stderr を捨てて確認） | 0 |

### 1.13 #13 — `DEVELOPMENT.md`

受入確認の手順 4 の必須 check の一覧に `go test (debug tag)` を足して 4 つにした（docs だけの PR では skipped＝成功扱いなのでマージは止まらない、を括弧に）。GitHub の設定は開発者の手番（§3）。

### 1.14 #14 — `remote-ops.md` §6 ・製造 CLI 5 本

- §6.1.1 の補い方を 3 行の表へ＝(1) 最初に 1 回 `git branch claude/<名前>` ／ (2) **push の前に毎回** `git branch -f claude/<名前> HEAD`（最初の push も含む）／ (3) 単一形の push。旧版の「追加のコミットの後」という条件を外した理由を注記に。
- 製造 CLI 5 本（`implement_plan` ・`implement_plan_full` ・`incorporate_plan` ・`research_plan` ・`review_plan`）の入口の手順 3 を同じ語に揃えた（5 本とも同一の文。直す前も同一だった）。
- `## 6.2` 〜 `## 6.4` を `###` へ、その下の `###` を `####` へ（コードフェンスの中は触っていない）。§7 ・§8 は `##` のまま。
- §6 の表のフック層の行に既知の穴を注記した。**実測**（`pre-push-guard.sh` へ JSON を食わせた）:

```
2 :: git push origin main
0 :: git -C . push origin main
0 :: git -c a=b push origin main
0 :: git --no-pager push origin main
```

- 版を v1.7.1 へ。

### 1.15 #15 — `internal/model/combo.go:48`（コメントだけ）

「`check-enum-sync.sh` は本ブロックを拾わない」→「拾うが、情報提供の (3b) としてだけ（2026-10-01 に接尾辞 Size|Stance を足した）。ベースラインにも終了コードにも入らない」。`bash scripts/check-enum-sync.sh` の出力に `OpponentSize*` 4 行が載ることで確かめた。「検査が緑は同期の担保にならない ・`KEY_MAPS` が見ている」は今も正しいので残した。`gofmt -l` 空 ・`go vet ./internal/model/` 合格。

### 1.16 #16 — 版 ・再生成 ・手順書 §3.4

- `docs/process/rules-work-map.md` を **1.2.0** へ。版の行に束 2 ・`M45-02` ・束 3 ・本束で規則の文書が変わったことと、本書で変えた 3 行（`web/` のその他に `playwright.config.ts` の `pnpm typecheck:e2e` ／ 設計卓 CHANGE に `check-change-number-sync.sh` ／ 設計卓 起動キットの `/next_milestone_kit`）を書いた。`M45-02` の `-count=1` ・`typecheck:e2e` は本文に反映済みだった。
- `docs/process/20261004-process-review-cadence.md` §3.4 の表へ `M45-02` `6239506` ・`M45-04` `4fdc2a6` ・`M45-05` `ea67bb2` の 3 行（値は見直し報告 §4.1 のまま。3 本とも `git log --first-parent main` に在る）と、2 回目の観測である旨の注記。
- `docs-map.md` ・`code-facts.md` の再生成: §5 の末尾に結果。

---

## 2. settings ・フックの原稿（開発者が当てる）

`.claude/settings.json` と `.claude/hooks/` 5 本の差分である。リポジトリのルートで当てる:

```
git apply <下の差分を保存したファイル>
```

本セッションで `git apply --check -v` を通した（起点 `fb31d38` のファイルに対して。6 ファイルとも `Checking patch … ` のみ）。当てた後に確かめること: `python3 -c 'import json;d=json.load(open(".claude/settings.json"));print(len(d["permissions"]["allow"]),len(d["permissions"]["deny"]))'` が `65 70` ／ `bash -n` が 5 本とも通る ／ `main` か detached で新しいセッションを起こし、最初の文脈に `session-start: ★claude/ ブランチがありません…` の 1 行が在る ／ `/sync_codex_config --check`（`.codex/rules` ・`.codex/hooks.json` の写しへの影響）。

```diff
diff -ruN a/.claude/hooks/notify-bell.sh b/.claude/hooks/notify-bell.sh
--- a/.claude/hooks/notify-bell.sh
+++ b/.claude/hooks/notify-bell.sh
@@ -5,7 +5,8 @@
 #
 #   一時オフ : CLAUDE_BELL=0 を環境変数に設定
 #   オフ     : touch .claude/.no-bell   （再開: rm .claude/.no-bell）
-#   完全停止 : settings.local.json から hooks ブロックを削除
+#   完全停止 : .claude/settings.json の Stop 第2ブロックと Notification ブロック(本フックの登録)を削除する。
+#              Codex 側は .codex/hooks.json の同じ登録を削除する(settings.local.json には登録が無い)
 set -uo pipefail   # -e は使わない: 何があっても完走して exit 0
 
 # --- 無効化スイッチ(いずれか該当で無音) ---
diff -ruN a/.claude/hooks/post-edit-check.sh b/.claude/hooks/post-edit-check.sh
--- a/.claude/hooks/post-edit-check.sh
+++ b/.claude/hooks/post-edit-check.sh
@@ -7,7 +7,7 @@
 # 指摘があれば additionalContext で Claude に通知。常に exit 0。
 # 注: フックはパーミッション層をバイパスして実行される。本スクリプトは読み取り系の
 #     検査のみで構成し、ソース改変・git 書込・ネットワークアクセスを行わない
-#     (CLAUDE.md §10 の趣旨に整合)。
+#     (AGENTS.md §10 の趣旨に整合)。
 set -uo pipefail
 ROOT="${CLAUDE_PROJECT_DIR:-$(pwd)}"
 input="$(cat)"
diff -ruN a/.claude/hooks/pre-push-guard.sh b/.claude/hooks/pre-push-guard.sh
--- a/.claude/hooks/pre-push-guard.sh
+++ b/.claude/hooks/pre-push-guard.sh
@@ -10,7 +10,7 @@
 # 判定: コマンドに git push を含まなければ許可(exit 0)。含む場合、
 #   「git push origin claude/<branch>」(単一ブランチ名・refspec/フラグ/複合コマンドなし)に
 #   完全一致するときのみ許可。それ以外は exit 2 でブロック。
-# 正本: docs/process/remote-ops.md §6 / CLAUDE.md §7・§10
+# 正本: docs/process/remote-ops.md §6 / AGENTS.md §7・§10
 set -euo pipefail
 
 input="$(cat)"
@@ -38,5 +38,5 @@
   exit 0
 fi
 
-echo "pre-push-guard: ブロックしました。許可される push は「git push origin claude/<ブランチ名>」の単一形のみです(refspec 形〔HEAD:xxx〕・フラグ・複合コマンド・claude/ 以外の宛先は不可)。それ以外のリモート反映は開発者が行います(CLAUDE.md §7/§10、docs/process/remote-ops.md §6)。" >&2
+echo "pre-push-guard: ブロックしました。許可される push は「git push origin claude/<ブランチ名>」の単一形のみです(refspec 形〔HEAD:xxx〕・フラグ・複合コマンド・claude/ 以外の宛先は不可)。それ以外のリモート反映は開発者が行います(AGENTS.md §7/§10、docs/process/remote-ops.md §6)。" >&2
 exit 2
diff -ruN a/.claude/hooks/session-start.sh b/.claude/hooks/session-start.sh
--- a/.claude/hooks/session-start.sh
+++ b/.claude/hooks/session-start.sh
@@ -17,6 +17,11 @@
 #
 # ★出力はすべて stderr へ出す(同 §4.2-3)。SessionStart の stdout は Claude の文脈へ注入されるため、
 #   毎セッション数行が積まれると本当に見るべき出力が埋もれる。何もしなければ 1 バイトも出さない。
+#   ★★例外は 1 つだけ＝warn_no_claude_branch(0 番目のステップ)。main ・master ・detached HEAD で起動したときに
+#   限り、stdout へ 1 行を出す。stderr は Claude の文脈に入らず(docs/process/remote-ops.md §5.2.2)、
+#   この 1 行はエージェントに気づかせることが目的だからである。claude/ ブランチ上では 1 バイトも出さない
+#   ＝§4.2-3 の狙い(毎回の行で埋もれさせない)は保てる(2026-10-16・改善レーン 見直し 1 回目の束 #12。
+#   案は docs/progress/20261013-improvement-lane-branch-guard-completion-report.md §4)。
 #
 # ★設計卓の武装セッション対策: scripts/design-desk-arm.sh は sparse-checkout で
 #   ALLOWED_ROOTS=(docs .claude scripts) 以外を作業ツリーから物理排除する。⇒ web/ が存在しない。
@@ -50,6 +55,28 @@
 }
 
 # ---------------------------------------------------------------------------
+# 0. claude/ ブランチが無いことの警告(★本スクリプトで唯一 stdout へ出す)
+#
+# ★git は読むだけ(`git branch --show-current` 1 回)。ref を作る ・切り替える等の書き込みはしない
+#   ＝フックは git に書き込まない方針(冒頭の復旧の注記と同じ)。timeout は不要(参照 1 回)。
+# ★出さない条件: 作業ツリーの外(git が失敗する)／ wt-* の worktree の中(ブランチは開発者が
+#   scripts/wt-new.sh で管理している)／ 上の 3 つ以外のブランチ(claude/ に限らない＝誤検出を避ける)。
+# ★環境整備の 3 ステップより前に置く＝それらが転けても、この 1 行は必ず出る。
+# ---------------------------------------------------------------------------
+warn_no_claude_branch() {
+  case "$(basename "$ROOT")" in wt-*) return 0 ;; esac
+  command -v git >/dev/null 2>&1 || return 0
+  local cur
+  cur="$(git -C "$ROOT" branch --show-current 2>/dev/null)" || return 0
+  case "$cur" in
+    main|master) ;;
+    "") cur="detached HEAD" ;;
+    *) return 0 ;;
+  esac
+  printf 'session-start: ★claude/ ブランチがありません（現在: %s）。作業を始める前に開発者へ「claude/<案> を作ってよいか」を聞いてください（docs/process/remote-ops.md §6.1.1）。\n' "$cur"
+}
+
+# ---------------------------------------------------------------------------
 # 1. markdown-it-py
 #
 # ★版を固定していない理由(2026-08-19 レビュー指摘 中-3)。
@@ -169,6 +196,7 @@
   fi
 }
 
+warn_no_claude_branch
 ensure_markdown_it
 ensure_govulncheck
 ensure_node_modules
diff -ruN a/.claude/hooks/stop-test.sh b/.claude/hooks/stop-test.sh
--- a/.claude/hooks/stop-test.sh
+++ b/.claude/hooks/stop-test.sh
@@ -10,7 +10,7 @@
 # 失敗しても exit 0。失敗時は systemMessage で開発者に警告。
 # 注: フックはパーミッション層をバイパスして実行される。本スクリプトは git の読み取り
 #     (diff/ls-files)とテスト実行のみで構成し、ソース改変・git 書込・ネットワーク
-#     アクセスを行わない(CLAUDE.md §10 の趣旨に整合)。
+#     アクセスを行わない(AGENTS.md §10 の趣旨に整合)。
 set -uo pipefail
 ROOT="${CLAUDE_PROJECT_DIR:-$(pwd)}"
 input="$(cat)"
diff -ruN a/.claude/settings.json b/.claude/settings.json
--- a/.claude/settings.json
+++ b/.claude/settings.json
@@ -5,22 +5,24 @@
     "本ファイルは Claude Code のプロジェクト固有設定です。",
     "Git にコミットしてチーム共有します。",
     "個人固有の設定(エディタ・ローカルパス等)は settings.local.json に分離してください(settings.local.json は本ファイルの個人レイヤで、整理対象外)。",
-    "本ファイルの方針は CLAUDE.md(ヘッダおよび §10 禁止事項)に基づきます。",
+    "本ファイルの方針は AGENTS.md(ヘッダおよび §7 コミット規約・§10 禁止事項)に基づきます(2026-09-21 に正本が CLAUDE.md から AGENTS.md へ移った)。",
     "TEMPLATE NOTE で始まるコメントは別プロジェクト流用時の書き換え対象です。",
-    "【allow リスト】TEMPLATE NOTE: allow はプロジェクト共通で使える内容を中心に構成し、本プロジェクト固有(go test 等の Go 系)も含む。他プロジェクト流用時は不要なものを削除。方針は案A 緩め(読取系 + ビルド/テスト/インストールも許可)。",
-    "【deny リスト】TEMPLATE NOTE: deny は他プロジェクトでもそのまま流用可能。Git 書込操作(merge/rebase/reset/tag 等)、致命的削除、外部スクリプト即実行、機密ファイル読取、デバイス操作を全面禁止。",
+    "【allow リスト】TEMPLATE NOTE: allow はプロジェクト共通で使える内容を中心に構成し、本プロジェクト固有(go test 等の Go 系)も含む。他プロジェクト流用時は不要なものを削除。方針は案A 緩め(読取系 + ビルド/テスト/インストールも許可)。★パッケージ操作は pnpm だけ(npm / yarn / npx は使わない＝docs/process/rules-commands-and-env.md)。pnpm は 'Bash(pnpm:*)' の 1 行で全サブコマンドを覆うため、サブコマンドごとの行は持たない(2026-10-16 に pnpm の重複 16 行 ・npm/yarn/npx 8 行 ・環境に無い tree/column/goimports 3 行を外した)。",
+    "【deny リスト】TEMPLATE NOTE: deny は他プロジェクトでもそのまま流用可能。Git 書込操作(rebase/reset/tag 等。★merge は 2026-09-21 に allow へ移った＝D-929。取り込みの形は git-integrate-guard.sh が単一形に絞る)、致命的削除、外部スクリプト即実行、機密ファイル読取、デバイス操作を全面禁止。",
     "【push 例外と MCP deny(2026-07-20・リモート運用 Step 3)】push は全面 deny を解除し、allow の 'Bash(git push origin claude/*)' で claude/ 名前空間のみ機械許可(クラウド実行=Claude Code on the web の作業領域。それ以外への push は allow/deny 非該当=都度確認)。正史 main の真の担保はサーバ側の branch protection で、本 deny は defense-in-depth。あわせて 'mcp__*' を一括 deny: MCP(例 GitHub MCP)は Bash と別ツール面の API 実行のため Bash の deny が効かず、push_files/create_or_update_file 等で main へ直接書けてしまう(autopilot-combomgr LESSONS L7 の移植)。同理由で gh pr merge / gh api も deny(gh CLI も別 API 経路)。本プロジェクトのワークフローは MCP 不要。将来特定の MCP を使う場合は一括 deny をやめ危険サーバの名指し deny へ切替えること。詳細は docs/process/remote-ops.md §6。"
   ],
 
   "_hooks_comment": [
     "【hooks】品質ゲートをフック機構へ移譲する設定(2026-06-11 追加)。",
-    "PostToolUse(Write|Edit|MultiEdit): 編集ファイルの高速チェック。.go=gofmt -l + go vet、.ts/.tsx=tsc --noEmit。指摘は additionalContext で通知し、編集はブロックしない。",
+    "PostToolUse(Write|Edit|MultiEdit): 編集ファイルの高速チェック。.go=gofmt -l + go vet、.ts/.tsx=tsc --noEmit、docs/progress/*.md=check-md-emphasis.sh(完了報告ならさらに check-progress-log-index.sh。2026-10-01 追加)。指摘は additionalContext で通知し、編集はブロックしない。",
     "Stop(応答完了時): 作業ツリーの差分に応じて make test-go / test-web を実行(差分ゲート)。失敗は systemMessage で警告し、応答はブロックしない。",
     "Stop 第2ブロック + Notification: notify-bell.sh による端末ベル通知(応答完了時・承認待ち等の Notification 発生時に鳴らす)。非ブロック・タイムアウト5秒・ファイル変更なし(2026-07-20 記載追加。フック自体は以前から登録済み)。",
     "PreToolUse(Bash): pre-push-guard.sh が git push を実行前検査し、「git push origin claude/<branch>」の単一形以外(main・refspec 形 HEAD:xxx・フラグ・複合コマンド)を exit 2 で機械ブロック(2026-07-20 追加)。allow/deny のプレフィックス一致では refspec 形が漏れること、クラウド(Claude Code on the web)では ask が実質機能せず任意ブランチ push が通ることの実測(V-2)への対策。クラウドにもコミット経由で配布・発火する。",
     "PreToolUse(Bash): design-desk-guard.sh が設計卓の武装中(tmp/.design-desk-armed が存在するとき)だけ発火し、実装ソースへの回り込みを exit 2 でブロックする(2026-08-11 追加)。マーカーが無ければ即 exit 0 で、製造・レビュー・改善セッションには一切影響しない。背景: 設計卓を Claude Code へ移すと旧「全ソース不可視」の物理的担保が外れる。ところが本 allow リストは Bash(cat:*) Bash(sed:*) Bash(head:*) Bash(grep:*) Bash(rg:*) Bash(find:*) をパス制限なしで許可しているため、Read ツールだけを塞いでも sed -n '1,200p' internal/... が承認プロンプトすら出さずに通る(=チャネル別ガードはチャネルを跨がれる。MCP を一括 deny した理由と同じ型)。そこで scripts/design-desk-arm.sh が sparse-checkout で実装ソースを作業ツリーから物理排除し、テキストツール群をまとめて空振りさせる。残る漏れ経路は git のオブジェクト読み出しだけで、本フックがそれを許可リスト方式(安全な verb のみ通す)で閉じる。列挙方式では show/log -p/diff <rev>/grep/blame/cat-file/archive/format-patch/bundle/read-tree/checkout-index を取りこぼすため。正本 docs/process/design-desk-isolation.md §3.6。自己検査 = bash .claude/hooks/design-desk-guard.sh --self-test(29 ケース)。",
-    "SessionStart(startup|resume): session-start.sh が、クリーンなクローン直後に欠けている 3 件(markdown-it-py / govulncheck / web/node_modules)を冪等に揃える(2026-08-19 追加=IMPROVE-01)。背景: クリーンな環境では検査とテストが人手の前準備なしに回らず、M22 期だけで 4 サブ連続、markdown-it-py 単体では M22-01 から数えて 6 回目の再発だった(D-433 / D-435)。★直すのは環境であって検査ではない——scripts/ 配下の検査スクリプトは 1 行も緩めていない。devContainer は Dockerfile で markdown-it-py と govulncheck を持つがクラウド実行環境には効かないため、3 件すべてを両環境で揃えられる経路として hook を選んだ(git 経由で配布・発火する。pre-push-guard.sh と同じ型)。★node_modules については Makefile の前提ターゲット ensure-web-deps も併用する——hook はセッション起動時にしか走らないため、セッション中に消した場合や Claude Code を介さない素の端末から make を打つ場合は Makefile 側だけが効く。★冪等・非致命・静音: 既に入っていれば何もせず(2 回目は 0.08 秒)、あらゆる失敗を警告に留めて必ず exit 0 し(環境整備が転けてセッションが起動しないのが最悪)、出力はすべて stderr のため何もしなければ無音。★設計卓の武装中は web/ が sparse-checkout で不在のため pnpm ステップは丸ごと no-op になる。★復旧手順は docs/progress/phase3/improve-01-completion-report.md。下の SessionStart ブロックを削除すれば発火しなくなる。",
-    "重要: フックはパーミッション層をバイパスして実行されるため deny リストはフック内コマンドに効かない。安全性は各スクリプト本体(ソース改変・git 書込を行わないこと)で担保する。CLAUDE.md §10 の趣旨に整合。★2026-08-19 更新: 旧文は「読み取り系の検査 + テスト実行のみ。ネットワーク無し」と書いていたが、SessionStart の session-start.sh が pip / go install / pnpm install でネットワークへ出るため事実に合わなくなった。現在の担保は「ソース改変なし・git 書込なし・取得先は公式のパッケージレジストリのみ・sudo なし・パイプ実行なし」である。",
+    "SessionStart(startup|resume): session-start.sh が、クリーンなクローン直後に欠けている 3 件(markdown-it-py / govulncheck / web/node_modules)を冪等に揃える(2026-08-19 追加=IMPROVE-01)。背景: クリーンな環境では検査とテストが人手の前準備なしに回らず、M22 期だけで 4 サブ連続、markdown-it-py 単体では M22-01 から数えて 6 回目の再発だった(D-433 / D-435)。★直すのは環境であって検査ではない——scripts/ 配下の検査スクリプトは 1 行も緩めていない。devContainer は Dockerfile で markdown-it-py と govulncheck を持つがクラウド実行環境には効かないため、3 件すべてを両環境で揃えられる経路として hook を選んだ(git 経由で配布・発火する。pre-push-guard.sh と同じ型)。★node_modules については Makefile の前提ターゲット ensure-web-deps も併用する——hook はセッション起動時にしか走らないため、セッション中に消した場合や Claude Code を介さない素の端末から make を打つ場合は Makefile 側だけが効く。★冪等・非致命・静音: 既に入っていれば何もせず(2 回目は 0.08 秒)、あらゆる失敗を警告に留めて必ず exit 0 し(環境整備が転けてセッションが起動しないのが最悪)、出力は stderr のため何もしなければ無音(★例外は 1 つ＝main ・master ・detached HEAD で起動したときだけ、claude/ ブランチが無いことを stdout に 1 行出す。エージェントの文脈へ届けるため。2026-10-16 追加)。★設計卓の武装中は web/ が sparse-checkout で不在のため pnpm ステップは丸ごと no-op になる。★復旧手順は docs/progress/phase3/improve-01-completion-report.md。下の SessionStart ブロックを削除すれば発火しなくなる。",
+    "重要: フックはパーミッション層をバイパスして実行されるため deny リストはフック内コマンドに効かない。安全性は各スクリプト本体(ソース改変・git 書込を行わないこと)で担保する。AGENTS.md §10 の趣旨に整合。★2026-08-19 更新: 旧文は「読み取り系の検査 + テスト実行のみ。ネットワーク無し」と書いていたが、SessionStart の session-start.sh が pip / go install / pnpm install でネットワークへ出るため事実に合わなくなった。現在の担保は「ソース改変なし・git 書込なし・取得先は公式のパッケージレジストリのみ・sudo なし・パイプ実行なし」である。",
+    "PreToolUse(Bash): git-integrate-guard.sh が git の取り込み系(fetch / pull / merge)を実行前検査し、5 つの単一形(git fetch origin ／ git pull --ff-only origin <自ブランチ> ／ git merge --ff-only origin/<自ブランチ> ／ git merge origin/main ／ git merge --abort)以外を exit 2 でブロックする。main 上 ・detached HEAD ・未解決マージ中も止める(2026-09-22 追加。pre-push-guard.sh と対。正本 docs/process/remote-ops.md §6.3)。",
+    "Stop 第3ブロック: merge-state-check.sh が未解決のマージ(.git/MERGE_HEAD)のまま手番を終えようとしたら 1 回だけ停止を止め、git merge --abort して報告するよう伝える(2026-09-22 追加。stop_hook_active のときは警告だけ)。",
     "TEMPLATE NOTE: 他プロジェクト流用時はスクリプト内のコマンド(gofmt/go vet/tsc/make ターゲット)を当該プロジェクトの実コマンドへ差し替えること。"
   ],
 
@@ -91,7 +93,6 @@
       "Bash(wc:*)",
       "Bash(file:*)",
       "Bash(stat:*)",
-      "Bash(tree:*)",
       "Bash(echo:*)",
       "Bash(printf:*)",
       "Bash(diff:*)",
@@ -109,7 +110,6 @@
       "Bash(jq:*)",
       "Bash(ps:*)",
       "Bash(tee:*)",
-      "Bash(column:*)",
 
       "Bash(go build:*)",
       "Bash(go run:*)",
@@ -120,36 +120,11 @@
       "Bash(go doc:*)",
       "Bash(go list:*)",
       "Bash(gofmt:*)",
-      "Bash(goimports:*)",
       "Bash(golangci-lint:*)",
       "Bash(go version)",
       "Bash(go env:*)",
 
-      "Bash(npm install:*)",
-      "Bash(npm ci:*)",
-      "Bash(npm run:*)",
-      "Bash(npm test:*)",
-      "Bash(npm list:*)",
-      "Bash(npm view:*)",
-      "Bash(npx:*)",
-      "Bash(yarn:*)",
       "Bash(pnpm:*)",
-      "Bash(pnpm install:*)",
-      "Bash(pnpm install)",
-      "Bash(pnpm add:*)",
-      "Bash(pnpm remove:*)",
-      "Bash(pnpm run:*)",
-      "Bash(pnpm test:*)",
-      "Bash(pnpm test)",
-      "Bash(pnpm dev:*)",
-      "Bash(pnpm dev)",
-      "Bash(pnpm build:*)",
-      "Bash(pnpm build)",
-      "Bash(pnpm list:*)",
-      "Bash(pnpm dlx:*)",
-      "Bash(pnpm exec:*)",
-      "Bash(pnpm --version)",
-      "Bash(pnpm -v)",
 
       "Bash(make:*)",
 
```

---

## 3. 開発者の手番

| # | 何を | 根拠 |
|---|---|---|
| 1 | §2 の原稿を当てる（settings ・フック 5 本） | §1.3 ・§1.4 ・§1.12 |
| 2 | GitHub の `main` の branch protection（Ruleset）で必須 check に **`go test (debug tag)`** を足す。Settings → Rules（または Branches）→ `main` の規則 → Require status checks → 検索欄に `go test (debug tag)`（job の表示名。job ID の `go-test-debug` ではない）→ 追加して保存。既存の 3 つ（`go vet + go build` ・`go test` ・`web test (Vitest)`）は外さない。**対象は `combomgr` だけ**（公開リポ `tacpendium` は §4 の 8） | §1.13。`DEVELOPMENT.md` 受入確認の手順 4 |
| 3 | `/sync_codex_config --check`（`.claude/commands/` の変更と、1 を当てた後の settings ・hooks） | §1.5 |

---

## 4. 設計伝達の原稿（設計卓へ。番号は振っていない）

1. **followup の状態**（見直し報告 §7 の請求に対応する分）: `release-extraneous-check-not-wired`＝解消（`release.yml` へ結線）／ `ci-count1-machine-check` の「何も回さない」＝PR checks へ結線 ／ `rules-work-map-version-after-bundle-2`＝解消（1.2.0）／ `model-combo-enum-sync-comment-stale`（9-13）＝解消 ／ `doc-inventory-m48-08-alias-collisions-report`＝解消（改名）／ `doc-inventory-gate-residuals` (3) の June の 2 本＝解消（phase 置き場へ。`cleanup-assistant-prompt.md` は残る）／ `session-started-on-main-without-claude-branch` の `session-start.sh` の案＝原稿まで（§2）。
2. **直せなかったリンクの原稿**（8-1 の改名による。設計卓の回答 2＝受理のときに設計卓が原稿どおりに直す）。行は 2026-10-17 に作業ツリー（`acdfa75`）で grep した値で、どの行も旧名の出現は 1 回である。

| ファイル | 行 | 旧パス | 新パス | 備考 |
|---|---|---|---|---|
| `docs/handover/followup-backlog.md` | 3127 | `docs/progress/M48-08-alias-collisions-report.md` | `docs/progress/20260927-M48-08-alias-collisions-report.md` | 行 `m48-08-alias-collision-review` の一覧の在り処 |
| `docs/handover/followup-backlog.md` | 3131 | `M48-08-alias-collisions-report.md`（ディレクトリなし） | `20260927-M48-08-alias-collisions-report.md` | 行 `m48-08-lessons-to-log`。「`check-doc-inventory` が型に無いと出す」という当時の観測の文なので、旧名のまま改名の注記を足す形でもよい |
| `docs/handover/followup-backlog.md` | 3246 | `docs/progress/M48-08-alias-collisions-report.md` | `docs/progress/20260927-M48-08-alias-collisions-report.md` | 行 `doc-inventory-m48-08-alias-collisions-report` そのもの。改名で解消（状態列も） |
| `docs/design/04-notation-spec.md`（DES-004） | 765 | `docs/progress/M48-08-alias-collisions-report.md` | `docs/progress/20260927-M48-08-alias-collisions-report.md` | 実測の行の出典 |
| `docs/instructions/M43-05-data-fixes-batch2-notation.md` | 12 | `docs/progress/M48-08-alias-collisions-report.md` | `docs/progress/20260927-M48-08-alias-collisions-report.md` | 「参照してよい先行資料」 |
3. **新しい検査**: `check-change-number-sync.sh` を採番 ・registry の版上げの手番の標準セット（playbook §4.62.3）へ入れるか。型 C の検査案は本束の範囲外のまま。
4. **ボード §2.4 の playbook の行**: 索引は 3.3.1 になった（本束）。
5. **手で直した digest の一覧**（§1.9。設計卓の回答 3＝次の `/retrospective-digest-update` で源泉から作り直されて戻らないよう、設計卓が源泉の側で手当てする）。行は今の作業ツリーの行番号。「前」「後」は変わった部分の逐語（長い行は前後を `…` で略した）。**retrospective-log は編集していない**（源泉への反映は設計卓のバッチの手番）。

| ファイル | 行 | 前 | 後 | 理由 |
|---|---|---|---|---|
| `retrospective-digest.md` | 9 | （無し） | `> **【2026-10-16 追記】手で直した 2 点（…）**: E-273 の機械化された部分（…）を機構化済み一覧へ移した ／ 指示書テンプレートの節番号「§3.4 着手前確認」を現行の §3.3 へ揃えた（3 ファイル）。` の 1 行を新設 | 手で直したことの記録（再蒸留ではない旨）。設計卓の回答 3 で残す |
| `retrospective-digest.md` | 129 | `…全列挙してから §3.4 着手前確認でスコープを切る…` | `…全列挙してから §3.3 着手前確認〔旧骨格の §3.4〕でスコープを切る…` | 7-2。指示書テンプレートの「着手前の確認」は §3.3（旧骨格の §3.4） |
| `retrospective-digest-writing-instructions.md` | 139 | `…「開発者協議で決定」が §3.4.7 必須項目リストに明示列挙されているか(M6-2)。` | `…「開発者協議で決定」が §3.3 着手前の確認〔旧骨格の §3.4.7 必須項目リスト〕に明示列挙されているか(M6-2)。` | 7-2。同上 |
| `retrospective-digest-mechanized.md` | 30 | `…+§4.9.4 §3.4 連動(M4-11/12/17/M7-14)+…` | `…+§4.9.4 §3.3 連動〔旧骨格の §3.4〕(M4-11/12/17/M7-14)+…` | 7-2。playbook §4.9.4 の見出しを本束で §3.3 へ直したのに合わせた（6-3） |
| `retrospective-digest-mechanized.md` | 94〜96 | （無し。「**参考: architecture-patterns.md**」の段落の直前） | 段落「**★2026-10-16 移し（…7-1。教訓の新しいバッチではなく、既存の項の機械化された部分の移し）**」と 1 項目「**`E-273` の一部** → **`.claude/hooks/post-edit-check.sh`**（2026-10-01・followup `discipline-to-hook-promotion`）: 完了報告を書いた瞬間に `check-progress-log-index.sh` を回し、索引行の追記漏れを通知する。★機械が見るのは索引行だけである——「回していない検査の結果を報告へ書かない」の一般則は機械化されていない…」を新設 | 7-1。E-273 のうち機械が強制するようになった部分を機構化済み一覧へ |
| `retrospective-digest-verify-and-report.md` | 75 | `…機構案＝各行に標準出力を 1 行貼る形にする（貼れないものは書けない）**(E-273)。[D]` | 同じ文の末尾に ` **★索引行の追記漏れの部分は機械化済み**（→ 分冊 retrospective-digest-mechanized.md の「2026-10-16 移し」）。**残る一般則＝回していない検査の結果を書かない**は本項のまま` を追記 | 7-1。一般則は本文に残し、機械化された部分だけ mechanized を指す |

**源泉の側で要りそうな手当て**（設計卓の判断の材料）: (a) E-273 の行に「索引行の追記漏れは `post-edit-check.sh` が通知（2026-10-01）」と機構化の注記 ／ (b) 「§3.4 着手前確認」を引く教訓（M12-1 ・M6-2 ・M4-11 系）に「テンプレートの現行番号は §3.3」と注記。どちらも本束では log を触っていない。
6. **計測点**: 本束の作業中の誤りは 1 件＝§1.10 で design-report の旧名の出現数を 3 と見込んで置換したら 4 だった（照合で止まり、4 件目＝当時の観測の行は旧名のまま注記を足す形にした）。計測点に当たるかは設計卓の判断。
7. **docs-map ・code-facts の再生成**: **`D-979` の例外。設計卓の #16 による委任**（設計卓の回答 1。委任は束の受理のときに設計卓がボードへ記録する）。docs-map ・code-facts は生成物なので、マージで衝突しても手で解かず、取り込んだ後に `/regen_docs_map` ・`/regen_code_facts` で作り直す。
8. **公開リポジトリ `tacpendium` の扱い（リリースの手番で忘れないように。開発者の依頼 2026-10-17）**: 調べた先＝`docs/process/public-release-runbook.md` ・`scripts/public-snapshot-manifest.txt`。(a) **`.github/**` は公開スナップショットの ALLOW**（manifest :78）＝本束の `release.yml` ・`pr-checks.yml` の変更は次の同期で `tacpendium` へ渡る。(b) **リリースのワークフローは公開リポでのみ走る**（runbook :32）＝本束で足した門「Gate — 配布アーカイブに説明できないファイルが混入していないか」（`check-release-extraneous.sh`）が CI で実際に走るのは `tacpendium` のリリースが初めて（手元で組んだアーカイブでは誤混入 0＝§1.7。公開リポの CI では未実走）。赤なら SBOM ・attestation ・公開の前で止まり、リリースは出ない。(c) `tacpendium` は Pull requests を無効化しており（B-2）、`PR checks` は `main` への push（同期）と手動起動で回る（runbook :126）。⇒ **同期の後に `PR checks` が緑か**（新しい step「go test の -count=1」と `go test (debug tag)` job を含む）**と、リリースの run で上の門が緑か**、の 2 点をリリースの手番で確かめる。(d) **必須 check の追加は `combomgr` だけでよいと見る**（推し。ただし指定ではない）——`tacpendium` は PR を受けないので「マージ前に止める」場が無く、`protect-main`（削除 ・force push 禁止 ・linear history＝B-4 ・B-6）に必須 check を足すと、push の時点では check が未実行のため同期の push 自体が止まりうる。**⇒ runbook の B 表 ・リリースの手順へ (c) の 2 点を載せるか、(d) をどうするかは設計卓 ・開発者の判断**（runbook の更新責任は設計卓）。

---

## 5. 検査の結果

`check-artifact-integrity.sh` を最初に回し、続けて `scripts/check-*.sh` の全数とそれぞれの `--self-test` を回した（コミット前の作業ツリー。リリース系の 5 本は手元で組んだ `dist/release/` に対して）。

```
check-artifact-integrity EXIT=0 :: 結果: 違反なし
check-browser-storage-keys EXIT=0 self-test=1 :: 結果: 違反なし
check-change-number-sync EXIT=0 self-test=1 :: 結果: 一致
check-code-doc-refs EXIT=0 self-test=1 :: 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧
check-completion-report-md-emphasis EXIT=0 self-test=1 :: 結果: 違反なし
check-derived-docs EXIT=0 self-test=0 :: 
check-dist-readme EXIT=0 self-test=1 :: 
check-doc-inventory EXIT=0 self-test=1 :: 結果: 型に無いファイルなし
check-doc-refs EXIT=0 self-test=1 :: 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
check-enum-sync EXIT=0 self-test=1 :: 結果: ベースラインどおり(増加なし)
check-followup-backlog EXIT=0 self-test=1 :: 
check-go-test-count1 EXIT=0 self-test=1 :: 結果: 違反なし
check-import-order EXIT=0 self-test=1 :: 結果: 違反なし
check-instruction-format EXIT=0 self-test=1 :: 結果: 違反なし
check-manual-images EXIT=0 self-test=1 :: OK  tacpendium-readme.html: images/ch21-home-1.png
check-md-emphasis EXIT=0 self-test=1 :: 結果: 違反なし
check-migration-license EXIT=0 self-test=1 :: 結果: 違反なし
check-playbook-index EXIT=0 self-test=1 :: 結果: 違反なし
check-progress-log-index EXIT=0 self-test=1 :: 結果: 違反なし
check-public-snapshot EXIT=0 self-test=1 :: 結果: 違反なし
check-release-archive EXIT=0 self-test=1 :: OK  tacpendium-linux-amd64.tar.gz: SHA-256 照合
check-release-extraneous EXIT=0 self-test=1 :: 結果: 誤混入なし(検査したアーカイブ: 3 本)
check-release-version EXIT=2 self-test=1 :: 
check-stop-discipline EXIT=0 self-test=1 :: 結果: 違反なし
check-third-party-attribution EXIT=0 self-test=1 :: 結果: 違反なし
```

- `check-derived-docs.sh` は情報提供型で自己検査を持たない（integrity の ALLOW の 1 件）。
- `check-release-version.sh` は期待する版が引数に要る（引数なしは EXIT=2＝使い方の誤り）。`bash scripts/check-release-version.sh 0.0.0-local` で `OK  配布物が名乗る版 = 0.0.0-local(期待 0.0.0-local)`。
- Go: `internal/model/combo.go` のコメントに触れたため `make test-go-debug` を回した: `EXIT=0`（`ok` 71 パッケージ ・`FAIL` 0）
- 再生成: `bash scripts/generate-docs-map.sh` ・`bash scripts/generate-code-facts.sh` をすべての直しと本報告のコミット（`b56df48`）の後に回した（docs-map 127 行 ・code-facts 6 行の差分。コミット `5029036`）。`check-derived-docs.sh` で 2 本とも「✅ 最新」（変化量 0）。**★`rules-work-map.md` は docs-map の再生成を設計卓だけの手番としている（`D-979` ・`D-981`）。本束は `D-979` の例外で、設計卓の #16 による委任である**（§4 の 7。設計卓は武装中で再生成せず、同時の再生成は無い）。マージで衝突したら手で解かず、取り込んだ後に `/regen_docs_map` ・`/regen_code_facts` で作り直す

---

## 6. 差分

`git diff --stat fb31d38`（本報告 ・progress-log ・再生成物を含むコミット後）:

```
 .claude/commands/implement_plan.md                 |   2 +-
 .claude/commands/implement_plan_full.md            |   2 +-
 .claude/commands/incorporate_plan.md               |   2 +-
 .claude/commands/next_phase_kit.md                 |   4 +-
 .claude/commands/{ => old}/next_milestone_kit.md   |   9 +-
 .claude/commands/research_plan.md                  |   7 +-
 .claude/commands/review_plan.md                    |   2 +-
 .github/workflows/pr-checks.yml                    |   9 +
 .github/workflows/release.yml                      |   8 +
 AGENTS.md                                          |  34 +-
 DEVELOPMENT.md                                     |   4 +-
 docs/handover/code-facts.md                        |   6 +-
 docs/handover/design-instruction-playbook.md       |   5 +-
 .../20260927-m48-08-design-exceptions.md           |   8 +-
 .../20260929-m43-02-design-exceptions.md           |   4 +-
 .../20260930-m43-06-design-exceptions.md           |   2 +-
 docs/handover/docs-map.md                          | 127 ++++--
 docs/handover/playbook-common.md                   |   4 +-
 docs/handover/playbook-writing-instructions.md     |  22 +-
 docs/handover/retrospective-digest-mechanized.md   |   5 +-
 .../retrospective-digest-verify-and-report.md      |   2 +-
 .../retrospective-digest-writing-instructions.md   |   2 +-
 docs/handover/retrospective-digest.md              |   3 +-
 docs/human-notes/custom-commands.md                |  25 +-
 docs/human-notes/phase-startup-kit/README.md       |   2 +-
 docs/process/20261004-process-review-cadence.md    |   5 +
 .../{ => archive}/20260929-release-notes-draft.md  |   1 +
 docs/process/deny-rules-inventory.md               |   2 +-
 docs/process/remote-ops.md                         |  43 +-
 docs/process/rules-commands-and-env.md             |   4 +-
 docs/process/rules-dependency-policy.md            |   4 +-
 docs/process/rules-machine-checks.md               |   9 +-
 docs/process/rules-work-map.md                     |   8 +-
 ... => 20260927-M48-08-alias-collisions-report.md} |   2 +-
 ...ement-lane-review-1-bundle-completion-report.md | 462 +++++++++++++++++++++
 .../{ => phase1}/cleanup-report-20260607.md        |   0
 .../{ => phase2}/cleanup-report-20260627.md        |   0
 docs/progress/progress-log.md                      |   8 +-
 internal/model/combo.go                            |   5 +-
 scripts/check-change-number-sync.sh                | 237 +++++++++++
 scripts/check-doc-inventory.sh                     |   6 +-
 scripts/check-doc-refs.sh                          |   3 +-
 scripts/check-instruction-format.sh                |  22 +-
 scripts/check-md-emphasis.sh                       |   5 +-
 scripts/generate-template-zip.sh                   |   2 +-
 web/CLAUDE.md                                      |  14 +-
 46 files changed, 979 insertions(+), 163 deletions(-)
（本報告の行数は、この一覧を貼る直前のもの）
```

`.claude/settings.json` ・`.claude/hooks/` ・`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`CLAUDE.md` は一覧に無い（0 行）。削除は 0 件（移動は rename として出る）。

---

*以上。配置 `docs/progress/20261016-improvement-lane-review-1-bundle-completion-report.md`。*
