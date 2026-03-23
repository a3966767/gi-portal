$API_URL = "https://script.google.com/macros/s/AKfycbxoH7tCjquROmsJtSp_9YOxgal7Zau5GQKJ7h1Eolp9n3k1WxNG0j7aR4TghHGN8pHKXQ/exec?action=getTeam"
$TotalRequests = 50
$ConcurrentLevel = 10

Write-Host "Starting API Load Test..."
Write-Host "Total Requests: $TotalRequests"
Write-Host "Concurrent Level: $ConcurrentLevel`n"

$SuccessCount = 0
$ErrorCount = 0
$StartTime = Get-Date

$jobScript = {
    param($url, $id)
    $reqStartTime = Get-Date
    try {
        $response = Invoke-WebRequest -Uri $url -UseBasicParsing -MaximumRedirection 5 -ErrorAction Stop
        $duration = (Get-Date) - $reqStartTime
        return [PSCustomObject]@{
            Id = $id
            Status = 'Success'
            StatusCode = $response.StatusCode
            DurationMs = $duration.TotalMilliseconds
        }
    } catch {
        $duration = (Get-Date) - $reqStartTime
        return [PSCustomObject]@{
            Id = $id
            Status = 'Error'
            StatusCode = $_.Exception.Response.StatusCode.value__
            DurationMs = $duration.TotalMilliseconds
            Message = $_.Exception.Message
        }
    }
}

$jobs = @()
$completed = 0

for ($i = 0; $i -lt $TotalRequests; $i += $ConcurrentLevel) {
    $batchSize = [math]::Min($ConcurrentLevel, $TotalRequests - $i)
    
    for ($j = 0; $j -lt $batchSize; $j++) {
        $jobId = $i + $j + 1
        $jobs += Start-Job -ScriptBlock $jobScript -ArgumentList $API_URL, $jobId
    }

    Wait-Job -Job $jobs -Timeout 30 | Out-Null
    
    foreach ($job in $jobs) {
        $result = Receive-Job -Job $job
        if ($null -ne $result) {
            if ($result.Status -eq 'Success') {
                $SuccessCount++
            } else {
                $ErrorCount++
            }
            $completed++
            Write-Host -NoNewline "`rProgress: $completed / $TotalRequests (Success: $SuccessCount, Error: $ErrorCount)   "
        }
        Remove-Job -Job $job
    }
    $jobs = @()
}

$EndTime = Get-Date
$TotalDurationSecs = ($EndTime - $StartTime).TotalSeconds

Write-Host "`n`n======================================"
Write-Host "Load Test Results"
Write-Host "======================================"
Write-Host "Time Elapsed:     $([math]::Round($TotalDurationSecs, 2)) seconds"
Write-Host "Total Requests:   $TotalRequests"
Write-Host "Success:          $SuccessCount"
Write-Host "Error:            $ErrorCount"
$qps = $TotalRequests / $TotalDurationSecs
Write-Host "Requests/sec:     $([math]::Round($qps, 2)) req/sec"
Write-Host "======================================"

if ($ErrorCount -gt 0) {
    Write-Host "`nWARNING: Found $ErrorCount error requests. Rate limit may have been reached." 
} else {
    Write-Host "`nSUCCESS: Google Apps Script handled the load perfectly!"
}
