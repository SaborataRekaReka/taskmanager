"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from "react";
import { usePathname } from "next/navigation";
import { FullTask } from "../types/Task";
import axios from "axios";
import useUser from "../services/hooks/useUser";
import useLists from "../services/hooks/useLists"; // Добавляем импорт useLists
import { ListNameCacheService } from "../services/ListNameCacheService";

type TaskPageType = "all" | "important" | "scheduled" | "completed" | string;

interface PersistentTasksContextType {
  // Все поля, связанные с задачами и загрузкой:
  tasks: FullTask[];
  loading: boolean;
  error: string;
  newTaskTitle: string;
  setNewTaskTitle: (title: string) => void;
  handleAddTask: (title: string) => Promise<void>; // Updated to accept title parameter
  handleToggleTask: (id: string, completed: boolean) => Promise<void>;
  handleDeleteTask: (id: string) => Promise<void>;
  handleUpdateTitle: (id: string, newTitle: string) => Promise<void>;
  handleUpdateTaskListId: (taskId: string, newListId: string) => Promise<void>;
  handleUpdateTaskDeadline: (taskId: string, deadline: string | null) => Promise<void>;
  handleUpdateTaskPriority: (taskId: string, priority: number | null) => Promise<void>;
  setTasks: React.Dispatch<React.SetStateAction<FullTask[]>>;

  // Подзадачи:
  subtasks: Record<string, FullTask[]>;
  loadSubtasks: (taskId: string) => Promise<FullTask[]>;
  handleAddSubtask: (parentTaskId: string, title: string) => Promise<any>;
  handleToggleSubtask: (subtaskId: string, parentTaskId: string, completed: boolean) => Promise<void>;

  // Текущая «страница» (по URL), если нужно
  currentPage: TaskPageType;

  // Новый функционал для сохранения пользовательского фильтра:
  selectedFilter: string;                          // Текущий фильтр ("Incoming", "All tasks" и т.д.)
  setSelectedFilter: (filterValue: string) => void; // Функция, чтобы менять фильтр (сохранится в localStorage)

  // Search functionality
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredTasks: FullTask[];

  // Добавляем кеш имен списков в тип
  listNameCache: Record<string, string>;
}

const PersistentTasksContext = createContext<PersistentTasksContextType | undefined>(undefined);

