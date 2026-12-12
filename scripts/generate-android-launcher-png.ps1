# Generates legacy mipmap PNGs for the minimalist pauta+ launcher (tile verde + p blanca + + verde).
param(
    [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
)

Add-Type -AssemblyName System.Drawing

function DrawPautaTileIcon {
    param(
        [System.Drawing.Graphics]$Graphics,
        [int]$Size,
        [bool]$DrawWhiteBackdrop = $false
    )

    if ($DrawWhiteBackdrop) {
        $Graphics.Clear([System.Drawing.Color]::White)
    } else {
        $Graphics.Clear([System.Drawing.Color]::Transparent)
    }

    $Graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $Graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    $tileLeft = $Size * (26.0 / 108.0)
    $tileTop = $Size * (26.0 / 108.0)
    $tileSize = $Size * (56.0 / 108.0)
    $radius = $Size * (10.0 / 108.0)
    $tileBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 8, 127, 112))
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($tileLeft, $tileTop, $radius * 2, $radius * 2, 180, 90)
    $path.AddArc($tileLeft + $tileSize - $radius * 2, $tileTop, $radius * 2, $radius * 2, 270, 90)
    $path.AddArc($tileLeft + $tileSize - $radius * 2, $tileTop + $tileSize - $radius * 2, $radius * 2, $radius * 2, 0, 90)
    $path.AddArc($tileLeft, $tileTop + $tileSize - $radius * 2, $radius * 2, $radius * 2, 90, 90)
    $path.CloseFigure()
    $Graphics.FillPath($tileBrush, $path)
    $tileBrush.Dispose()
    $path.Dispose()

    $scale = $Size / 108.0
    $stem = [System.Drawing.RectangleF]::new(40 * $scale, 38 * $scale, 9 * $scale, 32 * $scale)
    $white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
    $Graphics.FillRectangle($white, $stem)

    $plusGreen = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 34, 197, 94))
    $plusX = 68 * $scale
    $plusY = 46 * $scale
    $u = 8 * $scale
    $Graphics.FillRectangle($plusGreen, $plusX + $u, $plusY, $u, $u * 2.75)
    $Graphics.FillRectangle($plusGreen, $plusX, $plusY + $u, $u * 2.75, $u)

    $bowl = New-Object System.Drawing.RectangleF ((49 * $scale), (50 * $scale), (18 * $scale), (18 * $scale))
    $Graphics.FillEllipse($white, $bowl)
    $white.Dispose()
    $plusGreen.Dispose()
}

function New-PautaLauncherBitmap {
    param([int]$Size, [bool]$TransparentForeground = $false)

    $bitmap = New-Object System.Drawing.Bitmap $Size, $Size
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    DrawPautaTileIcon -Graphics $graphics -Size $Size -DrawWhiteBackdrop:(-not $TransparentForeground)
    $graphics.Dispose()
    return $bitmap
}

$densityMap = @{
    "mipmap-mdpi"    = 48
    "mipmap-hdpi"    = 72
    "mipmap-xhdpi"   = 96
    "mipmap-xxhdpi"  = 144
    "mipmap-xxxhdpi" = 192
}

$foregroundMap = @{
    "mipmap-mdpi"    = 108
    "mipmap-hdpi"    = 162
    "mipmap-xhdpi"   = 216
    "mipmap-xxhdpi"  = 324
    "mipmap-xxxhdpi" = 432
}

$resRoot = Join-Path $RepoRoot "android\app\src\main\res"

foreach ($folder in $densityMap.Keys) {
    $dir = Join-Path $resRoot $folder
    if (-not (Test-Path $dir)) { continue }
    $launcherSize = $densityMap[$folder]
    $foregroundSize = $foregroundMap[$folder]

    $launcher = New-PautaLauncherBitmap -Size $launcherSize
    $launcher.Save((Join-Path $dir "ic_launcher.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $launcher.Save((Join-Path $dir "ic_launcher_round.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $launcher.Dispose()

    $foreground = New-PautaLauncherBitmap -Size $foregroundSize -TransparentForeground $true
    $foreground.Save((Join-Path $dir "ic_launcher_foreground.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $foreground.Dispose()
}

Write-Output "Android launcher PNGs updated under $resRoot"