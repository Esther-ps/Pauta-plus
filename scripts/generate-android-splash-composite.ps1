# Splash Android: isotipo centrado en canvas 432×432, dentro del círculo de diámetro 2/3 del lado.
param(
    [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
)

Add-Type -AssemblyName System.Drawing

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
$safeDiameter = $size * 2 / 3
$markSide = $safeDiameter / [Math]::Sqrt(2)
$markScale = $markSide / 108

$bitmap = New-Object System.Drawing.Bitmap $size, $size
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$graphics.Clear([System.Drawing.Color]::Transparent)

$origin = ($size - $markSide) / 2
DrawMark -Graphics $graphics -OriginX $origin -OriginY $origin -Scale $markScale

$outDir = Join-Path $RepoRoot "android\app\src\main\res\drawable-nodpi"
if (-not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir | Out-Null
}
$outPath = Join-Path $outDir "splash_composite_image.png"
$bitmap.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)

$graphics.Dispose()
$bitmap.Dispose()

Write-Output "Splash icon (432x432) written to $outPath"
