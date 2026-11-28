# 調査: 利用者を消す経路 ・ページ送りの移り方（2026-11-18 起票 ・2026-11-19 実施）

| 項目 | 内容 |
|---|---|
| 種別 | 日付つきの監査 ・調査（読むだけ。コード ・設計書 ・followup ・ボードは不変） |
| 起票 | `D-1391`（投入プロンプト `docs/handover/session-prompts/20261118-user-delete-and-pager-research.md`）。番号（MS ・サブ）は付けない |
| 対象の followup | (A) `user-delete-path` ／ (B) `pager-scroll-behavior-unify`（関連 `compare-add-modal-page-height-jump`） |
| 撮影 | `docs/audits/20261118-user-delete-and-pager-research/`（6 枚。`deviceScaleFactor: 2`） |
| 実測の環境 | E2E の独立スタック（使い捨て DB ・バックエンド 47390 ・Vite 5273）。一時の spec はリポジトリの外へ退避し、コミットしていない。dev の DB ・dev のサーバは使っていない |
| 利用者を消す実験 | していない（下の §6）。削除の作りはコードを読んで確かめた |

---

## 1. A の事実（利用者を消せない件）

### 1.1 利用者を参照するものの全数

数えたコマンド:

```bash
$ grep -n 'REFERENCES users' migrations/*.up.sql
migrations/000001_init_schema.up.sql:84:    user_id           INTEGER REFERENCES users(id) ON DELETE CASCADE,  -- NULL は組み込み
migrations/000001_init_schema.up.sql:93:    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,

$ grep -rn 'REFERENCES presets\|REFERENCES tags' migrations/*.up.sql
migrations/000001_init_schema.up.sql:102:    preset_id    INTEGER NOT NULL REFERENCES presets(id) ON DELETE CASCADE,
migrations/000001_init_schema.up.sql:202:    tag_id   INTEGER NOT NULL REFERENCES tags(id)   ON DELETE CASCADE,

$ grep -rln 'user_id' internal/repository --include=*.go | grep -v _test
internal/repository/preset/queries.go
internal/repository/combo/repository.go     # combo_tags → tags.user_id をたどるだけ（combos に user_id は無い）
internal/repository/tag/repository.go
```

`users` を外部キーで参照するのは 2 表（`presets` ・`tags`）だけ。`combos` ・`setups` は `user_id` を持たない（`FR013`＝作成者の概念を持たない。`internal/infra/datadir/game_update_notice.go:23` のコメントも同じ）。全接続は `PRAGMA foreign_keys=ON`（M23-10 以降。`internal/infra/db/db_test.go` が確かめる）なので、CASCADE は発火する。

| # | 参照するもの | 種類 | 外部キー ・`ON DELETE` | 意味 | 利用者の行を消したとき |
|---|---|---|---|---|---|
| 1 | `presets.user_id` | 列（NULL 可。NULL＝組み込み） | FK ・CASCADE | その人が作ったカスタムプリセット（全体で 8 件まで＝VAL-P05） | 行ごと消える |
| 2 | `preset_aliases.preset_id` | #1 の子 | FK ・CASCADE | カスタムプリセットの技名の複製 | #1 と一緒に消える |
| 3 | `tags.user_id` | 列（NOT NULL） | FK ・CASCADE | その人のタグ。マイコンボのステータス（`mycombo_status` の 3 件＝利用者の作成時に生成）を含む | 行ごと消える |
| 4 | `combo_tags.tag_id` | #3 の子 | FK ・CASCADE | コンボに貼ったその人のタグ＝マイコンボの登録そのもの | #3 と一緒に消える。コンボ本体は残る |
| 5 | `combos.recipe_cache` ・`setups.recipe_cache` | JSON のキー（presetId → 表示文字列） | なし | プリセットごとのレシピ表示のキャッシュ | #1 のキーが孤児として残る（プリセットの削除の経路は同じ tx で落としている＝`internal/service/preset/service.go` `Delete` の `DeletePresetCache`。CASCADE では落ちない） |
| 6 | `config.toml` の `[defaults] preset_id` | 設定ファイル | なし | アプリ全体の既定のプリセット | #1 を指していると、実在しないプリセットを指す（プリセットの削除の経路はこれを拒む＝`ErrInUseByConfig`・`D-313`） |
| 7 | 他の人のプリセットの `base_preset_code` | 文字列 | なし | カスタムを作ったときの元 | 元の code が消えるだけ（複製を持つため表示は壊れない。推測: 表示上の参照のみ） |
| 8 | 利用者のセッション（`internal/service/usersession`） | サーバのメモリの map（セッション ID → 利用者 ID） | なし | 「誰として操作するか」 | 次の要求で `Resolve` が DB に居ないと気づき、セッションを捨てる（下の §1.4） |
| 9 | ブラウザの Cookie `tacpendium_user` | 各ブラウザ | なし | #8 のセッション ID | 無効になる（#8 に従う） |
| 10 | スナップショット（バックアップ） | DB の写し | なし | 復元すると利用者も戻る | 消した後でも、消す前のスナップショットからは戻せる |

