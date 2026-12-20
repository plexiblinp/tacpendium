# 改善レーン 束 12 レビュー報告書

| 項目 | 内容 |
|------|------|
| 対象 | `5a42e1c..7174255`（4 commit。ブランチ `claude/funny-mayer-8nq6qn`） |
| レビュアー | エージェント `tacpendium-reviewer`（新しい文脈 ・読み取りだけ。レビューの間は別に Vitest ・`make e2e` が走っていたため、Vitest ・E2E ・`pnpm` ・`go test` は回さない指示で依頼した） |
| 日付 | 2026-11-28 |
| 取り込み | 完了報告 §10（本文は下にレビュアーの返した全文を置く。保存は呼び手） |

---

## 総評

4 commit（`5a42e1c..7174255`）で直すべきものは **0 件**です。必ず直すべき点（高）はありません。中が 1 件、低が 5 件です。

- **#1（公開スナップショットの判定）**: 開発リポでの強さは変わっていません。2 つの条件を同時に満たしたときだけ SKIP になります。
  - 条件 1: 追跡ファイルに DENY の当たるものが 0 件（`--snapshot-form`）。
  - 条件 2: 参照先が DENY に当たる（完全一致 ／ R3・R8 はグロブ文字列が DENY と一致）。
  - 開発リポでは `--snapshot-form` が `DENY に当たる追跡ファイル: 17 件 / EXIT=1` を返し、2 本とも出力が編集前と完全に一致しました。
- **#3（lockfile）**: 整合しています。`web/pnpm-lock.yaml` と、pnpm が書いた `web/node_modules/.pnpm/lock.yaml` の差分が 0 行でした。
- **#5（テスト）**: 期待値を緩めた箇所はありません。ステータスの欄の検査は `inline-edit` 側が本物のまま持っています。
- **触ってはいけない範囲**: 変更 0 件でした。

確かめられていない点が 1 つあります。**完了報告（段 (ii) の `EXIT=` と失敗件数）が範囲の中にも作業ツリーにも無いため、段 (ii) を満たしたかは判定できません。**

## 設計準拠性レビュー結果（項目別に ◎/○/△/×）

| 項目 | 判定 | 根拠 |
|---|---|---|
| #1 開発リポでの強さが不変 | ◎ | `check-doc-refs.sh` と `check-third-party-attribution.sh` を、新版と旧版（`git show 5a42e1c:…` を bash で実行）の両方で回し、出力を diff して一致（`SAME`）。どちらも EXIT=0 |
| #1 公開の形と誤判定する経路 | ◎ | 追跡 0 件なら exit 2（`if not paths` が snapshot-form より先に効く）。manifest に ALLOW が無ければ exit 2。python3 が無ければ exit 2。判定器が落ちたら呼び手は `SNAPSHOT=0`（厳しい側）。開発リポで DENY の行を消して偶然「0 件」になっても、doc-refs は `--deny-match` が空を返し、R3・R8 は `g in deny_globs` が偽になる。⇒ SKIP にならない（二重の条件） |
| #1 `--deny-match` の入力 | ○ | 改行区切り → `tr '\n' '\0'`。空行は Python 側で落ちる。空入力は 0 件の出力で exit 0（実測 EXIT=0）。低-3 を参照 |
| #1 `is_snapshot_denied` の完全一致 | ◎ | `grep -Fxq --`。前方一致の陰性対照（`README.md.bak`）がある。denied が空でも、空の 1 行は空でないパスに当たらない |
| #1 R3・R8 の SKIP 条件 | ◎ | `not hits and snapshot and g in deny_globs` に限られる。DENY に無いグロブ（`vendor/ui/**`）は公開の形でも赤（自己検査 s2） |
| #1 R9 への影響 | ◎ | `deny_globs` の読み込みを前へ移しただけで、R9 の判定本体は不変。出力も旧版と一致 |
| #1 自己検査が規則を隔離しているか | ○ | 陽性・陰性がそれぞれの規則に付いている（開発リポで DENY の範囲が無い → R3 で赤 ／ 公開の形 → 緑・SKIP 2 件 ／ DENY の外 → R3 で赤）。ただし呼び出しをつないだ経路は自己検査に無い（低-2） |
| #1 `exit "${PIPESTATUS[0]}"` | ◎ | `if…fi` の後でも、中で最後に走ったパイプの状態を返すことを実測（`(exit 2) \| grep` → rc=2） |
| #2 picomatch の行を外す | ◎ | TSV から行が消え、`rules-dependency-policy.md` §「外した行」に理由がある。`app-build-supplychain-check.sh --self-test` は 17 passed / 0 failed |
| #3 lockfile の整合 | ◎ | 上の差分 0 行に加え、インストール済みの 6.1.6 の `package.json` は dependencies が `util-deprecate` だけ（`cssesc` を外したことと一致）。integrity も一致。`@babel/runtime@7.29.16` はどちらの lock にも 0 件（戻しは成功） |
| #3 §6 依存ポリシー | ○ | 範囲（`^6.1.2`）の中の lockfile 更新で、新規依存・版固定・overrides の変更は無い。開発者の判断 `D-1400` に従っている（投入プロンプトの前提 (1)） |
| #4 フックの冒頭コメント | ◎ | 失効していた文言（「登録されるまで動かない」等）は 0 件。`60d2947` は実在し、`.claude/settings.json` へ登録した commit。低-5 を参照 |
| #5 期待値を緩めていない | ◎ | `expect` の主張は 1 つも変わっていない。変わったのは要素の引き方と、件数の要らない本の `per_page=50` だけ。テストの上限（timeout）も不変 |
| #5 mock で欄の検査が消えていないか | ◎ | mock した 2 ファイルは `combobox` ・status を一度も見ない（grep 0 件）。`MyComboStatusSelect` を import する本番コードは `ComboTableRow.tsx:20` だけ。開いている行で欄が無効になる等の検査は `inline-edit` 側（本物）の `within(openRow).getByRole("combobox")` に残っている |
| #5 引く要素が元と同じか | ○ | `leadOf` は `[data-inline-edit-toggle=id]`（`ComboTableRow.tsx:564` の `InlineEditToggle` のボタン）の親を取り、その中で role と名前を確かめる。`buttonByText` は最後に `within(parent).getByRole("button",{name})` を通すので、隠れた要素の除外と名前の照合は残る（元の問いより厳しい側）。`findToggleOf` は低-4 を参照 |
| 触ってはいけない範囲 | ◎ | `git diff --stat` で `web/package.json` ・`internal` ・`cmd` ・`migrations` ・`.claude/settings.json` ・`.codex` ・`docs/design` ・`parallel-board.md` ・`followup-backlog.md` はすべて 0 件。`web/src` で変わったのはテストだけ |
| 新規ファイルの deletions（E-225） | ◎ | 新規ファイル無し（11 ファイルすべて既存の修正） |
| §10.Y | ◎ | `check-doc-inventory.sh`: 型に無いファイルなし |
| 段 (ii) の証拠 | × | 完了報告が無く、`EXIT=` と失敗件数を確かめられない（中-1） |

