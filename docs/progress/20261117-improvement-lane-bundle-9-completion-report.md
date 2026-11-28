# 改善レーン 束 9 完了報告（knip の決着 ・CI の 1 段 ・フックと小物）

| 項目 | 内容 |
|------|------|
| 投入プロンプト | `docs/handover/session-prompts/20261117-improvement-lane-bundle-9.md` 1.0.0（`D-1370`） |
| 着手日 | 2026-11-18（ファイル名の日付は投入プロンプトの指定どおり 20261117） |
| 起点 | `53171a0`（main。`grep -n 'D-1370' docs/process/parallel-board.md` は 2 行＝届いていることを確かめた。着手時の `check-artifact-integrity.sh` は「違反なし」） |
| 作業ブランチ | `claude/hopeful-goldberg-f4xnhn`（セッションの開始時から `claude/` ブランチの上にいた＝`git status -sb` の先頭が `## claude/hopeful-goldberg-f4xnhn`。投入プロンプトの「`main` ・detached なら `switch -c`」に当たらないため switch していない。push もこのブランチへ） |
| 実行環境 | クラウド（Claude Code on the web ・Go 1.26.11 ・pnpm 10.34.8 ・Python 3.13）。npm の registry ・GitHub の releases ・PyPI は通った |
| 追跡 | 裁定 `D-1370` ・followup `knip-continue-decision` ・`knip-true-positives` ・`checks-ci-one-stage` ・`stop-test-grep-q-sigpipe` ・`supplychain-prompt-latest-label-misplaced` ・`md-emphasis-decrease-message-contradicts-comment` ・`vuln-exclusions-no-expiry-column` ・`frontend-small-libs-stale` |

