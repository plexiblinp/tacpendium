# M43-11 レビュー報告書

| 項目 | 内容 |
|------|------|
| 対象指示書 | `docs/instructions/M43-11-editor-step-list-correct-and-drag.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M43-11-review-checklist.md` v1.0.0 |
| 完了報告 | `docs/progress/M43-11-completion-report.md` |
| 着手基点 | `2306601` |
| 対象コミット | `ee32c0b`（実装）・`ab779a9`（NOTICE）・`7e5bac3` / `ffdd9f2`（完了報告） |
| レビュー日 | 2026-10-18 |

## 総評

`useStepListEditing` を 1 本にして「入れ替え中の `add` は置き換える」の分岐を 1 か所へ寄せた作りは筋がよい。全技一覧・仮想コントローラ・物理・キーボード・コマンド技はすべて `onStepAdd` → `handleVCStepAdd` → `stepList.add` を通ることをコードで確かめた。保存の形（`steps` の配列・`stepOrder` / `_order`）も変わっていない。依存は `@dnd-kit/core` ・`@dnd-kit/sortable` の 2 件だけで、ライセンスも報告にある。
一方で、**登録画面のように入力面が複数あると、「入れ替え」を押しても物理入力・キーボード入力の受け手がその面へ移らない**。このため、選んだ行が置き換わらず、別の面の末尾に技が足されうる（高-1）。チェックリスト §0.2 の最重要ゲート (1) に当たる。ほかに、失効した記述（`recipeDisplay.ts` の根拠コメント・テストや spec の名前）が残っている（高-2・高-3）。開発者の手動確認（§7.1-4）がまだ空であることも完了の前提を欠いている（高-4）。

## 設計準拠性レビュー結果

| # | 項目 | 評価 | 所見 |
|---|---|---|---|
| 1 | §1.2-1 補足のボタン（§9.4-1 = (c)） | ○ | `StickyNote` ＋「補足」、aria-label「補足を編集」、押したときの振る舞いは変わらない（`StepRow.tsx` の `step-list-modifiers`）。ただし、開いたダイアログの題は「ステップ編集: X」・「ステップの修飾情報を編集します」のままで、ボタンの語と揃っていない（中-1） |
| 2 | §1.2-2 技の訂正：単一の面での全経路 | ◎ | `RecipeBuilder.tsx:138`・`:166`、`SetupRecipeEditor.tsx:157`・`:166` がどちらも `stepList.add` を通る。`VirtualController` → `useControllerInput`（`:70`・`:84`・`:91`）と `usePhysicalRecipeInput`（`:324`・`:341`）の呼び出し元を辿り、`onStepAdd` 以外に技を足す経路が無いことを確かめた |
| 3 | §1.2-2 技の訂正：入力面が複数あるとき | × | 高-1。入れ替えを始めても物理入力の受け手（owner）が移らない |
| 4 | §9.4-2 = (b) 補足を消す | ◎ | `replaceItemAt` が行ごと置き換える。単体テスト（`stepListOps.test.ts`）と E2E（保存の要求に `modifiers` が無い）で確かめている |
| 5 | §4.2 取り消し・他の操作 | ○ | やめる・同じ行・Esc の 3 つがある。↑↓・削除・末尾の削除・補足を開くときは入れ替えを取り消す。同じ位置へ落としたドラッグだけは取り消さない（低-2） |
| 6 | §1.2-3 / §4.3 ドラッグ | ○ | マウス・タッチ（200ms の長押し）・キーボードで動き、`DragOverlay` で浮かせ、`verticalListSortingStrategy` で他の行が動く。↑↓ は残り、両方とも `moveItem` を通る。`prefers-reduced-motion` のときは transition と drop animation を null にしている。ただし、自動テストも手動確認の項目も無い（中-3） |
| 7 | §9.4-3 = (a) セットプレイ | ◎ | `SetupRecipeEditor` も `StepRow` ・`useStepListEditing` を使う。ついでに `as any` が 1 件消えた |
| 8 | §1.3 保存の形・API・検証 | ◎ | `ComboEditor.tsx:396`・`:419` の保存の写像は変わっていない。`internal/` ・`migrations/` ・`docs/design/` ・`followup-backlog.md` の差分は 0 |
| 9 | §5 テスト | △ | 純粋関数・フック・部品・E2E 5 本はある。物理（Gamepad）とコマンド技の経路では入れ替えのテストが 0 本。Vitest の土台（`commandMode.test.tsx`）があるのに使っていない（中-2） |
| 10 | §4.4 破壊確認 | ◎ | 出力と、戻した後の `git status --short` がある。隣どうしの移動では検出できないことの分析も正しい |
| 11 | 依存（§6・`rules-dependency-policy.md`） | ○ | 2 件・MIT・版・増分（+59.53 kB / gzip +20.07 kB）が報告にある。lockfile の増分は `@dnd-kit` 4 件だけ（`tslib` は既にあった）。選定理由の progress-log への記録は Phase D の手番（完了報告に明記済み）。推移依存 `@dnd-kit/utilities` が 2 年を越えている扱いは質問として残す（中-5） |
| 12 | 段 (ii) | △ | Go・Vitest・E2E 全数の `EXIT=` と件数はある。「常設の検査」の行は存在しない「§9.1」を指していて、出力が無い（中-4） |
| 13 | §7.1-4 開発者の手動確認 | × | 未実施（高-4） |

