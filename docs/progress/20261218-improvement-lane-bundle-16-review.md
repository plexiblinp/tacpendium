# 改善レーン 束 16 レビュー報告書

| 項目 | 内容 |
|------|------|
| 対象 | `git diff 271683e..13fd316`（束 16 の 3 コミット） |
| レビュー担当 | `tacpendium-reviewer`（新しい文脈・読み取り専用）・2026-12-19 |
| 完了報告 | [20261218-improvement-lane-bundle-16-completion-report.md](20261218-improvement-lane-bundle-16-completion-report.md)（取り込みは同 §8.1） |

> 以下はレビュー担当が返した本文を、そのまま書き写したもの（見出しの段だけを本書の型へ合わせた）。

## 総評

#1〜#4 は投入プロンプトの契約と開発者が承認した計画の範囲に収まっている。禁止領域への変更は 0 行。lock は override と版の意図どおりに解決している。e2e の置き換えで expect やテストの意図は変わっておらず、どの呼び出しでも GET の本数は増えていない。指摘＝高 1 ・中 1 ・低 5。範囲 `271683e..13fd316` には完了報告 ・progress-log の追記が無く、報告の `EXIT=` は確かめられなかった（制約事項）。

## 設計準拠性レビュー結果

- ◎ #1 依存の版（承認した 3 件のみ）: `web/package.json:63` vite `^6.4.6`、`:68` ws の override、`:71` semver の override。lock は vite 6.4.6 ・ws 8.23.4 ・semver 6.3.2。semver 7.8.6（make-dir が引く）はセレクタ `>=6.0.0 <6.3.2` に当たらない。`@babel/core` 7.29.7 と `@babel/helper-compilation-targets` 7.29.7 の要求 `^6.3.1` の中に収まる。react-router と `scripts/vuln-exclusions.tsv` は差分 0。
- ○ #1 台帳: #7 の追加と版 1.6.0 はよい。#3 に失効した記述が残る（高-1 ・中-1）。
- ◎ #2: ALLOW から VAL-PC01〜06 の 6 行だけを削除。削除後も検査は EXIT=0（ALLOW 8 件）。
- ◎ #3: 対象のヘルパと `characterIdByCode` はすべて置き換えか撤去済み（参照の残り 0）。GET の本数はすべての呼び出しで不変（m17-02 は 1→1、m24-01 A/B は 2→2、m43 ・m55 は 2→2、他は 1→1）。旧 `charId` ・`character` ・`characterName` は `res.ok()` と「見つからない」を確かめておらず、新しいヘルパの方が検出が強い。
- ○ #4（`internal/api/debug/users.go:19-22`）: コメントだけ。本番の DELETE（`internal/api/user/routes.go:17`）・拒否 3 種（`internal/service/user/delete.go:24-30`）・スナップショット（`:160-165`）・子の明示的な削除（`:189-212`）・users を参照する外部キー 3 本が CASCADE（`migrations/000001:84,93` ・`000018:20`）は事実と合う。細部は低-1 ・低-2。
- ◎ 禁止領域: `docs/design` ・`followup-backlog.md` ・`parallel-board.md` ・`migrations` ・`character_data` ・`.github` ・`.claude` ・`go.mod`/`go.sum` ・`vuln-exclusions.tsv` は差分 0 行。
- ◎ E-225: 新規ファイル無し（22 本すべて M）。

## 設計準拠性以外の指摘事項（情報・範囲外）

- spec の中で `/api/games/1/characters` を自前に引く箇所が残る。1 キャラだけで `characterIdOf` ／ `characterOf` に置き換えられるもの＝`web/e2e/character-default.spec.ts:49`（dhalsim）・`m14-03b-custom-states-realdata.spec.ts:24`（ingrid）・`m14-03d-manon-seed.spec.ts:27`（manon）。一覧全体を使うので対象外＝`m14-03e:31` ・`m12-05:24` ・`m51-02a-editors-en:42` ・`m45-02:62` ・`m53-02:40`。support の `interference-probe.ts:65` ・`characters.ts:14` は汎用の code 引きではない。
- `scripts/check-code-doc-refs.sh:103-104` の VAL-C26 ・C27 の ALLOW 行も「足したらこの行を消す」だが、DES-006 には既に在る（`CHANGE-322`）。
- `web/src/lib/api-error-message.ts:187` の「Vite 6.4.5 の proxy の誤りの処理」は過去の実測の記録で、6.4.6 では確かめていない（低-5）。

## 推奨修正（優先度別）

- **高-1** `docs/process/dependency-pin-ops.md:57`（台帳 #3 ws）の解除条件の例が「jsdom の要求が `>=8.21.0` 以上になる」のまま。下限を 8.23.0 に上げたので、この例どおりに外すと GHSA-37g9-w4hg-h9qr（high）が戻る。`>=8.23.0` に直すこと。
- **中-1** 同じ行の理由の列が旧勧告 2 件（96hv ・58qx）だけ。#7 と同じ形で GHSA-37g9（high ・`<8.23.0`）を足すこと。状態の列の日付も更新。
- **低-1** `users.go:20` の「既定のプリセットを持つ人」は不正確。実際は「config.toml の既定のプリセットがその人のカスタムプリセットを指す」（`delete.go:28-30`）。
- **低-2** `users.go:21` は外部キーの子については正しいが、本番の経路が行う recipe_cache のキーの掃除（`delete.go:193` の `DeletePresetCache`）を debug の経路は行わない。1 句書くと誤読されにくい。`:21`〜`:22` の間に句読点が無い。
- **低-3** m24-01 A/B は `characterIdOf` と `characterOf` を続けて呼び GET 2 本（着手前と同じ）。`characterOf` 1 回にまとめれば 1 本。m43 ・m55 の ryu ・ken も `characterIdsOf` なら 1 本。任意。
- **低-4** 台帳 #7 の引く者に `@babel/helper-compilation-targets` 7.29.7（要求 `^6.3.1`）が抜けている。ws の置き換え先 `>=8.23.0` は上限が無く、ws 9 が出ると jsdom の要求 `^8.18.0` を外れるメジャーへ解決しうる（#3 ・#4 の既存の形を継いだもの。`^8.23.0` にする選択肢は開発者の承認が要る範囲）。
- **低-5** `api-error-message.ts:187` の「Vite 6.4.5」は実測の記録として残してよい。任意。
- **不明** 台帳 #7 の「`@babel/core` 8 系〔semver 7 を引く〕」は一次情報を確かめていない。

## 良かった点

- semver の置き換え先を `^6.3.2` にして 7 系への解決を防ぎ、理由を台帳に書いた。
- m17-02 の「一覧を 1 本取って複数を引く」形を `characterIdsOf` の 1 回にして、要求の本数を保った。
- 旧ヘルパが確かめていなかった `res.ok()` と「見つからない」を検出できるようになった。
- `characterIdByCode` は呼び手を付け替えてから撤去する順を守った。

## 制約事項

- コード上で判定できる範囲だけを見た。`make e2e` ・vitest の全数 ・`go test` ・`pnpm audit` ・`app-build-supplychain-check.sh` は回していない（報告の数字は確かめていない）。
- 自分で回したもの（作業ツリーは前後とも `git status --porcelain` 0 行、HEAD `13fd316`）: `check-artifact-integrity.sh` EXIT=0 ／ `check-code-doc-refs.sh` EXIT=0 ／ `check-import-order.sh` EXIT=0 ／ `pnpm typecheck:e2e` EXIT=0 ／ `pnpm lint` EXIT=0。
