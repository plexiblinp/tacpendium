# M45-02 レビュー報告書

| 項目 | 内容 |
|------|------|
| 対象 | 製造サブ M45-02（テスト基盤 ・CI）。着手基点 `295fbfe` → HEAD `b00b604`（`claude/m45-02-work`。コミット 8 本） |
| 指示書 ／ チェックリスト | `docs/instructions/M45-02-test-infra-and-ci.md` v1.2.0 ／ `docs/instructions/reviews/M45-02-review-checklist.md` v1.2.0 |
| 完了報告 | `docs/progress/M45-02-completion-report.md`（§11 は Phase C の後に書くため空。指示どおり対象外） |
| レビュー日 | 2026-10-04 |

## 総評

最重要ゲート 4 点（破壊確認で赤 ・flaky を吸わない ・アプリの振る舞い不変 ・禁止面不変）は、いずれも満たしている。破壊確認は B1〜B8 の 8 本があり、生ログと数字が一致した。B5 の対照（非 debug の `go test` は同じ壊し方で緑）と B6 の対照（`failOnFlakyTests: false` なら同じ spec が緑）は、検査が何を足したのかを示しており質が高い。ポートが残る件と m31-02 の flaky は、どちらも根を実測で特定してから直している。flaky の直し方は「アニメの完了という状態を待つ」形であり、時間の延長でも再試行でもない。

一方で、**否定形確認（指示書 §4.5）の走査範囲に `.github/` ・`web/e2e/` ・`DEVELOPMENT.md` が入っておらず、失効した記述がコードとワークフローに 4 系統残っている**（高-1〜高-4）。さらに、**CI の段が「未実走」であることが完了報告に書かれていない**（高-5）。どれも動作には影響しないため、テストも検査も緑のままであり、読む以外に見つける経路が無い。

## 設計準拠性レビュー結果

