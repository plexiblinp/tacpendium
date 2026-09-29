# Claude Code セッション間メッセージング 外部調査 結果（2026-09-22）

| 項目 | 内容 |
|------|------|
| 文書ID | CROSS-SESSION-MESSAGING-ISSUES-REPORT |
| バージョン | **1.0.0**（2026-09-22・受領） |
| 種別 | **日付つきの単発 調査・報告**（`docs/progress/` の型。`check-doc-inventory.sh --list-allow`） |
| 調査のプロンプト | 改善レーン 束 A/B/C 仕上げセッションが `/ask_external_ai` で生成（2026-09-22。ファイルには残していない） |
| 誰が回したか | **開発者**（followup `cross-session-messaging` の前提＝「新しい機能のため、不具合・既知バグの報告が出ていないかを調べること」＝開発者指示） |
| 回答者 | **外部生成 AI**（一次情報の URL と日付を伴う。相対表示からの換算は「約」付き） |
| 調査日 | **2026-09-22** |
| 受領・登録 | 仕上げセッション（製造の立場。**★`followup-backlog.md` は編集していない**＝`D-838`。畳むのは設計卓） |
| 使う先 | `docs/process/remote-ops.md` §6.4（前提条件）／ §8 V-8 ／ followup `cross-session-messaging` の状態更新 |

---

## 0. ★本書の位置づけ（仕上げセッションが付けた枠）

**★本書は一次情報そのものではない。⇒ 一次情報の URL と日付を伴う*整理*である。引くときは §1 以降の URL を併記すること**（`M36-02` §7-1 の教訓＝二次情報を一次情報として書かない）。

### 0.1 本プロジェクトにとって決まったこと

| 問い | 答え | 根拠 |
|---|---|---|
| **V-8 (a) クラウド↔クラウドの送受信可否** | **★機能として存在しない**（機能要望が open のまま） | §5 `#92540`（約 2026-09-08・未実装） |
| **V-8 (b) マシン跨ぎのメッセージ上限** | **見つからない**。同一マシンは約 100 万字で送信側が拒否（公式）。マシン跨ぎの上限・実測は未報告 | §4 |
| `remote-ops.md` §6.4 の制約 2「`@ファイルパス` は何も添付しない」 | **仕様として確定**（2.1.251 で添付しない側へ変更＝セキュリティ上の変更） | §6 |
| 「クラウドは受信のみ」という前提 | **条件がより細かい**——「送信側が Remote Control 未接続なら返信アドレス無しで一方向」「別マシンとの会話*開始*は 2.1.225 以降」。コンテナ内⇔ホスト、WSL2⇔ネイティブ Windows は相互到達不可 | §5 仕様の補足 |
| 非推奨化 | **告知は見つからない**（2.1.224〜2.1.278 の changelog） | §6 |

### 0.2 ★運用開始の前に効いてくる注意（本書末尾「導入前に注意すべき点」の要約）

1. **「sent / delivered」は到達保証ではない**——busy な受信側・Desktop 経路でのサイレントロス報告が複数 open。⇒ 重要な連携は ACK を要求するか、repo 着地（設計伝達レポート）と併用する。**★束 A が §6.4 に書いた導線 2「本文そのものを送る」は、これで*代替*にはならず*先出し*に留まる。**
2. **名前だけで宛先を信頼しない**——同名衝突・`/rename` の伝播遅延・孤立セッションのブラックホール報告。⇒ `/rename` で一意な名前を付け、`ListAgents` で識別子を確認してから送る。
3. **権限ゲートは送信側の自己申告 ＋ モデルへの指示**——同一 OS ユーザーのプロセスは hold を回避できる（第三者検証）。⇒ `messaging-bypasses-design-desk-guard`（束 A の起票候補）の懸念は機能側の実装からも裏付けられた。
4. **無人セッションは hold の扱いを明示設定**（`crossSessionInbound` / `dialogExpiry`）。
5. **Desktop / VS Code 経路は回帰が多い**——CLI と挙動が違う。

