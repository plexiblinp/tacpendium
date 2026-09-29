# M48-02 完了報告：コンボの画面の文言と配置（画面の分かりやすさ）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M48-02-combo-screens-wording-and-layout.md` v1.0.0 |
| 型 | 通常（画面）。**API ・スキーマ・マイグレの変更なし**（マイグレ消費 0 本）。`CHANGE-247`（反映は設計卓） |
| 実行 | `/ipf M48-02`（`implement_plan_full`）／ 2026-09-26 |
| 着手基点 | `79f3929` |
| ブランチ | `claude/jolly-einstein-kdi8bs` |
| レビュー | `docs/progress/m48-02-review.md`（fresh subagent）。高 1 ・中 3 ・低 6＝10 件。**採用 6（うち低-2 は一部）・不採用 3（中-1＝開発者の裁定 ／ 低-3 ／ 低-6）・対応不要 1（低-4）。「高」の不採用 0 件。** 再レビューの往復 0 回 |

---

## 1. Plan の承認（§9.4 の 4 点・開発者の選択の引用）

| # | 開発者の回答（逐語の要旨） | 実装 |
|---|---|---|
| §9.4-1 #2 | **「揃える＋新キー (推奨)」** | 専用の sessionStorage キー `mycombo-filters-v1`（§3-2） |
| §9.4-2 #3 | 1 回目＝「これが何の事かイメージが出来ていないので、何らかの方法で分かりやすく示してもらえますか？」→ 具体例（4 マスの A ・B ・C のコンボ）を示した 2 回目＝**「語だけ変える」**（「成立したマスあり／不成立のマスあり／未検証のマスあり」）→ **実装後に幅の衝突が判明し 3 回目**＝**「一つのコンボが複数に当てはまる～という説明があまりピンとこないと思われる。なので戻して説明も書かない。」** | **直さない（元の語のまま）**。`2f93e0b` で入れた変更を `35cca93` で取り下げた（§3-3） |
| §9.4-3 #19 | **「ボタンの導線」**。追加の依頼＝「下部のボタン（今は基本情報にある『レシピ』のみ）に、1 前、2 次、3 レシピ を用意して、そこにフォーカスが当たっている（青色の帯が出ている）時に数字入力で遷移も厳しいですか？ タブの場合、フォーカスを一々戻さないといけないので面倒です。自然にそのタブの最後の項目の次にタブ遷移できるボタンがあるとありがたいです。」 | `EditorTabNav`（§3-7） |
| §9.4-4 P-55 | **「jamie 案を採用」**＝派生の順を 流酔拳(通常→2発止め→単発) → 流酔脚(通常→2発止め) → 疾歩仙掌 → 魔身(+2→+3→+4→Lv4到達×3) → [酔いLv4]流酔拳。**レビュー中-1 の後に追加で問うた**（平らな一覧で辞書に無い技が下がる件）＝**「仮想コントローラ上の必殺技ボタンの並びは解決しているが、全技プルダウン等はそうはならない感じですね？これらの重要度は低いはずなので、対応しなくても良い。」** | `MOVE_ORDER_DICTIONARY`（§3-8・塊の規則のまま） |

> **★#3 の経緯（§9.4-2）。** 「〜のマスあり」を入れた後の E2E 全数で `m44-02` (3)「フィルタ欄は 2 段 —— 1 段目は 1 行に収まる」が赤になった。**幅 1280 の 1 段目は空き 1214px に対し 1277px が必要**（63px 超過）。元の語で 1205px（余裕 9px）、短い「成立あり」等でも 1234px（20px 超過）＝**語を 1 文字でも長くすると `M44-02` の開発者の条件と衝突する**（実測は §5-4）。ハード列（ユーザー体験）に当たるため作業を止めて問い、上の 3 回目の回答を得た。

---

## 2. DoD（指示書 §7）の充足

| # | 項目 | 充足 | 場所 |
|---|---|---|---|
| 7.1-1 | §1.2 の 9 行が、決まっている形と Plan で開発者が選んだ形どおり | ✅（#3 は開発者の裁定で「直さない」） | §3 |
| 7.1-2 | 絞り込みの結果 ・削除の動作 ・書き出しの動作 ・未保存の確認が変わっていない | ✅ | §4 |
| 7.1-3 | §4.10 の否定形確認の結果 | ✅ | §6 |
| 7.2 | 段 (ii)＝Go ・Vitest ・E2E の全数（出力を逐語で貼る） | ✅ | §5 |
| 7.3 | `ja` ／ `en` のキー数一致 ／ ブラウザストレージのキー（台帳・承認）／ §4 規約 | ✅（976 ／ 976。キーは #13 を追記＝Plan で承認） | §5-3 ・ §3-2 |
| 7.4 | `progress-log.md` 追記 ／ CHANGE-247 の as-built ／ `check-md-emphasis.sh` ／「■ 併せて更新が要るもの」／ 設計伝達レポート ／ docs-map は再生成しない | Phase D で埋める（`progress-log` ・ md-emphasis ・設計伝達レポート）。as-built は §7、併せては §8 | §7 ・ §8 ・ §10 |

---

## 3. 実装（行ごと）

### 3-1. #1 表示列「既定から変更しています（列名）」（`M48-01` 報告 §4.1 の案 A）

- `web/src/features/combo/hooks/useColumnVisibility.ts` に純粋関数 `columnsChangedFromDefault(visibility)`＝**今の既定と今の表示を比べ、違う列をメニューの並び（`COLUMN_DEFINITIONS`）の順で返す**。**保存値の形・キー（`combo-list-columns-v1`）は変えていない。** 保存値に残る旧い列（`starterSituation`）は数えない。
- `ColumnVisibilityMenu.tsx`：差分があるときだけ区切り線の下に「既定から変更しています（備考・セットプレイ数）」（列名の区切りは「・」＝モックどおり）。「リセット」→「**既定に戻す**」（en "Reset to default"）。
- **一覧とマイコンボは同じ部品**（`ComboSortDisplayRow` 経由）なので両方に効く（E2E で両面を踏んだ）。
- **判断（推測で進めた軽微な事項）**：「既定に戻す」は**差分が無くても出したまま**にした。見た目が既定と同じでも保存値を持つ人（一度触って戻した人＝`M48-01` の (B)）がおり、押すと保存値が消えて以後の既定の変更が届くようになるため。検討した別案＝差分が無いときは隠す（(B) の人が既定の変更を受け取る手段が消えるので採らなかった）。

