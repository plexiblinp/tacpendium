# M43-15 完了報告書：確定反撃の改善の束（ツリーの照合でレーンを区別する ／ 手動確認レーンの戻りにフォーカス ／ もう一方のタブの PC 版の行を出さない ／ マイリストの空の ② を消す）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M43-15-punish-tree-lane-and-screen-fixes.md` v1.0.0 |
| ブランチ | `claude/m43-15`（セッションは `main` で始まった。開発者の許可を得て `git branch claude/m43-15` で名前を付けた＝`remote-ops.md` §6.1.1） |
| 着手基点 | `9fa3186` |
| 最終コミット（本報告の前） | `40f0811`（取り込み前）→ `e61fc5b`（取り込み後） |
| レビュー | `docs/progress/m43-15-review.md`（fresh subagent。高 3 ／ 中 1 ／ 低 4。**「高」の不採用は 0 件**〔高-2 ・中-1 は開発者の決定を得て採用〕。取り込みは `e61fc5b`。再レビューの往復は 0 回） |
| 作成日 | 2026-10-21 |

---

## 0. Plan の承認（§9.4 の決定）

Plan Mode で計画を出し、開発者が承認した。§9.4 の 2 点は `AskUserQuestion` で聞いた。回答を逐語で引く。

| 問い | 開発者の回答（逐語） |
|---|---|
| §9.4-1 もう一方のタブの PC 版を絞る場所 | **「(a) Go で絞る (Recommended)」** |
| §9.4-2 手動確認ノードの目印の形 | **「(a) focusLane=manual (Recommended)」** |

**レビューの取り込みで開発者に確かめた 2 点**（同じく `AskUserQuestion`。逐語）：

| 問い | 開発者の回答（逐語） |
|---|---|
| 高-2 空中の始動技の飛び込みコンボ（[ジャンプ強K, 立ち強P, …] など）の扱い | 初回＝「具体的にどんな技が対象になるか例を出してください。それを見て判断。」→ 例を示した後＝「どちらが推奨ですか？まだ利用者はあまりいないアプリなので今後のことを考えた方をとりたい」→ 推奨を示した後＝**「ジャンプ経由に出す (Recommended)」** |
| 中-1 ③ の番号 | 初回＝「指示書の今のままに意図はあったと思いますか？詰めるほうが自然に思えますが…」→ 見立てを示した後＝**「③ を ② に詰める (Recommended)」** |

- **撤退条件（§9.3）には当たらなかった。** 1＝始動技のノードは `Lane` を持ち（`StarterNode.Lane`）、コンボのレシピは既存の `FindStepsForCombos` で引ける ⇒ 応答の形を変えずに Go で照合できる。2＝採用の情報（`adoptedSet`）は pass 2 のループに既に届いている。

---

## 1. §3.3 の実査結果（設計伝達レポート §1 の材料）

### 1.1 `M43-14` のマージ（§3.3-1）

main に在る（実装 `ea595ad` ・`3826b5f` ・取り込み `e85395d` ・受理 `09cde59`）。

### 1.2 照合の今の形（§3.3-2）

- `internal/service/punishfinder/service.go` の pass 2（着手時 :323-366）。`s.combos.List(ListFilter{CharacterID, StarterMoveIDs})` の結果を `byStarter[*c.StarterMoveID]` に入れ、各始動技ノードへ `byStarter[st.MoveID]` を付けていた。**キーは始動技の id だけ**であり、レーン ・レシピ ・ヒット種別は見ていない。⇒ 同じ始動技の `ground` ・`dash` ・`jump` の各ノードに同じ一覧が付いていた。
- ノードのレーンは `buildStarters`（着手時 :420-460）がフレームから決め、`StarterNode.Lane` に載る。`combo.List` はステップを読まない（`Steps=nil`）。
- **手動確認レーンの `registeredCombos` はこの照合を通らない**（`ListPunishEntries` を相手技ごとに引いて `manualNode` へ付ける。着手時 :223-245 の注記どおり意図された設計）。⇒ 本サブでも触っていない。

### 1.3 レーンの判定に使える既存の関数（§3.3-3）

- **Go には無かった。** 移動の code の定数（`model.MoveCodeDashForward` ・`MoveCodeJumpForward` ・`MoveCodeJumpNeutral`）は在るが、レシピからレーンを決める関数は無い（`punishfinder/constants.go` の `movementSystemCodes` は相手技の除外用で、後ろ移動も含む）。
- **フロントは `web/src/features/combo/lockedLead.ts`** の `LEAD_MOVEMENT_CODES`（`dash_forward` ・`jump_forward` ・`jump_neutral`）と `isAnchoredRecipe(steps, moves, anchorMoveId)` が同じ規則を持つが、真偽を返すだけでレーンは返さなかった。
- ⇒ 指示書 §4.1 の後段に従い、**Go に 1 つ作り（`comboLane`）、フロントの同じ規則と同じ入力で同じ答えになることを共有のケース表で示した**（§2.3 判断 1）。

### 1.4 タブごとの PC 版の値の集合（§3.3-4）

