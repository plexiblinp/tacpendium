# 改善レーン 束 13 完了報告（ゴミ箱から戻したときの孤児のキー ・公開スナップショットの検査の陰性対照 ・E2E のヘルパの残り）

| 項目 | 内容 |
|------|------|
| 作業 ID | `20261129-improvement-lane-bundle-13`（裁定 `D-1405`） |
| 投入プロンプト | `docs/handover/session-prompts/20261129-improvement-lane-bundle-13.md` |
| ブランチ | `claude/improvement-lane-bundle-13-f11eqq`（起点 `bbbd107`＝main。`git status -sb` が `## claude/improvement-lane-bundle-13-f11eqq` で始まったため switch しなかった） |
| 追跡 | followup `trash-recipe-cache-orphan-keys` ・`public-snapshot-check-integration-control` ・`e2e-create-combo-format-only-diff` |
| 前提の確認 | `grep -n 'D-1405' docs/process/parallel-board.md` → 2 行（`:149` ・`:576`＝設計卓のブランチは main にある）／ `check-artifact-integrity.sh` → 違反なし |
| 実行環境 | クラウドの container。Chromium（Playwright 同梱） |

---

## 0. Plan の承認（引用）

Plan Mode で (a) #1 の確かめ方（孤児のキーを作る手順 ・戻した後に見るもの）／ (b) #2 の陰性対照の形 ／ (c) #3 の置き換えの範囲 を示し、**開発者が承認した**（ExitPlanMode の承認・2026-11-29。文言なし）。計画の写し＝本報告 §2〜§4。

**計画から変えたところ**＝なし。

- 補足: 作業の途中でセッションの worker が再起動し、最初の ExitPlanMode が承認の前に plan mode の外で呼ばれて失敗した。承認を得ないまま進めず、plan mode に入り直して同じ計画で ExitPlanMode を呼び、承認を得てから実装した。

---

## 1. 一覧

| # | 結果 | commit |
|---|---|---|
| 1 | **害なし**。ゴミ箱の行はそもそもキーを持たない（論理削除で `recipe_cache` が NULL）・戻すと今あるプリセットから丸ごと作り直す ・読み出しはキーで引くだけ。テスト 3 本（サブ 2）で固定した | `1a4b6a5` ＋ レビュー取り込み `510554a` |
| 2 | 2 本の `--self-test` に「本体を引数なしで回す」陽性（SKIP で緑）・陰性（DENY の当たるファイルを 1 つ足す＝赤）を各 1 本 | `265b52a` ＋ `510554a` |
| 3 | m37-03 の `createCombo` を共通の `postCombo` へ。`make e2e-only P=m37-03` 1 passed | `6b63638` |

---

## 2. #1 ゴミ箱から戻したときの孤児のキー（`trash-recipe-cache-orphan-keys`）

### 2.1 結論＝害なし（根拠はコード ・テストの両方）

| 段 | 事実（コード） | 固定したテスト |
|---|---|---|
| (1) ゴミ箱の行はキーを持たない | `deleted_at` を立てるアプリの経路は 3 つだけ（grep で全数）で、どれも同じ tx で `recipe_cache` を NULL にする＝コンボ `service.Delete`（`internal/service/combo/service.go:638` → `notation.DeleteComboCache`）・キー変更の旧行（`update_with_key_change.go:352`）・セットプレイ `DeleteSetup`（`internal/service/setup/service.go:674` → `DeleteSetupCache`）。**⇒ プリセット ・利用者を消すときに `DeletePresetCache` がゴミ箱の行を見なくても、落とすべきキーがそこに無い** | `…_DeleteThenRestore_NoOrphanAndDisplayIntact` の「ゴミ箱の行の `recipe_cache` は NULL」 |
| (2) 戻すと丸ごと作り直す | 復元は `RecomputeComboCache`（`service.go:679`）／ `RecomputeSetupCache`（`setup/restore.go:85`）を呼び、どちらも `ListAllPresets` から**新しい map** を作って上書きする（マージしない） | 同テストの「戻した行のキー＝今あるプリセットの id 集合」／ `…_PlantedInTrashRow_DroppedOnRestore`（古い DB 等でゴミ箱の行に孤児のキーが在っても戻した時点で消える） |
| (3) 読み出しはキーで引くだけ | `model.ExtractDefaultRecipe`（既定のプリセットのキー。一覧 ・詳細 ・セットプレイ一覧 ・確定反撃系）／ `ResolveComboRecipe`（先にプリセットの実在を確かめる＝消えた id は `ErrPresetNotFound`）。`RecipeCache` は `json:"-"`＝API に出ない。ゴミ箱の詳細は `resolveRecipeWithoutCache`（ステップから作る）。書き出し（`comboio`）は cache を読まない | `…_PlantedInLiveRow_IgnoredOnRead`（生きた行に孤児のキーを植えても一覧 ・詳細 ・表記の解決は正しい文字列 ／ 実在しない id は `ErrPresetNotFound`） |

