# 改善レーン 束 13 レビュー報告書

| 項目 | 内容 |
|------|------|
| 対象 | `bbbd107..6b63638`（3 commit＝#1 `1a4b6a5` ・#2 `265b52a` ・#3 `6b63638`） |
| レビュー担当 | エージェント `tacpendium-reviewer`（独立した文脈 ・読み取りだけ） |
| 日付 | 2026-11-29 |
| 保存 | 製造が本文をそのまま保存した（取り込みの判断は完了報告 §8） |

---

## 総評

3 項目ともコードの変更は筋が通っており、触ってはいけない範囲は 0 行でした。差分の中身として直すべき欠陥は見つかっていません。ただし次の 2 点は承認の前に手当てが要ります。

1. **#1 で分かった事実が、設計書 DES-002 §8 の記述と食い違っている。** 製造の結論は正しいのですが、設計書の前提が実態と違います。設計卓への申し送りが要ります。
2. **完了報告・progress-log の索引行・段 (ii) の実行記録が HEAD にまだ無い。** そのため完了条件の達成は判定できません。

**#1「害なし」の判断はコード上で正しい**と、独立に確かめました。理由は 3 つあります。

- ゴミ箱へ入れるアプリの経路は全部で 3 つあり、どれも同じ tx で `recipe_cache` を NULL にしています。
  - `combo.Delete` は `internal/service/combo/service.go:634-638`
  - キーを変える編集で旧行を消す経路は `internal/service/combo/update_with_key_change.go:213` と `:352`
  - `setup.DeleteSetup` は `internal/service/setup/service.go:632,674`
  - 論理削除の SQL を grep で総当たりしても、この 3 つ以外はありません。
- 戻すときは `RecomputeComboCache` / `RecomputeSetupCache` が、今あるプリセットからキャッシュを丸ごと作り直して上書きします（`service.go:679`、`internal/service/setup/restore.go:85`）。
- `recipe_cache` を読むところは `ExtractDefaultRecipe`（一覧・詳細・セットプレイ一覧・punishfinder・punishlist）、`ResolveComboRecipe`、`ResolveSetupRecipe` です。どれもキーで引くだけです。書き出しは `recipe_cache` を持ちません（`csvcore/combo.go:7`）。

## 設計準拠性レビュー結果（項目別に ◎/○/△/×）

| 項目 | 判定 | 根拠 |
|---|---|---|
| #1 害の有無の判断 | ◎ | 上の 3 つの理由をコードで確かめた。M61-01 の本体（`origin/claude/practical-johnson-prann3:internal/service/user/delete.go:173-188`）も `DeletePresetCache → DeleteAliasesByPresetTx → DeletePresetTx` の順で、テストが代わりに組んだ部品の並びと一致する |
| #1 テストが主張を固定しているか | ○ | 下の 3 つの壊し方は、それぞれ別のアサーションで赤になる。偽陽性の形は見つからない。ただしセットプレイ側の読み出し口に穴がある（下の 中-1） |
| #2 本体の経路を通しているか | ◎ | 本体は `bash scripts/check-public-snapshot.sh --snapshot-form` を作業ディレクトリから相対で呼ぶ（`check-doc-refs.sh:275`、`check-third-party-attribution.sh:608`）。自己検査は写した木へ `cd` してから本体を引数なしで回しており、本物の判定器・manifest を通っている。陽性は SKIP の行と DENY の件数まで照合し、陰性は「NG が出ること」と「SKIP が 1 行も無いこと」の両方を見ている |
| #2 環境で揺れないか | ○ | 判定は `git ls-files`（インデックス）を見るので、global の gpgsign や hooks で commit が落ちても判定は変わらない。python3 が無い場合は判定器が落ちて「開発リポの形」と扱われ、陽性が NG になる。自己検査が不合格になる側へ倒れ、合格の偽装にはならない。細かい揺れは 低-1 |
| #2 `自己検査: 合格` の語 | ◎ | 両スクリプトとも最終行の語は変えていない。`check-artifact-integrity.sh:109` の `SELFTEST_MARKER` と一致し、同検査は EXIT=0 |
| #3 振る舞いが同じか | ◎ | `postCombo`（`web/e2e/support/combo-api.ts`）は、消した `createCombo` と本体・エラー文（`コンボ作成に失敗: ${status} ${text}`）・expect・戻り値の型がすべて同じ。違うのは書式だけ |
| #3 import 順 | ◎ | `@playwright/test`（サードパーティ）→ 相対パスの 2 本。`check-import-order.sh` は EXIT=0（違反なし） |
| 触ってはいけない範囲 | ◎ | `git diff --numstat bbbd107..HEAD` の触れたファイルは `internal/service/combo/*_test.go`・`scripts/` 2 本・`web/e2e/` 1 本の 4 つだけ。禁止範囲は 0 行 |
| 新規ファイルに deletions が付いていないか（E-225） | ◎ | 新規の `trash_orphan_preset_key_test.go` は 443/0。deletions があるのは置き換えた spec の 14 行だけ |
| 完了条件（報告・索引・段 (ii)） | × | HEAD に `docs/progress/20261129-improvement-lane-bundle-13-completion-report.md` も progress-log の追記も無い（作業ツリーもクリーン）。段 (ii) の `EXIT=` も、`make e2e-only P=m37-03` の緑も、破壊確認の記録も見られず、確かめようがない |

