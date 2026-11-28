# M59-01 完了報告——簡易登録で入れた内容を、［詳細登録］で専用の新規登録画面へ引き継ぐ

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M59-01-quick-register-carry-to-full-create.md` v1.0.0（引数 `M59-01` を 1 件に解決） |
| ブランチ | `claude/awesome-goldberg-g438jl`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `ea97052`（`Merge pull request #506`） |
| コミット | 本体 ・単体テスト `cb7ebd9` ／ E2E `f77b201` ・`d363156`（作った id を保存の応答から取る）／ 報告の草稿 `9121781` ／ 取り込み ・レビュー報告書 `93974c8` ／ ほかは §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-18 |

---

## 1. 要約

- **［詳細登録］**（§4.1）: 簡易登録の面が**直しかけ**なら、確かめ（とどまる ／ 破棄して移る）を出さずに面を閉じ、番人の履歴が下りてから、面の値を**遷移の state** に入れて `/combos/new?character=<対象キャラ>` へ移る。**未編集なら今と同じ**（state を渡さない＝キャラだけ）。
- **受け取り**（§4.2）: 専用の新規登録画面は state を**1 回だけ**読み、**キャラが `?character=` と同じときだけ**受け取る（違う ・形が崩れている ・別の画面の state なら捨てて今の新規）。受け取った値を初期値として描く。**面に出していない欄は state が無いときの新規と同じ既定値**。仮登録のトグルは受け取った値で始まる。
- **1 回だけ**（§4.3）: 受け取った直後に、同じ URL のまま state を消す（`navigate(…, { replace: true, state: null })`。`idx` は保つ）。⇒ 再読込 ・保存の後の「戻る」では引き継がない。
- **離脱ガード**（§4.4）: 受け取ったときは**開いた直後から未保存の変更**（何も触らずに離れても確かめる）。state なしは今のまま。保存した後は確かめない。
- **API ・スキーマ ・マイグレ ・Go ・検証の規則 ・ブラウザストレージ ・ロケール ・依存 ・state なしの新規 ・コピー ・編集 ・`NavigationGuardProvider` は変えていない。** 常設の golden は期待値を 1 行も更新していない（§5）。

## 1.1 Plan の承認（開発者の回答の引用）

Plan の段の AskUserQuestion への開発者の回答（2026-11-18。最初の問いへの回答は「日本語で教えてください」で、日本語で問い直した回答が次）:

- §9.4-1（一覧へ戻ったときの簡易登録の面）＝「**閉じたまま（推奨）**」
- §9.4-2（「簡易登録から引き継ぎました」の知らせ）＝「**出さない**」（設計卓の推し「出す」ではない方）⇒ ロケールは変えていない
- §9.4-3（開くタブ）＝「**state なしの新規と同じ（推奨）**」⇒ 実装は要らなかった（基本情報のタブで開く）
- 計画（ExitPlanMode）はそのまま承認された（計画の §3.3 の実査結果 ・撤退条件に当たらないことを含む）。

## 2. §3.3 着手前の確認の結果

### 2.1 渡す値の全数（§3.3-1 ・`E-954`）

簡易登録の面の状態は、専用画面と**同じ型**（`BasicFieldsValue` 24 欄 ＋ `steps: Step[]`）である（`useComboEditorFormState`）。全欄を表 `QUICK_CREATE_CARRY_FIELDS`（`web/src/features/combo/quickCreateCarry.ts`）に載せ、`satisfies Record<keyof BasicFieldsValue, …>` で**欄が増えたら分類しない限り型検査が赤**になるようにした。

