# M45-03 完了報告：コンボの保存と検証（updated_at・出所の引き継ぎ・重複キーの 1 か所化・重複からのリンク・コメントの是正）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M45-03-combo-save-and-validation.md` v1.0.0 |
| 実行 | `/ipf M45-03`（`implement_plan_full`）。§3.3 の実査を Plan Mode で示し、§9.4 の 3 点と §3.3-3 を開発者が選んだあとで実装に入った |
| 始めの状態 | `git status -sb` は `## HEAD (no branch)` だった（detached HEAD）。HEAD は `ffe92bd`（Merge PR #335）で、これを着手基点にした |
| 使ったブランチ | `claude/m45-03-work`。開発者の手順 2 に従い、`git branch claude/m45-03-work` で作って切り替えなかった。コミットのたびに、別の呼び出しで `git branch -f claude/m45-03-work HEAD` を打った |
| 実施日 | 2026-10-02 |
| 段 | 段 (ii)（Go の service・repository・API、画面 `web/src/`、E2E spec に触れた） |
| スキーマ・マイグレ | **変更なし**・消費なし |
| API | **応答が変わる**。VAL-C02 の issue に `details.existingComboId` が加わり、409 `duplicate_setup` に `details.existingSetupId` が加わった。どちらも足しただけで、既存のキー・文言・ステータスは変えていない |
| 新規依存 | なし（`go.mod`・`web/package.json` の差分は 0） |
| CHANGE | `CHANGE-262` は起票のみ（反映は設計卓）。原稿は設計伝達レポート §1 に置く |

---

## 1. 要約

| # | スラッグ | やったこと |
|---|---|---|
| 1 | `recipe-get-bumps-updated-at` | 非 tx 版 `UpdateRecipeCache`（combo・setup）から `updated_at = datetime('now')` を外し、tx 版と揃えた。**楽観排他は `version` だけを見ており**、読んだだけで競合が起きることはもともと無かった（§3-2）。変わる振る舞いは、一覧の「更新日時順」が表記のキャッシュの取りこぼしで動かなくなること |
| 2 | `materialize-origin-lost-on-put` | `UpdateWithKeyChange` は、論理削除した直後の旧行を同じ tx の中で読み、`MaterializedFromComboID` を新行へ写すようにした |
| 3・4 | `combo-duplicate-key-predicates-duplicated`・`duplicate-key-constant-is-not-wired` | 述語は列の表 `duplicateKeyTerms` から `duplicateKeyPredicates` 1 か所で組むようにした。`FindActiveByDuplicateKey` もそれを通る。`DuplicateKeyColumns()` を公開し、`DuplicateCheckFields` ＝「述語の列 ＋ recipe_hash」の全数一致をテストで結んだ。**旧い述語の逐語の写しと 64 通りのキーで引いた行を突き合わせ、判定の結果が変わらないことを示した** |
| 5 | `find-by-id-allow-deleted-tx-redundant-err-check`・`combo-deps-adapter-stale-comment` | 冗長な err の確かめを外し、古いコメントを事実に合わせた（振る舞いは変えていない） |
| 6 | `duplicate-warning-lacks-link-to-existing-combo` | 応答に既存の id を載せ（§2 の決定 1）、`DuplicateWarning` は `/combos/:id` へ、セットプレイ編集の重複バナーは `/setups/:id` へリンクするようにした。文言は変えていない |
| 7 | `val-range-code-not-numbered` | 決定 (b) に従い、コードは `VAL-RANGE` のまま。`validation/combo.go` の「手を付けていない」の注記を、決定に合わせて改めた。設計書は CHANGE-262 の原稿で直す |
| 8 | `des006-valc13-patch-note-mismatch` | コードは変えていない。設計伝達レポート §1 に「VAL-C13 は PATCH でも実行する」の原稿を置く |
| 9 | `export-limit-comment-stale-in-code`・`csv-export-import-limit-asymmetry`（部分） | 決定 (a) に従い、上限の値は変えていない。「書出には上限が無い」と書いていたコメント 5 か所を、事実（上限が無いのはセットプレイの行数とバイト数）に合わせた |

## 2. 開発者の選択（Plan の承認の引用）

