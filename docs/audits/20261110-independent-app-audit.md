# combomgr(Tacpendium)独立監査の報告

- 対象: `plexiblinp/combomgr` の `94ad3ab`(2026-11-10 時点の作業ツリー)
- 進め方: コードを読む + スクラッチパッドでビルドした本体を使い捨ての DB で起動して実際に叩く(local モード・ポート 47555 / 47556)
- リポジトリには何も書いていない(`git status --short` は空。commit・push・ブランチ作成なし)
- 数字はすべて「この環境(クラウドのコンテナ・Linux・Go 1.26.10)での参考値」である

---

## 1. 要約

1. **重要度「高」は見つからなかった。** 認証・CSRF・Host の許可リスト・バックアップの戻し・更新通知は、試した範囲では破れなかった(§5)。
2. **中 3 件**: (F-01) CSV 取込で、取り込まれなかった行のセットプレイが、番号がたまたま同じ無関係な既存コンボへ黙って付く ／ (F-02) セットプレイ提案の探索に上限側の枝刈りが無く、有利フレームが 250 前後を超えると計算が終わらない(サーバ側に上限なし)／ (F-03) コンボ保存の `tagIds` にタグの持ち主の検査が無く、他の利用者のタグを付けられる。
3. 3 件とも、文脈を持たないサブエージェントに「反証せよ」と渡して反証されなかった。
4. **最初にすべきこと**: F-01 と F-03 は「黙って別のものへ書く」型なので、直す向き(F-01 は同じ CSV に在る local_id へ数値の代替を使わない、F-03 は保存時に持ち主を確かめる)を先に決める。F-02 は枝刈り 1 行で結果を変えずに直ることを実験で確かめてある。

---

## 2. 発見の表

| ID | 重要度 | 種類 | 一行の要約 | 場所 | 確度 |
|---|---|---|---|---|---|
| F-01 | 中 | バグ | CSV の `local_id` が数値のとき、未選択 ・重複スキップ ・作成失敗の行に付いていたセットプレイが、同じ数値 ID の無関係な既存コンボへ付き「created」と報告される | `internal/service/comboio/import.go:186-191, 318-326` | 実行して再現 ・反証されず |
| F-02 | 中 | 性能 | セットプレイ提案の探索に上限側の枝刈りが無い。有利フレーム 200 で 5 秒、300 で 40 秒超。値は検証で拒まれず、サーバ側に時間 ・節数の上限が無い | `internal/service/setplay/setplay.go:269-319` | 実行して再現 ・原因を実験で確認 ・反証されず |
| F-03 | 中 | 認証 ・バグ | コンボ保存の `tagIds` にタグの持ち主の検査が無い。他の利用者のタグを付けられる。同じ PATCH の再送は 500 | `internal/repository/combo/repository.go:2178-2206` | API で再現 ・反証されず(古いタブの経路はコード読み) |
| F-04 | 低 | バグ | `PUT /api/config` が、次の起動を止める値(`logging.level` の誤り ・`logging.file` が空)と、ログを DB ファイルへ書かせる値(`logging.file` = DB のパス)を受理する | `internal/service/config/service.go:428-478` | 実行して再現 |
| F-05 | 低 | バグ | 存在しない技 ID を含む保存が 4xx ではなく 500 になる(検証は WARNING で通し、FK で落ちる) | `internal/service/validation/combo.go:417-435` ほか | 実行して再現 |
| F-06 | 低 | 品質 | メモの長さ ・ステップ数に上限が無い(20 MB のメモが保存され、一覧の応答に毎回載る。30,000 ステップは書き込みロックを 3 秒握る) | `internal/api/combo/dto.go:61` ほか | 実行して再現 |
| F-07 | 低 | 性能 | 既知の行 `recipe-cache-recompute-scale-unmeasured` の実測: 2,020 コンボで 0.45 秒、12,662 コンボで 2.8 秒(書き込みロックを握ったまま) | `internal/service/notation/cache.go:106-164` | 実行して計測 |
| F-08 | 低 | バグ | 利用者の改名で今と同じ名前を送ると 409(自分自身を重複と判定) | `internal/service/user/service.go:58-70, 119` | 実行して再現 |

---

## 3. 各発見の詳細

### F-01(中)CSV 取込: 数値の `local_id` で、セットプレイが無関係な既存コンボへ付く

**場所**
- `combomgr/internal/service/comboio/import.go:186-191` — セットプレイの行を全部回す。`selected`(選んだ行)でも「同じ CSV に親行が在るか」でも絞っていない
- `combomgr/internal/service/comboio/import.go:318-326` — `resolveSetupParent`。`createdByLocal`(実際に作られた行と、`setups_only` で既存へ解決した行だけが入る)に無ければ、数値として読める文字列を既存コンボの ID とみなす(322 行)
- `combomgr/internal/service/comboio/import.go:117` — プレビューの `ParentResolvable` も「同じ CSV に在る **または** 数値」
- `combomgr/web/src/features/combo-io/setup-parent-outcome.ts:54` — 画面も数値なら「○」

