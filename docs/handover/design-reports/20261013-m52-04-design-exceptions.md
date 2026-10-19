# 設計伝達レポート（例外レポート） — `M52-04`（波の後の是正 1：`service/combo` のエラーの経路）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-13。`/ipf M52-04` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-04-combo-error-path-fixes.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m52-04-combo-error-path-fixes`**（push 済み。作り方は §4-5）。着手基点 `a2848c6`。prod とテスト 1（`c6c0b1d`）＋ 取り込み 1（`c28383b`）＋ docs |
| 関連 | 完了報告 `docs/progress/M52-04-completion-report.md` ／ レビュー `docs/progress/m52-04-review.md` |
| レビュー集計 | 高 1 / 中 1 / 低 2 ＝ 全 4 件（重大 0）。採用 4 / 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0 ／ マイグレ 0 本 ／ 新規依存 0 ／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| API・画面 | ハンドラ ・画面は変えていない。PUT の読み直しの失敗だけ、応答が 201（中身が DB と違う combo）から 500（`ErrNotFound` なら 404）に変わる。E2E 463 passed は基準値と同数 |
| Plan の承認 | 2026-10-13。§9.4 ＝ **(a) PATCH と同じ**（開発者は一度 (b) に傾き、デメリットを聞いたうえで (a) を選んだ）。ブランチの作成を開発者が明示的に指示した |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は **0 件**。
- **最重要は §1-2（再試行すると 400 か 404 になる）と §4-1（POST だけ読み直しの失敗を握りつぶしたまま）。** **§4-5 は開発者の指示で書いたもの**（claude ブランチを作れなかった原因）。**§4-6 は開発者の手動確認で見つかった既存の不具合**（ジャストパリィのタブで変換するとガードの確定反撃になる。M52-04 とは無関係）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 揃えた後のエラーの形（PUT ・PATCH の読み直しの失敗）

| 経路 | サービスの戻り | ログ | 根拠 |
|---|---|---|---|
| PUT `UpdateWithKeyChange` | `FindByID` のエラーを**包まずに**返す。combo は nil | サービスは出さない（500 のときはハンドラが `slog.ErrorContext("update with key change")` を出す） | `internal/service/combo/update_with_key_change.go:79-85` ／ テスト `TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsErrorButCommitted`（`err == errUWKInjected` の `==` で、包まないことを固定） |
| PATCH `UpdateMetadata`（変えていない） | 同上 | 同上 | `update_metadata.go:177-180` ／ `TestUpdateMetadata_ReloadAfterCommitFails_ReturnsErrorButCommitted` |

- **どちらもコミット済みのデータは戻さない**（PUT は旧行が論理削除され、新行が在る。PATCH は版が +1 されている）。
- 外から見えない差が 1 つある: PATCH は読み直しのエラーを `err` へ入れるので、defer がコミット済みの tx に `Rollback` を呼ぶ（`ErrTxDone` が返るだけ）。PUT は呼ばない形にした。
- ⇒ `DES-002` §6.4 か、書き込み系の応答を述べる節に「**コミットの後の読み直しの失敗は、データを戻さずにエラーを返す（PUT ・PATCH）**」と書いておくと、§4-1 の POST の扱いを決めるときの基準になる（反映するかは設計卓の判断）。

### §1-2 PUT のエラーの HTTP 状態と、再試行の今の振る舞い（§3.3-3）

**ハンドラの対応**（`internal/api/combo/handler.go:500-521`・変えていない）: 読み直しの失敗が素の DB エラーなら **500 `internal_error`**。コミットから読み直しまでの間に新行が消えていれば `ErrNotFound` が包まれずに届くので **404 `not_found`**。

**再試行**（同じ旧 id ・同じ版 ・同じ本文で再送）を実測し、テスト `TestUpdateWithKeyChange_RetryAfterReloadFailure_DuplicateOrNotFound` で固定した。

| 再送の本文 | サービスの戻り | 応答 |
|---|---|---|
| 本登録 | 検証エラー `VAL-C02`（`existingComboId` ＝ 1 回目に作られた新行） | **400 `validation_failed`** |
| 仮登録（重複判定を通らない） | `ErrNotFound`（版を照合する論理削除が 0 行で、生きている旧行が無い） | **404 `not_found`** |

どちらも何も書かない。**利用者から見ると「サーバーエラー」の後に再送すると、重複か「見つからない」と言われる。データは 1 回目で保存できている。** 直すかどうかは指示書 §10 のとおり設計卓の判断（§4-2）。

### §1-3 同じ型の走査の一覧（§1.2-4）

