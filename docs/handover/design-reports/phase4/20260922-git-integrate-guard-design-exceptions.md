# 設計伝達レポート（例外レポート） — git 取り込み系の単一形ゲート ＋ 束 A/B/C 仕上げの残件

| 項目 | 内容 |
|---|---|
| **対象** | **親チャット（設計卓）** |
| **発信** | 仕上げセッション Claude Code（製造の立場。2026-09-22） |
| **指示書** | **無し**（開発者との対話で承認。`tmp/` の引継ぎ書 2 本 ＋ 開発者のレビュー指摘） |
| **実装コミット** | ブランチ `chore/improvement-ABC-finishing`（**開発者のブランチ。push していない**）／ 起点 `65d7cae7`（束 A/B/C マージ後）／ 本件＝`1052afa2`（フック ＋ 規約）。仕上げ全体は `7302805f`〜 |
| **関連** | progress-log `20260922-improvement-lane-abc-finishing` 節（仕上げの原稿）／ 同 `20260922-git-integrate-guard` 節（本件）／ `docs/process/remote-ops.md` **v1.6.0** §6.3 ／ `docs/process/deny-rules-inventory.md` §5・§5.1 |
| **源泉** | 同一セッション内で生成（実測を反映済み） |

本書は **①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題**に絞る。

**★設計卓が把握していない変更が 3 系統ある**——(A) **git 取り込み系のフック**（開発者の懸念から同日に承認・実装）／ (B) **束 A/B/C 仕上げと段 B**（`AGENTS.md` の分冊・`CLAUDE.md` の縮小・検査 4 本の追随）／ (C) **開発者レビューで入った修正 5 件**（§0）。**(B) の原稿は progress-log に置いてあり、本書 §4 はそれを*失わないため*に全文を再掲する。**

---

## §0 追補 — 開発者レビュー（2026-09-22）で入った修正 5 件（**設計卓が把握していないもの**）

| # | 何を | どこ | 設計卓への意味 |
|---|---|---|---|
| 1 | **「ヘルメット判定」は本プロジェクト固有語**であり一般用語ではない、と出所の比喩（開発者・2026-08-11 監査 C3）ごと明記 | `deny-rules-inventory.md` 定義行の直後（`83bed65e`） | 語の定義はこの台帳が正本。他所は参照のみ |
| 2 | **`Write(...)` 形の deny 6 行を削除**（開発者）。`Edit(path)` 形しか照合されず、保護は `Edit(...)` 9 行が最初から持っていた。起動警告 6 → 0 を実測 | `.claude/settings.json` ／ 台帳 **76 → 70 件**・高 58 → 52・**§5.1** 新設（`3645d2da`） | 起票候補 `settings-json-write-deny-rules-ineffective` は**解消済み**で記録。★ヘルメット判定は照合されない規則には適用しない、と台帳に明記 |
| 3 | `git-integrate-guard.sh` が **detached HEAD** でも取り込み系を止めるように（自己検査 通す 11・塞ぐ 20） | `.claude/hooks/`（`7b359141`） | §3 の判断 2 に「detached HEAD」が加わる |
| 4 | `human-notes/codex/README.md` §2 の「`CLAUDE.md`＝Git 権限の暫定残置」を移設後の実態へ | codex README（`4c2c9cbe`） | 同期ルール側の失効を潰しただけ |
| 5 | **`roles-and-routing.md` 開発者の特記へ追記**（開発者要求）＝「並列タスクが増え規模も大きくなったため、プランモードの質問前や完了時に作業内容・目的・前提・結果の詳しい説明を求めることがある。理解が追い付いていない可能性もあるので提案への指摘も歓迎する」 | `docs/handover/roles-and-routing.md` L47（`5f88b7ef`） | **★設計卓が指示書・投入プロンプトを書くときの前提が 1 つ増えた**——ID だけで作業を指すと開発者側で紐づかない。計画提示・完了時に「作業 ID ＋ 題 ＋ 目的 ＋ 前提」を添える運用へ寄せること（製造 CLI の型へ落とすかは設計卓判断。本手番では受け側の行は足していない） |

**★束 D との交点**: `roles-and-routing.md` は束 D も触る（`### 観測担当` 節の新設・「案」）。**別箇所であり `git merge-tree` で衝突 0 を確認済み。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

**なし。** アプリ本体（`internal/` ／ `cmd/` ／ `migrations/` ／ `web/src/`）の差分は 0 バイト。CHANGE 0 本・マイグレ 0 本・新規依存 0。

---

## §2 契約・設計に反する独自判断（★裁定が要る・3 件）

### §2-1 ★★followup `git-permission-review` の方式指定を「両方」で決着させた