| 欄 | 扱い | 面に出しているか |
|---|---|---|
| `characterId` | **キャラ**（`?character=` と同じときだけ受け取る） | 頭の行に名前だけ |
| `isDraft`（仮登録のトグル） | **引き継ぐ** | 出す |
| `damage`（ダメージ） | **引き継ぐ** | 出す |
| `knockdownAdvantage`（有利フレーム） | **引き継ぐ** | 出す |
| `driveAvailableAtStart`（開始時のドライブ） | **引き継ぐ** | 出す |
| `saAvailableAtStart`（開始時の SA） | **引き継ぐ** | 出す |
| `position`（始動位置の区分） | **引き継ぐ** | 出す（プルダウン） |
| `startPositionMass`（始動位置のマス数） | **引き継ぐ** | 区分のプルダウンが書く |
| `hitType`（ヒット種別） | **引き継ぐ** | 出す（プルダウン） |
| `customStates`（キャラ固有状態） | **引き継ぐ** | 出す |
| `memo`（メモ） | **引き継ぐ** | 出す |
| `steps`（レシピ） | **引き継ぐ**（`Step[]` のまま） | 出す |
| `carryDistanceMass` ・`opponentStance` ・`opponentSize` ・`starterMeaty` ・`driveDamage` ・`saGaugeConsumed` ・`driveGaugeConsumed` ・`link` ・`videoPath` ・`imagePath` ・`tagIds` ・`okiOptions` ・`okiVerified`（13 欄） | **新規の既定値**（`initialBasic(undefined, …)`） | 出さない |
| `setupsToCreate` ・`linkedSetups` | 渡さない（新規の既定＝空） | 出さない（compact の面に無い） |

★引き継ぐのは表の「引き継ぐ」の欄だけである（受け取る側は `{...initialBasic(undefined, キャラ), ...引き継いだ欄}`）。⇒ 面に出していない欄に、state が無いときと違う値が入る経路は無い（§9.1）。

### 2.2 初期値の経路（§3.3-2 ・§9.3-1）

`mode="copy"` は `initial: ComboDetail`（id ・版 ・題「コピー」・保存のときの分岐）を経るため、乗せるとコピーの振る舞いが混ざる。⇒ **`new` に口を足した**（`ComboEditor` の prop `quickCreateCarry` → `useComboEditorFormState` の `basic` ・`steps` の遅延初期化子）。state が無いときは今の式をそのまま通る。⇒ 撤退条件 1 には当たらない（golden 差 0＝§5）。

### 2.3 値の形の違い（§3.3-3）

送る側（簡易登録の面）と受ける側（専用画面）は同じ `BasicFieldsValue` ・`Step` を使う。⇒ 写し替えは無い（ステップ ・キャラ固有状態 ・始動位置とも型が同じ）。

### 2.4 離脱ガードの基準値（§3.3-4 ・§9.3-2）

`useComboEditorDirtyGuard` の基準値（`dirtyBaseline`）は初回描画の `formDirtyKey` を遅延初期化子で持つ。引数 `startUnsaved` を足し、真なら基準値を `formDirtyKey` が作らない定数 `QUICK_CREATE_CARRIED_BASELINE` にした ⇒ 開いた直後から `isUnsaved`。保存が済むと既存の `setDirtyBaseline` で今の値へ合わせられて解ける。`isUnsaved` から先（`useUnsavedChangesGuard` → 番人 ・`beforeunload` ・リンクの横取り）は既存のまま。⇒ **ほかの画面の離脱ガードは変わらない**（撤退条件 2 には当たらない）。

### 2.5 state の寿命（§3.3-5）

`BrowserRouter` の `navigate(…, { replace: true })` は `history.replaceState` を同期で打ち、`idx` を保つ（`key` は新しくなる＝レビュー 中-1 で訂正。コードは `key` に依存していない）。⇒ `ComboEditorPage` の effect で 1 回だけ消す。★順序: この effect は子（`ComboEditor`）がガードを登録した後、provider が番人を積む前（provider の次の描画の effect）に走る。⇒ 番人の目印を消さない（テスト「受け取りは 1 回だけ」が `replace` → `sentinel push` の順を見る）。

### 2.6 一覧の側の番人（§3.3-6）

直しかけの面があると、ガードが番人の履歴を積んでいる。その上でそのまま `navigate` すると番人が履歴の途中に残る（戻るが 1 回空振りする）。⇒ 「破棄して移る」と同じ順にした＝`useInlineComboEdit` の `discardAndProceed` から「面を閉じる → 番人が下りる popstate を待つ → 行う」を `closeThenRun` へ切り出し、［詳細登録］でも使う（`discardAndProceed` の振る舞いは不変）。

