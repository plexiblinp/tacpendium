# M43-09 完了報告：ジャストパリィのタブの変換を、ジャストパリィのパニッシュカウンターとして生成する

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M43-09-just-parry-materialize.md` v1.0.0 |
| 実行 | `/ipf M43-09`（`implement_plan_full`）。§3.3 の実査と §9.4 の 2 点を Plan Mode で示し、開発者の回答を得てから実装した |
| 着手基点 | `597f937`（**detached HEAD**。ブランチの経緯は §8.1） |
| ブランチ | `claude/m43-09-just-parry-materialize`（`git branch` で作ったラベル。§8.1） |
| 実施日 | 2026-10-14 |
| 段 | 段 (ii)（`internal/service/`・`internal/api/`・`web/` に触れた。全数） |
| 振る舞いの変更 | **ジャストパリィのタブから変換したときだけ**：`hit_type = just_parry_punish_counter` で生成し、ダメージは計算せず生成元の値を写す。ガードのタブ・種別なしは従来どおり |
| スキーマ ・マイグレ | 変更なし ・消費なし（最新は `000014` のまま） |
| API | `POST /api/combos/{id}/materialize` の要求に `guardType` を足した（任意。省略は従来どおり）。応答の `damageSkipReason` に値 `just_parry_manual` が 1 つ増えた |
| 新規依存 | なし |
| CHANGE | **要る**（`CHANGE-089` §a の改め。番号は設計卓が受理の手番で採番する。原稿は設計伝達レポート §6） |

---

## 1. 要約

- **要求にガード種別を持たせた**——`MaterializeRequest.guardType`（`"block"` ／ `"just_parry"`。値は既存の `model.PunishGuardType*` を再利用し、新しい列挙は作っていない）。**省略は `block` と同じ**＝M43-09 より前の呼び出しはそのまま動く。それ以外の値は 400 `invalid_request`。
- **サービス**（`internal/service/combo/materialize.go`）——`materializeHitType` がガード種別から生成する hit_type を決める。着手前の固定 `pc := model.HitTypePunishCounter`（旧 `:45`）を置き換え、**FR301 の探索キーと生成物の両方**に同じ値を渡す。
  - **ジャストパリィ**：`materializeDamage` を呼ばず、`newDamage = base.Damage`（写すだけ）・`damageSkipReason = just_parry_manual`。始動技も読まない。
  - **ガード ・空**：1 行も振る舞いを変えていない（§5 の 6 通りのうち 4 通りで固定）。
- **採用先のタブ**——`combo_punishes` にガードの列は無く、タブは `combos.hit_type` だけで決まる（`punishlist/service.go:46-56, 218-228`）。⇒ hit_type を変えたことで、**採用もジャストパリィのタブへ入る**（採用の書き込み自体は変えていない）。
- **画面**——`PunishList`（①転用可能 ・③置き換え）と `PunishTree`（探す画面）が、**いま表示しているタブの種別**を送る。`useMaterialize` は `guardType` を**必須**で取る（任意にすると渡し忘れが黙ってガードへ落ちる＝着手前の不具合と同型）。
- **文言**——**ジャストパリィだけ種別を付けた**（「パニッシュカウンター版を作る（ジャストパリィ）」「PC 版に置き換える（ジャストパリィ）」）。ガードは従来どおり。ジャストパリィのボタンには `title`、生成後のトーストには「計算しない ・写した ・直して」の説明文（印は付けない＝開発者の回答）。
- **破壊確認**——ジャストパリィの hit_type を `punish_counter` へ戻すと Go のテスト 4 本（サブテスト 2 本を含む）が赤、戻すと緑（§4）。
- **取り込み（レビュー 高-1 ・開発者の決定「タブの区分ごとに判定」）**——マイリスト ・探す画面の「PC 版を作成済み」を、**そのタブの区分の PC 版**だけで判定するようにした（`ListMaterializedBaseComboIDs` に生成物の `hit_type` を足した）。⇒ ガード版しか無い基底でも、ジャストパリィのタブでは変換ボタンが出る。タブ ⇄ `hit_type` の対応は `model.PunishHitTypeForGuardType` の 1 か所へ寄せた。**DES-005 §5.20 の畳み込みの判定の改め**になる（§10.2）。

## 1.1 Plan の承認（§9.4）——開発者の回答（逐語 ・2026-10-14）

| 問い | 回答（逐語） | 実装した形 |
|---|---|---|
| §9.4-1 ダメージが空のときの扱い | 「元のダメージを写す。ジャストパリィ版のダメージの不正確さについてはすでに表示があった気がする。印ではなく説明文や登録時のダイアログに記載でも良い。楽な方で」 | **生成元のダメージをそのまま写す（計算しない）。印は付けない。説明文で伝える**（トースト ＋ ボタンの `title`）。`is_draft` は従来どおり生成元を引き継ぐ。⇒ 生成元が空なら空のまま（仮登録なら通る。本登録で空なら従来どおり VAL-C15 の 400） |
| §9.4-2 ボタンの文言 | 「ジャストパリィだけ種別を付ける」 | 上の §1 のとおり |
| ブランチ（detached HEAD で起動） | 「いいえ、claude/ブランチをあなたの方で用意して進めてください」 | §8.1 |

- **★「すでに表示があった気がする」は実査で見つからなかった**——`web/src` でジャストパリィとダメージの不正確さを並べて述べる文言は 0 件（`grep -nE "ジャストパリィ.{0,60}(ダメージ|不正確|手入力)|(ダメージ|不正確).{0,60}ジャストパリィ" web/src` → 0 件）。近いのは `MATERIALIZE_DAMAGE_ESTIMATE_NOTICE`（多段の始動技の概算の注記。ガードの計算した値の話）だけである。⇒ 説明文を新しく足した。
- **★Plan では推奨 (b)（仮登録で生成）を出していた**——`DES-006` VAL-C15 は本登録にダメージを求めるため、(a)「空のまま本登録」は設計変更なしには不可であることを示した。開発者は (c) 寄り（写す ・印なし）を選んだ。

---

## 2. 要求の形（as-built）

```text
POST /api/combos/{id}/materialize
{ "opponentMoveId": 33, "note": "…", "guardType": "just_parry" }   // guardType は任意
```

| `guardType` | 生成する `hit_type` | ダメージ | `damageSkipReason` | FR301 の探索キーの `hit_type` |
|---|---|---|---|---|
| 省略 ／ `""` ／ `"block"` | `punish_counter` | 従来どおり（normal ・NULL・その他＝始動技 ÷5 を加算、counter＝不変、縁は理由付き） | 従来どおり | `punish_counter` |
| `"just_parry"` | `just_parry_punish_counter` | **計算しない。生成元の値を写す**（空なら空） | **`just_parry_manual`**（常に） | `just_parry_punish_counter` |
| それ以外 | — | — | — | 400 `invalid_request`（何も読まず ・書かない） |

- **値の検証はサービスが持つ**（`ErrMaterializeInvalidGuardType`）。ハンドラは写像だけ（許す値の列挙をハンドラへ写さない）。
- **検証は副作用の前**（基底の読込より前）。

## 3. §3.3 の確認結果

1. **今の経路**：ボタン 3 か所（`PunishList.tsx` ①転用可能 ／ ③置き換え、`PunishTree.tsx` 探す画面）→ `useMaterialize`（`features/punish/api.ts`）→ `POST /api/combos/:id/materialize`（`materialize_handler.go`・`dto.go`）→ `Materialize`（`materialize.go:27`）。着手前、`hit_type` は `:45` の固定、ダメージは `materializeDamage`、採用は `writeMaterializedTx` の `InsertPunish` と基底の `RemovePunishLink`。**`combo_punishes` にガードの列は無く、タブは `combos.hit_type` だけで決まる**（`punishlist/service.go:46-56, 218-228`）。
2. **ダメージが空のコンボ**：`DES-006` VAL-C15（`06-validation.md:52`）＝本登録は `damage` ／ `knockdown_advantage` が必須（ERROR）、仮登録には掛からない。materialize も通る（`materialize.go` の `!gen.IsDraft` 分岐）。マイリスト ・探す画面はダメージが null だと**何も出さない**（`PunishList.tsx` の `combo.damage != null &&`）。仮登録のバッジは punish の面には無い（一覧 ・詳細には在る）。
3. **FR301**：キー 7 項目（`hit_type` だけ差し替え）＋ recipe_hash の一致、本登録だけが対象（`is_draft = 0`）。一致したら生成せず既存 id を返し、基底の採用を外して既存を採用する（`drainBasePunish`）。⇒ ジャストパリィでも同じ考え方で、`hit_type` だけ `just_parry_punish_counter` に差し替えた。**仮登録の生成物を検出しない既知の穴**（`DES-006:124`）はガードと同じく据え置いた。
4. **要求の形**：§2。`DES-002:517` の materialize の行は要求の body を書いておらず、応答とスキップ理由コードだけを書いている。**★同行は必須欄を「4 欄」と書いたまま**（`CHANGE-216` ・`M38-01` 後の失効）。⇒ CHANGE 原稿で併記した（設計伝達レポート §6）。
5. **生成元の `hit_type` ごとの今の規則**：counter＝不変 ／ normal ・NULL ・その他（壁やられ 2 種 ・stun）＝始動技の 1/5 を加算（SA/CA、始動技のダメージ NULL、基底 NULL、始動技未設定は理由付きで加算しない）／ PC 系 3 値＝対象外（400 `hit_type_not_materializable`）。**ジャストパリィ：どの生成元でも計算せず写すだけ**。PC 系の対象外は変えていない。
6. **`CHANGE-089` §a の反映先**：`DES-005:1031`（「ジャストパリィ確定反撃は元来『手入力』が正典」）が唯一の明示。間接＝`DES-005:2223` ・`:2242` ・`:2344` ・`:2377` ／ `DES-002:517` ／ `DES-003:336`（× 0.2 の式）。`DES-004` は 0 件。
7. **段 (ii) の基準値**：§5.0。

---

## 4. 破壊確認（§4.3）

`materializeHitType` のジャストパリィの行を、着手前の固定（`punish_counter`）へ一時的に戻した。

```bash
# 破壊（materialize.go の 1 行）
#   case model.PunishGuardTypeJustParry:
#       return model.HitTypePunishCounter, nil // 破壊確認: 着手前の固定へ戻す
git diff --stat
 internal/service/combo/materialize.go | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
