# 設計伝達レポート（例外レポート） — `M42-06`（バックアップの API を他のサイトからの POST から守る ／ 手動バックアップの連打）

| 項目 | 内容 |
|---|---|
| **対象** | **親チャット（設計卓）** |
| **発信** | 製造担当 Claude Code（2026-09-26 初版 ／ **2026-09-27 改訂①＝開発者の実機確認（LAN の別の端末）で問題なし。§4-1 を更新**） |
| **指示書** | `docs/instructions/M42-06-backup-api-guard-and-repeat.md` **v1.0.0** ／ チェックリスト `docs/instructions/reviews/M42-06-review-checklist.md` v1.0.0 |
| **実装コミット** | ブランチ `claude/hopeful-lamport-d7l6u9`（push 済み）／ 着手基点 `79f3929`。主なコミットは `e803a39`（実装一式）・`2a33617`（レビュー指摘の取り込み）。そのほかは文書のみ |
| **関連** | 完了報告 `docs/progress/M42-06-completion-report.md` ／ レビュー `docs/progress/m42-06-review.md` ／ `docs/change-notes/CHANGE-250-notification.md` |
| **レビュー集計** | 高 0 / 中 4 / 低 4 ＝ 全 8 件・採用 8 / 不採用 0・「高」の不採用 0 件・再レビュー往復 0 回（上限 2） |
| **源泉** | 完了報告、レビュー報告書、CHANGE-250、指示書、同じセッションで実装したときの知識（開発者との Plan のやり取りを含む） |
| **CHANGE / マイグレ / 依存** | CHANGE の新規採番なし（250 は起票済み）／ マイグレ 0 本 ／ 新規依存 0 件（標準ライブラリ `net/http.CrossOriginProtection`・Go 1.25 以降）／ `docs/design/` の差分 0 行 ／ `followup-backlog.md` の差分 0 行 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。

- §2 は 1 件である。既存テストの期待値を 200 から 403 へ変えた件で、チェックリスト §8 の重大の文言に形式上当たる。受理か差し戻しかの判断を求める。
- 最重要は §1-1（入口の検査の as-built。`DES-002` §4.4 が失効する）と §1-2（手動バックアップの API の as-built）である。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1. 他のサイトからの書き込みを拒む入口の検査（`DES-002` §4.4 ・§4.3。CHANGE-250 §2-a ・b）

- **形**（開発者の決定＝§9.4-1 の (b)）: `internal/api/middleware/cross_origin.go` の `CrossOrigin()` が、`http.NewCrossOriginProtection()` の `Check` を要求ごとに呼ぶ。
  - `cmd/tacpendium/main.go` は **`e.Use` で全経路**に掛ける（`/api` グループではない。静的配信は GET だけなので当たらない）。
  - 順序は RequestID → Logger → CORS → **CrossOrigin** → Auth → UserContext。CORS の後ろに置くのは、OPTIONS を CORS が 204 で先に返すためである。Auth の前に置くのは、拒む要求を認証 ・ハンドラへ入れないためである。
  - `server.mode`（local ／ lan）でもパスワードの有無でも構成は変わらない。
- **判定**（標準ライブラリの逐語どおり）:
  1. `GET` ・`HEAD` ・`OPTIONS` は常に通す。
  2. `Sec-Fetch-Site` が `same-origin` ／ `none` なら通す。それ以外の値（`cross-site` ／ `same-site`）なら拒む。
  3. `Sec-Fetch-Site` が無く `Origin` が在れば、`Origin` のホスト（host:port）と要求の `Host` が一致すれば通し、違えば拒む。
  4. どちらも無ければ通す（curl 相当＝§8.2 の歯止め b、Playwright の `request`）。
- **★CORS の許可 Origin の一覧とは独立している。** 照合は一覧を使わない。
  - そのため、副 NIC の IP ・Vite の dev ／ preview の proxy（`changeOrigin:false` で `Host` と `Origin` が揃ったまま届く）でも通る。
  - 同じホストの別ポート（`http://127.0.0.1:8080` → `127.0.0.1:47318`）は拒む。
- **エラー契約**（全経路で共通）:

| 状況 | ステータス ＋ コード |
|---|---|
| 書き込み系のメソッドで、上の 2 か 3 で拒まれた | **403 `cross_origin_rejected`**（ハンドラ ・認証へ入らない） |

- 応答の実 DTO（`json.MarshalIndent` の出力）:

```json
{
  "error": {
    "code": "cross_origin_rejected",
    "message": "他のサイトのページからの書き込みは受け付けません"
  }
}
```

