# M52-04 完了報告——波の後の是正 1：`service/combo` のエラーの経路（PUT の読み直し ・`Materialize` の Rollback）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-04-combo-error-path-fixes.md`（v1.0.0） |
| チェックリスト | `docs/instructions/reviews/M52-04-review-checklist.md` |
| 着手基点 | `a2848c6`（main） |
| 実装コミット | `c6c0b1d`（Phase A）。以降は §10 |
| ブランチ | `claude/m52-04-combo-error-path-fixes`（ローカルの `main` に積み、`git branch` で作って単一形で push。経緯は §8-3） |
| 作成 | 製造担当 Claude Code / 2026-10-13 |

## 1. 要約

1. **PUT（`UpdateWithKeyChange`）**: コミットの後の読み直し（`FindByID`）の失敗を、**包まずにエラーとして返す**ようにした（PATCH＝`UpdateMetadata` と同じ形）。着手前は警告ログを出して、入力から組んだ combo を nil エラーで返していた。**コミット済みのデータは戻さない。**
2. **`Materialize`**: 始動技の読み取りの失敗を **`err` へ入れてから返す**ようにした。これで defer の Rollback が走り、tx（`BEGIN IMMEDIATE` の書き込みロック）が ctx の取り消しまで開いたままにならない。
3. **固定のテスト 2 本を反転し、名前も変えた**（§3）。再送したときの今の振る舞いを固定するテストを 1 本足した（§4）。
4. **同じ型の走査**（§5）: `internal/` の `BeginTx` は 25 箇所。そのうち `err` を条件に Rollback する defer は 19 箇所。**`err` を経ずに返して tx を開いたままにする分岐は `Materialize` の 1 件だけ**で、`service/combo` の外で直すものは 0 件だった。
5. **範囲の外で見つけたもの**: POST（`Create`）にも、PUT の #1 と同じ「読み直しの失敗を握りつぶして入力から組んだ combo を返す」形がある（`internal/service/combo/service.go:457-465`）。§1.2-4 の型（Rollback の漏れ）ではなく、開発者の決定（`D-1134`）も PUT だけを対象にしているので、**直していない**。§7-2 に書いた。

## 1.1 Plan の承認（開発者の回答）

| 点 | 回答 |
|---|---|
| 指示書の確定（引数 `M52-04` → `M52-04-combo-error-path-fixes.md`） | 「はい、これで進める」 |
| §9.4 返すエラーの重さ | 最初は「専用エラーの方が良い気がしてきた。こちらのデメリットは？」と質問があった。デメリット（PATCH と形が分かれる ・今は使う側が無い ・`ErrNotFound`→404 を保つには二重に包む必要がある ・設計卓の推しから外れる）を示したうえで、**「(a) PATCH と同じ」** に決まった |
| ブランチ | 「Claudeブランチを作成してもらうことはできますか？」→ 手順（main にコミット → `git branch` → 単一形で push）を示し、**「その手順で進める」**。あわせて「claudeブランチ作成を妨害したルールについて、設計伝達レポートに含んでください」と指示があった（§8-3） |

## 2. §3.3 着手前の確認の結果

### 2.1 （§3.3-1）`M52-03` のマージ ・固定のテスト

`M52-03` はマージ済み（`docs/progress/M52-03-completion-report.md` があり、分割後のファイルもある）。固定のテスト 2 本は着手前に緑だった。

```
go test -count=1 -run 'TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsInputBuiltCombo|TestMaterialize_GetStarterFails_ReturnsErrorWithTxLeftOpen|TestUpdateMetadata_ReloadAfterCommitFails' -v ./internal/service/combo/
EXIT=0
--- PASS: TestMaterialize_GetStarterFails_ReturnsErrorWithTxLeftOpen (0.21s)
--- PASS: TestUpdateMetadata_ReloadAfterCommitFails_ReturnsErrorButCommitted (0.01s)
--- PASS: TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsInputBuiltCombo (0.01s)
```

### 2.2 （§3.3-2）エラーの形