持たないもの（念のため確かめた）: 「最後に使った利用者」の永続化は無い（セッションはメモリだけ＝再起動で消える）。パスワードは利用者ごとではない（`config.toml` の `[security]` に全体で 1 本。`users.password_hash` は未使用の列＝`DES-003` §3.10）。ブラウザストレージに利用者のキーは無い（`web/CLAUDE.md` §1 の台帳 15 行に該当なし）。

### 1.2 既存の削除の型（コンボ ・セットプレイ）

| 項目 | コンボ | セットプレイ |
|---|---|---|
| 論理削除の列 | `combos.deleted_at` | `setups.deleted_at` |
| 消す | `DELETE /api/combos/:id`（`SoftDelete`） | 同型（`internal/repository/setup/repository.go` `SoftDelete`） |
| 戻す | `POST /api/combos/:id/restore`（重複の検査 R03 ・VAL を通す） | `POST /api/setups/:id/restore` |
| 完全削除 | `DELETE /api/combos/:id/permanent`（`HardDelete`。子表 7 つ（`combo_setup_results` ・`combo_setups` ・`combo_steps` ・`combo_tags` ・`combo_oki_options` ・`combo_punishes` ・`combo_punish_curations`）を明示的に消してから親。CASCADE は二重の保険。子表の漏れは `hard_delete_children_test.go` がスキーマから列挙して見る） | `HardDelete`（`internal/repository/setup/restore.go`） |
| 画面 | ゴミ箱（`TrashPage`） | 同じゴミ箱 |

利用者に当てはめると:

- 「ゴミ箱」の型をそのまま使うには `users.deleted_at` の列が要る（マイグレ 1 本）。加えて、利用者を読む口（一覧 ・`GetByID` ・`ExistsByNameExcludingID` ・セッションの `Resolve`）すべてに「消した人を除く」を足す必要がある。名前の一意（`name UNIQUE`）は消した人とも当たる。
- 完全削除の型（子を明示的に消してから親）は、利用者なら「#5 のキャッシュのキーを落とす → #2 → #1 → #4 → #3 → 利用者」の順になる。プリセットの削除（`internal/service/preset/service.go` `Delete`）とタグの削除（`internal/service/tag/service.go` `DeleteTag`）に既に部品がある。

### 1.3 debug の削除の実装（`debug.Handler.DeleteUser`）

`internal/api/debug/users.go`（`//go:build debug`。本番ビルドには経路が無い）。

| 項目 | 実装 |
|---|---|
| 消すもの | `DELETE FROM users WHERE id = ?` の 1 文だけ。紐づく行（#1〜#4）は CASCADE 任せ |
| トランザクション | なし（1 文なので自動コミット） |
| 守り | `id = 1`（migrations が入れる `default`）は 400 で拒む。居なければ 404 |
| 用途 | E2E の後始末（`web/e2e/m48-05-user-session.spec.ts`）と「選んでいた利用者が消えた」状態づくり |

本番へ流用できる部分: 経路の形（`DELETE /api/users/:id` ・404 ・204）と「既定の利用者を拒む」の考え方。

