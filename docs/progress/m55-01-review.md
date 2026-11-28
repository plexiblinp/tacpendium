# M55-01 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M55-01-punish-opponent-move-filter.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M55-01-review-checklist.md` v1.0.0 |
| 着手基点 | `94ad3ab` |
| 見た HEAD | `8a9bc1f`（実装 `793c467` ・E2E `8351933` ・完了報告の草稿 `8a9bc1f`） |
| 完了報告 | `docs/progress/M55-01-completion-report.md`（§8.1 E2E 全数 ・§10 手動確認 ・§11 取り込み ・Phase D の欄はプレースホルダの時点で読んだ） |
| レビュー担当 | 品質レビュー担当（Claude Code・サブエージェント）/ 2026-11-10 |

## 総評

最重要ゲートの 3 つ（選んだ直後に全件が出ず、選んだ技だけがツリーと手動確認のセクションに出る ／ 戻り先の技が選択に足され、既存の戻り方が壊れていない ／ (B) の 4 つの操作の失敗がトーストで出る）は、コードとテストの両方で満たしている。絞り込みはページの側で行い、`PunishTree` には絞った tree を渡している。このため golden の差は (B) の 1 行と名前の変更だけで済んでおり、作りがよい。`internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`docs/handover/` ・`go.mod` ・`web/package.json` の差は空で、応答の形も変えていない。

指摘の中心は 2 つ。(1) URL の状態を述べるコメント 3 か所が `moves` を足す前の記述のまま残っており、本プロジェクトの較正では「高」に当たる。(2) 戻り先を扱う既存の E2E はすべて `moves=all` へ寄せられたため、新しく足した「戻り先の技を選択に足す」経路を E2E が 1 本も通っていない。ほかに、E2E 全数 ・手動確認 ・progress-log の索引行 ・設計伝達レポートはまだ埋まっていない（製造がこの後で埋める予定の欄）。完了の承認はこれらがそろってからになる。

## 設計準拠性レビュー結果

### §1 絞り込み — ○

| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3-1 ・§3.3-2 の実査が報告にある | ◎ | 完了報告 §2 の #1 ・#2。撤退条件 1 に当たった根拠（pruning 済み ・始動技 0 件 ・damage 0 の技が応答に出ない ・分類が応答に無い）を `scan.go` の関数名つきで書き、開発者が「既存 API」を選んだことを §1.1 に引いている（チェックリスト N-4 の「撤退の根拠が §3.3-2 の実査にあるか」を満たす） |
| 出す時（URL に選択も「すべて」も無い ⇒ 選び場 ＋ 案内だけ） | ◎ | `PunishSearchPage.tsx` の `selection.kind === "none"` の分岐で `punish.filter.hint` を出し、`PunishTree` を描かない。「前提と限界」ヒントの条件は変えていない |
| 選ぶ ⇒ 選んだ技だけ（成立ツリー ・手動確認の両方） | ◎ | `filterPunishTree` が `nodes` と `manualReviewNodes` を同じ集合で絞る。`PunishSearchPage.moveFilter.test.tsx` の「技を 2 つ選ぶ」が両方を見ている |
| 選択に入っていて結果に無い技の印 | ○ | 選び場の行と「選んだ技:」の欄の両方に `候補なし` ／ `隠した技` ／ `自動判定できない` を出す（黙って消さない）。ただし URL から選んだ空中技 ・system の技は印なしの `#<id>` で出る（低-1） |
| 隠した技の印 | ○ | `GET /api/punish-list` の `hiddenPrunings` から `pruned` の印を付ける。一覧の取得が失敗すると `候補なし` と表示が入れ替わる（低-2） |
| すべて ／ 絞るへ戻る | ◎ | `moves=all` ⇒ `filterPunishTree` は tree をそのまま返す。全件の表示には「技を絞る」だけを出す |
| タブの切り替えで保つ ・相手キャラを替えると捨てる | ◎ | `setParam` の `key === "opp" && prev.get("opp") !== value` のときだけ `moves` を消す。「すべて」も捨てるので §9.4-3 (a) と合う。両方にテストがある |
| §9.4-1 ・§9.4-3 の決定の形 | ◎ | (a) 分類ごとの一覧から複数を選ぶ（`MOVE_CATEGORY_ORDER` で束ね、名前の検索欄も付ける）／ (a) 相手キャラを替えたら絞り込みへ戻る |

