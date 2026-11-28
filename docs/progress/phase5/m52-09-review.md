# M52-09 レビュー報告書

| 項目 | 内容 |
|------|------|
| 対象指示書 | `docs/instructions/M52-09-split-cmd-runonce.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-09-review-checklist.md` v1.0.0 |
| 対象 | ブランチ `claude/m52-09`・着手基点 `15d52a5` → HEAD `73e8ead`（`88d19e9` 段 0 ／ `bff9af2` 段 1 ／ `47bcdf3` 範囲の外のコメント ／ `a0a9743`・`73e8ead` 完了報告） |
| レビュー日 | 2026-11-02 |

---

## 総評

`runOnce` の分割は、処理の順・ログの文言・エラーの包み方・早期 return の条件・defer の順のどれも基点と一致していた。基点の `runOnce` と新しい 5 ファイルを 1 ブロックずつ突き合わせて確かめた。段 0 は prod を触る前のテストだけのコミットで、段 1 の後もテストは書き換えられていない（`git diff --stat 88d19e9 HEAD -- <2 ファイル>` は空）。並び順のテストは本物の `runOnce` → `newHTTPEntry` を通しており、テストの中で並びを組み直していない。ただし次の 3 点は「高」とする。(1) 完了報告とテストの注記が、並び順の網の厚みを言い過ぎている（隣どうしの入れ替えのうち 2 通りは赤にならないことを実測した）。(2) 分割で defer の登録が関数の外へ出たのに、その順を説明する注記が移した先の関数に残っている。(3) 範囲の外で書き換えた注記が、実際の並び（8 段）と違う「同じ順」を言い直している。

---

## 設計準拠性レビュー結果

