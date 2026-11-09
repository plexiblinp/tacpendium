# M43-15 設計伝達レポート（例外のみ）——確定反撃の改善の束（ツリーの照合でレーンを区別する ／ 手動確認レーンの戻りにフォーカス ／ もう一方のタブの PC 版の行を出さない ／ マイリストの空の ② を消す）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code ／ 2026-10-21（実装直後のセッション内で作成） |
| 指示書 | `docs/instructions/M43-15-punish-tree-lane-and-screen-fixes.md` v1.0.0 |
| 実装コミット | ブランチ `claude/m43-15`（着手基点 `9fa3186`）。実装 5 コミット（`c692f46`〜`40f0811`）＋ 取り込み `e61fc5b` ＋ 文書。push 済み |
| 関連 | 完了報告 `docs/progress/M43-15-completion-report.md` ／ レビュー `docs/progress/m43-15-review.md` |
| レビューの集計 | 1 巡目＝高 3 ／ 中 1 ／ 低 4 ＝ 全 8 件・採用 6（高-2 ・中-1 は開発者の決定を得て採用）／ 不採用 2（低-1 ・低-3）・「高」の不採用 0 件。再レビュー往復 0 回（上限 2） |

本レポートは ①製造が独自に確定した実装仕様 ②契約違反の独自判断 ③製造の判断 ④残課題 に絞る。指示書どおりの部分は割愛する。**最重要は §2-1（空中技の飛び込みコンボを jump のノードに出す）と §1-1（照合の形）。**

**§2 は 2 件**（どちらも開発者の決定を得ている。受理か差し戻しかの裁定を要する）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 成立ツリーの照合（`DES-002` §4.2 `GET /api/punish-finder` ・`DES-005` §5.20）

**着手時の形**（`internal/service/punishfinder/service.go` の pass 2）：`combo.List(StarterMoveIDs)` の結果を `byStarter[*c.StarterMoveID]` に入れ、各始動技ノードへ `byStarter[st.MoveID]` を付けていた。**キーは始動技の id だけ**であり、同じ始動技の `ground` ・`dash` ・`jump` の各ノードに同じ一覧が付いていた。

**直した形**：

| 段 | 何をするか | 所在 |
|---|---|---|
| レシピを引く | `ComboLister` に既存の `FindStepsForCombos` を足し、孫コンボのステップを 1 回の IN クエリで引く（pass 2 のクエリは 2 回になった） | `service.go` pass 2 ／ `internal/repository/combo/repository.go` の `FindStepsForCombos` |
| コンボのレーン | `comboLane(steps, starterMoveID)`＝ステップ 2 つ以上 ・2 手目が始動技 ・1 手目が `dash_forward` → `dash` ／ `jump_forward` ・`jump_neutral` → `jump` ／ それ以外 → `ground`（ステップ無し ・始動技から始まる ・後ろステップ ・後ろジャンプ ・1 手目が技でない） | `internal/service/punishfinder/lane.go` |
| ノードへ付けるか | `laneMatches(comboLane, nodeLane)`＝一致なら付ける。**★jump のノードは comboLane=ground も受ける**（§2-1） | 同上 |

