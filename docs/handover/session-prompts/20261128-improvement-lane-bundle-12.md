# 投入プロンプト: 改善レーン 束 12——公開リポの赤 ・除外の一覧の片づけ ・フックの注記 ・テストの揺れ

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-28・`D-1401`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | (1) 公開リポの `main` で赤の検査 2 本 ／ (2) picomatch の除外の行を外す ／ (3) postcss-selector-parser を範囲の中で上げて除外の行を外す ／ (4) `mcp-allowlist-guard.sh` の冒頭コメント ／ (5) `ComboListPage` のテストの時間切れ ／ (6) `m56-05` の幅 1280 の 40px |
| 目的 | `v0.5.0` のリリースで見つかったものを、**次の同期 ・picomatch の除外の期限（2026-12-18）より前に**片づける |
| 前提 | (1) **postcss-selector-parser は lockfile だけで上げる**（`web/package.json` の範囲 `^6.1.2` の中の 6.1.5 以上。範囲 ・`pnpm.overrides` は変えない）＝開発者の判断「次の版で lockfile を上げて行を外す」（`D-1400`）／ (2) 除外の一覧の行を外すのは判定を変える ⇒ PR の `security-vuln.yml` を通す ／ (3) **検査を弱めない**＝(1) の 2 本は「公開スナップショットが DENY した範囲は在らなくてよい」と読む形にし、開発リポでの検査の強さは変えない |
| 追跡 | 裁定 `D-1401` ・followup `public-repo-pr-checks-seed-data-red` ・`picomatch-exclusion-expires-20261218` ・`rj75-postcss-selector-parser-reason-stale` ・`mcp-allowlist-guard-header-stale` ・`combolistpage-tests-timeout-under-load` ・`m56-05-width-1280-overflow-40px` ・`bundle-9-ci-run-unverified`（knip の summary） |
| 並列 | **`M61-01`（利用者の削除）と並列可**＝向こうは `internal/` ・設定の画面 ・ロケール。本束が `web/` で触るのは lockfile と `ComboListPage` のテスト ・`m56-05` の spec だけ。**★本束は CI の検査の段（`check-doc-refs` ・`check-third-party-attribution`）を変える ⇒ 本束が先に main に入ったら、`M61-01` はマージの前にその 2 本を手元で回す**（playbook §4.80 規約 3） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- 出所＝`v0.5.0` のリリース支援の完了報告 `docs/progress/20261120-release-support-v0-5-0-completion-report.md` §2 ・§4。束 11 の完了報告 §9-1（フックの冒頭コメント）。
- `pre-push-guard` は commit と push を 1 つのコマンドにすると止める（followup `commit-push-one-command-guard`）。プロンプトの中で「別のコマンドで打つ」と書いた。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 12＝公開リポの赤 ・除外の一覧の片づけ ・フックの注記 ・テストの揺れ）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/improvement-lane-bundle-12` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。先頭が `## claude/…` ならそのブランチを使う。**commit と push は別のコマンドで打つ**（1 つにまとめると `pre-push-guard` が止める）。push は `git push origin <作業ブランチ名>` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1401' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。
4. 読む＝`v0.5.0` のリリース支援の完了報告（`docs/progress/20261120-release-support-v0-5-0-completion-report.md` §2 ・§4）・`docs/process/public-release-runbook.md` §3（公開スナップショット）・`scripts/public-snapshot-manifest.txt`（DENY の範囲）・`docs/process/rules-machine-checks.md` ・`docs/process/rules-dependency-policy.md`（容認している既知の勧告）・`scripts/vuln-exclusions.tsv` ・followup の追跡の 7 行（`grep -n` で引く）。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook を編集しない。** 番号を自分で振らない。
- **触ってよいもの**＝`scripts/` ・`.claude/hooks/mcp-allowlist-guard.sh`（冒頭コメントだけ）・`docs/process/` ・`web/pnpm-lock.yaml`（#3 だけ）・`web/src/pages/ComboListPage.pagination.test.tsx` ほか #5 のテスト ・`web/e2e/m56-05-inline-edit-compact.spec.ts`（#6 で原因が spec 側と分かったときだけ）。**`web/package.json` ・`internal/` ・`cmd/` ・`migrations/` ・`web/src` の prod ・`.claude/settings.json` ・`.codex/` には触らない。** 新しい依存は足さない。
- **検査を弱めない**（skip ・`continue-on-error` ・閾値を緩めること ・テストの期待値を緩めること）。
- **Plan Mode で始める。** Plan に次を並べ、開発者の承認を得てから実装に入る：(a) #1 の直し方（2 本が「DENY した範囲は在らなくてよい」と読む作り。開発リポでの強さが変わらないことの示し方）／ (b) #3 の上げる版と、`pnpm why postcss-selector-parser` の結果 ／ (c) #5 の時間切れの原因の見立てと直し方 ／ (d) #6 の原因の調べ方。

