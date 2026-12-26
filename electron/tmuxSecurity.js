export const SESSION_NAME_RE = /^[A-Za-z0-9_-]{1,64}$/;
export const TARGET_PANE_RE = /^[A-Za-z0-9_-]{1,64}(?::\d+(?:\.\d+)?)?$/;
export const MAX_COMMAND_LENGTH = 512;

export function isValidSessionName(name) {
  return typeof name === 'string' && SESSION_NAME_RE.test(name);
}

export function isValidTargetPane(pane) {
  return typeof pane === 'string' && TARGET_PANE_RE.test(pane);
}

export function validateCommand(command) {
  if (typeof command !== 'string') {
    return { ok: false, error: 'Command must be a string' };
  }
  const trimmed = command.trim();
  if (!trimmed) {
    return { ok: false, error: 'Command must not be empty' };
  }
  if (trimmed.length > MAX_COMMAND_LENGTH) {
    return { ok: false, error: `Command exceeds maximum length of ${MAX_COMMAND_LENGTH}` };
  }
  if (/[\0\r\n]/.test(trimmed)) {
    return { ok: false, error: 'Command contains disallowed control characters' };
  }
  return { ok: true, value: trimmed };
}

export function validateGearKey(gearKey, gears) {
  if (typeof gearKey !== 'string' || !gears || typeof gears !== 'object') {
    return false;
  }
  return Object.prototype.hasOwnProperty.call(gears, gearKey);
}

export function validateModelsConfig(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    return { ok: false, error: 'Configuration must be an object' };
  }
  if (config.defaultSession !== undefined && !isValidSessionName(config.defaultSession)) {
    return { ok: false, error: 'Invalid defaultSession name' };
  }
  if (config.targetPane !== undefined && !isValidTargetPane(config.targetPane)) {
    return { ok: false, error: 'Invalid targetPane identifier' };
  }
  if (config.gears !== undefined) {
    if (!config.gears || typeof config.gears !== 'object' || Array.isArray(config.gears)) {
      return { ok: false, error: 'gears must be an object' };
    }
    for (const [key, gear] of Object.entries(config.gears)) {
      if (!gear || typeof gear !== 'object' || Array.isArray(gear)) {
        return { ok: false, error: `Invalid gear entry for '${key}'` };
      }
      const cmdCheck = validateCommand(gear.command);
      if (!cmdCheck.ok) {
        return { ok: false, error: `Invalid command for gear '${key}': ${cmdCheck.error}` };
      }
    }
  }
  return { ok: true };
}