| # | 項目（チェックリスト節） | 評価 | 所見 |
|---|---|---|---|
| 1 | `-count=1` の 3 か所 ・手順書（§1） | ◎ | `Makefile` の `test-go` ・`test-go-debug`、Stop フック（`make test-go` 経由）、CI の 2 job。手順書は `AGENTS.md` §11 と `rules-commands-and-env.md`。§9.4-5 は (a) を選び、実測 35 秒が報告にある。ただしフックのタイムアウトとの余裕は評価されていない（中-3） |
| 2 | `-count=1` の検査 ・破壊確認（§1） | ◎ | `scripts/check-go-test-count1.sh` を自分で回し、EXIT=0。`--self-test` も合格（陰性 1 ・陽性 5）。B1 の生ログ `break-count1.txt` は EXIT=1 ・違反 1 件で、報告と一致した。文字列照合の細かな穴は低-2 |
| 3 | 本番の配信を通る E2E（§2） | ◎ | §9.4-1 (b) のとおり 1 本足した。「Vite を通っていない」ことは 3 通りで確かめている（オリジン ・全要求が同一オリジン ・Go の handler の `Cache-Control`）。B2（`staticapi.Register` を外す）の生ログ `break-embed.txt` は 2 failed で、報告と一致した |
| 4 | ビルドの段を `Makefile` から見える所へ（§2） | ○ | `e2e-build` を新設し、呼ぶのは webServer のまま。`pnpm e2e` を直に叩いた経路でも毎回 `make e2e-build` が走るため、CHANGE-135 §5-1（古い dist を検査する事故）は再発しない。webServer が配列の順に 1 本ずつ起動する前提は、embed と vite preview が成果物の存在に依存している全数の緑で裏付けられている。ただし直叩き経路に `make` が必須になった（devContainer には在る）。`nightly-crossbuild.yml` の注記は旧の形のまま（高-1） |
| 5 | spec の型検査 ・web の lint ・型検査（§3） | ○ | `typecheck:e2e` と `pnpm lint` を CI の web-test job に足した。自分でも回し、どちらも EXIT=0。B3 ・B4 の生ログは EXIT=2（TS2322）。`web/package.json` の差分は scripts の 1 行だけ（N-6）。ただし型検査が赤だと Vitest の段が走らない（中-2） |
| 6 | debug タグのテスト（§3） | ○ | `go-test-debug` job を並列に足した。YAML は Python の `yaml.safe_load` で構造を確かめた（4 job、steps の並びも想定どおり）。`set -o pipefail` ・`-count=1` ・ログ不在の行が在る。B5 はローカルの同等コマンドによる確認であり、CI の job 自体は未実走である（高-5） |
| 7 | 再試行（§4） | ◎ | §9.4-2 のとおり `retries: 1` に `failOnFlakyTests: true` を足した。B6 とその対照で、flaky が終了コードに出ることを示している。ただし既存の spec と文書に、この変更で偽になった記述が残っている（高-3、中-1） |
| 8 | ポート（§4） | ◎ | 根（Playwright の突然死）を旧構成と新構成で比べて示した（`int2-*-pwkill.txt`）。`exec` と `setpriv --pdeathsig` で根を断ち、`e2e-ports-free.sh` を網として置いた。setpriv の無い環境では前置きを付けず、従来どおり動く。IPv6 の扱いは低-1 |
| 9 | m31-02 の flaky（§4） | ◎ | 診断ログの数値（測った矩形 y=400.5 ・h=38.2 → 最終 y=408 ・h=40）は、`slide-in-from-top-2`（-8px）と `zoom-in-95`（816×0.95≒775）の途中の値と整合する。「右」「下」だけが落ちる過去の観測も、この原因で説明できる。直した後の結果は 800/800（`flaky-after-50.txt` で確認）、直す前は 1 failed / 120（`flaky-before-20.txt`）。待つのは `Animation.finished` という状態であり、時間ではない |
| 10 | shellcheck（§1.2-10） | ◎ | 提案だけ。`.devcontainer/` の差分は 0（N-2） |
| 11 | アプリの振る舞い ・禁止面（§0.2 (3)(4)） | ◎ | `git diff --stat 295fbfe -- go.mod go.sum .devcontainer .github/workflows/release.yml docs/design docs/handover web/pnpm-lock.yaml internal web/src migrations` は空。`cmd/` の変更は、Plan で承認された「debug 限定の env 口」。非 debug では `browserLaunchSuppressed()` が常に false であり、本番の挙動は変わらない。`go vet`（タグなし ・debug）を回し、`go test -count=1 ./cmd/tacpendium/` をタグなし ・`debug` ・`debug,embed_web` で回して、すべて ok |
| 12 | 段 (ii) の全数 ・基準値との差（§5） | ○ | Go（debug 71 ok ・非 debug 70 ok ・FAIL 0 ・cached 0）、Vitest（254 ファイル ・3336 テスト）、E2E（463 passed ・EXIT=0 ・525 秒。基準値は 461 ・511 秒）。数字は生ログと一致した。`!debug` のファイルに触れたため `make test-go` も回しており、`rules-work-map.md` §2.2 を満たす。逐語性の小さな傷は低-4 |
| 13 | Plan の承認の引用（§5） | ◎ | 完了報告 §2 に §9.4 の 5 点、ブラウザの口、ブランチの扱いの回答がある |
| 14 | §4.5 の走査結果（§5） | △ | 走査の結果はあるが、走査範囲が `.github/` ・`web/e2e/` ・`DEVELOPMENT.md` ・`docs/design/` を含まない。そのため失効記述が残った（中-4 → 高-1〜4、中-1） |
| 15 | progress-log ・設計伝達レポート（§5） | 未判定 | 報告によればどちらも Phase D で行う。現時点では `progress-log.md` に M45-02 の行が無く、`docs/handover/design-reports/` にも M45-02 のレポートが無い。指摘ではなく、Phase D で確かめる事項として残す |

## 設計準拠性以外の指摘事項

