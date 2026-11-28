# 設計伝達レポート（例外レポート） — `M56-01`（コンボの編集フォームを専用画面から切り離す・振る舞いは変えない）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-11。`/ipf M56-01` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M56-01-detach-combo-editor-from-page.md` v1.0.0 |
| 実装コミット | ブランチ `claude/practical-maxwell-c7fjqh`（push 済み）。着手基点 `2c82524`。本体 `d43e691` → テスト ＋ 修正 `c8fea92` → 検査の指摘 `61a5a77` → 取り込み `b72b48f` ほか |
| 関連 | 完了報告 `docs/progress/M56-01-completion-report.md` ／ レビュー `docs/progress/m56-01-review.md` |
| レビュー集計 | 高 3 / 中 3 / 低 4 ＝ 全 10 件。採用 9 / 不採用 1（低-2）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。★高-3 は「完了の前に埋める欄」で、開発者の手動確認だけは開発者の手番として残る |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`followup-backlog.md` ・`go.mod` ・`web/package.json` の差分 0 |
| Plan の承認（§9.4） | 2026-11-11。§9.4-1＝**(a) 今の id のまま**（inline のときだけ接頭辞）／ §9.4-2＝**(b) 印 1 つ ＋ 2 callback** ／ 製造から足した問い＝inline のときの競合の［読み込み直す］は **`window.location.reload()` のまま**（`DES-005` §5.7 規則 8 の字義どおり） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-1（出口の形と、出来事ごとの表）と §4-1（`M56-02` で決めること）。** 専用画面の振る舞いは変えていないので、§6 の CHANGE は要らない見込み。
- **★開発者の手動確認で、今までからある穴を 1 つ見つけた**（§4-3＝同じブラウザの別タブでは競合のダイアログが出ず、他のタブの変更を黙って上書きしうる）。M56-01 の前からの動きだが、データの消失の型なので、`M56-02` の前に割付を決めてほしい。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

API ・スキーマ ・専用画面の振る舞いは変えていない（新設 ・変更した API 経路は無い）。以下は**部品の形**であり、DES への反映は要らない見込みである（`M56-02` が使う形として読んでほしい）。

### §1-1 出口 `exit`（`web/src/features/combo/comboEditorExit.ts`）

```ts
type ComboEditorExit =
  | { kind: "page" }                                   // 省略時の既定＝今の動き（専用画面）
  | { kind: "inline"; onSaved: (s: ComboEditorSaved) => void; onCancel: () => void };
interface ComboEditorSaved {
  comboId: number;                         // 保存 ・復元の後の行の id（識別キーを変えた PUT では新しい id）
  combo: Combo | ComboDetail | null;       // 応答の行。復元の応答が本文を持たないときだけ null
  replacedFromId: number | null;           // PUT で id が変わったときの元の id（変わらなければ null）
  via: "save" | "partialFailure" | "promote" | "restore";
}
```

| 出来事 | page（既定） | inline |
|---|---|---|
| 保存が済んだ（警告ありなら確認の［進む］の後） | 行き先へ移る（`leaveAfterSaveTo`） | `onSaved`（via `save`） |
| 保存は済んだが紐付け ・採用が落ちた | 詳細へ移る | `onSaved`（via `partialFailure`） |
| 本登録への昇格（`PromoteToFinalButton`） | 詳細へ移る | `onSaved`（via `promote`） |
| ゴミ箱の同じものを復元した | 詳細へ移る（`navigate`） | `onSaved`（via `restore`） |
| キャンセル | 戻り先か履歴を戻る（未保存の確認を挟む） | `onCancel`（**確認を挟まない**） |
| 競合（404）の［一覧へ］ | `/combos` へ移る | `onCancel` |
| 競合（版の不一致）の［読み込み直す］ | 画面ごと読み込み直す | **同じ**（開発者の決定） |
| 警告の確認の［留まる］ | 何も呼ばない | **何も呼ばない**（保存できたことが呼び手に伝わらない＝§4-1） |

- トーストと警告の確認ダイアログは今のまま先に出し、その後に callback を呼ぶ（テスト「編集の保存(PATCH)」が `onSaved` の時点でトーストが 1 件出ていることを見る）。
- inline では**遷移の state（確定反撃サーチの文脈＝`useComboEditorPunishContext`）を読まない**（§3-2）。

