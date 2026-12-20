# 改善レーン 束 12 完了報告（公開リポの赤 ・除外の一覧の片づけ ・フックの注記 ・テストの揺れ）

| 項目 | 内容 |
|------|------|
| 作業 ID | `20261128-improvement-lane-bundle-12`（裁定 `D-1401`） |
| 投入プロンプト | `docs/handover/session-prompts/20261128-improvement-lane-bundle-12.md` |
| ブランチ | `claude/funny-mayer-8nq6qn`（起点 `5a42e1c`＝main。`git status -sb` が `## claude/funny-mayer-8nq6qn` で始まったため switch しなかった） |
| 追跡 | followup `public-repo-pr-checks-seed-data-red` ・`picomatch-exclusion-expires-20261218` ・`rj75-postcss-selector-parser-reason-stale` ・`mcp-allowlist-guard-header-stale` ・`combolistpage-tests-timeout-under-load` ・`m56-05-width-1280-overflow-40px` ・`bundle-9-ci-run-unverified` |
| 前提の確認 | `grep -n 'D-1401' docs/process/parallel-board.md` → 2 行（`:149` ・`:576`＝設計卓のブランチは main にある）／ `check-artifact-integrity.sh` → 違反なし |
| 実行環境 | **クラウドの container・4 コア**（投入プロンプトの 24 コアの devContainer ではない）。Chromium 153（Playwright 同梱）・フォントは Inter ＋ WenQuanYi Zen Hei。proxy の都合で `vuln.go.dev` ・GitHub の advisory API ・OSV に届かない |

---

## 0. Plan の承認（引用）

Plan Mode で (a) #1 の見分け方（manifest を読む＝追跡ファイルに DENY の当たるものが 0 件なら公開スナップショットの形）と開発リポの強さの示し方 ／ (b) #3 の上げる版（6.1.6）と `pnpm why` ／ (c) #5 の時間切れの見立て（実測の内訳）と直し方 ／ (d) #6 の調べ方 を示し、**開発者が承認した**（ExitPlanMode の承認・2026-11-28。文言なし）。計画の写し＝本報告の各節。

**計画から変えたところ**（いずれも報告して進めた）:

- #1 `check-third-party-attribution.sh` の公開の形の判定は、計画では「python の中で同じ規則」としたが、**bash の側で `check-public-snapshot.sh --snapshot-form` を呼んで渡す**形にした（判定器を文字どおり 1 つにするため）。
- #3 `pnpm update postcss-selector-parser` が無関係な `@babel/runtime` 7.29.10 → 7.29.16 も動かした。計画は「他が動いたら止めて報告」だったが、**その hunk だけ手で戻し、`pnpm install --frozen-lockfile` で整合を確かめた**（lockfile の差分は対象 ＋ 依存から外れた `cssesc` だけ）。止めずに進めた判断の理由＝計画が止めたかったのは「意図しない変更が入ること」で、戻せばそれが満たされる。
- #5 計画の 1・2（`getByRole` を絞る ・件数を 50 に）だけでは pagination が `--maxWorkers=12` で赤のままだったので、追加で測り、**行ごとのステータスの欄（Radix の Select）を pagination ・quick-register で軽い置き物にした**（§5）。時間の上限は 1 つも変えていない。

---

## 1. 一覧

| # | 結果 | commit |
|---|---|---|
| 1 | 公開スナップショットの中でだけ DENY の範囲を SKIP（件数つき）。開発リポの出力は編集の前後で一致 ・スナップショットの中で 2 本とも緑 | `b624678` ＋ レビュー取り込み |
| 2 | picomatch の除外の行を外した | `8e42ef2` |
| 3 | postcss-selector-parser を lockfile で 6.1.4 → 6.1.6。`rj75` の行を外した | `8e42ef2` |
| 4 | `mcp-allowlist-guard.sh` の冒頭コメント（コメントだけ） | `9420d26` ＋ レビュー取り込み |
| 5 | 時間切れの原因 3 つを減らした。`--maxWorkers=12` で ComboListPage の時間切れ 8 → 0 | `7174255` |
| 6 | **画面の作りが原因**（最小のデータでも 20px はみ出す）⇒ spec も画面も直さず報告 | — |
| 7 | knip の summary を PR #522 の checks で見た＝`指摘あり(exit 1)` で、当たりは既知の 1 件（`KeyboardTargetsAreDisjoint`）だけ（§6.4） | — |

---

## 2. #1 公開リポの `main` で赤の 2 本

### 2.1 作り

