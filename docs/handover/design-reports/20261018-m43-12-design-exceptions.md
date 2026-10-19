# M43-12 設計伝達レポート（例外のみ）——ヒット種別にインパクトのジャストパリィ反撃を足し、確定反撃のタブでインパクト始動を扱う

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code ／ 2026-10-18（実装直後のセッション内で作成） |
| 指示書 | `docs/instructions/M43-12-hit-type-drive-impact-just-parry-punish-counter.md` v1.0.0 |
| 実装コミット | ブランチ `claude/hopeful-lovelace-q4g2ch`（着手基点 `2306601`）。push 済み |
| 関連 | 完了報告 `docs/progress/M43-12-completion-report.md` ／ レビュー `docs/progress/m43-12-review.md` |
| レビューの集計 | 1 巡目＝高 6 ／ 中 3 ／ 低 3 ＝ 全 12 件・採用 11 ／ 不採用 1（低-1）・「高」の不採用 0 件。高-6（手動確認 ・件数）は 2026-10-18 に完了。追補（§1-4）＝高 0 ／ 中 2 ／ 低 3 ＝ 全 5 件・採用 5 ／ 不採用 0（`m43-12-review.md` 末尾）。再レビュー往復 0 回（上限 2） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。

- **最重要は §1-1（タブ ⇄ 値の対応と変換の規則）・§1-3（API の応答に増えた 2 つ）・§1-4（追補＝確定反撃サーチからの新規登録のヒット種別をレシピの始動技から決める。開発者の選択 (b)）・§4-8（手動確認で見つかった新規登録の欠陥）。**
- **§2 は 1 件**（確定反撃サーチの応答に `category` を足した）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 値とタブの区分（`SUPP-001` §3.2 ・`DES-005` §5.20 ・§5.21 ・`DES-006` §2.7）

- **新しい値**: 識別子 `drive_impact_just_parry_punish_counter`（Go `model.HitTypeDriveImpactJustParryPunishCounter`）／ 表示名「パニッシュカウンター(インパクト、ジャストパリィ反撃)」／ 短縮名「PC(DI・JP)」（en「Punish counter (impact, just parry)」／「PC (DI, JP)」）。const ブロックと `HIT_TYPE_VALUES` の**末尾**（9 値目）。既存 8 値は不変。
- **タブ ⇄ 値の対応**は `internal/model/punish.go` の `punishTabs` 1 か所（フロントは `web/src/constants/punish.ts` の `PUNISH_HIT_TYPES_BY_GUARD`。同じ形）:

  | タブ | 区分（採用できる ・そのタブに出る ・作成済みに数える） | 変換で作る値 |
  |---|---|---|
  | ガード | `punish_counter` ・`drive_impact_punish_counter` | 始動技がインパクトなら `drive_impact_punish_counter`、それ以外は `punish_counter` |
  | ジャストパリィ | `just_parry_punish_counter` ・`drive_impact_just_parry_punish_counter` | 始動技がインパクトなら新しい値、それ以外は `just_parry_punish_counter` |

