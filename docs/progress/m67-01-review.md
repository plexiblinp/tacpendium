# M67-01 レビュー報告書

> レビュー担当＝`tacpendium-reviewer`（fresh subagent。メイン会話の文脈を持たない）。対象 HEAD `a195f32`・着手基点 `0af9dfa`。本文はレビュー担当が最後のメッセージで返した全文を、呼び手（製造）が保存したもの。作業ツリーの指紋は起動の前後で一致（`ff647877…`）。

## 総評

指示書の最重要ゲート 5 つ（000018 だけを足す ・利用者スコープ ・利用者の削除 ・`VAL-PC01`〜`06` ・版 ・ゴミ箱 ・CSV ・集計の口を足さない）は、コード上ではすべて満たしています。マイグレの down は忠実で、往復の契約テストと破壊確認 3 つもあり、他の利用者の 404 は本文まで一致するところまでテストで見ています。段 (ii)（Go の debug タグ全数 ・Vitest 全数 ・E2E 全数）は EXIT= と件数つきで貼られています。E2E の赤 1 本は着手基点の時点で既に赤く、本サブの差分とは関係ありません。

一方で、**利用者の削除で「何が消えるか」を列挙しているコメントや godoc のうち 5 か所が、M61-01 の時点の「タグ ・プリセット」のままです**。DTO の応答の形を書いた godoc もこれに含まれます。較正の基準に従い「高」に置きます。ほかに、完了報告がまだ存在しない設計伝達レポートを「書いた」と過去形で参照している点を「中」に置きます。

## 設計準拠性レビュー結果

### チェックリスト §1 中身

| 項目 | 評価 | 判定 | 所見 |
|---|---|---|---|
| §3.3-1〜7 の結果が報告にあるか | ◎ | OK | 完了報告 §2 に 7 項目すべてあります。disk の末尾が 000017 で、撤退条件 1〜3 のどれにも当たらないことも書かれています。 |
| スキーマが §4.1 のとおりか | ◎ | OK | 5 表 ・FK ・CASCADE ・tier と group_kind の CHECK ・索引 5 本があり、`version` と `deleted_at` は持っていません。キャラへの FK は NO ACTION で、`combos.character_id` と揃えた旨が書かれています。索引は指示書より細かくしています（並びの列まで含めている）が、§4.1 の範囲内の詳細化です。 |
| API が §4.2 ・§9.4-1 のとおりか | ◎ | OK | 5 経路、新しい順（`created_at` 降順 ・`id` 降順）、`total`、428 ・404 ・204、camelCase、丸ごと保存（1 トランザクション）。`count` を足しているのはコンボの一覧と同じ形です。 |
| 検査が §4.3 ・§9.4-2 のとおりか | ○ | 軽微 | 境目（2000/2001 ・20/21 ・50/51）のテストがあります。`groupKind` を `VAL-PC01` に含めたのは指示書の表の外ですが、別の番号を使わなかった理由（§9.1）が書かれていて妥当です。中-2 に軽微な指摘が 1 つあります。 |
| 利用者の削除が §4.4 のとおりか | △ | 重大でなく高 | 動作（明示の削除 ・件数の口 ・ダイアログ 5 言語 ・他の利用者の記録が残る）は正しく、テストも揃っています。ただし、「何が消えるか」を述べる周辺のコメントや godoc 5 か所が古いままです（高-1）。 |
| Tier の定数がバックエンドとフロントで同期しているか | ○ | OK | `player_compare_sync_test.go` が TS を読み、値と並びを突き合わせています。`check-enum-sync.sh` の対象から外した理由（`"below"` の誤検出）は `model/player_compare.go` の冒頭に書かれており、`.claude/rules/enum-sync.md` の型に沿っています。 |

### チェックリスト §2 破壊確認 ・手動確認 ・全数 ・ドキュメント

