# 設計伝達レポート（例外レポート） — `M45-03`（コンボの保存と検証）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-02。`/ipf M45-03` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M45-03-combo-save-and-validation.md` v1.0.0 |
| 実装コミット | ブランチ `claude/m45-03-work`。detached HEAD（`## HEAD (no branch)`）で始まったため、開発者の手順どおり `git branch` で作り、切り替えずにコミットごとに `git branch -f` で進めた。着手基点は `ffe92bd`。コミットは `4d3d589` updated_at ／ `34a105c` 出所 ／ `8933321` 重複キーの 1 か所化 ／ `c982cb5` 整理 ／ `5e0f37f` 重複の details（Go）／ `45d87cb` リンク（web）／ `cc6f4ca` E2E ／ `5b8a991` コメント ／ `031ddd8` レビュー取り込み。ほかに完了報告とレビュー報告のコミットがある。本レポートと同じ手番で push する |
| 関連 | 完了報告 `docs/progress/M45-03-completion-report.md` ／ レビュー `docs/progress/m45-03-review.md` |
| レビュー集計 | 高 4 / 中 3 / 低 3 ＝ 全 10 件。採用 7 / 不採用 3（中-1・低-2・低-3）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番は 0（`CHANGE-262` は指示書の起票済み番号。原稿は本書 §6）／ マイグレ 0 本 ／ 新規依存 0 件 ／ スキーマの変更 0 ／ `docs/design/`・`followup-backlog.md` の差分 0 |
| API・画面 | **変わる**。重複の応答 2 経路に details を足した。画面には重複からのリンクを足した（§1-3） |
| Plan の承認 | 2026-10-02。§9.4-1＝「issue.details＋セットプレイ」／ §9.4-2＝「(b) 設計書を VAL-RANGE へ（推奨）」／ §9.4-3＝「(a) 変えない（推奨）」／ §3.3-3＝「出所だけ（推奨）」 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- 最重要は §1-1（`updated_at` の as-built が DES-002・DES-003 の記述と逆になった）と §1-3（API の応答 2 経路の形）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 表記のキャッシュの書き込みは `updated_at` を進めない（DES-002 §6.4・DES-003 §3.4）

| 面 | as-built |
|---|---|
| combos・setups の非 tx 版 `UpdateRecipeCache` | `UPDATE … SET recipe_cache = ? WHERE id = ?`。**updated_at も version も進めない**（`internal/repository/combo/repository.go` と `internal/repository/setup/repository.go` の `UpdateRecipeCache`） |
| tx 版・無効化 | 従来どおり、どちらも進めない |
| 楽観排他 | 従来どおり `version` だけを見る（変更なし）。キャッシュ更新の前に取った版で今も更新できる（`TestRepository_UpdateRecipeCache_DoesNotBumpVersionOrUpdatedAt` の後段） |
| 利用者に見える変化 | `GET /api/combos/:id/recipe` がキャッシュを取りこぼしても、一覧の `sort=updated_at`（画面の既定・最近のコンボ 3 件）で順位が上がらなくなった |

⇒ 次の 3 か所の記述を改めてほしい。

- **DES-002 §6.4 :1222-1226**：「非 tx 版（`UpdateRecipeCache`）は `updated_at` を進める」を「6 経路とも `updated_at` も `version` も進めない（M45-03）」へ
- **DES-003 §3.4 :529**：「`recipe_cache` の更新は `updated_at` を進めることがある」を同じ内容へ。:530 の「`updated_at` で競合を判定してはならない」は残す。判定の材料が `version` だけであることは変わらない
- **DES-002 §8.2** の歯止め（あれば）：`cross_origin.go` の「GET で書く例外」の注記も「recipe_cache だけを書く」に直してある

### §1-2 キーが変わる更新（PUT）は出所を引き継ぐ（DES-002 §4.2 の PUT の行・DES-003 §3.4）

- `UpdateWithKeyChange` は、版の検査を兼ねる論理削除の**後に**、同じ tx の中で旧行を読む（`FindByIDAllowDeletedTx`）。そして `materialized_from_combo_id` を新行へ写す（`internal/service/combo/service.go` の「1-b」）
- **引き継がないもの**（開発者の決定＝出所だけ）
  - `baseline_version`：新行の INSERT で `COALESCE(?, current_data_version)` により、現在のデータの版へ振り直される
  - `created_at`：現在の時刻になる
  - どちらも M45-03 以前からの as-built である

