# Builds spike/ThemeStudioSpikeWallpaper/ = the colour spike + a wallpaper section with the test photo embedded as a data URI.
# Spike only (I-001 U-04): the real app does this in src/engine/render.ts.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$src = Join-Path $root 'ThemeStudioSpike'
$dst = Join-Path $root 'ThemeStudioSpikeWallpaper'
New-Item -ItemType Directory -Force $dst | Out-Null

$bytes = [IO.File]::ReadAllBytes((Join-Path $root 'wallpaper-test.jpg'))
$dataUri = 'data:image/jpeg;base64,' + [Convert]::ToBase64String($bytes)
$wallpaper = [IO.File]::ReadAllText((Join-Path $root 'wallpaper.template.css')).Replace('__DATA_URI__', $dataUri)
$css = [IO.File]::ReadAllText((Join-Path $src 'user.css')) + $wallpaper

$utf8 = New-Object Text.UTF8Encoding $false
[IO.File]::WriteAllText((Join-Path $dst 'user.css'), $css, $utf8)
Copy-Item (Join-Path $src 'color.ini') (Join-Path $dst 'color.ini') -Force
"built $dst (user.css $([math]::Round($css.Length / 1KB)) KB)"
