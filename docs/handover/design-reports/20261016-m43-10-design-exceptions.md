# M43-10 設計伝達レポート（例外のみ）——確定反撃の採用を、タブと一致するパニッシュカウンター版だけに限る

| 項目 | 内容 |
|---|---|
| 源泉 | 完了報告 `docs/progress/M43-10-completion-report.md` ／ レビュー `docs/progress/m43-10-review.md` ／ 指示書 v2.0.0（開発者から平文で受け取った。repo の指示書は v1.0.0 のまま＝§4-3） |
| ブランチ ・着手基点 | `claude/m43-10` ／ `fb31d38` |
| 作成日 | 2026-10-16 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。

- **最重要は §1-1（採用の API の契約）と §4-1（DI-PC のコンボを採用する手段が無くなった＝開発者の決定で設計卓の課題）。**
- **§2 は 1 件**（無いコンボを 404 にした）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 `POST /api/combo-punishes`（採用）——DES-002 §4.2

**要求は不変**（`{comboId, opponentMoveId, note?}`）。**採用の正の表（`combo_punishes`）の列も不変。**

**判定**: 生きているコンボの `hit_type` が `punish_counter` ／ `just_parry_punish_counter` のどちらか（`model.AdoptablePunishHitTypes()`。値は `model.PunishHitTypeForGuardType` から引く）のときだけ書く。

- 判定と書き込みは **1 文**（`internal/repository/punish/queries.go` の `addPunishIfHitTypeInSQL`）:

  ```sql
  INSERT INTO combo_punishes (combo_id, opponent_move_id, note)
  SELECT c.id, ?, ? FROM combos c
  WHERE c.id = ? AND c.deleted_at IS NULL AND c.hit_type IN (?, ?)
  ON CONFLICT (combo_id, opponent_move_id)
  DO UPDATE SET note = excluded.note, updated_at = datetime('now')
  ```

- 書けなかったときだけ、理由を見分けるために `hit_type` を引き直す（`GetLiveComboHitType`）。

**エラー契約（全行）**:

| 状況 | ステータス | コード |
|---|---|---|
| 書けた（新規 ・既存の行の note 更新） | 204 | — |
| `comboId` ／ `opponentMoveId` が正の整数でない | 400 | `invalid_id`（不変） |
| 本文が JSON でない | 400 | `invalid_body`（不変） |
| **コンボの `hit_type` がパニッシュカウンター版でない**（normal ・counter ・`drive_impact_punish_counter` ・壁やられ 2 種 ・stun ・NULL） | **400** | **`validation_failed`（issues に VAL-C17）** |
| **コンボが無い ・論理削除済み** | **404** | **`not_found`「コンボが見つかりません」**（**着手前は FK 違反の 500**＝§2-1） |
| その他の DB の失敗 | 500 | `internal_error`（不変） |

**400 の応答の実 DTO**（`json.MarshalIndent(model.NewValidationFailedError(…))` の出力）:

```json
{
  "error": {
    "code": "validation_failed",
    "message": "バリデーションエラーがあります",
    "details": {
      "validations": {
        "issues": [
          {
            "code": "VAL-C17",
            "severity": "error",
            "field": "hitType",
            "message": "確定反撃に採用できるのはパニッシュカウンター版のコンボだけです。パニッシュカウンター版を作ってから採用してください"
          }
        ]
      }
    }
  }
}
```

- **持たせなかった分岐**:
  - タブ（ガード種別）は要求に無く、判定はタブを見ない。PC 2 値のどちらでも採用できる。採用がどのタブに出るかは、従来どおり `hit_type` で決まる。
  - `DELETE /api/combo-punishes`（採用の解除）は変えていない。既存の通常版の採用も外せる。
- ⇒ **DES-002 §4.2 の `/api/combo-punishes` の行に、判定・400（VAL-C17）・404 を足してほしい。**

### §1-2 `PUT /api/combos/:id`（区分の変更）——DES-002 §4.2 ／ DES-006

