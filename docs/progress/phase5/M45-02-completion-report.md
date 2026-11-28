# M45-02 完了報告：テスト基盤 ・CI（`-count=1` ・本番の配信を通る E2E ・型検査 ・debug タグ ・ポート ・flaky）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M45-02-test-infra-and-ci.md` v1.2.0 |
| 実行 | `/ipf M45-02`（`implement_plan_full`）。§3.3 の実査を Plan Mode で示し、§9.4 の 5 点とブラウザの口・ブランチの扱いを開発者が選んだあとで実装に入った |
| 始めの状態 | detached HEAD（`295fbfe`＝Merge PR #337。main と同一）。これを着手基点にした |
| 使ったブランチ | `claude/m45-02-work`。`git branch claude/m45-02-work` で作り、切り替えなかった（`checkout`/`switch` は deny）。コミットのたびに、同じ手番で `git branch -f claude/m45-02-work HEAD` と `git push origin claude/m45-02-work` を打った（開発者の指示「リモートへのコミット自体は可能ですね？なら実行していいです」） |
| 実施日 | 2026-10-04 |
| 段 | 段 (ii)（`web/` ・`cmd/` に触れた） |
| スキーマ ・マイグレ | **変更なし** ・消費なし |
| API ・画面 | **変更なし**。本番（非 debug）ビルドの挙動も変えていない（`cmd/tacpendium` の変更は debug ビルドにだけ効く口） |
| 新規依存 | なし（`go.mod` の差分 0。`web/package.json` は scripts の 1 行だけ） |
| CHANGE | 起票しない（番号を振らない＝`D-293`）。DES-002 §11.3 ・§12 に当たる見込みの変化は設計伝達レポート §1 に書く |

---

## 1. 要約

| # | スラッグ | やったこと |
|---|---|---|
| 1 | `stop-test-hook-lacks-count-1` | `Makefile` の `test-go` ・`test-go-debug` を `-count=1` にした。Stop フックは `make test-go` を呼ぶので同じく効く（§9.4-5 (a)）。CI は元から `-count=1`。手順書（`AGENTS.md` §11 ・`rules-commands-and-env.md`）の例も直した |
| 2 | `ci-count1-machine-check` | `scripts/check-go-test-count1.sh` を新設。`Makefile` のレシピ ・`.github/workflows/*.yml` ・Stop フック ・手順書のコード例の `go test` が `-count=1` を持つかを見る。自己検査は陰性 1 ・陽性 5 |
| 3 | `e2e-does-not-exercise-production-static-serving` | `-tags=debug,embed_web` のサーバを E2E のバックエンド + 2000 のポートで起こし、spec `m45-02-production-static-serving` をそこへ向けた（§9.4-1 (b)）。既存の spec は変えていない |
| 4 | `e2e-build-step-lives-only-in-playwright-config` | ビルドの中身を `Makefile` の `e2e-build`（フロント ・debug のバイナリ ・embed のバイナリ）へ出した。**呼ぶのは webServer のまま**なので、どの経路から起こしても再ビルドされる（CHANGE-135 §5-1 の制約を保った） |
| 5 | `e2e-specs-not-type-checked` | `web/package.json` に `typecheck:e2e`（`tsc -p e2e --noEmit`）。CI の web-test job で回す。**着手時に眠っていた型誤り 1 件を直した**（`m27-02a` が `deleteTags` に id の配列を渡し、後片付けが黙って空振りしていた） |
| 6 | `e2e-retry-absorption-normalized-in-acceptance-criteria` | `retries: 1` は残し、`failOnFlakyTests: true` を足した（§9.4-2）。再試行で通ったテストが 1 件でもあれば非 0 で終わり、末尾に「N flaky」とその名前が出る |
| 7 | `playwright-test-leaves-ports-occupied` | **根を実測で特定した**（§3.2）。Playwright が突然死ぬ（SIGKILL 等）と webServer が 3 本とも残る。各サーバを `exec` ＋ `setpriv --pdeathsig TERM` で起こし、親の死で止まるようにした。`make e2e` ・`e2e-only` の最後に `scripts/e2e-ports-free.sh` を回す |
| 8 | `debug-tag-tests-not-in-ci` | CI に `go-test-debug` job（`go test -count=1 -tags=debug ./...`）を並列で足した |
| 9 | `m31-02-tag-field-drag-e2e-flaky` | **根を実測で特定した**（§3.3）。popover の開くアニメの途中で座標を測っていた。測る前に `Animation.finished` を待つようにした。待ち時間の延長 ・再試行ではない。アプリは変えていない |
| 10 | `shellcheck-not-in-devcontainer` | 提案だけ（§9.4-3）。設計伝達レポート §4 に書く |
| 3.3-7 | web の lint ・型検査 | CI に無かった。`pnpm lint`（`tsc --noEmit`。`web/src`）を 5 と同じ段に足した（§9.4-4）。eslint は依存の追加なので提案だけ |

## 2. 開発者の選択（Plan の承認の引用）

Plan Mode の中で選択肢を示し、開発者が次を選んだ（2026-10-04）。続いて Plan（ExitPlanMode）が承認された。

| 問い | 開発者の回答 |
|---|---|
| §9.4-1: 本番の配信を通る E2E の形 | 「**(b) 1 本足す (推奨)**」 |
| §9.4-2: E2E の再試行 | 「**retries 1 + flaky で赤 (推奨)**」 |
| §9.4-5: Stop フックの Go のテスト（実測 `-count=1` で 35 秒） | 「**(a) フックも -count=1 (推奨)**」 |
| §9.4-4: CI の web の lint ・型検査 | 「**tsc 2 本を同じ段へ (推奨)**」 |
| §9.4-3: shellcheck を devContainer に入れるか | 「**提案だけ残す (推奨)**」 |
| embed 版の起動時のブラウザの抑え方 | 「**debug 限定の env 口 (推奨)**」 |
| detached HEAD でのコミットの置き場 | 「ブランチ作成はできますか？できなければ…セッション作り直します」→ 作成はできるが切り替えはできないと答え、Plan の承認時に「claude ブランチがあなたの手で作成できなかった場合は、main コミットは禁止です。また変更が宙に浮くことになるので停止してください」→ 作成と push ができることを確かめて報告し、「リモートへのコミット自体は可能ですね？なら実行していいです」 |

