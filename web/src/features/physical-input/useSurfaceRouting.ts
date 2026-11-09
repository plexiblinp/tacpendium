// 受け手の調停（入力面の登録 ・受け手の決め方 ・受け取り口の登録）。
//
// ★受け手は 1 面だけであり、確定した候補も操作も、ここで決めた 1 面へだけ配送する
//   （配送するのは呼び手の側。本フックは「誰が受け手か」と受け取り口を持つだけ）。

import { useCallback, useRef, useState } from "react";

import type {
  PhysicalInputActionHandler,
  StepCandidateHandler,
} from "./physicalInputTypes";

/** 入力面の登録と受け手の調停を持つ。 */
export function useSurfaceRouting() {
  const [surfaceIds, setSurfaceIds] = useState<string[]>([]);
  const [ownerId, setOwnerId] = useState<string | null>(null);

  const handlersRef = useRef<Map<string, StepCandidateHandler>>(new Map());
  const actionHandlersRef = useRef<Map<string, PhysicalInputActionHandler>>(new Map());
  const ownerIdRef = useRef<string | null>(null);

  // ★登録中の面を ref にも持つ。setState の updater は純粋でなければならず
  //   （StrictMode では二重に呼ばれる）、updater の内側から別の setState を呼べないため。
  const surfaceIdsRef = useRef<string[]>([]);

  const registerSurface = useCallback((id: string) => {
    if (!surfaceIdsRef.current.includes(id)) {
      surfaceIdsRef.current = [...surfaceIdsRef.current, id];
      setSurfaceIds(surfaceIdsRef.current);
    }
    // ★最初に現れた面を既定の受け手にする。以後は「最後に触った面」で移る。
    setOwnerId((prev) => prev ?? id);
  }, []);

  const unregisterSurface = useCallback((id: string) => {
    handlersRef.current.delete(id);
    actionHandlersRef.current.delete(id);
    const next = surfaceIdsRef.current.filter((s) => s !== id);
    surfaceIdsRef.current = next;
    setSurfaceIds(next);
    // ★受け手が消えたら残っている面の先頭へ移す。updater の外で決める。
    setOwnerId((owner) => (owner === id ? (next[0] ?? null) : owner));
  }, []);

  const claimSurface = useCallback((id: string) => {
    setOwnerId((prev) => (prev === id ? prev : id));
  }, []);

  const setStepHandler = useCallback(
    (id: string, handler: StepCandidateHandler | null) => {
      if (handler === null) handlersRef.current.delete(id);
      else handlersRef.current.set(id, handler);
    },
    [],
  );

  const setActionHandler = useCallback(
    (id: string, handler: PhysicalInputActionHandler | null) => {
      if (handler === null) actionHandlersRef.current.delete(id);
      else actionHandlersRef.current.set(id, handler);
    },
    [],
  );

  return {
    surfaceIds,
    ownerId,
    ownerIdRef,
    handlersRef,
    actionHandlersRef,
    registerSurface,
    unregisterSurface,
    claimSurface,
    setStepHandler,
    setActionHandler,
  };
}
