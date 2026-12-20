# M52-overview: 長い関数 ・巨大ファイルの分割

| 項目 | 内容 |
|------|------|
| 文書種別 | 補足資料（MS 概要。CHANGE 通知書対象外・自由改訂） |
| 文書ID | M52-OVERVIEW |
| バージョン | **1.0.0**（2026-11-08・`D-1299`＝**`M52-18` を受理 ・`M52` をクローズした**。`docs/handover/m52-close-report.md` ・`CHANGE-297`）／ 0.35.0（2026-11-08・`D-1293`＝**`M52-17` を受理 ・§5.2 に 29〜34 ・§6 に 1 行**）／ 0.34.0（2026-11-08・`D-1292`＝**`M52-21` を受理 ・§5.2 に 25〜28 ・§6 に 1 行**）／ 0.33.0（2026-11-08・`D-1291`＝**`M52-19` を受理 ・§5.2 に 18〜23 ・§6 に 1 行**）／ 0.32.0（2026-11-08・`D-1289`＝**`M52-20` を受理 ・§5.2 に 12〜17 ・§6 に 1 行**）／ 0.31.0（2026-11-08・`D-1288`＝**TS の波の残り 5 本 `M52-17`〜`M52-21` を発行**）／ 0.30.0（2026-11-08・`D-1287`＝**`M52-16` を受理 ・§5.2 TS の波の型 ・§6 に 1 行**）／ 0.29.0（2026-11-07・`D-1286`＝**TS の波の 4 問とも推しで決まった ・先導 `M52-16` を発行**）／ 0.28.0（2026-11-07・`D-1285`＝**`M52-RESEARCH-02` を受理 ・§5.1 に TS の波の要決定事項**）／ 0.27.0（2026-11-07・`D-1284`＝**TS の波の前に `M52-RESEARCH-02` を発行**）／ 0.26.0（2026-11-05・`D-1265`＝**`M52-15` を受理 ・seedgen の波を終えた ・§6 に 2 行**）／ 0.25.0（2026-11-05・`D-1264`＝**`M52-14` を受理 ・§6 に 1 行 ・§4 に 11**）／ 0.24.0（2026-11-04・`D-1260`＝**seedgen の波 `M52-14` ・`15` を発行 ・TS の波は `M50` ・`M51-03` の後へ**）／ 0.23.0（2026-11-04・`D-1259`＝**`M52-11` ・`12` ・`13` を受理 ・Go の波を終えた ・§6 に 3 行**）／ 0.22.0（2026-11-04・`D-1256`＝**`M52-11` ・`12` ・`13`（Go の波の残り 3 本）を発行**）／ 0.21.0（2026-11-03・`D-1255`＝**`M52-10` を受理**）／ 0.20.0（2026-11-02・`D-1250`＝**`M52-10` を発行**）／ 0.19.0（2026-11-02・`D-1249`＝**`M52-09` を受理**）／ 0.18.0（2026-11-02・`D-1242`＝**`M52-09`（`runOnce`）を発行 ・`M52-10`（SIGTERM ・IPv4 の先客の直し）を承認**）／ 0.17.0（2026-10-17・`D-1160`＝**`M52-08` を受理 ・§6 常設の golden**）／ 0.16.0（2026-10-17・`D-1157`＝**`M52-07` を受理 ・§4-10 の補い**）／ 0.15.0（2026-10-16・`D-1154`＝**波もアルジュンと同じリリースへ**）／ 0.14.0（2026-10-16・`D-1153`＝**`M52-07` ・`M52-08` を発行**）／ 0.13.0（2026-10-15・`D-1149`＝**`M52-06` を受理**。§4 に 10）／ 0.12.0（2026-10-13・`D-1145`＝**`M52-05` を受理 ・`M52-06` を発行**）／ 0.11.0（2026-10-13・`D-1142`＝**`M52-04` を受理した**）／ 0.10.0（2026-10-12・`D-1141`＝**`M52-04` ・`05` を発行した**）／ 0.9.0（2026-10-12・`D-1139`＝**波の後の是正 2 本を `M52-04` ・`05` に置き、Go の波を `M52-06` から**）／ 0.8.0（2026-10-12・`D-1138`＝**`M52-03` を受理した**。§4-3 を 4 系統へ ・§4 に 8 ・9）／ 0.7.0（2026-10-12・`D-1136`＝**`M52-03` を発行した**）／ 0.6.0（2026-10-12・`D-1135`＝**`M52-01` を受理した**。§4 に 7 を足した）／ 0.5.0（2026-10-12・`D-1133`＝**`M52-02` を受理した**。§4 に 5 ・6 を足した）／ 0.4.0（2026-10-12・`D-1128`＝**`M52-01` ・`M52-02` を発行した**（並列可））／ 0.3.0（2026-10-11・`D-1123`＝§5 の 9 問すべて推しで決まった。§2-4 は「30 超 または 150 行超」の 12 本）／ 0.2.0（2026-10-11・`D-1121`＝`M52-RESEARCH-01` を受理し §5 に要決定事項 9 件と設計卓の推しを並べた）／ 0.1.0（2026-10-11・`D-1119`） |
| 作成者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 位置づけ | `phase5-overview` §3 `M52` の下位文書。**サブ構成と要決定事項の正本** |
| 前提 | `docs/process/20261002-split-milestone-material.md`（開発者が 5 問すべて推しで決めた＝`D-1104`）／ 定点観測 第 8 回 `docs/audits/20260929-scale-health-observation.md` §3 |
| 目標の時期 | **定めない**（「古い塊の計画的な解体」。劣化の信号ではない） |

---

## 1. 目的

**長い関数 ・巨大ファイルを、振る舞いを変えずに分ける。** 古い塊は 8 窓続けて同じ顔ぶれで、平均の複雑度は横ばい（劣化ではない）。触る予定の少ない時期に、安全網を先に厚くしてから分ける。

## 2. 決まっていること（`D-1104`）

| # | 決定 |
|---|---|
| 1 | マイルストーンにする（本書） |
| 2 | 置き場＝`M45` の後 ・`M50` の前に RESEARCH と Go の波 ／ **seedgen の波は 10/13 の SF6 追従の後** ／ ~~TS の波は `M50`（ダークモード）の前~~ **★【2026-11-04 変更＝`D-1260`】TS の波は `M50` ・`M51-03` の後**（両者がヘッダ ・設定画面 ・`index.css` を触り、波の大きな部品と重なるため。開発者が推しを選んだ） |
| 3 | TS も含める（Go とは別の波） |
| 4 | 範囲は上位（複雑度 30 超 ・150 行超の目安）。**RESEARCH で数え直して確定**（**★「かつ」か「または」かを書いていなかった。⇒ 2026-10-11 決定＝「または」の 12 本・`D-1123`**） |
| 5 | コード内の設計書の識別子の参照を検査する（`code-comment-doc-id-ref-check`）を同じ MS に入れ、**分割の前に**足す |

**★2026-10-11 の追記（`D-1119`）**＝`M52-RESEARCH-01` は read-only のため、`M45-05` と並列で前倒しした。実装の波は従来どおり `M45` の後。

## 3. サブ構成（見込み。RESEARCH の後に確定）

