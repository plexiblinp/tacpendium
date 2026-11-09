// タブのパネルの中で、フォーカスを置く先を探す(タブの移動の群が使う)。
// ★M48-02 追補: タブの「一番上の項目」。順送りの停止点(data-seq-stop)があればその先頭、
//   無ければ(レシピタブ等)パネル内で最初にフォーカスを受けられる要素。
//   ★選択子は useFieldSequence の focusableIn と同じ(同じ「フォーカスを受ける要素」の定義)。
const FOCUSABLE_SELECTOR =
  'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]):not([tabindex="-1"]), [tabindex="0"]';

export function firstItemInPanel(panel: HTMLElement): HTMLElement | null {
  for (const stop of Array.from(panel.querySelectorAll("[data-seq-stop]"))) {
    const el = stop.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    if (el) return el;
  }
  return panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
}

// ★M48-02 追補②: タブの「最後の欄」(群の ↑ で戻る先)。順送りの停止点の最後から探す。
export function lastItemInPanel(panel: HTMLElement): HTMLElement | null {
  const stops = Array.from(panel.querySelectorAll("[data-seq-stop]")).reverse();
  for (const stop of stops) {
    const el = stop.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    if (el) return el;
  }
  return null;
}