## 設計準拠性以外の指摘事項

- **コーディング規約**: `tsc --noEmit`・`pnpm typecheck:e2e`・`pnpm lint`・`check-import-order.sh` を本レビューで回し、いずれも EXIT=0 だった（下記「レビューで回したもの」）。import の順、godoc に当たるコメント、推測値の明記（§2.3）も規約どおり。
- **命名**: セットプレイ側も `comboEditor.stepList.*` の i18n キーを読む。共有の部品なので許容するが、名前空間は将来 `stepList.*` へ寄せる余地がある（低）。
- **React の作法**: `useStepListEditing.ts:35` は描画中に `latestRef.current = steps` を書いている（低-1）。
- **アクセシビリティ**: つまみには `aria-label` があり、読み上げの文（announcements）も i18n を通っている。入れ替えのボタンは `aria-pressed`。見える文字（「入れ替え」）が accessible name「N 番目の技を入れ替え」に含まれており、label-in-name を満たす。
- **セキュリティ**: 該当なし（ブラウザストレージの新しいキーも無い。`check-browser-storage-keys.sh` は報告で EXIT=0）。

## 推奨修正（優先度別）

### 高（M43完了前に修正必須）

- **高-1 入力面が複数あると、入れ替え中の物理入力・キーボード入力が選んだ行へ届かず、別の面の末尾に足される**
  - ファイル: `web/src/features/combo/components/VirtualController/VirtualController.tsx:244-245`（受け手を移すのは VC の枠の `onPointerDownCapture` / `onFocusCapture` だけ）、`web/src/features/combo/hooks/useStepListEditing.ts:84`（`toggleReplace` は受け手に触れない）、`web/src/features/combo/components/RecipeBuilder.tsx:266`（バナーと一覧は VC の枠の外にある）
  - 失敗シナリオ: コンボの登録・編集画面のレシピタブには、`RecipeBuilder` とセットプレイ行（`SetupRegistrationSection` → `SetupInputRow` → `SetupRecipeEditor`）が同時にマウントされる（`ComboEditor.tsx:1187`・`:1201`）。受け手は「最後に触った VC」である（`PhysicalInputProvider.tsx:908`・`:922`）。
    1. 利用者がセットプレイ行の仮想コントローラを 1 回触る（受け手 = セットプレイ）。
    2. コンボの一覧の 2 行目で「入れ替え」を押す（ボタンは VC の枠の外なので受け手は移らない）。
    3. キーボード（または物理コントローラ・コマンド技）で技を入れる。
    4. 技はセットプレイのレシピの末尾に足され、コンボの 2 行目は入れ替え中のまま残る。
  - 判定: チェックリスト §6「差し替え中に、どれかの経路で末尾に足される」に当たる。コードを読んでの判定で、実行しての再現はしていない。E2E は面が 1 つの状態しか通っていない。
  - 修正の方向（例）: 入れ替えを始めるときに、その面の `claim` を呼ぶ。たとえば `RecipeBuilder` / `SetupRecipeEditor` の外枠で `onPointerDownCapture` / `onFocusCapture` を拾うか、VC から `claim` を受け取って `toggleReplace` で呼ぶ。テストは `commandMode.test.tsx` と同じ形で 2 面を描き、片方で入れ替え → キーボード入力 → その面の行が置き換わる、を固定する。

