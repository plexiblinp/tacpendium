# Tacpendium (SF6 Combo Manager) - Agent Instructions

> **本ファイルの位置づけ**
>
> **★★★本ファイルがプロジェクト規約の正本である**（2026-09-21・束 C で `CLAUDE.md` から反転。followup `claude-md-to-agents-md-unification` 段 1・2）。**`AGENTS.md` は AI エージェント共通の規格であり、Claude Code も Codex も本ファイルを読む。**
>
> - **Claude Code**: `CLAUDE.md` に `@AGENTS.md` と書いてインポートしている（公式推奨パターン。`CLAUDE.md` が在ると `AGENTS.md` は直接読まれないため）。
> - **Codex**: 本ファイルを最初に読む（`docs/human-notes/codex/README.md` §2）。
>
> **★`CLAUDE.md` はまだ消さない。** 開発者の指定は 3 段で、(1) 正本化 と (2) `@AGENTS.md` インポート化 は済んでいる。**(3) 削除は保留**（ISSUE が残る。解決が確かめられ次第、一本化する）。
>
> 本書は **製造担当が最初に読む** プロジェクト指針です。レビュー担当もレビュー時の前提として参照します。設計卓(設計・指示書作成担当。2026-08-11 から Claude Code 上で動く)は概要把握のため参照してよいですが、設計担当向けの運用ルール(指示書テンプレート・禁則表現・モデル配分等)は `docs/handover/design-instruction-playbook.md` 側にあります。
>
> 機械的に強制したいルール(危険コマンドの拒否、Git操作禁止など)は Claude 側が `.claude/settings.json`、Codex 側が `.codex/rules/default.rules` に記載されています。本ファイルは「お願いベース」のルール、参照ドキュメント、コーディング規約を扱います。
>
> **★★節番号 §1〜§12 は凍結されている。** リポジトリ中の **数百箇所** が `CLAUDE.md §N` の形で参照しており、その多くは書き換えられない歴史記録(完了報告・レビュー報告・裁定の記録)です(★数は書かない＝書いた数は後の変更で失効する)。**⇒ 節の番号を付け替えない。節を消さない。足すときは末尾か小節へ。**(**§13 以降は、この規則に従って末尾に足した節である**)
>
> **<!-- TEMPLATE NOTE -->** で始まるコメントは、本ファイルを別プロジェクトに流用する際に書き換えるべき箇所を示します。各節冒頭の TEMPLATE NOTE が、その節が他プロジェクトへ流用可能か(§4 Go/TypeScript 規約・§5 テスト方針・§6 依存ポリシー・§7 コミット規約・§9 協同方針・§10 危険コマンド等)、本プロジェクト固有で全面書き換えが必要か(§1 概要・§2 技術スタック具体値・§3 ディレクトリ・§8 設計書構成・§11 コマンド・§12 設計書一覧)を示します。**★流用時にプロジェクト名を一括置換するとき**(`sed -i 's/<旧名>/<新名>/g'` 等)**は、`scripts/check-*.sh` の禁止語リストを置換の対象から外すこと**——禁止語まで書き換わると自リポジトリ名が禁止語になる(別プロジェクトで実際に起き、自己検査の陽性対照が検出した。followup `bulk-rename-must-exclude-check-scripts`)。
---

<!-- TEMPLATE NOTE: §1 はプロジェクト概要。流用時は本プロジェクト固有の記述を全面的に書き換える -->

## 1. プロジェクト概要

### 概要

ストリートファイター6(SF6)のコンボを管理・比較・共有するための Web アプリケーション。個人 OSS として開発する。SF6 プレイヤーが自分のコンボをデジタルで記録し、状況別・キャラ別に整理し、比較・共有できるツール。

### 開発フェーズ

- **現在のフェーズ名は本ファイルに書かない**(書くと失効する。「フェーズ1完了」「フェーズ3」のまま放置された前例が 2 回ある)。
- 現行フェーズのマイルストーン構成の正本: `docs/instructions/phase5-overview.md`(フェーズが替わったら、このポインタだけを付け替える)
- 各フェーズの定義は REQ-001 §7 を参照
- **現在地(どのマイルストーンまで完了か)は本ファイルに書かない**。`docs/progress/progress-summary.md` を参照すること(本ファイルへのハードコードは陳腐化する。2026-07-02 改善レーンで「フェーズ1完了」のまま放置されていた前例あり)
- 過去マイルストーンの詳細: フェーズ1 は `docs/design/supp-001-detailed-design.md` §4.1、フェーズ2 は `docs/instructions/phase2/` 参照

---

<!-- TEMPLATE NOTE: §2 は技術スタック。プロジェクトに応じて全面差し替え -->

## 2. 技術スタック

### バックエンド

- Go 1.26.4 以上(devContainer / CI は 1.26.10。`M45-05` で 1.26.8 → 1.26.9 ＝標準ライブラリの脆弱性 10 件 ／ 2026-10-21 に 1.26.10 ＝eMudhra の中間 CA の鍵の漏えい・`D-1193`)
- Echo(Web フレームワーク)
- modernc.org/sqlite(SQLite ドライバ、CGO 不要の純 Go 実装)
- log/slog(ロギング)
- gopkg.in/natefinch/lumberjack.v2(ログローテーション)
- github.com/golang-migrate/migrate/v4(マイグレーション、`iofs` + `embed.FS`)
- github.com/BurntSushi/toml(設定ファイル)

