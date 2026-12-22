param([string]$In, [string]$Out)
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
Copy-Item $In $Out -Force
$z = [IO.Compression.ZipFile]::Open($Out, 'Update')
$re = [regex]'<a:xfrm(?<attr>[^>]*)><a:off x="(?<x>-?\d+)" y="(?<y>-?\d+)"/><a:ext cx="(?<cx>-?\d+)" cy="(?<cy>-?\d+)"/>'
$fixed = 0
foreach ($e in @($z.Entries | Where-Object { $_.FullName -like 'ppt/slides/slide*.xml' })) {
  $r = New-Object IO.StreamReader($e.Open()); $t = $r.ReadToEnd(); $r.Close()
  $n = $re.Replace($t, {
    param($m)
    $x = [long]$m.Groups['x'].Value; $y = [long]$m.Groups['y'].Value; $cx = [long]$m.Groups['cx'].Value; $cy = [long]$m.Groups['cy'].Value
    $attr = $m.Groups['attr'].Value
    if ($cx -ge 0 -and $cy -ge 0 -and $x -ge 0 -and $y -ge 0) { return $m.Value }
    if ($cx -lt 0) { $x += $cx; $cx = -$cx; if ($attr -notmatch 'flipH') { $attr += ' flipH="1"' } }
    if ($cy -lt 0) { $y += $cy; $cy = -$cy; if ($attr -notmatch 'flipV') { $attr += ' flipV="1"' } }
    $script:fixed++
    return "<a:xfrm$attr><a:off x=`"$x`" y=`"$y`"/><a:ext cx=`"$cx`" cy=`"$cy`"/>"
  })
  if ($n -ne $t) { $name = $e.FullName; $e.Delete(); $ne = $z.CreateEntry($name); $w = New-Object IO.StreamWriter($ne.Open(), (New-Object Text.UTF8Encoding($false))); $w.Write($n); $w.Close(); "duzeltildi: $name" }
}
$z.Dispose()
"toplam sekil: $fixed"
