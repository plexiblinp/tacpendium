# ローカル devContainer——firewall の refresh の調査 (b) ・日本語フォントの追加 (c) 完了報告

| 項目 | 内容 |
|------|------|
| 作業 | (b) firewall の 60 秒 refresh を調べて直し方の案を出す（**`.devcontainer/` は Dockerfile 以外変えない**） ／ (c) 日本語フォントを Dockerfile に足す |
| 実施日 | 2026-10-17（UTC） |
| 実行環境 | **開発者の PC のローカル devContainer**（§1 で確認） |
| ブランチ | `claude/local-firewall-and-front`（起点 `fb31d388`）。★指示の例示名 `claude/devcontainer-firewall-and-font` とは違う。セッション開始時点で既に `claude/` のブランチ上にいた（main でも detached HEAD でもない）ため、作り直さずそのまま使った |
| 変更 | `.devcontainer/Dockerfile`（1 パッケージ ＋ コメント 3 行）・本報告・`docs/progress/progress-log.md`（索引 1 項） |
| 変えていないもの | `devcontainer.json` ・`init-firewall.sh` ・`verify-env.sh` ・許可先の一覧 ・`.claude/` ・ボード ・followup ・`docs/design/` |

---

## 1. 環境の確かめ（逐語）

各コマンドを単独の呼び出しで打った。

```
$ whoami
node
$ pwd
/workspaces/combomgr
$ test -f /.dockerenv && echo IN_CONTAINER || echo NOT_IN_CONTAINER
IN_CONTAINER
$ test -d /root/.ccr && echo CLOUD_AGENT_PROXY_PRESENT || echo NO_CLOUD_AGENT_PROXY
NO_CLOUD_AGENT_PROXY
$ test -f .devcontainer/devcontainer.json && echo HAS_DEVCONTAINER_DEF || echo NO_DEVCONTAINER_DEF
HAS_DEVCONTAINER_DEF
$ git branch --show-current
claude/local-firewall-and-front
```

- `devcontainer.json` の `"remoteUser": "node"` と `whoami` が一致する。
- `workspaceFolder` は `devcontainer.json` に書かれていない ⇒ 既定の `/workspaces/<リポジトリのフォルダ名>` ＝ `/workspaces/combomgr` で、`pwd` と一致する。
- ⇒ **クラウドではなく、ローカルの devContainer の中である。**

---

## 2. (b) firewall の refresh

### 2-1. 60 秒ごとの refresh を起こす仕組み

| 問い | 答え | 根拠 |
|---|---|---|
| **何が** | `postStartCommand` の後半が起こす無限ループ `while sleep 60; do sudo /usr/local/bin/init-firewall.sh refresh >/tmp/init-firewall-refresh.log 2>&1; done`。`flock -n /tmp/init-firewall-refresh.lock` で多重起動を防ぎ、`nohup` ＋ `( … & )` でバックグラウンドへ逃がす | `.devcontainer/devcontainer.json` の `postStartCommand` |
| **どこから** | VS Code（Dev Containers）の lifecycle runner が、**コンテナを起動するたび**に `postStartCommand` を実行する。前半 `sudo /usr/local/bin/init-firewall.sh`（full 初期化）と後半（ループ）は `;` で連結＝前半が失敗しても後半は走る設計 | 同上 ・コメント |
| **どの利用者の権限で** | `postStartCommand` 自体は `remoteUser` ＝ **`node`**。ループの中の `init-firewall.sh refresh` は **sudo で root**（sudoers `node ALL=(root) NOPASSWD: /usr/local/bin/init-firewall.sh`） | `.devcontainer/Dockerfile` の「ファイアウォールスクリプトの配置」 |
| **refresh が何をするか** | `allowed-domains` の ipset が在ることを確かめ、`ALLOWED_DOMAINS` を `getent ahostsv4` で引き直して **既存の ipset へ追い足すだけ**（ルール ・ポリシーには触らない ・fail-closed の trap も張らない）。ログは毎回**上書き**（`>`） | `.devcontainer/init-firewall.sh` の `if [ "${1:-}" = "refresh" ]` の塊 ・`refresh_domain_ipset` |

