// Runs a built app the way a user would, without any test hooks.
// Usage: APP="release/linux-unpacked/detent-relay" node --test tests/packaged/packaged.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { findTmux } from '../../electron/tmuxBridge.js';

test('the packaged app controls tmux and keeps its settings in the user folder', { timeout: 60_000 }, async (t) => {
  const appPath = path.resolve(process.env.APP);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dt-'));
  // The short PATH an app gets when it is opened from Finder
  const env = { ...process.env, TMUX_TMPDIR: dir, PATH: '/usr/bin:/bin:/usr/sbin:/sbin' };
  delete env.TMUX;
  const tmux = (...args) => execFileSync(findTmux(), args, { encoding: 'utf-8', env });
  tmux('-f', '/dev/null', 'new-session', '-d', '-s', 'pkg', '-x', '100', '-y', '40', 'cat');

  const root = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  const app = spawn(appPath, [...root, `--user-data-dir=${dir}/user`, '--demo', '--live', '--session=pkg'], { env });
  let output = '';
  app.stdout.on('data', (chunk) => { output += chunk; });
  app.stderr.on('data', (chunk) => { output += chunk; });
  const exited = new Promise((resolve) => app.once('exit', resolve));
  t.after(() => {
    app.kill('SIGKILL');
    tmux('kill-server');
  });

  // Live demo mode shifts by itself, so the commands arriving in tmux prove every part works
  const expected = ['gemini-3.1-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-pro'];
  let screen = '';
  for (let i = 0; i < 80 && !expected.every((model) => screen.includes(`/model set ${model}`)); i++) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    screen = tmux('capture-pane', '-t', '=pkg:', '-p');
  }
  for (const model of expected) assert.ok(screen.includes(`/model set ${model}`), `${model} missing.\n${screen}\n${output}`);

  app.kill('SIGTERM');
  await exited;
  assert.ok(fs.existsSync(path.join(dir, 'user', 'window-state.json')), 'window position was not saved');
});