### 3-2. #2 マイコンボの並び・ステータスの保持（揃える＋新キー）

- 新規 `web/src/features/mycombo/hooks/useMyComboViewRetention.ts`：**一覧（`useComboListFilters`）と同じ仕組み**＝初回マウント時に URL のクエリが空なら保存値から復元、URL が変わるたびに保存。キー＝sessionStorage **`mycombo-filters-v1`**。**保存・復元するのは `status` / `sort` / `order` だけ。**
- **キャラ**：画面内の手動選択を URL の `character_id` に載せた（旧は `useState`）。⇒ 詳細から履歴の「戻る」で戻ったときに残る。**保存値からは復元しない**——キャラは「同一セッションで最後に選択したキャラ」（一覧のキー＝台帳 #6・`DES-005` §4.3.1 段 2）に従う。保存値から戻すと、その後に一覧で選び直したキャラより古い選択が勝つため。
  - **検討した別案**：(a) キャラも専用キーへ保存して復元する＝上の理由で採らない ／ (b) キャラは今の `useState` のまま＝詳細から戻るとキャラが解決順へ戻り、「寄り道して戻ったときの保持を一覧と同じにする」を満たさないので採らない。
- **2 画面は混ざらない**——一覧のキーへは書かない。両画面は `sort` / `order` という同じ名前を持つため、キーを共有すると一覧の並びがマイコンボへ（逆も）入る。
- 台帳 `web/CLAUDE.md` §1 へ **#13 を追記**、#6 の注記「保持はコンボ一覧のみ」を失効として直した（`CHANGE-247` b の as-built）。`check-browser-storage-keys.sh` は緑（§5-3）。
- 失効記述の是正：`MyComboPage.tsx` と `useComboListFilters.ts`（`readSessionCharacterId` の godoc）の「戻り時のフィルタ/ソート保持は対象外（コンボ一覧のみ）」。

### 3-3. #3 成立条件（開発者の裁定で直さない）

- `2f93e0b` で絞り込み専用キー `comboList.filter.setupResultOption.*`（「成立したマスあり」等）を入れたが、§1 の経緯で `35cca93` で**全量を取り下げた**。**⇒ 着手前と同じ（`setupResult.state.*`＝成立／不成立／未検証）。** 取り下げ後に `git diff 2f93e0b~1 -- web/src/locales web/src/features/combo/components/ComboListFilters.test.tsx` が空であることを確かめた（`ComboListFilters.tsx` に残る差分は P-55 の 5 行だけ）。

### 3-4. #4 削除系のラベル（開発者の逐語どおり・ラベルだけ）

| 場所 | 旧 | 新 | キー |
|---|---|---|---|
| コンボ詳細の操作バー | 削除 | **コンボを削除** | **新キー** `comboDetail.deleteCombo`（en "Delete combo"） |
| セットプレイのカード（ゴミ箱へ移す） | ゴミ箱へ移動 | **セットプレイを削除** | `setup.delete.action`（en "Delete setplay"） |
| セットプレイのカード（紐付けを外す） | 紐付け解除 | **コンボから紐付け解除** | `setup.item.unlink`（en "Unlink from combo"） |

- **詳細の上部だけ新キーにした理由**：`common.delete` は一覧・マイコンボ・影響コンボの行の「削除」と、コンボ削除の確認ダイアログ（`DeleteComboConfirm`）の見出し・ボタンと共有している。値を変えるとそれらまで変わる（指示書 §4.4「確認のダイアログ・動作・並び・色は変えない」）。
- **確認ダイアログの文面・決定ボタンは不変**（`setup.delete.confirmAction`＝「ゴミ箱へ移動」、`setup.item.unlinkConfirmAction`＝「解除」、`comboDetail.deleteConfirm`）。

### 3-5. #16「エクスポート」→「書き出し」（`ja` のみ）

- `ja.json` の 11 値（`selectMode.enter` ／ `export.buttonSelected` ・`buttonAll` ・`maxReached` ／ `export.dialog.title` ・`targetSelected` ・`targetAll` ・`run` ／ `export.toast.success` ・`partialFailure` ・`allFailed`）と、取込画面の直書き 1 文（`ComboImportPage.tsx`「書き出した zip をそのまま…」）。`run` は「書き出しを実行」、ボタンは「N 件を書き出し」。**`en` の "Export" ・識別子 ・API の経路は不変。**
- `retired-words.test.ts` に「エクスポート → 書き出し」を登録し、陰性対照に「書き出し」を足した（`M24-07` の「インポート → 取込」と同じ扱い）。
- 「書き出し」は着手前に `web/src` ・`web/e2e` で 0 件（別の意味での既存使用なし）。

### 3-6. (a) 仮登録のトグル ・左上のキャンセル ／ (b) 縦スクロールのボタン

- **(a)** `ComboEditor.tsx`：最上部の行（`← キャンセル` ＋ トグル）を撤去し、`ComboDraftToggleField inline` を**保存ボタンの行**（`data-testid="combo-editor-save-row"`）の**キャンセルの直前**へ移した。並び＝［本登録に昇格（編集・仮登録のときだけ）］［仮登録トグル］［キャンセル］［保存］。
  - **戻る手段**：保存の隣の「キャンセル」（同じ `handleCancel`）とブラウザの戻る。**未保存の確認**（`NavigationGuardProvider`：リンク捕捉・popstate・beforeunload ／ `useRequestLeave`）は**変えていない**。`m24-04` (9)「キャンセル →『保存せずに離れる』で実際に離れる」と Vitest の未保存の確認 4 本は、下のキャンセルで緑。
  - キーボードの順送り：保存できない理由（`combo-editor-save-blocked-reason`）の次の停止点は**ボタン行の先頭＝トグル**、その次がキャンセルになった（`m24-13` (3) を追随。「理由の次がボタン行」という命題は変えていない）。