### 2.7 既存のテストの前提（§3.3-7 ・`E-931` ・`E-933`）

| テスト | 前提 | 扱い |
|---|---|---|
| `web/src/pages/ComboListPage.quick-register.test.tsx` の表の行「［詳細登録］(素の navigate)」 | 直しかけなら確かめる | **仕様の変更として外した**（本表から外し、下の新しい describe で「確かめずに state つきで移る ・番人を残さない」「未編集なら state なし」を見る） |
| 同ファイル ・`ComboListPage.inline-edit.test.tsx` の偽のフォーム | ボタンの `onClick` に `onOpenFullEditor` をそのまま渡していた | クリックのイベントが `carry` として渡る形になる（型検査が赤で知らせた）⇒ `() => onOpenFullEditor?.()` に直した |
| `ComboEditor.inline.test.tsx` の［全部の項目を編集］・［詳細登録］の呼び出しの回数 | 回数だけを見る | 変更なしで緑 |
| E2E `m56-03-quick-register.spec.ts` | ［詳細登録］を押していない | 変更なし（段 (i) で緑） |
| 常設の golden `ComboEditor golden` ・`ComboEditorBasicFields golden` | state なしの描画 | 差 0（§5） |

### 2.8 段 (ii) の基準値（§3.3-8 ・編集の前・`ea97052`）

```
GO EXIT=0       （make test-go-debug。--- FAIL 0 件 ／ ok 73 行）
WEB EXIT=0      （make test-web。Test Files 332 passed ／ Tests 4852 passed）
E2E: 593 passed ・0 failed の時点で打ち切られた（make e2e。639 本のうち。背景実行の時間上限を 600 秒にしていたため止まった＝製造の設定の誤り。EXIT は取れていない）
```

## 3. 実装（as-built）

| ファイル | 変更 |
|---|---|
| `web/src/features/combo/quickCreateCarry.ts`（新規） | 型 `QuickCreateCarry` ・欄の表 `QUICK_CREATE_CARRY_FIELDS` ・`buildQuickCreateCarry`（面の値から作る）・`readQuickCreateCarry`（形 ・目印 ・キャラを検査して読む）・`applyQuickCreateCarry`（新規の既定値に引き継ぐ欄だけを重ねる） |
| `web/src/features/combo/comboEditorExit.ts` | inline の `onOpenFullEditor` を `(carry?: QuickCreateCarry) => void` に |
| `web/src/features/combo/components/ComboEditor.tsx` | prop `quickCreateCarry`（専用画面の新規だけ）／［詳細登録］は簡易登録で直しかけのときだけ `buildQuickCreateCarry(basic, steps)` を渡す（その場の編集の［全部の項目を編集］は何も渡さない）／ `startUnsaved` を初回描画の値で固定してガードへ |
| `web/src/features/combo/hooks/useComboEditorFormState.ts` | `quickCreateCarry`（新規 ・initial なしのときだけ）を `basic` ・`steps` の初期値に |
| `web/src/features/combo/hooks/useComboEditorDirtyGuard.ts` | `startUnsaved` ・`QUICK_CREATE_CARRIED_BASELINE` |
| `web/src/features/combo/hooks/useInlineComboEdit.ts` | `closeThenRun` を切り出し（`discardAndProceed` も使う）・返す |
| `web/src/pages/ComboListPage.tsx` | 簡易登録の `onOpenFullEditor`: `carry` があれば `closeThenRun(() => navigate(newComboHref, { state: carry }))`、無ければ今のまま |
| `web/src/pages/ComboEditorPage.tsx` | 新規のときだけ `useState` で 1 回だけ `readQuickCreateCarry(location.state, initialCharacterId)`、受け取ったら effect で `replace` して state を消す。`ComboEditor` へ渡す |

### 3.1 設計判断（複数案と選定理由）

