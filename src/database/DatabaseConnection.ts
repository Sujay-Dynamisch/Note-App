import { open, DB } from '@op-engineering/op-sqlite';

const DATABASE_NAME = 'jotjoy.db';

export const getDBConnection = async (): Promise<DB> => {
  return open({ name: DATABASE_NAME });
};

export const createTables = async (db: DB) => {
  // 1. Create notes table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT,
      content TEXT,
      color TEXT,
      pinned INTEGER DEFAULT 0,
      favorite INTEGER DEFAULT 0,
      archived INTEGER DEFAULT 0,
      trash INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      reminderAt TEXT,
      imageUri TEXT
    );
  `);

  // 2. Create labels table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS labels (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT UNIQUE NOT NULL
    );
  `);

  // 3. Create note_labels mapping table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS note_labels (
      noteId TEXT NOT NULL,
      labelId TEXT NOT NULL,
      PRIMARY KEY (noteId, labelId),
      FOREIGN KEY (noteId) REFERENCES notes (id) ON DELETE CASCADE,
      FOREIGN KEY (labelId) REFERENCES labels (id) ON DELETE CASCADE
    );
  `);

  // 4. Create checklist_items table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS checklist_items (
      id TEXT PRIMARY KEY NOT NULL,
      noteId TEXT NOT NULL,
      text TEXT NOT NULL,
      completed INTEGER DEFAULT 0,
      FOREIGN KEY (noteId) REFERENCES notes (id) ON DELETE CASCADE
    );
  `);

  // 5. Create reminders table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY NOT NULL,
      noteId TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      time TEXT NOT NULL,
      deadline TEXT,
      sound INTEGER DEFAULT 1,
      vibrate INTEGER DEFAULT 1,
      snoozeMinutes INTEGER DEFAULT 10,
      completed INTEGER DEFAULT 0,
      FOREIGN KEY (noteId) REFERENCES notes (id) ON DELETE CASCADE
    );
  `);

  // Migrate existing reminders table — add new columns if missing (safe on re-open)
  const migrateReminders = [
    `ALTER TABLE reminders ADD COLUMN description TEXT DEFAULT '';`,
    `ALTER TABLE reminders ADD COLUMN deadline TEXT;`,
    `ALTER TABLE reminders ADD COLUMN sound INTEGER DEFAULT 1;`,
    `ALTER TABLE reminders ADD COLUMN vibrate INTEGER DEFAULT 1;`,
    `ALTER TABLE reminders ADD COLUMN snoozeMinutes INTEGER DEFAULT 10;`,
  ];
  for (const sql of migrateReminders) {
    try { await db.execute(sql); } catch (_) { /* column already exists */ }
  }

  // Migrate notes table — add fontFamily column if missing
  try {
    await db.execute(`ALTER TABLE notes ADD COLUMN fontFamily TEXT;`);
  } catch (_) { /* column already exists */ }

  // Populate default labels if empty
  const results = await db.execute('SELECT COUNT(*) as count FROM labels;');
  if (results.rows && results.rows[0] && (results.rows[0] as any).count === 0) {
    const defaultLabels = ['#personal', '#work', '#design', '#inspiration', '#ideas'];
    for (const label of defaultLabels) {
      const id = Math.random().toString(36).substring(2, 11);
      await db.execute('INSERT INTO labels (id, name) VALUES (?, ?);', [id, label]);
    }
  }

  // Cleanup any old dummy notes if they exist
  try {
    await db.execute("DELETE FROM notes WHERE id LIKE 'dummy_note_%';");
  } catch (_) {}
};