| 出所 | 何と書いてあったか |
|---|---|
| followup（2026-09-09） | 「実装方式は `pre-push-guard` と同じ『単一形のみ通すフック』型にすること。⇒ allow 行のプレフィックス一致にしない」「`git merge origin/main` は第 2 段」 |
| 指示書 v1.0.0（束 A・`D-929`） | 「deny から allow へ 3 行を移す。`:*` 区切り」＋ 3 つ同時 |
| **本手番（開発者承認 2026-09-22）** | **allow はそのまま残し、フック `git-integrate-guard.sh` が*上から*単一形に絞る。** ⇒ 「allow のプレフィックス一致にしない」という followup の逐語には反するが、**通る形は followup が求めた単一形と同じ**になる |

**⇒ 裁定を請う**: この形（allow ＋ フック）を `git-permission-review` の最終形として受理するか。★受理なら同行の「食い違い 3 点」のうち (2) 方式 と (3) refspec の穴 は決着し、(1) 範囲（2 段階 vs 3 同時）だけが「3 同時で着地・フックで第 2 段相当の絞りを付けた」として残る。

### §2-2 ★束 A プロンプト v2.0.0 の「`CLAUDE.md` を直す」より一歩進めた（開発者承認済み）

`CLAUDE.md` の Git 権限 2 ブロックを直して残すのではなく、**`AGENTS.md` §7・§10 へ移し、`CLAUDE.md` は `@AGENTS.md` ＋ 位置づけ注記のみ**にした。`CLAUDE.md` 自身が「別束の着地後に設計卓が移す」と宣言していた暫定状態を、段 B（`AGENTS.md` の再構成）と同じ手番で閉じた。**★計画承認の形で開発者が確定**（2026-09-22）。

### §2-3 ★`scripts/` と `.claude/hooks/` を触った（`D-335` の窓＝実装レーン 0 本）

束 A のプロンプトは `.claude/hooks/` を触らないと定めていたが、本件は**別の承認**（開発者の懸念への回答）で新設したもの。触った検査＝`check-doc-refs.sh` ／ `check-doc-inventory.sh` ／ `check-stop-discipline.sh` ／ `check-progress-log-index.sh` ／ `check-artifact-integrity.sh`（走査対象の追加のみ）。束 D も同じ窓で `scripts/` を触っている（交点 0＝束 D へ回答済み）。

---

## §3 製造の判断（フックの設計）

| # | 判断 | 理由 |
|---|---|---|
| 1 | **通す形を 5 つに固定**（`git fetch origin` ／ `git pull --ff-only origin <自ブランチ>` ／ `git merge --ff-only origin/<自ブランチ>` ／ `git merge [--no-edit] origin/main` ／ `git merge --abort`） | 取り込み元を `origin/main` と `origin/<自ブランチ>` の 2 つに限れば、他レーン・廃棄済み・実験ブランチは*原理的に*入らない。`--abort` は塞ぐと手詰まりになる |
| 2 | **`main` 上では全部止める** | devContainer で main をチェックアウトしたまま Claude を動かすと、checkout の deny では止まらない（既に main に居る）。ローカル main への merge を封じる唯一の層 |
| 3 | **未解決マージ中は `--abort` 以外を止める** | マージの上にマージを重ねない |
| 4 | **Stop フック `merge-state-check.sh` を 3 層目に** | 「コンフリクトは解決せず abort して報告」の規則が守られなかったときの検出器。`stop_hook_active` で 1 回だけ止める |
| 5 | **`.claude/settings.json` の登録は開発者へ** | `[Self-Modification]` で Claude 側から当てられない（束 A の実測と同じ形）。登録前は自然言語ルールのみが効く |
| 6 | **`.codex/hooks.json` へは載せない** | Codex は fetch / pull / merge が forbidden のまま（`/sync_codex_config` 済み）。載せる対象が無い |
| 7 | **`check-artifact-integrity.sh` の走査対象へ両フックを追加** | 自己検査（通す 11・塞ぐ 20 ／ 4 件）が壊れたら赤になる |
| 8 | **標準の流れ**＝レビュー → 承認 → `merge origin/main` → コンフリクトは開発者が解消して push → `pull --ff-only` | 開発者の逐語「変更分をレビューし merge を承認してから、コンフリクト解消マージ」をそのまま手順にした |

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 `followup-backlog.md` の更新候補（本件で増減したもの）

| スラッグ | 提案 |
|---|---|
| **`git-fetch-refspec-prefix-match-hole`**（束 A の起票候補） | **★解消済み**（`git-integrate-guard.sh`・登録と実機対照まで 2026-09-22 に完了）。起票は「解消済み」で記録 |
| **`git-permission-review`**（§CK） | §2-1 の裁定に従って畳む。4 面完了は変わらない |
| ~~新規候補 `git-integrate-guard-registration-pending`~~ | **★起票不要になった**——登録（PreToolUse / Stop）と実機対照は 2026-09-22 に同日で済んだ（§4-3 #1・#2）。`git-fetch-refspec-prefix-match-hole` は「解消済み」で記録してよい |

