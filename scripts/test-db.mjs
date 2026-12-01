import { Client } from "pg";

import {
  isSupportedPgvectorVersion,
  isSupportedPostgresVersionNumber,
} from "../src/tooling/runtime-policy.mjs";

const databaseUrl = process.env.DATABASE_URL;

/** @returns {Promise<void>} */
async function verifyDatabase() {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL_REQUIRED");
  }

  const client = new Client({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 5_000,
    query_timeout: 5_000,
    statement_timeout: 5_000,
  });
  let connected = false;

  try {
    await client.connect();
    connected = true;

    const serverResult = await client.query("SHOW server_version_num");
    const serverVersionNumber = Number(serverResult.rows[0]?.server_version_num);
    if (!isSupportedPostgresVersionNumber(serverVersionNumber)) {
      throw new Error("POSTGRES_VERSION_UNSUPPORTED");
    }

    const availabilityResult = await client.query(
      "SELECT default_version FROM pg_available_extensions WHERE name = 'vector'",
    );
    if (availabilityResult.rowCount !== 1) {
      throw new Error("PGVECTOR_EXTENSION_UNAVAILABLE");
    }

    await client.query("CREATE EXTENSION IF NOT EXISTS vector");
    const installedResult = await client.query(
      "SELECT extversion FROM pg_extension WHERE extname = 'vector'",
    );
    const installedVersion = installedResult.rows[0]?.extversion;
    if (typeof installedVersion !== "string" || !isSupportedPgvectorVersion(installedVersion)) {
      throw new Error("PGVECTOR_VERSION_UNSUPPORTED");
    }

    console.log("PASS: connected to PostgreSQL 17 with pgvector 0.8.7.");
  } finally {
    if (connected) {
      await client.end();
    }
  }
}

verifyDatabase().catch((error) => {
  const knownFailureCodes = new Set([
    "DATABASE_URL_REQUIRED",
    "POSTGRES_VERSION_UNSUPPORTED",
    "PGVECTOR_EXTENSION_UNAVAILABLE",
    "PGVECTOR_VERSION_UNSUPPORTED",
  ]);
  const errorCode =
    typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
      ? error.code
      : error instanceof Error && knownFailureCodes.has(error.message)
        ? error.message
        : "DATABASE_TEST_FAILED";
  console.error(`Database compatibility check failed (${errorCode}).`);
  process.exitCode = 1;
});
