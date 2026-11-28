# M53-05 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | ブランチ `claude/ipf-m53-05-y19fkh`（着手基点 `5867392` → HEAD `ba44308`、コミット 6 本） |
| 指示書 | `docs/instructions/M53-05-pnpm-10-and-devcontainer-base.md` v1.2.0 |
| チェックリスト | `docs/instructions/reviews/M53-05-review-checklist.md` v1.2.0 |
| 完了報告 | `docs/progress/M53-05-completion-report.md`（§7・§8・§10 は後工程のプレースホルダなので対象外） |
| レビュー日 | 2026-10-25 |

## 総評

pnpm 10.34.8 への上げ（ハッシュ付きの `packageManager`）、ベースのイメージ `5-22-bookworm` の digest での固定、Node の上書きの段の維持、lockfile が変わっていないこと、の 4 つの最重要ゲートは満たしている。勧告の表、イメージの差の表、クラウドのセッションの実測もそろっており、完了報告の質は高い。レビュー側でも、ハッシュ（npm の `dist.integrity`）と digest（MCR の `Docker-Content-Digest`）を一次情報で照合し直し、どちらも一致した。
一方で、**pnpm 10 の `pnpm test` の引数の渡し方が変わった件が挙動の差の表から漏れている**。そのため `make test-web` と PR の CI の `pnpm test -- --run` で、`--run` が vitest に届かなくなった（実測）。これに伴い、運用文書に失効した記述が 1 つ残っている。
また、ベースのイメージが同梱する pnpm は実際には **12.10.1** で、bin を 4 つ持つ。Dockerfile はそのうち 2 つしか消しておらず、`pn` と `pnx` が壊れたシンボリックリンクとして PATH に残る。

## 設計準拠性レビュー結果

