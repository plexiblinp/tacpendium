<#
.SYNOPSIS
    公開スナップショットを公開リポジトリ `plexiblinp/tacpendium` へ一方向同期する(Windows ホスト側)。

.DESCRIPTION
    背景:
      2026-09-21 の初回公開 `v0.1.0` で、開発者は同期工程 13 段を手で打った。
      そのうち検証の段は定型であり、人力でやる必要がない。本スクリプトはその定型部分だけを引き受ける。

    ★★本スクリプトは「リリース自動化」ではない。開発者の逐語(2026-09-21):
        「全自動ではなく、私の作業は残します。」
      ⇒ public 化 / GitHub 設定変更 / tag 作成 / release 作成 / push / commit は**一切行わない**。
        最後にコマンドを**表示するだけ**であり、実行は開発者の手番である。

    ★★既定は dry-run である。`-Apply` を明示しない限り 1 バイトも書かない。
      ⇒ そのため dry-run は ZIP を**展開しない**。中身の検査もハッシュ照合も ZIP を読みながら行う。
        展開先を作るのは `-Apply` のときだけである。

    引き受ける段(devContainer 側の (1)〜(5) は `scripts/make-public-snapshot.sh` の担当):
      (6)  ZIP の SHA-256 検証
      (7)  中身の検査(.git 混入拒否・必須ファイル・件数)と、-Apply 時の展開の忠実性確認
      (8)  公開側ローカルリポジトリの remote / branch / clean 確認
      (9)  robocopy /MIR による同期(★破壊的。dry-run 既定 + 確認プロンプト)
      (10) 同期後の完全一致の確認
      (11) git diff --check と変更一覧の表示

    ★★★許可リスト(ALLOW / DENY)を PowerShell 側へ再実装しない。
      除外の正しさは devContainer 側の `check-public-snapshot.sh --verify-output` が既に見ており、
      ZIP の SHA-256 照合が「bash が検査したバイト列そのものである」ことを保証する。
      ⇒ Windows 側で除外規則を再判定する必要がない(正本の二重化はドリフトする)。
      `-RequiredFile` は「在るべきものが在るか」であって「出してよいか」ではないので、この禁則に当たらない。

    ★★robocopy の出力を文字列解析しない。
      日本語 Windows では robocopy の出力が局在化される(`*EXTRA File` → `*余分なファイル`)。
      ⇒ 判定は PowerShell 側の集合比較(相対パス + SHA-256)で行い、robocopy はコピー機関としてのみ使う。
        robocopy の出力は開発者の目のために素通しで表示する。

.PARAMETER ZipPath
    devContainer 側で `make-public-snapshot.sh --zip` が作った ZIP。

.PARAMETER ExpectedSha256
    同 ZIP の SHA-256(64 桁)。`make-public-snapshot.sh --zip` の出力に表示される値を渡す。

.PARAMETER PublicRepo
    公開側ローカルクローンの**リポジトリルート**。★`combomgr` の配下は拒否する。

.PARAMETER Apply
    ★これを付けたときだけ展開と robocopy を行う。付けなければ dry-run。

.EXAMPLE
    # まずこれを打つ(dry-run。1 バイトも書かない)
    pwsh -File .\scripts\sync-public-snapshot.ps1 -ZipPath .\public-snapshot.zip -ExpectedSha256 <64桁> -PublicRepo C:\work\tacpendium

.NOTES
    終了コード: 0=成功(dry-run 含む) / 1=失敗
    必要環境  : PowerShell 7 以上 / git / robocopy
    ★本スクリプトは作成時点で**未実走**である(公開側クローンは開発者の Windows ホストにしか無い)。
