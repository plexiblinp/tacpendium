# M54-04 レビュー報告書

> レビュー担当＝fresh subagent（`tacpendium-reviewer`・fork ではない）。対象 HEAD `1f3f7e2`・着手基点 `49ffde0`。報告書の本文はレビュー担当の最後のメッセージの全文であり、保存は呼び手（製造）が行った。起動の前後で作業ツリーの指紋（`git rev-parse HEAD` ・`git status --porcelain` ・`git diff HEAD` ・未追跡の中身）は一致した（`5f8bde81…`）。

## 総評
今回の核心である 5 点はすべてコード上で満たされています。(1) 値は「発生・全体が元技 +11F、有利は元技のまま」。(2) `000017` の up・down は忠実で、利用者のラッシュ版の行も残る。(3) ジャンプ攻撃は計算の規則だけで対象になり、データは触っていない。(4) golden の差は差の表に載った分だけ。(5) スキーマは変えていない。
対象は指示書の 584 行ではなく 659 行です。ただし Plan で開発者が一覧を見て決めた数で、その回答が逐語で引用されています。スクリプトの `ADD` ・`EXCLUDE` と、契約テストの数（659 ・1841）も一致しています。
一方で、撤回された前提がコード内のコメント 4 か所に残っています（高）。また、完了の条件である開発者の手動確認と撮影がまだ済んでいません。

## 設計準拠性レビュー結果
| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3-1〜7 の結果が完了報告にあるか | ◎ | 報告 §2 に全部ある。584 行の数え直し（除外 476 行の内訳つき）、キャラごとの数、基準値（着手基点 `49ffde0` で取得）も載っている |
| §4.1 行の値と列の型、CSV が正本のままか（§9.4-1） | ◎ | 値は `scripts/m54-04-append-special-rush.py` の `rush_row` が作る（startup・total は +11、ほかは元技を写す）。`migrate_m5404_test.go:85-92` が全 659 行を SQL で検算している。000017 は CSV から生成器で作り、`TestM5404_MigrationIsGenerated` で固定している |
| 対象の数（チェックリスト §6） | ○ | 指示書は 584 行だが、実装は 584 − 3 ＋ 78 ＝ 659 行。開発者の回答（報告 §1.1）に基づく。指示書・チェックリストの「584」は設計卓が受理の手番で直す必要がある |
| `000017` の番号・up・down・利用者の行との衝突（§9.3-1） | ◎ | disk の末尾は 000017、`applied.sha256` と `sha256sum -c` も一致（自分で確認）。適用済みの 000001〜000016 に差分は無い。利用者の行との衝突は、`rushEligible` が normal・unique しか受けないことを根拠に整理されている。WHERE NOT EXISTS を入れなかった理由（入れると down が利用者の行を消し、up と down が非対称になる）も妥当 |
| §4.2 種別「必殺技(ラッシュ)」と §9.4-3 | ◎ | `moveTargetType` ・`isRushTargetType` ・`TARGET_TYPE_ORDER`（既定には足していない）・5 言語の文言・制約の告知を揃えて直している。キーは `internal/model` の外にあるため `check-enum-sync.sh` が見ないので、代わりに Go のテスト `target_type_sync_test.go` を足している（L-1 あり） |
| §4.3 ジャンプ攻撃と §9.4-2 | ○ | 範囲は `high_jumping_*` を含む（開発者の回答どおり）。`fastest_unreachable` の印はデータのまま残し、`isJumpAttack` で除外の外に出している。`blockSafe` は通し、有利の欄は「有利（ジャンプ攻撃）」。並び（`rank`）は有利を使わないので NULL で壊れない。ただし M-1 の質問が残る |
| §9.3-2 計算の量と時間 | ◎ | 前後のバイナリで 36 入力ずつ実測し、打ち切りの増加は 0。既定の種別での最大は 1.89s。判断の根拠も書いてある |
| §4.4 破壊確認 3 つ | ◎ | 3 つとも出力があり、戻した後の `git status --short` も貼られている。(1) は 1 回目の空振りに自分で気づいて打ち直している |
| 段 (ii)（rules-work-map §1.1・§2.4） | ○ | `make test-go-debug` EXIT=0（FAIL 0）、`make test-web` EXIT=0（4951 passed）、`make e2e` EXIT=2（663 passed・1 failed）。赤の 1 本 `m56-05:198` は基準値の時点でも赤で、触った面とも重ならないことを示している。段 (ii) は追補の後、`df3f481` の木で回しており、その後のコミットは完了報告だけ。常設の検査も EXIT= 付きで全部ある（`check-progress-log-index` が赤なのは Phase D 待ち） |
| 開発者の手動確認（§7.1-4）と撮影 | × | 報告 §10 は「開発者の手番として残す」とあり、撮影も無い。チェックリスト §6 は「手動確認が無い」を重大に数える。H-3 |
| 変えてはいけないもの（§2.2） | ◎ | `docs/design` ・`docs/handover` ・`go.mod` ・`go.sum` ・`web/package.json` ・適用済みのマイグレへの `git diff --stat` は空（自分で確認） |
| Plan の承認の引用・seed の文書 | ◎ | 報告 §1.1 に逐語で引用がある。`docs/seed-data/input-notes.md` に追記の節がある |
| progress-log の索引行・設計伝達レポート | 対象外 | 呼び手の指示どおり Phase D で作る |

