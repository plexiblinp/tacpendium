# 完了報告: 改善レーン 束 A — 詰まりを取る（git 権限 ＋ セッション間メッセージング）

| 項目 | 内容 |
|------|------|
| 文書種別 | 完了報告 |
| 日付 | 2026-09-21 |
| 作業 ID | 改善レーン 束 A（`D-929`） |
| 指示 | `docs/handover/session-prompts/20260921-improvement-lane-a-unblock.md` v1.0.0 |
| 由来 | followup §CK `git-permission-review` ／ `cross-session-messaging`（どちらも 2026-09-09 開発者決定・優先度 高） |
| ブランチ | `claude/confident-archimedes-q1fhn1` |
| **結果** | **A-1＝文書側は完了・`.claude/settings.json` は未適用**（§1.4。**機械的に拒否された**）／ **A-2＝調査完了 ＋ 導線を記述** |

> **★守った禁則**: `CLAUDE.md` は 1 文字も触っていない ／ `.claude/hooks/` は 1 文字も触っていない ／ `docs/handover/followup-backlog.md` は 1 文字も触っていない ／ `docs/design/` は 1 文字も触っていない ／ 番号の自己採番なし ／ git は `add` と `commit` のみ。

---

## 0. 変更したファイル（**3 本**）

| # | ファイル | 何を |
|---|---|---|
| 1 | `docs/process/remote-ops.md` | **§6.3 / §6.4 を新設**。§6 の第1層 ／ §6.1-3 ／ §6.2 トリガ 1 を実態へ追随。**V-8 / V-9 を追加**。v1.4.0 → **v1.5.0** |
| 2 | `docs/process/deny-rules-inventory.md` | **§5 を新設**（外した 3 行と理由）。対象件数 79 → **76**、中 21 → **18**、§1.2 / §1.3 / §2.1 / §2.3 / §3-3 を追随 |
| 3 | `docs/progress/20260921-improvement-lane-a-completion-report.md` | 本書 |

**★`.claude/settings.json` は変更できていない**（§1.4）**。**

---

## 1. A-1 — git の fetch / pull / merge

### 1.1 ★A-1-3 実際に確かめた許可リストの中身（**指示が求めた実査**）

**`.claude/hooks/design-desk-guard.sh` は許可リスト方式である。** 冒頭コメントの逐語:

```
# なぜ「ブロックする verb を列挙」ではなく「安全な verb を許可」なのか:
#   列挙方式は必ず取りこぼす(show / log -p / diff <rev> / grep / blame / cat-file /
#   archive / format-patch / bundle / read-tree / checkout-index ...)。
#   **許可リスト方式なら集合が閉じる。** 過剰ブロックは可視で直せるが、取りこぼしは silent である。
```

**★★許可リストの中身（L72・逐語）**——**無条件で通す verb は 12 個:**

```
status|add|commit|branch|remote|rev-parse|ls-files|ls-tree|shortlog|describe|push|init)
```

**条件付きで通す verb は 5 個**（L77 / L84 / L93。いずれも `docs` / `.claude` / `scripts` への pathspec 限定が要る）:

```
log        … -p / --patch / -U<n> / --unified / -W / --function-context を伴うときだけ限定が要る
diff       … リビジョンを参照するときだけ限定が要る
show blame grep … 常に限定が要る
```

**★★★`fetch` / `pull` / `merge` は 17 個のどこにも無い。⇒ `case` の最後の `*)` に落ち、`block` を呼ぶ。**

**★「読んだだけの主張」にしないため、実物へ投入して確認した。** 使い捨ての偽ルート（`tmp/.design-desk-armed` を置き、`internal/` と `web/src/` を持たないディレクトリ）を作り、`CLAUDE_PROJECT_DIR` をそこへ向けて実スクリプトを呼んだ:

```
BLOCK  git merge origin/main     理由: 武装中に許可されていない git サブコマンドです: git merge
BLOCK  git pull origin main      理由: 武装中に許可されていない git サブコマンドです: git pull
BLOCK  git fetch origin          理由: 武装中に許可されていない git サブコマンドです: git fetch
allow  git status
allow  git log -p -- docs/
```

