// Creates the database tables from db/schema.sql: `npm run db:setup`.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "../src/db/pool.js";

const schemaFile = path.join(import.meta.dirname, "..", "db", "schema.sql");

try {
  await pool.query(await readFile(schemaFile, "utf8"));
  console.log("Database schema is up to date.");
} catch (err) {
  console.error(`Could not apply ${schemaFile}:\n${err.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
