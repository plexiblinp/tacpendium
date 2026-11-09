# 改善レーン 束 6 レビュー報告

| 項目 | 内容 |
|------|------|
| 対象 | `cb6b931..61debc4`（1 コミット：`61debc4` #1〜#4）。完了報告はレビュー時点で未作成（`docs/progress/` に `bundle-6` の名のファイルは無い） |
| 投入プロンプト | `docs/handover/session-prompts/20261106-improvement-lane-bundle-6.md`（「---- ここから ----」〜「---- ここまで ----」）・裁定 `D-1272` ・`D-1273` |
| レビュー日 | 2026-11-06 |
| レビュアー | 独立したサブエージェント（fresh ・fork ではない。実装には関わっていない。本書以外のファイルは変更していない。git は参照系だけ） |
| 実施しなかったもの | 段 (ii)（`go test` ・Vitest ・`make e2e`）。破壊確認（ファイルを書き換える型）。旧 deny 行 `Bash(git switch:*)` が引用符つきの形を止めていたかの実測 |
| 指摘数 | 高 1 ／ 中 3 ／ 低 5 |
| 取り込み | **9 件すべて採用**（§6）。「高」の不採用は 0 件＝開発者への確認は不要 |

> 本書の §1〜§5 はレビュアーの出力をそのまま保存したもの。§6 は取り込み側の記録。

## 総評

#2〜#4 の検査の変更は正しい。床（印の無い行 0 ・印 43 ・散在 23）は前後で変わらず、陽性対照は足した範囲を外すと赤になる形になっている。`web/public` の `ui-theme-v1` も突き合わせに入った。「やらないこと」にも触れていない。`checkout` は deny のままで、`symbolic-ref` は許していない。ほかの 3 つのフックの許す形も広げていない（`git-integrate-guard.sh` の差分は文言 2 行だけ）。

一方で #1 のフックは、自分で「止める」と書いた形の一部を検出しない。`git` を引用符やバックスラッシュで囲む形、`/usr/bin/git` のような絶対パス、引用符つきの大域オプションの引数（`git -C "a b" switch …`）は exit 0 で通る（高-1）。投入プロンプトの「`git switch` を含むコマンドは次の単一形だけを通し、ほかはすべて exit 2」に合わない。また、フックの注記 ・remote-ops.md §6 の表 ・AGENTS.md §10 にある「大域オプション付きの形も止める」とも合わない。`deny` が外れた今、クラウド（remote-ops.md §6 の表が「ask が実質機能しない」と書く環境）ではこのフックが唯一の歯止めになる。

## 1. 独立に確かめた事項（問題なし）

### 1.1 フックの自己検査と、ほかのフック

```
bash .claude/hooks/git-switch-guard.sh --self-test | tail -1
自己検査: 合格(通すべき 9 件・塞ぐべき 49 件の判定が期待どおり)
pre-push-guard EXIT=0
git-integrate-guard EXIT=0
design-desk-guard EXIT=0
```

### 1.2 実際の状態での判定（使い捨てのリポジトリ）

scratchpad に小さなリポジトリを作り、環境変数 `GSG_*` を使わずにフック本体へ JSON を渡した（スクリプトは `realrepo.sh`）。表示の `EXIT=` はスクリプトの書き方の都合で 0 になっているが、stderr のブロック文で判定した。

```
[main] git switch -c claude/x -> (ブロック文なし＝通る)
[claude/x] git switch -c claude/y -> ブロック: 現在のブランチが claude/x です。…
[HEAD] git switch -c claude/x -> ブロック: ブランチ claude/x は既にあります。…
[HEAD] git switch -c claude/z -> (ブロック文なし＝通る)
[HEAD] (MERGE_HEAD あり) -> ブロック: 未解決のマージ(MERGE_HEAD)があります。…
[HEAD] (rebase-merge あり) -> ブロック: rebase の途中です。…
[HEAD] (worktree の git-dir に MERGE_HEAD) -> ブロック: 未解決のマージ(MERGE_HEAD)があります。…
```

状態の 4 条件は、実際の `.git` で設計どおりに効いている。worktree でも `rev-parse --git-dir` が正しい場所を指した。

### 1.3 検査スクリプト（#2〜#4）

