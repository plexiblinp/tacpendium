# 整理: クローズした MS の文書を `phase5/` へ移す — 完了報告

| 項目 | 内容 |
|---|---|
| 日付 | 2026-11-15（投入プロンプトの日付＝2026-11-10・`D-1316`） |
| 担当 | 整理のセッション（製造 CLI。武装なし） |
| ブランチ | `claude/admiring-fermi-cnq8gj`（後述 §1） |
| 対象の MS | `M42` ・`M44` ・`M45` ・`M46` ・`M47` ・`M48` ・`M49` ・`M50` ・`M51` ・`M52` ・`M53` ・`M57` |
| 結果 | **431 エントリ（git の追跡ファイル 582 本）を移した。rename 582 本はすべて類似度 100%。参照 30 か所を直した。検査は前後で同じ（緑）。段 (ii) 緑** |

## 1. 最初にすること の結果

1. `git status -sb` → `## claude/admiring-fermi-cnq8gj`。**main でも detached HEAD でもないため `git switch -c claude/cleanup-phase5-closed-ms` は打たなかった**（プロンプトの条件どおり）。このセッションに割り当てられた `claude/` ブランチにコミットし、そのブランチへ push する（`claude/cleanup-phase5-closed-ms` は作っていない）。
2. `grep -n 'D-1316' docs/process/parallel-board.md` → 611 行 ・1695 行 ・1696 行（設計卓のブランチは main 入り済み）。
3. 走っている製造は無い — 開発者の回答「無い（進めてよい）」。
4. `check-artifact-integrity.sh` → 結果: 違反なし。
5. `phase5-overview` §3 の実査: 対象 12 MS はどれも「完了」（`M50` ・`M52` は行の先頭が受理の記述だが、行の中に「`M50` をクローズした（`D-1283`）」「`M52` をクローズした（`D-1299`）」がある）。クローズ報告 `docs/handover/m{42,44〜53,57}-close-report.md` も 12 本在る。`M41` は進行中、`M43` ・`M54`〜`M56` は動いている。**食い違いなし**。

## 2. Plan の承認

Plan Mode で一覧（元 → 先の全数 ・直す参照 ・直さない参照 ・設計卓が直す行）を示し、承認を得た。

> 開発者の回答（AskUserQuestion）:
> - 「手順 3 の確認です。いま走っている製造のセッション…はありますか？」→ **「無い（進めてよい）」**
> - 「コードのコメントの中に移すファイルのパスが 3 か所あります…docs/progress/phase5/ へ直しますか？」→ **「直す（推奨）」**
>
> ExitPlanMode → **「User has approved your plan.」**（Plan の本文＝本報告の §3〜§6 と同じ内容）

## 3. 先例の形と合わせ方

| 元 | 先 | 先例 |
|---|---|---|
| `docs/instructions/<MS>-*.md` | `docs/instructions/phase5/` | `docs/instructions/phase4/`（フラット） |
| `docs/instructions/reviews/<MS>-*` | `docs/instructions/phase5/reviews/` | `docs/instructions/phase4/reviews/` |
| `docs/progress/<MS>-*` ・小文字の `m<NN>-*-review*.md` ・撮影 ・モックのフォルダ | `docs/progress/phase5/` | `docs/progress/phase4/`（小文字のレビューも同じ所に在る） |
| `docs/handover/design-reports/*-m<NN>-*-design-exceptions.md` | `docs/handover/design-reports/phase5/` | `docs/handover/design-reports/phase4/`（設計伝達レポートの先例は `docs/handover/phase4/` ではなくこちら） |

- フォルダ 10 個（`M42-03-shots/` ・`M44-01-mock/` ・`M44-02`〜`05-shots/` ・`M47-01-mock/` ・`M48-01-mock/` ・`M48-06-screens/` ・`M48-07-screens/`）はフォルダごと移した（中の 161 ファイルの名前と並びはそのまま）。
- 設計伝達レポートは名前が日付で始まるが、プロンプトの表が「対象の MS のもの」を移す対象に挙げているので移した。
- **移さなかったもの**: `M41` ・`M43` ・`M54`〜`M56` の文書全部、`phase5-overview.md`、日付で始まる文書（例 `docs/progress/20260927-M48-08-alias-collisions-report.md` ・`docs/progress/20261001-improvement-lane-m45-bundle-1-completion-report.md` ほか）、`docs/handover/m*-close-report.md`、`progress-log.md` ・`progress-summary.md`。
- 移し方: `mkdir -p` → `mv`（一覧を 1 行ずつ回した。先に同じ名前が在ったものは 0 件）→ `git add -A`。`git rm` ・`git mv` は使っていない。

## 4. 移した数＝431 エントリ（ファイル 421 ＋ フォルダ 10）＝追跡ファイル 582 本

| 置き場 | エントリ | 追跡ファイル |
|---|---:|---:|
| `docs/instructions/` → `phase5/` | 99 | 99 |
| `docs/instructions/reviews/` → `phase5/reviews/` | 77 | 77 |
| `docs/progress/` → `phase5/` | 180（フォルダ 10 を含む） | 331 |
| `docs/handover/design-reports/` → `phase5/` | 75 | 75 |
| **合計** | **431** | **582** |

### 4.1 全数の一覧

#### `docs/instructions/` → `docs/instructions/phase5/`（99 件）

- **M42**（7）: `M42-01-safety-net-decision-material.md` ・`M42-02-pre-migration-snapshot-and-startup-guidance.md` ・`M42-03-manual-backup-and-in-app-restore.md` ・`M42-04-forward-compat-check-from-v010.md` ・`M42-05-usermanual-backup-and-restore.md` ・`M42-06-backup-api-guard-and-repeat.md` ・`M42-overview.md`
- **M44**（6）: `M44-01-screen-quality-mock.md` ・`M44-02-list-and-mycombo.md` ・`M44-03-combo-editor-tabs.md` ・`M44-04-virtual-controller-preset-labels.md` ・`M44-05-layout-width-and-page-titles.md` ・`M44-overview.md`
- **M45**（7）: `M45-01-startup-wiring-and-shutdown.md` ・`M45-02-test-infra-and-ci.md` ・`M45-03-combo-save-and-validation.md` ・`M45-04-duplicated-constants.md` ・`M45-05-dependency-updates.md` ・`M45-RESEARCH-01-internal-quality-inventory.md` ・`M45-overview.md`
- **M46**（5）: `M46-02-work-map-and-test-stages.md` ・`M46-03-playbook-split-by-work.md` ・`M46-04-retrospective-digest-by-work.md` ・`M46-RESEARCH-01-rules-and-test-map.md` ・`M46-overview.md`
- **M47**（7）: `M47-01-condition-panel-mock.md` ・`M47-02-condition-panel-clarity.md` ・`M47-03-suggestion-cancel-and-warning.md` ・`M47-04-filler-only-and-safe-jump.md` ・`M47-05-suggestion-filters-and-data.md` ・`M47-RESEARCH-01-setplay-suggestion-facts.md` ・`M47-overview.md`
- **M48**（10）: `M48-01-facts-and-screens.md` ・`M48-02-combo-screens-wording-and-layout.md` ・`M48-03-punish-gameupdate-import-trash.md` ・`M48-04-settings-screen-tidy.md` ・`M48-05-user-select-server-session.md` ・`M48-06-vc-preset-label-missing.md` ・`M48-07-small-screen-fixes.md` ・`M48-08-preset-alias-derived-and-priority.md` ・`M48-RESEARCH-01-preset-alias-missing-rows.md` ・`M48-overview.md`
- **M49**（5）: `M49-01-version-single-source.md` ・`M49-02-update-notification.md` ・`M49-03-update-notice-highlight.md` ・`M49-RESEARCH-01-update-notification-facts.md` ・`M49-overview.md`
- **M50**（8）: `M50-01-theme-foundation.md` ・`M50-02-recolor-combo.md` ・`M50-03-recolor-punish-setplay-setup.md` ・`M50-04-recolor-input-tag-preset.md` ・`M50-05-recolor-remaining-and-shared.md` ・`M50-06-open-theme-gate.md` ・`M50-RESEARCH-01-color-inventory.md` ・`M50-overview.md`
- **M51**（7）: `M51-01-language-foundation.md` ・`M51-02a-hardcode-editors-and-shared-parts.md` ・`M51-02b-hardcode-punish-intake-export.md` ・`M51-02c-hardcode-rest-header-wizard.md` ・`M51-03-add-chinese-korean.md` ・`M51-RESEARCH-01-i18n-inventory.md` ・`M51-overview.md`
- **M52**（24）: `M52-01-code-doc-id-ref-check.md` ・`M52-02-safety-net-tests.md` ・`M52-03-split-service-combo.md` ・`M52-04-combo-error-path-fixes.md` ・`M52-05-import-commit-order.md` ・`M52-06-split-csvcore-decoderow.md` ・`M52-07-split-setplay-suggestforcombo.md` ・`M52-08-split-api-setplay-getsuggestions.md` ・`M52-09-split-cmd-runonce.md` ・`M52-10-listen-and-shutdown-fixes.md` ・`M52-11-split-api-combo-list.md` ・`M52-12-split-punishfinder-scan.md` ・`M52-13-split-service-config-update.md` ・`M52-14-split-seedgen-resolvecharacter.md` ・`M52-15-split-cmd-seedgen-run.md` ・`M52-16-split-setplay-suggestion-section.md` ・`M52-17-split-combo-editor-basic-fields.md` ・`M52-18-split-combo-editor.md` ・`M52-19-split-physical-input-provider.md` ・`M52-20-split-setup-editor-page.md` ・`M52-21-split-punish-tree.md` ・`M52-RESEARCH-01-split-inventory.md` ・`M52-RESEARCH-02-ts-wave-inventory.md` ・`M52-overview.md`
- **M53**（10）: `M53-01-ci-security-scans.md` ・`M53-02-http-entry-hardening.md` ・`M53-03-login-rate-limit.md` ・`M53-04-datadir-permissions.md` ・`M53-05-pnpm-10-and-devcontainer-base.md` ・`M53-06-echo-v5-migration.md` ・`M53-07-dependency-updates-after-unfreeze.md` ・`M53-08-zod-3-to-4.md` ・`M53-RESEARCH-01-dependency-support-inventory.md` ・`M53-overview.md`
- **M57**（3）: `M57-01-write-integrity-fixes.md` ・`M57-02-input-limits.md` ・`M57-overview.md`

#### `docs/instructions/reviews/` → `docs/instructions/phase5/reviews/`（77 件）

- **M42**（6）: `M42-01-review-checklist.md` ・`M42-02-review-checklist.md` ・`M42-03-review-checklist.md` ・`M42-04-review-checklist.md` ・`M42-05-review-checklist.md` ・`M42-06-review-checklist.md`
- **M44**（5）: `M44-01-review-checklist.md` ・`M44-02-review-checklist.md` ・`M44-03-review-checklist.md` ・`M44-04-review-checklist.md` ・`M44-05-review-checklist.md`
- **M45**（5）: `M45-01-review-checklist.md` ・`M45-02-review-checklist.md` ・`M45-03-review-checklist.md` ・`M45-04-review-checklist.md` ・`M45-05-review-checklist.md`
- **M46**（3）: `M46-02-review-checklist.md` ・`M46-03-review-checklist.md` ・`M46-04-review-checklist.md`
- **M47**（5）: `M47-01-review-checklist.md` ・`M47-02-review-checklist.md` ・`M47-03-review-checklist.md` ・`M47-04-review-checklist.md` ・`M47-05-review-checklist.md`
- **M48**（8）: `M48-01-review-checklist.md` ・`M48-02-review-checklist.md` ・`M48-03-review-checklist.md` ・`M48-04-review-checklist.md` ・`M48-05-review-checklist.md` ・`M48-06-review-checklist.md` ・`M48-07-review-checklist.md` ・`M48-08-review-checklist.md`
- **M49**（3）: `M49-01-review-checklist.md` ・`M49-02-review-checklist.md` ・`M49-03-review-checklist.md`
- **M50**（6）: `M50-01-review-checklist.md` ・`M50-02-review-checklist.md` ・`M50-03-review-checklist.md` ・`M50-04-review-checklist.md` ・`M50-05-review-checklist.md` ・`M50-06-review-checklist.md`
- **M51**（5）: `M51-01-review-checklist.md` ・`M51-02a-review-checklist.md` ・`M51-02b-review-checklist.md` ・`M51-02c-review-checklist.md` ・`M51-03-review-checklist.md`
- **M52**（21）: `M52-01-review-checklist.md` ・`M52-02-review-checklist.md` ・`M52-03-review-checklist.md` ・`M52-04-review-checklist.md` ・`M52-05-review-checklist.md` ・`M52-06-review-checklist.md` ・`M52-07-review-checklist.md` ・`M52-08-review-checklist.md` ・`M52-09-review-checklist.md` ・`M52-10-review-checklist.md` ・`M52-11-review-checklist.md` ・`M52-12-review-checklist.md` ・`M52-13-review-checklist.md` ・`M52-14-review-checklist.md` ・`M52-15-review-checklist.md` ・`M52-16-review-checklist.md` ・`M52-17-review-checklist.md` ・`M52-18-review-checklist.md` ・`M52-19-review-checklist.md` ・`M52-20-review-checklist.md` ・`M52-21-review-checklist.md`
- **M53**（8）: `M53-01-review-checklist.md` ・`M53-02-review-checklist.md` ・`M53-03-review-checklist.md` ・`M53-04-review-checklist.md` ・`M53-05-review-checklist.md` ・`M53-06-review-checklist.md` ・`M53-07-review-checklist.md` ・`M53-08-review-checklist.md`
- **M57**（2）: `M57-01-review-checklist.md` ・`M57-02-review-checklist.md`

#### `docs/progress/` → `docs/progress/phase5/`（180 件）

