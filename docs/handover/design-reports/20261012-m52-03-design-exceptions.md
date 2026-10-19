# 設計伝達レポート（例外レポート） — `M52-03`（Go の波 1：`service/combo` の 3 関数を分ける）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-12。`/ipf M52-03` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-03-split-service-combo.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/ipf-m52-03-19sd9a`**（push 済み）。着手基点 `8453ee5`。comboio のテスト 1 ・段 0 1 ・段 1 1 ・段 2 6（関数ごとに「移す」「切り出す」）・注記 1 ・取り込み 1 ＋ docs |
| 関連 | 完了報告 `docs/progress/M52-03-completion-report.md` ／ レビュー `docs/progress/m52-03-review.md` |
| レビュー集計 | 高 3 / 中 1 / 低 3 ＝ 全 7 件。採用 5（高-2 ・中-1 は報告として採用）/ 不採用 2（低-1 ・低-2）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0 ／ マイグレ 0 本 ／ 新規依存 0 ／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| API・画面 | 変わらない（`go doc -all ./internal/service/combo` の前後差 0。E2E 463 passed は基準値と同数） |
| Plan の承認 | 2026-10-12。§9.4-1 ＝(a) 関数ごとに新ファイル ／ §9.4-2 ＝(a) 関数ごとに閉じる ／ 基点の検査の赤 ＝テストの値を書き換える |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は **2 件**（指示書 §2.2 の範囲の外へ、注記だけを直したもの）。
- **最重要は §4-1（`Materialize` が tx を Rollback しない経路を見つけて固定した）と §4-3（`SUPP-001` §7.2 の表の 3 行が失効した）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

★本サブは振る舞いを変えない分割であり、DES の仕様として反映するものは無い。以下は指示書 §7.4 が §1 に求める 4 点である。

### §1-1 前後の複雑度 ・行数 ・カバレッジ（`gocyclo` v0.6.0 ・`func` の行から最初の `^}` までの差 ・`go tool cover -func`）

| 関数 | 前（`8453ee5`・`service.go`） | 後 |
|---|---|---|
| `UpdateMetadata` | 36 ／ 195 ／ 76.5% | 13 ／ 99 ／ 92.7%（`update_metadata.go`） |
| `UpdateWithKeyChange` | 39 ／ 240 ／ 95.6% | 11 ／ 69 ／ 97.0%（`update_with_key_change.go`） |
| `Materialize` | 33 ／ 239 ／ 84.1% | 15 ／ 131 ／ 93.0%（`materialize.go`） |
| 切り出した 13 関数 | — | 最大 12 ／ 59。カバレッジは 11 本が 100%、`softDeleteOldForKeyChangeTx` 85.7%（`M52-02` の不達 ・不要の 2 ブロック） |

- 元の 3 関数が 100% でないのは、Commit ・自前の Rollback ・キャッシュ済みの読み取り（処遇＝不達 1 ・不要 4。完了報告 §2）が tx の境界ごと元の関数に残ったためである。
- `service.go` 2,116 → 1,291 行。リポジトリ全体の `gocyclo` 30 超は 11 → 8 本。

### §1-2 識別子の多重集合（段 0 の `--dump`）の前後の差

**差 0**（段 2 の前＝`d8f3534` と、各コミットの後 ・HEAD で比較。レビュアーも独立に再測して 0）。途中で 1 度だけ `VAL-C02` 151 → 152 が出た＝新しい godoc に識別子を書いたため。godoc から外して 0 に戻した。

### §1-3 段 1 で固定した怪しい振る舞い

2 件。中身と送り先は §4-1 ・§4-2。

### §1-4 入ったまま残った関数とその理由

なし（`service/combo` の prod に複雑度 30 超 ・150 行超の関数は残っていない）。

---

## §2 契約・設計に反する独自判断

### §2-1 `internal/service/combo/` の外の prod のファイル 2 本で、コメントを 1 行ずつ直した（指示書 §2.2「`internal/service/combo/` 以外の prod のコード」を変えない、に反する）

- `internal/service/validation/combo.go:145`（昇格の経路を `service/combo/service.go` → `update_metadata.go`）／ `internal/repository/combo/repository.go:1567`（`service.go` の注記 → `service/combo/update_with_key_change.go`。レビュー 高-1 の取り込み）。
- 理由: 同じ指示書の §4.4-3 が「移したコードを指していた注記を走査し、指す先がずれた注記を直す」を求めており、その注記がこの 2 本に在った。**コメントだけで、ビルドされるコードは 1 文字も変わらない**（`--dump` の差 0）。
- 親の裁定: 受理（§2.2 の「原則」の例外として、移した注記の追随を認める）か、差し戻し（2 行を戻し、別手番で直す）か。

