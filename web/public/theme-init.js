// M50-01: 描画の前に <html> の `dark` を決める(React が動く前。白く光ってから暗くなる、を出さない)。
//
// ★インラインにしない理由: 本体の CSP は script-src 'self'(internal/api/middleware/security_headers.go)。
//   ⇒ 別ファイルにして <head> から同期で読む(vite.config.ts の themeInitScript が差し込む)。
// ★キー ・値の集合 ・クラス名 ・media query は src/lib/theme.ts と同じ。揃っていることは
//   src/lib/theme-init.test.ts が見る。本ファイルは scripts/check-browser-storage-keys.sh の走査に入っており、
//   localStorage の直の読み取りは同検査の DIRECT_ALLOW が許している(キー ui-theme-v1 は台帳と突き合わせる)。
// ★保存値は browser-storage.ts のヘルパが JSON で書く(`"dark"`)。⇒ JSON.parse してから見る。
// ★読めない ・壊れた値は「OS に従う」(system)。例外は外へ出さない(画面を落とさない)。
(function () {
  var pref = "system";
  try {
    var raw = window.localStorage.getItem("ui-theme-v1");
    var v = raw === null ? null : JSON.parse(raw);
    if (v === "light" || v === "dark" || v === "system") pref = v;
  } catch (e) {
    pref = "system";
  }
  var dark = pref === "dark";
  if (pref === "system") {
    try {
      dark = !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    } catch (e) {
      dark = false;
    }
  }
  var root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
})();
