# 改善レーン 束 11 完了報告（小物の片づけ：減少時の出力 ・`mcp__*` の文言 ・settings の注記 ・knip の残り ・E2E のヘルパ）

| 項目 | 内容 |
|------|------|
| 作業 ID | `20261119-improvement-lane-bundle-11`（裁定 `D-1394`） |
| 投入プロンプト | `docs/handover/session-prompts/20261119-improvement-lane-bundle-11.md` 1.0.0 |
| ブランチ | `claude/charming-hawking-4nyc7i`（起点 `29f6d64`＝main。セッションが `## claude/…` で始まったため switch しなかった） |
| 追跡 | followup `baseline-lower-message-code-doc-refs` ・`mcp-deny-wording-followers` ・`settings-branch-protection-note-stale` ・`knip-leftover-reexports` ・`ryu-character-id-other-specs` |
| 前提の確認 | `grep -n 'D-1394' docs/process/parallel-board.md` → 3 行（設計卓のブランチは main にある）／ `ls .claude/hooks/mcp-allowlist-guard.sh` → 在る（#2 は飛ばさない）／ `check-artifact-integrity.sh` → 違反なし |

---

## 0. Plan の承認（引用）

Plan Mode で (a) #2 の直す箇所の全数 ・(b) #4 の 11 件の grep の結果と直し方 ・(c) #5 の数えた定義と置き換える数 を示し、**開発者が承認した**（ExitPlanMode の応答「User has approved your plan」）。Plan の要点：

> - #2 (a) 全数＝`grep -rn 'mcp__\*'`（.md/.sh）＋「MCP を一括 deny」の補助 grep から歴史の記録を除いた一覧（§2 の表）。`.claude/hooks/mcp-allowlist-guard.sh:6-8` は触れる範囲の外 ⇒ 原稿へ。
> - #3 settings は差分だけ。付随して `docs/process/remote-ops.md:16` の同じ誤りを直す。
> - #4 11 件はすべて grep で未使用を確かめた（§4 の表）。
> - #5 `ryuCharacterId` 9 ・`createCombo` 16 を数え、同一の組（9 ・5 ・2）の 16 本を `web/e2e/support/combo-api.ts` へ。単独の 9 本は残す。

## 1. 一覧

| # | followup | 結果 | 主なファイル |
|---|---|---|---|
| 1 | `baseline-lower-message-code-doc-refs` | **直した** | `scripts/check-code-doc-refs.sh` |
| 2 | `mcp-deny-wording-followers` | **直した**（範囲の外 1 件は原稿） | `.claude/commands/` 2 本 ・`docs/process/` 4 本 ・`scripts/design-desk-arm.sh` |
| 3 | `settings-branch-protection-note-stale` | **差分を作り、開発者の指示で当てた** | `.claude/settings.json`（`_comment` の 1 文だけ） |
| 4 | `knip-leftover-reexports` | **直した**（knip は誤検出 1 件だけ） | `web/src` 7 ファイル |
| 5 | `ryu-character-id-other-specs` | **直した**（16 / 25。単独の 9 本は残した） | `web/e2e/support/combo-api.ts` ・spec 11 本 |

---

## 2. #1 `check-code-doc-refs.sh` の減少時の出力

- 冒頭コメントの「**減ったら BASELINE を下げること。増える方向の更新はしない。**」→「減ったら BASELINE を下げてよいが、**下げるのは並走レーンが無い手番に限る**(下の BASELINE の注記・`D-388` ・`D-335`。…)。**増える方向の更新はしない。**」（`check-import-order.sh:47-48` と同じ但し書き）。
- 減少の分岐の 1 行 → 4 行。分岐の上に「…下げること と書かない」注記（`check-enum-sync.sh` と同じ型）。

減少の分岐を実際に通した出力（`BASELINE[CHANGE]` を 0 → 2 にして回し、すぐ戻した。戻した後は全種類 0）：

```
$ bash scripts/check-code-doc-refs.sh   (BASELINE[CHANGE]=2 の状態。EXIT=0)
結果: OK  ベースラインより少ない種類がある(CHANGE: 0)
    → ★レーン(worktree / ブランチ)の作業中は BASELINE を下げないこと。
      並走レーンが足したぶんが見えず、マージした瞬間にずれる(D-388 ・D-335)。
      下げるのは並走レーンが無い手番で、作業ツリー全体を CHANGE: 0 と測ったときだけ。
```