`postCreateCommand` は永続ボリュームの `chown` だけで、firewall には関わらない。

### 2-2. いま動いているか ⇒ **動いていない**

```
$ ps -eo pid,ppid,user,lstart,etime,cmd | grep -E 'init-firewall|flock|sleep 60' | grep -v grep
（出力なし）

$ ls -la /tmp/init-firewall*
-rw-r--r-- 1 root root 6978 Oct 17 03:18 /tmp/init-firewall-init.log

$ date; uptime; ps -o pid,lstart,cmd -p 1
Sat Oct 17 04:06:39 AM UTC 2026
 04:06:39 up 55 min,  0 user,  load average: 0.14, 0.13, 0.08
    PID                  STARTED CMD
      1 Sat Oct 17 03:16:40 2026 /bin/sh -c echo Container started trap "exit 0" 15  exec "$@" while sleep 1 & wait $!; do :; done -
```

- **ループのプロセスが無い**（`flock` ・`bash -c 'while sleep 60…'` ・`sleep 60` のいずれも無い）。
- **refresh のログ `/tmp/init-firewall-refresh.log` も、ロックファイル `/tmp/init-firewall-refresh.lock` も無い。**
- full 初期化のログ `/tmp/init-firewall-init.log`（03:18:05 ・コンテナ起動 03:16:40 の約 1.5 分後）は在り、末尾は全検証の通過である:

```
Firewall configuration complete
Verifying firewall rules...
Firewall verification passed - unable to reach https://example.com as expected
Firewall verification passed - able to reach https://api.github.com as expected
Firewall verification passed - reached https://auth.openai.com
Firewall verification passed - reached https://chatgpt.com
Firewall verification passed - reached https://api.openai.com
Firewall verification passed - reached https://api.anthropic.com
Firewall verification passed - reached OpenAI OAuth token endpoint (HTTP 400)
```

**★ロックファイルが一度も作られていない。** `/tmp` には 2026-10-11 からの残存物（`combomgr-govuln3-go-cache` 等）があり、**このコンテナの `/tmp` は再起動を跨いで残っている**。VS Code サーバのログのフォルダは `20261011T172500` ・`20261012T041914` ・`20261013T145315` ・`20261015T161202` ・`20261017T031802` の 5 つ＝**少なくとも 5 回起動している**。`flock` は開くときにロックファイルを作る（`O_CREAT`）ので、どれか 1 回でもループが `flock` まで届いていれば、`node` 所有のロックファイルが残っているはずである。⇒ **5 回の起動のどれでも、後半は `flock` まで届いていない**（または届く前に殺されている）。

#### 原因の見立て（★§2-2-1 の追記で H1 の一種に絞った）

lifecycle の出力（`postStartCommand` の標準出力 ・終了コード）は**ホスト側の「Dev Containers」ログにしか残らない**。コンテナの中の `~/.vscode-server/data/logs/20261017T031802/` を `postStart|init-firewall|flock` で検索したが、痕跡は 0 件だった。ipset も `node` からは読めない:

```
$ ipset list allowed-domains
ipset v7.17: Kernel error received: Operation not permitted
```

（`sudo` は `AGENTS.md` §10 により使っていない。sudoers が許すのは `init-firewall.sh` だけでもある。）

| 仮説 | 内容 | 支持 ・不支持 |
|---|---|---|
| **H1** | lifecycle runner が `postStartCommand` の終了時にプロセスグループ（または exec のセッション）ごと終わらせる。`nohup` が防ぐのは SIGHUP だけで、SIGTERM ・SIGKILL は防げない | devContainer で「`postStartCommand` から起こしたバックグラウンドのプロセスが消える」はよく知られた型。ただし `flock` がロックファイルを作るのは起動直後（数ミリ秒）なので、**ロックファイルまで無いことはこれだけでは説明しにくい** |
| **H2** | 後半そのものが実行されていない（前半の `sudo …init-firewall.sh` が戻らない／lifecycle runner が前半の後で打ち切る 等）。前半は `exec > >(tee /tmp/init-firewall-init.log) 2>&1` で `tee` を子に持ち、sudo（Debian bookworm の sudo 1.9.13p3）は pty 越しに中継する | **ロックファイルが一度も無い**ことと整合する。ただしコンテナの中からは確かめられない |