| | 読み直しの失敗の扱い |
|---|---|
| PATCH（`update_metadata.go:177-180`・変えていない） | `saved, err := s.repo.FindByID(ctx, id); if err != nil { return nil, result, err }`。**包まない ・ログを出さない** |
| PUT・着手前（基点 `update_with_key_change.go:80-85`） | `slog.WarnContext("key change: post-insert FindByID failed")` を出し、`combo.Steps = steps; return combo, result, nil` |
| **PUT・後（`update_with_key_change.go:79-85`）** | `saved, getErr := s.repo.FindByID(ctx, newID); if getErr != nil { return nil, result, getErr }`。**包まない ・ログを出さない**（500 のときはハンドラの `slog.ErrorContext("update with key change")` が出す） |

- **PATCH との差は 1 点だけで、意図して残した**: PATCH は読み直しのエラーを `err` へ代入しているので、defer がコミット済みの tx に `Rollback` を呼ぶ（`ErrTxDone` を返すだけで害は無い）。PUT は `getErr` のまま返して、コミットの後に Rollback を呼ばない形にした。揃えるのは**返すエラーの形**であり、この差は外から見えない（推測で選んだ細部＝§9.2）。
- `log/slog` の import は使わなくなったので外した。

### 2.3 （§3.3-3）ハンドラの HTTP 状態 ・再試行

**ハンドラ**（`internal/api/combo/handler.go:500-521`、変えていない）: `ErrNotFound`→404 ／ `ErrConflict`→409 ／ `ErrInvalidTagID` ・`ErrInvalidSetupCarryMode` ・`ErrMissingSetupCarryOptions`→400 ／ `ErrDatabaseBusy`→503 ／ **それ以外→500 `internal_error`**。

- 読み直しの失敗が**素の DB エラー**なら **500 `internal_error`**。
- コミットから読み直しまでの間に**新行が消えた**場合は、`repository.FindByID` が `ErrNotFound` を返すので **404 `not_found`** になる（包んでいないため `errors.Is` が当たる）。

**再試行**（読み直しの失敗の後に、同じ旧 id ・同じ版 ・同じ本文で再送）を、テスト `TestUpdateWithKeyChange_RetryAfterReloadFailure_DuplicateOrNotFound` で実測して固定した（振る舞いは変えていない）。

| 再送の本文 | サービスの戻り | ハンドラの応答 | 理由 |
|---|---|---|---|
| 本登録 | 検証エラー `VAL-C02`（`existingComboId` ＝ 新行） | **400 `validation_failed`** | 検証が旧行の論理削除より前にあり、同じキーで生きている新行に当たる |
| 仮登録（重複判定を通らない） | `ErrNotFound` | **404 `not_found`** | 旧行は論理削除済みで、版を照合する論理削除が 0 行 → 生きている旧行が無い |

どちらも何も書かない（コンボは 2 行のまま ・`InUse == 0`）。**利用者から見ると「保存に失敗した」と出た後に再送すると、重複か「見つからない」と言われる。** 直すかどうかは設計卓の判断になる（§7-1）。

### 2.4 （§3.3-4）設計書の記述

```
grep -n "読み直し\|再取得\|FindByID\|post-insert\|reload" docs/design/02-architecture.md docs/design/06-validation.md
docs/design/02-architecture.md:419:> **★★載る面は「コンボを返す全経路」である**——**注入は `List` の末尾と `attachComboChildren` の 2 か所であり、書き込み系**（Create / PUT / PATCH / Restore / acknowledge）**はいずれも最後に `FindByID` を通る。⇒ 応答から落ちる経路は無い。**
docs/design/02-architecture.md:1040:- サーバー状態：TanStack Query（React Query）。API応答のキャッシュ・再取得を担う
docs/design/02-architecture.md:1113:- **★スナップショットを取った後にマイグレが失敗したら、状態を読み直してから扱う**（dirty の印は個々のマイグレを始めた後にしか立たない）。**dirty なら、その場で直前のスナップショットへ戻して止まる**（§6.3 (3)）。**dirty でなければ「データは更新前のまま。次回やり直す」と出して止まる。**
docs/design/02-architecture.md:1491:> | F | **他のタブへの即時の知らせは作らない**（開発者の選択）。次の書き込みはすぐ新しい利用者で行われる。ヘッダの名前が変わるのは再取得の後 |
```