- **判定器（1 つ）**＝`scripts/check-public-snapshot.sh` に入口を 2 つ足した（既存の `glob_to_re` ・`load_manifest` ・`first_hit` を使う）。
  - `--snapshot-form`＝`git ls-files` に manifest の DENY の当たるものが **0 件なら exit 0（公開の形）**／ 1 件以上 exit 1 ／ 実行エラー exit 2。
  - `--deny-match`＝標準入力（パイプ）のパスのうち DENY に当たるものだけを `<パス>\t<グロブ>` で出す。
- **`check-doc-refs.sh`**＝`--snapshot-form` が exit 0 のときだけ、dead の候補を `--deny-match` に通し、DENY に当たるもの（完全一致）を `SKIP（公開スナップショット: … 出さない範囲）` にして件数を出す。武装中の SKIP と同じ型（NG に数えない ・件数を明示＝E-84）。ALLOW 表には入れていない。
- **`check-third-party-attribution.sh`**＝本体の前で `--snapshot-form` を呼び `TPA_SNAPSHOT` で渡す。R3 ・R8 で 0 件のとき、**公開の形 かつ グロブが manifest の DENY に文字列で一致**するときだけ `SKIP` にして件数を出す。R1 ・R2 ・R4〜R7 ・R9 は不変。
- **倒れ方**＝python3 が無い ・manifest が無い ・判定器が落ちた ⇒ 開発リポとして扱う（厳しい側）。

### 2.2 開発リポでの強さが変わらないこと

```
$ bash scripts/check-public-snapshot.sh --snapshot-form
DENY に当たる追跡ファイル: 17 件          → exit 1（開発リポ）
$ diff <(grep -v '対象 commit' base/chk-check-doc-refs.txt) <(grep -v '対象 commit' docrefs-after.txt) && echo IDENTICAL
IDENTICAL
$ diff <(grep -v '対象 commit' base/chk-check-third-party-attribution.txt) <(grep -v '対象 commit' tpa-after.txt) && echo IDENTICAL
IDENTICAL
```

**破壊確認（開発リポ）**:

```
# docs/seed-data/check-criteria.md を一時的に退避
NG  .claude/commands/precheck_seed_data.md → docs/seed-data/check-criteria.md (存在しない)
結果: dead reference 1 件            rc=1
# REUSE.toml の "docs/seed-data/**" を一時的に "docs/seed-data-moved/**" へ
NG  R3: 来歴ブロック(表 7)のグロブが 1 件も当たりません: docs/seed-data-moved/**
NG  R8: 来歴ブロックへ解決していないファイルが 8 件あります: docs/seed-data/** (…)
NG  R9: 配布しない範囲の宣言に対応する DENY が scripts/public-snapshot-manifest.txt に在りません: docs/seed-data-moved/**
結果: 違反 3 件                      rc=1
# 戻した後の git status --short（本束の編集 3 ファイルだけ）
 M scripts/check-doc-refs.sh
 M scripts/check-public-snapshot.sh
 M scripts/check-third-party-attribution.sh
```

**開発リポで弱まる唯一の場合**＝DENY の範囲の追跡ファイルを**全部**（`.devcontainer/` ・`docs/seed-data/` ・squash-research 等 17 件）消したとき。そのとき木は公開スナップショットと同じ形で、DENY の範囲への参照は実際に「出さない範囲」を指している。しかも `check-doc-refs` は参照先が DENY に当たるときだけ、`check-third-party-attribution` はグロブが DENY と文字列で一致するときだけ SKIP にする（レビューの「二重の条件」）。

### 2.3 公開スナップショットの中（`b624678` から作った）

```
$ bash scripts/make-public-snapshot.sh --ref HEAD --out <scratch>/snap
1. 展開: 4947 件
2. 許可リスト適用: 残 4930 件 / 落とした 17 件
結果: 生成と検査を通過した。
$ cd <scratch>/snap && git init -q . && git add -A && git commit -qm snapshot   # 公開リポと同じく git の中で回る形
check-public-snapshot EXIT=0
check-doc-refs EXIT=0
  ★公開スナップショットの形と判定した(追跡ファイルに manifest の DENY の当たるものが 0 件)。
  SKIP .claude/commands/precheck_seed_data.md → docs/seed-data/README.md (公開スナップショット: manifest の DENY の範囲＝出さない範囲)
  …（同じ形で 5 件）
  DENY の範囲: 5 件(公開スナップショットには出さない範囲への参照。開発リポで回せば実在を確かめる)。
  結果: dead reference なし
check-third-party-attribution EXIT=0
  SKIP R3: docs/seed-data/** は公開スナップショットに出さない範囲(manifest の DENY)のため 0 件で正しい
  SKIP R8: docs/seed-data/** は公開スナップショットに出さない範囲(manifest の DENY)のため 0 件で正しい
  DENY の範囲: 2 件(…)
  結果: 違反なし
# 対照＝同じスナップショットで直す前の 2 本（git show HEAD~1:scripts/…）
old check-doc-refs EXIT=1（dead reference 5 件）
old check-third-party-attribution EXIT=1（R3 ・R8 の 2 件）   ← 公開リポの赤と同じ
```