| 項目 | 評価 | 所見 |
|---|---|---|
| §1.2-1 pnpm を 10 系の最新へ（版の写しの全数） | ○ | `packageManager` ＝ `pnpm@10.34.8+sha512.f627…1fc5a8`。レビュー側で `registry.npmjs.org/pnpm/10.34.8` の `dist.integrity` を hex に直し、全 128 桁が一致することを確かめた（`deprecated` なし）。5 つの語（`9.13`・`pnpm@`・`packageManager`・`pnpm/action-setup`・`corepack`）を自分で grep すると 92 行。完了報告の 85 行との差 7 行は、すべて E2E の一時ログ `web/e2e/.tmp/bin/logs/tacpendium.log` の request_id の中の偶然の一致だった。現役の箇所で残っているのは、完了報告どおり `Makefile:24`（実測の記録）だけ。`mobile-preview`・クラウドのセッションの入口・CI 5 か所も全数に入っている。**ただし 5 つの語では拾えない失効が 1 つある**（高-2） |
| §1.2-2 lockfile を変えない | ◎ | `git diff --stat 5867392` に `web/pnpm-lock.yaml` は無い。`--frozen-lockfile` の逐語出力、`cmp` による写しのバイト一致も報告にある |
| §1.2-3 / §4.2 pnpm 10 の挙動の差（実測の表） | △ | 表はあり、ビルドスクリプトの件は §9.4-2 の開発者の決定（許可リスト）どおり `onlyBuiltDependencies: ["esbuild"]` で手当てされている。**しかし「`pnpm test` は引数をすべてスクリプトへ渡す（`--` も素通しする）」という pnpm 10 の破壊的変更が表に無く、`pnpm test` を「効かない」と判定している**。実際には `make test-web` と CI に効いている（高-1） |
| §3.3-8 勧告の表 | ◎ | 31 件を版ごとに整理した表と、npm の bulk advisory API での照会結果（9.13.0 は 26 件、10.34.8 は 0 件）がある。撤退条件には当たらない |
| §7.4 依存の監査と pnpm 本体の版を別の表に | ◎ | §2.4 と §5.8 で分けている。レビュー側で、pnpm 10.34.8 の `pnpm audit --json` が `scripts/app-build-supplychain-check.sh` の `eval_pnpm` の前提（`.advisories` が object）を満たすことも確かめた（出力の形は互換） |
| §4.5 クラウドのセッションの `pnpm --version` | ◎ | `web/` の中と外、上げる前と後の 4 点がある。SessionStart のフックの実走もある（レビュー側でも `web/` の中 10.34.8、外 10.28.0 を再現した） |
| §1.2-4 / §4.3 FROM をタグと digest で固定 | ◎ | `5-22-bookworm@sha256:6d80…7b9a`。レビュー側で MCR に `5-22-bookworm` と `5.2.3-22-bookworm` の両方を問い合わせ、`docker-content-digest` が同じ値であることを確かめた。amd64 の manifest `sha256:a8473888…` も一致した |
| §1.2-5 イメージの差の表 ・必須作業 | ○ | 表はある。Node の上書きの段も残っている。uid 1000 は history の行で確かめ、markdown-it-py の venv も維持している。**ただし「同梱の pnpm の版は未確認」とあり、レビュー側の実測では 12.10.1（bin は `pnpm`・`pn`・`pnpx`・`pnx` の 4 つ）だった。npm-global の pnpm の除去が不完全**（中-1） |
| §1.2-6 Codex CLI | ◎ | pnpm の上げの後のコミットで `0.164.0` へ上げた。開発者の承認（0.164.0 の選択と、既知の Issue を承知していること）も引用されている |
| Dockerfile の段の机上の検証 | ○ | 下記「Dockerfile の机上の検証」を参照。シェル・USER の切り替え・PATH の順・corepack の振る舞いに誤りは見つからなかった。残っているのは中-1 だけ |
| §4.4 破壊確認 | ◎ | 検査を足さない場合の代わりとして、走査の出力と、`packageManager` を戻したときの食い違いの出力がある。戻した後の `git status --short` も空 |
| §7.1-4 開発者の確認（再ビルド ・PR の CI） | △（ゲート） | 未実施。製造の手番ではない（チェックリスト N-2）が、チェックリスト §6 では完了承認のゲートにあたる。**PR の CI では security-vuln が赤になる見込み**（中-2） |
| 段 (ii)（`rules-work-map.md` §2.2・§2.4） | ○ | `make test-go-debug` は EXIT=0 で FAIL 0。Vitest は EXIT=0 で 3549 passed。`typecheck:e2e`・`build` は EXIT=0。`make e2e` は EXIT=0 で 492 passed、✘ 0。使った Node（v22.23.4）も書いてある。**ただし Vitest は §2.2 の標準の `make test-web` ではなく `CI=true pnpm test` で回しているため、pnpm 10 で振る舞いが変わった `make test-web` の経路は通っていない**（高-1 の発見が遅れた原因）。常設の検査（§10）は後工程 |
| スコープ（アプリのコード ・migrations ・design ・followup-backlog ・go.mod） | ◎ | `git diff --stat` で確かめた。触れていない。新規ファイルは完了報告 1 本だけで、deletions は 0（`E-225` の観点で問題なし） |
| Plan の承認の引用 | ◎ | 完了報告 §1 に、§9.4-2・pnpm の版・Codex の版の開発者の回答を逐語で引用している |

### Dockerfile の机上の検証（レビュー側で行ったこと）