### §2-2 `web/e2e/support/interference-probe.ts:169` のコメントを直した（§2.1 の面の外）

- `service.go:1017` → `service.go:783`。**基点で既に指す先がずれていた**（指す注記「2 つの『同じ』が並ぶと…」は基点で 1300 行目。本サブの移動で 783 行目へ）。E2E の支援ファイルだが振る舞いは変わらない。
- 親の裁定: 受理か差し戻しか。

---

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-1 置き場 | (a) 関数ごとに新ファイル。節ごと（見出しのコメント ・`applyMetadataInput` ・`drainBasePunish` ・`getMaterializeStarter` を含む）に移した |
| §9.4-2 共通化 | (a) 関数ごとに閉じる |
| 基点で `check-code-doc-refs.sh` が赤（EXIT=1） | **テストの値を書き換える**。`internal/service/comboio/import_branches_test.go` の架空の `VAL-X1` / `VAL-X2` を、ALLOW 表に既にある `VAL-R99` / `VAL-X99` へ（コミット `155f487`）。原因は `M52-01`（検査）と `M52-02`（そのテスト）を並列にマージしたこと。スクリプトの判定 ・ALLOW 表は変えていない |

### §3-2 推測で進めた点（指示書 §9.2）

- 切り出した関数 ・テスト ・`--dump` の名前。
- 故障注入の手段＝`moves.damage` を整数に読めない文字列へ書き換える（始動技の読み取りの失敗）／ FindByID の成功の直後に ctx を取り消す（`Materialize` の BeginTx の失敗）。
- 手順の印（`// 1.` 等）は、置き換えてよいとされていたが逐語で残した（識別子を含むものが多く、`--dump` の差 0 を保つため）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 【怪しい振る舞い・新規登録の候補】`Materialize` は始動技の読み取りに失敗すると tx を Rollback しない

- **スラッグ（案）**: `materialize-starter-read-failure-leaves-tx-open`
- **何が起きるか**: 基点 `service.go:1652-1655`（分割の後 `materialize.go` の `materializeDamage` の呼び出し側）が `dmgErr` を返すだけで関数の `err` へ代入しない。⇒ defer の `if err != nil { tx.Rollback() }` が走らず、tx（`BEGIN IMMEDIATE` の書き込みロック）は ctx が取り消されるまで開いたまま。本番では要求の ctx が応答の後に取り消されるため漏れは要求の終わりまでだが、その間は他の書き込みが `busy_timeout` まで待つ。
- **再現 ・根拠**: `internal/service/combo/materialize_branches_test.go` の `TestMaterialize_GetStarterFails_ReturnsErrorWithTxLeftOpen`（`InUse == 1` を固定）。直す変更（`err = dmgErr`）はこのテストが赤で拾う（完了報告 §4.2 の P2）。起きる条件は moves の行が読めないとき（`starter_move_id` の FK があり通常は起きない）。
- **割付の候補**: `uwk-reload-failure-returns-input-built-combo` と同じ「波の後の別手番」（直すとき、固定したテストの期待値を `InUse == 0` へ反転する）。
- **新規登録**。

### §4-2 【怪しい振る舞い・既存行の更新の候補】PATCH と PUT で、コミット後の読み直しの失敗の扱いが逆

- **対象スラッグ**: `uwk-reload-failure-returns-input-built-combo`（既存）
- **何が起きるか**: `UpdateMetadata`（PATCH）はコミット後の読み直しに失敗すると**エラーを返す**（DB には版 +1 で書けている。利用者が再試行すると 409）。`UpdateWithKeyChange`（PUT）は同じ状況で入力から組んだ combo を nil エラーで返す。
- **根拠**: `update_metadata_branches_test.go` の `TestUpdateMetadata_ReloadAfterCommitFails_ReturnsErrorButCommitted`。
- **更新の提案**: 既存行に「PATCH は逆の扱い（エラーを返す）。直すときは 2 経路を揃える」を足す（状態は未着手のまま）。

### §4-3 【設計書の失効（レビュー 高-2）】`SUPP-001` §7.2 の表の 3 行