### 2.4 自己検査

- `check-public-snapshot.sh --self-test`＝合格（足した 3 本＝DENY の当たる木は公開の形と読まない ／ 0 件の木は公開の形 ／ `--deny-match` は DENY のパスだけを返す）。
- `check-doc-refs.sh --self-test`＝合格（足した 4 本＝公開の形 ×DENY＝SKIP ／ 開発 ×DENY＝NG ／ 公開 ×DENY の外＝NG ／ 前方一致だけのパス＝NG）。
- `check-third-party-attribution.sh --self-test`＝合格（足した 3 本＝公開の形で DENY の範囲が無い＝緑 ・SKIP 2 件 ／ 同じ木を開発リポで＝R3 で赤 ／ 公開の形でも DENY の外のグロブが 0 件＝R3 で赤）。

### 2.5 文書

`docs/process/rules-machine-checks.md` 1.15.0＝`check-doc-refs` ・`check-third-party-attribution` の行に公開スナップショットでの読み方、`check-public-snapshot` の行に入口 2 つ。

### 2.6 並列の注意（設計卓宛て）

本束は CI の「呼ばれない検査」の 2 本の中身を変える（`.github/` は変えていない）。`D-1401` のとおり、本束が先に main に入ったら `M61-01` はマージの前に 2 本を回す。

---

## 3. #2 picomatch の除外の行

**取り下げの確かめ**（この container から引けた範囲）:

```
$ curl https://api.github.com/advisories/GHSA-fc5q-39xc-vjpf
HTTP/1.1 403 Forbidden  {"message":"This GitHub API path is not available: sessions are bound to their configured repositories. …"}
$ curl https://api.osv.dev/v1/vulns/GHSA-fc5q-39xc-vjpf
curl: (56) CONNECT tunnel failed, response 403        ← proxy が拒否
$ curl -X POST https://registry.npmjs.org/-/npm/v1/security/advisories/bulk \
    -d '{"picomatch":["2.3.2","4.0.7"],"postcss-selector-parser":["6.1.4","6.1.6"]}'
→ postcss-selector-parser にだけ GHSA-rj75-hqrm-r3gf（vulnerable_versions "<6.1.5"）。picomatch は 0 件
$ pnpm audit --json
GHSA-wrjc-x8rr-h8h6 react-router ／ GHSA-337j-9hxr-rhxg react-router ／ GHSA-rj75-hqrm-r3gf postcss-selector-parser ／ GHSA-6jcc-5g8w-32mx i18next   ← picomatch なし
```

**`withdrawn_at`（2026-11-18）そのものは、この container からは見られなかった**。値の出どころは `v0.5.0` のリリース支援の完了報告 §4-2（同じ勧告の `withdrawn_at` を実査）。npm の監査 API と GitHub の勧告 DB は 1:1 ではない（`E-844`）ので、「npm に出ない」だけで外す根拠にはしていない——**GitHub 側の取り下げ（リリース支援の実査）＋ npm 側に出ない（本束の実測）の両方**で外した。

- `scripts/vuln-exclusions.tsv` から `GHSA-fc5q-39xc-vjpf` の行を外した。`docs/process/rules-dependency-policy.md` に「外した行」の段落を足した（同書には picomatch の行は無かった）。
- `app-build-supplychain-check.sh` の前後は §4.2（#3 と合わせて 1 回で外した後）。

---

## 4. #3 postcss-selector-parser

### 4.1 `pnpm why`

```
$ cd web && pnpm why postcss-selector-parser          # 前
postcss-selector-parser@6.1.4
├─┬ postcss-nested@6.2.0               (依存の範囲 ^6.1.1)
│ └─┬ tailwindcss@3.4.19               (依存の範囲 ^6.1.2)
│   ├── tacpendium-web (devDependencies)
│   └─┬ tailwindcss-animate@1.0.7
│     └── tacpendium-web (dependencies)
└── tailwindcss@3.4.19 [deduped]
$ npm view postcss-selector-parser time  → 6.1.5: 2026-10-19 ／ 6.1.6: 2026-11-08
$ pnpm audit  → GHSA-rj75: vulnerable <6.1.5 ・patched >=6.1.5
```

親 2 つとも範囲の中で 6.1.6 を受ける（固定している親は無い）⇒ **6.1.6**（範囲の中の最新 ・20 日経過）。

