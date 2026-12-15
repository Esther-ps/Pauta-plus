# PNG legacy en mipmap-* (pre-adaptive y caché OEM): Azul noche #070F1F + isotipo tile #0B1733.
param(
    [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
)

Add-Type -AssemblyName System.Drawing

$Canvas = [System.Drawing.Color]::FromArgb(255, 7, 15, 31)
$Tile = [System.Drawing.Color]::FromArgb(255, 11, 23, 51)
$White = [System.Drawing.Color]::White
$MarkPlus = [System.Drawing.Color]::FromArgb(255, 232, 163, 23)

function Get-RoundedRectPath {
    param(
        [single]$X,
        [single]$Y,
        [single]$Width,
        [single]$Height,
        [single]$Radius
    )
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $Radius * 2
    $path.AddArc($X, $Y, $d, $d, 180, 90)
    $path.AddArc($X + $Width - $d, $Y, $d, $d, 270, 90)
    $path.AddArc($X + $Width - $d, $Y + $Height - $d, $d, $d, 0, 90)
    $path.AddArc($X, $Y + $Height - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function DrawMarkAt {
    param(
        [System.Drawing.Graphics]$Graphics,
        [single]$CenterX,
        [single]$CenterY,
        [single]$MarkSize
    )
    $scale = $MarkSize / 108.0
    $originX = $CenterX - ($MarkSize / 2)
    $originY = $CenterY - ($MarkSize / 2)
    $path = Get-RoundedRectPath -X $originX -Y $originY -Width $MarkSize -Height $MarkSize -Radius (10 * $scale)
    $Graphics.FillPath((New-Object System.Drawing.SolidBrush $Tile), $path)
    $fontP = New-Object System.Drawing.Font (
        "IBM Plex Sans",
        (46 * $scale),
        [System.Drawing.FontStyle]::Bold,
        [System.Drawing.GraphicsUnit]::Pixel
    )
    $fontPlus = New-Object System.Drawing.Font (
        "IBM Plex Sans",
        (21 * $scale),
        [System.Drawing.FontStyle]::Bold,
        [System.Drawing.GraphicsUnit]::Pixel
    )
    $Graphics.DrawString("p", $fontP, (New-Object System.Drawing.SolidBrush $White), $originX + (39 * $scale), $originY + (26 * $scale))
    $Graphics.DrawString("+", $fontPlus, (New-Object System.Drawing.SolidBrush $MarkPlus), $originX + (63 * $scale), $originY + (12 * $scale))
    $fontP.Dispose()
    $fontPlus.Dispose()
    $path.Dispose()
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
        $graphics.Clear($Canvas)
    }

    $markSize = [single]($Size * 0.62)
    DrawMarkAt -Graphics $graphics -CenterX ($Size / 2.0) -CenterY ($Size / 2.0) -MarkSize $markSize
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