| # | 項目 | 評価 | 所見 |
|---|---|---|---|
| 1 | 段 0 が prod を触る前にコミットされている（§4.1・§7.1-5） | ◎ | `git diff --stat 15d52a5 88d19e9` は `*_test.go` の 2 ファイル（+922）だけ。`git diff --stat 88d19e9 HEAD -- cmd/tacpendium/runonce_contract_test.go cmd/tacpendium/middleware_order_test.go` は空。段 0 のテストは書き換えられていない |
| 2 | 外形のテストの (1)〜(5)（§4.1） | ○ | (1) health ／ (2) 起動ログの並び ／ (3) ポートのフォールバックと記録 ／ (4) quit で抜けて `-wal` が消える ／ (5) `run` の周回でのリストアと同じポートでの再起動、がそろっている。標準出力の起動案内は go test のビルドでは出ないため E2E に任せている。理由は報告 §3.1 にある。IPv4 の先客は「確認不能」で、実測の根拠付き（N-4） |
| 3 | 処遇の表が全件か ・`M53-06` の段 A のテスト 8 本の扱い（§4.1） | ◎ | 30 ブロックすべてに処遇と理由がある。段 A の 8 本は名指しして安全網に数えている |
| 4 | 並び順のテストが本物の組み立てを通る（§4.2・最重要ゲート 2） | ◎ | `startOrderApp` が `runOnce` を起動し、`newHTTPEntry` の `e.Use` の並びをそのまま通っている。4.5-1（Auth を CORS の前へ）で赤になることも報告されている |
| 5 | 並び順のテストが見る範囲の主張 | **×** | 完了報告 §1 と `middleware_order_test.go:21` の注記が網羅を言い過ぎている（**高-1**） |
| 6 | 分割の前後で振る舞いが同じ（§4.3） | ◎ | 次の 6 点を照合して一致した。(a) 引数 → 設定 → 二重起動 → データの置き場 → ロガー → リストア → スキーマ → DB → 配線 → 待ち受け → 境界 → Echo → ルート → 変更の監視 → バックアップ ・デバッグ → embed → サーバ → 更新の確認 → シグナル → `runResident` の順 ／ (b) エラーの包み方（`load config:` ・`init log:` ・`migration:` ・`open db:` ・`listen:` ・`build allowed origins:` ・`build allowed hosts:` ・`web fs:`）と `asConfigProblem` の付け方 ／ (c) ログの文言と属性 ／ (d) 早期 return の条件 ／ (e) 起動の途中で失敗したときに走る defer（変更の監視 → DB）／ (f) `cfg.Server.Port` を書き換える区間（待ち受けの前だけ）。`ctx` を作る位置がロガーの初期化より前へ移ったが、`context.Background()` なので差は無い（報告 §7-5 のとおり） |
| 7 | defer の順（§4.3・最重要ゲート 3） | ○ | 実行の順は基点と同じだった（報告 §5.2 の表は正しい）。ただし、順を入れ替えても赤になるテストは無い（報告 4.5-3 (a)）。そのうえ、順の根拠を書いた注記が登録する場所から離れた（**高-2**） |
| 8 | 複雑度 ・行数（§4.4-4） | ◎ | scratchpad の gocyclo で数え直し、`runOnce` 12 ・`listenForRound` 9 を確かめた。どの関数も「30 超 または 150 行超」に当たらない |
| 9 | 識別子の多重集合（§4.4-7・最重要ゲート 4） | ◎ | `check-code-doc-refs.sh` は EXIT=0。`--dump` の基点と HEAD の差は `DOC DES-002` +1 ・`SEC DES-002 §4.4` +1 ・`SUB M52-09` +2 の 3 種 4 件だけで、報告 §5.7 と一致した。どれも段 0 のテストのコメントにある。新しい godoc には識別子が無い |
| 10 | 公開の関数の名前と型（§4.4-2） | ◎ | `package main` なので公開の API は無い。`git diff 15d52a5 -- internal web` からコメントの行を除くと 0 行になる（自分でも確かめた） |
| 11 | 移したコードを指す注記（4 系統・§4.4-3） | △ | 19 か所を追随し、`generate-code-facts.sh` の黙った消失も見つけて報告している点は良い。ただし追随した 1 か所が、実際の並びと違う記述を言い直している（**高-3**）。スクリプトの件は**中-1** |
| 12 | 新規ファイルに deletions が付いていないか（E-225） | ◎ | `boot_steps.go` ・`http_chain.go` ・`listen.go` ・`routes.go` ・`serve.go` ・2 本のテストは、どれも `+` だけである |
| 13 | ミドルウェアの並びと `DES-002` §4.4 の対応（§3.3-4） | ◎ | 8 段（`CHANGE-269`）と一致することを `02-architecture.md` 978 行・1035 行で確かめた。撤退条件 §9.3-1 には当たらない |
| 14 | 段 (ii)（`rules-work-map.md` §1.1・§2.2・§2.4） | ○ | 触った面は `cmd/` ・`internal/api/` ・`internal/service/` ・`internal/config/` ・`web/e2e/`（後の 4 つはコメントだけ）。必要なのは Go debug 全数 ・Vitest 全数 ・E2E 全数 ・常設の検査。前の 3 つは `EXIT=` と失敗件数（または passed 件数 = 総数）が報告 §6 に貼られている。`make check-windows` ・`go vet` も EXIT=0。常設の検査は §10.3（Phase D の後）へ回してあり、依頼の前提どおり指摘しない。scratchpad の出力を見たかぎり、`check-progress-log-index.sh` 以外は違反なしだった（索引の行がまだ無いのは正しい） |
| 15 | 開発者の手動確認（§7.1-6） | △ | 完了報告のどこにも欄が無い（**中-3**） |
| 16 | `cmd/tacpendium/` の外の prod ・`docs/design/` ・`followup-backlog.md` を変えていない | ◎ | 外の差はコメントだけ。`docs/design/` と `followup-backlog.md` には差が無い |

### 自分で回したもの（読み取りのみ・ファイルは書き換えていない）