Plan Mode の中で選択肢を示し、開発者が次を選んだ（2026-10-02）。続いて Plan（ExitPlanMode）が承認された。

| 問い | 開発者の回答 |
|---|---|
| §9.4-1: コンボの重複（VAL-C02・400 validation_failed）の応答に既存コンボの ID をどう載せるか。セットプレイの重複（VAL-S04・409 duplicate_setup）にも同じリンクを足すか | 「**issue.details＋セットプレイ**」 |
| §9.4-2: 位置・マス数の範囲の検証コード（DES-006 は VAL-C16、実装は VAL-RANGE）をどちらへ揃えるか | 「**(b) 設計書を VAL-RANGE へ（推奨）**」 |
| §9.4-3: 書き出しの上限をどうするか | 「**(a) 変えない（推奨）**」 |
| §3.3-3: PUT で新しい行を作るとき、`baseline_version`・`created_at` も引き継ぐか | 「**出所だけ（推奨）**」 |

※ 1 回目の問いは英語で出してしまい、「日本語で質問してください」と差し戻された。日本語で出し直した 2 回目の回答が上の表である。

## 3. 着手前の確認の結果（指示書 §3.3）

1. **§1.2 の 9 行は、HEAD `ffe92bd` でもすべて成り立っていた。** 行番号は報告から少しずれていた（例：`UpdateRecipeCache` は combo `repository.go:2099`、setup `:661`）。
2. **楽観排他は `version` だけを見ている。** 根拠は DES-002 §6.4、DES-003 :530（「`updated_at` で競合を判定してはならない」）、`repository/combo` `UpdateMetadata` の `WHERE id = ? AND version = ?`、PUT の `UPDATE … WHERE id = ? AND version = ?`、setup の `UpdateSetup`。
   - このため「読んだだけで競合になる」は起こらず、**赤を再現するテストは書けない**。
   - 代わりに「キャッシュ更新の前に取った版で今も更新できる」を固定テストに残した（`TestRepository_UpdateRecipeCache_DoesNotBumpVersionOrUpdatedAt` の後段）。
   - 1 の修正で変わる振る舞いは、`GET /api/combos/:id/recipe` がキャッシュを取りこぼしても、一覧の `sort=updated_at`（画面の既定・最近のコンボ 3 件）で順位が上がらなくなることだけである。
   - setup の非 tx 版には本番の呼び元が無い（`ResolveSetupRecipe` はテストからしか呼ばれない）。それでも SQL は揃えた。
3. **PUT で落ちる列**（`migrations/000001_init_schema.up.sql` の `combos` 全列と `UpdateWithKeyChange` を突き合わせた）：
   - `materialized_from_combo_id` は**引き継ぐ**ようにした
   - `baseline_version` は現在の版へ、`created_at` は現在の時刻へ振り直される（決定どおり変えていない。as-built として設計伝達レポート §1 に書く）
   - ほかの列は body から作り直すか（キー・メタデータ）、PUT が自分で管理する（version・recipe_cache・superseded_by）
   - 範囲外の観測：`combo_tags` は操作した利用者のタグだけが新行に付き、他の利用者のタグは旧行に残る（設計伝達レポート §4 に原稿）
4. **1 か所化の形と、結果が変わらないことの確かめ方**：§1 の 3・4 行目と §5 のとおり。
5. **応答の形**：§2 の決定 1 のとおり。セットプレイの重複は、検証の結果ではなく 409 `duplicate_setup` で返る（`api/setup/handler.go`）。そのため issue の details を 409 の `error.details` へそのまま写した。
6. **VAL-RANGE の出現の全数**（`grep -rn "VAL-RANGE\|VAL-C16"`。node_modules と .git を除く）：
   - `VAL-RANGE` は 32 ファイル 98 件。docs 以外のコードは 5 ファイルで、文字列は `validation/combo.go:29` と `csvcore/validate.go:71,73` の 3 件、残りはコメント
   - `VAL-C16` は 27 ファイル 77 件。コードには Go のコメント 1 件だけ
   - テストは定数を参照しており、リテラルは無い。i18n にも無い（`formatIssue` は VAL-RANGE をサーバの文言のまま出す）
   - (b) を選んだので、画面・CSV・テストに出る文字列は 1 つも変わらない
