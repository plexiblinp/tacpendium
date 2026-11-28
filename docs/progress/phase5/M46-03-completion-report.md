# M46-03 完了報告：playbook を作業の種類ごとに分ける（退役の反映 ／ 構造の崩れの是正 ／ 表に設計卓の行）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M46-03-playbook-split-by-work.md` v1.0.0 |
| 実行 | `/ipf M46-03`（`implement_plan_full`）。Plan Mode で計画を提示し、**開発者が 2026-09-24 に承認**（未決 3 点＝置き場と型 ／ 38 節の扱い ／ 統合節の残し方、すべて推奨どおり） |
| 着手基点 | `29e5a41`（ブランチ `claude/m46-03-docs-update-guide-njk936`） |
| 実施日 | 2026-09-24 |
| 段 | **段 (iii)**（ソースに触れない。`docs/`・`scripts/`・`.claude/`・`AGENTS.md` のみ） |
| 開発者の追加指示（引数） | 「`docs/handover/docs-map.md` は再生成しないこと（設計卓が受理の手番で再生成する）。版を上げた文書は完了報告の『■ 併せて更新が要るもの』に列挙すること」 |

---

## 1. 要約

- **playbook（3,490 行・101 節）を、作業の種類ごとの本文 5 本と索引に分けた。** 本文は `docs/handover/playbook-{common,writing-instructions,acceptance-and-ledgers,change-and-design-docs,kits-and-handover}.md`。`design-instruction-playbook.md` は索引になり、版を **2.54.1 → 3.0.0** に上げた。
- **節番号は 1 つも付け替えていない。** 索引は 101 節の見出しをすべて元の番号で持ち、各見出しの下に在り処を 1 行だけ置く。§5 の 3 検査は、理由の付かない欠落 0 ／ 索引に無い番号 0 ／ 指す先に見出しが無いもの 0。
- **退役（`D-969`）**: §6・§9・§14 は archive へ移した（**§4.22 は一度 archive へ移したが、完了後に開発者が退役を取り消し、本文へ戻した**＝§14）。6 節は代表の節へ統合した（本文は逐語）。§4.46・§4.47 は `rules-work-map.md` §4 へ移設した。§4.3 は残した。
- **製造向けの 38 節を判定した。** 製造が守る規則は 6 節で、`docs/process/rules-verify-and-report.md`（新規）へ移した。残る 32 節は playbook に残し、索引から引かせる。
- **§2.4 の各行を直した。** `rules-work-map.md` には設計卓の 4 行を埋めた。読む側の導線は 5 本のコマンドと 1 本のルール、テンプレート 4 本を直した。`AGENTS.md` の変更は 1 行。
- **`docs-map.md` は再生成していない**（開発者の追加指示）。

## 2. DoD の充足（指示書 §7）

| DoD | 結果 | 根拠 |
|---|---|---|
| 7.1-1 101 節がすべて索引から 1 か所へ解決する | ◎ | §6 の [2]・[3] が 0 件 |
| 7.1-2 本文が逐語で移っている | ◎ | §6 の [1]。基点の非空行 2,310 行のうち新ファイル群に無い行は 13 行で、13 行すべてに理由がある（§6.3） |
| 7.1-3 `D-969` を 8 行すべて反映。§4.3 が残る | ◎ | §4.3 の表。§4.3 は `playbook-writing-instructions.md` に在る |
| 7.1-4 §2.4 の各行 | ◎ | §4.4 の表 |
| 7.1-5 `rules-work-map.md` に設計卓の行 | ◎ | 同書 §1.2 の 4 行（**1.1.0**） |
| 7.1-6 読む側の導線がファイルの形に依存していない | ◎ | §4.5 |
| 7.1-7 §4.8 の否定形確認 4 行が 0 件 | ◎ | §7 |
| 7.2 常設検査の全数 | ◎ | §8（Phase A 後）・§10（Phase D 後の再実行。16 本 EXIT=0） |
| 7.3 `AGENTS.md` の差分が 1 行 ／ ソース・design・retrospective・followup の差分 0 | ◎ | §9 |

## 3. 置き場（§4.1）と振り分け（§4.2）

### 3.1 形

- **索引** `docs/handover/design-instruction-playbook.md`（**3.0.0**）が持つもの: メタ表・更新履歴・§0（**§0.4「作業の種類 → 読むファイル」を新設**）と、残る 99 節の見出しと在り処 1 行。
- **本文** `docs/handover/playbook-*.md` の 5 本。**独自の版は持たない**（「索引の版に従う」とだけ書く。`E-76`）。
- **型の追加**: `scripts/check-doc-inventory.sh` に `docs/handover :: ^playbook-[a-z0-9-]+\.md$` を足した（**開発者承認＝Plan の承認**・`AGENTS.md` §10.Y）。
- **archive** `docs/handover/archive/playbook-retired-20260923.md`。冒頭に「`D-969`。**削除ではない**」と書いた。
- **製造の規則** `docs/process/rules-verify-and-report.md`（1.0.0）。既存の型 `rules-*` に合う。`AGENTS.md` にはポインタを置かず、`rules-work-map.md` §1.1 から引かせる。

### 3.2 節の振り分け表（101 行）

- **規則**: 1 節は 1 ファイルにだけ置く。§4 の節は、各ファイルの中で番号順に並べた。§4.26.1・§4.26.2 は `####` にした。
- **推測で決めた置き場（1 件）**: **§4.55** は調査の分類では (3) だが、統合で取り込む §4.68・§4.71 がどちらも (1) なので、`playbook-writing-instructions.md` に置いた。

