# M52-13 完了報告——Go の波 8：`config` の `(*service).Update` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-13-split-service-config-update.md` v1.0.0 |
| ブランチ | `claude/m52-13`（着手基点 `010d439`。detached HEAD から開発者の許可を得て名前を付けた＝remote-ops §6.1.1） |
| コミット | 段 0 `4418cf5`（テストだけ）／ 段 1 `586978c`（prod だけ） |
| 作成 | 製造担当 Claude（`/ipf M52-13`）/ 2026-11-04 |

## 1. 要約

- `Update` を手順ごとに 4 つの非公開の関数へ分けた。複雑度 / 行数は **33 / 126 → 7 / 40**。分けた先の最大は `applyUpdateRequest` の 17 / 44 で、どの関数も「複雑度 30 超 または 150 行超」には当たらない。
- 段 0 の golden（39 ケース）は**分ける前の実装で作り**、段 1 の後も**書き換えずに差 0**。`Update` の関数のカバレッジは 83.3% → 100%。
- 公開の関数は前後で同じ（`go doc -all` の差 0）。識別子の多重集合は**段 1 の前後で差 0**。
- 呼ぶ順の入れ替えを 4 通り試し、4 通りとも golden が赤になった（素通りなし）。破壊確認の 2 本も赤になった。
- 段 0 で固定した怪しい振る舞い: なし（§7 に、気づいたことを 2 件書いた）。

## 1.1 Plan の承認（§9.4 の 1 点・開発者の回答の引用）

> 問い: 「M52-13 §9.4-1: Update から切り出す関数の置き場はどちらにしますか。」
> 開発者の 1 度目の回答: 「過去のマイルストーンではなく、将来的なことを考えて、どちらがベストか評価して教えてください。それを見て判断します」
> 将来を見据えた評価（項目が増えたとき・読みやすさ・`SetPasswordHash` との共有・後で移すときの費用・このサブの検証）を示したうえでの 2 度目の回答: 「**(b) service.go の中で切り出す (Recommended)**」

⇒ 切り出した関数はすべて `internal/service/config/service.go` の中に置いた。将来 `update.go` を切り出す目安（`UpdateRequest` に新しいセクションが足されたとき、またはファイルが 800 行を超えたとき）は、設計伝達レポートへ渡す（§8）。

## 2. §3.3 着手前の確認の結果

| # | 項目 | 結果 |
|---|---|---|
| 1 | ブランチ ・`check-code-doc-refs.sh` | `claude/m52-13` ／ EXIT=0（指す先の無い参照は `CHANGE-008` の 2 件だけ＝ベースラインどおり） |
| 2 | 今の数（gocyclo v0.6.0 は scratchpad へ入れた。リポジトリの依存には足していない。数え方は `M52-RESEARCH-01` §1.2 と同じ） | `Update` は `service.go:172` で複雑度 **33** ／ **126 行** ／ 関数のカバレッジ **83.3%** ／ パッケージ 87.2% ／ `service.go` 460 行。RESEARCH（173 行目 ・33 / 126 ・パッケージ 87.5%）から関数の数は変わっていない。開始行が 1 行ずれたのは `M52-10` が `validPortEnv` の godoc を 1 行に縮めたため。**`M52-10` が変えたのは `configForPersistence` の側で、`Update` の本体ではない。** `M49-02` は `Config.UpdateCheck` を足したが、`UpdateRequest` には足していない。⇒ `Update` は `[update_check]` を素通しで書き戻すだけである（golden の `config.toml` のバイトに `[update_check]` が出る） |
| 3 | 通っていない分岐 | §3.2 の処遇の表（9 ブロック） |
| 4 | golden の入力 | §3.1 |
| 5 | 切れ目 | §5.1 |
| 6 | `--dump` の前の出力 | 814 行（§5.6） |
| 7 | 段 (ii) の基準値 | `make test-go-debug` → `EXIT=0` ・`--- FAIL` 0 件 ・`ok` 73 パッケージ（基点 `010d439`） |

