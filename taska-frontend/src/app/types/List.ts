// types/List.ts
import { Task } from './Task'; // Импорт интерфейса Task из файла types/Task.ts

export interface List {
  id: number;
  title: string;
  order: number;
  isDefault: boolean;
  userId: number;
  icon?: string;
  tasks?: Task[];
  canEdit?: boolean;
  shareableLink?: string;
  slug?: string; // Added optional slug property
}
