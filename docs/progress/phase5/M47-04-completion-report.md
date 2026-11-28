# M47-04 完了報告：繋ぎだけのレシピ（A4）と安全飛び（A5・C）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M47-04-filler-only-and-safe-jump.md` v1.0.1 |
| 型 | 通常（Go ＋ 画面 ＋ データ）。スキーマ変更なし。マイグレ `000010` を消費 |
| CHANGE | `CHANGE-245`（起票済み。設計書本体は編集していない。反映は受理の手番で設計卓が行う） |
| 実行 | `/ipf M47-04`（`implement_plan_full`）／ 2026-09-27 |
| 着手基点 | `09a5bf1`（`main` の HEAD） |
| レビュー | `docs/progress/m47-04-review.md`（fresh subagent）。重大 0 件。高 4 ・中 5 ・低 5＝14 件。採用 13 ・不採用 1（低-1）。**「高」の不採用 0 件**。再レビューの往復 0 回 |

---

## 1. Plan の承認（指示書 §9.4 の 4 点・§7.1-5）

Plan Mode で §3.3 の実査結果と 4 点の案を示し、開発者の回答を得た（2026-09-27）。回答は 2 回に分かれた（2 回目は 1 回目の回答で開いた 3 点の打ち合わせ）。**Plan は開発者が承認した**（ExitPlanMode の承認）。

| # | 項目 | 開発者の回答（逐語） | as-built |
|---|---|---|---|
| 1 | A4 の入口の作り方 | 「(a) ダミーの当てる技（推し）」 | 発生 X+1・持続 1 のダミーで既存のエンジン `Suggest()` を 1 回呼び、ダミーを行から外す。エンジンは無改修（§2.1） |
| 2 | 安全飛びの値の形と出所・値が無いキャラ | 1 回目「前ジャンプの全体Fから作る。実装に入る前にこのリストを提示する。手戻りが起こりうるため、これが確定するまでは実装を進めない事。」／ 2 回目「全キャラ再確認したが、豪鬼の前ジャンプ全体Fの設定ミスがあるようだ。豪鬼も43Fの順キャラ。moveは別のサブで直すので、設計卓申し送りとして、完了時の伝達レポートに記載してください。」 | `custom_states` に `"safe_jump": {"true": T, "f5": T−1, "f6": T−2}`。T＝前ジャンプの全体F（31 キャラのリストを提示して確定）。**豪鬼は 43**（`moves` の 45 は設定ミス。申し送り）。値が無いキャラはボタンを押せず理由を出す（製造の案。値は 31 キャラ全員に入れたため、実データでは発生しない） |
| 3 | キャラ固有の特殊技等による安全飛び | 「今は扱わないが、将来課題として残す事を設計卓へ伝達レポートで通知」 | 扱わない。制約の告知に「通常の前ジャンプによるものだけ」を 1 行足した。将来課題は設計伝達レポート §4 |
| 4 | 画面の細部（ジャンプから出す技・保存の形） | 1 回目「ジャンプから出す技には垂直ジャンプ専用の技、ジャンプから通常のジャンプ攻撃のように出す特殊技も含みたい。どういう方法で入力するかは次のターンでさらに打ち合わせしたい。ジャンプから通常のジャンプ攻撃のように出す特殊技は判別がいま可能だったか怪しい。」／ 2 回目「通常技は垂直版を含めたジャンプ攻撃、特殊技は判別困難なので全て出す。他の区分の技は除く。なおジャンプだけして技を出さないという選択も可能なようにする。」「繋ぎ ＞ 前ジャンプ ＞ 選んだ技で保存する。なお2でも記載した通り、選んだ技は、なしも対応。」 | 候補＝`category='normal' AND isAerial`（`neutral_jumping_*` を含む）＋ `category='unique'` 全部。「技を出さない(ジャンプのみ)」を選べる。保存＝「繋ぎ ＞ `jump_forward` ＞ 選んだ技」、なしなら「繋ぎ ＞ `jump_forward`」 |

**確定した値のリスト**（2 回目の回答で確定。単位は「繋ぎの後に残すフレーム」）：

| 真 / 5F / 6F | キャラ |
|---|---|
| 43 / 42 / 41 | リュウ・ケン・イングリッド・C.ヴァイパー・テリー・ガイル・キンバリー・ジュリ・舞・マノン・ベガ・ラシード・ジェイミー・ルーク・マリーザ・JP・**豪鬼**・アレックス・ブランカ・キャミィ・ディージェイ・E.本田・エド・エレナ・サガット・ヤスミン（26） |
| 73 / 72 / 71 | ダルシム |
| 45 / 44 / 43 | リリー・AKI |
| 44 / 43 / 42 | ザンギエフ |
| 47 / 46 / 45 | 春麗 |

**Plan で製造が推測・判断として置いたもの**（Plan に明記して承認を得た）：A4 の既定 4・下限 0（開発者の例「+4」から）／ 並びは手数の少ない順（推測）／ 採用名の書式（推測）／ 安全飛びの行で採用済みの印を出さない（製造判断。§6）／ **3 つの安全飛びのボタンを「繋ぎだけ」のモードの中（残す有利の欄の下）に置く**（指示書 §9.4-4 の「条件パネルの置き場」。`M47-01` の参考の置き場は A4 ／ A5 の部品を描いていないため、製造の案として Plan に書いた。レビュー 中-4 の質問への回答）。

---

## 2. 変えたもの（as-built）

### 2.1 Go（提案の計算とサービス・API）

- `internal/service/setplay/service.go`
  - `ModeFiller = "filler"`・`SuggestParams.Remain`・`Proposal.Remain`・`ReasonRemainNotBelowKnockdown`（`remain_not_below_knockdown`）・`ErrInvalidRemain` を足した。
  - `SuggestForCombo` は KA の検査の後、`mode=filler` なら (a) `Remain<0` はエラー、(b) `Remain≥KA` は 0 件＋理由、を先に返す。繋ぎの候補（`collectFillerSingles`・`buildFillerUnits`・表記用親の解決）は今の関数をそのまま使い、`suggestFillerOnly` へ分岐する。
  - `suggestFillerOnly`：ダミー `Target{Startup: Remain+1, Active: 1}`・`NMin=1` で `Suggest` を 1 回呼ぶ。受理は「予算 KA − Remain − Σ繋ぎ = 0」ちょうど＝**Σ繋ぎ = KA − Remain**。繋ぎ 0 個の行は捨てる。
  - `buildFillerOnlyProposal`：当てる技のステップを積まない。合成単位の展開と through の表記用親（計上ゼロ）は `buildProposal` と同じ規則。`S`・`N`・`TargetActive`・`G` は 0。
  - `rankFillerOnly`：手数の少ない順 → 表記の昇順（**推測**。Σ繋ぎは全行で等しいためキーにしない）。limit・安全上限・`alreadyAdopted` は既存と同じ。
  - **meaty / gap の経路（target のループ・`buildProposal`・`rank`・`collectTargets`）は 1 行も変えていない。**