| サブ | 中身 | 状態 |
|---|---|---|
| **`M52-RESEARCH-01`** | 今の数を数え直す ・関数ごとに振る舞いを固定するテストの有無 ・波の切り方の材料 ・他の作業と触るファイルの重なり | **受理**（2026-10-11・`D-1121`。報告 `docs/progress/M52-RESEARCH-01-report.md`・基準 `90765f7`） |
| `M52-01` | 識別子の参照の検査（分割の安全網） | **受理**（2026-10-12・`D-1135`。`scripts/check-code-doc-refs.sh`・ベースライン型。指す先が無いのは `CHANGE-008` の 2 件だけ。**参照の消失 ・取り違えは拾わない**＝§4-7）。発行＝（2026-10-12・`D-1128`。`docs/instructions/M52-01-code-doc-id-ref-check.md`。`M52-02` と並列可。武装していないセッションで） |
| `M52-02` | 安全網（`comboio` の取込 ・`UpdateWithKeyChange` のテストを厚くする。prod は変えない） | **受理**（2026-10-12・`D-1133`。テスト 25 本 ・prod の差分 0。`UpdateWithKeyChange` 57.5 → 95.6% ・`decodeRow` 88.6 → 100%。書き出しのバイトの golden＝`csvcore/testdata/export_golden_*.csv`）。発行＝2026-10-12・`D-1128` |
| `M52-03` | Go の波 1＝`service/combo` の 3 関数（`UpdateWithKeyChange` ・`Materialize` ・`UpdateMetadata`）。段 0＝識別子ごとの件数の出力 ／ 段 1＝`Materialize` ・`UpdateMetadata` の安全網 ／ 段 2＝分割 | **受理**（2026-10-12・`D-1138`。3 関数を関数ごとのファイルへ。複雑度 36/39/33 → 13/11/15 ・`service.go` 2,116 → 1,291 行 ・識別子の多重集合の差 0。怪しい振る舞い 2 件は followup）。発行＝2026-10-12・`D-1136` |
| `M52-04` | **波の後の是正 1＝`service/combo` のエラーの経路**（`uwk-reload-failure-returns-input-built-combo` ＋ `materialize-starter-read-failure-leaves-tx-open`）。**振る舞いを変える**（波ではない） | **受理**（2026-10-13・`D-1142`。PUT の読み直しの失敗は 500 ・`Materialize` の Rollback を直した。同じ型の漏れは他に 0）。発行＝2026-10-12・`D-1141` |
| `M52-05` | **波の後の是正 2＝取込の確定順**（`import-commit-writes-combos-before-setup-csv-check`）。**振る舞いを変える** | **受理**（2026-10-13・`D-1145`。setup CSV のファイルごとの拒否を作成より前で判定 ・拒否のときは何も書かない）。発行＝2026-10-12・`D-1141` |
| `M52-06` | Go の波 2＝`comboio/csvcore.decodeRow`（26/204）。段 0＝検証の結果の比較 ／ 段 1＝分割 | **受理**（2026-10-15・`D-1149`。26/204 → 1/38 ・取込の検証の結果全体の golden を常設。**マージ可＝アルジュンと同じリリースへ**（`D-1154`））。発行＝2026-10-13・`D-1145` |
| `M52-07` | Go の波 3＝`service/setplay.SuggestForCombo`（33/159） | **受理**（2026-10-17・`D-1157`。33/159 → 8/44 ・提案の出力全体の golden を常設。**アルジュンと同じリリースへ**＝`D-1154`）。発行＝2026-10-16・`D-1153` |
| `M52-08` | Go の波 4＝`api/setplay.GetSuggestions`（31/130） | **受理**（2026-10-17・`D-1160`。31/130 → 4/17 ・提案の API の golden を常設。**アルジュンと同じリリースへ**＝`D-1154`）。発行＝2026-10-16・`D-1153` |
| **`M52-09`** | Go の波 5＝`cmd/tacpendium` の `runOnce`（31/381・RESEARCH の時点）＋ **ミドルウェアの並び順を本物の組み立てで固めるテスト**（`middleware-chain-order-not-covered-by-tests`）。振る舞いは変えない | **受理**（2026-11-02・`D-1249`・`CHANGE-286`。`runOnce` 32/403 → 12/79 ・`main.go` 929 → 574 行 ・新しいファイル 5 本 ・外形のテスト 9 ＋ 並び順のテスト 5 ・手動確認 6 点通過）。発行＝`D-1242` |
| **`M52-10`** | **波の後の是正 3＝起動 ・待ち受け ・停止の振る舞いの直し**（`sigterm-on-non-tray-os-does-not-drain-in-flight-requests` ・`port-fallback-misses-ipv4-only-occupant`＝先客を確かめる・`D-1228`）。**振る舞いを変える**（波ではない） | **受理**（2026-11-03・`D-1255`・`CHANGE-289`。ポートの判定に bind ・つなぐの 2 つの確かめ ・停止は処理中を待つ ・空の環境変数 ・Windows の手動確認通過）。発行＝`D-1250` |
| **`M52-11`** | Go の波 6＝`api/combo` の `List`（41/193・RESEARCH の時点） | **受理**（2026-11-04・`D-1259`。`List` 41/193 → 6/36。新しいファイル `list_handler.go` へ〔§9.4-1 (a)〕）。発行＝`D-1256` |
| **`M52-12`** | Go の波 7＝`punishfinder` の `Scan`（37/184） | **受理**（2026-11-04・`D-1259`。`Scan` 42/206 → 6/31〔RESEARCH の後に `M43-15` が増やした〕。新しいファイル `scan.go` へ〔§9.4-1 (a)。設計卓の推しは (b)〕）。発行＝`D-1256` |
| **`M52-13`** | Go の波 8＝`config` の `Update`（33/126） | **受理**（2026-11-04・`D-1259`。`Update` 33/126 → 7/40。`service.go` の中で切り出すだけ〔§9.4-1 (b)〕。`UpdateRequest` に新しいセクションが足されたとき ・ファイルが 800 行を超えたときに `update.go` へ移す）。発行＝`D-1256`。**★これで Go の波を終えた。残り＝seedgen の波 ・TS の波** |
| **`M52-14`** | seedgen の波 1＝`internal/seedgen` の `resolveCharacter`（44/219・RESEARCH の時点）。段 0 で入力を `testdata/` へ写して凍結した golden | **受理**（2026-11-05・`D-1264`。`resolveCharacter` 44/219 → 5/45。新しいファイル `resolve_character.go` へ〔§9.4-1 (a)〕・既存の golden 17 本は現役の CSV のまま〔§9.4-2 (a)〕・入力を凍結した golden 30 ケース）。発行＝`D-1260` |
| **`M52-15`** | seedgen の波 2＝`cmd/seedgen` の `run`（39/158・カバレッジ 0%）。段 0 で CLI の通しのテスト | **受理**（2026-11-05・`D-1265`。`run` 39/158 → 12/57 ・カバレッジ 0.0% → 96.8%〔パッケージ 5.5% → 96.0%〕。`main.go` の中で切り出すだけ〔§9.4-1 (b)〕・prod を変えずに通しのテスト〔§9.4-2 (a)〕）。発行＝`D-1260`。**★これで seedgen の波を終えた。残り＝TS の波（`M50` ・`M51-03` の後）** |
| **`M52-RESEARCH-02`** | TS の波の前の棚卸し（read-only）＝5 本 ＋ `PunishTree.tsx` の今の数 ・部品の中の関数 ・フックの行数 ・テストの棚卸し ・共有の状態 ・重なり。**`@vitest/coverage-v8` は足さない**（§5 #7 のとおり最初の分割のサブの Plan で提案する） | **受理**（2026-11-07・`D-1285`。報告 `docs/progress/M52-RESEARCH-02-report.md`・基準 `611c253`）。発行＝`D-1284` |
| **`M52-16`** | TS の波 1（先導）＝`SetplaySuggestionSection.tsx`（156 / 1,019）＋ 行のカバレッジの道具（`@vitest/coverage-v8` 4.1.12 を Plan で提案）＋ 台帳 #15 に `CHANGE-293` | **受理**（2026-11-08・`D-1287`。本体 156 / 1,019 → 25 / 152 ・10 ファイルへ ・golden 40 シナリオ ・`@vitest/coverage-v8` 4.1.12 を足した ・台帳 #15 に `CHANGE-293`）。発行＝`D-1286` |
| **`M52-17`** | TS の波 2＝`ComboEditorBasicFields.tsx`（97 / 1,650）。必須＝順送り ・言語 ・検証 ・節の絞り込み。入口のパスを変えない（`ComboEditor` のテストが `vi.mock`） | **受理**（2026-11-08・`D-1293`・`CHANGE-296`。本体 97 / 1,650 → 8 / 190 ・13 ファイルへ ・golden 51 シナリオ ・入口のパスと export 不変＝`ComboEditor` の `vi.mock` は無変更）。発行＝`D-1288`。**★`M52-18` を投入できる** |
| **`M52-18`** | TS の波 3＝`ComboEditor.tsx`（242 / 1,899）。必須＝**本物の子との結線 ・物理入力 → レシピ → 保存の通し** ・離脱ガード ・競合 ・重複 ・確定反撃サーチからの登録 ・言語。**`M52-17` のマージの後** | **受理**（2026-11-08・`D-1299`。本体 242 / 1,899 → 3 / 199 ・25 ファイルへ ・golden 75 シナリオ〔子 ・i18n ・離脱ガード ・物理入力 ・ルータは本物〕・入口のパスと export 不変 ・手動確認通過）。発行＝`D-1288`。**★これで TS の波を終え、`M52` の全サブが終わった** |
| **`M52-19`** | TS の波 4＝`PhysicalInputProvider.tsx`（126 / 1,028）。必須＝入力の列 → context が配るものの列（本物の `useGamepadPolling` を 1 シナリオ以上）・モーダル中の抑止 ・前置きのタイマー | **受理**（2026-11-08・`D-1291`。本体 126 / 1,028 → 3 / 213 ・14 ファイルへ ・golden 31 シナリオ〔本物の `useGamepadPolling` 2〕・手動確認〔実機のゲームパッド ・キーボード〕通過）。発行＝`D-1288` |
| **`M52-20`** | TS の波 5＝`SetupEditorPage.tsx`（98 / 650）。必須＝本物の子との結線 ・言語 ・保存 ・競合 ・重複 ・コピー ・離脱ガード ・復元 | **受理**（2026-11-08・`D-1289`・`CHANGE-294`。本体 98 / 650 → 11 / 156 ・12 ファイルへ ・golden 49 シナリオ〔差し替えは `fetch` だけ ・子は本物〕・手動確認通過）。発行＝`D-1288` |
| **`M52-21`** | TS の波 6＝`PunishTree.tsx`（97 / 862）。必須＝3 階層 ・レーン ・ボタン ・mutation の引数 ・新規登録へ渡す `state` ・戻り先のフォーカス ・キーボード ・言語。testid を足さない | **受理**（2026-11-08・`D-1292`・`CHANGE-295`。本体 97 / 862 → 4 / 137 ・10 ファイルへ ・golden 48 シナリオ〔`fetch` だけを差し替え〕・手動確認通過）。発行＝`D-1288`。**★`M52-17` ・`19` ・`20` ・`21` は互いに並列で可。`M52-18` は `M52-17` の後** |

