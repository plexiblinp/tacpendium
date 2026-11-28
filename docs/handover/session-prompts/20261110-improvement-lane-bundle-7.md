# 投入プロンプト: 改善レーン 束 7——`scripts/` ・runbook の小物（観測 ・vuln の除外 ・ガード ・検査の穴 ・code-facts の生成器）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-10・`D-1312`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | 改善レーンの次の束に割り付けた followup 11 行を、`scripts/` ・`docs/audits/` の runbook ・`.claude/hooks/` の範囲で直す |
| 目的 | 検査 ・観測 ・生成器が「黙って見落とす」穴を塞ぎ、期限の切れた除外 ・不要になった行を外す |
| 前提 | (1) 開発者が並列の 1 本として選んだ（2026-11-09・`D-1308`）。(2) **`.claude/hooks/` の変更は開発者の承認を Plan で得る**（権限の変更）。(3) 新しい依存 ・道具は入れない |
| 追跡 | 裁定 `D-1312` ・followup `observe-scale-scan-improvements` ・`vuln-exclusions-vfj7-withdrawn` ・`pre-push-guard-no-self-test` ・`git-integrate-guard-env-override-in-hook-path` ・`code-doc-refs-allow-stale-val-c17-c18-c19` ・`public-snapshot-comboauction-gitlink`（残り）・`actions-sha-pin-check-script` ・`ui-japanese-literals-txt-blindspot` ・`preset-surfaces-watch-variable-names` ・`code-facts-nav-labelkey-column-empty` ・`code-facts-route-count-denominator-and-static` |
| 実施時期 | すぐ（`M54-RESEARCH-01` ・確定反撃の技のフィルタと並列可。**本束は `internal/` ・`cmd/` ・`migrations/` ・`web/src` の prod のコードに触らない**。`web/src` のテスト 1 本＝#9 だけは触る） |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- **#5 の DENY の行**＝開発者が `git rm --cached` で追跡から外し済み（`D-1294` (6)）。
- **#11 の静的配信 `GET /*`**＝設計卓の決定で「§4 の対象外と書き添え、分母では名指しで除く」（`D-1312`）。§4 に入れると、ハンドラの登録の表の意味（API のルート）が変わるため。
- **束に入れなかったもの**＝`security-actions-sha-pin-and-sbom-scan` の残り（ワークフローの静的検査 ・SBOM の走査＝新しい道具。`AGENTS.md` §6 の提案）・`http-error-body-parse-dedupe`（`web/src` の prod）。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 7）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/improvement-lane-bundle-7` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。push は `git push origin claude/improvement-lane-bundle-7` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1312' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` を編集しない。** 番号を自分で振らない。
- **新しい道具 ・新しい依存を入れない。**
- **Plan Mode で始める。** 11 件それぞれの直し方と直すファイルの一覧、#3 ・#4 のフックの許す形 ・止める形の表を示し、開発者の承認を得てから実装に入る。**`.claude/hooks/` の変更は開発者の承認のうえで行う。**
- **系列 ・ベースラインを壊さない。** #1 は観測の系列のキーを変えない（足すだけ）。各検査の床 ・ベースラインは、直す前と後の出力を並べて、変わらないこと（または変わった理由）を示す。
- 出力は**完了報告 1 本**＝`docs/progress/20261110-improvement-lane-bundle-7-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。**レビュー**は独立したレビューを 1 回通し、`docs/progress/20261110-improvement-lane-bundle-7-review.md` に残す（「高」の不採用は開発者に確かめる）。

## やること

### #1 観測のスクリプトとランブック（`observe-scale-scan-improvements`）

対象＝`scripts/observe-scale-scan.sh` ・`docs/audits/scale-health-runbook.md`。

1. 前回の基準が「在るが今の HEAD の祖先ではない」とき、`code_net` ・`docs_net` ・完了報告 ・レビュー報告の数を tree の差（`git diff --numstat <前回> HEAD`）で取る。
2. `code_net` から JSON を除いた値を**新しいキー**で足す（既存のキーは変えない）。
3. shallow な履歴の root のコミットを分類から除く。`check-release-version.sh` を引数なしで呼ばない。
4. ランブックの直し＝A-3 の「分類列はもう無い」（`M-221` 以降は在る）・冒頭の「`docs/audits/` を走査しない」・§2-5 のバケットに `legal` ・`release-notes` を入れる。

**確かめ**＝直す前と後で同じ基準の組に対して回し、既存のキーの値が一致すること ・新しいキーが出ることを出力で示す。

### #2 `vuln-exclusions.tsv` の `GHSA-vfj7-8cjw-p6xm`（`vuln-exclusions-vfj7-withdrawn`）

- 事実＝braces の勧告は 2026-10-23 に取り下げられ（Withdrawn）、公開リポの警告も閉じた。
- 直し方＝行を外す。**外した後に vuln の検査（`scripts/check-*` のうち `vuln-exclusions.tsv` を読むもの全部）と `pnpm audit` が緑のまま**であることを出力で示す。赤になるなら外さずに止め、出力を報告に書く。

### #3 `pre-push-guard.sh` に `--self-test` を足す（`pre-push-guard-no-self-test`）

- 事実＝`pre-push-guard.sh` は `--self-test` を持たない。大域オプションの穴（`remote-ops.md` §6 の表）も残る。
- 直し方＝`git-switch-guard.sh` の対象の取り方（引用符 ・バックスラッシュを剥がしてから、語の `git` と `push` の両方を見る）を移し、`--self-test` を持たせる（通す形 ・止める形をケースで並べる。陽性対照を含む）。**push の許す形（`git push origin claude/<名前>` の単一形）は広げも狭めもしない**＝直す前に通った形がすべて通り、止まった形がすべて止まることを `--self-test` のケースで示す。

### #4 `git-integrate-guard.sh` の自己検査の環境変数（`git-integrate-guard-env-override-in-hook-path`）

- 事実＝自己検査用の `GIG_BRANCH` ・`GIG_MERGE_HEAD` が本体の経路でも効く（`git-switch-guard.sh` は本体で `unset` する）。
- 直し方＝本体の経路の入口で `unset` する（`git-switch-guard.sh` と同じ形）。`--self-test` が緑のままであること。

### #5 公開の manifest の DENY の行（`public-snapshot-comboauction-gitlink` の残り）

- 事実＝開発者が `tacpendium-comboauction` を追跡から外した（2026-11-08）。`scripts/public-snapshot-manifest.txt` に DENY の行が残る。
- 直し方＝行を消す。`bash scripts/check-public-snapshot.sh` が緑のままであること。`.gitignore` の行は残す（同じ devContainer での作業で再び混入しうるため）。

### #6 ALLOW 表の `VAL-C17` ・`VAL-C18` ・`VAL-C19`（`code-doc-refs-allow-stale-val-c17-c18-c19`）

- 事実＝`scripts/check-code-doc-refs.sh` の ALLOW 表に、`DES-006` に行が在るのに残っている 3 行がある。
- 直し方＝`DES-006` に 3 つの行が在ることを `grep` の出力で示してから、3 行を外す。検査が緑のままであること。

### #7 SHA 固定の形の常設の検査（`actions-sha-pin-check-script`）

- 事実＝束 5 で外部の `uses:` をすべて 40 桁の SHA ＋ `# vX.Y.Z` へ固定した。形の検査は使い捨てで、タグの参照へ戻す変更を止める手段が無い。
- 直し方＝`scripts/check-actions-sha-pin.sh`（名前は Plan で確定）を足す＝`.github/workflows/*.yml` の外部の `uses:` が `@<40 桁の 16 進>` ＋ 行末の `# v…` の形であることを見る（`./` で始まるローカルの参照は対象外）。陽性対照（タグの参照の一時ファイルで赤）。`docs/process/rules-machine-checks.md` の表に行を足す。CI に入れるかは Plan で示し、開発者が決める。

