# Isolated Windows OCR benchmark. The only images are drawn from the fixed
# fixture list. No desktop access, clipboard, files from the user or network.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrResult,Windows.Foundation,ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null = [Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]
$language = [Windows.Globalization.Language]::new("zh-Hans-CN")
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($language)
if (!$engine) { throw "The Simplified Chinese OCR language is unavailable." }
$method = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq "AsTask" -and $_.IsGenericMethod -and $_.GetParameters().Length -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation' + [char]96 + '1'
} | Select-Object -First 1
$asTask = $method.MakeGenericMethod([Windows.Media.Ocr.OcrResult])
$cases = Get-Content -LiteralPath (Join-Path $PSScriptRoot "windows-ocr.json") -Raw -Encoding UTF8 | ConvertFrom-Json
$folder = Join-Path (Split-Path $PSScriptRoot -Parent) "coverage\synthetic-ocr"
$null = [IO.Directory]::CreateDirectory($folder)
foreach ($sample in $cases) {
  foreach ($size in 12, 20, 32) {
    foreach ($dark in $false, $true) {
      $image = [Drawing.Bitmap]::new(360,84,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
      $graphics = [Drawing.Graphics]::FromImage($image)
      $font = [Drawing.Font]::new("Microsoft YaHei UI",$size,[Drawing.FontStyle]::Regular,[Drawing.GraphicsUnit]::Pixel)
      try {
        $graphics.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit
        $graphics.Clear($(if ($dark) {[Drawing.Color]::Black} else {[Drawing.Color]::White}))
        $brush = if ($dark) {[Drawing.Brushes]::White} else {[Drawing.Brushes]::Black}
        $graphics.DrawString($sample.text,$font,$brush,18,16)
        $graphics.Flush()
        $file = "{0}-{1}-{2}.png" -f [int]$sample.id,$size,[int]$dark
        $image.Save((Join-Path $folder $file),[Drawing.Imaging.ImageFormat]::Png)
        $data = $image.LockBits([Drawing.Rectangle]::new(0,0,360,84),[Drawing.Imaging.ImageLockMode]::ReadOnly,$image.PixelFormat)
        try {
          $bytes = [byte[]]::new(360*84*4)
          [Runtime.InteropServices.Marshal]::Copy($data.Scan0,$bytes,0,$bytes.Length)
        } finally { $image.UnlockBits($data) }
        $buffer = [System.Runtime.InteropServices.WindowsRuntime.WindowsRuntimeBufferExtensions]::AsBuffer($bytes)
        $bitmap = [Windows.Graphics.Imaging.SoftwareBitmap]::CreateCopyFromBuffer($buffer,[Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8,360,84,[Windows.Graphics.Imaging.BitmapAlphaMode]::Ignore)
        try {
          $timer = [Diagnostics.Stopwatch]::StartNew()
          $job = $asTask.Invoke($null,@($engine.RecognizeAsync($bitmap)))
          if (!$job.Wait(10000)) { throw "OCR timed out" }
          $timer.Stop()
          $hit = ($job.Result.Text -replace '\s','') -ceq ($sample.text -replace '\s','')
          [PSCustomObject]@{id=$sample.id;size=$size;dark=$dark;hit=$hit;ms=$timer.ElapsedMilliseconds} | ConvertTo-Json -Compress
        } finally { $bitmap.Dispose() }
      } finally {
        $font.Dispose()
        $graphics.Dispose()
        $image.Dispose()
      }
    }
  }
}