### フロントエンド

- React 18 + TypeScript
- Vite(ビルド)
- Tailwind CSS + shadcn/ui(スタイリング)
- TanStack Query(データ取得)
- react-i18next(i18n)
- zod(バリデーション)
- lucide-react(アイコン)

### データベース

- SQLite(WAL モード)

### 配布

- Go embed による単一バイナリ(フロントエンドビルド成果物を同梱)

---

<!-- TEMPLATE NOTE: §3 はディレクトリ構成。プロジェクトに応じて全面差し替え -->

## 3. ディレクトリ構成

詳細は `docs/design/supp-001-detailed-design.md` §5.2(Go 側)および §5.3(フロントエンド側)を参照。

### 概略

```
tacpendium/                            ← リポジトリルート
├── cmd/tacpendium/                    ← Go エントリポイント
├── internal/
│   ├── api/                           ← ハンドラ層(ドメイン別)
│   ├── service/                       ← サービス層(ドメイン別)
│   ├── repository/                    ← リポジトリ層(SQL クエリ集約)
│   ├── model/                         ← ドメインモデル
│   ├── config/                        ← 設定ファイル読込
│   └── infra/                         ← DB 接続、マイグレ実行、netutil 等
├── migrations/                        ← マイグレーション SQL(embed.FS 同梱)
├── web/                               ← フロントエンド
│   ├── src/
│   │   ├── pages/                     ← 1 画面 = 1 ファイル
│   │   ├── features/<feature>/        ← 機能別の状態・ロジック
│   │   ├── components/                ← 汎用 UI(Header / Footer もここ。`layouts/` は無い)
│   │   ├── lib/                       ← API client、i18n、定数等
│   │   ├── constants/                 ← バックエンド列挙定数と同期する定数(§4)
│   │   └── types/                     ← API 型定義(手書き)
│   └── e2e/                           ← Playwright E2E spec(§5)
├── docs/
│   ├── design/                        ← 設計書一式
│   ├── handover/                      ← 引継ぎ資料
│   ├── instructions/                  ← マイルストーン別指示書
│   ├── progress/                      ← 進捗ログ・完了報告・レビュー報告
│   ├── change-notes/                  ← 設計変更通知書
│   ├── process/                       ← 運用の規約分冊・裁定・調査(§10.Y)
│   ├── audits/                        ← 監査・計測
│   ├── legal/                         ← ライセンスの判断記録
│   ├── usermanual/                    ← 利用者向けマニュアルの源泉
│   └── human-notes/                   ← 開発者のメモ(反省資料は archive/postmortem/。Claudeは確認しなくて良い)
├── cmd/seedgen/ ・cmd/genicon/        ← 補助ツール(seed 生成・アイコン生成)
├── character_data/                    ← キャラクターの手入力 seed データ(CSV)
├── scripts/                           ← 検査(check-*.sh)・生成器・補助スクリプト
├── .github/workflows/                 ← CI(PR checks ・release ・nightly 等)
├── go.mod / go.sum
├── Makefile
└── README.md
```

---

## 4. コーディング規約

<!-- TEMPLATE NOTE: §4 のうち Go と TypeScript の規約は他プロジェクトでも流用可能 -->

### Go

