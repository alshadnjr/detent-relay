import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// An app opened from Finder or a desktop menu does not get the terminal's PATH
const COMMON_BIN_DIRS = [
  '/opt/homebrew/bin',
  '/usr/local/bin',
  '/opt/local/bin',
  '/home/linuxbrew/.linuxbrew/bin',
  '/usr/bin',
  '/bin',
];

export function findTmux(envPath = process.env.PATH || '', commonDirs = COMMON_BIN_DIRS) {
  for (const dir of [...envPath.split(path.delimiter), ...commonDirs]) {
    if (!path.isAbsolute(dir)) continue;
    const candidate = path.join(dir, 'tmux');
    try {
      fs.accessSync(candidate, fs.constants.X_OK);
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch {
      // Not here, keep looking
    }
  }
  return null;
}

// tmux treats "detent0" as a prefix, so it would also match a session called "detent0-work".
// The leading "=" asks for the exact name.
export function exactTarget(target) {
  return target.includes(':') ? `=${target}` : `=${target}:`;
}

export function parseActiveModel(screen) {
  const lines = screen.split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    const match = lines[i].match(/Model set to ([\w.-]+)/);
    if (match) return match[1];
  }
  // Otherwise read the footer: the model is the last column under the "/model" heading
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].includes('/model')) continue;
    const candidate = (lines[i + 1] || '').trim().split(/\s{2,}/).pop();
    if (candidate && candidate !== 'Auto') return candidate;
  }
  return null;
}

export function createTmuxBridge({ tmuxPath = findTmux, run = execFileAsync } = {}) {
  let queue = Promise.resolve();

  const tmux = (...args) => {
    const bin = tmuxPath();
    if (!bin) throw new Error('tmux is not installed');
    return run(bin, args, { timeout: 5000 });
  };

  async function hasSession(session) {
    try {
      await tmux('has-session', '-t', `=${session}`);
      return true;
    } catch {
      return false;
    }
  }

  async function typeLine(pane, line) {
    const target = exactTarget(pane);
    await tmux('send-keys', '-t', target, 'C-u');
    await sleep(80);
    await tmux('send-keys', '-t', target, '-l', '--', line);
    await sleep(100);
    await tmux('send-keys', '-t', target, 'Enter');
  }

  return {
    isInstalled: () => Boolean(tmuxPath()),
    hasSession,

    // One line at a time: two quick shifts must not mix their text together
    sendLine(pane, line) {
      const result = queue.then(() => typeLine(pane, line));
      queue = result.catch(() => {});
      return result;
    },

    async readScreen(pane) {
      const { stdout } = await tmux('capture-pane', '-t', exactTarget(pane), '-p');
      return stdout;
    },
  };
}