- **PUT ・PATCH の読み直しの失敗の応答を書いた行は無い**（`DES-006` は 0 件）。⇒ **CHANGE の原稿は書いていない。**
- `02-architecture.md:419` は「書き込み系はいずれも最後に `FindByID` を通る。⇒ 応答から落ちる経路は無い」と書いている。着手前の PUT の失敗の分岐はこれに反していた（`FindByID` を通らない combo を返していた）。**直した後の PUT は記述どおり**になった。**POST（`Create`）の失敗の分岐は今も反している**（§1-5 ・§7-2）。

### 2.5 （§3.3-5）走査の方法 → §5

### 2.6 （§3.3-6）段 (ii) の基準値 → §6.1

## 3. 反転したテスト（§1.2-3）

| 着手前（固定していたもの） | 後 |
|---|---|
| `TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsInputBuiltCombo`（nil エラー ・入力から組んだ combo ・`recipe_cache` が空） | **`TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsErrorButCommitted`**（`update_with_key_change_branches_test.go:389`）＝ `err == errUWKInjected`（`==` で比べて、包まないことを固定。PATCH と同じ）・`got == nil` ・検証エラー無し ・`InUse == 0` ・**DB はコミット済み**（旧行は論理削除され `superseded_by_combo_id` が後継を指す ・後継は生きていて `recipe_cache` を持つ） |
| `TestMaterialize_GetStarterFails_ReturnsErrorWithTxLeftOpen`（`InUse == 1` ・ctx を取り消して待つと 0 になる） | **`TestMaterialize_GetStarterFails_ReturnsErrorAndRollsBack`**（`materialize_branches_test.go:210`）＝ エラーの接頭辞は同じ ・`got == nil` ・**ctx の取り消しも待ちも挟まずに `assertRolledBack(t, 1, 1)`**（(2) `InUse == 0` ＋ (1) コンボ ・採用 ・子行が不変）。待つ処理が無くなったので `time` の import を外した |

テストの名前は推測で付けた（§9.2）。

**追加したテスト**: `TestUpdateWithKeyChange_RetryAfterReloadFailure_DuplicateOrNotFound`（`update_with_key_change_branches_test.go:430`・サブテスト `published` ・`draft`）。§2.3 の再送の今の振る舞いを固定するもの。

**失効したコメントの追随**（3 つの面を別々に走査した＝`rules-verify-and-report.md` §4.45）:

| 面 | 走査 | 結果 |
|---|---|---|
| コメント（Go） | `grep -rn "ReturnsInputBuiltCombo\|TxLeftOpen\|入力から組んだ\|post-insert FindByID\|dmgErr は err へ代入しない\|読み直しに失敗したときに返す" internal docs/design scripts web/src` | 着手後に 5 箇所を直した＝`materialize.go:103-105`（「dmgErr は err へ代入しない(今の振る舞いのまま)」）・`update_with_key_change.go:141` の `insertSuccessorTx` の godoc（「呼び出し側が読み直しに失敗したときに返す値になる」）・`update_metadata_branches_test.go:298-300`（「PUT は逆の扱い」）・両テストファイルの冒頭（「期待値は今の振る舞い」に例外を 1 行足した）。**残りは 2 行**＝`service.go:461`（POST の別の分岐。§7-2）と、新しいテストの説明文が着手前の振る舞いを述べる行（`update_with_key_change_branches_test.go:385`）で、どちらも失効ではない |
| 設計書 | §2.4 の grep | 失効した記述は無い（`02-architecture.md:419` は直した後の PUT と合う） |
| 利用者に見える文字列 | ハンドラ ・画面は触っていない | 対象外 |
| **行番号の注記**（overview §4-3 の系統 (1)。**Phase C でレビュー 高-1 を受けて足した**） | `grep -rnoE "(update_with_key_change\|materialize\|update_metadata)\.go:[0-9]+(-[0-9]+)?" internal web/src web/e2e docs/design scripts` → **12 箇所**（すべて `update_with_key_change_branches_test.go`） | Phase A では走査しておらず、`log/slog` の import を外したことで `:29-31` が 1 行ずれていた（正しくは `:28-30`）。直したうえで、Phase C で `combo.ID = newID` を 1 行消したため、その下を指す 8 箇所も付け直した。**12 箇所すべてを、今のファイルの行の中身と 1 つずつ照合した**（`c28383b`） |

