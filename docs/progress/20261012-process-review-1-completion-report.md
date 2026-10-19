# プロセス見直し 1 回目 — 完了報告

| 項目 | 内容 |
|---|---|
| 種別 | プロセス見直しの手番（非武装・1 手番。設計卓ではない） |
| 実施日 | 2026-10-14 |
| 手順の正本 | `docs/process/20261004-process-review-cadence.md` §2（9 対象）・§3（重さの観測） |
| 起点 | `597f937`（detached HEAD。`origin/main` と同じ） |
| 出力 | 候補と根拠だけ。何も消していない・移していない・規約を書き換えていない・番号を振っていない |
| 調べ方 | 9 対象を 3 本の読み取り専用の調査に分け、戻ってきた主張のうち推しに効くものは本セッションで実物を開いて照合した（照合したものは根拠の列に「照合」と書く） |

---

## 0. 前提の確認（段 0）

```
$ git status -sb
## HEAD (no branch)
$ git log --oneline -3
597f937 Merge pull request #359 from plexiblinp/claude/friendly-gates-ldkshp
141c0f7 Merge pull request #358 from plexiblinp/claude/m52-05-import-commit-order
919f59e docs(desk): M52-05 を受理し、M52-06 と改善レーンの小さな束（製造の入口のブランチ確認）を発行した（D-1145）
$ bash scripts/check-artifact-integrity.sh
結果: 違反なし
```

detached HEAD で `claude/` ブランチが無かったため、開発者の回答（2026-10-14）に従い、コミットの後に `git branch claude/process-review-1` で ref だけを作って push した（切り替えはしていない）。

---

## 1. 棚卸し（段 1）

列は 対象 ／ 何が陳腐化しているか ／ 根拠 ／ 推し ／ 消したとき困る人・壊れる検査。

### 1.1 対象 1 — `AGENTS.md` ・`web/CLAUDE.md`（13 件）

見た範囲: 両ファイルの全文。§1・§2・§3・§12 が名指すパスを全件存在確認。go.mod ・Dockerfile ・workflows ・`web/package.json` ・progress-summary と照合。

| # | 対象 | 何が陳腐化しているか | 根拠 | 推し | 困る人・壊れる検査 |
|---|---|---|---|---|---|
| 1-1 | `AGENTS.md:31-33`（§1） | 現在のフェーズを「フェーズ3」、正本を `phase3-overview.md` と書いている（前例の「フェーズ1完了」と同じ型の再発） | `docs/progress/progress-summary.md:772`「フェーズ4 は 2026-09-21 に完了した（D-927）」（照合）。現役の構成の正本は `docs/instructions/phase5-overview.md` | 直す（フェーズ5・正本の付け替え。ただし §1 自身の「現在地を書かない」方針に合わせ、フェーズ名も書かずにポインタだけにする手もある） | 無し |
| 1-2 | `web/CLAUDE.md:109`（§3） | 「`playwright.config.ts` はまだどの経路でも型検査されない（`web/e2e/tsconfig.json` の include にも入っていない）」が実態と逆 | `web/e2e/tsconfig.json:9` `"include": ["./**/*.ts", "../playwright.config.ts"]`（照合。コミット `47e19fa` 2026-10-11） | 直す（最優先。読み手を誤らせる向きの誤り） | 無し |
| 1-3 | `AGENTS.md:16` | 「754 箇所 / 293 ファイル。大半は `docs/progress/`」 | `grep -rl 'CLAUDE.md §' . --exclude-dir=.git` = 375 ファイル、`grep -ro` = 879 箇所（照合）。`docs/progress/` は 97 ファイルで過半ではない | 直す（数を更新するか、数を書かずに「数百箇所」とする。数で書くと失効する＝M-252 の型） | 無し |
| 1-4 | `AGENTS.md:107`（§3 の木） | `docs/postmortem/` が載っている | `ls docs/postmortem` → 不在（照合）。実体は `docs/human-notes/archive/postmortem/` | 直す | 無し |
| 1-5 | `AGENTS.md:82-110`（§3 の木） | `docs/process` ・`audits` ・`human-notes` ・`usermanual` ・`scripts/` ・`character_data/` ・`.github/` ・`cmd/seedgen` 等が無い。「Makefile ← M1 で作成」は過去の注記 | `ls` で各ディレクトリの実在を確認 | 直す（低。詳細は SUPP-001 §5.2 へ寄せる手もある） | 無し |
| 1-6 | `AGENTS.md:10` ・`CLAUDE.md` | `CLAUDE.md` 削除（段 3）の判定日が過ぎている | `followup-backlog.md:2706` に判定日 2026-10-03。今日も `CLAUDE.md` ・`web/CLAUDE.md` が在る | 開発者が決める（続けるなら新しい判定日を書く） | 消すなら `check-doc-refs.sh:174`（`TARGETS=(CLAUDE.md AGENTS.md)`）・`check-browser-storage-keys.sh`（web/CLAUDE.md の台帳）・`check-stop-discipline.sh` |
| 1-7 | `AGENTS.md:286`（§9 の注記） | 「製造は取り込み系の git 操作も `mcp__*` もすべて `deny`」が現在形 | `.claude/settings.json` で `git fetch/pull/merge` は allow（D-929）。同じ AGENTS.md の §7 ・§10 も許可と書く | 直す（「当時は」と時点を付ける。低） | 無し |
| 1-8 | `AGENTS.md:12` | 「設計・指示書作成担当 Claude(Web 版)」 | 2026-08-11 に設計卓の面が Claude Code へ移った（`milestone-startup-kit/README.md:6`） | 直す（低） | 無し |
| 1-9 | `AGENTS.md:364`（§10.Y の表） | 「（`CLAUDE.md` §9）」 | 正本は `AGENTS.md` §9 へ反転済み | 直す（低） | 無し |
| 1-10 | `AGENTS.md:434`（§13） | 「追跡は followup `web-claude-md-codex-invisibility`」 | その行は `docs/handover/archive/followup-backlog-M20.md:70` に退避済みで状態は完了 | 直す（解決済みと書くかポインタを外す） | 無し |
| 1-11 | `web/CLAUDE.md:3,7,9,17` | 「規約は root の `CLAUDE.md`」「恒久規則は root `CLAUDE.md` 側へ」 | 正本は `AGENTS.md`（`CLAUDE.md:9`） | 直す | 無し |
| 1-12 | `web/CLAUDE.md:26,41`（台帳 #2 の見込み） | 「~~M7~~ → フェーズ 3 以降」 | フェーズ3 は終了済み。キーは実装 0 件 | 直す（見込みの書き方だけ。状態列「未実装」は変えない） | 状態列は `check-browser-storage-keys.sh` が見る |
| 1-13 | `AGENTS.md` §2 ・§9 Plan Mode ・§7 の 12 verb | 陳腐化なし | go.mod `go 1.26.4` / `toolchain go1.26.9`、`packageManager: pnpm@9.13.0`、`design-desk-guard.sh:72` の verb はちょうど 12 | 残す | — |

