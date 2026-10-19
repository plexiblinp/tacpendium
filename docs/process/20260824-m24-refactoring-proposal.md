> **【2026-10-01 リポジトリへ取り込み＝`D-1097`】** 開発者がローカルの devContainer の `tmp/phase3/`（一時フォルダ）で見つけた原本を、**評価の材料として残すために** `docs/process/`（日付つきの運用調査の型）へ置いた。**★数値はすべて 2026-08-24（`4273c4b`・第3回の定点観測）のもので古い。** 最新の値は `docs/audits/20260929-scale-health-observation.md`（第8回）。**★設計卓の評価は followup `m24-refactoring-proposal-comment-cleanup` とボード `D-1097`。** 本文は原本のまま（下の「位置づけ」の「コミットしていない」は当時の記述）。

# M24 完了時 リファクタリング 観点提案

- **作成日**: 2026-08-24
- **計測対象 commit**: `4273c4b`(2026-08-24 01:20 JST)
- **計測方法**: scc 3.x / gocyclo v0.6.0 / `go vet` / `go test ./...` / grep 集計。**すべて読み取り専用**
- **位置づけ**: 第3回 定点観測(2026-08-24)の派生。**本ファイルはリポジトリ外の一時成果物であり、コミットしていない**(CLAUDE.md §10.Y に従い、恒久ファイルとして `docs/` に置く場合は開発者承認が必要)

---

## 0. 要約

| 論点 | 結論 |
|---|---|
| 提案されていた「コメント削減」 | **単独の観点としては採らない。** 削減余地は実測 **約2%**、しかも一部は CLAUDE.md §4(godoc 必須)違反になる |
| 「単純なコメント」の観察 | **正しい。** ただし正体は **番号付きステップマーカー（17件）と装飾バナー（268件）** であり、**長大関数・巨大ファイルの構造の代替物**である |
| 正しい打ち手 | **関数分割**。分割すればステップマーカーは関数名になり、**副産物として消える**。コメント削減を目的に置くと、構造の目印を失ってコードは**読みにくくなる** |
| 最優先 | リファクタ本体より先に、**CI への lint/tsc 追加**と **`service/comboio` のテスト補強**(安全網) |

---

## 1. コメント削減の判定(実測)

### 1.1 密度

| 区分 | 実測値 | 判定 |
|---|---:|---|
| Go コメント密度 | **17.3%**(コード 58,538 / コメント 12,227) | godoc 必須の言語として標準的 |
| TS コメント密度 | **11.9%**(コード 53,265 / コメント 7,227) | 標準的 |

### 1.2 内訳

| 区分 | 件数 | 短いもの | 備考 |
|---|---:|---:|---|
| 関数内インラインコメント(Go prod) | 2,002 | **25文字未満は18件のみ** | ほぼ全て実質的 |
| godoc 行(Go prod) | 3,725 | 40文字未満 216件(**5.8%**) | 多くは **CLAUDE.md §4 で必須** |
| TS コメント行(prod) | 2,823 | 30文字未満 255件 | 大半は複数行ブロックの継続行・見出し行 |

**削減可能な実測上限 ≒ 200〜300行 / 12,227行 = 約2%。**

### 1.3 削れない理由(具体例)

コメント密度が最も高い `internal/service/setplay/service.go`(**33.9%**)を精読した結果、内容は以下だった。

- `engineSafetyCap = 6000` の**実測根拠**(「gap 全種別 Juri KA40 で 4884」)
- `maxLimit = 3000` を**なぜその数値にしたか**(meaty 最大 677 / gap 既定種別最大 2875 を包含する)
- `RoleParent` が計上ゼロになる**費用規則の分類番号**(M19-05)
- **採らなかった代替案**とその理由

いずれも「コードを見れば一目瞭然」には該当しない。

### 1.4 コード内の設計書ID参照 — このプロジェクト固有の資産

コメント中から設計書・裁定の識別子を **延べ 3,694件** 参照している。

| 種別 | 種類数 |
|---|---:|
| `D-`(裁定番号) | 83 |
| `VAL-`(バリデーションコード) | 51 |
| `CHANGE-`(設計変更通知) | 50 |
| `M**-`(サブ番号) | 多数(M1〜M23 に分布) |
| `DES-` / `REQ-` / `HANDOVER-` | 7 |

**これはトレーサビリティの資産であり、一括削除の対象にしてはならない。**

### 1.5 「単純なコメント」の実物

`service/combo.UpdateWithKeyChange`(209行・複雑度 38)より:

```go
	// 1. 旧コンボの楽観的排他チェック(version 確認 + 論理削除を 1 文で)
	...
	if rows == 0 {
		// 存在しないか version 不一致
	...
	// 2. 新コンボ INSERT
```

