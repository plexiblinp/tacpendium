# M45-05 完了報告：依存の更新（既知の脆弱性の残り ・版の固定の撤去条件 ・上流が止まった 5 件）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M45-05-dependency-updates.md` v1.2.0 |
| 実行 | `/ipf M45-05`（`implement_plan_full`）。段 1（調べて提案）を Plan Mode で示し、開発者が行ごとに承認してから段 2 に入った |
| 始めの状態 | ブランチ `claude/affectionate-archimedes-wnvksa` の上（detached ではない）。HEAD は `d783e3f`（Merge PR #343）で、これを着手基点にした。開発者から「detached なら作業ブランチを 1 本作ってよい」と指示があったが、detached ではなく、システムの指示が名指すブランチにすでに居たため、ブランチは作っていない |
| push | 区切りごとに `git push origin claude/affectionate-archimedes-wnvksa` の単一形で push した（1 度、`cd … && git push … \| tail` の複合形を打って `pre-push-guard.sh` に止められ、単一形で打ち直した） |
| 実施日 | 2026-10-11 |
| 段 | 段 (ii)（`web/` に触れた） |
| スキーマ・マイグレ | **変更なし**・消費なし |
| API・画面の振る舞い | **変更なし**（変えた依存はテストの実行器 ・テスト環境 ・ビルド時の推移依存だけ。配布物に入る `dependencies` の**版**は 1 つも動いていない。★但し書き＝`@hookform/resolvers` 5.9.1 は版が同じまま、任意の peer `@standard-schema/spec` 1.1.0〔vitest 4 が持ち込んだ型だけのパッケージ〕が解決されるようになった＝§4.2） |
| 新規依存 | なし（直接依存の追加 0。`vitest` は版の上げ。推移依存の増減は §4.2） |
| CHANGE | 不要の見込み（`DES-001` は Vitest を版なしで書いている＝`docs/design/01-tech-stack.md:129`。設計伝達レポート §1 に書く） |

---

## 1. 要約

- 提案の表の 8 行を開発者がすべて承認した。動かしたのは 4 行（行 2 → 1 → 6a → 7 の順・1 行 1 コミット）、残る 4 行（3 ・4 ・5 ・8）は容認でファイルの変更なし。
- **`pnpm audit` は 9 件 → 4 件**（critical 2 → 0 ・high 2 → 1 ・moderate 5 → 3）。残る 4 件は容認の行（braces ・postcss-selector-parser ・react-router 2 件）。`/app_build_check` は修正版の無い braces（high）のため **WAIT のまま**。
- **`nwsapi` の版の固定を撤去した。** 外して 1 度動かした結果、`M28-03` の性能回帰は再現しなかった（`dependency-pin-ops.md` §4 段 3）。旧の撤去条件（「jsdom が `nwsapi ^2.3` を要求」）は、**jsdom 27 以降が nwsapi に依存しなくなったため来ない条件だった**。
- 段 (ii) の全数は基準値と同じ件数で緑（Go 71 パッケージ ・Vitest 255 files / 3349 tests ・E2E 463 passed）。
- SQLite 本体は **3.53.4**（WAL-reset の範囲外）。Go の脆弱性 DB には**このセッションから届かなかった**。

## 2. 提案の表と開発者の承認（段 1 → 段 2）

### 2.1 提案の表（Plan で示したもの。§4.1 の形）

| # | 依存 | 今 | 提案 | 理由 | 影響（触るファイル ・画面） | 規模 | 開発者 |
|---|---|---|---|---|---|---|---|
| 1 | `vitest`（＋ `@vitest/mocker` ・`tinypool`） | 3.2.7（tinypool 1.1.1） | 上げる → `^4.1.11` | critical 2（GHSA-5gmw ・GHSA-85c8）＋ moderate 2（GHSA-82fw）。vitest 4 は tinypool を使わない | `web/package.json` ・lock（＋ 型の追随） | 中 | **承認** |
| 2 | `source-map-js` | 1.2.1 | 上げる → 1.2.2（lock だけ） | high（GHSA-68fv）。postcss の `^1.2.1` の範囲内 | lock だけ | 小 | **承認** |
| 3 | `braces` | 3.0.3 | 容認 | high（GHSA-vfj7）。修正版が無い | なし | — | **承認** |
| 4 | `postcss-selector-parser` | 6.1.4 | 容認（Tailwind 4 へ移るときに消える） | moderate（GHSA-rj75）。修正版は 7 系、tailwindcss 3 は `^6.1.2` を要求 | なし | — | **承認** |
| 5 | `react-router` ・`react-router-dom` | 6.30.6 | 容認（7 系は `D-1108` で別サブ） | moderate 2（GHSA-wrjc ・GHSA-337j）。どちらも当たらない（§3.3） | なし | — | **承認** |
| 6 | `nwsapi`（override） | 2.2.25 に固定 | (6a) 外して 1 度動かす → 戻っていれば撤去。(6b) 戻っていなければ jsdom 25 → 29 | 撤去条件の文面が成り立たない見込み | `web/package.json` ・lock ・台帳 | 小〜中 | **承認**（6b も可） |
| 7 | 台帳 `dependency-pin-ops.md` §2 | #1 ・#2 は「未実査」 | 実物に合わせて直す | 台帳が実物と食い違っている | 同書だけ | 小 | **承認** |
| 8 | 上流が止まった 5 件 | 現状維持 | 容認を続ける（確認日を進める原稿を設計伝達レポートへ） | 新しい版が出ていない。Go 2 件の脆弱性は未確認 | なし | — | **承認** |

### 2.2 開発者の返答（2026-10-11・逐語）

> 表の 1〜8 行は承認します。
>
> 2はOKです。

- 「2」＝Plan の「■ 未決事項」2（6a が赤なら 6b〔jsdom 25 → 29〕を試してよいか）。**6a が緑だったので 6b は実施していない。**
- **レビュー高-3（`@babel/runtime` 7.29.10 が表に無いまま lock に入った）への開発者の判断**（2026-10-11・AskUserQuestion の回答・逐語）:

  > 事後承認する (Recommended)

  （選択肢の説明＝「@babel/runtime 7.29.10（テスト専用・patch 版）をこのまま残す。完了報告 §2.2 に承認を逐語で引く。」）⇒ **承認されていない依存の差分は 0 になった。**
- 未決事項 3（台帳に無い下限引き上げ型の override 4 件）は、開発者と話した結果、**台帳には足さず、行 6 の後の事実をそろえて設計卓に判断を求める**と決まった（開発者の逐語＝「その進め方でお願いします」）。材料は §7 と設計伝達レポート §4。

## 3. 段 1 の調べ（指示書 §3.3。HEAD `d783e3f`）

### 3.1 `pnpm audit`（着手時・逐語。`cd web && pnpm audit`・EXIT=1）

