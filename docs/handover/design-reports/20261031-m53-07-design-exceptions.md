# 設計伝達レポート（例外レポート） — `M53-07`（凍結の解除の後の依存の更新）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-31。`/ipf M53-07` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M53-07-dependency-updates-after-unfreeze.md` v1.1.0 |
| 実装コミット | ブランチ **`claude/ipf-m53-07-fw933y`**。着手基点 `9a1b3c2`。実装 2（`659b3e9` vite ・`9a5cd2d` 除外の一覧）＋ 取り込み ＋ docs |
| 関連 | 完了報告 `docs/progress/M53-07-completion-report.md` ／ レビュー `docs/progress/m53-07-review.md` |
| レビュー集計 | 高 2 / 中 3 / 低 3 ＝ 全 8 件・採用 8 / 不採用 0・「高」の不採用 0 件・再レビュー往復 1 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0 ／ マイグレ 0 ／ 新規依存 0 ／ **vite 6.4.3 → 6.4.5**（同じメジャー）。`go.mod` ・`internal/` ・`web/src/` ・`.devcontainer/` ・CI ・`docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認 | 撤退条件 1 に当たった（zod 3 系に修正版なし）。**`D-1229`＝B**（M53-07 は今の範囲 ・zod の行は期限つきで残す ・zod 4 は M53-08 ・vfj7 は外さない） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。

- §2 は **1 件**（§2-1。zod の行の理由の 1 点。容認の結論は変わらない）。
- **最重要は §1-3（棚卸しの表）と §4-2（M53-08 の材料）。** PR の CI は緑（§4-1。[plexiblinp/combomgr#406](https://github.com/plexiblinp/combomgr/pull/406)）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

**DES の反映は要らない**（`DES-001` に vite ・zod のパッチの版は書かれていない＝`grep -n "6\.4\." docs/design/01-tech-stack.md` で 0 件）。以下は受理の判断の材料。

### §1-1 上げた版と lockfile の差

| パッケージ | 前 | 後 | なぜ |
|---|---|---|---|
| `vite`（直接 ・開発） | 6.4.3 | **6.4.5** | 本サブ。`web/package.json` の範囲も `^6.4.3` → `^6.4.5`（§3-2） |
| `rollup` ・`@rollup/rollup-*`（間接） | 4.63.1 | 4.67.2 | vite の依存（`^4.34.9`）を `pnpm update vite` が引き直した。`@rollup/rollup-android-x64` が 1 つ増えた |
| `@types/estree`（間接） | 1.0.9 | 1.0.9 と 1.0.10 | rollup 4.67.2 が `^1.0.10` を要求する |

- 他の直接の依存は動いていない（撤退条件 2 に当たらない）。`--frozen-lockfile` と `pnpm run build` は EXIT=0。

### §1-2 `pnpm audit` の前と後 ・除外の一覧の差

- `pnpm audit`：**11 件 → 6 件**。消えた＝vite の 5 件（587h high ・698v ・r825 ・rq7h moderate ・9jrq low。どれも修正 `>=6.4.4`）。増えた＝0 件。
- 残る 6 件＝zod mrhx（high・容認）／ react-router wrjc ・337j（容認）／ postcss-selector-parser rj75（容認）／ **@vitest/mocker qxg6 ・xp26（moderate・一覧に無い・§4-4）**。
- 除外の一覧：**587h と GO-2026-5932 を外した**。zod の行は D-1229 どおりに書き直した（理由＝実測〔3 系の最新は 3.25.76 ・web/src の 2 か所 ・上限の無い配列は steps ・okiOptions ・modifiers.flags ・直接の入力は利用者自身の画面操作 ・間接の経路＝取り込み〔comboio。利用者が選ぶファイル・1000 行 ・10 MiB の上限〕〕／ revisit＝「M53-08 ／ 期限 2026-11-30 ／ 3 系に当たる、より重い勧告 ／ 入力の経路の変化」）。
- **★レビュー 高-2 で訂正した事実**：D-1229 の文面と M53-05 の行の「勧告の handleArrayResult は zod/v4 の側にあり、組み込みのビルドに 0 件（版の範囲の上だけで当たる）」は**根拠にならない**。3.25.76 の v3 の `ZodArray._parse` も、`.max()` を超えていても全要素を検証し issue を上限なく集める（`web/node_modules/zod/v3/types.js` 1747 行から）。ビルドに 0 件なのは v4 の名前が無いだけである。⇒ **3 系にも同じ振る舞いがあり、容認の根拠は入力の経路だけ**と書いた。D-1229 の指定と違う書き方をした（§2-1）。vfj7 を含む他の 4 行は変えていない。
- 検査（`app-build-supplychain-check.sh`）：587h と GO-2026-5932 は「除外した」にも「一覧に在るが出ていない」にも出ない。破壊確認（587h の行を戻す → 「一覧に在るが出ていない」に出る → 戻した）あり。**govulncheck は本環境で回らない**（vuln.go.dev が Forbidden）⇒ GO-2026-5932 を外した後の Go の判定は PR の CI の `security-vuln` が確かめる（§4-1）。

### §1-3 ★公開リポ `tacpendium` の Dependabot alerts 9 件の棚卸し（§4.4）

- 公開リポの版＝`v0.3.0` の確定 SHA `6830387b`（`D-1182`。本リポの履歴に在る）の lockfile ・`go.mod`。
- 一次情報＝npm の監査 API（GitHub ・osv は本環境から 403）。
- **GitHub の操作はしていない。**

| ID | パッケージ | 経路 | 重さ | 修正 | v0.3.0 | main | 後 | 推す扱い |
|---|---|---|---|---|---|---|---|---|
| GHSA-qxg6-89mg-rqv8 | @vitest/mocker | 間接 ・開発だけ | moderate | 4.1.12 | 4.1.11 | 4.1.11 | 4.1.11 | (ii) 開けておく〔推測：テストの時だけ。直すには vitest の上げ＝範囲外。§4-4〕 |
| GHSA-xp26-3454-mjgp | @vitest/mocker | 同上 | moderate | 4.1.12 | 4.1.11 | 4.1.11 | 4.1.11 | (ii) 同上〔Windows のパスの扱い〕 |
| GHSA-wrjc-x8rr-h8h6 | react-router | 間接 ・配布物に入る | moderate | 7.18.0 | 6.30.6 | 6.30.6 | 6.30.6 | (ii) D-944 の見張り（除外の一覧の理由のまま） |
| GHSA-337j-9hxr-rhxg | react-router | 同上 | moderate | 7.18.0 | 6.30.6 | 6.30.6 | 6.30.6 | (ii) 同上 |
| GHSA-vfj7-8cjw-p6xm | braces | 間接 ・ビルドだけ | high（記録） | 未確認 | 3.0.3 | 3.0.3 | 3.0.3 | (ii)〔推測：npm の監査 API は 3.0.3 に当たる勧告を返さない。Dependabot の画面で状態を確かめてから決める。§4-3〕 |
| GHSA-9969-6676-49h5 | echo/v4（Go） | 直接 ・配布物に入る | 未確認 | 4.16.1 | v4.15.4 | 無い（v5.4.2） | 無い | (i) 次のリリースで直る〔main は echo/v5 v5.4.2。v4.16.1 の修正と同じものが入っている〕 |
| GHSA-f48p-c9v4-h7xv | echo/v4（Go） | 直接 ・配布物に入る | 未確認 | 4.16.1 | v4.15.4 | 無い（v5.4.2） | 無い | (i) 同上 |
| GHSA-h7wr-284f-5qvc | echo/v4（Go） | 直接 ・配布物に入る | 未確認 | 4.16.1 | v4.15.4 | 無い（v5.4.2） | 無い | (i) 同上 |
| GHSA-cxf3-9h37-7rr8 | echo/v4（Go） | 直接 ・配布物に入る | 未確認 | 4.16.1 | v4.15.4 | 無い（v5.4.2） | 無い | (i) 同上 |

- **echo/v4 の 4 件**（2026-10-31 に開発者が公開リポの画面で確かめた）：4 件とも `github.com/labstack/echo/v4`（Go）・修正 4.16.1。v0.3.0 の `echo/v4 v4.15.4` が当たる。**今の main は M53-06 で echo/v5 v5.4.2 へ移り、echo/v4 は依存グラフに無い。** v4.16.0 → 4.16.1 の修正（バックスラッシュのパスの遡り ・decompress の上限 ・body_limit）は v5.4.2 に同じ形で在る（製造が module proxy のソースで比べた。`echo.go:1036-1039` ほか）。⇒ (i) 次のリリースで直る。勧告の本文は 403 で読めず、1 対 1 の対応は推測を含む。Go の DB に別名が無かったのは、GitHub の DB にだけ在る勧告だったため。
- 本サブで塞いだ vite の 5 件は 9 件に入っていない。vite 6.4.5 は次のリリースの同期で公開リポへ届く。

## §2 契約・設計に反する独自判断

### §2-1 zod の行の理由で、D-1229 が挙げた「handleArrayResult は zod/v4 の側でビルドに 0 件」を根拠として書かなかった

- **何に反したか**：`D-1229`（「理由の列を…使い方の事実で書き直す（…勧告の handleArrayResult は zod/v4 の側にあり、組み込みのビルドに 0 件）」）。
- **なぜ**：レビュー 高-2 の指摘を製造が確かめた。3.25.76 の v3 の `ZodArray._parse`（`web/node_modules/zod/v3/types.js` 1747 行から）は、`.max()` を超えた後も全要素を `map` で検証し、issue を上限なく集める。⇒ 勧告の振る舞いは 3 系にもある。ビルドに 0 件なのは v4 の関数名が無いだけである。事実と違う根拠を除外の一覧に残すと、M53-08 の前提や次の容認の判断に複製される。
- **実装**：`scripts/vuln-exclusions.tsv` の GHSA-mrhx の行の reason に、0 件の事実と「振る舞いが無い根拠にはならない」を併記し、「容認の根拠は入力の経路だけ」とした。期限 2026-11-30 ・revisit＝M53-08 は D-1229 どおり。**容認の結論は変わらない。**
- **親の二択**：受理（D-1229 の文面の訂正として記録）か、却下（TSV の reason を D-1229 の文面へ戻す）。

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| # | 点 | 確定 |
|---|---|---|
| 1 | §9.4-1（zod を 3 系で塞げない） | 開発者は (a) と答えたあと、zod 4 を含めるかを設計卓へ照会 → **D-1229＝B** |
| 2 | zod の行の期限 ・revisit | 期限 2026-11-30 は残す ／ revisit＝M53-08（D-1229） |
| 3 | vfj7 の行 | 外さない（D-1229） |
| 4 | 未確認の 4 件の書き方（★後に開発者が画面で確かめ、echo/v4 と分かった） | 「パッケージ未確認（npm の監査 API で 0 件。Go の側と推測）」（D-1229） |

### §3-2 推測で進めた点（指示書 §9.2）

- **`web/package.json` の vite の範囲を `^6.4.5` にした**（`pnpm update` の既定の振る舞い）。指示書 §2.1 の見込みは「範囲の中なら変えない」。残した理由＝範囲の下限で、勧告に当たる 6.4.3 以前への解決を塞げる。同じメジャーの中で、版の固定ではない。却下なら 1 行の差し戻しで済む。
- 棚卸しの表の「推す扱い」の (ii) のうち @vitest/mocker 2 件と vfj7 は推測（各行に明記）。

## §4 設計担当が未把握の残課題・申し送り

- **§4-1 PR の CI（§7.1-4）は済み**（2026-10-31・開発者が確認。[plexiblinp/combomgr#406](https://github.com/plexiblinp/combomgr/pull/406)）：`security-vuln` は緑（判定 CAUTION）＝govulncheck は finding 0 件で **GO-2026-5932 は出ない**（除外の一覧 5 件）・npm の側は high 0（zod は「除外した」）・moderate 2（@vitest/mocker）・**vfj7 は「一覧に在るが出ていない」**。`pr-checks` はすべて緑。
- **§4-2 ★M53-08（zod 4 へ上げる）の材料**（D-1229。Plan の段の実査 2026-10-31）：
  - zod を import するのは **2 ファイルだけ**＝`web/src/features/combo/schema.ts`（164 行）・`web/src/features/tag/hooks/useTagFormDialog.ts`（77 行）。
  - `ComboEditor.tsx:661` が読むのは `parsed.error.issues` の `path` と `message` だけ（`i.path.map(String).join(".")`）。v4 でも同じ形で読める。
  - `@hookform/resolvers` 5.9.1 の peer は `zod: ^3.25.0 || ^4.0.0`（`web/pnpm-lock.yaml`）。resolvers は上げずに済む見込み。
  - テストと E2E は zod の既定の英語メッセージに依存していない（`schema.test.ts` に `Expected` ・`Required` ・`invalid_type` は 0 件）。
  - **壊れうる 3 点**（どれも `schema.test.ts`〔20 件〕・型検査 ・段 (ii) で拾える見込み）：(1) `.min` ・`.max` ・`.refine` の `{ message }` が v4 で非推奨（動きはする。`error` へ）(2) `schema.ts:111` の `required()` が使う `z.ZodTypeAny` の型 (3) nullable な値への `.refine((v) => v != null)` の挙動。
  - 移すと TSV の zod の行を外せる（修正 `>=4.6.6`。今の `latest` は 4.6.7）。
  - 開発者の表明：zod 3 系には修正版が出ないため、もっと重い勧告が出ないかを自動アラートに頼らず自分でも見張る。
- **§4-3 vfj7 の行を外す候補**（D-1229）：検査は前後とも「一覧に在るが出ていない」。npm の監査 API に braces 3.0.3 を当てると返るのは `GHSA-grv7-fg5c-xmjg`（`<3.0.3`）だけ。**ただし公開リポの Dependabot には vfj7 が出ている**（GitHub の DB には在る）。**しかも CI の `vuln-scan.log`（2026-10-22）は vfj7 を検出していた**（`D-1204` (3)＝そのとき followup `vuln-exclusion-stale-ghsa-vfj7` は解消扱い）。⇒ 手元と CI で `pnpm audit` の結果が分かれることがある。**ただし 2026-10-31 の PR の CI でも「一覧に在るが出ていない」だった**（§4-1）⇒ 外す候補として前より強い。⇒ 外すと、npm の DB に再び載ったときに WAIT になる（`pnpm audit` は npm の DB を見る）。開発者が Dependabot の画面の状態を見てから決めるのが安全（推測）。既存 followup `vuln-exclusion-stale-ghsa-vfj7` の更新の材料。
- **§4-3a `docs/process/rules-dependency-policy.md:91` の Dependabot の注記が実測と食い違う**（レビュー 中-3）：同行は「`GHSA-82fw-gwwq-j7x9`（Vitest の mocker）は Dependabot にだけ出る」「`GHSA-vfj7` ・`GHSA-rj75` は逆に `pnpm audit` にだけ出る」（2026-10-12 実査）と書く。今は 82fw が公開リポの 9 件に無く（`D-1225` (3)）、vfj7 は手元の `pnpm audit` に出ず Dependabot に出る。製造は直していない（指示書 §2.2 の変更しないものではないが、§2.1 の範囲の外）。⇒ 設計卓か改善レーンが 2026-10-31 の実測へ直すのが要る。
- **§4-4 @vitest/mocker の 2 件（qxg6 ・xp26）**：moderate ・開発だけ ・修正 4.1.12。vitest 4.1.11 → 4.1.12 以上へ上げれば塞がる（同じメジャー）。本サブは vite ・zod 以外を上げない（§9.1）ため残した。除外の一覧に無く moderate なので、CI は WAIT にならない（閾値は high）。⇒ 新規登録の候補（下の表）。
- **§4-5 D-944 の基準の材料**：本表の「(ii) 開けておく」＝5 件（qxg6 ・xp26 ・wrjc ・337j ・vfj7。vfj7 は判断待ちを含む）／「(i) 次のリリースで直る」＝4 件（echo/v4）。新しい件数は設計卓が確定する（D-1229）。**★v0.3.0 を使っている利用者は、次のリリースまで echo/v4 v4.15.4 のままである**。4 件の中身（勧告の本文）は製造から読めないため、v0.3.0 の利用者に実害があるか、次のリリースを急ぐかの判断は開発者と設計卓に委ねる。
- **§4-6 followup を閉じる候補**：`vite-6-4-3-launch-editor-advisory`（§1-1 ・§1-2）・`vuln-exclusion-go-2026-5932-removable`（§1-2。**PR の CI の govulncheck で finding 0 件を確かめた**＝§4-1）・`x-crypto-openpgp-permanent-vuln-finding`（同上）。`zod-ghsa-mrhx-accepted-until-2026-11-30` は revisit を M53-08 へ付け替え（閉じない）。`zod-3-to-4` は M53-08 へ割付。
- **§4-7 新規登録の候補（§J 行の原稿・停止時記録ではない）**：

| ID（スラッグ） | 発生元 | 内容 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| `vitest-mocker-ghsa-qxg6-xp26` | M53-07（完了報告 §3 ・§5） | @vitest/mocker 4.1.11 に moderate 2 件（GHSA-qxg6-89mg-rqv8 ・GHSA-xp26-3454-mjgp。修正 4.1.12）。開発だけで配布物に入らない。公開リポの Dependabot にも出ている | vitest を 4.1.12 以上へ上げる（同じメジャー）。改善レーンか次の依存の更新のサブ | 2026-10-31・新規 |
| `public-echo-v4-advisories-until-next-release` | M53-07（完了報告 §5） | 公開リポ（v0.3.0）の echo/v4 v4.15.4 に Dependabot の 4 件（9969 ・f48p ・h7wr ・cxf3。修正 4.16.1）。main は echo/v5 v5.4.2 で当たらず、同じ修正が入っている | 次のリリースの同期で消えることを確かめる。v0.3.0 の利用者への影響は勧告の本文を開発者が読んで判断する | 2026-10-31・新規 |

- **レビューの指摘の繰越**：なし（不採用 0 件。中-3 は §4-3a の原稿として採用）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 9a1b3c2 -- web/src/ internal/ cmd/ migrations/ go.mod go.sum .devcontainer/ .github/ docs/design/ docs/handover/followup-backlog.md` ＝空。
- 段 (ii)：Go EXIT=0 ・debug タグ EXIT=0 ・Vitest 3583 passed ・E2E 495 passed（前後で同数）。

## §6 CHANGE 起票のたたき台

なし。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は retrospective-log へのバッチ反映。実施者は設計担当）。

- **npm の監査 API と GitHub の勧告 DB は 1:1 ではない。** 同じ GHSA が一方にだけ在ることがある（braces vfj7 は Dependabot に出るが、npm の監査 API に無い）。⇒ 「`pnpm audit` に出ない」を「勧告が消えた」と読まない。除外の行を外すかは、両方の源泉を見てから決める。
- **`pnpm update <pkg>@<版>` は `package.json` の範囲も書き換える。** 「範囲の中なら lockfile だけが変わる」という見込みは、指示書が例に挙げたコマンド（`pnpm update vite@<版>`）とは合わない。⇒ 指示書で範囲を変えないことを求めるなら、範囲を変えない形のコマンドを事前に確かめて書く。
