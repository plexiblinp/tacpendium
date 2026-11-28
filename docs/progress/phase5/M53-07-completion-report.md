# M53-07 完了報告 — 凍結の解除の後の依存の更新（vite 6.4.5 ・zod の勧告 ・除外の一覧の整理 ・公開リポの Dependabot の棚卸し）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M53-07-dependency-updates-after-unfreeze.md` v1.1.0 |
| ブランチ | `claude/ipf-m53-07-fw933y`（着手基点 `9a1b3c2`） |
| 実装コミット | `659b3e9`（vite）・`9a5cd2d`（除外の一覧） |
| レビュー | `docs/progress/m53-07-review.md`（Phase C の後に §9 で集計） |
| CHANGE / マイグレ / 新規依存 | 0 / 0 / 0。上げたのは vite 6.4.3 → 6.4.5 だけ（同じメジャー） |

---

## 0. Plan の承認（§9.3 ・§9.4）

- **撤退条件 1 に当たった**（Plan の段で止めた）。zod の 3 系の最新は 3.25.76（今の版）で、GHSA-mrhx-c7xc-m3w5 の修正は `>=4.6.6` にしか無い。
- 開発者に §9.4-1 を問うた。回答は「(a) 容認を続ける」。続けて開発者が、zod 4 の移行が小さいなら M53-07 に含めてよいかを設計卓へ照会すると決めた。製造は Plan の段で止めて照会の文面を用意した。
- **設計卓の回答（`D-1229`・開発者の承認済み）＝B**。逐語の要旨は次のとおり。
  - M53-07 は今の範囲で進める（vite を 6.4.5 へ ／ GO-2026-5932 の除外の行を外す ／ §4.4 の棚卸しの表 ／ D-944 の基準の材料）。
  - zod の容認の行は期限 2026-11-30 のまま残す。理由の列を §3.3-3 の使い方の事実で書き直し、見直す契機の列を M53-08 にする。
  - zod 4 は新しいサブ M53-08 で上げる（M53-07 の受理の後に投入）。今回の zod 4 の実査は設計伝達レポート §4 に材料として書く。
  - braces GHSA-vfj7 の行は外さず、外す候補として §4 に書く。
  - §4.4 の記録に無い 4 件は「パッケージ未確認（npm の監査 API で 0 件。Go の側と推測）」と書いてよい。
- 開発者の表明：zod 3 系には修正版が出ないため、もっと重い勧告が出ないかを自動アラートに頼らず自分でも見張る。

## 1. 作ったもの（§1.2）

| # | 結果 |
|---|---|
| 1 | vite 6.4.3 → **6.4.5**。GHSA-587h の行を外した |
| 2 | 撤退（§0）。zod は 3.25.76 のまま。行は期限つきで残し、理由と見直す契機を書き直した |
| 3 | `pnpm audit` の前と後の表＝§3 |
| 4 | CI の `security-vuln` ・`pr-checks`＝開発者が PR で確かめる（§8） |
| 5 | GO-2026-5932 の行を外した（§4.2） |
| 6 | 棚卸しの表＝§5 |
| 7 | D-944 の材料＝§5.2 |

### 1.1 変更統計（`E-225`）

```
$ git diff --stat 9a1b3c2   （実装の 2 コミットの後。報告書は含まない）
 scripts/vuln-exclusions.tsv |   4 +-
 web/package.json            |   2 +-
 web/pnpm-lock.yaml          | 266 ++++++++++++++++++++++++--------------------
 3 files changed, 149 insertions(+), 123 deletions(-)
```

- 新しく作ったファイルは報告書だけ。既存のファイルを上書きして作ったものは無い。

### 1.2 変えていないもの（§2.2 ・§7.1-2）

`migrations/` ・`internal/` ・`web/src/` ・`cmd/` ・`go.mod` ・`go.sum` ・`.devcontainer/` ・`.github/` ・`docs/design/` ・`docs/handover/followup-backlog.md` ・`docs-map.md`。

```
$ git diff --stat 9a1b3c2 -- web/src/ internal/ cmd/ migrations/ go.mod go.sum .devcontainer/ .github/ docs/design/ docs/handover/followup-backlog.md
（空）
```

## 2. 依存の差（§4.1）

### 2.1 lockfile で動いたパッケージ