新規ファイル 10 本はどれも deletions が 0（`git diff --numstat` で確認。E-225）。

## 設計準拠性以外の指摘事項
- **撤回された前提がコメントに残っている（高、H-1・H-2）。** 実装は「ジャンプ攻撃は `fastest_unreachable=true` でも当てる技にする」「必殺技を元技とするラッシュ版がある」「ジャンプ攻撃はガード時 0F 以上だけでも通す」に変わったが、次の 4 か所が旧い前提のまま。
  - `internal/repository/setplay/repository.go:41-42` `FastestUnreachable` の godoc。
    ```
    // true = スカラー S の target にできない。
    ```
  - `internal/repository/setplay/repository.go:26` `OriginalMoveID // rush_variant の元技(通常技/特殊技)を指す。`（必殺技が抜けている）
  - `internal/model/move.go:96` `OriginalMoveID はラッシュ版技(category=rush_variant)で対応する通常技を指す。`（以前から特殊技が抜けており、今回さらにずれた）
  - `web/src/features/setplay/api/setplayApi.ts:24` `blockSafeOnly?: boolean; // ガード時 0F 以上(on_block + N − 1 ≥ 0)だけ。…`（ジャンプ攻撃の例外が無い。`handler.go:39` と `SuggestParams` の godoc は直してある）
- 「ジャンプ攻撃か」の規則（`category=normal` ・`is_aerial`、または `high_jumping_` で始まる code）は 3 か所に書き写されている。BE の `isJumpAttack`、画面の `isJumpAttackMove`、E2E の `m47-05` の直書き。BE と画面が同じ規則であることを確かめるテストは無い（L-3）。
- コーディング規約・import 順・日本語の直書き・依存の追加・ブラウザストレージは問題なし（検査は緑、新しい依存は無い）。

## 推奨修正（優先度別）
- 高（M54 の完了前に直す）:
  - **H-1** `internal/repository/setplay/repository.go:41-42` ・`:26` と `internal/model/move.go:96`。godoc が撤回された前提（「true なら target にできない」「元技は通常技 / 特殊技」）のまま残っている。ジャンプ攻撃の例外（M54-04）を足し、元技に必殺技を足す。後任は godoc を正として読むため、テストでは見つからないまま誤りが写されていく。
  - **H-2** `web/src/features/setplay/api/setplayApi.ts:24`。`blockSafeOnly` の値域の注記に「当てる技がジャンプ攻撃の行は通す（M54-04）」を足す（`handler.go:39` に合わせる）。
  - **H-3** 完了報告 §10。開発者の手動確認 (a)〜(g) と撮影（`docs/progress/M54-04-shots/`）がまだ無い。チェックリスト §6 の重大な判定基準に当たるので、完了承認の前に開発者の結果を報告へ書く必要がある。コードの修正ではない。