- **M42**（14）: `M42-01-completion-report.md` ・`M42-01-report.md` ・`M42-02-completion-report.md` ・`M42-03-completion-report.md` ・`M42-03-shots/` ・`M42-04-completion-report.md` ・`M42-05-completion-report.md` ・`M42-06-completion-report.md` ・`m42-01-review.md` ・`m42-02-review.md` ・`m42-03-review.md` ・`m42-04-review.md` ・`m42-05-review.md` ・`m42-06-review.md`
- **M44**（18）: `M44-01-completion-report.md` ・`M44-01-mock/` ・`M44-01-report.md` ・`M44-02-completion-report.md` ・`M44-02-shots/` ・`M44-03-completion-report.md` ・`M44-03-shots/` ・`M44-04-completion-report.md` ・`M44-04-shots/` ・`M44-05-completion-report.md` ・`M44-05-shots/` ・`m44-01-review.md` ・`m44-02-review-2.md` ・`m44-02-review.md` ・`m44-03-review.md` ・`m44-04-review-2.md` ・`m44-04-review.md` ・`m44-05-review.md`
- **M45**（11）: `M45-01-completion-report.md` ・`M45-02-completion-report.md` ・`M45-03-completion-report.md` ・`M45-04-completion-report.md` ・`M45-05-completion-report.md` ・`M45-RESEARCH-01-report.md` ・`m45-01-review.md` ・`m45-02-review.md` ・`m45-03-review.md` ・`m45-04-review.md` ・`m45-05-review.md`
- **M46**（7）: `M46-02-completion-report.md` ・`M46-03-completion-report.md` ・`M46-04-completion-report.md` ・`M46-RESEARCH-01-report.md` ・`m46-02-review.md` ・`m46-03-review.md` ・`m46-04-review.md`
- **M47**（13）: `M47-01-completion-report.md` ・`M47-01-mock/` ・`M47-01-report.md` ・`M47-02-completion-report.md` ・`M47-03-completion-report.md` ・`M47-04-completion-report.md` ・`M47-05-completion-report.md` ・`M47-RESEARCH-01-report.md` ・`m47-01-review.md` ・`m47-02-review.md` ・`m47-03-review.md` ・`m47-04-review.md` ・`m47-05-review.md`
- **M48**（21）: `M48-01-completion-report.md` ・`M48-01-mock/` ・`M48-01-report.md` ・`M48-02-completion-report.md` ・`M48-03-completion-report.md` ・`M48-04-completion-report.md` ・`M48-05-completion-report.md` ・`M48-06-completion-report.md` ・`M48-06-screens/` ・`M48-07-completion-report.md` ・`M48-07-screens/` ・`M48-08-completion-report.md` ・`M48-RESEARCH-01-report.md` ・`m48-01-review.md` ・`m48-02-review.md` ・`m48-03-review.md` ・`m48-04-review.md` ・`m48-05-review.md` ・`m48-06-review.md` ・`m48-07-review.md` ・`m48-08-review.md`
- **M49**（7）: `M49-01-completion-report.md` ・`M49-02-completion-report.md` ・`M49-03-completion-report.md` ・`M49-RESEARCH-01-report.md` ・`m49-01-review.md` ・`m49-02-review.md` ・`m49-03-review.md`
- **M50**（13）: `M50-01-completion-report.md` ・`M50-02-completion-report.md` ・`M50-03-completion-report.md` ・`M50-04-completion-report.md` ・`M50-05-completion-report.md` ・`M50-06-completion-report.md` ・`M50-RESEARCH-01-report.md` ・`m50-01-review.md` ・`m50-02-review.md` ・`m50-03-review.md` ・`m50-04-review.md` ・`m50-05-review.md` ・`m50-06-review.md`
- **M51**（11）: `M51-01-completion-report.md` ・`M51-02a-completion-report.md` ・`M51-02b-completion-report.md` ・`M51-02c-completion-report.md` ・`M51-03-completion-report.md` ・`M51-RESEARCH-01-report.md` ・`m51-01-review.md` ・`m51-02a-review.md` ・`m51-02b-review.md` ・`m51-02c-review.md` ・`m51-03-review.md`
- **M52**（44）: `M52-01-completion-report.md` ・`M52-02-completion-report.md` ・`M52-03-completion-report.md` ・`M52-04-completion-report.md` ・`M52-05-completion-report.md` ・`M52-06-completion-report.md` ・`M52-07-completion-report.md` ・`M52-08-completion-report.md` ・`M52-09-completion-report.md` ・`M52-10-completion-report.md` ・`M52-11-completion-report.md` ・`M52-12-completion-report.md` ・`M52-13-completion-report.md` ・`M52-14-completion-report.md` ・`M52-15-completion-report.md` ・`M52-16-completion-report.md` ・`M52-17-completion-report.md` ・`M52-18-completion-report.md` ・`M52-19-completion-report.md` ・`M52-20-completion-report.md` ・`M52-21-completion-report.md` ・`M52-RESEARCH-01-report.md` ・`M52-RESEARCH-02-report.md` ・`m52-01-review.md` ・`m52-02-review.md` ・`m52-03-review.md` ・`m52-04-review.md` ・`m52-05-review.md` ・`m52-06-review.md` ・`m52-07-review.md` ・`m52-08-review.md` ・`m52-09-review.md` ・`m52-10-review.md` ・`m52-11-review.md` ・`m52-12-review.md` ・`m52-13-review.md` ・`m52-14-review.md` ・`m52-15-review.md` ・`m52-16-review.md` ・`m52-17-review.md` ・`m52-18-review.md` ・`m52-19-review.md` ・`m52-20-review.md` ・`m52-21-review.md`
- **M53**（17）: `M53-01-completion-report.md` ・`M53-02-completion-report.md` ・`M53-03-completion-report.md` ・`M53-04-completion-report.md` ・`M53-05-completion-report.md` ・`M53-06-completion-report.md` ・`M53-07-completion-report.md` ・`M53-08-completion-report.md` ・`M53-RESEARCH-01-report.md` ・`m53-01-review.md` ・`m53-02-review.md` ・`m53-03-review.md` ・`m53-04-review.md` ・`m53-05-review.md` ・`m53-06-review.md` ・`m53-07-review.md` ・`m53-08-review.md`
- **M57**（4）: `M57-01-completion-report.md` ・`M57-02-completion-report.md` ・`m57-01-review.md` ・`m57-02-review.md`

#### `docs/handover/design-reports/` → `docs/handover/design-reports/phase5/`（75 件）

- **M42**（5）: `20260923-m42-02-design-exceptions.md` ・`20260923-m42-04-design-exceptions.md` ・`20260926-m42-03-design-exceptions.md` ・`20260926-m42-06-design-exceptions.md` ・`20260927-m42-05-design-exceptions.md`
- **M44**（4）: `20260923-m44-02-design-exceptions.md` ・`20260923-m44-03-design-exceptions.md` ・`20260923-m44-04-design-exceptions.md` ・`20260925-m44-05-design-exceptions.md`
- **M45**（5）: `20261001-m45-01-design-exceptions.md` ・`20261002-m45-03-design-exceptions.md` ・`20261004-m45-02-design-exceptions.md` ・`20261004-m45-04-design-exceptions.md` ・`20261011-m45-05-design-exceptions.md`
- **M46**（3）: `20260923-m46-02-design-exceptions.md` ・`20260924-m46-03-design-exceptions.md` ・`20260925-m46-04-design-exceptions.md`
- **M47**（5）: `20260926-m47-01-design-exceptions.md` ・`20260926-m47-02-design-exceptions.md` ・`20260927-m47-03-design-exceptions.md` ・`20260927-m47-04-design-exceptions.md` ・`20260928-m47-05-design-exceptions.md`
- **M48**（8）: `20260926-m48-01-design-exceptions.md` ・`20260926-m48-02-design-exceptions.md` ・`20260926-m48-03-design-exceptions.md` ・`20260927-m48-04-design-exceptions.md` ・`20260927-m48-05-design-exceptions.md` ・`20260927-m48-06-design-exceptions.md` ・`20260927-m48-07-design-exceptions.md` ・`20260927-m48-08-design-exceptions.md`
- **M49**（3）: `20261001-m49-01-design-exceptions.md` ・`20261002-m49-02-design-exceptions.md` ・`20261014-m49-03-design-exceptions.md`
- **M50**（6）: `20261104-m50-01-design-exceptions.md` ・`20261105-m50-02-design-exceptions.md` ・`20261106-m50-03-design-exceptions.md` ・`20261106-m50-04-design-exceptions.md` ・`20261106-m50-05-design-exceptions.md` ・`20261107-m50-06-design-exceptions.md`
- **M51**（5）: `20261024-m51-01-design-exceptions.md` ・`20261031-m51-02a-design-exceptions.md` ・`20261102-m51-02b-design-exceptions.md` ・`20261103-m51-02c-design-exceptions.md` ・`20261105-m51-03-design-exceptions.md`
- **M52**（21）: `20261012-m52-01-design-exceptions.md` ・`20261012-m52-02-design-exceptions.md` ・`20261012-m52-03-design-exceptions.md` ・`20261013-m52-04-design-exceptions.md` ・`20261013-m52-05-design-exceptions.md` ・`20261014-m52-06-design-exceptions.md` ・`20261016-m52-07-design-exceptions.md` ・`20261016-m52-08-design-exceptions.md` ・`20261102-m52-09-design-exceptions.md` ・`20261103-m52-10-design-exceptions.md` ・`20261104-m52-11-design-exceptions.md` ・`20261104-m52-12-design-exceptions.md` ・`20261104-m52-13-design-exceptions.md` ・`20261105-m52-14-design-exceptions.md` ・`20261105-m52-15-design-exceptions.md` ・`20261107-m52-16-design-exceptions.md` ・`20261108-m52-17-design-exceptions.md` ・`20261108-m52-18-design-exceptions.md` ・`20261108-m52-19-design-exceptions.md` ・`20261108-m52-20-design-exceptions.md` ・`20261108-m52-21-design-exceptions.md`
- **M53**（8）: `20261012-m53-01-design-exceptions.md` ・`20261016-m53-02-design-exceptions.md` ・`20261021-m53-03-design-exceptions.md` ・`20261021-m53-04-design-exceptions.md` ・`20261024-m53-06-design-exceptions.md` ・`20261025-m53-05-design-exceptions.md` ・`20261031-m53-07-design-exceptions.md` ・`20261031-m53-08-design-exceptions.md`
- **M57**（2）: `20261112-m57-01-design-exceptions.md` ・`20261113-m57-02-design-exceptions.md`

## 5. 参照

移した各ファイルの元のパスを語にして `git grep -F` で数えた（移す前）。**全部で 3034 か所**。

### 5.1 内訳

| 区分 | 箇所 | 処遇 |
|---|---:|---|
| 移したファイル自身の中（完了報告 ・レビュー ・指示書 ・設計伝達レポート） | 2211 | 直さない |
| progress-log.md の過去の行 | 290 | 直さない |
| docs-map（再生成で解消） | 176 | 再生成 |
| CHANGE の通知書 ・change-report | 136 | 直さない |
| board ・followup（設計卓が直す） | 107 | 一覧を §6 に出す |
| 直した | 30 | 直した |
| docs/design/（設計卓が直す） | 7 | 一覧を §6 に出す |
| scripts の自己検査の架空フィクスチャ | 1 | 直さない |
| その他の歴史の記録（下の内訳） | 76 | 直さない |
| **合計** | **3034** | |

その他の歴史の記録の内訳: `docs/audits/20261020-scale-health-observation.md`（2） ／ `docs/audits/20261109-scale-health-observation.md`（1） ／ `docs/handover/archive/followup-backlog-phase5-20261110.md`（60） ／ `docs/handover/design-reports/20261110-m55-01-design-exceptions.md`（1） ／ `docs/handover/retrospective-log.md`（3） ／ `docs/handover/session-prompts/20260930-design-desk-handover.md`（2） ／ `docs/handover/session-prompts/20261031-design-desk-handover.md`（1） ／ `docs/process/20260923-playbook-retirement-candidates.md`（1） ／ `docs/process/20260929-screen-eval-research.md`（1） ／ `docs/progress/20261022-emudhra-node-update-completion-report.md`（1） ／ `docs/progress/20261102-improvement-lane-bundle-5-review.md`（1） ／ `docs/progress/M54-RESEARCH-01-report.md`（1） ／ `docs/progress/m43-02-review.md`（1）

### 5.2 直した参照（30 か所 ・13 ファイル ・27 行）

元のパスを、`phase5/` を挟んだ新しいパスへ置き換えただけ（他の文字は変えていない）。

| 面 | ファイル:行 | 元 → 先 |
|---|---|---|
| コードのコメント（開発者承認） | `cmd/tacpendium/http_entry.go:21` | `docs/progress/M53-02-completion-report.md` → `docs/progress/phase5/M53-02-completion-report.md` |
| 動いている文書 | `docs/instructions/M43-02-release-prep-readme-and-manual-note.md:12` | `docs/instructions/M47-overview.md` → `docs/instructions/phase5/M47-overview.md` |
| 動いている文書 | `docs/instructions/M43-02-release-prep-readme-and-manual-note.md:92` | `docs/instructions/M47-overview.md` → `docs/instructions/phase5/M47-overview.md` |
| 動いている文書 | `docs/instructions/M43-02-release-prep-readme-and-manual-note.md:93` | `docs/instructions/M42-overview.md` → `docs/instructions/phase5/M42-overview.md` |
| 動いている文書 | `docs/instructions/M43-02-release-prep-readme-and-manual-note.md:203` | `docs/instructions/M47-overview.md` → `docs/instructions/phase5/M47-overview.md` |
| 動いている文書 | `docs/instructions/M43-03-data-fixes-dhalsim-akuma.md:12` | `docs/progress/M48-01-report.md` → `docs/progress/phase5/M48-01-report.md` |
| 動いている文書 | `docs/instructions/M43-03-data-fixes-dhalsim-akuma.md:12` | `docs/progress/M47-04-completion-report.md` → `docs/progress/phase5/M47-04-completion-report.md` |
| 動いている文書 | `docs/instructions/M43-03-data-fixes-dhalsim-akuma.md:82` | `docs/progress/M48-01-report.md` → `docs/progress/phase5/M48-01-report.md` |
| 動いている文書 | `docs/instructions/M43-03-data-fixes-dhalsim-akuma.md:181` | `docs/progress/M48-01-report.md` → `docs/progress/phase5/M48-01-report.md` |
| 動いている文書 | `docs/instructions/M43-05-data-fixes-batch2-notation.md:12` | `docs/progress/M48-08-completion-report.md` → `docs/progress/phase5/M48-08-completion-report.md` |
| 動いている文書 | `docs/instructions/M43-05-data-fixes-batch2-notation.md:12` | `docs/progress/M47-05-completion-report.md` → `docs/progress/phase5/M47-05-completion-report.md` |
| 動いている文書 | `docs/instructions/M43-05-data-fixes-batch2-notation.md:88` | `docs/progress/M48-08-completion-report.md` → `docs/progress/phase5/M48-08-completion-report.md` |
| 動いている文書 | `docs/instructions/M43-05-data-fixes-batch2-notation.md:195` | `docs/progress/M48-08-completion-report.md` → `docs/progress/phase5/M48-08-completion-report.md` |
| 動いている文書 | `docs/instructions/M43-07-applied-migration-freeze.md:12` | `docs/progress/M42-04-completion-report.md` → `docs/progress/phase5/M42-04-completion-report.md` |
| 動いている文書 | `docs/instructions/M43-07-applied-migration-freeze.md:198` | `docs/progress/M42-04-completion-report.md` → `docs/progress/phase5/M42-04-completion-report.md` |
| 動いている文書 | `docs/instructions/M43-09-just-parry-materialize.md:12` | `docs/handover/design-reports/20261013-m52-04-design-exceptions.md` → `docs/handover/design-reports/phase5/20261013-m52-04-design-exceptions.md` |
| 動いている文書 | `docs/instructions/M43-16-combo-damage-range-all-paths.md:12` | `docs/handover/design-reports/20261031-m53-08-design-exceptions.md` → `docs/handover/design-reports/phase5/20261031-m53-08-design-exceptions.md` |
| 動いている文書 | `docs/instructions/M56-02-inline-edit-in-combo-list.md:12` | `docs/progress/M57-01-completion-report.md` → `docs/progress/phase5/M57-01-completion-report.md` |
| 動いている文書 | `docs/instructions/phase5-overview.md:112` | `docs/instructions/M45-RESEARCH-01-internal-quality-inventory.md` → `docs/instructions/phase5/M45-RESEARCH-01-internal-quality-inventory.md` |
| 動いている文書 | `docs/instructions/phase5-overview.md:114` | `docs/instructions/M47-overview.md` → `docs/instructions/phase5/M47-overview.md` |
| 動いている文書 | `docs/instructions/phase5-overview.md:115` | `docs/instructions/M48-overview.md` → `docs/instructions/phase5/M48-overview.md` |
| 動いている文書 | `docs/instructions/phase5-overview.md:120` | `docs/instructions/M53-overview.md` → `docs/instructions/phase5/M53-overview.md` |
| 動いている文書 | `docs/instructions/phase5-overview.md:120` | `docs/instructions/M53-overview.md` → `docs/instructions/phase5/M53-overview.md` |
| 動いている文書 | `docs/instructions/phase5-overview.md:124` | `docs/instructions/M57-overview.md` → `docs/instructions/phase5/M57-overview.md` |
| 動いている文書 | `docs/instructions/phase5-overview.md:175` | `docs/instructions/M44-overview.md` → `docs/instructions/phase5/M44-overview.md` |
| 動いている文書 | `docs/instructions/phase5-overview.md:198` | `docs/instructions/M46-overview.md` → `docs/instructions/phase5/M46-overview.md` |
| 規約の面 | `docs/process/rules-verify-and-report.md:8` | `docs/progress/M46-03-completion-report.md` → `docs/progress/phase5/M46-03-completion-report.md` |
| 規約の面 | `docs/process/rules-work-map.md:8` | `docs/progress/M46-RESEARCH-01-report.md` → `docs/progress/phase5/M46-RESEARCH-01-report.md` |
| コードのコメント（開発者承認） | `internal/service/setplay/cancel.go:9` | `docs/progress/M47-03-completion-report.md` → `docs/progress/phase5/M47-03-completion-report.md` |
| コードのコメント（開発者承認） | `web/src/features/combo/moveLabel.test.ts:132` | `docs/progress/M48-06-completion-report.md` → `docs/progress/phase5/M48-06-completion-report.md` |

- **`scripts/` ・`.claude/hooks/` ・`.claude/commands/` ・`.codex/` ・`.github/` の中に、本物のファイルを指す参照は無かった**。`scripts/check-code-doc-refs.sh:241` の `"$tmp/docs/progress/M47-RESEARCH-01-report.md"` は、自己検査が一時ディレクトリに作る**架空のフィクスチャ**で、本物のファイルを指していないので直していない（この検査は ID を `docs/` の配下から再帰で探すので、移動の後も解決する）。`.github/betterleaks.toml` の許可パスは phase3 ・phase4 のものだけ。
- `AGENTS.md` ・`CLAUDE.md` ・`web/CLAUDE.md` ・`.claude/rules/` ・`progress-summary.md` ・`M54`〜`M56` の overview とレビューのチェックリストには参照が無かった。
- 移動の後に、上の面すべてで元のパスを `git grep -F` し直した → 0 件（架空のフィクスチャ 1 件を除く）。
- `M43` の指示書（`M43-02` ・`03` ・`05` ・`07` ・`09` ・`16`）は受理済みのサブだが、プロンプト §「参照を直す」(3) の「動いている MS の … 指示書」に当てはまるとして直した。
- `docs/handover/docs-map.md`（176 か所）は `bash scripts/generate-docs-map.sh` で再生成した。生成器は `phase*/` を動的に拾うので（`emit_phase_archive_lines`）、**生成器の設定は直していない**。

