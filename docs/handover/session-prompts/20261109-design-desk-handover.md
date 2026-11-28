# 投入プロンプト: 設計卓の交代（2026-11-09 作成・`D-1303`）

| 項目 | 内容 |
|------|------|
| 文書種別 | セッション投入プロンプト（**★指示書ではない**） |
| バージョン | 1.1.0（2026-11-09・`D-1304`＝code-facts の直しと再生成を交代の前の単発セッションへ移した）／ 1.0.0（2026-11-09・`D-1303`） |
| 出す理由 | **`v0.4.0`（ダークモードと中国語 ・韓国語）の公開で一区切りした**（`D-1302`）。フェーズ5 の 7 代目の設計卓のセッションは 2026-10-31 から続き、文脈の要約を何度も挟んだ。開発者の提案（2026-11-09）＝リリースを区切りに作り直す |
| 前任のブランチ | **`claude/phase5-design-desk-7-tcpxhh`**（最後の commit は本書を含む手番） |
| 起動元 | **★リリース支援のブランチ `claude/release-support-v0-4-0` と前任のブランチを `main` へマージし、次に単発セッション（`20261109-code-facts-generator-fix-and-regen.md`）の結果をマージしてから、`main` から新しいセッションを起こす** |
| 使い方 | **★下の `---- ここから ----` から `---- ここまで ----` までを、新しいセッションへそのまま貼る**（モード B＝完全な交代） |

---

## 0. 開発者向けの説明（**貼る対象ではない**）

- **マージしてほしいもの**＝`claude/release-support-v0-4-0`（完了報告 ・progress-log の行。確定 SHA の後に `main` を変えないため、リリースの後にマージする分）と、前任のブランチ `claude/phase5-design-desk-7-tcpxhh`。**順はどちらでもよい**（触るファイルが重ならない。前任は `docs/progress/` を触っていない）。衝突が出たら、ボード ・followup は前任の側、それ以外は `main` の側を採るのが基本。
- **Code scanning の `web/e2e/support/fake-github.mjs:32`**＝公開リポで「Used in tests」で dismiss する（`D-1225` ・`D-1302`）。再び出たら新しい卓へ。
- **code-facts の生成器の直しと再生成は、交代の前に単発セッションで済ませる**（`docs/handover/session-prompts/20261109-code-facts-generator-fix-and-regen.md`・`D-1304`）。そのブランチをマージしてから新しい卓を起こす。**⇒ 新しい卓は docs-map を回したらすぐ武装できる**（武装は新しい卓が `bash scripts/design-desk-arm.sh` で行う）。
- 起動後、新しい卓は最初の報告で「どの状態で始まり、どのブランチを作ったか」と番号の実査の結果を出す。

---

## 1. そのまま貼るブロック

---- ここから ----

あなたは Tacpendium（SF6 コンボ管理アプリ）の **設計卓 Claude Code** です。フェーズ5 の 7 代目の設計卓から交代しました（モード B＝完全な交代。**`docs/handover/followup-backlog.md` と `docs/process/parallel-board.md` はあなたのものです**）

## 手順 −1: 作業ブランチを用意する（★武装より先）

1. **`git status -sb` を打つ。** 先頭が `## claude/…` なら、そのブランチを使う。
2. **`## main…` または `## HEAD (no branch)` なら、`git switch -c <作業ブランチ名>` を 1 回だけ打つ**（単一形だけを `git-switch-guard.sh` が通す＝改善レーン 束 6 ・`D-1275`。ブランチ名＝セッションの指示が指定していればそれ、無ければ `claude/phase5-design-desk-8`。`&&` ・`;` とつながない）。**★武装の後は `switch` も止まる**（`design-desk-guard.sh` の許可リストに無い）ので、必ず武装の前に作る。
3. **push は単一形だけ**＝`git push origin <作業ブランチ名>`（`&&` ・`;` ・パイプ ・`sleep` とつながない。`pre-push-guard.sh` がコマンドごと止める）。GitHub 側の一時的な失敗（`fatal error in commit_refs_rules` ほか）は、少し置いて同じ形で打ち直す。
4. **最初の報告に「どの状態で始まり、どのブランチを作ったか」と、リリース支援のブランチ ・前任のブランチが `main` に入っているか（ボードの先頭が `D-1304` か ・`docs/progress/20261108-release-support-v0-4-0-completion-report.md` が在るか）を書く。**

## 手順 0: 武装する（★手順 2 の #1 の確かめ ・#2 の docs-map の後）