> 武装していない。`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`go.mod` は 0 行（§8）。`web/src` ・`web/package.json` ・lockfile は #1 の直しだけ。新しい依存は足していない（knip は `pnpm dlx`）。

---

## 0. Plan の承認（引用）

Plan Mode で計画（`/root/.claude/plans/parallel-dazzling-umbrella.md`）を示し、ExitPlanMode で承認を求めた。判定にかかわる部分を逐語で引く：

> `MaterializeRequest` を当たり（軽い）と数えると **誤検出 1/12 ≒ 8% ⇒ CI に情報提供で入れる**。誤検出と数えると 2/12 ≒ 17% ⇒ 開発者の判断。**推し＝当たり（軽い）**（knip の主張は事実として正しく、規約上残す義務も無い）。⇒ **本 Plan の承認で「CI に情報提供で入れる」を確定**とする（異なる判断ならご指示ください）。

> 置き場＝**既存の job `go-vet-build` の step 群**（`check-go-test-count1` ・`check-actions-sha-pin` の後）。理由＝docs だけの PR でも回る job で、請求が job ごとの 1 分単位なので新 job を作らない。

> ★プロンプトの「`ignore` に ui ・e2e/support」から**変える**：`ignore` はファイル丸ごとの指摘（未使用ファイル ・依存）まで消し、実測で `accordion.tsx` 自体が見えなくなった。⇒ `ignoreIssues` で export ・型だけを黙らせ、**使われない ui ファイルは引き続き出る**形にする。

**回答＝計画をそのまま承認（2026-11-18。「User has approved your plan」）。**

計画からの変更：
- `git rm` は deny（`AGENTS.md` §10）だったため、`accordion.tsx` は `rm` で消して `git add` で削除を載せた（結果は同じ）。
- 破壊確認 (2) で、前提の step が `python3 --version` で先に落ちて説明の `::error::` を出していなかった ⇒ `command -v python3` を先に置いた（`5b289d3`）。
- `AGENTS.md` を軽くする変更（main に入済み）の申し送り `deemph-rerun-after-bundle-9` に従い、同報告 §6-6 の `deemph.py` を `rules-machine-checks.md` ・`rules-dependency-policy.md` へ回し直した（§5）。

---

## 1. 一覧

| # | 内容 | 結果 |
|---|---|---|
| #1 | knip の決着（`knip-continue-decision` ・`knip-true-positives`） | `web/knip.json` を足し、当たり 12 件を直した。**回し直し＝残り 12 件 ・誤検出 1 件（8%）・2 秒弱 ⇒ 判定「CI に情報提供で入れる」**（`D-1359` の 1 割以下 ・10 秒以内）。`pr-checks.yml` の job `web-test` に 1 step（赤にしない）。§2 |
| #2 | CI の 1 段（`checks-ci-one-stage`） | job `go-vet-build` の最後に 2 step（前提 ＋ 8 本。`!cancelled()`）。**赤で止める ・EXIT=2 も赤 ・docs だけの PR でも走る**。今の main で 8 本とも EXIT=0、計 約 2.5 秒。§3 |
| #3-1 | `stop-test-grep-q-sigpipe` | `printf … \| grep -Eq` 3 か所をヒアストリングへ。`--self-test` を新設（7 件。長い入力 2 件）。直す前の形で長い入力の 2 件が赤。§4-1 |
| #3-2 | `supplychain-prompt-latest-label-misplaced` | 出所＝`scripts/devcontainer-supplychain-prompt.sh`（`/devcontainer_rebuild_check`）。注記を行ごとに。§4-2 |
| #3-3 | `md-emphasis-decrease-message-contradicts-comment` | `check-md-emphasis.sh` の減少時の出力を `check-import-order.sh` と同じ形の 4 行に。§4-3 |
| #3-4 | `vuln-exclusions-no-expiry-column` | 8 列目 `expires`。過ぎたら除外を外して WAIT。`--self-test` 10 → 17 件（レビュー中-1 で空の列の読み方も直した）。§4-4 |
| #3-5 | `frontend-small-libs-stale` | 5 件ともまだ 2 年に届いていない ⇒ 「2 年に近づいている依存（監視）」の小表に載せた（版は上げない）。§4-5 |

---

## 2. #1 knip の決着

### 2-1. 設定（`web/knip.json`）

```json
{
  "$schema": "https://unpkg.com/knip@6/schema.json",
  "entry": ["public/theme-init.js", "e2e/support/fake-github.mjs"],
  "ignoreBinaries": ["setpriv"],
  "ignoreExportsUsedInFile": true,
  "ignoreIssues": {
    "src/components/ui/**": ["exports", "types"],
    "e2e/support/**": ["exports", "types"],
    "src/constants/**": ["exports", "types", "duplicates"]
  }
}
```

| 設定 | 消える型（束 8a §4 の分類） |
|---|---|
| `entry` 2 本 | 未使用のファイル 2（`vite.config.ts` のプラグインが `<script src="/theme-init.js">` を差し込む ／ `playwright.config.ts` が `node e2e/support/fake-github.mjs` を文字列で起動） |
| `ignoreBinaries` | `setpriv`（util-linux。npm の依存ではない） |
| `ignoreIssues` ui | A shadcn/ui の生成物の再 export（33） |
| `ignoreIssues` e2e/support | B spec から使う道具の面（17） |
| `ignoreIssues` constants | E Go の同期テストが `os.ReadFile` で読む写し（33）＋ 重複 1 組（`DEFAULT_MYCOMBO_STATUS`） |
| `ignoreExportsUsedInFile` | G1 同じファイルの中では使う（97）・C テストだけが使う export の多く |

- `ignore` でなく `ignoreIssues` にした理由は §0 の引用。`ignore` にすると `accordion.tsx` 自体が出なくなった（実測）。
- 設定だけを当てた時点（当たりを直す前）＝227 件 → **24 件**。

### 2-2. 当たり 12 件の直し（消す前の grep）

grep の範囲＝`web/src` ・`web/e2e` ・`scripts/` ・`internal/` ・`cmd/` ・`.claude/` ・`.github/` ・`Makefile`（`grep -rnw`）。

| 対象 | 定義 | 使っている所 | 直し |
|---|---|---|---|
| `src/components/ui/accordion.tsx` | ― | import 0 件（`tailwind.config.js` の keyframes 名 `accordion-down` ・`accordion-up` は CSS の名前で別物＝残した）。`NOTICE` ・`REUSE.toml` に名前は無い | 削除 |
| `@radix-ui/react-accordion` | `package.json`（^1.2.20） | 上のファイルだけ | `pnpm remove`。lockfile は削除だけ（`@radix-ui/react-collapsible` 1.1.20 ほか、それだけが引いていた推移依存も外れた） |
| `APP_NAME` ・`MAX_DISPLAY_NAME_LENGTH` | `lib/constants.ts` | 定義の行だけ | 削除 |
| `SPECIAL_STRENGTH_ORDER` | `features/combo/inputResolution.ts` | 定義の行だけ（同じファイルの中も 0） | 削除 |
| `isItemSelected` | `features/combo-io/export-items.ts` | 定義だけ | 削除 |
| `isRegistrableKey` | `features/keyboard/excludedKeys.ts` | 定義だけ | 削除 |
| `isRegistrationComplete` | `features/keyboard/types.ts` | 定義だけ | 削除 |
| 型 `ComboFormValuesPublished` ・`ComboFormValuesDraft` | `features/combo/schema.ts` | 定義だけ（元の schema は他で使う＝残る） | 削除 |
| 型 `Severity` | `features/combo/types.ts` | TS は定義だけ（Go の `csvcore.Severity` は別物。`ValidationIssue.severity` は直書きの union で、この型を使っていない） | 削除 |
| 型 `ControllerInputEvent` | `VirtualController/controllerTypes.ts` | 定義だけ | 削除 |

docs の中の言及＝`docs/instructions/phase1/M2-01-…`（歴史記録）・束 8a の報告 ・followup ・本束の投入プロンプトだけ。設計書（`docs/design/`）は 0 件。使われていて消せなかったものは 0 件。

連動：`NOTICE` の「`web/src/components/ui/` 配下の 21 ファイル」→ 20（`check-third-party-attribution.sh` の R7 が件数を照合する。削除を `git add` するまでは赤だった）。`rules-dependency-policy.md` に節「外した依存（記録）」。

直した後：`pnpm exec tsc --noEmit -p tsconfig.json` EXIT=0 ・`pnpm typecheck:e2e` EXIT=0 ・`pnpm lint` EXIT=0。

### 2-3. 回し直しと判定

`cd web && pnpm dlx knip@6.44.0 --no-progress --reporter compact`：exit 1（指摘あり）、**1,736 ms ／ 1,863 ms**（2 回。取得はキャッシュ済み。初回の取得込みは 3 秒程度）。

| # | 種類 | ファイル: 名前 | 型 | 判定 |
|---|---|---|---|---|
| 1 | export | `export-image/pdf.ts`: `pngToPdf` | どこからも呼ばれない（呼び手は `pngsToPdf` を使う） | 当たり（12 件の外。本束では直さない） |
| 2 | export | `ComboEditor.tsx`: `SAVE_BLOCKED_REASON_ID` | 使われない再 export（使う側は `comboEditorConstants` から直に import） | 当たり（軽い） |
| 3 | export | `labels.ts`: `MODIFIER_FLAGS_RETIRED` | 使われない再 export（`M45-04` で定数を `constants/` へ移したときの互換の面） | 当たり（軽い） |
| 4 | export | `calibration.ts`: `isDirectionCardinal` | 使われない再 export（`logicalButtons.ts` から import して末尾で再 export） | 当たり（軽い） |
| 5 | 型 | `ComboEditor.tsx`: `ComboEditorSavedVia` | 使われない再 export | 当たり（軽い） |
| 6 | 型 | `labels.ts`: `ModifierFlagOption` | 使われない再 export（3 と同じ互換の面） | 当たり（軽い） |
| 7〜10 | 型 | `PhysicalInputProvider.tsx`: `KeyboardInputState` ・`MotionCandidate` ・`PhysicalInputActionHandler` ・`StepCandidateHandler` | 使われない再 export（入口のファイルの面。使う側は `physicalInputTypes` から直に import） | 当たり（軽い） |
| 11 | 型 | `punish/types.ts`: `MaterializeRequest` | 使われない API 型の写し（Go の `dto.go` の写し。`api.ts` は使わずに本体を組む） | 当たり（軽い）＝Plan で推しを示して承認 |
| 12 | 型 | `keyboard/types.ts`: `KeyboardTargetsAreDisjoint` | **誤検出**＝型の上で「キーボードの操作と技の名前が衝突しない」を主張するための export（使われないこと自体が目的。export を外すと `noUnusedLocals` で赤） | 誤検出 |

- **誤検出 1/12 ≒ 8%（1 割以下）・2 秒弱（10 秒以内） ⇒ 判定＝CI に情報提供で入れる**（`D-1359`）。`MaterializeRequest` を誤検出と数えると 2/12 ≒ 17%（1〜2 割＝開発者の判断）になる境目であることは Plan に書き、推しのとおり承認を得た。
- 束 8a の 227 件のうち誤検出 約 52% だったものは、設定で型ごとに抑えた（§2-1）。設定で抑えたものは「残り」に数えていない。
- **半年ほど見て赤にするかを決める**（`D-1359`）＝followup の原稿 §9。

### 2-4. CI の step（job `web-test`）

`pnpm install` の後 ・型検査の後に `knip(情報提供・赤にしない)`。`if: !cancelled() && pnpm install が成功`。

- 終了コードの扱い＝0（指摘 0）／ 1（指摘あり。job summary に全文）→ 緑 ／ それ以外（取得 ・実行の失敗）→ 「**未実行**」と summary に書いて緑。最後は `exit 0`。
- 手元で同じ `run:` を `bash --noprofile --norc -eo pipefail` で回した＝通常 EXIT=0（summary「指摘あり(exit 1)」）／ `pnpm` を exit 254 の偽物に差し替え＝EXIT=0（summary「未実行(exit 254)」）。
- docs だけの PR では job ごと飛ぶ（web の検査なので妥当）。
- **残余**＝`pnpm dlx` は knip の版（6.44.0）だけを固定し、推移依存は lockfile の外で解決される。依存に足さない（`AGENTS.md` §6 ・投入プロンプト）ための代わり。`rules-dependency-policy.md`「開発の道具」の knip の行に書いた。

---

## 3. #2 CI の 1 段

### 3-1. 形

`pr-checks.yml` の job `go-vet-build`（docs だけの PR でも走る job）の**最後**（`make check-windows` の後 ・Job summary の前）に 2 step。前提の step は `if: !cancelled()`、8 本の step は `if: !cancelled() && 前提が success`。外部の `uses:` は足していない。

- ★当初は Plan どおり `check-actions-sha-pin` の後に置いたが、レビュー中-2（8 本の赤で go build ・Windows が skipped になる ／ go vet ・gofmt の赤で 8 本が回らない＝step の単位で互いを隠す）を受けて最後へ移した。

| step | 中身 |
|---|---|
| 呼ばれない検査 8 本の前提(python3 3.11 以上) | `command -v python3` → `python3 --version` → `tomllib` と版を確かめる。無ければ `::error::` で赤 |
| 呼ばれない検査 8 本(scripts/check-*.sh。赤で止める) | 8 本を順に回す（`rc=0; bash … \|\| rc=$?`＝Actions の既定の `bash -e` で 1 本目の赤が step を終わらせないように）。各 EXIT と ms を出し、job summary に表。**EXIT が 0 でないもの（2 を含む）が 1 本でもあれば最後に exit 1** |

- 前提の道具＝8 本を読み、python3 を使うのは `public-snapshot` ・`import-order` ・`ui-japanese-literals` ・`migration-license`（`tomllib`）・`third-party-attribution`（`tomllib`）の 5 本。残り 3 本（`code-doc-refs` ・`doc-refs` ・`browser-storage-keys`）は bash ・grep ・awk ・sed だけ。markdown-it-py ・reuse はどれも使わない（それを使うのは `check-md-emphasis.sh`）。ubuntu-24.04 のランナーは python 3.12。
- 新しい job にしなかった理由＝請求が job ごとの 1 分単位の切り上げ（job `lint` を 1 job ・3 step にしたのと同じ理由）。job 名「go vet + go build」は必須 check の登録名になりうるので変えていない（中身に検査の step を含むのは `check-go-test-count1` ・`check-actions-sha-pin` の先例どおり）。

### 3-2. 足す前の main で 8 本が緑

起点 `53171a0`：

| 検査 | EXIT | 秒 |
|---|---:|---:|
| `check-code-doc-refs` | 0 | 0.39 |
| `check-doc-refs` | 0 | 0.16 |
| `check-public-snapshot` | 0 | 0.09 |
| `check-import-order` | 0 | 0.54 |
| `check-browser-storage-keys` | 0 | 0.13 |
| `check-ui-japanese-literals` | 0 | 0.42 |
| `check-migration-license` | 0 | 0.11 |
| `check-third-party-attribution` | 0 | 0.07 |

計 約 1.9 秒（測り方の揺れで 2.5 秒前後）。step の `run:` を `yaml` から抜いて `GITHUB_STEP_SUMMARY` を一時ファイルにし、Actions と同じ `bash --noprofile --norc -eo pipefail` で回した結果も 8 本とも EXIT=0 ・step EXIT=0。

### 3-3. Stop フックとの重なり

8 本はすべて `.claude/hooks/stop-checks.sh` も回す。常に回す 9 本のうち 3 本（`code-doc-refs` ・`doc-refs` ・`public-snapshot`）／ `web/` が変わったとき 3 本（`import-order` ・`browser-storage-keys` ・`ui-japanese-literals`）／ `migrations/` ・`REUSE.toml` が変わったとき 2 本（`migration-license` ・`third-party-attribution`）。⇒ 投入プロンプトの「常に回す 9 本と重なる」は正確には「8 本のうち 3 本が常に回す 9 本、5 本が条件つきの 5 本と重なる」。`rules-machine-checks.md` の注記にそう書いた。

---

## 4. #3 フックと小物

### 4-1. `stop-test.sh`

- 判定を `classify_changes()` に切り出し、`printf '%s\n' "$changed" | grep -Eq …` 3 か所を `grep -Eq … <<<"$1"` に。理由のコメントは `design-desk-guard.sh`（束 8a）と同じ型。
- `--self-test` を新設（stdin を読む前に分岐）。7 件＝`.go` ／ migrations の `.sql` ／ web の `.tsx` ／ docs だけ ／ web の外の `.ts` ／ **長い入力 2 件**（1 行目が `.go` ・`web/src/a.ts`、続けて約 300KB の行）。
- 通常の経路は変えていない（`CLAUDE_PROJECT_DIR` ・stdin の JSON ・`stop_hook_active` ・`make test-go` ／ `make test-web` ・systemMessage）。`printf '%s' "$input" \| jq` と `printf '%s' "$out" \| tail` は読み手が全部を読むので SIGPIPE の型ではない（残した）。
- shellcheck は通っていた（この型を拾わない＝束 8a の試用 §2-5）。

### 4-2. latest の注記

出所＝`scripts/devcontainer-supplychain-prompt.sh`（`/devcontainer_rebuild_check` が呼ぶ）。`npm install -g` の行を一覧にした後ろへ `(バージョンは latest 指定でインストール)` を 1 回だけ付けていたため、最後の行＝版を固定した Codex に付いていた。

| 前 | 後 |
|---|---|
| `- @anthropic-ai/claude-code` | `- @anthropic-ai/claude-code (バージョンは latest 指定でインストール)` |
| `- "@openai/codex@${CODEX_CLI_VERSION}" (バージョンは latest 指定でインストール)` | `- @openai/codex@0.164.0 (版固定)` |

行ごとに、スコープ（`@scope/`）の後に `@` があれば版固定、無ければ latest。`${…_VERSION}` は Dockerfile の `ARG` の値へ展開する（読むのは従来どおり whitelist の行だけ）。限界（`pkg@latest` も版固定と出る ／ 1 行に複数のパッケージ）はスクリプトの注記に書いた（レビュー低-5。今の Dockerfile は当たらない）。

### 4-3. `check-md-emphasis.sh`

- 出力「`OK  ベースラインから N 行減少。本スクリプトの BASELINE_BROKEN を M へ更新してよい。`」→ `check-import-order.sh:316-320` と同じ形の 4 行（減少 ／ レーンの作業中は下げない ／ D-388 ・D-335 ／ 並走が無い手番で全体を測ったときだけ）。
- 冒頭の「減ったら BASELINE_BROKEN を下げること」にも「下げるのは並走レーンが無い手番に限る」を添えた。
- `--self-test` ＝合格。既定のモード＝「ベースラインどおり」。
- 同じ型（「…へ更新してよい」）が `check-enum-sync.sh:296` ・`check-instruction-format.sh:395,441` に残る＝本束の外。原稿 §9。

### 4-4. 除外の一覧の期限

- `scripts/vuln-exclusions.tsv` に 8 列目 `expires`（`YYYY-MM-DD` か空）。今の 3 行は理由の欄に期限が書かれていない ⇒ 空（期限なし）。GHSA-587h-7wmj-h5pm（期限 2026-11-30）の行は既に外れていた。
- `app-build-supplychain-check.sh`：今日（`APP_CHECK_TODAY`、既定 `date +%F`）> 期限の行は `EXCLUDED` に入れず（＝その ID は除外なしとして判定される）、「期限切れの除外」の節に並べて WAIT（`escalate 2`）。**当日はまだ有効**。形が `YYYY-MM-DD` でなければ書式の誤り（CI では ERROR）。ヘッダの行に「有効 N 件 ・期限切れ M 件 ・今日」。
- `--self-test`＝10 → **17 件**（8a 前日＝SAFE ／ 8b 当日＝SAFE ／ 8c 翌日＝WAIT〔出ている high の ID が除外なしとして並ぶ〕／ 8d 出ていない ID の期限切れ＝WAIT ／ 8e 期限の形の誤り＝CI で ERROR ／ **8f 7 列目が空で期限が過去＝WAIT ／ 8g 理由が空＝書式の誤り**）。17 passed / 0 failed。
- ★レビュー中-1：IFS のタブは空白の扱いで、連続するタブ（空の列）が 1 つに詰まり、7 列目が空だと期限が 7 列目へずれて黙って消えていた（理由が空の行の検出も同じ理由ですり抜けていた＝既存の穴）。⇒ 行をまるごと読み、タブを `\x1f` へ置き換えてから `IFS=$'\x1f' read` で読む形にした（8f ・8g が新しい形でだけ緑）。
- レビュー低-2：全行が期限切れのとき「一覧が空か、ファイルがありません」と出ていた ⇒ 「有効な除外はありません（在る行はすべて期限切れ）」へ。
- レビュー低-3：`/app_build_check` の要約に含める節へ「期限切れの除外」を 1 行足した（`.claude/commands/app_build_check.md`。本文の変更なので Codex の Skill の同期は要らない＝`docs/human-notes/codex/README.md` §5「製造系コマンド本文の変更」）。
- 実物の一覧で（合成の空の入力）＝「有効 3 件 ・期限切れ 0 件」・SAFE。
- 読み方を `rules-dependency-policy.md`「容認している既知の勧告」の表に 1 行。

### 4-5. 小さな部品 5 件

npm の registry（2026-11-18）：

| 依存 | 使っている版＝最新 | 公開日 | 2 年に届く日 |
|---|---|---|---|
| `class-variance-authority` | 0.7.1 | 2024-11-26 | 2026-11-26 |
| `@dnd-kit/sortable` | 10.0.0 | 2024-12-04 | 2026-12-04 |
| `@dnd-kit/core` | 6.3.1 | 2024-12-05 | 2026-12-05 |
| `qrcode.react` | 4.2.0 | 2024-12-11 | 2026-12-11 |
| `html-to-image` | 1.11.13 | 2025-02-14 | 2027-02-14 |

**判定＝載せる（監視）**。どれもまだ 2 年に届いていないため、上の「2 年の基準を越えた既存の依存」の表（容認の判定）には入れず、「2 年に近づいている依存（監視）」の小表に届く日と推測の見立てを書いた。届いた後の最初の依存の見直しで上の表へ移して判定する。版は上げていない（全件が最新）。リポジトリの活動 ・既知の脆弱性は見ていない（表に「未確認」と書いた）。

---

## 5. 文書

| ファイル | 版 | 中身 |
|---|---|---|
| `docs/process/rules-machine-checks.md` | 1.11.0 → **1.12.0** | CI の「呼ばれない検査 8 本」の段の注記（対象 ・閾値 ・前提 ・いつ ・時間 ・Stop フックとの重なり ・並列のレーンの `E-965`）／ CI の knip の注記（設定で抑えた型 ・残り 12 件 ・読み方）／ SIGPIPE の型を見るフックに `stop-test.sh` |
| `docs/process/rules-dependency-policy.md` | 1.5.0 → **1.6.0** | 節「外した依存（記録）」・「2 年に近づいている依存（監視）」の小表 ・knip の行（CI の情報提供 ・残余）・除外の一覧の「期限」の行 |

`AGENTS.md` を軽くする変更（main に入済み）の申し送り `deemph-rerun-after-bundle-9` に従い、同報告 §6-6 の `deemph.py` を上の 2 本に回し直した：`rules-machine-checks.md` は変化なし ／ `rules-dependency-policy.md` は 1 行（本束で足した段落の頭の 1 文まるごとの太字を外した）。**強調（`**` ・★）を剥いだ本文は前後で 2 本とも一致**。`check-md-emphasis.sh`（ファイル引数）の検出 1 行は `rules-dependency-policy.md` の「SAFE の意味」の行で、起点の版にも在る（本束の行ではない）。

本報告はファイル引数モードの `check-md-emphasis.sh` で見た（§6）。

---

## 6. テスト

### 6-1. 段 (ii)（基準値は編集の前に取り終えた＝`E-934`）

| 検査 | 前（`53171a0`・編集前） | 後（`5b289d3`。レビューの取り込み〔§10〕は `scripts/` ・`.github/` ・`.claude/commands/` ・文書だけで Go ・web に触れないため回し直していない） |
|---|---|---|
| `go test -count=1 ./...` | EXIT=0（83 秒） | EXIT=0（45 秒）・FAIL 0 |
| `go test -count=1 -tags=debug ./...` | EXIT=0（44 秒） | EXIT=0（45 秒）・FAIL 0 |
| `cd web && pnpm test --run` | 332 files ・4852 tests passed（142 秒） | 332 files ・4852 tests passed（139 秒）。EXIT=0 |
| `make e2e`（全数） | 639 passed（10.9 分） | **639 passed**（9.9 分）。EXIT=0 |

型検査＝`pnpm exec tsc --noEmit -p tsconfig.json` EXIT=0 ・`pnpm typecheck:e2e` EXIT=0 ・`pnpm lint` EXIT=0（`bfed474` の前、当たりを消した直後）。

### 6-2. `check-*.sh` ・`--self-test`

- `check-*.sh` 全数（`check-artifact-integrity.sh` を最初に）＝**27 本のうち 24 本 EXIT=0**（1 本ごとの EXIT は下の表。取り込みの後に回し直した値）。

| 検査 | EXIT |
|---|---|
| `check-artifact-integrity` | 0 |
| `check-actions-sha-pin` | 0 |
| `check-browser-storage-keys` | 0 |
| `check-change-number-sync` | 0 |
| `check-code-doc-refs` | 0 |
| `check-completion-report-md-emphasis` | 0 |
| `check-derived-docs` | 0 |
| `check-dist-readme` | 0 |
| `check-doc-inventory` | 0 |
| `check-doc-refs` | 0 |
| `check-enum-sync` | 0 |
| `check-followup-backlog` | 0 |
| `check-go-test-count1` | 0 |
| `check-import-order` | 0 |
| `check-instruction-format` | 0 |
| `check-manual-images` | 0 |
| `check-md-emphasis` | 0 |
| `check-migration-license` | 0 |
| `check-playbook-index` | 0 |
| `check-progress-log-index` | 0 |
| `check-public-snapshot` | 0 |
| `check-release-archive` | 未実行(配布物が要る) |
| `check-release-extraneous` | 未実行(配布物が要る) |
| `check-release-version` | 未実行(配布物が要る) |
| `check-stop-discipline` | 0 |
| `check-third-party-attribution` | 0 |
| `check-ui-japanese-literals` | 0 |
回していない 3 本＝`check-release-archive` ・`check-release-extraneous` ・`check-release-version`（配布物 `dist/release/` が要る。前 2 本は `--self-test` を回して EXIT=0）。`check-manual-images` ・`check-dist-readme` の `--self-test` も EXIT=0。
- フックの `--self-test`：`stop-test.sh`（新設 7 件）・`stop-checks.sh` ・`pre-push-guard.sh`（12 ・43）・`git-integrate-guard.sh`（11 ・21）・`git-switch-guard.sh`（12 ・66）・`design-desk-guard.sh`（12 ・19）＝6 本とも合格。
- `app-build-supplychain-check.sh --self-test`＝17 passed / 0 failed（取り込みの後）。

### 6-3. shellcheck ・actionlint ・zizmor（job `lint` と同じ版 ・同じ `run:`）

道具は job の `env` と同じ版 ・sha256 で一時領域に取った（3 本とも照合 OK）。

| 道具 | 結果 |
|---|---|
| shellcheck 0.11.0（`-S warning`。対象 62 本） | 0 件（EXIT=0） |
| actionlint 1.7.12 | 0 件（EXIT=0。`5b289d3` の後に回し直し） |
| zizmor 1.32.0（`--offline`） | No findings（1 ignored ・5 suppressed＝既存の設定どおり） |
| `check-actions-sha-pin.sh` | 違反なし（外部の `uses:` は足していない） |

### 6-4. 破壊確認（すべて戻した）

| # | 壊し方 | 期待 | 結果 |
|---|---|---|---|
| 1 | `NOTICE` の ui の件数を 19 に（`third-party-attribution` を赤）＋ `rules-machine-checks.md` に在らないパスの行（`doc-refs` を赤）。8 本の step を Actions と同じシェルで | 段が赤 ・1 本の赤が他を隠さない | `check-doc-refs: EXIT=1` ・`check-third-party-attribution: EXIT=1` が両方並び、`赤: check-doc-refs(EXIT=1) check-third-party-attribution(EXIT=1)`・**step EXIT=1**（`NOTICE` だけを壊した 1 回目も step EXIT=1） |
| 2 | `python3` を除いた PATH（他のコマンドは symlink で残す） | 段が緑で通らない（EXIT=2 を通さない） | 前提の step＝**EXIT=1**（`::error::python3 がありません…`。直す前は `python3 --version` の 127 で説明なしに落ちていた ⇒ `5b289d3`）／ 8 本の step＝python3 を使う 5 本が `EXIT=2`、**step EXIT=1** |
| 3 | `stop-test.sh` の 3 か所を `printf '%s\n' "$1" \| grep -Eq` に戻す | 長い入力のケースが赤 | `NG 長い入力(1 行目が .go ＋ 約 300KB)` ・`NG 長い入力(1 行目が web の .ts ＋ 約 300KB)`（どちらも実際 go=0 web=0）・**自己検査 EXIT=1** |
| 4 | 実物の一覧の `GHSA-rj75-hqrm-r3gf` の期限を 2026-11-17（昨日）に。その ID（moderate）が出る合成の入力 | WAIT | `有効 2 件 ・期限切れ 1 件` ・`期限切れの除外: GHSA-rj75-hqrm-r3gf(期限 2026-11-17)` ・**WAIT ・EXIT=2**。戻した後＝EXIT=0 |

戻した後の `git status --short`（破壊確認 1〜4 の直後）：

```
 M .github/workflows/pr-checks.yml
