# M43-12 完了報告：ヒット種別に「パニッシュカウンター(インパクト、ジャストパリィ反撃)」を足し、確定反撃のタブでインパクト始動の反撃を扱う

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M43-12-hit-type-drive-impact-just-parry-punish-counter.md` v1.0.0 ／ チェックリスト `docs/instructions/reviews/M43-12-review-checklist.md` v1.0.0 |
| 実行 | `/ipf M43-12`（`implement_plan_full`）。§3.3 の実査と §9.4 の 3 点を Plan Mode で示し、開発者の回答を得てから実装した |
| 着手基点 | `2306601`（main と同じ） |
| ブランチ | `claude/hopeful-lovelace-q4g2ch` |
| 実施日 | 2026-10-18 |
| 段 | 段 (ii)（`internal/model/` ・`internal/repository/` ・`internal/service/` ・`web/` に触れた。全数） |
| 振る舞いの変更 | ヒット種別に 9 値目 `drive_impact_just_parry_punish_counter` を足した。確定反撃のタブの区分を 2 値ずつにした（ガード＝`punish_counter` ・`drive_impact_punish_counter` ／ ジャストパリィ＝`just_parry_punish_counter` ・新しい値）。変換は、基底の始動技がドライブインパクトならインパクトの値を作り、ダメージは計算せずに写す |
| スキーマ ・マイグレ | 変更なし ・消費なし（`hit_type` は TEXT で CHECK 制約を持たない） |
| API | 応答の形は 2 か所で増えた。(1) materialize の `damageSkipReason` の値域に `drive_impact_manual` が加わった。(2) 確定反撃サーチの始動技ノードに `category`（`moves.category`）が加わった。要求の形は変えていない |
| 新規依存 | なし |
| CHANGE | **要る**（`SUPP-001` §3.2 ・`DES-002` ・`DES-005` ・`DES-006`）。設計卓が受理の手番で起票し、同時に反映する。原稿は設計伝達レポート §6 にある |

---

## 1. 要約

- **値**——`model.HitTypeDriveImpactJustParryPunishCounter = "drive_impact_just_parry_punish_counter"` を const ブロックの末尾に足した。表示名は「パニッシュカウンター(インパクト、ジャストパリィ反撃)」、短縮名は「PC(DI・JP)」（推測で決めた名前）。フロントは `HIT_TYPE_VALUES` の末尾 ・ラベルキー 2 表 ・ja ・en ・エディタのラベル表に足した。既存の 8 値の識別子と表示名は変えていない。
- **タブ ⇄ 値の対応**——`internal/model/punish.go` の `punishTabs` 1 か所に置いた。タブごとに `{通常始動, インパクト始動}` の 2 値を持つ。
  - `PunishHitTypeForGuardType(guard, driveImpactStarter)`：変換で作る値（1 値）
  - `PunishHitTypesForGuardType(guard)`：タブの区分（2 値）
  - `AdoptablePunishHitTypes()`：採用できる値（4 値）。VAL-C17 と VAL-C18 はこの集合を見る
  - フロントは `web/src/constants/punish.ts` の `PUNISH_HIT_TYPES_BY_GUARD`（同じ形）と `punishHitTypeForGuard` ・`punishHitTypesForGuard` を使う。採用のボタン、採用できるかの判定、生成の対象外、新規登録の事前入力がこの表を見る。
- **採用の SQL**——`AddPunishIfHitTypeIn` は値の数を 2 に決め打ちしていた（`len != 2` ならエラー、SQL は `IN (?, ?)`）。⇒ 区分を 4 値にすると採用がすべて失敗する（§3.3-2 の実査で見つけた）。値の数だけプレースホルダを組む形にした（`inPlaceholders`）。`ListMaterializedBaseComboIDs` も区分（2 値）を `IN` で引く形にした。
- **マイリスト（punishlist）**——「タブの区分に含まれるか」で振り分ける。区分を判定できない反撃の集合 `punishHitTypes` は、model の 4 値から作るようにした。⇒ 既存の `drive_impact_punish_counter` の採用は、第 3 セクションからガードのタブへ移る（§1.2-5。意図した変化）。応答の `hitType` フィールドは契約を変えずに残した（通常始動の値。フロントは読んでいない）。
- **探す画面（punishfinder）**——「作成済み」の判定をタブの区分（2 値）で引く。始動技ノードに `category` を足した。画面はこれを使い、ドライブインパクトの始動技の下では「このコンボを新規登録する」の事前入力をインパクトの値にし、変換ボタンの説明もインパクトの文言にする（レビュー 中-2 で表記を直した）。
- **確定反撃サーチからの新規登録のヒット種別（追補・開発者の選択 (b)）**——遷移の state にタブを渡し、エディタはレシピの先頭の技（始動技）がドライブインパクトならタブのインパクトの値、それ以外は通常の値へ、ヒット種別を合わせ続ける（ロックのまま）。⇒ 手動レーンの「登録して採用」でも、インパクト始動のコンボはインパクトの値で保存 ・採用される（§8.4）。
- **変換（materialize）**——値の決定を、基底を読んだ後に移した。tx の中で始動技の `moves.category` だけを読む（`isDriveImpactStarter`）。
  - `drive_impact` ならインパクトの値を作り、ダメージは計算せず生成元の値を写す（理由コード `drive_impact_manual`。§9.4-3 (a)）。ジャストパリィのタブでインパクト始動のときも、理由はインパクトとして伝える。
  - FR301 の探索キーは生成する値で作る。
  - 対象外リスト `checkMaterializeEligible` に新しい値を足した。足さないと `default` に落ちて生成できてしまう。
- **CSV**——許可リスト `csvcore.DefaultHitTypes` に足した。
- **エディタのボタン**——`OptionButtonGroup` に `fullRowValues` を足した。新しい値だけが格子の 1 行を丸ごと使う（`col-span-full w-0 min-w-full`。列の幅の計算には加わらず、描画では行の幅いっぱいになる）。他の 8 個の大きさと並び（数字キー 1〜8）は変わらない。新しい値は数字キー 9、`(未指定)` は編集時だけ数字キー 0（上限 10 の内側）。
- **列挙の同期の検査**——`scripts/check-enum-sync.sh` のベースラインを 28 → 29 にした（日付つきの注記を添えた）。

## 1.1 Plan の承認（§9.4 ・§3.3-3）——開発者の回答（2026-10-18）

| 問い | 回答 | 実装した形 |
|---|---|---|
| §9.4-1 新しい値の識別子 | **(a) `drive_impact_just_parry_punish_counter`** | Go の定数は `HitTypeDriveImpactJustParryPunishCounter`（推測で決めた名前） |
| §9.4-2 エディタのボタンの並び | **(a) 新しい値だけ行の幅いっぱい** | `fullRowValues`（`HIT_TYPE_FULL_ROW_VALUES`）。§2.2 のスクリーンショット |
| §9.4-3 インパクトの区分の変換のダメージ | **(a) 計算せず写す** | `drive_impact_manual`。トーストは「インパクトの確定反撃は、ダメージを自動で計算しません。…」 |
| §3.3-3 「インパクト始動」の判定 | **始動技の `moves.category = drive_impact`** | `starter_move_id` が指す技の category。始動技が無ければインパクト始動でない扱い |

---

## 2. as-built

### 2.1 タブの区分（指示書 §4.2）

| タブ | 区分（採用できる ・そのタブに出る） | 変換で作る値 |
|---|---|---|
| ガード | `punish_counter` ・`drive_impact_punish_counter` | 始動技がドライブインパクトなら `drive_impact_punish_counter`、それ以外は `punish_counter` |
| ジャストパリィ | `just_parry_punish_counter` ・`drive_impact_just_parry_punish_counter` | 始動技がドライブインパクトなら `drive_impact_just_parry_punish_counter`、それ以外は `just_parry_punish_counter` |

| 変換のダメージ | 規則 | 理由コード |
|---|---|---|
| ガード ・インパクト始動でない | 今のまま（ノーマルなら始動技 × 0.2 を加算 ・カウンターは不変） | 今のまま |
| ジャストパリィ ・インパクト始動でない | 写す（M43-09 のまま） | `just_parry_manual` |
| **インパクト始動（両タブ）** | **写す** | **`drive_impact_manual`** |

- **VAL-C18**（採用済みの区分の変更）は「PC 版の集合（4 値）の外へ変える」で拒否する形のまま。⇒ `punish_counter` → `drive_impact_punish_counter` のような PC 版どうしの変更は通る（M43-10 では拒否していた。テストを反転し、理由をコメントに書いた）。

### 2.2 エディタのボタンの並び（§9.4-2 (a)）

E2E（`m43-12-drive-impact-punish.spec.ts` の「エディタのヒット種別のボタン」）で次を確かめた。

- 新しい値のボタンの左端と幅が、群の左端と幅に一致する（行の幅いっぱい）。
- 新しい値のボタンを DOM から外す前と後で、他の 8 個の幅と高さが 1px も変わらない。外して変わらないなら、新しい値は列の幅にも行の高さにも効いていない。
- PC（1280）とスマホ（390）の両方で確かめた。

スクリーンショットは開発者へ別途送った（`hit-type-1280.png` ・`hit-type-390.png`。E2E の `testInfo.outputPath` が出したもの。リポジトリには置いていない）。

- PC 1280：4 ＋ 4 ＋ 行の幅いっぱいの 1 つ（3 行）。新しい値のラベルは 1 行に収まる。
- スマホ 390：2 列 × 4 行 ＋ 行の幅いっぱいの 1 つ（5 行）。新しい値のラベルはボタンの中で 2 行に折り返す。

---

## 3. §3.3 の確認結果

1. **`M43-10` はマージ済み**（`docs/progress/M43-10-completion-report.md` ・`m43-10-review.md` がある。`AdoptablePunishHitTypes` が main にある）。
2. **ヒット種別を列挙している箇所の全数**——数えたコマンド（着手基点と着手後。非テストの当たり先は §3.3-2 の表）:

   ```bash
   git grep -nE '"(punish_counter|just_parry_punish_counter|drive_impact_punish_counter|drive_impact_just_parry_punish_counter)"|HitType(PunishCounter|JustParryPunishCounter|DriveImpactPunishCounter|DriveImpactJustParryPunishCounter)\b|drive_impact_just_parry_punish_counter' <rev> -- internal cmd web/src web/e2e > enum.txt; wc -l < enum.txt
   ```

   着手基点 `2306601`＝**212 行**、着手後 `a47a0a4`＝**287 行**（増えた分は新しい値 ・新しいテスト ・E2E）。走査の範囲は Go とフロントの両方（`--include` で絞っていない）。

   | 箇所 | 形 | 新しい値の扱い |
   |---|---|---|
   | `internal/model/combo.go` の const ブロック | 値域の正本 | 末尾に足した |
   | `internal/model/punish.go`（`punishTabs` ・`AdoptablePunishHitTypes`） | **許可リスト**（採用 ・VAL-C17 ・VAL-C18） | ジャストパリィのタブの区分に足した |
   | `internal/repository/punish`（`addPunishIfHitTypeInSQL` ・`listMaterializedBaseComboIDsSQL`） | 許可リストを受ける SQL（**2 値に決め打ちしていた**） | 値の数だけ `IN` を組む形にした |
   | `internal/service/punishlist`（`punishHitTypes` ・タブの判定） | **許可リスト**（無い値は第 3 セクション） | model の 4 値から作る |
   | `internal/service/punishfinder`（作成済み ・採用） | model の関数を通す | 区分（2 値）・4 値で引く |
   | `internal/service/combo/materialize.go` `checkMaterializeEligible` | **対象外リスト**（無い値は既定で生成できる） | 足した（足さないと漏れる） |
   | `internal/service/comboio/csvcore/rules.go` `DefaultHitTypes` | **許可リスト**（CSV。リテラルの再定義） | 足した（`TestDefaultHitTypesMatchesModel` が完全一致を見る） |
   | `internal/service/comboio/csvcore/combo.go` | コメントの例示だけ | 変更なし |
   | `internal/service/comboio/csvcore/testdata/decode_row_golden.json` | 常設の golden（`punish_counter` の行だけ） | **変わらない**（§2.3 の例外条項は使っていない） |
   | `web/src/constants/combo-list.ts` `HIT_TYPE_VALUES` ・`HIT_TYPE_LABEL_KEYS` ・`HIT_TYPE_SHORT_LABEL_KEYS` | 値域 ・全数の写像 | 末尾に足した（`label-keys.test.ts` が 1 対 1 を見る） |
   | `web/src/locales/ja.json` ・`en.json`（`situation.hitType*`） | 全数の写像 | 足した |
   | `web/src/features/combo/labels.ts` `HIT_TYPE_LABEL_JA` ・`HIT_TYPE_OPTIONS` | 全数の写像（エディタ専用。並びは `HIT_TYPE_VALUES` と同じ） | 末尾に足した |
   | `web/src/constants/punish.ts` `PUNISH_HIT_TYPES_BY_GUARD` | **許可リスト**（採用のボタン ・採用できるか ・事前入力） | ジャストパリィのタブに足した |
   | `web/src/constants/punish.ts` `PUNISH_COUNTER_HIT_TYPES` | **対象外リスト**（変換ボタン） | 区分の和（4 値）から作る形にした |
   | `ComboEditor.tsx` `parsePunishHitType` ・保存前の判定 | 許可リスト（`isAdoptablePunishHitType` を通す） | 自動で追随 |
   | `PunishList.tsx` `splitUnclassified` | 対象外リストを通す | 自動で追随（§8.2） |
   | `ComboListFilters.tsx`（一覧の絞り込み） | `HIT_TYPE_VALUES` から派生 | 自動で追随 |
   | `web/src/features/combo-io/export-test-helpers.ts` | テストの fixture（`punish_counter`） | 変更なし |

   **★値域を消費している UI の上限（`SUPP-001` §3.2 の手順 4）**——エディタの数字キーは上限 10 である。新規は 9 ボタン（キー 1〜9）、編集で `(未指定)` が付くと 10 ボタン（キー 0）。⇒ 上限の内側。**★手順 1（状況 4 軸を横に並べて読む）**——「インパクト」「ジャストパリィ」に当たる値は他の 3 軸（`position` ・`opponent_stance` ・`opponent_size`）に無い。
3. **「インパクト始動」の判定**——次の 2 案を比べ、開発者が (A) を選んだ。
   - (A) `starter_move_id` が指す技の `moves.category = drive_impact`。全 32 キャラの `character_data/*.csv` に `move_code=drive_impact` ・`category=drive_impact` の行がある。
   - (B) レシピの 1 手目の技の code。

   確定反撃サーチ（`punishfinder.Scan`）は、コンボを `starter_move_id` で始動技へ紐づける。⇒ (A) はサーチの付け方と同じ列を見る。始動技の候補（`buildStarters`）には category の絞りが無く、ドライブインパクト（発生 26F）は有利が 26F 以上のときに始動技として出る。(B) は VAL-C03 が警告するだけなので、始動技とずれうる。
4. **materialize の今のダメージの計算**——ガード：ノーマル ・未設定なら始動技の `moves.damage / 5` を加算する（SA ・CA は加算しない）。カウンターは不変。ジャストパリィ：写す。⇒ インパクトの区分は (a) 写す（§1.1）。
5. **エディタのボタンの今の並び**——`OptionButtonGroup` の格子は `repeat(N, minmax(0, max-content))`（PC 4 列 ・幅 640 未満は 2 列）。列の幅は列の中で一番長いラベルで決まる。⇒ 9 個目を普通に足すと 3 行目の 1 列目に入り、1 列目の他のボタン（「通常」「インパクト壁やられ(ヒット)」）まで横に伸びる。⇒ (a) を採った。
6. **区分が 2 値になって変わるところの全数**:

   | 面 | 変化 |
   |---|---|
   | 採用（API ・VAL-C17） | `drive_impact_punish_counter` と新しい値が採用できるようになった |
   | VAL-C18 | PC 版の 4 値どうしの変更は通る |
   | 探す画面の採用のボタン | タブの区分（2 値）に含まれれば `adopt` ・`adopted`。もう一方のタブの値は今のまま `none` ・`adopted_other`（文言は属するタブ名） |
   | 「作成済み」（探す画面 ・マイリスト） | タブの区分のどちらかの PC 版があれば作成済み |
   | マイリストの第 3 セクション | `drive_impact_punish_counter` が出なくなった（ガードのタブへ移る）。PC 系 4 値はすべてどちらかのタブに入るため、② 再利用可能な枠はサーバが返す限り空になる（§8.2） |
   | 探す画面の自動判定できない相手技の「登録して採用」（手動レーン。`PunishTree.tsx` の `goNewCombo(…, { opponentMoveId })`） | 当初は変えていなかった（始動技が未定のまま移るため、タブの通常の値でロックしていた）。**追補で開発者の選択 (b) を実装した**＝レシピの始動技がドライブインパクトならタブのインパクトの値になる（§8.4） |
   | 探す画面のもう一方のタブの PC 版の行（followup `punish-search-other-tab-pc-row-inert`） | **振る舞いは変えていない**（スコープ外）。押せないまま。対象の行が、インパクト始動の値の分だけ増える |

7. **既存の `drive_impact_punish_counter` のコンボ ・採用の件数（開発者の DB）**——このクラウド環境には開発者の DB が無い。⇒ **数えていない**。開発者に下のクエリ（読むだけ）で数えてもらう（§7 の手動確認と同じ手番）。

   ```sql
   SELECT COUNT(*) FROM combos WHERE hit_type = 'drive_impact_punish_counter' AND deleted_at IS NULL;
   SELECT COUNT(*) FROM combo_punishes p JOIN combos c ON c.id = p.combo_id
   WHERE c.hit_type = 'drive_impact_punish_counter' AND c.deleted_at IS NULL;
   ```

   件数: **combos 0 件 ・combo_punishes 0 件**（2026-10-18。開発者が既定の DB〔`/home/node/.local/share/tacpendium/tacpendium.db`〕を読み取り専用で調べた。⇒ §1.2-5 の「第 3 セクションからガードのタブへ移る」採用は、開発者の DB には無い）
8. **段 (ii) の基準値**——着手基点 `2306601` を `git archive` で書き出した複製で Go を回した。作業ツリーで最初に回した計測は、編集と同時に走ったため捨てた。Vitest は編集の前に作業ツリーで回した。

   ```text
   $ go test -count=1 -tags=debug ./... > base-go.txt 2>&1; echo "EXIT=$?"   （2306601 の複製）
   EXIT=0
   $ grep -cE "^--- FAIL" base-go.txt ; grep -cE "^ok " base-go.txt
   0
   71
   $ make test-web > base-web.txt 2>&1; echo "EXIT=$?"
   EXIT=0
    Test Files  256 passed (256)
         Tests  3388 passed (3388)
   ```

   E2E の着手前の全数は回していない（§5 で着手後の全数を示す）。

---

## 4. 破壊確認（§4.3）

**新しい値を区分の集合から外す**（Go の `punishTabs` と、フロントの `PUNISH_HIT_TYPES_BY_GUARD` のジャストパリィの `driveImpact` を `just_parry_punish_counter` にした）→ ジャストパリィのタブの採用 ・マイリスト ・変換のテストが赤になる:

```text
$ go test -count=1 ./internal/model/ ./internal/service/punishlist/ ./internal/service/combo/ ./internal/service/punishfinder/ ./internal/repository/punish/ > break-go.txt 2>&1; echo "EXIT=$?"
--- FAIL: TestPunishHitTypeForGuardType_TabTimesDriveImpact (0.00s)
--- FAIL: TestPunishHitTypesForGuardType_TwoValuesPerTab (0.00s)
--- FAIL: TestAdoptablePunishHitTypes_FourValues (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/model	0.009s
--- FAIL: TestM4309_List_MaterializedLookupUsesTabHitType (0.00s)
--- FAIL: TestM4312_List_FourPunishHitTypesGoToTheirTabs (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/service/punishlist	0.012s
--- FAIL: TestM4310_UpdateWithKeyChange_AdoptedHitType (0.10s)
--- FAIL: TestM4312_Materialize_TabTimesDriveImpactMatrix (0.05s)
FAIL	github.com/plexiblinp/tacpendium/internal/service/combo	4.460s
--- FAIL: TestM4310_AddPunish_OnlyPunishCounterVersions (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/service/punishfinder	0.399s
--- FAIL: TestM4312_ListMaterializedBaseComboIDs_TabHitTypeSet (0.01s)
--- FAIL: TestM4310_AddPunishIfHitTypeIn (0.01s)
FAIL	github.com/plexiblinp/tacpendium/internal/repository/punish	0.473s
EXIT=1

$ make test-web-related F="src/constants/punish.ts" > break-web.txt 2>&1; echo "EXIT=$?"
 FAIL  src/constants/punish.test.ts > M43-12 タブ ⇄ hit_type の対応 > just_parry / drive_impact=true → drive_impact_just_parry_punish_counter
 FAIL  src/constants/punish.test.ts > M43-12 タブ ⇄ hit_type の対応 > タブの区分は 2 値ずつ
 FAIL  src/constants/punish.test.ts > M43-10 採用のボタンの種類 > 採用できる区分は両タブの PC 4 値だけ(通常版 ・壁やられ ・スタン ・未設定は不可)
 FAIL  src/constants/punish.test.ts > M43-10 採用のボタンの種類 > drive_impact_just_parry_punish_counter / just_parry / adopted=false → adopt
 FAIL  src/constants/punish.test.ts > M43-10 採用のボタンの種類 > drive_impact_just_parry_punish_counter / just_parry / adopted=true → adopted
 （ほか 3 件。計 8 件）
 Test Files  1 failed | 10 passed (11)
      Tests  8 failed | 242 passed (250)
EXIT=2
```

**エディタの並びを壊す**（`fullRowValues={HIT_TYPE_FULL_ROW_VALUES.filter(() => false)}`＝行の幅いっぱいにしない）→ E2E が赤:

```text
$ make e2e-only P="m43-12-drive-impact-punish" > break-e2e.txt 2>&1; echo "EXIT=$?"
  ✘  4 … 新しい値は 1 行を丸ごと使い、他の 8 個の大きさを変えない(PC 1280)
  ✘  6 … 新しい値は 1 行を丸ごと使い、他の 8 個の大きさを変えない(スマホ 390)
    Expected: <= 1
    Received:    628.5
    Expected: <= 1
    Received:    156
  2 failed
  3 passed (37.7s)
EXIT=2
```

**戻した後**（どちらも退避した写しで戻した）。どちらの破壊確認の後も、出力にあるのは実装に入れる前の E2E の 2 ファイルだけで、`internal/` ・`web/src/` の差分は無い:

```text
$ git status --short
 M web/e2e/m44-03-editor-tabs.spec.ts
?? web/e2e/m43-12-drive-impact-punish.spec.ts
```

---

## 5. 自己テスト（段 (ii)）

**着手後 1 回目**（実装のコミット `a47a0a4`。出力はファイルへ全量落とした）:

```text
$ make test-go-debug > ii-go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" ii-go.txt ; grep -cE "^ok " ii-go.txt
0
71
$ make test-web > ii-web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  256 passed (256)
      Tests  3403 passed (3403)
$ make e2e > ii-e2e.txt 2>&1; echo "EXIT=$?"
EXIT=2
Running 476 tests using 1 worker
  ✘  466 … e2e/m48-08-punish-preset-alias.spec.ts:102:3 › … マイリスト: 相手の必殺技と、採用コンボの始動技の横に表記が出る
    Locator:  getByTestId('punish-move-preset-alias').nth(1)
    Expected: "623LP"
    Received: "236HP"
  1 failed
  475 passed (8.8m)
```

- **E2E の 1 件は本サブの spec が原因だった。** 新しい spec `m43-12-drive-impact-punish.spec.ts` は、ryu × ken のジャストパリィのタブに PC 版の採用を残していた（`drive_impact_just_parry_punish_counter` の採用。相手技は `hadoken_heavy`＝236HP）。後に走る `m48-08` は、ジャストパリィのタブのマイリストの 2 つ目の表記を「623LP」と仮定している。⇒ 残った採用の分だけ並びがずれた。
  - 直し方: 本 spec が作ったコンボ（基底 ・生成物）を `afterAll` で消す（`m48-08` の `afterAll` と同じ形。論理削除したコンボはマイリストに出ない）。`eced973`。
  - 確かめた結果: 2 本を同じ順で回した。

    ```text
    $ make e2e-only P="m43-12-drive-impact-punish m48-08-punish-preset-alias" > e2e-fix.txt 2>&1; echo "EXIT=$?"
    EXIT=0
      8 passed (35.1s)
    ```

**着手後 2 回目**（`eced973`。E2E の全数を回し直した）:

```text
$ make e2e > ii-e2e2.txt 2>&1; echo "EXIT=$?"
EXIT=0
Running 476 tests using 1 worker
  476 passed (8.8m)
```

**取り込み（Phase C・`31b5ce7`）の後にもう一度全数**（段 (ii) の記録はこちらが正）:

```text
$ make test-go-debug > c-go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" c-go.txt ; grep -cE "^ok " c-go.txt
0
71
$ make test-go > c-go-nodebug.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" c-go-nodebug.txt ; grep -cE "^ok " c-go-nodebug.txt
0
70
$ make test-web > c-web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  256 passed (256)
      Tests  3406 passed (3406)
$ make e2e > c-e2e.txt 2>&1; echo "EXIT=$?"
EXIT=0
Running 476 tests using 1 worker
  476 passed (8.5m)
```

- 取り込みで Vitest は 3,403 → 3,406（`PunishTree.test.tsx` の M43-12 の 3 本。レビュー 中-3）。Go の非 debug（70 パッケージ）は `internal/api/debug` を除いた集合。

- **Vitest は 3,388 → 3,403（+15。取り込み後 3,406）**。足したのは 3 ファイルのテストである: `punish.test.ts`（対応表 ・理由コード ・title ・採用のボタンの行）／ `OptionButtonGroup.test.tsx`（`fullRowValues` 2 本）／ `ComboEditorBasicFields.test.tsx`（新しい値のボタン 1 本）。ファイルごとの内訳は数えていない（件数の正は上の出力）。
- **E2E は 476 件**。本サブで足したのは新しい spec の 5 件。着手前の全数は回していないので、着手前は 471 件と見込まれる（推測）。
- **Go の新しいテスト**:
  - `internal/model/punish_test.go`（タブ × インパクト始動 ・区分 ・4 値）
  - `internal/service/combo/materialize_drive_impact_test.go`（4 通り ・ダメージが空 ・FR301 ・始動技なし）
  - `internal/service/punishlist/m43_12_drive_impact_tab_test.go`（4 値がそれぞれのタブへ）
  - `internal/service/punishfinder/m43_12_starter_category_test.go`（始動技ノードの `category`）
  - `internal/repository/punish/m23_03_reference_exclusion_test.go` の `TestM4312_ListMaterializedBaseComboIDs_TabHitTypeSet`（区分の IN ・空の集合）
  - 既存のテストの更新: M43-10 の 3 本（DI-PC を拒否 → 通る）・CSV の 3 本 ・一覧の絞り込み 1 本 ・materialize の対象外 1 本
- **E2E の型検査**: `cd web && pnpm typecheck:e2e` → EXIT=0。
- **フロントの型検査**: `cd web && pnpm lint` → EXIT=0。

---

## 6. 変更統計（`git diff --stat 2306601`）

Phase D の後（本節を書いた時点の作業ツリー。本報告の行数だけは、この後の追記で増えうる）:

```text
 .../20261018-m43-12-design-exceptions.md           | 196 +++++++++++
 docs/progress/M43-12-completion-report.md          | 361 +++++++++++++++++++++
 docs/progress/m43-12-review.md                     | 131 ++++++++
 docs/progress/progress-log.md                      |   6 +
 internal/model/combo.go                            |  14 +-
 internal/model/punish.go                           |  77 +++--
 internal/model/punish_test.go                      |  58 ++++
 internal/repository/combo/repository_test.go       |   3 +-
 internal/repository/punish/crud.go                 |  25 +-
 .../punish/m23_03_reference_exclusion_test.go      |  48 ++-
 .../punish/m43_10_combo_hit_type_test.go           |  12 +-
 internal/repository/punish/queries.go              |   9 +-
 internal/repository/punish/repository.go           |   7 +-
 internal/repository/punish/repository_test.go      |   2 +-
 internal/repository/punish/scan.go                 |  14 +-
 .../combo/m43_10_adopted_hit_type_change_test.go   |   5 +-
 internal/service/combo/materialize.go              |  95 ++++--
 .../service/combo/materialize_drive_impact_test.go | 167 ++++++++++
 internal/service/combo/materialize_test.go         |   5 +-
 internal/service/combo/service.go                  |   4 +-
 internal/service/combo/update_with_key_change.go   |   5 +-
 internal/service/comboio/csvcore/csvcore_test.go   |   6 +-
 internal/service/comboio/csvcore/enum_sync_test.go |   1 +
 internal/service/comboio/csvcore/rules.go          |   3 +-
 .../punishfinder/m43_10_adopt_pc_only_test.go      |   5 +-
 .../punishfinder/m43_12_starter_category_test.go   |  32 ++
 internal/service/punishfinder/service.go           |  44 +--
 internal/service/punishfinder/service_test.go      |  13 +-
 .../punishlist/m31_01_materialized_flag_test.go    |  17 +-
 .../punishlist/m43_12_drive_impact_tab_test.go     |  47 +++
 internal/service/punishlist/service.go             |  42 ++-
 internal/service/punishlist/service_test.go        |   7 +-
 internal/service/validation/combo.go               |   4 +-
 scripts/check-enum-sync.sh                         |   6 +-
 web/e2e/m43-12-drive-impact-punish.spec.ts         | 260 +++++++++++++++
 web/e2e/m44-03-editor-tabs.spec.ts                 |   4 +-
 web/src/constants/combo-list.ts                    |  19 +-
 web/src/constants/punish.test.ts                   | 103 +++++-
 web/src/constants/punish.ts                        | 100 ++++--
 web/src/features/combo/components/ComboEditor.tsx  |   5 +-
 .../components/ComboEditorBasicFields.test.tsx     |  29 +-
 .../combo/components/ComboEditorBasicFields.tsx    |  12 +-
 .../combo/components/OptionButtonGroup.test.tsx    |  43 +++
 .../combo/components/OptionButtonGroup.tsx         |  12 +
 web/src/features/combo/labels.ts                   |  23 +-
 web/src/features/combo/optionButtons.test.ts       |   3 +
 .../features/punish/components/PunishList.test.tsx |   2 +
 web/src/features/punish/components/PunishList.tsx  |   6 +-
 .../features/punish/components/PunishTree.test.tsx |  51 +++
 web/src/features/punish/components/PunishTree.tsx  |  23 +-
 web/src/features/punish/types.ts                   |   6 +-
 web/src/locales/en.json                            |   6 +-
 web/src/locales/ja.json                            |   6 +-
 53 files changed, 1966 insertions(+), 218 deletions(-)
```

- **新規のつもりのファイルは、すべて `+` だけである**（`E-225` の観点で読んだ）: `punish_test.go` ・`materialize_drive_impact_test.go` ・`m43_12_starter_category_test.go` ・`m43_12_drive_impact_tab_test.go` ・`m43-12-drive-impact-punish.spec.ts` ・本報告 ・レビュー報告 ・設計伝達レポート。
- `migrations/` ・`docs/design/` ・`docs/handover/followup-backlog.md` ・`go.mod` ・`web/package.json` は変えていない。

---

## 7. 開発者の手動確認（§7.1-4）——2026-10-18 実施

確認の項目は、開発者へ渡した 8 項目である（指示書 §7.1-4 の 4 点を手順に割り、従来の振る舞いの対照 8 を足した）。開発者の返答（逐語）＝「確認1,2,4,5,6,7,8は問題なし。確認3はできなかった。」

| # | 確かめること | 結果 |
|---|---|---|
| 1 | PC 幅: 新しい値が 3 行目に 1 つだけ行の幅いっぱいに並び、他の 8 個の大きさ ・並びが変わらない。選べて、数字キー `9` でも選べる | **問題なし** |
| 2 | スマホ幅（640px 未満）: 2 列の格子で、新しい値は最下段で行の幅いっぱい。他は崩れない | **問題なし** |
| 3 | ヒット種別が空の既存コンボを編集で開くと、末尾の別の行に「(未指定)」が出て、数字キー `0` で選べる | **確かめられなかった**（該当する既存の行が無い等。自動テスト〔`ComboEditorBasicFields.test.tsx` の「hit_type が NULL の既存行を開くと、末尾に『(未指定)』が出て選ばれている」〕で代替） |
| 4 | ガードのタブで、インパクト始動のコンボを変換 → 「パニッシュカウンター(インパクト)」・ダメージは元のまま ・トースト ・ガードのタブに出て採用 | **問題なし** |
| 5 | ジャストパリィのタブで同じ → 新しい値 ・ジャストパリィのタブにだけ出る | **問題なし** |
| 6 | 既存の `drive_impact_punish_counter` の採用が、第 3 セクションではなくガードのタブに出る | **問題なし** |
| 7 | 確定反撃サーチのツリーで、ドライブインパクトの始動技の下の「このコンボを新規登録する」→ タブのインパクトの値が入ってロックされる | **問題なし**。ただし、インパクトと関係のない欠陥が 1 つ見つかった（§8.5。設計伝達レポート §4 へ） |
| 8 | （対照）インパクト以外の始動技では従来どおり（ガードはノーマルなら 20% 加算 ・ジャストパリィは写す） | **問題なし** |
| — | §3.3-7 の件数 | **combos 0 件 ・combo_punishes 0 件**（開発者が既定の DB〔`/home/node/.local/share/tacpendium/tacpendium.db`〕を読み取り専用で調べた） |

- スクリーンショット（`hit-type-1280.png` ・`hit-type-390.png`）は開発者へ送った（レビュー Q-1）。

### 7.1 追補（§8.4 の (b)）の手動確認——2026-10-18 実施

追補は 1〜8 の確認の後に入れたため、別に確かめてもらった。開発者の返答（逐語）＝「A〜Eすべて問題なし」。

| # | 確かめること | 結果 |
|---|---|---|
| A | 手動レーン ・ジャストパリィのタブ: 「登録して採用」→「パニッシュカウンター(ジャストパリィ反撃)」でロック → レシピの 1 手目にドライブインパクト →「パニッシュカウンター(インパクト、ジャストパリィ反撃)」へ変わる（ロックのまま）→ 保存で相手技の登録済み ・マイリストのジャストパリィのタブに出る | **問題なし** |
| B | 手動レーン ・ガードのタブ: 同じ手順で「パニッシュカウンター(インパクト)」・マイリストのガードのタブに出る | **問題なし** |
| C | 下げる方向: ツリーのドライブインパクトの始動技から新規登録 → 1 手目を通常の技にすると、タブの通常の値へ変わる | **問題なし** |
| D | 空へ戻す: レシピを全部消すと開いた直後の値へ戻り、キャンセルで「保存していない変更」の確認が出ない | **問題なし** |
| E | 確定反撃サーチを通らない新規登録: ヒット種別はロックされず、ドライブインパクトを入れても勝手に変わらない | **問題なし** |

---

## 8. 製造判断 ・注記

### 8.1 判断した点（ハード列に当たらないもの）

- **始動技の category を tx の中で読んだ**——「インパクト始動か」は FR301 の探索キー（生成する値）を決める前に要る。tx の外で読む案（`getMaterializeStarter` を再利用する）も考えたが、既存の 2 本のテスト（`TestMaterialize_GetStarterFails_ReturnsErrorAndRollsBack` ・`TestMaterialize_BeginTxFails_ReturnsErrorWithoutWriting`）が見ている「失敗の位置」と「tx を閉じること」（M52-04）を変えてしまう。⇒ tx を開いた直後に category だけを読む形にした。失敗すれば `err` 経由で defer の Rollback が走る。
- **ジャストパリィ ＋ インパクト始動の理由コードは `drive_impact_manual` にした**——どちらも「計算しない」なので、`just_parry_manual` に寄せる案もあった。トーストで「インパクトの確定反撃は…」と出すほうが、利用者が押したコンボ（インパクトの値ができる）と合う。
- **確定反撃サーチの始動技ノードに `category` を足した**——画面が「この始動技の下で作る PC 版はインパクトの値か」を知る手段が無かった。足さないと、ツリーの「このコンボを新規登録する」の事前入力がドライブインパクトの始動技でも通常の値になる。その値は保存の前に変えられない（ロックされる）。⇒ 利用者が新しい値を確定反撃サーチから登録できなくなる。足したのは応答の 1 フィールドだけで、要求の形は変えていない。
- **フロントの表の名前を `PUNISH_HIT_TYPE_BY_GUARD` → `PUNISH_HIT_TYPES_BY_GUARD` に変えた**——1 タブ 1 値から 1 タブ 2 値へ形が変わったため。古い名前のまま形だけ変えると、旧い前提（1 値）で読まれる。
- **`OptionButtonGroup` に `fullRowValues` を足した**——ヒット種別の値を固定で持たせず、汎用部品の口として足した（部品を 1 つに保つ M24-12 の方針）。指定しない呼び出しは className を 1 文字も変えない（`OptionButtonGroup.test.tsx` の対照のテスト）。

### 8.2 マイリストの ② 再利用可能な枠

PC 系 4 値はすべてどちらかのタブに入るようになった。⇒ サーバが返す限り、第 3 セクションに PC 系の値は来ない。② 再利用可能な枠（`splitUnclassified` の `reusable`）は空になる。枠は消していない。サーバと画面の版ずれで PC 系が来たときの受け皿として残し、コメントにそう書いた。消すかは設計卓の判断（設計伝達レポート §4）。

### 8.3 `drive_impact_punish_counter` を始動技がインパクトでないコンボにも付けられる

値の保存には、始動技の制約を掛けていない（指示書 §1.3＝既存のコンボの値を変えない）。⇒ 始動技が立ち弱 P のコンボに利用者が `drive_impact_punish_counter` を付けると、ガードのタブにそのまま出て採用できる。M43-12 より前は採用できなかった（どちらのタブにも属さなかった）。変換が作る値は始動技で決まるので、変換から誤った組み合わせは生まれない。

### 8.4 確定反撃サーチからの新規登録のヒット種別——開発者の選択 (b) で実装した（レビュー 中-2）

**経緯**: 手動レーンの「登録して採用」は、始動技を持たずにエディタへ移る（始動技はレシピの 1 手目から自動で決まる）。⇒ 当初の実装では、移る時点のタブの通常の値（`punish_counter` ／ `just_parry_punish_counter`）を入れてロックしていた。この導線は保存の後に自動で採用されるので、インパクト始動のコンボをここから登録すると通常の値で採用され、変換の規則と食い違った。

(a) ロックを外す ／ (b) 始動技を推定した後に値を決める ／ (c) followup、の 3 案を示し、**開発者が (b) を選んだ**（逐語＝「bにしたい。推定というがインパクトの時は確定でインパクト版のパニッシュカウンターになるので、あまり難しく考える必要もないはず。」）。

**as-built**（`e1d1328`）:

- `PunishTree.tsx` の `goNewCombo` は、遷移の state にタブ（`punishGuardType`）を足す（ツリーの「このコンボを新規登録する」と手動レーンの「登録して採用」の両方）。
- `ComboEditor.tsx` は、レシピの先頭の技（`autoStarterMoveId`＝保存される始動技）の `category` が `drive_impact` ならタブのインパクトの値、それ以外ならタブの通常の値へ、ヒット種別を合わせ続ける（`punishDerivedHitType` と `useEffect`）。
  - 欄はロックのままで、利用者は選ばない。
  - レシピが空のあいだと、技の一覧がまだ無いあいだは、state の値のまま（ツリーのインパクトの始動技から来たときは、既にインパクトの値が入っている）。
  - タブの無い state（M43-12 より前の形）なら従来どおり、state の値で固定する。
- 保存前の判定（`isAdoptablePunishHitType`）と `adoptsAfterCreate` は変えていない（導いた値も PC 版の 4 値に入る）。
- 判定の材料は BE の materialize と同じ（始動技の `moves.category`）。

**テスト**:

- `ComboEditor.test.tsx` に 4 本（両タブ × インパクト始動で値が変わり、その値で保存 ・採用される ／ 対照＝始動技が通常の技 ／ 対照＝タブの無い state）。
- `PunishTree.test.tsx` の 2 か所で、state にタブが載ることを主張する。
- E2E `m43-12-drive-impact-punish.spec.ts` に 1 本（手動レーン → レシピの 1 手目にドライブインパクト → 新しい値でロック ・保存 ・採用）。

**破壊確認**（`useEffect` の中を常に return させ、導出を止めた）:

```text
$ pnpm exec vitest run src/features/combo/components/ComboEditor.test.tsx -t "M43-12" > break-ce.txt 2>&1; echo "EXIT=$?"
 FAIL  … 手動レーン(just_parry): 始動技がドライブインパクトならインパクトの値になり、その値で保存 ・採用される
 FAIL  … 手動レーン(block): 始動技がドライブインパクトならインパクトの値になり、その値で保存 ・採用される
      Tests  2 failed | 2 passed | 81 skipped (85)
EXIT=1
$ make e2e-only P="m43-12-drive-impact-punish" > break-e2e2.txt 2>&1; echo "EXIT=$?"
  ✘  4 … M43-12 手動レーンの「登録して採用」はレシピの始動技でヒット種別を決める › ジャストパリィのタブ: …
    Error: expect(locator).toBeChecked() failed
    Expected: checked
    Received: unchecked
  1 failed
  5 passed (50.3s)
EXIT=2
```

どちらも退避した写しで戻した（戻した後は `punishDerivedHitType != null) return` の行が 0 件。`git status --short` には実装中の 5 ファイルだけが出て、`e1d1328` でコミットした）。

**型検査の取りこぼし**: 追補のテストを書いた後に `pnpm exec tsc --noEmit -p tsconfig.json` を回し直さずに E2E を回し、E2E のビルド（`pnpm build` の `tsc -b`）が `ComboEditor.test.tsx` の型の誤り（モックの戻り値の型が `never[]`）で止まった。モックに型を付けて直した。`pnpm exec tsc -b` と `pnpm lint` はどちらも EXIT=0。

### 8.5 開発者の手動確認で見つかった欠陥（本サブのスコープ外。設計伝達レポート §4）

確定反撃サーチのツリーの「このコンボを新規登録する」は、選んでいた始動技でレシピの 1 手目を固定しない（ロックしない）。⇒ 別の始動技で始まるコンボが、その始動技の確定反撃として登録されうる。インパクトとは関係が無く、新規登録の導線そのものの欠陥である（開発者の指摘）。開発者の補足＝前方ステップ ・前方ジャンプから何かをする場合は、2 ステップ分の登録が要る。

---

## 9. レビュー ・取り込み ・記録

- **レビュー報告書**: `docs/progress/m43-12-review.md`（Phase B。fresh subagent〔general-purpose〕。fork は使っていない）。
- **指摘の件数 ・採否**: 高 6 ・中 3 ・低 3（全 12 件）。
  - 採用 11（高-1〜6 ・中-1〜3 ・低-2 ・低-3）。高-6 は開発者の手番（§7）を待つ完了の条件、中-2 は一部採用（報告の表記を直し、振る舞いは設計卓へ回した＝§8.4）。
  - 不採用 1（低-1。`constants/` から `@/features` を import すると依存の向きが逆になる）。
  - **「高」の不採用は 0 件。**
  - 採否と理由は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。取り込みのコミットは `31b5ce7`。
- **再レビューの往復**: 0 回。未解消のまま停止した項目は無い（§J 行の原稿なし）。
- **Phase D**: `docs/progress/progress-log.md` の末尾へ索引行を足した。設計伝達レポート `docs/handover/design-reports/20261018-m43-12-design-exceptions.md` を作った。

### 9.0 追補（§8.4 の (b) の実装）のレビュー ・取り込み ・段 (ii)

- **レビュー**: fresh subagent（general-purpose）が `git show e1d1328` を見て、`m43-12-review.md` の末尾「追補レビュー」へ書いた。**高 0 ・中 2 ・低 3**（全 5 件）。**採用 5 ・不採用 0。「高」の不採用は 0 件。** 取り込みは `c41e34b`（中-1＝レシピが空なら遷移の値へ戻す ／ 中-2＝下げる方向のテスト ／ 低-1〜3＝タブの検査を正典へ ・食い違いの対照 ・コメント）。中-1 ・中-2 のテストは、直した箇所を止めると赤になることを確かめた。再レビューの往復は 0 回。
- **段 (ii)（取り込み後・`c41e34b`。こちらが最新の正）**:

  ```text
  $ make test-go-debug > e-go.txt 2>&1; echo "EXIT=$?"
  EXIT=0
  $ grep -cE "^--- FAIL" e-go.txt ; grep -cE "^ok " e-go.txt
  0
  71
  $ make test-go > e-go-nodebug.txt 2>&1; echo "EXIT=$?"
  EXIT=0
  $ grep -cE "^--- FAIL" e-go-nodebug.txt ; grep -cE "^ok " e-go-nodebug.txt
  0
  70
  $ make test-web > e-web.txt 2>&1; echo "EXIT=$?"
  EXIT=0
   Test Files  256 passed (256)
        Tests  3412 passed (3412)
  $ make e2e > e-e2e.txt 2>&1; echo "EXIT=$?"
  EXIT=0
  Running 477 tests using 1 worker
    477 passed (9.1m)
  ```

  - Vitest は 3,406 → 3,412（`ComboEditor.test.tsx` の M43-12 の 6 本）。E2E は 476 → 477（手動レーンの 1 本）。
- **常設の検査（追補の後・本節を書いた後に回した）**: §9.1 と同じ 20 本 ＋ `go vet` ・`pnpm lint` ・`pnpm typecheck:e2e` ・ファイル指定の `check-md-emphasis`（本報告 ・レビュー報告 ・設計伝達レポート）がすべて EXIT=0（`check-md-emphasis` の検出 0 行）。

### 9.1 常設の検査（`rules-machine-checks.md` の表。リリース系の 5 本〔`check-release-archive` ・`check-release-extraneous` ・`check-release-version` ・`check-manual-images` ・`check-dist-readme`〕を除く全数）

完了報告 ・レビュー報告 ・索引行 ・設計伝達レポートを書いた後に回した。各コマンドは `bash scripts/<名前>.sh > <名前>.txt 2>&1; echo "<名前> EXIT=$?"` の形で、出力をファイルへ全量落とした。

```text
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-instruction-format EXIT=0
check-playbook-index EXIT=0
check-doc-refs EXIT=0
check-code-doc-refs EXIT=0
check-browser-storage-keys EXIT=0
check-third-party-attribution EXIT=0
check-enum-sync EXIT=0          （「結果: ベースラインどおり(増加なし)」＝29）
check-import-order EXIT=0
check-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0      （「結果: 型に無いファイルなし」）
check-migration-license EXIT=0
check-go-test-count1 EXIT=0
check-public-snapshot EXIT=0
check-followup-backlog EXIT=0
check-change-number-sync EXIT=0
app-build-supplychain-check --self-test EXIT=0
go vet EXIT=0
go vet -tags=debug EXIT=0
pnpm lint EXIT=0
pnpm typecheck:e2e EXIT=0
check-md-emphasis(ファイル指定: M43-12-completion-report.md ・m43-12-review.md ・20261018-m43-12-design-exceptions.md) EXIT=0（検出 0 行）
```

- **本節を書き足した後に、完了報告を入力に取る 4 本をもう一度回した**——結果は下の 1 行（コミット直前）。

```text
check-progress-log-index EXIT=0 / check-completion-report-md-emphasis EXIT=0 / check-doc-inventory EXIT=0 / check-md-emphasis(files) EXIT=0
```

---

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 起票していない（設計卓が受理の手番で採番する）。⇒ registry ・ボードの写しの直しは無い。
- **マイグレ連番**: 消費していない。
- **版を上げた文書**: なし（製造は設計書を編集していない）。
- **設計卓の手番で要るもの**: `SUPP-001` §3.2 の `hit_type` の行（9 値）・`DES-002`（materialize の理由コード ・始動技ノードの `category`）・`DES-005`（ヒット種別のボタン ・§5.20 ・§5.21）・`DES-006`（`VAL-C17` の値の列挙 ・§2.7 の許可リスト ／ 対象外リストの表）。原稿は設計伝達レポート §6。followup `di-punish-counter-not-adoptable` を閉じる。
- **`progress-log.md` の索引行 ・設計伝達レポート**: 追記 ・作成済み（§9）。
- **`docs-map.md`**: 再生成していない（設計卓が行う＝`D-979`）。新しい設計伝達レポート 1 本が次の再生成で載る。