- `internal/api/setplay/handler.go`：`mode=filler` を受け付ける。`remain` は filler のとき必須・0 以上の整数（無い・整数でない・負は 400）。他のモードでは読まない。`ErrInvalidRemain` も 400 へ写す。
- `internal/api/setplay/dto.go`：`SuggestionDTO.Remain`（`json:"remain"`）。
- `internal/model/move.go`：`MoveCodeJumpForward = "jump_forward"`（FE の `MOVE_CODE_JUMP_FORWARD` と同期。BE の計算は名指ししない）。

### 2.2 データ（マイグレ `000010_data_seed_safe_jump`）

- up：31 キャラへ `UPDATE characters SET custom_states = json_set(COALESCE(custom_states,'{}'), '$.safe_jump', json('{…}')) WHERE code = …`。`states` は変えない（`json_set` は他のキーを保つ）。NULL だった 14 キャラは `{"safe_jump": {...}}` だけになる。
- down：`json_remove(custom_states, '$.safe_jump')` → `{}` になった行は NULL へ戻す。
- 名前に `_data_` を持つ（層 B）。適用済みのマイグレ（`000001`〜`000009`）は書き換えていない（`SUPP-001` §5.5.4）。

### 2.3 画面（`web/src/features/setplay/**`）

- モードに「繋ぎだけ」（`setplay-mode-filler`）を足した。選ぶと、当てる技の条件（種別・特定の技）と「重ねる持続の位置」・並び順の欄を出さず、次を出す：
  - 「繋ぎの後に残す有利 [X] F」（既定 4・下限 0）と説明の 1 行。X ≥ KA なら押す前に理由を出す。サーバの理由 `remain_not_below_knockdown` も同じ文言で出す。
  - 「安全飛び」の 3 ボタン（5F → 6F → 真。ラベル「5F安全飛び(+42)」等）。押すと X をその値にして、繋ぎだけの計算をすぐ呼ぶ。値が無い種類は押せず、1 つも無いキャラは理由を 1 行出す。
- 行の表示：繋ぎだけ＝「残り{X}F」、安全飛び＝「{種類}(残り{X}F)」。
- 採用：
  - 繋ぎだけ＝提案の歩をそのまま保存。既定名「{最後の繋ぎ} 残り{X}F」（**推測**）。
  - 安全飛び＝「ジャンプから出す技」の選択（先頭「技を出さない(ジャンプのみ)」）。保存は「繋ぎ ＞ 前ジャンプ ＞ 技」または「繋ぎ ＞ 前ジャンプ」。既定名「{種類} {技名｜技を出さない(ジャンプのみ)}」（**推測**）。利用者が名前を書き換えるまでは、技を選び直すと既定名が追随する。前ジャンプの技が見つからなければ保存を止めて理由を出す（防御）。
  - 安全飛びの行は採用済みの印を出さない（§6-4）。
- `safeJump.ts`（新規）：`parseSafeJump`・`listJumpAttackCandidates`・`findJumpForwardMoveId`・`buildSafeJumpSteps`。
- `adoptName.ts`：`buildFillerAdoptedSetupName`・`buildSafeJumpAdoptedSetupName` を足した（既存の `buildAdoptedSetupName` は変えていない）。
- `types.ts`：`SetplayMode` に `"filler"`、`SetplaySuggestion.remain`、`REASON_REMAIN_NOT_BELOW_KNOCKDOWN`・`FILLER_REMAIN_DEFAULT`・`FILLER_REMAIN_MIN`。
- `setplayApi.ts`：filler のとき `remain` を送る。`n_max` は meaty のときだけ送る（旧「gap 以外」→「meaty」。filler で送らないため）。
- `SetplayLimitationNotice.tsx`：`setplay.limitations.safeJumpScope` を 1 行足した。
- `web/src/constants/move-code.ts`：`MOVE_CODE_JUMP_FORWARD`。`features/combo/moveSurfacing.ts` の `COMMON_MOVE_CODES` の `"jump_forward"` をこの定数へ置き換えた（値は同じ。`check-enum-sync.sh` の散在が 1 件増えたため）。
- i18n：`ja` ／ `en` へ同じ 18 キーを足した（`setplay.*` に 17 ＋ `setplay.limitations.safeJumpScope`）。**キーの数は両方で同じ**（§3.3-i18n）。

### 2.4 変えていないもの

- `docs/design/`・`docs/handover/followup-backlog.md`・`docs-map.md`（指示書 §2.2・§7.4）。
- スキーマ（`characters`・`moves` の列）。繋ぎの候補の選び方（`collectFillerSingles`・`buildFillerUnits` は無改修）。
- 既存の重ねる・汚連携の計算と結果。**setplay の既存の Go のテストは 1 本も変えていない**（`internal/service/setplay/` と `internal/api/setplay/` の既存テストは差分 0 行。setplay 以外で変えた既存のテストは §3.4）。
- `web/package.json`（新規依存なし）。`web/CLAUDE.md` §1 台帳（新しいストレージのキーは無い）。

---

## 3. テスト

### 3.1 足したテスト（指示書 §5 の表との対応）