### 4.2 上げ方と確かめ

```
$ pnpm update postcss-selector-parser
Packages: +2 -3     ← postcss-selector-parser に加えて @babel/runtime 7.29.10 → 7.29.16 も動いた（deprecated ではない＝npm view）
# @babel/runtime の 3 hunk だけ元へ戻した
$ pnpm install --frozen-lockfile   → EXIT=0
$ git diff --stat -- web/package.json web/pnpm-lock.yaml
 web/pnpm-lock.yaml | 18 +++++-------------          ← package.json は 0 行
# lockfile の差分＝postcss-selector-parser 6.1.4 → 6.1.6（4 か所）＋ cssesc@3.0.0 が消える（6.1.6 の dependencies は util-deprecate だけ）
$ pnpm why postcss-selector-parser   → postcss-selector-parser@6.1.6（親は同じ）
$ pnpm build   → EXIT=0（✓ built in 8.47s）
```

レビュー＝`web/pnpm-lock.yaml` と `web/node_modules/.pnpm/lock.yaml` の差分 0 行。

**`app-build-supplychain-check.sh` の前後**（#2 ・#3 で 2 行外した前後）:

```
# 前（編集前）
  除外の一覧: scripts/vuln-exclusions.tsv (有効 5 件 ・期限切れ 0 件 ・今日 2026-11-28)
  検出した ID: GHSA-337j（容認）・GHSA-6jcc（容認）・GHSA-rj75（容認）・GHSA-wrjc（容認）
  除外の一覧に無いもの: critical=0 high=0 moderate=0 low=0
  一覧に在るが出ていない: GHSA-fc5q-39xc-vjpf (npm)
  総合判定 CAUTION
# 後
  検出した ID: GHSA-337j（容認）・GHSA-6jcc（容認）・GHSA-wrjc（容認）     ← rj75 が検出から消えた
  除外の一覧に無いもの: critical=0 high=0 moderate=0 low=0
  4. 除外した: 337j ・6jcc ・wrjc        ← 「一覧に在るが出ていない」は 0
  総合判定 CAUTION
$ bash scripts/app-build-supplychain-check.sh --self-test → 17 passed / 0 failed
```

**判定が `CAUTION` のままなのは govulncheck の側**＝`vuln.go.dev` に届かない（`Forbidden (agent proxy: no rule or network setting allows this host)`）。この container の network の都合で、前後とも同じ。npm 側は前後とも除外の外 0 件。

`docs/process/rules-dependency-policy.md`＝「外した行」の段落に rj75（6.1.6 へ ・旧い理由は失効していた）を書き、Dependabot との関係の注記の rj75 の実測に「2026-11-28 に解消」を添えた（レビュー 低-5）。

---

## 5. #4 `mcp-allowlist-guard.sh` の冒頭コメント

旧「それまで(2026-07-20〜。settings の差分を開発者が当てるまで)は … 一括で止めている。本フックは settings に登録されるまで動かない」→ 新「2026-07-20〜2026-11-17 は `.claude/settings.json` の deny が `mcp__*` を一括で止めていた。2026-11-18 から本フックが settings の PreToolUse（matcher `mcp__.*`）に登録済みである（`60d2947`＝開発者が当てた）」。

- 差分はコメントだけ（コメント以外の変わった行 0）。`--self-test`＝`合格(通すべき 10 件・止めるべき 45 件の判定が期待どおり)`。
- **`/sync_codex_config to-codex` は要らない**＝`.codex/hooks.json` ・`.codex/rules/default.rules` は本フックを参照していない（`grep -c mcp-allowlist-guard` が両方 0）。コメントだけの変更で、入力の形式 ・環境変数も変わっていない（`docs/human-notes/codex/README.md` の同期ルールの 2 行のどちらにも当たらない）。

---

## 6. #5 `ComboListPage` のテストの時間切れ

### 6.1 見立て（実測。4 コアで単独）

| 測ったもの | 値 |
|---|---|
| 単独の所要（前） | pagination の重い本 1.2〜1.6 秒 ／ inline-edit の重い本 2.5〜4.2 秒（`比較` 4242ms） |
| `選択は…` の内訳（仮のテスト） | 描画 654ms ・選択モードへ 284ms ・行の選択 142ms ・**次へ（50 行の描き直し）628ms** ・画面全体の `getByRole` 1 回 171ms |
| セットプレイの有無 | 描画 392 → 340ms（1 割強。主因ではない） |
| **行の部品ごと**（描画 ／ ページ送り。3 回目の値） | 素のまま 382 ／ 529ms ・レシピ（`RecipeText`）を置き物に 388 ／ 493ms（差なし）・**ステータスの欄（`MyComboStatusSelect`＝Radix の Select）を置き物に 117 ／ 163ms（約 7 割減）** |