- **(b)** §3.3-5 の実測（§5-4 に表）：**縦スクロールのボタンを出していたのはタブ列そのもの**。タブの `-mb-0.5` が 2px 縦にはみ出し（clientHeight 31 ／ scrollHeight 33）、`overflow-x-auto` に引きずられて `overflow-y` も `auto` になるため、**全タブ・全幅**でタブ列の右端に縦スクロールのボタン（Windows のスクロールバーの矢印）が出ていた。ページの縦スクロールは中身が本当にはみ出すタブ（基本情報 ／ 高さ 720 のレシピ）だけで、他のタブは 0px。
  - 直し方＝タブ列に `overflow-y-hidden`。**はみ出しは overflow の境界（padding box）で既に切れていたので見た目は変わらない。** はみ出すタブの縦スクロールは保たれる（E2E で保存ボタンまで届くことを確かめた）。
  - 検討した別案＝タブの `-mb-0.5` を外す（見た目の意図＝選択中のタブが下の線に重なる、を変えてしまうので採らない）。

### 3-7. #19 の残課題 タブの切り替え（ボタン ＋ 数字キー）

- 新規 `web/src/features/combo/components/EditorTabNav.tsx`：「**1 前: ○○** ／ **2 次: ○○** ／ **3 レシピ**」。**パネル群の直後に 1 つだけ**描く（隠れたパネルは Tab の順送りから外れるので、**いま見ているタブの最後の項目の次**に届く）。パネルごとに描かないのは、同じ testid が隠れたパネルに複数残るため。
- **番号は固定**（1＝前・2＝次・3＝レシピ）。先頭の「前」・末尾の「次」・レシピタブの「レシピ」は disabled にして番号をずらさない。前後は `editorTabs.ts` の純粋関数 `adjacentTabs`（**いま出ているタブの並び**で決める＝キャラ固有状態タブの無いキャラでは飛ばす）。
- **数字キーは群にフォーカスがあるときだけ**（`OptionButtonGroup` と同じ＝`indexForShortcutKey` を再利用・修飾キーは奪わない・`defaultPrevented` を尊重）。**document 全体では奪わない**（数値欄の入力と、仮想コントローラのキー割り当て＝window の capture 段を守る）。群は roving tabindex で順送りの 1 停止（受け手は押せる「次」→「レシピ」→「前」の順）。押した後もフォーカスを群に残す（続けて数字で渡れる）。
- 基本情報タブのメモの直後にあった「レシピへ →」（`ComboEditorBasicFields` の `onGoToRecipe`）はこの群へ置き換えた（prop とボタンを削除。testid `combo-editor-go-to-recipe` は「3 レシピ」へ引き継いだ）。
- **判断**：キーの数字の手掛かりは `OptionButtonGroup` と同じ小さな枠付きの数字をボタンの頭に出した。

### 3-8. P-55 技の並び順の辞書（案 iii・jamie のみ）

- 新規 `web/src/features/moves/moveOrderDictionary.ts`：`MOVE_ORDER_DICTIONARY`（**`jamie` の 40 技だけ**）／ `applyMoveOrder(characterCode, moves)` ／ フック `useOrderedMoves(characterId, moves)`（キャラ一覧はキャッシュ済みのクエリから code を引く）。
- **並べ替えの規則**：辞書に載った技を辞書の順に**1 つの塊**として、載った技のうち最初に現れる位置へ置く。**載っていない技の前後関係は変えない。辞書の無いキャラは入力のまま。** 辞書に在ってもキャラの技に無い code は無視する。入力の配列は書き換えない（クエリのキャッシュを共有するため）。
  - **判断（検討した別案）**：載った技を「元の位置へ 1 つずつ戻す」形。jamie では疾歩仙掌・[酔いLv4]流酔拳が点辰の後ろに在り、全技のプルダウン（カテゴリ順 → この順）で**魔身の派生が 2 か所へ割れる**ため採らなかった。**必殺技タブ**は派生が非派生の後ろへ回る（`deriveSpecialFamilies` 段 3）ので、どちらの形でも同じ結果になる。
  - **★塊の規則の副作用（レビュー中-1）**：**平らな一覧**（全技のプルダウン ・始動技の絞り込み ・セットプレイの対象技）では、辞書に無い jamie の非派生の必殺技 18 技（酔疾歩〜点辰）が 40 技ぶん下へ下がる。**指示書 §4.9「辞書に無い技は今の並びのまま」の字面と合わない**（載っていない技どうしの前後は保つが、位置は動く）。**開発者に示し、「対応しなくても良い」との回答を得た**（§1）。**辞書の無いキャラには当たらない。**
  - **推測**：[酔いレベル4]流酔拳の**中の**順（単発 → 2発止め → 通常）は開発者の指定に無く、今の順のままにした（通常の流酔拳は「通常 → 2発止め → 単発」に変わったので、2 つの系統で中の順が逆になっている。直すなら辞書の 12 行の並べ替えだけで済む）。
- **効かせた面**（§3.3-7）：

| 面 | 入口 | 効くか |
|---|---|---|
| コンボ登録・編集のレシピ（仮想コントローラの全タブ・全技のプルダウン）＋ 同梱セットプレイ | `ComboEditor` の `orderedMoves` | ✅ |
| セットプレイ編集のレシピ（同上） | `SetupRecipeEditor` | ✅ |
| セットプレイの対象技 | `SetplayTargetPicker` | ✅ |
| 一覧・マイコンボの始動技の絞り込み | `ComboListFilters` | ✅ |
| 技データの編集グリッド | `MoveEditGrid`（列で並べ替え、既定は id 順） | ✗（id 順が意味を持つ） |
| 確定反撃（サーチ・一覧） | サーバの `ORDER BY m.id` | ✗（サーバの並び。移動・変更は API の変更になる） |
| プリセットの編集 | サーバの `ORDER BY m.category, m.code` | ✗（code 順・別のデータ） |
| 他から引っ越し（プロンプトに貼る技の一覧） | `IntakeHelperPage` | ✗（Plan の一覧に入れていない。画面の選択肢ではなく生成物のため） |
| セットプレイの自動提案 | `SetplaySuggestionSection`（id → 名前の引き当てだけ） | —（並びを使わない） |