```
check-browser-storage-keys EXIT=0 ／ --self-test EXIT=0
  台帳 15 件 / 本番コード 14 件
  うち web/public の *.js から: ui-theme-v1
  OK  陽性対照(web/public の *.js に台帳未記載キー) → 赤
  OK  陽性対照(web/public の *.js からの直接呼び出し) → 赤
check-ui-japanese-literals EXIT=0 ／ --self-test EXIT=0
  現在 0 行 / ベースライン 0 行(印 i18n-allow で除いた行: 43)
check-enum-sync EXIT=0 ／ --self-test EXIT=0
  WARN  23 件(ベースライン 23 件)
```

- 基点 `cb6b931` の `check-ui-japanese-literals.sh` を scratchpad に取り出して回した。`現在 0 行 / ベースライン 0 行(印 i18n-allow で除いた行: 43)` で、床は前後で同じである。
- ハングルの範囲の端の符号位置を Python で読み出した。`0xac00-0xd7af` ・`0x1100-0x11ff` ・`0x3130-0x318f` で、投入プロンプトと一致する。
- `web/public` には `theme-init.js` と `.gitkeep` しかない。`theme-init.js:12` は `window.localStorage.getItem("ui-theme-v1")` で、二重引用符のため `KEY_RE` の抽出に掛かる（上の出力のとおり）。
- `compare` の第 4 引数は既存の陽性 ・陰性対照では空になる。そのため既存の対照の意味は変わらない。

### 1.4 常設の検査（抜粋）

```
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-progress-log-index EXIT=0
check-doc-inventory EXIT=0
```

### 1.5 範囲の外とやらないこと

