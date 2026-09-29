# M46-04 完了報告：教訓の蒸留版（retrospective-digest）を作業の種類で分ける

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M46-04-retrospective-digest-by-work.md` v1.0.0 |
| 実行 | `/ipf M46-04`（`implement_plan_full`）。Plan Mode で計画を提示し、**開発者が 2026-09-25 に承認**（未決 3 点＝再蒸留の範囲を `E-633` まで広げる ／ ファイル名 6 本と型 1 行 ／ 機構化済み一覧を分ける。すべて推奨どおり） |
| 着手基点 | `869ab97`（ブランチ `claude/ipf-m46-04-qhrujs`） |
| 実施日 | 2026-09-25 |
| 段 | **段 (iii)**（ソースに触れない。`docs/`・`scripts/`・`.claude/` のみ） |

---

## 1. 要約

- **digest を索引 ＋ 作業の種類ごとのファイル 6 本に分けた。** `retrospective-digest.md` は名前を変えずに索引にした（§0・§1 の本文 ／ 冒頭の再蒸留の記録 ／ 作業の種類 → 読むファイルの表 ／ §2〜§8 と機構化済み一覧の見出しと転送 1 行）。
- **行は逐語で移し、節番号は 1 つも付け替えていない。** 基点の digest の教訓 ID（`E-NNN` 337 種・旧形式 31 種）は、新しいファイル群にすべて在る（含まれない ID 0 件・理由の付かない ID 0 件）。
- **再蒸留は log の `E-633` まで**（`E-596`〜`E-633` の 38 件）。本文へ 17 件（新しい行 7 本）、既存の行へ畳む 5 件、機構化済みへ 2 件、記録に留める 14 件。1 件ずつの扱いは §4。
- **旧形式の ID には `E-NNN` を併記した**（併記の無いもの 0 件）。log は 1 文字も変えていない。
- `/retrospective-digest-update` の権限境界・手順と、読む側の導線（コマンド 6 本・テンプレート 2 本・ルール 2 本）、検査 3 本を新しい形に合わせた。検査は陰性対照で赤くなることを示した（§7）。
- **`docs-map.md` は再生成していない**（`D-979`）。

## 2. DoD の充足（指示書 §7）

| DoD | 結果 | 根拠 |
|---|---|---|
| 7.1-1 作業の種類から読むファイルが 1 か所で決まる | ◎ | 索引の §「作業の種類 → 読むファイル」（§3.1） |
| 7.1-2 基点の教訓 ID がすべて在るか理由つきで外されている | ◎ | §6 の [1]＝含まれない ID 0 件 |
| 7.1-3 log の `E-633` までが母集団に入っている | ◎ | §4（38 件の扱いが 1 件ずつ分かる）・§6 の [5] |
| 7.1-4 番号が `E-NNN` に揃っている | ◎ | §6 の [4]・§8 の 2 行目＝0 件 |
| 7.1-5 `/retrospective-digest-update` が新しい形で作り直せる | ◎ | §5.1 |
| 7.1-6 読む側に 1 ファイルであることに依存する書き方が無い | ◎ | §5.2・§8 |
| 7.1-7 §4.7 の検査が緑で、陰性対照で赤くなる | ◎ | §7 |
| 7.1-8 §4.8 の否定形確認 2 行 | ◎ | §8（1 行目の出力 2 件はどちらも log についての記述で digest ではない。1 件ずつ判定した） |
| 7.2 常設検査の全数 | ◎ | §9（Phase D 後の再実行は §12） |
| 7.3 log・ソース・design・playbook・followup・`AGENTS.md` の差分 0 ／ 新規依存 0 | ◎ | §10 |

## 3. 形（§4.1）

### 3.1 ファイルと持つ節

| ファイル（`docs/handover/`） | 作業の種類 | 持つ節 | 行数 |
|---|---|---|---|
| `retrospective-digest.md`（索引） | 全作業に共通（毎回） | 冒頭の記録 ／ 表 ／ §0 ／ §1 ／ §2〜§8・機構化済み一覧の転送 | 186 |
| `retrospective-digest-writing-instructions.md` | 設計卓：指示書・チェックリスト・overview を書く | §3 ／ §4 ／ §5（指示書の側）／ §7（指示書の側） | 147 |
| `retrospective-digest-acceptance-and-ledgers.md` | 設計卓：受理・台帳・ボード ／ 並列・分業 | §8 | 80 |
| `retrospective-digest-change-and-design-docs.md` | 設計卓：CHANGE と設計書の改訂 | §6 | 43 |
| `retrospective-digest-kits-and-handover.md` | 設計卓：起動キット・引き継ぎ ／ セッションの開始 | §2 | 49 |
| `retrospective-digest-verify-and-report.md` | 製造・レビュー・RESEARCH・取り込み | §5（実行の側）／ §7（報告の側） | 71 |
| `retrospective-digest-mechanized.md` | 機構化済み一覧 | 機構化済み一覧 | 159 |

- 作業ごとのファイルは**独自の版を持たない**（索引に従う。`E-76`）。
- 型は `scripts/check-doc-inventory.sh` に `docs/handover :: ^retrospective-digest-[a-z0-9-]+\.md$` を 1 行足した（開発者承認＝Plan の承認・`AGENTS.md` §10.Y）。
- **節番号**: §0〜§8 は CHANGE・handover・過去の指示書・log から番号で引かれていた（§3.3-3 の実測）。⇒ 索引は §2〜§8 と機構化済み一覧の見出しを元の番号のまま持ち、その下に「**本文** → ファイル §N」の 1 行を置いた。§5 と §7 だけは 2 ファイルを名指す。
- **digest の中から自分の節を番号で指している箇所**（§3.3-5）は、主に冒頭の再蒸留の記録にある（「§5 の該当項」等）。見出しを索引に残したので、すべて索引から解決する。

### 3.2 推測で決めたこと（§9.2 の裁量）

- **§5 と §7 は行単位で分けた。** §5 の L240–279（破壊的マイグレ・文言・配布を指示書にどう課すか。初期の設計卓の教訓）は writing へ、L280–321（テストが効くか・破壊確認・計測）は verify へ。§7 の L351–364（文書の自己整合・走査）は writing へ、L365–368（完了報告の過去形・未実行の検査・報告後の再実行）は verify へ。
- **§2（跨セッションのマインド）は kits-and-handover に置いた。** 設計卓のどの作業にも効くため、索引の表の下に「設計卓はセッションの開始時に同 §2 を読む」と 1 行置いた（本文を写さない）。
- **§4（UI 画面・API の網羅性）は writing に置いた。** 製造の報告から来た教訓が多いが、どれも「指示書に何を書くか」に効く。

## 4. 振り分け（§4.2）と再蒸留（§4.3）

### 4.1 基点の教訓 ID × 振り分け先（行範囲ごと。ID は範囲に出てくるものの全数）

`python3 ranges.py`（`git show 869ab97:docs/handover/retrospective-digest.md` を読む。列＝範囲 ／ 基点の行 ／ 振り分け先 ／ E-NNN の種類数 ／ E-NNN ／ 旧形式 ID）

| 範囲 | 基点の行 | 振り分け先 | 種類数 | E-NNN | 旧形式 |
|---|---|---|---|---|---|
| 冒頭の説明・再蒸留の記録 | L1–62 | 索引 | 62 | E-8, E-80〜E-81, E-83〜E-86, E-88〜E-89, E-92, E-99, E-101〜E-102, E-110, E-114, E-117, E-120〜E-121, E-123〜E-126, E-131〜E-132, E-134〜E-137, E-142, E-145〜E-146, E-154, E-158, E-168, E-172, E-187〜E-188, E-206, E-217, E-220, E-223, E-226, E-236, E-254, E-258, E-265〜E-266, E-279, E-290〜E-291, E-302, E-313〜E-314, E-322〜E-323, E-491〜E-492, E-505〜E-506, E-523〜E-524, E-595 | M17-E7 M17-E8 M17-E20 |
| §0 | L63–80 | 索引 | 2 | E-56, E-101 |  |
| §1 | L81–127 | 索引 | 3 | E-144, E-152〜E-153 | M17-E11 M17-E13 M17-E20 M18-E30 M18-E31 M18-E32 |
| §2 | L128–162 | kits-and-handover | 22 | E-29, E-100, E-243, E-250, E-260, E-265, E-276〜E-277, E-334, E-351, E-360, E-362, E-422, E-462, E-467, E-471, E-507, E-511, E-514, E-532, E-575, E-589 | M17-E14 M17-E15 M19-E29 M19-E33 M19-E34 M19-E35 |
| §3 | L163–212 | writing-instructions | 36 | E-46, E-96, E-108, E-130, E-133, E-148, E-150, E-165, E-175, E-194〜E-195, E-201〜E-202, E-212, E-236, E-249, E-253, E-256, E-266〜E-270, E-303, E-309, E-311, E-427〜E-428, E-454, E-525, E-527, E-540〜E-541, E-546〜E-547, E-568 | M17-E17 M17-E19 M18-E27 |
| §4 | L213–239 | writing-instructions | 17 | E-112〜E-113, E-116, E-137, E-147, E-149, E-196, E-199, E-211, E-222, E-248, E-306, E-312, E-316〜E-317, E-500, E-565 |  |
| §5 前半(指示書の側) | L240–279 | writing-instructions | 3 | E-14, E-23, E-99 | M17-E5 M17-E12 |
| §5 後半(実行の側) | L280–321 | verify-and-report | 77 | E-84, E-98, E-102〜E-104, E-107, E-109, E-124, E-127, E-155, E-160〜E-162, E-169, E-173, E-180, E-182〜E-183, E-203, E-206〜E-207, E-216, E-218, E-228, E-230, E-237〜E-238, E-243, E-257, E-259, E-263, E-281〜E-289, E-291〜E-297, E-299〜E-300, E-310, E-319〜E-322, E-331, E-341, E-343〜E-344, E-358, E-370, E-373, E-384, E-390, E-425〜E-426, E-435, E-444, E-473, E-482, E-506, E-513, E-516, E-534, E-542, E-560, E-576〜E-577 |  |
| §6 | L322–350 | change-and-design-docs | 9 | E-41, E-123, E-166, E-178, E-246〜E-247, E-251, E-519〜E-520 |  |
| §7 前半(指示書の側) | L351–364 | writing-instructions | 4 | E-106, E-157, E-181, E-187 | M17-E16 M17-E18 M18-E24 |
| §7 後半(報告の側) | L365–369 | verify-and-report | 7 | E-189, E-193, E-242, E-272〜E-275 |  |
| §8 | L370–434 | acceptance-and-ledgers | 48 | E-70, E-74〜E-79, E-84, E-87〜E-88, E-90〜E-91, E-93〜E-95, E-97〜E-98, E-102, E-105〜E-106, E-111, E-115, E-117〜E-120, E-122〜E-123, E-128〜E-129, E-134, E-167, E-174, E-176, E-184, E-200, E-208, E-239, E-245, E-261〜E-262, E-278, E-280, E-436, E-518, E-538, E-544, E-574 |  |
| 機構化済み一覧 | L435–573 | mechanized | 116 | E-14, E-36〜E-40, E-42〜E-55, E-57〜E-73, E-80〜E-81, E-83〜E-86, E-88〜E-89, E-92〜E-93, E-110, E-114, E-117〜E-118, E-121, E-125〜E-126, E-131〜E-132, E-136, E-142, E-145〜E-146, E-154, E-158, E-168, E-172, E-177, E-217, E-220, E-223, E-226, E-236, E-254, E-258, E-279, E-284, E-290, E-313〜E-314, E-330, E-349, E-354, E-359, E-382, E-389〜E-390, E-392, E-398, E-420, E-437, E-442, E-448〜E-450, E-463, E-465, E-468, E-485, E-498, E-505, E-517, E-531, E-533, E-535, E-537, E-545, E-548〜E-551, E-555〜E-558, E-572, E-579, E-587, E-593 | M17-E3 M17-E4 M17-E5 M17-E6 M17-E7 M17-E10 M17-E20 M18-E21 M18-E22 M18-E23 M18-E25 M19-E28 |

- 同じ ID が 2 つの範囲に出るもの（`E-84`・`E-98`・`E-102` など）は、片方が教訓の本体で、もう片方は別の行からの言及である。**1 件の教訓の写しは作っていない**（行は逐語で 1 か所へ移した）。

### 4.2 `E-596`〜`E-633`（38 件）の扱い

| ID | 扱い | 置き先 ／ 理由 |
|---|---|---|
| E-596 | 既存の行へ畳む | change §6 の `E-166`/`E-519`/`E-520` 行（Codex 面での再発） |
| E-597 | 記録に留める | log が記録に留めた。`human-notes/codex/README.md` §5 が実測を完了条件にしており、playbook §4.22 と同趣旨 |
| E-598 | 記録に留める | 正の教訓。verify §5 の `E-506` 行の実践形 |
| E-599 | 記録に留める | log が記録に留めた。結果に影響しなかった |
| E-600 | 本文（新しい行） | verify §5「並行のサブエージェント」（`E-604` と 1 行） |
| E-601 | 記録に留める | log が記録に留めた。playbook §4.20 の閉じる側の版 |
| E-602 | 既存の行へ畳む | writing §3 の `E-541`/`E-546`/`E-547` 行（ID を写すときはどのリポの履歴か） |
| E-603 | 記録に留める | Go の module 境界に閉じる |
| E-604 | 本文（新しい行） | verify §5「並行のサブエージェント」 |
| E-605 | 既存の行へ畳む | verify §5 の `E-319`〜`E-322` 行（計測と重い走査を並行させない） |
| E-606 | 本文（新しい行） | verify §5「見本・母集団の偏り」（同族 5 件の 1 行） |
| E-607 | 記録に留める | CSS の差し込み計測という特定の手段。指示書テンプレートへの反映は設計卓の手番（§11 の提案） |
| E-608 | 記録に留める | 起動ディレクトリの扱いに閉じる |
| E-609 | 記録に留める | log が記録に留めた。一般形は writing §4 の `E-113` 行 |
| E-610 | 記録に留める | log が記録に留めた。一般形は verify §5 の `E-296` 行 |
| E-611 | 本文（新しい行） | verify §5「共有部品の面を数える」（同族 3 件の 1 行） |
| E-612 | 本文（新しい行） | verify §7「語の追随」（同族 3 件の 1 行） |
| E-613 | 本文（新しい行） | verify §5「見本・母集団の偏り」 |
| E-614 | 機構化済みへ | mechanized の 2026-09-25 節（implement_plan(_full)「全数テストの合否は、パイプを挟まずに判定する」） |
| E-615 | 本文（新しい行） | verify §5「共有部品の面を数える」 |
| E-616 | 記録に留める | log が記録に留めた。`E-607` の応用 |
| E-617 | 本文（新しい行） | verify §7「語の追随」 |
| E-618 | 既存の行へ畳む | verify §5 の `E-506`…`E-534` 行（絞り込みの入口は 0 件の入力で赤を確かめる） |
| E-619 | 機構化済みへ | mechanized の 2026-09-25 節（`rules-work-map.md` §2.2） |
| E-620 | 本文（新しい行） | verify §5「見本・母集団の偏り」 |
| E-621 | 記録に留める | log が記録に留めた。テストの技法に閉じる |
| E-622 | 本文（新しい行） | verify §5「見本・母集団の偏り」 |
| E-623 | 本文（新しい行） | verify §5「共有部品の面を数える」 |
| E-624 | 本文（新しい行） | verify §7「語の追随」 |
| E-625 | 記録に留める | log が記録に留めた |
| E-626 | 本文（新しい行） | verify §5「見本・母集団の偏り」 |
| E-627 | 本文（新しい行） | accept §8「記録を閉じる方向の判断」（退役の判定は自分の中からの参照も数える） |
| E-628 | 既存の行へ畳む | accept §8 の「部分着地には 5 つの形がある」行（`E-97` の直後） |
| E-629 | 記録に留める | log が記録に留めた。`E-628` の貼り付け版 |
| E-630 | 本文（新しい行） | verify §5（読み取りだけを約束する関数とライブラリの初期化） |
| E-631 | 本文（新しい行） | writing §3「失敗に強い手順」（`E-633` と 1 行） |
| E-632 | 記録に留める | log が記録に留めた。`E-625` と同族 |
| E-633 | 本文（新しい行） | writing §3「失敗に強い手順」 |

- **log の反映欄と扱いが違う 4 件**（レビュー 低-3 の取り込み）: `E-611`・`E-617`・`E-622` は log が「記録に留める」としたが、指示書 §4.3 が同族として名指した組（共有部品の面／語の追随／見本・母集団の偏り）の一員なので、同族の行へ出典として入れた。`E-614` も log は記録に留めたが、機構（implement_plan(_full)「全数テストの合否は、パイプを挟まずに判定する」）が実在するので機構化済み一覧へ置いた。
- **内訳**: 本文 17（新しい行 7 本＝verify §5 に 4・verify §7 に 1・accept §8 に 1・writing §3 に 1）＋ 畳む 5 ＋ 機構化済み 2 ＋ 記録に留める 14 ＝ **38**。記録に留めた 14 件は、理由つきで索引冒頭の 2026-09-25 の記録にも列挙した。
- **log と digest の意味の食い違い**: 見つからなかった。
- **旧形式 ID の対応**: 31 種すべて log の同じ番号（`M17-E3`〜`M17-E20`＝`E-3`〜`E-20`、`M18-E21`〜`M18-E32`・`M19-E28`〜`M19-E35`＝`E-21`〜`E-35`）。log の定義行の見出し（L1094〜L1156）で文面が対応することを確かめた。

## 5. コマンドと導線（§4.5・§4.6）

### 5.1 `/retrospective-digest-update`

- **権限境界**: 編集してよい範囲を「digest の群」＝索引と `retrospective-digest-*.md` に広げた。log と playbook は読むだけ・提案だけのまま。**`docs-map.md` を再生成しないこと**と「設計卓がいないときに動く担当ではない」を明記した（`D-979` / `D-981`）。
- **手順**: 基点を控える ／ 振り分けの規則（1 件 1 ファイル・最も効く作業・§1 は等しく効くものだけ・機構化済みは mechanized）／ 節番号を付け替えない ／ 再蒸留の記録（記録に留めたものは理由つきで列挙）／ **落とさない検査**＝(a) 行の逐語照合（主たる検査）・(b) 本文どうしの ID の包含・(c) 今回の範囲の扱い・(d) 転送・(e) 併記の 5 点を、**コマンド本文に自己完結で書いた**（レビュー 中-2・中-3 の取り込み。当初は本報告 §6 を雛形として名指していたが、`docs/progress/` をコマンドが正本として指す形になり、しかも M46-04 固有の値が埋め込まれていたため外した）／ 索引の表を直す ／ `check-md-emphasis.sh`・`check-artifact-integrity.sh`。
- 旧い「目標 150 行以内」を外した（単一ファイル時代の目標で、2026-09 時点の実測 573 行と合っていなかった）。

### 5.2 読む側

| 読む側 | 1 ファイルであることに依存していた書き方 | 直したこと |
|---|---|---|
| `implement_plan_full.md`（Phase B のレビュアーへの指示）／ `review_plan.md` | 「`retrospective-digest.md` の該当節」 | 索引の §0・§1 と表を開き、表が指す作業のファイル（レビューは主に verify、指示書の書き方なら writing）を引く |
| `next_milestone_kit.md`・`next_phase_kit.md` | Step 3-0b の対象と権限境界が digest 1 本 ／ 投入資料が digest 1 本 ／ 差分サマリが 1 本 | 群へ。投入資料は索引 ＋ 設計卓の作業のファイル 4 本 |
| `cleanup_docs.md`（2 か所）／ `check_derived_docs.md` | 文書表と再生成の対応が 1 本 | 索引 ＋ `retrospective-digest-*.md`（群をまとめて再蒸留する） |
| テンプレート（指示書 ／ RESEARCH） | 「retrospective-digest §…」 | 「`retrospective-digest-<作業>.md` §N」とファイルと節で名指す |
| `docs/process/rules-work-map.md`（1.1.0 → **1.1.1**） | 設計卓の「指示書を書く」行が digest 1 本 | 索引 §0・§1 ＋ writing。**取り込みで設計卓の他の 3 行と §1.1 の冒頭にも作業のファイルを名指した**（レビュー 低-7） |
| `docs/process/rules-machine-checks.md`（1.1.0 → **1.1.1**） | 派生資料の行 | 「索引 ＋ 作業の種類ごとのファイル」 |

- **直さなかったもの**: playbook §0.1（**変更禁止**。§11 に提案として書いた）／ `phase4-to-phase5-handover.md`・`parallel-board.md`・`followup-backlog.md`・`docs-map.md`・`parallel-ops.html`（歴史記録・変更禁止・生成物・log についての記述のため）／ 歴史記録にある「digest §N」の番号参照（索引で解決する）。

## 6. 落とさない検査（§4.4・使い捨てのスクリプト）

### 6.1 スクリプト全文（`scratchpad/verify.py`。引数＝基点 commit）

```python
#!/usr/bin/env python3
# M46-04 §4.4 落とさない検査（使い捨て）
#   [1] 基点 digest の教訓 ID（E-NNN ＋ 旧形式）が新ファイル群の ID 集合に含まれるか。含まれない ID は理由表で説明できるか
#   [2] 基点の非空行が新ファイル群に逐語で在るか（旧形式 ID の併記だけは正規化して比べる）。無い行を列挙
#   [3] 索引の転送 1 行が指すファイルに、同じ番号の見出しが在るか
#   [4] §4.8-2 旧形式 ID に E-NNN の併記が無いもの
#   [5] 新ファイル群に在る E-596〜E-633 と、索引の「記録に留める」の列挙の突合
import re, sys, glob, subprocess
BASE = subprocess.run(["git", "show", sys.argv[1] + ":docs/handover/retrospective-digest.md"],
                      capture_output=True, text=True, check=True).stdout