| 判断 | 採った案 | 退けた案と理由 |
|---|---|---|
| 受け取りの経路 | `new` に口を足す | `copy`（`initial` に詰める）＝版 ・題 ・保存の分岐（hasKeyChanges の省略等）が混ざる（§9.3-1） |
| 渡す欄 | 表の「引き継ぐ」10 欄だけを送り、受け取る側で新規の既定値に重ねる | `BasicFieldsValue` を丸ごと送る＝出していない欄が既定値であることを型で守れない（今は既定値でも、面に欄が増えたときに黙って混ざる） |
| 開いた直後から未保存 | 基準値を番兵の文字列にする（`startUnsaved`） | 基準値を「何も無い新規のキー」にする＝簡易登録でトグルだけ外した値が新規の既定と同じになり、未保存にならない端がある（開発者の決定 2 と食い違う） |
| state を消す | `navigate(同じ URL, { replace: true, state: null })` | `window.history.replaceState` を直に打つ＝ルータの位置の勘定の外で履歴を書き換える（`NavigationGuardProvider` の注記が戒める型） |
| 一覧から移る順 | `closeThenRun`（「破棄して移る」と同じ順） | 素の `navigate`＝番人が履歴の途中に残る ／ `NavigationGuardProvider` に state つきの「確かめずに離れる」を足す＝provider の API ・ほかの画面に触れる |

推測（指示書 §9.2）: 型 ・関数 ・ファイル ・テストの名前（`QuickCreateCarry` ・`quickCreateCarry.ts` ・`closeThenRun` ・`startUnsaved` ・`QUICK_CREATE_CARRIED_BASELINE`）。

## 4. テスト

| 種類 | ファイル | 見ること |
|---|---|---|
| Vitest（新規） | `web/src/features/combo/quickCreateCarry.test.ts`（9 本） | 引き継ぐ 10 欄の一覧 ・表が全欄を持つ ・往復（JSON で履歴を通しても）・出していない 13 欄は新規の既定値 ・送る値に出していない欄が入らない ・キャラ固有状態なしの往復 ・捨てる場合（キャラ違い ・`?character=` 無し ・state 無し ・`fromSave` ・目印違い ・形崩れ 6 通り） |
| Vitest（新規） | `web/src/pages/ComboEditorPage.quick-create-carry.test.tsx`（9 本。本物の `ComboEditor` ・離脱ガード ・`BrowserRouter`） | 受け取り＝描画 ・保存の本文（全項目 ・出していない欄の既定値 ・レシピ）を**キャラ固有状態を持たないキャラ ・持つキャラの両方**で ／ 仮登録のトグル ／ キャラ違いは捨てる ／ 1 回だけ（`replace` → `sentinel push` の順 ・`usr` が null ・`idx` 保つ）／ 作り直しても引き継がない ／ 離脱ガード（受け取ったとき＝リンクで確かめ ／ state なし＝確かめない ／ 保存の後＝確かめない） |
| Vitest（追加） | `web/src/features/combo/components/ComboEditor.inline.test.tsx`（2 本） | ［詳細登録］＝未編集なら引数なし ・直しかけなら面の値（10 欄の一部 ・レシピ ・キャラ。出していない欄は入らない）／ その場の編集の［全部の項目を編集］は直しかけでも引数なし |
| Vitest（直し ・追加） | `web/src/pages/ComboListPage.quick-register.test.tsx`（2 本追加 ・表の 1 行を外した） | 直しかけ＝確かめなしで `/combos/new?character=1` へ ・state が届く ・面は閉じている ・番人が残らない ・離脱ガードの確かめも出ない ／ 未編集＝state なし |
| E2E（新規） | `web/e2e/m59-01-quick-register-carry.spec.ts`（幅 1280 ・390 × 2 本） | 簡易登録 → 技を足す（盤のダイアログ）・ヒット種別のプルダウン ・メモ ・ダメージ →［詳細登録］→ 同じ値 ・仮登録オン ・開いた直後から未保存 → 何も触らずに離れると確かめ（**幅 390＝フッターのリンク ／ 幅 1280＝ブラウザの戻る**）→ 留まる → 保存 → API で全項目と既定値 → 一覧に新しい行 ・面は閉じている ／ 未編集の［詳細登録］は今のとおり |

★E2E の置き換え（推測）: 指示書 §5 は「ヘッダのリンクで離れる」と書くが、**専用の新規登録画面には共通ヘッダが無く**（`ComboEditorPage.tsx` の注記）、**フッターは幅 640 未満だけ**（`Footer.tsx` の `sm:hidden`）。⇒ 幅 1280 には画面内のリンクが無い。幅 390 はフッターのリンク、幅 1280 はブラウザの戻る（どちらも §4.4 が挙げる経路）にした。

