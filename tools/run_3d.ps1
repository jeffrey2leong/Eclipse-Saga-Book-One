# Turns cut-out paintings into coloured 3D models for the game, one after another (one graphics chip job at a time).
# Usage:  powershell -File tools\run_3d.ps1 -Names "mira;bram;sato"      (art\<name>_cut.png  ->  models\<name>.glb)
# Models already made are skipped. The log is tools\run_3d.log
# Hunyuan3D-2 is installed outside the game folder: HY3D_HOME, or %LOCALAPPDATA%\Programs\Hunyuan3D (env-gpu = Intel Arc build of PyTorch)
param([Parameter(Mandatory = $true)][string]$Names, [int]$Faces = 30000)

$game = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$hy = if ($env:HY3D_HOME) { $env:HY3D_HOME } else { Join-Path $env:LOCALAPPDATA "Programs\Hunyuan3D" }
$python = Join-Path $hy "env-gpu\Scripts\python.exe"
$log = Join-Path $PSScriptRoot "run_3d.log"
$env:HF_HUB_DISABLE_SYMLINKS_WARNING = "1"
New-Item -ItemType Directory -Force (Join-Path $game "models") | Out-Null
foreach ($name in ($Names -split ';')) {
    $name = $name.Trim(); $out = Join-Path $game "models\$name.glb"
    if (Test-Path $out) { "SKIP $name" | Add-Content $log; continue }
    $cut = Join-Path $game "art\${name}_cut.png"; $shape = Join-Path $env:TEMP "eclipse_shape_$name.glb"
    "START $name $(Get-Date -Format HH:mm:ss)" | Add-Content $log
    & $python (Join-Path $PSScriptRoot "make_3d.py") $cut $shape 30 256 *>> $log
    if (Test-Path $shape) { & $python (Join-Path $PSScriptRoot "colour_3d.py") $shape $cut $out $Faces 2048 *>> $log }
    "END $name $(Get-Date -Format HH:mm:ss) made=$(Test-Path $out)" | Add-Content $log
}
"ALL FINISHED" | Add-Content $log