### 5.3 直さなかった参照（歴史の記録）

§5.1 で「直さない」の行。読み手は `docs/handover/docs-map.md` で新しい場所を引ける。**移したファイルどうしの中の参照は元のパスのまま残っている**（中身を変えないため）。

## 6. 設計卓が直す行の一覧（編集していない）

`parallel-board.md` 80 か所 ・`followup-backlog.md` 27 か所。行の番号は本作業の時点（`f0c27cd` の上）のもの。

| ファイル | 行 | 元のパス | 新しいパス |
|---|---:|---|---|
| `docs/process/parallel-board.md` | 587 | `docs/instructions/M57-02-input-limits.md` | `docs/instructions/phase5/M57-02-input-limits.md` |
| `docs/process/parallel-board.md` | 594 | `docs/instructions/M57-overview.md` | `docs/instructions/phase5/M57-overview.md` |
| `docs/process/parallel-board.md` | 594 | `docs/instructions/M57-01-write-integrity-fixes.md` | `docs/instructions/phase5/M57-01-write-integrity-fixes.md` |
| `docs/process/parallel-board.md` | 642 | `docs/progress/M52-RESEARCH-02-report.md` | `docs/progress/phase5/M52-RESEARCH-02-report.md` |
| `docs/process/parallel-board.md` | 643 | `docs/instructions/M52-RESEARCH-02-ts-wave-inventory.md` | `docs/instructions/phase5/M52-RESEARCH-02-ts-wave-inventory.md` |
| `docs/process/parallel-board.md` | 646 | `docs/instructions/M50-06-open-theme-gate.md` | `docs/instructions/phase5/M50-06-open-theme-gate.md` |
| `docs/process/parallel-board.md` | 671 | `docs/instructions/M52-11-split-api-combo-list.md` | `docs/instructions/phase5/M52-11-split-api-combo-list.md` |
| `docs/process/parallel-board.md` | 673 | `docs/instructions/M51-03-add-chinese-korean.md` | `docs/instructions/phase5/M51-03-add-chinese-korean.md` |
| `docs/process/parallel-board.md` | 674 | `docs/instructions/M50-01-theme-foundation.md` | `docs/instructions/phase5/M50-01-theme-foundation.md` |
| `docs/process/parallel-board.md` | 677 | `docs/instructions/M52-10-listen-and-shutdown-fixes.md` | `docs/instructions/phase5/M52-10-listen-and-shutdown-fixes.md` |
| `docs/process/parallel-board.md` | 681 | `docs/progress/M50-RESEARCH-01-report.md` | `docs/progress/phase5/M50-RESEARCH-01-report.md` |
| `docs/process/parallel-board.md` | 683 | `docs/instructions/M51-02c-hardcode-rest-header-wizard.md` | `docs/instructions/phase5/M51-02c-hardcode-rest-header-wizard.md` |
| `docs/process/parallel-board.md` | 685 | `docs/instructions/M52-09-split-cmd-runonce.md` | `docs/instructions/phase5/M52-09-split-cmd-runonce.md` |
| `docs/process/parallel-board.md` | 686 | `docs/instructions/M50-overview.md` | `docs/instructions/phase5/M50-overview.md` |
| `docs/process/parallel-board.md` | 686 | `docs/instructions/M50-RESEARCH-01-color-inventory.md` | `docs/instructions/phase5/M50-RESEARCH-01-color-inventory.md` |
| `docs/process/parallel-board.md` | 688 | `docs/instructions/M51-02b-hardcode-punish-intake-export.md` | `docs/instructions/phase5/M51-02b-hardcode-punish-intake-export.md` |
| `docs/process/parallel-board.md` | 695 | `docs/instructions/M51-02a-hardcode-editors-and-shared-parts.md` | `docs/instructions/phase5/M51-02a-hardcode-editors-and-shared-parts.md` |
| `docs/process/parallel-board.md` | 697 | `docs/instructions/M53-08-zod-3-to-4.md` | `docs/instructions/phase5/M53-08-zod-3-to-4.md` |
| `docs/process/parallel-board.md` | 703 | `docs/handover/design-reports/20261024-m51-01-design-exceptions.md` | `docs/handover/design-reports/phase5/20261024-m51-01-design-exceptions.md` |
| `docs/process/parallel-board.md` | 704 | `docs/handover/design-reports/20261024-m53-06-design-exceptions.md` | `docs/handover/design-reports/phase5/20261024-m53-06-design-exceptions.md` |
| `docs/process/parallel-board.md` | 709 | `docs/instructions/M53-07-dependency-updates-after-unfreeze.md` | `docs/instructions/phase5/M53-07-dependency-updates-after-unfreeze.md` |
| `docs/process/parallel-board.md` | 710 | `docs/handover/design-reports/20261025-m53-05-design-exceptions.md` | `docs/handover/design-reports/phase5/20261025-m53-05-design-exceptions.md` |
| `docs/process/parallel-board.md` | 715 | `docs/handover/design-reports/20261021-m53-03-design-exceptions.md` | `docs/handover/design-reports/phase5/20261021-m53-03-design-exceptions.md` |
| `docs/process/parallel-board.md` | 717 | `docs/handover/design-reports/20261021-m53-04-design-exceptions.md` | `docs/handover/design-reports/phase5/20261021-m53-04-design-exceptions.md` |
| `docs/process/parallel-board.md` | 774 | `docs/instructions/M53-02-http-entry-hardening.md` | `docs/instructions/phase5/M53-02-http-entry-hardening.md` |
| `docs/process/parallel-board.md` | 782 | `docs/instructions/M52-06-split-csvcore-decoderow.md` | `docs/instructions/phase5/M52-06-split-csvcore-decoderow.md` |
| `docs/process/parallel-board.md` | 783 | `docs/instructions/M49-03-update-notice-highlight.md` | `docs/instructions/phase5/M49-03-update-notice-highlight.md` |
| `docs/process/parallel-board.md` | 786 | `docs/instructions/M52-04-combo-error-path-fixes.md` | `docs/instructions/phase5/M52-04-combo-error-path-fixes.md` |
| `docs/process/parallel-board.md` | 786 | `docs/instructions/M52-05-import-commit-order.md` | `docs/instructions/phase5/M52-05-import-commit-order.md` |
| `docs/process/parallel-board.md` | 790 | `docs/instructions/M53-01-ci-security-scans.md` | `docs/instructions/phase5/M53-01-ci-security-scans.md` |
| `docs/process/parallel-board.md` | 790 | `docs/instructions/reviews/M53-01-review-checklist.md` | `docs/instructions/phase5/reviews/M53-01-review-checklist.md` |
| `docs/process/parallel-board.md` | 791 | `docs/instructions/M52-03-split-service-combo.md` | `docs/instructions/phase5/M52-03-split-service-combo.md` |
| `docs/process/parallel-board.md` | 791 | `docs/instructions/reviews/M52-03-review-checklist.md` | `docs/instructions/phase5/reviews/M52-03-review-checklist.md` |
| `docs/process/parallel-board.md` | 799 | `docs/instructions/M52-01-code-doc-id-ref-check.md` | `docs/instructions/phase5/M52-01-code-doc-id-ref-check.md` |
| `docs/process/parallel-board.md` | 799 | `docs/instructions/M52-02-safety-net-tests.md` | `docs/instructions/phase5/M52-02-safety-net-tests.md` |
| `docs/process/parallel-board.md` | 799 | `docs/instructions/M53-overview.md` | `docs/instructions/phase5/M53-overview.md` |
| `docs/process/parallel-board.md` | 837 | `docs/instructions/M45-05-dependency-updates.md` | `docs/instructions/phase5/M45-05-dependency-updates.md` |
| `docs/process/parallel-board.md` | 840 | `docs/instructions/M45-04-duplicated-constants.md` | `docs/instructions/phase5/M45-04-duplicated-constants.md` |
| `docs/process/parallel-board.md` | 841 | `docs/instructions/M45-03-combo-save-and-validation.md` | `docs/instructions/phase5/M45-03-combo-save-and-validation.md` |
| `docs/process/parallel-board.md` | 842 | `docs/instructions/M45-02-test-infra-and-ci.md` | `docs/instructions/phase5/M45-02-test-infra-and-ci.md` |
| `docs/process/parallel-board.md` | 844 | `docs/instructions/M49-02-update-notification.md` | `docs/instructions/phase5/M49-02-update-notification.md` |
| `docs/process/parallel-board.md` | 858 | `docs/instructions/M49-01-version-single-source.md` | `docs/instructions/phase5/M49-01-version-single-source.md` |
| `docs/process/parallel-board.md` | 897 | `docs/instructions/M42-05-usermanual-backup-and-restore.md` | `docs/instructions/phase5/M42-05-usermanual-backup-and-restore.md` |
| `docs/process/parallel-board.md` | 907 | `docs/instructions/M42-06-backup-api-guard-and-repeat.md` | `docs/instructions/phase5/M42-06-backup-api-guard-and-repeat.md` |
| `docs/process/parallel-board.md` | 909 | `docs/instructions/M48-05-user-select-server-session.md` | `docs/instructions/phase5/M48-05-user-select-server-session.md` |
| `docs/process/parallel-board.md` | 910 | `docs/instructions/M48-03-punish-gameupdate-import-trash.md` | `docs/instructions/phase5/M48-03-punish-gameupdate-import-trash.md` |
| `docs/process/parallel-board.md` | 911 | `docs/instructions/M48-02-combo-screens-wording-and-layout.md` | `docs/instructions/phase5/M48-02-combo-screens-wording-and-layout.md` |
| `docs/process/parallel-board.md` | 914 | `docs/instructions/M47-02-condition-panel-clarity.md` | `docs/instructions/phase5/M47-02-condition-panel-clarity.md` |
| `docs/process/parallel-board.md` | 917 | `docs/instructions/M47-04-filler-only-and-safe-jump.md` | `docs/instructions/phase5/M47-04-filler-only-and-safe-jump.md` |
| `docs/process/parallel-board.md` | 919 | `docs/instructions/M48-01-facts-and-screens.md` | `docs/instructions/phase5/M48-01-facts-and-screens.md` |
| `docs/process/parallel-board.md` | 919 | `docs/instructions/M47-01-condition-panel-mock.md` | `docs/instructions/phase5/M47-01-condition-panel-mock.md` |
| `docs/process/parallel-board.md` | 924 | `docs/progress/M47-RESEARCH-01-report.md` | `docs/progress/phase5/M47-RESEARCH-01-report.md` |
| `docs/process/parallel-board.md` | 926 | `docs/instructions/M48-overview.md` | `docs/instructions/phase5/M48-overview.md` |
| `docs/process/parallel-board.md` | 936 | `docs/instructions/M47-overview.md` | `docs/instructions/phase5/M47-overview.md` |
| `docs/process/parallel-board.md` | 936 | `docs/instructions/M47-RESEARCH-01-setplay-suggestion-facts.md` | `docs/instructions/phase5/M47-RESEARCH-01-setplay-suggestion-facts.md` |
| `docs/process/parallel-board.md` | 942 | `docs/progress/M42-02-completion-report.md` | `docs/progress/phase5/M42-02-completion-report.md` |
| `docs/process/parallel-board.md` | 944 | `docs/instructions/M46-04-retrospective-digest-by-work.md` | `docs/instructions/phase5/M46-04-retrospective-digest-by-work.md` |
| `docs/process/parallel-board.md` | 945 | `docs/instructions/M44-05-layout-width-and-page-titles.md` | `docs/instructions/phase5/M44-05-layout-width-and-page-titles.md` |
| `docs/process/parallel-board.md` | 946 | `docs/progress/M46-03-completion-report.md` | `docs/progress/phase5/M46-03-completion-report.md` |
| `docs/process/parallel-board.md` | 947 | `docs/progress/M44-04-completion-report.md` | `docs/progress/phase5/M44-04-completion-report.md` |
| `docs/process/parallel-board.md` | 949 | `docs/progress/M42-04-completion-report.md` | `docs/progress/phase5/M42-04-completion-report.md` |
| `docs/process/parallel-board.md` | 950 | `docs/instructions/M46-03-playbook-split-by-work.md` | `docs/instructions/phase5/M46-03-playbook-split-by-work.md` |
| `docs/process/parallel-board.md` | 951 | `docs/progress/M46-02-completion-report.md` | `docs/progress/phase5/M46-02-completion-report.md` |
| `docs/process/parallel-board.md` | 952 | `docs/progress/M44-02-completion-report.md` | `docs/progress/phase5/M44-02-completion-report.md` |
| `docs/process/parallel-board.md` | 953 | `docs/progress/M44-03-completion-report.md` | `docs/progress/phase5/M44-03-completion-report.md` |
| `docs/process/parallel-board.md` | 954 | `docs/instructions/M42-03-manual-backup-and-in-app-restore.md` | `docs/instructions/phase5/M42-03-manual-backup-and-in-app-restore.md` |
| `docs/process/parallel-board.md` | 955 | `docs/instructions/M44-02-list-and-mycombo.md` | `docs/instructions/phase5/M44-02-list-and-mycombo.md` |
| `docs/process/parallel-board.md` | 957 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/process/parallel-board.md` | 958 | `docs/progress/M44-01-completion-report.md` | `docs/progress/phase5/M44-01-completion-report.md` |
| `docs/process/parallel-board.md` | 958 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/process/parallel-board.md` | 959 | `docs/instructions/M42-02-pre-migration-snapshot-and-startup-guidance.md` | `docs/instructions/phase5/M42-02-pre-migration-snapshot-and-startup-guidance.md` |
| `docs/process/parallel-board.md` | 959 | `docs/instructions/M46-02-work-map-and-test-stages.md` | `docs/instructions/phase5/M46-02-work-map-and-test-stages.md` |
| `docs/process/parallel-board.md` | 962 | `docs/progress/M46-RESEARCH-01-report.md` | `docs/progress/phase5/M46-RESEARCH-01-report.md` |
| `docs/process/parallel-board.md` | 964 | `docs/progress/M42-01-report.md` | `docs/progress/phase5/M42-01-report.md` |
| `docs/process/parallel-board.md` | 965 | `docs/instructions/M44-overview.md` | `docs/instructions/phase5/M44-overview.md` |
| `docs/process/parallel-board.md` | 965 | `docs/progress/M44-01-mock` | `docs/progress/phase5/M44-01-mock` |
| `docs/process/parallel-board.md` | 966 | `docs/instructions/M42-overview.md` | `docs/instructions/phase5/M42-overview.md` |
| `docs/process/parallel-board.md` | 966 | `docs/instructions/M42-01-safety-net-decision-material.md` | `docs/instructions/phase5/M42-01-safety-net-decision-material.md` |
| `docs/process/parallel-board.md` | 966 | `docs/instructions/reviews/M42-01-review-checklist.md` | `docs/instructions/phase5/reviews/M42-01-review-checklist.md` |
| `docs/process/parallel-board.md` | 966 | `docs/progress/M44-01-mock` | `docs/progress/phase5/M44-01-mock` |
| `docs/handover/followup-backlog.md` | 185 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 314 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 568 | `docs/progress/M53-RESEARCH-01-report.md` | `docs/progress/phase5/M53-RESEARCH-01-report.md` |
| `docs/handover/followup-backlog.md` | 738 | `docs/progress/M42-01-report.md` | `docs/progress/phase5/M42-01-report.md` |
| `docs/handover/followup-backlog.md` | 1294 | `docs/progress/M53-RESEARCH-01-report.md` | `docs/progress/phase5/M53-RESEARCH-01-report.md` |
| `docs/handover/followup-backlog.md` | 1296 | `docs/progress/M53-RESEARCH-01-report.md` | `docs/progress/phase5/M53-RESEARCH-01-report.md` |
| `docs/handover/followup-backlog.md` | 2077 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 2184 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 2454 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 2631 | `docs/progress/M44-01-mock` | `docs/progress/phase5/M44-01-mock` |
| `docs/handover/followup-backlog.md` | 2631 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 2632 | `docs/progress/M44-01-mock` | `docs/progress/phase5/M44-01-mock` |
| `docs/handover/followup-backlog.md` | 2632 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 2633 | `docs/progress/M44-01-mock` | `docs/progress/phase5/M44-01-mock` |
| `docs/handover/followup-backlog.md` | 2633 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 2634 | `docs/progress/M44-01-mock` | `docs/progress/phase5/M44-01-mock` |
| `docs/handover/followup-backlog.md` | 2634 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 2635 | `docs/progress/M44-01-mock` | `docs/progress/phase5/M44-01-mock` |
| `docs/handover/followup-backlog.md` | 2635 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 2636 | `docs/progress/M44-01-mock` | `docs/progress/phase5/M44-01-mock` |
| `docs/handover/followup-backlog.md` | 2636 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 2637 | `docs/progress/M44-01-mock` | `docs/progress/phase5/M44-01-mock` |
| `docs/handover/followup-backlog.md` | 2637 | `docs/progress/M44-01-report.md` | `docs/progress/phase5/M44-01-report.md` |
| `docs/handover/followup-backlog.md` | 2666 | `docs/progress/M42-01-report.md` | `docs/progress/phase5/M42-01-report.md` |
| `docs/handover/followup-backlog.md` | 2678 | `docs/progress/M46-RESEARCH-01-report.md` | `docs/progress/phase5/M46-RESEARCH-01-report.md` |
| `docs/handover/followup-backlog.md` | 2689 | `docs/progress/M44-03-completion-report.md` | `docs/progress/phase5/M44-03-completion-report.md` |
| `docs/handover/followup-backlog.md` | 2835 | `docs/progress/m48-03-review.md` | `docs/progress/phase5/m48-03-review.md` |

