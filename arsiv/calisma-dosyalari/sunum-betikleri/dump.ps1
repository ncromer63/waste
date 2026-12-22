param([string]$Path, [string]$Out)
. (Join-Path $PSScriptRoot 'com.ps1')
$app, $pres = Open-Ppt $Path
$sb = New-Object System.Text.StringBuilder
$ps = Get-P $pres 'PageSetup'; [void]$sb.AppendLine("W=$(Get-P $ps 'SlideWidth') H=$(Get-P $ps 'SlideHeight')")
$slides = Get-P $pres 'Slides'
for ($i = 1; $i -le (Get-P $slides 'Count'); $i++) {
  $s = Call-M $slides 'Item' @($i); [void]$sb.AppendLine("=== Slayt $i")
  $shs = Get-P $s 'Shapes'
  for ($j = 1; $j -le (Get-P $shs 'Count'); $j++) {
    $sh = Call-M $shs 'Item' @($j); $t = ''
    if ((Get-P $sh 'HasTextFrame') -ne 0) { $tf = Get-P $sh 'TextFrame'; if ((Get-P $tf 'HasText') -ne 0) { $t = (Get-P (Get-P $tf 'TextRange') 'Text') -replace "`r", ' | ' } }
    [void]$sb.AppendLine(('  [{0}] t={1} x={2:N0} y={3:N0} w={4:N0} h={5:N0} {6}' -f (Get-P $sh 'Name'), (Get-P $sh 'Type'), (Get-P $sh 'Left'), (Get-P $sh 'Top'), (Get-P $sh 'Width'), (Get-P $sh 'Height'), $t))
  }
  $np = Get-P $s 'NotesPage'
}
[void](Call-M $pres 'Close'); [void](Call-M $app 'Quit')
[IO.File]::WriteAllText($Out, $sb.ToString(), [Text.Encoding]::UTF8)