**確定させる手順（開発者向け）**: VS Code のコマンドパレット →「Dev Containers: Show Container Log」（またはリビルド ・再起動時の出力パネル「Dev Containers」）で、`Running the postStartCommand from devcontainer.json...` の後の出力と終了の行を見る。前半の `Firewall verification passed …` の後に何も無く次の段へ進んでいれば H1 ／ 前半の後で止まっているかタイムアウト ・エラーなら H2 である。**★ループを手で起こすと、その時点で症状が消えて調べられなくなる**ので、確かめてから起こすこと。

#### 2-2-1. 追記（同日）——ホストのログと再現実験 ⇒ **原因は「pty が閉じるときの SIGHUP が、`nohup` が効く前に子を殺す」**

**(1) ホストのログ**（開発者が Windows 側で取得。`%APPDATA%\Code\logs\20261017T121744\window1\exthost\ms-vscode-remote.remote-containers\remoteContainers-2026-10-17T03-17-54.941Z.log`。該当行の抜粋、行番号はファイルのもの）:

```
990: [03:18:03.377Z] Running the postStartCommand from devcontainer.json...
992: [03:18:03.377Z] Start: Run in container: /bin/sh -c sudo /usr/local/bin/init-firewall.sh; (nohup flock -n /tmp/init-firewall-refresh.lock bash -c 'while sleep 60; do sudo /usr/local/bin/init-firewall.sh refresh >/tmp/init-firewall-refresh.log 2>&1; done' >/dev/null 2>&1 &)
993: [03:18:03.589Z] No Docker DNS rules to restore
994: [03:18:03.616Z] Fetching GitHub IP ranges...
1169: [03:18:05.107Z] Firewall verification passed - unable to reach https://example.com as expected
  …（中略：残りの verification passed）…
1177: [03:18:05.575Z] Firewall verification passed - reached OpenAI OAuth token endpoint (HTTP 400)
1178: [03:18:05.585Z] Stop (2208 ms): Run in container: /bin/sh -c sudo /usr/local/bin/init-firewall.sh; (nohup flock … &)
1179: [03:18:05.965Z] Stop (2570 ms): Run in Host: … devContainersSpecCLI.js run-user-commands …
```

- 前半の検証の最後（05.575）から **10 ms で `Stop`**（05.585）。`Exit code` の行もエラーも無い ⇒ **`postStartCommand` は止まらず ・失敗もせず、普通に終わっている**。H2（後半が走らない ・前半が戻らない）は否定された。
- ⇒ 後半の `( … & )` は起動されたが、**`flock` がロックファイルを作るより前に死んでいる**。

**(2) 再現実験**（コンテナの中・`node` ・firewall にも sudo にも触れない。ループの形はそのままに、中身を無害な `while sleep 2; do :; done` へ、ロックファイルをスクラッチ領域へ替えた。終わった後に実験のプロセスはすべて止めた）:

| 起こし方 | ロックファイル | プロセス |
|---|---|---|
| ふつうのシェルから `/bin/sh -c "(nohup flock -n … &)"` | **作られた** | **生きている** |
| **pty の中**（`script -qec "/bin/sh …"`）で同じ形 ×3 回 | **作られない** ×3 | **死んでいる** ×3 |
| pty の中・`setsid nohup flock … &` | **作られない** | **死んでいる** |
| pty の中・同じ形の後に `sleep 0.3`（`sh` がすぐ終わらない） | 作られた | 生きている |
| pty の中・先頭に `trap '' HUP`（`sh` が SIGHUP を無視してから起こす） | 作られた | 生きている |