- **「インパクト始動」の判定**（開発者の選択）: 基底の `starter_move_id` が指す技の `moves.category = drive_impact`（`model.MoveCategoryDriveImpact`）。始動技が未設定ならインパクト始動でない。materialize は tx の中で category だけを読む（`internal/service/combo/materialize.go` `isDriveImpactStarter`）。
- **変換のダメージ**（開発者の選択 §9.4-3 (a)）: インパクト始動は両タブとも計算せず生成元の値を写す。理由コード **`drive_impact_manual`**（ジャストパリィ ＋ インパクト始動もこちら）。トースト「インパクトの確定反撃は、ダメージを自動で計算しません。生成元のダメージをそのまま写しています。実際のダメージを確かめて直してください。」
- **FR301**: 探索キーの `hit_type` は生成する値（4 通り）。⇒ ガード(DI) とジャストパリィ(DI) は互いに一致しない（`TestM4312_Materialize_DriveImpact_FR301`）。
- **VAL-C17** は 4 値（`model.AdoptablePunishHitTypes`）で判定する。**VAL-C18** は「4 値の外へ変える」で拒否する。⇒ `punish_counter` → `drive_impact_punish_counter` のような PC 版どうしの変更は通る（M43-10 では拒否していた。`TestM4310_UpdateWithKeyChange_AdoptedHitType` を反転した）。
- **生成の対象外**（`checkMaterializeEligible` ・`PUNISH_COUNTER_HIT_TYPES`）に新しい値を足した。フロントの集合は区分の和（4 値）から作る。
- **マイリスト**: タブの区分（2 値）で振り分ける。区分を判定できない反撃は「4 値のどれでもない」（normal ・counter ・壁やられ 2 種 ・stun ・NULL）。⇒ 既存の `drive_impact_punish_counter` の採用はガードのタブへ移る（§1.2-5 の意図した変化）。② 再利用可能な枠は、サーバが返す限り空になる（§4-3）。
- **エディタのボタン**（開発者の選択 §9.4-2 (a)）: 新しい値だけ格子の 1 行を丸ごと使う（`OptionButtonGroup` の新しい props `fullRowValues`。`col-span-full w-0 min-w-full`＝列の幅の計算に加わらない）。PC 4 列は 4 ＋ 4 ＋ 1（3 行）、スマホ 2 列は 2 × 4 ＋ 1（5 行）。数字キーは新しい値が 9、編集で `(未指定)` が付くと 0（**上限 10 ちょうど＝余白 0**。次に値を足すと編集時に越える）。
- ⇒ **`SUPP-001` §3.2 の `hit_type` の行を 9 値に、`DES-005` のヒット種別のボタン（§5.7 付近の線引きの節の「ヒット種別（8）」と 4 列の格子の記述）・§5.20 ・§5.21、`DES-006` §2.7 の関門の表と `VAL-C17` の値の列挙を直してほしい**（原稿 §6）。

### §1-2 採用の SQL（`DES-002` §4.2 の `/api/combo-punishes`）

- 判定と書き込みの 1 文（`addPunishIfHitTypeInSQL`）の `IN` は、**値の数だけ組む**形にした（旧は `IN (?, ?)` と `len != 2` でエラーの決め打ち。⇒ 4 値にすると採用がすべて 500 になっていた）。今の SQL:

  ```sql
  INSERT INTO combo_punishes (combo_id, opponent_move_id, note)
  SELECT c.id, ?, ? FROM combos c
  WHERE c.id = ? AND c.deleted_at IS NULL AND c.hit_type IN (?, ?, ?, ?)
  ON CONFLICT (combo_id, opponent_move_id)
  DO UPDATE SET note = excluded.note, updated_at = datetime('now')
  ```

- 「作成済み」の `listMaterializedBaseComboIDsSQL` も `child.hit_type IN (タブの区分)` にした。
- **エラー契約は不変**（204 ／ 400 `validation_failed`＋VAL-C17 ／ 404 ／ 500）。変わったのは 400 になる値の集合だけ（`drive_impact_punish_counter` と新しい値は 204 になる）。

### §1-3 API の応答に増えたもの（`DES-002` §4.2）

**(a) `POST /api/combos/{id}/materialize`**——`damageSkipReason` の値域に **`drive_impact_manual`** が加わった。要求 ・エラー契約は不変。実 DTO（`json.MarshalIndent(MaterializeResponse{…})` の出力）:

```json
{
  "comboId": 812,
  "alreadyExisted": false,
  "adoptedExisting": false,
  "damageAdded": false,
  "damageSkipReason": "drive_impact_manual"
}
```

- 母集団: 基底の始動技の `moves.category = drive_impact` のとき、ガード ・ジャストパリィの両方で返る。`damageAdded` は常に false。
- 持たせなかった分岐: インパクト始動でも、基底のダメージが空なら空のまま写す（`base_damage_null` は返さない。理由は `drive_impact_manual` の 1 つ）。始動技の行が無いときは `ErrNotFound` を包んで返し、ハンドラの `errors.Is` で 404 になる（ガードのダメージの分岐が始動技を読むときと同じ扱い）。FK があるため実データでは起きない。

**(b) `GET /api/punish-finder`（確定反撃サーチ）**——始動技ノード（`StarterNode`）に **`category`**（`moves.category`。常に出る）を足した。実 DTO（`json.MarshalIndent(punishfinder.StarterNode{…})` の出力）:

```json
{
  "moveId": 101,
  "code": "drive_impact",
  "nameJa": "ドライブインパクト",
  "lane": "ground",
  "category": "drive_impact",
  "startup": 26,
  "combos": []
}
```

- 用途: 画面が「この始動技の下で作る PC 版はインパクトの値か」を知る。ツリーの「このコンボを新規登録する」の事前入力（ロックされる）と、変換ボタンの title に使う。
- 持たせなかった分岐: 手動確認レーンの登録済みコンボ（`RegisteredComboNode`）には足していない（始動技の code ・名前だけのまま）。

**(c) `GET /api/punish-list`（マイリスト）**——形は不変。`hitType` フィールドは「タブで通常始動のときに作る値」のまま残した（区分の全数ではない。フロントは読んでいない）。

### §1-4 確定反撃サーチからの新規登録のヒット種別（追補・開発者の選択 (b)。`DES-005` §5.20 ・§5.7）

- **経緯**: 手動確認レーンの「登録して採用」は、始動技を持たずにエディタへ移る。当初はタブの通常の値でロックしていたため、インパクト始動のコンボが通常の値で採用された（旧 §4-1）。製造は 3 案（ロックを外す ／ 始動技を推定した後に決める ／ 当面このまま）を示し、**開発者が (b) を選んだ**（逐語＝「bにしたい。推定というがインパクトの時は確定でインパクト版のパニッシュカウンターになるので、あまり難しく考える必要もないはず。」）。
- **as-built**（`e1d1328`）:
  - `PunishTree.tsx` の `goNewCombo` は、遷移の state に **`punishGuardType`**（`block` ／ `just_parry`）を足す。ツリーの「このコンボを新規登録する」と手動レーンの「登録して採用」の両方が渡す。
  - `ComboEditor.tsx` は、レシピの先頭の技（＝保存される始動技。`autoStarterMoveId`）の `category` が `drive_impact` ならタブのインパクトの値、それ以外ならタブの通常の値へ、ヒット種別を**合わせ続ける**。
  - 欄はロックのまま（「確定反撃サーチからの登録では変更不可」）。
  - レシピが空のあいだ ・技の一覧が未取得のあいだは、遷移で渡された値のまま。
  - `punishGuardType` の無い state（M43-12 より前の形）は従来どおり、渡された値で固定。
  - 保存前の判定（`isAdoptablePunishHitType`）と保存後の自動採用の条件は不変。
- **開発者の手動確認（2026-10-18）**: 手動レーン（両タブ）・下げる方向 ・空へ戻す ・確定反撃サーチを通らない登録（変わらないこと）の 5 項目すべて問題なし（完了報告 §7.1）。
- ⇒ **`DES-005` §5.20 の「登録して採用」・新規登録の記述に「ヒット種別はレシピの始動技から決まる（インパクト始動ならタブのインパクトの値）。ロックは維持」を足してほしい。**

---

## §2 契約・設計に反する独自判断

### §2-1 確定反撃サーチの応答に `category` を足した

- **何に反したか**: 指示書 §2.1 の見込みの面に API の DTO の変更は無く、§1.2 の「作るもの」にも無い。`DES-002` §4.2 の `/api/punish-finder` の応答の形を変えた。
- **なぜ**: 足さないと、ツリーの「このコンボを新規登録する」がドライブインパクトの始動技の下でも通常の値を事前入力してロックする。⇒ 確定反撃サーチから新しい値（と `drive_impact_punish_counter`）を登録する手段が無くなる。指示書 §1.2-4 の「インパクト始動ならインパクトの値」を、変換と同じく新規登録にも当てるために要った。
- **実装**: `internal/service/punishfinder/service.go` の `StarterNode.Category`（`sm.Category` を写すだけ）／ `web/src/features/punish/types.ts` の `StarterNode.category?` ／ `PunishTree.tsx` の `driveImpactStarter`。要求の形は変えていない。
- ⇒ 受理なら `DES-002` §4.2 の `/api/punish-finder` の応答に `category` を足してほしい。却下なら、画面の事前入力を通常の値に戻す（その場合は §4-1 と同じ食い違いがツリー側にも残る）。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 問い | 回答（2026-10-18・Plan） |
|---|---|
| §9.4-1 識別子 | (a) `drive_impact_just_parry_punish_counter` |
| §9.4-2 ボタンの並び | (a) 新しい値だけ行の幅いっぱい |
| §9.4-3 インパクトの区分のダメージ | (a) 計算せず写す |
| §3.3-3 インパクト始動の判定 | 始動技の `moves.category = drive_impact` |

