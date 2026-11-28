# M52-RESEARCH-01 調査レポート: 長い関数 ・巨大ファイルの分割の前の棚卸し

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M52-RESEARCH-01-split-inventory.md` v1.0.0 |
| 調査日 | 2026-10-11 |
| 調査者 | 製造担当 Claude Code（`/rsch M52-01` ＝ `research_plan`・自動モード） |
| 基準コミット | `90765f7`（2026-10-11 19:42:48 +0900・Merge PR #344。ブランチ `claude/adoring-meitner-ysk303`） |
| 比較の相手 | 定点観測 第 8 回の対象 commit `79ef198`（2026-09-29）。本クローンに在り、HEAD の祖先である（`git merge-base --is-ancestor` で確認）。⇒ 第 8 回の数は写しではなく、`git show 79ef198:<path>` で復元したファイルに同じコマンドを当てて数え直した |
| 性質 | read-only・事実列挙のみ（判断 ・提案 ・推奨を含めない） |
| 書き込み | 本レポートと `docs/progress/progress-log.md` の索引行だけ。計測ツール ・一時ファイル ・カバレッジの出力はすべて作業ツリーの外（セッションの scratchpad）に置いた |

---

## 0. 要旨（5 行以内）

1. Go の prod で「複雑度 30 超 または 100 行超」の関数は 17 本（第 8 回 16 本）。増えたのは `cmd/tacpendium.wireServices`（4 / 148。`M45-01` で `runOnce` から切り出された）の 1 本で、消えた関数は無い。`runOnce` は 32 / 454 → 31 / 381。複雑度 30 超は 11 本で、いずれも 100 行超でもある。
2. 800 行超の Go の prod ファイルは 7 本。`main.go` は 988 → 891 行。1,000 行超は 5 本（第 8 回と同じ顔ぶれ）。TS の prod で Complexity 60 超 または Lines 600 超は 13 本で、第 8 回と同じ顔ぶれ（変化は `ComboEditor.tsx` の Lines +1 と `SetupEditorPage.tsx` の 95 / 624 → 98 / 650 だけ）。
3. 関数単位のカバレッジ（`go test -count=1 -cover`）は 17 本中 16 本が 57.5〜93.0%。`cmd/seedgen.run` だけ 0.0%（パッケージ全体 5.5%）。最低は `service/combo.UpdateWithKeyChange` の 57.5%。
4. 凍結した golden のテストは 17 本（`TestGolden_*`）。それだけで回すと `seedgen.resolveCharacter` は 78.9%。golden のテストは比較先（`testdata/`）は凍結だが、入力は現役の `character_data/*.csv` を読む（§5 D-2）。
5. 直近の変更（D-1）は shallow クローン（最古の境界 2026-09-26）のため、30 日窓の前半は確認不能。取れた範囲で A 群の Go ファイルは 16 本中 13 本が変更あり、TS は 13 本中 4 本。

---

## 1. 調べ方

### 1.1 基準と環境

| 項目 | 値 |
|---|---|
| 基準 commit | `90765f70dbb526bbe40bc815598459083b6ff8ca` |
| shallow | `git rev-parse --is-shallow-repository` → `true`。`.git/shallow` の境界は 19 個（日付 2026-09-26〜2026-09-28 06:37 UTC） |
| Go（テストの実行） | `go version go1.26.8 linux/amd64`（`go.mod` の `toolchain go1.26.8` による自動選択。ホストの素の go は 1.24.7） |
| `gocyclo` | v0.6.0（`go install github.com/fzipp/gocyclo/cmd/gocyclo@v0.6.0`。`GOBIN` は scratchpad。リポジトリの依存に足していない） |
| `scc` | 3.7.0（`go install github.com/boyter/scc/v3@v3.7.0`。同上） |

### 1.2 使ったコマンド（逐語）

```bash
# A-1 複雑度（runbook §2-3 と同じ）
mapfile -d '' GOP < <(find internal cmd -name '*.go' ! -name '*_test.go' -print0)
gocyclo "${GOP[@]}" > cyclo-prod.txt
awk '$1>30' cyclo-prod.txt | sort -rn

# A-1 100 行超（scripts/observe-scale-scan.sh §2-3 の D-7 補正版。1 行で閉じる func の後を数えない）
find internal cmd -name '*.go' ! -name '*_test.go' -print0 | xargs -0 awk '
  FNR==1{name=""}
  /^func /{ if ($0 ~ /\{.*\}[[:space:]]*$/) {name=""; next} name=$0; start=FNR; fn=FILENAME }
  /^}/{ if(name!=""){ if(FNR-start>100) print FNR-start"\t"fn":"start"\t"substr(name,1,90); name="" } }' | sort -rn

# A-1 複雑度 30 超の関数の行数（observe-scale-scan.sh と同じ：開始行から次の ^} までの差）
awk -v s="$l" 'NR>s && /^}/{print NR-s; exit}' "$f"

# A-2
find internal cmd -name '*.go' ! -name '*_test.go' -exec wc -l {} + | sort -rn | awk 'NR>1 && $1>800'

# A-3（runbook D-6 / D-8 に従い Lines と Code を併記。テスト ・E2E を除く）
scc --by-file -f csv . > scc.csv
awk -F, '($1=="TypeScript"||$1=="TSX") && $2!~/\.test\.|\/e2e\// && ($8>60 || $4>600){print $8"\t"$4"\t"$5"\t"$2}' scc.csv | sort -rn

# 第 8 回の復元（79ef198 の internal/ cmd/ の .go と web/src の .ts/.tsx を scratchpad へ書き出して同じコマンドを当てた）
git ls-tree -r --name-only 79ef198 internal cmd | grep '\.go$'      # 等
git show 79ef198:<path> > <scratch>/old79/<path>

# B-1 カバレッジ
go test -count=1 -coverprofile=cover.out ./...
go test -count=1 -coverpkg=./internal/...,./cmd/... -coverprofile=coverall.out ./...
go tool cover -func=cover.out

# B-3 golden だけのカバレッジ
go test -count=1 -run '^TestGolden' -coverprofile=golden.out ./internal/seedgen/
```

### 1.3 runbook の固定コマンドとの違い（A-4）

| 項目 | runbook の固定コマンド | 本調査 | 違いの値 |
|---|---|---|---|
| 100 行超の関数 | §2-3 の素の awk | `observe-scale-scan.sh` の D-7 補正版 | 素の awk は 18 本を返す。差の 1 本は `internal/aliascollision/table_gen.go`（269 行）＝ D-7 の誤検出（1 行で閉じる func の後の `var (…)` の `}` まで数える）。第 8 回の 17 → 16 と同じ形 |
| TS の行数 | §2-2 は `$5`（Code）だけ | D-6 に従い Complexity ・Lines（`$4`）・Code（`$5`）を併記。prod だけ（`$2` がパス） | — |
| 関数の行数 | 記載なし（§2-3 は「行数」を記録せよとだけ書く） | 開始行（`func` の行）から最初の `^}` までの差（`observe-scale-scan.sh` と同じ） | 第 8 回の表の値と一致することを `79ef198` で確かめた |
| scc の CSV の列 | B-1 は `$2=Path` | 3.7.0 は `$2=Provider`（フルパス）・`$3=Filename`（basename だけ） | D-8 の記述どおり。`$3` で絞るとパス条件（`/e2e/`）が効かない（本調査は `$2` を使った） |

- A-1 の「行数」は `func` の行から閉じ `}` の行までの差であり、物理行数 −1 にあたる（第 8 回の系列と同じ定義）。

---

## 2. A 今の数（第 8 回との差つき）

### 2.1 A-1 Go の prod の関数（複雑度 30 超 または 100 行超）＝ 17 本

| # | 関数 | ファイル:開始行 | 第 8 回（`79ef198`）複雑度 / 行数 | **HEAD 複雑度 / 行数** | 差 |
|---|---|---|---|---|---|
| 1 | `main.runOnce` | `cmd/tacpendium/main.go:282` | 32 / 454 | 31 / 381 | −1 / −73 |
| 2 | `combo.(*service).UpdateWithKeyChange` | `internal/service/combo/service.go:864` | 38 / 227 | 39 / 240 | +1 / +13 |
| 3 | `combo.(*service).Materialize` | `internal/service/combo/service.go:1551` | 33 / 239 | 33 / 239 | 0 / 0 |
| 4 | `seedgen.resolveCharacter` | `internal/seedgen/generate_m2002.go:562` | 40 / 199 | 44 / 219 | +4 / +20 |
| 5 | `csvcore.(resolved).decodeRow` | `internal/service/comboio/csvcore/validate.go:15` | 26 / 204 | 26 / 204 | 0 / 0 |
| 6 | `combo.(*service).UpdateMetadata` | `internal/service/combo/service.go:661` | 36 / 195 | 36 / 195 | 0 / 0 |
| 7 | `combo.(*Handler).List`（api） | `internal/api/combo/handler.go:238` | 41 / 193 | 41 / 193 | 0 / 0 |
| 8 | `punishfinder.(*service).Scan` | `internal/service/punishfinder/service.go:166` | 37 / 184 | 37 / 184 | 0 / 0 |
| 9 | `setplay.(*service).SuggestForCombo` | `internal/service/setplay/service.go:323` | 34 / 163 | 33 / 159 | −1 / −4 |
| 10 | `main.run`（seedgen） | `cmd/seedgen/main.go:221` | 36 / 148 | 39 / 158 | +3 / +10 |
| 11 | `main.wireServices` | `cmd/tacpendium/wiring.go:92` | （無し） | 4 / 148 | **新顔** |
| 12 | `setplay.(*Handler).GetSuggestions` | `internal/api/setplay/handler.go:49` | 31 / 130 | 31 / 130 | 0 / 0 |
| 13 | `config.(*service).Update` | `internal/service/config/service.go:173` | 33 / 126 | 33 / 126 | 0 / 0 |
| 14 | `combo.(*service).Create` | `internal/service/combo/service.go:357` | 21 / 113 | 21 / 113 | 0 / 0 |
| 15 | `comboio.(*service).ParsePreview` | `internal/service/comboio/import.go:21` | 21 / 106 | 21 / 106 | 0 / 0 |
| 16 | `combo.(*repository).List`（repository） | `internal/repository/combo/repository.go:1041` | 25 / 104 | 25 / 104 | 0 / 0 |
| 17 | `datadir.populateStaging` | `internal/infra/datadir/migrate.go:215` | 21 / 101 | 21 / 101 | 0 / 0 |

- 増えた＝1 本（#11 `wireServices`）。消えた＝0 本。数が動いた＝5 本（#1 ・#2 ・#4 ・#9 ・#10）。
- 第 8 回の 16 本の顔ぶれ（`79ef198` で復元）は、本表から #11 を除いた 16 本と一致した。材料（`20261002-split-milestone-material.md` §1.1）の表に名前が無かった 3 本は #14 ・#15 ・#17 である。
- 複雑度 30 超は 11 本（#1〜#10 から #5 を除いた 9 本と #12 ・#13）。11 本すべてが 100 行超でもある。複雑度 30 以下で 100 行超のものは 6 本（#5 ・#11 ・#14〜#17）。
- `runOnce` の縮み（−73 行）と `wireServices`（148 行）の新設は、`main.go:372` の注記「M45-01: DI 配線は wireServices(wiring.go)へ切り出した」と対応する。
- prod の関数の総数は `gocyclo` で 1,262（第 8 回 1,190）・平均 4.21（同 4.22）。
- 指示書の別の目安で数えた本数（§7 の要決定事項の材料）:

| 目安 | 本数 | 該当 |
|---|---:|---|
| 複雑度 30 超 かつ 150 行超 | 9 | #1 ・#2 ・#3 ・#4 ・#6 ・#7 ・#8 ・#9 ・#10 |
| 複雑度 30 超 または 150 行超 | 12 | 上の 9 本 ＋ #5 ・#12 ・#13 |
| 複雑度 30 超 または 100 行超（指示書 A-1） | 17 | 全部 |

### 2.2 A-2 Go のファイルで 800 行超（prod）＝ 7 本

| ファイル | 第 8 回 | **HEAD** | 差 |
|---|---:|---:|---:|
| `internal/repository/combo/repository.go` | 2,356 | 2,349 | −7 |
| `internal/service/combo/service.go` | 2,096 | 2,116 | +20 |
| `internal/seedgen/generate_m2002.go` | 1,248 | 1,286 | +38 |
| `internal/service/setplay/service.go` | 1,162 | 1,196 | +34 |
| `internal/repository/setup/repository.go` | 1,187 | 1,190 | +3 |
| `cmd/tacpendium/main.go` | 988 | 891 | −97 |
| `internal/service/setup/service.go` | 848 | 852 | +4 |

- 物理行（`wc -l`）。第 8 回の値は `79ef198` での実測で、観測レポート §3-3 の表と一致した。
- 1,000 行超は 5 本（上から 5 本）。`cmd/tacpendium/` は `main.go` 891 ・`startup_schema.go` 539 ・`wiring.go` 240 ほか、計 13 ファイル 5,862 行。
- 参考（テスト）: 800 行超の `_test.go` は 10 本（本調査の対象外。数だけ）。

### 2.3 A-3 TS の prod のファイル（Complexity 60 超 または Lines 600 超）＝ 13 本

| ファイル（`web/src/` 以下） | 第 8 回 Cx / Lines / Code | **HEAD Cx / Lines / Code** | 該当した条件 |
|---|---|---|---|
| `features/combo/components/ComboEditor.tsx` | 198 / 1,698 / 1,160 | 198 / 1,699 / 1,161 | 両方 |
| `features/setplay/components/SetplaySuggestionSection.tsx` | 156 / 1,019 / 912 | 156 / 1,019 / 912 | 両方 |
| `features/physical-input/PhysicalInputProvider.tsx` | 126 / 1,028 / 594 | 126 / 1,028 / 594 | 両方 |
| `features/combo/customStates.ts` | 104 / 468 / 306 | 104 / 468 / 306 | Cx |
| `features/combo/components/ComboEditorBasicFields.tsx` | 100 / 1,623 / 1,093 | 100 / 1,623 / 1,093 | 両方 |
| `features/moves/MoveEditGrid.tsx` | 99 / 456 / 412 | 99 / 456 / 412 | Cx |
| `pages/SetupEditorPage.tsx` | 95 / 624 / 441 | 98 / 650 / 461 | 両方 |
| `features/combo/utils.ts` | 98 / 414 / 261 | 98 / 414 / 261 | Cx |
| `features/gamepad/normalize.ts` | 79 / 261 / 172 | 79 / 261 / 172 | Cx |
| `features/gamepad/useGamepadPolling.ts` | 75 / 310 / 189 | 75 / 310 / 189 | Cx |
| `features/combo/hooks/useComboListFilters.ts` | 66 / 276 / 194 | 66 / 276 / 194 | Cx |
| `features/combo/components/ComboListFilters.tsx` | 64 / 616 / 462 | 64 / 616 / 462 | 両方 |
| `features/punish/components/PunishTree.tsx` | 50 / 636 / 594 | 50 / 636 / 594 | Lines |

- 第 8 回の値は `79ef198` の `web/src` の prod の `.ts` / `.tsx` 全部を復元して `scc` 3.7.0 で数え直した。同じ条件での該当は第 8 回も 13 本・同じ顔ぶれであった。
- `PunishTree.tsx` は観測レポート §3-2 の上位表（Complexity 順の 12 行）に載っていなかったが、Lines 600 超の条件で入る。

---

## 3. B 振る舞いを固定するテスト

### 3.1 B-1 A-1 の関数ごとのテスト

探した範囲と数え方:

- 「直接」＝その関数の定義パッケージの `_test.go`（`-maxdepth 1`）で、`func Test…` の本体に呼び出しの形（`.Name(` 等）が現れるテスト関数の数。名前の一致で数えているため、`Create` ・`List` ・`Update` ・`Scan` のような一般的な名前は、同名の別の関数の呼び出しを含む上限値である。
- 「入口経由」＝その関数を呼ぶパッケージ内の入口（`ParseAndValidate` 等）を本体で呼ぶテスト関数の数。
- 「関数のカバレッジ」＝`go test -count=1 -coverprofile` の `go tool cover -func` の値（パッケージ内のテストだけ）。括弧内は `-coverpkg=./internal/...,./cmd/...` で全パッケージのテストを合わせた値（違うときだけ書く）。
- api の handler のテストは service を偽物（fake）に差し替えて回している。⇒ handler のテストは service 側の関数の行を通らない。

| # | 関数 | 直接のテスト（関数 / ファイル） | 入口経由のテスト | 関数のカバレッジ | パッケージのカバレッジ |
|---|---|---|---|---|---|
| 1 | `runOnce` | 1 / 1（`signal_unix_test.go`。SIGTERM で正常に抜けること） | — | 70.5% | `cmd/tacpendium` 82.0% |
| 2 | `UpdateWithKeyChange` | 35 / 12 | — | **57.5%** | `service/combo` 74.8% |
| 3 | `Materialize` | 23 / 4 | — | 84.1% | 同上 |
| 4 | `resolveCharacter` | 0 / 0 | 18 / 8（`GenerateAliases` ・`GenerateAliasDelta` ・`GenerateAliasRewrite` 経由） | 93.0%（golden だけで 78.9%。§3.3） | `seedgen` 87.9% |
| 5 | `decodeRow` | 0 / 0 | 31 / 3（`ParseAndValidate` 経由。`csvcore_test.go` 26 ・`m37_05_…` 3 ・`m37_07_…` 2） | 88.6% | `comboio/csvcore` 81.9% |
| 6 | `UpdateMetadata` | 40 / 8 | — | 76.5% | `service/combo` 74.8% |
| 7 | `(*Handler).List`（api/combo） | 16 / 2（`GET /api/combos…` を投げるもの。`handler_test.go` 15 ・`m28_02a_handler_test.go` 1） | — | 77.2% | `api/combo` 78.9% |
| 8 | `Scan`（punishfinder） | 22 / 3（上限値） | — | 89.0%（90.1%） | `punishfinder` 88.8% |
| 9 | `SuggestForCombo` | 51 / 7 | — | 87.6% | `setplay` 92.3% |
| 10 | `run`（cmd/seedgen） | 0 / 0 | 0（`main_test.go` は `TestRefusePinned` ・`TestDiffHint` の 2 本で、`run` を呼ばない） | **0.0%** | `cmd/seedgen` **5.5%** |
| 11 | `wireServices` | 5 / 1（`wiring_test.go`。`wireForTest` 経由を含む） | `runOnce` 経由 1 | 88.6% | `cmd/tacpendium` 82.0% |
| 12 | `GetSuggestions` | 20 / 1（`handler_test.go`） | — | 91.5% | `api/setplay` 90.4% |
| 13 | `Update`（config） | 17 / 2（上限値） | — | 83.3%（85.2%） | `service/config` 87.5% |
| 14 | `Create`（combo） | 119 / 16（上限値） | — | 78.9% | `service/combo` 74.8% |
| 15 | `ParsePreview` | 11 / 2 | — | 86.9% | `service/comboio` 81.7% |
| 16 | `List`（repository/combo） | 13 / 3（上限値） | — | 83.6% | `repository/combo` 72.6% |
| 17 | `populateStaging` | 0 / 0 | 15 / 1（`Migrate` 経由。`migrate_test.go`。ほかに `cmd/tacpendium/startup_schema_test.go` に `Migrate` を呼ぶもの 1） | 67.7% | `infra/datadir` 63.6% |

- `-coverpkg` を付けて全パッケージのテストを合わせても、#8 と #13 以外は値が変わらなかった。
- テストの全数は緑（`go test -count=1 ./...` が 2 回とも EXIT=0）。

### 3.2 B-2 A-3 の TS のファイルごとのテスト

- Vitest＝そのファイルを `import` ・`import()` ・`vi.mock()` で直接指すテストファイル（パス解決して一致したもの）。括弧内は `it(` / `test(` の行数。
- E2E（testid）＝そのファイルが持つ `data-testid`（静的な文字列と、テンプレート文字列の静的な前置部。4 文字以上）を参照する `web/e2e/*.spec.ts`（全 100 本中）。
- E2E（経路）＝testid を持たないファイルについて、そのファイルを描画する画面の経路（`web/src/router.tsx`）へ遷移する spec の数。**そのファイルの行を通るかは確かめていない**（E2E のカバレッジは取っていない）。

| ファイル | Vitest | E2E（testid） | E2E（経路 ・参考） |
|---|---|---|---|
| `ComboEditor.tsx` | 4 ファイル（`ComboEditor.test.tsx` 78 ・`.conflict` 29 ・`.preSaveDuplicate` 22 ・`pages/ComboEditorPage.character` 4） | 5（`m24-04` ・`m24-12` ・`m24-13` ・`m27-02a` ・`m48-02`） | — |
| `SetplaySuggestionSection.tsx` | 2（`SetplaySuggestionSection.test.tsx` 70 ・`pages/ComboDetailPage.setupDelete` 3） | 7（`m19-01` ・`m19-02` ・`m19-03` ・`m24-05` ・`m47-03` ・`m47-04` ・`m47-05`） | — |
| `PhysicalInputProvider.tsx` | 5（`gamepadRecipeInput` 19 ・`gamepadShortcut` 22 ・`keyboardRecipeInput` 22 ・`commandMode` 23 ・`modalSuppression` 22） | 0（testid を持たない） | `App.tsx` で全体を包む。キーボード入力（`keyboard.press` / `.down`）を使う spec 12 本。`getGamepads` を差し替える spec は 0 本 |
| `customStates.ts` | 2（`customStates.test.ts` 43 ・`ComboEditorBasicFields.test.tsx` 139） | 0（testid なし） | — |
| `ComboEditorBasicFields.tsx` | 4（`ComboEditorBasicFields.test.tsx` 139 ・`ComboEditor.test.tsx` 78 ・`.conflict` 29 ・`.preSaveDuplicate` 22） | 14（`combo-crud` ・`combo-custom-states` ・`m12-03` ・`m12-06-presence` ・`m14-03b` ・`m15-01` ・`m21-05` ・`m22-04` ・`m24-12` ・`m27-02b` ・`m27-03` ・`m38-01` ・`m44-03` ・`m48-02`） | — |
| `MoveEditGrid.tsx` | 1（`MoveEditGrid.test.tsx` 14） | 0（testid なし） | `/moves/edit` へ遷移する spec 5 本（`m14-03d` ・`m14-03e` ・`m31-02-character-picker-drag` ・`m44-05` ・`moves-edit`） |
| `SetupEditorPage.tsx` | 4（`SetupEditorPage.test.tsx` 15 ・`.conflict` 17 ・`.copy` 9 ・`.preSaveDuplicate` 18） | 3（`m24-05` ・`m44-05` ・`m45-03`） | — |
| `utils.ts`（combo） | 2（`utils.test.ts` 58 ・`locales/composed-en.test.ts` 4） | 0（testid なし） | — |
| `normalize.ts`（gamepad） | 3（`normalize.test.ts` 29 ・`keyboard/judgmentParity` 8 ・`keyboard/mergeNormalized` 15） | 0（testid なし） | 同上（`getGamepads` を差し替える spec 0） |
| `useGamepadPolling.ts` | 5（`PhysicalInputProvider.tsx` と同じ 5 ファイル） | 0（testid なし） | 同上 |
| `useComboListFilters.ts` | 2（`useComboListFilters.test.tsx` 27 ・`ComboListFilters.test.tsx` 55） | 0（testid なし） | `/combos` へ遷移する spec 21 本 |
| `ComboListFilters.tsx` | 1（`ComboListFilters.test.tsx` 55） | 4（`m24-02` ・`m27-03` ・`m31-02-character-picker-drag` ・`m44-02`） | — |
| `PunishTree.tsx` | 2（`PunishTree.test.tsx` 17 ・`PunishMovePresetAlias.test.tsx` 5） | 0（testid なし） | `/punish/search` へ遷移する spec 6 本（`m18-02` ・`m18-03c` ・`m31-02-character-picker-drag` ・`m43-05` ・`m44-05` ・`m48-08`） |

- Vitest ・E2E は本調査では回していない（数えただけ）。TS のカバレッジは取っていない（確認不能。取るには `vitest --coverage` の実行と、その依存（`@vitest/coverage-*`）が入っているかの確認が要る）。

### 3.3 B-3 凍結した golden（`M33-03`）に効く関数と golden のテスト

golden のテスト（`TestGolden_*`）＝ 17 本 ／ 6 ファイル。比較先は `internal/seedgen/testdata/` の 34 ファイル（17 組の up / down）。共通の比較関数は `assertGolden`（`generate_m1702_test.go:155`）。

| テスト | ファイル | 呼ぶ生成関数 |
|---|---|---|
| `TestGolden_CommittedMigrationMatchesRegeneration` | `generate_test.go` | `Generate` |
| `TestGolden_RyuMigrationMatchesRegeneration` | 同上 | `GenerateWithHeader` |
| `TestGolden_DerivedBackfillMatchesRegeneration` | `generate_m1702_test.go` | `GenerateDerivedBackfill` |
| `TestGolden_MoveCommandsMatchesRegeneration` | 同上 | `GenerateMoveCommands` |
| `TestGolden_ManonMovesMatchesRegeneration` | `generate_m1403d_test.go` | `GenerateWithHeader` |
| `TestGolden_ManonDerivedBackfillMatchesRegeneration` | 同上 | `GenerateDerivedBackfill` |
| `TestGolden_ManonMoveCommandsMatchesRegeneration` | 同上 | `GenerateMoveCommands` |
| `TestGolden_ThirdWaveMovesMatchesRegeneration` | `generate_m1403e_test.go` | `GenerateWithHeader` |
| `TestGolden_ThirdWaveDerivedBackfillMatchesRegeneration` | 同上 | `GenerateDerivedBackfill` |
| `TestGolden_ThirdWaveMoveCommandsMatchesRegeneration` | 同上 | `GenerateMoveCommands` |
| `TestGolden_FourthWaveMovesMatchesRegeneration` | `generate_m1403f_test.go` | `GenerateWithHeader` |
| `TestGolden_FourthWaveDerivedBackfillMatchesRegeneration` | 同上 | `GenerateDerivedBackfill` |
| `TestGolden_FourthWaveMoveCommandsMatchesRegeneration` | 同上 | `GenerateMoveCommands` |
| `TestGolden_FourthWaveNumericAliasesMatchesRegeneration` | 同上 | `GenerateAliases` |
| `TestGolden_FourthWaveSRKAliasesMatchesRegeneration` | 同上 | `GenerateAliases` |
| `TestGolden_M2002NumericAliasesMatchesRegeneration` | `generate_m2002_golden_test.go` | `GenerateAliases` |
| `TestGolden_M2002SRKAliasesMatchesRegeneration` | 同上 | `GenerateAliases` |

golden のテストだけで回したときに 1 行以上通る `internal/seedgen` の prod の関数（`go test -run '^TestGolden' -cover`。パッケージ 91 関数中 57 関数・文 53.8%）:

- `csv.go`: `ReadFile` ・`Read` ・`checkHeader` ・`parseRow` ・`parseNullableInt` ・`parseBool`
- `format.go`: `includesCharacterID` ・`includesNoInputDerived` ・`resolvesDerivedWithPriority` ・`notatesTargetComboAndAerial` ・`WithFormat` ・`resolveOptions`
- `generate.go`: `Generate` ・`GenerateWithHeader` ・`validate` ・`CustomHeader` ・`defaultHeader` ・`writeCharComment` ・`charFilter` ・`writeMovesInsert` ・`writeCol` ・`writeOriginalMoveIDUpdate` ・`writeAliasInsert` ・`buildCharDown` ・`writeCodeList` ・`sqlStr` ・`intSQL` ・`boolSQL` ・`rawDataSQL`
- `generate_m1702.go`: `BackfillHeader` ・`MoveCommandsHeader` ・`GenerateDerivedBackfill` ・`buildDerivedUpdate` ・`GenerateMoveCommands` ・`writeMoveCommandsInsert` ・`buildMoveCommandsDown`
- `generate_m2002.go`: `isNoInputDerivedTarget` ・`humanizeMoveCode` ・`layerB` ・`saAnnotation` ・`GenerateAliases` ・**`resolveCharacter`（78.9%）** ・`dropCollisions` ・`lostInfo` ・`mkUnfilled` ・`presetIDSubquery` ・`writeMovementAliasInsert` ・`buildMovementAliasDown` ・`writeCharAliasInsert` ・`buildCharAliasDown` ・`nullableSQLStr` ・`AliasHeader` ・`movementHeaderLine` ・`charInFilter`
- `generate_m4305.go`: `setOf` ／ `model.go`: `isMovementSystem` ・`isRush`

golden のテストが 1 行も通らない関数（34 関数）は、`generate_m4305.go`（`GenerateAliasRewrite` 26 ほか 22 関数）・`generate_m4808.go`（`GenerateAliasDelta` ほか 6 関数）・`generate_m2802a.go`（`GenerateGameVersion` ほか 3 関数）の全部と、`generate_m2002.go` の `keepPriorCollisions` ・`filterLayer` ・`RenderAliasReport` ・`noInputDerivedTargetCount`、`generate.go` の `intStr`、`format.go` の `WithNoInputOnly`。これらは golden 以外のテスト（`generate_m4305_test.go` ・`generate_m4808_test.go` ・`generate_m2802a_test.go` 等）で通る（パッケージ全体のカバレッジ 87.9%）。

- `cmd/seedgen.run`（A-1 #10）は golden のテストからは呼ばれない（golden は `internal/seedgen` の生成関数を直接呼ぶ）。

### 3.4 B-4 `service/comboio` のテストの厚さ

| 指標 | 値 |
|---|---|
| test:prod（`-maxdepth 1`。runbook の系列の数え方＝空行と `//` 行を除く） | 892 / 1,015 ＝ **0.87**（第 8 回 0.88） |
| test:prod（全ツリー） | 1,983 / 2,095 ＝ **0.94**（第 8 回 0.94） |
| 内訳 `comboio/csvcore` | prod 1,080 ／ test 1,091 |
| テスト関数の数 | `comboio` 直下 23 ・`csvcore` 39（計 62）＋ `api/comboio` 21 |
| 名前に `RoundTrip` を含むテスト関数 | 10（`service/comboio` ・`api/comboio`） |
| パッケージのカバレッジ | `service/comboio` 81.7% ・`comboio/csvcore` 81.9% ・`api/comboio` 71.1% |
| `decodeRow` のカバレッジ | 88.6%（`csvcore/validate.go` 全体は文 234 中 189＝80.8%） |
| `import.go` のカバレッジ（文単位） | 271 文中 218＝**80.4%** |
| `import.go` の関数別（100% 未満のもの） | `ParsePreview` 86.9 ・`Commit` 81.2 ・`commitOneCombo` 70.0 ・`commitOneSetup` 74.1 ・`resolveSetupParent` 80.0 ・`isOnlySetupDuplicateError` 71.4 ・`checkDuplicate` 85.7 ・`toCreateInput` 81.8 ・`okiOptionsFromFlatFlags` 94.1 ・`toModelModifiers` 66.7 ・`resolve` 86.4 ・`rawToPtr` 50.0 ・**`validationText` 0.0** |

---

## 4. C 分ける単位の材料

### 4.1 C-1 パッケージ ・ファイルでまとめた表

| パッケージ / ファイル | 行数（HEAD） | A-1 の関数（複雑度 / 行数） |
|---|---:|---|
| `internal/service/combo/service.go` | 2,116 | `UpdateWithKeyChange` 39/240 ・`Materialize` 33/239 ・`UpdateMetadata` 36/195 ・`Create` 21/113 |
| `internal/repository/combo/repository.go` | 2,349 | `List` 25/104 |
| `internal/seedgen/generate_m2002.go` | 1,286 | `resolveCharacter` 44/219 |
| `internal/service/setplay/service.go` | 1,196 | `SuggestForCombo` 33/159 |
| `internal/repository/setup/repository.go` | 1,190 | （無し） |
| `cmd/tacpendium/main.go` | 891 | `runOnce` 31/381 |
| `cmd/tacpendium/wiring.go` | 240 | `wireServices` 4/148 |
| `internal/service/setup/service.go` | 852 | （無し） |
| `internal/api/combo/handler.go` | 695 | `List` 41/193 |
| `internal/service/comboio/csvcore/validate.go` | 554 | `decodeRow` 26/204 |
| `internal/service/comboio/import.go` | 588 | `ParsePreview` 21/106 |
| `internal/service/punishfinder/service.go` | 522 | `Scan` 37/184 |
| `cmd/seedgen/main.go` | 493 | `run` 39/158 |
| `internal/infra/datadir/migrate.go` | 498 | `populateStaging` 21/101 |
| `internal/service/config/service.go` | 464 | `Update` 33/126 |
| `internal/api/setplay/handler.go` | 213 | `GetSuggestions` 31/130 |

パッケージ単位で寄せると: `service/combo`（4 本 ・1 ファイル）／ `cmd/tacpendium`（2 本 ・2 ファイル）／ `comboio` 系（2 本。`comboio` と `comboio/csvcore` の 2 パッケージ）／ `setplay` 系（2 本。`service/setplay` と `api/setplay`）／ `combo` の api と repository（各 1 本）／ `seedgen` 系（2 本。`internal/seedgen` と `cmd/seedgen`）／ `punishfinder` ・`config` ・`infra/datadir`（各 1 本）。

### 4.2 C-2 公開 ・非公開と呼び手

| # | 関数 | 名前 | 受け手の型 | interface に載るか | prod の呼び手（定義パッケージの外） | テストの偽物（同名メソッドを定義する `_test.go`） |
|---|---|---|---|---|---|---|
| 1 | `runOnce` | 非公開 | — | — | 0（`main.go:276` の `run` から 1 か所） | — |
| 2 | `UpdateWithKeyChange` | 公開 | `*service`（非公開） | `combo.Service` | `api/combo/handler.go:500`（ルート `PUT /combos/:id`） | 1 |
| 3 | `Materialize` | 公開 | 同上 | `combo.Service` | `api/combo/materialize_handler.go:37`（`POST /combos/:id/materialize`） | 1 |
| 4 | `resolveCharacter` | 非公開 | — | — | 0（パッケージ内 5 か所＝`generate_m2002.go:512` ・`generate_m4808.go:41,42` ・`generate_m4305.go:263,264`） | — |
| 5 | `decodeRow` | 非公開 | `resolved`（非公開） | — | 0（`csvimport.go:165` の `ParseAndValidate` から 1 か所） | — |
| 6 | `UpdateMetadata` | 公開 | `*service` | `combo.Service` | `api/combo/handler.go:453`（`PATCH /combos/:id`） | 1 |
| 7 | `(*Handler).List` | 公開 | `*Handler`（公開） | — | ルート登録 `api/combo/routes.go:25`（`GET /combos`） | — |
| 8 | `Scan` | 公開 | `*service` | `punishfinder.Service` | `api/punish/handler.go:61` | 0 |
| 9 | `SuggestForCombo` | 公開 | `*service` | `setplay.Service` | `api/setplay/handler.go:156` | 1 |
| 10 | `run`（seedgen） | 非公開 | — | — | 0（`main` から） | — |
| 11 | `wireServices` | 非公開 | — | — | 0（`main.go:374` の `runOnce` から 1 か所。テスト `wiring_test.go`） | — |
| 12 | `GetSuggestions` | 公開 | `*Handler` | — | ルート登録 `api/setplay/routes.go:8` | — |
| 13 | `Update`（config） | 公開 | `*service` | `config.Service` | `api/config/handler.go:53` | 1 |
| 14 | `Create`（combo） | 公開 | `*service` | `combo.Service` | `api/combo/handler.go:56` ・`service/comboio/import.go:233` | 1 |
| 15 | `ParsePreview` | 公開 | `*service` | `comboio.Service` | `api/comboio/handler.go:116` | 1 |
| 16 | `List`（repository） | 公開 | `*repository`（非公開） | `combo.Repository` | `service/combo/service.go:559` ・`service/punishfinder/service.go:305` | 0 |
| 17 | `populateStaging` | 非公開 | — | — | 0（`migrate.go:179` の `Migrate` から 1 か所） | — |

### 4.3 C-3 番号付きの手順の印 ・装飾の区切り

数え方: 手順の印＝`^\s*// [0-9]+\. `（`observe-scale-scan.sh` の `step_markers` と同じ）。装飾の区切り＝`^\s*// -{5,}`（同 `banners`）と `^\s*// ={5,}`。補足として「`(1)` 形 ・丸数字」（`^\s*(//|{/*|*) *(\(?[0-9]+\)|①〜⑳)`）と、行内の長い罫線（`—` ・`─` ・`━` ・`═` の 4 連以上を含むコメント行）も数えた。