- **コーディング規約**：Go の新規ファイルは、ビルドタグの対（`debug` ／ `!debug`）の形を M49-02 の先例に揃えている。どちらの側にもテストがある。未公開の関数にも godoc 相当のコメントがある。問題は見当たらない。
- **シェル**：`bash -n` で 3 本（新規 2 本と Stop フック）を確かめ、すべて 0。`set -uo pipefail`、終了コードの 0/1/2 の規約、`--self-test` の形は既存の検査の流儀に合っている。
- **セキュリティ**：`TACPENDIUM_NO_BROWSER` は debug ビルドにしか無く、本番からは効かない（release 側のテストが固定している）。embed のサーバは偽の GitHub へ向いており、本物の GitHub へは通信しない。問題なし。
- **依存**：追加なし。`setpriv`（util-linux）は依存の追加ではなく、無い環境では使わない分岐がある。

## 推奨修正（優先度別）

### 高（M45完了前に修正必須）

- **高-1　`.github/workflows/nightly-crossbuild.yml` の e2e job の注記が、旧構成のまま失効している。**
  - `:148-152` ——「playwright.config.ts は 1 行も変えていない…retries: 1 / reporter: list をそのまま使い」。本サブで `failOnFlakyTests: true` が入ったため、nightly は flaky で赤になる。注記にこの変化が無い。
  - `:163-164` ——「フロントのビルドは playwright.config.ts の webServer が自分で走らせる（`pnpm build && vite preview`）。★Makefile 側へ移さないこと」。ビルドの中身は `Makefile` の `e2e-build` に移った。webServer が呼ぶ形は保たれているが、本文は撤回された形を指示している。
  - `:166-170` と `:219-222` ——「バックエンド側の webServer は `go run ./cmd/tacpendium` であり、起動タイムアウトが 60 秒」「go run の初回コンパイルを webServer の 60 秒枠の外で済ませる」。今は `make e2e-build` でバイナリを作って exec しており、タイムアウトは 300 秒である。しかも温めている `go build -o /dev/null ./cmd/tacpendium`（タグなし）は、`e2e-build` が作る `-tags=debug` ・`-tags=debug,embed_web` とビルドの構成が違う。この温めの段の存在理由そのものを見直す必要がある。少なくとも理由の記述は偽である。
  - `:158` のポートの列挙（47390 ・5273）に、48390 ・49390 が無い。
  - `release.yml` と違い、`nightly-crossbuild.yml` は変更禁止の面ではない（指示書 §2.2）。直せる。
- **高-2　`web/e2e/support/game-update.ts:16` の「E2E バックエンドは playwright.config.ts が go run -tags=debug で起動する」が失効している。** 今は `make e2e-build` が作った `-tags=debug` のバイナリを exec している。debug ビルドであるという趣旨は正しいので、起動の形だけを直す。
- **高-3　`web/e2e/aa-interference-probe-a.spec.ts:26-28` ・`-b.spec.ts:26-28` の `retries: 0` の理由が偽になった。** 理由は「retry を許すと…flaky 扱いになり、終了コードが 0 になってしまう」と書かれている。`failOnFlakyTests: true` の下では、flaky でも終了コードは非 0 である。`retries: 0` を残すこと自体は妥当だが、理由を今の形に書き直す必要がある（例：1 回目の赤を「flaky」ではなく「failed」として数えさせ、検出器の赤を恒常的な失敗として区別させるため）。同じ理由付けは設計書側にもある（中-1）。
- **高-4　`DEVELOPMENT.md:79` の PR 高速検査の内容（「`go vet` ・`go build` ・`go test -count=1` ・Vitest を並列に回す」）が失効している。** 型検査の 2 段と `go test (debug tag)` の job が抜けている。あわせて `:184` の必須 check の候補（`go vet + go build` ／ `go test` ／ `web test (Vitest)`）にも新しい job が無い。新しい job を必須にするかは開発者の判断なので、`:184` は設計伝達レポート §4 で確かめてもらう形でよい。`:79` の列挙は直す。
- **高-5　完了報告に、CI の段が「未実走」であることが書かれていない。** 指示書 §5 は「回せない部分は『未実走』と書き、PR で CI が回ったときの結果を設計伝達レポート §4 で開発者に確かめてもらう」と定めている。チェックリスト N-1 の重点観点でもある。報告の B3 ・B4 ・B5 は、ローカルで同じコマンドを壊して確かめたものであり、`pr-checks.yml` の `Type check (web/src)` ・`Type check (E2E specs)` ・`go-test-debug` job、および nightly の e2e job（`failOnFlakyTests` ・`e2e-ports-free.sh` ・`setpriv` が ubuntu-latest で動くか）は一度も走っていない。完了報告 §5 か §6 に「未実走」と明記し、設計伝達レポート §4 に、PR の CI で確かめてほしい項目として列挙すること。完了報告 §10 の setpriv の注記は「この環境でしか実走していない」と書いており正しいが、CI の段全体には触れていない。