## 3. 段 0——安全網（prod は触らずにコミット `4418cf5`）

### 3.1 足したテスト（期待値は基点の実装で作った）

**`internal/service/config/update_golden_test.go`**（新規）＋ **`testdata/update_golden.json`**（新規・3,202 行）。テスト名は **`TestConfigUpdateGolden`**。形は `setplay` の `TestSuggestForComboGolden` に倣った（`TACPENDIUM_UPDATE_GOLDEN=1` で書き直し、差はケースごとに出す）。ケースの名前と入力の形は推測で置いた（§9.2）。

- **1 ケースが持つ入力**: 実行時の cfg ／ 着手前の `config.toml`（無し・正しい中身・壊れた TOML・パスがディレクトリ・親ディレクトリが無い）／ 環境変数 3 つ（値あり・空・空白・ポートとして不正・未設定。未設定は `t.Setenv` の後に `os.Unsetenv`）／ 実在検査のスタブ（nil・存在する・存在しない・誤り）／ 切り替え時の再計算のスタブ（nil・成功・誤り）／ resolver（固定 IP・失敗）／ 要求
- **1 ケースが記録する出力**: 返り値の全部（設定・LAN の情報・課題の列と順・再起動の要否・誤りの文言）／ 書き戻した `config.toml` の**バイト** ／ `.tmp` の残り ／ 更新後のメモリ上の設定（`Get` ・`Security` ・`DefaultPresetID`）／ 実在検査と再計算の**呼ぶ順** ／ **再計算が呼ばれた時点の `config.toml` の中身**（書き戻しの後に呼ぶことを固める）／ `Update` が出したログ。一時ディレクトリのパスは `<dir>` に置き換えた
- **39 ケースの内訳**: 何も変えない 2 ／ 項目ごと 9（mode・port・lan の URL・resolver の失敗の WARN・database.path・logging の全項目・logging.file だけ・ローテーションだけ・既定のキャラ）／ 全セクションを一度に 1 ／ 入場ゲート 5 ／ 既定プリセットの切り替え 8 ／ **課題が重なる 3** ／ 環境変数の上書き中 8 ／ 書き戻しの失敗 3
- **重なる入力（`M52-overview` §4-10）**: `overlap-every-stage` は値域の課題 6 件・プリセットの不在・パスワードの課題が 1 本の issues に積まれる。`defaults.presetId` が値域と不在の **2 行で重なる**（並びは `server.mode` → `server.port` → `defaults.characterId` → `defaults.presetId` → `database.path` → `logging.file` → `defaults.presetId` → `security.passwordEnabled`）。`overlap-preset-missing-and-password` と `overlap-range-and-password-no-exists-func` は、段の組み合わせを変えたもの

### 3.2 通っていない分岐の処遇の表（基点の coverprofile で `Update` の範囲〔172〜298 行〕のうち count=0 のブロック、全 9 個）

| # | ブロック（基点の行） | 中身 | 処遇 | 守るケース |
|---|---|---|---|---|
| 1 | 196–198 | `Logging.File` の上書き | **足した** | `logging-all-fields` ・`logging-file-only-restart` |
| 2 | 199–201 | `Logging.MaxSizeMB` の上書き | **足した** | `logging-all-fields` ・`logging-rotation-only-no-restart` |
| 3 | 202–204 | `Logging.MaxBackups` の上書き | **足した** | 同上 |
| 4 | 205–207 | `Logging.MaxAgeDays` の上書き | **足した** | 同上 |
| 5 | 232–234 | 実在検査の誤り | **足した** | `preset-switch-exists-error` |
| 6 | 235–240 | プリセットが存在しない課題 | **足した** | `preset-switch-missing` ・`overlap-*` |
| 7 | 273–275 | `configForPersistence` の誤り | **足した** | `env-set-broken-file-decode-error`（decode）・`env-set-path-is-dir-read-error`（read） |
| 8 | 278–280 | `Save` の誤り | **足した** | `save-fails-path-is-dir`（rename）・`save-fails-no-parent`（create tmp） |
| 9 | 291–293 | 再計算の誤り | **足した** | `preset-switch-callback-error-after-persist` |