## 設計準拠性以外の指摘事項

- 新しく書いたコメントのうち 1 か所が、条件を逆に読める文になっています（中-2）。
- 投入プロンプト #1-2 は 2 つの確かめを求めています。(a) 公開スナップショットの中で 2 本を回して緑 ／ (b) 開発リポで参照先を 1 件消すと赤（破壊確認）。どちらも、本レビューが読めた commit の中に証拠がありません。私は回していません（理由は低-1）。

## 推奨修正（優先度別）

- 高: なし

- 中:
  1. **段 (ii) の証拠が無い**。範囲の 4 commit にも作業ツリー（`git status --porcelain` が空）にも、束 12 の完了報告がありません。`tmp/stop-checks-result.md` も在りません。
     - **推奨**: 完了報告に、各検査の `EXIT=` と失敗件数を貼る。とくに次の 2 つ。
       - Vitest の 3 ファイル（`ComboListPage.{pagination,inline-edit,quick-register}.test.tsx`）と全数の結果。
       - #1-2 の (a)(b) の出力。
     - 「緑」とだけ書いたものは、確かめていないものとして扱われます。
  2. **`scripts/check-doc-refs.sh:234` のコメントが条件を逆に読める**。
     - 本文: `**開発リポは DENY の範囲を追跡しているので常に 0 であり、判定は今までと 1 つも変わらない。**`
     - 直前の文は「追跡ファイルに DENY の当たるものが 0 件 = 公開の形」です。そのため「常に 0」は「開発リポは常に公開の形」と読めてしまいます。実際は 17 件（1 件以上）で、`SNAPSHOT` が常に 0 です。テストも検査も緑のまま通り、人が読む以外に見つける経路がありません。
     - **推奨**: 「常に 1 件以上（実測 17 件）なので `SNAPSHOT=0` のままであり」へ直す。

