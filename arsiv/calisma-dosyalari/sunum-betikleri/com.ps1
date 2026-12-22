$script:G = [Reflection.BindingFlags]::GetProperty; $script:M = [Reflection.BindingFlags]::InvokeMethod; $script:P = [Reflection.BindingFlags]::SetProperty
function Get-P($o, $n, $a = $null) { ,[System.__ComObject].InvokeMember($n, $script:G, $null, $o, $a) }
function Call-M($o, $n, $a = $null) { ,[System.__ComObject].InvokeMember($n, $script:M, $null, $o, $a) }
function Set-P($o, $n, $v) { [void][System.__ComObject].InvokeMember($n, $script:P, $null, $o, @($v)) }
function Open-Ppt([string]$Path) {
  $app = [Activator]::CreateInstance([Type]::GetTypeFromProgID('PowerPoint.Application'))
  $pres = Call-M (Get-P $app 'Presentations') 'Open' ([object[]]@($Path, -1, 0, 0))
  return @($app, $pres)
}
