import { useEffect, useRef, type ReactNode } from "react";

// ★★M58-02: レシピの入力面の 2 段(幅 1024＝`lg` 以上で 左＝盤 ／ 右＝ステップの一覧。それ未満は今の縦)。
//   ★コンボの登録 ・編集(RecipeBuilder の `"panel"`)とセットプレイの登録 ・編集(SetupRecipeEditor の
//     `layout="split"`)が同じ本部品を通る ⇒ 2 つの画面で 2 段の形が別々に育たない(指示書 §4.1)。
//   ★一覧のその場の編集(RecipeBuilder の `"dialog"`)は本部品を通らない(M56-06 の形のまま＝§1.3)。
//   ★幅の分岐は CSS(`lg:`)だけで行う。⇒ 1024 未満の DOM の順は「盤 → 一覧」で今と同じ。
//     ★`hidden lg:block` の形は使わない(常設の golden が `hidden` クラスを隠し要素として扱う)。

/**
 * 左右の幅の比(開発者の決定 2026-11-17＝3:2。確定は手動確認 (a) で実物を見て行う)。
 * ★変えるときはここ 1 か所(Tailwind はクラス名を静的に拾うため、文字列のまま持つ)。
 */
export const RECIPE_SPLIT_GRID_CLASS = "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]";

interface Props {
  /** 左の段＝置き換えの帯 ・上限の知らせ ・仮想コントローラ ・全技一覧。 */
  board: ReactNode;
  /** 右の段＝補足ボタンの説明 ・固定の手の説明 ・ステップの一覧(空の文を含む)。 */
  steps: ReactNode;
  /** いまの手数。★増えたときだけ右の段を末尾へ送る(並べ替え ・削除では送らない)。 */
  stepCount: number;
}

export function RecipeSplitLayout({ board, steps, stepCount }: Props) {
  const stepsRef = useRef<HTMLDivElement>(null);
  const prevCount = useRef(stepCount);

  // ★★§9.4-2(開発者の決定＝推しどおり): 技を足したら最後の行が見える位置へ送る。
  //   ★動かすのは右の段の中のスクロールだけ(ページは動かさない)。段がスクロールしない幅
  //     (`lg` 未満＝段に高さの上限が無い)では scrollHeight と clientHeight が等しく、何も起きない。
  useEffect(() => {
    // ★0 → N は「足した」ではなく読み込み(セットプレイの編集は手を空で始めて、読み込んだ後に入れる
    //   ＝useSetupEditorForm)。⇒ 送らない(開いたときは先頭から見せる。M58-02 レビュー 中-1)。
    //   ★0 → 1 を足したときも送らないが、1 手で段が溢れることは無いので失うものは無い。
    const grew = prevCount.current > 0 && stepCount > prevCount.current;
    prevCount.current = stepCount;
    const el = stepsRef.current;
    if (grew && el) el.scrollTop = el.scrollHeight;
  }, [stepCount]);

  return (
    <div
      className={`space-y-3 lg:grid lg:items-start lg:gap-4 lg:space-y-0 ${RECIPE_SPLIT_GRID_CLASS}`}
      data-testid="recipe-split-layout"
    >
      <div className="min-w-0 space-y-3" data-testid="recipe-split-board">
        {board}
      </div>
      {/*
        ★§9.4-2: 右の段は画面の上に張り付かせ(sticky)、画面より長いときは段の中でスクロールする。
          ★`top-10` はコンボの画面のレシピの流れの 1 行(sticky ・約 26px)の下に置くため。
            ⇒ 1 行が段の頭に被らない(m37-02 の「操作中も 1 行が見える」を壊さない)。
      */}
      <div
        ref={stepsRef}
        className="min-w-0 space-y-3 lg:sticky lg:top-10 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:overscroll-contain"
        data-testid="recipe-split-steps"
      >
        {steps}
      </div>
    </div>
  );
}
