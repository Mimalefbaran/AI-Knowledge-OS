import assert from "node:assert/strict";
import test from "node:test";

import {
  appendNoteVersion,
  createNoteVersion,
  NoteVersionError,
  restoreNoteVersion,
} from "../../src/notes/note-version.mjs";

const initialDocument = () => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "First" }] }],
});

const metadata = {
  workspaceId: "workspace-1",
  noteId: "note-1",
  version: 1,
  createdAt: "2026-12-03T10:00:00+02:00",
};

function expectDomainError(action, code) {
  assert.throws(action, (error) => {
    assert.ok(error instanceof NoteVersionError);
    assert.equal(error.code, code);
    return true;
  });
}

test("a new note version is a detached, deeply immutable JSON snapshot", () => {
  const document = initialDocument();
  const version = createNoteVersion({ ...metadata, document });

  document.content[0].content[0].text = "Changed by caller";

  assert.equal(version.workspaceId, "workspace-1");
  assert.equal(version.noteId, "note-1");
  assert.equal(version.version, 1);
  assert.equal(version.createdAt, "2026-12-03T08:00:00.000Z");
  assert.equal(version.document.content[0].content[0].text, "First");
  assert.equal(Object.isFrozen(version), true);
  assert.equal(Object.isFrozen(version.document), true);
  assert.equal(Object.isFrozen(version.document.content), true);
  assert.equal(Object.isFrozen(version.document.content[0]), true);
  assert.equal(Object.isFrozen(version.document.content[0].content[0]), true);
  assert.throws(() => {
    version.document.content[0].content[0].text = "Mutation";
  }, TypeError);
});

test("appending creates the next version without mutating the previous version", () => {
  const first = createNoteVersion({ ...metadata, document: initialDocument() });
  const secondDocument = {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Second" }] }],
  };

  const second = appendNoteVersion({
    previousVersion: first,
    document: secondDocument,
    createdAt: "2026-12-03T09:00:00Z",
  });
  secondDocument.content[0].content[0].text = "Changed after append";

  assert.equal(second.version, 2);
  assert.equal(second.document.content[0].content[0].text, "Second");
  assert.equal(first.version, 1);
  assert.equal(first.document.content[0].content[0].text, "First");
  assert.equal(Object.isFrozen(second), true);
});

test("restoring an older version appends a new version with its historical content", () => {
  const first = createNoteVersion({ ...metadata, document: initialDocument() });
  const latest = appendNoteVersion({
    previousVersion: first,
    document: { type: "doc", content: [{ type: "paragraph", content: [] }] },
    createdAt: "2026-12-03T09:00:00Z",
  });

  const restored = restoreNoteVersion({
    latestVersion: latest,
    historicalVersion: first,
    createdAt: "2026-12-03T10:00:00Z",
  });

  assert.equal(restored.version, 3);
  assert.deepEqual(restored.document, first.document);
  assert.notEqual(restored.document, first.document);
  assert.equal(latest.version, 2);
  assert.equal(latest.document.content[0].content.length, 0);
  assert.equal(first.version, 1);
  assert.equal(first.document.content[0].content[0].text, "First");
});

test("version creation rejects invalid identity, version number, timestamp, and document root", () => {
  const valid = { ...metadata, document: initialDocument() };

  expectDomainError(
    () => createNoteVersion({ ...valid, workspaceId: " " }),
    "INVALID_IDENTITY",
  );
  expectDomainError(
    () => createNoteVersion({ ...valid, noteId: "" }),
    "INVALID_IDENTITY",
  );
  expectDomainError(
    () => createNoteVersion({ ...valid, version: 0 }),
    "INVALID_VERSION_NUMBER",
  );
  expectDomainError(
    () => createNoteVersion({ ...valid, version: 1.5 }),
    "INVALID_VERSION_NUMBER",
  );
  expectDomainError(
    () => createNoteVersion({ ...valid, version: Number.MAX_SAFE_INTEGER + 1 }),
    "INVALID_VERSION_NUMBER",
  );
  expectDomainError(
    () => createNoteVersion({ ...valid, createdAt: "2026-12-03T10:00:00" }),
    "INVALID_TIMESTAMP",
  );
  expectDomainError(
    () => createNoteVersion({ ...valid, createdAt: "2026-02-31T10:00:00Z" }),
    "INVALID_TIMESTAMP",
  );
  expectDomainError(
    () => createNoteVersion({ ...valid, document: [] }),
    "INVALID_DOCUMENT",
  );
  expectDomainError(
    () => createNoteVersion({ ...valid, document: null }),
    "INVALID_DOCUMENT",
  );
});