| ファイル | `// 1.` | `// -----` | `// =====` | `(1)` ・丸数字 | 行内の罫線 |
|---|---:|---:|---:|---:|---:|
| `internal/service/combo/service.go` | 13 | 28 | 10 | 0 | 12 |
| `internal/repository/combo/repository.go` | 0 | 32 | 0 | 0 | 0 |
| `internal/repository/setup/repository.go` | 0 | 38 | 0 | 0 | 0 |
| `internal/service/setup/service.go` | 0 | 24 | 8 | 0 | 1 |
| `internal/api/combo/handler.go` | 0 | 0 | 18 | 0 | 0 |
| `internal/seedgen/generate_m2002.go` | 0 | 0 | 0 | 1 | 7 |
| `cmd/tacpendium/main.go` | 0 | 0 | 0 | 2 | 5 |
| `internal/infra/datadir/migrate.go` | 0 | 0 | 0 | 0 | 5 |
| `internal/service/comboio/import.go` | 0 | 0 | 0 | 0 | 2 |
| `internal/service/comboio/csvcore/validate.go` | 0 | 0 | 0 | 0 | 1 |
| その他の A 群の Go ファイル（`cmd/seedgen/main.go` ・`wiring.go` ・`api/setplay/handler.go` ・`service/config` ・`punishfinder` ・`setplay`） | 0 | 0 | 0 | 0 | 0 |
| `web/src/features/combo/utils.ts` | 0 | 0 | 6 | 0 | 0 |
| `web/src/features/combo/customStates.ts` | 0 | 0 | 0 | 2 | 0 |
| `web/src/features/combo/hooks/useComboListFilters.ts` | 0 | 0 | 0 | 2 | 0 |
| `web/src/features/combo/components/ComboEditorBasicFields.tsx` | 0 | 0 | 0 | 0 | 1 |
| その他の A-3 の TS ファイル（9 本） | 0 | 0 | 0 | 0 | 0 |

