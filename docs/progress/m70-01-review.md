# M70-01 レビュー報告書

対象: `/home/user/combomgr` ・ブランチ `claude/serene-ritchie-tj0243` ・着手基点 `472ff44` ・対象 HEAD `0a8eba7`。作業ツリーはレビューの前後とも clean（`git status --porcelain` 0 行 ・HEAD 不変）。

## 総評

- 本番の振る舞いを保つ判断（`useTransitions={false}`）は正しい。7.18.8 の実装で、`false` のときだけ `startTransition` を通さないことを確かめた（`web/node_modules/react-router/dist/development/chunk-RDDDY3DX.mjs:7128-7134` ・`10607-10613`）。
- 差分は申告どおり機械的。import の行と JSX の行は前後が 1 対 1 で対応し、lock は react-router の系だけが動いている。追補 A も 5 か所が揃っている。
- 高の指摘は 3 件。製造が直せるのは高-1 だけで、高-2 ・高-3 は開発者の手番で残っている完了条件である。
- 高-1: `React.createElement(MemoryRouter, …)` で作るテスト 6 ファイルに `useTransitions: false` が無い。「テストにも全部付けた」というコードのコメントと完了報告の記述が事実と合わない。
- 中-1: 本番の 1 行（`main.tsx` の prop）を外しても赤になるテストが在ることは示されていない。

## 設計準拠性レビュー結果（項目別に ◎/○/△/×）

| 項目 | 評価 | 根拠 ・問題点 |
|---|---|---|
| ゲート (1) 版 ・`react-router-dom` が無い | ◎ | `web/package.json:43` が `"react-router": "^7.18.8"`。インストール済みは 7.18.8 ・MIT ・peer `react >=18`。`react-router-dom` の残りは `NOTICE:81` の経緯の行だけ |
| §4.2 import の一本化 | ◎ | `web/src` 117 ファイル（+211 −205）。import の 224 行は `-dom` を外すと前後が完全に一致。`web/e2e` は 0 件。`check-import-order.sh` EXIT=0 |
| §4.3 振る舞いを変えない（ゲート (2)） | ○ | 本番は `web/src/main.tsx:50` の 1 か所で v6 と同じ更新に固定。`router.tsx` はルートの定義が不変。`*.golden.json` の差分 0。ただし高-1 ・中-1 |
| §4.4 容認の表（ゲート (3)） | ◎ | TSV から 4 行が外れ、残りは `GHSA-6jcc-5g8w-32mx` の 1 行。`SECURITY.md` の 2 行 ・`rules-dependency-policy.md:129` ・`NOTICE:81` が合っている。PR の `security-vuln.yml` は未（高-3） |
| §4.5 破壊確認 | ○ | (1)(2) とも出力と、戻した後の `git status --short` が空である旨が在る（完了報告 §5.3）。低-4 |
| §5 ・§7.2 段 (ii) | ○ | Go debug ・Vitest ・E2E ・lint ・typecheck:e2e ・build に `EXIT=` と件数が在る。基準値は編集の前。常設の検査だけ集計の書き方（中-3） |
| §7.1-4 開発者の手動確認 | × | 完了報告 §6 が (a)〜(d) とも「未」（高-2） |
| ゲート (4) React 19 ・8 系 ・データルータ ・他の依存 | ◎ | lock で動いたのは `react-router` 7.18.8 ・`cookie` 1.1.1 ・`set-cookie-parser` 2.7.3 の追加と、`react-router-dom` ・`react-router` 6.30.6 ・`@remix-run/router` の削除だけ。`createBrowserRouter` ・`RouterProvider` は不使用 |
| ゲート (5) 追補 A | ○ | `go.mod` は toolchain 行の 1 行だけ。`go.sum` 不変。`.devcontainer` の 3 か所 ・`DEVELOPMENT.md:9` ・台帳 #2 が `1.26.12`。CI は `go-version-file: go.mod`。残る `1.26.11` は `AGENTS.md:39`（設計卓の手番 ・完了報告 §8 に申し送り済み）。PR の緑は未（高-3） |
| §9.1 推測で進めてはいけない事項 | ◎ | 触れていない |
| 変更しないもの（§2.2） | ◎ | `internal/` ・`migrations/` ・`docs/design/` ・`docs/handover/` ・`web/e2e/` ・`go.sum` ・`AGENTS.md` ・`.github/` の差分 0 |
| Plan の承認の引用（§7.5） | ◎ | 完了報告 §1 に逐語と決定 1〜6 |
| §7.4 ドキュメント | △ | progress-log の索引行と設計伝達レポートはまだ無い（Phase D の手番）。今は `check-progress-log-index.sh` が EXIT=1 |
| 新規ファイルの deletions（`E-225`） | ◎ | 新規は完了報告 1 つ（+423 −0）。ほかの 129 は既存ファイルの変更 |
| Stop フックの結果ファイル | — | 完了報告に貼られていない。手元の `tmp/stop-checks-result.md` は HEAD `472ff44`（着手基点）のもので、対象の HEAD の証跡ではない |

