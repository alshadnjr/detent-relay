# Detent Relay

![CI](https://github.com/alshadnjr/detent-relay/actions/workflows/ci.yml/badge.svg)

A tactile, skeuomorphic manual gear shifter companion app for Gemini CLI with real-time `tmux` synchronization. Built with Electron, React, Framer Motion, Tailwind CSS, and the Web Audio API.

## Demo

![Detent Relay Demo](demo/demo.gif)

[Watch full MP4 demo](demo/demo.mp4)

*Recorded from the desktop app connected to a real `tmux` session.*

## Features

- Skeuomorphic H-pattern gate with drag-and-drop chrome knob, magnetic slot snapping, and spring physics powered by Framer Motion.
- Synthesized mechanical sound effects (metallic gate click, low seating thunk, body resonance, neutral click, error tone, sync chime) via Web Audio API.
- Digital LCD gauge displaying active gear, model name, model ID, 12-segment LED tachometer, tmux heartbeat, and last command status.
- Talks to `tmux` without a shell, using exact session names, one command at a time, so text cannot land in another session or get mixed up.
- Strict input validation for tmux session names, target panes, gear keys, commands, and saved `models.json` configuration.
- Locked-down window: sandboxed, no navigation to other pages, a strict content security policy, and no network requests.
- Demo showcase mode (`--demo` flag or `D` hotkey) for cycling through gears without an active tmux session.
- Change which model each gear selects in Settings.

## Architecture

```mermaid
flowchart LR
    UI[React + Framer Motion Renderer] -->|contextBridge window.electronAPI| PL[Electron Preload Script]
    PL -->|IPC invoke/send| MAIN[Electron Main Process]
    MAIN -->|Validate session, pane, gear, command| SEC[electron/tmuxSecurity.js]
    MAIN -->|execFile tmux args array| TMUX[tmux Session running Gemini CLI]
    TMUX -->|capture-pane status poll| MAIN
    MAIN -->|tmux-update event| UI
    UI -->|Gear shift feedback| AUD[Web Audio SoundEngine]
```

## Gear Ratios and Model Mapping

| Gear | Position | Model Name | Gemini CLI Target | Description |
| --- | --- | --- | --- | --- |
| `1` | Top-Left | Flash-Lite | `gemini-3.1-flash-lite` | Ultra-fast, lowest latency, token-efficient |
| `2` | Bottom-Left | Flash | `gemini-2.5-flash` | Balanced high performance and intelligence |
| `3` | Top-Center | Pro | `gemini-2.5-pro` | Maximum reasoning, deep code architecture |
| `4` | Bottom-Center | Auto | `auto` | Dynamic task-aware routing |
| `R` | Bottom-Right | Reset | `auto` | Reset session and restore default model |
| `N` | Center | Neutral | Idle | Disengaged state |

## Download

Installers are on the [Releases page](https://github.com/alshadnjr/detent-relay/releases) once a version is published.

| System | File | Notes |
| --- | --- | --- |
| macOS (Apple silicon) | `mac-arm64.dmg` | Needs tmux: `brew install tmux` |
| macOS (Intel) | `mac-x64.dmg` | Needs tmux: `brew install tmux` |
| Ubuntu, Debian | `linux-amd64.deb` | Installs tmux for you: `sudo apt install ./detent-relay-*.deb` |
| Other Linux | `linux-x86_64.AppImage` | Needs tmux. Use the `.deb` on Ubuntu 24.04 or newer, which blocks the sandbox AppImages rely on |

**macOS will warn you the first time**, because the app is not signed with a paid Apple certificate. After the warning, open System Settings, then Privacy & Security, and choose Open Anyway. You can compare the file with `SHA256SUMS.txt` from the release, or build it yourself.

Then start Gemini CLI in tmux and open Detent Relay:

```bash
tmux new -s detent0 gemini
```

## Quick Start from source

### Prerequisites

- macOS or Linux
- Node.js 22.12+
- `tmux` 3.0+ (`brew install tmux` or `sudo apt install tmux`)
- Gemini CLI (`gemini`)

### Install and Build

```bash
git clone https://github.com/alshadnjr/detent-relay.git
cd detent-relay
npm install
npm run build
```

To make the `detent-relay` command available globally:

```bash
npm link
```

### Run

Start a tmux session with Gemini CLI and open the floating shifter window:

```bash
./bin/detent-relay
```

Or run the web preview with mock tmux state:

```bash
npm run preview
```

### CLI Options

```bash
detent-relay --help            # Show help options
detent-relay --demo            # Launch in automated demo cycle (simulation)
detent-relay --gui-only        # Open shifter window without attaching tmux
detent-relay --session mywork  # Target a custom tmux session name
detent-relay --kill            # Kill active session and background processes
detent-relay --demo --live     # Demo cycle that really types into tmux
```

### Keyboard Shortcuts

- `1` - `4`: Shift directly into gears 1 through 4.
- `R`: Shift into Reverse / Reset.
- `N`: Shift to Neutral.
- `D`: Toggle Demo Showcase mode.
- `M`: Mute or unmute synthesized mechanical audio.
- `Esc`: Close the Settings modal.

## Configuration (`models.json`)

`models.json` holds the defaults. Changes made in Settings are saved in your user folder and take priority:

- macOS: `~/Library/Application Support/Detent Relay/models.json`
- Linux: `~/.config/Detent Relay/models.json`

Delete that file to go back to the defaults. When running from source the folder is called `detent-relay`.


```json
{
  "defaultSession": "detent0",
  "targetPane": "detent0:0.0",
  "soundEnabled": true,
  "hapticFeedback": true,
  "syncIntervalMs": 1500,
  "gears": {
    "1": {
      "key": "1",
      "name": "Flash-Lite",
      "modelId": "gemini-3.1-flash-lite",
      "command": "/model set gemini-3.1-flash-lite",
      "description": "Ultra-fast, lowest latency, token-efficient",
      "tag": "SPEED",
      "color": "#38bdf8",
      "glowColor": "rgba(56, 189, 248, 0.6)"
    }
  }
}
```

## Tech Stack

- **Desktop Shell:** Electron 45, packaged with electron-builder
- **Frontend:** React 19, Vite 6, Tailwind CSS 4, Framer Motion, Lucide React
- **Audio:** Web Audio API procedural sound synthesis
- **Terminal Bridge:** `tmux` via Node.js `child_process.execFile`
- **Testing / CI:** Node.js test runner, Playwright, GitHub Actions on macOS and Ubuntu

## Tests

```bash
npm test              # settings, validation, and a real tmux server on a private socket
npm run test:e2e      # the desktop app with real tmux (on a server: xvfb-run -a npm run test:e2e)
npm run package       # build installers for this system into release/
```

GitHub Actions also builds the installers on macOS and Ubuntu, runs the packaged app on both, and checks that its commands arrive in tmux.

### Publishing a version

1. Update `version` in `package.json` and merge it.
2. Push a matching tag, for example `git tag v1.1.0 && git push origin v1.1.0`.
3. Actions builds and tests the installers, then prepares a draft release. Review it on GitHub and press Publish.

## Limitations

- **Not signed by Apple:** macOS shows a warning on first launch, and there are no automatic updates.
- **Intel Macs:** that installer is built but not run in the automated tests.
- **Pane numbering:** commands go to window 0, pane 0. If your tmux configuration starts counting at 1, set `targetPane` in your settings file, for example `detent0:1.1`.
- **Gemini CLI dependency:** the active model is read from the text on screen, so a change in Gemini CLI's output can break that display.
- **macOS and Linux only:** `tmux` is not available on Windows without WSL.

## Roadmap

- Sign and notarize the macOS app.
- Find the right pane automatically.
- Support other command line tools.
- Support configurable keyboard shortcuts.

## Author

- **S. Alshadh** ([alshadnjr](https://github.com/alshadnjr))

License: MIT (see `LICENSE`).