### 1.2 対象 2 — `.claude/settings.json` の allow / deny（7 件）

見た範囲: allow 92 件・deny 70 件（`python3 -c` で数えた。照合）と `docs/process/deny-rules-inventory.md` 全文。

| # | 対象 | 何が陳腐化しているか | 根拠 | 推し | 困る人・壊れる検査 |
|---|---|---|---|---|---|
| 2-1 | allow `npm install/ci/run/test/list/view` ・`npx` ・`yarn`（8 件） | 方針で使わないと決めた道具を許可している | `.claude/settings.json:128-135`（照合）。`rules-commands-and-env.md:64`「npm/yarn は使わない…`npx` の代わりに `pnpm dlx`」 | 消す | 検査なし。Dockerfile の npm はビルド時で Bash 経路ではない |
| 2-2 | allow の pnpm 系 16 件 | `Bash(pnpm:*)` の前方一致に含まれる重複 | `.claude/settings.json:136-152` | 消す（ただし inventory §2.2 の「`:*` の有無で別行」の論理を allow にも当てるかは開発者） | 無し |
| 2-3 | allow `tree` ・`column` ・`goimports` | 環境に無い道具 | `which` で 3 つとも不在、Dockerfile にも無い | 消す（低） | 無し |
| 2-4 | `_comment` ・`_hooks_comment`（:8, :23） | 方針の出典が「CLAUDE.md §10」 | 正本は AGENTS.md | 直す | 無し |
| 2-5 | `_comment`（:11） | deny の説明に「merge」が残る | merge は 2026-09-21 に allow へ | 直す | 無し |
| 2-6 | `_hooks_comment` | 登録済みの `git-integrate-guard.sh` ・`merge-state-check.sh` の説明が無い。post-edit の説明が「.go / .ts だけ」 | `post-edit-check.sh:4,29` は 2026-10-01 から `docs/progress/*.md` も検査する | 直す | 無し |
| 2-7 | `deny-rules-inventory.md:140` ほか | 「allow 側（89 件）」等の数が古い | 実測 92（照合） | 直す | 無し |

deny 側の削除候補は 0 件（70 件が inventory と一致）。範囲外の気づき（陳腐化ではない）: allow の `xargs` ・`cp` ・`mv` を経由すると `rm` 系の deny や `Edit(.env)` の deny を迂回できる。`Edit` には `.ssh` の deny が無い（`Read` には在る）。セキュリティの判断なので開発者へ回す（§6 の問 8）。

### 1.3 対象 3 — `.claude/hooks/`（役目を終えたもの 0 件 ／ コメントの直し 3 件）

見た範囲: 8 本すべて（session-start ・pre-push-guard ・git-integrate-guard ・design-desk-guard ・post-edit-check ・stop-test ・notify-bell ・merge-state-check）。8 本とも `settings.json` と `.codex/hooks.json` の両方に登録があり、self-test を持つ 3 本は合格。

| # | 対象 | 何が陳腐化しているか | 根拠 | 推し | 困る人・壊れる検査 |
|---|---|---|---|---|---|
| 3-1 | `notify-bell.sh:7` | 「停止は settings.local.json から hooks を削除」 | 登録は `settings.json` と `.codex/hooks.json`。`settings.local.json` は不在 | 直す | 無し |
| 3-2 | `pre-push-guard.sh:13,41` ・`post-edit-check.sh:10` ・`stop-test.sh:13` | 「CLAUDE.md §7・§10」 | 正本は AGENTS.md | 直す（低） | `check-go-test-count1.sh` は stop-test.sh のコメントでない行だけを見るため影響なし |
| 3-3 | `docs/human-notes/custom-commands.md:116,117,122` | 「唯一のブロック型フック」「.md 編集は対象外」。SessionStart 等が載っていない | ブロックするフックは 4 本。post-edit は `docs/progress/*.md` を検査する | 直す | `check-artifact-integrity.sh:76` が同書の 68 行目を固定参照する。行がずれないよう注意 |

### 1.4 対象 4 — `.claude/commands/`（`old/` へ確実に移すもの 0 件 ／ 判断待ち 1 ／ 直し 2）

見た範囲: 39 本 ＋ `old/` 1 本。frontmatter の scripts は全件実在。カタログとの掲載差分 0（`check-derived-docs.sh`）。

