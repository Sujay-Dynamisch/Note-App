import { create } from 'zustand';
import { Label } from '../models/Note';
import { NoteRepository } from '../repositories/NoteRepository';

interface LabelState {
  labels: Label[];
  isLoading: boolean;
  loadLabels: () => Promise<void>;
  addLabel: (name: string) => Promise<Label | null>;
  deleteLabel: (id: string) => Promise<void>;
}

export const useLabelStore = create<LabelState>((set, get) => ({
  labels: [],
  isLoading: false,

  loadLabels: async () => {
    set({ isLoading: true });
    try {
      const labels = await NoteRepository.getAllLabels();
      set({ labels });
    } catch (error) {
      console.error('Failed to load labels', error);
    } finally {
      set({ isLoading: false });
    }
  },

  addLabel: async (name) => {
    const existing = get().labels.find(l => l.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing;

    const newLabel: Label = {
      id: Math.random().toString(36).substring(2, 11),
      name: name.startsWith('#') ? name : `#${name}`,
    };

    try {
      await NoteRepository.saveLabel(newLabel);
      await get().loadLabels();
      return newLabel;
    } catch (error) {
      console.error('Failed to save label', error);
      return null;
    }
  },

  deleteLabel: async (id) => {
    try {
      await NoteRepository.deleteLabel(id);
      await get().loadLabels();
    } catch (error) {
      console.error('Failed to delete label', error);
    }
  },
}));