| タブ | 通常始動 | インパクト始動 |
|---|---|---|
| ガード（`block`） | `punish_counter` | `drive_impact_punish_counter` |
| ジャストパリィ（`just_parry`） | `just_parry_punish_counter` | `drive_impact_just_parry_punish_counter` |

- Go の正典＝`internal/model/punish.go` の `punishTabs`（`PunishHitTypesForGuardType` ・`AdoptablePunishHitTypes`）。`punishHitTypes` は `internal/service/punishlist/service.go` の 4 値の和。
- フロント＝`web/src/constants/punish.ts` の `PUNISH_HIT_TYPES_BY_GUARD` ・`punishHitTypesForGuard` ・`PUNISH_COUNTER_HIT_TYPES`（同じ表から作る 4 値）。

### 1.5 手動確認レーンの「登録して採用」の今の往復（§3.3-5）

- `PunishTree.tsx` の手動確認レーンのボタンは `goNewCombo({opponentLabel}, {opponentMoveId})` を呼び、`returnNode` を渡していなかった ⇒ `punishReturn` は素の `/punish/search?self=&opp=&guard=`。
- 自動採用＝`ComboEditor.tsx` の保存後に `addPunishMut.mutateAsync({comboId, opponentMoveId})`（変えていない）。保存後の `withRegisteredCombo` は `focusOpp` の無い URL を変えないため、戻っても何も開かず、スクロール ・フォーカス ・札は無かった。手動確認ノードは畳めない形で常に開いており、「登録済みの確定反撃」の行には `data-*` も `tabIndex` も無かった。
- `returnTarget.ts` に手動確認ノードの種類を足す案は (a) `focusLane=manual` ／ (b) 別のクエリ を並べ、開発者は (a) を選んだ（§0）。

### 1.6 マイリストの第 3 セクションの振り分け（§3.3-6）

- `web/src/features/punish/components/PunishList.tsx` の `splitUnclassified`。`PUNISH_COUNTER_HIT_TYPES` に当たれば ②、`hasMaterializedVersion` なら ③、それ以外 ①。
- ② に入りうる値＝`PUNISH_COUNTER_HIT_TYPES` の 4 値。サーバの第 3 セクションの述語は「4 値のどれでもない」（`punishlist` の `!punishHitTypes[...]`）であり、両者は同じ 4 値 ⇒ ② はサーバが返す限り空。
- **② の文言は i18n のキーではなく、TSX の日本語の直書きだった**（ja ・en の locale に消すキーは無い。`web/src/locales/en.json` の「Reusable setup candidates」はセットプレイのもので無関係）。

### 1.7 影響を受ける既存のテスト ・E2E（§3.3-7）

- **同じコンボが 2 つのレーンに出ることを前提にしたもの＝無し**（Go ・Vitest ・E2E とも）。ステップの無いコンボを DB に入れて相手技の下で探す Go のテスト（`service_test.go` の `TestScan_MaterializedFlagDoesNotDependOnOpponentMove` ・`m23_03_*`）は、ステップ無し＝`ground` の規則で `ground` のノードに出るため、そのまま緑だった（直していない）。
- ② の枠を描くことを前提にしたもの＝`PunishList.test.tsx` の 4 本（§3 で直した）。手動確認レーンの戻り URL に目印が無いことを前提にしたもの＝`PunishTree.returnTarget.test.tsx` の 1 本 ・`returnTarget.test.ts` の 1 本（§3 で直した）。
- E2E で ② を参照するものは無い。`m18-03c-drainage.spec.ts` B（手動確認レーンの保存の後の URL）は目印を読んだら消すため、そのまま緑だった。

### 1.8 段 (ii) の基準値（§3.3-8）

着手基点 `9fa3186` を `git archive` で書き出した木で採った（★作業木で回した初回は、実装の途中の編集を拾ってビルドが落ちたため捨てた）。

```text
$ go test -count=1 -tags=debug ./...            （基点の木）  EXIT=0 ／ ok 71 ／ FAIL 0
$ go test -count=1 -tags=debug -v ./...         （基点の木）  EXIT=0 ／ --- PASS 1992 ／ --- SKIP 8 ／ --- FAIL 0
$ make test-web                                 （作業木。web/ を触る前）  EXIT=0
 Test Files  262 passed (262)
      Tests  3511 passed (3511)
```

E2E 全数の基準値は採っていない。`M43-14` の完了報告の 487 本（同じ main の上）を比べる相手にした。

---

## 2. 変更したファイル

