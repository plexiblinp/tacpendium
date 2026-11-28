# 設計伝達レポート（例外レポート） — M42-04 `v0.1.0` の DB からの前進を守る検査

| 項目 | 内容 |
|---|---|
| **対象** | **親チャット（設計卓）** |
| **発信** | 製造担当 Claude Code（`/ipf M42-04`・2026-09-23） |
| **指示書** | `docs/instructions/M42-04-forward-compat-check-from-v010.md` v1.0.0 |
| **実装コミット** | ブランチ `claude/modest-goodall-20mgue` ／ 起点 `db5b1d8` ／ 実装 3（`5ea7842` ／ `185f694` ／ `f78f367`）＋ 文書（完了報告・レビュー・本レポート・開発者裁定の反映 `81a00c0` ほか）。すべて push 済みで、HEAD が最新 |
| **関連** | 完了報告 `docs/progress/M42-04-completion-report.md` ／ レビュー `docs/progress/m42-04-review.md` ／ progress-log `M42-04` 節 |
| **レビュー集計** | 高 2 ／ 中 4 ／ 低 2 ＝ 全 8 件・採用 8 ／ 不採用 0・「高」の不採用 0 件・再レビュー往復 1 回（上限 2） |
| **源泉** | 同一セッション内で生成（実測を反映済み）。2026-09-23 の開発者裁定 2 件（§3-1）を反映済み |

本書は **①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題**に絞る。指示書どおりの部分は割愛する。

**★最重要は §1-1（`moves` は seed と利用者の混在表である）と §4 の 1 行目（セットプレイ専用の特殊な技の編集を実装するサブへの申し送り）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 ★`moves` は seed と利用者の混在表である（母集団の確定）

- 指示書 §3.3-2 の例示に `moves` は無かった。しかし `POST /api/moves/:id/rush-variant` が、利用者の操作で `moves` へ行を INSERT する（`internal/repository/move/rush.go` の `insertRushVariantSQL`）。レビュー 高-1 で指摘され、製造も確かめた。
- **確定した母集団は 17 表である。** 含めないのは `games` ／ `characters` ／ `move_commands` ／ `move_derivations` の 4 表で、アプリ本体に書き込み経路が無い。
- **⇒ `DES-003` に「`moves` は seed 行と利用者が生成した rush 行が混ざる表である」を明文化してほしい。** `users` ／ `tags` ／ `presets` ／ `preset_aliases` には既に「hybrid 表」の注記がある（`000009` のコメント等）。`moves` だけが「ゲームデータの表」として読まれやすい。

### §1-2 前進の検査の「指紋」の規約（後続のマイグレ製造が従うもの）

- 表ごとの指紋クエリで、利用者の行を前後で比べる（`internal/infra/migration/forward_compat_v010_test.go` の `userRowTables`）。
  - seed の表への参照は、id ではなく code を JOIN して比べる。
  - 利用者の行だけを持つ表は、目印で絞らず全行を取る。
  - `combos` は 32 列すべてを比べる。
- **正当な形の変更（列の改名等）で赤くなったら、`userRowTable.after`（前進後に使うクエリ）を足して吸収する。**
- **表・列・破壊確認を外すことは、開発者の承認なしに行わない**（テスト冒頭の注記）。
- **⇒ `SUPP-001` §5.5.2 の近くに「マイグレを足すサブは `-run ForwardCompat` が緑であること。正当な形の変更は `after` で吸収し、検査を弱めない」を 1 行足すことを提案する。** 規約は変えていない（CHANGE なし）。追記するかどうかは設計卓の判断である。

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| # | 何を | 開発者の裁定（2026-09-23） | 実装への影響 |
|---|---|---|---|
| 1 | `PATCH /api/moves/:id`（`/moves/edit`）による seed の技の値の編集を、前進で守るか | **残さない。** 同画面は URL 直打ちでしか遷移できず、存在も記載していない。将来、同画面で編集できるのは「セットプレイに出すだけの特殊な技」だけになる | なし（実装どおり。godoc を推測から裁定へ書き換えた） |
| 2 | v0.1.0 の利用者の DB が v9 か | **当たっている**（手元の v0.1.0 の DB で `schema_migrations` が `9|0`） | なし（sha256 の固定の前提が実データでも成り立つ） |

### 3-2 推測で進めた点

