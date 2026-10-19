# M52-04 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M52-04-combo-error-path-fixes.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-04-review-checklist.md` v1.0.0 |
| 着手基点 ／ 対象 HEAD | `a2848c6` ／ `b90d4f1`（実装は `c6c0b1d`） |
| レビュー担当 | 品質レビュー担当 Claude Code / 2026-10-13 |

## 総評

直しは 2 つとも指示書どおりで、最小の差分に収まっている。PUT の読み直しの失敗は包まずに返るようになり（PATCH と同じ形）、`Materialize` の始動技の読み取りの失敗は `err` へ入ってから返るため、defer の Rollback が走る。反転したテストは #1 が「エラー ＋ コミット済み」、#2 が「エラー ＋ 2 段（`InUse == 0` ＋ 状態の不変）」を確かめており、レビュー側で破壊確認を 2 本やり直して、どちらも赤になることを確かめた。重大（チェックリスト §6）はない。ただし M52-04 が `log/slog` の import を外したことで行が 1 つずれ、テストのコメントの行番号参照が 1 箇所古くなっている（高-1）。overview §4-3 の系統 (1)（旧位置 `<file>.go:<行>`）の走査が、完了報告 §3 の 3 面の走査から抜けていた。

## 設計準拠性レビュー結果

| 項目 | 評価 | 所見 |
|---|---|---|
| #1 PUT の読み直しの失敗をエラーで返す（指示書 §4.1） | ◎ | `update_with_key_change.go:82-85` が `getErr` を包まずに返す。PATCH（`update_metadata.go:177-180`）と同じく、包まない ・ログを出さない形。コミットの後に Rollback を足していない（§9.1 を守っている）。`err` へ入れないので、コミット済みの tx に対して defer が Rollback を呼ばない。PATCH とのこの差は外から見えず、完了報告 §2.2 に推測として書いてある |
| #2 `Materialize` の Rollback（指示書 §4.2） | ◎ | `materialize.go:107-110` が `err = dmgErr; return nil, vres, err`。`BeginTx` の後の他の経路（`:75` ・`:91-96` ・`:137-140` ・`:147` ・`:151`）の Rollback の条件は変わっていない。`tx, err :=`（`:63`）は同じスコープでの再宣言なので、シャドーではない。`:=` によるシャドーも新たに入っていないことを 1 行ずつ確かめた |
| 公開の関数 ・`combo.Service` の不変（§7.1-4） | ◎ | interface（`service.go:243` 他）・シグネチャとも差分なし |
| §9.4 開発者の決定（(a) PATCH と同じ）との一致 | ◎ | 完了報告 §1.1 に Plan の承認の経緯が引用されている。実装も (a) の形で、専用エラーは足していない |
| 反転したテスト（§1.2-3） | ◎ | #1＝`err == errUWKInjected`（包まないことを `==` で固定）・`got == nil` ・`InUse == 0` ・旧行は論理削除され `superseded_by_combo_id` を持つ ・後継は生きていて `recipe_cache` を持つ。#2＝ctx を取り消さず待ちもせずに `assertRolledBack(t, 1, 1)` を呼ぶ（`InUse` を先に見る形）。名前も新しい振る舞いに合わせて変えている |
| 破壊確認（§4.3 ・overview §4-5 の土台） | ◎ | 報告には P1（#2 を戻す）・P2（defer を外す＝土台）・P3（#1 を戻す）がある。**レビュー側でも P1 と P3 をやり直した**（下の「レビューでの実測」）。P1 は `materialize_branches_test.go:224` の `InUse` の段で赤、P3 は `:397` ・`:436` で赤。報告と一致した |
| `-count=1` で 3 回とも緑 | ◎ | レビュー側でも 3 回回した（下の実測） |
| 同じ型の走査（§1.2-4 ・§4.4） | ○ | 方法 ・範囲 ・19＋6＝25 の内訳 ・関数ごとの判定がある。`BeginTx` の 25 件はレビュー側の grep でも 25 件だった。`setup/restore.go:66-80` と `setup/service.go:243-272` は自分で読み、判定と合うことを確かめた。減点は 2 点。読むのを Explore のサブエージェントに任せており、製造が自分で確かめたのは 3 箇所だけであること（報告に明記してあるので、隠してはいない）。もう 1 点は件数の食い違い（低-1） |
| §3.3-3 ・§3.3-4 の結果 | ◎ | HTTP 状態（素の DB エラーは 500、新行が消えていれば `ErrNotFound`、つまり 404）と、再送したときの今の振る舞い（本登録は 400 `VAL-C02`、仮登録は 404）を、テスト `TestUpdateWithKeyChange_RetryAfterReloadFailure_DuplicateOrNotFound` で実測して固定した。`combosvc.ErrNotFound = comborepo.ErrNotFound`（`service.go:26`）なので、404 になるという主張は正しい。設計書の grep の結果も貼られている |
| 段 (ii)（work-map §2.2 ・§2.4） | ○ | Go の debug 全数 ・非 debug ・Vitest ・E2E 全数がそれぞれ `EXIT=` と失敗件数つきであり、基準値との差（Go +1 トップ ＋2 サブ）の理由も書いてある。§6.4 の常設の検査は Phase D のプレースホルダなので、指摘しない |
| 範囲（§2.1 ・§2.2） | ◎ | `git diff --stat a2848c6` で変わったのは `internal/service/combo/` の 5 ファイルと完了報告だけ。`docs/design/` ・`docs/handover/` ・`go.mod` ・`web/` には差分がない。新規の Go ファイルはないので、deletions は既存ファイルの書き換えの分である（`E-225` の観点で確かめた） |
| 注記の追随（overview §4-3） | △ | 語の面（`ReturnsInputBuiltCombo` ・`TxLeftOpen` ・`dmgErr は err へ代入しない` 等）は追随できている。**行番号の面が抜けている**（高-1） |