- **実データでの確認**：Vitest が `character_data/jamie.csv` の行の順（＝`moves.id` の順）から必殺技タブの並びを組んで固定し、**実サーバ越しの DOM の並び**は既存の `m30-04` (ジェイミー) が固定している（期待値を辞書の順へ追随。**ブランカ（辞書なし）は無変更で緑**）。

---

## 4. 挙動の温存（最重要ゲート）

| 項目 | 確かめ方 | 結果 |
|---|---|---|
| 絞り込みの結果（#3） | #3 は取り下げ＝語も値も着手前のまま。Go `internal/repository/combo/list_setup_result_test.go` は無変更で緑 | ✅ |
| 削除 ・ゴミ箱へ移す ・紐付け解除の動作と確認ダイアログ（#4） | ラベルのキーだけを変えた。確認ダイアログのキーは無変更。`combo-crud` ・`m23-07` ・`m19-03` ・`SetupAccordionItem.test` ・`ComboDetailPage.setupDelete.test` が緑 | ✅ |
| 書き出しの動作（#16） | `ja` の値だけ。`ExportDialog.test` ・`m17-05b` ・`m17-05c-*` ・`m24-06` ・`m29-02` ・`combo-csv-io` が緑 | ✅ |
| 未保存の確認（(a)） | ガードは無変更。Vitest の「M24-04 CO-003 未保存の変更の確認」4 本 ・E2E `m24-04` が緑 | ✅ |
| はみ出すタブで縦に進める（(b)） | E2E `m48-02` (b)「幅 1280・高さ 720 の基本情報で保存ボタンまで届く」 | ✅ |
| 辞書の無いキャラの技の並び（P-55） | Vitest（ryu の CSV で `applyMoveOrder` と `deriveSpecialFamilies` が入力と一致）／ E2E `m30-04` ブランカ | ✅ |
| 2 画面の絞り込みが混ざらない（#2） | Vitest（一覧のキーへ書かない・保存値の character_id から戻さない）／ E2E `m48-02` #2 の 2 本（両向き） | ✅ |

---

## 5. 回したテストと検査（段 (ii)・出力は逐語）

**作業の種類・触った面**＝フロントの画面 ＋ i18n（`web/src` ・`web/e2e`）＋ `web/CLAUDE.md` §1 の台帳。Go は触っていない（`git diff --stat 79f3929 -- internal/ cmd/ migrations/` は空）。`docs/process/rules-work-map.md` §1.1 の web ／ i18n の行 ⇒ 段 (ii)＝Go ・Vitest ・E2E の全数 ＋ 常設の検査。

### 5-1. 全数（ファイルへ全量を落とし、終了コードと失敗件数を読んだ）

```
$ make test-go-debug > test-go-debug.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" test-go-debug.txt
0

$ make test-web > test-web-final.txt 2>&1; echo "EXIT=$?"     # 最終コミット 35cca93 の作業ツリー
EXIT=0
$ grep -cE "^ FAIL " test-web-final.txt
0
 Test Files  243 passed (243)
      Tests  3158 passed (3158)

$ make e2e > e2e-final2.txt 2>&1; echo "EXIT=$?"              # 最終コミット 35cca93 の作業ツリー
EXIT=0
$ grep -cE "✘" e2e-final2.txt
0
  409 passed (8.4m)
```

- **E2E の基準値**（着手時・`79f3929`・§3.3-8）：`401 passed (9.2m)` ／ `EXIT=0`。差の +8 は新規 `m48-02-combo-screens.spec.ts` の 8 本。
- **★1 回目の全数（`91073da` 時点）は赤だった**：`408 passed` ・`1 failed`＝`m44-02-list-display.spec.ts:212` (3)「幅 1280 で 1 段目が折れた」（retry でも同じ）。原因は #3 の語（§1）。取り下げ後の上の全数で緑。

### 5-2. 段 (i) で回したもの（抜粋）

- `make e2e-only P="zz-m48-02-measure m24-12 m24-13 m24-04 m44-03"` → `36 passed` ／ `EXIT=0`（(a)(b)#19 の後）
- `make e2e-only P="m48-02-combo-screens m30-04"` → 1 回目 `11 passed ・1 failed`（#19 のテストの locator が仮想コントローラの `role="tab"` にも当たった＝テスト側の誤り。タブ列へ絞って `8 passed`）
- Vitest の関連ファイル（各サブの節目）。

### 5-3. 常設の検査

```
$ bash scripts/check-artifact-integrity.sh      → EXIT=0 ／ 結果: 違反なし
$ bash scripts/check-import-order.sh            → EXIT=0 ／ 結果: 違反なし（現在 97 ファイル / ベースライン 98）
$ bash scripts/check-enum-sync.sh               → EXIT=0 ／ 結果: ベースラインどおり(増加なし)
$ bash scripts/check-browser-storage-keys.sh    → EXIT=0 ／ 台帳 13 件 / 本番コード 12 件 ／ 結果: 違反なし
```

- **import 順**：検査は「BASELINE を 97 へ下げること」と出したが**下げていない**——同スクリプトの注記「レーン（worktree / ブランチ）ごとに測って下げてはならない」に従った（`M47-02` が並走中）。どのファイルが減ったかは特定していない（本サブで import を足した既存ファイルのどれか）。
- **i18n のキー数**：`ja` 976 ／ `en` 976（着手前 974 ／ 974。+2＝`comboDetail.deleteCombo` ・`comboList.filter.columnsChangedFromDefault`）。`locales.test.ts` 緑。
- **表の全数**（`docs/process/rules-machine-checks.md`。リリースの 4 本＝`check-release-archive` ・`check-release-extraneous` ・`check-manual-images` ・`check-dist-readme` は除く。レビュー中-3 を受けて回した）：

