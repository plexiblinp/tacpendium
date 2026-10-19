# 投入プロンプト: ローカルの devContainer——firewall の refresh の調査 ・日本語のフォント

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（`docs/handover/session-prompts/` の型） |
| バージョン | 1.0.0（2026-10-16・`D-1153`） |
| 宛先 | **開発者の PC のローカルの devContainer の中の Claude Code**（**Claude Code on the web ではない**） |
| 題 | (b) devContainer の中で `proxy.golang.org` 等に届かなくなる原因を調べ、直し方の案を出す ／ (c) devContainer に日本語のフォントを足す |
| 目的 | (b) **devContainer の中で Go のモジュールが取れず、govulncheck も止まることがある**（`init-firewall.sh refresh` を手で打つと直る。60 秒ごとの refresh が動いていない見込み）。(c) **devContainer に日本語のフォントが無く、E2E のスクリーンショットや画面の確認で日本語が正しく描かれない** |
| 前提 | (1) **ローカルの devContainer の中で動いていること**（下の「最初にすること」で確かめる）。(2) `.devcontainer/` の変更は開発者が判断する＝(b) は案を出すまで、(c) は Dockerfile に足す（イメージの作り直しは開発者）。**どれかが崩れていたら、作業を始めずに報告する** |
| 追跡 | followup `devcontainer-firewall-refresh-not-running` ・`devcontainer-japanese-font` |
| 実施時期 | 開発者がローカルで作業できるとき |
| 使い方 | 下の `---- ここから ----` から `---- ここまで ----` までを、**ローカルの devContainer の中で起こした** Claude Code へそのまま貼る |

## 補足（プロンプトには含めない）

- **なぜローカルか**＝クラウドのコンテナは firewall の仕組み（`init-firewall.sh`）を持たず、イメージも別物。ローカルの devContainer でしか再現 ・確認できない。
- 環境の確かめの手がかり＝クラウドの Claude Code は作業ディレクトリが `/home/user/...` で、`/root/.ccr/` が在る（エージェントのプロキシ）。ローカルの devContainer は `.devcontainer/` の定義どおりの利用者 ・パスで動く。

---

## 投入プロンプト

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の開発環境の担当です。**開発者の PC のローカルの devContainer の中**で、devContainer の 2 つの課題を扱います。

## 最初にすること（★環境の確かめ。合わなければ止める）

次をそれぞれ単独の呼び出しで打ち、結果を報告に貼る。

```
whoami
pwd
test -f /.dockerenv && echo IN_CONTAINER || echo NOT_IN_CONTAINER
test -d /root/.ccr && echo CLOUD_AGENT_PROXY_PRESENT || echo NO_CLOUD_AGENT_PROXY
test -f .devcontainer/devcontainer.json && echo HAS_DEVCONTAINER_DEF || echo NO_DEVCONTAINER_DEF
```

- **`CLOUD_AGENT_PROXY_PRESENT` が出たら、ここはクラウド（Claude Code on the web）である。** 作業を始めずに開発者へ「このセッションはクラウドで動いています。ローカルの devContainer で起こし直してください」と伝えて止まる。
- `NOT_IN_CONTAINER` が出たら、devContainer の外（ホストの OS）である。同じく止まって開発者に聞く。
- `whoami` ・`pwd` が `.devcontainer/devcontainer.json` の `remoteUser` ・`workspaceFolder` と合うかを確かめる。合わなければ開発者に聞く。
- 次に `git branch --show-current` を打つ。`main` か空（detached HEAD）なら、開発者に「`claude/devcontainer-firewall-and-font` を作ってよいか」を聞いてから進める（ローカルでは開発者が自分でブランチを作ってもよい）。

## 立ち位置

- **`docs/process/parallel-board.md` と `docs/handover/followup-backlog.md` を編集しない**（書き手は設計卓だけ）。番号を自分で振らない。
- **`.claude/settings.json` ・`.claude/hooks/` を変えない。**
- **firewall の許可先を広げて「届くようにする」ことで済ませない**（許可先の一覧は安全のための境界）。
- 出力は**完了報告 1 本**＝`docs/progress/20261016-local-devcontainer-firewall-and-font-completion-report.md`。`docs/progress/progress-log.md` に索引の行を 1 行足す。

## やること

### (b) firewall の refresh（調べて案を出す。直すかは開発者）

1. `.devcontainer/devcontainer.json` の `postStartCommand` ・`postCreateCommand` と、`.devcontainer/init-firewall.sh` を読み、**60 秒ごとの refresh を起こす仕組み**（何が ・どこから ・どの利用者の権限で起こすか）を書き出す。
2. **今それが動いているか**を確かめる（プロセスの一覧 ・ログの置き場 ・最後に動いた時刻）。動いていなければ、なぜ動いていないか（起動の失敗 ・権限 ・`sudo` の設定 ・シェルの終了で一緒に終わる 等）を、**出力の逐語**つきで書く。
3. `proxy.golang.org` ・`sum.golang.org` の名前を引き直したときに IP が変わるか（`getent hosts` を 2 回 ・間を置いて）と、許可の一覧（`ipset` 等）にその IP が在るかを確かめる。
4. **直し方の案を 2 つ以上**（例＝refresh を `postStartCommand` から切り離してサービスとして起こす ／ 名前で許可する別の仕組み ／ 失敗をログに残す）。それぞれの利点 ・欠点 ・変える行。**`.devcontainer/` は変えずに案として報告する。**

### (c) 日本語のフォント（足す）

1. `.devcontainer/Dockerfile` に日本語のフォントのパッケージ（例＝`fonts-noto-cjk`）を足す。**既存の `apt-get install` の行の並びと書き方に合わせる**（新しい `RUN` を増やさない ・既存の版の固定の方針に従う）。
2. 足すことでイメージがどれだけ大きくなるかの見込み（パッケージのサイズ）を書く。
3. **イメージの作り直しは開発者が行う。** 作り直した後の確かめ方（`fc-list :lang=ja` の出力に 1 件以上 ・E2E のスクリーンショットで日本語が描かれる）を報告に書く。

## 完了条件

- 環境の確かめの出力がある（ローカルの devContainer であることが分かる）。
- (b) の 1〜4 と、(c) の 1〜3 がある。
- `git diff --stat` を報告に貼る（`.devcontainer/Dockerfile` ・報告 ・progress-log だけのはず。**(b) で `.devcontainer/` の他のファイルを変えていない**）。
- コミットして push する（ローカルの push の規則に従う。`claude/` のブランチへ単一形で）。

## やらないこと

- クラウドのセッションで作業すること ／ firewall の許可先を広げること ／ `.devcontainer/` の Dockerfile 以外の変更（(b) は案だけ）／ ボード ・followup ・`docs/design/` の編集 ／ 番号の自採番。

---- ここまで ----

---

*以上、投入プロンプト 1.0.0。*