## 3. 着手前の確認と、実装中の実測（指示書 §3.3）

### 3.1 §1.2 の 10 行は HEAD `295fbfe` でも成り立っていた

- 1: `Makefile:152-153` の `test-go` ・`:192-193` の `test-go-debug` に `-count=1` が無い。`pr-checks.yml:197` のコメントの行番号「Makefile:63」は失効していた。
- 3: 報告は「Vite の開発サーバを通る」と書いていたが、**実際は `vite preview`**（ビルド済みの dist ＋ `/api` の proxy）だった。Go の静的配信を通らないことは同じ。
- 5: `tsc -p e2e --noEmit` を実測すると EXIT=2、1 件（`m27-02a-reachability.spec.ts:72`）。
- 3.3-7: CI は `go vet` ・`gofmt` ・`go build` ・`go test` ・`vitest` だけで、型検査も lint も無かった。

E2E の基準値（変更前に前景で回した。§6 と比べる）:

```
make e2e  → EXIT=0
461 passed (8.5m)   ※ 実測 511 秒
failed 0 / flaky 0（ログに "failed" ・"flaky" の行が 0 件）
```

★基準値のときに「ポートは空いている」と書いたが、**`ss` がこの環境に無く、確かめは空回りしていた**（`grep` が空になっただけ）。開発者へは訂正済み。以後の確かめは `/dev/tcp` で接続して見る（`scripts/e2e-ports-free.sh`）。

### 3.2 ポートが残る根（項目 7）

旧構成（`git show 295fbfe:web/playwright.config.ts` の一時コピー）で、全数を走らせている最中に信号を送った。

| 送り方 | 終了コード | 8 秒後の 47390 ・5273 ・48390 |
|---|---|---|
| プロセスグループへ SIGINT（Ctrl-C と同じ） | 0（「1 interrupted」） | すべて closed |
| 最上位の pnpm だけへ SIGTERM | 1 | すべて closed |
| **Playwright の本体（`cli.js test`）へ SIGKILL** | 137 | **3 本とも STILL OPEN**（偽の GitHub ・`go run` の子のサーバ ・vite preview が init の子として残った） |

⇒ **残るのは Playwright 自身が突然死んだときだけ**（Ctrl-C ・SIGTERM では Playwright が webServer を止める）。webServer は別のプロセスグループで起こされるため、止める者が居なくなる。

新構成で同じことをした:

| 送り方 | 終了コード | 47390 ・5273 ・48390 ・49390 |
|---|---|---|
| Playwright の本体へ SIGKILL | 137 | **すべて closed**（`e2e-ports-free.sh` も `free`） |
| プロセスグループへ SIGINT | 0 | すべて closed |

★途中で 1 度、実験の組み方を誤った（`setsid` が fork したため取った PID がすぐ消え、信号が届いていなかった）。その回の「pnpm を挟むと残る」という見立ては撤回した。上の表は、ジョブ制御でプロセスグループを確かめてから取り直したものである。

### 3.3 タグ欄のドラッグの flaky の根（項目 9）

**直す前の失敗率**（再試行なし）:

```
make e2e-only P="m31-02-tag-field-drag --repeat-each=20 --retries=0"
  1 failed
  119 passed (2.7m)
✘ 下へ枠外までドラッグしても文字選択が消えない
  Error: 枠内で文字選択が出来ていない: {"start":0,"end":0}   at support/drag-selection.ts:119
```

**診断**（一時の spec。コミットしていない）。ページの中でイベントを記録し、spec と同じ手順を新しいコンテキストで 200 回回して、失敗を 2 回捉えた（どちらも「下」）。1 回分の逐語:

```
DIAGFAIL dir=下 sel={"start":0,"end":0} b={"x":349.60,"y":400.50,"width":779.80,"height":38.23} after={"x":350,"y":408,"width":816,"height":40} press={"x":357.60,"y":419.61}
    378.4 focusin tgt=INPUT
    390.9 selchange 0,0 moves=1
    416.0 selchange 7,7 moves=1
    460.8 pointerdown@358,420 tgt=INPUT
    461.3 mousedown@357,419 tgt=INPUT
    473.9 gotpointercapture@434,420 tgt=INPUT
    476.8 selchange 0,7 moves=3
    544.3 selchange 0,0 moves=7
    638.9 pointerup@1121,420 tgt=INPUT
```

読み方:

- spec は開いた直後に入力欄を測っている。そのとき popover は開くアニメ（`zoom-in-95` ・`slide-in-from-top-2`。`components/ui/popover.tsx`）の途中で、**測った矩形は最終位置より 7.5px 上 ・36px 狭い**（別の診断 150 回でも、測った時点のアニメは 150 回すべて `running`）。
- その「中央」の高さ（419.6）でドラッグすると、ポインタは最終位置の入力欄（y=408〜448）の**上端から 11.6px**、つまり文字の行の上端ぎりぎりを通る。
- 1 行の `<input>` では、ポインタが行より上へ出ると **native の挙動として**選択の終点が先頭（0）へ動く。アニメが終わる瞬間（ドラッグの途中 ＝ moves=7）に、サブピクセルの差で「行より上」と判定されることがある。
- **先頭で押す「右」「下」は始点が 0 なので (0,0) へ collapse して落ちる。末尾で押す「左」「上」は (0,7) になり通る。** 過去の観測（落ちるのは「右」と「下」だけ）と一致する。
- アプリの不具合ではない（利用者は動き終わった欄を狙う）。`web/src` は変えていない。