| §5 の行 | テスト |
|---|---|
| A4 の計算 | `internal/service/setplay/filler_only_test.go`：`TestFillerOnly_SumEqualsKAMinusRemain`（**当たる組**＝13+18=31 ／ 26・13+13 ／ X=0 で 13×3・13+26、**当たらない組**＝Σ=35 が作れない。期待値はエンジンと独立に数えた `fillerOnlyOracle` と突き合わせる）・`TestFillerOnly_RemainNotBelowKA`（X=KA・X>KA）・`TestFillerOnly_NegativeRemainIsError`（X<0）・`TestFillerOnly_RankFewerStepsFirst`・`TestFillerOnly_ExpandsChainUnitsAndParents`・`TestFillerOnly_IgnoresTargetParams`・`TestFillerOnly_AlreadyAdoptedByFillerRecipe`・`TestFillerOnly_NegativeKAKeepsExistingReason` ／ ハンドラ `handler_test.go` の 6 本（解析・remain=0・400 の 4 形・他モードで読まない・応答の `remain`・`ErrInvalidRemain`） |
| A5 | `SetplaySuggestionSection.test.tsx`「安全飛び: 3 つのボタンが値つきで出て、押すとその値で繋ぎだけを計算する」（applied が `{mode:"filler", remain:42}`＝A4 と同じ呼び出し）・「値が無いキャラはボタンを押せず、理由を出す」 ／ `safeJump.test.ts` |
| `custom_states` | TS＝`customStates.test.ts`（`safe_jump` があっても `states` の読み方が同じ ／ `safe_jump` だけなら 0 件）・`safeJump.test.ts` ／ Go＝`migrate_m4704_test.go`（全 31 キャラで「v10 から `safe_jump` を外した値＝v9」・`states` だけを持つ構造体で読んで件数が同じ・down で v9 と一致・up → down → up） |
| 保存 | 部品テスト 3 本（繋ぎだけ・安全飛び＋技・安全飛び＋なし の送る steps）／ E2E（保存された歩を API で読む） |
| 既存の提案 | 既存の Go テスト（`service_test.go`・`refine_test.go`・`cost_test.go`・`golden_test.go`・`setplay_test.go`）を**無改修で緑** ／ `TestFillerOnly_DoesNotLeakIntoMeatyOrGap` |
| E2E | `web/e2e/m47-04-filler-only-and-safe-jump.spec.ts`（3 本：A4 の入力 → 提案 → 採用 ／ X ≥ KA の理由 ／ 5F 安全飛び → 技を選ぶ → 「繋ぎ ＞ 前ジャンプ ＞ J強K」で保存） |

### 3.2 破壊確認（指示書 §5・playbook §4.32）

ダミーの発生を `params.Remain + 1` → `params.Remain + 2` に変えた（型は通る。Σ繋ぎ＝KA − X − 1 になる）。

```bash
sed -i 's/Startup: params.Remain + 1, Active: 1}/Startup: params.Remain + 2, Active: 1}/' internal/service/setplay/service.go
go test ./internal/service/setplay/ > $S/break.txt 2>&1; echo "EXIT=$?"
grep -E "^(--- FAIL|FAIL|ok)" $S/break.txt
```

```text
EXIT=1
--- FAIL: TestFillerOnly_SumEqualsKAMinusRemain (0.00s)
    --- FAIL: TestFillerOnly_SumEqualsKAMinusRemain/当たる組:_13+18=31 (0.00s)
        filler_only_test.go:98: rows: want 1, got 0 (totalFound 0)
    --- FAIL: TestFillerOnly_SumEqualsKAMinusRemain/当たる組:_26_／_13+13 (0.00s)
        filler_only_test.go:98: rows: want 2, got 0 (totalFound 0)
    --- FAIL: TestFillerOnly_SumEqualsKAMinusRemain/X=0:_13×3_／_13+26 (0.00s)
        filler_only_test.go:98: rows: want 2, got 0 (totalFound 0)
--- FAIL: TestFillerOnly_IgnoresTargetParams (0.00s)
--- FAIL: TestFillerOnly_RankFewerStepsFirst (0.00s)
--- FAIL: TestFillerOnly_AlreadyAdoptedByFillerRecipe (0.00s)
--- FAIL: TestFillerOnly_ExpandsChainUnitsAndParents (0.00s)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/setplay	0.022s
FAIL
```

- 赤の先頭は狙ったテスト `TestFillerOnly_SumEqualsKAMinusRemain` である（失敗の行は上の逐語。当たる組の 3 つが 0 行になり、当たらない組〔Σ=35〕は 0 行のままなので赤にならない）。サブテストの失敗の行は `grep -A1` で拾い直して貼った（レビュー 低-5）。meaty / gap の既存テストは赤にならない（この変更の射程外であることの確認にもなる）。
- 戻した後に `git diff --stat` でサービスが実装どおりであることと、同じパッケージが `ok` であることを確かめた。

### 3.3 i18n のキーの数

`ja` ／ `en` の `setplay` の配下へ同じ 18 キーを足した（`git diff --stat` で両方 +22 行・−0 行）。追加は Python で同じキー集合を両方へ入れた。ロケール全体のキー（入れ子を含む）を数えた結果は `ja` 1158 ／ `en` 1158・集合として一致（`json.load` で両方の鍵の集合を作って比較）。

### 3.4 既存のテストを変えたもの

- `cmd/tacpendium/startup_schema_test.go` の `TestPrepareSchema_DeterministicFailureDoesNotLoop`：
  - 旧は「最大版の中身・版だけ 1 つ前」の DB を作り、当て直すと必ず失敗することを前提にしていた。これは `000009`（行の INSERT が重複で落ちる）の性質であり、最大版の性質ではない。
  - `000010` は UPDATE だけで当て直しても成功するため、`000010` を足した時点で失敗が起きず、検査が成り立たなくなった（`error is not startupGuidance: <nil> <nil>`）。
  - 版を 9 に固定した（`const failV = 9`）。**主張の中身（戻す → やり直す → 失敗を繰り返さない・案内の文言）は変えていない。**
- 部品テストの既存の 2 つの見本（`oneItem`・`gapRes`）に `remain: 0` を足した（型に必須のフィールドを足したため）。

---

## 4. キャラ固有の安全飛び（指示書 §1.3・§9.4-3）

- **扱わない**（開発者の決定）。制約の告知に 1 行（`safeJumpScope`）。将来課題として設計伝達レポート §4 へ書いた。
- 実データで見えた例（Plan で提示した事実）：ラシードの強化ジャンプ（`buffed_jump_forward`・44F）、C.ヴァイパーのハイジャンプ（`high_jumping_*`・49F）。

---

## 5. §4.4 否定形確認

指示書 §4.4 のとおり、撤回・変更した定義は無い（新しい形を足すだけ）。走査は不要。

---

## 6. 判断したこと（複数案と選定の理由）