「到達できない」「足すほどでない」は 0 件。段 0 の後、`Update` の関数のカバレッジは **100.0%**（golden だけで回しても 100.0%）。

### 3.3 段 0 の 3 回（基点の実装・`4418cf5`）

```
run1 EXIT=0 FAIL=0
ok  	github.com/plexiblinp/tacpendium/internal/service/config	0.243s
run2 EXIT=0 FAIL=0
ok  	github.com/plexiblinp/tacpendium/internal/service/config	0.212s
run3 EXIT=0 FAIL=0
ok  	github.com/plexiblinp/tacpendium/internal/service/config	0.177s
```

### 3.4 呼ぶ順の入れ替え（段 1 の前・`M-263`）

基点の `service.go` を scratchpad へ控え、1 通りずつ書き換えて golden を回し、`cp` で戻した。

| # | 入れ替え | 結果（golden と違ったケース） |
|---|---|---|
| T1 | プリセットの実在検査をパスワードの検査の後へ | **赤** `overlap-every-stage` ・`overlap-preset-missing-and-password` |
| T2 | メモリ上の cfg の更新を書き戻しの前へ | **赤** 書き戻しが失敗する 4 ケース（メモリ上の設定が変わる） |
| T3 | 再計算を書き戻しの前へ | **赤** 7 ケース（再計算の時点のファイル・書き戻しが失敗したときの呼ぶ順） |
| T4 | 再起動の要否をメモリ上の更新の後で求める | **赤** 6 ケース（`restartRequired` が false になる） |

```
T1 EXIT=1 違うケース: ケース "overlap-every-stage" ケース "overlap-preset-missing-and-password"
T2 EXIT=1 違うケース: ケース "env-set-broken-file-decode-error" ケース "env-set-path-is-dir-read-error" ケース "save-fails-path-is-dir" ケース "save-fails-no-parent"
T3 EXIT=1 違うケース: ケース "all-sections-at-once" ケース "preset-switch-exists-callback-ok" ケース "preset-switch-no-exists-func" ケース "preset-switch-callback-error-after-persist" ケース "env-set-preset-switch-callback-sees-file" ケース "save-fails-path-is-dir" ケース "save-fails-no-parent"
T4 EXIT=1 違うケース: ケース "server-mode-lan-restart" ケース "database-path-restart" ケース "logging-all-fields" ケース "logging-file-only-restart" ケース "all-sections-at-once" ケース "env-all-set-existing-file"
restored
```

戻した後の `git status --short` は空（`cmp` でも基点と一致）。⇒ 素通りした入れ替えが無かったので、入力は足していない。

## 4. 破壊確認（§4.4。段 1 の後・1 か所ずつ。scratchpad へ控えて `cp` で戻した）

| # | 壊したもの | 結果 |
|---|---|---|
| B1 | **呼ぶ順の入れ替え**: `collectUpdateIssues` の中で、プリセットの実在検査をパスワードの検査の後へ移した | **赤** |
| B2 | **切り出した関数の中の分岐**: `updateRequiresRestart` から `logging.file` の項を落とした | **赤**（`RestartRequired` が true から false へ。**既存の 17 本はこの項を見ておらず、赤にしたのは golden だけ**） |

```
B1 EXIT=1
--- FAIL: TestConfigUpdateGolden (0.09s)
    update_golden_test.go:430: ケース "overlap-every-stage" が golden と違う:
    update_golden_test.go:430: ケース "overlap-preset-missing-and-password" が golden と違う:
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/config	0.231s
B2 EXIT=1
--- FAIL: TestConfigUpdateGolden (0.04s)
    update_golden_test.go:430: ケース "logging-all-fields" が golden と違う:
    update_golden_test.go:430: ケース "logging-file-only-restart" が golden と違う:
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/config	0.142s
restored
(status end)
```

