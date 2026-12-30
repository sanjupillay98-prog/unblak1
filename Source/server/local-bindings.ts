import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

let database: DatabaseSync | undefined;
function connection() {
  if (!database) {
    const filename = resolve(process.env.UNBLAK_DB_PATH || "data/unblak.sqlite");
    mkdirSync(dirname(filename), { recursive: true });
    database = new DatabaseSync(filename);
    database.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout=4000");
  }
  return database;
}

class LocalStatement {
  constructor(readonly sql: string, readonly values: SQLInputValue[] = []) {}
  bind(...values: SQLInputValue[]) { return new LocalStatement(this.sql, values); }
  async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
    const row = connection().prepare(this.sql).get(...this.values);
    return (row ? (column ? row[column] : row) : null) as T | null;
  }
  async all<T = Record<string, unknown>>() { return this.execute<T>(); }
  async run<T = Record<string, unknown>>() { return this.execute<T>(); }
  execute<T = Record<string, unknown>>() {
    const stmt = connection().prepare(this.sql);
    if (stmt.columns().length) {
      const results = stmt.all(...this.values) as T[];
      const changed = /^\s*(INSERT|UPDATE|DELETE|REPLACE)\b/i.test(this.sql);
      const meta = changed ? connection().prepare("SELECT changes() AS changes, last_insert_rowid() AS id").get() : null;
      return { success: true, results, meta: { changes: Number(meta?.changes ?? 0), last_row_id: Number(meta?.id ?? 0) } };
    }
    const result = stmt.run(...this.values);
    return { success: true, results: [] as T[], meta: {
      changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid),
    } };
  }
}

const DB = {
  prepare(sql: string) { return new LocalStatement(sql); },
  async batch(statements: LocalStatement[]) {
    const db = connection();
    db.exec("BEGIN IMMEDIATE");
    try {
      const results = statements.map(statement => statement.execute());
      db.exec("COMMIT");
      return results;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  },
  async exec(sql: string) { connection().exec(sql); return { count: 1, duration: 0 }; },
};

export const env = new Proxy({ DB } as { DB: typeof DB; [key: string]: unknown }, {
  get(target, property) {
    return property in target ? Reflect.get(target, property) : typeof property === "string" ? process.env[property] : undefined;
  },
});