**何が起きるか**
コンボ CSV の `local_id` が数値(1, 2, 3 …)で、セットプレイ CSV がそれを `parent_combo_local_id` で指しているとき、親の行が次のどれかだと、そのセットプレイは飛ばされず、**DB に元から在る同じ番号のコンボ**(CSV とは無関係)へ付く。結果の行は「created」になる。
- 利用者が選ばなかった行
- 重複でスキップされた行(既定の `dupAction=skip`)
- 検証 ・作成に失敗した行 / 仮登録の行(画面は仮登録を選ばせない)

付いた先のコンボのキャラが違っても止まらない。セットプレイのキャラは付いた先のコンボから取るため(281-292 行)、解決できない技は `move_id` が NULL のまま保存される。

**確かめ方と確度: 実行して再現した**
前提: DB にリュウのコンボ #63 ・#64 が在り、どちらもセットプレイなし。
- コンボ CSV: 行 A = `local_id=64` の新しいコンボ(選ばない)／ 行 B = `local_id=63` で中身は既存 #64 と同一(選ぶ。重複でスキップされる)
- セットプレイ CSV: 親 `64` の「setup-for-unselected-row」／ 親 `63` の「setup-for-dup-skipped-row」

```
curl -b <cookie> -X POST http://127.0.0.1:47555/api/import/csv \
  -F combo_file=@c1_combos.csv -F setup_file=@c1_setups.csv \
  -F 'selected=["63"]' -F dupAction=skip
→ HTTP 200
  combo  localId=63 status=skipped 「既存コンボ(ID 64)と重複のためスキップ」
  setup  localId=64 status=created
  setup  localId=63 status=created
  summary: success 2 / skipped 1 / failed 0
```
取込の後に `GET /api/combos/63` と `/64` を読むと:
- #63 に「setup-for-dup-skipped-row」が付いた(行 B の重複相手は #64 であり、#63 は無関係)
- #64 に「setup-for-unselected-row」が付いた(行 A は選んでいない)

プレビュー(`POST /api/import/csv/preview`)は 2 行とも `parentResolvable: true` ・警告なしだった。

**反証の試み**
- ハンドラ(`internal/api/comboio/handler.go:124-144`)・csvcore の検証(`local_id` は無検証、親 ID は空でないことだけ)・セットプレイの作成の検証(コンボが在って削除されていないこと、VAL-S01/02/04/06)・スキーマ(`combo_setups` は素の FK だけ)を見たが、止めるものは無い。
- サブエージェントの判定: **NOT REFUTED**。指摘された但し書き: (1) 番号の既存コンボが無い ・削除済みなら「failed」、同じレシピのセットプレイが既に在れば「skipped」になる(必ず「created」ではない)／ (2) 数値を既存 ID とみなすこと自体は設計(`DES-006` §6)でありテストで固定されている。欠けているのは「その番号が同じ CSV の行で宣言されていないこと」の確認である。
- **届きやすさ**: アプリ自身の書き出しは `c1, c2 …`、「他から引っ越し」は `intake-N` を振るので、アプリが作った CSV では起きない。手書き ・表計算 ・外部の AI に作らせた CSV(1, 2, 3 を振るのが自然)で起きる。その場合、番号は既存コンボとほぼ確実にぶつかる。
- 既知の記録: `followup-backlog.md` に該当なし。`m48-03-review.md` は画面の記号を「数値 ID の順序まで本番と一致」と確認しているが、本番側の振る舞いそのものは問題として挙げていない。

**直し方の方向**
`resolveSetupParent` の数値の代替を、「その値が同じ CSV のコンボ行の `local_id` として現れていない」ときだけに限る(現れているのに `createdByLocal` に無ければスキップ)。プレビューの `ParentResolvable` と画面の `setup-parent-outcome.ts` も同じ規則へ揃える。

---

### F-02(中)セットプレイ提案: 上限側の枝刈りが無く、有利フレームが大きいと計算が終わらない

以下、KA = コンボの `knockdown_advantage`(ダウン後の有利フレーム)。