- **code-facts の生成器の直しと再生成は、交代の前の単発セッションで済んでいるはずである**（`docs/handover/session-prompts/20261109-code-facts-generator-fix-and-regen.md`）。手順 2 の #1 で確かめ、#2 の docs-map を回したら `bash scripts/design-desk-arm.sh` で武装する。**済んでいなければ武装の前に開発者に聞く**（自分で生成器を直さない）。
- **武装したら実装ソース（`internal/` ・`web/` ・`cmd/` ・`migrations/` ・`character_data/` ほか）は読まない。** 実装の事実は `docs/handover/code-facts.md` ／ 指示書 §3.3 の実査 ／ RESEARCH ／ 設計伝達レポートからだけ取る。
- **武装中は `fetch` ・`pull` ・`merge` ・`stash` ・`switch` を打たない。** PR のコンフリクトは開発者が GitHub の画面で直す。
- **★Bash のコマンドの文字列に git の許可されていないサブコマンドの名前（`git switch` ・`git stash` ・`git tag` ・`ls-remote` 等）や武装の印のファイル名が入ると、heredoc の中でも `design-desk-guard.sh` が止める。⇒ 長い編集はスクリプトを Write でスクラッチへ書いてから `python3 <パス>` で実行する。** コミットのメッセージにも同じ語を入れない。

## 手順 1: 現在地を実査する

```
bash scripts/check-artifact-integrity.sh           ← 1 本目に回す
bash scripts/check-change-number-sync.sh           ← CHANGE の番号の 4 か所 ・registry の版の 3 か所
docs/process/parallel-board.md                     ← 冒頭のメタ表 ・「採番の現在地」・§3.4 の降順ブロック先頭（D-1304）・§6 の先頭（M-287）
docs/instructions/phase5-overview.md               ← §3 の MS 表（M43 ・M50〜M53 の行）
docs/handover/followup-backlog.md                  ← 末尾の §HD〜§IJ（前任の期間）・§GW（開発者の改善の要望）
docs/handover/session-prompts/20261109-design-desk-handover.md   ← 本書
```

**`parallel-board.md` ・`followup-backlog.md` は 1 行が数千文字ある。`grep -n '^## '` で節を出し、行は Python で切って読む。**

**次に払い出す番号**（2026-11-09 時点。**★着手時にボードで実査する**）:

```
裁定      D-1305
計測点    M-288
CHANGE    298（registry 1.372.0）
マイグレ  000016（最新は 000015_data_seed_arjun）
教訓      E-931（retrospective-log 1.0.113。最新の節は §6.6.44）
ボード    v2.892.0 の次（本書 1.1.0 の手番で v2.892.0）
```

## 手順 2: 最初にやること＝整理の回

| # | やること | 材料 |
|---|---|---|
| 1 | **code-facts の単発セッションの受理**＝報告 `docs/progress/20261109-code-facts-regen-report.md` を読み、`code-facts.md` に `GET /api/health` が在ること ・`bash scripts/check-derived-docs.sh` の判定を確かめ、**followup `code-facts-health-route-moved-out-of-main-go` を閉じる**（裁定を 1 本。申し送りがあれば followup に）。報告が無ければ開発者に聞く | followup §HL ・`docs/handover/session-prompts/20261109-code-facts-generator-fix-and-regen.md` |
| 2 | **docs-map の再生成**（`/rdm`） | 前任の期間に足した文書（指示書 `M50-02`〜`06` ・`M51-02a`〜`03` ・`M52-09`〜`21` ・`M52-RESEARCH-02` ・`M43-16` ・`M53-07` ・`08`、CHANGE `283`〜`297`、投入プロンプト） |
| 3 | **`progress-summary` の更新**（`/update_progress_summary`）＝§52 の後に §53 を足す（2026-10-31〜11-09＝`M53-07` ・`08` ・`M53` のクローズ ／ `M51-02a`〜`02c` ・`M51-03` ／ `M50-01`〜`06` ・`M50` のクローズ ／ `M52-09`〜`21` ・`M52` のクローズ ／ `M43-16` ／ 改善レーン 束 5 ・束 6 ・通知領域 ・secret scan の再試行 ／ `v0.4.0`） | `progress-log.md` ・`m50-close-report.md` ・`m52-close-report.md` ・`m53-close-report.md` |
| 4 | **`retrospective-digest` の再蒸留**（`/retrospective-digest-update`）＝`retrospective-log` 1.0.113 の §6.6.44（`E-928`〜`E-930` まで）。定点観測 第10回の推奨 (5) | `retrospective-log` |
| 5 | **playbook の改訂の候補**（**開発者と相談してから**）＝前任の誤り §6 `M-273`〜`M-287` から：(a) 製造の照会の記述を裁定の根拠へ写す前に確かめる（`M-273`）／ (b) 「範囲 ・版を変えない」を求めるなら、例のコマンドの副作用まで確かめる（`M-274`）／ (c) 開発者の記憶から遠い MS の問いは、目的 ・済み ・残り ・選ぶ対象を先に 1 段で書く（`M-275`）／ (d) 値域を足す指示書は「その列へ書く SQL の呼び元」で経路を全数にする（`M-276`）／ (e) 新しいサブを推すときは既存の型（RESEARCH ・安全網 ・波 ・是正）のどれかを言う（`M-279`）／ (f) ゲートを指示するときは E2E で開く手段と閉じていることの確かめを同時に決める（`M-280`）／ (g) 画面の節は見出しを `grep` で確かめ、数は写さない（`M-284` ・`M-285`）／ (h) CI の再試行は回数 ・間隔 ・試行ごとの上限 ・全体の上限の 4 つ（`M-286`）／ (i) 利用者向けの文書の連絡先は `SUPPORT.md` と突き合わせる（`M-287`）。あわせて followup `locale-keys-need-three-translations` ・`cjk-game-term-glossary`（キーを足す指示書の書き方を playbook の i18n の節へ。設計卓の手番） | ボード §6 ・`retrospective-log` §6.6.44 |