| # | 何を | 推測の中身 | 根拠 |
|---|---|---|---|
| 1 | 含めない 4 表の判断 | 本番コードの書き込み経路を `grep` した。ヒットは `internal/seedgen/`（生成器）と `UpsertByCode`（テスト以外に呼び出し元 0）だけだった | 完了報告 §2.2 |
| 2 | rush 行の元技を動的に選ぶ | 「rush 行をまだ持たない地上の normal / unique」の先頭（キャラ code・技 code 順）を選ぶ。ryu は seed で全対象に rush 行を持つことを実測した（ryu で絞ると 0 行になった） | 完了報告 §2.4 |
| 3 | 利用者の行の INSERT に `db.Open` を使う | 指示書の「アプリと同じ DSN」を、`db.Open` の DSN と読んだ。`M42-02` が DSN を変えても追随するのは正しい | 完了報告 §2.3 |

---

## §4 設計担当が未把握の残課題・申し送り

- **★申し送り（§3-1 の裁定 1 から）**：将来「セットプレイに出すだけの特殊な技」を `/moves/edit` で編集できるようにするサブへ。その値は利用者が個別に埋める利用者データであり、ゲームのアップデートでも上書きされない。⇒ そのサブで、その行を前進の検査（`forward_compat_v010_test.go` の `userRowTables` の `moves` と `destroyCases`）へ足す必要がある。テストの godoc にも同じ申し送りを書いた。followup へ `setplay-special-move-edit-forward-compat` として登録するかは設計卓の判断である。
- **`M43`（リリース）のサブへ引く候補 2 行**（受理の手番で設計卓が判断）：
  - (a) リリース前に `go test ./internal/infra/migration/ -run ForwardCompat -count=1` を通す。
  - (b) `v0.2.0` を公開した後、始端を足す（手順はテスト冒頭の注記と完了報告 §5）。
- **followup の新規登録候補 2 件**（`followup-backlog.md` は未編集）：

| スラッグ | 何が起きるか | 根拠 | 割付の候補と理由 | 新規 ／ 更新 |
|---|---|---|---|---|
| `forward-compat-table-coverage-guard` | 後続のマイグレで利用者が行を作る表が増えても、`userRowTables` へ足し忘れたことを機械で検出できない（`destroyCases` の足し忘れは検出できる） | `forward_compat_v010_test.go` の `TestForwardCompat_DetectsUserRowLoss` 冒頭の網羅検査は片方向だけ | `M42` 内の小サブか、次にマイグレで表を足すサブ。「スキーマの全表 ＝ `userRowTables` ∪ 除外リスト」を主張するテストを足せば閉じる | 新規 |
| `character-upsert-by-code-dead-path` | `internal/repository/character/upsert.go` の `UpsertByCode` は、インタフェースの宣言とテストだけが残り、本番の呼び出し元が 0 件である（取込削除の残骸と推測） | `grep -rn "UpsertByCode(" internal cmd` | 次の掃除レーン。消すかどうかは開発者の手番（`D-196`） | 新規 |

- **§J 行の原稿**：なし（未解消のまま停止した項目は無い）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat db5b1d8 -- internal/infra/migration/migrate.go migrations/ go.mod go.sum REUSE.toml web/` は空である。
- `migrations/000001`〜`000009` の sha256 は `M42-01` 報告 §0.2-2 と `diff` で一致（完了報告 §2.1）。
- 既存テスト `TestRun_HEAD_NoDanglingForeignKeys` ／ `newMigrator` ／ `fkCheck` は変更していない（`helpers_test.go` ／ `migrate_head_test.go` の差分なし）。
- `go test ./...` は EXIT=0（ok 60 ／ FAIL 0）（完了報告 §4.2）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- 本サブでは CHANGE を起票していない。起票する場合の候補は §1-1（`DES-003` の `moves` の混在注記）と §1-2（`SUPP-001` §5.5.2 の 1 行）である。
- マイグレの新規作成は無い（連番の消費 0）。
- 番号は起票時に registry で採番する。

---

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい。** 宛先は `retrospective-log` へのバッチ反映で、実施者は設計担当である。

- **「利用者の行を持つ表」の母集団は、スキーマと seed の名前からではなく、本番コードの書き込み経路から数える。** `moves` は「ゲームデータの表」という名前の印象で除外され、rush-variant の経路が見落とされた。機構化するなら、母集団を列挙する指示書に「`grep` で INSERT・UPDATE の経路を数えよ」を置く。
- **サブクエリで id を引く見本は、NULL を許す列では黙って NULL を入れる。** 「見本が消えれば制約違反で落ちる」は NOT NULL の列でしか成り立たない。見本の存在を先に確かめる形にすれば、列の制約に依らず止まる。
- **目印の列で「利用者の行」を絞ると、目印の列が NULL の利用者の行が母集団から落ちる。** 利用者の行だけを持つ表は全行を比べる。これは検査の対象を絞る条件そのものが穴になる型である。
