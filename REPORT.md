# Verification Report: detent-relay

Branch: `chore/pro-readme`

## Summary of Changes

1. **Removed old Gemini Shift naming:** Renamed `bin/gemini-shift` -> `bin/detent-relay`, updated `package.json` `bin`, `package-lock.json`, `models.json` (`detent0` / `detent0:0.0`), `electron/main.js` (`DETENT_RELAY_SESSION`), `src/App.jsx`, `src/App.css`, `src/components/EngravedHeader.jsx`, `src/components/LcdGauge.jsx`, `src/components/SettingsModal.jsx`, `src/utils/tmuxClient.js`, and `src/audio/soundEffects.js` (`detent_relay_*` localStorage keys).
2. **Replaced shell-string tmux calls with `execFile`:** Updated `checkTmuxSession`, `captureTmuxPane`, `executeShiftGear`, and `send-command` in `electron/main.js` to use `execFilePromise('tmux', [...])` with `--` before literal strings.
3. **Input validation (`electron/tmuxSecurity.js`):** Added strict validation for session names, target panes, command strings (type, non-empty, max 512 chars, no `\0`/`\r`/`\n`), own-property gear keys, and `models.json` saves. Also added session name validation in `bin/detent-relay`.
4. **Electron sandbox:** Enabled `sandbox: true` in `electron/main.js` `webPreferences` (preload only uses `require('electron')` for `contextBridge` and `ipcRenderer`).
5. **Tests (`electron/tmuxSecurity.test.js`):** Written failing first, then implemented `electron/tmuxSecurity.js`. Added `"test"` script to `package.json`.
6. **Dependency audit:** Ran `npm audit fix` (no `--force`). Vulnerabilities dropped from 12 (1 moderate, 7 high, 4 critical) to 2 high (`electron` and `extract-zip`, which require a breaking jump to `electron@45`).
7. **CI:** Added `.github/workflows/ci.yml` running `npm ci --ignore-scripts`, `npm test`, and `npm run build`.
8. **README:** Rewritten without emojis or TODOs; preserved existing MIT `LICENSE` untouched.

## Verification Results

- `npm test` -> 5 passed, 0 failed (`node --test electron/tmuxSecurity.test.js`).
- `npm run build` -> succeeded (`dist/assets/index-BMB_-zmP.js` 396.94 kB).
- Grep for old naming (`gemini-shift` / `Gemini Shift` / `gemshift`) outside `.git`, `node_modules`, `dist`, `README.md` -> 0 matches.
- Secret scan -> no matches.
- `npm audit` -> 2 high remaining (`electron`, `extract-zip` requiring breaking upgrade).

## What Is Unverified

- **Electron runtime with `sandbox: true`:** The Electron desktop binary was not downloaded because npm `allow-scripts` blocked Electron's `postinstall` script in this environment. Running `./node_modules/.bin/electron . --demo` locally after installing the Electron binary is required to verify runtime sandbox compatibility.
- **Live tmux integration:** `tmux` shifting against a real `gemini` CLI session was not exercised in this automated run.
- **Electron 45 upgrade:** Left unapplied because it is a major breaking change and `--force` is disallowed.