- **高-2 失効した記述：`recipeDisplay.ts` の根拠コメントが「エディタ 2 部品は「編集ボタンについて」を日本語で直書きしている」と書いたまま**
  - ファイル: `web/src/features/combo/recipeDisplay.ts:52-55`
  - 失敗シナリオ: M43-11 で見出しは `t("comboEditor.stepList.modifiersHelpHeading")` になり、直書きではなくなった。このコメントは「2 部品は自前の文字列を `t()` に通さない ⇒ 空ステップの表記も `jaLabel` 固定にする」という判断の根拠として書かれている。後任がこれを読むと、もう成り立たない前提（見出しは直書き）のまま判断を続ける。本サブで同じ部品の中に `t()` を通る文言が増えたので、根拠の書き直し（または事実の更新）が要る。テスト・lint・型検査のどれも検出しない型である。

- **高-3 失効した記述：テストの名前・spec のコメントが旧名「編集ボタン」のまま**
  - ファイル: `web/src/features/combo/components/RecipeBuilder.test.tsx:86`（describe「…追加ボタンの下/最初の編集ボタンの上」。前半は「補足ボタンについて」へ直したのに、後半が旧名）、`web/e2e/m15-02-info-mark.spec.ts:55`（「レシピの「編集ボタンについて」」）
  - 失敗シナリオ: 画面には「編集」ボタンも「編集ボタンについて」の見出しももう無い。後任が spec・テストの名前を頼りに画面の文言を探すと、存在しない語を探すことになる。複製されたときの影響も同じ型である。完了報告 §5.3 の「追随」の表にも載っていない。

- **高-4 開発者の手動確認（指示書 §7.1-4）が未実施**
  - ファイル: `docs/progress/M43-11-completion-report.md:240-251`
  - 失敗シナリオ: チェックリスト §6「開発者の手動確認が無い」は完了承認を妨げる。製造の欠陥ではなく開発者の手番だが、空のまま受理すると、スマホのタッチ（長押しとスクロール）が実機で確かめられないまま出荷される。高-1 を直したら、手動確認に「登録画面でセットプレイ行と並べて入れ替える」も足すとよい。

### 中（M44着手と並行可）

- **中-1 補足のダイアログの題が「ステップ編集: X」・「ステップの修飾情報を編集します」のまま**
  - ファイル: `web/src/features/combo/components/ModifiersEditor.tsx:79`・`:87`
  - 失敗シナリオ: 「補足」を押すと「ステップ編集」と題したダイアログが開く。開発者の要望 (1)（訂正のボタンに見える）と同じ混乱が、ダイアログの側に残る。指示書 §1.2-1「語を揃える」の射程に入るかは開発者に判断を仰ぐ（ユーザー体験に影響する＝ハード列）。CHANGE の原稿で扱うのがよい。

