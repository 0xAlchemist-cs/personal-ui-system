param([ValidateSet('dist-s03', 'dist-phase05')][string]$BuildDirectory = 'dist-s03')

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$appDirectory = Join-Path $projectRoot 'showcase/app'
$entry = 'http://127.0.0.1:5193/ui-studio/'
$route = '/ui-studio/#/projects'
$index = Join-Path $appDirectory "$BuildDirectory/ui-studio/index.html"

trap {
    Add-Type -AssemblyName PresentationFramework
    [System.Windows.MessageBox]::Show($_.Exception.Message, 'UI system - startup failed') | Out-Null
    exit 1
}

if (-not (Test-Path -LiteralPath $index -PathType Leaf)) {
    throw "The published UI Studio entry is missing: $index. Restore the build before starting the shortcut."
}

$response = $null
try {
    $response = Invoke-WebRequest -Uri $entry -UseBasicParsing -TimeoutSec 3
} catch [System.Net.WebException] {
    if ($_.Exception.Status -ne [System.Net.WebExceptionStatus]::ConnectFailure) {
        throw "The UI Studio entry did not respond correctly at ${entry}: $($_.Exception.Message)"
    }
}

if ($response) {
    $served = [Convert]::ToBase64String($response.RawContentStream.ToArray())
    $published = [Convert]::ToBase64String([IO.File]::ReadAllBytes($index))
    if ($served -cne $published) {
        throw 'Port 5193 is not serving the published UI Studio entry. Check the running service before retrying.'
    }
    Start-Process "${entry}#/projects"
    exit 0
}

if (-not (Test-Path -LiteralPath (Join-Path $appDirectory 'node_modules/vite/bin/vite.js') -PathType Leaf)) {
    throw "Vite is missing from $appDirectory. Restore the workbench dependencies before starting the shortcut."
}

# On a cold start Vite opens the browser after binding the canonical port.
& npm.cmd --prefix $appDirectory run preview -- --outDir $BuildDirectory --port 5193 --strictPort --open $route
if ($LASTEXITCODE -ne 0) { throw 'UI Studio could not start on port 5193. See the launcher window for details.' }
