# 20261118-improvement-lane-bundle-10 追補 A レビュー報告書

> 独立したレビュー（エージェント `tacpendium-reviewer`。読み取りだけ・メイン会話の文脈を持たない新しい文脈）の返答を、呼び手が保存した。対象＝`git diff 23d15c4..f0f459c`（追補の差分だけ）。取り込みの結果は完了報告の「追補 A」A.9。

対象: `/home/user/combomgr` ブランチ `claude/modest-goodall-yugt1f`、`git diff 23d15c4..HEAD`。
注: レビューを始めたときの HEAD は `ec5dfbe` でした。途中で `f0f459c`（完了報告「追補 A」の節と progress-log の 1 行）が積まれたため、報告はその分も含めて HEAD=`f0f459c` を対象にしています。私の側でファイルは変えていません（`git status --porcelain` は空のまま）。

## 総評

3 件とも要求どおりに入っており、動作も確かめられました。
- **#A1**: CI の配列は 9 本、Stop フックの WEB の組は 5 本です。`--self-test` に足したケースは、WEB から `check-e2e-watch` を外せば落ちます（読み取りで論証）。
- **#A2**: 除外の行は 8 列・タブ区切り・期限の形どおりです。期限の前日・当日・翌日で SAFE/CAUTION と WAIT が切り替わることを実際に回して確かめました。
- **#A3**: 3 か所とも、束 4・束 9 と同じ 4 行に揃っています。

ただし次の 2 点は、どの検査を通っても見つからない型なので、マージの前に直すことを勧めます。
- **高**: #A3 で出力の文言だけを直したため、同じファイルの冒頭コメントに無条件の「減ったら本値を下げること」が残り、新しい出力と食い違っています。束 9 の `check-md-emphasis.sh` で直したのと同じ型です。
- **中**: 除外の理由に書いた「外からの入力は picomatch に届かない」は、実物と少しずれています。vite の開発サーバは、HTTP の要求から作ったパスを picomatch（`server.fs.deny`）に通しています。

## 設計準拠性レビュー結果（項目別に ◎/○/△/×）

| 項目 | 判定 | 根拠 |
|---|---|---|
| #A1 pr-checks.yml の配列・文言 | ◎ | `checks=(… check-e2e-watch)` で 9 本になった。step の名前・summary の見出し・`9 本とも EXIT=0`・`::error::` の形・`\|\| rc=$?` で全本を回す形も今のまま |
| #A1 「9 本のうち 6 本」が python3 を要る本数か | ◎ | python3 が無いと exit 2 になるのは public-snapshot・import-order・ui-japanese-literals・migration-license・third-party-attribution と、e2e-watch（本体 `scripts/e2e-specs-for-files.sh:62-64`）の 6 本。code-doc-refs・doc-refs・browser-storage-keys は python3 を呼ばない。e2e-watch は標準ライブラリだけ（glob・os・re・shutil・sys・tempfile）を使い tomllib は要らないので、前提の step を足さない判断は正しい |
| #A1 3.11 未満のときの「9 本が未実行」 | ○ | tomllib を要るのは 2 本だけ。ただし前提の step が落ちると 9 本の step ごと skip される（`steps.checks8prereq.outcome == 'success'`）ので、文言は正しい |
| #A1 stop-checks.sh の WEB と自己検査 | ◎ | 下の「論証」を参照 |
| #A1 rules-machine-checks.md の本数・内訳 | ○ | CI 9 本・Stop の web 5 本・重なりの内訳（常に 3＋web 4＋MIG 2＝9）は実装と一致する。所要時間の数字だけが食い違う（低-1） |
| 「8 本」の古い記述 | ◎ | `.github`・`.claude`・`scripts`・`docs/process/rules-*.md`・`AGENTS.md` を grep した。残っているのは版の履歴（1.12.0 の行）と board の歴史記録（D-1360）だけ |
| #A2 vuln-exclusions.tsv の形 | ◎ | 列数 8（awk で NF=8）・タブ区切り・expires `2026-12-18`・理由と見直す契機あり・行末は改行 |
| #A2 理由の主張と実物 | △ | dist に入らない点は一致する（`web/dist` を grep して 0 件）。tailwind の `content` と vitest の `include`/`exclude` の glob も一致する。ずれは「外からの入力は届かない」で、中-1 に書いた |
| #A2 期限の働き | ◎ | 今日（2026-11-18）は CAUTION・EXIT=0（govulncheck が Forbidden で届かないため）。`APP_CHECK_TODAY=2026-12-18` は有効 4 件・期限切れ 0 件。`2026-12-19` は期限切れ 1 件・WAIT・EXIT=2 |
| #A3 4 行の形・変数 | ◎ | `$SCATTER`（enum-sync:248）・`$CUR`（instruction-format:382）・`$cl_mismatch`（:409）はどれも、それぞれの分岐の時点で現在値を持つ。1 行目の前置き（`結果:` と `OK`）は、各スクリプトの既存の出力の形に合わせてある |
| #A3 同じ型の残り | △ | 冒頭コメント 2 か所（高-1）と `check-code-doc-refs.sh`（低-2） |
| 段の証跡（rules-work-map §2.3・§2.4） | ○ | 段 (iii) 相当（scripts・.claude・.github・docs だけ）。常設の検査の EXIT・壊して確かめた記録（A.5）・自己検査は揃っている。ただし A.7 の diff stat は `<!-- DIFF-STAT-A -->` のまま空（低-4） |