### §4-2 ★★束 A/B/C 仕上げの原稿（progress-log `20260922-improvement-lane-abc-finishing` 節の再掲。**失わないため**）

**既存行の更新候補**

| スラッグ | 提案する状態 |
|---|---|
| `git-permission-review`（§CK） | **4 面すべて完了**〔settings＝開発者適用 2026-09-21 ／ `remote-ops` §6＝束 A ／ `AGENTS.md` §7・§10＝2026-09-22 ／ `/sync_codex_config`＝2026-09-22〕。行内へ食い違い 3 点を写す（§2-1 参照）。V-9 (a) は devContainer 面で実測済み・`claude/` クラウド面は未実測 |
| `cross-session-messaging`（§CK） | 実査 完了・導線 記述済み・**外部調査 完了**（2026-09-22。`docs/progress/20260922-claude-code-cross-session-messaging-issues-report.md`）・実測は V-8 (a) がクラウド↔クラウド不在（`#92540`）の確定で畳まれ、残るのは同一マシン内と Remote Control 経由の 2 面。**運用開始の判断**（「sent ≠ delivered」「名前だけで宛先を信頼しない」を導線へ折り込む）は設計卓 |
| `claude-md-to-agents-md-unification`（§DR） | 段 1・2 実施済み（束 C）。段 3 の前提＝`web/CLAUDE.md` が在ると `web/` 配下で `AGENTS.md` が読まれない。2026-09-22 に `CLAUDE.md` は `@AGENTS.md` ＋ 注記のみへ。様子見の終了条件は未決 |
| `codex-skill-rename-unverified`（§BM） | **閉じられる**——`/sync_codex_config` 実行済み・`ipf` / `rsch` の Codex 実機確認は 2026-09-22 に開発者が実施して解決 |
| `design-desk-rotation-relax`（§CK） | 先行条件 `git-permission-review` が完了。V-7 は未計測のまま |

**新規起票の候補**

| 候補 ID | 要点 | 割付案 |
|---|---|---|
| `git-fetch-refspec-prefix-match-hole` | **★本件で解消**（§4-1） | — |
| `settings-json-self-modification-blocked` | 改善レーンのセッションは `.claude/settings.json` を書けない。`D-335` の窓の定義に影響 | 設計卓 |
| `messaging-bypasses-design-desk-guard` | `SendMessage` は `PreToolUse(Bash)` を通らない。外部調査でも「権限ゲートは送信側の自己申告」と裏付け | 設計卓 → 改善レーン |
| `check-doc-refs-misses-agents-md` | **解消済み**（TARGETS へ `AGENTS.md`・`rules-*.md`） | — |
| `check-stop-discipline-targets-claude-md-only` | **解消済み**（`AGENTS.md` へ向けた） | — |
| `settings-json-write-deny-rules-ineffective` | **解消済み**（開発者が 6 行削除・`deny-rules-inventory` §5.1） | — |
| `command-validation-block-duplicated-across-4-clis` | 製造 CLI 4 本の逐語重複・延べ 518 行。停止規律・md-emphasis の重複は検査が要求するので削らない | 開発者判断 |
| `followup-backlog-13-rows-unescaped-pipe` | 束 B 完了報告 §2.2 の 13 行（`\|` エスケープ／末尾追記の畳み込み） | 設計卓 |
| `progress-log-index-check-env-dependent-m19-04` | 同検査が devContainer で赤・クラウドで緑だった。パターン側は直した。環境差の原因は未特定 | 記録のみ |

**段 B の判断記録**（裁定行の原稿）: 置き場＝`docs/process/rules-*.md`（案 3）。TYPES へ `^rules-[a-z0-9-]+\.md$` を登録（開発者承認 2026-09-22）。不採用＝`docs/rules/`（§10.Y の新種承認 ＋ 在庫検査の走査対象外）／ `AGENTS.md` 内小節（毎ターンの文脈量が減らない）／ `.claude/rules/`（Codex が読まない）。

### §4-3 ★★開発者の手番に残るもの（順序に意味がある。**このリストが正**）