- 中（M55 の着手と並行してよい）:
  - **M-1 質問**: 指示書 §1.1 の決定 3 と報告 §2-5 について。ジャンプ攻撃の行の計算は、データの `startup` ・`active` をそのまま使っている。テストの fixture は `jumping_heavy_kick` の Startup 5 を地上の技と同じ式に入れている。データの `startup` がジャンプの踏み切り（4F 程度）と上昇を含まないなら、提案の「持続 N F目」と繋ぎの予算は、そのままでは実機で再現できない。また重ねる以外のモード（gap＝汚連携）でも、ジャンプ攻撃が当てる技に入る形になっている（`collectTargets` はモードを問わない）。指示書が書くのは「重ねる技の対象」。どちらも開発者の意図どおりかを確かめたい。不明: この扱いが開発者の想定どおりかは、コード上では判断できない。
  - **M-2** 必殺技タブのラッシュ版トグル（`df3f481`）は指示書の範囲の外の追加。開発者の回答が引用されているので重大ではない。ただし `DES-005` の「ラッシュ版トグルは通常技 ・特殊技のみ」（報告の :2940 ・:2877）と食い違うので、設計伝達レポート §6 の CHANGE 原稿に必ず入れること。指示書・チェックリストの「584 行」を 659 行へ直す件も、同じく §4 に原稿として渡すこと。
  - **M-3** `tmp/stop-checks-result.md` は HEAD `1f3f7e2` で開始の行だけがあり、「実行中または中断」のまま結果が書かれていない。完了報告にも貼られていない。Phase D の後で、結果が書き終わった版を、SHA が合うことを確かめて報告 §12 に貼ること。
- 低（将来対応）:
  - **L-1** `internal/service/setplay/target_type_sync_test.go:20-23`。`want` を手で並べているため、Go に `TargetType*` を足して `want` に足し忘れても、画面側との不一致を見逃す。`service.go` の const ブロックを読んで集合を作る形にすると、正本の側から漏れなくなる。
  - **L-2** `web/e2e/m47-05-suggestion-filters.spec.ts:96`。ジャンプ攻撃の行を `continue` で飛ばしたので、全部の行がジャンプ攻撃だと検査が空振りする。ジャンプ攻撃でない行が 1 行以上あることを主張すると安全。
  - **L-3** ジャンプ攻撃の判定と接頭辞 `high_jumping_` が BE・画面・E2E に 3 回書いてある。BE と画面が同じであることを確かめるテスト（`TestTargetTypeKeysMatchWeb` と同じ型）か、定数を 1 か所に集めることを検討する。
  - **L-4** 種別キーが `internal/model` ・`web/src/constants/` の外にある（以前から）。報告 §3.1 が範囲外として申し送っているので、設計伝達レポート §4 への記載を確認する。

## 良かった点
- 凍結 golden のテストを「000017 より前の CSV」で読む方式（`readCSVBeforeM5404`）にしたこと。適用済みのマイグレと golden の食い違いを避けられ、seedgen の golden の差が 0 になった。採った理由も筋が通っている。
- 別名の生成に `GenerateAliases` を使わず、出力だけを絞る `SpecialRushAliasSQL` を作ったこと。down が既存の移動系の別名まで消す事故を避けている。
- 契約テストが down の後の DB を、v16 の全表・全行と突き合わせていること。利用者の行も仕込んで確かめている。
- 時間・節数の撤退条件を、前後のバイナリの実測で判断したこと。
- 破壊確認 (1) の空振りに自分で気づき、打ち直したことを正直に書いていること。
- Plan からの変更（NOT EXISTS を入れなかったこと）を、理由つきで明記していること。

