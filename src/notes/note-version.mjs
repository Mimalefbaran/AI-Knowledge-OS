/**
 * @typedef {Readonly<{
 *   workspaceId: string;
 *   noteId: string;
 *   version: number;
 *   createdAt: string;
 *   document: Readonly<Record<string, unknown>>;
 * }>} NoteVersion
 */

/**
 * @typedef {"INVALID_VERSION_INPUT" |
 *   "INVALID_IDENTITY" |
 *   "INVALID_VERSION_NUMBER" |
 *   "INVALID_TIMESTAMP" |
 *   "INVALID_DOCUMENT" |
 *   "VERSION_IDENTITY_MISMATCH" |
 *   "INVALID_RESTORATION_TARGET"} NoteVersionErrorCode
 */

const timestampPattern = new RegExp(
  "^(\\d{4})-(\\d{2})-(\\d{2})T" +
    "(\\d{2}):(\\d{2}):(\\d{2})" +
    "(?:\\.(\\d{1,3}))?(Z|[+-](\\d{2}):(\\d{2}))$",
);

export class NoteVersionError extends Error {
  /**
   * @param {NoteVersionErrorCode} code
   * @param {string} message
   */
  constructor(code, message) {
    super(message);
    this.name = "NoteVersionError";
    /** @type {NoteVersionErrorCode} */
    this.code = code;
  }
}

/**
 * @param {NoteVersionErrorCode} code
 * @param {string} message
 * @returns {never}
 */
function fail(code, message) {
  throw new NoteVersionError(code, message);
}

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function isPlainObject(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

/** @param {unknown} value @param {string} field @returns {string} */
function readIdentity(value, field) {
  if (typeof value !== "string" || value.length === 0 || value.trim() !== value) {
    fail("INVALID_IDENTITY", field + " must be a non-empty, whitespace-trimmed string.");
  }
  return value;
}

/** @param {unknown} value @returns {number} */
function readVersionNumber(value) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    fail("INVALID_VERSION_NUMBER", "Version number must be a positive safe integer.");
  }
  return value;
}

/** @param {number} year @param {number} month @param {number} day */
function isValidCalendarDate(year, month, day) {
  if (month < 1 || month > 12) {
    return false;
  }

  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysByMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const dayCount = daysByMonth[month - 1];
  return typeof dayCount === "number" && day >= 1 && day <= dayCount;
}

/** @param {number} hour @param {number} minute @param {number} second */
function isValidClockTime(hour, minute, second) {
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59 && second >= 0 && second <= 59;
}

/** @param {RegExpExecArray} match */
function isValidTimezoneOffset(match) {
  if (match[8] === "Z") {
    return true;
  }
  const offsetHour = Number(match[9]);
  const offsetMinute = Number(match[10]);
  return offsetHour >= 0 && offsetHour <= 23 && offsetMinute >= 0 && offsetMinute <= 59;
}

/** @param {unknown} value @returns {string} */
function readTimestamp(value) {
  if (typeof value !== "string") {
    fail("INVALID_TIMESTAMP", "Timestamp must be an ISO 8601 string with a timezone.");
  }

  const match = timestampPattern.exec(value);
  if (!match) {
    fail("INVALID_TIMESTAMP", "Timestamp must be an ISO 8601 string with a timezone.");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  if (
    !isValidCalendarDate(year, month, day) ||
    !isValidClockTime(hour, minute, second) ||
    !isValidTimezoneOffset(match)
  ) {
    fail("INVALID_TIMESTAMP", "Timestamp contains an invalid calendar or time value.");
  }

  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    fail("INVALID_TIMESTAMP", "Timestamp must represent a valid instant.");
  }
  return new Date(timestamp).toISOString();
}

/** @returns {never} */
function rejectDocument() {
  fail("INVALID_DOCUMENT", "Document must be plain JSON data with an object at its root.");
}

/**
 * @param {unknown[]} value
 * @param {WeakSet<object>} ancestors
 * @returns {unknown[]}
 */
function copyJsonArray(value, ancestors) {
  if (Object.getPrototypeOf(value) !== Array.prototype) {
    rejectDocument();
  }
  const keys = Reflect.ownKeys(value);
  if (keys.some((key) => typeof key === "symbol") || keys.length !== value.length + 1) {
    rejectDocument();
  }

  const copy = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      rejectDocument();
    }
    copy.push(copyJsonValue(descriptor.value, ancestors));
  }
  return copy;
}

/**
 * @param {Record<string, unknown>} value
 * @param {WeakSet<object>} ancestors
 * @returns {Record<string, unknown>}
 */