- **番号付きステップマーカー**: 全 **17件**(`service/combo/service.go` と `service/notation/resolver.go` に集中)
- **装飾バナー** `// -----`: **268件**

**★これらが存在する理由は「関数とファイルが長すぎて構造の目印が要る」からである。**
**⇒ 削るとコードは読みにくくなる。分割すれば自動的に消える。**

---

## 2. 推奨観点(優先順)

### 観点 0 — 前提条件(リファクタ本体より先に置く)

| 項目 | 現状 | 根拠 |
|---|---|---|
| **CI に lint / tsc ジョブを追加** | CI は `go vet + go build` / `go test` / `vitest` の3ジョブのみ。**lint と型検査が無い** | 型検査の無い状態で TS を分割するのは危険。CI 自体は M22〜M23 期に新設済み(`.github/workflows/pr-checks.yml`)で、**残る穴はこの1点** |
| **`service/comboio` のテスト補強** | prod **1,981行** に対し test:prod = **0.54**(service 層で最低) | 最大級のパッケージかつ **import/export = データ破壊リスク領域**。**テストの無いコードは安全に分割できない** |

> E2E が CI に無いのは**意図的な除外**であり(`pr-checks.yml:243` に理由をコメント済み)、穴ではない。

#### `service/comboio` の内訳(テスト補強の対象特定用)

| ファイル | 行数 |
|---|---:|
| `import.go` | 567 |
| `csvcore/validate.go` | 440 |
| `export.go` | 279 |
| `csvcore/csvimport.go` | 236 |
| `csvcore/csvexport.go` | 153 |

---

### 観点 1(本命) — 長大関数の分割

**100行超の prod 関数は 12本。** 複雑度・可読性・ステップマーカー問題を**一手で片付けられる**のはこれ。

| 関数 | 行数 | 複雑度 | 前回比 |
|---|---:|---:|---|
| `cmd/combomgr.run` | 273 | — | — |
| `service/combo.UpdateWithKeyChange` | 209 | **38** | +2(**現在の最大**) |
| `service/punishfinder.Scan` | 178 | 36 | ±0 |
| `repository/combo.List` | 177 | 37 | **±0**(34→37→37 で頭打ち) |
| `service/combo.Materialize` | 165 | 29 | — |
| `seedgen.resolveCharacter` | 163 | 33 | — |
| `comboio/csvcore.decodeRow` | 159 | 27 | — |
| `cmd/seedgen.run` | 140 | 35 | 新規 |
| `api/combo.(*Handler).List` | 128 | 32 | — |
| `service/config.Update` | 124 | 33 | — |
| `service/setplay.SuggestForCombo` | 121 | — | — |
| `service/combo.UpdateMetadata` | 109 | 30 | — |

**参考(全体傾向)**: prod 側の gocyclo 平均は 4.56 → **4.35 と改善**、`>15` は 27 → **26**。関数総数が +17% 増えて `>15` が減っており、**新規コードは既存より単純**。劣化しているのではなく、**古い塊が残っている**構図。

---

### 観点 2 — 巨大ファイルの分割

装飾バナー 268件は、実質「ファイル分割の代わり」として節を作っているもの。

| ファイル | 行数 |
|---|---:|
| `internal/repository/combo/repository.go` | **1,973** |
| `internal/service/combo/service.go` | **1,529** |
| `internal/repository/setup/repository.go` | 1,181 |
| `internal/seedgen/generate_m2002.go` | 1,067 |
| `internal/service/setplay/service.go` | 874 |
| `internal/service/setup/service.go` | 749 |

---

### 観点 3 — フロントエンド側の塊

**第3回観測で、TypeScript のコード行(59,448)が初めて Go(58,557)を上回った。** 次の観測窓では TS 側の劣化のほうが起きやすい位置にある。

| ファイル | 行数 | 複雑度 |
|---|---:|---:|
| `features/physical-input/PhysicalInputProvider.tsx` | 1,028 | 126 |
| `features/combo/components/ComboEditor.tsx` | 926 | **152**(TS 最大) |
| `features/combo/components/ComboEditorBasicFields.tsx` | 638 | 60 |
| `features/punish/components/PunishTree.tsx` | 613 | — |
| `features/moves/MoveEditGrid.tsx` | — | 99 |

---

### 観点 4 — コメント(やるなら基準を絞る)

**「コードを見れば一目瞭然なら削る」は基準として曖昧すぎる**(godoc 必須と正面衝突する)。以下に限定すること。

| 扱い | 対象 | 例 |
|---|---|---|
| **削る** | 直下のコードの**逐語訳**になっている行 | `// 存在しないか version 不一致` |
| **分割で消す**(削るのではない) | 番号付きステップマーカー・装飾バナー | `// 1. 旧コンボの楽観的排他チェック` |
| **絶対に削らない** | 設計書ID参照 / 裁定番号 / 実測値 / **なぜやらなかったか** | `// HANDOVER-001 §3.1: ...` / `// M4-03: ...` |
| **削らない(規約上必須)** | 公開 API の godoc | `// Get は単一タグを返す。`(CLAUDE.md §4) |

