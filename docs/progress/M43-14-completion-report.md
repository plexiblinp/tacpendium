# M43-14 完了報告書：確定反撃サーチから新規登録した後、ツリーの登録した場所へ戻す ／ CSV の取込で始動技を保つ

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M43-14-punish-registration-return-and-import-starter.md` v1.0.0 |
| ブランチ | `claude/sleepy-shannon-8kt2dg` |
| 着手基点 | `aa91c4a` |
| 最終コミット（本報告の前） | `e85395d`（取り込み後） |
| レビュー | `docs/progress/m43-14-review.md`（fresh subagent。高 2 ／ 中 3 ／ 低 3。**「高」の不採用は 0 件**〔高-2 は開発者の手動確認＝§6〕。取り込みは `e85395d`。再レビューの往復は 0 回） |
| 作成日 | 2026-10-18 |

---

## 0. Plan の承認（§9.4 の決定）

Plan Mode で計画を出し、開発者が承認した。§9.4 の 3 点は `AskUserQuestion` で聞いた（英語で出した初回は「日本語で再度聞いてください」の回答だったため、日本語で聞き直した）。回答を逐語で引く。

| 問い | 開発者の回答（逐語） |
|---|---|
| §9.4-1 新しく登録したことの印 | **「札を出し続ける。ただし他のもののように×等を押したら消せる事」** |
| §9.4-2 手動確認レーンの「登録して採用」の戻り先 | **「こちらは採用まで自動でされる認識。なので今のままで良い。認識違う場合は指摘してください」** |
| §9.4-3 CSV の始動技 | **「(a) 始動技の列を足す（推奨）」** |

- **§9.4-2 の認識は正しい**（指摘は無い）。「登録して採用」は保存の後に `POST /api/combo-punishes` を呼んで採用する（`ComboEditor.tsx` の `runCreate` の `onSuccess` ＝ `addPunishMut.mutateAsync`）。手動確認ノードは畳めない形であり、戻れば「登録済みの確定反撃」の下に保存したコンボが出る。⇒ **(b) 今のまま**とした。違うのはスクロールとフォーカスが無いことだけである（設計伝達レポート §4 へ followup の原稿として書く）。
- **撤退条件（§9.3）には当たらなかった。** 理由は §1.3（API の形を変えずに戻せる）と §1.5（古い CSV の読み込みを壊さない）。

---

## 1. §3.3 の実査結果（設計伝達レポート §1 の材料）

### 1.1 `M43-13` のマージ（§3.3-1）

マージ済み（`6de96c8` ＝ PR #381）。着手基点 `aa91c4a` はその後の設計卓の資料のマージ（#382）である。

### 1.2 今の往復の形（§3.3-2）

| 項目 | 持ち方 | 戻るか（保存 ／ キャンセル） |
|---|---|---|
| 検索の条件（自キャラ ・相手キャラ） | URL のクエリ `self` ・`opp`（`PunishSearchPage.tsx`） | 戻る ／ 戻る |
| タブ | URL のクエリ `guard` | 戻る ／ 戻る |
| ツリーの展開（相手技 ・始動技 ・変換済み） | `PunishTree` の `useState`（`expandedOpp` ・`expandedStarter` ・`expandedMaterialized`） | **戻らない**（画面を離れると unmount で消える） |
| スクロール ・フォーカス | 持っていない | **戻らない** |
| 「今だけ隠す」 | `PunishTree` の `useState` | 戻らない（仕様＝画面更新で戻る） |

- 戻り先は `goNewCombo` が組む `punishReturn`（`/punish/search?self=…&opp=…&guard=…`）を遷移の state で渡す。エディタは保存 ＝ `leaveAfterSaveTo(returnTo)`、キャンセル ＝ `leaveTo(returnTo)` でそこへ戻る。
- 離脱ガード（`NavigationGuardProvider`）は戻り先へ `{ fromSave: true }` しか state を渡さない ⇒ **遷移の state では戻り先へ値を運べない**。
- 成立ツリーと手動確認レーンで戻り方は同じ（どちらも `punishReturn`）。手動確認ノードは畳めないため、展開は戻り方に関わらない。
- ブラウザストレージは使っていない。

### 1.3 ツリーの展開の持ち方と、外から開く手段（§3.3-3）

- ツリーは一括取得（`usePunishTree` ＝ `GET /api/punish-finder`）。展開はクライアントだけで決まる（開いたときに取りに行かない）。
- キー ＝ 相手技 `om.moveId` ／ 始動技 `${相手技}:${始動技}:${レーン}`（`starterKey`）／ コンボ `comboId`。
- 外から開く案は次の 2 つである。

| 案 | 中身 | 採否 |
|---|---|---|
| **案 1** | 戻り先 URL のクエリに目印（相手技 ・始動技 ・レーン）を載せる。保存したら保存したコンボの id を足す | **採用**。検索の条件がもう URL に在り、エディタはその URL へ戻すだけである。ガードも API も変えずに済む |
| 案 2 | 離脱ガードの `PendingLeave` に任意の state を足して運ぶ | 不採用。共有部品の API が変わり、M24-12 の履歴の契約に近い所を触る |
| （案 3） | sessionStorage に置く | 不採用。台帳の手続きが要る。URL で足りる（指示書 §4.1「遷移の state ・URL で済むなら使わない」） |

**⇒ API の形は変わらない。撤退条件 1 には当たらない。**

### 1.4 保存したコンボがツリーに出る時点（§3.3-4）

- `useCreateCombo` は `combos` のキャッシュしか無効化せず、確定反撃サーチ（`punish-finder`）を無効化しない。
- `QueryClient` の `staleTime` は既定の 0 である。⇒ 戻ると古いキャッシュ（保存前のツリー）を先に描き、裏で取り直す。
- ⇒ **本サブでは、成立ツリーからの新規登録を保存したら、戻る前に `useInvalidatePunish`（探す ・使う両画面）を呼ぶ。** 画面は保存した行が取り直したツリーに現れるのを待ってからフォーカスを置く（`refreshing` ＝ `isFetching`）。

### 1.5 CSV の今の列（§3.3-5）

- 37 列（`csvcore/contract.go` の `CSVColumns`）。**始動技の列は無い。**
- 取込は列を名前で引く。任意列が無くても動く（必須 22 ／ 任意 15）。
- 始動技はレシピの 1 手目から決め直していた。決め直していたのはプレビュー（`import.go` の旧 `:62-64`）・重複の検査（旧 `:345-349`）・作成（旧 `:381-386`）の 3 か所である。
- `DES-002` §7.6 は「`starter_move_id` は出力しない：import 時にレシピ先頭ステップから再導出する」と明記している。⇒ CHANGE の原稿が要る（設計伝達レポート §6）。

### 1.6 CSV の往復のテスト ・golden の所在（§3.3-6）

| 種類 | 所在 |
|---|---|
| 書き出しの golden | `csvcore/testdata/export_golden_combos.csv` ・`export_golden_setups.csv`（`export_golden_test.go`） |
| 取込の検証の golden | `csvcore/testdata/decode_row_golden*`（`decode_row_golden_test.go`＝`M52-overview` §6 の常設の golden） |
| 列の契約 | `csvcore/column_contract_test.go`（列名 ・列順 ・必須 22 ／ 任意 15） |
| 往復 | `csvcore/csvcore_test.go` ・`comboio/service_test.go` |

### 1.7 段 (ii) の基準値（§3.3-7）

採らなかった（`rules-work-map` §4.46 規約 1 ・3）。直前のコードのマージは `M43-13`（#381）の 1 本であり、その完了報告が全数の緑を記録している。#382 は設計卓の資料だけである。

---

## 2. 変更したファイル

```text
$ git diff --stat aa91c4a -- . ':!docs'      （取り込み後）
 .../comboio/csvcore/column_contract_test.go        |   9 +-
 internal/service/comboio/csvcore/combo.go          |  22 +++
 internal/service/comboio/csvcore/contract.go       |  15 +-
 internal/service/comboio/csvcore/csvexport.go      |   2 +
 .../csvcore/m43_14_starter_move_code_test.go       |  70 +++++++
 .../csvcore/testdata/export_golden_combos.csv      |   8 +-
 internal/service/comboio/csvcore/validate.go       |   5 +-
 internal/service/comboio/export.go                 |  18 +-
 internal/service/comboio/import.go                 |  45 +++--
 .../service/comboio/m43_14_import_starter_test.go  | 206 +++++++++++++++++++++
 internal/service/comboio/types.go                  |   2 +-
 web/e2e/m43-14-punish-registration-return.spec.ts  | 200 ++++++++++++++++++++
 .../combo/components/ComboEditor.conflict.test.tsx |   1 +
 .../ComboEditor.preSaveDuplicate.test.tsx          |   1 +
 .../features/combo/components/ComboEditor.test.tsx |  44 +++++
 web/src/features/combo/components/ComboEditor.tsx  |  13 +-
 web/src/features/punish/api.ts                     |   5 +-
 .../components/PunishTree.returnTarget.test.tsx    | 185 ++++++++++++++++++
 .../features/punish/components/PunishTree.test.tsx |   3 +-
 web/src/features/punish/components/PunishTree.tsx  | 122 +++++++++++-
 web/src/features/punish/returnTarget.test.ts       |  72 +++++++
 web/src/features/punish/returnTarget.ts            | 122 ++++++++++++
 web/src/pages/PunishSearchPage.tsx                 |  34 +++-
 23 files changed, 1167 insertions(+), 37 deletions(-)
