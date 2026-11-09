# 改善レーン: secret scan の配布物の取得に間隔つきの再試行を足す（2026-11-08）

- **裁定**: 設計卓 `D-1295`
- **ブランチ**: `claude/clever-bardeen-en9fhs`（開始時の `git branch --show-current` がこのブランチを返したため、新しいブランチは作っていない＝switch は打っていない）

## 1. 背景

PR の `Security - secrets / secret scan (betterleaks)` が「Download betterleaks (pinned version + checksum)」の段で落ちていた。`curl -fsSL --retry 3` は GitHub の Releases の配布物から HTTP 504 を受け、再試行を数秒（1 → 2 → 4 秒の間隔）で使い切って exit 22 になる。走査の段には届いていない。

## 2. 変えたこと

`.github/workflows/secret-scan.yml` で配布物を取る curl 2 本（アーカイブと `checksums.txt`）に、同じ再試行の引数を bash の配列 `CURL_RETRY` として渡すようにした。

```
--retry 10 --retry-delay 15 --retry-all-errors --retry-max-time 180 --connect-timeout 30 --max-time 60
```

- `--retry 10 --retry-delay 15 --retry-all-errors --connect-timeout 30` は指示の例のとおり。
- 足した 2 つ（`--max-time 60` ・`--retry-max-time 180`）は、job の `timeout-minutes: 10` に収めるための上限である。指示の例だけでは、試行ごとの転送時間に上限が無い。接続が詰まると 1 本あたり「11 回 × 30 秒 ＋ 10 回 × 15 秒 ＝ 480 秒」を超えうる。2 本で 10 分を超えてしまう。
- 推測: 「再試行の回数と間隔」の範囲内と判断した。どちらも再試行と時間の上限であり、版・チェックサム・照合には触れない。

### 2.1 時間の見積もり（job の timeout-minutes: 10 の内か）

| 場合 | 1 本あたり | 2 本 |
|---|---|---|
| 504 がすぐ返る（今回の症状） | 約 15 秒 × 10 ＋ 応答時間 ≒ 150〜180 秒 | 約 5〜6 分 |
| 最悪（再試行の開始が 180 秒まで ＋ 最後の試行 60 秒） | 約 240 秒 | 約 8 分 |

checkout と走査は過去の run でどちらも数十秒程度のため、10 分の内に収まる。

### 2.2 通る見込み（参考）

背景の観測（10 秒おきに試すと 6 回に 1 回ほど通る）が独立だと仮定すると、1 本が 11 回とも落ちる確率は (5/6)^11 ≒ 13% になる。2 本とも通る確率は約 75%。旧形（4 回を数秒で打つ）より大きく改善するが、確実に通るわけではない。障害が続く間は、再実行が要ることもある。

## 3. 変えていないこと

- `BETTERLEAKS_VERSION` ・`BETTERLEAKS_SHA256` ・ファイル冒頭の注記（AGENTS.md §10 ＝版とチェックサムで固定する形）。
- 2 段の照合（公式の `checksums.txt` と、本ファイルに固定した SHA-256）と、照合の後に展開する順序。
- `timeout-minutes` ・新しい道具 ・新しい依存。

## 4. 他の段の棚卸し（`.github/workflows/` の curl ・wget）

```
$ grep -rnE '\b(curl|wget)\b' .github/workflows/
.github/workflows/secret-scan.yml:10:# ★★取得は版 ＋ チェックサムで固定する(AGENTS.md §10 ＝ `curl … | sh` の形にしない)。
.github/workflows/secret-scan.yml:20:#       別のネットワークの手元で `curl -fsSL <BASE>/checksums.txt` を取る。2 つが一致したときだけ固定する。
.github/workflows/secret-scan.yml:67:          curl -fsSL "${CURL_RETRY[@]}" -o "$ARCHIVE" "$BASE/$ARCHIVE"
.github/workflows/secret-scan.yml:68:          curl -fsSL "${CURL_RETRY[@]}" -o checksums.txt "$BASE/checksums.txt"
```

10 行目と 20 行目はコメントである。外の配布物を curl ・wget で取っている段は、今回直した 2 本のほかには無い。

## 5. 確かめたこと

- YAML として読める: `python3 -c 'import yaml; yaml.safe_load(open(".github/workflows/secret-scan.yml"))'` が成功した。`timeout-minutes` は 10 のまま読める。
- 段の `run:` を取り出して `bash -n` に通し、構文が正しいことを確かめた。
- 引数の組み合わせが curl 8.5.0（ubuntu-24.04 の runner と同じ版の系列）で受け付けられる: 手元で届かない URL へ打つと、再試行してから exit 22 になった。
- ★CI 上での実際の取得はまだ確かめていない（push 後の PR の run で確かめる）。

## 6. 残課題

なし。障害が長く続いて 2.2 の見込みでも落ちる頻度が高いなら、配布物を actions のキャッシュへ置く案がある。ただしこれは別の手番で設計卓が判断する。