**直し方**: `support/drag-selection.ts` に `waitForPopoverSettled`（popover の中身の `getAnimations()` の `finished` をすべて待つ）を足し、共有の `expectSelectionSurvivesDragOut` と、2 本の spec の寿命テスト（開いた直後に測っていた）で呼ぶ。**時間を延ばしたのでも再試行でもなく、「アニメが終わった」という状態を待つ。**

**直した後**（再試行なし）:

| 対象 | 直す前 | 直した後 |
|---|---|---|
| 診断の spec（「右」「下」・新しいコンテキスト） | 2 failed / 200 | **300 passed / 300**（`--repeat-each=150`） |
| 実際の spec（`m31-02` の 2 本） | 1 failed / 120（タグ欄 ×20） | **800 passed / 800**（`--repeat-each=50`。所要 14.9 分） |

## 4. 実装

| 面 | ファイル | 変更 |
|---|---|---|
| ビルド | `Makefile` | `test-go` ・`test-go-debug` に `-count=1`。`e2e-build` を新設。`e2e` ・`e2e-only` は最後に `e2e-ports-free.sh`（テストの終了コードは保つ。`E2E_RUN_AND_CHECK_PORTS`）。「ビルドを Makefile へ移さないこと」の注記を新しい形に書き直した |
| フック | `.claude/hooks/stop-test.sh` | 注記だけ（`make test-go` 経由で `-count=1`。所要の実測。直に `go test` を呼ばないこと） |
| CI | `.github/workflows/pr-checks.yml` | web-test job に `Type check (web/src)` ・`Type check (E2E specs)`。`go-test-debug` job を新設（restore だけのキャッシュ ・summary）。`:197` の失効コメントを直した |
| E2E の設定 | `web/playwright.config.ts` | backend は `make e2e-build` の後にバイナリを `exec`。embed のサーバを足した。vite preview はビルドしない（`.bin/vite` を直に exec）。全サーバを `setpriv --pdeathsig TERM` 付きで exec（無い環境では付けない）。`failOnFlakyTests: true` |
| E2E | `web/e2e/m45-02-production-static-serving.spec.ts`（新規） | embed のサーバで: index が `no-cache` で `#root` を持ち `/@vite/client` を持たない ／ `/assets/*.js` が `immutable` ／ SPA のルートが index へフォールバック ／ 欠けた `/assets` は 404 ／ 同じオリジンの `/api` ／ 画面のオリジンと全要求が embed のオリジン |
| E2E | `web/e2e/support/drag-selection.ts` ・`m31-02-*.spec.ts` 2 本 | `waitForPopoverSettled`（§3.3） |
| E2E | `web/e2e/m27-02a-reachability.spec.ts` | `deleteTags(request, tags)` へ直した（型誤り ＝ 後片付けの空振り） |
| web | `web/package.json` | scripts に `typecheck:e2e` の 1 行 |
| Go（debug だけ） | `cmd/tacpendium/browser_launch_{debug,release}.go`（新規）・同 `_test.go`（新規）・`main.go` | `browserLaunchSuppressed()`。debug は `TACPENDIUM_NO_BROWSER=1` で true、release は常に false。`main.go` は `launchBrowser` の条件に 1 つ足しただけ。形は `updatecheck_endpoint_{debug,release}.go`（M49-02）に倣った |
| 検査 ・道具 | `scripts/check-go-test-count1.sh` ・`scripts/e2e-ports-free.sh`（新規） | §1 の 2 ・7 |
| 文書 | `docs/process/rules-commands-and-env.md` ・`rules-work-map.md` ・`rules-machine-checks.md` ・`web/CLAUDE.md` §3 ・`AGENTS.md` §11 | 手順の更新（§7） |

**変更の統計**（新規ファイルが `+` だけであることを読んだ。deletions のある新規ファイルは無い）:

```
$ git diff --stat 295fbfe
 .claude/hooks/stop-test.sh                       |   4 +
 .github/workflows/pr-checks.yml                  |  69 +++++++-
 AGENTS.md                                        |   2 +-
 Makefile                                         |  45 ++++--
 cmd/tacpendium/browser_launch_debug.go           |  16 ++
 cmd/tacpendium/browser_launch_debug_test.go      |  17 ++
 cmd/tacpendium/browser_launch_release.go         |   9 ++
 cmd/tacpendium/browser_launch_release_test.go    |  14 ++
 cmd/tacpendium/main.go                           |   4 +-
 docs/process/rules-commands-and-env.md           |  11 +-
 docs/process/rules-machine-checks.md             |   1 +
 docs/process/rules-work-map.md                   |   4 +-
 scripts/check-go-test-count1.sh                  | 198 +++++++++++++++++++++++
 scripts/e2e-ports-free.sh                        |  65 ++++++++
 web/CLAUDE.md                                    |   6 +-
 web/e2e/m27-02a-reachability.spec.ts             |   8 +-
 web/e2e/m31-02-character-picker-drag.spec.ts     |   3 +
 web/e2e/m31-02-tag-field-drag.spec.ts            |   3 +
 web/e2e/m45-02-production-static-serving.spec.ts |  74 +++++++++
 web/e2e/support/drag-selection.ts                |  25 +++
 web/package.json                                 |   1 +
 web/playwright.config.ts                         |  92 +++++++++--
 22 files changed, 637 insertions(+), 34 deletions(-)
```

（Phase C で変わったら §11 に差分を書く）

## 5. 破壊確認（壊して赤を確かめ、退避したコピーから戻した）

