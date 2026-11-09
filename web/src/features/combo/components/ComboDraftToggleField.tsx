import { useTranslation } from "react-i18next";

import { Switch } from "@/components/ui/switch";
import type { Translate } from "@/lib/translate";

interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /**
   * コンパクト表示。保存ボタンの行(キャンセル・保存の隣)に置く用途
   * (M15-05 追補で最上部のキャンセル導線の隣に置いた。M48-02 で保存ボタンの行へ移した)。
   * fieldset の枠・見出しを省き、Switch + 短ラベルのみをインライン表示する。
   */
  inline?: boolean;
}

/**
 * 仮登録(is_draft)トグルの描画コンポーネント。
 *
 * 配置は時期で変わってきた(M12-02: 新規は最上部・編集は基本情報の末尾 → M24-12: 両方とも最上部
 * → M48-02: 両方とも保存ボタンの行・inline)ため、描画位置に依存しない純粋な表示コンポーネント
 * として切り出している(M12-02 / C-15)。トグルは仮想コントローラのラッシュ版と同じ
 * shadcn Switch に統一(M15-05 追補)。
 */
/**
 * ★★仮登録トグルのラベル(**唯一の正典**)。
 *
 * ★★M24-12(§4.10.2・D-582): **inline 版と非 inline 版で同じ文字列を使う。**
 *   ★以前は inline 版が「仮登録」の 2 文字だけで、機能の意味が読めなかった
 *     (開発者の実機確認 2026-08-29)。
 *   ★★同じ機能に 2 つの呼び名を持たせない——先例＝`M24-04` の followup
 *     `opponent-stance-vocabulary-split`(同じ列挙値に「どちらでも可」と「不問」の
 *     2 つの呼び名ができた)。**⇒ 今から同じ型の欠陥を作らない。**
 *
 * ★「重複コンボの登録等」は事実に合っている——`VAL-C02`(重複判定)は仮登録では
 *   走らない(`DES-006` §2.2)。
 *
 * ★★2026-08-29・`M24-13`/`CHANGE-139`: 括弧の中から「レシピ未入力」を落とした。
 *   ★仮登録でもレシピのステップ 1 本以上が要るようになったため、事実でなくなった
 *   ——`VAL-C09` を仮登録へ適用した。**同じ画面の下で保存ボタンが `disabled` になり
 *   「レシピを 1 つ以上入力してください(仮登録でも必要です)。」と出るため、
 *   残すと画面が上下で正反対のことを言う状態になっていた。**
 * ★`DES-006` §2.2 の「VAL-C01〜C11 のうち D01〜D03 以外は全て適用しない」は、
 *   `CHANGE-139` が例外を 1 件立てた文である。⇒ 根拠として引くのは `VAL-C02` の
 *   ぶんだけにしてある。
 */
// ★M51-02a: 語は locale(comboEditor.draftToggle.*)へ移した。**正典は locale の 1 つである**——
//   ラベル(label)は主ラベル(head)と補足(note)を組み立てて作るため、inline 版(head と
//   noteWrapped の 2 行)と非 inline 版(label の 1 行)で語が割れない。並べ方(括弧・空白)は
//   言語ごとに label / noteWrapped が決める。
/** 仮登録トグルのラベル(唯一の正典)。★inline 版と非 inline 版で同じ語を見せる。 */
export function draftToggleLabel(t: Translate): string {
  return t("comboEditor.draftToggle.label", {
    head: t("comboEditor.draftToggle.head"),
    note: t("comboEditor.draftToggle.note"),
  });
}

export function ComboDraftToggleField({ checked, onChange, inline }: Props) {
  const { t } = useTranslation();
  const label = draftToggleLabel(t);
  const toggle = (
    <Switch
      data-testid="combo-editor-draft-checkbox"
      checked={checked}
      onCheckedChange={(c) => onChange(c === true)}
      aria-label={label}
      // M50-03(D-1268): オンの色を仮登録の印と同じ琥珀(provisional)にする(試し。開発者が手動確認で採否を決める)。
      //   ★components/ui/switch.tsx と他のスイッチは変えない。オフ ・つまみ ・フォーカスの輪は既定のまま。
      //   ★Switch の既定 data-[state=checked]:bg-primary は cn(twMerge)が上書きする。
      className="data-[state=checked]:bg-provisional"
    />
  );

  if (inline) {
    // ★★M24-12(§9.2 で委任・選んだ形を報告する): 1 行には収まらないため
    //   (★当時は最上部。M48-02 から保存ボタンの行)、
    //   **主ラベルと補足を 2 行に分けて出す**。★文字列は上の正典を組み替えているだけで、
    //   非 inline 版と同じものを見せている(語を足しても減らしてもいない)。
    return (
      <label className="flex items-center gap-2 text-sm text-foreground">
        {toggle}
        <span className="leading-tight">
          {t("comboEditor.draftToggle.head")}
          <span className="block text-xs text-muted-foreground">
            {t("comboEditor.draftToggle.noteWrapped", {
              note: t("comboEditor.draftToggle.note"),
            })}
          </span>
        </span>
      </label>
    );
  }

  return (
    <fieldset className="rounded-lg border border-input p-3">
      <legend className="px-2 text-sm font-semibold">
        {t("comboEditor.draftToggle.legend")}
      </legend>
      <label className="flex items-center gap-2 text-sm">
        {toggle}
        {label}
      </label>
    </fieldset>
  );
}
