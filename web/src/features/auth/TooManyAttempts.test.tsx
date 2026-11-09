import type { ReactElement } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";
import { API_ERROR_CODE_TOO_MANY_ATTEMPTS } from "@/constants/api-error";

vi.mock("./useLogin", () => ({ useLogin: vi.fn() }));
vi.mock("./useSetPassword", () => ({ useSetPassword: vi.fn() }));

import { AuthApiError } from "./authApi";
import LoginScreen from "./LoginScreen";
import PasswordChangeForm from "./PasswordChangeForm";
import { useLogin } from "./useLogin";
import { useSetPassword } from "./useSetPassword";

// M53-03: 照合が続けて失敗したときの 429 の表示(§4.4)と、待ちの間のボタン(§9.4-3 の決定 (a))。

const mockedUseLogin = vi.mocked(useLogin);
const mockedUseSetPassword = vi.mocked(useSetPassword);

function tooMany(retryAfterSeconds: number | null): AuthApiError {
  return new AuthApiError(
    429,
    { error: { code: API_ERROR_CODE_TOO_MANY_ATTEMPTS, message: "too many failed attempts" } },
    "HTTP 429",
    retryAfterSeconds,
  );
}

function setLoginError(error: unknown) {
  mockedUseLogin.mockReturnValue({
    mutate: vi.fn(),
    isError: error !== null,
    isPending: false,
    error,
  } as unknown as ReturnType<typeof useLogin>);
}

function setChangeError(error: unknown) {
  mockedUseSetPassword.mockReturnValue({
    mutate: vi.fn(),
    isError: error !== null,
    isPending: false,
    error,
  } as unknown as ReturnType<typeof useSetPassword>);
}

function renderWithClient(ui: ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(async () => {
  vi.useRealTimers();
  await i18n.changeLanguage("ja");
});

describe("LoginScreen の 429(M53-03)", () => {
  it("待ちの秒を出し、数え終わるまで入場ボタンを押せない", () => {
    setLoginError(tooMany(3));
    render(<LoginScreen />);
    fireEvent.change(screen.getByTestId("auth-login-password-input"), {
      target: { value: "hunter2" },
    });

    expect(screen.getByTestId("auth-login-error").textContent).toBe(
      "試行が続いたため、しばらく待ってからやり直してください（あと 3 秒）。",
    );
    expect((screen.getByTestId("auth-login-submit") as HTMLButtonElement).disabled).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId("auth-login-error").textContent).toContain("あと 2 秒");
    expect((screen.getByTestId("auth-login-submit") as HTMLButtonElement).disabled).toBe(true);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByTestId("auth-login-error").textContent).toBe(
      "試行が続いたため、しばらく待ってからやり直してください。",
    );
    expect((screen.getByTestId("auth-login-submit") as HTMLButtonElement).disabled).toBe(false);
  });

  it("英語でも待ちの秒を出す", async () => {
    await i18n.changeLanguage("en");
    setLoginError(tooMany(30));
    render(<LoginScreen />);

    expect(screen.getByTestId("auth-login-error").textContent).toBe(
      "Too many attempts. Please wait and try again (time left: 30 s).",
    );
  });

  it("待ち時間が分からない 429 では秒を出さず、押せるままにする", () => {
    setLoginError(tooMany(null));
    render(<LoginScreen />);
    fireEvent.change(screen.getByTestId("auth-login-password-input"), {
      target: { value: "hunter2" },
    });

    expect(screen.getByTestId("auth-login-error").textContent).toBe(
      "試行が続いたため、しばらく待ってからやり直してください。",
    );
    expect((screen.getByTestId("auth-login-submit") as HTMLButtonElement).disabled).toBe(false);
  });

  // ★429 以外は理由を区別しない今の表示のまま(DES-002 §8.1)。
  it("401 は今までどおり「パスワードが違います。」", () => {
    setLoginError(new AuthApiError(401, null, "HTTP 401"));
    render(<LoginScreen />);

    expect(screen.getByTestId("auth-login-error").textContent).toBe("パスワードが違います。");
  });
});

describe("PasswordChangeForm の 429(M53-03)", () => {
  it("待ちの秒を出し、数え終わるまで変更ボタンを押せない", () => {
    setChangeError(tooMany(2));
    renderWithClient(<PasswordChangeForm onCancel={vi.fn()} />);
    fireEvent.change(screen.getByTestId("auth-change-password-current-input"), {
      target: { value: "current-pass" },
    });
    fireEvent.change(screen.getByTestId("auth-change-password-new-input"), {
      target: { value: "next-pass" },
    });

    expect(screen.getByTestId("auth-change-password-error").textContent).toBe(
      "試行が続いたため、しばらく待ってからやり直してください（あと 2 秒）。",
    );
    expect((screen.getByTestId("auth-change-password-submit") as HTMLButtonElement).disabled).toBe(true);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect((screen.getByTestId("auth-change-password-submit") as HTMLButtonElement).disabled).toBe(false);
  });

  it("401 は今までどおり「いまのパスワードが違います。」", () => {
    setChangeError(new AuthApiError(401, null, "HTTP 401"));
    renderWithClient(<PasswordChangeForm onCancel={vi.fn()} />);

    expect(screen.getByTestId("auth-change-password-error").textContent).toBe(
      "いまのパスワードが違います。",
    );
  });
});
