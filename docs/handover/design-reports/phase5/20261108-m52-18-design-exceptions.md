# 設計伝達レポート（例外レポート） — `M52-18`（TS の波 3：`ComboEditor.tsx` を分ける）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-08。`/ipf M52-18` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-18-split-combo-editor.md` v1.0.0 |
| 実装コミット | ブランチ `claude/gracious-curie-usqo0d`（push する）。着手基点 `09731da`。段 0 `2bfccf4` → 段 1 `393acdf` → 取り込み `c3a0701`（報告の文書のコミットを除く） |
| 関連 | 完了報告 `docs/progress/M52-18-completion-report.md` ／ レビュー `docs/progress/m52-18-review.md` |
| レビュー集計 | 高 2 / 中 2 / 低 4 ＝ 全 8 件。採用 6（低-2 は一部採用）/ 不採用 1（低-1。理由は §4-3）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`.github/` ・ロケール ・`web/package.json` ・lockfile ・`followup-backlog.md` の差分 0 |
| Plan の承認（§9.4） | §9.4-1＝「(a) 新しいファイル（推奨）」（開発者の回答。2026-11-08）。計画は ExitPlanMode で承認 |
| 手動確認 | 開発者が 2026-11-08 に実施＝**全項目で問題なし**（保存の行の余白 ・見た目〔ライト ・ダーク ・hover〕・タブの移動とフォーカス ・物理入力 ・ブラウザの戻る。完了報告 §12） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-2（`M52-overview` §6 の常設の golden の行の原稿）と §4-1（§5.2 の型に足すこと）。**

---

## §1 製造が独自に確定した実装仕様

### 1-1 前後の数

| 見るもの | 前 | 後 |
|---|---|---|
| `scc` 3.7.0（Cx / Lines / Code）`ComboEditor.tsx` | 242 / 1,899 / 1,286 | **3 / 199 / 158** |
| 同、分けた 25 ファイルの合計 | 242 / 1,899 / 1,286 | 243 / 2,760 / 2,014（複雑度の +1 は保存後の警告のダイアログが null を返す 1 分岐＝§3-2） |
| TS の「Cx 60 超 または Lines 600 超」の表 | 本ファイルが入っていた | **本ファイルが外れる**（分けた 25 本はどれも当たらない。最大 `comboEditorForm.ts` 39 ／ `comboEditorSaveFlow.ts` 277 行） |
| 関数 ・部品の最大（`fnlines.js`） | 本体 1,423 行 ・自身 63 ・込み 173 | **最長 145 行（入口 `ComboEditor`）・自身の最大 23（`initialBasic`。中身は不変）**。§5.2-8 の目安に当たるもの 0 |
| 行のカバレッジ（既存の 3 本 ＋ golden） | 行 376/377 ・分岐 388/409 ・関数 97/98（段 0 で分岐 365 → 388） | 行 426/427 ・分岐 388/409 ・関数 118/119（未通過の 21 腕 ・1 関数は前と同じもの） |
| 段 0 の golden | 76/76 | **76/76（期待値を再生成していない＝差 0。取り込みの後も）** |
| 識別子の多重集合（`check-code-doc-refs.sh --dump`） | 831 行（段 0 の後） | **差 0**（段 1 の後 ・取り込みの後） |
| className ／ testid ／ ロケールのキーの多重集合 | 21 ／ 7 ／ 54 | 差 0 ／ 差 0 ／ 差 0 |
| Vitest ・E2E | 308 ファイル ・4,500 本（段 0 の後）／ 595 passed | 308 ・4,500 本 ／ 595 passed（✘ 0。取り込みの後にも回した） |

段 0 で固定した怪しい振る舞い＝**なし**（検討した 2 点は完了報告 §8）。

