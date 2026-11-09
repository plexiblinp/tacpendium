// 物理入力の供給と、受け手 1 面への配送（M21-03 §4.9 ／ ★M21-05 で供給元が 2 つになった）。
//
// ★**本ファイルは供給元に依存しない層である**（M21-06 §4.0・**D-375**）。旧名 `GamepadInputProvider`
//   は供給元が Gamepad だけだった時代の名前であり、`M21-05` がキーボードを合流させた時点で実体と
//   食い違った。⇒ `PhysicalInputProvider` へ改め、`features/gamepad/` から `features/physical-input/`
//   へ移した。Gamepad 固有のもの（ポーリング・プロファイル・キャリブレーション・正規化）は
//   `features/gamepad/` に残っている。**用語は `DES-005` §6.4.3 に合わせて「物理入力」で書く**
//   （「物理コントローラ」と書くとキーボード利用者に嘘になる）。
//
// ★**供給元は 2 つ・受け手の調停は 1 つ**（M21-05 §4.6-3）。M21-03 の時点では Gamepad だけで
//   あったため「供給元はアプリ全体で 1 個」と書いていたが、`M21-05` が `KeyboardEvent` の経路を
//   足したことでこの記述は失効した。**いま 1 個なのは「受け手」と「判定」と「配送チャネル」で
//   あって、供給元ではない。**
//
// ★2 つの供給元は `mergeNormalized` で**1 本の押下集合へ合流させてから**判定へ渡す。理由——
//   判定層は押下集合の**差分**で立ち上がりを採るため、各源が独立に push すると片方の push が
//   もう片方を「離した」と見せる（パッドを押したままキーを叩くと、離していない技がもう一度
//   立ち上がる）。⇒ 合流は「キーボード対応」ではなく、判定層を 1 つに保つための代償である。
//
// ★**排他にしない**（M21-05 §4.6-4）。「キーボードモード」は無く、どちらからでも同時に入る。
//
// ★なぜ provider が要るか（指示書が予見していなかった実査結果）——
//   コンボ編集画面は「レシピ」節の入力面 1 個に加えて、紐づくセットプレイ行ごとに入力面を
//   持ち、どちらも既定で展開される。入力面ごとにポーリングと判定を持つと
//   (a) rAF ループが面の数だけ増え（M21-01 §4.1-2 / M21-02 の「ループは 1 本」に反する）
//   (b) 1 回の物理入力が全部の面へ同時にステップを足す。
//   ⇒ ループ・判定・プロファイル解決を本 provider が 1 組だけ持ち、確定したステップ候補は
//     **受け手（owner）の 1 面にだけ**配送する。
//
// ★受け手の決め方は「最後に触った面」（2026-08-13 開発者判断）。選択中であることは
//   各入力面が可視で示す（GamepadStatusControl のバッジ）。
//
// ★本 provider は描画を持たない（children をそのまま返す）。解決も持たない——
//   move_code の解決は recipeInputResolution が 1 か所で行う（§4.9-3）。
//
// ★**M21-07 が「モーダルが開いている間」という軸を 1 本足した**（`DES-005` §6.4.3 項目 4″）。
//   **供給元ごとに置いていない。**——置くと、次の供給元を足したサブで同じ穴がもう一度開く。
//   **既に 2 度この形を通っている**（`M21-05` が 2 つ目の供給元を、`M21-06` がモードを足した）。
//   ⇒ 軸は `isAnyModalOpen()`（`lib/modal-presence`）1 本だけであり、**合流層の 2 つの入口**
//     （押下集合の `handleSources` ／ 操作の `dispatchAction`）が同じものを読む。
//   ★**入口が 2 つあるのは、操作が押下集合を通らないためである**——キーボードの操作キーは
//     押下集合へ混ぜない（`DES-005` §6.5「操作用のキーが押下集合へ混ざらない」）ので
//     `onAction` から直接 `dispatchAction` へ来る。**軸そのものは 1 本である。**
//   ★**観測は止めない。作用だけを止める**（§4.2）。止めると、モーダルが開いた瞬間に押されて
//     いたボタンの解放を観測できず、閉じたあとに「押されたまま」が残る——症状は「押していないのに
//     入り続ける」であり、原因がモーダルにあると誰も分からない（`DES-005` §6.5.1 (1) 項目 3 と同型）。
//   ★**溜めない。** 開いている間の入力を保持して閉じた瞬間に流す形は採らない。
//
// ★M21-04 が「ショートカット（前置きボタン ＋ 後続ボタン）」を足した。**同じ調停に相乗りする**——
//   操作も確定ステップと同様に受け手 1 面へだけ配送し、受け手を決める仕組みは 1 つのままである
//   （`DES-005` §6.4.3 の項目 4。別の調停を作ると 2 通りの答えが並ぶ）。
//   前置きの判定は `M21-02` の同時押し判定窓を通さない（`shortcut.ts` の冒頭を参照）。

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import type { StepCandidate } from "@/features/gamepad/stepDetection";
import type { GamepadProfile } from "@/features/gamepad/types";
import { useStepDetection } from "@/features/gamepad/useStepDetection";
import { useKeyboardBindings } from "@/features/keyboard/useKeyboardBindings";
import { useAnyModalOpen } from "@/lib/modal-presence";