### レビューでの実測（読み取り ・実行のみ。ソースは最後に元へ戻した）

```
go test -count=1 -run 'TestUpdateWithKeyChange_ReloadAfterCommitFails|TestUpdateWithKeyChange_RetryAfterReloadFailure|TestMaterialize_GetStarterFails|TestUpdateMetadata_ReloadAfterCommitFails' -v ./internal/service/combo/
run1 EXIT=0 PASS=6 FAIL=0
run2 EXIT=0 PASS=6 FAIL=0
run3 EXIT=0 PASS=6 FAIL=0
go vet ./...  → VET=0
go test -count=1 ./internal/service/combo/ ./internal/api/combo/
ok  	github.com/plexiblinp/tacpendium/internal/service/combo	4.295s
ok  	github.com/plexiblinp/tacpendium/internal/api/combo	0.291s

=== 破壊 #2（materialize.go:108-109 を `return nil, vres, dmgErr` へ戻す）
    materialize_branches_test.go:224: 接続が 1 本使われたまま(トランザクションが Rollback されず漏れている)
--- FAIL: TestMaterialize_GetStarterFails_ReturnsErrorAndRollsBack (0.23s)
=== 破壊 #1（update_with_key_change.go を a2848c6 の版へ戻す）
    update_with_key_change_branches_test.go:397: err = <nil>, want the injected error itself
--- FAIL: TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsErrorButCommitted (0.22s)
    update_with_key_change_branches_test.go:436: first: err = <nil>, want the injected error
--- FAIL: TestUpdateWithKeyChange_RetryAfterReloadFailure_DuplicateOrNotFound (0.01s)
=== 戻した後（cmp で退避と一致）
?? docs/handover/design-reports/20261013-m52-04-design-exceptions.md
```

（`git status --short` に出た未追跡の 1 件は、レビューの前から在った製造側の設計伝達レポートである。レビューでは作っていない ・触っていない。ソースの差分は 0。）

## 設計準拠性以外の指摘事項

- **高-1（失効した記述）**: `internal/service/combo/update_with_key_change_branches_test.go:354` のコメントは `// update_with_key_change.go:29-31 トランザクションを開けなければ(キャンセル済み ctx)エラーで返り、何も書かない。` だが、M52-04 が `log/slog` の import（基点の 7 行目）を外したため、`BeginTx` の失敗の分岐は今は **`:28-30`** にある。今の `:29-31` は `return … busyOr(…)` ／ `}` ／ `defer func() {` を指しており、ずれている。同じファイルの他の行番号参照（`:101-103` ・`:119-121` ・`:132-134` ・`:150-152` ・`:173-176` ・`:269` ・`:273-276` 等）は、読み直しのブロックが 6 行から 7 行に増えて −1 と相殺されたため、今も合っている（レビュー側で基点と今の版を突き合わせた）。完了報告 §3 の「失効したコメントの追随」は語で grep しており、overview §4-3 の系統 (1)「旧位置 `<file>.go:<行>`」を走査していない。`check-code-doc-refs.sh` は行番号のずれを拾わないので、緑のまま残る。
- **整合（問題なし）**: `err != errUWKInjected` の直接比較は、包まないことを固定するという意図がコメントに書いてある。リポジトリに errorlint の設定（`.golangci*`）もないので、指摘しない。
- **セキュリティ ・依存**: 新規の依存、ログへの機密の出力ともにない。外した `slog.WarnContext` に代わって、500 のときはハンドラの `slog.ErrorContext("update with key change")`（`handler.go:520`）が記録する。報告の記述どおりである。

## 推奨修正（優先度別）

- 高（M52完了前に修正必須）:
  - **高-1**: `update_with_key_change_branches_test.go:354` の `update_with_key_change.go:29-31` を `:28-30` に直す。あわせて完了報告 §3 の「失効したコメントの追随」の表に、行番号の面（`grep -rn "update_with_key_change.go:[0-9]\|materialize.go:[0-9]" internal docs/design` で走査したこと）を 1 行足す。理由＝M52-04 自身の差分（import の削除）が作った失効である。テストでは見つからず、後任がこの参照をそのまま写す型である。