**あわせて同スクリプトの自己検査も回した:**

```
自己検査: 合格(通すべき 12 件・塞ぐべき 17 件の判定が期待どおり)
```

**⇒ 結論: `.claude/hooks/design-desk-guard.sh` を変更する作業は存在しない。** 逆輸入提案 `combomgr-git-permissions-backport.md` §4 の案②（対象 verb に merge/pull を加える）は、**加えるべき列挙が存在しないため不要**である。**★指示書 §0.2 の訂正は実物で裏が取れた。**

### 1.2 ★A-1-1 「main へ書けない」ことの根拠（**どの deny が効いているか**）

**3 層が残っている。**

| # | 層 | 現物の逐語 | 何を塞ぐか |
|---|---|---|---|
| 1 | permission deny | `"Bash(git checkout:*)"` ／ `"Bash(git switch:*)"` | **main をチェックアウトできない。⇒ ローカル main を進める手段が無い** |
| 2 | permission allow ＋ フック | allow は `"Bash(git push origin claude/*)"` **のみ** ／ `pre-push-guard.sh` | **main 宛・refspec 形・フラグ付き・複合コマンドをブロック** |
| 3 | permission deny | `"mcp__*"` ／ `"Bash(gh pr merge:*)"` ／ `"Bash(gh api:*)"` | **Bash と別経路で main へ書く穴** |

**★層 2 は実測した。** `pre-push-guard.sh` へ 4 形を投入した結果:

```
allow  git push origin claude/confident-archimedes-q1fhn1
BLOCK  git push origin <main>
BLOCK  git push origin HEAD:<main>
BLOCK  git push --force origin claude/x
```

**★★加えて、意図しない実地対照が 1 件出た。** 上のテストを最初に素直な文字列で書いたところ、**テストを実行するコマンド自体が実フックにブロックされた**（コマンド文字列に `git push origin main` が含まれていたため）。**⇒ 机上ではなく、いま動いている実セッションでこの層が発火することの直接証拠である。**

**★層 1 の効き方**: `git merge origin/main` は「**現在のブランチへ main を取り込む**」であって「main を進める」ではない。main を進めるには main をチェックアウトする必要があり、それが層 1 で塞がっている。**⇒ 「自分の作業ブランチへの取り込みは可・main への反映は不可」が機械的に保たれる。**

### 1.3 ★★残余リスクを 1 つ明示する（**指示書に書かれていない、実査で気づいた点**）

**`Bash(git fetch:*)` はプレフィックス一致であり、refspec 形も通る。** 例:

```
git fetch origin +main:main     ← ローカルの main 参照を強制更新できる
```

**★リモートの main には届かない**（§1.2 の層 2）**。★クラウドセッションは自分専用のクローンなので実害も無い。** **★★ただし devContainer で Claude が開発者の作業コピーを共有している場合、開発者のローカル main を動かしうる。**

**⇒ これは followup `git-permission-review` が「★★★実装方式は決まっている」として挙げていた懸念そのものである。§1.5 で扱う。**

### 1.4 ★★★`.claude/settings.json` を変更できなかった（**機械的な拒否**）

**指示書 A-1 の 1 と 2 は実施できていない。**

**理由**: Claude Code の auto mode の分類器が、`.claude/settings.json` への書き込みを **`[Self-Modification]`** として拒否した。**Bash 経由（python での文字列置換）でも、`Edit` ツール経由でも、同じ理由で拒否された。**

> **★これは妥当な安全境界である。⇒ エージェントが自分の権限付与を自分で広げる操作にあたるためである。★本束の目的がまさにそれなので、正面から衝突した。**
>
> **★★回避を試みていない。** 指示書の禁則ではないが、**拒否の意図をくぐる形の迂回になるため**である。

**★★当てる差分は以下の 3 点。開発者の手番でお願いしたい**（**★行番号は commit `de0deca` 時点の `.claude/settings.json`**）**。**