**論証（#A1 の自己検査が本当に落ちるか）**: 検査の一覧は `stop-checks.sh:92` で `WEB` の配列から組まれ、`$SCRIPTS_DIR/$c.sh` の形で結果ファイル `$R` に書かれます。偽の検査（`fakescripts`）も `ALWAYS`・`WEB`・`MIG` から作られます（:171）。`check-e2e-watch.sh` という部分文字列を持つ名前はほかに無く、結果ファイルの定型部分にもこの名前は出ません。したがって WEB から外せば、`grep -q 'check-e2e-watch.sh' "$R"` は偽になって NG・fail=1 になります。完了報告 A.5 の実地確認（外すと不合格・EXIT=1）とも合っています。MIG のケースに足した `! grep -q 'check-e2e-watch.sh'` は、WEB の組の全員が MIG の変更で混ざらないことを、新しく足した名前で直接見ています。import-order の否定と重なりますが、条件として妥当で害はありません。

## 設計準拠性以外の指摘事項

### 高-1: 「減ったら本値を下げること」が冒頭コメントに無条件のまま残り、新しい出力と食い違う
- **場所**: `scripts/check-enum-sync.sh:41` ／ `scripts/check-instruction-format.sh:104`（同じ文）
- **根拠**: #A3 で出力は「レーンの作業中は下げないこと」に変わりました。しかし同じファイルの定数の説明は、条件なしで「下げること」と言い続けています。束 9 では `check-md-emphasis.sh:83-84` で同じ食い違いを、followup `md-emphasis-decrease-message-contradicts-comment` として直した前例があります。テストも検査も緑のまま通るため、人が読む以外に見つける経路がありません（較正どおり「高」に置きました）。
- **提案**: `check-md-emphasis.sh:83-84` と同じ形の但し書きを添えます。

### 中-1: TSV の理由「外からの入力は届かない」が vite の開発サーバの経路を落としている
- **場所**: `scripts/vuln-exclusions.tsv` の最終行（reason 列）。完了報告 A.2 の「渡すパターン」も同じです。
- **根拠**: vite 6.4.5 は `server.fs.deny` を `picomatch$2(…)` でコンパイルし、`fsDenyGlob(filePathWithoutTrailingSlash)` で要求から作ったパスを照らしています。つまり**パターンは vite の既定（自分たちのものではない）で、照らされる文字列は HTTP の要求から来ます**。勧告の型は「single-branch repeated extglobs」というパターン側の型です。vite の既定の deny（`.env`・`*.{crt,pem}`・`**/.git/**` 等）には extglob が無いので、容認の結論は変わらないと見ます。ただしこの部分は推測で、勧告の全文は手元で読めていません。
- **提案**: 理由を「渡すパターンは自分たちの設定の glob と vite の `server.fs.deny` の既定だけで、どれも extglob を含まない。外から変えられるのは照らされるパスの側だけ（開発サーバ・localhost）」の趣旨に直す。dependency 列に `tailwindcss-animate` が `dependencies` に在ることを一言添える。

