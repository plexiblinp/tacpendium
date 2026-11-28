# 投入プロンプト: 改善レーン 束 9——knip の決着 ・CI の 1 段 ・フックと小物

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-17・`D-1370`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | (1) knip を続けるかを決着させる（設定 ・当たり 12 件の直し ・回し直し）／ (2) 手元でしか回っていない検査 8 本を CI の 1 段に ／ (3) Stop フックの SIGPIPE の型と、検査 ・プロンプトの小物 4 件 |
| 目的 | 束 8a ・8b の申し送りを閉じ、手元で回し忘れた検査を PR で止める |
| 前提 | **開発者の決定**＝(1) knip の決着の条件（`D-1359`）／ (2) **依存 `@radix-ui/react-accordion` を外してよい**（`AGENTS.md` §6 の提案として承認済み＝2026-11-17・`D-1370`）／ (3) **CI の 1 段は赤で止める**（2026-11-17・`D-1370`）／ (4) テストの安定化（`combolistpage-tests-timeout-under-load` ・`setplay-e2e-helpers-duplicated`）は本束に入れない |
| 追跡 | 裁定 `D-1370` ・followup `knip-continue-decision` ・`knip-true-positives` ・`checks-ci-one-stage` ・`stop-test-grep-q-sigpipe` ・`supplychain-prompt-latest-label-misplaced` ・`md-emphasis-decrease-message-contradicts-comment` ・`vuln-exclusions-no-expiry-column` ・`frontend-small-libs-stale` |
| 並列 | 【2026-11-17】AGENTS.md を軽くするセッションは main に入った（`D-1377`）。**main から起こせば、その変更の上で作業するので重なりは無い**（`AGENTS.md` §7 が Git の正本 ・§10 は禁止の一覧。分冊 ・コマンドの★は外れた）。 **本束は CI に検査の段を足す。** 並列で走る `M58-02` ・`M56-03` ・PR を見張る権限のセッションは、マージの前に新しい段の 8 本を手元で回す（`E-965`。各指示書 ・プロンプトに書いてある）。**PR を見張る権限のセッションとは `.claude/` で重なる**（本束は `stop-test.sh`、向こうは新しいフック）＝後にマージする側が取り込みの後に数え直す。**AGENTS.md を軽くするセッションとは `rules-machine-checks.md` ・`rules-dependency-policy.md` ・`.claude/commands/` で重なる**（向こうは強調を減らす）＝同じく後にマージする側が数え直す |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- knip の初回＝束 8a の完了報告 `docs/progress/20261115-improvement-lane-bundle-8a-completion-report.md`（全 227 件 ・誤検出 約 52% ・当たり 12 件）。
- CI の 1 段の推し＝監査 C8（`docs/audits/20261110-independent-process-audit.md`）・束 8b の完了報告。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 9＝knip の決着 ・CI の 1 段 ・フックと小物）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/improvement-lane-bundle-9` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。push は `git push origin <作業ブランチ名>` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1370' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。
4. 読む＝束 8a の完了報告（knip の節）・`docs/process/rules-machine-checks.md` ・`docs/process/rules-dependency-policy.md` ・`docs/process/rules-commands-and-env.md`（`pnpm dlx`）・`.github/workflows/pr-checks.yml`（job の並び ・`docs_only` の分類 ・job `lint`）・followup の追跡の 8 行（`grep -n` で引く）。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` を編集しない。** 番号を自分で振らない。
- **触ってよいコード**＝knip の当たりの直し（`web/src` の使われないファイル 1 ・export 6 ・型 4 の削除と、依存 `@radix-ui/react-accordion` の除去＝開発者の承認済み）だけ。**それ以外の `internal/` ・`cmd/` ・`migrations/` ・`web/src` の prod には触らない。** 新しい依存は足さない（knip は `pnpm dlx` で回すだけ）。
- **Plan Mode で始める。** Plan に次を並べ、開発者の承認を得てから実装に入る：(a) `knip.json` の中身と、各設定で消える誤検出の型 ・件数の見込み ／ (b) 当たり 12 件の直し方（消す前に、本当に使われていないかを `grep` で確かめた結果）／ (c) CI の 1 段の形（job ・step ・対象の 8 本 ・前提の道具 ・時間の見込み ・`docs_only` でも走るか）／ (d) `stop-test.sh` の直し方 ／ (e) 小物 4 件の直し方。
- 出力は**完了報告 1 本**＝`docs/progress/20261117-improvement-lane-bundle-9-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行。**レビュー**は独立したレビューを 1 回通し、`docs/progress/20261117-improvement-lane-bundle-9-review.md` に置く。

## やること

### #1 knip の決着（`knip-continue-decision` ・`knip-true-positives`）

1. **`web/knip.json` を書く**（`ignore` に `src/components/ui/**` ・`e2e/support/**` ／ `ignoreBinaries` に `setpriv` ／ `entry` に `public/theme-init.js` ・`e2e/support/fake-github.mjs` ／ `src/constants/**` の扱い。束 8a の報告の型をもとに Plan で確定する）。
2. **当たり 12 件を直す**＝`src/components/ui/accordion.tsx`（どこからも import されない）・依存 `@radix-ui/react-accordion`（それだけが使う）・export 6（`APP_NAME` ・`MAX_DISPLAY_NAME_LENGTH` ・`SPECIAL_STRENGTH_ORDER` ・`isItemSelected` ・`isRegistrableKey` ・`isRegistrationComplete`）・型 4（`ComboFormValuesPublished` ・`ComboFormValuesDraft` ・`Severity` ・`ControllerInputEvent`）。**消す前に、それぞれ本当に使われていないかを `grep`（テスト ・E2E ・`scripts/` を含む）で確かめ、結果を表にする。** 使われていたら消さずに報告する。依存を外したら `pnpm install` で lockfile を更新し、`rules-dependency-policy.md` に外した記録を 1 行。
3. **回し直して判定する**（開発者の決着の条件＝`D-1359`）:
   - **残りの誤検出が 1 割以下 ・10 秒以内** ⇒ **CI に情報提供で入れる**（赤にしない）。`rules-machine-checks.md` に行。
   - **2 割を超える** ⇒ **knip をやめる**（`knip.json` は残さず、試した記録だけを完了報告に残す）。
   - **1 割を超え 2 割以下** ⇒ 入れも捨てもせず、件数 ・型 ・残りを消す設定の案を完了報告に並べ、開発者の判断を求める。
   - 誤検出は 1 件ずつ型（動的 import ・テストだけの export ・設定ファイルの参照 等）で分けて表にする。

### #2 CI の 1 段（`checks-ci-one-stage`）

1. **対象の 8 本**＝`check-code-doc-refs.sh` ・`check-doc-refs.sh` ・`check-public-snapshot.sh` ・`check-import-order.sh` ・`check-browser-storage-keys.sh` ・`check-ui-japanese-literals.sh` ・`check-migration-license.sh` ・`check-third-party-attribution.sh`。
2. `pr-checks.yml` に **1 つの job か 1 つの step 群**として足す。**赤で止める**（開発者の決定）。**docs だけの PR でも走る**（文書の参照を見る検査を含むため）。外部の `uses:` を足すなら 40 桁の SHA ＋ `# v<版>`（`check-actions-sha-pin.sh`）。
3. **前提の道具**（例＝`markdown-it-py` ・`reuse` ほか）が CI に無いと EXIT=2 になる検査は、Plan で前提の取り方を示す（**EXIT=2 を緑として通さない**＝道具が無いことで検査が空回りしないようにする）。
4. **足す前に今の main で 8 本が緑**であることを示す（赤なら原因を報告し、直すか段に入れないかを Plan で問う）。1 回の時間を書く。
5. `rules-machine-checks.md` の「CI の検査」の注記に 1 段を足す。**Stop フック（`stop-checks.sh`）の常に回す 9 本と重なる**ことを書く（手元と CI の両方で回る）。

### #3 フックと小物

1. **`stop-test-grep-q-sigpipe`**＝`.claude/hooks/stop-test.sh` の `pipefail` の下の `printf … | grep -q` をヒアストリングへ（束 7 ・8a と同じ置き換え）。**`--self-test` に長い入力のケースを 1 つ**（直す前の形で赤になることを示す）。振る舞いは 1 つも変えない。
2. **`supplychain-prompt-latest-label-misplaced`**＝依存の調査プロンプトを生成するコマンドで「latest」の注記が Codex の行に付いている。どのコマンドの出力かを確かめて正しい行へ移す。
3. **`md-emphasis-decrease-message-contradicts-comment`**＝`scripts/check-md-emphasis.sh` の「減少したら BASELINE を下げてよい」の出力を、冒頭の「レーンごとに測って下げてはならない」に合わせる（束 4 の `check-import-order.sh` の直しと同じ 3 行）。
4. **`vuln-exclusions-no-expiry-column`**＝`scripts/vuln-exclusions.tsv` に期限の列を足し、期限を過ぎた行は判定を WAIT へ戻す（判定のスクリプトと `--self-test` に、期限の前 ・当日 ・後のケース）。既存の行の期限は、行の理由の欄に書いてある期限から写す（無い行は空＝期限なし）。
5. **`frontend-small-libs-stale`**＝`@dnd-kit/core` ・`@dnd-kit/sortable` ・`html-to-image` ・`qrcode.react` ・`class-variance-authority` を `rules-dependency-policy.md` の更新停止の監視の表へ載せるかを判定し、載せる（**版は上げない**）。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）・各フックの `--self-test`（`stop-test.sh` ・`stop-checks.sh` ・`pre-push-guard.sh` ・`git-integrate-guard.sh` ・`git-switch-guard.sh` ・`design-desk-guard.sh`）・判定のスクリプトの `--self-test`（`app-build-supplychain-check.sh --self-test`）。
- **段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`cd web && pnpm test --run` ・`make e2e`（全数。knip の直しで `web/src` と依存に触るため）。**基準値は編集を始める前に取り終える**（`E-934`）。
- shellcheck を CI と同じ版で回す（job `lint` の `run:` をそのまま。`-S warning` で 0 件）。
- **破壊確認**＝(1) 新しい CI の段の 8 本のうち 1 本を一時的に赤にすると、段が赤になる（手元で同じコマンド）／ (2) 前提の道具を一時的に外すと、段が緑で通らない（EXIT=2 を通さない）／ (3) `stop-test.sh` の直しを戻すと長い入力のケースが赤 ／ (4) 除外の行の期限を過去にすると判定が WAIT。**必ず戻し、`git status --short` を貼る。**
- **CI の実物**＝push の後、PR の検査で新しい段が走って緑になったことを、実行の URL か出力で示す（見られないなら手元の同じコマンドの出力と、見られなかったこと）。

## 完了条件

- #1〜#3 が報告にあり、Plan の承認が引用されている。knip の判定（入れる ／ やめる ／ 開発者の判断を求める）がはっきり書いてある。
- 段 (ii) ・`--self-test` ・`check-*.sh` が緑。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`go.mod` は 0 行のはず。`web/src` ・`web/package.json` ・lockfile は #1 の直しだけ）。
- `.claude/hooks/` を変えたので `/sync_codex_config to-codex` の要否を報告に書く（`AGENTS.md` §13）。
- 申し送りは followup の原稿の形で（設計卓が畳む）。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- テストの安定化（`ComboListPage` のタイムアウト ・セットプレイの E2E のヘルパ）。knip の当たり 12 件の外のコードの整理。版の更新。フックの許す形を広げること。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