### 0.3 決まらなかったこと

- マシン跨ぎ（devContainer ⇔ クラウド、devContainer ⇔ Windows ホスト）の送受信の**実測**は依然として無い。★ただし (a) の答えにより「クラウド↔クラウド」は測る対象から外れる。⇒ 残る実測は **同一マシン内**（設計卓と製造が同じ devContainer で動く手番）と **Remote Control 経由のマシン跨ぎ**の 2 面。

---

## 1 以降 — 外部生成 AI の回答（開発者受領・逐語）

- **調査日**: 2026-09-22
- **対象機能**: Cross-session messaging(v2.1.224 以降 / macOS・Linux・WSL2、ネイティブ Windows は v2.1.234 以降)
- **調査範囲**:
  - GitHub Issues: `anthropics/claude-code`
  - 公式ドキュメント: `https://code.claude.com/docs/en/cross-session-messaging`
  - 公式 changelog: `https://code.claude.com/docs/en/changelog`
  - GitHub Releases: `https://github.com/anthropics/claude-code/releases`
  - 第三者セキュリティ検証: `https://github.com/S3cur3Th1sSh1t/claudemessaging`
- **日付表記**: 検索結果の相対表示(「2 weeks ago」等)からの換算は「約」を付記
- **確認できない項目**: 「不明」と明記 / 該当報告なしは「見つからない」と明記

---

## 0. 前置き — 公式ドキュメント自体が「過去の不具合」を記録している

公式ページには「Before vX.Y.Z では〜だった」という形式で、修正済みの挙動が多数明記されています。これらは実質的に **公式が認めた既知バグ/回帰の一覧** として利用できます。

情報源: https://code.claude.com/docs/en/cross-session-messaging (最終確認 2026-09-22)

---

## 1. メッセージの取りこぼし・遅延・重複配送

| 概要 | 情報源 URL | 報告日 | 影響バージョン | 回避策 | 修正状況 |
|---|---|---|---|---|---|
| 受信側が busy のとき送信側は「queued」と返すが受信側のターンに注入されず、長いターン中は無期限に未読のまま(2.1.227 では届いていた) | https://github.com/anthropics/claude-code/issues/86965 | 2026-08-15 | 2.1.229(回帰: 2.1.227→2.1.229) | 受信側が idle になってから送る | 不明 |
| 受信側が中断され、その後メッセージ内容を一切知らない状態になる。送信側は成功と認識(サイレントロス) | https://github.com/anthropics/claude-code/issues/86059 | 2026-08-12 | 不明 | 不明 | 不明 |
| Desktop の `send_message` が成功を返すが受信側で turn が生成されず spin し続ける(セッション→セッションのみ。subagent 宛は正常) | https://github.com/anthropics/claude-code/issues/86279 | 2026-08-13 | Desktop | 不明 | 不明 |
| Desktop で 4 件中 0 件配送。送信側は成功表示 | https://github.com/anthropics/claude-code/issues/86014 | 2026-08-12 | 2.1.228(Desktop / Win11) | 不明 | 不明 |
| 停止中(cold)ターゲットに `delivered:true` を返した後メッセージ消失。2.1.222 までは動作 | https://github.com/anthropics/claude-code/issues/88231 | 2026-08-20 | 2.1.227〜2.1.229(回帰) | Issue 内で提案の自前 inbox + SessionStart hook | 不明 |
| Desktop ≥1.46388.2 で受信側に live turn として届かなくなった(1.24012.0 では正常) | https://github.com/anthropics/claude-code/issues/94828 | 約 2026-09-17 | Desktop 1.46388.2 / 2.110.0 | ダウングレード | 不明 |
| 短時間バーストで受信側が黙って破棄していたのに送信側は「sent」と報告 | https://code.claude.com/docs/en/cross-session-messaging | — | 〜2.1.235 | まとめて 1 通にする | **修正済み 2.1.236**(送信側で拒否) |
| `refuse` 設定の相手に送ると silent success になっていた | https://github.com/anthropics/claude-code/releases/tag/v2.1.238 | 2026-08 | 〜2.1.237 | — | **修正済み 2.1.238** |
| 受信側の権限モードポリシーで hold されたメッセージが痕跡を残さず、`SendMessage` の結果が「読まれた」ように見えた(headless 送信者) | https://code.claude.com/docs/en/changelog | 2026-09-14 | 〜2.1.270 | — | **修正済み 2.1.271** |
| stream-json(SDK)受信側で `user` フレームが stdout に出ず、返答だけが表示される | https://github.com/anthropics/claude-code/issues/91982 | 約 2026-09-01 | 不明 | 不明 | 不明 |
| Desktop 側で本文が HTML エスケープされ `encoded="1"` が付くが CLI 側でデコードされず `&` `<` `>` が壊れる | https://github.com/anthropics/claude-code/issues/88990 | 約 2026-08 下旬 | Desktop→CLI | 記号を避ける | 不明 |