戻した後＝`declare -A BASELINE=([DOC]=0 [SEC]=0 [CHANGE]=0 [VAL]=0 [SUB]=0 [SUBDOC]=0)`・「結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。…)」。`--self-test` →「自己検査: 合格(陽性は赤・陰性は緑)」EXIT=0。

---

## 3. #2 「`mcp__*` は deny」の追随

(a) 全数＝`grep -rn 'mcp__\*' --include='*.md' --include='*.sh' .` と、言い回しの違う「MCP を一括 deny」の補助 grep（`.json` ・`.rules` も）。

| 箇所 | 今の文 | 扱い |
|---|---|---|
| `.claude/commands/implement_plan_full.md:526` ・`incorporate_plan.md:294` | 「`mcp__*` は今も deny」 | **直した**＝「`mcp__*` は 2026-11-18 から許可リストの 6 つ〔PR の見張り ・PR と CI を読む〕だけ通す＝`mcp-allowlist-guard.sh`。どれも設計卓の未マージの変更を見る道具ではない」（論旨＝製造は条件を評価できない、は保たれる） |
| `docs/process/deny-rules-inventory.md` 表 #9 ・据え置きの表 ・冒頭の件数 | `mcp__*` の deny ／ 69 件 | **添えた**＝2026-11-18 に許可リストのフックへ移った ・main へ届く 7 つは名指しで deny（名前を列挙）。件数は「2026-11-18 から 75 件（69 −1 +7）。下の表と件数は 2026-11-06 の 69 件のまま」 |
| `docs/process/design-desk-isolation.md:38` | 「MCP を一括 deny した理由」 | **時点を付けた**（2026-07-20 に…／2026-11-18 からは許可リストのフック） |
| `docs/process/remote-ops.md:427` | 「`_hooks_comment` が `mcp__*` を一括 deny した理由」 | **時点を付けた**（settings.json が 2026-07-20 に…／2026-11-18 から許可リストのフック） |
| `scripts/design-desk-arm.sh:12` | 同上（注記） | **時点を付けた** |
| `docs/process/remote-ops.md:154 ・320` ・`AGENTS.md:315` ・`scripts/check-artifact-integrity.sh:300` ・`.claude/settings.json` の `_comment` ・`_hooks_comment` | 既に今の事実 | 変えない |
| **`.claude/hooks/mcp-allowlist-guard.sh:6-8`** | 「それまで(…settings の差分を開発者が当てるまで)は … `mcp__*` を一括で止めている … 本フックは settings に登録されるまで動かない」（当てた `60d2947` の後の今は古い） | **触れる範囲の外**（`.claude/hooks/`）⇒ **直さず原稿 1**（§9） |
| playbook 2 か所（`playbook-change-and-design-docs.md:176` ・`playbook-writing-instructions.md:1681`） | 「引き続き／今も deny」 | 変えない（指定＝設計卓の次の改訂） |
| `.codex/rules/default.rules` | Codex 側の注記 | 変えない（指定） |
| `docs/audits/*` ・アーカイブ ・`docs/progress/**`（完了報告 ・レビュー ・progress-log）・`docs/handover/session-prompts/*` ・`docs/handover/design-reports/**` ・`docs/handover/phase4/*` ・`parallel-board.md` ・`followup-backlog.md` | 当時の記録／編集しないファイル | 変えない（歴史の記録） |

### 3.1 `/sync_codex_config to-codex` の結果

- アダプタ 5 点（`AGENTS.md` ・`.codex/rules/default.rules` ・`.codex/hooks.json` ・製造 Skill ・`docs/human-notes/codex/README.md`）は実在。
- 変わった Claude 正本＝`.claude/commands/implement_plan_full.md` ・`incorporate_plan.md` の**本文の 1 文だけ**（コマンドの追加 ・削除 ・改名なし）。同期対象マップの #3 は「製造系コマンド集合の追加 ・削除 ・改名」だけで、本文は Skill が直接読む（README §4「同期不要」）。settings ・hooks ・`AGENTS.md` §7/§10 は不変。
- ⇒ **派生させるものは無い（Codex 派生物は 0 行）**。検証＝`jq -e . .claude/settings.json .codex/hooks.json` OK ・`bash -n .claude/hooks/*.sh` OK ・`git diff --check 29f6d64..HEAD` OK。

---