## 設計準拠性以外の指摘事項

### 指摘 1（高）: DES-002 §8 の記述が実態と食い違う。設計卓への申し送りが要る

`docs/design/02-architecture.md:1539` には「**`recipe_cache` は有効な行（ゴミ箱でない）のキーだけを落とす**（…ゴミ箱の行のキーは残る）」とあります。followup `trash-recipe-cache-orphan-keys` の前提（`followup-backlog.md:3984`）も同じ書き方です。

実際は、アプリの経路ではゴミ箱の行の `recipe_cache` は論理削除の時点で NULL になります。つまり**ゴミ箱の行に残るキーは無く、孤児のキーの出どころがそもそもありません**。「ゴミ箱の行は触らない」は正しいのですが、「キーは残る」は誤りです。

設計書は製造が直せないので、完了報告と設計伝達レポートで CHANGE の候補（または followup の原稿）として設計卓へ渡す必要があります。人が読む以外に見つける手段が無い型なので、較正に従って「高」に置きます。

### 指摘 2（高・前からある・本束の範囲外）: `DeletePresetCache` の godoc が実装と食い違う

`internal/service/notation/service.go:43` の godoc は「全コンボ・全セットプレイの recipe_cache から当該プリセットのキーを削除する」と書いています。しかし実装（`cache.go` の `DeletePresetCache`）は `ListAllActiveCombosTx` / `ListAllActiveSetupsTx` しか見ていません。

本束の差分が持ち込んだものではありませんし、prod のコードは触れない範囲なので、本束で直すことはできません。指摘 1 と同じ原稿で申し送るのが妥当です。

### 指摘 3（中）: セットプレイ側の読み出し口がプリセットの実在を確かめていない

テストの冒頭コメント (3)（11-18 行）は、生きた行に孤児のキーがあっても表示には出ないと主張しています。ところが `ResolveSetupRecipe`（`internal/service/notation/setup_resolver.go:31`）は、コンボ側の `ResolveComboRecipe` と違って先にプリセットの実在を確かめず、そのままキーで引きます。そのため実在しない presetID を渡されると、孤児のキーの文字列をそのまま返します。

今は prod に呼び出し元が無く（grep で 0 件）、実害はありません。ただ、テストはコンボ側しか `ErrPresetNotFound` を確かめていないので、将来セットプレイの表記を引く API が足されたときに、この穴は検出されません。最低限、コメント (3) に「セットプレイ側は呼び出し元が無いので対象外」と書き添え、申し送り（followup の原稿）にも 1 行入れるのがよいです。

### 指摘 4（中）: 完了の証跡が HEAD に無い

総評の 2 点目と同じです。段 (ii) の `go test -count=1 ./...`、`-tags=debug`、`pnpm test --run`、`make e2e`、型検査、破壊確認 (1)(2)、それぞれの `EXIT=` と失敗件数を完了報告に貼ってください。

### 指摘 5（低）: 陽性・陰性の呼び方が逆になっている

- `check-doc-refs.sh` と `check-third-party-attribution.sh` の結びの語は「陽性は赤・陰性は緑」です。新しく足した対照は「陽性＝SKIP で緑」「陰性＝赤」で、呼び方が逆になっています。
- 投入プロンプトの言い方に合わせた結果ですが、同じファイルの既存の対照（例＝`陰性対照(公開の形で DENY の範囲が無い) → 緑`）とも食い違い、読む人が混乱します。

### 指摘 6（低）: 自己検査の木が本物の定数に縛られている

`check-third-party-attribution.sh` の結合用の木は、本物の `REQUIRED_PROVENANCE_PATHS` と `NOTICE_COUNT_RULES` を満たすように手で作ってあります。本物の定数を変えると、自己検査が無関係な理由で赤になります。コメントにはその旨が書いてあり、赤になる側へ倒れるので安全ではありますが、壊れやすいことは申し送っておくとよいです。

### 確かめた事実（参考）: 競合でゴミ箱の行にキーが書き戻されうる経路がある