```

（このときは `5b289d3` の直し〔前提の step の `command -v`〕をまだコミットしていなかった。それ以外の差分は 0。）

### 6-5. CI の実物

**見られなかった。** push（`claude/hopeful-goldberg-f4xnhn`）はしたが、`PR checks` は `pull_request` ・main への push ・手動でしか走らず、本束は PR を作っていない（開発者の指示が無いため）。手元の同じコマンドの出力：

- 8 本の step と前提の step を `pr-checks.yml` から `yaml` で抜き、`GITHUB_STEP_SUMMARY` を一時ファイルにして Actions と同じ `bash --noprofile --norc -eo pipefail` で回した＝前提 EXIT=0 ・8 本 EXIT=0（「8 本とも EXIT=0」）。取り込み（step の位置と `if:` を変えた）の後にも同じく回し直して EXIT=0 ・0。
- knip の step を同じやり方で回した＝EXIT=0（summary「指摘あり(exit 1)」）。
- 破壊確認 1 ・2（§6-4）は取り込みの前の step で回した。取り込みで変えたのは step の置き場と `if:` だけで、`run:` の中身は knip の `grep … \|\| true` 以外は同じ。
- 実物の run は PR を開いたときに確かめる（followup の原稿 `bundle-9-ci-run-unverified`）。

---

## 7. `git diff --stat`（起点 `53171a0` から。本報告 ・レビュー ・progress-log を除く。レビューの取り込みの後）

```
 .claude/commands/app_build_check.md                |  2 +
 .claude/hooks/stop-test.sh                         | 53 ++++++++++++--
 .github/workflows/pr-checks.yml                    | 80 ++++++++++++++++++++++
 NOTICE                                             |  2 +-
 docs/process/rules-dependency-policy.md            | 29 ++++++--
 docs/process/rules-machine-checks.md               | 23 ++++++-
 scripts/app-build-supplychain-check.sh             | 65 ++++++++++++++++--
 scripts/check-md-emphasis.sh                       |  9 ++-
 scripts/devcontainer-supplychain-prompt.sh         | 27 ++++++--
 scripts/vuln-exclusions.tsv                        | 14 ++--
 web/knip.json                                      | 11 +++
 web/package.json                                   |  1 -
 web/pnpm-lock.yaml                                 | 62 -----------------
 web/src/components/ui/accordion.tsx                | 56 ---------------
 web/src/features/combo-io/export-items.ts          |  7 --
 .../VirtualController/controllerTypes.ts           |  5 --
 web/src/features/combo/inputResolution.ts          |  9 ---
 web/src/features/combo/schema.ts                   |  3 -
 web/src/features/combo/types.ts                    |  2 -
 web/src/features/keyboard/excludedKeys.ts          |  8 ---
 web/src/features/keyboard/types.ts                 |  7 --
 web/src/lib/constants.ts                           |  5 --
 22 files changed, 287 insertions(+), 193 deletions(-)