## 4. 破壊確認（§4.3）

`materialize.go` ・`update_with_key_change.go` を scratchpad へ退避し、一時的に壊して回し、退避したもので戻した。

```
=== P1: #2 を戻す(err = dmgErr を外す)
EXIT=1
--- FAIL: TestMaterialize_GetStarterFails_ReturnsErrorAndRollsBack (0.28s)
    materialize_branches_test.go:224: 接続が 1 本使われたまま(トランザクションが Rollback されず漏れている)
FAIL
=== P2: Materialize の defer の Rollback を外す(土台)
EXIT=1
--- FAIL: TestMaterialize_GetStarterFails_ReturnsErrorAndRollsBack (0.26s)
    materialize_branches_test.go:224: 接続が 1 本使われたまま(トランザクションが Rollback されず漏れている)
FAIL
=== P3: #1 を戻す(入力から組んだ combo を nil エラーで返す)
EXIT=1
--- FAIL: TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsErrorButCommitted (0.29s)
    update_with_key_change_branches_test.go:397: err = <nil>, want the injected error itself
--- FAIL: TestUpdateWithKeyChange_RetryAfterReloadFailure_DuplicateOrNotFound (0.02s)
    update_with_key_change_branches_test.go:436: first: err = <nil>, want the injected error
FAIL
=== 戻した後
identical
 M internal/service/combo/materialize.go
 M internal/service/combo/materialize_branches_test.go
 M internal/service/combo/update_metadata_branches_test.go
 M internal/service/combo/update_with_key_change.go
 M internal/service/combo/update_with_key_change_branches_test.go
```

- P1 ・P2 は **`InUse` の段**（overview §4-5 の「Rollback されて接続が返った」）で赤になった。状態の段（1 段目）は、この分岐がまだ 1 行も書いていないため、壊しても緑のまま。⇒ **この分岐を守っているのは `InUse` の段である。**
- 「identical」は `cmp` で退避したファイルと比べた結果。`git status --short` の 5 件は本サブの意図した変更（コミット前）。

## 5. 同じ型の走査（§1.2-4 ・§4.4）

**方法**（どれもテスト以外の `.go`、範囲は `internal/`）:

```
grep -rn --include=*.go "BeginTx(" internal | grep -v _test.go                                   → 25 箇所
grep -rn --include=*.go -A2 "defer func() {" internal | grep -v _test.go | grep -E "^\S+-[0-9]+-\s+if err != nil"   → 20 箇所
grep -rn --include=*.go -E "_ = tx.Rollback\(\) \}\(\)|defer tx\.Rollback" internal | grep -v _test.go             → 6 箇所（無条件の Rollback）
grep -rn --include=*.go -E "\.Begin\(|\"BEGIN" internal cmd | grep -v _test.go                                      → 0 箇所
```

- `BeginTx` 25 箇所 ＝ **`err != nil` を条件に Rollback する defer 19 箇所** ＋ **無条件の `defer func() { _ = tx.Rollback() }()` 6 箇所**（`repository/punish/crud.go:40` ・`service/preset/service.go:167` ・`:260` ・`:344` ・`service/user/service.go:94` ・`service/notation/cache.go:111`。無条件なので漏れない）。
- 条件付きの defer を数える grep は 20 件を返すが、`internal/infra/snapshot/snapshot.go:660` は tx ではない（ファイルを閉じる defer）ので外した。
- 19 の関数それぞれで、(a) `err` が名前付きの戻り値か（名前付きなら `return x, otherErr` で `err` に入るので漏れない）、(b) `BeginTx` の後にある `return` のうち、`err` を経ずに別の変数や番兵を返し、自分で `tx.Rollback()` もしない行があるか、を読んだ（読むのは Explore のサブエージェントに任せ、`setup/restore.go:66-80` ・`setup/service.go:243-272` ・`move/rush.go:76-98` の 3 箇所は自分で読み直して判定を確かめた）。