- **レーンの判定の在り処**：Go には無かったため `lane.go` に新設した。画面の同じ規則は `web/src/features/combo/lockedLead.ts` の `recipeLeadLane`（新設。`isAnchoredRecipe` をその上に書き直した）。**両側のテストが同じ表 `internal/service/punishfinder/testdata/combo_lane_cases.json`（12 件）を読み、同じ答えを確かめる**（Go `TestComboLane_SharedCases` ／ Vitest `lockedLead.lane-sync.test.ts`）。⇒ 片方だけ直すと赤になる。
- **`ground` だけに出るようになった行**：ダッシュが前提でもレシピが始動技から始まる地上のコンボ（`M43-13` より前に作られたもの等）は `ground` のノードにだけ出る（指示書 §4.1 のとおり。今まで `dash` ・`jump` のノードにも出ていた）。採用（`combo_punishes`）はレーンを持たないため外れない。
- **手動確認レーンの `registeredCombos` はこの照合を通らない**（相手技ごとに `ListPunishEntries` で引く。変えていない）。
- **応答の形は不変**（項目の追加 ・削除なし。ツリーに載る行の集合だけが変わる）。
- ⇒ `DES-002` §4.2 の `GET /api/punish-finder` の行に「孫コンボは始動技の id とレシピの先頭の形（レーン）で照合する」を、`DES-005` §5.20 に「始動技ノードの下には、そのレーンの形のレシピを持つコンボだけが出る（jump のノードは移動を持たないレシピも受ける）」を明文化してほしい。**同節の「孫 `ComboNode` の `hitType` は走査述語に関与しない」の記述も §1-2 で失効する。**

### §1-2 もう一方のタブの PC 版を絞る場所（開発者の決定＝§9.4-1 (a) Go）

- pass 2 で、`hitType` がもう一方のタブの区分（`AdoptablePunishHitTypes()` − `PunishHitTypesForGuardType(tab)`。`lane.go` の `otherTabPunishHitTypes`）で、かつ **この相手技に未採用**（`adoptedSet[{comboID, oppMoveID}]` が偽）のコンボを載せない。
- **「このタブで採用済み」は「この相手技に採用済み」で判定した**（採用はガード種別を持たないため）。別の相手技にだけ採用済みのもう一方のタブの PC 版は、この相手技の下では押せるものが無いため出さない（テスト `TestScan_OtherTabPunishCounterHiddenUnlessAdopted` の 626 ・627）。
- 画面の `punishAdoptButton` の `adopted_other`（「（ガード）」「（ジャストパリィ）」付きの解除）は変えていない。
- ⇒ `DES-005` §5.20 の操作 2 の「もう一方のタブの PC 版＝未採用ならボタン無し」を「未採用なら行を出さない ・採用済みなら（タブ名）付きで外せる」へ、`DES-002` §4.2 の「`hitType` は走査述語・…のいずれにも関与しない」を直してほしい。

### §1-3 手動確認ノードの目印の形（開発者の決定＝§9.4-2 (a) `focusLane=manual`）

| 項目 | as-built |
|---|---|
| クエリ | `focusOpp=<相手技 id>&focusLane=manual`（`focusStarter` は書かない）。保存なら `registered=<コンボ id>` を足す（既存の `withRegisteredCombo` がそのまま効く） |
| 読み取り | `parsePunishReturnTarget`＝`manual` なら相手技だけを要る（始動技は付いていても読まない）。それ以外は今までどおり 3 つが要る。壊れた値は `null`（何もしない） |
| 型 | `PunishReturnNode` を「成立ツリー（相手技 ・始動技 ・レーン）／ 手動確認（相手技 ・`manual`）」の共用体にした（`isManualReturnNode`） |
| 保存 | 目印の相手技の手動確認ノード（`[data-punish-manual-for]`）の中で、「登録済みの確定反撃」の保存した行（`[data-punish-registered-combo-id]`・`tabIndex=-1`）が取り直したツリーに現れてからスクロール ・フォーカス。札「今登録しました」（成立ツリーと同じ部品 `JustRegisteredBadge`。× で消せる） |
| キャンセル | その相手技の「登録して採用」（`[data-punish-manual-register-for]`）へフォーカス |
| 見つからない | 何もしない。手動確認ノードは常に開いているので、開く操作は無い |

- 正本＝`web/src/features/punish/returnTarget.ts` ・`web/src/features/punish/components/PunishTree.tsx`。ブラウザストレージは使っていない。
- ⇒ `DES-005` §5.20 の「確定反撃サーチからのコンボ新規登録」の「手動確認レーンの「登録して採用」は変えていない」を、上の戻り方へ書き換えてほしい（自動採用の契約は不変）。

