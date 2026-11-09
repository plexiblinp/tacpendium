// 供給元の状態の変化（プロファイルの差し替え ・切断 ・入力面の消滅 ・割当の全消去 ・アンマウント）に
// 合わせて、判定層と合流層の途中状態を同期 ・破棄する効果。

import { useEffect } from "react";
import type { MutableRefObject } from "react";

import type { GamepadSample, StepCandidate } from "@/features/gamepad/stepDetection";
import type { GamepadProfile, NormalizeResult } from "@/features/gamepad/types";
import type { GamepadConnectionStatus } from "@/features/gamepad/useGamepadPolling";

import { EMPTY_HELD } from "./physicalInputTypes";
import type { HeldInput } from "./physicalInputTypes";

interface UseInputLifecycleParams {
  // ★ref は呼び手が `useRef` で作った同じ物を渡し続けること。本フックの `useCallback` ・効果は
  //   ref を依存配列に入れていない（ref の中身だけを読む）。描画ごとに別の物を渡すと古い方を掴む。
  profile: GamepadProfile | null;
  profileRef: MutableRefObject<GamepadProfile | null>;
  setProfile: (profile: GamepadProfile | null) => void;
  status: GamepadConnectionStatus;
  enabled: boolean;
  padResultRef: MutableRefObject<NormalizeResult | null>;
  keyboardResultRef: MutableRefObject<NormalizeResult | null>;
  reset: () => void;
  heldRef: MutableRefObject<HeldInput>;
  setHeld: (held: HeldInput) => void;
  lastDeliveredRef: MutableRefObject<StepCandidate | null>;
  prefixDownRef: MutableRefObject<boolean>;
  lastSampleRef: MutableRefObject<GamepadSample | null>;
  leaveShortcut: () => void;
  setCommandModeActive: (active: boolean) => void;
  keyboardRegistered: boolean;
  clearShortcutTimer: () => void;
}

/** 供給元の状態の変化に合わせた同期 ・破棄の効果を張る（★効果の順は意味を持つ。並べ替えない）。 */
export function useInputLifecycle({
  profile,
  profileRef,
  setProfile,
  status,
  enabled,
  padResultRef,
  keyboardResultRef,
  reset,
  heldRef,
  setHeld,
  lastDeliveredRef,
  prefixDownRef,
  lastSampleRef,
  leaveShortcut,
  setCommandModeActive,
  keyboardRegistered,
  clearShortcutTimer,
}: UseInputLifecycleParams): void {
  useEffect(() => {
    profileRef.current = profile;
    setProfile(profile);
  }, [profile, setProfile]);

  // 切断・入力面の消滅で判定の途中状態と点灯を捨てる。
  useEffect(() => {
    if (status === "connected" && enabled) return;
    // ★Gamepad の最新の正規化結果を捨てる（M21-05）。捨てないと、切断した時点で押されていた
    //   ボタンが合流に残り続け、**以後キーボードで入力するたびに幽霊の同時押しが混ざる**。
    padResultRef.current = null;
    // ★入力面が消えたときはキーボード側も捨てる。押されたままのキーが次のマウントへ持ち越されない。
    if (!enabled) keyboardResultRef.current = null;
    reset();
    heldRef.current = EMPTY_HELD;
    setHeld(EMPTY_HELD);
    lastDeliveredRef.current = null;
    // ★前置きの途中状態も捨てる。切断したまま前置き中が残ると、再接続後の最初の入力が
    //   操作として吸われる。
    prefixDownRef.current = false;
    // ★観測済みサンプルも捨ててから抜ける。捨てないと `leaveShortcut` の同期が、
    //   直前に `reset()` で作り直した空の判定状態へ**切断前の古い押下状態**を種付けする。
    lastSampleRef.current = null;
    leaveShortcut();
    // ★コマンド技入力モードも捨てる（M21-06）。切断・入力面の消滅をまたいでモードが
    //   残ると、再接続後の最初の方向入力がステップにならず「入力が効かない」ように見える。
    //   ★`lastSampleRef` を捨てたあとに呼ぶ——`setCommandModeActive` は抜けるときに
    //     `seedNow` を撃つため、古い押下状態を種付けさせない（前置きと同じ順序）。
    setCommandModeActive(false);
  }, [status, enabled, reset, leaveShortcut, setCommandModeActive]);

  // ★キーボードの割当が無くなったら、最後の正規化結果も捨てる（`padResultRef` と対称にする）。
  //   捨てないと、「すべて消す」で全消去したあとも解決済みの結果が合流に残り続ける
  //   （以後キーイベントが来ないため更新されない）。残るのは中立方向だけで実害は観測できないが、
  //   片側だけ破棄する非対称を残さない（レビュー指摘 低-3）。
  useEffect(() => {
    if (keyboardRegistered) return;
    keyboardResultRef.current = null;
  }, [keyboardRegistered]);

  // アンマウント時にタイマーを落とす。
  useEffect(() => clearShortcutTimer, [clearShortcutTimer]);
}