```text
$ git diff --stat 9fa3186 HEAD -- . ':!docs'     （取り込み後 e61fc5b。文書を除く）
 .../infra/migration/canary_punish_scan_test.go     |   4 +
 internal/model/move.go                             |   8 +-
 internal/service/punishfinder/lane.go              |  59 ++++
 internal/service/punishfinder/lane_test.go         | 244 +++++++++++++++++
 internal/service/punishfinder/service.go           |  31 ++-
 internal/service/punishfinder/service_test.go      |  17 ++
 .../punishfinder/testdata/combo_lane_cases.json    |  17 ++
 internal/service/punishlist/service.go             |   6 +-
 web/e2e/m18-03b-materialize.spec.ts                |  13 +-
 web/e2e/m43-15-punish-tree-lane.spec.ts            | 304 +++++++++++++++++++++
 web/src/constants/punish.test.ts                   |  27 ++
 web/src/constants/punish.ts                        |   7 +-
 web/src/features/combo/components/ComboEditor.tsx  |   3 +-
 .../features/combo/lockedLead.lane-sync.test.ts    |  81 ++++++
 web/src/features/combo/lockedLead.ts               |  37 ++-
 .../features/punish/components/PunishList.test.tsx |  68 ++---
 web/src/features/punish/components/PunishList.tsx  |  71 ++---
 .../components/PunishTree.returnTarget.test.tsx    |  81 +++++-
 web/src/features/punish/components/PunishTree.tsx  | 106 +++++--
 web/src/features/punish/returnTarget.test.ts       |  40 ++-
 web/src/features/punish/returnTarget.ts            |  61 +++--
 web/src/features/punish/types.ts                   |   2 +-
 web/src/pages/PunishSearchPage.tsx                 |   1 +
 23 files changed, 1131 insertions(+), 157 deletions(-)
```

- **新規のファイル 5 本（`lane.go` ・`lane_test.go` ・`combo_lane_cases.json` ・`m43-15-punish-tree-lane.spec.ts` ・`lockedLead.lane-sync.test.ts`）はどれも `+` だけである**（作る前に同名が無いことを `ls` で確かめた。教訓 `E-225`）。
- `migrations/` ・`docs/design/` ・`docs/handover/` ・`go.mod` ・`web/package.json` は変えていない。

### 2.1 (A) 照合のレーン（Go）

- `internal/service/punishfinder/lane.go`（新規）の `comboLane(steps, starterMoveID)`：ステップが 2 つ以上 ・2 手目の技が始動技 ・1 手目の code が `dash_forward` → `dash` ／ `jump_forward` ・`jump_neutral` → `jump` ／ それ以外 → `ground`（ステップ無し ・始動技から始まる ・後ろ移動 ・1 手目が技でない を含む）。
- `ComboLister` に既存の `FindStepsForCombos` を足し、pass 2 でコンボのレシピを 1 回のクエリで引く。始動技のノードには `comboLane(...) == st.Lane` のコンボだけを付ける。
- `internal/model/move.go` の `MoveCodeJumpNeutral` の注記「BE は名指ししない」は失効したため直した（BE の `leadMovementLanes` が名指しするようになった）。

### 2.2 (C) もう一方のタブの PC 版（Go・開発者の決定 (a)）

- pass 2 で、`hitType` がもう一方のタブの区分（`AdoptablePunishHitTypes()` − `PunishHitTypesForGuardType(tab)`。`lane.go` の `otherTabPunishHitTypes`）で、かつ**この相手技に未採用**のコンボを載せない。この相手技に採用済みなら載せる（解除の手段を消さない）。
- 応答の形は変えていない。画面の `punishAdoptButton` の `adopted_other`（「（ガード）」「（ジャストパリィ）」付きの解除）はそのまま効く。

### 2.3 (B) 手動確認レーンの戻り（フロント・開発者の決定 (a)）

- `returnTarget.ts`：`PUNISH_RETURN_LANE_MANUAL = "manual"`。`PunishReturnNode` を「成立ツリー（相手技 ・始動技 ・レーン）／ 手動確認（相手技 ・`manual`）」の共用体にした。`buildPunishReturnUrl` は `manual` のとき `focusStarter` を書かない。`parsePunishReturnTarget` は `manual` なら相手技だけを要り、それ以外は今までどおり 3 つが要る（壊れた値は `null`＝何もしない）。`withRegisteredCombo` は `focusOpp` を見るだけなので変えずに効く。
- `PunishTree.tsx`：「登録して採用」が `{opponentMoveId, lane: "manual"}` を渡す。`findReturnNode` は `manual` のとき `manualReviewNodes` から相手技で引く。フォーカスの effect は、キャンセルなら `[data-punish-manual-register-for]`（そのボタン）、保存なら取り直したツリーに行が現れてから `[data-punish-registered-combo-id]` へスクロール ・フォーカス。探す範囲は目印の相手技の `[data-punish-manual-for]` の中（同じコンボが複数の相手技に登録されうるため）。札「今登録しました」は成立ツリーと同じ部品（`JustRegisteredBadge` に切り出した）。手動確認ノードは常に開いているので、開く操作は無い。
- `ComboEditor.tsx` は注記だけを直した（`withRegisteredCombo` が効くのは成立ツリーだけ、という記述が失効したため）。
- ブラウザストレージは使っていない（URL のクエリだけ）。

### 2.4 (D) ② の撤去（フロント）

- `PunishList.tsx`：② の見出し ・枠 ・説明 ・`reusable` の区分 ・`SectionKey` の `"reusable"` を消した。前置きの「①・②・③ に分けています」を「①・③ に分けています」にした。`splitUnclassified` は `hasMaterializedVersion` で ① と ③ に分けるだけになった。実装の時点では ① ・③ の見出しの番号を変えなかった（指示書 §4.4「① と別枠（③）は今のまま」）。**⇒ レビュー 中-1 を受けて開発者が「③ を ② に詰める」と決め、取り込みで ① ・② にした（§2.5）。**
- 変換ボタンの出し分け（`PUNISH_COUNTER_HIT_TYPES`）は今のまま。振り分けの述語は新しく書き起こしていない（むしろ振り分けはこの集合を見なくなった）。⇒ 仮に PC 系の行が第 3 セクションに来ても、① に出て変換の導線は出ず、解除は押せる。

