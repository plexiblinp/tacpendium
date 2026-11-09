import { useState } from "react";

import {
  ALL_BASIC_FIELDS_SECTIONS,
  type BasicFieldsSection,
} from "../basicFieldsValue";
import { useFieldSequence } from "../useFieldSequence";

/**
 * 節の開閉(制御モード)と、描く節の絞り込み ・キーボードの順送りの結線を持つフック。
 * 開閉の state は呼び手の部品の寿命に従う。
 */
export function useBasicFieldsSections(
  sections: readonly BasicFieldsSection[] | undefined,
  onSequenceEnd: (() => void) | undefined,
) {
  // ★★M24-12(第 3 段): セクションの開閉を制御モードへ移した。
  //   ★理由は「畳まれたセクションへ移るときは開いてから移す」(§4.4.2)を満たすためである
  //     ——順送りが外から開けなければならない。既定は全展開(M15-05 の要件)のまま。
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    basic: true,
    customStates: true,
    oki: true,
    memo: true,
    links: true,
  });
  const sectionDef = (key: string) => ({
    key,
    open: openSections[key] ?? true,
    setOpen: (open: boolean) =>
      setOpenSections((prev) => ({ ...prev, [key]: open })),
  });
  // ★M44-03: 描く節だけを順送りに載せる(タブごとに別のインスタンスが順送りを持つ)。
  const shownSections = sections ?? ALL_BASIC_FIELDS_SECTIONS;
  const shows = (key: BasicFieldsSection) => shownSections.includes(key);
  const sequenceSections = ALL_BASIC_FIELDS_SECTIONS.filter(shows).map(
    sectionDef,
  );
  const { rootRef, onKeyDown } = useFieldSequence({
    sections: sequenceSections,
    // ★M48-02 追補②: 最後の欄より先へ ↓ ／ Enter で進んだら呼ぶ(タブの移動の群へ)。
    onEnd: onSequenceEnd,
  });

  return { openSections, setOpenSections, shows, rootRef, onKeyDown };
}