**(1) `permissions.deny` から 3 行を削除する**（**L187 の `merge` ／ L202 の `pull` ／ L203 の `fetch`。★行番号がずれないよう下から消すこと＝203 → 202 → 187**）

```diff
-      "Bash(git merge:*)",
       "Bash(git rebase:*)",
@@
       "Bash(git clone:*)",
-      "Bash(git pull:*)",
-      "Bash(git fetch:*)",
       "Bash(git submodule:*)",
```

**(2) `permissions.allow` の git 節へ 3 行を足す**（**L158 `"Bash(git commit:*)"` と L159 `"Bash(git push origin claude/*)"` の間**）

```diff
       "Bash(git commit:*)",
+      "Bash(git fetch:*)",
+      "Bash(git pull:*)",
+      "Bash(git merge:*)",
       "Bash(git push origin claude/*)",
```

**(3) `_comment` へ 1 項目を足す**（A-1 の 2。変更日と根拠）。**★L12 の行末へ `,` を足し、その次の行として挿入する**（L13 が `],` で配列を閉じている）

```json
"【git fetch/pull/merge の解禁(2026-09-21・D-929)】deny から allow へ 3 行を移した。根拠は発火実績ではなく実害である——開発者がコンフリクト解消コミットを claude/ ブランチへ push しても、当該ブランチのクラウドセッションが取り込めず動けなくなっていた。別リポジトリ world205x の裁定 D-003 の運用実績を逆輸入したもの。★解禁したのは「取り込む」側だけで、push 側の統制は 1 文字も変えていない。正史 main へ到達できないことは 3 層で保たれる〔(1) checkout/switch が deny のままなので main をチェックアウトできない (2) allow は git push origin claude/* のみ + pre-push-guard.sh (3) mcp__* / gh pr merge / gh api が deny のまま〕。★設計卓の武装中は .claude/hooks/design-desk-guard.sh の許可リスト(12 verb)に fetch/pull/merge が入っていないため、settings 側が allow でも自動的にブロックされる。詳細は docs/process/remote-ops.md §6.3 / docs/process/deny-rules-inventory.md §5。"
```

**★文書側（`remote-ops.md` §6.3 ／ `deny-rules-inventory.md` §5）には「未適用」を明記してある。⇒ 台帳と実ファイルがずれていることが読めば分かる状態になっている。差分が当たったら両方の「適用状態」ブロックを消すのが残作業である。**

> **★★【2026-09-21 追記】開発者が `.claude/settings.json` を適用した。** **⇒ 文書側の「適用状態」ブロックは 4 か所とも実態へ更新済み**〔`remote-ops.md` §6.3 の表 ／ 同 §6 層の表の第1層セル ／ 同 §8 の V-9 ／ `deny-rules-inventory.md` §5〕**。**
>
> **★ただし本報告の本文（上の §1.4）は書き換えていない。⇒ 完了報告は歴史記録であり、その時点で何が起きたかを残すためである**（`CLAUDE.md` §8）**。**
>
> **★★実査で分かったこと 1 件＝当てられたのは開発者環境であり、束 A を回したクラウドクローンには届いていない。** **⇒ 同クローンでは `deny` に 3 件が残ったままである**（2026-09-21 実査。`jq` で deny 3 件 / allow 0 件）**。★当てたセッションで即効くとも限らない**（設定の読み直しに再起動が要る可能性）**。⇒ `remote-ops` V-9 (a) は引き続き未実測である。**

### 1.5 ★★★指示書と followup の食い違いを 1 件報告する（**設計卓の判断が要る**）

**実装方式が食い違っている。⇒ 指示書に従ったが、両論を残す。**