```
gofmt -l cmd/ internal/                                   # 出力なし
go vet ./cmd/tacpendium/                                  # VET=0
GOOS=windows go vet ./cmd/tacpendium/                     # WINVET=0
go test -count=1 ./cmd/tacpendium/                        # ok 41.484s / EXIT=0
bash scripts/check-code-doc-refs.sh                       # EXIT=0(CHANGE-008 の 2 件＝ベースライン)
check-code-doc-refs.sh --dump の基点(製造の dump-before.txt)と HEAD の diff  # 3 種 4 件(報告 §5.7 と一致)
```

**並び順の破壊確認の追加分**（`go test -overlay` で `http_chain.go` の差し替えを渡した。リポジトリのファイルは書き換えておらず、`git status --short` は空のまま）:

```
[SecurityHeaders ⇄ RequestID]  go test -count=1 -run TestMiddlewareOrder  → EXIT=0  ok
[RequestID ⇄ Logger]           go test -count=1 -run TestMiddlewareOrder  → EXIT=0  ok
```

---

## 設計準拠性以外の指摘事項

- **コーディング規約**: gofmt と vet は緑。新しい関数と型にはすべて godoc がある。`fmt.Errorf("...: %w")` の包み方も基点と同じである。
- **命名**: `loadStartupConfig` ・`listenForRound` ・`newHTTPEntry` ・`serveRound` などは段の内容と合っている（推測で置いた名前であることは §9.2 で明示されている）。
- **テストのプラットフォーム依存**（低-1）: `runonce_contract_test.go` ・`middleware_order_test.go` には build タグが無い。それなのに、トレイの無い OS でだけ出るログの行を期待値に入れている（`runonce_contract_test.go:314`）。
- **テストの後始末**（低-2）: `TestRunContract_InAppRestoreRestartsOnTheSamePort` の 1 周目の `run` は、途中で `t.Fatal` すると止められない。
- **セキュリティ**: ミドルウェアの並び ・Host の許可リスト ・認証の掛け方に変更は無い。新しく外へ出る通信も無い（テストは `[update_check] enabled = false` で起動している）。

---

## 推奨修正（優先度別）