分けた先（推測で名付けた＝§9.2）＝`hooks/useComboEditorPunishContext.ts` ・`useComboEditorFormState.ts` ・`useComboEditorTabs.ts` ・`useComboEditorDirtyGuard.ts` ・`useComboEditorSaveState.ts` ・`useComboEditorStarter.ts` ・`useComboEditorRealtimeDuplicate.ts` ・`useComboEditorCharacterChange.ts` ／ `comboEditorSaveFlow.ts`（`SaveFlowContext` ・`SaveFlow` ・組み立て ・押してから送る ・更新の要求）・`comboEditorSaveCompletion.ts` ・`comboEditorTrashCheck.ts` ・`comboEditorCreateFlow.ts` ・`comboEditorSaveErrors.ts` ／ `comboEditorForm.ts` ・`comboEditorPayload.ts` ・`comboEditorFieldLabel.ts` ・`comboEditorPanelFocus.ts` ・`comboEditorConstants.ts` ／ `components/ComboEditorTabList.tsx` ・`ComboEditorFieldsPanel.tsx` ・`ComboEditorRecipePanel.tsx` ・`ComboEditorSaveRow.tsx` ・`ComboEditorDialogs.tsx` ・`SaveWarningConfirmDialog.tsx`。**入口のパスと `export`（`ComboEditor` ・`SAVE_BLOCKED_EMPTY_RECIPE_KEY` ・`SAVE_BLOCKED_REASON_ID`）は不変**で、既存の 3 本の `vi.mock` も既存のテストも 1 行も直していない。**effect の呼ぶ順は元のまま**（既定キャラの採り直し → タブを戻す → 固定の手の事前入力 → 要求のフック → ヒット種別 → 重複検知）。

### 1-2 `M52-overview` §6 の常設の golden の行の原稿