| パッケージ | 前 | 後 | なぜ動いたか |
|---|---|---|---|
| `vite`（直接・開発） | 6.4.3 | **6.4.5** | 本サブで上げた |
| `rollup`（間接） | 4.63.1 | 4.67.2 | vite の依存（`^4.34.9`）。`pnpm update vite` が vite の依存を引き直した |
| `@rollup/rollup-*`（間接・OS ごとのバイナリ） | 4.63.1 | 4.67.2 | rollup の optional の依存。`@rollup/rollup-android-x64` が 1 つ増えた（rollup 4.67 の一覧に在る） |
| `@types/estree`（間接・型） | 1.0.9 | 1.0.9 と 1.0.10 | rollup 4.67.2 が `^1.0.10` を要求する。1.0.9 は他の依存から引かれて残る |
| `@vitejs/plugin-react` ・`vitest` ・`@vitest/mocker` | 4.7.0 ・4.1.11 ・4.1.11 | 同じ | 版は変わらず、lockfile の鍵（peer の vite の版）だけが変わった |

- **他の直接の依存は動いていない**（撤退条件 2 に当たらない）。zod ・esbuild ・postcss も変わっていない。
- **★製造の判断**：`pnpm update vite@6.4.5` は `web/package.json` の範囲も `^6.4.3` → `^6.4.5` に変えた。指示書 §2.1 の見込みは「範囲の中で上がるなら変えない」だが、**範囲の下限を上げれば、勧告に当たる 6.4.3 以前へ戻る解決を範囲で塞げる**ので残した。同じメジャーの中であり、版の固定（`pnpm.overrides`）ではない。戻すなら 1 行の差し戻しで済む。

### 2.2 インストール ・ビルド

```
$ pnpm install --frozen-lockfile > frozen.txt 2>&1; echo "frozen EXIT=$?"
frozen EXIT=0
Already up to date
$ pnpm run build > build.txt 2>&1; echo "build EXIT=$?"
build EXIT=0
✓ built in 8.78s
```

## 3. `pnpm audit` の前と後（§1.2-3）

前＝着手基点 `9a1b3c2`（11 件 ・EXIT=1）／ 後＝`9a5cd2d`（6 件 ・EXIT=1）。npm の監査 API の値（`pnpm audit --json`）。

| ID | パッケージ | 重さ | 修正 | 前 | 後 | 除外の一覧（後） |
|---|---|---|---|---|---|---|
| GHSA-587h-7wmj-h5pm | vite | high | >=6.4.4 | 出る | **消えた** | **外した** |
| GHSA-698v-4r3x-3vcv | vite | moderate | >=6.4.4 | 出る | **消えた** | （元から無い） |
| GHSA-r825-w8mm-5pxw | vite | moderate | >=6.4.4 | 出る | **消えた** | （元から無い） |
| GHSA-rq7h-c2jc-7f22 | vite | moderate | >=6.4.4 | 出る | **消えた** | （元から無い） |
| GHSA-9jrq-w75r-8gcw | vite | low | >=6.4.4 | 出る | **消えた** | （元から無い） |
| GHSA-mrhx-c7xc-m3w5 | zod | high | >=4.6.6 | 出る | 出る | 容認（書き直した） |
| GHSA-wrjc-x8rr-h8h6 | react-router | moderate | >=7.18.0 | 出る | 出る | 容認 |
| GHSA-337j-9hxr-rhxg | react-router | moderate | >=7.18.0 | 出る | 出る | 容認 |
| GHSA-rj75-hqrm-r3gf | postcss-selector-parser | moderate | >=6.1.5 | 出る | 出る | 容認 |
| GHSA-qxg6-89mg-rqv8 | @vitest/mocker | moderate | >=4.1.12 | 出る | 出る | 無い（範囲外。§4 の申し送り） |
| GHSA-xp26-3454-mjgp | @vitest/mocker | moderate | >=4.1.12 | 出る | 出る | 無い（同上） |

- **増えた ID は 0**。消えた ID は vite の 5 件。
- **一覧に在るが出ていない**：前も後も `GHSA-vfj7-8cjw-p6xm`（braces 3.0.3）。npm の監査 API に braces 3.0.3 を当てても返るのは `GHSA-grv7-fg5c-xmjg`（`<3.0.3`）だけで、vfj7 は無い。**ただし CI の `vuln-scan.log`（2026-10-22）は vfj7 を検出していた**（`D-1204` (3)＝製造の「出ていない」の撤回）。⇒ 手元と CI で `pnpm audit` の結果が分かれることがあり、「手元で出ない」は外す根拠として弱い（レビュー 低-2）。**ただし 2026-10-31 の PR の CI でも「一覧に在るが出ていない」だった**（§8）。D-1229 どおり外さない（設計伝達レポート §4 の候補）。