**場所**
- `combomgr/internal/service/setplay/setplay.go:269-319` — `searchDepth`。枝刈りは下限側(296 行)と「残りを超える繋ぎで打ち切り」(300 行)だけ
- `combomgr/internal/service/setplay/service.go:42, 622, 637` ・`setplay.go:119` — 上限は「結果の件数」(当てる技ごと 6,000)と繋ぎの単位(2,000 個 ・連鎖 8 段 ・繋ぎ 8 個)だけ。節の数 ・時間の上限は無い
- `combomgr/internal/service/setplay/suggest_for_combo.go:84-106` — 入口の検査は KA < 0 だけ
- `combomgr/internal/service/validation/combo.go:452-461` — VAL-C10 は ±600 の外で WARNING を出すだけで、保存は拒まない

**何が起きるか**
`GET /api/combos/:id/setplay-suggestions` は、KA から決まる予算を繋ぎの組み合わせで埋める探索をする。残りの手数をいちばん長い繋ぎで埋めても受理帯に届かない枝を、そのまま展開している。KA が大きいと、浅い手数(2〜4 個)の組み合わせ(2,000 個から重複ありで選ぶ)をほぼ全部たどるが、そこに解はほとんど無いので「結果 6,000 件」の上限にも届かない。

HTTP での計測(リュウ ・既定の条件 ・1 リクエスト):

| KA | 30 | 60 | 75 | 90〜150 | 200 | 300 | 100000 |
|---|---|---|---|---|---|---|---|
| 応答まで | 9 ms | 51 ms | 0.33 秒 | 約 1.0 秒 | 5.2 秒 | 40 秒で打ち切り(未完) | 120 秒で打ち切り(未完) |

- KA = 100000 は `PATCH /api/combos/63` で **HTTP 200** で保存できた。
- クライアントが切れると計算は止まる(切った後、プロセスの CPU は 0% に戻った)。切れない限り続く。

**確かめ方と確度: 実行して再現し、原因を実験で確かめた**
エンジンの `searchDepth` を写し、上限側の枝刈りを 1 行足したものと元のものを、同じ入力(リュウの実データ ・繋ぎ 2,000 単位 ・当てる技 21 個)で比べた。テストは `go test -overlay` で差し込み、リポジトリには置いていない。

```go
// 足した 1 行(candidates は全体フレームの昇順。末尾が最長)
if remaining-candidates[len(candidates)-1].TotalFrames*depth > band { return true }
```

| KA | 元: 訪れた節 / 時間 | 枝刈りあり: 節 / 時間 | 結果の一致 |
|---|---|---|---|
| 150 | 1,400 万 / 0.13 秒 | 1,013 万 / 0.11 秒 | 21 技とも同一 |
| 200 | 4.2 億 / 3.1 秒 | 2,224 万 / 0.28 秒 | 21 技とも同一 |
| 250 | 21 技中 17 技が 1 技 4 億節の打ち切りに到達(52 秒) | 1,462 万 / 0.21 秒 | 比べられた 4 技は同一 |
| 300 ・400 ・600 | 21 技とも打ち切りに到達(約 60 秒) | 0.16 秒 ・0.12 秒 ・0.10 秒 | (元が終わらないため比べられず) |

**反証の試み**
- KA の上限 ・節や時間の上限 ・サーバが付ける締め切りを探したが無い(`cmd/tacpendium/http_chain.go` のミドルウェアにも無い)。
- サブエージェントの判定: (a)〜(d) とも **NOT REFUTED**。補足された点: (1) KA 150 までは探索よりも後段(並べ替え等)が支配的で、探索が支配的になるのはリュウで KA 225〜250 から ／ (2) **`WriteTimeout`(10 分)はハンドラを止めない**。⇒ ブラウザのタブが開いている限り計算は 10 分を超えても続く(この点は私は実行で確かめていない)。
- **既知との関係**: `M47-03`(計算の中断と警告)が KA 80 以上の警告文と「中断」ボタンを入れており、遅くなること自体は既知である。ただし同サブの計測は KA 150 まで(3〜5 秒)で、「200 を超えると終わらない」「サーバ側に上限が無い」「KA を拒む検証が無い」は記録に無い。⇒ **既知とされているが、記録より深刻**として挙げる。
- **実害の筋**: (1) 入力の誤り(38 を 380 と打つ ・CSV の値)でそのコンボの提案が終わらなくなる。利用者には「計算中」のまま見える ／ (2) LAN モードでは、同じ LAN の相手が数本の要求で全コアを占有できる(パスワード OFF なら未認証で。これは SECURITY.md の既知の制約の範囲内だが、1 本あたりの重さが想定より大きい)。

**直し方の方向**
`searchDepth` に上限側の枝刈りを足す(上の 1 行。結果と順序は変わらない)。あわせて、エンジンに節数の上限を持たせて `truncated` を返すか、VAL-C10 を現実的な値で ERROR にするかを検討する。

---

### F-03(中)コンボ保存の `tagIds` にタグの持ち主の検査が無い

