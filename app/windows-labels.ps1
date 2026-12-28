# Fixed local OCR protocol. Pixels arrive on stdin, never as commands or paths.
# No capture API, clipboard, model, network, user file or transcript is read.
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrResult,Windows.Foundation,ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null = [Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]
$engines = @()
foreach($tag in @('zh-Hans-CN','zh-Hant-TW','en-US')) {
  $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($tag))
  if($engine) { $engines += $engine }
}
$method = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Length -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation' + [char]96 + '1'
} | Select-Object -First 1
$asTask = $method.MakeGenericMethod([Windows.Media.Ocr.OcrResult])
while($null -ne ($line = [Console]::ReadLine())) {
  $request = $null
  $bitmap = $null
  $words = @()
  try {
    if($line.Length -gt 22000000) { break }
    $request = $line | ConvertFrom-Json
    $w = [int]$request.width
    $h = [int]$request.height
    if($w -lt 1 -or $h -lt 1 -or [long]$w*$h -gt 4000000 -or $w -gt [Windows.Media.Ocr.OcrEngine]::MaxImageDimension -or $h -gt [Windows.Media.Ocr.OcrEngine]::MaxImageDimension) { throw 'Invalid image' }
    $bytes = [Convert]::FromBase64String($request.data)
    if($bytes.Length -ne $w*$h*4) { throw 'Invalid bitmap' }
    $buffer = [System.Runtime.InteropServices.WindowsRuntime.WindowsRuntimeBufferExtensions]::AsBuffer($bytes)
    $bitmap = [Windows.Graphics.Imaging.SoftwareBitmap]::CreateCopyFromBuffer($buffer,[Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8,$w,$h,[Windows.Graphics.Imaging.BitmapAlphaMode]::Ignore)
    $seen = @{}
    foreach($engine in $engines) {
      $job = $asTask.Invoke($null,@($engine.RecognizeAsync($bitmap)))
      if(!$job.Wait(5000)) { throw 'OCR timeout' }
      foreach($row in $job.Result.Lines) {
        if(!$row.Words.Count) { continue }
        $left = [double]::PositiveInfinity
        $top = [double]::PositiveInfinity
        $right = 0.0
        $bottom = 0.0
        foreach($word in $row.Words) {
          $rect = $word.BoundingRect
          $left = [Math]::Min($left,$rect.X)
          $top = [Math]::Min($top,$rect.Y)
          $right = [Math]::Max($right,$rect.X+$rect.Width)
          $bottom = [Math]::Max($bottom,$rect.Y+$rect.Height)
        }
        $key = $row.Text+'|'+$left+'|'+$top+'|'+$right+'|'+$bottom
        if(!$seen.ContainsKey($key)) {
          $seen[$key] = $true
          $words += @{text=$row.Text;angle=[double]$job.Result.TextAngle;rect=@{left=$left;top=$top;right=$right;bottom=$bottom}}
        }
        if($words.Count -gt 2048) { throw 'Too many labels' }
      }
    }
  } catch { $words = @() }
  finally {
    if($bitmap) { $bitmap.Dispose() }
    $bytes = $null
    $buffer = $null
    $line = $null
  }
  if(!$request) { break }
  [Console]::WriteLine((@{id=$request.id;words=@($words)} | ConvertTo-Json -Compress -Depth 6))
  $request = $null
}