## 4. 各波の完了条件（共通・材料 §2 の写し）

1. 振る舞いを変えない（API ・画面 ・DB ・出力のバイト）。`go test -count=1` ・E2E の全数 ・凍結した golden が緑。
2. 公開の関数の名前と型を変えない（変えるなら Plan で開発者に出す）。
3. 移したコードを指していた注記を走査する。**（`D-1138` で改めた）系統は 4 つ**＝(1) 旧位置（`<file>.go:<行>`）／ (2) 前提の語 ／ (3) 素のファイル名（行番号も関数名も持たない `service.go` 等）の前後に、移した関数名か手順の語がある行 ／ (4) `docs/design/` の `<pkg>/<file>.go`（設計書は設計卓が直す＝報告に書く）。**範囲の外のファイルでも、コメントに限って直してよい**（`M-259`）。設計書の識別子の参照は消さずに一緒に移す。
4. 複雑度 ・行数を前後で数え、報告に書く。
5. **（`D-1133` で追加）トランザクションを持つ関数は「戻った」を 2 段で確かめる**＝コミット済みの状態が不変 ＋ `db.Stats().InUse == 0`（Rollback されて接続が返った）。1 段目だけでは defer の Rollback を消しても緑になる（`M52-02` レビュー 高-1・`M-257`）。破壊確認は、分岐の中身に加えて土台（Rollback）を 1 本壊す。
6. **（`D-1133` で追加）`M52-02` が「到達できない ／ 足すほどでない」とした 10 ブロック**（`M52-02` 完了報告 §2）**はテストで守られていない。** 分割で到達可能になったら、その波でテストを足す。怪しい振る舞い 2 件（followup `uwk-reload-failure-returns-input-built-combo` ・`import-commit-writes-combos-before-setup-csv-check`）は**波の中で直さない**。
7. **（`D-1135` で追加）各波は `bash scripts/check-code-doc-refs.sh` を前後で回す。** 指す先が無い参照を増やさない（ベースライン）。**加えて、ツリー全体の識別子の多重集合が前後で同じであること**（分割はファイルの間で移すだけ。意図した差は報告に書く）。検査は参照の消失と実在する別 ID への取り違えを拾わないため（`M52-01` レビュー 高-1・`M-258`）。識別子ごとの件数を出す出力は **`M52-03` の段 0 で足した**（`--dump`）。
8. **（`D-1138` で追加）分割で足すコメント（新しい godoc 等）に識別子を書かない。** 書くと §4-7 の多重集合の比較が濁る（`M52-03` で `VAL-C02` が 1 件増えた）。
9. **（`D-1138` で追加）並列に走るサブの片方が検査を足すときは、後にマージする側がその検査を回してから受理に出す**（`M-260`）。
10. **（`D-1149` で追加）結果を積む関数（検証の課題 ・レポートの行など）を分けるときは、出力全体を凍結する golden ＋ 複数の段の結果が同じ行に重なる入力を先に置き、呼ぶ順の入れ替えで破壊確認する。** 狙った 1 点を見るテストとカバレッジ 100% では、呼ぶ順の入れ替えが素通りする（`M52-06`）。**golden の期待値は変える前の実装で作る。**
    - **（`D-1157` で補い・`M-263`）golden を置いたら、段 1 の前に呼ぶ順の入れ替えを試す。素通りしたら、入れ替えの前後の出力を広い入力（fixture × 値 × モード × 並び）で比べて差が出る組を実測で探し、golden に足す。** 差が出るのは、段が同じ行に重なり、かつ並びのキーが同点になる入力だけである（`M52-07` では KA 50 以上）。足す期待値も分ける前の実装で作る（基点のファイルを一時的に戻して生成し、`git status` で戻したことを確かめる）。
11. **（`D-1264` で追加・`M52-14`）呼ぶ順の入れ替えの候補は、元の関数の中の順に加えて「分けた後に呼び手が決める順」**（どの段を先に当てるか）**も挙げて試す。** 素通りしたら、重なる入力が無いだけ（足せば赤）か、原理的に観測できない組（副作用の無い段どうしで結果が同じ）かを先に判定する（`E-872`）。**分けるときは分岐の書き順を変えずに移す**（入れ替えると、直前の注記が別の分岐を指す）。**入力を凍結する golden は、全件のときと同じカバレッジに届く最小の組を写し、実データで通らない分岐はテストの中の合成の行で通す**（写しは手で直さない）。

## 5. 要決定事項（`M52-RESEARCH-01` 報告 §7。**★2026-10-11＝9 問すべて推しで決まった（#7 ・#8＝`D-1122`、残り 7 問＝`D-1123`）。⇒ 下表の「推し」の列は決定である**）

**事実の要点**＝Go の prod で複雑度 30 超 または 100 行超は **17 本**（第 8 回 16 本。新顔は `wireServices` 1 本＝`M45-01` で `runOnce` から切り出したもの）。800 行超のファイル 7 本 ・1,000 行超 5 本。TS は 13 本で第 8 回と同じ顔ぶれ。関数のカバレッジは 17 本中 16 本が 57.5〜93.0%、**`cmd/seedgen.run` だけ 0.0%**。最低は `UpdateWithKeyChange` 57.5%。**★golden のテストは比較先だけが凍結で、入力は現役の `character_data/*.csv` を読む。**

| # | 問い | 選択肢 | 推し | 理由 |
|---|---|---|---|---|
| 1 | §2-4 の範囲の目安の読み方 | (a) 複雑度 30 超 **かつ** 150 行超＝9 本 ／ **(b) 30 超 または 150 行超＝12 本** ／ (c) 30 超 または 100 行超＝17 本 | **(b) 12 本** | (a) は `decodeRow`（取込＝データを壊しうる・204 行）を落とす。(c) は複雑度の低い長い関数（配線 ・単純な分岐）まで入れ、得が小さい |
| 2 | `wireServices`（複雑度 4 ・148 行の配線だけ）を対象にするか | 入れる ／ **入れない** | **入れない** | 複雑度 4 の並びであり、分けても読みやすさがほぼ変わらない。(b) なら自然に外れる |
| 3 | `cmd/seedgen.run`（カバレッジ 0.0%）の安全網 | **分ける前に CLI の通しのテスト（一時ディレクトリで `run` を呼び、出力を比べる）を足す** ／ 安全網なしで分ける | **足す** | 0% のまま分けると壊れても誰も気づかない。seedgen の波（10/13 の追従の後）の最初の手番に置く |
| 4 | golden のテストが現役の CSV を読むこと | (a) そのまま（10/13 の追従で CSV が変われば golden も直す前提）／ **(b) seedgen の波の安全網で入力も `testdata/` へ写して凍結する** | **(a) を 10/13 の追従の指示書に明記し、(b) は seedgen の波で行う** | 10/13 の追従は CSV を変えるため、**golden が赤になるのは正しい反応**（期待値を更新する手順が `assertGolden` の注記に在る）。変換規則の分割（seedgen の波）では入力を固定したほうが「規則が変わっていない」ことを示せる |
| 5 | `UpdateWithKeyChange`（57.5%）の安全網 | **`M52-02`（安全網）に `comboio` と一緒に入れる** ／ 波の中で足す | **`M52-02` に入れる** | 最も低く、`M45-03` で伸びた（+13 行）。PUT はキーが変わる更新＝データの置き換えを伴う |
| 6 | TS の範囲 | **(a) 大きな部品 5 本**（`ComboEditor` ・`ComboEditorBasicFields` ・`SetplaySuggestionSection` ・`PhysicalInputProvider` ・`SetupEditorPage`）／ (b) 13 本すべて ／ (c) (a) ＋ `PunishTree` | **(a)。`PunishTree` は `M50`（色が多い）と一緒に見る** | hooks ・純粋関数（`utils.ts` 等）は小さく、テストが在る。材料の「3〜5 本」とも合う |
| 7 | TS の安全網の数え方 | (a) 既存の Vitest ・E2E の本数で足りるとする ／ **(b) TS の波の Plan で行のカバレッジを取る**（`@vitest/coverage-v8` の追加＝`AGENTS.md` §6 の提案） | **(b)。提案を TS の波の Plan に出す**（**決定＝`D-1122`**） | 数で「通るか」を見ないと、分けた後の欠けに気づけない。追加は開発の道具だけ（配布物に入らない） |
| 8 | 直近の変更の欠け（2026-09-11〜09-26）を埋めるか | 埋める ／ **埋めない** | **埋めない**（**決定＝`D-1122`**） | 見たいのは「これから触る作業との重なり」であり、§3 の衝突の見立て（`M50` ・10/13 の追従）で足りる |
| 9 | runbook への反映（D-7 の誤検出が続く ・`scc` の CSV の列） | **次の観測で観測担当が直す**（followup に行を立てた） ／ 今直す | **次の観測** | runbook は観測担当の持ち物。系列を壊さないよう、観測の手番で直す |