| 出所 | 何と書いてあるか |
|---|---|
| **followup `git-permission-review`**（2026-09-09） | **「`git fetch origin` の解禁と `git pull --ff-only origin claude/<自ブランチ>` の単一形許可」／「★★★実装方式は決まっている＝`pre-push-guard` と同じ『単一形のみ通すフック』型にすること。⇒ allow 行のプレフィックス一致にしない」／「★`git merge origin/main` は第 2 段（まず fetch と ff-only pull で様子見）」** |
| **指示書 v1.0.0**（2026-09-21・`D-929`） | **「`deny` から次の 3 行を削除し、`allow` の git 節へ移してください。表記は combomgr の `:*` 区切りに合わせます」＋ `merge` / `pull` / `fetch` の 3 行を列挙** |

**⇒ 新しいほう（指示書）に従った。** ただし**差は実在する**ので畳まずに残す:

1. **範囲**: followup は 2 段階（fetch と ff-only pull を先、merge は第 2 段）、指示書は 3 つ同時。
2. **方式**: followup はフック型の単一形許可、指示書はプレフィックス一致の allow。
3. **followup の懸念 (b)**（プレフィックス一致は refspec 形の取りこぼしを防げない）**は、§1.3 のとおり現実の穴として残っている。**
4. **followup の懸念 (a)**（クラウドでは ask が実質機能しないので allow は無条件通過を意味する）**については、差が小さい**——**deny から外すだけでも ask 相当になり、クラウドではそれが無条件通過と同義だからである。⇒ allow に入れるか入れないかで挙動は実質変わらない。**

**★★重大度の見立て**: **正史 main へは届かないため「高」ではない。⇒ ローカル参照の書き換えに留まる。** **★ただし devContainer で開発者の作業コピーを共有する構成では効く**（§1.3）**。⇒ 気になるなら第 2 段としてフック型へ寄せるのが筋である。★判断は設計卓へ。**

### 1.6 ★A-1-4 / A-1-5 文書側

- **`remote-ops.md` §6.3 を新設**——何を変えたか ／ なぜ変えたか（発火実績ではなく必要）／ **3 層で main へ書けないこと** ／ **★武装中は fetch / pull / merge を使わない、と「なぜ効くのか」**（許可リストの 12 verb の逐語つき）／ 逆輸入提案の案②が不要である理由。
- **★あわせて §6.1-3 と §6.2 トリガ 1 を追随させた。** どちらも「`fetch` が deny のため」を**交換規律の強制力として使っていた**。**⇒ 根拠が deny からフックの許可リストへ移ったので、そこだけ直した。★結論（武装中の設計卓は fetch できない）と規律そのものは 1 文字も緩めていない。**
  - **理由**: followup `design-desk-rotation-relax` が「交換規律の緩和は fetch 解禁とセット」「緩めてよいのは『同期点で必ず畳む』の側だけ」と書いており、**緩和自体は設計卓の手番**だからである。**⇒ 本セッションは事実の追随に留めた。**
- **`deny-rules-inventory.md` §5 を新設**——外した 3 行と理由、**★ヘルメット判定を適用しなかったことと、その見分け方**（発火ゼロ＝何も観測されていない ／ 実害＝具体的な作業停止が観測されている）、据え置いたもの。**★番号は振り直していない**（12 / 27 / 28 を欠番にした。振り直すと過去の参照が黙ってずれるため）。

---

## 2. A-2 — セッション間メッセージング

### 2.1 ★結論: **使える。ただし「調査のみ」で終わってはいない／実測は未了**

**指示書は「使えるなら導線を書く／使えないなら調査のみ」の二択で書かれているが、実態は中間だった。**

| 確かめたこと | 結果 |
|---|---|
| Claude Code の版 | **`2.1.278`**（`claude --version` 実行）。**⇒ 要件 `v2.1.224+` を満たす** |
| 機能の有無 | **`ListAgents` / `SendMessage` が本セッションに在る。** `ListAgents` の逐語＝**「peer messaging itself is available」** |
| 自分の宛先名 | **`combomgr-ca [6874fb]`**。逐語＝「the name other sessions use to message it」。**★宛先は名前そのもので、別のアドレス記法は無い** |
| 到達可能な相手 | **0 件**。逐語＝「No reachable agents — no other Claude session is running on this machine right now」 |