7. **E2E の基準値**：ソースに手を入れる前に、前景の手順として回し終えた。

```bash
make e2e > e2e-baseline.txt 2>&1; echo "EXIT=$?"
```

```
EXIT=0
  1 flaky
    [chromium] › e2e/m31-02-tag-field-drag.spec.ts:49:5 › M31-02 追補: タグ欄で始めたドラッグの文字選択 › 右へ枠外までドラッグしても文字選択が消えない
  455 passed (9.6m)
```

## 4. 実装

| コミット | 内容 |
|---|---|
| `4d3d589` | 1：非 tx の `UpdateRecipeCache` から updated_at を外した（combo・setup）。`cross_origin.go` の例外注記を直した。as-built 固定テストを反転させ、setup 側と読み出し経路のテストを足した |
| `34a105c` | 2：`UpdateWithKeyChange` が旧行の出所を新行へ写すようにした |
| `8933321` | 3・4：`duplicateKeyTerms`、`duplicateKeyPredicates` 1 か所、`DuplicateKeyColumns()`、`DuplicateCheckFields` の注記を入れた |
| `c982cb5` | 5：`FindByIDAllowDeleted(Tx)` と `deps_adapter.go` のコメントを整え、前のコミットのテストを gofmt した |
| `5e0f37f` | 6（Go）：`AddErrorWithDetails`・`DetailsKeyExistingComboID`・`DetailsKeyExistingSetupID` を足し、409 に details を載せた |
| `45d87cb` | 6（web）：型、`classifySaveError` の `existingSetupId`、`DuplicateWarning` と `SetupEditorPage` のリンク、i18n `conflict.duplicateSetupLink` を足した |
| `cc6f4ca` | 6（E2E）：`web/e2e/m45-03-duplicate-link.spec.ts` を足した |
| `5b8a991` | 7・9：VAL-RANGE の注記と、書き出しの上限のコメント 5 か所を直した |

新規ファイルを作る前に、同じ名前のファイルが無いことを `ls` で確かめた（`DuplicateWarning.test.tsx` は「No such file」）。

```bash
git diff --stat ffe92bd
```

```
 .../combo/m45_03_duplicate_link_handler_test.go    |  73 ++++++++
 internal/api/comboio/export_headers_test.go        |   3 +-
 internal/api/middleware/cross_origin.go            |   4 +-
 internal/api/setup/handler.go                      |  22 ++-
 .../setup/m45_03_duplicate_link_handler_test.go    |  72 ++++++++
 .../combo/m45_03_duplicate_key_predicates_test.go  | 191 +++++++++++++++++++++
 internal/repository/combo/repository.go            | 157 ++++++++---------
 internal/repository/combo/repository_test.go       |  86 +++++-----
 internal/repository/setup/repository.go            |   5 +-
 internal/repository/setup/repository_test.go       |  64 +++++++
 internal/service/combo/deps_adapter.go             |   6 +-
 internal/service/combo/duplicate_keys.go           |  15 +-
 .../combo/m45_03_duplicate_check_fields_test.go    |  31 ++++
 .../service/combo/m45_03_duplicate_details_test.go |  53 ++++++
 .../combo/m45_03_put_carries_origin_test.go        |  75 ++++++++
 internal/service/combo/service.go                  |  13 ++
 internal/service/comboio/export.go                 |  10 +-
 .../service/comboio/export_observation_test.go     |   3 +-
 internal/service/comboio/types.go                  |   3 +-
 .../m45_03_read_does_not_bump_updated_at_test.go   |  47 +++++
 .../service/setup/m45_03_duplicate_details_test.go |  69 ++++++++
 internal/service/setup/validate.go                 |  12 +-
 internal/service/validation/combo.go               |  17 +-
 internal/service/validation/result.go              |  15 +-
 web/e2e/m45-03-duplicate-link.spec.ts              | 128 ++++++++++++++
 web/src/features/combo-io/run-export.ts            |   3 +-
 .../combo/components/DuplicateWarning.test.tsx     |  47 +++++
 .../features/combo/components/DuplicateWarning.tsx |  19 ++
 web/src/features/combo/saveError.test.ts           |  21 +++
 web/src/features/combo/saveError.ts                |  14 +-
 web/src/features/combo/types.ts                    |   9 +-
 web/src/features/setup/errors.ts                   |   3 +
 web/src/locales/en.json                            |   3 +-
 web/src/locales/ja.json                            |   3 +-
 web/src/pages/SetupEditorPage.conflict.test.tsx    |  35 ++++
 web/src/pages/SetupEditorPage.tsx                  |  14 ++
 36 files changed, 1176 insertions(+), 169 deletions(-)
```

