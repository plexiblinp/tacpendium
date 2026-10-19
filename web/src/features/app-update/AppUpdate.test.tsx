import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import AppUpdateBanner from "./AppUpdateBanner";
import AppUpdateSettingsInfo, { AppUpdateVersionNote } from "./AppUpdateSettingsInfo";
import type { AppUpdateCheckResult, AppUpdateStatus } from "./types";

// M49-02: 更新通知のバナーと設定画面の版の横(指示書 §4.3 ・§5「画面」)。
//
// ★★画面は外へ出ない —— 取りに行くのは自分のサーバの /api/notices/app-update だけである。

const AVAILABLE: AppUpdateStatus = {
  currentVersion: "0.2.0",
  enabled: true,
  latestVersion: "0.3.0",
  releaseUrl: "https://github.com/plexiblinp/tacpendium/releases/tag/v0.3.0",
  updateAvailable: true,
  checkedAt: "2026-10-02T05:00:00Z",
};

interface Server {
  status: AppUpdateStatus | "error";
  check?: AppUpdateCheckResult;
  calls: string[];
}

function mockServer(server: Server) {
  vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
    const url = typeof input === "string" ? input : String(input);
    const method = init?.method ?? "GET";
    server.calls.push(`${method} ${url}`);
    const json = (body: unknown, status = 200) =>
      Promise.resolve(
        new Response(JSON.stringify(body), {
          status,
          headers: { "Content-Type": "application/json" },
        }),
      );
    if (url === "/api/notices/app-update" && method === "GET") {
      if (server.status === "error") {
        return Promise.resolve(new Response("boom", { status: 500 }));
      }
      return json(server.status);
    }
    if (url === "/api/notices/app-update/check" && method === "POST") {
      return json(server.check);
    }
    if (url === "/api/notices/app-update/collapse" && method === "POST") {
      // ★サーバが記録した後も updateAvailable は true のまま。collapsedVersion が載る。
      if (server.status !== "error") {
        server.status = {
          ...server.status,
          collapsedVersion: server.status.latestVersion,
        };
      }
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    return Promise.resolve(new Response("{}", { status: 404 }));
  });
}

