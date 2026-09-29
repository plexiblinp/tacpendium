# 設計伝達レポート（例外レポート） — `M43-03`（データの訂正の束：ダルシムの弾 ／ 豪鬼のジャンプ ／ 空中必殺技の派生）

| 項目 | 内容 |
|---|---|
| **対象** | **親チャット（設計卓）** |
| **発信** | 製造担当 Claude Code（2026-09-27 初版 ／ **改訂①＝§4-2 を開発者が裁定した**（同日。今は後ジャンプのまま・将来は前 → 垂直 → 後ろの順）） |
| **指示書** | `docs/instructions/M43-03-data-fixes-dhalsim-akuma.md` **v1.0.0** ／ チェックリスト `docs/instructions/reviews/M43-03-review-checklist.md` v1.0.0 |
| **実装コミット** | ブランチ `claude/tender-hopper-f0bg78`（push 済み）／ 着手基点 `9e1de80` ／ `9ee2dd8`（マイグレ ・CSV ・テスト）・`b0e3cd5`（完了報告）・`a9a7247`（レビューの取り込み）。ほかに索引行と本書のコミット |
| **関連** | 完了報告 `docs/progress/M43-03-completion-report.md` ／ レビュー `docs/progress/m43-03-review.md` |
| **レビュー集計** | **高 2 / 中 2 / 低 3 ＝ 全 7 件・採用 6 / 不採用 1（低-3）・「高」の不採用 0 件・再レビュー往復 0 回（上限 2）** |
| **源泉** | 完了報告、レビュー報告書、指示書、同じセッションで実装したときの知識（Plan の承認のやり取りを含む） |
| **CHANGE / マイグレ / 依存** | CHANGE の採番なし ／ **マイグレ 1 本＝`000011`**（着手時に `ls migrations/` を実査して払い出した）／ 新規依存 0 件 ／ `docs/design/` の差分 0 行 ／ `followup-backlog.md` の差分 0 行 ／ `web/` の差分 0 行 |

本書は **①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題**に絞る。指示書どおりの部分は割愛する。

- **§2 は 2 件である**（§2-1 豪鬼の UPDATE にガードを付けた ／ §2-2 指示書 §5 の「golden が変わる」は成り立たず、別のテストで代えた）。受理か差し戻しかの裁定をお願いしたい。
- **最重要は §4-1（`DES-003` の失効記述）と §4-2（ヨガコメットのセットプレイ表記。**開発者が裁定済み＝今はそのまま、将来課題として申し送り**）である。** §4-4 はリリースノート（`M43-02`）へ写す利用者への影響である。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1. `move_derivations` に足した 17 行（範囲と親は開発者の裁定。§3-1）

| 子 | 親 | 行数 |
|---|---|---|
| `dhalsim/yoga_comet_{light,medium,heavy,od}` | `jump_neutral`・`jump_forward`・`jump_back` | 12 |
| `cammy/cannon_strike_{light,medium,heavy,od}` | `jump_forward` | 4 |
| `cammy/sa2_aerial_killer_bee_spin` | `jump_forward` | 1 |

- `is_derived`・`startup_basis`（9 行とも `through`）は変えていない。⇒ `DES-003` §3.20 の「単独では出せない」の判定は、9 行とも変わらない。
- down は、この 17 行だけを親子の組で明示的に削除する（`DES-003` §3.20 の明示削除）。対象外の行が残ることは `TestRun_M4303_DataFix` が見る（ryu の組を 1 行仕込んでから down する）。
- ⇒ **`DES-003` §3.20 の実例の欄を持つなら、「空中必殺技はジャンプを親に持つ（どのジャンプかは `notes_tool` の記述による。記述が無い技は開発者が決める）」を as-built として足してほしい。** 今のところ、この規則はデータから読み取れるだけで、明文が無い。

### 1-2. CSV とマイグレの一致の守りに `is_projectile` を足した