### §2 URL ・戻り先 — ○

| 項目 | 評価 | 所見 |
|---|---|---|
| 既存の query を壊さない | ◎ | `setSelection` は `URLSearchParams(prev)` を複製し、`moves` だけを set ／ delete して replace で書く。self ・opp ・guard の push はそのまま |
| 壊れた値は捨てる ・全部捨てられたら選び場 | ○ | `parsePunishMoveSelection` が数でない値 ・0 以下 ・`validIds` に無い id を捨て、空なら `none` を返す。`validIds` は相手キャラの技の全 id なので、選び場に並ばない空中技 ・system の技は残る（低-1）。URL 自体は書き直さない（表示上は捨てている。§4.2 は「無いものとして捨てる」なので許容） |
| §9.4-2 の決定（URL だけ） | ◎ | ブラウザストレージは使っていない（`check-browser-storage-keys.sh` は EXIT=0。レビュー担当が回した） |
| 戻り先の技を選択に足す ・URL に残す | ◎ | 目印を消すのと同じ 1 回の replace で `withMoveSelected` の結果を `moves` へ書く。目印がまだ URL にある最初の描画でも足した選択で描くため、`PunishTree` の lazy な初期化（開く ・札 ・フォーカス）が目印のノードを見られる。「すべて」なら足さない。旧い戻り先 URL（`moves` 無し）でも足す。ページのテスト 4 本がある |
| 戻り先 URL に選択を載せる | ◎ | `buildPunishReturnUrl` の第 5 引数は任意で、渡さないときは今までと同じ URL になる。成立ツリー ・手動確認レーンの両方の導線が `usePunishTreeActions.goNewCombo` を通るので、両方に載る |
| 既存の戻り方が不変 | ○ | 既存の E2E（m43-14 ・m43-15 ・m18-03c）は緑と報告されている。ただし 3 本とも `moves=all` で開くため、新しい「足す」経路は E2E を通っていない（中-2） |
| 撤回 ・失効した記述が残っていない | × | URL の状態を述べるコメント 3 か所が旧の記述のまま残っている（高-1） |

### §3 失敗の表示 — ◎

| 項目 | 評価 | 所見 |
|---|---|---|
| 4 つの操作でトーストが出る | ◎ | `addPruning`（`PunishCandidatesSection.tsx`）・`setVerdict` ／ `deleteVerdict`（`usePunishTreeActions.ts`）・`removePunish`（`PunishComboRow.tsx`）に `onError` を足した。どれも共通の `punishMutationErrorMessage` を通すので、採用 ・変換と同じ「前置き: 理由」の形になる |
| 状態が失敗の前へ戻る | ◎ | 楽観的な更新は無く（成功したときに invalidate するだけ）、`PunishTree.mutationErrors.test.tsx` が押下状態の不変を見ている |
| 文言が 5 言語にある | ◎ | `punish.toast.*Failed` ／ `*FailedWithReason` の 8 キー ・`punish.filter.*` 17 キーが 5 言語にある。`cd web && pnpm exec vitest run src/locales` は EXIT=0、7 files ・79 passed（レビュー担当が回した） |
| 範囲 | ○ | `PunishList.tsx`（§5.21）の `removePunish.mutate` は対象外（指示書 §1.3）で、触っていないのは正しい |

### §4 テスト ・破壊確認 ・手動確認 — △

