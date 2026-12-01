import assert from "node:assert/strict";
import test from "node:test";

import { GATE_SCRIPTS, runGate } from "../../scripts/gate.mjs";
import {
  isSupportedNodeVersion,
  isSupportedNpmVersion,
  isSupportedPgvectorVersion,
  isSupportedPostgresVersionNumber,
} from "../../src/tooling/runtime-policy.mjs";

test("the quality gate runs every required check in policy order", async () => {
  const invoked = [];
  const exitCode = await runGate({
    nodeVersion: "22.16.0",
    npmVersion: "10.9.2",
    checkDependencies: async () => [],
    execute: async (script) => {
      invoked.push(script);
      return 0;
    },
    writeError: () => assert.fail("A valid runtime must not write an error."),
  });

  assert.equal(exitCode, 0);
  assert.deepEqual(invoked, ["typecheck", "lint", "test", "test:db", "build"]);
  assert.deepEqual(invoked, GATE_SCRIPTS);
});

test("the quality gate refuses to use globally installed tools when local dependencies are missing", async () => {
  const invoked = [];
  const errors = [];
  const exitCode = await runGate({
    nodeVersion: "22.16.0",
    npmVersion: "10.9.2",
    checkDependencies: async () => ["eslint@10.15.0 is not installed locally"],
    execute: async (script) => {
      invoked.push(script);
      return 0;
    },
    writeError: (message) => errors.push(message),
  });

  assert.equal(exitCode, 1);
  assert.deepEqual(invoked, []);
  assert.match(errors.join("\n"), /eslint@10\.15\.0 is not installed locally/);
});

test("the quality gate stops at the first failing check and preserves its exit code", async () => {
  const invoked = [];
  const exitCode = await runGate({
    nodeVersion: "22.16.0",
    npmVersion: "10.9.2",
    checkDependencies: async () => [],
    execute: async (script) => {
      invoked.push(script);
      return script === "lint" ? 17 : 0;
    },
    writeError: () => assert.fail("A child exit code must not be rewritten as a runtime error."),
  });

  assert.equal(exitCode, 17);
  assert.deepEqual(invoked, ["typecheck", "lint"]);
});

test("the quality gate refuses an unsupported Node runtime before running checks", async () => {
  const invoked = [];
  const errors = [];
  const exitCode = await runGate({
    nodeVersion: "26.0.0",
    npmVersion: "10.9.2",
    execute: async (script) => {
      invoked.push(script);
      return 0;
    },
    writeError: (message) => errors.push(message),
  });

  assert.equal(exitCode, 1);
  assert.deepEqual(invoked, []);
  assert.match(errors[0] ?? "", /Node\.js 22\.16\.0 is required/);
});

test("runtime policy accepts only the pinned Node patch version", () => {
  assert.equal(isSupportedNodeVersion("22.16.0"), true);
  assert.equal(isSupportedNodeVersion("22.16.1"), false);
  assert.equal(isSupportedNodeVersion("22.15.0"), false);
  assert.equal(isSupportedNodeVersion("26.0.0"), false);
  assert.equal(isSupportedNodeVersion("22.invalid"), false);
});

test("runtime policy accepts only the pinned npm patch version", () => {
  assert.equal(isSupportedNpmVersion("10.9.2"), true);
  assert.equal(isSupportedNpmVersion("10.9.1"), false);
  assert.equal(isSupportedNpmVersion("10.10.0"), false);
  assert.equal(isSupportedNpmVersion("11.0.0"), false);
});

test("database policy accepts PostgreSQL 17 and rejects other majors", () => {
  assert.equal(isSupportedPostgresVersionNumber(170000), true);
  assert.equal(isSupportedPostgresVersionNumber(170012), true);
  assert.equal(isSupportedPostgresVersionNumber(160009), false);
  assert.equal(isSupportedPostgresVersionNumber(180000), false);
  assert.equal(isSupportedPostgresVersionNumber(Number.NaN), false);
});

test("database policy accepts only pgvector 0.8.7", () => {
  assert.equal(isSupportedPgvectorVersion("0.8.7"), true);
  assert.equal(isSupportedPgvectorVersion("0.8.6"), false);
  assert.equal(isSupportedPgvectorVersion("0.9.0"), false);
});

test("the quality gate reads npm's version from the npm execution environment", async () => {
  const previousUserAgent = process.env.npm_config_user_agent;
  process.env.npm_config_user_agent = "npm/10.9.2 node/v22.16.0 linux x64 workspaces/false";
  const errors = [];
  let dependencyCheckCalled = false;

  try {
    const exitCode = await runGate({
      nodeVersion: "22.16.0",
      checkDependencies: async () => {
        dependencyCheckCalled = true;
        return ["expected test blocker"];
      },
      execute: async () => 0,
      writeError: (message) => errors.push(message),
    });

    assert.equal(exitCode, 1);
    assert.equal(dependencyCheckCalled, true);
    assert.match(errors.join("\n"), /expected test blocker/);
  } finally {
    if (previousUserAgent === undefined) {
      delete process.env.npm_config_user_agent;
    } else {
      process.env.npm_config_user_agent = previousUserAgent;
    }
  }
});

test("the quality gate refuses an npm version other than the approved exact pin", async () => {
  const invoked = [];
  const errors = [];
  const exitCode = await runGate({
    nodeVersion: "22.16.0",
    npmVersion: "10.9.1",
    checkDependencies: async () => [],
    execute: async (script) => {
      invoked.push(script);
      return 0;
    },
    writeError: (message) => errors.push(message),
  });

  assert.equal(exitCode, 1);
  assert.deepEqual(invoked, []);
  assert.match(errors.join("\n"), /npm 10\.9\.2 is required/);
});

test("the quality gate fails closed when the npm version cannot be determined", async () => {
  const invoked = [];
  const errors = [];
  const exitCode = await runGate({
    nodeVersion: "22.16.0",
    npmVersion: null,
    checkDependencies: async () => [],
    execute: async (script) => {
      invoked.push(script);
      return 0;
    },
    writeError: (message) => errors.push(message),
  });

  assert.equal(exitCode, 1);
  assert.deepEqual(invoked, []);
  assert.match(errors.join("\n"), /npm 10\.9\.2 is required/);
});