### 重複配送について

- セッション間メッセージでの **重複配送の報告は見つからない**(GitHub Issues を "duplicate" / "delivered twice" 等で検索)。
- 近い報告として、subagent 宛 `SendMessage` で「キューから配送確認前に取り出されるため消失しうる」「自動開始ターンが直前に答えた message に再度答える重複処理」を指摘した Issue がある。ただしこれは 2.1.224 以前の subagent 経路であり、本機能そのものではない。
  - https://github.com/anthropics/claude-code/issues/78338 (2.1.211、2026-07-18 更新)

### 設計上の注意(仕様として取りこぼしが起こりうる)

公式 Limitations 節より:

- 受信側は送信者ごとにレート制限し、短時間の同一内容は破棄する
- 受理キューは最大 50 件
- hold は最大 100 件、超えると古い順に破棄

---

## 2. 宛先(セッション名)の取り違え・名前衝突

| 概要 | 情報源 URL | 報告日 | 影響バージョン | 回避策 | 修正状況 |
|---|---|---|---|---|---|
| 受信した `from` 属性が仕様と合わず、返信が **無関係な第三のセッションに配送** される(ListAgents も非対称) | https://github.com/anthropics/claude-code/issues/84768 | 2026-08-07 | 2.1.224 | 明示的に `/rename` した名前を使う | 不明(2.1.239 の自セッション名表示で部分改善の可能性。確認不可) |
| `/rename` 後、相手側の ListAgents が古い名前を表示し続ける(`from-name` は新名になり不一致) | https://github.com/anthropics/claude-code/issues/85064 | 2026-08-08 | 2.1.225〜2.1.226 | rename 後に 1 ターン実行 | 不明 |
| `/clear` 後に `/rename` して元会話に戻ると、破棄した会話の名前を名乗り続ける(単一プロセス) | https://github.com/anthropics/claude-code/issues/88845 | 約 2026-08 下旬 | 不明 | 再度 `/rename` | 不明 |
| ウィンドウの無い孤立セッションが同名で登録され続け、メッセージが承認不能な hold に吸い込まれる(ブラックホール) | https://github.com/anthropics/claude-code/issues/87495 | 2026-08-18 | macOS CLI | `ps` + `kill` で掃除 | 不明 |
| 別コンテナで同一 PID(pid 7)・同一プロジェクトのセッションが同じ短縮 ref `[36024e]` を得る。**誤配送はせず fail-closed** | https://github.com/anthropics/claude-code/issues/95610 | 約 2026-09-20 | 不明 | コンテナ毎に別ディレクトリ | 不明 |
| タイトルが `/` で始まるセッションが宛先指定不可・`(untitled)` 表示 | https://github.com/anthropics/claude-code/releases/tag/v2.1.239 | 2026-08 | 〜2.1.238 | — | **修正済み 2.1.239** |
| バックグラウンド化したセッションが ListAgents に「interactive の幻の双子」として二重表示され、viewer 側に配送された | https://github.com/anthropics/claude-code/releases/tag/v2.1.260 | 2026-09-03 | 〜2.1.259 | — | **修正済み 2.1.260** |
| `claude remote-control` 配下のセッションが生成名で表示される | https://code.claude.com/docs/en/changelog (2.1.268) | 2026-09-10 | 〜2.1.267 | — | **修正済み 2.1.268** |
| Desktop で自動更新後、自セッション名が別 ID の自動生成名(`engine-78` 等)に変わり `SendMessage` 不能 | https://github.com/anthropics/claude-code/issues/92258 | 約 2026-09-04 | CCD 2.1.258→2.1.260 | 不明 | 不明 |
| ListAgents が内部 ID しか返さず、ユーザーが付けたタイトルと突き合わせられない(機能要望) | https://github.com/anthropics/claude-code/issues/93515 | 約 2026-09-08 | — | — | 未実装 |

