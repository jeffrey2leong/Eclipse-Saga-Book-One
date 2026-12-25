# Builds "Eclipse Saga.exe" in the game folder from launcher.cs.
# Uses the C# compiler that ships with Windows (.NET Framework 4), so nothing needs to be installed.
# Usage:  powershell -ExecutionPolicy Bypass -File tools\launcher\build.ps1
$here = $PSScriptRoot
$game = (Resolve-Path (Join-Path $here "..\..")).Path
$csc = Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) { $csc = Join-Path $env:WINDIR "Microsoft.NET\Framework\v4.0.30319\csc.exe" }
if (-not (Test-Path $csc)) { Write-Error "The .NET Framework C# compiler was not found."; exit 1 }

$out = Join-Path $game "Eclipse Saga.exe"
& $csc /nologo /target:winexe /optimize+ "/win32icon:$(Join-Path $game 'icon.ico')" "/out:$out" (Join-Path $here "launcher.cs")
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Output "Built: $out"