| # | 対象 | 何が陳腐化しているか | 根拠 | 推し | 困る人・壊れる検査 |
|---|---|---|---|---|---|
| 4-1 | `next_milestone_kit` | 使われていない疑い | 最後のキットは `milestone-startup-kit/m23-startup-kit.md`。M24〜M53 のキットは 0 本。一方 `rules-work-map.md:59` は現役の道具として挙げる | 開発者が決める（`old/` へ移すか、使う条件を書く） | `rules-work-map.md:59` ・custom-commands.md:21-22 ・`check-derived-docs` の掲載差分（移すならカタログ更新） |
| 4-2 | `research_plan.md:201` | 出力先の既定が `docs/instructions/{ID}-report.md` | 実物は `docs/progress/M4x-RESEARCH-01-report.md`。`docs/instructions/` に report は 0 件 | 直す | 無し |
| 4-3 | custom-commands.md:3, :33, :170 | research_plan の出力先、regen_docs_map の「Web版Claude」、sync_codex_config の正本の向きが逆 | `sync_codex_config.md:9`「正本は `AGENTS.md`」 | 直す（`/sync_command_catalog` は掲載差分しか見ないので手で） | `check-artifact-integrity.sh:76`（行固定） |
| 4-4 | `*_wt` 5 本 | 2026-09 以降の使用記録なし | `git log --since=2026-09-01 \| grep -ci worktree` = 0 | 残す | `docs/human-notes/codex/README.md:45-46` と Codex Skill が名前で参照 |

### 1.5 対象 5 — `scripts/check-*.sh`（6 件）

見た範囲: 24 本と `docs/process/rules-machine-checks.md` の表（24 行。過不足 0）。呼び手は Makefile ・workflows ・hooks ・commands ・`.codex` ・scripts ・`docs/process/rules-*.md` を grep した。

| # | 対象 | 何が陳腐化しているか | 根拠 | 推し | 困る人・壊れる検査 |
|---|---|---|---|---|---|
| 5-1 | `check-md-emphasis.sh:132` | ベースラインが実態と 60 行乖離（下げ方向の未反映が 2 週間） | 実行出力「ベースラインから 60 行減少。BASELINE_BROKEN を 50 へ更新してよい」（照合）。`:128-129` は 2026-10-01 に 110 → 49 を記録し「並走が解けた手番で下げる」と保留 | 直す（50 へ下げる） | 無し |
| 5-2 | `check-instruction-format.sh:79-89` VERSION_ALLOW | 9 件すべてが死んでいる | 9 ファイルとも `docs/instructions/phase3/` へ移り、検査は `docs/instructions/*.md` しか見ない（照合）。実行出力「ALLOW 除外 0 件」 | 直す（表を空にする） | self-test（:281 の `is_version_allowed "M19-04b-…"`）が壊れる。合成の 1 件が要る |
| 5-3 | `check-doc-refs.sh:65` ALLOW `web/src/constants/tag.ts` | 走査対象から参照が消えた | `grep` で `CLAUDE.md` ・`AGENTS.md` ・`.claude/` ・root `*.md` に 0 件（照合）。出力の「例示 10 件」は表の件数で実一致数ではない | 消す（1 行） | 無し |
| 5-4 | `check-release-extraneous.sh` | 自動で回る呼び手が無い | 呼び手は `observe-scale-scan.sh` のみ。followup `release-extraneous-check-not-wired`（`followup-backlog.md:2655`）が 2026-09-22 から未着手 | 直す（release.yml へ結線） | 無し |
| 5-5 | `check-go-test-count1.sh` | 何も回さない（Makefile ・pr-checks.yml ・stop-test.sh はコメントで触れるだけ） | 上記 grep | 直す（CI へ 1 段）か残す | 無し |
| 5-6 | `check-doc-inventory.sh` EXCEPT | `cleanup-report-20260607.md` ・`-20260627.md` が 4 か月滞留。`cleanup-assistant-prompt.md` は「archive は別 followup」のまま | followup `doc-inventory-gate-residuals` (3)（`followup-backlog.md:1779`）が 2026-08-13 から開発者判断待ち | 移す（`docs/progress/phase{N}/` へ）・判断を返す | `cleanup_docs.md:263` が `cleanup-assistant-prompt.md` を名指す |

ベースラインが実態どおりのもの: import-order 98/98、enum-sync 28/28、instruction-format 0/0、code-doc-refs 2/2。他の 7 本（playbook-index ・code-doc-refs ・third-party-attribution ・migration-license ・instruction-format ・enum-sync ・import-order ・browser-storage-keys）は文書の指示でだけ回る型であり、陳腐化ではないので残す。

### 1.6 対象 6 — playbook §4（退役の手番は来ていない ／ 直し 3 ・統合の候補 1）

§18.6 の契機（フェーズの区切り、または前回の退役から §4 が 20 節以上増えた）で判定した。

- 節数: 索引 `docs/handover/design-instruction-playbook.md` の最大番号は §4.78（照合）。前回の退役（3.0.0・M46-03・2026-09-24）時点は §4.74。増加は 4 節で、20 に届かない。フェーズもフェーズ5 のまま（D-1056）。⇒ 退役の手番ではない。
- §18.6 の入口（`count_refs.py` の型）は、`docs/instructions/` が 176 → 68 ファイルへ減ったため参照 0 件が水増しされている。以下は 3.0.0 以降に変わったものだけに 3 つの問いを当てた。