戻した後の `git status --short` は空（上の `(status end)` の前に何も出ていない）。

## 5. 段 1——分割（`586978c`）と §4.3 の前後の比較

### 5.1 切れ目（名前と形は推測で置いた＝§9.2）

| 関数 | 受け取るもの → 返すもの | 中身 |
|---|---|---|
| `applyUpdateRequest(next *appconfig.Config, req UpdateRequest)` | 部分の上書き（返り値なし） | nil でない項目だけを上書きする。並び（Server → Database → Logging → Security → Defaults）は変えていない |
| `(s *service) collectUpdateIssues(req, next) ([]ValidationIssue, error)` | 課題の列 ／ 実在検査の誤り | `validateConfig` → プリセットの実在 → パスワードの順。誤りの文言は逐語で同じ |
| `(s *service) updateRequiresRestart(next) bool` | 3 条件の OR | mode ・database.path ・logging.file |
| `(s *service) persistUpdate(next) error` | 書き戻しまで | `configForPersistence` → `appconfig.Save`（誤りは包まずに返す＝前と同じ） |

- `Update` に残したもの: ロック ・`next` のコピー ・誤り / 課題の早期の返し ・`presetSwitched` ・`restart` ・書き戻し ・`*s.cfg = next` ・再計算 ・返り値。誤りのときの返り値（`nil, NetworkInfo{}, nil, false, err`）は前と同じ。
- 既存のコメント（M20-05 §4.3-1 ・M22-01 §4.1-3 ・`CO-012` ・M20-05 §4.2-3 ほか）は**消さずに一緒に移した**。新しい godoc 4 本には識別子を書いていない（§4-8）。
- `SetPasswordHash` は範囲外なので触っていない（`persistUpdate` とは共有させていない）。

### 5.2 §4.3 の表

| # | 見るもの | 結果 |
|---|---|---|
| 1 | `go test -count=1 ./...` ・debug タグ ・E2E の全数 ・凍結した golden | 緑（§6）。golden は段 1 の後も書き換えずに差 0（§5.3） |
| 2 | 公開の関数の名前と型 | `go doc -all ./internal/service/config` の前後の `diff` が EXIT=0（差 0） |
| 3 | 移したコードを指す注記（4 系統） | §5.4。直したものは 0 件 |
| 4 | 複雑度 ・行数 | §5.5 |
| 5 | トランザクション | **該当なし**（`Update` は DB を持たない。プリセットの実在検査は関数の注入で、トランザクションを開かない） |
| 6 | 守られていない分岐 | 段 0 の前に 9 ブロック → 段 0 で 9 ブロックとも守った（§3.2）。分割で新しく到達できるようになった分岐は無い |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0 **かつ**、段 1 の前後で `--dump` の差 0（§5.6） |
| 10 | 出力全体の golden | 前後の差 0 |

### 5.3 段 1 の後の 3 回（段 0 のテストは書き換えていない）

```
run1 EXIT=0 FAIL=0
ok  	github.com/plexiblinp/tacpendium/internal/service/config	0.254s
run2 EXIT=0 FAIL=0
ok  	github.com/plexiblinp/tacpendium/internal/service/config	0.184s
run3 EXIT=0 FAIL=0
ok  	github.com/plexiblinp/tacpendium/internal/service/config	0.212s
```

段 1 のコミット `586978c` は `internal/service/config/service.go` だけを変えている（テストと `testdata/` は段 0 のまま）。

