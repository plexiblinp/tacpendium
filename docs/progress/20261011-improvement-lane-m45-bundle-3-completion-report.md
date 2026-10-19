# 改善レーン M45 束 3 完了報告（E2E ・CI の運用 ・テンプレート ・規約の小さな残り）

| 項目 | 内容 |
|------|------|
| 投入プロンプト | `docs/handover/session-prompts/20261011-improvement-lane-m45-bundle-3.md` 1.0.0（`D-1119`） |
| 着手日 | 2026-10-11 |
| 起点 | `90765f7` |
| 作業ブランチ | `claude/friendly-dirac-su19y5` |
| コミット | `641dc66` ・`47e19fa` ・`2b9139f` ・`b8f1006` ・`d139d84` ・`c623638` ＋ 本報告のコミット |

> アプリの振る舞いは変えていない（`internal/` ・`web/src/` ・`cmd/` ・`migrations/` ・`character_data/` は無変更）。依存の版も変えていない。`CLAUDE.md` ・台帳 ・ボードは 1 文字も触っていない。

---

## 1. 一覧（§2 の全行）

### 1.1 E2E ・CI

| スラッグ | 結果 | 触ったファイル | 要旨 |
|---|---|---|---|
| `m44-05-nav-overflow-depends-on-environment` | **直した** | `web/e2e/m44-05-layout-and-titles.spec.ts` | 「幅 800 ならはみ出す」の決め打ちをやめ、`/settings` で**幅を 1200 から 640 まで 20px 刻みで縮め、最初にはみ出した幅を使う**ヘルパ `navOverflowWidth` を足した（640 未満はナビがメニューに畳まれる）。**見つからなければ赤**（前提が崩れたことを skip で隠さない）。2 本目（1280 から縮める）にも「縮めた幅ではみ出している」の前提の確認を足した。**★旧版の 2 本目は、はみ出さない環境では空振りで緑だった**（下の再現で実測）。日本語のフォントの導入は提案だけ（§3） |
| `pr-checks-skip-docs-only` | **直した**（(1)）／ **解消済み**（(2)） | `.github/workflows/pr-checks.yml` | (1) 軽い job `changes`（表示名 `changed files`）を先頭に足し、PR の変更ファイルを REST API（`gh api …/pulls/N/files`）で引いて `docs_only` を出す。`go test` ・`go test (debug tag)` ・`web test (Vitest)` に `needs: changes` ＋ `if: ${{ !cancelled() && needs.changes.outputs.docs_only != 'true' }}`。**job の名前は 1 つも変えていない。** (2) **`workflow_dispatch` はすでに在った**（起点の `pr-checks.yml:29`。`M24-09a` の時点で足されていた）⇒ 直していない。判定の範囲は §1.3 |
| `playwright-config-not-type-checked` | **直した** | `web/e2e/tsconfig.json` | `include` に `"../playwright.config.ts"` を足した。型の誤りは 0 件だった（直したコードは無い）。破壊確認＝末尾に `const __zz: number = "x";` を足すと `playwright.config.ts(272,7): error TS2322` で exit 2、戻して exit 0 |
| `pnpm-e2e-interrupted-exits-zero` | **直した** | `Makefile` ・`docs/process/rules-commands-and-env.md` | `make e2e` ・`e2e-only` は `./node_modules/.bin/playwright test` を**直接**呼ぶ（変数 `E2E_PLAYWRIGHT`）。選んだ理由は §1.4 |

### 1.2 テンプレート ・コマンド ・規約

