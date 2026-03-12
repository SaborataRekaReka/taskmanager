// types/Task.ts

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  fromName?: string | null;
  priority?: number | null;
  deadline?: string | null;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
  order: number;
  listId?: number | null;
  parentId?: number | null; // ID родительской задачи, если это подзадача
  subTasks?: Task[]; // Массив подзадач
}

export interface FullTask extends Task {
  userId: number;
  listId: number | null;
  parentId: number | null; // ID родительской задачи
  subTasks: FullTask[]; // Массив подзадач с полной информацией
  _count?: { subTasks: number }; // Количество подзадач (из Prisma)
}