足りない部分: (a) #5 のキャッシュの孤児を落とさない。(b) #6（既定のプリセットがその人のカスタムを指す）を見ない＝消すと起動時に実在しないプリセットを引く（`D-313` の事故）。(c) 自分自身（今のセッションの利用者）・最後の 1 人の扱いが無い。(d) 確認の手段が無い（何件のタグ ・マイコンボ ・プリセットが消えるか）。(e) `id = 1` 固定の拒否は「最後の 1 人」とは別物（1 を消せないだけで、2 人目以降は全員消せる）。

### 1.4 利用者の作り

| 項目 | 事実 |
|---|---|
| 本番の API | `GET /api/users` ・`POST /api/users` ・`PATCH /api/users/:id`（`internal/api/user/routes.go`。DELETE は「タグ ・プリセットが CASCADE で消えるため作らない」＝M22-02 §9.2-4 の判断とコメントにある） |
| 作る | 設定の画面の「利用者」欄（`web/src/features/config/SettingsSectionUser.tsx` → `web/src/features/user/UserManagement.tsx`）。作ると既定のステータスタグ 3 件を同じ tx で作る |
| 直す | 同じ欄で改名だけ（`main_character_id` は画面から触らない） |
| 選ぶ | 2 人以上のとき `UserSelectScreen`（グリッド）。選んだ人はサーバのメモリのセッション＋ Cookie `tacpendium_user` |
| パスワード | 利用者ごとには無い。全体で 1 本の入場ゲート（`config.toml` `[security]`）。選ぶ画面は認証ではない（`DES-005` §5.3） |
| 1 人のとき（`FR502`） | `Resolve` が「ちょうど 1 人ならその人」を返す。選ぶ画面もヘッダの利用者表示（`DES-005` §2.1）も出ない |
| 2 人以上でセッションが無い | 利用者のスコープを持つ API は 428 `current_user_required` → 画面は選ぶ画面へ |

消したときに壊れうる場面:

| # | 場面 | いまの作りで起きること（コードから。実測はしていない） |
|---|---|---|
| 1 | 消した人を選んでいたブラウザ | 次の利用者スコープの要求で `Resolve` がセッションを捨てる → 残りが 1 人ならその人へ自動で切り替わる ／ 2 人以上なら 428 → 選ぶ画面。入力中の画面は外れる（`DES-005` §5.3 の 2） |
| 2 | 自分自身を消す | #1 と同じ（直後の要求で別の人か選ぶ画面になる）。推測: 消した直後の画面で、まだ古い利用者名がヘッダに残る（`GET /api/session/user` を取り直すまで） |
| 3 | 2 人 → 1 人になる | 選ぶ画面 ・ヘッダの利用者表示が消え、残った 1 人の画面になる（`FR502`）。消された人を選んでいた他の端末は、黙って残った人として操作を続ける（警告は無い） |
| 4 | 最後の 1 人を消す | 0 人になると `Resolve` は ok=false → 利用者スコープの API がすべて 428、選ぶ画面は空のグリッド（作る口は設定の画面にしか無い）。推測: 利用者を作るまでタグ ・プリセット ・マイコンボ ・CSV 取込が使えない。初回ウィザード（`web/src/pages/WizardPage.tsx`）に利用者を作る処理は無い（`grep -n -i user` で 0 件。000009 が `default` を入れる前提） |
| 5 | 既定のプリセットがその人のカスタム | §1.3 (b)。起動時に実在しないプリセットを引く |
| 6 | 他の人が見ているプリセット一覧 | 他人のプリセットは一覧に出る（参照のみ＝`FR013`）。消えた人のプリセットが一覧から消える。推測: その人のプリセットで表示していた画面は、次の取得で既定へ戻る |

---

## 2. A の案

経路 × 消し方で 4 つ並べる（決めるのは開発者）。共通の前提＝データの破壊になりうる（`AGENTS.md` §10。ハード列）。