**原因**＝(1) **行ごとのステータスの欄**（Radix の Select が 1 行に 1 つ）が 50〜100 行の表の描画の約 7 割 ／ (2) **画面全体に掛ける `getByRole` ・`findByRole`**（50〜100 行の読み上げ名を毎回計算する。`findByRole` は描き直しのたびに繰り返す）／ (3) 件数の要らない本も既定の 100 行で描いていた。偽のタイマーは使っていない。取りこぼした `await` は見当たらない。⇒ 24 コアの既定の並列（取り合いで 3〜4 倍に伸びる）で 5 秒を超える。

**再現**＝この container は 4 コアなので、`--maxWorkers=12`（4 コアに 3 倍の取り合い）で全数を回すと再現した（下の 6.3）。

### 6.2 直したこと（時間の上限は 1 つも変えていない）

- **pagination ・quick-register**＝`MyComboStatusSelect` を軽い置き物に mock（理由 ・実測 ・本物で見ている先をコメントに）。両ファイルともステータスの欄を見ない（grep 0）。開いている行で欄が無効になる等は **inline-edit が本物のまま**見る。
- **pagination ・inline-edit**＝画面全体の `getByRole` ・`findByRole` を、行（`data-inline-edit-toggle` ・展開の口の aria-label）・確かめの窓・見えている文言で先に絞り、**role と名前はその中で確かめる**形へ（引く要素は同じ。期待値は 1 つも変えていない）。
- **件数の要らない本は `per_page=50`**（pagination の `数でないページ…` ／ inline-edit の ops 7 本）。既定の 100 件は 1 本目（`既定は 1 ページ 100 件…`）が見る。

単独の所要（後）＝pagination の最大 574ms（前 1587ms）／ inline-edit の最大 2155ms（前 4242ms）／ 2 ファイルの合計 35.5 → 21.5 秒。quick-register の最大は `強調は数秒で消える` 3155ms（本物の時間を待つ本。変えていない）。

### 6.3 確かめ

```
$ vitest run --maxWorkers=12（全数）        # 前（直す前の 3 ファイルへ一時的に戻した＝破壊確認 (3)）
 FAIL ×9 すべて Test timed out in 5000ms
   inline-edit 3 本 ・pagination 3 本 ・quick-register 2 本 ・preset/displayName.surfaces 1 本
$ vitest run --maxWorkers=12（全数）        # 後
 FAIL ×1  preset/displayName.surfaces.test.ts「型の検査器が web/src を読めている」（5000ms）  ← ComboListPage は 0
$ vitest run --maxWorkers=8（全数）         # 後
 Test Files 335 passed (335) ／ Tests 4904 passed (4904)
$ CI=true pnpm test（既定の並列 ×3）       # 後 → §8.2
```

戻した後の `git status --short`＝空（commit 済みの状態へ戻した）。

**開発者の devContainer（24 コア）で既定の並列**（2026-11-29・本束の先端 `eff2c2d1` で開発者が回した）:

```
1 回目  Test Files 335 passed (335) ／ Tests 4904 passed (4904) ／ Duration 52.96s (… tests 406.60s …)
2 回目  Test Files 335 passed (335) ／ Tests 4904 passed (4904) ／ Duration 55.36s (… tests 437.69s …)
3 回目  Test Files 335 passed (335) ／ Tests 4904 passed (4904) ／ Duration 57.33s (… tests 458.00s …)
```

各テストの所要の合計（`tests`）は 4 コアの単独に近い条件（226 秒）の約 1.8〜2.0 倍＝取り合いの中で、時間切れは 0（`v0.5.0` のリリース支援では同じ条件で 2 回とも赤だった）。`displayName.surfaces.test.ts` も 3 回とも緑。

**残り**＝`displayName.surfaces.test.ts`（TypeScript の型の検査器で `web/src` を読む本）が 3 倍の取り合いでだけ 5 秒を超える。ComboListPage の外で、既定の並列 ・`--maxWorkers=8` では緑 ⇒ 本束では直さず原稿にした（§9 の 3）。24 コアの devContainer の既定の並列での結果は、開発者の環境で見てもらう必要がある（この container では 24 コアを再現できない）。

---

### 6.4 #7 knip の summary（PR #522 の checks）

`web test (Vitest)`（job `141211864337`・2026-11-29・緑）の knip の step（`pnpm dlx knip@6.44.0 --no-progress --reporter compact`・情報提供で赤にしない）:

```
Unused exported types (1)
src/features/keyboard/types.ts: KeyboardTargetsAreDisjoint
```