⇒ **DES-002 §4.2 の PUT の行**の副作用に、次の 2 つを足してほしい。

- 「旧行の `materialized_from_combo_id` を新行へ引き継ぐ（M45-03）」
- 「`baseline_version`・`created_at` は引き継がない（新行の値になる）」

**DES-003 §3.4 の `materialized_from_combo_id`** の行にも「PUT で新行へ引き継ぐ」を足してほしい。

### §1-3 重複の応答に既存の id を載せる（DES-002 §4.2・§4.3、DES-006 §11.2）

**応答の実 DTO**（`json.MarshalIndent` の出力。値は例）

`POST /api/combos`・`PUT /api/combos/{id}`・`PATCH /api/combos/{id}`（昇格時）・materialize の重複＝400：

```json
{
  "error": {
    "code": "validation_failed",
    "message": "バリデーションエラーがあります",
    "details": {
      "validations": {
        "issues": [
          {
            "code": "VAL-C02",
            "severity": "error",
            "message": "同一キャラ・同一レシピ・同一状況のコンボが既に存在します(id=42)",
            "details": {
              "existingComboId": 42
            }
          }
        ]
      }
    }
  }
}
```

`POST /api/combos/{comboId}/setups`・`PATCH /api/setups/{id}` の重複（VAL-S04）＝409：

```json
{
  "error": {
    "code": "duplicate_setup",
    "message": "同一レシピのセットプレイが既にこのコンボに紐付いています",
    "details": {
      "existingSetupId": 77
    }
  }
}
```

**エラー契約**：ステータス・コード・文言は変えていない（VAL-C02＝400 `validation_failed`、VAL-S04＝409 `duplicate_setup`）。足したのは `details` のキー 1 つずつである。

**母集団**：`existingComboId` は、VAL-C02 が当てた最初の候補の id である。候補は生きている本登録で、同じキーかつ同じ recipe_hash のもの。`existingSetupId` は `FindDuplicateInCombo` の結果である（同じ親コンボ配下・同じキャラ・同じ recipe_hash・自分を除く）。PATCH で親が複数あるときは、最初に当たった親のものになる。

**持たせなかった分岐**

- 重複の判定そのものに失敗したとき（`重複判定に失敗しました: …` の VAL-C02）は details を載せない（id が無い）
- `POST /api/combos/check-duplicate` と CSV 取込の `duplicateComboId` は変えていない（もともと id を持つ）
- 画面は id が無ければリンクを出さない

**画面**

- `DuplicateWarning`（コンボの重複のダイアログ）は「既存コンボの詳細を見る」→ `/combos/{id}`。i18n は既存の `comboEditor.duplicateRealtimeLink` を流用した
- セットプレイ編集の重複バナーは「既存のセットプレイを開く」→ `/setups/{id}`（新キー `conflict.duplicateSetupLink`）
- 文言は変えていない。入力中なので、リンクで離れるときは離脱ガードが必ず挟まる（E2E で固定）

⇒ 次の記述を改めてほしい。

- **DES-002 §4.2** の重複の行（:319 付近）と、`duplicate_setup` の行に details のキーを足す
- **DES-002 §4.3 規則 3**（:800 付近）の「2 段入れ子を設定する経路は無い」を「VAL-C02 の 1 経路だけが設定する（M45-03）」へ
- **DES-002 :678・:727** の旧い例示（`existing_combo_id`・409）が現行と食い違っている。今回の形へ揃えるか、例示であることを明記してほしい
- **DES-006 §11.2 :594** の「`POST /api/combos` の経路では未実装である」は、実装済みになった

### §1-4 VAL-RANGE を正とする（DES-006 VAL-C16 の行・:67・:8・:57）

- 開発者の決定は (b)。コードは `VAL-RANGE` のままである（`validation.CodePositionMassRange`、`csvcore/validate.go`）。
- ⇒ **DES-006 :53 の VAL-C16 の行**：
  - 検証コードを `VAL-RANGE` とする（番号付きの VAL-Cxx を持たない記述的コード）
  - 「`VAL-C16` への置き換えは followup `val-range-code-not-numbered`」の注記を「置き換えない（M45-03 の開発者の決定）」へ
  - 行の ID 欄をどう扱うか（欠番にする／VAL-RANGE を ID 欄に書く）は設計卓の判断に委ねる