## 4. 除外の一覧（§4.2 ・§4.3）

### 4.1 差

| ID | 前 | 後 |
|---|---|---|
| GHSA-587h-7wmj-h5pm | 期限 2026-11-30 で容認 | **外した** |
| GO-2026-5932 | 恒久の指摘として容認 | **外した** |
| GHSA-mrhx-c7xc-m3w5 | 期限 2026-11-30 で容認。revisit「M53-07 で zod を上げるとき」 | 期限 2026-11-30 で容認。**理由を実測で書き直し、revisit を「M53-08 ／ 期限 2026-11-30 ／ より重い勧告 ／ 入力の経路の変化」に**。checked 2026-10-31 |
| ほか 4 行 | — | 変えていない（vfj7 を含む） |

zod の行の理由の根拠（§3.3-3 の実測）：

- **3 系に修正版が無い**：`pnpm view zod versions` の 3 系の最後は 3.25.76。dist-tag `latest` は 4.6.7。
- **使い方は 2 か所**：`web/src` で zod を import するのは `features/combo/schema.ts` と `features/tag/hooks/useTagFormDialog.ts` だけ。`parseComboForm` の呼び手は `ComboEditor.tsx:652` の 1 か所で、エディタ自身の state から組んだ payload を渡す。上限の無い配列は `steps`（min 1）・`okiOptions`（`schema.ts:81`）・`modifiers.flags`（`schema.ts:33`）。タグのフォームは文字列の object で、配列は無い。
- **入力の経路**：直接の入力は利用者自身の画面操作だけ。**間接の経路が 1 つある**＝コンボの取り込み（comboio）で DB に入ったコンボを、エディタで開いて保存すると `parseComboForm` を通る。取り込むファイルは利用者が自分で選び、行数 1000 ・10 MiB の上限がある（`internal/service/comboio/csvcore/rules.go:8-10`）。起きても利用者自身のブラウザのタブが重くなるだけ。サーバ（Go）は zod を使わない。
- **★3 系にも同じ振る舞いがある**（レビュー 高-2 で訂正）：3.25.76 の v3 の `ZodArray._parse`（`web/node_modules/zod/v3/types.js` の 1747 行から）は、`.max()` を超えていても全要素を検証し、issue を上限なく集める。vite 6.4.5 で組んだ `web/dist/assets/*.js` に `handleArrayResult` は 0 件だが、それは v4 の側の名前が無いだけで、振る舞いが無いことの根拠にはならない。⇒ **容認の根拠は入力の経路だけである。**

### 4.2 検査の出力（後 ・`9a5cd2d`）

```
$ bash scripts/app-build-supplychain-check.sh > scc-after.txt 2>&1; echo EXIT=$?
EXIT=0
=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
  検出した ID:
    - GHSA-337j-9hxr-rhxg [moderate] react-router → 除外の一覧で容認
    - GHSA-mrhx-c7xc-m3w5 [high] zod → 除外の一覧で容認
    - GHSA-qxg6-89mg-rqv8 [moderate] @vitest/mocker Vitest: Code injection via unauthenticated manual mock registration
    - GHSA-rj75-hqrm-r3gf [moderate] postcss-selector-parser → 除外の一覧で容認
    - GHSA-wrjc-x8rr-h8h6 [moderate] react-router → 除外の一覧で容認
    - GHSA-xp26-3454-mjgp [moderate] @vitest/mocker Vitest: Windows backslash traversal bypasses the @vitest/mocker redirect allowlist fix
  除外の一覧に無いもの: critical=0 high=0 moderate=2 low=0
=== 4. 除外の一覧 (scripts/vuln-exclusions.tsv) ===
  除外した: GHSA-337j-9hxr-rhxg (npm)
  除外した: GHSA-mrhx-c7xc-m3w5 (npm)
  除外した: GHSA-rj75-hqrm-r3gf (npm)
  一覧に在るが出ていない: GHSA-vfj7-8cjw-p6xm (npm) → 直った ・依存が外れた可能性。一覧の行を見直す
  除外した: GHSA-wrjc-x8rr-h8h6 (npm)
=== 総合判定 ===
CAUTION
$ grep -cE "587h|GO-2026-5932" scc-after.txt
0
```