`ResolveComboRecipe` の書き戻し（`UpdateRecipeCache` の SQL は `WHERE id = ?` だけで、`deleted_at` を見ない）は tx の外で行われます。読んでから書くまでの間に論理削除が割り込むと、ゴミ箱の行にキーが書き戻されえます。

ただ、そうなっても戻すときに丸ごと作り直されるので害はありません。テスト `PlantedInTrashRow_DroppedOnRestore` がちょうどこの場面を固定しています。

## 推奨修正（優先度別）

- 高:
  - 指摘 1。DES-002 §8（`02-architecture.md:1539`）の「ゴミ箱の行のキーは残る」が実態（論理削除で NULL）と違う。完了報告と設計伝達レポート §4 に、CHANGE の候補または followup の原稿として書き、設計卓へ渡す。followup `trash-recipe-cache-orphan-keys` の前提文も同じ理由で直す必要がある、と添える。
  - 指摘 2。`internal/service/notation/service.go:43` の godoc「全コンボ・全セットプレイ」が実装（有効な行だけ）と違う。前からある問題で本束の範囲外。followup の原稿で申し送る。
- 中:
  - 指摘 3。テストのコメント (3) にセットプレイ側の範囲外を書き添え、`ResolveSetupRecipe` がプリセットの実在を確かめていないことを申し送る。
  - 指摘 4。完了報告・progress-log の索引行・段 (ii) の各 `EXIT=`・`make e2e-only P=m37-03` の緑・破壊確認 (1)(2) と、その後の `git status --short` を揃える。
- 低:
  - 指摘 5。新しい対照の呼び方を、ファイル内の既存の呼び方（陽性＝赤）に揃えるか、注記を 1 行足す。
  - 指摘 6。結合用の木が本物の定数に縛られていることを申し送る。
  - ついでに: 既存の `commit_all` と `build` は `-c commit.gpgsign=false` を付けておらず、新しく足した `st_commit` と統一されていない。判定はインデックスを見るので実害は無い。

## 良かった点

- #1 は「ゴミ箱の行はキーを持たない」「戻すと丸ごと上書きする」「読み出しはキーで引く」の 3 つを、別々のテストで固定しています。それぞれ次の壊し方を区別して赤にできます。
  - 論理削除で NULL にしなくなる → 本線のテスト (1) が赤
  - 戻すときに上書きでなくマージする → 植えたキーのテストが赤
  - 実在の確認を外す → `ErrPresetNotFound` のアサーションが赤
- 1 本のプリセットの作り直し（`RecomputePresetCache`）が孤児のキーを残す性質を「観測」として固定し、変わったら直してよいと明記しています。黙って期待値を作らない書き方で良いです。
- M61-01 が main に無いことを明記し、同じ部品の並びで代えています。並びが本体と一致することも確かめられました。
- #2 は本体の検査を作業ディレクトリ相対のまま本物の判定器に通しており、結合の経路を本当に通っています。陰性で「SKIP の行が 0」まで見ているので、SKIP と NG が両方出る壊れ方も検出できます。
- #3 は差分が最小で、振る舞いは完全に同じです。

## 制約事項

- 本レビューはコード上で判定できる範囲だけを対象にしています。実際の動作確認・パフォーマンス・実機テストは別に行う必要があります。
- 不明な点:
  - 完了報告が HEAD に無いため、Plan の承認の引用・段 (ii)・破壊確認が済んでいるかは判断できません。
  - `make e2e-only P=m37-03` は、指示（重い全数テストと e2e は回さない）に従って回していません。
  - `tmp/stop-checks-result.md` は貼られていないので、SHA の照合はしていません。
- 自分で回したもの（すべて HEAD `6b63638025d56be5f0a88c2c4f3091f45b38f6c1` で実行。前後で `git status --porcelain` は空のまま）:
  - `go test -count=1 -run TestTrashOrphanPresetKey -v ./internal/service/combo/` → EXIT=0（3 テスト・サブテスト 2 本すべて PASS、失敗 0）
  - `gofmt -l internal/service/combo/trash_orphan_preset_key_test.go` → 出力なし ／ `go vet ./internal/service/combo/` → EXIT=0
  - `bash scripts/check-doc-refs.sh --self-test` → EXIT=0（12 本すべて OK、「自己検査: 合格」）
  - `bash scripts/check-third-party-attribution.sh --self-test` → EXIT=0（新しく足した 2 本を含めて OK、「自己検査: 合格」）
  - `bash scripts/check-artifact-integrity.sh` → EXIT=0
  - `bash scripts/check-import-order.sh` → EXIT=0（違反なし）
  - `cd web && pnpm -s typecheck:e2e` → EXIT=0

---

*以上（2026-11-29）。*
