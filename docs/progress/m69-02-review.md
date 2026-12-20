# M69-02 レビュー報告書

> 起動: `tacpendium-reviewer`（fresh subagent・読み取り専用）。報告書は呼び手（製造）が保存した。対象 HEAD `d77a8d0`（着手基点 `271683e`）。

## 総評

実装の中身は指示書とPlanの承認（Q1〜Q6・d=0・踏み切り4/5）どおりです。前ジャンプの全体 J はデータから読み、`Target{Startup: J−d, Active: 1}` をエンジンに渡しています。エンジンには手を入れていません。地上の技の計算・繋ぎだけ（安全飛び）のモード・API の形・データ（migrations/character_data）は変わっていません。破壊確認2本・5言語の告知・golden の差（告知の行だけ）も確認しました。

問題は2点あります。
- C・ヴァイパーのハイジャンプ攻撃の J=49 と、その踏み切りは実測で確かめられていません。データ上、49 には着地硬直3Fが含まれている疑いがあります。
- 完了報告の段 (ii) が、`rules-work-map` §2.2 の形（`make test-go-debug`・常設の検査の全数）を満たしていません。

もう1つ、レビューの最中に作業ツリーで `docs/progress/progress-log.md` が変わりました。私の操作ではありません（制約事項に記載）。

## 設計準拠性レビュー結果

| 項目 | 評価 | 所見 |
|---|---|---|
| (1) T=J−d（d=0）・Σ繋ぎ=KA+1−J+d・J はデータから読む | ○ | `jump_attack.go` の `jumpAttackTarget` が `src.Total − 0` を Startup、Active を 1 にしている。前ジャンプは `jump_forward`（system）、`high_jumping_*` は `high_jump`（unique）から読み、定数にしていない。リュウの KA 60 で S=61・N=1・Σ18 になることをテストで固定している。△寄りの理由は高-1（ハイジャンプの J の妥当性が確かめられていない） |
| (2) 踏み切り＋発生>T の技を外す（既定4・zangief/lily 5） | ◎ | 条件 `takeoff + startup > hit` は「押すフレーム T−発生+1 ≥ 踏み切り+1」と同じ意味で正しい。境目（39 は入り 40 は外れ・踏み切り5）とキャラ別の通し（`TestService_JumpAttackTakeoffByCharacter`）がある。`lily` は migrations の character code に実在する |
| (3) 汚連携では自動列挙・名指しとも出ない／垂直ジャンプ専用技は出ない | ◎ | `collectTargets` で名指しの判定より前に外している。`neutral_` の判定は `isJumpAttack` で囲んでいるので、Ingrid の `solar_burst_*_neutral_od` は巻き込まれない。CSV の該当7行（blanka・c_viper×2・chun_li・e_honda・juri・ken）と数が合う。破壊確認 (2) が赤になる fixture 直し（`8714a7e`）も妥当 |
| (4) 地上の技・安全飛び・API・データ不変 | ◎ | `git diff --stat 271683e` に migrations・character_data・docs/design・go.mod・web/package.json・followup-backlog は無い。`suggestFillerOnly` は無改修。地上の技は `GroundUnchanged` で固定。DTO の形も不変（`TargetActive` はデータの持続のまま） |
| (5) 告知5言語 | ○ | 5言語とも、画面のモード名を含むこと・旧い言い回しを含まないことを Vitest で固定している。訳の趣旨も揃っている。golden の差は告知の行だけ（自分で `grep -cv` を回して 0 を確認） |
| (6) 前ジャンプを表記用親として積む副作用 | ○ | `part.first=launch` で、`jump_forward` は `ChainCancelTotal` を持たないため、繋ぎとの連打キャンセル判定には掛からない（正しい）。dedupe・refine（BlockSafe は `targetJump` で通す）は問題なし。接近の印が立つことは設計伝達レポート §1-3 に明記してある（質問2）。recipeHash の記述に不正確さあり（低-1） |
| (7) 失効した記述 | ○ | Go の godoc（`isJumpAttack`・LIMITATION-NOTICE (b)・費用規則 分類1・repository・model）は直してある。軽い残り（handler の `target_move_id` 注記）は低-2 |
| チェックリスト §2: 破壊確認・戻した後の status | ◎ | 2本とも出力と戻した後の `git status --short` がある |
| チェックリスト §2: 段 (ii) | △ | 中-1 |
| チェックリスト §2: 開発者の手動確認（§7.1-4） | △ | (a)〜(c) とも「未実施（開発者の手番）」。DoD の完了は開発者の確認待ち |
| チェックリスト §2: Plan の承認の引用 | ◎ | §1.1 に逐語で引いている |
| チェックリスト §2: progress-log の索引行 | 不明 | HEAD のコミットには無い。Phase D の手番と思われる。下の制約事項のとおり、作業ツリーにはレビュー中に未コミットの追記が現れた |

