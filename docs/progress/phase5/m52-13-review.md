# M52-13 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M52-13-split-service-config-update.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-13-review-checklist.md` v1.0.0 |
| 対象コミット | 段 0 `4418cf5` ／ 段 1 `586978c` ／ 完了報告 `f5a81cc` ・`c3841f6`（着手基点 `010d439`） |
| レビュー担当 | 品質レビュー担当 Claude / 2026-11-04 |

## 総評

最重要ゲートの 4 点（golden を変える前の実装で作り段 1 の後も差 0 ／ 呼ぶ順の入れ替えで赤 ／ 識別子の多重集合の差 0 ／ 公開の関数が不変）を、報告を読むだけでなく自分で回して確かめた。4 点とも成り立っている。分割は機械的で、基点のコードと 1 行ずつ比べても、出力 ・評価の順 ・誤りの文言 ・誤りのときの返り値 ・ログは変わっていない。golden は返り値 ・書き戻しのバイト ・`.tmp` の残り ・メモリ上の設定 ・呼ぶ順 ・再計算の時点のファイル ・ログまで凍結していて、安全網として厚い。重大（§6）は 0 件。指摘は、常設の golden の行の原稿に関わる中 1 件と、低 3 件である。

## 設計準拠性レビュー結果

### 自分で回して確かめたこと（読み取りとテストの実行だけ。ツリーは書き換えていない。作業は scratchpad の `git archive` の展開先で行った）

| # | 確かめたこと | 結果 |
|---|---|---|
| G1 | 段 0 のツリー（`4418cf5`）の `service.go` が基点 `010d439` と同じか | `diff` 差 0 |
| G1 | 段 0 のツリーで `TACPENDIUM_UPDATE_GOLDEN=1` を付けて golden を作り直し、コミット済みの `update_golden.json` と比べる | `cmp` 一致。⇒ **期待値は変える前の実装の出力そのものである** |
| G1 | 段 1 のコミットが触ったファイル | `git diff --stat 4418cf5 586978c` は `internal/service/config/service.go` の 1 本だけ。golden と testdata を触ったコミットは `4418cf5` だけ（`git log 010d439..HEAD -- <testdata> <test>`） |
| G1 | 今の HEAD で `go test -count=1 ./internal/service/config/` を 3 回 | 3 回とも `ok` |
| G2 | 報告の T1〜T4 に加えて、自分で 3 通りの入れ替えを試した | W1（再計算をメモリ上の更新の前へ）→ 赤 1 ケース ／ W2（実在検査を値域の検査の前へ）→ 赤 `overlap-every-stage` ／ W3（`presetSwitched` をメモリ上の更新の後で求める）→ 赤 5 ケース。素通りは無かった。戻した後に緑 |
| G3 | `service.go` の中の識別子（CHANGE ・D ・E ・M ・VAL ・SM ・DES ・SUPP ・CO ・§）の多重集合を基点と比べる | 差 0 |
| G3 | `bash scripts/check-code-doc-refs.sh` | EXIT=0 |
| G4 | 段 0 のツリーと今の `go doc -all ./internal/service/config` の差 | EXIT=0（差 0） |
| — | gocyclo v0.6.0（基点 → 今） | `Update` 33 → 7。分けた先は `applyUpdateRequest` 17 ・`collectUpdateIssues` 9 ・`updateRequiresRestart` 3 ・`persistUpdate` 2。報告 §5.5 と一致 |
| — | 関数のカバレッジ | 5 本とも 100.0%、パッケージ 98.5%。報告と一致 |
| — | `git diff --stat 010d439`（`E-225`） | 新規の 3 ファイル（テスト ・golden ・完了報告）の deletions は 0。削除 30 行は `service.go` だけで、段 1 で移した行に当たる |
| — | `go vet ./internal/service/config/` ・`check-artifact-integrity.sh` | どちらも EXIT=0 |

### 項目別の評価