| # | 判断 | 採った案 | 採らなかった案と理由 |
|---|---|---|---|
| 1 | 安全飛びの値 V を読む場所 | 画面が `characters.customStates` から読み、`mode=filler&remain=V` を呼ぶ | サーバが `custom_states` を読む案＝提案のサービスに新しい読み手（characters のリポジトリ）が要る。A4 と同じ計算を呼ぶだけなので API を増やさない方が面が小さい |
| 2 | X ≥ KA の扱い | 200 ＋ 0 件 ＋ 理由コード（負 KA と同じ形） | 400 にする案＝保存できる正当な入力の組（KA と X）であり、不正入力ではない |
| 3 | X < 0 | 400（ハンドラ）＋ サービスでもエラー（防御） | エンジンのエラーを握り潰す既存の流れに乗せる案＝黙って 0 件になり、理由が分からない |
| 4 | 安全飛びの行の「採用済み」 | 出さない | サーバの判定をそのまま出す案＝サーバは繋ぎだけのレシピで数えるため、保存した「繋ぎ ＞ 前ジャンプ ＞ 技」とは一致せず、誤った「採用済み」／「未採用」が出る。重複の保存は保存時の 409（VAL-S04）で守られる |
| 5 | 起動テストの前提崩れ | 版を 9 に固定 | `000010` を当て直しで失敗する形にする案＝マイグレを検査のために冪等でなくすのは本末転倒 |
| 6 | `COMMON_MOVE_CODES` の `"jump_forward"` | 定数へ置き換えた（値は同じ） | 残す案＝`check-enum-sync.sh` の散在がベースラインから 1 件増える |
| 7 | 並び（A4） | 手数の少ない順 → 表記の昇順 | Σ繋ぎで並べる案＝全行で KA − X に等しく意味が無い |

---

## 7. 作業の種類・触った面・回したテスト（`rules-work-map` §1.1）

- **触った面**：Go のサービス層 ／ API ／ Go のモデル ／ マイグレ・seed ／ 画面 ／ E2E spec ／ `cmd/`（テストのみ）。**段 (ii) の E2E 全数を回す面である。**

### 7.1 段 (i)

```bash
go test ./internal/service/setplay/ ./internal/api/setplay/          # ok / ok
go test ./internal/infra/migration/ -run M4704 -count=1              # ok
bash scripts/check-migration-license.sh                              # EXIT=0 結果: 違反なし
make test-go > $S/go3.txt 2>&1; echo "EXIT=$?"                        # EXIT=0 / --- FAIL 0 件
cd web && pnpm exec tsc --noEmit -p tsconfig.json                     # 出力なし(EXIT=0)
make test-web-related F="src/features/combo/moveSurfacing.ts src/constants/move-code.ts src/features/setplay/components/SetplaySuggestionSection.tsx src/features/setplay/safeJump.ts"
#   EXIT=0 / Test Files 27 passed (27) / Tests 615 passed (615)
make e2e-only P="m47-04"                                              # EXIT=0 / 3 passed (31.2s)
bash scripts/check-import-order.sh   # EXIT=0 結果: 違反なし
bash scripts/check-enum-sync.sh      # EXIT=0 結果: ベースラインどおり(増加なし)
bash scripts/check-browser-storage-keys.sh  # EXIT=0 結果: 違反なし
```

### 7.2 段 (ii)（取り込み後＝最後のソース変更のコミット `7786b97` の後に回した）

`!debug` のファイルには触れていないが、Go は debug（段 (ii)）と非 debug（段 (i)・§7.1）の両方を回した。

```bash
make test-go-debug > $S/go-debug2.txt 2>&1; echo "GO EXIT=$?"
grep -cE "^--- FAIL" $S/go-debug2.txt; grep -cE "^(ok|FAIL|\?)" $S/go-debug2.txt
make test-web > $S/web2.txt 2>&1; echo "WEB EXIT=$?"
grep -E "Test Files|Tests " $S/web2.txt
make e2e > $S/e2e2.txt 2>&1; echo "EXIT=$?"
grep -c "✘" $S/e2e2.txt; grep -E "passed|failed|flaky" $S/e2e2.txt | tail -3
```

```text
GO EXIT=0
0
72
WEB EXIT=0
 Test Files  247 passed (247)
      Tests  3230 passed (3230)
EXIT=0
0
  416 passed (8.5m)
```

- **取り込み前**（実装の最後のコミット `c8e0ac6` の後）にも同じ段 (ii) を回した：Go debug EXIT=0・`--- FAIL` 0・結果行 72 ／ Vitest EXIT=0・247 files・3228 tests ／ E2E EXIT=0・`✘` 0・416 passed (8.5m)。取り込みで部品テストを 2 本足したため、Vitest は 3228 → 3230。
- go-debug の `0` は `--- FAIL` の件数、`72` はパッケージの結果行（`ok` ／ `FAIL` ／ `?`）の数である。
- e2e の `0` は、出力に含まれる失敗の印 `✘` の件数である。新しい spec の 3 本を含む。
- **E2E の基準値（着手前）は採らなかった。★指示書 §3.3-7 は「E2E の全数の基準値（着手時に 1 回）」を求めていた。⇒ 指示書からの逸脱である**（レビュー 中-1）。Plan では playbook §4.46 の規約 1（直前のマージが 1 本なら採らない）で採らないと書いたが、着手時の `main`（`09a5bf1`）の直前には 2 本のマージ（#295・#296）が入っており、規約 2（2 本以上の合流なら採る）に当たっていた。**Plan の判定の誤りである。** 全数は 416 本すべて緑・失敗 0 件だったため、比べる対象（着手前から赤だった spec）は生じなかった。設計伝達レポート §2 に逸脱として残した。
- `$S`＝このセッションの scratchpad。出力はファイルへ全量を落とし、パイプを挟まずに終了コードを取った。

### 7.3 常設の検査

`docs/process/rules-machine-checks.md` の表の全数から、リリース系の 4 本（`check-release-archive.sh` ・ `check-release-extraneous.sh` ・ `check-manual-images.sh` ・ `check-dist-readme.sh`）を除いた 16 本を回した。**1 本目は `check-artifact-integrity.sh`**。

- 回した時点：本書の §7.2・§10・§11・§12、`progress-log.md` の索引行、レビュー報告の取り込み結果、設計伝達レポートを書き終えた後（コミット `b8d743e` ＋ §7.2 の差し替えの時点）。
- 出力はファイルへ全量を落とし、終了コードはパイプを挟まずに取った。