- **母集団**: 本番の書き込み系 50 本（`POST` ／ `PUT` ／ `PATCH` ／ `DELETE`）と debug の 3 本の全数。表は完了報告 §1-1 にある。本文なしの POST 9 本と multipart 2 本（`/api/import/csv/preview` ・`/api/import/csv`）も含む。
- **★持たせなかった分岐**:
  - 経路ごとの除外は無い（`/api/auth/*` も対象）。
  - 許可リスト（`AddTrustedOrigin`）・除外パターン（`AddInsecureBypassPattern`）は使っていない。
  - `Referer` は見ない（標準ライブラリが見ない）。
  - `Content-Type` による 415 は作っていない（開発者は (c) ではなく (b) を選んだ）。
- **守れないもの**（godoc に明記）: `Origin` も `Sec-Fetch-Site` も送らない古いブラウザ ／ DNS rebinding。
- **パスワードとの関係**: 他のサイトからの書き込みは、パスワード有効時も 401 ではなく 403 になる。同一オリジンの未認証は 401 のまま。プリフライトはパスワード有効でも 204 のまま。
- ⇒ **`DES-002` §4.4 の書き換えを依頼する。**
  - 「★許可外 Origin を、サーバ側では拒否しない（これは意図である）」と「CSRF 対策＝`SameSite=Strict` Cookie の 1 本立て」は失効した。止めない理由として挙げていた 2 経路（curl ・Vite の proxy）は、この照合では壊れない。
  - 「ミドルウェアの登録本数 ・順序」（§4.4「境界を守っているのはバインドアドレスである」の節）は 4 本から 5 本になった。
  - §4.3 へエラーコード `cross_origin_rejected`（403）を足してほしい。
- **GET の例外**（CHANGE-250 §2-a の「GET で書き込む経路を持たない前提」への補足）:
  - `GET /api/combos/:id/recipe?preset_id=` は、キャッシュの取りこぼしで `combos.recipe_cache` と **`combos.updated_at`** を UPDATE する（`internal/repository/combo/repository.go` の `UpdateRecipeCache`）。
  - 派生キャッシュであり、利用者の入力は変わらない。
  - ⇒ 前提を書くときはこの 1 本を例外として明記してほしい（本サブでは変えていない。§4-2）。

### 1-2. 手動バックアップの連打（`DES-002` §4.2.1 ・§6.3、`DES-005` §5.16。CHANGE-250 §2-c ・d）

- **サーバ**（`internal/service/backup/service.go` の `Create`）:
  - 取る前に `ChangeToken` を読む。これは `internal/infra/db/change_watcher.go` の `ChangeWatcher.Token` で、プールから 1 本借りたまま保持した接続の `PRAGMA data_version` である。
  - **今の周回で最後に取った手動バックアップ**のときと同じ値で、かつそのファイルが一覧に残っていれば（`snapshot.Find`）、**取らずに直前の手動バックアップを返す**。
  - 取る条件:
    - 再起動の直後（比べる相手が無い）
    - 値が読めない
    - `ChangeWatcher` を作れなかった（起動は止めない）
    - 前回のファイルが消えている（手で消した等）
    - 失敗の後（失敗は覚えない）
- **値の性質（実測）**:
  - 他の接続の commit で変わる。
  - 読むだけ ・自分の `VACUUM INTO`（別の接続）では変わらない（`TestService_CreateSkipsWhenUnchanged`・実 DB）。
  - **`wal_checkpoint(TRUNCATE)` でも変わる**。これは「変わった」と誤って取る側（安全側）である。稼働中に TRUNCATE を打つ経路は無い。
  - `GET .../recipe` のキャッシュの書き込みでも変わる（§1-1）。
- **API の応答**（`POST /api/backups`）:

| 状況 | ステータス ＋ 本文 |
|---|---|
| 取った | **201** `{ backup, folder, created: true }` |
| 変更が無く取らなかった | **200** `{ backup: 直前の手動バックアップ, folder, created: false }` |
| 取れない ／ 再起動を要求済み | 今までどおり（500 `backup_failed` ＋ `details.cause` ／ 409 `restore_in_progress`） |

- 応答の実 DTO（取らなかったとき）:

```json
{
  "backup": {
    "id": "manual-v9-20260926-061530.db",
    "kind": "manual",
    "schemaVersion": 9,
    "takenAt": "2026-09-26T06:15:30Z",
    "sizeBytes": 81920,
    "restorable": true
  },
  "folder": "/data/snapshots",
  "created": false
}
```

