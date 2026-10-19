# 設計伝達レポート（例外レポート） — `M45-05`（依存の更新）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-11。`/ipf M45-05` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M45-05-dependency-updates.md` v1.2.0 |
| 実装コミット | ブランチ **`claude/affectionate-archimedes-wnvksa`**（push 済み）。着手基点 `d783e3f`。detached ではなく、システムの指示が名指すブランチの上で始まった（新しいブランチは作っていない） |
| 関連 | 完了報告 `docs/progress/M45-05-completion-report.md` ／ レビュー `docs/progress/m45-05-review.md` |
| レビュー集計 | 高 3 / 中 2 / 低 5 ＝ 全 10 件。採用 10 / 不採用 0。「高」の不採用 0 件（高-3 は開発者の事後承認で解消）。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 直接依存の追加 0 件（`vitest` は版の上げ）／ スキーマの変更 0 ／ `docs/design/`・`followup-backlog.md` の差分 0 |
| API・画面 | **変わらない**（動いたのはテストの実行器 ・テスト環境 ・ビルド時の推移依存だけ） |
| Plan の承認 | 2026-10-11。提案の表 8 行をすべて承認。6a が赤なら 6b（jsdom 29）も可（6a が緑で不要になった）。override 4 件は「設計卓に判断を求める」 |

| 設計卓の返答 | 2026-10-11 に受けて追補した（下の「追補」節）。§4-1＝案 B ＋ esbuild の撤去 ／ §2-1＝受理 ／ CHANGE 不要 ／ §1-3＝`web/CLAUDE.md` に書く ／ §4-2 ・§1-4＝設計卓が受理の手番で書く ／ §4-5＝M53 で除外リスト |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 1 件（`@babel/runtime` の副作用。開発者の事後承認済み）。
- **最重要は §4-1（override 4 件の扱い＝設計卓の判断）と §1-3（Vitest 4 のモックの意味の変化）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 版が変わった依存と `DES-001`

| 依存 | 前 → 後 | 置き場 | 根拠 |
|---|---|---|---|
| `vitest` | 3.2.7 → **4.1.11** | `web/package.json` devDependencies | `635b51e`。critical 2（tinypool）・moderate 2（mocker）を解消。4 系は tinypool を使わない |
| `source-map-js`（推移） | 1.2.1 → 1.2.2 | lock だけ | `bcb7e19`。high 1 |
| `nwsapi`（推移） | 2.2.25（固定）→ 2.2.28 | override を撤去 | `df1c17b` |
| `@babel/runtime`（推移・`@testing-library/dom` の分だけ） | 7.29.7 → 7.29.10 | lock だけ | §2-1 |
| **Go の `toolchain`**（追補・行 9） | go1.26.8 → **go1.26.9** | `go.mod:5` ＋ 写し 5 か所（`.devcontainer` 3 ・`AGENTS.md` §2 ・台帳 #2） | `b94effb`。標準ライブラリの脆弱性 10 件（§4-4） |
| **`golang.org/x/net`**（追補・行 10。indirect） | v0.58.0 → **v0.60.0**（連れて `x/crypto` 0.57 ・`x/sys` 0.48 ・**`x/text` 0.42〔direct〕**） | `go.mod` ・`go.sum` | `863d027`。x/net の脆弱性 6 件（§4-4） |

- **`DES-001` は Vitest を版なしで書いている**（`docs/design/01-tech-stack.md:129`「Vitest + Go test」）。⇒ **CHANGE は不要の見込み。** 判断は設計卓。
- `web/package.json` の `pnpm.overrides` は 5 → 4 件になった（`nwsapi` の行を消した）。

### §1-2 版の固定の台帳（`docs/process/dependency-pin-ops.md` 1.4.0）

- **#1 `nwsapi`＝解除済み**（2026-10-11）。外して 1 度動かした＝Vitest 全数 EXIT=0 ・Duration 116.53s（外す前 117.70s）。`M28-03` の 59 件のタイムアウトは再現しない。★2.2.28 で直ったのか、同じサブの vitest 4 で消えたのかは切り分けていない。
- **旧の解除条件は来ない見込みだった**——「jsdom が `nwsapi ^2.3` を要求」だが、**jsdom 27.0.0 以降は nwsapi に依存しない**（`@asamuzakjp/dom-selector` へ移った）。
- **#2 `toolchain go1.26.8`＝運用中**（`go.mod:5` で実在を確認。外して動かすことはしていない＝§3-2）。
- あわせて、台帳を埋めた後も残っていた前置き（「本表は空」）・§6-3（「誰が埋めるか」）・末尾の版（v1.1.0）を直した（レビュー高-2）。