| 項目 | 評価 | 判定 | 所見 |
|---|---|---|---|
| 破壊確認 3 つと戻した後の `git status --short` | ◎ | OK | 完了報告 §5.3 に 3 つの赤の出力があり、戻した後の `git status --short` が空であることと、`sha256sum -c` が OK であることが貼られています。 |
| 開発者の手動確認（§7.1-4 (a)(b)） | △ | 質問 | (a) と (b) は「製造が API で確かめた」に留まり、開発者自身の確認はまだです（§6 に明記）。(b) の画面からの確認は E2E で代わりにしています。開発者の手番として残っている状態です（質問-1）。 |
| 段 (ii) の全数（`E-125`）・基準値（`E-934`）・`m61-01` を段 (i) で回したか | ◎ | OK | 次の 3 点がすべて揃っています。<br>・基準値は編集の前に取っている（Go 0 FAIL、Vitest 4962、E2E 665 passed ・1 failed）。<br>・段 (ii) の結果が基準値と同じ（Go debug EXIT=0 ・FAIL 0、Vitest EXIT=0 ・4962、E2E EXIT=2 で赤は基準値と同じ `m56-05` の 1 本）。<br>・`make e2e-only P=m61-01-user-delete` が EXIT=0（4 passed）。 |
| `docs/design/` ・`followup-backlog.md` ・`go.mod` ・`web/package.json` を変えていないか | ◎ | OK | `git diff --stat 0af9dfa` で確かめました。設計伝達レポートはまだ作られていません（中-1）。 |
| Plan の承認の引用 ・progress-log の索引行 | ◎ | OK | 完了報告 §1 に逐語で引用されています。progress-log の索引行もあり、`check-progress-log-index.sh` は EXIT=0 です。 |

### その他の確認

- **E-225（新規ファイルの deletions）**: `git diff 0af9dfa --numstat` で deletions が 0 でないのは既存の 10 ファイルだけでした。新規（A）の 16 ファイルの deletions はすべて 0 です。
- **Stop フックの結果ファイル**: `tmp/stop-checks-result.md` の HEAD は `69d3eb5` で、対象の HEAD `a195f32` と一致しません。ただし差分は `a195f32` で完了報告を 24 行直しただけで、ソースには触れていません。また、完了報告にはこの結果ファイルを貼っていません（低-3）。
- **段 (ii)**: `rules-work-map.md` §2.2 ・§2.4 の要件は満たしています。

## 設計準拠性以外の指摘事項

- **セキュリティ**: 利用者スコープは repository のすべての SQL が `user_id` で絞っています。`Delete` は所有を確かめてから子を消します。`deleteChildren` の `sessionCond` は内部の定数だけを組み立てており、利用者の入力は入りません。SQL インジェクションの経路は見当たりません。
- **DoS 避け**: `VAL-PC05` を先に見て、超えていればほかの検査を走らせません。良い作りです。ただし本文の大きさそのものの上限は Echo 側の設定に依存します。既存の API と同じ扱いなので指摘はしません。
- **規約**: エラーは wrap され、godoc も付いています。JSON は camelCase、定数は model と constants に置かれ、import 順の検査も EXIT=0 です。
- **i18n**: en の `"{{sessions}} player comparison records"` は 1 件のときも複数形になります。ただし既存の `counts` も単複を分けていないので、それに揃えた形です（低-2）。

## 推奨修正（優先度別）

### 高（M67 完了前に修正必須）

**高-1　利用者の削除で「消えるもの」を列挙するコメント ・godoc 5 か所が M61-01 のまま（撤回済み ・失効した記述が残っている）**

実装（`service/user/delete.go`）は、他プレイヤー比較の記録とその子 4 表も明示的に消し、件数の口が `playerCompareSessions` を返すようになりました。しかし次の 5 か所は「タグ ・プリセット」だけを挙げたままです。テストでは検出できず、次のサブ（M67-02 等）がそのまま前提として写す型の失効です。

