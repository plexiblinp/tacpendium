# 投入プロンプト: 改善レーン 束 10——表の幅の検査を段 (i) へ ・セットプレイの E2E のヘルパの共通化

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | **1.1.0**（2026-11-18・追補 A＝`D-1388`）／ 1.0.0（2026-11-18・`D-1383`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | (1) 共有の表の部品が変わったら、幅の検査の E2E を段 (i) の spec の選び方に入れる（機械で）／ (2) セットプレイの E2E の各 spec が複製して持つヘルパを 1 か所へ |
| 目的 | 表の部品の変更で、幅のはみ出しが段 (ii) の全数で初めて見つかる型（`M56-02`＝63px ・`M56-05`＝39〜117px）を段 (i) で止める |
| 前提 | **開発者の決定**＝(1) 表の幅の件は playbook の規則にせず機械にする（2026-11-17・`D-1372`）／ (2) 束 10 は束 9 の後（同じ `scripts/` を触るため。2026-11-18・`D-1383`） |
| 追跡 | 裁定 `D-1383` ・followup `table-width-specs-in-stage-i` ・`setplay-e2e-helpers-duplicated` |
| 並列 | **束 9 が main に入ってから起こす**（本プロンプトの「最初にすること」の 2）。**`M59-01` ・`M59-02`（フロントのサブ）と並列可**＝本束は `scripts/` ・`Makefile` ・`docs/process/` ・セットプレイの E2E だけ。向こうが先に main に入っていたら、その E2E の spec を段 (i) の対応表に足すかを確かめる。束 9 の CI の段の検査は main から起こせば手元で回る |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- 段 (i) の spec の選び方の今の作り＝`scripts/e2e-specs-for-route.sh` ・`Makefile` の `test-web-related`（`M46-02`）・`docs/process/rules-work-map.md` §2。
- 教訓＝`E-957` ・`E-962`（見張り ・見回りの E2E は除く集合と網の届く範囲を数えて出す）。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 10＝表の幅の検査を段 (i) へ ・セットプレイの E2E のヘルパの共通化）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/improvement-lane-bundle-10` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。push は `git push origin <作業ブランチ名>` の単一形だけ。
2. **設計卓のブランチと束 9 が main に入っていることを確かめる**＝`grep -n 'D-1383' docs/process/parallel-board.md` が 1 行以上 ／ `ls docs/progress/20261117-improvement-lane-bundle-9-completion-report.md` が在る。どちらかが無ければ開発者へ「設計卓のブランチ（または束 9）のマージが届いていません」と伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。
4. 読む＝`docs/process/rules-work-map.md`（§1.1 ・§2 の段 (i) の選び方）・`scripts/e2e-specs-for-route.sh` ・`Makefile` の `test-web-related` ・`e2e-only` の近く ・`docs/process/rules-machine-checks.md` ・`web/e2e/` の幅の検査の spec（`m44-02-list-display` ・`m48-07-small-screen-fixes`）・セットプレイの E2E の spec（`m47-04-filler-only-and-safe-jump.spec.ts` ・`m54-01-safe-jump-mode.spec.ts` ほか）・followup の追跡の 2 行（`grep -n` で引く）。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` を編集しない。** 番号を自分で振らない。
- **触ってよいもの**＝`scripts/` ・`Makefile` ・`docs/process/`（`rules-work-map.md` ・`rules-machine-checks.md`）・`web/e2e/`（セットプレイの spec と共通のヘルパ、幅の検査の spec に目印を足すなら）。**`internal/` ・`cmd/` ・`migrations/` ・`web/src` には触らない。** 新しい依存は足さない。
- **Plan Mode で始める。** Plan に次を並べ、開発者の承認を得てから実装に入る：(a) 対応表の正本をどこに置くか（spec の側の目印 ・表のファイル）と、spec の改名で黙って外れない作り ／ (b) 「共有の表の部品」の全数（`ComboTable` ・`ComboTableRow` ・`ComboCard` ほか。`grep` で数えた一覧）と、その一覧自体がずれたときに気づく作り ／ (c) 段 (i) の選び方への入れ方（`e2e-specs-for-route.sh` ・`make test-web-related` のどちらに、どう出すか）／ (d) 共通のヘルパの置き場と、各 spec の置き換えの一覧。
- 出力は**完了報告 1 本**＝`docs/progress/20261118-improvement-lane-bundle-10-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行。**レビュー**は独立したレビューを 1 回通し、`docs/progress/20261118-improvement-lane-bundle-10-review.md` に置く。

## やること

### #1 表の幅の検査を段 (i) へ（`table-width-specs-in-stage-i`）

1. **共有の表の部品のファイルが変わったら、幅の検査の spec（`m44-02-list-display` ・`m48-07-small-screen-fixes` ほか、表の幅を測る spec の全数）を段 (i) の選び方に足す。** 段 (i) で回す spec の一覧に出ること。
2. **対応表は名前でなく正本から引く**＝spec の側の目印（例＝ファイルの冒頭のコメントのタグ）か 1 つの表。spec の改名 ・部品の改名で黙って外れたら、検査が落ちる（`--self-test` に、目印の消えた ・部品の消えたケース）。
3. **`rules-work-map.md` の段 (i) の説明に 1 行**、`rules-machine-checks.md` に行（新しい検査を足すなら）。

### #2 セットプレイの E2E のヘルパ（`setplay-e2e-helpers-duplicated`）

1. 各 spec が複製して持つヘルパ（`ryuCharacterId` ・`moveIdByCode` ・`createCombo` ・`savedStepMoveIds` ほか）を `web/e2e/support/` などの 1 か所へ移し、各 spec から引く。**振る舞いは 1 つも変えない**（同じ値 ・同じ待ち）。
2. 複製の全数を `grep` で数え、置き換えた spec の一覧を表にする（数えた数と置き換えた数が一致すること）。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）・足した検査 ・`e2e-specs-for-route.sh` の `--self-test`（あれば）。
- **セットプレイの E2E**＝置き換えた spec を `make e2e-only P=<パターン>` で回して緑（複数は空白で区切る＝`E-937`）。**基準値は編集を始める前に取り終える**（`E-934`）。
- **段 (ii)**＝`make e2e`（全数。`web/e2e/` を触るため）。**他の検査と並べずに単独で回す**（`E-976`）。
- **破壊確認**＝(1) 共有の表の部品のファイルを変えた想定で、幅の検査の spec が段 (i) の一覧に出る ／ 目印を一時的に外すと検査が落ちる ／ (2) 共通のヘルパの値を一時的に変えると、置き換えた spec が赤になる（全部が同じヘルパを通っていることの確かめ）。**必ず戻し、`git status --short` を貼る。**

## 完了条件

- #1 ・#2 が報告にあり、Plan の承認が引用されている。
- `check-*.sh` ・置き換えた spec ・段 (ii) が緑。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`web/src` ・`go.mod` ・`web/package.json` は 0 行のはず）。
- `.claude/` を変えたなら `/sync_codex_config to-codex` の要否を報告に書く（`AGENTS.md` §13）。
- 申し送りは followup の原稿の形で（設計卓が畳む）。
- コミットして push する（最初にすることの 1 のとおり）。

## やらないこと

- 幅の検査の spec の中身（測る値 ・幅）を変えること。ほかの E2E のヘルパの共通化。`ComboListPage` のテストのタイムアウト（`combolistpage-tests-timeout-under-load`＝`M59-01` が同じ画面を触るため本束に入れない）。

---- ここまで ----

---

## 追補 A（1.1.0・2026-11-18・`D-1388`）——束 10 の同じセッションへ渡す

束 10 の受理（`D-1388`）の後に、同じセッション ・同じブランチ（`claude/modest-goodall-yugt1f`）で続けて行う小さな 3 つ。下の `---- 追補 ここから ----` から `---- 追補 ここまで ----` までを、そのセッションへ貼る。

---- 追補 ここから ----

束 10 は受理しました（設計卓 `D-1388`）。同じブランチで、続けて次の 3 つを行ってください。立ち位置（触らないもの ・番号を振らない ・Plan Mode で始める）は束 10 と同じです。**ただし今回は `.github/workflows/pr-checks.yml` と `.claude/hooks/stop-checks.sh` を触ってよい**（#A1 のため）。

### #A1 `check-e2e-watch.sh` をつなぐ（束 10 の申し送り 1 `check-e2e-watch-not-wired`）

1. `pr-checks.yml` の「呼ばれない検査 8 本」の段（束 9）に `check-e2e-watch.sh` を足して 9 本にする（赤で止める ・EXIT=2 も赤 ・前提の道具が要るなら前提の step に足す）。
2. `stop-checks.sh` の「`web/` が変わったとき」の組に足す。`--self-test` があれば、足したことが分かるケースを 1 つ。
3. `rules-machine-checks.md` の段の注記の本数を直す。

### #A2 picomatch の high の確かめ（followup `picomatch-redos-ghsa-fc5q`・`D-1387`）

`GHSA-fc5q-39xc-vjpf`（picomatch 4.0.7 までの ReDoS・high）。設計卓の見立て（推測）は「開発の道具の推移依存で、配布物に入らず、パターンを渡すのは開発者の設定ファイルだけ ⇒ 影響は小さい」。

1. `cd web && pnpm why picomatch` の出力を逐語で貼り、親が開発の道具だけかを書く。
2. `pnpm build` の後の `web/dist` に picomatch の文字列が入っていないかを `grep` で確かめる。
3. **直った版が親の版の範囲で入るなら、lockfile の更新だけで上げる**（`pnpm update picomatch` 等。`package.json` は変えない）。**範囲の外で `pnpm.overrides` が要るなら、当てずに止めて開発者に提案する**（`AGENTS.md` §6）。
4. `/app_build_check`（`scripts/app-build-supplychain-check.sh`）の判定を貼る。
5. lockfile を変えたら段 (ii) の全数（Go ・Vitest ・`make e2e`）。

### #A3 「ベースラインから減少。…へ更新してよい」の同じ型（followup `baseline-update-message-same-type`・束 9 の申し送り）

`check-enum-sync.sh` ・`check-instruction-format.sh` の減少時の出力を、束 4 ・束 9 と同じ形の 4 行へ揃える。`--self-test` があれば合格を貼る。

### 出力

- 完了報告に「追補 A」の節を足す（Plan の承認の引用 ・#A1〜#A3 ・テスト ・破壊確認＝#A1 で段の 9 本のうち `check-e2e-watch.sh` を一時的に赤にすると段が赤 ・`git status --short`）。
- レビューは独立したレビューを 1 回（追補の差分だけ）。
- `.claude/hooks/` を変えたので `/sync_codex_config to-codex` の要否を書く。
- 申し送りは followup の原稿の形で。コミットして push する。

---- 追補 ここまで ----

---

*以上、投入プロンプト 1.1.0。*
