import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createTmuxBridge, findTmux, parseActiveModel } from '../electron/tmuxBridge.js';

const tmux = (...args) => execFileSync('tmux', args, { encoding: 'utf-8' });
const settle = () => new Promise((resolve) => setTimeout(resolve, 200));
const screen = (name) => tmux('capture-pane', '-t', `=${name}:`, '-p').split('\n').filter(Boolean);

test('against a real tmux server', { skip: !findTmux() && 'tmux is not installed' }, async (t) => {
  // A private server, so the tests never touch sessions you have open
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dt-'));
  process.env.TMUX_TMPDIR = dir;
  delete process.env.TMUX;
  const start = (name) => tmux('-f', '/dev/null', 'new-session', '-d', '-s', name, '-x', '100', '-y', '30', 'cat');
  t.after(() => {
    tmux('kill-server');
    fs.rmSync(dir, { recursive: true });
  });
  const bridge = createTmuxBridge();
  start('detent0-work');

  await t.test('never types into a session whose name only starts the same', async () => {
    assert.equal(await bridge.hasSession('detent0'), false);
    await assert.rejects(bridge.sendLine('detent0:0.0', 'secret'));
    await assert.rejects(bridge.sendLine('detent0', 'secret'));
    await settle();
    assert.deepEqual(screen('detent0-work'), []);
  });

  start('detent0');

  await t.test('types one line and presses Enter in the right session', async () => {
    assert.equal(await bridge.hasSession('detent0'), true);
    await bridge.sendLine('detent0:0.0', '/model set auto');
    await settle();
    assert.deepEqual(screen('detent0'), ['/model set auto', '/model set auto']);
    assert.match(await bridge.readScreen('detent0:0.0'), /\/model set auto/);
    assert.deepEqual(screen('detent0-work'), []);
  });

  await t.test('sends shell characters and option-like text literally', async () => {
    start('literal');
    const line = `-l $(touch ${dir}/hacked); \`id\` "x" Enter`;
    await bridge.sendLine('literal', line);
    await settle();
    assert.deepEqual(screen('literal'), [line, line]);
    assert.equal(fs.existsSync(path.join(dir, 'hacked')), false);
  });

  await t.test('quick shifts are sent one after another', async () => {
    start('fast');
    const lines = ['/model set one', '/model set two', '/model set three'];
    await Promise.all(lines.map((line) => bridge.sendLine('fast:0.0', line)));
    await settle();
    assert.deepEqual(screen('fast'), lines.flatMap((line) => [line, line]));
  });

  await t.test('keeps working after a failed send', async () => {
    await assert.rejects(bridge.sendLine('missing:0.0', 'x'));
    await bridge.sendLine('literal', 'after');
  });
});

test('finds tmux even when the desktop gives a short PATH', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bin-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  assert.equal(findTmux('', [dir]), null);
  fs.writeFileSync(path.join(dir, 'tmux'), '');
  assert.equal(findTmux('', [dir]), null, 'must be executable');
  fs.chmodSync(path.join(dir, 'tmux'), 0o755);
  assert.equal(findTmux('', [dir]), path.join(dir, 'tmux'));
  assert.equal(findTmux('.:relative', []), null, 'never runs tmux from the current folder');
});

test('reports a missing tmux instead of crashing', async () => {
  const bridge = createTmuxBridge({ tmuxPath: () => null });
  assert.equal(bridge.isInstalled(), false);
  assert.equal(await bridge.hasSession('x'), false);
  await assert.rejects(bridge.sendLine('x', 'y'), /not installed/);
});

test('reads the active model from the screen', () => {
  assert.equal(parseActiveModel('Model set to gemini-2.5-pro\nModel set to gemini-2.5-flash\n> '), 'gemini-2.5-flash');
  assert.equal(parseActiveModel('~/code   sandbox   /model\nmain     none      gemini-2.5-pro\n'), 'gemini-2.5-pro');
  assert.equal(parseActiveModel('dir   /model\nmain  Auto\n'), null);
  assert.equal(parseActiveModel(''), null);
});
