# M52-19 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M52-19-split-physical-input-provider.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-19-review-checklist.md` v1.0.0 |
| ブランチ ・着手基点 | `claude/blissful-brown-8ril2d` ／ `80477fb`（対象コミット＝`97e0b1c` ・`6b7be4c` ・`7c6625e` ・`0471c5f` ・`6d7232f` ・`b9dc463`） |
| レビュー担当 | 品質レビュー担当（Claude Code）/ 2026-11-08 |

## 総評

分割は丁寧で、振る舞いは不変と判定する。元の 1,028 行と分けた後の 13 ファイルを文ごとに突き合わせた。文の順、効果の順（判定層 → モーダル → キーボードの購読 → ポーリング → プロファイル → 切断 → 割当 → タイマー → 受け手の id → ステップの配送）、依存配列、ref と state の持ち方は、どれも元と同じである。段 0 の golden は段 1 の後に期待値を書き換えていない（`97e0b1c` からの差は import 行 1 行の移動だけ）。私の手元でも 3 回とも緑・警告 0 だった。識別子の多重集合も前後で同じだった。

ただし、移したコメントのうち 2 か所が、直後のコードと合わない記述のまま新しいファイルへ写っている。指示書 §4.2 は「移したコメントを直後の 1 文と読み合わせる」ことを求めており、完了報告 §4.1 は「読み合わせた」と書いている。それでも残っているので、優先度の較正に従い「高」に置いた。どちらも基点からある記述だが、コメントだけで直せる。

## 設計準拠性レビュー結果

| 観点 | 評価 | 所見 |
|---|---|---|
| 段 0：golden の形（§5.2-1 の読み替え ＝ 指示書 §2.3） | ◎ | `dom` は持たない。`effects` には、context が配る値のうち描画ごとに変わったものと、受け手へ渡した候補 ・操作の両方を、1 本の列に呼ぶ順で積んでいる。キーを並べてから比べ、比較は `toEqual` で丸ごと行う。プローブの面の id は固定で、`useId` の計数に依らない。いずれも妥当。 |
| 段 0：必須の観点（指示書 §4.1） | ◎ | 次がすべて入っている。キーボードの打鍵の列（`kb-*` 8 本）、ゲームパッドのフレームの列（差し替え 6 本と、本物の `useGamepadPolling` を通す `real-*` 2 本＝`navigator.getGamepads` ・rAF ・`gamepaddisconnected`）、モーダル中の抑止（`modal-*` 5 本）、前置きのタイマー（偽のタイマーを使う `prefix-timeout`）。 |
| 段 0：期待値を変える前の実装で作ったか ・再生成していないか | ◎ | 期待値の JSON は `97e0b1c` で入ったきり変わっていない（`git diff --stat 97e0b1c HEAD -- testdata/` は空）。テストの差は import 順の 1 行だけ。prod に触る前にコミットしている（`97e0b1c` の stat は golden の 2 ファイルだけ）。 |
| 段 0：3 回とも緑 ・警告 0 | ◎ | 再実行した。`pnpm exec vitest run src/features/physical-input` を 3 回回し、3 回とも EXIT=0 ・4 ファイル ・109 本が通った。`warning\|not wrapped in act` の件数は 0。 |
| 段 0：呼ぶ順の入れ替え（§4-10 ・§4-11） | ◎ | 9 通りを試している（報告 §3.3）。素通りした #2 ・#3 ・#4 ・#8 には、原理的に観測できない理由が付いている。#6（効果の順）と #7（親が決める順）は、入力を足して赤にしている。理由は筋が通っている。 |
| 段 0：行のカバレッジと処遇の表 | ○ | 段 0 の直後に測り、足したシナリオで分岐を 144/148 まで上げた。残る 4 つは「到達できない」とし、理由も妥当。測る手順は私の側では再現していない（`coverage/` へ書き出すため）。 |
| 段 1：振る舞いの不変（文の順 ・効果の順 ・依存配列 ・ref/state） | ◎ | 突き合わせの結果、差は見つからなかった。効果を持たないフック（`useSurfaceRouting` ・`useMergedInput` 系 ・`useKeyboardCapturing`）は前へ寄せてあるが、効果を持つフックの呼ぶ順は元のままである。`handleSources` の依存を差し替えた後も、識別子が変わる起点は元と同じ（`seedNow` ・`detectionPushResult`）である。 |
| 段 1：export ・入口のパス | ◎ | 14 個（`PhysicalInputProvider` ＋ 13 個）の名前と種類は元と同じ。入口のファイルのパスは変わっていない。外のファイルの import ・`vi.mock` は 1 行も変わっていない。`tsc --noEmit` は EXIT=0（再実行した）。 |
| 段 1：§5.2-8 の目安 | ◎ | 最大は 146 行（`useMergedInput`）、自身の複雑度の最大は 11。目安を外れたものは無い。 |
| 段 1：新しい TSDoc に識別子を書かない（§4-8） | ◎ | `web/src` の prod のファイル群で、`M..-..` ・`D-` ・`E-` ・`CHANGE-` ・`DES-` ・`VAL-` の多重集合を前後で数え直した。md5 が一致し、差は 0。`check-code-doc-refs.sh --dump` も製造の前の控えと差 0（再実行した）。 |
| 段 1：移したコメントの読み合わせ（§4.2 ・`E-871` ・`E-886`） | △ | 2 か所が、直後のコードと合わない記述のまま写っている（高-1 ・高-2）。 |
| className ・testid ・`t("…")` の多重集合 | ◎ | 前後とも 0 件（再実行した）。 |
| 破壊確認（§4.4） | ○ | 3 本ある（入れ替え 1 ・分岐を壊す 1 ・親が決める順 1）。どれも期待値との差で赤になり、戻した後の `git status --short` も貼られている。私の側では再現していない（ファイルを書き換えるため）。 |
| 範囲の外（§2.2 ・§2.3） | ◎ | prod の範囲の外で変わったのは `stepDetection.ts` だけで、変更はコメント 2 行のみ。指す先（`physicalInputTypes.ts`）の記述は正しい。ロケール ・testid ・依存 ・CI ・`docs/design/` ・`followup-backlog.md` は変わっていない（`git diff --stat 80477fb` で確かめた）。 |
| `E-225`（新規ファイルの deletions） | ◎ | 新規の 15 ファイルはすべて `+` だけ。deletions を持つのは既存の 2 ファイル（入口 ・`stepDetection.ts`）だけで、どちらも意図した変更である。 |
| 段 (ii)（`rules-work-map` §2.2 ・§2.4） | ○ | 触った面は `web/src/` である。完了報告 §6 には、Go（`make test-go-debug` EXIT=0 ・ok 73 ・FAIL 0）、Vitest（`make test-web` EXIT=0 ・303 ファイル ・4,267 本）、E2E（`make e2e` EXIT=0 ・595 passed ・✘ 0）、常設の検査 21 本の EXIT がそろっている。ただし E2E の基準値の件数が §2 に無い（低-2）。 |
| Plan の承認の引用（§9.4-1） | ◎ | 完了報告 §1.1 に、開発者の回答（新しいファイルへ）が逐語で引かれている。実装もそのとおり（チェックリスト N-2）。 |