### 5.4 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 結果 |
|---|---|---|
| (1) 旧位置 `service/config/service.go:<行>` | `grep -rnE "service/config/service\.go:[0-9]+\|config/service\.go:[0-9]+" --include='*.go' --include='*.ts' --include='*.tsx' --include='*.md' --include='*.sh' . \| grep -v "^./docs/progress/\|^./docs/handover/archive\|/phase[0-9]/"`（歴史記録として外した範囲＝`docs/progress/` の全部 ・`docs/handover/archive/` ・パスに `/phase<N>/` を含むもの。レビュー 低-2 を受けて逐語で書いた。外した側には `docs/handover/design-reports/phase3/` の 3 ファイル ・`docs/instructions/phase3/M22-06-connection-qr-code.md` ・`docs/handover/archive/followup-backlog-M22.md` がある。どれも歴史記録で直さない） | 3 件。指示書 §1.1（本サブの指示書そのもの）と、`docs/audits/20260804-resource-exhaustion-audit.md` の 2 件（`M24-09b` 以前にあった `writeAtomic` の行＝歴史記録）。**`Update` の今の位置を指すものは 0 件** |
| (2) 前提の語（部分更新・再起動の検知・書き戻し・`presetSwitched`・`configForPersistence`） | `internal/` ・`cmd/` の prod の `.go` | `service/config` の外で `Update` の中身を指すものは 0 件 |
| (3) 素のファイル名 `service.go` の前後に、移した関数名か手順の語がある行 | 同上 | 0 件 |
| (4) `docs/design/` の `service/config/service.go` | `grep -rn "service/config/service\.go" docs/design` | **0 件**（SUPP-001 には `internal/service/config` というパッケージ名の言及だけがあり、ファイル名は出てこない） |

### 5.5 複雑度 ・行数 ・関数のカバレッジ（前 → 後）

| 関数 | 前（`010d439`） | 後（`586978c`） |
|---|---|---|
| `Update` | 33 / 126 ・83.3%（`:172`） | **7 / 40** ・100.0%（`:172`） |
| `applyUpdateRequest` | — | 17 / 44 ・100.0%（`:215`） |
| `collectUpdateIssues` | — | 9 / 36 ・100.0%（`:263`） |
| `updateRequiresRestart` | — | 3 / 6 ・100.0%（`:302`） |
| `persistUpdate` | — | 2 / 11 ・100.0%（`:311`） |
| パッケージ全体 | 87.2% | 98.5%（段 0 の後は 98.4%） |
| `service.go` の行数 | 460 | 484 |

複雑度は gocyclo v0.6.0 の実測値。行数は `func` の行から最初の `^}` までの差（RESEARCH と同じ定義）。

### 5.6 識別子の多重集合（`check-code-doc-refs.sh --dump`）

- 段 0 の前（基点）は 814 行。
- **段 1 の前後**（段 0 のツリーの `service.go` を一時的に戻して取った `--dump` と、段 1 の後の `--dump`）: `diff` が **EXIT=0（差 0）**
- **基点 → 段 1 の後の差は 2 行で、どちらも段 0 で足したテストのコメント由来（意図した差）**:

```
299c299
< E	E-859	2
---
> E	E-859	3
715a716
> SUB	M52-13	2
```

`E-859` は `update_golden_test.go:266`（未設定を作る `os.Unsetenv` の出典）、`M52-13` は `:18` と `:384`（golden の出典の注記）。

## 6. テスト（段 (ii)）

段 1 の後（`586978c`）。出力は scratchpad へ全量を落とし、終了コードはパイプを挟まずに取った。

```bash
(cd web && pnpm install --frozen-lockfile > $S/pnpm-install.txt 2>&1; echo "pnpm-install EXIT=$?")
make test-go-debug > $S/go.txt 2>&1; echo "go-debug EXIT=$?"
echo "go FAIL=$(grep -cE '^--- FAIL' $S/go.txt) ok=$(grep -c '^ok' $S/go.txt)"
go vet ./... > $S/vet.txt 2>&1; echo "vet EXIT=$?"
make test-web > $S/web.txt 2>&1; echo "web EXIT=$?"
make e2e > $S/e2e.txt 2>&1; echo "e2e EXIT=$?"
echo "e2e ✘ lines=$(grep -c '✘' $S/e2e.txt)"
```