```

- **新規ファイル 6 本は `+` だけである**（`returnTarget.ts` ・`returnTarget.test.ts` ・`PunishTree.returnTarget.test.tsx` ・`m43-14-punish-registration-return.spec.ts` ・`m43_14_import_starter_test.go` ・`m43_14_starter_move_code_test.go`）。作る前に同名が無いことを `ls` で確かめた。
- **golden の差分は始動技の列だけである**（指示書 §2.3）。ヘッダの末尾に `,starter_move_code` が付き、3 行の末尾に空のセル `,` が 1 つ増えた。他の行 ・他の列は 1 文字も変わっていない。`decode_row_golden*` は不変である。

### 2.1 (A) 戻り先（フロント）

| ファイル | 変更 |
|---|---|
| `web/src/features/punish/returnTarget.ts`（新規） | 戻り先 URL の組み立て（`buildPunishReturnUrl`）と読み取り（`parsePunishReturnTarget`）、保存したコンボの id の付与（`withRegisteredCombo`）、目印の消去（`stripPunishReturnParams`） |
| `PunishTree.tsx` | 成立ツリーの「このコンボを新規登録する」が、出発したノードの目印を戻り先に載せる。戻ったら、最初の描画からそのノード（レーンまで一致）を開く。保存なら行へスクロールし、フォーカスと「今登録しました」の札（× で消せる）を置く。キャンセルなら新規登録のボタンへフォーカスを置く |
| `PunishSearchPage.tsx` | 目印を 1 回だけ読み、URL から消す（`replace`）。文脈（自キャラ ・相手キャラ ・タブ）が変わったら捨てる |
| `ComboEditor.tsx` | 新規登録の保存で、戻り先が目印を持てば `registered=<id>` を足す。戻る前に `useInvalidatePunish` を呼ぶ |
| `punish/api.ts` | `useInvalidatePunish` を export した（エディタが使う） |

### 2.2 (B) CSV（Go）

| ファイル | 変更 |
|---|---|
| `csvcore/contract.go` | 任意列 `starter_move_code` を列の末尾と任意列の一覧へ足した（CHANGE-061 の「任意列は末尾へ」） |
| `csvcore/combo.go` | `StarterMoveCode` と `StarterStepIndex()` を足した。`StarterStepIndex()` はレシピの中で一致する最初の位置を返し、無ければ 0（＝1 手目）、レシピが空なら -1 を返す |
| `csvcore/csvexport.go` ・`validate.go` | 列の書き出しと読み込み（値は検証しない。突き合わせは `StarterStepIndex` が行う） |
| `comboio/export.go` | `starterMoveCodeOf`。保存されている始動技の code をレシピのステップから引く（レシピに無ければ空） |
| `comboio/import.go` | `importStarterStepIndex` ・`importStarterMoveID`。プレビュー ・重複の検査 ・作成の 3 か所が同じ位置を見る（列が指す技が解決できるときだけその位置。レビュー 中-1 で揃えた） |
| `comboio/types.go` | プレビューの `StarterMoveCode` の注記を直した（レビュー 高-1） |

### 2.3 設計判断（製造の判断）

| # | 判断 | 検討した案と理由 |
|---|---|---|
| 1 | 目印は戻り先 URL のクエリ（§1.3 の案 1） | 案 2（ガードの state）・案 3（sessionStorage）より変更が小さい。共有部品と台帳に触れない |
| 2 | 目印は読んだら URL から消す | 消さないと、再読込 ・URL の共有で印とフォーカスが再び出る。札は「画面を離れるまで」（§9.4-1）なので、画面の state に持てば足りる |
| 3 | 目印は戻った文脈にだけ効かせる（タブ ・キャラを変えたら捨てる） | タブを行き来するとツリーが描き直され（`isLoading` で unmount）、同じ目印が当て直される |
| 4 | 保存した行は、取り直したツリーに現れてから探す（`refreshing` を渡す） | 戻った直後に見えるのは保存前のキャッシュである。取り直しが済んでも無ければ、開くだけで終える（エラーにしない） |
| 5 | 行が「変換済み」に畳まれた側に居れば、その畳みも開く | 成立ツリーから作るのは PC 版であり、通常は畳まれない。念のための分岐 |
| 6 | 書き出す始動技の code はレシピのステップから引く。レシピに無ければ空 | 取込はレシピと突き合わせるため、レシピに無い値を書いても使われない。旧来の「保存 starter ≠ レシピ」のコンボは今までどおり 1 手目へ正規化される（`DES-002` §7.6 の既存の記述） |
| 7 | 取込は `starter_move_code` を**レシピの中のどの位置でも**受ける（2 手目に限らない） | 指示書 §4.2 は「レシピの中の技でないとき今までどおり」とだけ言う。位置を絞ると、確定反撃サーチを通らない将来の形で再び落ちる。**★`CHANGE-274` c（[移動, anchor] の形のときだけ anchor）より広い**（レビュー 中-3）。設計伝達レポート §1 ・§6 で設計卓の判断を求める |
| 8 | `starter_move_code` の値は検証しない（VAL コードを足さない） | 一致しなければ 1 手目へ戻すだけであり、取込を止める理由が無い。VAL を足すと `DES-006` の改訂が要る |

- **推測：** 札の文言は「今登録しました」、× の名前は「今登録しましたの印を消す」とした。クエリの名前（`focusOpp` ・`focusStarter` ・`focusLane` ・`registered`）は本サブで決めた（指示書 §9.2）。
- **i18n は使っていない。** 確定反撃サーチの画面は文言をすべて日本語のリテラルで持っている（周りのコードに合わせた）。

---

## 3. テスト

| 対象 | テスト |
|---|---|
| フロント（純粋関数） | `returnTarget.test.ts`。組み立て ・読み取り ・壊れた目印 5 種 ・`registered` だけ壊れたとき ・消去 |
| フロント（部品） | `PunishTree.returnTarget.test.tsx`。開くのはレーンまで一致したノードだけ ・フォーカスと札 ・× で消える ・取り直しを待つ ・変換済みの畳みを開く ・キャンセルでボタンへフォーカス ・探せないとき今までどおり（2 種）・目印なし ・手動確認レーンには目印を付けない |
| フロント（エディタ） | `ComboEditor.test.tsx`。保存で `registered=321` が付き、ツリーを取り直させる ／ キャンセルは戻り先をそのまま使う |
| Go | `m43_14_import_starter_test.go`。[`dash_forward`, `standing_light_punch`] の書き出し → 取込で始動技が保たれる ／ 列の無い CSV は 1 手目 ／ レシピに無い ・空 ・未知の code は 1 手目。`m43_14_starter_move_code_test.go`。`StarterStepIndex` の規則 ・列の往復 ・列を落とした CSV |
| E2E | `m43-14-punish-registration-return.spec.ts`。成立ツリー（dash レーン）から新規登録 → 保存 → 開き直さずに保存した行が見え、フォーカス ・画面内 ・札がある → × で消える ／ キャンセル → ボタンにフォーカス |

- 既存のテストで期待値を変えたのは 1 本である（`PunishTree.test.tsx` の「成立ツリーの新規登録は…」）。戻り先の URL に目印が付いたため、意図した変更である。
- `ComboEditor` の 3 本のテストファイルのモックに `useInvalidatePunish` を足した。

---

## 4. 段 (ii) の記録

触った面は画面（`web/src/`）・Go のサービス層（`internal/service/comboio`）・E2E spec である（`rules-work-map` §1.1）。

```text
（取り込み後に回し直した＝e85395d。取り込み前も同じ全数で緑だった＝Go 71 ok ／ Vitest 3510 ／ E2E 487）
$ make test-go-debug > /tmp/claude-0/s2b/go.txt 2>&1; echo "GO_EXIT=$?"
GO_EXIT=0
$ grep -cE "^--- FAIL" /tmp/claude-0/s2b/go.txt
0
$ grep -cE "^ok " /tmp/claude-0/s2b/go.txt
71

