Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap((Resolve-Path ".\sample_chair_a4.jpg").Path)
$w = $bmp.Width
$h = $bmp.Height

Write-Output "Analyzing $w x $h image..."

# Sample grid (step 4)
$step = 4
$whitePixels = @()
$chairPixels = @()

for ($y = 10; $y -lt ($h - 10); $y += $step) {
    for ($x = 10; $x -lt ($w - 10); $x += $step) {
        $c = $bmp.GetPixel($x, $y)
        $r = [int]$c.R
        $g = [int]$c.G
        $b = [int]$c.B
        $lum = 0.299 * $r + 0.587 * $g + 0.114 * $b
        $sat = [Math]::Max($r, [Math]::Max($g, $b)) - [Math]::Min($r, [Math]::Min($g, $b))

        # A4 paper: bright white on the floor (lower half y > 0.5 * h, right side x > 0.45 * w)
        if ($lum -gt 180 -and $sat -lt 30 -and $y -gt ($h * 0.55) -and $x -gt ($w * 0.48) -and $x -lt ($w * 0.75)) {
            $whitePixels += [PSCustomObject]@{ X = $x; Y = $y; Lum = $lum }
        }

        # Blue chair: high blue or dark frame (left side x < 0.5 * w)
        if ($x -lt ($w * 0.52) -and ($b -gt ($r + 20) -or $lum -lt 90)) {
            $chairPixels += [PSCustomObject]@{ X = $x; Y = $y; Lum = $lum }
        }
    }
}

$bmp.Dispose()

Write-Output "Found $($whitePixels.Count) candidate white paper pixels"
if ($whitePixels.Count -gt 0) {
    $minWx = ($whitePixels | Measure-Object -Property X -Minimum).Minimum
    $maxWx = ($whitePixels | Measure-Object -Property X -Maximum).Maximum
    $minWy = ($whitePixels | Measure-Object -Property Y -Minimum).Minimum
    $maxWy = ($whitePixels | Measure-Object -Property Y -Maximum).Maximum
    Write-Output "A4 Paper Box: X=$minWx..$maxWx ($($maxWx - $minWx)px, $([math]::Round(($minWx/$w)*100, 1))%..$([math]::Round(($maxWx/$w)*100, 1))%), Y=$minWy..$maxWy ($($maxWy - $minWy)px, $([math]::Round(($minWy/$h)*100, 1))%..$([math]::Round(($maxWy/$h)*100, 1))%)"
}

Write-Output "Found $($chairPixels.Count) chair pixels"
if ($chairPixels.Count -gt 0) {
    $minCx = ($chairPixels | Measure-Object -Property X -Minimum).Minimum
    $maxCx = ($chairPixels | Measure-Object -Property X -Maximum).Maximum
    $minCy = ($chairPixels | Measure-Object -Property Y -Minimum).Minimum
    $maxCy = ($chairPixels | Measure-Object -Property Y -Maximum).Maximum
    Write-Output "Chair Box: X=$minCx..$maxCx ($($maxCx - $minCx)px, $([math]::Round(($minCx/$w)*100, 1))%..$([math]::Round(($maxCx/$w)*100, 1))%), Y=$minCy..$maxCy ($($maxCy - $minCy)px, $([math]::Round(($minCy/$h)*100, 1))%..$([math]::Round(($maxCy/$h)*100, 1))%)"
}