## 設計準拠性以外の指摘事項

- **高-1 の中身**: `useTransitions` を持たないルータが 6 か所ある。どれも `React.createElement` の形で、製造の数え方（行頭の JSX だけを見る grep）に入らない。
  - `/home/user/combomgr/web/src/features/mycombo/components/MyComboPage.test.tsx:24`
  - `/home/user/combomgr/web/src/features/combo/components/SetupTreeRow.test.tsx:40`
  - `/home/user/combomgr/web/src/features/setup/components/SetupAccordionItem.test.tsx:50`
  - `/home/user/combomgr/web/src/pages/ComboDetailPage.test.tsx:92-94`
  - `/home/user/combomgr/web/src/pages/SetupEditorPage.test.tsx:85-86`
  - `/home/user/combomgr/web/src/pages/SetupEditorPage.copy.test.tsx:100-101`
- この 6 ファイルは v7 の既定（`startTransition` で包む）で走っている。事実と合わない記述は次の 3 か所。
  - `/home/user/combomgr/web/src/main.tsx:49`「★テストの MemoryRouter ・BrowserRouter にも同じ指定を付けてある」
  - 完了報告 23 行目（決定 2「ルータの JSX の全部」「テストだけ v7 の既定にすると、本番と違う動きを検査することになる」）
  - 完了報告 90 行目 ・283 行目（「全部＝66 か所」「持たない行は 0」）。ルータを作る所の実数は 72 で、付いているのは 66。
- **中-1 の中身**: テストの 65 か所は本番の指定の写しであり、`main.tsx:50` から prop を外しても Vitest は緑のままである。
  - 「3 ページ目の最後の 1 件を消すと 2 ページ目へ」を見る E2E は無い。`m56-04-combo-list-pagination.spec.ts` はページ送りだけ、`m64-01-trash-pagination.spec.ts:123` は 2 ページの場合だけ。
  - v7 の既定での E2E 全数は「未実施」（完了報告 68 行目）。
  - `main.tsx:44-48` と完了報告 91 行目の「外すと本番で起きる」は、jsdom の 1 件からの推定である。実ブラウザでは観測していない。
- **中-2**: `docs/instructions/phase5/M52-overview.md:125`（golden の型 17「React Router の将来のフラグ等を `console.warn` の記録から除く」）が、完了報告 §8 の申し送りに無い。golden 2 本はもう除いていない（`ComboEditor.golden.test.tsx:1247-1249` ・`SetupEditorPage.golden.test.tsx:807-809`）。同書 §5.2 は「後の TS のサブはこれを写す」型の正本で、直すのは設計卓である。
- **中-3**: 段 (ii) の常設の検査は「22 本が `EXIT=0`、`check-doc-refs.sh` だけ `EXIT=1`」という集計だけで、23 本の名前が無い（完了報告 392 行目。基準値の 356 行目も同じ）。`rules-work-map.md` §2.4 はコマンドごとの `EXIT=` を求める。回し直しの結果を指す §9.2 はまだ無い。私の実行では `check-doc-refs.sh` は EXIT=0 だった。
- **不明**: 完了報告 §3.6 の stderr（`Not implemented: window.scrollTo`）が高-1 の 6 ファイルと関係するかは判断できない。事実として言えるのは、v7 の木で v6 と違う更新のしかたで走っているテストがこの 6 ファイルだけ、ということまで。
- **不明**: 6 か所へ `useTransitions: false` を足したときに Vitest が緑のままかは確かめていない（レビューは編集できない）。
- **範囲外（既出）**: `SECURITY.md` の `GHSA-rj75-hqrm-r3gf` の行は、TSV に対応する行が無いまま残っている。本サブの前からで、完了報告 §8 に申し送り済み。
- **コーディング規約 ・ライセンス ・セキュリティ**: 問題なし。新しく入った推移依存 2 つは MIT。選定理由の progress-log への記録は Phase D の予定（完了報告 85 行目）。

