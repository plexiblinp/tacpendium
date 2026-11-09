# 改善レーン 束 5 レビュー報告

| 項目 | 内容 |
|------|------|
| 対象 | `15d52a5..7c882f9`（3 コミット：`1aac1ac` #1 ・`4074554` #2 ・`7c882f9` #3）＋レビュー時点で未コミットだった完了報告 `docs/progress/20261102-improvement-lane-bundle-5-completion-report.md` |
| 投入プロンプト | `docs/handover/session-prompts/20261102-improvement-lane-bundle-5.md`（「---- ここから ----」〜「---- ここまで ----」） |
| レビュー日 | 2026-11-02 |
| レビュアー | 独立したサブエージェント（fresh ・fork ではない。実装には関わっていない。ファイルは変更していない。git は参照系だけ） |
| 実施しなかったもの | `make e2e`（依頼元で実施済み） |
| 指摘数 | 高 0 ／ 中 1 ／ 低 4 |
| 取り込み | **5 件すべて採用**（§5）。「高」の不採用は 0 件＝開発者への確認は不要 |

> 本書の §1〜§4 はレビュアーの出力を逐語で保存したもの（見出しの段だけ整えた）。§5 は取り込み側の記録。

---

## 1. 独立に確かめた事項（問題なし）

### 1.1 #2 SHA の照合（`git ls-remote` で全 8 Action を再実査）

```
for spec in ...; do git ls-remote https://github.com/$1 refs/tags/$2 "refs/tags/$2^{}" refs/tags/$3 "refs/tags/$3^{}"; done
```

```
== actions/checkout
3d3c42e5aac5ba805825da76410c181273ba90b1	refs/tags/v7
3d3c42e5aac5ba805825da76410c181273ba90b1	refs/tags/v7.0.1
== actions/setup-go
b7ad1dad31e06c5925ef5d2fc7ad053ef454303e	refs/tags/v7
b7ad1dad31e06c5925ef5d2fc7ad053ef454303e	refs/tags/v7.0.0
== actions/setup-node
949feb2413d6458794dcd2491c4babbbce0c15c1	refs/tags/v7
949feb2413d6458794dcd2491c4babbbce0c15c1	refs/tags/v7.1.0
== pnpm/action-setup
f520eceda224fe1a4aed5a2a27a194379a409996	refs/tags/v6
0977fd99725f1db4007ccb2928dbb4e90d06cc86	refs/tags/v6^{}
ff378ebe6b225b0680b81c1ad4498ae0d1d3a5e3	refs/tags/v6.0.10
0977fd99725f1db4007ccb2928dbb4e90d06cc86	refs/tags/v6.0.10^{}
== actions/upload-artifact
cf430e030ddbb5b0abf93d22962f4752f3646cd9	refs/tags/v7
cf430e030ddbb5b0abf93d22962f4752f3646cd9	refs/tags/v7.0.2
== actions/cache
55cc8345863c7cc4c66a329aec7e433d2d1c52a9	refs/tags/v6
55cc8345863c7cc4c66a329aec7e433d2d1c52a9	refs/tags/v6.1.0
== actions/attest
1e69f48acb82d1966a394da916b4c1698aa569d6	refs/tags/v4
1e69f48acb82d1966a394da916b4c1698aa569d6	refs/tags/v4.2.2
== anchore/sbom-action
e22c389904149dbc22b58101806040fa8d37a610	refs/tags/v0
e22c389904149dbc22b58101806040fa8d37a610	refs/tags/v0.24.0
```

- 8 つとも、固定した SHA が「元のタグが今指す commit」（注釈付きの `pnpm/action-setup` は `^{}` で剥がした値）と一致し、コメントの `# vX.Y.Z` も同じ commit を指すタグと一致した。`pnpm/action-setup` は注釈付きタグの object（`f520ece…`）ではなく、剥がした commit（`0977fd9…`）を書いている＝正しい。
- 最新タグの実査（`git ls-remote --tags | sort -V | tail -4`）：checkout `v7.0.1`・setup-go `v7.0.0`・setup-node `v7.1.0`・upload-artifact `v7.0.2`・cache `v6.1.0`・attest `v4.2.2` が各最新。`pnpm/action-setup` は `v6.1.0`、`anchore/sbom-action` は `v0.24.3` が在る。報告 §3.2 の「浮いたタグが最新を指していないもの 2 つ」と、§3.2 の「今のメジャーが最大」の記述は正しい。

### 1.2 #2 差分の範囲・YAML・漏れ

