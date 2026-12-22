param([string]$Path, [string]$OutDir)
. (Join-Path $PSScriptRoot 'com.ps1')
$app, $pres = Open-Ppt $Path
New-Item -ItemType Directory -Force $OutDir | Out-Null
$slides = Get-P $pres 'Slides'; $n = Get-P $slides 'Count'
for ($i = 1; $i -le $n; $i++) { $s = Call-M $slides 'Item' @($i); [void](Call-M $s 'Export' @((Join-Path $OutDir ("s{0:D2}.png" -f $i)), 'PNG', 1280, 720)) }
[void](Call-M $pres 'Close'); [void](Call-M $app 'Quit')
"slayt $n"