## 設計準拠性以外の指摘事項

- `E-225`（新規ファイルに deletions が付いていないか）は該当なし。新規5ファイル（jump_attack.go・service_m6902_test.go・E2E spec・Vitest・報告2本）はどれも挿入だけ。golden の 223 行の deletions は告知の置き換えで、想定どおり。
- 規約面（エラーの wrap・godoc・定数化・import 順）は問題なし。`check-import-order`・`check-ui-japanese-literals`・`check-code-doc-refs`・`check-enum-sync` は自分で回して緑。
- Stop フックの結果 `tmp/stop-checks-result.md` は HEAD `271683e`（着手基点）のもので、レビュー対象の HEAD `d77a8d0` と合いません。完了報告にも貼られていません。
- 完了報告 §1 は「確かめた出力は §9」と書いていますが、§9 は Phase C の空欄です。データ不変の証跡はまだ報告上にありません（低-3）。

## 推奨修正（優先度別）

- **高（M69完了前に修正必須）**
  - **高-1: ハイジャンプ攻撃の J=49 と、その踏み切りが確かめられていない。データ上は J=49 が3F遅い疑いがある。**
    - 前ジャンプでは「ジャンプ攻撃の total 46 ＝ J 43 ＋ 着地硬直 3」が成り立ちます（ヴァイパーの `jumping_*` も total 46）。
    - ハイジャンプでは `high_jumping_*` の total 49 と `high_jump` の total 49 が等しい（`character_data/c_viper.csv`）。同じ型なら、ハイジャンプの空中の全体は 46 で、49 は着地硬直込みの値の可能性があります。
    - その場合、今の式は着地後に当てる行（実機で出せない行）を出します。
    - 開発者の ②「全キャラあっている」と ③ の実測は前ジャンプについてのものです。Q2 で high_jump 49 を J にすることは承認されましたが、承認は ④（着地硬直 3F）を聞く前でした。ハイジャンプの踏み切り（4 と仮定）も測っていません。
    - ⇒ 開発者に問うてください（ハイジャンプ攻撃の当たるフレームと踏み切りを実測する ／ 測るまで `high_jumping_*` を重ねる候補から外す ／ 49 のまま進める）。決定3「中途半端な値を利用者に見せない」に関わるため、高に置きます。
- **中（M70着手と並行可）**
  - **中-1: 段 (ii) が `rules-work-map` §2.2 の形を満たしていない。**
    - Go は `go test -count=1 ./...` で、§2.2 の `make test-go-debug`（`-tags=debug` の上位集合）ではありません。
    - 常設の検査の全数（`check-artifact-integrity.sh` を1本目に、`rules-machine-checks.md` の表の全数）が §8.3 にありません。段 (i) の4本だけです。
    - 結果は表の要約で、指示書 §7.2 が求める「出力を逐語で貼る」になっていません。
    - ⇒ 取り込みの後の段 (ii) で、この3点を揃えて貼り直してください。