### #8 `check-ui-japanese-literals.sh` の `.txt` の盲点（`ui-japanese-literals-txt-blindspot`）

- 事実＝検査は `.ts` ／ `.tsx` だけを見る。`?raw` の `.txt` へ画面の文言を移すと床をすり抜ける（今の `.txt` は `features/intake/*.ja.txt` の 3 本＝開発者の決定）。
- 直し方＝`web/src` の `.txt` を数え、許可の一覧（今の 3 本を理由つきで）と照らす。一覧に無い `.txt` に日本語があれば赤。陽性対照を足す。**床は変わらないこと。**

### #9 組み込みプリセットの名前の見張り（`preset-surfaces-watch-variable-names`）

- 事実＝`displayName.surfaces.test.ts` の直描きの検出が変数名（`p` ・`preset` ・`base` ・`created` ・`deleting`）に依る。別名（`item.name` 等）で直に描くと見落とす。
- 直し方＝変数名に依らない検出へ（例＝プリセットの型の値の `.name` を JSX へ直に出す箇所を、型の情報か描く部品の側から拾う）。形は Plan で示す。**破壊確認**＝別名で直描きした一時の変更で赤になること。**テストのファイル 1 本だけを変える（prod は変えない）。**

### #10 code-facts のナビリンクの列（`code-facts-nav-labelkey-column-empty`）