### §1-2 DOM の id の範囲（`web/src/lib/dom-id-scope.tsx`）

- `DomIdScopeProvider({ prefix })` の中で `useScopedDomId(base)` は `${prefix}-${base}`、範囲の外では `base` をそのまま返す。
- `ComboEditor` は **inline のときだけ** `useId()` から `:` を外した値（`ce-r3` の形）を接頭辞にして自分の部分木を包む。**専用画面とセットプレイのエディタは範囲の外なので、今の id のまま**（golden ・E2E ・aria の参照は 1 つも動いていない）。
- 範囲を通すようにした id は 7 部品 ・9 種類: パネル（`ComboEditorFieldsPanel` ・`ComboEditorRecipePanel`）・タブと `aria-controls`（`ComboEditorTabList`）・保存できない理由と `aria-describedby`（`ComboEditorSaveRow`）・`modifiers-notes`（`ModifiersEditor`）・`warning-confirm-title`（`SaveWarningConfirmDialog`）・`pre-save-duplicate-body` ／ `-caution`（`components/PreSaveDuplicateDialog.tsx`＝共有部品）。
- タブのフォーカス（`useComboEditorTabs`）は、`document` 全体ではなく自分のフォームの根（`rootRef`）の中だけを探す。接頭辞は**引数で受ける**（呼び手の `ComboEditor` は範囲の Provider を自分で張る側で、context では読めないため）。

### §1-3 詳細の取得（`web/src/features/combo/components/ComboEditorLoader.tsx`）

- `{ comboId, renderStatus?, children: (initial: ComboDetail | undefined) => ReactNode }`。`useCombo(comboId)` で取り、読み込み中 ・失敗の `<p>`（旧のページと同じ class ・文言）を `renderStatus` に渡す（既定はそのまま返す）。id が数でないときは取得せず、`undefined` で `children` を呼ぶ（専用画面の今の動き＝`?copyFrom=abc`）。
- 専用画面（`pages/ComboEditorPage.tsx`）は、編集 ・コピーのときにこれを使い、枠（`<main>` と見出し）はページが持つ。URL を読むのはページのまま。

### §1-4 §3.3-1 ・2 の全数（今の HEAD で数え直した値）

- **画面の遷移につながる箇所は 9 か所**（RESEARCH は 7）。RESEARCH の表に無かったのは、`leaveAfterPartialFailure`（`comboEditorSaveCompletion.ts`。呼び手は `comboEditorCreateFlow.ts` 3 か所 ・`ComboEditorSaveRow.tsx` の昇格）と、警告の確認の［進む］（`SaveWarningConfirmDialog.tsx`）の 2 つ。
- **固定の id は RESEARCH の 5 種類 ＋ `PreSaveDuplicateDialog` の 2 つ。** 全体を探す箇所は `getElementById` 2 か所 ＋ **タブの移動の群を探す `document.querySelector`**（`useComboEditorTabs.ts`。RESEARCH に無い）。
- 表の全行（箇所 ・直した形）は完了報告 §2.1 ・§2.2。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 問い | 回答（2026-11-11） |
|---|---|
| §9.4-1 専用画面の DOM の id | (a) 今の id のまま（inline のときだけ接頭辞） |
| §9.4-2 差し替えの粒度 | (b) 印 1 つ ＋ `onSaved` ・`onCancel` |
| inline のときの競合の［読み込み直す］（製造から足した） | `window.location.reload()` のまま（一覧の中でどうするかは `M56-02` の材料＝§4-1） |

### 3-2 推測で進めた点（指示書 §9.2）

- **inline では `location.state` を読まない。** 指示書は inline のときの扱いを書いていない。一覧のページの state はエディタ宛てではないと仮定した（テスト「inline では遷移の state(確定反撃サーチの文脈)を読まない」）。
- **競合（404）の［一覧へ］は inline では `onCancel`。** 一覧の中では既に一覧に居るため、「フォームを閉じる」に当たると読んだ。
- 部品 ・props ・関数 ・テストの名前（`exit` ・`ComboEditorExit` ・`ComboEditorSaved` ・`ComboEditorLoader` ・`DomIdScopeProvider` ・`useScopedDomId` ・`onProceed` ほか）。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 `M56-02`（一覧の中で使う）で決めること（指示書 §7.4 の求め）

