import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

import { inspectLocalDependencies } from "./dependency-policy.mjs";
import { isSupportedNodeVersion, isSupportedNpmVersion } from "../src/tooling/runtime-policy.mjs";

export const GATE_SCRIPTS = Object.freeze([
  "typecheck",
  "lint",
  "test",
  "test:db",
  "build",
]);

/** @param {string | undefined} userAgent */
function readNpmVersion(userAgent) {
  if (typeof userAgent !== "string") {
    return null;
  }

  const match = /^npm\/(\d+\.\d+\.\d+)(?:\s|$)/.exec(userAgent);
  return match?.[1] ?? null;
}

/** @param {string} script */
function executeNpmScript(script) {
  return new Promise((resolveExitCode) => {
    const executable = process.platform === "win32" ? "npm.cmd" : "npm";
    const child = spawn(executable, ["run", script], {
      shell: process.platform === "win32",
      stdio: "inherit",
      windowsHide: true,
    });

    child.once("error", (error) => {
      const errorCode =
        typeof error === "object" && error !== null && "code" in error
          ? String(error.code)
          : "SPAWN_ERROR";
      console.error(`Unable to start quality check "${script}" (${errorCode}).`);
      resolveExitCode(1);
    });
    child.once("close", (code) => resolveExitCode(code ?? 1));
  });
}

/**
 * @param {string} nodeVersion
 * @param {string | null} npmVersion
 * @returns {string | null}
 */
function getRuntimeError(nodeVersion, npmVersion) {
  if (!isSupportedNodeVersion(nodeVersion)) {
    return `Node.js 22.16.0 is required for the quality gate (received ${nodeVersion}).`;
  }
  if (typeof npmVersion !== "string" || !isSupportedNpmVersion(npmVersion)) {
    return `npm 10.9.2 is required for the quality gate (received ${npmVersion ?? "unknown"}).`;
  }
  return null;
}

/**
 * @param {() => Promise<string[]>} checkDependencies
 * @param {(script: string) => Promise<number>} execute
 * @param {(message: string) => void} writeError
 * @returns {Promise<number>}
 */
async function runRequiredChecks(checkDependencies, execute, writeError) {
  const dependencyIssues = await checkDependencies();
  if (dependencyIssues.length > 0) {
    writeError(`Local dependency verification failed: ${dependencyIssues.join(" ")}`);
    return 1;
  }

  for (const script of GATE_SCRIPTS) {
    const exitCode = await execute(script);
    if (!Number.isInteger(exitCode) || exitCode !== 0) {
      return Number.isInteger(exitCode) ? exitCode : 1;
    }
  }
  return 0;
}

/**
 * Run the required checks serially and stop on the first failure.
 * @param {{
 *   nodeVersion?: string,
 *   npmVersion?: string | null,
 *   execute?: (script: string) => Promise<number>,
 *   checkDependencies?: () => Promise<string[]>,
 *   writeError?: (message: string) => void,
 * }} [options]
 * @returns {Promise<number>}
 */
export async function runGate(options = {}) {
  const nodeVersion = options.nodeVersion ?? process.versions.node;
  const npmVersion = options.npmVersion === undefined
    ? readNpmVersion(process.env.npm_config_user_agent)
    : options.npmVersion;
  const execute = options.execute ?? executeNpmScript;
  const checkDependencies = options.checkDependencies ?? inspectLocalDependencies;
  const writeError = options.writeError ?? console.error;

  const runtimeError = getRuntimeError(nodeVersion, npmVersion);
  if (runtimeError) {
    writeError(runtimeError);
    return 1;
  }
  return runRequiredChecks(checkDependencies, execute, writeError);
}

const invokedPath = process.argv[1];
if (invokedPath && resolve(invokedPath) === fileURLToPath(import.meta.url)) {
  runGate()
    .then((exitCode) => {
      process.exitCode = exitCode;
    })
    .catch(() => {
      console.error("The quality gate runner failed unexpectedly.");
      process.exitCode = 1;
    });
}