go test -count=1 -run 'TestM4309' ./internal/service/combo/ > break.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestM4309_Materialize_GuardTypeMatrix (0.38s)
    --- FAIL: TestM4309_Materialize_GuardTypeMatrix/just_parry/normal (0.29s)
        materialize_just_parry_test.go:90: damageAdded=true reason="", want false "just_parry_manual"
    --- FAIL: TestM4309_Materialize_GuardTypeMatrix/just_parry/counter (0.02s)
        materialize_just_parry_test.go:90: damageAdded=false reason="", want false "just_parry_manual"
--- FAIL: TestM4309_Materialize_JustParry_CopiesNullDamageOnDraft (0.02s)
    materialize_just_parry_test.go:140: reason="base_damage_null", want just_parry_manual(base_damage_null ではない)
--- FAIL: TestM4309_Materialize_FR301_BlockAndJustParryDoNotCollide (0.02s)
    materialize_just_parry_test.go:195: just_parry must not match the block version: block=&{ComboID:2 AlreadyExisted:false AdoptedExisting:false DamageAdded:true DamageSkipReason:} jp=&{ComboID:2 AlreadyExisted:true AdoptedExisting:false DamageAdded:false DamageSkipReason:}

# 戻す（退避しておいた元のファイルで上書き）
git status --short
?? web/e2e/m43-09-just-parry-materialize.spec.ts
go test -count=1 -run 'TestM4309' ./internal/service/combo/
ok  	github.com/plexiblinp/tacpendium/internal/service/combo	0.581s
```

- `git status --short` の 1 行は本サブの E2E spec（当時は未コミット）であり、戻し忘れではない。`materialize.go` は差分に出ていない。
- ★`FR301_BlockAndJustParryDoNotCollide` は、固定へ戻すとジャストパリィ版の要求が**ガード版に FR301 で一致して既存を返す**ことを示している——着手前の「ジャストパリィのつもりがガードとして登録される」の再現である。

---

## 5. テスト（段 (ii)）

### 5.0 基準値（着手基点 `597f937`。作業ツリーのスナップショット `/tmp/m4309/base` で回した）

```bash
make test-go-debug > base-go.txt 2>&1; echo "EXIT=$?"     # EXIT=0 / ok 71 / FAIL 0
make test-web > base-web.txt 2>&1; echo "EXIT=$?"         # EXIT=0 / Test Files 255 passed / Tests 3349 passed
make e2e > base-e2e.txt 2>&1; echo "EXIT=$?"              # EXIT=2 / 463 passed (11.2m)
```

- **基準値の E2E の EXIT=2 はテストの失敗ではない**——463 件すべて passed の後、Makefile の後始末 `scripts/e2e-ports-free.sh` が「`ERROR: git リポジトリ内で実行してください`」で落ちた（スナップショットは `.git` を持たないため）。実装中の作業ツリーと E2E のポートを取り合わないよう、`.git` を除いて写したことによる。
- Go の `func Test…` の数：基準 1931 → 本サブ 1940（＋9＝サービス 5 ・ハンドラ 2 ・repo 1 ・punishlist 1。サブテストは別）。

**以下 §5.1〜5.3 は取り込み後（Phase C の後）の記録である**（rules-work-map §1.2 の取り込みの行。取り込みでソースを変えたため差し替えた）。全数は `94de3b7`（Phase C の 2 コミットの後）で回した。取り込み前（`b224d6d`）の全数も EXIT=0 だった（Go ok 71 ・FAIL 0 ／ Vitest 3359 ／ E2E 464）。

### 5.1 Go 全数（debug タグ）

```bash
make test-go-debug > go2.txt 2>&1; echo "EXIT=$?"
EXIT=0
grep -c "^ok" go2.txt
71
grep -cE "^--- FAIL|^FAIL" go2.txt
0
```

- 基準値（ok 71 ・FAIL 0）と同じパッケージ数。`func Test…` は 1931 → 1940（＋9）。

### 5.2 Vitest 全数

```bash
make test-web > web2.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  255 passed (255)
      Tests  3359 passed (3359)