上の出力を「新規のつもりのファイルが `+` だけか」の観点で読んだ（E-225）。

- 新規の 12 ファイル（`m45_03_*`・`DuplicateWarning.test.tsx`・`m45-03-duplicate-link.spec.ts`）は `+` だけである
- deletions があるのは既存ファイルだけである。中身は次のとおり
  - `repository/combo/repository_test.go`：反転させた as-built 固定テスト 2 本の書き直し
  - `repository.go`：`FindActiveByDuplicateKey` の自前の述語の撤去と、冗長な err の確かめの撤去

## 5. 足したテスト（指示書 §5）

| 対象 | テスト |
|---|---|
| updated_at（在る・無い） | `repository/combo`：`TestRepository_UpdateRecipeCache_DoesNotBumpVersionOrUpdatedAt`（反転。対照として、編集では進むこと、旧い版で今も更新できること）・`…Tx_DoesNotBumpVersionOrUpdatedAt`（対照を「書き込みが効いている」に替えた）／ `repository/setup`：同名の新テスト（対照として `UpdateSetup` では進む）／ `service/notation`：`TestResolveComboRecipe_CacheMiss_DoesNotBumpUpdatedAt`（本番の読み出し経路） |
| 出所 | `service/combo`：`TestUpdateWithKeyChange_CarriesMaterializedOrigin`・`…_NormalComboOriginStaysNil` |
| 重複キー（新旧の比較） | `repository/combo`（内部テスト）：`TestFindActiveByDuplicateKey_SameRowsAsLegacyPredicate`。64 通りのキー × 本登録・仮登録・論理削除の 192 行を母集団にし、母集団の 64 キーと別キャラの 64 キーで引いて、新旧の id 集合が一致すること、当たりの合計が 64 であることを見る。あわせて `TestDuplicateKeyPredicates_UsesDuplicateKeyColumns`。レビュー低-1 を受けて `TestDuplicateKeyPredicates_SameAsLegacy` を足した（残りの 2 本が通る `duplicateKeyPredicates` について、新旧の WHERE 句と引数を 64 キーで逐語比較する） |
| 重複キー（定数） | `service/combo`：`TestDuplicateCheckFields_MatchesPredicateColumns` |
| リンク（Go） | `api/combo`：`TestHandler_Create_400_DuplicateCarriesExistingComboID`（通信の契約。期待値は文字列リテラル）／ `api/setup`：`TestHandler_DuplicateSetup_409_CarriesExistingSetupID`（POST・PATCH）／ `service/combo`：`TestDuplicate_IssueDetailsCarryExistingComboID`（POST・PUT）／ `service/setup`：`TestDuplicateSetup_IssueDetailsCarryExistingSetupID`（登録・更新） |
| リンク（Vitest） | `DuplicateWarning.test.tsx`（id が在る・無い・文言が不変）／ `saveError.test.ts`（`existingSetupId` 3 本）／ `SetupEditorPage.conflict.test.tsx`（id が在る・無い） |
| リンク（E2E） | `m45-03-duplicate-link.spec.ts`（レビュー高-4 を受けて、移った後に重複バナーが無いことも見る）。コンボは e_honda で 2 回保存して 400 を起こし、details とリンクの href を確かめ、離脱ガードを経て `/combos/:id` へ移ることを見る。セットプレイはコピーをそのまま保存して 409 を起こし、`/setups/:id` へ移ることを見る |

検証コード（§9.4-2 (b)）：文字列を変えていないので、画面・CSV 取込・テストの文字列はもともと揃っている（§3-6）。

### 5.1 破壊確認（壊して赤を確かめ、退避したコピーから戻した）