**次の保存 ・キャッシュの作り直しで消えるか**:

- 保存の作り直し（`RecomputeComboCache` ／ `RecomputeSetupCache`＝作成 ・キー変更 ・復元が呼ぶ）→ **消える**（テストで固定）。
- 1 本のプリセットの作り直し（`POST /api/presets/:id/recipe-cache/rebuild`＝`RecomputePresetCache`）→ **消えない**（そのキーだけを書き、他のキーは残すマージ）。読み出しで無視されるので害はない。テストには「観測」として固定し、作り直しが全キーを掃除するように変わったら直してよいとコメントした。

**表示への影響（画面ごと）**: 一覧 ・詳細 ・ゴミ箱の一覧 ・ゴミ箱の詳細 ・書き出しのどれにも出ない（上の (1)〜(3)）。

### 2.2 テスト

`internal/service/combo/trash_orphan_preset_key_test.go`（新規 ・package `combo_test`）。`dbtest.Setup` の使い捨ての DB に、既存の `newSvcWithSetups` と同じ配線で combo ・setup ・preset のサービスを組んだ。

| テスト | 場面 |
|---|---|
| `TestTrashOrphanPresetKey_DeleteThenRestore_NoOrphanAndDisplayIntact` | カスタムプリセットを作る → コンボ ＋ セットプレイを作る（両方にキーが在ることを確かめる）→ ゴミ箱へ → プリセットを消す → 戻す。消し方は 2 通り（サブテスト）＝**プリセットの削除**（`presetsvc.Delete`）／ **利用者の削除と同じ部品の並び**（同一 tx で `DeletePresetCache` → `DeleteAliasesByPresetTx` → `DeletePresetTx`） |
| `TestTrashOrphanPresetKey_PlantedInTrashRow_DroppedOnRestore` | ゴミ箱の行へ孤児のキー（`999999`）と古い表記を直に書く → 戻す |
| `TestTrashOrphanPresetKey_PlantedInLiveRow_IgnoredOnRead` | 生きた行へ孤児のキーを直に書く → 読み出し ／ プリセット 1 本の作り直し ／ 保存の作り直し |

**★利用者の削除（`M61-01`）の本体は本束の時点で main に無い**。コードは `origin/claude/practical-johnson-prann3` の `internal/service/user/delete.go` にある（読み取りだけで確かめた）。本体はカスタムプリセットごとに `DeletePresetCache` → `DeleteAliasesByPresetTx` → `DeletePresetTx` を同じ tx で回すので、テストではこの並びを部品で組んで代えた。並びが本体と一致することはレビューも確かめた。M61-01 が main に入ったら本物の `user.Delete` で 1 本足す（§7 の原稿 2）。

### 2.3 `docs/process/` への記述

足していない。根拠は本報告 §2.1 とテストのコメントに置いた（新しいファイルを作らない＝`AGENTS.md` §10.Y）。

---

## 3. #2 公開スナップショットの検査の陰性対照（`public-snapshot-check-integration-control`）

### 3.1 作り

`scripts/check-doc-refs.sh` ・`scripts/check-third-party-attribution.sh` の `self_test` に各 2 本。

- 一時ディレクトリに小さな git の木を作る（`git init` ＋ `add` ＋ `-c user.name=t … commit`）。そこへ**本物の** `check-public-snapshot.sh` ・`public-snapshot-manifest.txt` ・本体のスクリプトを `scripts/` に写す。
  - doc-refs の木＝`CLAUDE.md`（`docs/seed-data/README.md` を指す）・`AGENTS.md` ・空の `.claude/commands/`。
  - TPA の木＝本体の `REQUIRED_PROVENANCE_PATHS` ・`NOTICE_COUNT_RULES`（本物）を満たす最小の形（`web/src/components/ui/button.tsx` ・`web/src/lib/utils.ts` ・既定と来歴と `docs/seed-data/**` の LicenseRef を持つ `REUSE.toml` ・`NOTICE` ・`LICENSES/`）。`docs/seed-data/` だけを置かない（公開スナップショットと同じ）。
