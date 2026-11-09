import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { OptionButtonGroup, optionGroupLayout } from "./OptionButtonGroup";

const THREE = [
  { value: "a", label: "あ" },
  { value: "b", label: "い" },
  { value: "c", label: "う" },
] as const;

describe("M24-12 OptionButtonGroup(選択肢のボタン群・汎用部品)", () => {
  describe("単一選択", () => {
    it("押した選択肢が onChange へ渡る", () => {
      const onChange = vi.fn();
      render(
        <OptionButtonGroup
          mode="single"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          value="a"
          onChange={onChange}
        />,
      );
      fireEvent.click(screen.getByTestId("t-b"));
      expect(onChange).toHaveBeenCalledWith("b");
    });

    // ★指示書 §4.3「有効なボタンは背景色が変わる」。
    it("★有効なボタンだけ見た目が変わる(aria-checked と背景)", () => {
      render(
        <OptionButtonGroup
          mode="single"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          value="b"
          onChange={vi.fn()}
        />,
      );
      expect(screen.getByTestId("t-b").getAttribute("aria-checked")).toBe("true");
      expect(screen.getByTestId("t-b").className.split(" ")).toContain("bg-info");
      expect(screen.getByTestId("t-a").getAttribute("aria-checked")).toBe("false");
      expect(screen.getByTestId("t-a").className.split(" ")).not.toContain("bg-info");
    });

    it("数字キーで n 番目を選べる", () => {
      const onChange = vi.fn();
      render(
        <OptionButtonGroup
          mode="single"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          value="a"
          onChange={onChange}
        />,
      );
      fireEvent.keyDown(screen.getByTestId("t"), { key: "3" });
      expect(onChange).toHaveBeenCalledWith("c");
    });

    // ★★複数選択と挙動を 2 種類作らないため、単一選択でも数字では進めない。
    it("★選択肢の数を超える数字キーは何もしない", () => {
      const onChange = vi.fn();
      render(
        <OptionButtonGroup
          mode="single"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          value="a"
          onChange={onChange}
        />,
      );
      fireEvent.keyDown(screen.getByTestId("t"), { key: "4" });
      fireEvent.keyDown(screen.getByTestId("t"), { key: "0" });
      expect(onChange).not.toHaveBeenCalled();
    });

    it("★数字キー以外は奪わない(他の仕組みへ通す)", () => {
      const onChange = vi.fn();
      render(
        <OptionButtonGroup
          mode="single"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          value="a"
          onChange={onChange}
        />,
      );
      for (const key of ["Enter", "Tab", "ArrowDown", "a"]) {
        fireEvent.keyDown(screen.getByTestId("t"), { key });
      }
      expect(onChange).not.toHaveBeenCalled();
    });

    // ★修飾キー付きはブラウザ/OS の割当なので奪わない。
    it("★Ctrl / Alt / Meta つきの数字キーは奪わない", () => {
      const onChange = vi.fn();
      render(
        <OptionButtonGroup
          mode="single"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          value="a"
          onChange={onChange}
        />,
      );
      fireEvent.keyDown(screen.getByTestId("t"), { key: "2", ctrlKey: true });
      fireEvent.keyDown(screen.getByTestId("t"), { key: "2", altKey: true });
      fireEvent.keyDown(screen.getByTestId("t"), { key: "2", metaKey: true });
      expect(onChange).not.toHaveBeenCalled();
    });

    // ★★M24-12(レビュー 高-3): 物理キーボード入力(M21-05)との二重発火を止める。
    //   ★`useKeyboardInput` は window の capture 段で動き、利用者が割り当てたキーに
    //     対して `preventDefault()` を呼ぶ。これを見ないと、数字を技へ割り当てて
    //     いる利用者では**レシピにステップが入ると同時に選択肢もトグルされる**。
    //   ★実測(2026-08-28): ガード追加前は 2 を弱パンチへ割り当てた状態で
    //     「ステップが 1 本増え、かつ選択肢が変わる」ことを E2E で確認した。
    //     ガード追加後はステップだけが増え、選択肢は変わらない。
    it("★★他のハンドラが既に扱ったキー(defaultPrevented)には触らない", () => {
      const onChange = vi.fn();
      render(
        <OptionButtonGroup
          mode="single"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          value="a"
          onChange={onChange}
        />,
      );
      // ★物理キーボード入力の実際の形を模す——`useKeyboardInput` は
      //   `window.addEventListener("keydown", handler, true)` の **capture 段**で
      //   `preventDefault()` を呼ぶ。
      //   ★`fireEvent(el, { defaultPrevented: true })` では模せない
      //     （defaultPrevented は読み取り専用の算出値であり、渡しても効かない）。
      const claim = (e: Event) => e.preventDefault();
      window.addEventListener("keydown", claim, true);
      try {
        fireEvent.keyDown(screen.getByTestId("t"), { key: "2" });
      } finally {
        window.removeEventListener("keydown", claim, true);
      }
      expect(onChange).not.toHaveBeenCalled();

      // ★対照: 誰も扱っていなければ従来どおり効く。
      fireEvent.keyDown(screen.getByTestId("t"), { key: "2" });
      expect(onChange).toHaveBeenCalledWith("b");
    });

    it("非活性のときは押しても数字キーでも変わらない", () => {
      const onChange = vi.fn();
      render(
        <OptionButtonGroup
          mode="single"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          value="a"
          disabled
          disabledReason="固定中"
          onChange={onChange}
        />,
      );
      fireEvent.click(screen.getByTestId("t-b"));
      fireEvent.keyDown(screen.getByTestId("t"), { key: "2" });
      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByText("固定中")).toBeTruthy();
    });

    it("★11 個以上あっても 10 個までしか数字を出さない", () => {
      const many = Array.from({ length: 12 }, (_, i) => ({
        value: `v${i}`,
        label: `L${i}`,
      }));
      render(
        <OptionButtonGroup
          mode="single"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={many}
          value="v0"
          onChange={vi.fn()}
        />,
      );
      // 10 番目(添字 9)までは数字が付く。
      expect(screen.getByTestId("t-v9").textContent).toContain("0");
      // 11 番目以降はラベルだけ。
      expect(screen.getByTestId("t-v10").textContent).toBe("L10");
    });
  });

  describe("複数選択(起き攻め)", () => {
    it("押した選択肢が onToggle へ渡る", () => {
      const onToggle = vi.fn();
      render(
        <OptionButtonGroup
          mode="multiple"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          values={["a"]}
          onToggle={onToggle}
        />,
      );
      fireEvent.click(screen.getByTestId("t-b"));
      expect(onToggle).toHaveBeenCalledWith("b");
    });

    it("★選択済みも数字キーで押せる(選び直しではなくトグルである)", () => {
      const onToggle = vi.fn();
      render(
        <OptionButtonGroup
          mode="multiple"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          values={["a"]}
          onToggle={onToggle}
        />,
      );
      fireEvent.keyDown(screen.getByTestId("t"), { key: "1" });
      expect(onToggle).toHaveBeenCalledWith("a");
    });

    it("複数を同時に選べる", () => {
      render(
        <OptionButtonGroup
          mode="multiple"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          values={["a", "c"]}
          onToggle={vi.fn()}
        />,
      );
      expect(screen.getByTestId("t-a").getAttribute("aria-checked")).toBe("true");
      expect(screen.getByTestId("t-b").getAttribute("aria-checked")).toBe("false");
      expect(screen.getByTestId("t-c").getAttribute("aria-checked")).toBe("true");
    });

    // ★単一選択と同じ見た目にすると「1 つしか選べない」と誤読される。
    it("★単一選択と見分けが付く(チェック記号と role)", () => {
      render(
        <OptionButtonGroup
          mode="multiple"
          ariaLabel="テスト"
          testIdPrefix="t"
          options={THREE}
          values={["a"]}
          onToggle={vi.fn()}
        />,
      );
      expect(screen.getByTestId("t-a").textContent).toContain("☑");
      expect(screen.getByTestId("t-b").textContent).toContain("☐");
      expect(screen.getByTestId("t-a").getAttribute("role")).toBe("checkbox");
    });
  });
});