- **PATH の順**: ベースのイメージの config（amd64）を取得した。`PATH=/usr/local/share/nvm/current/bin:/usr/local/share/npm-global/bin:…:/usr/local/bin:…` で、Dockerfile はその前に `/opt/venv/bin` と `/usr/local/go/bin:${GOBIN}` を足す。node feature の層には `nvm/current` が無く、`/opt/venv/bin` と GOBIN にも pnpm は無い。⇒ npm-global の pnpm を消せば、`command -v pnpm` は `/usr/local/bin/pnpm`（corepack のシム）になる。確かめ（`test "$(command -v pnpm)" = …`）は root と node の両方で fail-fast になっており妥当。
- **corepack**: `corepack enable` は node の実体のディレクトリ（`/usr/local/bin`）にシムを置く。Node の差し替えの後に打っているので、22.23.4 に同梱の corepack が使われる。`--activate` の既定の版は COREPACK_HOME（ユーザーごと）に保存されるので、node ユーザーでも打つという判断は正しい。`/home/node/.cache` は前段の `go install`（USER node）で node の所有になっている。`devcontainer.json` の mounts は `~/.cache` を覆わないため、再ビルドで `lastKnownGood` が隠れることもない。
- **USER の切り替え**: `USER node` → `RUN` → `USER root` の対が閉じており、後段の root を前提とする `mkdir`/`chown`/sudoers の段を壊さない。
- **ハッシュ付きの packageManager と corepack**: ハッシュは上記のとおり正しい。devContainer の `web/` の中では corepack が照合するが、不一致で落ちる心配はない。
- **node feature の層の中身**（レビュー側で `f93688d7…` の層を取得して一覧を取った）: `usr/local/share/npm-global/lib/node_modules/pnpm/package.json` は **`"version": "12.10.1"`**。bin は `pnpm`・`pn`・`pnpx`・`pnx` の 4 つ（いずれも npm-global/bin のシンボリックリンク）。⇒ 中-1。
- `/etc/profile.d/00-restore-env.sh` は、ログインシェルで `nvm/current/bin:npm-global/bin` を PATH の先頭に足し直す（既存の振る舞い）。⇒ 対話のシェルでも npm-global/bin が `/usr/local/bin` より前に来る。pnpm 本体は消しているので害はないが、中-1 の `pn`/`pnx` はこの PATH の上に残る。

## 設計準拠性以外の指摘事項

- **セキュリティ**: 版の固定（ハッシュ・digest・Node の SHA256）はいずれも正しく、レビュー側でも照合した。`mobile-preview` の `npm install -g pnpm@10.34.8` はハッシュの照合を持たないが、これは既存の形で本サブの範囲外（低-2）。
- **CI の判定**: `web/package.json` を変えたため、この PR では `security-vuln.yml`（paths に `web/package.json` を含む）が走る。lockfile は変わっていないが、`pnpm audit` に除外の一覧（`scripts/vuln-exclusions.tsv`）に無い high の勧告（zod の GHSA-mrhx-c7xc-m3w5）が出ている（中-2）。
- **規約**: コメントの日本語・版の写しの注記（「正本は packageManager。ここはその写し」）は §4 の規約に沿っている。`onlyBuiltDependencies` は `pnpm.overrides` の隣に置かれ、既存の構造に合っている。

## 推奨修正（優先度別）