- 高（M52完了前に修正必須）:
  - **高-1** 完了報告 §1（21 行）・§4（146 行）と `cmd/tacpendium/middleware_order_test.go:21`。**根拠**: 報告は「隣どうしの入れ替え 7 通りをすべて赤で検出した」と書き、テストの注記は「下の各テストは、隣どうしを入れ替えたときに変わる応答を 1 つずつ見る」と書いている。しかし、8 段の隣どうしは 7 組（SH-RID ・RID-Logger ・Logger-Host ・Host-CORS ・CORS-CrossOrigin ・CrossOrigin-Auth ・Auth-UserContext）ある。報告の 7 通りのうち「Auth を CORS より前」「RequestID を HostAllowlist の後」「SecurityHeaders を HostAllowlist の後」の 3 つは隣どうしの入れ替えではない。そのうえ、**SecurityHeaders ⇄ RequestID と RequestID ⇄ Logger は入れ替えても `TestMiddlewareOrder_*` が EXIT=0 で緑**であることを `go test -overlay` で実測した（上の出力）。テストが見られない順は Auth → UserContext だけと書かれているが、実際は 3 組である。この報告は設計伝達レポート §1 へ写され、followup `middleware-chain-order-not-covered-by-tests` を閉じる根拠になる。網羅を言い過ぎたまま閉じると、後任は 3 組も守られていると読む。**直し方**: (a) 報告 §1 ・§4 の数え方を「試した入れ替え 7 通り（うち隣どうし 4 組）はすべて赤。隣どうしの SH⇄RID ・RID⇄Logger ・Auth⇄UserContext の 3 組は応答から見分けられず、赤にならない」に改め、overlay か一時の書き換えで 2 組の実測を貼る。(b) テストの注記 21〜24 行の「見ない順」に SH⇄RID ・RID⇄Logger を足し、見分けられない理由を書く（どちらも next の前にヘッダを付けるだけ ／ Logger は next の後に request_id を読む）。(c) 設計伝達レポート §1 にも同じ事実を書く。テストを足す必要は無い（順が帰結を持たない組である。足すかどうかは設計卓が決める）。
  - **高-2** `cmd/tacpendium/routes.go:120-124`（`openChangeWatcher` の中の注記）と `cmd/tacpendium/main.go:314`（`defer closeChangeWatcher()`）。**根拠**: 基点では、この注記の直下で `defer changeWatcher.Close()` を登録していた。「⇒ sqlDB の defer より後に登録し、先に閉じる」は、その登録の位置を説明する文である。分割で登録は `runOnce`（main.go:314）へ出たが、注記は登録をしなくなった `openChangeWatcher` の中に残った。登録している行には説明が無い。しかもこの順を入れ替えても赤になるテストは無い（報告 4.5-3 (a)）。⇒ 実装が変わったのに記述が旧の位置のまま残っており、テストでも検出できない。較正の基準どおり「高」とする。**直し方**: 「sqlDB の defer より後に登録し、先に閉じる」の文を main.go:314 の `defer closeChangeWatcher()` の直前へ移す（コメントの移動だけで、識別子は増えない）。`openChangeWatcher` の側には「返す閉じる関数は、呼び手が sqlDB の defer より後に defer する」と書く。
  - **高-3** `internal/api/middleware/boundary_test.go:83`。**根拠**: 本サブ（`47bcdf3`）はこの行を「★順序は cmd/tacpendium/http_chain.go と同じ(RequestID → Logger → CORS → CrossOrigin → Auth)」に書き換えた。しかし `http_chain.go` の並びは SecurityHeaders と HostAllowlist を含む 8 段であり（`CHANGE-269`・`M53-02` 以降）、「同じ」は成り立たない。旧い記述は基点から既に失効していたが、本サブが同じ行を触り、指す先を新しいファイルへ付け替えて言い直した。後任はこの行を見て、境界のテストが本番の並びを写していると読む（指示書 §1.1 が「既存の境界のテストは本番と同じ順をテストの中で組み直しており」と問題にした当のテストである）。**直し方**（コメントだけ・§2.3 の例外の範囲内）: 「本番(cmd/tacpendium/http_chain.go)の 8 段のうち、境界に関わる 5 段だけをこの順で積む(SecurityHeaders ・HostAllowlist は積まない)。本番の並びそのものは cmd/tacpendium/middleware_order_test.go が本物の組み立てで見る」の形にする。識別子は書かない。
- 中（M53着手と並行可）:
  - **中-1** `scripts/generate-code-facts.sh:270・274・284・286-287・765`。**根拠**: `/api/health` の `e.GET` は `routes.go` へ移った。次に code-facts を作り直すと §4 の `GET /api/health` の行が黙って消える。765 行の件数の検査も同じファイルを数えるため赤にならない（実査で確かめた。`docs/handover/code-facts.md:508` は今は「(main.go 直登録)」）。報告 §5.5 が自分で見つけて設計卓へ回しているのは良い。ただし、直さずに受理すると、その次の code-facts の再生成で欠落が入る。**直し方**: 設計伝達レポート §4 に「§J 行の原稿」として 5 フィールド付きで書く（受理の手番の再生成より前に直すよう明記する）。直す場所は報告 §5.5 のとおり（`main.go` → `routes.go`。表記も合わせる）。
  - **中-2** 完了報告 §7-3（空の `TACPENDIUM_PORT` を「環境変数から来た」と見なす件）と `runonce_contract_test.go` の `FallbackFromEnvPortIsNotPersisted/empty_env`。**根拠**: 設定の読み込みは空の値を無視して設定ファイルのポートを使う。一方で記録の判定は `os.LookupEnv` の ok だけを見る。食い違いがあり、怪しい振る舞いをテストで固定した形になっている。報告 §8 は設計伝達レポートの §1 に挙げるだけで、`M52-10` への申し送り（§4）にも followup の候補にも入れていない。**直し方**: 設計伝達レポート §4 に、followup の候補（または `M52-10` で一緒に見る項目）として原稿を書く。テストの注記にも「直すときはこのサブテストの期待を改める」と 1 行足す。
  - **中-3** 完了報告（全体）。**根拠**: 指示書 §7.1-6 とチェックリスト §4 は、開発者の手動確認（Windows の配布物で起動し、トレイの「ブラウザで開く」・「終了」を試す）を完了報告に記録するよう求めている。しかし報告には、その結果を書く欄も「未実施」の記載も無い。§9 ・§10（Phase B〜D）の欄にも割り当てられていない。**直し方**: 「§7.1-6 手動確認」の節を設け、開発者の確認待ちであることと、確かめる手順（`make build-windows` → 起動 → トレイの 2 項目）を書く。結果は受理の前に埋める。
