#!/usr/bin/env node
import fs from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { initPokoEnv } from "../src/env/init.js";
import { packagePath, toPosix } from "../src/utils/paths.js";
import { log, resolveLevel } from "../src/utils/log/logger.js";
import chalk from "chalk";
import { makeEleventyLogger } from "../src/utils/log/eleventy-logger.js";

const CONFIG_CANDIDATES = [
  "eleventy.config.js",
  "eleventy.config.mjs",
  "eleventy.config.cjs",
  ".eleventy.js",
];

const USAGE = `poko <command> [options]

Commands:
  build            Build the site into the output directory
  dev              Build, watch and serve the site
  deploy-cloudflare <dir>  Deploy a built site via poko-console (CI use)

Options:
  --config <path>  Eleventy config file (default: the first eleventy.config.* found in the current directory)
  --port <number>  Dev server port (default: 8080)
`;

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const options = {};
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === "--config" || arg === "--port") {
      options[arg.slice(2)] = rest[++i];
    } else if (arg.startsWith("--config=") || arg.startsWith("--port=")) {
      const [key, value] = arg.split("=");
      options[key.slice(2)] = value;
    } else {
      throw new Error(`Unknown option "${arg}"`);
    }
  }
  return { command, options };
}

// Eleventy reads `dir`, `templateFormats` and `pathPrefix` from the config file
// it loads, so the consumer's config — usually a thin re-export of the engine's
// one — takes precedence over the engine's own.
function resolveConfigPath(cwd, explicitPath) {
  if (explicitPath) return resolve(cwd, explicitPath);
  const found = CONFIG_CANDIDATES.map((name) => resolve(cwd, name)).find(
    (path) => fs.existsSync(path),
  );
  return found || packagePath("eleventy.config.js");
}

// Renders the warnings/errors maps drained by log.finish() as milestone
// digests — post-build in `poko build`, per-rebuild in `poko dev`.
const KIND_STYLE = {
  warning: { glyph: "warn", paint: chalk.bold.yellow, detail: "warn" },
  error: { glyph: "error", paint: chalk.bold.red, detail: "error" },
};

function reportIssues({ warnings, errors }) {
  const summarize = (entries, kind) => {
    if (!entries.length) return;
    const { glyph, paint, detail } = KIND_STYLE[kind];
    const label = `${entries.length} ${kind}${entries.length === 1 ? "" : "s"}`;
    log.digest(
      "milestone",
      "build",
      `${kind}s.summary`,
      paint(`${label} (POKO_LOG_LEVEL=${detail} for detail)`),
      entries.map(
        ({ scope, event, msg, occurrences }) =>
          `${scope}.${event} ×${occurrences ?? 1} — ${msg}`,
      ),
      {
        [`${kind}s`]: entries.map(({ scope, event, msg, occurrences }) => ({
          scope,
          event,
          msg,
          occurrences,
        })),
      },
      glyph,
    );
  };
  summarize(warnings, "warning");
  summarize(errors, "error");
}

export async function run(argv) {
  // deploy-cloudflare runs inside a consumer site's CI without a site config
  // — dispatch before parseArgs/initPokoEnv so it stays env-independent.
  if (argv[0] === "deploy-cloudflare") {
    const { main } = await import("./deploy-cloudflare.mjs");
    return main(argv[1]);
  }

  const { command, options } = parseArgs(argv);

  if (!command || command === "help" || command === "--help") {
    console.log(USAGE);
    return;
  }
  if (command !== "build" && command !== "dev") {
    throw new Error(`Unknown command "${command}"\n\n${USAGE}`);
  }

  const cwd = process.cwd();
  const serve = command === "dev";
  if (serve) process.env.ELEVENTY_RUN_MODE ||= "serve";
  // Defaults differ per command — `poko build` is milestone-quiet, `poko dev`
  // is informative. Explicit POKO_LOG_LEVEL/DEBUG win via resolveLevel.
  log.configure({
    mode: command,
    level: resolveLevel(process.env, serve ? "info" : "milestone"),
  });

  const env = await initPokoEnv({ cwd });
  log.milestone(
    "cli",
    "cli.start",
    `${command} · ${env.BUILD_LEVEL} · base ${env.BASE_URL}`,
    {
      buildLevel: env.BUILD_LEVEL,
      baseUrl: env.BASE_URL,
    },
  );
  const { default: Eleventy } = await import("@11ty/eleventy");

  const input = env.WORKING_DIR_ABSOLUTE;
  const output = env.OUTPUT_DIR_ABSOLUTE;
  const configPath = toPosix(resolveConfigPath(cwd, options.config));

  const elev = new Eleventy(input, output, {
    configPath,
    runMode: serve ? "serve" : "build",
  });

  // Eleventy wraps failures in errors whose message only names the file at
  // fault (e.g. "Error in your Eleventy config file '…'"); the real cause
  // lives on the `originalError` chain. Routing through its own error
  // handler reports the whole chain, like `npx eleventy` does.
  try {
    await elev.init();
    // eleventyConfig only exists after init(); setLogger propagates the
    // facade to plugins and eleventy-img. The writer keeps the logger it
    // was assigned during init, so it must be swapped too — templates
    // inherit from the writer (per-file "Writing …" lines).
    const eleventyLogger = makeEleventyLogger(log);
    elev.logger = eleventyLogger;
    elev.writer.logger = eleventyLogger;

    if (!serve) {
      const phase = log.phase("build", "building…", "milestone");
      const started = Date.now();
      await elev.write();
      const meta = elev.writer.getMetadata();
      phase.done(
        `${meta.writeCount} written, ${meta.copyCount} copied${meta.skipCount ? `, ${meta.skipCount} skipped` : ""}`,
        {
          event: "build.done",
          written: meta.writeCount,
          copied: meta.copyCount,
          skipped: meta.skipCount,
          durationMs: Date.now() - started,
        },
      );
      reportIssues(log.finish());
      return;
    }

    // Dev-mode only: routes eleventy-dev-server messages (Server at, file
    // changed) through the facade as well.
    elev.eleventyServe.logger = eleventyLogger;
    // Per-rebuild digest + drain so warning counts stay per-build and the
    // maps don't accumulate across a dev session.
    elev.eleventyConfig?.on?.("eleventy.after", () =>
      reportIssues(log.finish()),
    );

    await elev.watch();
    elev.serve(Number(options.port) || 8080);
  } catch (error) {
    elev.errorHandler.fatal(error, "Eleventy error");
    if (error instanceof Error) error.eleventyReported = true;
    throw error;
  }
}

export function runCli(argv = process.argv.slice(2)) {
  return run(argv).catch((error) => {
    // Errors already reported by elev.errorHandler are not printed twice.
    if (!error?.eleventyReported) {
      log.error("cli", "cli.fatal", error?.message || String(error), {
        stack: error?.stack,
      });
    }
    process.exitCode = 1;
  });
}

// `node_modules/.bin/poko` is a symlink to this file, so compare real paths.
function isMainModule() {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return import.meta.url === pathToFileURL(fs.realpathSync(entry)).href;
  } catch (error) {
    return false;
  }
}

if (isMainModule()) {
  await runCli();
}