| # | 壊したもの | 赤になったテスト |
|---|---|---|
| B1 | combo・setup の `UpdateRecipeCache`（と同型の Tx の SQL）へ `updated_at = datetime('now')` を戻した | combo の `…UpdateRecipeCache_DoesNotBumpVersionOrUpdatedAt`・`…Tx_…`、setup の `…UpdateRecipeCache_DoesNotBumpVersionOrUpdatedAt`（EXIT=1、FAIL 3） |
| B2 | `combo.MaterializedFromComboID = oldRow.MaterializedFromComboID` を `_ = oldRow` にした | `TestUpdateWithKeyChange_CarriesMaterializedOrigin`（EXIT=1） |
| B3 | `DuplicateCheckFields` から `"opponent_size"` を外した | `TestDuplicateCheckFields_MatchesPredicateColumns`（EXIT=1） |
| B4 | `duplicateKeyTerms` から `hit_type` の行を外した | `TestFindActiveByDuplicateKey_SameRowsAsLegacyPredicate`・`TestDuplicateCheckFields_MatchesPredicateColumns`（EXIT=1） |
| B5 | （レビュー高-4 の取り込み）`SetupEditorPage` の「対象が変わったら拒否の表示を消す」effect から、リセットの 4 行を外した | `make e2e-only P=m45-03` のセットプレイの側で、`toHaveCount(0)` が失敗した（EXIT=2）。戻すと 2 passed（EXIT=0） |

戻したあとに同じテストを回し、緑であることを確かめた。

## 6. 段 (ii) のテスト（逐語。レビュー取り込み後の最終）

取り込み（`031ddd8`）の後に回した。実行したコマンドと出力をそのまま貼る（レビュー中-3）。出力ファイルは scratchpad に置いた。

```bash
make test-go-debug > go-debug.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" go-debug.txt; make test-go > go.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" go.txt
```

```
EXIT=0
0
EXIT=0
0
```

```bash
make e2e > e2e-final.txt 2>&1; echo "EXIT=$?"
tail -2 e2e-final.txt; grep -c "✘" e2e-final.txt; grep -E "flaky|failed" e2e-final.txt | head -3
```

```
EXIT=0

  458 passed (9.1m)
0
```

（`grep -E "flaky|failed"` の出力は 0 行）

```bash
make test-web > web.txt 2>&1; echo "EXIT=$?"; grep -E "Test Files|Tests " web.txt | tail -2
```

```
EXIT=0
 Test Files  253 passed (253)
      Tests  3323 passed (3323)
```

E2E の本数について。

- 基準値は 455 passed ＋ 1 flaky ＝ 456 本で、今回は 458 本。差の 2 本は本サブの `m45-03-duplicate-link.spec.ts` である
- 基準値で flaky だった `m31-02-tag-field-drag` も今回は通った
- レビュー前にも 1 度全数を回しており、そのときも `EXIT=0` / `458 passed (9.0m)` だった

### 6.1 常設の検査

（下の値は、完了報告と progress-log の索引行を書き終えた後に回したもの）

