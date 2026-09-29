# M42-06 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M42-06-backup-api-guard-and-repeat.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M42-06-review-checklist.md` v1.0.0 |
| 対象差分 | `git diff 79f3929`（HEAD `bd04777`。実装コミット `e803a39` ＋ 完了報告 Phase A 分） |
| 完了報告 | `docs/progress/M42-06-completion-report.md`（§7・§9・§10 はプレースホルダ。E2E 全数は走行中で、結果は §10 に貼られる予定） |
| レビュー日 | 2026-09-26 |

## 総評

(A) は `net/http.CrossOriginProtection` を `e.Use` で全経路に掛ける形で、開発者が Plan で決めたとおりに入っている。ルートの登録から自分で数え直した書き込み系の API は 53 本（本番 50 ＋ debug 3）で、完了報告 §1-1 の表と一致した。multipart の 2 本と本文なしの POST 9 本も含め、経路で絞らない形なので、決めた形の中で穴は見つからなかった。
(B) はサーバ側（`PRAGMA data_version` の専用の接続）と画面側（開き直すまで押せない）の二段で、Plan の決定どおりである。実 DB と実 `VACUUM INTO` のテストで、手動の世代数を超えて押しても押し出されないことを確かめている。
重大（§8）はゼロ。ただし次の 3 点は受理の前に直しておきたい。main.go の配線そのものを見張るテストが無いこと、完了報告 §3 が走行前の E2E 全数を「緑」と書いていること、GET で書く経路の as-built の記述が `updated_at` の更新に触れていないこと。

## 設計準拠性レビュー結果