NEW = sorted(glob.glob("docs/handover/retrospective-digest*.md"))
new_txt = {p: open(p, encoding="utf-8").read() for p in NEW}
ALL = "\n".join(new_txt.values())
E = re.compile(r"(?<![A-Za-z0-9_-])E-([0-9]+)(?![0-9])")
OLD = re.compile(r"M[0-9]+-E[0-9]+")
REASON = {}   # 含まれない ID → 理由（空であるべき）
# [2] で行として無い基点の行 → 理由（この 6 行以外が出たら理由なし＝NG）
LINE_REASON = {
 3:   "索引冒頭の自己説明を「本書は索引」へ書き換えた（レビュー 高-1。ID を持たない）",
 4:   "同上",
 5:   "同上",
 60:  "索引の「運用」の 1 文を「本索引の §0・§1 と、表が指すファイルを必読」へ書き換えた（ID を持たない）",
 211: "writing §3：行末に E-602 を畳み込んだ（元の文は行頭から逐語で残る）",
 316: "verify §5：行末に E-605 を畳み込んだ",
 320: "verify §5：E-534 の直後に E-618 を畳み込んだ",
 346: "change §6：E-519 の直後に E-596 を畳み込んだ",
 401: "accept §8：E-97 の直後に E-628 を畳み込んだ",
}
print("## 対象ファイル"); [print(" ", p, new_txt[p].count("\n"), "行") for p in NEW]
# [1]
# 母集団は「本文」＝索引冒頭の再蒸留の記録（最初の `## ` 見出しより前）を除いたもの（レビュー 中-2）。
#   記録の段落は範囲表記や列挙で ID を持つため、そこを数えると本文の行を消しても通ってしまう。
def body(t): return t[t.index("\n## "):]
BODY_NEW = "\n".join(body(v) if p.endswith("/retrospective-digest.md") else v for p, v in new_txt.items())
b_e = set(E.findall(body(BASE))); n_e = set(E.findall(BODY_NEW))
b_o = set(OLD.findall(body(BASE))); n_o = set(OLD.findall(BODY_NEW))
miss_e = sorted(b_e - n_e, key=int); miss_o = sorted(b_o - n_o)
print(f"\n## [1] ID の包含（本文どうし）  基点 E-NNN {len(b_e)} 種 / 旧形式 {len(b_o)} 種 → 新 E-NNN {len(n_e)} 種 / 旧形式 {len(n_o)} 種")
print("  含まれない E-NNN:", miss_e or "0 件"); print("  含まれない旧形式:", miss_o or "0 件")
unexplained = [i for i in miss_e + miss_o if i not in REASON]
print("  理由の付かない ID:", len(unexplained), unexplained)
# [2]
norm = lambda s: re.sub(r"(M[0-9]+-E([0-9]+))＝E-\2", r"\1", s)
new_lines = set(norm(x) for x in ALL.split("\n"))
new_joined = norm(ALL)
missing = []
for i, x in enumerate(BASE.split("\n"), 1):
    if x.strip() and x not in new_lines:
        tag = "（部分として在る）" if x in new_joined else ""
        missing.append((i, tag, x[:70]))
