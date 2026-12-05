Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile((Resolve-Path ".\sample_chair_a4.jpg").Path)
Write-Output "Image Resolution: $($img.Width) x $($img.Height)"
$img.Dispose()