**場所**
- `combomgr/internal/repository/combo/repository.go:2178-2206` — `ReplaceTagAssociations`。消すのは「操作する利用者のタグとの紐づけ」だけ(2181 行)、足すのは渡された ID をそのまま(2199 行)
- 呼び手: `combomgr/internal/service/combo/service.go:431-438`(POST)・`update_metadata.go:272-278`(PATCH)・`update_with_key_change.go:322-328`(PUT)。`internal/api/combo/dto.go:481, 540` は要求の値をそのまま渡す
- `combomgr/internal/service/combo/service.go:1291` — クライアントの誤りへ写すのは FK 違反(存在しないタグ)だけ

**何が起きるか**
1. 利用者 A が `tagIds` に利用者 B のタグの ID を入れて保存すると、B のタグがそのコンボに付く。A の応答にはタグが出ない(`filterTagsByUser` が隠す)が、B の画面には自分のタグ(マイコンボの状態のタグを含む)が付いて見え、B の使用件数も変わる。
2. その紐づけが既に在る状態で同じ PATCH を送ると、主キー `(combo_id, tag_id)` に当たり **500** になる(消すのは A の分だけなので B のタグの行が残っている)。
3. 1 つの `tagIds` の中に同じ ID が 2 回あっても同じく 500。

**確かめ方と確度**
- (1)(2) は **実行して再現した**:
```
利用者 2 として POST /api/tags {"name":"u2-private-tag"} → id 18
利用者 1 として PATCH /api/combos/64 {"version":N,"tagIds":[18]} → HTTP 200(応答の tags は [])
利用者 2 として GET /api/combos/64 → tags: [{"id":18,"userId":2,"name":"u2-private-tag"}]
利用者 1 として同じ PATCH をもう一度 → HTTP 500 internal_error
```
- (3) はサブエージェントが同じスキーマと SQL を SQLite で流して `UNIQUE constraint failed: combo_tags.combo_id, combo_tags.tag_id` を確かめた(私は API では叩いていない)。
- **画面からの経路(コードを読んで追った。画面では実行していない)**: 編集画面は `tagIds` を最初の 1 回だけ state に入れる(`web/src/features/combo/hooks/useComboEditorFormState.ts:52`)。別のタブで利用者を切り替えると(`PUT /api/session/user` は同じセッション ID のまま全タブが切り替わる)、問い合わせは無効化される(`web/src/features/user/CurrentUserProvider.tsx:98`)が、開いたままのフォームは A のタグ ID を持ち続け、保存の本文に載せる(`web/src/features/combo/comboEditorPayload.ts:122, 183`)。⇒ A のタグが付いたコンボを編集中に別タブで B へ切り替えて保存すると、PATCH は確実に 500、PUT(キーを変える編集)と複製は B として A のタグを黙って付ける。

**反証の試み**
- ハンドラ ・サービス ・`internal/service/validation/` ・マイグレ(トリガー無し)に、持ち主の確認も重複の除去も無い。
- サブエージェントの判定: (1)(2)(3) とも **NOT REFUTED**。訂正された点: 私の最初の主張は materialize も挙げていたが、**materialize は該当しない**(要求から `tagIds` を受けず、基底のタグを利用者で絞ってから写す＝`materialize.go:432`)。(2) は PATCH でだけ起きる(POST ・PUT は新しい行へ書くため)。
- **位置づけ**: 利用者の選択は認証ではない(`internal/api/middleware/user.go` の注記 ・DES-002 §8)。⇒ 権限の突破ではなく、「タグは利用者ごとに閉じている」(D-402)という不変条件が書き込み側で守られていない、という整合性の欠陥である。
- 既知の記録: `followup-backlog.md` に在るのは `combo-put-drops-other-users-tags`(PUT で他人のタグが新行へ移らない)で、別の事象。

**直し方の方向**
`ReplaceTagAssociations`(またはその手前のサービス)で、渡された ID がすべて `tags.user_id = 操作する利用者` であることを確かめ、違えば `ErrInvalidTagID`(400)にする。ID の重複は除く。画面は利用者の切り替えで編集フォームを作り直す。

---

### F-04(低)`PUT /api/config` が、次の起動を止める値 ・ログを DB へ書かせる値を受理する

**場所**: `combomgr/internal/service/config/service.go:428-478`(`validateConfig`)／ `combomgr/internal/infra/log/log.go:35-46, 149-160` ／ `combomgr/cmd/tacpendium/boot_steps.go:47` ／ `combomgr/internal/config/config.go:450-473`(`ValidateDataPath`)