function renderAll(server: Server) {
  mockServer(server);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AppUpdateBanner />
      <p>
        <AppUpdateVersionNote />
      </p>
      <AppUpdateSettingsInfo />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AppUpdateBanner / AppUpdateSettingsInfo", () => {
  it("新しい版があるとバナーと設定の版の横に出て、公式のページへ別のタブで行ける", async () => {
    const server: Server = { status: { ...AVAILABLE }, calls: [] };
    renderAll(server);

    const banner = await screen.findByTestId("app-update-banner");
    expect(banner.textContent).toContain("新しい版 0.3.0 が出ています");
    expect((await screen.findByTestId("app-update-available")).textContent).toContain(
      "新しい版 0.3.0 があります",
    );
    for (const id of ["app-update-banner-open", "app-update-settings-open"]) {
      const a = screen.getByTestId(id) as HTMLAnchorElement;
      expect(a.getAttribute("href")).toBe(AVAILABLE.releaseUrl);
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toContain("noopener");
    }
    // ★画面は自分のサーバにだけ尋ねる(外部のホストへの要求が無い)。
    for (const call of server.calls) {
      expect(call).toMatch(/^(GET|POST) \/api\//);
    }
  });

  it("新しい版が無いときは何も出さない", async () => {
    renderAll({
      status: { currentVersion: "0.2.0", enabled: true, latestVersion: "0.2.0", updateAvailable: false },
      calls: [],
    });
    await screen.findByTestId("app-update-check-now");
    expect(screen.queryByTestId("app-update-banner")).toBeNull();
    expect(screen.queryByTestId("app-update-available")).toBeNull();
    expect(screen.queryByTestId("app-update-settings-collapse")).toBeNull();
    expect(screen.queryByTestId("app-update-compact")).toBeNull();
  });

  it("★「小さく表示する」で大きいバナーは灰色の小さな 1 行に畳まれ、知らせは消えない(本文なしの POST)", async () => {
    const server: Server = { status: { ...AVAILABLE }, calls: [] };
    renderAll(server);
    await userEvent.click(await screen.findByTestId("app-update-banner-collapse"));

    const compact = await screen.findByTestId("app-update-compact");
    expect(compact.textContent).toContain("新しい版 0.3.0 があります");
    expect(screen.queryByTestId("app-update-banner")).toBeNull();
    // 小さな 1 行からも同じ公式のページへ別のタブで行ける。
    const open = screen.getByTestId("app-update-compact-open");
    expect(open.getAttribute("href")).toBe(AVAILABLE.releaseUrl);
    expect(open.getAttribute("target")).toBe("_blank");
    // ★設定画面の版の横は灰色で残る。「小さく表示する」のボタンは出ない。
    await waitFor(() => {
      expect(screen.getByTestId("app-update-available").getAttribute("data-collapsed")).toBe("true");
    });
    expect(screen.queryByTestId("app-update-settings-collapse")).toBeNull();

    expect(server.calls).toContain("POST /api/notices/app-update/collapse");
    const collapseCall = vi
      .mocked(globalThis.fetch)
      .mock.calls.find(([u]) => String(u) === "/api/notices/app-update/collapse");
    expect(collapseCall?.[1]?.body).toBeUndefined();
  });

  it("畳んでいない版(collapsedVersion が無い)は大きいバナーで出て、小さな 1 行は出ない", async () => {
    renderAll({ status: { ...AVAILABLE, latestVersion: "0.4.0" }, calls: [] });
    expect((await screen.findByTestId("app-update-banner")).textContent).toContain("新しい版 0.4.0");
    expect(screen.queryByTestId("app-update-compact")).toBeNull();
    expect(screen.getByTestId("app-update-available").getAttribute("data-collapsed")).toBe("false");
    expect(screen.getByTestId("app-update-settings-collapse")).toBeTruthy();
  });

  it("★状態の取得に失敗してもバナーは何も出さない(自動の失敗を画面に出さない)", async () => {
    const server: Server = { status: "error", calls: [] };
    renderAll(server);
    await waitFor(() => expect(server.calls).toContain("GET /api/notices/app-update"));
    expect(screen.queryByTestId("app-update-banner")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("切られているときは「オフ」と出し、確かめるボタンを出さない", async () => {
    renderAll({ status: { currentVersion: "0.2.0", enabled: false, updateAvailable: false }, calls: [] });
    expect((await screen.findByTestId("app-update-disabled")).textContent).toBe(
      "更新の確認はオフになっています",
    );
    expect(screen.queryByTestId("app-update-check-now")).toBeNull();
  });

  it("今すぐ確かめる: 最新なら確かめた時刻つきで出す", async () => {
    const status: AppUpdateStatus = {
      currentVersion: "0.3.0",
      enabled: true,
      latestVersion: "0.3.0",
      updateAvailable: false,
      checkedAt: "2026-10-02T05:00:00Z",
    };
    renderAll({ status, check: status, calls: [] });
    await userEvent.click(await screen.findByTestId("app-update-check-now"));
    expect((await screen.findByTestId("app-update-result")).textContent).toMatch(
      /^最新の版です（.+ に確かめました）$/,
    );
  });

  it("今すぐ確かめる: 新しい版が見つかればバナーと版の横が追随する", async () => {
    const before: AppUpdateStatus = { currentVersion: "0.2.0", enabled: true, updateAvailable: false };
    renderAll({ status: before, check: { ...AVAILABLE }, calls: [] });
    await userEvent.click(await screen.findByTestId("app-update-check-now"));
    expect(await screen.findByTestId("app-update-banner")).toBeTruthy();
    expect(await screen.findByTestId("app-update-available")).toBeTruthy();
  });

  it("今すぐ確かめる: 畳んだ版のままなら、小さな 1 行と版の横がそのまま残り、結果の行は重ねない", async () => {
    const st: AppUpdateStatus = { ...AVAILABLE, collapsedVersion: "0.3.0" };
    renderAll({ status: st, check: st, calls: [] });
    await userEvent.click(await screen.findByTestId("app-update-check-now"));
    // ★確認が始まり、終わったことを待つ(押す前もボタンは「今すぐ確かめる」なので、文言だけでは
    //   待ちが空振りする＝再レビュー 再中-1)。POST が届いたあと、ボタンが押せる状態へ戻るまで待つ。
    await waitFor(() =>
      expect(
        vi.mocked(globalThis.fetch).mock.calls.some(
          ([u, init]) => String(u) === "/api/notices/app-update/check" && init?.method === "POST",
        ),
      ).toBe(true),
    );
    await waitFor(() => {
      const button = screen.getByTestId("app-update-check-now") as HTMLButtonElement;
      expect(button.disabled).toBe(false);
      expect(button.textContent).toBe("今すぐ確かめる");
    });
    expect(screen.getByTestId("app-update-compact")).toBeTruthy();
    expect(screen.getByTestId("app-update-available")).toBeTruthy();
    expect(screen.queryByTestId("app-update-result")).toBeNull();
  });

  it.each([
    ["unreachable", "インターネットにつながっているか"],
    ["rate_limited", "1 時間ほど待って"],
    ["bad_response", "公式のダウンロードページでも確かめられます"],
    ["something_new", "公式のダウンロードページでも確かめられます"],
  ])("★今すぐ確かめるの失敗は原因(%s)ごとの手順を出す", async (kind, expected) => {
    const before: AppUpdateStatus = { currentVersion: "0.2.0", enabled: true, updateAvailable: false };
    renderAll({ status: before, check: { ...before, checkError: kind }, calls: [] });
    await userEvent.click(await screen.findByTestId("app-update-check-now"));
    const msg = await screen.findByTestId("app-update-check-error");
    expect(msg.textContent).toContain(expected);
    // ★問い合わせを促さない(M42 の条件)。
    expect(msg.textContent).not.toMatch(/問い合わせ|サポート|開発者/);
    if (kind === "bad_response" || kind === "something_new") {
      expect(screen.getByTestId("app-update-error-open").getAttribute("href")).toBe(
        "https://github.com/plexiblinp/tacpendium/releases/latest",
      );
    }
    // ★失敗はバナーに出さない。
    expect(screen.queryByTestId("app-update-banner")).toBeNull();
  });
});

// M49-03: 目玉の一言(指示書 §5「表示」)。
describe("AppUpdate の目玉の一言(M49-03)", () => {
  const WITH_HIGHLIGHT: AppUpdateStatus = {
    ...AVAILABLE,
    highlightJa: "<b>新キャラ</b> アルジュンに対応",
    highlightEn: "Adds support for Arjun",
  };

  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("バナーと設定の版の横に一言が出る。★HTML のタグは文字のまま(要素にならない)", async () => {
    const { container } = renderAll({ status: WITH_HIGHLIGHT, calls: [] });
    const banner = await screen.findByTestId("app-update-banner-highlight");
    expect(banner.textContent).toBe("主な変更: <b>新キャラ</b> アルジュンに対応");
    expect(screen.getByTestId("app-update-settings-highlight").textContent).toBe(
      "<b>新キャラ</b> アルジュンに対応",
    );
    // ★<b> 要素は作られない(dangerouslySetInnerHTML 等で描いていない)。
    expect(container.querySelector("b")).toBeNull();
  });

  it("畳んだ 1 行にも一言が出る", async () => {
    renderAll({ status: { ...WITH_HIGHLIGHT, collapsedVersion: "0.3.0" }, calls: [] });
    expect((await screen.findByTestId("app-update-compact-highlight")).textContent).toBe(
      "<b>新キャラ</b> アルジュンに対応",
    );
    expect(screen.queryByTestId("app-update-banner-highlight")).toBeNull();
  });

  it("画面の言語が英語なら英語の一言、英語が無ければ日本語の一言", async () => {
    await i18n.changeLanguage("en");
    const first = renderAll({ status: WITH_HIGHLIGHT, calls: [] });
    expect((await screen.findByTestId("app-update-banner-highlight")).textContent).toBe(
      "Highlights: Adds support for Arjun",
    );
    first.unmount();
    vi.restoreAllMocks();

    renderAll({ status: { ...AVAILABLE, highlightJa: "日本語だけ" }, calls: [] });
    expect((await screen.findByTestId("app-update-banner-highlight")).textContent).toBe(
      "Highlights: 日本語だけ",
    );
  });

  it("一言が無いときは今の表示のまま(一言の要素を出さない)", async () => {
    renderAll({ status: AVAILABLE, calls: [] });
    expect(await screen.findByTestId("app-update-banner")).toBeTruthy();
    expect(screen.getByTestId("app-update-available")).toBeTruthy();
    expect(screen.queryByTestId("app-update-banner-highlight")).toBeNull();
    expect(screen.queryByTestId("app-update-settings-highlight")).toBeNull();
    expect(screen.queryByTestId("app-update-compact-highlight")).toBeNull();
  });
});
