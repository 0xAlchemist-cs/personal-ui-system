param([ValidateSet('dist-phase05', 'dist-local-acceptance/coss-actions')][string]$SourceBuild = 'dist-phase05')

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$app = Join-Path $repo 'showcase/app'
$source = (Resolve-Path -LiteralPath (Join-Path $app "$SourceBuild/ui-studio")).Path
$live = (Resolve-Path -LiteralPath (Join-Path $app 'dist-s03/ui-studio')).Path
$entries = @('effect-preview', 'index')

foreach ($name in $entries) {
    $new = Join-Path $source "$name.html"
    $html = [IO.File]::ReadAllText($new)
    $references = [regex]::Matches($html, '(?:src|href)="/ui-studio/(assets/[^"]+)"')
    if ($references.Count -eq 0) { throw "Wrong build base in $new" }
    foreach ($reference in $references) {
        if (-not [IO.File]::Exists((Join-Path $source $reference.Groups[1].Value))) {
            throw "Missing entry asset: $($reference.Groups[1].Value)"
        }
    }
    if (-not [IO.File]::Exists((Join-Path $live "$name.html"))) { throw "No live $name.html to replace" }
    foreach ($suffix in @('before-coss-actions', 'coss-actions-pending', 'coss-actions-restore', 'coss-actions-rejected')) {
        if (Test-Path -LiteralPath (Join-Path $live "$name-$suffix.html")) {
            throw "Release checkpoint already exists: $name-$suffix.html"
        }
    }
}

$additions = @()
foreach ($asset in Get-ChildItem -LiteralPath $source -Recurse -File) {
    $relative = $asset.FullName.Substring($source.Length + 1)
    if ($relative -in @('index.html', 'effect-preview.html')) { continue }
    $target = Join-Path $live $relative
    if ([IO.File]::Exists($target)) {
        if ([Convert]::ToBase64String([IO.File]::ReadAllBytes($asset.FullName)) -cne
            [Convert]::ToBase64String([IO.File]::ReadAllBytes($target))) {
            throw "Same-name asset differs: $relative"
        }
    } else {
        $additions += @{ Source = $asset.FullName; Target = $target }
    }
}
foreach ($addition in $additions) {
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($addition.Target))
    [IO.File]::Copy($addition.Source, $addition.Target)
}
foreach ($name in $entries) {
    [IO.File]::Copy((Join-Path $source "$name.html"), (Join-Path $live "$name-coss-actions-pending.html"))
}

$updated = @()
try {
    foreach ($name in $entries) {
        [IO.File]::Replace((Join-Path $live "$name-coss-actions-pending.html"),
            (Join-Path $live "$name.html"), (Join-Path $live "$name-before-coss-actions.html"))
        $updated += $name
    }
} catch {
    foreach ($name in $updated) {
        $restore = Join-Path $live "$name-coss-actions-restore.html"
        [IO.File]::Copy((Join-Path $live "$name-before-coss-actions.html"), $restore)
        [IO.File]::Replace($restore, (Join-Path $live "$name.html"), (Join-Path $live "$name-coss-actions-rejected.html"))
    }
    throw
}

Write-Output "Updated index.html and effect-preview.html in $live; added $($additions.Count) assets. Previous HTML files retained."