**何が起きるか ・確かめ方: 実行して再現した**(使い捨ての 2 台目で)
```
PUT /api/config {"logging":{"level":"verbose"}}                    → 200
PUT /api/config {"logging":{"file":""}}                            → 200
PUT /api/config {"logging":{"maxSizeMb":-5,"maxBackups":-1,...}}   → 200
```
3 つとも `config.toml` に書かれた。起動し直すと:
```
fatal: init log: log: unknown level "verbose"        EXIT=1
(level だけ直すと) fatal: init log: log: empty file path  EXIT=1
```
さらに `PUT /api/config {"logging":{"file":"<DB の絶対パス>"}}` も 200(`restartRequired: true`)。起動し直すと **DB ファイルの末尾にログの JSON 行が追記された**(1,650,688 → 1,653,983 バイト。末尾に `"msg":"http.request"` の行)。その時点の写しの `PRAGMA integrity_check` は ok だった。⇒ ここから先は推測: DB が伸びるとログの行とページが混ざる。ログが 10 MB に達すると lumberjack が DB ファイルを改名して世代として消していく。

**反証の試み**: 設定画面はログの項目を編集させない(表示だけ)。⇒ 画面からは起きず、API を直に叩いたときだけ起きる。パスワード ON なら要ログイン。パスワード OFF の LAN モードでは同じ LAN の誰でも叩ける。
**既知との関係**: `config-validate-skips-logging-level` は「`config.Load` が level を見ない。動作は正しい」という記録で、API が壊れた値を書き込める点 ・`logging.file` を DB へ向けられる点は載っていない。
**直し方の方向**: `validateConfig` で level の値域 ・`logging.file` が空でないこと ・`logging.file` が DB と `config.toml` のパスに一致しないこと ・サイズ類が 0 以上であることを見る。

---

### F-05(低)存在しない技 ID を含む保存が 500 になる

**場所**: `combomgr/internal/service/validation/combo.go:417-435`(VAL-C08 は WARNING)／ `combomgr/internal/service/setup/validate.go:83-104`(VAL-S03 も WARNING)／ 確定反撃の採用 ・除外 ・始動技の登録(`internal/repository/punish/crud.go`)

**何が起きるか ・確かめ方: 実行して再現した**
`moves` に無い ID を `steps[].moveId` に入れて `POST /api/combos` ・`PUT /api/combos/:id` ・`POST /api/combos/:id/setups` を送ると、検証は警告で通し、INSERT が `FOREIGN KEY constraint failed` で落ちて **500 internal_error** になる(サーバのログで確認)。`POST /api/combo-punish-starters` ・`-prunings` ・`-curations` に存在しない技 ・キャラ ・コンボの ID を渡しても同じ。
**反証の試み**: 画面は一覧から選ばせるので通常は起きない。CSV 取込は解決できない技を NULL にするので起きない。⇒ API の直叩き ・古い画面の状態でだけ起きる。
**補足(推測)**: `M23-10` で全接続が `foreign_keys=ON` になる前は、存在しない ID がそのまま入り、警告に意味があった。今は「他キャラの技」だけが警告で通り、存在しない ID は 500 になる。
**直し方の方向**: 存在しない ID は検証で ERROR(400)にするか、FK 違反を 400 へ写す(タグの `isInvalidTagIDErr` と同じ形)。

---

### F-06(低)メモの長さ ・ステップ数に上限が無い

**場所**: `combomgr/internal/api/combo/dto.go:61, 174`(メモ)／ ステップ数の上限は API にも CSV(`csvcore/validate.go:240-`)にも無い

**何が起きるか ・確かめ方: 実行して再現した**
- 20 MB のメモを持つ `POST /api/combos` → **201**(0.71 秒)。以後、そのキャラの一覧の応答に 20 MB が毎回載る。
- 30,000 ステップの `POST /api/combos` → **201**(3.0 秒。その間は書き込みロックを握る)。
**既知との関係**: 「全体の本文サイズの上限が無い」は `docs/audits/20260804-resource-exhaustion-audit.md` に在り、認証 API にだけ 8 KiB を掛けた判断も記録されている。ここで足すのは「項目ごとの上限が無いので、1 件の保存がその後の一覧をずっと重くする」点。CSV 側は 1 セル 1 MiB の上限がある。
**直し方の方向**: メモ ・リンク類 ・ステップ数 ・修飾の注記に、検証の上限を足す(DES-006 の採番が要る)。

---

### F-07(低)既知の行の実測: 表記キャッシュの再計算

**場所**: `combomgr/internal/service/notation/cache.go:106-164`(`RecomputePresetCache`)／ `resolver.go:134-177`(1 ステップにつき `FindAlias` が 1〜3 回 ＋ プリセットの読み)

既知の行 `recipe-cache-recompute-scale-unmeasured` は 53 件で 5.5〜6.5 ms とだけ記録している。規模を上げた実測:

| 生きたコンボ | エイリアス更新(`PUT /api/presets/:id`) | 再構築 | 既定プリセットの切替(`PUT /api/config`) |
|---|---|---|---|
| 2,020(平均 8 ステップ) | 0.46 秒 | 0.43 秒 | 0.45 秒 |
| 12,662 | 2.79 秒 | — | — |

1 コンボあたり約 0.22 ms で線形。その間は書き込みトランザクション(`BEGIN IMMEDIATE`)を握るので他の書き込みが待つ。`busy_timeout` は 5 秒なので、**約 2 万コンボ**で他の書き込みが `SQLITE_BUSY` になり始める計算になる(推測)。個人の利用(数百件)では 0.1 秒程度。
**直し方の方向**: プリセットのエイリアスを 1 回で読んでメモリで引く(ステップごとのクエリをやめる)。

---

### F-08(低)利用者の改名で、今と同じ名前が 409 になる

**場所**: `combomgr/internal/service/user/service.go:58-70`(`validateName` が自分自身を除かずに `ExistsByName`)・`119`(`Rename`)／ `combomgr/web/src/features/user/UserManagement.tsx:81`(名前が変わっていないことを見ずに送る)
**確かめ方: 実行して再現した** — `PATCH /api/users/1 {"name":"default"}`(今の名前)→ **409 user_name_duplicate**「同じ名前の利用者が既にいます」。
あわせて、名前に NUL 文字だけ(`"\u0000"`)を送ると作成できた(`TrimSpace` は NUL を落とさない)。
**直し方の方向**: 重複の判定から自分の ID を除く。制御文字を弾く。

---

## 4. 仮説(根拠が足りないが、人が 5 分見る価値があるもの)

1. **将来の seed の波と、利用者が生成したラッシュ版の衝突。** 画面の「ラッシュ版を生成」は `rush_<元の code>` で `moves` に行を足す(`internal/repository/move/rush.go`)。seed も同じ名前の付け方をする。`moves` には `UNIQUE (character_id, code)` がある。今の seed でラッシュ版の行が無い地上の通常技 ・特殊技は 31 行(春麗 9 ・ラシード 6 ・ケン 4 ・マリーザ 4 ・ザンギエフ 3 ほか。スナップショットを SQL で数えた)。後のマイグレがそこへ素の `INSERT` で行を足すと、生成済みの利用者の DB でだけ UNIQUE 違反で落ちる。前進の検査(`forward_compat_v010_test.go`)は利用者のラッシュ行を 1 行しか置かないので、当たるかは偶然になる。
2. **Windows で静的ファイルの Content-Type がレジストリに左右される。** `internal/api/static/handler.go` は `mime.TypeByExtension` を使う。Windows ではレジストリの値が効く(Go は `.js` の `text/plain` だけを無視する)。`M53-02` で `nosniff` を付けたので、`.css` などの型が狂っている PC では画面が崩れうる。Linux では確かめられない。
3. **`WriteTimeout` はハンドラを止めない**(F-02 のサブエージェントの指摘)。重い計算は、ブラウザのタブが開いている限り 10 分を超えて続く。`serverWriteTimeout` の注記は「処理時間を含む上限」と読めるので、期待と違っている可能性がある。
4. **`GET /api/combos/:id/recipe` のキャッシュの書き戻しが、トランザクションの外の「読む → 足す → 全体を書く」である**(`notation/cache.go:27-57`)。キーが無いプリセットを読んでいる最中に別のプリセットの再計算がコミットされると、古い内容で全体を上書きしうる。窓は狭い。
5. **同じ `local_id` が CSV に 2 行あると、`createdByLocal` は後勝ち**(`import.go:252`)。セットプレイは後の行のコンボにだけ付く。重複の警告は無い。
6. **zip の中に `combos.csv` という名前のエントリが多数あると、1 つずつ 10 MiB まで展開して捨てる**(`internal/api/comboio/handler.go:235-249`)。10 MiB の zip で数 GB ぶんの展開になりうる。メモリは増えないが CPU を使う。
7. **検証が DB の誤りを「問題なし」として通す箇所がある。** `if err == nil && !exists` の形(`setup/validate.go:95, 120, 141` など)。読みが失敗すると、キャラの存在 ・重複(VAL-S04)の判定が黙って抜ける。
8. **Cookie はポートを区別しない。** `tacpendium_session` は `localhost` の別ポートで動く別のアプリにも送られる。同じ PC で信用できないローカルの Web アプリを動かす人にだけ関係する。
9. **セットプレイのキャラと親コンボのキャラの一致を見ていない**(`setup/validate.go:107-149`)。API の直叩きでは別キャラのセットプレイを作れる。F-01 の経路でも同じことが起きる。
10. **作成の応答時間がコンボの総数とともに伸びる**(p50 が 2,000 件で 2.7 ms → 12,000 件で 4.4 ms)。重複の候補を引く述語(キャラ ・始動技 ・位置 ・姿勢 ・ヒット種別 ・相手の大きさ ・持続当て)に合う複合索引が無く、単独の索引のどれかで絞っている可能性がある。`EXPLAIN QUERY PLAN` は取っていない。