print(f"\n## [2] 基点の非空行 {sum(1 for x in BASE.split(chr(10)) if x.strip())} 行のうち、新ファイル群に行として無いもの: {len(missing)} 行")
no_reason = [m for m in missing if m[0] not in LINE_REASON]
for m in missing: print(f"  L{m[0]}: {LINE_REASON.get(m[0], '★理由なし')} ｜ {m[2][:40].replace('*' * 2, '')}")  # 幅で切ると強調記号の片割れが残るため外す（E-629）
# 畳み込んだ行は、元の行の「[D]/[T] より前」が新ファイル群に部分として在ることも確かめる
for m in missing:
    if m[0] in (3, 4, 5, 60): continue
    orig = norm(BASE.split("\n")[m[0]-1]); stem = re.sub(r"\[[TD]\]$", "", orig)[:max(20, len(orig)//2)]
    print(f"    L{m[0]} の前半 {len(stem)} 字が部分として在る:", stem in new_joined)
print("  理由の付かない行:", len(no_reason))
# [3]
idx = new_txt["docs/handover/retrospective-digest.md"].split("\n"); bad = 0; n = 0
for i, x in enumerate(idx):
    if x.startswith("**本文** → "):
        sec = idx[i-2]; num = re.match(r"## ([0-9]+)\.|## (機構化済み一覧)", sec)
        key = num.group(1) or num.group(2)
        for f, s in re.findall(r"`(retrospective-digest-[a-z-]+\.md)`(?: §([0-9]+))?", x):
            n += 1
            heads = [h for h in open("docs/handover/" + f, encoding="utf-8").read().split("\n") if h.startswith("## ")]
            ok = any(h.startswith(f"## {key}.") or (key == "機構化済み一覧" and h.startswith("## 機構化済み一覧")) for h in heads)
            if not ok: bad += 1; print("  NG", sec[:30], "->", f)
print(f"\n## [3] 転送の指す先 {n} 件のうち、見出しが無いもの: {bad} 件")
# [4]
bare = [(p, m.group(0)) for p in NEW for m in re.finditer(r"M[0-9]+-E([0-9]+)(?![0-9])(?!＝E-\1(?![0-9]))", new_txt[p])]
print(f"\n## [4] E-NNN の併記が無い旧形式 ID: {len(bare)} 件", bare[:10])
# [5]
body = "\n".join(v for p, v in new_txt.items() if not p.endswith("/retrospective-digest.md"))
idxt = new_txt["docs/handover/retrospective-digest.md"]
kept = set(re.findall(r"`E-([0-9]+)`（", re.findall(r"記録に留めた 14 件と理由.*", idxt)[0]))  # 列挙の見出し語（`E-NNN`（理由））だけを拾う
rows = []
for k in range(596, 634):
    s = str(k); where = [p.split("/")[-1] for p in NEW if not p.endswith("/retrospective-digest.md") and re.search(rf"(?<![A-Za-z0-9_-])E-{k}(?![0-9])", new_txt[p])]
    rows.append((k, "記録に留める" if s in kept else "", ",".join(where)))
none = [r for r in rows if not r[1] and not r[2]]
both = [r for r in rows if r[1] and r[2]]
print(f"\n## [5] E-596〜E-633 の扱い（38 件）  扱いの分からないもの: {len(none)} 件 ／ 記録に留めたのに本文にも在るもの: {len(both)} 件")
for r in rows: print(f"  E-{r[0]}: {r[1] or r[2]}")
sys.exit(1 if (unexplained or no_reason or bad or bare or none) else 0)
```

### 6.2 出力（最終状態・`python3 verify.py 869ab97` → EXIT=0）

```
## 対象ファイル
  docs/handover/retrospective-digest-acceptance-and-ledgers.md 80 行
  docs/handover/retrospective-digest-change-and-design-docs.md 43 行
  docs/handover/retrospective-digest-kits-and-handover.md 49 行
  docs/handover/retrospective-digest-mechanized.md 159 行
  docs/handover/retrospective-digest-verify-and-report.md 71 行
  docs/handover/retrospective-digest-writing-instructions.md 147 行
  docs/handover/retrospective-digest.md 188 行

## [1] ID の包含（本文どうし）  基点 E-NNN 327 種 / 旧形式 30 種 → 新 E-NNN 378 種 / 旧形式 30 種
  含まれない E-NNN: 0 件
  含まれない旧形式: 0 件
  理由の付かない ID: 0 []

## [2] 基点の非空行 520 行のうち、新ファイル群に行として無いもの: 9 行
  L3: 索引冒頭の自己説明を「本書は索引」へ書き換えた（レビュー 高-1。ID を持たない） ｜ > 設計担当 Claude が指示書執筆前に毎回読む現役教訓のみを抽出。事例の詳
  L4: 同上 ｜ > `retrospective-log.md`(アーカイブ参照)を見る。S/T
  L5: 同上 ｜ > 「機構化済み一覧」に移しており、本文には載せない(機構が自動で強制する)。
  L60: 索引の「運用」の 1 文を「本索引の §0・§1 と、表が指すファイルを必読」へ書き換えた（ID を持たない） ｜ > 運用: 設計担当 Claude は指示書執筆時に本書を必読とする。`
  L211: writing §3：行末に E-602 を畳み込んだ（元の文は行頭から逐語で残る） ｜ - 設計書・CHANGE から数値・上限・否定形・画面の語を写す前に、実装を
  L316: verify §5：行末に E-605 を畳み込んだ ｜ - ★実測は同一セッション内の背中合わせだけを根拠にする。別時点の値どうしを
  L320: verify §5：E-534 の直後に E-618 を畳み込んだ ｜   ★フェーズ4 後半も同型が続いた（「検査を書いた」は「検査が効く」の証拠
  L346: change §6：E-519 の直後に E-596 を畳み込んだ ｜ - 「対策 A と対策 B の多層防御」を書くときは、片方だけが実装された状
  L401: accept §8：E-97 の直後に E-628 を畳み込んだ ｜ - 部分着地には 5 つの形がある——(1) 版ログにあるが本文に無い 
    L211 の前半 108 字が部分として在る: True
    L316 の前半 147 字が部分として在る: True
    L320 の前半 233 字が部分として在る: True
    L346 の前半 195 字が部分として在る: True
    L401 の前半 167 字が部分として在る: True
  理由の付かない行: 0

## [3] 転送の指す先 10 件のうち、見出しが無いもの: 0 件

## [4] E-NNN の併記が無い旧形式 ID: 0 件 []

## [5] E-596〜E-633 の扱い（38 件）  扱いの分からないもの: 0 件 ／ 記録に留めたのに本文にも在るもの: 0 件
  E-596: retrospective-digest-change-and-design-docs.md
  E-597: 記録に留める
  E-598: 記録に留める
  E-599: 記録に留める
  E-600: retrospective-digest-verify-and-report.md
  E-601: 記録に留める
  E-602: retrospective-digest-writing-instructions.md
  E-603: 記録に留める
  E-604: retrospective-digest-verify-and-report.md
  E-605: retrospective-digest-verify-and-report.md
  E-606: retrospective-digest-verify-and-report.md
  E-607: 記録に留める
  E-608: 記録に留める
  E-609: 記録に留める
  E-610: 記録に留める
  E-611: retrospective-digest-verify-and-report.md
  E-612: retrospective-digest-verify-and-report.md
  E-613: retrospective-digest-verify-and-report.md
  E-614: retrospective-digest-mechanized.md
  E-615: retrospective-digest-verify-and-report.md
  E-616: 記録に留める
  E-617: retrospective-digest-verify-and-report.md
  E-618: retrospective-digest-verify-and-report.md
  E-619: retrospective-digest-mechanized.md
  E-620: retrospective-digest-verify-and-report.md
  E-621: 記録に留める
  E-622: retrospective-digest-verify-and-report.md
  E-623: retrospective-digest-verify-and-report.md
  E-624: retrospective-digest-verify-and-report.md
  E-625: 記録に留める
  E-626: retrospective-digest-verify-and-report.md
  E-627: retrospective-digest-acceptance-and-ledgers.md
  E-628: retrospective-digest-acceptance-and-ledgers.md
  E-629: 記録に留める
  E-630: retrospective-digest-verify-and-report.md
  E-631: retrospective-digest-writing-instructions.md
  E-632: 記録に留める
  E-633: retrospective-digest-writing-instructions.md
```

- [1] の母集団は**本文どうし**（索引冒頭の再蒸留の記録を除く）である（レビュー 中-2 の取り込み。記録の段落にしか出ない ID が 24 件あり、そこを数えると本文の行を消しても通るため）。
- [2] の 9 行は、4 行が書き換え（索引冒頭の自己説明 3 行＝レビュー 高-1 の取り込み、「運用」の 1 文。どれも ID を持たない）で、5 行は既存の行へ畳み込んだものである。畳み込んだ行は、元の行の前半が部分として残っていることもスクリプトが確かめている。
- **使い捨ての正規表現の誤りを 2 つ直した**（最初の実行で [4] が 29 件・[5] に `E-628` が混ざった）。原因は、[4] が `M17-E14＝E-14` を後戻りで `M17-E1` と読んだことと、[5] が理由文中の言及（「`E-628` の貼り付け版」）を列挙として拾ったこと。検査の側の誤りであり、成果物は変えていない。

## 7. 検査の変更と陰性対照（§4.7）

| 検査 | 変更 |
|---|---|
| `check-artifact-integrity.sh` | 床を 1 本（digest 170 行）から 7 ファイルへ。各ファイルの実測のおよそ半分＝索引 93 ／ writing 73 ／ mechanized 79 ／ accept 40 ／ verify 35 ／ kits 24 ／ change 21（**合計 365 行。下げただけではない**）。**各ファイルが持つ節の見出しをすべて必須マーカーにした**（同じパスへ行を足す形で 13 行＝索引は表・§0・§1 ／ writing は §3・§4・§5・§7 ／ verify は §5・§7 ／ 他は 1 節ずつ）。★当初は 1 ファイル 1 見出しだけで、索引の §0・§1 を消しても緑だった（レビュー 中-1。取り込みで直し、対照 A・B で赤を示した）。**★見るのは見出しの有無と行数の床だけで、見出しを残して本文だけを消す壊し方は捕まえない**（床であって証明ではない。本文の逐語は `/retrospective-digest-update` の落とさない検査が見る） |
| `check-derived-docs.sh` | 対を 7 本（群の各ファイル ↔ log）へ。再生成の案内は「`/retrospective-digest-update`（群をまとめて）」 |
| `check-doc-inventory.sh` | 型 1 行 ／ 索引の例外表の説明を更新 |

陰性対照（作業ツリーで事故を起こし、退避コピーから `cp` で戻した。戻した後の `git status --short` は検査 3 本の変更だけ）:

```
### 対照1: 作業ごとのファイルを 1 本空にする（kits）
EXIT=1
OK  docs/handover/retrospective-digest.md
OK  docs/handover/retrospective-digest-writing-instructions.md
OK  docs/handover/retrospective-digest-mechanized.md
OK  docs/handover/retrospective-digest-acceptance-and-ledgers.md
OK  docs/handover/retrospective-digest-verify-and-report.md
NG  docs/handover/retrospective-digest-kits-and-handover.md: 空ファイル
OK  docs/handover/retrospective-digest-change-and-design-docs.md
結果: 違反 1 件
### 対照2: 作業ごとのファイルの中身を半分以下へ切る（writing を 60 行に）
EXIT=1
NG  docs/handover/retrospective-digest-writing-instructions.md: 行数 60 がベースライン下限 73 を下回る(生成が途中で壊れた可能性)
結果: 違反 1 件
### 対照3: 索引から「作業の種類 → 読むファイル」の表の見出しを消す
EXIT=1
NG  docs/handover/retrospective-digest.md: 必須マーカー '## 作業の種類 → 読むファイル' が無い(生成ヘッダが欠落している)
結果: 違反 1 件
### 対照4: 作業ごとのファイルを 1 本消す（change）→ check-derived-docs（情報提供型・常に EXIT=0）／ check-artifact-integrity
EXIT=0
| docs/handover/retrospective-digest-change-and-design-docs.md | (ファイルなし) | - | - | ⚠ 派生物が存在しない | /retrospective-digest-update(群をまとめて) |
artifact EXIT=1
NG  docs/handover/retrospective-digest-change-and-design-docs.md: 存在しない
### 対照5: check-doc-inventory から型の行を外した版で回す（本番の出力で retrospective-digest- の行は 0 件）
EXIT=0（情報提供型）
?   docs/handover/retrospective-digest-acceptance-and-ledgers.md
?   docs/handover/retrospective-digest-change-and-design-docs.md
?   docs/handover/retrospective-digest-kits-and-handover.md
?   docs/handover/retrospective-digest-mechanized.md
?   docs/handover/retrospective-digest-verify-and-report.md
?   docs/handover/retrospective-digest-writing-instructions.md
### 対照A（取り込み後・レビュー 中-1）: 索引の §0・§1 を丸ごと消す
EXIT=1
NG  docs/handover/retrospective-digest.md: 必須マーカー '## 0. ' が無い(生成ヘッダが欠落している)
NG  docs/handover/retrospective-digest.md: 必須マーカー '## 1. ' が無い(生成ヘッダが欠落している)
結果: 違反 2 件
### 対照B（取り込み後・レビュー 中-1）: verify の §7 を丸ごと消す
EXIT=1
NG  docs/handover/retrospective-digest-verify-and-report.md: 必須マーカー '## 7. ' が無い(生成ヘッダが欠落している)
結果: 違反 1 件
```

- 自己検査: `check-artifact-integrity.sh --self-test` EXIT=0（合格マーカー 1）／ `check-doc-inventory.sh --self-test` EXIT=0（合格マーカー 1）／ `check-derived-docs.sh` は `bash -n` で構文を確かめた（自己検査は ALLOW 表で免除されている）。

## 8. 否定形確認（§4.8）

```
$ grep -rn "retrospective-digest" .claude/commands/*.md docs/instructions/templates/ | grep -E "全文|通読"
.claude/commands/next_milestone_kit.md:303:| 14 | 投入推奨資料への retrospective-digest の追加(必須) | 生成するキットの**投入推奨資料に `docs/handover/retrospective-digest.md`(索引。§0・§1 は全作業に共通)と、設計卓の作業のファイル `retrospective-digest-writing-instructions.md` ／ `-acceptance-and-ledgers.md` ／ `-change-and-design-docs.md` ／ `-kits-and-handover.md` を必ず含める**(`M46-04`。★どのファイルが何を持つかは索引の §「作業の種類 → 読むファイル」の表が正本。製造向けの `-verify-and-report.md` は、設計卓が指示書でテスト・破壊確認を課すときに引く)。これは設計担当が指示書執筆時に毎回読む **現役教訓の蒸留版**(設計担当ミスの再発防止)。併せて「**投入直前に `/retrospective-digest-update` で再蒸留(Step 3-0b)し、開発者が commit+push した版を直読させること(添付フォールバック時は最新版を貼る)**」「機構化済みの教訓は本書から除外され code-facts / playbook が自動で強制する」旨を注記する。**`docs/handover/retrospective-log.md` は起動時の必読から外す(任意参照のまま)**、設計担当の **起動時必読** は digest とする(log は全期間の全量記録で毎回通読しない)。ただし単に『アーカイブ参照』とだけ書かず、キットには以下 3 点を必ず明記して **更新責任の所在を示す**: **(1) retrospective-log の更新責任は設計担当(Web 版)にある**(マイルストーン完了時に当該期間のミス・教訓を追記)、**(2) digest は設計担当にとって読み取り専用で、その更新は Claude Code が `/retrospective-digest-update` で行う**、**(3) log は更新が必要になったとき/事例を遡るときに開発者へ投入を要求して読む・追記する**。base kit に既出なら鮮度・注記のみ更新、無ければ追加する |
.claude/commands/next_phase_kit.md:305:- **B 設計担当恒久資料**(必須): design-instruction-playbook(**3.0.0 以降は索引。★本文は `docs/handover/playbook-*.md`**——`playbook-common.md` は必ず、他は索引 §0.4 の表で作業の種類ごとに投入する)/ **retrospective-digest.md**(現役教訓の蒸留版=設計担当の必読。**`M46-04` 以降は索引。★本文は `docs/handover/retrospective-digest-*.md`**——索引の §0・§1 は必ず、設計卓の作業のファイル 4 本を併せて投入する。**投入直前に `/retrospective-digest-update` で再蒸留**)/ retrospective-log(全期間の全量記録=アーカイブ参照、毎回通読しない)/ architecture-patterns / change-number-registry / **code-facts.md**(機械的事実の参照元。**投入直前に `/regen_code_facts` で再生成**して現行コードと一致させる)/ **docs-map.md**(文書ID ⇄ 実パス・役割マップ。**投入直前に `/regen_docs_map` で再生成**して現行 docs 構成と一致させる)/ **設計テンプレ集 `docs/instructions/templates/`**(各成果物の書式・粒度の手本。GitHub 直読=生成規則 7。添付フォールバック時のみ `bash scripts/generate-template-zip.sh` で `design-templates.zip` を再生成して添付)
件数=2

$ grep -noP "M[0-9]+-E([0-9]+)(?![0-9])(?!＝E-\1(?![0-9]))" docs/handover/retrospective-digest*.md
件数=0
（対照: 併記つき旧形式 ID の出現数=40）

$ grep -rn "retrospective-digest\.md" .claude/commands/*.md docs/instructions/templates/ docs/process/*.md | grep "該当節"
docs/instructions/templates/M{N}-{NN}-{slug}.template.md:262:<!-- 記入指針: DES 節は行レベル参照。code-facts の該当節も指定し、製造が読むべき範囲を絞る。教訓の蒸留版は「`retrospective-digest-<作業>.md` §N」のようにファイルと節で名指す（M46-04。digest は索引 retrospective-digest.md ＋ 作業の種類ごとのファイル。製造向けは主に retrospective-digest-verify-and-report.md） -->
docs/process/parallel-board.md:581:| **D-983** | 2026-09-24 | **【★★`M46-04`（retrospective-digest を作業の種類で分ける）の三点セットを発行した】** **★成果物**＝`docs/instructions/M46-04-retrospective-digest-by-work.md` ／ `reviews/M46-04-review-checklist.md`（1.0.0）。**CHANGE なし。** **★(1) 形**＝`retrospective-digest.md` は**名前を変えずに**索引 ＋ 共通（§0 機構・§1 構造的アンチパターン＝どの作業でも常に読む）にする。作業ごとのファイルは playbook と同じ分け方 ＋ 製造・レビューが引く教訓（**製造 CLI と `review_plan` も digest の「該当節」を読むため**）。置き場の推し＝`docs/handover/retrospective-digest-<作業>.md` ＋ 型の追加（Plan の承認＝`AGENTS.md` §10.Y の承認）。**他の文書から引かれている節番号は索引に転送の 1 行で残す。** **★(2) 再蒸留**＝log の `E-629` まで（未収載の §6.6.26〜§6.6.36）。同族の教訓はまとめてよい（出典の ID は全部残す）。**番号を `E-NNN` に揃える**（旧形式に併記。log は書き換えない）。 **★(3) 最重要の検査**＝基点の digest の教訓の ID の集合 ⊆ 新しいファイル群の ID の集合（外した ID は 1 件ずつ理由つき）。 **★(4) 合わせるもの**＝`/retrospective-digest-update`（権限境界を広げる。log と playbook は読むだけ・提案だけのまま。**docs-map は再生成しない**）／ 読む側（製造 CLI・`review_plan`・キット生成・テンプレート）／ 検査（`check-artifact-integrity.sh` の digest の行数の床＝**下げるだけで済ませない** ／ `check-derived-docs.sh` ／ `check-doc-inventory.sh`。**陰性対照つき**）。 **★(5) 開発者の決定を守る**＝**log は 1 文字も変えない**（`D-967`）。**教訓を消すのは開発者の手番**（`D-196`）。 **★並列**＝ソースに触れないため `M42-02` ／ `M42-03` ／ `M44-05` と並列可。**投入は `M46-03` が `main` に入った後。`.claude/commands/` と `scripts/` の変更は走行中のサブが無いときにマージ。** **★採番＝なし。** |
件数=2
```

- **1 行目（2 件）の判定**: `next_milestone_kit.md:303` の「通読しない」は「`retrospective-log.md` は…毎回通読しない」、`next_phase_kit.md:305` の「毎回通読しない」は「retrospective-log(全期間の全量記録…)」についての記述である。**digest を全文・通読させる書き方は 0 件。**
- **2 行目**: 0 件（併記つきの出現は 40）。
- 参考の 3 行目（「該当節」）: テンプレートの行は code-facts の該当節についての記述、`parallel-board.md` の行は設計卓の裁定 `D-983`（歴史記録）である。

## 9. 常設検査の全数（段 (iii)）

`for c in <rules-machine-checks の表の全数・リリース系 4 本を除く 16 本>; do bash $c > out/$n.txt 2>&1; echo "$n EXIT=$?"; done`（出力は全量をファイルへ落とした。**逐語の出力は Phase D 後の再実行分を §12 に貼る**＝レビュー 低-1）

| 検査 | 着手前（`869ab97`） | Phase A 後（`f96ec14`） |
|---|---|---|
| `check-artifact-integrity`（1 本目） | EXIT=0 | EXIT=0（違反なし。digest の床 7 本とも OK） |
| `check-browser-storage-keys` | EXIT=0 | EXIT=0 |
| `check-completion-report-md-emphasis` | EXIT=0 | EXIT=0 |
| `check-derived-docs`（情報提供型） | EXIT=0 | EXIT=0（digest の 7 行とも ✅） |
| `check-doc-inventory`（情報提供型） | EXIT=0 | EXIT=0（型に無いファイルとして `retrospective-digest-` は 0 件） |
| `check-doc-refs` | EXIT=0 | **EXIT=1**（`.claude/commands/retrospective-digest-update.md` → `docs/progress/M46-04-completion-report.md` が存在しない。★本報告の作成で解消する前方参照。Phase D 後の再実行は §12） |
| `check-enum-sync` | EXIT=0 | EXIT=0 |
| `check-followup-backlog` | EXIT=0 | EXIT=0 |
| `check-import-order` | EXIT=0 | EXIT=0 |
| `check-instruction-format` | EXIT=0 | EXIT=0 |
| `check-md-emphasis`（ベースライン固定型・床 149） | EXIT=0 | EXIT=0（違反なし） |
| `check-migration-license` | EXIT=0 | EXIT=0 |
| `check-progress-log-index` | EXIT=0 | EXIT=0（★完了報告を作った後は EXIT=1 になる＝索引行がまだ無い。Phase D で解消。§12） |
| `check-public-snapshot` | EXIT=0 | EXIT=0 |
| `check-stop-discipline` | EXIT=0 | EXIT=0 |
| `check-third-party-attribution` | EXIT=0 | EXIT=0 |

- **digest の群の閉じない強調**: ファイル引数モードで 41 行。**基点の digest の 41 行と同じ行である**（旧形式 ID の併記だけを正規化し、`diff` で一致を確かめた）。**新しく書いた行は 1 行も増やしていない。**
- **E2E・Go・Vitest は回していない**（段 (iii)）。`git diff --stat 869ab97 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/` の出力は空。

## 10. 変更統計と品質チェック

```
$ git diff --stat 869ab97
 .claude/commands/check_derived_docs.md             |   2 +-
 .claude/commands/cleanup_docs.md                   |   4 +-
 .claude/commands/implement_plan_full.md            |   4 +-
 .claude/commands/next_milestone_kit.md             |  10 +-
 .claude/commands/next_phase_kit.md                 |  12 +-
 .claude/commands/retrospective-digest-update.md    |  39 +-
 .claude/commands/review_plan.md                    |   2 +-
 .../retrospective-digest-acceptance-and-ledgers.md |  80 ++++
 .../retrospective-digest-change-and-design-docs.md |  43 ++
 .../retrospective-digest-kits-and-handover.md      |  49 ++
 docs/handover/retrospective-digest-mechanized.md   | 159 +++++++
 .../retrospective-digest-verify-and-report.md      |  71 +++
 .../retrospective-digest-writing-instructions.md   | 147 ++++++
 docs/handover/retrospective-digest.md              | 487 +++-----------------
 .../M{N}-RESEARCH-{NN}-{slug}.template.md          |   4 +-
 .../templates/M{N}-{NN}-{slug}.template.md         |   2 +-
 docs/process/rules-machine-checks.md               |   4 +-
 docs/process/rules-work-map.md                     |  12 +-
 docs/progress/M46-04-completion-report.md          | 506 +++++++++++++++++++++
 docs/progress/m46-04-review.md                     | 153 +++++++
 docs/progress/progress-log.md                      |   6 +
 scripts/check-artifact-integrity.sh                |  21 +-
 scripts/check-derived-docs.sh                      |  11 +-
 scripts/check-doc-inventory.sh                     |   3 +-
 24 files changed, 1353 insertions(+), 478 deletions(-)
```

- **新規のつもりのファイル（6 本）は `+` だけである**（deletions 0）。作る前の `git status --short` が空で、同名のファイルが無いことを確かめた（`E-225`）。
- `git diff --stat 869ab97 -- docs/handover/retrospective-log.md docs/handover/design-instruction-playbook.md docs/handover/playbook-*.md docs/handover/followup-backlog.md AGENTS.md docs/design .github Makefile web internal migrations character_data docs/handover/docs-map.md` → 空（**log・playbook・followup・`AGENTS.md`・ソース・design・docs-map の差分 0**）。
- `git diff --diff-filter=D --name-only 869ab97` → 空（**削除 0**）。新規依存 0。
- `retrospective-digest.md` の 479 行の変更は、本文を分冊へ移したことによる（行は §6 の [2] で逐語であることを確かめた）。

## 11. ■ 併せて更新が要るもの

- **消費した番号**: なし（CHANGE・マイグレ連番とも消費していない）。
- **版を上げた文書**: `docs/process/rules-work-map.md` 1.1.0 → 1.1.1 ／ `docs/process/rules-machine-checks.md` 1.1.0 → 1.1.1。版の写しを `grep` で探したが、生きた文書に写しは無かった（設計伝達レポート `20260924-m46-03` の見出しに 1.1.0 があるが歴史記録）。
- **新しく作った文書（`docs-map.md` の再生成で拾われるもの）**: `docs/handover/retrospective-digest-{writing-instructions,acceptance-and-ledgers,change-and-design-docs,kits-and-handover,verify-and-report,mechanized}.md` の 6 本。**`docs-map.md` は再生成していない**（設計卓が受理の手番で再生成する＝`D-979`）。
- **Codex の派生物の同期**: 変えたコマンドは `check_derived_docs` ／ `cleanup_docs` ／ `implement_plan_full` ／ `next_milestone_kit` ／ `next_phase_kit` ／ `retrospective-digest-update` ／ `review_plan` の 7 本。`docs/human-notes/codex/README.md` §5 の同期トリガー表では、製造系コマンドの本文変更は「原則同期不要（Skill が同じファイルを直接読む）」、設計・指示書系は「原則同期不要（Claude 専用）」である。`.agents/`・`.codex/` には digest を名指す箇所が無い（`grep -rln digest .agents .codex` → 0 件）。**⇒ 同期が要る箇所は見つからなかった。`/sync_codex_config` で互換性だけ確かめる手番を設計卓が決める。**
- **playbook へ昇格させる提案**（提案のみ。playbook は変えていない）:
  1. **playbook §0.1 の表と本文**が `retrospective-digest.md` を 1 ファイルとして書いている（「現役教訓のみ、指示書執筆時に必読」）。⇒ 「索引 ＋ 作業の種類ごとのファイル（索引の表で引く）」へ直す提案。
  2. **「見本・母集団の偏り」（`E-606`・`E-613`・`E-620`・`E-622`・`E-626`）** は 2 期にまたがって 5 回出た。log §6.6.32 の `E-613` が「画面の実測を求める指示書テンプレートへ、幅を決める要素を持つ行と持たない行を両方入れる」を候補に挙げている。⇒ playbook-writing-instructions の §4 系へ「実測を課すときは、結果を決める要素が在る条件と無い条件の両方を見本に入れさせる」を新設し、テンプレートへ落とす提案。
  3. **「共有部品の面を数える」（`E-311`・`E-611`・`E-615`・`E-623`）** は playbook §4.39（面の数え上げは共通部品を使っている面で行う）と同族である。⇒ §4.39 へ「テストの足場（モック）も面として数える」を足す提案。
  4. **`E-607`（`page.addStyleTag` で案の効果を本番に触らず測る）** は log が「画面の決定材料サブの指示書に書く（設計卓の手番）」としている。⇒ 指示書テンプレートの記入指針へ 1 行足す提案。

## 12. Phase D の記録と検査の結果

（`progress-log.md` へ索引行を追記した後、常設検査 16 本を再実行した。出力は全量をファイルへ落とし、下に主要な部分を逐語で貼る。★`**` は本報告の閉じない強調を避けるため全角 `＊＊` に置き換えた）

| 検査 | EXIT |
|---|---|
| `check-artifact-integrity` | 0 |
| `check-browser-storage-keys` | 0 |
| `check-completion-report-md-emphasis` | 0 |
| `check-derived-docs` | 0 |
| `check-doc-inventory` | 0 |
| `check-doc-refs` | 0 |
| `check-enum-sync` | 0 |
| `check-followup-backlog` | 0 |
| `check-import-order` | 0 |
| `check-instruction-format` | 0 |
| `check-md-emphasis` | 0 |
| `check-migration-license` | 0 |
| `check-progress-log-index` | 0 |
| `check-public-snapshot` | 0 |
| `check-stop-discipline` | 0 |
| `check-third-party-attribution` | 0 |

**`check-artifact-integrity.sh`（1 本目）の §2 生成物と結果**

```
OK  docs/handover/code-facts.md
OK  docs/handover/docs-map.md
OK  docs/handover/retrospective-digest.md
OK  docs/handover/retrospective-digest-writing-instructions.md
OK  docs/handover/retrospective-digest-mechanized.md
OK  docs/handover/retrospective-digest-acceptance-and-ledgers.md
OK  docs/handover/retrospective-digest-verify-and-report.md
OK  docs/handover/retrospective-digest-kits-and-handover.md
OK  docs/handover/retrospective-digest-change-and-design-docs.md
OK  docs/handover/retrospective-digest.md
OK  docs/handover/retrospective-digest.md
OK  docs/handover/retrospective-digest-writing-instructions.md
OK  docs/handover/retrospective-digest-writing-instructions.md
OK  docs/handover/retrospective-digest-writing-instructions.md
OK  docs/handover/retrospective-digest-verify-and-report.md
OK  docs/human-notes/custom-commands.md
結果: 違反なし
```

**`check-progress-log-index.sh`**

```
# progress-log 索引行チェック

対象 commit: `b7a21d6`

## 1. 製造 CLI の索引行手順(ルールが消えていないか)

OK  .claude/commands/implement_plan.md に索引行の節がある
OK  .claude/commands/implement_plan_full.md に索引行の節がある
OK  .claude/commands/incorporate_plan.md に索引行の節がある

## 2. 完了報告 → progress-log の追記カバレッジ

OK  検査した 139 件すべてが progress-log に現れる(ALLOW 除外 17 件)

結果: 違反なし
```

**`check-md-emphasis.sh`（ベースライン固定型）**

```
# Markdown の閉じない強調の検査

対象 commit: `b7a21d6` / 対象 414 ファイル
判定: CommonMark 実装で 1 行ずつ描画し、コードスパンを除いた出力にリテラルの `＊＊` が残る行

現在 149 行 / ベースライン 149 行

OK  ベースラインどおり(増加なし)

結果: 違反なし
```

**`check-doc-refs.sh`**

```
# dead file reference 検査

対象 commit: `b7a21d6` / 対象 48 ファイル
対象範囲: CLAUDE.md ／ AGENTS.md ／ docs/process/rules-*.md ／ web/CLAUDE.md ／ .claude/rules/*.md ＋ .claude/commands/*.md(ルール面)


結果: dead reference なし(例示 8 件は ALLOW 表で除外。--list-allow で一覧)
```

**`check-derived-docs.sh`（情報提供型）の digest の行**

```
| docs/handover/retrospective-digest.md | 08c3e86 2026-09-25 | b1622ac 2026-09-24 | 0 / 1 件 | ✅ 最新 | - |
| docs/handover/retrospective-digest-writing-instructions.md | 08c3e86 2026-09-25 | b1622ac 2026-09-24 | 0 / 1 件 | ✅ 最新 | - |
| docs/handover/retrospective-digest-acceptance-and-ledgers.md | 2d71f09 2026-09-25 | b1622ac 2026-09-24 | 0 / 1 件 | ✅ 最新 | - |
| docs/handover/retrospective-digest-change-and-design-docs.md | 2d71f09 2026-09-25 | b1622ac 2026-09-24 | 0 / 1 件 | ✅ 最新 | - |
| docs/handover/retrospective-digest-kits-and-handover.md | eef1932 2026-09-25 | b1622ac 2026-09-24 | 0 / 1 件 | ✅ 最新 | - |
| docs/handover/retrospective-digest-verify-and-report.md | 2d71f09 2026-09-25 | b1622ac 2026-09-24 | 0 / 1 件 | ✅ 最新 | - |
| docs/handover/retrospective-digest-mechanized.md | 2d71f09 2026-09-25 | b1622ac 2026-09-24 | 0 / 1 件 | ✅ 最新 | - |
```

**`check-doc-inventory.sh`（情報提供型）の結果行**

```
型 25 件 ／ 既知の例外 24 件(--list-allow で一覧)
```

- **完了報告そのものを入力に取る検査**（`check-progress-log-index.sh` ／ `check-completion-report-md-emphasis.sh` ／ `check-doc-inventory.sh`）は、本節を書き終えた後にもう一度回した（結果は下の 1 行）。

```
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
```


## 13. レビュー結果

- **レビュー報告書**: `docs/progress/m46-04-review.md`（fresh subagent・非 fork）。**指摘は高 1 ／ 中 3 ／ 低 7。** レビュアーは §6.1 のスクリプトを再実行して同じ出力（EXIT=0）を得、「記録に留める」の 3 件（`E-599`・`E-609`・`E-625`）を抜き取って log と照合した。
- **「高」指摘の不採用: 0 件**（高-1 は採用）。再レビューの往復: 1 回（上限 2 回に達していない）。

製造（`/ipf M46-04` の Phase C）が 2026-09-25 に判定した。取り込みのコミットは `08c3e86`。**「高」指摘の不採用は 0 件**。

| 指摘 | 採否 | 理由 ／ やったこと |
|---|---|---|
| 高-1 索引冒頭の自己説明が単一ファイル時代のまま | **採用** | 索引 L3〜L7 を「本書は索引。§0・§1 だけが本文、他は作業の種類ごとのファイル。機構化済み一覧は `retrospective-digest-mechanized.md`。読むのは設計卓と製造・レビュー」へ書き換えた。日付つきの追記段落は歴史記録として残した |
| 中-1 床が §0・§1 や verify §7 の消失を捕まえない | **採用** | `check-artifact-integrity.sh` へ同じパスの行を足し、各ファイルが持つ節の見出しをすべて必須マーカーにした（13 行）。対照 A（索引の §0・§1 を消す）は EXIT=1・NG 2 件、対照 B（verify の §7 を消す）は EXIT=1・NG 1 件。完了報告 §7 の記述を実装に合わせ、「見出しを残して本文だけ消す壊し方は捕まえない」という限界を明記した |
| 中-2 落とさない検査が ID の包含だけ | **採用** | コマンドの手順を (a) 行の逐語照合（主たる検査）・(b) 本文どうしの ID の包含・(c) 今回の範囲・(d) 転送・(e) 併記の 5 点にした。使い捨てのスクリプトも [1] の母集団を本文どうしへ変えて再実行した（EXIT=0） |
| 中-3 コマンドが `docs/progress/` の完了報告を雛形として指している | **採用** | 完了報告への参照を外し、検査の要件をコマンド本文に自己完結で書いた。回ごとに固有の値はスクリプトの冒頭で宣言し、前回のスクリプトをそのまま回さないことを明記した。`scripts/` への恒久化は開発者の承認事項なので、していない |
| 低-1 §9 に出力の逐語が無い | **採用** | Phase D 後の再実行分を完了報告 §12 に逐語で貼る |
| 低-2 `check-progress-log-index` の EXIT=1 が報告に無い | **採用** | 完了報告 §9 に注記した。Phase D で索引行を足した後の再実行を §12 に貼る |
| 低-3 log の反映欄と扱いが違う 4 件の理由が無い | **採用** | 完了報告 §4.2 に `E-611`・`E-617`・`E-622`（指示書 §4.3 が名指した同族の組）と `E-614`（機構が実在）の理由を足した |
| 低-4 コマンドの是正の説明文が撤回した行数目標を引用している | **採用** | 引用を外した（`E-617` の自己適用） |
| 低-5 §4.1 の範囲のラベルと行が食い違っている | **採用** | ラベルから行番号を外し、行の列だけを正とした |
| 低-6 蒸留で落ちた要素 | **一部採用** | `E-633` の「実際のマイグレで 2 回起動するテストを課す」を writing §3 の行へ足した。`E-620` の設計卓の側の句は、「1 件の教訓は 1 ファイルにだけ置く」の規則に反する写しになるので足さない（索引の表の注記「指示書でテスト・計測を課すときは verify §5 を引く」で引ける） |
| 低-7 `rules-work-map.md` の他の行が作業のファイルを名指していない | **採用** | 設計卓の受理・CHANGE・キットの 3 行と、§1.1（製造）の冒頭に作業のファイルを名指した（1.1.1 の説明も更新した） |

- **再レビュー**: 行っていない（往復は 1 回。「高」を不採用にしたものは無く、停止規律の上限にも達していない）。

