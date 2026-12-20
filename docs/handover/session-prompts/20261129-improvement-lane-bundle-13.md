# 投入プロンプト: 改善レーン 束 13——ゴミ箱から戻したときの孤児のキー ・公開スナップショットの検査の陰性対照 ・E2E のヘルパの残り

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-11-29・`D-1405`） |
| 宛先 | **武装しない** Claude Code セッション（改善レーン。`main` から起こす。Claude Code on the web でよい） |
| 題 | (1) 利用者 ・プリセットを消した後、ゴミ箱から戻したコンボ ・セットプレイの `recipe_cache` に残る孤児のキーの扱いを確かめる ／ (2) `check-doc-refs` ・`check-third-party-attribution` の本体を通す陰性対照 ／ (3) m37-03 の `createCombo` を共通のヘルパへ |
| 目的 | `M61-01` ・束 11 ・束 12 の受理で残った小物を閉じる |
| 前提 | (1) は**確かめるのが主**＝害が無ければその振る舞いをテストで固定する ／ 害があれば直さずに報告する（直すとプリセットの削除 ・利用者の削除の部品が変わる＝別のサブ）|
| 追跡 | 裁定 `D-1405` ・followup `trash-recipe-cache-orphan-keys` ・`public-snapshot-check-integration-control` ・`e2e-create-combo-format-only-diff` |
| 並列 | **`M63-01`（一覧の表の幅）・`M64-01`（ゴミ箱のページ送り ・セットプレイの保存の失敗の欄）・`M54-RESEARCH-02`（読むだけ）と並列可**。`M64-01` とは m37-03（一覧とゴミ箱の spec）で重なりうる ⇒ 後にマージする側が数え直す。**本束は CI に検査を足さない** |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る |

## 補足（プロンプトには含めない）

- 出所＝`M61-01` 設計伝達レポート §2-2（設計卓が「有効な行だけ」を受理＝`D-1404` ・`DES-002` §8）／ 束 12 の完了報告 §9-2 ／ 束 11 の完了報告 §6.2 ・§9-2。
- `e2e-seed-ryu-helpers-three`（エラー文を揃えてよいかの判断が要る）・`table-width-locale-changes-unwatched`（判断が要る）は本束に入れない。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の改善レーンの担当です。束を 1 つ行います（束 13＝ゴミ箱から戻したときの孤児のキー ・公開スナップショットの検査の陰性対照 ・E2E のヘルパの残り）。本リポジトリの規約（`AGENTS.md`）に従ってください。

## 最初にすること

1. **`git status -sb` を単独で打つ。** 先頭が `## main…` か `## HEAD (no branch)` なら、`git switch -c claude/improvement-lane-bundle-13` を単独で 1 回だけ打つ（`docs/process/remote-ops.md` §6.1.1）。先頭が `## claude/…` ならそのブランチを使う。**commit と push は別のコマンドで打つ。** push は `git push origin <作業ブランチ名>` の単一形だけ。
2. **設計卓のブランチが main に入っていることを確かめる**＝`grep -n 'D-1405' docs/process/parallel-board.md` が 1 行以上。無ければ開発者へ「設計卓のブランチのマージが届いていません」と伝えて待つ。
3. `bash scripts/check-artifact-integrity.sh` を回す。
4. 読む＝`docs/design/02-architecture.md` §8（利用者の削除 ・`recipe_cache` は有効な行だけ）・§4.2 のプリセットの削除 ・ゴミ箱の復元の行 ／ `docs/design/04-notation-spec.md` の `recipe_cache` の節（見出しを `grep` で確かめる）／ 束 12 の完了報告（`docs/progress/20261128-improvement-lane-bundle-12-completion-report.md` §2 ・§9）／ 束 11 の完了報告 §6 ／ followup の追跡の 3 行（`grep -n` で引く）。

## 立ち位置

