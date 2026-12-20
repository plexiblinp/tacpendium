# M69-02 完了報告——ジャンプ攻撃を重ねる技にするときの計算（着地の直前で当てる ・汚連携では候補にしない）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M69-02-jump-attack-meaty-timing.md` v1.0.0 |
| ブランチ | `claude/cool-maxwell-ns1k2o`（入口の確認で `main` ではなかったため、そのまま使った） |
| 着手基点 | `271683e` |
| 製造 | 製造担当 Claude Code（`/ipf M69-02`）／ 2026-12-19 |
| 設計伝達レポート | `docs/handover/design-reports/20261219-m69-02-design-exceptions.md` |
| レビュー | `docs/progress/m69-02-review.md`（Phase B。§11 を参照） |
| 状態 | **完了**（2026-12-19・開発者の手動確認 (a)〜(c) 済み。開発者の指示「Close and hand over」＝高い位置で当てる重ねと「一部のみ計算」の文言は設計卓へ申し送る＝設計伝達レポート §4-6 ・§4-7） |

---

## 1. 要約

- **重ねるモード**: ジャンプ攻撃の当たる瞬間を、前ジャンプの全体 J から数える。式は **T ＝ J − d**（d ＝ 0）。エンジンへは `Target{Startup: T, Active: 1}` を渡す（エンジンは無改修）。**⇒ Σ繋ぎ ＝ KA ＋ 1 − J**。行には前ジャンプを**表記用親**（計上ゼロ）として、当てる技の直前に出す。
  - J はデータから読む（前ジャンプの `jump_forward.total`）。
  - ★C・ヴァイパーのハイジャンプ攻撃（`high_jumping_*`）は **J ＝ `high_jump.total` − 着地硬直 3 ＝ 46 ・踏み切り 7**（レビュー 高-1 を受けた開発者の実測。Plan の Q2 の「49 を J にする」から改めた＝§11）。
- **間に合わない技を外す**: 踏み切り ＋ 発生 ＞ T の技は外す。踏み切りは既定 4F、ザンギエフ ・リリーだけ 5F（実測）。今のデータで外れる技は 0 本。
- **汚連携のモード**: ジャンプ攻撃は当てる技にしない（自動列挙 ・名指しの両方）。
- **垂直ジャンプからしか出ない技**（`neutral_jumping_*` ・`high_jumping_neutral_*` の 7 行）は、どのモードでも当てる技にしない。
- **制約の告知**（`setplay.limitations.outOfScope`）を 5 言語で直した。
- **変えていないもの**: 地上の技の計算 ・安全飛び（繋ぎだけ）のモード ・API の形 ・データ（`migrations/` ・`character_data/`）・`docs/design/` ・`docs/handover/`（`followup-backlog.md` を含む）・`go.mod` ・`web/package.json`。確かめた出力は §9。

## 1.1 Plan の承認（開発者の回答の引用・2026-12-19）

Plan の段で撤退条件 §9.3-2（踏み切りの F 数がデータに無い）に当たり、止めて問うた。回答は対話で得た。

