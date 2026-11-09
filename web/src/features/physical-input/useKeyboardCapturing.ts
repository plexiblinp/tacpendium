// キーボードの登録中（登録ダイアログを開いている間）の申告を、面ごとの id で集める。

import { useCallback, useRef, useState } from "react";

/** 登録中の申告を集め、1 つでも残っていれば `keyboardCapturing` を true にする。 */
export function useKeyboardCapturing() {
  // ★登録ダイアログを開いている間は通常のキーボード入力を止める（`capturing` の注記を参照）。
  //   ★申告は面ごとの id で行う。単一 boolean だと、後からマウントされた面が
  //     「開いていない」を書き込んで、登録中のダイアログの抑止を解いてしまう。
  const capturingIdsRef = useRef<Set<string>>(new Set());
  const [keyboardCapturing, setKeyboardCapturing] = useState(false);

  const setCapturing = useCallback((id: string, capturing: boolean) => {
    const ids = capturingIdsRef.current;
    if (capturing) ids.add(id);
    else ids.delete(id);
    // 1 つでも申告が残っていれば止める。
    setKeyboardCapturing(ids.size > 0);
  }, []);

  return { keyboardCapturing, setCapturing };
}
