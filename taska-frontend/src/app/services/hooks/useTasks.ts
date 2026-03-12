import { useState, useEffect, useCallback } from "react";
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  updateTaskApiList,
  updateTaskApiPriority,
  createSubtask,
  updateTaskParent,
  getSubtasks,
  TaskUpdateData
} from "../taskService";
import { FullTask } from "../../types/Task";

interface FetchOptions {
  limit?: number;
  fields?: string[];
}

/**
 * Хук, управляющий состоянием списка задач
 */

// Добавим функцию для предварительной загрузки задач
export async function prefetchTasks(privateId: string) {
  if (!privateId) return null;
  try {
    const data = await getTasks(privateId);
    return data;
  } catch (error) {
    console.error("Error prefetching tasks:", error);
    return null;
  }
}

export default function useTasks(
  privateId: string,
  options: FetchOptions = {},
  initialTasks?: FullTask[]
) {
  const [tasks, setTasks] = useState<FullTask[]>(initialTasks || []);
  const [loading, setLoading] = useState<boolean>(!initialTasks);
  const [error, setError] = useState<Error | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState<string>("");
  
  // Новые состояния для подзадач
  const [subtasks, setSubtasks] = useState<Record<string, FullTask[]>>({});
  const [loadingSubtasks, setLoadingSubtasks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Don't attempt to fetch if there's no privateId
    if (!privateId) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);

    // Simplified fetch function
    const fetchTasks = async () => {
      try {
        console.log("Fetching tasks for privateId:", privateId);
        const data = await getTasks(privateId);

        if (isMounted) {
          // Apply client-side filtering if options are provided
          let filteredData = data;
          if (options.limit && data.length > options.limit) {
            filteredData = data.slice(0, options.limit);
          }

          setTasks(filteredData);
          setLoading(false);
        }
      } catch (error) {
        console.error("Error fetching tasks:", error);
        if (isMounted) {
          const errorObj =
            error instanceof Error ? error : new Error("Failed to fetch tasks");
          setError(errorObj);
          setLoading(false);
        }
      }
    };

    fetchTasks();

    return () => {
      isMounted = false;
    };
  }, [privateId, options.limit]);

  // Добавить новую задачу
  const handleAddTask = useCallback(
    async (listId?: number) => {
      if (!privateId || !newTaskTitle.trim()) return;
      try {
        const newTask = await createTask(newTaskTitle, privateId, listId);
        setTasks((prevTasks) => [newTask, ...prevTasks]);
        setNewTaskTitle("");
      } catch (error: unknown) {
        const errorObj =
          error instanceof Error ? error : new Error("Failed to add task");
        setError(errorObj);
        console.error("Add task error:", error);
      }
    },
    [privateId, newTaskTitle]
  );
  
  // Добавить подзадачу
  const handleAddSubtask = useCallback(
    async (parentTaskId: number, title: string) => {
      if (!privateId || !title.trim()) return;
      try {
        const newSubtask = await createSubtask(title, privateId, parentTaskId);
        
        // Обновляем локальное состояние подзадач
        setSubtasks(prev => ({
          ...prev,
          [parentTaskId]: [...(prev[parentTaskId] || []), newSubtask]
        }));
        
        // Обновляем счетчик подзадач для родительской задачи
        setTasks(prevTasks => prevTasks.map(task => {
          if (task.id === String(parentTaskId)) {
            const currentCount = task._count?.subTasks || 0;
            return {
              ...task,
              _count: { ...task._count, subTasks: currentCount + 1 }
            };
          }
          return task;
        }));
        
        return newSubtask;
      } catch (error: unknown) {
        const errorObj =
          error instanceof Error ? error : new Error("Failed to add subtask");
        setError(errorObj);
        console.error("Add subtask error:", error);
        throw errorObj;
      }
    },
    [privateId]
  );
  
  // Загрузить подзадачи для конкретной задачи
  const loadSubtasks = useCallback(
    async (taskId: string) => {
      if (!privateId) return [];
      
      setLoadingSubtasks(prev => ({ ...prev, [taskId]: true }));
      
      try {
        const subtasksData = await getSubtasks(taskId, privateId);
        setSubtasks(prev => ({ ...prev, [taskId]: subtasksData }));
        return subtasksData;
      } catch (error: unknown) {
        const errorObj =
          error instanceof Error ? error : new Error("Failed to load subtasks");
        setError(errorObj);
        console.error("Load subtasks error:", error);
        return [];
      } finally {
        setLoadingSubtasks(prev => ({ ...prev, [taskId]: false }));
      }
    },
    [privateId]
  );
  
  // Преобразовать задачу в подзадачу
  const convertToSubtask = useCallback(
    async (taskId: string, parentTaskId: number) => {
      if (!privateId) return;
      try {
        const result = await updateTaskParent(taskId, parentTaskId, privateId);
        
        // Обновляем состояние, удаляя задачу из основного списка
        setTasks(prevTasks => prevTasks.filter(task => task.id !== taskId));
        
        // Обновляем счетчик подзадач для родительской задачи
        setTasks(prevTasks => prevTasks.map(task => {
          if (task.id === String(parentTaskId)) {
            const currentCount = task._count?.subTasks || 0;
            return {
              ...task,
              _count: { ...task._count, subTasks: currentCount + 1 }
            };
          }
          return task;
        }));
        
        // Если подзадачи родительской задачи уже загружены, добавляем новую подзадачу
        if (subtasks[parentTaskId]) {
          const taskToConvert = tasks.find(task => task.id === taskId);
          if (taskToConvert) {
            setSubtasks(prev => ({
              ...prev,
              [parentTaskId]: [...prev[parentTaskId], {
                ...taskToConvert,
                parentId: parentTaskId
              }]
            }));
          }
        }
        
        return result;
      } catch (error: unknown) {
        const errorObj =
          error instanceof Error ? error : new Error("Failed to convert task to subtask");
        setError(errorObj);
        console.error("Convert to subtask error:", error);
        throw errorObj;
      }
    },
    [privateId, tasks, subtasks]
  );
  
  // Преобразовать подзадачу в самостоятельную задачу
  const convertToTask = useCallback(
    async (subtaskId: string, parentTaskId: string) => {
      if (!privateId) return;
      try {
        const result = await updateTaskParent(subtaskId, null, privateId);
        
        // Находим подзадачу перед удалением из списка подзадач
        const subtaskToConvert = subtasks[parentTaskId]?.find(sub => sub.id === subtaskId);
        
        // Удаляем подзадачу из списка подзадач родительской задачи
        setSubtasks(prev => ({
          ...prev,
          [parentTaskId]: (prev[parentTaskId] || []).filter(sub => sub.id !== subtaskId)
        }));
        
        // Обновляем счетчик подзадач для родительской задачи
        setTasks(prevTasks => prevTasks.map(task => {
          if (task.id === parentTaskId && task._count?.subTasks) {
            return {
              ...task,
              _count: { ...task._count, subTasks: Math.max(0, task._count.subTasks - 1) }
            };
          }
          return task;
        }));
        
        // Добавляем бывшую подзадачу как отдельную задачу
        if (subtaskToConvert) {
          setTasks(prev => [...prev, {
            ...subtaskToConvert,
            parentId: null
          }]);
        }
        
        return result;
      } catch (error: unknown) {
        const errorObj =
          error instanceof Error ? error : new Error("Failed to convert subtask to task");
        setError(errorObj);
        console.error("Convert to task error:", error);
        throw errorObj;
      }
    },
    [privateId, subtasks]
  );

  // Переключить completed-статус
  const handleToggleTask = useCallback(
    async (id: string, completed: boolean) => {
      if (!privateId) return;
      try {
        await updateTask(id, completed, privateId, { completed });

        setTasks((prevTasks) =>
          prevTasks.map((task) =>
            String(task.id) === String(id) ? { ...task, completed } : task
          )
        );
      } catch (error: unknown) {
        const errorObj =
          error instanceof Error ? error : new Error("Failed to toggle task");
        setError(errorObj);
        console.error("Toggle task error:", error);
      }
    },
    [privateId]
  );

  // Обновить заголовок задачи
  const handleUpdateTitle = useCallback(
    async (id: string, newTitle: string) => {
      if (!privateId) return;
      try {
        const existingTask = tasks.find(
          (t) => String(t.id) === String(id)
        );
        if (!existingTask) return;

        const updateData: TaskUpdateData = {
          title: newTitle
        };

        await updateTask(id, existingTask.completed, privateId, updateData);
        setTasks((prevTasks) =>
          prevTasks.map((task) =>
            String(task.id) === String(id) ? { ...task, title: newTitle } : task
          )
        );
      } catch (error: unknown) {
        const errorObj =
          error instanceof Error
            ? error
            : new Error("Failed to update task title");
        setError(errorObj);
        console.error("Update task title error:", error);
      }
    },
    [privateId, tasks]
  );

  // Обновить список задачи
  const handleUpdateTaskListId = useCallback(
    async (taskId: string, newListId: string) => {
      if (!privateId) return;
      try {
        await updateTaskApiList(taskId, newListId, privateId);
        setTasks((prevTasks) =>
          prevTasks.map((task) =>
            String(task.id) === String(taskId)
              ? { ...task, listId: parseInt(newListId) }
              : task
          )
        );
      } catch (error: unknown) {
        const errorObj =
          error instanceof Error
            ? error
            : new Error("Error updating task list");
        setError(errorObj);
        console.error(errorObj.message);
      }
    },
    [privateId]
  );

  // Удалить задачу
  const handleDeleteTask = useCallback(
    async (id: string) => {
      console.log("Deleting task with ID:", id);
      if (!privateId) return;
      try {
        await deleteTask(id, privateId);
        setTasks((prevTasks) =>
          prevTasks.filter((task) => String(task.id) !== String(id))
        );
      } catch (error: unknown) {
        const errorObj =
          error instanceof Error ? error : new Error("Failed to delete task");
        setError(errorObj);
        console.error("Delete task error:", error);
      }
    },
    [privateId]
  );

  // Обновить дедлайн задачи
  const handleUpdateTaskDeadline = useCallback(
    async (taskId: string, deadline: string | null) => {
      if (!privateId) return;
      try {
        const existingTask = tasks.find(
          (t) => String(t.id) === String(taskId)
        );
        if (!existingTask) return;

        const updateData: TaskUpdateData = {
          deadline
        };

        await updateTask(taskId, existingTask.completed, privateId, updateData);
        setTasks((prevTasks) =>
          prevTasks.map((task) =>
            String(task.id) === String(taskId)
              ? { ...task, deadline }
              : task
          )
        );
      } catch (error: unknown) {
        const errorObj =
          error instanceof Error
            ? error
            : new Error("Failed to update task deadline");
        setError(errorObj);
        console.error("Failed to update task deadline:", error);
      }
    },
    [privateId, tasks]
  );

  // Обновить приоритет задачи - используем специализированный метод
  const handleUpdateTaskPriority = useCallback(
    async (taskId: string, priority: number | null) => {
      if (!privateId) return;
      try {
        await updateTaskApiPriority(taskId, priority, privateId);
        setTasks((prevTasks) =>
          prevTasks.map((task) =>
            String(task.id) === String(taskId)
              ? { ...task, priority }
              : task
          )
        );
      } catch (error: unknown) {
        const errorObj =
          error instanceof Error
            ? error
            : new Error("Failed to update task priority");
        setError(errorObj);
        console.error("Failed to update task priority:", error);
      }
    },
    [privateId]
  );

  return {
    tasks,
    loading,
    error,
    setTasks,
    handleAddTask,
    handleToggleTask,
    handleDeleteTask,
    handleUpdateTitle,
    handleUpdateTaskListId,
    handleUpdateTaskDeadline,
    handleUpdateTaskPriority,
    newTaskTitle,
    setNewTaskTitle,
    // Новые методы для работы с подзадачами
    subtasks,
    loadingSubtasks,
    loadSubtasks,
    handleAddSubtask,
    convertToSubtask,
    convertToTask
  };
}