## 制約事項
- 本レビューはコード上で判定できる範囲だけが対象です。実際の動作確認・パフォーマンス・実機テストは別に行う必要があります。
- 000017 の SQL（up 5108 行）は 1 行ずつは読んでいません。値の正しさは契約テストと生成器のテストで担保されていると判断しました。
- E2E は全数も絞り込みも回していません（作業ツリーと共有ポートへの影響を避けるため）。段 (ii) の E2E は報告の記録に頼っています。
- 自分で回したもの（作業ツリーは前後で変わっていない。`git status --porcelain` は空のまま）:
  - `go test -count=1 ./internal/service/setplay/... ./internal/infra/migration/... ./internal/seedgen/... ./internal/migrationpin/... ./internal/aliasindex/... ./internal/api/setplay/...`（`TACPENDIUM_UPDATE_GOLDEN` は外した）EXIT=0、`--- FAIL` 0 件
  - `pnpm exec vitest run src/features/setplay src/features/combo/moveSurfacing.test.ts src/features/combo/moveSurfacing.roster.test.ts src/features/combo/components/VirtualController/VirtualController.test.tsx` EXIT=0（12 files・371 tests passed）
  - `pnpm typecheck:e2e` EXIT=0 ／ `pnpm lint` EXIT=0
  - `check-enum-sync.sh` ・`check-migration-license.sh` ・`check-ui-japanese-literals.sh` ・`check-import-order.sh` ・`check-code-doc-refs.sh` すべて EXIT=0
  - `(cd migrations && sha256sum -c ../internal/migrationpin/applied.sha256)` は不一致 0
  - `git diff --stat 49ffde0..HEAD -- docs/design docs/handover go.mod go.sum web/package.json` は空、`-- migrations/` は 000017 の 2 本だけ

---

## 取り込み結果（自動トリアージ）

製造（Phase C）が 2026-11-30 に判断した。取り込みのコミット＝`2b09b32`。**「高」の不採用は 0 件。** 再レビューの往復は 0 回（初回の 1 回で取り込みを終えた）。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| H-1 | 採用 | `repository.go` の `OriginalMoveID`（元技に必殺技）・`FastestUnreachable`（ジャンプ攻撃の例外）、`model/move.go` の `OriginalMoveID`（元技＝通常技 ・特殊技 ・必殺技）の godoc を直した |
| H-2 | 採用 | `setplayApi.ts` の `blockSafeOnly` の注記に「当てる技がジャンプ攻撃の行は通す（M54-04）」 |
| H-3 | 採用（開発者の手番として残す） | 撮影 6 枚を `docs/progress/M54-04-shots/` に置いた（`M5404_SHOTS=1 make e2e-only P="m47-05 m54-04"` EXIT=0 ・13 passed）。手動確認 (a)〜(g) は画面を人の目で見る作業で、製造はできない ⇒ 完了報告 §10 に開発者の手番として残した。不採用ではない |
| M-1 | 保留（開発者の回答） | 開発者に問うた（AskUserQuestion）。回答＝「**ジャンプ特有の計算を考えるので保留**」。実装（指示書 §1.1 の決定 3 のとおり）は変えず、未解消の項目として停止規律の原稿を設計伝達レポート §4 へ書いた（下の節） |
| M-2 | 採用 | 設計伝達レポート §6 に `DES-005` :2940 ・:2877 の CHANGE の原稿（必殺技タブのラッシュ版トグル）、§4 に指示書 ・チェックリストの「584 → 659」の原稿 |
| M-3 | 採用 | Phase D の後の `tmp/stop-checks-result.md`（結果入り ・HEAD の SHA を確かめた版）を完了報告 §12 に貼る |
| L-1 | 採用 | `target_type_sync_test.go` の正本の集合を `service.go` の const ブロックから読む形にした（8 個であることと、各定数が読めたことを主張） |
| L-2 | 採用 | `m47-05` でジャンプ攻撃でない行を 1 行以上見たことを主張 |
| L-3 | 採用 | `TestJumpAttackPrefixMatchesWeb`（BE の `jumpAttackUniquePrefix` ⇄ `advantage.ts` の `JUMP_ATTACK_UNIQUE_PREFIX` と、`isJumpAttackMove` がその定数を使うこと） |
| L-4 | 採用 | 設計伝達レポート §4 に申し送った |

## 未解消のまま停止した項目

| ID | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日 ・状態 |
|---|---|---|---|---|
| `setplay-jump-attack-timing`（推測の名前） | M54-04 ／ `docs/progress/m54-04-review.md` M-1 | ジャンプ攻撃を当てる技にするとき、計算はデータの発生 ・持続を地上の技と同じ式で使っている（踏み切り ・上昇の分を含まない）。汚連携のモードでもジャンプ攻撃が当てる技に入る。開発者が「ジャンプ特有の計算を考えるので保留」とした | 開発者がジャンプ特有の計算（踏み切り ・上昇の分の扱い、汚連携で当てる技にするか）を決める | 2026-11-30 ・未着手（開発者の検討待ち） |
