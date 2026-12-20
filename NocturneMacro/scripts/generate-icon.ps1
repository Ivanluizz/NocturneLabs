$ErrorActionPreference = 'Stop'
$assetRoot = Join-Path (Split-Path -Parent $PSScriptRoot) 'assets'
New-Item -ItemType Directory -Force -Path $assetRoot | Out-Null
Add-Type -AssemblyName System.Drawing
$bitmap = New-Object System.Drawing.Bitmap 32, 32, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None
$graphics.Clear([System.Drawing.Color]::Transparent)
$purple = [System.Drawing.Color]::FromArgb(255, 168, 120, 210)
$deepPurple = [System.Drawing.Color]::FromArgb(255, 73, 53, 79)
$light = [System.Drawing.Color]::FromArgb(255, 220, 163, 245)
$wine = [System.Drawing.Color]::FromArgb(255, 142, 59, 83)
$catBlack = [System.Drawing.Color]::FromArgb(255, 8, 7, 13)
$purpleBrush = New-Object System.Drawing.SolidBrush $purple
$deepBrush = New-Object System.Drawing.SolidBrush $deepPurple
$lightBrush = New-Object System.Drawing.SolidBrush $light
$wineBrush = New-Object System.Drawing.SolidBrush $wine
$catBrush = New-Object System.Drawing.SolidBrush $catBlack

# Pixelated bat wings behind the cat.
$graphics.FillRectangle($deepBrush, 2, 14, 8, 4)
$graphics.FillRectangle($deepBrush, 4, 11, 6, 4)
$graphics.FillRectangle($purpleBrush, 1, 18, 10, 3)
$graphics.FillRectangle($deepBrush, 6, 21, 7, 3)
$graphics.FillRectangle($deepBrush, 22, 14, 8, 4)
$graphics.FillRectangle($deepBrush, 22, 11, 6, 4)
$graphics.FillRectangle($purpleBrush, 21, 18, 10, 3)
$graphics.FillRectangle($deepBrush, 19, 21, 7, 3)

# Ears and face silhouette.
$graphics.FillRectangle($purpleBrush, 7, 12, 7, 9)
$graphics.FillRectangle($purpleBrush, 18, 12, 7, 9)
$graphics.FillRectangle($catBrush, 9, 14, 3, 6)
$graphics.FillRectangle($catBrush, 20, 14, 3, 6)
$graphics.FillRectangle($purpleBrush, 6, 17, 20, 11)
$graphics.FillRectangle($catBrush, 8, 18, 16, 8)
$graphics.FillRectangle($catBrush, 10, 25, 12, 3)
$graphics.FillRectangle($lightBrush, 10, 20, 2, 3)
$graphics.FillRectangle($lightBrush, 20, 20, 2, 3)
$graphics.FillRectangle($wineBrush, 15, 23, 2, 2)

# Crooked witch hat with a bright pixel band.
$graphics.FillRectangle($deepBrush, 19, 1, 5, 2)
$graphics.FillRectangle($purpleBrush, 17, 3, 7, 2)
$graphics.FillRectangle($purpleBrush, 15, 5, 9, 2)
$graphics.FillRectangle($purpleBrush, 12, 7, 13, 2)
$graphics.FillRectangle($purpleBrush, 9, 9, 17, 2)
$graphics.FillRectangle($deepBrush, 6, 11, 23, 3)
$graphics.FillRectangle($purpleBrush, 7, 11, 20, 2)
$graphics.FillRectangle($lightBrush, 11, 11, 12, 1)
$graphics.FillRectangle($lightBrush, 21, 5, 2, 2)

$graphics.Dispose(); $purpleBrush.Dispose(); $deepBrush.Dispose(); $lightBrush.Dispose(); $wineBrush.Dispose(); $catBrush.Dispose()
$memory = New-Object System.IO.MemoryStream
$bitmap.Save($memory, [System.Drawing.Imaging.ImageFormat]::Png)
$bitmap.Dispose()
$png = $memory.ToArray(); $memory.Dispose()
$icon = New-Object System.IO.MemoryStream
$writer = New-Object System.IO.BinaryWriter $icon
$writer.Write([UInt16]0); $writer.Write([UInt16]1); $writer.Write([UInt16]1)
$writer.Write([byte]32); $writer.Write([byte]32); $writer.Write([byte]0); $writer.Write([byte]0)
$writer.Write([UInt16]1); $writer.Write([UInt16]32); $writer.Write([UInt32]$png.Length); $writer.Write([UInt32]22)
$writer.Write($png); $writer.Flush()
[System.IO.File]::WriteAllBytes((Join-Path $assetRoot 'nocturne.ico'), $icon.ToArray())
$writer.Dispose(); $icon.Dispose()
Write-Output (Join-Path $assetRoot 'nocturne.ico')