## やること

### #1 公開リポの `main` で赤の 2 本（`public-repo-pr-checks-seed-data-red`）

`check-doc-refs.sh`（`.claude/commands/precheck_seed_data.md` → `docs/seed-data/` の 5 件）と `check-third-party-attribution.sh`（R3 ・R8＝`REUSE.toml` の `docs/seed-data/**` に当たるファイルが 0 件）が、公開リポでは赤になる（`docs/seed-data/**` は `scripts/public-snapshot-manifest.txt` で DENY）。

1. **公開スナップショットの中で回したときだけ、DENY された範囲を「在らなくてよい」と読む**作りにする。公開スナップショットかどうかの見分け方（manifest を読む ・目印のファイル ・環境変数 等）は Plan で示す。**開発リポで回したときの判定は 1 つも変えない。**
2. **確かめ**＝`bash scripts/make-public-snapshot.sh --ref HEAD --out <スクラッチ>` で作ったスナップショットの中で 2 本を回して緑 ／ 開発リポで `docs/seed-data/` の参照先を 1 件一時的に消すと、今までどおり赤（破壊確認）。
3. `rules-machine-checks.md` の 2 本の行に、公開スナップショットでの読み方を 1 行。

### #2 picomatch の除外の行を外す（`picomatch-exclusion-expires-20261218`）

`GHSA-fc5q-39xc-vjpf` は 2026-11-18 に勧告が取り下げられた（`withdrawn_at`）。行を残したまま期限（2026-12-18）を過ぎると、出ていなくても WAIT になる。

1. 取り下げを確かめる（`pnpm audit` ・勧告の `withdrawn_at`。出力を貼る）。
2. `scripts/vuln-exclusions.tsv` から行を外す。`rules-dependency-policy.md` の該当の行も直す。
3. `bash scripts/app-build-supplychain-check.sh` の判定を外す前後で貼る（外した後も picomatch が出ないこと）。`--self-test` が合格のまま。

### #3 postcss-selector-parser を範囲の中で上げる（`rj75-postcss-selector-parser-reason-stale`）

`GHSA-rj75` の容認の理由「override で 7.1.6 へ上げると壊れうる」は古い＝6 系の修正版（6.1.5 ・6.1.6）が `^6.1.2` の範囲の中に出ている。

1. `cd web && pnpm why postcss-selector-parser` を貼る。
2. **lockfile だけで上げる**（`pnpm update postcss-selector-parser` 等。`package.json` の範囲 ・`pnpm.overrides` は変えない）。上げられない（親が古い版に固定している 等）なら、当てずに止めて開発者に報告する。
3. 上がったら `vuln-exclusions.tsv` の行を外し、`rules-dependency-policy.md` を直す。`app-build-supplychain-check.sh` の前後を貼る。
4. lockfile を変えたので段 (ii) の全数（下の「テスト」）。

### #4 `mcp-allowlist-guard.sh` の冒頭コメント（`mcp-allowlist-guard-header-stale`）

冒頭の「settings の差分を開発者が当てるまでは一括で止めている ・本フックは settings に登録されるまで動かない」は、2026-11-18 に当てた後の今は誤り。「2026-07-20〜2026-11-17 は settings の一括 deny。2026-11-18 から本フックが登録済み（`60d2947`）」へ直す。**振る舞いは変えない**（`--self-test` が合格のまま ・差分はコメントだけ）。