- 低（将来対応）:
  - **低-1** `cmd/tacpendium/runonce_contract_test.go:314`（および `middleware_order_test.go` 全体）。**根拠**: build タグが無いのに、トレイの無い OS でだけ出る `no notification-area icon on this platform` の行を期待値に入れている。Windows で `go test` を回すと、テストの goroutine から本物のトレイを起動しようとする。CI は ubuntu だけで、`http_contract_test.go` にも同じ前例があるため「低」とした。**直し方**: `//go:build !windows` を付けるか、期待値のその行を OS で分ける。分けない場合は、ファイルの冒頭の注記に「Linux（トレイの無い OS）で固める」と書く。
  - **低-2** `cmd/tacpendium/runonce_contract_test.go:653-`。**根拠**: 1 周目の `run(bootState{})` は、`startRound` と違って `t.Cleanup` で止めていない。リストアを要求する前に `t.Fatal` すると、goroutine がポートと DB を握ったまま残り、後のテストへ響きうる。**直し方**: `run` は restarter を外へ出さないので、Cleanup で 1 周目を止める手が無い。1 周目が返っていなければ、Cleanup で `POST /api/backups/restore` を送らずに待ち受けを閉じる方法も無い。⇒ 1 周目だけは `startRound` ＋ `rs.pending()` で `run` と同じことを組み立てる（`run` の本体は 2 行）か、少なくとも注記に「途中で落ちると後続のテストへ響く」と書く。
  - **低-3** `cmd/tacpendium/listen.go:16`。**根拠**: godoc の「移った先のポートは cfg と restarter へ書き」は、restarter へは移らなかったときも常に実ポートを書く（`rs.setPort(actualPort)` は無条件）実装と少しずれる。**直し方**: 「実際のポートを restarter へ控え、移ったときは cfg にも書き、条件を満たせば設定ファイルへも記録する」の順に直す。
  - **低-4** `cmd/tacpendium/http_chain.go:76`。**根拠**: 「⇒ serve.go の newEchoServer で渡す(http_entry.go)」では、`newEchoServer` の定義がどちらのファイルにあるかが読み取りにくい（定義は `http_entry.go`、呼ぶのは `serve.go`）。**直し方**: 「serve.go が newEchoServer(http_entry.go)へ渡す」の形にする。

---

## 良かった点

- **分割の前後で振る舞いが変わっていない**。処理の順・エラーの文言・ログ・早期 return・defer の順を 1 ブロックずつ照合して一致した。`openChangeWatcher` が閉じる関数を常に返すようにした件は、走る中身が同じであることも含めて自分から報告している（§7-4）。
- **段 0 を本物の `runOnce` ／ `run` で固めた**。プロセスの状態（引数 ・環境変数 ・既定のロガー ・カレントディレクトリ）を使い捨てに切り替える足場が丁寧で、`-count=1` の 3 回を段の前後で貼っている。並び順のテストを段 0 に置けることを先に確かめてから Plan で示したのも良い。
- **4.5-2 ・4.5-3 の破壊確認で「赤くならなかった」ことを正直に書いた**。4.5-3 (a) は「検出するテストは無い」と書き、代わりに (b) の補いを置いている（`retrospective-digest-verify-and-report` の「緑のままだったら何を見ていたのかを書く」に沿う）。
- **段 1 のコミットメッセージの行数の誤り（86 行）を、報告で自分から正した**。
- **範囲の外の黙った消失（`generate-code-facts.sh`）を自分で見つけ、直し方まで添えて回した。** 系統 (3)（素のファイル名）の走査が効いた例である。
- 識別子の多重集合の差を、段 0 のテストを外した比較で「分割による差 0」と切り分けた手順が再現可能である。

