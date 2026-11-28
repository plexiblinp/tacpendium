// コンボの登録 ・編集のフォームの「出口」(保存 ・キャンセル等の後に何をするか)。
//
// ★★M56-01(指示書 §1.2-1 ・§9.4-2 で開発者が (b) を選んだ): 呼び手が差し替えられるのは
//   「この入口は画面を移らない」という印 1 つと、保存 ・キャンセルの 2 つの callback だけである。
//   ⇒ 競合の［読み込み直す］のような細部は呼び手に持たせない。
// ★省略したとき(`{ kind: "page" }`)は今の動き＝専用画面(`/combos/new` ・`/combos/:id/edit`)の振る舞い。
//
// | 出来事 | page(既定) | inline |
// |---|---|---|
// | 保存が済んだ(警告ありなら確認の［進む］の後) | 行き先へ移る(`leaveAfterSaveTo`) | `onSaved` |
// | 保存は済んだが紐付け ・採用が落ちた / 本登録への昇格 | 詳細へ移る | `onSaved`(★M56-05 から inline の編集には昇格の口が無い＝下の注記) |
// | ゴミ箱の同じものを復元した | 詳細へ移る(`navigate`) | `onSaved` |
// | キャンセル | 戻り先か履歴を戻る(確認を挟む) | `onCancel` |
// | 競合(404)の［一覧へ］ | `/combos` へ移る | `onCancel` |
// | 競合の［読み込み直す］ | 画面ごと読み込み直す | **同じ**(DES-005 §5.7 規則 8。開発者の決定 2026-11-11) |
// | 警告の確認の［留まる］(保存は済んでいる) | 何も呼ばない(画面に留まる) | `onSaved(saved, { keepOpen: true })` |
// | 入力が保存していない状態になった ・戻った | (離脱ガードだけが見る) | `onDirtyChange`(渡したときだけ) |
//
// ★★M56-02(開発者の決定 2026-11-14＝［留まる］は「行を開いたまま張り替える」): inline の［留まる］でも
//   保存は済んでいるため、必ず呼び手へ伝える(旧＝何も呼ばず、識別キーを変えた保存の後に古い id のまま
//   再保存して 2 件目 ・409 になる穴があった)。呼び手(コンボ一覧)は行を開いたまま、保存の後の行
//   (id が変わったら新しい行)でフォームを開き直す。⇒ 送る版 ・id は応答のものになる(DES-005 §5.7 規則 10)。
// ★★M56-05: inline の編集(コンボ一覧のその場の編集)は最小の項目の形であり、本登録への昇格 ・仮登録のトグルを出さない
//   (決定 A＝専用画面で直す)。⇒ 表の「本登録への昇格」の inline の列(`onSaved`)は、いま本番では通らない
//   (出口の表としては残す＝inline の昇格の口を将来足したときの行き先)。
// ★警告の確認の文言は inline では「フォームを閉じる ／ フォームに留まる」(M56-02)。
//   競合(404)の［一覧へ］の文言は今のまま(押すと onCancel＝一覧の中で行を閉じる)。
import type { QuickCreateCarry } from "./quickCreateCarry";
import type { Combo, ComboDetail } from "./types";

/** 保存の後に呼び手へ渡すときの、何を経て保存できたか。 */
export type ComboEditorSavedVia = "save" | "partialFailure" | "promote" | "restore";

/** 保存(または復元)が済んだときに `onSaved` が受け取るもの。 */
export interface ComboEditorSaved {
  /** 保存 ・復元の後の行の id(識別キーを変えた PUT では新しい id)。 */
  comboId: number;
  /** 応答の行。復元の応答が本文を持たないときだけ null。 */
  combo: Combo | ComboDetail | null;
  /** 識別キーを変えた保存(PUT)で行の id が変わったときの、元の id。変わらなければ null。 */
  replacedFromId: number | null;
  via: ComboEditorSavedVia;
}

/** フォームの出口。省略時は `{ kind: "page" }`(今の動き)。 */
export type ComboEditorExit =
  | { kind: "page" }
  | {
      kind: "inline";
      onSaved: (saved: ComboEditorSaved, options?: ComboEditorSavedOptions) => void;
      onCancel: () => void;
      /**
       * ★M56-02: 保存していない変更があるか(離脱ガードと同じ判定)が変わったら呼ぶ。
       *   呼び手(コンボ一覧)は、同じ画面の中の切り替え(別の行 ・絞り込み ・ページ等)の前に確かめるために使う。
       */
      onDirtyChange?: (dirty: boolean) => void;
      /**
       * ★M56-05: ［全部の項目を編集］(専用の編集画面へ)。呼び手(コンボ一覧)が直しかけの確かめを通してから移る。
       *   渡さなければボタンを出さない。
       * ★★M59-01: 簡易登録(inline の新規)の［詳細登録］は、直しかけのとき面の値(`carry`)を渡す
       *   (呼び手は確かめずに、遷移の state に入れて専用の新規登録画面へ移る)。未編集 ・編集の面では渡さない。
       */
      onOpenFullEditor?: (carry?: QuickCreateCarry) => void;
    };

/** `onSaved` の 2 つ目の引数(M56-02)。 */
export interface ComboEditorSavedOptions {
  /** 警告の確認で［留まる］を選んだ(呼び手はフォームを閉じずに、保存の後の行で開き直す)。 */
  keepOpen?: boolean;
}

/** 既定の出口(専用画面)。 */
export const PAGE_EXIT: ComboEditorExit = { kind: "page" };

/** 保存の結果から `onSaved` へ渡す値を作る。 */
export function toComboEditorSaved(
  initial: ComboDetail | undefined,
  mode: "new" | "edit" | "copy",
  comboId: number,
  combo: Combo | ComboDetail | null,
  via: ComboEditorSavedVia,
): ComboEditorSaved {
  const replacedFromId =
    mode === "edit" && initial?.id != null && initial.id !== comboId ? initial.id : null;
  return { comboId, combo, replacedFromId, via };
}