### §1-3 Vitest 4 のモックの意味の変化と `test.clearMocks: true`（`web/vite.config.ts`）

- **4.1.11 の `vi.restoreAllMocks()` は `vi.fn()` の呼び出し履歴を消さない**（3.2.7 は消していた）。`restoreAllMocks` を使うテストは 33 ファイル、そのうち `clearAllMocks` 等を併用しないものが 31 ファイル。⇒ 前のテストの呼び出しが残ると、「呼ばれた」の検査が緑のまま素通りしうる。
- **`test.clearMocks: true` を足した**（`99092e8`）。破壊確認＝`afterEach(vi.restoreAllMocks)` だけで 2 本目に `toHaveBeenCalledTimes(0)` を見る使い捨てのテストが、あり＝2 passed ／ なし＝1 failed。
- **★残る差**: `clearMocks` は差し替えた実装（`mockReturnValue` 等）を戻さない。3.x の `restoreAllMocks` は `vi.fn()` の実装も戻していた。⇒ **テストの中で差し替えた実装が次のテストへ持ち越されうる**（今の全数は緑。持ち越しに頼る例は抜き取りでは見つかっていない）。§4-3 の候補。
- ⇒ `web/CLAUDE.md` か `SUPP-001` §5.5（テスト）に「Vitest 4 では `restoreAllMocks` は spy の復元だけ。履歴は `clearMocks` 設定で消える」を明文化するかは設計卓の判断。

### §1-4 容認した勧告の理由（`rules-dependency-policy.md` に足す原稿。文書へは改善レーンが入れる＝指示書 §1.3）

> **容認している既知の勧告**（確認日 2026-10-11・`M45-05`。`pnpm audit` の残り 4 件）
>
> | 勧告 | 依存（経路） | 重さ | 修正版 | 容認の理由 | 見直す契機 |
> |---|---|---|---|---|---|
> | GHSA-vfj7-8cjw-p6xm | `braces` 3.0.3（tailwindcss 3 → chokidar ・micromatch ・fast-glob） | high | **無し** | ビルドと開発サーバの時だけ動き、パターンは自分たちの設定から来る（信頼できる入力だけ）。配布物に入らない | 修正版が出たとき ／ Tailwind 4 へ移るとき |
> | GHSA-rj75-hqrm-r3gf | `postcss-selector-parser` 6.1.4（tailwindcss 3 ・postcss-nested） | moderate | 7.1.6（メジャー） | ビルド時に自分たちの CSS を解析するだけ。tailwindcss 3 は `^6.1.2` を要求し、override で上げると壊れうる | Tailwind 4 へ移るとき |
> | GHSA-wrjc-x8rr-h8h6 | `react-router` 6.30.6 | moderate | 7.18.0 | 遷移先の先頭はすべて固定のパスか、`location.state`（URL から入れられない）か、同じオリジンを確かめたリンク。URL から読む 12 キーに遷移先は無い | `react-router-v7-major-bump` のサブ |
> | GHSA-337j-9hxr-rhxg | `react-router` 6.30.6 | moderate | 7.18.0 | SSR の hydration の経路。アプリは `<BrowserRouter>` で、データルータ ・SSR ・`hydrationData` を使わない | 同上 |

**5 件の表**（2 年の基準を越えた既存の依存）は **確認日を 2026-10-11 に進める**原稿: 5 件とも新しい版は出ていない（lumberjack v2.2.1 ・pkg/browser 2024-01-02 の疑似版 ・pdf-lib 1.17.1 ・tailwindcss-animate 1.0.7 ・clsx 2.1.1）。ライセンスは MIT ／ BSD-2-Clause（pkg/browser。LICENSE の条項 2 つを確かめた）。**Go 2 件は「コードから呼ばれている脆弱性なし」**（2026-10-11 ・開発者の環境の govulncheck。行 9 ・10 の後も 0 件＝§4-4）。

## §2 契約・設計に反する独自判断

### §2-1 承認の表に無い `@babel/runtime` 7.29.10 が lock に入った（開発者の事後承認済み）

