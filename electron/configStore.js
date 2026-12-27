import fs from 'node:fs';
import path from 'node:path';
import { isValidSessionName, validateModelsConfig } from './tmuxSecurity.js';

const DEFAULT_SESSION = 'detent0';
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf-8'));

function writeJson(file, data) {
  // Write beside the file, then swap, so a crash cannot leave half a file behind
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(temporary, file);
}

/**
 * Settings start from the `models.json` shipped with the app. Changes are saved in the
 * user's data folder, because an installed app cannot write to its own folder.
 */
export function createConfigStore({ defaultsFile, userDir }) {
  const configFile = path.join(userDir, 'models.json');
  const windowFile = path.join(userDir, 'window-state.json');

  return {
    configFile,

    load() {
      for (const file of [configFile, defaultsFile]) {
        try {
          const config = readJson(file);
          const check = validateModelsConfig(config);
          if (check.ok) return config;
          console.error(`Ignoring ${file}: ${check.error}`);
        } catch (err) {
          if (err.code !== 'ENOENT') console.error(`Ignoring ${file}: ${err.message}`);
        }
      }
      return { gears: {} };
    },

    save(config) {
      const check = validateModelsConfig(config);
      if (!check.ok) return { success: false, error: check.error };
      try {
        writeJson(configFile, config);
        return { success: true };
      } catch (err) {
        console.error('Failed to save settings:', err);
        return { success: false, error: err.message };
      }
    },

    loadWindow() {
      try {
        return readJson(windowFile);
      } catch {
        return null;
      }
    },

    saveWindow(bounds) {
      try {
        writeJson(windowFile, bounds);
      } catch (err) {
        console.error('Failed to save window position:', err);
      }
    },
  };
}

/** Which session and pane to control. A name given at launch wins over saved settings. */
export function resolveTarget(config, launchSession) {
  const session = [launchSession, config.defaultSession].find(isValidSessionName) || DEFAULT_SESSION;
  const pane = config.targetPane;
  // Ignore a saved pane that belongs to a different session
  const usable = typeof pane === 'string' && (pane === session || pane.startsWith(`${session}:`));
  return { session, pane: usable ? pane : `${session}:0.0` };
}

export function launchSessionFrom(argv, env) {
  const flag = argv.find((arg) => arg.startsWith('--session='));
  const name = flag ? flag.slice('--session='.length) : env.DETENT_RELAY_SESSION;
  if (!name) return null;
  if (isValidSessionName(name)) return name;
  console.warn(`Ignoring invalid session name: ${name}`);
  return null;
}