| 案 | 経路 | 消し方 | 紐づくデータ | 自分自身 | 最後の 1 人 | 作る量 | 破壊の大きさ | マイグレ |
|---|---|---|---|---|---|---|---|---|
| A1 | 設定の画面の「利用者」欄に［削除］ | 行を消す（完全削除） | タグ ・マイコンボの登録 ・カスタムプリセットを一緒に消す。キャッシュのキーを落とし、既定のプリセットが指していたら拒む（プリセットの削除と同じ守り）。確認のダイアログに「タグ N 件 ・マイコンボ N 件 ・プリセット N 件が消える」を出す | 消せる（消した後は選ぶ画面 ／ 残り 1 人へ）か、消せない（「他の人を選んでから」）のどちらか | 消せない（0 人を作らない） | 中（API 1 本 ・サービス ・画面の確認 ・E2E。部品はプリセット ・タグの削除にある） | 大（戻せない。スナップショットからの復元だけ） | なし |
| A2 | 設定の画面に［使わない］（無効化） | `users` に「無効」の印を足し、選ぶ画面 ・ヘッダ ・`Resolve` の数から外す | すべて残す（コンボは元から共有。タグ ・プリセットは見えなくなるだけ）。［戻す］で元通り | 無効にできる／できないを決める | 有効な人を 0 にしない | 中〜大（読む口すべてに「無効を除く」。`FR502` の「1 人」を「有効な 1 人」に直す。名前の一意をどうするか） | 小（戻せる） | 要る（列 1 つ） |
| A3 | A2 ＋ 無効の人の行に［完全に消す］（ゴミ箱の型） | 2 段（無効化 → 完全削除） | 1 段目は A2、2 段目は A1 | A2 に同じ | A2 に同じ | 大（A1 ＋ A2） | 1 段目は小、2 段目は大 | 要る |
| A4 | 配布物のコマンド（CLI） | 行を消す | A1 と同じ守りを CLI 側に持つ | 該当しない（セッションの外） | 0 人を拒む | 中〜大。今の配布物は引数を 1 つも取らない作り（`cmd/tacpendium/args.go`＝「引数なしが唯一の起動形」を機械で固定）。Windows は GUI サブシステム（黒窓なし）で、出力を見せる口が MessageBox しか無い。起動中のアプリと DB を取り合わないよう、単一インスタンスの検査（`instance.go`）との関係も決める必要がある | 大 | なし |

補足:

- A1 で「自分自身は消せない」にすると、自分を消したい人は先に選び直す必要がある。その代わり、§1.4 の #1 ・#2 のうち自分の画面が外れる場面が起きない。
- A2 ・A3 は「誤って足した人を消したい」という要望（同じ名前の打ち間違い等）にはやや重い。名前は改名で直せる（`PATCH /api/users/:id`）。
- その他の経路として、debug ビルドの `DELETE /api/debug/users/:id` を本番へ出す案は、§1.3 の足りない部分 (a)〜(e) を埋める必要があり、結局 A1 と同じ量になる。

---

## 3. B の事実（ページ送りの移り方）

### 3.1 使い手の全数

数えたコマンド:

```bash
$ grep -rn 'ComboListPagination' web/src --include=*.tsx | grep -v '\.test\.' | grep import
web/src/features/mycombo/components/MyComboPage.tsx:38:import ComboListPagination from "@/features/combo/components/ComboListPagination";
web/src/features/combo/components/AddComboToCompareModal.tsx:17:import ComboListPagination from "./ComboListPagination";
web/src/pages/ComboListPage.tsx:36:import ComboListPagination from "@/features/combo/components/ComboListPagination";

$ grep -rn -i 'showMore\|もっと見る\|loadMore\|limit[:=] *[0-9A-Z_]\+' web/src --include=*.ts --include=*.tsx | grep -v '\.test\.'
#  （抜粋）useRecentCombos.ts の limit=3 ／ MyComboPage.tsx の limit ／ AddComboToCompareModal.tsx の limit
#  ／ setplay の「さらに表示」（SetplaySuggestionResults.tsx ほか）／ GameUpdateCombosPage.tsx の PAGE_LIMIT=1000

$ grep -rn 'useTrashCombos\|only_deleted' web/src --include=*.ts | grep -v '\.test\.'
web/src/features/combo/hooks/useTrashCombos.ts:12:        `/api/combos?character_id=${characterId}&only_deleted=true`,
```

