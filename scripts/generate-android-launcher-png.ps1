# Generates legacy mipmap PNGs for the minimalist pauta+ launcher (green tile + p +).
param(
    [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
)

Add-Type -AssemblyName System.Drawing

function New-PautaLauncherBitmap {
    param([int]$Size, [bool]$TransparentForeground = $false)

    $bitmap = New-Object System.Drawing.Bitmap $Size, $Size
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    if ($TransparentForeground) {
        $graphics.Clear([System.Drawing.Color]::Transparent)
    } else {
        $graphics.Clear([System.Drawing.Color]::FromArgb(255, 8, 127, 112))
    }

    $emSizeP = [single]($Size * 0.40)
    $emSizePlus = [single]($Size * 0.34)
    $fontP = New-Object System.Drawing.Font ("Segoe UI", $emSizeP, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $fontPlus = New-Object System.Drawing.Font ("Segoe UI", $emSizePlus, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $white = [System.Drawing.Brushes]::White
    $plusGreen = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 34, 197, 94))

    $graphics.DrawString("p", $fontP, $white, ($Size * 0.20), ($Size * 0.16))
    $graphics.DrawString("+", $fontPlus, $plusGreen, ($Size * 0.50), ($Size * 0.18))

    $fontP.Dispose()
    $fontPlus.Dispose()
    $plusGreen.Dispose()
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