function copyJsonObject(value, ancestors) {
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    rejectDocument();
  }

  const keys = Reflect.ownKeys(value);
  if (keys.some((key) => typeof key === "symbol")) {
    rejectDocument();
  }

  /** @type {Record<string, unknown>} */
  const copy = {};
  for (const key of keys) {
    if (typeof key !== "string") {
      rejectDocument();
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      rejectDocument();
    }
    Object.defineProperty(copy, key, {
      value: copyJsonValue(descriptor.value, ancestors),
      enumerable: true,
      configurable: true,
      writable: true,
    });
  }
  return copy;
}

/**
 * @param {unknown} value
 * @param {WeakSet<object>} ancestors
 * @returns {unknown}
 */
function copyJsonValue(value, ancestors) {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      rejectDocument();
    }
    return value;
  }
  if (typeof value !== "object" || ancestors.has(value)) {
    rejectDocument();
  }

  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      return copyJsonArray(value, ancestors);
    }
    if (!isPlainObject(value)) {
      rejectDocument();
    }
    return copyJsonObject(value, ancestors);
  } finally {
    ancestors.delete(value);
  }
}

/** @param {unknown} value @returns {unknown} */
function freezeJsonValue(value) {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) {
      freezeJsonValue(child);
    }
    Object.freeze(value);
  }
  return value;
}

/** @param {unknown} value @returns {Readonly<Record<string, unknown>>} */
function cloneDocument(value) {
  try {
    if (!isPlainObject(value)) {
      rejectDocument();
    }
    const copy = copyJsonValue(value, new WeakSet());
    if (!isPlainObject(copy)) {
      rejectDocument();
    }
    return /** @type {Readonly<Record<string, unknown>>} */ (freezeJsonValue(copy));
  } catch (error) {
    if (error instanceof NoteVersionError) {
      throw error;
    }
    rejectDocument();
  }
}

/** @param {unknown} input @returns {NoteVersion} */
export function createNoteVersion(input) {
  if (!isPlainObject(input)) {
    fail("INVALID_VERSION_INPUT", "Version input must be a plain object.");
  }

  const workspaceId = readIdentity(input.workspaceId, "workspaceId");
  const noteId = readIdentity(input.noteId, "noteId");
  const version = readVersionNumber(input.version);
  const createdAt = readTimestamp(input.createdAt);
  const document = cloneDocument(input.document);

  return Object.freeze({ workspaceId, noteId, version, createdAt, document });
}

/** @param {unknown} value @returns {NoteVersion} */
function readExistingVersion(value) {
  if (!isPlainObject(value)) {
    fail("INVALID_VERSION_INPUT", "A previous note version must be a version record.");
  }

  return createNoteVersion({
    workspaceId: value.workspaceId,
    noteId: value.noteId,
    version: value.version,
    createdAt: value.createdAt,
    document: value.document,
  });
}

/** @param {unknown} input @returns {NoteVersion} */
export function appendNoteVersion(input) {
  if (!isPlainObject(input)) {
    fail("INVALID_VERSION_INPUT", "Append input must be a plain object.");
  }

  const previous = readExistingVersion(input.previousVersion);
  if (previous.version === Number.MAX_SAFE_INTEGER) {
    fail("INVALID_VERSION_NUMBER", "Version counter cannot be incremented safely.");
  }

  return createNoteVersion({
    workspaceId: previous.workspaceId,
    noteId: previous.noteId,
    version: previous.version + 1,
    createdAt: input.createdAt,
    document: input.document,
  });
}

/** @param {unknown} input @returns {NoteVersion} */
export function restoreNoteVersion(input) {
  if (!isPlainObject(input)) {
    fail("INVALID_VERSION_INPUT", "Restore input must be a plain object.");
  }

  const latest = readExistingVersion(input.latestVersion);
  const historical = readExistingVersion(input.historicalVersion);
  if (latest.workspaceId !== historical.workspaceId || latest.noteId !== historical.noteId) {
    fail("VERSION_IDENTITY_MISMATCH", "Historical and latest versions must belong to the same note and workspace.");
  }
  if (historical.version >= latest.version) {
    fail("INVALID_RESTORATION_TARGET", "Restore target must be older than the current latest version.");
  }
  if (latest.version === Number.MAX_SAFE_INTEGER) {
    fail("INVALID_VERSION_NUMBER", "Version counter cannot be incremented safely.");
  }

  return createNoteVersion({
    workspaceId: latest.workspaceId,
    noteId: latest.noteId,
    version: latest.version + 1,
    createdAt: input.createdAt,
    document: historical.document,
  });
}
