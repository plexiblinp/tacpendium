# B2 外部調査：署名なしの Windows 向け Go 製アプリの配布（SmartScreen ／ Smart App Control ／ ウイルス対策製品）

| 項目 | 内容 |
|---|---|
| 種別 | 外部調査の結果（**外部の生成 AI の出力をそのまま収めたもの**） |
| 取得 | 2026-09-23。開発者が `/ask_external_ai` の生成したプロンプトを **ChatGPT（有料版）** に投げ、結果を設計卓へ渡した |
| 置いた人 | 設計担当 Claude（設計卓・フェーズ5 期）。ボード `D-963` |
| 用途 | **`M43` の `B2`（誤検知対策）のサブを切る材料 ／ `B1`（コード署名）を後回しにしたままでよいかの判断材料** |
| 寿命 | `B2` のサブが閉じるまで（**消すのは開発者の手番**＝`D-196`） |

> **★★読み方の注意**
>
> - **以下の本文は外部 AI の出力であり、設計卓は情報源の URL を開いて確かめていない**（設計卓は外部サイトを読まない運用）。**⇒ 本文の主張は「外部 AI がそう書いた」ものとして扱う。**
> - **★とくに次の 3 点は判断に直結するため、実装サブや説明書へ書く前に、一次情報で裏を取る**——(1) Smart App Control は個別のアプリだけを例外にできない（§1.3）／ (2) Azure Artifact Signing の Public Trust は個人だと米国・カナダ在住者のみ（§6.2）／ (3) SignPath Foundation の利用条件（§6.3）。
> - **★本文は原文のまま収めた。変えたのは強調記号の位置と改行の 4 か所だけである**（`check-md-emphasis.sh` を緑にするため。語は変えていない）。
> - 本文の「推奨」は外部 AI の推奨であり、設計卓の推しでも開発者の決定でもない。

---

# Windows向け未署名Go製デスクトップアプリ配布における
# SmartScreen・Smart App Control・ウイルス対策製品の挙動調査レポート

- **基準日**: 2026-09-23
- **対象**: 個人開発・無料配布の Windows 向け単一実行ファイル（Go製 PE32+ GUI）
- **配布形態**: GitHub Releases の ZIP
- **コード署名**: なし
- **実行形態**: 起動後にローカルWebサーバを立ち上げ、ブラウザから操作

---

## 結論

署名なしでも、多くの一般ユーザー環境では配布・実行可能です。

ただし、以下では**ユーザーが通常の「詳細情報 → 実行」で回避できず、実質的に起動不能になる可能性があります**。

- Windows 11 の **Smart App Control が On**
- 組織管理PCで **SmartScreen の警告回避がポリシーで禁止**
- Microsoft Defender / Avast / その他AVが、当該版を誤検知して隔離・遮断
- AV製品のクラウド解析が長時間保留、またはエラー状態になる

したがって、コード署名は「配布に必須」ではありませんが、
**一般ユーザーに対して安定して配布するなら事実上かなり重要**です。

---

# 1. Microsoft Defender SmartScreen

## 1.1 署名なしの新規EXEを初回実行した場合

### 要点

- 通常の SmartScreen では、未知の署名なしEXEに対して  
  「**Windows によって PC が保護されました**」等の警告が表示されます。
- 一般的な家庭用Windowsでは、ユーザーが  
  「**詳細情報 → 実行**」を選ぶことで実行できます。
- ただし企業・学校等の管理PCでは、管理者ポリシーによりユーザーの回避操作を禁止できます。

### 公式情報

Microsoft Learn  
**SmartScreen reputation for Windows app developers**  
最終更新: 2026-08-17  
https://learn.microsoft.com/ja-jp/windows/apps/package-and-deploy/smartscreen-reputation

Microsoft Learn  
**Microsoft Defender SmartScreen overview**  
参照日: 2026-09-23  
https://learn.microsoft.com/windows/security/operating-system-security/virus-and-threat-protection/microsoft-defender-smartscreen/

---