- **`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook を編集しない。** 番号を自分で振らない。
- **触ってよいもの**＝`internal/` の**テストだけ**（#1。`*_test.go` を足す ・直す）・`scripts/`（#2 の自己検査）・`web/e2e/`（#3）・`docs/process/`（記述を足すなら）。**`internal/` ・`web/src` の prod ・`migrations/` ・`.github/` ・`.claude/` ・`go.mod` ・`web/package.json` には触らない。** 新しい依存は足さない。
- **Plan Mode で始める。** Plan に次を並べ、開発者の承認を得てから実装に入る：(a) #1 の確かめ方（孤児のキーを作る手順 ・戻した後に見るもの）／ (b) #2 の陰性対照の形 ／ (c) #3 の置き換えの範囲。

## やること

### #1 ゴミ箱から戻したときの孤児のキー（`trash-recipe-cache-orphan-keys`）

利用者 ・プリセットを消すと、部品 `notation.DeletePresetCache` が有効な行だけを見るため、**ゴミ箱のコンボ ・セットプレイの `recipe_cache` に、消えたプリセットのキーが残る**（設計卓が受理＝`DES-002` §8）。

1. **確かめる**＝テスト（Go のサービス ・リポジトリの単位。使い捨ての DB）で次の場面を作る：カスタムプリセットで表示したコンボ ・セットプレイをゴミ箱へ → そのプリセットを消す（プリセットの削除 ／ 利用者の削除の両方）→ ゴミ箱から戻す → **戻した行の `recipe_cache` に孤児のキーが残るか ・一覧 ・詳細 ・書き出しの表示に影響するか（読み出しで無視されるか ・誤りになるか）・次の保存 ・キャッシュの作り直しで消えるか**。
2. **害が無ければ**、その振る舞い（孤児のキーは読み出しで無視される 等）を固定するテストを足し、`docs/process/` か報告に「害なし」の根拠を書く。
3. **害があれば直さずに報告する**（直すと `DeletePresetCache` の範囲が変わり、プリセットの削除 ・利用者の削除が同時に変わる＝別のサブ）。どの画面で ・何が起きるかを具体的に書く。

### #2 公開スナップショットの検査の陰性対照（`public-snapshot-check-integration-control`）

束 12 の 2 本（`check-doc-refs.sh` ・`check-third-party-attribution.sh`）の自己検査は部品を直接見ており、**本体を引数なしで回して `check-public-snapshot.sh --snapshot-form` から SKIP まで通す経路**は自己検査に無い（手の確かめだけ）。

1. 各本の `--self-test` に、**DENY 0 件の小さな木を一時ディレクトリに作り、本体を引数なしで回して SKIP になる**陽性 1 本と、**同じ木に DENY の当たるファイルを 1 つ足すと SKIP にならず赤になる**陰性 1 本を足す。
2. `check-artifact-integrity.sh` が `--self-test` の合格を見ているなら、語を合わせる。

### #3 m37-03 の `createCombo`（`e2e-create-combo-format-only-diff`）

`web/e2e/m37-03-*.spec.ts` の `createCombo` は、`web/e2e/support/combo-api.ts` の `postCombo` と書式（末尾のカンマ ・改行）だけ違う。共通の `postCombo` を引く形へ置き換える。**振る舞いは 1 つも変えない**（送る JSON ・エラー文 ・expect）。置き換えたことを `make e2e-only P=m37-03` の緑で示す。

## テスト

- `check-*.sh` の全数（`check-artifact-integrity.sh` を最初に）・#2 の 2 本の `--self-test` ・`check-public-snapshot.sh --self-test`。
- **段 (ii)**＝`go test -count=1 ./...` ・`go test -count=1 -tags=debug ./...` ・`cd web && pnpm test --run` ・`make e2e`（全数。**他の検査と並べずに単独で、時間の上限を長くとる**）。型検査（`pnpm typecheck:e2e`）。**基準値は編集を始める前に取り終える**（`E-934`）。
- **破壊確認**＝(1) #1 で固定した振る舞い（例＝読み出しで孤児のキーを無視する所）を一時的に外すと、足したテストが赤になる（固定が効いていること。外す所が prod に在るなら、テストの中の偽物で代える）／ (2) #2 で足した陰性の木で、SKIP の判定を一時的に外すと陽性が赤になる。**必ず戻し、`git status --short` を貼る。**

## 完了条件

- #1〜#3 が報告にあり、Plan の承認が引用されている。#1 は「害なし（固定したテスト）」か「害あり（報告）」がはっきり書いてある。
- `check-*.sh` ・段 (ii) ・型検査が緑。
- `git diff --stat` を貼る（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook ・`internal/` の prod ・`web/src` ・`migrations/` ・`.github/` ・`.claude/` ・`go.mod` ・`web/package.json` は 0 行のはず）。
- 申し送りは followup の原稿の形で（設計卓が畳む）。
- 完了報告＝`docs/progress/20261129-improvement-lane-bundle-13-completion-report.md`。`progress-log.md` に索引の 1 行。レビューは独立したレビューを 1 回通し `docs/progress/20261129-improvement-lane-bundle-13-review.md` に置く。
- コミットして push する（commit と push は別のコマンド）。

## やらないこと

- `DeletePresetCache` の範囲を広げること（#1 で害があっても報告だけ）。prod のコードの変更。`e2e-seed-ryu-helpers-three` ・`table-width-locale-changes-unwatched`。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