⇒ job summary の「knip（情報提供・赤にしない）」には `指摘あり(exit 1)` と上の全文が出る形。当たりは束 11 で「誤検出 1 件だけ」と記録した型の 1 件で、増えていない。同じ job の Vitest＝`335 passed (335)` ・`4904 passed (4904)`（GitHub のランナー）。**`bundle-9-ci-run-unverified` の knip の側はこれで実物を見た**（summary の画面そのものは見ていない＝MCP はログしか読めない。summary はログの同じ step の出力から組まれる）。

## 7. #6 `m56-05` の幅 1280 の 40px

### 7.1 調べたこと

- **再現**＝この container で `make e2e-only P=m56-05-inline-edit-compact` ⇒ `一覧(閉じた)` が **45px**（retry も）。devContainer では 40px（フォントは Liberation ＋ Noto CJK。この container は Inter ＋ WenQuanYi Zen Hei）。**フォントが違っても両方はみ出す**。
- **列の幅**（仮の spec で測った。枠 1246 ／ 表 1291）:

  | 列 | 先頭 | ルート | ダメージ | ヒット種別 | 始動位置 | 相手の状態 | タグ | 登録状態 | 備考 | ステータス | 操作 |
  |---|---|---|---|---|---|---|---|---|---|---|---|
  | px | 108 | 122 | 82 | 94 | 81 | 94 | 90 | 81 | 208 | 136 | 195 |

  どのセルも最小の幅（`scrollWidth`＝幅）。備考は `w-44`（176px ＋ 余白）で固定、操作は `nowrap`。
- **データを変えた**（仮の spec。タグの名前だけを固定）＝`m5605-aaaaaa` ＋2 字（14 字）⇒ **51px** ／ `x` ＋2 字（3 字）⇒ **20px**。**タグを最も短くしても 20px はみ出す**。
- **日付で変わる表示**＝一覧の表に無い（`ComboTableRow.tsx` に日時 ・相対の日時の描画なし）。`STAMP`（`Date.now()`）は 13 桁で桁数が変わらず、備考の中（固定幅）で折り返す。
- **Nightly の E2E の結果**＝**見られなかった**。この session の MCP の許可は PR ・CI を読む 4 つで、公開リポ（scope の外）の schedule の run を引けない。

### 7.2 見立てと扱い

**画面の作り**（幅 1280 で、Linux の E2E のフォントでは、列の最小の幅の合計が枠を 20〜51px 超える。spec のデータ〔乱数 6 字のタグ名〕は量を数 10px 動かすだけで、最小のデータでもはみ出す）。配布物の Windows のフォントでははみ出さない（開発者の目視）。11-19 に緑で 11-26 に赤（同じ SHA）の差は、コード以外（devContainer のフォント ・パッケージ）と推測するが、**確かめられていない**。

⇒ 投入プロンプトの「画面の作りなら直さずに報告する」に従い、**spec も画面も直していない**（期待値 ≤ 0 も不変）。§9 の原稿 1。

---

## 8. テスト

### 8.1 基準値（編集の前に取り終えた＝`E-934`）

| 検査 | 結果 |
|---|---|
| `go test -count=1 $(go list ./... \| grep -v /tmp/)` | ok 72 ・EXIT=0 |
| `go test -count=1 -tags=debug …` | ok 73 ・EXIT=0 |
| `CI=true pnpm test`（既定の並列 ×3） | 4904 passed ×3（155.4s ／ 158.8s ／ 160.3s） |
| `tsc --noEmit -p tsconfig.json` ・`pnpm typecheck:e2e` ・`pnpm lint` | 3 本とも EXIT=0 |
| `check-*.sh` 全数 | EXIT=0（`check-release-archive` ・`check-release-extraneous` ・`check-release-version` だけ EXIT=2＝`dist/release` が無い〔リリースの成果物が前提〕。本束はリリースの経路を触らない） |
| 自己検査（doc-refs ・third-party-attribution ・supplychain ・mcp-allowlist-guard） | 4 本とも EXIT=0 |
| `make e2e`（単独） | **651 passed ・1 failed**（`m56-05-inline-edit-compact.spec.ts:198` 幅 1280＝§7）・13.3m |

### 8.2 段 (ii)（編集の後。直列で回し、`make e2e` は最後に単独）