| 項目 | 評価 | 所見 |
|---|---|---|
| 段 0 の golden の作り方（変える前の実装で作る＝`M52-overview` §4-10） | ◎ | 上の G1 で再生成して一致を確かめた。段 0 のコミットに prod は無い |
| golden の入力（§4.1＝項目ごと ・同時 ・不正 ・環境変数の上書き中 ・書き戻しのバイト ・副作用） | ◎ | 39 ケース。`overlap-every-stage` は課題 8 件が 1 本の issues に積まれ、`defaults.presetId` が値域と不在の 2 行に重なる。環境変数の「未設定」は `t.Setenv` の後に `os.Unsetenv`（`E-859`）で作っている |
| 呼ぶ順の入れ替えの破壊確認（§4.4 ・`M-263`） | ◎ | 報告の T1〜T4 ・B1 ・B2 に加え、G2 の 3 通りも赤になった。B2 で、既存の 17 本では捕まらない変更（`logging.file` の再起動判定）を golden だけが捕まえると示したのも良い |
| 処遇の表（§1.2-1） | ◎ | 9 ブロックとも「足した」。カバレッジ 100.0% と合う |
| 段 0 と段 1 のコミットの分離（§7.1-4） | ◎ | G1 のとおり |
| 振る舞いの不変（§4.2） | ◎ | 基点と 1 行ずつ比べた。課題の順（値域 → 実在 → 入場ゲート）、実在検査の誤りの文言 `config: check preset exists: %w`、`configForPersistence` と `Save` の誤りを包まずに返すこと、誤りのときの返り値 `nil, NetworkInfo{}, nil, false, err`、成功時に issues が nil であること、`presetSwitched` と `restart` を書き戻しの前（メモリ上の更新の前）に求めること、すべて同じ |
| 公開の関数の名前と型（§4.3-2） | ◎ | G4 のとおり |
| 識別子の多重集合（§4.3-7） | ◎ | G3 のとおり。基点 → 段 1 の後の 2 行（`E-859` +1 ・`M52-13` +2）がテストのコメント由来であることも報告 §5.6 に書かれている |
| 新しい godoc に識別子を書かない（§4-8） | ◎ | 4 本とも識別子なし。既存のコメント（M20-05 §4.3-1 ・M22-01 §4.1-3 ・`CO-012` ・M20-05 §4.2-3）は消さずに移っている |
| 分けた後の各関数が「複雑度 30 超 または 150 行超」から外れる | ◎ | 最大 17 / 44 |
| 置き場（§9.4-1） | ◎ | Plan の承認（(b) service.go の中で切り出す）が報告 §1.1 に引用されていて、実装もそのとおり。`service.go` は 484 行 |
| 注記の 4 系統の走査（§4.3-3） | ○ | 結果（直すもの 0 件）は正しい。ただし (1) の件数の数え方に説明不足がある（低-2） |
| 段 (ii)（`rules-work-map.md` §1.1 の「Go のサービス層」の行と §2.2 ・§2.4） | ◎ | `pnpm install --frozen-lockfile` EXIT=0 ／ `make test-go-debug` EXIT=0 ・FAIL 0 ・ok 73 ／ `go vet` EXIT=0 ／ `make test-web` EXIT=0 ・290 / 3930 passed ／ `make e2e` EXIT=0 ・509 passed ・✘ 0。常設の検査は、リリース系の 5 本を除く 21 本がすべて EXIT 付きで貼られている（`scripts/check-*.sh` 26 本との突き合わせで漏れ 0）。`!debug` のファイルは触っていない |
| 範囲の外を変えていない（§2.2） | ◎ | `docs/design/` ・`docs/handover/` ・`followup-backlog.md` の差 0。prod は `internal/service/config/service.go` だけ |
| 常設の golden の表の行の原稿（チェックリスト §3） | （対象外） | Phase D で設計伝達レポートに書く段なので指摘しない。ただし原稿を書くときに足してほしい点が 1 つある（中-1） |