| # | 画面 | 部品 ・形 | ページの持ち場 | 件数 | 部品の位置 | 前のページを残すか |
|---|---|---|---|---|---|---|
| 1 | コンボ一覧 | `ComboListPagination`（前へ ・番号 ・次へ ・件数） | URL（`page` ・`per_page`） | 50 ／ 100 ／ 200 ／ 500（既定 100） | 表の上だけ | 残す（`useCombos(…, { keepPreviousPage: true })`＝M56-02 で「スクロールの位置が跳ぶのを防ぐ」ために入れた） |
| 2 | マイコンボ | 同上（全件数の文は出さない） | URL | 同上 | 表の上だけ | 残さない（読み込み中は表が「読み込み中」の箱に替わる） |
| 3 | 比較のコンボ追加モーダル | 同上 | モーダルの中の状態 | 同上 | 候補の枠（`max-h-[60vh] overflow-y-auto`）の下 ・枠の外 | 残さない（キャラを変えた直後に前のキャラの候補を押せないようにするため＝`DES-005` §5.8） |
| 4 | セットプレイの自動提案 | 「さらに表示」（件数を増やす。ページではない） | 中の状態 | 既定 200 ・上限 3000（BE と同期） | 結果の下 | 前の結果を残す（`isShowMoreOf`） |
| 5 | ゲーム更新の影響コンボ | ページなし。`limit=1000` で 1 回 | — | 1000 | — | — |
| 6 | ホームの最近のコンボ | ページなし。`limit=3`（意図した上限） | — | 3 | — | — |
| 7 | ゴミ箱（コンボ） | ページなし。`limit` を送らない | — | BE の既定 100（`internal/repository/combo/repository.go` `List`） | — | — |
| 8 | ゴミ箱（セットプレイ）・確定反撃（マイリスト ・検索）・取込の結果 ・プリセット一覧 | ページなし。上限で切らない（推測: SQL に `LIMIT` が無いことを grep で確かめた範囲） | — | 全件 | — | — |

#7 は今回の主題の外だが、ゴミ箱のコンボは 101 件目から黙って出ない（件数の表示も無い）。一覧で直した `combo-list-100-limit-silent` と同じ型である（推測: 実測はしていない）。

### 3.2 今の移り方（実測）

測り方: 101 件（1 ページ 50 件 ⇒ 1・2 ページ目は 50 件、3 ページ目は 1 件）を作り、ページ送りを画面の上から 150px の位置に置いてから押した。高さ 900px。`scrollY` は押す前 → 押した 1.5 秒後。「最小」は読み込みの間に 5ms ごとに見た最小値。

| 画面 ・幅 | 前へ ／ 次へ（満杯のページへ） | 番号（満杯のページへ） | 件数の変更 | 次へ ／ 番号（3 ページ目＝1 件だけ） |
|---|---|---|---|---|
| 一覧 1280 | 動かない（300 → 300） | 動かない（300 → 300） | 動かない | 一番上へ（300 → 0。文書の高さが 5290 → 900） |
| 一覧 390 | 動かない（875 → 875） | 動かない（875 → 875） | 動かない | 上へ寄る（875 → 476。高さ 9020 → 1376） |
| マイコンボ 1280 | 一番上へ（137 → 0。読み込みの間に高さが 900 まで縮む） | 一番上へ（同） | 一番上へ（同） | 一番上へ |
| マイコンボ 390 | 一度上へ寄って戻る（197 → 最小 64 → 197） | 同左 | 同左 | 上へ寄る（197 → 64） |
| 比較モーダル 1280 ・390 | 候補の枠の先頭へ（枠の `scrollTop` 600 → 0）。モーダルの高さが 765 → 最小 198 → 765 と跳ねる | 同左 | 前のページと重なる候補の位置へ飛ぶ（600 → 5100） | （未測定） |
| 比較モーダルの「前へ」（取得済みのページへ戻る） | 動かない（600 → 600。高さも跳ねない） | — | — | — |

前へ ・次へと番号で違いは出なかった（全 32 通りで、同じ移り先なら同じ値）。違いを決めるのは (1) 画面が前のページを残すか、(2) 移り先のページが短いか、の 2 つだった。

開発者の観察（左右のアイコン＝動かない ／ 番号＝一番上）との食い違い:

