/**
 * reloadPage はページを再読込する(M60-01 の入口の［再読み込み］)。
 *
 * ★1 関数のモジュールに分けてあるのは、テストから差し替えるためである
 *   (jsdom の `window.location.reload` は書き換えられない)。
 */
export function reloadPage(): void {
  window.location.reload();
}