| defer（ファイル:行・基点） | 関数 | `err` が名前付き | `err` を経ずに返す分岐 | 害 |
|---|---|---|---|---|
| `service/combo/materialize.go:67` | `Materialize` | いいえ | **`:105-107` の `return nil, vres, dmgErr`** | **あった**（tx と書き込みロックが ctx の取り消しまで開いたまま。書き込みはまだ無い）→ **本サブで直した** |
| `service/combo/materialize.go:176` | `drainBasePunish` | はい | — | なし |
| `service/combo/service.go:375` | `Create` | いいえ | なし（`:387` ・`:447` は自分で Rollback する） | なし |
| `service/combo/service.go:598` | `Delete` | いいえ | なし | なし |
| `service/combo/service.go:639` | `Restore` | いいえ | なし | なし |
| `service/combo/service.go:674` | `AcknowledgeGameVersion` | いいえ | なし | なし |
| `service/combo/service.go:916` | `PermanentDelete` | いいえ | なし（`ErrComboNotInTrash` は `err` へ入れてから返す） | なし |
| `service/combo/update_metadata.go:105` | `UpdateMetadata` | いいえ | なし（`:139` は自分で Rollback する） | なし |
| `service/combo/update_with_key_change.go:32` | `UpdateWithKeyChange` | いいえ | なし（`:51` は自分で Rollback する） | なし |
| `repository/move/rush.go:82` | `InsertRushVariant` | はい | — | なし |
| `service/setup/setup_results.go:78` | `UpsertResult` | いいえ | なし | なし |
| `service/setup/setup_results.go:120` | `DeleteResult` | いいえ | なし | なし |
| `service/setup/restore.go:70` | `Restore` | いいえ | `:78` の `ErrNotFound`。ただしその時点で `err` はリポジトリのエラーで非 nil | なし |
| `service/setup/restore.go:225` | `PermanentDelete` | いいえ | `:234` の `ErrNotFound`（`err` は非 nil） | なし |
| `service/setup/service.go:249` | `CreateSetup` | いいえ | `:270` の `ErrNotFound`。直前で自分で Rollback する | なし |
| `service/setup/service.go:414` | `CreateSetupLink` | いいえ | なし | なし |
| `service/setup/service.go:438` | `DeleteSetupLink` | いいえ | `:446` の `ErrNotFound`（`err` は非 nil） | なし |
| `service/setup/service.go:485` | `UpdateSetup` | いいえ | `:529` ・`:532`（`err` は非 nil） | なし |
| `service/setup/service.go:574` | `DeleteSetup` | いいえ | `:582`（`err` は非 nil） | なし |

**結論**: 漏れていたのは **`Materialize` の 1 件だけ**（本サブで直した）。**`service/combo` の外で直すものは 0 件。** ただし `setup/restore.go:78` などの 5 関数 ・6 行は、「番兵を返す時点で `err` がたまたま非 nil」であることに頼っている。今は害が無いが、`if err = …` を `if xErr := …` に書き換えると同じ漏れになる形である（§7-3。直していない）。

## 6. テスト（段 (ii)）

触った面: **Go のサービス層**（`internal/service/combo/`）のみ（`rules-work-map.md` §1.1）。

### 6.1 基準値（着手前・`a2848c6`）

```
make test-go-debug > base-go.txt 2>&1; echo "EXIT=$?"     → EXIT=0
grep -c "^--- FAIL" base-go.txt                           → 0
go test -count=1 -tags=debug -v ./... > base-go-v.txt 2>&1 → EXIT=0
FAIL=0 PASS(top)=1919 PASS(all)=2456 SKIP=8 ok=71
make test-web > base-web.txt 2>&1; echo "EXIT=$?"         → EXIT=0
 Test Files  255 passed (255)
      Tests  3349 passed (3349)
make e2e > base-e2e.txt 2>&1; echo "EXIT=$?"              → EXIT=0
grep -cE "^\s+✘" base-e2e.txt                             → 0
  463 passed (8.8m)
```

（E2E の基準値は、E2E がバイナリを組み終えてテストを走らせ始めたのを確かめてから Go のソースを触った。）

### 6.2 段 (i)

```
go vet ./...                    → EXIT=0
make test-go                    → EXIT=0 FAIL=0
bash scripts/check-code-doc-refs.sh → EXIT=0（結果: OK どの種類もベースラインから増えていない）
```

反転した 2 本 ・追加した 1 本 ・PATCH の対のテストを `-count=1` で 3 回:

```
go test -count=1 -run 'TestUpdateWithKeyChange_ReloadAfterCommitFails|TestUpdateWithKeyChange_RetryAfterReloadFailure|TestMaterialize_GetStarterFails|TestUpdateMetadata_ReloadAfterCommitFails' -v ./internal/service/combo/
run1 EXIT=0 PASS=6 FAIL=0
run2 EXIT=0 PASS=6 FAIL=0
run3 EXIT=0 PASS=6 FAIL=0
```

（PASS はサブテスト込みの `--- PASS` の行数。トップ 4 本 ＋ サブ 2 本。）

### 6.3 段 (ii)（`c6c0b1d`）

```
make test-go-debug > fin-go.txt 2>&1; echo "EXIT=$?"      → EXIT=0
grep -c "^--- FAIL" fin-go.txt                            → 0
go test -count=1 -tags=debug -v ./... > fin-go-v.txt 2>&1  → EXIT=0
FAIL=0 PASS(top)=1920 PASS(all)=2459 SKIP=8 ok=71
make test-go > fin-go-nd.txt 2>&1; echo "EXIT=$?"         → EXIT=0
grep -c "^--- FAIL" fin-go-nd.txt                         → 0
make test-web > fin-web.txt 2>&1; echo "EXIT=$?"          → EXIT=0
 Test Files  255 passed (255)
      Tests  3349 passed (3349)
make e2e > fin-e2e.txt 2>&1; echo "EXIT=$?"               → EXIT=0
grep -cE "^\s+✘" fin-e2e.txt                              → 0
  463 passed (8.4m)
E2E ports: free (47390 5273 48390 49390)
```

| 対象 | 基準値 | 後 | 差の理由 |
|---|---|---|---|
| Go（debug）PASS(top) ／ PASS(all) | 1919 ／ 2456 | 1920 ／ 2459 | トップ 1 本（`RetryAfterReloadFailure`）＋ サブ 2 本を足した。反転した 2 本は名前を変えただけで数は同じ |
| Go（非 debug） | — | EXIT=0 | — |
| Vitest | 255 ／ 3349 | 255 ／ 3349 | なし |
| E2E | 463 passed | 463 passed | なし |

### 6.4 段 (ii)（Phase C の取り込みの後＝`c28383b`。**本サブの段 (ii) の記録はこれ**）

Phase C で prod（`update_with_key_change.go` の 1 行の削除）とテストのコメントを変えたので、全数を回し直した。

```
make test-go-debug > c-go.txt 2>&1; echo "EXIT=$?"        → EXIT=0
grep -c "^--- FAIL" c-go.txt                              → 0
go test -count=1 -tags=debug -v ./... > c-go-v.txt 2>&1    → EXIT=0
FAIL=0 PASS(top)=1920 PASS(all)=2459 SKIP=8 ok=71
make test-go > c-go-nd.txt 2>&1; echo "EXIT=$?"           → EXIT=0
grep -c "^--- FAIL" c-go-nd.txt                           → 0
make test-web > c-web.txt 2>&1; echo "EXIT=$?"            → EXIT=0
 Test Files  255 passed (255)
      Tests  3349 passed (3349)
make e2e > c-e2e.txt 2>&1; echo "EXIT=$?"                 → EXIT=0
grep -cE "^\s+✘" c-e2e.txt                                → 0
  463 passed (8.3m)
E2E ports: free (47390 5273 48390 49390)
```

§6.3 と同じ件数（Go 1920 ／ 2459 ・Vitest 3349 ・E2E 463）。取り込みの後に、対象テストを `-count=1` で 3 回回した結果＝`go test -count=1 -run 'TestUpdateWithKeyChange_|TestMaterialize_GetStarterFails|TestUpdateMetadata_ReloadAfterCommitFails' -v ./internal/service/combo/` → run1 ・run2 ・run3 とも EXIT=0 PASS=43 FAIL=0（`TestUpdateWithKeyChange_` の全部を含めたので §6.2 より多い）。`go vet ./internal/service/combo/` ・`check-code-doc-refs.sh` は EXIT=0。

### 6.5 常設の検査

Phase D の後（progress-log の索引行 ・本報告 ・レビュー報告 ・設計伝達レポートを書いた後・`c28383b` ＋ 未コミットの docs）に回した。1 本目は `check-artifact-integrity.sh`。リリース系 5 本（`check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-manual-images.sh` ・`check-dist-readme.sh` ・`check-release-version.sh`）は除く。