- **低（将来対応）**
  - **低-1: 設計伝達レポート §1-3 の記述が不正確。** 「M54-04 の形で採用済みのセットプレイは、recipeHash が違うため採用済みの印が付かない」と書いていますが、`markAlreadyAdopted` は `withoutParentsHash`（RoleParent を除いた並び）でも突き合わせます。そのため繋ぎが一致すれば印は付きます。実際には Σ繋ぎが大きく違う（例 KA60 で 18 と約48〜57）ので、ほぼ付かないだけです。CHANGE の原稿に写されるため、「親を除いた並びでも突き合わせるが、繋ぎの合計が違うため実際にはほぼ一致しない（一致したときは当て方の違う旧い行でも印が付く）」と直すことを勧めます。作業ツリーに現れた progress-log の追記にも同じ文があります。
  - **低-2:** `internal/api/setplay/handler.go` の `target_move_id`「指定時はその技のみを target とする」と、`collectTargets` 内の「ただし system は常に対象外」には、汚連携のジャンプ攻撃と垂直ジャンプの技が名指しでも0件になる例外が書かれていません。誤りではなく不足ですが、一言足しておくと失効しにくくなります。
  - **低-3:** 完了報告 §1 から §9（未記入）への参照。Phase C で `git diff --stat` を貼れば解消します。
  - **低-4:** `jumpTakeoffByCharacter` のキー（`zangief`・`lily`）と `highJumpCode` には、`TestCanary_ApproachMovesExistInSeed` のような実 DB の照合がありません。code が変わると、静かに既定値（ハイジャンプなら候補なし）に落ちます。
  - **不明:** `high_jumping_*` は CSV で `is_derived=true`・`startup_basis=standalone` のため、`collectTargets` の「非 through の is_derived 除外」で自動列挙に入りません（名指しのときだけ出ます）。M54-04 から引き継いだ挙動で本サブの変更ではありませんが、設計伝達レポートの数の例（ヴァイパー Σ12）が自動列挙で出るように読めます。意図どおりかは判断できません。

**質問**
1. 繋ぎだけ（安全飛び）モードは Σ=KA−43 で前ジャンプを置くので、ジャンプ攻撃は絶対フレーム KA（起き上がりの 1F 前）に当たる計算になります。本サブの重ねるモードは KA+1 に当てます。完了報告は「真の安全飛び 17 より 1F 多い」と書き、開発者も d0 を承認していますが、2つのモードの「起き上がりのフレーム」のとり方が 1F ずれている点は、設計卓が CHANGE で明記すべきではないでしょうか。
2. 前ジャンプを積んだ結果、「接近を含む提案だけ」で前ジャンプの行がすべて残るようになりました。これは画面の挙動の変化で、Q3 の回答から自然に従う結果ではありますが、開発者が明示的に答えた項目ではありません。

## 良かった点

- 差し替えの口を Target を作る1か所に絞り、エンジンに手を入れずに済ませています（設計案 (a)/(b) の比較も報告にある）。
- 撤退条件 §9.3-2 で正しく止まり、実測で d と踏み切りを決めています。開発者の推し（d=1）を実測の読み取りで 0 に改めた根拠（39+3+1+3=46）が報告とコードの godoc の両方にあります。
- 破壊確認の1回目が緑のままだったことに気づき、fixture を直して赤を確かめ、教訓として §7 に残しています。
- テストが「在る条件／無い条件」の対で書かれ、前ジャンプが無いキャラでは定数で補わないことまで固定しています。
- 告知の Vitest は、画面のモード名をロケールから引いて照合しています。言語ごとの名前のずれを機械で捕まえられます。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要（とくに高-1 のハイジャンプと、§7.1-4 の手動確認）。
- 自分で回したもの（コマンドと EXIT=）。
  - `go test -count=1 ./internal/service/setplay/... ./internal/api/setplay/... ./internal/repository/setplay/...` → EXIT=0（FAIL 0）
  - `go vet ./internal/service/setplay/` → EXIT=0
  - `go test -count=1 ./internal/infra/migration/...` → EXIT=0
  - `pnpm exec vitest run src/features/setplay/limitationsJumpAttack.test.ts src/features/setplay/components` → EXIT=0（4 files / 151 tests passed）
  - `bash scripts/check-artifact-integrity.sh` → EXIT=0
  - `check-import-order.sh` → EXIT=0、`check-ui-japanese-literals.sh` → EXIT=0、`check-code-doc-refs.sh` → EXIT=0
  - `check-enum-sync.sh` → ベースラインどおり
  - `check-md-emphasis.sh`（完了報告・設計伝達レポート）→ EXIT=0
  - E2E と Go の全数は回していません。