| # | 観点（チェックリスト） | 評価 | 所見 |
|---|---|---|---|
| 1-1 | 書き込み系の API の全数の表とルートの登録の一致 | ◎ | `grep -rnE '\.(POST\|PUT\|PATCH\|DELETE\|Any\|Match\|Add)\(' internal/api cmd --include='*.go'`（テスト除く）で数え直した。`routes.go` 以外での登録は 0 件（main.go ・restart.go のヒットは `slog.Any` ・`time.Add`）。ファイル別の内訳は combo 9 ・setup 10 ・punish 8 ・preset 4 ・auth 3 ・tag 3 ・debug 3 ・backup 2 ・comboio 2 ・intake 2 ・move 2 ・notice 2 ・user 2 ・config 1 で、計 53＝§1-1 の 50 ＋ D1〜D3 と一致した |
| 1-2 | 全経路で他のサイトから送れる形が拒まれるか（multipart を含む） | ◎ | `cmd/tacpendium/main.go:585` の `e.Use(mw.CrossOrigin())` は経路で絞らない。代表 3 経路 × 本文 4 形 × ヘッダ 3 組の 36 通りと、PUT ・PATCH ・DELETE、same-site の別ポート、境界テストの 7 経路で 403 を固定している（`cross_origin_test.go`・`boundary_test.go`） |
| 1-3 | 書き込みの処理に入る前に止まるか | ○ | ハンドラの呼び出し回数 0 を数えている（データの不変を直接は見ていないが、ハンドラ未到達で十分と判断する）。**ただし main.go の配線を見張るテストは無い**（中-1） |
| 1-4 | GET で書き込む経路 | ○ | 完了報告は `GET /api/combos/:id/recipe` を挙げ、対象外とした。自分でも GET 33 本を当たり、他に書き込む GET は見つからなかった（`ResolveSetupRecipe` はハンドラから呼ばれていない）。**ただし記述が `updated_at` の更新に触れていない**（中-3） |
| 1-5 | CORS の前提が HEAD で成り立つか | ◎ | `cors.go` は許可 Origin にだけ `Access-Control-Allow-*` を返す。本サブはこの前提に依存しない形（サーバ側で PUT ・PATCH ・DELETE も拒む）で、テストもある |
| 2-1 | 同じアプリの画面と LAN の IP の画面が通るか | ◎ | `TestCrossOrigin_AllowsLegitimateWrites` の 8 通り（127.0.0.1 ・localhost ・代表 LAN IP ・副 NIC ・Vite の proxy ・`Sec-Fetch-Site` same-origin ／ none ・Origin なし）× 本文 5 形。`web/vite.config.ts:41,62` の `changeOrigin: false` も確かめた。LAN の実機は未確認で、完了報告 §1-3 と §8 に開発者への依頼として書かれている（「推測」の明示あり） |
| 2-2 | 簡易パスワードの挙動 | ◎ | `auth_test.go` は配線 1 行の追加だけで、期待値は不変。同一オリジンの未認証が 401 のままであること、プリフライトがパスワード有効でも 204 であることを固定している |
| 2-3 | 既存テストの期待値 | ○ | `TestBoundary_ForeignOriginNonGETIsProcessedWithoutCORSHeaders`（200）を 403 へ改めた。チェックリスト §8 の文言には触れるが、CHANGE-250 が変える振る舞いを固定していたテストそのものであり、完了報告 §2-3 に理由がある。重大とは判定しない（低-1 で設計卓の確認を求める） |
| 3-1 | (B) が Plan の決定どおりか | ◎ | 「変更なしなら取らない」＋「開き直すまで非活性」＋「失敗時は押せるまま」の三点とも、`service.go` と `SettingsSectionData.tsx` にそのまま入っている |
| 3-2 | 連打で手動の世代が押し出されないか | ◎ | `TestService_CreateSkipsWhenUnchanged`（`ManualGenerations+2` 回押しても手動は 1 本）。E2E も手動の一覧が変わらないことを見ている |
| 3-3 | DB が変わった後は取れるか | ◎ | Go（INSERT の後に新しいものが取れ、行数 4）と E2E（タグを消した後）の両方にある |
| 3-4 | 取らなかった理由の表示・問い合わせを促す文言が無いこと | ◎ | `settings-backup-unchanged`。Vitest が「問い合わせ ／ 配布元」を含まないことまで見ている |
| 4 | テスト（§5 の各行 ・拒む／通すの両側 ・破壊確認 ・全数） | ○ | 破壊確認は型の通る `&& false` で行い、赤の行は狙った拒む側 5 本だけだった（(A)）。(B) も同様。全数のうち Go ・Vitest は `EXIT=` と失敗件数がある。**E2E 全数と常設の検査の全数はまだ無い**（§10 待ち。中-4） |
| 5-1 | Plan の承認の引用 | ◎ | 完了報告 §0 に AskUserQuestion の回答が逐語で引用されている |
| 5-2 | CHANGE-250 §2 の as-built の突き合わせ | ○ | 完了報告 §6 に a〜d の表がある。a の GET の例外の記述に不足がある（中-3） |
| 5-3 | 「N 件」の実数一致 | ◎ | 53 ・50 ・9 ・2 ・36 ・7 ・254 か所 ／ 48 ファイル（`grep -rnE "request\.(post\|put\|patch\|delete)\(" web/e2e`）・`extraHTTPHeaders` ／ `newContext` 0 件は、いずれも再計数で一致した |
| 6 | 規約（wrap ・ctx ・godoc ・camelCase ・列挙同期 ・依存） | ◎ | `bash scripts/check-enum-sync.sh` → EXIT=0（再実行）。`go.mod` ・`go.sum` ・`web/package.json` ・`migrations/` の差分は空。JSON タグ `created` は camelCase |
| 7 | ドキュメント（progress-log ・followup ・design ・emphasis ・併せて更新 ・設計伝達レポート） | △ | `docs/design/` ・`docs/handover/` の差分は空。`check-md-emphasis.sh docs/progress/M42-06-completion-report.md` → EXIT=0 ・検出 0 行（再実行）。「■ 併せて更新が要るもの」（§8）もある。**`progress-log.md` の追記と設計伝達レポートはまだ無い**（Phase D 予定。中-4） |

**E-225（新規ファイルの deletions）**: `git diff --stat 79f3929` 上、新規の 4 本（`cross_origin.go` 43+ ・`cross_origin_test.go` 219+ ・`change_watcher.go` 65+ ・`change_watcher_test.go` 85+）と完了報告（286+）に deletions は無い。deletions がある 36 行はいずれも既存ファイルで、内容は完了報告 §2-1 の説明と一致した。