| 項目 | 評価 | 所見 |
|---|---|---|
| §5 の表のテスト | ○ | 部品 ・純粋関数 ・ページ ・失敗のトーストに新規テストが 4 ファイル 29 本ある。E2E は `m55-01-punish-move-filter.spec.ts` の 1 本。戻り先と「選んだ技」を組み合わせた E2E は無い（中-2） |
| 英語の見張りの E2E | ○ | 選び場の技名に `data-i18n-data="move"` を付けている（文字列で除いていない）。ただし m51-02b は「すべて」の状態で見るため、選び場を開いた状態（分類の見出し ・案内文）は英語の見張りを通らない（低-5） |
| §4.5 破壊確認 3 つ | ○ | 3 つとも赤の出力があり、`TSC=0` を確かめた後に数えている。(1) は E2E の赤（Expected 2 / Received 66）も貼ってある。戻した後の `git status --short` は「空＝出力なし」と文で書いただけで、コマンドのブロックは無い（低-6） |
| golden の差の行ごとの理由 | ◎ | 完了報告 §5 に 2 行（toast.error の 1 効果 ・シナリオ名）があり、どちらも §2.3 の理由 (2) に当たる。(1) による差は 0 で、その理由（絞り込みはページ側）も書いてある。旧い名前を失効記述として改名したのもよい。golden のテストはレビュー担当が `TACPENDIUM_UPDATE_GOLDEN` を付けずに回して緑（下記） |
| 開発者の手動確認（§7.1-4 の 5 点） | 未 | 完了報告 §10 は「未実施（開発者の手番）」。失敗の起こし方（バックエンドを止める ・DevTools の Offline）を書いてあるのはよい。チェックリスト §6 の重大の判定に当たるため、完了の前に要る（高-2） |

### §5 全数 ・ドキュメント ・進捗ログ — △

| 項目 | 評価 | 所見 |
|---|---|---|
| 段 (ii) の全数をコマンド自身の出力で | △ | Go（`make test-go-debug` EXIT=0 ・`--- FAIL` 0）と Vitest（`make test-web` EXIT=0 ・311 files ・4529 passed）は EXIT と件数がある。E2E 全数（§8.1）は未記入（実行中）。常設の検査 21 本と §7.3 の 4 本は「すべて EXIT=0」の 1 文だけで、コマンドごとの EXIT が無い（中-1） |
| 変えてはいけない面 | ◎ | `git diff --stat 94ad3ab -- internal cmd migrations docs/design docs/handover go.mod web/package.json` は空（レビュー担当が確かめた）。`followup-backlog.md` も触っていない |
| 新規ファイルに deletions が無い（E-225） | ◎ | `git diff --stat 94ad3ab` で、新規の `moveFilter.ts` ・`moveFilter.test.ts` ・`PunishMoveFilter.tsx` ・`PunishTree.mutationErrors.test.tsx` ・`PunishSearchPage.moveFilter.test.tsx` ・`m55-01-punish-move-filter.spec.ts` は `+` だけ |
| Plan の承認の引用 | ◎ | 完了報告 §1.1 に、撤退条件 1 と §9.4 の 3 点への開発者の回答を引いてある |
| progress-log の索引行 | 未 | `bash scripts/check-progress-log-index.sh` は今の時点で EXIT=1（`m55-01` が progress-log に無い）。Phase D で埋める予定の欄（高-2） |
| 設計伝達レポート（§1 as-built ・§4 リリースノート ・followup の原稿 ・§6 CHANGE の原稿） | 未 | `docs/handover/design-reports/` に M55-01 のものはまだ無い（高-2） |

#### レビュー担当が回したもの（ファイルを書き換えないもの）

```
cd web && pnpm exec vitest run src/features/punish src/pages/PunishSearchPage.moveFilter.test.tsx src/pages/PunishPages.defaultCharacter.test.tsx
  EXIT=0 / Test Files 12 passed (12) / Tests 195 passed (195)   ← PunishTree golden を含む（更新の環境変数なし）
cd web && pnpm exec vitest run src/locales                 EXIT=0 / 7 files / 79 passed
cd web && pnpm typecheck:e2e                               EXIT=0
cd web && pnpm exec tsc --noEmit -p tsconfig.json          EXIT=0
bash scripts/check-artifact-integrity.sh                   EXIT=0（違反なし）
bash scripts/check-import-order.sh                         EXIT=0（違反なし）
bash scripts/check-browser-storage-keys.sh                 EXIT=0（違反なし）
bash scripts/check-code-doc-refs.sh                        EXIT=0（ベースラインから増えていない）
bash scripts/check-ui-japanese-literals.sh                 EXIT=0（0 行 / ベースライン 0 行）
bash scripts/check-enum-sync.sh                            EXIT=0（ベースラインどおり）
bash scripts/check-progress-log-index.sh                   EXIT=1（m55-01 の索引行が無い＝Phase D 待ち）
git status --short                                         （出力なし）
```