// M44-03(CHANGE-240): 始動位置・ヒット種別の 4 列 ／ スマホで 2 列の口。
describe("M44-03 OptionButtonGroup の列の口(narrowColumns)", () => {
  // ★★口を使わない呼び出しは従来と 1 文字も変わらない(既存 13 か所の見た目を守る)。
  //   ★M44-03 着手前の実装が返していた値を逐語で固定する。
  it.each([
    [undefined, "flex flex-wrap", undefined],
    [2, "grid", { gridTemplateColumns: "repeat(2, minmax(0, max-content))" }],
    [4, "grid", { gridTemplateColumns: "repeat(4, minmax(0, max-content))" }],
  ] as const)(
    "★narrowColumns 無し・columns=%s は従来どおり",
    (columns, className, style) => {
      expect(optionGroupLayout(columns, undefined)).toEqual({ className, style });
    },
  );

  it("★口を使わない描画の className と style は従来どおり(起き攻めの columns=2)", () => {
    render(
      <OptionButtonGroup
        mode="multiple"
        ariaLabel="起き攻め"
        testIdPrefix="t"
        options={THREE}
        values={[]}
        onToggle={vi.fn()}
        columns={2}
      />,
    );
    const group = screen.getByTestId("t");
    expect(group.className).toBe("gap-1 grid");
    expect(group.style.gridTemplateColumns).toBe(
      "repeat(2, minmax(0, max-content))",
    );
  });

  it("columns=4 ＋ narrowColumns=2 は、狭い幅で 2 列・sm 以上で 4 列のクラスになる", () => {
    render(
      <OptionButtonGroup
        mode="single"
        ariaLabel="始動位置"
        testIdPrefix="t"
        options={THREE}
        value="a"
        onChange={vi.fn()}
        columns={4}
        narrowColumns={2}
      />,
    );
    const group = screen.getByTestId("t");
    expect(group.className).toContain(
      "grid-cols-[repeat(2,minmax(0,max-content))]",
    );
    expect(group.className).toContain(
      "sm:grid-cols-[repeat(4,minmax(0,max-content))]",
    );
    // ★幅で切り替えるため、インラインの style は使わない(media query を持てない)。
    expect(group.style.gridTemplateColumns).toBe("");
  });

  it("columns 無し ＋ narrowColumns=2 は、狭い幅で 2 列・sm 以上で従来の折り返し", () => {
    expect(optionGroupLayout(undefined, 2).className).toBe(
      "grid grid-cols-[repeat(2,minmax(0,max-content))] sm:flex sm:flex-wrap",
    );
  });

  // ★表に無い列数は型で弾く(M44-03 レビュー 低-3)。@ts-expect-error が外れたら型が緩んだ証拠。
  it("★表に無い列数は型検査で拒まれる", () => {
    // @ts-expect-error 7 列は GridColumns に無い
    expect(() => optionGroupLayout(7, 2)).not.toThrow();
  });
});

