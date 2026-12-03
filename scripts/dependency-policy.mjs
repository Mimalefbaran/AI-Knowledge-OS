import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

/** @param {unknown} value */
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** @param {string} path @returns {Promise<unknown>} */
async function readJson(path) {
  const contents = await readFile(path, "utf8");
  return /** @type {unknown} */ (JSON.parse(contents));
}

/** @param {string} root @returns {Promise<Record<string, unknown> | null>} */
async function readProjectManifest(root) {
  try {
    const value = await readJson(resolve(root, "package.json"));
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}

/** @param {string} root @returns {Promise<Record<string, unknown> | null>} */
async function readProjectLockfile(root) {
  try {
    const value = await readJson(resolve(root, "package-lock.json"));
    if (!isRecord(value) || value.lockfileVersion !== 3 || !isRecord(value.packages)) {
      return null;
    }
    const lockRoot = value.packages[""];
    return isRecord(lockRoot) && isRecord(lockRoot.devDependencies) ? value.packages : null;
  } catch {
    return null;
  }
}

/**
 * @param {Record<string, unknown>} lockPackages
 * @returns {Record<string, unknown> | null}
 */
function readLockedDevDependencies(lockPackages) {
  const lockRoot = lockPackages[""];
  if (!isRecord(lockRoot) || !isRecord(lockRoot.devDependencies)) {
    return null;
  }
  return lockRoot.devDependencies;
}

/**
 * @param {string} name
 * @param {unknown} expectedVersion
 * @param {Record<string, unknown> | null} lockedDevDependencies
 * @param {Record<string, unknown>} lockPackages
 * @returns {string[]}
 */
function inspectDirectDependencyPin(name, expectedVersion, lockedDevDependencies, lockPackages) {
  if (typeof expectedVersion !== "string" || !/^\\d+\\.\\d+\\.\\d+$/.test(expectedVersion)) {
    return [`${name} must use an exact stable version pin.`];
  }

  const issues = [];
  if (!lockedDevDependencies || lockedDevDependencies[name] !== expectedVersion) {
    issues.push(`${name}@${expectedVersion} is not pinned in the lockfile.`);
  }

  const lockEntry = lockPackages[`node_modules/${name}`];
  if (!isRecord(lockEntry) || lockEntry.version !== expectedVersion) {
    issues.push(`${name}@${expectedVersion} has no matching direct lockfile package entry.`);
  }
  return issues;
}

/**
 * Verifies exact direct dependency pins in package.json and package-lock.json.
 * This can run before npm ci to validate a lockfile generated on a hosted runner.
 * @param {string} [root]
 * @returns {Promise<string[]>}
 */
export async function inspectPackageLock(root = process.cwd()) {
  const manifest = await readProjectManifest(root);
  if (!manifest || !isRecord(manifest.devDependencies)) {
    return ["The project package manifest is missing or has no valid devDependencies object."];
  }

  const lockPackages = await readProjectLockfile(root);
  if (!lockPackages) {
    return ["A valid package-lock.json using lockfileVersion 3 is required."];
  }

  const lockedDevDependencies = readLockedDevDependencies(lockPackages);
  if (!lockedDevDependencies) {
    return ["The package lockfile root has no valid devDependencies object."];
  }

  return Object.entries(manifest.devDependencies).flatMap(([name, version]) =>
    inspectDirectDependencyPin(name, version, lockedDevDependencies, lockPackages),
  );
}

/**
 * Verifies exact direct dependency pins in the manifest, lockfile, and local install.
 * This prevents a global executable from masking an incomplete or non-reproducible toolchain.
 * @param {string} [root]
 * @returns {Promise<string[]>}
 */
export async function inspectLocalDependencies(root = process.cwd()) {
  const lockIssues = await inspectPackageLock(root);
  if (lockIssues.length > 0) {
    return lockIssues;
  }

  const issues = [];
  const manifest = await readProjectManifest(root);
  if (!manifest || !isRecord(manifest.devDependencies)) {
    return ["The project package manifest is missing or has no valid devDependencies object."];
  }

  for (const [name, expectedVersion] of Object.entries(manifest.devDependencies)) {
    let installedManifest;
    try {
      installedManifest = await readJson(resolve(root, "node_modules", name, "package.json"));
    } catch {
      issues.push(`${name}@${expectedVersion} is not installed locally.`);
      continue;
    }

    if (!isRecord(installedManifest) || installedManifest.version !== expectedVersion) {
      issues.push(`${name}@${expectedVersion} is not the installed local version.`);
    }
  }

  return issues;
}
