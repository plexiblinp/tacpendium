# M43-02 完了報告: 次の公開の準備（README の目玉 ／ リリースノート ／ 説明書の暫定方針）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M43-02-release-prep-readme-and-manual-note.md` v1.0.4 |
| 実施日 | 2026-09-28〜29 |
| 着手基点 | `3df09de`（main。M48-05 ・M47-03 ・M48-07 ・M48-08 ・M47-05 ・M43-03 はすべて取り込み済み） |
| 型 | 文書だけ（段 (iii)）。実装差分 0 |
| ブランチ | `claude/brave-franklin-9bem96` |

---

## 1. 作ったもの（§1.2 の 8 行）

| # | 作ったもの | ファイル | コミット |
|---|---|---|---|
| 1 | README（日英）に「この版の主な改善」6 行 | `README.md` ・`README.en.md` | `f6375bc` |
| 2 | リリースノート「変更点」の原稿 | `docs/process/20260929-release-notes-draft.md` | `6258486` |
| 3 | 説明書 ・クイックスタート ・配布版 README ・README（日英）の説明書の案内に「開発中・画面は頻繁に変わる・画像は参考」の注記 | `docs/usermanual/tacpendium-readme.html` ・`tacpendium-quickstart.html` ・`dist-readme.txt` → `README.txt`（`check-dist-readme.sh --write` で生成）・`README*.md` | `f6375bc` |
| 4 | `todo` 枠（全数 1 件＝ch03 設定）を外し、図の説明を「設定（参考：以前の画面）」に | `tacpendium-readme.html` | `f6375bc` |
| 5 | もう無い部品へ案内していた 6 か所を目的と場所で書き直し（§3） | `tacpendium-readme.html` | `f6375bc` |
| 6 | 検査のベースラインを現在値へ（78→0 ・14→0 ・149→110）＋コメント 2 か所を `phase{N}/` の形へ | `scripts/check-instruction-format.sh` ・`scripts/check-md-emphasis.sh` | `ab86c88` |
| 7 | `docs-map.md` の再生成（`phase4/` が 144 行に載る） | `docs/handover/docs-map.md` | `414adc7` |
| 8 | 製造コマンド 4 本のステップ3-2 の列挙を `phase{N}/` の形へ（文言だけ。再帰探索は不変） | `.claude/commands/{implement_plan,implement_plan_full,review_plan,research_plan}.md` | `575d0ea` |

### 1.1 変更統計（`git diff --stat 3df09de`・コミット済みの成果物。完了報告 ・レビュー報告 ・progress-log を足す前）

```
 .claude/commands/implement_plan.md           |   2 +-
 .claude/commands/implement_plan_full.md      |   2 +-
 .claude/commands/research_plan.md            |   2 +-
 .claude/commands/review_plan.md              |   2 +-
 README.en.md                                 |  10 +
 README.md                                    |  10 +
 README.txt                                   |   2 +
 docs/handover/docs-map.md                    | 561 ++++++++++++++-------------
 docs/process/20260929-release-notes-draft.md |  55 +++
 docs/usermanual/dist-readme.txt              |   2 +
 docs/usermanual/tacpendium-quickstart.html   |   1 +
 docs/usermanual/tacpendium-readme.html       |  20 +-
 scripts/check-instruction-format.sh          |   6 +-
 scripts/check-md-emphasis.sh                 |   6 +-
 14 files changed, 385 insertions(+), 296 deletions(-)
```

- **新規のつもりのファイル**（`docs/process/20260929-release-notes-draft.md`）は `+` だけ（E-225 の観点で読んだ）。
- **README の既存の本文は変わっていない**：`git diff 3df09de --numstat -- README.md README.en.md` ＝ `10 0 README.en.md` ／ `10 0 README.md`（削除 0 行。足しただけ）。
- `docs-map.md` の削除行は再生成によるもの（手で書き換えていない）。

---

## 2. Plan の承認（§9.4 の 3 点）