## 1.2 評判は何を単位に蓄積されるか

### 要点

Microsoft は開発者向け文書で、SmartScreen のアプリ評判に関して主に以下を示しています。

- **ファイル単位の評判**
  - 実質的にはバイナリのハッシュに対応
- **発行元単位の評判**
  - Authenticode のコード署名証明書に紐付く発行元ID

署名なしの場合は発行元を継続的に識別する手段がないため、

> **新しい版をビルドしてハッシュが変わるたびに、そのファイルは新しい未知ファイルとして評価されやすい**

という問題があります。

同じコード署名証明書で継続的に署名していれば、ファイルが変わっても
発行元評判を利用できる可能性があります。

### 配布元URLについて

SmartScreen 全体ではURL・ダウンロード履歴・普及率等も評価要素になり得ます。

ただし、

- GitHub Releases から配布している
- 前バージョンが安全だった

というだけで、新しい未署名EXEが前版のファイル評判を直接引き継ぐわけではありません。

---

## 1.3 Smart App Control

### 要点

**Smart App Control は通常の SmartScreen とは別機能です。**

Windows 11 で Smart App Control が On の場合、

1. Microsoft のクラウド評価で安全と判断できる → 実行
2. 安全と判断できない
3. 有効な署名がある → 署名・発行元を考慮
4. 信頼できる署名もない → ブロック

という方向で判定されます。

### 重要な違い

通常の SmartScreen にはユーザー側の

- 「詳細情報」
- 「実行」

があります。

しかし Microsoft は Smart App Control について、

> **個別アプリだけを例外として許可する方法はない**

と説明しています。

つまり、Smart App Control が未署名EXEをブロックした場合、

- そのアプリだけ「実行 anyway」にする
- 信頼済みに追加して1回だけ通す

といった一般ユーザー向け操作はありません。

Smart App Control 自体を Off にする必要があります。

### 公式情報

Microsoft Support  
**Smart App Control frequently asked questions**  
参照日: 2026-09-23  
https://support.microsoft.com/windows/smart-app-control-frequently-asked-questions-285ea03d-fa88-4d56-882e-6698afdb7003

Microsoft Learn  
**Smart App Control overview**  
参照日: 2026-09-23  
https://learn.microsoft.com/windows/apps/develop/smart-app-control/overview

### 有効率

**Smart App Control が実際にWindows 11利用者の何%で有効なのかについて、Microsoftが公開した信頼できる全体統計は確認できません。**

したがって割合は **不明** です。

---

# 2. Microsoft Defender ウイルス対策

## 2.1 Go製バイナリの誤検知

### 要点

Go公式FAQは、Goで生成した実行ファイルが、
特に Windows のウイルス対策ソフトから誤検知されることについて
既知の事象として説明しています。

Go側はこれを

- "common occurrence"
- "almost always a false positive"

と説明しています。

したがって、

> **Go製Windowsバイナリで誤検知が比較的起きやすいという報告は実在する**

と判断できます。

一方で、

> **Go製だから必ず検知される**

という意味ではありません。

未知ファイル、普及率、バイナリ構造、ヒューリスティック、
実行時挙動などの複数要因で判定されます。

### 公式情報

Go FAQ  
参照日: 2026-09-23  
https://go.dev/doc/faq

### 開発者・利用者報告

例: GitHub CLI の Windows 版が Microsoft Defender に誤検知された報告  
https://github.com/cli/cli/issues

Go本体のissueでも過去からWindows Defender等の誤検知報告があります。  
https://github.com/golang/go/issues

※ GitHub issue は個別報告であり、製品仕様を保証する一次資料ではありません。

---

## 2.2 Microsoftへの誤検知申請

### 窓口

Microsoft Security Intelligence  
**Submit a file for malware analysis**

https://www.microsoft.com/wdsi/filesubmission

### 開発者としての一般的な申請

- Software developer を選択
- 対象製品を指定
- ファイルをアップロード
- 「誤ってマルウェアとして検出された」旨を選択
- 検出名や状況を記載