| # | 対象 | 何が陳腐化しているか | 根拠 | 推し | 困る人・壊れる検査 |
|---|---|---|---|---|---|
| 6-1 | §4.51 の台帳行 `docs/process/m21-contract.md` | 問 (2) 前提が消えた。ファイルは archive へ移り、射程は M21 のクローズまで | `playbook-writing-instructions.md:1371`。`ls docs/process/m21-contract.md` → 不在、`docs/process/archive/m21-contract.md` が在る（照合） | 直す（行を外すか archive を指す） | 無し |
| 6-2 | §4.27「機械検査は無い」 | 問 (1) が一部成立 | `check-code-doc-refs.sh`（M52-01）がコード中の `M…-NN` の参照先の実在を見る | 直す（文だけ。節は残す） | 無し |
| 6-3 | §4.9.4 の見出し「§3.4 着手前確認」ほか 11 箇所 | テンプレートの節が §3.3 へ繰り上がった | テンプレート `…{slug}.template.md:282` | 直す（番号） | 無し |
| 6-4 | §4.77 | 問 (3) §4.55 が吸収した「書く前に開け」の系統の 1 件 | 参照 0 件・検査なし | 確度 中。次の退役の手番で (b) §4.55 へ統合を検討 | §4.76 が §4.77 を指す（転送の 1 行で足りる） |

### 1.7 対象 7 — retrospective-digest（5 件。いずれも低〜中）

見た範囲: `retrospective-digest.md` と分冊 6 本。digest は E-734 まで反映済み（log の最大も E-734）。`check-derived-docs.sh` が全 7 本を「古い可能性」と出すのは log の 3 行の変更（`b88d1db`・2026-10-05）による。

| # | 対象 | 何が陳腐化しているか | 根拠 | 推し | 困る人・壊れる検査 |
|---|---|---|---|---|---|
| 7-1 | `retrospective-digest-verify-and-report.md:75`（E-273） | 一部が機械化済み | `post-edit-check.sh:5,38` が完了報告の書き込みで `check-progress-log-index` を回す（2026-10-01）。mechanized 側に記載なし | 直す（機械化された部分を mechanized へ。一般則は本文に残す） | 無し |
| 7-2 | `retrospective-digest.md:128` ・`-writing-instructions.md:139` ・`-mechanized.md:30` | テンプレートの「§3.4」 | 6-3 と同じ | 直す | 無し |
| 7-3 | `retrospective-digest.md:107-108` | `-mechanized.md:26` と同じ教訓の重複 | 同じ教訓 ID | 直す（§0 はポインタだけに。低） | 無し |
| 7-4 | `retrospective-digest.md:160`（[S/T 済]） | 自ら機械化済みと書いて本文に残る | `-mechanized.md:93` が同じものを持つ | mechanized へ移す（低） | 無し |
| 7-5 | `-acceptance-and-ledgers.md:36,39` | 反映係（2026-08-11 廃止）を前提にした言い回し | :21-24 の注記は「構造は残る」と論じる | 残す（言い回しだけ直す手もある） | 無し |

### 1.8 対象 8 — `docs/` 直下（直下のファイル 0 件 ／ 型に無い 1 ／ 寿命経過 3 ・寿命行なし 5）

`find docs -maxdepth 1 -type f` → 0 件。`check-doc-inventory.sh` の型に無いファイルは 1 件。

| # | 対象 | 何が陳腐化しているか | 根拠 | 推し | 困る人・壊れる検査 |
|---|---|---|---|---|---|
| 8-1 | `docs/progress/M48-08-alias-collisions-report.md` | 型に無い | `check-doc-inventory.sh` の出力。followup `doc-inventory-m48-08-alias-collisions-report`（`followup-backlog.md:3246`）が未着手 | 直す（型に合う名前へ）か `phase5/` へ移す | `followup-backlog.md:3127` と `design-reports/20260927-m48-08-design-exceptions.md:9,85` のリンク |
| 8-2 | `docs/process/20260929-release-notes-draft.md` | 寿命「次の公開のリリースページへ貼った時点で役目を終える」（:11。照合） | 0.2.0 を公開済み（ボード D-1069） | `docs/process/archive/` へ移す | design-reports m43-02 ・m43-06 のリンク |
| 8-3 | `docs/process/20261002-playbook-revision-proposal.md` | 寿命「改訂を反映するまで（反映の後は本書を残す）」（:9。照合） | 3.2.0 で反映済み（D-1104） | 本書の寿命の定めに従い残す。置き場だけ archive へ移すかは開発者 | — |
| 8-4 | `docs/process/20260923-playbook-retirement-candidates.md` | 寿命「`M46-03` の完了まで」（:10。照合） | M46 はクローズ済み（D-998） | 残す（`playbook-kits-and-handover.md` §18.6 が「先例」として名指す。移すならリンクを直す） | §18.6 の先例のリンク ・`20261002-playbook-revision-proposal.md:9` |
| 8-5 | `20260824-m24-refactoring-proposal.md` ほか 4 本（`20260929-screen-eval-research.md` ・`20261001-mobile-preview-poc-report.md` ・`20261001-mobile-remote-check-study.md` ・`20261007-security-hardening-proposal.md`） | 寿命行が無い（playbook §4.25） | 冒頭の表に寿命の行なし | 直す（寿命行を足す）。M24 の提案は M52 が引かなくなったら archive | `20261002-split-milestone-material.md` が M24 提案を引く |

寿命が未到来で残すもの: `20260923-b2-unsigned-windows-distribution-survey.md`（B2 未クローズ）・`20261002-split-milestone-material.md`（`M52-overview.md:10` が前提として引く）。`20260923-phase5-sorting-first-pass.md` は軸ごとの RESEARCH が全部戻ったかを確かめきれなかった（開発者の確認が要る）。

### 1.9 対象 9 — 条件つき保留（条件成立なのに残っているもの）

