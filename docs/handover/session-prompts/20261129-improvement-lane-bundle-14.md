# 投入プロンプト: 改善レーン 束 14——E2E の一意化の穴 ・seed の ryu のヘルパ ・`/app_build_check` の失敗の書き分け ・設定の画面のテストの足場

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-29・`D-1410`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | (1) 重複の判定に入らない `memo` だけに時刻を入れている E2E の一意化を洗い出して直す ／ (2) seed の ryu を引く E2E のヘルパ 3 つを 1 つに ／ (3) `app-build-supplychain-check.sh` の govulncheck の失敗を「Go の版ずれ」と「届かない」で書き分ける ／ (4) 設定の画面のネットワークの節のテスト 2 つの足場の重複 |
| 目的 | followup に長く残っていたテスト ・検査の小物を閉じる（開発者の選択 2026-11-29） |
| 前提 | **prod のコードの振る舞いは変えない。** (1) ・(2) ・(4) はテストの中だけ、(3) は検査の出力の文だけ |
| 追跡 | 裁定 `D-1410` ・followup `e2e-m18-03b-uniqueness-key-mismatch` ・`e2e-seed-ryu-helpers-three` ・`app-build-check-conflates-load-failure-with-network` ・`e2e-fixture-duplication-settings-network` |
| 並列 | **`M63-01`（一覧の表の幅）・`M54-04`（seed ・提案）・`M54-RESEARCH-03`（読むだけ）・`M65-01`（小さな直し 2）と並列可**。(1) ・(2) は `web/e2e/` を広く触る ⇒ `M63-01` ・`M54-04` の spec と重なりうる。**後にマージする側が取り込みの後に数え直す。** **本束は CI に検査を足さない** |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- (2) の「エラー文を揃えてよいか」は設計卓が決めた＝**揃えてよい**（テストの中の文で、利用者に見えない。分けた理由はエラー文の違いを保つことだけだった）。
- `table-width-locale-changes-unwatched`（判断が要る）・`e2e-shared-global-resource-parallel`（恒久策の選択が要る）は本束に入れない。
- 設計卓は武装中で `web/e2e/` を読めないため、(1) ・(2) ・(4) の今の形は確かめていない ⇒ プロンプトで「まず今も在るかを確かめる」と頼んだ。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 14＝E2E の一意化の穴 ・seed の ryu のヘルパ ・`/app_build_check` の失敗の書き分け ・設定の画面のテストの足場）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/improvement-lane-bundle-14` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。先頭が `## claude/…` ならそのブランチを使う。**commit と push は別のコマンドで打つ。** push は `git push origin <作業ブランチ名>` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1410' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。
4. 読む＝followup の追跡の 4 行（`grep -n '<スラッグ>' docs/handover/followup-backlog.md` で引く）／ `.claude/commands/add_e2e_spec.md`（E2E の下ごしらえの規則 ・`D-362`）／ `docs/design/06-validation.md` の `VAL-C02`（コンボの重複の判定キー）／ `docs/process/remote-ops.md` §5.2.1（`GOTOOLCHAIN` の固定）。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook を編集しない。** 番号を自分で振らない。
- **触ってよいもの**＝`web/e2e/`（#1 ・#2）・`scripts/app-build-supplychain-check.sh`（#3。出力の文と分岐だけ）・`.claude/commands/app_build_check.md`（#3 の説明の文を合わせるなら）・`web/src` の**テストだけ**（`*.test.ts` ・`*.test.tsx` ・テストの足場のファイル。#4）・`docs/process/`（記述を足すなら）。**`internal/` ・`web/src` の prod ・`migrations/` ・`.github/` ・`.claude/settings.json` ・`.claude/hooks/` ・`go.mod` ・`web/package.json` には触らない。** 新しい依存は足さない。
- **Plan Mode で始める。** Plan に次を並べ、開発者の承認を得てから実装に入る：(a) #1 の洗い出しの結果（spec ・行 ・直し方）／ (b) #2 のまとめ先と揃えるエラー文 ／ (c) #3 の判定の条件と文 ／ (d) #4 の切り出す足場の範囲。**どれも、今も在るかをまず確かめ、無ければ「既に直っていた」と書いて閉じる。**

## やること

### #1 E2E の一意化の穴（`e2e-m18-03b-uniqueness-key-mismatch`）

`m18-03b-materialize.spec.ts` は `Date.now()` を `memo` にだけ入れている。コンボの重複の判定（`VAL-C02`）のキーはキャラ ・レシピ ・状況で、`memo` を含まない ⇒ 共有の DB で同じレシピを作る spec どうしがぶつかりうる（全数の E2E の 1 回目に落ち、回し直すと緑になったことがある）。