関数の中に限ると（A-1 の 17 本。行範囲で切り出して数えた）:

| 関数 | `// 1.` | 区切り（`-----` ・`=====`） | 行内の罫線 |
|---|---:|---:|---:|
| `Materialize` | 5 | 0 | 3 |
| `UpdateWithKeyChange` | 4 | 0 | 2 |
| `Create`（combo） | 4 | 0 | 1 |
| `UpdateMetadata` | 0 | 0 | 1 |
| `resolveCharacter` | 0 | 0 | 6 |
| 残り 12 本 | 0 | 0 | 0 |

### 4.4 C-4 設計書の識別子の参照

数え方: `(REQ|DES|SUPP|VAL|SM|CHANGE|M)[0-9]*-[0-9]+` の出現数（`observe-scale-scan.sh` の `design_id_refs` と同じ正規表現。runbook D-5 の補正済み。`M24-08` 形 ・`CHANGE-089` 形 ・`DES-002` 形を拾う）。

ファイル単位:

| ファイル | 参照 | ファイル | 参照 |
|---|---:|---|---:|
| `repository/combo/repository.go` | 173 | `web/.../ComboEditor.tsx` | 148 |
| `service/combo/service.go` | 170 | `web/.../ComboEditorBasicFields.tsx` | 144 |
| `cmd/tacpendium/main.go` | 78 | `web/.../PhysicalInputProvider.tsx` | 56 |
| `seedgen/generate_m2002.go` | 65 | `web/src/pages/SetupEditorPage.tsx` | 51 |
| `service/setplay/service.go` | 65 | `web/.../ComboListFilters.tsx` | 45 |
| `repository/setup/repository.go` | 46 | `web/.../SetplaySuggestionSection.tsx` | 41 |
| `api/combo/handler.go` | 43 | `web/.../combo/utils.ts` | 29 |
| `service/setup/service.go` | 41 | `web/.../customStates.ts` | 28 |
| `cmd/seedgen/main.go` | 36 | `web/.../useComboListFilters.ts` | 16 |
| `cmd/tacpendium/wiring.go` | 34 | `web/.../PunishTree.tsx` | 11 |
| `comboio/csvcore/validate.go` | 32 | `web/.../useGamepadPolling.ts` | 9 |
| `service/config/service.go` | 22 | `web/.../MoveEditGrid.tsx` | 6 |
| `service/punishfinder/service.go` | 15 | `web/.../gamepad/normalize.ts` | 5 |
| `api/setplay/handler.go` | 12 | | |
| `service/comboio/import.go` | 8 | | |
| `infra/datadir/migrate.go` | 2 | | |

