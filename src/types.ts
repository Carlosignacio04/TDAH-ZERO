export interface Note {
  id: string;
  keywords: string[];
  category: string;
  createdAt: string;
  completed: boolean;
  completedAt: string | null;
  assignedDate: string | null; // format: YYYY-MM-DD
  panicTimer: number | null; // duration in seconds
  panicTriggeredAt: number | null; // epoch ms when it should trigger
}

export type CategoryType = 'Ideas Locas' | 'Consultas/Chats' | 'Tareas del Día' | 'Compras' | 'General';

export interface Folder {
  name: CategoryType;
  icon: string;
  color: string; // hex color or class name
  description: string;
}

export interface FocusStreak {
  streak: number;
  lastCompletedDate: string | null;
}