- **何に反したか**: 指示書 §7.1-2「承認されていない依存の差分が 0」／ チェックリスト §0.2 の最重要ゲート (1)。
- **なぜ**: 行 2 の `pnpm update source-map-js` の副作用で、`@testing-library/dom` が引く `@babel/runtime` が 7.29.10（patch）へ再解決された。避ける手として `pnpm update source-map-js@1.2.2` を試したが、全依存を範囲内の最新へ上げ `package.json` まで書き換えたので戻した。lock を手で直すことは規約がツールでの生成を求めるため、していない。
- **実装の状態**: `web/pnpm-lock.yaml` に 7.29.7（他の利用者）と 7.29.10（`@testing-library/dom`）が並ぶ。テスト専用で配布物に入らない。
- **開発者の判断**: 2026-10-11 に「事後承認する」（完了報告 §2.2 に逐語）。⇒ 受理してよいかだけを判断してほしい。
- **★一般形**: `pnpm update <推移依存>` は名指しの 1 件だけを動かすとは限らない。lock の `packages:` 集合を前後で比べるまで、差は分からない（§7-1）。

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 事項 | 確定 |
|---|---|
| 提案の表 8 行 | すべて承認 |
| 6a が赤のとき 6b（jsdom 25 → 29）を試すか | 可（6a が緑で不要になった） |
| 台帳に無い override 4 件 | 台帳には足さず、行 6 の後の事実をそろえて設計卓に判断を求める（§4-1） |
| `@babel/runtime` 7.29.10 | 事後承認（§2-1） |

### §3-2 推測で進めた点

- コミットの順（2 → 1 → 6 → 7）と粒度（指示書 §9.2 が推測を許す）。
- SQLite の版（3.53.4）は、アプリの接続ではなく同じドライバ版で別に開いた接続で測った（版はドライバに埋め込まれており、PRAGMA で変わらない）。
- 台帳 #2（toolchain）は「外して 1 度動かす」の対象と読まなかった（ツールチェインの版は §3.2 の契機で上げる話）。
- 型の追随は赤になった 5 件だけ（同じ書き方の残り 8 行は赤にならないので触らない）。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 【判断を求める】台帳に無い下限引き上げ型の override 4 件

| override | 今の解決版 | 親の要求 | 今も当たるか |
|---|---|---|---|
| `ws@>=8.0.0 <8.21.0` → `>=8.21.0` | 8.21.3 | jsdom 25 `^8.18.0` | 当たる（lock を作り直すと最新を選ぶので実質は保険） |
| `form-data@>=4.0.0 <4.0.6` → `>=4.0.6` | 4.0.6 | jsdom 25 `^4.0.0` | 当たる（同上） |
| `esbuild@<0.25.0` → `>=0.25.0` | 0.25.12 | vite 6.4.3 `^0.25.0` | **当たらない**（入れた時から「防御的・no-op」と記録） |
| `@babel/core@<7.29.6` → `^7.29.6` | 7.29.7 | plugin-react 4.7.0 `^7.28.0` | 当たる（7 系の中の底上げ） |

- 由来＝フェーズ2（`docs/progress/phase2/progress-log-phase2.md:502-505`）。`D-750` は「既存 4 件はすべて下限引き上げ型」として nwsapi の上限固定と区別している。
- **台帳との違い**: 台帳 #1 は上限を切って特定の版へ戻す型（更新を止める）。4 件は下限だけを上げる型（上流が上がればそのまま上がる）。
- jsdom を 27 以降へ上げれば、ws ・form-data は jsdom から引かれなくなり、2 件は何にも当たらなくなる（`npm view jsdom@29.1.1 dependencies` に ws ・form-data が無い）。
- **案**: **A（製造の推し）**＝台帳には足さず、この材料だけを残す ／ B＝台帳に「下限引き上げ型」として 4 行足す ／ C＝A に加え、当たらない override（今は esbuild）を外し、jsdom を上げた後に ws ・form-data も外す。
- 材料の全文は完了報告 §7。

### §4-2 followup の更新の原稿（`followup-backlog.md` は製造が編集しない＝`D-838`）