### 2.5 レビューの取り込み（`e61fc5b`）

- **高-2（開発者の決定＝ジャンプ経由に出す）**：`lane.go` に `laneMatches(comboLane, nodeLane)` を足し、照合をこれに替えた。一致なら付ける。**jump のノードは comboLane=ground（移動を持たないレシピ）も受ける。** jump のノードを持つ始動技は空中の強攻撃だけで（`buildStarters`）、走査はこの技に ground ・dash のノードを作らないため、[ジャンプ強K, …] の飛び込みコンボの行き先は jump の 1 つに決まる。地上の始動技は規則どおり。`comboLane` と画面の `recipeLeadLane` は同じまま（共有のケース表は不変）。**指示書 §4.1 ・§9.1 と違う判断として設計伝達レポート §2-1 に挙げた。**
- **中-1（開発者の決定＝③ を ② に詰める）**：見出し「② パニッシュカウンター版を作成済みの元コンボ」・前置き「①・② に分けています」・注記 ・`PunishList.test.tsx` ・`web/e2e/m18-03b-materialize.spec.ts`（見出しの文字列）。testid は変えていない。設計伝達レポート §2-2。
- **高-1（失効した記述）**：`ComboNode.HitType` の godoc ・`punishlist` の `HasMaterializedVersion` の godoc ・`PunishList.tsx` の ① の注記 ・pass 2 の「1 回のクエリ」→「2 回」・`lane_test.go` ・JSON の `_comment` のファイル名 ・`PunishSearchPage.tsx` の目印の説明。「③」を grep で拾い、`punish.ts` ・`types.ts` の記述も直した。
- **低-2**：E2E A の条件つきのガードのタブの主張を外した（両タブの対称は Go のテストが持つ）。**低-4**：`move.go` の `MoveCodeDashForward` ・`MoveCodeJumpForward` にも `leadMovementLanes` を書いた。
- **E2E C を足した**：ryu × ken ・ジャストパリィの jump の始動技に [始動技, 立ち強P] のコンボを API で作り、jump のノードに出る。

### 2.6 設計判断（製造の判断）

1. **レーンの判定を Go に新設し、共有のケース表で画面と突き合わせた。** 案＝(i) Go に作り、両側のテストが同じ JSON（`internal/service/punishfinder/testdata/combo_lane_cases.json`・12 件）を読む ／ (ii) Go のテストに画面の答えを写す ／ (iii) 応答にレシピを足して画面で照合する。(iii) は応答の形を変える（撤退条件 1）。(ii) は写しが片方だけ直る。⇒ (i)。画面は `recipeLeadLane` を新設し、`isAnchoredRecipe` をその上に書き直した（画面の中でも規則は 1 か所）。リポジトリのルートの Go のファイルを Vitest が読む前例は `modifier-flag-labels.sync.test.ts`（推測: テストのファイル名 ・関数名は本サブで決めた）。
2. **ステップの無いコンボは `ground`。** 規則（レシピに無い移動を推測で足さない）からそのまま出る。既存の DB テストのコンボ（ステップ無し）もこれで `ground` に出る。
3. **「このタブで採用済み」は「この相手技に採用済み」で判定した。** 採用（`combo_punishes`）はガード種別を持たず、相手技とコンボの組である。ツリーのノードの `Adopted` と同じ判定であり、画面の「（ガード）」付きの解除ボタンが出る条件と一致する。別の相手技にだけ採用済みのもう一方のタブの PC 版は、この相手技の下では押せるものが無いため出さない（テスト 626 ・627）。
4. **PC 系の値の独立な定義＝`HIT_TYPE_VALUES` のうち名前が `punish_counter` で終わるもの**（推測: 定義は本サブで決めた）。`PUNISH_COUNTER_HIT_TYPES` はタブの表から作るため、それとタブを比べると恒真になる。9 値の命名で 4 値が一意に決まる。
5. **札は同じコンボ id の行すべてに出る。** 成立ツリー（`M43-14`）と同じ持ち方（コンボ id 1 つ）にした。手動確認レーンで同じコンボが 2 つの相手技に登録済みなら、両方の行に札が出る（フォーカスは目印の相手技の行だけ）。

---

## 3. テスト