- 前へ ・次へはアイコンではなく文字のボタン（「前へ」「次へ」＝`comboList.pagination.prev` ・`next`）。
- 一覧で「番号で一番上へ戻る」が起きるのは、番号で最後の短いページへ跳んだときに限られた。推測: 開発者は次へで満杯のページへ、番号で最後の（短い）ページへ移ったため、違いが出たように見えた。マイコンボではどちらでも一番上へ行く。

### 3.3 スクロールがどこで起きているか

| 候補 | 結果 |
|---|---|
| ルータが URL の変化で上へ戻す | 起きていない。`BrowserRouter` ＋ `Routes`（`web/src/main.tsx` ・`web/src/router.tsx`）で、`ScrollRestoration` は使っていない |
| コードで `scrollTo` ・`scrollIntoView` | ページ送りには無い。`grep -rn 'scrollTo\|ScrollRestoration\|scrollIntoView\|scrollTop\|window.scroll' web/src` の当たり 7 件はすべて別の面（エディタのタブ ・確定反撃 ・取込 ・ヘッダ ・レシピの段） |
| ブラウザの既定（文書が縮むとスクロールの位置が収まる所まで詰まる） | これが主因。マイコンボ ・モーダルは読み込みの間に中身が「読み込み中」の短い箱へ替わり、文書（または候補の枠）が縮んで位置が 0 側へ詰まる。一覧は前のページを残すので縮まない。ただし移り先が短いページだと、新しい中身が短いので詰まる |
| ブラウザの scroll anchoring（CSS `overflow-anchor` の既定 auto） | 推測: マイコンボ 390 の「一度寄って戻る」と、モーダルの件数変更の 600 → 5100 はこれ。React が同じ id の行の DOM を使い回すため、見えていた行を追いかけて位置が直された |

### 3.4 撮影

| ファイル | 内容 |
|---|---|
| `20261118-user-delete-and-pager-research/01-list-next-icon-1280.png` | 一覧 1280。2 ページ目へ「次へ」で移った直後（位置は押す前のまま） |
| `20261118-user-delete-and-pager-research/02-list-page-number-1280.png` | 一覧 1280。2 ページ目へ番号で移った直後（01 と同じ） |
| `20261118-user-delete-and-pager-research/03-list-next-icon-390.png` | 一覧 390。「次へ」の直後 |
| `20261118-user-delete-and-pager-research/04-list-page-number-390.png` | 一覧 390。番号の直後（03 と同じ） |
| `20261118-user-delete-and-pager-research/05-mycombo-next-icon-1280.png` | マイコンボ 1280。「次へ」の直後（一番上へ戻っている） |
| `20261118-user-delete-and-pager-research/06-mycombo-next-icon-390.png` | マイコンボ 390。「次へ」の直後 |

---

## 4. B の案

| 案 | 中身 | PC での見え方 | スマホでの見え方 | モーダルの中 | 部品の位置との関係 | 作る量 | `compare-add-modal-page-height-jump` |
|---|---|---|---|---|---|---|---|
| B1 | どれも一覧の先頭へ戻す（新しいページの頭から読める） | ページ送りが表の上にあるので、押した所のすぐ下から新しい行が始まる。たいてい「ほぼ動かない」に見える | 絞り込み欄が長く、先頭へ寄せると絞り込み欄は画面の外へ出る | 候補の枠の先頭へ（今と同じ向き） | 表の上 ・枠の下のどちらでも成り立つ | 小〜中（3 面の `onPageChange` で一覧の頭へ寄せる 1 行 ＋ マイコンボ ・モーダルの縮みを止める） | 一緒に直せる（前のページを残す ＋ 先頭へ寄せる） |
| B2 | どれも動かさない（前後を行き来しやすい） | 一覧の今と同じ | 一覧の今と同じ | 枠の位置を保つ＝新しいページの途中から見える（読み始めが分からない） | 部品が表の上だけなので、読み終えて下へ行った人は上まで戻って押す。動かさないと、押した後も上にいる＝結果として新しいページの頭にいることが多い | 中（マイコンボ ・モーダルも前のページを残す。最後の短いページの詰まりは残る＝高さの下限を持たせないと防げない） | 一緒に直せる（前のページを残す）。ただしモーダルは「キャラを変えた直後に前のキャラの候補を押せない」守りと両立させる必要がある（キャラが同じ間だけ残す） |
| B3 | 一覧の先頭へ寄せるが、ページの一番上（ヘッダ ・絞り込み）までは戻さない。今の位置が一覧の先頭より上なら動かさない | 一覧の今とほぼ同じ。最後の短いページへ移っても、表の頭が見える位置に寄る | 長い絞り込み欄を飛ばして表の頭へ | 枠の先頭へ | 表の上の部品と相性がよい（押した部品の直下が新しい頭） | 小〜中（B1 と同じ量。「今の位置の方が上なら動かさない」の条件が 1 つ増える） | 一緒に直せる |
| B4 | 部品を表の下にも置き、下の部品で押したときだけ一覧の先頭へ寄せる（上の部品は動かさない） | 長い表を読み終えた所で次へ進める | 同左（スマホは 1 ページが長い＝50 件で約 9000px） | 今も枠の下にある＝変わらない | 上下 2 か所 | 中（部品を 2 つ描く ・どちらで押したかを渡す。`DES-005` §5.4 の「表の上だけ」を変える） | 別に直す |