### §1-4 ② を消した後の第 3 セクション（`DES-005` §5.21）

- 見出しは **① 反撃に転用可能なコンボ ／ ② パニッシュカウンター版を作成済みの元コンボ**（旧 ③ を ② に詰めた＝§2-2）。前置きは「下の ①・② に分けています」。
- 振り分け（`splitUnclassified`）は `hasMaterializedVersion` だけで ① と ② に分ける。**`PUNISH_COUNTER_HIT_TYPES` は振り分けに使わなくなった**（変換ボタンの出し分けだけが見る）。⇒ 仮に PC 系の行が来ても ① に出て、変換の導線は出ず、解除は押せる。
- **② が空であったことの固定**＝`web/src/constants/punish.test.ts`「PC 系の値はどれもどちらかのタブに入る」。PC 系は `HIT_TYPE_VALUES` のうち名前が `punish_counter` で終わる値で独立に引く（`PUNISH_COUNTER_HIT_TYPES` はタブの表から作るため、それとタブを比べると恒真になる）。
- 旧 ② の文言は i18n のキーではなく TSX の日本語の直書きだった（ja ・en の locale に消すキーは無かった）。
- ⇒ `DES-005` §5.21 の `CHANGE-248` の注記（①②③）・`CHANGE-168` の表（3 区分）・`CHANGE-273` の「② 再利用可能な枠はサーバが返す限り空になる（版ずれの受け皿として残す）」を直してほしい。

---

## §2 契約・設計に反する独自判断

### §2-1 空中技の始動技は、移動を持たないレシピ（飛び込みコンボ）も jump のノードに出す（指示書 §4.1 ・§9.1 と違う）

- **何に反したか**：指示書 §4.1「始動技のノードの下には、ノードのレーンとコンボのレーンが一致するものだけを付ける」・§9.1「レシピに無い移動を推測で足してレーンを決めること」（推測で進めてはいけない事項）。
- **なぜか**：レビュー 高-2 が見つけた。`buildStarters` は空中の強攻撃（`is_aerial=1` ・`category=normal` ・code に `jumping_heavy_`。seed で 32 キャラ 73 行）に **jump のノードしか作らない**。規則どおりだと、レシピが [ジャンプ強K, 立ち強P, …] の普段の飛び込みコンボ（通常のエディタで登録すると始動技＝ジャンプ強K になる）は、**どのノードにも出なくなる**（採用済みも含む）。開発者へ具体例（ケンの中 ・強 ・OD 昇龍拳など、ジャストパリィで硬直 39F 以上の 8 技の下）を示して確かめ、回答＝**「ジャンプ経由に出す」**（推奨を求められ、「今後のことを考えた方」として推した）。
- **推測ではない理由**：空中技はジャンプしないと出せず、走査もこの技の行き先を jump の 1 つに決めている。地上の技の「その場か前方ステップか」のような曖昧さが無い。
- **実装**：`internal/service/punishfinder/lane.go` の `laneMatches`（jump のノード × comboLane=ground も一致）。`comboLane`（規則そのもの）と画面の `recipeLeadLane` は同じまま。地上の始動技（`ground` ・`dash`）は規則どおりで、同じコンボが 2 つのレーンに出ることは無い（jump のノードを持つ始動技は `ground` ・`dash` のノードを持たない）。[前ステップ, 空中技] は jump に出ない。テスト `TestScan_CombosMatchJumpLane` ・E2E `m43-15-punish-tree-lane.spec.ts` C。
- **裁定を求めること**：受理なら `DES-005` §5.20 に「jump のノードは移動を持たないレシピも受ける」を明文化。差し戻しなら `laneMatches` の例外の 1 行を外す（テストの期待 1 件と E2E C を戻す）。

### §2-2 第 3 セクションの ③ を ② に詰めた（指示書 §4.4「① と別枠（③）は今のまま」と字面が違う）