- **pty の中で `sh` がすぐ終わると、端末が閉じて同じプロセスグループへ SIGHUP が飛ぶ。** 後半の子はまだ `nohup` を exec していない（SIGHUP の無視が設定されていない）ので、そのまま死ぬ。**だからロックファイルすら作られない**——§2-2 の「5 回の起動で一度もロックファイルが無い」と一致する。
- `setsid` も同じ競争に負ける（`setsid()` を呼ぶ前に SIGHUP が届く）。**⇒ §2-4 案 A の当初の形（`setsid nohup …`）では直らない。**
- 効くのは「`sh` が SIGHUP を無視してから子を起こす」（`trap '' HUP`。無視の設定は fork ・exec を跨いで子へ継がれる）か、「`sh` がすぐ終わらない」の 2 つ。
- ★lifecycle runner が pty を使うことは VS Code 側のコードで確かめてはいない。ただし pty が無ければ（ふつうのシェルの行）子は生き残るので、実機の症状（ロックファイルが無い）を説明できるのは pty の場合だけである。

⇒ **分類としては H1 の一種**（起動の仕組みがループを道連れにする）。ただし「コマンドの終了後に殺す」のではなく「**終了の瞬間の SIGHUP が、`nohup` が効く前に届く**」競争である。

### 2-3. `proxy.golang.org` ・`sum.golang.org` の IP が変わるか

full 初期化の時点（`/tmp/init-firewall-init.log` 03:18:05）:

```
Resolving proxy.golang.org...
Adding 142.250.21.141 for proxy.golang.org
Resolving sum.golang.org...
Adding 142.251.24.141 for sum.golang.org
...
Resolving golang.org...
Adding 142.251.24.141 for golang.org
```

引き直し 1 回目（04:07:27）・2 回目（04:09:15）:

```
04:07:27
$ getent hosts proxy.golang.org   → 2404:6800:400b:c00e::8d proxy.golang.org
$ getent hosts sum.golang.org     → 2404:6800:400b:c00e::8d sum.golang.org
$ getent ahostsv4 proxy.golang.org → 142.251.24.141
$ getent ahostsv4 sum.golang.org   → 142.251.24.141

04:09:15
$ getent hosts proxy.golang.org   → 2404:6800:400b:c00e::8d proxy.golang.org
$ getent hosts sum.golang.org     → 2404:6800:400b:c00e::8d sum.golang.org
$ getent ahostsv4 proxy.golang.org → 142.251.24.141
$ getent ahostsv4 sum.golang.org   → 142.251.24.141
```

```
04:11:03
$ getent ahostsv4 proxy.golang.org → 142.251.24.141
$ getent ahostsv4 sum.golang.org   → 192.178.226.141     ★変わった

$ curl -4 -sS -o /dev/null -w '%{http_code}\n' --connect-timeout 5 --max-time 10 \
    --resolve sum.golang.org:443:192.178.226.141 https://sum.golang.org/
192.178.226.141 -> curl: (7) Failed to connect to sum.golang.org port 443 after 0 ms: Couldn't connect to server
000

04:11:29
$ curl -4 -sS -o /dev/null -w '%{http_code}\n' --connect-timeout 5 --max-time 10 \
    https://sum.golang.org/lookup/golang.org/x/text@v0.3.0
curl: (7) Failed to connect to sum.golang.org port 443 after 1 ms: Couldn't connect to server
000
```

**★★3 回目で実際に落ちた。** `sum.golang.org` が ipset に無い `192.178.226.141` へ回り、**名前で引いた `sum.golang.org` へは今つながらない**（firewall の REJECT。`after 1 ms`＝即時拒否）。refresh が動いていれば 60 秒以内に追い足されて回復するはずのものである。⇒ この状態では、go.sum に無いモジュールの取得（`go get` ・`go mod download` の checksum DB の照会）が失敗しうる。

- **`proxy.golang.org` の IPv4 は初期化時の `142.250.21.141` から `142.251.24.141` へ、`sum.golang.org` は `142.251.24.141` から `192.178.226.141` へ変わった。** ⇒ 名前の引き直しで IP は変わる（初期化から約 53 分で両方とも変化を観測）。
- `getent hosts` は IPv6 を先に返すが、IPv6 の外向きは `init-firewall.sh` が DROP にしており（ipset は IPv4 だけ）、Go ・curl は IPv4 へ落ちて届いている。
- **ipset に在るか**は `node` から読めない（§2-2）ので、`curl --resolve` で IP ごとの到達を見て間接に確かめた:

```
$ curl -4 -sS -o /dev/null -w '%{http_code}\n' --connect-timeout 5 --max-time 10 \
    --resolve proxy.golang.org:443:<IP> https://proxy.golang.org/
142.251.24.141 -> 200
142.250.21.141 -> 200
$ curl -4 -sS -o /dev/null -w '%{http_code}\n' --connect-timeout 5 https://example.com
curl: (7) Failed to connect to example.com port 443 after 13 ms: Couldn't connect to server
000
```

- ⇒ **`proxy.golang.org` が 04:09 まで届いていたのは偶然である**: 新しい `142.251.24.141` は、初期化のときに `sum.golang.org` と `golang.org` の IP として ipset に入っていた。**refresh が動いていないので、`proxy.golang.org` の名前で追い足されたわけではない。** そして `sum.golang.org` は 04:11 に実際に ipset に無い IP へ回り、落ちた（上の 3 回目）。**次の再起動（full 初期化）まで直らない。**

### 2-4. 直し方の案（★`.devcontainer/` は変えていない。直すかは開発者）

| 案 | 中身 | 利点 | 欠点 | 変える行 |
|---|---|---|---|---|
| **A**（最小） | ループを `init-firewall.sh` の新しいモード `loop` へ移す（`flock` ・`sleep 60` ・refresh をスクリプトの中で回し、各回の結果を**時刻つきで追記**、起動時に 1 行「loop started」を書く、ログは一定行で切り詰め）。`postStartCommand` は `trap '' HUP; sudo /usr/local/bin/init-firewall.sh; sudo /usr/local/bin/init-firewall.sh loop >/dev/null 2>&1 < /dev/null &` にする（**★先頭の `trap '' HUP` が要**。§2-2-1 の再現で `setsid nohup` だけでは負けることを確かめた。無視の設定は子へ継がれるので `nohup` も不要になる） | 変更が小さい。sudoers は**変えなくてよい**（同じスクリプトのパス）。ログに「起きたか ・いつ最後に回ったか」が残り、§2-2 のような見えない停止が無くなる | **lifecycle runner に依存する点は残る**（VS Code が起こし方を変えれば再び壊れうる）。root のループが常駐する | `devcontainer.json` の `postStartCommand` ／ `init-firewall.sh` の `refresh` の塊の隣に `loop` の塊を足す |
| **B**（寿命をコンテナに結ぶ） | `devcontainer.json` に `"overrideCommand": false`、Dockerfile に root の `ENTRYPOINT`（例 `/usr/local/bin/firewall-entrypoint.sh`）を置き、full 初期化 → ループをコンテナの PID 1 の配下で回す。最後に `exec sleep infinity` 相当で常駐 | **VS Code ・lifecycle runner に依存しない**。コンテナが生きている限りループも生きる。root で動くので sudo が要らない | 変更が大きい（新しいファイル ＋ Dockerfile ＋ devcontainer.json）。entrypoint が落ちるとコンテナが起きない（fail-closed の設計と合わせる要あり）。VS Code の既定の起動の仕方から外れる | `devcontainer.json`（`overrideCommand` ・`postStartCommand` の後半を消す）／ Dockerfile（`COPY` ・`ENTRYPOINT`）／ 新しいスクリプト |
| **C**（名前で許可する別の仕組み） | dnsmasq を DNS の中継にし、`ipset=/proxy.golang.org/sum.golang.org/…/allowed-domains` で**名前を引いたその場で答えの IP を ipset へ入れる**。`resolv.conf` を `127.0.0.1` へ向ける | **IP の古さが原理的に起きない**（ローテしても引いた瞬間に入る）。ループが要らない | **新しいパッケージ（dnsmasq）＝`AGENTS.md` §6 の提案が要る**。`resolv.conf` の差し替え ・Docker の内部 DNS（127.0.0.11）との兼ね合い ・dnsmasq の起動をどこでするか（結局 A か B の問題が残る）。部品が増える | Dockerfile（パッケージ）／ `init-firewall.sh`（dnsmasq の設定 ・起動 ・`ALLOWED_DOMAINS` から設定を生成）／ `devcontainer.json` |
| **D**（補助・観測） | refresh が成功のたびに `/tmp/init-firewall-refresh.heartbeat` へ時刻を書き、`.devcontainer/verify-env.sh` が「heartbeat が無い／ 3 分より古い」を警告する | どの案とも併用できる。**止まったことに人が気づける**（今回は誰も気づいていなかった） | 単独では直らない | `init-firewall.sh` の `refresh` の塊 ／ `verify-env.sh` に 1 チェック |