## 設計準拠性以外の指摘事項

- **コーディング規約**：`AGENTS.md` §4 の import 順に沿っている（`check-import-order.sh` は EXIT=0。再実行した）。`any` ・`console.log` ・`eslint-disable` は増えていない。公開する関数とフックには TSDoc が付いている。
- **フックの引数として ref を受け取る形**：分けた後のフックは、呼び手が作った ref を引数で受け取る。それなのに `useCallback` ・`useEffect` の依存配列は `[]` か一部だけ、という形が新しく生まれた。いまは ref がすべて安定なので無害だが、「安定した ref を渡すこと」という契約がどこにも書かれていない（中-1）。
- **重複の import**：`useInputLifecycle.ts` は同じモジュールから型を 2 回に分けて import している（低-3）。
- **セキュリティ ・依存**：新しい依存は無い。ブラウザストレージのキーも増えていない。

## 推奨修正（優先度別）

- 高（M52完了前に修正必須）:
  - **高-1** `web/src/features/physical-input/useMergedInput.ts:96`：`handleSources` の TSDoc に「前置きの判定 → 判定層 → 点灯 へ流す」とあるが、実際の順と合わない。実際は「点灯 → モーダルの抑止 → 前置き ／ モード ／ 判定層」で、点灯は `M21-07` で先頭へ移っている（同じ関数の 111〜114 行の注記が「末尾から移した」と自分で書いている）。しかも同じファイルの冒頭の注記（1〜2 行）は正しい順で書いており、1 ファイルの中で 2 つの順が食い違っている。基点の 562 行からある記述だが、指示書 §4.2 の読み合わせの対象であり、完了報告 §4.1 は「直後の 1 文と読み合わせた」と書いている。後任が TSDoc を写すと、旧い順が複製される。**コメントだけ直す**（例：「点灯 → 抑止 → 前置き ／ モード ／ 判定層 へ流す」）。
  - **高-2** `web/src/features/physical-input/useInputLifecycle.ts:68-69`：切断の効果の中に「★以下は `padResultRef` と対称にするための破棄である（レビュー指摘 低-3）。割当を全消去すると以後キーイベントが来ないため、最後の解決済み結果が ref に残り続ける。」とある。しかし直後のコードは `reset()` ・点灯 ・`lastDeliveredRef` ・前置きの破棄で、キーボードの割当とは関係が無い。この記述が説明しているのは、同じファイルの 88〜95 行の効果（`keyboardRegistered` が false のとき `keyboardResultRef` を捨てる。同じ「レビュー指摘 低-3」を引いている）である。旧い置き場から効果だけが分かれ、注記が残ったものと読む（基点の 840〜841 行からある。来歴は squash で追えない）。分割で 2 つの効果が同じ小さなファイルに並んだため、誤読しやすさは増している。**コメントだけ直す**（88 行の効果の注記へ寄せるか、消す）。
