import type { ReactNode } from "react";

import { FieldRequirementBadge } from "@/components/FieldRequirementBadge";
import { Label } from "@/components/ui/label";
import type { FieldRequirement } from "@/constants/field-requirement";

import type { BasicInfoFieldId } from "../basicInfoFields";

// ★★M24-12: 1 カラム縦積みの 1 行。ラベルを左・入力を右に置いて「横長にして縦に積む」
//   (開発者逐語＝「横を広げて縦に並べる」・D-577)。
//
// ★M16-06 の「セルを h-full で伸ばし入力欄を mt-auto で下端へ寄せる」は、2 カラム
//   グリッドで長ラベルが折り返したときに隣接セルと入力欄がズレるのを防ぐ工夫だった。
//   ⇒ 1 カラムでは隣接セルが無いためズレようが無く、不要になったので外した。
//
// ★sm 未満では縦に積む(ラベルが上・入力が下)。狭い幅で 150px のラベル列を固定すると
//   入力欄が潰れるためである。★これは「幅で役割が変わる」形ではない——出る情報も
//   操作も同じで、折り返し方だけが変わる。
export function Field({
  label,
  children,
  openOnArrival,
  requirement,
  topic,
  stacked,
  fieldKey,
  error,
}: {
  label: string;
  children: ReactNode;
  /**
   * ★★M27-02b: 必須 / 任意 / 未検証 の 3 状態。**印を出す経路はここ 1 本だけである**
   *   ——欄ごとに違う見せ方をしないため(M27-overview §3 M27-02「1 つの規則を 3 か所へ通す」)。
   * ★`optional` は描かれない(FieldRequirementBadge が null を返す)。
   *   任意 13 欄すべてに印を付けると読めなくなるためで、規則は節先頭の凡例が示す。
   */
  requirement?: FieldRequirement;
  /** 印の data-testid 用の識別子(例 "damage")。requirement を渡すときに添える。 */
  topic?: string;
  /**
   * ★★M24-12(§4.11・D-582): 順送りで**到達したときだけ**中身を開く欄か。
   *
   * ★開発者の逐語＝「メモ以外だとタグで一回停止した。フォーカスがあった時に、
   *   クリックしたのと同じものを出してほしい。」
   * ★★「フォーカスしただけで開く」は採らない——`Tab` で素通りするときも毎回
   *   開いて煩いためである(指示書 §4.11)。
   * ★実際に開くのは `useFieldSequence` 側で、**中の要素をクリックする**。
   *   ⇒ 開いた後の操作がクリック時と完全に同一になる(同じ経路を通るため)。
   */
  openOnArrival?: boolean;
  /**
   * ★M56-05: ラベルを入力の上に置く(どの幅でも)。その場の編集で数値 4 欄を 1 行に並べるときに使う。
   *   省略時は今の形(sm 以上でラベル左 ・入力右)。
   */
  stacked?: boolean;
  /**
   * ★M58-02(§4.4): 欄の目印(`data-field`)。基本情報の欄は `COMBO_BASIC_INFO_FIELD_ORDER` と同じ語を渡す
   *   (型＝basicInfoFields.ts の BasicInfoFieldId。綴りの誤りは型検査で止まる)。順の突き合わせのテストがラベルの文字ではなく目印の並びで順を見るため。
   *   ★見た目 ・振る舞いは変えない。省略時は属性を付けない。
   */
  fieldKey?: BasicInfoFieldId;
  /**
   * ★M65-01(VAL-C27): 欄の誤り(在るときだけ、入力の下に赤い 1 行で出す)。
   *   ★省略時は何も描かない(DOM を変えない＝常設の golden を動かさない)。
   */
  error?: string;
}) {
  return (
    <div
      // ★★M24-12(第 3 段): 順送りの停止点。1 欄 = 1 停止。
      //   ★停止点の一覧は DOM から採る(この属性を数える)。手書きの配列を持たない——
      //     キャラ固有状態や仮登録トグルは条件付きで描かれるため、配列にすると
      //     必ず実物とずれる。
      data-seq-stop=""
      data-field={fieldKey}
      data-seq-open-on-arrival={openOnArrival ? "" : undefined}
      // ★★ハイライト。入力中の項目の背景を横長に薄い水色で出す(D-577)。
      //   ★state ではなく focus-within で描く。⇒ 「ハイライトも一緒に移る」が
      //     フォーカスの移動そのもので満たされ、位置を二重に持たなくて済む。
      //     クリックで直接触ったときも同じように光る(編集モードで順送りを
      //     強制しない＝§4.4.1 とも噛み合う)。
      className={
        stacked
          ? "flex flex-col gap-1 rounded-md px-2 py-1.5 focus-within:bg-info-subtle"
          : "flex flex-col gap-1 rounded-md px-2 py-1.5 focus-within:bg-info-subtle sm:grid sm:grid-cols-[minmax(9rem,14rem)_1fr] sm:items-center sm:gap-3"
      }
    >
      <Label className="text-xs text-muted-foreground">
        {label}
        {requirement && topic ? (
          <FieldRequirementBadge requirement={requirement} topic={topic} />
        ) : null}
      </Label>
      <div className="min-w-0">
        {children}
        {error ? (
          <p
            className="mt-1 text-xs text-destructive"
            role="alert"
            data-testid={`combo-editor-field-error-${fieldKey ?? "unknown"}`}
          >
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
