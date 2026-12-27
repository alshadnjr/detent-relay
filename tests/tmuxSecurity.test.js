import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidSessionName,
  isValidTargetPane,
  validateCommand,
  validateGearKey,
  validateModelsConfig,
} from '../electron/tmuxSecurity.js';

test('isValidSessionName accepts safe names and rejects injection payloads', () => {
  assert.equal(isValidSessionName('detent0'), true);
  assert.equal(isValidSessionName('my_session-2'), true);
  assert.equal(isValidSessionName(''), false);
  assert.equal(isValidSessionName('bad; rm -rf /'), false);
  assert.equal(isValidSessionName('bad$(whoami)'), false);
  assert.equal(isValidSessionName('a:b'), false);
  assert.equal(isValidSessionName('a'.repeat(65)), false);
  assert.equal(isValidSessionName(null), false);
});

test('isValidTargetPane accepts session or session:window.pane only', () => {
  assert.equal(isValidTargetPane('detent0'), true);
  assert.equal(isValidTargetPane('detent0:0'), true);
  assert.equal(isValidTargetPane('detent0:0.0'), true);
  assert.equal(isValidTargetPane('detent0:1.2; id'), false);
  assert.equal(isValidTargetPane(''), false);
  assert.equal(isValidTargetPane('detent0:abc.0'), false);
});

test('validateCommand rejects empty, control characters, and oversized input', () => {
  assert.equal(validateCommand('/model set auto').ok, true);
  assert.equal(validateCommand('').ok, false);
  assert.equal(validateCommand('   ').ok, false);
  assert.equal(validateCommand('/model\nwhoami').ok, false);
  assert.equal(validateCommand('/model\0bad').ok, false);
  assert.equal(validateCommand('x'.repeat(513)).ok, false);
  assert.equal(validateCommand(123).ok, false);
});

test('validateGearKey rejects prototype properties and missing keys', () => {
  const gears = { '1': { command: '/model set auto' } };
  assert.equal(validateGearKey('1', gears), true);
  assert.equal(validateGearKey('2', gears), false);
  assert.equal(validateGearKey('toString', gears), false);
  assert.equal(validateGearKey('__proto__', gears), false);
});

test('validateModelsConfig validates session, pane, and gear commands', () => {
  const valid = {
    defaultSession: 'detent0',
    targetPane: 'detent0:0.0',
    gears: {
      '1': { name: 'Flash-Lite', modelId: 'gemini-3.1-flash-lite', command: '/model set gemini-3.1-flash-lite' },
    },
  };
  assert.equal(validateModelsConfig(valid).ok, true);
  assert.equal(validateModelsConfig({ ...valid, defaultSession: 'bad;id' }).ok, false);
  assert.equal(validateModelsConfig({ ...valid, targetPane: 'bad$(x)' }).ok, false);
  assert.equal(
    validateModelsConfig({
      ...valid,
      gears: { '1': { name: 'Bad', modelId: 'x', command: '/model\nrm' } },
    }).ok,
    false
  );
  assert.equal(validateModelsConfig(null).ok, false);
});
