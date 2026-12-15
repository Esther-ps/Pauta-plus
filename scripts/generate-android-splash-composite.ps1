# Splash Android: lockup Azul noche en canvas cuadrado (zona segura del animated icon ~432px).
param(
    [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
)

Add-Type -AssemblyName System.Drawing

$Tile = [System.Drawing.Color]::FromArgb(255, 11, 23, 51)
$White = [System.Drawing.Color]::White
$MarkPlus = [System.Drawing.Color]::FromArgb(255, 232, 163, 23)
$Wordmark = $White
$WordmarkPlus = [System.Drawing.Color]::FromArgb(255, 232, 163, 23)
$Tagline = [System.Drawing.Color]::FromArgb(182, 168, 179, 199)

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

# Cuadrado recomendado para windowSplashScreenAnimatedIcon (evita recorte al escalar).
$size = 432
$bitmap = New-Object System.Drawing.Bitmap $size, $size
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$graphics.Clear([System.Drawing.Color]::Transparent)

$markScale = 1.0
$markWidth = 108 * $markScale
$markX = ($size - $markWidth) / 2
$markY = 28
DrawMark -Graphics $graphics -OriginX $markX -OriginY $markY -Scale $markScale

$fontWord = New-Object System.Drawing.Font (
    "IBM Plex Sans",
    34,
    [System.Drawing.FontStyle]::Bold,
    [System.Drawing.GraphicsUnit]::Pixel
)
$wordY = $markY + (108 * $markScale) + 18
$brushWord = New-Object System.Drawing.SolidBrush $Wordmark
$wordBase = $graphics.MeasureString("pauta", $fontWord)
$totalWord = $graphics.MeasureString("pauta+", $fontWord)
$wordX = ($size - $totalWord.Width) / 2
$graphics.DrawString("pauta", $fontWord, $brushWord, $wordX, $wordY)
$graphics.DrawString("+", $fontWord, (New-Object System.Drawing.SolidBrush $WordmarkPlus), $wordX + $wordBase.Width - 3, $wordY - 6)

$fontTag = New-Object System.Drawing.Font (
    "IBM Plex Sans",
    15,
    [System.Drawing.FontStyle]::Regular,
    [System.Drawing.GraphicsUnit]::Pixel
)
$tagRect = [System.Drawing.RectangleF]::new(24, $wordY + 42, $size - 48, 120)
$tagFormat = New-Object System.Drawing.StringFormat
$tagFormat.Alignment = [System.Drawing.StringAlignment]::Center
$tagFormat.LineAlignment = [System.Drawing.StringAlignment]::Near
$brushTag = New-Object System.Drawing.SolidBrush $Tagline
$graphics.DrawString($TaglineText, $fontTag, $brushTag, $tagRect, $tagFormat)
$brushTag.Dispose()

$outDir = Join-Path $RepoRoot "android\app\src\main\res\drawable-nodpi"
if (-not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir | Out-Null
}
$outPath = Join-Path $outDir "splash_composite_image.png"
$bitmap.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)

$fontWord.Dispose()
$fontTag.Dispose()
$brushWord.Dispose()
$tagFormat.Dispose()
$graphics.Dispose()
$bitmap.Dispose()

Write-Output "Splash icon (432x432) written to $outPath"