### 中（M46着手と並行可）

- **中-1　完了報告 §7 の設計書への影響の一覧が DES-002 だけで、SUPP-001 が漏れている。** 本サブで偽になった、または不完全になった設計書の記述は次のとおり（設計書は製造が直さないが、設計伝達レポート §1 に原稿として挙げないと、設計卓が拾う経路が無い）。
  - `docs/design/supp-001-detailed-design.md:794`（「`web/playwright.config.ts` は 1 行も変えていない」）
  - 同 `:802`（「E2E バックエンドは `go run -tags=debug ./cmd/tacpendium` である」）
  - 同 `:815`（「フロント側 webServer のコマンドは `pnpm build && pnpm exec vite preview`」）
  - 同 `:1119`（「`retries: 1` のままだと…終了コードが 0 になり」。高-3 と同じ型）
  - `docs/design/02-architecture.md` §11.3 の区分表の「PR 検査」の内容欄（型検査 ・debug タグの job が無い）
  - 指示書テンプレート `docs/instructions/templates/M{N}-{NN}-{slug}.template.md:471`（`retries: 0` の理由。高-3 と同じ型）。これは指示書 §4.5 に従い直さずに案を書く対象で、§9 の表に `:17` ・`:457` は挙がっているが `:471` が無い。
- **中-2　`pr-checks.yml` の web-test job で、型検査の 2 段が `pnpm test` の前にあり、`if:` が無い。** 型の誤りが 1 件あると Vitest の段は skip され、summary は「ログ不在（テスト到達前に失敗）」になる。そのため Vitest の赤 ・緑という情報が失われる。型検査を Vitest の後へ移すか、Vitest の段に `if: ${{ !cancelled() }}` を付ければ両方の結果が残る。job 名の「web test (Vitest)」は必須 check の名前に関わるため変えないのが妥当だが、job の中身が型検査を含むことを注記に書いておくとよい。
- **中-3　Stop フックのタイムアウトの余裕が評価されていない。** `.claude/settings.json:58` と `.codex/hooks.json:53` のタイムアウトは 300 秒である。完了報告の実測は 35 秒だが、これはこの環境の値である。`DEVELOPMENT.md:85` と `:110` は、`go test -count=1` を 4 コアで 142 秒、2 コア相当で 245.6 秒と記録している。Go と web の両方に変更がある手番では `make test-web` も直列に走る。遅い開発機では 300 秒を超え、フックが打ち切られて警告が出ない恐れがある。§9.4-5 (a) の判断の前提として、設計伝達レポート §4 に残すこと（直すかどうかは開発者の判断）。
- **中-4　完了報告 §9 の否定形確認の走査範囲が狭い。** grep の対象は `docs/process AGENTS.md CLAUDE.md docs/instructions/templates docs/handover/playbook-*.md … web/CLAUDE.md Makefile .claude/hooks .claude/commands` で、`.github/` ・`web/e2e/` ・`DEVELOPMENT.md` ・`docs/design/` を含まない。撤回した前提（「E2E が緑なら本番の形も確かめている」）と、本サブで変えた形（go run → バイナリ、webServer の中の pnpm build → `e2e-build`、flaky で exit 0 → 非 0）は、まさにこれらの場所に書かれていた。高-1〜高-4 と中-1 はすべてこの漏れから生じている。範囲を広げて走査し直し、§9 の表を更新すること。走査語には少なくとも `go run -tags=debug`、`pnpm build && `、`終了コードが 0`、`1 行も変えていない` を加える。