```

- 基準値 3349 ＋ 本サブで足した 10（`PunishList` 4 ・`PunishTree` 2 ・`constants/punish` 4）＝ 3359。ファイル数は不変（既存ファイルへ足した）。取り込みで Vitest の件数は増えていない。

### 5.3 E2E 全数

```bash
make e2e > e2e2.txt 2>&1; echo "EXIT=$?"
EXIT=0
  465 passed (8.6m)
```

- 基準値 463 ＋ 本サブの spec の 2 本（初回 1 ＋ 取り込みで 1）＝ 465。文言に依存する既存の spec（`m18-03a` ・`m18-03b`）は無変更で緑（ガードの文言は不変。`m18-03a:408` の案内文の正規表現はジャストパリィのタブでも当たる）。`m18-03c` A は高-1 の決定に合わせて直した（§10.2）。
- spec の型検査（レビュー 低-3。出力の逐語）：

```bash
cd web && pnpm typecheck:e2e > tce2e.txt 2>&1; echo "typecheck:e2e EXIT=$?"
typecheck:e2e EXIT=0
cat tce2e.txt

> tacpendium-web@ typecheck:e2e /home/user/combomgr/web
> tsc -p e2e --noEmit
```

（`tsc` は誤りが無ければ何も出さない。上の 3 行がファイルの全量。）

本サブの spec だけを先に回した結果：

```bash
make e2e-only P=m43-09 > e2e-only.txt 2>&1; echo "EXIT=$?"
EXIT=0
  ✓  1 [chromium] › e2e/m43-09-just-parry-materialize.spec.ts:81:3 › M43-09 ジャストパリィのタブの変換 › ジャストパリィのタブで変換 → ジャストパリィのタブに出て、ガードのタブに出ない(ダメージは写すだけ) (1.5s)
  1 passed (37.6s)