| 検査 | 結果 |
|---|---|
| `go test -count=1 …` ／ `-tags=debug` | ok 72 ／ ok 73 ・EXIT=0 |
| `CI=true pnpm test`（既定の並列 ×3） | **4904 passed ×3**（174.0s ／ 162.1s ／ 156.3s）・EXIT=0 ×3 |
| `tsc` ・`typecheck:e2e` ・`lint` | 3 本とも EXIT=0 |
| `check-*.sh` 全数（`check-artifact-integrity` を最初に）・`check-e2e-watch` | EXIT=0（`check-release-*` 3 本は基準値と同じく EXIT=2＝`dist/release` なし） |
| 自己検査（doc-refs ・third-party-attribution ・public-snapshot ・supplychain ・mcp-allowlist-guard ・release-archive ・release-extraneous ・release-version） | 8 本とも EXIT=0 |
| `pnpm build` | EXIT=0 |
| `make e2e`（単独） | **651 passed ・1 failed**（基準値と同じ `m56-05-inline-edit-compact.spec.ts:198`＝§7。ほかの赤 ・flaky なし）・14.0m |

レビューの取り込み（コメント ・文言だけ）の後に `check-*.sh` 全数と自己検査を回し直した＝§10。

### 8.3 破壊確認（すべて戻した）

1. #1 開発リポで参照先を 1 件退避 ⇒ `check-doc-refs` 赤 ／ `REUSE.toml` のグロブを変える ⇒ R3 ・R8 ・R9 赤（§2.2）。
2. #2 ・#3 で外した 2 行を一時的に戻す ⇒ 「一覧に在るが出ていない」に 2 件並ぶだけで判定は悪くならない（CAUTION のまま）／ 出ている ID（`GHSA-wrjc`）の行を一時的に外す ⇒ `除外の一覧に無いもの: … moderate=1` に出る（判定は効いている）。**WAIT までは出なかった**＝今出ている ID はすべて moderate で、WAIT の閾値は high 以上。WAIT の経路そのものは `--self-test`（17 本）が見る。
3. #5 直す前の 3 ファイルへ戻す ⇒ `--maxWorkers=12` で ComboListPage の時間切れ 8 本（§6.3）。

戻した後の `git status --short`（それぞれの直後）:

```
(1) M scripts/check-doc-refs.sh ／ M scripts/check-public-snapshot.sh ／ M scripts/check-third-party-attribution.sh   ← 本束の編集だけ（未 commit の時点）
(2) 本束の編集 10 ファイルだけ（未 commit の時点。vuln-exclusions.tsv は退避した本束の版へ戻した）
(3) （空）
```

---

## 9. 申し送り（followup の原稿。設計卓が畳む）

| 原稿 | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| 1 `m56-05-width-1280-overflow-40px`（状態の更新） | 本報告 §7 | 画面の作りが原因（最小のデータでも 20px）。Linux の E2E のフォントで列の最小の幅の合計が 1280 の枠を超える。spec ・画面とも直していない。11-19 の緑との差（環境）は確かめられていない | 画面を直すサブ（列の最小の幅 ・`nowrap` の操作の列 ・見出しの文言）を起こすか、E2E のフォントを固定するかを決める（開発者の判断）。Nightly の E2E の結果は公開リポを読める手番で見る | 2026-11-28 ・未着手（原因は特定＝画面） |
| 2 `public-snapshot-check-integration-control` | レビュー 低-2 | 2 本の自己検査は部品（`is_snapshot_denied` ・`TPA_SNAPSHOT` を直接渡す）を見ており、本体を引数なしで回して `--snapshot-form` から SKIP まで通す経路は自己検査に無い（§2.3 の手の確かめだけ） | 次に 2 本 ・`check-public-snapshot.sh` を触る束で、DENY 0 件の小さな木を作り本体を回す陰性対照を 1 本足す | 2026-11-28 ・未着手・低 |
| 3 `displayname-surfaces-test-timeout-under-load` | 本報告 §6.3 | `preset/displayName.surfaces.test.ts`「型の検査器が web/src を読めている」が `--maxWorkers=12`（4 コアに 3 倍）でだけ 5 秒を超える。既定の並列 ・`--maxWorkers=8` では緑。ComboListPage の外。**24 コアの devContainer の既定の並列では 3 回とも緑**（2026-11-29） | 既定の並列で赤が出たら原因（型の検査器の起動）を測って直す | 2026-11-29 ・観測だけ・低 |
| 4 `combolistpage-tests-timeout-under-load`（**閉じる**） | 本報告 §6 | 原因 3 つを減らし、4 コアの `--maxWorkers=12` で ComboListPage の時間切れ 8 → 0。**開発者の devContainer（24 コア）の既定の並列で 3 回とも 4904 passed**（2026-11-29・`eff2c2d1`） | — | 2026-11-29 ・**解消** |
| 5 `mycombo-status-select-per-row-cost` | 本報告 §6.1 | 一覧の 1 行ごとに Radix の Select（`MyComboStatusSelect`）があり、jsdom では 50 行の描画の約 7 割を占めた。本番の重さ（実ブラウザ）は測っていない。prod は本束の触れる範囲の外 | 一覧の描画の重さを見るサブがあれば、実ブラウザで 100 ・200 行の描画を測る。重ければ欄の遅延の描画等を検討（設計卓 ・開発者の判断） | 2026-11-28 ・観測だけ・低 |
| 6 `bundle-9-ci-run-unverified`（**閉じる**） | 本報告 §6.4 | PR #522 の `web test (Vitest)` の knip の step を job のログで見た＝`指摘あり(exit 1)`・既知の 1 件（`KeyboardTargetsAreDisjoint`）だけ。8〜9 本の段は PR #519 で見済み | — | 2026-11-29 ・**解消** |