- `internal/infra/migration/csv_db_sync_test.go` の `TestRun_HEAD_SeedValuesMatchCSV` は、突き合わせる列を 9 列から **10 列**にした（`is_projectile` を追加）。対象は 2743 行。
- `is_projectile` は seedgen が SQL へ出さない列である。そのため、これまでは CSV と DB の食い違いを見るテストが無かった（テストの旧コメントにもそう書いてあった）。
- ⇒ **`SUPP-001` §5.5 に CSV と DB の一致を見る列の一覧を持っているなら、`is_projectile` を足してほしい**（`is_derived` は引き続き見ていない）。

---

## §2 契約・設計に反する独自判断

### 2-1. 豪鬼の UPDATE にガード `AND total = 45` を付けた（指示書 §4.2 は無条件の書き方）

- **何に反したか**: 指示書 §4.2「`jump_forward.total` を 43 にする」。無条件に 43 にするとも、条件付きにするとも書いていない。
- **なぜ**: `total` は `PATCH /api/moves/:id` で利用者が編集できる列である（`internal/api/move/dto.go` の `UpdateMoveRequest.Total`）。playbook §4.17（実ユーザー前提）に従い、利用者の編集を上書きしないようにした。
  - down も `AND total = 43` の行だけを 45 に戻す。
  - **復元されない端のケース**: 利用者が既に 43 へ編集していた行は、down で 45 になる。up / down ファイルの冒頭に明記した。
- **実装**: `migrations/000011_data_fix_dhalsim_projectile_akuma_jump.up.sql` の 2 つ目の UPDATE。テストは `TestRun_M4303_KeepsUserEditedJumpTotal`（`jump_back` を 50 に編集 → up と down を通しても 50 のまま）。
- ダルシムの `is_projectile` は編集できない列なので、無条件で UPDATE している。

### 2-2. 指示書 §5・§2.1 の「seed の生成の golden が CSV を変えた分だけ変わる」は成り立たなかった

- **何に反したか**: 指示書 §5 の表の「seed の生成」の行と、§2.1 のテストの見込み。
- **事実**: `is_projectile` は seedgen が「読むが SQL へ出さない」列である（`internal/seedgen/model.go:85`）。そのため CSV を直しても golden は 1 バイトも変わらない。
  - `go test ./internal/seedgen/` は EXIT=0。
  - `go run ./cmd/seedgen -check` は「OK: 生成物は既存ファイルと一致」。
- **代わりにしたこと**: CSV とマイグレの一致の守りを §1-2 のテストで作った。破壊確認で、up から 1 行外すとこのテストが赤になることを示した（完了報告 §4.2）。
- ⇒ 以後のデータ訂正の指示書では、`is_projectile` ・`is_derived` を直すサブに「golden が変わる」と書かないでほしい（playbook の記入指針の候補）。

---

## §3 製造の判断

### 3-1. 開発者へ確認して確定した点

| 事項 | 開発者の回答（逐語） | 結果 |
|---|---|---|
| §9.4-1 豪鬼の `jump_neutral`・`jump_back` | 「3 行とも 43 (Recommended)」 | 3 行とも 45 → 43 |
| §9.4-2 同じ束の他の行 | 「キャミィの 4 行だけ入れる」→ 計画の提示に対して「ヨガコメットとキャミィSA2も同じ処置をしてください。ベガは別物なので対象外。」 | §1-1 の 9 技を入れた。ベガは入れない |
| キャミィの親のジャンプ | 「前だけ」 | キャミィの 5 行は `jump_forward` だけ。ヨガコメットは注記どおり 3 つ |

- ヨガコメットとキャミィ SA2 は、followup `aerial-special-jump-derivation-missing` に無かった行である。製造が判断材料を出す過程で見つけ、開発者が本サブに入れると決めた。

### 3-2. 推測で進めた点

- `check-import-order.sh` が着手基点から赤（99 / 98）なのは、並行レーンの合流で増えたためと推測した。どのファイルが 99 本目かは特定していない（§4-5）。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1. `DES-003` L199 の記述が失効した（設計卓が直す。`D-293`）

