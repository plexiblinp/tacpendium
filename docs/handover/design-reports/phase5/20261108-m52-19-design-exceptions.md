# 設計伝達レポート（例外レポート） — `M52-19`（TS の波 4：`PhysicalInputProvider.tsx` を分ける）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-08。`/ipf M52-19` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-19-split-physical-input-provider.md` v1.0.0 |
| 実装コミット | ブランチ `claude/blissful-brown-8ril2d`（push 済み）。着手基点 `80477fb0`。段 0 `97e0b1c` ・`6b7be4c` ・`7c6625e`（後の 2 本は golden のテストの import 順だけ）→ 段 1 `0471c5f` → 取り込み `5bf638d`（報告の文書のコミットを除く） |
| 関連 | 完了報告 `docs/progress/M52-19-completion-report.md` ／ レビュー `docs/progress/m52-19-review.md` |
| レビュー集計 | 高 2 / 中 1 / 低 4 ＝ 全 7 件。採用 7 / 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`followup-backlog.md` ・CI ・ロケールの差分 0 |
| 開発者の手動確認 | **受領（2026-11-08・すべて問題なし）**。開発ビルド（StrictMode）・本物のゲームパッドとキーボードで、単発 ・同時押し 3 組 ・ショートカット前置き ・コマンドモード ・モーダル中の抑止 ・抜き差し（完了報告 §11） |
| Plan の承認（§9.4） | §9.4-1＝「新しいファイルへ (推奨)」（開発者の回答。2026-11-08）。計画は ExitPlanMode で承認 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-2（`M52-overview` §6 の常設の golden の行の原稿）と §4-1（§5.2 の型に足すこと）。**

---

## §1 製造が独自に確定した実装仕様

### 1-1 前後の数

| 見るもの | 前 | 後 |
|---|---|---|
| `scc` 3.7.0（Cx / Lines / Code）`PhysicalInputProvider.tsx` | 126 / 1,028 / 594 | **3 / 213 / 111** |
| 同、分けた 14 ファイルの合計 | 126 / 1,028 / 594 | 126 / 1,616 / 1,040 |
| TS の「Cx 60 超 または Lines 600 超」の表 | 12 本 | **11 本**（本ファイルが外れた） |
| 関数 ・部品の最大（`fnlines.js`） | 本体 688 行 ・自身 4（内側込み 80）／ `handleSources` 173 ・35 | **最長 146 行（`useMergedInput`）・自身の最大 11（`setCommandModeActive`）**。目安に当たるもの 0 |
| 行のカバレッジ（`physical-input` ・`gamepad` ・`keyboard` の全テスト） | 本ファイル 行 252/252 ・分岐 144/148 | 分けた 14 ファイルとも行 100%。分岐 144/148（未通過の 4 腕は前と同じ「到達できない」4 つが移った先） |
| 段 0 の golden | 32/32 | **32/32（期待値を再生成していない＝差 0）** |
| 識別子の多重集合（`check-code-doc-refs.sh --dump`） | 830 行 | **差 0**（取り込みの後も） |
| export の名前と型（入口のファイル） | 14 個 | 同じ（コンパイラ API で型の文字列を出して `diff`＝差 0） |
| className ／ testid ／ `t("…")` の多重集合（`features/physical-input/` の prod） | 0 ／ 0 ／ 0 | 0 ／ 0 ／ 0 |
| Vitest ・E2E ・Go（debug） | 302 ファイル ・4,235 本 ／ 基準を採っていない ／ `ok` 73 | 303 ・4,267 本 ／ 595 passed（✘ 0）／ `ok` 73 ・FAIL 0 |

分けた先（推測で名付けた＝§9.2。すべて `web/src/features/physical-input/`）＝`physicalInputTypes.ts`（型 ・定数）・`physicalInputContext.ts`（context ・既定値 ・読み口）・`heldInput.ts`（点灯の純粋な関数）・`useSurfaceRouting.ts`（受け手の調停）・`useKeyboardCapturing.ts`（登録中の申告）・`useMergedInput.ts`（合流層＝`handleSources` ・`dispatchAction`）・`useShortcutPrefix.ts`（前置き）・`useCommandMode.ts` ・`useCommandModeSample.ts`（コマンドモードの状態 ／ モード中のサンプル）・`useInputSources.ts`（供給元 2 つの配線）・`useInputLifecycle.ts`（同期と破棄の 4 つの効果）・`useStepDelivery.ts`（受け手の id の同期とステップの配送）・`usePhysicalInputValue.ts`（context の値）。**入口に残したもの**＝冒頭の注記 ・export のし直し ・フックの組み立て ・モーダルが開いた瞬間の効果 ・Provider の描画。**効果の順は元と同じ**（効果を持つフックを元の順で呼ぶ）。