- **587h と GO-2026-5932 は「除外した」にも「一覧に在るが出ていない」にも出ない。**
- **govulncheck は本環境では回らない**（`vuln.go.dev` が `Forbidden`。総合判定の CAUTION はそのため）。**GO-2026-5932 の行を外した後の Go の判定は、PR の CI の `security-vuln` で確かめた**＝govulncheck の finding 0 件（§8）。根拠＝`M53-06` で x/crypto が依存グラフから外れた（v0.3.0 の `go.mod` に在った `golang.org/x/crypto v0.57.0 // indirect` が今の `go.mod` に無い）。
- 着手前（`9a1b3c2`）の同じ検査は EXIT=0 ・CAUTION。「除外した」に 587h、「未走査のため判定せず」に GO-2026-5932 が並んでいた。
- 自己検査：`bash scripts/app-build-supplychain-check.sh --self-test` → EXIT=0 ・`self-test: 10 passed / 0 failed`。

### 4.3 破壊確認（§4.3）

外した `GHSA-587h-7wmj-h5pm` の行（`9a1b3c2` の版）を一時的に末尾へ戻して検査を回し、その後に元のファイルへ戻した。

```
$ cp scripts/vuln-exclusions.tsv tsv.keep   # 戻す元（本サブの書き換えの後の版）を scratchpad へ写した
$ git show HEAD:scripts/vuln-exclusions.tsv | grep "^GHSA-587h" >> scripts/vuln-exclusions.tsv
$ bash scripts/app-build-supplychain-check.sh > scc-break.txt 2>&1; echo "break EXIT=$?"
break EXIT=0
$ grep -E "587h|一覧に在るが出ていない" scc-break.txt
  一覧に在るが出ていない: GHSA-587h-7wmj-h5pm (npm) → 直った ・依存が外れた可能性。一覧の行を見直す
  一覧に在るが出ていない: GHSA-vfj7-8cjw-p6xm (npm) → 直った ・依存が外れた可能性。一覧の行を見直す
$ cp tsv.keep scripts/vuln-exclusions.tsv   # 戻した
$ git status --short
 M scripts/vuln-exclusions.tsv
```

（破壊確認は TSV のコミットの前に行った。`M` は本サブの書き換えそのもので、戻した後の差は §4.1 のとおり 1 行の書き換えと 2 行の削除だけ＝`git diff --stat` で `4 +---`。その後 `9a5cd2d` でコミットした）

## 5. 公開リポ `tacpendium` の Dependabot alerts の棚卸し（§4.4）

- **公開リポの lockfile の版**＝`v0.3.0` の確定 SHA `6830387b`（`D-1182`。同期の元になった combomgr のコミット。本リポの履歴に在る）の `web/pnpm-lock.yaml` ・`go.mod` を読んだ。公開リポそのものは本セッションの範囲外のため読んでいない。
- **一次情報**：GitHub の勧告のページ ・api.github.com ・osv.dev ・vuln.go.dev は本環境から 403 か届かない。pkg.go.dev は届く（レビュー 中-2 で知った。§5.1 の注で使った）。**npm の監査 API**（`registry.npmjs.org/-/npm/v1/security/advisories/bulk`。`pnpm audit` と同じ源泉）で、影響する版 ・修正の版 ・重さを確かめた。
- **GitHub の操作（dismiss 等）はしていない。**

### 5.1 表