**★サブ構成（決定）**＝`M52-01` 識別子の参照の検査 → `M52-02` 安全網（`comboio` ・`UpdateWithKeyChange`）→ Go の波 10 本（`service/combo` 3 本＝`UpdateWithKeyChange` ・`Materialize` ・`UpdateMetadata` ／ `cmd/tacpendium` 1 本＝`runOnce` ／ `comboio/csvcore` 1 本＝`decodeRow` ／ `setplay` 系 2 本＝`SuggestForCombo` ・`GetSuggestions` ／ `api/combo` ・`punishfinder` ・`config` 各 1 本）→（10/13 の追従の後）seedgen の波 2 本（`resolveCharacter` ・`run`。`run` の安全網と入力の凍結を先に）→（~~`M50` の前~~ **`M50` ・`M51-03` の後＝`D-1260`**）TS の波 5 本。

### 5.1 TS の波の要決定事項（`M52-RESEARCH-02` の後・`D-1285`。開発者へ問う）

**事実の要点**（報告 §0 ・§2 ・§3）＝13 本の顔ぶれは同じ。`ComboEditor.tsx` 198 / 1,699 → **242 / 1,899**、`PunishTree.tsx` 50 / 636 → **97 / 862**（どちらも主に `M43-10`〜`M43-15`）。50 行超の関数 ・部品は 6 本で 21 個（最大＝`ComboEditor` の本体 1,423 行）。Vitest は 20 ファイル ・623 本（全数緑）だが、**`ComboEditor` の 3 本は子の部品（`ComboEditorBasicFields` ・`RecipeBuilder` ほか）を `vi.mock` で差し替える**＝本物の `ComboEditorBasicFields` を描くのは自身のテスト 1 本だけ ・物理入力 → レシピ → 保存の通しは Vitest に無い。`PhysicalInputProvider` ・`PunishTree` は testid を持たない。6 本の間の import は `ComboEditor` → `ComboEditorBasicFields` の 1 本だけ。生の色は 0。

**★【2026-11-07・`D-1286`】4 問とも推しで決まった（開発者＝「全て推奨通りでいい」）。⇒ 下表の「推し」の列は決定である。**

| # | 問い | 設計卓の推し（ただし指定ではない） |
|---|---|---|
| 1 | `PunishTree.tsx` を範囲に入れるか | **入れる**（両方の条件に入った ・Vitest 49 本は差し替えなし ・`M50` の後で色の重なりは無い） |
| 2 | 何本に切り、どの順か | **1 ファイル 1 サブの 6 本。先導 1 本＝`SetplaySuggestionSection`**（使う所が 1 つ ・自身のテスト 70 本 ・共有の状態が少ない）**で TS の波の型と行のカバレッジの道具を固め、マージの後に残りを出す**＝`ComboEditorBasicFields` → `ComboEditor`（`vi.mock` のパスが動くので直列）／ `PhysicalInputProvider` ・`SetupEditorPage` ・`PunishTree` はその列と並列で可 |
| 3 | 分ける前に安全網だけのサブ（`M52-02` の型）を置くか | **置かない。Go の波と同じく各サブの段 0 で、そのファイルの振る舞いを固めるテストを足す**（本物を描くテストが薄い所＝`ComboEditor` と本物の子の結線 ・物理入力の通しは、そのサブの段 0 の必須項目にする） |
| 4 | 行のカバレッジの道具 | **決定どおり（§5 #7）先導のサブの Plan で `@vitest/coverage-v8` 4.1.12 を提案する**（devDependencies ・lockfile ・`vite.config.ts` の `test:`。CI は `--coverage` を付けない＝実行は変わらない） |

**設計卓が決めること（開発者に問わない）**＝(a) すでにファイルの中で名前の分かれた塊（`SuggestionRow` ・`Field` ・`JustRegisteredBadge` ・`initialBasic` ほか）は、そのまま別ファイルへ移すのも分割の手段に数える ／ (b) 履歴の欠け（10-08〜10-21）は埋めない（`D-1122` #8 と同じ）／ (c) `customStates.ts`（108 / 522）は範囲の外のまま（§5 #6＝純粋関数はテストが在る）。

### 5.2 TS の波の型（`M52-16` が決めた。後の TS のサブはこれを写す・`D-1287`）