23MB程度のEXEであれば、通常のファイル送信上限内です。

### 所要時間

Microsoftの案内では、優先度により異なります。

- Low: 自動処理中心、人間が確認しない場合あり
- Medium: 通常は数日以内のレビュー想定
- High: 緊急案件向け

ただし個人開発者向けに
**「必ずN営業日以内」等のSLAはありません。**

### 効果範囲

Microsoft はソフトウェア開発者向けFAQで、
将来版すべてを事前に安全認定するような

- permanent whitelist
- known list
- false-positive prevention program

を一般開発者向けには提供しないと説明しています。

したがって、

- 検出ロジックそのものが修正されれば次版にも効く可能性あり
- ただし別ハッシュの次版で再検出される可能性もある
- 将来版への効果は保証されない

という扱いです。

### 公式情報

Microsoft Security Intelligence  
https://www.microsoft.com/wdsi/filesubmission

Microsoft Learn  
**Software developer FAQ**  
最終更新: 2026-09-10  
https://learn.microsoft.com/defender-xdr/developer-faq

---

# 3. Avast / AVG CyberCapture

## 3.1 未知EXEの解析

### 要点

CyberCapture は、

- 未知
- まれ
- 疑わしい

ファイルを検出すると、そのファイルをロックし、
Avast Threat Labs のクラウド環境で解析します。

解析中は通常、そのファイルの実行が止められます。

### ユーザーによる回避

Avast の公式UIでは、状況によっては

**More options → Open anyway**

で実行できる場合があります。

したがって Smart App Control のように
「絶対に個別回避できない」という仕組みではありません。

### 所要時間

Avast公式では CyberCapture の解析について

> normally within a few hours

と説明しています。

つまり、

- 数十秒
- 1分程度

で終わる場合もありますが、
**数分以内で終わることは保証されません。**

ファイルサイズやクラウド解析状況によって長くなる可能性があります。

### 公式情報

Avast Support  
**Managing CyberCapture**  
更新: 2022-06-02（2026年時点でも公式サポート掲載）  
https://support.avast.com/en-ca/article/antivirus-cybercapture/

---

## 3.2 長時間保留・異常動作

### 開発者・利用者報告

2025〜2026年にも、

- 再コンパイルのたびに未知ファイル扱い
- 数秒〜数分後に安全判定
- CyberCaptureが長時間終わらない
- 特定環境でシステムが不安定になる

といったコミュニティ報告があります。

例: Avast Community  
https://community.avast.com/

これらは個別報告であり、
一般ユーザーで高確率に発生することを示す統計ではありません。

---

## 3.3 Avast / AVG の事前申請

### Avast Whitelisting Program

Avast は開発者向けに
**File Whitelisting Program** を提供しています。

- 無料
- 開発者が事前登録可能
- 専用SFTPからファイル提出
- 通常24時間以内を目安に処理

署名済みソフトウェアベンダーの場合、
条件を満たせばデジタル署名単位でのwhitelistも可能です。

### 公式情報

Avast Support  
**File Whitelisting FAQ**  
更新: 2025-07-17  
https://support.avast.com/ja-jp/article/threat-lab-file-whitelist/

Avast Support  
**Uploading files to the Avast file server**  
更新: 2025-03-25  
https://support.avast.com/en-nz/article/ftp-file-upload/

### 通常のFalse Positiveフォームとの違い

通常のFalse Positive送信フォームは、
既に誤検知されたファイル向けです。

リリース前の事前提出なら、
開発者向け Whitelisting Program の方が適切です。

AVGにも同様の仕組みがあります。

---

# 4. その他の主要ウイルス対策製品

対象:

- Norton
- Kaspersky
- ESET
- Bitdefender
- McAfee

## 結論

2025〜2026年について、

> **「署名なしのGo製GUI EXEを一律にブロックする」**

という公式ポリシーや明確な共通挙動は確認できませんでした。

したがって、
**Go + 未署名 = 主要AVすべてで実行不能**
とは言えません。

---