```
check-artifact-integrity EXIT=0 ／ 結果: 違反なし   ※1
check-stop-discipline EXIT=0
check-progress-log-index EXIT=0                     ※2
check-completion-report-md-emphasis EXIT=0          ※2
check-instruction-format EXIT=0
check-doc-refs EXIT=0
check-browser-storage-keys EXIT=0
check-third-party-attribution EXIT=0
check-enum-sync EXIT=0
check-import-order EXIT=0
check-md-emphasis EXIT=0
check-derived-docs EXIT=0（情報提供型）
check-doc-inventory EXIT=0（情報提供型）              ※2
check-migration-license EXIT=0
check-public-snapshot EXIT=0
check-followup-backlog EXIT=0（情報提供型）
```

- ※1 **1 回だけ EXIT=1 になった**（`NG generate-release-notes.sh の --self-test が「自己検査: 合格」を出力しない`）。そのときは `make e2e` の全数と同時に回していた。`bash scripts/generate-release-notes.sh --self-test` を単独で回すと `EXIT=0 ／ 自己検査: 合格`、E2E の終了後に本検査を回し直して `EXIT=0 ／ 結果: 違反なし`。**同時実行による干渉と推測**（原因は確かめていない）。本サブは同スクリプトにも配布物にも触れていない。
- ※2 完了報告を入力に取る検査。§10 の記録（`progress-log` の索引行・本報告）を書き終えた後に回した値。

### 5-4. 実測（§3.3-5 の (b) と、#3 の幅）

**(b) タブ列の縦のはみ出し**（一時 spec `zz-m48-02-measure`・ryu ／ jamie・測り終えて削除した）。着手前（`79f3929` の編集画面）：

| 幅×高さ | 基本情報 | キャラ固有状態 | レシピ | 起き攻め | リンク・メディア |
|---|---|---|---|---|---|
| 1280×720 | ページ +859px ／ **タブ列 31/33** | 0 ／ **31/33** | +255 ／ **31/33** | 0 ／ **31/33** | 0 ／ **31/33** |
| 1280×1024 | +555 ／ **31/33** | 0 ／ **31/33** | 0 ／ **31/33** | 0 ／ **31/33** | 0 ／ **31/33** |
| 1920×1080 | +499 ／ **31/33** | 0 ／ **31/33** | 0 ／ **31/33** | 0 ／ **31/33** | 0 ／ **31/33** |

（「ページ」＝`documentElement.scrollHeight − innerHeight`、「タブ列」＝`clientHeight/scrollHeight`。ryu と jamie で同じ値。）**着手後**：タブ列のはみ出しは全セルで無し（`inner-scrollers=[]`）、基本情報のページは 50px 短くなった（1579 → 1529px。最上部の行の撤去）。

**#3 の幅**（一時 spec `zz-m48-02-rowfit`・ingrid ・タグあり ・幅 1280。測り終えて削除）：

```
ROWFIT 1280 {"rowW":1214,"needed":1277,"gap":8,"curSel":152,"old":80,"ari":109,"masu":152}
```

（`rowW`＝1 段目の幅、`needed`＝子の幅の合計 ＋ 隙間、`old` ／ `ari` ／ `masu`＝成立条件の select を元の語 ／「〜あり」／「〜のマスあり」にしたときの幅。元の語なら 1277 − 152 + 80 ＝ 1205px。）

### 5-5. 破壊確認（指示書 §5・#1）

`columnsChangedFromDefault` を型の通る形で 2 方向に壊し、狙ったテストが赤になることを確かめて戻した。

```
# 壊し方 1: (col) => visibility[col.key] !== visibility[col.key]   （常に差分なし）
EXIT=1
 FAIL  src/features/combo/hooks/useColumnVisibility.test.ts > columnsChangedFromDefault > 既定と違う列をメニューの並び(COLUMN_DEFINITIONS)の順で返す
 FAIL  src/features/combo/hooks/useColumnVisibility.test.ts > columnsChangedFromDefault > 既定に戻す(resetVisibility)で差分が消える
 FAIL  src/features/combo/components/ColumnVisibilityMenu.test.tsx > ColumnVisibilityMenu — 既定から変更しています(M48-02) > 既定と違う列があれば出す(M24-03 より前に触った人＝備考・セットプレイ数が ON)
 FAIL  src/features/combo/components/ColumnVisibilityMenu.test.tsx > ColumnVisibilityMenu — 既定から変更しています(M48-02) > 既定で出す列を消した場合も出す

# 壊し方 2: (col) => visibility[col.key] === DEFAULT_COLUMN_VISIBILITY[col.key]   （既定と同じ列を「変更」と数える）
EXIT=1
 FAIL  src/features/combo/components/ColumnVisibilityMenu.test.tsx > ColumnVisibilityMenu — 既定から変更しています(M48-02) > 既定と同じなら出さない
 FAIL  src/features/combo/hooks/useColumnVisibility.test.ts > columnsChangedFromDefault > 既定と同じなら空
 ...（ほか 3 本）
```

あわせて #2：`pickRetainedParams` に `character_id` を足す形で壊すと「★保存値の character_id からは復元しない」「★★専用キーへは status/sort/order だけを保存し…」の 2 本が赤（戻して緑）。

---

## 6. 否定形確認（指示書 §4.10）

数え方＝`grep -rn <語> web/src web/e2e > file; wc -l < file`（全量をファイルへ落とした）。2-a は `grep -rn "紐付け解除" web/src web/e2e | grep -v "コンボから紐付け解除"`。**件数はレビュー取り込み後の HEAD で数え直した値**（初版の 16 ／ 13 は、テスト名の旧ラベルを直した `91073da` より前に数えた値だった＝レビュー中-2）。