見た範囲: ボード §4（`parallel-board.md:1370-1437`）・followup §J ・`m45-close-report.md` の後送り。

| # | 対象 | 条件 | 成立の根拠 | 推し | 困る人・壊れる検査 |
|---|---|---|---|---|---|
| 9-1 | ボード P-10 ・P-23 | 設計予約・別サブ化 | P-10 は `M47-04`／`CHANGE-245` で実装、P-23 は `M47-05` の `dedupeByRecipe`。ボード :1391 ・:1404 が失効を記録済み | 消し線で閉じる（設計卓） | 無し |
| 9-2 | P-24 | 開発者が `m19-desk-status` を消す | `ls docs/handover/m19-desk-status.md` → 不在（照合。D-716） | 消し線 | 無し |
| 9-3 | P-57 | マニュアルが zip に入るまで | `.github/workflows/release.yml:354,361` が `manual/` を検査。v0.1.0 公開済み | 閉じる | 無し |
| 9-4 | P-58 ・P-59 ・P-60 | M37-04 ・M37-02 ・M37-05 の後 | 3 サブとも完了（§DI ・§DF ・D-871） | 閉じる（P-59 は (2) の結論が記録にあるか確かめてから） | 無し |
| 9-5 | P-55 ・P-44 ・P-45 ・P-46 ・P-47 | 各行の条件 | P-55 は行自身が「閉じた＝D-1026」。M24-12 ・M24-13 完了。公開同期は束 E で完了 | 消し線 | 無し |
| 9-6 | §J `import-order-baseline-101-vs-99` | 並走が無いときに 99 へ下げる | `scripts/check-import-order.sh:74` `BASELINE=98`（照合） | 完了にする | 無し |
| 9-7 | §J `doc-inventory-gate-residuals` (2) | `m19-desk-status` の退役 | 9-2 と同じ | (2) を完了。(3)(4) は残る | 無し |
| 9-8 | §J `m35-03-stale-records-after-dangling-fix` (2) ／ 台帳 :328 `rush-original-move-code-typo` | CSV の直し | `character_data/ingrid.csv:91` の original は `glowing_touch_1hits`（照合）。:328 は未着手のまま | :328 を閉じ、続けてこの行を閉じる | 無し |
| 9-9 | §J の 3 行（`env-reliability-…` ・`progress-log-index-check-false-green-recurrence` ・`preset-config-unsynchronized-read`） | — | セル内に解消の注記（D-1065 ・D-1065 ・D-1093）があるのに状態列が未着手 | 状態列だけ直す | `check-followup-backlog.sh`（状態列の形式） |
| 9-10 | `rules-work-map-version-after-bundle-2` | 束 2 と M45-02 のマージ | 両方マージ済み（`17fc10f` ・`6239506`）。`docs/process/rules-work-map.md:7` は 1.1.1 のまま（照合） | 版を上げる | 無し |
| 9-11 | docs-map ・code-facts の再生成 | マージの後 | `check-derived-docs.sh`: docs-map は 2026-09-29（源泉 198/2307 変更）、code-facts は 2026-10-04（50/1234） | 再生成する | 無し |
| 9-12 | M45 の教訓のバッチ | M45 クローズ | retrospective-log は E-734（2026-10-01）で止まり、M45 の `*-lessons-to-log` は全部未着手 | 回す（段 3 が材料） | 無し |
| 9-13 | `model-combo-enum-sync-comment-stale` | 「M45-04 の見込み」 | M45-04 はマージ済み（`4fdc2a6`）だが `internal/model/combo.go:48` は「check-enum-sync.sh は本ブロックを拾わない」のまま（照合） | 条件だけ過ぎて直っていない。割り当て直す | 無し |
| 9-14 | `migration-pin-gap-check` ・`race-full-run-exceeds-default-timeout` | M45-02 ・M49-01 の後 | 2026-10-11 ・10-02 にマージ | 着手できる状態になった | 無し |

条件が未成立で残すもの: `md-emphasis-baseline-regression-222`（`.devcontainer/Dockerfile:58` の `python3-markdown-it` が版を固定していない）・`dist-readme-binary-name-unlinked`・P-20 ・P-26 ・P-34 ・P-51。§J `manual-image-gate-pr-timing-and-signer-namespaces` は (b) が成立（`.github/allowed_signers` に鍵）、(a) は未成立。

---

## 2. 同じ型の計測点（段 2）

ボード §6（`parallel-board.md:1448-1721`。M-01〜M-261、約 200 行。番号順ではない）を型で分けた。

### 2.1 M-252〜M-256 の型

直近 5 件は 1 つの型ではなく 4 つに分かれる（行の冒頭を照合した）。

| 計測点 | 型 | 過去の同じ型 |
|---|---|---|
| M-253（DES-006 ・DES-002 の as-built が実装と逆） | B 実装を読まずに as-built を書く | 下表 B |
| M-254（study §1-4 が CHANGE-250 後の Origin の門を引かずに書いた） | A 一次資料を開かずに主張を写す | 下表 A |
| M-252（a）（注記を数で書き後の変更で失効）・(b)（母集団を名指さない） | F 母集団・件数 | 下表 F |
| M-255（置き換えを利用者に任せた文面） | 手置換に頼る文面 | M-165 ・M-239（3 件目） |
| M-256（「かつ／または」なし・同じ文書に 2 版の条件） | D 同一文書内の矛盾 | 下表 D |

### 2.2 3 回以上出ている型と防ぎ方の案