- `uses:` の行のペアを機械で突き合わせた（Python で、`-` と `+` の 35 組について「Action のパスが同じ・インデントが同じ・コメントのメジャーが元のタグと同じ」を確かめた）→ `35 35` ／ 不一致 0。
- `uses:` 以外の行の変更は 0 行（`git diff … | grep -E '^[+-][^+-]' | grep -vE 'uses: '` が何も返さない）。numstat は 5 本とも足しと消しが同数（11/11 ・12/12 ・7/7 ・1/1 ・4/4＝35）。
- `yaml.safe_load` で 5 本とも読める。
- 固定されていない `uses:` は `release.yml:111` のローカル再利用（`./.github/workflows/security-vuln.yml`）だけ＝対象外（正しい）。`.github/` に composite action や `dependabot.yml` は無い。

### 1.3 #1 vitest

- `web/package.json:64` `"vitest": "^4.1.12"`（範囲を変えた件は報告 §2.2 に明記＝○）。
- lockfile 差分で動いたのは `vitest` と `@vitest/{expect,mocker,pretty-format,runner,snapshot,spy,utils}` の 4.1.11 → 4.1.12、vitest の `peerDependencies` の記載、`estree-walker@3.0.3` の `@types/estree` が 1.0.9 → 1.0.10 へ寄ったこと（1.0.9 の削除）だけ。registry で確かめると `estree-walker@3.0.3` の依存は `@types/estree: ^1.0.0` で、1.0.10 への寄せは範囲内。報告 §2.2 の説明は正しい。
- lockfile に残る `4.1.11` は 1 か所（`'@vitest/browser-webdriverio': ^4.1.11`）。registry の `vitest@4.1.12` の manifest も `^4.1.11` だった＝上流どおり。
- `pnpm audit`（レビュー時に再実行）：`3 vulnerabilities found ／ Severity: 3 moderate`（wrjc ・337j ・rj75）。qxg6 ・xp26 は出ない＝報告 §2.3 と一致。

### 1.4 #3 依存の方針の注記

- 源泉（`docs/handover/design-reports/20261031-m53-07-design-exceptions.md` §1-3 ・§4-3 ・§4-3a ／ `docs/handover/retrospective-log.md:2788` の `E-844`）と照らした。82fw が公開リポの 9 件に無いこと、vfj7 が手元に出ず Dependabot に出ること、一般形の文言は源泉どおり。版のセル 1.4.0 → 1.4.1 も上がっている。

### 1.5 触ってはいけないパス

```
git diff --stat 15d52a5 -- docs/process/parallel-board.md docs/handover/followup-backlog.md docs/design web/src internal go.mod scripts/vuln-exclusions.tsv
```

出力なし（0 行）＝○。

---

## 2. 指摘

### 中-1 progress-log の索引の行が無く、`check-progress-log-index.sh` が今は赤

- **場所**：`docs/progress/progress-log.md`（行が無い）／ 報告 §5.4
- **根拠**：

  ```
  bash scripts/check-progress-log-index.sh; echo EXIT=$?
  ```

  ```
  結果: 違反 1 件
  追記が落ちた場合の直し方: progress-log.md の末尾へ索引行を追記する。
  check-progress-log-index EXIT=1
  ```

  `grep -n 'bundle-5' docs/progress/progress-log.md` は 0 件。投入プロンプトは「`docs/progress/progress-log.md` に索引の行を 1 行足す」と求めている（AGENTS.md §8 でも必須）。報告 §5.4 の `check-progress-log-index.sh EXIT=0` は、報告ファイルを作る前に回した値と読める。§5.4 は「本報告 ・索引 ・レビューを書いた後にもう一度回した（§7）」と書くが、§7 はまだ空欄である。
- **直し方**：progress-log の末尾に索引の行（日付 ・束 5 ・結果 ・報告のリンク）を足す。そのうえで `check-*.sh` の全数を回し直し、§7 に最終の EXIT を貼る。§6（`git diff --stat`）・§7 を埋めてからコミット ・push する。

### 低-1 lockfile の差分の行数の記載がずれている

- **場所**：報告 §2.2「48 行足し ・53 行消し」
- **根拠**：`git show --numstat 1aac1ac` → `47	52	web/pnpm-lock.yaml`
- **直し方**：「47 行足し ・52 行消し」へ直す。

### 低-2 rj75 について「旧記述は失効した」とまとめて書いているが、rj75 の部分は今も成り立つ

