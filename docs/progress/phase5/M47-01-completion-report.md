# M47-01 完了報告：セットプレイ自動提案の条件パネルのモック（A1 ／ H ／ 弾の説明）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M47-01-condition-panel-mock.md` v1.0.0 |
| 型 | 決定材料サブ。本番コードの差分 0。CHANGE は起票しない |
| 実行 | `/ipf M47-01`（`implement_plan_full`）／ 2026-09-26 |
| 着手基点 | `cf4a47064714f589bc452aeab773054ba2805dd0` |
| 決定材料の本体 | `docs/progress/M47-01-report.md` ／ モック `docs/progress/M47-01-mock/`（`index.html` から全ページを開ける） |
| レビュー | `docs/progress/m47-01-review.md`（fresh subagent・往復 1 回） |

> 本書は決定材料の要約と、DoD の各項目を満たした記録である。**決定材料の本体は報告とモックである。**

---

## 1. 要約

- **N の意味を HEAD で実測で確かめた**（報告 §1.2）。N＝起き上がり（KA ＋ 1 フレーム目）に重なるのが、当てる技の持続の何フレーム目か。1 始まり。式 `N = KA + 2 − S`。
  - 弾：リュウ KA 40 ・強波動拳の単発 S 12 → **N 30**。
  - 弾でない技：立ち中P ＞ かかと落とし S 32 → **N 10**。
- **弾が深い N を占める**：KA 40 の 407 件のうち N ≥ 15 の 8 件はすべて波動拳。弾でない技の N の最大は 13。
- **案**：案 0（今）／ 案 A（範囲表記「重ねる持続の位置 ◯〜◯ フレーム目」）／ 案 B（語は今のまま＋説明 1 行）／ 案 C（「重ね位置」に揃え、結果の行も変える）。各案に ja ・ en ・汚連携モードの見え方（報告 §2）。
- **弾の説明の置き場**：P1〜P4 の 4 案（報告 §3）。P4 だけ API の変更が要る。
- **参考の置き場**：1 枚（決定ではない。報告 §4）。
- **開発者が決める問い**：5 問（報告 §5）。製造の推し＝案 A ＋ P3。
- **想定外の発見**：汚連携モードでも並び順が「持続が深い順」と出るが、並びは G の小さい順（報告 §6-2）／ 開発サーバでは告知が初回に自動で開かなかった（推測＝StrictMode。報告 §6-3）。

---

## 2. DoD の充足（指示書 §7）

### 7.1 機能要件

| # | 要件 | 状態 | 根拠 |
|---|---|---|---|
| 1 | 今の条件パネルの表（全項目・ja ／ en ・既定値・入力の型）と、N の実測 2 例（弾と弾でない技） | 満たす | 報告 §1.1 ／ §1.2 |
| 2 | 案が 3 つ以上（案 0 を含む）、各案に §2 の表の全列、汚連携モードの見え方 | 満たす | 報告 §2（4 案 × 9 列）／ `condition-panel.html` の各案に汚連携の図 |
| 3 | 弾の説明の置き場の案が 2 つ以上 | 満たす | 報告 §3 ／ `projectile-note.html`（4 案） |
| 4 | 参考の置き場の 1 枚 | 満たす | 報告 §4 ／ `reference-layout.html` |
| 5 | 「開発者が決める問い」が番号付き | 満たす | 報告 §5（5 問） |
| 6 | `index.html` から全ページを開ける。PNG の合計が 5 MB 以内 | 満たす | 下記 §3（リンク切れ 0）。PNG 5 枚・538,763 バイト |

### 7.2 自己テスト

- **本番コードの差分は 0 のため、全数テストと E2E は回していない**（指示書 §7.2 ／ `docs/process/rules-work-map.md` の段 (iii)）。
- N を実測したコマンドと出力は、報告 §0.2 ・ §1.2 に逐語で貼った。

### 7.3 品質チェック