| テスト | 置いたサブ | 凍結するもの | 赤になるサブ | 更新のコマンド |
|---|---|---|---|---|
| `ComboEditor golden`（`web/src/features/combo/components/ComboEditor.golden.test.tsx`） | `M52-18` | コンボの登録 ・編集の画面全体の、操作の列ごと ・各手番の後の **`document.body` の DOM の木**（タグ ・testid ・`id` ・状態の属性〔`aria-*` ・`data-state` ・`data-seq-*` ・`tabindex` ・`title` ・`placeholder` ほか〕・入力の値 ・disabled ・focus ・自身の文言。**className は持たない**。**CSS の `hidden` で隠した区画は印 `css-hidden` だけ**を持ち中身を書かない。ダイアログ〔Portal〕を含む）と、**外へ出したものの列**（`fetch` のメソッド ・URL ・本文〔キーを並べた形 ・配列の順はそのまま〕・`invalidateQueries` のキー ・トースト ・`history` の push ／ replace ／ go〔離脱ガードの番人か ・渡した state〕・遷移 ・`location.reload` ・`window.scrollTo` ・`console.warn`。呼ぶ順のまま）。**差し替えるのは `fetch` と記録の口（`sonner` の toast ・`window.scrollTo` ・`window.location` の reload）だけ**で、子の部品 ・i18n ・`NavigationGuardProvider` ・`PhysicalInputProvider` ・`BrowserRouter` は本物。75 シナリオ（ja 69 ・en 6 ・キーボードの割当からの通し 2 ・ネイティブ操作 1）。期待値＝`web/src/features/combo/components/testdata/combo-editor.golden.json` | コンボの登録 ・編集の表示 ・文言（**ja ・en の `comboEditor.*` ・`common.*` ・`trash.*` ・`conflict.*` ・`navigationGuard.*` と、子の部品が引くキー**）・testid ・属性 ・区画の並び ・保存の本文（POST ・PUT ・PATCH ・重複検知 ・確定反撃の採用 ・セットプレイの紐付け ・復元）・保存の判定の順 ・遷移先 ・トースト ・離脱ガードの履歴の扱い ・競合 ／ 保存前の重複のダイアログの道 ・タブの移動とフォーカスを変える ／ **`CreateComboRequest` ・`UpdateMetadataRequest` ・`CheckDuplicateInput` のフィールドを足す ・名前を変える**（本文を丸ごと比べる）／ **`ComboEditorBasicFields` ・`RecipeBuilder`（仮想コントローラ）・`SetupRegistrationSection` ・`SetupSelectorModal` ・`ConflictDialog` ・`PreSaveDuplicateDialog` ・`DuplicateRealtimeWarning` ・`EditorTabNav` ・`ValidationDisplay` ・`PromoteToFinalButton` ・`NavigationGuardProvider` ・物理入力（キーボード）の描画 ・振る舞いを変える**（子として本物を描く）／ API の層（`fetchJSON` ・`ApiError`）の要求の形を変える。**色（className）の変更では赤にならない** | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/combo/components/ComboEditor.golden.test.tsx` |

表の後の注記の原稿＝**★`ComboEditor golden` で観測できない入れ替え（6 本）**＝副作用の無い式どうし（保存の成功の後の確定反撃の無効化 ↔ 遷移先の計算）／ 排他の分岐（保存の失敗の競合 ↔ 検証の振り分け）／ 同じハンドラ ・同じ effect の中の state の更新（キャラ変更の setter の並び ・固定の手の事前入力の setter の並び。React 18 の自動のまとめ）／ 同時に開かないダイアログの JSX の並び（Portal は開いた時点で body の末尾へ出る）／ 互いの結果を読まない effect の並び（タブを戻す effect ↔ ヒット種別の effect）。**★`punish-not-pc-hit-type-and-invalid`（保存前の 2 つの門の順）と `punish-adopt-with-linked-setup-and-warnings`（作成の後の 3 段＝保存後の警告 ・紐付け ・採用の順）は、ケースを減らすときも残す**（その順を赤にするのは事実上この 2 本だけ）。**★落ち着かせ方は 5 回 ＋ 1 フレーム ＋ 5 回、リアルタイムの重複検知の手番だけ 350 ms 待つ**（デバウンス 300 ms）。**★物理入力の 2 本は本物の時計で同時押しの窓（90 ms）を待つ**（1 本あたり約 1 秒）。

### 1-3 設計書の `<pkg>/<file>` の行

**なし。** `grep -rn "ComboEditor" docs/design` は部品名だけ（`05-screen-design.md` 1003 行。部品は残っている）。`testid-convention.md` に `ComboEditor.tsx` を置き場とする行は無い。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 開発者の回答 |
|---|---|
| §9.4-1 切り出した先の置き場 | (a) 同じ feature の新しいファイル（推奨）。材料＝変更の履歴が保存（`M22` ・`M24`）・保存前の重複（`M23-09`）・競合（`M22-04`）・確定反撃（`M43-10`〜`M43-15`）・タブ（`M24-12` ・`M44-03` ・`M48-02`）・キャラの切替（`CHANGE-036` ・`M24-01`）で分かれる。その境目で切った |

### 3-2 推測で進めた点

- 部品 ・フック ・ファイルの名前と境目。**保存の流れはフックではなく、毎回の描画で組む関数（`create…`）にした**（中でフックを呼ばず、段の間に循環の参照がある＝作成 ↔ 保存前の重複 ↔ 競合の「新しく登録」）。段の間の呼び出しは `flow.` 経由（呼ぶのはイベントの時点なので組む順に依らない）。組み立ては `satisfies SaveFlow` で型検査にかける（レビュー 中-2）。
- **Plan に無かった 1 点**＝`comboEditorTrashCheck.ts`。作成の流れの初版が 170 行で目安を超えたため、保存前の重複の 4 つの手続きを分けた（§5.2-10）。
- `SaveWarningConfirmDialog` は遷移先が null でも描かれ、自分で null を返す（呼び名の計算を元と同じく毎回の描画で走らせ、`!pendingNavigateTo` の腕を死なせないため）。
- `useState` ・`useMutation` の宣言の位置は使う段のフックへ集めた（同じ部品のフックの列の中の位置で、外からは観測できない）。effect の順は保った。
- golden の DOM で CSS の `hidden` の区画の中身を書かない（§4-1 の 1）。

## §4 設計担当が未把握の残課題・申し送り

### 4-1 `M52-overview` §5.2（TS の波の型）に足すこと

1. **（§5.2-1 に足す）タブのように CSS で隠すだけの区画を多く持つ画面は、隠れた区画の中身を書かない**（印 `css-hidden` だけを持つ。中にフォーカスがあれば中身も書く）。全部を書くと 1 手番が約 600 行になり、本サブでは期待値が 15 MB を超える見込みだった（刈り込んだ後 6.6 MB）。**見えるか否かは振る舞いなので印は残す**。中身は、そのパネルを開いた手番と、保存の本文（`fetch` の body）で見る。
2. **（§5.2-1 の文言）「差し替えるのは fetch だけ」は、記録の口（トースト ・`scrollTo` ・`reload`）も差し替えることを明記して写す**（レビュー 中-1。`M52-20` の文言を写すと実装と食い違う）。
3. **（§5.2-4 に足す）物理入力の通し**＝キーボードの割当を `localStorage`（`KEYBOARD_BINDINGS_STORAGE_KEY`）へ置き、`PhysicalInputProvider` で包み、`fireEvent.keyDown` ／ `keyUp` を**本物の時計で同時押しの窓の後まで待って**流す（偽の時計にすると React Query ・デバウンス ・フレームの落ち着かせ方と衝突する）。`useGamepadPolling` は差し替え不要（jsdom に `getGamepads` が無く、空を返す）。
4. **（§5.2-5 に足す）デバウンスを持つ部品は、その手番だけ実時間でデバウンスより長く待つ**（本サブ＝300 ms に対して 350 ms）。
5. **（§4-11 の補い）呼ぶ順の入れ替えの素通り 2 本は、「両方の門に当たる入力」「後段が全部走る入力」が無いだけだった**（足して赤）。画面の部品では、保存の前の判定 ・保存の後の段が重なる入力を最初からシナリオに 1 本ずつ置くとよい。
6. **（§5.2-10 の補い）閉包を持つ大きな手続き群は、`create…(ctx, flow)` の形で毎回の描画で組むと、逐語で移せて循環の参照も解ける。** ただし `{} as T` ＋ `Object.assign` だけだとメンバーの返し忘れを型検査が拾わない ⇒ `satisfies T` を通す（レビュー 中-2）。

### 4-2 期待値の大きさ

`combo-editor.golden.json` は 88,811 行 ・6.6 MB（`M52-17` の 2.7 MB の約 2.4 倍）。リポジトリの大きさに効くなら、シナリオを減らすか、`dom` を前の手番との差分で持つ形を設計卓で検討してほしい（本サブでは §5.2-1 の「各手番の後の木」を守った）。新規の followup は不要と考えるが、登録するなら候補スラッグ `golden-json-size-combo-editor`。

### 4-3 レビュー指摘の繰越（不採用 1 件 ・一部採用 1 件の理由）

- 低-1（展開による受け渡しのキーの衝突）＝今の受け渡しに衝突は無い。明示の列挙にすると入口が 150 行を超える。次に入口を触るサブで、衝突を拾う型（`Pick` の和）へ寄せるかの候補。
- 低-2 のうち `ComboEditorTabList` のフラグメント＝DOM に出ず振る舞いに影響しないため残した。

### 4-4 コミットの本文の誤り

段 1 のコミット `393acdf` の本文は「移した関数を指す注記 4 か所を直した」と書いたが、正しくは移したコメントの中 6 か所 ＋ 範囲の外のコメント 2 か所 ＋ `theme-color-map.ts` の `where` 1 か所（完了報告 §5.4 が正）。履歴は書き換えていない。

### 4-5 progress-log のマージ

`docs/progress/progress-log.md` の末尾へ本サブの索引行を足した。並列のサブも末尾へ足すため、マージで同じ位置の追記どうしが重なる見込み（解消は両方を残すだけ）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 09731da -- internal/ cmd/ migrations/ docs/design/ .github/ web/src/locales/ web/package.json web/pnpm-lock.yaml` は空。
- `ComboEditor.test.tsx` ・`.conflict.test.tsx` ・`.preSaveDuplicate.test.tsx` の差分 0。
- 範囲の外で直したのはコメントだけ（`schema.ts` 17 ・`editorTabs.ts` 68）と `theme-color-map.ts` の `where`（指示書 §2.3）。

## §6 CHANGE 起票のたたき台

なし（振る舞いを変えない。マイグレ 0）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映＝設計担当）。

1. **移したコメントが「ルート」「本ファイル」「本コンポーネント」を指すとき、部品を分けると主語が黙って入れ替わる。** 「上の ・下の ・ここ」の走査では「ルートが space-y-4」を拾えなかった（レビュー 高-1）。⇒ 走査の語に「ルート ・本部品 ・本コンポーネント ・親」を足す。
2. **golden の注記は後続が写す。** 「差し替えは fetch だけ」を先例から写し、実装は記録の口も差し替えていた（レビュー 中-1）。⇒ 注記を書いたら `vi.mock` ・`spyOn` ・`defineProperty` を `grep` して突き合わせる。
3. **逐語の切り出しは行番号のスクリプトで行うと、コメントの取りこぼしが起きない。** ただし切り出す範囲の端で 1 行（`lockedReason={`）を落とした。⇒ 切り出した直後に型検査より先に「元の範囲の行数 ＝ 書き出した行数」を見る。