### 低（将来対応）

- **低-1　`scripts/e2e-ports-free.sh` は `/dev/tcp/127.0.0.1` だけを見ている。** vite preview は既定のホスト `localhost` で listen する。`localhost` を `::1` から先に解決する環境（macOS 等）では、`::1` だけで握られたポートを「free」と誤って報告しうる。陽性対照（B7）の `python3 -m http.server` は IPv4 だけである。`::1` も試すか、限界として冒頭に書く。
- **低-2　`check-go-test-count1.sh` の文字列照合に穴がある。** (a) `"-count=1" in l` は `-count=10` にも一致する。(b) `\bmake test-go\b` は `make test-go-debug` にも一致する（`o` と `-` の間が単語境界のため）。フックが `make test-go-debug` だけを呼ぶ形に変わっても [H] は緑のままである。(c) [D] の対象は `AGENTS.md` と `rules-commands-and-env.md` だけで、`DEVELOPMENT.md` ・`.claude/commands/implement_plan*.md` ・`incorporate_plan.md`（報告 §7 で `go test ./...` の例が残っていると自ら挙げたもの）は見ていない。(c) は限界として冒頭に書けば足りる。
- **低-3　`make e2e-only` は `$(call E2E_RUN_AND_CHECK_PORTS,(cd web && pnpm e2e $(P)))` になった。`P` にカンマが入る（例：`-g "a,b"`）と `$(call)` の引数として分割される。** シェルの構文エラーで赤く止まるため黙って通ることは無いが、着手前は通っていた入力である。`Makefile` の使い方の例に注意を 1 行書くか、`P` を変数経由で渡す形にする。
- **低-4　完了報告 §6 の Go の出力が、貼られたコマンドの逐語になっていない。** コマンドは `echo "EXIT=$?"` だが、出力は `test-go-debug EXIT=0` と ラベル付きである。どちらの貼り物も、実際の実行と完全には一致しない（E-125 ・E-126 の逐語性）。数値そのものは生ログ（`ii-go*.txt`）と一致した。
- **低-5　`go-test-debug` の job summary に所要（秒）の行が無い。** `DEVELOPMENT.md:110` は「所要が数秒なら実行されていない」を赤の読み方の 1 番目に置いている。`go-test` job と揃えて所要を出すとよい。
- **低-6　`.claude/commands/add_e2e_spec.md` が `pnpm typecheck:e2e` に触れていない。** 新しい spec を足す担当がこのコマンドを使うので、ここにあれば型検査を確実に経る。CI で捕まるため実害は小さい。設計伝達レポートで案として出すだけでもよい。

## 良かった点