- **陽性（SKIP）**＝その木で `bash scripts/<本体>`（引数なし）→ exit 0。`SKIP` の行と件数の行（doc-refs＝`DENY の範囲: 1 件` ／ TPA＝R3 ・R8 の `SKIP` と `DENY の範囲: 2 件`）まで照合する。
- **陰性（赤）**＝同じ木に別の DENY の範囲のファイル（`.devcontainer/devcontainer.json`）を 1 つ足して commit → 公開の形と読まれない。doc-refs は `NG  CLAUDE.md → docs/seed-data/README.md (存在しない)` で exit 1、TPA は R3 で exit 1。どちらも「`SKIP` の行が 1 行も無いこと」まで見る。
  - `docs/seed-data/` にファイルを足すと、TPA は R3 ・R8 が当たって正しく緑になる。赤を見るには別の DENY の範囲で足す必要がある。

### 3.2 `check-artifact-integrity.sh` との語

`check-artifact-integrity.sh` は `--self-test` の出力に `自己検査: 合格` があるかを見ている（`SELFTEST_MARKER`）。2 本とも結びの語は変えていない⇒同検査は EXIT=0。

### 3.3 自己検査の出力（`check-doc-refs.sh --self-test` の足した 2 行）

```
OK  陽性対照(本体を引数なし・公開の形の木) → SKIP 1 件で緑
OK  陰性対照(同じ木に DENY の当たるファイルを 1 つ足す) → SKIP にせず赤
自己検査: 合格(陽性は赤・陰性は緑)
```

`check-third-party-attribution.sh --self-test`:

```
OK  陽性対照(本体を引数なし・公開の形の木) → SKIP 2 件(R3 ・R8)で緑
OK  陰性対照(同じ木に DENY の当たるファイルを 1 つ足す) → SKIP にせず赤(R3)
自己検査: 合格(陽性は赤・陰性は緑。★陽性はどの規則が鳴ったかまで照合した)
```

---

## 4. #3 m37-03 の `createCombo`（`e2e-create-combo-format-only-diff`）

`web/e2e/m37-03-list-and-trash.spec.ts` から spec ローカルの `createCombo` を消し、`import { postCombo } from "./support/combo-api";` を足して、呼び出し 2 か所を `postCombo` へ替えた。

- 本体 ・エラー文（`コンボ作成に失敗: ${res.status()} ${await res.text()}`）・expect ・送る JSON ・戻り値は同一で、違うのは書式（末尾のカンマ ・改行）だけ。
- `APIRequestContext` は `ryu` がまだ使うので残した。`support/combo-api.ts` は触っていない。
- 確かめ:
  - `make e2e-only P=m37-03` → **1 passed**（32.2s）。全数の `make e2e` でも m37-03 は緑。
  - `pnpm typecheck:e2e` EXIT=0 ／ `pnpm lint` EXIT=0 ／ `check-import-order.sh` 違反なし。
- **並列の注意**: `M64-01` と m37-03 で重なりうる（D-1405）。後にマージする側が数え直す。

---

## 5. テスト

### 5.1 基準値（編集の前に取り終えた＝`E-934`）

| 検査 | 結果 |
|---|---|
| `go test -count=1 ./...` | ok 72 ・EXIT=0 |
| `go test -count=1 -tags=debug ./...` | ok 73 ・EXIT=0 |
| `cd web && pnpm test --run` | 335 files ・**4904 passed** ・EXIT=0（171.9s） |
| `pnpm typecheck:e2e` | EXIT=0 |
| `check-*.sh` 全数（28 本。`check-artifact-integrity` を最初に） | EXIT=0。ただし `check-release-archive` ・`check-release-extraneous` ・`check-release-version` だけ EXIT=2＝`dist/release` が無い（リリースの成果物が前提。束 12 と同じ） |
| 自己検査（doc-refs ・third-party-attribution ・public-snapshot） | 3 本とも EXIT=0 |
| `make e2e`（単独） | **651 passed ・1 failed**（`m56-05-inline-edit-compact.spec.ts:198` 幅 1280＝既知。followup `m56-05-width-1280-overflow-40px`）・14.8m |

### 5.2 段 (ii)（編集の後。直列で回し、`make e2e` は最後に単独）

| 検査 | 結果 |
|---|---|
| `go test -count=1 ./...` ／ `-tags=debug` | ok 72 ／ ok 73 ・EXIT=0 |
| `cd web && pnpm test --run` | **4904 passed** ・EXIT=0 |
| `pnpm typecheck:e2e` | EXIT=0 |
| `check-*.sh` 全数（`check-artifact-integrity` を最初に。HEAD `510554a` で） | EXIT=0（`check-release-*` 3 本は基準値と同じく EXIT=2＝`dist/release` なし） |
| 自己検査（doc-refs ・third-party-attribution ・public-snapshot） | 3 本とも EXIT=0 |
| `make e2e-only P=m37-03` | 1 passed |
| `make e2e`（単独） | **651 passed ・1 failed**（基準値と同じ `m56-05-inline-edit-compact.spec.ts:198`。ほかの赤 ・flaky なし）・14.6m |