## ESET

ESET LiveGrid 等では、

- ファイル評判
- 初回観測
- 普及率
- 署名状態
- 証明書

などを評価します。

未知・低普及だから即マルウェアという扱いではありません。

公式情報:  
https://help.eset.com/ei_cloud/en-US/executable_details.html

---

## Bitdefender

Advanced Threat Defense は、
実行時の複数挙動を相関して判定します。

信頼できるアプリが誤ってブロックされた場合の
例外追加機能も提供されています。

公式情報:  
https://www.bitdefender.com/consumer/support/answer/2393/

---

## Kaspersky

Kaspersky Security Network の評判情報を利用し、
管理構成によっては低信頼アプリの起動を制限できます。

ただし一般家庭向け製品について、

> 未署名Goアプリを一律に実行禁止

という公式仕様は確認できませんでした。

公式例:  
https://support.kaspersky.com/

---

## McAfee

正規ソフトウェアの誤検知について、
ソフトウェアベンダーからclean fileを提出する仕組みがあります。

通常2営業日程度を案内しているケースがあります。

公式情報:  
https://www.mcafee.com/support/

---

## Norton

評判ベースの Download Insight 等があります。

ただし2025〜2026年について、

> Go製かつ未署名という理由だけで一律遮断

という明確な公式仕様は確認できませんでした。

**この点は不明／一律ブロックを裏付ける根拠なし**とします。

---

# 5. コード署名なしで取れる対策

## 5.1 ベンダーへの申請

優先度が高い対策:

1. Avast / AVG の事前Whitelisting
2. Microsoft Defender 誤検知時の開発者申請
3. VirusTotalで主要AV判定を確認
4. 問題が出たベンダーごとにFalse Positive申請

Microsoftについては、
一般開発者向けの将来版一括ホワイトリスト制度はありません。

---

## 5.2 UPX・packer・難読化

### 推奨

**UPX等の実行ファイル圧縮は使用しない方がよいです。**

Microsoftは、

- packer
- obfuscator
- 特に一般的でないpacker

がマルウェアにも頻繁に利用されるため、
誤検知・リスク評価の原因になり得ると説明しています。

23MB程度であれば、
数MBの削減のためにUPXを利用するメリットより
AV評価面のデメリットを避ける方が合理的です。

公式情報:

Microsoft Security Blog  
**Partnering with the industry to minimize false positives**  
2018-08-16  
https://www.microsoft.com/security/blog/2018/08/16/partnering-with-the-industry-to-minimize-false-positives/

---

## 5.3 デバッグ情報

Goの

- `-s`
- `-w`

等でデバッグ情報を除去すると
**誤検知が必ず減るというベンダー公式根拠は確認できません。**

バイナリ構造が変化するため検出結果も変わることはありますが、
改善・悪化の方向は保証されません。

---

## 5.4 Version Info / Manifest / Icon

Windows向けPEに以下を適切に付けることは推奨できます。

- ProductName
- FileDescription
- CompanyName / LegalCopyright
- FileVersion
- ProductVersion
- アイコン
- manifest

正規アプリとしての透明性・識別性は上がります。

ただし、

> Version Infoを入れれば誤検知が何%減る

といった定量的な公開根拠は確認できません。

**署名の代替ではありません。**

---

## 5.5 ZIPとインストーラ

### ZIP

ZIPに入れてもSmartScreenを本質的に回避できません。

ブラウザから取得したファイルには
Mark-of-the-Web（MOTW）が付くことがあり、
ZIP展開後のファイルにも由来情報が伝播する場合があります。

したがって

> ZIPだからSmartScreenに出ない

とは考えない方がよいです。

### インストーラ

未署名インストーラを導入すると、

- installer.exe
- MSI

自体が新たな未知ファイルになります。

単一EXE配布より必ず有利とは限りません。

現在の

> ZIP → 単一EXE

は、余計なインストーラ挙動を増やさないという点では
むしろシンプルです。

---

## 5.6 SHA-256の公開

**強く推奨します。**

