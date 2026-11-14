import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

const DATABASE_NAME = 'meals.db';

const CREATE_TABLES = `
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS MEAL (
    id TEXT PRIMARY KEY NOT NULL,
    eaten_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS MEAL_ITEM (
    id TEXT PRIMARY KEY NOT NULL,
    meal_id TEXT NOT NULL REFERENCES MEAL (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    calories INTEGER NOT NULL,
    protein REAL NOT NULL,
    carbs REAL NOT NULL,
    fat REAL NOT NULL,
    portion REAL NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS GOAL_PERIOD (
    starts_on TEXT PRIMARY KEY NOT NULL,
    calories INTEGER,
    protein REAL,
    carbs REAL,
    fat REAL
  );
  CREATE TABLE IF NOT EXISTS SAVED_MEAL (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS SAVED_MEAL_ITEM (
    saved_meal_id TEXT NOT NULL REFERENCES SAVED_MEAL (id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    name TEXT NOT NULL,
    calories INTEGER NOT NULL,
    protein REAL NOT NULL,
    carbs REAL NOT NULL,
    fat REAL NOT NULL,
    portion REAL NOT NULL DEFAULT 1,
    PRIMARY KEY (saved_meal_id, position)
  );
`;

let database: Promise<SQLiteDatabase> | null = null;
let queue: Promise<unknown> = Promise.resolve();

// One database call at a time, so no other query slips into an open transaction.
export function withDatabase<T>(task: (db: SQLiteDatabase) => Promise<T>): Promise<T> {
  const result = queue.then(async () => task(await open()));
  queue = result.catch(() => undefined);
  return result;
}

function open(): Promise<SQLiteDatabase> {
  if (database === null) {
    database = openDatabaseAsync(DATABASE_NAME)
      .then(async (db) => {
        await db.execAsync(CREATE_TABLES);
        await addPortionColumn(db, 'MEAL_ITEM');
        await addPortionColumn(db, 'SAVED_MEAL_ITEM');
        return db;
      })
      .catch((error: unknown) => {
        database = null;
        throw error;
      });
  }
  return database;
}

// A database made before the portion existed lacks the column; its rows get portion 1.
async function addPortionColumn(
  db: SQLiteDatabase,
  table: 'MEAL_ITEM' | 'SAVED_MEAL_ITEM',
): Promise<void> {
  const columns = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
  if (!columns.some((column) => column.name === 'portion')) {
    await db.execAsync(`ALTER TABLE ${table} ADD COLUMN portion REAL NOT NULL DEFAULT 1`);
  }
}
