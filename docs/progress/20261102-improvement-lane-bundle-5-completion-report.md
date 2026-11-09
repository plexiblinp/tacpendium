# 改善レーン 束 5 完了報告（vitest の上げ ・Actions の SHA 固定 ・依存の方針の古い注記）

| 項目 | 内容 |
|------|------|
| 投入プロンプト | `docs/handover/session-prompts/20261102-improvement-lane-bundle-5.md` 1.0.0（`D-1241`） |
| 着手日 | 2026-11-02 |
| 起点 | `15d52a5`（main。PR #410＝設計卓のブランチのマージを含む。`grep -n 'D-1241' docs/process/parallel-board.md` は 4 行＝届いていることを確かめた。着手時の `check-artifact-integrity.sh` は「違反なし」） |
| 作業ブランチ | `claude/improvement-lane-bundle-5`（detached HEAD だったため開発者に聞き、「作ってよい」の回答で `git branch` を 1 回打った。切り替えはしていない。コミットのたびに `git branch -f … HEAD`） |
| 実行環境 | クラウド（Claude Code on the web ・Go 1.26.10 ・Node v22.23.4 ・pnpm 10.34.8 ・Python 3.13.18） |
| 追跡 | followup `vitest-mocker-ghsa-qxg6-xp26` ・`security-actions-sha-pin-and-sbom-scan`（SHA 固定の部分だけ）・`rules-dependency-policy-dependabot-note-stale` |