| # | 壊したもの | 結果 |
|---|---|---|
| B1 | `Makefile` の `test-go` から `-count=1` を外す | `check-go-test-count1.sh` が EXIT=1（`NG  Makefile:157 の go test に -count=1 が無い: go test ./...` ・`結果: 違反 1 件`）。戻すと EXIT=0 |
| B2 | `main.go` の `staticapi.Register(e, webFS)` を登録しない形にする（コンパイルは通る） | `make e2e-only P="m45-02-production --retries=0"` が EXIT=2。2 件とも ✘（`Expected: 200 / Received: 404` ・`toBeVisible() failed`） |
| B3 | `web/e2e/` に型の誤り（`const x: number = "…"`）を置く | `pnpm typecheck:e2e` が EXIT=2（`error TS2322`） |
| B4 | `web/src/` に同じ誤りを置く | `pnpm lint` が EXIT=2（`error TS2322`） |
| B5 | debug のテスト（`updatecheck_endpoint_debug_test.go`）を壊す | `go test -count=1 -tags=debug ./cmd/tacpendium/` が EXIT=1（`--- FAIL: TestUpdateCheckEndpoint_DebugBuildReadsEnv`）。**同じ状態で非 debug の `go test -count=1` は EXIT=0** ＝ CI の `go-test` だけでは見えなかった穴そのもの |
| B6 | 1 回目だけ落ちる一時 spec | `make e2e-only` が EXIT=2 ・`1 flaky`。**対照**＝`failOnFlakyTests: false` にすると同じ spec が EXIT=0（`1 flaky` のまま緑） |
| B7 | 5273 を別のプロセス（`python3 -m http.server`）で塞ぐ | `e2e-ports-free.sh` が EXIT=1（`★残っている: 5273` と `lsof` の PID）。放すと EXIT=0 |
| B8 | Playwright の本体を SIGKILL（§3.2） | 旧構成 = 3 本残る ／ 新構成 = 0 本 |

自己検査（`check-go-test-count1.sh --self-test`）: 陰性 1（4 面すべて `-count=1`。コメント ・フェンス外 ・step 名 ・メッセージは数えない）＋ 陽性 7（Makefile ・workflow ・フックの直呼び ・手順書 ・ターゲットの消失 ・**`-count=10` ・フックが `test-go-debug` だけを呼ぶ**＝後の 2 本はレビュー低-2 で足した）すべて OK、`自己検査: 合格`。`check-artifact-integrity.sh` が自動で拾い、`OK  check-go-test-count1.sh の自己検査が通る`。

★`e2e-ports-free.sh` は IPv4（`127.0.0.1`）に加えて `::1` も試す（レビュー低-1）。**この環境は IPv6 を持たず、`::1` の陽性対照は回せなかった**（`python3` で `::1` に listen すると `OSError: [Errno 97] Address family not supported by protocol`）。IPv4 の陽性対照（B7）は取り込み後も赤 ・緑を確かめた。

★実装中に見つけた偽陽性 2 種を直してから入れた（step 名 `name: go test` ・メッセージ `go test 失敗` ／ `- name: go test -tags=debug`）。どちらも陰性対照へ足した。

## 6. 段 (ii) のテスト（逐語。レビュー取り込み後の最終）

取り込み（`a6c69fe`）の後に回した。E2E を先に回し終えてから Go ・Vitest を回した（CPU の取り合いで flaky を作らないため）。`S` は scratchpad（`/tmp/claude-0/-home-user-combomgr/d3362616-9cf4-591b-a795-8591d1fb928c/scratchpad`）。実行したコマンドと出力をそのまま貼る（レビュー低-4）。

```bash
start=$(date +%s); make e2e > $S/final-e2e.txt 2>&1; echo "EXIT=$? SEC=$(( $(date +%s)-start ))" >> $S/final-e2e.txt
tail -1 $S/final-e2e.txt; grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)" $S/final-e2e.txt; grep -c "✘" $S/final-e2e.txt; grep -cE "flaky|failed" $S/final-e2e.txt; grep "E2E ports" $S/final-e2e.txt
```

```
EXIT=0 SEC=541
  463 passed (9.0m)
0
0
E2E ports: free (47390 5273 48390 49390)
```

```bash
make test-go-debug > $S/final-go-debug.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" $S/final-go-debug.txt; grep -c "^ok" $S/final-go-debug.txt; grep -c "(cached)" $S/final-go-debug.txt; make test-go > $S/final-go.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" $S/final-go.txt; grep -c "^ok" $S/final-go.txt; grep -c "(cached)" $S/final-go.txt; make test-web > $S/final-web.txt 2>&1; echo "EXIT=$?"; sed 's/\x1b\[[0-9;]*m//g' $S/final-web.txt | grep -E "Test Files|^\s+Tests"
```

```
EXIT=0
0
71
0
EXIT=0
0
70
0
EXIT=0
 Test Files  254 passed (254)
      Tests  3336 passed (3336)
```

- Go: debug は ok 71 ・非 debug は ok 70、どちらも FAIL 0。**`(cached)` が 0 ＝ `-count=1` が効いて全パッケージが実際に走った。** `!debug` のファイル（`browser_launch_release{,_test}.go`）に触れたので `make test-go` も回した（`rules-work-map.md` §2.2）。
- 取り込みの前にも全数を 1 度回している（E2E `EXIT=0 SEC=525` ・`463 passed (8.7m)` ・flaky 0 ／ Go ・Vitest は上と同じ数）。

基準値（§3.1）との差:

| | 基準値（変更前） | 最終 | 差 |
|---|---|---|---|
| passed | 461 | 463 | +2（本サブの `m45-02-production-static-serving` の 2 件） |
| failed ・flaky | 0 ・0 | 0 ・0 | — |
| 所要 | 511 秒（8.5m） | 541 秒（9.0m）※取り込み前は 525 秒 | +14〜30 秒（embed のバイナリのビルドと起動 ・spec 2 件） |