import { PhysicalInputContext } from "./physicalInputContext";
import { useInputLifecycle } from "./useInputLifecycle";
import { useInputSources } from "./useInputSources";
import { useKeyboardCapturing } from "./useKeyboardCapturing";
import { useMergedInput } from "./useMergedInput";
import { usePhysicalInputValue } from "./usePhysicalInputValue";
import { useStepDelivery } from "./useStepDelivery";
import { useSurfaceRouting } from "./useSurfaceRouting";

// ★型 ・context の読み口は別のファイルへ分けた。外のファイルは本ファイルから import する
//   （本ファイルのパスと export の名前を変えない）。
export { isMotionCandidate } from "./physicalInputTypes";
export type {
  CommandModeState,
  HeldInput,
  KeyboardInputState,
  MotionCandidate,
  PhysicalInputActionEvent,
  PhysicalInputActionHandler,
  PhysicalInputCandidate,
  PhysicalInputContextValue,
  ShortcutState,
  StepCandidateHandler,
} from "./physicalInputTypes";
export {
  usePhysicalInputContext,
  usePhysicalInputSurfaceId,
} from "./physicalInputContext";

/** 物理入力の供給 ・合流 ・受け手 1 面への配送を、子の木へ context で配る（描画は持たない）。 */
export function PhysicalInputProvider({ children }: { children: ReactNode }) {
  const routing = useSurfaceRouting();
  const { surfaceIds, ownerId, ownerIdRef, handlersRef } = routing;

  const profileRef = useRef<GamepadProfile | null>(null);
  // 直前に配送済みのステップ候補（useStepDetection.steps は新しいものが先頭）。
  const lastDeliveredRef = useRef<StepCandidate | null>(null);

  // --- モーダル表示中の抑止（M21-07 §4.1。`DES-005` §6.4.3 項目 4″） -----------
  //
  // ★**軸はこの 1 本だけである。** 供給元ごとの条件を作らないこと。
  // ★**判定そのものは `isAnyModalOpen()` を直接読む。** 前置き・モードのように ref へ写さない——
  //   写すと、写す効果が走るまでの間だけ古い値を読む隙ができる（モーダルが開いた直後に来た
  //   1 サンプルが裏へ抜ける形）。**ストアはモジュールレベルの計数であり、読み取りは
  //   ref と同じだけ安い。**
  // ★`useAnyModalOpen()` は**再描画の契機を得るためだけ**に購読する（下の遷移の効果が要る）。
  const modalOpen = useAnyModalOpen();

  const detection = useStepDetection();
  const {
    steps,
    pushResult: detectionPushResult,
    setProfile,
    reset,
    seedNow,
  } = detection;

  const merged = useMergedInput({
    detectionPushResult,
    seedNow,
    ownerIdRef,
    handlersRef,
    actionHandlersRef: routing.actionHandlersRef,
  });
  const { padResultRef, keyboardResultRef, lastSampleRef, leaveShortcut } = merged;

  const keyboardBindings = useKeyboardBindings();
  const { keyboardCapturing, setCapturing } = useKeyboardCapturing();

  // ★入力面が 1 つも無い間はループを回さない（M21-01 §4.1-2）。
  const enabled = surfaceIds.length > 0;

  /**
   * モーダルが開いた／閉じた瞬間の処置（M21-07 §4.3-3）。
   *
   * ★**開いた瞬間にだけ手当てが要る。閉じた瞬間には何もしない**——溜めていないため、
   *   流すものが無い（§4.3-1）。
   *
   * ★開いた瞬間にやること——
   *   1. **前置き状態から抜ける。** 前置きは「次に押すボタンが操作になる」保留状態であり、
   *      モーダルが開いている間に成立させるわけにはいかない。**放置すると `followUpDownRef` が
   *      古いまま残り、閉じた直後の後続ボタンが誤って操作として成立しうる。**
   *      ★これは §4.4-2 が言う「モードを意図せず失う」には当たらない——**前置きはもともと
   *        2 秒で自動解除される状態である**（`DES-005` §6.5 項目 7 の「時間経過」）。
   *   2. **判定層の押下状態を同期し、張ってある窓を閉じる**（`seedNow`）。
   *      ⇒ 開く前から進行中だった判定窓の保留ステップは破棄され、モーダルの裏で確定しない。
   *
   * ★**コマンド技入力モードからは強制的に出さない**（§4.4-2 の as-built）。
   *   「入る条件」と「出る条件」は別物であり、可用性の条件を出口へ掛けると利用者が意図せず
   *   モードを失う（playbook §4.4.1）。モーダルは一時的な状態であり、閉じれば元の作業に戻る。
   *   **モーダルの裏で方向列が溜まらないこと**は `handleSources` の抑止分岐が担う（§4.4-1）。
   */
  useEffect(() => {
    if (!modalOpen) return;
    leaveShortcut();
    const last = lastSampleRef.current;
    if (last !== null) seedNow(last);
  }, [modalOpen, leaveShortcut, seedNow]);

  const sources = useInputSources({
    enabled,
    keyboardCapturing,
    keyboardBindings,
    profileRef,
    padResultRef,
    keyboardResultRef,
    handleSources: merged.handleSources,
    dispatchAction: merged.dispatchAction,
  });

  useInputLifecycle({
    profile: sources.profile,
    profileRef,
    setProfile,
    status: sources.status,
    enabled,
    padResultRef,
    keyboardResultRef,
    reset,
    heldRef: merged.heldRef,
    setHeld: merged.setHeld,
    lastDeliveredRef,
    prefixDownRef: merged.prefixDownRef,
    lastSampleRef,
    leaveShortcut,
    setCommandModeActive: merged.setCommandModeActive,
    keyboardRegistered: keyboardBindings.registered,
    clearShortcutTimer: merged.clearShortcutTimer,
  });

  useStepDelivery({ ownerId, ownerIdRef, steps, lastDeliveredRef, handlersRef });

  const value = usePhysicalInputValue({
    ...sources,
    ...routing,
    held: merged.held,
    modalOpen,
    shortcutActive: merged.shortcutActive,
    commandMode: merged.commandMode,
    setCommandModeActive: merged.setCommandModeActive,
    keyboardBindings,
    keyboardCapturing,
    setCapturing,
  });

  return (
    <PhysicalInputContext.Provider value={value}>
      {children}
    </PhysicalInputContext.Provider>
  );
}
