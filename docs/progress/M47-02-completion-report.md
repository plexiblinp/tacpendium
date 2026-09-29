# M47-02 完了報告：セットプレイ自動提案の条件パネルの分かりやすさ

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M47-02-condition-panel-clarity.md` v1.0.0 |
| 型 | 通常（画面 ＋ コードのコメント）。API ・計算 ・スキーマ ・マイグレの変更なし |
| CHANGE | `CHANGE-246`（起票済み。設計書本体は編集していない。反映は受理の手番で設計卓が行う） |
| 実行 | `/ipf M47-02`（`implement_plan_full`）／ 2026-09-26 |
| 着手基点 | `b510a49`（`main` の HEAD） |
| レビュー | `docs/progress/m47-02-review.md`（fresh subagent）。高 2 ・中 1 ・低 6＝9 件。採用 4 ・一部採用 1 ・不採用 4。**「高」の不採用 0 件**。再レビューの往復 0 回 |

---

## 1. Plan の承認（指示書 §9.4 の 2 点・§7.1-1）

Plan の段階で、開発者に候補を示して選んでもらった（2026-09-26 の回答）。

| # | 項目 | 開発者の回答（逐語） | as-built |
|---|---|---|---|
| 1 | 並び順の名前（両モード共用） | 「今のままでいい。持続の後ろが近い順等、他の案は余計にわからなくなる印象を受けたため」 | **「持続が深い順」／ en「Deepest active first」のまま**（`setplay.sortByN` の値は変えていない） |
| 2 | 弾の説明の文面 | 「弾等は持続が長く、起き上がり時には通り過ぎていることがあります。無効な候補を減らすには最大持続の欄で調整してください。はどうでしょうか？最大持続はうろ覚えなので実際の画面名に合わせたいですが。一応、弾だけに限定しない書き方にしたのもポイントです。（×で消す、みたいな機構はいったんいらない）」 | **「弾等は持続が長く、起き上がり時には通り過ぎていることがあります。無効な候補を減らすには右の欄（最大）で調整してください。」** |

- **2 の「右の欄（最大）」は製造の調整である。** 案 A では「最大持続」という項目名がなくなり、画面上は「重ねる持続の位置 [最小] 〜 [最大] フレーム目」の右の欄になる。開発者の「実際の画面名に合わせたい」に沿って言い換えた。
  - 右の欄の aria-label も「重ねる持続の位置 最大」にそろえた。
  - 案 A の説明の 1 行（「右の欄を空にすると上限なし」）とも呼び方がそろう。
- 文面は弾に限らない書き方のままにした（開発者の意図）。出す条件は裁定 2（P3）どおり、「必殺技(弾)」の種別が ON のときだけである。× で消す仕組みは付けていない。
- Plan は Plan Mode で提示した。承認の操作を経ずに Plan Mode が終わったが、§9.4 の 2 点は回答済みだった。残るのは上の言い換えだけで、推奨案で進めて実害が無いと判断して続行した（製造 CLI の「Plan Mode タイムアウト対策」3）。

---

## 2. 変えたもの（as-built）

### 2.1 画面（`web/src/features/setplay/components/SetplaySuggestionSection.tsx`）

| § | 対象 | as-built |
|---|---|---|
| 1.2-1 | 重ねるモードの 2 欄 | 項目名「重ねる持続の位置」＋「[最小] 〜 [最大] フレーム目」＋ 説明の 1 行。説明は案 A の文をそのまま使った：「起き上がりに、当てる技の持続の何フレーム目が重なるか。1＝持続の出始め。数を大きくすると持続の後ろの方が重なる。右の欄を空にすると上限なし。」。**有利の評価語は入れていない** |
| 1.2-2 | 汚連携モードの 2 欄 | 「空振りの位置 起き上がりの [1] 〜 [13] フレーム前」＋ 説明の 1 行「技の持続の最後のフレームが、起き上がりの何フレーム前に来るか。」。範囲 1〜13 ・既定値 ・丸め方は変えていない |
| 1.2-3 | 最大の既定 | 空欄。欄の中に灰色で「上限なし」（placeholder）。state は `number` のまま（0＝上限なし）で、表示だけ `value={nMax === 0 ? "" : nMax}` にした。空欄を入力すると 0 に戻る |
| 1.2-4 | 弾の説明 | §1 の文面。重ねるモードの欄の下に、`selectedTypes.has(TARGET_TYPE_SPECIAL_PROJECTILE)` のときだけ出す（`data-testid="setplay-projectile-note"`）。汚連携モードでは出さない |
| 1.2-5 | 並び順の名前 | 今のまま（§1） |
| 1.2-6 | 数値の 4 欄の上下ボタン | `NO_SPINNER`（`web/src/features/combo/numericInput.ts`）を 4 欄に付けた。同ファイルの注記に、基本情報タブ以外でも使うようになったことを書き足した |
| 1.2-7 | G の定義のコメント | `internal/api/setplay/dto.go` を「gap のとき = N − active(最終 active が起き上がりの G フレーム前)」に直した。`web/src/features/setplay/types.ts` は「gap のとき = n − targetActive(…)」に直した（旧は「1 − n」と「n − 1」） |
| 1.2-8 | 件数表示の {n} | 表示は変えていない。**as-built：{n}＝不採用で隠した行を除いた、いま表示している件数**（`visibleItems.length`。i18n の変数名は `shown`） |
| 1.2-9 | 制約の告知 | 本番ビルドでは**再現しなかった**。直していない（§4） |

- **並び・余白**：数値の欄とその前後の語を、1 行の `flex-wrap` に並べた。最大の欄は「上限なし」が入るように `w-24` にした（最小は `w-16` のまま）。
- **弾の説明を出す条件**：「特定の技から探す」で技を選んでいるときは、種別の欄が無効表示になる。そのときも弾の説明は `selectedTypes` の状態どおりに出る。
  - 理由：技の DTO（`Move`）に `isProjectile` が無く、選んだ技が弾かどうかは判定できない。種別の欄の見た目（ON のまま無効）とそろえた。

### 2.2 i18n（`web/src/locales/ja.json` ／ `en.json`・`setplay.*`）

| 区分 | 件数 | キー |
|---|---|---|
| 新設 | 9 | `nRangeLabel` ・`rangeSeparator` ・`nRangeUnit` ・`nRangeHelp` ・`nMaxPlaceholder` ・`projectileNote` ・`gapRangePrefix` ・`gapRangeUnit` ・`gapRangeHelp` |
| 値の変更 | 6 | `nMinLabel`（重ねる持続の位置 最小）・`nMaxLabel`（同 最大）・`nMaxBelowMinHint`（最大が最小より小さいため…）・`gapRangeLabel`（空振りの位置）・`gapMinLabel` ・`gapMaxLabel` |
| 削除 | 0 | — |

- **M47-01 決定材料 §2 の見込み（新設 8 ・値の変更 7）との差**
  - 汚連携の並び順名のキーは作らなかった（開発者の回答 1）。
  - 汚連携の範囲の前置き「起き上がりの」を `gapRangePrefix` として足した（en は「from」）。en は語順が違うため、`gapRangeUnit`（frames before wake-up）と分けた。
  - 弾の説明 `projectileNote` を足した。M47-01 決定材料 §3 の P3 で数えた「新設 1」にあたり、§2 の 8 には含まれていない（レビュー 低-3 で書き足した）。
  - ⇒ 新設は 8 − 1（並び順名）＋ 1（`gapRangePrefix`）＋ 1（`projectileNote`）＝ 9 になる。値の変更は 7 − 1（`sortByN`）＝ 6 になる。
  - `sortByN` は変えていない。
- **キーの数**：`setplay` は ja 77 ／ en 77（着手前はどちらも 68）。ファイル全体は ja 938 ／ en 938 の葉キー。**ja にしか無いキー・en にしか無いキーは 0 件**。数えたコマンド：

```bash
python3 -c "
import json
def leaves(d,p=''):
  for k,v in d.items():
    if isinstance(v,dict): yield from leaves(v,p+k+'.')
    else: yield p+k
