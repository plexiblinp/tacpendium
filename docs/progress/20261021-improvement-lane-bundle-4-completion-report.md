# 改善レーン 束 4 完了報告（検査と規約の文言の束）

| 項目 | 内容 |
|------|------|
| 投入プロンプト | `docs/handover/session-prompts/20261021-improvement-lane-bundle-4.md` 1.0.0（`D-1189`） |
| 着手日 | 2026-10-21 |
| 起点 | `9fa3186`（main。`claude/phase5-design-desk-6-t3p86l` のマージ＝PR #389 を含む。`## GV.` は `followup-backlog.md:3472` に在ることを確かめた） |
| 作業ブランチ | `claude/improvement-lane-bundle-4`（開発者の許可を得て作った。切り替えはしていない） |
| 実行環境 | クラウド（Claude Code on the web・Ubuntu 24.04.5 LTS ・Python 3.13.16 ・pnpm 10.28.0 ・Go 1.26.9） |

> **武装していない。** `docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`CLAUDE.md` ・`.claude/settings.json` ・`.claude/hooks/` ・`web/src/features/punish/` ・`internal/service/punishfinder/` は 1 文字も触っていない（§8 の `git diff --stat`）。ファイルは 1 本も消していない。番号は振っていない。

---

## 1. 一覧（#1〜#16）

| # | followup | 結果 | 触ったファイル | 要旨 |
|---|---|---|---|---|
| 1 | `followup-check-close-word` | **直した** | `scripts/check-followup-backlog.sh` | `DONE_WORDS` に「閉じた」。陽性対照に `【2026-10-20 閉じた＝D-1186】` の行。前後の数は §2.1 |
| 2 | `check-import-order-message-contradicts-comment`（`import-order-baseline-message-contradicts-header` 統合済み） | **直した** | `scripts/check-import-order.sh` | 「BASELINE を下げること」を「レーンの作業中は下げない。下げるのは並走レーンが無い手番だけ」へ。判定は変えていない。冒頭の `:47` の 1 行も同じ向きへ（§2.2） |
| 3 | `count1-check-d-covers-cli-commands` | **直した**（印は 0 行） | `scripts/check-go-test-count1.sh` | [D] に製造 CLI 3 本。行末の印 `# 悪い例` を読んで除く。**★前提が違った**＝3 本の悪い例はフェンスの外（本文のインラインコード）に在り、フェンスの中の `go test` は 3 本とも `-count=1` 付き。⇒ 印を付ける行は 0（§2.3） |
| 4 | `md-emphasis-check-differs-by-environment`（関連 2 行） | **直した** | `scripts/check-md-emphasis.sh` | 描画の部品の版を出力の冒頭に 1 行。既定モードで版がベースライン（`BASELINE_RENDERER_VERSION="4.2.0"`）と違えば判定の前に「版が違うので比べられない」で **exit 3**。markdown-it-py 2.1.0 で再現した（§2.4） |
| 5 | `stale-integration-deny-statements` | **直した**（`AGENTS.md` §9 は既に直っていた） | `.claude/commands/implement_plan_full.md` ・`.claude/commands/incorporate_plan.md` ・`docs/handover/playbook-writing-instructions.md`（§4.69）・`docs/handover/design-instruction-playbook.md`（3.4.0 → **3.4.1**・更新履歴 1 行） | 時点つき（当時＝deny）＋「取り込み系は 2026-09-21 に allow・打てるのは開発者の指示があるときだけ・`mcp__*` は今も deny」を括弧で添えた。`AGENTS.md` §9 の括弧は `fda2bbc`（2026-10-16・見直し 1 回目）で既に入っていた。`phase4-to-phase5-handover.md` は触っていない |
| 6 | `bundle3-stale-docs-claude-md-and-development-md` | (1) **既に直っていた** ／ (2) **直した** | `DEVELOPMENT.md` | (1) `web/package.json` に `typecheck:e2e`＝`tsc -p e2e --noEmit`、`web/e2e/tsconfig.json` の `include` に `../playwright.config.ts` を確かめた。`web/CLAUDE.md` §3 は `fda2bbc` で直っており「まだどの経路でも」は 0 件。(2) 節を「docs だけの PR と `paths` フィルタについて（旧題「全 job を毎 PR 回すことについて」）」へ。**★今は独立の `changes` job ではない**（2026-10-18 に `go vet + go build` の最初の step へ移った＝`pr-checks.yml` の冒頭の注記）ので、そちらの事実で書いた。方針（paths フィルタ ・betterleaks）は開発者の判断として残ると明記。「コンフリクトがある間は `pull_request` のワークフローが起動しない」を 1 段 |
| 7 | `enum-sync-rule-pointer-in-claude-rules` | **直した** | `.claude/rules/enum-sync.md` | 「関連」に `rules-machine-checks.md` の注記「`check-enum-sync.sh` が見ない値の同期」へのポインタ 1 行 |
| 8 | `research-plan-go-version-stale` | **直した** | `.claude/commands/research_plan.md` | 「Go 1.26.2+」を「Go（版は `AGENTS.md` §2 が正本。写さない）」へ。**Codex の同期は不要**（§5） |
| 9 | `dependency-two-year-rule-transitive` | **直した** | `docs/process/rules-dependency-policy.md`（1.3.1 → **1.4.0**） | 「推移依存には当てない（直接依存が保守されていて、その直接依存が要求する版なら可）」＋実例 `@dnd-kit/utilities` 3.2.2（`@dnd-kit/core` 6.3.1 ・`@dnd-kit/sortable` 10.0.0 が要求＝`web/pnpm-lock.yaml`）。推移依存を直接依存へ足す ・`pnpm.overrides` で固定するときは新しく足す依存として当てる、を添えた |
| 10 | `password-lan-line-en-and-usermanual`（`README.en.md` の分） | **直した** | `README.en.md` | `README.md:122-123` と同じ旨の 2 文を英語で。操作説明書は触っていない |
| 11 | `release-day-new-advisory-procedure` | **直した** | `docs/process/public-release-runbook.md`（1.11.0 → **1.12.0**） | §3「同期の前後で迷いやすいところ」の表に 6 を足した（新しいコミットとタグが要る ・同期と全数テストを新しい SHA で ・rc から打ち直す ・止まったタグを付け替えない） |
| 12 | `e2e-delete-tags-called-with-ids` | **既に直っていた**（変更なし） | — | `m27-02a-reachability.spec.ts:73` は `deleteTags(request, tags)`（`CreatedTag[]`）。直したのは `M45-02`（同行の注記）。本リポジトリの履歴では同ファイルの最初のコミット `23fd73f`（2026-10-07）から直った形で在る（履歴の取り込み以前の個別のコミットは本リポジトリに無い）。`typecheck:e2e` が見ていることを赤 → 緑で確かめた（§2.5） |
| 13 | `roster-test-db-row-count-stale` ・`seed-roster-loader-duplicated` ・`surface-buckets-context-default-is-provisional` | **直した** | `web/src/features/combo/moveSurfacing.ts` ・`moveSurfacing.roster.test.ts` ・`moveSurfacing.test.ts` ・`seedRoster.fixture.ts` | (a) 時点つきの実測（CSV 2827 行 / 実 DB 3151 行・差 324 行。移動系 7 code × 32 キャラ = 224 行）／ (b) モジュール内ローダを消して `seedRoster.fixture.ts` を import。置き場は据え置き（理由は §2.6）／ (c) `context` と `stateCodes` の既定値を外した。型検査が 12 か所を止め、すべて `"combo"` を明示した。テストの件数は変わらない（§2.6） |
| 14 | `ensure-web-deps-stale-node-modules` | **直した** | `Makefile` | `web/node_modules/.pnpm/lock.yaml` と `web/pnpm-lock.yaml` を `cmp -s` で比べ、違う（写しが無い）ときも `pnpm install --frozen-lockfile`。置き場は pnpm 9.13.0 と 10.28.0 で確かめた（§2.7） |
| 15 | `move-detail-last-changed-game-version-always-nil` | **据え置き**（godoc に 1 段） | `internal/model/move.go` | consumer は居ない（§2.8）。⇒ 「いま読む consumer は無い・読む側を足すときは `getByIDSQL` と `scanMoveDetail` に列を足してから」を型の godoc に書いた。テストは足していない |
| 16 | 仕上げ | **した** | `docs/process/rules-machine-checks.md`（1.5.0 → **1.6.0**）・`docs/handover/docs-map.md` ・`docs/handover/code-facts.md`（再生成） | 版を上げたのは本束で変えた規則の文書だけ（playbook 3.4.1 ・依存 1.4.0 ・runbook 1.12.0 ・機械検査 1.6.0）。**`rules-work-map.md` は本文を変えていないので版を上げていない**（§6） |

