# M52-19 完了報告——TS の波 4：`PhysicalInputProvider.tsx` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-19-split-physical-input-provider.md` v1.0.0 |
| ブランチ | `claude/blissful-brown-8ril2d`（main ・detached ではないため `git switch -c` は打っていない） |
| 着手基点 | `80477fb0e18e787d6168b1e53d986fa2c3f52d1e`（依存の `M52-16` は PR #443 でマージ済み） |
| コミット | 段 0 `97e0b1c` ・`6b7be4c` ・`7c6625e`（後の 2 本は golden のテストの import 順だけ）／ 段 1 `0471c5f` ／ 取り込み `5bf638d` ／ 報告 `6d7232f` ・`b9dc463` ほか |
| 作成 | 製造担当（Claude Code）/ 2026-11-08 |

---

## 1. 要約

- **段 0**＝context が配る値と受け手へ渡したものの全体を凍結する golden（`PhysicalInputProvider.golden.test.tsx`・**32 本＝シナリオ 31 ＋ 集合の一致 1**。期待値 `testdata/physical-input-provider.golden.json`）。キーボードの打鍵の列 ・ゲームパッドのフレームの列（差し替え ＋ **本物の `useGamepadPolling` 2 シナリオ**）・前置きのタイマー ・コマンドモード ・モーダル中の抑止 ・受け手の調停 ・provider の外の既定値。**期待値は分ける前の実装で作り、prod を触る前にコミットした。**
- **段 1**＝本体 688 行（自身 4 ・内側込み 80）と `handleSources` 173 行（自身 35）を、**同じ `features/physical-input/` の新しいファイル 13 本**へ分けた（§9.4-1 の回答＝新しいファイルへ）。**分けた後の最大は 146 行（`useMergedInput`）・自身の複雑度の最大 11**（目安＝150 行 ・30 の内）。
- **段 0 の golden は段 1 の後も差 0**（期待値を再生成していない）。識別子の多重集合（`check-code-doc-refs.sh --dump`）・export の名前と型（14 個）・className ・testid ・`t("…")` の多重集合（前後とも 0）も前後で同じ。
- `scc`＝`PhysicalInputProvider.tsx` 126 / 1,028 / 594 → **3 / 213 / 111**。TS の「Complexity 60 超 または Lines 600 超」の表から外れた（12 本 → 11 本）。

## 1.1 Plan の承認（§9.4 の 1 点・開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-08）:

- §9.4-1 置き場＝「**新しいファイルへ (推奨)**」（選択肢の説明＝「(a) 同じ features/physical-input/ に、型・context・前置きのフック・コマンドモードのフック・受け手の調停のフック・純粋な関数を別ファイルで置く。入口のファイルは組み立てと handleSources の振り分けだけになり、800 行を下回る。将来の変更が機能ごとのファイルに集まる。」）

その後、計画（ExitPlanMode）が承認された。

**置き場の判断の材料**（`M-278`）＝RESEARCH-02 §2.3 では本ファイルの履歴が見えない（本クローンの範囲でコミット 0）。そのため、ファイルの冒頭の注記と本文に残る由来から、変更の集まり方を読んだ。`M21-03`（受け手 1 面への配送）／ `M21-04`（前置き）／ `M21-05`（キーボードの合流 ・登録中）／ `M21-06`（コマンドモード）／ `M21-07`（モーダル中の抑止）は、それぞれ別の塊を足している。切れ目はその境目に置いた（§4.1）。

## 2. §3.3 着手前の確認の結果

| # | 確認 | 結果 |
|---|---|---|
| 1 | 作業ブランチ ・依存 ・`check-code-doc-refs.sh` | `claude/blissful-brown-8ril2d` ／ `M52-16` マージ済み ／ EXIT=0「どの種類もベースラインから増えていない」 |
| 2 | `scc`（3.7.0。`GOBIN=<scratchpad>/bin go install github.com/boyter/scc/v3@v3.7.0`） | 126 / 1,028 / 594（RESEARCH-02 §2.1 と一致。基準 `611c253` の後に `features/physical-input|gamepad|keyboard` へ入ったコミットは 0） |
| 2 | 関数 ・部品（`fnlines.js`。RESEARCH-02 §1.4 を逐語で scratchpad へ写した） | 本体 688 行 ・自身 4 ・内側込み 80 ／ `handleSources` 173 ・35 ・37 ／ `setCommandModeActive` 45 ・11 ／ `value` 33 ・2 ／ 切断の効果 26 ・4（同 §2.2 と一致） |
| 3 | golden のシナリオの案 | 計画のとおり（§3.1） |
| 4 | 切れ目の案 | 計画のとおり。途中で目安から外れた 3 つを追加で分けた（§4.1） |
| 5 | `--dump` ・多重集合の前 | `--dump` 830 行 ／ `features/physical-input/` の prod のファイル群で className 0 ・testid 0 ・`t("…")` 0 |
| 6 | 段 (ii) の基準値 | Vitest 302 ファイル ・4,235 本 EXIT=0 ／ `make test-go-debug` EXIT=0（`ok` 73 行 ・FAIL 0）／ **E2E の基準値は着手前に採っていない**（★レビュー 低-2。後の値＝段 (ii) の全数 595 本 ・✘ 0 だけを持つ。前後の本数の差は示せない） |

