# M43-13 完了報告書：確定反撃サーチからの新規登録で、選んだ始動技（とレーンの移動）をレシピの先頭に固定する

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M43-13-punish-registration-lock-starter.md` v1.0.0 |
| ブランチ | `claude/charming-ramanujan-ysq8i7` |
| 着手基点 | `a707202` |
| 最終コミット（本報告の前） | `f15cbd2` |
| レビュー | `docs/progress/m43-13-review.md`（fresh subagent。高 6 ／ 中 7 ／ 低 5。**「高」の不採用は 0 件**。再レビューの往復は 0 回） |
| 作成日 | 2026-10-18 |

---

## 0. Plan の承認（§9.4 の決定）

Plan Mode で計画を提示し、開発者が承認した（`AskUserQuestion` の回答を逐語で引く）。

| 問い | 開発者の回答 |
|---|---|
| §9.4-1 ロックの範囲 | **(a) 技と位置だけ (Recommended)** |
| §9.4-2 jump レーンのジャンプの system move | **(a) 垂直は jump_neutral (Recommended)** |
| 追加（実査で見つけた穴）：後で編集すると始動技が `dash_forward` に戻り、ツリーから消える | **保存済み始動技を保つ (Recommended)** |
| 追加（実査で見つけた穴）：保存の結果に VAL-C03（始動技 ≠ 1 手目）が付く | **フロントで握る (Recommended)** |

- §9.4-3（表記の文字列からの入力）は**該当なし**。理由は §1.3。
- 撤退条件（§9.3）には当たらなかった。理由は §1.5。

---

## 1. §3.3 の実査結果（設計伝達レポート §1 の材料）

### 1.1 固定の手の表（as-built）

| レーン | 固定の手 | 保存する始動技 |
|---|---|---|
| `ground` | [始動技] | 始動技 |
| `dash` | [`dash_forward`, 始動技] | 始動技（2 手目） |
| `jump` | 始動技の code が `neutral_jumping_` で始まるとき：[`jump_neutral`, 始動技] ／ それ以外：[`jump_forward`, 始動技] | 始動技（2 手目） |

- 遷移の state に `punishLockedLead: { lane, starterMoveId, starterCode }` を足した。渡すのは成立ツリーの「このコンボを新規登録する」だけである。
- 手動確認レーンの「登録して採用」・確定反撃サーチを通らない新規登録・編集・コピーには渡さない。この 4 つは今までどおりである。

### 1.2 system move の引き方と行数

- エディタは、キャラの技の一覧（`GET /api/moves`）から code で引く（`resolveLockedLead`）。
- 移動の行はキャラごとに 1 行ずつある。31 キャラ分は `migrations/000004_data_seed_moves.up.sql`、arjun の 1 キャラ分は `migrations/000015_data_seed_arjun.up.sql` に入っている。
- `dash_forward` ・`jump_forward` ・`jump_neutral` は、**3 つとも 32 / 32 キャラ**にある。数えたコマンド：

```bash
grep -o "([0-9]*, [0-9]*, '[a-z_]*', 'system'" migrations/000004_data_seed_moves.up.sql | awk -F"'" '{print $2}' | sort | uniq -c
#   → 11 code が各 31。000015 で arjun に dash_forward / jump_forward / jump_neutral が各 1
```

- 行が一覧に無いとき（始動技・移動のどちらでも）は、固定しない（今までどおり）。

### 1.3 レシピを変える経路の全数と守り方

守りは 3 層である。

1. フック `useStepListEditing` の門（`lockedCount`）
2. 画面の門（`StepRow` ・`SortableStepList`）
3. **最終防壁**：`ComboEditor` の `setSteps`。固定の手を崩す並びを捨てる

| 経路 | 守り方 |
|---|---|
| 追加（全技一覧の［追加］ ・仮想コントローラの全タブ ・system ボタン ・生ラッシュ ・パッド ・キーボード ・コマンド技の入力） | すべて `stepList.add` を通る。末尾へ足すので、固定の手の後ろに入る |
| 技変更（訂正） | 固定の行では `toggleReplace` が拒み、ボタンも出さない。技変更の対象が固定の行なら、`add` は置き換えずに末尾へ足す |
| 行の削除 | 固定の行では `remove` が拒み、削除ボタンも出さない |
| 末尾の削除（DeleteRow ・パッドの delete） | `removeLast` は `length <= 固定の手の数` のとき拒む |
| ↑↓ | `move` は from か to が固定の手の範囲にあれば拒む。固定の行の ↑↓ と、固定の手の直後の行の ↑ は押せない |
| ドラッグ | 固定の行は `useSortable({ disabled })` で掴めず、落とす先にもならない。`SortableStepList.handleDragEnd` も to < 固定の手の数を拒む |
| 補足（修飾） | **許す**（§9.4-1 (a)）。技 id は変わらないので、最終防壁も通る |
| キャラ変更による全消去 | 確定反撃の文脈ではキャラ欄が固定なので、届かない。届いたときは空へ戻す。前のキャラの技 id は新しいキャラの一覧に無いので、固定も外れる |
| 表記の文字列からの入力 ・元に戻す ・全消去ボタン ・テンプレートの読み込み ・カーソル位置への挿入 | **エディタに無い**（grep で実査した。`ComboImportPage` の CSV 取込は別の画面で、エディタの並びを書かない）。⇒ §9.4-3 は該当なし |
| 最終防壁 | 上の経路のどれかが漏れても、並びは崩れない |

- 最終防壁が守るのは「並びが崩れない」ことまでである（レビュー 低-3）。
- 仮に部品側の門が 1 つ漏れて最終防壁が拒むと、フックの `latestRef` は拒まれた並びのまま残る。今は 2 つの門の条件が一致しているので、ここへは届かない。

### 1.4 保存する始動技の決め方

- 規則の正本は `web/src/features/combo/lockedLead.ts` の `anchoredStarterMoveId` である。
  - 既定は、今までどおりレシピの最初の技。
  - レシピが [移動（`dash_forward` ・`jump_forward` ・`jump_neutral`）, anchor, …] の形なら、anchor を始動技にする。
  - anchor は、新規で固定するときは固定の手の始動技、編集では保存済みの `starterMoveId`。
- 既存のコンボは始動技＝最初の技なので、編集でも結果は変わらない。
- 次の 4 つは、どれもこの 1 つの値（`autoStarterMoveId`）を見る。
  - 送る `starterMoveId`
  - 重複の検査
  - 識別キーの比較（`hasKeyChanges`。初期値の側も同じ規則で決める＝`initialKey`）
  - M43-12 のヒット種別の追従
- VAL-C03 は、この形のときだけ表示から落とす。対象は保存の結果（`validations.issues`）と、400 の本文である。
  - 落とさないと、警告つきの保存として編集画面に留まり、確定反撃サーチへ戻らない。

### 1.5 ツリーの照合（撤退条件 1 の判定）

- `internal/service/punishfinder/service.go:322-366` は `combos.starter_move_id` だけで照合し、孫を付ける。SQL は `internal/repository/combo/repository.go` の `starter_move_id IN (...)` である。照合はレシピもレーンも見ない。
- ⇒ `starter_move_id = 始動技` で保存すれば、その始動技の、同じレーンのノードの下に出る。**Go の照合 ・API の形を変える必要は無い**（撤退条件 1 に当たらない）。
- ★同じ始動技が ground と dash の両方のノードを持つときは、両方の下に出る。照合がレーンを見ないためで、今と同じ挙動である（設計伝達レポート §4 へ申し送る）。

### 1.6 `jump` レーンの始動技の全数

- 抽出条件（`service.go:447-457`）は、`is_aerial = 1` かつ `category = 'normal'` かつ code に `jumping_heavy_` を含むこと。該当は **73 行**である。

| 内訳 | 行数 | 置くジャンプ |
|---|---:|---|
| `jumping_heavy_punch` ・`jumping_heavy_kick`（32 キャラ × 2） | 64 | `jump_forward` |
| `neutral_jumping_heavy_kick`（ken ・juri ・c_viper ・chun_li） | 4 | `jump_neutral` |
| `neutral_jumping_heavy_punch`（blanka ・e_honda） | 2 | `jump_neutral` |
| `*_holding`（marisa 2 ・zangief 1） | 3 | `jump_forward` |

### 1.7 段 (ii) の基準値（着手時）

- Vitest 全数：259 ファイル ・3,440 テスト ・EXIT=0（`a707202`、M43-13 の編集の前に起動した）。
- Go と E2E の基準値は採っていない。Go は、本サブの Go の差分が定数 1 つで、テストが増えないため。E2E は、取り込み前の全数（§4.1）を比較の材料にした。

---

## 2. 変更したファイル

```text
$ git diff --stat a707202 -- . ':!docs/progress/m43-13-review.md'
 internal/model/move.go                             |   7 +
 web/e2e/m43-13-punish-registration-lock.spec.ts    | 180 +++++++++++++
 web/src/constants/api-error.ts                     |   9 +
 web/src/constants/move-code.ts                     |   9 +
 .../features/combo/components/ComboEditor.test.tsx | 293 ++++++++++++++++++++-
 web/src/features/combo/components/ComboEditor.tsx  | 134 ++++++++--
 .../combo/components/ComboEditorBasicFields.tsx    |   3 +-
 .../features/combo/components/ComboListFilters.tsx |   5 +-
 .../combo/components/RecipeBuilder.test.tsx        |  68 +++++
 .../features/combo/components/RecipeBuilder.tsx    |  21 +-
 .../features/combo/components/SortableStepList.tsx |  15 +-
 web/src/features/combo/components/StepRow.tsx      | 116 ++++----
 web/src/features/combo/editorTabs.ts               |   3 +-
 .../combo/hooks/useStepListEditing.test.ts         |  79 ++++++
 web/src/features/combo/hooks/useStepListEditing.ts |  19 +-
 web/src/features/combo/lockedLead.test.ts          | 187 +++++++++++++
 web/src/features/combo/lockedLead.ts               | 145 ++++++++++
 web/src/features/combo/moveSurfacing.ts            |   3 +-
 web/src/features/combo/utils.ts                    |   7 +-
 .../features/punish/components/PunishTree.test.tsx |  23 ++
 web/src/features/punish/components/PunishTree.tsx  |  11 +-
 web/src/locales/en.json                            |   3 +
 web/src/locales/ja.json                            |   3 +
 23 files changed, 1266 insertions(+), 77 deletions(-)