`internal/` の `BeginTx` は 25 箇所。その内訳は、`err != nil` を条件に Rollback する defer が 19 箇所、無条件の `defer func() { _ = tx.Rollback() }()` が 6 箇所（無条件なので漏れない）。**19 箇所のうち、`err` を経ずに返して tx を開いたままにする分岐は `Materialize`（基点 `materialize.go:105-107`）の 1 件だけで、本サブで直した。`service/combo` の外で直すものは 0 件。** 関数ごとの表と grep のコマンドは完了報告 §5 にある。

| 送り先を決めてほしいもの | 件数 |
|---|---|
| `service/combo` の外の漏れ | **0** |
| 漏れてはいないが、「番兵を返す時点で `err` がたまたま非 nil」に頼っている分岐 | 5 関数 ・6 行（§4-3） |

### §1-4 設計書の記述の有無（§3.3-4）

`DES-002` ・`DES-006` に、PUT ・PATCH の読み直しの**失敗の応答**を書いた行は無い（grep の結果は完了報告 §2.4）。⇒ **CHANGE の原稿は書いていない。** `02-architecture.md:419`（「書き込み系はいずれも最後に `FindByID` を通る。⇒ 応答から落ちる経路は無い」）は、直した後の PUT と合う。**POST はまだ合っていない**（§4-1）。

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 点 | 確定 |
|---|---|
| §9.4 エラーの重さ | **(a) PATCH と同じ**。開発者は最初「専用エラーの方が良い気がしてきた。こちらのデメリットは？」と尋ねた。製造は次の 4 点を示した＝(1) PATCH と形が分かれる（揃えるなら範囲が広がる）(2) ハンドラを変えないので今は使う側が無い (3) `ErrNotFound`→404 を保つには二重に包む必要がある (4) 設計卓の推しから外れる。そのうえで (a) に決まった |
| ブランチ | 開発者の明示の指示で、製造が `claude/m52-04-combo-error-path-fixes` を作って push した（§4-5） |

### §3-2 推測で進めた点（指示書 §9.2）

- PUT は読み直しのエラーを `err` へ入れない（§1-1 の外から見えない差）。
- `Materialize` は `err = dmgErr; return nil, vres, err` の形にした（指示書 §4.2 の例どおり）。
- テストの名前（`…_ReturnsErrorButCommitted` ・`…_ReturnsErrorAndRollsBack` ・`…_RetryAfterReloadFailure_DuplicateOrNotFound`）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 【新規登録の候補】POST（`Create`）は今もコミットの後の読み直しの失敗を握りつぶす

- **スラッグ（案）**: `create-reload-failure-returns-input-built-combo`
- **何が起きるか**: `internal/service/combo/service.go:457-465` は、読み直しに失敗すると警告ログを出して、入力から組んだ combo（`recipe_cache` が空でタグを持たない）を nil エラーで返す。着手前の PUT と同じ形である。**PUT ・PATCH はエラーを返す形に揃ったので、書き込み 3 経路のうち POST だけが扱いが違う。** `02-architecture.md:419` の「応答から落ちる経路は無い」にも反している。
- **根拠**: 上の行。完了報告 §3 の失効コメントの走査で見つけた（`post-insert FindByID`）。同じ形が `internal/service/setup/service.go:315`（`CreateSetup` の `buildResponse` の失敗）にもある。
- **直していない理由**: §1.2-4 の型（Rollback の漏れ）ではなく、開発者の決定 `D-1134` も PUT だけが対象だった。
- **割付の候補**: 次に `service/combo` か `service/setup` の書き込み経路を触るサブ。直すなら、POST の再試行は新しい行をもう 1 行作れてしまう（POST は旧行を消さないため、本登録なら `VAL-C02`、仮登録なら 2 行目が作られる見込み。**未実測**）ので、§4-2 と一緒に決めるのがよい。
- **新規登録**。

### §4-2 【既存行の更新の候補】PUT の再試行の振る舞い（§1-2）

- **対象スラッグ**: `uwk-reload-failure-returns-input-built-combo`（既存）
- **更新の提案**: 本サブで「読み直しの失敗をエラーとして返す」は済んだ（**状態を解決へ**）。残りは「再送すると 400 `VAL-C02` か 404 になる」で、直すかどうかは指示書 §10 のとおり設計卓が決める。直すなら §9.4 の (b)（専用エラー ＋ ハンドラ ＋ 画面の「保存はされた」の文言）を一緒に設計する。別スラッグに分ける場合の案は `uwk-retry-after-reload-failure-hits-duplicate-or-404`。
- `materialize-starter-read-failure-leaves-tx-open`（既存）は**解決**（`TestMaterialize_GetStarterFails_ReturnsErrorAndRollsBack`）。

### §4-3 【機械検査の候補・登録するかは設計卓の判断】「`err` がたまたま非 nil」に頼る Rollback