## 推奨修正（優先度別）

- 高（M70完了前に修正必須）:
  - **高-1**: 上の 6 か所へ `useTransitions: false` を足し、Vitest 全数を回し直す。
    - 完了報告の数（66 → 72）と「持たない行は 0」の確かめ方を、`createElement` の形も拾う検索に直す。
    - 足した後に §3.6 の stderr の件数を取り直す。
    - 足さないと決めるなら、`main.tsx:49` と完了報告の 23 ・90 ・283 行目を事実に合わせる。
  - **高-2**（開発者の手番）: 指示書 §7.1-4 の手動確認 (a)〜(d) が未実施（完了報告 §6）。結果を §6 に書き足すまで完了条件を満たさない。
  - **高-3**（開発者の手番）: ゲート (5) と §4.4 の「PR で `security-vuln.yml` を通す」が未確定。
    - `origin/claude/serene-ritchie-tj0243` は `0aac6fe` のままで、実装のコミットは push されていない。PR の有無は確かめられなかった（`gh pr list` が 403）。
    - Go の勧告 5 件が go1.26.12 で消えるかは PR の緑でしか確定しない。消えなければ指示書 §0 のとおり Plan の段へ戻る。
- 中（M71着手と並行可）:
  - **中-1**: 次のどちらかを行う。どちらも見送るなら、設計伝達レポート §4 に followup の原稿を置き、`main.tsx` のコメントと完了報告 91 行目に「推測」と書く。
    - (a) `main.tsx:50` の prop を一時的に外して E2E を回し、赤になる spec が在るかを破壊確認として示す。
    - (b) コンボ一覧で 3 ページ以上の最後の 1 件を消す E2E を足す。
  - **中-2**: 完了報告 §8 と設計伝達レポートの申し送りに `M52-overview.md:125` を足す。
  - **中-3**: 常設の検査 23 本を、名前 ・`EXIT=` ・結果の行の表で貼る。Phase D の後の回し直しは `check-progress-log-index.sh` を含める。
- 低（将来対応）:
  - **低-1**: prop の無いルータをテストに書いても何も止めない。lint か共通の描画ヘルパで守る案を followup の候補に。
  - **低-2**: `docs/process/rules-dependency-policy.md:129` の「4 件とも直った版は 7.18.3 以上」は、指示書 §1.1 では 2 件が 7.18.0 以上。結論は変わらないが粒度が落ちている。
  - **低-3**: 指示書 §3.1 は移行の手引きの「読んだ版 ・URL」を求める。完了報告 50 行目は版と同梱のパスだけで URL が無い（`docs/upgrading/v6.md` が同梱されていることは確かめた）。
  - **低-4**: 破壊確認 (1) の E2E の 8 本は、前提の `unsaved-changes-armed` が出ない所で落ちている。v7 の履歴の扱いが効いていることは、E2E 全数の緑（`m24-04` の (5) ブラウザバック）が担っている。その旨を 1 行書くと読み違えを防げる。
  - **低-5**（設計卓への質問）: チェックリスト §2 の 4 項目め「`go.mod` ・`web/package.json` を変えていないか」は、本サブの目的（指示書 §0 ・§4.1）と逆。両ファイルとも指示どおりの 1 行だけの変更なので、指摘にはしていない。

## 良かった点