**自分で回したもの**:

```
$ go test -count=1 ./internal/api/middleware/ ./internal/service/backup/ ./internal/api/backup/ ./internal/infra/db/ > go.txt 2>&1; echo "EXIT=$?"
EXIT=0
ok  	github.com/plexiblinp/tacpendium/internal/api/middleware	0.020s
ok  	github.com/plexiblinp/tacpendium/internal/service/backup	0.124s
ok  	github.com/plexiblinp/tacpendium/internal/api/backup	0.008s
ok  	github.com/plexiblinp/tacpendium/internal/infra/db	1.059s
$ go vet ./internal/api/middleware/ ./internal/infra/db/ ./internal/service/backup/ ./cmd/tacpendium/   → EXIT=0
$ bash scripts/check-enum-sync.sh                                                               → EXIT=0
$ bash scripts/check-md-emphasis.sh docs/progress/M42-06-completion-report.md                   → EXIT=0 ／ 検出: 0 行
```

（E2E ・playwright は指示どおり起動していない。）

## 設計準拠性以外の指摘事項

- **セキュリティ（守れる範囲の限界）**: DNS rebinding と、Origin も `Sec-Fetch-Site` も送らない古いブラウザは守れない。`cross_origin.go` の godoc に明記されており、Plan の範囲内である。指摘はしない。
- **起動時の失敗の扱い**: `NewChangeWatcher` の失敗で `runOnce` がエラーを返し、起動が止まる（`cmd/tacpendium/main.go:656-659`）。一方でサービス側は「読めなければ取る」安全側で作られており（`ChangeToken` が nil ／ エラーのとき）、補助機能のために起動を止める設計と釣り合っていない（低-2）。
- **エラー文面の言語**: `messageCrossOriginRejected` は英語で、同じパッケージの他の API エラー（例＝`"リストアのため再起動しています"`）は日本語である。画面は code から文面を組むため実害はない（低-3）。
- **コメントの範囲の表現**: `internal/model/api_error.go:67` と `web/src/constants/api-error.ts` は「/api の入口で拒んだ」と書く。実際は `e.Use` で全経路に掛かる（完了報告 §6-a もそう書いている）。静的配信は GET だけなので実害はない（低-4）。

## 推奨修正（優先度別）

- 高（M42完了前に修正必須）:
  - なし。
