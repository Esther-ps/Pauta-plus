# Splash Android: lockup Azul noche en canvas 432×432 (zona segura circular ~2/3 del lado).
param(
    [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
)

Add-Type -AssemblyName System.Drawing

$Tile = [System.Drawing.Color]::FromArgb(255, 11, 23, 51)
$White = [System.Drawing.Color]::White
$MarkPlus = [System.Drawing.Color]::FromArgb(255, 232, 163, 23)
$Wordmark = $White
$WordmarkPlus = [System.Drawing.Color]::FromArgb(255, 232, 163, 23)
$Tagline = [System.Drawing.Color]::FromArgb(255, 168, 179, 199)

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

$size = 432
$safeInset = $size / 6
$markScale = 0.92
$markSize = 108 * $markScale
$wordPx = 40
$tagPx = 18
$gapMarkWord = 18
$gapWordTag = 12

$bitmap = New-Object System.Drawing.Bitmap $size, $size
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$graphics.Clear([System.Drawing.Color]::Transparent)

$fontWord = New-Object System.Drawing.Font (
    "IBM Plex Sans",
    $wordPx,
    [System.Drawing.FontStyle]::Bold,
    [System.Drawing.GraphicsUnit]::Pixel
)
$fontTag = New-Object System.Drawing.Font (
    "IBM Plex Sans",
    $tagPx,
    [System.Drawing.FontStyle]::Regular,
    [System.Drawing.GraphicsUnit]::Pixel
)
$fontPlus = New-Object System.Drawing.Font (
    "IBM Plex Sans",
    $wordPx,
    [System.Drawing.FontStyle]::Bold,
    [System.Drawing.GraphicsUnit]::Pixel
)

$tagFormat = New-Object System.Drawing.StringFormat
$tagFormat.Alignment = [System.Drawing.StringAlignment]::Center
$tagFormat.LineAlignment = [System.Drawing.StringAlignment]::Near

$tagBoxWidth = $size - (2 * $safeInset)
$tagMeasureRect = [System.Drawing.RectangleF]::new(0, 0, $tagBoxWidth, 200)
$tagHeight = $graphics.MeasureString($TaglineText, $fontTag, $tagMeasureRect.Size, $tagFormat).Height
$wordHeight = $graphics.MeasureString("pauta", $fontWord).Height

$blockHeight = $markSize + $gapMarkWord + $wordHeight + $gapWordTag + $tagHeight
$blockTop = [Math]::Max($safeInset, ($size - $blockHeight) / 2)

$markX = ($size - $markSize) / 2
$markY = $blockTop
DrawMark -Graphics $graphics -OriginX $markX -OriginY $markY -Scale $markScale

$wordY = $markY + $markSize + $gapMarkWord
$brushWord = New-Object System.Drawing.SolidBrush $Wordmark
$wordBase = $graphics.MeasureString("pauta", $fontWord)
$plusWidth = $graphics.MeasureString("+", $fontPlus).Width
$totalWordWidth = $wordBase.Width + $plusWidth - 3
$wordX = ($size - $totalWordWidth) / 2
$graphics.DrawString("pauta", $fontWord, $brushWord, $wordX, $wordY)
$graphics.DrawString(
    "+",
    $fontPlus,
    (New-Object System.Drawing.SolidBrush $WordmarkPlus),
    $wordX + $wordBase.Width - 3,
    $wordY - 8
)

$tagRect = [System.Drawing.RectangleF]::new($safeInset, $wordY + $wordHeight + $gapWordTag, $tagBoxWidth, $tagHeight + 8)
$brushTag = New-Object System.Drawing.SolidBrush $Tagline
$graphics.DrawString($TaglineText, $fontTag, $brushTag, $tagRect, $tagFormat)

$outDir = Join-Path $RepoRoot "android\app\src\main\res\drawable-nodpi"
if (-not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir | Out-Null
}
$outPath = Join-Path $outDir "splash_composite_image.png"
$bitmap.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)

$fontWord.Dispose()
$fontTag.Dispose()
$fontPlus.Dispose()
$brushWord.Dispose()
$brushTag.Dispose()
$tagFormat.Dispose()
$graphics.Dispose()
$bitmap.Dispose()

Write-Output "Splash icon (432x432) written to $outPath"