**仕様上の注意**: 公式は「同名セッションは存在しうる(旧バージョン混在や自動生成名)」「その場合は短い識別子を付けて宛先にする」と明記しており、名前だけを信頼する設計は避けるべき。

---

## 3. 権限まわりの抜け道・承認待ちの扱い

| 概要 | 情報源 URL | 報告日 | 影響バージョン | 回避策 | 修正状況 |
|---|---|---|---|---|---|
| **`from-mode`(送信側の権限モード)は送信者の自己申告** で hold ゲートを制御。同一 OS ユーザーでトークンを読める local プロセスは `from-mode="bypass"` を名乗って hold を回避可能。最後の砦はモデル側ガードレールのみ。加えて Windows の named pipe DACL に Everyone / ANONYMOUS の read が含まれる(書込不可)、承認済み未識別送信者が "trusted teammate" として framing される | https://github.com/S3cur3Th1sSh1t/claudemessaging | 公開日不明 | 不明 | 共有ホスト / RDS / 同一 UID の CI ではトークンファイルと socket 権限を監査 | 作者自身が「設計どおりの信頼境界」と評価。公式対応は不明 |
| hold 中に `dialogExpiry`(既定 5 分)が切れると破棄されるが、**受信側には試行があった記録が一切残らない**(拒否と区別不能) | https://github.com/anthropics/claude-code/issues/85679 | 2026-08-11 | 2.1.227 | `dialogExpiry: "never"` / `crossSessionInbound: accept` | 送信側通知は 2.1.271 で改善。受信側記録は不明 |
| Desktop(Win)で **auto モード送信者からの送信が黙って破棄**、bypassPermissions 送信者は届く。送信側は「sent」。6 日で 25 件のドロップを計測 | https://github.com/anthropics/claude-code/issues/92383 | 2026-09-05 | Desktop 1.46388.3 | 報告用セッションを bypass にする(権限を広げる方向なので要注意) | 不明 |
| `-p` セッションで hold されたメッセージに期限が無く、終了時も送信側に通知されなかった | https://code.claude.com/docs/en/cross-session-messaging | — | 〜2.1.224 | — | **修正済み 2.1.225** |
| Linux user namespace 内で unmapped owner への root 相当信頼が広すぎた | https://github.com/anthropics/claude-code/releases/tag/v2.1.248 | 2026-08 | 〜2.1.247 | — | **変更済み 2.1.248**(正規のシステムディレクトリに限定) |
| Desktop の `send_message` は「Allow once」しか無く常設許可不可 | https://github.com/anthropics/claude-code/issues/76714 | 2026-07-11 | Desktop | — | 不明 |
| `permissions.allow` に入れてもアプリ層の確認が毎回出る | https://github.com/anthropics/claude-code/issues/78706 | 2026-07-18 | Desktop 2.1.209 | — | 不明(stale ラベル) |

### 権限昇格について

