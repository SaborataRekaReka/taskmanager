"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { FullTask } from '../../types/Task';
import { 
  getTasks, 
  createTask, 
  updateTask, 
  deleteTask, 
  createSubtask, 
  updateTaskParent, 
  getSubtasks 
} from '../taskService';
import { useParams } from 'next/navigation';
import { useListContext } from '../../contexts/ListContext';

// Глобальный кеш для хранения задач по ID списков
const tasksCache: Record<string, FullTask[]> = {};

// Трекер, какие списки уже загружаются, чтобы избежать дублирования запросов
const loadingLists = new Set<string>();

export default function useCachedTasks(userId: string, forcedListId?: string | null) {
  const params = useParams();
  const slug = params?.id as string;
  
  const { getListIdBySlug, currentListId } = useListContext();
  
  // Определяем ID списка
  const resolvedListId = forcedListId !== undefined 
    ? forcedListId 
    : slug && getListIdBySlug 
      ? getListIdBySlug(slug) 
      : currentListId;
  
  const [tasks, setTasks] = useState<FullTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [newTaskTitle, setNewTaskTitle] = useState<string>("");

  // Добавляем новое состояние для отслеживания подзадач
  const [subtasksMap, setSubtasksMap] = useState<Record<string, FullTask[]>>({});
  const [loadingSubtasks, setLoadingSubtasks] = useState<Record<string, boolean>>({});

  const previousListIdRef = useRef<string | null>(null);
  const isFirstLoadRef = useRef(true);
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  // Заменяю на улучшенную версию fetchTasksFromServer
  const fetchTasksFromServer = useCallback(async (cacheKey: string) => {
    loadingLists.add(cacheKey);
  
    try {
      const response = await getTasks(userId);
      const filteredTasks = resolvedListId
        ? response.filter((task: FullTask) => task.listId?.toString() === resolvedListId)
        : response;
  
      tasksCache[cacheKey] = filteredTasks;
  
      if (previousListIdRef.current === cacheKey) {
        setTasks(filteredTasks);
        setError("");
      }
  
      loadingLists.delete(cacheKey);
      return filteredTasks;
    } catch (err) {
      console.error("Ошибка загрузки задач:", err);
      setError(err instanceof Error ? err.message : String(err));
      loadingLists.delete(cacheKey);
      throw err;
    }
  }, [userId, resolvedListId]);
  
  // Убираю дублирование - оставляю только одну реализацию loadTasks
  const loadTasks = useCallback(async () => {
    if (!userId || !resolvedListId) return;
  
    const cacheKey = resolvedListId;
    previousListIdRef.current = cacheKey;
  
    if (tasksCache[cacheKey]) {
      setTasks(tasksCache[cacheKey]);
  
      if (!loadingLists.has(cacheKey)) {
        fetchTasksFromServer(cacheKey).catch(console.error);
      }
    } else {
      setLoading(true);
      try {
        const freshTasks = await fetchTasksFromServer(cacheKey);
        setTasks(freshTasks);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  }, [userId, resolvedListId, fetchTasksFromServer]);

  // На улучшенную версию:
  useEffect(() => {
    if (!userId || !resolvedListId) return;

    const cacheKey = resolvedListId;

    previousListIdRef.current = cacheKey;

    // Если задачи есть в кэше – показываем их сразу
    if (tasksCache[cacheKey]) {
      setTasks(tasksCache[cacheKey]);
      setLoading(false);
      
      // Обновляем задачи в фоне без индикатора загрузки
      if (!loadingLists.has(cacheKey)) {
        fetchTasksFromServer(cacheKey).catch(console.error);
      }
    } else {
      // Показываем загрузку только если нет данных
      setTasks([]);
      setLoading(true);
      fetchTasksFromServer(cacheKey)
        .finally(() => setLoading(false))
        .catch(console.error);
    }

    // Очистка таймера при размонтировании компонента
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, [resolvedListId, userId, fetchTasksFromServer]);

  // Создание задачи
  const handleAddTask = useCallback(async (title: string) => {
    if (!title.trim() || !userId || !resolvedListId) return;
    
    console.log("[useCachedTasks] Adding task:", {
      title,
      userId,
      listId: resolvedListId,
      numericListId: parseInt(resolvedListId, 10)
    });

    try {
      const numericListId = parseInt(resolvedListId, 10);
      const response = await createTask(title.trim(), userId, numericListId);
      
      // Log the response to debug
      console.log("[useCachedTasks] Task created response:", response);

      // Add the task to local state regardless of list check for immediate feedback
      setTasks((prev) => {
        console.log("[useCachedTasks] Adding task to state, current count:", prev.length);
        return [...prev, response];
      });
      
      // Also update cache if needed
      if (tasksCache[resolvedListId]) {
        tasksCache[resolvedListId] = [...tasksCache[resolvedListId], response];
      }
      
      // Clear input field
      setNewTaskTitle("");
      
      return response;
    } catch (error) {
      console.error("[useCachedTasks] Error creating task:", error);
      setError(error instanceof Error ? error.message : String(error));
      return null;
    }
  }, [userId, resolvedListId, setNewTaskTitle]);

  // Обновляем состояние задачи (например, для completed, title, priority, deadline)
  const updateTaskState = useCallback(
    async (
      taskId: string,
      updates: Partial<FullTask>,
      apiCall: () => Promise<any>
    ) => {
      try {
        // Оптимистически меняем задачу
        const updateCache = (currentTasks: FullTask[]) =>
          currentTasks.map((t) => (t.id === taskId ? { ...t, ...updates } : t));

        setTasks((prevTasks) => updateCache(prevTasks));
        if (resolvedListId !== null && tasksCache[String(resolvedListId)]) {
          tasksCache[String(resolvedListId)] = updateCache(tasksCache[String(resolvedListId)]);
        }

        // Запрос к API
        await apiCall();
      } catch (error) {
        console.error("Ошибка при обновлении задачи:", error);
        // Откат — перезагружаем
        loadTasks();
      }
    },
    [resolvedListId, loadTasks]
  );

  // Переключение completed
  const handleToggleTask = useCallback(
    async (id: string, completed: boolean) => {
      await updateTaskState(id, { completed }, () => updateTask(id, completed, userId));
    },
    [updateTaskState, userId]
  );

  // Обновление title
  const handleUpdateTitle = useCallback(
    async (id: string, newTitle: string) => {
      await updateTaskState(id, { title: newTitle }, () =>
        updateTask(id, false, userId, { title: newTitle })
      );
    },
    [updateTaskState, userId]
  );

  // Удаление задачи (исправленный)
  const handleDeleteTask = useCallback(
    async (id: string) => {
      // 1) Оптимистично убираем из локального состояния
      setTasks((prev) => prev.filter((task) => task.id !== id));
      if (resolvedListId !== null && tasksCache[String(resolvedListId)]) {
        tasksCache[String(resolvedListId)] = tasksCache[String(resolvedListId)].filter((t) => t.id !== id);
      }

      try {
        // 2) API вызов удаления
        await deleteTask(id, userId);
        console.log("Задача удалена на сервере:", id);
      } catch (error) {
        console.error("Ошибка при удалении задачи:", error);
        // 3) Если что-то пошло не так — откатываем
        loadTasks();
      }
    },
    [userId, resolvedListId, loadTasks]
  );

  // Обновление списка задачи
  const handleUpdateTaskListId = useCallback(
    async (taskId: string, newListId: string) => {
      const currentTask: FullTask | undefined = tasks.find((t) => t.id === taskId);
      if (!currentTask) return;

      const numericListId = parseInt(newListId, 10);
      await updateTaskState(taskId, { listId: numericListId }, () =>
        updateTask(taskId, false, userId, { listId: numericListId })
      );

      // Удаляем из текущего списка
      const updatedTasks = tasks.filter((t) => t.id !== taskId);
      setTasks(updatedTasks);

      if (resolvedListId !== null && tasksCache[String(resolvedListId)]) {
        tasksCache[String(resolvedListId)] = updatedTasks;
      }

      // Добавляем в кеш нового списка
      if (tasksCache[newListId]) {
        const updatedTask = {
          ...currentTask,
          listId: numericListId,
        };
        tasksCache[newListId] = [...tasksCache[newListId], updatedTask];
      }
    },
    [tasks, resolvedListId, userId, updateTaskState]
  );

  // Обновление дедлайна
  const handleUpdateTaskDeadline = useCallback(
    async (taskId: string, newDeadline: string | null) => {
      await updateTaskState(taskId, { deadline: newDeadline }, () =>
        updateTask(taskId, false, userId, { deadline: newDeadline })
      );
    },
    [resolvedListId, userId, updateTaskState]
  );

  // Обновление приоритета
  const handleUpdateTaskPriority = useCallback(
    async (taskId: string, newPriority: number | null) => {
      await updateTaskState(taskId, { priority: newPriority }, () =>
        updateTask(taskId, false, userId, { priority: newPriority })
      );
    },
    [resolvedListId, userId, updateTaskState]
  );

  // Обновить порядок задач
  const updateTasksOrder = useCallback(
    async (updatedTasks: FullTask[]) => {
      try {
        setTasks(updatedTasks);
        if (resolvedListId !== null && resolvedListId) {
          tasksCache[String(resolvedListId)] = updatedTasks.filter(
            (task) => task.listId?.toString() === resolvedListId
          );
        }
        console.log("Updated tasks order in state and cache");
        return updatedTasks;
      } catch (error) {
        console.error("Error in updateTasksOrder:", error);
        throw error;
      }
    },
    [resolvedListId, setTasks]
  );

  // Создание подзадачи для конкретной родительской задачи
  const handleAddSubtask = useCallback(async (parentTaskId: string, title: string) => {
    if (!title.trim() || !userId) return;

    try {
      const parentId = parseInt(parentTaskId, 10);
      if (isNaN(parentId)) {
        throw new Error("Некорректный ID родительской задачи");
      }

      // Оптимистично обновляем счетчик подзадач в родительской задаче еще до API-запроса
      setTasks(prevTasks => prevTasks.map(task => 
        task.id === parentTaskId
          ? { 
              ...task, 
              _count: { 
                ...task._count,
                subTasks: ((task._count?.subTasks || 0) + 1) 
              }
            }
          : task
      ));

      // Вызываем API для создания подзадачи
      const response = await createSubtask(title.trim(), userId, parentId);
      
      // Обновляем локальное состояние подзадач
      setSubtasksMap(prev => ({
        ...prev,
        [parentTaskId]: [
          ...(prev[parentTaskId] || []), 
          response
        ]
      }));
      
      // На всякий случай проверяем, что счетчик подзадач в родительской задаче обновлен
      setTasks(prevTasks => {
        const parentTask = prevTasks.find(t => t.id === parentTaskId);
        if (parentTask && (!parentTask._count || parentTask._count?.subTasks === 0)) {
          return prevTasks.map(task => 
            task.id === parentTaskId
              ? { 
                  ...task, 
                  _count: { 
                    ...task._count,
                    subTasks: 1
                  }
                }
              : task
          );
        }
        return prevTasks;
      });

      return response;
    } catch (error) {
      console.error("Ошибка при создании подзадачи:", error);
      setError(error instanceof Error ? error.message : String(error));
      
      // Откат оптимистичного обновления счетчика подзадач
      setTasks(prevTasks => prevTasks.map(task => 
        task.id === parentTaskId && task._count?.subTasks
          ? { 
              ...task, 
              _count: { 
                ...task._count,
                subTasks: Math.max(0, task._count.subTasks - 1) 
              }
            }
          : task
      ));
      
      throw error;
    }
  }, [userId, subtasksMap]);

  // Загрузка подзадач для конкретной задачи
  const loadSubtasks = useCallback(async (taskId: string) => {
    if (!userId || !taskId) return [];
    
    setLoadingSubtasks(prev => ({ ...prev, [taskId]: true }));
    
    try {
      const subtasks = await getSubtasks(taskId, userId);
      setSubtasksMap(prev => ({ ...prev, [taskId]: subtasks }));
      return subtasks;
    } catch (error) {
      console.error(`Ошибка при загрузке подзадач для задачи ${taskId}:`, error);
      setError(error instanceof Error ? error.message : String(error));
      return [];
    } finally {
      setLoadingSubtasks(prev => ({ ...prev, [taskId]: false }));
    }
  }, [userId]);

  // Преобразование обычной задачи в подзадачу
  const convertToSubtask = useCallback(async (taskId: string, parentTaskId: string) => {
    try {
      if (!userId) return;
      
      // Проверяем, что задача не является родителем для других задач
      const task = tasks.find(t => t.id === taskId);
      if (task && task._count?.subTasks && task._count.subTasks > 0) {
        throw new Error("Нельзя преобразовать задачу с подзадачами в подзадачу");
      }
      
      // Оптимистично обновляем состояние
      setTasks(prevTasks => prevTasks.filter(t => t.id !== taskId));
      
      // Обновляем счетчик подзадач для родительской задачи
      setTasks(prevTasks => prevTasks.map(task => 
        task.id === parentTaskId
          ? { 
              ...task, 
              _count: { 
                subTasks: ((task._count?.subTasks || 0) + 1) 
              }
            }
          : task
      ));
      
      // Добавляем в подзадачи родительской задачи
      const movingTask = tasks.find(t => t.id === taskId);
      if (movingTask) {
        setSubtasksMap(prev => ({
          ...prev,
          [parentTaskId]: [...(prev[parentTaskId] || []), {
            ...movingTask,
            parentId: parseInt(parentTaskId, 10)
          }]
        }));
      }

      // Вызываем API
      const parentId = parseInt(parentTaskId, 10);
      if (isNaN(parentId)) {
        throw new Error("Некорректный ID родительской задачи");
      }
      
      const result = await updateTaskParent(taskId, parentId, userId);
      
      // Обновляем кеш
      if (resolvedListId && tasksCache[resolvedListId]) {
        tasksCache[resolvedListId] = tasksCache[resolvedListId].filter(t => t.id !== taskId);
      }
      
      return result;
    } catch (error) {
      console.error("Ошибка при преобразовании задачи в подзадачу:", error);
      setError(error instanceof Error ? error.message : String(error));
      
      // Откат оптимистичного обновления - перезагрузка данных
      await fetchTasksFromServer(resolvedListId || "");
      await loadSubtasks(parentTaskId);
      
      throw error;
    }
  }, [tasks, userId, resolvedListId, fetchTasksFromServer, loadSubtasks]);

  // Преобразование подзадачи в обычную задачу
  const convertToTask = useCallback(async (subtaskId: string, parentTaskId: string) => {
    try {
      if (!userId || !resolvedListId) return;
      
      // Оптимистично обновляем состояние
      setSubtasksMap(prev => {
        const newMap = { ...prev };
        if (newMap[parentTaskId]) {
          newMap[parentTaskId] = newMap[parentTaskId].filter(t => t.id !== subtaskId);
        }
        return newMap;
      });
      
      // Обновляем счетчик подзадач для родительской задачи
      setTasks(prevTasks => prevTasks.map(task => 
        task.id === parentTaskId && task._count?.subTasks
          ? { 
              ...task, 
              _count: { 
                subTasks: Math.max(0, task._count.subTasks - 1) 
              }
            }
          : task
      ));
      
      // Находим подзадачу в нашем состоянии
      const subtask = subtasksMap[parentTaskId]?.find(t => t.id === subtaskId);
      
      // Если нашли, добавляем ее как обычную задачу
      if (subtask) {
        const taskToAdd = {
          ...subtask,
          parentId: null
        };
        setTasks(prevTasks => [...prevTasks, taskToAdd]);
        
        // Обновляем кеш
        if (tasksCache[resolvedListId]) {
          tasksCache[resolvedListId] = [...tasksCache[resolvedListId], taskToAdd];
        }
      }

      // Вызываем API для превращения подзадачи в задачу
      const result = await updateTaskParent(subtaskId, null, userId);
      
      return result;
    } catch (error) {
      console.error("Ошибка при преобразовании подзадачи в задачу:", error);
      setError(error instanceof Error ? error.message : String(error));
      
      // Откат оптимистичного обновления - перезагрузка данных
      await fetchTasksFromServer(resolvedListId || "");
      await loadSubtasks(parentTaskId);
      
      throw error;
    }
  }, [subtasksMap, tasks, userId, resolvedListId, fetchTasksFromServer, loadSubtasks]);

  // Обновление подзадачи
  const handleUpdateSubtask = useCallback(async (
    subtaskId: string,
    parentTaskId: string,
    updates: Partial<FullTask>,
    apiCall: () => Promise<any>
  ) => {
    try {
      // Оптимистично обновляем подзадачу
      setSubtasksMap(prev => {
        const parentSubtasks = prev[parentTaskId] || [];
        const updatedSubtasks = parentSubtasks.map(subtask => 
          subtask.id === subtaskId ? { ...subtask, ...updates } : subtask
        );
        return { ...prev, [parentTaskId]: updatedSubtasks };
      });

      // Выполняем API запрос
      await apiCall();
    } catch (error) {
      console.error("Ошибка при обновлении подзадачи:", error);
      // При ошибке перезагружаем подзадачи
      await loadSubtasks(parentTaskId);
      throw error;
    }
  }, [loadSubtasks]);

  // Переключение статуса выполнения подзадачи
  const handleToggleSubtask = useCallback(async (
    subtaskId: string,
    parentTaskId: string,
    completed: boolean
  ) => {
    return handleUpdateSubtask(
      subtaskId,
      parentTaskId,
      { completed },
      () => updateTask(subtaskId, completed, userId)
    );
  }, [handleUpdateSubtask, userId]);

  // Удаление подзадачи
  const handleDeleteSubtask = useCallback(async (subtaskId: string, parentTaskId: string) => {
    try {
      // Оптимистично удаляем подзадачу
      setSubtasksMap(prev => {
        const parentSubtasks = prev[parentTaskId] || [];
        return { 
          ...prev, 
          [parentTaskId]: parentSubtasks.filter(subtask => subtask.id !== subtaskId) 
        };
      });

      // Обновляем счетчик подзадач для родительской задачи
      setTasks(prevTasks => prevTasks.map(task => 
        task.id === parentTaskId && task._count?.subTasks
          ? { 
              ...task, 
              _count: { 
                subTasks: Math.max(0, task._count.subTasks - 1) 
              }
            }
          : task
      ));

      // Выполняем API запрос
      await deleteTask(subtaskId, userId);
    } catch (error) {
      console.error("Ошибка при удалении подзадачи:", error);
      
      // При ошибке перезагружаем подзадачи
      await loadSubtasks(parentTaskId);
      
      // Обновляем счетчик подзадач для родительской задачи
      if (tasksCache[resolvedListId || ""]) {
        const parentTask = tasksCache[resolvedListId || ""].find(task => task.id === parentTaskId);
        if (parentTask) {
          setTasks(prevTasks => prevTasks.map(task => 
            task.id === parentTaskId ? parentTask : task
          ));
        }
      }
      
      throw error;
    }
  }, [userId, loadSubtasks, resolvedListId]);

  return {
    tasks,
    loading,
    error,
    newTaskTitle,
    setNewTaskTitle,
    handleAddTask,
    handleToggleTask,
    handleDeleteTask,
    handleUpdateTitle,
    handleUpdateTaskListId,
    handleUpdateTaskDeadline,
    handleUpdateTaskPriority,
    setTasks,
    clearCache: () => {
      Object.keys(tasksCache).forEach((key) => delete tasksCache[key]);
    },
    updateTasksOrder,
    currentListId: resolvedListId,
    // Новые методы для работы с подзадачами
    subtasks: subtasksMap,
    loadingSubtasks,
    loadSubtasks,
    handleAddSubtask,
    handleToggleSubtask,
    handleDeleteSubtask,
    convertToSubtask,
    convertToTask,
    handleUpdateSubtask
  };
}