1. **golden の形**＝シナリオ（操作の列）× 各手番の後の `{ step, dom, effects }`。`dom`＝要素の木を 1 行ずつ（タグ ・testid ・状態の属性 ・入力の値 ・disabled ・focus ・自身の文言。**className は持たない**）。`effects`＝差し替えたモジュールの呼び出し ・`QueryClient` の `invalidateQueries`（実物を包む）・props のコールバック ・遷移を **1 本の列に呼ぶ順で**。条件 ・引数のオブジェクトは**キーを並べた形で比べる**（キーの並びは外から観測できない）。比較は `toEqual` で丸ごと。
2. **置き場と更新**＝`<部品のディレクトリ>/testdata/<名前>.golden.json`。`cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run <file>`（パスは `join(process.cwd(), "src/…")`）。
3. **言語**＝`react-i18next` をスタブにせず `@/lib/i18n` を import し、シナリオごとに `await i18n.changeLanguage(…)`（`afterAll` で ja へ戻す）。ja を既定に en を数シナリオ。
4. **キーボード**＝独自のキー処理が無いなら「無い」と書き、`@testing-library/user-event` のネイティブ操作で 1 シナリオ以上。
5. **非同期の落ち着かせ方**＝各手番の後に `act(async () => setTimeout 0)` を 5 回。3 回連続で緑 ・警告 0。
6. **fixture**＝React の key が重ならない入力にする（件数の表示と行の数が合っているかを凍結の前に読む）。
7. **golden が守らないものの補い**＝className ・testid ・`t("…")` の多重集合を、前後のファイル群で `grep -oE` して `diff`（式は `M52-16` 設計伝達レポート §4-1 の 7）。
8. **数え方**＝`scc` 3.7.0（`GOBIN=<scratchpad>/bin go install github.com/boyter/scc/v3@v3.7.0`）と、`M52-RESEARCH-02` §1.4 の `fnlines.js` を scratchpad へ逐語で写して使う。目安＝1 つの関数 ・部品が 150 行超 または 自身の複雑度 30 超に当たらない。
9. **行のカバレッジ**（`@vitest/coverage-v8` 4.1.12 は入った）＝`cd web && pnpm exec vitest run --coverage --coverage.include='src/<対象>/**' <テスト>`。未通過の分岐は `--coverage.reporter=json` の `coverage-final.json` の `b` が 0 の腕を `branchMap` で行へ引く。**段 0 を置いた直後に測る**（見立てで見落とした分岐が出る）。
10. **置き場**＝変更の履歴が集まる境目で切る。**`export` を持つ入口のファイルのパスは変えない**（テストの `vi.mock` ・import が指す）。途中で目安から外れたら state ごと別のフックへ移す。
11. **画面の節**＝セットプレイ自動提案は `DES-005` **§5.6 項目 12**（§5.21 は確定反撃マイリスト。`M52-16` の指示書の誤り）。
12. **（`M52-20` で追加）後片づけは `try/finally`**（シナリオが途中で例外を投げると `unmount` と差し替えの戻しが走らず、赤が連鎖する）。
13. **離脱ガードを持つ画面は `BrowserRouter` で描き、`window.history` の呼び出しを同期で記録する**（`MemoryRouter` では番人の `history.go` が観測できない。遷移を effect で記録すると、トーストとの前後が観測できない）。**遷移 ・タイマーのように「後で効く」ものは、呼んだ瞬間に記録する。**
14. **`unmount` の後にも落ち着かせる**（離脱ガードの popstate は非同期に来る＝次のシナリオを揺らす）。
15. **差し替えの層は、全経路の共通の点で選ぶ**（`fetchJSON` と素の `fetch` が混ざる画面はグローバルの `fetch`）。表に無い要求は 404 で返して記録に残す（子が読む API の漏れに気づける）。**子の部品は本物で描く**（`D-1286` (3) の薄い所）。
16. **`dom` の属性は凍結するものを列挙で書く**（`aria-*` と書くと実際より広い安全網が §6 の表に載る）。
17. **ライブラリの開発時の告知**（React Router 6 系の将来のフラグ等。プロセスで 1 回だけ出る。**【2026-12-20・`D-1446`】7 系は出さない＝golden 2 本の読み飛ばしは `M70-01` で外した**）を `console.warn` の記録から除く（`-t` で絞ると golden が変わる）。
18. **（`M52-19` で追加）DOM を描かない部品の golden**＝`dom` の代わりに、context が配る値を「前の描画から変わったキーだけ」描画ごとに `effects` へ積む。受け手のコールバックも同じ列へ。
19. **`useId` の値を golden に入れない**（プロセス全体の計数＝テストの順で変わる）。登録の id はテストの側で固定の文字列を渡す。
20. **偽のタイマーを使う部品では §5.2-5 を読み替える**（`act(async () => setTimeout 0)` は進まない。非同期の取得を持たないなら同期の `act` で落ち着く。3 回連続で緑 ・警告 0 は同じ）。
21. **`check-import-order.sh` はコミット済みのファイルだけを見る**＝段 0 のテストを新しく作ったら、コミットの後に回し直す（`node:` もサードパーティとして数えられる）。
22. **効果を持つフックへ分けるときは、効果の宣言順を保つ。** 呼ぶ順の入れ替えが素通りしたら、まず「同じ描画にまとまる入力」（同じ `act` の中で 2 つの state を変える等）を探す。
23. **分けたフックの引数に ref を渡すときは「同じ物を渡し続ける」と型の注記に書く**（依存配列に入れない ref の契約は文字でしか残らない）。**分けた後の数は分けた直後に数える**（受け渡しの行で増える）。
24. **画面の節の読み替え**＝物理入力の仕様は `DES-005` §6.4.2 〜 §6.4.4 ・§6.5 ／ §6.5.1（§5.7 はコンボ登録 ・編集。`M52-19` の指示書の誤り）。指示書の export の数は「入口のファイルの export 全部」と書く（数を写さない）。
25. **（`M52-21` で追加）API のフックを差し替えない部品の golden**＝`fetch` を `vi.spyOn` で差し替え、GET 以外の要求を `{method, url, body}` で積む（GET は子の部品が引くものとして積まない）。`sonner` の `toast` は `vi.mock` で積む。遷移はルートに場所と `state` を積む部品を置く。`focus` は `HTMLElement.prototype.focus` を包み、`scrollIntoView`（jsdom に無い）は定義するシナリオと定義しないシナリオの両方。**記録用に定義したものは `finally` で消す。**
26. **testid の無い部品で要素を引く**＝構造（`:scope > ul > li`）・`aria-*` ・`data-*` ・翻訳の文（`i18n.t(key)`）で引く。testid を足さない。
27. **注記の走査（§4-3）に「部品名だけの言及」を足す**＝`git grep -nE "\b<部品名>\b"` でコードの全体を拾い、指す中身が分けた先へ移っていないかを読む。**注記は「何を指すか」と「どこに置かれていたか」を分けて見る**（関数の頭の注記が指す要素が子の部品へ移ることがある）。
28. **破壊確認の壊し方が型の誤りを生むことがある**＝壊したら `tsc` を回して EXIT=0 を確かめてから赤を数える。
29. **（`M52-17` で追加・§5.2-5 の補い）`requestAnimationFrame` でフォーカスを動かす部品**は、`setTimeout 0` の 5 回に加えて **1 フレーム待ち、もう一度 5 回**（5 回だけでは 3 回に 1 回揺れた）。**`M52-18`（`ComboEditor`）は同じ `useFieldSequence` を通るので同じ型が要る。**
30. **制御部品の golden**＝親が value を持つ部品は `useState` で value を持つ包みで描き、`onChange` を受けたら反映する。`effects` には `onChange` の次の値を丸ごと（キーを並べた形）積む。
31. **Portal**＝確認ダイアログ ・Popover を持つ部品は `document.body` を直列化する。Radix が振る id（`aria-controls` 等）は属性に入れない。
32. **ロケールのキーの多重集合の式**＝キーを定数で渡す部品（`t(SOME_KEY)` ・`labelKey: "…"`）は `t("…")` だけでは数え漏れる（式は `M52-17` 設計伝達レポート §4-1 の 4）。
33. **差が出る入力が「データとして誤り」（min > max の定義等）しか無いとき**は、凍結する値が怪しい振る舞いでないことを確かめてから足す。**移す手段**＝基点の行の範囲をそのまま書き出すスクリプトで移すと、コメントの取りこぼしと書き順の入れ替えが起きない（字下げは手で揃える）。
34. **移した後の注記の走査の語に「同ファイル ・本ファイル ・このファイル」を入れる**（`E-871` の補い）。**完了報告の表は、段 1 の最後のコミットの後に `scc` ・`fnlines.js` を通しで回した出力から作る。**
35. **（`M52-18` で追加）CSS で隠すだけの区画（タブ）を多く持つ画面は、隠れた区画の中身を書かない**（印 `css-hidden` だけ。中にフォーカスがある区画は中身も書く）。中身は、そのパネルを開いた手番と保存の本文で見る（全部を書くと期待値が 15 MB を超えた。刈り込んで 6.6 MB）。
36. **「差し替えるのは fetch だけ」は、記録の口（トースト ・`scrollTo` ・`reload`）も差し替えることを明記して写す**（注記を書いたら `vi.mock` ・`spyOn` ・`defineProperty` を `grep` して突き合わせる）。
37. **物理入力の通し**＝キーボードの割当を `localStorage` へ置き、`PhysicalInputProvider` で包み、`fireEvent.keyDown` ／ `keyUp` を**本物の時計で同時押しの窓の後まで待って**流す（偽の時計は React Query ・デバウンス ・フレームの待ちと衝突する）。
38. **デバウンスを持つ部品は、その手番だけ実時間でデバウンスより長く待つ**（300 ms に対して 350 ms）。**保存の前の判定 ・保存の後の段が重なる入力を最初からシナリオに 1 本ずつ置く**（入れ替えの素通りを防ぐ）。
39. **閉包を持つ大きな手続き群は `create…(ctx, flow)` の形で毎回の描画で組む**と、逐語で移せて循環の参照も解ける。**`satisfies T` を通す**（`{} as T` ＋ `Object.assign` ではメンバーの返し忘れを型検査が拾わない）。
40. **走査の語に「ルート ・本部品 ・本コンポーネント ・親」を足す**（部品を分けると主語が黙って入れ替わる）。**逐語の切り出しの直後に「元の範囲の行数 ＝ 書き出した行数」を見る**（範囲の端の 1 行を落とした）。

---

## 6. 常設の golden（**`D-1160` で新設**。波が置いた出力全体の安全網）

**意図して振る舞いを変えるサブでは赤になるのが正しい。** 期待値を更新したら差分を読み、変えたい所だけが変わったことを完了報告に書く。`SUPP-001` §5.5 への行は `M52` のクローズで載せる（**★2026-11-08 載せた＝`SUPP-001` §5.5.9・`CHANGE-297`。本節が詳細の正本のまま**）。