- `docs/design/supp-001-detailed-design.md` の 2304 ・2305 ・2308 行が、`UpdateWithKeyChange` ・`UpdateMetadata` ・`Materialize` を `combo/service.go` に在ると書いている。**新しい置き場は `combo/update_with_key_change.go` ・`combo/update_metadata.go` ・`combo/materialize.go`**。製造は設計書を編集しないため、設計卓の改訂で直してほしい（関数名の列はそのままでよい）。

### §4-4 【既存のずれ・本サブで動かしていない】`service.go:368` ・`service.go:382` を指す注記

- `internal/service/validation/combo_test.go:581` ・`internal/infra/migration/migrate_m3503_test.go:46`（`service.go:368` の `HasError()`）・`web/e2e/m27-02a-reachability.spec.ts:119`（`service.go:382` の同梱セットプレイのループ）。**基点で既に指す中身と合っていない**（`Create` は本サブで移しておらず、行も動いていない）。直す手番は次に `Create` の周りを触る波か改善レーン。

### §4-5 【手順の改善の候補（レビュー 中-1）】§4.4-3 の走査に 3 系統目と設計書の系統を足す

- 本サブの当初の走査（旧位置 `service.go:<行>` ／ 関数名と `service.go` が同じ行）は、**行番号も関数名も持たない素の `service.go`** を拾えず 3 か所を取りこぼした（レビュー 高-1）。設計書の `<pkg>/<file>.go` の行（§4-3）も走査の外だった。
- 提案: `M52-overview` §4-3 を「(1) 旧位置 ・(2) 前提の語 ・(3) 素のファイル名の前後に移した関数名か手順の語がある行 ・(4) `docs/design/` の `<pkg>/<file>.go`」の 4 系統へ。次の Go の波の指示書に写すと効く。

### §4-6 レビューの低指摘の繰越（不採用 2 件）

- 低-1（注記を行番号で打ち直したため、以後の変更で再びずれる）: `M52-02` のテストの書式を保った。シンボルで指す形への書き換えは、次の波で同じファイルを触るときの候補。
- 低-2（`GetStarterFails` のテストが ctx の取り消しの後の後片付けを最大 2 秒待つ）: 主張（`InUse == 1`）は取り消しの前に同期で見ている。揺れが観測されたら上限を伸ばす。§4-1 を直せば待ちごと消える。

---

## §5 参考（触れていない＝不変の証跡）

- 公開の API: `go doc -all ./internal/service/combo` の前後 `diff` 0。
- `combo.Service` の interface ・`internal/api/` ・`web/src/` ・`migrations/` ・`go.mod` ・`web/package.json` の差分 0。
- `check-code-doc-refs.sh` の判定（種類 ・正規表現 ・BASELINE ・ALLOW）の差分 0（足したのは `--dump` と自己検査の 2 本だけ）。
- 移動だけのコミット 3 本（`e18f928` ・`97d1a84` ・`10b8b93`）は、消えた行と足した行が一致（製造とレビュアーが独立に確認）。
- 不変テスト: `TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsInputBuiltCombo` ・`TestService_UpdateMetadata_PromoteDraft_*` ・`TestMaterialize_FR301_*` が分割の前後で緑。

---

## §6 CHANGE 起票のたたき台

なし（振る舞いを変えていない。§4-3 の設計書の 3 行は置き場の記述の追随であり、CHANGE を要するかは設計卓の判断）。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映で、実施者は設計担当）。

1. **検査を足すサブと、その検査に当たるデータを足すサブを並列にマージすると、main が黙って赤になる。** `M52-01`（`check-code-doc-refs.sh`）と `M52-02`（架空の `VAL-X1`）は、それぞれのブランチでは緑だった。並列に発行するときは「後にマージする側が、もう片方の検査を回す」を受理の条件に入れると拾える。
2. **「移したコードを指す注記」の走査は、旧い書き方の形（行番号 ・関数名）で探すと、素のファイル名だけの注記と設計書を取りこぼす。** 走査の系統を指示書に列挙しておく（§4-5）。
3. **`err` を `defer` の Rollback の条件にする関数では、別名の変数（`dmgErr` 等）で受けて返す分岐が、Rollback を黙って飛ばす。** 「戻り」を 2 段（状態 ＋ `InUse == 0`）で確かめるテストを全エラー経路に足すと見つかる（本サブは段 1 でこの形のまま見つけた）。
4. **新しい godoc に識別子を書くと、識別子の多重集合の比較（`--dump`）が濁る。** 分割の波では、足すコメントに識別子を書かない。
