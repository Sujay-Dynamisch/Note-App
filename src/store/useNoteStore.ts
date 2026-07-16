import { create } from 'zustand';
import { Note, NoteWithDetails, Label, ChecklistItem } from '../models/Note';
import { NoteRepository } from '../repositories/NoteRepository';

interface NoteState {
  notes: NoteWithDetails[];
  archivedNotes: NoteWithDetails[];
  trashedNotes: NoteWithDetails[];
  isLoading: boolean;
  searchQuery: string;
  selectedLabelId: string | null;
  loadNotes: () => Promise<void>;
  addNote: (note: Note, labelIds: string[], checklist: ChecklistItem[]) => Promise<void>;
  updateNote: (note: Note, labelIds: string[], checklist: ChecklistItem[]) => Promise<void>;
  trashNote: (id: string) => Promise<void>;
  restoreNote: (id: string) => Promise<void>;
  archiveNote: (id: string, archive: boolean) => Promise<void>;
  deleteNotePermanently: (id: string) => Promise<void>;
  togglePin: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  setSearchQuery: (query: string) => void;
  setSelectedLabelId: (id: string | null) => void;
}

export const useNoteStore = create<NoteState>((set, get) => ({
  notes: [],
  archivedNotes: [],
  trashedNotes: [],
  isLoading: false,
  searchQuery: '',
  selectedLabelId: null,

  loadNotes: async () => {
    set({ isLoading: true });
    try {
      const active = await NoteRepository.getNotes({ archived: false, trash: false });
      const archived = await NoteRepository.getNotes({ archived: true, trash: false });
      const trashed = await NoteRepository.getNotes({ archived: false, trash: true });
      set({ notes: active, archivedNotes: archived, trashedNotes: trashed });
    } catch (error) {
      console.error('Failed to load notes', error);
    } finally {
      set({ isLoading: false });
    }
  },

  addNote: async (note, labelIds, checklist) => {
    try {
      await NoteRepository.saveNote(note, labelIds, checklist);
      await get().loadNotes();
    } catch (error) {
      console.error('Failed to add note', error);
    }
  },

  updateNote: async (note, labelIds, checklist) => {
    try {
      await NoteRepository.saveNote(note, labelIds, checklist);
      await get().loadNotes();
    } catch (error) {
      console.error('Failed to update note', error);
    }
  },

  trashNote: async (id) => {
    try {
      await NoteRepository.updateNoteFlag(id, 'trash', true);
      // Ensure we remove it from archive if it was archived
      await NoteRepository.updateNoteFlag(id, 'archived', false);
      await get().loadNotes();
    } catch (error) {
      console.error('Failed to trash note', error);
    }
  },

  restoreNote: async (id) => {
    try {
      await NoteRepository.updateNoteFlag(id, 'trash', false);
      await get().loadNotes();
    } catch (error) {
      console.error('Failed to restore note', error);
    }
  },

  archiveNote: async (id, archive) => {
    try {
      await NoteRepository.updateNoteFlag(id, 'archived', archive);
      await get().loadNotes();
    } catch (error) {
      console.error('Failed to archive note', error);
    }
  },

  deleteNotePermanently: async (id) => {
    try {
      await NoteRepository.deleteNote(id);
      await get().loadNotes();
    } catch (error) {
      console.error('Failed to permanently delete note', error);
    }
  },

  togglePin: async (id) => {
    const note = get().notes.find(n => n.id === id);
    if (!note) return;
    try {
      await NoteRepository.updateNoteFlag(id, 'pinned', !note.pinned);
      await get().loadNotes();
    } catch (error) {
      console.error('Failed to toggle pin note', error);
    }
  },

  toggleFavorite: async (id) => {
    const note = get().notes.find(n => n.id === id) || 
                 get().archivedNotes.find(n => n.id === id);
    if (!note) return;
    try {
      await NoteRepository.updateNoteFlag(id, 'favorite', !note.favorite);
      await get().loadNotes();
    } catch (error) {
      console.error('Failed to toggle favorite note', error);
    }
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedLabelId: (selectedLabelId) => set({ selectedLabelId }),
}));