## 設計準拠性以外の指摘事項

- **中-1 golden が依存と OS の誤りの文言を凍結しているのに、報告 §7-4 は Linux の rename の 1 件しか挙げていない。** `testdata/update_golden.json` の `env-set-broken-file-decode-error` の `Err` は `toml: line 2: expected '.' or ']' to end table name, but got '\n' instead` で、BurntSushi/toml の decoder の文言そのものである。ほかに `is a directory`（read）・`no such file or directory`（create tmp）・`file exists`（rename）が OS と Go の標準ライブラリの文言である。⇒ **`go.mod` の toml の版上げや Go の版上げで、本パッケージの振る舞いが変わらなくても golden が赤になりうる。** 本サブの golden は常設の golden（`M52-overview` §6）に入るので、表の「赤になるサブ」の列に書いておかないと、版上げのサブが赤を見て原因を探す手間がかかる。
- **低-1 テストが `os.Setenv` ・`os.Unsetenv` の誤りを捨てている**（`update_golden_test.go` の環境変数の隔離のループ）。同じ規則（`E-859`）を使う既存の `internal/config/config_test.go:513` は `if err := os.Unsetenv(EnvPort); err != nil` で検査している。失敗はまず起きないが、起きたときに「未設定」のつもりのケースが黙って別の状態で回り、その状態が golden に焼き付く。
- **低-2 報告 §5.4 (1) の「3 件」は、`docs/handover/design-reports/phase3/` の 3 ファイル ・`docs/instructions/phase3/M22-06-connection-qr-code.md` ・`docs/handover/archive/followup-backlog-M22.md` を「アーカイブ」として外した数である。そのことが報告に書かれていない。** 外した先はどれも歴史記録で（例＝`20260818-m22-06-design-exceptions.md:182` の `:284（Update）`）、直す必要があるものが無いという結論は正しい。ただ、書かれた除外の条件（「`docs/progress/` とアーカイブ」）で同じ grep を回すと 3 件にならず、後任が数え直せない。
- **低-3 呼ぶ順の入れ替えの 1 つ（W1＝再計算をメモリ上の更新の前へ移す）を捕まえるのは、再計算が誤りを返すケース `preset-switch-callback-error-after-persist` の 1 本だけである。** コメントの「メモリ上の cfg を更新したあとに呼ぶ」を守っているのは、事実上この 1 本である。再計算はロックを握ったまま呼ばれ、メモリ上の設定を読めないので、成功の経路で差が出ないのは仕様どおりである。赤は出ているので破壊確認としては足りる。golden の注記か報告に「この順を守るのはこの 1 ケースだけ」と残すと、後でケースを削る人がこの 1 本を消さずに済む。

コーディング規約（`AGENTS.md` §4）については、誤りの包み方 ・godoc ・命名 ・定数化（`fileAbsent` ほか ・`stubNil` ほか）に問題は無い。新しい依存は無い。セキュリティに関わる変更も無い（パスワードのハッシュはテストの固定値で、本物の秘密ではない）。

## 推奨修正（優先度別）

- 高（M52完了前に修正必須）: なし
- 中（M53着手と並行可）:
  - 中-1: 設計伝達レポート §1 の常設の golden の行の原稿で、「赤になるサブ」に「BurntSushi/toml ・Go の版上げ（decode と OS の誤りの文言を凍結している）」を書く。報告 §7-4 にも toml の文言を足す。（Phase D で原稿を書く段に入れれば足りる）
- 低（将来対応）:
  - 低-1: `os.Setenv` ・`os.Unsetenv` の誤りを `t.Fatal` で検査する（golden の期待値は変わらない）。
  - 低-2: 報告 §5.4 (1) に、外した「アーカイブ」の範囲（`phase3/` の配下 ・`archive/`）を書く。
  - 低-3: 再計算とメモリ上の更新の順を守るのが 1 ケースだけであることを、注記か報告に残す。