// ★M43-12: 格子の 1 行を丸ごと使わせる値(fullRowValues)。並び(数字キー)は変えない。
describe("M43-12 OptionButtonGroup の fullRowValues", () => {
  it("指定した値だけ行の幅いっぱいになり、数字キーの割当は並びのまま", () => {
    const onChange = vi.fn();
    render(
      <OptionButtonGroup
        mode="single"
        ariaLabel="テスト"
        testIdPrefix="t"
        options={THREE}
        columns={4}
        narrowColumns={2}
        fullRowValues={["c"]}
        value="a"
        onChange={onChange}
      />,
    );
    expect(screen.getByTestId("t-c").className).toContain("col-span-full");
    expect(screen.getByTestId("t-a").className).not.toContain("col-span-full");
    expect(screen.getByTestId("t-b").className).not.toContain("col-span-full");
    fireEvent.keyDown(screen.getByTestId("t"), { key: "3" });
    expect(onChange).toHaveBeenCalledWith("c");
  });

  it("指定しなければ従来と同じ(どのボタンも行の幅いっぱいにならない)", () => {
    render(
      <OptionButtonGroup
        mode="single"
        ariaLabel="テスト"
        testIdPrefix="t"
        options={THREE}
        columns={4}
        narrowColumns={2}
        value="a"
        onChange={vi.fn()}
      />,
    );
    for (const v of ["a", "b", "c"]) {
      expect(screen.getByTestId(`t-${v}`).className).not.toContain("col-span-full");
    }
  });
});
