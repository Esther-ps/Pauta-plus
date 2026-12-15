# Splash Android: lockup apilado Harbor (isotipo + wordmark + PAUTA_DAILY_TAGLINE).
param(
    [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
)

Add-Type -AssemblyName System.Drawing

$Tile = [System.Drawing.Color]::FromArgb(255, 29, 76, 92)
$White = [System.Drawing.Color]::White
$MarkPlus = [System.Drawing.Color]::FromArgb(255, 140, 191, 208)
$Wordmark = $Tile
$WordmarkPlus = [System.Drawing.Color]::FromArgb(255, 90, 154, 172)
$Tagline = [System.Drawing.Color]::FromArgb(182, 26, 46, 53)

$TaglineText = "Tú decides cuándo registrar cada toma."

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

function DrawMark {
    param(
        [System.Drawing.Graphics]$Graphics,
        [single]$OriginX,
        [single]$OriginY,
        [single]$Scale
    )
    $tileSize = 108 * $Scale
    $path = Get-RoundedRectPath -X 0 -Y 0 -Width $tileSize -Height $tileSize -Radius (10 * $Scale)
    $Graphics.TranslateTransform($OriginX, $OriginY)
    $Graphics.FillPath((New-Object System.Drawing.SolidBrush $Tile), $path)
    $fontP = New-Object System.Drawing.Font (
        "IBM Plex Sans",
        (46 * $Scale),
        [System.Drawing.FontStyle]::Bold,
        [System.Drawing.GraphicsUnit]::Pixel
    )
    $fontPlus = New-Object System.Drawing.Font (
        "IBM Plex Sans",
        (21 * $Scale),
        [System.Drawing.FontStyle]::Bold,
        [System.Drawing.GraphicsUnit]::Pixel
    )
    $Graphics.DrawString("p", $fontP, (New-Object System.Drawing.SolidBrush $White), (39 * $Scale), (26 * $Scale))
    $Graphics.DrawString("+", $fontPlus, (New-Object System.Drawing.SolidBrush $MarkPlus), (63 * $Scale), (12 * $Scale))
    $fontP.Dispose()
    $fontPlus.Dispose()
    $path.Dispose()
    $Graphics.ResetTransform()
}

$width = 640
$height = 520
$bitmap = New-Object System.Drawing.Bitmap $width, $height
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$graphics.Clear([System.Drawing.Color]::Transparent)

$markScale = 2.0
$markWidth = 108 * $markScale
$markX = ($width - $markWidth) / 2
DrawMark -Graphics $graphics -OriginX $markX -OriginY 0 -Scale $markScale

$fontWord = New-Object System.Drawing.Font (
    "IBM Plex Sans",
    52,
    [System.Drawing.FontStyle]::Bold,
    [System.Drawing.GraphicsUnit]::Pixel
)
$wordmarkLabel = "pauta+"
$wordSize = $graphics.MeasureString($wordmarkLabel, $fontWord)
$wordX = ($width - $wordSize.Width) / 2
$wordY = 108 * $markScale + 28
$brushWord = New-Object System.Drawing.SolidBrush $Wordmark
$graphics.DrawString("pauta", $fontWord, $brushWord, $wordX, $wordY)
$plusSize = $graphics.MeasureString("pauta", $fontWord)
$graphics.DrawString("+", $fontWord, (New-Object System.Drawing.SolidBrush $WordmarkPlus), $wordX + $plusSize.Width - 4, $wordY - 8)

$fontTag = New-Object System.Drawing.Font (
    "IBM Plex Sans",
    22,
    [System.Drawing.FontStyle]::Regular,
    [System.Drawing.GraphicsUnit]::Pixel
)
$tagSize = $graphics.MeasureString($TaglineText, $fontTag)
$tagX = ($width - $tagSize.Width) / 2
$tagY = $wordY + 64
$graphics.DrawString($TaglineText, $fontTag, (New-Object System.Drawing.SolidBrush $Tagline), $tagX, $tagY)

$outDir = Join-Path $RepoRoot "android\app\src\main\res\drawable-nodpi"
if (-not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir | Out-Null
}
$outPath = Join-Path $outDir "splash_composite_image.png"
$bitmap.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)

$fontWord.Dispose()
$fontTag.Dispose()
$brushWord.Dispose()
$graphics.Dispose()
$bitmap.Dispose()

Write-Output "Splash composite written to $outPath"