**気づいた点**＝指示書 §3.1 の「`docs/design/05-screen-design.md` §5.7（レシピの入力 ・物理入力）」は、実際には「コンボ登録 ・編集」の節である（見出しを `grep` で確かめた＝`E-911`）。物理入力の仕様は **§6.4.3**（受け手 1 面 ・読取表示 ・点灯）・**§6.4.2**（同時押しの判定）・**§6.4.4**（コマンド技入力モード）・**§6.5 ／ §6.5.1**（前置き ・キーボードの守り）にある。この 4 節の見出しを読んだ（設計伝達レポート §1 に書く）。

## 3. 段 0——安全網（prod を触る前にコミット `97e0b1c`）

### 3.1 golden の形（`M52-overview` §5.2-1 の読み替え・指示書 §2.3）

- **1 シナリオ＝操作の列。各手番の後に `{ step, effects }` を 1 つ積む。** 本部品は DOM を描かない（children をそのまま返す）ため、**`dom` は持たない**。
  - `effects`＝**1 本の列に呼ぶ順で**：(a) context が配る値のうち、前の描画から変わったもの（描画ごと。`status` ・`snapshot`〔id ・index ・押下の index〕・`axesBaseline` ・`padId` ・`browserKey` ・`profile`〔前置きの有無〕・`source` ・`held` ・`ownerId` ・`shortcut` ・`commandMode` ・キーボードの `registered` ・`capturing` ・割当のキー ・`available`）／ (b) 受け手の面へ渡した候補（`StepCandidate` ／ `MotionCandidate` の全フィールド）と操作（`action`）。どの面へ渡したかも持つ。引数はキーを並べた形で比べる。
  - プローブの面は、固定の id（`A` ・`B`）で登録する。`useId` は React のプロセス全体の計数で決まり、テストの順で変わるため使わない。名前が `N` で始まる面は受け取り口を置かない。`M` で始まる面は、本物の入力面と同じく、操作 `command_mode` を受けたらその場でモードを入切する。
- 比較は `toEqual` で丸ごと。期待値の更新＝`cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/physical-input/PhysicalInputProvider.golden.test.tsx`。置き場＝`web/src/features/physical-input/testdata/`（6,973 行 ・約 89 KB）。
- **供給元**＝キーボードは本物の `useKeyboardInput` へ `window` の keydown ／ keyup ／ blur と `document` の visibilitychange を送る（割当は `KEYBOARD_BINDINGS_STORAGE_KEY` へ入れる）。ゲームパッドは `vi.mock` の切り替え式。既定は差し替えで、フレームを直接押し込む。**名前が `real-` で始まる 2 シナリオだけ `importOriginal` の本物の `useGamepadPolling` を通し**、`navigator.getGamepads` と `requestAnimationFrame` を差し替える（`gamepaddisconnected` も送る）。`useGamepadProfiles` は差し替える。
- **時計**＝偽のタイマー ＋ `performance.now` を手で握る（既存の `commandMode` ・`modalSuppression` のハーネスと同じ）。**★§5.2-5 の「`act(async () => setTimeout 0)` を 5 回」は採らなかった**（推測で決めた）。偽のタイマーの下では `setTimeout 0` が進まず、本部品の処理はすべて同期の `act` の内側で終わる（非同期の取得を持たない）。
- **言語**＝本部品は文言を持たない（`t(` の呼び出し 0）。⇒ 言語の切り替えのシナリオは置いていない。
- **キーボード**＝本部品は独自のキー処理を持つ（`useKeyboardInput` 経由）。打鍵の列のシナリオは 8 本（★初版は「9 本」と誤って書いた＝レビュー 低-1 で是正）。編集できる要素への focus ・自動反復 ・割り当てていないキー ・window の blur ・画面が隠れる、を含む。
- **シナリオ（31）**＝キーボード 8（未登録 ・単発 ・同時押しと方向 ・自動反復 ・操作キー 4 種 ・登録中の id 2 つ ・割当の全消去と保存 ・focus と全解放）／ ゲームパッドの差し替え 6（★初版は「5」＝レビュー 低-1 で是正。ステップ ・パッドとキーの合流 ・受け手の移り ・ステップの連続 ・切断と再接続 ・プロファイルの差し替え）／ 前置き 4（操作 4 種 ・取消と割り当ての無い後続 ・**2 秒の時間切れと直後の入力** ・後続を押したまま入る）／ コマンドモード 4（キーボードで溜めて確定 ・押したまま入る ・面が入切する ・面がすべて消える）／ **モーダル 5**（キーボード ・開く前の判定窓 ・前置きと押したまま ・モードは保つ ・プロファイルなし）／ 受け手の端 1（受け取り口の無い面）／ provider の外 1 ／ **本物のポーリング 2**（フレームの列 ・機体の選択 ・別の機体と自分の切断の通知 ／ 機体が消える ・面が 0 でループが止まる）。

### 3.2 通っていない分岐の処遇の表（`--coverage` で実測。分ける前の実装 ・`physical-input` ・`gamepad` ・`keyboard` の全テスト）

段 0 の初版（27 シナリオ）の直後に測った。本ファイルの通っていない腕は 15、文の始まりの行は 252 中 5 だった。