- **根を測ってから直している。** ポートの件は、信号の送り方 3 通りを旧構成で比べ、「突然死のときだけ残る」と特定した。そのうえで「Playwright が生きているときしか動かない手当て（globalTeardown ・trap）では根に届かない」と案を退け、pdeathsig を選んだ。理由が完了報告 §8 で筋の通った形で書かれている。
- **自分の誤りを撤回して記録している。** `ss` が無い環境での空振り（基準値のときの「ポートは空いている」）と、`setsid` の fork で信号が届かなかった実験を、それぞれ訂正として完了報告に残している。計測器を先に確かめる教訓を自ら実践している。
- **flaky の診断が定量的である。** 200 回で 2 回の失敗を捉え、イベント列とアニメの状態（150 回すべて `running`）で原因を確定した。直し方は「状態を待つ」形で、座標の余裕で吸う案（a）を明示的に退けている。直した後は 800/800 で示した。
- **対照の取り方がよい。** B5（非 debug は同じ壊し方で緑）と B6（`failOnFlakyTests: false` なら緑）は、「足した段が無ければ見えなかった」ことを直接示している。
- **副産物として、眠っていた実バグを見つけた。** `m27-02a` の後片付けが `/api/tags/undefined` を叩いて黙って空振りしていた件を、spec の型検査を足すことで検出し、直した。
- **本番ビルドを守る作りになっている。** ブラウザの口は debug だけにあり、release 側の挙動はテストで固定されている。webServer は、`pnpm e2e` を直に叩いた経路でも毎回再ビルドされる形を保っている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 指示に従い、E2E（`make e2e` ／ `make e2e-only`）と全数の `go test ./...` ・`pnpm test` は回していない。それらの結果は、完了報告と生ログ（`scratchpad/ii-*.txt` ・`break-*.txt` ・`flaky-*.txt` ・`int2-*.txt` ・`e2e-base*.txt`）との突き合わせで確かめた。
- レビュー担当が自分で回したもの：`bash scripts/check-go-test-count1.sh`（EXIT=0）と `--self-test`（合格）／ `bash scripts/check-artifact-integrity.sh`（EXIT=0）／ `bash scripts/check-md-emphasis.sh docs/progress/M45-02-completion-report.md`（違反なし）／ `bash -n`（新規 2 本と Stop フック、EXIT=0）／ `go vet ./cmd/tacpendium/`（タグなし ・debug）／ `go test -count=1 ./cmd/tacpendium/`（タグなし ・`debug` ・`debug,embed_web`。すべて ok）／ `pnpm typecheck:e2e`（EXIT=0）／ `pnpm lint`（EXIT=0）／ `pr-checks.yml` の YAML 構造の読み込み（Python）。
- 不明：Playwright 1.63 で webServer が配列の順に直列で起動することを、レビュー担当は本体のコード（バンドル済み）で確かめていない。ただし、embed と vite preview が `e2e-build` の成果物に依存している構成で全数が緑になっているため、実走の上では成り立っていると判断した。
- 不明：GitHub Actions の `ubuntu-24.04` ・`ubuntu-latest` に `setpriv` があるかは確かめられない（util-linux は Ubuntu の必須パッケージのため在る見込みだが、未実走である。高-5）。

## 取り込み結果（自動トリアージ）

製造（`implement_plan_full` Phase C）が 2026-10-04 に追記した。取り込みのコミットは `a6c69fe`（コードと文書）と、完了報告への反映のコミット（下の「完了報告」の行）である。**「高」の不採用は 0 件。** 再レビューの往復は 0 回（上限 2）。

