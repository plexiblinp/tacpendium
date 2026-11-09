// M53-08: Vitest の各テストファイルの前に読む(vite.config.ts の test.setupFiles)。
//
// ★なぜ要るか——zod 4 の既定の文言を zod 3 のものへ戻す設定(src/lib/zod-messages.ts)は、
//   アプリでは入口の src/main.tsx が読み込む。テストは main.tsx を通らないため、ここで読み込む。
//   ⇒ 何もしないと、スキーマの表のテスト(features/combo/schema.behavior.test.ts ほか)が
//     zod 4 の既定の文言で走り、画面と違う文言を見ることになる。
import "@/lib/zod-messages";
