import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createConfigStore, launchSessionFrom, resolveTarget } from '../electron/configStore.js';

const defaultsFile = path.resolve(import.meta.dirname, '..', 'models.json');

function makeStore(t) {
  const userDir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'detent-')), 'nested');
  t.after(() => fs.rmSync(path.dirname(userDir), { recursive: true }));
  t.mock.method(console, 'error', () => {});
  return { userDir, store: createConfigStore({ defaultsFile, userDir }) };
}

test('changes are saved in the user folder and the shipped file is left alone', (t) => {
  const { store, userDir } = makeStore(t);
  const shipped = fs.readFileSync(defaultsFile, 'utf-8');
  const config = store.load();
  config.gears['1'].name = 'Mine';
  assert.deepEqual(store.save(config), { success: true });
  assert.equal(store.load().gears['1'].name, 'Mine');
  assert.equal(fs.readFileSync(defaultsFile, 'utf-8'), shipped);
  assert.deepEqual(fs.readdirSync(userDir), ['models.json']);
});

test('a damaged or unsafe settings file falls back to the shipped one', (t) => {
  const { store, userDir } = makeStore(t);
  fs.mkdirSync(userDir);
  for (const bad of ['{ not json', '[]', '{"gears":{"1":{"command":"/model\\nrm -rf"}}}']) {
    fs.writeFileSync(path.join(userDir, 'models.json'), bad);
    assert.equal(store.load().gears['1'].name, 'Flash-Lite');
  }
});

test('invalid settings are refused with a reason and not written', (t) => {
  const { store, userDir } = makeStore(t);
  const result = store.save({ ...store.load(), defaultSession: 'my session' });
  assert.equal(result.success, false);
  assert.match(result.error, /defaultSession/);
  assert.equal(fs.existsSync(userDir), false);
});

test('the pane always belongs to the session being controlled', () => {
  assert.deepEqual(resolveTarget({ defaultSession: 'work', targetPane: 'work:1.2' }), { session: 'work', pane: 'work:1.2' });
  assert.deepEqual(resolveTarget({ defaultSession: 'work', targetPane: 'detent0:0.0' }), { session: 'work', pane: 'work:0.0' });
  assert.deepEqual(resolveTarget({ defaultSession: 'work', targetPane: 'work-2:0.0' }), { session: 'work', pane: 'work:0.0' });
  assert.deepEqual(resolveTarget({ defaultSession: 'saved' }, 'launched'), { session: 'launched', pane: 'launched:0.0' });
  assert.deepEqual(resolveTarget({}), { session: 'detent0', pane: 'detent0:0.0' });
});

test('the session can come from the flag or the environment, and bad names are ignored', (t) => {
  t.mock.method(console, 'warn', () => {});
  assert.equal(launchSessionFrom(['app', '--session=a'], { DETENT_RELAY_SESSION: 'b' }), 'a');
  assert.equal(launchSessionFrom(['app'], { DETENT_RELAY_SESSION: 'b' }), 'b');
  assert.equal(launchSessionFrom(['app', '--session=a;rm'], {}), null);
  assert.equal(launchSessionFrom(['app'], {}), null);
});