| 行（基点） | 分岐 ／ 行 | 処遇 | 理由 ・足したシナリオ |
|---|---|---|---|
| 297 ・298 ・312 | `FALLBACK` の `saveProfile` ・`removeProfile` ・`saveBindings` | **足した**（`fallback-outside-provider`） | provider の外で context を読み、関数を呼べば到達する |
| 336 | `heldChanged` の要素の違い（数が同じ） | **足した**（`pad-steps` の「弱K へ持ち替え」） | 同じ数のまま別のボタンへ移るフレーム |
| 450 | `leaveShortcut` の `last === null` | **足した**（`prefix-cancel-and-unassigned` の「前置き中に切断」） | 切断の効果が `lastSampleRef` を捨ててから `leaveShortcut` を呼ぶ |
| 474 ・494 ・894 | 受け手に受け取り口が無い（操作 ・モード ・ステップ） | **足した**（`owner-without-handlers`） | 受け取り口を置かない面を登録する |
| 606 | 抑止中の `result.actions ?? []` の右 | **足した**（`modal-pad-without-profile`） | 対応表の無いパッドの正規化結果は `actions` を持たない |
| 666 ・718 | 後続 ／ 攻撃ボタンの `pressed` が false の腕 | **足した**（`prefix-held-followup` ・`cmd-mode-leave-empty-and-held` の「値だけ残る」） | 値が残っていて押下ではない（アナログ）ボタン |
| 904 | `registerSurface` で同じ id が既に在る | **足した**（`owner-routing` の「A をもう一度登録」） | 同じ id で 2 回登録する |
| 919 | `unregisterSurface` で受け手でない面を外す | **足した**（`owner-routing` の「受け手でない B を外す」） | — |
| 472 | `dispatchAction` の `owner === null` | **到達できない** | 受け手が null になるのは面が 0 のときだけで、そのときは `enabled` が false でキーボード ・ポーリングとも止まる（操作が来ない） |
| 492 | `deliverMotion` の `owner === null` | **到達できない** | 同上。面が 0 になった描画の効果で `setCommandModeActive(false)` が残りを配送するが、その時点で `ownerIdRef` はまだ古い id である（同期の効果は後に走る）。そのため 494（受け取り口なし）に落ちる＝`cmd-mode-surfaces-removed` が固定 |
| 888 | ステップの効果の `fresh.length === 0` | **到達できない** | `steps` は新しい候補を先頭に足すとき（`emit`）か空にするとき（`reset`）しか変わらない。足したときは先頭が新着であり、前回の配送分より手前が必ず 1 件以上ある |
| 892 | ステップの効果の `ownerIdRef === null` | **到達できない** | 472 と同じ。面が 0 の間は入力が来ず、切断の効果の `reset()` が保留の窓も捨てる |

足した後（31 シナリオ）＝**本ファイル 行 252/252（100%）・分岐 144/148**。残る 4 つは上の「到達できない」。

### 3.3 呼ぶ順の入れ替え（段 1 の前・基点の実装で。`M52-overview` §4-10 ・§4-11）

1 か所ずつ書き換え、golden を回し、scratchpad の控えから `cp` で戻した（`cmp` で一致を確かめた。当時の `git status --short` は golden のテストと `testdata/` の 2 行だけ）。

| # | 入れ替え | 結果 | 判定 |
|---|---|---|---|
| 1 | `handleSources` の点灯の計算 ↔ モーダルの分岐（点灯を抑止の後ろへ） | **赤 3 本**（`modal-keyboard` ・`modal-pad-prefix-and-held` ・`modal-command-mode-kept`） | 観測できる |
| 2 | `leaveShortcut` の `seedNow` ↔ `setShortcutActive(false)` | 緑 | **原理的に観測できない**（state の更新は呼び出しの後にまとめて反映される。`seedNow` は判定層の ref だけを書く）。`E-872` |
| 3 | 前置きの成立で `dispatchAction` ↔ `leaveShortcut` | 緑（受け手がその場でモードを入切する面 `M1` を足した後も緑） | **原理的に観測できない**（`leaveShortcut` が書くのは前置きの ref ・タイマー ・判定層の種付けで、`dispatchAction` が読む受け手の ref ・受け取り口と重ならない。面がモードへ入っても、種付けは同じサンプルで 2 回になるだけで結果は同じ） |
| 4 | `setCommandModeActive` の残りの配送 ↔ `seedNow` | 緑 | **原理的に観測できない**（配送は受け手の受け取り口を呼ぶだけで判定層を読まない。`seedNow` は判定層だけを書く） |
| 5 | 切断の効果の `lastSampleRef.current = null` を `setCommandModeActive(false)` の後ろへ | **赤 1 本**（`cmd-mode-leave-empty-and-held`。残りの `at` が 0 → 1350） | 観測できる |
| 6 | 効果の順：受け手の id の同期 ↔ ステップの配送 | 初版は緑 → **入力を足して赤 1 本**（`owner-routing` の「A が触るのと同時に窓が閉じる」＝受け手の移りと窓の確定が 1 回の描画にまとまる入力） | 観測できる（足した） |
| 7 | 分けた後に親が決める順：前置きの分岐 ↔ モードの分岐 | 初版は緑 → **入力を足して赤 1 本**（`cmd-mode-leave-empty-and-held` の「モード中に前置き → 弱K」） | 観測できる（足した） |
| 8 | 効果の順：モーダルの効果 ↔ 切断の効果 | 緑 | **原理的に観測できない**（同じ描画で両方が走ると、切断の効果の `reset()` が判定層を作り直し、`lastSampleRef` を捨てる。モーダルの効果が先なら、その種付けは `reset()` で消える。後なら、`lastSampleRef` が null で何もしない。どちらも最後の状態は同じ） |
| 9 | （分岐の中身を壊す対照）抑止中の前置きの直前状態の同期を消す | **赤 1 本**（`modal-pad-prefix-and-held`） | — |