> **武装していない。** `docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`web/src` ・`internal/` ・`go.mod` ・`scripts/vuln-exclusions.tsv` は 0 行（§6 の `git diff --stat`）。新しい道具 ・新しい依存は入れていない。

---

## 0. Plan の承認（引用）

開発者は Plan Mode の計画を承認した（2026-11-02・ExitPlanMode の承認）。承認された計画の要点を逐語で引く：

> **上げる版＝4.1.12**（4 系の最新・修正版ちょうど）。
> **やり方**：`cd web && pnpm update vitest@4.1.12`（全体の `pnpm update` は打たない）。`E-845` のとおり範囲が `^4.1.11 → ^4.1.12` に書き換わる見込み＝**範囲の書き換えを受け入れる**（下限が修正版になり、戻らない）。

> ## #2 Actions を SHA で固定 —— 推し＝**全部（5 本・外部 `uses:` 35 行）**
> ローカルの再利用ワークフロー `./.github/workflows/security-vuln.yml` は対象外。
> **★注意点 2 つ（挙動は変えない＝今のタグが指す commit に固定する）**

> **形の検査**：**スクラッチパッドの使い捨てスクリプト**（コミットしない）……常設の `check-*.sh` は作らない。

---

## 1. 一覧

| # | 結果 | 触ったファイル | 要旨 |
|---|---|---|---|
| 1 | **直した** | `web/package.json` ・`web/pnpm-lock.yaml` | vitest 4.1.11 → **4.1.12**。範囲 `^4.1.11` → **`^4.1.12`**（変えた）。`pnpm audit` の @vitest/mocker 2 件が消えた（moderate 5 → 3） |
| 2 | **直した** | `.github/workflows/*.yml`（5 本） | 外部の `uses:` **35 行すべて**を 40 桁の SHA ＋ `# vX.Y.Z` へ。SHA は各タグが 2026-11-02 に指していた commit（`git ls-remote`） |
| 3 | **直した** | `docs/process/rules-dependency-policy.md`（1.4.0 → **1.4.1**） | 「Dependabot alerts との関係」を 2026-10-31 の実測へ。一般形（`E-844`）を 1 行 |

コミット：`1aac1ac`（#1）・`4074554`（#2）・`7c882f9`（#3）・本報告と索引とレビュー（§7）。

---

## 2. #1 vitest 4.1.11 → 4.1.12

### 2.1 実査

| 項目 | 事実 | 源泉 |
|---|---|---|
| `GHSA-qxg6-89mg-rqv8` | `@vitest/mocker` moderate ／ 影響 `>=2.1.0-beta.7 <4.1.12` ／ 修正 `>=4.1.12`（Code injection via unauthenticated manual mock registration） | npm の監査 API（`pnpm audit --json` の `vulnerable_versions` ・`patched_versions`） |
| `GHSA-xp26-3454-mjgp` | `@vitest/mocker` moderate ／ 影響 `>=4.1.11 <4.1.12` ／ 修正 `>=4.1.12`（Windows backslash traversal bypasses the redirect allowlist fix） | 同上 |
| 今の版 | `web/package.json` は `"vitest": "^4.1.11"`（**直接依存は vitest だけ**。`@vitest/*` はすべて間接）。lockfile は vitest と `@vitest/{expect,mocker,pretty-format,runner,snapshot,spy,utils}` がすべて 4.1.11 | `web/package.json:64` ・`web/pnpm-lock.yaml` |
| 上げる版 | npm registry の dist-tag `V4` ＝ **4.1.12**（2026-10-15T14:51Z 公開）。4 系の最新。`latest` は 5.0.5（メジャー＝上げない） | `https://registry.npmjs.org/vitest` |

> **★一次情報の限界**：GitHub の勧告のページ（`github.com/advisories/…`）・OSV（`api.osv.dev`）はクラウドのプロキシで 403 だった。⇒ 影響と修正の版は npm の監査 API の値である（`pnpm audit` が表示する "More info" は同じ GHSA を指す）。

### 2.2 上げ方と差分

```
cd web && pnpm update vitest@4.1.12
```

```
devDependencies:
- vitest 4.1.11
+ vitest 4.1.12 (5.0.5 is available)

Done in 2.3s using pnpm v10.34.8
EXIT=0
```

- **範囲は変えた**：`"vitest": "^4.1.11"` → `"^4.1.12"`（`E-845` のとおり `pnpm update <pkg>@<版>` が書き換えた。Plan で受け入れを示した。下限が修正版になる）。
- lockfile の差分（`web/pnpm-lock.yaml` 47 行足し ・52 行消し＝`git show --numstat 1aac1ac`）は次だけ：
  - `vitest` と `@vitest/{expect,mocker,pretty-format,runner,snapshot,spy,utils}` の 8 個が 4.1.11 → 4.1.12（resolution の integrity も）。
  - vitest 4.1.12 の `peerDependencies` の記載（`@vitest/browser-*` ・`@vitest/coverage-*` ・`@vitest/ui` の版。上流の manifest のとおり。入れてはいない）。
  - **`@types/estree@1.0.9` が lockfile から消えた**：vitest の間接依存 `estree-walker@3.0.3` が 1.0.9 を引いていたのが、既に lockfile に在った **1.0.10** へ寄った（重複の解消）。**型だけのパッケージで、新しい版を足したものではない**。vitest の解決に伴う間接の依存の動きである。
  - それ以外のパッケージは動いていない。

### 2.3 `pnpm audit` の前と後

| GHSA | パッケージ | 重さ | 前（4.1.11） | 後（4.1.12） |
|---|---|---|---|---|
| `GHSA-qxg6-89mg-rqv8` | @vitest/mocker | moderate | 出る | **消えた** |
| `GHSA-xp26-3454-mjgp` | @vitest/mocker | moderate | 出る | **消えた** |
| `GHSA-wrjc-x8rr-h8h6` | react-router | moderate | 出る（容認） | 出る（容認） |
| `GHSA-337j-9hxr-rhxg` | react-router | moderate | 出る（容認） | 出る（容認） |
| `GHSA-rj75-hqrm-r3gf` | postcss-selector-parser | moderate | 出る（容認） | 出る（容認） |
| 計 | | | **5 vulnerabilities found ／ Severity: 5 moderate** | **3 vulnerabilities found ／ Severity: 3 moderate** |

後の `pnpm audit` の末尾（逐語）：

```
3 vulnerabilities found
Severity: 3 moderate
```

### 2.4 Vitest の件数（前と同じ）

| | Test Files | Tests | 版 |
|---|---|---|---|
| 前（`make test-web`・4.1.11） | 281 passed (281) | 3818 passed (3818) | — |
| 後（`make test-web`・4.1.12） | 281 passed (281) | 3818 passed (3818) | ` RUN  v4.1.12 /home/user/combomgr/web` |

---

## 3. #2 Actions を SHA で固定

### 3.1 実査：`uses:` の全数とワークフローの権限

| ワークフロー | 権限（最上位 ／ ジョブ） | 外部の `uses:`（行数） |
|---|---|---|
| `release.yml` | 最上位 `contents: read` ／ **`release` ジョブ＝`contents: write` ・`id-token: write` ・`attestations: write`** ／ `vuln-gate` ジョブ＝`contents: read`（`uses: ./.github/workflows/security-vuln.yml`＝ローカルの再利用。対象外） | checkout@v7 ・setup-go@v7 ・pnpm/action-setup@v6 ・setup-node@v7 ・anchore/sbom-action@v0 ・attest@v4 ×2（7） |
| `nightly-crossbuild.yml` | 最上位 `contents: read` ／ 判定ジョブ `actions: read` | checkout ×2 ・setup-go ×2 ・pnpm ×2 ・setup-node ×2 ・upload-artifact@v7 ×2 ・cache@v6 ×1（11） |
| `pr-checks.yml` | `contents: read`（最上位 ・ジョブ） | checkout ×4 ・setup-go ×3 ・cache/restore@v6 ×2 ・cache@v6 ×1 ・pnpm ×1 ・setup-node ×1（12） |
| `security-vuln.yml` | `contents: read` | checkout ・setup-go ・pnpm ・setup-node（4） |
| `secret-scan.yml` | `contents: read` | checkout（1） |
| 計 | | **35 行**（着手時はすべて**タグ**参照。ブランチ参照 ・SHA 参照は 0） |

### 3.2 固定した先（各タグが 2026-11-02 に指していた commit）

`git ls-remote https://github.com/<owner>/<repo> refs/tags/<tag> refs/tags/<tag>^{}` で実査（注釈付きタグは `^{}` で剥がした commit を書いた）：

| Action（元の参照） | 固定した SHA | コメント | `ls-remote` の根拠 |
|---|---|---|---|
| actions/checkout@v7 | `3d3c42e5aac5ba805825da76410c181273ba90b1` | `# v7.0.1` | `refs/tags/v7` と `refs/tags/v7.0.1` が同じ |
| actions/setup-go@v7 | `b7ad1dad31e06c5925ef5d2fc7ad053ef454303e` | `# v7.0.0` | `v7` と `v7.0.0` が同じ |
| actions/setup-node@v7 | `949feb2413d6458794dcd2491c4babbbce0c15c1` | `# v7.1.0` | `v7` と `v7.1.0` が同じ |
| pnpm/action-setup@v6 | `0977fd99725f1db4007ccb2928dbb4e90d06cc86` | `# v6.0.10` | `refs/tags/v6^{}` と `v6.0.10^{}` が同じ（注釈付き） |
| actions/upload-artifact@v7 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | `# v7.0.2` | `v7` と `v7.0.2` が同じ |
| actions/cache@v6 ・actions/cache/restore@v6 | `55cc8345863c7cc4c66a329aec7e433d2d1c52a9` | `# v6.1.0` | `v6` と `v6.1.0` が同じ |
| actions/attest@v4 | `1e69f48acb82d1966a394da916b4c1698aa569d6` | `# v4.2.2` | `v4` と `v4.2.2` が同じ |
| anchore/sbom-action@v0 | `e22c389904149dbc22b58101806040fa8d37a610` | `# v0.24.0` | `v0` ・`latest` ・`v0.24.0` が同じ |

- **★浮いたタグが最新の版を指していないもの 2 つ**（事実として記録。**本束は挙動を変えないため、タグが今指す commit で固定した**）：`pnpm/action-setup` の `v6` は v6.1.0 が出ているのに **v6.0.10** を指す ／ `anchore/sbom-action` の `v0` は v0.24.3 が出ているのに **v0.24.0** を指す。
- **最新メジャーの実査**（`actions-pinned-to-node20` の教訓）：8 つとも、今のメジャー（checkout v7 ・setup-go v7 ・setup-node v7 ・pnpm v6 ・upload-artifact v7 ・cache v6 ・attest v4 ・sbom-action v0）が `ls-remote` の最大のメジャーのタグだった。
- **★一次情報の限界**：`git ls-remote` が返すのは参照と object の ID である。GitHub の API ・ページ（commit の object の種類を確かめる手段）はプロキシで 403 だった。注釈付きタグは `^{}` で剥がしたので commit である。軽量タグ（`^{}` の行が無いもの）は参照が直接その object を指す＝通常は commit〔推測：tree ・blob を指すタグはリリースの運用では使われない〕。⇒ **PR の CI で各 Action が取得できることが最終の確かめ**になる（§3.4）。

### 3.3 形の検査（使い捨て・コミットしない）と破壊確認

スクラッチパッドの Python（`yaml.safe_load` で読めること ・ローカル `./` 以外の `uses:` が `owner/repo@<40 桁の 16 進>` ＋ `# vX.Y.Z` の形であること）。新しい道具は入れていない（PyYAML 6.0.1 は環境に在ったもの）。

```
python3 -I check-uses-pinned.py /home/user/combomgr
```

```
YAML OK  /home/user/combomgr/.github/workflows/nightly-crossbuild.yml
YAML OK  /home/user/combomgr/.github/workflows/pr-checks.yml
YAML OK  /home/user/combomgr/.github/workflows/release.yml
YAML OK  /home/user/combomgr/.github/workflows/secret-scan.yml
YAML OK  /home/user/combomgr/.github/workflows/security-vuln.yml
external uses: 35  violations: 0
EXIT=0
```

**破壊確認**：ワークフローをスクラッチパッドへ写し、`release.yml` の `actions/attest` をタグ `@v4` へ戻した（リポジトリの作業ツリーは触っていない）：

```
YAML OK  …/breakcopy/.github/workflows/nightly-crossbuild.yml
YAML OK  …/breakcopy/.github/workflows/pr-checks.yml
YAML OK  …/breakcopy/.github/workflows/release.yml
NOT PINNED …/breakcopy/.github/workflows/release.yml:435: uses: actions/attest@v4
NOT PINNED …/breakcopy/.github/workflows/release.yml:443: uses: actions/attest@v4
YAML OK  …/breakcopy/.github/workflows/secret-scan.yml
YAML OK  …/breakcopy/.github/workflows/security-vuln.yml
external uses: 35  violations: 2
EXIT=1
```

（`…` はスクラッチパッドのパス `/tmp/claude-0/-home-user-combomgr/d98ec78a-963b-507a-9e20-6e17dee82f52/scratchpad` の略）

固定した `uses:` の一覧（`grep -nE '^\s*(-\s+)?uses:' .github/workflows/*.yml` の出力・逐語）：

```
.github/workflows/nightly-crossbuild.yml:180:      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
.github/workflows/nightly-crossbuild.yml:185:      - uses: actions/setup-go@b7ad1dad31e06c5925ef5d2fc7ad053ef454303e # v7.0.0
.github/workflows/nightly-crossbuild.yml:189:      - uses: pnpm/action-setup@0977fd99725f1db4007ccb2928dbb4e90d06cc86 # v6.0.10
.github/workflows/nightly-crossbuild.yml:193:      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
.github/workflows/nightly-crossbuild.yml:260:        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
.github/workflows/nightly-crossbuild.yml:313:      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
.github/workflows/nightly-crossbuild.yml:318:      - uses: actions/setup-go@b7ad1dad31e06c5925ef5d2fc7ad053ef454303e # v7.0.0
.github/workflows/nightly-crossbuild.yml:325:        uses: actions/cache@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0
.github/workflows/nightly-crossbuild.yml:333:      - uses: pnpm/action-setup@0977fd99725f1db4007ccb2928dbb4e90d06cc86 # v6.0.10
.github/workflows/nightly-crossbuild.yml:337:      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
.github/workflows/nightly-crossbuild.yml:409:        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
.github/workflows/pr-checks.yml:147:      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
.github/workflows/pr-checks.yml:152:      - uses: actions/setup-go@b7ad1dad31e06c5925ef5d2fc7ad053ef454303e # v7.0.0
.github/workflows/pr-checks.yml:164:        uses: actions/cache/restore@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0
.github/workflows/pr-checks.yml:268:      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
.github/workflows/pr-checks.yml:273:      - uses: actions/setup-go@b7ad1dad31e06c5925ef5d2fc7ad053ef454303e # v7.0.0
.github/workflows/pr-checks.yml:281:        uses: actions/cache@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0
.github/workflows/pr-checks.yml:351:      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
.github/workflows/pr-checks.yml:356:      - uses: actions/setup-go@b7ad1dad31e06c5925ef5d2fc7ad053ef454303e # v7.0.0
.github/workflows/pr-checks.yml:363:        uses: actions/cache/restore@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0
.github/workflows/pr-checks.yml:405:      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
.github/workflows/pr-checks.yml:414:      - uses: pnpm/action-setup@0977fd99725f1db4007ccb2928dbb4e90d06cc86 # v6.0.10
.github/workflows/pr-checks.yml:421:      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
.github/workflows/release.yml:111:    uses: ./.github/workflows/security-vuln.yml
.github/workflows/release.yml:158:      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
.github/workflows/release.yml:245:      - uses: actions/setup-go@b7ad1dad31e06c5925ef5d2fc7ad053ef454303e # v7.0.0
.github/workflows/release.yml:249:      - uses: pnpm/action-setup@0977fd99725f1db4007ccb2928dbb4e90d06cc86 # v6.0.10
.github/workflows/release.yml:254:      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
.github/workflows/release.yml:374:        uses: anchore/sbom-action@e22c389904149dbc22b58101806040fa8d37a610 # v0.24.0
.github/workflows/release.yml:435:        uses: actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6 # v4.2.2
.github/workflows/release.yml:443:        uses: actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6 # v4.2.2
.github/workflows/secret-scan.yml:53:      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
.github/workflows/security-vuln.yml:76:      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
.github/workflows/security-vuln.yml:78:      - uses: actions/setup-go@b7ad1dad31e06c5925ef5d2fc7ad053ef454303e # v7.0.0
.github/workflows/security-vuln.yml:86:      - uses: pnpm/action-setup@0977fd99725f1db4007ccb2928dbb4e90d06cc86 # v6.0.10
.github/workflows/security-vuln.yml:90:      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
```

既存の検査がワークフローの Action の参照の文字列に依存していないことも確かめた（`scripts/` ・`.claude/hooks/` ・`Makefile` に `<action>@v<N>` の形の文字列は 0 件。`check-go-test-count1.sh` は workflows の `go test` の行だけを見る＝本束の後も EXIT=0）。

### 3.4 CI での確かめ（未了）

- **私的リポでは main への push の CI が走らない**。`pr-checks.yml` ・`security-vuln.yml` ・`secret-scan.yml` は**開発者が作る PR の CI** で確かめる（SHA の取得に失敗すれば `Unable to resolve action` で赤になる）。**⇒ 結果は §8 に追記する。**
- **`release.yml` はタグでしか走らない**。本束では YAML として読めることと `uses:` の形だけを確かめた（§3.3）。**次のリリースで確かめる**（`release` ジョブの checkout ・setup-* ・sbom-action ・attest が動くこと）。
- `nightly-crossbuild.yml` は schedule ／ 手動。次の定期実行か手動の実行で確かめる。

---

## 4. #3 依存の方針の古い注記

`docs/process/rules-dependency-policy.md` の「Dependabot alerts との関係」を直した（1.4.0 → **1.4.1**。バージョンのセルに 1.4.1 の由来を書いた。レビュー 低-2 ・低-3 を取り込み済み）：

- **2026-10-31 の実測**（`M53-07` 設計伝達レポート §4-3 ・§4-3a）へ：`GHSA-82fw-gwwq-j7x9` は公開リポの警告に無い（`D-1225` (3)）／ `GHSA-vfj7-8cjw-p6xm` は手元の `pnpm audit` に出ず公開リポの Dependabot に出る ／ `GHSA-rj75-hqrm-r3gf` は `pnpm audit` に出て公開リポの 9 件には無い＝「`pnpm audit` にだけ」は今も成り立つ（本日 2026-11-02 の §2.3 でも出ている）。旧記述のうち 82fw ・vfj7 の部分が失効したことを〔〕で残した。
- 一般形 1 行（`E-844`）：「**npm の監査 API と GitHub の勧告 DB は 1 対 1 ではない。`pnpm audit` に出ないことを勧告が消えたと読まない。**」
- **★本日の手元の実測も同じ**：`app-build-supplychain-check.sh` の「一覧に在るが出ていない: GHSA-vfj7-8cjw-p6xm」（§5.3）。除外の一覧の行は触っていない（開発者の判断待ち）。
- 公開リポの Dependabot の画面は本束では見ていない（MCP ・GitHub の API は使えない）。⇒ 記述は `M53-07` の実測（2026-10-31）を写したもので、本日の再確認ではない。

---

## 5. テスト（段 (ii)）

### 5.1 前処理

```
cd web && pnpm install --frozen-lockfile
```

```
install EXIT=0
```

### 5.2 段 (ii) の全数

```
go test -count=1 ./... > go.txt 2>&1; echo "go EXIT=$?"
```

```
go EXIT=0
```

（`ok` の行 72。`FAIL` の行 0。末尾＝`ok  	github.com/plexiblinp/tacpendium/internal/testutil/dbtest	0.602s`）

```
make test-go-debug > go-debug.txt 2>&1; echo "go-debug EXIT=$?"
```

```
go-debug EXIT=0
```

（`go test -count=1 -tags=debug ./...`。`ok` の行 73。`FAIL` の行 0）

```
make test-web > web.txt 2>&1; echo "web EXIT=$?"
```

```
web EXIT=0
 Test Files  281 passed (281)
      Tests  3818 passed (3818)
   Duration  125.77s (transform 12.27s, setup 15.09s, import 74.95s, tests 109.13s, environment 133.38s)
```

```
make e2e > e2e.txt 2>&1; echo "e2e EXIT=$?"
```

```
e2e EXIT=0
  500 passed (10.1m)
E2E ports: free (47390 5273 48390 49390)
```

### 5.3 `app-build-supplychain-check.sh`（前と後）

| 節 | 前（`15d52a5`） | 後（`7c882f9`） |
|---|---|---|
| 1. `go mod verify` | OK | `OK: all modules verified` |
| 2. govulncheck | **実行エラー**（`vuln.go.dev` が `Forbidden`＝クラウドのプロキシ） | 同じ（実行エラー）。**⇒ Go の側は PR の CI の `security-vuln` で見る** |
| 3. pnpm audit | 除外の一覧に無いもの: critical=0 high=0 **moderate=2** low=0（qxg6 ・xp26） | 除外の一覧に無いもの: critical=0 high=0 **moderate=0** low=0 |
| 4. 除外の一覧 | 除外した 3（337j ・rj75 ・wrjc）・一覧に在るが出ていない 1（vfj7） | 同じ |
| 総合判定 | CAUTION | **CAUTION**（govulncheck のスキップによる。npm の側の指摘は 0） |

後の出力（逐語・節 3〜）：

```
=== 3. フロント依存 既知脆弱性 (pnpm audit) ===
  検出した ID:
    - GHSA-337j-9hxr-rhxg [moderate] react-router → 除外の一覧で容認
    - GHSA-rj75-hqrm-r3gf [moderate] postcss-selector-parser → 除外の一覧で容認
    - GHSA-wrjc-x8rr-h8h6 [moderate] react-router → 除外の一覧で容認
  除外の一覧に無いもの: critical=0 high=0 moderate=0 low=0
  詳細は: (cd web && pnpm audit) / 個別調査は pnpm why <pkg>

=== 4. 除外の一覧 (scripts/vuln-exclusions.tsv) ===
  除外した: GHSA-337j-9hxr-rhxg (npm)
  除外した: GHSA-rj75-hqrm-r3gf (npm)
  一覧に在るが出ていない: GHSA-vfj7-8cjw-p6xm (npm) → 直った ・依存が外れた可能性。一覧の行を見直す
  除外した: GHSA-wrjc-x8rr-h8h6 (npm)

=== 総合判定 ===
CAUTION
```

### 5.4 常設の検査（`rules-machine-checks.md` の表の全数。リリース系 5 本を除く 21 本）

`check-artifact-integrity.sh` を最初に回した：

```
scripts/check-artifact-integrity.sh EXIT=0
scripts/check-browser-storage-keys.sh EXIT=0
scripts/check-change-number-sync.sh EXIT=0
scripts/check-code-doc-refs.sh EXIT=0
scripts/check-completion-report-md-emphasis.sh EXIT=0
scripts/check-derived-docs.sh EXIT=0
scripts/check-doc-inventory.sh EXIT=0
scripts/check-doc-refs.sh EXIT=0
scripts/check-enum-sync.sh EXIT=0
scripts/check-followup-backlog.sh EXIT=0
scripts/check-go-test-count1.sh EXIT=0
scripts/check-import-order.sh EXIT=0
scripts/check-instruction-format.sh EXIT=0
scripts/check-md-emphasis.sh EXIT=0
scripts/check-migration-license.sh EXIT=0
scripts/check-playbook-index.sh EXIT=0
scripts/check-progress-log-index.sh EXIT=0
scripts/check-public-snapshot.sh EXIT=0
scripts/check-stop-discipline.sh EXIT=0
scripts/check-third-party-attribution.sh EXIT=0
scripts/check-ui-japanese-literals.sh EXIT=0
```

完了報告を入力に取る検査は、本報告 ・索引 ・レビューを書いた後にもう一度回した（§7）。

---

## 6. `git diff --stat`（起点 `15d52a5` から）

本報告 ・索引 ・レビューを含めた後の値（`git diff --cached --stat 15d52a5`。§7 の取り込みの後）：

```
 .github/workflows/nightly-crossbuild.yml           |  22 +-
 .github/workflows/pr-checks.yml                    |  24 +-
 .github/workflows/release.yml                      |  14 +-
 .github/workflows/secret-scan.yml                  |   2 +-
 .github/workflows/security-vuln.yml                |   8 +-
 docs/process/rules-dependency-policy.md            |   6 +-
 ...-improvement-lane-bundle-5-completion-report.md | 381 +++++++++++++++++++++
 .../20261102-improvement-lane-bundle-5-review.md   | 166 +++++++++
 docs/progress/progress-log.md                      |   6 +
 web/package.json                                   |   2 +-
 web/pnpm-lock.yaml                                 |  99 +++---
 11 files changed, 640 insertions(+), 90 deletions(-)
```

（完了報告の行数は §6 ・§7 を埋める前の値。）禁止のパスは 0 行：

```
git diff --cached --stat 15d52a5 -- docs/process/parallel-board.md docs/handover/followup-backlog.md docs/design web/src internal go.mod scripts/vuln-exclusions.tsv
```

```
（出力なし）
```

---

## 7. レビューと最終の状態

独立したレビュー（fresh サブエージェント・fork ではない）を 1 回通した＝`docs/progress/20261102-improvement-lane-bundle-5-review.md`。**高 0 ・中 1 ・低 4。すべて採用**（「高」の不採用は 0 件＝開発者への確認は不要）。

| ID | 内容 | 取り込み |
|---|---|---|
| 中-1 | progress-log の索引が無い（`check-progress-log-index.sh` が赤）・§6 ・§7 が空 | 索引の項を足し、検査を回し直し、§6 ・§7 を埋めた |
| 低-1 | lockfile の行数が 48 ／ 53 と書いていた | 47 ／ 52 へ（§2.2） |
| 低-2 | rj75 の「`pnpm audit` にだけ」は今も成り立つのに、まとめて失効と書いた | `rules-dependency-policy.md` を直し、失効を 82fw ・vfj7 に絞った（§4） |
| 低-3 | 2 つの引用が 1 段落に繋がる | 間に `>` の行 |
| 低-4 | `release.yml` 冒頭の出典のコメント「最新 v0.24.2」が固定の `# v0.24.0` と並ぶ（既存・範囲外） | `release.yml` は触らず、§9 の原稿に足した |

**取り込みの後の常設の検査**（21 本・`check-artifact-integrity.sh` を最初に）：

```
scripts/check-artifact-integrity.sh EXIT=0
scripts/check-browser-storage-keys.sh EXIT=0
scripts/check-change-number-sync.sh EXIT=0
scripts/check-code-doc-refs.sh EXIT=0
scripts/check-completion-report-md-emphasis.sh EXIT=0
scripts/check-derived-docs.sh EXIT=0
scripts/check-doc-inventory.sh EXIT=0
scripts/check-doc-refs.sh EXIT=0
scripts/check-enum-sync.sh EXIT=0
scripts/check-followup-backlog.sh EXIT=0
scripts/check-go-test-count1.sh EXIT=0
scripts/check-import-order.sh EXIT=0
scripts/check-instruction-format.sh EXIT=0
scripts/check-md-emphasis.sh EXIT=0
scripts/check-migration-license.sh EXIT=0
scripts/check-playbook-index.sh EXIT=0
scripts/check-progress-log-index.sh EXIT=0
scripts/check-public-snapshot.sh EXIT=0
scripts/check-stop-discipline.sh EXIT=0
scripts/check-third-party-attribution.sh EXIT=0
scripts/check-ui-japanese-literals.sh EXIT=0
```

`check-progress-log-index.sh` の末尾＝`OK  検査した 216 件すべてが progress-log に現れる(ALLOW 除外 22 件)`。**取り込みで変えたのは文書だけ**（`docs/`）＝段 (ii) の Go ・Vitest ・E2E の記録（§5.2）は取り込みの前のもので差し替えは要らない（ソース ・設定 ・lockfile は取り込みで動いていない）。

---

## 8. PR の CI（開発者が PR を作った後に追記）

**2026-11-02 ・開発者が確認：PR の CI はすべて緑**（ブランチ `claude/improvement-lane-bundle-5`・`4913fe7`）。

- `pr-checks` ・`security-vuln` ・`secret-scan` が緑＝**固定した SHA（checkout ・setup-go ・setup-node ・pnpm/action-setup ・cache ・cache/restore）はすべて取得できた**（取得できなければ `Unable to resolve action` で赤になる）。
- `security-vuln` が緑＝Go の側（クラウドでは govulncheck が `Forbidden` で回せなかった＝§5.3）も CI で通った。
- **未確認のまま残るもの**：`release.yml`（非公開の開発リポでは `workflow_dispatch` を含め job が走らない＝次のリリースで確かめる。対象＝`anchore/sbom-action` ・`actions/attest` の固定を含む）／ `nightly-crossbuild.yml`（`upload-artifact` の固定を含む。次の定期実行か手動の実行で確かめる）。
- PR の番号 ・各ジョブの判定の細部（CAUTION ／ SAFE 等）は本報告では見ていない（開発者の口頭の報告による）。

---

## 9. 申し送り（followup の原稿。設計卓が畳む）

| ID（案） | 発生元 | 内容 | 再開の条件 | 記録日 ・状態 |
|---|---|---|---|---|
| `vitest-mocker-ghsa-qxg6-xp26` | 本束 #1 | **閉じる候補**：vitest 4.1.12 で `pnpm audit` から 2 件が消えた（§2.3）。公開リポの Dependabot の警告は、公開リポへ同期した後に自動で閉じるはず〔推測〕 | 公開リポへの次の同期で Dependabot の警告が閉じたことを見る | 2026-11-02 ・閉じる候補 |
| `security-actions-sha-pin-and-sbom-scan` | 本束 #2 | **SHA 固定の部分は済み**（35 行）。残り＝ワークフローの静的検査（zizmor 等）・SBOM の走査（grype ・osv-scanner）＝新しい道具（`AGENTS.md` §6 の提案）。本行は残す | 開発者が §6 の提案を受けたとき | 2026-11-02 ・一部済み |
| `actions-sha-pin-maintenance`（新規の候補） | 本束 #2 | **固定した SHA は自動では進まない**。Dependabot の `github-actions` の生態系の設定（`.github/dependabot.yml`）は本リポに無い。⇒ 上流の修正（例＝`pnpm/action-setup` v6.1.0 ・`anchore/sbom-action` v0.24.3 は既に出ている）を取り込む手順が要る：(a) Dependabot の設定を足す（私的リポでの運用は開発者の判断）か、(b) フェーズ境界の見直しで `git ls-remote` を回して付け替える。**付け替えの手順**＝`git ls-remote https://github.com/<owner>/<repo> refs/tags/<tag> refs/tags/<tag>^{}`（注釈付きは `^{}` の値）→ `uses:` の SHA とコメントを同時に直す。**`release.yml` 冒頭の出典のコメント（`:24` ・`:41-42`「最新 v0.24.2 / メジャータグは v0」）も付け替えの対象**（本束は `uses:` の行だけを変えたため、固定の `# v0.24.0` と冒頭の「最新 v0.24.2」が同じファイルに並ぶ。レビュー 低-4） | 開発者が (a) ・(b) を選んだとき | 2026-11-02 ・新規 |
| `actions-sha-pin-check-script`（新規の候補） | 本束 #2 | 本束の形の検査（§3.3）は使い捨て。常設にするなら `scripts/check-*.sh` ＋ `rules-machine-checks.md` の表への登録が要る（新しい道具ではない）。タグ参照へ戻す PR を止める手段は今は無い | 設計卓が改善レーンへ割り付けたとき | 2026-11-02 ・新規 |
| `rules-dependency-policy-dependabot-note-stale` | 本束 #3 | **閉じる候補**：注記を 2026-10-31 の実測へ直した（1.4.1） | — | 2026-11-02 ・閉じる候補 |

---

*以上。配置 `docs/progress/20261102-improvement-lane-bundle-5-completion-report.md`。*