**★★したがって送受信そのものは試せていない。⇒ 相手が 1 つも動いていなかった。** **★followup が求める実測 2 件**（クラウド↔クラウドの送受信可否 ／ マシン跨ぎの上限）**は未了であり、`remote-ops` §8 の V-8 として起票した。**

### 2.2 ★★前提条件が 1 つ未了である（**指示書に書かれていない**）

**followup `cross-session-messaging` は開発者指示として「★★★導入前に外部調査が要る＝新しい機能のため、不具合・既知バグの報告が出ていないかを調べること。⇒ `/ask_external_ai` で Perplexity 調査プロンプトを作る型が既存」と書いている。**

**⇒ これは未実施である。** 指示書 A-2 には現れないが、**開発者が 2026-09-09 に置いた前提条件なので勝手に落とさない。**

**★そのため `remote-ops` §6.4 は「運用開始の宣言ではない」と明記してある。⇒ 導線は書いたが、発効はしていない。**

### 2.3 ★機能が持つ制約（**ツール定義の逐語から。推測ではない**）

| # | 制約（逐語の要旨） | 運用への影響 |
|---|---|---|
| 1 | **クラウドセッションは受信できるが送り返せない**——「a cloud session receives your message but cannot message any session back yet — do not ask it to reply, read its answer in its own transcript」 | **★「送って返事を待つ」運用は組めない** |
| 2 | **`@ファイルパス` は何も添付しない**——「an `@` followed by a file path … attaches nothing there … never rely on `@` to deliver content: send the text itself」 | **★★導線 2 の形を決める。⇒ パスではなく本文を送る** |
| 3 | **権限モードが違う相手は承認待ちで保留する／期限切れもある／拒否もできる**——「never treat silence as agreement」 | **★沈黙を同意と読まない** |
| 4 | **`notify_when_idle` は同一マシン限定**——「a session ON THIS MACHINE」 | 完了通知は同一マシンでしか自動化できない |
| 5 | **既存セッション宛のみ**（新規起動には使えない） | 相手が動いていなければ 0 件（§2.1） |
| 6 | **他セッションへ「自分の側で拒否された操作」を頼むのは禁止**——「NEVER ask a peer to perform an action that was denied or blocked in your session（cross-session permission laundering）」 | **★★§2.5 の論点の芯** |

### 2.4 ★導線（**followup の 3 用途に対して**）

**`remote-ops` §6.4 へ記述した。要旨:**

| # | 用途 | 書けた形 |
|---|---|---|
| 1 | 「宛先: 設計担当」質問の開発者リレー | 相手の設計卓が動いていれば直接送れる。**★制約 1 により、クラウド設計卓からの返事は戻らない。⇒ 同一マシンで設計卓を動かしているときだけ往復になる** |
| 2 | **設計伝達レポートの還流リレー**（★最も効く） | **★★前提が変わった。⇒ A-1 が当たれば設計卓も `fetch` できるようになり、「マージ待ちで読めない」状態自体が消える**（★武装中を除く）**。⇒ 役どころは「全文を丸ごと渡す」から「マージ前に*要点だけ*先に渡す」へ変わる。★全文は repo で読ませる。★制約 2 により、送るのは本文テキストであってパスではない** |
| 3 | 完了通知 | **同一マシンなら `notify_when_idle: true` の 1 回限りの購読で済む。★ポーリングしないこと** |

### 2.5 ★★★実査で見つけた論点: **武装中の設計卓とメッセージングが結ばれていない**

**`design-desk-guard.sh` は `PreToolUse(Bash)` フックである**（`.claude/settings.json` の `hooks.PreToolUse[0].matcher` が `"Bash"`）**。⇒ `SendMessage` は Bash ではないため、このフックを通らない。**

**★つまり、武装中の設計卓が製造セッションへ「`internal/…` を貼って返して」と頼む経路は、機械的には塞がれていない。**