- **★持たせなかった分岐**:
  - 取らなかったときのエラーコード（409 等）は無い。
  - 時間による抑止（(b)）は無い。
  - 周回を跨いだ比較は無い（プロセスのメモリにだけ持つ）。
- **画面**（`web/src/features/config/SettingsSectionData.tsx`）:
  - 結果が「取れた」か「変更がないため取らなかった」なら、**設定画面を開き直す（データの節のコンポーネントが作り直される）までボタンを押せない**。
  - **失敗したときは押せるまま**。
  - 取らなかったときは灰色の 1 行 `settings-backup-unchanged` を出す。
    - ja「前回のバックアップ（{{when}}）から変更がないため、新しく取りませんでした。保存先: {{folder}}」
    - en「Nothing has changed since the last backup ({{when}}), so no new backup was taken. Location: {{folder}}」
    - `when` は直前の手動バックアップの日時。キーは `settings.data.backupUnchanged`。
- ⇒ **`DES-002` §4.2.1 の表へ 200 と `created` を、`DES-005` §5.16 へ表示とボタンの振る舞いを明文化してほしい。** 両節の「既知の残課題」の注記は閉じてよい。

## §2 契約・設計に反する独自判断

### 2-1. 既存テストの期待値を 200 → 403 へ変えた（チェックリスト §8「既存のテストの期待値を変えた」）

- **何に反したか**: `docs/instructions/reviews/M42-06-review-checklist.md` §8 は「既存のテストの期待値を変えた」を重大とする。§0.3 N-3 が許すのは「本文の形を直す」ことだけである。
- **何をしたか**:
  - `internal/api/middleware/boundary_test.go` の `TestBoundary_ForeignOriginNonGETIsProcessedWithoutCORSHeaders`（許可外 Origin の非 GET は 200）を、`TestBoundary_ForeignOriginNonGETIsRejectedBeforeHandler`（403 ・ハンドラ未到達 ・CORS ヘッダなし）へ改めた。
  - あわせて、同ファイルの補助関数 `boundaryRequest` の `Host` を実際のブラウザの形に揃えた（期待値は変えていない）。
- **なぜ**:
  - 旧テストは、CHANGE-250 で開発者が変えると決めた振る舞い（他のサイトからの書き込みを通す）そのものを固定していた。期待を変えずに (A) は実装できない。
  - 旧テストが止めない理由として挙げた 2 経路（curl ・Vite の proxy）は、同ファイルの他のテストと新規の `TestCrossOrigin_AllowsLegitimateWrites` が引き続き固定している。
  - レビューも重大とはせず、低-1（質問）として受理の手番での追認を求めた。
- ⇒ **受理（チェックリスト §8 の文言は「変えると決めた振る舞いを固定していたテスト」を除く、と読む）か、差し戻しかを判断してほしい。**

## §3 製造の判断

### 3-1. 開発者へ確認して確定した点

| # | 事項 | 開発者の回答（2026-09-26） |
|---|---|---|
| 1 | (A) の対策の形（§9.4-1） | 「(b) 標準ライブラリで照合 (推奨)」。途中で「自宅内LANで利用の観点から、コスパはどう思いますか？動作への影響等が気になる」と問われた。攻撃者が同じ PC のブラウザで開いた別のサイトであること、費用が約 30 行と 0 依存であること、正規の経路が通ることを説明し、改めて選んでもらった |
| 2 | (B) の連打の形（§9.4-2） | 「変更なしなら取らない＋一回押したら設定画面を開き直すまでボタン非活性」（自由記述。(a) に画面の止めを足した） |
| 3 | 失敗したときのボタン | 「失敗したときは押せるまま (推奨)」 |

### 3-2. 推測で進めた点（指示書 §9.2）

- 取らなかったときの応答を 200 ＋ `created:false` にした（エラーにしない）。
- 文言（§1-2）。
- 「開き直す」＝データの節のコンポーネントが作り直されること（再読み込み ・他の画面へ移って戻る）。
- 変更の検知に `PRAGMA data_version` を選んだ（指示書 §3.3-5 の比較。他の候補は完了報告 §1 の表）。

## §4 設計担当が未把握の残課題・申し送り

### 4-1. LAN の実機での確認 ＝ **確認済み（開発者・2026-09-27）**