```

取り込みの後、確定反撃の spec の群を回した結果（`m18-03c` A の更新と自 spec の 2 本目）：

```bash
make e2e-only P="m18-0 m43-09" > e2e-only3.txt 2>&1; echo "EXIT=$?"
EXIT=0
  18 passed (1.7m)
```

### 5.4 `go vet` ・常設の検査（1 本目 `check-artifact-integrity.sh`。リリース系 5 本は除く）

完了報告 ・レビュー報告 ・設計伝達レポート ・progress-log の索引行を**書き終えた後**に回した（完了報告を入力に取る検査があるため）。§10.3 の記入の後、本節の記入の前である。

```bash
# for c in <下の 18 本>; do bash scripts/check-$c.sh > f-$c.txt 2>&1; echo "check-$c EXIT=$?"; done
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0       # 情報提供型。型に無いファイル 1 件＝docs/progress/M48-08-alias-collisions-report.md（着手時と同じ。本サブ由来ではない）
check-doc-refs EXIT=0
check-enum-sync EXIT=0          # WARN 28 件(ベースライン 28 件)＝増加なし
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0  # OK 検査した 187 件すべてが progress-log に現れる
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
bash scripts/check-md-emphasis.sh <完了報告> <レビュー報告> <設計伝達レポート>; echo "EXIT=$?"
EXIT=0   # 検出: 0 行
go vet ./... > vet2.txt 2>&1; echo "go vet EXIT=$?"
go vet EXIT=0
```

- 本節を書いた後に `check-completion-report-md-emphasis.sh` ・`check-progress-log-index.sh` ・`check-md-emphasis.sh <完了報告>` をもう一度回し、いずれも EXIT=0 だった（本節の記入で赤へ変わっていない）。

### 5.5 足したテスト

| 層 | テスト | 主張 |
|---|---|---|
| サービス | `TestM4309_Materialize_GuardTypeMatrix`（サブテスト 6） | ジャストパリィ ・ガード ・種別なし × 生成元 normal ・counter。hit_type ・ダメージ ・理由コード ・`is_draft` の引継ぎ、**本物の `punishlist` で採用先のタブ**（ジャストパリィのタブにだけ ／ ガードのタブにだけ） |
| サービス | `TestM4309_Materialize_JustParry_CopiesNullDamageOnDraft` | 生成元のダメージが空なら空のまま。理由は `base_damage_null` ではなく `just_parry_manual`。仮登録なら VAL-C15 は掛からない |
| サービス | `TestM4309_Materialize_JustParry_FR301_ReturnsExisting` | FR301：本登録のジャストパリィ版が在れば既存 id を返し、件数不変 |
| サービス | `TestM4309_Materialize_FR301_BlockAndJustParryDoNotCollide` | ガード版が在っても、ジャストパリィ版は既存一致にならず別に生成される |
| サービス | `TestM4309_Materialize_InvalidGuardType_Rejected` | 不正な種別は `ErrMaterializeInvalidGuardType`、何も書かない |
| ハンドラ | `TestHandler_Materialize_PassesGuardType`（サブテスト 3） | `just_parry` ／ `block` ／ 省略 がそのままサービスへ渡る |
| ハンドラ | `TestHandler_Materialize_400_InvalidGuardType` | サービスの新エラーが 400 `invalid_request` |
| フロント | `PunishList.test.tsx` に 4 本 | ジャストパリィ ・ガードのタブで送る種別と文言 ・`title`、③の置き換え、トーストの説明文 |
| フロント | `PunishTree.test.tsx` に 2 本 | 実フックを通し、`fetch` の body の `guardType` を確かめる（ジャストパリィ ・ガード） |
| フロント | `constants/punish.test.ts` に 4 本 | 文言 ・`title` ・理由コードの値（BE と同値）・説明文に計算の注記を付けない |
| E2E | `m43-09-just-parry-materialize.spec.ts` 1 本目 | ジャストパリィのタブの UI で変換 → 要求の body が `guardType: just_parry` ・生成物の hit_type ・ダメージ 1000（写すだけ）・ジャストパリィのタブに出てガードのタブに出ない（API と UI）・基底は両タブの第3セクションから消える（中-1） |
| repo（取り込み） | `TestM4309_ListMaterializedBaseComboIDs_FiltersByChildHitType` | 「作成済み」の集合は生成物の区分で絞る（高-1） |
| サービス（取り込み） | `TestM4309_List_MaterializedLookupUsesTabHitType` ・`TestScan_CombosAttachedWithAdopted` に主張 1 行 | マイリスト ・探す画面がタブの区分で集合を引く |
| E2E（取り込み） | `m43-09-just-parry-materialize.spec.ts` 2 本目 | ガード版しか無い基底は、ジャストパリィのタブでは作成済みにならず ① に残り、ボタンが出る |

- **★既存テストの文言の引きを前方一致へ直した**（`PunishList.test.tsx` 9 か所 ・`PunishTree.test.tsx` 1 か所）。既定の fixture がジャストパリィのタブであるため、完全一致の文字列のままだと「出さない」の主張（例＝② に変換ボタンを出さない）が、**文言の違いだけで空振りして緑になる**。前方一致の正規表現なら両方の文言に当たり、主張の強さが保たれる。あわせて `toHaveBeenCalledWith` の期待に `guardType: "just_parry"` を足した。

---

## 6. 変更の統計

取り込み後（コードとテスト。docs の 3 ファイル＝完了報告 ・レビュー ・設計伝達レポートは `+` のみ）：

```bash
git diff --stat 597f937 -- . ':!docs'
 internal/api/combo/dto.go                          |   7 +-
 internal/api/combo/materialize_handler.go          |   8 +-
 internal/api/combo/materialize_handler_test.go     |  65 ++++++
 internal/model/punish.go                           |  17 ++
 .../punish/m23_03_reference_exclusion_test.go      |  40 +++-
 internal/repository/punish/queries.go              |  11 +-
 internal/repository/punish/repository.go           |  10 +-
 internal/repository/punish/repository_test.go      |   9 +-
 internal/repository/punish/scan.go                 |   4 +-
 internal/service/combo/materialize.go              |  55 ++++-
 .../service/combo/materialize_just_parry_test.go   | 216 ++++++++++++++++++
 internal/service/combo/service.go                  |  18 +-
 .../m23_03_reference_exclusion_test.go             |   4 +-
 internal/service/punishfinder/service.go           |   5 +-
 internal/service/punishfinder/service_test.go      |  15 +-
 .../punishlist/m31_01_materialized_flag_test.go    |  20 +-
 internal/service/punishlist/service.go             |  19 +-
 internal/service/punishlist/service_test.go        |   5 +-
 web/e2e/m18-03c-drainage.spec.ts                   |  36 ++-
 web/e2e/m43-09-just-parry-materialize.spec.ts      | 248 +++++++++++++++++++++
 web/src/constants/punish.test.ts                   |  37 +++
 web/src/constants/punish.ts                        |  42 +++-
 web/src/features/punish/api.ts                     |   9 +-
 .../features/punish/components/PunishList.test.tsx | 124 ++++++++++-
 web/src/features/punish/components/PunishList.tsx  |  13 +-
 .../features/punish/components/PunishTree.test.tsx |  60 ++++-
 web/src/features/punish/components/PunishTree.tsx  |   8 +-
 web/src/features/punish/types.ts                   |   6 +
 28 files changed, 1038 insertions(+), 73 deletions(-)