---

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- Windows の配布物での起動 ・トレイの操作（§7.1-6）は確かめていない（Linux のコンテナであるため）。
- E2E 全数 ・Vitest 全数 ・`make test-go-debug` は自分では回していない。完了報告 §6 の貼り付けと、scratchpad に残った製造の出力（`e2e-exit.txt` の `E2E_EXIT=0` ほか）で判定した。
- 不明: 指示書 §7.4 の設計伝達レポートは、まだ `docs/handover/design-reports/` に無い。Phase D で作るものと判断し、指摘の対象にしていない。高-1 ・中-1 ・中-2 の直し方は、そのレポートが作られる前提で書いた。

---

## 取り込み結果（自動トリアージ）

製造が Phase C で記入した（`/implement_plan_full`）。**「高」の不採用は 0 件**。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 | **採用** | 実装を読んで確かめた。RequestID は next の前にヘッダと文脈へ ID を載せ、Logger は next が返った後に ID を読む。⇒ SecurityHeaders ⇄ RequestID ・RequestID ⇄ Logger は応答から見分けられない。完了報告 §1 ・§3.1 ・§4 と `middleware_order_test.go` の注記を「隣どうし 7 組のうち 4 組を検出、見分けられない 3 組」へ訂正した（テストの期待値は変えていない） |
| 高-2 | **採用** | `main.go` の `defer closeChangeWatcher()` の直前へ、順の理由と「入れ替えてもテストは赤にならない」を書いた。`routes.go` の注記は「呼び手(runOnce)が登録する」へ直した |
| 高-3 | **採用** | `boundary_test.go` の注記を「8 段のうち、ここで積む 5 段の相対順と同じ」へ直した |
| 中-1 | **採用** | 設計伝達レポート §4 に、code-facts を作り直す前に `generate-code-facts.sh` を直す原稿を書く（スクリプトは指示書 §2.2 の範囲の外のため、製造は直さない） |
| 中-2 | **採用** | 空の `TACPENDIUM_PORT` を、設計伝達レポート §4 の followup の候補と `M52-10` への申し送りへ入れる（直すかは設計卓 ・開発者が決める。テストは今の振る舞いを固定したまま） |
| 中-3 | **採用** | 完了報告 §7.1 に手動確認の欄を足した（開発者の確認待ち） |
| 低-1 | 不採用 | 既存の `http_contract_test.go`（`M53-06` 段 A）も build タグなしで `runOnce` を起動しており、同じ前提に立っている。Windows で `go test` を回す経路（CI ・`make check-windows`）は build と vet だけで、テストを走らせない。段 0 のテストに手を入れると「段 1 で段 0 を書き換えない」の確かめが濁るので、ここでは足さない |
| 低-2 | 不採用 | 1 周目の `run` が止まらないのは、テストが別の理由で既に落ちたときだけである。`go test` の `-timeout` が最後の歯止めになる。直すには `run` に口を足す必要があり、prod の変更になる |
| 低-3 | **採用** | `listen.go` の godoc を「実際に使うポートは常に restarter へ控える。移ったときは cfg へも書く」へ直した |
| 低-4 | **採用** | `http_chain.go` の注記を「serve.go の serveRound が呼ぶ newEchoServer(定義は http_entry.go)」へ直した |

- 取り込みで変えたのはコメントだけである（Go の差のうち `//` 以外の行は 0）。取り込みの後に `go test -count=1 ./cmd/tacpendium/ ./internal/api/middleware/` を 3 回（EXIT=0 ・FAIL 0）、`make test-go-debug`（EXIT=0 ・FAIL 0 ・ok 73）を回した。
- 再レビューは行わない（往復 1 回目で、「高」はすべて採用した）。