関数単位（A-1）: `runOnce` 53 ・`wireServices` 32 ・`decodeRow` 24 ・`Materialize` 22 ・`UpdateWithKeyChange` 16 ・`UpdateMetadata` 14 ・`resolveCharacter` 9 ・`run`（seedgen）9 ・`List`（api）8 ・`Create` 8 ・`Update`（config）6 ・`SuggestForCombo` 5 ・`GetSuggestions` 5 ・`List`（repository）4 ・`Scan` 1 ・`ParsePreview` 1 ・`populateStaging` 0。

---

## 5. D 他の作業との重なり

### 5.1 D-1 直近 30 日に変更されたもの

- **窓の制約**: クローンは shallow（境界 19 個・2026-09-26〜2026-09-28 06:37 UTC）。30 日窓（2026-09-11〜）のうち、2026-09-26 より前は確認不能。境界のコミットは親が無いため、全ファイルを「足した」ように見える。⇒ 境界のコミットは数えから除いた。確かめるには、shallow を解く取り込み（`git fetch --unshallow` 等。本リポジトリの `git-integrate-guard.sh` が許す形には無い）か、GitHub 上の履歴の参照が要る。
- 数え方: `git log --no-merges --since=<日付> --format=%h -- <file>` から境界のコミットを除いた本数。「取れた全部」＝`--since=2026-09-11`（実質 2026-09-26〜）。「境界の後」＝`--since=2026-09-28T06:38:00Z`（全境界より後＝欠けの無い窓・約 13.5 日）。