```

- **新規のつもりのファイルは 3 本**（`lockedLead.ts` ・`lockedLead.test.ts` ・`m43-13-punish-registration-lock.spec.ts`）。3 本とも `+` だけで、作る前に同名が無いことを `ls` で確かめた（E-225）。
- `StepRow.tsx` の deletions は既存ファイルの字下げの付け直しである。鍵の印の三項演算子の中のつまみと、`{!locked && …}` の中の技変更 ・削除のボタン（レビュー 低-4）。
- **Go の変更は定数 1 つだけ**（`internal/model/move.go` の `MoveCodeJumpNeutral`）。列挙定数の同期規約（`.claude/rules/enum-sync.md`）に従い、FE の `MOVE_CODE_JUMP_NEUTRAL` と 1:1 にするために置いた。BE は参照しない。スキーマ ・マイグレ ・API の形は変えていない。

### 2.1 設計判断（製造の判断）

| 判断 | 選んだ形 | 検討した他の案と退けた理由 |
|---|---|---|
| ロックの置き場 | フックの門 ＋ 画面の門 ＋ `ComboEditor` の最終防壁 | 門を部品側だけに置く案は、経路が 1 つ漏れると破れる（指示書 §3.3-2）。最終防壁だけに置く案は、押せるのに効かないボタンが残る |
| 始動技の規則の置き場 | 純粋関数 `anchoredStarterMoveId`（新規 ・編集で共通） | 新規だけ固定の手の始動技を送る案は、後で編集すると始動技が `dash_forward` に戻り、ツリーから消える（開発者の決定で塞いだ） |
| VAL-C03 | 保存の結果の表示から、この形のときだけ落とす | Go の VAL-C03 を変える案は、全コンボの検証に効くうえ DES-006 の CHANGE が要る（開発者の決定＝フロントで扱う） |
| `jump_neutral` の定数 | FE と BE の両方に置く | FE だけに置く案は、同期規約（両側を同時に更新する）に反する |
| 事前入力の時点 | 技の一覧が届いたとき 1 回だけ。同時に離脱ガードの基準値を合わせる | 遅延初期化子で入れる案は、技の一覧（移動の id）が初回の描画の時点ではまだ無いため取れない |
| 鍵の印 ・説明の文言 | **推測**：鍵の印（lucide `Lock`）と「確定反撃サーチで選んだ始動技（と移動）は固定です。後ろに技を足してください。補足は付けられます。」。行の読み上げは「{{n}} 番目の手（固定）」。ja と en を足した | 指示書 §9.2 の「推測で進めてよい事項」 |

---

## 3. テスト

| 対象 | 足したテスト |
|---|---|
| `lockedLead.test.ts`（新規） | state の検査（不正な形は固定しない）／ レーンごとの固定の手（垂直ジャンプ ・`_holding`）／ 行が無いときは null ／ `respectsLockedLead`（修飾は見ない）／ `anchoredStarterMoveId` ・`isAnchoredRecipe`（後ろステップは移動に数えない ・非技は飛ばす ・技の一覧が無いとき） |
| `useStepListEditing.test.ts` | 固定の行の削除 ・末尾の削除 ・動かす ・技変更の各経路を拒む ／ 後ろの行は編集できる ／ `lockedCount` が無ければ今までどおり |
| `RecipeBuilder.test.tsx` | 固定の行に鍵の印があり、つまみ ・技変更 ・削除が無く、↑↓ を押せない（補足は押せる）／ 直後の行の ↑ を押せない ／ 後ろの行は消せる ／ `lockedCount` が無ければ今までどおり |
| `ComboEditor.test.tsx` | 3 レーンの事前入力と、送る `starterMoveId` ・ステップ ・ヒット種別 ／ 最終防壁 ／ VAL-C03 を落として確定反撃サーチへ戻る ／ 対照（他の警告は落とさない ・手動確認レーン ・不正な形 ・state なし）／ 編集で PUT でも保存済みの始動技を送る ・何も変えなければ PATCH ・形が崩れたら最初の技 ／ 開いて何も触らずにキャンセルしても確認が出ない ・足してからなら出る ／ dash ＋ ドライブインパクトのヒット種別 |
| `PunishTree.test.tsx` | 成立ツリーの新規登録は固定の手の指定を渡す ／ 手動確認レーンは渡さない |
| E2E `m43-13-punish-registration-lock.spec.ts`（新規） | ground と dash のそれぞれで、ツリーから新規登録する → 先頭が固定（鍵の印 ・削除なし ・技変更なし）→ 後ろへ足して保存 → 確定反撃サーチへ戻る → API の始動技 ・ステップ → API のツリーの同じ始動技 ・同じレーンのノード → 画面のツリーの同じ始動技 ・同じレーンの下に `コンボ #id` |