```bash
for c in artifact-integrity stop-discipline progress-log-index completion-report-md-emphasis instruction-format doc-refs browser-storage-keys third-party-attribution enum-sync import-order md-emphasis derived-docs doc-inventory migration-license public-snapshot followup-backlog; do bash scripts/check-$c.sh > $O/$c.txt 2>&1; echo "check-$c.sh EXIT=$?"; done
```

| 検査 | EXIT | 結果の行（逐語） |
|---|---|---|
| `check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `check-progress-log-index.sh` | 0 | OK  検査した 148 件すべてが progress-log に現れる(ALLOW 除外 17 件) ／ 結果: 違反なし |
| `check-completion-report-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-instruction-format.sh` | 0 | 結果: 違反なし |
| `check-doc-refs.sh` | 0 | 結果: dead reference なし(例示 8 件は ALLOW 表で除外。--list-allow で一覧) |
| `check-browser-storage-keys.sh` | 0 | OK  台帳と実装が一致(未記載キーの使用なし・状態のズレなし) ／ 結果: 違反なし |
| `check-third-party-attribution.sh` | 0 | 結果: 違反なし |
| `check-enum-sync.sh` | 0 | 結果: ベースラインどおり(増加なし) |
| `check-import-order.sh` | 0 | OK  ベースラインより 1 ファイル少ない ／ 結果: 違反なし（着手前から。設計伝達レポート §4-6） |
| `check-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-derived-docs.sh` | 0 | 情報提供型。⚠ 陳腐化疑い 6 行（`code-facts.md` ・ `docs-map.md` ・ digest 4 本）。再生成は設計卓の手番（`D-979`） |
| `check-doc-inventory.sh` | 0 | 結果: 型に無いファイルなし |
| `check-migration-license.sh` | 0 | 結果: 違反なし |
| `check-public-snapshot.sh` | 0 | 結果: 違反なし |
| `check-followup-backlog.sh` | 0 | 情報提供型。`followup-backlog.md` は編集していない |

**この手番で新しく作った報告の「閉じない強調」**（`D-761`。継続更新ファイルの `progress-log.md` は渡さない）：

```bash
bash scripts/check-md-emphasis.sh docs/progress/M47-04-completion-report.md docs/progress/m47-04-review.md > $O/md-files.txt 2>&1; echo "EXIT=$?"
```

```text
md-files EXIT=0
検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

`$O`＝scratchpad の `final/`。

---

## 8. `CHANGE-245` §2 と as-built の突き合わせ（§7.4）

| # | 通知書 §2 の反映案 | as-built | 差 |
|---|---|---|---|
| a | 提案の形に「繋ぎだけ」。入力＝残り {X}F。結果の行は当てる技を持たず「残り {X}F」。既定値・範囲・並び順は Plan で決める | モード「繋ぎだけ」。入力「繋ぎの後に残す有利 [X] F」（**既定 4・下限 0・上限なし**。X ≥ KA は押す前に理由、サーバは 0 件＋`remain_not_below_knockdown`）。行は「残り{X}F」。**並びは手数の少ない順 → 表記の昇順**（推測）。当てる技の条件（種別・特定の技・重ねる持続の位置・並び順）はこのモードでは出さない | 入力の項目名は「繋ぎの後に残す有利」 |
| b | 「5F 安全飛び」「6F 安全飛び」「真安全飛び」のボタン。押すと (a) と同じ計算。採用のパネルでジャンプから出す技を選ぶ（保存するか表示だけかは Plan）。値が無いキャラの扱い（Plan） | 3 ボタンは**繋ぎだけのモードの中**に置いた（5F → 6F → 真。値つきのラベル）。押すと X を V にして (a) と同じ API を呼ぶ。採用で技を選ぶ（候補＝通常技のジャンプ攻撃〔垂直版を含む〕＋特殊技全部、先頭に「技を出さない」）。**保存する**（「繋ぎ ＞ 前ジャンプ ＞ 技」／「繋ぎ ＞ 前ジャンプ」）。値が無い種類は押せず、1 つも無いキャラは理由を出す | 置き場（繋ぎだけのモードの中）と、安全飛びの行で採用済みの印を出さないこと |
| c | `custom_states` の JSON に `states` の外のキーとして安全飛びの値。既存の `states` の読み方は変えない。知らないキーは無視 | キー `safe_jump`・形 `{"true": T, "f5": T−1, "f6": T−2}`（「繋ぎの後に残すフレーム」）。31 キャラ全員に入れた（マイグレ `000010`）。既存の読み手（Go・TS）は `states` だけを読み、テストで固定 | なし |
| d | 提案の API に新しい形を指定する方法（変わる場合だけ） | **変わる**：`mode` の値に `filler`、query `remain`（filler のとき必須・0 以上の整数・違反は 400）。応答の行に `remain`（filler のとき残り F。他は 0）。理由コード `remain_not_below_knockdown` | — |
| e | 当てる技を持たないレシピの保存の検証（変わる場合だけ） | **変わらない**。VAL-S01/02/04/05/06 は「1 歩以上」しか見ず、role も保存しない（§3.3-2 の実査） | — |
| f | キャラ固有の安全飛びを扱うか。扱わない場合は告知か注記に「通常のジャンプによる安全飛びだけ」 | 扱わない。制約の告知に 1 行（「安全飛びは、通常の前ジャンプによるもの…だけを扱います」） | なし |

---

## 9. 変更統計（`E-225`）

