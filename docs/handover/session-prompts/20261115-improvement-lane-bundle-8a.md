# 投入プロンプト: 改善レーン 束 8a——検査と CI（shellcheck ・zizmor ・actionlint ・knip ／ 設計卓のガードの SIGPIPE）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-15・`D-1351`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | 開発プロセスの監査（2026-11-10）で採った「検査の道具」4 つを入れる。shellcheck の警告 42 件を直して CI に入れ、zizmor ・actionlint を CI に足し、knip を情報提供で試す。あわせて設計卓のガードの SIGPIPE の型を直す |
| 目的 | 守りの側のシェル ・ワークフローの誤りを、人の目ではなく機械で止める |
| 前提 | (1) 開発者の決定＝`D-1327`（Q1 zizmor ・Q2 actionlint を採る）・`D-1328`（Q4 knip を情報提供で試す）・`D-1330`（shellcheck を CI に「警告」以上で ・GPL-3.0 は製品に入らない開発の道具として許す）。(2) **新しい道具は `AGENTS.md` §6 の提案を Plan で出し、開発者の承認を得てから入れる**（版 ・ライセンス ・入れ方 ・チェックサム）。(3) **`.claude/hooks/` の変更は Plan で開発者の承認を得る** |
| 追跡 | 裁定 `D-1351` ・followup `shellcheck-ci-warning-level` ・`design-desk-guard-grep-q-sigpipe` ・`security-actions-sha-pin-and-sbom-scan`（ワークフローの静的検査の部分）・`process-audit-defer-list`（Q4） |
| 実施時期 | **整理のセッション（`phase5/` への移動）のマージの後**（検査が文書のパスを見るため）。コンボ詳細の調査 ・束 8b とは並列でよい（触る面が違う。`scripts/` で重なったら後にマージする側が数え直す） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- shellcheck の試用の結果＝`docs/audits/20261111-trial-shellcheck-stryker.md`（60 本 ・約 1.6 万行 ・誤り 0 ・警告 42 ・1 回 約 8 秒 ・版 0.11.0）。
- 監査の表＝`docs/audits/20261110-independent-process-audit.md` §4 の Q1 ・Q2 ・Q4 ・Q5（版 ・ライセンスは監査の時点で「未再確認」）。
- **入れないもの**＝Biome（Q3。初回の整形が大きいので並列が落ち着いてから）・SBOM の走査（別の手番）。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 8a＝検査と CI）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/improvement-lane-bundle-8a` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。push は `git push origin claude/improvement-lane-bundle-8a` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1351' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。
4. 読む＝`docs/audits/20261111-trial-shellcheck-stryker.md` ／ `docs/audits/20261110-independent-process-audit.md` §4（Q1 ・Q2 ・Q4 ・Q5）／ `docs/process/rules-dependency-policy.md` ／ `docs/process/rules-machine-checks.md` ／ `docs/process/rules-commands-and-env.md`（`pnpm dlx`）。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` を編集しない。** 番号を自分で振らない。
- **`internal/` ・`cmd/` ・`migrations/` ・`web/src` の prod のコードに触らない。** `go.mod` ・`web/package.json` に依存を足さない（knip は `pnpm dlx` で回すだけ）。
- **Plan Mode で始める。** Plan に次を並べ、開発者の承認を得てから実装に入る：(a) 道具ごとの §6 の提案（版 ・リリース日 ・ライセンスの原文の確かめ ・入れ方 ・チェックサムの取り方 ・CI の 1 段の時間）／ (b) shellcheck の 42 件の直し方の型 ／ (c) zizmor ・actionlint の初回の指摘の数と、直すか除外するかの案 ／ (d) `.claude/hooks/design-desk-guard.sh` の直し方。
- **CI の検査は最初から赤で止める**（開発者の決定＝shellcheck は「警告」以上）。zizmor ・actionlint の重さの閾値は Plan で示す。
- 出力は**完了報告 1 本**＝`docs/progress/20261115-improvement-lane-bundle-8a-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行。**レビュー**は独立したレビューを 1 回通し、`docs/progress/20261115-improvement-lane-bundle-8a-review.md` に置く。

## やること

### #1 shellcheck（`shellcheck-ci-warning-level`）

1. **警告 42 件を直す。** 試用の型＝26 件は `cd "$ROOT"` の 1 行（`cd "$ROOT" || exit 2` 等）・9 件は source される定数ファイル（注記 1 行）。直すたびに、その検査の `--self-test`（在れば）と通常の実行の出力が直す前と変わらないことを示す。
2. **CI に 1 段**（`.github/workflows/` の PR の検査）。対象＝`scripts/**/*.sh` ・`.claude/hooks/*.sh` ・`.codex/` のシェル（在れば）。版を固定し、取得したバイナリのチェックサムを持つ（公式にチェックサムのファイルが無い＝取得した値を CI に書く）。外部の `uses:` は 40 桁の SHA ＋ `# vX.Y.Z`（束 5 の形 ・`scripts/check-actions-sha-pin.sh` が見る）。
3. `docs/process/rules-machine-checks.md` の検査表に 1 行 ・`docs/process/rules-dependency-policy.md` に道具の選定の記録（GPL-3.0 を開発の道具として許す理由）。

### #2 zizmor（Q1）と actionlint（Q2）（`security-actions-sha-pin-and-sbom-scan` のワークフローの静的検査）

1. **§6 の提案を Plan で出す**（版 ・ライセンスの原文 ・入れ方）。承認の後に入れる。
2. 今のワークフロー（5 本の見込み）に回し、初回の指摘を全部並べる。**直すもの ・理由つきで除外するもの**に分ける（除外は道具の設定ファイルに理由と一緒に書く）。`release.yml` の `contents: write` の周りは優先して見る。
3. CI に 1 段ずつ。`rules-machine-checks.md` ・`rules-dependency-policy.md` に行。

### #3 knip（Q4・情報提供）

- `cd web && pnpm dlx knip@<版>`（版は Plan で示す）で回し、**使われないファイル ・export ・依存**を報告に並べる。**直さない ・CI に入れない**（情報提供の試し）。誤検出の型（動的 import ・テストだけの export など）を分けて書く。
- 続けるかの判断の材料（件数 ・時間 ・誤検出の割合）を報告の最後に。

### #4 設計卓のガードの SIGPIPE（`design-desk-guard-grep-q-sigpipe`）

- 事実＝`.claude/hooks/design-desk-guard.sh` が `printf '%s' "$cmd" | grep -q…` を `pipefail` の下で使う。長い入力で `grep -q` が早く終わると判定が逆に倒れうる（束 7 で push ・switch ・取り込みのフックはヒアストリングへ直した）。
- 直し方＝同じ置き換え（ヒアストリング）＋ **長い入力の自己検査**（`--self-test` に 1 ケース。直す前の形で赤になることを示す）。**許す形 ・止める形は 1 つも変えない**（`--self-test` の前後の一覧を並べる）。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）・各フックの `--self-test`（`pre-push-guard.sh` ・`git-integrate-guard.sh` ・`git-switch-guard.sh` ・`design-desk-guard.sh`）。
- **段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`cd web && pnpm test --run`（E2E は本束が画面に触らないので要らない。理由を報告に書く）。
- **破壊確認**＝(1) 直した 1 件を一時的に戻すと shellcheck の段が赤 ／ (2) ワークフローに一時的に未固定の `uses:` かテンプレート注入の型を入れると zizmor が赤 ／ (3) ワークフローの構文を一時的に壊すと actionlint が赤 ／ (4) `design-desk-guard.sh` の直しを戻すと長い入力のケースが赤。**必ず戻し、`git status --short` を貼る。**
- **CI の実物**＝push の後、PR の検査で新しい段が走って緑になったことを、実行の URL か出力で示す（push できない段なら、手元の同じコマンドの出力）。

## 完了条件

- #1〜#4 が報告にあり、Plan の承認（§6 の提案 ・フックの直し）が引用されている。
- 段 (ii) ・`--self-test` ・`check-*.sh` が緑。shellcheck の 42 件が 0 件。zizmor ・actionlint の指摘が「直した ／ 理由つきで除外」のどちらか。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`web/src` の prod ・`go.mod` ・`web/package.json` は 0 行のはず）。
- `.claude/hooks/` を変えたら `/sync_codex_config to-codex` の要否を報告に書く（`AGENTS.md` §13）。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- フックの許す形を広げること。Biome ・SBOM の走査を入れること。knip の指摘を直すこと。
- 報告に書く「申し送り」は followup の原稿の形で（設計卓が畳む）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