| 対象 | テスト |
|---|---|
| Go | `lane_test.go`。`TestComboLane_SharedCases`（共有のケース表 12 件）／ `TestScan_CombosMatchStarterLane`（同じ始動技が `ground` と `dash` の両方のノードを持つ相手技で、[始動技] ・ステップ無し ・[後ろステップ, 始動技] は `ground` だけ、[`dash_forward`, 始動技] は `dash` だけ）／ `TestScan_CombosMatchJumpLane`（[`jump_neutral` ／ `jump_forward`, 始動技] と、取り込み後は [始動技]〔飛び込みコンボ〕も `jump` に出る。[`dash_forward`, 始動技] は出ない）／ `TestScan_OtherTabPunishCounterHiddenUnlessAdopted`（両タブで、もう一方のタブの PC 版は未採用なら出ない ・この相手技に採用済みなら出る ・別の相手技にだけ採用済みなら出ない。自分のタブの PC 版 ・normal ・未設定は出る） |
| フロント（純粋関数） | `lockedLead.lane-sync.test.ts`（共有のケース表 12 件 ＋ 0 件で素通りしない）／ `returnTarget.test.ts`（manual の往復 ・`registered` ・始動技を見ない ・壊れた目印 3 種を追加）／ `punish.test.ts`（PC 系の値はどれもどちらかのタブに入る ・逆向き ・0 件で素通りしない） |
| フロント（部品） | `PunishTree.returnTarget.test.tsx`（「登録して採用」の戻り先が目印を持つ ／ 保存で目印の相手技の行にフォーカスと札 ・成立ツリーは開かない ／ 取り直しを待つ ／ キャンセルでボタンへフォーカス ／ 相手技が無いとき何もしない）／ `PunishList.test.tsx`（② の枠を描かない ・PC 系の行でも変換の導線は出さず解除は押せる ／ ① は 0 件でも見出し ／ 見出しは ① ・②〔旧 ③〕の 2 つ） |
| E2E | `m43-15-punish-tree-lane.spec.ts`。A＝ryu × ken ・ジャストパリィで、`ground` と `dash` の両方に出る始動技に [始動技] と [`dash_forward`, 始動技] のコンボを API で作り、API と画面の両方でそれぞれが自分のレーンの下にだけ出る。もう一方のタブ（ガード）の未採用の PC 版はジャストパリィのタブに載らない（ガードのタブに `ground` のノードがあれば、そこには載る）／ B＝ken の `hadoken_light`（ガードのタブの手動確認レーン）で「登録して採用」→ 保存 → 登録した行にフォーカス ・画面内 ・札 → × で消える ／ B'＝キャンセル → 「登録して採用」にフォーカス ／ C（取り込みで追加）＝jump の始動技の [始動技, 立ち強P] が jump のノードに出る |

**§2.3 の例外条項で直した既存のテスト**（1 件ずつ）：

| テスト | 直した理由 |
|---|---|
| `PunishTree.returnTarget.test.tsx`「手動確認レーンの「登録して採用」の戻り先には目印を付けない」 | §1.2-2（手動確認レーンの戻りにフォーカス）で目印を付けるようになった。⇒ 目印を持つことを主張するテストへ置き換えた |
| `returnTarget.test.ts`「目印を持たない戻り先（手動確認レーン ・他の画面）には id を足さない」 | 同上。手動確認レーンは目印を持つようになった。⇒ 題から「手動確認レーン」を外し、`node` なしの URL の主張だけを残した |
| `PunishList.test.tsx`「パニッシュカウンター系（インパクト）は ② へ入る」 | §1.2-4（② を消す）。⇒ 「② の枠は描かない」へ置き換え、① の 0 件の見出しの主張は別のテストに分けた |
| `PunishList.test.tsx`「② には「パニッシュカウンター版を作る」を出さない」 | 同上。⇒ PC 系の行に変換の導線を出さないことは、上の置き換えたテストが主張する |
| `PunishList.test.tsx`「同じ相手技に ① と ② のコンボが混ざっていたら両方に出る」 | 同上。② が無いため消した |
| `PunishList.test.tsx`「①・②・③ は同じ段の見出しで、この順に並ぶ」 | 同上。⇒ 取り込み後は、見出しは ① ・②（旧 ③ を詰めた）の 2 つで、この順に並ぶ |
| `PunishList.test.tsx` の旧 ③ の 4 本（見出しの文字列「③ …(1 件)」・置き換え ・0 件なら出さない ・タブの種別） | 中-1（③ を ② に詰める・開発者の決定）。期待の文字列と題を ② へ |
| `web/e2e/m18-03b-materialize.spec.ts` E（見出し「③ パニッシュカウンター版を作成済みの元コンボ」） | 同上。見出しの文字列を ② へ |
| `lane_test.go` `TestScan_CombosMatchJumpLane` の 612（[始動技] は jump に出ない）| 高-2（ジャンプ経由に出す・開発者の決定）。jump に出るへ期待を直し、[前ステップ, 始動技] は出ない（613）を足した。本サブで足したテストの期待であり、既存のテストではない |

**レーンを区別しない今の振る舞いを前提にした既存のテストは無かった**（§1.7）。

---

## 4. 段 (ii) の記録

触った面は Go のサービス層（`internal/service/punishfinder` ・`punishlist` は注記だけ）・Go のモデル（注記だけ）・画面（`web/src/`）・E2E spec である（`rules-work-map` §1.1）。**取り込み後（`e61fc5b`）に回し直した記録に差し替えた**（取り込み前も同じ全数で緑だった＝Go ok 71 ・PASS 1996 ／ Vitest 3539 ／ E2E 490）。