- **場所**：`docs/process/rules-dependency-policy.md:91`
- **根拠**：旧記述の「rj75 は `pnpm audit` にだけ」は、源泉 §1-3 の公開リポの Dependabot 9 件の表（qxg6 ・xp26 ・wrjc ・337j ・vfj7 ・echo/v4 ×4）に rj75 が無いので、2026-10-31 時点でも成り立つ。新しい文は「rj75 は `pnpm audit` に出る」とだけ書き、Dependabot に出ないことは書いていない。そのうえで全体をまとめて失効扱いにしている。
- **直し方**：rj75 の箇所を「`pnpm audit` に出て、公開リポの 9 件には無い（＝`pnpm audit` にだけ。2026-10-12 から変わらない）」とする。失効の注記は「82fw ・vfj7 の部分は失効した」に絞る。

### 低-3 注記の 2 行の引用が 1 段落に繋がって表示される

- **場所**：`docs/process/rules-dependency-policy.md:91-92`
- **根拠**：`> **★Dependabot alerts との関係**…` の直後に、空行を挟まず `> **★一般形**…` が続く。CommonMark では同じ段落として連結される。
- **直し方**：2 行の間に `>` だけの行を入れて段落を分ける。体裁だけの問題なので、直さなくてもよい。

### 低-4 `release.yml` の冒頭の出典のコメントが固定の後の事実と合わない（既存・範囲外）

- **場所**：`.github/workflows/release.yml:42`「`(最新 v0.24.2 / メジャータグは v0)`」
- **根拠**：ls-remote では `v0` が `v0.24.0` を指し、最新は `v0.24.3`。固定した行（`release.yml:374`）のコメントは `# v0.24.0`。本束より前からある記述で、束 5 の範囲（`uses:` だけを変える）の外である。
- **直し方**：本束では直さず、報告 §9 の `actions-sha-pin-maintenance` の原稿に「`release.yml` 冒頭の出典のコメント（`:24` ・`:41-42`）も付け替えの対象」と 1 句足す。

---

## 3. 完了条件の照合

| 条件 | 状態 |
|---|---|
| #1 ・#2 ・#3 が報告にあり、Plan の承認（上げた版 ・固定の範囲）が引用されている | ○（§0。引用は抜粋であり、「注意点 2 つ」の中身は §3.2 にある） |
| `pnpm audit` の 2 件が消える | ○（レビュー時の再実行でも 3 件・qxg6 ・xp26 なし） |
| 段 (ii) が緑 | 報告上は ○（go ・go debug ・web 281/3818 ・e2e 500）。レビュアーは e2e を除いて再実行していない |
| PR の CI の結果を追記 | 未了（§8。開発者が PR を作った後に書く） |
| `git diff --stat` を貼る ・禁止パスは 0 行 | 禁止パスの 0 行は確かめた。報告 §6 ・§7 は未記入 → 中-1 |
| progress-log の索引の行 | **未了** → 中-1 |
| コミットして push | レビュー時点では 3 コミット済み・報告 ・索引 ・レビューは未コミット |
| やらないこと（新しい道具 ・vitest 以外の上げ ・除外の一覧の変更） | ○（`scripts/vuln-exclusions.tsv` は差分 0。`@types/estree` の寄せは解決に伴うもので、上げではない） |

---

## 4. 判定

**条件付き承認（高 0 件）。** #1 ・#2 ・#3 の中身は正しい。とくに #2 の SHA は 8 Action すべてを `git ls-remote` で独立に照合し、元のタグが今指す commit と一致した。`uses:` 以外の変更が無いことも機械で確かめた。マージ前に中-1 を済ませること。低-1 ・低-2 は直すことを推す。低-3 ・低-4 は任意。

---

## 5. 取り込み（取り込み側の記録）

| ID | 判断 | 何をしたか |
|---|---|---|
| 中-1 | **採用** | `progress-log.md` の末尾に索引の項を足した。`check-*.sh` の全数を回し直し、完了報告 §6 ・§7 を埋めた |
| 低-1 | **採用** | 完了報告 §2.2 を「47 行足し ・52 行消し＝`git show --numstat 1aac1ac`」へ |
| 低-2 | **採用** | `rules-dependency-policy.md` の rj75 を「`pnpm audit` に出て、公開リポの Dependabot の 9 件には無い（＝`pnpm audit` にだけ。2026-10-12 から変わらない）」へ。失効の注記を「82fw ・vfj7 の部分」に絞った |
| 低-3 | **採用** | 同 2 つの引用の間に `>` だけの行 |
| 低-4 | **採用（原稿へ）** | `release.yml` は触らず、完了報告 §9 の `actions-sha-pin-maintenance` の原稿に「冒頭の出典のコメントも付け替えの対象」を足した |

不採用 0 件。「高」の指摘は 0 件のため、開発者への確認は要らない。

---

*以上。配置 `docs/progress/20261102-improvement-lane-bundle-5-review.md`。*