---

## 5. 調べて問題なしと判断した領域

**認証 ・セッション ・権限**
- 保護の対象の判定(`internal/api/middleware/auth.go`)とルータの経路の解釈のずれを突く 16 通りのパス(`//api/combos` ・`/api//combos` ・`/api/auth/../combos` ・`/api/auth%2Flogin` ・`/%61pi/combos` ・`/api/health/../combos` ・`/api/health%2F..%2Fcombos` ほか)を、パスワード ON で `curl --path-as-is` で送った。すべて 401 か 404 で、ハンドラへ届いたものは無い。
- パスワード ON で未ログインのまま、12 系統の API(combos ・config ・users ・session ・backups ・export ・notices ・tags ・presets ・moves ・setups ・punish-finder)がすべて 401。保護の外は health ・login ・logout ・status ・password の 5 本だけで、password は設定済みなら現在のパスワードを求める。
- セッション ID は `crypto/rand`(約 128 bit)。ログインのたびに新しく発行する(固定化なし)。パスワードの変更で全セッションを破棄する。Cookie は HttpOnly ・SameSite=Strict。
- ログインは前後の空白を落とすだけで、大文字小文字は区別する(実行で確認)。末尾に NUL を足したパスワードも通る(HMAC が短い鍵をゼロで埋めるための等価。推測の難しさは変わらないので害は無い)。
- 試行回数の制限(`loginlimit`)は、照合中の数も含めて予算を見る作りで、待ち明けの同時送信でも抜けない(コード読み)。アクセス元の IP は接続の相手だけから取る。ループバックは対象外(設計どおり)。
- 利用者ごとの範囲: コンボは全員で共有(設計)。タグの取得 ・更新 ・削除は利用者 ID で絞っている。**プリセットは他人のものを編集 ・削除すると 403**(実行で確認)。既定に設定中のプリセットは削除できない(409)。
- CSRF: 違う Origin ・`Sec-Fetch-Site: cross-site` ・`Origin: null` の POST はすべて 403。Host が `evil.example` ・`localhost.` ・`127.1` ・`0x7f.0.0.1` の要求はすべて 403(実行で確認)。
- デバッグ用の API は `debug` のビルドタグでだけ登録される。

**信頼できない入力**
- 全ルートへ約 3,000 件の壊れた要求(型の違い ・巨大な整数 ・負の ID ・深い入れ子 ・壊れた JSON ・10 万段の `[` ・不正な UTF-8)を送った。**パニック 0 件 ・3 秒を超える応答 0 件**。500 は F-05 の FK 違反だけ。
- CSV 取込: zip はメモリで読むだけでファイルへ書かない(zip slip の経路なし)。1 ファイル 10 MiB ・1 エントリ 10 MiB ・1,000 行 ・1 セル 1 MiB の上限がある。
- 「他から引っ越し」(`/api/intake/resolve`): 5 万行 ・2 MB の 1 行 ・20 万個の「or」・制御文字 ・ランダムな 60 万字を送った。すべて 200 で、時間は入力に比例(最大 0.38 秒)。
- バックアップの戻し: 名前は正規表現と通常ファイルの確認で絞られ、任意のファイルを指せない。`VACUUM INTO` のパスは引用符を二重化している。実際にアプリ内の戻しを実行し、202 → 1 秒以内に再起動 → 戻す前の DB が `pre-restore-*.db` として残ることを確かめた。
- 更新通知(`appupdate`): 知らせるだけで、ダウンロードも置き換えもしない。問い合わせ先は本番のビルドでは固定。案内先の URL は `https://github.com/plexiblinp/tacpendium/releases/` の下だけを通す。応答は 1 MiB まで。⇒ 供給網の面は小さい。
- 画面: 外部リンクは `isSafeHttpUrl` を通してから `href` に入れる。`dangerouslySetInnerHTML` ・`innerHTML` は本番コードに無い。

**正しさ**
- 16 並行で作成 → 更新 → 削除を計 2,240 トランザクション流して、**誤り 0 件**(7.1 秒)。1 秒を超えた応答が 9 件(最大 2.0 秒)。
- 書き込みはトランザクションを先に開いてから判定する形に揃っている(`_txlock=immediate`)。要求の ctx で開いているので、途中で抜けても ctx の終了で巻き戻る。
- 完全削除は子の表を明示的に消し、自己参照は NULL にしている。

**性能**(1 リクエスト。コンボはリュウに 1 万件 ・ケンに 2,000 件ほかを機械的に投入)