- **何に反したか**：指示書 §4.4 ・§1.2-4「① と別枠（③）は今のまま」。
- **なぜか**：レビュー 中-1。② を消すと見出しが ① ・③ になり番号が飛ぶ。開発者に確かめた（「指示書の今のままに意図はあったと思いますか？詰めるほうが自然に思えますが…」）。製造は「今のまま」は残すもの（中身 ・解除の手段）を並べた文と読み、番号まで決めた形跡は無いと答え、回答＝**「③ を ② に詰める」**。
- **実装**：`web/src/features/punish/components/PunishList.tsx`（見出し ・前置き ・注記）・`PunishList.test.tsx` ・`web/e2e/m18-03b-materialize.spec.ts`（見出しの文字列）。testid（`punish-unclassified-already-materialized`）は変えていない。
- **裁定を求めること**：受理なら `DES-005` §5.21 の ③ の記述を ② へ。差し戻しなら見出しの文字列 1 つと前置きを戻す。

---

## §3 製造の判断

### §3-1 開発者へ確認して確定した点（Plan Mode の `AskUserQuestion`）

| 問い | 回答 |
|---|---|
| §9.4-1 もう一方のタブの PC 版を絞る場所 | (a) Go で絞る |
| §9.4-2 手動確認ノードの目印の形 | (a) `focusLane=manual` |
| レビュー 高-2 空中技の飛び込みコンボ | ジャンプ経由に出す（§2-1） |
| レビュー 中-1 ③ の番号 | ③ を ② に詰める（§2-2） |

### §3-2 推測で進めた点（指示書 §9.2）

- 名前：`comboLane` ・`laneMatches` ・`otherTabPunishHitTypes` ・`recipeLeadLane` ・`PUNISH_RETURN_LANE_MANUAL`（値 `manual`）・`JustRegisteredBadge` ・`data-punish-manual-for` ・`data-punish-manual-register-for` ・`data-punish-registered-combo-id` ・テストのファイル名。
- PC 系の値の独立な定義＝「`HIT_TYPE_VALUES` のうち名前が `punish_counter` で終わる値」（§1-4）。
- ステップの無いコンボは `ground`（規則からそのまま出る。既存の DB テストのコンボもこれで `ground` に出る）。
- 札は同じコンボ id の行すべてに出る（`M43-14` と同じ持ち方。フォーカスは目印の相手技の行だけ）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 開発者の手動確認（§7.1-4）——**合格**（2026-10-24）

- 逐語＝「1,2,4はOK」→「3と5もOKでした」。確かめたのは完了報告 §6 の 5 項目（その場 ／ 前方ステップの出し分け ・手動確認レーンの戻り ・もう一方のタブの PC 版 ・第 3 セクションに旧 ② が無い ・§2-1 の飛び込みコンボがジャンプ経由に出る）である。**⇒ 残課題ではなくなった。**
- 3 は初回に「ガードタブに確定反撃に採用済み（ジャストパリィ）がまだ出ていました」との報告があったが、採用済みの行を出す仕様（§1-2）どおりであり、未採用 → 採用 → 解除の順の手順で合格した。

### §4-2 followup の扱い（既存行の更新）

- `punish-tree-combo-lane-not-distinguished`：**解消**（§1-1 ・§2-1）。§2-1 の裁定の後に閉じる。
- `punish-manual-registration-return-no-focus`：**解消**（§1-3）。
- `punish-search-other-tab-pc-row-inert`：**解消**（§1-2）。
- `punish-list-reusable-section-now-empty`：**解消**（§1-4 ・§2-2）。

### §4-3 レビュー低指摘の繰越