| スラッグ | 結果 | 触ったファイル | 要旨 |
|---|---|---|---|
| `templates-and-cli-go-test-count1-examples` | **直した**（data テンプレートの `:243` だけ解消済み） | `docs/instructions/templates/M{N}-{NN}-{slug}.template.md`（1.10.0）・`.claude/commands/implement_plan.md` ・`implement_plan_full.md` ・`incorporate_plan.md` ・`add_e2e_spec.md` | テンプレート＝`:202`（§2.2）・`:426`（§5）に `-count=1` ／ `:457`（§7 のルートを足すサブ）＝「embed 配信を通る spec は 1 本だけ（`m45-02-production-static-serving`）。新しいルートはそこへ足さない限り通らない」へ ／ `:472`（`retries: 0` の理由）＝「`failOnFlakyTests` で retry の緑も非 0 だが、検出器の赤を flaky ではなく failed として数えさせるため」へ ／ `:17`（版 1.7.0 の履歴）は**書き換えず注記**を添えた（歴史の記録）。**data テンプレート `:243` は `6347eff`（2026-10-04）で `make test-go-debug` に置換済み＝解消済み。** 製造 CLI 3 本の例を `go test -count=1 ./... > /tmp/gotest.txt` へ。`add_e2e_spec.md` に「3-4. 型検査と実行」（`pnpm typecheck:e2e` ・`make e2e-only`）と冒頭の注記。**`check-go-test-count1.sh` の [D] の対象拡張は提案**（§3-3） |
| `sync-codex-after-m45-02` | **直した**（＝同期を回した。差分は 0） | なし | §5 に要旨 |
| `enum-sync-rule-for-non-model-values` | **直した** | `docs/handover/playbook-writing-instructions.md`（§4.8.4 新設）・`docs/process/rules-machine-checks.md`（1.2.0） | 指示書を書く側＝playbook §4.8.4 ／ 実装する側＝`rules-machine-checks.md` の `check-enum-sync.sh` の行と、その直後の注記（**実装する側の正本**）。`.claude/rules/enum-sync.md` には書いていない。★置き場の判断＝`rules-*.md` に「コーディング規約」の分冊は無い。本規則は `check-enum-sync.sh` の射程の外を補う規則なので、その検査の行の隣が最も引かれると判断した（`rules-verify-and-report.md` は報告の規則であり主題が違う） |
| `playbook-460-mechanism-paragraph-stale` | **直した** | `docs/handover/playbook-change-and-design-docs.md:176` | 「取り込み系の git 操作は 2026-09-21 に `allow` へ移った（`D-929`・5 つの形だけ）が、打ってよいのは開発者が指示したときと自ブランチへの開発者のコミットを取り込むときだけ。`mcp__*` は `deny`」へ。**結論「自分では取りに行けない」は変わらない**。同型の旧い記述が他に 4 か所ある（§4-1。直していない） |
| `agents-md-process-review-line` | **直した** | `AGENTS.md`（§9 の末尾＝「検査: `check-stop-discipline.sh`」の後） | 束 2 完了報告 §2-1 の文案を逐語で 1 段落。節番号は不変。`check-stop-discipline.sh` は EXIT=0 |
| `password-initial-setup-unauthenticated-window` | **直した** | `README.md`（LAN の注意の引用）・`docs/usermanual/dist-readme.txt`（LAN の節の冒頭）・`README.txt`（生成物） | 「LAN 共有モードを有効にする前に簡易パスワードを決める（未設定の間は同じ LAN の他の端末が先に決められる）」を 1 つずつ。**`README.txt` は `bash scripts/check-dist-readme.sh --write` で作り直した**（正本を直すと照合が赤になるため。直す前 EXIT=1 → 作り直した後 EXIT=0） |

**索引**＝`docs/handover/design-instruction-playbook.md` を 3.2.0 → **3.3.0**（更新履歴 1 行。§4.8.4 は `####` の小節なので索引の見出しは足していない＝索引は `###` だけを持つ。`check-playbook-index.sh` EXIT=0）。

### 1.3 「docs だけ」の判定の範囲（`pr-checks.yml` の `changes` job）

- **docs だけ**＝PR の変更ファイル（改名は旧名も）が**すべて** `^docs/|\.md$` に当たり、**1 つも** `^\.github/|^scripts/|^\.claude/hooks/|^Makefile$` に当たらないこと。
- **docs だけにならない**＝変更 0 件 ・一覧が取れない（API の失敗）・`pull_request` 以外（`push` の main ・`workflow_dispatch`）。**判定に失敗したら重い job は回る側へ倒れる**（`changes` が落ちても `!cancelled()` で走る）。
- **`go vet + go build` は常に回す**（軽い。docs だけの PR でも実際に走る check が 1 本残る）。
- **前提の確認**＝テストが `docs/` ・`*.md` を読まないこと。Go の `*_test.go` ・`web/src` の `*.test.ts(x)` ・`go:embed` を grep し、読むものは 0 件（`retired-words.test.ts` は `web/src` だけを走査）。
- **判定の単体確認**（ワークフローの `run` を取り出し、`gh` を偽物に差し替えて回した）:

```
docs/a.md docs/x.txt => docs_only=true
AGENTS.md .claude/commands/x.md web/CLAUDE.md => docs_only=true
docs/a.md web/src/a.ts => docs_only=false
docs/a.md scripts/check.md => docs_only=false
docs/a.md .github/workflows/README.md => docs_only=false
Makefile => docs_only=false
docs/a.md .claude/hooks/notes.md => docs_only=false
 => docs_only=false            （変更 0 件）
docs/a.md => docs_only=false   （API の失敗）
docs/a.md => docs_only=false   （push）
```

### 1.4 中断の終了コード（`pnpm-e2e-interrupted-exits-zero`）

**再現**（`setsid` で起こし、`Running` が出てから 8 秒後にプロセスグループへ SIGINT。`m44-05` の spec）:

| 経路 | 終了コード | Playwright の集計 |
|---|---|---|
| `pnpm e2e m44-05`（修正前の中身） | **0** | 1 interrupted ・13 did not run ・7 passed |
| `./node_modules/.bin/playwright test m44-05` | **130** | 1 interrupted ・13 did not run ・7 passed |
| `make e2e-only P=m44-05`（**修正前**） | **0** | 1 interrupted ・14 did not run ・6 passed |
| `make e2e-only P=m44-05`（**修正後**） | **2**（make のエラー。中のレシピは非 0） | 1 interrupted ・14 did not run ・6 passed |

**選んだ方式＝直接呼ぶ。** 理由＝(1) 終了コードを潰しているのは pnpm の層だと再現で切り分けられた（同じ条件で直接呼ぶと 130）⇒ 原因を外せば済む。(2) ログの `interrupted` を見る案は、出力を `tee` して `pipefail` と色の扱いを持ち込み、原因ではなく症状を見る。(3) `D-599`（playwright を直接叩かない）は Makefile を**経由しない**経路の話であり、`PW_EXECUTABLE_PATH` を export した Makefile の中で呼ぶのは当たらない。★`pnpm e2e` 自体（`web/package.json`）は触っていない（触らない面）。

### 1.5 m44-05 の再現（日本語のフォントが無い環境）

クラウドには日本語のフォントがある。開発者の devContainer（`fc-list :lang=ja` が空）を、**`FONTCONFIG_FILE` で dejavu ・liberation だけを読む設定**にして模した（`fc-list :lang=ja` が 0 件になることを確かめた）。旧 spec を一時的な別名で並べて回した（回した後に消した）:

```
  ✓  1 m44-05-layout-and-titles.spec.ts:272:3 › ナビが横にはみ出す幅(その場で測る)でも現在地のリンクがナビの見える範囲にある
  ✓  2 m44-05-layout-and-titles.spec.ts:290:3 › 幅 1280 で開いてからナビがはみ出す幅へ縮めても、現在地のリンクがナビの見える範囲にある
  ✘  3 zz-old-m44-05.spec.ts:243:3 › 幅 800(ナビが横にはみ出す幅)でも現在地のリンクがナビの見える範囲にある
  ✓  4 zz-old-m44-05.spec.ts:260:3 › 幅 1280 で開いてから 800 へ縮めても、現在地のリンクがナビの見える範囲にある
    Expected: true
    Received: false
        at …/zz-old-m44-05.spec.ts:255:73
```

**⇒ 開発者の devContainer の赤（`:255`）を再現し、新しい形はそこで緑。旧 4 番（`:260`）が緑なのは空振り**（はみ出していないので現在地は常に見える）。

**破壊確認**＝探す範囲を 1200〜1200 に狭める（クラウドでは 1200 ではみ出さない）と 2 本とも `Error: 前提が崩れた: 幅 1200〜1200 のどこでもナビがはみ出さない` で赤。戻して緑。

---

## 2. PR の CI で確かめること（§1.2-4）

この環境では GitHub Actions を回せない。PR を開いたら次を見てほしい。

1. **本 PR（`.github/` ・`Makefile` ・`web/` を含む）では `changed files` が `docs_only=false` を出し、`go test` ・`go test (debug tag)` ・`web test (Vitest)` が全部走って緑**であること（job の要約に `docs_only | false` と変更ファイル数）。
2. **`web test (Vitest)` の「Type check (E2E specs)」が `playwright.config.ts` を含めて緑**であること。
3. **docs だけの PR を 1 本**（例＝次の設計卓の PR）で、3 job が **skipped** になり、**必須 check が pending で止まらず**マージできること（`go vet + go build` と `changed files` は走る）。
4. `changes` job の権限（`pull-requests: read`）で `gh api …/pulls/N/files` が通ること（★fork からの PR は想定していない＝個人リポジトリ）。**通らなければ警告を出して全 job が回る**（安全側）。
5. 必須 check として登録するなら `changed files` は登録しなくてよい（失敗しても重い job が回るだけ）。