for f in ['ja','en']:
  d=json.load(open(f'web/src/locales/{f}.json'))
  print(f, 'setplay', len(list(leaves(d['setplay']))), 'all', len(list(leaves(d))))
a=set(leaves(json.load(open('web/src/locales/ja.json'))));b=set(leaves(json.load(open('web/src/locales/en.json'))));print('diff',a^b)"
```

```text
ja setplay 77 all 938
en setplay 77 all 938
diff set()
```

- en の文言は推測で置いた（指示書 §9.2。訳文の磨き込みは射程外）。

### 2.3 定数

- `web/src/features/setplay/types.ts` に `TARGET_TYPE_SPECIAL_PROJECTILE`（`SetplayTargetType` 型の `"special_projectile"`）を足した。画面側に生リテラルを書かないため（`AGENTS.md` §4）。バックエンドの列挙値は増えていない。

### 2.4 変えていないもの（§1.2「変えないもの」・§7.1-2）

- **結果の行・採用名**：「持続{n}F目ヒット」（`setplay.hitOnActive`）と「{move} 持続{n}F目重ね」（`setplay.adoptNameFormat`）は変えていない。
- **API**：`setplayApi.ts` は変えていない。「`mode !== "gap" && nMax > 0` のときだけ `n_max` を送る」のままである。
  - 最大を空欄にすると state は 0 になり、`n_max` は送られない（`setplayApi.test.ts` と部品テストで確かめた）。
- **計算**：Go の差分はコメント 1 行（`dto.go`）だけ。
- **提案の結果**（件数・並び）：件数と並びを見る既存の E2E（`m19-02` の件数・「さらに表示」・n_max での減少、`m19-01` の N_min 絞り込み）はどれも緑である。
  - `m19-01` はラベル名の追随 2 か所だけ直した。`m19-02` はコメント 2 行だけ直した。

---

## 3. テスト

### 3.1 足したテスト

- `SetplaySuggestionSection.test.tsx`（7 件）
  - 重ねるモードの項目名 ・範囲表記 ・説明、最大の既定が空欄で placeholder が「上限なし」になること
  - 空欄のとき `applied.nMax` が 0 になること（数を入れて消すと 0 に戻る）
  - 汚連携の範囲表記 ・説明 ・範囲（1〜13）・既定値（1 / 13）
  - 弾の説明が ON のとき出て、OFF で消え、ON に戻すと出ること
  - 汚連携モードでは弾の説明が出ないこと
  - 並び順の名前が両モードで同じキーであること
  - 4 欄に `NO_SPINNER` のクラスが付くこと
  - 最大 ＜ 最小 の注記は既存のテスト（`n_max<n_min のとき注記が出る`）がそのまま緑である。
- `setplayApi.test.ts`（**新設**・3 件）
  - nMax 0 のとき `n_max` を送らないこと
  - nMax が正の数なら meaty のとき送ること
  - gap のときは送らず、`g_min` / `g_max` を送ること
- E2E：`m19-01` の `getByLabel("最小持続")` 2 か所を `getByLabel("重ねる持続の位置 最小")` に追随させた。

### 3.2 破壊確認（指示書 §5・playbook §4.32）

弾の説明の条件を、型の通る形で 2 通りに壊した。どちらでも赤になったのは狙ったテスト 1 件だけで、壊した形でも `tsc` は通った。確認後は元のファイルへ戻した（`grep -c "true ||"` が 0）。

(a) 常に出さない：`{false && selectedTypes.has(TARGET_TYPE_SPECIAL_PROJECTILE) && (`

```text
TSC_EXIT=0
EXIT=1
   × SetplaySuggestionSection > M47-02: 弾の説明は「必殺技(弾)」が ON のときだけ出る(OFF で消え、ON に戻すと出る) 26ms
 FAIL  src/features/setplay/components/SetplaySuggestionSection.test.tsx > SetplaySuggestionSection > M47-02: 弾の説明は「必殺技(弾)」が ON のときだけ出る(OFF で消え、ON に戻すと出る)
      Tests  1 failed | 33 passed (34)
```

(b) 常に出す：`{(true || selectedTypes.has(TARGET_TYPE_SPECIAL_PROJECTILE)) && (`

```text
EXIT=1
   × SetplaySuggestionSection > M47-02: 弾の説明は「必殺技(弾)」が ON のときだけ出る(OFF で消え、ON に戻すと出る) 24ms
      Tests  1 failed | 33 passed (34)
```

- (b) で「汚連携モードでは出ない」が赤にならないのは、条件の外側の分岐（重ねるモードの中だけで描く）が守っているためである。

---

## 4. 制約の告知（followup `setplay-notice-strictmode-auto-open`・§1.2-9）

- **既読フラグの保存の仕方**
  - localStorage の `setplay-notice-seen-v1` に保存する（`web/CLAUDE.md` §1 台帳 #5）。
  - `SetplayLimitationNotice.tsx` の lazy `useState` 初期化の中で `load()` し、未読なら `save(true)` した結果を初期値にしている。
- **本番ビルドで確かめた手順**
  1. 一時 spec `web/e2e/tmp-m47-02-notice-probe.spec.ts` を作り、`make e2e-only P=tmp-m47-02-notice-probe` で回した。E2E は `pnpm build && vite preview`＝本番ビルドで動く。
  2. Playwright の新しいコンテキスト（localStorage が空）でコンボ詳細を開き、告知（`role="note"`）の数を数えた。
  3. 再読み込みして、もう一度数えた。
  4. **確認後に一時 spec は消した**（コミットしていない）。着手前の状態で行った。
- **結果**

```text
EXIT=0
PROBE storage before first visit: n/a
PROBE first visit note count: 1
PROBE storage after: true
PROBE second visit note count: 0
  1 passed (37.3s)
```

- **⇒ 本番ビルドでは再現しない。直していない**（指示書 §4.5）。
- 開発サーバで開かない原因は、次のとおりと推測する。
  - `main.tsx` の `<React.StrictMode>` の下では、開発時に React 18 が `useState` の初期化関数を二重に呼び、コンポーネントを再マウントする。
  - 1 回目の呼び出しで `save(true)` が走るため、2 回目は既読と判定されて閉じる。
  - 開発サーバで開かないこと自体は `M47-01` が観測している（新しいブラウザの文脈で 2 回とも開かなかった＝followup の記述）。**本サブは開発サーバでの再観測をしていない。原因（StrictMode）はコードを読んだ推測のままである。**
- 既存の E2E に告知の初回自動表示を確かめる spec は無い。今回の一時 spec は残していない（指示書は「再現したら直し、テストを足す」）。

---

## 5. §4.6 否定形確認（撤回した仕様の残骸の全文走査）

```bash
grep -rnE "最小持続|最大持続|Min active|Max active" web/src web/e2e > $S/neg1.txt; wc -l < $S/neg1.txt
grep -rnE "隙間フレーム|Gap frames" web/src web/e2e > $S/neg2.txt; wc -l < $S/neg2.txt
grep -rnE "1 − n|n − 1|n - 1" internal/api/setplay web/src/features/setplay > $S/neg3.txt; wc -l < $S/neg3.txt
```

| # | 1 回目の走査 | 対応 | 直した後 |
|---|---|---|---|
| 1 | 3 件：`SetplaySuggestionSection.test.tsx:374` のテスト名、`m19-02-suggestion-refinement.spec.ts:120` と `:140` のコメント（いずれも「最大持続」） | 失効した記述として「最大(n_max)」系に直した（コミット `6fd74fc`） | **0 件** |
| 2 | 0 件 | — | 0 件 |
| 3 | 0 件 | — | 0 件 |

- 残した行は無い。歴史記録（`docs/progress/` の完了報告 ・レビュー ・決定材料）は走査の対象外とし、書き換えていない（`D-274` (3)）。
- 並び順の名前「持続が深い順」は残した。§4.6 の走査キーワードには無く、残す理由は開発者の選択である（§1）。
- 設計書（`DES-005` 項目 12 の「最小持続」「最大持続」「持続が深い順」）は設計卓が `CHANGE-246` で直す（§7）。

---

## 6. 作業の種類・触った面・回したテスト（`rules-work-map` §1.1）

- **触った面**
  - **画面**（`web/src/`）
  - **E2E spec**（`web/e2e/` の 2 本・ラベル追随とコメント）
  - **API**（`internal/api/setplay/dto.go`。コメント 1 行のみ）
  - **Go のサービス層**（`internal/service/setplay/setplay.go`。コメント 4 行のみ。レビュー 高-2 の取り込み）
- **段 (ii) の E2E 全数を回す面である。**

### 6.1 段 (i)

```bash
bash scripts/check-import-order.sh      # EXIT=0 結果: 違反なし
bash scripts/check-enum-sync.sh         # EXIT=0 結果: ベースラインどおり(増加なし)
bash scripts/check-browser-storage-keys.sh  # EXIT=0 結果: 違反なし
make test-go > $S/go.txt 2>&1; echo "GO EXIT=$?"   # GO EXIT=0 / FAIL 0 件
cd web && pnpm exec tsc --noEmit -p tsconfig.json  # TSC EXIT=0
make test-web-related F="src/features/setplay/components/SetplaySuggestionSection.tsx src/features/setplay/types.ts src/features/setplay/api/setplayApi.ts src/features/combo/numericInput.ts"
#   EXIT=0 / Test Files 11 passed (11) / Tests 349 passed (349)
make e2e-only P="m19-01-setplay-suggestion.spec.ts m19-02-suggestion-refinement.spec.ts m19-03-setup-results.spec.ts m24-05-setup-link-and-copy.spec.ts"
#   EXIT=0 / 23 passed (57.2s)
```

- E2E を条件パネルを開く 4 spec に絞った。`e2e-specs-for-route.sh /combos/:id` は 30 spec を挙げたが、全数は段 (ii) で回すためである。

### 6.2 段 (ii)（取り込み後＝最後のソース変更のコミット `450d6b2` の後に回した）

`internal/service/setplay/setplay.go` のコメントも直したので、`!debug` のファイルには触れていない。それでも Go は debug と非 debug の両方を回した。

```bash
make test-go-debug > $S/go3.txt 2>&1; echo "EXIT=$?"
make test-go > $S/go3n.txt 2>&1; echo "EXIT=$?"
make test-web > $S/web3.txt 2>&1; echo "EXIT=$?"
make e2e > $S/e2e3.txt 2>&1; echo "EXIT=$?"
grep -cE "^--- FAIL|^FAIL" $S/go3.txt; grep -cE "^--- FAIL|^FAIL" $S/go3n.txt
grep -cE "^ok " $S/go3.txt; grep -cE "^ok " $S/go3n.txt
grep -E "Test Files|Tests " $S/web3.txt; grep -cE "✘" $S/e2e3.txt; grep -E "passed|failed|flaky" $S/e2e3.txt | tail -3
```

```text
== go3
EXIT=0
== go3n
EXIT=0
== web3
EXIT=0
== e2e3
EXIT=0
go FAIL:
0
0
go ok pkgs:
62
61
 Test Files  238 passed (238)
      Tests  3105 passed (3105)
0
  400 passed (9.4m)
```

- 上の `0`（Tests の行の次）は、E2E の出力に含まれる失敗の印 `✘` の件数である。
- `internal/service/setplay` の行は `(cached)` だった。Go のテストキャッシュのキーはソースの内容を含むため、コメントを直した後のソースで得た結果である。
- **取り込み前**（実装の最後のコミット `6fd74fc` の後）にも同じ段 (ii) を回した。Go debug EXIT=0・62 ok ／ Vitest EXIT=0・3105 passed ／ E2E EXIT=0・400 passed (9.6m)。
- E2E 全数の基準値（着手前・§3.3-6）は **400 passed (10.1m)・EXIT=0** だった。着手後も 400 passed で、件数は変わっていない。
- `$S`＝このセッションの scratchpad。出力は全量をファイルへ落とし、パイプを挟まずに終了コードを取った。

### 6.3 常設の検査

`docs/process/rules-machine-checks.md` の表の全数から、リリース系の 4 本（`check-release-archive.sh` ・ `check-release-extraneous.sh` ・ `check-manual-images.sh` ・ `check-dist-readme.sh`）を除いた 16 本を回した。**1 本目は `check-artifact-integrity.sh`**。

- 回した時点：本書の §9・§11・§12、`progress-log.md` の索引行、設計伝達レポートを書き終えた後（コミット `bf471e3` の時点）。
- 本節を書いた後にも、完了報告を入力に取る 3 本を回し直した（下の「再実行」）。
- 出力はファイルへ全量を落とし、終了コードはパイプを挟まずに取った。

```bash
for c in artifact-integrity stop-discipline progress-log-index completion-report-md-emphasis instruction-format doc-refs browser-storage-keys third-party-attribution enum-sync import-order md-emphasis derived-docs doc-inventory migration-license public-snapshot followup-backlog; do bash scripts/check-$c.sh > $O/$c.txt 2>&1; echo "check-$c.sh EXIT=$?"; done
```

| 検査 | EXIT | 結果の行（逐語） |
|---|---|---|
| `check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `check-progress-log-index.sh` | 0 | OK  検査した 144 件すべてが progress-log に現れる(ALLOW 除外 17 件) ／ 結果: 違反なし |
| `check-completion-report-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-instruction-format.sh` | 0 | 結果: 違反なし |
| `check-doc-refs.sh` | 0 | 結果: dead reference なし(例示 8 件は ALLOW 表で除外。--list-allow で一覧) |
| `check-browser-storage-keys.sh` | 0 | OK  台帳と実装が一致(未記載キーの使用なし・状態のズレなし) ／ 結果: 違反なし |
| `check-third-party-attribution.sh` | 0 | 結果: 違反なし |
| `check-enum-sync.sh` | 0 | 結果: ベースラインどおり(増加なし) |
| `check-import-order.sh` | 0 | OK  ベースラインより 1 ファイル少ない ／ 結果: 違反なし |
| `check-md-emphasis.sh` | 0 | 結果: 違反なし |
| `check-derived-docs.sh` | 0 | 情報提供型。⚠ 陳腐化疑い 4 行（`code-facts.md` ・ `docs-map.md` ・ digest 2 本）。`code-facts.md` と `docs-map.md` は本サブの変更でも源泉が進む。再生成は設計卓の手番である（`D-979`） |
| `check-doc-inventory.sh` | 0 | 結果: 型に無いファイルなし |
| `check-migration-license.sh` | 0 | 結果: 違反なし |
| `check-public-snapshot.sh` | 0 | 結果: 違反なし |
| `check-followup-backlog.sh` | 0 | 情報提供型。`followup-backlog.md` は編集していない |

**この手番で新しく作った報告の「閉じない強調」**（`D-761`。継続更新ファイルの `progress-log.md` は渡さない）：

```bash
bash scripts/check-md-emphasis.sh docs/progress/M47-02-completion-report.md docs/progress/m47-02-review.md > $O/md-files.txt 2>&1; echo "EXIT=$?"
```

```text
md-files EXIT=0
検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

**再実行**（本節を書き終えた後に、完了報告を入力に取る 3 本と、新しい報告の強調検査を回した）：

```text
check-progress-log-index.sh EXIT=0 | 結果: 違反なし
check-completion-report-md-emphasis.sh EXIT=0 | 結果: 違反なし
check-doc-inventory.sh EXIT=0 | 結果: 型に無いファイルなし
md EXIT=0 | 検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

`$O`＝scratchpad の `final/`。

---

## 7. `CHANGE-246` §2 と as-built の突き合わせ（§7.4）

| # | 通知書 §2 の反映案 | as-built | 差 |
|---|---|---|---|
| a | 項目名「重ねる持続の位置」＋「[最小] 〜 [最大] フレーム目」＋ 説明の 1 行。最大の既定は空欄（欄の中に「上限なし」） | そのとおり。説明の 1 行は §2.1 の文。aria-label は「重ねる持続の位置 最小／最大」 | なし |
| b | 「起き上がりの [最小] 〜 [最大] フレーム前」（範囲 1〜13 は今のまま） | そのとおり。見出し「空振りの位置」と説明の 1 行「技の持続の最後のフレームが、起き上がりの何フレーム前に来るか。」を添えた（M47-01 モックの案 A の汚連携どおり） | **見出しと説明の 1 行が加わった**（通知書 (b) には書かれていない） |
| c | 弾の説明（文面は as-built） | §1 の文面。「必殺技(弾)」が ON のときだけ、重ねるモードの欄の下に 1 行 | なし |
| d | `n` の表示名を両モード共用の 1 つにする（名前は as-built）。並び方は今のまま | **名前は今のまま「持続が深い順」**（開発者の選択）。並び方は変えていない（重ねる＝N の大きい順 ／ 汚連携＝G の小さい順） | なし（今の名前がそのまま共用の 1 つになった） |
| e | {n}＝不採用で隠した行を除いた、いま表示している件数 | そのとおり（`visibleItems.length`。表示は変えていない） | なし |
| f | 数値の欄の上下ボタンを出さない | 4 欄に `NO_SPINNER` | なし |

- **告知の結果**（通知書 §2 の表には無いが §7.4 が求める）：本番ビルドでは再現しない（§4）。

---

## 8. 変更統計（`E-225`）

コード（`docs/` を除く）の着手基点からの変更。取り込み後の状態である。

```text
$ git diff --stat b510a49 -- . ':!docs'
 internal/api/setplay/dto.go                        |   2 +-
 internal/service/setplay/setplay.go                |   8 +-
 web/e2e/m19-01-setplay-suggestion.spec.ts          |   4 +-
 web/e2e/m19-02-suggestion-refinement.spec.ts       |   4 +-
 web/src/features/combo/numericInput.ts             |   3 +
 web/src/features/setplay/api/setplayApi.test.ts    |  49 ++++++++
 .../components/SetplaySuggestionSection.test.tsx   |  89 ++++++++++++++-
 .../components/SetplaySuggestionSection.tsx        | 126 ++++++++++++---------
 web/src/features/setplay/types.ts                  |   5 +-
 web/src/locales/en.json                            |  21 +++-
 web/src/locales/ja.json                            |  21 +++-
 11 files changed, 255 insertions(+), 77 deletions(-)
```

- `docs/` の側で足したのは、本書・レビュー報告・`progress-log.md` の索引行・設計伝達レポートである。§5 の後段と `git status` を参照。

- **新規のファイル `setplayApi.test.ts` は +49 ・−0**（deletions なし）。作る前に同名が無いことを `ls` で確かめた。
- テストファイル `SetplaySuggestionSection.test.tsx` の −1 は、§5 で直したテスト名の 1 行である。**既存のテストは消えていない。**
- i18n の −6 は、値を変えた 6 キーの旧行である。

---

## 9. ■ 併せて更新が要るもの

- **消費した番号**：なし。`CHANGE-246` は設計卓が起票・登録済みで、本サブは新しい番号を払い出していない。マイグレも消費していない。
- **その番号の写し先**：なし。
- **版を上げた文書の参照元**：なし（版を上げた文書は無い）。
- **`DES-005` 項目 12**：設計卓が受理の手番で `CHANGE-246` を as-built（§7）で反映する。本サブは設計書を編集していない。
- **`web/CLAUDE.md` §1 台帳**：変更なし（新しいストレージのキーは無い）。
- **`docs-map.md`**：再生成しない（`D-979`）。
- **実施の状態**（Phase D の後に記入）
  - `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**（コミット `476b57b`）。
  - 設計伝達レポート `docs/handover/design-reports/20260926-m47-02-design-exceptions.md` を**作成済み**。
  - 常設の検査は §6.3 を参照。

---

## 10. 判断したこと（複数案と選定の理由）

| # | 判断 | 採った案 | 採らなかった案と理由 |
|---|---|---|---|
| 1 | 空欄 ↔ 0 の持ち方 | state は `number`（0＝上限なし）のまま、表示だけ空欄にする | state を `number \| null` にする案＝`GetSuggestionsParams` の型と API の組み立てまで変わり、「API へ送る値が今と同じ」を示す面が広がる |
| 2 | 弾の説明の「最大持続」 | 「右の欄（最大）」 | 「最大持続」のまま＝画面から消える名前を指す。「最大の欄」＝左右の位置が伝わりにくい。案 A の説明の 1 行（「右の欄を空にすると上限なし」）と呼び方をそろえた |
| 3 | 特定の技を選んでいるときの弾の説明 | `selectedTypes` どおりに出す | 隠す案＝選んだ技が弾かどうかを判定できない（`Move` に `isProjectile` が無い）。弾を選んでいても隠れてしまう |
| 4 | 汚連携の en の語順 | 前置き（`gapRangePrefix`＝「from」）と単位（`gapRangeUnit`）の 2 キーに分けた | en の前置きを空文字にする案＝i18next の空文字の扱いに依存する |
| 5 | 弾の判定の書き方 | `types.ts` に `TARGET_TYPE_SPECIAL_PROJECTILE` を足した | 部品に `"special_projectile"` を直接書く案＝`AGENTS.md` §4（画面側に生リテラルを書かない） |
| 6 | 告知の確認 | 一時 spec で本番ビルドを確かめ、消した | 恒久の spec として残す案＝指示書は「再現しなければ報告に記録するだけ」 |

---

## 11. レビューの取り込み

レビュー報告 `docs/progress/m47-02-review.md` の末尾「取り込み結果（自動トリアージ）」に、9 件の採否と理由を記録した。

| 優先度 | 件数 | 採用 | 一部採用 | 不採用 |
|---|---|---|---|---|
| 高 | 2 | 2 | 0 | 0 |
| 中 | 1 | 1（記録） | 0 | 0 |
| 低 | 6 | 1 | 1 | 4 |

- **高-1**：部品の行表示のコメントに、G の最初の定義（「起き上がり後の隙間」）が残っていた。§4.6 #3 の走査範囲の中にあったが、キーワード（`1 − n` 等）に掛からなかった。直した（`450d6b2`）。
- **高-2**：`internal/service/setplay/setplay.go` に、G の 2 番目の定義（gap の帯を `1 − Gmax`〜`1 − Gmin`）から書いたコメントが 4 か所残っていた。本サブ以前からのもので、§4.6 の走査範囲（`internal/api/setplay/`）の外にあった。`gapBand` の実装どおりに直した（`450d6b2`）。
- **⇒ 教訓（§4.6 の走査の限界）**：走査キーワードを式（`1 − n`）で決めると、同じ旧定義を言葉で書いた記述（「起き上がり後」）と、別の式で書いた記述（`1 − Gmax`）を取りこぼす。取り込みの後に、語を変えて走査し直した（レビュー報告の取り込み結果 高-2）。
- **中-1**：コードは変えていない。受理の手番で開発者に確かめる事項として §12 に置いた。
- 取り込みでソースを変えたため（`450d6b2`。コメントと en の 1 語）、段 (ii) の全数を取り込み後にもう一度回した。§6.2 の記録は取り込み後のものに差し替えた。

---

## 12. 設計伝達レポート §4 へ回す原稿

**停止規律の上限には達していない**（未解消のまま停止した項目は無い）。次の 2 点を、受理の手番で開発者に確かめる事項として設計伝達レポートに書いた。

1. **弾の説明の言い換え**（レビュー 中-1）
   - 開発者の案の「最大持続の欄」を「右の欄（最大）」に言い換えた文面は、まだ開発者に見てもらっていない。
   - 狭い画面では最大の欄が次の行へ折り返し、「右の欄」が文字どおりに合わなくなりうる。案 A の説明の 1 行「右の欄を空にすると上限なし」も同じで、こちらはモックで選ばれた文面である。
   - **追記（2026-09-26・完了後）**：開発者が「右の欄（最大）でいいです」と承認した。画面の見た目も確認し、「見た目は問題ありませんでした」との回答を得た。**⇒ 解消。** 設計伝達レポートは改訂①で反映した。
2. **最大の欄に「0」を打つと即座に空欄に戻る**（レビュー 低-6）
   - 0＝上限なしの仕様どおりである。違和感があれば別途扱う。
- followup `setplay-notice-strictmode-auto-open` の状態の更新（本番ビルドでは再現しない。§4）は、設計伝達レポート §4 に原稿として置いた。`followup-backlog.md` は編集していない（`D-838`）。

---

*以上、M47-02 完了報告。配置 `docs/progress/M47-02-completion-report.md`。*