- **1 回目の Plan への開発者の指摘（逐語）**：「主な改善について、もう少し端的な内容を提案してください。誤ったキャラデータの訂正。Githubトップに出るREADMEなどの資料類の更新にも触れてください。」
- ⇒ README の節を **1 項目 1 行・6 項目**（セットプレイ自動提案 ／ 確定反撃 ／ 画面 ／ データの安全網 ／ **キャラデータの訂正** ／ **README などの資料**）に改稿し、リリースノートの目玉も同じ 6 点の順にした。
- **2 回目の Plan を開発者が承認した**（計画ファイル `m43-02-frolicking-whistle.md`）。**承認は Plan Mode の承認操作だけで、添えた言葉は無い**（ツールの記録＝「User has approved your plan.」）。承認された内容は次のとおり。
  - **§9.4-1** README の節の原稿（日英）と位置＝クラシック操作の注記の後、「ダウンロードと使い方」の前。説明書の案内の下に注記の子項目 1 行。
  - **§9.4-2** リリースノートの骨子（更新の前に＝マイグレ ・自動の控え ・リストア ／ 目玉 6 点 ／ その他 ／ データの訂正 5 点＋付随）と置き場（`docs/process/` の日付つき）。
  - **§9.4-3** 注記の文面（指示書の例をそのまま）と、直す 6 件 ／ 直さない一覧（§3）。
- 未決事項 4（README「最近の更新」の行は足さない）は推奨どおり。

### 2.1 推測で書いた言い回し（§9.2）

- README の 6 行 ・リリースノートの文面の細部は製造の推測である（開発者が Plan で確かめた骨子に沿う）。
- リリースノートの「更新した後のデータは、以前の版では開けません。」＝Plan の骨子どおり。**Plan の骨子にあった「以前の版へ戻すときは控えから戻す」は書かなかった**——新しい版で古い控えへ戻すと、再起動で再び更新が当たるため、案内として正しくない。
- **【Phase C で訂正】** Phase A では括弧書き「（以前の版は起動時に案内を出して止まります）」を足していたが、**誤りであった**（レビュー 高-1）。その案内（`internal/infra/migration/inspect.go` の `newer`）は M42-02（2026-09-23）で入ったもので、v0.1.0（2026-09-21）には無い。v0.1.0 は生のエラーで止まる（`M42-overview.md` §2.1 の followup `db-schema-newer-than-binary-raw-error`）。**⇒ 括弧書きを外し、骨子の文に戻した。**
- 自動の控えの世代数「直近 3 回分」＝`internal/infra/snapshot/snapshot.go` の `Generations = 3`。リストアの一覧に自動の控えが「自動（更新前）」として出ることを `web/src/locales/ja.json` の `restoreDialog.kind.auto` で確かめた。

---

## 3. 説明書で直した記述 ・直さなかった記述（§4.4）

**直した（A＝その通りに操作すると目的に届かない）**——画面の細部の逐語でなく、目的と場所で書いた。

| 章 | 旧 | 新 | 根拠 |
|---|---|---|---|
| ch03 設定 | 「プリセット一覧へのリンクもこの画面の中にあります」 | 「プリセットの一覧は、共通ヘッダの「プリセット管理」から開きます」 | M48-04 で設定のプリセットの節とリンクを撤去。`web/src/components/Header.tsx` に `/presets` 「プリセット管理」 |
| ch06 マイコンボ | 「コンボ登録・編集の「その他情報」で決めます」 | 「コンボ登録・編集の基本情報のタブで決めます」 | M44-03 で「その他情報」を撤去し、マイコンボ・タグ・メモを基本情報のタブへ（`ComboEditorBasicFields.tsx`） |
| ch08 登録・編集 | 「キャンセルは画面のいちばん上といちばん下の両方にあり…」 | 「キャンセルは画面の下の、保存と同じ並びにあります」 | M48-02 で左上の「← キャンセル」を撤去 |
| ch09 タグ管理 | 「共通ヘッダ、または設定から開きます」 | 「共通ヘッダの「タグ管理」から開きます」 | 設定にタグへのリンクは無い（`Header.tsx` に `/tags/manage` 「タグ管理」） |
| ch12 プリセット一覧 | 「設定の中のリンク、または共通ヘッダの「プリセット管理」から」 | 「共通ヘッダの「プリセット管理」から開きます」 | M48-04 |
| ch21 ホーム | 「読み返したいときは設定の「初回ガイドを見る」からいつでも開けます。PC から使いはじめた方も、そこから読めます」 | 「初回の案内を開き直す入口はありません。何から始めるかの道案内は、PC からでもクイックスタートで読めます」（Phase C でレビュー 低-1 を取り込み、以前の版を前提にしない書き方へ） | M48-04 で撤去。開き直す入口はアプリに無い（`OnboardingBanner.tsx` は localStorage の既読だけを見る） |