## 4. #3 settings の冒頭の注記（差分を作り、開発者の指示で当てた）

`_comment` の 12 行目（`【push 例外と MCP の許可リスト…】`）の中の 1 文だけを置き換える。**★2026-11-19 に開発者の指示（「当ててください」）で本節の差分を当てた**（コミット `chore(settings): …(開発者の指示で適用)`。前例＝`60d2947`）。当てた後の確かめ＝`jq empty` OK ・`git diff --stat` は `.claude/settings.json | 2 +-`（1 行）・`_comment` を除いた全体は当てる前と同一（`jq -S 'del(._comment)'` の比較で一致）。

置き換える文（逐語）：

```
- 正史 main の真の担保はサーバ側の branch protection で、本 deny は defense-in-depth。
+ サーバ側の branch protection(第 0 層)は見送り中(2026-07-20 開発者決定・無料の範囲。docs/process/remote-ops.md §6)であり、正史 main の担保は本 deny ・pre-push-guard.sh ・mcp-allowlist-guard.sh の多層とプラットフォームの制限(既定ブランチ main への push の遮断。claude/ への限定はプラットフォームではなく本 allow の単一形と pre-push-guard.sh が担う＝remote-ops.md V-2)である。
```

`diff -u` の形（行の前後は変えない。行が長いので置き換わる 1 文の前後だけを示す）：

```
@@ -9,7 +9,7 @@
-    "【push 例外と MCP の許可リスト(…)】push は全面 deny を解除し、…(…それ以外への push は allow/deny 非該当=都度確認)。正史 main の真の担保はサーバ側の branch protection で、本 deny は defense-in-depth。MCP(例 GitHub MCP)は …",
+    "【push 例外と MCP の許可リスト(…)】push は全面 deny を解除し、…(…それ以外への push は allow/deny 非該当=都度確認)。サーバ側の branch protection(第 0 層)は見送り中(2026-07-20 開発者決定・無料の範囲。docs/process/remote-ops.md §6)であり、正史 main の担保は本 deny ・pre-push-guard.sh ・mcp-allowlist-guard.sh の多層とプラットフォームの制限(既定ブランチ main への push の遮断。claude/ への限定はプラットフォームではなく本 allow の単一形と pre-push-guard.sh が担う＝remote-ops.md V-2)である。MCP(例 GitHub MCP)は …",
```

- 当てた一時コピーで `jq empty` → OK（JSON として壊れない）。
- 根拠＝`docs/process/remote-ops.md` §6 の表「第0層(サーバ側) … **見送り(2026-07-20 開発者決定)**: private+GitHub Free のため。… それまでの main 防御は第1層+プラットフォーム制限が代替」。
- **付随（同じ誤り・触れる範囲内）**：`docs/process/remote-ops.md:16`「main は GitHub branch protection で保護(§6)」→「main の保護は §6 の多層(第 0 層の GitHub branch protection は見送り中＝§6 の表)」。

---

## 5. #4 knip の残りの当たり 11 件

消す前の grep（`web/src` ・`web/e2e` ・`scripts` ・`internal` ・`cmd` ・`docs/design`。`grep -rnw <名前>`）：

| 名前 | 場所 | grep の結果 | 直し方 |
|---|---|---|---|
| `SAVE_BLOCKED_REASON_ID` | `ComboEditor.tsx` の再 export | 使う側は `comboEditorConstants` から直に import（`ComboEditorSaveRow.tsx:6`） | 再 export から外した（`SAVE_BLOCKED_EMPTY_RECIPE_KEY` は残す） |
| `ComboEditorSavedVia` | `ComboEditor.tsx` の `export type` | 使う側は全部 `comboEditorExit` から直 | 名前だけ外した |
| `MODIFIER_FLAGS_RETIRED` | `labels.ts` の再 export | 使う側は `constants/modifier-flag` 内だけ（コメントの言及のみ） | 外した |
| `ModifierFlagOption` | `labels.ts` の再 export | 同上 | 外した |
| `isDirectionCardinal` | `calibration.ts:308` の再 export | `calibration.ts` の本体では未使用（import と再 export だけ）。`profile.ts` は `logicalButtons` から直 | 末尾の export と import の 1 名を消した |
| `KeyboardInputState` ・`MotionCandidate` ・`PhysicalInputActionHandler` ・`StepCandidateHandler` | `PhysicalInputProvider.tsx` の `export type` | 使う側は全部 `physicalInputTypes` から直 | 4 名を外した。`stepDetection.ts:89` のコメント（「入口から export している」）を直した |
| `pngToPdf` | `export-image/pdf.ts` | 呼び手 0（テスト ・E2E 含む）。呼び手は `pngsToPdf` | 関数を消し、冒頭コメント「pngToPdf のみを残した」を直した |
| `MaterializeRequest` | `punish/types.ts` | FE の参照 0。本体は Go の `internal/api/combo/dto.go`（検査も見ない） | interface を消し、「型は持たない ・body は `useMaterialize` が組む ・契約の正本は `dto.go`」の 3 行の注記を残した |
| `KeyboardTargetsAreDisjoint` | `keyboard/types.ts` | 誤検出（束 9 §2-3） | **消さない** |