**`docs/design/` の 7 か所**（設計書は設計卓だけが直せるため、同じく一覧に載せる）:

| ファイル | 行 | 元のパス | 新しいパス |
|---|---:|---|---|
| `docs/design/01-tech-stack.md` | 141 | `docs/handover/design-reports/20261011-m45-05-design-exceptions.md` | `docs/handover/design-reports/phase5/20261011-m45-05-design-exceptions.md` |
| `docs/design/02-architecture.md` | 497 | `docs/handover/design-reports/20261002-m49-02-design-exceptions.md` | `docs/handover/design-reports/phase5/20261002-m49-02-design-exceptions.md` |
| `docs/design/02-architecture.md` | 1293 | `docs/handover/design-reports/20261002-m45-03-design-exceptions.md` | `docs/handover/design-reports/phase5/20261002-m45-03-design-exceptions.md` |
| `docs/design/02-architecture.md` | 1705 | `docs/handover/design-reports/20261002-m49-02-design-exceptions.md` | `docs/handover/design-reports/phase5/20261002-m49-02-design-exceptions.md` |
| `docs/design/02-architecture.md` | 1970 | `docs/handover/design-reports/20261004-m45-02-design-exceptions.md` | `docs/handover/design-reports/phase5/20261004-m45-02-design-exceptions.md` |
| `docs/design/04-notation-spec.md` | 259 | `docs/handover/design-reports/20261004-m45-04-design-exceptions.md` | `docs/handover/design-reports/phase5/20261004-m45-04-design-exceptions.md` |
| `docs/design/supp-001-detailed-design.md` | 1800 | `docs/instructions/M52-overview.md` | `docs/instructions/phase5/M52-overview.md` |

## 7. 確かめ

### 7.1 `check-*.sh` の全数（27 本。`check-artifact-integrity.sh` を最初に）

移す前（`f0c27cd`）と後（作業ツリーの上 ・コミットの後）の出力をそれぞれ保存して `diff` で比べた（`対象 commit` の行は除いて比べた）。

| 検査 | 前の exit | 後の exit | 後の結果の行 |
|---|---:|---:|---|
| `check-actions-sha-pin.sh` | 0 | 0 | 結果: 違反なし |
| `check-artifact-integrity.sh` | 0 | 0 | 結果: 違反なし |
| `check-browser-storage-keys.sh` | 0 | 0 | 結果: 違反なし |
| `check-change-number-sync.sh` | 0 | 0 | 結果: 一致 |
| `check-code-doc-refs.sh` | 0 | 0 | 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧) |
| `check-completion-report-md-emphasis.sh` | 0 | 0 | 結果: 違反なし |
| `check-derived-docs.sh` | 0 | 0 | *以上。本レポートは stdout 出力のみで、リポジトリ内のファイルは変更していない。* |
| `check-dist-readme.sh` | 0 | 0 | ✅ アーカイブ名: tacpendium-linux-amd64.tar.gz |
| `check-doc-inventory.sh` | 0 | 0 | 結果: 型に無いファイルなし |
| `check-doc-refs.sh` | 0 | 0 | 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧) |
| `check-enum-sync.sh` | 0 | 0 | 結果: ベースラインどおり(増加なし) |
| `check-followup-backlog.sh` | 0 | 0 | 情報提供型: 未解決件数や判定不能件数では失敗させません。 |
| `check-go-test-count1.sh` | 0 | 0 | 結果: 違反なし |
| `check-import-order.sh` | 0 | 0 | 結果: 違反なし |
| `check-instruction-format.sh` | 0 | 0 | 結果: 違反なし |
| `check-manual-images.sh` | 0 | 0 | 違反なし(説明書の図はすべて実在します: docs/usermanual) |
| `check-md-emphasis.sh` | 0 | 0 | 結果: 違反なし |
| `check-migration-license.sh` | 0 | 0 | 結果: 違反なし |
| `check-playbook-index.sh` | 0 | 0 | 結果: 違反なし |
| `check-progress-log-index.sh` | 0 | 0 | 結果: 違反なし |
| `check-public-snapshot.sh` | 0 | 0 | 結果: 違反なし |
| `check-release-archive.sh` | 2 | 2 | ERROR: dist/release が在りません。先に 'make release-archives' を実行してください |
| `check-release-extraneous.sh` | 2 | 2 | ERROR: dist/release が在りません。先に 'make release-archives' を回してください |
| `check-release-version.sh` | 2 | 2 | 終了コード: 0=一致 / 1=不一致・起動しない・応答しない / 2=実行エラー |
| `check-stop-discipline.sh` | 0 | 0 | 結果: 違反なし |
| `check-third-party-attribution.sh` | 0 | 0 | 結果: 違反なし |
| `check-ui-japanese-literals.sh` | 0 | 0 | 結果: 違反なし |

- **前後の出力の差**:
  - 24 本は出力がそっくり同じ（`対象 commit` の行を除く）。`check-progress-log-index`（256 件）・`check-code-doc-refs` ・`check-doc-refs` ・`check-doc-inventory` も件数まで同じ（`phase*/` まで見る検査か、直下だけを見る検査かのどちらかで、どちらでも結果は変わらない）。
  - `check-instruction-format`: 緑のまま。検査した数が 117 → 30 件 ・版数を両方持つ数が 112 → 35 件 ・ベースラインの検査が 104 → 27 件に減った（直下 ・`reviews/` だけを見る検査で、完了済みのサブを移したため。違反 0 ・ベースライン 0 は同じ）。
  - `check-derived-docs`: 移動の前は `docs-map.md` が「⚠ 陳腐化疑い」だった。再生成とコミットの後は **✅ 最新**。`code-facts.md` と `retrospective-digest*` の「陳腐化疑い」は前からのもので、本作業とは関係が無い（触っていない）。
  - `check-public-snapshot`: `git add` の前だけ「未追跡のファイルが在る（参考）」が出た。コミットの後は前と同じ出力。
- **前から exit 2 の 3 本**（`check-release-archive` ・`check-release-extraneous`＝`dist/release` が無い ／ `check-release-version`＝引数が要る）は環境のもので、前後で同じ。
- **赤になった検査は無い。元のパスを決め打ちしている検査も無かった**（検査の側は直していない）。

### 7.2 段 (ii)（コードのコメントを直したので回した）

- `go test -count=1 ./...` → すべて `ok`（`FAIL` 0）。
- `cd web && pnpm install --frozen-lockfile`（pnpm 10.34.8）→ `pnpm test --run` → **Test Files 321 passed (321) ／ Tests 4731 passed (4731)**。

### 7.3 `git status --short` と `git diff --stat -M`

移動のコミットの前の `git status --short`: **596 行＝`R ` 582 行 ＋ `M ` 14 行**（直した 13 ファイル ＋ `docs-map.md`）。

移動のコミット（`b377189`）の `git show --stat -M` の最後の行:

```
 596 files changed, 211 insertions(+), 209 deletions(-)
```

`git show --name-status -M` → `R100` が **582 行**（Plan の一覧の追跡ファイル 582 本と一致）、`M` が 14 行。全部の行は下に貼る。

<details><summary>git show --name-status -M b377189（596 行）</summary>

