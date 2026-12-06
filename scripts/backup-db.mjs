import { existsSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";

if (!process.env.DATABASE_URL && existsSync(".env.local")) process.loadEnvFile(".env.local");

const databaseUrl = (process.env.DATABASE_URL || "").replace(/[?&]schema=[^&]+/, "");
if (!databaseUrl) throw new Error("DATABASE_URL manquante");
mkdirSync("backups", { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const file = `backups/database-${stamp}.dump`;
const pgDump = existsSync("C:\\Program Files\\PostgreSQL\\17\\bin\\pg_dump.exe")
  ? "C:\\Program Files\\PostgreSQL\\17\\bin\\pg_dump.exe"
  : "pg_dump";
const result = spawnSync(pgDump, ["--format=custom", "--file", file, databaseUrl], { stdio: "inherit" });
if (result.status !== 0) process.exit(result.status ?? 1);
console.log(`Sauvegarde créée: ${file}`);