- 低-1（不採用）：`FindStepsForCombos` は全ステップを引く（照合に要るのは先頭 2 手）。既存の関数を使い回す方がステップの読み方を 1 か所に保てる。量は自キャラのツリーに出る始動技のコンボだけ。
- 低-3（不採用）：Go の側に PC 系の値とタブの集合の関係の検査は足していない。Go は `punishTabs` が唯一の表で、旧 ② を作っていたのは画面であるため、画面のテストが固定する。

### §4-4 リリースノートの原稿（4 行）

- 確定反撃サーチのツリーで、前方ステップ ・ジャンプから始まるコンボはそのレーンの下にだけ出るようになりました（同じコンボが「その場」と「前方ステップ」の両方に出なくなりました）。レシピが始動技から始まる地上のコンボは「その場」にだけ出ます。ジャンプ攻撃から始まる飛び込みコンボは「ジャンプ経由」に出ます。
- 確定反撃サーチの「自動判定できない相手技」から「登録して採用」で保存すると、登録したコンボの行に「今登録しました」の印とフォーカスが付くようになりました（キャンセルなら「登録して採用」にフォーカス）。
- 確定反撃サーチのガードのタブに、ジャストパリィのパニッシュカウンター版（逆も）の未採用の行が出なくなりました。採用済みの行は今までどおり出て、外せます。
- 確定反撃マイリストの「区分を判定できない反撃」から、常に空だった「再利用可能なコンボ」の枠を消し、見出しを ① ・② にしました。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 9fa3186 -- migrations/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json web/CLAUDE.md internal/api/` は空。
- 応答の形は不変（`StarterNode` ・`ComboNode` ・`RegisteredComboNode` の項目は増減なし）。
- 自動採用の契約は不変（`ComboEditor.tsx` の自動採用の経路は注記だけの変更。E2E `m18-03c-drainage` B が緑）。
- 成立ツリーの戻り先は不変（`PunishTree.returnTarget.test.tsx` の `M43-14` の 8 本 ・E2E `m43-14-punish-registration-return` が緑）。
- 手動確認レーンの `registeredCombos` の照合は不変（`TestScan_ManualReviewShowsRegisteredCombos` が緑）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-002` §4.2 `GET /api/punish-finder`：孫コンボの照合（始動技の id ＋ レシピの先頭の形。§1-1）・もう一方のタブの未採用の PC 版を載せない（§1-2）・「`hitType` は走査述語に関与しない」の書き換え。
- [ ] `DES-005` §5.20：成立ツリーの照合とレーン（§1-1）・jump のノードは移動を持たないレシピも受ける（§2-1 の裁定）・操作 2 のもう一方のタブの PC 版（§1-2）・手動確認レーンの「登録して採用」の戻り先（§1-3）。
- [ ] `DES-005` §5.21：第 3 セクションを ① ・② の 2 区分へ（§1-4）・番号を詰めた（§2-2 の裁定）・`CHANGE-273` の「② は版ずれの受け皿として残す」の失効。
- [ ] followup 4 行を閉じる（§4-2）。
- マイグレは作っていない。番号は起票時に registry で採番。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **照合の条件を足すときは、ノードを作る側の条件と突き合わせる。** レーンの一致を足したことで、空中技（jump のノードしか持たない始動技）の [技, …] のレシピの行き先が無くなった。テストは「出るべきノードに出る」だけを見ていて、「どこにも出なくなる行」を数えていなかった。⇒ 絞り込みを足したら、「絞られた行がどこへ行くか」を全ノードの種類について数える。
- **基準値を作業木で採ると、途中の編集を拾う。** バックグラウンドの全数テストを走らせている間にソースを編集し、ビルドが落ちた結果を基準値として掴みかけた。⇒ 基準値は着手基点を `git archive` で書き出した木で採る。
- **「今のまま」は何を指すかを確かめる。** 指示書の「① と別枠（③）は今のまま」は、残すもの（中身と解除の手段）を並べた文であり、番号を固定する意図ではなかった（開発者の判断）。字面どおりにすると、番号の飛んだ見出しが画面に出た。