## 5. 常設の golden（`SUPP-001` §5.5.9）

`ComboEditor golden`（`web/src/features/combo/components/ComboEditor.golden.test.tsx`）・`ComboEditorBasicFields golden`（同 `ComboEditorBasicFields.golden.test.tsx`）は**期待値を更新せずに緑**（`TACPENDIUM_UPDATE_GOLDEN` を付けて回していない）。⇒ state が無いときの新規登録画面は差 0。さらに §6 (4) で、受け取ったときの未保存の扱いを外した状態でも 2 本が緑であることを確かめた。

## 6. 破壊確認（§4.5）

### (1) 渡す値の 1 項目（開始時の SA）を state に入れない

`QUICK_CREATE_CARRY_FIELDS` の `saAvailableAtStart` を `"default"` にした（あわせて検査表の型を合わせる 1 行）。

```
BREAK1 EXIT=1
 FAIL  src/pages/ComboEditorPage.quick-create-carry.test.tsx > … > キャラ固有状態を持たないキャラ > 受け取った値を初期値として描き、保存すると全項目が送られる(出していない欄は新規の既定値)
 FAIL  src/pages/ComboEditorPage.quick-create-carry.test.tsx > … > キャラ固有状態を持つキャラ > 受け取った値を初期値として描き、保存すると全項目が送られる(出していない欄は新規の既定値)
AssertionError: expected '' to be '2' // Object.is equality
 FAIL  src/features/combo/quickCreateCarry.test.ts > QUICK_CREATE_CARRY_FIELDS(面の値の全数の表＝§3.3-1) > 引き継ぐ欄は、簡易登録の面に出している 10 欄である(キャラ ・レシピは別に持つ)
AssertionError: expected [ 'customStates', 'damage', …(7) ] to deeply equal [ 'customStates', 'damage', …(8) ]
 FAIL  src/features/combo/quickCreateCarry.test.ts > build → read → apply の往復 > 面に出していない欄は、state が無いときの新規と同じ既定値(§4.2 ・§9.1)
AssertionError: expected [ 'saAvailableAtStart', …(13) ] to have a length of 13 but got 14
      Tests  4 failed | 14 passed (18)
```

戻した後の `git status --short`: （空）

### (2) 受け取りの後に state を消す処理を外す

`ComboEditorPage.tsx` の `navigate(…, { replace: true, state: null })` を外した。

```
BREAK2 EXIT=1
 FAIL  src/pages/ComboEditorPage.quick-create-carry.test.tsx > … > 受け取りは 1 回だけ: 同じ URL のまま state を消し(replace)、その後で番人を積む(目印を潰さない)
AssertionError: expected 'sentinel push ' to be 'replace /combos/new?character=1' // Object.is equality
 FAIL  src/pages/ComboEditorPage.quick-create-carry.test.tsx > … > 再読込 ・保存の後の「戻る」で同じエントリへ戻っても、引き継いだ値では開かない
AssertionError: expected '引き継ぐメモ' to be '' // Object.is equality
      Tests  2 failed | 7 passed (9)
```

戻した後の `git status --short`: （空）

### (3) 受け取ったときの未保存の扱いを外す

`useComboEditorDirtyGuard.ts` の基準値を常に `formDirtyKey(…)` にした（`startUnsaved` を見ない）。

```
BREAK3 EXIT=1
 FAIL  src/pages/ComboEditorPage.quick-create-carry.test.tsx > … > 受け取りは 1 回だけ: 同じ URL のまま state を消し(replace)、その後で番人を積む(目印を潰さない)
AssertionError: expected undefined to be 'sentinel push ' // Object.is equality
 FAIL  src/pages/ComboEditorPage.quick-create-carry.test.tsx > … > 離脱ガード: 受け取ったときは、何も触らずに画面内のリンクで離れようとすると確かめが出る
AssertionError: expected null not to be null
      Tests  2 failed | 7 passed (9)
```