### 3-2 推測で進めた点（指示書 §9.2）

- 名前: Go の定数 `HitTypeDriveImpactJustParryPunishCounter`・理由コード `drive_impact_manual`・短縮名「PC(DI・JP)」・`fullRowValues` ・`HIT_TYPE_FULL_ROW_VALUES` ・`PUNISH_HIT_TYPES_BY_GUARD` ・`punishHitTypeForGuard` ・`MOVE_CATEGORY_DRIVE_IMPACT`。
- ジャストパリィ ＋ インパクト始動の理由コードを `just_parry_manual` ではなく `drive_impact_manual` にした（トーストで「インパクト」と出すほうが、できる値と合う）。
- 始動技の category は tx の中で読む（既存の M52-04 の 2 本のテストが見る「失敗の位置」と「tx を閉じること」を変えないため）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 自動判定できない相手技の「登録して採用」はインパクトの値にならない（レビュー 中-2）——**解決済み（§1-4）**

- **スラッグ案**: `punish-manual-lane-registration-drive-impact-hit-type`（新規登録）
- **何が起きるか**: 手動確認レーンの「登録して採用」（`PunishTree.tsx` の `goNewCombo(…, { opponentMoveId })`）は、始動技を持たずにエディタへ移る。⇒ タブの通常の値（`punish_counter` ／ `just_parry_punish_counter`）を入れてロックする。保存の後に自動で採用されるので、ドライブインパクトで始まるコンボをここから登録すると、通常の値のまま採用される。変換の規則（インパクト始動ならインパクトの値）と食い違う。
- **根拠**: `web/src/features/punish/components/PunishTree.tsx` の手動レーンのボタン（`goNewCombo` の第 3 引数を渡していない）／ `ComboEditor.tsx` の `parsePunishHitType`（事前入力をロックする）。
- **割付の候補**: (a) ロックを外し、ガードのタブなら 2 値から選ばせる ／ (b) レシピの 1 手目から始動技を推定した後に値を決める ／ (c) 当面このまま。利用者の体験に関わる（ハード列）ため、製造では決めていない。
- **状態**: **解決（追補で (b) を実装した＝§1-4）。** followup への登録は不要。

### §4-2 値の保存に始動技の制約を掛けていない

- **スラッグ案**: `drive-impact-hit-type-not-tied-to-starter`（新規登録。判断待ち）
- **何が起きるか**: 利用者は始動技が立ち弱 P のコンボにも `drive_impact_punish_counter` ／ 新しい値を付けられる。⇒ M43-12 以降、そのコンボはタブに出て採用できる（M43-12 より前の `drive_impact_punish_counter` はどちらのタブにも属さず採用できなかった）。変換が作る値は始動技で決まるため、変換からは誤った組み合わせは生まれない。
- **根拠**: 指示書 §1.3（既存のコンボの値を変えない）・`ComboEditor` の保存は始動技と `hit_type` の組を検査しない。
- **割付の候補**: 制約を掛けるか（VAL を新設するか）は設計判断。掛けない場合は今のままでよい。

### §4-3 マイリストの「② 再利用可能なコンボ」の枠はサーバが返す限り空になる

- **スラッグ案**: `punish-list-reusable-section-now-empty`（新規登録。整理の候補）
- **何が起きるか**: PC 系 4 値はすべてどちらかのタブに入るため、第 3 セクションに PC 系の値は来ない。`splitUnclassified` の ② は空になる。M43-12 では枠を消さず、版ずれの受け皿として残し、コメントにそう書いた（`PunishList.tsx`）。
- **割付の候補**: 枠ごと消すか（`DES-005` §5.21 の ② の記述も消す）、受け皿として残すか。