| # | 何を | 状態 |
|---|---|---|
| 1 | **`.claude/settings.json` へ hook を登録**（`hooks.PreToolUse[0].hooks` に `git-integrate-guard.sh`、`hooks.Stop` の 3 要素目に `merge-state-check.sh`。逐語は本書末尾） | **済**（2026-09-22 開発者。PreToolUse 3・Stop 3） |
| 2 | 登録後、他ブランチ宛の merge を 1 回打って exit 2 を確かめる（実機対照） | **済**（2026-09-22。新セッションで存在しないブランチ名宛の merge を打たせ、git に届く前に「git-integrate-guard: ブロックしました」で止まった。★同日、本セッションでも設定が即時反映され、コミット本文に取り込みコマンドの文字列を含めただけでブロックされた＝`pre-push-guard` と同じ「本文引用の罠」。回避はファイル経由の `git commit -F`） |
| 3 | **`chore/improvement-ABC-finishing` を `main` へマージ**（settings.json の変更 `50d7b751` も含め、`main` にはまだ入っていない） | 未（レビュー中） |
| 4 | **V-9 (a) のクラウド面実測**（マージ後に Claude Code on the web で `claude/` セッションを起こし `git fetch origin` → `git merge origin/main`。結果は `remote-ops.md` V-9 へ） | 未 |
| 5 | **設計卓の手番: followup-backlog の畳み込み**（§4-1・§4-2 の原稿。設計卓は main から起こす＝マージ後） | 未 |
| 6 | 束 D 着地後: `docs/process/rules-machine-checks.md` へ `check-release-extraneous.sh` の行を 1 本（★スクリプト本体が先） | 未（束 D 待ち） |
| 7 | `tmp/claude-code-cross-session-messaging-issues.md` と `tmp/20260922-cross-session-messaging-perplexity-prompt.md` の削除（結果は repo 側へ登録済み・プロンプトは役目を終えた） | 未 |
| 8 | （任意）`code-facts.md` の再生成（差分 2/1082・急がない） | 未 |

**未確定のまま記録に残るもの**: V-8 の実測 2 面（同一マシン内 ／ Remote Control 経由）／ `messaging-bypasses-design-desk-guard` ／ `command-validation-block-duplicated-across-4-clis` ／ 台帳 13 行 ／ `claude-md-to-agents-md-unification` 段 3。

### §4-4 停止時記録（§J）

**なし。** 上限に達しておらず、承認された射程を完了した。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 65d7cae7..HEAD -- internal/ cmd/ migrations/ web/src/` → **空**
- `docs/handover/followup-backlog.md` ／ `docs/process/parallel-board.md` → **差分なし**（`D-838`）
- `docs/design/` → **差分なし**
- `.claude/settings.json` → 本件では**差分なし**（同日の `Write(...)` 6 行削除は開発者の手番・別コミット `3645d2da`）
- `.codex/**` → 本件では差分なし（`/sync_codex_config` は別コミット `e7e47eaf`）
- 各束の完了報告本文 → **書き換えていない**（歴史記録）
- 常設検査: `check-artifact-integrity`（両フックの自己検査を含む）／ `check-doc-refs`（46 ファイル）／ `check-stop-discipline` ／ `check-progress-log-index`（127 件）／ `check-completion-report-md-emphasis` ／ `check-doc-inventory`（新種 0＝既存 2 件のみ）／ md-emphasis（触ったファイル全数・新規行 0 件）→ **すべて緑**

---

## §6 CHANGE 起票のたたき台

**なし。** 設計書に触れる変更は無い。

---

## §7 教訓（`retrospective-log` 行き・親は読まなくてよい）

- **allow の緩和は、必ず「単一形のみ通すフック」と対で入れる。** push（2026-07-20）でそうしたのに、fetch / pull / merge（2026-09-21）では allow だけが先行し、翌日に開発者の懸念で追随した。followup が方式を指定していたのに指示書がそれを落としていた＝指示書と followup の食い違いは製造が報告したが、設計卓の受理前に運用に入った。
- **「機械が照合しない規則」は存在しないのと同じ。** `Write(...)` 6 行は 1 か月以上、警告を出しながら何も守っていなかった。起動時の警告は読む。
- **検査の環境差は検査側で吸収する。** `check-progress-log-index.sh` の赤／緑がクラウドと devContainer で割れた。原因を追うより、どちらでも同じ判定になる許容列に直すほうが安い（原因は記録のみ）。

---

## 付録: `.claude/settings.json` へ足す逐語（開発者の手番）

`hooks.PreToolUse[0].hooks` 配列（`matcher: "Bash"`。`design-desk-guard.sh` の直後）:

```json
      {
        "type": "command",
        "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/git-integrate-guard.sh\"",
        "timeout": 10
      }
```

`hooks.Stop` 配列（現状は `stop-test.sh` と `notify-bell.sh` の 2 要素。**3 つ目の要素**として末尾へ）:

```json
    {
      "hooks": [
        {
          "type": "command",
          "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/merge-state-check.sh\"",
          "timeout": 10
        }
      ]
    }
```

検証: `jq empty .claude/settings.json` ／ `jq '.hooks.PreToolUse[0].hooks | length'` が 3 ／ `jq '.hooks.Stop | length'` が 3 ／ 新しいセッションで `git merge origin/claude/xxx` が「git-integrate-guard: ブロックしました」で止まる。

---

*以上。*