| ファイル | 取れた全部 | 境界の後 | 最後の変更（取れた範囲） |
|---|---:|---:|---|
| `cmd/tacpendium/main.go` | 5 | 5 | 2026-10-04 `M45-02` |
| `internal/repository/combo/repository.go` | 4 | 4 | 2026-10-02 `M45-03` |
| `internal/service/combo/service.go` | 4 | 3 | 2026-10-02 `M45-03` |
| `cmd/seedgen/main.go` | 3 | 2 | 2026-10-01 `M43-07` |
| `internal/seedgen/generate_m2002.go` | 3 | 2 | 2026-09-30 `M43-05` |
| `internal/service/setplay/service.go` | 3 | 3 | 2026-09-30 `M43-05` |
| `cmd/tacpendium/wiring.go` | 2 | 2 | 2026-10-01 `M45-01` |
| `internal/service/config/service.go` | 2 | 2 | 2026-10-01 `M45-01` |
| `internal/service/setup/service.go` | 2 | 2 | 2026-10-01 `M45-01` |
| `internal/api/combo/handler.go` | 1 | 1 | 2026-10-01 `M45-01` |
| `internal/repository/setup/repository.go` | 1 | 1 | 2026-10-02 `M45-03` |
| `internal/service/comboio/csvcore/validate.go` | 1 | 1 | 2026-10-02 `M45-03` |
| `internal/service/punishfinder/service.go` | 1 | 1 | 2026-10-01 `M45-01` |
| `internal/api/setplay/handler.go` | 0 | 0 | 確認不能（境界より前） |
| `internal/infra/datadir/migrate.go` | 0 | 0 | 確認不能（境界より前） |
| `internal/service/comboio/import.go` | 0 | 0 | 確認不能（境界より前） |
| `web/.../ComboEditor.tsx` | 1 | 1 | 2026-10-04 `M45-04` |
| `web/.../SetplaySuggestionSection.tsx` | 2 | 2 | 2026-09-28 `M47-05` |
| `web/src/pages/SetupEditorPage.tsx` | 2 | 2 | 2026-10-02 `M45-03` |
| `web/.../PunishTree.tsx` | 1 | 0 | 2026-09-27 `M48-08` |
| 他の A-3 の TS 9 本 | 0 | 0 | 確認不能（境界より前） |