| テスト | 置いたサブ | 凍結するもの | 赤になるサブ | 更新のコマンド |
|---|---|---|---|---|
| `TestDecodeRowGolden` | `M52-06` | 取込の検証の `Result` 全体（入力 34 行 ・設定 3 通り） | 取込の検証の規則 ・文言 ・重大度 ・順を変える | `TACPENDIUM_UPDATE_GOLDEN=1 go test <csvcore のパッケージ> -run TestDecodeRowGolden` |
| `TestSuggestForComboGolden` | `M52-07` | 提案の全フィールド ・`Truncated` ・`TotalFound` ・誤りの文言 ・読み取りと重複判定の呼ぶ順（45 通り） | 提案の規則 ・並び ・絞り込み ・打ち切り ・文言を変える | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/service/setplay/ -run TestSuggestForComboGolden` |
| `TestGetSuggestionsGolden` | `M52-08` | 53 行の要求ごとの状態 ・本文 ・サービスへ渡した `SuggestParams` 全体 ・ログ | 提案の API のクエリ ・文言 ・エラーの写しを変える ／ **`SuggestParams` のフィールドを足す ・名前を変える** | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/api/setplay/ -run TestGetSuggestionsGolden` |
| `TestListGolden` | `M52-11` | `GET /api/combos` の 54 行の要求ごとの状態 ・本文 ・サービスを呼んだ順（`List` ／ `ListSetupsByComboIDs` ／ `Count`）・`List` と `Count` に渡した `ListFilter` 全体 ・一括取得に渡した ID ・ログ（428 ・400 の各検査とその重なり ・500 ・セットプレイと総数の警告） | 一覧のクエリ ・検査の順 ・文言 ・エラーコード ・後段の順 ・警告の文言を変える ／ **`ListFilter`（`internal/repository/combo`）・`ComboResponse` ・`ListResponse` ・`SetupSummary` のフィールドを足す ・名前を変える**（本文と渡した `ListFilter` を JSON で丸ごと比べる） | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/api/combo/ -run TestListGolden` |
| `TestScanGolden` | `M52-12` | 確定反撃サーチの走査の `Tree` 全体（成立レーンのノードと順 ・始動技とレーン ・猶予 ・検証結果 ・孫コンボの全フィールド ・手動確認レーンの理由と登録済みの確定反撃）・誤りの文言 ・repo と combos の読み取りの順（21 通り） | 除外規則（a〜h ・完全除外 ・JP 除外）の判定と順 ・レーンの照合 ・もう一方のタブの PC 版の扱い ・読み取りの順を変える ／ **`Tree` 以下の型のフィールドを足す ・名前を変える** | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/service/punishfinder/ -run TestScanGolden` |
| `TestConfigUpdateGolden` | `M52-13` | `PUT /api/config` の更新の結果全体（39 ケース。返り値〔設定 ・LAN の情報 ・課題の列と順 ・再起動の要否 ・誤りの文言〕・書き戻した `config.toml` のバイト ・`.tmp` の残り ・更新後のメモリ上の設定 ・実在検査と再計算の呼ぶ順と再計算の時点のファイルの中身 ・ログ） | 設定の更新の項目 ・検証の規則 ・文言 ・課題の順 ・再起動の条件 ・環境変数で上書きした値の書き戻し方を変える ／ **`Config` にセクションやフィールドを足す ・名前を変える**（`config.toml` のバイトに出る）／ **`BurntSushi/toml` や Go の版上げ**（toml の decode の文言と OS の誤りの文言を凍結している） | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/service/config/ -run TestConfigUpdateGolden` |
| `TestResolveCharacterGolden` | `M52-14` | 表記の解決を通る生成関数の出力全体（30 ケース。**入力も凍結**＝`internal/seedgen/testdata/m52-14-resolve-input/` の jamie ・lily の CSV の写し〔元 `46e5654`〕＋ テストの中の合成の 27 行）。規則 numeric ／ srk ×〔`GenerateAliases` × 形式 4 つ ＋ `WithNoInputOnly` ／ `GenerateAliasDelta` ／ `GenerateAliasRewrite`〕と誤りの経路 2 つ。`AliasResult` の全フィールド（SQL のバイトを含む）・`RenderAliasReport` の文字列 ・`AliasRewrite` の全体 ・誤りの文言。期待値＝`internal/seedgen/testdata/m52-14-resolve-golden.json` | 表記の規則（層の当て方 ・衝突 ・予約 ・rush の合成 ・TC ／ 空中の表記 ・SA の注記）・`preset_aliases` の SQL の書き出し ・`RenderAliasReport` の文言 ・形式の定数を変える ／ **`AliasResult` ・`AliasRow` ・`UnfilledRow` ・`AliasCollision` ・`DiscardedLayerAValue` ・`AliasRewrite` のフィールドを足す ・名前を変える** ／ **固定表（`noInputDerivedTargets` ・`aerialTargets` ・`aerialExcluded`）の jamie ・lily の行 ・`moveindex` の正規化の語彙を変える**。**★データの追従（`character_data/*.csv` の変更）では赤にならない**（入力が写し。追従の合図は既存の `TestGolden_*` が出す）。依存 ・Go の版上げの文言は凍結していない | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestResolveCharacterGolden`（**★`-run` を付けずに回すと本テストの期待値も書き直される**＝既存の `assertGolden` と同じ環境変数。入力が凍結なので規則を変えていなければバイトは同じ） |
| `TestRunGolden` | `M52-15` | `cmd/seedgen` の `run` を一時ディレクトリで呼んだ結果の全体（61 ケース。誤りの文言 ・標準出力 ・標準エラー ／ 最後に在るファイルの相対パス ・サイズ ・sha256 ・SQL の先頭 3 行 ・レポートの全文）。入力＝`cmd/seedgen/testdata/character_data/` の第一波 9 キャラの写し（元 `46e5654`） | CLI の引数 ・検査の順 ・誤りと概要の文言 ・置き場の振り分け ・固定済みの拒否を変える ／ **`internal/seedgen` の生成規則 ・ヘッダの文言を変える**（生成物のバイトを sha256 で凍結＝**`M43` のデータの追従で生成規則が変わるときも赤**。`character_data/` の変更だけでは赤にならない）／ `migrationpin.Guidance` ・`ManifestPath` の文面 ／ **Go の版上げ**（OS の誤り ・`encoding/csv` の文言＝`E-874`） | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./cmd/seedgen/ -run TestRunGolden` |
| `TestMainExitGolden` | `M52-15` | `main` の終了コード ・標準出力 ・標準エラー（6 ケース。テストのバイナリを子プロセスとして起動し直して観測） | フラグを足す ・名前 ・説明文を変える（使い方の表示を全文で凍結）／ 前置き `seedgen: ` ・終了コード ／ **Go の版上げ**（`flag` の文言） | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./cmd/seedgen/ -run TestMainExitGolden` |
| `SetplaySuggestionSection golden`（`web/src/features/setplay/components/SetplaySuggestionSection.golden.test.tsx`） | `M52-16` | セットプレイ自動提案の部品の、操作の列ごと ・各手番の後の DOM の木（タグ ・testid ・状態の属性 ・入力の値 ・disabled ・focus ・自身の文言。**className は持たない**）と、外へ出したものの列（提案のフックへ渡した条件 ・中断 ・`setupApi.create` の引数 ・`invalidateQueries` のキー ・`onAdopted`。呼ぶ順のまま）。40 シナリオ（ja 36 ・en 4 ・キーボード 1）。期待値＝`web/src/features/setplay/components/testdata/setplay-suggestion-section.golden.json` | 提案の部品の表示 ・文言（ja ・en の `setplay.*` ・`setupResult.*`）・testid ・属性 ・欄の検証 ・API へ渡す条件 ・採用の保存の形 ・無効化と通知の順を変える ／ **`GetSuggestionsParams` ・`CreateSetupInput` のフィールドを足す ・名前を変える** ／ `VerifiedConditionsField` ・`SetplayLimitationNotice` ・`SetplayTargetPicker` の描画を変える。**色（className）の変更では赤にならない** | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/setplay/components/SetplaySuggestionSection.golden.test.tsx` |
| `SetupEditorPage golden`（`web/src/pages/SetupEditorPage.golden.test.tsx`） | `M52-20` | セットプレイの登録 ・編集画面の、操作の列ごと ・各手番の後の `document.body` の木（ダイアログのポータル ・離脱ガードの印を含む。タグ ・testid ・`type` ・`role` ・`aria-label` ・`aria-pressed` ・`aria-expanded` ・`aria-checked` ・`data-state` ・`placeholder` ・`href` ・`hidden` ・入力の値 ・disabled ・focus ・自身の文言。**className は持たない**）と、外へ出したものの列（`fetch` の method ・URL ・body ・トースト ・`window.history` の `pushState` ・`replaceState` ・`go` ・`location.reload` ・`invalidateQueries` のキー ・`console.warn`。呼ぶ順のまま）。**差し替えはグローバルの `fetch` だけ**（子の部品 ・フック ・i18n ・離脱ガード ・`BrowserRouter` は本物）。49 シナリオ（ja 41 ・en 8 ・キーボード 1）。期待値＝`web/src/pages/testdata/setup-editor-page.golden.json` | 登録 ・編集画面の表示 ・文言（ja ・en の `setup.*` ・`trash.*` ・`conflict.*` ・`navigationGuard.*`）・testid ・属性 ・押せない条件 ・API の URL と body（**`CreateSetupInput` ・`UpdateSetupInput` ・保存前の確認の要求のフィールドを足す ・名前を変える**）・保存 ・拒否 ・復元の後の通知と遷移の順 ・離脱ガードの番人の積み方 ／ **子として描く部品の描画を変える**（基本情報 ・レシピの入力〔仮想コントローラ ・技の一覧〕・成立条件 ・2 つのダイアログ）／ 子が読む API の要求の順を変える。**色（className）の変更では赤にならない** | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/pages/SetupEditorPage.golden.test.tsx` |
| `PhysicalInputProvider golden`（`web/src/features/physical-input/PhysicalInputProvider.golden.test.tsx`） | `M52-19` | 物理入力の provider の、操作の列ごと ・各手番の後の **context が配る値の変化**（描画ごとに変わったものだけ。`status` ・`snapshot` ・`axesBaseline` ・`padId` ・`browserKey` ・`profile` ・`source` ・`held` ・`ownerId` ・`shortcut` ・`commandMode` ・キーボードの `registered` ・`capturing` ・割当のキー ・`available`）と、受け手の面へ渡したもの（`StepCandidate` ／ `MotionCandidate` の全フィールド ・操作 ・どの面へ）を 1 本の列に呼ぶ順で。**DOM は持たない**。31 シナリオ（キーボード 8 ・ゲームパッドの差し替え 6 ・前置き 4 ・コマンドモード 4 ・モーダル 5 ・受け手の端 1 ・provider の外 1 ・**本物の `useGamepadPolling` 2**）。期待値＝`web/src/features/physical-input/testdata/physical-input-provider.golden.json` | 物理入力の判定 ・同時押しの窓 ・前置きの時間切れ ・後続の割当 ・コマンドモードの溜め方と確定 ・モーダル中の抑止 ・受け手の決め方 ・切断 ／ 面の消滅の後始末を変える ／ **`PhysicalInputContextValue` ・`HeldInput` ・`ShortcutState` ・`CommandModeState` ・`StepCandidate` ・`MotionCandidate` のフィールドを足す ・名前を変える** ／ `useKeyboardInput` ・`useGamepadPolling` ・`normalize` ・`mergeNormalized` ・`useStepDetection` の振る舞いを変える。**文言 ・色では赤にならない** | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/physical-input/PhysicalInputProvider.golden.test.tsx` |
| `PunishTree golden`（`web/src/features/punish/components/PunishTree.golden.test.tsx`） | `M52-21` | 確定反撃サーチの結果ツリーの、操作の列ごと ・各手番の後の DOM の木（タグ ・`role` ・`tabindex` ・`aria-*` ・`title` ・`placeholder` ・`data-punish-*` ・`data-i18n-data` ・入力の値 ・disabled ・focus ・自身の文言。**className は持たない**）と、外へ出したものの列（GET 以外の `fetch` の method ・URL ・本文〔採否 ・pruning ・採用 ・変換〕・`invalidateQueries` のキー ・`toast` の種類 ・文言 ・オプション ・遷移の場所と `state` ・`focus()` と `scrollIntoView` の対象とオプション。呼ぶ順のまま）。**API のフックは差し替えない**（`fetch` だけ）。48 シナリオ（ja 44 ・en 4 ・キーボード 2）。期待値＝`web/src/features/punish/components/testdata/punish-tree.golden.json` | 結果ツリーの表示 ・文言（ja ・en の `punish.*`）・属性 ・ボタンの出し分け（`punishAdoptButton` ・`PUNISH_COUNTER_HIT_TYPES`）・API へ渡す値 ・無効化とトーストの順 ・新規登録へ渡す `state` ・戻り先のフォーカスとスクロールを変える ／ **`PunishTree`（`types.ts`）以下の型 ・`MaterializeResponse` ・`PunishLockedLeadState` ・`PunishReturnTarget` のフィールドを足す ・名前を変える** ／ `PunishAttributionBadge` ・`PunishMovePresetAlias` の描画を変える。**色（className）の変更では赤にならない** | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/punish/components/PunishTree.golden.test.tsx` |
| `ComboEditorBasicFields golden`（`web/src/features/combo/components/ComboEditorBasicFields.golden.test.tsx`） | `M52-17` | コンボの登録 ・編集の「基本情報」の欄の、操作の列ごと ・各手番の後の `document.body` の DOM の木（タグ ・testid ・状態の属性〔`aria-*` ・`data-state` ・`data-seq-*` ・`tabindex` ・`title` ・`placeholder` ・`min` ・`max` ・`step` ほか〕・入力の値 ・disabled ・focus ・自身の文言。**className は持たない**。確認ダイアログとタグの候補〔Portal〕を含む）と、外へ出したものの列（`onChange` に渡した次の値〔キーを並べた形〕・`onSequenceEnd` ・`onCreateTag` ・`tagApi.list` の引数 ・キー入力の既定動作を止めたか。呼ぶ順のまま）。51 シナリオ（ja 47 ・en 4 ・キーボード 9）。期待値＝`web/src/features/combo/components/testdata/combo-editor-basic-fields.golden.json` | 基本情報の欄の表示 ・文言（ja ・en の `comboEditor.*` ・`common.*` ・`help.*` ・`situation.*` ・`fieldRequirement.*` ・`tag.selector.*` ・`myCombo.status.*` ・起き攻めの語）・testid ・属性 ・欄の並び ・数値のクランプ ・既定動作を止めるキー ・始動位置と運び量の連動 ・キャラ固有状態の書き方 ・起き攻めの連動と確認 ・マイコンボの状態のタグ ・**キーボードの順送り**を変える ／ **`BasicFieldsValue` のフィールドを足す ・名前を変える** ／ `OptionButtonGroup` ・`MassPercentInput` ・`CollapsibleFieldset` ・`TagSelector` ・`InfoMark` ・`FieldRequirementBadge` ・`ComboDraftToggleField` ・`useFieldSequence` の描画 ・振る舞いを変える。**色（className）の変更では赤にならない** | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/combo/components/ComboEditorBasicFields.golden.test.tsx` |
| `ComboEditor golden`（`web/src/features/combo/components/ComboEditor.golden.test.tsx`） | `M52-18` | コンボの登録 ・編集の画面全体の、操作の列ごと ・各手番の後の `document.body` の DOM の木（タグ ・testid ・`id` ・状態の属性 ・入力の値 ・disabled ・focus ・自身の文言。**className は持たない**。**CSS の `hidden` で隠した区画は印 `css-hidden` だけ**。Portal を含む）と、外へ出したものの列（`fetch` のメソッド ・URL ・本文 ・`invalidateQueries` のキー ・トースト ・`history` の push ／ replace ／ go ・遷移 ・`location.reload` ・`window.scrollTo` ・`console.warn`。呼ぶ順のまま）。**差し替えるのは `fetch` と記録の口（`sonner` の toast ・`window.scrollTo` ・`window.location` の reload）だけ**（子の部品 ・i18n ・`NavigationGuardProvider` ・`PhysicalInputProvider` ・`BrowserRouter` は本物）。75 シナリオ（ja 69 ・en 6 ・キーボードの割当からの通し 2 ・ネイティブ操作 1）。期待値＝`web/src/features/combo/components/testdata/combo-editor.golden.json`（6.6 MB） | コンボの登録 ・編集の表示 ・文言（ja ・en の `comboEditor.*` ・`common.*` ・`trash.*` ・`conflict.*` ・`navigationGuard.*` と子の部品が引くキー）・testid ・属性 ・区画の並び ・保存の本文（POST ・PUT ・PATCH ・重複検知 ・確定反撃の採用 ・セットプレイの紐付け ・復元）・保存の判定の順 ・遷移先 ・トースト ・離脱ガードの履歴の扱い ・競合 ・保存前の重複のダイアログの道 ・タブの移動とフォーカスを変える ／ **`CreateComboRequest` ・`UpdateMetadataRequest` ・`CheckDuplicateInput` のフィールドを足す ・名前を変える** ／ **子として描く部品（`ComboEditorBasicFields` ・`RecipeBuilder` ・`SetupRegistrationSection` ・`SetupSelectorModal` ・`ConflictDialog` ・`PreSaveDuplicateDialog` ・`DuplicateRealtimeWarning` ・`EditorTabNav` ・`ValidationDisplay` ・`PromoteToFinalButton` ・`NavigationGuardProvider` ・物理入力）の描画 ・振る舞いを変える** ／ API の層（`fetchJSON` ・`ApiError`）の要求の形を変える。**色（className）の変更では赤にならない** | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/combo/components/ComboEditor.golden.test.tsx` |

**★`ComboEditor golden` で観測できない入れ替え（6 本）**＝副作用の無い式どうし ／ 排他の分岐 ／ 同じハンドラ ・effect の中の state の更新 ／ 同時に開かないダイアログの JSX の並び ／ 互いの結果を読まない effect の並び。**`punish-not-pc-hit-type-and-invalid`（保存前の 2 つの門の順）と `punish-adopt-with-linked-setup-and-warnings`（作成の後の 3 段の順）は、ケースを減らすときも残す。** **落ち着かせ方は 5 回 ＋ 1 フレーム ＋ 5 回、リアルタイムの重複検知の手番だけ 350 ms。物理入力の 2 本は本物の時計で同時押しの窓（90 ms）を待つ。** **★`ComboEditorBasicFields golden` で観測できない入れ替え**＝フックの呼ぶ順 ／ 結果が入力に依らず同じになる書き換え。**min ・max のクランプの順は min > max の定義（`custom-inverted-range`）だけが赤にする**（データとしては誤りの合成の定義。減らすときは残す）。**落ち着かせ方は 5 回 ＋ 1 フレーム ＋ 5 回。** **★`PunishTree golden` で観測できない入れ替え**＝フォーカスの 2 つの `useEffect` の順と、入口が呼ぶ 2 つのフックの順。**`scrollIntoView` と `focus` の順 ・「変換済みの畳みを開く」と行を探す順 ・2 つのセクションの順 ・孫のコンボと変換済みの畳みの順は赤になる。** **段 0 で固定した怪しい振る舞い 2 件（followup `punish-return-focus-ignores-collapse` ・`punish-tree-silent-mutation-errors`）を直すサブでも赤になる。** **★`PhysicalInputProvider golden` で観測できない入れ替え**＝同じ呼び出しの中の state の更新と ref の書き込みの順 ・互いに読み書きの重ならない処理の順 ・同じ描画のモーダルの効果 ↔ 切断の効果。**観測しないもの＝StrictMode の下での二重の効果**（golden は張らずに描く）。**効果の順の入れ替え（受け手の id の同期 ↔ ステップの配送）と、分けた後の振り分けの順（前置き ↔ モード）は赤になる。** **★`SetupEditorPage golden` で観測できない入れ替え**＝同じコールバック ・同じ同期の区間の中の state の更新どうしと、state の更新とその state を読まない呼び出し。**保存 ・復元の成功の「トースト → 遷移」の順は赤になる。** **子を本物で描くため、`SetupRecipeEditor` ・`VirtualController` ・`VerifiedConditionsField` ・`ConflictDialog` ・`PreSaveDuplicateDialog` を変えるサブでも赤になりうる**（期待値の更新はそのサブの手番）。 **★`SetplaySuggestionSection golden` で観測できない入れ替え**＝同じ呼び出しの中の state の更新どうし（React 18 の自動のまとめ）。**`onAdopted` の中の「無効化 → 呼び手への通知」と `buildParams` の `...overrides` の位置は赤になる。** **★`TestRunGolden` ・`TestMainExitGolden` は Windows では skip する**（パスの区切りと OS の文言を Linux の形で凍結。CI は ubuntu）。 **★`TestListGolden` は外部テストパッケージ（`combo_test`）の `internal/api/combo/list_golden_test.go` にあり、期待値は `internal/api/combo/testdata/list_golden.json` である。★`TestConfigUpdateGolden` のケースを減らすときも `preset-switch-callback-error-after-persist` は残す**（再計算を「メモリ上の設定を更新した後に」呼ぶ順を守るのは事実上このケースだけ＝`D-1259`）。**★`TestScanGolden` で観測できない入れ替え**＝完全除外どうし（移動 system ・空中 ・a ・g）と、pass 2 のレーンの照合ともう一方のタブの判定（副作用の無い `continue` どうしで結果が論理積になる）。

**★`TestDecodeRowGolden` のパッケージのパスは設計卓が実装を読めないため伏せた（`comboio/csvcore` の `validate.go` と同じパッケージ＝`D-1149`）。次に触るサブが実パスで埋める。**

## 改訂履歴

| 版 | 日付 | 内容 |
|---|---|---|
| 1.0.0 | 2026-11-08 | **クローズ**（`D-1299`）。`M52-18` を受理 ・§5.2 に 35〜40 ・§6 に `ComboEditor golden` ・`SUPP-001` §5.5.9（`CHANGE-297`）。クローズ報告 `docs/handover/m52-close-report.md` |
| 0.35.0 | 2026-11-08 | `M52-17` を受理（`D-1293`・`CHANGE-296`）。§5.2 に 29〜34 ・§6 に `ComboEditorBasicFields golden`。`BasicInfoSection.tsx` 603 行（大半は移したコメント）は次の観測で見る |
| 0.34.0 | 2026-11-08 | `M52-21` を受理（`D-1292`・`CHANGE-295`）。§5.2 に 25〜28 ・§6 に `PunishTree golden` |
| 0.33.0 | 2026-11-08 | `M52-19` を受理（`D-1291`）。§5.2 に 18〜24 ・§6 に `PhysicalInputProvider golden` |
| 0.32.0 | 2026-11-08 | `M52-20` を受理（`D-1289`・`CHANGE-294`）。§5.2 に 12〜17 ・§6 に `SetupEditorPage golden` |
| 0.31.0 | 2026-11-08 | TS の波の残り 5 本 `M52-17`〜`M52-21` を発行（`D-1288`） |
| 0.30.0 | 2026-11-08 | `M52-16` を受理（`D-1287`）。§5.2 TS の波の型 ・§6 に `SetplaySuggestionSection golden` |
| 0.29.0 | 2026-11-07 | §5.1 の 4 問が決まった ・`M52-16` を発行（`D-1286`） |
| 0.28.0 | 2026-11-07 | `M52-RESEARCH-02` を受理（`D-1285`）。§5.1 に TS の波の要決定事項 4 問と推し |
| 0.27.0 | 2026-11-07 | `M52-RESEARCH-02` を発行（`D-1284`）。開発者＝TS の波は RESEARCH から |
| 0.26.0 | 2026-11-05 | `M52-15` を受理（`D-1265`）＝seedgen の波を終えた。§6 に `TestRunGolden` ・`TestMainExitGolden` |
| 0.25.0 | 2026-11-05 | `M52-14` を受理（`D-1264`）。§6 に `TestResolveCharacterGolden` ・§4 に 11（分けた後の呼び手の順 ・書き順を変えない ・凍結する入力の選び方） |
| 0.24.0 | 2026-11-04 | seedgen の波 `M52-14` ・`M52-15` を発行（`D-1260`）。§2-2 の TS の波の置き場を `M50` ・`M51-03` の後へ変えた（開発者） |
| 0.23.0 | 2026-11-04 | `M52-11` ・`12` ・`13` を受理（`D-1259`）＝Go の波を終えた。§6 に `TestListGolden` ・`TestScanGolden` ・`TestConfigUpdateGolden`。残り＝seedgen の波 ・TS の波 |
| 0.22.0 | 2026-11-04 | `M52-11` ・`12` ・`13` を発行（`D-1256`）。開発者＝Go の 3 本を先に。TS の波を `M50` の前にするか後にするかは未回答 |
| 0.21.0 | 2026-11-03 | `M52-10` を受理（`D-1255`・`CHANGE-289`）。残りの Go の波＝`api/combo` の `List` ・`punishfinder` の `Scan` ・`config` の `Update` ／ seedgen の波 ／ TS の波 |
| 0.20.0 | 2026-11-02 | `M52-10` を発行（`D-1250`）。投入は `M52-09` のマージの後 |
| 0.19.0 | 2026-11-02 | `M52-09` を受理（`D-1249`・`CHANGE-286`）。`M52-10` の材料＝設計伝達レポート §4-3 ・§4-4 |
| 0.18.0 | 2026-11-02 | `M52-09` を発行 ・`M52-10` を承認（`D-1242`）。開発者の選択＝案 A（分割と振る舞いの直しを分ける） |
| 0.17.0 | 2026-10-17 | `M52-08` を受理 ・§6 常設の golden を新設（`D-1160`） |
| 0.16.0 | 2026-10-17 | `M52-07` を受理 ・§4-10 に golden の入力の選び方を補った（`D-1157`・`M-263`） |
| 0.15.0 | 2026-10-16 | 「マージはリリースの後」を外した（`D-1154`） |
| 0.14.0 | 2026-10-16 | `M52-07` ・`M52-08` を発行（`D-1153`） |
| 0.13.0 | 2026-10-15 | `M52-06` を受理（`D-1149`）。§4-10 |
| 0.12.0 | 2026-10-13 | `M52-05` を受理 ・`M52-06` を発行（`D-1145`） |
| 0.11.0 | 2026-10-13 | `M52-04` を受理（`D-1142`） |
| 0.10.0 | 2026-10-12 | `M52-04` ・`05` を発行（`D-1141`） |
| 0.9.0 | 2026-10-12 | 是正のサブ 2 本（`M52-04` ・`05`）を §3 に置いた（`D-1139`） |
| 0.8.0 | 2026-10-12 | `M52-03` を受理（`D-1138`）。§4-3 ・§4-8 ・§4-9 |
| 0.7.0 | 2026-10-12 | `M52-03` を発行（`D-1136`） |
| 0.6.0 | 2026-10-12 | `M52-01` を受理（`D-1135`）。§4 に 7 |
| 0.5.0 | 2026-10-12 | `M52-02` を受理（`D-1133`）。§4 に 5 ・6 |
| 0.4.0 | 2026-10-12 | `M52-01` ・`M52-02` を発行（`D-1128`） |
| 0.3.0 | 2026-10-11 | §5 の 9 問すべて決定（`D-1122` ・`D-1123`）。サブ構成を確定 |
| 0.2.0 | 2026-10-11 | `M52-RESEARCH-01` の受理（`D-1121`）。§5 に要決定事項 9 件と推し ・サブ構成の見込み |
| 0.1.0 | 2026-10-11 | 初版（`D-1119`）。`M52-RESEARCH-01` を発行 |

*以上、M52-overview 0.17.0。配置 `docs/instructions/M52-overview.md`。*