- **作業ツリーの変化（私の操作ではない）**
  - レビュー開始時の `git status --short` は空でした（HEAD `d77a8d039b6f743f3cb7dcfb3c3a27de1ba4644d`）。
  - レビューの途中で `docs/progress/progress-log.md` に、M69-02 の索引の追記6行が未コミットで現れました。mtime は 2026-12-19 11:15:35 UTC で、Vitest を回していた時間帯です。
  - 私が打ったのは上のテスト・検査と読み取り系の git/grep/sed だけで、この文面を書く手段はありません。呼び手側か別のセッションの書き込みと思われます。
  - 呼び手の指紋比較でこの差が出たら、出どころを確かめてください。
- 関係するファイル
  - internal/service/setplay/jump_attack.go
  - internal/service/setplay/service.go
  - internal/service/setplay/suggest_for_combo.go
  - internal/service/setplay/service_m6902_test.go
  - character_data/c_viper.csv
  - docs/progress/M69-02-completion-report.md
  - docs/handover/design-reports/20261219-m69-02-design-exceptions.md
  - internal/api/setplay/handler.go

> **呼び手の注記（指紋の比較）**: レビューの前後で HEAD は `d77a8d0` のまま。作業ツリーの差は `docs/progress/progress-log.md` の 6 行の追記だけで、これは製造（呼び手）がレビュー中に Stop フック（`check-progress-log-index.sh` が赤）に応えて足したものである。レビュアーの書き込みではない。

## 取り込み結果（自動トリアージ）

| # | 指摘 | 判断 | 対応 |
|---|---|---|---|
| 高-1 | ハイジャンプ攻撃の J=49 ・踏み切りが未実測（49 は着地硬直込みの疑い） | **採用** | 一度は測るまで `high_jumping_*` を出さない形にし（`37e5ac8`）、開発者が実測した（ハイジャンプは全体 49 が着地硬直 3 込み・当たるのは 46F 目・踏み切り 7）。⇒ J ＝ `high_jump.total` − 3 ・踏み切り 7 で取り込んだ（`0077904`）。破壊確認（着地硬直を引かない ／ 踏み切りを 4 にする で赤）あり。完了報告 §11 ・設計伝達レポート §4-5 |
| 中-1 | 段 (ii) の形（`make test-go-debug` ・常設の検査の全数 ・逐語） | **採用** | 取り込みの後に `make test-go-debug` ・`pnpm test` ・`make e2e` と常設の検査 27 本（`check-artifact-integrity.sh` を 1 本目）を回し、出力の要所を逐語で完了報告 §8.4 に貼った |
| 低-1 | recipeHash の記述が不正確（`withoutParentsHash` でも突き合わせる） | **採用** | 設計伝達レポート §1-3 と progress-log の索引行を「親を除いた並びでも突き合わせるが、繋ぎの合計が違うためほぼ一致しない」へ直した |
| 低-2 | handler の `target_move_id` ・`collectTargets` の名指しの注記 | **採用** | 両方に例外（汚連携のジャンプ攻撃 ・垂直ジャンプの技は名指しでも 0 件）を足した |
| 低-3 | 完了報告 §9 が空 | **採用** | `git diff --stat 271683e` と不変の証跡を貼った |
| 低-4 | 踏み切りのキャラの code の実 DB 照合が無い | **採用** | `TestCanary_JumpTakeoffCharactersExistInSeed` を足した（対照つき・破壊確認あり）。ハイジャンプ（`c_viper` の `highJumpCode`）が seed に在ることも同じテストで見る |
| 不明 | `high_jumping_*` は is_derived で自動列挙に入らない | **記録** | 設計伝達レポート §1-4 に書いた。挙動は本サブの前と同じ（名指しのときだけ出る） |
| 質問1 | 安全飛び（KA に当たる）と重ねる（KA＋1）の 1F の差 | **記録** | 設計伝達レポート §1-4 ・§6 に、CHANGE で明記する項目として書いた |
| 質問2 | 「接近を含む提案だけ」でジャンプ攻撃の行がすべて残る | **記録** | 設計伝達レポート §1-3 に、画面の挙動の変化として書いた。開発者に確認し「このままでよい」（2026-12-19）。完了報告 §11 |

- 再レビュー: 回していない（往復 0 回。上限 2 回）。取り込みは指摘の文面どおりの狭い直しで、破壊確認と段 (ii) の全数で確かめた。