`make e2e` 全数は、製造が並行して実行中のため回していない。

## 設計準拠性以外の指摘事項

- **規約（§4）**: import 順 ・`any` 無し ・関数コンポーネント ・定数化はおおむね守られている。`moveFilter.ts` の `MOVE_CATEGORY_SYSTEM = "system"` は、既存の型 `MoveCategory`（`web/src/features/moves/types.ts`）に結び付けていないローカル定数（低-3）。
- **状態の寿命**: 「技を絞る」（`all` → `none`）を押すと `PunishTree` がアンマウントされ、まだ保存していない始動技の note ・「今だけ隠す」の状態 ・開閉の状態が消える。`some` ↔ `all` の間では保たれる（低-4）。
- **セキュリティ**: query の値は `^\d+$` と safe integer で検証してから使い、DOM へは React の text として出すだけなので問題は無い。ブラウザストレージも使っていない。
- **依存**: 新規の依存は無い。

## 推奨修正（優先度別）

### 高（M55完了前に修正必須）

- **高-1 URL の状態を述べるコメントが `moves` を足す前の記述のまま残っている（撤回 ・失効した記述）。** 動作は正しいのでテストも lint も緑になり、読まないと見つからない。後任が「状態は self ・opp ・guard の 3 つ」と読んで、`moves` を落とす実装を複製するおそれがある。
  - `web/src/pages/PunishSearchPage.tsx` の部品の冒頭: 「選択状態は URL クエリ(self/opp/guard)に保持する」。⇒ `moves`（相手の技の選択＝M55-01）を足す。
  - `web/src/features/punish/returnTarget.ts` の冒頭（6 行目付近）: 「検索の条件(self ・opp ・guard)が既に URL に在り」。⇒ `moves` も URL にあり、`buildPunishReturnUrl` が運ぶことを書く。
  - `web/src/features/punish/returnTarget.ts` の `stripPunishReturnParams` の godoc: 「self ・opp ・guard は残す」。⇒ 実体は目印の 4 つ以外をすべて残す（`moves` も残し、ページの effect はそれを前提に書いている）。「目印以外（self ・opp ・guard ・moves ほか）は残す」と書く。
- **高-2 完了の前に埋める欄（ゲート）。** 製造の手抜けではなく、まだ手番が来ていないもの。ただしチェックリスト §6 の重大の判定（E2E ・手動確認が無い）と §5（索引行 ・設計伝達レポート）に当たるため、そろうまで完了は承認できない。
  - 完了報告 §8.1 に E2E 全数の `EXIT=` と失敗件数を貼る。
  - §10 の開発者の手動確認 5 点の結果。
  - `progress-log.md` の索引行。追記した後に `check-progress-log-index.sh` が EXIT=0 になること（今は EXIT=1）。
  - 設計伝達レポートの §1（選び場の形 ・query `moves` の名前と形 ・戻り先の技を足す場所 ・印 3 種 ・(B) の 4 つの形 ・golden の差の内訳）・§4（リリースノートと followup の原稿）・§6（`DES-005` §5.20 の CHANGE の原稿。入力の query の表に `moves` の行が要る）。

### 中（M56着手と並行可）

