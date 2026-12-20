# M67-RESEARCH-01 調査レポート: 他プレイヤー比較の設計メモと、今のアプリの突き合わせ

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M67-RESEARCH-01-player-comparison-fit.md` v1.0.0 |
| 実施 | 2026-12-01 ・製造担当 Claude Code（`/rsch`。**自動モード**＝開発者の選択） |
| ブランチ ・基準 | `claude/nice-dijkstra-882yoy` ・`f303c5e` |
| 性質 | read-only ・事実の列挙。推奨は書かない（案は並べる。並べるときは費用 ・壊れる面 ・中核との関係を書く） |

---

## 1. 要旨

1. 設計メモ（2 本）のデータモデルは、**新しい表 4〜5 本**（セッション ・比較対象 ・既定 2 グループの項目 ・カスタム軸 ・その評価）として今のスキーマへ足せる。**今ある表は 1 本も変えずに済む見込み**（外部キーで参照するのは `characters` と、場合によって `users` だけ）。
2. **メモに無いことで、今のアプリの横断の型が答えを求めるもの**が 6 つある＝利用者に属するか共有か ／ 版の楽観排他を持つか ／ ゴミ箱を持つか（**セッションを丸ごと消す操作がメモに無い**）／ CSV の入出力に入れるか ／ 書き出しの形（画像 ・PDF ・テキスト）／ 利用者の削除で消えるか。
3. **バックアップ ・リストアは DB ファイルを丸ごと複製する型**（`VACUUM INTO`）なので、新しい表は何もしなくても入る。マスクは掛けられない（生のまま）。古い版のバックアップは、リストアの後の起動でマイグレが前進させる（新しい表は空で作られる）。
4. **名前の衝突**：`/compare`・ヘッダの「比較」・i18n のキー `compare`・`web/src/constants/compare.ts` は既に**コンボ比較**が使っている。
5. **出口（R4）**：アプリの中にメモ機能は無い。`recurfold/` の文書は「別プロジェクト Recurfold」とされ、**将来このリポジトリへ取り込む予定**とも書かれている。今のアプリにある出口の部品は、クリップボード（表＋TSV）と、HTML 要素を PNG ・PDF にする汎用の部品。

---

## 2. 調べ方

### 2.1 読んだ文書

- 指示書 ・`docs/instructions/M67-overview.md` ・`docs/instructions/phase5-overview.md` §2.4 ・§3（L88-100 ・L133-134 ・L224）
- 設計メモ 2 本 全文＝`docs/human-notes/future-notes/combmgr-player-comparison-design.md`（以下「原メモ」）・`combmgr-player-comparison-design-resolution.md`（以下「解決版」）
- `docs/human-notes/future-notes/recurfold/combmgr-memo-spine-design.md`（§0〜§3 ・§6〜§8 ・§10 ・付記）・`docs/human-notes/future-notes/INDEX.md`（L62-64）
- `docs/legal/combmgr-battlelog-source-decision.md` 全文
- `DES-003`（§1.1 ・§3.6 ・§3.7 ・§3.10 ・§3.11 ・§5）・`DES-002`（§3.2 ・§3.4 ・§4.2.1 ・§6.3 ・§6.4 ・§8 ・§10.2）・`DES-005`（§2 ・§4.1 ・§4.2 ・§4.4 ・§5.8 ・§7）・`REQ-001`（`FR013` ＝L128 ・§7 ＝L432）
- `AGENTS.md` §1〜§4 ・§10.X（起動時に読込済み）・`web/CLAUDE.md` §1（ブラウザストレージの台帳）・`docs/handover/code-facts.md` §3 ・§4 ・§6（生成 2026-11-18 ・`53171a0`。**それ以後に足された `DELETE /api/users/:id` ・`GET /api/users/:id/deletion-preview` は載っていない**＝実コードで確認）
- `docs/process/parallel-board.md` `D-1421`（L577）

### 2.2 読んだコード

`migrations/000001_init_schema.up.sql` ・`migrations/` の一覧 ・`internal/service/user/delete.go` ・`internal/api/user/routes.go` ・`internal/service/backup/service.go` ・`internal/infra/snapshot/doc.go` ・`cmd/tacpendium/boot_steps.go` ・`internal/service/comboio/export.go` ・`internal/infra/migration/forward_compat_v010_test.go` ・`internal/api/*/handler.go`（`RequireUserID`）・`scripts/check-enum-sync.sh` ・`scripts/check-migration-license.sh` ・`web/src/router.tsx`（code-facts 経由）・`web/src/components/Header.tsx` ・`web/src/components/ui/` ・`web/src/features/combo/pagination.ts` ・`web/src/features/combo-io/{clipboard.ts,export-image/capture.ts,components/ExportDialog.tsx}` ・`web/src/features/character/hooks/useCharacters.ts` ・`web/src/locales/{ja.json,locales.test.ts}` ・`web/src/constants/` ・`web/src/index.css` ・`web/tailwind.config.*` ・`web/e2e/`

### 2.3 コマンド（逐語・抜粋）

```bash
git branch --show-current
find docs/progress -type f -name '*.md' -printf '%P\n' | grep -iE "(^|[-/])M67-RESEARCH-01(-|\.)"   # 0 件
grep -n "CREATE TABLE\|user_id\|deleted_at\|version\b\|REFERENCES users" migrations/000001_init_schema.up.sql
grep -n "CREATE TABLE\|ALTER TABLE" migrations/*.up.sql | grep -v 000001        # 000016 move_features の 1 本だけ
grep -rn "user_id\|userId\|UserID" internal/repository --include=*.go -l | grep -v _test
grep -rn "428\|RequireUser\|StatusPreconditionRequired" internal/api --include=*.go | grep -v _test
grep -n "^// \|VACUUM\|version\|Version\|schema" internal/service/backup/*.go | grep -v _test
grep -rln "html-to-image\|pdf-lib" web/src --include=*.ts --include=*.tsx | grep -v test
grep -rln "navigator.clipboard" web/src | grep -v test
grep -n 'to: "/\|to="/' web/src/components/Header.tsx
grep -rln "AlertDialog" web/src --include=*.tsx | grep -v test | grep -v components/ui
grep -n '"compare":' web/src/locales/ja.json
ls web/src/constants web/src/components/ui web/src/locales; ls web/e2e/*.spec.ts | wc -l   # 143
grep -n "他プレイヤー\|player-comparison\|M67" docs/handover/followup-backlog.md docs/process/parallel-board.md
```

テストは実行していない（調査の対象がコードの振る舞いではなく構造であるため）。

---

## 3. §4.1〜§4.4 の結果

### 3.1 データ（§4.1）

#### 4.1-1 表の案の形（足さない。形を並べるだけ）

解決版「データモデル」節（L206-212）を、今の命名規則（`DES-003` §1.2＝snake_case ・複数形 ・`id` INTEGER AUTOINCREMENT ・`<単数>_id`）に写した形。**`user_id` ・`version` ・`deleted_at` ・`updated_at` の有無は §4.1-2 ・§4.1-4 の問いの答えで変わるため [ ] で示す。**

| 表（仮名） | 列（型） | 外部キー | 索引の候補 | メモの根拠 |
|---|---|---|---|---|
| `player_compare_sessions` | `id` ／ `title` TEXT NULL ／ `self_character_id` INTEGER NULL ／ `opponent_character_id` INTEGER NULL ／ `opponent_category` TEXT NULL ／ `opponent_any` INTEGER（BOOLEAN）[?] ／ `self_state` TEXT NULL ／ `created_at` ／ [`updated_at`] ／ [`user_id`] ／ [`version`] ／ [`deleted_at`] | `characters(id)` ×2 ／ [`users(id)`] | `created_at`（一覧が新しい順）／ `self_character_id`（フィルタ） | 原メモ §3.1 ・解決版 L208 |
| `player_compare_targets` | `id` ／ `session_id` ／ `tier` TEXT NOT NULL（CHECK で値域）／ `name` TEXT NULL ／ `external_id` TEXT NULL ／ `state` TEXT NULL ／ [`position` INTEGER] | `sessions(id)` ON DELETE CASCADE | `session_id` | 原メモ §3.2 ・解決版 L209 |
| `player_compare_items` | `id` ／ `session_id` ／ `target_id` ／ `group_kind` TEXT（`can` ／ `cannot`）／ `text` TEXT ／ [`position` INTEGER] | `sessions(id)` ・`targets(id)` CASCADE | `(target_id, group_kind)` | 解決版 L210 |
| `player_compare_axes` | `id` ／ `session_id` ／ `axis_name` TEXT ／ [`position` INTEGER] | `sessions(id)` CASCADE | `session_id` | 解決版 L211 |
| `player_compare_axis_values` | `axis_id` ／ `target_id` ／ `text` TEXT NULL ／ PK `(axis_id, target_id)` | `axes(id)` ・`targets(id)` CASCADE | PK | 解決版 L211 |

- **メモに無い列**：行 ・列の**並び順**（`position`）。解決版は「列は Tier 順」と言うが、同じ Tier の列どうしの順と、項目 ・軸の行の順を書いていない。今の型では `combo_steps(step_order)` ・`setup_steps` が順序の列を持つ（`migrations/000001_init_schema.up.sql` の索引 `idx_combo_steps_combo_id_order`）。
- **メモに無い列**：「相手キャラ非依存」をどう持つか（3 択の 1 つ。NULL 2 つで表すか、明示の列か）。
- **「なし」の記録**（原メモ §5 L97「本当に見当たらなければ『なし』と書いて登録できる」）：自由入力の `text` に「なし」と書くのか、空のグループを明示する状態を持つのかは書かれていない。
- **N 件目標**（原メモ §5）：目標値をどこに保存するか（セッション ・利用者の設定 ・保存しない）は書かれていない。「未達は警告どまり」の警告を出す画面上の位置も無い。
- **カスタムグループ**は「1 つだけ」（原メモ L65）＝グループの表は要らず、軸の表だけで足りる（解決版 L211 の形）。

#### 4.1-2 利用者との関係

| 今のデータ | 利用者に属するか | 根拠 |
|---|---|---|
| コンボ ・セットプレイ | **共有**（`user_id` を持たない。誰でも閲覧 ・編集 ・削除） | `REQ-001` `FR013`（L128）・`migrations/000001_init_schema.up.sql` L123-181 |
| タグ | **利用者ごと**（`tags.user_id NOT NULL`。他の利用者からは見えない） | 同 L91-97 ・`DES-003` §3.6 ・§3.7 |
| プリセット（カスタム） | **利用者ごと**（`presets.user_id`。NULL は組み込み。他人のものは一覧に出るが編集できない） | 同 L82-89 ・`FR013` |
| `combo_tags` | 列は持たないが `tags.user_id` で利用者スコープ | `DES-003` §3.7 の契約 1 ・2 |
| 利用者の「選択」 | **認証ではない**（名前を選ぶだけ。Cookie `tacpendium_user` でサーバのセッションに持つ。利用者スコープの経路は決まらなければ 428） | `DES-002` §8（L1539-）の A〜G ・`internal/api/*/handler.go` の `mw.RequireUserID` |

- **比較のセッションがどちらに合うか**：設計メモ 2 本に記述が無い（「自分」「当時の自分の状態」とは書くが、複数の利用者を前提にした記述は無い）。⇒ **問う一覧 Q3**。
- 事実として：「自分より」という相対の記録（原メモ §3.2「自分は列に置かない ・記録は相対的」）は、記録した人を前提にした内容である。一方、今の型で利用者ごとにしても、**利用者の選択は認証ではない**ので、同じ LAN の他の端末から利用者を選び直せば見える（`DES-002` §8 表 1）。

#### 4.1-3 キャラとの関係

| メモ | 今の型 | 合う／合わない |
|---|---|---|
| 自キャラ（原メモ §3.1） | `characters(id)` を外部キーで持てる（`combos.character_id` ・`setups.character_id` ・`combo_punish_*.self_character_id` と同じ形）。既定値の候補＝`users.main_character_id`（デフォルト表示キャラ）・`DES-005` §4.3.1 の「対象キャラの解決順（5 段）」 | 合う |
| 対戦相手キャラ | `characters(id)` を NULL 可の外部キーで持てる | 合う |
| 相手キャラ非依存 ／ カテゴリの自由入力（例＝胴着） | 今の `characters` 表に「カテゴリ」の概念は無い（列は `game_id` ・`code` ・`name_ja` ・`name_en` ・`custom_states`）。自由入力の TEXT 列を別に持つ形になる | 合う（新しい列で持つ）。カテゴリをマスタにしない＝原メモ §2「マスタ語彙は不要」 |
| フィルタ＝相手のカテゴリ（解決版 §5） | 自由入力なので表記ゆれが起きうる。絞り込みの方式（完全一致 ・部分一致 ・入力済みの値から選ぶ）は書かれていない | 決めていない |
| キャラ名の表示 | `useCharacters.ts:22`＝`en` は `name_en`（空なら `name_ja`）、**それ以外（`zh-Hans` ・`zh-Hant` ・`ko` を含む）は `name_ja`** | 今の型どおり（新機能に固有の差は無い） |
| ゲーム | `characters.game_id` を持つ（`DES-003` §1.1「将来の他ゲーム対応に備える」） | 合う（自キャラが決まればゲームが決まる。自キャラ未入力のときの扱いは決めていない） |

#### 4.1-4 今のアプリの横断の型に載せたときに要るもの

| 横断の型 | 今の対象 | 新しい表が持たない場合に起きること | 持つ場合に要るもの | 根拠 |
|---|---|---|---|---|
| 版の楽観排他（`version` ＋ 409） | **`combos` と `setups` の 2 表だけ**。目的＝「他の利用者の編集を誤って上書きしない」（`FR501`）。タグ ・プリセットは「個人スコープで奪い合わない」として対象外 | 2 つのタブ ・2 つの端末で同じセッションを開いて保存すると、後の保存が前の保存を黙って上書きする | `version` 列 ・`PATCH` の照合 ・409 の応答 ・`ConflictDialog`（`web/src/components/ConflictDialog.tsx` が在る）・`DES-002` §6.4 の対象表の改訂 | `DES-002` §6.4（L1261-1294） |
| ゴミ箱（`deleted_at`） | **`combos` と `setups` の 2 表だけ**。保持は無期限 ・完全削除はゴミ箱から明示 | セッションを消すと戻せない（物理削除）。または消す操作が無い | `deleted_at` 列 ・一覧からの除外 ・ゴミ箱の画面へのタブ ・完全削除 ・`DES-003` §5 の改訂 | `DES-003` §5（L1159-）・`/trash` の画面 |
| **セッションを丸ごと消す** | — | **原メモ ・解決版に記述が無い**（書かれているのは「グループ単位の削除は警告」「行の追加は警告なし」だけ＝原メモ §3.3）。「残すが再浮上させない」（§6）とは書く | — | ⇒ **問う一覧 Q5** |
| バックアップ ・リストア | **DB ファイルを丸ごと**（`VACUUM INTO`）。手動 5 世代 ・マイグレ前の自動 3 世代 | 何もしなくても入る（表単位の選別が無い） | 何も要らない | `DES-002` §6.3（L1181-）・`internal/infra/snapshot/doc.go` L1-19 |
| CSV の入出力（`FR401` ・`FR405`） | **コンボ ・セットプレイだけ**（zip の中の `combos.csv` ・`setups.csv`。定数は `internal/service/comboio` の `ComboCSVName` ・`SetupCSVName`） | 比較は CSV で持ち出せない（バックアップのファイルには入る） | 新しい CSV ・取込の検証（VAL）・`DES-002` §7.6 の改訂 | `DES-002` §7.6（L1478-）・`internal/service/comboio/export.go` |
| 利用者の削除（`M61-01`） | **タグ（`combo_tags` を含む）・カスタムプリセット（エイリアスを含む）・利用者の行**を明示的に消す。CASCADE は二重の保険。コンボ ・セットプレイは残る | 共有にするなら、何もしなくても残る | 利用者ごとにするなら＝`internal/service/user/delete.go` の `Delete`（L124-）と件数の口 `counts`（L84-）へ足す ・確認ダイアログ（`web/src/features/user/UserDeleteConfirmDialog.tsx`）の文言 ・`DES-003` §3.10 ・`DES-002` §8 の改訂 | `delete.go` L13-17 ・L124-129 |
| データの来歴（seed） | 新しい表はゲームデータではない（seed に関係しない） | — | DDL のマイグレは `_data_` を付けない（層 A）。検査＝`scripts/check-migration-license.sh` | `migrations/000001_init_schema.up.sql` L14 ・同スクリプト冒頭 |
| 前進の互換テスト | `internal/infra/migration/forward_compat_v010_test.go` が「v0.1.0 の DB を HEAD まで前進させても利用者の行が残る」を、表ごとの指紋（`tags` L171 ・`combos` L195 ほか）で守る | 新しい表は v0.1.0 に存在しないので、この検査の対象外になる | 次のリリース以後の DB からの前進を守るなら、別の始端の検査が要る（**今の検査の始端は v9 固定**） | 同ファイル L1-19 |

#### 4.1-5 Tier の固定の順序の列挙

| 面 | 今の型 | 要るもの | 根拠 |
|---|---|---|---|
| バックエンド | 列挙的文字列は `internal/model/` の定数（例 `HitTypeNormal = "normal"`） | Tier の値の定数（R2 で 4 段か 6 段か）・順序（並べ替えのキー）・入力の検証 | `AGENTS.md` §4 Go |
| フロント | `web/src/constants/` に同期した定数（24 ファイル在る） | 同じ値の定数 ・順序 | `AGENTS.md` §4 TypeScript |
| 検査 | `scripts/check-enum-sync.sh`＝**既定は warning（exit 0）** | — | 同スクリプト冒頭 |
| DB | `CHECK` 制約で値域を固定する型が在る（例 `combo_punish_starters.verdict` は Go 側の whitelist ・`combos` の版の列は `CHECK`） | 値域を DB で固定するか、Go 側で持つか | `migrations/000001_init_schema.up.sql` |
| i18n | **5 言語**（`ja` ・`en` ・`zh-Hans` ・`zh-Hant` ・`ko`）。キーの集合は `locales.test.ts` が両方向で一致を強制。中国語 ・韓国語は `scripts/locale-merge.mjs` を通す。**複数形キー（`_one` 等）は禁止** | Tier の表示名 ×5 言語 ・既定 2 グループの見出し（R1）×5 言語 ・画面の全文言 | `web/src/locales/locales.test.ts` L11-15 ・L132-133 |
| 並べ替えの規則 | 解決版 §2＝「格上 → 同格 → 格下」・プロは頂点 | 値の順と表示の順を一致させる | 解決版 L175 ・L189 |

### 3.2 API ・画面（§4.2）

#### 4.2-1 専用画面の置き場

| 項目 | 今 | 新機能に関わる事実 | 根拠 |
|---|---|---|---|
| ルート | 24 本（`*` を含む）。**`/compare` は「コンボ比較」（`ComparePage`）が使っている** | 新しいパスは `/compare` と別にする必要がある | `docs/handover/code-facts.md` §3 |
| ヘッダのナビ | **11 本**（コンボ ・マイコンボ ・比較 ・確定反撃 2 ・タグ ・取込 2 ・プリセット ・ゴミ箱 ・設定）。収まらないときは「削らず横スクロール」 | 12 本目になる。ヘッダの「比較」の文言（`header.nav.compare`＝「比較」）と並ぶ | `web/src/components/Header.tsx` L43-64 ・`DES-005` §4.1 の注記 |
| スマホのフッター | 固定 4 つ（コンボ ・マイコンボ ・新規 ・設定） | 置くかは決めていない | `DES-005` §4.2 |
| スマホのホーム | 「スマホ専用」・大きなボタンで主要機能へ | 置くかは決めていない | `DES-005` §5.2 ・`home.*` のキー |
| 画面の数 | `DES-005` §2 の画面一覧は 22 行（削除済み 1 を含む） | 1 行足すことになる | `DES-005` §2 |
| i18n のキー | `compare`（L761 の節）・`header.nav.compare`（「比較」L968）・`home.compare`（「コンボ比較」L1208）が既に在る | 新しい節の名前は別にする必要がある | `web/src/locales/ja.json` |
| 定数 | `web/src/constants/compare.ts`（`MAX_COMPARE_COMBOS = 5`） | 名前が重なる | 同ファイル |

#### 4.2-2 PC の表 ・スマホのカード

| メモ | 今の部品 | 合う／合わない |
|---|---|---|
| PC＝表（列＝比較対象 ・Tier 順 ・Tier を最上行に）（解決版 §2） | `web/src/components/ui/table.tsx`（shadcn）。**コンボ比較（`DES-005` §5.8）が「列＝比較対象 ・行＝項目」の同じ向きの表を持つ**（列の見出し ・列ごとの「外す」・639px 以下で行見出しの列を 80px にする規則） | 合う（向きが同じ型が在る） |
| 既定 2 グループ＝**列ごとの可変長リスト**（解決版 §3） | コンボ比較の表は「全列が同じ行を持つ」型。列ごとに長さが違う束を 1 つの表の中に置く型は今のアプリに無い | 合わない（新しい描き方が要る）。案は表の 1 つのセルに束を縦に並べる ・グループごとに行を足す 等（決めていない） |
| カスタム軸＝全列共有の名前付き行 | コンボ比較の行と同じ型 | 合う |
| スマホ＝Tier でまとめたカードを縦に積む ・カスタム軸だけ「軸ラベル＋相手チップ」の小さな表（解決版 §2） | `card.tsx` ・`sheet.tsx`（ボトムシート）。一覧 ・マイコンボ ・影響コンボは 639px 以下で表の代わりにカードを描く（`DES-005` §7 `CHANGE-239`）。**「軸ラベル＋相手チップ」の小さな表に当たる部品は無い** | 一部合う（R3＝実装時） |
| ブレークポイント | スマホ〜639px ・タブレット 640〜1279px ・PC 1280px〜（Tailwind 標準） | タブレット幅でどちらを出すかは書かれていない | `DES-005` §4.4 |
| ダークモード | `darkMode: ["class"]` ・`.dark` の色の変数（`web/src/index.css` L99-103）。配色は localStorage `ui-theme-v1` | 色の変数を使えば追随する。**Tier の色分けをするなら両方の配色で色を決める必要がある**（メモに色の記述は無い） |
| 入力の途中で離れる | `NavigationGuardProvider`（未保存で離れるときの確認）がエディタ ・詳細で使われている | 使える |

#### 4.2-3 「グループ単位の削除は警告 ・行の追加は警告なし」

- 今の型：shadcn の `alert-dialog.tsx` を各機能が包んだ確認ダイアログが 20 個ほど在る（例 `DeleteComboConfirm.tsx` ・`TagDeleteConfirmDialog.tsx` ・`PresetDeleteConfirmDialog.tsx` ・`UserDeleteConfirmDialog.tsx` ・`PermanentDeleteConfirm.tsx`）。**汎用の確認ダイアログ部品は無い**（機能ごとに 1 ファイル）。
- 「破壊的な操作だけ確認する」は `DES-002` §6.3「危険操作時の確認ダイアログ」と同じ向き。
- ⇒ **合う**（同じ型で 1 つ足す）。
- 事実：「グループ単位の削除」が**既定 2 グループ**（列ごとの束）で何を消すのか（全列の『できていること』を全部か、1 列分か）は解決版で列ごとの束に変わった後に書き直されていない。原メモ §3.3 の理由は「全列分まとめて失う」。⇒ **問う一覧 Q6**。
- 行（項目）1 つ ・列（比較対象）1 つを消すときに確認するかは書かれていない。

#### 4.2-4 一覧（新しい順 ・再浮上させない ・フィルタ）

| メモ | 今の型 | 合う／合わない | 根拠 |
|---|---|---|---|
| 新しい順の素の一覧（解決版 §5） | BE の `limit` ／ `offset` ・並びの第 2 キーに `id`（ページの境で重ならない） | 合う | `web/src/features/combo/pagination.ts` L1-17 |
| ページ送り | `ComboListPagination`（全件数 ・件数 50 ／100 ／200 ／500 ・既定 100）を 4 面が使う。ページは**一覧 ・マイコンボ ・ゴミ箱は URL の query**（`page` ・`per_page`）、**比較の追加モーダルは useState** | 合う（部品を使い回せる） | 同上 |
| フィルタ＝自キャラ ／ 相手のカテゴリ ／ Tier | 一覧のフィルタは URL の query に持ち、sessionStorage `combo-list-filters-v1`（台帳 #6）が写す | 合う。**新しいストレージのキーを作るなら台帳への追記が要る**（`AGENTS.md` §10.X） | `web/CLAUDE.md` §1 |
| フィルタ＝**Tier**（セッションの一覧を Tier で絞る） | Tier は**列（比較対象）の属性**で、セッションの属性ではない。「その Tier の相手を含むセッション」と読むのか等は書かれていない | 決めていない | 解決版 §5 ・データモデル節 |
| 再浮上させない | 今のアプリに「再浮上」の機構は無い（入れないことは今の型と衝突しない） | 合う | — |
| 気づき → メモへ起票の導線を最前面に（解決版 §5） | メモ機能が無い（§3.3） | 合わない（出口が無い） | — |

#### 4.2-5 エクスポート（名前 ・ID のマスク ・既定 ON ・保存は生）

| 今の書き出し | 何が使えるか | マスクとの関係 | 根拠 |
|---|---|---|---|
| 画像（PNG）・PDF | `web/src/features/combo-io/export-image/capture.ts`＝**「HTMLElement → PNG」の汎用の核**（`html-to-image`・MIT）。PDF は `pdf-lib`（MIT）で自動ページ分割（`paginate.ts`）。PNG は 1 枚で canvas の上限に当たれば明示のエラー | 比較の表を描いた要素を渡せば使える（**新しい依存は要らない**）。マスクは描く前の値の置き換えで掛けられる | `capture.ts` L1-22 |
| クリップボード（`FR404`） | `clipboard.ts`＝`text/html`（表）＋`text/plain`（TSV）を `ClipboardItem` で書く | 同じ型で表をコピーできる。マスクは同じく値の置き換え | `clipboard.ts` L1-5 |
| 書き出しダイアログ | `ExportDialog.tsx`＝項目のチェックボックスで選ぶ型 | 「名前 ・ID を隠す（既定 ON）」のチェックボックスを置く型が在る | `ExportDialog.tsx` L332 ・L382 |
| CSV | コンボ ・セットプレイの可搬化（再取込できる形）。**DB の管理列は出さない** | 比較の CSV は無い。マスクした CSV を再取込すると名前 ・ID が失われる（保存は生 ・マスクは出口の帰結） | `DES-002` §7.6 |
| バックアップ | DB ファイルの丸ごとの複製。**任意の場所への書き出し（ダウンロード）経路は持たない**（`snapshots/` に置くだけ） | マスクを掛けられない（生のまま）。**アプリの外へ出る経路ではない** | `DES-002` §4.2.1「持たせなかった分岐」 |
| CSP | `img-src` ・`connect-src` に `data:` `blob:` を既に許している（画像 ・PDF の書き出し ・ダウンロードのため） | 同じ書き出しなら CSP の変更は要らない見込み | `DES-002` §10.2 |

- メモ（原メモ §8 ・解決版 §8）は**何の形で書き出すか**（画像 ・PDF ・テキスト ・CSV）を書いていない。⇒ **問う一覧 Q8**。
- 「保存は生 ・マスクは出口」は今の型（バックアップは生 ・書き出しは別経路）と**合う**。バックアップにマスクを掛けないでよいかは ⇒ **問う一覧 Q9**。
- `docs/legal/combmgr-battlelog-source-decision.md` §7「共有 ・エクスポート経路では相手の識別子を出さない／削る」。原メモ §8 は「既定 ON ・OFF も可」＝**OFF を選べる点で DR §7 の文言（出さない／削る）より緩い**（原メモ L127 は「整合」と書く）。⇒ §6 想定外の発見 F4。

#### 4.2-6 LAN 共有

| 事実 | 根拠 |
|---|---|
| LAN 共有モード＝`0.0.0.0` で待ち受け、同じ Wi-Fi の機器から開ける。**開いた人が追加 ・変更 ・削除できる**（同意のダイアログの文言） | `DES-002` §3.2 ・§3.4 |
| **外の回線からは開けない**（接続 URL のホストは私設 IP。Host の許可リスト） | `DES-002` §3.4 ・§4.4 |
| 簡易パスワードは**全員共通の 1 本**。利用者の選択は認証ではない | `DES-002` §8 |
| ⇒ DB にあるものは、LAN 共有の間、LAN の機器から**すべて見える**（利用者ごとのタグも、利用者を選び直せば見える） | 同上 |
| 原メモ §8「問題になるのはインターネットへの公開」。LAN 共有は「インターネットへの公開」ではない（外から開けない）。LAN の中の他人（家族 ・ゲスト）に比較の記録（第三者の名前 ・ID を含む）が見えることについての記述はメモに無い | 原メモ §8 ・`DES-002` §8「自宅 LAN 内は信頼する割り切り」 |
| 将来の Web 公開については `DES-002` §8 の G が「公開版を作る人が忘れないための要件」を残している（利用者のセッションの上限 等）。比較の記録の扱いは書かれていない | `DES-002` §8 表 G |

### 3.3 出口（メモ機能）＝残課題 R4（§4.3）

#### 4.3-1 今のアプリにある「書きとめる場所」と「外へ出す経路」

| 今あるもの | 性質 | 比較の出口として | 根拠 |
|---|---|---|---|
| コンボの備考（`combos.memo`） | 1 つのコンボに属する自由テキスト ・**共有** | コンボに属さない気づきの置き場ではない | `migrations/000001_init_schema.up.sql` combos |
| セットプレイの説明（`setups.description`） | 1 つのセットプレイに属する | 同上 | 同 setups |
| 確定反撃系の `note`（4 表）・成立条件の `note` | 検証の補足 | 同上 | 同 L213-270 |
| タグ | 名前 ・色だけ（本文を持たない） | 本文の置き場ではない | `DES-003` §3.6 |
| クリップボード（`FR404`） | 表 ＋ TSV | **最小の出口の候補**（外のメモアプリへ貼る） | `clipboard.ts` |
| 画像 ・PDF の書き出し | 汎用の核 | 外へ持ち出す出口の候補 | `capture.ts` |
| テキスト（.txt ・.md）の書き出し | **今のアプリに無い**（CSV ・zip ・PNG ・PDF だけ） | 作るなら新しい | — |

- **アプリの中に「気づきを起票して永続させる」場所は無い。**（grep `memo` は `combos.memo` とマイコンボ〔`mycombo`〕に当たるだけ）
- 最小の出口の候補として並べられるもの（費用 ・中核との関係）：
  - (a) **気づき 1 件をクリップボードへコピー**＝既存の型の使い回し。費用 小。中核「流れは一方向（比較 → メモ）」に反しない。永続はアプリの外。
  - (b) **セッション全体を表としてコピー**（FR404 と同じ `text/html` ＋ TSV）＝費用 小。マスクを掛ける位置がここにも要る（外へ出る経路のため）。
  - (c) **テキスト（.md 等）の書き出し**＝新しい経路。費用 中。
  - (d) **メモ（Recurfold）を先に取り込む**＝費用 大。R4 の文字どおり。
  - (e) **出口を作らず比較だけ作る**＝原メモ §7「出口そのもの」・解決版 §5「導線を最前面に」と**反する**（反することを明記）。

#### 4.3-2 `recurfold/combmgr-memo-spine-design.md` は本アプリに入る前提か

| 文書の記述 | 読める範囲 |
|---|---|
| `docs/human-notes/future-notes/INDEX.md` L62-64「**別プロジェクト化した構想**（2026-09-23・**将来この repo へ取り込む予定があるため archive とは分ける**）」「`recurfold/`（一人 SNS メモ ＝ 別プロジェクト Recurfold）」 | **今は別プロジェクト。将来このリポジトリへ取り込む予定**と書かれている |
| メモ背骨 §3「デフォルトの初期値はアプリの現在キャラを引く」「E-2（デフォルト表示キャラ機構）と同じ器で設計する」・§6「メディア参照はコンボの機構を再利用」・§7.5「Tacpendium で自分の脳内を見た」 | 書かれた時点（2026-06-26）では**本アプリの中の機能として**設計されている |
| 原メモ §6「同じアプリの中で、メモ＝再浮上する／比較＝再浮上しない」 | 原メモ（2026-06-26）も同じアプリの中を前提にしている |
| `followup-backlog.md` の `devcontainer-nested-projects-in-go-pattern`（2026-11-30）が、devContainer に相乗りした別プロジェクトの 1 つとして「redurfold」（＝「recurfold」の誤記と注記）を挙げる | 別のディレクトリ（`_sidecar/`）で開発されている |
| `REQ-001` §7 フェーズ5 の機能拡張は「アップデート戦略 ／ インライン編集 ／ 他プレイヤー比較」の 3 つ（L432）。**メモ機能は入っていない** | フェーズ5 の範囲にメモ機能は無い |

⇒ 「本アプリに入る前提か ・別のアプリか」は、**文書の間で時点によって違う**（2026-06 は同じアプリ ／ 2026-09-23 以後は別プロジェクト ・将来取り込む予定）。いつ取り込むかを書いた文書は見つからなかった。⇒ **問う一覧 Q2**。

### 3.4 費用の見積もり（§4.4）

#### 4.4-1 サブの割り方の案（並べるだけ）

**案 A（4 本）**

| サブ（仮） | 触る面 | CHANGE の要る設計書 | 新しい E2E の見込み |
|---|---|---|---|
| A1 スキーマ ・API | `migrations/000018_*`（DDL ・忠実な down）・`internal/{model,repository,service,api}/playercompare`（仮）・ルート ・Tier の定数 ・VAL ・[利用者の削除 ・楽観排他 ・ゴミ箱] | `DES-003`（表 ・ER 図 ・§5 ・§3.10）・`DES-002` §4.2（API）・§6.4（楽観排他の対象表）・`DES-006`（VAL）・`SUPP-001`（ディレクトリ） | 0〜1（API は Go の httptest。E2E は画面の後） |
| A2 画面 PC（一覧 ・編集 ・表） | `web/src/pages/` ・`features/player-compare/`（仮）・ルート ・ヘッダ ・i18n 5 言語 ・確認ダイアログ ・定数 | `DES-005`（§2 画面一覧 ・§4.1 ヘッダ ・新しい §5.x）・`REQ-001`（FR の採番） | 2〜3（作る ・足す ・グループの削除の警告 ・一覧） |
| A3 スマホ（カード ・軸の小さな表） | 同上の 639px 以下 | `DES-005` §7 ・新しい §5.x | 1〜2（幅 390） |
| A4 書き出し（マスク）・出口 | `features/combo-io` の核の使い回し ・クリップボード | `DES-005` §5.13a 系 ・新しい §5.x | 1〜2（マスクの ON ／ OFF） |

**案 B（2 本）**＝B1 スキーマ ・API ／ B2 画面（PC ・スマホ ・書き出しを一括）。サブ 1 本の差分が大きくなる（サブの粒度の規則は設計卓の playbook 側にあり、本調査の必読に無いため読んでいない）。

**案 C（出口を先に）**＝C0 メモ（Recurfold）の取り込み、または最小の出口 → C1… 案 A。C0 が大きい。

- **既存の E2E は 143 本**（`ls web/e2e/*.spec.ts | wc -l`）。触れうる既存 spec＝`m22-02-login-and-user-select` ・`m48-05-user-session` ・`m61-01-user-delete`（利用者ごとにするなら）・`m42-03-backup-restore`（入れるなら）・`m51-03-cjk-languages`（i18n）・ヘッダのナビを数える単体テスト（`Header.test.tsx` 等）。
- 依存の追加は要らない見込み（表 ・カード ・ダイアログ ・画像 ・PDF ・クリップボードの部品が揃っている）。

#### 4.4-2 壊れうる既存の面

| 面 | 新しい表を足したときの事実 | 根拠 |
|---|---|---|
| バックアップの形式の版 | 形式は「DB ファイル」。ファイル名の版＝**スキーマ版（マイグレの番号）**。マイグレを 1 本足すと版が 17 → 18 に上がる（今の最大は `000017`） | `internal/infra/snapshot/doc.go` L7-17 ・`migrations/` |
| リストアの互換（古い版のバックアップ） | 版 ≦ 実行ファイルの最大版なら選べる（`Restorability`＝版 0 と新しすぎる版だけ拒む）。リストアの再起動の周回で `ApplyRestore` → `prepareSchema` がマイグレを前進させる（前に自動スナップショット）。⇒ **古いバックアップへ戻すと新しい表は空で作られる**（比較の記録はその時点に戻る＝他のデータと同じ） | `internal/service/backup/service.go` L45-51 ・`cmd/tacpendium/boot_steps.go` L78 ・L85 |
| リストアの互換（新しい版を古い実行ファイルで） | `newerVersion` で選べない（既存の動作どおり） | 同上 |
| マイグレ前の自動スナップショット | 未適用のマイグレがあると取る。初めて当たる利用者の DB で 1 回取られる | `DES-002` §6.3 |
| 利用者の削除 | 利用者ごとにすると `delete.go` の明示削除 ・件数の口 ・確認の文言 ・`m61-01` の E2E に波及。共有なら波及なし | §3.1 4.1-4 |
| CSP | 書き出しが今の型（`data:` `blob:`）の中なら変更なし。外へ通信しない限り `connect-src 'self'` に当たらない | `DES-002` §10.2 |
| i18n の検査 | キーを 5 言語に同時に足さないと `locales.test.ts` が赤。中国語 ・韓国語は `locale-merge.mjs`。`referenced-keys.test.ts` ・`forbidden-words.test.ts` ・`retired-words.test.ts` も在る | `web/src/locales/` |
| ブラウザストレージの台帳 | 新しいキーを使うなら台帳への追記（CHANGE 経由）と `check-browser-storage-keys.sh`。**比較の記録そのものをブラウザストレージへ置くのは禁止用途**（DB 永続化対象のデータ） | `AGENTS.md` §10.X ・`web/CLAUDE.md` §1 |
| 列挙の同期 | `check-enum-sync.sh`（warning） | §3.1 4.1-5 |
| ヘッダ | 12 本目。1280px で収まるかは実測が要る（過去に 13 本目で崩れた記録＝`DES-005` §4.1 の注記 `CHANGE-088`） | `DES-005` §4.1 |
| 名前の衝突 | `/compare` ・`compare.*` のキー ・`constants/compare.ts` ・ヘッダの「比較」 | §3.2 4.2-1 |
| 前進の互換テスト | v0.1.0 起点の検査は新しい表を見ない（§3.1 4.1-4） | `forward_compat_v010_test.go` |
| スキーマ承認ゲート | 新しい表＝`phase5-overview` §2.4 の「候補：他プレイヤー比較＝有りの見込み・起票時」に当たる | `phase5-overview.md` L97 |

---

## 4. 設計メモと今のアプリの差の表

| # | メモの記述（出典） | 今のアプリ | 判定 |
|---|---|---|---|
| 1 | 専用画面を持つ ・メモと器を分ける（原 §1） | 画面を 1 つ足す型は在る | 合う |
| 2 | 機械は集計しない ・分析しない ・ハイライトしない（原 §2 ・§4 ・解決版ガードレール） | 比較の画面に集計の部品を持ち込まなければ衝突しない | 合う |
| 3 | 自由入力 ・マスタ語彙なし（原 §2） | TEXT 列で持てる | 合う |
| 4 | タイトル任意 ・未入力なら年月日（原 §3.1） | 表示時に `created_at` から作るか、保存時に入れるかは書かれていない。日付の表記は言語ごとに違う（5 言語） | 決めていない |
| 5 | 自キャラ ・相手キャラ ／ 非依存 ／ カテゴリ（原 §3.1） | `characters` の外部キー ＋ 自由入力の列 | 合う（「非依存」の持ち方は決めていない） |
| 6 | 当時の自分の状態（自由入力）（原 §3.1） | TEXT 列 | 合う |
| 7 | 列＝比較対象 ・自分は列に置かない（原 §3.2） | コンボ比較と同じ向きの表 | 合う |
| 8 | Tier 必須 ・固定の順序の列挙（解決版 §4） | 定数 ＋ フロント定数 ＋ 5 言語 | 合う（段の数＝R2 が未決） |
| 9 | 名前 ・ID ・状態（任意）（原 §3.2） | TEXT 列 | 合う |
| 10 | 既定 2 グループ＝列ごとの可変長リスト（解決版 §3） | 今の表の部品は全列が同じ行を持つ型 | 合わない（描き方が新しい） |
| 11 | カスタムグループ 1 つ＝全列共有の名前付き行 ・空セル OK（解決版 §3） | コンボ比較の行と同じ | 合う |
| 12 | グループ単位の削除は警告 ・行の追加は警告なし（原 §3.3） | 確認ダイアログの型が在る | 合う（既定 2 グループで何を消すかは決めていない） |
| 13 | N 件目標 ・未達は警告どまり（原 §5） | 該当する型は無い | 決めていない（保存先 ・画面の位置） |
| 14 | 「なし」と書いて登録できる（原 §5） | 自由入力 | 決めていない（明示の状態を持つか） |
| 15 | 残すが再浮上させない（原 §6） | 再浮上の機構は無い | 合う |
| 16 | 集計 ・可視化も乗せない（原 §6） | — | 合う |
| 17 | 出口＝メモへ起票 ・導線を最前面に（原 §7 ・解決版 §5） | メモ機能は無い | 合わない（R4） |
| 18 | 保存は生 ・マスクは出口 ・既定 ON ・OFF 可（原 §8） | 書き出しは保存と別経路。バックアップは生の DB ファイル | 合う（書き出しの形は決めていない） |
| 19 | 相手 ID はローカル限定（原 §8 が DR を参照） | 外へ送る経路を作らなければ合う。LAN の機器からは見える | 合う（LAN の中の見え方は決めていない） |
| 20 | PC＝表 ・Tier 順 ・Tier を最上行に（解決版 §2） | 表の部品 | 合う |
| 21 | スマホ＝Tier ごとのカード ・軸の小さな表（解決版 §2） | カードの型は在る。軸の小さな表の部品は無い | 一部合う（R3） |
| 22 | 一覧＝新しい順 ・フィルタ 3 つ（解決版 §5） | ページ送り ・URL の query の型 | 合う（Tier のフィルタの意味は決めていない） |
| 23 | （記述なし）利用者に属するか | タグ ・プリセット＝利用者ごと ／ コンボ ・セットプレイ＝共有 | 決めていない |
| 24 | （記述なし）版の楽観排他 | `combos` ・`setups` だけ | 決めていない |
| 25 | （記述なし）セッションの削除 ・ゴミ箱 | `combos` ・`setups` だけ | 決めていない |
| 26 | （記述なし）CSV の入出力 | コンボ ・セットプレイだけ | 決めていない |
| 27 | （記述なし）行 ・列の並び順 | 順序の列を持つ型は在る | 決めていない |
| 28 | （記述なし）画面の名前（「比較」） | `/compare` ・「比較」はコンボ比較 | 合わない（名前が重なる） |
| 29 | スマホ（LAN 経由）（原 §9-2） | LAN 共有で開ける | 合う |
| 30 | i18n（記述なし） | 5 言語必須 | 決めていない（R1 の文言を 5 言語でどう訳すか） |

---

## 5. 開発者に問う一覧

| # | 問い | 選択肢 |
|---|---|---|
| Q1 | 作るか。作るなら今のフェーズか | (a) フェーズ5 で作る ／ (b) 作らない（理由を残してクローズ）／ (c) 後のフェーズへ |
| Q2（R4） | 出口が無いまま比較を先に作るか | (a) メモ（Recurfold）を先に取り込む ／ (b) 最小の出口（コピー ・テキストの書き出し）で代える ／ (c) 出口なしで作る（原メモ §7 に反する）|
| Q3 | 比較のセッションは利用者に属するか | (a) 利用者ごと（タグと同じ型。利用者の削除で消える）／ (b) 共有（コンボと同じ型）／ (c) 利用者の列を持つが全員に見える |
| Q4 | 版の楽観排他（`version` ＋ 409）を持つか | (a) 持つ ／ (b) 持たない（後の保存が勝つ） |
| Q5 | セッションを丸ごと消せるか ・ゴミ箱に入れるか | (a) 消せる ・ゴミ箱あり ／ (b) 消せる ・確認して物理削除 ／ (c) 消せない（残すだけ） |
| Q6 | 既定 2 グループの「グループ単位の削除」は何を消すか | (a) 全列の当該グループ ／ (b) 1 列（1 人の相手）の当該グループ ／ (c) 両方 |
| Q7（R1） | 既定 2 グループの見出しの最終の文言（5 言語） | (a) 解決版の案「この相手が自分よりできていること ／ できていないこと」／ (b) 別の SF6 の口語（文言を指定） |
| Q8 | 書き出しの形 | (a) 画像 ・PDF ／ (b) クリップボード（表）／ (c) テキスト ／ (d) 複数 |
| Q9 | バックアップにはマスクを掛けない（生のまま）でよいか | (a) 掛けない（保存は生）／ (b) 何らかの区別が要る |
| Q10 | LAN 共有の間、比較の記録（第三者の名前 ・ID）が LAN の機器から見えてよいか | (a) よい（自宅 LAN は信頼する割り切りのまま）／ (b) 何らかの制限が要る |
| Q11（R2） | Tier の段の数 | (a) 4 段（プロ ／ 1 つ上 ／ 同格 ／ 1 つ下）／ (b) 6 段（＋ 2 つ上 ／ 2 つ下） |
| Q12 | CSV の入出力に入れるか | (a) 入れる ／ (b) 入れない（バックアップのファイルだけ） |
| Q13 | 画面の名前 ・ナビの置き場 | (a) ヘッダに 12 本目 ／ (b) 別の置き場（設定 ・ホーム等）。名前は「コンボ比較」と区別できるもの |
| Q14 | 「相手キャラ非依存」の持ち方 ・相手のカテゴリでの絞り込みの方式 | (a) 完全一致 ／ (b) 部分一致 ／ (c) 入力済みの値から選ぶ |
| Q15 | 一覧の「Tier のフィルタ」の意味 | (a) その Tier の相手を含むセッション ／ (b) 別の意味 |
| Q16 | N 件目標を保存するか | (a) セッションごと ／ (b) 利用者の設定 ／ (c) 保存しない（作らない） |
| Q17 | 書き出しのマスクの OFF を許すことと、DR §7「出さない／削る」との関係 | (a) 原メモ §8 のとおり OFF 可（DR の追記が要るか）／ (b) DR に合わせて OFF を持たない |

---

## 6. 想定外の発見 ・矛盾の事実

| # | 事実 | 根拠 |
|---|---|---|
| F1 | **「比較」の名前が既に使われている**＝ルート `/compare`（`ComparePage`＝コンボ比較）・ヘッダの「比較」（`header.nav.compare`）・`home.compare`「コンボ比較」・i18n の節 `compare` ・`web/src/constants/compare.ts`。画面一覧（`DES-005` §2 #8）も「コンボ比較」 | `code-facts.md` §3 ・`ja.json` L761 ・L968 ・L1208 |
| F2 | 原メモ §3.3「グループ単位の削除＝全列分まとめて失う」は、共有の行のグリッドを前提にした理由。解決版 §3 で既定 2 グループは**列ごとの可変長リスト**に変わったが、§3.3 の削除の単位は書き直されていない（解決版のデータモデル節 L212 は原メモの文をそのまま再掲） | 原メモ L70 ・解決版 L181 ・L212 |
| F3 | 解決版は節の番号が §1〜§5 の次に §8 へ飛ぶ（§6 ・§7 が無い）。§8 は「再掲のみ」 | 解決版 L200 |
| F4 | 原メモ §8 は「既定 ON ・**OFF も可**」とし、L127 で DR と「整合」と書く。DR §7 の文言は「共有 ・エクスポート経路では相手の識別子を**出さない／削る**」（バトルログの文脈）。OFF を選べる点で文言が一致しない | 原メモ L124-127 ・DR §7 L51 |
| F5 | メモ背骨は 2026-06 時点で「本アプリの中」を前提に書かれ、INDEX（2026-09-23）は「別プロジェクト ・将来取り込む予定」とする。原メモ §6 も「同じアプリの中で」と書く | §3.3 4.3-2 |
| F6 | `code-facts.md`（2026-11-18 生成）に `DELETE /api/users/:id` ・`GET /api/users/:id/deletion-preview`（`M61-01`）が載っていない（再生成の前） | `internal/api/user/routes.go` L12-16 |
| F7 | 前進の互換テストの始端は v0.1.0（v9）固定であり、v9 の後に足された表（`move_features`＝000016）や今後の新しい表は、指紋の対象にならない | `forward_compat_v010_test.go` L1-19 ・L171-247 |
| F8 | 解決版 R5 の「M18/M19 と競合させない」は 2026-11-10 の注記で「古い前提」と書かれている | 解決版 L233 |
| F9 | キャラ名は `zh-Hans` ・`zh-Hant` ・`ko` でも `name_ja` を出す（新機能に固有ではない既存の事実） | `useCharacters.ts:22` |

---

## 7. 要決定事項（推奨は書かない）

1. 作るか ・いつ作るか（Q1）。`M67-overview` §5 #1。
2. 出口（R4）の扱い（Q2）。`M67-overview` §5 #2。
3. 利用者に属するか ・楽観排他 ・削除とゴミ箱 ・CSV（Q3 ・Q4 ・Q5 ・Q12）＝**スキーマの形が決まる 4 問**。スキーマ承認ゲート（`phase5-overview` §2.4）の前に要る。
4. 見出しの文言（R1＝Q7）・Tier の段の数（R2＝Q11）。`M67-overview` §5 #3。
5. 書き出しの形 ・マスクの範囲 ・DR との関係（Q8 ・Q9 ・Q17）。
6. LAN の中での見え方（Q10）。
7. 画面の名前 ・置き場（Q13 ・F1）。
8. 細部（Q6 ・Q14 ・Q15 ・Q16、並び順の列）。作るサブの起票の前か、Plan で決めるか。
9. サブの割り方（§3.4 案 A ・B ・C）。

---

## 付録：作業ツリーの差分

本レポートと `docs/progress/progress-log.md` の索引行だけ。

```
$ git status --short
 M docs/progress/progress-log.md
?? docs/progress/M67-RESEARCH-01-report.md
```

`/rsch`（`research_plan`）の制約によりコミットはしていない。

*以上、M67-RESEARCH-01 調査レポート。*
