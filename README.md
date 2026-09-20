# 🏎️ Gemini Shift

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org)
[![Electron](https://img.shields.io/badge/Electron-v34-47848F?logo=electron)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-v19-61DAFB?logo=react)](https://react.dev/)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-Physics-black?logo=framer)](https://www.framer.com/motion/)

<br />

**A tactile, skeuomorphic manual transmission model switcher for Gemini CLI with real-time tmux synchronization.**

<br />

```
   ┌─────────────────────────────────────────────────────────┐
   │                                                         │
   │      [  DEMO SHOWCASE / SCREENSHOT PREVIEW  ]           │
   │                                                         │
   │            🏎️  G E M I N I   S H I F T                  │
   │                                                         │
   │          ╭───────────────────────────────────╮          │
   │          │  GEAR 1: FLASH-LITE  ● SYNCED     │          │
   │          │  STATUS: /model set gemini-3.1    │          │
   │          ╰───────────────────────────────────╯          │
   │                       ( 1 ) ( 3 )                       │
   │                         |     |                         │
   │                     ===[  N E U T R A L  ]===           │
   │                         |     |     |                   │
   │                       ( 2 ) ( 4 ) ( R )                 │
   │                                                         │
   └─────────────────────────────────────────────────────────┘
```
*(Drop your recorded demo GIF or screenshot here at `assets/hero-demo.gif`)*

<br />

</div>

---

## ⚡ Why Gemini Shift?

When working in the terminal with AI agents, switching between fast, lightweight models and deep reasoning models typically involves breaking your flow to type `/model set ...` or navigating multi-step dialogs.

**Gemini Shift** turns model selection into a satisfying, tactile physical experience. Moving a manual 6-speed gear shifter on a floating companion console instantly drives your live Gemini CLI session in the background.

---

## ✨ Features

- **🕹️ Skeuomorphic Shift Console & Physics**:
  - Polished chrome H-pattern gate faceplate with laser-cut channels and recessed leather gaiter.
  - 3D spherical chrome knob with radial reflections, specular highlights, and shift schematic cap.
  - Authentic spring physics powered by **Framer Motion** with drag-and-drop, magnetic slot snapping, and direct clicks.
  - Web Audio API synthesized mechanical sounds: metallic gate clacks, resonant pings, and gear seating thuds.
- **📟 Digital LCD Dashboard**:
  - Oversized 7-segment gear number (`1`, `2`, `3`, `4`, `R`, `N`).
  - Active model name, model ID, and category tags (`SPEED`, `BALANCED`, `COMPLEX`, `DEFAULT`, `RESET`).
  - Real-time tmux connection heartbeat and live `/model` sync confirmation (`✓` / `✗`).
- **⚡ Non-Blocking Tmux Automation**:
  - Direct background key injection via `tmux send-keys` (`C-u` + command + `Enter`).
  - Continuous pane buffer scanning confirms active model synchronization.
  - Window position and size memory across launches.
- **🎥 Demo Showcase Mode (`--demo`)**:
  - Automated presentation cycle that shifts through all gears for clean video recording.
- **⚙️ Hotkey & Config Customization**:
  - Keyboard shortcuts (`1`-`4`, `R`, `N`, `D` for Demo).
  - Modify models and session names anytime in `models.json` without writing code.

---

## 🏎️ Gear Ratios & Model Mapping

| Gear | Position | Model Name | Gemini CLI Target | Description |
| :---: | :---: | :--- | :--- | :--- |
| **1** | Top-Left | **Flash-Lite** | `gemini-3.1-flash-lite` | Ultra-fast, lowest latency, token-efficient |
| **2** | Bottom-Left | **Flash** | `gemini-2.5-flash` | Balanced speed and deep intelligence |
| **3** | Top-Center | **Pro** | `gemini-2.5-pro` | Maximum reasoning, complex code architecture |
| **4** | Bottom-Center | **Auto** | `auto` | Adaptive dynamic model routing |
| **R** | Bottom-Right | **Reset** | `auto` | Restore default session model |
| **N** | Center | **Neutral** | *Idle* | Disengaged state |

---

## 📦 Installation

### 1. Prerequisites
- **macOS** or **Linux**
- **tmux** (3.0+)
  ```bash
  # macOS
  brew install tmux

  # Linux (Ubuntu/Debian)
  sudo apt install tmux
  ```
- **Gemini CLI** (`gemini-cli`)
  ```bash
  brew install gemini-cli
  # or: npm install -g @google/gemini-cli
  ```
- **Node.js** (v18+)

### 2. Install Gemini Shift
Clone the repository and install dependencies:
```bash
git clone https://github.com/alshadnjr/gemini-shift.git
cd gemini-shift
npm install
npm run build
```

To install globally so `gemini-shift` is available everywhere:
```bash
npm link
# or: npm install -g .
```

---

## 🚀 Usage

### 1. Start Gemini Shift
Run the launcher from anywhere in your terminal:
```bash
gemini-shift
```
This single command will:
1. Initialize a tmux session named `gemshift0` with `gemini`.
2. Open the always-on-top Gear Shifter window docked beside your terminal.
3. Attach your terminal to the live session.
4. Clean up the window automatically when you exit the session.

### 2. Automatic Launch with `gemini` (Recommended)
Add an alias to your `~/.zshrc` or `~/.bashrc`:
```bash
alias gemini="gemini-shift"
```
Reload your configuration:
```bash
source ~/.zshrc
```
Now typing `gemini` opens both your interactive CLI and the floating shifter!

### 3. Demo Showcase Mode (For Screen Recording)
To record a showcase clip without needing an active tmux session:
```bash
gemini-shift --demo
```
Or press the **`D`** key inside the app to toggle demo mode on and off.

### 4. CLI Flags
```bash
gemini-shift --help           # View help options
gemini-shift --demo           # Launch in automated demo cycle
gemini-shift --gui-only       # Open shifter window without attaching tmux
gemini-shift --session mywork # Target a custom tmux session name
gemini-shift --kill           # Kill active session and background processes
```

---

## 🎮 Controls & Keyboard Shortcuts

- **Keys `1` – `4`**: Shift directly into Gears 1, 2, 3, or 4.
- **Key `R`**: Shift into Reverse / Reset.
- **Key `N`**: Shift to Neutral.
- **Key `D`**: Toggle Automated Demo Showcase.
- **Mouse Drag**: Grab the chrome knob and drag through gate slots.
- **Click**: Click any gear slot or bottom quick-select badge.
- **Pin Icon**: Toggle Always-on-Top floating mode.
- **Speaker Icon**: Mute / Unmute mechanical sound effects.
- **Settings Icon**: Open configuration editor.

---

## 🛠️ Adding Custom Models in `models.json`

Gears are fully configurable via [`models.json`](file:///Users/alshadh/.gemini/antigravity-ide/scratch/gemini-shift/models.json):

```json
{
  "defaultSession": "gemshift0",
  "targetPane": "gemshift0:0.0",
  "soundEnabled": true,
  "syncIntervalMs": 1500,
  "gears": {
    "1": {
      "key": "1",
      "name": "Flash-Lite",
      "modelId": "gemini-3.1-flash-lite",
      "command": "/model set gemini-3.1-flash-lite",
      "description": "Ultra-fast, lowest latency",
      "tag": "SPEED",
      "color": "#38bdf8",
      "glowColor": "rgba(56, 189, 248, 0.6)"
    }
  }
}
```

To assign a new model (such as a preview release or fine-tuned model):
1. Update `modelId` (e.g. `"gemini-3.1-pro-preview"`).
2. Update `command` to `"/model set <your-model-id>"`.
3. Set your preferred `color` and display `name`.

---

## 🔧 Troubleshooting

<details>
<summary><b>1. "tmux: command not found"</b></summary>

Install tmux via your package manager:
```bash
brew install tmux       # macOS
sudo apt install tmux   # Ubuntu/Debian
```
</details>

<details>
<summary><b>2. "No active tmux session" / Red status LED</b></summary>

Make sure the tmux session name matches what is specified in `models.json` (default: `gemshift0`). Launching via `gemini-shift` manages this automatically. To start a custom session manually:
```bash
tmux new-session -d -s gemshift0 -x 120 -y 40 "gemini"
```
</details>

<details>
<summary><b>3. Model does not switch in Gemini CLI</b></summary>

Gemini CLI v0.46.0+ uses `/model set <model-name>`. You can test direct command delivery from within the app by opening **Settings (⚙️) -> Tmux & Test -> Send Command**.
</details>

<details>
<summary><b>4. Resetting window position</b></summary>

If the window moves off-screen, simply delete `window-state.json` in the project directory to reset to default center coordinates.
</details>

---

## 🏗️ Architecture

```
gemini-shift/
├── bin/
│   └── gemini-shift          # Shell launcher & tmux lifecycle manager
├── electron/
│   ├── main.js               # Electron main process & IPC tmux bridge
│   └── preload.js            # Secure contextBridge API
├── src/
│   ├── audio/
│   │   └── soundEffects.js   # Web Audio API mechanical sound synthesizer
│   ├── components/
│   │   ├── EngravedHeader.jsx# Skeuomorphic titanium header & torx screws
│   │   ├── LcdGauge.jsx      # Digital LCD gauge & live sync ticker
│   │   ├── ShifterGate.jsx   # Chrome H-pattern gate & Framer Motion physics
│   │   ├── GearLabels.jsx    # Tactile gear badges & hotkey indicators
│   │   └── SettingsModal.jsx # In-app configuration editor
│   ├── utils/
│   │   └── tmuxClient.js     # Renderer IPC wrapper
│   ├── App.jsx               # App shell, hotkeys & demo loop
│   ├── App.css               # Skeuomorphic textures & chrome bevels
│   └── index.css             # Tailwind CSS & base resets
├── models.json               # Gear-to-model configuration
├── LICENSE                   # MIT License
└── package.json              # Project manifest
```

---

## 📄 License

MIT © [alshadnjr](https://github.com/alshadnjr)
