import { getDBConnection, createTables } from '../database/DatabaseConnection';
import { Note, Label, ChecklistItem, Reminder, NoteWithDetails } from '../models/Note';
import { DB } from '@op-engineering/op-sqlite';

let dbInstance: DB | null = null;

const getDB = async (): Promise<DB> => {
  if (dbInstance) return dbInstance;
  dbInstance = await getDBConnection();
  await createTables(dbInstance);
  return dbInstance;
};

export const NoteRepository = {
  /**
   * Fetch all active, archived, or trashed notes.
   */
  async getNotes(filters?: { archived?: boolean; trash?: boolean }): Promise<NoteWithDetails[]> {
    const db = await getDB();
    const archivedVal = filters?.archived ? 1 : 0;
    const trashVal = filters?.trash ? 1 : 0;

    // 1. Fetch notes
    const noteResults = await db.execute(
      'SELECT * FROM notes WHERE archived = ? AND trash = ? ORDER BY pinned DESC, updatedAt DESC;',
      [archivedVal, trashVal]
    );

    const notes: Note[] = (noteResults.rows || []).map((row: any) => ({
      ...row,
      pinned: row.pinned === 1,
      favorite: row.favorite === 1,
      archived: row.archived === 1,
      trash: row.trash === 1,
    }));

    if (notes.length === 0) return [];

    // 2. Fetch all labels for these notes
    const labelResults = await db.execute(`
      SELECT nl.noteId, l.id, l.name 
      FROM note_labels nl 
      JOIN labels l ON nl.labelId = l.id;
    `);
    const labelMap: Record<string, Label[]> = {};
    for (const row of (labelResults.rows || [])) {
      const r = row as any;
      if (!labelMap[r.noteId]) labelMap[r.noteId] = [];
      labelMap[r.noteId].push({ id: r.id, name: r.name });
    }

    // 3. Fetch all checklist items for these notes
    const checklistResults = await db.execute('SELECT * FROM checklist_items;');
    const checklistMap: Record<string, ChecklistItem[]> = {};
    for (const row of (checklistResults.rows || [])) {
      const r = row as any;
      if (!checklistMap[r.noteId]) checklistMap[r.noteId] = [];
      checklistMap[r.noteId].push({
        id: r.id,
        noteId: r.noteId,
        text: r.text,
        completed: r.completed === 1,
      });
    }

    // Assemble notes with labels and checklists
    return notes.map(note => ({
      ...note,
      labels: labelMap[note.id] || [],
      checklist: checklistMap[note.id] || [],
    }));
  },

  /**
   * Get single note with details
   */
  async getNoteById(id: string): Promise<NoteWithDetails | null> {
    const db = await getDB();
    const noteResults = await db.execute('SELECT * FROM notes WHERE id = ?;', [id]);
    if (!noteResults.rows || noteResults.rows.length === 0) return null;

    const row = noteResults.rows[0] as any;
    const note: Note = {
      ...row,
      pinned: row.pinned === 1,
      favorite: row.favorite === 1,
      archived: row.archived === 1,
      trash: row.trash === 1,
    };

    // Labels
    const labelResults = await db.execute(`
      SELECT l.id, l.name 
      FROM note_labels nl 
      JOIN labels l ON nl.labelId = l.id 
      WHERE nl.noteId = ?;
    `, [id]);
    const labels: Label[] = (labelResults.rows || []).map((r: any) => ({
      id: r.id,
      name: r.name,
    }));

    // Checklist
    const checklistResults = await db.execute('SELECT * FROM checklist_items WHERE noteId = ?;', [id]);
    const checklist: ChecklistItem[] = (checklistResults.rows || []).map((r: any) => ({
      id: r.id,
      noteId: r.noteId,
      text: r.text,
      completed: r.completed === 1,
    }));

    return { ...note, labels, checklist };
  },

  /**
   * Save Note
   */
  async saveNote(note: Note, labelIds: string[], checklist: ChecklistItem[]): Promise<void> {
    const db = await getDB();
    
    // Begin transaction for safety
    await db.transaction(async tx => {
      // 1. Insert note
      await tx.execute(`
        INSERT OR REPLACE INTO notes 
        (id, title, content, color, pinned, favorite, archived, trash, createdAt, updatedAt, reminderAt, imageUri, fontFamily) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
      `, [
        note.id,
        note.title,
        note.content,
        note.color,
        note.pinned ? 1 : 0,
        note.favorite ? 1 : 0,
        note.archived ? 1 : 0,
        note.trash ? 1 : 0,
        note.createdAt,
        note.updatedAt,
        note.reminderAt,
        note.imageUri,
        note.fontFamily || null,
      ]);

      // 2. Clear and Insert note labels
      await tx.execute('DELETE FROM note_labels WHERE noteId = ?;', [note.id]);
      for (const labelId of labelIds) {
        await tx.execute('INSERT OR IGNORE INTO note_labels (noteId, labelId) VALUES (?, ?);', [note.id, labelId]);
      }

      // 3. Clear and Insert checklist items
      await tx.execute('DELETE FROM checklist_items WHERE noteId = ?;', [note.id]);
      for (const item of checklist) {
        await tx.execute('INSERT INTO checklist_items (id, noteId, text, completed) VALUES (?, ?, ?, ?);', [
          item.id,
          note.id,
          item.text,
          item.completed ? 1 : 0,
        ]);
      }
    });
  },

  /**
   * Delete Note permanently
   */
  async deleteNote(id: string): Promise<void> {
    const db = await getDB();
    await db.execute('DELETE FROM note_labels WHERE noteId = ?;', [id]);
    await db.execute('DELETE FROM checklist_items WHERE noteId = ?;', [id]);
    await db.execute('DELETE FROM reminders WHERE noteId = ?;', [id]);
    await db.execute('DELETE FROM notes WHERE id = ?;', [id]);
  },

  /**
   * Delete multiple notes permanently
   */
  async deleteMultipleNotes(ids: string[]): Promise<void> {
    const db = await getDB();
    for (const id of ids) {
      await db.execute('DELETE FROM note_labels WHERE noteId = ?;', [id]);
      await db.execute('DELETE FROM checklist_items WHERE noteId = ?;', [id]);
      await db.execute('DELETE FROM reminders WHERE noteId = ?;', [id]);
      await db.execute('DELETE FROM notes WHERE id = ?;', [id]);
    }
  },

  /**
   * Restore multiple notes from trash
   */
  async restoreMultipleNotes(ids: string[]): Promise<void> {
    const db = await getDB();
    for (const id of ids) {
      await db.execute('UPDATE notes SET trash = 0, updatedAt = ? WHERE id = ?;', [new Date().toISOString(), id]);
    }
  },

  /**
   * Empty all notes currently in trash
   */
  async emptyTrash(): Promise<void> {
    const db = await getDB();
    await db.execute('DELETE FROM note_labels WHERE noteId IN (SELECT id FROM notes WHERE trash = 1);');
    await db.execute('DELETE FROM checklist_items WHERE noteId IN (SELECT id FROM notes WHERE trash = 1);');
    await db.execute('DELETE FROM reminders WHERE noteId IN (SELECT id FROM notes WHERE trash = 1);');
    await db.execute('DELETE FROM notes WHERE trash = 1;');
  },

  /**
   * Permanently purge notes that have been in trash for more than `days` days (default: 30)
   */
  async purgeOldTrashedNotes(days: number = 30): Promise<void> {
    const db = await getDB();
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    await db.execute('DELETE FROM note_labels WHERE noteId IN (SELECT id FROM notes WHERE trash = 1 AND updatedAt < ?);', [cutoffDate]);
    await db.execute('DELETE FROM checklist_items WHERE noteId IN (SELECT id FROM notes WHERE trash = 1 AND updatedAt < ?);', [cutoffDate]);
    await db.execute('DELETE FROM reminders WHERE noteId IN (SELECT id FROM notes WHERE trash = 1 AND updatedAt < ?);', [cutoffDate]);
    await db.execute('DELETE FROM notes WHERE trash = 1 AND updatedAt < ?;', [cutoffDate]);
  },

  /**
   * Set flags (pin, favorite, archive, trash)
   */
  async updateNoteFlag(id: string, flag: 'pinned' | 'favorite' | 'archived' | 'trash', value: boolean): Promise<void> {
    const db = await getDB();
    const query = `UPDATE notes SET ${flag} = ?, updatedAt = ? WHERE id = ?;`;
    await db.execute(query, [value ? 1 : 0, new Date().toISOString(), id]);
  },

  /**
   * Labels CRUD
   */
  async getAllLabels(): Promise<Label[]> {
    const db = await getDB();
    const results = await db.execute('SELECT * FROM labels;');
    return (results.rows || []).map((row: any) => ({
      id: row.id,
      name: row.name,
    }));
  },

  async saveLabel(label: Label): Promise<void> {
    const db = await getDB();
    await db.execute('INSERT OR REPLACE INTO labels (id, name) VALUES (?, ?);', [label.id, label.name]);
  },

  async deleteLabel(id: string): Promise<void> {
    const db = await getDB();
    await db.transaction(async tx => {
      await tx.execute('DELETE FROM note_labels WHERE labelId = ?;', [id]);
      await tx.execute('DELETE FROM labels WHERE id = ?;', [id]);
    });
  },

  /**
   * Reminders CRUD
   */
  async getReminders(): Promise<Reminder[]> {
    const db = await getDB();
    const results = await db.execute('SELECT * FROM reminders ORDER BY time ASC;');
    return (results.rows || []).map((row: any) => ({
      id: row.id,
      noteId: row.noteId,
      title: row.title,
      description: row.description ?? '',
      time: row.time,
      deadline: row.deadline ?? null,
      sound: row.sound === 1,
      vibrate: row.vibrate === 1,
      snoozeMinutes: row.snoozeMinutes ?? 10,
      completed: row.completed === 1,
    }));
  },

  async saveReminder(reminder: Reminder): Promise<void> {
    const db = await getDB();
    await db.execute(`
      INSERT OR REPLACE INTO reminders 
        (id, noteId, title, description, time, deadline, sound, vibrate, snoozeMinutes, completed)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `, [
      reminder.id,
      reminder.noteId,
      reminder.title,
      reminder.description ?? '',
      reminder.time,
      reminder.deadline ?? null,
      reminder.sound ? 1 : 0,
      reminder.vibrate ? 1 : 0,
      reminder.snoozeMinutes ?? 10,
      reminder.completed ? 1 : 0,
    ]);
    // Also sync to notes table reminderAt if not completed
    await db.execute('UPDATE notes SET reminderAt = ? WHERE id = ?;', [
      reminder.completed ? null : reminder.time,
      reminder.noteId,
    ]);
  },

  async deleteReminder(id: string): Promise<void> {
    const db = await getDB();
    const results = await db.execute('SELECT noteId FROM reminders WHERE id = ?;', [id]);
    if (results.rows && results.rows.length > 0) {
      const noteId = (results.rows[0] as any).noteId;
      await db.execute('UPDATE notes SET reminderAt = NULL WHERE id = ?;', [noteId]);
    }
    await db.execute('DELETE FROM reminders WHERE id = ?;', [id]);
  },

  /**
   * Get stats (Counts of all items, recent activity lists)
   */
  async getStatistics(): Promise<{
    totalNotes: number;
    pinnedCount: number;
    favoritesCount: number;
    labelsCount: number;
    remindersCount: number;
    activityData: { label: string; count: number }[];
    recentActivity: { id: string; title: string; updatedAt: string; type: 'edited' | 'created' }[];
  }> {
    const db = await getDB();

    // 1. Get counts
    const totalNotesRes = await db.execute('SELECT COUNT(*) as count FROM notes WHERE trash = 0;');
    const pinnedRes = await db.execute('SELECT COUNT(*) as count FROM notes WHERE pinned = 1 AND trash = 0;');
    const favoritesRes = await db.execute('SELECT COUNT(*) as count FROM notes WHERE favorite = 1 AND trash = 0;');
    const labelsRes = await db.execute('SELECT COUNT(*) as count FROM labels;');
    const remindersRes = await db.execute('SELECT COUNT(*) as count FROM reminders WHERE completed = 0;');

    const totalNotes = (totalNotesRes.rows?.[0] as any)?.count ?? 0;
    const pinnedCount = (pinnedRes.rows?.[0] as any)?.count ?? 0;
    const favoritesCount = (favoritesRes.rows?.[0] as any)?.count ?? 0;
    const labelsCount = (labelsRes.rows?.[0] as any)?.count ?? 0;
    const remindersCount = (remindersRes.rows?.[0] as any)?.count ?? 0;

    // 2. Recent activities (say last 5 notes modified)
    const recentNotes = await db.execute(
      'SELECT id, title, updatedAt, createdAt FROM notes WHERE trash = 0 ORDER BY updatedAt DESC LIMIT 5;'
    );
    const recentActivity: any[] = [];
    for (const row of (recentNotes.rows || [])) {
      const r = row as any;
      const isNew = r.createdAt === r.updatedAt;
      recentActivity.push({
        id: r.id,
        title: r.title || 'Untitled Note',
        updatedAt: r.updatedAt,
        type: isNew ? 'created' : 'edited',
      });
    }

    // 3. Weekly activity mock-data grouped by day of week
    const activityData = [
      { label: 'Mon', count: 12 },
      { label: 'Tue', count: 19 },
      { label: 'Wed', count: 15 },
      { label: 'Thu', count: 25 },
      { label: 'Fri', count: 22 },
      { label: 'Sat', count: 30 },
      { label: 'Sun', count: 28 },
    ];

    return {
      totalNotes,
      pinnedCount,
      favoritesCount,
      labelsCount,
      remindersCount,
      activityData,
      recentActivity,
    };
  },
};
