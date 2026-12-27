import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { _electron as electron } from 'playwright-core';

const root = path.resolve(import.meta.dirname, '..', '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dt-'));
const env = { ...process.env, TMUX_TMPDIR: dir };
delete env.TMUX;
delete env.ELECTRON_RUN_AS_NODE;
const tmux = (...args) => execFileSync('tmux', args, { encoding: 'utf-8', env });
const screen = (name) => tmux('capture-pane', '-t', `=${name}:`, '-p');

// Only for containers that run as root, where Chromium's sandbox cannot start
const sandboxArgs = process.getuid?.() === 0 ? ['--no-sandbox'] : [];

async function launch(t, args = [], extraEnv = {}) {
  const userDir = fs.mkdtempSync(path.join(dir, 'user-'));
  const app = await electron.launch({ args: [...sandboxArgs, `--user-data-dir=${userDir}`, root, ...args], env: { ...env, ...extraEnv } });
  t.after(() => app.close());
  const page = await app.firstWindow();
  const problems = [];
  page.on('pageerror', (err) => problems.push(err.message));
  page.on('console', (msg) => msg.type() === 'error' && problems.push(msg.text()));
  await page.getByText('Quick Select').waitFor();
  return { app, page, problems, userDir };
}

test.before(() => tmux('-f', '/dev/null', 'new-session', '-d', '-s', 'detent0', '-x', '100', '-y', '40', 'cat'));
test.after(() => {
  try { tmux('kill-server'); } catch { /* already gone */ }
  fs.rmSync(dir, { recursive: true, force: true });
});

test('shifting a gear types the command into tmux', async (t) => {
  const { page, problems } = await launch(t);
  await page.locator('header').getByText('detent0', { exact: true }).waitFor();
  await page.keyboard.press('3');
  await page.getByText('/model set gemini-2.5-pro').waitFor();
  assert.match(screen('detent0'), /\/model set gemini-2\.5-pro/);
  assert.deepEqual(problems, []);
});

test('every gear button is fully visible at the smallest size', async (t) => {
  const { app, page } = await launch(t);
  await app.evaluate(({ BrowserWindow }) => {
    const [win] = BrowserWindow.getAllWindows();
    win.setSize(...win.getMinimumSize());
  });
  await page.waitForTimeout(300);
  const { height, bottom, buttons } = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll('.grid-cols-5 button')].map((b) => b.getBoundingClientRect().bottom);
    return { height: window.innerHeight, bottom: Math.max(...boxes), buttons: boxes.length };
  });
  assert.equal(buttons, 5);
  assert.ok(bottom <= height, `buttons end at ${bottom}, window is ${height}`);
});

test('the knob sits exactly on the selected slot, by key and by dragging', async (t) => {
  const { page } = await launch(t);
  await page.locator('header').getByText('detent0', { exact: true }).waitFor();
  const centre = (box) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
  const knob = page.locator('.chrome-knob');
  const slot = (gear) => page.getByTitle(`Shift to Gear ${gear}:`);
  const offset = async (gear) => {
    const [a, b] = [centre(await knob.boundingBox()), centre(await slot(gear).boundingBox())];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  for (const gear of ['1', '2', '3', '4', 'R']) {
    await page.keyboard.press(gear);
    await page.waitForTimeout(700);
    assert.ok(await offset(gear) < 6, `gear ${gear} is off by ${await offset(gear)}px`);
  }

  const [from, to] = [centre(await knob.boundingBox()), centre(await slot('1').boundingBox())];
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(900);
  assert.ok(await offset('1') < 6);
  await page.getByText('/model set gemini-3.1-flash-lite').waitFor();
});

test('without a session it explains how to start one', async (t) => {
  const { page } = await launch(t, ['--session=nothere']);
  await page.getByText('No session').waitFor();
  await page.keyboard.press('1');
  await page.getByText("No tmux session 'nothere'. Start one: tmux new -s nothere gemini").waitFor();
});

test('settings are kept, and a new session name is really used', async (t) => {
  tmux('new-session', '-d', '-s', 'other', '-x', '100', '-y', '40', 'cat');
  const { page, userDir } = await launch(t);
  await page.getByTitle('Settings & Model Config').click();
  await page.getByText('Tmux & Test').click();
  const field = page.getByText('Default Tmux Session:').locator('..').locator('input');

  await field.fill('bad name');
  await page.getByText('Save Changes').click();
  await page.getByRole('alert').getByText('Invalid defaultSession name').waitFor();

  await field.fill('other');
  await page.getByText('Save Changes').click();
  await page.locator('header').getByText('other', { exact: true }).waitFor();
  const before = screen('detent0');
  await page.keyboard.press('2');
  await page.getByText('/model set gemini-2.5-flash').waitFor();
  assert.match(screen('other'), /gemini-2\.5-flash/);
  assert.equal(screen('detent0'), before, 'the old session must not receive anything');
  assert.equal(JSON.parse(fs.readFileSync(path.join(userDir, 'models.json'), 'utf-8')).targetPane, 'other:0.0');
});

test('demo mode never touches tmux', async (t) => {
  tmux('new-session', '-d', '-s', 'quiet', '-x', '100', '-y', '40', 'cat');
  const { page } = await launch(t, ['--demo', '--session=quiet']);
  await page.getByText('(simulated)').waitFor();
  assert.equal((await page.evaluate(() => window.electronAPI.sendCustomCommand('/model'))).demo, true);
  assert.equal(screen('quiet').trim(), '');
});

test('the window is locked down', async (t) => {
  const { app, page } = await launch(t);
  assert.equal(await page.evaluate(() => typeof window.require), 'undefined');
  await page.evaluate(() => { window.location.href = 'https://example.com/'; });
  await page.evaluate(() => { window.open('https://example.com/'); });
  await page.waitForTimeout(500);
  assert.match(page.url(), /^file:.*dist\/index\.html/);
  assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length), 1);
  assert.equal(await page.evaluate(() => fetch('https://example.com/').then(() => 'loaded', () => 'blocked')), 'blocked');

  // Even if another page got into the window, it could not reach tmux
  const refused = await app.evaluate(async ({ BrowserWindow }) => {
    const [win] = BrowserWindow.getAllWindows();
    await win.loadURL('data:text/html,other');
    return win.webContents.executeJavaScript("electronAPI.sendCustomCommand('id').then(() => 'allowed', (e) => e.message)");
  });
  assert.match(refused, /Request refused/);
});

test('does not open whatever happens to run on port 5173', async (t) => {
  const server = http.createServer((_req, res) => res.end('<h1>someone else</h1>'));
  await new Promise((resolve, reject) => server.once('error', reject).listen(5173, resolve));
  t.after(() => server.close());
  const { page } = await launch(t);
  assert.match(page.url(), /^file:/);
});