```bash
for s in check-artifact-integrity check-browser-storage-keys check-derived-docs check-dist-readme check-doc-inventory check-doc-refs check-enum-sync check-followup-backlog check-import-order check-instruction-format check-md-emphasis check-migration-license check-playbook-index check-progress-log-index check-public-snapshot check-stop-discipline check-third-party-attribution check-completion-report-md-emphasis; do timeout 300 bash scripts/$s.sh > chk-$s.txt 2>&1; echo "$s EXIT=$?"; done
bash scripts/check-md-emphasis.sh docs/progress/M45-03-completion-report.md docs/progress/m45-03-review.md; echo "EXIT=$?"
```

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-derived-docs EXIT=0
check-dist-readme EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-completion-report-md-emphasis EXIT=0
EXIT=0
```

外したもの：リリース系の 4 本（`check-release-archive`・`check-release-extraneous`・`check-release-version`・`check-manual-images`）。どれも `make release-archives` の後に回すもので、段 (ii) の全数には含めない。

情報提供として出た注記は次の 2 つで、どちらもこのサブで増えたものではない。

- **`check-enum-sync`**：「(3) 散在 29 件（ベースライン 28 件）」。
  - このサブの差分は (3) の対象リテラルを 1 つも足していない。確かめたコマンドと結果は次のとおり
    - コマンド：`git diff ffe92bd -- web/src | grep "^+" | grep -oE '"(block|cancel_drive_rush|…|unique)"' | sort | uniq -c`
    - 結果：出力 0 行
  - 重複の details のキー（`existingComboId`・`existingSetupId`）は `internal/model` の列挙定数ではない。そのため本検査の対象外であり、TS の型 `WarningDetails`・`ComboErrorResponse` の名前で揃えた（Go の定数の godoc に相手の場所を書いた）
- **`check-derived-docs`**：`code-facts.md`（2026-09-26）・`docs-map.md`・retrospective-digest 群に「陳腐化の疑い」が出た。
  - どれも着手前から古いもので、このサブの源泉以外の更新も含む
  - 指示書 §7.4 に従い `docs-map` は再生成しない。`code-facts` も設計卓の手番に残す（§7 に記載）

## 7. ■ 併せて更新が要るもの

- **消費した番号**：なし。CHANGE-262 は指示書の起票済み番号で、このサブでは払い出していない。マイグレも消費していない
- **設計書**（設計卓が CHANGE-262 で反映する。原稿は設計伝達レポート §1）
  - DES-002 §6.4 :1222-1226 と DES-003 :529：「非 tx 版は updated_at を進める」を改める
  - DES-002 §4.2 の PUT の行：出所を引き継ぐ。baseline_version と created_at は振り直す
  - DES-002 の重複の応答 2 経路の details と、§4.3 規則 3 の「2 段入れ子を設定する経路は無い」
  - DES-006 の VAL-C02（リンクは実装済み。:594 の「未実装」の注記）・VAL-C13（PATCH でも実行）・VAL-C16（VAL-RANGE）
- **`docs/design/testid-convention.md`**：新しい data-testid が 2 つ（`duplicate-warning-existing-link`・`setup-editor-duplicate-setup-link`）。`/add_e2e_spec` は一覧への追記を求めているが、指示書 §2.2 が `docs/design/` を触らないとしているため、設計伝達レポート §4 に回した
- **`docs/handover/code-facts.md`**：`DuplicateKeyColumns`・`AddErrorWithDetails`・`DetailsKeyExisting*` が増えた。再生成は設計卓の手番（派生資料。上記 §6.1）
- **`progress-log.md` の索引行**：Phase D で足す（実施の状態は Phase D の後に §11 へ書く）

## 8. 判断したこと（複数案と選定の理由）

| 判断 | 検討した案 | 選んだ案と理由 |
|---|---|---|
| 出所を読む方法 | (a) 版検査の前に非 tx の `FindByID` で読む ／ (b) 論理削除の後に同じ tx で `FindByIDAllowDeletedTx` で読む ／ (c) 列 1 つだけの SELECT をサービスに直書きする | (b)。版検査を通った同じ tx の行から読むので、他の書き手との競合で古い値を写さない。既存の repository の口を使い、SQL を増やさない |
| 1 か所化の形 | (a) `FindActiveByDuplicateKey` に `duplicateKeyPredicates` を呼ばせるだけ ／ (b) 列の表（`duplicateKeyTerms`）から組み、列名の公開口を作る | (b)。§1.2-4 の「定数と結ぶ」には列名を取り出す口が要る。表から述語と列名の両方を作れば、2 つは構造上ずれない。**推測：関数名・型名（`DuplicateKeyColumns`・`duplicateKeyTerm`）は §9.2 の「推測で進めてよい」に当たる** |
| 新旧の比較の材料 | (a) SQL の文字列を比べる ／ (b) 同じ DB で引いた行集合を比べる | (b)。並び順だけ違う同値の SQL を偽陽性にしない。旧い組み立ては逐語の写しを内部テストに残した |
| VAL-C02 の id | (a) details だけに載せる ／ (b) 文言の `(id=N)` も残す | (b)。指示書 §4.4 が「文言は変えない」としている。文言を読む既存の読み手（CSV 取込の表示・利用者の目）を壊さない |
| セットプレイの details | (a) 409 に新しく組む ／ (b) 検証の issue の details をそのまま写す | (b)。キー名の正本は `setupsvc.DetailsKeyExistingSetupID` の 1 か所になり、handler はキーを知らない |
| コンボのリンクの文言 | (a) 新しい i18n キー ／ (b) 既存の `comboEditor.duplicateRealtimeLink`（「既存コンボの詳細を見る」） | (b)。同じ行き先へのリンクがすでにこの文言を持っている（`DuplicateRealtimeWarning`）。`DuplicateWarning` の既存の文言は直書きのまま残した（「文言を変えない」） |
| E2E の離脱 | (a) ガードが出たら任意で押す ／ (b) ガードが必ず出ることを主張する | (b)。入力中の画面から離れるので、ガードは決定的に出る。「リンクが入力を黙って捨てない」を固定する |

## 9. 否定形確認（指示書 §4.6）

撤回した前提は 2 つ。同じ前提で書かれた記述を走査し、直したもの・残したものを分けた。

- **「表記のキャッシュを書くのは読み出しなので updated_at を進めてよい」**
  - コード：`grep -rnE "updated_at.{0,40}(進め|更新)|(進め|更新).{0,20}updated_at" internal web/src web/e2e` は 13 件当たった。そのうちキャッシュに関わる 5 件は、すべてこのサブで書いた新しい記述だった。直したものは `repository/combo` の interface 注記 2 行・`cross_origin.go:20-21`・反転した固定テストの注記。古い前提の記述は残っていない
  - 文書：`docs/design/02-architecture.md:1224`・`03-data-model.md:529` は CHANGE-262 の原稿で直す。`followup-backlog.md` と過去の設計伝達レポート 3 本（M20-05・M22-03・M42-06）は歴史記録なので書き換えない
- **「重複キーの述語は 2 か所で同じに保たれている」**
  - `grep -rnE "2 か所|片方だけ" internal --include=*.go | grep -iE "dup|重複|述語"` は 5 件当たり、いずれも別の対の話だった。直したものは `repository.go` の「片方だけ直さないこと」2 か所・`duplicateKeySelectSQL` の「後から適用しないこと」・`duplicate_keys.go` の「2 つの WHERE ビルダ」と「1 バイトも変わらない」
  - 残したもの：`m37_07_starter_meaty_test.go:9-12` の「`FindActiveByDuplicateKey` から `starter_meaty = ?` を外すと…」。M37-07 の破壊確認の手順の記録であり、述語の置き場は変わったが手順の意味は変わらないため

## 10. 推測で進めた点

- 関数名・型名・テスト名（`DuplicateKeyColumns`・`duplicateKeyTerm(s)`・`AddErrorWithDetails`・`m45_03_*`）。指示書 §9.2 の範囲である。
- E2E のキャラに `e_honda` を選んだ。`grep` で、どの既存 spec も `"e_honda"` を使っていないことを確かめた。

## 11. Phase B〜D（レビュー・取り込み・記録）

- **Phase B**：fresh subagent（general-purpose・fork ではない）がレビューし、`docs/progress/m45-03-review.md` を作った。
- **Phase C**：指摘は高 4 / 中 3 / 低 3 ＝ 全 10 件。
  - 採用 7 件（高-1〜4・中-2・中-3・低-1）、不採用 3 件（中-1・低-2・低-3）。**「高」の不採用は 0 件**
  - 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」に書いた。取り込みのコミットは `031ddd8`
  - 再レビューの往復は 0 回（上限 2）
  - 高-4（セットプレイの重複のリンクで移った先にバナーが残る）は実際に起きていた。E2E で赤を見てから直した（§5.1 B5）
  - 中-1（リンクの行き先）は Plan で承認済みの設計判断として不採用にし、設計伝達レポート §3-1 に「設計卓が覆せる判断」として書いた。2026-10-04 の手動確認の手番で、開発者が `/setups/{id}` のまま渡すと再確認した
- **設計伝達レポート**：`docs/handover/design-reports/20261002-m45-03-design-exceptions.md`（§2 は 0 件。CHANGE-262 の原稿は §1・§6）。
- **Phase D**：`docs/progress/progress-log.md` の末尾へ索引行を追記した。追記後の `check-progress-log-index.sh` は EXIT=0（§6.1）。
- **停止規律**：未解消のまま止めた項目は無い。新しい followup 候補の 1 件（`combo-put-drops-other-users-tags`）は、設計伝達レポート §4-1 に原稿として置いた（`followup-backlog.md` は編集していない）。
