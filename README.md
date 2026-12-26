# Detent Relay

![CI](https://github.com/alshadnjr/detent-relay/actions/workflows/ci.yml/badge.svg)

A tactile, skeuomorphic manual gear shifter companion app for Gemini CLI with real-time `tmux` synchronization. Built with Electron, React, Framer Motion, Tailwind CSS, and the Web Audio API.

## Demo

![Detent Relay Demo](demo/demo.gif)

[Watch full MP4 demo](demo/demo.mp4)

*Note: Demo recorded from the live Electron desktop app connected to a real `tmux` session (`detent0`).*

## Features

- Skeuomorphic H-pattern gate with drag-and-drop chrome knob, magnetic slot snapping, and spring physics powered by Framer Motion.
- Synthesized mechanical sound effects (metallic gate click, low seating thunk, body resonance, neutral click, error tone, sync chime) via Web Audio API.
- Digital LCD gauge displaying active gear, model name, model ID, 12-segment LED tachometer, tmux heartbeat, and last command status.
- Non-blocking `tmux` IPC bridge using `child_process.execFile` with explicit argument arrays (no shell-string interpolation).
- Strict input validation for tmux session names, target panes, gear keys, commands, and saved `models.json` configuration.
- Electron renderer isolation (`nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`).
- Demo showcase mode (`--demo` flag or `D` hotkey) for cycling through gears without an active tmux session.
- Configurable gear-to-model mapping via `models.json` or the in-app Settings modal.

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

## Quick Start

### Prerequisites

- macOS or Linux
- Node.js 18+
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
```

### Keyboard Shortcuts

- `1` - `4`: Shift directly into gears 1 through 4.
- `R`: Shift into Reverse / Reset.
- `N`: Shift to Neutral.
- `D`: Toggle Demo Showcase mode.
- `M`: Mute or unmute synthesized mechanical audio.
- `Esc`: Close the Settings modal.

## Configuration (`models.json`)

Gear definitions and default session settings live in `models.json`:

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

- **Desktop Shell:** Electron 34 (`sandbox: true`, `contextIsolation: true`)
- **Frontend:** React 19, Vite 6, Tailwind CSS 4, Framer Motion, Lucide React
- **Audio:** Web Audio API procedural sound synthesis
- **Terminal Bridge:** `tmux` via Node.js `child_process.execFile`
- **Testing / CI:** Node.js built-in test runner (`node --test`), GitHub Actions

## Tests

```bash
npm test
npm run build
```

The test suite in `electron/tmuxSecurity.test.js` covers session name validation, target pane validation, command sanitization/length checks, gear key lookup safety, and `models.json` validation.

## Limitations

- **Electron version:** `package.json` pins Electron `^34.2.0`; `npm audit` reports 2 high-severity advisories tied to `electron` and `extract-zip` that require a breaking upgrade to Electron 45.
- **Desktop binary runtime:** Live tmux shifting and `sandbox: true` inside the Electron shell depend on the platform Electron binary being installed (not blocked by `--ignore-scripts` / `allow-scripts`).
- **Gemini CLI dependency:** Status detection parses `/model` output from the tmux pane buffer, which depends on Gemini CLI formatting.
- **macOS/Linux only:** Requires `tmux`, which is not natively available on Windows without WSL.

## Roadmap

- Evaluate upgrading to a newer supported Electron major version to clear remaining audit advisories.
- Add automated integration tests against a headless tmux session in CI.
- Add optional custom sound pack documentation.
- Support configurable keyboard shortcuts inside `models.json`.

## Author

- **S. Alshadh** ([alshadnjr](https://github.com/alshadnjr))

License: MIT (see `LICENSE`).