| 型 | 計測点 | 既存の規約 ・検査 | 防ぎ方の案 |
|---|---|---|---|
| A 一次資料を開かずに要約 ・調査 ・前任のメモから写す | M-06, 27, 30, 31, 82, 103, 128, 129, 138, 149, 151, 176, 202, 241, 254（15 件） | playbook §4.34 ・§4.57 ・§4.65。検査なし | テンプレート: 事実の前提ごとに一次資料（ファイル:行 か コミット）を書く欄。正規表現では見られない |
| B 実装を読まずに as-built を書く | M-60, 74, 77, 100, 104, 107, 126, 148, 150, 152, 155, 173, 248, 250, 253（15 件） | §4.26 ・§4.54 ・§4.58。`check-code-doc-refs.sh` は ID の実在だけ | 規約（受理のチェックリスト）: as-built の文にコードの分岐と計測日を添える（§4.54 の拡張） |
| C 名指したファイル ・節 ・ID が無い ・違うことを言う | M-37, 45, 46, 101, 146a, 147, 183, 188, 191, 212, 219, 225, 236（13 件） | §4.9 ・§4.55 ・§4.68 ・§4.71。`check-doc-refs.sh` は `CLAUDE.md` ・`.claude/` ・root `*.md` だけ | 検査: `check-doc-refs.sh` の走査を `docs/instructions/` とセッションのプロンプトへ広げ、パスと § 番号を解決する（最も機械化しやすい穴） |
| D 同一文書内の矛盾 ・一部だけの改訂 | M-39, 40, 47, 49, 51, 55, 81, 91, 96, 110, 167, 180, 184, 204, 223, 256, 259（17 件） | §4.48。`check-instruction-format.sh` は版数だけ | テンプレート（範囲 ・禁止 ・例外を 1 表に置き他節は参照）＋ 小さな検査（DoD の「計 N 項目」とチェックリストの ID 数の照合＝M-39 ・M-47） |
| E 写しの未更新（登録簿 §1/§4 ・ボードの「次に採番」 ・版の履歴） | M-16, 17, 20, 24, 63, 95, 142, 181, 193, 211, 240（11 件） | D-277 ・E-114。M-95 だけ機械化 | 検査: 採番の 3 か所（登録簿のカウンタ ・§4 の履歴 ・ボードのセル）を照合。M-181 → M-193 → M-240 と規約だけでは止まっていない |
| F 母集団の取り違え ・数え直さずに数を書く | M-07, 15, 39, 62, 67, 79, 86, 89, 105, 108, 112, 133, 145, 168, 170, 172, 187, 203, 214, 215, 220, 233, 252b, 261（24 件） | §4.32 ・§4.40 ・§4.59 ・§4.66 ・§4.75 | テンプレート: 数ごとに「母集団の取り方（コマンド逐語）」の欄 |
| G 否定走査の語 ・範囲 | M-04, 13, 168, 224, 238, 246, 247（7 件） | §4.78（新設）・review-checklist §8 | テンプレート: 走査語を 5 つの形で並べる欄。§4.78 の後も M45 の教訓で再発 |
| H 既存の契約 ・裁定の見落とし | M-52, 55, 65, 72, 99, 132, 144, 177, 190, 232, 245, 251（12 件） | §4.51 | テンプレート: 「触れる契約（grep の結果）」の欄 |
| I 満たせない ・両立しない条件 | M-78, 91, 189, 195, 214, 249（6 件） | §4.30 ・§4.67 | テンプレート: 問いかけの 1 行 |
| J 成果物が受け手に届かない | M-118, 141, 163, 164, 166, 169, 192（7 件） | §4.60 ・§4.62 | 規約のみ（機械化の手が見当たらない） |
| K 書式（強調の閉じ忘れ ・表の列ずれ） | M-18, 50, 57, 115（4 件） | `check-md-emphasis.sh` ・`check-followup-backlog.sh` で機械化済み | 対応不要 |

型 C と E は規約を足しても再発しており、検査で防ぐ型である。A ・B ・F は機械で見られず、テンプレートの欄で書き手に一次資料と母集団を書かせる型である。型の分け方は 1 人の読みであり、境界の行（例: M-168 は F と G の両方）は重複して数えている。

---

## 3. 教訓の材料（段 3）

`grep -n 'lessons-to-log' docs/handover/followup-backlog.md` の M45 のサブと束の行。束 1 ・束 2 は教訓の行を持たない（完了報告に教訓の節が無い）。M45-01 は既に E-718〜E-720 として log に入っている（`retrospective-log.md:2648-2650`）。`D/` は `docs/handover/retrospective-digest-` の略。