★同じ走行の中で「離脱ガード: 受け取らなかったとき(state なし)は今のまま」は**緑のまま**（7 passed に入る）。

### (4) state が無いときの新規が変わっていない（`E-950`）

(3) を外したままで、state なしの新規のテストと常設の golden 2 本を回した:

```
BREAK4(state なし ・golden を (3) の下で) EXIT=0
 Test Files  5 passed (5)
      Tests  248 passed (248)
```

（`ComboEditorPage.test.tsx` ・`ComboEditorPage.character.test.tsx` ・`ComboEditor.golden.test.tsx` ・`ComboEditorBasicFields.golden.test.tsx` ・`ComboEditor.test.tsx`）

戻した後の `git status --short`: （空）

## 7. 段 (i) ・段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec を足す）

### 7.1 段 (i)

```
pnpm typecheck:e2e                     TYPECHECK_E2E EXIT=0
make e2e-only P="m59-01-quick-register-carry.spec.ts"            EXIT=0   4 passed
make e2e-only P="<scripts/e2e-specs-for-route.sh /combos/new の 50 本 ＋ m59-01 ＋ m56-03>"   EXIT=0   332 passed (5.7m)
bash scripts/check-import-order.sh        EXIT=0
bash scripts/check-browser-storage-keys.sh EXIT=0
bash scripts/check-ui-japanese-literals.sh EXIT=0
bash scripts/check-code-doc-refs.sh       EXIT=0
bash scripts/check-enum-sync.sh           EXIT=0
```

★初回の `m59-01` は 2 本が赤だった（spec 側の誤り 2 つ＝新規の保存の後は一覧へ戻る〔詳細へ移ると書いていた〕／ フッターの「コンボ」が「マイコンボ」にも当たった〔`exact` を付けた〕）。直して 4 passed。

### 7.2 段 (ii) の全数

```
make test-go-debug   GO EXIT=0    --- FAIL 0 件 ／ ok 73 行                                  （f77b201）
make test-web        WEB EXIT=0   Test Files 334 passed (334) ／ Tests 4873 passed (4873)     （f77b201）
make e2e（1 回目）   E2E EXIT=2   2 failed ／ 641 passed (10.8m)                              （f77b201）
make e2e（2 回目）   E2E EXIT=0   643 passed (10.0m) ／ 失敗 0 件                              （d363156・単独で回した）
```

★1 回目の赤は新しい spec の 2 本だけ（幅 1280 ・390 の「入れた値が…保存できる」）＝`expect(newId).toBeGreaterThan(0)` が 0。原因は spec 側＝作った id を一覧の API から memo で探していたが、全数の走行ではほかの spec の行が多く、一覧のページ（既定 100 件）に入らなかった。⇒ 保存の応答（`POST /api/combos`）から id を取る形に直した（`d363156`）。アプリの振る舞いは変えていない。2 回目は全数が緑。`d363156` は spec だけの変更であり、Go ・Vitest の結果は `f77b201` のものを使う。

### 7.3 常設の検査（コマンドごと。1 本目は `check-artifact-integrity.sh`。リリース系 5 本を除く 22 本。`scripts/check-*.sh` は全 27 本）

各検査を `bash scripts/check-<名>.sh > tmp/m59-01/chk-<名>.txt 2>&1; echo "… EXIT=$?"` の形で順に回した（`d363156`・本報告の草稿を置いた後）:

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=1
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

★`check-progress-log-index.sh` の赤は「本報告に対応する索引行が `progress-log.md` に無い」＝索引行は Phase D の工程（この時点では未実施）。⇒ 索引行を書いた後に回し直す（§10.2）。

## 8. 変更統計（`git diff --stat ea97052`・`f77b201` の時点。`d363156` は spec の 1 ファイルだけ）