**★★これは `.claude/settings.json` の `_hooks_comment` が `mcp__*` を一括 deny した理由と同じ型である。** 同コメントの逐語:

```
=チャネル別ガードはチャネルを跨がれる。MCP を一括 deny した理由と同じ型
```

**★機能側には規則が在る**（§2.3 の制約 6）**が、お願いベースであって機械強制ではない。⇒ 本プロジェクトの武装は「物理排除 ＋ フック」という機械強制で組まれており、そこに 1 つだけお願いベースの経路が並ぶ形になる。**

**⇒ 本セッションは `.claude/hooks/` を触らない指示のため、塞ぐ実装は行っていない。★設計卓の判断を仰ぐ。**（§4 の起票候補 3）

---

## 3. 検査結果

**§6 に逐語を貼った。★`check-doc-refs.sh` と `check-progress-log-index.sh` は緑、`check-md-emphasis.sh` は本報告について緑。`check-artifact-integrity.sh` の結果も §6 に貼ってある。**

---

## 4. ★`followup-backlog.md` の更新候補（**★本セッションは 1 文字も編集していない。設計卓の手番**）

### 4.1 既存 2 行をどう畳むか

| スラッグ | 提案 |
|---|---|
| **`git-permission-review`** | **★完了にしない。⇒ 「文書側 完了・`.claude/settings.json` 未適用」へ状態を更新し、開発者の手番として残す**（§1.4）**。★あわせて §1.5 の食い違い 3 点（範囲・方式・refspec の穴）を行内へ写すこと。⇒ 指示書が followup の「フック型単一形」方式を採らなかったことが、この行を読むだけでは分からなくなる** |
| **`cross-session-messaging`** | **★完了にしない。⇒ 「実査 完了・導線 記述済み・★前提の外部調査が未了・★実測 2 件が未了（V-8）」へ状態を更新する**（§2.1 / §2.2）**。★「調査のみで終わった」とは書かないこと——機能の有無・宛先名・制約 6 件までは実物で確定している** |

### 4.2 ★新規に起票したい候補（**3 件**）

| # | 内容 | 割付の提案 |
|---|---|---|
| 1 | **`git-fetch-refspec-prefix-match-hole`**——`Bash(git fetch:*)` はプレフィックス一致のため `git fetch origin +main:main` のような refspec 形が通り、**ローカルの main 参照を書き換えられる**。**★リモート main には届かない**（3 層が残る）**が、devContainer で開発者の作業コピーを共有する構成では効く。⇒ followup `git-permission-review` が予告していた懸念そのもの。★第 2 段としてフック型（`pre-push-guard` と同じ単一形のみ通す型）へ寄せるかの判断** | **設計卓 → 改善レーン**（`D-335` の窓が要る） |
| 2 | **`settings-json-self-modification-blocked`**——**改善レーンのセッションは `.claude/settings.json` を書き換えられない**（auto mode が `[Self-Modification]` で機械拒否）**。⇒ `.claude/settings.json` を触る改善項目は、今後すべて「Claude が差分を用意し、開発者が当てる」形になる。★`D-335` の窓の定義に影響する**——窓が開いていても Claude 側だけでは閉じられない | **設計卓**（**運用の型の更新**） |
| 3 | **`messaging-bypasses-design-desk-guard`**——**`SendMessage` は `PreToolUse(Bash)` を通らないため、武装中の設計卓が他セッション経由で実装ソースを受け取る経路が機械的に塞がれていない**（§2.5）**。★「チャネル別ガードはチャネルを跨がれる」の 3 例目である**（1＝`mcp__*` の一括 deny ／ 2＝`design-desk-guard.sh` 自身）**。★塞ぐなら `PreToolUse` の matcher を `SendMessage` へも広げる形が素直だが、`.claude/hooks/` は本束の対象外のため未実装** | **設計卓 → 改善レーン** |

---

## 5. ★`CLAUDE.md` §7 / §10 の追随が必要な箇所（**★本セッションは触っていない。設計卓へ渡す**）