### §4-4 開発者の手動確認と既存の件数（レビュー 高-6）——**完了（2026-10-18）**

- 8 項目のうち 1,2,4,5,6,7,8 は問題なし。3（ヒット種別が空の既存コンボを編集で開いたときの「(未指定)」）は確かめられなかった（自動テストで代替）。
- §3.3-7 の件数は **combos 0 件 ・combo_punishes 0 件**（開発者の既定の DB を読み取り専用で調べた）。⇒ 開発者の DB では、第 3 セクションからガードのタブへ移る採用は無い。

### §4-5 リリースノートの原稿（1 行）

- 「ヒット種別に『パニッシュカウンター(インパクト、ジャストパリィ反撃)』を追加しました。確定反撃サーチ ・マイリストで、ドライブインパクトで始まる反撃を、ガードのタブでは『パニッシュカウンター(インパクト)』、ジャストパリィのタブでは新しい種別として扱います（パニッシュカウンター版を作るとき、ダメージは自動で計算せず元の値を写します）。」

### §4-6 レビュー指摘の繰越

- **低-1（不採用）**: `MOVE_CATEGORY_DRIVE_IMPACT`（`web/src/constants/punish.ts`）を `MoveCategory` 型（`web/src/features/moves/types.ts`）とつなぐ案。`web/src/constants/` から `@/features` を import している箇所は 0 件で、つなぐと依存の向きが逆になるため採らなかった。技のカテゴリの定数を `constants/` へ置く横断の整理をするなら、そこで一緒に寄せる。

### §4-8 確定反撃サーチの新規登録で、選んでいた始動技がロックされない（開発者の手動確認で発見）

- **スラッグ案**: `punish-search-registration-starter-not-locked`（新規登録）
- **何が起きるか**: 確定反撃サーチのツリーで始動技の下の「このコンボを新規登録する」を押すと、エディタはその始動技でレシピの 1 手目を固定しない（ロックしない）。⇒ 別の始動技で始まるコンボが、選んでいた始動技 ・相手技の確定反撃として登録されうる（「変なコンボが作られうる」＝開発者の逐語）。**インパクトとは関係の無い、新規登録の導線そのものの欠陥である。**
- **補足（開発者の逐語）**: 「前方ステップや前方ジャンプから何かをする場合は、2 ステップ分の登録が必要になる。」⇒ 固定するなら、ダッシュ経由 ・ジャンプ経由のレーンでは 1 手目が移動の技、2 手目が始動技になる。単純に「1 手目＝始動技」で固定すると、この 2 レーンが登録できなくなる。
- **根拠**:
  - `web/src/features/punish/components/PunishTree.tsx` の `goNewCombo` は始動技を渡さない（同所のコメント「始動技はプリフィルしない(レシピ 1 手目から自動推定・ComboEditor 契約に触れない)」）。
  - エディタは始動技をレシピの先頭の技から自動で決める（`ComboEditor.tsx` の `autoStarterMoveId` ／ `effectiveStarterMoveId`）。
  - 始動技ノードのレーン（`ground` ／ `dash` ／ `jump`）は応答にある（`StarterNode.lane`）。
- **割付の候補**: 設計卓（利用者の体験に関わる＝ハード列）。次のどれを採るかと、ダッシュ ・ジャンプのレーンの 2 ステップの扱いを決める。
  - (a) レシピの先頭（レーンに応じて 1〜2 手）を事前入力してロックする
  - (b) 事前入力だけしてロックしない
  - (c) 保存前に「選んでいた始動技と違う」と警告する
- **状態**: 未着手（M43-12 のスコープ外。本サブでは触れていない）。

### §4-7 followup の更新

- `di-punish-counter-not-adoptable`: **解決**（`drive_impact_punish_counter` はガードのタブの区分になり、採用 ・変換 ・マイリストで扱える）。設計卓が閉じる（指示書 §10）。
- `punish-search-other-tab-pc-row-inert`: **状態は不変**（スコープ外）。押せない行が、インパクト始動の値の分だけ増える。

---

## §5 参考（触れていない＝不変の証跡）