**推奨: A ＋ D**（§2-2-1 の追記を受けて更新）。理由＝(1) 変更が 2 ファイルで小さく sudoers を変えない、(2) 原因は SIGHUP の競争であり、`trap '' HUP` で消えることを再現で確かめた、(3) D のログ ・heartbeat で直ったかが次の起動で分かる。**最小の応急処置なら、今の `postStartCommand` の先頭に `trap '' HUP; ` を足すだけでも効く**（再現の最後の行と同じ形）。VS Code 側の挙動に左右されたくないなら B へ進む。C は依存の提案が要るので、IP の古さが A ・B でも頻繁に問題になるときの次の段とする。

**★どの案でも、許可先の一覧（`ALLOWED_DOMAINS`）は広げない。**

---

## 3. (c) 日本語のフォント

### 3-1. 変更

既存の `apt-get install` の 1 つの `RUN` に 1 行足した（新しい `RUN` は作っていない）。並びはフォントの `fonts-liberation` の直後。apt のパッケージは本 Dockerfile では版を固定していない（`fonts-liberation` ・`chromium` 等すべて無指定）ので、それに従って版は付けていない。

```diff
@@ -37,6 +37,9 @@ ARG USERNAME=node
 # Playwright E2E: devContainer には Debian 版 Chromium を同梱し、実行時の
 # ブラウザダウンロードを不要にする。後続は Chromium の実行依存ライブラリ
 # (pnpm dlx playwright install-deps chromium が要求するパッケージ一覧 + ldd 確認済みリスト)。
+# fonts-noto-cjk: E2E のスクリーンショット等で日本語を描くための CJK フォント。
+#   無いと fc-list :lang=ja が 0 件で、日本語が豆腐(□)で描かれる。
+#   --no-install-recommends のため fonts-noto-cjk-extra は入らない。
 RUN apt-get update && apt-get install -y --no-install-recommends \
@@ -58,6 +61,7 @@ RUN apt-get update && apt-get install -y --no-install-recommends \
     python3-markdown-it \
     chromium \
     fonts-liberation \
+    fonts-noto-cjk \
     libasound2 \
```

変更前の実測:

```
$ fc-list :lang=ja | wc -l
0
$ dpkg-query -W fonts-liberation fontconfig
fontconfig	2.14.1-4
fonts-liberation	1:1.07.4-11
```

### 3-2. イメージがどれだけ大きくなるか（★見込み。実測していない）

- Debian bookworm の `fonts-noto-cjk`（`1:20220127+repack1-1`）は、**ダウンロード約 60 MB ・展開後（Installed-Size）約 90 MB** の見込み（Noto Sans CJK ・Noto Serif CJK の OTC 一式）。⇒ **イメージは約 90 MB 増える**見込み。
- ★**実測できなかった理由**: イメージ作成時に `/var/lib/apt/lists/*` を消しているので `apt-cache show` が使えず、`packages.debian.org` は firewall の許可先に無い（広げない方針）。数字は手元の知識による見込みである。
- 依存: `fonts-noto-cjk` は `fontconfig` 系にしか依存せず（既に入っている）、`--no-install-recommends` で `fonts-noto-cjk-extra`（さらに数百 MB）は入らない。
- 作り直した後の実測:

```
dpkg-query -W -f='${Version} ${Installed-Size} KiB\n' fonts-noto-cjk
docker image ls   # ホスト側。作り直しの前後で SIZE を比べる
```