直した後：

```
$ cd web && pnpm dlx knip@6.44.0 --no-progress --reporter compact   (EXIT=1＝指摘あり)
Unused exported types (1)
src/features/keyboard/types.ts: KeyboardTargetsAreDisjoint
```

---

## 6. #5 ほかの spec の E2E のヘルパ

### 6.1 数えた数と置き換えた数

`29f6d64` で `web/e2e/*.spec.ts` の `^async function <名前>(` を数え、本体を空白を畳んだ sha1 で組に分けた（`support/` は除く）。

| ヘルパ | 数えた定義 | 組（本体のハッシュ） | 置き換えた | 共通の名前（`web/e2e/support/combo-api.ts`） |
|---|---|---|---|---|
| `ryuCharacterId` | 9（m12-06-presence ・m23-01/02/03/04/05/06/07/09） | 1 種（`1ac9cfa5`）×9 | **9** | `seedRyuCharacterId(page)` |
| `createCombo` | 16 | `e7243c6b` ×5（m23-02/03/04/06/07） | **5** | `createMidScreenDraftCombo(page, characterId, memo, created)` |
| 〃 | 〃 | `be22c6f8` ×2（m27-03 ・m31-03） | **2** | `postCombo(request, data)` |
| 〃 | 〃 | 単独 ×9 | 0 | —（§6.2） |
| **計** | **25** | — | **16** | — |

- 呼び出し＝`seedRyuCharacterId` 19 か所 ・`createMidScreenDraftCombo` 16 か所 ・`postCombo` 5 か所。
- **振る舞い**：本体 ・エラー文 ・expect ・送る JSON は写しのまま。
  - `createMidScreenDraftCombo` の写しは spec ローカルの `createdComboIDs`（afterEach の後片付けが読む）へ直に push していた ⇒ 積み先を第 4 引数で受け、呼び出しはすべて `…, createdComboIDs)` を足しただけ（同じ配列へ積む）。
  - **名前を変えた理由**＝`support/setup-link.ts` に同名の `ryuCharacterId` ・`createCombo`（束 10）があり、エラー文 ・引数 ・送る項目が違う。同名で 2 つ置くと取り違える。
- 消した行の `expect(` は 16 行＝消したヘルパの中の数（9＋5＋2）と一致。`test(` ・`test.describe(` の行は 1 行も消していない（テストの数は不変。`make e2e` 649 → 649）。
- 使わなくなった `minimalDraftSteps` の import を 5 本から消した（`Page` ・`APIRequestContext` は各 spec でまだ使うので残る）。

### 6.2 残した 9 本（本体が他と違う）

| spec | 違い |
|---|---|
| m18-03c | `(request, characterId, suffix, options)`。hitType ・damage ・starterMoveId を組む |
| m22-04 | 1 手目の技を引いてから作り、`ComboJSON` を返す |
| m23-01 | `position` を引数で受け、`payload()` で組み、`ComboLite` を返す |
| m28-02c | `postCombo` と同形だが、エラー文に「★VAL-C02 なら…」の追記がある |
| m37-03 | `postCombo` と**書式だけ**違う（`expect(` の引数の末尾のカンマと改行）。空白を畳んだハッシュの規則では別の組＝規則どおり残した（原稿 2） |
| m43-12 | Fixture から固定の欄を多数入れる |
| m50-03 | `isDraft: true` を足して送る |
| m56-06 | 技を引いてステップ数ぶん組み、`{characterId, id, moves}` を返す |
| m57-01 | 技の一覧を引いて組む |

---

## 7. テスト