- `migrations/` ・`docs/design/` ・`docs/handover/followup-backlog.md` ・`go.mod` ・`web/package.json` は `git diff --stat 2306601` に現れない。
- 常設の golden（`TestDecodeRowGolden` ・`TestSuggestForComboGolden` ・`TestGetSuggestionsGolden`）は更新していない（段 (ii) で緑）。
- 既存の 8 値の識別子 ・表示名（`internal/model/combo.go` ・`ja.json` ・`en.json`）は不変。
- `GET /api/punish-list` の応答の形は不変（`internal/service/punishlist/service.go` の `List`）。
- `TestMaterialize_GetStarterFails_ReturnsErrorAndRollsBack` ・`TestMaterialize_BeginTxFails_ReturnsErrorWithoutWriting`（M52-04）は手を入れずに緑。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

番号は起票時に registry で採番する。**スキーマ変更なし ・マイグレ消費 0 本。**

- [ ] **`SUPP-001` §3.2** の `hit_type` の行: 8 値 → **9 値**。末尾に `drive_impact_just_parry_punish_counter`（パニッシュカウンター(インパクト、ジャストパリィ反撃)）。命名規則（親の区分名 ＋ 半角括弧で始動条件 ／ 略語を使わず綴る）を満たす。手順 4 の上限: 編集時 10 ボタン＝余白 0。
- [ ] **`DES-002` §4.2**:
  - `POST /api/combo-punishes`: 採用できる値を 4 値に（`model.AdoptablePunishHitTypes`）。
  - `POST /api/combos/{id}/materialize`: 「始動技の `moves.category = drive_impact` ならタブのインパクトの値を生成し、ダメージは写す（`damageSkipReason = drive_impact_manual`）」。FR301 は生成する値で探す。対象外の `hit_type` に新しい値。
  - `PUT /api/combos/{id}`: VAL-C18 の「PC 版」は 4 値。
  - `GET /api/punish-finder`: 始動技ノードに `category`（§2-1 を受理したとき）。
- [ ] **`DES-005`**: ヒット種別のボタン（「ヒット種別（8）」→ 9。新しい値だけ行の幅いっぱい ・数字キー 9 ・編集時 `(未指定)` は 0）／ §5.20（タブの区分 2 値で採用のボタン ・作成済み ・事前入力がインパクトの値 ・**確定反撃サーチからの新規登録のヒット種別はレシピの始動技から決まる＝§1-4**）／ §5.21（第 3 セクションの述語を「4 値のどれでもない」に。② の扱いは §4-3）。
- [ ] **`DES-006`**: `VAL-C17` の値の列挙を 4 値に（または `SUPP-001` §3.2 を指す形に）。§2.7 の関門の表（タブの振り分け＝許可リスト 4 値 ・materialize の対象外＝4 値）。
- [ ] **`DES-003`**（要否を確かめてほしい）: `combos.hit_type` の値域を写している行があれば 9 値に（製造は `DES-003` を読んでいない＝指示書の必読に無い）。

---

## §7 教訓（retrospective 行き）

（親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映で、実施者は設計担当）

- **値の集合を SQL に渡す関数は、個数をプレースホルダで決め打ちしやすい。⇒ 値を足すサブの Plan で「その集合を受ける SQL」まで数える。** `AddPunishIfHitTypeIn` は `len != 2` と `IN (?, ?)` で 2 値を固定しており、集合を 4 値にした瞬間に採用がすべて失敗する形だった。型検査は通り、既存のテストも 2 値でしか呼んでいないため緑のまま。§3.3-2 の列挙の全数を「定数を参照する行」だけでなく「その集合を受け取る関数」まで追ったことで見つかった。
- **テストファイルの型は `pnpm exec tsc --noEmit -p tsconfig.json` を「テストを書いた後に」回して確かめる。** 追補では実装の直後に回して緑を見たあとでテストを書き、E2E のビルド（`tsc -b`）で初めて型の誤り（モックの戻り値が `never[]`）に当たった。Vitest は型を見ずに走るので緑のままだった。
- **共有 DB の E2E で、新しい spec が残したデータは、後に走る spec の「n 番目」の仮定を壊す。⇒ 採用を作る spec は、作ったコンボを `afterAll` で消す。** 新しい spec を単独で回すと緑のままで、全数を回して初めて別の spec（`m48-08`）が落ちた。