- 中（M53着手と並行可）:
  - **中-1（運用）**: コミットは**ローカルの `main` に積まれている**（`main` は `origin/main` より 2 つ先 ・`claude/m52-04-combo-error-path-fixes` も同じ `b90d4f1` を指す）。`checkout` ／ `switch` が deny なので、Phase C ／ D のコミットも `main` に積まれ、claude ブランチは自動では進まない。取り込みの後に claude ブランチへどう反映するか（`git branch -f` ＋ 単一形の push 等）と、ローカルの `main` を `origin/main` へ戻すのは開発者の手番であることを、完了報告 §8-3 か §10 に書いておくこと。書いていないと、取り込みの修正が PR に載らないまま受理へ進むおそれがある。
- 低（将来対応）:
  - **低-1**: 完了報告 §5 の結論と §7-3 は「番兵を返す時点で `err` がたまたま非 nil」の箇所を「5 件」と書いているが、§7-3 に並んでいるのは 6 行（`restore.go:78` ・`:234` ・`service.go:446` ・`:529` ・`:532` ・`:582`。関数の数なら 5）である。単位（関数か行か）を揃えること。
  - **低-2**: `insertSuccessorTx` の `combo.ID = newID`（`update_with_key_change.go:163`）は、読み直しの失敗の分岐が消えたため、どの呼び手にも読まれなくなった。godoc（`:141`）はまだ「id で書き換わる」と言っている。害はないが、次に触るときに消すか、godoc から id を外すかを検討すること（推測：今後 combo を読む呼び手を足す余地として残すなら、今のままでもよい）。

## 良かった点

- **PATCH との差（`err` へ入れるかどうか）を、意図して残した細部として明記した。** 「揃えるのは返すエラーの形であり、コミット済みの tx に Rollback を呼ばせない」と判断の軸を書いており、後任が「PATCH と違う」と誤って直すのを防げる。
- **破壊確認で土台（defer の Rollback そのもの）も壊し**、「この分岐を守っているのは `InUse` の段である」（状態の段は書き込み前なので緑のまま）と結論を書いた。overview §4-5 の 2 段の確かめの意味を実測で示した好例。
- **範囲の外で見つけた POST（`Create`）の同型（`service.go:457-465`）と `CreateSetup` の同型を、直さずに申し送った。** 指示書 §1.3 ・§9.1 の境界を守ったうえで、`02-architecture.md:419` の記述と矛盾していることまで添えた。
- 再送したときの振る舞いを、報告だけで済ませずにテストで固定した（本登録は `VAL-C02`、仮登録は `ErrNotFound`、どちらも何も書かない ・`InUse == 0`）。設計卓が判断する材料として確かである。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 段 (ii) の全数（Go の debug 全数 ・Vitest ・E2E 全数）は、レビュー側では回していない。完了報告 §6 の貼られた出力に依拠している。レビュー側で回したのは、対象のテストの 3 回、`go vet ./...`、`internal/service/combo` と `internal/api/combo` のパッケージのテスト、破壊確認 2 本である。
- §5 の走査の 19 関数のうち、レビュー側で読み直したのは `setup/restore.go` の `Restore` と `setup/service.go` の `CreateSetup` だけである。残りは完了報告の判定に依拠している。
- `progress-log.md` の索引行 ・完了報告 §6.4 ・§10 ・設計伝達レポート（未追跡の `docs/handover/design-reports/20261013-m52-04-design-exceptions.md`）は Phase C ／ D の成果物として、本レビューの対象外とした。

## 取り込み結果（自動トリアージ）

製造担当（`/ipf M52-04` の Phase C）が追記した。全 4 件を採用し、「高」の不採用は 0 件。再レビューの往復は 0 回（上限 2）。

| ID | 採否 | 理由 ・やったこと |
|---|---|---|
| 高-1 | **採用** | `update_with_key_change_branches_test.go:354` の `:29-31` を `:28-30` へ直した。あわせて行番号の面を全数走査した（`grep -rnoE "(update_with_key_change\|materialize\|update_metadata)\.go:[0-9]+(-[0-9]+)?" internal web/src web/e2e docs/design scripts` → 12 箇所。すべて同じテストファイルにある）。低-2 で 1 行消したので、その下を指す 8 箇所も付け直し、12 箇所すべてを今のファイルの行と 1 つずつ照合した（完了報告 §3）。コミット `c28383b` |
| 中-1 | **採用（報告として）** | 完了報告 §8-3 と §10 に手順を書いた。製造はコミットのたびに `git branch -f claude/m52-04-combo-error-path-fixes HEAD` で claude ブランチを進め、単一形で push する（Phase C ・D の分も同じ）。ローカルの `main` が `origin/main` より先へ進んでいるのはこのコンテナの中だけで、戻す操作（reset 等）は deny であり、開発者の手番でもない。使い捨てのコンテナなので、そのまま残しても害は無い |
| 低-1 | **採用** | 完了報告 §5 ・§7-3 の単位を「5 関数 ・6 行」に揃えた |
| 低-2 | **採用** | `combo.ID = newID` を消し、godoc から id を外した（どの呼び手も読まない代入であり、残すと「id が呼び手に返る」と読ませる）。消した後に対象テストを `-count=1` で 3 回回して 43 PASS / 0 FAIL。段 (ii) の全数も回し直した（完了報告 §6.4） |