- **判定**（`internal/service/combo/update_with_key_change.go` の `checkAdoptedHitTypeChangeTx`）: **採用あり かつ `hit_type` が変わる かつ 新しい値がパニッシュカウンター版でない** なら、400 `validation_failed`（issues に VAL-C18 ・field `hitType`）を返す。
  - 判定の位置は検証（`ValidateComboForCreate`）の直後、旧行の論理削除より前である。旧行・採用は何も変えない。
  - tx の中で、旧行の `hit_type` と採用の有無（`EXISTS`）を 1 クエリで引く。
- **400 の実 DTO**: §1-1 と同じ形で、code が `VAL-C18`、message が「確定反撃に採用されています。採用を外してから区分を変えてください」。
- **通すもの**:
  - PC 版どうしの変更（`punish_counter` ⇄ `just_parry_punish_counter`）＝§9.4-2 (a)。採用は新しい行へ付け替わり、別のタブへ移る。
  - 採用の無いコンボ。
  - **既存の通常版の採用を持つコンボを、区分を変えずに編集する保存**（レシピの修正等）。区分の分からない採用が新しく生まれないため。
- **`hit_type` を変える経路は PUT だけ**（実査）。
  - PATCH（`UpdateMetadata`）は `hit_type` を持たない。仮登録の本登録化も PATCH である。
  - CSV の取込は挿入だけ、ゴミ箱の復元は `deleted_at` だけを戻す。バックアップの復元は DB の丸ごとの入れ替え、debug は `baseline_version` だけを書く。一括の編集は存在しない。
- ⇒ **DES-002 §4.2 の `PUT /api/combos/:id` の行に VAL-C18 を、DES-006 に VAL-C17 / C18 の 2 行を足してほしい。**

### §1-3 VAL コード（**仮の番号**。設計卓が受理の手番で確定する）

| コード | 定数（`internal/service/validation/combo.go`） | 適用 | 文言 |
|---|---|---|---|
| VAL-C17 | `CodeC17PunishAdoptRequiresPC` | `POST /api/combo-punishes` | 「確定反撃に採用できるのはパニッシュカウンター版のコンボだけです。パニッシュカウンター版を作ってから採用してください」 |
| VAL-C18 | `CodeC18AdoptedHitTypeChange` | `PUT /api/combos/:id` | 「確定反撃に採用されています。採用を外してから区分を変えてください」 |

- C16 は欠番（`VAL-RANGE` へ揃えた番号）のため、C17 から採った。
- **番号を変えるなら**、Go の定数 2 つと `scripts/check-code-doc-refs.sh` の ALLOW 表 2 行を直す。フロントは VAL コードの文字列を持たない（サーバの message をそのまま出す）。

### §1-4 採用の経路の全数と判定（§3.3-3）

| 経路 | 判定 |
|---|---|
| 探す画面の「確定反撃に採用」 | API の VAL-C17。画面はタブの PC 版の行にしかボタンを出さない（§1-5） |
| 「登録して採用」（手動レーン） | 画面がコンボを作る前に止める（§1-6）。API の VAL-C17 も通る |
| materialize の `InsertPunish`（`materialize.go:397`）・`InsertPunishIfAbsent`（`:211`） | 判定を通らない（repo を直接呼ぶ）。書くのはタブの PC 版の行だけである（生成した PC 版 ／ FR301 で同じ `hit_type` で探した既存） |
| `MovePunishReferences`（PUT の付け替え） | 付け替え先が PC 版でないことはありえた（PC → 通常の PUT）。⇒ VAL-C18 で塞いだ |
| CSV | `combo_punishes` を扱わない |
| debug の `POST /api/debug/combo-punishes/legacy` | 判定を通らない。E2E の準備専用で、**本番ビルドには無い**（`routes_noop.go`。`go list ./internal/api/debug/` の非 debug ビルドは `doc.go routes_noop.go` だけ） |

