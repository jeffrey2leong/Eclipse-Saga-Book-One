# Makes every living clip in a jobs file in the background. The log is written beside the jobs file as <jobs>.log
# Usage:  powershell -File tools\run_clips.ps1 [-Jobs tools\jobs-clips.json] [-Device GPU]
# The LTX-Video tool is installed outside the game folder: LTX_HOME, or %LOCALAPPDATA%\Programs\LTX-Video-OV
param([string]$Jobs = (Join-Path $PSScriptRoot "jobs-clips.json"), [string]$Device = "GPU")

$ltx = if ($env:LTX_HOME) { $env:LTX_HOME } else { Join-Path $env:LOCALAPPDATA "Programs\LTX-Video-OV" }
$python = Join-Path $ltx "env\Scripts\python.exe"
$env:DEVICE = $Device
$jobsPath = (Resolve-Path $Jobs).Path
& $python (Join-Path $PSScriptRoot "clip_batch.py") $jobsPath *> "$jobsPath.log"
"FINISHED" | Add-Content "$jobsPath.log"