### 2.1 PR #347 の CI の結果（2026-10-12・開発者の転記）

開発者がコンフリクトを解消した後（`b5205a4a`＝main `ea67bb23` を取り込んだ head）、PR checks が全緑になった（[run 38196548797](https://github.com/plexiblinp/combomgr/actions/runs/38196548797)）:

| check | 結果 | 所要 |
|---|---|---|
| PR checks / changed files (pull_request) | 成功 | 6s |
| PR checks / go vet + go build (pull_request) | 成功 | 2m |
| PR checks / go test (pull_request) | 成功 | 3m |
| PR checks / go test (debug tag) (pull_request) | 成功 | 3m |
| PR checks / web test (Vitest) (pull_request) | 成功 | 3m |

- **§2-1 確認済み**＝`changed files` が成功し、重い 3 job が skipped ではなく実際に走った（3 分）⇒ docs 以外を含む本 PR で `docs_only=false` が出た。
- **§2-2 確認済み**＝`web test (Vitest)` が緑（同 job の「Type check (E2E specs)」は `playwright.config.ts` を含む）。
- **§2-4 確認済み（2026-10-12・開発者が job の要約を転記）**＝`changed files` の要約は `event | pull_request` ／ `変更ファイル数 | 20` ／ `docs_only | false`。**変更ファイル数が数字＝`gh api …/pulls/N/files` が通った**（通らなければ `?` になる）。★緑だけでは区別できなかった（API が失敗しても警告つきで成功し `docs_only=false` になる作り）ため、要約で確かめた。
- **§2-3 は実走での確認が未**＝docs だけの PR で 3 job が skipped になり必須 check が pending で止まらないこと。**開発者の見立ては「大丈夫そう」**（2026-10-12）。判定の部品（API で変更ファイルが取れる＝§2-4 ・`if:` の条件 ・§1.3 の単体確認）はそろっている。**実際に skipped になったことは、本 PR のマージ後に出る docs だけの PR の Checks で 1 回見れば閉じられる**（3 job が「Skipped」と出て、PR がマージ可能になっていること）。
- **★観察**＝PR を作った直後は Checks タブが空だった。**コンフリクトがある間は GitHub が `refs/pull/N/merge` を作れず、`pull_request` のワークフローは起動しない**（失敗としても出ない）。解消のコミットの push で起動した。⇒ 「Checks が空」は「ワークフローが無効」とは限らない。
- 取り込み（`AGENTS.md` §7 の規律 4）＝開発者の解消のコミットをこのセッションへ fast-forward で取り込んだ（`git fetch origin` の後に ff-only の取り込み）。直後の `git log --oneline -3`: `b5205a4a Merge branch 'main' into claude/friendly-dirac-su19y5` ／ `ea67bb23 Merge pull request #346 …` ／ `aca51418 Merge branch 'main' into claude/affectionate-archimedes-wnvksa`。`git status --short` は空。

---

## 3. 開発者に確かめてもらうこと

1. **★devContainer で `make e2e` を回し、全数が緑か（flaky 0）を確かめてほしい**（`m44-05-nav-overflow-depends-on-environment` の完了条件）。クラウドの全数は §6 に貼った。**→ §11 で確認済み（463 passed ・flaky 0）。**
2. **（提案・道具の追加）devContainer に日本語のフォント**（例＝`fonts-noto-cjk` か `fonts-ipafont-gothic`）を入れる案。spec はフォントに依らなくなったので**必須ではない**が、利用者の見え方（日本語の字形）に近い環境で E2E を回せる。`.devcontainer/` は触っていない。
3. **（提案）`scripts/check-go-test-count1.sh` の [D] の対象に製造 CLI 3 本**（`.claude/commands/implement_plan.md` ・`implement_plan_full.md` ・`incorporate_plan.md`）を足す。同スクリプトの冒頭の「限界」が「直したら対象へ足すこと」と書いており、本束で直したので条件は揃った。**★足すときの注意**＝[D] はコードフェンスの中だけを見るが、3 本には `go test ./... 2>&1 | grep -v …` という**悪い例**がフェンスの中に在る（`implement_plan.md:229` 等。M37-05 の反例として意図して置いてある）。⇒ 足すなら、悪い例の行を除外する印（例＝行末の `# 悪い例`）を検査が読む形が要る。`scripts/` は触っていない。

---

## 4. 候補（直さなかったもの。広げたほうがよいと思ったもの）

1. **「取り込み系も `mcp__*` もすべて `deny`」の旧い記述が §4.60 の他に 4 か所**（否定形確認の「旧い前提の語」で拾った）:
   - `AGENTS.md:286`（§9 の `D-828` の説明。**当時の理由の記録**として読めるが、現在形で書かれている）
   - `.claude/commands/implement_plan_full.md:488` ・`.claude/commands/incorporate_plan.md:272`（同じ文）
   - `docs/handover/playbook-writing-instructions.md:1657`（§4.69）
   - `docs/handover/phase4-to-phase5-handover.md:45`（歴史の引き継ぎ書。直さない側）
   ★結論（製造はその条件を評価できない）は今も成り立つ（取り込みは開発者の指示があるときだけ）。直すなら「取り込みは指示があるときだけ打てる」へ。
2. **`web/CLAUDE.md` §3 の「`playwright.config.ts` はまだどの経路でも型検査されない」は、本束で失効した**（触ってよい面に無いため直していない）。直す文案＝「**`playwright.config.ts` も `pnpm typecheck:e2e` が見る**（`web/e2e/tsconfig.json` の `include` に入れた＝改善レーン 束 3）」。
3. **`DEVELOPMENT.md` の「全 job を毎 PR 回すことについて（`paths` フィルタを入れない判断）」は、本束で半分失効した**（`paths` を使わないのは今も正しいが、「docs だけでも回る」「必須 check 登録後に再検討」は `changes` job で変わった）。触ってよい面に無いため直していない。
4. **`README.en.md` と操作説明書（`docs/usermanual/tacpendium-readme.html`）にも LAN の前にパスワードを決める旨が無い**（本束は `README.md` と `dist-readme.txt` の 1 行ずつに限った）。
5. **Codex の PostToolUse の互換性の疑い（未確認）**＝`.codex/hooks.json` の adapter は `apply_patch` のパスをそのまま `file_path` に入れる。そのパスが**リポジトリ相対**（`docs/progress/x.md`）なら、`post-edit-check.sh` の `*/docs/progress/*.md` ・`*/web/*.ts` の `case`（`/` が前に要る）に当たらず、Codex ではその 2 つの検査が黙って走らない（`*.go` は当たる＝README の実測はこれだけ）。**直すなら adapter で相対パスをルートからの絶対パスへ**。Codex の実機で発火を測れないため触っていない。
6. **`.claude/rules/enum-sync.md` の「関連」に、`rules-machine-checks.md` の新しい注記へのポインタ**を 1 行足すと、Claude 側で `internal/model` を触った人に届く（`.claude/` は本束ではコマンドの例だけが触ってよい面）。

---

## 5. `/sync_codex_config` の差分の要旨（`to-codex`）

**差分 0（Codex の派生物は編集していない）。** 確かめたこと:

| # | Claude の正本 | Codex の派生物 | 結果 |
|---|---|---|---|
| 1 | `.claude/settings.json` の deny | `.codex/rules/default.rules` | git の 15 サブコマンド ・`gh pr merge` ・`gh api` ・`sudo` ・`dd`/`mkfs` ・`chmod 777` が対応。取り込み系は両方で許可（rules の Sync note 2026-09-22）。**変化なし** |
| 2 | `.claude/settings.json` の hook 登録 | `.codex/hooks.json` | SessionStart 1 ・PreToolUse 3 ・PostToolUse 1 ・Stop 3（Claude の Notification は Codex の Stop の 2 本目）＝1 対 1。timeout も一致。**変化なし** |
| 3 | 製造系コマンドの集合 | `SKILL.md` の許可一覧 | 追加 ・削除 ・改名なし（本束はコマンドの本文だけを直した＝README §5「原則同期不要。互換性だけ確認」）。**変化なし** |
| 4 | `AGENTS.md` §7 ・§10 | `.codex/rules/default.rules` | 前回の同期（2026-09-22）以降の `AGENTS.md` の変更は §4（`ctx` の例外）・§11（`-count=1` の例）・冒頭の TEMPLATE NOTE ・本束の §9 の 1 段落だけで、§7 ・§10 は無変更。**変化なし** |

- **`stop-test.sh` の変更（`45dd29d`）はコメント 4 行だけ**で、入力 ・環境変数 ・呼び方は不変 ⇒ `hooks.json` の Stop（300 秒）はそのまま適合。
- **`post-edit-check.sh` の変更（`4b8cdbf`）は `case` の枝の追加**で入力形式は不変。ただし §4-5 の疑いがある。
- 検証: `jq -e . .claude/settings.json .codex/hooks.json` EXIT=0 ／ `tomllib` で `config.toml` EXIT=0 ／ `bash -n .claude/hooks/*.sh` EXIT=0 ／ `git diff --check` EXIT=0。

---

## 6. 段 (ii) の全数

（各行は `> file 2>&1; echo EXIT=$?` の形で回した。`c623638` 時点＝本束のコードの変更はすべて含む。）

```
make test-go        EXIT=0   ok 70 パッケージ ・FAIL 0 ・(cached) 0
make test-go-debug  EXIT=0   ok 71 パッケージ ・FAIL 0
cd web && pnpm test -- --run   EXIT=0   Test Files 255 passed (255) ・Tests 3349 passed (3349)
cd web && pnpm lint            EXIT=0
cd web && pnpm typecheck:e2e   EXIT=0
make e2e                       EXIT=0   463 passed (8.8m) ・failed 0 ・flaky 0 ・✘ の行 0
                               E2E ports: free (47390 5273 48390 49390)
```

---

## 7. 検査の出力

`c623638` 時点で回した（本報告と索引の追記の後に、報告を入力に取る 2 本をもう一度回した＝下の注記）。

```
check-artifact-integrity   EXIT=0  結果: 違反なし
check-md-emphasis          EXIT=0  現在 49 行 / ベースライン 110 行。結果: 違反なし
check-instruction-format   EXIT=0  結果: 違反なし（版数の不一致 0 件 / ベースライン 0 件）
check-doc-refs             EXIT=0  結果: dead reference なし(例示 10 件は ALLOW 表で除外)
check-go-test-count1       EXIT=0  [M] 2 行 ・[W] 4 行 ・[H] make test-go 経由 ・[D] 2 行。結果: 違反なし
check-progress-log-index   EXIT=0  結果: 違反なし（本報告の索引の追記の後）
check-doc-inventory        EXIT=0  型に無いファイル 1 件＝docs/progress/M48-08-alias-collisions-report.md
                                   （★本束より前から在る。本束が足したファイルではない＝情報提供）
check-md-emphasis <本報告>  EXIT=0  検出: 0 行
check-playbook-index       EXIT=0  結果: 違反なし（索引を直したので追加で回した）
check-stop-discipline      EXIT=0  結果: 違反なし（AGENTS.md §9 を触ったので追加で回した）
check-dist-readme          EXIT=0  （README.txt を作り直した後。直す前は EXIT=1）
```

- **注記**: 本報告を書いた直後、書き込み時フックが `check-md-emphasis`（2 行）と `check-progress-log-index`（索引の未追記）を指摘した。強調を直し、索引を足した後にどちらも EXIT=0。

---

## 8. `followup-backlog.md` の更新の候補（**台帳は書いていない**）

| スラッグ | 候補 | 根拠 |
|---|---|---|
| `m44-05-nav-overflow-depends-on-environment` | **閉じる**（spec の側を直し、開発者の devContainer の `make e2e` 全数が緑・flaky 0＝§11。フォントの導入は提案のまま＝採るなら新しい行） | §1.1 ・§1.5 ・§3-1 ・§3-2 ・§11 |
| `pr-checks-skip-docs-only` | **部分**（docs だけの PR で重い job を飛ばす ＋ `workflow_dispatch`〔既存〕は済み。**PR #347 の CI で重い 3 job が実際に走ること ・変更ファイルの API が通ることは確認済み（§2.1）。docs だけの PR で skipped になることの実走は未（§2-3。開発者の見立ては「大丈夫そう」）**。行の「draft の PR では回さない ／ main への push の実行をやめる ／ Billing の内訳を見る」は本束の射程外＝そのまま） | §1.1 ・§1.3 ・§2 ・§2.1 |
| `playwright-config-not-type-checked` | **閉じる**（`web/CLAUDE.md` §3 の失効した 1 文は §4-2 の候補） | §1.1 |
| `pnpm-e2e-interrupted-exits-zero` | **閉じる** | §1.4 |
| `templates-and-cli-go-test-count1-examples` | **閉じる**（[D] の対象拡張は §3-3 の提案＝別行にするなら新しい行） | §1.2 |
| `sync-codex-after-m45-02` | **閉じる**（差分 0。§4-5 の疑いは別行の候補） | §5 |
| `enum-sync-rule-for-non-model-values` | **閉じる** | §1.2 |
| `playbook-460-mechanism-paragraph-stale` | **閉じる**（同型の旧い記述 4 か所は §4-1＝新しい行の候補） | §1.2 ・§4-1 |
| `agents-md-process-review-line` | **閉じる** | §1.2 |
| `password-initial-setup-unauthenticated-window` | **閉じる**（コードは変えない＝開発者の決定 `D-1113`。英語版 ・操作説明書は §4-4） | §1.2 |

**新しい行の候補**（設計卓が採るなら）: §4-1（旧い「取り込み系も deny」4 か所）／ §4-2 ・§4-3（`web/CLAUDE.md` §3 ・`DEVELOPMENT.md` の失効）／ §4-5（Codex の PostToolUse の相対パス）／ §3-3（count1 の検査の [D] に製造 CLI）。**番号は振っていない。**

---

## 9. 否定形確認（§1.2-5）

リポジトリ全体（`docs/progress/` ・設計伝達レポート ・台帳 ・ボード ・投入プロンプト ・指示書 ・引き継ぎ書 ・`docs/postmortem/` を除く）を 2 系統で `git grep` した。

| 系統 | 語 | 残り |
|---|---|---|
| 変えた形の逐語 | `幅 800` | 本束の spec の注記 1 か所だけ（旧い前提の説明） |
| 〃 | `go test ./... >`（`-count=1` の無い例） | 0 件 |
| 〃 | `cd web && pnpm e2e` ・`pnpm e2e` | `Makefile:6` は本束で注記を足した。`Makefile:228` ・`web/playwright.config.ts:256` ・`nightly-crossbuild.yml:168` は「`pnpm e2e` を直接叩いた経路」の説明で今も正しい。`docs/design/` の 2 か所は触らない面 |
| 〃 | `paths-ignore` | `pr-checks.yml`（本束で注記を更新）・`DEVELOPMENT.md:100`（§4-3） |
| 旧い前提の語 | `playwright.config.ts …型検査されない` | `web/CLAUDE.md:109`（§4-2） |
| 〃 | `本番の配信経路を通らない` | テンプレートの版 1.7.0 の履歴だけ（注記を添えた） |
| 〃 | `取り込み系 … deny` | §4-1 の 4 か所（直していない） |
| 〃 | `interrupted` | 本束の Makefile ・rules の注記だけ（アプリ側の `interruptedRestoreMessage` は無関係） |

---

## 11. 開発者の確認（2026-10-11）

開発者が devContainer（日本語のフォントが無い環境）で `make e2e` 全数を回した結果（開発者の報告を逐語で転記）:

```
  463 passed (7.0m)
E2E ports: free (47389 5272 48389 49389)
```

- **flaky なし ・failed なし**（開発者の報告「E2E は flaky なしで成功」）。**⇒ 着手前に毎回 1 件赤だった `m44-05-layout-and-titles.spec.ts`（旧 `:243`）は緑になった。**
- 件数はクラウドの全数（§6＝463 passed）と同じ。
- ポートがクラウド（47390 ・5273 …）と 1 ずれているのは、devContainer の作業ツリーから決まるオフセットである（`web/playwright.config.ts` の決定的なオフセット）。別のスタックで回ったことの裏づけになる。
- ⇒ `m44-05-nav-overflow-depends-on-environment` の完了条件が揃った（§8 の候補を「閉じる」へ）。

---

## 10. ブランチ

`claude/friendly-dirac-su19y5`（起点 `90765f7`）。

*以上。配置 `docs/progress/20261011-improvement-lane-m45-bundle-3-completion-report.md`。*