### §1-5 探す画面のボタン（DES-005 §5.20）——§4.1 の表の as-built

判定は純粋関数 `punishAdoptButton(hitType, guardType, adopted)`（`web/src/constants/punish.ts`）が持つ。

| 今のタブで見たコンボ | 出すもの |
|---|---|
| タブの PC 版 ・未採用 | 「確定反撃に採用」 |
| タブの PC 版 ・採用済み | 「確定反撃に採用済み」（押すと外す） |
| PC 版でない ・タブの PC 版がまだ無い | 「パニッシュカウンター版を作る（<タブ>）」だけ |
| PC 版でない ・タブの PC 版がある（基底） | 「変換済み」に畳まれ、「PC 版を作成済み」の表示だけ。**採用は PC 版の行で行う**（PC 版は始動技を基底から写すため、同じ始動技の下に自分の行として並び、その行に採用のボタンがある。開発者の回答＝基底の行には出さない。API の追加なし） |
| PC 版でない ・採用済み（既存の行） | 「確定反撃に採用済み（通常版）」（押すと外す）と、未変換なら「パニッシュカウンター版を作る（<タブ>）」 |
| もう一方のタブの PC 版 | 未採用ならボタン無し（変換ももともと出ない）。採用済みなら「確定反撃に採用済み（ガード）」／「（ジャストパリィ）」で外せる |
| `drive_impact_punish_counter` | 未採用ならボタン無し。採用済みなら「（通常版）」で外せる（§4-1） |

- **もう一方のタブの PC 版はツリーに出る**（`punishfinder.Scan` は始動技だけで付け、`hit_type` で絞らない）。
- 採用の失敗は、理由つきのトースト（`adoptErrorMessage`）で出す。着手前は黙って捨てていた。
- ⇒ **DES-005 §5.20 の採用の行（:2283 付近）と §5.20 の「変換済み」の注記に、上の表を足してほしい。**

### §1-6 「登録して採用」の判定の置き場（§3.3-4）——DES-005 §5.20

- 保存の後に採用する条件を、`ComboEditor` の `adoptsAfterCreate`（`opponentMoveId` と検索キャラが state に在る）の 1 つにまとめた。次の 3 つが同じ条件を見る:
  - 保存前の判定
  - 採用の呼び出し（`runCreate` の `onSuccess`）
  - 保存後のトースト
- 区分がパニッシュカウンター版でなければ、**コンボを作る前に** `hitType` 欄のエラー（「確定反撃に採用できるのはパニッシュカウンター版のコンボだけです。区分をパニッシュカウンターにしてから保存してください」）で止める。
- 遷移の state の区分は、PC 版の 2 値だけを受ける（`parsePunishHitType`）。それ以外はプリフィルもロックもしない。

### §1-7 マイリスト（DES-005 §5.21）

**振る舞いは不変**（§9.4-1 (a)）。

- 第 3 セクション（区分を判定できない反撃）には、M43-10 より前に作られた既存の行だけが残る。新しくは増えない。
- ⇒ **DES-005 §5.21（:2340 付近）・DES-003 §3.15 に「新しくは増えない」旨を足してほしい**（§6）。

### §1-8 既存の通常版の採用の件数（§3.3-6）

**0 件**（開発者の確認 2026-10-17）。手動確認 4 で既存の通常版の採用が見つからなかったことを根拠とする（SQL での計数はしていない）。⇒ §9.4-1 の問いは、開発者の DB では実質なくなった。

---

## §2 契約・設計に反する独自判断