| ID | パッケージ | 生態系 | 経路 | 重さ | 影響する版 | 修正の版 | 公開（v0.3.0） | main（`9a1b3c2`） | 本サブの後 | 推す扱い |
|---|---|---|---|---|---|---|---|---|---|---|
| GHSA-qxg6-89mg-rqv8 | @vitest/mocker | npm | 間接（vitest）・開発だけ | moderate | >=2.1.0-beta.7 <4.1.12 | 4.1.12 | 4.1.11 | 4.1.11 | 4.1.11 | **(ii) 開けておく**〔推測：テストの時だけ動き、配布物に入らない。直すには vitest を 4.1.12 以上へ上げる＝本サブの範囲外。§4 の申し送り〕 |
| GHSA-xp26-3454-mjgp | @vitest/mocker | npm | 同上 | moderate | >=4.1.11 <4.1.12 | 4.1.12 | 4.1.11 | 4.1.11 | 4.1.11 | **(ii) 開けておく**〔同上。Windows のパスの扱いで、開発は Linux の devContainer〕 |
| GHSA-wrjc-x8rr-h8h6 | react-router | npm | 間接（react-router-dom）・**配布物に入る** | moderate | >=6.0.0 <7.18.0 | 7.18.0 | 6.30.6 | 6.30.6 | 6.30.6 | **(ii) 開けておく**（D-944 の見張り。除外の一覧の理由のまま。直すにはメジャーの上げ＝`react-router-v7-major-bump`） |
| GHSA-337j-9hxr-rhxg | react-router | npm | 同上 | moderate | >=6.4.0 <7.18.0 | 7.18.0 | 6.30.6 | 6.30.6 | 6.30.6 | **(ii) 開けておく**（同上。SSR の hydration の経路で、アプリは使わない） |
| GHSA-vfj7-8cjw-p6xm | braces | npm | 間接（tailwindcss 3 → chokidar ・micromatch ・fast-glob）・ビルドだけ | high（除外の一覧の記録） | 未確認（npm の監査 API に無い） | 未確認（記録＝修正版なし） | 3.0.3 | 3.0.3 | 3.0.3 | **(ii) 開けておく**〔推測：npm の監査 API は 3.0.3 に当たる勧告を返さない。GitHub の DB と npm の DB で扱いが違う可能性があり、Dependabot の画面で状態を確かめてから決める〕 |
| GHSA-9969-6676-49h5 | github.com/labstack/echo/v4 | Go | 直接 ・**配布物に入る**（v0.3.0） | 未確認（画面に表示なし） | >=4.15.0 <4.16.1 | 4.16.1 | v4.15.4 | 無い（echo/v5 v5.4.2） | 無い（同） | **(i) 次のリリースで直る**〔main は `M53-06` で echo/v5 v5.4.2 へ移り、echo/v4 は依存グラフに無い。v4.16.1 の修正と同じものが v5.4.2 に在る（§5.1 の注）〕 |
| GHSA-f48p-c9v4-h7xv | github.com/labstack/echo/v4 | Go | 直接 ・**配布物に入る**（v0.3.0） | 未確認（画面に表示なし） | >=4.0.0 <4.16.1 | 4.16.1 | v4.15.4 | 無い（echo/v5 v5.4.2） | 無い（同） | **(i)** 同上 |
| GHSA-h7wr-284f-5qvc | github.com/labstack/echo/v4 | Go | 直接 ・**配布物に入る**（v0.3.0） | 未確認（画面に表示なし） | >=4.0.0 <4.16.1 | 4.16.1 | v4.15.4 | 無い（echo/v5 v5.4.2） | 無い（同） | **(i)** 同上 |
| GHSA-cxf3-9h37-7rr8 | github.com/labstack/echo/v4 | Go | 直接 ・**配布物に入る**（v0.3.0） | 未確認（画面に表示なし） | >=4.0.0 <4.16.1 | 4.16.1 | v4.15.4 | 無い（echo/v5 v5.4.2） | 無い（同） | **(i)** 同上 |

**echo/v4 の 4 件について**（2026-10-31 に開発者が公開リポの画面で確かめた。パッケージ ・影響する版は開発者の控え）：

- 4 件とも `github.com/labstack/echo/v4`（Go）。影響する版は `>=4.15.0 <4.16.1`（9969）・`>=4.0.0 <4.16.1`（他の 3 件）。公開リポ（v0.3.0）の `go.mod` は `echo/v4 v4.15.4` で、当たる。
- **今の main は当たらない**：`M53-06` で `echo/v5 v5.4.2` へ移り、`go.mod` ・`go.sum` ・`go list -m all` のどれにも echo/v4 は無い（`grep -c labstack/echo/v4 go.sum` ＝ 0）。
- **v5.4.2 に同じ修正が在るか**（製造が module proxy から両方のソースを取って比べた）：v4.16.0 → v4.16.1 の差は `bind.go` ・`echo_fs.go` ・`middleware/{body_dump,body_limit,decompress,proxy}.go`。そのうち次の 3 つが v5.4.2 に同じ形で在る。
  - バックスラッシュを含むパスの遡りの検査：`echo.go:1036-1039`
  - `middleware/decompress.go` の `MaxDecompressedSize`（既定 100 MiB）
  - `middleware/body_limit.go` の `err` の欄
  - 公開日は v4.16.1 が 2026-10-22、v5.4.2 が 2026-10-23。