1. **離脱ガードの切り替え**: inline のキャンセルは確認を挟まず `onCancel` を呼ぶ（破棄してよいかは呼び手が決める）。行を閉じてフォームが unmount すると、`useUnsavedChangesGuard` の cleanup が登録を外し、**確認なしに入力が消える**（RESEARCH §4.3 のとおり。本サブは変えていない）。dirty なフォームを持つまま画面を離れる操作は、今の仕組みのまま止まる。
2. **保存で dirty が落ちると、離脱ガードは自分の番人の履歴を `history.go(-1)` で下ろす**（同じ URL へ戻るだけ）。一覧の中でも同じことが起きる。一覧の側が `popstate` を見ているなら、この 1 回を区別する要がある（テストは「積んだ番人の数を超えて戻らない」で見ている＝`ComboEditor.inline.test.tsx` の `expectStayed`）。
3. **競合の後の扱い**: ［読み込み直す］は inline でも画面ごと読み込み直す（一覧の絞り込み ・開いた行 ・他の行の入力も消える）。部分の再初期化をするなら、`DES-005` §5.7 規則 8（「部分の再初期化は作らない」）を変える CHANGE が要る。材料: フォームの初期化は 1 本（`useState` の遅延初期化）なので、`ComboEditorLoader` で取り直して `key` を変えて作り直す形なら、初期化の経路は 2 本にならない。
4. **警告の確認の［留まる］**: 保存は済んでいるのに `onSaved` も `onCancel` も呼ばれない。フォームの `initial` は古い版のままなので、新規はもう一度保存すると 2 件目ができ、編集は古い版で保存して 409 になりうる。あわせて、inline では警告の確認の文言（「{target}へ移動しますか」）と競合の［一覧へ］の文言が、実際の動き（移らない ・フォームを閉じる）と合わない。
5. **タブの移動の群は `window.scrollTo({ top: 0 })` を呼ぶ**（`useComboEditorTabs.ts`）。一覧の中では画面の先頭へ飛ぶ。フォームの先頭へ寄せるかを決める。
6. **確定反撃サーチの文脈は inline では読まない**（§3-2）。一覧の行から確定反撃の採用を伴う新規登録をする導線を作るなら、文脈を props で渡す口が要る。

### §4-2 レビュー低指摘の繰越

- **低-2（不採用）**: 警告の確認の［留まる］で、控えた応答（`pendingSavedRef`）を null に戻していない。次の警告つき保存で上書きされ、読むのは［進む］だけなので今は無害。§4-1 の 4 と一緒に決める（［留まる］の口をダイアログへ足すかどうかが同じ決めごとのため）。

### §4-3 followup の候補

§4-1 は `M56-02` の材料であり、`M56-02` の指示書へ入れてもらえば足りる。以下の 1 件は、開発者の手動確認（2026-11-11）で見つかった**今までからある穴**で、新規登録の候補である。

#### `combo-editor-refetch-on-focus-bypasses-version-conflict`（スラッグは推測）