---

## 2. 各項目の確かめ

### 2.1 #1 「閉じた」（`check-followup-backlog.sh`）

**台帳の数**（同じ `followup-backlog.md`・起点 `9fa3186`。台帳の「閉じた」は 28 か所）:

| | 開いている | 解決済み | 判定不能 | 母数（状態判定対象） |
|---|---:|---:|---:|---:|
| 足す前 | **464** | **497** | **153** | 1114 |
| 足した後 | **459** | **503** | **152** | 1114 |

⇒ 6 行が解決済みへ移った（開いている −5 ・判定不能 −1）。

**直す前に赤になる入力**＝新しい自己検査の「閉じた」だけを外した版（`sed 's/|閉じた|/|/'`）で回した:

```
OK  母数を判定結果より先に表示し、読めない行も母数へ含める
OK  同じ節の列構成が違う 2 表を、それぞれのヘッダで読む
NG  完了判定の陽性対照（open=3 / resolved=2）が成立しない
NG  「【日付 閉じた＝…】」を完了の語として読めない
OK  陽性対照: 未エスケープ | による列崩れを読めない行として出す
OK  陰性対照: 空行の無い表では切り離された行が 0
OK  陽性対照: 表の途中へ空行を挿すと、下の 3 行を切り離された行として出す

自己検査: 不合格
EXIT=1
```

**直した後**（`bash scripts/check-followup-backlog.sh --self-test`）:

```
OK  母数を判定結果より先に表示し、読めない行も母数へ含める
OK  同じ節の列構成が違う 2 表を、それぞれのヘッダで読む
OK  陽性対照: 説明中の「済み／完了／クローズ」は解決扱いせず、日付付き後段更新だけを優先する
OK  陽性対照: 「【日付 閉じた＝…】」を完了の語として読む（旧版は open=4 / resolved=1 になる）
OK  陽性対照: 未エスケープ | による列崩れを読めない行として出す
OK  陰性対照: 空行の無い表では切り離された行が 0
OK  陽性対照: 表の途中へ空行を挿すと、下の 3 行を切り離された行として出す

自己検査: 合格(陽性は赤・陰性は緑)
EXIT=0
```

（fixture に 1 行足したため、母数の期待値を 5 → 6、解決済みを 1 → 2、切り離された行を 2 → 3 へ直した。）