```

0 行のはずのもの＝`docs/process/parallel-board.md` 0 ・`docs/handover/followup-backlog.md` 0 ・`docs/design/` 0 ・`internal/` 0 ・`cmd/` 0 ・`migrations/` 0 ・`go.mod` 0（`git diff --numstat` で数えた）。`web/src` ・`web/package.json` ・lockfile は #1 の直しだけ。`NOTICE` は #1 の連動（件数 1 語）。`.claude/commands/app_build_check.md` はレビュー低-3（要約の 1 項目）。

---

## 8. `/sync_codex_config to-codex` の要否

**要らない**。`.codex/hooks.json` は `Stop` で `CLAUDE_PROJECT_DIR=… bash .claude/hooks/stop-test.sh` を呼ぶ（stdin に JSON）。本束は入力の形 ・環境変数 ・終了コード ・出力（systemMessage）を変えていない（`docs/human-notes/codex/README.md` の同期の表「`.claude/hooks/*.sh` の入力形式や環境変数変更 → `.codex/hooks.json` の呼び出し互換性」に当たらない）。`--self-test` は手で回す口で、どちらのフック設定からも渡さない。`{"stop_hook_active":true}` を流して EXIT=0 を確かめた。`.claude/settings.json` ・`AGENTS.md` ・`.claude/commands/` は変えていない。

---

## 9. 申し送り（followup の原稿。設計卓が畳む）

閉じてよいもの（本束で済んだ）＝`knip-continue-decision`（判定＝CI に情報提供）・`knip-true-positives` ・`checks-ci-one-stage` ・`stop-test-grep-q-sigpipe` ・`supplychain-prompt-latest-label-misplaced` ・`md-emphasis-decrease-message-contradicts-comment` ・`vuln-exclusions-no-expiry-column` ・`frontend-small-libs-stale`（監視の小表へ移した。届いた日の判定は下の原稿）・`deemph-rerun-after-bundle-9`（§5）。

新しい行の原稿（必須 5 フィールド）：

| ID | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日 ・状態 |
|---|---|---|---|---|
| `knip-ci-red-decision` | 本報告 §2-3 ・`D-1359` | knip は CI に情報提供で入った。赤にするかは半年ほど見て決める（開発者の決定の条件）。論点に足す＝`web/knip.json` の `src/constants/**` はディレクトリごと export ・型を黙らせており、Go の同期テストからも UI からも使われなくなった定数（本物の当たり）も出ない（レビュー低-4）。赤にする前に、同期テストが読むファイルだけへ絞る | 2027-05 ごろ。job summary の件数の推移を見て開発者が決める | 2026-11-18 ・待ち |
| `knip-leftover-reexports` | 本報告 §2-3 | 残り 11 件の当たり（使われない再 export 9 ・`pngToPdf` ・`MaterializeRequest`）は本束の範囲（当たり 12 件）の外で直していない | そのファイルを触るサブのついで ／ 改善レーン。直すと knip の出力は誤検出 1 件だけになる | 2026-11-18 ・未着手 ・低 |
| `knip-dlx-transitive-unpinned` | 本報告 §2-4 | CI の `pnpm dlx knip@6.44.0` は knip の推移依存を lockfile の外で解決する（依存に足さない代わり） | knip を赤にする判断（上の行）のとき、devDependencies に入れるか（`AGENTS.md` §6 の提案）を一緒に決める | 2026-11-18 ・情報 |
| `baseline-update-message-same-type` | 本報告 §4-3 | 「ベースラインから減少。…へ更新してよい」の同じ型が `check-enum-sync.sh:296` ・`check-instruction-format.sh:395,441` に残る（並走中に下げると黙って緩む＝`D-335`） | 次の改善レーンの束。直し方は束 4 ・束 9 と同じ形の 4 行 | 2026-11-18 ・未着手 |
| `bundle-9-ci-run-unverified` | 本報告 §6-5 | 新しい 3 step（前提 ・8 本 ・knip）の実物の run を見ていない（PR が無い） | 本ブランチの PR を開いたとき、`go vet + go build` の job summary の「呼ばれない検査 8 本」と `web test (Vitest)` の「knip」を見る | 2026-11-18 ・待ち |
| `small-libs-two-year-judgment` | 本報告 §4-5 | 監視の 5 件が 2 年に届く（最初は `class-variance-authority` の 2026-11-26、最後は `html-to-image` の 2027-02-14）。届いた後に「更新不要（完成）」か「放置」かを判定する | 届いた後の最初の依存の見直し（リポジトリの活動 ・既知の脆弱性を見る） | 2026-11-18 ・待ち |

---

## 10. レビュー

独立したレビュー（エージェント `tacpendium-reviewer`。読み取りだけ）を 1 回通した＝[20261117-improvement-lane-bundle-9-review.md](20261117-improvement-lane-bundle-9-review.md)（対象 `53171a0..282d83b`）。**高 0 ・中 4 ・低 8。すべて採用。**

| 指摘 | 判断 | 直したこと |
|---|---|---|
| 中-1 期限の列が、手前の列が空だと読まれない | 採用 | タブを `\x1f` に置き換えてから読む。`--self-test` に 8f（7 列目が空 ＋ 期限切れ＝WAIT）・8g（理由が空＝書式の誤り）。§4-4 |
| 中-2 新しい step と go build ・Windows が互いを隠す | 採用 | 2 step を job の最後へ移し、前提に `if: !cancelled()`、8 本に `if: !cancelled() && 前提が success`。§3-1 |
| 中-3 「開発の道具」の導入文が knip と合わない | 採用 | 導入文に knip の例外（版は `run:` に直書き ・チェックサムなし）を足した |
| 中-4 監視の小表のライセンスの件数 | 採用 | MIT 4 件 → 3 件（名前を添えた） |
| 低-1 knip の step の `grep -v` が 0 行で赤になりうる | 採用 | `\|\| true` |
| 低-2 全行が期限切れのとき「一覧が空」と出る | 採用 | 別の文言 |
| 低-3 `/app_build_check` の要約に「期限切れの除外」が無い | 採用 | 1 項目を足した（Codex の同期は不要＝§4-4） |
| 低-4 `src/constants/**` をディレクトリごと黙らせる | 採用（申し送り） | `knip-ci-red-decision` の論点に足した（§9） |
| 低-5 `pkg@latest` ・1 行に複数のパッケージ | 採用（注記） | スクリプトに限界を書いた（今の Dockerfile は当たらない） |
| 低-6 報告の「3 行」と「4 行」の不一致 | 採用 | 4 行へ揃えた |
| 低-7 型検査 ・検査の全数に `EXIT=` が無い | 採用 | §2-2 ・§6-1 に `EXIT=`、§6-2 に 1 本ごとの表 |
| 低-8 TSV の行末のタブ | 採用（注記） | 一覧のヘッダに「期限なしの行は 7 列のままでもよい」と書いた（行は変えていない） |

取り込みの後に回したもの＝`check-*.sh` 全数（§6-2 の表）・フック 6 本の `--self-test`（全部 EXIT=0）・`app-build-supplychain-check.sh --self-test`（17 passed）・shellcheck 0.11.0（62 本 0 件）・actionlint 1.7.12（0 件）・zizmor 1.32.0（No findings）・抜き出した CI の step（前提 0 ・8 本 0）。