### 3.4 段 0 の 3 回（基点の実装）

```bash
cd web && pnpm exec vitest run src/features/physical-input/PhysicalInputProvider.golden.test.tsx  # ×3
# run1 EXIT=0  Tests 32 passed (32)
# run2 EXIT=0  Tests 32 passed (32)
# run3 EXIT=0  Tests 32 passed (32)
```

警告（`act` ・key ・stderr）は 0 行（`grep -ciE "warning|not wrapped in act|stderr"` → 0）。

**★段 0 のコミットの後に import 順だけを 2 回直した**（`6b7be4c` ・`7c6625e`）。`check-import-order.sh` はコミット済みのファイルだけを見るため、段 0 のコミットの前に回したときは素通りし、段 1 の検査で赤になった（`react` を `@testing-library/react` ・`node:` より前へ）。期待値は変えていない。

## 4. 段 1——分割（`0471c5f`）と前後の比較

### 4.1 切れ目（名前と形は推測で置いた＝§9.2）

| 新しい単位 | 置き場（`features/physical-input/`） | 中身（書き順を変えずに移した） |
|---|---|---|
| 型 ・定数 | `physicalInputTypes.ts` | `HeldInput` 〜 `PhysicalInputContextValue` ・`isMotionCandidate`、内部の定数 `EMPTY_HELD` ・`IDLE_COMMAND_MODE` ・`ATTACK_BUTTON_SET` ・`IDLE_SHORTCUT` |
| context | `physicalInputContext.ts` | `FALLBACK` ・`PhysicalInputContext` ・`usePhysicalInputContext` ・`usePhysicalInputSurfaceId` |
| 点灯の純粋な関数 | `heldInput.ts` | `heldChanged`、`handleSources` の中の点灯の写しを `heldFromResult` へ（文の順はそのまま） |
| 受け手の調停 | `useSurfaceRouting.ts` | 面の state ・受け手の state ・受け取り口の Map ・`registerSurface` 〜 `setActionHandler` |
| 登録中の申告 | `useKeyboardCapturing.ts` | 面ごとの id の集合 ・`setCapturing` |
| 合流層 | `useMergedInput.ts` | 点灯の state ・供給元ごとの結果 ・最後のサンプル ・`dispatchAction` ・`handleSources`（合流 → 点灯 → 抑止 → 前置き ／ モード ／ 判定層の振り分け） |
| 前置き | `useShortcutPrefix.ts` | 前置きの state と ref ・`clearShortcutTimer` ・`leaveShortcut`。`handleSources` の前置きの成立を `observePrefix` へ、後続の判定を `handleFollowUp` へ、抑止中の同期を `syncPrefixWhileSuppressed` へ移した |
| コマンドモード（状態） | `useCommandMode.ts` | モードの state と ref ・`deliverMotion` ・`setCommandModeActive` |
| コマンドモード（サンプル） | `useCommandModeSample.ts` | モード中の方向の蓄積と確定（`handleModeSample`）・抑止中の同期（`syncModeWhileSuppressed`） |
| 供給元の配線 | `useInputSources.ts` | `handleSample` ・`handleKeyboardHeld` ・`useKeyboardInput` ・`useGamepadPolling` ・`useGamepadProfiles` |
| 同期と破棄の効果 | `useInputLifecycle.ts` | プロファイルの写し ・切断 ／ 面の消滅の破棄 ・割当の全消去 ・アンマウントのタイマー（4 つの効果。元の順のまま） |
| ステップの配送 | `useStepDelivery.ts` | 受け手の id の ref への同期 ・新着のステップの配送（2 つの効果。元の順のまま） |
| context の値 | `usePhysicalInputValue.ts` | `shortcut` ・`keyboard` ・`value` の 3 つの `useMemo` |
| 入口（残り） | `PhysicalInputProvider.tsx` | 冒頭の注記 ・export のし直し ・フックの組み立て ・**モーダルが開いた瞬間の効果** ・Provider の描画 |

- **効果の順を変えていない**。元の順＝判定層の効果 → モーダルの効果 → キーボードの購読 → ポーリング → プロファイル → 切断 → 割当 → タイマー → 受け手の id → ステップの配送。分けた後もフックの呼ぶ順で同じになる（効果を持たないフックは入口の先頭に寄せた）。§3.3 #6 ・#8 が順の入れ替えを見ている。
- **`export` は 14 個の名前と型が前後で同じ**（TypeScript のコンパイラ API で、入口のファイルの export ごとに型の文字列を出して `diff`＝差 0）。★指示書 §2.3 の「13 個」は、`PhysicalInputProvider` を除いた数と読んだ。外のファイルの import ・`vi.mock` のパスは 1 行も直していない（入口から出し直したため）。
- **途中で目安から外れたもの**＝最初の切り方では 入口 168 行 ・`useCommandMode` 183 行 ・`useMergedInput` 154 行 だった。モード中のサンプルの処理を `useCommandModeSample` へ移した。入口と合流層は、受け取りを分割代入からオブジェクトのまま使う形に変えた。
- 新しく書いた注記 ・TSDoc に設計書の識別子は書いていない（§4-8。`--dump` の差 0 で確かめた）。既存のコメントは識別子ごと移し、直後の 1 文と読み合わせた。**指す先が変わった 1 か所を直した**＝`MotionCandidate` の注記の「本ファイル冒頭の方針」→「入口のファイル `PhysicalInputProvider.tsx` の冒頭の方針」（型が別のファイルへ移ったため）。`handleModeSample` の依存の注記（`deliverMotion` を落とさない）は、依存を持つ関数ごと移した。`handleSources` の依存には「同じ理由で落とさない」と 1 行足した。