test("version creation rejects values that cannot be represented as JSON", () => {
  const withValue = (value) => ({ type: "doc", value });
  const invalidValues = [
    undefined,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    1n,
    () => "not JSON",
    new Date(),
  ];

  for (const value of invalidValues) {
    expectDomainError(
      () => createNoteVersion({ ...metadata, document: withValue(value) }),
      "INVALID_DOCUMENT",
    );
  }

  const cyclic = { type: "doc" };
  cyclic.self = cyclic;
  expectDomainError(
    () => createNoteVersion({ ...metadata, document: cyclic }),
    "INVALID_DOCUMENT",
  );

  const sparse = [];
  sparse.length = 1;
  expectDomainError(
    () => createNoteVersion({
      ...metadata,
      document: { type: "doc", content: sparse },
    }),
    "INVALID_DOCUMENT",
  );

  const withGetter = { type: "doc" };
  Object.defineProperty(withGetter, "content", {
    enumerable: true,
    get: () => [],
  });
  expectDomainError(
    () => createNoteVersion({ ...metadata, document: withGetter }),
    "INVALID_DOCUMENT",
  );

  const withSymbol = { type: "doc", [Symbol("hidden")]: true };
  expectDomainError(
    () => createNoteVersion({ ...metadata, document: withSymbol }),
    "INVALID_DOCUMENT",
  );
});

test("restoring a version from another workspace or note is rejected", () => {
  const latest = createNoteVersion({ ...metadata, document: initialDocument() });
  const otherWorkspace = createNoteVersion({
    ...metadata,
    workspaceId: "workspace-2",
    version: 1,
    document: initialDocument(),
  });
  const otherNote = createNoteVersion({
    ...metadata,
    noteId: "note-2",
    version: 1,
    document: initialDocument(),
  });

  expectDomainError(
    () => restoreNoteVersion({
      latestVersion: latest,
      historicalVersion: otherWorkspace,
      createdAt: "2026-12-03T11:00:00Z",
    }),
    "VERSION_IDENTITY_MISMATCH",
  );
  expectDomainError(
    () => restoreNoteVersion({
      latestVersion: latest,
      historicalVersion: otherNote,
      createdAt: "2026-12-03T11:00:00Z",
    }),
    "VERSION_IDENTITY_MISMATCH",
  );
});

test("restore requires a historical version older than the current latest version", () => {
  const latest = createNoteVersion({ ...metadata, document: initialDocument() });

  expectDomainError(
    () => restoreNoteVersion({
      latestVersion: latest,
      historicalVersion: latest,
      createdAt: "2026-12-03T11:00:00Z",
    }),
    "INVALID_RESTORATION_TARGET",
  );
});

test("append and restore reject an exhausted version counter", () => {
  const latest = createNoteVersion({
    ...metadata,
    version: Number.MAX_SAFE_INTEGER,
    document: initialDocument(),
  });

  expectDomainError(
    () => appendNoteVersion({
      previousVersion: latest,
      document: initialDocument(),
      createdAt: "2026-12-03T11:00:00Z",
    }),
    "INVALID_VERSION_NUMBER",
  );
  expectDomainError(
    () => restoreNoteVersion({
      latestVersion: latest,
      historicalVersion: createNoteVersion({
        ...metadata,
        document: initialDocument(),
      }),
      createdAt: "2026-12-03T11:00:00Z",
    }),
    "INVALID_VERSION_NUMBER",
  );
});