| # | 節 | 見出し（40 字で切る） | 置き場 |
|---|---|---|---|
| 1 | 更新履歴 | 更新履歴 | 索引に本文ごと残す |
| 2 | §0 | 0. 本書の位置付けと使い方 | 索引に本文ごと残す |
| 3 | §1 | 1. 役割定義 | `playbook-common.md` |
| 4 | §2 | 2. 指示書テンプレート | `playbook-writing-instructions.md` |
| 5 | §3 | 3. 例外条項(§2.4)の運用パターン | `playbook-writing-instructions.md` |
| 6 | §4 | 4. 設計原則集（旧「禁則表現と曖昧さの除去」・v2.0.0 で改称） | `playbook-writing-instructions.md` |
| 7 | §4A | 4A. 狭義の禁則表現（§4.1〜§4.4） | `playbook-writing-instructions.md` |
| 8 | §4.1 | 4.1 禁則表現リスト | `playbook-writing-instructions.md` |
| 9 | §4.2 | 4.2 言い換えパターン | `playbook-writing-instructions.md` |
| 10 | §4.3 | 4.3 セルフチェック手順 | `playbook-writing-instructions.md` |
| 11 | §4.4 | 4.4 条件付き OK の書き方 | `playbook-writing-instructions.md` |
| 12 | §4B | 4B. 設計原則（§4.5〜§4.17・反省の蓄積） | `playbook-writing-instructions.md` |
| 13 | §4.5 | 4.5 フローの素直さ原則(M3-01 反省、v1.2.0 で追加) | `playbook-writing-instructions.md` |
| 14 | §4.6 | 4.6 UI ライブラリの実態確認原則(M3-02 反省、v1.3.0 で追加) | `playbook-writing-instructions.md` |
| 15 | §4.7 | 4.7 新エラー型導入時の全ハンドラ列挙原則(M3-02 反省、v1.4.0 で… | `playbook-writing-instructions.md` |
| 16 | §4.8 | 4.8 列挙定数の即時同期原則(M3-04 反省、v1.5.0 で追加) | `playbook-writing-instructions.md` |
| 17 | §4.9 | 4.9 実物確認原則: 既存 UI コンポーネントの 3 点セット／設計書内の節… | `playbook-writing-instructions.md` |
| 18 | §4.10 | 4.10 新規 UI 画面の「表示項目 ↔ 既存実装実態」対応表作成原則(M6-… | `playbook-writing-instructions.md` |
| 19 | §4.11 | 4.11 「将来送り / スコープ外」決定の帰結明記原則(M9-3 反省、v1.… | `playbook-writing-instructions.md` |
| 20 | §4.12 | 4.12 マイルストーン構造・作業枠の独断拡張禁止原則(M9-5 反省、本版で追… | `playbook-writing-instructions.md` |
| 21 | §4.13 | 4.13 i18n キー追加指示の書き方(M15-2 反省、本版で追加) | `playbook-writing-instructions.md` |
| 22 | §4.14 | 4.14 「改変しない」の粒度と回帰ゲート(M17-3 反省、v1.13.0 で… | `playbook-writing-instructions.md` |
| 23 | §4.15 | 4.15 裁量を認めた項目の下流を数字で固定しない(M17-4 反省、v1.13… | `playbook-writing-instructions.md` |
| 24 | §4.16 | 4.16 導出データの契約には「導出元」を書く(M17-5 反省、v1.13.0… | `playbook-writing-instructions.md` |
| 25 | §4.17 | 4.17 破壊的マイグレの定型観点(M17-6 反省、v1.13.0 で追加) | `playbook-writing-instructions.md` |
| 26 | §4.18 | 4.18 撤回・確定した論点は「その論点が登場する全箇所」へ波及させる(M19-… | `playbook-writing-instructions.md` |
| 27 | §4.19 | 4.19 新列・新表を参照する SQL は「マイグレ実行順序」で検証する(M18… | `playbook-writing-instructions.md` |
| 28 | §4.20 | 4.20 自由改訂資料の項目は、番号ではなくスラッグで参照する | `playbook-writing-instructions.md` |
| 29 | §4.21 | 4.21 設計判断・原則の書き方 | `playbook-kits-and-handover.md` |
| 30 | §4.22 | 4.22 配置指示・パッチの作り方（E-80／E-81／E-88／E-89 由来… | `playbook-writing-instructions.md`（**2026-09-24 に退役を取り消した**＝§14） |
| 31 | §4.24 | 4.24 引き継ぎ資料に書いてはいけないこと（v2.13.1 で追加） | `playbook-kits-and-handover.md` |
| 32 | §4.25 | 4.25 引き継ぎ資料を「新しく作る」前に（開発者要求 2026-08-13、v… | `playbook-kits-and-handover.md` |
| 33 | §4.26 | 4.26 ★★指示書に「前提」を書いたら、その前提を実査項目にする（`M-70`… | `playbook-writing-instructions.md` |
| 34 | §4.26.1 | 4.26.1 ★★指示書に「機序」を書いたら、機序も実査項目にする（`M-71`… | `playbook-writing-instructions.md` |
| 35 | §4.26.2 | 4.26.2 ★「参照する子表」を列挙させるときは、CASCADE ではなく「参… | `playbook-writing-instructions.md` |
| 36 | §4.27 | 4.27 ★サブの分割・移送をしたら、実装コード内の言及も写し先である（`D-5… | `playbook-writing-instructions.md` |
| 37 | §4.28 | 4.28 ★★破壊確認の「期待」は、壊す対象と同じ層で書く（`M-73` 由来・… | `playbook-writing-instructions.md` |
| 38 | §4.29 | 4.29 ★★API 経路の逐語は、設計伝達レポート本文へ埋めさせる（`D-49… | `playbook-writing-instructions.md` |
| 39 | §4.30 | 4.30 ★★目的を書いたら、「その手段でその目的が達成できるか」を書いた本人が… | `playbook-writing-instructions.md` |
| 40 | §4.64 | 4.64 ★★★規約集の一部を名指しすると、名指ししなかった規約は「読まなくてよ… | `playbook-writing-instructions.md` |
| 41 | §4.63 | 4.63 ★★★改名を伴うサブの「旧名 0 件」は達成不能である。⇒ 「生きてい… | `playbook-writing-instructions.md` |
| 42 | §4.62 | 4.62 ★★★設計卓が引き継ぐ作法は、日付つき起動プロンプトではなく本書へ書く… | `playbook-acceptance-and-ledgers.md` |
| 43 | §4.61 | 4.61 ★★★「`<pkg>/` の差分 0」型の完了条件は、ディレクトリでは… | `playbook-writing-instructions.md` |
| 44 | §4.60 | 4.60 ★★★先行反映した設計書は、製造の作業ツリーに届かない（`M26-05… | `playbook-change-and-design-docs.md` |
| 45 | §4.59 | 4.59 ★★母数を指示書へ書くなら、出典と実測日を併記し、実査で数え直させる（… | `playbook-writing-instructions.md` |
| 46 | §4.58 | 4.58 ★★「既存の◯◯に任せる」と書いたら、その◯◯の実在を実査項目にする（… | `playbook-writing-instructions.md` |
| 47 | §4.57 | 4.57 ★★正本を要約して指示書へ写すとき、意味が反転していないかを逐語と並べ… | §4.34 へ統合（本文は逐語で `playbook-writing-instructions.md` の §4.34 末尾） |
| 48 | §4.56 | 4.56 ★★契約は作られた目的とともに読む——並列のための条項は、並列が終われ… | `playbook-writing-instructions.md` |
| 49 | §4.55 | 4.55 ★★参照先を書いたら、そこに記述が在ることを確かめる（`M-102` … | `playbook-writing-instructions.md` |
| 50 | §4.54 | 4.54 ★★as-built を書くときは「そう決めた」のか「そうなっている」… | §4.31 へ統合（本文は逐語で `playbook-change-and-design-docs.md` の §4.31 末尾） |
| 51 | §4.53 | 4.53 ★★「速度でしか差が出ない変更」を入れたら、その裏返しにも検出器が要る… | `playbook-change-and-design-docs.md` |
| 52 | §4.52 | 4.52 ★★開発者判断を得たら、完了報告へ逐語で残させる（`M24-06` 由… | `playbook-writing-instructions.md` |
| 53 | §4.51 | 4.51 ★★契約を持つ節の台帳を持ち、起票の前に当該サブの動詞で `grep`… | `playbook-writing-instructions.md` |
| 54 | §4.50 | 4.50 ★★`change-report` の締めに「ボード §2.3 の設計… | `playbook-change-and-design-docs.md` |
| 55 | §4.49 | 4.49 ★★射程を削るときは、その項目に紐づく観測も一緒に消える（`D-604… | `playbook-writing-instructions.md` |
| 56 | §4.48 | 4.48 ★★指示書の任意の 2 節が両立しないことがある。発行前に突き合わせる… | `playbook-writing-instructions.md` |
| 57 | §4.47 | 4.47 ★★「規則化しない代わりに材料を置く」と決めたら、その材料が既にどこか… | `docs/process/rules-work-map.md` §4（移設） |
| 58 | §4.46 | 4.46 ★★基準値は「比較のため」に採る。比較しないなら採らない（`D-594… | `docs/process/rules-work-map.md` §4（移設） |
| 59 | §4.45 | 4.45 ★★失効記述の走査は「設計書」「コメント」「利用者に見える文字列」の … | `docs/process/rules-verify-and-report.md` |
| 60 | §4.44 | 4.44 ★★「影響設計書」の欄は起票時の見込みであって全数ではない（`M-94… | `playbook-change-and-design-docs.md` |
| 61 | §4.43 | 4.43 ★★as-built を書く節は、指示書からの転記ではなく実装かテスト… | `docs/process/rules-verify-and-report.md` |
| 62 | §4.42 | 4.42 ★★指示書の要求を実装しないと決めたら、それは「判断」ではなく「逸脱」… | `docs/process/rules-verify-and-report.md` |
| 63 | §4.41 | 4.41 ★★境界の内側を数えるときは、境界の外側で境界に依存して動くものも同時… | `playbook-writing-instructions.md` |
| 64 | §4.40 | 4.40 ★★「N 個ある」と書かれた列挙は、その N を数え直す実査項目を立て… | `playbook-writing-instructions.md` |
| 65 | §4.39 | 4.39 ★★面の数え上げは「置いた面」ではなく「共通部品を使っている面」で行う… | `playbook-writing-instructions.md` |
| 66 | §4.38 | 4.38 ★★実機確認を依頼するときは、手順の 1 行目に「HEAD の確認」を… | `playbook-writing-instructions.md` |
| 67 | §4.37 | 4.37 ★★計測器そのものを、使う前に対照実験で確かめる（`M24-09c` … | `docs/process/rules-verify-and-report.md` |
| 68 | §4.36 | 4.36 ★★「同じものを読んでいる」を「同じものに依存している」と読み替えない… | `playbook-writing-instructions.md` |
| 69 | §4.35 | 4.35 ★★「無いこと」を示す検索は、探す語を誤ると簡単に 0 件になる（`D… | `docs/process/rules-verify-and-report.md` |
| 70 | §4.34 | 4.34 ★★要約列から確認事項を立てない。原文へ当たる（`M-82` / `D… | `playbook-writing-instructions.md` |
| 71 | §4.33 | 4.33 ★★並べ替え・絞り込みのキーは、画面に出している値と一致させる（`M-… | `playbook-writing-instructions.md` |
| 72 | §4.32 | 4.32 ★★実査項目は「何を数えるか」まで書く——量の取り違えは、実査を課して… | `playbook-writing-instructions.md` |
| 73 | §4.31 | 4.31 ★★「実装に無い」を設計書へ反映する前に、無い理由を判定する（`D-5… | `playbook-change-and-design-docs.md` |
| 74 | §4.23 | 4.23 規律の自己適用（E-83／E-92 由来、v2.10.0 で追加） | `playbook-common.md` |
| 75 | §4.74 | 4.74 ★★★指示書ヘッダの「上位＝overview vX.Y.Z」は、渡す側… | `playbook-writing-instructions.md` |
| 76 | §4.73 | 4.73 ★★★UI の状態数が永続化先の状態数を超える設計は、余った状態の見分… | `playbook-writing-instructions.md` |
| 77 | §4.72 | 4.72 ★★★同じ禁止を複数箇所へ重ねて書かない。覆ったとき全部が同時に腐る（… | `playbook-writing-instructions.md` |
| 78 | §4.71 | 4.71 ★★★「◯◯から引け」と書く前に、◯◯に実体が在るかを実査する（`M3… | §4.55 へ統合（本文は逐語で `playbook-writing-instructions.md` の §4.55 末尾） |
| 79 | §4.70 | 4.70 ★★★理由は仕様より腐りやすい。設計書へ理由を刻むのは受理の手番で、そ… | §4.31 へ統合（本文は逐語で `playbook-change-and-design-docs.md` の §4.31 末尾） |
| 80 | §4.69 | 4.69 ★★★「他サブの手番だから触るな」を書くなら、失効条件を同じ行に書く（… | `playbook-writing-instructions.md` |
| 81 | §4.68 | 4.68 ★★★指示書が他のファイルの「実在」を前提にするなら、そのファイルを開… | §4.55 へ統合（本文は逐語で `playbook-writing-instructions.md` の §4.55 末尾） |
| 82 | §4.67 | 4.67 ★★★分量の上限は 1 系統だけ課す。個数と高さを同時に課さない（`M… | `playbook-writing-instructions.md` |
| 83 | §4.66 | 4.66 ★★★「追随サブ」の母集団は、前サブの着地ではなく執筆を起点に引く（`… | `playbook-writing-instructions.md` |
| 84 | §4.65 | 4.65 ★★★現在地欄に「投入できる」と書くときは、根拠の原文をその場で開く（… | §4.34 へ統合（本文は逐語で `playbook-writing-instructions.md` の §4.34 末尾） |
| 85 | §5 | 5. 設計書節への行レベル参照(retro R-01 対策) | `playbook-writing-instructions.md` |
| 86 | §6 | 6. 着手前の確認(§3.4)の運用 | `archive/playbook-retired-20260923.md`（退役） |
| 87 | §7 | 7. モデル配分判断軸 | `playbook-writing-instructions.md` |
| 88 | §8 | 8. Plan Mode 必須化基準 | `playbook-writing-instructions.md` |
| 89 | §9 | 9. レビューチェックリスト構造 | `archive/playbook-retired-20260923.md`（退役） |
| 90 | §10 | 10. Q&A 運用フロー(retro §6.8) | `playbook-kits-and-handover.md` |
| 91 | §11 | 11. 進捗ログ統合方針(progress-log.md) | `docs/process/rules-verify-and-report.md` |
| 92 | §12 | 12. ツール使用パターン | `playbook-common.md` |
| 93 | §13 | 13. 開発者向けレポート形式 | `playbook-writing-instructions.md` |
| 94 | §14 | 14. スクリーンショット運用(M2 期間で確立) | `archive/playbook-retired-20260923.md`（退役） |
| 95 | §15 | 15. 並列実行の方針(M2 で確立・v2.0.0 で限定的並列を追加) | `playbook-acceptance-and-ledgers.md` |
| 96 | §16 | 16. CHANGE 通知書 | `playbook-change-and-design-docs.md` |
| 97 | §17 | 17. このプロジェクトの「らしさ」 | `playbook-common.md` |
| 98 | §18 | 18. 本書の改訂 | `playbook-kits-and-handover.md` |
| 99 | §19 | 19. 関連ドキュメント | `playbook-common.md` |
| 100 | §20 | 20. 用語集 | `playbook-common.md` |
| 101 | §21 | 21. 並列運用ルール（連番・CHANGE 番号の一元払い出し・v2.0.0 新… | `playbook-acceptance-and-ledgers.md` |

## 4. 詳細

### 4.1 製造向けの 38 節の判定（指示書 §4.3・開発者承認 2026-09-24）

- **母集団の取り方**: `M46-RESEARCH-01` §1.6 §3 の表の「番号参照の参照元ファイル」列を読んだ。そのうち `docs/instructions/` 配下の指示書で、テンプレート・RESEARCH・overview・IMPROVE を除くものから引かれる節を数えた。**再現結果は 38 節で、報告と一致した。**
- **判定の規則**: 見出し・本文の主語が指示書を**書く**側（設計卓）か、実装・報告**する**側（製造）か。

| 節 | 判定 | 根拠（逐語） |
|---|---|---|
| §1 | 設計卓（共通） | 「本プロジェクトには明確に分離された4つの役割が存在する」 |
| §4.1 | 設計卓 | 機構＝`check-instruction-format.sh`（指示書を検査する） |
| §4.4 | 設計卓 | 「『条件付き OK』を書くときは、条件を満たさない場合の動作も必ず明記する」 |
| §4.11 | 設計卓 | 「複数の『将来送り』『スコープ外』決定を重ねた指示書では…明記する」 |
| §4.12 | 設計卓 | 「設計担当が開発者の合意なしに独断で動かさない」 |
| §4.13 | 設計卓 | 「i18n キーの新設・追加を指示するときは」 |
| §4.14 | 設計卓 | 「指示書に『再利用・改変しない』と書くときは」 |
| §4.15 | 設計卓 | 「別の指示書で数字として固定してはならない」 |
| §4.17 | 設計卓 | 「既定の前提として書くこと」 |
| §4.18 | 設計卓 | 見出し「撤回・確定した論点は『その論点が登場する全箇所』へ波及させる」 |
| §4.19 | 設計卓 | 「新列/新表に触れる要件を書いたら」 |
| §4.21 | 設計卓 | 「原則は『画面名・ファイル名』でなく『性質』で書く」 |
| §4.26 | 設計卓 | 見出し「指示書に『前提』を書いたら、その前提を実査項目にする」 |
| §4.26.1 | 設計卓 | 見出し「指示書に『機序』を書いたら、機序も実査項目にする」 |
| §4.27 | 設計卓 | 「分割・移送の後に出す指示書の §3.3 へ、次の実査項目を置くこと」 |
| §4.28 | 設計卓 | 「期待欄に挙げるテストは、壊す対象の変化を実際に観測できる層に限る」 |
| §4.29 | 設計卓 | 「設計伝達レポート §1 に次を本文として書かせること」 |
| §4.32 | 設計卓 | 見出し「実査項目は『何を数えるか』まで書く」 |
| §4.38 | 設計卓 | 「開発者へ実機確認を依頼する指示書・プロンプトには」 |
| §4.39 | 設計卓 | 「指示書で『N 面へ通す』と書くとき」 |
| §4.40 | 設計卓 | 見出し「その N を数え直す実査項目を立てる」 |
| §4.51 | 設計卓 | 見出し「起票の前に当該サブの動詞で `grep` する」 |
| §4.52 | 設計卓 | 見出し「開発者判断を得たら、完了報告へ逐語で残させる」 |
| §4.56 | 設計卓 | 「失効したかどうかを判定するのは設計卓である。★製造に判定させない」 |
| §4.60 | 設計卓 | 見出し「先行反映した設計書は、製造の作業ツリーに届かない」 |
| §4.72 | 設計卓 | 見出し「同じ禁止を複数箇所へ重ねて書かない」 |
| §4.73 | 設計卓 | 見出し「余った状態の見分け方が設計の本体である」 |
| §4.74 | 設計卓 | 見出し「指示書ヘッダの『上位＝overview vX.Y.Z』は」 |
| §5 | 設計卓 | 「各 DTO・構造体・マイグレーション SQL に対応する設計書節を併記する」 |
| §7 | 設計卓 | 見出し「モデル配分判断軸」 |
| §15 | 設計卓 | 見出し「並列実行の方針」 |
| §21 | 設計卓 | 「共有直列リソース（マイグレ連番・CHANGE 番号・DES 本体）を一元管理し」 |
| **§4.35** | **製造 → rules** | 「判定するときは、探した語を報告に書くこと」 |
| **§4.37** | **製造 → rules** | 「『無いこと』を報告する検査を書いたら、対象を実際に置いて『有ることを検知できる』ことを先に示すこと」 |
| **§4.42** | **製造 → rules** | 「指示書が挙げた要求を実装しないと決めたら、それは『判断』ではなく『逸脱』として報告すること」 |
| **§4.43** | **製造 → rules** | 「as-built を書く節は、指示書からの転記ではなく実装かテストを見て書くこと」 |
| **§4.45** | **製造 → rules** | 「失効記述の走査は『設計書』『コメント』『利用者に見える文字列』の 3 面を別々に行うこと」 |
| **§11** | **製造 → rules** | 「既知の制限事項は `progress-log.md` に統合記載」。§11.1〜§11.3 は製造の手順である。**§11.4 だけは設計卓向け**だが、1 節を 1 ファイルに置く規則に従って一緒に移した |

- **§0.0 の書き直し**: 旧文は「製造担当 Claude Code・レビュー担当 Claude Code は本書を読まない」。新文は「本書を通読しない。指示書が番号で引いた節だけを、本索引から開く」＋ rules へ移した旨。

### 4.2 統合（B-1）の残し方（開発者承認 2026-09-24）

- 統合した 6 節（§4.54・§4.57・§4.65・§4.68・§4.70・§4.71）は、**本文を逐語のまま代表の節の末尾へ移した。** 形は「`#### 統合した節 §N（D-969）`」＋ 説明 1 行 ＋ 元の見出し（`###` を `####` へ下げた）＋ 本文。
- **理由**: 6 節とも規約の表（1〜4 行）を持つ。「教えの 1 行と実例だけ」に削ると、表の規則が黙って消える。

### 4.3 退役（`D-969`）の反映——§4.4 の表の 8 行

| 区分 | 節 | 反映 |
|---|---|---|
| A | §4.22 | **退役を取り消した**（2026-09-24 の開発者決定＝§14）。本文は `playbook-writing-instructions.md` §4.22（逐語）。索引＝「本文 →」 |
| A | §6 | archive へ。索引＝「現行の正本は指示書テンプレート §3.3」 |
| A | §9 | archive へ。索引＝「現行の正本はレビューチェックリストのテンプレート」 |
| B-1 | §4.68・§4.71 → §4.55 | 代表の末尾へ逐語で。索引＝「§4.55 へ統合」 |
| B-1 | §4.57・§4.65 → §4.34 | 同上 |
| B-1 | §4.54・§4.70 → §4.31 | 同上（§4.31 は `playbook-change-and-design-docs.md`） |
| B-2 | §4.46・§4.47 | `rules-work-map.md` の新設 §4「playbook から移した節」へ |
| B-2 | §14 | archive へ。索引＝「現行＝製造が Playwright で撮る（`M44-01` 以降）。開発者が撮る場面は指示書が個別に書く」 |

### 4.4 §2.4 の各行

| followup | 直したこと |
|---|---|
| `playbook-and-retrospective-not-split` | playbook の側を分けた（本サブの本体） |
| `playbook-structure-drift` | ① §4 の節を各ファイルの中で番号順に並べた（索引も番号順）。② §4.26.1・§4.26.2 を `####` にした。③ §4B の見出しを「§4.5 以降」にした（索引と本文の両方）。④ §4 前置きの「番号空間の注意」を HEAD に合わせた（§2 の骨格は 2.54.1 でポインタになり、§9 は退役した）。⑤ 更新履歴に「2.43.0・2.44.0・2.49.0 の行は無い」と注記した（作り話で埋めていない）。あわせて §0.0 と §0.3 を直した |
| `playbook-has-no-retirement-turn` | 退役の手番を **§18.6** に新設した（いつ＝フェーズの区切りごと ＋ §4 が前回から 20 節以上増えたとき〔**推測で決めた**〕／ 材料＝3 つの問い ／ 誰が＝開発者 ／ 方法＝統合・archive・移設。**削除は開発者の手番**）。先例として候補一覧を名指した。**§18.7 に 3.0.0 以降の節の足し方も新設した**（本文と索引を同じ手番で直す） |
| `playbook-does-not-know-its-own-checks` | 節の冒頭に「機械検査」の 1 行を足した: §4.2・§4.13・§4.55（writing）／ §4.25（kits）／ §4.62.4（acceptance）／ §4.45・§11.2（rules）／ §16.4.1（change）。§4.62.3 は表そのものが検査の一覧。§4.1・§4.8・§4.18 は冒頭に既に書いてある。**対応が取れない 11 本には節を作っていない** |
| `playbook-model-allocation-refs` | §7 の 2 か所（writing）と §19（common）を、`docs/process/model-upgrade-ops.md` §0（実モデルはセッション起動時に開発者が選ぶ）へ向けた |
| `machine-check-count-mismatch-three-places`（残り） | §4.62.3 の見出しを「常設検査の標準セット」にし、本数を書かず `rules-machine-checks.md` を指す 1 行を足した |
| `templates-readme-and-kit-count-stale` | README の収録表に data 系 2 本を足した ／ `next_milestone_kit` の件数を「件数は書かない・両方向で突き合わせる」に ／ data 系 2 本の「`CLAUDE.md` §9-2」を「`AGENTS.md` §9『不明点が発生した場合の扱い』の 3」に ／ `AGENTS.md` 前文に「§13 以降は、この規則に従って末尾に足した節である」の 1 行 ／ `cleanup_docs` に同趣旨 |
| （`M46-02` からの申し送り） | 指示書テンプレート §5 に記入指針を足した（段 (ii) の Go は `make test-go-debug`。`//go:build !debug` を触るなら `make test-go` も） |

### 4.5 読む側の導線（§4.7）

| 読む側 | ファイルの形に依存していた書き方 | 直したこと |
|---|---|---|
| `.claude/commands/retrospective-digest-update.md` | `grep -nE '^### [0-9]' design-instruction-playbook.md`（1 ファイル前提）と、playbook のパスが 1 本だけ | 索引と本文ファイルの両方を名指した。見出しの grep は `^#{2,4}` に直した |
| `.claude/commands/next_phase_kit.md` | B 群が playbook 1 本 ／ 節限定の読み方が `grep -n '^## '` | B 群を「索引 ＋ `playbook-common.md` ＋ 作業の種類の本文」に。規則 18 に「索引を節限定で読んでも本文は得られない」を足した |
| `.claude/commands/next_milestone_kit.md` | 変換規則 20 の `grep -n '^## '` ／ 「8 件」 | 規則 20 に同じ注記。件数を書かない形へ |
| `.claude/commands/prompt-refine.md` | 家風の出典が playbook 1 本 | 索引 ＋ 本文（主に writing と common §17） |
| `.claude/commands/cleanup_docs.md` | 文書表が playbook 1 本 | 索引 ＋ 本文と §18.7 を名指した |
| `.claude/rules/enum-sync.md` | `design-instruction-playbook.md` §4.8 | 本文のファイルを名指した（番号はそのまま） |
| テンプレート README・slug・data | 「playbook §2.2 以降」（1 ファイルの後ろ全部を指す） | `playbook-writing-instructions.md` を名指した |

- **直さなかったもの（番号参照だけのため、索引で解決する）**: `architecture-patterns.md`・`change-number-registry.md`（§16）・`model-upgrade-ops.md`（§7.1）・`retrospective-log.md`・`parallel-board.md`・`docs/human-notes/milestone-startup-guide.md`（ファイル単位の紹介で、索引で足りる）。
- **直していないもの**: `docs/human-notes/` の起動キット（生成物・歴史記録。指示書 §4.7）。

### 4.6 `rules-work-map.md`（1.0.0 → 1.1.0）

- §1.2 の設計卓の 4 行を埋めた。「読むルール」は本文ファイル、「回すテスト」は段 (iii)。1 本目は `check-artifact-integrity.sh`。
  - 指示書を書く行には、発行前の `check-instruction-format.sh` を名指した。
- 冒頭の注記を設計卓の行にも効く形にした（`playbook-common.md` を常に読む ／ 名指ししなかった節を「読まなくてよい」と読まない）。
- §1.1 に「どの面でも `rules-verify-and-report.md` を読む」を、RESEARCH の行に §4.35・§4.37 を足した。
- §4 に §4.46・§4.47 を移した。

### 4.7 基点の末尾の迷い行

- 基点の最終行は「`*以上*`」の直後に、改行なしで旧メタ表のステータスセルの断片（`| ステータス | **v2.3.0（2026-07-26）**：…`）が続いていた。
- 分冊にあたり `*以上*` から切り離し、索引の更新履歴の末尾へ注記つきで逐語保存した。
- **更新履歴の 3 行（2.32.0・2.31.0 の続き）が `"` で始まり表になっていない件は、逐語で残して注記だけした。**

## 5. 変更したファイル

| 区分 | ファイル |
|---|---|
| 修正（索引化） | `docs/handover/design-instruction-playbook.md` |
| 新規 | `docs/handover/playbook-common.md` ／ `playbook-writing-instructions.md` ／ `playbook-acceptance-and-ledgers.md` ／ `playbook-change-and-design-docs.md` ／ `playbook-kits-and-handover.md` ／ `docs/handover/archive/playbook-retired-20260923.md` ／ `docs/process/rules-verify-and-report.md` |
| 修正 | `docs/process/rules-work-map.md` ／ `scripts/check-doc-inventory.sh` ／ `AGENTS.md`（1 行） |
| 修正（導線） | `.claude/commands/{cleanup_docs,next_milestone_kit,next_phase_kit,prompt-refine,retrospective-digest-update}.md` ／ `.claude/rules/enum-sync.md` |
| 修正（テンプレート） | `docs/instructions/templates/{README,M{N}-{NN}-{slug}.template,M{N}-{NN}-data.template,M{N}-{NN}-data-review-checklist.template}.md` |
| 追記 | `docs/progress/M46-03-completion-report.md`（本書）／ `docs/progress/progress-log.md` |

- **本書を含めると 22 ファイル**（§9 の `git diff --stat` は本書を作る前の Phase A 時点のもので、21 files と出ている。レビュー 低-6）。
- **新規ファイルを作る前の同名確認**: 分割スクリプトは、書き込む前に 7 本とも `os.path.exists` が偽であることを assert した。事前の `ls` でも「No such file」を確認した。

## 6. 逐語で移したことの検査（§5・使い捨てのスクリプト）

### 6.1 スクリプト全文（`scratchpad/m/verify.py`。`sections.py` は `M46-RESEARCH-01` §1.6 0.2 のものを逐語で使った）

```python
#!/usr/bin/env python3
"""M46-03 §5 の 3 検査（使い捨て）。
1) 基点 playbook の非空行が、新ファイル群の行の集合に含まれるか（含まれない行を全数列挙）
2) 基点のフェンス外の見出し（## と §4 の ###。sections.py と同じ規則）の番号が、すべて索引の見出しに在るか
3) 索引の各見出しの直後の 1 行が指す先のファイルに、その番号の見出しが在るか
"""
import subprocess, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sections
R = '/home/user/combomgr/'
BASE = sys.argv[1] if len(sys.argv) > 1 else '29e5a41'
IDX = 'docs/handover/design-instruction-playbook.md'
NEW = [IDX, 'docs/handover/playbook-common.md', 'docs/handover/playbook-writing-instructions.md',
       'docs/handover/playbook-acceptance-and-ledgers.md', 'docs/handover/playbook-change-and-design-docs.md',
       'docs/handover/playbook-kits-and-handover.md', 'docs/handover/archive/playbook-retired-20260923.md',
       'docs/process/rules-verify-and-report.md', 'docs/process/rules-work-map.md']
base = subprocess.run(['git', '-C', R, 'show', f'{BASE}:{IDX}'], capture_output=True, text=True, check=True).stdout
open('/tmp/claude-0/-home-user-combomgr/a25f1113-0800-590d-abeb-fd2bd9f8dc9d/scratchpad/m/base.md', 'w').write(base)
blines = base.split('\n')
newset = set()
for f in NEW:
    newset |= set(open(R + f, encoding='utf-8').read().split('\n'))
miss = [(i, l) for i, l in enumerate(blines, 1) if l.strip() and l not in newset]
print(f'[1] 基点の非空行 {sum(1 for l in blines if l.strip())} 行のうち、新ファイル群に無い行: {len(miss)}')
def cut(l, n=150):
    # 報告へ貼る出力が閉じない強調にならないよう、`**` の個数が偶数になる位置で切る
    c = l[:n]
    while c.count('**') % 2: c = c[:c.rindex('**')]
    return c
for i, l in miss: print(f'  L{i}: {cut(l)}')

_, _, units = sections.parse('/tmp/claude-0/-home-user-combomgr/a25f1113-0800-590d-abeb-fd2bd9f8dc9d/scratchpad/m/base.md')
ids = [u['id'] for u in units]
idx = open(R + IDX, encoding='utf-8').read().split('\n')
fence = False; ih = {}
for n, l in enumerate(idx):
    if re.match(r'^\s*(```|~~~)', l): fence = not fence; continue
    m = re.match(r'^(#{2,4}) (.*)$', l)
    if m and not fence:
        ih.setdefault(sections.sec_id(m.group(2)), n)
lost = [i for i in ids if i not in ih]
print(f'[2] 基点の節 {len(ids)} のうち、索引の見出しに無い番号: {len(lost)} {lost}')

bad = []; checked = 0
for i in ids:
    if i in ('更新履歴', '0'): continue
    n = ih[i]; p = idx[n + 2] if n + 2 < len(idx) else ''
    fs = re.findall(r'`((?:docs)/[^`]+\.md)` §([0-9A-Z.]+)', p)
    if not fs: bad.append((i, 'ポインタ行が無い', p[:80])); continue
    for f, num in fs:
        checked += 1
        body = open(R + f, encoding='utf-8').read().split('\n')
        fence = False; found = False
        want = [num] + ([i] if 'へ統合' in p else [])
        hs = set()
        for l in body:
            if re.match(r'^\s*(```|~~~)', l): fence = not fence; continue
            m = re.match(r'^(#{2,5}) (.*)$', l)
            if m and not fence: hs.add(sections.sec_id(m.group(2)))
        for w in want:
            if w not in hs: bad.append((i, f'{f} に §{w} の見出しが無い', ''))
print(f'[3] 索引のポインタ {checked} 件を確かめた。指す先に見出しが無いもの: {len(bad)}')
for b in bad: print('  ', b)
```

### 6.2 出力（最終状態）

```text
[1] 基点の非空行 2310 行のうち、新ファイル群に無い行: 13
  L6: | バージョン | **2.54.1** |
  L93: **製造担当 Claude Code・レビュー担当 Claude Code は本書を読まない**(両者は CLAUDE.md・指示書本体・
  L94: レビューチェックリスト・SUPP-001 のみで作業する)。役割の詳細は §1 を参照。
  L137: それ以外は、本書を最初に通読すること。
  L330: > **【番号空間の注意】** 本ファイルには埋め込みテンプレ（§2「指示書テンプレート」配下の `## 1.`〜`## 10.`、§9「レビューチェックリスト構造」配下の `## 0.`〜`## 12.`）があり、本体 playbook の `## 4.`（本節）とテンプレ内の `## 4.`（指
  L393: ### 4B. 設計原則（§4.5〜§4.17・反省の蓄積）
  L1131: ### 4.26.1 ★★指示書に「機序」を書いたら、機序も実査項目にする（`M-71` 由来・2026-08-23 追加・v2.18.0）
  L1152: ### 4.26.2 ★「参照する子表」を列挙させるときは、CASCADE ではなく「参照列」で書く（`M23-08` 由来・2026-08-23 追加・v2.18.0）
  L1330: #### 4.62.3 常設検査は 6 本
  L2520: > **役割名（高精度実装／高速実装／高精度レビュー／高速レビュー）** へ置換してある。**実モデル名の正本は `docs/human-notes/model-allocation.md`。**
  L2543: > **実モデル名は本書に書かない**（非交渉条件「モデル名を恒久ルール・テンプレートへ直書きしない」）。**正本は `docs/human-notes/model-allocation.md`。** 役割名の対応＝**高精度実装／高速実装／高精度レビュー／高速レビュー**。
  L3405: | モデル配分 | model-allocation.md | 開発者向けリファレンス(docs/human-notes/ 配下) |
  L3490: *以上*| ステータス | **v2.3.0（2026-07-26）**：**§4.20 を新設**＝**自由改訂資料（followup-backlog 等）の項目は番号ではなくスラッグで参照する**〔採番の一元性が構造的に保証されないため。番号は動きうるがスラッグは動かない〕。あわせて
[2] 基点の節 101 のうち、索引の見出しに無い番号: 0 []
[3] 索引のポインタ 99 件を確かめた。指す先に見出しが無いもの: 0
```

### 6.3 [1] の 13 行の理由

| 基点の行 | 理由 |
|---|---|
| L6 版セル `2.54.1` | 版を 3.0.0 に上げた |
| L93・L94 §0.0 | §2.4（`playbook-structure-drift`）＝§0.0 を §4.3 の判定に合わせて書き直した |
| L137 §0.3「本書を最初に通読すること。」 | 同じ行の末尾に「3.0.0 以降は §0.4 の表に従う」を足した（**§0.0 の書き直しの追随。§2.4 の表にない書き足しであり、報告する**） |
| L330 §4 前置きの「番号空間の注意」 | §2.4（`playbook-structure-drift`）④ |
| L393 §4B の見出し | §2.4 ③（範囲表記） |
| L1131・L1152 §4.26.1・§4.26.2 の見出し | §2.4 ②（`###` → `####`。文言は不変） |
| L1330 §4.62.3 の見出し | §2.4（`machine-check-count-mismatch-three-places`） |
| L2520・L2543 §7 | §2.4（`playbook-model-allocation-refs`） |
| L3405 §19 | 同上 |
| L3490 末尾の迷い行 | `*以上*` と迷い行を分けた（§4.7。どちらも逐語で残っている） |

- **理由の付かない行は 0 である。** 統合した 6 節の元の見出し（`### 4.54 …` 等）は索引に同じ文字列で残るため、[1] には出ない。本文側では `####` に下げてある。

## 7. §4.8 否定形確認（索引・本文 5 本・`rules-verify-and-report.md`。archive を除く）

```text
$ F="docs/handover/design-instruction-playbook.md docs/handover/playbook-common.md docs/handover/playbook-writing-instructions.md docs/handover/playbook-acceptance-and-ledgers.md docs/handover/playbook-change-and-design-docs.md docs/handover/playbook-kits-and-handover.md docs/process/rules-verify-and-report.md"
$ grep -n 'human-notes/model-allocation.md' $F ; echo rc=$?     → 出力なし rc=1
$ grep -n '常設検査は 6 本' $F ; echo rc=$?                      → 出力なし rc=1
$ grep -c '埋め込みテンプレ' $F                                  → 7 ファイルとも 0
$ grep -n '8 件' .claude/commands/next_milestone_kit.md ; echo rc=$?   → 出力なし rc=1
```

- **#3 で §18.5 の経緯は当たらなかった。** §18.5 はその語を使っていない。
- **3.0.0 の履歴行の初稿がこの語を引用していたため、書き換えた**（`E-617`）。

## 8. 常設検査の全数（段 (iii)・Phase A 後）

| 検査 | 基点 `29e5a41` | Phase A 後 | 備考 |
|---|---|---|---|
| `check-artifact-integrity.sh` | EXIT=0 | EXIT=0 |  |
| `check-stop-discipline.sh` | EXIT=0 | EXIT=0 |  |
| `check-progress-log-index.sh` | EXIT=0 | EXIT=0 |  |
| `check-completion-report-md-emphasis.sh` | EXIT=0 | EXIT=0 |  |
| `check-instruction-format.sh` | EXIT=0 | EXIT=0 |  |
| `check-doc-refs.sh` | EXIT=0 | EXIT=1 | Phase A 時点は本書が未作成（下の注） |
| `check-browser-storage-keys.sh` | EXIT=0 | EXIT=0 |  |
| `check-third-party-attribution.sh` | EXIT=0 | EXIT=0 |  |
| `check-enum-sync.sh` | EXIT=0 | EXIT=0 |  |
| `check-import-order.sh` | EXIT=0 | EXIT=0 |  |
| `check-md-emphasis.sh` | EXIT=0 | EXIT=0 | 基点 149 行 → 148 行（下の注） |
| `check-derived-docs.sh` | EXIT=0 | EXIT=0 | 情報提供型 |
| `check-doc-inventory.sh` | EXIT=0 | EXIT=0 | 型 23 → 24 件。「型に無いファイルなし」 |
| `check-migration-license.sh` | EXIT=0 | EXIT=0 |  |
| `check-public-snapshot.sh` | EXIT=0 | EXIT=0 |  |
| `check-followup-backlog.sh` | EXIT=0 | EXIT=0 | 情報提供型 |

- **`check-md-emphasis.sh` は基点 149 行 → 148 行。**
  - 基点の playbook は 22 行、分割後の playbook 群は計 22 行（索引 1・change 2・writing 12・rules 6・archive 1）。archive が常時走査から外れる分だけ 1 行減った。
  - 途中で一度 151 行になった。原因はテンプレート 3 本に足した文の `**` の入れ子で、直して 148 行になった。
  - **`BASELINE_BROKEN` は 149 のまま下げていない**（§11「■ 併せて更新が要るもの」）。
- **`check-doc-refs.sh` の EXIT=1 は Phase A の時点のもの。** `rules-verify-and-report.md` のメタ表が本書（当時は未作成）を指していたためで、本書を作った後は解消する（§10 で再確認）。

## 9. 変更統計（`git diff --stat 29e5a41`）と品質チェック

```text
 .claude/commands/cleanup_docs.md                   |    4 +-
 .claude/commands/next_milestone_kit.md             |    4 +-
 .claude/commands/next_phase_kit.md                 |    4 +-
 .claude/commands/prompt-refine.md                  |    2 +-
 .claude/commands/retrospective-digest-update.md    |    6 +-
 .claude/rules/enum-sync.md                         |    2 +-
 AGENTS.md                                          |    2 +-
 docs/handover/archive/playbook-retired-20260923.md |  210 ++
 docs/handover/design-instruction-playbook.md       | 3350 ++------------------
 docs/handover/playbook-acceptance-and-ledgers.md   |  206 ++
 docs/handover/playbook-change-and-design-docs.md   |  357 +++
 docs/handover/playbook-common.md                   |  323 ++
 docs/handover/playbook-kits-and-handover.md        |  231 ++
 docs/handover/playbook-writing-instructions.md     | 1980 ++++++++++++
 .../M{N}-{NN}-data-review-checklist.template.md    |    2 +-
 .../templates/M{N}-{NN}-data.template.md           |    4 +-
 .../templates/M{N}-{NN}-{slug}.template.md         |    6 +-
 docs/instructions/templates/README.md              |    4 +-
 docs/process/rules-verify-and-report.md            |  197 ++
 docs/process/rules-work-map.md                     |   74 +-
 scripts/check-doc-inventory.sh                     |    1 +
 21 files changed, 3808 insertions(+), 3161 deletions(-)
```

- 新規 7 本は、どれも `+` だけである（deletions 0）。
- `git diff --stat 29e5a41 -- AGENTS.md` → `1 file changed, 1 insertion(+), 1 deletion(-)`（**変えたのは 1 行**。行末に括弧書きを足した）。
- `git diff --stat 29e5a41 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/` → **出力は空**（0 行）。したがって E2E・Go・Vitest は回していない（段 (iii)）。
- `docs/design/`・`docs/handover/retrospective-*.md`・`docs/handover/followup-backlog.md`・`go.mod`・`web/package.json` の差分: **0**。
- 新規依存: 0。

## 10. Phase D の記録と検査の結果

- **`docs/progress/progress-log.md` の末尾に索引行を追記済み**（Phase D・2026-09-24）。
- **Phase C・D の後、本書を書き終えた後に常設検査の全数を回し直した。** 対象はリリース系 4 本を除く 16 本で、**1 本目は `check-artifact-integrity.sh`**。**16 本すべて EXIT=0。** 各検査の結果行は下のとおり（出力は scratchpad の `final/` に全量を保存した）。
  - `check-progress-log-index.sh` は「検査した 135 件すべてが progress-log に現れる」で、本書の索引行も入っている。
  - `check-md-emphasis.sh` は 148 / 149。床は下げていない（§11）。
  - `check-derived-docs.sh` は docs-map の陳腐化疑いを示す。**再生成は開発者の指示により設計卓の手番**。

```text
== check-artifact-integrity.sh  EXIT=0
結果: 違反なし
== check-browser-storage-keys.sh  EXIT=0
OK  台帳と実装が一致(未記載キーの使用なし・状態のズレなし)
結果: 違反なし
== check-completion-report-md-emphasis.sh  EXIT=0
> **★テンプレートにはマーカーが無い**(実測 2026-09-08。`git log -S` の結果、**一度も入っていない**)。
結果: 違反なし
== check-derived-docs.sh  EXIT=0
== check-doc-inventory.sh  EXIT=0
型 24 件 ／ 既知の例外 24 件(--list-allow で一覧)
結果: 型に無いファイルなし
== check-doc-refs.sh  EXIT=0
結果: dead reference なし(例示 8 件は ALLOW 表で除外。--list-allow で一覧)
== check-enum-sync.sh  EXIT=0
WARN  28 件(ベースライン 28 件)
結果: ベースラインどおり(増加なし)
== check-followup-backlog.sh  EXIT=0
情報提供型: 未解決件数や判定不能件数では失敗させません。
== check-import-order.sh  EXIT=0
OK  ベースラインどおり(増加なし)
結果: 違反なし
== check-instruction-format.sh  EXIT=0
OK  ベースラインどおり(増加なし)
結果: 違反なし
== check-md-emphasis.sh  EXIT=0
OK  ベースラインから 1 行減少。本スクリプトの BASELINE_BROKEN を 148 へ更新してよい。
結果: 違反なし
== check-migration-license.sh  EXIT=0
結果: 違反なし
== check-progress-log-index.sh  EXIT=0
OK  検査した 135 件すべてが progress-log に現れる(ALLOW 除外 17 件)
結果: 違反なし
== check-public-snapshot.sh  EXIT=0
母数 3281 件 / 公開 3267 件 / 除外 14 件
結果: 違反なし
== check-stop-discipline.sh  EXIT=0
結果: 違反なし
== check-third-party-attribution.sh  EXIT=0
結果: 違反なし
```

- 本書とレビュー報告書は、`bash scripts/check-md-emphasis.sh <file>` のファイル引数モードで見た（結果は §13）。

## 11. ■ 併せて更新が要るもの

- **版を上げた文書**（開発者の追加指示により列挙する）:
  - `docs/handover/design-instruction-playbook.md` **2.54.1 → 3.0.0**。写しの所在:
    - `docs/process/parallel-board.md` §2.3 の版のセル（L497・「2.54.0」のまま。**本サブ以前から 1 版遅れていた**）→ 設計卓が直す。
    - `docs/handover/docs-map.md` の版の列 → **再生成は設計卓の受理の手番**（開発者の指示により本サブでは再生成していない）。
  - `docs/process/rules-work-map.md` **1.0.0 → 1.1.0**。写しは docs-map（同上）。
  - `docs/process/rules-verify-and-report.md` **1.0.0（新規）**。docs-map に行が要る（同上）。
  - 新規の本文 5 本（版は索引に従う）・archive 1 本も docs-map に行が要る（同上）。
- **Codex の派生物の同期**（`/sync_codex_config`。手番は設計卓が決める）: `.claude/commands/` の 5 本（`cleanup_docs`・`next_milestone_kit`・`next_phase_kit`・`prompt-refine`・`retrospective-digest-update`）と `AGENTS.md` の前文 1 行。
  - `.claude/rules/enum-sync.md` は Codex から見えない（`AGENTS.md` §13）。今回は番号参照の置き場を足しただけで、規則は変えていない。
  - `.codex/`・`.agents/` に playbook を名指す箇所は 0 件（`grep -rln design-instruction-playbook .codex .agents` の出力なし）。
- **`M46-04` への申し送り**: `docs/handover/retrospective-digest.md` は playbook を 37 行で名指している（`grep -n playbook docs/handover/retrospective-digest.md | wc -l`）。番号参照は索引で解決するが、digest を作業の種類で分けるときは本書 §3.2 の振り分けを使える。
- **`check-md-emphasis.sh` の床**: 実測は 148 行、`BASELINE_BROKEN=149`。同スクリプトは「減ったら下げる」と定めるが、床を動かすのは並列 0 本の全部入りツリーで測る（`D-335` の窓）と記録されている。走行中の `M42-02`・`M44-04`・`M42-04` があるため、本サブでは下げていない。
- **消費した番号**: CHANGE 番号 0 ／ マイグレ連番 0（`ls migrations/` は触れていない）。
- **§4.7 の並列性**: `.claude/commands/` を変えた。**走行中のサブがある間は本ブランチをマージしないこと**（指示書メタ表）。

## 12. 報告のみ（スコープ外・本サブでは変えない）

- **★§4.22 の退役は、本文の逐語を保つと意味の食い違いが残る**（指示書 §9.3 の報告）。**⇒ 2026-09-24 に開発者が退役を取り消して解消した（§14）。以下は当時の記録である。**
  - `playbook-common.md` §12.0（L136）は、§4.22 の「『ある』も『無い』も断定しない」を実装ソースについて**引き続き必須**と書く。§12.B（L230）も「§4.22 の非対称ルールに従って書く」と書く。
  - archive の §4.22 自身も、実装ソースへの適用が今も有効だと注記している。
  - 本サブは `D-969` どおり archive へ移し、§12 の本文は書き換えていない。そのうえで索引・archive の冒頭・索引 §0.4 に「**例外＝実装ソースへの適用は現役**」を書いた（レビュー 高-1）。
  - **生き残る規則**（実装ソースについて断定しない ／ `old` を書かない非対称ルール）**を §12.0 へ移すか、§4.22 を部分的に戻すかは、設計卓・開発者の判断である。**
- **退役した §6・§9 を番号で指す行が本文に残っている**（レビュー 低-5）。索引の転送の 1 行で解決するため、書き換えていない。次の退役の材料になる。
- **data 系テンプレートの DoD が `go test ./...` のまま**（L243。レビュー 低-4）。`rules-work-map.md` §2.2 の書き方（`make test-go-debug`）と揃っていない。§2.4 の範囲外のため followup の候補として報告する。
- **`playbook-common.md` の §4.23 は、アウトライン上 §1 の子に見える**（`## 1.` の後に `### 4.23` が来るため。レビュー 低-1）。見出しの深さは逐語のまま保ち、索引で解決させた。

- **`playbook-common.md` §12.B-1**: 表が「プロジェクトナレッジ常設」の例として `model-allocation` を挙げたまま（旧パスではないため §4.8 #1 には当たらない）。
- **索引と本文の整合の常設検査は作っていない**（指示書 §1.3）。**要否の判断**: §18.7 は「本文と索引を同じ手番で直す」を人の規則として置いただけである。片方だけ直された場合は、本書 §6 の [2]・[3] と同じ検査で機械的に捕まえられる。**⇒ 常設化の価値はあると見る。設計卓の判断に委ねる。**
- **退役の手番の「いつ」（§18.6）は推測で決めた**（「フェーズの区切りごと ＋ 前回から 20 節増えたとき」）。指示書 §9.2 で推測してよい事項とされている。

## 13. レビュー結果

- **レビュー報告書**: `docs/progress/m46-03-review.md`（fresh subagent・fork なし）。**指摘は高 2 ／ 中 4 ／ 低 6。** チェックリスト §9 の「重大」は 0 件。
- レビュアーは、逐語で移したこと（出現回数まで比べた欠落 13 行が §6.3 と一致）・節の順序・見出しの逐語・非破壊を、本書 §6 とは別の方法で独立に確かめた。
- **自動トリアージ**: 採用 9 件（高-1・高-2・中-1〜4・低-2・低-3・低-6）、不採用 3 件（低-1・低-4・低-5。理由は範囲外か逐語の維持で、§12 に記録した）。**「高」の不採用は 0 件。** 採否と理由の全文はレビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。
- **再レビューの往復**: 0 回（上限 2 回）。**未解消のまま停止した項目**: 無し。
- **ファイル引数モードの `check-md-emphasis.sh`**:
  - レビュー報告書は 0 行。
  - 本書は 0 行。§6.2 の出力は、閉じない強調にならない位置で切るよう `verify.py` を直して回し直した（レビュー 高-2）。

## 14. 完了後の開発者の回答（2026-09-24）

- **§4.22 の扱い＝A 案「退役を取り消す」**（開発者の逐語＝「A案で進めてください」）。
  - 検討した案: A 退役を取り消して本文へ戻す ／ B (1)(2) だけを §12.0 へ移す ／ C 現状（archive を §12 から引く）のまま。
  - **A を採った理由**: 退役の理由「前提が消えた」は docs の側にしか当たらなかった。実装ソースと個別設計チャットの差分案については現役であり、§12.0・§12.B が引いている。逐語で戻すだけなので規則が 1 つも失われない。
- **反映**:
  - §4.22 を archive から `playbook-writing-instructions.md` の §4.20 と §4.26 の間へ逐語で戻した。
  - 索引の 1 行を「本文 →」に、§0.4 の archive の行を「§6 ／ §9 ／ §14」に、3.0.0 の履歴行を直した。
  - archive の冒頭の例外の注記を外し、取り消しを記録した。
- **再検査**:
  - §6 の 3 検査: [1] 13 行（理由は §6.3 と同じ）／ [2] 0 ／ [3] 0。
  - `check-artifact-integrity.sh`・`check-md-emphasis.sh`・`check-doc-refs.sh`・`check-doc-inventory.sh`・`check-instruction-format.sh`・`check-stop-discipline.sh`・`check-progress-log-index.sh` はすべて EXIT=0。
  - **`check-md-emphasis.sh` は 149 / 149 に戻った。** §4.22 が持っていた既存の検出 1 行が、常時走査の対象へ戻ったためである（archive は常時走査の対象外）。**⇒ §8・§10・§11 の「148 行」は取り消し前の値であり、床を下げる件（§11）は不要になった。**
- **`D-969` の記録**（ボード）の更新は設計卓の手番である: 退役 A は §6・§9 の 2 節、§4.22 は取り消し。

*以上。配置 `docs/progress/M46-03-completion-report.md`。*