- 編集の前にスクラッチの写しで「v7 の既定」と「`useTransitions={false}`」を比べ、赤になる 1 件から吸収の方法を選んでいる。画面のコードを変えない側を選んだ理由も書いてある。
- `.devcontainer/devcontainer.json` の `GO_VERSION` を拾っている。指示書が名指ししていない所で、残すと Dockerfile の既定を上書きして 1.26.11 が入り続けた。
- Plan の数え誤り、`check-doc-refs.sh` の EXIT=1 とその原因、stderr の未確定の観測、手動確認の未実施を、隠さずに書いている。
- 破壊確認 (2) は、戻した行が「一覧に在るが出ていない」に並ぶ出力まで貼ってある。E2E が 7.18.8 で走ったことはバイナリの版の文字列で示しており、私も同じ文字列を確かめた。
- コメント 5 行は「6 ・7 とも」の形に直してあり、`web/src` に v6 を前提とする失効した記述は見当たらない。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認 ・パフォーマンス ・実機テストは別途実施が必要。
- 回していないもの: `go test` ・`make test-web` ・`make e2e` ・`pnpm build` ・`pnpm lint` ・`app-build-supplychain-check.sh`。生成物を作業ツリーに残しうるためで、これらは完了報告の `EXIT=` と件数を読んだだけである。
- 自分で回したもの（コマンドと EXIT=）:
  - `git status --porcelain` ・`git diff --stat` ・`--numstat` ・`--name-status 472ff44` ・面ごとの `git diff` ・`git log`: すべて EXIT=0
  - `go version`: go1.26.12 ／ `go mod verify`: all modules verified（EXIT=0）
  - `bash scripts/check-progress-log-index.sh`: **EXIT=1**（違反 1 件＝`m70-01` の索引行が無い。Phase D 待ち）
  - `bash scripts/check-md-emphasis.sh docs/progress/M70-01-completion-report.md`: EXIT=0（検出 0 行）
  - 次の 22 本はどれも EXIT=0: `check-artifact-integrity` ・`check-import-order` ・`check-doc-refs` ・`check-code-doc-refs` ・`check-enum-sync` ・`check-browser-storage-keys` ・`check-third-party-attribution` ・`check-stop-discipline` ・`check-go-test-count1` ・`check-completion-report-md-emphasis` ・`check-public-snapshot` ・`check-ui-japanese-literals` ・`check-actions-sha-pin` ・`check-migration-license` ・`check-change-number-sync` ・`check-followup-backlog` ・`check-playbook-index` ・`check-instruction-format` ・`check-doc-inventory` ・`check-derived-docs` ・`check-e2e-watch` ・`check-md-emphasis`（引数なし）
  - `gh pr list --head claude/serene-ritchie-tj0243`: 失敗（HTTP 403。`gh api` は禁止なので使っていない）
- 参照したファイル: `/home/user/combomgr/docs/instructions/M70-01-react-router-v7.md` ・`/home/user/combomgr/docs/instructions/reviews/M70-01-review-checklist.md` ・`/home/user/combomgr/docs/progress/M70-01-completion-report.md` ・`/home/user/combomgr/docs/process/rules-work-map.md`（§1 ・§2）

---

## 取り込み結果（自動トリアージ）

2026-12-20 ・製造（`/ipf` の Phase C）。上の本文はレビュアー（`tacpendium-reviewer`）が返した全文で、保存は製造が行った。レビューの前後の作業ツリーの指紋は一致した（`a41a82ce3affa82bd17cabf53a51c65b2c8a0fb756a88e6dd53e845aae145ace` ・HEAD `0a8eba7`）。

集計: 高 3 ／ 中 3 ／ 低 5 ＝ 全 11 件（ほかに「不明」2 ・範囲外 1）。採用 9 ／ 不採用 1（低-1）／ 設計卓への質問として転記 1（低-5）。**「高」の不採用は 0 件。** ただし高-2 ・高-3 は製造では閉じられず、開発者の手番として残っている。再レビューの往復は 0 回（上限 2）。