### 5.2 D-2 seedgen の波が触るファイルと、`character_data/` ・マイグレの関係

- A 群のうち seedgen 系は 2 本＝`internal/seedgen/generate_m2002.go`（`resolveCharacter` 44/219）と `cmd/seedgen/main.go`（`run` 39/158）。
- `internal/seedgen` は `character_data/*.csv` を読んで seed SQL を作る（`model.go:1` のパッケージ注記）。`cmd/seedgen` がその CLI。
- **golden のテスト 17 本は、入力に現役の `character_data/*.csv` を読む**（例＝`generate_test.go:208` の `ReadFile(filepath.Join(root, "character_data", code+".csv"), next)`。`generate_m1702_test.go:109` ・`generate_m1403d_test.go:27` ・`generate_m1403e_test.go:26` ・`generate_m1403f_test.go:55` ・`generate_m2002_golden_test.go:50` も同形）。比較先だけが `internal/seedgen/testdata/` に凍結されている。`generate_m4808_test.go:29` は `character_data/*.csv` を glob で全部読む。
- `assertGolden`（`generate_m1702_test.go:155`）の注記は、不一致のとき「CSV 正本と変換規則のどちらが変わったかを特定してから `TACPENDIUM_UPDATE_GOLDEN=1` で更新すること」と書く。
- 取れた範囲（2026-09-26〜）の変更数: `character_data/` 2 ・`internal/seedgen/` 11 ・`cmd/seedgen/` 3 ・`migrations/` 3。`character_data/` と seedgen を同じコミットで変えたもの 1。
- `cmd/seedgen` は `M43-07` で「固定済みのマイグレへ書かない」形になっている（コミット `0927d90`「cmd/seedgen は固定済みのマイグレへ書かず…」）。`migrations/` の `.up.sql` は 14 本（最新 `000014_data_preset_aliases_tc_aerial_and_kimberly_derivations`）。
- 10/13 の追従が触るものは、`phase5-overview.md:151` と `D-1101`（`parallel-board.md:597`）が `character_data/` ・seedgen ・マイグレと書く。追従のサブの指示書はまだ無い（`D-1101`＝アップデートの後に書く）。⇒ 追従が触る具体的なファイルは確認不能。

