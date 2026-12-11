import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import { seed } from "./seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));
const reset = args.has("--reset");

function dbConfig({ withDatabase = true } = {}) {
  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    return {
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      ...(withDatabase ? { database: url.pathname.replace(/^\//, "") } : {}),
    };
  }
  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    ...(withDatabase ? { database: process.env.DB_NAME || "medshare" } : {}),
  };
}

const DB_NAME = dbConfig().database || "medshare";

async function main() {
  console.log("\n  MedShare · database setup");
  console.log("  ─────────────────────────");

  const root = await mysql.createConnection({
    ...dbConfig({ withDatabase: false }),
    multipleStatements: true,
  });

  if (reset) {
    await root.query(`DROP DATABASE IF EXISTS \`${DB_NAME.replace(/`/g, "")}\``);
    console.log(`  Drop         →  ${DB_NAME} (reset requested)`);
  }
  await root.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME.replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  console.log(`  Database     →  ${DB_NAME} ready`);
  await root.end();

  const conn = await mysql.createConnection({ ...dbConfig(), multipleStatements: true });
  const schema = fs.readFileSync(path.join(__dirname, "..", "sql", "schema.sql"), "utf8");
  await conn.query(schema);
  console.log("  Schema       →  tables verified");

  const result = await seed(conn, { force: reset });
  if (result.skipped) {
    console.log("  Seed         →  skipped (existing data kept)");
  } else {
    console.log("  Seed         →  demo data inserted");
    console.log("\n  Demo logins (password: demo1234)");
    console.log("    demo@medshare.org       admin / patient view");
    console.log("    donor@medshare.org      donor");
    console.log("    volunteer@medshare.org  volunteer");
    console.log("    ngo@medshare.org        NGO partner");
  }

  const [[meds]] = await conn.query("SELECT COUNT(*) AS n FROM medicines");
  const [[pats]] = await conn.query("SELECT COUNT(*) AS n FROM patients");
  console.log(`\n  Inventory    →  ${meds.n} medicines · ${pats.n} patient records`);
  console.log("  Done. Start the API with: npm run dev\n");
  await conn.end();
}

main().catch((err) => {
  console.error("\n  Setup failed:", err.message);
  if (err.code === "ECONNREFUSED") {
    console.error("  Is MySQL running? Check DB_HOST / DB_PORT in server/.env");
  }
  if (err.code === "ER_ACCESS_DENIED_ERROR") {
    console.error("  Check DB_USER / DB_PASSWORD in server/.env");
  }
  process.exitCode = 1;
});