- 中（M43着手と並行可）:
  - **中-1 main.go の配線を見張るテストが無い**
    - 該当: `cmd/tacpendium/main.go:585`（`e.Use(mw.CrossOrigin())`）／ `internal/api/middleware/boundary_test.go:83-90`（「本番と同じ順序」を手で複製している）。
    - 想定: 破壊確認はミドルウェアの本体（`cross_origin.go` の条件）だけを壊している。main.go の 1 行を消しても、Go ・Vitest ・E2E のどれも赤にならない。E2E は Origin を送らない `request.*` だけなので、この 1 行が守りの網のすべてを担っているのに見張りが無い。
    - 修正案: E2E に 1 本足す。`request.post("/api/tags", { headers: { Origin: "https://evil.example" }, data: {...} })` が 403 `cross_origin_rejected` を返し、タグが増えないことを見る（実バイナリの配線を通る）。足したら、main.go の行を消す破壊確認で赤になることを示す。
  - **中-2 完了報告 §3 の「E2E 全数が緑」は、まだ走っていない結果を先に書いている**
    - 該当: `docs/progress/M42-06-completion-report.md:190`（§3 の 2 行目「E2E 全数（Vite 経由の同一オリジン）が緑（§4-1）」）。
    - 想定: §4-1 の E2E 行は「（Phase A 全数は §10 に貼る）」であり、参照先に出力が無い。rules-work-map §2.4 に照らすと、確かめていない主張である。E2E 全数は、Vite の proxy を通る同一オリジンの書き込みが通ることを示す唯一の実測でもある。
    - 修正案: §10 に結果を貼った時点で、§3 の参照先を §10 へ直す。結果が赤なら §3 の主張ごと改める。
  - **中-3 GET で書く経路の as-built が `updated_at` の更新を書いていない**
    - 該当: 完了報告 §1-1 末尾（l.99-101）と §6-a ／ `internal/api/middleware/cross_origin.go:18`（godoc「GET で利用者のデータを書く経路を持たない前提」）／ `internal/repository/combo/repository.go:2073-2076`。
    - 想定: `GET /api/combos/:id/recipe` がキャッシュを取りこぼしたときに通る `UpdateRecipeCache`（非 tx）は、`recipe_cache` と一緒に **`updated_at = datetime('now')` も進める**（DES-002 §6.4「`recipe_cache` と `updated_at` の非同期」にも書かれている）。報告の「正しい値でキャッシュが埋まるだけ」は不足しており、他のサイトの `<img>` 等からコンボの更新日時を進められる。設計卓は CHANGE-250 §2-a の「GET で書き込む経路を持たない前提」をこの記述から反映するため、不足がそのまま設計書へ写る。godoc の「前提」も、既知の例外を書かずに言い切っている。
    - 修正案: 完了報告 §1-1 ・§6-a に「`updated_at` も進む（非 tx 版）」を足す。`cross_origin.go` の godoc にも例外 1 本を名指しで書く。扱い（対象外のまま置くか）は変えなくてよいが、設計伝達レポート §4 の候補として挙げる。
  - **中-4 完了の前に埋めるべき項目が未了**（Phase C ／ D で埋まれば解消する。欠陥ではなく確認事項として置く）
    - 該当: 完了報告 §4-1 の E2E 全数 ／ §7 ・§9 ・§10 ／ `docs/progress/progress-log.md` の索引行（`git diff --stat 79f3929 -- docs/progress/progress-log.md` は空）／ 設計伝達レポート（`docs/handover/design-reports/` に M42-06 のものは無い）／ 常設の検査の全数（1 本目 `check-artifact-integrity.sh`）。
    - 修正案: rules-work-map §2.2 の形（`EXIT=` と失敗件数）で §10 に貼る。本数は着手時の基準値 401 に、新規 1 本を足した数と突き合わせる。
- 低（将来対応）:
  - **低-1（質問）既存テストの期待値の変更**
    - 該当: `internal/api/middleware/boundary_test.go:278-311`。
    - 想定: チェックリスト §8 は「既存のテストの期待値を変えた」を重大に挙げている。本件は、変える対象の振る舞いを固定していたテストであり、N-3 の趣旨からも外れていないと判断した。
    - 修正案: 受理の手番で設計卓がこの判断を追認するか確かめてほしい。コード側の修正は不要。
  - **低-2 補助機能の初期化失敗で起動が止まる**
    - 該当: `cmd/tacpendium/main.go:656-659` ／ `internal/infra/db/change_watcher.go:38-43`。
    - 想定: PRAGMA 1 回が失敗しただけでアプリが起動しない。サービス側は `ChangeToken` が nil なら毎回取る安全側の分岐を既に持っている。
    - 修正案: 失敗したら警告を出し、`ChangeToken: nil` で続ける。現状のままとするなら、その判断を報告に書く。
  - **低-3** `internal/api/middleware/cross_origin.go:12` の診断文が英語。他の API エラーの文面（日本語）と揃えるかを決める。
  - **低-4** `internal/model/api_error.go:67` ・`web/src/constants/api-error.ts`（CROSS_ORIGIN_REJECTED の JSDoc）・`cross_origin_test.go` 冒頭の「/api の入口」を、「全経路の入口（`e.Use`）」に揃える。

## 良かった点