```text
$ make test-go-debug > /tmp/claude-0/m4315/s2c-go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" /tmp/claude-0/m4315/s2c-go.txt
0
$ grep -cE "^ok " /tmp/claude-0/m4315/s2c-go.txt
71

$ go test -count=1 -tags=debug -v ./... > /tmp/claude-0/m4315/s2c-go-v.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -c "^--- PASS" ... ／ grep -c "^--- SKIP" ... ／ grep -c "^--- FAIL" ...
1996 ／ 8 ／ 0

$ go vet ./... > /tmp/claude-0/m4315/s2c-vet.txt 2>&1; echo "EXIT=$?"
EXIT=0

$ make test-web > /tmp/claude-0/m4315/s2c-web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  263 passed (263)
      Tests  3539 passed (3539)

$ make e2e > /tmp/claude-0/m4315/s2c-e2e.txt 2>&1; echo "EXIT=$?"
EXIT=0
  491 passed (9.7m)
$ grep -c "✘" /tmp/claude-0/m4315/s2c-e2e.txt
0
```

**件数の説明**（基準値 ＋ 足した本数 − 直した期待の分）：

- Go：最上位の PASS 1992 → 1996（＋4＝`lane_test.go` の関数 4 本。共有のケース表の 12 件は部分テストのため最上位に数えない。取り込みは既存の関数の中の期待を直しただけで本数は不変）。
- Vitest：262 → 263 ファイル（＋`lockedLead.lane-sync.test.ts`）。3511 → 3539（＋28）＝ lane-sync 13（0 件の検査 1 ＋ 12 件）＋ `returnTarget.test.ts` 6（manual 3 ＋ 壊れた目印 3）＋ `PunishTree.returnTarget.test.tsx` 4（追加 5 − 置き換え 1）＋ `PunishList.test.tsx` −1（追加 2 − 消した 3）＋ `punish.test.ts` 6（0 件の検査 1 ＋ PC 系 4 値 4 ＋ 逆向き 1）。取り込みは題 ・期待の文字列の変更だけで本数は不変。
- E2E：487（`M43-14` の完了報告）→ 491（＋4＝本サブの spec の A ・B ・B' ・C。C は取り込みで追加）。

段 (i) では次を回した。`cd web && pnpm exec tsc --noEmit -p tsconfig.json`（EXIT=0）・`pnpm typecheck:e2e`（EXIT=0）・`check-import-order.sh`（違反なし）・確定反撃の 2 画面の spec 14 本（`bash scripts/e2e-specs-for-route.sh /punish/search /punish/list` が出した `make e2e-only P="…"`）＝ `71 passed`・EXIT=0。取り込みの後は `make e2e-only P="m43-15-punish-tree-lane.spec.ts m18-03b-materialize.spec.ts m18-03a-punish-mylist.spec.ts"` ＝ `12 passed`・EXIT=0。

---

## 5. 破壊確認（§4.5）

### 5.1 (1) 照合からレーンの一致の条件を外す

`service.go` の `if comboLane(...) != st.Lane {` を `if false && comboLane(...) != st.Lane {` にした。

```text
$ go test -count=1 -run "CombosMatch|ComboLane" ./internal/service/punishfinder/; echo "EXIT=$?"
--- FAIL: TestScan_CombosMatchStarterLane (0.00s)
    lane_test.go:131: combo 600 が dash の下にも出ている: map[dash:[600 601 602 603] ground:[600 601 602 603]]
    lane_test.go:131: combo 602 が dash の下にも出ている: map[dash:[600 601 602 603] ground:[600 601 602 603]]
    lane_test.go:131: combo 603 が dash の下にも出ている: map[dash:[600 601 602 603] ground:[600 601 602 603]]
    lane_test.go:138: [dash_forward, 始動技] が ground の下にも出ている: map[dash:[600 601 602 603] ground:[600 601 602 603]]
--- FAIL: TestScan_CombosMatchJumpLane (0.00s)
    lane_test.go:175: 始動技から始まるレシピが jump の下に出ている: map[jump:[610 611 612]]
FAIL
EXIT=1
```

### 5.2 (1) 土台＝レーンの判定の関数を「常に `ground`」にする

`comboLane` の先頭に `return model.PunishLaneGround` を入れた。

```text
$ go test -count=1 -run "CombosMatch|ComboLane" ./internal/service/punishfinder/; echo "EXIT=$?"
--- FAIL: TestComboLane_SharedCases (0.00s)
    --- FAIL: TestComboLane_SharedCases/前ステップ_→_始動技 (0.00s)
    --- FAIL: TestComboLane_SharedCases/前ジャンプ_→_始動技 (0.00s)
    --- FAIL: TestComboLane_SharedCases/垂直ジャンプ_→_始動技 (0.00s)
--- FAIL: TestScan_CombosMatchStarterLane (0.00s)
--- FAIL: TestScan_CombosMatchJumpLane (0.00s)
FAIL
EXIT=1
```

### 5.3 （追加）もう一方のタブの PC 版の絞り込みを外す

指示書は求めていないが、§4.3 のテストが効くことを確かめた。`if c.HitType != nil && otherTab[...] && !adoptedHere {` を `if false && …` にした。