効果:

- GitHub Release上のファイルが作者の公開物と一致することを確認可能
- 改ざん検知
- サプライチェーン事故時の調査
- ユーザーがVirusTotal等で同一ファイルを確認可能

ただし、

> SHA-256を掲載するとSmartScreen評判が上がる

という効果はありません。

---

## 5.7 VirusTotal

VirusTotal結果の掲示は、

- ユーザーへの透明性
- 誤検知の早期発見
- 複数AV製品での確認

には役立ちます。

ただし、

> VirusTotal 0/70だから各AVでブロックされない

という保証はありません。

VirusTotal自身も、
誤検知を最終的に修正できるのは各AVベンダーだと説明しています。

公式情報:  
https://docs.virustotal.com/docs/false-positive

---

# 6. コード署名を導入した場合

## 6.1 OV証明書とEV証明書

### 2024年以降の重要な変更

以前はEV Code Signing証明書について、

> SmartScreen評判を即座に得やすい

という大きなメリットがありました。

しかし Microsoft は2024年に方針を変更しました。

Microsoft Trusted Root Programでは、

- **2024年2月**  
  EV Code Signingを特別なEVとして受け入れない方向へ変更
- **2024年8月**  
  EV Code Signing向けOIDの特別扱いを終了

しました。

現在は、

> **OVもEVもSmartScreen上では基本的に同じように扱われる**

という方向です。

つまり

> EVを買えば初回からSmartScreen警告を確実に消せる

という従来の理解は、2026年現在では正しくありません。

### 公式情報

Microsoft Trusted Root Program  
https://learn.microsoft.com/security/trusted-root/program-requirements

Microsoft Learn  
**Code signing options**  
https://learn.microsoft.com/windows/apps/package-and-deploy/code-signing-options

---

## 6.2 Azure Artifact Signing
旧称: Azure Trusted Signing

### 価格

Basic:

- **9.99 USD/月**
- 月5,000署名まで
- 超過分: 0.005 USD/署名

HSMやUSBトークンを自分で管理する必要がなく、
CI/CDから利用できます。

### 個人利用の制限

2026-05-21更新のMicrosoft公式Quickstartでは、
Public Trust版の本人確認について、

- 組織: 日本を含む複数国で利用可能
- **個人: 米国・カナダ居住者のみ**

とされています。

したがって、

> **日本在住の個人開発者は2026-09-23時点でPublic Trust Artifact Signingを利用できない**

と判断します。

Private Trustには別の条件がありますが、
一般ユーザーのWindowsが最初から信頼する
公開配布用コード署名の代替にはなりません。

### 公式情報

Artifact Signing Quickstart  
最終更新: 2026-05-21  
https://learn.microsoft.com/azure/artifact-signing/quickstart

Artifact Signing SKU  
最終更新: 2026-01-08  
https://learn.microsoft.com/azure/artifact-signing/how-to-change-sku

---

## 6.3 OSS向け低コスト候補: SignPath Foundation

OSSプロジェクトで条件を満たす場合、
**SignPath Foundation** は非常に有力です。

- 無料
- OSS向けコード署名サービス
- Microsoftもコード署名選択肢として紹介

主な条件:

- OSI承認ライセンス
- ソースが公開されている
- 独自の非OSSコードを含まない
- アクティブに保守されている
- 既にリリースが存在する
- 機能が文書化されている

SignPath Foundationの証明書を利用する場合、
Windows上のPublisher表示は
開発者本人ではなく **SignPath Foundation** になります。

公式情報:  
https://signpath.org/

利用条件:  
https://signpath.org/terms.html

---

## 6.4 署名するとAvast等にも効くか

### 結論

**有利になりますが、絶対にスキャンされなくなるわけではありません。**

Avastは公式に、
信頼実績のある署名済みベンダーについて
**デジタル署名単位のwhitelisting** を提供しています。

つまり署名があれば、

> 毎版まったく別の未知ファイル

ではなく、

> 過去と同じ既知の発行元が作った新しいファイル