### 4.2 前後の比較（指示書 §4.3）

| # | 見るもの | 前 | 後 | 判定 |
|---|---|---|---|---|
| 1 | Vitest ・E2E ・`go test` ・golden | §2（基準値） | §6 | 緑 |
| 2 | `export` の名前と型 | 14 個 | 同じ（`diff` 差 0） | 同じ |
| 3 | 移したコードを指す注記 | — | §4.4 | 走査済み |
| 4 | `scc` ・関数 ・行のカバレッジ | §4.3 | §4.3 | 表 |
| 6 | 守られていない分岐 | §3.2 の「到達できない」4 つ | 同じ 4 つが移った先に残る（`useMergedInput` 78 行 ・`useCommandMode` 69 行 ・`useStepDelivery` 42 ・45 行）。分割で新しく到達可能になった分岐は無い | — |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0 ／ `--dump` 830 行 | EXIT=0 ／ `diff` → **差 0** | 同じ |
| 10 | 段 0 の golden | 32/32 | **32/32（期待値を再生成していない）** | 差 0 |
| — | className ・testid ・`t("…")` の多重集合（`features/physical-input/` の prod のファイル群） | 0 ・0 ・0 | 0 ・0 ・0（`diff` 差 0） | 同じ |

### 4.3 複雑度 ・行数 ・行のカバレッジ（前 → 後）

`scc` 3.7.0（Complexity / Lines / Code）:

| ファイル | 前 | 後 |
|---|---|---|
| `PhysicalInputProvider.tsx` | 126 / 1,028 / 594 | **3 / 213 / 111** |
| `physicalInputTypes.ts` | — | 2 / 198 / 76 |
| `physicalInputContext.ts` | — | 0 / 58 / 44 |
| `heldInput.ts` | — | 10 / 30 / 23 |
| `useSurfaceRouting.ts` | — | 12 / 77 / 57 |
| `useKeyboardCapturing.ts` | — | 2 / 22 / 12 |
| `useMergedInput.ts` | — | 11 / 185 / 106 |
| `useShortcutPrefix.ts` | — | 30 / 159 / 113 |
| `useCommandMode.ts` | — | 19 / 153 / 95 |
| `useCommandModeSample.ts` | — | 17 / 109 / 82 |
| `useInputSources.ts` | — | 3 / 100 / 73 |
| `useInputLifecycle.ts` | — | 5 / 99 / 69 |
| `useStepDelivery.ts` | — | 11 / 52 / 40 |
| `usePhysicalInputValue.ts` | — | 1 / 161 / 139 |
| 合計 | 126 / 1,028 / 594 | 126 / 1,616 / 1,040（import と引数の受け渡しで行が増えた） |

関数 ・部品（`fnlines.js`。行数 ・自身の複雑度 ・内側込み）:

| 前 | 行数 | 自身 | 内側込み |
|---|---|---|---|
| `PhysicalInputProvider`（本体） | 688 | 4 | 80 |
| `handleSources` | 173 | 35 | 37 |
| `setCommandModeActive` | 45 | 11 | 11 |
| `value`（`useMemo`） | 33 | 2 | 2 |
| 切断の効果 | 26 | 4 | 4 |

| 後（15 行以上） | 行数 | 自身 | 内側込み |
|---|---|---|---|
| `useMergedInput` | 146 | 1 | 8 |
| `useShortcutPrefix` | 132 | 1 | 21 |
| `PhysicalInputProvider` | 121 | 1 | 3 |
| `useCommandMode` | 119 | 1 | 13 |
| `usePhysicalInputValue` | 108 | 1 | 2 |
| `useCommandModeSample` | 81 | 1 | 13 |
| `useInputSources` ・`useSurfaceRouting` ・`useInputLifecycle` | 66 ・64 ・64 | 4 ・1 ・1 | 4 ・8 ・5 |
| `handleSources` ・`handleModeSample` ・`setCommandModeActive` | 54 ・50 ・45 | 5 ・10 ・11 | 同じ |
| `useStepDelivery` ・`observePrefix` ・`value` ・`handleFollowUp` | 34 ・33 ・33 ・26 | 1 ・8 ・2 ・8 | 8 ・9 ・2 ・8 |
| 切断の効果 ・ステップの配送の効果 ・`useKeyboardCapturing` | 26 ・20 ・17 | 4 ・8 ・1 | 4 ・8 ・2 |

**目安（150 行超 または 自身 30 超）に当たるもの＝0。** 最大は `useMergedInput` 146 行 ・`setCommandModeActive` 自身 11。

行のカバレッジ（`physical-input` ・`gamepad` ・`keyboard` の全テスト。v8 の json から、文の始まりの行 ・分岐の腕を数えた）:

| ファイル | 前 | 後 |
|---|---|---|
| `PhysicalInputProvider.tsx` | 行 252/252（100%）・分岐 144/148 | 行 22/22 ・分岐 4/4 |
| `physicalInputTypes.ts` ・`physicalInputContext.ts` ・`heldInput.ts` | — | 行 5/5 ・7/7 ・11/11 ／ 分岐 2/2 ・0/0 ・10/10 |
| `useSurfaceRouting.ts` ・`useKeyboardCapturing.ts` | — | 行 27/27 ・8/8 ／ 分岐 14/14 ・2/2 |
| `useMergedInput.ts` | — | 行 35/35 ・**分岐 13/14**（78 行＝§3.2 の 472） |
| `useShortcutPrefix.ts` | — | 行 55/55 ・分岐 34/34 |
| `useCommandMode.ts` | — | 行 34/34 ・**分岐 21/22**（69 行＝§3.2 の 492） |
| `useCommandModeSample.ts` | — | 行 31/31 ・分岐 18/18 |
| `useInputSources.ts` ・`useInputLifecycle.ts` | — | 行 11/11 ・19/19 ／ 分岐 6/6 ・8/8 |
| `useStepDelivery.ts` | — | 行 14/14 ・**分岐 10/12**（42 ・45 行＝§3.2 の 888 ・892） |
| `usePhysicalInputValue.ts` | — | 行 7/7 ・分岐 2/2 |
| 合計（分岐） | 144/148 | 144/148（通っていない腕は前後とも同じ 4 つ） |

### 4.4 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 結果 |
|---|---|---|
| (1) 旧位置 `PhysicalInputProvider.tsx:<行>` | リポジトリ全体を `grep` | コードには 0 件。`docs/` の歴史記録に 9 件＝書き換えない |
| (2) 前提の語（`handleSources` ・`dispatchAction` ・`leaveShortcut` ・`deliverMotion` ・`heldChanged` ・`FALLBACK` ほか移した関数 ・ref の名前） | `web/src`（テストを含む） | `features/physical-input/` の外に 1 件＝`gamepadShortcut.test.tsx` 600 行（`dispatchAction` の `ownerId === null`）。ファイルを名指していないため正しい |
| (3) 素のファイル名の前後 | `web/src` ・`web/e2e` ・`scripts` ・`internal` ・`cmd` ・`.claude` で `PhysicalInputProvider` | **1 件を直した**＝`features/gamepad/stepDetection.ts` 89 行（`MotionCandidate` の置き場を `physicalInputTypes.ts` へ。入口から export している旨を添えた）。残り＝`App.tsx` 46 行（「詳細は PhysicalInputProvider.tsx 冒頭」＝冒頭の注記は入口に残った＝正しい）・`components/ui/dialog.tsx` 46 行 ・`lib/modal-presence.ts` 5 ・38 行 ・`combo/hooks/useStepListEditing.ts` 28 行 ・`gamepad/useStepDetection.ts` 7 ・38 ・54 行 ・`keyboard/useKeyboardInput.ts` 4 行（どれも部品の名前で層を指す＝層の中のフックへ移っただけで正しい） |
| (4) `docs/design/` の `<pkg>/<file>` | `grep -rn "PhysicalInputProvider\|physical-input/" docs/design` | 0 件 |

### 4.5 変更統計（`E-225`。`git diff --stat 80477fb`）

```
 web/src/features/gamepad/stepDetection.ts          |    3 +-
 .../PhysicalInputProvider.golden.test.tsx          | 1283 ++++
 .../physical-input/PhysicalInputProvider.tsx       |  991 +--
 web/src/features/physical-input/heldInput.ts       |   30 +
 .../physical-input/physicalInputContext.ts         |   58 +
 .../features/physical-input/physicalInputTypes.ts  |  198 +
 .../testdata/physical-input-provider.golden.json   | 6973 ++++++++++++++++++++
 web/src/features/physical-input/useCommandMode.ts  |  153 +
 .../physical-input/useCommandModeSample.ts         |  109 +
 .../features/physical-input/useInputLifecycle.ts   |   99 +
 web/src/features/physical-input/useInputSources.ts |  100 +
 .../physical-input/useKeyboardCapturing.ts         |   22 +
 web/src/features/physical-input/useMergedInput.ts  |  185 +
 .../physical-input/usePhysicalInputValue.ts        |  161 +
 .../features/physical-input/useShortcutPrefix.ts   |  159 +
 web/src/features/physical-input/useStepDelivery.ts |   52 +
 .../features/physical-input/useSurfaceRouting.ts   |   77 +
 17 files changed, 9749 insertions(+), 904 deletions(-)
```

**新規のファイル 15 本はすべて `+` だけ**（`git diff --numstat` で deletions を持つのは既存の 2 本＝入口 88/903 ・`stepDetection.ts` 2/1 だけ）。新しく作る前に、同名のファイルが無いことを `ls` で確かめた。

## 5. 破壊確認（指示書 §4.4。段 1 の後のコードで。1 か所ずつ壊し、scratchpad の控えから `cp` で戻した）

| # | 壊したもの | 結果（`pnpm exec vitest run src/features/physical-input/PhysicalInputProvider.golden.test.tsx`） |
|---|---|---|
| 1 | **入れ替え**＝`useInputLifecycle` の切断の効果で `lastSampleRef.current = null` を `setCommandModeActive(false)` の後ろへ | EXIT=1 ・**赤 1 本**（`cmd-mode-leave-empty-and-held`。差＝`- "at": 0` ／ `+ "at": 1350`） |
| 2 | **分岐を壊す**＝`useCommandModeSample` の `if (numpad !== 5)` を常に真に（ニュートラルも溜める） | EXIT=1 ・**赤 6 本**（`cmd-mode-keyboard` ・`cmd-mode-leave-empty-and-held` ・`modal-command-mode-kept` ・`owner-without-handlers` ・`cmd-mode-toggled-by-surface` ・`cmd-mode-surfaces-removed`） |
| 3 | **分けた後に親が決める順**＝`useMergedInput` の振り分けで、モード中は前置きの分岐へ入らないように | EXIT=1 ・**赤 2 本**（`cmd-mode-leave-empty-and-held` ・`cmd-mode-toggled-by-surface`） |