- 中（M53着手と並行可）:
  - **中-1** ref を引数で受け取り、依存配列に入れていない関数と効果：`useMergedInput.ts:73-82`（`dispatchAction`、`[]`）、`useCommandMode.ts:62-75`（`deliverMotion`、`[]`）、`useCommandModeSample.ts:190-200`（`syncModeWhileSuppressed`、`[]`）、`useInputSources.ts:46-52`（`handleSample`、`[handleSources]`）、`useStepDelivery.ts:126-151`（`[ownerId]` ・`[steps]`）。元は同じ部品の中の `useRef` だったので、安定していることがコードの形から読めた。分けた後は「呼び手が安定した ref を渡す」という契約がどこにも書かれていない。`useCommandModeSample.ts:254-257` へ移した注記自身が「`react-hooks/exhaustive-deps` は動いていない。依存が付いた時点で古いクロージャを掴む形で静かに壊れる」と警告している型と同じである。ref を依存配列へ足しても振る舞いは変わらない（ref は安定）。足すか、各 `Params` の TSDoc に「安定した ref を渡す」と書くことを勧める。あわせて `useMergedInput.ts:157` の「`handleModeSample` の依存の注記と同じ理由」は、指している注記が `deliverMotion` の `[]` を前提にしている。「同じ理由」の中身を 1 文で書き直すとよい。
- 低（将来対応）:
  - **低-1** `docs/progress/M52-19-completion-report.md` §3.1：数え方が食い違っている。「打鍵の列のシナリオは 9 本」と書いた直後の内訳では「キーボード 8」になっている。「ゲームパッドの差し替え 5」の内訳には 6 項目（ステップ ・合流 ・受け手の移り ・ステップの連続 ・切断と再接続 ・プロファイルの差し替え）が並び、実際のシナリオ（`pad-steps` ・`pad-and-keyboard-merge` ・`owner-routing` ・`owner-steps-burst` ・`pad-status-disconnect` ・`profile-change`）も 6 本ある。正しくは 8 ＋ 6 ＋ 4 ＋ 4 ＋ 5 ＋ 1 ＋ 1 ＋ 2 ＝ 31 で、合計の 31 は合っている。
  - **低-2** 完了報告 §2 #6：指示書 §3.3-6 は段 (ii) の基準値として「Vitest ・E2E の件数」を求めているが、E2E の前の件数が無い。`web/e2e/` には触れていないので件数は変わらないはずだが、前後の比べ方として 1 行足すとよい。
  - **低-3** `web/src/features/physical-input/useInputLifecycle.ts:7,10`：`@/features/gamepad/stepDetection` からの `import type` が 2 行に分かれている。1 行にまとめるとよい。
  - **低-4** `web/src/features/physical-input/PhysicalInputProvider.golden.test.tsx`：
    - golden は `StrictMode` の下で描いていない。アプリは `main.tsx` で `React.StrictMode` を張っており、効果の二重実行（面の登録 ・解除の往復）は golden の外にある。今回の分割では差が出ないが、§6 の常設の golden の行の原稿に「観測しないもの」として書いておくとよい。
    - `beforeEach` で `navigator.getGamepads` を `defineProperty` しているが、`afterEach` で戻していない。ファイルごとに隔離されるので実害は無い。

## 良かった点