- GitHub の勧告の本文はこの環境から読めない（403）。⇒ 4 件と修正の 1 対 1 の対応は確かめていない（推測を含む）。Dependabot が echo/v5 を挙げていないことと合わせて、**(i)＝次のリリースの同期で公開リポから消える**と推す。
- **Go の脆弱性 DB に別名が無かった**のは、この 4 件が GitHub の DB にだけ在る勧告だったためである（`pkg.go.dev/vuln/list` に echo の勧告は在るが、どれも別の GHSA）。

### 5.2 D-944 の基準の材料（§1.2-7）

- 今の基準＝5 件 ／ 実質 3 GHSA（2026-09-21）。
- 本表で「(ii) 開けておく」としたもの＝**5 件**（qxg6 ・xp26 ・wrjc ・337j ・vfj7）。ただし vfj7 は判断待ちを含む。
- 「(i) 次のリリースで直る」＝**4 件**（echo/v4 の 9969 ・f48p ・h7wr ・cxf3）。
- 新しい件数は設計卓が確定する（D-1229）。
- 本サブで塞いだ vite の 5 件は公開リポの 9 件に含まれていない（v0.3.0 の時点の Dependabot で未登録か、表示されていない。推測）。次のリリースの同期で vite 6.4.5 が公開リポへ届く。

## 6. テスト（段 (ii)）

触る面＝`web/` のその他（`web/package.json` ・lockfile）＋ 依存（`docs/process/rules-work-map.md` §1.1）。段 (ii)＝Go の全数 ・debug タグ ・Vitest の全数 ・E2E の全数。出力はファイルへ全量を落とした。

### 6.1 着手前（`9a1b3c2`）

```
$ make test-go > go-before.txt 2>&1; echo "go EXIT=$?"; grep -cE "^--- FAIL|^FAIL" go-before.txt
go EXIT=0
0
$ make test-go-debug > godbg-before.txt 2>&1; echo "godebug EXIT=$?"; grep -cE "^--- FAIL|^FAIL" godbg-before.txt
godebug EXIT=0
0
$ make test-web > web-before.txt 2>&1; echo "web EXIT=$?"
web EXIT=0
 Test Files  269 passed (269)
      Tests  3583 passed (3583)
$ make e2e > e2e-before.txt 2>&1; echo "e2e EXIT=$?"
e2e EXIT=0
  495 passed (9.7m)
```

### 6.2 後（`9a5cd2d`）

```
$ make test-go > go-after.txt 2>&1; echo "go EXIT=$?"; grep -cE "^--- FAIL|^FAIL" go-after.txt
go EXIT=0
0
$ make test-go-debug > godbg-after.txt 2>&1; echo "godebug EXIT=$?"; grep -cE "^--- FAIL|^FAIL" godbg-after.txt
godebug EXIT=0
0
$ make test-web > web-after.txt 2>&1; echo "web EXIT=$?"
web EXIT=0
 Test Files  269 passed (269)
      Tests  3583 passed (3583)
$ make e2e > e2e-after.txt 2>&1; echo "e2e EXIT=$?"
e2e EXIT=0
  495 passed (9.5m)
```

## 7. 品質チェック（§7.3）

`check-artifact-integrity.sh` を最初に回し、続けて `scripts/check-*.sh` の全数（26 本）を回した（`9a5cd2d`・報告書を書く前）。

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-dist-readme EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-manual-images EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-release-archive EXIT=2
check-release-extraneous EXIT=2
check-release-version EXIT=2
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
```

- `check-release-*` の 3 本はリリースの手番の検査で、`dist/release` か版の引数が要る（`ERROR: dist/release が在りません` ／ 使い方の表示）。本サブは配布物を組まないため対象外（`rules-work-map.md` §1.2 のリリースの行）。
- 報告を書いた後に回すもの＝§10。

## 8. 開発者の確認（§7.1-4）

- **済み**（2026-10-31・開発者が確認）。PR [plexiblinp/combomgr#406](https://github.com/plexiblinp/combomgr/pull/406)。
- **`security-vuln`**：緑（判定 CAUTION）。開発者が貼ったログの要点（逐語）：

```
  除外の一覧: scripts/vuln-exclusions.tsv (5 件)
  CI のモード: 検査を実行できなければ ERROR(exit 1)
