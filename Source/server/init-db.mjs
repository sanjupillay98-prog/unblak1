import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const filename = resolve(process.env.UNBLAK_DB_PATH || "data/unblak.sqlite");
mkdirSync(dirname(filename), { recursive: true });
const db = new DatabaseSync(filename);
db.exec("PRAGMA foreign_keys = ON");
db.exec("CREATE TABLE IF NOT EXISTS unblak_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");
const applied = new Set(db.prepare("SELECT name FROM unblak_migrations").all().map(row => row.name));
for (const name of readdirSync("drizzle").filter(name => /^\d+.*\.sql$/.test(name)).sort()) {
  if (applied.has(name)) continue;
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(readFileSync(resolve("drizzle", name), "utf8"));
    db.prepare("INSERT INTO unblak_migrations(name) VALUES (?)").run(name);
    db.exec("COMMIT");
    console.log("Applied", name);
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
if (db.prepare("SELECT COUNT(*) AS n FROM product_catalogue").get().n === 0) {
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(readFileSync("scripts/phase6-catalogue-activation.sql", "utf8"));
    if(process.env.UNBLAK_DROP==='1'){
      const {prepareDrop}=await import('./drop-review.mjs')
      prepareDrop(db,process.env.UNBLAK_PRIVATE_DEMO==='1'&&filename.endsWith('atelier-demo.sqlite'))
    }
    // Only seed fictional test stock in a fresh, explicitly isolated demo.
    if(process.env.UNBLAK_PRIVATE_DEMO==='1' && filename.endsWith('atelier-demo.sqlite')){
      db.exec(`UPDATE product_catalogue SET product_json=json_set(product_json,'$.purchasable',json('true'),'$.previewOnly',json('false')) WHERE id='can';
        INSERT OR IGNORE INTO inventory(product_id,size,stock) SELECT 'can',value,10 FROM product_catalogue,json_each(product_json,'$.sizes') WHERE product_catalogue.id='can';`)
    }
    db.exec("COMMIT");
    console.log("Imported private collection. Payments disabled.");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
db.close();
console.log("Database ready:", filename);