- **高（M53完了前に修正必須）:**
  - **高-1 pnpm 10 で `pnpm test -- --run` の `--run` が vitest に届かなくなった。挙動の差の表にも無く、手当ても理由も無い**（チェックリスト §6「pnpm 10 の挙動の差で振る舞いが変わったのに、手当ても理由も無い」に当たる）。
    - 実測（scratchpad の使い捨てパッケージ、pnpm 10.34.8）: `pnpm test -- --run` を打つと、スクリプトは `["--","--run"]` を受け取る（pnpm 10 は `--` を素通しする。pnpm 9 は `pnpm test` の `--` を区切りとして消費していた）。`web/` でも、`pnpm test … -- --run` の展開は `> vitest … -- --run` だった。
    - vitest が使う cac（`web/node_modules/vitest/dist/chunks/cac.uFydS1Z4.js:561-575`）は `--` の後ろを `options['--']` に退避し、オプションとしては解釈しない。⇒ **`--run` は無視される。**
    - vitest の watch の既定は `!isCI && process.stdin.isTTY && !isAgent`（`defaults.9aQKnqFk.js:48`）。⇒ **devContainer の端末で人が `make test-web` / `make test` を打つと watch モードに入り、終わらない見込み。** CI（`CI=true`）とエージェント（`isAgent`）では watch にならないので、テストの結果は緑のままになる＝**通常のテストでは見つからない型**。本レビューの環境も agent と判定されるため、watch に入ることそのものは再現できなかった（未実測）。
    - 該当箇所: `Makefile:173`（`cd web && pnpm test -- --run`）、`.github/workflows/pr-checks.yml:450`（`pnpm test -- --run`）。同 `:437` のコメント「vitest は既定が watch モードのため --run が要る(Makefile test-web と同じ形)」は、前提が黙って崩れている。
    - 推奨: `pnpm test --run`（または `pnpm exec vitest run`）へ直し、§5.2 の挙動の差の表に「`pnpm test` の引数の渡し方」の行を足す。段 (ii) の Vitest は標準の `make test-web` で回し直す。指示書 §2.2 は `Makefile` を「変更しないもの」に挙げていないが、`Makefile` を変えるなら `rules-work-map.md` §1.1 の「Makefile を変える」行（変えたターゲットを回して逐語で貼る）に従う。過去の指示書（`M42-*`・`M44-*`）の `pnpm test -- --run` は歴史の記録なので直さない。
  - **高-2 失効した記述: `docs/process/public-release-runbook.md:225`「`pnpm test --run` は pnpm 9 が拒否する」**。本サブで pnpm は 10 系になり、`pnpm test --run` は vitest に `--run` を渡して正しく動く（実測: `pnpm test --run --passWithNoTests zzz…` → `No test files found, exiting with code 0`、EXIT=0）。現役のリリース手順書であり、後任はこの理由をそのまま前提にする。5 つの語（`9\.13` 等）では拾えない形なので走査から漏れた。本プロジェクトの較正（撤回・失効した記述は「高」）に従って高に置く。推奨: 記述を pnpm 10 の事実に合わせて直す（高-1 の直しと同じ手番で）。
- **中（M54着手と並行可）:**
  - **中-1 npm-global の pnpm の除去が不完全で、`pn`・`pnx` が壊れたシンボリックリンクとして PATH に残る。完了報告の「同梱の pnpm の版は未確認」も事実と異なる**。ベースのイメージの node feature の層（`sha256:f93688d7…`）を見ると、同梱は pnpm **12.10.1** で、bin は `pnpm`・`pn`・`pnpx`・`pnx` の 4 つ。`Dockerfile:191-193` が消すのは `lib/node_modules/pnpm`・`bin/pnpm`・`bin/pnpx` だけで、`bin/pn`・`bin/pnx` は消した先を指したまま残る。`test "$(command -v pnpm)"` の確かめでは見つからない。同 `:186` のコメント「版によらず npm-global の pnpm ・pnpx を消す」は、実際の 4 つの bin と合っていない。必須作業（§1.2-5「npm-global の pnpm の除去」）の取りこぼしにあたる。推奨: `npm uninstall -g pnpm`（bin の全部を外す）にするか、`pn`・`pnx` も消して `test ! -e` で確かめる。完了報告 §2.6 の「同梱の pnpm」の行を 12.10.1（4 bin）へ訂正し、§6 の開発者の確認（`ls /usr/local/share/npm-global/bin`）の期待値に `pn`・`pnx` を足す。
  - **中-2 この PR の CI では security-vuln が WAIT（exit 2）で赤になる見込みだが、完了報告の §6-3 は「全ジョブが緑」を期待値にしている**。`web/package.json` を変えたので `security-vuln.yml` が走る。`pnpm audit` に出る high の zod GHSA-mrhx-c7xc-m3w5 は `scripts/vuln-exclusions.tsv` に無く、既定の閾値（high 以上で WAIT）に当たる（`scripts/app-build-supplychain-check.sh:202`・`:461-462`）。本サブが起こしたものではないが（lockfile は不変で、main でも同じ）、開発者の確認（§7.1-4）が赤で止まる。スクリプトは実行しておらず、判定のロジックを読んだうえでの見込みである。推奨: 完了報告 §5.8 と §6 に見込みを書き、容認するか（除外の行と期限）を開発者の判断事項として設計伝達レポート §4 に挙げる。
  - **中-3 `DES-001`（`docs/design/01-tech-stack.md:153`）の「pnpm は `packageManager` が単一の正本である」と、as-built の写し 3 か所（`Dockerfile` の `ARG PNPM_VERSION`、`devcontainer.json`、`mobile-preview/devcontainer.json`）の関係**。完了報告 §2.2 は「CHANGE 不要の見込み」としている。しかし同じ段落は Go について「devContainer は別の写しを持つ」と明記しており、pnpm の写しは書いていない。さらに同じ行の `1.26.8`・`node-version: 22` の 3 か所の直書きも、既に事実と異なる。製造は設計書を直さない（§8）が、指示書 §7.4 は §6 に CHANGE の原稿を求めている。推奨: 設計伝達レポート §6 に原稿として挙げ、要否の判断は設計卓に委ねる（質問: 「写しがあっても正本は 1 つ」という読みで CHANGE 不要とした意図かどうか）。