#>
[CmdletBinding(SupportsShouldProcess = $true, ConfirmImpact = 'High')]
param(
    [Parameter(Mandatory = $true)]
    [string]$ZipPath,

    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[0-9a-fA-F]{64}$')]
    [string]$ExpectedSha256,

    [Parameter(Mandatory = $true)]
    [string]$PublicRepo,

    [string]$StagingRoot,
    [string]$ExpectedOriginRepo = "plexiblinp/tacpendium",
    [string]$ExpectedBranch = "main",

    # ★「在るべきものが在るか」の表明。ALLOW / DENY ではない(上の DESCRIPTION を参照)。
    [string[]]$RequiredFile = @(
        ".github/allowed_signers",
        ".github/workflows/release.yml",
        "SECURITY.md",
        "NOTICE",
        "CONTRIBUTING.md",
        "SUPPORT.md",
        "README.md",
        "README.en.md",
        "DEVELOPMENT.md",
        "CONTRIBUTING.en.md"
    ),

    [int]$ExpectedFileCount = 0,
    [string]$PublicVersion,
    [switch]$Apply,
    [switch]$KeepStaging
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

# ZIP を読むための型を確実に解決させる(名前は .NET Framework / .NET Core で異なる)。
foreach ($assemblyName in @("System.IO.Compression.FileSystem", "System.IO.Compression.ZipFile")) {
    try { Add-Type -AssemblyName $assemblyName -ErrorAction Stop } catch { }
}
if (-not ("System.IO.Compression.ZipFile" -as [type])) {
    Write-Error "System.IO.Compression.ZipFile を読み込めませんでした。PowerShell 7 以上で実行してください。"
    exit 1
}

# ---------------------------------------------------------------------------
# 補助(★`scripts/run-scanoss-local.ps1` と同じ型。新しい型を起こさない)
# ---------------------------------------------------------------------------
function Write-Step {
    param([string]$Message)
    Write-Host "[SYNC] $Message" -ForegroundColor Cyan
}

function Stop-Run {
    param([string]$Message)
    throw "公開スナップショット同期を中止しました: $Message"
}

function Invoke-NativeRaw {
    param(
        [Parameter(Mandatory = $true)][string]$Command,
        [Parameter(Mandatory = $true)][string[]]$Arguments
    )
    $output = @(& $Command @Arguments 2>&1 | ForEach-Object { "$_" })
    return [PSCustomObject]@{ ExitCode = $LASTEXITCODE; Output = $output }
}

function Invoke-Native {
    param(
        [Parameter(Mandatory = $true)][string]$Command,
        [Parameter(Mandatory = $true)][string[]]$Arguments
    )
    $result = Invoke-NativeRaw -Command $Command -Arguments $Arguments
    if ($result.ExitCode -ne 0) {
        $detail = ($result.Output -join [Environment]::NewLine).Trim()
        Stop-Run "$Command が終了コード $($result.ExitCode) で失敗しました。`n$detail"
    }
    return $result.Output
}

function Get-Sha256 {
    param([Parameter(Mandatory = $true)][string]$Path)
    return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
}

function Get-NormalizedPath {
    param([Parameter(Mandatory = $true)][string]$Path)
    return ([IO.Path]::GetFullPath($Path)).TrimEnd([IO.Path]::DirectorySeparatorChar)
}

function Test-PathUnder {
    param(
        [Parameter(Mandatory = $true)][string]$Parent,
        [Parameter(Mandatory = $true)][string]$Child
    )
    $p = Get-NormalizedPath $Parent
    $c = Get-NormalizedPath $Child
    if ($p -eq $c) { return $true }
    return $c.StartsWith($p + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)
}

# 安全境界 12: 空変数・ドライブ直下・UNC 共有直下を拒否する。
function Assert-SafeTargetPath {
    param(
        [Parameter(Mandatory = $true)][string]$Label,
        [Parameter(Mandatory = $true)][AllowEmptyString()][string]$Path
    )
    if ([string]::IsNullOrWhiteSpace($Path)) {
        Stop-Run "$Label が空です。"
    }
    $full = [IO.Path]::GetFullPath($Path)
    $root = [IO.Path]::GetPathRoot($full)
    if ([string]::IsNullOrEmpty($root)) {
        Stop-Run "$Label が絶対パスとして解決できません: $Path"
    }
    # ★root を先に TrimEnd してはいけない。Unix では root が "/" であり、
    #   trim すると空文字になって「絶対パスでない」と誤判定する(2026-09-21 の対照で検出)。
    $sep = [IO.Path]::DirectorySeparatorChar
    if ($full.TrimEnd($sep) -eq $root.TrimEnd($sep)) {
        Stop-Run "$Label がドライブ直下 / UNC 共有直下です: $full (★/MIR の対象にしません)"
    }
    return $full.TrimEnd($sep)
}

# GitHub のリモート URL から `owner/repo` を取り出す(https / ssh:// / git@ の三形に対応)。
function Get-GitHubRepoSlug {
    param([Parameter(Mandatory = $true)][string]$Url)
    $u = $Url.Trim().TrimEnd('/')
    $u = $u -replace '\.git$', ''
    if ($u -match '^(?:https?://(?:[^@/]+@)?|ssh://(?:[^@/]+@)?|(?:[^@/:]+)@)(?<host>[^/:]+)[:/](?<owner>[^/]+)/(?<repo>[^/]+)$') {
        return ($Matches['owner'] + '/' + $Matches['repo'])
    }
    return $null
}

# ★ディレクトリを自前で歩く。`.git` の枝へは降りない(Get-ChildItem -Recurse は降りてしまう)。
#   ReparsePoint を踏まないのは robocopy の /XJ と同じ意図である。
function Get-RelativeFileMap {
    param(
        [Parameter(Mandatory = $true)][string]$Root,
        [string[]]$NoDescendName = @('.git')
    )
    $base = Get-NormalizedPath $Root
    $map = @{}
    $stack = [Collections.Generic.Stack[string]]::new()
    $stack.Push($base)
    while ($stack.Count -gt 0) {
        $dir = $stack.Pop()
        foreach ($entry in [IO.Directory]::EnumerateFileSystemEntries($dir)) {
            $attributes = [IO.File]::GetAttributes($entry)
            if ($attributes.HasFlag([IO.FileAttributes]::ReparsePoint)) { continue }
            $name = [IO.Path]::GetFileName($entry)
            if ($attributes.HasFlag([IO.FileAttributes]::Directory)) {
                if ($NoDescendName -contains $name) { continue }
                $stack.Push($entry)
                continue
            }
            $rel = ([IO.Path]::GetRelativePath($base, $entry)).Replace('\', '/')
            $map[$rel] = Get-Sha256 -Path $entry
        }
    }
    return $map
}

# ディレクトリの相対パス一覧。`$ExcludeRelative` に一致するものだけを一覧から外す
# (★名前ではなく相対パスで外す。⇒ 深い位置の `.git` は「余剰」として表に出る)。
function Get-RelativeDirList {
    param(
        [Parameter(Mandatory = $true)][string]$Root,
        [string[]]$ExcludeRelative = @(),
        [string[]]$NoDescendName = @('.git')
    )
    $base = Get-NormalizedPath $Root
    $result = [Collections.Generic.List[string]]::new()
    $stack = [Collections.Generic.Stack[string]]::new()
    $stack.Push($base)
    while ($stack.Count -gt 0) {
        $dir = $stack.Pop()
        foreach ($entry in [IO.Directory]::EnumerateDirectories($dir)) {
            $attributes = [IO.File]::GetAttributes($entry)
            if ($attributes.HasFlag([IO.FileAttributes]::ReparsePoint)) { continue }
            $name = [IO.Path]::GetFileName($entry)
            $rel = ([IO.Path]::GetRelativePath($base, $entry)).Replace('\', '/')
            if ($ExcludeRelative -notcontains $rel) { $result.Add($rel) }
            if ($NoDescendName -contains $name) { continue }
            $stack.Push($entry)
        }
    }
    # ★`return , @(...)` にしないこと。呼び出し側の `@(...)` と噛み合って入れ子になる
    #   (2026-09-21 の対照で検出。呼び出し側はすべて `@(...)` で受けるので素直に返す)。
    return @($result | Sort-Object)
}

# ★ZIP を展開せずに、中身の相対パスと SHA-256 を取る(dry-run で 1 バイトも書かないため)。
#   各エントリを復号しながら流すので、壊れた ZIP はここで落ちる。
function Get-ZipFileMap {
    param([Parameter(Mandatory = $true)][string]$Path)
    $map = @{}
    $sha = [Security.Cryptography.SHA256]::Create()
    $archive = [IO.Compression.ZipFile]::OpenRead($Path)
    try {
        foreach ($entry in $archive.Entries) {
            $rel = $entry.FullName.Replace('\', '/')
            if ($rel.EndsWith('/')) { continue }
            if ($rel.StartsWith('./')) { $rel = $rel.Substring(2) }
            if ($rel.StartsWith('/') -or $rel -match '^[A-Za-z]:' -or (($rel -split '/') -contains '..')) {
                Stop-Run "ZIP に危険なエントリ名があります: $($entry.FullName)"
            }
            $stream = $entry.Open()
            try {
                $bytes = $sha.ComputeHash($stream)
            }
            finally {
                $stream.Dispose()
            }
            $map[$rel] = [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
        }
    }
    finally {
        $archive.Dispose()
        $sha.Dispose()
    }
    return $map
}

# 同期元(ハッシュ表)と同期先の差分を出す(★robocopy の出力を解析しない)。
function Get-SyncDelta {
    param(
        [Parameter(Mandatory = $true)][hashtable]$SourceMap,
        [Parameter(Mandatory = $true)][string]$Destination,
        [Parameter(Mandatory = $true)][AllowEmptyCollection()][string[]]$SourceDir
    )
    $destMap = Get-RelativeFileMap -Root $Destination

    $added = [Collections.Generic.List[string]]::new()
    $changed = [Collections.Generic.List[string]]::new()
    foreach ($rel in ($SourceMap.Keys | Sort-Object)) {
        if (-not $destMap.ContainsKey($rel)) { $added.Add($rel); continue }
        if ($destMap[$rel] -ne $SourceMap[$rel]) { $changed.Add($rel) }
    }
    $extraFile = [Collections.Generic.List[string]]::new()
    foreach ($rel in ($destMap.Keys | Sort-Object)) {
        if (-not $SourceMap.ContainsKey($rel)) { $extraFile.Add($rel) }
    }

    $destDirs = @(Get-RelativeDirList -Root $Destination -ExcludeRelative @('.git'))
    $extraDir = @($destDirs | Where-Object { $SourceDir -notcontains $_ })

    return [PSCustomObject]@{
        SourceFileCount = $SourceMap.Count
        DestFileCount   = $destMap.Count
        Added           = @($added)
        Changed         = @($changed)
        ExtraFile       = @($extraFile)
        ExtraDir        = @($extraDir)
    }
}

# 相対ファイルパスの集合から、その親ディレクトリの集合を作る。
function Get-ParentDirSet {
    param([Parameter(Mandatory = $true)][AllowEmptyCollection()][string[]]$RelativePath)
    $set = [Collections.Generic.HashSet[string]]::new()
    foreach ($rel in $RelativePath) {
        $parts = @($rel -split '/')
        for ($i = 0; $i -lt $parts.Count - 1; $i++) {
            [void]$set.Add(($parts[0..$i] -join '/'))
        }
    }
    return @($set | Sort-Object)   # ★入れ子を避ける(上の注記と同じ理由)
}

function Show-PathList {
    param(
        [Parameter(Mandatory = $true)][string]$Title,
        [Parameter(Mandatory = $true)][AllowEmptyCollection()][string[]]$Path,
        [int]$Limit = 50
    )
    Write-Host ""
    Write-Host ("{0}: {1} 件" -f $Title, $Path.Count)
    $shown = 0
    foreach ($p in $Path) {
        if ($shown -ge $Limit) {
            Write-Host ("  ... 他 {0} 件(全数は -Verbose で出ます)" -f ($Path.Count - $Limit))
            break
        }
        Write-Host "  $p"
        $shown++
    }
    if ($Path.Count -gt $Limit) {
        foreach ($p in $Path) { Write-Verbose "  $p" }
    }
}

# ---------------------------------------------------------------------------
# 本体
# ---------------------------------------------------------------------------
$staging = $null
try {
    # --- 段 1: 前提 -------------------------------------------------------
    if ($PSVersionTable.PSVersion.Major -lt 7) {
        Stop-Run "PowerShell 7 以上で実行してください(実値: $($PSVersionTable.PSVersion))。★[IO.Path]::GetRelativePath に依存します。"
    }
    if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
        Stop-Run "git が見つかりません。Git for Windows をインストールしてください。"
    }
    if (-not (Get-Command robocopy -ErrorAction SilentlyContinue)) {
        Stop-Run "robocopy が見つかりません。"
    }

    # --- 段 2: 入力の正規化と拒否(安全境界 12 / 13) ----------------------
    if ([string]::IsNullOrWhiteSpace($ZipPath)) { Stop-Run "-ZipPath が空です。" }
    $ZipPath = [IO.Path]::GetFullPath($ZipPath)
    if (-not (Test-Path -LiteralPath $ZipPath -PathType Leaf)) {
        Stop-Run "ZIP が見つかりません: $ZipPath"
    }

    $publicRepoFull = Assert-SafeTargetPath -Label "-PublicRepo" -Path $PublicRepo
    if (-not (Test-Path -LiteralPath $publicRepoFull -PathType Container)) {
        Stop-Run "同期先が存在しません: $publicRepoFull"
    }

    if ([string]::IsNullOrWhiteSpace($StagingRoot)) {
        $StagingRoot = [IO.Path]::GetDirectoryName($ZipPath)
    }
    $stagingRootFull = Assert-SafeTargetPath -Label "-StagingRoot" -Path $StagingRoot

    # ★過去の事故(2026-09-21): 公開側リポジトリを `combomgr` の tmp/ 配下へ作ると壊れる
    #   (空リポジトリ化 / .git/objects への Permission denied)。⇒ 配下なら拒否する。
    $devRepoRoot = $null
    if (-not [string]::IsNullOrWhiteSpace($PSScriptRoot)) {
        $probe = Invoke-NativeRaw git @("-C", $PSScriptRoot, "rev-parse", "--show-toplevel")
        if ($probe.ExitCode -eq 0 -and @($probe.Output).Count -gt 0) {
            $devRepoRoot = Get-NormalizedPath ((@($probe.Output)[0]).Trim())
        }
    }
    if ($devRepoRoot -and (Test-PathUnder -Parent $devRepoRoot -Child $publicRepoFull)) {
        Stop-Run "同期先が開発リポジトリ($devRepoRoot)の配下です: $publicRepoFull`n★公開側クローンは combomgr の外の独立ディレクトリへ置いてください(2026-09-21 の事故)。"
    }
    if (Test-PathUnder -Parent $publicRepoFull -Child $stagingRootFull) {
        Stop-Run "展開先が同期先の配下です(同期で自分自身を壊します): $stagingRootFull"
    }
    # ★「同期先が展開先の*親の*配下にある」ことは拒否しない。
    #   ZIP を公開側フォルダの隣に置くのは自然な配置であり、展開先は毎回その下に作る
    #   固有のディレクトリだからである。安全境界 13 は展開先そのものと同期先で見る(段 8)。

    # 安全境界 10: 非公開 combomgr の SHA を公開側 commit message へ書かない。
    # ★破壊的操作より前に見る(同期してから版名で落ちると、直しようが無い状態で止まる)。
    if (-not [string]::IsNullOrWhiteSpace($PublicVersion)) {
        if ($PublicVersion -match '(?i)(^|[^0-9a-f])[0-9a-f]{7,}([^0-9a-f]|$)') {
            Stop-Run "-PublicVersion に commit SHA らしい 16 進トークンが含まれています: $PublicVersion`n★非公開 combomgr の SHA を公開側の履歴へ書かないでください。`n(日付だけで 7 桁以上続く版名もこの検査に当たります。その場合は -PublicVersion を省いてください。)"
        }
    }

    Write-Host ""
    Write-Host "# 公開スナップショットの同期" -ForegroundColor White
    Write-Host ""
    Write-Host "ZIP        : $ZipPath"
    Write-Host "同期先     : $publicRepoFull"
    Write-Host "展開先の親 : $stagingRootFull"
    if ($Apply) {
        Write-Host "モード     : ★APPLY(展開と robocopy を実行します)"
    }
    else {
        Write-Host "モード     : dry-run(1 バイトも書きません)"
    }
    Write-Host ""

    # --- 段 3: (6) ZIP の SHA-256 検証 ------------------------------------
    Write-Step "(6) ZIP の SHA-256 を検証しています"
    $actualSha256 = Get-Sha256 -Path $ZipPath
    if ($actualSha256 -ne $ExpectedSha256.ToLowerInvariant()) {
        Stop-Run "ZIP の SHA-256 が一致しません。`n期待値: $($ExpectedSha256.ToLowerInvariant())`n実値  : $actualSha256"
    }
    Write-Host "  SHA-256 一致: $actualSha256"

    # --- 段 4: (7) 中身の検査(★展開しない) -------------------------------
    Write-Step "(7) ZIP の中身を検査しています(★展開せずに読みます)"
    $sourceMap = Get-ZipFileMap -Path $ZipPath
    if ($sourceMap.Count -eq 0) {
        Stop-Run "ZIP にファイルが 1 件もありません(検査が空回りしています)。"
    }
    # 安全境界 5: 同期元に .git が無いこと
    $sourceGit = @($sourceMap.Keys | Where-Object { ($_ -split '/') -contains '.git' })
    if ($sourceGit.Count -gt 0) {
        Stop-Run "ZIP に .git が含まれています($($sourceGit.Count) 件)。公開スナップショットに履歴を混ぜないでください。"
    }
    if ($ExpectedFileCount -gt 0 -and $sourceMap.Count -ne $ExpectedFileCount) {
        Stop-Run "ZIP のファイル数が -ExpectedFileCount と一致しません。期待値: $ExpectedFileCount / 実値: $($sourceMap.Count)"
    }
    $missing = @($RequiredFile | Where-Object { -not $sourceMap.ContainsKey($_) })
    if ($missing.Count -gt 0) {
        Stop-Run "必須ファイルが ZIP にありません: $($missing -join ', ')"
    }
    $sourceDirs = @(Get-ParentDirSet -RelativePath @($sourceMap.Keys))
    Write-Host "  ファイル $($sourceMap.Count) 件 / ディレクトリ $($sourceDirs.Count) 件 / .git 混入なし / 必須ファイル $($RequiredFile.Count) 件すべて在り"

    # --- 段 5: (8) 同期先の検査(安全境界 1〜4・6) ------------------------
    Write-Step "(8) 同期先の公開リポジトリを検査しています"
    $insideWorkTree = Invoke-NativeRaw git @("-C", $publicRepoFull, "rev-parse", "--is-inside-work-tree")
    if ($insideWorkTree.ExitCode -ne 0 -or @($insideWorkTree.Output).Count -eq 0 -or (@($insideWorkTree.Output)[0]).Trim() -ne "true") {
        Stop-Run "同期先が Git 作業ツリーではありません: $publicRepoFull"
    }
    $topLevel = Get-NormalizedPath ((Invoke-Native git @("-C", $publicRepoFull, "rev-parse", "--show-toplevel") | Select-Object -First 1).Trim())
    if ($topLevel -ne $publicRepoFull) {
        Stop-Run "同期先がリポジトリルートではありません(サブディレクトリを /MIR の対象にしません)。ルート: $topLevel / 指定: $publicRepoFull"
    }
    if (-not (Test-Path -LiteralPath (Join-Path $publicRepoFull ".git"))) {
        Stop-Run "同期先に .git がありません: $publicRepoFull"
    }

    $originUrl = (Invoke-Native git @("-C", $publicRepoFull, "remote", "get-url", "origin") | Select-Object -First 1).Trim()
    $originSlug = Get-GitHubRepoSlug -Url $originUrl
    if ($null -eq $originSlug) {
        Stop-Run "origin の URL を解釈できませんでした: $originUrl"
    }
    if ($originSlug.ToLowerInvariant() -ne $ExpectedOriginRepo.ToLowerInvariant()) {
        Stop-Run "origin が想定外です。期待値: $ExpectedOriginRepo / 実値: $originSlug ($originUrl)"
    }

    $branch = (Invoke-Native git @("-C", $publicRepoFull, "rev-parse", "--abbrev-ref", "HEAD") | Select-Object -First 1).Trim()
    if ($branch -ne $ExpectedBranch) {
        Stop-Run "ブランチが想定外です。期待値: $ExpectedBranch / 実値: $branch"
    }

    $dirty = @(Invoke-Native git @("-C", $publicRepoFull, "status", "--porcelain"))
    $dirty = @($dirty | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
    if ($dirty.Count -gt 0) {
        Stop-Run "同期先の作業ツリーが clean ではありません。先に整理してください。`n$($dirty -join [Environment]::NewLine)"
    }
    Write-Host "  origin=$originSlug / branch=$branch / clean / .git 在り"

    # --- 段 6: (9 の前) 破壊的操作の対象を全部見せる(安全境界 11) --------
    Write-Step "(9-pre) robocopy /MIR で何が起きるかを算出しています(★出力の文字列解析はしません)"
    $delta = Get-SyncDelta -SourceMap $sourceMap -Destination $publicRepoFull -SourceDir $sourceDirs

    Write-Host ""
    Write-Host "同期元 $($delta.SourceFileCount) 件 / 同期先 $($delta.DestFileCount) 件(いずれも .git を除く)"
    Show-PathList -Title "★削除される(同期先にしかない)" -Path $delta.ExtraFile
    Show-PathList -Title "追加される" -Path $delta.Added
    Show-PathList -Title "上書きされる(内容が違う)" -Path $delta.Changed
    if ($delta.ExtraDir.Count -gt 0) {
        Show-PathList -Title "★同期先にしかないディレクトリ" -Path $delta.ExtraDir
    }

    # --- 段 7: -Apply が無ければここで終わる ------------------------------
    if (-not $Apply) {
        Write-Host ""
        Write-Host "dry-run のため、ここで終了します(★1 バイトも書いていません)。" -ForegroundColor Green
        Write-Host "内容を確認したうえで、同じコマンドへ -Apply を足して実行してください。"
        exit 0
    }

    # --- 段 8: 展開(-Apply のときだけ)と、展開の忠実性の確認 -------------
    $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
    $staging = Join-Path $stagingRootFull "public-snapshot-staging-$stamp"
    if (Test-Path -LiteralPath $staging) {
        Stop-Run "展開先が既に存在します: $staging"
    }
    # 安全境界 13: 同期元(展開先)と同期先が同一・親子なら拒否する。
    if ((Test-PathUnder -Parent $staging -Child $publicRepoFull) -or (Test-PathUnder -Parent $publicRepoFull -Child $staging)) {
        Stop-Run "同期元と同期先が同一または親子関係にあります。source=$staging / dest=$publicRepoFull"
    }
    Write-Step "ZIP を展開しています: $staging"
    New-Item -ItemType Directory -Path $staging | Out-Null
    Expand-Archive -LiteralPath $ZipPath -DestinationPath $staging -Force

    $extractedMap = Get-RelativeFileMap -Root $staging -NoDescendName @()
    if ($extractedMap.Count -ne $sourceMap.Count) {
        Stop-Run "展開ファイル数が ZIP と一致しません。ZIP: $($sourceMap.Count) / 展開: $($extractedMap.Count)"
    }
    foreach ($rel in $sourceMap.Keys) {
        if (-not $extractedMap.ContainsKey($rel)) {
            Stop-Run "展開結果に ZIP のファイルがありません: $rel"
        }
        if ($extractedMap[$rel] -ne $sourceMap[$rel]) {
            Stop-Run "展開結果の内容が ZIP と一致しません: $rel"
        }
    }
    Write-Host "  展開: $($extractedMap.Count) 件 / 全件が ZIP と SHA-256 一致"

    # --- 段 9: (9) 同期の実行(★破壊的) -----------------------------------
    $roboCommon = @("/MIR", "/XD", ".git", "/XJ", "/NP", "/NDL", "/FP", "/R:2", "/W:2")

    Write-Step "(9-pre) robocopy の dry-run(/L)を表示します(★判定には使いません。目視用)"
    & robocopy $staging $publicRepoFull @roboCommon "/L"
    $roboDryExit = $LASTEXITCODE
    Write-Host ""
    Write-Host "robocopy dry-run 終了コード: $roboDryExit (0〜7 は成功)"
    if ($roboDryExit -ge 8) {
        Stop-Run "robocopy の dry-run が終了コード $roboDryExit で失敗しました(8 以上は失敗です)。"
    }

    $shouldProcessAction = "robocopy /MIR による同期(削除 $($delta.ExtraFile.Count) 件 / 追加 $($delta.Added.Count) 件 / 上書き $($delta.Changed.Count) 件)"
    if (-not $PSCmdlet.ShouldProcess($publicRepoFull, $shouldProcessAction)) {
        Write-Host ""
        Write-Host "同期を実行しませんでした(確認で拒否、または -WhatIf)。" -ForegroundColor Yellow
        exit 0
    }

    Write-Step "(9) robocopy /MIR を実行しています"
    & robocopy $staging $publicRepoFull @roboCommon
    $roboExit = $LASTEXITCODE
    Write-Host ""
    Write-Host "robocopy 終了コード: $roboExit"
    # 安全境界 7: 0〜7 だけが成功。8 以上は失敗。
    if ($roboExit -ge 8) {
        Stop-Run "robocopy が終了コード $roboExit で失敗しました(0〜7 だけが成功です)。"
    }

    # --- 段 10: (10) 完全一致の確認(安全境界 6 / 8 / 9) ------------------
    Write-Step "(10) 同期後の完全一致を確認しています"
    if (-not (Test-Path -LiteralPath (Join-Path $publicRepoFull ".git"))) {
        Stop-Run "★同期先の .git が失われました。★手で復旧してください: $publicRepoFull"
    }
    $after = Get-SyncDelta -SourceMap $sourceMap -Destination $publicRepoFull -SourceDir $sourceDirs
    if ($after.ExtraFile.Count -ne 0) {
        Show-PathList -Title "★同期後に残った余剰ファイル" -Path $after.ExtraFile
        Stop-Run "同期後に余剰ファイルが $($after.ExtraFile.Count) 件残っています(Extra file は 0 でなければなりません)。"
    }
    if ($after.Added.Count -ne 0 -or $after.Changed.Count -ne 0) {
        Show-PathList -Title "★同期後に不足/相違が残ったファイル" -Path (@($after.Added) + @($after.Changed))
        Stop-Run "同期後も同期元と一致していません(不足 $($after.Added.Count) 件 / 相違 $($after.Changed.Count) 件)。"
    }
    if ($after.ExtraDir.Count -ne 0) {
        Show-PathList -Title "★同期後に残った余剰ディレクトリ" -Path $after.ExtraDir
        Stop-Run "同期後に .git 以外の余剰ディレクトリが $($after.ExtraDir.Count) 件残っています。"
    }
    Write-Host "  完全一致: ファイル $($after.SourceFileCount) 件 / 余剰ファイル 0 / 余剰ディレクトリは .git のみ"

    # --- 段 11: (11) 変更の確認(read-only) --------------------------------
    Write-Step "(11) 同期先の変更を確認しています(read-only)"
    $diffCheck = Invoke-NativeRaw git @("-C", $publicRepoFull, "diff", "--check")
    if ($diffCheck.ExitCode -ne 0) {
        Write-Host "★git diff --check が指摘を出しました(行末の空白・衝突マーカー等):" -ForegroundColor Yellow
        $diffCheck.Output | ForEach-Object { Write-Host "  $_" }
    }
    else {
        Write-Host "  git diff --check: 指摘なし(★未追跡の追加分は add した後に --cached で見てください)"
    }
    $status = @(Invoke-Native git @("-C", $publicRepoFull, "status", "--porcelain"))
    $status = @($status | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
    if ($status.Count -eq 0) {
        Write-Host "  変更はありません(公開側は既に同期元と同じ内容です)。"
    }
    else {
        Show-PathList -Title "同期先の変更(git status --porcelain)" -Path $status
    }

    # --- 段 12: (12)(13) ★実行しない。コマンドを表示するだけ --------------
    # ★安全境界 10 の検査は段 2 で済ませてある。ここでは雛形を組むだけ。
    $messageVersion = "<公開版>"
    if (-not [string]::IsNullOrWhiteSpace($PublicVersion)) {
        $messageVersion = $PublicVersion
    }

    Write-Host ""
    Write-Host "同期は完了しました。★ここから先は開発者の手番です(本スクリプトは実行しません)。" -ForegroundColor Green
    Write-Host ""
    Write-Host "  git -C `"$publicRepoFull`" add -A"
    Write-Host "  git -C `"$publicRepoFull`" diff --cached --check"
    Write-Host "  git -C `"$publicRepoFull`" commit -m `"Release $messageVersion`""
    Write-Host "  git -C `"$publicRepoFull`" push origin $ExpectedBranch"
    Write-Host ""
    Write-Host "★commit message へ非公開 combomgr の commit SHA を書かないこと(public-release-runbook §2.B)。"
    Write-Host "★tag 作成 / release 作成 / GitHub 設定変更 / public 化 も本スクリプトは行いません。"
    exit 0
}
catch {
    Write-Error $_.Exception.Message
    exit 1
}
finally {
    if ($staging -and (Test-Path -LiteralPath $staging)) {
        if ($KeepStaging) {
            Write-Host "展開先を残しました: $staging"
        }
        else {
            Remove-Item -LiteralPath $staging -Recurse -Force -ErrorAction SilentlyContinue
        }
    }
}