### 7.1 基準値（編集の前に取り終えた＝`E-934`）

| 項目 | 結果 |
|---|---|
| `go test -count=1 ./...` | EXIT=0 |
| `go test -count=1 -tags=debug ./...` | EXIT=0 |
| `cd web && pnpm test --run` | 334 files ・4890 passed ・EXIT=0 |
| `pnpm exec tsc --noEmit -p tsconfig.json` ・`pnpm typecheck:e2e` ・`pnpm lint` | すべて EXIT=0 |
| `make e2e`（単独） | **649 passed**（12.4m）・EXIT=0 |

### 7.2 段 (ii)（編集の後）

| 項目 | 結果 |
|---|---|
| `go test -count=1 ./...` ・`-tags=debug` | EXIT=0 ・EXIT=0 |
| `pnpm test --run` | 4890 passed ・EXIT=0 |
| `tsc` ・`typecheck:e2e` ・`lint` | EXIT=0 ・EXIT=0 ・EXIT=0 |
| `make e2e`（全数。他の検査と並べず単独＝`E-976` ・`E-990`） | **649 passed**（12.5m）・EXIT=0（基準値と同数） |

### 7.3 `check-*.sh` 全数（`check-artifact-integrity.sh` を最初に）

```
scripts/check-artifact-integrity.sh            exit=0  結果: 違反なし
scripts/check-actions-sha-pin.sh               exit=0  結果: 違反なし
scripts/check-browser-storage-keys.sh          exit=0  結果: 違反なし
scripts/check-change-number-sync.sh            exit=0  結果: 一致
scripts/check-code-doc-refs.sh                 exit=0  結果: OK  どの種類もベースラインから増えていない
scripts/check-completion-report-md-emphasis.sh exit=0  結果: 違反なし
scripts/check-derived-docs.sh                  exit=0  (情報提供型)
scripts/check-dist-readme.sh                   exit=0
scripts/check-doc-inventory.sh                 exit=0  結果: 型に無いファイルなし
scripts/check-doc-refs.sh                      exit=0  結果: dead reference なし
scripts/check-e2e-watch.sh                     exit=0  結果: 違反なし
scripts/check-enum-sync.sh                     exit=0  結果: ベースラインどおり(増加なし)
scripts/check-followup-backlog.sh              exit=0  (情報提供型)
scripts/check-go-test-count1.sh                exit=0  結果: 違反なし
scripts/check-import-order.sh                  exit=0  結果: 違反なし
scripts/check-instruction-format.sh            exit=0  結果: 違反なし
scripts/check-manual-images.sh                 exit=0  違反なし
scripts/check-md-emphasis.sh                   exit=0  結果: 違反なし
scripts/check-migration-license.sh             exit=0  結果: 違反なし
scripts/check-playbook-index.sh                exit=0  結果: 違反なし
scripts/check-progress-log-index.sh            exit=0  結果: 違反なし
scripts/check-public-snapshot.sh               exit=0  結果: 違反なし
scripts/check-release-archive.sh               exit=2  dist/release が在りません(前提。束 9 ・PR を見張る権限と同じ)
scripts/check-release-extraneous.sh            exit=2  同上
scripts/check-release-version.sh               exit=2  同上
scripts/check-stop-discipline.sh               exit=0  結果: 違反なし
scripts/check-third-party-attribution.sh       exit=0  結果: 違反なし
scripts/check-ui-japanese-literals.sh          exit=0  結果: 違反なし
```

（本報告 ・progress-log を足した後に `check-artifact-integrity.sh` ・`check-md-emphasis.sh` ・`check-completion-report-md-emphasis.sh` ・`check-progress-log-index.sh` ・`check-doc-inventory.sh` を回し直した＝§10。）

### 7.4 破壊確認（すべて戻した）