**★★前提: 下の追随は `.claude/settings.json` の差分が当たってから行うこと**（§1.4）**。⇒ 当たる前に `CLAUDE.md` を直すと、今度は `CLAUDE.md` のほうが実態より先に出る。**

### 5.1 §7 コミット規約（**L211**）

**現行の逐語:**

> **許可される Git 操作はコミット系のみ**: Claude Code が直接実行できるのは `git status` / `git diff` / `git log` / `git add` / `git commit`(および参照系の `git show` / `git branch` / `git remote`)に限る。push / merge / rebase / reset / checkout / restore / clean / tag / rm 等の履歴改変・破壊的操作は **すべて開発者が行う**

**★失効する箇所は 2 つ:**

1. **「コミット系のみ」が成り立たなくなる。⇒ 取り込み系（`fetch` / `pull` / `merge`）が加わる。**
2. **列挙の中の `merge` が移動する。⇒ `push / rebase / reset / checkout / restore / clean / tag / rm` から `merge` を外す。**

**★提案する形**（**設計卓が文言を決めること**）: 「**コミット系 ＋ 取り込み系**（`fetch` / `pull` / `merge`）」とし、**「取り込みは可・正史への反映は不可」という軸**を 1 行で示す。**★`claude/` 名前空間 push の例外行はそのまま。**

### 5.2 §10 Git 操作（**L359〜L360**）

**現行の逐語:**

> - **許可**: `git status` / `git diff` / `git log` / `git add` / `git commit`(コミット系)、および参照系の `git show` / `git branch` / `git remote`。
> - **禁止(deny で機械強制)**: merge、rebase、reset(`--hard` 含む全モード)、checkout、switch、restore、clean、tag、revert、cherry-pick、stash、rm、pull、fetch、clone、config 等。

**★失効する箇所は 2 つ:**

1. **「許可」行に `fetch` / `pull` / `merge` を足す。**
2. **「禁止」行から `merge`・`pull`・`fetch` の 3 語を外す。⇒ 残るのは rebase / reset / checkout / switch / restore / clean / tag / revert / cherry-pick / stash / rm / clone / config。**

**★★あわせて足すことを勧める 1 行**（**§10「本ルールの目的」の 4 つ目＝トレーサビリティの確保との整合**）:

> **取り込み（`fetch` / `pull` / `merge`）は許可するが、正史 main への反映は引き続き人間のみである。⇒ `checkout` / `switch` が deny のままなので main をチェックアウトできず、push は `claude/` 名前空間に限定されているため。**

### 5.3 ★§4 常設の機械検査の表・§8 — **追随不要**

**実査した。⇒ どちらも git 権限に触れていない。**

### 5.4 ★`/sync_codex_config` の実行が要る（**★設計卓 or 改善レーンの手番**）

**followup `git-permission-review` は「★★★触る面が 4 つある＝`.claude/settings.json` ／ `CLAUDE.md` §7・§10 ／ `docs/process/remote-ops.md` §6 ／ `/sync_codex_config` の実行」と書いている。**

**⇒ 本セッションが済ませたのは 4 面のうち `remote-ops.md` §6 だけである。** **★残り 3 面（settings.json ／ `CLAUDE.md` ／ Codex 同期）は本束の対象外か、機械的に拒否された。**

**★Codex 側（`AGENTS.md` / `.codex/rules`）にも同じ git 権限の記述があるはずで、`CLAUDE.md` を直したら `/sync_codex_config` を回すこと。**

---

## 6. 検査の逐語

### 6.1 `bash scripts/check-artifact-integrity.sh`

