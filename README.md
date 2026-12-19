# FITLOKI

A personal fitness tracker for Windows, with a local web interface and SQLite storage. Track workouts, meals, body weight and recovery without an account or subscription.

## Features

- **Today:** planned exercises with editable sets, reps and weights; daily body weight, water, sleep and energy; cycling and running distances.
- **Workout plans:** upload a text-based PDF, review the extracted weekly schedule, then activate it. Confirm completed exercises rather than retyping the plan.
- **Food:** offline food search, quantity confirmation, morning/afternoon/evening/night meals, recent and favourite foods, recipes and copying yesterday's meals.
- **Nutrition:** estimated calories, protein and fibre against targets you set. Missing food values are not invented.
- **Progress:** weight charts, workout calendar, personal records, monthly measurements and optional local progress photos.
- **Reports:** printable weekly reports and downloadable monthly PDFs.
- **Convenience:** daily auto-save, a persistent save/retry status bar, unsaved-close warning, undo, quick water buttons, rest timer and a desktop shortcut.
- **Food editing:** edit a logged portion or meal time, or delete one entry. Portion edits scale the saved estimates, so rounding differences are possible.
- **Storage:** the desktop launcher requests a 100 MB disk-cache budget and 32 MB media-cache budget. These are not a cap on the entire Edge profile.
- **Backup:** weekly full SQLite backups stored locally. Optional Windows reminders at 8 PM.

## Requirements

| Component | Requirement |
| --- | --- |
| Operating system | Windows 10 or 11 |
| Runtime | Node.js 24, including npm; tested with 24.11.1 |
| Desktop window | Microsoft Edge in its standard Windows installation location |
| Database | SQLite, provided by Node.js; no separate database installation |
| Internet | Required for first dependency installation; core tracking works offline afterwards |
| AI | Optional local Ollama food identification; no AI model is bundled |

Storage grows with photos, backups and the Edge app profile. An optional Ollama model is a separate download. No ChatGPT subscription or paid API key is required.

## Download and install

This is a source distribution with a double-click Windows setup script, not a signed EXE installer.

1. On this repository's GitHub page, select **Code → Download ZIP**.
2. Extract the ZIP into a permanent folder outside OneDrive, such as a `FITLOKI` folder under your Windows user folder.
3. Double-click **Setup.cmd**. It reuses Node.js 24 if available; otherwise it downloads a private runtime from nodejs.org and verifies its SHA-256 checksum. It installs npm dependencies, runs app checks and creates the desktop shortcut. No commands need to be typed.
4. Double-click **FITLOKI** on your desktop. Keep the extracted folder in place: the shortcut uses it.

The first setup requires internet. A private runtime, when needed, is placed in the app's ignored `.runtime` folder. Windows may show a downloaded-script warning; review the source before choosing to run it. Setup does not install Ollama.

The shortcut starts the local server and opens an Edge app window at `http://127.0.0.1:8789`. Closing that window stops its server. The installer also registers a weekly local backup task for Sundays at 8 PM, using your Windows clock.

For browser mode, run `npm.cmd start`, then open `http://127.0.0.1:8787`. Keep that terminal running; press Ctrl+C to stop. Closing a browser tab alone does not stop browser mode.

Optional reminders can be registered with:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\setup-notifications.ps1
```

Windows notification settings may affect delivery. The Sunday reminder asks you to open the report; it does not email a report.

## Everyday use

1. Open **Today** and check the selected date.
2. Confirm completed workouts. Edit reps or weights only when they differ from the plan.
3. Add food to the appropriate meal, checking the food variant and quantity before confirming.
4. Enter your actual body weight, water and other measurements when available.
5. Wait for the saved status before closing. Review trends in **Progress**.

Set your own weight and nutrition targets in Settings. A built-in workout schedule is an example, not a personalised recommendation. Review PDF imports before activating them; scanned image-only PDFs may need conversion to selectable text first.

## Data and privacy

By default, personal data is stored in `%LOCALAPPDATA%\FITLOKI\fitloki.db`, outside the application source folder. Monthly photos are stored in that database. The app window profile is under `%LOCALAPPDATA%\FITLOKI\EdgeApp`.

The server listens on `127.0.0.1` only. It is intended for one person's local computer, not public hosting. Do not expose its port to the internet. Data is not encrypted by the app; protect your Windows account and backups.

Full SQLite backups are stored in `%LOCALAPPDATA%\FITLOKI\Backups`. They include personal logs and photos. Settings → Backup & restore shows storage usage and an optional limit of 4, 8, 12, 26 or 52 weekly copies. The default keeps all copies. Old automatic copies are removed only after a successful backup; before-restore safety copies are retained. The legacy JSON export is narrower: it contains daily logs, exercise logs and workout plans, but not monthly photos, measurements or all preferences. JSON restore merges missing dates. Use **Download complete backup** for a version 2 JSON containing all database tables, including photos and settings. **Restore complete backup** validates the file, keeps a full SQLite safety copy, then replaces current data in one transaction. Older JSON backups still use the separate Merge backup option. Complete restore accepts files up to approximately 100 MB. The Edge browser profile is not included.

The source ZIP must not contain your database, photos, uploaded PDFs or backups. `.gitignore` excludes common data files, but review files before publishing.

## Limits

- Nutrition values are estimates. Check raw/cooked variants and edible quantities.
- Missing logs stay missing; the app cannot know whether an unlogged workout happened.
- General AI coaching is not implemented. Optional food identification requires a separately configured local Ollama model.
- Fitness records and nutrition estimates do not diagnose conditions or prescribe treatment.
- No automatic application updater or packaged EXE is included.

## Development

The backend uses Node's HTTP and SQLite APIs. The frontend uses plain JavaScript, HTML and CSS. PDF workout extraction uses `pdfjs-dist`; the offline food dataset comes from `tempo-food-db`.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd start
```

For isolated testing, set `FITLOKI_DATA_DIR` to an empty local folder and optionally set `FITLOKI_PORT` before starting. Do not use your personal database for sample data.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dependency and dataset attribution. No open-source licence for the application code has been selected yet.

## Version 1.2 additions

Food → My meal templates saves the selected meal for reuse. Applying a template asks for confirmation and preserves existing food entries. Today → Day status supports Pause and Sick; completed workouts still take precedence in the calendar. Progress includes a user-editable weekly workout-day target, completed-exercise history search (up to 50 matches), and the mean of positive recorded body weights in the last seven calendar days. Missing weight days are excluded. Templates and the weekly target are included in complete backups.

## Optional local meal AI

Food → Describe a meal → Check local AI. Requires an already installed, running Ollama service on 127.0.0.1:11434 and a local qwen3:8b model. FITLOKI never downloads models automatically or uses cloud inference. Only the entered description is sent to local Ollama. Review each proposed database food, edible quantity and meal time before confirming. Counts such as three idli are not converted to guessed weights. Missing foods get no nutrition estimate. The request timeout is two minutes; offline search remains available. Actual model inference has not been verified on the development PC because no Ollama installation or model was found.