- ルートの登録から数えた全数の表、本文の形の分類、正規の経路ごとの `Origin` と `Host` を、着手前にすべて実査していた。書き込み系の本数は 1 本もずれていなかった。
- 経路で絞らず `e.Use` に掛けたため、「書き込み系の API を 1 本足したら守りから漏れる」型の穴が構造上生まれない。許可 Origin の一覧（CORS）と独立させたのも正しい。副 NIC ・mDNS 名で開いた画面を壊さずに済んでいる。
- 標準ライブラリ（Go 1.25+ の `CrossOriginProtection`）を選び、依存を 0 に保った。
- 旧 `boundaryRequest` の `Host`（`example.com`）が実在しない組み合わせだったことに気付き、期待値を変えずに実際の形へ揃えた。偽の赤を「期待値を変えて」消していない。
- `data_version` について、`wal_checkpoint(TRUNCATE)` でも値が動くことを実測し、「誤りは取る側（安全側）にだけ倒れる」ことをコメントとテストの両方に書いている。専用の接続を `sqlDB` より先に閉じる `defer` の順序にも理由を付けている。
- 破壊確認で、赤になったのが狙った拒む側の 5 本だけであることを示し、通す側が緑のままであることまで見ている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- E2E 全数は走行中のため見ていない（`make e2e` ／ `make e2e-only` ／ playwright は起動していない）。§10 に貼られる結果の確認は、取り込みの手番に残る。
- LAN の実機（スマートフォン ・別の PC）からの書き込みは、クラウド環境では確かめられない（followup `cloud-env-cannot-start-lan-mode`）。開発者の実機確認が要る。
- 不明: 実機のブラウザが LAN の平文 HTTP（私用 IP）で `Sec-Fetch-Site` を送るかは判断できない。送らない場合は Origin と Host の照合に回り、テスト上はどちらでも通るが、実機では確かめていない。

## 取り込み結果（自動トリアージ）

**「高」指摘は 0 件**。したがって「高」を不採用にした指摘も無い。中・低の 8 件はすべて採用した。低-1 は、コードを変えずに記録として設計卓へ回す。

| ID | 優先度 | 採否 | 理由 ／ 対応 |
|---|---|---|---|
| 中-1 | 中 | 採用 | `web/e2e/m42-06-cross-origin-guard.spec.ts` を足した。本物のバイナリで、次の 3 点を確かめる。<br>・他のサイトの Origin からの `text/plain` の POST が 403 `cross_origin_rejected` になり、タグが増えない。<br>・本文なしの `POST /api/backups` も 403 になり、一覧の本数が変わらない。<br>・同じ画面の Origin からは作成 ・削除が通る。<br>**破壊確認**: `main.go` の `e.Use(mw.CrossOrigin())` をコメントにすると `Expected: 403 / Received: 400` で赤になった。戻すと緑になった（完了報告 §4-3） |
| 中-2 | 中 | 採用 | 完了報告 §3 の「E2E 全数が緑」を、実測（Phase A の `402 passed` ・`EXIT=0`）を貼ったうえで書き直した。Phase C の後の全数は §10 に貼る |
| 中-3 | 中 | 採用 | `GET /api/combos/:id/recipe` が `combos.recipe_cache` と `combos.updated_at` の両方を書くことを確かめた（`UpdateRecipeCache`）。これを `cross_origin.go` の godoc と、完了報告 §1-1 ・§6-a に書いた。<br>既存の振る舞いであり、本サブでは変えない（設計卓へ反映を依頼する） |
| 中-4 | 中 | 採用 | 工程どおり Phase C/D で埋めた（完了報告 §7 ・§9 ・§10、progress-log、設計伝達レポート、常設の検査の全数） |
| 低-1 | 低（質問） | 採用（記録） | 既存テストの期待値を 200 から 403 へ変えたのは、CHANGE-250 で開発者が決めた振る舞いを固定するためである。この理由は完了報告 §2-3 にある。受理の手番での追認を、設計伝達レポートで設計卓へ依頼する |
| 低-2 | 低 | 採用 | `NewChangeWatcher` が失敗しても起動を止めないようにした。警告を 1 行出し、`ChangeToken` を nil にして、比べずに毎回取る（`main.go`） |
| 低-3 | 低 | 採用 | 403 の診断文を日本語にした（「他のサイトのページからの書き込みは受け付けません」） |
| 低-4 | 低 | 採用 | `api_error.go` ・`api-error.ts` ・`cross_origin.go` のコメントを「入口のミドルウェア（`e.Use` で全経路）」へ直した |

- 再レビューの往復: 0 回（初回のみ）。
- 取り込み後は段 (ii) を回し直した（完了報告 §10）。