```
go vet EXIT=0
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-instruction-format EXIT=0
check-playbook-index EXIT=0
check-doc-refs EXIT=0
check-code-doc-refs EXIT=0
check-browser-storage-keys EXIT=0
check-third-party-attribution EXIT=0
check-enum-sync EXIT=0
check-import-order EXIT=0
check-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-migration-license EXIT=0
check-go-test-count1 EXIT=0
check-public-snapshot EXIT=0
check-followup-backlog EXIT=0
md-emphasis(files) EXIT=0   ← 本報告 ・m52-04-review.md ・設計伝達レポートの 3 本をファイル引数で
検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

- `check-doc-inventory.sh`（情報提供型・常に exit 0）の「型に無いファイル 1 件」は `docs/progress/M48-08-alias-collisions-report.md` で、着手前から在る。本サブが足したファイルは型に合っている。
- 完了報告を入力に取る 3 本は、本節と §10.3 を書いた後にもう一度回した（§10.3 の末尾）。

## 7. 申し送り（範囲の外 ・設計卓の判断が要るもの）

1. **PUT の再試行の振る舞い**（§2.3）: 読み直しの失敗（500）の後に同じ要求を再送すると、本登録は 400 `VAL-C02`、仮登録は 404 になる。データは最初の要求で保存できている。**直すかどうかは設計卓が決める**（指示書 §10）。直すなら、画面が「保存はされた」と伝える経路（専用エラー ＋ ハンドラ ＋ 画面）を一緒に設計する必要がある（§9.4 の (b) と同じ話）。
2. **POST（`Create`）の読み直しの失敗**（`internal/service/combo/service.go:457-465`）: PUT の着手前と同じく、警告ログを出して入力から組んだ combo を nil エラーで返す（「INSERT は成功しているのでここはほぼ来ない」とコメントがある）。PUT ・PATCH は今回エラーを返す形に揃ったので、**3 つの書き込み経路のうち POST だけが違う扱いになっている。** `DES-002` §4.2 付近（`02-architecture.md:419`）の「書き込み系はいずれも最後に `FindByID` を通る」にも、この分岐は反している。§1.2-4 の型ではなく、`D-1134` の対象でもないので直していない。同じ形が `internal/service/setup/service.go:315`（`CreateSetup` の `buildResponse` の失敗）にもある。
3. **「番兵を返す時点で `err` がたまたま非 nil」に頼る 5 関数 ・6 行**（§5 の `setup/restore.go:78` ・`:234` ・`setup/service.go:446` ・`:529` ・`:532` ・`:582`）。今は害が無い。`Materialize` の漏れと同じく、変数名を変えるだけの書き換えで漏れになる形である。機械検査（例＝「`err` を条件に Rollback する defer を持つ関数で、`return` が `err` 以外のエラーを返す行」を拾う lint）にするかどうかは設計卓が決める。

## 8. 判断したこと ・推測で進めた点 ・指示書の範囲の外へ出たもの

1. **（推測）PUT は読み直しのエラーを `err` へ入れない**（§2.2）。コミットの後に defer が `Rollback` を呼ばない形を選んだ。PATCH は `err` へ入れているが、外から見える違いは無い。
2. **（推測）`Materialize` は `err = dmgErr; return nil, vres, err` の形**にした（指示書 §4.2 の例どおり）。代わりに `newDamage, …, err = s.materializeDamage(…)` と書く案もあったが、戻り値の変数を 3 つ前もって宣言する必要があり、差分が大きくなるので採らなかった。
3. **ブランチ**: このセッションは claude/ ブランチの無い `main` で始まった（`git reflog`＝`checkout: moving from a2848c6… to main` だけ）。`git checkout` / `git switch` は `.claude/settings.json` の `deny`、refspec 形の push（`HEAD:claude/…`）は `pre-push-guard.sh` が止めるので、ローカルの `main` に積んでから `git branch claude/m52-04-combo-error-path-fixes`（`git branch:*` は allow）で作り、単一形 `git push origin claude/m52-04-combo-error-path-fixes` で push した。開発者の明示の指示による作成である（`AGENTS.md` §10「ブランチ作成 … 例外: 開発者から明示的に指示された場合のみ」）。最初は `git branch … && git push …` を 1 行で打ったが、複合コマンドとして `pre-push-guard.sh` に止められたので、2 回に分けた。**後のコミット（Phase C ・D を含む）は、そのたびに `git branch -f claude/m52-04-combo-error-path-fixes HEAD` でブランチを進めてから同じ単一形で push した**（レビュー 中-1）。**ローカルの `main` は `origin/main` より先へ進んでいるが、それはこのコンテナの中だけである。** 戻す操作（`reset` 等）は deny であり、使い捨てのコンテナなので残しても害は無い。**PR に載るのは claude ブランチの先端**であり、§10 の最後のコミットがそれに当たる。**何が妨げたかの分析は設計伝達レポート §4 に書いた。**
4. **範囲の外のファイル**: なし（触ったのは `internal/service/combo/` の 5 ファイルだけ）。

## 9. ■ 併せて更新が要るもの

なし。CHANGE 番号 ・マイグレ連番は消費していない。版を上げた文書も無い。`followup-backlog.md` は編集していない（§J の行と、2 つの followup を閉じる作業は設計卓の手番。設計伝達レポート §4）。

**変更統計**（`git diff --stat a2848c6 -- internal/`。Phase C の取り込みの後。新規ファイルは無い。deletions は既存のファイルの書き換えと、反転したテストの旧本文の分）:

```
 internal/service/combo/materialize.go              |  8 +-
 .../service/combo/materialize_branches_test.go     | 32 +++----
 .../service/combo/update_metadata_branches_test.go |  4 +-
 internal/service/combo/update_with_key_change.go   | 11 ++-
 .../combo/update_with_key_change_branches_test.go  | 99 +++++++++++++++-------
 5 files changed, 92 insertions(+), 62 deletions(-)