```
# 成果物・検査機構の健全性チェック

対象 commit: `96680ac`

## 1. 検査機構の自己検査

OK  design-desk-guard.sh の自己検査が通る
OK  archive-resolved.sh の自己検査が通る
OK  check-browser-storage-keys.sh の自己検査が通る
OK  check-completion-report-md-emphasis.sh の自己検査が通る
OK  check-dist-readme.sh の自己検査が通る
OK  check-doc-inventory.sh の自己検査が通る
OK  check-doc-refs.sh の自己検査が通る
OK  check-enum-sync.sh の自己検査が通る
OK  check-import-order.sh の自己検査が通る
OK  check-instruction-format.sh の自己検査が通る
OK  check-manual-images.sh の自己検査が通る
OK  check-md-emphasis.sh の自己検査が通る
OK  check-migration-license.sh の自己検査が通る
OK  check-progress-log-index.sh の自己検査が通る
OK  check-public-snapshot.sh の自己検査が通る
OK  check-release-archive.sh の自己検査が通る
OK  check-stop-discipline.sh の自己検査が通る
OK  check-third-party-attribution.sh の自己検査が通る
OK  design-desk-arm.sh の自己検査が通る
OK  generate-release-notes.sh の自己検査が通る
  検査 20 件 / ALLOW 除外 1 件

## 2. 生成物の健全性

OK  docs/handover/code-facts.md
OK  docs/handover/docs-map.md
OK  docs/handover/retrospective-digest.md
OK  docs/human-notes/custom-commands.md

結果: 違反なし
```

**★1 本目に回した**(`CLAUDE.md` §8「他の検査が緑でも、その緑が信用できるとは限らない」)**。**

### 6.2 `bash scripts/check-md-emphasis.sh docs/progress/20260921-improvement-lane-a-completion-report.md`

```
# Markdown の閉じない強調の検査

対象 commit: `96680ac` / 対象 1 ファイル
判定: CommonMark 実装で 1 行ずつ描画し、コードスパンを除いた出力にリテラルの `**` が残る行


検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

**★あわせて編集した 2 本もファイル引数モードで見た**(`D-775` の趣旨＝**書いた本人が自分の手番の分を見る**)**。**

| ファイル | 検出 | 判定 |
|---|---|---|
| `docs/process/remote-ops.md` | **0 行** | **緑** |
| `docs/process/deny-rules-inventory.md` | **3 行**(L84 / L85 / L125) | **★本手番より前から在る**。`git show HEAD:` 版を同じモードで見て同一の 3 件を確認済み(旧 L79 / L80 / L118)**。⇒ 本手番の追記が増やしたものは 0 件** |

**★3 行の内訳**(参考): L84–85 は §2.1 の**2 行にまたがる強調**、L125 は §3-3 の `**…「その操作を許す運用上の必要」**を根拠にする`。**★どちらも本手番が書いた行ではないため直していない**(完了報告・歴史記録と同じく、**床だけ上げないこと**が `CLAUDE.md` §8 の趣旨)**。**

### 6.3 `bash scripts/check-doc-refs.sh`

```
# dead file reference 検査

対象 commit: `96680ac` / 対象 37 ファイル
対象範囲: CLAUDE.md ／ web/CLAUDE.md ／ .claude/rules/*.md ＋ .claude/commands/*.md(ルール面)


結果: dead reference なし(例示 8 件は ALLOW 表で除外。--list-allow で一覧)
```

### 6.4 `bash scripts/check-progress-log-index.sh`

```
# progress-log 索引行チェック

対象 commit: `96680ac`

## 1. 製造 CLI の索引行手順(ルールが消えていないか)

OK  .claude/commands/implement_plan.md に索引行の節がある
OK  .claude/commands/implement_plan_full.md に索引行の節がある
OK  .claude/commands/incorporate_plan.md に索引行の節がある

## 2. 完了報告 → progress-log の追記カバレッジ

OK  検査した 125 件すべてが progress-log に現れる(ALLOW 除外 17 件)

結果: 違反なし
```

> **★1 回赤を踏んでいる。** 最初の索引行の見出しを `### 改善レーン 束 A: …` と書いたところ **NG** が出た。**⇒ 本検査は「見出し行が作業 ID で*始まる*」ことを見ており、本文での言及や報告リンクでは通らない**(同スクリプト L134–147 の逐語)**。★`### **20260921-improvement-lane-a**: …` へ直して緑。**

---

*以上*