- **read-only を逸脱していない**：末尾の `git status --short` と、下記 §3 の `git diff --stat` を参照。
- **開発者の実 DB を開いていない**：バックエンドは scratchpad を起動ディレクトリにし、`TACPENDIUM_DB_PATH=m47.db` の使い捨ての DB で起動した（報告 §0.2）。ポートは 47361 ／ 5182。
- **モックの HTML が外部へ通信しない**（下記 §3）。

### 7.4 ドキュメント

- `progress-log.md` への索引行：末尾へ `### M47-01` の節を追記済み（Phase D）。
- `check-md-emphasis.sh`（新規の報告書）：下記 §4。
- CHANGE：起票しない（`M47-02` で起こす見込み）。
- `docs-map.md`：再生成しない（`D-979`）。

---

## 3. 実測の記録

### 変更の統計（着手基点から）

```bash
git diff --stat cf4a470
```

```
 docs/progress/M47-01-mock/00-now-notice-open.png   | Bin 0 -> 224584 bytes
 docs/progress/M47-01-mock/01-now-meaty-panel.png   | Bin 0 -> 56507 bytes
 docs/progress/M47-01-mock/02-now-meaty-results.png | Bin 0 -> 100554 bytes
 docs/progress/M47-01-mock/03-now-gap-panel.png     | Bin 0 -> 96039 bytes
 .../M47-01-mock/04-now-nmax-below-min-hint.png     | Bin 0 -> 61079 bytes
 docs/progress/M47-01-mock/condition-panel.html     | 212 +++++++++++++++++
 docs/progress/M47-01-mock/index.html               |  31 +++
 docs/progress/M47-01-mock/projectile-note.html     | 105 +++++++++
 docs/progress/M47-01-mock/reference-layout.html    |  65 ++++++
 docs/progress/M47-01-report.md                     | 259 +++++++++++++++++++++
 10 files changed, 672 insertions(+)
```

- 新規のつもりのファイルは、すべて `+` だけである（deletions 0）。本書の作成前に取った値である（本書 ・レビュー ・ `progress-log.md` の変更は含まない）。

### E2E 全数を回さない根拠（ソースに触れていない）

```bash
git diff --stat cf4a470 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/ | wc -c
# → 0（出力が空）
```

### モックの確認

```bash
grep -rnoE '(src|href)="https?:' docs/progress/M47-01-mock/*.html | wc -l   # → 0
grep -rn "http" docs/progress/M47-01-mock/*.html | wc -l                     # → 0
du -cb docs/progress/M47-01-mock/*.png | tail -1                           # → 538763 total
```

- Playwright で 4 ページを `file://` で開き、リンクと画像の参照先を確かめた（scratchpad のスクリプト。出力は逐語）:

```
index.html links 8 missing [] brokenImg 0
condition-panel.html links 4 missing [] brokenImg 0
projectile-note.html links 2 missing [] brokenImg 0
reference-layout.html links 1 missing [] brokenImg 0
external requests: 0
```

---

## 4. 常設の検査（段 (iii)）

出力はファイルへ全量を落とし、終了コードを取った（`bash scripts/check-<名>.sh > <file> 2>&1; echo "EXIT=$?"`）。1 本目は `check-artifact-integrity.sh`。リリース系の 4 本は除く。

**本書を書く前の 1 回目**（2026-09-26）:

| 検査 | EXIT | 違反の件数（出力の結果の行・逐語） |
|---|---|---|
| `check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `check-progress-log-index.sh` | 0 | 結果: 違反なし |
| `check-completion-report-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-instruction-format.sh` | 0 | 結果: 違反なし |
| `check-doc-refs.sh` | 0 | 結果: dead reference なし |
| `check-browser-storage-keys.sh` | 0 | 結果: 違反なし |
| `check-third-party-attribution.sh` | 0 | 結果: 違反なし |
| `check-enum-sync.sh` | 0 | 結果: ベースラインどおり(増加なし) |
| `check-import-order.sh` | 0 | 結果: 違反なし |
| `check-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-derived-docs.sh`（情報提供型） | 0 | 情報提供型（常に 0） |
| `check-doc-inventory.sh`（情報提供型） | 0 | 結果: 型に無いファイルなし |
| `check-migration-license.sh` | 0 | 結果: 違反なし |
| `check-public-snapshot.sh` | 0 | 結果: 違反なし |
| `check-followup-backlog.sh`（情報提供型） | 0 | 情報提供型（件数では失敗させない） |

**本書を書いた後・Phase D（索引行の追記）の後の再実行**（2026-09-26）：16 本とも EXIT=0。結果の行は 1 回目と同じ（`check-progress-log-index.sh`＝結果: 違反なし ／ `check-completion-report-md-emphasis.sh`＝結果: 違反なし ／ `check-doc-inventory.sh`＝結果: 型に無いファイルなし ／ 他 13 本も 1 回目の表と同じ行）。

**新規の報告書の閉じない強調**：

```bash
bash scripts/check-md-emphasis.sh docs/progress/M47-01-report.md   # EXIT=0 ／ 検出 0 行
```

本書・レビュー報告書の分（取り込みの後）:

```bash
bash scripts/check-md-emphasis.sh docs/progress/m47-01-review.md docs/progress/M47-01-report.md docs/progress/M47-01-completion-report.md   # EXIT=0 ／ 検出 0 行
```

---

## 5. 設計判断

- **案の数**：指示書は「2〜3 個」。案 0 に加えて A ・ B ・ C の 3 つを並べた。**理由**＝「語を変える（A ・ C）か、説明だけ足す（B）か」と「結果の行まで揃える（C）か」が好みで分かれる（指示書 §9.3）。
- **H と「最大持続」の空欄**：決定済み（`D-1005` ・ `D-1007`）のため、案 A ・ B ・ C のすべてに入れた。
- **撮影は幅 1280 だけ**：本サブの問いは語と置き場であり、幅の問いではないため。
- **ポート 47361 ／ 5182**：E2E と開発の既定を避けた。
- **告知の画像は、ボタンを押して開いた状態を撮った**：開発サーバでは初回に自動で開かなかったため（報告 §6-3）。

---

## ■ 併せて更新が要るもの

- なし（CHANGE 番号・マイグレ番号を消費していない。版を上げた文書は無い）。
- `progress-log.md` の索引行は Phase D の工程（本節の対象外）。

---

## 6. レビューと取り込み

- レビュー報告書：`docs/progress/m47-01-review.md`（fresh subagent。最重要ゲート＝N の意味と今の条件パネルの事実は、HEAD の実コードと使い捨ての DB への GET で再現された）。
- 指摘：高 2 ・中 3 ・低 2 の計 7 件。**全件採用。「高」の不採用は 0 件。** 再レビューの往復は 1 回（初回のみ）。
- 採否と理由の全文は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。
- 主な修正：
  - 高-1：案 C の説明文の「1＝持続の出始め（有利が大きい）」は向きが逆であった（有利は N が大きいほど増える＝`on_block + N − 1`）。報告 §2 とモックを直した。
  - 高-2：同じ逆向きの記述が `M47-overview` §4.2 ・ §4.4 に在ることを報告 §6-6 と §7（設計卓への原稿）に書いた。
  - 中：i18n の数を直した（案 A 新設 8 ・値の変更 7 ／ 案 C 新設 7 ・値の変更 5）。弾の図の注記を告知の事実に合わせた。

---

## 7. `git status --short`

最後のコミットの直前（Phase D の変更だけが未コミット）:

```
 M docs/progress/M47-01-completion-report.md
 M docs/progress/progress-log.md
```

- それ以前のコミットで変えたのは `docs/progress/M47-01-mock/`（HTML 4 ・ PNG 5）・ `M47-01-report.md` ・ `M47-01-completion-report.md` ・ `m47-01-review.md` だけである（指示書 §2.1 のファイルとレビュー報告）。`followup-backlog.md` ・ソース ・ `docs/design/` は変えていない。

---

*以上、M47-01 完了報告。*