- 最終は `failOnFlakyTests: true` の下で回っており、**flaky が 1 件でもあれば EXIT は非 0 になる**。EXIT=0 は「再試行に頼らずに全部通った」を意味する（基準値の EXIT=0 はそれを意味しなかった）。

### 6.1 常設の検査

`check-artifact-integrity.sh` を 1 本目に、リリース系 5 本（`check-release-archive` ・`check-release-extraneous` ・`check-release-version` ・`check-manual-images` ・`check-dist-readme`）を除く全数（`ls scripts/check-*.sh | wc -l` ＝ 23。回したのは 18）:

```
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-instruction-format EXIT=0
check-playbook-index EXIT=0
check-doc-refs EXIT=0
check-browser-storage-keys EXIT=0
check-third-party-attribution EXIT=0
check-enum-sync EXIT=0
check-import-order EXIT=0
check-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-migration-license EXIT=0
check-public-snapshot EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
```

- `check-enum-sync` は `WARN  29 件(ベースライン 28 件)`。`M45-RESEARCH-01` §5.2 の `79ef198` でも 29 件で、本サブは `web/src` に触れていない（既存）。
- `check-doc-inventory` は `型に無いファイル 1 件`（同じく既存）。
- **★完了報告を入力に取る 3 本（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory`）は、この報告を書き終えた後にもう一度回し、§11 に書く。**

### 6.2 CI で未実走のもの（指示書 §5「回せない部分は未実走と書く」。レビュー高-5）

**この環境では GitHub Actions を回せない。次は一度も走っていない。** §5 の B3 ・B4 ・B5 は、同じコマンドをローカルで壊して確かめたものであり、ワークフローそのものの実走ではない。PR の CI が回ったときの結果を、設計伝達レポート §4 で開発者に確かめてもらう。

| ワークフロー | 段 ・job | 確かめてほしいこと |
|---|---|---|
| `pr-checks.yml` | web-test job の `Type check (web/src)` ・`Type check (E2E specs)` | 緑になること。Vitest の後に置き `if: !cancelled() && install 成功` を付けたので、Vitest が赤でも 2 段が回ること |
| `pr-checks.yml` | `go-test-debug` job（`go test (debug tag)`） | 緑になり、summary の `(cached) パッケージ` が 0 であること。所要（並列なので PR の待ち時間の増え方） |
| `nightly-crossbuild.yml` | e2e job | `make e2e` が通ること。とくに **(1) `setpriv` が `ubuntu-latest` に在るか**（無ければ前置き無しで動くが、突然死のときのポートの網が `e2e-ports-free.sh` だけになる）・**(2) `failOnFlakyTests` で flaky が赤になるようになった**こと（flaky が出た夜は job が赤になる。summary の `flaky` 行に名前は出ない＝ログの末尾を見る）・**(3) `e2e-ports-free.sh` が `free` を出すこと**（`lsof` は無くても動く）・(4) 温めの段が `-tags=debug` になったこと |

## 7. ■ 併せて更新が要るもの

- **消費した番号**: なし（CHANGE ・マイグレとも）。
- **設計書**（設計卓。原稿は設計伝達レポート §1）
  - DES-002 §11.3: PR checks の段が増えた（`tsc` 2 本 ・`go-test-debug` job）。契約 1（`-count=1`）が Makefile ・フックにも及び、検査を持った。契約 4（flaky > 0 は緑ではない）を終了コードで満たすようになった（nightly の E2E job は flaky で赤になる）
  - DES-002 §12: E2E に本番と同じ embed 配信を通る spec が 1 本入った。E2E のバックエンドは `go run` ではなくビルド済みのバイナリ
  - DES-002 §11.3 の区分表の「PR 検査」の内容欄（型検査 ・debug タグの job が無い。レビュー中-1）
  - SUPP-001（レビュー中-1 と、広げた走査 §9 で見つけたもの）
    - `:794`「`web/playwright.config.ts` は 1 行も変えていない」（nightly と同一設定で回す趣旨は保たれるが、本文は偽になった）
    - `:802`「E2E バックエンドは `go run -tags=debug ./cmd/tacpendium`」→ `make e2e-build` が作るバイナリの exec
    - `:805-808` ・`:817`「本番の配信経路が E2E で一度も検査されていない」→ embed 配信を通る spec が 1 本ある
    - `:815`「フロント側 webServer のコマンドは `pnpm build && pnpm exec vite preview`」→ ビルドはバックエンドの webServer の `make e2e-build`
    - `:1119`「`retries: 1` のままだと…終了コードが 0」→ `failOnFlakyTests` の下では非 0。`retries: 0` の理由の書き直し（高-3 と同じ型）
  - **`DEVELOPMENT.md:184` の必須 check の候補**: 新しい job（`go test (debug tag)`）を必須にするかは開発者の判断。設計伝達レポート §4 で確かめてもらう
- **テンプレート ・playbook**（直さない。案を設計伝達レポートに書く。§9。`M{N}-{NN}-{slug}.template.md` の `:17` ・`:457` ・`:472` と `go test ./...` の例 3 か所）
- **`.claude/commands/` の製造 CLI**（`implement_plan*.md` ・`incorporate_plan.md` の `go test ./... > /tmp/gotest.txt` の例）: 直していない。案を設計伝達レポートに書く
- **Codex の派生物**: `AGENTS.md` §11 の 1 行と `.claude/hooks/stop-test.sh` の注記を変えた。`/sync_codex_config` は別の手番（`.codex/hooks.json` が Stop フックを呼ぶかの確認を含む）
- **`docs/handover/code-facts.md`**: `browserLaunchSuppressed` ・`envNoBrowser` が増えた。再生成は設計卓の手番
- **`progress-log.md` の索引行**: Phase D で足した（§11）

## 8. 判断したこと（複数案と選定の理由）

| 判断 | 検討した案 | 選んだ案と理由 |
|---|---|---|
| ビルドの段の置き場（項目 4） | (a) `make e2e` の前提に `pnpm build` を足す ／ (b) 中身を Makefile の `e2e-build` に置き、webServer がそれを呼ぶ | (b)。(a) は `pnpm e2e` 直叩きで古い dist を検査する（CHANGE-135 §5-1。`playwright.config.ts` と Makefile の注記が明示的に禁じていた）。(b) なら中身は Makefile から見え、どの経路でも再ビルドされる |
| embed のサーバのビルドの順 | (a) 専用の webServer でビルドする ／ (b) バックエンドの webServer の `e2e-build` でまとめる | (b)。webServer は配列の順に 1 本ずつ起動する（Playwright 1.63 の `TaskRunner` が plugin の setup を順に await する。コードで確かめ、実走で embed ・vite preview がビルド済みの成果物で起きることを見た）。dist を先に作らないと embed のバイナリがビルドできない |
| ポートの根への手当て（項目 7） | (a) `globalTeardown` で kill ／ (b) Makefile で trap ／ (c) 各サーバに親の死の信号（PR_SET_PDEATHSIG） | (c)。根は「Playwright が突然死ぬと止める者が居ない」であり、(a) ・(b) は Playwright ・make が生きているときにしか動かない。(c) はカーネルが送る。`exec` でサーバを Playwright の直の子にするのが前提（`go run` ・`pnpm exec` を挟むと親が中継になり効かない）。setpriv が無い環境では従来どおり（`e2e-ports-free.sh` が網） |
| ブラウザの抑え方 | (a) debug 限定の env 口 ／ (b) `PATH` を差し替えて xdg-open を無効化 | (a)（開発者の選択）。本番のビルドは不変。M49-02 の先例と同じ形 |
| flaky の直し方（項目 9） | (a) 押す位置を入力欄の中で下へずらす ／ (b) アニメの完了を待ってから測る | (b)。(a) は座標の余裕で吸うだけで、測っている矩形が動いている事実は残る。(b) は根（動いている矩形を測る）を消す |
| 再試行の数え方（項目 6） | (a) json reporter ＋ 集計スクリプト ／ (b) list reporter の「N flaky」＋ `failOnFlakyTests` | (b)。件数と名前は list reporter が既に出す（nightly の summary も `[0-9]+ flaky` を読んでいる）。足すのは終了コードだけで足りる |
| フックの所要とタイムアウト（§9.4-5 (a) の前提。レビュー中-3） | (a) タイムアウトを延ばす ／ (b) 変えずに記録して開発者に確かめてもらう | (b)。`.claude/settings.json:58` ・`.codex/hooks.json:53` の Stop フックのタイムアウトは 300 秒。`-count=1` の Go 全数はこの環境で 35 秒だが、`DEVELOPMENT.md` は 4 コアで 142 秒 ・2 コア相当で 245.6 秒と記録している。Go と web の両方に変更がある手番では `make test-web`（この環境で約 100 秒）も直列に走るため、**遅い開発機では 300 秒を超え、フックが打ち切られて警告が出ない恐れがある**。設定ファイルの変更であり、開発者の (a) の選択の前提に関わるので、値は変えずに設計伝達レポート §4 に回した |
| CI の debug タグのテスト（項目 8） | (a) go-test job に 2 本目の step ／ (b) 並列の job | (b)。job は並列に走るので PR の待ち時間をほぼ増やさない（受入＝10 分以内） |

## 9. 否定形確認（指示書 §4.5）

撤回した前提は「E2E が緑なら本番の形も確かめている」「Go のテストの緑はその場で回った結果である」。

**取り込み後に範囲を広げて取り直した**（レビュー中-4。最初の走査は `.github/` ・`web/e2e/` ・`DEVELOPMENT.md` ・`docs/design/` を含まず、高-1〜4 と中-1 の失効を取りこぼした）。

```bash
grep -rnE "go run -tags=debug|pnpm build && |終了コードが 0|1 行も変えていない|go test \./\.\.\.|go test -tags=debug \./\.\.\.|retry 吸収|retries で緑|vite preview|本番(の)?(ビルド|配信)|flaky.{0,30}(緑|exit 0|EXIT=0)" .github web/e2e web/playwright.config.ts DEVELOPMENT.md README.md docs/design docs/process AGENTS.md CLAUDE.md web/CLAUDE.md docs/instructions/templates docs/handover/playbook-*.md docs/handover/design-instruction-playbook.md Makefile .claude/hooks .claude/commands scripts | grep -v "^docs/process/parallel-board.md\|^docs/process/archive/" > neg-scan2.txt; wc -l < neg-scan2.txt
82
```

| 区分 | 該当（`neg-scan2.txt` の行） | 扱い |
|---|---|---|
| 直したもの（実装時） | `AGENTS.md` §11 ・`rules-commands-and-env.md` ・`rules-work-map.md` §2.2 ・`web/CLAUDE.md` §3 ・`pr-checks.yml:197` ・`Makefile` と `playwright.config.ts` の「ビルドを Makefile へ移さない」の注記 | 本サブで直した（走査の前に直した分を含む） |
| 直したもの（取り込み時） | `nightly-crossbuild.yml`（`go run` ・60 秒枠 ・`pnpm build && vite preview` ・「1 行も変えていない」・ポート ・所要「4〜5 分」）・`pr-checks.yml` の所要「4〜5 分」・`web/e2e/support/game-update.ts:16` ・`aa-interference-probe-{a,b}.spec.ts:26-28` ・`DEVELOPMENT.md:79` | レビュー高-1〜4 で直した。直した後に `grep -nE "go run|60 秒|1 行も変えていない|4〜5 分|終了コードが 0"` で当たるのは「旧版は…」「旧記述の 4〜5 分は M24-09d 当時の値」のように旧を名指す注記だけであることを確かめた |
| 正しいまま | `DEVELOPMENT.md:61` ・`Makefile:190`（`go run -tags=debug` ＝開発サーバの起動。E2E ではない）／ `playwright.config.ts:186`（「E2E が本番ビルドではなく debug ビルドを検査する」＝embed のサーバも debug ビルドなので今も正しい）／ `pr-checks.yml:193`（`-count=1` 無しの実測値の記録）／ 本サブの新しい記述（`m45-02-production-static-serving.spec.ts` ・`playwright.config.ts:93-94 ・:141-143` ・`Makefile:232` ・`scripts/`） | 残す |
| 設計書 | SUPP-001 `:794` ・`:795` ・`:802` ・`:805-808` ・`:815` ・`:817` ・`:1119`、DES-002 §11.3 の区分表 | 製造は直さない（`AGENTS.md` §8）。原稿を設計伝達レポート §1 に置く（§7） |
| 歴史記録 | `docs/process/parallel-board.md`（走査から除いた）・`docs/process/archive/*`（同）・`20260824-m24-refactoring-proposal.md` ・設計書の版の行（SUPP-001 `:22-28` ・`:99-101` 等） | 書き換えない |
| テンプレート | `docs/instructions/templates/M{N}-{NN}-{slug}.template.md:17 ・:457`（「E2E は vite preview 上で回り本番の配信経路を通らない」＝一部が偽になった）・`:472`（`retries: 0` の理由＝高-3 と同じ型）・`:202 ・:426` と `M{N}-{NN}-data.template.md:243`（`go test ./...`） | 直さない（指示書 §4.5）。案を設計伝達レポートに書く |
| 製造 CLI | `.claude/commands/implement_plan.md:225` ・`implement_plan_full.md:373` ・`incorporate_plan.md:168`（`go test ./... > /tmp/gotest.txt` の例） | 直さない（指示書 §2.1 の面に無く、Codex の Skill の同期も伴う）。案を設計伝達レポートに書く |

`playwright.config.ts` は `web/e2e/tsconfig.json` の `include` に入っていないため、まだ型検査されない（`web/CLAUDE.md` §3 に書いた）。

## 10. 推測で進めた点

- 検査 ・道具 ・CI の段 ・関数の名前（`check-go-test-count1.sh` ・`e2e-ports-free.sh` ・`e2e-build` ・`go-test-debug` ・`waitForPopoverSettled` ・`browserLaunchSuppressed` ・`TACPENDIUM_NO_BROWSER`）。指示書 §9.2 の範囲である。
- embed のサーバのポート（バックエンド + 2000）。偽の GitHub（+ 1000）と同じ導き方にした。
- `setpriv` は devContainer の基底（`javascript-node:1-22-bookworm`。util-linux は Debian の必須パッケージ）と CI の ubuntu-24.04 に在ると見込んだ。**この環境（`setpriv from util-linux 2.39.3`）でしか実走していない**。無い環境では前置きを付けない分岐にした。

## 11. Phase B〜D（レビュー ・取り込み ・記録）

- **Phase B**: fresh subagent（general-purpose ・fork ではない）がレビューし、`docs/progress/m45-02-review.md` を作った。レビュアーは E2E と全数のテストを回さず、生ログ（scratchpad）と報告の数字を突き合わせた（指示した）。
- **Phase C**: 指摘は高 5 / 中 4 / 低 6 ＝ 全 15 件。
  - 採用 14 件、不採用 1 件（低-6＝`add_e2e_spec.md` への追記。指示書 §2.1 の面に無く Codex の同期を伴うため、設計伝達レポート §4-3 #5 の提案にした）。**「高」の不採用は 0 件**
  - 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」に書いた。取り込みのコミットは `a6c69fe`（コード ・CI ・文書）と `bda874a`（レビュー報告 ・設計伝達レポート ・本報告）
  - 高-1〜4 と中-1 は、最初の否定形確認の走査範囲が狭かったこと（中-4）から生じた。範囲を広げて取り直した（§9）
  - 再レビューの往復は 0 回（上限 2）。取り込みでソースを変えたため、段 (ii) を取り込み後に回し直した（§6）
- **設計伝達レポート**: `docs/handover/design-reports/20261004-m45-02-design-exceptions.md`（§2 は 0 件）。
- **Phase D**: `docs/progress/progress-log.md` の末尾へ索引行を追記した。追記の直後の `check-progress-log-index.sh` は EXIT=0（`OK  検査した 176 件すべてが progress-log に現れる(ALLOW 除外 22 件)`）。
- **停止規律**: 未解消のまま止めた項目は無い。新規の followup 候補 3 件（`playwright-config-not-type-checked` ・`pnpm-e2e-interrupted-exits-zero` ・`e2e-ports-ipv6-unverified`）は設計伝達レポート §4-4 に原稿として置いた（`followup-backlog.md` は編集していない）。

**最終の変更の統計**（§4 の後、取り込み ・文書で増えた分を含む。**本節を書く直前の値**であり、本報告自身の行数は本節の分だけ少ない。新規ファイルはすべて deletions 0 であることを `git diff --numstat 295fbfe | awk '$2>0'` で確かめた＝deletions を持つのは既存ファイルだけ）:

```
$ git diff --stat 295fbfe
 .claude/hooks/stop-test.sh                         |   4 +
 .github/workflows/nightly-crossbuild.yml           |  39 ++-
 .github/workflows/pr-checks.yml                    |  83 ++++-
 AGENTS.md                                          |   2 +-
 DEVELOPMENT.md                                     |   2 +-
 Makefile                                           |  47 ++-
 cmd/tacpendium/browser_launch_debug.go             |  16 +
 cmd/tacpendium/browser_launch_debug_test.go        |  17 +
 cmd/tacpendium/browser_launch_release.go           |   9 +
 cmd/tacpendium/browser_launch_release_test.go      |  14 +
 cmd/tacpendium/main.go                             |   4 +-
 .../20261004-m45-02-design-exceptions.md           | 155 +++++++++
 docs/process/rules-commands-and-env.md             |  11 +-
 docs/process/rules-machine-checks.md               |   1 +
 docs/process/rules-work-map.md                     |   4 +-
 docs/progress/M45-02-completion-report.md          | 349 +++++++++++++++++++++
 docs/progress/m45-02-review.md                     | 117 +++++++
 docs/progress/progress-log.md                      |   6 +
 scripts/check-go-test-count1.sh                    | 205 ++++++++++++
 scripts/e2e-ports-free.sh                          |  67 ++++
 web/CLAUDE.md                                      |   6 +-
 web/e2e/aa-interference-probe-a.spec.ts            |   8 +-
 web/e2e/aa-interference-probe-b.spec.ts            |   8 +-
 web/e2e/m27-02a-reachability.spec.ts               |   8 +-
 web/e2e/m31-02-character-picker-drag.spec.ts       |   3 +
 web/e2e/m31-02-tag-field-drag.spec.ts              |   3 +
 web/e2e/m45-02-production-static-serving.spec.ts   |  74 +++++
 web/e2e/support/drag-selection.ts                  |  25 ++
 web/e2e/support/game-update.ts                     |   3 +-
 web/package.json                                   |   1 +
 web/playwright.config.ts                           |  92 +++++-
 31 files changed, 1328 insertions(+), 55 deletions(-)
```

**完了報告を書き終えた後の検査**（完了報告を入力に取る 3 本を含む。書き終えた後にもう一度回した）:

```
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-instruction-format EXIT=0
check-playbook-index EXIT=0
check-doc-refs EXIT=0
check-browser-storage-keys EXIT=0
check-third-party-attribution EXIT=0
check-enum-sync EXIT=0
check-import-order EXIT=0
check-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-migration-license EXIT=0
check-public-snapshot EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
```

- `check-md-emphasis.sh` に本サブで作った 3 本（本報告 ・レビュー報告 ・設計伝達レポート）を渡し、`検出: 0 行`。
- `check-enum-sync` の `WARN  29 件(ベースライン 28 件)` と `check-doc-inventory` の `型に無いファイル 1 件`（`docs/progress/M48-08-alias-collisions-report.md`）は着手前からのもので、本サブの変更ではない（§6.1）。
- `check-artifact-integrity` は `check-go-test-count1.sh` の自己検査（陰性 1 ・陽性 7）が通ることを含めて EXIT=0。

## 12. 開発者の確認と、その後の追補（2026-10-07）

開発者が devContainer（`claude/m45-02-work`）で確認した結果と、それを受けて直したもの。

| 確認 | 結果 |
|---|---|
| `which setpriv` | `/usr/bin/setpriv`（在る） |
| `make e2e` | `462 passed` ・`1 failed` ・flaky 0。最後に `E2E ports: free (47389 5272 48389 49389)`（`config.toml` の `port = 47319` でオフセット −1）。落ちたのは `m44-05` の「幅 800」で、**M45-02 の変更ではない**（`claude/m45-03-work` でも落ちた）。devContainer に日本語のフォントが無いこと（`fc-list :lang=ja` が空）と関係していると見て、設計伝達レポート §4-4 に候補 `m44-05-nav-overflow-depends-on-environment` を置いた |
| IPv6 の `::1` | `[::1]:5272` に listen させると `★残っている: 5272` ・`EXIT=1`（検出できた） |
| Stop フックの所要 | `make test-go` 28 秒 ・`make test-web` 27 秒。300 秒に収まる ⇒ タイムアウトは変えない |
| `make test-go` | **`internal/aliasnorm` の `TestImportBoundary_NotReferencedFromDisplayPaths` が赤**（`tmp/public-snapshot*/` の写しを走査していた） |

**追補（開発者の承認「M45-02 で直す」）**: 同テストの走査から `tmp` を除く 1 行を足した（`internal/aliasnorm/import_boundary_test.go`。テストのファイルだけ）。

```
# 直す前（tmp/m45-02-repro/ に internal/aliasindex/aliasindex.go の写しを置いた）
go test -count=1 -run TestImportBoundary ./internal/aliasnorm/  → EXIT=1
    import_boundary_test.go:68: ★internal/aliasnorm が tmp/m45-02-repro/internal/aliasindex/aliasindex.go から参照されている。
    import_boundary_test.go:80: 走査: .go ファイル 549 / aliasnorm を import している 5
# 直した後（写しは置いたまま）
go test -count=1 -v -run TestImportBoundary ./internal/aliasnorm/  → EXIT=0
    import_boundary_test.go:84: 走査: .go ファイル 548 / aliasnorm を import している 4
# 陽性対照（internal/service/combo/zz_m4502_probe.go に import を置き、確かめて消した）
    import_boundary_test.go:72: ★internal/aliasnorm が internal/service/combo/zz_m4502_probe.go から参照されている。  → FAIL
```

段 (ii)（追補の後。触ったのは `internal/aliasnorm` のテストだけで、E2E の面〔`web/` ・`internal/api` ・`service` ・`repository` ・`model` ・`infra`〕には触れていない）:

```bash
make test-go-debug > $S/add-go-debug.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" $S/add-go-debug.txt; grep -c "(cached)" $S/add-go-debug.txt; make test-go > $S/add-go.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" $S/add-go.txt; grep -c "(cached)" $S/add-go.txt; git diff --stat 1d4df5f -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/
```

```
EXIT=0
0
0
EXIT=0
0
0
```

（最後の `git diff --stat` の出力は空）

