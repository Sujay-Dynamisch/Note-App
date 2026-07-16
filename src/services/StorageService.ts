import { createMMKV } from 'react-native-mmkv';
import { StateStorage } from 'zustand/middleware';

// Initialize a unified instance of MMKV
export const storage = createMMKV({
  id: 'jotjoy-storage',
});

/**
 * Zustand Custom MMKV Storage Adapter
 * 
 * Maps MMKV read/writes to Zustand's persist storage engine.
 * Since MMKV runs synchronously through C++ JSI bindings, it executes
 * reads/writes in sub-milliseconds without native bridge overhead.
 */
export const mmkvStorage: StateStorage = {
  setItem: (name: string, value: string): void => {
    storage.set(name, value);
  },
  getItem: (name: string): string | null => {
    const value = storage.getString(name);
    return value ?? null;
  },
  removeItem: (name: string): void => {
    storage.remove(name);
  },
};
