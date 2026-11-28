import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useInlineComboEdit } from "./useInlineComboEdit";

// M56-02 レビュー 高-2: 保存の後の札の判定は、保存が届いた時点を起点にし、そこで一覧を取り直す。
// ★警告の確認を経た保存では、`onSaved` が届く前に保存の無効化による取り直しが済んでいる
//   (利用者がダイアログを読んでいる間)。⇒ 届いた時点の取得時刻を起点にすると、それより新しい取得が
//   来ず、札もフォーカスも出ない。一覧のテスト(偽のフォーム)ではこの時間差を作りにくいため、
//   フックの単位で「届いた時点で取り直す ・その結果を待つ」ことを固定する。

type Props = Parameters<typeof useInlineComboEdit>[0];

function setup(initial: Partial<Props> = {}) {
  const refetchList = vi.fn();
  const props: Props = {
    listKey: "k",
    dataUpdatedAt: 1000,
    isFetching: false,
    isError: false,
    pageIds: [1, 2, 3],
    refetchList,
    ...initial,
  };
  const hook = renderHook((p: Props) => useInlineComboEdit(p), { initialProps: props });
  return { ...hook, props, refetchList };
}

const saved = (comboId: number) => ({ comboId, combo: null, replacedFromId: null, via: "save" as const });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useInlineComboEdit の保存の後(レビュー 高-2)", () => {
  it("取り直しが済んだ後に届いた保存でも、届いた時点で一覧を取り直し、その結果で札を決める", () => {
    // 一覧の取り直しは時刻 1000 に済んでいる。保存はその後(時刻 5000)に届く。
    vi.spyOn(Date, "now").mockReturnValue(5000);
    const { result, rerender, props, refetchList } = setup();
    act(() => result.current.toggleRow(2));
    act(() => result.current.handleSaved(saved(2)));

    expect(refetchList).toHaveBeenCalledTimes(1);
    // 取り直しの結果がまだ来ていない ⇒ 判定しない(古い取得で決めない)。
    expect(result.current.savedNotice?.status).toBe("pending");
    rerender({ ...props, isFetching: true });
    expect(result.current.savedNotice?.status).toBe("pending");
    // 取り直しが済んだ(時刻 5100)⇒ 今のページに在るので行に札。
    rerender({ ...props, isFetching: false, dataUpdatedAt: 5100 });
    expect(result.current.savedNotice).toMatchObject({ comboId: 2, status: "onPage" });
    expect(result.current.editingId).toBeNull();
  });

  it("［留まる］(keepOpen)でも取り直し、新しい id が今のページから外れたらフォームを閉じて一覧の上に札", () => {
    vi.spyOn(Date, "now").mockReturnValue(5000);
    const { result, rerender, props, refetchList } = setup();
    act(() => result.current.toggleRow(2));
    act(() =>
      result.current.handleSaved({ ...saved(99), replacedFromId: 2 }, { keepOpen: true }),
    );
    expect(refetchList).toHaveBeenCalledTimes(1);
    expect(result.current.editingId).toBe(99);
    rerender({ ...props, dataUpdatedAt: 5100, pageIds: [1, 3] });
    expect(result.current.savedNotice).toMatchObject({ comboId: 99, status: "offPage" });
    expect(result.current.editingId).toBeNull();
  });

  it("取り直しが失敗したら札は出さない(レビュー 低-3)", () => {
    vi.spyOn(Date, "now").mockReturnValue(5000);
    const { result, rerender, props } = setup();
    act(() => result.current.toggleRow(2));
    act(() => result.current.handleSaved(saved(2)));
    rerender({ ...props, isError: true });
    expect(result.current.savedNotice).toBeNull();
  });
});