1. **洗い出す**＝`web/e2e/` の全 spec ・`support/` で、コンボ（・セットプレイ）を作る下ごしらえのうち、**一意にするための値を重複の判定キーに入らない欄（`memo` ・`description` 等）にだけ入れているもの**の一覧（spec ・行 ・作るもの ・判定キー）。セットプレイの重複の判定キーも `docs/design/06-validation.md` で確かめて同じ目で見る。
2. **直す**＝一意の値を判定キーに入る形で入れる（例＝状況の欄 ・レシピの差。既存の一意化のヘルパがあればそれを使う）。**expect ・テストの意図は変えない。**
3. 直した spec を `make e2e-only P=<パターン>` で緑にする（複数は空白で区切る）。

### #2 seed の ryu のヘルパを 1 つに（`e2e-seed-ryu-helpers-three`）

seed の ryu を引くヘルパが `web/e2e/support/setup-link.ts` ・`support/combo-api.ts` ・`support/character.ts` の 3 つに分かれている（エラー文の違いを保つための分割）。**エラー文は揃えてよい**（設計卓の決定。テストの中の文で利用者に見えない）。1 つのヘルパ（置き場は `support/character.ts` を推す）にまとめ、呼び手を置き換える。**送る要求 ・expect は変えない。** 置き換えた spec を `make e2e-only` で緑にする。

### #3 `/app_build_check` の失敗の書き分け（`app-build-check-conflates-load-failure-with-network`）

`scripts/app-build-supplychain-check.sh` の govulncheck の段は、失敗をすべて「ネットワーク/FW で vuln.go.dev に到達できない可能性」と出す。**Go の版ずれ**（govulncheck の読み込みで「より新しい Go を要求する」旨が出る）でも同じ文になり、原因を取り違える。

1. govulncheck の出力に版ずれの印（`requires go` ・`go.mod requires` ・`toolchain` 等。**実際の文を確かめてから条件にする**）があるときだけ、別の文（`GOTOOLCHAIN` を固定して入れ直す＝`docs/process/remote-ops.md` §5.2.1 を指す）を出す。
2. **総合判定（SAFE ／ CAUTION ／ WAIT）・終了コード ・CI での扱いは変えない**（書き分けるのは文だけ）。
3. 自己検査（スクリプトに `--self-test` があればそこへ、無ければ偽の govulncheck を PATH の前に置く一時ディレクトリの確かめ）で、版ずれの文 ・届かないの文 ・成功の 3 つを示す。

### #4 設定の画面のテストの足場（`e2e-fixture-duplication-settings-network`）

設定の画面のネットワークの節を見るテスト 2 ファイルで、モックの足場と設定の値の生成が約 40 行重なる。**共有できる部分だけ**をテストの足場のファイルへ切り出す（モックの対象がファイルごとに違うので、全部は共有できない）。**テストの数 ・名前 ・expect は変えない。** 2 ファイルの Vitest が緑。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）・#3 の自己検査。
- **段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`cd web && pnpm test --run` ・`make e2e`（全数。**他の検査と並べずに単独で、時間の上限を長くとる**）。型検査（`pnpm typecheck` ・`pnpm typecheck:e2e`）。**基準値は編集を始める前に取り終える**（`E-934`）。
- **破壊確認**＝(1) #1 で直した spec の 1 つで、一意の値を判定キーから外すと、同じ下ごしらえを 2 回回したときに重複で赤になる（直しが効いていること）／ (2) #3 の版ずれの条件を一時的に外すと、自己検査の版ずれの場面が赤になる。**必ず戻し、`git status --short` を貼る。**

## 完了条件

- #1〜#4 が報告にあり、Plan の承認が引用されている。#1 は洗い出しの一覧（0 件ならそう書く）がある。
- `check-*.sh` ・段 (ii) ・型検査が緑。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook ・`internal/` ・`web/src` の prod ・`migrations/` ・`.github/` ・`.claude/settings.json` ・`.claude/hooks/` ・`go.mod` ・`web/package.json` は 0 行のはず）。
- 申し送りは followup の原稿の形で（設計卓が畳む）。
- 完了報告＝`docs/progress/20261129-improvement-lane-bundle-14-completion-report.md`。`progress-log.md` に索引の 1 行。レビューは独立したレビューを 1 回通し `docs/progress/20261129-improvement-lane-bundle-14-review.md` に置く。
- コミットして push する（commit と push は別のコマンド）。

## やらないこと

- prod のコードの振る舞いの変更。`/app_build_check` の判定 ・終了コードの変更。`playwright.config.ts` の並列の設定（`e2e-shared-global-resource-parallel` は別件）。`table-width-locale-changes-unwatched`。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
