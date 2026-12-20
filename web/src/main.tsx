import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import App from "@/App";
import AuthGate from "@/features/auth/AuthGate";
import CurrentUserProvider from "@/features/user/CurrentUserProvider";
import {
  installHttpInterceptor,
  isCurrentUserRequiredError,
  isUnauthorizedError,
} from "@/lib/http-interceptor";
import "@/lib/i18n";
// ★M53-08: zod 4 の既定の文言を zod 3 のものへ戻す(読み込むだけで効く)。
//   ★import の順には依らない —— customError はスキーマを作るときではなく parse のときに読まれる。
import "@/lib/zod-messages";
import "@/index.css";

// ★401 と 428(誰として操作するかが決まらない＝M48-05)の検知を 1 か所で行う(指示書 §4.3-2)。
// render より前に設置する——設置前に飛んだ問い合わせは素通りしてしまうため。
installHttpInterceptor();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // ★401 は再試行しない。認証が要るという応答は繰り返しても変わらず、
      // 既定の 3 回再試行は空転になる(実測で約 7 秒)。それ以外は既定どおり。
      // ★428(誰として操作するかが決まらない＝M48-05)も同じ理由で再試行しない。
      retry: (failureCount, error) =>
        !isUnauthorizedError(error) && !isCurrentUserRequiredError(error) && failureCount < 3,
    },
  },
});

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element #root not found");
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* ★M70-01: useTransitions={false} を外さない。react-router 7 は、付けないとルータの状態の更新
          (URL の変化の反映)を React.startTransition で包む(6 系は包まない)。包むと URL の反映が
          急ぎの更新(一覧の取り直しの結果の描画)より後になりうる ⇒ 6 系の順(URL が先)の保証が無くなる。
          ★確かめたこと: jsdom(Vitest)では、外すと「3 ページ目の最後の 1 件を消すと 2 ページ目へ」が
            1 ページ目へ飛ぶ(ComboListPage のページの丸めの effect が先に走る。
            ComboListPage.inline-edit.test.tsx の「3 ページ目」のテストが赤になる)。
          ★確かめられていないこと: 実ブラウザ(Chromium ・1 ページ 50 件)では、外しても 5 回とも
            2 ページ目へ移った(取り直しの応答より先に URL の反映が終わるため)。実ブラウザで飛ぶかは
            描画の重さと応答の速さの競合であり、「必ず飛ぶ」とは言えない(推測: 重い描画では起きうる)。
          ★テストのルータ(MemoryRouter ・BrowserRouter。JSX と React.createElement の両方)にも同じ指定を
            付けてある(本番と同じ更新のしかたで見る)。新しくルータを書くテストにも付けること。 */}
      <BrowserRouter useTransitions={false}>
        {/* ★AuthGate は App の外側に置く。App は先頭で保護対象の GET /api/config を
            呼ぶため、内側に置くと未認証時に読めない問い合わせを投げてしまう。
            ★CurrentUserProvider はその内側。利用者の一覧は保護対象であり、
            入場を通ってからでないと読めない。 */}
        <AuthGate>
          <CurrentUserProvider>
            <App />
          </CurrentUserProvider>
        </AuthGate>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