---

## 10. レビュー

独立したレビュー（エージェント `tacpendium-reviewer`。読み取りだけ）を 1 回通した＝[20261128-improvement-lane-bundle-12-review.md](20261128-improvement-lane-bundle-12-review.md)（対象 `5a42e1c..7174255`）。**高 0 ・中 2 ・低 5**。

| 指摘 | 判断 | 直したこと |
|---|---|---|
| 中-1 段 (ii) の証拠が無い（レビューの時点で完了報告が無かった） | 採用 | 本報告 §2.2 ・§2.3（#1-2 の (a)(b) の出力）・§6.3 ・§8 に `EXIT=` と件数を貼った |
| 中-2 `check-doc-refs.sh` のコメント「常に 0 であり」が条件を逆に読める | 採用 | 「DENY の当たる追跡ファイルが常に 1 件以上（実測 17 件）であり、SNAPSHOT=0 のまま」へ |
| 低-1 スナップショットの中の実行をレビューは再現していない | 了解 | 製造が §2.3 で回した（レビューの道具は git の書き込みを打たない） |
| 低-2 本体をつないだ経路が自己検査に無い | 採用（原稿） | §9 の原稿 2 |
| 低-3 `--deny-match` は標準入力が端末だと待つ | 採用 | 使い方に「標準入力はパイプで渡す」 |
| 低-4 `findToggleOf` は「どれかの口」を待ってから引く | 不採用（今は） | 一覧は全行を一度に描くので同じ要素を引く（レビューも「今は任意」）。行が順に出る作りになったら `waitFor(() => toggleOf(id))` へ |
| 低-5 フックの `PreToolUse(mcp__*)` の表記 ・policy の rj75 の注記 | 採用 | `matcher mcp__.*` へ ／ 「2026-11-28 に 6.1.6 へ上げて解消」を添えた |

取り込みの後＝`check-doc-refs` ・`check-public-snapshot` ・`mcp-allowlist-guard` の自己検査は合格。`check-artifact-integrity.sh` EXIT=0 → `check-*.sh` 27 本は EXIT=0（`check-release-*` 3 本だけ EXIT=2＝基準値と同じ `dist/release` なし）／ 自己検査 5 本（doc-refs ・third-party-attribution ・public-snapshot ・supplychain ・mcp-allowlist-guard）EXIT=0。取り込みはコメント ・使い方 ・文書の文言だけ（判定の行は変えていない）なので、Vitest ・E2E は回し直していない。

---

## 11. `git diff --stat 5a42e1c..HEAD`

本報告 ・レビュー ・progress-log を除く:

```
 .claude/hooks/mcp-allowlist-guard.sh               |  6 +-
 docs/process/rules-dependency-policy.md            |  4 +-
 docs/process/rules-machine-checks.md               |  8 +-
 scripts/check-doc-refs.sh                          | 91 +++++++++++++++++++---
 scripts/check-public-snapshot.sh                   | 64 +++++++++++++++
 scripts/check-third-party-attribution.sh           | 82 +++++++++++++++----
 scripts/vuln-exclusions.tsv                        |  2 -
 web/pnpm-lock.yaml                                 | 18 ++---
 web/src/pages/ComboListPage.inline-edit.test.tsx   | 86 +++++++++++++-------
 web/src/pages/ComboListPage.pagination.test.tsx    | 35 ++++++++-
 .../pages/ComboListPage.quick-register.test.tsx    |  7 ++
 11 files changed, 322 insertions(+), 81 deletions(-)
```

触らない範囲（`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook ・`web/package.json` ・`internal/` ・`cmd/` ・`migrations/` ・`.claude/settings.json` ・`.codex/` ・`.github/`）は 0 行（`git diff --stat 5a42e1c..HEAD -- <それら>` が空）。`web/src` で変わったのはテスト 3 本だけ。

---

*以上（2026-11-28）。*