```

- **新規のつもりのファイル 2 本**（`materialize_just_parry_test.go` ・`m43-09-just-parry-materialize.spec.ts`）は `+` だけ（deletions 0）。docs の新規 3 本も `+` だけ（`git diff --stat 597f937 -- docs` → 3 files changed, 578 insertions(+)。完了報告の確定前の値）。作る前に同名が無いことを確かめた（E-225）。
- `migrations/` ・`docs/design/` ・`docs/handover/`（設計伝達レポートを除く）・`go.mod` ・`web/package.json` は差分 0。

## 7. 判断したこと ・推測で進めた点

| # | 判断 | 理由 ・検討した案 |
|---|---|---|
| 1 | **推測**：要求のフィールド名は `guardType`、理由コードは `just_parry_manual` | 名前は §9.2 で推測可。`guardType` はマイリスト ・探す画面の API の `guard` クエリ ・`PunishTree` の prop ・`PUNISH_GUARD_TYPE_*` と同じ語。値も既存の列挙を再利用した（新しい列挙を足すと enum-sync の対象が増える） |
| 2 | 値の検証をサービスに置き、ハンドラは写像だけ | ハンドラにも列挙を置くと、2 か所の片方だけが直って静かにずれる（`ValidateRequiredForPublished` の注記と同じ作法）。サービスは副作用の前に検証する |
| 3 | `useMaterialize` の `guardType` を**必須**にした | 任意にすると、呼び元が渡し忘れたとき BE が黙ってガードとして生成する＝着手前の不具合と同型。型で塞いだ |
| 4 | ジャストパリィは**生成元が空でも理由を `just_parry_manual` 1 つ**にした | 「計算しない」が理由の本体であり、`base_damage_null`（加算できなかった）は計算する前提の語。トーストの説明文は「生成元のダメージをそのまま写しています」で、空の場合も読み違えない |
| 5 | 説明文には `MATERIALIZE_DAMAGE_ESTIMATE_NOTICE`（多段の概算）を付けない | 同注記は「計算した値」の誤差の話。写しただけの値に付けると誤読させる |
| 6 | ③「PC 版に置き換える」もタブの種別で要求し、文言もジャストパリィだけ種別を付けた | ③は同じ materialize を呼ぶ。ガード版しか無い基底をジャストパリィのタブで「置き換え」ると、FR301 は一致せず**ジャストパリィ版が新しく作られる**（ガード版は採用されない）。種別付きの文言がそれを示す |
| 7 | i18n 化はしなかった（ja の直書き） | 既存のボタン文言 ・トーストはすべて直書きで、i18n のキーは無い。§2.1 の「増えるなら ja ・en の両方」は i18n 化されている場合と読んだ（**推測**） |
| 8 | punish の面に「ダメージ未入力」「仮登録」の表示は足していない | Plan では推奨 (b)（仮登録で生成）に付随する案だった。開発者は「写す」を選び、生成元が本登録ならダメージは必ず在る（VAL-C15）。空になるのは生成元が仮登録で空のときだけで、それは着手前のガードでも同じ。⇒ 範囲を広げなかった（§4.2「ダメージが空なら手入力を促す表示」は、トーストの説明文「実際のダメージを確かめて直してください」で満たすと判断した） |
| 9 | 既存のコメントの「必須 4 欄」を、触った 3 か所だけ直した | `service.go` の `Materialize` の godoc ・`materialize_handler.go` の VAL-C15 の注記 ・`materialize.go` の「現在の 4 欄の正典」（レビュー 高-2）。本サブで隣の行を書き換えたため。他の箇所の同じ失効は直していない（§9） |
| 10 | タブ ⇄ `hit_type` の対応を `model.PunishHitTypeForGuardType` へ寄せた（取り込み） | 高-1 の修正で、探す画面にも同じ対応が要った。`punishlist` の map と `materialize` の switch に加えて 3 本目を書くと、片方だけ直って静かにずれる。⇒ 正典を 1 か所にした |
| 11 | 生成後に `hit_type` を編集した生成物は、編集後の区分で「作成済み」に数える（取り込み） | SQL が今の `child.hit_type` を見るため。生成時の区分を別に持つ列は無く、今の姿で判定するのが自然と判断した（**推測**。設計伝達レポート §1-4） |

## 8. 進め方の記録

### 8.1 セッションが detached HEAD で始まった件

- 起動時の HEAD は `597f937`（`origin/main` と同じ）の **detached HEAD** で、`claude/` ブランチが無かった（`M52-04` ・`M52-05` と同型）。Plan の未決事項に挙げ、開発者は「claude/ブランチをあなたの方で用意して進めてください」と回答した。
- `checkout` ／ `switch` は deny のため切り替えられない。`M52-04` §4-5 の前例どおり、`git branch claude/m43-09-just-parry-materialize` で着手基点にラベルを立て、**detached HEAD のままコミットし、そのたびに `git branch -f claude/m43-09-just-parry-materialize HEAD` で進めた**。push は単一形 `git push origin claude/m43-09-just-parry-materialize`（`-u` 付きは `pre-push-guard.sh` が止めた）。
- 正史 `main` には何も反映していない。

### 8.2 基準値をスナップショットで回した件

- 基準値の全数を作業ツリーで回し始めたが、実装の編集と並ぶと基準値が汚れるため止め、`.git` を除いた着手基点の写しで回し直した（§5.0）。

## 9. ■ 併せて更新が要るもの

- **CHANGE**：`CHANGE-089` §a の改め（設計卓が採番 ・起票）。原稿は設計伝達レポート §6。**本サブは番号を消費していない**（registry は触っていない）。
- **設計書の反映先**（設計卓）：`DES-002:517`（要求の `guardType` ・理由コード `just_parry_manual`。★同行の「必須 4 欄」の失効もあわせて）／ `DES-005:1031` ・`:2221` ・`:2377`（変換の導線がタブの種別で作る）／ **`DES-005:2229-2231`（§5.20 の畳み込みの判定＝タブの区分ごと。高-1）** ／ `DES-003:336`（× 0.2 はガードだけ）／ `DES-006`（FR301 の materialize の適用面＝生成する区分で探す）。
- **followup の記録**：`materialize-on-just-parry-tab-creates-block-punish-counter` の決定の記録（`D-1143`）は「ダメージは自動で計算しない（手入力）」。as-built は「**写す**」（Plan の回答）。受理の手番で揃えてほしい（設計伝達レポート §1-2）。
- **マイグレ連番**：消費なし（`ls migrations/` の最新は `000014`）。
- **版を上げた文書**：なし。
- **リリースノート**：既に誤って作られたコンボの案内（原稿は設計伝達レポート §4）。
- **中-1 の扱い**：開発者の判断（2026-10-15）＝**このままでよい**（設計伝達レポート §4-1）。
- **新しい課題**：採用時にガード種別が記録されず、区分を判定できない反撃をもう一方のタブで変換できる（開発者の指摘 ・2026-10-15）。設計卓へ申し送り（設計伝達レポート §4-7 に §J 行の原稿）。
- **既存コメントの「必須 4 欄」の残り**：`grep -rn "必須 4 欄" internal/ web/src | wc -l` → 11 行（取り込み後の値）。本サブで直していない（§7-9。多くは当時の経緯を述べる注記）。

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

- fresh subagent（`general-purpose`。fork ではない）でレビューした。報告書＝`docs/progress/m43-09-review.md`。
- **高 2 ・中 1 ・低 4 ＝ 7 件**。ほかに完了ゲート 1 件（開発者の手動確認＝製造の不備ではない）。

### 10.2 Phase C（取り込み・自動トリアージ）

採否と理由の全文はレビュー報告書末尾の「取り込み結果（自動トリアージ）」。**「高」の不採用は 0 件。** 再レビューの往復 0 回（初回のみ。上限 2）。

| 指摘 | 採否 | 要点 |
|---|---|---|
| 高-1 「作成済み」がガード種別を区別しない | **採用**（開発者の決定「タブの区分ごとに判定」） | `ListMaterializedBaseComboIDs` を区分で絞る ・対応を `model.PunishHitTypeForGuardType` へ。既存テスト 3 本（`punishfinder` の統合 2 ・E2E `m18-03c` A）を新しい挙動へ揃えた |
| 高-2 失効コメント 2 か所 | 採用 | `punish.ts` ・`materialize.go` |
| 中-1 基底が両タブの第3セクションから消える | **一部採用** | E2E の主張だけ揃えた。挙動は据え置き（着手前からの仕組み。直すと採用の意味かスキーマが変わる）。**開発者の確認待ち**（設計伝達レポート §4-1 に §J 行の原稿） |
| 低-1 〜 低-4 | 採用 | 型の注記 ・定数キー ・typecheck の逐語 ・理由コードの見出し |

- 取り込みの後、確定反撃の spec の群（§5.3）と段 (ii) の全数（§5.1〜5.3）を回し直した。

### 10.2.1 停止時記録の原稿

なし（往復上限に達していない）。中-1 は停止ではなく開発者の確認待ちとして、設計伝達レポート §4-1 に §J 行の原稿を置いた。

### 10.3 Phase D（記録）

- `docs/progress/progress-log.md` の末尾へ索引行を追記した（`### M43-09: …`）。`bash scripts/check-progress-log-index.sh` は追記の後に回して緑（§5.4）。
- 設計伝達レポート `docs/handover/design-reports/20261014-m43-09-design-exceptions.md` を作った（§1 as-built ・§4 残課題とリリースノートの原稿 ・§6 CHANGE 原稿）。
- `docs-map.md` は再生成していない（設計卓が行う＝`D-979`）。