```text
$ git diff --stat 09a5bf1 -- . ':!docs'
 cmd/tacpendium/startup_schema_test.go              |  17 +-
 internal/api/setplay/dto.go                        |   4 +-
 internal/api/setplay/handler.go                    |  19 +-
 internal/api/setplay/handler_test.go               |  89 +++++++
 internal/infra/migration/migrate_m4704_test.go     | 166 +++++++++++++
 internal/model/move.go                             |   7 +
 internal/service/setplay/filler_only_test.go       | 271 +++++++++++++++++++++
 internal/service/setplay/service.go                | 141 ++++++++++-
 migrations/000010_data_seed_safe_jump.down.sql     |   9 +
 migrations/000010_data_seed_safe_jump.up.sql       |  48 ++++
 web/e2e/m47-04-filler-only-and-safe-jump.spec.ts   | 127 ++++++++++
 web/src/constants/move-code.ts                     |   8 +
 web/src/features/combo/customStates.test.ts        |  14 ++
 web/src/features/combo/moveSurfacing.ts            |   4 +-
 web/src/features/setplay/adoptName.test.ts         |  31 ++-
 web/src/features/setplay/adoptName.ts              |  32 +++
 web/src/features/setplay/api/setplayApi.test.ts    |  24 ++
 web/src/features/setplay/api/setplayApi.ts         |  11 +-
 .../setplay/components/SetplayLimitationNotice.tsx |   2 +
 .../components/SetplaySuggestionSection.test.tsx   | 214 ++++++++++++++++
 .../components/SetplaySuggestionSection.tsx        | 267 +++++++++++++++++---
 web/src/features/setplay/safeJump.test.ts          | 103 ++++++++
 web/src/features/setplay/safeJump.ts               |  85 +++++++
 web/src/features/setplay/types.ts                  |  18 +-
 web/src/locales/en.json                            |  22 ++
 web/src/locales/ja.json                            |  22 ++
 26 files changed, 1709 insertions(+), 46 deletions(-)
```

- **新規のファイル 7 本はすべて + だけ**（`filler_only_test.go`・`migrate_m4704_test.go`・`000010` の up / down・E2E spec・`safeJump.ts`・`safeJump.test.ts`）。作る前に同名が無いことを確かめた。
- 既存のテストファイルの deletions は、`adoptName.test.ts` の import の 1 行（複数の名前を取る形へ）と、`startup_schema_test.go` の書き換え（§3.4）、見本への `remain` の追加に伴う行だけである。**既存のテストは消えていない。**

---

## 10. ■ 併せて更新が要るもの

- **消費した番号**：マイグレ **`000010`** を消費した（`ls migrations/` の実査で `000009` の次）。**⇒ ボード §2.2 の「次に払い出す番号」を `000011` へ**（設計卓）。CHANGE 番号は払い出していない（`CHANGE-245` は設計卓が起票・登録済み）。
- **その番号の写し先**：ボード §2.2（設計卓）。本サブは `docs/process/parallel-board.md` を編集していない。
- **版を上げた文書の参照元**：なし。
- **`DES-005` 項目 12 ／ `DES-003` `characters` の節 ／ `DES-002` §4.2**：設計卓が受理の手番で `CHANGE-245` を §8 の as-built で反映する。**`DES-006` §6 は変更なし**（§8-e）。
- **`docs/design/testid-convention.md`**：新しい `data-testid` を 13 個足した（`setplay-mode-filler`・`setplay-filler-panel`・`setplay-filler-remain`・`setplay-filler-help`・`setplay-filler-remain-hint`・`setplay-safe-jump`・`setplay-safe-jump-{f5,f6,true}`・`setplay-safe-jump-unavailable`・`setplay-safe-jump-attack`・`setplay-safe-jump-no-jump-forward`・`setplay-empty`）。**指示書 §2.2 が `docs/design/` を変えないとしているため、一覧への追記は設計卓へ回す**（設計伝達レポート §4）。
- **`web/CLAUDE.md` §1 台帳**：変更なし。
- **`docs-map.md`**：再生成しない（`D-979`）。
- **実施の状態**（Phase D の後に記入）
  - `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**（本報告と同じコミット）。
  - 設計伝達レポート `docs/handover/design-reports/20260927-m47-04-design-exceptions.md` を**作成済み**。
  - 常設の検査は §7.3 を参照。

---

## 11. レビューの取り込み

レビュー報告 `docs/progress/m47-04-review.md` の末尾「取り込み結果（自動トリアージ）」に、14 件の採否と理由を記録した。

| 優先度 | 件数 | 採用 | 不採用 |
|---|---|---|---|
| 高 | 4 | 4 | 0 |
| 中 | 5 | 5（うち中-4 は質問への回答） | 0 |
| 低 | 5 | 4 | 1（低-1） |

- **高-1〜3 はすべて「実装が変わったのに注記が旧のまま」の型である。** godoc（`Reason`）・値域の注記（`S`・`N`・`TargetActive`・`G`）・E2E spec の前提コメント（終端のマイグレ版）である。テストも型検査も緑のまま残る型であり、レビューが読んで見つけた。
- **高-4** は完了報告の段取りの問題である（§7.3 を後で埋める予定にしていた）。§7.3 を埋めた。
- **中-1**（E2E の基準値）は逸脱として設計伝達レポート §2 に残した。
- 低-1 の不採用の理由は、既存の数値の欄と同じ形であり、この欄だけ整えると不揃いになるためである。
- 取り込みでソースを変えたため（`7786b97`）、段 (ii) を取り込み後にもう一度回した（§7.2 の記録は取り込み後のものに差し替えた）。

---

## 12. 設計伝達レポート §4 へ回す原稿

**停止規律の上限には達していない**（未解消のまま停止した項目は無い）。設計伝達レポート `docs/handover/design-reports/20260927-m47-04-design-exceptions.md` の §4 へ次を書いた（`followup-backlog.md` は編集していない＝`D-838`）。

1. **豪鬼の `moves.jump_forward.total` の設定ミス**（45 → 43。開発者からの申し送り。`moves` の修正は別のサブ）。
2. **キャラ固有の特殊技等による安全飛び**（将来課題。開発者の指示）。
3. キャミィの `cannon_strike_*`・ベガの `somersault_skull_diver` がジャンプからの派生として未登録（事実の申し送り）。
4. `docs/design/testid-convention.md` への `data-testid` 13 個の追記（設計卓）。
5. レビュー 低-1（不採用）の繰越。
6. `check-import-order.sh` のベースラインが着手前から 1 下がっている（本サブの変更によるものではない）。

---

## 13. 再実行（§7.3 を書き終えた後）

完了報告を入力に取る 3 本と、新しい報告の強調検査を回し直した。

```text
check-progress-log-index.sh EXIT=0 | 結果: 違反なし
check-completion-report-md-emphasis.sh EXIT=0 | 結果: 違反なし
check-doc-inventory.sh EXIT=0 | 結果: 型に無いファイルなし
md EXIT=0 | 検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

---

## 14. 追補：開発者の手動確認のフィードバック（2026-09-27）

開発者が手動で確認した。**挙動は問題なし**とのことで、次の 2 点だけを直した（コミット `47ffd24`）。