- 「相手セッションを経由して自分では禁止された操作を実行できた」という **成功報告は見つからない**。
- 公式は「相手に自セッションで拒否された操作を頼まない」を **モデルへの指示** として実装しており、技術的強制ではない(docs: "Permission boundaries stay per-session")。
- bypassPermissions モードでも残る 2 つの cross-session 安全弁(`isolatePeerMachines` 承認、inbound の hold)は公式ドキュメントに明記あり。
  - https://code.claude.com/docs/en/permission-modes

---

## 4. 大きなメッセージでの失敗・上限の実測値

- **公式上限**: 同一マシン宛はシリアライズ後およそ **100 万文字** で送信側が拒否。拒否メッセージに正確なサイズが記載される。
  - https://code.claude.com/docs/en/cross-session-messaging
- 100 万字級で失敗した、あるいは実測した Issue は **見つからない**(GitHub Issues を "too large" / "size cap" / "million characters" 等で検索)。
- 関連する別種の上限:
  - Desktop では **人間の入力なしに 10 通送るとその後の送信が拒否** され、他セッションからの受信や scheduled wakeup ではリセットされない。自律的な報告セッションで実害。
    - https://github.com/anthropics/claude-code/issues/94000 / 約 2026-09-15 / 2.1.260・2.1.266 で確認 / 修正状況: 不明
- **コスト面の注意**: 別セッションからの受信は「入力プロンプトと同様に usage にカウント」される(公式 docs)。

---

## 5. クラウド実行セッション / 別マシンとローカル間

| 概要 | 情報源 URL | 報告日 | 影響バージョン | 回避策 | 修正状況 |
|---|---|---|---|---|---|
| 両マシンとも Remote Control 接続済みでも ListAgents に他マシンのセッションが一切出ない | https://github.com/anthropics/claude-code/issues/87154 | 2026-08-16 | 2.1.233 | 不明 | 不明 |
| RC ペアリング記録(800 件超、ほぼ offline)が期限切れにならず到達性スキャンの上限を食い潰し、**生きているセッションに届かない**。成功時も「一覧が長すぎて完全には確認できず」の注記が付く | https://github.com/anthropics/claude-code/issues/90243 | 約 2026-08-25 | 不明 | 不明 | 不明(docs は「ページ数上限で古いものは列挙されない」を仕様として記載) |
| 別マシンの offline RC セッション宛 `SendMessage` が「delivered」と読める結果を返していた | https://code.claude.com/docs/en/changelog (2.1.261) | 2026-09-04 | 〜2.1.260 | — | **修正済み 2.1.261**(「再接続まで queued」と返す) |
| RC サーバーモード / Desktop / IDE ホストで「Remote Control is not connected」と誤報告し RC peer に届かない | https://github.com/anthropics/claude-code/releases/tag/v2.1.238 | 2026-08 | 〜2.1.237 | — | **修正済み 2.1.238** |
| クラウドセッション同士の `SendMessage` は存在しない(機能要望) | https://github.com/anthropics/claude-code/issues/92540 | 約 2026-09-08 | — | — | 未実装 |
| RC 経由で自分の入力は「offline」と拒否されるのに、他セッションからのメッセージは届いて処理される | https://github.com/anthropics/claude-code/issues/95254 | 約 2026-09-18 | Win デスクトップ + モバイル | 不明 | 不明 |

**仕様の補足**: 現行 docs では「送信側が RC 未接続なら返信アドレス無しで一方向」「別マシンとの会話開始は 2.1.225 以降(それ以前は返信のみ)」と記載されており、「クラウドは受信のみ」という前提より条件が細分化されている。また、コンテナ内セッションとホストのセッションは相互到達不可、WSL2 とネイティブ Windows も相互到達不可。

---

## 6. 仕様変更・非推奨化・回帰

### 仕様変更