$ go vet ./... > /tmp/claude-0/s2b/vet.txt 2>&1; echo "VET_EXIT=$?"
VET_EXIT=0

$ make test-web > /tmp/claude-0/s2b/web.txt 2>&1; echo "WEB_EXIT=$?"
WEB_EXIT=0
 Test Files  262 passed (262)
      Tests  3511 passed (3511)

$ make e2e > /tmp/claude-0/s2b/e2e.txt 2>&1; echo "E2E_EXIT=$?"
E2E_EXIT=0
  487 passed (8.8m)
$ grep -c "✘" /tmp/claude-0/s2b/e2e.txt
0
```

段 (i) では次を回した。`cd web && pnpm lint`（EXIT=0）・`pnpm typecheck:e2e`（EXIT=0）・`check-import-order.sh` ・`check-enum-sync.sh` ・`check-browser-storage-keys.sh`（すべて EXIT=0）。確定反撃サーチと CSV の spec 11 本は `make e2e-only P="…"` で `60 passed`。

- **★`make e2e-only` の P に `|` を書くと、Makefile がそれをシェルのパイプとして解釈し、EPIPE で落ちる**（1 回踏んだ）。spec は空白で区切って渡す（`scripts/e2e-specs-for-route.sh` が出す形）。

---

## 5. 破壊確認（§4.3）

### 5.1 戻り先の展開を外す

`PunishTree.tsx` の展開の初期値 2 か所で、`findReturnNode(tree, returnTarget)` を `findReturnNode(tree, null)` に変えた。

```text
$ (cd web && pnpm exec vitest run src/features/punish/components/PunishTree.returnTarget.test.tsx); echo VITEST_EXIT=$?
VITEST_EXIT=1
     × 保存して戻ると、出発したノード(レーンまで一致)だけが開き、保存した行にフォーカスと札がある 58ms
     × 札は × で消せる 171ms
     × 保存した行がまだ無い(取り直し中)なら待ち、取り直したツリーに現れたらフォーカスを置く 20ms
     × 「変換済み」に畳まれた行なら、その畳みも開いてフォーカスを置く 1023ms
     × キャンセルで戻ると、出発したノードを開き、新規登録のボタンにフォーカスを置く(札は無い) 1015ms
      Tests  5 failed | 4 passed (9)