## 良かった点

- **golden を基点の実装で作ったことが、再生成と `cmp` で第三者にも確かめられる形になっていた。** 段 0 のコミットに prod が無く、段 1 のコミットにテストが無いので、確かめる手順が単純で済んだ。
- golden の観測の面が広い。返り値だけでなく、書き戻しのバイト ・`.tmp` の残り ・メモリ上の設定 ・呼ぶ順 ・**再計算の時点のファイルの中身**まで取っていて、「書き戻しの後に再計算する」という順を、時刻を使わずに固定している。
- 呼ぶ順の入れ替えを 4 通り試して、どのケースが赤になったかを逐語で貼っている。B2 では、既存の 17 本が見ていない分岐を golden だけが捕まえることを示し、その事実を §7-3 に書いている。
- 怪しい振る舞いの候補（再計算が失敗しても書き戻しは残る）を、既存のコメントの意図と照らして「怪しくない」と判断した理由が書かれている。
- 段 (ii) の出力が `EXIT=` と件数で揃っていて、§2.4 の確認がそのまま済んだ。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 段 (ii) の全数（`make test-go-debug` ・`make test-web` ・`make e2e`）は回し直していない。報告に貼られた出力で判定した。回し直したのは `internal/service/config/` のテスト ・入れ替えの試し ・`go doc` ・`check-code-doc-refs.sh` ・`check-artifact-integrity.sh` ・`go vet`（同パッケージ）・gocyclo である。
- `check-code-doc-refs.sh --dump` は git の作業ツリーの中でしか動かない（scratchpad の展開先では `ERROR: git リポジトリ内で実行してください`）。そのため、ツリー全体の前後の `--dump` は回し直していない。代わりに、段 1 で変わった唯一のファイル `service.go` の識別子の多重集合を基点と比べ、差 0 を確かめた。
- 完了報告 §8 ・§10 のプレースホルダ、`check-progress-log-index.sh` の赤、設計伝達レポートがまだ無いことは、Phase D の前の正規の状態として対象外にした。

## 取り込み結果（自動トリアージ）

製造担当（`/ipf M52-13` の Phase C）が 2026-11-04 に記入。**「高」の指摘は 0 件のため、エスカレーションの対象は無い。** 4 件すべてを採用した。

| 指摘 | 採否 | 理由 ・対応 |
|---|---|---|
| 中-1 golden が依存と OS の誤りの文言を凍結している | **採用** | 完了報告 §7-4 を書き直し、該当の 4 ケース（toml の decode ・read ・create tmp ・rename）と、「toml や Go の版上げで、振る舞いが変わらなくても赤になりうる」ことを書いた。設計伝達レポート §1 の常設の golden の行の原稿でも、「赤になるサブ」の列にこのことを書く |
| 低-1 `os.Setenv` ・`os.Unsetenv` の誤りを捨てている | **採用** | `update_golden_test.go` の環境変数の隔離で、誤りを `t.Fatalf` で検査するようにした。**期待値と入力は変えていない**：golden は書き直さずに緑（`-count=1` で 3 回）・`--dump` の差 0。段 1 の prod には触れていない |
| 低-2 §5.4 (1) の除外の範囲が書かれていない | **採用** | 完了報告 §5.4 (1) に、走査のコマンドと除外の範囲（`docs/progress/` ・`docs/handover/archive/` ・`/phase<N>/`）を逐語で書いた。外した側のファイルも挙げた |
| 低-3 再計算の順を守るのが 1 ケースだけ | **採用** | 完了報告 §7-5 に書いた（このケースを消すと順が守られなくなる） |

- 再レビューの往復: 0 回（初回で取り込みを終えた。上限 2 回の内）。
- 取り込みでテストのソースを変えたので、段 (ii) を取り込みの後に回し直した（完了報告 §10.2）。