---

### 観点 5(提案) — コメントを「減らす」のではなく「腐らせない」

コード内から設計書IDを **3,694件** 参照している(§1.4)。これは資産であると同時に**リンク切れリスク**でもある。M24 のリファクタで実装を動かすと、`// M4-03:` のような注記が指す先と実装がズレうる。

`scripts/check-doc-refs.sh` は現在 **ルール面ファイル 37個しか見ていない**。**コード内コメントの設計書ID参照を検査対象に加える**(引用先の節が実在するか)ほうが、コメント削減より投資対効果が高い可能性がある。

---

## 3. 実行順序案

```
[M24 期間中 / リファクタ着手前]
  Step 1  CI に lint / tsc ジョブを追加            ← 安全網(型検査)
  Step 2  service/comboio のテスト補強             ← 安全網(最大かつ最薄)

[M24 完了後 / リファクタ本体]
  Step 3  長大関数 12本の分割                      ← 本命。観点1
          └ 副産物としてステップマーカー17件が消える
  Step 4  巨大ファイル 6本の分割                   ← 観点2
          └ 副産物として装飾バナー268件が減る
  Step 5  TS 側の塊(ComboEditor 等)               ← 観点3

[任意]
  Step 6  逐語訳コメントの削除(観点4の「削る」列のみ)
  Step 7  check-doc-refs.sh の対象拡張(観点5)
```

**Step 3 / Step 4 をやれば Step 6 の対象はさらに減る。** 逆順にしないこと。

---

## 4. 判断の根拠となった健全性データ(第3回観測)

リファクタリングを**急ぐ必要はない**ことの根拠。

| 指標 | 実測 |
|---|---|
| `go vet ./...` | **0件** |
| `go test ./...` | **全緑 53パッケージ / 0 FAIL** |
| 常設検査 10本 | **全て exit 0・違反ゼロ** |
| TODO / `eslint-disable` / `nolint` / `any` | 3 / 0 / 1 / 1 |
| gocyclo prod 平均 | 4.56 → **4.35(改善)** |
| gocyclo prod `>15` | 27 → **26**(関数総数 +17% の中で減少) |
| テスト:プロダクション比 | 1.23:1 → **1.38:1**(Go 単体 **2.01:1**) |
| 指示書誤り密度(board §6) | M20:15 / M21:13 → **M22:1 / M23:5** |

**コード品質の劣化信号は出ていない。** したがって本リファクタリングは「火消し」ではなく「古い塊の計画的な解体」として扱ってよい。

> **訂正**: 第3回観測の速報で「エラーコード `"conflict"` が6箇所残存」と報告したが、**これは誤検出**。実体は `internal/model/api_error.go` の「**総称の conflict を使わない理由を記したガードコメント**」、非等価を assert するテスト、i18n の名前空間キー、テスト用フィクスチャ名であり、**乖離は解消済み**。本観点リストからは除外した。

---

## 5. 再現用コマンド

```bash
# コメント密度
~/go/bin/scc --by-file --format csv internal cmd | \
  awk -F, 'NR>1 && $1=="Go" {c+=$5; m+=$6} END {printf "code=%d comment=%d ratio=%.1f%%\n", c, m, m*100/(c+m)}'

# 関数内インラインコメントの長さ分布
find internal cmd -name '*.go' -not -name '*_test.go' -exec grep -hP '^\t+//' {} + | \
  sed -E 's|^\s*// ?||' | awk 'length($0)<25 && length($0)>0' | sort | uniq -c | sort -rn

# 100行超の関数
awk '/^func /{n=FILENAME": "$0; c=0; f=1} f&&/^}/{if(c>100) print c, n; f=0} f{c++}' \
  $(find internal cmd -name '*.go' -not -name '*_test.go') | sort -rn

# 複雑度(prod のみ)
~/go/bin/gocyclo ./internal ./cmd | grep -v '_test\.go' | head -20

# 設計書ID参照の集計
grep -rhoE '\b(D-[0-9]+|CHANGE-[0-9]+|VAL-[A-Z][0-9]+|M[0-9]+-[0-9A-Za-z]+)\b' \
  internal cmd web/src --include='*.go' --include='*.ts' --include='*.tsx' | wc -l

# 番号付きステップマーカー / 装飾バナー
grep -rhcP '^\t+// \d+\. ' internal cmd --include='*.go' | awk '{s+=$1} END {print s}'
grep -rhc '^// -\{10,\}' internal cmd --include='*.go' | awk '{s+=$1} END {print s}'
```

---

*以上*