```
 web/e2e/m59-01-quick-register-carry.spec.ts        | 150 ++++++++++
 web/src/features/combo/comboEditorExit.ts          |   5 +-
 .../combo/components/ComboEditor.inline.test.tsx   |  48 +++
 web/src/features/combo/components/ComboEditor.tsx  |  27 +-
 .../combo/hooks/useComboEditorDirtyGuard.ts        |  16 +-
 .../combo/hooks/useComboEditorFormState.ts         |  12 +-
 web/src/features/combo/hooks/useInlineComboEdit.ts |  51 ++--
 web/src/features/combo/quickCreateCarry.test.ts    | 139 +++++++++
 web/src/features/combo/quickCreateCarry.ts         | 137 +++++++++
 .../ComboEditorPage.quick-create-carry.test.tsx    | 324 +++++++++++++++++++++
 web/src/pages/ComboEditorPage.tsx                  |  24 +-
 web/src/pages/ComboListPage.inline-edit.test.tsx   |   2 +-
 .../pages/ComboListPage.quick-register.test.tsx    |  68 ++++-
 web/src/pages/ComboListPage.tsx                    |   9 +-
 14 files changed, 975 insertions(+), 37 deletions(-)
```

★新規のつもりのファイル 4 本（`quickCreateCarry.ts` ・`quickCreateCarry.test.ts` ・`ComboEditorPage.quick-create-carry.test.tsx` ・`m59-01-quick-register-carry.spec.ts`）は `+` だけ（deletions 0）。作る前に同名が無いことを `ls` で確かめた（`E-225`）。deletions のある既存ファイルは、置き換えた行（`useInlineComboEdit.ts` の切り出し ・`ComboListPage.quick-register.test.tsx` の表の 1 行 ・注記の書き換え）である。

## 9. 撮影 ・開発者の手動確認（§7.1-4）

撮影: `M5901_SHOTS=1 make e2e-only P="m59-01-quick-register-carry.spec.ts"`（EXIT=0 ・4 passed）で `docs/progress/M59-01-shots/` へ 6 枚。

| ファイル | 中身 |
|---|---|
| `quick-1280.png` ・`quick-390.png` | 簡易登録の面に値を入れたところ（技 1 手 ・ヒット種別 カウンター ・メモ ・ダメージ 1234） |
| `full-1280.png` ・`full-390.png` | ［詳細登録］の後の専用の新規登録画面（同じ値が入っている） |
| `guard-1280.png` ・`guard-390.png` | 何も触らずに離れようとしたときの確かめ（1280＝戻る ／ 390＝フッターのリンク）。★ダイアログが出かけの途中（フェードイン）で撮れている |

開発者の手動確認（指示書 §7.1-4）は (a)〜(f) **すべて問題なし**（2026-11-18・開発者の報告。手順は製造が示した）。各項目を裏付ける自動テストも併記する:

| # | 確認 | 裏付ける自動テスト | 結果 |
|---|---|---|---|
| (a) | 簡易登録で入れた値が［詳細登録］で新規登録画面に入っている | E2E `m59-01` 1 本目 ・`ComboEditorPage.quick-create-carry.test.tsx`「受け取った値を初期値として描き…」 | 問題なし（2026-11-18・開発者の報告） |
| (b) | 何も触らずに離れようとすると確かめが出る | E2E `m59-01` 1 本目（390＝フッター ／ 1280＝戻る）・同 Vitest「離脱ガード: 受け取ったときは…」 | 問題なし（2026-11-18・開発者の報告） |
| (c) | そのまま保存できる | E2E `m59-01` 1 本目（保存 → API で全項目）| 問題なし（2026-11-18・開発者の報告） |
| (d) | 保存の後に「戻る」で引き継いだ値が出ない | Vitest「受け取りは 1 回だけ…」・「再読込 ・保存の後の『戻る』で…」 | 問題なし（2026-11-18・開発者の報告） |
| (e) | 未編集で［詳細登録］を押すと今のとおり | E2E `m59-01` 2 本目 ・`ComboListPage.quick-register.test.tsx`「未編集: 今と同じ…」 | 問題なし（2026-11-18・開発者の報告） |
| (f) | スマホ幅で使える | E2E `m59-01` の幅 390 | 問題なし（2026-11-18・開発者の報告） |

## 10. レビュー ・取り込み