- 段 0 の golden が、DOM を描かない Provider に合わせて、指示書 §2.3 の読み替えを素直に形へ落としている。配る値は描画ごとの差分だけを積み、受け手へ渡したものは同じ列に呼ぶ順で入れている。本物の `useGamepadPolling` を通す 2 シナリオも入れ、既存のテストの穴（指示書 §1.1）をちょうど塞いでいる。
- 呼ぶ順の入れ替えを 9 通り試している。素通りした組それぞれについて、なぜ観測できないかを state の更新のまとめ方と ref の読み書きの重なりから説明している。足せば赤になる組（#6 ・#7）では、実際に入力を足している。`E-872` の型どおりである。
- カバレッジの表で「到達できない」とした 4 つについて、分けた後にどのファイルの何行へ移ったかまで追っている（報告 §4.2 の #6 ・§4.3）。
- `export` の型を TypeScript のコンパイラ API で前後に比べた手順と、指示書の「13 個」との数え方の違いを明示した点。
- 範囲の外のファイルへの追随をコメント 2 行に抑え、その中身も正しい。
- 段 0 のコミットの後に import 順だけを直した経緯（検査がコミット済みのファイルだけを見る）を、隠さずに報告している。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 私が自分で回したのは次のとおり（どれも読み取りだけ）。
  - `cd web && pnpm exec vitest run src/features/physical-input`：3 回とも EXIT=0 ・109 本。
  - `pnpm exec vitest run src/features/gamepad src/features/keyboard`：27 ファイル ・397 本が通った。
  - `pnpm exec tsc --noEmit -p tsconfig.json`：EXIT=0。
  - `check-artifact-integrity` ・`check-code-doc-refs` ・`check-import-order` ・`check-ui-japanese-literals` ・`check-md-emphasis`：すべて EXIT=0。
  - `--dump` の比較（製造の前の控えとの差 0）と、識別子 ・className ・testid ・`t("…")` の多重集合の比較。
- 次は再現していない。報告の記載を前提にしている。
  - ファイルを書き換える破壊確認と、`coverage/` へ書き出す行のカバレッジの測定。
  - Go ・E2E の全数。
- 不明：基点の `--dump` を私の手元で取り直せなかった。`git archive` で展開したツリーでは、スクリプトが git リポジトリを要求して止まる。代わりに `web/src` の prod のファイル群で、識別子の多重集合を `git show` から直接数えて比べた（差 0）。
- 完了報告 §10、progress-log の索引行、設計伝達レポートは後の工程で埋める予定なので、指摘の対象外とした。

## 取り込み結果（自動トリアージ）

製造が Phase C で判断した（2026-11-08）。**7 件すべて採用。「高」の不採用は 0 件**（エスカレーションなし）。取り込みのコミット＝`5bf638d`（コード ・テスト）と、完了報告の是正（本報告と同じ手番のコミット）。

| 指摘 | 採否 | 理由 ・やったこと |
|---|---|---|
| 高-1 | **採用** | `useMergedInput.ts` の `handleSources` の TSDoc を実際の順「点灯 → モーダルの抑止 → 前置き ／ モード ／ 判定層」へ直した。基点からある失効だが、移した注記の読み合わせ（指示書 §4.2）の範囲であり、優先度の較正どおり「高」 |
| 高-2 | **採用** | `useInputLifecycle.ts` の切断の効果に置き去りだった 2 行（「以下は `padResultRef` と対称にするための破棄…割当を全消去すると…」）を消した。同じ説明は割当の効果（`keyboardRegistered`）の注記に既に在り、そちらは残した。`--dump` の差 0 を確かめた（消した 2 行に設計書の識別子は無い） |
| 中-1 | **採用** | 分けたフックの引数の型（`useMergedInput` ・`useShortcutPrefix` ・`useCommandMode` ・`useCommandModeSample` ・`useInputSources` ・`useInputLifecycle` ・`useStepDelivery` の 7 つ）に「ref は呼び手が `useRef` で作った同じ物を渡し続ける。依存配列に入れていない」を書いた。`handleSources` の依存の注記は、理由（`exhaustive-deps` が動いていない）を直接書き、指す先を `useCommandModeSample.ts` と名指した |
| 低-1 | **採用** | 完了報告 §3.1 の内訳を是正（打鍵の列 8 本 ・ゲームパッドの差し替え 6）。是正した旨を本文に残した |
| 低-2 | **採用**（事実を書く） | E2E の基準値は着手前に採っていなかった。後から基点で回し直すことはせず、完了報告 §2 #6 に「採っていない ・後の値 595 本 ・✘ 0 だけ」と書いた |
| 低-3 | **採用** | `useInputLifecycle.ts` の `import type` を 1 行にまとめた |
| 低-4 | **採用** | golden の `afterEach` で `navigator.getGamepads` の差し替えを外すようにした（期待値は不変）。StrictMode の下で描いていないことは、完了報告 §7 と設計伝達レポート §1 の常設の golden の行の原稿に「観測しないもの」として書く |

取り込みの後に回したもの＝`pnpm exec tsc --noEmit -p tsconfig.json` EXIT=0 ／ `vitest run src/features/physical-input src/features/gamepad src/features/keyboard` EXIT=0 ・31 ファイル ・506 本（golden 32/32 を含む＝期待値を再生成していない）／ `make test-web` EXIT=0 ・303 ファイル ・4,267 本 ／ `check-code-doc-refs.sh --dump` 前との差 0 ／ `check-import-order.sh` EXIT=0。**再レビューの往復は 0 回**（指摘はすべて注記 ・報告 ・テストの後片付けで、振る舞いに触れない）。