### #5 `ComboListPage` のテストの時間切れ（`combolistpage-tests-timeout-under-load`）

`ComboListPage.pagination.test.tsx`（ほか `ComboListPage.inline-edit.test.tsx`）が、24 コアの devContainer では既定の並列で 2 回とも 5 秒の時間切れで赤（`--maxWorkers=8` ・単独では緑。単独で 1253ms）。

1. 時間切れの原因を見立てる（重い描画 ・待ちの書き方 ・偽のタイマー ・ほかのテストとの取り合い 等）。**時間の上限を上げるだけで閉じない**。上限を上げるなら、その本の所要の実測と、上げる理由を書く。
2. 直した後、既定の並列で全数の Vitest を 3 回回して緑を貼る。

### #6 `m56-05` の幅 1280 の 40px（`m56-05-width-1280-overflow-40px`）

`m56-05-inline-edit-compact.spec.ts:198`（幅 1280 ・セットプレイを持つ行）が 2026-11-26 の devContainer で毎回 40px はみ出して赤。11-19 に緑だった先端（`3b8f230a`）でも再現する（環境か日付の疑い）。配布物の目視では一覧の横のはみ出しは無かった（開発者）。

1. 原因を調べる（Nightly の E2E の結果 ・どの列が広がったか ・フォント ・ブラウザの版 ・日付で変わる表示〔相対の日時 等〕・データ）。
2. **原因が spec の作り（日付に依存するデータ等）なら spec を直す。画面の作りなら直さずに報告する**（画面を直すのは別のサブ）。期待値（≤ 0）は緩めない。

### #7 knip の summary（`bundle-9-ci-run-unverified` の残り）

本束の PR の checks で、`web test (Vitest)` の job summary の「knip」の欄を見て、報告に書く（見られなければ理由）。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）・`check-e2e-watch.sh` ・#1 の 2 本の `--self-test`（持つなら）・`app-build-supplychain-check.sh --self-test` ・`mcp-allowlist-guard.sh --self-test`。
- **段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`cd web && pnpm test --run`（既定の並列で 3 回）・`make e2e`（全数。**他の検査と並べずに単独で、時間の上限を長くとる**）。型検査（`pnpm exec tsc --noEmit -p tsconfig.json` ・`pnpm typecheck:e2e` ・`pnpm lint`）。**基準値は編集を始める前に取り終える**（`E-934`）。
- **破壊確認**＝(1) #1 の開発リポで参照先を 1 件消すと赤 ／ (2) #2 ・#3 で外した行のどちらかを一時的に戻しても判定が悪くならない（行が出ていない ID を指すだけ）・逆に出ている ID の行を一時的に外すと WAIT になる（判定が効いていること）／ (3) #5 で直した原因を一時的に戻すと、既定の並列で時間切れが再び出る（再現できる場合）。**必ず戻し、`git status --short` を貼る。**

## 完了条件

- #1〜#7 が報告にあり、Plan の承認が引用されている。#3 ・#6 で止めたならその理由。
- `check-*.sh` ・段 (ii) ・型検査が緑。公開スナップショットの中で #1 の 2 本が緑。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook ・`web/package.json` ・`internal/` ・`cmd/` ・`migrations/` ・`.claude/settings.json` ・`.codex/` は 0 行のはず）。
- `.claude/hooks/` を変えたので `/sync_codex_config to-codex` の要否を報告に書く。
- 申し送りは followup の原稿の形で（設計卓が畳む）。
- 完了報告＝`docs/progress/20261128-improvement-lane-bundle-12-completion-report.md`。`progress-log.md` に索引の 1 行。レビューは独立したレビューを 1 回通し `docs/progress/20261128-improvement-lane-bundle-12-review.md` に置く。
- コミットして push する（commit と push は別のコマンド）。

## やらないこと

- 検査 ・テストの期待値を緩めること。`web/package.json` ・`pnpm.overrides` を変えること。i18next を上げること（`i18next-6jcc-accepted`＝大きく上がる）。画面の作りを直すこと（#6 で画面が原因なら報告だけ）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