- **§2-1 無いコンボへの採用を 404 にした**——着手前の `POST /api/combo-punishes` は、無い `comboId` を FK 違反の 500 で返していた（DES-002 は 404 を定めていない）。判定のために `hit_type` を引く以上、不在は判定の副産物として分かるため、404 `not_found` にした（`internal/api/punish/handler.go` の `CreatePunish`。テスト `TestM4310_CreatePunish_404_ComboNotFound`）。**受理なら DES-002 §4.2 へ 404 の行を足す。却下なら 500 へ戻す。**

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 問い | 回答 |
|---|---|
| §9.4-1 既存の通常版の採用の行 | (a) 今のまま両タブに出す |
| §9.4-2 採用済みのコンボの区分を PC 系どうしで変える保存 | (a) 許す |
| §3.3-2 PC 版がすでにあるときの採用のボタン | 基底の行には出さない（PC 版の行のボタンで足りる） |
| E2E の準備（既存の通常版の採用を API で作れなくなる） | debug 用の準備 API を足す（`POST /api/debug/combo-punishes/legacy`） |
| v1.0.0（`guard_type` 列）の扱い | Plan 段で保留 → 設計卓へ打診 → v2.0.0（`D-1155`） |

### 3-2 推測で進めた点

- **VAL コードの番号**（C17 / C18）と文言（指示書 §9.2 の推測許容）。
- **VAL-C18 の条件に「`hit_type` が変わる」を入れた**——指示書 §1.2-3 は「変える保存」を対象にしている。入れないと、既存の通常版の採用を持つコンボのレシピの修正まで止まる。
- **`AddPunish` は署名を変えず、型付きのエラー（`*AdoptRejectedError`）で返した**（既存の `move.ValidationError` 等の先例）。
- **VAL-C18 の判定は repo に足さず、tx の SQL をサービスで引いた**（同じファイルの `softDeleteOldForKeyChangeTx` の形）。

---

## §4 設計担当が未把握の残課題・申し送り

- **§4-1 ★DI-PC のコンボは、確定反撃に入れる手段が無くなった（開発者の決定 2026-10-17＝設計卓の課題として挙げる。本サブのスコープ外）**——`drive_impact_punish_counter` はどちらのタブにも属さない（`punishlist` の `punishHitTypes` に無い）。
  - 着手前は、採用すると「区分を判定できない反撃」に出ていた。M43-10 以降は採用の API が VAL-C17 で拒否する。
  - 変換ももともとできない（`PUNISH_COUNTER_HIT_TYPES` ・`ErrMaterializeIneligibleHitType`）。
  - 指示書 §1.2-2 の値の指定（PC 2 値）どおりではある。しかし §1.1 の見立て「変換で PC 版を作れないコンボは無い」は、DI-PC について成り立たない。
  - **開発者の見立て（2026-10-17・要旨）**: 「パニッシュカウンター（インパクトジャストパリィ反撃）がまず区分として抜けている。パニッシュカウンターの場合のみ、インパクト用のヒット種別になるようにしたい」。
  - ⇒ 確定反撃の区分（タブ）に、インパクトをジャストパリィした後の反撃が無い。インパクト用のヒット種別は、その区分でパニッシュカウンターのときだけ使う形にしたい、という趣旨と読んだ（**読み違いがあれば開発者へ確かめること**）。
  - DI-PC の扱い（どのタブに置くか ・始動技の制約）は、M27-01 が「別サブの判断」として残した事項でもある（`web/src/constants/punish.ts` の `PUNISH_COUNTER_HIT_TYPES` の注記）。
  - **followup の原稿（新規登録）**:
    - スラッグ: `di-punish-counter-not-adoptable`
    - 何が起きるか: DI-PC のコンボを確定反撃に採用 ・変換できない。確定反撃の区分に「インパクトジャストパリィ反撃」が無い
    - 根拠: `internal/model/punish.go` の `AdoptablePunishHitTypes` ／ `PunishHitTypeForGuardType`（タブは block ・just_parry の 2 つだけ）、テスト `TestM4310_AddPunish_OnlyPunishCounterVersions/drive_impact_punish_counter…`
    - 割付の候補: 確定反撃の区分（タブ）に「インパクトジャストパリィ反撃」を足し、その区分のパニッシュカウンターだけを `drive_impact_punish_counter` とするサブ（M27-01 の持ち越しを含む）。採用の判定（`AdoptablePunishHitTypes`）・変換 ・マイリストのタブ分けがその区分を知るようにする