| 概要 | 情報源 URL | バージョン |
|---|---|---|
| 新ターンを開始するメッセージ中の `@path` が受信側でファイル / MCP リソースを **添付していた** → 添付しなくなった(セキュリティ上重要) | https://code.claude.com/docs/en/cross-session-messaging | **2.1.251** |
| 受信メッセージを全文表示 → 1 行プレビュー(`Ctrl+O` で全文、`--verbose` で全文表示) | 同上 | 2.1.247 |
| Bedrock / Vertex / Foundry 等、および feature-flag 取得オフ環境で同一マシン間メッセージが利用可能に | 同上 | 2.1.248 |
| ネイティブ Windows 対応(docs は 2.1.234、Release notes は 2.1.239 で "available" と記載。**両者に食い違いあり**) | https://github.com/anthropics/claude-code/releases/tag/v2.1.239 | 2.1.234〜2.1.239 |
| `@` メンションで宛先指定、`/config` の inbound 設定行を追加 | https://code.claude.com/docs/en/changelog (2.1.232) | 2.1.232 |
| `notify_when_idle` 追加(idle 通知の一回限りサブスクライブ) | https://github.com/anthropics/claude-code/releases/tag/v2.1.236 | 2.1.236 |
| ListAgents が自セッション名を表示、自分宛送信を明示エラーに、teammates を列挙 | https://github.com/anthropics/claude-code/releases/tag/v2.1.239 | 2.1.239 |
| subagent から他セッションへの `SendMessage` は、返信が親セッションに届くことを結果に明記 | https://github.com/anthropics/claude-code/releases/tag/v2.1.248 | 2.1.248 |
| `claude -p` 送信者への hold 通知を streamed output で提供 | https://code.claude.com/docs/en/cross-session-messaging | 2.1.271 |

### 回帰