| # | 語 | 総数 | 残した行と理由 |
|---|---|---|---|
| 1 | `エクスポート` | 64 行 | **画面に出る文字列は 0**（`retired-words.test.ts` が本番コードを走査して緑）。残りは (a) コメント（`//` ・`*` ・JSX の `{/* */}` の続きの行）、(b) Vitest ・E2E のテスト名（`describe` ／ `it` ／ `test` の題）、(c) `retired-words.test.ts` の登録そのもの。**識別子・API の経路（`export`）・`en` の "Export" は指示書 §4.5 どおり変えていない。** コメント以外の 11 行はすべてテスト名 ・JSX コメントの続きの行（逐語は Phase B の読み手のために下に置く） |
| 2-a | `紐付け解除`（「コンボから」の付かないもの） | 14 行 | すべて**操作の名前としての言及**（コメント ・テスト名 ・E2E のシナリオ名。例「紐付け解除 API」）。画面のラベルは `setup.item.unlink` 1 か所で「コンボから紐付け解除」 |
| 2-b | `ゴミ箱へ移動` | 9 行 | `ja.json` の確認ダイアログ 5 値（**指示書 §4.4 で不変**）、編集の確認ダイアログ `PutConfirmDialog.tsx` の本文 1（別の画面・別の意味）、コメント 1、テスト 2（Vitest で不変を主張する 1 ・E2E でダイアログの決定ボタンを引く 1）。**カードのボタンのラベルとしては 0** |
| 2-c | 詳細の上部の `common.delete` | 0（`ComboDetailPage.tsx`） | E2E で `page.getByRole("button", { name: "削除" })` を引く所は 1 か所残る＝`m28-02c-game-update.spec.ts:282`（影響コンボの画面の行＝`common.delete` のまま・対象外） |
| 3 | `← キャンセル` | 12 行 | 本サブが足した注記と否定の主張（`toHaveCount(0)` ／ `queryByText(...).toBeNull()`）、および**セットプレイ編集の別の導線**（`ja.json` の `backCancel` ・`SetupEditorPage.test.tsx:299` ・`m44-05:279`＝指示書の射程外） |

**#1 のコメント以外の 11 行（逐語）**：

```
web/src/features/combo-io/export-model.test.ts:191:  it("消費エクスポート項目が始動と対称に出力される(A-1・M16-06)", () => {
web/src/features/combo-io/export-model.test.ts:265:describe("エクスポートとゲーム更新(M28-02c)", () => {
web/src/features/combo/components/ComboDetailMetadata.tsx:146:              ★★出る面は 2 つ(コンボ詳細 / ゴミ箱のコンボ詳細)。エクスポートには出さない。
web/src/features/combo/components/RecipeText.tsx:183:            ★エクスポート・コピー・API 応答は本部品を通らないため無関係である
web/src/features/navigation-guard/linkClick.test.ts:70:  it("download 属性つきは横取りしない(エクスポートの保存を壊さない)", () => {
web/e2e/m17-05b-export-flow.spec.ts:24:test.describe("M17-05b エクスポート動線・形式(選択→エクスポート/複数形式)", () => {
web/e2e/m17-05b-export-flow.spec.ts:111:  test("一覧: 6件選択で比較は上限メッセージ(5件)・エクスポートは件数どおり有効", async ({
web/e2e/m17-05b-export-flow.spec.ts:156:  test("マイコンボ: 選択ゼロ(現フィルタ全件)から CSV エクスポートできる", async ({
web/e2e/m24-06-import-export-ux.spec.ts:132:  test("(3) 連続でエクスポートしてもファイル名が衝突しない", async ({ page }) => {
web/e2e/combo-csv-io.spec.ts:31:test.describe("コンボ CSV エクスポート/インポート(FR401/405)", () => {
web/e2e/combo-csv-io.spec.ts:32:  test("CSV インポート(プレビュー → 一部除外 → 実行 → レポート → 一覧反映)+ エクスポート DL", async ({
```

（`ComboDetailMetadata.tsx:146` ・`RecipeText.tsx:183` は JSX の複数行コメントの続きの行。テスト名は歴史的な題であり、ラベルを引く locator ではない。）

---

## 7. CHANGE-247 §2 の as-built（通知書 §2 の表と突き合わせ）

| # | 通知書 §2（反映案） | as-built | 差 |
|---|---|---|---|
| a | §5.4 表示列：既定と違う列があるとき「既定から変更しています（列名）」と「既定に戻す」（保存値の形とキーは変えない） | そのとおり。列名は「・」区切り。**「既定に戻す」は差分が無くても出る**（§3-1 の理由）。一覧 ・マイコンボの両方（共通部品） | 細部の追加（「既定に戻す」の常時表示） |
| b | §5.4 ・§5.5：マイコンボの保持（形は Plan）。2 画面は混ざらない | **一覧と同じ条件**（初回マウント時に URL が空なら復元）。専用キー `mycombo-filters-v1`（sessionStorage・`status` / `sort` / `order`）。**キャラの手動選択は URL の `character_id` に載る（保存値からは戻さない）**。台帳 #13。**`DES-005` §5.5「戻り時のフィルタ/ソート保持は対象外（コンボ一覧のみ）」は失効** | キャラの扱いを追加 |
| c | §5.4 成立条件：重なりうる集合だと読める語か説明（Plan で選ぶ） | **変更なし**（開発者の裁定で取り下げ。§1） | **反映しない** |
| d | §5.6：「コンボを削除」／「セットプレイを削除」（ゴミ箱へ移す）／「コンボから紐付け解除」 | そのとおり。確認ダイアログは不変 | なし |
| e | §5.13a ほか：画面の語「エクスポート」を「書き出し」へ（節名も）。退けた語として登録 | 画面の語はそのとおり（`ja` の 11 値 ＋ 取込画面の直書き 1 文）、`retired-words.test.ts` に登録。**`DES-005` の節名（§5.13a「エクスポートダイアログ」）は設計卓の手番** | なし |
| f | §5.7：仮登録のトグルをキャンセル・保存の隣へ。左上のキャンセルを置かない | そのとおり。並び＝［本登録に昇格］［トグル］［キャンセル］［保存］。**`DES-005` §5.7 項目 3（M24-12 の「最上部」）は失効** | なし |
| g | §5.7：はみ出さないタブに縦スクロールのボタンを出さない ／ タブの切り替えの手段 | 縦スクロールのボタンの正体は**タブ列のはみ出し**（§3-6）⇒ タブ列に `overflow-y-hidden`。切り替えは「1 前 ／ 2 次 ／ 3 レシピ」の群（パネル群の直後に 1 つ・群にフォーカスがあるときだけ数字キー）。**基本情報の「レシピへ →」は群へ置き換え** | 「レシピへ」の置き換え |
| h | 技の選択肢の並び：並び順の辞書（一部のキャラだけ）。P-55 を閉じる | `MOVE_ORDER_DICTIONARY`（jamie のみ）。**効く面 4 ・効かない面 4**（§3-8 の表）。塊にする規則 | 効く面の一覧 |

