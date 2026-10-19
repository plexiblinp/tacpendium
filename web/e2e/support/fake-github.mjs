// M49-02: E2E 用の偽の GitHub(releases/latest だけ)。
//
// ★★E2E は本物の GitHub へ通信しない(指示書 §5)。E2E のバックエンドは debug ビルドであり、
//   TACPENDIUM_UPDATE_CHECK_URL でここへ向く(cmd/tacpendium/updatecheck_endpoint_debug.go。
//   本番のバイナリにはこの口が無い)。playwright.config.ts が webServer として起動する。
//
// ★既定は 404 を返す ——「確かめられなかった」になり、起動時の確認は静かに失敗する
//   (ログにだけ残る)。⇒ 本 spec 以外の画面に更新通知のバナーが出ない。
//
// 操作(spec から。support/app-update.ts):
//   POST /__control  {"status": 200, "tag": "v9.9.9"}  … 返す応答を切り替える
//                    {"status": 200, "tag": "v9.9.9", "body": "<!-- highlight-ja: … -->"}
//                    … body(リリースの本文)も返す(M49-03 目玉の一言)。無ければ body を返さない
//   GET  /__control                                    … 受けた releases/latest の回数と最後の要求ヘッダ
//
// ★本ファイルは spec ではない。node の標準ライブラリだけを使う(新規依存なし)。
import http from "node:http";

const port = Number(process.argv[2] ?? process.env.FAKE_GITHUB_PORT);
if (!Number.isInteger(port) || port <= 0) {
  console.error("usage: node fake-github.mjs <port>");
  process.exit(2);
}

const RELEASE_PATH = "/repos/plexiblinp/tacpendium/releases/latest";
let state = { status: 404, tag: "", body: undefined };
let calls = 0;
let lastHeaders = {};

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

http
  .createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (url.pathname === "/__control") {
      if (req.method === "GET") {
        send(res, 200, { calls, lastHeaders, state });
        return;
      }
      let raw = "";
      req.on("data", (c) => (raw += c));
      req.on("end", () => {
        try {
          const next = JSON.parse(raw || "{}");
          state = {
            status: Number(next.status ?? 200),
            tag: String(next.tag ?? ""),
            body: next.body === undefined ? undefined : String(next.body),
          };
          send(res, 200, state);
        } catch (e) {
          send(res, 400, { message: String(e) });
        }
      });
      return;
    }
    if (url.pathname === RELEASE_PATH && req.method === "GET") {
      calls += 1;
      lastHeaders = req.headers;
      if (state.status !== 200) {
        send(res, state.status, { message: "fake github" });
        return;
      }
      send(res, 200, {
        tag_name: state.tag,
        html_url: `https://github.com/plexiblinp/tacpendium/releases/tag/${state.tag}`,
        draft: false,
        prerelease: false,
        ...(state.body === undefined ? {} : { body: state.body }),
      });
      return;
    }
    send(res, 404, { message: "Not Found" });
  })
  .listen(port, "127.0.0.1", () => {
    console.log(`fake github listening on 127.0.0.1:${port}`);
  });
