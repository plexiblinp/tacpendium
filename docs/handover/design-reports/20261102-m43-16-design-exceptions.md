# 設計伝達レポート（例外レポート） — `M43-16`（コンボのダメージの範囲 0〜99999 をサーバ ・CSV の取り込みにも揃える）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-02。`/ipf M43-16` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M43-16-combo-damage-range-all-paths.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m43-16`**（push 済み）。着手基点 `15d52a5`。実装 `ec068e2` ・検査の ALLOW 表 `c3ccaed` ・取り込み `c572288` ＋ 文書のコミット |
| 関連 | 完了報告 `docs/progress/M43-16-completion-report.md` ／ レビュー `docs/progress/m43-16-review.md` |
| レビュー集計 | **高 1 / 中 1 / 低 4 ＝ 全 6 件。採用 6（低-2 は一部採用）/ 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）** |
| CHANGE / マイグレ / 依存 | CHANGE 要（`DES-006` に `VAL-C19` ・CSV の値域 ・§11.3 の表。原稿は §6）／ マイグレ 0 ／ 新規依存 0 ／ `migrations/` ・`docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認 | 2026-11-02（対話）。§9.4-1 **(a) 仮登録にも当てる** ／ §9.4-2 **(a) 既存の範囲外のデータには何もしない** ／ §9.3-2（撤退条件に当たった＝materialize）**案 A＝止めて 400** ／ CSV のコード **`VAL-C19`（番号付き）**（4 点とも推奨案） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- **最重要は §1-1（`VAL-C19` の as-built と経路の表）と §1-2（確定反撃のパニッシュカウンター版の生成にも当てた＝撤退条件 §9.3-2 に当たった経路）。**
- **§2 の項目は無い。**
- **開発者の手動確認（§7.1-4）は 2026-11-02 に実施。すべて想定どおり**（CSV の 4 パターン ・編集画面の (a)〜(e)）。**違和感として本サブの差分の外の 1 件の報告があり、開発者が「課題として残す」を選んだ**（§4-4）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 `VAL-C19`（根拠＝`internal/service/validation/combo.go` の `validateC19DamageRange` ・`internal/service/combo/m43_16_damage_range_test.go`）

| 項目 | as-built |
|---|---|
| 規則 | `damage` が在るとき、0 以上 99999 以下の整数。範囲外は ERROR（保存しない） |
| 空（NULL） | 見ない（本登録の必須は `VAL-C15` のまま。`TestM4316_Create_EmptyDamage_IsNotC19` ・`TestM4316_UpdateMetadata_NullDamage_IsNotC19`） |
| 仮登録 | **当てる**（Plan §9.4-1 (a)。画面の zod が仮登録にも 0〜99999 を当てているのに揃えた） |
| `field` | `damage` |
| 文面（サーバ ・`ja`） | `ダメージは 0〜99999 の範囲である必要があります(現在: <値>)`（`TestM4316_Create_C19Message` が逐語で固定） |
| 文面（`en`） | `Damage must be between 0 and 99999 (current: <値>)`（`errors.valDetail.VAL-C19.current`）／ 値が取れないとき `Damage must be between 0 and 99999`（`errors.val.VAL-C19`） |
| HTTP | 400 `validation_failed` ＋ `details.validations.issues[]`（`code: "VAL-C19"` ・`severity: "error"` ・`field: "damage"`） |
| 値域の正本 | `internal/model/combo.go` の `MinComboDamage` ・`MaxComboDamage`。画面の写し＝`web/src/constants/combo-damage.ts`（一致は `internal/model/combo_damage_sync_test.go`） |

**適用する経路**（`combos.damage` を書くのは repo の `InsertCombo` と `UpdateMetadata` だけ＝`grep -rniE 'update combos|insert into combos' internal`）：

| 経路 | 検証の入口 | テスト |
|---|---|---|
| `POST /api/combos`（CSV の取り込みの確定も同じ `Create`） | `ValidateComboForCreate` | `TestM4316_Create_DamageBoundary` |
| `PUT /api/combos/:id`（識別キーを変える） | `ValidateComboForCreate` | `TestM4316_UpdateWithKeyChange_DamageBoundary` |
| `PATCH /api/combos/:id`（本登録のまま ／ 仮登録のまま） | `ValidateMetadataRanges` | `TestM4316_UpdateMetadata_DamageBoundary` |
| `PATCH /api/combos/:id` の昇格（仮登録 → 本登録） | `ValidateComboForCreate`（更新後の姿を見る） | `TestM4316_Promote_RejectsOutOfRangeDamage` |
| `POST /api/combos/{id}/materialize`（確定反撃のパニッシュカウンター版の生成） | `ValidateDamageRange`（新設。§1-2） | `TestM4316_Materialize_*` |

- 復元 ・ゴミ箱 ・採用 ・バックアップの復元は `damage` を書き換えない（範囲外の既存の行はそのまま残る＝§9.4-2 (a)）。
- ⇒ **`DES-006` §2.1 の表に `VAL-C19` の行を足してほしい**（規則 ・ERROR ・仮登録にも当てる ・適用する経路 ・`field` ・CHECK 制約は使わない）。**§2.2（仮登録）にも「`VAL-C19` は仮登録にも当てる」を 1 行**（`VAL-C09` の先例と同じ書き方）。**§6 の `VAL-C15` の注記（423 行付近）「範囲は `VAL-C04/C05/C10/C13` の持ち場」へ `C19` を足すこと**（`grep -n 'C04/C05/C10/C13' docs/design/06-validation.md` で 1 件。コードの同じ注記は本サブで直した）。

### §1-2 確定反撃のパニッシュカウンター版の生成にも当てた（撤退条件 §9.3-2 に当たった経路）

- 着手前、materialize は **`damage` をサーバが計算して書く**（基底 ＋ 始動技 ÷ 5。`internal/service/combo/materialize.go` の `materializeDamage`）のに、値域の検証を 1 つも通らなかった。⇒ 基底が上限の近く（例＝99999）なら生成物が 99999 を超え、基底が範囲外（CSV で入った負の値など）なら範囲外の生成物ができた。
- Plan で開発者が **案 A＝止めて 400** を選んだ（切り詰めない ・followup へ送らない）。生成物を組み立てた後 ・INSERT の前（tx の内側。`VAL-C15` と同じ位置）で `validation.ValidateDamageRange` を呼ぶ。エラーなら何も書かず 400 `validation_failed`（`VAL-C15` と同じ形）。**仮登録の生成物にも当てる**（⇒ 仮登録の基底からの生成でも 400 になりうる。着手前の materialize の 400 は本登録だけだった）。
- 画面（`web/src/features/punish/materializeError.ts`）は VAL コードで分岐しない作りのため、変更なしで理由のトーストが出る。
- ⇒ **`DES-002` §4.2 の `POST /api/combos/{id}/materialize` の行のエラー契約へ「400 `validation_failed`（`VAL-C19`。仮登録の生成物にも）」を足してほしい。** `DES-006` の `VAL-C19` の適用面にも materialize を書くこと。

### §1-3 CSV の取り込みの値域（`internal/service/comboio/csvcore/validate.go` ・`rules.go`）

| 項目 | as-built |
|---|---|
| 範囲 | `csvcore.DamageRange = IntRange{Min: model.MinComboDamage, Max: model.MaxComboDamage}` |
| コード ・重大度 | **`VAL-C19`**（番号付き。`VAL-C04` ・`VAL-C13` と同じ形。Plan で開発者が選んだ）・ERROR（行を取り込まない） |
| 文面 | `value <n> out of range [0, 99999]`。画面のプレビューは `comboImport.val.VAL-C19`＝「ダメージが範囲外です（{{row}}行目）」／ `Damage is out of range (row {{row}})` |
| 仮登録の行 | 当てる |
| 着手前 | 型だけを見ていた（`range=nil`）。負の値も 100000 も通った |

- ⇒ **`DES-006` §6（CSV の取り込み）の表へ `VAL-C19`（プレビュー ERROR ・確定 ERROR）を足してほしい。**

### §1-4 訳文（`DES-006` §11.3）

- `errors.val.VAL-C19`（`ja` は空文字＝サーバの文面 ・`en` は訳文）・`errors.valDetail.VAL-C19.current`（値は末尾の `(現在: <値>)` から取る＝`VAL-C13` と同じ `CURRENT_AT_END`。`web/src/lib/api-error-message.ts`）。
- ⇒ **`DES-006` §11.3 の M51-02a の表（`C04 ・C05 ・C10 ・C13` の行）へ `C19` を足してほしい。**

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 点 | 決定 | 根拠 |
|---|---|---|
| 仮登録にも範囲を当てるか（§9.4-1） | (a) 当てる | 画面の zod が仮登録にも当たっている（`schema.behavior.test.ts:60` の「仮登録 damage -1」がエラー） |
| 範囲外の値をすでに持つコンボ（§9.4-2） | (a) 何もしない | 次の保存で `VAL-C19` が止め、文面で直し方が分かる |
| materialize（§9.3-2 の撤退条件） | 案 A＝止めて 400 | §1-2 |
| CSV のコード | `VAL-C19` | CSV の先例（`VAL-C04` ・`VAL-C13`）が番号付き ・画面の訳文もコードで引く |

### §3-2 推測で進めた点（指示書 §9.2）

- `en` の訳文（§1-1 ・§1-3）・定数の名前（`MinComboDamage` ・`MaxComboDamage` ・`MIN_COMBO_DAMAGE` ・`MAX_COMBO_DAMAGE`）・テストの名前。
- 画面の定数のファイルを新設した（`web/src/constants/combo-damage.ts`）。`position.ts` と同じ「Go の定数の写し ＋ Go の同期テスト」の型。`check-enum-sync.sh` は文字列の列挙だけを見るため対象外。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 範囲外の既存データへの影響の見立て（指示書 §7.4 の要求）

- **既存の行は書き換えていない。** 範囲外の `damage` を持つコンボ（着手前に CSV の取り込みで負の値 ・100000 以上が入った行。API と画面からは入らない＝画面の zod が止めていた）は、そのまま一覧 ・詳細に出る。
- 止まるのは次のとき：(1) PATCH で `damage` を送る保存 ／ (2) 仮登録 → 本登録の昇格 ／ (3) 識別キーを変える PUT ／ (4) その行を基底にしたパニッシュカウンター版の生成（生成物が範囲外のとき）。
- **止まらないもの**：`damage` を送らない PATCH（例＝メモだけの更新。`ValidateMetadataRanges` は送られた欄だけを見る）。⇒ 範囲外の値は利用者が `damage` を直すまで残る。
- **数の見込み**：負のダメージは CSV の入力の誤りでしか入らず、少ない見込み（実 DB は作業ツリーに無く、測っていない）。

### §4-2 `check-code-doc-refs.sh` の ALLOW 表

- `VAL-C19` を理由付きで足した（`c3ccaed`。`DES-006` に行が無いため 37 件の「指す先が無い」で赤になった）。**`DES-006` に `VAL-C19` の行を足したら、この行を外すこと。**
- **あわせて**：`VAL-C17` ・`VAL-C18`（`M43-10`）の 2 行は、`DES-006` にすでに行がある（`grep -c 'VAL-C17\|VAL-C18' docs/design/06-validation.md` ＝ 3）のに ALLOW 表に残っている。外してよいかの確認を設計卓の手番で。
  - 登録の候補（新規）：スラッグ `code-doc-refs-allow-stale-val-c17-c18` ／ 何が起きるか＝ALLOW の行が不要なまま残り、将来 `DES-006` から行が消えても検査が黙る ／ 根拠＝`scripts/check-code-doc-refs.sh` の `ALLOW` 配列 ／ 割付の候補＝改善レーン（1 行の削除）。

### §4-3 レビューの低指摘の繰越

なし（全 6 件を採用。低-2 のうち「着手前の基準値を取り直す」だけは不採用＝着手後の全数が失敗 0 件で、比べて切り分ける失敗が無いため）。

### §4-4 編集画面の数値欄で `-` だけの入力が「未入力」として保存される（開発者の手動確認で報告。新規の followup の候補）

- **スラッグ（案）**：`combo-editor-number-badinput-saved-as-empty`
- **何が起きるか**：ダメージ欄に `-1` を貼り付けてから `1` を消し、欄に `-` だけを残して保存する。**本登録は止まる**（必須）が、**仮登録は欄に `-` が見えたまま、ダメージ空で保存される**。開発者の逐語＝「登録はできないが仮登録は出来る。これは問題に感じた。」
- **仕組み（コードを読んだ見立て。実機の保存値は未確認）**：欄は `<input type="number">`（`web/src/features/combo/components/ComboEditorBasicFields.tsx` の `combo-editor-damage`）。ブラウザは数として読めない中身を `value === ""`（`validity.badInput`）で渡し、`parseOptInt("")`（`ComboEditor.tsx` の末尾付近）が `null` を返す。⇒ 画面に見えている入力と保存される値が食い違うのに、何も言われない。
- **範囲**：同じ `parseOptInt` / `parseOptFloat` を通る数値欄すべてに同じ型がある見込み（`-` を打てる有利フレーム ・ドライブダメージで起きやすい。ダメージ欄はキーボードの `-` を止めているので貼り付けのときだけ）。
- **本サブとの関係**：差分の外（`git diff --stat 15d52a5 HEAD -- web/src/features/combo/components/ web/src/features/combo/numericInput.ts` は空）。着手前から同じ。指示書 §1.3 ・§9.1（画面の振る舞いを変えない）に従い直していない。
- **直し方の候補**：(A) `validity.badInput` の欄を入力エラーにして保存を止める（文面例＝「数値を入力してください」）／ (B) `-` だけの中身を欄から消して空へ戻す（見えている値と保存値を揃える）。どちらも画面の振る舞いの変更で、全数値欄に効く。
- **割付の候補**：画面の入力欄を扱うレーン（`M43` の後続、または i18n の `M51-02c` とは別の小サブ）。新規登録。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 15d52a5 -- migrations/ docs/design/ docs/handover/followup-backlog.md` は空。
- `web/src/features/combo/schema.behavior.test.ts`（`M53-08` の表）は差分なし。破壊確認 3 で定数をずらすとこの表が赤になる（完了報告 §4）。
- `internal/service/comboio/csvcore/testdata/` のゴールデンは差分なし（`damage` は 0 ・100 ・2400 ・空 ・`x`）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-006` §2.1：`VAL-C19` の行（§1-1）。ERROR ・仮登録にも当てる ・適用する経路 5 つ（materialize を含む）・`field` ・文面 ・CHECK 制約は使わない（§1）。
- [ ] `DES-006` §2.2：`VAL-C19` は仮登録にも当てる（1 行）。
- [ ] `DES-006` §6 の `VAL-C15` の注記（423 行付近）：「範囲は `VAL-C04/C05/C10/C13` の持ち場」→ `C19` を足す。
- [ ] `DES-006` §6：CSV の表へ `VAL-C19`（プレビュー ERROR ・確定 ERROR）。
- [ ] `DES-006` §11.3：M51-02a の表の `current` の行へ `C19`。
- [ ] `DES-002` §4.2（528 行付近の `POST /api/combos/{id}/materialize` の行）：エラー契約に `VAL-C19`（仮登録の生成物にも）。`POST` ・`PUT` ・`PATCH /api/combos` の 400 の列挙に `VAL-C19`（列挙している場合）。
- [ ] 反映したら `scripts/check-code-doc-refs.sh` の ALLOW 表から `VAL-C19` の行を外す（§4-2）。
- [ ] followup `combo-damage-upper-bound-unspecified` を閉じる（指示書 §10）。
- 番号は起票時に registry で採番。マイグレは作っていない。

---

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい**（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **値域の検証を足すときは、「値をサーバが計算して書く経路」も数える。** 入力を受け取る経路（POST ・PUT ・PATCH ・CSV）だけを数えると、サーバが既存の値から新しい値を作る経路（本件は materialize の「基底 ＋ 始動技 ÷ 5」）が抜ける。⇒ 経路の全数は「その列へ書く SQL」（`INSERT` ・`UPDATE … SET <列>`）の呼び元から引くと漏れない（playbook §4.79 の「受け取る側まで数える」の具体形）。
- **既存の検証の godoc ・ハンドラのコメントが「どの VAL が掛かるか」を列挙していると、新しい VAL を足したときに失効する**（本件のレビュー 高-1）。列挙を書く場所を減らすか、足すときに `grep -rn '<既存の VAL コード>' internal` で列挙の在りかを引く。