| スラッグ | 新規 ／ 更新 | 更新後の状態 ・中身 | 根拠 |
|---|---|---|---|
| `nwsapi-pin-removal-condition` | 更新 → **閉じる候補** | 固定を撤去した（2026-10-11・`df1c17b`）。2 つ目の撤去条件「2.2.26 以降で性能が戻る」が実測で成立。1 つ目「jsdom が `^2.3` を要求」は来ない条件だった（jsdom 27 以降は nwsapi に依存しない） | 完了報告 §4.4 ・台帳 #1 |
| `pnpm-audit-wait-frontend-deps` | 更新 → **部分** | 9 件 → 4 件（critical 0）。残る 4 件は容認（§1-4）。★待っている間に勧告は 2 件 → 9 件に増えていた（`pnpm audit` を回す手番が無かった） | 完了報告 §3.1 ・§5.1 |
| `deps-upstream-stale-5` | 更新 | 5 件とも新しい版なし（確認日 2026-10-11）。Go 2 件の脆弱性は未確認のまま（§4-4） | 完了報告 §3.5 |
| `vitest4-mock-impl-carryover` | **新規** | Vitest 4 の `restoreAllMocks` は `vi.fn()` の実装を戻さない。`clearMocks` で履歴は戻したが、テストの中で差し替えた実装が次のテストへ持ち越される差が残る。`restoreAllMocks` だけに頼る 31 ファイルを全数で確かめる（または `test.mockReset` を検討。4 系の `mockReset` は `vi.fn(impl)` の impl へ戻す）。割付の候補＝テスト基盤を触る次のサブか改善レーン | 完了報告 §4.5 ・`web/vite.config.ts` |
| `editablefocus-nwsapi-comment` | **新規** | `web/src/features/keyboard/editableFocus.ts:19` の注記「jsdom（nwsapi）が `:read-write` を解釈する」は、jsdom 27 以降へ上げた時点で失効する（セレクタ処理が `@asamuzakjp/dom-selector` へ移る）。jsdom を上げるサブで直す | 完了報告 §9 |

### §4-3 `dependency-pin-ops.md` の版の写し

- 同書を 1.4.0 にした。版の番号を写しているのは `docs/handover/docs-map.md:56`（1.3.0）だけで、派生資料のため再生成は設計卓の手番（`D-979`）。

### §4-4 Go の依存の既知の脆弱性（指示書 §3.3-7）

- **【追補・2026-10-11】開発者の devContainer で回せた。** 結果は、**コードから呼ばれている脆弱性が標準ライブラリに 10 件**（GO-2026-6603 ・6605 ・6607 ・6608 ・6609 ・6610 ・6611 ・6612 ・6613 ・6617。net/http ・net/textproto ・crypto/tls。修正版はどれも go1.26.9）。うち 6 件は `golang.org/x/net` v0.58.0 にもある（修正版 v0.60.0。echo → `x/net/http2`）。
  - ⇒ 開発者の承認を得て、**行 9（toolchain go1.26.9）・行 10（x/net v0.60.0）を本サブで実施した**。段 (ii) の全数は基準値と同数で緑（完了報告 §13.2）。
  - **lumberjack ・pkg/browser は「呼ばれている」10 件に無い。** 呼ばれていない 4 件（import 1 ・require 3）の ID は `-show verbose` を回していないので未確認。⇒ 5 件の表の原稿（§1-4）は「Go 2 件はコードから呼ばれている脆弱性なし（2026-10-11 ・開発者の環境の govulncheck）」とする。
  - **★残り**: 行 9 ・10 の後の govulncheck の再確認は、まだ開発者の環境で回していない（このセッションからは vuln.go.dev に届かない）。⇒ 受理の前後で開発者が `govulncheck ./...` を回し、「affected by 0 vulnerabilities」になることを確かめる。
  - **【2026-10-11 確認済み】開発者の環境で govulncheck を回し直し、EXIT=0 ・「Your code is affected by 0 vulnerabilities.」になった。** 呼ばれていない 1 件（modules you require）は恒久の `GO-2026-5932` の見込み。⇒ **10 件 ＋ 6 件はすべて解消した**（完了報告 §13.4）。
- **【M53 の材料】`scripts/app-build-supplychain-check.sh:82` は govulncheck の出力を `tail -25` で切る。** 今回、ID と修正版の行（出力の先頭）が切れ、末尾の呼び出し経路だけが残った（開発者が `grep` で取り直した）。⇒ CI の脆弱性検査と除外リストを作るときは、ID の一覧を必ず残す形（例＝`-format json` から ID と修正版を抜く）にする。本サブではスクリプトを直していない。
- 以下は追補の前の記述。