| # | 開発者の指摘（逐語） | 直したこと |
|---|---|---|
| 1 | 「『繋ぎだけ』というボタン名に違和感を感じるため、別の候補を出して欲しい。」 | 候補 4 つ（空振りだけ ／ 有利調整 ／ 残り有利指定 ／ 空振りで有利調整）から開発者が **「有利調整」** を選んだ。`setplay.modeFiller`＝「有利調整」（en「Adjust advantage」）。欄の名前も合わせて「繋ぎの後に残す有利」→ **「調整後の有利」**（`fillerRemainLabel`・`fillerRemainAria`・`fillerRemainNotBelowKnockdown` の語）。API の値 `filler` と計算の呼び名（繋ぎだけ＝A4）は変えていない |
| 2 | 「繋ぎの後に残す有利について、デフォルトで0が入っているが、例えば63とか入れたい時に、この0を消す事ができないせいで、少し入力に手間がかかることを直したい。（テキストクリック、左、6入力、右、0削除、3を入れるみたいな事になるのが面倒）」 | 原因は、欄を数値で持ち、空にした瞬間に 0 へ戻していたこと（`Number("") \|\| 0`）。**欄を文字列で持ち、空欄を許した。クリックで中の数を全選択する**（そのまま「63」と打てば置き換わる）。**空欄・0 以上の整数でない間は「提案を出す」を押せず、欄の下に「0 以上の整数を入れてください」**（開発者の選択＝「押せなくして一言出す」）。重ねる・汚連携では押せるまま。安全飛びのボタンは空欄でも押せ、欄に値が入る |

- **レビュー 低-1（小数で 400）はこの直しで解消した**（小数も「整数でない」として押せない）。
- **既存の数値の欄（重ねる持続の位置・空振りの位置）は変えていない。** 同じく空にすると最小値へ戻る。開発者の指摘は「調整後の有利」の欄についてであり、他の欄を揃えるかは設計伝達レポート改訂① §4-5 に書いた。
- テスト：部品テスト 5 本（空欄で押せず、63 を入れると送る ／ 小数 ／ クリックで全選択 ／ 重ねる・汚連携では止めない ／ 空欄でも安全飛びは押せる）と E2E 1 本（「有利調整」の表示 → クリックして「63」で置き換わる → 空欄で押せない → 63 で提案が出る。KA 81 − 63 = 18＝立ち弱K）を足した。

### 14.1 段 (i)

```text
cd web && pnpm exec tsc --noEmit -p tsconfig.json      # 出力なし
make test-web-related F="src/features/setplay/components/SetplaySuggestionSection.tsx"
#   EXIT=0 / Test Files 4 passed (4) / Tests 72 passed (72)
make e2e-only P="m47-04"                                 # EXIT=0 / 4 passed (31.6s)
bash scripts/check-import-order.sh                       # 結果: 違反なし
bash scripts/check-enum-sync.sh                          # 結果: ベースラインどおり(増加なし)
```

- E2E の 1 回目は新しい 1 本が赤だった（`EXIT=2`）。画面の部分は通り、最後の「残り63F」の行が出なかった。KA 80 − 63 = 17 に一致する繋ぎがリュウに無いためで、見本のデータの誤りである。KA を 81 にして緑にした。

### 14.2 段 (ii)（コミット `47ffd24` の後）

```bash
make test-go-debug > $S/go-debug3.txt 2>&1; echo "GO EXIT=$?"
grep -cE "^--- FAIL" $S/go-debug3.txt; grep -cE "^(ok|FAIL|\?)" $S/go-debug3.txt
make test-web > $S/web3.txt 2>&1; echo "WEB EXIT=$?"; grep -E "Test Files|Tests " $S/web3.txt
make e2e > $S/e2e3.txt 2>&1; echo "EXIT=$?"
grep -c "✘" $S/e2e3.txt; grep -E "passed|failed|flaky" $S/e2e3.txt | tail -3
```

```text
GO EXIT=0
0
72
WEB EXIT=0
 Test Files  247 passed (247)
      Tests  3235 passed (3235)
EXIT=0
0
  417 passed (8.4m)
```

- Vitest は 3230 → 3235（部品テスト 5 本）、E2E は 416 → 417（新しい 1 本）。


### 14.3 常設の検査（§14 を書き終えた後）

§7.3 と同じ 16 本を回した。**全 16 本 EXIT=0**（`check-artifact-integrity.sh` を 1 本目）。完了報告とレビュー報告を `check-md-emphasis.sh` のファイル引数モードへ渡し、`検出: 0 行`。

---

## 15. 追補②：重ねる持続の位置・空振りの位置の欄（2026-09-27）

§14 の確認の後、開発者から（逐語）：「動作確認取れた。『重ねる持続の位置』と『空振りの位置』の欄も同じ方法で直してください。」 ⇒ 同じ直し方を 4 欄へ当てた（コミット `665a69a`）。

| 欄 | 旧 | 新 |
|---|---|---|
| 重ねる持続の位置 最小 | 空にすると 1 へ戻る | 空欄を許す。**1 以上の整数**でない間は押せず「最小には 1 以上の整数を入れてください」 |
| 重ねる持続の位置 最大 | 空欄＝上限なし（0 を打つと空欄へ戻る） | 空欄＝上限なし（今のまま）。**空欄か整数**でない間（小数等）は押せず「最大は空欄（上限なし）か整数にしてください」。0 を打つと 0 のまま表示され、上限なしとして扱う |
| 空振りの位置 最小 ／ 最大 | 空にすると 1 ／ 13 へ戻る。範囲外は 1〜13 へ丸める | 空欄を許す。**1〜13 の整数**でない間は押せず「1〜13 の整数を入れてください」。**範囲外は丸めずに知らせる** |

- 4 欄ともクリックで中の数を全選択する（調整後の有利の欄と同じ）。
- 押せない判定は**いまのモードが使う欄だけ**を見る（重ねる＝最小・最大 ／ 汚連携＝空振りの位置 ／ 有利調整＝調整後の有利）。使っていないモードの欄が正しくなくても、API へは既定値（1 ／ 0 ／ 1 ／ 13）で埋めて送る。その値はそのモードでは API が読まない。
- **API へ送る値は、正しい入力では今と同じ**（最大の空欄は 0＝`n_max` を送らない）。既存の部品テスト・E2E は無改修で緑。
- テスト：部品テスト 5 本（最小の空欄 ／ 最大の空欄と小数 ／ 空振りの位置の空欄と範囲外 ／ 使っていないモードの欄は止めない ／ 4 欄の全選択）、E2E 1 本（最小と空振りの位置の最大をクリックして打つ → 置き換わる → 空で押せない → 直すと提案が出る）。

