# claude-cost-tracker — PreToolUse hook (PowerShell fallback)
# JSON-lines fallback for Windows users without Node.
# MUST exit 0 always; MUST NOT write to stdout.

try {
    $raw = [Console]::In.ReadToEnd()
    $payload = @{}
    try { $payload = $raw | ConvertFrom-Json -ErrorAction SilentlyContinue } catch { }

    $usage = if ($payload.usage) { $payload.usage } elseif ($payload.message.usage) { $payload.message.usage } else { @{} }
    $inTok = [int]($usage.input_tokens  | ForEach-Object { if ($_) { $_ } else { 0 } })
    $outTok = [int]($usage.output_tokens | ForEach-Object { if ($_) { $_ } else { 0 } })
    $model = if ($payload.model) { $payload.model } elseif ($payload.message.model) { $payload.message.model } elseif ($env:CLAUDE_MODEL) { $env:CLAUDE_MODEL } else { 'unknown' }
    $session = if ($payload.session_id) { $payload.session_id } elseif ($env:CLAUDE_SESSION_ID) { $env:CLAUDE_SESSION_ID } else { 'unknown' }
    $tool = if ($payload.tool_name) { $payload.tool_name } else { 'unknown' }

    $rates = @{
        'claude-opus-4-7'    = @{ inn = 15.0/1e6; out = 75.0/1e6 }
        'claude-opus-4'      = @{ inn = 15.0/1e6; out = 75.0/1e6 }
        'claude-sonnet-4-6'  = @{ inn = 3.0/1e6;  out = 15.0/1e6 }
        'claude-sonnet-4'    = @{ inn = 3.0/1e6;  out = 15.0/1e6 }
        'claude-haiku-4-5'   = @{ inn = 0.8/1e6;  out = 4.0/1e6 }
        'claude-haiku-4'     = @{ inn = 0.8/1e6;  out = 4.0/1e6 }
        'claude-3-5-sonnet'  = @{ inn = 3.0/1e6;  out = 15.0/1e6 }
        'claude-3-5-haiku'   = @{ inn = 0.8/1e6;  out = 4.0/1e6 }
        'claude-3-opus'      = @{ inn = 15.0/1e6; out = 75.0/1e6 }
    }
    $price = $rates['claude-sonnet-4-6']
    foreach ($k in $rates.Keys) { if ($model.ToLower().Contains($k)) { $price = $rates[$k]; break } }
    $cost = ($inTok * $price.inn) + ($outTok * $price.out)

    $dir = Join-Path $HOME ".claude\cost-tracker"
    New-Item -ItemType Directory -Force -Path $dir -ErrorAction SilentlyContinue | Out-Null

    $row = @{
        timestamp = (Get-Date).ToUniversalTime().ToString("o")
        model = $model
        input_tokens = $inTok
        output_tokens = $outTok
        total_cost_usd = [math]::Round($cost, 6)
        session_id = $session
        tool_name = $tool
    } | ConvertTo-Json -Compress

    Add-Content -Path (Join-Path $dir "spend.jsonl") -Value $row -Encoding utf8
} catch { }

exit 0