- [Effective Go](https://go.dev/doc/effective_go) 準拠
- エラーは必ず wrap する: `fmt.Errorf("...: %w", err)`
- サービス層のメソッドは第一引数に `context.Context` を取る。**例外**: 呼び先(依存)が `ctx` を取らないため渡す先が無いメソッドは、取らない形に合わせてよい。そのときは godoc に逸脱と理由を書く(取れない `ctx` を型に載せると「キャンセルが効く」と誤読させるため。`D-401`。実例＝`internal/service/auth` の `Service` ・`SecurityStore`)
- 命名: パッケージ名は短く小文字、型名は PascalCase、関数は CamelCase
- 公開 API(大文字始まり)には godoc コメントを必ず付ける
- パニックは原則使わない(回復不能な初期化エラーのみ可)
- **JSON タグは camelCase で統一**: `json:"userId"` / `json:"comboId"` / `json:"recipeCache"` のようにキャメルケースで記述する。DB カラム名(snake_case、`db:"user_id"` 等)とは命名規則を分離する。例: `UserID int64 \`json:"userId" db:"user_id"\``。M1-02 / M1-03 でフロント側の TypeScript 型と整合させるため camelCase に統一されており、本規約はそれを明文化したもの
- **列挙的文字列定数はパッケージ定数として定義**: 例 `model.TagCategoryMyComboStatus = "mycombo_status"`。リテラル文字列を複数箇所に散在させない。フロントエンド側でも対応する定数を作成して同期する(下記 TypeScript セクション参照)

### TypeScript

- `strict` 有効、`any` は原則禁止
- 関数コンポーネント + Hooks のみ。class コンポーネント禁止
- 命名: コンポーネントは PascalCase、フックは `useXxx`、定数は SCREAMING_SNAKE_CASE
- import 順: React → サードパーティ → エイリアスパス(`@/`) → 相対パス。**検査**: `bash scripts/check-import-order.sh`(ベースライン固定型)。**★型検査は import 順を見ない**——`M24-08` が `queryKeys` の import を「最後の import 行の直後」へ一括挿入して 27 ファイルを規約外にしたとき、`tsc` もテストも E2E も何も言わなかった
- **API DTO 型は camelCase で統一**: バックエンド JSON タグと対応させ、`interface Tag { id: number; userId: number; recipeCache?: string; }` のようにキャメルケースで定義する。DB カラム名のスネークケースをフロントに持ち込まない
- **バックエンド列挙定数との同期**: バックエンド `internal/model/` で列挙的文字列定数(`HitTypeNormal = "normal"` 等)を定義したら、フロント側にも対応する定数を `web/src/constants/` 配下へ作成して参照する。リテラル文字列を画面側へ散在させない。新規列挙値の追加時は両側を同期する。**検査**: `bash scripts/check-enum-sync.sh`(既定は warning。指示書執筆時の運用ルールは playbook §4.8)
- **コンボ型の 3 分岐**(`ComboSummary` / `ComboDetail` / `Combo`)は別 interface だが、バックエンド `ComboResponse` は同一型。**フィールド追加時は該当する全 interface へ追加が必要**。詳細は `web/CLAUDE.md` §2
- **ブラウザストレージ API は機密情報・DB 永続化対象データに使用しない**。許容範囲は §10.X、許容キーの台帳は `web/CLAUDE.md` §1

### 共通

- マジックナンバー・マジックストリングは定数化
- TODO コメントは `// TODO(<対応予定>): <内容>` 形式で書く(放置厳禁)
- 不要なコメントアウトコードは削除する(Git 履歴で復元できる)

---

## 5. テスト規約

<!-- TEMPLATE NOTE: §5 のテスト方針は SUPP-001 §5.5 で確定済み。他プロジェクトでは方針を再決定 -->

詳細は `docs/design/supp-001-detailed-design.md` §5.5 参照。

| レイヤー | テスト方針 |
|----------|-----------|
| サービス層(Go) | **必須**。ビジネスロジック網羅 |
| リポジトリ層(Go) | 複雑なクエリのみ |
| ハンドラ層(Go) | 正常系 + 主要異常系のみ。`httptest` 使用 |
| フロント純粋関数 | **必須** |
| フロントコンポーネント | 主要ロジック持ちのみ。Vitest + React Testing Library |
| フロントページ | 原則テストしない(主要フローは E2E でカバー) |
| E2E(Playwright) | **導入済み**(`web/e2e/`・全数は `make e2e` ／ **絞り込みは `make e2e-only P=<パターン>`**。★絞り込みで `playwright` を直接叩かないこと＝§11)。使い捨て DB + 専用ポート(バックエンド 47390 / Vite 5273)の独立スタックで実行され、dev DB・dev サーバに影響しない。新規 spec は `/add_e2e_spec` 参照 |

- テストファイル命名: Go は `*_test.go`、TypeScript は `*.test.ts` / `*.test.tsx`
- カバレッジ目標は設定しない(重要ロジック網羅優先)

**★作業の種類ごとの「読むルール」と「回すテスト」(段 (i) 作業中 ／ (ii) サブ完了 ／ (iii) 文書だけ)は `docs/process/rules-work-map.md` にある。⇒ 計画を立てる前・完了報告を書く前に読むこと。**

---

## 6. 依存ライブラリ追加ポリシー

<!-- TEMPLATE NOTE: §6 のライセンス条件は MIT プロジェクト前提。他プロジェクトでは調整 -->

- **新規依存の追加・★版の固定**（`web/package.json` の `pnpm.overrides` / `go.mod` の `replace` / `toolchain` 行）**・★`go.mod` の indirect → direct 昇格は、必ず開発者に提案してから進める**（`D-764`。**「新しい依存は増えていない」「`go.sum` は不変」は理由にならない**）。
- 許可ライセンス（MIT / Apache-2.0 / BSD / ISC / CC0 等）・禁止ライセンス（GPL / LGPL / AGPL / CC BY-SA 等。**★inbound の規定であり、本体を AGPL で配ることとは別**）・条件付き（MPL-2.0）・重複機能／更新停止ライブラリの扱い・選定理由の記録先は **`docs/process/rules-dependency-policy.md`**。**⇒ 依存を足す・固定する前に読むこと。**

---

## 7. コミット規約

<!-- TEMPLATE NOTE: §7 は Conventional Commits 採用。他プロジェクトでも流用可。ただし「コミット系＋取り込み系のみ許可」の運用は本プロジェクト固有の緩和方針(2026-06-11・2026-09-21)。流用先では settings.json の allow/deny と整合させること -->

- **作業の節目でチェックポイントコミットを切る**: マイルストーン内の論理的な区切り(機能単位の実装完了、テスト追加、リファクタリング完了等)でこまめにコミットし、事故時に直近の健全な状態へ戻せる粒度を保つ。
- コミットメッセージ規約は **Conventional Commits 形式**: `feat:`、`fix:`、`refactor:`、`test:`、`chore:`、`docs:`、`style:`、`perf:`
- スコープはマイルストーン or ドメイン: `feat(M1/combo): add combo list API`
- 日本語メッセージ可(個人 OSS のため)
- メッセージ末尾の Co-Authored-By 等の付与有無は開発者方針に従う。

**許可される Git 操作はコミット系 ＋ 取り込み系**(2026-09-21 改訂・`D-929`): Claude Code が直接実行できるのは `git status` / `git diff` / `git log` / `git add` / `git commit`(および参照系の `git show` / `git branch` / `git remote`)と、**取り込み系の `git fetch` / `git pull` / `git merge`**(2026-09-21 に deny から allow へ移した。理由＝開発者がコンフリクト解消コミットを `claude/` ブランチへ push しても、当該ブランチのクラウドセッションが取り込めず動けなくなる実害が出たため)に限る。**★軸は「取り込みは可・正史への反映は不可」である。** push / rebase / reset / checkout / restore / clean / tag / rm 等の履歴改変・破壊的操作は **すべて開発者が行う**(`.claude/settings.json` の `deny` で機械的にも禁止)。コミットしても push は原則禁止のためリモートへは反映されない。
例外(2026-07-20): `claude/` 名前空間ブランチへの push のみ機械許可(クラウド実行の作業領域。正史 main への反映は引き続き人間のマージのみ)。詳細は `docs/process/remote-ops.md` §6。
例外(2026-11-06・`D-1272`): **`git switch -c claude/<名前>` の単一形だけ**を許可する(`.claude/hooks/git-switch-guard.sh` が強制。`main` ・`master` ・detached HEAD の上で、未解決のマージ ・rebase の途中が無く、その名前のブランチがまだ無いときだけ。他の `switch` の形は止まる)。目的＝セッションが claude/ ブランチの無い `main` ／ detached で始まったとき、HEAD ごと新しい claude/ ブランチへ移る(旧の `git branch` ＋ 毎回の `git branch -f` は不要になった)。**`git checkout` は deny のまま**。手順は `docs/process/remote-ops.md` §6.1.1。
**★設計卓の武装中**(`tmp/.design-desk-armed` が在るとき)**は `fetch` / `pull` / `merge` を使わない**——`.claude/hooks/design-desk-guard.sh` は許可リスト方式(12 verb)であり、この 3 つは許可リストに無いため settings 側が allow でも自動的にブロックされる(`docs/process/remote-ops.md` §6.3)。
**★★取り込みの規律**(2026-09-22 開発者承認。機械側は `.claude/hooks/git-integrate-guard.sh` が「単一形のみ通す」型で強制する＝`pre-push-guard.sh` と対): (1) **取り込みは「開発者が指示したとき」か「自ブランチへの開発者のコミットを取り込むとき」だけ打つ。自発的に `git merge origin/main` を打たない**(とくに PR 提出後・レビュー中は打たない)。(2) **コンフリクトが出たら解決しない。`git merge --abort` して報告する。** (3) **取り込み元は `origin/main` と `origin/<自ブランチ>` の 2 つだけ**(他レーン・廃棄済み・実験ブランチは取り込まない)。(4) **取り込んだら `git log --oneline -3` と `git status --short` を報告に書く。** 標準の流れ(レビュー → 承認 → merge → コンフリクトは開発者が解消 → ff-only で取り込み)は `docs/process/remote-ops.md` §6.3。

---

## 8. 設計書との関係

<!-- TEMPLATE NOTE: §8 は本プロジェクトの設計書構成に依存。他プロジェクトでは差し替え -->

### 参照優先順位

1. 本ファイル(AGENTS.md)に記載の指針
2. `docs/design/` 配下の設計書(REQ-001、DES-001〜006、SUPP-001)
3. `docs/instructions/` 配下のマイルストーン別指示書

### 設計書間の矛盾を発見した場合

実装を止めて開発者に確認すること。設計書間で矛盾があると思われる場合、Claude Code が独自判断で解釈を選んではいけない。

### 製造工程で設計書の変更が必要な場合

`docs/change-notes/CHANGE-XXX-<内容>.md` を作成して開発者に通知する。設計書本体は Claude Code が直接編集しない(設計担当 Claude が別チャットで対応)。

### 製造工程で発見された課題・TODO

`docs/progress/progress-log.md` に記録する。設計書を直接汚さない(完成版の「あるべき姿」を保つため)。

**同書は横断インデックスである**(2026-08-11 開発者裁定④)。1 サブにつき **日付・作業 ID・結果・報告書リンク ＋ 完了報告に書けない横断課題**だけを置き、E2E 手順・curl 出力・実装の細部は**完了報告が正本**。**サブ完了時の追記は必須**で、手順は製造 CLI 側にある(`implement_plan` §完了時 ／ `implement_plan_full` Phase D ／ `incorporate_plan`)。**指示書が明示的に求めていなくても追記する**——指示書テンプレート側にしか要求が無かった期間に M19-04b / 04c / 04d で実際に落ちたため CLI 側へ二重化してある。

**検査**: `bash scripts/check-progress-log-index.sh`(完了報告に対応する追記の欠落と、CLI 側の手順の消失を検出)

### 常設の機械検査(まとめ)

規約の多くは機械検査を持つ。**迷ったら回す。★1 本目は `scripts/check-artifact-integrity.sh`**（他の検査が緑でも、その緑が信用できるとは限らない）。

**★検査表と情報提供型検査の読み方は `docs/process/rules-machine-checks.md` にある。⇒ 検査を回す前・新しい検査を足す前に読むこと。**

---

## 9. 協同方針

<!-- TEMPLATE NOTE: §9 は HANDOVER-001 の方針。他プロジェクトでも流用可 -->

### 登場人物と宛先

各担当の責務・入出力・裁量・宛先の正本は `docs/handover/roles-and-routing.md`。
誰に聞くか・何を自分で決めてよいかは同書のハード列で判断する。
呼称の揺れ(製造担当/実装担当 等)も同書の吸収表で解決する。

### 不明点が発生した場合の扱い

**原則は「止めて聞く」ではなく「進めて報告する」**(roles-and-routing 共通原則1。2026-08-10 開発者裁定)。

1. `roles-and-routing.md` の **ハード列**(ユーザー体験に影響 / 拡張性に関わる / 正解がなく好みが決め手 / 開発者のドメイン知識が要る / スキーマ・データの破壊的変更・公開・課金 / 設計担当宛)に該当するものだけを **開発者へ回す**
2. ハード列に該当しない実装詳細は **自己判断で進めてよい**。ただし検討した複数案と選定理由を報告に含める(共通原則3)
3. 推測で進める場合は **「推測:〜と仮定した」** とコード内コメントまたは出力メッセージで明示する
4. 設計書の「実装時協同で決定」と書かれた事項は **必ず開発者確認**(ハード列扱い)

> **本節より優先されるもの**: §8「設計書間の矛盾を発見した場合は実装を止めて開発者に確認」と §10 の禁止事項は、上記の「進めて報告する」原則に **優先する**。矛盾・禁止事項に触れる場合は止めること。

### Plan Mode の活用

本プロジェクトでは、以下のケースで Plan Mode を必須とする。

- 複雑ロジックを含む指示書(指示書ヘッダで「Plan Mode: 必須」と明示されたもの)
- 全体に影響するリファクタリング
- スキーマ・API 契約・データ移行を伴う変更

> 旧版は「M0(プロトタイプ段階)の全指示書」「M1(コア基盤)の全指示書」を挙げていたが、**両マイルストーンは 2026-06-07 のフェーズ1 完了で終了済み**であり、現行フェーズの判断条件として機能していなかった(2026-08-10 是正)。マイルストーン番号ではなく**変更の性質**で判定する。

Plan Mode で計画を提示後、開発者の承認を待ってから実装に入ること。

### 推奨モデル

指示書ヘッダの「推奨モデル」に従う。基本方針は SUPP-001 §6.1 を参照。

### 停止規律

<!-- STOP-DISCIPLINE -->

上限(**再レビュー往復上限 2 回** / タイムボックス / 開発者の終了指示)に達したら、未解消項目を**必須 5 フィールド**(ID／発生元／未解消の理由／再開に必要な条件／記録日・状態)付きで記録し、**直ちに停止する**。

**★★★記録先は担当で分かれる**(**2026-09-12 変更＝`D-838`**)。

| 担当 | 記録先 |
|---|---|
| **製造・レビュー・取り込み** | **設計伝達レポート §4 へ「§J 行の原稿」として書く**。**⇒ `followup-backlog.md` は 1 文字も編集しない** |
| **設計卓** | `docs/handover/followup-backlog.md` **§J 停止時記録**へ直接書く。**⇒ 製造の原稿を受理の手番で転記するのも設計卓である** |

**★★原稿を残せば停止規律を満たす。⇒ 記録はレポートに在り、製造ブランチにコミットされている。★場所が違うだけであり、durable であることは変わらない。**

> **★★★なぜ一本化したか**(`D-838`)——**旧運用は製造にも §J への直接追記を許していたが、`followup-backlog.md` は設計卓と製造が書く唯一の共有ファイルであり、マージのたびに衝突した。**
>
> **★`D-828` は「設計卓が未マージの変更を持つときだけ製造は書かない」という条件付きの回避を試みたが、成立しなかった**——**当時(2026-09-12)の製造は取り込み系の git 操作も `mcp__*` もすべて `deny` であり、その条件を評価する手段が無かった**(取り込み系は 2026-09-21 に allow へ移った＝§7・`D-929`。`mcp__*` は今も deny)**。⇒ 評価できない条件を持つ規則は規則ではない。**
>
> **★★しかも設計卓は受理のたびに §Cx 節を書くため、実際にはほぼ常に未マージの変更を持っている。⇒ 例外がほぼ常時発動し、`D-382` の §J カーブアウトは実質無効であった。**
**記録して停止することは失敗ではなく正規の完了形式である**。記録せずに完成度の追求を続けることが規律違反にあたる。「これが最後」の指示を受けたターンでは、新たな完成度向上を開始せず残項目の記録に切り替える。
検査: `bash scripts/check-stop-discipline.sh`。

**プロセスの見直し**（陳腐化したルール ・フック ・検査 ・教訓の棚卸し）は**フェーズ境界の境界セッションで 1 回**回す。見る先と出力の形は `docs/process/20261004-process-review-cadence.md`。**消す判断は開発者**。

---

## 10. 禁止事項

<!-- TEMPLATE NOTE: §10 のうち、Git/危険コマンドは settings.json で機械強制済み。本ファイルは補助的な文言化 -->

### 実装関連(機械強制不可、AGENTS.md で警告)

- 設計書に記載のない機能を勝手に追加しない
- ライブラリの大量追加(§6 参照)
- セキュリティ関連の自己判断(パスワードハッシュアルゴリズム変更等)
- データ破壊の可能性があるマイグレーション(カラム削除等)を事前確認なしで実行
- ブラウザストレージ API(`localStorage` / `sessionStorage` / `IndexedDB`)を、機密情報・DB 永続化対象データの保管に使用すること(§4 TypeScript 規約および §10.X の運用ルールを参照)
- `console.log` / `fmt.Println` を本番コードに残す(テストコード・開発時デバッグは除く)
- 不要な `eslint-disable` / `nolint` の濫用
- **既存運用の型に無い恒久ファイルを、開発者の承認なしに `docs/` へ新設すること**(§10.Y。作業用に作ったつもりのファイルが永続化する)

### Git 操作(機械強制あり: `.claude/settings.json` で `allow` / `deny`)

- **許可**: `git status` / `git diff` / `git log` / `git add` / `git commit`(コミット系)、参照系の `git show` / `git branch` / `git remote`、および **取り込み系の `git fetch` / `git pull` / `git merge`**。チェックポイントコミット運用(§7)のため commit のみ緩和済み(2026-06-11)。**取り込み系は 2026-09-21 に緩和**(`D-929`。実害＝クラウドセッションが開発者のコンフリクト解消コミットを取り込めなかった)。
- **許可(フックで単一形に限定)**: `git switch -c claude/<名前>`(2026-11-06・`D-1272`。`git-switch-guard.sh`。permission の層は `allow` の `Bash(git switch -c claude/*)`(先頭一致＝確認の 1 回を省くだけ)、**形と条件はフックが強制する**。`main` ・`master` ・detached HEAD から新しい claude/ ブランチを作るときだけ。`-C` ・`--force` ・`--discard-changes` ・`--orphan` ・`--detach` ・起点の指定 ・既存ブランチへの切り替え ・大域オプション付き ・複合コマンドは止まる)。
- **禁止(deny で機械強制)**: rebase、reset(`--hard` 含む全モード)、checkout、restore、clean、tag、revert、cherry-pick、stash、rm、clone、submodule、config 等。これらは **すべて開発者が行う**。
- **★取り込み(`fetch` / `pull` / `merge`)は許可するが、正史 main への反映は引き続き人間のみである。** ⇒ `checkout` が deny のままで、`switch` は新しい claude/ ブランチの作成しか通らない(`git-switch-guard.sh`)ので main をチェックアウトできず、push は `claude/` 名前空間に限定されているため(3 層の詳細は `docs/process/remote-ops.md` §6.3)。**★残余リスク**: `Bash(git fetch:*)` はプレフィックス一致のため `git fetch origin +main:main` のような refspec 形で**ローカルの** main 参照を書き換えられる(リモート main には届かない)。**refspec 付きの fetch は打たないこと**(`git-integrate-guard.sh` が機械的にも止める)**。**
- **★★許可される取り込みの形は 5 つだけ**(`.claude/hooks/git-integrate-guard.sh`・2026-09-22): `git fetch origin` ／ `git pull --ff-only origin <自ブランチ>` ／ `git merge --ff-only origin/<自ブランチ>` ／ `git merge origin/main` ／ `git merge --abort`。**main 上・detached HEAD・未解決マージ中は打てない。** 取り込みは開発者の指示があるときだけ・コンフリクトは解決せず `--abort` して報告・取り込んだ内容は報告に書く(§7 の規律 4 点)。
- push は `claude/` 名前空間ブランチのみ機械許可(2026-07-20 例外)、それ以外への push は都度確認で原則実行しない。MCP ツール(`mcp__*`)・`gh pr merge`・`gh api` は deny(Bash と別経路で main へ書けるのを防ぐ)。詳細は `docs/process/remote-ops.md` §6。
- Claude Code は上記の許可系以外の Git 操作については変更提案に留め、コマンドを直接実行しない。
- ブランチ作成・切替も開発者が行う(例外: 開発者から明示的に指示された場合 ／ **`main` ・`master` ・detached HEAD で始まったセッションが `git switch -c claude/<名前>` で新しい claude/ ブランチを作る場合**＝2026-11-06・`D-1272`。製造 CLI は問わずに打って報告し、その名前が既に在るときだけ開発者に問う)。**★設計卓の武装中は `switch` も止まる**(`design-desk-guard.sh` の許可リストに無い)。
- コミットは許可されるが、push は `claude/` 名前空間以外は禁止のため**正史(main)へは反映されない**。リモート反映・履歴整理は開発者が行う。
- **★設計卓の武装中は `fetch` / `pull` / `merge` も使わない**——`design-desk-guard.sh` の許可リスト(12 verb)に無いため、settings 側が allow でも自動的にブロックされる(`docs/process/remote-ops.md` §6.3)。

### 危険なシェル操作(機械強制あり: `.claude/settings.json` で `deny`)

本ファイルは devContainer での開発を前提とするが、ホスト OS でも流用される可能性があるため、devContainer 内でも以下を制限する。

- `rm -rf /` 系の致命的削除
- `chmod 777` の再帰適用
- `dd if=/dev/* of=/dev/*` でのデバイス書き込み
- `mkfs.*` のファイルシステム作成
- `curl ... | bash` / `wget ... | sh` の外部スクリプト直接実行
- `sudo` の使用
- `.env` / `secrets/` / `~/.ssh/` 配下のファイル読取・変更
- データベースファイル(`*.db`)の直接削除(マイグレーションの down 実行は可)

### 本ルールの目的

本 §10 の禁止事項は、以下を防ぐことを目的としている。Claude Code は迷った際にこの目的に立ち返って判断すること。

- **アプリ外のファイル・システムへの破壊的変更の防止**: ユーザーの PC 内の他ファイル削除、デバイス書き込み、システム改変等
- **機密情報の漏洩防止**: パスワード・認証情報・SSH 鍵等の取扱い
- **データの不可逆な破壊の防止**: ユーザーが登録したコンボ・タグ・プリセット等の意図しない消失
- **トレーサビリティの確保**: Git 履歴を介したコード変更管理の維持。コミット(履歴への追記)は Claude Code にも許可するが、履歴改変(reset/rebase 等)・リモート反映(push)は開発者に限定することで管理を維持する

ルール本文と上記目的に乖離が生じた場合は、ルール本文を優先しつつ開発者に報告すること。例えば「目的上は問題ないがルール本文に明記されていない操作」が必要になった場合、Plan Mode で開発者に確認する。

### §10.X ブラウザストレージの許容範囲

§4 TypeScript 規約および §10 実装関連の禁止事項で言及した「ブラウザストレージ API」の規則。

- **禁止用途**: ユーザー識別情報・認証情報・パスワードハッシュ等の機密情報 ／ 本来 DB に永続化すべきユーザー入力データ(コンボ本体・タグ・プリセットエイリアス・セットプレイ等)
- **許容用途**: 設計書本体で明記された UI 状態保持のみ。許容キーは **`web/CLAUDE.md` §1 の台帳**が正本(用途・設計書根拠・localStorage/sessionStorage の別・実装状態)
- **台帳に未記載の UI 状態**を保持する必要が生じたら、CHANGE 通知書(または CHANGE addendum)経由で台帳へ追記してから使う。実装を先行させた場合も必ず addendum で通知して台帳へ反映する(未記載のまま運用しない)
- 実装ガイドライン(専用ヘルパ `web/src/lib/browser-storage.ts` 経由・try-catch 必須・キーバージョニング・JSON シリアライズ)も `web/CLAUDE.md` §1

**検査**: `bash scripts/check-browser-storage-keys.sh`(台帳未記載キーの使用と、台帳の実装状態のズレを検出)

### §10.Y `docs/` へのファイル新設(2026-08-13 開発者要求)

**新しいファイルを作る前に、継続更新ファイルへ「行として」足せないかを先に検討する。**

| 足す先 | 何を置くか |
|---|---|
| `docs/handover/followup-backlog.md` §J | 未解決事項・停止時記録・「あとで判断する」。**★★★書けるのは設計卓だけである**(**2026-09-12 変更＝`D-838`**。**旧運用では製造も §J へ直接追記できたが、共有ファイルの衝突が繰り返されたため一本化した**)。**⇒ 製造は停止時記録も設計伝達レポート §4 へ原稿として書く**(`AGENTS.md` §9)。**本表への登録は設計伝達レポート §4 へ候補を書き、設計卓が畳む**(理由＝同ファイルは設計卓と製造が書く唯一の共有ファイルであり、両方が既存行を編集するとマージが競合する) |
| `docs/progress/progress-log.md` | 製造工程で発見した課題・判断・実測(§8) |
| `docs/process/parallel-board.md` | 裁定・保留・レーン状況(設計卓) |

行として足せない場合のみ、新しいファイルを作る。そのとき:

- **既存運用の型に合っているなら、そのまま作ってよい**(型の一覧は `bash scripts/check-doc-inventory.sh --list-allow`)
- **★置き場は種類で決める。`docs/progress/` は進捗の記録だけの場所である**(progress-log・progress-summary・完了報告・レビュー・RESEARCH 結果・サブの報告)。**運用の裁定・調査・実験は `docs/process/`、監査・計測は `docs/audits/`、引き継ぎ書は `docs/handover/` へ置く**(2026-09-23 開発者要求。progress に置いた裁定や調査をフック・コマンドが「正本」として指す状態が生まれ、フェーズ移行の仕分けを妨げた)。**検査**: `check-doc-inventory.sh` の progress の型は `-completion-report` / `-review` / `-report` の語尾だけを通す
- **型に無い恒久ファイルは、開発者の承認を得てから作る。** 承認なしに `docs/` 直下へ新種を置かない
- **その場の作業用に作ったファイルは、置き場と寿命を決めてから作る。** 決めずに作ったものは、**役目を終えても誰も消さないまま残る**——`m19-desk-status.md` は §0 で寿命を宣言し、ボード P-24 が「削除の前提は満たされた」と記録してなお残っていた(2026-08-13 実測)

**★「消す」変更は開発者の手番**(D-196 境界条件 3)。Claude ができるのは**候補と根拠を出すこと**と、**仕分け済みの置き場へ移すこと**(`docs/handover/phase{N}/` ／ `docs/*/archive/`)までである。

**検査**: `bash scripts/check-doc-inventory.sh`(型に無いファイルを検出。**常に exit 0 の情報提供型**。読み方は §8 の注記)

---

## 11. 実行環境・コマンド

<!-- TEMPLATE NOTE: §11 はプロジェクト固有。他プロジェクトでは差し替え -->

```bash
go run ./cmd/tacpendium        # バックエンド開発サーバー
cd web && pnpm run dev         # フロントエンド開発サーバー
go test -count=1 ./... && (cd web && pnpm test)   # テスト(★-count=1 を外さない＝キャッシュの緑で空振りする。M45-02)
make e2e                       # E2E 全数。★絞り込みは make e2e-only P=<パターン>（playwright を直接叩かない＝D-599）
```

**★本文は `docs/process/rules-commands-and-env.md` にある**（ビルド・デバッグビルド・**pnpm 10.34.8** / `pnpm dlx`・マイグレーションの自動適用・参照系コマンドの事前許可）。**⇒ サーバやテストを起動する前・パッケージを操作する前に読むこと。**

---

## 12. 参照ドキュメント

<!-- TEMPLATE NOTE: §12 は本プロジェクトの設計書一覧。他プロジェクトでは差し替え -->

| ID | ファイルパス | 内容 |
|----|-------------|------|
| REQ-001 | `docs/design/requirements.md` | 要件定義書 |
| DES-001 | `docs/design/01-tech-stack.md` | 技術スタック選定書 |
| DES-002 | `docs/design/02-architecture.md` | アーキテクチャ設計書 |
| DES-003 | `docs/design/03-data-model.md` | データモデル設計書 |
| DES-004 | `docs/design/04-notation-spec.md` | 内部表現仕様書 |
| DES-005 | `docs/design/05-screen-design.md` | 画面設計書 |
| DES-006 | `docs/design/06-validation.md` | バリデーション設計書 |
| **SUPP-001** | `docs/design/supp-001-detailed-design.md` | **設計補足資料(本ファイルが最も多く参照)** |
| HANDOVER-001 | `docs/handover/phase1/handover_1.md` | 引継ぎ資料(プロジェクト全体像、フェーズ1 アーカイブ) |
| 指示書 | `docs/instructions/M××-NN-*.md` | マイルストーン別指示書 |
| 進捗ログ | `docs/progress/progress-log.md` | 製造工程の進捗・課題 |

---

---

## 13. Codex 固有の補足

<!-- TEMPLATE NOTE: §13 は Codex 併用時のみ必要。他プロジェクトへ流用する際、Codex を使わないなら節ごと削除してよい -->

**本節以外のすべての節は Claude Code と Codex の両方に等しく適用される。** エージェントの挙動を述べる箇所の「Claude Code」は、Codex から読むときは「Codex」と読み替えること。運用の正本は `docs/human-notes/codex/README.md`。

- Codex は主に **実装・テスト・ビルド確認・コードレビュー** に使う。設計、指示書作成、マイルストーン／フェーズキット、設計ドキュメント保守は、明示的な依頼がない限り Claude 側で行う。
- **`CLAUDE.md` / `.claude/settings.json` / `.claude/commands` / `.claude/hooks` を削除・弱体化しない。** Claude Code で現役である。
- **§10 の Git 制限と危険コマンド制限は、Codex のサンドボックスや `.codex/rules` が技術的に許していても必ず守ること。**
- `.claude/settings.json` は Codex のポリシーファイルではない。Codex 側の既定・フック・エスカレーション防御は `.codex/` 配下にある(`.codex/config.toml` / `.codex/hooks.json` / `.codex/rules/default.rules`)。**文章のルールは常にそちらに優先する。**
- `.claude/commands` にある製造ワークフローを Codex から実行するときは、リポジトリ Skill `tacpendium-manufacturing-workflow` を使う。**Claude のスラッシュコマンドが Codex のネイティブなスラッシュコマンドとして使えるとは想定しない。**
- `.claude/hooks` のスクリプトは両者で共有する資産である。Codex は安全な品質／テストのサブセットを `.codex/hooks.json` 経由で呼ぶ。**Codex のためだけに Claude 側の挙動を変えない。**
- 認証と個人設定は `CODEX_HOME`(通常 `/home/node/.codex`)に置く。**`auth.json` ・トークン・セッション・`CODEX_HOME` の内容をリポジトリへコピーしない。表示もしない。**
- `wt-*` worktree の中では、兄弟 worktree やメイン作業ツリーを読み書きしない。**現在の Git worktree 内のパスだけを使う。**
- タスク固有の指示が §7 のチェックポイントコミット運用と衝突する場合は、明示的なタスク指示に従う。とくに「レビュー可能な未コミット状態で止めてほしい」と言われたらコミットしない。

> **★Codex から見えないもの**: Codex は `web/CLAUDE.md` と `.claude/rules/*.md` を読まない。そこへ規則を移すと Codex から見えなくなる。**⇒ 移す規則には機械検査(lint)を必ず付ける。**(followup `web-claude-md-codex-invisibility` は解決済み＝`docs/handover/archive/followup-backlog-M20.md` の同名の行)

---

*以上*