- E2E は ryu × ken のジャストパリィの read-only 走査から、レーンが合う始動技を選ぶ。jump は書いていない。指示書 §5 は「`dash` か `jump` のどちらか」で、dash が取れたためである。

---

## 4. 段 (ii) の記録

回したのは取り込み後のコミット `f15cbd2` である（作業ツリーにコードの差分は無い。完了報告とレビュー報告の追記だけ）。出力はファイルへ全量を落とし、パイプを挟まずに終了コードを取った。

```bash
make test-go-debug > go2.txt 2>&1; echo "EXIT=$?"
make test-web > web2.txt 2>&1; echo "EXIT=$?"
make e2e > e2e-2.txt 2>&1; echo "EXIT=$?"
```

| 対象 | コマンド | EXIT | 結果 |
|---|---|---|---|
| Go（debug タグ ・全数） | `make test-go-debug`（`go test -count=1 -tags=debug ./...`） | **0** | `^--- FAIL` が 0 件 ・`ok` が 71 パッケージ |
| Vitest（全数） | `make test-web` | **0** | 260 ファイル ・3,488 テスト（基準値は 259 ・3,440。**＋1 ファイル ・＋48 テスト**＝足したテスト） |
| E2E（全数） | `make e2e` | **0** | **485 passed**（9.4 分）・`✘` が 0 件 ・新設の `m43-13-punish-registration-lock.spec.ts` は 2 本とも走った |

