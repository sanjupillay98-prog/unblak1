import { DatabaseSync, backup } from "node:sqlite";
import { existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";

process.umask(0o077);
const source = resolve(process.env.UNBLAK_DB_PATH || "data/unblak.sqlite");
const destination = process.argv[2] && resolve(process.argv[2]);
if (!destination || destination === source || existsSync(destination)) {
  throw new Error("Provide a new backup filename, different from the database.");
}
if (!existsSync(source)) throw new Error("The database does not exist.");
mkdirSync(dirname(destination), { recursive: true });
const db = new DatabaseSync(source, { readOnly: true });
try {
  await backup(db, destination);
  const copy = new DatabaseSync(destination, { readOnly: true });
  try {
    if (copy.prepare("PRAGMA integrity_check").get().integrity_check !== "ok") {
      throw new Error("Backup integrity check failed. Keep the original database and investigate.");
    }
    console.log("Verified backup written:", destination);
  } finally {
    copy.close();
  }
} finally {
  db.close();
}