1. **#1 の減少の分岐**＝§2（`BASELINE[CHANGE]` 0 → 2 → 0）。
2. **#5 の共通のヘルパ**（`web/e2e/support/combo-api.ts` の URL を一時的に壊した）：
   - (a) `createMidScreenDraftCombo` ・`postCombo` の `/api/combos` → `/api/combos-broken`：`make e2e-only P="m23-02 m23-03 m23-04 m23-06 m23-07 m27-03 m31-03"` → **15 failed ・11 did not run ・1 passed**、EXIT=2。赤の spec＝7 本すべて（m23-02 3 ・m23-03 2 ・m23-04 3 ・m23-06 3 ・m23-07 2 ・m27-03 1 ・m31-03 1）。緑の 1 件は m23-07 の「ゴミ箱のコンボ行をクリック…」（このテストはヘルパを呼ばない）。
   - (b) `seedRyuCharacterId` の `/api/games/1/characters` → `/api/games/999999/characters`：`make e2e-only P="m12-06-presence m23-01 m23-02 m23-03 m23-04 m23-05 m23-06 m23-07 m23-09"` → **20 failed ・4 passed**、EXIT=2。赤の spec＝9 本すべて（m12-06 2 ・m23-01 2 ・m23-02 3 ・m23-03 2 ・m23-04 3 ・m23-05 1 ・m23-06 3 ・m23-07 3 ・m23-09 1）。
   - 戻した後の `git status --short` → **空**。

---

## 8. `git diff --stat 29f6d64..HEAD`（本報告 ・レビュー ・progress-log を除く）

```
 .claude/commands/implement_plan_full.md            |  2 +-
 .claude/commands/incorporate_plan.md               |  2 +-
 docs/process/deny-rules-inventory.md               |  6 +--
 docs/process/design-desk-isolation.md              |  2 +-
 docs/process/remote-ops.md                         |  4 +-
 scripts/check-code-doc-refs.sh                     | 12 +++--
 scripts/design-desk-arm.sh                         |  5 +-
 web/e2e/m12-06-presence-detection.spec.ts          | 12 +----
 web/e2e/m23-01-trash-superseded.spec.ts            | 14 ++---
 web/e2e/m23-02-setup-restore.spec.ts               | 42 +++------------
 web/e2e/m23-03-reference-exclusion.spec.ts         | 38 +++-----------
 web/e2e/m23-04-restore-validation.spec.ts          | 40 +++-----------
 web/e2e/m23-05-duplicate-collision.spec.ts         | 12 +----
 web/e2e/m23-06-trash-columns.spec.ts               | 42 +++------------
 web/e2e/m23-07-trash-missing-paths.spec.ts         | 38 +++-----------
 web/e2e/m23-09-pre-save-duplicate-dialog.spec.ts   | 12 +----
 web/e2e/m27-03-list-and-detail.spec.ts             | 15 ++----
 web/e2e/m31-03-column-order-and-row-link.spec.ts   | 16 ++----
 web/e2e/support/combo-api.ts                       | 61 ++++++++++++++++++++++
 web/src/features/combo-io/export-image/pdf.ts      | 20 +------
 web/src/features/combo/components/ComboEditor.tsx  |  7 +--
 web/src/features/combo/labels.ts                   |  2 -
 web/src/features/gamepad/calibration.ts            |  3 --
 web/src/features/gamepad/stepDetection.ts          |  4 +-
 .../physical-input/PhysicalInputProvider.tsx       |  4 --
 web/src/features/punish/types.ts                   | 15 ++----
 26 files changed, 142 insertions(+), 288 deletions(-)
```