レビューの取り込み（`510554a`＝コメントだけ）の後に回し直したもの:

- `go test -count=1 -run TestTrashOrphanPresetKey ./internal/service/combo/` → ok
- `check-third-party-attribution.sh --self-test` → 合格
- `check-*.sh` 全数と自己検査 3 本（上の表）

段 (ii) の Go の全数はコメントを足す前の `6b63638` で回したもの。コメントだけの差分なので、全数は回し直していない。

### 5.3 破壊確認（すべて戻した）

**(1) #1**＝外す所が prod（論理削除で NULL にする ・復元で上書きする）にあるので、テストの中の偽物で代えた。`go test -overlay` で、combo サービスに偽の notation（`DeleteComboCache` は何もしない ／ `RecomputeComboCache` は既存の map へマージする）を渡した版を一時的に差し込んだ（リポジトリのファイルは書き換えていない）。

```
--- FAIL: TestTrashOrphanPresetKey_DeleteThenRestore_NoOrphanAndDisplayIntact/プリセットの削除
    ゴミ箱のコンボの recipe_cache = "{\"1\":…,\"3\":…,\"5\":…,\"6\":…}", want NULL
    combos(id=1) の recipe_cache のキー = [1 3 5 6], want 今あるプリセット [1 3 5]
    combos(id=1) の recipe_cache に消えたキー 6 が残っている
--- FAIL: …/利用者の削除と同じ部品の並び（同じ 3 行）
--- FAIL: TestTrashOrphanPresetKey_PlantedInTrashRow_DroppedOnRestore
    combos(id=1) の recipe_cache のキー = [1 3 5 999999], want 今あるプリセット [1 3 5]
FAIL
```

**(2) #2**＝本体で「公開の形と判定した」ときの代入（`SNAPSHOT=1` ／ `TPA_SNAPSHOT=1`）を一時的に `0` へ。

```
--- doc-refs
NG  本体を引数なしで回しても公開の形の SKIP にならなかった(rc=1)
自己検査: 不合格                         rc=1
--- tpa
NG  本体を引数なしで回しても公開の形の SKIP にならなかった(rc=1)
自己検査: 不合格                         rc=1
```

- 部品を直接見る既存の対照（`is_snapshot_denied` ・`TPA_SNAPSHOT` を直接渡す s1 ・s2）は緑のまま。赤になったのは足した陽性だけである。
- **対照**: 本束の前の 2 本（`git show HEAD:scripts/…`）に同じ壊し方をすると、自己検査は**2 本とも「合格」のまま**だった。本束で埋めた穴がこれである。

戻した後の `git status --short`:

```
(1)（空）                                   ← overlay は scratchpad にだけ置いた
(2) M scripts/check-doc-refs.sh
    M scripts/check-third-party-attribution.sh   ← 本束の編集だけ（未 commit の時点）。git diff --stat は +38 ／ +68 の追加だけ
```

---

## 6. `git diff --stat bbbd107..HEAD`

本報告 ・progress-log を除く:

```
 .../20261129-improvement-lane-bundle-13-review.md  | 127 ++++++
 .../service/combo/trash_orphan_preset_key_test.go  | 446 +++++++++++++++++++++
 scripts/check-doc-refs.sh                          |  38 ++
 scripts/check-third-party-attribution.sh           |  72 ++++
 web/e2e/m37-03-list-and-trash.spec.ts              |  17 +-
 5 files changed, 686 insertions(+), 14 deletions(-)
```