**直さなかった（B＝語が変わっただけ・目的に届く。冒頭の注記で足りる）**：入力欄のタブの枚数（ch08「2 枚のタブ」）／「エクスポート」→「書き出し」（ch05 ほか ・クイックスタート）／ 削除系ボタンの名前（ch07）／ マイコンボも絞り込みを覚える（ch05 ・ch06）／ 取込プレビューの「○」と「重複で飛ばす」（ch15）／ ゲーム更新の戻り先の限界（ch18。今は戻る＝悲観的な記述だが害は無い）／ 確定反撃一覧の区分の見出し（ch20）／ 仮想コントローラのプリセットの表記（ch12 への追記の不足）／ M44-05 の見出し ・幅（主に画像）。**⇒ 完成版の説明書（`usermanual-final-edition`）で扱う。**

---

## 4. 否定形確認（§4.5）

```bash
grep -rn "shot todo" docs/usermanual/
grep -rn "初回ガイドを見る\|その他情報\|← キャンセル\|レシピへ\|いちばん上といちばん下\|プリセット一覧へのリンク\|設定</code>の中のリンク\|または<code class=\"path\">設定</code>から" docs/usermanual/ README.md README.en.md README.txt
```

- 1 本目＝**1 行**：`docs/usermanual/images/SCREENSHOT-RULES.md:43`（`todo` の使い方を定めた規則の本文）。**残す理由**＝撮影の規則そのものであり、次に撮るときに使う。説明書（HTML）の `todo` は 0 件（`grep -c 'shot todo' docs/usermanual/*.html` ＝ 0 ／ 0）。
- 2 本目＝**0 行**。

---

## 5. 検査（段 (iii)）

### 5.1 着手時（`3df09de`）

```
check-dist-readme EXIT=0    ✅ 一致: README.txt は docs/usermanual/dist-readme.txt から生成した内容と同一です
check-manual-images EXIT=0  説明書 2 本 / 図の参照 29 件を見ました ／ 違反なし(説明書の図はすべて実在します: docs/usermanual)
check-instruction-format EXIT=0
  現在 0 件 / ベースライン 78 件 → OK  ベースラインから 78 件減少。本スクリプトの BASELINE_FORBIDDEN を 0 へ更新してよい
  現在 0 件 / ベースライン 14 件(検査 31 件・判定不能 0 件) → OK  ベースラインから 14 件減少。… BASELINE_CHECKLIST_MISMATCH を 0 へ更新してよい
check-md-emphasis EXIT=0
  現在 110 行 / ベースライン 149 行 → OK  ベースラインから 39 行減少。本スクリプトの BASELINE_BROKEN を 110 へ更新してよい。
```

- **3 つとも現在値 ≦ ベースライン**であり、下げ方向の更新だけを行った（上げていない）。測定環境＝markdown-it-py 4.2.0 / Python 3.11.15。

### 5.2 ベースラインを下げた後（§1.2-6）

```
check-instruction-format EXIT=0  OK  ベースラインどおり(増加なし) ／ 結果: 違反なし
check-md-emphasis EXIT=0         OK  ベースラインどおり(増加なし) ／ 結果: 違反なし
```

**陽性対照**（下げた床で新しい違反が赤になること）：`docs/instructions/` 直下に禁則表現「必要に応じて」と閉じない強調を 1 行ずつ持つ一時ファイルを置いて回した。

```
instr EXIT=1  NG  ベースラインから 1 件増加。新規に禁則表現が入った可能性がある
md EXIT=1     NG  ベースラインから 1 行増加。今回書いた行に閉じない強調がある可能性が高い。
```

一時ファイルは直後に消した（`git status --short` に残っていないことを確認）。**★余白を閉じる前は、この 1 件は 78 ／ 149 の床に吸われて緑だった。**

### 5.3 リリースノートの生成（署名 ・検証手順の節を壊していないこと）

- `scripts/generate-release-notes.sh` は変えていない。`bash scripts/generate-release-notes.sh v0.0.0-test` ＝ EXIT=0。
- `dist-readme.txt` の SHA-256 の節（「■ ダウンロードしたファイルの破損確認」から次の節まで）は、`3df09de` の版と差分なし（`diff` の出力 0 行）。足した注記は冒頭の案内の段落だけ。

### 5.4 常設の検査の全数（完了報告を書く前・`414adc7`）

`docs/process/rules-machine-checks.md` の表の全数から、リリース系の `check-release-archive.sh` ・`check-release-extraneous.sh` を除いたもの（`check-dist-readme.sh` ・`check-manual-images.sh` は指示書 §5 が求めるため回した）。1 本目は `check-artifact-integrity.sh`。