export function PersistentTasksProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useUser();
  const privateId = user?.privateId || "";

  // Добавляем доступ к спискам
  const { lists } = useLists(privateId);

  // Состояния для задач:
  const [tasks, setTasks] = useState<FullTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");

  // Подзадачи
  const [subtasks, setSubtasks] = useState<Record<string, FullTask[]>>({});
  const [loadingSubtasks, setLoadingSubtasks] = useState<Record<string, boolean>>({});

  // Определяем slug (all / important / completed / scheduled / ...)
  const currentPage = pathname?.split("/tasks/")[1] || "all";

  // Добавим состояние для отслеживания загрузки списков
  const [listsLoaded, setListsLoaded] = useState(false);

  // Отслеживаем загрузку списков
  useEffect(() => {
    if (lists && lists.length > 0) {
      setListsLoaded(true);
    }
  }, [lists]);

  // =========================
  //  1) Логика загрузки задач
  // =========================
  useEffect(() => {
    if (!privateId) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    const fetchTasks = async () => {
      try {
        setLoading(true);
        const response = await axios.get("http://localhost:3001/tasks", {
          params: { privateId }
        });

        // Only if component is still mounted
        if (!isMounted) return;

        // If lists are loaded, set tasks immediately
        if (lists.length > 0) {
          console.log("Setting tasks immediately - lists already loaded:", lists.length);
          setTasks(response.data);
          setLoading(false);
        } else {
          // Wait for lists to load before setting tasks
          console.log("Waiting for lists to load before setting tasks...");
          // Implement a maximum wait time to prevent infinite loading
          let waitTime = 0;
          const checkListsInterval = setInterval(() => {
            waitTime += 100;
            if (lists.length > 0 || waitTime > 2000) {
              clearInterval(checkListsInterval);
              console.log(`Setting tasks after waiting ${waitTime}ms, lists loaded:`, lists.length);
              if (isMounted) {
                setTasks(response.data);
                setLoading(false);
              }
            }
          }, 100);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Error loading tasks:", err);
          setError("Failed to load tasks");
          setLoading(false);
        }
      }
    };

    fetchTasks();
    
    return () => {
      isMounted = false;
    };
  }, [privateId, lists.length]);

  // =========================
  //  2) Хранение пользовательского фильтра
  // =========================
  // К примеру, "Incoming", "All tasks", "High priority" – что угодно
  const [selectedFilter, _setSelectedFilter] = useState<string>("all"); // По умолчанию "all" – или что-то ещё

  // При маунте восстанавливаем из localStorage
  useEffect(() => {
    const storedFilter = localStorage.getItem("selectedFilter");
    if (storedFilter) {
      _setSelectedFilter(storedFilter);
    }
  }, []);

  // При изменении фильтра – сохраняем в localStorage
  const setSelectedFilter = useCallback((filterValue: string) => {
    _setSelectedFilter(filterValue);
    localStorage.setItem("selectedFilter", filterValue);
  }, []);

  // =========================
  //  3) CRUD для задач
  // =========================
  const handleToggleTask = useCallback(async (id: string, completed: boolean) => {
    if (!privateId) return;

    try {
      setTasks((prev) =>
        prev.map((task) => (task.id === id ? { ...task, completed } : task))
      );
      await axios.patch(`http://localhost:3001/tasks/${id}`, {
        privateId,
        completed,
      });
    } catch (error) {
      console.error("Error toggling task:", error);
      // Откат
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id ? { ...task, completed: !completed } : task
        )
      );
    }
  }, [privateId]);

  const handleDeleteTask = useCallback(async (id: string) => {
    if (!privateId) return;
    const deletedTask = tasks.find((task) => task.id === id);
    try {
      setTasks((prev) => prev.filter((task) => task.id !== id));
      await axios.delete(`http://localhost:3001/tasks/${id}`, {
        params: { privateId },
      });
    } catch (error) {
      console.error("Error deleting task:", error);
      if (deletedTask) {
        setTasks((prev) => [...prev, deletedTask]);
      }
    }
  }, [privateId, tasks]);

  const handleUpdateTitle = useCallback(async (id: string, newTitle: string) => {
    if (!privateId) return;
    const originalTitle = tasks.find((task) => task.id === id)?.title || "";
    try {
      setTasks((prev) =>
        prev.map((task) => (task.id === id ? { ...task, title: newTitle } : task))
      );
      await axios.patch(`http://localhost:3001/tasks/${id}`, {
        privateId,
        title: newTitle,
      });
    } catch (error) {
      console.error("Error updating task title:", error);
      // Откат
      setTasks((prev) =>
        prev.map((task) => (task.id === id ? { ...task, title: originalTitle } : task))
      );
    }
  }, [privateId, tasks]);

  const handleUpdateTaskListId = useCallback(
    async (taskId: string, newListId: string) => {
      if (!privateId) return;
      const task = tasks.find((t) => t.id === taskId);
      const originalListId = task?.listId ?? null;

      try {
        setTasks((prev) =>
          prev.map((task) =>
            task.id === taskId
              ? { ...task, listId: parseInt(newListId, 10) }
              : task
          )
        );
        await axios.patch(`http://localhost:3001/tasks/${taskId}/list`, {
          privateId,
          listId: newListId,
        });
      } catch (error) {
        console.error("Error updating task list:", error);
        setTasks((prev) =>
          prev.map((task) =>
            task.id === taskId ? { ...task, listId: originalListId } : task
          )
        );
      }
    },
    [privateId, tasks]
  );

  const handleUpdateTaskDeadline = useCallback(async (taskId: string, deadline: string | null) => {
    if (!privateId) return;
    const originalDeadline = tasks.find((task) => task.id === taskId)?.deadline;
    try {
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? { ...task, deadline } : task))
      );
      await axios.patch(`http://localhost:3001/tasks/${taskId}`, {
        privateId,
        deadline,
      });
    } catch (error) {
      console.error("Error updating task deadline:", error);
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...task, deadline: originalDeadline } : task
        )
      );
    }
  }, [privateId, tasks]);

  const handleUpdateTaskPriority = useCallback(async (taskId: string, priority: number | null) => {
    if (!privateId) return;
    const originalPriority = tasks.find((task) => task.id === taskId)?.priority;
    try {
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? { ...task, priority } : task))
      );
      await axios.patch(`http://localhost:3001/tasks/${taskId}/priority`, {
        privateId,
        priority,
      });
    } catch (error) {
      console.error("Error updating task priority:", error);
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...task, priority: originalPriority } : task
        )
      );
    }
  }, [privateId, tasks]);

  const handleAddTask = useCallback(async (title: string) => {
    if (!title.trim() || !privateId) return;
    console.log("PersistentTasksContext - Adding task:", title);
    try {
      const response = await axios.post("http://localhost:3001/tasks", {
        title: title.trim(),
        privateId,
      });
      
      // Use updater function for setTasks to ensure we have the latest state
      setTasks(prev => {
        console.log("Adding new task to existing tasks:", prev.length);
        const newTasks = [...prev, response.data];
        console.log("New tasks length:", newTasks.length);
        return newTasks;
      });
      
      // Clear the input 
      setNewTaskTitle("");
      
      return response.data;
    } catch (error) {
      console.error("Error adding task:", error);
    }
  }, [privateId]);

  // =========================
  //  4) Подзадачи
  // =========================
  const loadSubtasks = useCallback(async (taskId: string) => {
    if (!privateId) return [];
    setLoadingSubtasks((prev) => ({ ...prev, [taskId]: true }));
    try {
      const response = await axios.get(`http://localhost:3001/tasks/${taskId}/subtasks`, {
        params: { privateId },
      });
      setSubtasks((prev) => ({ ...prev, [taskId]: response.data }));
      return response.data;
    } catch (error) {
      console.error("Error loading subtasks:", error);
      return [];
    } finally {
      setLoadingSubtasks((prev) => ({ ...prev, [taskId]: false }));
    }
  }, [privateId]);

  const handleAddSubtask = useCallback(async (parentTaskId: string, title: string) => {
    if (!privateId || !title.trim()) return;
    try {
      const response = await axios.post(`http://localhost:3001/tasks/${parentTaskId}/subtasks`, {
        privateId,
        title: title.trim(),
      });
      // Оптимистично обновим родительскую задачу
      setTasks((prevTasks) =>
        prevTasks.map((task) => {
          if (task.id === parentTaskId) {
            const updatedTask: FullTask = {
              ...task,
              listId: task.listId ?? null,
              _count: {
                subTasks: (task._count?.subTasks || 0) + 1,
              },
            };
            return updatedTask;
          }
          return task;
        })
      );
      // Добавим новую подзадачу в кэш
      setSubtasks((prev) => {
        if (prev[parentTaskId]) {
          return {
            ...prev,
            [parentTaskId]: [...prev[parentTaskId], response.data],
          };
        }
        return prev;
      });
      return response.data;
    } catch (error) {
      console.error("Error adding subtask:", error);
      return null;
    }
  }, [privateId]);

  const handleToggleSubtask = useCallback(async (subtaskId: string, parentTaskId: string, completed: boolean) => {
    if (!privateId) return;
    try {
      setSubtasks((prev) => {
        const parentSubtasks = prev[parentTaskId] || [];
        return {
          ...prev,
          [parentTaskId]: parentSubtasks.map((subtask) =>
            subtask.id === subtaskId ? { ...subtask, completed } : subtask
          ),
        };
      });
      await axios.patch(`http://localhost:3001/tasks/${subtaskId}`, {
        privateId,
        completed,
      });
    } catch (error) {
      console.error("Error toggling subtask:", error);
      // Откат
      setSubtasks((prev) => {
        const parentSubtasks = prev[parentTaskId] || [];
        return {
          ...prev,
          [parentTaskId]: parentSubtasks.map((subtask) =>
            subtask.id === subtaskId ? { ...subtask, completed: !completed } : subtask
          ),
        };
      });
    }
  }, [privateId]);

  // =========================
  //  5) Глобальный кеш имен списков
  // =========================
  const listNameCacheRef = useRef<Record<string, string>>({});
  const [listNameCache, setListNameCache] = useState<Record<string, string>>({});

  // Обновляем кеш при изменении списков с сохранением предыдущих значений
  useEffect(() => {
    if (lists && lists.length > 0) {
      console.log("🔍 [PersistentTasksContext] Building lists cache:", {
        listsCount: lists.length,
        listIDs: lists.map(l => l.id),
        tasksCount: tasks.length,
        taskListIDs: tasks.map(t => t.listId).filter(Boolean)
      });
      
      // Build cache update object
      const cacheUpdates: Record<string, string> = {};
      
      // Populate ref for component-level cache
      lists.forEach(list => {
        const listIdStr = String(list.id);
        listNameCacheRef.current[listIdStr] = list.title;
        cacheUpdates[listIdStr] = list.title;
        console.log(`Cache updated: ${listIdStr} => ${list.title}`);
      });
      
      // Update localStorage persistent cache
      ListNameCacheService.updateCache(cacheUpdates);
      
      // Update component state
      setListNameCache({...listNameCacheRef.current});
      
      console.log("🔍 Updated listNameCache:", listNameCacheRef.current);
    }
  }, [lists]);

  // =========================
  //  6) Search functionality
  // =========================
  const [searchQuery, setSearchQuery] = useState("");

  const filteredTasks = useMemo(() => {
    if (!searchQuery.trim()) return tasks;
    const query = searchQuery.toLowerCase().trim();
    return tasks.filter(task => task.title.toLowerCase().includes(query));
  }, [tasks, searchQuery]);

  // =========================
  //  7) Возвращаем контекст
  // =========================
  return (
    <PersistentTasksContext.Provider
      value={{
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
        subtasks,
        loadSubtasks,
        handleAddSubtask,
        handleToggleSubtask,
        currentPage,

        // Новые поля для сохранения фильтра
        selectedFilter,
        setSelectedFilter,

        // Search functionality
        searchQuery,
        setSearchQuery,
        filteredTasks,

        // Глобальный кеш имен списков
        listNameCache,
      }}
    >
      {children}
    </PersistentTasksContext.Provider>
  );
}

export function usePersistentTasks() {
  const context = useContext(PersistentTasksContext);
  if (context === undefined) {
    throw new Error("usePersistentTasks must be used within a PersistentTasksProvider");
  }
  return context;
}
