$ErrorActionPreference = "Stop"
$out = 'C:\Users\omerncr\Downloads\WASTE_HSD_Ideathon_v4_QR.pptx'
$pdf = 'C:\Users\omerncr\Downloads\WASTE_HSD_Ideathon_teslim.pdf'
$qr  = 'C:\Users\omerncr\AppData\Local\Temp\claude\9496110153c72608\c6b099b0-c40c-4f6e-b699-476f35be5d2c\images\2.jpg'
Copy-Item 'C:\Users\omerncr\Downloads\WASTE_HSD_Ideathon_v3(guncel).pptx' $out -Force
$wasRunning = [bool](Get-Process POWERPNT -ErrorAction SilentlyContinue)
$app = New-Object -ComObject PowerPoint.Application
$t = $app.GetType()
$pres = $null
try {
  $pc = $t.InvokeMember("Presentations", "GetProperty", $null, $app, $null)
  $pres = $pc.GetType().InvokeMember("Open", "InvokeMethod", $null, $pc, @($out, 0, 0, 0))
  $pt = $pres.GetType()
  $ps = $pt.InvokeMember("SlideMaster", "GetProperty", $null, $pres, $null)
  $W = [double]$ps.GetType().InvokeMember("Width", "GetProperty", $null, $ps, $null)
  $H = [double]$ps.GetType().InvokeMember("Height", "GetProperty", $null, $ps, $null)
  $slides = $pt.InvokeMember("Slides", "GetProperty", $null, $pres, $null)
  $n = $slides.GetType().InvokeMember("Count", "GetProperty", $null, $slides, $null)
  $s = $slides.GetType().InvokeMember("Item", "InvokeMethod", $null, $slides, @($n))
  $shapes = $s.GetType().InvokeMember("Shapes", "GetProperty", $null, $s, $null)
  $W = $H * 16 / 9
  $h = $H * 0.70; $w = $h * 1080 / 1350
  $pic = $shapes.GetType().InvokeMember("AddPicture", "InvokeMethod", $null, $shapes, @($qr, 0, -1, [single]0, [single]0))
  $pp = $pic.GetType()
  [void]$pp.InvokeMember("LockAspectRatio", "SetProperty", $null, $pic, @(0))
  [void]$pp.InvokeMember("Width", "SetProperty", $null, $pic, @([single]$w))
  [void]$pp.InvokeMember("Height", "SetProperty", $null, $pic, @([single]$h))
  [void]$pp.InvokeMember("Left", "SetProperty", $null, $pic, @([single]($W - $w - 60)))
  [void]$pp.InvokeMember("Top", "SetProperty", $null, $pic, @([single](($H - $h) / 2)))
  [void]$pt.InvokeMember("Save", "InvokeMethod", $null, $pres, $null)
  [void]$pt.InvokeMember("SaveCopyAs", "InvokeMethod", $null, $pres, @($pdf, [int]32))
  # son slayt onizlemesi
  [void]$s.GetType().InvokeMember("Export", "InvokeMethod", $null, $s, @('C:\Users\omerncr\AppData\Local\Temp\claude\s\129069330922\scratchpad\son-slayt.png', 'PNG', 1280, 720))
  Write-Output ("slides=" + $n + " W=" + $W + " H=" + $H)
} finally {
  if ($pres) { [void]$pres.GetType().InvokeMember("Close", "InvokeMethod", $null, $pres, $null) }
  if (-not $wasRunning) { [void]$t.InvokeMember("Quit", "InvokeMethod", $null, $app, $null) }
}
(Get-Item $pdf).Length
Get-Date -Format HH:mm:ss