```
pnpm-install EXIT=0
go-debug EXIT=0
go FAIL=0 ok=73
vet EXIT=0
web EXIT=0
 Test Files  290 passed (290)
      Tests  3930 passed (3930)
e2e EXIT=0
  509 passed (10.6m)
e2e ✘ lines=0
```

- Go は基準値（基点 `010d439`: `EXIT=0` ・FAIL 0 ・ok 73）と同じ。`!debug` のファイルは触っていない。
- E2E は全数を回した（`internal/service/` に触れている。設定画面とウィザードが通る）。

常設の検査（`check-artifact-integrity.sh` を 1 本目に。リリース系の 5 本は除いた）:

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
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
check-progress-log-index EXIT=1
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
```

`check-progress-log-index` の赤は、この時点で `progress-log.md` に `M52-13` の索引行がまだ無いためである（完了報告を作った瞬間に成立する）。Phase D で索引行を足した後に回し直した結果は §10.3 にある。

## 7. 判断したこと ・推測で進めた点

1. **切り出す関数・ケースの名前と形は推測で置いた**（§9.2）。`collectUpdateIssues` は誤りと課題を分けて返す形にした（`Update` の 2 つの早期の返しをそのまま保つため）。
2. **再計算が誤りを返したとき**（`preset-switch-callback-error-after-persist`）は、`config.toml` もメモリ上の設定も**変わったまま**誤りを返す。これは既存のコメント（M20-05 §4.4-2「失敗は握り潰さない…設定の書き込み自体は成功している」）に書かれた意図どおりなので、怪しい振る舞いには数えず、golden で固定した。
3. **既存の 17 本は `logging.file` による再起動の判定を見ていなかった**（B2 を赤にしたのは golden だけ）。直していない（範囲外で、golden が守る）。
4. **golden は、依存と OS が返す誤りの文言をそのまま凍結している**（レビュー 中-1 を受けて書き直した）。該当は 4 ケース: `env-set-broken-file-decode-error`（BurntSushi/toml の decoder の文言 `toml: line 2: expected '.' or ']' to end table name, but got '\n' instead`）／ `env-set-path-is-dir-read-error`（`is a directory`）／ `save-fails-no-parent`（`no such file or directory`）／ `save-fails-path-is-dir`（Linux の rename の `file exists`）。どれも本パッケージが包む前の文言である。⇒ **`go.mod` の toml の版上げや Go の版上げで、本パッケージの振る舞いが変わらなくても赤になりうる。** CI も Linux なので、そのまま凍結した。常設の golden の行の原稿では、「赤になるサブ」の列にこのことを書く（§8）。
5. **再計算を「メモリ上の設定を更新した後に」呼ぶ順を守っているのは、事実上 `preset-switch-callback-error-after-persist` の 1 ケースだけである**（レビュー 低-3）。再計算はロックを握ったまま呼ばれ、メモリ上の設定を読めない。そのため、成功の経路では順を入れ替えても差が出ない（仕様どおり）。**このケースを消すと、この順は守られなくなる。**

## 8. 設計伝達レポートへ渡すもの（§7.4）

設計伝達レポート `docs/handover/design-reports/20261104-m52-13-design-exceptions.md` に書いた。§1-1 前後の数 ／ §1-2 golden の差 0 と識別子の多重集合の差 ／ §1-3 常設の golden の表の行の原稿（「赤になるサブ」に toml と Go の版上げを入れた＝レビュー 中-1）／ §1-4 怪しい振る舞い「なし」／ §1-5 設計書の `<pkg>/<file>.go` の行「0 件」／ §3-1 `update.go` を切り出す目安。

## 9. ■ 併せて更新が要るもの

- CHANGE 番号の消費: なし
- マイグレの連番の消費: なし
- 版を上げた文書: なし
- `M52-overview` §6 の常設の golden の表への 1 行: **設計卓が受理の手番で足す**（原稿は設計伝達レポート §1）
- docs-map ・code-facts: 再生成しない（`D-979`）
- 実施の状態（索引行・設計伝達レポート）: §10.3 に書いた

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

fresh な general-purpose のサブエージェントで実施した（fork は使っていない）。報告書は `docs/progress/m52-13-review.md`。**高 0 ・中 1 ・低 3 ＝ 全 4 件。** 重大（チェックリスト §6）は 0 件。最重要ゲートの 4 点は、レビュアーが自分で回して確かめた（段 0 のツリーで golden を作り直すと `cmp` が一致する ・自分で選んだ入れ替え 3 通りも赤 ・`go doc` の差 0 ・`service.go` の識別子の差 0）。

### 10.2 Phase C（取り込み・自動トリアージ）

| 指摘 | 採否 | 対応 |
|---|---|---|
| 中-1 golden が依存と OS の誤りの文言を凍結している | 採用 | §7-4 を書き直した。設計伝達レポート §1-3 の「赤になるサブ」に書いた |
| 低-1 `os.Setenv` ・`os.Unsetenv` の誤りを捨てている | 採用 | `t.Fatalf` で検査するようにした（期待値と入力は不変。golden は書き直さずに緑） |
| 低-2 §5.4 (1) の除外の範囲 | 採用 | コマンドと範囲を逐語で書いた |
| 低-3 再計算の順を守るのが 1 ケースだけ | 採用 | §7-5 に書いた |

- 「高」の不採用は 0 件（エスカレーションなし）。再レビューの往復は 0 回。取り込みは `6df94dd`。採否の記録はレビュー報告書の末尾（「取り込み結果（自動トリアージ）」）にもある。
- 取り込みでテストのソースを変えたので、段 (ii) を回し直した（結果を下に貼る。§6 の記録はこれに差し替える）。

取り込みの後（`6df94dd`）の 3 回（`internal/service/config/`）:

```
ok  	github.com/plexiblinp/tacpendium/internal/service/config	0.174s
ok  	github.com/plexiblinp/tacpendium/internal/service/config	0.203s
ok  	github.com/plexiblinp/tacpendium/internal/service/config	0.201s
```

`--dump` は段 1 の後と差 0（`diff` EXIT=0）。段 (ii)（取り込みの後・§6 と同じコマンド）:

```
go-debug EXIT=0
go FAIL=0 ok=73
vet EXIT=0
web EXIT=0
 Test Files  290 passed (290)
      Tests  3930 passed (3930)