- **DES-006 :67**（サービス層は採番された VAL-Cxx を使う。例に VAL-C16）、および :8・:57 の参照も揃えてほしい。
- **DES-002 :337・:350**、**DES-005 :867** も VAL-C16 に言及している（`grep -rn "VAL-C16" docs/design` で拾える）。

### §1-5 VAL-C13 は PATCH でも実行する（DES-006 :51）

- コードは変えていない。`PATCH /api/combos/{id}` の非昇格の経路で `ValidateMetadataRanges` が C04・C05・**C13**・C10・位置マス数を実行する（`internal/service/combo/service.go` の `!promoting` 分岐 → `validation/combo.go` `ValidateMetadataRanges`）
- ⇒ **DES-006 :51** の「PATCH の単純更新では非実行」を「PATCH でも実行する（値が送られた欄だけ）」へ改めてほしい
- **:43 の VAL-C04 にも同じ文言**（「PATCH 単純更新は非実行」）がある。実装は C04・C05 も PATCH で実行しているので、同じく直す対象である

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-1 応答の形 | issue.details。セットプレイ（409）にも足す |
| §9.4-2 検証コード | (b) 設計書を VAL-RANGE へ |
| §9.4-3 書き出しの上限 | (a) 変えない（コメント 5 か所だけ直した） |
| §3.3-3 PUT で引き継ぐ列 | 出所だけ |
| セットプレイのリンクの行き先 | `/setups/{id}`（編集画面）。Plan の決定表に明記して承認を得た。2026-10-04 の手動確認の手番で、開発者が `/setups/{id}` のまま渡すと再確認した |

**★設計卓が覆せる判断（レビュー中-1・不採用）**：レビュアーは、セットプレイの行き先を「親コンボの詳細」にすべきではないかと問うた。根拠に挙げたのは `SetupEditorPage.tsx:403-404` の規則（セットプレイの「詳細」は親コンボの詳細画面）である。製造が `/setups/{id}` のままにした理由は次の 2 つ。

- その規則は M23-09 の「復元した後」に限ったものである
- DES-006 :130 は、重複のリンクを「既存のものを編集する選択肢」として求めている。セットプレイでそれができるのは編集画面だけである

親コンボの詳細へ変えるなら、`SetupEditorPage.tsx` のリンク 1 か所と E2E の期待値の差し替えで済む。

2026-10-04、開発者はこの問いを示されたうえで「`/setups/{id}` のまま設計卓へ渡す」と再確認した。設計卓が覆せることは変わらない。

### 3-2 推測で進めた点

- 名前（`DuplicateKeyColumns`・`duplicateKeyTerm(s)`・`AddErrorWithDetails`・`DetailsKeyExistingComboID`・`DetailsKeyExistingSetupID`）。指示書 §9.2 の範囲である。
- E2E は `e_honda` を使う。どの既存 spec も使っていないことを `grep` で確かめた。並行実行で判定キーを取り合わないためである。

## §4 設計担当が未把握の残課題・申し送り

### 4-1（新規登録の候補）`combo-put-drops-other-users-tags`

| 欄 | 内容 |
|---|---|
| 何が起きるか | PUT（`UpdateWithKeyChange`）では、新行に付くタグが要求した利用者の `TagIDs` だけになる。他の利用者が旧行に付けたタグは、論理削除された旧行に残り、新行へ移らない |
| 根拠 | `internal/service/combo/service.go` の `UpdateWithKeyChange`（`ReplaceTagAssociations` は入力が空でないときだけ呼ばれる）・`internal/repository/combo/repository.go` `ReplaceTagAssociations`（`tag_id IN (SELECT id FROM tags WHERE user_id = ?)` で絞る） |
| 再現条件 | 利用者 A・B がそれぞれタグを付けたコンボを、A が PUT でキー変更 → B のタグが新行に無い。**再現テストは書いていない**（範囲外。コード読みの観測） |
| 割付の候補 | M45 の後続、またはタグの多利用者まわりのサブ。M45-03 の範囲（§1.3）には入らない |
| 新規か更新か | 新規 |

### 4-2（設計卓の作業）`docs/design/testid-convention.md` へ 2 件を追記

- `/add_e2e_spec` は一覧への追記を求めているが、指示書 §2.2 が `docs/design/` を触らないとしているため、製造は追記していない
- 追記してほしいのは `duplicate-warning-existing-link`（`DuplicateWarning.tsx`）と `setup-editor-duplicate-setup-link`（`SetupEditorPage.tsx`）