| 概要 | 情報源 URL | 報告日 | 影響バージョン |
|---|---|---|---|
| VS Code 拡張の更新(2026-08-28)後、ListAgents / SendMessage が "No such tool available" で恒久的に消え、再起動・再インストールでも復旧せず(企業 API ゲートウェイ環境) | https://github.com/anthropics/claude-code/issues/90481 | 約 2026-09-01 | 2.1.250 / 2.1.251 |
| Desktop の Code タブで SendMessage 無効化。同じ会話をターミナルで `--resume` すると動く | https://github.com/anthropics/claude-code/issues/93089 | 約 2026-09-08 | 2.1.266(Desktop) |
| Desktop 自動更新 2.1.258→2.1.260 で peer messaging 停止 | https://github.com/anthropics/claude-code/issues/92258 | 約 2026-09-04 | 2.1.260(Desktop) |
| 配送回帰(上記 #86965 / #88231) | — | 2026-08 | 2.1.227〜2.1.229 |
| Desktop ≥1.46388.2 での配送停止(上記 #94828) | — | 約 2026-09-17 | Desktop 1.46388.2 / 2.110.0 |

### 非推奨化

- 本機能の非推奨化の告知は **見つからない**(changelog 2.1.224〜2.1.278 を確認)。

---

## 導入前に注意すべき点(まとめ)

1. **「sent / delivered」は到達保証ではない**。2.1.236・2.1.261・2.1.271 で改善されたが、Desktop 経路や busy な受信側では現在も未解決のサイレントロス報告が複数ある。重要な連携は受信側からの ACK を要求するか、ファイル / チケット等の永続経路と併用すること。
2. **名前だけで宛先を信頼しない**。同名衝突・rename の伝播遅延・孤立セッションによる誤配送 / ブラックホール報告がある。`/rename` で一意な名前を付け、`/list-agents` で作業ディレクトリと識別子を確認してから送る運用に。
3. **権限ゲートは「自己申告 + モデルへの指示」**。同一 OS ユーザー権限を持つプロセスは hold を回避できるため、共有ホスト・同一 UID の CI・RDS では socket / token の権限を監査し、不要なら managed settings で `crossSessionInbound: "refuse"` と `SendMessage` / `ListAgents` の deny を配布する。
4. **無人セッションは hold の扱いを明示設定**。`-p` ワーカーは既定 5 分で破棄され、Desktop では auto モード送信者が黙って落ちる報告がある。`crossSessionInbound` と `dialogExpiry` を明示し、Desktop の 10 通上限も考慮すること。
5. **Desktop / VS Code 経路は CLI と挙動が異なり回帰が多い**。2.1.227〜229、2.1.250〜251、2.1.260、2.1.266 で回帰報告があるため、自動更新をピン留めし、更新のたびに 2 セッション間の疎通テストを CI 的に実行することを推奨する。

---

## 付録: 参照した主要 Issue 一覧

| # | タイトル要約 | URL |
|---|---|---|
| 78338 | subagent 経路でのメッセージ消失・重複処理(2.1.211) | https://github.com/anthropics/claude-code/issues/78338 |
| 76714 | send_message が "Allow once" のみ | https://github.com/anthropics/claude-code/issues/76714 |
| 78706 | 信頼済み peer の常設許可要望 | https://github.com/anthropics/claude-code/issues/78706 |
| 84768 | 返信が無関係な第三セッションに配送 | https://github.com/anthropics/claude-code/issues/84768 |
| 85064 | `/rename` 後 ListAgents が古い名前 | https://github.com/anthropics/claude-code/issues/85064 |
| 85679 | hold 期限切れが受信側に残らない | https://github.com/anthropics/claude-code/issues/85679 |
| 86014 | 成功を返すが未配送(0/4) | https://github.com/anthropics/claude-code/issues/86014 |
| 86059 | 受信側が中断され内容を失う | https://github.com/anthropics/claude-code/issues/86059 |
| 86279 | 受信側が空ターンでハング | https://github.com/anthropics/claude-code/issues/86279 |
| 86965 | busy な受信側に注入されない(回帰) | https://github.com/anthropics/claude-code/issues/86965 |
| 87154 | 他マシンのセッションが列挙されない | https://github.com/anthropics/claude-code/issues/87154 |
| 87495 | 孤立セッションがメッセージを吸い込む | https://github.com/anthropics/claude-code/issues/87495 |
| 88231 | cold ターゲットへの `delivered:true` 詐称 | https://github.com/anthropics/claude-code/issues/88231 |
| 88845 | `/clear` + `/rename` で誤った名前を名乗る | https://github.com/anthropics/claude-code/issues/88845 |
| 88990 | HTML エスケープが CLI 側でデコードされない | https://github.com/anthropics/claude-code/issues/88990 |
| 90243 | 古い RC ペアリングが到達性スキャンを圧迫 | https://github.com/anthropics/claude-code/issues/90243 |
| 90349 | peer セッション起動 API の要望(名前衝突・誤配送に言及) | https://github.com/anthropics/claude-code/issues/90349 |
| 90481 | VS Code でツールが恒久的に消失 | https://github.com/anthropics/claude-code/issues/90481 |
| 91982 | stream-json で user フレームが出ない | https://github.com/anthropics/claude-code/issues/91982 |
| 92258 | Desktop 2.1.258→2.1.260 で peer messaging 停止 | https://github.com/anthropics/claude-code/issues/92258 |
| 92383 | auto モード送信者の送信が黙って破棄 | https://github.com/anthropics/claude-code/issues/92383 |
| 92540 | クラウド同士の SendMessage 要望 | https://github.com/anthropics/claude-code/issues/92540 |
| 93089 | Desktop Code タブで SendMessage 無効 | https://github.com/anthropics/claude-code/issues/93089 |
| 93515 | ListAgents にユーザー付与タイトルを出す要望 | https://github.com/anthropics/claude-code/issues/93515 |
| 94000 | 人間入力なし 10 通で送信停止 | https://github.com/anthropics/claude-code/issues/94000 |
| 94828 | Desktop ≥1.46388.2 で配送停止 | https://github.com/anthropics/claude-code/issues/94828 |
| 95254 | RC で自分の入力だけ offline 扱い | https://github.com/anthropics/claude-code/issues/95254 |
| 95610 | 別コンテナのセッションが同じ短縮 ref | https://github.com/anthropics/claude-code/issues/95610 |