- **中-1 常設の検査の結果が「すべて EXIT=0」の 1 文だけになっている**（完了報告 §8.2）。`rules-work-map` §2.4 は、コマンドごとの `EXIT=` と失敗件数を求めている。21 本と §7.3 の 4 本について、コマンドと EXIT を 1 行ずつ貼る（上の「レビュー担当が回したもの」の形でよい）。完了報告を入力に取る 3 本は §11 の後に回し直した値に差し替える。`pnpm typecheck:e2e` ・`tsc` も文中の「EXIT=0」だけなので、同じブロックへ入れる。
- **中-2 戻り先を扱う E2E はすべて `moves=all` で開くため、新しく足した「戻り先の技を選択に足す」経路を E2E が通っていない。** `withMoveSelected` は `all` では何もしないので、m43-14 ・m43-15 が緑でも、§4.3 の振る舞い（`moves=<別の技>` で出発し、戻ったら選択に戻り先の技が足されて開き、札 ・フォーカスが効く）は部品テストでしか確かめていない。部品テストはフックを差し替えているので、エディタの保存からの往復は見ていない。m55-01 の spec に 1 本足すか、m43-14 の 1 本を `moves=<出発の技以外の id>` で開く形に変えることを勧める。手動確認 4 を代わりにするのなら、そう書いて理由を残す。

### 低（将来対応）

- **低-1 URL から選んだ空中技 ・system の技が印なしで残る。** `validMoveIds` が相手キャラの技の全 id を含むため、選び場に並ばない技（空中 ・応答に出ない system）の id が URL にあると捨てられない。「選んだ技:」の欄に印なしの `#<id>` で出て、1 つずつ外すチェックボックスも無い。`validIds` を選び場の行の id にするか、`none` の印を付けて出す。
- **低-2 `GET /api/punish-list` の取得が失敗すると、隠した技が `候補なし` と表示される。** 黙って誤った印になる。失敗のときは印を付けないか、取得の失敗を出す。
- **低-3 `MOVE_CATEGORY_SYSTEM` を `MoveCategory` に結び付ける**（`satisfies MoveCategory` 等）。分類の値の綴りの誤りを型で止められる。
- **低-4 `all` → `none` で `PunishTree` がアンマウントされる。** まだ保存していない note ・「今だけ隠す」が消える。仕様上の問題は無いが、設計伝達レポート §1 に挙動として書いておくとよい。
- **低-5 英語の見張りの E2E（m51-02b）は「すべて」の状態でしか見ていない。** 選び場を開いた状態（分類の見出し ・案内 ・印）の英語の画面は E2E で見ていない（Vitest の `no-japanese-in-en` はキー単位で見ている）。
- **低-6 破壊確認の後の `git status --short` を、コマンドのブロックとして貼る**（出力が空でも、コマンドと空であることが分かる形にする）。

## 良かった点

- **絞り込みをページの側に置き、`PunishTree` の入力を変えなかった。** 常設の golden の差が (B) の 1 効果だけになり、「変えたい所だけが変わった」を差分で示せている。旧いシナリオ名を、失効記述になるとして改名した判断も本プロジェクトの規律に合っている。
- **撤退条件 1 を実査（`scan.go` の関数名つき）で判定し、案を並べて開発者に選ばせ、その回答を逐語で引いている。** 選び場に並べる技の範囲（応答 ∪ 隠した技 ∪ 空中でない非 system）も、複数の案と選んだ理由が書いてある。
- **戻り先の差し込みを、目印を消す 1 回の replace にまとめた。** 最初の描画でも足した選択で描くので、M43-14 ・M43-15 の lazy な初期化に手を入れずに済んでいる。絞った tree を query の文字列で memo して、フォーカスの effect の依存を描画ごとに変えない配慮もある。
- **破壊確認で、最初の 2 回の壊し方が `tsc` で止まったことを正直に書き、型が通る形に直してから赤を数えている**（E-125 系の教訓が効いている）。
- **楽観的な更新が無いことを実査し、「失敗の前へ戻る」を新しいコードではなく今の形で満たすことを、押下状態が変わらないテストで示した。**

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- `make e2e` 全数は製造が並行して実行中のため、レビュー担当は回していない。完了報告 §8.1 の結果が入った後に確かめる必要がある。
- 完了報告 §10 ・§11 と Phase D の欄（progress-log ・設計伝達レポート）はプレースホルダの時点で読んだ。埋まった後の内容は見ていない。
- 参考（本サブの範囲外）: `SUPP-001` に `#### 5.5.9` の見出しが 2 つある（常設の golden ／ ゲーム側アップデートの来歴の判定）。設計卓に伝えるための記録であり、製造への指摘ではない。