- 開発者の報告（逐語）:「スマートフォンなど別の端末から、コンボの保存と手動バックアップができました。」
- **⇒ 残課題ではない。** LAN の IP で開いた画面からの書き込みは、入口の検査で拒まれない。
- 経緯: クラウド環境には私用アドレスが無く、LAN モードで起動できないため（followup `cloud-env-cannot-start-lan-mode`）、実機での確認を開発者に依頼していた。
- テストは、`Host` ＝ LAN の IP ・`Origin` ＝ 同じ、の組み合わせで 200 を確かめている。平文 HTTP の私用 IP ではブラウザが `Sec-Fetch-Site` を送らない見込みで、その場合は `Origin` と `Host` の照合に回る。

### 4-2. `GET /api/combos/:id/recipe` が `updated_at` を進める（新規登録の候補）

- **スラッグ候補**: `recipe-get-bumps-updated-at`
- **何が起きるか**: コンボ詳細の表記を別のプリセットで開くと、キャッシュの取りこぼしのとき `combos.updated_at` が今の時刻になる。「更新日時の順」の並びが変わりうる。他のサイトから GET で叩いても同じである（GET は検査の対象外）。手動バックアップの「変更の有無」は「変わった」側に倒れる（安全側）。
- **根拠**: `internal/repository/combo/repository.go` の `UpdateRecipeCache`（`UPDATE combos SET recipe_cache = ?, updated_at = datetime('now')`）。同ファイルの `UpdateRecipeCacheTx` は `updated_at` を進めない（2 本で扱いが違う）。
- **割付の候補**: 画面の並びの挙動に関わるため、コンボ一覧を触るサブ（または独立の小さな是正）。本サブのスコープ外（指示書 §1.3）。
- **新規登録**（既存行の更新ではない）。

### 4-3. 並走するサブへの注意

- 他のサイトの Origin を付けた書き込みは 403 になる。E2E の `request.*` は Origin を送らないため当たらない。`page.evaluate` の中の `fetch` で他の Origin を付けると当たる。
- `M48-02` ・`M48-03` ・`M48-05`（入口の層を触る）へ伝えてほしい。
- `M48-05`（セッション）は本サブの `CrossOrigin` の位置（CORS の後 ・Auth の前）を前提にしてほしい。

### 4-4. §J の原稿

なし（停止規律の上限に達していない）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 79f3929 -- docs/design/ docs/handover/followup-backlog.md go.mod go.sum web/package.json migrations/` は空。
- 簡易パスワード: `internal/api/middleware/auth_test.go` の全テストが期待値そのままで緑（`newAuthServer` へ `CrossOrigin` を 1 行足しただけ）。
- `internal/api/middleware/cors.go` の挙動は不変（コメント 3 行のみ）。
- `pre-restore-*` ・`set-aside-*` の扱いは不変（`internal/infra/snapshot/` の差分 0 行）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- CHANGE-250 は起票済み。as-built の反映先:
  - `DES-002` §4.4（§1-1 の全面の書き換え。登録本数 4 → 5）
  - §4.3（`cross_origin_rejected`）
  - §4.2.1（201 ／ 200 ・`created`、残課題の注記を閉じる）
  - §6.3（手動バックアップを取らない条件）
  - `DES-005` §5.16（表示 ・ボタン、残課題の注記を閉じる）
- 通知書 §2 に無かった反映事項: 画面のボタンの振る舞い（開発者の決定）・GET の例外 1 本・検査が `/api` ではなく全経路に掛かること。
- 新しい CHANGE 番号は払い出していない。マイグレは作成していない。番号は起票時に registry で採番する。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施は設計担当）。

- **ミドルウェアの単体テストは、`main.go` の配線を見張らない。** 入口の検査を足すとき、ミドルウェアを組んだテスト用のサーバでいくら拒む側を固めても、本物の起動経路から `e.Use` の 1 行が消えれば全テストが緑のままになる（レビュー 中-1）。⇒ 本物のバイナリを通る E2E を 1 本置き、「その行を消すと赤」の破壊確認を貼る。
- **`httptest.NewRequest` の既定の `Host`（`example.com`）は、`Origin` と組み合わせると実在しない要求になる。** `Origin` を扱う検査を足すときは、テストの `Host` を実際のブラウザの形（画面を開いた host:port）へ揃える。揃えないと正規の経路が偽の赤になり、期待値を誤って変える誘因になる。
- **完了報告の「緑」は、走行中の全数を先取りしやすい。** 背景で全数を回している間に報告を書くと、他の欄と同じ調子で「緑」と書いてしまう（レビュー 中-2。`D-510` と同型）。⇒ 走行中の全数の欄には、実測を貼るまでプレースホルダを置く。