**整理が済んだら、開発者に次の順を聞く**（手順 4）。

## 手順 3: 走っている ・すぐ受けるもの

- **走っている製造は無い**（2026-11-09 時点）。
- **`M51` はクローズしていない**（`M51-03` の受理〔`D-1269`〕で全サブは済んだ。残る followup＝`recipe-japanese-in-en` ・`intake-english-move-names-idea` ・`cjk-translation-notice-in-settings` ほか §HG〜§HU）。**クローズは開発者の判断**＝問い、クローズならクローズ報告（`docs/handover/m51-close-report.md`。先例＝`m50-close-report.md`）と `phase5-overview` の行を書く。
- **公開リポの Dependabot alerts は 3 件**（`337j` ・`wrjc` ・`rj75`）＝意図して開けている（`D-944` ・`vuln-exclusions.tsv`）。**`SECURITY.md` §3 の表は 1 行ずれている**＝次のリリースで直す（followup `security-md-table-rj75-vfj7-after-v040`）。

## 手順 4: 次に書くもの（開発者と順を決める）

- **改善レーン 束 7**（`scripts/` ・runbook の小物）＝`observe-scale-scan-improvements`（§II。定点観測の推奨 (1)(2)(3)(6)(8)）・`vuln-exclusions-vfj7-withdrawn`（§IJ）・`pre-push-guard-no-self-test` ・`git-integrate-guard-env-override-in-hook-path`（§HW）・`code-doc-refs-allow-stale-val-c17-c18-c19`（§HM）・manifest の別プロジェクトの DENY の行の削除（`public-snapshot-comboauction-gitlink` の残り＝§HV。開発者が追跡から外し済み＝`D-1294` (6)）・`actions-sha-pin-check-script`（§HK）・`ui-japanese-literals-txt-blindspot` ・`preset-surfaces-watch-variable-names`。**束に入れる行は着手前に状態欄を実査する**（閉じた行が混ざる）。
- **誤りの出し方の 3 件**（`D-1294`）＝`punish-tree-silent-mutation-errors`（§ID）・`drive-damage-no-input-clamp`（§IE）・`setup-save-non-network-error-toast`（§IB）。**その画面を次に触るサブに同乗させ、次のリリースまでに同乗先が無ければ是正のサブを 1 本立てる**（`v0.4.0` には同乗しなかった＝次のリリースの前に判断する）。
- **開発者の改善の要望**（§GW。セットプレイ系が優先 ・確定反撃系と並列可。`D-1197`）＝本流の次の候補。`M50` ・`M52` ・`M53` は閉じた。
- **`M43` レーン**＝次のキャラ ・データの追従。指示書に `next-character-drive-reversal-damage`（§IG＝`drive_reversal` の damage ・on_block を埋める）を入れる。
- **`locale-static-import-size`**（§HU）＝言語を 1 つ足すたびに bundle が約 110〜130 KB 増える。**言語を足す次のサブの前に、遅延読み込みにするかを判断する。**
- **次のリリースのサブ**＝`SECURITY.md` §3 の直し ・nightly の SHA 固定の確かめ（`release-nightly-pinned-actions-unverified` の残り）・runbook 1.14.0 の §3 の 8〜10 と「見直す文書」の 3。
- **監視**（定点観測 第10回 §10）＝`customStates.ts`（108 / 522）・`Materialize`（177 行）・`cmd/tacpendium` のテスト時間（温 43.8 秒）／ claude/ ブランチが無い始まり（`D-1294` (8)。再発なし）。
- **期限のある依存**＝pnpm 10 → 12（2027-04-30 まで）・Node 22 の EOL（2027-04-30）・Go 1.26 は 1.28 の公開まで。

