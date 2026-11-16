import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { MICRONUTRIENT_COLUMNS } from './micronutrient-columns';

const DATABASE_NAME = 'meals.db';

type Column = { name: string; definition: string };

// Columns that came after the first version of a table. A database made before one existed gains it on opening.
const LATER_ITEM_COLUMNS: readonly Column[] = [
  ...MICRONUTRIENT_COLUMNS.map((name) => ({ name, definition: 'REAL' })),
  { name: 'portion', definition: 'REAL NOT NULL DEFAULT 1' },
];

const ITEM_COLUMNS = LATER_ITEM_COLUMNS.map((column) => `${column.name} ${column.definition}`).join(',\n    ');

const PRODUCT_MICRONUTRIENT_COLUMNS = MICRONUTRIENT_COLUMNS.map((name) => `${name} REAL`).join(',\n    ');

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
    ${ITEM_COLUMNS}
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
    ${ITEM_COLUMNS},
    PRIMARY KEY (saved_meal_id, position)
  );
  CREATE TABLE IF NOT EXISTS SLEEP_SCHEDULE (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    bedtime TEXT
  );
  CREATE TABLE IF NOT EXISTS PRODUCT (
    barcode TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    unit TEXT NOT NULL CHECK (unit IN ('GRAM', 'MILLILITRE')),
    serving_size REAL,
    calories INTEGER NOT NULL,
    protein REAL NOT NULL,
    carbs REAL NOT NULL,
    fat REAL NOT NULL,
    ${PRODUCT_MICRONUTRIENT_COLUMNS}
  );
  CREATE TABLE IF NOT EXISTS WEIGHT_ENTRY (
    day TEXT PRIMARY KEY NOT NULL,
    weight REAL NOT NULL CHECK (weight > 0)
  );
  CREATE TABLE IF NOT EXISTS COACH_PROFILE (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    sex TEXT NOT NULL CHECK (sex IN ('MALE', 'FEMALE')),
    birth_date TEXT NOT NULL,
    height INTEGER NOT NULL CHECK (height > 0),
    activity_level TEXT NOT NULL CHECK (activity_level IN ('SEDENTARY', 'LIGHTLY_ACTIVE', 'ACTIVE', 'VERY_ACTIVE')),
    aim TEXT NOT NULL CHECK (aim IN ('LOSE', 'MAINTAIN', 'GAIN')),
    pace REAL,
    protein_level TEXT NOT NULL CHECK (protein_level IN ('LOWER', 'OPTIMAL', 'HIGHER')),
    diet_style TEXT NOT NULL CHECK (diet_style IN ('BALANCED', 'LOW_FAT', 'LOW_CARB', 'KETO')),
    is_on INTEGER NOT NULL CHECK (is_on IN (0, 1)),
    set_up_on TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS WEEK_CHECK (
    week TEXT PRIMARY KEY NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('SETTLING_DAYS', 'PROPOSED', 'ACCEPTED', 'DECLINED')),
    expenditure INTEGER CHECK (expenditure > 0),
    calories INTEGER,
    protein INTEGER,
    carbs INTEGER,
    fat INTEGER
  );
  CREATE TABLE IF NOT EXISTS HALF_LOGGED_DAY (
    week TEXT NOT NULL REFERENCES WEEK_CHECK (week) ON DELETE CASCADE,
    day TEXT NOT NULL,
    PRIMARY KEY (week, day)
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
        await addMissingColumns(db, 'MEAL_ITEM', LATER_ITEM_COLUMNS);
        await addMissingColumns(db, 'SAVED_MEAL_ITEM', LATER_ITEM_COLUMNS);
        return db;
      })
      .catch((error: unknown) => {
        database = null;
        throw error;
      });
  }
  return database;
}

// Existing rows get the column's default: portion 1, and no micronutrient known.
async function addMissingColumns(
  db: SQLiteDatabase,
  table: 'MEAL_ITEM' | 'SAVED_MEAL_ITEM',
  columns: readonly Column[],
): Promise<void> {
  const existing = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
  const names = new Set(existing.map((column) => column.name));
  const missing = columns.filter((column) => !names.has(column.name));
  if (missing.length === 0) return;
  await db.withTransactionAsync(async () => {
    for (const column of missing) {
      await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column.name} ${column.definition}`);
    }
  });
}