## 取り込み結果（自動トリアージ）

製造担当（Claude Code・`/implement_plan_full` Phase C）/ 2026-11-10。取り込みのコミット＝`d1b88f5`。**「高」の不採用は 0 件**（エスカレーションなし）。再レビューは行っていない（往復 1 回目で完結）。

| 指摘 | 採否 | 理由 ・したこと |
|---|---|---|
| 高-1 失効コメント 3 か所 | **採用** | `PunishSearchPage.tsx` 冒頭 ・`returnTarget.ts` 冒頭 ・`stripPunishReturnParams` の godoc を `moves` を含む今の形へ直した |
| 高-2 未記入の欄 | **採用** | E2E 全数 ・progress-log の索引行 ・設計伝達レポートを Phase D-0 ／ D で埋める。**開発者の手動確認（§10）は開発者の手番**であり製造は代われない——完了報告 §10 に 5 点と失敗の起こし方を置き、未実施であることを明記したまま渡す |
| 中-1 検査の EXIT がコマンドごとでない | **採用** | 完了報告 §8 をコマンドごとの `EXIT=` の表へ直す（完了報告を入力に取る 3 本は書いた後に回し直した値） |
| 中-2 「戻り先の技を足す」が E2E を通っていない | **採用** | `m55-01-punish-move-filter.spec.ts` に 2 本足した＝(a) 選択の外の目印を持つ URL で開く → 選択に足され、ノードが開き、新規登録のボタンにフォーカス ／ (b) `moves=<技>` で出発 → 新規登録 → キャンセル → 選択を保って戻り、フォーカスが効く。★画面から出発するときは出発の技が選択に入っているため、「足す」は (a) の形でしか起きない |
| 低-1 選び場に並ばない id が `#id` で残る | **採用** | `validMoveIds` を選び場の行の id にした（空中技 ・結果に無い system の技の id は捨てる）。ページのテストを 1 本足した |
| 低-2 `punish-list` の失敗で隠した技が「候補なし」 | **採用** | 一覧が無い（取得中 ・失敗）ときは `prunedIds = null` とし、結果に無い技の状態を `unknown`（印なし）にした。純粋関数のテストを 1 本足した |
| 低-3 `MOVE_CATEGORY_SYSTEM` を型に結ぶ | **採用** | `"system" satisfies MoveCategory` |
| 低-4 `all` → `none` で未保存の note 等が消える | **採用（記録）** | 振る舞いは変えない（選び場の状態ではツリーを描かないのが §4.1 の形）。設計伝達レポート §1 に挙動として書く |
| 低-5 英語の見張りが選び場を見ていない | **採用** | `m51-02b` に選び場を開いた状態（選択なし）の `expectNoJapanese` を足した |
| 低-6 `git status --short` をブロックで | **採用** | 完了報告 §7 をコマンドのブロックの形へ直す |
| 参考 `SUPP-001` の `#### 5.5.9` の重複 | 範囲外 | 製造は設計書を編集しない（`AGENTS.md` §8）。設計伝達レポート §4 に設計卓宛ての候補として書く |

取り込みの後に回した段 (i): `pnpm exec tsc --noEmit -p tsconfig.json` EXIT=0 ／ `vitest run src/features/punish src/pages/PunishSearchPage.moveFilter.test.tsx src/pages/PunishPages.defaultCharacter.test.tsx` 12 files ・197 passed ／ `make e2e-only P="m55-01 ・m51-02b ・m43-14"` EXIT=0 ・9 passed。段 (ii) は取り込みの後に回し直した値を完了報告 §8 に置く。