**「閉じるときの語」を書いている箇所との揃い**: `AGENTS.md` ・playbook（`playbook-*.md` ・索引）・`docs/handover/session-prompts/README.md` には「閉じるときの語」を定める記述は無かった（`grep '閉じた\|閉じるとき\|完了の語'` の結果）。書いているのは設計卓の引き継ぎプロンプトだけで、最新の `20261020-design-desk-handover.md:101` は「閉じるときは『閉じた』『解消』」＝**本束で検査と揃った**。古い `20261012-…:107`（「解消」）・`20260930-…:124`（「【日付 解消＝…】」）は当時の記録であり、どちらの語も検査が読む。

### 2.2 #2 `check-import-order.sh` のメッセージ

**直す前**＝BASELINE を 99 にした写しで「ベースラインより少ない」を出した:

```
OK  ベースラインより 1 ファイル少ない
    → 本スクリプトの BASELINE を 98 へ下げること

結果: 違反なし
EXIT=0
```

**直した後**（同じ条件）:

```
OK  ベースラインより 1 ファイル少ない
    → ★レーン(worktree / ブランチ)の作業中は BASELINE を下げないこと。
      並走レーンが足したぶんが見えず、マージした瞬間にずれる(D-388 ・D-335)。
      下げるのは並走レーンが無い手番で、作業ツリー全体を 98 と測ったときだけ。

結果: 違反なし
EXIT=0
```

実ツリーは `現在 98 ファイル / ベースライン 98 ファイル` で `OK  ベースラインどおり(増加なし)`。`--self-test` は `自己検査: 合格(陽性は赤・陰性は緑)`。終了コード ・判定は変えていない。

### 2.3 #3 `check-go-test-count1.sh` の [D]

**★前提の食い違い**: 追跡の行は「3 本には意図して置いた悪い例（`go test ./... 2>&1 | grep -v …`）がフェンスの中に在る」としていたが、**実物はフェンスの外**（`implement_plan.md:251` ・`implement_plan_full.md:399` ・`incorporate_plan.md:194` の本文。インラインコード）であった。フェンスの中の `go test` は各 1 行（`:247` ・`:395` ・`:190`）で、いずれも `go test -count=1 ./... > /tmp/gotest.txt 2>&1; echo "EXIT=$?"`。[D] はフェンスの中だけを見るので、**印を付ける行は 0 である。** 印の仕組みは指示どおり入れた（将来フェンスの中へ悪い例を置くとき用）。本文の行に印を付けることはしていない（コードではない行に `# 悪い例` を書くと読み手を迷わせるため）。

**直す前に見逃す入力**＝`implement_plan.md:247` から `-count=1` を外した（確かめた後に元へ戻した。差分 0 を確認）:

```
--- 旧版
[H] .claude/hooks/stop-test.sh: make test-go 経由
[D] 手順書のコード例の go test: 2 行

結果: 違反なし
EXIT=0
--- 新版
NG  .claude/commands/implement_plan.md:247 のコード例の go test に -count=1 が無い: go test ./... > /tmp/gotest.txt 2>&1; echo "EXIT=$?"
[D] 手順書のコード例の go test: 5 行(行末の印 `# 悪い例` で除いた行: 0)

結果: 違反 1 件

