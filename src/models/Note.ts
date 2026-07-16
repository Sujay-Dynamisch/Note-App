export interface Note {
  id: string;
  title: string;
  content: string;
  color: string;
  pinned: boolean;
  favorite: boolean;
  archived: boolean;
  trash: boolean;
  createdAt: string;
  updatedAt: string;
  reminderAt: string | null;
  imageUri: string | null;
  fontFamily?: string;
}

export interface Label {
  id: string;
  name: string;
}

export interface ChecklistItem {
  id: string;
  noteId: string;
  text: string;
  completed: boolean;
}

export interface Reminder {
  id: string;
  noteId: string;
  title: string;
  description: string;       // extra notes / body text for the notification
  time: string;              // ISO — alarm trigger time
  deadline: string | null;   // optional event deadline ISO string
  sound: boolean;            // play default notification sound
  vibrate: boolean;          // vibrate on trigger
  snoozeMinutes: number;     // snooze delay in minutes (5 | 10 | 15 | 30)
  completed: boolean;
}


// Aggregated interfaces for UI state representation
export interface NoteWithDetails extends Note {
  labels: Label[];
  checklist: ChecklistItem[];
}