| 教訓 | 要旨 | 重なる ・失効させる digest の項 | 関係 |
|---|---|---|---|
| m45-02-1 | 否定走査は変えた語そのままで、範囲は履歴を除くリポジトリ全体 | `D/mechanized.md:168`（§4.78 の 5 つの形）／ `D/mechanized.md:68`「走査対象は…3 系統」 | §4.78 を補強。:68 を失効させる（3 系統では scripts/ ・.github/ ・Makefile が漏れる） |
| m45-02-2 | 落ちた flaky の実行の事象列を残す | `D/verify-and-report.md:41`（E-216） | 補強 |
| m45-02-3 | シグナルの実験は対象のプロセスグループの実在を確かめる | — | 新規 |
| m45-02-4 | ポートを見る道具が環境に在るかを先に確かめる | `D/acceptance-and-ledgers.md:44`（E-84）に近い | 新規 |
| m45-03-1 | 2 経路で同じ位置の同じ部品は `useState` を持ち越す。行き先の画面を E2E で見る | `D/writing-instructions.md:81`（E-306） | 補強 |
| m45-03-2 | godoc の後半だけ直すと前半が古いまま残る。撤回した語で grep する | `D/kits-and-handover.md:46`（E-277）・`D/verify-and-report.md:73` | 重複 |
| m45-04-1 | ファイルを動かしたら旧名を否定走査の語に足す | `D/mechanized.md:168`（E-718） | 重複 |
| m45-04-2 | 散在の検査は検査のために書いた注記も数える。注記で引用しない | `D/verify-and-report.md:67`（E-655）・:73（E-617） | 重複 |
| m45-05-1 | 推移依存を 1 つ上げると複数が動く。lock の集合を diff する | — | 新規 |
| m45-05-2 | 待つ条件は届くことを確かめてから書く | `D/acceptance-and-ledgers.md:82`（E-645）に近い | 新規 |
| m45-05-3 | テスト基盤の大きな版上げは緑のまま検出力を下げうる | `D/verify-and-report.md:30`（E-173） | 補強 |
| m45-05-4 | 数える grep を head で切らない（再発） | `D/verify-and-report.md:46`（E-284）・`D/mechanized.md:39,152` | 重複。再発しているので mechanized :152 の「機械化済み」が効いていない疑い |
| bundle3-1 | 緑が 2 つ同じに見えるとき、区別するものを報告する | `D/acceptance-and-ledgers.md:44`（E-84）・`D/verify-and-report.md:27`（E-182） | 補強 |
| bundle3-2 | 衝突のある PR ではワークフローが起動しない | — | 新規 |
| bundle3-3 | 環境依存の spec は、環境を揃える前に spec の前提を外す | `D/verify-and-report.md:30` に近い | 新規 |

計 15 件＝重複 4 ・補強 5 ・新規 5 ・失効させる 1（m45-02-1 が `D/mechanized.md:68` を失効させる。補強と兼ねる）。m45-05-4 は既存の「機械化済み」の扱いを見直す材料になる。

---

## 4. 重さの観測 2 回目（段 4）

### 4.1 比（手順書 §3.1 の awk をそのまま使った）

3 本とも `git log --first-parent --oneline main` に在ることを確かめた（上から 11 ・15 ・16 行目）。

| サブ | マージ | 製品 | テスト | プロセス | 回 |
|---|---|---|---|---|---|
| `M49-02` | `295fbfe` | 1,378 行（30） | 1,409 行（16） | 766 行（7） | 初回 |
| `M45-03` | `80038f6` | 392 行（21） | 1,038 行（16） | 746 行（4） | 初回 |
| `M43-07` | `33bbfcc` | 286 行（6） | 660 行（8） | 645 行（4） | 初回 |
| `M45-01` | `32ee78c` | 593 行（12） | 509 行（11） | 552 行（4） | 初回 |
| `M45-02` | `6239506` | 293 行（9） | 169 行（11） | 1,081 行（12） | 今回 |
| `M45-04` | `4fdc2a6` | 328 行（20） | 308 行（9） | 556 行（4） | 今回 |
| `M45-05` | `ea67bb2` | 364 行（9） | 14 行（2） | 1,167 行（8） | 今回 |

読み:

- `M45-04` は初回の型どおり（プロセス 556 行・4 ファイル）。
- `M45-02` と `M45-05` はプロセスが 1,000 行を超え、初回の帯（550〜770 行）を外れた。ファイル数も 12 ・8 と増えた。`M45-02` は検査 ・規約の文書を直すサブ、`M45-05` は依存の版上げ（製品 364 行の大半は lock）で、もともとプロセスの側に重さが寄る種類である。⇒ サブの種類で帯が分かれる可能性があり、7 本ではまだ傾向と言えない。
- 製品 ＋ テストに対するプロセスの比は、初回 4 本が 0.27〜0.68、今回 3 本が 2.34 ・0.87 ・3.09。

### 4.2 黄信号 3 つ

| # | 判定 | 根拠（母集団 ・出典） |
|---|---|---|
| (a) メタファイル数が増加傾向 | 点灯の手前（要観察） | §4.1 の `mf`: 初回 7 ・4 ・4 ・4 → 今回 12 ・4 ・8。上がったのは文書 ・依存のサブで、機能のサブ（M45-04）は 4 のまま。サンプル 7 本 |
| (b) 検査の増加率が機能の増加率を上回る | 点灯 | `docs/audits/scale-health-baseline.md` §2.7「常設検査の本数」第5回 10 → 第8回 20（+100%）。§1.1 の製品コード `go_prod` ＋ `ts_prod` 59,476 → 69,281（+16.5%）。第5〜8回（§0.2.1 が読む対象とする回）。§1.2 `scc` を使っても `scc_go` ＋ `scc_ts` は 148,713 → 173,725（+16.8%）で結論は同じ。新しくは数えていない |
| (c) 改善レーンが「プロセスのプロセス」ばかり | 点灯 | 束 1 `docs/progress/20261001-improvement-lane-m45-bundle-1-completion-report.md` §1.1-1.3: 製品 ・利用者向け 0 ／ プロセス 27。束 2 `20261001-…-bundle-2-…` §1.1-1.3: 0 ／ 21。束 3 `20261011-…-bundle-3-…` §1.1-1.2: 1 ／ 9（`password-initial-setup-unauthenticated-window`＝README と dist-readme に 1 行）。計 1 ／ 57 |

数え方の注: 束 2 の 21 はクローズ報告の 18（台帳の行だけ）に、P-1〜P-7 の行と digest の再蒸留（D-1095）を足した数。`docs/legal/` の判断記録（束 2）は利用者に見えない内部記録としてプロセスに数えた。

### 4.3 測れなかったもの

セッションの使用量（トークン）はリポジトリから取れない（手順書 §3.1 の注）。開発者が見られるなら併記してほしい。

---

## 5. 完了条件の確認