- **スラッグ（案）**: `tx-rollback-relies-on-incidental-err`
- **何が起きるか**: 次の 6 行は、`err` を条件に Rollback する defer を持つ関数の中で番兵（`ErrNotFound` ・`ErrConflict` 等）を返す。その時点で `err` がリポジトリのエラーで非 nil だから Rollback が走っているだけである＝`internal/service/setup/restore.go:78` ・`:234` ／ `internal/service/setup/service.go:446` ・`:529` ・`:532` ・`:582`。`if err = …` を `if xErr := …` に書き換えるだけで、`Materialize` と同じ漏れになる。今は害が無い。
- **割付の候補**: 改善レーン（lint の形＝「`err` を条件に Rollback する defer を持つ関数で、`BeginTx` の後の `return` が `err` 以外のエラー値を返す行」を拾う）か、見送り。

### §4-4 レビューの低指摘の繰越

なし（全 4 件を採用した。高-1＝行番号の注記のずれ〔`log/slog` の import を外して 1 行ずれた〕と行番号の面の走査の欠け ／ 中-1＝コミットがローカルの `main` に積まれる運用の明記〔§4-5〕／ 低-1＝件数の単位 ／ 低-2＝読まれなくなった `combo.ID = newID` の削除）。

### §4-5 【開発者の指示で記録】claude ブランチを作れなかった原因

開発者から「claude code on the web のセッションは『起動 → claude ブランチ作成 → 作業開始』の流れのはずだったが、何がそれを妨げたか」を報告に含めるよう指示があった。実査の結果は次のとおり。

| # | 層 | 何が起きたか | 根拠 |
|---|---|---|---|
| 1 | **プラットフォーム（起点）** | **このセッションは、claude/ ブランチが割り当てられないまま `main` で起動した。** 通常のセッションは起動時にプラットフォームが `claude/<名前>` を作って切り替える。直近のサブも `claude/ipf-m52-03-19sd9a`（M52-03）・`claude/friendly-gates-ldkshp`（PR #356）・`claude/keen-thompson-qsx6bu`（PR #355）で始まっていた。今回は `git reflog` が `checkout: moving from a2848c6… to main` の 1 行だけで、ブランチの作成が無い。セッションの指示文にも「指定ブランチ」の記載が無かった | `git reflog` ・`git branch -a`（起動時は `main` と `origin/main` だけ）・`docs/process/remote-ops.md` §6.1「セッション開始時に作った 1 ブランチ上で作業し」 |
| 2 | **`.claude/settings.json` の deny** | 起点の後、エージェントが自分でブランチを作って切り替える経路が無い。`Bash(git checkout:*)` ・`Bash(git switch:*)` が deny（202-203 行）なので、`git checkout -b` ・`git switch -c` が打てない。`AGENTS.md` §10 も「ブランチ作成・切替も開発者が行う（例外: 開発者から明示的に指示された場合のみ）」としているが、**明示の指示があっても機械側の deny は外れない** | `.claude/settings.json:202-203` ・`AGENTS.md` §10 |
| 3 | **`pre-push-guard.sh`** | 切り替えずに push する道（`git push origin HEAD:claude/…`）は refspec 形として止まる。`git branch X && git push origin X` も複合コマンドとして止まった（本サブで 1 回発生） | `.claude/hooks/pre-push-guard.sh:36-41` |

- **今回の回避**: `git branch` は allow（`settings.json:161-162`）なので、ローカルの `main` に積んだコミットに `git branch claude/m52-04-combo-error-path-fixes` でブランチを立て、単一形 `git push origin claude/m52-04-combo-error-path-fixes` で出した。後のコミットは `git branch -f claude/m52-04-combo-error-path-fixes HEAD` で進めてから再 push した（レビュー 中-1 で明記を求められた）。**ローカルの `main` が `origin/main` から進んでいる**が、コンテナは使い捨てなので害は無い。正史 `main` には何も反映していない。
- **妨げの本体は #1**（プラットフォームが割り当てなかったこと）。#2 ・#3 は「起点が欠けたとき、エージェント側で補う経路も塞いでいる」層である。#1 の原因（起動経路やセッションの設定の違い）は、コンテナの中からは確かめられなかった（**要確認**）。
- **設計卓への候補**（判断は開発者）: (a) `remote-ops.md` §6.1 に「claude/ ブランチの無い `main` で起動したら、`git branch claude/<名前>` → 単一形 push で補う（開発者の指示があるとき）」を手順として書く ／ (b) `session-start.sh` が「`main` 上で起動した」を stderr で警告する ／ (c) 何もしない（今回の回避で足りる）。

### §4-6 【新規登録の候補・開発者の手動確認で発見】ジャストパリィのタブで変換すると、ガードの確定反撃として登録される