として扱える可能性があります。

ESET等も、

- 証明書
- 発行元
- 署名状態

を評価材料として使用します。

一方で、
署名済みマルウェアも実在するため、

> 署名がある = 無条件で安全

とはなりません。

---

# 現状の推奨運用

コード署名をすぐ導入しない場合は、以下を推奨します。

1. **UPX等のpackerを使わない**
2. **Version Info / manifest / iconを正しく設定**
3. **GitHub Actions等で再現性の高いCIビルド**
4. **各ReleaseでSHA-256を公開**
5. **GitHub Releasesを正式な唯一の配布元にする**
6. **各版をVirusTotalで確認**
7. **Avast / AVGへリリース前whitelist提出**
8. **Microsoft Defenderで誤検知された場合はSoftware Developerとして即申請**
9. **ユーザー向けにSmartScreen / Avastの警告例と対処法をFAQ化**
10. **署名導入候補としてSignPath Foundationを調査**

---

# 署名なしで配布を続けた場合に
# 起動できない利用者が出うる条件

- **Smart App Control が On**で、Microsoftクラウドが未署名版を安全と判定できない場合。
- **企業・学校管理PC**でSmartScreenの「実行」回避が禁止されている場合。
- Microsoft Defender、Avast、Norton等がその版を**誤検知し隔離・遮断**した場合。
- CyberCapture等の**クラウド解析が長時間保留・失敗**した場合。

したがって、署名なし配布でも多くの環境では利用できますが、
**全ユーザーに対する起動保証はできません。**

---

# 参考情報源

## Microsoft

- SmartScreen reputation for Windows app developers  
  https://learn.microsoft.com/ja-jp/windows/apps/package-and-deploy/smartscreen-reputation  
  最終更新: 2026-08-17

- Microsoft Defender SmartScreen overview  
  https://learn.microsoft.com/windows/security/operating-system-security/virus-and-threat-protection/microsoft-defender-smartscreen/  
  参照日: 2026-09-23

- Smart App Control FAQ  
  https://support.microsoft.com/windows/smart-app-control-frequently-asked-questions-285ea03d-fa88-4d56-882e-6698afdb7003  
  参照日: 2026-09-23

- Smart App Control overview  
  https://learn.microsoft.com/windows/apps/develop/smart-app-control/overview  
  参照日: 2026-09-23

- Submit a file for malware analysis  
  https://www.microsoft.com/wdsi/filesubmission  
  参照日: 2026-09-23

- Software developer FAQ  
  https://learn.microsoft.com/defender-xdr/developer-faq  
  最終更新: 2026-09-10

- Code signing options  
  https://learn.microsoft.com/windows/apps/package-and-deploy/code-signing-options  
  参照日: 2026-09-23

- Trusted Root Program requirements  
  https://learn.microsoft.com/security/trusted-root/program-requirements  
  参照日: 2026-09-23

- Artifact Signing Quickstart  
  https://learn.microsoft.com/azure/artifact-signing/quickstart  
  最終更新: 2026-05-21

- Artifact Signing SKU  
  https://learn.microsoft.com/azure/artifact-signing/how-to-change-sku  
  最終更新: 2026-01-08

## Go

- Go FAQ  
  https://go.dev/doc/faq  
  参照日: 2026-09-23

## Avast / AVG

- Managing CyberCapture  
  https://support.avast.com/en-ca/article/antivirus-cybercapture/  
  更新: 2022-06-02

- File Whitelisting FAQ  
  https://support.avast.com/ja-jp/article/threat-lab-file-whitelist/  
  更新: 2025-07-17

- Uploading files to Avast file server  
  https://support.avast.com/en-nz/article/ftp-file-upload/  
  更新: 2025-03-25

## VirusTotal

- False positives  
  https://docs.virustotal.com/docs/false-positive  
  参照日: 2026-09-23

## SignPath

- SignPath Foundation  
  https://signpath.org/

- Terms  
  https://signpath.org/terms.html  
  参照日: 2026-09-23
