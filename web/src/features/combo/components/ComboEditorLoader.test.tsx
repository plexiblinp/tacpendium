// M56-01: 詳細の取得の部品(読み込み中 ・取得失敗 ・成功 ・枠の差し替え)。
import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import type { ComboDetail } from "../types";
import { ComboEditorLoader } from "./ComboEditorLoader";

const t = (k: string, o?: Record<string, unknown>) => i18n.t(k, o) as string;

function renderWith(ui: ReactNode, qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

/** 入力を自分の state に持つ偽のフォーム(アンマウントされると入力が消える)。 */
function StatefulForm({ version }: { version: number | undefined }) {
  const [text, setText] = useState("");
  return (
    <div data-testid="form">
      <span data-testid="form-version">{version}</span>
      <input data-testid="form-input" value={text} onChange={(e) => setText(e.target.value)} />
    </div>
  );
}

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ComboEditorLoader", () => {
  it("読み込み中は読み込み中の表示を出し、children を描かない", () => {
    vi.stubGlobal("fetch", () => new Promise<Response>(() => {}));
    const children = vi.fn(() => <p>editor</p>);
    renderWith(<ComboEditorLoader comboId={7}>{children}</ComboEditorLoader>);
    expect(screen.getByText(t("comboEditor.loading"))).toBeTruthy();
    expect(children).not.toHaveBeenCalled();
  });

  it("取得に失敗したら失敗の表示を出す(renderStatus で包む)", async () => {
    vi.stubGlobal(
      "fetch",
      async () =>
        new Response(JSON.stringify({ error: { code: "not_found", message: "なし" } }), { // i18n-allow: サーバの文言(fixture)
          status: 404,
          headers: { "Content-Type": "application/json" },
        }),
    );
    renderWith(
      <ComboEditorLoader
        comboId={7}
        renderStatus={(status) => <section data-testid="shell">{status}</section>}
      >
        {() => <p>editor</p>}
      </ComboEditorLoader>,
    );
    await waitFor(() => expect(screen.getByTestId("shell").textContent).not.toBe(t("comboEditor.loading")));
    const shell = screen.getByTestId("shell");
    expect(shell.querySelector(".text-destructive")).not.toBeNull();
    expect(screen.queryByText("editor")).toBeNull();
  });

  it("取得できたら children に詳細を渡して描く", async () => {
    const detail = { id: 7, characterId: 1, version: 3 } as ComboDetail;
    const urls: string[] = [];
    vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
      urls.push(String(input));
      return new Response(JSON.stringify(detail), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    renderWith(
      <ComboEditorLoader comboId={7}>
        {(initial) => <p data-testid="editor">{initial?.version}</p>}
      </ComboEditorLoader>,
    );
    expect((await screen.findByTestId("editor")).textContent).toBe("3");
    expect(urls).toEqual(["/api/combos/7"]);
  });

  it("id が数でないときは取得せず、children を undefined で描く(専用画面の今の動き)", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    renderWith(
      <ComboEditorLoader comboId="abc">
        {(initial) => <p data-testid="editor">{initial === undefined ? "none" : "some"}</p>}
      </ComboEditorLoader>,
    );
    expect(screen.getByTestId("editor").textContent).toBe("none");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  // ★★M56-05(決定 D): 裏の取り直し(窓へ戻ったときの取得)が失敗しても、フォームを前のデータのまま描き続ける。
  it("★M56-05 取り直しの失敗: 取得中を挟んでもフォームは残り、失敗したら知らせを出して入力を消さない", async () => {
    let reply: (r: Response) => void = () => {};
    let calls = 0;
    vi.stubGlobal("fetch", () => {
      calls += 1;
      if (calls === 1) return Promise.resolve(jsonResponse(200, { id: 7, version: 3 }));
      return new Promise<Response>((resolve) => {
        reply = resolve;
      });
    });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    renderWith(
      <ComboEditorLoader comboId={7}>
        {(initial) => <StatefulForm version={initial?.version} />}
      </ComboEditorLoader>,
      qc,
    );
    const form = await screen.findByTestId("form");
    fireEvent.change(screen.getByTestId("form-input"), { target: { value: "直しかけ" } }); // i18n-allow: 利用者の入力(fixture)

    // 取り直しを始める(取得中＝isFetching。フォームはそのまま)。
    act(() => {
      void qc.refetchQueries();
    });
    await waitFor(() => expect(calls).toBe(2));
    expect(screen.getByTestId("form")).toBe(form);
    expect(screen.queryByText(t("comboEditor.loading"))).toBeNull();

    // 取り直しが失敗する。
    await act(async () => {
      reply(jsonResponse(500, { error: { code: "internal", message: "x" } }));
    });
    await waitFor(() => expect(screen.getByTestId("combo-editor-refetch-error")).toBeTruthy());
    expect(screen.getByTestId("combo-editor-refetch-error").textContent).toBe(t("comboEditor.refetchError"));
    // 同じフォームのまま(アンマウントされていない)・入力が残る ・前のデータのまま。
    expect(screen.getByTestId("form")).toBe(form);
    expect((screen.getByTestId("form-input") as HTMLInputElement).value).toBe("直しかけ"); // i18n-allow: 利用者の入力(fixture)
    expect(screen.getByTestId("form-version").textContent).toBe("3");
    expect(document.querySelector(".text-destructive")).toBeNull();

    // 次の取り直しが成功したら知らせは消え、新しいデータで描く(フォームはそのまま)。
    act(() => {
      void qc.refetchQueries();
    });
    await waitFor(() => expect(calls).toBe(3));
    await act(async () => {
      reply(jsonResponse(200, { id: 7, version: 4 }));
    });
    await waitFor(() => expect(screen.queryByTestId("combo-editor-refetch-error")).toBeNull());
    expect(screen.getByTestId("form")).toBe(form);
    expect(screen.getByTestId("form-version").textContent).toBe("4");
  });

  it("★M56-05 初めの取得の失敗(フォームの元が無い)は今のまま失敗の表示を出す", async () => {
    vi.stubGlobal("fetch", async () => jsonResponse(500, { error: { code: "internal", message: "x" } }));
    renderWith(
      <ComboEditorLoader comboId={7}>{() => <p>editor</p>}</ComboEditorLoader>,
    );
    await waitFor(() => expect(document.querySelector(".text-destructive")).not.toBeNull());
    expect(screen.queryByText("editor")).toBeNull();
    expect(screen.queryByTestId("combo-editor-refetch-error")).toBeNull();
  });
});