| 項目 | 内容 |
|---|---|
| 何が起きるか | **同じブラウザの別タブでは、競合（M22 の楽観排他）のダイアログが出ず、他のタブの変更を黙って上書きしうる。** 別ブラウザでは出る |
| 見つかった経緯 | 開発者の手動確認（指示書 §7.1-4 の 5）。同じブラウザの 2 タブで保存しても競合のダイアログが出ず、別ブラウザでは出た（2026-11-11） |
| 原因（推測・コードを読んだ範囲。実測していない） | TanStack Query の既定 `refetchOnWindowFocus`（`web/src/main.tsx` の `QueryClient` は既定を変えていない）が、タブへ戻ったとき（`visibilitychange`）にコンボの詳細を取り直す。取り直した値は `useCombo` → `ComboEditorLoader`（旧は `ComboEditorPage`）→ `ComboEditor` の `initial` へ渡り、PATCH の版（`buildPatchPayload(target=initial)` の `version: target.version`＝`web/src/features/combo/comboEditorPayload.ts`、呼び手は `comboEditorSaveFlow.ts` の `flow.runPatch(initial, …)`）は**新しい版**になる。一方、フォームの入力は `useState` の遅延初期化（最初に開いたときの値）のまま残る。⇒ 版が合うので保存が通り、送るのは最初に開いたときの値である。別ブラウザでは、ウィンドウを行き来しても `visibilitychange` が起きず取り直さないため、古い版のまま送って 409 になる |
| 失われうるもの | 例: タブ A でメモを「A」に直して保存 → タブ B に切り替え、ダメージだけ直して保存 → タブ B は最初に開いたときのメモを送るので、タブ A のメモの変更が消える（PATCH はメタデータを全欄送る）。識別キーを変える PUT でも同じ経路で版が新しくなる |
| 再現の手順（確かめ方） | 1. 同じブラウザで同じコンボの編集画面をタブ A ・B に開く 2. タブ A でメモを「A」に変えて保存 3. タブ B に切り替え、ダメージだけ変えて保存 4. 詳細でメモが「A」のまま残っているかを見る（消えていれば穴がある） |
| M56-01 との関係 | **M56-01 の前からの動き。** 旧 `ComboEditorPage`（着手基点 `2c82524`）も同じ `useCombo` の値を `initial` へ渡していた。M56-01 は取得を `ComboEditorLoader` へ移しただけで、取り直しの動きは変えていない |
| 割付の候補と理由 | **開発者の判断（ハード列＝データの消失）。** `M56-02` が一覧の中で `ComboEditorLoader` ・`ComboEditor` を使う前に決めたい——一覧の行の中では、他の行の保存や一覧の取り直しで同じ詳細のキャッシュが更新される機会が増え、同じ型が起きやすくなるため。直し方の候補（判断は設計卓 ・開発者）: (a) 編集中の詳細の取得は取り直しを止める（`refetchOnWindowFocus: false` 等を `useCombo` の編集の経路にだけ掛ける）／ (b) フォームが元にした版を初回の値で固定し、PATCH ・PUT はその版で送る（取り直しで `initial` が変わっても版は変えない＝409 が正しく出る）／ (c) 取り直しで版が上がったら、保存の前に競合として扱う。(b) は送る版の出どころを 1 つに決めるだけで、`DES-005` §5.7 の競合の規則（入力を保ったまま競合のダイアログ）にそのまま乗る |
| 新規か更新か | **新規登録**（`followup-backlog.md` に同じ型の行は無い見込み。設計卓が確かめてほしい） |

## §5 参考（触れていない＝不変の証跡）

- 常設の golden 2 本は差 0（`ComboEditor golden` 76 ・`ComboEditorBasicFields golden` 52）。`git diff --stat 2c82524 -- web/src/features/combo/components/testdata/` は空。
- `git diff --stat 2c82524 -- internal/ cmd/ migrations/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json` は空。
- 既存の E2E は全数で緑（新しい E2E は足していない＝指示書 §5）。数は完了報告 §7。
- 新規ファイル 5 本に deletions は無い（`git diff --numstat 2c82524`）。

## §6 CHANGE 起票のたたき台

なし（専用画面の振る舞い ・API ・スキーマは変えていない。`DES-002` §5.5 のコンポーネント階層 ・`SUPP-001` §5.3 のディレクトリ構成 ・§5.5.9 の golden の一覧は、粗い粒度で書かれており失効しない）。部品の在り処を DES へ書き足すかは設計卓の判断（§1 は `M56-02` の前提として読めば足りる）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **範囲の Provider を張る部品の中で、同じ部品が呼ぶフックは、その範囲を context で読めない。** `ComboEditor` が `DomIdScopeProvider` を自分で返し、同じ `ComboEditor` の中で呼ぶ `useComboEditorTabs` が `useDomIdScope()` を読んでいたため、接頭辞が null になってパネルが見つからなかった。型検査も既存のテストも緑で、**2 つのフォームを同時に描いてフォーカスを見るテストだけが赤で見つけた。** ⇒ Provider を張る部品の中のフックには、値を引数で渡す。「範囲が効いていること」は、範囲が 2 つある状態で確かめる。
- **id の重なりのテストは、確かめたい id が実際に DOM に出ている状態で回す。** 最初の版は、保存できない理由の段落が片方のフォームにしか出ない形で描いていたうえ、`if (describedBy)` で空振りしていた（レビュー高-2）。ダイアログの id も、開かないと DOM に無い（中-1）。⇒ 「重ならない」を主張するテストには、対象が 2 つずつ在ることの断言を先に置く。