- 低:
  1. **#1-2 (a)(b) を本レビューは再現していない**。スナップショットの中で検査を回すには `git init` と `git add` が要り、レビューの道具の制限（Git の書き込みを打たない）に触れるためです。代わりに、各部品の自己検査と、旧版・新版の出力一致で確かめました。
  2. **呼び出しをつないだ経路は自己検査に入っていない**。
     - `check-doc-refs.sh` は `is_snapshot_denied` しか見ていません。`printf … | cut -f2 | sort -u | check-public-snapshot.sh --deny-match | cut -f1` の経路は見ていません。
     - `check-third-party-attribution.sh` も、`TPA_SNAPSHOT` を直接渡しています。main の `--snapshot-form` 呼び出しは通っていません。
     - **推奨**: 次の束以降でよいので、公開の形の小さな木（DENY 0 件）を作り、本体を引数なしで回す陰性対照を 1 本足す。
  3. **`--deny-match` は標準入力が端末のとき待ち続ける**（`tr` が EOF を待つ）。今の呼び手はパイプだけなので実害はありません。推奨: 冒頭の使い方に「標準入力はパイプで渡す」を 1 語足す（任意）。
  4. **`findToggleOf` は「どれかの口」を待ってから同期で引く**。元の `findByRole` は「その id の口」が出るまで待ち直していました。今の作りは全行を一度に描くので同じ要素を引き、テストを弱めてもいません。ただし、行が順に出る作りに変わると、待ち方の差が揺れになりえます。推奨: 必要になったら `await waitFor(() => toggleOf(id))` に替える（今は任意）。
  5. **細かい記述**:
     - `.claude/hooks/mcp-allowlist-guard.sh:8` の `PreToolUse(mcp__*)` は、settings の matcher（`mcp__.*`）と表記が違います。settings の説明の欄（`.claude/settings.json:26`）は `mcp__.*` です。
     - `docs/process/rules-dependency-policy.md:129` の「`GHSA-rj75-hqrm-r3gf` は `pnpm audit` に出て…（2026-11-02 も…出ている）」は、日付つきの実測なので失効ではありません。ただ、直前の 127 行で外した後の今と並ぶと読み違えうるので、「〔2026-11-28 に 6.1.6 へ上げて解消＝上の『外した行』〕」を添えるとよいです（任意）。

## 良かった点

- 判定器を `check-public-snapshot.sh` の 1 つに保ち、呼び手 2 本は SKIP の件数を別の行に出しています。「0 件」と「検査していない」を同じ顔で出しません（E-84 の型）。
- 判定器が落ちたら開発リポとして扱う（厳しい側へ倒す）作りです。DENY の行そのものを条件にした二重の条件で、manifest を壊しても SKIP が広がりません。
- R3・R8 の SKIP をグロブ文字列の完全一致に限り、DENY の外のグロブが公開の形でも赤になることを陽性対照で固定しています。
- `@babel/runtime` の hunk を戻した後の lockfile が、インストール後の lock と 1 バイトも違いません。
- テストの mock の理由（計測値）と、本物で検査している先（`inline-edit`）がコメントにあり、mock で検査が消えた経路を辿れます。

## 制約事項

- 本レビューはコード上で判定できる範囲だけが対象です。実際の動作、性能、実機での試験は別に行う必要があります。
- 指示により Vitest ・`make e2e` ・`pnpm` ・`go test` は回していません。#5 のテストが通るかは確かめていません（中-1）。
- 公開スナップショットの中での実行は再現していません（低-1）。
- 自分で回したもの（コマンドと EXIT=）:
  - `bash scripts/check-public-snapshot.sh --snapshot-form` → `DENY に当たる追跡ファイル: 17 件` EXIT=1（開発リポとして正しい）
  - `printf 'docs/seed-data/README.md\ndocs/handover/x.md\n\n' | bash scripts/check-public-snapshot.sh --deny-match` → 1 行（`docs/seed-data/README.md	docs/seed-data/**`）EXIT=0 ／ 空入力 EXIT=0
  - `bash scripts/check-public-snapshot.sh --self-test` EXIT=0（合格）
  - `bash scripts/check-doc-refs.sh --self-test` EXIT=0（合格。束 12 の 4 対照すべて OK）
  - `bash scripts/check-doc-refs.sh` EXIT=0 ／ 旧版 `bash <(git show 5a42e1c:scripts/check-doc-refs.sh)` EXIT=0 ／ 出力の diff 一致
  - `bash scripts/check-third-party-attribution.sh --self-test` EXIT=0（合格）
  - `bash scripts/check-third-party-attribution.sh` EXIT=0 ／ 旧版 EXIT=0 ／ 出力の diff 一致
  - `bash scripts/app-build-supplychain-check.sh --self-test` EXIT=0（17 passed / 0 failed）
  - `bash scripts/check-artifact-integrity.sh`: 1 回目 EXIT=1、2 回目 EXIT=0（違反なし）。1 回目の詳細は残していません。並行して走っている Vitest ・E2E が生成物に触った一時的な揺れと推測しますが、確かめていません。
  - `bash scripts/check-doc-inventory.sh` EXIT=0 ／ `bash scripts/check-stop-discipline.sh` EXIT=0 ／ `bash scripts/check-progress-log-index.sh` EXIT=0
  - `diff web/pnpm-lock.yaml web/node_modules/.pnpm/lock.yaml | wc -l` → 0
- 一時ファイルは scratchpad にだけ書きました。リポジトリの作業ツリー ・HEAD ・Git の状態は変えていません。

---

*以上（2026-11-28）。*