### 5.3 D-3 TS の波のファイルが持つ色

数え方: 色のトークン（`bg-` ・`text-` ・`border-` ・`ring-` ・`outline-` ・`divide-` ・`fill-` ・`stroke-` ・`from-` ・`to-` ・`via-` ・`placeholder-` ・`decoration-` ・`accent-` ・`caret-` ・`shadow-` の後ろが Tailwind の色名 ・`white` ・`black` ・shadcn の意味色（`primary` ・`muted` ・`destructive` ・`foreground` 等））の出現数。`text-sm` のような大きさは数えない。

| ファイル | `bg-` | `text-` | その他 | 計 | `dark:` | `className=` |
|---|---:|---:|---:|---:|---:|---:|
| `SetplaySuggestionSection.tsx` | 21 | 68 | 24 | **113** | 0 | 105 |
| `PunishTree.tsx` | 14 | 37 | 21 | **72** | 0 | 65 |
| `ComboListFilters.tsx` | 11 | 15 | 13 | 39 | 0 | 28 |
| `ComboEditor.tsx` | 13 | 10 | 5 | 28 | 0 | 22 |
| `SetupEditorPage.tsx` | 5 | 12 | 3 | 20 | 0 | 18 |
| `ComboEditorBasicFields.tsx` | 6 | 11 | 0 | 17 | 0 | 40 |
| `MoveEditGrid.tsx` | 3 | 3 | 0 | 6 | 0 | 30 |
| `PhysicalInputProvider.tsx` ・`customStates.ts` ・`utils.ts` ・`normalize.ts` ・`useGamepadPolling.ts` ・`useComboListFilters.ts` | 0 | 0 | 0 | 0 | 0 | 0 |