どれも期待値と実際の値の差で赤になった（出力に `build failed` ・`TypeError` ・`SyntaxError` は 0 件）。戻した後:

```
$ git status --short
（空）
```

## 6. テスト（段 (ii)）

段 (ii) の前に `cd web && pnpm install --frozen-lockfile`（EXIT=0）。出力はすべて scratchpad のファイルへ全量を落とし、パイプを挟まずに判定した。3 本は直列に回した（E2E の間に `pnpm build` を含むターゲットは回していない）。

```bash
make test-go-debug > <S>/go-after.txt 2>&1; echo "EXIT=$?"
#  EXIT=0   grep -c "^ok" → 73   grep -cE "^--- FAIL|^FAIL" → 0   （前 73 ・0）
make test-web > <S>/web-after.txt 2>&1; echo "EXIT=$?"
#  EXIT=0
#  Test Files  303 passed (303)
#       Tests  4267 passed (4267)        （前 302 / 4,235 → +1 ファイル ・+32 本＝golden）
make e2e > <S>/e2e.txt 2>&1; echo "EXIT=$?"
#  EXIT=0
#  595 passed (10.0m)     grep -c "✘" → 0
#  キーボードの操作の spec（keyboard.press ／ .down を使う 15 本）の ✓ 行 90（うち m21-05 7 ・m21-06 7 ・m21-07 4）
```

`pnpm exec tsc --noEmit -p tsconfig.json`（`pnpm lint` の実体）EXIT=0。