- **§4-2 VAL-C17 / C18 の ALLOW 表**——`scripts/check-code-doc-refs.sh` の ALLOW 表に、理由付きで 2 行足した。**DES-006 に行を足す手番で、この 2 行を外すこと。**
- **§4-3 指示書 v2.0.0 の置き場所**——repo の `docs/instructions/M43-10-punish-adoption-guard-type.md` とチェックリストは v1.0.0 のままである。本サブは書き換えていない。**v2.0.0 を repo へ入れること。**
- **§4-4 画面の文言の「PC」**——本サブで足した文言は「パニッシュカウンター」と書いた。以前からある「PC 版を作成済み」（探す画面）・「PC 版に置き換える」（マイリスト）は略称のままである（開発者の質問への回答・2026-10-16）。揃えるかは別の判断である。
- **§4-5 開発者の手動確認**——2026-10-17 に完了。1 ・2 ・3 ・5 は OK。4（既存の通常版の採用の見え方）は実データが無く、自動テストで代替した（E2E `m18-03a` / `03b` / `03c` / `m43-09` と `PunishTree.test.tsx`）。§3.3-6 の件数は 0 件。
- **§4-6 `code-facts.md`（派生）**——debug のルートの表へ `POST /api/debug/combo-punishes/legacy` が入るのは、次の再生成のとき。
- **§4-7 レビューの低指摘の繰越（不採用 2 件）**:
  - 低-1: PUT の VAL-C18 の 400 を確かめるハンドラのテストが無い（汎用の経路を通るだけ）。
  - 低-2: 古い `version` で区分を変えた PUT は、409 ではなく 400（VAL-C18）になる（データは壊れない）。
- **§4-8 リリースノートの原稿（1 行）**:
  > 確定反撃に採用できるのは、タブと一致するパニッシュカウンター版のコンボだけになりました。通常版のコンボは「パニッシュカウンター版を作る」で作ると、そのまま採用されます（これまでに採用した通常版はそのまま残り、変換や解除ができます）。
- **§4-9 要望: 探す画面で、もう一方のタブのパニッシュカウンター版の行が何も押せない**（開発者の手動確認 2026-10-17）——ガードのタブのジャストパリィ版、ジャストパリィのタブのガード版の行は、ツリーに出るのに押せるものが無く、不自然である。
  - **followup の原稿（新規登録）**:
    - スラッグ: `punish-search-other-tab-pc-row-inert`
    - 何が起きるか: もう一方のタブの PC 版の行に、採用 ・変換のボタンが出ない（未採用のとき）。
    - 根拠: `web/src/constants/punish.ts` の `punishAdoptButton` が `none` を返す。変換は `PUNISH_COUNTER_HIT_TYPES` で除外される。行が出るのは、`internal/service/punishfinder/service.go` の `Scan` が始動技だけでコンボを付け、`hit_type` で絞らないため。テスト `PunishTree.test.tsx`「§4.1 の表どおりにボタンを出し分ける」の 305 番の行。
    - 割付の候補と対応の候補（判断は設計卓 ・開発者）: (a) その行を探す画面に出さない（`Scan` かフロントで絞る）／ (b) 「<そのタブ>のパニッシュカウンター」等の表示を添え、そのタブへの導線を出す。DES-005 §5.20 の改め。