| ID | 採否 | 理由 ・行ったこと |
|---|---|---|
| 高-1 | **採用** | 指摘のとおりだった。`React.createElement(MemoryRouter, …)` の 6 か所へ `useTransitions: false` を足した（`a380f4b`）。ルータを作る所は 72（JSX 66 ＋ `createElement` 6）で、付いていない所は 0（形に依らず数えるスクリプトで確かめた＝完了報告 §9.1）。完了報告の「66 か所」「持たない行は 0」「ルータの JSX の全部」には訂正を書き足した（§1 ・§3.2）。`main.tsx` の注記は「JSX と `React.createElement` の両方」と書き直した。足した後の Vitest 全数は `EXIT=0` ・343 ファイル ・5014 passed |
| 高-2 | **採用（製造では閉じられない）** | 手動確認 (a)〜(d) は開発者の手番で、未実施のままである。完了報告 §6 の欄は「未」のまま残し、完了の連絡で開発者へ依頼する。製造は「完了条件を満たした」と書いていない |
| 高-3 | **採用（製造では閉じられない）** | ブランチを push し、PR の作成と `security-vuln.yml` の確認を開発者へ依頼する（PR の作成は開発者の手番＝`AGENTS.md` §7）。Go の勧告 5 件が消えなければ、指示書 §0 のとおり Plan の段へ戻る。完了報告 §8 ・設計伝達レポート §4-1 に書いた |
| 中-1 | **採用**（(a) を実ブラウザで行った。結果は「赤にならない」） | 使い捨ての spec（コミットしていない）で「3 ページ目の最後の 1 件を消すと 2 ページ目へ」を 5 回くり返した。`main.tsx` の prop が在るとき 5/5 で 2 ページ目、**prop を一時的に外しても 5/5 で 2 ページ目**だった（`make e2e-only` ・どちらも `EXIT=0`。外した `main.tsx` は写し戻し、`cmp` で一致）。⇒「外すと本番で起きる」は jsdom からの推定で、実ブラウザでは再現しなかった。`main.tsx` の注記 ・完了報告（§1 ・§2 ・§3.2）を「確かめたこと ／ 確かめられていないこと」に分けて直した。(b) の常設の E2E は足していない（prop の有無で結果が変わらず、番人にならない。「3 ページ以上の最後の 1 件を消す」を実ブラウザで見る spec を足すかは範囲の外と見て、設計伝達レポート §4-3 に followup の原稿を置いた） |
| 中-2 | **採用** | 完了報告 §8 ・設計伝達レポート §4-7 ・§6 に `docs/instructions/phase5/M52-overview.md:125` を足した（直すのは設計卓） |
| 中-3 | **採用** | 完了報告 §9.2 に常設の検査 23 本を名前 ・`EXIT=` で貼った（報告類を書いた後の回し直し。`check-progress-log-index.sh` を含む） |
| 低-1 | **不採用**（本サブでは作らない） | lint ・共通の描画ヘルパは新しい仕組みの追加で、指示書の範囲（振る舞いを変えない版の更新）の外。`main.tsx` の注記に「新しくルータを書くテストにも付けること」と書き、設計伝達レポート §4-3 ・§6 に followup の候補（`router-use-transitions-prop-unguarded-in-tests`）として置いた |
| 低-2 | **採用** | `docs/process/rules-dependency-policy.md` の「外した行」を、勧告ごとの直った版（`GHSA-x8j4` ・`GHSA-7m2v` は 7.18.3 以上 ／ `GHSA-wrjc` ・`GHSA-337j` は 7.18.0 以上）に直した（`a380f4b`） |
| 低-3 | **採用** | 完了報告 §2-2 に、読んだ tarball の URL と、手引きの公開先の URL（ここからは開いていない旨）を足した |
| 低-4 | **採用** | 完了報告 §5.3 に読み方の 1 行を足した（番人そのものを外す破壊であり、v7 の履歴の扱いは E2E 全数の緑が担う） |
| 低-5 | 転記（設計卓への質問） | 設計伝達レポート §4-8 に転記した |
| 不明 1（stderr と 6 ファイルの関係） | 取り直した | 6 か所を足した後の Vitest 全数の `Not implemented: window.scrollTo` の件数は完了報告 §9.1 に書いた |
| 不明 2（足した後の Vitest） | 確かめた | `EXIT=0` ・343 ファイル ・5014 passed（完了報告 §9.1） |
| 範囲外（`SECURITY.md` の `GHSA-rj75` の行） | 触らない | 本サブの前からの記述で、Dependabot の警告が開いているかを製造は見られない。設計伝達レポート §4-4 に申し送り済み |

取り込み後の段 (ii)（`a380f4b` の上）: `make test-go-debug` EXIT=0（FAIL 0 ・ok 77）／ `make test-web` EXIT=0（343 ファイル ・5014 passed）／ `pnpm lint` EXIT=0 ／ `pnpm typecheck:e2e` EXIT=0 ／ `pnpm build` EXIT=0（JS は `index-C35kvnq7.js`＝取り込み前と同じハッシュ）／ `make e2e` EXIT=0（679 passed ・✘ 0）。