```
check-artifact-integrity EXIT=0             結果: 違反なし
check-browser-storage-keys EXIT=0           結果: 違反なし
check-completion-report-md-emphasis EXIT=0  結果: 違反なし
check-derived-docs EXIT=0                   docs-map.md ＝ 0 / 2161 件 ✅ 最新 ／ custom-commands.md ＝ 掲載差分 0 ✅ 最新（情報提供型）
check-dist-readme EXIT=0                    ✅ 一致: README.txt は docs/usermanual/dist-readme.txt から生成した内容と同一です
check-doc-inventory EXIT=0                  型に無いファイル 1 件（情報提供型。下の注）
check-doc-refs EXIT=0                       結果: dead reference なし
check-enum-sync EXIT=0                      WARN 29 件(ベースライン 28 件)（既定は warning。下の注）
check-followup-backlog EXIT=0               情報提供型（判定不能 234）
check-import-order EXIT=0                   結果: 違反なし
check-instruction-format EXIT=0             結果: 違反なし
check-manual-images EXIT=0                  違反なし(説明書の図はすべて実在します: docs/usermanual)
check-md-emphasis EXIT=0                    結果: 違反なし
check-migration-license EXIT=0              結果: 違反なし
check-progress-log-index EXIT=0             結果: 違反なし
check-public-snapshot EXIT=0                結果: 違反なし
check-stop-discipline EXIT=0                結果: 違反なし
check-third-party-attribution EXIT=0        結果: 違反なし
```

- `check-enum-sync.sh`＝既定は warning（`AGENTS.md` §4）で EXIT=0。「ベースラインから 1 件増加」は本サブ由来ではない——本サブは `internal/` ・`web/` に 0 行（§5.5）。

