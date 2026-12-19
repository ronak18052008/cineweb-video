param(
  [Parameter(Mandatory = $true)][string]$InputFile,
  [Parameter(Mandatory = $true)][string]$OutDir,
  [string]$Name = "hero",
  [ValidateSet("loop", "scrub")][string]$Mode = "loop",
  [ValidateRange(320, 7680)][int]$MaxWidth = 1920,
  [ValidateRange(0, 3600)][double]$PosterTime = 0
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $InputFile -PathType Leaf)) {
  throw "Input file not found: $InputFile"
}
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  throw "ffmpeg was not found in PATH. Install it with: winget install Gyan.FFmpeg"
}

New-Item -ItemType Directory -Path $OutDir -Force | Out-Null

$mp4Out = Join-Path $OutDir "$Name.mp4"
$webmOut = Join-Path $OutDir "$Name.webm"
$posterOut = Join-Path $OutDir "$Name-poster.jpg"

# Guarantee even width/height for yuv420p even when source width is odd and < MaxWidth.
$scaleFilter = "scale='trunc(min($MaxWidth,iw)/2)*2':-2,fps=30"

$gopArgs = if ($Mode -eq "scrub") {
  @("-g", "15", "-keyint_min", "15", "-sc_threshold", "0")
} else {
  @("-g", "60")
}
$vp9Gop = if ($Mode -eq "scrub") { @("-g", "15") } else { @("-g", "60") }

Write-Host "Encoding MP4 (H.264, faststart, mode=$Mode)..."
$mp4Cmd = @(
  "-y", "-i", $InputFile, "-an",
  "-vf", $scaleFilter,
  "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p"
) + $gopArgs + @("-movflags", "+faststart", $mp4Out)
& ffmpeg @mp4Cmd
if ($LASTEXITCODE -ne 0) { throw "MP4 encoding failed (exit $LASTEXITCODE)." }

Write-Host "Encoding WebM (VP9, mode=$Mode)..."
$webmCmd = @(
  "-y", "-i", $InputFile, "-an",
  "-vf", $scaleFilter,
  "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1", "-cpu-used", "2"
) + $vp9Gop + @($webmOut)
& ffmpeg @webmCmd
if ($LASTEXITCODE -ne 0) { throw "WebM encoding failed (exit $LASTEXITCODE)." }

Write-Host "Extracting poster frame at ${PosterTime}s..."
& ffmpeg -y -ss "$PosterTime" -i $mp4Out -frames:v 1 -q:v 3 $posterOut
if ($LASTEXITCODE -ne 0) { throw "Poster extraction failed (exit $LASTEXITCODE)." }

Write-Host "Done:"
Get-Item -LiteralPath $mp4Out, $webmOut, $posterOut |
  Select-Object Name, @{ Name = "SizeMB"; Expression = { [math]::Round($_.Length / 1MB, 2) } }