```
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ critical            │ Tinypool: Prototype Pollution gadget in worker options │
│                     │ leads to Remote Code Execution                         │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ tinypool                                               │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ <=2.1.0                                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=2.1.1                                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > vitest@3.2.7 > tinypool@1.1.1                      │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-5gmw-xhrv-c9v3      │
└─────────────────────┴────────────────────────────────────────────────────────┘
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ critical            │ Tinypool: Prototype Pollution Gadget to RCE in run()   │
│                     │ options                                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ tinypool                                               │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ <2.1.2                                                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=2.1.2                                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > vitest@3.2.7 > tinypool@1.1.1                      │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-85c8-ppgw-ccpr      │
└─────────────────────┴────────────────────────────────────────────────────────┘
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ high                │ braces vulnerable to stack-exhaustion denial of        │
│                     │ service through deeply nested patterns                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ braces                                                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ <=3.0.3                                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ <0.0.0                                                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ chokidar@3.6.0 > braces@3.0.3                          │
│                     │                                                        │
│                     │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ fast-glob@3.3.3 > micromatch@4.0.8 > braces@3.0.3      │
│                     │                                                        │
│                     │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ micromatch@4.0.8 > braces@3.0.3                        │
│                     │                                                        │
│                     │ ... Found 6 paths, run `pnpm why braces` for more      │
│                     │ information                                            │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-vfj7-8cjw-p6xm      │
└─────────────────────┴────────────────────────────────────────────────────────┘
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ high                │ source-map-js allows event-loop denial of service      │
│                     │ through indexed source-map section offsets             │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ source-map-js                                          │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ >=1.0.0 <1.2.2                                         │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=1.2.2                                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ postcss@8.5.28 > source-map-js@1.2.1                   │
│                     │                                                        │
│                     │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ postcss-import@15.1.0 > postcss@8.5.28 >               │
│                     │ source-map-js@1.2.1                                    │
│                     │                                                        │
│                     │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ postcss-js@4.1.0 > postcss@8.5.28 >                    │
│                     │ source-map-js@1.2.1                                    │
│                     │                                                        │
│                     │ ... Found 17 paths, run `pnpm why source-map-js` for   │
│                     │ more information                                       │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-68fv-2mgg-jv7q      │
└─────────────────────┴────────────────────────────────────────────────────────┘
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ moderate            │ React Router: Open redirect via backslash in <Link>    │
│                     │ and useNavigate (CVE-2025-68470 bypass)                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ react-router                                           │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ >=6.0.0 <7.18.0                                        │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=7.18.0                                               │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > react-router-dom@6.30.6 > react-router@6.30.6      │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-wrjc-x8rr-h8h6      │
└─────────────────────┴────────────────────────────────────────────────────────┘
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ moderate            │ React Router: Arbitrary Constructor Injection via      │
│                     │ deserializeErrors() in React Router SSR Hydration      │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ react-router                                           │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ >=6.4.0 <7.18.0                                        │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=7.18.0                                               │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > react-router-dom@6.30.6 > react-router@6.30.6      │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-337j-9hxr-rhxg      │
└─────────────────────┴────────────────────────────────────────────────────────┘
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ moderate            │ Vitest: Path Traversal / Arbitrary File Read via       │
│                     │ @vitest/mocker Redirect Mock                           │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ vitest                                                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ >=2.1.0 <4.1.11                                        │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=4.1.11                                               │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > vitest@3.2.7                                       │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-82fw-gwwq-j7x9      │
└─────────────────────┴────────────────────────────────────────────────────────┘
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ moderate            │ Vitest: Path Traversal / Arbitrary File Read via       │
│                     │ @vitest/mocker Redirect Mock                           │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ @vitest/mocker                                         │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ >=2.1.0 <4.1.11                                        │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=4.1.11                                               │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > vitest@3.2.7 > @vitest/mocker@3.2.7                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-82fw-gwwq-j7x9      │
└─────────────────────┴────────────────────────────────────────────────────────┘
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ moderate            │ PostCSS: Quadratic complexity in flat selector parsing │
│                     │ allows CPU exhaustion                                  │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ postcss-selector-parser                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ <7.1.6                                                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=7.1.6                                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ postcss-nested@6.2.0 > postcss-selector-parser@6.1.4   │
│                     │                                                        │
│                     │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ postcss-selector-parser@6.1.4                          │
│                     │                                                        │
│                     │ . > tailwindcss@3.4.19 > postcss-nested@6.2.0 >        │
│                     │ postcss-selector-parser@6.1.4                          │
│                     │                                                        │
│                     │ ... Found 4 paths, run `pnpm why                       │
│                     │ postcss-selector-parser` for more information          │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-rj75-hqrm-r3gf      │
└─────────────────────┴────────────────────────────────────────────────────────┘
9 vulnerabilities found
Severity: 5 moderate | 2 high | 2 critical
```

### 3.2 `/app_build_check`（着手時・逐語。`APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh`・EXIT=2）

```
アプリビルド前 サプライチェーン安全確認  (2026-10-11 10:32)
  WAIT 閾値: high 以上

=== 1. Go 依存の整合性 (go mod verify) ===
  OK: all modules verified

=== 2. Go 既知脆弱性 (govulncheck) ===
    govulncheck: fetching vulnerabilities: Get "https://vuln.go.dev/index/modules.json.gz": Forbidden
  実行エラー(ネットワーク/FW で vuln.go.dev に到達できない可能性)→ SKIP

=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
  検出: critical=2 high=2 moderate=5 low=0
  詳細は: (cd web && pnpm audit) / 個別調査は pnpm why <pkg>

=== 総合判定 ===
WAIT
  閾値(high)以上の脆弱性または整合性の問題があります。ビルド前の対応を推奨します。
  ※ 本チェックは「既知 CVE + 整合性」の確認です。公開直後の速報的な侵害までは
    カバーしません。必要なら AI プロンプト版の併用を検討してください。
```

- **Go の脆弱性（§3.3-7）**: govulncheck は `vuln.go.dev` へ 403 で SKIP。代わりに `api.osv.dev` も試したが同じく 403（`CONNECT tunnel failed, response 403`）。**⇒ `lumberjack` ・`pkg/browser` の既知の脆弱性は、このセッションからは確かめられなかった。** `GO-2026-5932` は追わない（followup `x-crypto-openpgp-permanent-vuln-finding`）。`go mod verify` は通った。
- **版の固定の台帳（`/app_build_check` の契機 1＝`dependency-pin-ops.md` §3.1）**: #1 ・#2 とも状態が「未実査」だったので、先に実物で確かめた（§3.4 ・行 7）。

### 3.3 勧告ごとの「このアプリで当たるか」

| 勧告 | 依存（経路） | 今の版 → 修正版 | 重さ | 当たるか ・根拠 |
|---|---|---|---|---|
| GHSA-5gmw-xhrv-c9v3 ・GHSA-85c8-ppgw-ccpr | `tinypool`（`vitest` 3.2.7 経由） | 1.1.1 → ≥2.1.2 | critical | テストの実行器だけ。配布物に入らない。悪用には同じプロセスでの prototype pollution が要る。**実際の危険は小さいが critical なので上げた（行 1）** |
| GHSA-82fw-gwwq-j7x9 | `vitest` ・`@vitest/mocker` | 3.2.7 → ≥4.1.11 | moderate | テストだけ。**上げた（行 1）** |
| GHSA-68fv-2mgg-jv7q | `source-map-js`（postcss 経由） | 1.2.1 → ≥1.2.2 | high | ビルド時だけ。**範囲内の patch 版なので上げた（行 2）** |
| GHSA-vfj7-8cjw-p6xm | `braces`（tailwindcss 3 → chokidar ・micromatch ・fast-glob 経由。6 経路） | 3.0.3 → **修正版なし**（patched `<0.0.0`。3.0.3 が最新＝2024-09-18） | high | **当たらない**: ビルドと開発サーバの時だけ動き、パターンは自分たちの `tailwind.config.js` の `content` と vite の監視設定から来る＝信頼できる入力だけ。配布物には入らない |
| GHSA-rj75-hqrm-r3gf | `postcss-selector-parser`（tailwindcss 3 ・postcss-nested 経由） | 6.1.4 → ≥7.1.6（メジャー） | moderate | **当たらない**: ビルド時に自分たちの CSS を解析するだけ。tailwindcss 3.4.19 は `^6.1.2` を要求するので、override で 7 系へ上げると壊れうる |
| GHSA-wrjc-x8rr-h8h6 | `react-router`（`react-router-dom` 経由） | 6.30.6 → ≥7.18.0 | moderate | **当たらない**（下の走査） |
| GHSA-337j-9hxr-rhxg | 同上 | 同上 | moderate | **当たらない**: SSR の hydration で `deserializeErrors` が動く経路。アプリは `<BrowserRouter>` ＋ `<Routes>`（`web/src/main.tsx:41`）で、データルータ（`createBrowserRouter`）・SSR ・`hydrationData` を 1 つも使っていない（`grep -rnE "createBrowserRouter\|hydrationData\|RouterProvider\|StaticRouter" web/src` → コメント 1 行〔`linkClick.ts:3-5`〕だけ） |

**GHSA-wrjc（`<Link>` ・`useNavigate` のバックスラッシュによる open redirect）の走査**——攻撃は「遷移先の文字列の*先頭*を外の者が決められる」ときに成り立つ（`/\evil.example` のような値）。