- `docs/design/03-data-model.md` L199（`custom_states` の `safe_jump` の節）の「（**豪鬼を含む**＝seed の `jump_forward.total` の 45 は設定ミス＝followup `akuma-jump-total-typo`）」は、本サブで失効した。`000011` で 43 に直したためである。
- ⇒ 「seed の値は `000011`（`M43-03`）で 43 に訂正済み」へ直してほしい。レビューの高-1 で判明した（製造が完了報告のヘッダに「名指しの箇所は見つからなかった」と書いていたのを訂正した）。

### 4-2. ヨガコメットのセットプレイ表記に「後ジャンプ」が前置される（**開発者が裁定済み＝今はそのまま。将来課題**）

- **何が起きるか**: セットプレイ提案は、`startup_basis=through` の技の前に、親のうち code が最小のものを付けて表記する（`internal/service/setplay/service.go` の `newParentResolver`）。
  - ヨガコメットの親は 3 つある。code 順は `jump_back` < `jump_forward` < `jump_neutral` なので、「**後ジャンプ ＞ ヨガコメット**」と表記される。
  - キャミィの 5 行は「前ジャンプ ＞ …」になる。
- **既存の規則である**: 同じくジャンプ 3 つを親に持つ既存の技（ダルシムのドリルキック・ヨガマミー、ブランカ、ザンギエフ）も、今すでに後ジャンプが前置されている。
- **利用者への影響**: 採用済みのセットプレイにこれらの技が含まれていると、ステップが増えるためレシピが一致せず、「採用済み」の判定から外れうる。
- **開発者の裁定（2026-09-27・逐語）**: 「いまは後ジャンプの表記はそのままで大丈夫です。将来課題としては前ジャンプ、垂直、後ろとしたいことを申し送りに記載してください。」 **⇒ 本サブでは対応しない。**
- **将来課題（新規登録の候補）**:
  - **スラッグ**: `setplay-parent-prefix-jump-order`
  - **何をしたいか**: 親が複数のジャンプのとき、前置する親の優先順を **前ジャンプ（`jump_forward`）→ 垂直ジャンプ（`jump_neutral`）→ 後ジャンプ（`jump_back`）** にする。今は code の昇順で選ぶため `jump_back` が付く。
  - **根拠**: `internal/service/setplay/service.go` の `newParentResolver`（`p.Code < best.Code` の比較で code 最小の親を選ぶ）。
  - **影響の範囲**: ジャンプを 2 つ以上親に持つ技。今回のヨガコメット 4 行と、既存のダルシムのドリルキック・ヨガマミー・空中ヨガテレポート系、ブランカ、ザンギエフ、ルーク、C.ヴァイパー、リリー、舞、豪鬼 SA1 など。変えると、採用済みのセットプレイのレシピが一致しなくなりうる（既採用の判定の扱いを同じサブで決める）。
  - **割付の候補**: `M47`（セットプレイ自動提案の改善）。コード側の是正として `M45` でもよい。
  - **状態**: 未着手（将来課題。開発者が方向を決めた）。
  - 初版の候補スラッグ `setplay-parent-prefix-picks-jump-back` は、この行へ置き換える（登録しない）。

### 4-3. followup の閉じ方（設計卓が本表を更新する）

- **`seed-dhalsim-yoga-fire-not-projectile`** → 閉じる。22 行を `000011` と CSV で直した。
- **`akuma-jump-total-typo`** → 閉じる。3 行とも 43 にした。
- **`aerial-special-jump-derivation-missing`** → キャミィ（キャノンストライク 4 行 ＋ SA2 1 行）とヨガコメット 4 行は `000011` で閉じた。**ベガの `somersault_skull_diver` は残る。**
  - 開発者＝「別物なので対象外」。
  - 事実: `move_derivations` に親が 0 行（シャドウライズも親でない）。`is_derived=true`・`startup_basis=standalone`。CSV の注記は「ガードフレームはODシャドウライズから出したものを記載」。
  - 状態の更新案＝「キャミィ ・ダルシムは `M43-03` で閉じた。ベガは派生ではなく別の扱いが要るか、開発者の判断待ち」。

### 4-4. リリースノート（`M43-02`）に書く利用者への影響