**段 0 で固定した怪しい振る舞い**（直していない＝指示書 §1.3）:

1. 本物の `useGamepadPolling` で、**まだ居る機体の `gamepaddisconnected` を受けた後**、次のフレームで `status` は `connected` に戻るが、`snapshot` ・`padId` は `null` のまま残る（golden `real-polling-frames-and-disconnect-event` の「次のフレーム」）⇒ §4-3。
2. 面が 0 になると、溜めていたコマンドモードの列（残り）は配送されずに消える（`cmd-mode-surfaces-removed`。消える面へ渡すものであり、実害は無いと読んだ）。
3. 受け取り口を置かない面が最初に登録されると、受け取り口のある面が後から来ても受け手は移らない（`owner-without-handlers`。「最後に触った面」の規則どおり。本物の入力面は必ず両方の受け取り口を置く）。

### 1-2 `M52-overview` §6 の常設の golden の行の原稿

| テスト | 置いたサブ | 凍結するもの | 赤になるサブ | 更新のコマンド |
|---|---|---|---|---|
| `PhysicalInputProvider golden`（`web/src/features/physical-input/PhysicalInputProvider.golden.test.tsx`） | `M52-19` | 物理入力の provider の、操作の列ごと ・各手番の後の **context が配る値の変化**（描画ごとに、前から変わったものだけ。`status` ・`snapshot`〔id ・index ・押下の index〕・`axesBaseline` ・`padId` ・`browserKey` ・`profile`〔前置きの有無〕・`source` ・`held` ・`ownerId` ・`shortcut` ・`commandMode` ・キーボードの `registered` ・`capturing` ・割当のキー ・`available`）と、**受け手の面へ渡したもの**（`StepCandidate` ／ `MotionCandidate` の全フィールド ・操作 ・どの面へ）を 1 本の列に呼ぶ順で。**DOM は持たない**（描画しない部品）。31 シナリオ（キーボード 8 ・ゲームパッドの差し替え 6 ・前置き 4 ・コマンドモード 4 ・モーダル 5 ・受け手の端 1 ・provider の外 1 ・**本物の `useGamepadPolling` 2**〔`navigator.getGamepads` と `requestAnimationFrame` を差し替え、`gamepaddisconnected` も送る〕）。期待値＝`web/src/features/physical-input/testdata/physical-input-provider.golden.json` | 物理入力の判定 ・同時押しの窓（`SIMULTANEOUS_PRESS_WINDOW_MS`）・前置きの時間切れ（`SHORTCUT_PREFIX_TIMEOUT_MS`）・後続の割当（`SHORTCUT_ASSIGNMENTS`）・コマンドモードの溜め方と確定 ・モーダル中の抑止 ・受け手の決め方 ・切断 ／ 面の消滅の後始末を変える ／ **`PhysicalInputContextValue` ・`HeldInput` ・`ShortcutState` ・`CommandModeState` ・`StepCandidate` ・`MotionCandidate` のフィールドを足す ・名前を変える** ／ `useKeyboardInput` ・`useGamepadPolling` ・`normalize` ・`mergeNormalized` ・`useStepDetection` の振る舞いを変える。**文言 ・色では赤にならない**（文言も DOM も持たない） | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/physical-input/PhysicalInputProvider.golden.test.tsx` |

表の後の注記の原稿＝**★`PhysicalInputProvider golden` で観測できない入れ替え**＝同じ呼び出しの中の state の更新と ref の書き込みの順（`leaveShortcut` の `seedNow` ↔ `setShortcutActive`）・互いに読み書きの重ならない処理の順（前置きの成立の `dispatchAction` ↔ `leaveShortcut`、モードを抜けるときの残りの配送 ↔ `seedNow`）・同じ描画のモーダルの効果 ↔ 切断の効果（切断の効果の `reset()` が先の処置を上書きする）。**★観測しないもの**＝StrictMode の下での二重の効果（アプリは StrictMode を張る。golden は張らずに描く）。**★効果の順の入れ替え**（受け手の id の同期 ↔ ステップの配送）**と、分けた後の振り分けの順**（前置き ↔ モード）**は赤になる。**

### 1-3 設計書の `<pkg>/<file>` の行

`docs/design/` に `PhysicalInputProvider` ・`physical-input/` を指す行は 0（`grep` で確かめた）。直すものは無い。

### 1-4 指示書 §3.1 の節の読み替え

`docs/design/05-screen-design.md` **§5.7 は「コンボ登録 ・編集」**の節である（見出しを `grep` で確かめた＝`E-911`）。物理入力の仕様は **§6.4.2**（同時押しの判定）・**§6.4.3**（受け手 1 面 ・読取表示 ・点灯）・**§6.4.4**（コマンド技入力モード）・**§6.5 ／ §6.5.1**（前置き ・キーボードの守り）に在る。⇒ 後の指示書で同じ書き方を写さないよう、`M52-overview` §5.2-11（画面の節）に 1 行足してほしい。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 開発者の回答 |
|---|---|
| §9.4-1 切り出した先の置き場 | 新しいファイルへ (推奨)（同じ `features/physical-input/`。入口のパスと export は変えない） |

### 3-2 推測で進めた点

- 切れ目とファイル ・フックの名前（変更の由来＝`M21-03` 受け手 ／ `M21-04` 前置き ／ `M21-05` 合流 ・登録中 ／ `M21-06` モード ／ `M21-07` 抑止 の境目。履歴は本クローンで見えないため、冒頭の注記と本文の由来から読んだ）。
- 最初の切り方で 3 つ（入口 168 行 ・`useCommandMode` 183 行 ・`useMergedInput` 154 行）が目安から外れた。モード中のサンプルを `useCommandModeSample` へ移し、入口と合流層は受け取りを分割代入からオブジェクトのまま使う形にした。
- golden の形：DOM の代わりに「配る値の差分を描画ごとに積む」。プローブの面の id を固定にした（`useId` はプロセス全体の計数でテストの順に依る）。**§5.2-5 の非同期の落ち着かせ方を採らず、偽のタイマーの下の同期の `act` だけにした**（本部品は非同期の取得を持たない。偽のタイマーでは `setTimeout 0` が進まない）。
- 指示書 §2.3 の「export（13 個）」は、`PhysicalInputProvider` を除いた数と読んだ（実際の export は 14 個）。
- `dispatchAction`（モーダルの軸を読む 2 つ目の入口）は、受け手の調停のフックではなく合流層（`handleSources` と同じファイル）に置いた。入口の冒頭の注記が「合流層の 2 つの入口が同じ軸を読む」と書いているため。

## §4 設計担当が未把握の残課題・申し送り

### 4-1 `M52-overview` §5.2 の型に足すこと（★残りの TS のサブ＝`M52-17` ・`18` ・`20` ・`21` 向け）

1. **DOM を描かない部品の golden**＝`dom` の代わりに、context が配る値を「前の描画から変わったキーだけ」描画ごとに `effects` へ積む。受け手のコールバックも同じ列へ。キーを並べた形で比べる。
2. **`useId` の値を golden に入れない**（React の計数はプロセス全体で、テストの順で変わる）。登録の id はテストの側で固定の文字列を渡す。
3. **偽のタイマーを使う部品では §5.2-5 を読み替える**＝`act(async () => setTimeout 0)` は進まない。非同期の取得を持たない部品なら、同期の `act` で手番ごとに落ち着く。3 回連続で緑 ・警告 0 は同じに確かめる。
4. **`check-import-order.sh` はコミット済みのファイルだけを見る。** 段 0 のテストを新しく作ったら、コミットの後に回し直す（本サブは段 0 のコミットの後に import 順を 2 回直した。`node:` もサードパーティとして数えられ、`react` より前に置くと赤になる）。
5. **効果を持つフックへ分けるときは、効果の宣言順を保つ**（効果を持たないフックは先頭へ寄せてよい）。golden に「効果の順の入れ替え」の候補を 1 つ以上入れ、素通りしたら同じ描画にまとまる入力（同じ `act` の中で 2 つの state を変える等）を足す。
6. **分けたフックの引数に ref を渡すときは、「同じ物を渡し続ける」と型の注記に書く**（`exhaustive-deps` は動いていないため、依存配列に入れない ref の契約は文字でしか残らない＝レビュー 中-1）。

### 4-2 指示書の数え方の食い違い（軽微）

指示書 §1.1 ・§2.3 の「export＝13 個」と、実際の export 14 個（`PhysicalInputProvider` を含む）。RESEARCH-02 §4.2 の表記に由来する見込み。後の指示書では「入口のファイルの export 全部」と書くのが安全（割付の候補＝設計卓。followup は要らない見込み）。

### 4-3 followup の候補（新規登録）

| スラッグ | 何が起きるか | 根拠 | 割付の候補 |
|---|---|---|---|
| `gamepad-disconnect-event-keeps-stale-snapshot-ref` | まだ `getGamepads` に居る機体の `gamepaddisconnected` を受けると、`activeIndexRef` だけが捨てられ `snapshotRef` は残る。次のフレームで同じ機体が選び直されても、押下が変わっていなければ `setSnapshot` が呼ばれず、`status` が `connected` なのに `snapshot` ・`padId` は `null` のままになる（プロファイルの解決も `null` の機体で走る）。実機では切断した機体は `getGamepads` から消えるため起きにくい | `web/src/features/gamepad/useGamepadPolling.ts` の `handleDisconnected`（`activeIndexRef.current = null` ・`setSnapshot(null)` ・`setStatus("disconnected")` だけで `snapshotRef` を捨てない）／ golden `real-polling-frames-and-disconnect-event` の「切断の通知」→「次のフレーム」（`status` だけが `connected` へ戻る） | 物理入力を次に触るサブ（振る舞いを変えるため、波の外。直すと本 golden が赤になるのが正しい） |

### 4-4 レビュー指摘の繰越

なし（7 件すべて採用。うち 低-2＝E2E の基準値を着手前に採っていなかった点は、回し直さず完了報告に事実を書いた）。

### 4-5 progress-log のマージ

`docs/progress/progress-log.md` の末尾へ本サブの索引行を足した。`M52-17` ・`20` ・`21` が並列で同じ末尾へ追記すると、マージで追記どうしが重なる見込み（解消は両方を残すだけ）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 80477fb -- internal/ cmd/ migrations/ docs/design/ .github/ web/src/locales/ web/package.json web/pnpm-lock.yaml` は空。
- 外のファイルの import ・`vi.mock` のパス（`App.tsx` ・`GamepadStatusControl` ・`KeyboardStatusControl` ・`GamepadRecipeReadout` ・`usePhysicalRecipeInput` ・`KeyboardBindingDialog.i18n.test.tsx` ほか）は 1 行も変えていない。
- 範囲の外の prod の変更は `web/src/features/gamepad/stepDetection.ts` の注記 2 行だけ（`MotionCandidate` の置き場の追随）。
- 既存の `commandMode.test.tsx` ・`modalSuppression.test.tsx` ・`gamepadRecipeInput.test.tsx` ・`gamepadShortcut.test.tsx` ・`keyboardRecipeInput.test.tsx` は無変更で緑。

## §6 CHANGE 起票のたたき台

なし（振る舞いを変えない。マイグレ 0）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映＝設計担当）。

1. **呼ぶ順の入れ替えが素通りしたら、まず「同じ描画にまとまる入力」を探す。** 効果の順 ・分岐の順は、2 つの変化が別々の `act` に分かれた入力では観測できない。同じ `act` の中で受け手を移しつつ窓を閉じる、のように 1 回の描画へまとめると赤になった（本サブで 2 件）。
2. **ベースライン型の検査がコミット済みのファイルだけを見るとき、新規ファイルは「コミットするまで検査されていない」。** 段 0 のように「コミットを分ける」規律がある工程では、コミットの直後に検査を回し直す手順を置く。
3. **分けた後の数は、分けた直後に数える。** 最初の切り方で 3 つが目安を超えていた。名前のある塊を移すだけでも、受け渡しの行（分割代入 ・引数の型）で行数が増える。
