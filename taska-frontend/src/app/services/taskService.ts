import axios from "axios";

// Определяем базовый тип задачи
export type Task = {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
};

// Определяем полный тип задачи, если его нет
export interface FullTask extends Task {
  userId: string;
  listId?: number;
  deadline?: string | null;
  priority?: number | null;
  parentId?: number | null;
  subTasks?: FullTask[];
}

const BASE_URL = "http://localhost:3001";

const apiClient = axios.create({
  baseURL: BASE_URL,
});

export const getTasks = async (privateId: string) => {
  const response = await apiClient.get("/tasks", { params: { privateId } });
  return response.data;
};

// Получить подзадачи для конкретной задачи
export const getSubtasks = async (taskId: string, privateId: string) => {
  const response = await apiClient.get(`/tasks/${taskId}/subtasks`, { params: { privateId } });
  return response.data;
};

export const createTask = async (title: string, privateId: string, listId?: number, parentId?: number) => {
  const response = await apiClient.post("/tasks", { title, privateId, listId, parentId });
  return response.data;
};

// Создать подзадачу для конкретной родительской задачи
export const createSubtask = async (title: string, privateId: string, parentId: number) => {
  const response = await apiClient.post("/tasks", { 
    title, 
    privateId, 
    parentId 
  });
  return response.data;
};

export interface TaskUpdateData {
  title?: string;
  listId?: number;
  deadline?: string | null;
  priority?: number | null;
  completed?: boolean;
  parentId?: number | null;
}

// Добавляем интерфейс для данных, отправляемых на сервер
interface TaskUpdatePayload {
  privateId: string;
  completed?: boolean;
  title?: string;
  listId?: number;
  deadline?: string | null;
  priority?: number | null;
  parentId?: number | null;
}

export const updateTask = async (
  taskId: string, 
  completed: boolean, 
  userId: string, 
  data?: TaskUpdateData
): Promise<FullTask> => {
  try {
    // Если есть listId, используем специальный метод для обновления списка
    if (data && data.listId !== undefined) {
      return await updateTaskApiList(taskId, data.listId.toString(), userId);
    }
    
    // Если есть priority, используем специальный метод для обновления приоритета
    if (data && data.priority !== undefined) {
      return await updateTaskApiPriority(taskId, data.priority, userId);
    }
    
    // Если есть parentId, используем специальный метод для обновления родителя
    if (data && data.parentId !== undefined) {
      return await updateTaskParent(taskId, data.parentId, userId);
    }
    
    // Теперь правильно типизируем объект finalData
    const finalData: TaskUpdatePayload = {
      privateId: userId,
    };

    // Добавляем поле completed только если нет других обновлений
    if (!data || Object.keys(data).length === 0) {
      finalData.completed = completed;
    }

    // Добавляем поля из TaskUpdateData, если они существуют
    if (data) {
      if (data.title !== undefined) finalData.title = data.title;
      if (data.deadline !== undefined) finalData.deadline = data.deadline;
    }

    console.log('Sending task update:', finalData);
    const response = await apiClient.patch(`/tasks/${taskId}`, finalData);
    return response.data;
  } catch (error) {
    console.error('Error updating task:', error);
    throw error;
  }
};

export const updateTaskStatus = async (
  taskId: string, 
  completed: boolean, 
  userId: string
): Promise<FullTask> => {
  try {
    const finalData: TaskUpdatePayload = {
      privateId: userId,
      completed,
    };
    
    console.log('Sending task status update:', finalData);
    const response = await apiClient.patch(`/tasks/${taskId}`, finalData);
    return response.data;
  } catch (error) {
    console.error('Error updating task status:', error);
    throw error;
  }
};

export const deleteTask = async (id: string, privateId: string) => {
  await apiClient.delete(`/tasks/${id}`, { params: { privateId } });
};

// Функция для отправки задачи по публичному ID (для публичного добавления задачи)
export const sendTask = async (title: string, publicId: string) => {
  const response = await apiClient.post("/public/tasks", {
    title,
    publicId,
  });
  return response.data;
};

// Функция для обновления порядка задач на сервере
export async function updateTasksOrder(newOrder: Task[]) {
  try {
    const response = await apiClient.post("/tasks/updateOrder", {
      tasks: newOrder,
    });
    return response.data;
  } catch (error) {
    throw error;
  }
}

/**
 * Обновляет список для задачи.
 * @param taskId ID задачи
 * @param listId ID нового списка
 */
export async function updateTaskApiList(taskId: string, listId: string, privateId: string): Promise<FullTask> {
    const response = await apiClient.patch(`/tasks/${taskId}/list`, {
        listId,
        privateId,
    });
    return response.data;
}

/**
 * Обновляет приоритет задачи.
 * @param taskId ID задачи
 * @param priority Новый приоритет
 * @param privateId ID пользователя
 */
export async function updateTaskApiPriority(taskId: string, priority: number | null, privateId: string): Promise<FullTask> {
  try {
    const response = await apiClient.patch(`/tasks/${taskId}/priority`, {
      priority,
      privateId,
    });
    return response.data;
  } catch (error) {
    console.error('Error updating task priority:', error);
    throw error;
  }
}

/**
 * Обновляет родительскую задачу (устанавливает или удаляет)
 * @param taskId ID задачи
 * @param parentId ID родительской задачи или null для удаления связи
 * @param privateId ID пользователя
 */
export async function updateTaskParent(taskId: string, parentId: number | null, privateId: string): Promise<FullTask> {
  try {
    const response = await apiClient.patch(`/tasks/${taskId}/parent`, {
      parentId,
      privateId,
    });
    return response.data;
  } catch (error) {
    console.error('Error updating task parent:', error);
    throw error;
  }
}