どの案でも、マイコンボとモーダルの「読み込みの間に中身が縮む」（§3.3）を止めない限り、ブラウザの詰まりが案の動きを上書きする。B1 ・B3 は先頭へ寄せるので詰まりの影響は小さい。B2 は詰まりを止めないと成り立たない。

---

## 5. 開発者に決めてもらうこと

| # | 問い | 選択肢 | 推し（推し。ただし指定ではない） |
|---|---|---|---|
| 1 | A の消し方 | 行を消す（A1）／ 無効化（A2）／ 2 段（A3） | A1。要望が「消す経路を残したい」で、紐づくのは個人のタグ ・プリセットだけ（コンボは共有なので残る）。確認のダイアログで消える件数を見せれば、無効化の列を増やして全部の読む口に条件を足すより軽い |
| 2 | A の経路 | 設定の画面（A1 ・A2 ・A3）／ CLI（A4） | 設定の画面。配布物は引数を取らない作りで、Windows では出力を見せる口が無い |
| 3 | 自分自身を消せるか | 消せる（消した後は選ぶ画面 ／ 残り 1 人）／ 消せない | 消せない。自分の入力中の画面が外れる場面を作らずに済む。消したい人は選び直してから消す |
| 4 | 最後の 1 人 ・既定のプリセット | 最後の 1 人は消せない ／ 既定のプリセットがその人のカスタムなら拒む（プリセットの削除と同じ） | どちらも拒む。0 人は利用者のスコープの API がすべて 428 になり、作る口が設定の画面にしか無い |
| 5 | B の揃える向き | B1 ／ B2 ／ B3 ／ B4 | B3。今の一覧の見え方をほぼ保ったまま、最後の短いページ ・マイコンボ ・モーダルの「一番上まで跳ぶ」が消える |
| 6 | マイコンボ ・モーダルで前のページを残すか（`compare-add-modal-page-height-jump` と一緒に） | 残す（モーダルはキャラが同じ間だけ）／ 残さない | 残す。縮みが止まり、モーダルの高さの跳ね（765 → 198 → 765）も同時に消える |

---

## 6. 調べられなかったこと

- 利用者を実際に消したときの画面（§1.4 の「壊れうる場面」）は実測していない。コードを読んだ結果であり、推測と書いた行がある。E2E の独立スタックの debug 経路で再現できる（`DELETE /api/debug/users/:id`）が、今回は撮影 ・測定をページ送りに絞った。
- ゴミ箱のコンボが 100 件で切れる（§3.1 #7）は実測していない。
- モーダルの「次へ ／ 番号で最後の短いページ」は測っていない（モーダルは 1 ページ 50 件で 3 ページ目を作らなかった）。
- scroll anchoring が原因という見立て（§3.3 の最後の行）は、`overflow-anchor: none` で消えるかを確かめていない。
- Chromium 以外のブラウザ（Safari ・Firefox）では測っていない。scroll anchoring の実装の差で、マイコンボ 390 ・モーダルの件数変更の値は変わりうる（推測）。
- 一時の spec はスクラッチ（`pager-scroll-research` の名でリポジトリの外）に退避し、コミットしていない。