```

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

fresh subagent（`general-purpose`。fork ではない）がレビューし、`docs/progress/m52-04-review.md` を作った。**重大（チェックリスト §6）は 0 件。高 1 ／ 中 1 ／ 低 2 ＝ 全 4 件。** レビュアーは破壊確認 2 本をやり直し、`BeginTx` の 25 件を独立に数え直した。

### 10.2 Phase C（取り込み・自動トリアージ）

| ID | 採否 | 理由 |
|---|---|---|
| 高-1（`:29-31` の行番号のずれ ・行番号の面の走査の欠け） | 採用 | 直して、行番号の面を全数走査した（§3） |
| 中-1（コミットがローカルの `main` に積まれる） | 採用（報告として） | 運用を §8-3 に書いた |
| 低-1（「5 件」の単位） | 採用 | 「5 関数 ・6 行」に揃えた |
| 低-2（読まれなくなった `combo.ID = newID`） | 採用 | 消して、godoc を追随した |

**採用 4 ／ 不採用 0。「高」の不採用は 0 件。再レビューの往復は 0 回（上限 2）。** 同じ表をレビュー報告の末尾「取り込み結果（自動トリアージ）」に追記した。取り込みのコミットは `c28383b`。

### 10.3 Phase D（記録）

- `docs/progress/progress-log.md` の末尾へ索引行（`### M52-04: …（2026-10-13）`）を追記した。直後に `check-progress-log-index.sh` を回して EXIT=0（結果: 違反なし）。
- 設計伝達レポート `docs/handover/design-reports/20261013-m52-04-design-exceptions.md` を作った（§1 に揃えた後のエラーの形 ・HTTP 状態と再試行 ・走査の一覧 ・設計書の記述の有無。§4-5 に開発者の指示による「claude ブランチを作れなかった原因」）。
- `followup-backlog.md` は編集していない。`uwk-reload-failure-returns-input-built-combo` ・`materialize-starter-read-failure-leaves-tx-open` を閉じるのと、新規の候補 2 件の登録は、設計伝達レポート §4 の原稿から設計卓が行う。
- `docs-map.md` は再生成していない（`D-979`）。
- 停止規律: 再レビューの往復は 0 回で、未解消のまま停止した項目は無い。§J の原稿は無い。

本節を書いた後にもう一度回した 3 本:

```
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
```