- 走査のコマンド（テストを除く）: `grep -rnE "navigate\(|<Link[^>]*to=|<NavLink[^>]*to=|<Navigate[^>]*to=" web/src --include=*.tsx --include=*.ts | grep -v "\.test\."` → **46 行**（うちコメント 6 行）。複数行の JSX は `grep -rnE "^\s+to=\{" web/src` で別に拾った → **24 行**。
- **遷移先の先頭が固定のもの**: `"/combos"` ・`"/trash"` ・`"/presets"` ・`` `/combos/${id}` `` ・`` `/setups/${id}` `` ・`` `/compare?ids=…` `` ・`` `/combos/new?character=…` `` ・`` `/trash/combos/${id}` `` など、ほぼすべて。値は数値の ID か内部の定数。
- **先頭が変数のもの**（6 種）:
  - `Header.tsx:131` ・`:178` ・`Footer.tsx:43` ・`HomePage.tsx:47` の `link.to` ・`btn.to` → 画面内の定数の配列。
  - `ComboTable.tsx:137` ・`ComboListPage.tsx:296` の `newComboHref` → `` `/combos/new?character=${selectedCharacterId}` ``（`ComboListPage.tsx:90`。先頭は固定）。
  - `NavigationGuardProvider.tsx:130` ・`:300-304` の `to` ・`target.to` → (a) リンクのクリックを横取りした値は `linkClick.ts:61-67` が `new URL` で解決し、**同じオリジン**の `http(s)` だけを `pathname + search + hash` にして通す ／ (b) `leaveTo(returnTo)`（`ComboEditor.tsx:1001-1002`）の `returnTo` は `location.state` から来る。
  - `location.state` の中身: `punishReturn` は `PunishTree.tsx:102` の `` `/punish/search?self=…&opp=…&guard=…` ``（先頭は固定）、`returnTo` は `GAME_UPDATE_COMBOS_PATH` 定数（`return-to.ts:10`。読む側の `readGameUpdateReturnState` はこの定数だけを通す）。**`location.state` は同じオリジンの JS しか書けず、URL からは入れられない。**
- **利用者が入力した URL**: `ComboDetailMetadata.tsx:287` は `combo.link`（取り込みでも入る値）を `<a href>` に出すが、`isSafeHttpUrl` で http(s) だけを通し、`target="_blank"` なので `linkClick.ts:53` が横取りの対象から外す（react-router の `<Link>` ・`navigate` を通らない）。
- **URL から読む値**（`searchParams.get` の 12 キー＝character ・copyFrom ・guard ・ids ・opp ・order ・position ・qr ・self ・sort ・status ・tab）に、遷移先として使うキー（next ・redirect ・returnTo 等）は無い。
- **⇒ 外の者が遷移先の先頭を決められる経路は無い。当たらない。**

### 3.4 `nwsapi` の撤去条件の今（§3.3-3）

- 固定: `web/package.json` の `"nwsapi@>=2.2.26 <2.3.0": "2.2.25"`。lock は `jsdom@25.0.1` → `nwsapi: 2.2.25`。上流の最新は 2.2.28（範囲内に入るので 2.2.25 に戻されていた）。
- 撤去条件「jsdom が `nwsapi ^2.3` を要求する版へ上がる」: **成立していない。そして来ない条件だった。** jsdom の各版の要求（`npm view jsdom@<版> dependencies.nwsapi`）＝25.0.1 `^2.2.12` ／ 26.0.0 ・26.1.0 `^2.2.16` ／ **27.0.0 以降は nwsapi が無い**（`@asamuzakjp/dom-selector` へ移った）。
- Node の要求: jsdom 29 は `^20.19.0 || ^22.13.0 || >=24.0.0`（手元 22.22.0 ・CI は 22 系で可）、30 は `^22.22.2 || …`（手元が足りない）。

### 3.5 上流が止まった 5 件（§3.3-4）

| 依存 | 置き場 | 最新（公開日） | ライセンス | 置き換えの候補 | 使われ方 |
|---|---|---|---|---|---|
| `gopkg.in/natefinch/lumberjack.v2` | `go.mod` | v2.2.1（2023-02-06。`proxy.golang.org/…/@latest`） | MIT | 小さいので自前で書ける ／ 同等のフォーク | ログのローテーション（`internal/infra/log`） |
| `github.com/pkg/browser` | `go.mod` | タグの無い commit `v0.0.0-20240102092130-5ac0b6a4141c`（2024-01-02） | BSD-2-Clause | 自前で書く（OS ごとに `open` ・`xdg-open` ・`rundll32`） | 起動時に既定のブラウザを開く（`internal/desktop`） |
| `pdf-lib` | `web/package.json` | 1.17.1（npm の更新 2022-05-12） | MIT | 保守されているフォーク ／ 別の部品 | エクスポートの PDF を作る（外の PDF は読まない） |
| `tailwindcss-animate` | `web/package.json` | 1.0.7（2023-08-28） | MIT | 無し（Tailwind の版上げのときに見直す） | shadcn/ui のアニメーション（ビルド時だけ） |
| `clsx` | `web/package.json` | 2.1.1（2024-04-23） | MIT | 無し（数十行の関数） | class 名の組み立て |

- どれも 2026-10-05 の確認（`rules-dependency-policy.md` の表）から新しい版は出ていない。npm 側の 3 件は `pnpm audit` に直接の勧告が無い（braces 等の経路に出る `tailwindcss-animate` は peer の `tailwindcss` を指しており、問題は tailwindcss 3 の推移依存の側）。

### 3.6 SQLite 本体の版（§3.3-6）

- `modernc.org/sqlite v1.58.0` で `sql.Open("sqlite", "file::memory:")` → `SELECT sqlite_version()` = **`3.53.4`**。モジュールの埋め込み定数も `SQLITE_VERSION = "3.53.4"`（`lib/sqlite_linux_amd64.go`）。
- **3.51.3 以上なので、WAL-reset の不具合の範囲外。** modernc の版上げは表に入れていない（上流の最新は v1.60.1・2026-09-29）。
- 推測：アプリ自身の接続では測っていない。リポジトリの外（scratchpad）に作った使い捨てのモジュールから、同じドライバ版で別に開いた接続で測った（リポジトリの中に使い捨てのテストを置けば `internal/infra/` の接続でも測れたが、作業ツリーを汚さない形を選んだ）。版はドライバに埋め込まれており、接続の設定（PRAGMA）で変わらないので同じ値になると考えた。

### 3.7 E2E の全数の基準値（§3.3-5。手を入れる前に前景の順で回した）

```
GO_EXIT=0      # make test-go-debug  … ok 71 パッケージ / --- FAIL 0
WEB_EXIT=0     # make test-web       … Test Files 255 passed (255) / Tests 3349 passed (3349) / Duration 122.44s
E2E_EXIT=0     # make e2e            … 463 passed (9.2m)
```

## 4. 実施（段 2）

### 4.1 コミット（1 行 1 コミット。推測：順番は 2 → 1 → 6 → 7。テストの土台〔vitest〕を先に上げ、その上で nwsapi を試すため）

| 行 | コミット | 中身 |
|---|---|---|
| 2 | `bcb7e19` | `pnpm update source-map-js`。lock だけ |
| 1 | `635b51e` | `pnpm add -D vitest@^4.1.11` ＋ 型の追随 3 ファイル（§4.3） |
| 6a | `df1c17b` | override の行を消し、`pnpm update nwsapi`（2.2.25 → 2.2.28） |
| 7 | `3a2381b` | 台帳 #1 ・#2 を実物に合わせた（`dependency-pin-ops.md` 1.4.0） |
| — | `f765c18` | `Makefile:164` の注記の「Vitest 3.2.7」を外した（行 1 で失効した記述） |
| （行 1 の追随） | `99092e8` | `web/vite.config.ts` に `test.clearMocks: true`（§4.5。レビュー中-1） |
| — | `f2a2f8c` | 失効した記述を直した（`rules-work-map.md` §3.2 ・`dependency-pin-ops.md` の前置き ・§6-3 ・末尾の版。レビュー高-1 ・高-2 ・低-5） |

### 4.2 承認されていない依存の差分が 0 であること

lock の `packages:` の集合（名前@版）を着手基点と比べた。コマンド＝`awk` で `packages:` 節のキーを抜き出して `sort -u`、`diff` を取る（`git show d783e3f:web/pnpm-lock.yaml` と今の lock）。差は **43 行**:

```
> @babel/runtime@7.29.10 > @standard-schema/spec@1.1.0 < @vitest/expect@3.2.7 < @vitest/mocker@3.2.7 < @vitest/pretty-format@3.2.7 < @vitest/runner@3.2.7 < @vitest/snapshot@3.2.7 < @vitest/spy@3.2.7 < @vitest/utils@3.2.7 > @vitest/expect@4.1.11 > @vitest/mocker@4.1.11 > @vitest/pretty-format@4.1.11 > @vitest/runner@4.1.11 > @vitest/snapshot@4.1.11 > @vitest/spy@4.1.11 > @vitest/utils@4.1.11 < cac@6.7.14 < chai@5.3.3 < check-error@2.1.3 > chai@6.3.0 < deep-eql@5.0.2 < es-module-lexer@1.7.0 > es-module-lexer@2.3.2 < js-tokens@9.0.1 < loupe@3.2.1 < nwsapi@2.2.25 > nwsapi@2.2.28 > obug@2.2.1 < pathval@2.0.1 < source-map-js@1.2.1 > source-map-js@1.2.2 < std-env@3.10.0 < strip-literal@3.1.0 > std-env@4.3.0 < tinyexec@0.3.2 > tinyexec@1.3.1 < tinypool@1.1.1 < tinyrainbow@2.0.0 < tinyspy@4.0.6 > tinyrainbow@3.2.0 < vite-node@3.2.4 < vitest@3.2.7 > vitest@4.1.11
```

- 行 1（vitest の部分木）・行 2（source-map-js）・行 6a（nwsapi）で説明がつく。**1 つだけ表に無いものがある**: `@babel/runtime@7.29.10`。`pnpm update source-map-js` の副作用で、`@testing-library/dom` が引く `@babel/runtime` が 7.29.7 → 7.29.10（patch・テストだけ）へ再解決された。他の利用者は 7.29.7 のまま（lock に両方が在る）。
  - 推測：避ける手として `pnpm update source-map-js@1.2.2` を試したが、全依存を範囲内の最新へ上げ `package.json` まで書き換えた（`web/package.json` 40 行 ・lock 881 行の差）。すぐに `git show HEAD:<path>` で 2 ファイルを戻し、`--frozen-lockfile` で入れ直してから元の形で取り直した。lock を手で直すことはしていない（ツールで生成する規約）。⇒ `@babel/runtime` の patch 版 1 件はそのまま残し、ここに明記した。**レビュー高-3 で開発者の事後承認を得た（§2.2）。**
