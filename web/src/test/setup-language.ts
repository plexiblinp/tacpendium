// M51-01: Vitest の各テストファイルの前に読む(vite.config.ts の test.setupFiles)。
//
// ★なぜ要るか——起動時の言語はブラウザの言語から推定する(src/lib/language.ts)。jsdom は
//   navigator.languages を ["en-US", "en"] で固定して持つため、何もしないと実物の i18n を読む
//   テストがすべて英語で走る。既存のテストは日本語の文言で画面を確かめている。
//   ⇒ テストの既定を日本語のブラウザに揃える。英語の振る舞いはテストの中で言語を切り替えて見る。
Object.defineProperty(window.navigator, "languages", {
  configurable: true,
  get: () => ["ja-JP", "ja"],
});
Object.defineProperty(window.navigator, "language", {
  configurable: true,
  get: () => "ja-JP",
});
