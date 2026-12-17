# Second brain

A single-file notes app: capture fast, sort with PARA (Projects, Areas, Resources, Archive), link notes, see them as a living network, and write or draw with a stylus. No dependencies, no build step for the web app.

## Install on Android

1. Open the latest release and download `SecondBrain-debug.apk`.
2. Open it on your phone and allow installs from that source when asked.

Notes stay on your phone only. Uninstalling erases them, so use Backup and import in the app to keep a copy. Ask Claude is hidden in the APK because it needs the Claude runtime.

## Build the APK yourself

- Windows: `powershell -File scripts\build-apk.ps1` (needs Android Studio and the Android SDK). Output is `dist\SecondBrain-debug.apk`.
- Any OS: upload the repo's `apk/` contents and run the "Build APK" GitHub Actions workflow.

## Develop

`npm install`, then `npm test`. See `CLAUDE.md` for how the code is organised and `PRD.md` for what the product should do.
