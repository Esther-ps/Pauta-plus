# Generates legacy mipmap PNGs: fondo Azul noche #0B1733 + «p» + «+» (coords. public/brand/pauta-mark.svg).
param(
    [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
)

Add-Type -AssemblyName System.Drawing

function DrawPPlusGlyph {
    param(
        [System.Drawing.Graphics]$Graphics,
        [int]$Size
    )

    $scale = $Size / 108.0
    $white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
    $plusAccent = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 232, 163, 23))
    $fontP = New-Object System.Drawing.Font (
        "Segoe UI",
        [single](46 * $scale),
        [System.Drawing.FontStyle]::Bold,
        [System.Drawing.GraphicsUnit]::Pixel
    )
    $fontPlus = New-Object System.Drawing.Font (
        "Segoe UI",
        [single](21 * $scale),
        [System.Drawing.FontStyle]::Bold,
        [System.Drawing.GraphicsUnit]::Pixel
    )
    $Graphics.DrawString("p", $fontP, $white, (39 * $scale), (26 * $scale))
    $Graphics.DrawString("+", $fontPlus, $plusAccent, (63 * $scale), (26 * $scale))
    $fontP.Dispose()
    $fontPlus.Dispose()
    $white.Dispose()
    $plusAccent.Dispose()
}

function New-PautaLauncherBitmap {
    param([int]$Size, [bool]$TransparentForeground = $false)

    $bitmap = New-Object System.Drawing.Bitmap $Size, $Size
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    if ($TransparentForeground) {
        $graphics.Clear([System.Drawing.Color]::Transparent)
    } else {
        $graphics.Clear([System.Drawing.Color]::FromArgb(255, 11, 23, 51))
    }

    DrawPPlusGlyph -Graphics $graphics -Size $Size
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