| 操作 | 2,020 件 | 12,662 件 |
|---|---|---|
| 一覧(既定 100 件) | 14 ms | 27 ms |
| 一覧(`limit=1000`) | 69 ms | 84 ms |
| 最近の 3 件(ホーム) | 21 ms | 77 ms |
| ゲーム更新の告知の件数 | 17 ms | 60 ms |
| 書き出し(上限 1,000 件) | 100 ms | 147 ms |
| 確定反撃サーチ(1 組み合わせ) | 97〜126 ms / 1.3〜2.2 MB | 87〜108 ms / 1.5〜2.2 MB |
| 手動バックアップ | 0.20 秒 | 0.32 秒 |
| コンボの作成(p50) | 2.7 ms | 4.4 ms |

⇒ 個人の利用の規模では、F-02 と F-07 を除いて気になる遅さは無い。

**既存の検査**: `go vet ./...` 指摘なし ／ `go test -count=1 ./...` 72 パッケージ ok(EXIT=0)／ `pnpm test` 308 ファイル ・4,500 テスト pass(EXIT=0)／ `check-enum-sync.sh` ・`check-browser-storage-keys.sh` 違反なし。

**既知なので報告に入れなかったもの**(見つけたが `followup-backlog.md` 等に在った): `combo-put-drops-other-users-tags` ／ `combo-list-silent-100-clamp-remains`(一覧が 100 件で黙って切れる)／ `auth-setpassword-toctou` ／ `lan-consent-gate-is-ui-only` ／ パスワード未設定の間の初回設定の窓 ／ 全体の本文サイズの上限が無いこと ／ 利用者のセッションの表に上限が無いこと ／ 書き出しの上限 1,000 件 ／ SECURITY.md §3 の LAN モードの未認証の経路。

---

## 6. 未調査 ・限界

- **LAN モードで起動できなかった。** コンテナに私設の IPv4 が無く、`mode = "lan"` は起動時に止まる。⇒ ループバック以外からの試行回数の制限 ・LAN の IP を含む Host の許可リストは、コードを読んだだけで、実際には叩いていない。
- **Windows 固有の部分は実行できない。** トレイ ・ACL ・開いているファイルの改名(戻しの手順)・非 ASCII の利用者名を含むパス ・MIME のレジストリ(仮説 2)。
- **E2E(Playwright)は回していない。** 画面は、URL の出口 ・一覧の件数 ・取込のプレビュー ・編集フォームのタグ ・型定義を狙って読んだだけ。再描画の回数 ・バンドルの大きさは見ていない。F-03 の「古いタブ」の経路は画面では再現していない。
- **読みが浅い所**: データの置き場の移行(`internal/infra/datadir`)／ 起動時のスキーマの判定(`cmd/tacpendium/startup_schema.go` は関数の一覧と問い合わせの有無まで)／ 確定反撃サーチの中身の正しさ(応答の形と時間だけ)／ `inputresolve` ／ 告知のファイル ／ マイグレの down ・二重適用(既存のテストが通ることに頼った)。
- **`character_data` の読み込み**は実行時ではなくビルド時(seedgen)の経路なので、信頼できない入力としては見ていない。
- **「既知かどうか」の判定**は、`docs/handover/followup-backlog.md` の検索、`SECURITY.md`、`docs/process/20261007-security-hardening-proposal.md`、一部のレビュー報告(`m48-03` ・`m52-05` ・`M47-03`)に依る。約 2,400 本の docs の大半は読んでいない。⇒ 別の場所に記録が在るものを新規として挙げている可能性がある。
- **`govulncheck` は回していない**(既知の行 `cloud-env-cannot-reach-vuln-go-dev` のとおり、この環境から届かない見込み)。
- **数字の限界**: 計測は各 1〜3 回で、ばらつきは取っていない。コンボは機械的に作ったもので、実際の分布(同じ始動に偏る等)とは違う。
- **後始末で残ったもの**: 2 台目の試験用の本体を `database.path` を空のまま起動したため、コンテナの `/root/.local/share/tacpendium/tacpendium.db`(リポジトリの外 ・シード済みの空の DB)が 1 つできた。消そうとしたが、`*.db` の削除はこのセッションの権限で拒否されたので残してある。コンテナは使い捨てである。

---

*検証に使ったもの(スクラッチパッド。コンテナと一緒に消える)*: 投入 ・壊れた要求 ・並行のスクリプト `scripts/seed.py` ・`fuzz2.py` ・`conc.py` ・`intake.py` ／ F-01 の CSV `csv/c1_combos.csv` ・`c1_setups.csv` ／ F-02 の実験 `overlay/zz_audit_prune_test.go` と結果 `prune2.log`。