直し方: go test に -count=1 を付ける。フックは go test を直に呼ばず make test-go を呼ぶ(DES-002 §11.3 の契約 1)。
EXIT=1
```

**自己検査**（「印のある行は除く ・印の無い行は拾う」の 1 組＝陰性対照に印つきの悪い例を置き、陽性対照で印を外す ＋ CLI のコード例から外す 1 本）:

```
OK  陰性対照(4 面すべて -count=1。コメント・フェンス外・step 名・メッセージ・行末に印 # 悪い例 のある行は数えない) → 緑
OK  陽性対照(Makefile の test-go-debug から外した) → 赤
OK  陽性対照(workflow から外した) → 赤
OK  陽性対照(フックが go test を直に呼ぶ) → 赤
OK  陽性対照(手順書のコード例から外した) → 赤
OK  陽性対照(ターゲットが消えた(空回り)) → 赤
OK  陽性対照(-count=10 に化けた) → 赤
OK  陽性対照(フックが test-go-debug だけを呼ぶ) → 赤
OK  陽性対照(製造 CLI の悪い例から印を外した) → 赤
OK  陽性対照(製造 CLI のコード例から外した) → 赤

自己検査: 合格(陽性は赤・陰性は緑)
EXIT=0
```

実ツリー: ``[D] 手順書のコード例の go test: 5 行(行末の印 `# 悪い例` で除いた行: 0)`` ・`結果: 違反なし`。**`.claude/commands/` は本項では変えていない**（変えたのはスクリプトだけ）。

### 2.4 #4 `check-md-emphasis.sh` の描画の部品の版

**確かめた環境と版**（playbook §4.82）:

| 環境 | 部品 | 版 | 既定モードの結果 |
|---|---|---|---|
| **クラウド**（本セッション・Ubuntu 24.04.5 LTS ・Python 3.13.16・pip で `/root/.local`） | markdown-it-py | **4.2.0** | 現在 49 行 / ベースライン 49 行・緑 |
| クラウド（同じ機械・使い捨ての venv に `markdown-it-py==2.1.0` を入れた） | markdown-it-py | **2.1.0** | 旧版＝`NG ベースラインから 423 行増加`（472 行）・EXIT=1 ／ 新版＝比較不能・**EXIT=3** |
| **ローカルの devContainer**（開発者の実測・2026-10-22・ブランチ `claude/nifty-cannon-w4fnpa` の `/workspaces/combomgr`） | `python3-markdown-it`（apt・`.devcontainer/Dockerfile`。ベースイメージは Debian bookworm） | **2.1.0**（`python3 -c 'import markdown_it; print(markdown_it.__version__)'` の出力） | 新版では比較不能・exit 3 になる（同じ版をクラウドで入れたときと同じ。上の行） |

> **【2026-10-22 確定】** devContainer の版は **2.1.0**（開発者の実測）。本報告の初版はこれを「推測: 2.1.0 系と仮定」としていた。根拠＝追跡の行が記録した devContainer の値「`fb31d388` で 447 行」と、クラウドで 2.1.0 を入れて出た 472 行が同じ桁であり、4.2.0 の 49 行とは桁が違う。**⇒ 環境で緑の意味が変わる原因は描画の部品の版（4.2.0 ／ 2.1.0）と確定した。**

**直す前（旧版 ＋ 2.1.0）**:

```
NG  ベースラインから 423 行増加。今回書いた行に閉じない強調がある可能性が高い。
  内訳は --list。直しかたは「閉じ `**` の直前の約物を強調の外へ出す」
  (例: `**A（B）**は` → `**A**（B）は`)。

結果: 違反 1 件
EXIT=1
```

**直した後（新版 ＋ 2.1.0）**:

```
判定: CommonMark 実装で描画し(フェンス内は除外 ・行をまたぐ強調は段落で判定)、コードスパンを除いた出力にリテラルの `**` が残る行
描画の部品: markdown-it-py 2.1.0 / Python 3.13.16(ベースラインの測定: markdown-it-py 4.2.0)

版が違うので比べられない: 床 49 行は markdown-it-py 4.2.0 で測った値であり、
  この環境の 2.1.0 では同じツリーでも別の行数が出る。緑 ／ 赤の判定をしない。
  対処: markdown-it-py 4.2.0 の環境で回す(例: pip install 'markdown-it-py==4.2.0')。
  ★この環境の値で BASELINE_BROKEN を書き換えないこと。ファイル引数モード(書き込み時の検査)は版を問わず回る。

結果: 比較不能(検査していない。緑ではない)
EXIT=3
```

**直した後（新版 ＋ 4.2.0＝本環境）**: `描画の部品: markdown-it-py 4.2.0 / Python 3.13.16(ベースラインの測定: markdown-it-py 4.2.0)` ・`現在 49 行 / ベースライン 49 行` ・`結果: 違反なし` ・EXIT=0。

**決めたこと（製造判断）**:

- **比べるのは markdown-it-py の版だけ**（Python の版は出すが比べない）。床 49 は Python 3.13.16、その前の床は 3.11.15 で、どちらも 4.2.0 で記録どおりの値が出ている（スクリプトの経緯コメント）。
- **exit 3 にした**（2 は「未実行（依存欠落）」で既に使っている。比較不能は「回したが比べなかった」であり別の状態）。依存欠落は従来どおり exit 2 が先に効く（自己検査の「依存欠落」対照が緑）。
- **止めるのは既定モードだけ。** ファイル引数モード（`docs/progress/` の書き込み時検査）と `--self-test` は止めない。前者はベースラインと比べないため、後者は描画の振る舞いそのものを対照で見るため（2.1.0 でも自己検査は合格した）。
- **ベースラインの版の記録はスクリプトの中**（`BASELINE_RENDERER_VERSION="4.2.0"`。床 `BASELINE_BROKEN` の直下）。ベースラインは別ファイルではなく同スクリプトの定数であるため。「床を測り直すときは版も一緒に直す（数字が 2 か所）」を注記した。
- 自己検査に 1 組を足した（陽性＝`MD_EMPHASIS_FORCE_RENDERER_VERSION` で版を差し替えると判定を出さずに exit 3 ／ 陰性＝同じ条件でもファイル引数モードは判定する）。
- **版を固定するか（devContainer に 4.2.0 を入れる）は決めていない**——`AGENTS.md` §6（版の固定は開発者へ提案）。出力の「対処」は環境を選ぶ案内であってリポジトリの版を固定しない。

### 2.5 #12 `deleteTags` と `typecheck:e2e`

`web/e2e/support/tags.ts:45` の `deleteTags(request, tags: readonly CreatedTag[])` に対し、spec `:73` は `deleteTags(request, tags)`。**もう直っている。** `typecheck:e2e` が見ていることを、id の配列へ一時的に戻して確かめた（確かめた後に元へ戻し、`git status` に spec が出ないことを確認）:

```
$ pnpm typecheck:e2e      # :73 を deleteTags(request, tags.map((t) => t.id)) にした状態
> tacpendium-web@ typecheck:e2e /home/user/combomgr/web
> tsc -p e2e --noEmit

e2e/m27-02a-reachability.spec.ts(73,33): error TS2345: Argument of type 'number[]' is not assignable to parameter of type 'readonly CreatedTag[]'.
  Type 'number' is not assignable to type 'CreatedTag'.
 ELIFECYCLE  Command failed with exit code 2.
EXIT=2

$ pnpm typecheck:e2e      # 元へ戻した状態
> tacpendium-web@ typecheck:e2e /home/user/combomgr/web
> tsc -p e2e --noEmit
EXIT=0
```

`pr-checks.yml:467` も `pnpm typecheck:e2e` を回している。`web/e2e/` は本束で変えていないので `make e2e-only` は回していない（段 (ii) の `make e2e` 全数は §7）。

### 2.6 #13 `web/src/features/combo/` の 3 件

**(a) 行数の実測**（2026-10-21・main `9fa3186`）＝マイグレーションを全適用した使い捨ての DB（`migration.Run` ＋ `SELECT COUNT(*)`。一時の Go プログラムはリポジトリの外へ移した）:

```
moves=3151 characters=32
movement rows=224 codes=7
```

CSV は 2827 行（同テストの主張と一致）。⇒ **差 324 行**、うち移動系 7 code × 32 キャラ = 224 行。`moveSurfacing.roster.test.ts` 冒頭と、`seedRoster.fixture.ts` の同型の記述（2026-09-12 の 3057 行）の両方を時点つきへ直した。テスト名の「★実 DB は 3026 行」も「3151 行＝2026-10-21 実測」へ。

**(b) ローダの統合**: `moveSurfacing.roster.test.ts` のモジュール内の `parseCsv` ・`loadCharacter` ・`SEED_DIR` ・`CHARACTER_FILES` を消し、`./seedRoster.fixture` から `CHARACTER_FILES` ・`loadCharacter` を import した。2 本は同型であり（fixture 側も `isDerived` を写す）、件数は変わらない。

**置き場**＝`web/src/features/combo/seedRoster.fixture.ts` に**据え置いた**。検討した案:

| 案 | 採否 | 理由 |
|---|---|---|
| **据え置き**（読み手と同じディレクトリ） | **採った** | 読み手 3 本（`moveSurfacing.roster.test.ts` ・`specialFamilyLabel.roster.test.ts` ・`specialFamilyRepresentativeName.roster.test.ts`）がすべて同じディレクトリ。`.fixture.ts` は vitest の include（`src/**/*.test.{ts,tsx}`）に拾われず、実行時コードから import されないので `vite build` の bundle に入らない。`web/tsconfig.json` の include（`src`）に入るので型検査は受ける |
| `web/src/test/` 等の共有置き場を新設 | 採らない | `web/src/` にテスト専用の共有部品の置き場は無く、型に無いディレクトリが増える（§3 の `AGENTS.md` の構成にも無い）。読み手が 1 ディレクトリに閉じているうちは利得が無い |
| `web/e2e/support/` | 採らない | 別の tsconfig ・別の実行系（Playwright）であり、vitest から引くと境界をまたぐ |

ファイル冒頭に、読み手 ・置き場の理由 ・「実行時コードから import しないこと」を書いた。

**(c) `context` を必須に**: `surfaceBuckets(moves, entries, stateCodes, context)` の `stateCodes` と `context` の既定値を外した（`context` を必須にするには前の引数も既定を外す必要がある。固有状態の無い呼び元は `[]` を渡す）。**型検査で止まることの確認**＝シグネチャだけ変えた状態で `pnpm lint`（= `tsc --noEmit`）が **EXIT=2・`error TS2554: Expected 4 arguments, but got 2.` が 12 件**（`moveSurfacing.test.ts` 10 ・`moveSurfacing.roster.test.ts` 2。うち 2 件は 3 引数）。roster 側の 1 行で書かれた 4 か所は同じ手番で先に直していた。すべて従来の既定と同じ `"combo"` を明示して直した後、`pnpm lint` は EXIT=0。**本番の呼び元 `VirtualController.tsx:150` は元から 4 引数**で変更なし。

> **★`pnpm typecheck` というスクリプトは `web/package.json` に無い**（`ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL  Command "typecheck" not found`）。`web/src/` の型検査は `pnpm lint`（`tsc --noEmit`）である（`web/CLAUDE.md` §3）。投入プロンプトの「`pnpm typecheck`」は `pnpm lint` と読んで回した。

**件数**（触ったファイルとその読み手 5 本＝`moveSurfacing.roster.test.ts` ・`moveSurfacing.test.ts` ・`hooks/useControllerInputOmission.test.ts` ・`specialFamilyLabel.roster.test.ts` ・`specialFamilyRepresentativeName.roster.test.ts`）:

| | Test Files | Tests | EXIT |
|---|---:|---:|---:|
| 変更前（基準値） | 5 passed | **113** passed | 0 |
| 変更後 | 5 passed | **113** passed | 0 |

⇒ 差 0。全数は §7。

### 2.7 #14 `ensure-web-deps`

**lock の写しの置き場**: `web/package.json` と `web/pnpm-lock.yaml` を使い捨てのディレクトリへ写し、`pnpm dlx pnpm@9.13.0 install --frozen-lockfile --ignore-scripts` で入れた（`.modules.yaml` の `packageManager: pnpm@9.13.0`）。⇒ **`node_modules/.pnpm/lock.yaml` が在り、`pnpm-lock.yaml` とバイト一致**（`cmp` で SAME）。本環境の pnpm 10.28.0 が入れた `web/node_modules/.pnpm/lock.yaml` も同じく一致。

**直す前に見逃す入力**＝`web/node_modules/.pnpm/lock.yaml` の末尾に 1 行足して「古い node_modules」を作った:

```
=== (1) 一致している状態
EXIT=0
=== (2) 古い node_modules を作る(写しを 1 行ずらす)
食い違いを作った
--- 旧 Makefile
make: Entering directory '/home/user/combomgr'
make: Leaving directory '/home/user/combomgr'
EXIT=0
旧版: 食い違ったまま
```

**直した後**（同じ入力で `make ensure-web-deps`）:

```
web/node_modules が web/pnpm-lock.yaml と食い違っています(node_modules/.pnpm/lock.yaml が違う・無い)。pnpm install を実行します...
Lockfile is up to date, resolution step is skipped
Already up to date

Done in 1.1s
EXIT=0
```

その後 `cmp` で一致 ／ もう一度 `make ensure-web-deps` は何も出さず EXIT=0（冪等）。**既存ターゲットの振る舞いを変えた**ため、`ensure-web-deps` に依存する `test-web` ・`e2e` の全数を回した（§7）。

### 2.8 #15 `LastChangedGameVersion` の consumer

| 見た先 | 結果 |
|---|---|
| Go の本番コードで `model.Move` の `.LastChangedGameVersion` を読む箇所 | **0**（`grep -rn '\.LastChangedGameVersion' internal cmd`＝当たるのは `repository/combo` の `AffectedMove`〔別の型〕・`api/debug` のリクエスト・`seedgen` の CSV 行だけ） |
| API の詳細の DTO | `internal/api/move/dto.go` の `MoveDetailResponse`（`toMoveDetailResponse`）はフィールドを明示して写し、本フィールドを写さない |
| フロント | `web/src/features/moves/types` の `Move` に本フィールドは無い。`lastChangedGameVersion` を読むのは `AffectedMove`（影響コンボの画面）だけ |

⇒ **consumer は居ない。** 指示どおり型の godoc に「いま読む consumer は無い ・読む側を足すときは `getByIDSQL` と `scanMoveDetail` に列を足してから」を書き、据え置いた。**理由**＝読む側が無いのに `SELECT` へ足すと、使われない列を運ぶテストと SQL が増え、`move-divergence-guard-is-one-directional`（ガードが片方向）の論点を本束の射程で動かすことになる。FR702 の判定と影響コンボの画面は `repository/combo` が列を直接読んでいる。

---

## 3. 開発者に確かめてもらうこと

1. **ローカルの devContainer の markdown-it-py の版**（§2.4）: `python3 -c 'import markdown_it; print(markdown_it.__version__)'`。**2.1.0 系なら、以後 devContainer の `bash scripts/check-md-emphasis.sh` は exit 3（比較不能）を返す**（赤ではなく「比べられない」）。そろえるか（devContainer へ 4.2.0 を入れる＝`AGENTS.md` §6 の版の固定）の判断は開発者。
2. **#3 の前提の食い違い**（§2.3）: 悪い例はフェンスの外に在り、印を付ける行は 0 だった。印の仕組みは入れてある。

---

## 4. 設計卓への申し送り（followup の各行の処遇の原稿）

**★`followup-backlog.md` は書いていない。** 下は設計卓が状態欄の末尾へ足す原稿である（`【日付 状態語＝…】` の形。状態語は §2.1 のとおり検査が読む）。

| followup | 処遇 | 原稿（状態欄の末尾へ） |
|---|---|---|
| `followup-check-close-word` | **解消** | 【2026-10-21 解消＝改善レーン 束 4（`docs/progress/20261021-improvement-lane-bundle-4-completion-report.md` §2.1）。`DONE_WORDS` に「閉じた」・陽性対照 1 行。台帳の数 開いている 464 → 459 ／ 解決済み 497 → 503 ／ 判定不能 153 → 152】 |
| `check-import-order-message-contradicts-comment` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §2.2。実行時の案内を「レーンの作業中は下げない・並走レーンが無い手番だけ」へ。判定は変えていない】 |
| `count1-check-d-covers-cli-commands` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §2.3。[D] に製造 CLI 3 本 ・行末の印 `# 悪い例` を除く形。★悪い例はフェンスの外に在ったため印を付けた行は 0】 |
| `md-emphasis-check-differs-by-environment` | **部分解消** | 【2026-10-21 部分解消＝改善レーン 束 4 §2.4。版を出力し、ベースラインの版（4.2.0）と違えば exit 3 で比較不能。クラウド 4.2.0 を実測 ・2.1.0 で 472 行を再現。devContainer は 2.1.0（2026-10-22 開発者の実測）。そろえるかは 2026-10-22 開発者の決定＝そろえる（devContainer を 4.2.0 に固定・`AGENTS.md` §6）。実施は devContainer を直している別のセッション（`session-start.sh` の版の固定も同じ手番）。残り＝その着地】 |
| `md-emphasis-baseline-renderer-version-dependent` ・`check-md-emphasis-is-not-portable`（関連） | **部分解消**（同上） | 【2026-10-21 部分解消＝改善レーン 束 4 §2.4（`md-emphasis-check-differs-by-environment` と同じ手番）。版が違う環境では床と比べない形になった。版の固定は開発者の判断のまま】 |
| `check-md-emphasis-baseline-stale`（代表の行） | **据え置き**（本束は版の確認だけ） | 【2026-10-21 追記＝改善レーン 束 4 で版の確認を入れた（§2.4）。床 49 は 4.2.0 で現在 49 と一致】 |
| `stale-integration-deny-statements` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §1 #5。CLI 2 本 ・playbook §4.69（3.4.1）を時点つきへ。`AGENTS.md` §9 は `fda2bbc` で既に直っていた】 |
| `bundle3-stale-docs-claude-md-and-development-md` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §1 #6。(1) は `fda2bbc` で直っていた ／ (2) `DEVELOPMENT.md` の節を今の形（`go vet + go build` の判定の step で docs だけの PR は重い 3 job を skip）へ ・コンフリクト中は `pull_request` のワークフローが起動しない を 1 段。方針は `ci-paths-filter-recheck-after-required-checks` に残る】 |
| `ci-paths-filter-recheck-after-required-checks` | **据え置き**（注記のみ） | 【2026-10-21 追記＝`DEVELOPMENT.md` の節の失効した記述は改善レーン 束 4 が今の事実へ直した。判断（paths フィルタ ・betterleaks の必須化）は未着手のまま】 |
| `enum-sync-rule-pointer-in-claude-rules` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §1 #7】 |
| `research-plan-go-version-stale` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §1 #8。版の数字を写さず `AGENTS.md` §2 を指す形。Codex の同期は不要（Skill は本文を直接読む）】 |
| `dependency-two-year-rule-transitive` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §1 #9（`rules-dependency-policy.md` 1.4.0）】 |
| `password-lan-line-en-and-usermanual` | **部分解消** | 【2026-10-21 部分解消＝`README.en.md` に英語の 2 文（改善レーン 束 4）。残り＝操作説明書（`usermanual-final-edition` の手番）】 |
| `release-day-new-advisory-procedure` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §1 #11（runbook 1.12.0 §3 の表の 6）】 |
| `e2e-delete-tags-called-with-ids` | **解消**（直っていたことの確認） | 【2026-10-21 解消＝`M45-02` で直っていた（spec `:73` の注記）。`typecheck:e2e` が見ていることを赤 → 緑で確認＝改善レーン 束 4 §2.5】 |
| `roster-test-db-row-count-stale` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §2.6 (a)。CSV 2827 / 実 DB 3151・差 324（時点つき）】 |
| `seed-roster-loader-duplicated` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §2.6 (b)。ローダは `seedRoster.fixture.ts` の 1 本。置き場は据え置き（理由は同節）】 |
| `surface-buckets-context-default-is-provisional` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §2.6 (c)。`context` ・`stateCodes` の既定値を外した。型検査が 12 か所を止め `"combo"` を明示】 |
| `ensure-web-deps-stale-node-modules` | **解消** | 【2026-10-21 解消＝改善レーン 束 4 §2.7。`node_modules/.pnpm/lock.yaml` と `pnpm-lock.yaml` を比べる（pnpm 9.13.0 ・10.28.0 で置き場を確認）】 |
| `move-detail-last-changed-game-version-always-nil` | **解消**（据え置きと決めた） | 【2026-10-21 解消＝consumer 0 を確かめて据え置き。型の godoc に「いま読む consumer は無い」（改善レーン 束 4 §2.8）。読む側が出たら `getByIDSQL` と `scanMoveDetail` へ足す】 |

**新しい候補**（番号は振っていない。起票するかは設計卓）:

| # | 候補 | 内容 |
|---|---|---|
| 4-1 | `check-md-emphasis` の「減った」の案内 | `check-md-emphasis.sh` の「ベースラインから N 行減少。本スクリプトの BASELINE_BROKEN を N へ更新してよい」は、#2 と同じ型（同スクリプト冒頭の「レーンごとに測って下げてはならない」と逆向き）。本束の射程外のため直していない。直し方は #2 と同じ 3 行 |
| 4-2 | 投入プロンプトの `pnpm typecheck` | `web/package.json` に `typecheck` は無く、`web/src/` の型検査は `pnpm lint`。投入プロンプト（と同じ書き方の雛形が在るなら）を `pnpm lint` へ |
| 4-3 | devContainer の markdown-it-py（**2026-10-22 開発者の決定＝そろえる。実施は devContainer を直している別のセッション**） | 本束で devContainer の既定モードは exit 3 を返す（devContainer は 2.1.0＝2026-10-22 実測。§3 の 1）。そろえるなら `.devcontainer/Dockerfile` の apt から pip の 4.2.0 へ（`AGENTS.md` §6 の提案事項）、そろえないなら devContainer では床と比べない運用を `rules-machine-checks.md` に 1 行 |

---

## 5. Codex の派生物の同期

`.claude/commands/` を 3 本変えた（`implement_plan_full.md` ・`incorporate_plan.md` ・`research_plan.md`）。**いずれも本文の文言だけで、製造系コマンドの追加 ・削除 ・改名ではない。** `docs/human-notes/codex/README.md` §4（`/sync_codex_config` の同期対象マップ）では「ワークフロー本文 → `.claude/commands/*.md` のみ（Skill が直接読む）」であり、二重表現している 3 点（settings の deny ／ hook 登録 ／ 製造系コマンドの集合）に当たらない。⇒ **同期は不要**（`.agents/skills/tacpendium-manufacturing-workflow/SKILL.md` は Go の版を持たないことも確かめた）。`.claude/settings.json` ・`.claude/hooks/` は変えていない。

---

## 6. 規則の文書の版

| 文書 | 版 | 変えた中身 |
|---|---|---|
| `docs/handover/design-instruction-playbook.md`（索引） | 3.4.0 → **3.4.1** | §4.69 の機序の文を時点つきへ（本文は `playbook-writing-instructions.md`。分冊は索引の版に従う） |
| `docs/process/rules-dependency-policy.md` | 1.3.1 → **1.4.0** | 推移依存に 2 年の基準を当てない |
| `docs/process/public-release-runbook.md` | 1.11.0 → **1.12.0** | 当日の新しい勧告の手順 |
| `docs/process/rules-machine-checks.md` | 1.5.0 → **1.6.0** | 本束で変えた検査 3 本の行（版の確認 ・[D] の対象と印 ・「閉じた」） |
| `docs/process/rules-work-map.md` | **1.3.0 のまま** | 本文を変えていない（本束の作業は既存の行＝改善レーン ・画面 ・Go のモデル ・`Makefile` で引けた） |
| `docs/handover/docs-map.md` ・`docs/handover/code-facts.md` | 再生成 | §7 |

`AGENTS.md` ・`DEVELOPMENT.md` ・`README.en.md` ・`.claude/rules/enum-sync.md` ・`.claude/commands/*.md` は版を持たない。

---

## 7. 段 (ii) の全数

起点 `9fa3186`。Go（`internal/model/move.go` の godoc）と `web/src/` と `Makefile` に触れたので全数を回した。出力は全量をファイルへ落とし、`EXIT=` と件数を貼る。

| 対象 | コマンド | 結果 |
|---|---|---|
| Go（debug タグ・上位集合） | `make test-go-debug > go.txt 2>&1; echo "EXIT=$?"` | **EXIT=0**・`ok` 71 パッケージ・`FAIL` 0（`go test -count=1 -tags=debug ./...`） |
| Go（非 debug） | `make test-go > go-nodebug.txt 2>&1; echo "EXIT=$?"` | **EXIT=0**・`ok` 70 パッケージ・`FAIL` 0 |
| Vitest | `make test-web > web.txt 2>&1; echo "EXIT=$?"` | **EXIT=0**・`Test Files  262 passed (262)` ・`Tests  3511 passed (3511)` |
| 型検査（`web/src/`） | `cd web && pnpm lint` | **EXIT=0** |
| 型検査（`web/e2e/`） | `cd web && pnpm typecheck:e2e` | **EXIT=0** |
| E2E | `make e2e > e2e.txt 2>&1; echo "EXIT=$?"` | **EXIT=0**・`487 passed (9.8m)`・失敗 0 ・flaky 0（`E2E ports: free (47390 5273 48390 49390)`）。走らせている間は Go と `web/src/` を編集していない |
| 常設の検査 | §8 | **全数 exit 0**（リリース系 5 本を除く） |

---

## 8. 常設の検査と差分

1 本目に `check-artifact-integrity.sh`、続けて `scripts/check-*.sh` の全数（リリース系 5 本＝`check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-manual-images.sh` ・`check-dist-readme.sh` ・`check-release-version.sh` は除く＝`rules-work-map` §2.2）。左の数は終了コード:

```
0 check-artifact-integrity.sh
0 check-browser-storage-keys.sh
0 check-change-number-sync.sh
0 check-code-doc-refs.sh
0 check-completion-report-md-emphasis.sh
0 check-derived-docs.sh
0 check-doc-inventory.sh
0 check-doc-refs.sh
0 check-enum-sync.sh
0 check-followup-backlog.sh
0 check-go-test-count1.sh
0 check-import-order.sh
0 check-instruction-format.sh
0 check-md-emphasis.sh
0 check-migration-license.sh
0 check-playbook-index.sh
0 check-progress-log-index.sh
0 check-public-snapshot.sh
0 check-stop-discipline.sh
0 check-third-party-attribution.sh
```

- 自己検査は `check-artifact-integrity.sh` が全数を回し `結果: 違反なし`。本束で変えた 4 本の `--self-test` は §2.1〜§2.4 のとおり合格。
- `check-md-emphasis.sh`＝`現在 49 行 / ベースライン 49 行`（4.2.0）。本報告はファイル引数モードで `検出: 0 行`。
- `check-doc-inventory.sh`＝`結果: 型に無いファイルなし`。
- `check-derived-docs.sh`（情報提供型）は `retrospective-digest-*.md` の陳腐化疑いを出す。源泉は設計卓の `2e7bdeb`（2026-10-21）であり本束より前。digest の再蒸留は設計卓の手番のため触っていない。
- `docs-map.md` の再生成は「生成したツリー: ブランチ `(detached HEAD)`」と記録した（作業ツリーが detached HEAD のまま `claude/improvement-lane-bundle-4` を付け替える運用のため）。

**`git diff --stat 9fa3186`**（本報告を除く）:

```
 .claude/commands/implement_plan_full.md            |  2 +-
 .claude/commands/incorporate_plan.md               |  2 +-
 .claude/commands/research_plan.md                  |  2 +-
 .claude/rules/enum-sync.md                         |  1 +
 DEVELOPMENT.md                                     | 29 ++++---
 Makefile                                           | 14 +++-
 README.en.md                                       |  3 +-
 docs/handover/code-facts.md                        |  2 +-
 docs/handover/design-instruction-playbook.md       |  3 +-
 docs/handover/docs-map.md                          | 17 ++--
 docs/handover/playbook-writing-instructions.md     |  2 +-
 docs/process/public-release-runbook.md             |  3 +-
 docs/process/rules-dependency-policy.md            |  3 +-
 docs/process/rules-machine-checks.md               |  8 +-
 docs/progress/progress-log.md                      |  6 ++
 internal/model/move.go                             |  5 ++
 scripts/check-followup-backlog.sh                  | 24 ++++--
 scripts/check-go-test-count1.sh                    | 40 +++++++---
 scripts/check-import-order.sh                      |  7 +-
 scripts/check-md-emphasis.sh                       | 55 ++++++++++++-
 .../features/combo/moveSurfacing.roster.test.ts    | 93 +++++-----------------
 web/src/features/combo/moveSurfacing.test.ts       | 20 ++---
 web/src/features/combo/moveSurfacing.ts            | 11 ++-
 web/src/features/combo/seedRoster.fixture.ts       | 28 ++++---
 24 files changed, 231 insertions(+), 149 deletions(-)
```

**触ってはならない面**＝`git diff --stat 9fa3186 -- .claude/settings.json .claude/hooks/ docs/process/parallel-board.md docs/handover/followup-backlog.md docs/design/ CLAUDE.md web/src/features/punish/ internal/service/punishfinder/` の出力は **0 行**（空）。

---

## 9. ブランチ

`claude/improvement-lane-bundle-4`（`git branch claude/improvement-lane-bundle-4` を 1 回。コミットのたびに `git branch -f claude/improvement-lane-bundle-4 HEAD` を別の呼び出しで打ち、`git push origin claude/improvement-lane-bundle-4` の単一形で push した）。コミットは `0e14b23`（#1〜#11）・`4e6c508`（#13〜#16）＋ 本報告のコミット。

---

*以上。*