1. `internal/api/user/delete.go:33` — `DeletionPreview` の godoc「応答は 200 { tags, myCombos, presets, deletable, reason }」に `playerCompareSessions` がありません。**DTO の応答の形の注記が古い**ので最優先です。直し方は `{ tags, myCombos, presets, playerCompareSessions, deletable, reason }` にすることです。
2. `internal/repository/user/repository.go:17-19` — 「紐づくタグ ・プリセットは呼び手が同じトランザクションで先に明示的に消す」。ここに「・他プレイヤー比較の記録（M67-01）」を足してください。
3. `internal/api/user/routes.go:7-9` — 「消すとその人のタグ ・プリセットも消える。⇒ 何が消えるかを先に見せる口」。他プレイヤー比較の記録も消えることを書き足してください。
4. `web/src/features/user/UserDeleteList.tsx:96` — 「消すと、その人のタグ ・マイコンボの登録 ・カスタムプリセットも消える」。他プレイヤー比較の記録を足してください。
5. `web/src/features/user/UserManagement.tsx:48-49` — 「tags / presets が ON DELETE CASCADE で users を参照しており、消すとその人のタグ ・プリセットも消える」。player_compare_sessions も CASCADE で users を参照していることと、明示的に消すことを足してください。

根拠: 完了報告 §3.5 は「画面（確認ダイアログの 1 行を除く）を変えていない」と書いており、4・5 はコメントだけの変更で済みます。画面の振る舞いは変わりません。

### 中（M68 着手と並行可）

**中-1　完了報告と progress-log が、まだ存在しない設計伝達レポートを「書いた」と過去形で参照している**

- 箇所: `docs/progress/M67-01-completion-report.md` の 3 か所。
  - §3.4-2「コードの注記と設計伝達レポートに書いた」
  - §3.5「設計伝達レポート §4 に原稿を書いた」
  - §3.3「`check-code-doc-refs.sh` の ALLOW …」の前提
- progress-log の索引行の「設計伝達レポート §4」も同じです。
- 根拠: `git diff --stat 0af9dfa` と未追跡ファイルを確かめましたが、設計伝達レポートはありません。`implement_plan_full.md` 373 行は「済み」と書いてよいのはその作業を終えた後だけだと定めており（`D-510` と同型）、これに当たります。
- 直し方: 次のどちらかにしてください。
  - Phase D で設計伝達レポートを作ってから、文言を確かめ直す。
  - いまの文言を「設計伝達レポート §4 に書く（Phase D）」という未来形に改める。
- あわせて、`forward-compat-table-coverage-guard` の §J の原稿は、レポートができるまで完了報告の末尾に置いてください（`implement_plan_full.md` 525 行の規定どおり）。

**中-2　`VAL-PC05` の項目数超過で、値域外のグループの issue の順が非決定的**

- 箇所: `internal/service/playercompare/service.go:262-270`。`otherGroups` が map を走査しており、値域外のグループが 2 つ以上あって、それぞれ 50 件を超えると、`issues[]` の順が実行ごとに変わります。
- 影響: 実害は小さいですが、応答の順が揺れると後続の golden やテストが不安定になる芽になります。
- 直し方: `otherGroups` の戻り値を `sort.Strings` で並べてください。

**中-3（質問を兼ねる）　SUPP-001 §5.5.2 の「利用者の行を持つ表を新しく作ったら前進の検査の表の一覧へ足す」を満たしていない**

- 製造の説明（始端が v9 で固定されていて 5 表が存在しないため、`checkForwardCompat` が前の指紋 0 件で `Fatalf` する）は、`forward_compat_v010_test.go:479-484` で確かめたとおり正しいです。設計書の規則がいまの検査の形では満たせない、という設計間の不整合です。
- followup `forward-compat-table-coverage-guard` の閉じる時期は「次にマイグレで表を足すサブ」と書かれており、それが本サブです。
- 本サブで閉じる（「スキーマの全表 ＝ 一覧 ∪ 除外リスト」を主張するテストに、5 表を除外の理由つきで載せる）か、送るかは設計卓の判断です。
- 直し方: 設計伝達レポート §4 の原稿に、「本サブは閉じなかった。送り先は〇〇」を明記してください。

### 低（将来対応）

**低-1　依存が無いときの誤りが、スナップショットの後で起きる**

