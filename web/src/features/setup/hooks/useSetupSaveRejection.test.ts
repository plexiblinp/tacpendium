import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "@/lib/i18n";
import { ApiError } from "@/features/combo/api";

import { useSetupSaveRejection } from "./useSetupSaveRejection";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

// ★★M64-01 §4.2: セットプレイの保存の失敗の欄(fatalError)の文面。
//
// 着手前はトーストだけが M60-01 の「届かない」の文に揃い、欄には生の message
// (`Failed to fetch` ・`HTTP 500`)が出ていた。判定は M60-01 の unreachableMessage をそのまま使う。
// ★本文のある誤り(サーバーが理由を返すもの)・404 の欄は今のまま(§4.2)。

const UNREACHABLE = "サーバーに接続できません。アプリが停止している可能性があります。";

function fatalAfter(err: unknown) {
  const { result } = renderHook(() => useSetupSaveRejection(5, null));
  act(() => result.current.handleError(err));
  return result.current.fatalError;
}

describe("セットプレイの保存の失敗の欄(M64-01 §4.2)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("★fetch の失敗は「届かない」の文(生の Failed to fetch を出さない)", () => {
    expect(fatalAfter(new TypeError("Failed to fetch"))).toBe(UNREACHABLE);
  });

  it("★本文の無い 5xx は「届かない」の文に状態の数を付ける(§9.4-3)", () => {
    expect(fatalAfter(new ApiError(500, null, "HTTP 500"))).toBe(`${UNREACHABLE}（HTTP 500）`);
    expect(fatalAfter(new ApiError(503, null, "HTTP 503"))).toBe(`${UNREACHABLE}（HTTP 503）`);
  });

  it("本文のある誤り(サーバーが理由を返す)は今のまま", () => {
    const err = new ApiError(
      500,
      { error: { code: "m64_unknown_code", message: "サーバーの理由" } },
      "サーバーの理由",
    );
    expect(fatalAfter(err)).toBe("サーバーの理由");
  });

  it("404(親コンボが見つからない)は今のまま", () => {
    const err = new ApiError(
      404,
      { error: { code: "not_found", message: "コンボが見つかりません" } },
      "コンボが見つかりません",
    );
    expect(fatalAfter(err)).toBe("コンボが見つかりません");
  });

  it("4xx の生の文(HTTP 4xx)は「届かない」にしない(届いている)", () => {
    expect(fatalAfter(new ApiError(400, null, "HTTP 400"))).toBe("HTTP 400");
  });

  it("版の不一致 ・重複は欄に出さない(今のまま)", () => {
    const conflict = new ApiError(
      409,
      { error: { code: "version_conflict", message: "x" } },
      "x",
    );
    expect(fatalAfter(conflict)).toBeNull();
  });
});