常設の検査（`check-artifact-integrity.sh` を 1 本目に、`scripts/check-*.sh` の全数からリリース系の 5 本を除いた 21 本。各 EXIT）:

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0 ／ check-change-number-sync EXIT=0 ／ check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0 ／ check-derived-docs EXIT=0 ／ check-doc-inventory EXIT=0
check-doc-refs EXIT=0 ／ check-enum-sync EXIT=0 ／ check-followup-backlog EXIT=0 ／ check-go-test-count1 EXIT=0
check-import-order EXIT=0 ／ check-instruction-format EXIT=0 ／ check-md-emphasis EXIT=0
check-migration-license EXIT=0 ／ check-playbook-index EXIT=0 ／ check-public-snapshot EXIT=0
check-stop-discipline EXIT=0 ／ check-third-party-attribution EXIT=0 ／ check-ui-japanese-literals EXIT=0
check-progress-log-index EXIT=1   ← 本報告に対応する索引行がまだ無い（Phase D で足し、§10 で回し直す）
```

## 7. 判断したこと ・推測で進めた点 ・段 0 で固定した怪しい振る舞い

- **推測で決めた点**＝新しいファイルの名前と切れ目（§4.1）／ golden の形（`dom` を持たず、配る値の差分を描画ごとに積む）／ プローブの面の id を固定にした／ 偽のタイマーの下で同期の `act` だけを使い、§5.2-5 の非同期の落ち着かせ方を採らなかった。
- **検討した別案**＝(a) 合流層（`handleSources`）を入口に残す案は、入口が 150 行を超えるため採らなかった。(b) モーダルの軸を持つ `dispatchAction` を受け手の調停のフックへ移す案は、入口の注記が「合流層の 2 つの入口が同じ軸を読む」と書いており、2 つの入口を同じファイルに置く方が注記と合うため採らなかった。(c) 後続と攻撃ボタンの立ち上がりの検出（形が同じループ 2 つ）を 1 つの純粋な関数にまとめる案は、移すだけでなく書き換えになるため採らなかった。
- **golden が観測しないもの**（★レビュー 低-4）＝(a) **StrictMode の下では描いていない**（アプリは `main.tsx` で StrictMode を張る。開発時だけ効果が 2 回走る形は見ていない。provider は `surfaceIdsRef` で二重の登録を吸収している＝`owner-routing` の「A をもう一度登録」が 1 回分だけ固定）／ (b) React 18 の自動のまとめで、同じ呼び出しの中の state の更新どうしの順（§3.3 #2 ・#4）。
- **段 0 で固定した怪しい振る舞い**（直していない＝指示書 §1.3）:
  1. **本物の `useGamepadPolling` で、まだ居る機体の `gamepaddisconnected` を受けた後**、次のフレームで `status` は `connected` に戻るが `snapshot` ・`padId` は `null` のままである（`real-polling-frames-and-disconnect-event` の「次のフレーム」）。イベントの処理は `activeIndexRef` を捨てるが `snapshotRef` を捨てないため、同じ押下のフレームが「変化なし」と見なされ、`setSnapshot` が呼ばれない。実機では切断した機体は `getGamepads` から消えるため起きにくい。**`features/gamepad/useGamepadPolling.ts` の振る舞いであり、本サブの範囲の外**（設計伝達レポート §4 に候補として書く）。
  2. 面が 0 になると、溜めていたモードの列（残り）は配送されずに消える（`cmd-mode-surfaces-removed`）。消える面へ渡すものなので、実害は無いと読んだ。
  3. 受け取り口を置かない面が最初に登録されると、受け取り口のある面が後から来ても受け手は移らず、入力が届かない（`owner-without-handlers`。受け手の決め方＝「最後に触った面」のとおり。本物の入力面は必ず両方の受け取り口を置く）。

## 8. 設計伝達レポートへ渡すもの（§7.4）

`docs/handover/design-reports/20261108-m52-19-design-exceptions.md`（§1＝前後の数 ・golden の差 ・多重集合の差 ・段 0 で固定した怪しい振る舞い ・`M52-overview` §6 の常設の golden の行の原稿〔観測できない入れ替え ・観測しないものの注記を含む〕・設計書の `<pkg>/<file>` の行〔0〕・`DES-005` の節の読み替え ／ §4＝`M52-overview` §5.2 の型に足すこと 6 点 ・`useGamepadPolling` の followup の候補）。

## 9. ■ 併せて更新が要るもの

- CHANGE 番号＝**なし**（消費していない）
- マイグレ連番＝**なし**
- 版を上げた文書＝**なし**
- `M52-overview` §6 の常設の golden の表の行＝設計卓が受理の手番で足す（原稿は設計伝達レポート §1）
- `docs-map.md` ・`code-facts.md` の再生成＝製造は行わない（`D-979`）
- 実施の状態＝§10.3

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

fresh subagent（`general-purpose`。fork ではない）が `docs/progress/m52-19-review.md` を作った。**高 2 ・中 1 ・低 4 ＝ 全 7 件。** 振る舞いの変化は指摘なし（元の 1,028 行と 13 ファイルを文ごとに突き合わせた、とある）。レビュアーは physical-input の Vitest を 3 回 ・gamepad と keyboard の Vitest ・`tsc` ・検査 5 本を自分で回した（すべて緑）。

### 10.2 Phase C（取り込み・自動トリアージ）

**7 件すべて採用。「高」の不採用 0 件**（エスカレーションなし）。採否と理由の全文はレビュー報告の末尾「取り込み結果（自動トリアージ）」。

| 指摘 | やったこと |
|---|---|
| 高-1 | `useMergedInput.ts` の `handleSources` の TSDoc の順を実際の順へ（基点からの失効） |
| 高-2 | `useInputLifecycle.ts` の切断の効果に置き去りだった「割当の全消去」の注記 2 行を消した（同じ説明は割当の効果に在る。基点からのずれ） |
| 中-1 | 分けたフック 7 つの引数の型に「ref は同じ物を渡し続ける」を書いた。`handleSources` の依存の注記を、理由を直接書く形へ |
| 低-1 | §3.1 の内訳を是正（8 本 ・6） |
| 低-2 | §2 #6 に「E2E の基準値は着手前に採っていない」と書いた |
| 低-3 | `import type` を 1 行にまとめた |
| 低-4 | golden の `afterEach` で `navigator.getGamepads` の差し替えを外した ／ StrictMode の下で描いていないことを §7 と設計伝達レポートに書いた |

取り込み（`5bf638d`）の後＝`tsc` EXIT=0 ／ 関係する Vitest 31 ファイル ・506 本 EXIT=0（golden 32/32＝再生成なし）／ `make test-web` EXIT=0 ・303 ファイル ・4,267 本 ／ `--dump` 前との差 0 ／ `check-import-order.sh` EXIT=0。**再レビューの往復は 0 回**（指摘は注記 ・報告 ・テストの後片付けだけで、振る舞いに触れないため）。

### 10.3 Phase D（記録）と常設の検査

- `docs/progress/progress-log.md` の末尾へ索引行を追記した。
- 設計伝達レポートを作った（§8）。
- 本報告 ・レビュー報告 ・設計伝達レポートを書き終えた後に、常設の検査を回し直した（下）。

```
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
check-ui-japanese-literals EXIT=0
```

```bash
bash scripts/check-md-emphasis.sh docs/progress/M52-19-completion-report.md docs/progress/m52-19-review.md docs/handover/design-reports/20261108-m52-19-design-exceptions.md
#  EXIT=0   検出: 0 行
```

★`check-progress-log-index` は §6 の時点で EXIT=1（索引行が無い）だった。索引行を足した後に回し直して EXIT=0。

## 11. 開発者の手動確認（2026-11-08 受領）

開発ビルド（`go run ./cmd/tacpendium` ＋ `cd web && pnpm run dev`＝StrictMode が効く）で、本物のゲームパッドとキーボードを使って確認された。**すべて問題なし。**

| # | 確認 | 結果 |
|---|---|---|
| 1 | 接続の表示（ボタンを押すと「認識中」） | OK |
| 2 | 単発 ・方向 ＋ 攻撃ボタン（特殊技）・押したまま別のボタン（別のステップ） | OK |
| 3 | 同じ強さの P ＋ K の同時押し（弱 → 投げ ・中 → ドライブパリィ ・強 → ドライブインパクト） | OK（3 組とも入った）。強さの違う組 ・P ＋ P が入らないのは `classifyButtons` の仕様（`M21-03` から。本サブで変えていない） |
| 4 | 「ショートカット前置き」を登録 → 強K で削除 ・2 秒で解ける ・直後のボタンが入る | OK |
| 5 | コマンド技入力モード（236 → 弱P） | OK |
| 6 | モーダルを開いている間は入らない ・光らない ／ 閉じた後は入る | OK |
| 7 | キーボードでも同じ ・パッドとキーの合流 | OK |
| 8 | ケーブルを抜く →「コントローラを認識していません」／ 差し直す →「認識中」に戻り入力できる | OK |

⇒ 自動テストが見ていなかった 2 点（本物のゲームパッド ・開発ビルドの StrictMode）も、手動確認で問題なしと確かめられた。