=== 1. Go 依存の整合性 (go mod verify) ===
  OK: all modules verified
=== 2. Go 既知脆弱性 (govulncheck) ===
  CI のモード: 固定の版を go run します(govulncheck@v1.8.0)
  OK: 既知脆弱性なし(finding 0 件)
=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
  除外の一覧に無いもの: critical=0 high=0 moderate=2 low=0
=== 4. 除外の一覧 (scripts/vuln-exclusions.tsv) ===
  除外した: GHSA-337j-9hxr-rhxg (npm)
  除外した: GHSA-mrhx-c7xc-m3w5 (npm)
  除外した: GHSA-rj75-hqrm-r3gf (npm)
  一覧に在るが出ていない: GHSA-vfj7-8cjw-p6xm (npm) → 直った ・依存が外れた可能性。一覧の行を見直す
  除外した: GHSA-wrjc-x8rr-h8h6 (npm)
=== 総合判定 ===
CAUTION
```

  - **GO-2026-5932 は出ていない**（govulncheck の finding 0 件。除外の一覧にも行が無い）。⇒ 行を外した後も Go の判定は緑。
  - npm の側は high 0 件（zod は「除外した」）・moderate 2 件（@vitest/mocker）。手元の §4.2 と一致する。
  - **vfj7 は CI でも「一覧に在るが出ていない」**（2026-10-22 の CI〔`D-1204`〕とは結果が変わった）。
- **`pr-checks`**：すべて緑（開発者の報告）。

## 9. レビューと取り込み（Phase B ・C）

- レビュー報告書：`docs/progress/m53-07-review.md`（fresh な general-purpose のサブエージェント。fork ではない）。
- 集計：**高 2 / 中 3 / 低 3 ＝ 全 8 件。採用 8 / 不採用 0。「高」の不採用 0 件。再レビューの往復 1 回（初回のみ）。** 採否と理由は報告書の末尾「取り込み結果（自動トリアージ）」。
- 高-1 ・高-2 は zod の行の理由の事実の誤り（okiOptions の欠落 ／ 「版の範囲の上だけで当たる」）。§4.1 と TSV を直した。高-2 の訂正は D-1229 の文面と違う書き方になるため、設計伝達レポート §2-1 に挙げた。
- 取り込みで変えたのは TSV の 1 セルと文書だけ。ソースは変えていないので段 (ii) の記録（§6）は差し替えない。取り込み後に `app-build-supplychain-check.sh` を回し直した（`除外した: GHSA-mrhx-c7xc-m3w5 (npm)` ・CAUTION ・書式の誤りなし）。

## 10. 報告を書いた後の検査

Phase D（`progress-log` への索引行の追記）の後に回した。

```
check-artifact-integrity EXIT=0
check-progress-log-index EXIT=0   （OK  検査した 213 件すべてが progress-log に現れる(ALLOW 除外 22 件)）
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0        （結果: 型に無いファイルなし）
check-stop-discipline EXIT=0
check-doc-refs EXIT=0
$ bash scripts/check-md-emphasis.sh docs/progress/M53-07-completion-report.md docs/progress/m53-07-review.md docs/handover/design-reports/20261031-m53-07-design-exceptions.md
検出: 0 行 ／ md EXIT=0
```

- 本節を書き足した後に `check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-md-emphasis`（本ファイル）をもう一度回した。結果は `check-progress-log-index` EXIT=0 ・`check-completion-report-md-emphasis` EXIT=0 ・`check-md-emphasis`（本ファイル）EXIT=0。

## ■ 併せて更新が要るもの

- CHANGE 番号：消費なし。
- マイグレ連番：消費なし。
- 版を上げた文書：なし（`DES-001` に vite の版は書かれていない＝`grep -n "6\.4\." docs/design/01-tech-stack.md` で 0 件）。
- `docs/progress/progress-log.md` への索引行：**追記済み**（Phase D。`check-progress-log-index` EXIT=0＝§10）
- `docs-map.md`：再生成しない（D-979）。