- **確定反撃サーチ**
  - ダルシムを相手にしたとき、ヨガファイア ・アーチ ・フレイム ・コメット ・SA2 サンバーストの 22 技は、成立の一覧に出ず、手動確認の「距離依存」に出る（0 → 22 技）。
  - 豪鬼を自キャラにしたとき、ジャンプ強攻撃の確定反撃が有利 39〜40F の相手技でも成立するようになる（閾値が 2F 緩む。実測 54 行）。
- **セットプレイ提案**
  - ダルシムの弾 19 行（SA2 を除く）は、種別が「必殺技」から「飛び道具」になる。
  - ヨガコメット ・キャノンストライク ・SA2 エアキラービースピンの表記に、親のジャンプが前置される（§4-2）。
- **利用者が豪鬼のジャンプの全体フレームを編集していた場合、その値は変えない。**
- マイグレの連番＝**`000011`**。次に払い出す番号は **`000012`**（ボード §2.2）。

### 4-5. `check-import-order.sh` が着手基点で赤

- 「現在 99 ファイル / ベースライン 98」。本サブは `web/` に触れていない（`git diff --stat 9e1de80 -- web/` は 0 行）。
- 最終コミットの新しい違反ファイルは `web/src/pages/SettingsPage.test.tsx`・`web/src/pages/ComboDetailPage.test.tsx`・`web/src/features/user/useCreateUser.session.test.tsx`（いずれも 2026-09-27）。
- **割付の候補**: 最後に合流したレーン、または改善レーン。新規登録の候補スラッグ＝`import-order-baseline-99-after-0927-merges`。

### 4-6. レビュー低指摘の繰越

- **低-3（不採用）**: 距離依存へ回ることを常時テストで固定する指摘。
  - データは `TestRun_M4303_DataFix` と `TestRun_HEAD_SeedValuesMatchCSV` が固定し、規則は `punishfinder/service_test.go` が固定している。
  - 組み合わせを常時テストにすると、実データで全キャラ総当たりの走査になり、既定で skip される canary と同じ形になる。そのため、1 回の canary の実測で足りると判断した。

---

## §5 参考（触れていない＝不変の証跡）

- 既存のマイグレ `000001`〜`000010`: `git diff --stat 9e1de80` に現れない。`TestForwardCompat_V010Migrations_SHA256Pinned` は緑。
- `v0.1.0`（v9）→ HEAD（11）: `TestForwardCompat_V010ToHEAD_KeepsUserRows/from_v9` は緑。
- `web/`・`internal/service/`・`internal/repository/`・`internal/api/`・`docs/design/`・`followup-backlog.md`: `git diff --stat 9e1de80` の差分は 0 行。
- 確定反撃の canary: before と after の diff 699 行はすべて分類でき、分類外は 0 行。
- セットプレイの canary: diff 0 行。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- CHANGE は要らない見込み（値の訂正だけ）。§4-1 の `DES-003` L199 は as-built の訂正（errata）で足りる。
- §1-1・§1-2 を設計書へ足すなら、errata か次の CHANGE へ相乗りする。
- **マイグレ `000011`** を消費した（着手時に `ls migrations/` を実査して払い出した。最後が `000010` だった）。
- 番号は起票時に registry で採番する。

---

## §7 教訓（retrospective 行き）

> 親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映で、実施者は設計担当である。

1. **指示書が「設計書に値の名指しは無い見込み」と書いていても、製造は訂正する値そのもの（例＝`45`・`jump_forward.total`）で `docs/design/` を grep してから「無い」と書く。** 本サブは、訂正の起点となった前サブが同じ手番で設計書へ書いた注記（「45 は設定ミス」）を見落とした。訂正のサブでは、**直す前の値を書いた記述は、ほぼ必ず直前のサブが残している。**
2. **データを直すマイグレは、利用者が編集できる列かどうかを最初に確かめる**（`UpdateMoveRequest` 等）。編集できる列には、元の値を条件にしたガードを付ける。down の忠実性と利用者の編集の保護は両立しない端のケースを持つため、ファイルの冒頭に書く。
3. **「CSV を直したら golden が変わる」は、列が seedgen に投入されるかで決まる。** 指示書に書く前に `internal/seedgen/model.go` の「SQL 非投入」の列を確かめる。
