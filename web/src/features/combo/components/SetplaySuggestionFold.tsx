// コンボ詳細の自動提案(DES-005 §5.6 項目 12)を開閉できる形で包む(M58-01 §4.3)。
//
// ★★【2026-11-17・開発者の要望(手動確認の後)】初めから開いて始まる形へ改めた。
//   旧「見出しだけにして畳み、閉じて始まる」(指示書 §4.3)は失効。開閉のボタンは残し、閉じることはできる。
//
// ★★畳むのはページの側である。SetplaySuggestionSection の中は 1 行も変えていない
//   (計算 ・中断 ・採用の動きと、golden〔SetplaySuggestionSection.golden.test.tsx〕は差 0)。
// ★★開いたときだけ部品をマウントし、閉じたら外す。
//   ⇒ 計算中に閉じると、画面を離れたときと同じ経路で取得が取り消される(CHANGE-253)。
//   ⇒ 制約の告知の「初回のみ自動表示」は、最初に開いたときに起きる(既読のキー setplay-notice-seen-v1 は今のまま)。
// ★★開いた状態は覚えない(ページを開くたびに開いて始まる。閉じても次に開いたときは開いている。新しいストレージのキーを作らない)。
// ★ボタンは 1 つの要素のまま文言だけ替える(押した後にフォーカスが失われないため)。
//   開いた後は部品自身の見出し(h2「セットプレイ自動提案」)が下に出るので、ボタンは「閉じる」の語になる。

import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

export default function SetplaySuggestionFold({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  // ★2026-11-17: 初めから開く(開発者の要望)。閉じて始める形へ戻すときはここを false にする。
  const [open, setOpen] = useState(true);
  const bodyId = useId();
  return (
    <div data-testid="setplay-fold" data-open={open ? "true" : "false"}>
      <button
        type="button"
        aria-expanded={open}
        // ★指す先は開いたときだけマウントされる。⇒ 閉じている間は付けない(存在しない id を指さない)。
        aria-controls={open ? bodyId : undefined}
        onClick={() => setOpen((v) => !v)}
        data-testid="setplay-section-toggle"
        className={cn(
          "text-left",
          open
            ? "mb-1 ml-auto block text-xs text-info hover:underline"
            : "w-full rounded-lg border border-border bg-card p-4 text-lg font-semibold hover:bg-muted/40",
        )}
      >
        {open ? `▾ ${t("comboDetail.suggestion.close")}` : `▸ ${t("setplay.heading")}`}
      </button>
      {open && <div id={bodyId}>{children}</div>}
    </div>
  );
}