```
M	cmd/tacpendium/http_entry.go
R100	docs/handover/design-reports/20260923-m42-02-design-exceptions.md	docs/handover/design-reports/phase5/20260923-m42-02-design-exceptions.md
R100	docs/handover/design-reports/20260923-m42-04-design-exceptions.md	docs/handover/design-reports/phase5/20260923-m42-04-design-exceptions.md
R100	docs/handover/design-reports/20260923-m44-02-design-exceptions.md	docs/handover/design-reports/phase5/20260923-m44-02-design-exceptions.md
R100	docs/handover/design-reports/20260923-m44-03-design-exceptions.md	docs/handover/design-reports/phase5/20260923-m44-03-design-exceptions.md
R100	docs/handover/design-reports/20260923-m44-04-design-exceptions.md	docs/handover/design-reports/phase5/20260923-m44-04-design-exceptions.md
R100	docs/handover/design-reports/20260923-m46-02-design-exceptions.md	docs/handover/design-reports/phase5/20260923-m46-02-design-exceptions.md
R100	docs/handover/design-reports/20260924-m46-03-design-exceptions.md	docs/handover/design-reports/phase5/20260924-m46-03-design-exceptions.md
R100	docs/handover/design-reports/20260925-m44-05-design-exceptions.md	docs/handover/design-reports/phase5/20260925-m44-05-design-exceptions.md
R100	docs/handover/design-reports/20260925-m46-04-design-exceptions.md	docs/handover/design-reports/phase5/20260925-m46-04-design-exceptions.md
R100	docs/handover/design-reports/20260926-m42-03-design-exceptions.md	docs/handover/design-reports/phase5/20260926-m42-03-design-exceptions.md
R100	docs/handover/design-reports/20260926-m42-06-design-exceptions.md	docs/handover/design-reports/phase5/20260926-m42-06-design-exceptions.md
R100	docs/handover/design-reports/20260926-m47-01-design-exceptions.md	docs/handover/design-reports/phase5/20260926-m47-01-design-exceptions.md
R100	docs/handover/design-reports/20260926-m47-02-design-exceptions.md	docs/handover/design-reports/phase5/20260926-m47-02-design-exceptions.md
R100	docs/handover/design-reports/20260926-m48-01-design-exceptions.md	docs/handover/design-reports/phase5/20260926-m48-01-design-exceptions.md
R100	docs/handover/design-reports/20260926-m48-02-design-exceptions.md	docs/handover/design-reports/phase5/20260926-m48-02-design-exceptions.md
R100	docs/handover/design-reports/20260926-m48-03-design-exceptions.md	docs/handover/design-reports/phase5/20260926-m48-03-design-exceptions.md
R100	docs/handover/design-reports/20260927-m42-05-design-exceptions.md	docs/handover/design-reports/phase5/20260927-m42-05-design-exceptions.md
R100	docs/handover/design-reports/20260927-m47-03-design-exceptions.md	docs/handover/design-reports/phase5/20260927-m47-03-design-exceptions.md
R100	docs/handover/design-reports/20260927-m47-04-design-exceptions.md	docs/handover/design-reports/phase5/20260927-m47-04-design-exceptions.md
R100	docs/handover/design-reports/20260927-m48-04-design-exceptions.md	docs/handover/design-reports/phase5/20260927-m48-04-design-exceptions.md
R100	docs/handover/design-reports/20260927-m48-05-design-exceptions.md	docs/handover/design-reports/phase5/20260927-m48-05-design-exceptions.md
R100	docs/handover/design-reports/20260927-m48-06-design-exceptions.md	docs/handover/design-reports/phase5/20260927-m48-06-design-exceptions.md
R100	docs/handover/design-reports/20260927-m48-07-design-exceptions.md	docs/handover/design-reports/phase5/20260927-m48-07-design-exceptions.md
R100	docs/handover/design-reports/20260927-m48-08-design-exceptions.md	docs/handover/design-reports/phase5/20260927-m48-08-design-exceptions.md
R100	docs/handover/design-reports/20260928-m47-05-design-exceptions.md	docs/handover/design-reports/phase5/20260928-m47-05-design-exceptions.md
R100	docs/handover/design-reports/20261001-m45-01-design-exceptions.md	docs/handover/design-reports/phase5/20261001-m45-01-design-exceptions.md
R100	docs/handover/design-reports/20261001-m49-01-design-exceptions.md	docs/handover/design-reports/phase5/20261001-m49-01-design-exceptions.md
R100	docs/handover/design-reports/20261002-m45-03-design-exceptions.md	docs/handover/design-reports/phase5/20261002-m45-03-design-exceptions.md
R100	docs/handover/design-reports/20261002-m49-02-design-exceptions.md	docs/handover/design-reports/phase5/20261002-m49-02-design-exceptions.md
R100	docs/handover/design-reports/20261004-m45-02-design-exceptions.md	docs/handover/design-reports/phase5/20261004-m45-02-design-exceptions.md
R100	docs/handover/design-reports/20261004-m45-04-design-exceptions.md	docs/handover/design-reports/phase5/20261004-m45-04-design-exceptions.md
R100	docs/handover/design-reports/20261011-m45-05-design-exceptions.md	docs/handover/design-reports/phase5/20261011-m45-05-design-exceptions.md
R100	docs/handover/design-reports/20261012-m52-01-design-exceptions.md	docs/handover/design-reports/phase5/20261012-m52-01-design-exceptions.md
R100	docs/handover/design-reports/20261012-m52-02-design-exceptions.md	docs/handover/design-reports/phase5/20261012-m52-02-design-exceptions.md
R100	docs/handover/design-reports/20261012-m52-03-design-exceptions.md	docs/handover/design-reports/phase5/20261012-m52-03-design-exceptions.md
R100	docs/handover/design-reports/20261012-m53-01-design-exceptions.md	docs/handover/design-reports/phase5/20261012-m53-01-design-exceptions.md
R100	docs/handover/design-reports/20261013-m52-04-design-exceptions.md	docs/handover/design-reports/phase5/20261013-m52-04-design-exceptions.md
R100	docs/handover/design-reports/20261013-m52-05-design-exceptions.md	docs/handover/design-reports/phase5/20261013-m52-05-design-exceptions.md
R100	docs/handover/design-reports/20261014-m49-03-design-exceptions.md	docs/handover/design-reports/phase5/20261014-m49-03-design-exceptions.md
R100	docs/handover/design-reports/20261014-m52-06-design-exceptions.md	docs/handover/design-reports/phase5/20261014-m52-06-design-exceptions.md
R100	docs/handover/design-reports/20261016-m52-07-design-exceptions.md	docs/handover/design-reports/phase5/20261016-m52-07-design-exceptions.md
R100	docs/handover/design-reports/20261016-m52-08-design-exceptions.md	docs/handover/design-reports/phase5/20261016-m52-08-design-exceptions.md
R100	docs/handover/design-reports/20261016-m53-02-design-exceptions.md	docs/handover/design-reports/phase5/20261016-m53-02-design-exceptions.md
R100	docs/handover/design-reports/20261021-m53-03-design-exceptions.md	docs/handover/design-reports/phase5/20261021-m53-03-design-exceptions.md
R100	docs/handover/design-reports/20261021-m53-04-design-exceptions.md	docs/handover/design-reports/phase5/20261021-m53-04-design-exceptions.md
R100	docs/handover/design-reports/20261024-m51-01-design-exceptions.md	docs/handover/design-reports/phase5/20261024-m51-01-design-exceptions.md
R100	docs/handover/design-reports/20261024-m53-06-design-exceptions.md	docs/handover/design-reports/phase5/20261024-m53-06-design-exceptions.md
R100	docs/handover/design-reports/20261025-m53-05-design-exceptions.md	docs/handover/design-reports/phase5/20261025-m53-05-design-exceptions.md
R100	docs/handover/design-reports/20261031-m51-02a-design-exceptions.md	docs/handover/design-reports/phase5/20261031-m51-02a-design-exceptions.md
R100	docs/handover/design-reports/20261031-m53-07-design-exceptions.md	docs/handover/design-reports/phase5/20261031-m53-07-design-exceptions.md
R100	docs/handover/design-reports/20261031-m53-08-design-exceptions.md	docs/handover/design-reports/phase5/20261031-m53-08-design-exceptions.md
R100	docs/handover/design-reports/20261102-m51-02b-design-exceptions.md	docs/handover/design-reports/phase5/20261102-m51-02b-design-exceptions.md
R100	docs/handover/design-reports/20261102-m52-09-design-exceptions.md	docs/handover/design-reports/phase5/20261102-m52-09-design-exceptions.md
R100	docs/handover/design-reports/20261103-m51-02c-design-exceptions.md	docs/handover/design-reports/phase5/20261103-m51-02c-design-exceptions.md
R100	docs/handover/design-reports/20261103-m52-10-design-exceptions.md	docs/handover/design-reports/phase5/20261103-m52-10-design-exceptions.md
R100	docs/handover/design-reports/20261104-m50-01-design-exceptions.md	docs/handover/design-reports/phase5/20261104-m50-01-design-exceptions.md
R100	docs/handover/design-reports/20261104-m52-11-design-exceptions.md	docs/handover/design-reports/phase5/20261104-m52-11-design-exceptions.md
R100	docs/handover/design-reports/20261104-m52-12-design-exceptions.md	docs/handover/design-reports/phase5/20261104-m52-12-design-exceptions.md
R100	docs/handover/design-reports/20261104-m52-13-design-exceptions.md	docs/handover/design-reports/phase5/20261104-m52-13-design-exceptions.md
R100	docs/handover/design-reports/20261105-m50-02-design-exceptions.md	docs/handover/design-reports/phase5/20261105-m50-02-design-exceptions.md
R100	docs/handover/design-reports/20261105-m51-03-design-exceptions.md	docs/handover/design-reports/phase5/20261105-m51-03-design-exceptions.md
R100	docs/handover/design-reports/20261105-m52-14-design-exceptions.md	docs/handover/design-reports/phase5/20261105-m52-14-design-exceptions.md
R100	docs/handover/design-reports/20261105-m52-15-design-exceptions.md	docs/handover/design-reports/phase5/20261105-m52-15-design-exceptions.md
R100	docs/handover/design-reports/20261106-m50-03-design-exceptions.md	docs/handover/design-reports/phase5/20261106-m50-03-design-exceptions.md
R100	docs/handover/design-reports/20261106-m50-04-design-exceptions.md	docs/handover/design-reports/phase5/20261106-m50-04-design-exceptions.md
R100	docs/handover/design-reports/20261106-m50-05-design-exceptions.md	docs/handover/design-reports/phase5/20261106-m50-05-design-exceptions.md
R100	docs/handover/design-reports/20261107-m50-06-design-exceptions.md	docs/handover/design-reports/phase5/20261107-m50-06-design-exceptions.md
R100	docs/handover/design-reports/20261107-m52-16-design-exceptions.md	docs/handover/design-reports/phase5/20261107-m52-16-design-exceptions.md
R100	docs/handover/design-reports/20261108-m52-17-design-exceptions.md	docs/handover/design-reports/phase5/20261108-m52-17-design-exceptions.md
R100	docs/handover/design-reports/20261108-m52-18-design-exceptions.md	docs/handover/design-reports/phase5/20261108-m52-18-design-exceptions.md
R100	docs/handover/design-reports/20261108-m52-19-design-exceptions.md	docs/handover/design-reports/phase5/20261108-m52-19-design-exceptions.md
R100	docs/handover/design-reports/20261108-m52-20-design-exceptions.md	docs/handover/design-reports/phase5/20261108-m52-20-design-exceptions.md
R100	docs/handover/design-reports/20261108-m52-21-design-exceptions.md	docs/handover/design-reports/phase5/20261108-m52-21-design-exceptions.md
R100	docs/handover/design-reports/20261112-m57-01-design-exceptions.md	docs/handover/design-reports/phase5/20261112-m57-01-design-exceptions.md
R100	docs/handover/design-reports/20261113-m57-02-design-exceptions.md	docs/handover/design-reports/phase5/20261113-m57-02-design-exceptions.md
M	docs/handover/docs-map.md
M	docs/instructions/M43-02-release-prep-readme-and-manual-note.md
M	docs/instructions/M43-03-data-fixes-dhalsim-akuma.md
M	docs/instructions/M43-05-data-fixes-batch2-notation.md
M	docs/instructions/M43-07-applied-migration-freeze.md
M	docs/instructions/M43-09-just-parry-materialize.md
M	docs/instructions/M43-16-combo-damage-range-all-paths.md
M	docs/instructions/M56-02-inline-edit-in-combo-list.md
M	docs/instructions/phase5-overview.md
R100	docs/instructions/M42-01-safety-net-decision-material.md	docs/instructions/phase5/M42-01-safety-net-decision-material.md
R100	docs/instructions/M42-02-pre-migration-snapshot-and-startup-guidance.md	docs/instructions/phase5/M42-02-pre-migration-snapshot-and-startup-guidance.md
R100	docs/instructions/M42-03-manual-backup-and-in-app-restore.md	docs/instructions/phase5/M42-03-manual-backup-and-in-app-restore.md
R100	docs/instructions/M42-04-forward-compat-check-from-v010.md	docs/instructions/phase5/M42-04-forward-compat-check-from-v010.md
R100	docs/instructions/M42-05-usermanual-backup-and-restore.md	docs/instructions/phase5/M42-05-usermanual-backup-and-restore.md
R100	docs/instructions/M42-06-backup-api-guard-and-repeat.md	docs/instructions/phase5/M42-06-backup-api-guard-and-repeat.md
R100	docs/instructions/M42-overview.md	docs/instructions/phase5/M42-overview.md
R100	docs/instructions/M44-01-screen-quality-mock.md	docs/instructions/phase5/M44-01-screen-quality-mock.md
R100	docs/instructions/M44-02-list-and-mycombo.md	docs/instructions/phase5/M44-02-list-and-mycombo.md
R100	docs/instructions/M44-03-combo-editor-tabs.md	docs/instructions/phase5/M44-03-combo-editor-tabs.md
R100	docs/instructions/M44-04-virtual-controller-preset-labels.md	docs/instructions/phase5/M44-04-virtual-controller-preset-labels.md
R100	docs/instructions/M44-05-layout-width-and-page-titles.md	docs/instructions/phase5/M44-05-layout-width-and-page-titles.md
R100	docs/instructions/M44-overview.md	docs/instructions/phase5/M44-overview.md
R100	docs/instructions/M45-01-startup-wiring-and-shutdown.md	docs/instructions/phase5/M45-01-startup-wiring-and-shutdown.md
R100	docs/instructions/M45-02-test-infra-and-ci.md	docs/instructions/phase5/M45-02-test-infra-and-ci.md
R100	docs/instructions/M45-03-combo-save-and-validation.md	docs/instructions/phase5/M45-03-combo-save-and-validation.md
R100	docs/instructions/M45-04-duplicated-constants.md	docs/instructions/phase5/M45-04-duplicated-constants.md
R100	docs/instructions/M45-05-dependency-updates.md	docs/instructions/phase5/M45-05-dependency-updates.md
R100	docs/instructions/M45-RESEARCH-01-internal-quality-inventory.md	docs/instructions/phase5/M45-RESEARCH-01-internal-quality-inventory.md
R100	docs/instructions/M45-overview.md	docs/instructions/phase5/M45-overview.md
R100	docs/instructions/M46-02-work-map-and-test-stages.md	docs/instructions/phase5/M46-02-work-map-and-test-stages.md
R100	docs/instructions/M46-03-playbook-split-by-work.md	docs/instructions/phase5/M46-03-playbook-split-by-work.md
R100	docs/instructions/M46-04-retrospective-digest-by-work.md	docs/instructions/phase5/M46-04-retrospective-digest-by-work.md
R100	docs/instructions/M46-RESEARCH-01-rules-and-test-map.md	docs/instructions/phase5/M46-RESEARCH-01-rules-and-test-map.md
R100	docs/instructions/M46-overview.md	docs/instructions/phase5/M46-overview.md
R100	docs/instructions/M47-01-condition-panel-mock.md	docs/instructions/phase5/M47-01-condition-panel-mock.md
R100	docs/instructions/M47-02-condition-panel-clarity.md	docs/instructions/phase5/M47-02-condition-panel-clarity.md
R100	docs/instructions/M47-03-suggestion-cancel-and-warning.md	docs/instructions/phase5/M47-03-suggestion-cancel-and-warning.md
R100	docs/instructions/M47-04-filler-only-and-safe-jump.md	docs/instructions/phase5/M47-04-filler-only-and-safe-jump.md
R100	docs/instructions/M47-05-suggestion-filters-and-data.md	docs/instructions/phase5/M47-05-suggestion-filters-and-data.md
R100	docs/instructions/M47-RESEARCH-01-setplay-suggestion-facts.md	docs/instructions/phase5/M47-RESEARCH-01-setplay-suggestion-facts.md
R100	docs/instructions/M47-overview.md	docs/instructions/phase5/M47-overview.md
R100	docs/instructions/M48-01-facts-and-screens.md	docs/instructions/phase5/M48-01-facts-and-screens.md
R100	docs/instructions/M48-02-combo-screens-wording-and-layout.md	docs/instructions/phase5/M48-02-combo-screens-wording-and-layout.md
R100	docs/instructions/M48-03-punish-gameupdate-import-trash.md	docs/instructions/phase5/M48-03-punish-gameupdate-import-trash.md
R100	docs/instructions/M48-04-settings-screen-tidy.md	docs/instructions/phase5/M48-04-settings-screen-tidy.md
R100	docs/instructions/M48-05-user-select-server-session.md	docs/instructions/phase5/M48-05-user-select-server-session.md
R100	docs/instructions/M48-06-vc-preset-label-missing.md	docs/instructions/phase5/M48-06-vc-preset-label-missing.md
R100	docs/instructions/M48-07-small-screen-fixes.md	docs/instructions/phase5/M48-07-small-screen-fixes.md
R100	docs/instructions/M48-08-preset-alias-derived-and-priority.md	docs/instructions/phase5/M48-08-preset-alias-derived-and-priority.md
R100	docs/instructions/M48-RESEARCH-01-preset-alias-missing-rows.md	docs/instructions/phase5/M48-RESEARCH-01-preset-alias-missing-rows.md
R100	docs/instructions/M48-overview.md	docs/instructions/phase5/M48-overview.md
R100	docs/instructions/M49-01-version-single-source.md	docs/instructions/phase5/M49-01-version-single-source.md
R100	docs/instructions/M49-02-update-notification.md	docs/instructions/phase5/M49-02-update-notification.md
R100	docs/instructions/M49-03-update-notice-highlight.md	docs/instructions/phase5/M49-03-update-notice-highlight.md
R100	docs/instructions/M49-RESEARCH-01-update-notification-facts.md	docs/instructions/phase5/M49-RESEARCH-01-update-notification-facts.md
R100	docs/instructions/M49-overview.md	docs/instructions/phase5/M49-overview.md
R100	docs/instructions/M50-01-theme-foundation.md	docs/instructions/phase5/M50-01-theme-foundation.md
R100	docs/instructions/M50-02-recolor-combo.md	docs/instructions/phase5/M50-02-recolor-combo.md
R100	docs/instructions/M50-03-recolor-punish-setplay-setup.md	docs/instructions/phase5/M50-03-recolor-punish-setplay-setup.md
R100	docs/instructions/M50-04-recolor-input-tag-preset.md	docs/instructions/phase5/M50-04-recolor-input-tag-preset.md
R100	docs/instructions/M50-05-recolor-remaining-and-shared.md	docs/instructions/phase5/M50-05-recolor-remaining-and-shared.md
R100	docs/instructions/M50-06-open-theme-gate.md	docs/instructions/phase5/M50-06-open-theme-gate.md
R100	docs/instructions/M50-RESEARCH-01-color-inventory.md	docs/instructions/phase5/M50-RESEARCH-01-color-inventory.md
R100	docs/instructions/M50-overview.md	docs/instructions/phase5/M50-overview.md
R100	docs/instructions/M51-01-language-foundation.md	docs/instructions/phase5/M51-01-language-foundation.md
R100	docs/instructions/M51-02a-hardcode-editors-and-shared-parts.md	docs/instructions/phase5/M51-02a-hardcode-editors-and-shared-parts.md
R100	docs/instructions/M51-02b-hardcode-punish-intake-export.md	docs/instructions/phase5/M51-02b-hardcode-punish-intake-export.md
R100	docs/instructions/M51-02c-hardcode-rest-header-wizard.md	docs/instructions/phase5/M51-02c-hardcode-rest-header-wizard.md
R100	docs/instructions/M51-03-add-chinese-korean.md	docs/instructions/phase5/M51-03-add-chinese-korean.md
R100	docs/instructions/M51-RESEARCH-01-i18n-inventory.md	docs/instructions/phase5/M51-RESEARCH-01-i18n-inventory.md
R100	docs/instructions/M51-overview.md	docs/instructions/phase5/M51-overview.md
R100	docs/instructions/M52-01-code-doc-id-ref-check.md	docs/instructions/phase5/M52-01-code-doc-id-ref-check.md
R100	docs/instructions/M52-02-safety-net-tests.md	docs/instructions/phase5/M52-02-safety-net-tests.md
R100	docs/instructions/M52-03-split-service-combo.md	docs/instructions/phase5/M52-03-split-service-combo.md
R100	docs/instructions/M52-04-combo-error-path-fixes.md	docs/instructions/phase5/M52-04-combo-error-path-fixes.md
R100	docs/instructions/M52-05-import-commit-order.md	docs/instructions/phase5/M52-05-import-commit-order.md
R100	docs/instructions/M52-06-split-csvcore-decoderow.md	docs/instructions/phase5/M52-06-split-csvcore-decoderow.md
R100	docs/instructions/M52-07-split-setplay-suggestforcombo.md	docs/instructions/phase5/M52-07-split-setplay-suggestforcombo.md
R100	docs/instructions/M52-08-split-api-setplay-getsuggestions.md	docs/instructions/phase5/M52-08-split-api-setplay-getsuggestions.md
R100	docs/instructions/M52-09-split-cmd-runonce.md	docs/instructions/phase5/M52-09-split-cmd-runonce.md
R100	docs/instructions/M52-10-listen-and-shutdown-fixes.md	docs/instructions/phase5/M52-10-listen-and-shutdown-fixes.md
R100	docs/instructions/M52-11-split-api-combo-list.md	docs/instructions/phase5/M52-11-split-api-combo-list.md
R100	docs/instructions/M52-12-split-punishfinder-scan.md	docs/instructions/phase5/M52-12-split-punishfinder-scan.md
R100	docs/instructions/M52-13-split-service-config-update.md	docs/instructions/phase5/M52-13-split-service-config-update.md
R100	docs/instructions/M52-14-split-seedgen-resolvecharacter.md	docs/instructions/phase5/M52-14-split-seedgen-resolvecharacter.md
R100	docs/instructions/M52-15-split-cmd-seedgen-run.md	docs/instructions/phase5/M52-15-split-cmd-seedgen-run.md
R100	docs/instructions/M52-16-split-setplay-suggestion-section.md	docs/instructions/phase5/M52-16-split-setplay-suggestion-section.md
R100	docs/instructions/M52-17-split-combo-editor-basic-fields.md	docs/instructions/phase5/M52-17-split-combo-editor-basic-fields.md
R100	docs/instructions/M52-18-split-combo-editor.md	docs/instructions/phase5/M52-18-split-combo-editor.md
R100	docs/instructions/M52-19-split-physical-input-provider.md	docs/instructions/phase5/M52-19-split-physical-input-provider.md
R100	docs/instructions/M52-20-split-setup-editor-page.md	docs/instructions/phase5/M52-20-split-setup-editor-page.md
R100	docs/instructions/M52-21-split-punish-tree.md	docs/instructions/phase5/M52-21-split-punish-tree.md
R100	docs/instructions/M52-RESEARCH-01-split-inventory.md	docs/instructions/phase5/M52-RESEARCH-01-split-inventory.md
R100	docs/instructions/M52-RESEARCH-02-ts-wave-inventory.md	docs/instructions/phase5/M52-RESEARCH-02-ts-wave-inventory.md
R100	docs/instructions/M52-overview.md	docs/instructions/phase5/M52-overview.md
R100	docs/instructions/M53-01-ci-security-scans.md	docs/instructions/phase5/M53-01-ci-security-scans.md
R100	docs/instructions/M53-02-http-entry-hardening.md	docs/instructions/phase5/M53-02-http-entry-hardening.md
R100	docs/instructions/M53-03-login-rate-limit.md	docs/instructions/phase5/M53-03-login-rate-limit.md
R100	docs/instructions/M53-04-datadir-permissions.md	docs/instructions/phase5/M53-04-datadir-permissions.md
R100	docs/instructions/M53-05-pnpm-10-and-devcontainer-base.md	docs/instructions/phase5/M53-05-pnpm-10-and-devcontainer-base.md
R100	docs/instructions/M53-06-echo-v5-migration.md	docs/instructions/phase5/M53-06-echo-v5-migration.md
R100	docs/instructions/M53-07-dependency-updates-after-unfreeze.md	docs/instructions/phase5/M53-07-dependency-updates-after-unfreeze.md
R100	docs/instructions/M53-08-zod-3-to-4.md	docs/instructions/phase5/M53-08-zod-3-to-4.md
R100	docs/instructions/M53-RESEARCH-01-dependency-support-inventory.md	docs/instructions/phase5/M53-RESEARCH-01-dependency-support-inventory.md
R100	docs/instructions/M53-overview.md	docs/instructions/phase5/M53-overview.md
R100	docs/instructions/M57-01-write-integrity-fixes.md	docs/instructions/phase5/M57-01-write-integrity-fixes.md
R100	docs/instructions/M57-02-input-limits.md	docs/instructions/phase5/M57-02-input-limits.md
R100	docs/instructions/M57-overview.md	docs/instructions/phase5/M57-overview.md
R100	docs/instructions/reviews/M42-01-review-checklist.md	docs/instructions/phase5/reviews/M42-01-review-checklist.md
R100	docs/instructions/reviews/M42-02-review-checklist.md	docs/instructions/phase5/reviews/M42-02-review-checklist.md
R100	docs/instructions/reviews/M42-03-review-checklist.md	docs/instructions/phase5/reviews/M42-03-review-checklist.md
R100	docs/instructions/reviews/M42-04-review-checklist.md	docs/instructions/phase5/reviews/M42-04-review-checklist.md
R100	docs/instructions/reviews/M42-05-review-checklist.md	docs/instructions/phase5/reviews/M42-05-review-checklist.md
R100	docs/instructions/reviews/M42-06-review-checklist.md	docs/instructions/phase5/reviews/M42-06-review-checklist.md
R100	docs/instructions/reviews/M44-01-review-checklist.md	docs/instructions/phase5/reviews/M44-01-review-checklist.md
R100	docs/instructions/reviews/M44-02-review-checklist.md	docs/instructions/phase5/reviews/M44-02-review-checklist.md
R100	docs/instructions/reviews/M44-03-review-checklist.md	docs/instructions/phase5/reviews/M44-03-review-checklist.md
R100	docs/instructions/reviews/M44-04-review-checklist.md	docs/instructions/phase5/reviews/M44-04-review-checklist.md
R100	docs/instructions/reviews/M44-05-review-checklist.md	docs/instructions/phase5/reviews/M44-05-review-checklist.md
R100	docs/instructions/reviews/M45-01-review-checklist.md	docs/instructions/phase5/reviews/M45-01-review-checklist.md
R100	docs/instructions/reviews/M45-02-review-checklist.md	docs/instructions/phase5/reviews/M45-02-review-checklist.md
R100	docs/instructions/reviews/M45-03-review-checklist.md	docs/instructions/phase5/reviews/M45-03-review-checklist.md
R100	docs/instructions/reviews/M45-04-review-checklist.md	docs/instructions/phase5/reviews/M45-04-review-checklist.md
R100	docs/instructions/reviews/M45-05-review-checklist.md	docs/instructions/phase5/reviews/M45-05-review-checklist.md
R100	docs/instructions/reviews/M46-02-review-checklist.md	docs/instructions/phase5/reviews/M46-02-review-checklist.md
R100	docs/instructions/reviews/M46-03-review-checklist.md	docs/instructions/phase5/reviews/M46-03-review-checklist.md
R100	docs/instructions/reviews/M46-04-review-checklist.md	docs/instructions/phase5/reviews/M46-04-review-checklist.md
R100	docs/instructions/reviews/M47-01-review-checklist.md	docs/instructions/phase5/reviews/M47-01-review-checklist.md
R100	docs/instructions/reviews/M47-02-review-checklist.md	docs/instructions/phase5/reviews/M47-02-review-checklist.md
R100	docs/instructions/reviews/M47-03-review-checklist.md	docs/instructions/phase5/reviews/M47-03-review-checklist.md
R100	docs/instructions/reviews/M47-04-review-checklist.md	docs/instructions/phase5/reviews/M47-04-review-checklist.md
R100	docs/instructions/reviews/M47-05-review-checklist.md	docs/instructions/phase5/reviews/M47-05-review-checklist.md
R100	docs/instructions/reviews/M48-01-review-checklist.md	docs/instructions/phase5/reviews/M48-01-review-checklist.md
R100	docs/instructions/reviews/M48-02-review-checklist.md	docs/instructions/phase5/reviews/M48-02-review-checklist.md
R100	docs/instructions/reviews/M48-03-review-checklist.md	docs/instructions/phase5/reviews/M48-03-review-checklist.md
R100	docs/instructions/reviews/M48-04-review-checklist.md	docs/instructions/phase5/reviews/M48-04-review-checklist.md
R100	docs/instructions/reviews/M48-05-review-checklist.md	docs/instructions/phase5/reviews/M48-05-review-checklist.md
R100	docs/instructions/reviews/M48-06-review-checklist.md	docs/instructions/phase5/reviews/M48-06-review-checklist.md
R100	docs/instructions/reviews/M48-07-review-checklist.md	docs/instructions/phase5/reviews/M48-07-review-checklist.md
R100	docs/instructions/reviews/M48-08-review-checklist.md	docs/instructions/phase5/reviews/M48-08-review-checklist.md
R100	docs/instructions/reviews/M49-01-review-checklist.md	docs/instructions/phase5/reviews/M49-01-review-checklist.md
R100	docs/instructions/reviews/M49-02-review-checklist.md	docs/instructions/phase5/reviews/M49-02-review-checklist.md
R100	docs/instructions/reviews/M49-03-review-checklist.md	docs/instructions/phase5/reviews/M49-03-review-checklist.md
R100	docs/instructions/reviews/M50-01-review-checklist.md	docs/instructions/phase5/reviews/M50-01-review-checklist.md
R100	docs/instructions/reviews/M50-02-review-checklist.md	docs/instructions/phase5/reviews/M50-02-review-checklist.md
R100	docs/instructions/reviews/M50-03-review-checklist.md	docs/instructions/phase5/reviews/M50-03-review-checklist.md
R100	docs/instructions/reviews/M50-04-review-checklist.md	docs/instructions/phase5/reviews/M50-04-review-checklist.md
R100	docs/instructions/reviews/M50-05-review-checklist.md	docs/instructions/phase5/reviews/M50-05-review-checklist.md
R100	docs/instructions/reviews/M50-06-review-checklist.md	docs/instructions/phase5/reviews/M50-06-review-checklist.md
R100	docs/instructions/reviews/M51-01-review-checklist.md	docs/instructions/phase5/reviews/M51-01-review-checklist.md
R100	docs/instructions/reviews/M51-02a-review-checklist.md	docs/instructions/phase5/reviews/M51-02a-review-checklist.md
R100	docs/instructions/reviews/M51-02b-review-checklist.md	docs/instructions/phase5/reviews/M51-02b-review-checklist.md
R100	docs/instructions/reviews/M51-02c-review-checklist.md	docs/instructions/phase5/reviews/M51-02c-review-checklist.md
R100	docs/instructions/reviews/M51-03-review-checklist.md	docs/instructions/phase5/reviews/M51-03-review-checklist.md
R100	docs/instructions/reviews/M52-01-review-checklist.md	docs/instructions/phase5/reviews/M52-01-review-checklist.md
R100	docs/instructions/reviews/M52-02-review-checklist.md	docs/instructions/phase5/reviews/M52-02-review-checklist.md
R100	docs/instructions/reviews/M52-03-review-checklist.md	docs/instructions/phase5/reviews/M52-03-review-checklist.md
R100	docs/instructions/reviews/M52-04-review-checklist.md	docs/instructions/phase5/reviews/M52-04-review-checklist.md
R100	docs/instructions/reviews/M52-05-review-checklist.md	docs/instructions/phase5/reviews/M52-05-review-checklist.md
R100	docs/instructions/reviews/M52-06-review-checklist.md	docs/instructions/phase5/reviews/M52-06-review-checklist.md
R100	docs/instructions/reviews/M52-07-review-checklist.md	docs/instructions/phase5/reviews/M52-07-review-checklist.md
R100	docs/instructions/reviews/M52-08-review-checklist.md	docs/instructions/phase5/reviews/M52-08-review-checklist.md
R100	docs/instructions/reviews/M52-09-review-checklist.md	docs/instructions/phase5/reviews/M52-09-review-checklist.md
R100	docs/instructions/reviews/M52-10-review-checklist.md	docs/instructions/phase5/reviews/M52-10-review-checklist.md
R100	docs/instructions/reviews/M52-11-review-checklist.md	docs/instructions/phase5/reviews/M52-11-review-checklist.md
R100	docs/instructions/reviews/M52-12-review-checklist.md	docs/instructions/phase5/reviews/M52-12-review-checklist.md
R100	docs/instructions/reviews/M52-13-review-checklist.md	docs/instructions/phase5/reviews/M52-13-review-checklist.md
R100	docs/instructions/reviews/M52-14-review-checklist.md	docs/instructions/phase5/reviews/M52-14-review-checklist.md
R100	docs/instructions/reviews/M52-15-review-checklist.md	docs/instructions/phase5/reviews/M52-15-review-checklist.md
R100	docs/instructions/reviews/M52-16-review-checklist.md	docs/instructions/phase5/reviews/M52-16-review-checklist.md
R100	docs/instructions/reviews/M52-17-review-checklist.md	docs/instructions/phase5/reviews/M52-17-review-checklist.md
R100	docs/instructions/reviews/M52-18-review-checklist.md	docs/instructions/phase5/reviews/M52-18-review-checklist.md
R100	docs/instructions/reviews/M52-19-review-checklist.md	docs/instructions/phase5/reviews/M52-19-review-checklist.md
R100	docs/instructions/reviews/M52-20-review-checklist.md	docs/instructions/phase5/reviews/M52-20-review-checklist.md
R100	docs/instructions/reviews/M52-21-review-checklist.md	docs/instructions/phase5/reviews/M52-21-review-checklist.md
R100	docs/instructions/reviews/M53-01-review-checklist.md	docs/instructions/phase5/reviews/M53-01-review-checklist.md
R100	docs/instructions/reviews/M53-02-review-checklist.md	docs/instructions/phase5/reviews/M53-02-review-checklist.md
R100	docs/instructions/reviews/M53-03-review-checklist.md	docs/instructions/phase5/reviews/M53-03-review-checklist.md
R100	docs/instructions/reviews/M53-04-review-checklist.md	docs/instructions/phase5/reviews/M53-04-review-checklist.md
R100	docs/instructions/reviews/M53-05-review-checklist.md	docs/instructions/phase5/reviews/M53-05-review-checklist.md
R100	docs/instructions/reviews/M53-06-review-checklist.md	docs/instructions/phase5/reviews/M53-06-review-checklist.md
R100	docs/instructions/reviews/M53-07-review-checklist.md	docs/instructions/phase5/reviews/M53-07-review-checklist.md
R100	docs/instructions/reviews/M53-08-review-checklist.md	docs/instructions/phase5/reviews/M53-08-review-checklist.md
R100	docs/instructions/reviews/M57-01-review-checklist.md	docs/instructions/phase5/reviews/M57-01-review-checklist.md
R100	docs/instructions/reviews/M57-02-review-checklist.md	docs/instructions/phase5/reviews/M57-02-review-checklist.md
M	docs/process/rules-verify-and-report.md
M	docs/process/rules-work-map.md
R100	docs/progress/M42-01-completion-report.md	docs/progress/phase5/M42-01-completion-report.md
R100	docs/progress/M42-01-report.md	docs/progress/phase5/M42-01-report.md
R100	docs/progress/M42-02-completion-report.md	docs/progress/phase5/M42-02-completion-report.md
R100	docs/progress/M42-03-completion-report.md	docs/progress/phase5/M42-03-completion-report.md
R100	docs/progress/M42-03-shots/01-data-section.png	docs/progress/phase5/M42-03-shots/01-data-section.png
R100	docs/progress/M42-03-shots/02-backup-done.png	docs/progress/phase5/M42-03-shots/02-backup-done.png
R100	docs/progress/M42-03-shots/03-restore-list.png	docs/progress/phase5/M42-03-shots/03-restore-list.png
R100	docs/progress/M42-03-shots/04-restore-confirm.png	docs/progress/phase5/M42-03-shots/04-restore-confirm.png
R100	docs/progress/M42-03-shots/05-restarting.png	docs/progress/phase5/M42-03-shots/05-restarting.png
R100	docs/progress/M42-03-shots/06-after-restore.png	docs/progress/phase5/M42-03-shots/06-after-restore.png
R100	docs/progress/M42-03-shots/07-restore-list-with-pre-restore.png	docs/progress/phase5/M42-03-shots/07-restore-list-with-pre-restore.png
R100	docs/progress/M42-04-completion-report.md	docs/progress/phase5/M42-04-completion-report.md
R100	docs/progress/M42-05-completion-report.md	docs/progress/phase5/M42-05-completion-report.md
R100	docs/progress/M42-06-completion-report.md	docs/progress/phase5/M42-06-completion-report.md
R100	docs/progress/M44-01-completion-report.md	docs/progress/phase5/M44-01-completion-report.md
R100	docs/progress/M44-01-mock/02-now-vc-special.png	docs/progress/phase5/M44-01-mock/02-now-vc-special.png
R100	docs/progress/M44-01-mock/02-now-vc-super-art.png	docs/progress/phase5/M44-01-mock/02-now-vc-super-art.png
R100	docs/progress/M44-01-mock/02-now-vc-unique.png	docs/progress/phase5/M44-01-mock/02-now-vc-unique.png
R100	docs/progress/M44-01-mock/04-now-list-table-1280.png	docs/progress/phase5/M44-01-mock/04-now-list-table-1280.png
R100	docs/progress/M44-01-mock/05-now-editor-hittype-1280.png	docs/progress/phase5/M44-01-mock/05-now-editor-hittype-1280.png
R100	docs/progress/M44-01-mock/05-now-editor-position-1280.png	docs/progress/phase5/M44-01-mock/05-now-editor-position-1280.png
R100	docs/progress/M44-01-mock/05-now-list-filter-1280.png	docs/progress/phase5/M44-01-mock/05-now-list-filter-1280.png
R100	docs/progress/M44-01-mock/06-now-1920-editor.png	docs/progress/phase5/M44-01-mock/06-now-1920-editor.png
R100	docs/progress/M44-01-mock/06-now-1920-list.png	docs/progress/phase5/M44-01-mock/06-now-1920-list.png
R100	docs/progress/M44-01-mock/06-now-1920-settings.png	docs/progress/phase5/M44-01-mock/06-now-1920-settings.png
R100	docs/progress/M44-01-mock/08-now-editor-basic-1280.png	docs/progress/phase5/M44-01-mock/08-now-editor-basic-1280.png
R100	docs/progress/M44-01-mock/09-now-compare.png	docs/progress/phase5/M44-01-mock/09-now-compare.png
R100	docs/progress/M44-01-mock/09-now-detail.png	docs/progress/phase5/M44-01-mock/09-now-detail.png
R100	docs/progress/M44-01-mock/09-now-editor.png	docs/progress/phase5/M44-01-mock/09-now-editor.png
R100	docs/progress/M44-01-mock/09-now-list.png	docs/progress/phase5/M44-01-mock/09-now-list.png
R100	docs/progress/M44-01-mock/09-now-mycombo.png	docs/progress/phase5/M44-01-mock/09-now-mycombo.png
R100	docs/progress/M44-01-mock/09-now-presets.png	docs/progress/phase5/M44-01-mock/09-now-presets.png
R100	docs/progress/M44-01-mock/09-now-settings.png	docs/progress/phase5/M44-01-mock/09-now-settings.png
R100	docs/progress/M44-01-mock/09-now-trash.png	docs/progress/phase5/M44-01-mock/09-now-trash.png
R100	docs/progress/M44-01-mock/10-now-390-compare.png	docs/progress/phase5/M44-01-mock/10-now-390-compare.png
R100	docs/progress/M44-01-mock/10-now-390-editor.png	docs/progress/phase5/M44-01-mock/10-now-390-editor.png
R100	docs/progress/M44-01-mock/10-now-390-list.png	docs/progress/phase5/M44-01-mock/10-now-390-list.png
R100	docs/progress/M44-01-mock/combo-editor.html	docs/progress/phase5/M44-01-mock/combo-editor.html
R100	docs/progress/M44-01-mock/combo-list.html	docs/progress/phase5/M44-01-mock/combo-list.html
R100	docs/progress/M44-01-mock/index.html	docs/progress/phase5/M44-01-mock/index.html
R100	docs/progress/M44-01-mock/layout-width.html	docs/progress/phase5/M44-01-mock/layout-width.html
R100	docs/progress/M44-01-mock/mobile.html	docs/progress/phase5/M44-01-mock/mobile.html
R100	docs/progress/M44-01-mock/page-title.html	docs/progress/phase5/M44-01-mock/page-title.html
R100	docs/progress/M44-01-mock/vc-buttons.html	docs/progress/phase5/M44-01-mock/vc-buttons.html
R100	docs/progress/M44-01-report.md	docs/progress/phase5/M44-01-report.md
R100	docs/progress/M44-02-completion-report.md	docs/progress/phase5/M44-02-completion-report.md
R100	docs/progress/M44-02-shots/compare-1280.png	docs/progress/phase5/M44-02-shots/compare-1280.png
R100	docs/progress/M44-02-shots/compare-1920.png	docs/progress/phase5/M44-02-shots/compare-1920.png
R100	docs/progress/M44-02-shots/compare-390.png	docs/progress/phase5/M44-02-shots/compare-390.png
R100	docs/progress/M44-02-shots/gameupdate-1280.png	docs/progress/phase5/M44-02-shots/gameupdate-1280.png
R100	docs/progress/M44-02-shots/gameupdate-1920.png	docs/progress/phase5/M44-02-shots/gameupdate-1920.png
R100	docs/progress/M44-02-shots/gameupdate-390.png	docs/progress/phase5/M44-02-shots/gameupdate-390.png
R100	docs/progress/M44-02-shots/list-1280.png	docs/progress/phase5/M44-02-shots/list-1280.png
R100	docs/progress/M44-02-shots/list-1920.png	docs/progress/phase5/M44-02-shots/list-1920.png
R100	docs/progress/M44-02-shots/list-390.png	docs/progress/phase5/M44-02-shots/list-390.png
R100	docs/progress/M44-02-shots/mycombo-1280.png	docs/progress/phase5/M44-02-shots/mycombo-1280.png
R100	docs/progress/M44-02-shots/mycombo-1920.png	docs/progress/phase5/M44-02-shots/mycombo-1920.png
R100	docs/progress/M44-02-shots/mycombo-390.png	docs/progress/phase5/M44-02-shots/mycombo-390.png
R100	docs/progress/M44-02-shots/repro-after-1920.png	docs/progress/phase5/M44-02-shots/repro-after-1920.png
R100	docs/progress/M44-02-shots/repro-after-summary-1920.png	docs/progress/phase5/M44-02-shots/repro-after-summary-1920.png
R100	docs/progress/M44-02-shots/repro-before-1920.png	docs/progress/phase5/M44-02-shots/repro-before-1920.png
R100	docs/progress/M44-02-shots/v2-filter-long-values-1280.png	docs/progress/phase5/M44-02-shots/v2-filter-long-values-1280.png
R100	docs/progress/M44-02-shots/v2-gameupdate-390.png	docs/progress/phase5/M44-02-shots/v2-gameupdate-390.png
R100	docs/progress/M44-02-shots/v2-list-1280.png	docs/progress/phase5/M44-02-shots/v2-list-1280.png
R100	docs/progress/M44-02-shots/v2-list-1920.png	docs/progress/phase5/M44-02-shots/v2-list-1920.png
R100	docs/progress/M44-02-shots/v2-list-390.png	docs/progress/phase5/M44-02-shots/v2-list-390.png
R100	docs/progress/M44-02-shots/v2-mycombo-1280.png	docs/progress/phase5/M44-02-shots/v2-mycombo-1280.png
R100	docs/progress/M44-02-shots/v2-mycombo-1920.png	docs/progress/phase5/M44-02-shots/v2-mycombo-1920.png
R100	docs/progress/M44-02-shots/v2-mycombo-390.png	docs/progress/phase5/M44-02-shots/v2-mycombo-390.png
R100	docs/progress/M44-02-shots/v3-list-1280.png	docs/progress/phase5/M44-02-shots/v3-list-1280.png
R100	docs/progress/M44-02-shots/v3-list-390.png	docs/progress/phase5/M44-02-shots/v3-list-390.png
R100	docs/progress/M44-02-shots/v3-mycombo-1280.png	docs/progress/phase5/M44-02-shots/v3-mycombo-1280.png
R100	docs/progress/M44-03-completion-report.md	docs/progress/phase5/M44-03-completion-report.md
R100	docs/progress/M44-03-shots/1280-edit-hittype.png	docs/progress/phase5/M44-03-shots/1280-edit-hittype.png
R100	docs/progress/M44-03-shots/1280-new-basic.png	docs/progress/phase5/M44-03-shots/1280-new-basic.png
R100	docs/progress/M44-03-shots/1280-new-customStates.png	docs/progress/phase5/M44-03-shots/1280-new-customStates.png
R100	docs/progress/M44-03-shots/1280-new-links.png	docs/progress/phase5/M44-03-shots/1280-new-links.png
R100	docs/progress/M44-03-shots/1280-new-oki.png	docs/progress/phase5/M44-03-shots/1280-new-oki.png
R100	docs/progress/M44-03-shots/1280-new-position.png	docs/progress/phase5/M44-03-shots/1280-new-position.png
R100	docs/progress/M44-03-shots/1280-new-recipe.png	docs/progress/phase5/M44-03-shots/1280-new-recipe.png
R100	docs/progress/M44-03-shots/390-new-basic.png	docs/progress/phase5/M44-03-shots/390-new-basic.png
R100	docs/progress/M44-03-shots/390-new-customStates.png	docs/progress/phase5/M44-03-shots/390-new-customStates.png
R100	docs/progress/M44-03-shots/390-new-links.png	docs/progress/phase5/M44-03-shots/390-new-links.png
R100	docs/progress/M44-03-shots/390-new-oki.png	docs/progress/phase5/M44-03-shots/390-new-oki.png
R100	docs/progress/M44-03-shots/390-new-recipe.png	docs/progress/phase5/M44-03-shots/390-new-recipe.png
R100	docs/progress/M44-04-completion-report.md	docs/progress/phase5/M44-04-completion-report.md
R100	docs/progress/M44-04-shots/addendum-1280-recipe.png	docs/progress/phase5/M44-04-shots/addendum-1280-recipe.png
R100	docs/progress/M44-04-shots/addendum-1280-setup.png	docs/progress/phase5/M44-04-shots/addendum-1280-setup.png
R100	docs/progress/M44-04-shots/addendum-1280-vc-character-state.png	docs/progress/phase5/M44-04-shots/addendum-1280-vc-character-state.png
R100	docs/progress/M44-04-shots/addendum-1280-vc-special.png	docs/progress/phase5/M44-04-shots/addendum-1280-vc-special.png
R100	docs/progress/M44-04-shots/addendum-1280-vc-super-art.png	docs/progress/phase5/M44-04-shots/addendum-1280-vc-super-art.png
R100	docs/progress/M44-04-shots/addendum-1280-vc-unique.png	docs/progress/phase5/M44-04-shots/addendum-1280-vc-unique.png
R100	docs/progress/M44-04-shots/addendum-390-recipe.png	docs/progress/phase5/M44-04-shots/addendum-390-recipe.png
R100	docs/progress/M44-04-shots/addendum-390-setup.png	docs/progress/phase5/M44-04-shots/addendum-390-setup.png
R100	docs/progress/M44-04-shots/addendum-390-vc-character-state.png	docs/progress/phase5/M44-04-shots/addendum-390-vc-character-state.png
R100	docs/progress/M44-04-shots/addendum-390-vc-special.png	docs/progress/phase5/M44-04-shots/addendum-390-vc-special.png
R100	docs/progress/M44-04-shots/addendum-390-vc-super-art.png	docs/progress/phase5/M44-04-shots/addendum-390-vc-super-art.png
R100	docs/progress/M44-04-shots/addendum-390-vc-unique.png	docs/progress/phase5/M44-04-shots/addendum-390-vc-unique.png
R100	docs/progress/M44-04-shots/sheet-1280-character-state.png	docs/progress/phase5/M44-04-shots/sheet-1280-character-state.png
R100	docs/progress/M44-04-shots/sheet-1280-special.png	docs/progress/phase5/M44-04-shots/sheet-1280-special.png
R100	docs/progress/M44-04-shots/sheet-1280-super-art.png	docs/progress/phase5/M44-04-shots/sheet-1280-super-art.png
R100	docs/progress/M44-04-shots/sheet-1280-unique.png	docs/progress/phase5/M44-04-shots/sheet-1280-unique.png
R100	docs/progress/M44-04-shots/sheet-390-character-state.png	docs/progress/phase5/M44-04-shots/sheet-390-character-state.png
R100	docs/progress/M44-04-shots/sheet-390-special.png	docs/progress/phase5/M44-04-shots/sheet-390-special.png
R100	docs/progress/M44-04-shots/sheet-390-super-art.png	docs/progress/phase5/M44-04-shots/sheet-390-super-art.png
R100	docs/progress/M44-04-shots/sheet-390-unique.png	docs/progress/phase5/M44-04-shots/sheet-390-unique.png
R100	docs/progress/M44-04-shots/stage0-1280-special-6.png	docs/progress/phase5/M44-04-shots/stage0-1280-special-6.png
R100	docs/progress/M44-04-shots/stage0-390-special-3.png	docs/progress/phase5/M44-04-shots/stage0-390-special-3.png
R100	docs/progress/M44-04-shots/stage0-390-super-art-3.png	docs/progress/phase5/M44-04-shots/stage0-390-super-art-3.png
R100	docs/progress/M44-04-shots/stage0-390-super-art-6.png	docs/progress/phase5/M44-04-shots/stage0-390-super-art-6.png
R100	docs/progress/M44-04-shots/stage0-390-unique-3.png	docs/progress/phase5/M44-04-shots/stage0-390-unique-3.png
R100	docs/progress/M44-05-completion-report.md	docs/progress/phase5/M44-05-completion-report.md
R100	docs/progress/M44-05-shots/list-1280.png	docs/progress/phase5/M44-05-shots/list-1280.png
R100	docs/progress/M44-05-shots/list-1920.png	docs/progress/phase5/M44-05-shots/list-1920.png
R100	docs/progress/M44-05-shots/list-390.png	docs/progress/phase5/M44-05-shots/list-390.png
R100	docs/progress/M44-05-shots/mycombo-1280.png	docs/progress/phase5/M44-05-shots/mycombo-1280.png
R100	docs/progress/M44-05-shots/mycombo-1920.png	docs/progress/phase5/M44-05-shots/mycombo-1920.png
R100	docs/progress/M44-05-shots/mycombo-390.png	docs/progress/phase5/M44-05-shots/mycombo-390.png
R100	docs/progress/M44-05-shots/new-1280.png	docs/progress/phase5/M44-05-shots/new-1280.png
R100	docs/progress/M44-05-shots/new-1920.png	docs/progress/phase5/M44-05-shots/new-1920.png
R100	docs/progress/M44-05-shots/new-390.png	docs/progress/phase5/M44-05-shots/new-390.png
R100	docs/progress/M44-05-shots/settings-1280.png	docs/progress/phase5/M44-05-shots/settings-1280.png
R100	docs/progress/M44-05-shots/settings-1920.png	docs/progress/phase5/M44-05-shots/settings-1920.png
R100	docs/progress/M44-05-shots/settings-390.png	docs/progress/phase5/M44-05-shots/settings-390.png
R100	docs/progress/M45-01-completion-report.md	docs/progress/phase5/M45-01-completion-report.md
R100	docs/progress/M45-02-completion-report.md	docs/progress/phase5/M45-02-completion-report.md
R100	docs/progress/M45-03-completion-report.md	docs/progress/phase5/M45-03-completion-report.md
R100	docs/progress/M45-04-completion-report.md	docs/progress/phase5/M45-04-completion-report.md
R100	docs/progress/M45-05-completion-report.md	docs/progress/phase5/M45-05-completion-report.md
R100	docs/progress/M45-RESEARCH-01-report.md	docs/progress/phase5/M45-RESEARCH-01-report.md
R100	docs/progress/M46-02-completion-report.md	docs/progress/phase5/M46-02-completion-report.md
R100	docs/progress/M46-03-completion-report.md	docs/progress/phase5/M46-03-completion-report.md
R100	docs/progress/M46-04-completion-report.md	docs/progress/phase5/M46-04-completion-report.md
R100	docs/progress/M46-RESEARCH-01-report.md	docs/progress/phase5/M46-RESEARCH-01-report.md
R100	docs/progress/M47-01-completion-report.md	docs/progress/phase5/M47-01-completion-report.md
R100	docs/progress/M47-01-mock/00-now-notice-open.png	docs/progress/phase5/M47-01-mock/00-now-notice-open.png
R100	docs/progress/M47-01-mock/01-now-meaty-panel.png	docs/progress/phase5/M47-01-mock/01-now-meaty-panel.png
R100	docs/progress/M47-01-mock/02-now-meaty-results.png	docs/progress/phase5/M47-01-mock/02-now-meaty-results.png
R100	docs/progress/M47-01-mock/03-now-gap-panel.png	docs/progress/phase5/M47-01-mock/03-now-gap-panel.png
R100	docs/progress/M47-01-mock/04-now-nmax-below-min-hint.png	docs/progress/phase5/M47-01-mock/04-now-nmax-below-min-hint.png
R100	docs/progress/M47-01-mock/condition-panel.html	docs/progress/phase5/M47-01-mock/condition-panel.html
R100	docs/progress/M47-01-mock/index.html	docs/progress/phase5/M47-01-mock/index.html
R100	docs/progress/M47-01-mock/projectile-note.html	docs/progress/phase5/M47-01-mock/projectile-note.html
R100	docs/progress/M47-01-mock/reference-layout.html	docs/progress/phase5/M47-01-mock/reference-layout.html
R100	docs/progress/M47-01-report.md	docs/progress/phase5/M47-01-report.md
R100	docs/progress/M47-02-completion-report.md	docs/progress/phase5/M47-02-completion-report.md
R100	docs/progress/M47-03-completion-report.md	docs/progress/phase5/M47-03-completion-report.md
R100	docs/progress/M47-04-completion-report.md	docs/progress/phase5/M47-04-completion-report.md
R100	docs/progress/M47-05-completion-report.md	docs/progress/phase5/M47-05-completion-report.md
R100	docs/progress/M47-RESEARCH-01-report.md	docs/progress/phase5/M47-RESEARCH-01-report.md
R100	docs/progress/M48-01-completion-report.md	docs/progress/phase5/M48-01-completion-report.md
R100	docs/progress/M48-01-mock/01-now-a-untouched.png	docs/progress/phase5/M48-01-mock/01-now-a-untouched.png
R100	docs/progress/M48-01-mock/01-now-b-touched.png	docs/progress/phase5/M48-01-mock/01-now-b-touched.png
R100	docs/progress/M48-01-mock/01-now-c-old-saved.png	docs/progress/phase5/M48-01-mock/01-now-c-old-saved.png
R100	docs/progress/M48-01-mock/08-now-search-no-opponent.png	docs/progress/phase5/M48-01-mock/08-now-search-no-opponent.png
R100	docs/progress/M48-01-mock/09-now-editor-both-paths.png	docs/progress/phase5/M48-01-mock/09-now-editor-both-paths.png
R100	docs/progress/M48-01-mock/09-now-fr301-toast.png	docs/progress/phase5/M48-01-mock/09-now-fr301-toast.png
R100	docs/progress/M48-01-mock/09-now-list-materialize-toast.png	docs/progress/phase5/M48-01-mock/09-now-list-materialize-toast.png
R100	docs/progress/M48-01-mock/09-now-manual-register.png	docs/progress/phase5/M48-01-mock/09-now-manual-register.png
R100	docs/progress/M48-01-mock/09-now-tree-before.png	docs/progress/phase5/M48-01-mock/09-now-tree-before.png
R100	docs/progress/M48-01-mock/09-now-tree-register.png	docs/progress/phase5/M48-01-mock/09-now-tree-register.png
R100	docs/progress/M48-01-mock/10-now-a-before.png	docs/progress/phase5/M48-01-mock/10-now-a-before.png
R100	docs/progress/M48-01-mock/10-now-b-after.png	docs/progress/phase5/M48-01-mock/10-now-b-after.png
R100	docs/progress/M48-01-mock/12-now-manual-lane.png	docs/progress/phase5/M48-01-mock/12-now-manual-lane.png
R100	docs/progress/M48-01-mock/17-now-details.png	docs/progress/phase5/M48-01-mock/17-now-details.png
R100	docs/progress/M48-01-mock/21-now-a-select.png	docs/progress/phase5/M48-01-mock/21-now-a-select.png
R100	docs/progress/M48-01-mock/21-now-b-selected.png	docs/progress/phase5/M48-01-mock/21-now-b-selected.png
R100	docs/progress/M48-01-mock/21-now-c-after-reload.png	docs/progress/phase5/M48-01-mock/21-now-c-after-reload.png
R100	docs/progress/M48-01-mock/22-now-a-table.png	docs/progress/phase5/M48-01-mock/22-now-a-table.png
R100	docs/progress/M48-01-mock/22-now-b-dialog-cleared.png	docs/progress/phase5/M48-01-mock/22-now-b-dialog-cleared.png
R100	docs/progress/M48-01-mock/22-now-c-after.png	docs/progress/phase5/M48-01-mock/22-now-c-after.png
R100	docs/progress/M48-01-mock/column-default.html	docs/progress/phase5/M48-01-mock/column-default.html
R100	docs/progress/M48-01-mock/dmg0-list.html	docs/progress/phase5/M48-01-mock/dmg0-list.html
R100	docs/progress/M48-01-mock/index.html	docs/progress/phase5/M48-01-mock/index.html
R100	docs/progress/M48-01-mock/punish-list.html	docs/progress/phase5/M48-01-mock/punish-list.html
R100	docs/progress/M48-01-mock/punish-search.html	docs/progress/phase5/M48-01-mock/punish-search.html
R100	docs/progress/M48-01-mock/settings-log.html	docs/progress/phase5/M48-01-mock/settings-log.html
R100	docs/progress/M48-01-mock/tag-color.html	docs/progress/phase5/M48-01-mock/tag-color.html
R100	docs/progress/M48-01-mock/user-select.html	docs/progress/phase5/M48-01-mock/user-select.html
R100	docs/progress/M48-01-report.md	docs/progress/phase5/M48-01-report.md
R100	docs/progress/M48-02-completion-report.md	docs/progress/phase5/M48-02-completion-report.md
R100	docs/progress/M48-03-completion-report.md	docs/progress/phase5/M48-03-completion-report.md
R100	docs/progress/M48-04-completion-report.md	docs/progress/phase5/M48-04-completion-report.md
R100	docs/progress/M48-05-completion-report.md	docs/progress/phase5/M48-05-completion-report.md
R100	docs/progress/M48-06-completion-report.md	docs/progress/phase5/M48-06-completion-report.md
R100	docs/progress/M48-06-screens/custom-akuma.png	docs/progress/phase5/M48-06-screens/custom-akuma.png
R100	docs/progress/M48-06-screens/custom-chun_li.png	docs/progress/phase5/M48-06-screens/custom-chun_li.png
R100	docs/progress/M48-06-screens/custom-rashid.png	docs/progress/phase5/M48-06-screens/custom-rashid.png
R100	docs/progress/M48-06-screens/numeric-akuma.png	docs/progress/phase5/M48-06-screens/numeric-akuma.png
R100	docs/progress/M48-06-screens/numeric-chun_li.png	docs/progress/phase5/M48-06-screens/numeric-chun_li.png
R100	docs/progress/M48-06-screens/numeric-rashid.png	docs/progress/phase5/M48-06-screens/numeric-rashid.png
R100	docs/progress/M48-06-screens/srk-akuma.png	docs/progress/phase5/M48-06-screens/srk-akuma.png
R100	docs/progress/M48-06-screens/srk-chun_li.png	docs/progress/phase5/M48-06-screens/srk-chun_li.png
R100	docs/progress/M48-06-screens/srk-rashid.png	docs/progress/phase5/M48-06-screens/srk-rashid.png
R100	docs/progress/M48-07-completion-report.md	docs/progress/phase5/M48-07-completion-report.md
R100	docs/progress/M48-07-screens/punish-search-after-cammy-1280.png	docs/progress/phase5/M48-07-screens/punish-search-after-cammy-1280.png
R100	docs/progress/M48-07-screens/punish-search-after-cammy-1920.png	docs/progress/phase5/M48-07-screens/punish-search-after-cammy-1920.png
R100	docs/progress/M48-07-screens/punish-search-before-cammy-1280.png	docs/progress/phase5/M48-07-screens/punish-search-before-cammy-1280.png
R100	docs/progress/M48-07-screens/punish-search-before-cammy-1920.png	docs/progress/phase5/M48-07-screens/punish-search-before-cammy-1920.png
R100	docs/progress/M48-08-completion-report.md	docs/progress/phase5/M48-08-completion-report.md
R100	docs/progress/M48-RESEARCH-01-report.md	docs/progress/phase5/M48-RESEARCH-01-report.md
R100	docs/progress/M49-01-completion-report.md	docs/progress/phase5/M49-01-completion-report.md
R100	docs/progress/M49-02-completion-report.md	docs/progress/phase5/M49-02-completion-report.md
R100	docs/progress/M49-03-completion-report.md	docs/progress/phase5/M49-03-completion-report.md
R100	docs/progress/M49-RESEARCH-01-report.md	docs/progress/phase5/M49-RESEARCH-01-report.md
R100	docs/progress/M50-01-completion-report.md	docs/progress/phase5/M50-01-completion-report.md
R100	docs/progress/M50-02-completion-report.md	docs/progress/phase5/M50-02-completion-report.md
R100	docs/progress/M50-03-completion-report.md	docs/progress/phase5/M50-03-completion-report.md
R100	docs/progress/M50-04-completion-report.md	docs/progress/phase5/M50-04-completion-report.md
R100	docs/progress/M50-05-completion-report.md	docs/progress/phase5/M50-05-completion-report.md
R100	docs/progress/M50-06-completion-report.md	docs/progress/phase5/M50-06-completion-report.md
R100	docs/progress/M50-RESEARCH-01-report.md	docs/progress/phase5/M50-RESEARCH-01-report.md
R100	docs/progress/M51-01-completion-report.md	docs/progress/phase5/M51-01-completion-report.md
R100	docs/progress/M51-02a-completion-report.md	docs/progress/phase5/M51-02a-completion-report.md
R100	docs/progress/M51-02b-completion-report.md	docs/progress/phase5/M51-02b-completion-report.md
R100	docs/progress/M51-02c-completion-report.md	docs/progress/phase5/M51-02c-completion-report.md
R100	docs/progress/M51-03-completion-report.md	docs/progress/phase5/M51-03-completion-report.md
R100	docs/progress/M51-RESEARCH-01-report.md	docs/progress/phase5/M51-RESEARCH-01-report.md
R100	docs/progress/M52-01-completion-report.md	docs/progress/phase5/M52-01-completion-report.md
R100	docs/progress/M52-02-completion-report.md	docs/progress/phase5/M52-02-completion-report.md
R100	docs/progress/M52-03-completion-report.md	docs/progress/phase5/M52-03-completion-report.md
R100	docs/progress/M52-04-completion-report.md	docs/progress/phase5/M52-04-completion-report.md
R100	docs/progress/M52-05-completion-report.md	docs/progress/phase5/M52-05-completion-report.md
R100	docs/progress/M52-06-completion-report.md	docs/progress/phase5/M52-06-completion-report.md
R100	docs/progress/M52-07-completion-report.md	docs/progress/phase5/M52-07-completion-report.md
R100	docs/progress/M52-08-completion-report.md	docs/progress/phase5/M52-08-completion-report.md
R100	docs/progress/M52-09-completion-report.md	docs/progress/phase5/M52-09-completion-report.md
R100	docs/progress/M52-10-completion-report.md	docs/progress/phase5/M52-10-completion-report.md
R100	docs/progress/M52-11-completion-report.md	docs/progress/phase5/M52-11-completion-report.md
R100	docs/progress/M52-12-completion-report.md	docs/progress/phase5/M52-12-completion-report.md
R100	docs/progress/M52-13-completion-report.md	docs/progress/phase5/M52-13-completion-report.md
R100	docs/progress/M52-14-completion-report.md	docs/progress/phase5/M52-14-completion-report.md
R100	docs/progress/M52-15-completion-report.md	docs/progress/phase5/M52-15-completion-report.md
R100	docs/progress/M52-16-completion-report.md	docs/progress/phase5/M52-16-completion-report.md
R100	docs/progress/M52-17-completion-report.md	docs/progress/phase5/M52-17-completion-report.md
R100	docs/progress/M52-18-completion-report.md	docs/progress/phase5/M52-18-completion-report.md
R100	docs/progress/M52-19-completion-report.md	docs/progress/phase5/M52-19-completion-report.md
R100	docs/progress/M52-20-completion-report.md	docs/progress/phase5/M52-20-completion-report.md
R100	docs/progress/M52-21-completion-report.md	docs/progress/phase5/M52-21-completion-report.md
R100	docs/progress/M52-RESEARCH-01-report.md	docs/progress/phase5/M52-RESEARCH-01-report.md
R100	docs/progress/M52-RESEARCH-02-report.md	docs/progress/phase5/M52-RESEARCH-02-report.md
R100	docs/progress/M53-01-completion-report.md	docs/progress/phase5/M53-01-completion-report.md
R100	docs/progress/M53-02-completion-report.md	docs/progress/phase5/M53-02-completion-report.md
R100	docs/progress/M53-03-completion-report.md	docs/progress/phase5/M53-03-completion-report.md
R100	docs/progress/M53-04-completion-report.md	docs/progress/phase5/M53-04-completion-report.md
R100	docs/progress/M53-05-completion-report.md	docs/progress/phase5/M53-05-completion-report.md
R100	docs/progress/M53-06-completion-report.md	docs/progress/phase5/M53-06-completion-report.md
R100	docs/progress/M53-07-completion-report.md	docs/progress/phase5/M53-07-completion-report.md
R100	docs/progress/M53-08-completion-report.md	docs/progress/phase5/M53-08-completion-report.md
R100	docs/progress/M53-RESEARCH-01-report.md	docs/progress/phase5/M53-RESEARCH-01-report.md
R100	docs/progress/M57-01-completion-report.md	docs/progress/phase5/M57-01-completion-report.md
R100	docs/progress/M57-02-completion-report.md	docs/progress/phase5/M57-02-completion-report.md
R100	docs/progress/m42-01-review.md	docs/progress/phase5/m42-01-review.md
R100	docs/progress/m42-02-review.md	docs/progress/phase5/m42-02-review.md
R100	docs/progress/m42-03-review.md	docs/progress/phase5/m42-03-review.md
R100	docs/progress/m42-04-review.md	docs/progress/phase5/m42-04-review.md
R100	docs/progress/m42-05-review.md	docs/progress/phase5/m42-05-review.md
R100	docs/progress/m42-06-review.md	docs/progress/phase5/m42-06-review.md
R100	docs/progress/m44-01-review.md	docs/progress/phase5/m44-01-review.md
R100	docs/progress/m44-02-review-2.md	docs/progress/phase5/m44-02-review-2.md
R100	docs/progress/m44-02-review.md	docs/progress/phase5/m44-02-review.md
R100	docs/progress/m44-03-review.md	docs/progress/phase5/m44-03-review.md
R100	docs/progress/m44-04-review-2.md	docs/progress/phase5/m44-04-review-2.md
R100	docs/progress/m44-04-review.md	docs/progress/phase5/m44-04-review.md
R100	docs/progress/m44-05-review.md	docs/progress/phase5/m44-05-review.md
R100	docs/progress/m45-01-review.md	docs/progress/phase5/m45-01-review.md
R100	docs/progress/m45-02-review.md	docs/progress/phase5/m45-02-review.md
R100	docs/progress/m45-03-review.md	docs/progress/phase5/m45-03-review.md
R100	docs/progress/m45-04-review.md	docs/progress/phase5/m45-04-review.md
R100	docs/progress/m45-05-review.md	docs/progress/phase5/m45-05-review.md
R100	docs/progress/m46-02-review.md	docs/progress/phase5/m46-02-review.md
R100	docs/progress/m46-03-review.md	docs/progress/phase5/m46-03-review.md
R100	docs/progress/m46-04-review.md	docs/progress/phase5/m46-04-review.md
R100	docs/progress/m47-01-review.md	docs/progress/phase5/m47-01-review.md
R100	docs/progress/m47-02-review.md	docs/progress/phase5/m47-02-review.md
R100	docs/progress/m47-03-review.md	docs/progress/phase5/m47-03-review.md
R100	docs/progress/m47-04-review.md	docs/progress/phase5/m47-04-review.md
R100	docs/progress/m47-05-review.md	docs/progress/phase5/m47-05-review.md
R100	docs/progress/m48-01-review.md	docs/progress/phase5/m48-01-review.md
R100	docs/progress/m48-02-review.md	docs/progress/phase5/m48-02-review.md
R100	docs/progress/m48-03-review.md	docs/progress/phase5/m48-03-review.md
R100	docs/progress/m48-04-review.md	docs/progress/phase5/m48-04-review.md
R100	docs/progress/m48-05-review.md	docs/progress/phase5/m48-05-review.md
R100	docs/progress/m48-06-review.md	docs/progress/phase5/m48-06-review.md
R100	docs/progress/m48-07-review.md	docs/progress/phase5/m48-07-review.md
R100	docs/progress/m48-08-review.md	docs/progress/phase5/m48-08-review.md
R100	docs/progress/m49-01-review.md	docs/progress/phase5/m49-01-review.md
R100	docs/progress/m49-02-review.md	docs/progress/phase5/m49-02-review.md
R100	docs/progress/m49-03-review.md	docs/progress/phase5/m49-03-review.md
R100	docs/progress/m50-01-review.md	docs/progress/phase5/m50-01-review.md
R100	docs/progress/m50-02-review.md	docs/progress/phase5/m50-02-review.md
R100	docs/progress/m50-03-review.md	docs/progress/phase5/m50-03-review.md
R100	docs/progress/m50-04-review.md	docs/progress/phase5/m50-04-review.md
R100	docs/progress/m50-05-review.md	docs/progress/phase5/m50-05-review.md
R100	docs/progress/m50-06-review.md	docs/progress/phase5/m50-06-review.md
R100	docs/progress/m51-01-review.md	docs/progress/phase5/m51-01-review.md
R100	docs/progress/m51-02a-review.md	docs/progress/phase5/m51-02a-review.md
R100	docs/progress/m51-02b-review.md	docs/progress/phase5/m51-02b-review.md
R100	docs/progress/m51-02c-review.md	docs/progress/phase5/m51-02c-review.md
R100	docs/progress/m51-03-review.md	docs/progress/phase5/m51-03-review.md
R100	docs/progress/m52-01-review.md	docs/progress/phase5/m52-01-review.md
R100	docs/progress/m52-02-review.md	docs/progress/phase5/m52-02-review.md
R100	docs/progress/m52-03-review.md	docs/progress/phase5/m52-03-review.md
R100	docs/progress/m52-04-review.md	docs/progress/phase5/m52-04-review.md
R100	docs/progress/m52-05-review.md	docs/progress/phase5/m52-05-review.md
R100	docs/progress/m52-06-review.md	docs/progress/phase5/m52-06-review.md
R100	docs/progress/m52-07-review.md	docs/progress/phase5/m52-07-review.md
R100	docs/progress/m52-08-review.md	docs/progress/phase5/m52-08-review.md
R100	docs/progress/m52-09-review.md	docs/progress/phase5/m52-09-review.md
R100	docs/progress/m52-10-review.md	docs/progress/phase5/m52-10-review.md
R100	docs/progress/m52-11-review.md	docs/progress/phase5/m52-11-review.md
R100	docs/progress/m52-12-review.md	docs/progress/phase5/m52-12-review.md
R100	docs/progress/m52-13-review.md	docs/progress/phase5/m52-13-review.md
R100	docs/progress/m52-14-review.md	docs/progress/phase5/m52-14-review.md
R100	docs/progress/m52-15-review.md	docs/progress/phase5/m52-15-review.md
R100	docs/progress/m52-16-review.md	docs/progress/phase5/m52-16-review.md
R100	docs/progress/m52-17-review.md	docs/progress/phase5/m52-17-review.md
R100	docs/progress/m52-18-review.md	docs/progress/phase5/m52-18-review.md
R100	docs/progress/m52-19-review.md	docs/progress/phase5/m52-19-review.md
R100	docs/progress/m52-20-review.md	docs/progress/phase5/m52-20-review.md
R100	docs/progress/m52-21-review.md	docs/progress/phase5/m52-21-review.md
R100	docs/progress/m53-01-review.md	docs/progress/phase5/m53-01-review.md
R100	docs/progress/m53-02-review.md	docs/progress/phase5/m53-02-review.md
R100	docs/progress/m53-03-review.md	docs/progress/phase5/m53-03-review.md
R100	docs/progress/m53-04-review.md	docs/progress/phase5/m53-04-review.md
R100	docs/progress/m53-05-review.md	docs/progress/phase5/m53-05-review.md
R100	docs/progress/m53-06-review.md	docs/progress/phase5/m53-06-review.md
R100	docs/progress/m53-07-review.md	docs/progress/phase5/m53-07-review.md
R100	docs/progress/m53-08-review.md	docs/progress/phase5/m53-08-review.md
R100	docs/progress/m57-01-review.md	docs/progress/phase5/m57-01-review.md
R100	docs/progress/m57-02-review.md	docs/progress/phase5/m57-02-review.md
M	internal/service/setplay/cancel.go
M	web/src/features/combo/moveLabel.test.ts
```

</details>

## 8. 申し送り（followup の原稿の形。設計卓が畳む）

| ID（仮） | 発生元 | 未解消の内容 | 再開に必要な条件 | 記録日 ・状態 |
|---|---|---|---|---|
| `phase5-archive-refs-in-desk-files` | 本整理（`D-1316`） | `parallel-board.md`（80）・`followup-backlog.md`（27）・`docs/design/`（7）に、移した文書の元のパスが残っている（§6 に全部の一覧）。 | 設計卓が §6 の一覧どおり直すか、歴史の記録として残すかを決める | 2026-11-15 ・未着手 |
| `phase5-archive-intra-refs` | 本整理（`D-1316`） | 移した文書どうしの中の参照は元のパスのまま（中身を変えないため）。docs-map で引ける。 | 直す要は無い想定。直すなら開発者の判断 | 2026-11-15 ・情報 |

---

*以上。*
