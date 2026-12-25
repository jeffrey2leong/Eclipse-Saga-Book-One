# Paints every picture in one or more jobs files in the background, after any running paint job has finished.
# Usage:  powershell -File tools\run_batch.ps1 -Jobs "tools\jobs-story.json;tools\jobs-towns.json" [-Device GPU]
# Several jobs files are separated by a semicolon and painted one after another.
# -Device GPU uses the Intel graphics chip (much faster); CPU uses the processor.
# The log is written beside each jobs file as <jobs>.log
param([Parameter(Mandatory = $true)][string]$Jobs, [string]$Device = "GPU")

$fastsd = if ($env:FASTSD_HOME) { $env:FASTSD_HOME } else { Join-Path $env:LOCALAPPDATA "Programs\FastSD-CPU" }
$python = Join-Path $fastsd "env\Scripts\python.exe"
$env:DEVICE = $Device

while (Get-Process python -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $python }) { Start-Sleep -Seconds 10 }
foreach ($file in ($Jobs -split ';')) {
    $jobsPath = (Resolve-Path $file.Trim()).Path
    & $python (Join-Path $PSScriptRoot "paint_batch.py") $jobsPath *> "$jobsPath.log"
    "DONE" | Add-Content "$jobsPath.log"
}