- 事実＝`scripts/generate-code-facts.sh`（ナビリンクの節）の awk は `label:` しか拾わない。`Header.tsx` は i18n で `labelKey: "header.nav.*"` に変わった＝11 行とも列が空。
- 直し方＝`labelKey` も拾い、列の名前を「label / labelKey」にする。再生成して 11 行に値が入ることを示す（`/rcf` の手順）。

### #11 code-facts §4 の件数の検査の分母（`code-facts-route-count-denominator-and-static`）

- 事実＝`need_count` は分母を抽出と同じファイルから数える＝「読む先が古い」取りこぼしが見えない（`/api/health` の件）。静的配信の `GET /*`（`internal/api/static/handler.go`）は §4 の対象外で、今は 93 対 94。
- 直し方（**設計卓の決定**＝`D-1312`）＝(1) 分母を、ファイルを決めずに `cmd/tacpendium` ・`internal/api` の `*.go`（テストを除く）の `e.METHOD(` ・`g.METHOD(` から数える ／ (2) 静的配信の登録は**名指しで除き**、§4 の見出しの下に「静的配信 `GET /*` は対象外」と 1 行書き添える。**破壊確認**＝抽出が読むファイルを 1 つ外すと件数の検査が赤になること（今回の型の取りこぼしが見えるようになったことの証拠）。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）・各フックの `--self-test`（`pre-push-guard.sh` ・`git-integrate-guard.sh` ・`git-switch-guard.sh` ・`design-desk-guard.sh`）。
- #9 は `cd web && pnpm test --run` の該当ファイル。**段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`cd web && pnpm test --run`（E2E は本束が画面に触らないので要らない。理由を報告に書く）。**段 (ii) の前に `cd web && pnpm install --frozen-lockfile`**。成否はコマンド自身の出力で判定し、出力を逐語で貼る。
- **破壊確認**＝#3 ・#7 ・#8 ・#9 ・#11 の陽性対照 ／ 判定を 1 か所緩めると赤になること。**必ず戻し、`git status --short` を貼る。** 赤が `build failed` ・構文の誤りでないことを確かめる。

## 完了条件

- #1〜#11 が報告にあり、Plan の承認（とくに #3 ・#4 のフック ・#7 を CI に入れるか）が引用されている。
- 段 (ii) ・`--self-test` ・`check-*.sh` が緑。検査の床 ・ベースラインの前後を並べてある。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`web/src` の prod ・`go.mod` ・`web/package.json` は 0 行のはず）。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- フックの許す形を広げること。新しい道具 ・依存の導入（ワークフローの静的検査 ・SBOM の走査は本束に入れない）。
- 報告に書く「申し送り」は followup の原稿の形で（設計卓が畳む）。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