- 箇所: `internal/service/user/delete.go`。`playerCompare` が nil のときの誤りは、tx の中の `counts` で初めて出ます。そのため、配線の誤りのときもスナップショットが取られてから失敗します。
- 影響は無害で、配線の誤りは `depcheck` が警告します。`notationSvc` と同じく、スナップショットの前に nil を確かめると一貫します。

**低-2　en のロケールが単複を区別しない**

- 箇所: `web/src/locales/en.json` の `user.delete.playerCompare`。1 件のときも「1 player comparison records」になります。
- 既存の `counts` に揃えた形なので、直すなら `_one` / `_other` で `counts` とまとめて直してください。

**低-3　Stop フックの結果ファイルを完了報告に貼っていない**

- `tmp/stop-checks-result.md`（HEAD `69d3eb5`）を、取り込みの後の HEAD で貼り直すと、§2.4 の照合が楽になります。

## 良かった点

- **404 の検査**: 他の利用者の 404 を、ステータスだけでなく「存在しない記録と応答の本文まで一致すること」で見ています。存在を漏らさないという要件を正面から検査しています。
- **既存テストの強化**: M61-01 の `snapshotOthers` に 5 表を足したことで、既存の利用者の削除のテストがすべて「他の利用者の記録が残る」も見るようになりました。
- **契約テスト**: v17 に利用者の行を仕込んで v18 へ上げ、5 表に行を入れて down し、v17 と全表 ・全行で突き合わせています。CHECK と CASCADE も PRAGMA と実際の接続で固定しています。
- **破壊確認**: 3 つとも、どこを壊したら何が赤になるかを逐語で示しています。`git checkout` が deny されているため scratchpad へ写して戻しており、その手順と戻した証拠（`git status --short` が空 ・`sha256sum -c` が OK）が揃っています。
- **確認ダイアログの文言**: 既存の文を変えずに別の 1 行にする判断を、Vitest と E2E が一字一句で比べている事実から導き、Plan で開発者に問うています。
- **基準値の赤**: E2E の赤 1 本を基準値の時点で捕まえていたので、本サブ由来の赤が 0 だと言い切れています。
- **API の形**: GET の中身をそのまま PUT へ送れる形（`targetIndex` を応答の並びでの添字にする）を設計し、往復のテストで保証しています。

## 制約事項

- 本レビューは、コード上で判定できる範囲だけを対象にしています。実際の動作確認 ・パフォーマンス ・実機テストは別途必要です。
- 不明: 開発者の手動確認 (a)(b) の結果は判断できません（完了報告上はまだ）。
- 自分で回したもの（作業ツリーは変えていません。前後の `git status --porcelain` はどちらも空でした）:
  - `go test -count=1 ./internal/api/playercompare/ ./internal/service/playercompare/ ./internal/repository/playercompare/ ./internal/service/user/ ./internal/api/user/ ./internal/model/ ./cmd/tacpendium/` → EXIT=0（7 パッケージすべて ok、FAIL 0）
  - `go test -count=1 ./internal/infra/migration/ -run 'M6701|AllTablesExist|HEAD_DownUp|SHA256'` → EXIT=0
  - `bash scripts/check-migration-license.sh` → EXIT=0（違反なし）
  - `bash scripts/check-enum-sync.sh` → EXIT=0（ベースラインどおり）
  - `bash scripts/check-code-doc-refs.sh` → EXIT=0（ALLOW 14 件）
  - `bash scripts/check-import-order.sh` → EXIT=0
  - `bash scripts/check-browser-storage-keys.sh` → EXIT=0
  - `bash scripts/check-e2e-watch.sh` → EXIT=0
  - `bash scripts/check-progress-log-index.sh` → EXIT=0
  - `bash scripts/check-artifact-integrity.sh` → EXIT=0
  - `bash scripts/check-md-emphasis.sh docs/progress/M67-01-completion-report.md` → 検出 0 行（EXIT はパイプの後ろの値なので参考値）
  - `git diff 0af9dfa --numstat | awk '$2>0'` → 既存の 10 ファイルだけ
- `make e2e` と `make test-web` は回していません（指示どおり。結果は完了報告の貼り付けで判定しました）。