- 取り込み前の `ae2ce81` でも同じ 3 本を回し、すべて EXIT=0 だった（Go 0 ／ Vitest 0 ／ E2E 485 passed）。取り込みでソースを変えたので、記録は上の取り込み後のものに差し替えた。
- 段 (i) では次を回した。
  - `make test-web-related F=…`（23 ファイル ・495 テスト ・EXIT=0）
  - `make e2e-only P="m43-13"`（2 passed）と `make e2e-only P="m18-03c m43-12 m43-11 m43-10 m18-02"`（21 passed）
  - `cd web && pnpm typecheck:e2e`（EXIT=0）
- 常設の検査は、§8（Phase D の後）に記録する。


---

## 5. 破壊確認（§4.3）

### 5.1 固定の手のロック

フックの門（削除 ・動かす ・末尾の削除）と最終防壁を一時的に外した。差分：

```diff
-    if (lockedLead != null && !respectsLockedLead(next, lockedLead)) return;
+    void respectsLockedLead;
...
-    if (from < lockedCount || to < lockedCount) return;
+    // BREAK
...
-    if (index < lockedCount) return;
...
-    if (current.length <= lockedCount) return;
+    if (current.length === 0) return;
```

```text
$ pnpm exec vitest run src/features/combo/hooks/useStepListEditing.test.ts src/features/combo/components/ComboEditor.test.tsx src/features/combo/components/RecipeBuilder.test.tsx
EXIT=1
     × 固定の行は消せない(後ろの行は消せる) 10ms
     × 末尾の削除は固定の手まで来たら止まる 9ms
     × 固定の行を動かせない ・固定の行の位置へ動かせない(後ろの行どうしは動かせる) 2ms
     × ★★最終防壁: 固定の手を崩す並び(先頭を消す ・丸ごと差し替える ・空にする)は受け付けない 48ms
 Test Files  2 failed | 1 passed (3)
      Tests  4 failed | 156 passed (160)
```