- `git show --stat 61debc4` の 16 ファイルに、`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`web/src` ・`web/public` ・`internal/` ・`cmd/` ・`go.mod` は無い。
- `.claude/settings.json` の deny は 70 → 69 件で、外れたのは `Bash(git switch:*)` の 1 行だけ。`Bash(git checkout:*)` は残っている。allow は変わっていない。
- `design-desk-guard.sh` は変わっていない。
- Codex の製造 Skill（`.agents/skills/tacpendium-manufacturing-workflow/SKILL.md`）は `.claude/commands/<name>.md` を読む形で、写しを持たない。そのため Skill 側に直す所は無い。`_wt` の 5 本は「git 操作はしない」のままで、基底コマンドの注記（`_wt` から呼ばれたら作らない）とも矛盾しない。

## 2. 指摘

### 高-1 フックが「`git` … `switch` を含む」形の一部を検出しない（引用符 ・バックスラッシュ ・絶対パス ・引用符つきの大域オプションの引数）

- 場所: `.claude/hooks/git-switch-guard.sh:64`（`DETECT_RE`）。主張の側は `.claude/hooks/git-switch-guard.sh:16-17` ・`docs/process/remote-ops.md:153`（「大域オプション付きの形も検出して止める(push の行の既知の穴を本フックでは塞いだ)」）・`AGENTS.md:323`（「大域オプション付き ・複合コマンドは止まる」）。
- 根拠: `DETECT_RE` は、`git` の直前を行頭 ・`;&|` ・空白 ・`(` ・バッククォートに限っている。大域オプションの引数も、空白を含まない 1 語に限っている。`GSG_BRANCH=HEAD` でフック本体に JSON を渡した結果（`probe.py`）は次のとおり。どれも、実行すれば `main` へ切り替わる。

```
EXIT=0  '\\git switch main'
EXIT=0  '"git" switch main'
EXIT=0  "'git' switch main"
EXIT=0  '/usr/bin/git switch main'
EXIT=0  'git -C "a b" switch main'
EXIT=0  "git -C 'a b' switch main"
EXIT=0  'git "switch" main'
EXIT=0  "git 'switch' main"
EXIT=0  'git s\\witch main'
```

  比べると、同じ入力で次は正しく止まる。

```
EXIT=2  'command git switch main'
EXIT=2  'env git switch main'
EXIT=2  'FOO=1 git switch main'
EXIT=2  'git --git-dir=/other/.git switch main'
EXIT=2  'git -C=. switch main'
```

- なぜ高か: 投入プロンプト #1-2 は「`git switch` を含むコマンドは次の単一形だけを通し、ほかはすべて exit 2」と求めている。上の形はその契約から外れる。`deny` から `Bash(git switch:*)` を外したので、permission 層でこれらを止めるものは無い（allow に当たらず ask になるだけ）。remote-ops.md §6 の表の第 1 層は「クラウドでは ask が実質機能しない実測」と書いている。また §6.3 の「3 層」の 1 番（main をチェックアウトできない）は、本フックが止めることを前提にしている。旧 deny がこれらの引用符の形を止めていたかどうかは、本レビューでは確かめていない（不明）。したがって退行かどうかは言い切れない。ただし、文書が「止める」と書いた形が通ることは実測で確かめた。
- 直し方の案: 検出を「形を限る」側から「広く拾う」側へ替える。たとえば、検出の前に引用符 ・バックスラッシュを取り除いてから判定する。そのうえで「`git` の語（直前が英数字 ・`_` ・`.` ・`-` でない。`/usr/bin/git` の `/` も含む）がどこかにあり、かつ `switch` の語がどこかにある」なら対象とみなし、FORM_RE の単一形だけを通す。scratchpad で試した形（`proto.py`）は、上の 9 形と中-1 の形のほぼすべてを拾った。そのうえで `git switch -c claude/m50-03` は単一形として判定に進む。拾わなかったのは `git ${x:-switch} main` の 1 形だけで、左の境界から `-` を外せば拾える。代わりに `git log --grep switch` ・`git commit -m "switch"` ・`git log -- switch.txt` も止まるようになる。これは、本フックが既に「既知の誤検出」として受け入れている型（コミットは `-F`）と同じである。直したら、上の 9 形を `--self-test` の陽性対照へ足すこと。

### 中-1 間接の形（`bash -c` ・`sh -c` ・`eval` ・`xargs` ・git の別名 ・変数の展開）が通る。うち `xargs` の形は allow に当たる

- 場所: `.claude/hooks/git-switch-guard.sh:64` ・`docs/process/remote-ops.md:201-209`（§6.1.1 の「機械の縛り」。既知の穴の注記が無い）。
- 根拠（`probe.py`。`GSG_BRANCH=HEAD`）:

```
EXIT=0  'git -c alias.sw=switch sw main'
EXIT=0  'bash -c "git switch main"'
EXIT=0  "sh -c 'git switch main'"
EXIT=0  "eval 'git switch main'"
EXIT=0  'echo switch main | xargs git'
EXIT=0  'x=switch; git $x main'
EXIT=0  'git switch${IFS}main'
```

  `.claude/settings.json` の allow に `Bash(echo:*)` と `Bash(xargs:*)` がある。そのため `echo switch main | xargs git` は、パイプの両側が allow に当たる。ask も出ずにフックも通り抜け、`main` へ切り替わりうる。
- 注: 同じ間接の形は `git checkout`（deny）にも通じるため、今回だけで生まれた穴ではない。ただ、push の行（remote-ops.md:152）は大域オプションの穴を「既知の穴」として書いている。本フックの行は逆に「塞いだ」と書いており、読み手はこの型も塞がっていると受け取る。
- 直し方の案: 高-1 の広い検出に替えれば、上の 7 形のうち 6 形は拾える（`proto.py` の出力で `detect=1`）。あわせて、§6.1.1 の「機械の縛り」と §6 の表の本フックの行に、push の行と同じ形の既知の穴の注記を足す（「`bash -c` ・`eval` ・`xargs` などで文字列を組み立てる形は検出しない。打たない」）。`xargs` の allow 自体は束の範囲の外なので、followup の原稿で申し送るのがよい。

### 中-2 `deny-rules-inventory.md`（deny の台帳）が `git switch:*` を deny として数えたまま

- 場所: `docs/process/deny-rules-inventory.md:46`（`| 18–19 | git checkout:* ／ git switch:* |`）・`:9` と `:34` と `:76`（「70 件」）。
- 根拠:

```
python3 -c "…len(deny)" → 69（HEAD）／ 70（cb6b931）
grep -n "switch" docs/process/deny-rules-inventory.md
46:| 18–19 | `git checkout:*` ／ `git switch:*` | **未コミットの変更を破棄しうる** |
```

  同書は `check-doc-inventory.sh` が「恒久・deny ルールの台帳」として登録している。2026-09-22 に `merge` ・`pull` ・`fetch` を外したときは、`:9` の件数と注記を更新した前例がある。
- 直し方の案: `:46` を `git checkout:*` だけにする。`git switch:*` は 2026-11-06 に外れたこと（`D-1272`。`git-switch-guard.sh` が単一形に絞る）を注記する。件数を 69 にし、`:76` の高 ・中の内訳も検算し直す。`:188` の「据え置いたもの」の表は 2026-09-22 時点の歴史なので書き換えなくてよい。ただ、`switch` の脇に「2026-11-06 に外れた」と一言あると誤読しない。

### 中-3 `allow` に足すかの実測の記録が無く、AGENTS.md §10 の見出しと実態がずれる

- 場所: `AGENTS.md:320-323`（見出し「機械強制あり: `.claude/settings.json` で `allow` / `deny`」の下に「許可(フックで単一形に限定)」）・`.claude/commands/implement_plan.md:15` ほか 4 本（「開発者に問わずに…打つ」）。
- 根拠: allow のリストに `git switch` に当たる行は無い（§1.5 のとおり allow は不変）。したがって `git switch -c claude/<名前>` は ask に落ちる。devContainer のように ask が効く環境では、毎回承認の確認が出る。投入プロンプト #1-1 は「`allow` に `Bash(git switch -c claude/:*)` 相当の行が要るかは実測で決める」と求めている。しかし完了報告がまだ無く、その実測の結果を確かめられない。
- 直し方の案: 完了報告に「足さなかった理由と実測（クラウドで ask が出たか ・出なかったか）」を書く。足さない場合は、AGENTS.md §10 の「許可」の行に「allow には無い（ask に落ちる環境では確認が出る）」と一言足す。そうすれば、製造 CLI の「問わずに打つ」と、承認の確認が出ることが矛盾しないと読める。

### 低-1 AGENTS.md の §7 と §10 で、通る HEAD の列挙が違う

- 場所: `AGENTS.md:201`（「`main` ・`master` ・detached HEAD の上で」）と `AGENTS.md:323`（「`main` ・detached HEAD から」）・`AGENTS.md:329`（同じく `master` が無い）。
- 根拠: フック（`git-switch-guard.sh` の `case "$br" in main|master|HEAD`）・remote-ops.md:153 ・:205 は `master` を含む。
- 直し方の案: §10 の 2 か所に `master` を足すか、どちらも「`main` ・`master` ・detached HEAD」に揃える。

### 低-2 `remote-ops.md` の版の行が古いまま

- 場所: `docs/process/remote-ops.md:6`（「v1.7.1 / 2026-10-16 改訂。§6.1.1 の補い方を『push の前に毎回 `git branch -f <名前> HEAD`』の 1 つの順へ」）。
- 根拠: §6.1.1 の本文は 2026-11-06 に `git switch -c` の 1 手へ替わった。しかし冒頭の版の行は、今は「歴史」に退いた旧手順を現行の改訂として書いている。
- 直し方の案: 版を上げ（例 v1.8.0 / 2026-11-06）、「§6.1.1 の補い方を `git switch -c claude/<名前>` の 1 手へ（`D-1272`）・§6 の表に switch のフック層の行」と書く。

### 低-3 本番の経路でも環境変数 `GSG_*` が状態を上書きする

- 場所: `.claude/hooks/git-switch-guard.sh:44`（`current_branch`）・`:49` ・`:54` ・`:59`。
- 根拠: 自己検査のための差し替えが、フック本体の経路でも効く。`GSG_BRANCH=HEAD` を与えると、実際には `claude/x` の上にいても `git switch -c claude/y` が通る（§1.1 の `probe.py` はこの差し替えで本体を回せた）。フックの環境はエージェントの Bash からは直接は変えられない。ただし、settings の `env` やセッションの環境に紛れ込むと、状態の条件が黙って外れる。
- 直し方の案: 差し替えを `self_test` の中だけで効くようにする（たとえば `self_test` が `GSG_SELFTEST=1` を立て、その間だけ `GSG_*` を読む）。または本体の経路の冒頭で `unset GSG_BRANCH GSG_MERGE_HEAD GSG_REBASE GSG_EXISTS` する。

### 低-4 フックは自分の作業ディレクトリの状態を見る（コマンドが走る場所とは限らない）

- 場所: `.claude/hooks/git-switch-guard.sh:45` ・`:47`（`git rev-parse` を引数なしで呼ぶ）。
- 根拠: 単一形は `cd … &&` の前置きを許さないので、コマンドはシェルの今の作業ディレクトリで走る。フックの入力の JSON には `cwd` があるが、フックはそれを読まずに自分の cwd で `git rev-parse` する。両者がずれたとき（例: 投入プロンプトの確かめの手順どおり、scratchpad の試験用リポジトリへ `cd` した後）は、別のリポジトリの状態で判定する。フックの cwd がどちらになるかは、本レビューでは確かめていない（不明）。
- 直し方の案: 入力の `.cwd` を読み、あれば `git -C "$cwd" rev-parse …` で状態を取る。

### 低-5 ハングルの範囲に、半角のハングルと拡張の字母が入っていない（注記の言い方も投入プロンプトと違う）

- 場所: `scripts/check-ui-japanese-literals.sh:116`（`JA`）・`:56`。
- 根拠: 足した範囲は投入プロンプトどおりの 3 つ（§1.3）。半角のハングル（U+FFA0–FFDC）・字母の拡張 A ／ B（U+A960–A97F ・U+D7B0–D7FF）は入っていない。現代の UI の文字列にはまず現れないため、実害は小さい。また `:56` は「簡体 ・繁体だけの字形の字も同じ範囲にある」と書いている。これは投入プロンプトの事実の欄（「簡体 ・繁体だけの字形の字は除く」）と言い方が逆である。基本の CJK 統合漢字の範囲に簡体字の多く（例 们 U+4EEC）が入るので、スクリプトの注記のほうが正しい。
- 直し方の案: 範囲はこのままでよい。完了報告に「投入プロンプトの『簡体 ・繁体だけの字形の字は除く』は、基本の範囲に入るため数える側になる」と 1 行書き、受理の側が食い違いに迷わないようにする。半角のハングルは followup の原稿で候補として残す程度でよい。

## 3. 推奨修正（優先度別）

- 高（マージ前に修正）:
  - 高-1 検出を広げる（引用符 ・バックスラッシュを除いてから、`git` の語と `switch` の語の両方があれば対象）。9 形を `--self-test` の陽性対照へ足す。
- 中（マージ前が望ましい）:
  - 中-1 間接の形の既知の穴を §6.1.1 と §6 の表に注記する（高-1 の直しで大半は拾える）。`xargs` の allow は followup の原稿で申し送る。
  - 中-2 `deny-rules-inventory.md` の `switch` の行と件数を直す。
  - 中-3 allow の実測を完了報告に書く。足さないなら AGENTS.md §10 に ask に落ちることを一言書く。
- 低（将来対応でよい）:
  - 低-1 AGENTS.md §10 に `master` を足す。
  - 低-2 remote-ops.md の版の行を上げる。
  - 低-3 `GSG_*` の差し替えを自己検査の中だけにする。
  - 低-4 入力の `.cwd` で状態を取る。
  - 低-5 簡体 ・繁体の言い方の違いを完了報告で説明する。

## 4. 良かった点

- 状態の条件（HEAD ・`MERGE_HEAD` ・rebase ・既存の名前）を、実際の `.git` と worktree の両方で正しく判定している（§1.2）。
- `env` ・`FOO=1` ・`command` の前置き、`--git-dir=…` ・`-C=.` のような 1 語の大域オプション、改行で 2 行目に置いた形は、どれも止まる。push のフックの既知の穴の主な形は、確かに塞がった。
- 名前の制約（`..` ・`//` ・`/.` ・末尾の `/` ・`.` ・`.lock`）を、git の `check-ref-format` より狭い側で書いている。
- 検査の 3 本はどれも、床を前後で変えずに、陽性対照が足した範囲そのものを見る形にしてある。`compare` の引数を足しても既存の対照の意味が変わらないように、空の既定値で受けている。
- Codex 側は `switch` を forbidden のまま残し、理由（prefix_rule は単一形を表せない ・push できない）を注記している。`.codex/hooks.json` に登録して多層にしたのも筋がよい。

## 5. 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認 ・パフォーマンス ・実機テストは別途実施が必要。
- レビュー側で回したのは次のとおり（すべて読み取りか scratchpad の中だけで、リポジトリのファイルは本書以外書き換えていない）。
  - `git show` ・`git log` ・`git show-ref`（参照系）
  - フック 4 本の `--self-test`
  - `git-switch-guard.sh` 本体への JSON の入力（`probe.py`。`GSG_BRANCH=HEAD` で状態を固定）
  - 使い捨てのリポジトリでの実際の状態の判定（`realrepo.sh`。scratchpad の中で実際に枝を作った）
  - 検出の広げ方の試作（`proto.py`。判定だけでフックは変えていない）
  - `check-browser-storage-keys.sh` ・`check-ui-japanese-literals.sh` ・`check-enum-sync.sh` の本体と `--self-test`、基点の `check-ui-japanese-literals.sh`
  - `check-artifact-integrity.sh` ・`check-stop-discipline.sh` ・`check-progress-log-index.sh` ・`check-doc-inventory.sh` ・`check-md-emphasis.sh`（本書）
- scratchpad の場所: `/tmp/claude-0/-home-user-combomgr/42e0b7f3-ea93-52e5-a3a5-6c41a80c0d44/scratchpad/`（`probe.py` ・`realrepo.sh` ・`proto.py`）。
- 不明: 旧 deny 行 `Bash(git switch:*)` が引用符つき ・バックスラッシュつきの形を止めていたか（意図的に deny を避ける打ち方は試していない）。
- 不明: Claude Code のフックの cwd が、セッションのシェルの `cd` に追従するか（低-4）。
- 不明: クラウドのセッションで、allow に無い `git switch -c …` に ask が出るか（中-3）。

## 6. 取り込み（取り込み側の記録）

| ID | 判定 | 取り込みの内容 |
|---|---|---|
| 高-1 | 採用 | 対象の取り方を広げた（`in_scope`）。引用符とバックスラッシュを剥がした後に、語としての `git` と語としての `switch` が両方あれば対象とみなす。語の境界は英数字 ・`_` ・`-`（`git-switch-guard.sh` のファイル名を拾わない）。自己検査に 16 ケース（止める）・3 ケース（誤検出しない）を足した＝通すべき 12 ・塞ぐべき 65。レビュアーの `probe.py` を回し直し、§2 高-1 の 9 形はすべて exit 2 |
| 中-1 | 採用 | 高-1 の取り方で `bash -c` ・`sh -c` ・`eval` ・`x=switch; git $x` ・`git -c alias.sw=switch sw` ・`echo switch … \| xargs git` も止まる（自己検査に入れた）。残る穴（字を組み立てる形 `git ${x:-switch}` ・スクリプトファイルの中身）は `remote-ops.md` §6.1.1 と §6 の表、フックの冒頭に「既知の穴」として書いた |
| 中-2 | 採用 | `deny-rules-inventory.md` を 69 件 ・高 51 ＋ 中 18 へ。19 を取り消し線にし、§5.2 に外した理由の行を足した |
| 中-3 | 採用 | 実測を完了報告 §2.4 に書いた（クラウド ・auto mode で確認は出ずに通った＝allow 行は足さない）。`AGENTS.md` §10 の許可の行に「`allow` にも `deny` にも無い＝permission の層では都度確認、形はフックが強制」と書いた |
| 低-1 | 採用 | `AGENTS.md` §10 の 2 か所に `master` を足した |
| 低-2 | 採用 | `remote-ops.md` の版の行を v1.8.0 へ |
| 低-3 | 採用 | フック本体で `GSG_*` を `unset` してから判定する（自己検査だけで効く） |
| 低-4 | 採用 | 入力の `.cwd` があればそこへ `cd` してから git の状態を見る。実機の確認（完了報告 §2.3）では、`tmp/switchtest` へ `cd` した後の呼び出しでフックが `claude/x` の上と判定した＝フックはその時点のシェルの場所で動いていた。`.cwd` を見るのは念のため |
| 低-5 | 採用 | ハングルの字母拡張 A（U+A960–A97F）・字母拡張 B（U+D7B0–D7FF）・半角（U+FFA0–FFDC）を足し、半角の陽性対照を足した。注記の言い方はスクリプトの側が正しい（レビュアーの所見のとおり）ので変えていない。床は 0 ／ 印 43 のまま |

取り込みの後の破壊確認（写しを壊す。本物は触らない）：`-C` を通す → 自己検査 NG 1（`git switch -C claude/y`）／ 引用符 ・バックスラッシュを剥がさない → 自己検査 NG 1（`git s\witch main`）。詳細は完了報告 §5.3。