- **中-2 物理（Gamepad）・コマンド技の経路の入れ替えにテストが無い**
  - ファイル: `web/src/features/physical-input/commandMode.test.tsx`（土台がある）、完了報告 §5.2 の末尾
  - 失敗シナリオ: 完了報告は「実機を要する」としているが、それは E2E の話である。`commandMode.test.tsx` は `RecipeBuilder` / `SetupRecipeEditor` を描き、キーボード・`padSample`（Gamepad）・コマンド技の確定を Vitest で模擬している。いまは構造上 `onStepAdd` を通るので正しいが、将来 `usePhysicalRecipeInput` が `onStepAdd` 以外の受け口（例＝確定と同時にステップを足す専用経路）を持てば、それを捕まえる床が無い。チェックリスト §1「入力経路の全数でテストがあるか」も満たしていない。

- **中-3 `prefers-reduced-motion` の扱いを確かめる自動テストも手動確認の項目も無い**
  - ファイル: `web/src/hooks/usePrefersReducedMotion.ts`、`web/src/features/combo/components/StepRow.tsx`（`transition: reducedMotion ? null : …`）、`SortableStepList.tsx`（`dropAnimation`）、完了報告 §7 の表
  - 失敗シナリオ: チェックリスト §0.2 の最重要ゲート (4)。フックが常に false を返すように壊れても（例＝クエリ文字列の誤記）、テストは緑のまま。`matchMedia` をモックした単体テスト 1 本か、手動確認表への 1 行を足す。キーボードでのドラッグ（Space → ↑↓ → Space）も手動確認表に無い。

- **中-4 段 (ii) の「常設の検査」の出力が完了報告に無く、参照先の「§9.1」も存在しない**
  - ファイル: `docs/progress/M43-11-completion-report.md:165`
  - 失敗シナリオ: `rules-work-map.md` §2.2 は、`check-artifact-integrity.sh` を 1 本目に、常設の検査の全数を回すことを求めている。同 §2.4 は「出力が無いものは確かめていないもの」と扱う。報告は「§9.1（完了報告を書いた後に回した）」と書くが、§9 は REVIEW-PLACEHOLDER だけで §9.1 は無い。参考までに、本レビューで `check-artifact-integrity.sh` と `check-md-emphasis.sh`（完了報告）を回し、どちらも EXIT=0 だった。それでも製造の報告としては出力を貼る必要がある。

- **中-5 質問：新しく入った推移依存 `@dnd-kit/utilities` 3.2.2（最終公開 2023-11-06）を 2 年の基準の外に置いてよいか**
  - ファイル: 完了報告 §3 の 5、`docs/process/rules-dependency-policy.md:54`
  - 内容: 方針は「新しく足す依存にだけ当てる」と書いており、直接・推移の区別は書いていない。完了報告は「直接だけに当てる」と読んだ。読み方として妥当だと思うが、方針の書きぶりでは決め切れない。不明：推移依存に当てるかどうかは本レビューでは判断できない。Phase D で progress-log に選定理由を書くとき、この扱いもあわせて書くこと（「2 年の基準を越えた既存の依存」の表へ載せるかの判断を含む）。

### 低（将来対応）

