// Browser shim for the node log facade (`src/utils/log/logger.js`), bundled
// into the CMS preview renderer in place of the real module — same import
// shim pattern as env.config.js → browser-env.js. Preview keeps its own
// console so warnings stay visible there; everything else is a no-op.

const warn = (scope, _event, msg) => console.warn(`[${scope}] ${msg}`);
const noop = () => {};
// Process-bound dedupe, matching the node facade's onceSeen.
const onceSeen = new Set();

export const log = {
  level: "warn",
  format: "pretty",
  mode: "preview",
  runId: "preview",
  warnings: new Map(),
  errors: new Map(),
  milestone: (scope, _event, msg) => console.info(`[${scope}] ${msg}`),
  digest: (_lvl, scope, _event, msg, lines = []) =>
    console.info(`[${scope}] ${msg}`, ...lines),
  debug: noop,
  info: noop,
  infoOnce: noop,
  warn,
  warnOnce: (key, scope, _event, msg) => {
    if (onceSeen.has(key)) return;
    onceSeen.add(key);
    warn(scope, _event, msg);
  },
  error: (scope, _event, msg) => console.error(`[${scope}] ${msg}`),
  emit: noop,
  event: noop,
  progress: noop,
  phase: () => ({ done: noop, fail: noop, progress: noop }),
  finish: () => ({ warnings: [], errors: [] }),
  redact: (o) => o,
  configure: () => log,
  isEnabled: () => false,
};

export const createLogger = () => log;
export const resolveLevel = () => "warn";
export const resolveFormat = () => "pretty";
export const LEVELS = {
  silent: 0,
  milestone: 1,
  error: 2,
  warn: 3,
  info: 4,
  debug: 5,
};
export const SCHEMA_VERSION = 1;