### 10.4 開発者の手動確認（§7.1-4）

**実施済み（開発者 ・2026-10-15）。A ・B ・C すべて OK。**

| # | 確認した項目 | 結果 |
|---|---|---|
| A | マイリストのジャストパリィのタブで、区分を判定できない反撃のコンボを「パニッシュカウンター版を作る（ジャストパリィ）」で変換 → 計算しない旨のトースト ・ジャストパリィのタブに「PC版(生成)」付きで出る ・ガードのタブに出ない ・詳細のヒット種別が「パニッシュカウンター(ジャストパリィ反撃)」でダメージが生成元と同じ | OK |
| B | ガードのタブで変換した元コンボが、探す画面のジャストパリィのタブでは畳まれずジャストパリィ版のボタンが出て、ガードのタブでは「変換済み」に畳まれる（高-1） | OK |
| C | 変換の後、元コンボがガードのタブの「区分を判定できない反撃」からも消える（中-1。着手前からの仕組み） | OK（挙動を確認。**開発者の判断＝このままでよい**） |

- 確認の際、開発者から次の指摘があった（2026-10-15）：「区分を判定できない反撃は、ガード ・ジャストパリィのどちらで採用されたか判別できない。⇒ ジャストパリィのつもりで採用したノーマルコンボを、ガードのタブで変換できてしまう」。**事実としてそのとおり**（`combo_punishes` にガード種別の列が無く、探す画面の採用は押したタブを保存しない）。防ぐにはスキーマの変更が要り本サブの範囲外。開発者の決定で**設計卓へ課題として渡す**（設計伝達レポート §4-7）。