e2e EXIT=0
  509 passed (10.5m)
e2e ✘ lines=0
```

### 10.3 Phase D（記録）と常設の検査

- `docs/progress/progress-log.md` の末尾へ `M52-13` の索引行を追記した。
- 設計伝達レポートを作成した（`aa9b263`。push 済み）。
- 完了報告・レビュー報告・設計伝達レポートを `check-md-emphasis.sh` へ渡した（結果は下に貼る）。
- 完了報告を書き終えた後に回し直した、報告を入力に取る検査の結果は下のとおり。

`git diff --stat 010d439`（新規のファイルに deletions が無いことを確かめた。deletions 30 はすべて `service.go`＝分割そのもの）:

```
 .../20261104-m52-13-design-exceptions.md           |  101 +
 docs/progress/M52-13-completion-report.md          |  332 ++
 docs/progress/m52-13-review.md                     |   99 +
 docs/progress/progress-log.md                      |    5 +
 internal/service/config/service.go                 |   84 +-
 .../service/config/testdata/update_golden.json     | 3202 ++++++++++++++++++++
 internal/service/config/update_golden_test.go      |  438 +++
 7 files changed, 4231 insertions(+), 30 deletions(-)
```

（完了報告の行数は、この節を書く前の値である。）

報告を書き終えた後の検査:

```
check-md-emphasis EXIT=0   （完了報告 ・レビュー報告 ・設計伝達レポートの 3 本。検出 0 行）
check-artifact-integrity EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-stop-discipline EXIT=0
check-doc-refs EXIT=0
```

- 停止規律: 往復の上限には達していない。未解消の項目は 0 件なので、§J 行の原稿は無い。