- レビュー: `docs/progress/m59-01-review.md`。`tacpendium-reviewer`（Write ・Edit を持たない定義）で fresh に起動した。起動の前後で作業ツリーの指紋が一致（`6e228f7f…`）。報告書は返された全文を親が保存した。
- 集計: 高 2 / 中 3 / 低 2 ＝ 全 7 件。採用 6 ・一部採用 1 ／ 不採用 0。**「高」の不採用 0 件**。再レビューの往復 0 回。

| 指摘 | 採否 | 要旨 |
|---|---|---|
| 高-1 失効した文面 `createHiddenFieldErrorNote`（5 言語） | 採用 | 「入れ直してください」→「直してください（入れた内容は引き継ぎます）」。ko ・zh は `locale-merge.mjs --replace`（`93974c8`） |
| 高-2 手動確認 ・撮影 | 一部採用 | 撮影は撮った（§9）。(a)〜(f) は開発者の手番とした（製造が行える部分は全部行った。「高」の不採用ではない）。⇒ 開発者が (a)〜(f) すべて問題なしと報告した（2026-11-18） |
| 中-1 §2.5 の `key` | 採用 | 「`idx` を保つ（`key` は新しくなる）」へ |
| 中-2 E2E 基準値の打ち切り | 採用 | §2.8 に明記済み。編集後 ・取り込み後の全数を §7.2 ・§10.1 に |
| 中-3 索引行 ・設計伝達レポート | 採用 | §11 |
| 低-1 effect の依存配列 | 採用 | 注記（`93974c8`） |
| 低-2 E2E の並びへの依存 | 採用 | 注記（`93974c8`） |

採否の理由の全文はレビュー報告書の末尾「取り込み結果（自動トリアージ）」。

### 10.1 取り込みの後の段 (ii)（`93974c8`）

```
make test-go-debug   GO EXIT=0    --- FAIL 0 件 ／ ok 73 行
make test-web        WEB EXIT=0   Test Files 334 passed (334) ／ Tests 4873 passed (4873)
make e2e             E2E EXIT=0   643 passed (10.0m) ／ 失敗 0 件（単独で回した）
```

取り込みの途中（段 (i)）: `pnpm exec vitest run src/features/combo src/pages src/lib` EXIT=0（Test Files 160 passed ／ Tests 2844 passed）・`check-ui-japanese-literals.sh` ・`check-import-order.sh` ・`check-code-doc-refs.sh` EXIT=0。

### 10.2 完了報告 ・索引行を書いた後の常設の検査

索引行（§11）・本報告 ・レビュー報告書 ・設計伝達レポートを書いた後に、同じ 22 本を回し直した（§7.3 で赤だった `check-progress-log-index.sh` は緑になった）:

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

この手番で新しく作った報告 3 本を `check-md-emphasis.sh` のファイル引数モードへ渡した:

```
bash scripts/check-md-emphasis.sh docs/progress/M59-01-completion-report.md docs/progress/m59-01-review.md docs/handover/design-reports/20261118-m59-01-design-exceptions.md
md-emphasis(3 files) EXIT=0   検出: 0 行
```

## 11. 記録

- `docs/progress/progress-log.md` の末尾へ索引行を足した。
- 設計伝達レポート `docs/handover/design-reports/20261118-m59-01-design-exceptions.md`。§2 は 1 件（E2E の「ヘッダのリンク」の置き換え）、§4 に手動確認の結果（問題なし）と閉じてよい followup 1 件、§6 に `DES-005` §5.4 ・§5.7 の CHANGE のたたき台。
- 停止規律に当たる未解消の項目: なし（レビュー 7 件を取り込み〔高-2 の手動確認は開発者が行い、すべて問題なし〕、再レビューの往復は 0 回）。

## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（製造は採番しない。`DES-005` §5.4 ・§5.7 の原稿は設計伝達レポート §6 に書く＝設計卓が起票＋同時反映する）。
- マイグレ連番の消費: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md`: 再生成しない（`D-979`）。
- `web/CLAUDE.md` §1 の台帳: **変更なし**（ブラウザストレージを使わない）。
- ロケール: **変更なし**（§9.4-2 の決定＝知らせを出さない）。
- 実施の状態: `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**。設計伝達レポートは**作成済み**。完了報告を入力に取る検査は、本報告と索引行を書いた後に回し直した（§10.2）。