```text
$ go test -count=1 -run "OtherTab" ./internal/service/punishfinder/; echo "EXIT=$?"
--- FAIL: TestScan_OtherTabPunishCounterHiddenUnlessAdopted (0.00s)
    lane_test.go:227: ガードのタブ: 未採用のジャストパリィの PC 版 620 が出ている: [620 621 622 623 624 625 626 627]
    lane_test.go:227: ガードのタブ: 未採用のジャストパリィの PC 版 626 が出ている: [620 621 622 623 624 625 626 627]
    lane_test.go:239: ジャストパリィのタブ: 未採用のガードの PC 版 622 が出ている: [620 621 622 623 624 625 626 627]
    lane_test.go:239: ジャストパリィのタブ: 未採用のガードの PC 版 627 が出ている: [620 621 622 623 624 625 626 627]
FAIL
EXIT=1
```

### 5.4 (2) 手動確認ノードの目印の読み取りを外す

`returnTarget.ts` の `parsePunishReturnTarget` から `if (lane === PUNISH_RETURN_LANE_MANUAL) { return … }` を外した（manual は始動技が無いため `null` へ落ちる）。

```text
$ pnpm exec vitest run src/features/punish/returnTarget.test.ts src/features/punish/components/PunishTree.returnTarget.test.tsx; echo "EXIT=$?"
     × 手動確認ノードの戻り先は相手技と manual だけを持ち、読み戻せる 6ms
     × 手動確認ノードの戻り先にも保存したコンボの id を足せる 1ms
     × manual のときは始動技を見ない(付いていても読まない) 1ms
      Tests  3 failed | 28 passed (31)
EXIT=1
```

あわせて、画面の側の読み取り（`PunishTree.tsx` の `findReturnNode` が手動確認ノードを引く分岐）を `return null` にした。

```text
$ pnpm exec vitest run src/features/punish/components/PunishTree.returnTarget.test.tsx; echo "EXIT=$?"
     × 保存して戻ると、目印の相手技の登録済みの行にフォーカスと札がある(成立ツリーは開かない) 1025ms
     × 保存した行がまだ無いときは、取り直しを待ってからフォーカスする 1017ms
     × キャンセルで戻ると、その相手技の「登録して採用」にフォーカスを置く(札は無い) 1012ms
      Tests  3 failed | 11 passed (14)
EXIT=1
```

### 5.5 (3) どちらのタブにも入らない PC 系の値を一時的に足す

`web/src/constants/combo-list.ts` の `HIT_TYPE_VALUES` の末尾に `"wall_splat_punish_counter"` を足した。

```text
$ pnpm exec vitest run src/constants/punish.test.ts; echo "EXIT=$?"
     × 正典配列は 9 値で、M27-01 の 4 値 ・M43-12 の 1 値は末尾に在る 7ms
     × wall_splat_punish_counter はどちらかのタブの区分に入る 1ms
      Tests  2 failed | 46 passed (48)
EXIT=1
```

（1 本目の赤は既存の「9 値」のテストで、値を足したことそのものに反応している。本サブの主張は 2 本目。）

### 5.6 （取り込みの後に取り直した）照合の条件を外す ・jump の例外を外す ・土台

取り込みで照合が `laneMatches` に替わったため、(1) を取り直した。

```text
（照合の条件を外す＝if false && !laneMatches(...)）
$ go test -count=1 -run "CombosMatch|ComboLane" ./internal/service/punishfinder/; echo "EXIT=$?"
--- FAIL: TestScan_CombosMatchStarterLane (0.00s)
    lane_test.go:131: combo 600 が dash の下にも出ている: map[dash:[600 601 602 603] ground:[600 601 602 603]]
    lane_test.go:138: [dash_forward, 始動技] が ground の下にも出ている: map[dash:[600 601 602 603] ground:[600 601 602 603]]
--- FAIL: TestScan_CombosMatchJumpLane (0.00s)
    lane_test.go:177: [前ステップ, 始動技] が jump の下に出ている: map[jump:[610 611 612 613]]
EXIT=1

（jump の例外を外す＝laneMatches の 2 行目を return false）
$ go test -count=1 -run "CombosMatch" ./internal/service/punishfinder/; echo "EXIT=$?"
--- FAIL: TestScan_CombosMatchJumpLane (0.00s)
    lane_test.go:173: combo 612 が jump の下に無い: map[jump:[610 611]]
EXIT=1

（土台＝comboLane を常に ground）
$ go test -count=1 -run "CombosMatch|ComboLane" ./internal/service/punishfinder/; echo "EXIT=$?"
--- FAIL: TestComboLane_SharedCases (0.00s)
    --- FAIL: TestComboLane_SharedCases/前ステップ_→_始動技 (0.00s)
    --- FAIL: TestComboLane_SharedCases/前ジャンプ_→_始動技 (0.00s)
    --- FAIL: TestComboLane_SharedCases/垂直ジャンプ_→_始動技 (0.00s)
--- FAIL: TestScan_CombosMatchStarterLane (0.00s)
--- FAIL: TestScan_CombosMatchJumpLane (0.00s)
EXIT=1
```

（1 本目の出力は 600 ・602 ・603 の 3 行のうち 2 行を抜粋した。）

### 5.7 戻した後