- **低（将来対応）:**
  - **低-1 行番号の参照の失効（本サブが起こしたものではない）**: `Dockerfile:215`「Go ツールインストール（行 77〜82）」（実際は 164-170）、`.claude/hooks/session-start.sh` の「`.devcontainer/Dockerfile:129-135`」（govulncheck の段は実際は 157-170）。いずれも着手前から失効しており、本サブの Dockerfile の追記で 5 行さらにずれた。§2.3 の例外条項（版の数字の同期に限る）の外なので、followup の原稿にするのが妥当。
  - **低-2 `mobile-preview/devcontainer.json`**: `features/node:1` が既定で pnpm（latest）を入れたうえで、`npm install -g pnpm@10.34.8` で上書きしている。ハッシュの照合が無い点は既存の形のまま。完了報告 §9 のとおり見送りの理由は書かれており、記録だけでよい。
  - **低-3 `Dockerfile:9` の注記「5-22-bookworm も 22.23.3。2026-10-22 実測」**: 2026-10-22 の値は開発者の外部調査で、MCR の config での実測は 2026-10-24（完了報告 §2.6）。出典の日付が混ざっている。

### 完了承認のゲート（製造が直すものではない）

- §7.1-4 の開発者の確認（devContainer の再ビルド、PR の CI）が完了報告 §6 に記録されること。再ビルドでは中-1（`pn`・`pnx`）と、`which -a pnpm` が `/usr/local/bin/pnpm` だけを返すことをあわせて確かめてほしい。

## 良かった点

- **corepack の既定の版がユーザーごと（COREPACK_HOME ごと）に保存されることを、scratchpad で実測して突き止めた。** そのうえで root と node の両方で `--activate` し、両方で `command -v` と版を fail-fast で確かめる形にした。机上で読むかぎり正しく、Docker の無い環境で取りうる最善の裏付けである。
- 勧告の表（31 件）を版ごとに整理し、npm の API で「10.34.5 / 10.34.8 は 0 件」と数で示した。pnpm 本体の版と依存の監査を別の表に分けたこと（§7.4）も明確である。
- ハッシュ（`dist.integrity` を hex にしたもの）と digest（`Docker-Content-Digest`）の取り方を報告に書いているので、レビュー側で同じ手順で再照合できた。
- §5.1 で `ignoredBuilds: []` と `postinstall: Done` を貼り、許可リストが効いていることを実測で示した。
- 歴史の記録（`Makefile:24` の実測の記録など）を直さない判断に理由を書き、5 つの語で走査した結果の行数を前と後で示した。
- 開発者向けの再ビルドの確かめの手順を、コマンドと期待値の組で書いている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- Docker のデーモンが無いため、イメージのビルドはしていない。Dockerfile は机上で検証した。あわせて MCR から取得したイメージの config と node feature の層の一覧（レビュー側の scratchpad。リポジトリには置いていない）で裏付けた。
- 高-1 の「devContainer の端末で watch に入って終わらない」は、本環境では vitest が agent と判定されて watch に入らないため未実測。`--` の素通しと、cac が `--` の後ろを解釈しないことは実測とコードで確かめた。
- 中-2 は、スクリプトを実行せずに判定のロジックを読んだうえでの見込みである。
- 不明: `pnpm/action-setup@v6` が `packageManager` の `+sha512…` を外して版だけを使う、という完了報告の記述（外部調査による）は、レビュー側では一次情報で確かめていない。PR の CI（§7.1-4）で確かめられる。