**★依存の扱い**: `AGENTS.md` §6 の「新規依存は開発者に提案してから」は、本件では**開発者の指示そのもの**（フォントのパッケージを足す）であるため提案を兼ねる。ライセンスは SIL Open Font License 1.1（devContainer のイメージにだけ入り、配布物 ・リポジトリには入らない）。

### 3-3. 作り直した後の確かめ方（★作り直しは開発者が行う）

1. VS Code「Dev Containers: Rebuild Container」。
2. `fc-list :lang=ja` に **1 件以上**出る（例 `Noto Sans CJK JP` ・`Noto Serif CJK JP`）:
   ```
   fc-list :lang=ja | wc -l        # 1 以上
   fc-match 'sans-serif:lang=ja'   # NotoSansCJK-Regular.ttc が選ばれる
   ```
3. E2E のスクリーンショットで日本語が描かれる: 日本語の UI を持つ画面の spec を 1 本 `make e2e-only P=<spec 名>` で回し（★`playwright` を直接叩かない＝`D-599`）、`web/test-results/` ・レポートのスクリーンショットで日本語が □ でなく文字として出ていることを目で見る。

---

## 4. 検査 ・差分

### 4-1. `git diff --stat`

```
$ git diff --cached --stat
 .devcontainer/Dockerfile                           |   4 +
 ...ontainer-firewall-and-font-completion-report.md | 246 +++++++++++++++++++++
 docs/progress/progress-log.md                      |   5 +
 3 files changed, 255 insertions(+)
```

（行数は §2-3 の 3 回目 ・本節を書き足す前の時点。ファイルは上の 3 つだけで、`.devcontainer/` は Dockerfile 以外に触れていない。）

★作業ツリーには、セッション開始の時点から `.gitignore` の未コミットの変更（`/tacpendium-setplay/` の 1 行）があった。本作業のものではないので**ステージしていない**。

### 4-2. 回した検査

| 検査 | 結果 |
|---|---|
| `bash scripts/check-artifact-integrity.sh` | exit 0 ・「結果: 違反なし」 |
| `bash scripts/check-progress-log-index.sh` | exit 0 ・「OK 検査した 192 件すべてが progress-log に現れる(ALLOW 除外 22 件)」 |
| `bash scripts/check-doc-inventory.sh` | exit 0（情報提供型）。本報告は型に無いファイルとして出ていない |
| `bash scripts/check-md-emphasis.sh <本報告> docs/progress/progress-log.md`（書き込み時モード） | 本報告は 0 行。検出 1 行は `docs/progress/progress-log.md:910`＝**本作業の前から在る行**（本作業の追記は末尾） |
| `bash scripts/check-md-emphasis.sh`（既定モード） | exit 1 ・「現在 447 行 / ベースライン 110 行」。対象はコミット済みの `fb31d388` で本作業の差分を含まない ⇒ **本作業の前から在る増加**（本作業では直していない） |

Go のテスト ・Vitest ・E2E は回していない。触った面が devContainer の Dockerfile と文書だけで、`docs/process/rules-work-map.md` のどの「回す」行にも当たらず、しかも Dockerfile の変更は**イメージを作り直すまで効かない**ため（効果の確かめは §3-3）。

---

## 5. 残課題（開発者 ・設計卓へ）

1. **(b) refresh が一度も動いていない**（§2-2）。**本調査中（04:11）に `sum.golang.org` が許可外の IP へ回って実際につながらなくなった**（§2-3）。当面の回避はコンテナの再起動（`postStartCommand` の full 初期化で引き直される）。memory ・運用の文書が前提にしている「60 秒ごとに自動で回復する」は、少なくともこのコンテナでは成り立っていない。**原因はホストのログと再現実験で「pty が閉じるときの SIGHUP が `nohup` より先に届く」に絞った**（§2-2-1）。直すかと案の選択は開発者（§2-4、推奨 A ＋ D、最小なら先頭に `trap '' HUP; `）。
2. (c) フォントのサイズは見込みであり、作り直しの後に §3-2 のコマンドで実測が要る。
3. 本作業は番号を持たない（自採番していない）。ボード ・followup への登録が要るなら設計卓の手番である。
