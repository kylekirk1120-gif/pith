# Puts a "Pith" shortcut on the desktop. It starts Pith's local server (if needed) and opens the app window.
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$pyw = Join-Path $env:LOCALAPPDATA 'Programs\Python\Python314\pythonw.exe'
if (-not (Test-Path $pyw)) {
  $pyw = (Get-Command pythonw.exe -All -ErrorAction SilentlyContinue | Where-Object { $_.Source -notlike '*WindowsApps*' } | Select-Object -First 1).Source
}
if (-not $pyw) { throw 'Could not find pythonw.exe (Python for Windows).' }
$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Pith.lnk'))
$lnk.TargetPath = $pyw
$lnk.Arguments = '"' + (Join-Path $here 'Pith.pyw') + '"'
$lnk.WorkingDirectory = $here
$lnk.IconLocation = (Join-Path $here 'pith.ico')
$lnk.Description = 'Eight short ideas at a time, then a stopping point'
$lnk.Save()
Write-Output "Made $($lnk.FullName) -> $pyw"