// M56-03: 簡易登録(表の先頭の登録の面)。★取り直しを待つ判定は行の編集と同じ仕組みを通す(E-959)。
//   ここでは「登録の面の保存でも、届いた時点で取り直し、その結果で札を決める」・「面は 1 つ」・「［続けて登録］」を固定する。
describe("useInlineComboEdit の簡易登録(M56-03)", () => {
  it("登録の面の保存: 面を閉じ、届いた時点で取り直し、取り直しが済んでから新しい行の札 ・［続けて登録］", () => {
    vi.spyOn(Date, "now").mockReturnValue(5000);
    const { result, rerender, props, refetchList } = setup();
    act(() => result.current.openCreate());
    expect(result.current.creating).toBe(true);
    act(() => result.current.handleSaved(saved(77)));

    expect(result.current.creating).toBe(false);
    expect(result.current.continueOffer).toBe(true);
    expect(refetchList).toHaveBeenCalledTimes(1);
    // 古い取得(1000)では決めない。
    expect(result.current.savedNotice).toMatchObject({ comboId: 77, status: "pending", created: true });
    rerender({ ...props, isFetching: true });
    expect(result.current.savedNotice?.status).toBe("pending");
    rerender({ ...props, isFetching: false, dataUpdatedAt: 5100, pageIds: [77, 1, 2] });
    expect(result.current.savedNotice).toMatchObject({ comboId: 77, status: "onPage", created: true });
  });

  it("登録の面の保存で新しい行が今のページに無ければ、ページの外の札(§9.4-4 の決定＝ページは移らない)", () => {
    vi.spyOn(Date, "now").mockReturnValue(5000);
    const { result, rerender, props } = setup();
    act(() => result.current.openCreate());
    act(() => result.current.handleSaved(saved(77)));
    rerender({ ...props, dataUpdatedAt: 5100, pageIds: [1, 2, 3] });
    expect(result.current.savedNotice).toMatchObject({ comboId: 77, status: "offPage", created: true });
    expect(result.current.continueOffer).toBe(true);
  });

  it("登録の面の保存の後の取り直しが失敗したら札は出さない(［続けて登録］は出す)", () => {
    vi.spyOn(Date, "now").mockReturnValue(5000);
    const { result, rerender, props } = setup();
    act(() => result.current.openCreate());
    act(() => result.current.handleSaved(saved(77)));
    rerender({ ...props, isError: true });
    expect(result.current.savedNotice).toBeNull();
    expect(result.current.continueOffer).toBe(true);
  });

  it("警告の確認の［留まる］(keepOpen)で届いたら、作った行を編集の面で開き直す(登録の面は閉じる)", () => {
    vi.spyOn(Date, "now").mockReturnValue(5000);
    const { result } = setup();
    act(() => result.current.openCreate());
    act(() => result.current.handleSaved(saved(77), { keepOpen: true }));
    expect(result.current.creating).toBe(false);
    expect(result.current.editingId).toBe(77);
    expect(result.current.continueOffer).toBe(false);
  });

  it("［留まる］で作った行がページの外なら、面を閉じて番号つきの札 ・［続けて登録］(レビュー 低-2)", () => {
    vi.spyOn(Date, "now").mockReturnValue(5000);
    const { result, rerender, props } = setup();
    act(() => result.current.openCreate());
    act(() => result.current.handleSaved(saved(77), { keepOpen: true }));
    rerender({ ...props, dataUpdatedAt: 5100, pageIds: [1, 2, 3] });
    expect(result.current.editingId).toBeNull();
    expect(result.current.savedNotice).toMatchObject({ comboId: 77, status: "offPage", created: true });
    expect(result.current.continueOffer).toBe(true);
  });

  it("面は 1 つ: 登録の面を開くと編集の面は閉じ、行を開くと登録の面は閉じる(未編集なら確かめない)", () => {
    const { result } = setup();
    act(() => result.current.toggleRow(2));
    act(() => result.current.openCreate());
    expect(result.current.editingId).toBeNull();
    expect(result.current.creating).toBe(true);
    act(() => result.current.toggleRow(3));
    expect(result.current.creating).toBe(false);
    expect(result.current.editingId).toBe(3);
    expect(result.current.pendingConfirm).toBe(false);
  });

  it("直しかけの登録の面から行を開く ・絞り込みを変える操作は確かめる", () => {
    const { result } = setup();
    act(() => result.current.openCreate());
    act(() => result.current.setDirty(true));
    act(() => result.current.toggleRow(3));
    expect(result.current.pendingConfirm).toBe(true);
    act(() => result.current.stay());
    expect(result.current.creating).toBe(true);
    const action = vi.fn();
    act(() => result.current.request(action));
    expect(result.current.pendingConfirm).toBe(true);
    expect(action).not.toHaveBeenCalled();
    act(() => result.current.discardAndProceed());
    expect(action).toHaveBeenCalledTimes(1);
    expect(result.current.creating).toBe(false);
  });

  it("直しかけの編集の面から［＋ 簡易登録］を押すと確かめる ・登録の面が開いていれば入力を消さない", () => {
    const { result } = setup();
    act(() => result.current.toggleRow(2));
    act(() => result.current.setDirty(true));
    act(() => result.current.openCreate());
    expect(result.current.pendingConfirm).toBe(true);
    expect(result.current.creating).toBe(false);
    act(() => result.current.discardAndProceed());
    expect(result.current.creating).toBe(true);
    expect(result.current.editingId).toBeNull();
    // 開いている登録の面で、もう一度押しても何もしない。
    act(() => result.current.setDirty(true));
    act(() => result.current.openCreate());
    expect(result.current.pendingConfirm).toBe(false);
    expect(result.current.dirty).toBe(true);
  });

  it("一覧の状態の値が変わったら、登録の面 ・［続けて登録］を消す", () => {
    vi.spyOn(Date, "now").mockReturnValue(5000);
    const { result, rerender, props } = setup();
    act(() => result.current.openCreate());
    act(() => result.current.handleSaved(saved(77)));
    expect(result.current.continueOffer).toBe(true);
    rerender({ ...props, listKey: "k2" });
    expect(result.current.continueOffer).toBe(false);
    act(() => result.current.openCreate());
    rerender({ ...props, listKey: "k3" });
    expect(result.current.creating).toBe(false);
  });
});
