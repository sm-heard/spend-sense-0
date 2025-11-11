import Database from "better-sqlite3"
import { drizzle } from "drizzle-orm/better-sqlite3"
import * as schema from "@/db/schema"
import path from "path"
import fs from "fs"

// Ensure db directory exists
const dbDir = path.join(process.cwd(), "db")
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true })
}

const dbPath = path.join(dbDir, "spendsense.db")

// Create singleton database connection
let sqliteDb: Database.Database | null = null
let db: ReturnType<typeof drizzle> | null = null

export function getDb() {
  if (!db) {
    sqliteDb = new Database(dbPath)
    sqliteDb.pragma("journal_mode = WAL")
    db = drizzle(sqliteDb, { schema })
  }
  return db
}

export function closeDb() {
  if (sqliteDb) {
    sqliteDb.close()
    sqliteDb = null
    db = null
  }
}