### 4-3 followup の該当行（設計卓が閉じる）

M45-03 で直した行は次のとおり。

- `recipe-get-bumps-updated-at`
- `materialize-origin-lost-on-put`
- `combo-duplicate-key-predicates-duplicated`
- `duplicate-key-constant-is-not-wired`
- `find-by-id-allow-deleted-tx-redundant-err-check`
- `combo-deps-adapter-stale-comment`
- `duplicate-warning-lacks-link-to-existing-combo`
- `export-limit-comment-stale-in-code`

次の 3 行は CHANGE-262 の反映で閉じる見込みである。

- `val-range-code-not-numbered`：コードは不変。設計書を揃える
- `des006-valc13-patch-note-mismatch`
- `csv-export-import-limit-asymmetry`：部分。上限は変えないと決まり、コメントは直した。非対称そのものは CHANGE-211 の決定のまま残る

### 4-4 レビュー低指摘の繰越

- 低-2（確定前昇格の経路のリンクの専用テストが無い）：不採用。描画は `DuplicateWarning.test.tsx` が見ている
- 低-3（E2E のキャラの占有が暗黙の前提）：不採用。spec の冒頭に明記した。機械で守るなら「E2E のキャラ占有の台帳」が要るが、本サブの範囲外である

### 4-5 派生資料

`code-facts.md` に新しい公開シンボル（`DuplicateKeyColumns`・`AddErrorWithDetails`・`DetailsKeyExisting*`）が増えた。`check-derived-docs` は着手前から陳腐化の疑いを出している（2026-09-26）。再生成は設計卓の手番に残した。

## §5 参考（触れていない＝不変の証跡）

- 重複の判定の結果：`TestFindActiveByDuplicateKey_SameRowsAsLegacyPredicate`（64 キー×192 行で新旧の行集合が一致）・`TestDuplicateKeyPredicates_SameAsLegacy`（WHERE 句と引数が逐語一致）
- 書き出しの上限の値：`internal/service/comboio/csvcore/rules.go` は無変更（`git diff ffe92bd -- internal/service/comboio/csvcore/rules.go` は空）
- VAL-C13 のコード：`internal/service/combo/service.go` の `!promoting` 分岐は無変更
- `docs/design/`・`docs/handover/followup-backlog.md`・`go.mod`・`web/package.json`・`migrations/`：`git diff --stat ffe92bd --` で空
- E2E の全数：458 本が通った（基準値 456 本 ＋ 本サブの 2 本）

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

`CHANGE-262`（起票済みの番号。本書 §1 の原稿をまとめたもの）

- [ ] DES-002 §6.4 :1222-1226 ／ DES-003 §3.4 :529：recipe_cache の 6 経路はどれも `updated_at` を進めない（§1-1）
- [ ] DES-002 §4.2 の PUT の行 ／ DES-003 §3.4 の `materialized_from_combo_id`：出所を引き継ぐ。`baseline_version`・`created_at` は振り直す（§1-2）
- [ ] DES-002 §4.2 の重複の 2 行 ／ §4.3 規則 3 ／ :678・:727 の例示：`details.existingComboId`・`details.existingSetupId`（§1-3）
- [ ] DES-006 §11.2 :594：リンクは実装済み（§1-3）
- [ ] DES-006 :53・:67・:8・:57 ／ DES-002 :337・:350 ／ DES-005 :867：VAL-C16 → VAL-RANGE（§1-4）
- [ ] DES-006 :51（VAL-C13）・:43（VAL-C04）：PATCH でも実行する（§1-5）
- [ ] `testid-convention.md` に 2 件（§4-2）

マイグレの新規作成は無い。番号は起票時に registry で確かめること（本サブは新しい番号を払い出していない）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい。宛先は設計担当による retrospective-log へのバッチ反映である。

- **同じ部品を 2 つのルートが同じ位置に描くと、片方からもう片方へのリンクで移っても再マウントされず、`useState` の「拒否の表示」が移った先に残る。** リンクを足したサブは、移った後の画面を E2E で見ることで機構化できる（M45-03 レビュー高-4。`toHaveCount(0)` を足して赤を確かめた）。
- **godoc の後半だけを直すと、前半が古い主張のまま残って同じ段落の中で矛盾する。** 否定形確認の `grep` は、直した行ではなく撤回した主張の言い回しで引くこと（M45-03 レビュー高-2・高-3）。