退避しておいた元のファイルを書き戻してから回した。

```text
$ git status --short
(出力なし)
$ pnpm exec vitest run src/features/combo/hooks/useStepListEditing.test.ts src/features/combo/components/ComboEditor.test.tsx
EXIT=0
 Test Files  2 passed (2)
      Tests  110 passed (110)
```

- 削除 ・ドラッグ（`move`）・末尾の削除の 3 つが赤になった。最終防壁を外すと、その対照も赤になった。

### 5.2 編集で保存済みの始動技を保つ（レビュー 高-6 の取り込みで足した）

`starterAnchorMoveId` の `mode === "edit"` の分岐を外した（`lockedLead?.starterMoveId ?? null;`）。

```text
$ pnpm exec vitest run src/features/combo/components/ComboEditor.test.tsx -t "M43-13"
EXIT=1
     × ★編集: [移動, 保存済みの始動技, …] の形を保つ間は、PUT でも保存済みの始動技を送る(ロックはしない) 35ms
     × ★編集: 何も変えなければ PATCH(初期値の始動技も同じ規則で決める) 18ms
      Tests  2 failed | 13 passed | 87 skipped (102)
```

- 退避しておいたファイルを書き戻した。その後の `git diff --stat` は、取り込みのコミット前の差分（ComboEditor.tsx 1 ファイル）だけになることを確かめた。取り込みはコミット `f15cbd2` に入っている。

---

## 6. 開発者の手動確認（§7.1-4）

**合格（2026-10-18・開発者）。** 逐語＝「動作問題なし」。確かめた項目は次の 6 つ。

1. 3 つのレーン（その場 ・前方ステップ ・ジャンプ経由）のそれぞれで、ツリーから「このコンボを新規登録する」を押す。先頭が固定され、消せない ・動かせない（ドラッグ ・↑↓）・技変更できないことを確かめる。
2. 固定の手の後ろは、自由に足せる ・消せる ・動かせる。固定の手にも補足は付けられる。
3. 保存すると確定反撃サーチへ戻り、同じ始動技（同じレーン）の下に出る。
4. 垂直ジャンプの攻撃（例：ken の垂直ジャンプ強K）の jump レーンでは、先頭が垂直ジャンプになる。
5. 手動確認レーンの「登録して採用」は今までどおりである（先頭を固定しない ・保存の後に採用する）。
6. 開いて何も触らずにキャンセルしても、「保存していない変更があります」が出ない。

---

## 7. 未決事項（要回答）

- **(a) 何が未決か**：コピーで始動技を保つか（レビュー 低-1）。今は、[移動, 始動技] のコンボをコピーすると始動技が移動になり、コピーはツリーに出ない。
- **(b) 推奨案**：今のまま（指示書 §1.3 は、確定反撃サーチ以外の導線を「今までどおり」としている）。保つなら、コピーでも anchor に `initial.starterMoveId` を渡すだけで済む。
- **(c) 回答が無いと何が困るか**：困らない（今の挙動のまま）。開発者が「保つ」を選んだら、別の手番で直す。
- **★回答（2026-10-18・開発者）**：「そのままで良い」。⇒ 今のまま（コピーでは保存済みの始動技を保たない）。未決は解消した。

---

## ■ 併せて更新が要るもの

- **CHANGE**：要る（`DES-005` §5.20 の新規登録の記述）。**設計卓が起票する**。原稿は設計伝達レポート §6 にある。番号は消費していない。
- **`DES-005` §5.20 の M43-12 as-built と `CHANGE-273` §e**：「レシピの先頭の技（＝保存される始動技）」の一文が、dash ・jump では成り立たなくなった（レビュー 中-6）。上の CHANGE の原稿で書き換えを明示する。
- **マイグレ連番**：消費なし。
- **版を上げた文書**：なし。
- **`web/CLAUDE.md` §1 の台帳**：変更なし（ブラウザストレージを使っていない）。