## 守ること（前任までが積んだ規則。**正本はボード §3.4 の各裁定**）

- **番号は自分で振らない**（`D-293`）。CHANGE は registry から順に採番（`D-951`）。**払い出したら、ボードの「次に採番する CHANGE」・§2.1「次に採番する番号」・§2.4 の registry の版の行 ・registry 本体（§1 の行 ・「236 以降」の行 ・§4 の履歴）と、§2.3 の設計書の版を同じ手番で更新し、`check-change-number-sync.sh` を回す。**
- **ボードを更新したら**＝版のセル ・§9 の履歴の行 ・「次の裁定番号」の行を同じ手番で。
- **`followup-backlog.md` を書けるのは設計卓だけ**（`D-838`）。**`docs/design/` は受理の手番で as-built を見て改訂する**（CHANGE の「起票＋同時反映」＝通知書 ・change-report ・registry ・ボード §2.3）。
- **受理の手番では、設計伝達レポートの §2 ・レビューの「高」・教訓 ・撤回を見て、ボード §6 に 1 行足すか、裁定に「§6 なし」と書く**（`D-1062`）。**★担当が「設計卓」の教訓（`E-`）を `retrospective-log` に足したら、§6 にも必ず行を置く**（`D-1301`。前任は 7 件を落とし、定点観測に指摘された）。
- **followup の注記は状態欄の末尾へ**＝`【日付 状態語＝…・D-xxxx】`。閉じるときは「閉じた」「解消」。新しい行は末尾の新しい節（§IK 〜）へ。
- **成果物を作ったら検査を回す**＝`check-artifact-integrity` を最初に、`check-md-emphasis`（ベースライン型）・`check-instruction-format`（版の一致 ・禁則表現）・`check-doc-refs` ・`check-followup-backlog.sh` ・`check-change-number-sync.sh` ・`check-doc-inventory.sh`。新しい文書を足したら `bash scripts/generate-docs-map.sh`。
- **強調（`**`）の落とし穴**＝閉じる `**` の直前が約物で直後が文字だと閉じない ／ 開く `**` の直後が約物（「 ・（）で直前が文字だと開かない→ 強調の範囲を約物の内側へ寄せる ／ `**【…】**` の注記の中に `**` を入れ子にしない。
- **禁則表現**＝あれば ・必要に応じて ・実装時に決定 ・任意で ・適切に ・していれば不要 ・動作するはず ・副次効果として ・自動的に ・可能であれば。
- **指示書の画面の節は見出しを `grep` で確かめてから書く。数（export の数 ・件数）は他の文書から写さない**（`M-284` ・`M-285`）。**並列のサブは、後にマージする側の完了条件に「取り込み後の数え直し」を書く**（`M-283`）。
- **個人のメールアドレスは記録に書かない**（`D-1220`）。
- **開発者の運用**＝製造は **`/ipf` だけで投入する**（RESEARCH は `/rsch`）／ **私的リポでは main への push の CI が走らず、Nightly は週 1 回** ／ **`CLAUDE.md` は消さない** ／ **セキュリティは完全に無料** ／ **devContainer に secret scan（betterleaks）は入れない**（`D-1214`）／ **開発者は完了した製造を順にマージし、並列に投入できるものを毎回聞く**＝受理の後に「次に並列で投入できるもの」を書く。
- **開発者への問いは「何を／なぜ／推し」の形。推しは「推し。ただし指定ではない」。数には母集団と出典。問いはまとまりごとに 4 問以内。** 問いの前に背景（何の話か）を 1 段で書く（`M-275`）。
- **`AGENTS.md` §10.Y＝「消す」は開発者の手番。型に無い恒久ファイルの新設は開発者の承認が要る。新しいサブ ・サブ番号も開発者の承認が要る。**
- **文脈が重くなったら、区切りのよい所で交代を打診し、引き継ぎを本書と同じ置き場に書く。**

## 最初の一手

**手順 −1 ・手順 1 を済ませ、上の「次に払い出す番号」をボードで実査して食い違いが無いかを確かめ、開発者へ 1 画面で報告してください。** そのうえで手順 2 の #1 ・#2 を済ませて武装してよいかを開発者に聞いてください。**★勝手にサブを新設しないこと**（開発者の承認の事項）。

---- ここまで ----

---

## 2. 渡すもの

| # | もの | どうする |
|---|---|---|
| 1 | §1 の貼るブロック | `---- ここから ----` から `---- ここまで ----` までをそのまま貼る |

**添付は不要である。`main` から起動すれば、必要なファイルはツリーに在る。**

---

*以上、投入プロンプト 1.1.0。*