- `web/src` の prod 全体の色のトークンは 2,045。行数（色を含む行）の順で全 prod の 1 位が `SetplaySuggestionSection.tsx`（73 行）、2 位が `PunishTree.tsx`（47 行）。A-3 の 13 本で `dark:` を持つものは 0。

---

## 6. 想定外の発見 ・矛盾の事実

1. **golden の入力は凍結されていない。** 比較先（`testdata/`）は `M33-03` で凍結されたが、入力は現役の `character_data/*.csv` である（§5.2）。⇒ `character_data/` の CSV を変えると、変換規則（`resolveCharacter` 等）を変えなくても golden のテストが赤になりうる。
2. **`cmd/seedgen.run` のカバレッジは 0.0%**（`cmd/seedgen` パッケージ 5.5%）。`main_test.go` の 2 本は `run` を呼ばない。A-1 の 17 本で唯一テストが通らない関数である。
3. **`wireServices` が 100 行超の新顔になった。** `M45-01` で `runOnce` から配線を移した結果、`runOnce` は −73 行だが、100 行超の本数は 16 → 17 に増えた。`wireServices` の複雑度は 4。
4. **`resolveCharacter` は第 8 回の後も伸びている**（40/199 → 44/219）。`79ef198..HEAD` で `generate_m2002.go` を変えたコミットは `M43-05` の 2 本（`86ce4b7`「ターゲットコンボの ~/(TC) 表記と空中の技…」・`9fecca4` 注記）。同じ範囲で `cmd/seedgen/main.go`（`run` 36/148 → 39/158）を変えたのは `M43-07` の 2 本（`0927d90` ・`de8241f`）。
5. **runbook D-7 の誤検出は今も出る。** §2-3 の素の awk は 18 本を返し、差の 1 本は `internal/aliascollision/table_gen.go`（269 行）。
6. **`scc` 3.7.0 の CSV の `$3`（Filename）は basename だけ**であり、パスの条件（`/e2e/` の除外）は `$2`（Provider 列＝フルパス）で効かせる必要がある。runbook B-1 は「`$2=Path`」と書き、D-8 はヘッダを `Language,Provider,Filename,…` と書く。中身は D-8 のとおりで、`$2` がフルパスであった。
7. **材料の「1,000 行超の Go のファイル 5 本」と表（6 行）の関係**: 表の 6 行目 `main.go` は第 8 回 988 行で 1,000 未満である。今は 891 行。
8. **`M52-overview` §2 #4 の範囲の目安（複雑度 30 超 ・150 行超）と、本指示書 A-1 の数える条件（30 超 または 100 行超）は違う。** 前者は「かつ」「または」が書かれていない。読み方で 9 本 ／ 12 本になる（§2.1 の表）。
9. `UpdateWithKeyChange` は第 8 回の後に +13 行 ・複雑度 +1（`M45-03`「キーが変わる更新（PUT）でも…」2026-10-02）。A-1 の中で関数のカバレッジが最も低い（57.5%）。
10. `research_plan.md` の技術スタック前提は「Go 1.26.2+」、`AGENTS.md` §2 は「1.26.4 以上」、`go.mod` は `go 1.26.4` ・`toolchain go1.26.8`（本調査の範囲外の事実として記録だけする）。

---

## 7. 要決定事項（開発者 ・設計卓が決めること。推奨は書かない）

1. **Go の範囲の目安の読み方。** `M52-overview` §2 #4「複雑度 30 超 ・150 行超」は「かつ」（9 本）か「または」（12 本）か。指示書 A-1 の条件（17 本）とどう対応させるか。
2. **`wireServices`（複雑度 4 ・148 行・配線だけの関数）を分割の対象に入れるか。**
3. **`cmd/seedgen.run`（カバレッジ 0.0%）を分ける前に、どのテストで振る舞いを固定するか。** seedgen の波は 10/13 の追従の後と決まっている（`D-1104`）。
4. **golden のテストが現役の `character_data/*.csv` を読むこと（§6-1）を、seedgen の波 ・10/13 の追従の順序の前提としてどう扱うか。**
5. **`UpdateWithKeyChange`（カバレッジ 57.5%）の安全網を、波 0（`comboio`）と同じ扱いで先に厚くするか。**
6. **TS の範囲。** A-3 の 13 本のうち、Lines だけで入るもの（`PunishTree.tsx`）・Complexity だけで入る hooks ・純粋関数（`customStates.ts` ・`utils.ts` ・`normalize.ts` ・`useGamepadPolling.ts` ・`useComboListFilters.ts`）を TS の波に含めるか。材料は「3〜5 本」と書いている。
7. **TS の波の安全網の数え方。** TS の行カバレッジ ・E2E が各ファイルの行を通るかは本調査で取っていない（§3.2）。取るかどうか。
8. **D-1 の欠け（2026-09-11〜09-26）を埋めるか。** 埋めるには shallow を解く取り込みか、GitHub 上の履歴の参照が要る（どちらも本調査の権限の外）。
9. **runbook への反映**（D-7 の誤検出が続いていること ・`scc` の `$3` が basename であること）を、観測の次回へ回すか（本調査では runbook を変更していない）。

---

*以上、M52-RESEARCH-01 調査レポート。配置 `docs/progress/M52-RESEARCH-01-report.md`。基準 commit `90765f7`。*