### 実施の状態（Phase D の後に記入）

- `docs/progress/progress-log.md` へ索引行を**追記済み**（`### M43-13: …`）。
- 設計伝達レポート `docs/handover/design-reports/20261018-m43-13-design-exceptions.md` を**作成済み**（§1 as-built ・§2 1 件 ・§4 に followup の原稿 2 件とリリースノートの原稿 ・§6 に CHANGE の原稿）。
- `docs-map.md` は再生成していない（`D-979`）。`followup-backlog.md` は編集していない（`D-838`）。

---

## 8. 常設の検査（完了報告を書き終えた後に回した）

リリース系の 5 本（`check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-manual-images.sh` ・`check-dist-readme.sh` ・`check-release-version.sh`）を除く、残りの全数を回した。1 本目は `check-artifact-integrity.sh`。

```bash
for c in artifact-integrity browser-storage-keys change-number-sync code-doc-refs completion-report-md-emphasis derived-docs doc-inventory doc-refs enum-sync followup-backlog go-test-count1 import-order instruction-format md-emphasis migration-license playbook-index progress-log-index public-snapshot stop-discipline third-party-attribution; do bash scripts/check-$c.sh > chk-$c.txt 2>&1; echo "check-$c EXIT=$?"; done
```

| 検査 | EXIT |
|---|---|
| `check-artifact-integrity.sh` | 0 |
| `check-browser-storage-keys.sh` | 0 |
| `check-change-number-sync.sh` | 0 |
| `check-code-doc-refs.sh` | 0 |
| `check-completion-report-md-emphasis.sh` | 0 |
| `check-derived-docs.sh` | 0（情報提供型） |
| `check-doc-inventory.sh` | 0（「型に無いファイルなし」） |
| `check-doc-refs.sh` | 0 |
| `check-enum-sync.sh` | 0（「ベースラインどおり(増加なし)」） |
| `check-followup-backlog.sh` | 0 |
| `check-go-test-count1.sh` | 0 |
| `check-import-order.sh` | 0 |
| `check-instruction-format.sh` | 0 |
| `check-md-emphasis.sh` | 0 |
| `check-migration-license.sh` | 0 |
| `check-playbook-index.sh` | 0 |
| `check-progress-log-index.sh` | 0 |
| `check-public-snapshot.sh` | 0 |
| `check-stop-discipline.sh` | 0 |
| `check-third-party-attribution.sh` | 0 |

- この手番で `docs/` に作った 3 本を `check-md-emphasis.sh` のファイル引数モードへ渡した。対象は完了報告 ・レビュー報告 ・設計伝達レポートで、検出は 0 行。
- 経過：`check-enum-sync.sh` は一度「ベースラインから 1 件増加」になった（`moveSurfacing.ts` に生の `"jump_neutral"` が残っていた）。また `check-code-doc-refs.sh` は一度 EXIT=1 になった（テストの架空の `VAL-C99`）。どちらも `b66bf70` で直し、上の表はその後の値である。


---

*以上。*

---

## 9. 追記（2026-10-18・開発者の回答）

- **手動確認（§6）は合格**。逐語＝「動作問題なし」。
- **コピーで始動技を保つか（§7）**：逐語＝「そのままで良い」。今のまま。
- **Go の定数 `MoveCodeJumpNeutral`（設計伝達レポート §2-1）**：逐語＝「良い。設計伝達レポートに入っていれば問題視しない」。開発者は問題視しない。設計卓の裁定は残る。
- **質問への回答**：開発者から「新規登録時に自動で採用されないのは元から？」と聞かれた。**元からの仕様である**と答えた。
  - 根拠＝`DES-005` §5.20 の登録導線の契約（`CHANGE-090` ・`M18-03c`）。成立ツリーは自動採用せず、手動確認レーンの「登録して採用」だけが自動採用する。設計書は「この非対称は意図的であり、揃えてはならない」と明記している。
  - M43-13 はこの部分を変えていない。
- **開発者の要望（2026-10-18）**：成立ツリーの「このコンボを新規登録する」から保存したときも、自動で採用したい（逐語＝「自動採用にしたい」）。
  - 設計書が明文で禁じている設計の変更（ハード列）なので、M43-13 では実装しない。
  - 設計伝達レポート §4-7（スラッグ案 `punish-tree-registration-auto-adopt`）で設計卓へ回した。
- コードの変更なし（段 (iii)）。