## 取り込み結果（自動トリアージ）

製造が Phase C で記入（2026-10-25）。取り込みのコミットは `360163b`。

| 指摘 | 採否 | 理由 ・処置 |
|---|---|---|
| 高-1 `pnpm test -- --run` の `--run` が vitest に届かない | **採用** | 製造でも再現した。最小のスクリプトで pnpm 9.13.0 は `-- --run` を `["--run"]`、10.34.8 は `["--","--run"]` で渡した。`web/` で `pnpm test -- --run --version` は版を出さずにテストを走らせ、`pnpm test --run --version` は `vitest/4.1.11` を出した。⇒ `Makefile` の `test-web` と `pr-checks.yml` を `pnpm test --run` へ直し、CI 側にはこの理由の注記を足した。直した後の `make test-web` は EXIT=0（265 files ・3549 tests passed） |
| 高-2 runbook の「pnpm 9 が拒否する」が失効 | **採用** | `public-release-runbook.md:225` を pnpm 10 の事実へ直した |
| 中-1 npm-global の pnpm の除去が不完全（`pn`・`pnx`） | **採用** | 本体（`node_modules/pnpm/`）を指す bin のリンクを `find -lname` ですべて消し、残っていないことを `test -z` で確かめる形にした。同じ形のディレクトリを scratchpad に作って確かめた（4 つが消え、codex のリンクは残った）。完了報告 §2.6 を 12.10.1（4 bin）へ訂正し、§6 の期待値に `pn`・`pnx` を足した |
| 中-2 PR の CI で security-vuln が赤になる見込み | **採用（記録）** | lockfile は不変で、本サブが起こしたものではない（依存は凍結中で、上げるのは範囲外）。完了報告 §5.8 ・§6 に見込みを書き、容認するかを開発者の判断事項として設計伝達レポート §4 に挙げた |
| 中-3 DES-001 の「単一の正本」と写し 3 か所 | **採用（原稿）** | 設計書は製造が直さない（`AGENTS.md` §8）。設計伝達レポート §6 に CHANGE の原稿を置き、要否の判断は設計卓に委ねた。質問への答え：製造は「写しがあっても正本は 1 つ」と読んで不要とした。ただし Go の写しは明記されているのに pnpm の写しは書かれていない点で、原稿にするほうが妥当と判断した |
| 低-1 行番号の参照の失効 | **一部採用** | `Dockerfile` の「行 77〜82」は、本サブが直すファイルの中にあり失効を広げたので、段の名前へ直した。`.claude/hooks/session-start.sh` の「`Dockerfile:129-135`」は、指示書 §2.3 の例外条項（`.claude/` の直しは版の数字の同期に限る）の外なので直さず、followup の原稿にした（設計伝達レポート §4） |
| 低-2 mobile-preview にハッシュの照合が無い | **不採用** | 既存の形で、本サブの範囲外。見送る理由は完了報告 §9 に書いてある |
| 低-3 Dockerfile:9 で出典の日付が混ざっている | **採用** | 2026-10-22（1-22 の実測）と 2026-10-24（5-22 の MCR の実測）に分けて書いた |

- **「高」の不採用**：0 件。
- **再レビューの往復**：1 回目（初回）のみ。取り込みは机上の直しと実測で閉じたため、再レビューは行っていない。
- **未解消のまま停止した項目**：なし。完了承認のゲート（開発者の再ビルドと PR の CI）は製造が直すものではないため、完了報告 §6 に残っている。