- **低-1 描画中に ref を書いている**: `web/src/features/combo/hooks/useStepListEditing.ts:35`。React 18 の並行描画で、捨てられた描画の `steps` が ref に残りうる。いまは steps の更新に transition を使っていないので実害は無い（推測）。コミット後の `useLayoutEffect` で同期し、`commit` の中で先に書く今の形と併用する手がある。
- **低-2 同じ位置へ落としたドラッグでは入れ替え中が残る**: `web/src/features/combo/components/SortableStepList.tsx:111`。`active.id === over.id` で早期 return するため `move` が呼ばれず、取り消しが走らない。指示書 §4.2 の推し（並べ替えは取り消してから）とわずかに食い違う。実害は小さい。
- **低-3 入れ替え中が複数の面で同時に立ちうる**: コンボとセットプレイ行で別々に「入れ替え」を押すと、バナーが 2 つ出る。高-1 を直すとき、ほかの面の入れ替えを解く（または受け手と一緒に移す）かを決めるとよい。
- **低-4 スマホの幅での行の詰まり**: つまみ・番号・技名・補足の要約・ボタン 5 つが 1 行に並ぶ。`flex-wrap` はボタン群にだけ掛かっている。実機の確認は高-4 の手動確認に含める。コードからは判定できない。
- **低-5 i18n の名前空間**: セットプレイが `comboEditor.stepList.*` を読む。共有の部品の文言として `stepList.*` 等へ寄せる余地がある。
- **低-6 Phase D の積み残し（記録のみ）**: progress-log の索引行・依存の選定理由（`rules-dependency-policy.md:58`）・設計伝達レポート（§1 / §4 のリリースノートの原稿 / §6 の CHANGE の原稿）は、まだどれも無い。完了報告 :284 の明記どおりなので指摘ではない。受理の前に揃っていることを確かめる。

## 良かった点

- **分岐を 1 か所に集めた設計**。「入れ替え中なら置き換える」を各入力経路に撒かず、`useStepListEditing.add` だけに置いた。コンボとセットプレイが同じフック・同じ行の部品を通るので、片方だけ直し忘れる型の事故を構造から消している。
- **候補ループの上書きに気づいて直したこと**。`PhysicalInputProvider` の 1 回の効果で候補が続けて来る形を読み、ref に積む形に改めた。「推測」と明示したうえで、単体テストで固定している（`useStepListEditing.test.ts` の 3 本目）。
- **破壊確認の分析**。隣どうしの移動では向きを逆にしても結果が同じになり、↑↓ のテストでは検出できない、と自分で指摘した。離れた移動のテスト（単体の先頭↔末尾・E2E のドラッグ）が検出していることまで示している。
- **test-id の衝突を避けたこと**。`m30-04` の前方一致の数え方を見て、新しい test-id を `recipe-step-*` へ足さず `step-list-*` に置いた。
- **ドラッグ中の入力の止め方**。`ModalPresenceMarker` を `DragOverlay` の中に置き、キーボードでの並べ替えの ↑↓ が方向入力としてレシピへ入るのを防いだ。既存の「開閉で入れ替わる側へ置く」の規則にも沿っている。
- 失効した語（`help.recipeModifier` の「「編集」ボタン」）を ja / en とも直し、`SetupRecipeEditor` の `as any` を型付きの変換へ置き換えた。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 高-1 はコードを読んでの判定で、実行しての再現はしていない。
- E2E の全数・Go の全数は回していない（完了報告の出力を採った）。

### レビューで回したもの（出力は `/tmp/m43-11-rv-*.txt`）

```text
$ cd web && pnpm exec vitest run src/features/combo/stepListOps.test.ts src/features/combo/hooks/useStepListEditing.test.ts src/features/combo/components/RecipeBuilder.test.tsx src/features/setup/components/SetupRecipeEditor.test.tsx
VITEST EXIT=0
 Test Files  4 passed (4)
      Tests  80 passed (80)
$ cd web && pnpm exec tsc --noEmit -p tsconfig.json   → TSC EXIT=0
$ cd web && pnpm typecheck:e2e                       → E2E-TSC EXIT=0
$ cd web && pnpm lint                                → LINT EXIT=0
$ bash scripts/check-import-order.sh                 → IMPORT EXIT=0
$ bash scripts/check-artifact-integrity.sh           → ART EXIT=0
$ bash scripts/check-md-emphasis.sh docs/progress/M43-11-completion-report.md → MD EXIT=0
```

- `git diff --stat 2306601`: 新規ファイル 8 本（`SortableStepList.tsx` ・`StepReplaceBanner.tsx` ・`useStepListEditing.ts` / `.test.ts` ・`stepListOps.ts` / `.test.ts` ・`usePrefersReducedMotion.ts` ・`m43-11-step-list-replace-and-drag.spec.ts`）と完了報告は、すべて追加だけで deletions 0（`E-225` の観点で問題なし）。
- `git diff --stat 2306601 -- internal/ migrations/ docs/design/ docs/handover/followup-backlog.md` は空。