- `check-doc-inventory.sh`（情報提供型）＝「型に無いファイル 1 件」＝`docs/progress/M48-08-alias-collisions-report.md`（既存。本サブのものではない）。本サブの `docs/process/20260929-release-notes-draft.md` は既存の型（日付つきの運用調査・裁定）に収まり、検出されない。
- **★完了報告を入力に取る検査（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh`）の、報告を書いた後の再実行は §8 に書く（Phase D の後にしか書けない）。**

### 5.5 実装差分 0

```bash
git diff --stat 3df09de -- web/ internal/ cmd/ migrations/ docs/design/ docs/handover/followup-backlog.md
```

出力は空（0 行）。Go ・Vitest ・E2E は回していない（段 (iii)）。

---

## 6. 報告事項

1. **リリースノートの「変更点」を CI の本文へ足す入口が無い。** `scripts/generate-release-notes.sh` は引数のタグ・`dist-readme.txt` ・`release-targets.sh` だけから本文を作り、`release.yml` も `--generate-notes` を使わない。⇒ 本サブは**スクリプトを変えず**、原稿を `docs/process/20260929-release-notes-draft.md` に置いた。公開の後に開発者がリリースページの本文の先頭へ足す（手順は設計伝達レポート §4）。**入口を足す（例＝原稿ファイルを受け取る引数）なら `scripts/` と `DES-002` §11 の変更**であり、スコープ外＝設計卓へ候補として送る。
2. **`check-instruction-format.sh` の L53「ALLOW 表に載るのは直下の 9 件だけで、アーカイブの 51 件は含まない」も失効している**（数が今と違う）。指示書 §2.3 の例外は「コメント 2 行」のため触っていない。
3. **`tacpendium-readme.html` ・`tacpendium-quickstart.html` の CSS の注記「(M38-03 時点で 0 件)」**（`.todo` のスタイルの上のコメント）は、今回も 0 件になったため事実としては合っている。触っていない。
4. **Codex の派生物の同期**（`.claude/commands/` を触ったため・rules-work-map §2.3）：`.codex/`（`config.toml` ・`hooks.json` ・`rules/default.rules`）・`.agents/skills/tacpendium-manufacturing-workflow/`（`SKILL.md` ・`agents/openai.yaml`）に `phase1/` ・`再帰探索` ・`docs/progress` の記述は無い（`grep` 0 件）。**⇒ 同期は不要。**
5. README「最近の更新」の新しい版の行は、版番号と日付が未定のため足していない（`public-release-runbook.md` §3 のとおり公開時に開発者が足す）。

---

## 7. ■ 併せて更新が要るもの

- **消費した番号**：なし（CHANGE ・マイグレとも消費なし）。
- **版を上げた文書の参照元**：なし（版を上げた文書は無い）。
- **`docs-map.md`**：§1.2-7 で本サブが再生成する（実施の状態は §8）。
- **`progress-log.md` の索引行**：Phase D で追記する（実施の状態は §8）。
- **設計卓の手番**：followup の `next-release-scope-and-timing` ・`usermanual-provisional-policy` ・`m42-05-manual-screenshots` の更新（指示書 §10）。本サブは `followup-backlog.md` を編集していない。

---

## 8. レビュー ・取り込み ・記録（Phase C ・D の後に記入）

### 8.1 レビューと取り込み

- レビュー報告 `docs/progress/m43-02-review.md`（fresh subagent）。**高 2 / 中 3 / 低 4 ＝ 全 9 件。採用 5 / 不採用 3 / 記録のみ 1。再レビューの往復 0 回**（上限 2）。
- **「高」の不採用は 1 件（高-2＝下げたベースラインの直上の経緯コメントが古いまま）。Phase C の安全弁どおり開発者へ上げ、決定を得た**——開発者（逐語）＝「直さず記録だけ。ベースラインの経緯コメントは、問題箇所を修正した上で、偽陽性なども見てから、別の担当が治す。」
- 採否と理由の全表はレビュー報告の末尾「取り込み結果（自動トリアージ）」。

### 8.2 記録

- `docs/progress/progress-log.md` の末尾へ索引行を追記した。
- 設計伝達レポート `docs/handover/design-reports/20260929-m43-02-design-exceptions.md` を作成した（§4-1 にリリースの実走の手順、§4-2 に高-2 の記録）。
- 停止規律の原稿：なし（未解消のまま停止した項目は無い。高-2 は開発者の決定で「別の担当へ」とし、設計伝達レポート §4-2 に followup 候補として記録した）。

### 8.3 完了報告を書いた後の再実行

progress-log の索引行 ・設計伝達レポート ・本節の前までを書いた後に回した（1 本目は `check-artifact-integrity.sh`）。

```
check-artifact-integrity EXIT=0             結果: 違反なし
check-progress-log-index EXIT=0             結果: 違反なし
check-completion-report-md-emphasis EXIT=0  結果: 違反なし
check-doc-inventory EXIT=0                  結果: 型に無いファイル 1 件（既存の M48-08-alias-collisions-report.md。本サブ由来ではない）
check-stop-discipline EXIT=0                結果: 違反なし
check-doc-refs EXIT=0                       結果: dead reference なし
check-md-emphasis docs/progress/M43-02-completion-report.md EXIT=0  検出: 0 行
check-md-emphasis docs/progress/m43-02-review.md EXIT=0             検出: 0 行
```

---

## 9. 追補：README の節の統合と版番号（2026-09-29・開発者の指示）

- **開発者の指示（逐語）**：「開発中の機能からセットプレイの自動提案を消してください。『最近の更新』節と、『この版の主な更新』節ぼ役割が被っているので、統合したい。またこの版が何版なのかも記載したい。」
- **開発者の決定**：版番号＝**0.2.0** ／ 統合した節の位置＝上（クラシック操作の注記の後、「ダウンロードと使い方」の前）／ 日付＝**2026-09-29**。
- **変えたこと**（`README.md` ・`README.en.md`。**開発者の指示による既存本文の変更**＝指示書 §2.2 の「書き換えは開発者の承認」に当たる）：
  - 「開発中の機能」から「セットプレイの自動提案（実装済みだが改善中）」（英＝「Automatic set-up suggestions (implemented, being improved)」）を消した。
  - 「この版の主な改善」を「最近の更新」へ統合した。「**0.2.0**(2026-09-29) — 主な改善」の下に 6 行を子項目で並べ、その下に既存の 0.1.0 の行と Releases ページへの案内を置いた。下にあった旧「最近の更新」の節は消した（内容は統合先へ移っている）。
- リリースノートの原稿に版番号と日付（0.2.0 ・2026-09-29）を足した。
- **設計伝達レポート §4-3（README の節に版番号が無い＝レビュー 中-1）は本追補で解消した。** 「最近の更新」は runbook §3 の見直し対象に既に入っているため、次の公開でも見直される。
- 検査（追補の後）：`check-artifact-integrity` ・`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-refs` ・`check-dist-readme` ・`check-manual-images` ・`check-md-emphasis` ・`check-stop-discipline` ・`check-doc-inventory` ・`check-public-snapshot` がすべて EXIT=0。`check-md-emphasis.sh` をファイル引数で本報告 ・リリースノートの原稿 ・設計伝達レポートへ＝各 0 行。README の差分は `git diff 3df09de --numstat` ＝ 各 `14 7`（削除 7 行は、開発中の機能の 1 行と、移した旧「最近の更新」の節）。