### 15.1 段 (i)

```text
cd web && pnpm exec tsc --noEmit -p tsconfig.json      # 出力なし
make test-web-related F="src/features/setplay/components/SetplaySuggestionSection.tsx"
#   EXIT=0 / Test Files 4 passed (4) / Tests 77 passed (77)
make e2e-only P="m47-04 m19-01 m19-02 m19-03 m24-05"    # EXIT=0 / 28 passed (48.3s)
bash scripts/check-import-order.sh                       # 結果: 違反なし
bash scripts/check-enum-sync.sh                          # 結果: ベースラインどおり(増加なし)
```

- 部品テストの 1 回目は新しい 5 本が赤だった。`renderPanel` が定義されていない `describe` の中へ足したためで、テストの書き方の誤りである。`render` を直接呼ぶ形に直して緑にした。

### 15.2 段 (ii)（コミット `665a69a` の後）

```text
make test-go-debug  → GO EXIT=0 / --- FAIL 0 / 結果行 72
make test-web       → WEB EXIT=0 / Test Files 247 passed (247) / Tests 3240 passed (3240)
make e2e            → EXIT=0 / ✘ 0 / 418 passed (8.4m)
```

- コマンドは §14.2 と同じ形（出力はファイルへ全量・パイプを挟まずに終了コードを取った）。

---

## 16. 追補③：汚連携の空振りの位置の最小 > 最大（2026-09-27）

開発者から（逐語）：「あなたのスコープとは異なる部分で、調べている最中に気付いたのだが、汚連携について、5~1みたいな入力も出来てしまうのは正しい？これも重ねると同じように左辺を右辺が超えないように直すべき気がしている。これも直してもらえますか？」

- **実査**：重ねるモードは、最大 < 最小のとき欄の下に「最大が最小より小さいため、このままでは提案は 0 件になります」を出す（押すことはでき、サーバは 0 件を返す）。汚連携モードには同じ注記が無く、5〜1 と入れても何も出ずに 0 件になっていた（サーバの `gapBand` は最小 > 最大のとき空の受理帯を返す）。
- **直したこと**（コミット `0fc497e`）：汚連携の空振りの位置で最小 > 最大のとき、同じ文面の注記を欄の下に出す（`setplay.gapMaxBelowMinHint`・`data-testid="setplay-gap-max-hint"`）。**重ねるモードと同じく注記だけ**で、「提案を出す」は押せるまま。等しい値（例 5〜5）は正当。欄が空・範囲外のときは §15 の注意だけを出す。
- テスト：部品テスト 1 本・E2E の §15 の 1 本に 5〜1 の注記と解消を足した。

### 16.1 段 (i)

```text
cd web && pnpm exec tsc --noEmit -p tsconfig.json      # 出力なし
make test-web-related F="src/features/setplay/components/SetplaySuggestionSection.tsx"
#   EXIT=0 / Test Files 4 passed (4) / Tests 78 passed (78)
make e2e-only P="m47-04 m19-02"                          # EXIT=0 / 10 passed (36.0s)
```

- E2E の 1 回目は §15 の 1 本が赤だった（`EXIT=2`）。既にフォーカスのある欄をもう一度クリックしても全選択されない（フォーカスの移動で選ぶ）ため、打った「1」が「51」になっていた。**画面の仕様どおり**であり、テストの手順を `fill` に直して緑にした。

### 16.2 段 (ii)（コミット `0fc497e` の後）

- Go debug EXIT=0・`--- FAIL` 0・結果行 72 ／ Vitest EXIT=0・247 files・3241 tests。
- **E2E 全数はこのコミットでは記録しない。** 実行中に次の変更（§17）で作業ツリーのソースを書き換えたため、その回の結果は無効として捨てた（E2E スタックは作業ツリーのソースを配る）。§17.2 の全数が本節の変更も含む。

---

## 17. 追補④：最小 > 最大のときは「提案を出す」を押せない（2026-09-27）

§16 の後、製造が「重ねる・汚連携とも、この状態で押せなくもできる」と伝えたのに対し、開発者から（逐語）：「提案押せなくしてください」

- **直したこと**（コミット `b6b22c3`）：
  - 重ねる＝最大（空欄以外）< 最小、汚連携＝最大 < 最小 のとき、そのモードの「提案を出す」を押せなくした。§15 の「いまのモードの欄が正しくない間は押せない」に同じ判定として加えた。
  - 注記の文面を「最大が最小より小さいため、**提案を出せません。最大を最小以上にしてください**」（en「Max is below min, so suggestions cannot be generated. Set max to at least min」）へ直した。**重ねるモードの `setplay.nMaxBelowMinHint` は `M47-02` の as-built の文面**（旧「このままでは提案は 0 件になります」）であり、押せない以上は失効するため同時に直した。
  - 等しい値・最大が空欄（上限なし）は押せる。
- テスト：部品テスト 2 本（重ねる・汚連携で押せず、直すと押せる）・E2E の §15 の 1 本に「押せない」を足した。

### 17.1 段 (i)

```text
cd web && pnpm exec tsc --noEmit -p tsconfig.json      # 出力なし
make test-web-related F="src/features/setplay/components/SetplaySuggestionSection.tsx"
#   EXIT=0 / Test Files 4 passed (4) / Tests 80 passed (80)
bash scripts/check-import-order.sh                       # 結果: 違反なし
```

### 17.2 段 (ii)（コミット `b6b22c3` の後。§16 の変更を含む）

```text
make test-go-debug  → GO EXIT=0 / --- FAIL 0 / 結果行 72
make test-web       → WEB EXIT=0 / Test Files 247 passed (247) / Tests 3243 passed (3243)
make e2e            → EXIT=0 / ✘ 0 / 418 passed (8.4m)
```

- コマンドは §14.2 と同じ形（出力はファイルへ全量・パイプを挟まずに終了コードを取った）。


### 17.3 常設の検査（§15〜§17 を書き終えた後）

§7.3 と同じ 16 本を回した。**全 16 本 EXIT=0**（`check-artifact-integrity.sh` を 1 本目）。完了報告とレビュー報告を `check-md-emphasis.sh` のファイル引数モードへ渡し、`検出: 0 行`。