---

## 取り込み結果（自動トリアージ）

製造が Phase C で書き足した節（`implement_plan_full`）。取り込みのコミットは `d357184`。

| ID | 採否 | 理由 ・何をしたか |
|---|---|---|
| 高-1 | **採用** | `VirtualController` に `replacing` を足し、true になったときにその面を物理入力の受け手にした（`gamepad.claim`）。`RecipeBuilder` ・`SetupRecipeEditor` が `stepList.replacingIndex !== null` を渡す。E2E「入力面が 2 つある画面…」を足した。**修正を外すと同 spec が赤になる**ことを確かめてから戻した（`replacing={false}` で `★セットプレイ行へ足されてはいけない` が失敗） |
| 高-2 | **採用** | `recipeDisplay.ts` の根拠コメントから「編集ボタンについて」を外し、M43-11 で行のボタン ・見出しが `t()` を通るようになったこと（英語の画面での混在）を書き足した |
| 高-3 | **採用** | `RecipeBuilder.test.tsx` の describe 名と `m15-02-info-mark.spec.ts` のコメントを新しい名前へ |
| 高-4 | **開発者の手番として依頼**（不採用ではない） | 手動確認は製造が行えない。完了報告 §7 の表を開発者が埋める。中-3 の 2 項目（キーボードでのドラッグ ・`prefers-reduced-motion`）を表に足した |
| 中-1 | 不採用 | 題「ステップ編集」は `DES-005` §6.7 が定める呼び名（「修飾情報の編集ダイアログ（ステップ編集）」）。変えると設計書と食い違う。揃えるかは設計卓 ・開発者の判断として設計伝達レポート §4 へ |
| 中-2 | **採用** | `commandMode.test.tsx` に 2 本（コマンド技の入力 ・Gamepad で、入れ替え中は選んだ行を置き換える。Gamepad は「入れ替え中でなければ足す」の対照つき） |
| 中-3 | **採用** | `usePrefersReducedMotion.test.ts`（問い合わせの文字列 ・追随 ・matchMedia なし）。手動確認の表に 2 項目 |
| 中-4 | **採用** | 完了報告 §9.1 に常設の検査の出力を置く（完了報告を書き終えた後に回す） |
| 中-5 | 判断を回す | `rules-dependency-policy.md` は「2 年の基準は新しく足す依存にだけ当てる」で、推移依存を名指していない。⇒ 製造は解釈を決めない。設計伝達レポート §4 に質問として書く |
| 低-1 | **採用** | `latestRef.current = steps` を `useLayoutEffect` へ移した（`commit` の中で先に書く形は残した） |
| 低-2 | **採用** | `SortableStepList` に `onDragStart` を足し、掴んだ時点で入れ替え中を取り消す。ドラッグの E2E に確認を足した |
| 低-3 | 不採用 | 面ごとにバナーが出るため、どの面が入れ替え中かは見える。物理入力は高-1 の修正で最後に入れ替えを押した面へ届く。仮想コントローラ ・全技一覧はそれぞれ自分の面へ入る。⇒ 矛盾した結果にはならない |
| 低-4 | 不採用（手動確認へ） | コードからは判定できない。手動確認 §7 の 2 で見る |
| 低-5 | 不採用 | 両エディタが共有する部品の文言であり、既存の `help.recipeModifier` も 2 面で共有している。名前空間の付け替えは本サブの範囲外 |
| 低-6 | 記録のみ | Phase D で実施する |

- **「高」の不採用は 0 件**（高-4 は製造が行えない手動確認であり、開発者へ依頼した）。
- **再レビューの往復**: 0 回（取り込み後の段 (ii) は完了報告 §5）。
