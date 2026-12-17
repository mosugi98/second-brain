# Windows build of the Android APK. Output: dist\SecondBrain-debug.apk
# Needs Android Studio (bundled JDK) and the Android SDK. Run from the repo root: powershell -File scripts\build-apk.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$o = 'dist\SecondBrain-APK'

Remove-Item dist -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force "$o\app\src\main\assets" | Out-Null
Copy-Item apk\* $o -Recurse -Force
Copy-Item apk\.github $o -Recurse -Force
"sdk.dir=$($sdk -replace '\\','\\' -replace ':','\:')" | Set-Content "$o\local.properties"

# index.html for the APK: hide Claude-only features, load fonts without blocking first paint.
$s = [IO.File]::ReadAllText("$root\index.html")
if (($s -split '</head>').Count -ne 2) { throw 'expected exactly one </head>' }
$link = '<link href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@400;500;700&family=Zen+Maru+Gothic:wght@500;700&display=swap" rel="stylesheet">'
if (($s -split [regex]::Escape($link)).Count -ne 2) { throw 'font link not found exactly once' }
$s = $s.Replace($link, $link.Replace('rel="stylesheet">', 'rel="stylesheet" media="print" onload="this.media=''all''">'))
$inj = "<style>.no-ai [data-act=mode][data-v=ask],.no-ai section.ai,.no-ai #trai{display:none!important}</style>`n<script>document.documentElement.classList.add(`"no-ai`");</script>`n</head>"
[IO.File]::WriteAllText("$root\$o\app\src\main\assets\index.html", $s.Replace('</head>', $inj), (New-Object Text.UTF8Encoding $false))

Push-Location $o
.\gradlew.bat assembleDebug --no-daemon -q
if ($LASTEXITCODE -ne 0) { throw 'gradle failed' }
Pop-Location
Copy-Item "$o\app\build\outputs\apk\debug\app-debug.apk" dist\SecondBrain-debug.apk
Write-Host "Built $root\dist\SecondBrain-debug.apk"