- 触らない範囲は 0 行（`git diff --stat bbbd107..HEAD -- <それら>` が空）。範囲＝`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・playbook ・`web/src` ・`migrations/` ・`.github/` ・`.claude/` ・`go.mod` ・`web/package.json` ・`cmd/`。
- `internal/` で変わったのはテスト 1 本（新規 ・446 行の追加）だけ。

---

## 7. 申し送り（followup の原稿。設計卓が畳む）

| 原稿 | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| 1 `trash-recipe-cache-orphan-keys`（**閉じる案**）＋ `DES-002` §8 の書き方 | 本報告 §2 ／ レビュー 高-1 | 害は無い（§2.1。テストで固定）。ただし **`DES-002` §8（`02-architecture.md:1539`）の「ゴミ箱の行のキーは残る」と followup の前提文は実態と違う**——論理削除の時点で `recipe_cache` は NULL になるので、ゴミ箱の行に残るキーは無い（「ゴミ箱の行は触らない」は正しい）。設計書は製造が直せない | 設計卓が §8 の 1 文を「ゴミ箱の行は論理削除の時点で `recipe_cache` が NULL のため、落とすキーが無い（戻すと今あるプリセットから作り直す）」の趣旨へ直すか判断する。followup は閉じてよい | 2026-11-29 ・**解消（害なし）**／ 設計書の文言は設計卓の判断待ち |
| 2 `trash-orphan-key-test-real-user-delete`（新規・低） | 本報告 §2.2 | 利用者の削除の本体（`M61-01`）が本束の時点で main に無く、テストは同じ部品の並びで代えた | M61-01 が main に入ったら、`TestTrashOrphanPresetKey_DeleteThenRestore_…` に本物の `user.Delete` のサブテストを 1 本足す | 2026-11-29 ・未着手・低 |
| 3 `delete-preset-cache-godoc-says-all-rows`（新規・低 ・前からある） | レビュー 高-2 | `internal/service/notation/service.go:43` の godoc が「全コンボ・全セットプレイ」と言うが、実装は有効な行だけを見る。prod は本束の触れる範囲の外 | 次に notation を触るサブで godoc を「有効な行（ゴミ箱の行は論理削除で NULL のため対象外）」へ直す | 2026-11-29 ・未着手・低 |
| 4 `resolve-setup-recipe-no-preset-check`（新規・低） | レビュー 中-3 | `ResolveSetupRecipe`（`setup_resolver.go:31`）は `ResolveComboRecipe` と違い、先にプリセットの実在を確かめない（実在しない id を渡すとキャッシュの文字列を返しうる）。**prod の呼び出し元は 0 件**（grep）＝今は実害なし | セットプレイの表記を id で引く API を足すサブで、コンボ側と同じ実在の確認を入れる（または同時に本関数を消す） | 2026-11-29 ・観測だけ・低 |
| 5 `tpa-selftest-tree-bound-to-real-constants`（新規・低） | レビュー 低-6 | TPA の結合用の木は本物の `REQUIRED_PROVENANCE_PATHS` ・`NOTICE_COUNT_RULES` を満たす形で手で作った。定数を変えると自己検査が無関係な理由で赤になる（厳しい側へ倒れる。コメント済み） | 定数を変えるときに木も直す。頻繁に揺れるなら木を定数から作る形を検討する | 2026-11-29 ・観測だけ・低 |
| 6 `e2e-create-combo-format-only-diff`（**閉じる**） | 本報告 §4 | — | — | 2026-11-29 ・**解消** |
| 7 `public-snapshot-check-integration-control`（**閉じる**） | 本報告 §3 | — | — | 2026-11-29 ・**解消** |

---

## 8. レビュー

独立したレビュー（エージェント `tacpendium-reviewer`。読み取りだけ）を 1 回通した。報告書は [20261129-improvement-lane-bundle-13-review.md](20261129-improvement-lane-bundle-13-review.md)（対象 `bbbd107..6b63638`）。**高 2 ・中 2 ・低 2**（＋ついでの 1）。

| 指摘 | 判断 | 直したこと |
|---|---|---|
| 高-1 `DES-002` §8 の「ゴミ箱の行のキーは残る」が実態と違う | 採用（原稿） | §7 の原稿 1。設計書は触っていない |
| 高-2 `DeletePresetCache` の godoc が実装と違う（前からある） | 採用（原稿） | §7 の原稿 3。prod は触っていない |
| 中-3 `ResolveSetupRecipe` がプリセットの実在を確かめない | 採用 | テストの冒頭コメント (3) に対象外の旨を書き添えた ／ §7 の原稿 4 |
| 中-4 完了の証跡が HEAD に無い（レビューの時点） | 採用 | 本報告 §5 ・progress-log の索引行 |
| 低-5 足した対照の陽性 ・陰性の語の向きが既存と逆 | 採用（注記） | 投入プロンプトの言い方（陽性＝SKIP）に合わせたまま、TPA の該当箇所に「既存の s1 と同じ場面を逆の語で指す」旨を 1 行足した。doc-refs は既存の対照も「陽性＝SKIP と判定」の向きなので揃っている |
| 低-6 TPA の木が本物の定数に縛られる | 採用（注記 ・原稿） | TPA のコメント ／ §7 の原稿 5 |
| ついで: 既存の `commit_all` ・`build` に `-c commit.gpgsign=false` が無い | 不採用（今は） | 判定はインデックス（`git ls-files`）を見るので commit が落ちても揺れない（レビューも「実害なし」）。既存の行を触る理由にしない |

---

*以上（2026-11-29）。*