---

## 8. ■ 併せて更新が要るもの

- **操作説明書（`docs/usermanual/`）の語の追随**（別の手番・指示書 §4.10 ／ §7.4）：「エクスポート」→「書き出し」／ 削除系の 3 ラベル ／ 仮登録のトグルの置き場（最上部 → 保存の隣）と左上の「← キャンセル」の撤去 ／「レシピへ」ボタン → タブの移動の群 ／ 表示列の「リセット」→「既定に戻す」 ／ マイコンボも寄り道して戻ったときに並びが残る。
- **`DES-005`**（設計卓が `CHANGE-247` の受理で反映）：§5.4（表示列）・§5.5（「保持は一覧のみ」の失効）・§5.6（ラベル）・§5.7（項目 3 の「最上部」の失効 ・タブの移動の群 ・「レシピへ」の置き換え）・§5.13a（節名の語）・技の並びの節。**§5.4 の成立条件（c）は反映しない。**
- **`docs/design/testid-convention.md` の付与済み一覧**（設計書のため製造は触らない）：新しい testid 5 つ＝`column-visibility-changed` ／ `combo-editor-save-row` ／ `combo-editor-tab-nav` ／ `combo-editor-tab-nav-prev` ／ `combo-editor-tab-nav-next`（`combo-editor-go-to-recipe` は引継ぎ）。
- **ボード `P-55`**：案 iii で閉じる（設計卓）。**平らな一覧で辞書に無い技が下がる副作用は開発者が「対応しなくても良い」とした**（§3-8）——`DES-005` へ刻むときはこの挙動も書くこと。
- **`DES-005` §5.5 へ #2 を刻むときの注意**（レビュー低-4）：ナビのリンク（クエリの無い URL）で戻ると、並び・ステータスは戻るが**マイコンボ内で手で選んだキャラは戻らない**（一覧は戻る）。理由は §3-2。
- **消費した番号**：CHANGE 番号は起票済みの `247` のみ（本サブで新規の払い出しなし）。**マイグレ連番の消費 0。** 版を上げた文書なし。

---

## 9. レビューの取り込み

レビュー報告書 `docs/progress/m48-02-review.md` の末尾「取り込み結果（自動トリアージ）」が正本。要約：

| ID | 採否 | 対応 |
|---|---|---|
| 高-1 失効記述（表示の語が変わったのにテスト名・注記が旧い） | 採用 | 5 か所を直した（`fefe31a`） |
| 中-1 P-55 の塊の規則で平らな一覧の辞書に無い技が動く | **不採用（開発者の裁定）** | 「対応しなくても良い」（§1） |
| 中-2 §6 の件数 | 採用 | HEAD で数え直した（§6） |
| 中-3 常設の検査の全数 | 採用 | §5-3 |
| 低-1 並びの二重の絞り込み | 採用 | `ColumnVisibilityMenu.tsx` |
| 低-2 数字キーが支援技術に伝わらない | 採用（一部） | `aria-keyshortcuts`。矢印キーは足さない（`OptionButtonGroup` と同じ） |
| 低-3 URL の character_id の実在 | 不採用 | 一覧と同じ扱い |
| 低-4 ナビのリンクで手動のキャラが戻らない | 確認のみ | §8 に設計卓への注意を 1 行 |
| 低-5 (b) の E2E が Vitest と同じ | 採用 | 「縦にスクロールできない」を主張する形へ |
| 低-6 キャラ一覧の読み込み前の一瞬 | 不採用 | キャッシュ済みで実害ほぼ無し |

- **「高」の不採用は 0 件。** 取り込み後に回したもの：Vitest（関連 4 ファイル）`EXIT=0` ／ `make e2e-only P="m48-02-combo-screens m15-02 m17-05b"` → `13 passed` ／ `EXIT=0`。**全数は §5-1 の後に変わったのはテスト名・注記・`aria-keyshortcuts` ・表示列の引き当ての書き方・E2E の主張だけ**であり、取り込み後の全数は下の §10 で回し直した。

---

## 10. 記録（Phase D）

- **`progress-log.md` へ索引行を追記した**（`### M48-02: コンボの画面の文言と配置（画面の分かりやすさ）（2026-09-26）`）。追記の後に `check-progress-log-index.sh` → `EXIT=0`。
- **レビュー取り込み後の全数**（§9 の変更の後・最終コードで回し直した）：

```
$ make test-web > test-web-post.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^ FAIL " test-web-post.txt
0
 Test Files  243 passed (243)
      Tests  3159 passed (3159)

$ make e2e > e2e-post.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "✘" e2e-post.txt
0
  409 passed (8.3m)
```

  （Go は §5-1 の後に触っていない＝`git diff --stat 79f3929 -- internal/ cmd/ migrations/` は空。Vitest の +1＝レビュー低-2 の `aria-keyshortcuts` のテスト。）
