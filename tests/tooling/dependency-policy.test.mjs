import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import test from "node:test";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { inspectLocalDependencies, inspectPackageLock } from "../../scripts/dependency-policy.mjs";

/** @param {string} root @param {Record<string, string>} expected */
async function createProject(root, expected) {
  await writeFile(join(root, "package.json"), JSON.stringify({ devDependencies: expected }));
  const packages = { "": { devDependencies: expected } };
  for (const [name, version] of Object.entries(expected)) {
    const packageDirectory = join(root, "node_modules", name);
    await mkdir(packageDirectory, { recursive: true });
    await writeFile(join(packageDirectory, "package.json"), JSON.stringify({ name, version }));
    packages[`node_modules/${name}`] = { version };
  }
  await writeFile(join(root, "package-lock.json"), JSON.stringify({ lockfileVersion: 3, packages }));
}

test("local dependency inspection accepts every exact installed version", async () => {
  const root = await mkdtemp(join(tmpdir(), "ai-knowledge-os-deps-"));
  try {
    await createProject(root, { typescript: "6.0.3", eslint: "10.15.0" });
    assert.deepEqual(await inspectLocalDependencies(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("local dependency inspection reports missing and mismatched versions", async () => {
  const root = await mkdtemp(join(tmpdir(), "ai-knowledge-os-deps-"));
  try {
    await createProject(root, { typescript: "6.0.3", eslint: "10.15.0" });
    await writeFile(
      join(root, "node_modules", "eslint", "package.json"),
      JSON.stringify({ name: "eslint", version: "10.16.0" }),
    );
    await rm(join(root, "node_modules", "typescript"), { recursive: true, force: true });

    assert.deepEqual(await inspectLocalDependencies(root), [
      "typescript@6.0.3 is not installed locally.",
      "eslint@10.15.0 is not the installed local version.",
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("local dependency inspection requires an exact lockfile with matching direct package entries", async () => {
  const root = await mkdtemp(join(tmpdir(), "ai-knowledge-os-deps-"));
  try {
    await createProject(root, { typescript: "6.0.3", eslint: "10.15.0" });
    const lockPath = join(root, "package-lock.json");
    const lock = JSON.parse(await readFile(lockPath, "utf8"));
    lock.packages["node_modules/eslint"].version = "10.16.0";
    await writeFile(lockPath, JSON.stringify(lock));

    assert.deepEqual(await inspectLocalDependencies(root), [
      "eslint@10.15.0 has no matching direct lockfile package entry.",
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("local dependency inspection refuses to pass without a package lock", async () => {
  const root = await mkdtemp(join(tmpdir(), "ai-knowledge-os-deps-"));
  try {
    await createProject(root, { eslint: "10.15.0" });
    await rm(join(root, "package-lock.json"));
    const issues = await inspectLocalDependencies(root);
    assert.ok(issues.includes("A valid package-lock.json using lockfileVersion 3 is required."));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("local dependency inspection rejects floating development dependency ranges", async () => {
  const root = await mkdtemp(join(tmpdir(), "ai-knowledge-os-deps-"));
  try {
    await createProject(root, { eslint: "10.15.0" });
    await writeFile(join(root, "package.json"), JSON.stringify({ devDependencies: { eslint: "^10.15.0" } }));
    assert.deepEqual(await inspectLocalDependencies(root), ["eslint must use an exact stable version pin."]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test("package-lock inspection accepts exact pins without requiring installed packages", async () => {
  const root = await mkdtemp(join(tmpdir(), "ai-knowledge-os-lock-"));
  try {
    await createProject(root, { typescript: "6.0.3", eslint: "10.15.0" });
    await rm(join(root, "node_modules"), { recursive: true, force: true });

    assert.deepEqual(await inspectPackageLock(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("package-lock inspection reports direct package version mismatches", async () => {
  const root = await mkdtemp(join(tmpdir(), "ai-knowledge-os-lock-"));
  try {
    await createProject(root, { typescript: "6.0.3", eslint: "10.15.0" });
    const lockPath = join(root, "package-lock.json");
    const lock = JSON.parse(await readFile(lockPath, "utf8"));
    lock.packages["node_modules/typescript"].version = "6.0.2";
    await writeFile(lockPath, JSON.stringify(lock));

    assert.deepEqual(await inspectPackageLock(root), [
      "typescript@6.0.3 has no matching direct lockfile package entry.",
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