各破壊はバックアップのファイルから戻し、毎回 `git status --short` を回した。出力はどれも空だった。

```text
$ git status --short
（5.1 〜 5.5 のそれぞれの後とも、出力なし）
（5.6 の後は、コミット前の取り込みの変更だけが残った＝M internal/model/move.go ほか 14 本。破壊に使った service.go ・lane.go はバックアップから戻し、`grep -rn "破壊確認" internal/service/punishfinder` は 0 件）
```

---

## 6. 開発者の手動確認（§7.1-4）

**合格**（2026-10-24・逐語＝「1,2,4はOK」→ 手順を出し直した後に「3と5もOKでした」）。確かめたのは次の 5 つである（手順は開発者へ渡した手順書のとおり）。

- 補足（3）：初回は「ガードタブに確定反撃に採用済み（ジャストパリィ）がまだ出ていました」との報告だった。この表示は、この相手技に**採用済み**のもう一方のタブの PC 版を出す仕様（指示書 §4.3＝解除の手段を消さない）である。両タブに同じノードが出る組（ケンの強昇龍拳 → リュウの立ち強P の「その場」）で、未採用なら出ない ／ 採用すると「（ジャストパリィ）」付きで出る ／ 外すと消える の順に確かめる手順を出し直し、合格した。
- 補足（5）：開発者の問い「前ジャンプ、ではなく、ジャンプ攻撃が最初にくる、ヒット種別通常のコンボでいいですか？」に「それで合っている」と答えた（ツリーから外すのはもう一方のタブの PC 版だけで、通常のコンボは出る）。

1. 同じ始動技の「その場」と「前方ステップ」のノードで、ダッシュが前提のコンボ（レシピが [前ステップ, 始動技, …]）が「前方ステップ」の下にだけ出る（「その場」の下には出ない）。
2. 手動確認レーンの「登録して採用」→ 保存で、同じ手動確認ノードの「登録済みの確定反撃」の保存した行に札「今登録しました」とフォーカスがある（キャンセルなら「登録して採用」にフォーカス）。
3. ガードのタブに、ジャストパリィの PC 版の未採用の行が出ない（逆も）。
4. マイリストの「区分を判定できない反撃」に「再利用可能」の枠が無い（見出しは ① 反撃に転用可能 ／ ② パニッシュカウンター版を作成済みの元コンボ）。
5. （取り込みで追加）ジャストパリィのタブで、硬直の大きい相手技（ケンの強昇龍拳など）の「ジャンプ経由」のジャンプ強K の下に、ジャンプ強K から始まる飛び込みコンボが出る。

---

## 7. 未決事項（要回答）

- なし（§6 の手動確認は合格した。③ の番号は開発者の決定で ② に詰めた＝§0）。

---

## ■ 併せて更新が要るもの

### 何を更新するか（Phase A で書ける）

| 項目 | 内容 |
|---|---|
| CHANGE 番号 | **消費しない**（製造は自採番しない＝`D-293`）。設計卓が受理の手番で起票する（`DES-002` の `GET /api/punish-finder` ・`DES-005` §5.20 ・§5.21）。原稿は設計伝達レポート §6 |
| マイグレ連番 | **消費 0 本** |
| 版を上げた文書 | なし |
| `docs-map.md` | 再生成しない（`D-979`） |
| `progress-log.md` | 索引行を足す（Phase D） |

### 実施の状態（Phase D の後に記入）

- `progress-log.md` へ索引行を追記した（`### M43-15: 確定反撃の改善の束——…（2026-10-21）`）。追記の直後に `check-progress-log-index.sh` を回して EXIT=0 だった。
- 設計伝達レポートを作成した（`docs/handover/design-reports/20261021-m43-15-design-exceptions.md`。§2 は 2 件）。
- CHANGE 番号 ・マイグレ連番は消費していない（registry ・ボードの写しの更新は無い）。

---

## 8. 常設の検査（完了報告を書き終えた後に回した）

`check-artifact-integrity.sh` を 1 本目に、`rules-machine-checks.md` の表の全数（リリース系の 5 本を除く 20 本）を、Phase D（索引行 ・本報告の「実施の状態」）を書いた後に回した。指示書 §7.3 が名指す 4 本（`check-import-order.sh` ・`check-browser-storage-keys.sh` ・`check-code-doc-refs.sh` ・`check-enum-sync.sh`）を含む。`go vet ./...` は §4（EXIT=0）。

```text
$ for n in artifact-integrity browser-storage-keys …; do bash scripts/check-$n.sh > /tmp/claude-0/m4315/post-$n.txt 2>&1; echo "check-$n EXIT=$?"; done
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
$ bash scripts/check-md-emphasis.sh <本報告> <レビュー報告> <設計伝達レポート>; echo "EXIT=$?"
EXIT=0
```

- `check-enum-sync.sh` は「ベースラインどおり(増加なし)」。`check-doc-inventory.sh` は「型に無いファイルなし」。
- 本節を書き足した後に、完了報告を入力に取る 3 本と `check-md-emphasis.sh`（3 ファイル）をもう一度回した（下）。

```text
（§8 を書き足した後に回し直した）
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-md-emphasis(3 files) EXIT=0
```