- 新しく入った推移依存のライセンス（`npm view <pkg> license`）: vitest ・@vitest/* ・chai ・tinyexec ・obug ・@standard-schema/spec ・std-env ・es-module-lexer ・tinyrainbow ・nwsapi ・@babel/runtime ＝ MIT ／ source-map-js ＝ BSD-3-Clause。**すべて許可の範囲。**
- `go.mod` ・`go.sum` ・`internal/`: `git diff --stat d783e3f -- internal/ go.mod go.sum` → **空**。
- **`importers:` 節の差**（レビュー中-2 で足した確かめ。`git diff d783e3f -- web/pnpm-lock.yaml` の `importers:` の hunk）: 2 か所だけ。(a) `vitest` の specifier と版（行 1）／ (b) **本番の依存 `@hookform/resolvers` 5.9.1 の解決の文字列に `(@standard-schema/spec@1.1.0)` が付いた**。版は同じで、vitest 4 が `@standard-schema/spec` を木へ入れたため、resolvers の任意の peer が満たされるようになった。`@standard-schema/spec`（MIT）を参照するのは resolvers の `.d.ts` だけで、`.js` ・`.mjs` ・`.cjs` には 1 件も無い（`grep -rl "@standard-schema/spec" <resolvers の実体> --include=*.js --include=*.mjs --include=*.cjs` → 0 件）。アプリが import するのは `@hookform/resolvers/zod` だけ（`grep -rn "@hookform/resolvers/" web/src`）。⇒ **配布物の JS は変わらない**（ビルドの出力を前後で比べてはいない）。

### 4.3 行 1 の型の追随（テストの挙動は変えていない）

vitest 4 へ上げた直後、`pnpm lint`（`tsc --noEmit`）が **EXIT=2・`error TS` 5 件**（`vite.config.ts` 1 ＋ テスト 2 ファイル 4）で落ちた（Vitest 全数は緑のまま）。

| 箇所 | 原因 | 直し方 |
|---|---|---|
| `web/vite.config.ts:85` | 4 系では `/// <reference types="vitest" />` が `test` キーの型を足さない | `/// <reference types="vitest/config" />` |
| `ModifiersEditor.test.tsx:58-59` ・`TrashListRow.test.tsx:92-93` | `ReturnType<typeof vi.fn>` が `Mock<Procedure \| Constructable>` になり、型付きのコールバック props へ渡せない | `Mock<ComponentProps<typeof X>["onY"]>` を明示（`import type { ComponentProps } from "react"` ・`type Mock` を足した） |

- 同じ書き方（`ReturnType<typeof vi.fn>`）は他に 8 行あるが、型付きの props へ渡していないため赤にならず、直していない（`git grep -n "ReturnType<typeof vi.fn>" d783e3f -- web/src` → 11 行。直したのはこのうち 3 行〔`ModifiersEditor` 1 行に 2 か所 ・`TrashListRow` 2 行〕、今は `grep -rn` で 8 行）。★段 1 で数えたときは `\| head -10` で切っており、10 行と誤って数えていた（レビュー低-1 で是正）。
- 直した後: `pnpm lint` EXIT=0（`error TS` 0 件）・`pnpm typecheck:e2e` EXIT=0 ・`check-import-order.sh` EXIT=0（「ベースラインどおり(増加なし)」）。

### 4.4 行 6a の実測（`dependency-pin-ops.md` §4 段 1「外して 1 度動かす」）

- override の行を消しただけでは lock は 2.2.25 のまま（jsdom の `^2.2.12` を満たすため）。`pnpm update nwsapi` で範囲内の最新 2.2.28 へ上げた。lock の集合の差は `nwsapi@2.2.25 → 2.2.28` だけ。
- `make test-web` → **EXIT=0 ・255 files / 3349 tests ・Duration 116.53s**（外す前〔行 1 の後〕117.70s ／ 着手時 122.44s）。`FAIL` ・`Test timed out` の行は 0 件。
- ⇒ `M28-03` の 59 件のタイムアウトは再現しない。§4 段 3 により撤去し、台帳を「解除済み」にした（行は消していない）。6b（jsdom 29）は要らなくなった。
- **推測：回帰が上流 2.2.28 で直ったのか、同じサブで上げた vitest 4 で消えたのかは切り分けていない。** 台帳の理由欄にもそう書いた。

### 4.5 Vitest 4 の `restoreAllMocks` の意味の変化（レビュー中-1 の取り込み）

- 3.2.7 の `vi.restoreAllMocks()` は `vi.fn()` の呼び出し履歴も消していたが、4.1.11 は `vi.spyOn` の復元だけをする（レビュー担当が `@vitest/spy` の両版のソースを読み比べた）。⇒ `afterEach(() => vi.restoreAllMocks())` だけで後始末しているテストでは、**前のテストの呼び出しが残り、「呼ばれた」の検査が素通りしうる**（緑のまま検出力だけが落ちる型）。
- 規模: `restoreAllMocks` を使うテストは 33 ファイル、そのうち `clearAllMocks` ・`resetAllMocks` ・`mockClear` ・`mockReset` を併用しないものは 31 ファイル（`grep -rln restoreAllMocks web/src | xargs grep -L -E "clearAllMocks|resetAllMocks|mockClear|mockReset" | wc -l`）。★`99092e8` のコミットメッセージは 33 を「restoreAllMocks だけで後始末しているテスト」と書いたが、正しくは使う側が 33 ・それだけに頼る側が 31 である。
- 直し方: `web/vite.config.ts` の `test` に `clearMocks: true`（各テストの前に全モックの呼び出し履歴を消す）。案＝(a) 設定 1 行 ／ (b) 31 ファイルへ `clearAllMocks` を足す。(a) は 1 か所で 3.x の「履歴は持ち越さない」を全ファイルへ戻せ、今後足すテストにも効く。(b) は差分が 31 ファイルに広がる。⇒ (a)。
- **破壊確認**: 1 本目で `fn()` を呼び、2 本目で `expect(fn).toHaveBeenCalledTimes(0)` を見る使い捨てのテスト（`afterEach` で `vi.restoreAllMocks()` だけ）を `web/src/` に置き、`clearMocks: true` あり＝`Tests 2 passed (2)`（EXIT=0）／ 設定から 1 行消した状態＝`Tests 1 failed | 1 passed (2)`（EXIT=1）を確かめ、設定を戻して使い捨てのテストを消した（`git status --short` に残っていない）。
- `clearMocks` は実装（`mockReturnValue` 等で差し替えた中身）は戻さない。3.x の `restoreAllMocks` は `vi.fn()` の実装も初期へ戻していたので、**テストの中で差し替えた実装が次のテストへ持ち越される差は残る**。今の全数は緑（§5）で、持ち越しに頼って緑になっている例は抜き取りでは見つかっていない（レビュー担当）。全数の確認は設計伝達レポート §4 の候補にする。`mockReset` の意味の変化（4 系は `vi.fn(impl)` の impl へ戻す）も同じ族。
- Vitest 全数（設定を足した後）: EXIT=0 ・255 files / 3349 tests。

## 5. 段 (ii) のテスト（逐語。レビュー取り込み〔`99092e8` ・`f2a2f8c`〕の後の最終・前景の順）

各コマンドの出力をファイルへ全量落とし、`echo "EXIT=$?"` を別に取った。下は終了コードと各ファイルの末尾そのもの。

```
$ cat exits.txt
GO_EXIT=0
GO_NODEBUG_EXIT=0
WEB_EXIT=0
E2E_EXIT=0

$ tail -n 3 go.txt            # make test-go-debug
ok  	github.com/plexiblinp/tacpendium/internal/service/validation	0.004s
ok  	github.com/plexiblinp/tacpendium/internal/testutil/dbtest	0.537s
?   	github.com/plexiblinp/tacpendium/internal/testutil/usertest	[no test files]
$ grep -cE "^--- FAIL" go.txt ; grep -cE "^ok " go.txt
0
71

$ grep -cE "^--- FAIL" go-nodebug.txt ; grep -cE "^ok " go-nodebug.txt     # make test-go
0
70

$ tail -n 5 web.txt           # make test-web
 Test Files  255 passed (255)
      Tests  3349 passed (3349)
   Start at  11:42:12
   Duration  117.30s (transform 11.53s, setup 0ms, import 72.10s, tests 103.26s, environment 128.89s)

$ tail -n 3 e2e.txt           # make e2e

  463 passed (9.8m)
E2E ports: free (47390 5273 48390 49390)
```

- **基準値と同じ件数**（Go 71 ・Vitest 255 / 3349 ・E2E 463）。
- `make test-web-related F=src/lib/browser-storage.ts` → EXIT=0 ・56 files / 897 tests（vitest 4 でも `related` が動くことの確認。`Makefile` の注記を直したため）。
- 型: `pnpm lint` EXIT=0 ／ `pnpm typecheck:e2e` EXIT=0。

### 5.1 `pnpm audit` と `/app_build_check`（変更の後・逐語）

```
$ cd web && pnpm audit   # EXIT=1
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ high                │ braces vulnerable to stack-exhaustion denial of        │
│                     │ service through deeply nested patterns                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ braces                                                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ <=3.0.3                                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ <0.0.0                                                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ chokidar@3.6.0 > braces@3.0.3                          │
│                     │                                                        │
│                     │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ fast-glob@3.3.3 > micromatch@4.0.8 > braces@3.0.3      │
│                     │                                                        │
│                     │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ micromatch@4.0.8 > braces@3.0.3                        │
│                     │                                                        │
│                     │ ... Found 6 paths, run `pnpm why braces` for more      │
│                     │ information                                            │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-vfj7-8cjw-p6xm      │
└─────────────────────┴────────────────────────────────────────────────────────┘
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ moderate            │ React Router: Open redirect via backslash in <Link>    │
│                     │ and useNavigate (CVE-2025-68470 bypass)                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ react-router                                           │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ >=6.0.0 <7.18.0                                        │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=7.18.0                                               │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > react-router-dom@6.30.6 > react-router@6.30.6      │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-wrjc-x8rr-h8h6      │
└─────────────────────┴────────────────────────────────────────────────────────┘
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ moderate            │ React Router: Arbitrary Constructor Injection via      │
│                     │ deserializeErrors() in React Router SSR Hydration      │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ react-router                                           │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ >=6.4.0 <7.18.0                                        │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=7.18.0                                               │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > react-router-dom@6.30.6 > react-router@6.30.6      │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-337j-9hxr-rhxg      │
└─────────────────────┴────────────────────────────────────────────────────────┘
┌─────────────────────┬────────────────────────────────────────────────────────┐
│ moderate            │ PostCSS: Quadratic complexity in flat selector parsing │
│                     │ allows CPU exhaustion                                  │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Package             │ postcss-selector-parser                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Vulnerable versions │ <7.1.6                                                 │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Patched versions    │ >=7.1.6                                                │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ Paths               │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ postcss-nested@6.2.0 > postcss-selector-parser@6.1.4   │
│                     │                                                        │
│                     │ . > tailwindcss-animate@1.0.7 > tailwindcss@3.4.19 >   │
│                     │ postcss-selector-parser@6.1.4                          │
│                     │                                                        │
│                     │ . > tailwindcss@3.4.19 > postcss-nested@6.2.0 >        │
│                     │ postcss-selector-parser@6.1.4                          │
│                     │                                                        │
│                     │ ... Found 4 paths, run `pnpm why                       │
│                     │ postcss-selector-parser` for more information          │
├─────────────────────┼────────────────────────────────────────────────────────┤
│ More info           │ https://github.com/advisories/GHSA-rj75-hqrm-r3gf      │
└─────────────────────┴────────────────────────────────────────────────────────┘
4 vulnerabilities found
Severity: 3 moderate | 1 high

$ APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh   # EXIT=2
アプリビルド前 サプライチェーン安全確認  (2026-10-11 11:12)
  WAIT 閾値: high 以上

=== 1. Go 依存の整合性 (go mod verify) ===
  OK: all modules verified

=== 2. Go 既知脆弱性 (govulncheck) ===
    govulncheck: fetching vulnerabilities: Get "https://vuln.go.dev/index/modules.json.gz": Forbidden
  実行エラー(ネットワーク/FW で vuln.go.dev に到達できない可能性)→ SKIP

=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
  検出: critical=0 high=1 moderate=3 low=0
  詳細は: (cd web && pnpm audit) / 個別調査は pnpm why <pkg>

=== 総合判定 ===
WAIT
  閾値(high)以上の脆弱性または整合性の問題があります。ビルド前の対応を推奨します。
  ※ 本チェックは「既知 CVE + 整合性」の確認です。公開直後の速報的な侵害までは
    カバーしません。必要なら AI プロンプト版の併用を検討してください。
```

- **9 件 → 4 件**（critical 0 ・high 1 ・moderate 3）。残る 4 件は容認の行 3 ・4 ・5（react-router 2 件）だけで、提案の表どおり。
- `/app_build_check` は **WAIT のまま**（high の braces に修正版が無いため）。Go の脆弱性 DB には今回も届かなかった。

### 5.2 常設の検査（`check-artifact-integrity.sh` を 1 本目に。リリース系の 5 本は除く）

完了報告を書く前の値。**完了報告を入力に取る 3 本（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh`）は、書いた後の値を §11 に書く。**

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
```

- 情報提供型の注記: `check-derived-docs` は `code-facts.md` ・`docs-map.md` ・`retrospective-digest*` を「陳腐化疑い」とした（再生成は設計卓の手番＝`D-979`。本サブでは再生成しない）。`check-doc-inventory` の「型に無いファイル 1 件」は `docs/progress/M48-08-alias-collisions-report.md` で、本サブより前から在る。

## 6. ■ 併せて更新が要るもの

- **消費した番号**: なし（CHANGE ・マイグレとも）。
- **版を上げた文書の参照元**: `dependency-pin-ops.md` を 1.3.0 → 1.4.0 にした。同書の版を写している箇所を `grep -rn "dependency-pin-ops" --include=*.md docs .claude AGENTS.md` で拾った。版の番号まで写しているのは **`docs/handover/docs-map.md:56`（1.3.0）だけ**で、同書は派生資料であり再生成は設計卓の手番（`D-979`）。`parallel-board.md` の当たりは裁定の記録で、版を写していない。あわせて、同書の末尾の「以上」行は旧来から v1.1.0 のままで、本サブでは触れていない（既存の不整合として設計伝達レポート §4 に書く）。
- **`Makefile:164`**: 「Vitest 3.2.7 の標準機能」を直した（`f765c18`）。
- **`docs/process/rules-work-map.md` §2.5**: 所要時間の目安（Vitest 全数 95.7 秒・234 ファイル）は 2026-09-23 の計測で、今回は 255 ファイル ・約 117 秒。目安の更新は本サブの範囲外（計測の日付つきの値なので失効ではない）。
- **`DES-001`**: Vitest を版なしで書いている（`docs/design/01-tech-stack.md:129`）ため、当たらない見込み。判断は設計卓（設計伝達レポート §1）。
- **`rules-dependency-policy.md` の 5 件の表**: 確認日を進める原稿は設計伝達レポート §1 へ（本書は直さない＝指示書 §1.3）。
- **`progress-log.md` の索引行**: 追記済み（§11.3）。**設計伝達レポート**: `docs/handover/design-reports/20261011-m45-05-design-exceptions.md` に作成済み（本報告の後のコミット）。

## 7. 台帳に無い下限引き上げ型の override 4 件（設計卓へ判断を求める材料）

開発者と相談し、**台帳には足さず、行 6 の後の事実をそろえて設計卓に判断を求める**ことにした（§2.2）。行 6 の後の事実:

| override | 入れた手番（`progress-log-phase2.md:502-505`） | 今の解決版 | 引く者（`pnpm why`） | 親の要求 | 今も当たるか |
|---|---|---|---|---|---|
| `ws@>=8.0.0 <8.21.0` → `>=8.21.0` | フェーズ2。jsdom 25 経由の high | 8.21.3 | jsdom 25.0.1（vitest 4.1.11 は peer の jsdom 経由） | jsdom 25 は `^8.18.0` | **当たる**（親の要求の下限が脆弱な範囲に掛かっている。lock を作り直すと最新を選ぶので実質は保険） |
| `form-data@>=4.0.0 <4.0.6` → `>=4.0.6` | 同上 | 4.0.6 | 同上 | jsdom 25 は `^4.0.0` | **当たる**（同上） |
| `esbuild@<0.25.0` → `>=0.25.0` | 同上。当時から「防御的・no-op」と記録 | 0.25.12 | vite 6.4.3 ・plugin-react ・vitest | vite 6.4.3 は `^0.25.0` | **当たらない**（親が最初から 0.25 系を要求する） |
| `@babel/core@<7.29.6` → `^7.29.6` | 同上。plugin-react 経由の low | 7.29.7 | `@vitejs/plugin-react` 4.7.0 | `^7.28.0` | **当たる**（7 系の中の底上げ） |

- **6b（jsdom 29）を実施していないので、ws ・form-data の 2 件は今も効いている。** jsdom 27 以降は ws も form-data も引かない（`npm view jsdom@29.1.1 dependencies`）。⇒ jsdom を上げる手番が来れば、2 件は何にも当たらなくなる。
- **台帳の性質との違い**: 台帳 #1（nwsapi）は上限を切って特定の版へ戻す型＝更新を止める。4 件は下限だけを上げる型＝上流が上がればそのまま上がる。`D-750` も「既存 4 件はすべて下限引き上げ型」として区別している。
- **案**: A＝台帳には足さず、この材料だけを残す（製造の推し）／ B＝台帳に「下限引き上げ型」として 4 行足す ／ C＝A に加え、当たらない override（今は esbuild。jsdom を上げた後は ws ・form-data も）を外す。

## 8. 判断したこと（複数案と選定の理由）

1. **行 6 は 6a で止めた。** 案＝(a) 外して 1 度動かす ／ (b) 先に jsdom 29 へ上げる。(a) は台帳の手順（§4 段 1）そのもので、依存を 1 つ（nwsapi の patch 版）しか動かさない。(a) が緑だったので (b) の依存の変更を足さなかった。
2. **`@babel/runtime` 7.29.10 は残した**（§4.2）。案＝(a) 残して明記 ／ (b) lock を手で直す ／ (c) 別の update の形を探す。(b) は規約違反（lock はツールで生成）、(c) は 1 回試して全依存を動かしたので戻した。patch 版 ・テスト専用で、(a) にした。
3. **型の追随は赤になった 5 件（設定 1 ・テスト 4 か所）だけを直した**（§4.3）。同じ書き方の残り 8 行は赤にならないので触らない（最小の追随）。
4. **台帳 #2（toolchain）は外して動かさなかった。** ツールチェインの版は `dependency-pin-ops.md` §3.2 の契機で上げる話であり、§4 段 1 の「外して 1 度動かす」の対象と読まなかった（台帳の状態欄にも書いた）。

## 9. 否定形確認（指示書 §4.3：「依存の待ちは、待っていれば誰かが見る」）

待ちの条件を書いた所を走査した。コマンド＝`grep -rn "nwsapi\|tinypool\|react-router-v7\|pnpm-audit-wait\|deps-upstream-stale" --include=*.md docs/process docs/handover/followup-backlog.md` と、コードのコメント `grep -rn "nwsapi" web/src web/e2e Makefile`。

| 待ちの条件を書いた所 | 書かれた条件 | 今の事実 |
|---|---|---|
| `dependency-pin-ops.md` §2 #1 | jsdom が `nwsapi ^2.3` を要求する版へ上がれば自己解除 | **来ない条件だった**（jsdom 27 以降は nwsapi に依存しない）。状態は「未実査」のまま 2026-09-06 から 1 か月放置。⇒ 実測で外した |
| `dependency-pin-ops.md` §2 #2 | 言語版を上げる手番で見直す | 状態は「未実査」だったが、実物（`go.mod:5`）は在った。⇒ 「運用中」に |
| followup `nwsapi-pin-removal-condition`（`followup-backlog.md:1378`） | 「次に `pnpm update` を回すサブ」・撤去条件 2 つ | 2 つ目の条件（「2.2.26 以降で性能が戻る」）が成立した。⇒ 閉じる候補（設計伝達レポート §4。本サブは同ファイルを編集しない） |
| followup `pnpm-audit-wait-frontend-deps` | 修正版は 7 系の react-router を待つ | react-router の 2 件は残る（容認・`react-router-v7-major-bump` へ）。**待っている間に勧告は 2 件 → 9 件に増えていた**（tinypool の critical 2 など）。⇒ `pnpm audit` を回す手番が無かった |
| `rules-dependency-policy.md` の 5 件の表 | Go 2 件は `APP_CHECK_GO_VULN=1` で開発者の環境から確かめる | まだ確かめられていない（今回も届かなかった） |
| `web/src/features/keyboard/editableFocus.ts:19` | 「jsdom（nwsapi）が `:read-write` を解釈する」 | jsdom 25 は今も nwsapi を使うので正しい。jsdom 27 以降へ上げるときは失効する（設計伝達レポート §4） |

## 10. 推測で進めた点

- コミットの分け方と順番（§4.1。指示書 §9.2 が推測を許す）。
- SQLite の版をアプリ自身の接続ではなく同じドライバ版で測ったこと（§3.6）。
- nwsapi の回帰が消えた理由を切り分けていないこと（§4.4）。

## 11. Phase B〜D（レビュー・取り込み・記録）

### 11.1 Phase B（レビュー）

- fresh subagent（`general-purpose`。fork ではない）がレビューした。報告＝`docs/progress/m45-05-review.md`。
- **集計＝高 3 ／ 中 2 ／ 低 5 ＝全 10 件・採用 10 ／ 不採用 0・「高」の不採用 0 件・再レビュー往復 0 回（上限 2）。**

### 11.2 Phase C（取り込み・自動トリアージ）

| 指摘 | 採否 | 理由 ・何をしたか |
|---|---|---|
| 高-1 `rules-work-map.md:133` の「Vitest 3.2.7」 | 採用 | 失効した記述（優先度の較正どおり高）。版の固有名を外し、4.1.11 で `--passWithNoTests=false` が 0 件で赤（EXIT=2・`No test files found, exiting with code 1`）を実測して書いた（`f2a2f8c`） |
| 高-2 `dependency-pin-ops.md` の前置き ・§6-3 ・末尾の版 | 採用 | 台帳を埋めた後も「本表は空」「誰が埋めるか」が残っていた。前置きに 2026-10-11 の注記、§6-3 を決着、末尾を v1.4.0 に（`f2a2f8c`） |
| 高-3 `@babel/runtime` 7.29.10 が表に無い | 採用（開発者の事後承認） | 製造は外せない（lock を手で直さない）。開発者へ聞き「事後承認する」を得て §2.2 に逐語で引いた |
| 中-1 Vitest 4 の `restoreAllMocks` の意味の変化 | 採用 | 破壊確認で実在を確かめた（§4.5）。`test.clearMocks: true` で履歴の持ち越しを止めた（`99092e8`）。実装の持ち越しの全数確認は設計伝達レポート §4 の候補 |
| 中-2 lock の差を `packages:` しか見ていない | 採用 | `importers:` の差を確かめ、`@hookform/resolvers` の peer の変化を §4.2 と表紙に書いた。配布物の JS が変わらないことは grep で確かめた |
| 低-1 件数の食い違い | 採用 | §4.3 ・§8-3 を 5 件（設定 1 ・テスト 4 か所）、grep を 11 行 → 8 行に直した。段 1 の `head -10` での数え違いも書いた |
| 低-2 §3.6 の理由付け | 採用 | 「import できない」をやめ、「作業ツリーを汚さない形を選んだ」に直した |
| 低-3 `combo.link` の `href` の経路 | 採用 | §3.3 の走査に 1 行足した（結論は変わらない） |
| 低-4 §5 が要約の行 | 採用 | 最終の段 (ii) を出力の末尾そのままで貼り直した |
| 低-5 台帳 #1 の取り消し線の言い過ぎ | 採用 | 「書かれた引き金は来ない見込みだった」に弱めた（`f2a2f8c`） |

- 取り込みの後に段 (ii) を全数で回し直した（§5）。基準値と同じ件数で緑。
- 同じ採否と理由を、レビュー報告の末尾「## 取り込み結果（自動トリアージ）」にも書いた。

### 11.3 Phase D（記録）

- `docs/progress/progress-log.md` の末尾へ索引行 `### M45-05: …（2026-10-11）` を**追記済み**（結果 ／ 報告 ／ ★横断課題 4 点）。
- 完了報告 ・レビュー報告 ・索引行を書いた**後に**回し直した検査:

```
check-artifact-integrity EXIT=0
check-progress-log-index EXIT=0      # 「OK  検査した 179 件すべてが progress-log に現れる(ALLOW 除外 22 件)」
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0           # 「型に無いファイル 1 件」= docs/progress/M48-08-alias-collisions-report.md(本サブ以前から在る)
check-stop-discipline EXIT=0
check-doc-refs EXIT=0
```

- `check-md-emphasis.sh` へ渡したファイル（この手番で作った ・書き足した報告）: `M45-05-completion-report.md` ・`m45-05-review.md` ＝ どちらも EXIT=0 ・検出 0 行。
- 設計伝達レポートは `docs/handover/design-reports/20261011-m45-05-design-exceptions.md` に作る（本報告の後の手番）。
- 停止規律: 再レビュー往復 0 回。未解消のまま停止した項目は無い（§J 行の原稿なし）。

## 12. 変更の統計（`git diff --stat d783e3f`。レビュー取り込みの後・完了報告とレビュー報告のコミット前）

```
 Makefile                                           |   4 +-
 docs/process/dependency-pin-ops.md                 |  16 +-
 docs/process/rules-work-map.md                     |   2 +-
 docs/progress/M45-05-completion-report.md          | 574 +++++++++++++++++++++
 web/package.json                                   |   5 +-
 web/pnpm-lock.yaml                                 | 303 +++++------
 .../combo/components/ModifiersEditor.test.tsx      |   7 +-
 .../combo/components/TrashListRow.test.tsx         |   7 +-
 web/vite.config.ts                                 |   6 +-
 9 files changed, 719 insertions(+), 205 deletions(-)
```

- 新しく作ったファイルは完了報告（`+` だけ。deletions 0）。このあとレビュー報告 `m45-05-review.md`（新規）・設計伝達レポート（新規）・`progress-log.md` への追記が加わる。deletions が多いのは lock で、vitest 3 の部分木（tinypool ・vite-node 等）が抜けたため。
- `git diff --stat d783e3f -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/` は空ではない（`web/` に触れた）。⇒ E2E 全数を回した（§5）。
- `git diff --stat d783e3f -- docs/design docs/handover/followup-backlog.md` → 空。

## 13. 設計卓の返答への追補（2026-10-11）

設計卓の返答（2026-10-11）を受けて、同じブランチへ追補した。

| 返答 | したこと | コミット |
|---|---|---|
| 1 override 4 件＝案 B ＋ esbuild の撤去 | `esbuild` の override（入れた時から当たっていなかった）を撤去。lock の `packages:` 集合の差は 0（esbuild は 0.25.12 のまま）・lock の差は `overrides:` の 1 行だけ。台帳 `dependency-pin-ops.md` を 1.5.0 にし、#3 ws ・#4 form-data ・#5 @babel/core（由来の GHSA は npm の勧告 API で確かめた ・今の解決版 ・撤去条件「上流の依存の範囲が脆弱な版を含まなくなったら外す」）と #6 esbuild（解除済み）を足した | `0ceb8fa` ・`c935170` |
| 2 `@babel/runtime` 7.29.10 | **開発者が 2026-10-11 に事後承認し（§2.2）、設計卓が 2026-10-11 に受理した。** | 本節のコミット |
| 3 CHANGE | 不要（`DES-001` は Vitest を版なしで書いている） | — |
| 4 Vitest 4 のモック | `web/CLAUDE.md` に §4「Vitest のモック（4 系）」を新設（3 文）。`SUPP-001` には書かない | `6493154` |
| 5 ・6 | 原稿は設計伝達レポート §4-2 ・§1-4 に残した（設計卓が受理の手番で書く） | — |
| 7 `/app_build_check` の WAIT | 本サブでは直さない（M53）。出続ける ID の材料を設計伝達レポート §4-5 に足した | `1af7ad5` |

### 13.1 esbuild の撤去の後の段 (ii)（逐語・前景の順）

```
$ cat exits.txt
GO_EXIT=0
GO_NODEBUG_EXIT=0
WEB_EXIT=0
LINT_EXIT=0
TYPECHECK_E2E_EXIT=0
E2E_EXIT=0

$ grep -cE "^--- FAIL" go.txt ; grep -cE "^ok " go.txt                 # make test-go-debug
0
71
$ grep -cE "^--- FAIL" go-nodebug.txt ; grep -cE "^ok " go-nodebug.txt # make test-go
0
70
$ grep -c "error TS" lint.txt ; grep -c "error TS" tce2e.txt            # pnpm lint / pnpm typecheck:e2e
0
0

$ tail -n 4 web.txt           # make test-web
 Test Files  255 passed (255)
      Tests  3349 passed (3349)
   Start at  13:48:10
   Duration  124.09s (transform 12.21s, setup 0ms, import 76.00s, tests 104.72s, environment 140.81s)

$ tail -n 3 e2e.txt           # make e2e

  463 passed (9.8m)
E2E ports: free (47390 5273 48390 49390)

$ cd web && pnpm audit | tail -n 2     # EXIT=1(4 件のまま)
4 vulnerabilities found
Severity: 3 moderate | 1 high
```

- 基準値と同じ件数（Go 71 ・Vitest 255 / 3349 ・E2E 463）。

### 13.2 開発者の環境での Go の脆弱性（指示書 §3.3-7）と行 9 ・行 10

- 開発者が devContainer（`go version go1.26.8 linux/amd64`）で回した結果:
  - スクリプト（`APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh`）は「Your code is affected by 10 vulnerabilities from the Go standard library. This scan also found 1 vulnerability in packages you import and 3 vulnerabilities in modules you require, but your code doesn't appear to call these vulnerabilities.」と出した。
  - **ただしスクリプトは govulncheck の出力を `tail -25` で切っており**（`scripts/app-build-supplychain-check.sh:82`）、ID と修正版の行が見えなかった。
  - そこで `govulncheck ./... > tmp/govuln.txt 2>&1` を回してもらった（EXIT=3 ・820 行）。`grep -nE "GO-20[0-9]{2}-[0-9]+|Found in|Fixed in"` の結果は次のとおり（開発者が貼った出力の要約。全量は開発者の手元の `tmp/govuln.txt`）。

| ID | 見つかった版 → 修正版（標準ライブラリ） | 見つかった版 → 修正版（x/net） |
|---|---|---|
| GO-2026-6617 | net/http@go1.26.8 → go1.26.9 | x/net@v0.58.0 → v0.60.0 |
| GO-2026-6613 | net/http@go1.26.8 → go1.26.9 | — |
| GO-2026-6612 | net/http@go1.26.8 → go1.26.9 | x/net@v0.58.0 → v0.60.0 |
| GO-2026-6611 | net/http@go1.26.8 → go1.26.9 | x/net@v0.58.0 → v0.60.0 |
| GO-2026-6610 | net/http@go1.26.8 → go1.26.9 | x/net@v0.58.0 → v0.60.0 |
| GO-2026-6609 | net/http@go1.26.8 → go1.26.9 | — |
| GO-2026-6608 | net/textproto@go1.26.8 → go1.26.9 | — |
| GO-2026-6607 | crypto/tls@go1.26.8 → go1.26.9 | — |
| GO-2026-6605 | net/http@go1.26.8 → go1.26.9 | — |
| GO-2026-6603 | net/http@go1.26.8 → go1.26.9 | x/net@v0.58.0 → v0.60.0 |

- **lumberjack ・pkg/browser**: 「コードから呼ばれている」10 件の中に無い。呼ばれていない 4 件（import 1 ・require 3）の ID は今回の grep の範囲に出ていない（`-show verbose` が要る）。⇒ **第三者のモジュール 2 件は「呼ばれている脆弱性は無い」までは言えるが、「脆弱性 0 件」とは言えない。**
- 開発者は 2026-10-11 に行 9 ・行 10 を承認した（AskUserQuestion の回答「9 と 10 を本サブで実施」）:

| 行 | 依存 | 前 → 後 | コミット |
|---|---|---|---|
| 9 | `go.mod` の `toolchain` | go1.26.8 → **go1.26.9**（言語版 `go 1.26.4` は据え置き） | `b94effb` |
| 10 | `golang.org/x/net`（indirect） | v0.58.0 → **v0.60.0** | `863d027` |

  - 行 10 に連れて上がったもの: `x/crypto` 0.56 → 0.57（indirect）・`x/sys` 0.47 → 0.48（indirect）・**`x/text` 0.41 → 0.42（direct）**。x/net v0.60.0 の `go.mod` の要求に合わせた（`go get` ＋ `go mod tidy`）。ライセンスは BSD-3-Clause。`go mod verify` は all modules verified。
  - 行 9 で版の写しを揃えた: `.devcontainer/Dockerfile` の `ARG GO_VERSION` ・`devcontainer.json` ・`mobile-preview/devcontainer.json` ・`AGENTS.md` §2 ・台帳 #2。**`docs/design/01-tech-stack.md`（`DES-001`）の 1.26.8 は設計書なので触れていない**（CHANGE の要否は設計卓）。CI は `go-version-file: go.mod` で追従する。
  - devContainer は次のリビルドで 1.26.9 になる（`Dockerfile` は sha256 を版ごとに取得して検証する形）。それまでは `GOTOOLCHAIN=auto` が `toolchain` 行の 1.26.9 を取りに行く。

- 行 9 ・10 の後の段 (ii)（逐語・前景の順・`go version go1.26.9 linux/amd64`）:

```
$ cat exits.txt
GO_EXIT=0
GO_NODEBUG_EXIT=0
WEB_EXIT=0
LINT_EXIT=0
TYPECHECK_E2E_EXIT=0
E2E_EXIT=0

$ grep -cE "^--- FAIL" go.txt ; grep -cE "^ok " go.txt                 # make test-go-debug
0
71
$ grep -cE "^--- FAIL" go-nodebug.txt ; grep -cE "^ok " go-nodebug.txt # make test-go
0
70
$ grep -c "error TS" lint.txt ; grep -c "error TS" tce2e.txt
0
0

$ tail -n 4 web.txt
      Tests  3349 passed (3349)
   Start at  17:06:33
   Duration  124.50s (transform 11.95s, setup 0ms, import 77.18s, tests 99.69s, environment 142.46s)


$ tail -n 3 e2e.txt

  463 passed (9.4m)
E2E ports: free (47390 5273 48390 49390)
```

- 基準値と同じ件数（Go 71 ・Vitest 3349 ・E2E 463）。
- **残り**: 行 9 ・10 の後の govulncheck の再確認は、このセッションからは vuln.go.dev に届かず回せていない。⇒ 開発者の環境で `govulncheck ./...` をもう一度回し、「Your code is affected by 0 vulnerabilities」になることを確かめる必要がある（設計伝達レポート §4-4）。
  - **→ 2026-10-11 に開発者の環境で確認済み（0 件）。§13.4。**

### 13.3 開発者の環境での Vitest（devContainer）

- 開発者が devContainer で `pnpm install --frozen-lockfile` → `make test-web` を回した（逐語）:

```
 Test Files  255 passed (255)
      Tests  3349 passed (3349)
   Start at  16:52:35
   Duration  28.96s (transform 36.97s, setup 0ms, import 157.67s, tests189.68s, environment 214.53s)
```

- クラウドと同じ件数。vitest 4 は devContainer の Node 22 系 ・pnpm 9.13 でも動いた。

### 13.4 行 9 ・10 の後の govulncheck（開発者の環境・2026-10-11）

- 1 回目の再確認（`govuln2.txt`）は `govulncheck: loading packages` で止まった。行 10 で上げたモジュール（`x/sys@v0.48.0` ・`x/crypto@v0.57.0` ・`x/net@v0.60.0` ・`x/text@v0.42.0`）を `proxy.golang.org` から取れず、`dial tcp 142.251.24.141:443: connect: no route to host` だった。⇒ 脆弱性の判定までは行っていない。
- devContainer のファイアウォールの許可 IP を取り直してから回し直した（開発者の出力の逐語・抜粋）:

```
$ sudo /usr/local/bin/init-firewall.sh refresh; echo "REFRESH_EXIT=$?"
...
Resolving proxy.golang.org...
Adding 142.251.23.141 for proxy.golang.org
Resolving sum.golang.org...
Adding 142.250.21.141 for sum.golang.org
...
Resolving vuln.go.dev...
Adding 34.117.213.18 for vuln.go.dev
...
REFRESH_EXIT=0
$ tail -n 5 /tmp/init-firewall-refresh.log
tail: cannot open '/tmp/init-firewall-refresh.log' for reading: No suchfile or directory
$ go mod download; echo "DOWNLOAD_EXIT=$?"
DOWNLOAD_EXIT=0
$ govulncheck ./... > tmp/govuln3.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ cat tmp/govuln3.txt
=== Symbol Results ===

No vulnerabilities found.

Your code is affected by 0 vulnerabilities.
This scan also found 0 vulnerabilities in packages you import and 1
vulnerability in modules you require, but your code doesn't appear to call these
vulnerabilities.
Use '-show verbose' for more details.
```

- **行 9 ・行 10 で、コードから呼ばれていた 10 件（標準ライブラリ）＋ 6 件（x/net）はすべて解消した。** 残る「呼ばれていない 1 件」は、恒久の `GO-2026-5932`（x/crypto の openpgp）の見込み（推測。`-show verbose` は回していない。followup `x-crypto-openpgp-permanent-vuln-finding`）。
- **lumberjack ・pkg/browser も「コードから呼ばれている脆弱性なし」**（2026-10-11）。
- **ついでに分かったこと**: `proxy.golang.org` の IP は、失敗した 142.251.24.141 から 142.251.23.141 に変わっていた。定期の取り直しのログ（`/tmp/init-firewall-refresh.log`）が無く、`devcontainer.json:61` の 60 秒ごとの refresh が動いていない見込み（推測）。devContainer の運用の話で本サブの範囲外 ⇒ 設計伝達レポート §4-6 に followup の候補として書いた。

