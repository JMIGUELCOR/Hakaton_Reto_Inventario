import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "../config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let instance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (instance) return instance;

  const dir = path.dirname(config.dbPath);
  fs.mkdirSync(dir, { recursive: true });

  const db = new Database(config.dbPath);
  db.pragma("journal_mode = WAL");
  // Con WAL, NORMAL es seguro ante caídas de la aplicación (solo un corte de
  // energía del SO podría perder la última transacción) y evita un fsync por
  // commit — cada confirmación de conteo es una escritura.
  db.pragma("synchronous = NORMAL");
  db.pragma("foreign_keys = ON");

  const schemaPath = path.join(__dirname, "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf-8");
  db.exec(schema);

  instance = db;
  return db;
}

export function resetDb(): void {
  if (instance) {
    instance.close();
    instance = null;
  }
  if (fs.existsSync(config.dbPath)) {
    fs.rmSync(config.dbPath);
  }
  for (const suffix of ["-wal", "-shm"]) {
    const p = config.dbPath + suffix;
    if (fs.existsSync(p)) fs.rmSync(p);
  }
}