- **スラッグ（案）**: `materialize-on-just-parry-tab-creates-block-punish-counter`
- **何が起きるか**: マイリスト（`/punish/list`）の「区分を判定できない反撃」は、**ガード ・ジャストパリィのどちらのタブにも同じ内容で出る**（`internal/service/punishlist/service.go:222-224`「タブに依らず出す」）。そこの「パニッシュカウンター版を作る」は、**どちらのタブで押しても `hit_type = punish_counter`（ガード）で生成する**——要求はガード種別を持たず（`web/src/features/punish/api.ts:139-143` は `opponentMoveId` ・`note` だけ）、サービスは `pc := model.HitTypePunishCounter` に固定している（`internal/service/combo/materialize.go:45`）。⇒ **ジャストパリィの確定反撃のつもりで押すと、ガードのタブへ登録される。** ダメージもガードの規則（始動技 × 0.2 の加算）で計算される。
- **設計との食い違い**: `CHANGE-089` §a は「**ジャストパリィ始動 → 手入力（自動生成しない）**」と定めている。ジャストパリィのタブでこのボタンが押せる状態は、これに反している。
- **再現（開発者の実測・2026-10-13・M52-04 の手動確認）**: ジャストパリィに対する確定反撃として採用したノーマルヒットのコンボを、マイリストで変換したところ、ガードに対する確定反撃として登録された。
- **M52-04 との関係**: **無い**。`pc := model.HitTypePunishCounter` は M18-03b（CHANGE-089）から在り、着手基点 `a2848c6` でも同じ（`git log -S` で確認）。M52-04 は失敗の経路だけを変えた。
- **直し方の候補**（判断は設計卓 ・開発者）: (a) ジャストパリィのタブでは変換ボタンを出さない（`CHANGE-089` §a のとおり手入力へ誘導する）／ (b) 変換は出すが、押せるのはガードのタブだけにして、文言で「ガードの確定反撃として作る」と明示する ／ (c) ジャストパリィ用の生成（`just_parry_punish_counter`）を設計し直す（ダメージ規則の確認が要る＝開発者のドメイン知識）。
- **この件で作られたコンボの後始末**: 生成されたコンボはガードのタブに居る。消すか、ヒット種別をジャストパリィのパニッシュカウンターへ変えて（キーの変更なので PUT ＝再登録）ダメージを手で直す必要がある。
- **割付の候補**: `punish` の画面を触る次のサブ。**新規登録**。

---

## §5 参考（触れていない＝不変の証跡）

- `internal/service/combo/` の外の prod の差分 0（`git diff --stat a2848c6 -- internal/` は同パッケージの 5 ファイルだけ）。
- `combo.Service` の interface ・公開の関数 ・`internal/api/` ・`web/` ・`migrations/` ・`go.mod` の差分 0。
- 不変テスト: `TestUpdateMetadata_ReloadAfterCommitFails_ReturnsErrorButCommitted` ・`TestMaterialize_MidTxFailure_RollsBack` ・`TestMaterialize_FR301_*` が前後で緑。
- `check-code-doc-refs.sh` は前後で OK（ベースラインから増えていない）。

---

## §6 CHANGE 起票のたたき台

なし（§1-4 のとおり、設計書は読み直しの失敗の応答を書いていない）。§1-1 の 1 行を設計書へ足す場合も、振る舞いの追記であって既存の記述の変更ではない（番号は起票時に registry で採番）。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映で、実施者は設計担当）。

1. **失効コメントを探す grep は、隣の経路の同じ欠陥も拾う。** 本サブは PUT の失効コメントを探す grep（`post-insert FindByID`）で、POST の同じ形（§4-1）を見つけた。⇒ 振る舞いを直したら、**直した経路に固有のログ文言 ・識別子で `internal/` 全体を grep する**と、同じ形の兄弟が見つかる。
2. **「`err` を条件に Rollback する defer」の安全は、その関数の全 `return` に依存する。** 番兵を返す行が安全なのは、多くの場合「その時点で `err` がたまたま非 nil だから」である（§4-3）。⇒ この型の関数を書き換えるときは、`return` の行ごとに「`err` は今何を持っているか」を確かめる。
3. **破壊確認で、どちらの段が赤になったかを書く。** `Materialize` の直しを戻すと、赤になるのは `InUse` の段だけで、状態の段は緑のままだった（その分岐はまだ何も書いていない）。⇒ 「2 段で確かめる」は、どちらの段がその分岐を守っているかまで書いて初めて意味を持つ。
4. **セッションが claude/ ブランチの無い `main` で起動しても、気づけるのは commit や push の段になってからである**（§4-5）。⇒ 製造 CLI の最初の手順で `git branch --show-current` を見ると、Plan の段で開発者に聞ける（本サブは Plan の未決事項に入れて解決した）。