- クラウドのセッションからは `vuln.go.dev` ・`api.osv.dev` とも 403 で届かない。**`lumberjack` ・`pkg/browser` の結果は書けなかった。**
- ⇒ 開発者の環境で `APP_CHECK_GO_VULN=1 /app_build_check` を回してもらう必要がある（`GO-2026-5932` は追わない）。

### §4-6 【followup 新規候補】`devcontainer-firewall-refresh-not-running`

- **何が起きるか**: devContainer の中で、`proxy.golang.org` ・`sum.golang.org` に `connect: no route to host` で届かなくなる。新しい版のモジュールを取れず、`govulncheck` も `go run …@latest` も読み込みの段階で止まる。
- **根拠**: (a) 失敗した宛先は 142.251.24.141。`init-firewall.sh refresh` の後は `proxy.golang.org` が 142.251.23.141 で登録され、取得も govulncheck も通った（完了報告 §13.4）。(b) 定期の取り直しのログ `/tmp/init-firewall-refresh.log` が無かった。⇒ `devcontainer.json:61` の `postStartCommand` が起動する 60 秒ごとの refresh（`init-firewall.sh:86-101`）が動いていない見込み（推測。原因は調べていない）。
- **割付の候補**: devContainer を触る次のサブか改善レーン。既存の `devcontainer-arg-override-undetected` と同族（devContainer の設定が黙って効いていない型）。
- **新規登録**。

### §4-5 `/app_build_check` は WAIT のまま

- 修正版の無い `braces`（high）が残るため、既定の閾値（high）では WAIT が続く。容認した勧告で WAIT が出続けると、次に新しい high が出ても見分けにくい。⇒ 容認済みの勧告を除外する仕組み（例＝スクリプトに容認の一覧を持たせる）を作るかは設計卓の判断（新しい自動化なので `/create_command` の手番）。
- **【2026-10-11 設計卓の返答】本サブでは直さない。M53（セキュリティ強化）の「CI の脆弱性検査」で、ID と理由つきの除外リストを 1 つ作り、`/app_build_check` と CI の両方が読む形にする。** 材料＝今の時点で出続ける ID:

| ID | 依存（経路） | 重さ | 修正版 | 出続ける理由（容認の根拠は §1-4） |
|---|---|---|---|---|
| GHSA-vfj7-8cjw-p6xm | `braces` 3.0.3（tailwindcss 3） | high | 無し | **WAIT の原因はこれだけ**（既定の閾値が high） |
| GHSA-rj75-hqrm-r3gf | `postcss-selector-parser` 6.1.4（tailwindcss 3） | moderate | 7.1.6 | tailwindcss 3 が `^6.1.2` を要求 |
| GHSA-wrjc-x8rr-h8h6 | `react-router` 6.30.6 | moderate | 7.18.0 | 7 系は別サブ（`D-1108`） |
| GHSA-337j-9hxr-rhxg | `react-router` 6.30.6 | moderate | 7.18.0 | 同上 |
| GO-2026-5932 | `golang.org/x/crypto/openpgp`（govulncheck） | — | 恒久 | followup `x-crypto-openpgp-permanent-vuln-finding`（govulncheck が届く環境でだけ出る） |