| ID | 採否 | 理由 ・やったこと |
|---|---|---|
| 高-1 | 採用 | 実物で確かめた（`nightly-crossbuild.yml` の注記 4 か所が旧構成のまま）。注記を書き直し、ポートの列挙に 48390 ・49390 を足した。温めの段は存在理由を見直し、`e2e-build` と同じ `-tags=debug` に揃えて残した（バックエンドの webServer の 300 秒枠の中で `go build` が走るため、温める意味は残る）。**あわせて E2E の所要「4〜5 分」が実測（8.5〜8.7 分）と食い違っていたので直した**（nightly 2 か所 ・`pr-checks.yml` 1 か所。レビューの指摘外で、同じ失効の型） |
| 高-2 | 採用 | `support/game-update.ts:16` を「`make e2e-build` が作る `-tags=debug` のバイナリを exec」へ直した |
| 高-3 | 採用 | `aa-interference-probe-{a,b}` の `retries: 0` の理由を、「flaky ではなく failed として数えさせ、恒常的な失敗として読ませるため」へ書き直した（`retries: 0` 自体は残す）。同じ型の設計書 ・テンプレートの記述は中-1 で設計伝達レポートへ回す |
| 高-4 | 採用 | `DEVELOPMENT.md:79` の PR 高速検査の内容に debug タグの job と型検査の 2 段を足した。`:184` の必須 check に新しい job を加えるかは開発者の判断なので、設計伝達レポート §4 で確かめてもらう |
| 高-5 | 採用 | 完了報告 §6.2 に「CI の段は未実走」を明記し、PR の CI で確かめてほしい項目を列挙した（設計伝達レポート §4 にも置く） |
| 中-1 | 採用 | 完了報告 §7 に SUPP-001 の 4 か所（`:794` ・`:802` ・`:815` ・`:1119`）と、広げた走査で見つかった `:805-808` ・`:817`、DES-002 §11.3 の区分表、テンプレートの `:472`（レビューの `:471` は 1 行ずれていた）を足した。設計書 ・テンプレートは直さず、原稿を設計伝達レポート §1 に置く |
| 中-2 | 採用 | 型検査の 2 段を Vitest の後へ移し、`if: ${{ !cancelled() && steps.pnpminstall.outcome == 'success' }}` を付けた。型の誤りがあっても Vitest の結果は残り、Vitest が赤でも型検査は回る。job 名は必須 check の登録名なので変えず、注記に中身を書いた |
| 中-3 | 採用（記録と提案） | 完了報告 §8 に評価を書いた。フックのタイムアウト（`.claude/settings.json` ・`.codex/hooks.json` の 300 秒）と、遅い開発機での `-count=1` の所要（`DEVELOPMENT.md` の 142 秒 ・245.6 秒 ＋ `make test-web`）を並べた。**タイムアウトの値は変えていない**（設定ファイルの変更であり、§9.4-5 (a) を選んだ開発者の判断の前提に関わる）。設計伝達レポート §4 で開発者に確かめてもらう |
| 中-4 | 採用 | 走査の範囲を `.github/` ・`web/e2e/` ・`web/playwright.config.ts` ・`DEVELOPMENT.md` ・`README.md` ・`docs/design/` ・`scripts/` へ広げた。走査語に `go run -tags=debug` ・`pnpm build && ` ・`終了コードが 0` ・`1 行も変えていない` ・flaky と緑の組を足して取り直し、完了報告 §9 を更新した（82 行。新たに見つかった失効は設計書とテンプレートだけで、どちらも製造は直さない） |
| 低-1 | 採用 | `::1` も試すようにした。**この環境は IPv6 を持たないため、`::1` の陽性対照は回せなかった**（`OSError: Address family not supported`）。完了報告 §5 に書いた |
| 低-2 | 採用 | (a) `-count=1(?![0-9])` で照合する。(b) `make test-go(?![-\w])` で照合する。陽性対照を 2 本足した（`-count=10` ・フックが `test-go-debug` だけを呼ぶ）。自己検査は陰性 1 ・陽性 7 で合格。(c) は冒頭の「限界」に書いた |
| 低-3 | 採用 | `$(call)` をやめ、レシピに `rc=0; … || rc=$$?; $(E2E_CHECK_PORTS_AND_EXIT)` と書く形にした。`make -n e2e-only P='-g "a,b" m45-02'` でカンマが割れないことを確かめた |
| 低-4 | 採用 | 完了報告 §6 は、取り込み後の最終の値を、実行したコマンドそのものと出力のまま貼り直した |
| 低-5 | 採用 | `go-test-debug` job に開始時刻の記録と summary の所要の行、「(cached) が 0 でなければ…」の注記を足した |
| 低-6 | 不採用 | `.claude/commands/add_e2e_spec.md` は指示書 §2.1 の変更対象に無く、変えると Codex の製造 Skill の同期も伴う。spec の型の誤りは CI の `Type check (E2E specs)` が捕まえる。案として設計伝達レポート §4 に書く |
