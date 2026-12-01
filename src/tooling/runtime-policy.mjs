/** @param {string} version */
export function isSupportedNodeVersion(version) {
  return version === "22.16.0";
}

/** @param {number} versionNumber */
export function isSupportedPostgresVersionNumber(versionNumber) {
  return Number.isInteger(versionNumber) && versionNumber >= 170000 && versionNumber < 180000;
}

/** @param {string} version */
export function isSupportedPgvectorVersion(version) {
  return version === "0.8.7";
}

/** @param {string} version */
export function isSupportedNpmVersion(version) {
  return version === "10.9.2";
}