| 条件 | 結果 |
|---|---|
| 段 1 の 9 対象すべてに結果 | §1.1〜§1.9（0 件の対象は見た範囲と 0 件を書いた） |
| 段 2 ・3 ・4 に結果 | §2 ・§3 ・§4（測れなかったものは §4.3） |
| 何も消していない ・移していない | §8 の差分のとおり 2 ファイルの追加だけ |
| 検査が緑 | §8 |

---

## 6. 開発者に決めてほしいこと

推しはすべて「推し。ただし指定ではない」。

| # | 何を | なぜ | 推し |
|---|---|---|---|
| 1 | `web/CLAUDE.md:109` と `AGENTS.md:31-33` を直すか | 前者は実態と逆、後者はフェーズ5 なのにフェーズ3 と書く（§1.1 の 1-1 ・1-2） | 直す。推し。ただし指定ではない |
| 2 | `AGENTS.md` の残りの直し（1-3〜1-12）をまとめて 1 本の束にするか | どれも低いが、正本が古い数 ・古い正本名を持つ | 次の改善レーンの束へまとめる。推し。ただし指定ではない |
| 3 | `CLAUDE.md` 削除の段 3 の判定日（2026-10-03）が過ぎた扱い | 判定日を過ぎたまま保留になっている（1-6） | 新しい判定日を決める。推し。ただし指定ではない |
| 4 | settings.json の allow を削るか（npm/yarn/npx 8 件 ・pnpm 重複 16 件 ・不在ツール 3 件） | 方針と矛盾する許可・重複が残る（2-1〜2-3） | 消す。推し。ただし指定ではない |
| 5 | `next_milestone_kit` を `old/` へ移すか | M24 以降 1 本もキットを作っていない（4-1） | 使う条件を書いて残すか移すかは開発者の運用次第。推しは `old/` へ移す。推し。ただし指定ではない |
| 6 | 検査の死んだ例外とベースライン（5-1 ・5-2 ・5-3）を直すか | 緑の意味が薄れる（ベースライン 60 行の余白・効かない例外 9 件） | 直す（並走が少ない手番で）。推し。ただし指定ではない |
| 7 | 寿命が過ぎた ・型に無い文書の置き場（8-1 ・8-2 ・5-6） | 寿命の定めを満たした | 8-2 は archive へ、8-1 は改名、5-6 の June の 2 本は phase 置き場へ。8-3 ・8-4 は残す。推し。ただし指定ではない |
| 8 | settings の迂回の穴（`xargs` ・`cp` ・`mv` 経由、`Edit` の `.ssh`） | セキュリティの判断は自己判断しない（AGENTS.md §10） | 開発者が見る。推しは `Edit(/root/.ssh/**)` 等の deny を足す。推し。ただし指定ではない |
| 9 | 段 2 の型 C ・E を検査で防ぐか | 規約だけで再発が止まっていない（C 13 件 ・E 11 件） | C は `check-doc-refs.sh` の走査を広げる、E は採番 3 か所の照合を足す。推し。ただし指定ではない |
| 10 | 黄信号 (b) ・(c) が点灯したことの扱い | 検査が 2 倍、製品は 1.17 倍。改善レーンの 57 項目中 56 がプロセス | 次の束は検査の新設を止め、既存の検査の結線（5-4 ・5-5）と例外の掃除に寄せる。推し。ただし指定ではない |

---

## 7. 設計卓への請求

番号は振っていない。必要なものは設計卓が付けてほしい。

1. ボード §4 の消し線 ・クローズ（§1.9 の 9-1〜9-5: P-10 ・P-23 ・P-24 ・P-44 ・P-45 ・P-46 ・P-47 ・P-55 ・P-57 ・P-58 ・P-59 ・P-60）。
2. followup の状態の更新（9-6 ・9-7 (2) ・9-8 ・9-9 の状態列 ・`manual-image-gate-…` (b)）と、条件が過ぎて直っていない `model-combo-enum-sync-comment-stale` の割り当て直し（9-13）。
3. M45 の教訓のバッチ（§3 の 15 件。`D/mechanized.md:68` の失効と `D/mechanized.md:152` の扱いの見直しを含む）。
4. `rules-work-map.md` の版上げ（9-10）と docs-map ・code-facts の再生成（9-11）。
5. 段 2 の型 C ・E の検査案を起票するかの判断（起票するなら followup の行番号 ・裁定番号）。
6. 本セッションを記録する裁定番号（必要なら）と、計測点の番号（本セッションの報告に計測点に当たる誤りは無い）。
7. 次回のプロセス見直しで §4.1 の表を伸ばすため、手順書 §3.4 の表へ今回の 3 行を足すか（手順書の改訂は本セッションの範囲外）。

---

## 8. 差分と検査の結果

コミット前の `git diff --stat`（新規の報告は `git add -N` で数に入れた）:

```
 .../20261012-process-review-1-completion-report.md | 339 +++++++++++++++++++++
 docs/progress/progress-log.md                      |   6 +
 2 files changed, 345 insertions(+)
```

検査（コミット前の作業ツリー）:

| 検査 | 結果 |
|---|---|
| `check-artifact-integrity.sh` | 違反なし |
| `check-md-emphasis.sh` | 違反なし（現在 50 行 / ベースライン 110 行＝§1.5 の 5-1） |
| `check-doc-refs.sh` | dead reference なし |
| `check-doc-inventory.sh` | 型に無いファイル 1 件＝`docs/progress/M48-08-alias-collisions-report.md`（既存。§1.8 の 8-1。本報告は型に合う） |
| `check-progress-log-index.sh` | 違反なし |
| `check-completion-report-md-emphasis.sh` | 違反なし |

---

*以上。配置 `docs/progress/20261012-process-review-1-completion-report.md`。*