- **§4-10 スコープ外の不具合: 確定反撃マイリストで、相手キャラが未選択なのに前回選んだ相手の確定反撃が出ることがある**（開発者の観測 2026-10-17・**未調査**）。
  - **followup の原稿（新規登録）**:
    - スラッグ: `punish-list-opp-shows-previous-character`
    - 何が起きるか: 相手キャラ欄が未選択（「すべての相手」）の表示なのに、前回選んだ相手の確定反撃だけが出ていることがある。
    - 再現条件: 未特定。
    - 手掛かり（未検証）: `web/src/pages/PunishListPage.tsx` は相手を URL の `opp` だけから読む（`parseIdParam(searchParams.get("opp"))`。ブラウザストレージは使わない）。⇒ URL に `opp` が残ったまま開く経路（ヘッダ ・戻り先 ・履歴）が無いか、URL の `opp` と `CharacterSelector` の表示がずれる経路が無いかを調べる。
    - 割付の候補: 確定反撃の画面の不具合修正のサブ（M43-10 の変更とは独立。本サブは `PunishListPage` を変えていない）。
- **§J 行の原稿**: なし（停止規律に達していない。再レビューの往復 0 回）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat fb31d38 -- migrations/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json` → 空。
- `internal/service/combo/materialize.go` ・`web/src/features/punish/components/PunishList.tsx` → 差分なし。
- `internal/service/punishlist/service.go` → コメントだけ（レビュー 高-1）。振り分けの処理は不変。
- 採用の解除（`RemovePunish`）・メモ ・curation の経路 → 差分なし。
- 既存の E2E 5 本（m18-02 / 03a / 03b / 03c / m43-09）は、準備を debug の口へ差し替えただけで、主張は不変。m18-03c の A は「採用のボタンが無い」の主張を足した。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] **DES-002 §4.2** `/api/combo-punishes`: POST はパニッシュカウンター版（`punish_counter` ／ `just_parry_punish_counter`）のコンボだけを書く。それ以外は 400 `validation_failed`（VAL-C17）、無い ・論理削除済みは 404 `not_found`（§2-1 の裁定次第）。判定と書き込みは 1 文。
- [ ] **DES-002 §4.2** `PUT /api/combos/:id`: 採用あり × `hit_type` が変わる × 新しい値が PC 版でない → 400（VAL-C18）。旧行 ・採用は変えない。PC 版どうしは通す。
- [ ] **DES-006**: VAL-C17 / VAL-C18 の 2 行（番号の確定。§1-3）。→ 確定したら `check-code-doc-refs.sh` の ALLOW 表 2 行を外す。
- [ ] **DES-005 §5.20**: 採用のボタンはタブの PC 版の行だけ（§1-5 の表）。「登録して採用」はコンボを作る前に区分を確かめる（§1-6）。採用の失敗は理由つきで出す。
- [ ] **DES-005 §5.21**: 第 3 セクションには既存の行だけが残り、新しくは増えない（振る舞いは不変）。:2377 の「採用はガード種別を持たない」の注記に、M43-10 の解き方（採用を PC 版に限る）を添える。
- [ ] **DES-003 §3.15**: 不変条件「新しい採用はタブと一致する PC 系のコンボだけ。既存の通常版の行は例外として残る」の 1 行。
- [ ] 番号は起票時に registry で採番。**マイグレは作っていない**（`000015` は M43-08 へ）。
- [ ] followup `punish-adoption-does-not-record-guard-type` を閉じる。§4-1 の `di-punish-counter-not-adoptable` を登録する（開発者の決定 2026-10-17）。

---

## §7 教訓（retrospective 行き）

- **ベースラインの計測を、編集と同じ作業ツリーで裏に回すと汚れる**——着手前の Go を裏で回し始めた直後に編集を始めたため、ビルドが半端な状態を拾った（EXIT=2）。⇒ 着手基点を `git archive` で別の場所へ書き出して測り直した。**ベースラインは、編集を始める前に終えるか、別の場所で測ること。**
- **`npx <ツール>` は、プロジェクトの依存に無いツールを黙って取ってきて実行する**——`npx prettier` を当てたところ、依存に prettier は無く、取ってきた版の流儀で無関係な行まで書き換えた（`PunishTree.tsx` で 211 行の差分）。⇒ コミット前に気づき、`git show HEAD:<path>` で戻して編集だけをかけ直した。**整形は、そのリポジトリが持つ道具か手でかけること。**