- **新規に作った報告書の閉じない強調**：`bash scripts/check-md-emphasis.sh docs/progress/M48-02-completion-report.md docs/progress/m48-02-review.md` → `EXIT=0 ／ 検出: 0 行`。
- **設計伝達レポート**：`docs/handover/design-reports/20260926-m48-02-design-exceptions.md`（§2 に 1 件＝P-55 の塊の規則。開発者は「対応しなくても良い」と回答済み）。
- **停止時記録の原稿**：なし（往復上限・タイムボックスに達していない。未解消の指摘なし）。

---

## 11. 追補：開発者の手動確認のフィードバック（2026-09-26）

| # | 開発者の依頼（逐語の要旨） | 対応 |
|---|---|---|
| 1 | 「編集画面で本登録に昇格がある時は仮登録トグルは不自然。消してください。本登録に昇格ボタンだけで充分な認識。誤ってたら指摘してください。」 | **製造が指摘**＝「本登録に昇格」は保存済みの内容だけを昇格し、画面で直した未保存の内容は送らない。昇格後は確認なしで詳細へ移るため、直した分は黙って消える（着手前から）。「トグル OFF ＋ 保存」が直した内容を保存しつつ本登録にする唯一の 1 手。⇒ 開発者の回答＝**「トグルは残す」**（**変更なし**）。昇格で未保存の変更が消える件は設計伝達レポート §4-6 に新規登録の候補として申し送った |
| 2 | 「タブを移動したら画面を先頭に移動させて、フォーカスはそのタブの一番上の項目にしてもらえますか？ また前～レシピもフォーカスがあっている時は青い帯を付けられませんか？」。効かせる操作は「**下の 1前/2次/3レシピ だけ**」（追加で問うた回答） | `ComboEditor.tsx` に `handleNavSelect`：タブを切り替えた後、次のフレームで移った先のパネルの一番上の項目（最初の `[data-seq-stop]` の中のフォーカス可能要素。無ければパネル内で最初のもの＝`firstItemInPanel`）へ `focus({ preventScroll: true })` し、`window.scrollTo({ top: 0 })`。**上のタブ見出しのクリックは今のまま。** `EditorTabNav` は押した後に群へフォーカスを戻す処理を削除し、群に `focus-within:bg-sky-100`（他の欄と同じ青い帯）を付けた |
| 3 | 「以下の並びにしてもらえますか？ [酔いLv4]版の優先度の方が正しい。1.流酔拳(単発) 2.流酔拳(2発止め) 3.流酔拳 4.流酔脚(2発止め) 5.流酔脚」 | `MOVE_ORDER_DICTIONARY.jamie` の先頭 20 行をその順へ。以降（疾歩仙掌 → 魔身の派生 → [酔いLv4]流酔拳）は不変。Vitest（実データ）と E2E `m30-04` の期待値を追随 |

- **テスト**（コミット `6877676` の作業ツリー）：

```
$ make test-web > test-web-fb.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^ FAIL " test-web-fb.txt
0
 Test Files  243 passed (243)
      Tests  3162 passed (3162)

$ make e2e > e2e-fb-all.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "✘" e2e-fb-all.txt
0
  409 passed (8.4m)
```

  （Vitest の +3＝移った後のフォーカスと画面の位置 ・見出しのクリックでは動かない ・青い帯のクラス。E2E は `m48-02` #19 の主張を「移った先のタブの一番上の項目にフォーカス・`scrollY` が 0・群の背景色」へ差し替えた。Go は不変。）
- **失効した記述の是正**：`EditorTabNav.tsx` の「押した後もフォーカスを群に残す」、`moveOrderDictionary.ts` の「[酔いレベル4]流酔拳の中の順は指定が無く今のまま」、本報告 §3-7 ・§3-8 の該当の記述は本節が上書きする（歴史記録として本文は書き換えない）。設計伝達レポートは改訂①で直した。

---

## 12. 追補②：最後の欄から ↓ ／ Enter でタブの移動の群へ（2026-09-26）

- **開発者の依頼**：「最後の手入力項目から下矢印キーやエンターで前～レシピの行へ遷移できないのは直せないですか？」。メモ欄の扱いを問い、一度「↓は末尾でだけ進む」→ **覆して「基本情報のメモ欄は下矢印、エンターどちらも対応しなくていいです。メモ欄の入力に下矢印を利用する可能性があるため。」**
- **実装**（コミット `380d8b7`）：
  - `useFieldSequence` に `onEnd`。最後の停止点より先へ ↓ ／ Enter で進むと呼ばれ、`ComboEditor` が群の受け手（押せる「次」→「レシピ」→「前」）へフォーカスを渡す。**タブは移さない**（D-578(5) は保つ）。
  - `EditorTabNav` に `onBackToFields`。群で ↑ を押すと、いまのタブの最後の欄へ戻る。
  - **メモ欄は無変更**（`keyIsClaimedByField` のまま。Enter は改行・↓ はカーソル移動）。効くのは末尾が入力欄のタブ（キャラ固有状態・起き攻め・リンク・メディア）。
  - `useFieldSequence.ts` の旧注記「自動遷移を書いても到達しない死んだ経路」は失効として書き換えた。
- **テスト**：Vitest に 5 本（リンク・メディアの最後の欄で Enter ／ ↓ → `onSequenceEnd` ・途中の欄では呼ばない ・メモ欄では呼ばない ・群の ↑）。破壊確認＝`onEnd` の呼び出しを `kind === "start"` へずらすと「最後の欄で Enter ／ ArrowDown」の 2 本が赤（戻して緑）。E2E `m48-02` に 1 本（メモ欄では進まない ・画像パスから Enter で群 ・↑ で戻る ・↓ で再び群）。

```
$ make test-web > test-web-2b.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^ FAIL " test-web-2b.txt
0
 Test Files  243 passed (243)
      Tests  3167 passed (3167)

$ make e2e > e2e-2b-all.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "✘" e2e-2b-all.txt
0
  410 passed (8.5m)
```