| # | 問い | 開発者の回答 |
|---|---|---|
| §9.4-1 ・2（Q2） | J の読み方と d | 「moves から読む・d=1 (推奨)」→ 実測の後に **「d0で実装に進む」** |
| Q3 | 前ジャンプをレシピに出すか | 「表記用親として出す (推奨)」 |
| Q4 | 垂直ジャンプ専用の技 | 「重ねる候補から外す (推奨)」 |
| Q5 | NMin との関係（N は常に 1） | 「特例を作らない (推奨)」 |
| §9.4-3（Q6） | 汚連携で技を名指ししたとき | 「名指しでも出さない (推奨)」 |
| §9.3-2（Q1） | 踏み切りの F 数 | 「実機で測ってから」。実測＝「①、最速だと基本は5F目から。ただしザンギエフのみ6F目から。」「リリーも6F目からでした。全キャラ見ましたが、ザンギエフとリリーの2キャラだけ特殊。」 |
| ② | 前ジャンプの全体 | 「これは全キャラあっている。」 |
| ③ | d の実測（リュウ） | 「ジャンプ弱P（立ちしゃがみ共通）ジャンプの水色39 発生までの緑3 持続の赤1(ここが当たる） 硬直の青3」／「ジャンプ強K（しゃがみに対して）ジャンプの水色24 発生までの緑9 持続の赤8(8Fが当たる） 硬直の青5」 |
| ④ | 着地硬直 | 「ジャンプは3Fが一律の硬直。ただしジャンプ攻撃を出していない場合はほぼ全ての行動で硬直をキャンセルできるので、この3を除いた43を全体として扱う。攻撃を出していた場合はこの着地硬直をキャンセルできなくなる。」 |

**③ の読み取り**（製造）: ジャンプ弱P の並びは 39 ＋ 3 ＋ 1 ＋ 3 ＝ 46（データの全体 46 と一致）。当たったのは前ジャンプの 43F 目＝空中の最後のフレームである。**⇒ T ＝ J、d ＝ 0**。開発者の推し（d=1）を、実測で 0 に改めた。

ジャンプ強K の並びは 24 ＋ 9 ＋ 8 ＋ 5 ＝ 46 で、41F 目に持続の 8F 目で当たっている。押すのを 2F 遅らせれば、第 1 持続を 43F 目に置ける。⇒ d=0 と矛盾しない。

## 2. §3.3 着手前の確認の結果

| # | 結果 |
|---|---|
| 1 今の計算 | `suggestTargets`（`suggest_for_combo.go`）は、どの当てる技にも `Target{Startup: データの発生, Active: データの持続}` を渡していた。`isJumpAttack` が効いていたのは 2 か所だけ: `collectTargets` の `fastest_unreachable` の除外を外す所と、`refine` の「ガード時 0F 以上だけ」。⇒ 差し替える口は Target を作る 1 か所で足りた（撤退条件 §9.3-1 には当たらない） |
| 2 安全飛び | 「繋ぎだけ」モードを Remain＝`custom_states.safe_jump.true` で呼ぶ（画面側）。この値は `moves.jump_forward.total` から作った値で、全 32 キャラで一致している（`000010` ・`000011`）。⇒ 揃え方は「同じ前ジャンプの全体を使う」。BE はこれを候補 `mat.cands` の `jump_forward` から読む |
| 3 d ・間に合う条件 ・`high_jumping_*` | d は実測で 0（§1.1）。踏み切りはデータに列が無く、撤退条件 §9.3-2 に当たった ⇒ 開発者が実測した（既定 4 ・ザンギエフ ・リリー 5）。ジャンプ攻撃の発生の最大は 32F（ザンギエフの溜めジャンプ強K）で、5 ＋ 32 ＝ 37 ≤ 44 − 0。⇒ 今のデータで外れる技は 0 本。`high_jumping_*` の元の動きは特殊技 `high_jump`（total 49。`move_derivations` に登録は無い ⇒ code で引く） |
| 4 汚連携の口 | `collectTargets` が `params.Mode` を持つので、そこで外した（自動列挙 ・名指しの両方） |
| 5 既存のテスト | Go＝`service_m5404_test.go`（`jumpFixture` を直した＝§6）・`target_type_sync_test.go`・`suggest_for_combo_golden.json`（ジャンプ攻撃の fixture が無く、差は無かった）。画面＝`SetplaySuggestionSection.golden.test.tsx`（告知の文の差だけ＝§5）・`advantage.test.ts`（不変）。E2E＝`m54-04-special-rush-and-jump-attack.spec.ts` ・`m47-05-suggestion-filters.spec.ts`（どちらも無改修で緑） |
| 6 基準値 | 編集の前に取った（§8.1） |

## 3. 実装（as-built）

| 面 | 変更 |
|---|---|
| `internal/service/setplay/jump_attack.go`（新規） | `jumpAttackHitBeforeLanding`（d=0）・`jumpTakeoffDefault`（4）・`jumpTakeoffByCharacter`（zangief ・lily ＝ 5）・`isNeutralJumpAttack` ・`jumpSources` ・`newJumpSources` ・`jumpLandingRecovery`（3）・`highJumpCode` ・`highJumpTakeoff`（7）・`jumpAttackTarget`（ハイジャンプ攻撃は全体から着地硬直を引く）・`JumpTakeoffCharacters`（検査用）。godoc に式 ・数の例 ・実測（前ジャンプ ・ハイジャンプ）を置いた |
| `internal/infra/migration/canary_setplay_jump_test.go`（新規・取り込み） | 踏み切りの例外のキャラの code と、そのキャラの `jump_forward` が実 seed に在ること（対照つき） |
| `internal/api/setplay/handler.go` | `target_move_id` の注記に、名指しでも 0 件になる例外を足した（取り込み） |
| `suggest_for_combo.go` | 材料に `jumps` を足した。当てる技がジャンプ攻撃なら `jumpAttackTarget` で Target を差し替え、元の動き（launch）を `buildProposal` へ渡す |
| `service.go` | `collectTargets` は、汚連携の ・垂直ジャンプのジャンプ攻撃を名指しの判定より前で外す。`setTarget` ・`buildProposal` は launch を表記用親（`RoleParent` ・`Counted=false`）として当てる技の直前に積む（前ジャンプは接近の手なので接近の印も立つ）。godoc（`isJumpAttack` ・LIMITATION-NOTICE (b) ・費用規則 分類 1）を直した |
| `repository/setplay/repository.go` ・`model/move.go` | godoc に M69-02 の扱いを足した（失効させないため） |
| 画面 | ロケール 5 言語の `setplay.limitations.outOfScope`。`isJumpAttackMove` の規則は変えていない |

### 3.1 設計判断（複数案と選定理由）

- **エンジンへの渡し方**: (a) `Target{Startup: J−d, Active: 1}` を渡す（採用）／ (b) 前ジャンプを繋ぎとして渡し、当てる技の発生を −d にする。(b) はエンジンの「発生 ＞ 0」の検査に当たる。(a) はエンジン無改修で、through の技の「親からの通し値 ・親は計上ゼロ」と同じ考え方になる。
- **前ジャンプの持ち方**: BE が既に読んでいる候補から `jump_forward` を引く。`custom_states.safe_jump` を読むと characters の読み出しが増えるため。開発者の回答 Q2。
- **踏み切りの置き場**: 既定値 ＋ キャラの code の例外表をコードに置いた。先例はキャラ固有の接近技の辞書（`approachCodesFor`）。データへ移すかは設計伝達レポート §4 で申し送る。**推測**: ザンギエフへの 2 択の問いに回答が無いまま実測の続報（「リリーも6F目」）が来たため、推奨案（既定 ＋ 例外表）で進めた。
- **関数 ・テストの名前**は推測で付けた（指示書 §9.2）。
- **`Proposal.TargetActive`** はデータの持続のまま（ジャンプ攻撃でも）。画面は使っていない。

## 4. テスト

| 面 | テスト |
|---|---|
| Go | `service_m6902_test.go`（新規）: `TestJumpAttackTarget_Formula`（リュウ T=43 ・ハイジャンプ T=46 ・ハイジャンプの境目 39 ／ 40（踏み切り 7）・間に合う境目 39 ／ 間に合わない 40 ・踏み切り 5 ・元の動きが無い ・全体が未入力）・`TestJumpTakeoffFor`・`TestService_JumpAttackMeaty_RyuExample`（KA 60 ⇒ 「f18 ＞ 前ジャンプ ＞ ジャンプ弱P」1 行 ・S=61 ・N=1 ・Σ18 ・接近の印 ／ KA 59 ⇒ 0 行）・`TestService_JumpAttackMeaty_GroundUnchanged`・`TestService_JumpAttackGapExcluded`（自動 ・名指し ／ 重ねるの名指しは出る）・`TestService_NeutralJumpAttackExcluded`・`TestService_JumpAttackTakeoffByCharacter`（リュウ 4 は出る ／ ザンギエフ 5 は外れる）・`TestService_JumpAttackWithoutJumpForward` |
| Go（取り込み） | `TestCanary_JumpTakeoffCharactersExistInSeed`（`internal/infra/migration`。実 DB）・`TestService_HighJumpAttackMeaty_ViperExample`（KA 60 ⇒ 「f15 ＞ ハイジャンプ ＞ ハイジャンプ弱P」・S=61 ・N=1 ・Σ15 ／ KA 63 ⇒ 0 行＝着地硬直を引き忘れると赤） |
| Vitest | `limitationsJumpAttack.test.ts`（新規。5 言語の告知が、画面のモード名「重ねる」「汚連携」を含み、M54-04 の旧い言い回しを含まない） |
| E2E | `web/e2e/m69-02-jump-attack-meaty-timing.spec.ts`（新規 2 本）: 重ねる＝ジャンプ弱P を指定すると、どの行も「… ＞ 前ジャンプ（parent ・counted=false）＞ ジャンプ弱P」で、n=1 ・s=61、行の表示は「持続1F目ヒット」／ 汚連携＝自動列挙（limit 3000 の全行）にジャンプ攻撃が 0 行で地上の技は出る。名指しは 0 件 |

## 5. 常設の golden の差（指示書 §2.3）

| golden | 差 |
|---|---|
| `internal/service/setplay/testdata/suggest_for_combo_golden.json` | **なし**（fixture にジャンプ攻撃が無い） |
| `web/src/features/setplay/components/testdata/setplay-suggestion-section.golden.json` | **告知の文の行だけ**（223 行の置き換え）。告知以外の差分行は 0 本＝`git diff -U0 … \| grep "^[-+] " \| grep -cv "out of scope\|対象外\|대상 외\|建议范围\|建議範圍"` → `0` |

## 6. 既存のテストの直し（主張は減らしていない）

| テスト | 直し |
|---|---|
| `service_m5404_test.go` `jumpFixture` | 前ジャンプ ・ハイジャンプ（全体 6）を足し、ジャンプ攻撃の発生を 5 → 2 にした。本サブから、前ジャンプが無いキャラではジャンプ攻撃を出さないため。KA=5 ⇒ T=6 ・Σ繋ぎ=0、踏み切り 4 ＋ 2 ≤ 6。地上の技の行（予算 1 ・N=2）は M54-04 のときと同じ。主張（ジャンプ攻撃は出る ・ガード時 0F 以上で残る ・対照は出ない ／ 消える）は変えていない |
| `service_m5404_test.go` の 2 本（取り込み） | `high_jumping_heavy_kick` が「自動列挙に入る」主張は残し、確かめ方を提案の行から `collectTargets` の直呼びへ変えた（fixture の KA=5 にハイジャンプの踏み切り 7 が収まらず、行としては出ないため。ハイジャンプ攻撃の行は `service_m6902_test.go` で確かめる）。「ガード時 0F 以上だけ」のテストからはハイジャンプ攻撃の主張を外した（同じ理由。通る扱いは通常のジャンプ攻撃で確かめている） |

## 7. 破壊確認（指示書 §4.4）

**(1) 当たる瞬間を今までの式へ戻した**: `suggest_for_combo.go` の `target, launch, ok = jumpAttackTarget(...)` を `_, launch, ok = ...` にした（Target はデータの発生 ・持続のまま）。

```
--- PASS: TestService_JumpAttackIsAutoTarget (0.00s)
--- PASS: TestRefine_BlockSafeOnly_PassesJumpAttack (0.00s)
--- PASS: TestIsJumpAttack (0.00s)
--- PASS: TestJumpAttackTarget_Formula (0.00s)
--- FAIL: TestService_JumpAttackMeaty_RyuExample (0.00s)
--- PASS: TestService_JumpAttackMeaty_GroundUnchanged (0.00s)
--- PASS: TestService_JumpAttackGapExcluded (0.00s)
--- PASS: TestService_NeutralJumpAttackExcluded (0.00s)
--- PASS: TestService_JumpAttackTakeoffByCharacter (0.00s)
--- PASS: TestService_JumpAttackWithoutJumpForward (0.00s)
--- PASS: TestJumpAttackPrefixMatchesWeb (0.00s)
FAIL
```

赤の中身: `S/N/Landing = 58/4/61, want 61/1/61`。地上の技のテスト（`GroundUnchanged`）は緑のまま。

**(2) 汚連携の除外を外した**: `collectTargets` の条件を `isJumpAttack(m) && isNeutralJumpAttack(m)` にした。

```
--- PASS: TestService_JumpAttackMeaty_GroundUnchanged (0.00s)
    service_m6902_test.go:169: 汚連携でジャンプ攻撃が当てる技に出た: map[f18:true jumping_light_punch:true]
    service_m6902_test.go:179: 汚連携でジャンプ攻撃を名指しして行が出た: 1 行
--- FAIL: TestService_JumpAttackGapExcluded (0.00s)
--- PASS: TestService_NeutralJumpAttackExcluded (0.00s)
FAIL
```

★1 回目の (2) は**緑のままだった**。fixture の繋ぎ（18 だけ）では、汚連携の帯（Σ 5〜17）に入る行を作れず、除外が無くても行が出なかったためである。⇒ fixture に繋ぎ 10 を足して赤になることを確かめた（コミット `8714a7e`）。

どちらも戻した。戻した後:

```
$ git status --short
 M internal/service/setplay/service_m6902_test.go
```

（この 1 行は fixture の直しで、その後コミットした。`service.go` ・`suggest_for_combo.go` の差は無い。）

**(3) 取り込み: ハイジャンプの着地硬直を引かない**（`js.highJump, jumpLandingRecovery, …` を `js.highJump, 0, …` に）。

```
--- FAIL: TestJumpAttackTarget_Formula (0.00s)
    --- FAIL: TestJumpAttackTarget_Formula/ヴァイパー_ハイジャンプ強P (0.00s)
        service_m6902_test.go:87: target = {Name:high_jumping_heavy_punch Startup:49 Active:1}, want Startup 46 ・Active 1
--- FAIL: TestService_HighJumpAttackMeaty_ViperExample (0.00s)
    service_m6902_test.go:254: ハイジャンプ弱P の行 = 0, want 1: []
```

**(3b) 取り込み: ハイジャンプの踏み切りを前ジャンプの 4 にする**（`highJumpTakeoff` を `js.takeoff` に）。

```
--- FAIL: TestJumpAttackTarget_Formula (0.00s)
    --- FAIL: TestJumpAttackTarget_Formula/ハイジャンプの間に合わない (0.00s)
        service_m6902_test.go:81: ok = true, want false
```

**(4) 取り込み: canary**: `jumpTakeoffByCharacter` の `lily` を `lilly` にした ⇒ `--- FAIL: TestCanary_JumpTakeoffCharactersExistInSeed` ・`lilly/jump_forward`。

いずれも戻して緑を確かめた（戻した後の `go test -count=1 ./internal/service/setplay/` は `EXIT=0`）。

## 8. 段 (ii) の結果（`rules-work-map` §1.1＝サービス層 ＋ 画面 ＋ E2E spec）

### 8.1 基準値（編集の前・着手基点 `271683e`）

| 対象 | コマンド | 結果 |
|---|---|---|
| Go | `go test -count=1 ./...` | `EXIT=0` ・`--- FAIL` 0 件 |
| Vitest | `cd web && pnpm test` | `EXIT=0` ・`Test Files  342 passed (342)` ・`Tests  5004 passed (5004)` |
| E2E | `make e2e` | `EXIT=0` ・`674 passed (14.8m)` |

### 8.2 段 (i)

| 対象 | 結果 |
|---|---|
| Go 全数（第 1 コミットの後） | `EXIT=0` ・`--- FAIL` 0 件 |
| `make test-web-related F=…`（告知 ・golden ・ロケール） | `EXIT=0` ・`Test Files  212 passed (212)` ・`Tests  3307 passed (3307)` |
| `make e2e-only P="m54-04 m47-05 m69-02 m19-02"` | `EXIT=0` ・`20 passed (43.2s)` |
| `cd web && pnpm typecheck:e2e` | `EXIT=0` |
| `check-import-order` ・`check-ui-japanese-literals` ・`check-code-doc-refs` ・`check-enum-sync` | すべて `EXIT=0`（enum-sync は「ベースラインどおり(増加なし)」） |

### 8.3 段 (ii)（全数・HEAD `8714a7e`＝実装 ・テストの最後のコミット。Phase B の前）

| 対象 | コマンド | 結果 |
|---|---|---|
| Go | `go test -count=1 ./... > tmp/m6902-ii-go.txt 2>&1; echo "EXIT=$?"` ／ `grep -cE "^--- FAIL"` | `EXIT=0` ／ `0` |
| Vitest | `cd web && pnpm test` | `EXIT=0` ・`Test Files  343 passed (343)` ・`Tests  5009 passed (5009)`（基準値 ＋1 ファイル ・＋5 件＝`limitationsJumpAttack.test.ts`） |
| E2E | `make e2e` | `EXIT=0` ・`676 passed (14.3m)` ・`✘` 0 件（基準値 674 ＋ 新しい spec の 2 本） |

（取り込みでソースを変えたので、§8.4 で回し直した。）

### 8.4 段 (ii)（取り込みの後・HEAD `37e5ac8`。レビュー 中-1 の形）

| 対象 | コマンド | 結果（逐語） |
|---|---|---|
| Go | `make test-go-debug > tmp/m6902-ii-go.txt 2>&1; echo "EXIT=$?"`（中身は `go test -count=1 -tags=debug ./...`） | `EXIT=0` ／ `grep -cE '^--- FAIL'` → `0` |
| Vitest | `cd web && CI=1 pnpm test --run > ../tmp/m6902-ii-web.txt 2>&1; echo "EXIT=$?"` | `Test Files  343 passed (343)` ／ `Tests  5009 passed (5009)` ／ `EXIT=0` |
| E2E | `make e2e > tmp/m6902-ii-e2e.txt 2>&1; echo "EXIT=$?"` | `676 passed (14.3m)` ／ `EXIT=0` ／ `✘` 0 件 |

- ★1 回目の Vitest は `pnpm test` を背景で流したため watch で起動し、結果の行も EXIT も出ずに終わった。緑と数えず、`--run` で回し直した（上の行）。
- 常設の検査（`rules-machine-checks.md` の表の全数・`check-artifact-integrity.sh` を 1 本目。出力は `tmp/m6902-ii-checks.txt`）:

```
check-artifact-integrity EXIT=0
check-actions-sha-pin EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-dist-readme EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-e2e-watch EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-manual-images EXIT=0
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

  - EXIT=2 の 3 本はリリース系で、`dist/release` が無い（`ERROR: dist/release が在りません。先に 'make release-archives' を実行してください`）／ 期待する版の引数が要る。表の注記どおり段 (ii) の全数には含めない（`make release-archives` の後に回す検査）。

### 8.5 段 (ii)（ハイジャンプの実測を取り込んだ後）

| 対象 | コマンド | 結果（逐語） |
|---|---|---|
| Go（HEAD `0077904`） | `make test-go-debug > tmp/m6902-ii2-go.txt 2>&1; echo "EXIT=$?"` | `EXIT=0` ／ `grep -cE '^--- FAIL'` → `0` |
| Vitest（同） | `cd web && CI=1 pnpm test --run > ../tmp/m6902-ii2-web.txt 2>&1; echo "EXIT=$?"` | `Test Files  343 passed (343)` ／ `Tests  5009 passed (5009)` ／ `EXIT=0` |
| E2E（同） | `make e2e > tmp/m6902-ii2-e2e.txt 2>&1; echo "EXIT=$?"` | `676 passed (14.2m)` ／ `EXIT=0` ／ `✘` 0 件 |
| Go（HEAD `12f61f6`＝canary にハイジャンプを足し、注記を直した後） | `make test-go-debug > tmp/m6902-ii3-go.txt 2>&1; echo "EXIT=$?"` | `EXIT=0` ／ `--- FAIL` 0 件 |

- `12f61f6` は Go のテスト 1 本と Go のコメントだけの変更のため、Vitest ・E2E は `0077904` の結果を使う（画面 ・API の挙動に差は無い）。

## 9. 変更統計

`git diff --stat 271683e`（HEAD `fe2c34f`。ハイジャンプの実測の取り込みの後）:

```
 .../20261219-m69-02-design-exceptions.md           | 186 +++++++++
 docs/progress/M69-02-completion-report.md          | 295 ++++++++++++++
 docs/progress/m69-02-review.md                     | 117 ++++++
 docs/progress/progress-log.md                      |   6 +
 internal/api/setplay/handler.go                    |   2 +-
 .../infra/migration/canary_setplay_jump_test.go    |  42 ++
 internal/model/move.go                             |   2 +
 internal/repository/setplay/repository.go          |   1 +
 internal/service/setplay/jump_attack.go            | 150 +++++++
 internal/service/setplay/service.go                |  40 +-
 internal/service/setplay/service_m5404_test.go     |  26 +-
 internal/service/setplay/service_m6902_test.go     | 280 +++++++++++++
 internal/service/setplay/suggest_for_combo.go      |  14 +-
 web/e2e/m69-02-jump-attack-meaty-timing.spec.ts    | 100 +++++
 .../setplay-suggestion-section.golden.json         | 446 ++++++++++-----------
 .../features/setplay/limitationsJumpAttack.test.ts |  26 ++
 web/src/locales/en.json                            |   2 +-
 web/src/locales/ja.json                            |   2 +-
 web/src/locales/ko.json                            |   2 +-
 web/src/locales/zh-Hans.json                       |   2 +-
 web/src/locales/zh-Hant.json                       |   2 +-
 21 files changed, 1502 insertions(+), 241 deletions(-)
```

不変の証跡: `git diff --stat 271683e -- migrations character_data docs/design docs/handover/followup-backlog.md go.mod go.sum web/package.json | wc -l` → `0`。

## 10. 開発者の手動確認（指示書 §7.1-4）

| # | 確認 | 結果 |
|---|---|---|
| (a) | 重ねるモードのジャンプ攻撃の行を 1 つ選び、ゲームで同じ繋ぎ → 前ジャンプ → ジャンプ攻撃を出して、起き上がりに深く当たるか | **当たる（2026-12-19・開発者）**。ラシード（コンボ #1027・有利 +75F）で j.HK を指定した 5 行（例「DR ＞ cr.MP ＞ fj ＞ j.HK」・持続1F目ヒット）。★ただし「全部安全飛びと同じ」＝安全飛びでないジャンプ攻撃の重ねが出ない（下の注記・設計伝達レポート §4-6）。ハイジャンプの行は出た |
| (b) | 汚連携のモードでジャンプ攻撃が当てる技に出ない | **問題なし（2026-12-19・開発者）** |
| (c) | 告知の文 | **問題なし（2026-12-19・開発者）** |

- 種類: (a) はアプリの手動確認 ＋ ゲームでの確認、(b) ・(c) はアプリの手動確認。(a) はハイジャンプも見るならヴァイパーで「f15 ＞ ハイジャンプ ＞ ハイジャンプ弱P」（起き上がり 60）。
- (a) の注記: 「全部安全飛びと同じ」は仕様どおりの結果である。D-1437 決定 1（着地の直前で当てる）と実測の d=0 から、重ねるのジャンプ攻撃は「空中の最後のフレームで起き上がりの 1F 目に当てる」行だけになり、これは真の安全飛びより繋ぎが 1F 多いだけの行である（設計伝達レポート §1-4 の質問1）。高い位置で当てる重ね（安全飛びでない行）は D-1437 の範囲外 ⇒ 設計卓へ申し送る（設計伝達レポート §4-6）。
- (a) で見えた「候補が多すぎるため一部のみ計算しています」（5 件のときにも出た）は本サブの前からの挙動である。実 seed で再現した（ラシード・有利 75・重ねる）: j.HK 指定 ＝ 5 件 ・truncated=true ／ 立ち弱P 指定 ＝ 1250 件 ・truncated=true ／ 有利 70 以下はどちらも truncated=false。理由は空（探索の上限ではない）⇒ 繋ぎの単位の構築の上限（`maxChainUnits` ／ `maxChainLen`・M47-03）で、予算 KA＋2 だけで決まり、当てる技に依らない。ジャンプ攻撃の行が使う繋ぎは 33F 程度だが、文言は「候補が多すぎる」と読める ⇒ 設計卓へ申し送る（設計伝達レポート §4-7）。測定は一時のテストで行い、コミットしていない。

## 11. レビュー ・取り込み

- レビュー: `docs/progress/m69-02-review.md`（fresh の `tacpendium-reviewer`）。高 1 ・中 1 ・低 4 ・不明 1 ・質問 2。
  - 指紋: レビューの前後で HEAD は `d77a8d0` のまま。作業ツリーの差は製造が Stop フックに応えて足した progress-log の 6 行だけ（レビュアーの書き込みではない）。
- 取り込み: **全件採用**（表はレビュー報告の末尾「取り込み結果（自動トリアージ）」）。コミット `37e5ac8`（コード）と、文書のコミット。
- 再レビュー: 0 往復（上限 2）。
- ★**Plan の承認から改めた点**: Q2 で承認された「ハイジャンプ攻撃は `high_jump` の全体 49 を J にする」を、高-1 を受けた開発者の実測で **J ＝ 49 − 着地硬直 3 ＝ 46 ・踏み切り 7** に改めた（コミット `0077904`）。
  - 実測（2026-12-19）: ハイジャンプ弱P を深く当てると「発生まで 45 ／ 持続 1 ／ 硬直 3」。ハイジャンプは前方 ・垂直とも全体 49 で、攻撃を出しても出さなくても 49。最速で押すと「発生まで」が弱P 11 ・弱K 11 ・中P 14 ・中K 13 ・強P 17 ・強K 14（6 本とも 7 ＋ 発生 − 1）。
  - 途中で一度「測るまで出さない」形にした（`37e5ac8`）が、実測が届いたため戻した。
- **開発者の回答（2026-12-19）**: 「接近を含む提案だけ」で前ジャンプの行がすべて残る挙動（レビュー 質問2）は「はい、良いです」＝このままとする。理由＝前ジャンプは実際に距離を詰める ・`jump_forward` は M47-05 から接近として数えており、安全飛びの行と揃う。
  - ハイジャンプの行は接近技の辞書に `high_jump` が無いため印が付かない（データは前方 ・垂直を区別しない）。辞書に足すかは開発者の判断として残した（設計伝達レポート §1-3）。

## ■ 併せて更新が要るもの

- `DES-005` §5.6 項目 12（設計卓の CHANGE。たたき台は設計伝達レポート §6）。
- `docs/handover/followup-backlog.md` §J（設計卓が転記。原稿は設計伝達レポート §4-4: 閉じる `setplay-jump-attack-timing` ／ 新規 `setplay-jump-takeoff-frames-in-data` ・`setplay-high-jump-attack-timing`）。
- 利用者向けマニュアル（`docs/usermanual/`）: 「ジャンプ攻撃」の記述は 0 件（`grep -rn` で確かめた）⇒ 更新は不要。
- `docs-map.md` は再生成しない（D-979）。

## 12. 書き終えた後の検査

ハイジャンプの取り込みの後に回した（出力は `tmp/m6902-post2.txt`）。

```
check-progress-log-index.sh EXIT=0
check-md-emphasis.sh EXIT=0        （本書 ・レビュー報告 ・設計伝達レポートの 3 ファイル指定。検出: 0 行）
check-completion-report-md-emphasis.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-artifact-integrity.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-code-doc-refs.sh EXIT=0
```