### 低-1: 9 本の所要時間の記述が 3 か所で食い違う
- **場所**: `pr-checks.yml` のコメント「約 3 秒」／ `rules-machine-checks.md:97`「約 4.3 秒（うち check-e2e-watch は 0.1 秒。束 9 の時点の 8 本は約 2.5 秒）」／ 完了報告 A.1「4.3 秒」
- **根拠**: 私の実測は 1 本ずつの和で約 2.6 秒でした。
- **提案**: 1 つの値（測った条件つき）に揃えます。

### 低-2: 同じ型の残り（範囲外。依頼どおり報告のみ）
- `scripts/check-code-doc-refs.sh:430` の出力「ベースラインより少ない種類がある → 本スクリプトの BASELINE を下げること(...)」と、同 :43 の冒頭コメント「減ったら BASELINE を下げること」。
- **提案**: 次の束で 4 行の形へ揃えます（followup の原稿に 1 行）。

### 低-3: step id `checks8prereq` に「8」が残る
- **提案**: `checksprereq` など本数を持たない名前へ（2 か所を同時に）。

### 低-4: 完了報告の未記入と、裁定番号の不明点
- A.7 `<!-- DIFF-STAT-A -->` が空。私が回した `git diff --stat 23d15c4..HEAD -- web/ internal/ cmd/ migrations/ go.mod go.sum` は空でした。
- **不明**: `D-1387` が parallel-board に無く、board の「次の裁定番号」は `D-1384` です。
- **提案**: A.7 に出力を貼ります。`D-1387` は設計卓の受理の手番で board に実在することを確かめます。

## 推奨修正（優先度別）
- 高: 高-1
- 中: 中-1
- 低: 低-1 ・低-2（followup の原稿）・低-3（任意）・低-4

## 良かった点
- 前提の step を足さない判断を、e2e-watch の import の実物（標準ライブラリだけ）で裏づけていて、「6 本」の数も正確です。
- 自己検査のケースが「足した名前が並ぶ」と「MIG では並ばない」の両方向を持ち、外したら落ちることを実地で確かめています（A.5）。
- CI の step の `run:` をワークフローから機械で切り出して、壊して確かめています。
- 除外を期限つきにして、期限の前日・当日・翌日の 3 点で判定が変わることを確かめています。上流の修正の見通しも材料つきで書かれています。
- #A3 の減少の分岐を、定数を一時的に動かして実際に通しています。

## 制約事項
- コード上で判定できる範囲だけが対象です。実際の CI の run（PR は取り下げ中）は別途。
- GHSA-fc5q-39xc-vjpf の勧告の本文はネットワークの制限で読めていません。中-1 の結論は題名からの推測です。
- 自分で回したもの: `stop-checks.sh --self-test` 合格 ／ 9 本を 1 本ずつ すべて EXIT=0 ／ `check-e2e-watch.sh --self-test` EXIT=0 ／ `check-enum-sync.sh`・`check-instruction-format.sh`（本体 ・`--self-test`）EXIT=0 ／ `bash -n` EXIT=0 ／ `check-artifact-integrity.sh`・`check-md-emphasis.sh`・`check-progress-log-index.sh`・`check-completion-report-md-emphasis.sh` 違反なし ／ `app-build-supplychain-check.sh --self-test` 17 passed ／ 本体 CAUTION ／ `APP_CHECK_TODAY=2026-12-18` 有効 4 ・`2026-12-19` WAIT ／ `pnpm why picomatch` 報告と一致 ／ `grep -rli picomatch web/dist` 0 件 ／ `git diff --stat 23d15c4..HEAD -- web/ internal/ cmd/ migrations/ go.mod go.sum` 空。shellcheck・actionlint・zizmor は回していない。