- 除外リストを作るときの注意（製造の観察）: (a) `pnpm audit` は勧告ごとに ID を出すので、ID で除外するのが確実（パッケージ名で除外すると、同じパッケージの新しい勧告まで隠れる）。(b) 除外の各行に「見直す契機」（§1-4 の表の右端）を持たせると、修正版が出たときに外し忘れない。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat d783e3f -- docs/design docs/handover/followup-backlog.md` → 空。
- `git diff --stat d783e3f -- internal/ go.mod go.sum` → 空。
- 配布物の JS: `@hookform/resolvers` 5.9.1 は版が同じ（peer `@standard-schema/spec` の解決だけ増えた。参照は `.d.ts` だけ）。
- 段 (ii): Go debug ok 71 ／ Go ok 70 ／ Vitest 255 files ・3349 tests ／ E2E 463 passed（基準値と同数）。
- `react-router` ・`react-router-dom` は 6.30.6 のまま（`D-1108`）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] **【追補・要判断】`DES-001` の Go の版**: `docs/design/01-tech-stack.md` は `toolchain` 行の版を `1.26.8` と書いている（`grep -n "1\.26\.8" docs/design/01-tech-stack.md` → 7 行＝:9 ・:120 ・:136 ・:140 ・:142 ・:146 ・:314。うち :9 ・:314 は改訂履歴で、歴史の記録の見込み。`CHANGE-160` が作った 2 行管理の記述）。行 9 で go1.26.9 にしたので、**この記述は失効した。** ⇒ 設計卓が先に出した「CHANGE 不要」は Vitest についての判断であり、**Go の版については改めて要否を決めてほしい**（製造の見込み＝要る）。製造は設計書を直していない。

- [ ] `DES-001` に Vitest の版が書かれていないことを確かめ、CHANGE の要否を決める（製造の見込み＝不要）。
- [ ] §1-3 の「Vitest 4 のモックの意味」を `SUPP-001` §5.5 か `web/CLAUDE.md` に書くかを決める（書くなら CHANGE か運用文書の改訂か）。
- 番号は起票時に registry で採番。マイグレの新規作成は無い。

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい。** 宛先は `retrospective-log` へのバッチ反映（実施者は設計担当）。

- **7-1 推移依存を 1 件だけ上げる操作は、1 件だけを動かすとは限らない。** `pnpm update <pkg>` は別の推移依存（`@babel/runtime`）を再解決し、`pnpm update <pkg>@<版>` は全依存を上げて `package.json` まで書き換えた。⇒ 依存を動かしたら、lock の `packages:` の集合（名前@版）と `importers:` の hunk を着手基点と比べ、表に無い差を数えてから commit する。
- **7-2 「待ちの条件」は、来るかどうかまで確かめて書く。** `nwsapi` の撤去条件（jsdom が `^2.3` を要求）は、jsdom が nwsapi を使わなくなったため永久に来なかった。⇒ 条件を書くときに上流の行き先（依存の置き換え ・メジャー版の予定）を 1 度見る。条件の代わりに「外して 1 度動かす」を契機に置くほうが強い。
- **7-3 テスト基盤のメジャー版の上げは、テストが緑でも検出力が落ちうる。** Vitest 4 の `restoreAllMocks` は履歴を消さなくなったが、全数は緑のままだった。⇒ テスト基盤を上げるときは changelog の「モック ・後始末」の項を読み、使い捨てのテストで前後の挙動を確かめる。
- **7-4 件数を数える `grep` を `head` で切らない（再発）。** 段 1 で `ReturnType<typeof vi.fn>` を `| head -10` で数え、10 行と誤った（実際は 11 行）。レビューが見つけた。

---

## 追補：設計卓の返答（2026-10-11）を受けて

| 返答 | 製造がしたこと | コミット |
|---|---|---|
| 1 案 B ＋ esbuild の撤去 | `esbuild` の override を撤去（lock の `packages:` 集合の差 0）。台帳に #3 ws ・#4 form-data ・#5 @babel/core（由来の GHSA ・今の解決版 ・撤去条件）と、#6 esbuild（解除済み）を足した（`dependency-pin-ops.md` 1.5.0） | `0ceb8fa` ・`c935170` |
| 2 `@babel/runtime` を受理 | 完了報告 §13 に事後承認と受理の日を 1 行 | （完了報告の追補のコミット） |
| 3 CHANGE 不要 | — | — |
| 4 `web/CLAUDE.md` | §4「Vitest のモック（4 系）」を新設（3 文） | `6493154` |
| 5 ・6 | 原稿はそのまま本書に残す（§4-2 ・§1-4） | — |
| 7 除外リスト | §4-5 に材料（出続ける ID）を足した | 本追補のコミット |
| （追補 2）開発者の環境の govulncheck | 標準ライブラリ 10 件 ・x/net 6 件。行 9 ・10 を開発者の承認で実施（§1-1 ・§4-4）。`DES-001` の Go の版が失効（§6） | `b94effb` ・`863d027` |
| （追補 3）行 9 ・10 の後の govulncheck | 開発者の環境で EXIT=0 ・「affected by 0 vulnerabilities」（§4-4）。ファイアウォールの定期 refresh が動いていない見込みを followup の候補に（§4-6） | 本追補のコミット |

- 撤去の後の段 (ii) の全数は完了報告 §13。