$ make e2e-only P="m43-14-punish-registration-return.spec.ts"; echo E2E_EXIT=$?
E2E_EXIT=2
  ✘  1 … 保存 → 同じ相手技 ・始動技(レーンまで一致)が開き、保存した行にフォーカスと札がある (16.6s)
  ✘  2 … (retry #1) (17.3s)
  ✘  3 … キャンセル → 同じノードが開き、「このコンボを新規登録する」にフォーカスがある (16.4s)
  ✘  4 … (retry #1) (16.7s)
  2 failed
```

- 最初は `found && false` で外そうとしたが、`pnpm build` の型検査で落ち、E2E のサーバが起動しなかった（テストが走っていない）。そのため、コンパイルの通る形で外し直した。

### 5.2 取込の始動技の分岐を外す

`import.go` の `importStarterMoveID` の条件の頭に `false &&` を足した（常に 1 手目にする）。

```text
$ go test -count=1 -v -run 'TestImportStarter' ./internal/service/comboio/; echo BREAK2_EXIT=$?
BREAK2_EXIT=1
    m43_14_import_starter_test.go:149: combo[1] starter_move_id = 44, want 1040 (dash_forward = 44)
--- FAIL: TestImportStarter_MovementLeadRoundTrip (0.31s)
--- PASS: TestImportStarter_OldCSVUsesRecipeHead (0.02s)
--- PASS: TestImportStarter_CodeNotInRecipeFallsBack (0.05s)
FAIL
```

- **★1 回目の破壊確認では緑のままだった。** 原因は 2 つ重なっていた。
  1. harness の `moveIDs[0]` が `dash_forward` そのものであり、レシピが [dash, dash] になっていた。
  2. 件数を見ないループが 0 件で通っていた。
- ⇒ 始動技を `standing_light_punch` に名指しし、DB を直に読んで件数（2）を確かめる形へ直した（`23eec0c`）。直した後の結果が上の出力である。
- **破壊確認が無ければ、主張の空振りに気づく経路は無かった。**
- 古い CSV ・壊れた CSV の 2 本が緑のままなのは正しい（外した分岐は、新しい列が効く道だけである）。

### 5.3 レビューの取り込みで足したテストの破壊確認

`PunishTree.tsx` の「目印が捨てられたら `pendingFocus` も捨てる」効果を無効にした（条件に `&& Date.now() < 0` を足した）。

```text
$ (cd web && pnpm exec vitest run src/features/punish/components/PunishTree.returnTarget.test.tsx)
     × 取り直しの前に目印が捨てられたら(タブ ・キャラの変更)、後から行が現れてもフォーカスを置かない 84ms
      Tests  1 failed | 9 passed (10)
```

戻した（`cp` で退避から戻し、`git status --short` で `PunishTree.tsx` が取り込みの差分だけであることを確かめた）。

### 5.4 戻した後

```text
$ git status --short
（5.1 の後）
（5.2 の後） M internal/service/comboio/m43_14_import_starter_test.go   ← テストの直し（23eec0c でコミット）。import.go は戻した
```

---

## 6. 開発者の手動確認（§7.1-4）

**合格**（2026-10-19・逐語＝「Aの手動確認問題なし。」）。確かめたのは次の 3 つである（手順は開発者へ渡した手順書のとおり）。

1. 3 つのレーン（その場 ・前方ステップ ・ジャンプ経由）で、成立ツリーから新規登録 → 保存 → 同じ場所が開き、保存したコンボが見えて隣の候補と比べられる。「今登録しました」の札が出て、× で消せる。
2. キャンセルでも同じ場所へ戻り、「このコンボを新規登録する」にフォーカスがある。
3. [移動, 始動技] のコンボを書き出して取り込むと、ツリーの同じ始動技の下に出る。

- 補足（レビュー 低-3）：エディタから**ブラウザの戻る**で戻った場合は、目印が載らないため展開は戻らない（指示書はキャンセルと保存だけを求めている）。開発者の回答＝「問題ない」（§9）。

---

## 7. 未決事項（要回答）

- なし（§9.4 の 3 点は回答済み。§6 の手動確認は合格。§9 の回答で残りも閉じた。§2.3 の判断 7 は設計卓の裁定に委ねる）。

---

## ■ 併せて更新が要るもの

### 何を更新するか（Phase A で書ける）

| 項目 | 内容 |
|---|---|
| CHANGE 番号 | **消費しない**（製造は自採番しない＝`D-293`）。設計卓が受理の手番で起票する（`DES-005` §5.20 ・`DES-002` §7.6）。原稿は設計伝達レポート §6 |
| マイグレ連番 | **消費 0 本** |
| 版を上げた文書 | なし |
| `docs-map.md` | 再生成しない（`D-979`） |
| `progress-log.md` | 索引行を足す（Phase D） |

### 実施の状態（Phase D の後に記入）

- `progress-log.md` へ索引行を追記した（`### M43-14: 新規登録の後の戻り先 ・CSV の取込の始動技（2026-10-18）`）。追記の直後に `check-progress-log-index.sh` を回して EXIT=0 だった。
- 設計伝達レポートを作成した（`docs/handover/design-reports/20261018-m43-14-design-exceptions.md`。§2 は 1 件）。
- CHANGE 番号 ・マイグレ連番は消費していない（registry ・ボードの写しの更新は無い）。

---

## 8. 常設の検査（完了報告を書き終えた後に回した）

`check-artifact-integrity.sh` を 1 本目に、`rules-machine-checks.md` の表の全数（リリース系の 5 本を除く 20 本）を、Phase D（索引行 ・本報告の「実施の状態」）を書いた後に回した。指示書 §7.3 が名指す `check-code-doc-refs.sh` を含む（レビュー 低-1）。

```text
$ while read sc; do bash "$sc" > /tmp/claude-0/s2/post-$(basename $sc .sh).txt 2>&1; echo "$(basename $sc .sh) EXIT=$?"; done < order.list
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
```

- 本節を書き足した後に、完了報告を入力に取る 3 本（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh`）と `check-md-emphasis.sh <本報告 ・レビュー報告 ・設計伝達レポート>` をもう一度回した（下の追記）。

```text
（§8 を書き足した後に回し直した）
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-md-emphasis(3 files) EXIT=0
```

---

## 9. 追記（2026-10-19・開発者の回答）

| 項目 | 開発者の回答（逐語） | 扱い |
|---|---|---|
| 手動確認（§6） | 「Aの手動確認問題なし。」 | 合格 |
| `punish-tree-registration-auto-adopt` の扱い | 「(a) 今回の形で十分なので閉じる」 | 閉じてよい（設計伝達レポート §4-2） |
| 取込は始動技の位置を問わない（§2.3 の判断 7 ・設計伝達レポート §2-1） | 「設計卓判断で良いが、どの位置でもとはどういう意味？前方ステップ前方ステップみたいなパターン？」 | 下の説明で答えた。裁定は設計卓 |
| ブラウザの戻るで展開が戻らない（レビュー 低-3） | 「問題ない」 | followup にしない |

**「どの位置でも」の説明（開発者へ返した内容）**：取込は CSV の `starter_move_code` の値を、レシピのステップへ先頭から順に照らす。最初に一致したステップの技を始動技にし、一致が無ければ 1 手目に戻す。

| レシピ（CSV の値） | 今回の取込 | `CHANGE-274` の規則 |
|---|---|---|
| [前ステップ, 強P, …]（強P） | 強P | 強P（同じ） |
| [弱P, 中P, 強P]（強P） | **強P**（3 手目） | 弱P（1 手目は移動ではない） |
| [前ステップ, 前ステップ, 強P]（強P） | **強P**（3 手目） | 前ステップ（2 手目が強P ではない） |
| [前ステップ, 前ステップ, …]（前ステップ） | 前ステップ（最初の一致＝1 手目） | 前ステップ（同じ） |

- 画面で作ったコンボは、始動技が 1 手目か「移動の直後」のどちらかになる（M43-13）。⇒ **普段の書き出し → 取込では、両者の結果は同じ**である。
- 違いが出るのは 2 つの場合だけである。(1) CSV を手で書き換えたとき。(2) M43-13 より前からある「始動技 ≠ 1 手目」の古いコンボ（例：始動技が強P で、レシピが [弱P, 強P]）を往復させたとき。今回の取込は強P を保つが、`CHANGE-274` の規則では弱P に直る。