**0 行であるべきもの**＝`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook ・`.claude/hooks/` ・`internal/` ・`cmd/` ・`migrations/` ・`.codex/` ・`go.mod` ・`web/package.json` ⇒ **すべて 0 行**（上の一覧に無い）。**`.claude/settings.json` は、レビューの後に開発者の指示で §4 の 1 文だけを当てた（上の一覧は当てる前のもの）。**CI（`.github/`）にも検査を足していない。

---

## 9. 申し送り（followup の原稿。設計卓が畳む）

| 原稿 | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| 1 `mcp-allowlist-guard-header-stale` | 本報告 §3 | `.claude/hooks/mcp-allowlist-guard.sh:6-8` の冒頭コメントが「settings の差分を開発者が当てるまでは一括で止めている ・本フックは settings に登録されるまで動かない」と、当てる前の時点で書かれたまま（`60d2947` で当てた後の今は古い）。本束の触れる範囲（`scripts/` ・`docs/process/` ・`.claude/commands/`）の外 | `.claude/hooks/` を触れる手番（改善レーンの次の束 ・設計卓の指定）で「2026-07-20〜2026-11-17 は一括 deny。2026-11-18 から本フックが登録済み」へ直す | 2026-11-19 ・未着手 ・**高**（失効した現在形。レビュー 高-3） |
| 2 `e2e-create-combo-format-only-diff` | 本報告 §6.2 | m37-03 の `createCombo` は `postCombo` と書式（末尾のカンマ ・改行）だけ違う。空白を畳んだハッシュの規則では別の組なので寄せていない | 寄せるなら次にその spec を触るとき（振る舞いは同じ）。ハッシュの前に末尾のカンマも畳む規則にするかは任意 | 2026-11-19 ・未着手 ・低 |
| 3 `mcp-deny-wording-playbook-2` | 本報告 §3（投入プロンプトの指定） | playbook の 2 か所（`playbook-change-and-design-docs.md:176` ・`playbook-writing-instructions.md:1681`）の「`mcp__*` は引き続き／今も deny」は本束で直していない | 設計卓の次の playbook の改訂（`mcp-deny-wording-followers` の残り） | 2026-11-19 ・待ち |
| 4 `settings-branch-protection-note-apply` | 本報告 §4 | ~~settings の注記の差分は作っただけ~~ **開発者の指示で当てた（2026-11-19）** | — | 2026-11-19 ・**解消**（原稿としては不要） |
| 5 `e2e-seed-ryu-helpers-three` | 本報告 §6 ・レビュー 低-3 | seed の ryu を引くヘルパが `support/setup-link.ts`（`setplay-api.ts` が再 export）・`support/combo-api.ts` ・`support/character.ts`（`characterIdOf`）に分かれた。エラー文の違いを保つための分割 | 統合するならエラー文を揃えてよいかを決めてから（振る舞いの変更になる） | 2026-11-19 ・未着手 ・低 |

---

## 10. レビュー

独立したレビュー（エージェント `tacpendium-reviewer`。読み取りだけ）を 1 回通した＝[20261119-improvement-lane-bundle-11-review.md](20261119-improvement-lane-bundle-11-review.md)（対象 `29f6d64..aad8a75`）。**高 3 ・中 1 ・低 3。すべて採用（「高」の不採用 0）。**

| 指摘 | 判断 | 直したこと |
|---|---|---|
| 高-1 settings 差分案の「プラットフォームの制限(claude/ 以外へ push できない)」が `remote-ops.md` V-2 の実測と食い違う | 採用 | 括弧の中を「既定ブランチ main への push の遮断。claude/ への限定はプラットフォームではなく本 allow の単一形と pre-push-guard.sh が担う＝remote-ops.md V-2」へ。§4 の置き換え文 ・差分を直し、当てた一時コピーで `jq empty` を回し直した（OK） |
| 高-2 `m23-05` のコメントが消えた「m23-04 spec の createCombo」を指す | 採用 | 「`support/combo-api.ts` の createMidScreenDraftCombo(isDraft: true。旧 m23-04 の createCombo)」へ |
| 高-3 `mcp-allowlist-guard.sh:6-8` ・playbook 2 か所の失効（範囲外・原稿済み） | 採用（優先度の補正） | §9 の原稿 1 を「高」に上げた（受理で低優先に埋もれさせない）。playbook は原稿 3 のまま（設計卓の手番） |
| 中-1 `PhysicalInputProvider.tsx` の「export の名前を変えない」と 4 名を外したことが食い違う | 採用 | 「本ファイルのパスは変えない。export は外から使われる名前だけを置く＝改善レーン 束 11 で未使用の 4 名を外した」へ |
| 低-1 `check-code-doc-refs.sh` 冒頭の「下の BASELINE の注記」の指す先に中身が無い | 採用 | 「下の減少時の出力」へ |
| 低-2 `deny-rules-inventory.md` の冒頭の件数と表 #9 の見せ方 | 採用 | 冒頭を「★75 件（2026-11-18 現在…下の表と件数は 2026-11-06 の 69 件のまま）」から始め、表 #9 の番号とルールに取り消し線（#12 ・#27–28 の慣例） |
| 低-3 seed の ryu を引くヘルパが 3 つに分かれた | 採用（申し送り） | §9 の原稿 5 |

取り込みの後に回したもの＝`check-*.sh` 全数（`check-artifact-integrity.sh` を最初に。結果は §7.3 と同じ）・`check-code-doc-refs.sh --self-test`（合格）・`tsc` ・`typecheck:e2e` ・`lint`（EXIT=0）。取り込みはコメント ・文書 ・差分案だけでコードの振る舞いは変えていないため、`make e2e` は回し直していない（§7.2 の 649 passed は取り込み前の `ebea37a`）。
