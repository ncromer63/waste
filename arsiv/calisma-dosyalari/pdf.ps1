$ErrorActionPreference = "Stop"
$out = 'C:\Users\omerncr\Downloads\WASTE_HSD_Ideathon_v4_QR.pptx'
$pdf = 'C:\Users\omerncr\Downloads\WASTE_HSD_Ideathon_teslim.pdf'
$wasRunning = [bool](Get-Process POWERPNT -ErrorAction SilentlyContinue)
$app = New-Object -ComObject PowerPoint.Application
$t = $app.GetType(); $pres = $null
try {
  $pc = $t.InvokeMember("Presentations", "GetProperty", $null, $app, $null)
  $pres = $pc.GetType().InvokeMember("Open", "InvokeMethod", $null, $pc, @($out, -1, 0, 0))
  $pt = $pres.GetType()
  [void]$pt.InvokeMember("SaveCopyAs", "InvokeMethod", $null, $pres, @($pdf, [int]32))
  $slides = $pt.InvokeMember("Slides", "GetProperty", $null, $pres, $null)
  $n = $slides.GetType().InvokeMember("Count", "GetProperty", $null, $slides, $null)
  $s = $slides.GetType().InvokeMember("Item", "InvokeMethod", $null, $slides, @($n))
  [void]$s.GetType().InvokeMember("Export", "InvokeMethod", $null, $s, @('C:\Users\omerncr\AppData\Local\Temp\claude\s\129069330922\scratchpad\son-slayt2.png', 'PNG', 1280, 720))
} finally {
  if ($pres) { [void]$pres.GetType().InvokeMember("Close", "InvokeMethod", $null, $pres, $null) }
  if (-not $wasRunning) { [void]$t.InvokeMember("Quit", "InvokeMethod", $null, $app, $null) }
}
(Get-Item $pdf).Length; Get-Date -Format HH:mm:ss
