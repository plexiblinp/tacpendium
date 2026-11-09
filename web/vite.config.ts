/// <reference types="vitest/config" />
import fs from "node:fs";
import path from "node:path";
import { defineConfig, type HttpProxy, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const DEFAULT_API_PORT = 47318;

// dev proxy の転送先(バックエンド)を解決する。
// 優先順位: VITE_API_TARGET(完全URL) > VITE_API_PORT > リポジトリルート config.toml の
// [server].port > 既定 47318。
// バックエンドは起動時ポート競合フォールバック(L-04)で採用ポートを config.toml に書き込むため、
// それを読むことで dev proxy を実ポートへ自動追従させる(ハードコード 47318 だと不一致になる)。
function resolveApiTarget(): string {
  if (process.env.VITE_API_TARGET) return process.env.VITE_API_TARGET;
  if (process.env.VITE_API_PORT) return `http://localhost:${process.env.VITE_API_PORT}`;
  try {
    const toml = fs.readFileSync(path.resolve(__dirname, "../config.toml"), "utf8");
    // config.toml で `port` キーを持つのは [server] セクションのみ。
    const m = toml.match(/^\s*port\s*=\s*(\d+)/m);
    if (m) return `http://localhost:${m[1]}`;
  } catch {
    // config.toml 不在・読取失敗時は既定ポートにフォールバック。
  }
  return `http://localhost:${DEFAULT_API_PORT}`;
}

// 利用者側(ブラウザ)の接続が応答の前に閉じたら、上流(バックエンド)への要求も切る(M47-03)。
//
// ★なぜ要るか —— Vite 同梱のプロキシは `req.on("aborted")` でしか上流を切らない。Node 16 以降、
//   本文を受け取り終えた GET に "aborted" は発火しないため、ブラウザが fetch を中断しても
//   バックエンドは要求を受け取り続け、計算を最後まで続けて 200 で記録していた
//   (セットプレイ自動提案の「中断」が開発サーバ経由でだけ効かなかった。開発者の手動確認で判明)。
// ★配布物(単体バイナリ)は Go が画面も配るためプロキシが無く、本関数とは関係なく取り消しが届く。
// ★応答を返し終えた通常の要求(writableFinished が true)には何もしない。
// ★dev と preview の両方がこれを使う(第 2 の実装を書き起こさない＝resolveApiTarget と同じ方針)。
function abortUpstreamOnClientClose(proxy: HttpProxy.Server): void {
  proxy.on("proxyReq", (proxyReq, _req, res) => {
    res.on("close", () => {
      if (!res.writableFinished) proxyReq.destroy();
    });
  });
}

// M50-01: 描画の前に配色(<html> の `dark`)を決める public/theme-init.js を <head> の先頭へ差し込む。
//
// ★どのビルドでも差し込む(開発サーバ ・E2E ・リリース)。M50-01 は「リリースのビルドでは差し込まない」ゲートを
//   置いていたが、M50-06 で撤去した(画面の生の色の置き換えが終わったため)。src/lib/theme.ts にも判定は無い。
// ★インラインではなく src で読む(CSP の script-src 'self'。理由は theme-init.js の冒頭)。
// ★同期の classic script(type="module" にしない＝module は描画の後まで遅れる)。
function themeInitScript(): Plugin {
  return {
    name: "tacpendium-theme-init",
    transformIndexHtml() {
      return [{ tag: "script", attrs: { src: "/theme-init.js" }, injectTo: "head-prepend" }];
    },
  };
}

export default defineConfig({
  plugins: [react(), themeInitScript()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      "/api": {
        target: resolveApiTarget(),
        changeOrigin: false,
        configure: abortUpstreamOnClientClose,
      },
    },
  },
  // ★E2E は dev サーバではなく preview(ビルド済み dist の配信)を使う(M24-09c 追補 / CHANGE-135)。
  // vite preview は server.proxy を読まないため、preview 側にも同じ proxy が要る。
  //
  // ★★ターゲット解決は resolveApiTarget() をそのまま使う。第 2 の解決規則を書き起こさないこと
  // —— 2 つの「同じ」が並ぶと、片方だけ直されて静かにずれる。
  //
  // ★なぜ dev サーバをやめたのか —— dev サーバはバンドルせず ESM を 1 モジュールずつ配るため、
  // 1 ページロードで数百リクエストが出る。Playwright は test ごとに新規ブラウザコンテキストを
  // 使うので HTTP キャッシュが毎回空になり、その固定費を毎回払い直す。
  // 実測(同一セッション・同一 HEAD・180 テスト・workers:1 で背中合わせに測った値):
  //   pnpm dev = 402 秒 / pnpm build + vite preview = 223〜253 秒。約 1.6〜1.8 倍速。
  // ★別時点で測った値どうしを引き算しないこと —— 指示書が母数として与えた 307〜309 秒も、
  //   以前この注記に書いていた 156〜159 秒も、同じ環境で再現しなかった(完了報告 §18.2)。
  preview: {
    proxy: {
      "/api": {
        target: resolveApiTarget(),
        changeOrigin: false,
        configure: abortUpstreamOnClientClose,
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    // M45-05: Vitest 4 の vi.restoreAllMocks() は vi.fn() の呼び出し履歴を消さなくなった
    //   (3.x は消していた)。restoreAllMocks だけで後始末しているテストで、前のテストの
    //   呼び出しが残って「呼ばれた」の検査が素通りしないよう、各テストの前に履歴を消す。
    clearMocks: true,
    // M51-01: 既定の言語をブラウザから推定するようになったため、テストのブラウザを日本語に揃える。
    // ★M53-08: setup-zod-messages.ts＝zod 4 の既定の文言を zod 3 のものへ戻す(main.tsx と同じ)。
    setupFiles: ["src/test/setup-language.ts", "src/test/setup-zod-messages.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["node_modules", "dist", "prototypes"],
    // 行のカバレッジ。`--coverage` を付けたときだけ走る(既定の実行 ・CI は付けない＝変わらない)。
    //   取り方の例: pnpm exec vitest run --coverage --coverage.include='src/features/setplay/**' src/features/setplay
    //   出力は web/coverage/(.gitignore 済み)。
    coverage: {
      provider: "v8",
      reportsDirectory: "coverage",
      reporter: ["text", "json-summary"],
    },
  },
});
