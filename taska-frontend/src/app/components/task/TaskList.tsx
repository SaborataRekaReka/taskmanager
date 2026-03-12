import React, { useState, useCallback, useRef, useMemo, useEffect } from "react";
import axios from "axios";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  DragStartEvent,
  DragEndEvent,
  Modifier,
  MeasuringStrategy
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove
} from "@dnd-kit/sortable";

import { List } from "../../types/List";
import { FullTask } from "../../types/Task";
import SortableTaskItem from "./SortableTaskItem";
import TasksSkeleton from "../skeletons/TasksSkeleton";
import { useSelectedList } from "../../contexts/SelectedListContext";
import { usePersistentTasks } from "../../contexts/PersistentTasksContext";
import { ListNameCacheService } from "../../services/ListNameCacheService";

interface TaskListProps {
  tasks: FullTask[];
  loading: boolean;
  error: string;
  handleToggleTask: (id: string, completed: boolean) => void;
  handleDeleteTask: (id: string) => Promise<void> | void;
  handleUpdateTitle: (id: string, newTitle: string) => void;
  availableLists: List[];
  handleUpdateTaskListId: (taskId: string, newListId: string) => Promise<void> | void;
  searchQuery: string;
  totalTasks: number;
  setTasks: React.Dispatch<React.SetStateAction<FullTask[]>>;
  toggleMenu?: (id: string | null) => void;
  openMenuId?: string | null;
  selectedListId?: string | null;
  handleUpdateTaskDeadline?: (taskId: string, deadline: string | null) => void;
  handleUpdateTaskPriority?: (taskId: string, newPriority: number | null) => void;
  updateTasksOrder?: (updatedTasks: FullTask[]) => Promise<FullTask[]>;
  handleAddSubtask?: (parentTaskId: string, title: string) => Promise<any>;
  loadSubtasks?: (taskId: string) => Promise<FullTask[]>;
  subtasks?: Record<string, FullTask[]>;
  handleToggleSubtask?: (subtaskId: string, parentTaskId: string, completed: boolean) => Promise<void>;
  listNameCache?: Record<string, string>;
}

const restrictRightBoundary: Modifier = ({ transform, containerNodeRect, active }) => {
  if (!active || !containerNodeRect) {
    return transform;
  }
  const maxX = containerNodeRect.width - 100;
  if (transform.x > maxX) {
    return { ...transform, x: maxX };
  }
  return transform;
};

async function updateTasksOrderAPI(newTasks: FullTask[]) {
  const tasksOrder = newTasks.map((task, index) => ({
    id: task.id,
    order: index
  }));

  try {
    console.log("Отправляем порядок на сервер:", tasksOrder);
    await axios.post("http://localhost:3001/tasks/updateOrder", { tasks: tasksOrder });
    console.log("Порядок успешно обновлен на сервере");
    return true;
  } catch (error) {
    console.error("Ошибка при обновлении порядка:", error);
    return false;
  }
}

let globalDragActive = false;
const dragStateListeners: Function[] = [];

export function notifyDragStateChange(isDragging: boolean) {
  globalDragActive = isDragging;
  dragStateListeners.forEach((listener) => listener(isDragging));
}

export function useGlobalDragState() {
  const [isDragging, setIsDragging] = useState(globalDragActive);

  useEffect(() => {
    const listener = (state: boolean) => setIsDragging(state);
    dragStateListeners.push(listener);
    return () => {
      const index = dragStateListeners.indexOf(listener);
      if (index >= 0) dragStateListeners.splice(index, 1);
    };
  }, []);

  return isDragging;
}

function TaskList({
  tasks,
  setTasks,
  loading,
  error,
  handleToggleTask,
  handleDeleteTask,
  handleUpdateTitle,
  availableLists,
  handleUpdateTaskListId,
  searchQuery,
  selectedListId: propSelectedListId,
  handleUpdateTaskDeadline,
  handleUpdateTaskPriority,
  updateTasksOrder,
  handleAddSubtask,
  loadSubtasks,
  subtasks,
  handleToggleSubtask,
  listNameCache = {},
}: TaskListProps) {
  // Only use the explicitly passed selectedListId prop, don't use any context
  // This ensures proper separation between navigation and filtering
  const selectedListId = propSelectedListId;

  const { selectedFilter } = usePersistentTasks();

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [openListId, setOpenListId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isScrolling, setIsScrolling] = useState(false);

  const [isAnyItemDragging, setIsAnyItemDragging] = useState(false);
  const [isAnyItemMoving, setIsAnyItemMoving] = useState(false);

  const scrollTimeout = useRef<NodeJS.Timeout | null>(null);

  const triggerScrollbar = useCallback(() => {
    setIsScrolling(true);
    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    scrollTimeout.current = setTimeout(() => setIsScrolling(false), 1000);
  }, []);

  const handleScroll = useCallback(() => triggerScrollbar(), [triggerScrollbar]);
  const handleMouseEnter = useCallback(() => triggerScrollbar(), [triggerScrollbar]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
      activators: [
        {
          eventName: "onPointerDown",
          handler: ({ nativeEvent }: { nativeEvent: PointerEvent }) => {
            if ((nativeEvent.target as Element).closest(".subtasks-list")) {
              return false;
            }
            if (document.documentElement.hasAttribute("data-checkbox-dragging")) {
              return false;
            }
            const taskElement = (nativeEvent.target as Element).closest('[id^="task-"]');
            if (taskElement) {
              console.log("Task element detected, allowing drag to start");
              return true;
            }
            return false;
          }
        }
      ]
    })
  );

  const toggleMenu = useCallback((id: string | null) => setOpenMenuId(id), []);
  const toggleListMenu = useCallback((id: string | null) => {
    setOpenListId((prevId) => (prevId === id ? null : id));
  }, []);

  const [delayedLoading, setDelayedLoading] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;

    if (loading) {
      timer = setTimeout(() => {
        setDelayedLoading(true);
      }, 200);
    } else {
      setDelayedLoading(false);
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [loading]);

  useEffect(() => {
    console.log("TaskList render with:", {
      tasksCount: tasks.length, 
      listsCount: availableLists.length,
      cacheSize: Object.keys(listNameCache).length,
      cacheSample: Object.keys(listNameCache).slice(0, 3)
    });
  }, [tasks.length, availableLists.length, listNameCache]);

  const localListNameCacheRef = useRef<Record<string, string>>({});

  const getListName = useCallback((task: FullTask) => {
    if (!task.listId) {
      console.log(`Task ${task.id} has no listId`);
      return "No list";
    }
    
    const listIdStr = String(task.listId);
    
    const inCache = listNameCache && listNameCache[listIdStr];
    const inLocalCache = localListNameCacheRef.current && localListNameCacheRef.current[listIdStr];
    const inAvailableLists = availableLists.find(l => String(l.id) === listIdStr)?.title;
    const inPersistentCache = ListNameCacheService.getListName(listIdStr);
    
    console.log(`DEBUG getListName for task ${task.id}, listId ${listIdStr}:`, {
      inCache: inCache ? `✅ ${inCache}` : "❌ No",
      inLocalCache: inLocalCache ? `✅ ${inLocalCache}` : "❌ No",
      inAvailableLists: inAvailableLists ? `✅ ${inAvailableLists}` : "❌ No",
      inPersistentCache: inPersistentCache ? `✅ ${inPersistentCache}` : "❌ No"
    });
    
    if (listNameCache && listNameCache[listIdStr]) {
      const name = listNameCache[listIdStr];
      localListNameCacheRef.current[listIdStr] = name;
      return name;
    }
    
    if (localListNameCacheRef.current && localListNameCacheRef.current[listIdStr]) {
      return localListNameCacheRef.current[listIdStr];
    }
    
    const persistentName = ListNameCacheService.getListName(listIdStr);
    if (persistentName) {
      localListNameCacheRef.current[listIdStr] = persistentName;
      return persistentName;
    }
    
    const list = availableLists.find(lst => String(lst.id) === listIdStr);
    if (list?.title) {
      const name = list.title;
      localListNameCacheRef.current[listIdStr] = name;
      ListNameCacheService.setListName(listIdStr, name);
      return name;
    }
    
    return "";
  }, [listNameCache, availableLists]);

  // We're removing dependency on selectedFilter from PersistentTasksContext
  // Instead, we'll use the filtered tasks directly passed from the parent
  const filteredTasks = tasks;

  const sortedFilteredTasks = useMemo(() => {
    return [...filteredTasks].sort((a, b) => {
      const orderA = a.order ?? 0;
      const orderB = b.order ?? 0;
      return orderA - orderB;
    });
  }, [filteredTasks]);

  const sortedTaskIds = useMemo(
    () => sortedFilteredTasks.map((task) => task.id),
    [sortedFilteredTasks]
  );

  const dragStartTime = useRef<number | null>(null);
  const dropTime = useRef<number | null>(null);
  const dragSequenceId = useRef(0);

  const dragHandleRefs = useRef(new Map<string, any>());
  const [forceUpdateTrigger, setForceUpdateTrigger] = useState(0);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setForceUpdateTrigger((prev) => prev + 1);
    });
    const container = document.querySelector(".tasks-container");
    if (container) {
      observer.observe(container, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["style", "class"]
      });
    }
    return () => observer.disconnect();
  }, []);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    dragSequenceId.current += 1;
    dragStartTime.current = performance.now();
    setActiveId(String(event.active.id));

    setIsAnyItemDragging(true);
    notifyDragStateChange(true);

    document.body.setAttribute("data-dragging", "true");
  }, []);

  const handleDragCancel = useCallback(() => {
    setActiveId(null);
    setIsAnyItemDragging(false);
    notifyDragStateChange(false);
    document.body.removeAttribute("data-dragging");
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      if (!over) {
        setActiveId(null);
        setIsAnyItemDragging(false);
        notifyDragStateChange(false);
        document.body.removeAttribute("data-dragging");
        return;
      }

      if (active.id === over.id) {
        setActiveId(null);
        setIsAnyItemDragging(false);
        notifyDragStateChange(false);
        document.body.removeAttribute("data-dragging");
        return;
      }

      const oldIndex = sortedFilteredTasks.findIndex((task) => task.id === active.id);
      const newIndex = sortedFilteredTasks.findIndex((task) => task.id === over.id);

      if (oldIndex === -1 || newIndex === -1) {
        setActiveId(null);
        setIsAnyItemDragging(false);
        notifyDragStateChange(false);
        document.body.removeAttribute("data-dragging");
        return;
      }

      const newSortedTasks = arrayMove([...sortedFilteredTasks], oldIndex, newIndex);
      const updatedTasks = newSortedTasks.map((task, idx) => ({
        ...task,
        order: idx
      }));

      setTasks((prevTasks) => {
        const newTasks = [...prevTasks];
        updatedTasks.forEach((u) => {
          const index = newTasks.findIndex((t) => t.id === u.id);
          if (index !== -1) {
            newTasks[index] = { ...newTasks[index], order: u.order };
          }
        });
        return newTasks;
      });

      Promise.resolve().then(() => {
        updateTasksOrderAPI(updatedTasks);
      });

      setActiveId(null);
      setIsAnyItemDragging(false);
      notifyDragStateChange(false);
      document.body.removeAttribute("data-dragging");
      setTimeout(() => {
        setForceUpdateTrigger((prev) => prev + 1);
      }, 50);
    },
    [sortedFilteredTasks, setTasks]
  );

  const handleDragMove = useCallback(() => {
    if (!isAnyItemMoving) {
      setIsAnyItemMoving(true);
    }
  }, [isAnyItemMoving]);

  useEffect(() => {
    if (!isAnyItemDragging && isAnyItemMoving) {
      const timer = setTimeout(() => {
        setIsAnyItemMoving(false);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isAnyItemDragging, isAnyItemMoving]);

  const updateTaskInState = useCallback(
    (taskId: string, updates: Partial<FullTask>) => {
      setTasks((prevTasks) =>
        prevTasks.map((task) => (task.id === taskId ? { ...task, ...updates } : task))
      );
    },
    [setTasks]
  );

  if (loading && !delayedLoading) {
    return null;
  }

  if (loading && delayedLoading) {
    return <TasksSkeleton />;
  }

  if (error) {
    return <div className="text-red-500">Error: {error}</div>;
  }

  return (
    <section className="relative w-full mt-2 h-[calc(100vh-260px)] select-none">
      <div className="absolute inset-0 overflow-visible">
        <div
          onScroll={handleScroll}
          onMouseEnter={handleMouseEnter}
          className={`
            tasks-container h-full relative overflow-y-auto overflow-x-hidden
            [&::-webkit-scrollbar]:w-[4px]
            [&::-webkit-scrollbar]:absolute
            [&::-webkit-scrollbar]:right-0
            [&::-webkit-scrollbar]:z-50
            [&::-webkit-scrollbar]:transition-all
            [&::-webkit-scrollbar]:duration-500
            [&::-webkit-scrollbar]:ease-in-out
            [&::-webkit-scrollbar-track]:bg-[rgba(240,240,240,0.2)]
            [&::-webkit-scrollbar-track]:backdrop-blur-sm
            [&::-webkit-scrollbar-track]:rounded-[10px]
            [&::-webkit-scrollbar-thumb]:bg-[rgba(230,230,230,0.3)]
            [&::-webkit-scrollbar-thumb]:backdrop-blur-sm
            [&::-webkit-scrollbar-thumb]:rounded-[10px]
            [&::-webkit-scrollbar-thumb]:mix-blend-overlay
            [&::-webkit-scrollbar-thumb]:transition-colors
            [&::-webkit-scrollbar-thumb]:duration-500
            ${isScrolling ? "[&::-webkit-scrollbar-thumb]:bg-[rgba(230,230,230,0.8)]" : ""}
            hover:[&::-webkit-scrollbar-thumb]:bg-[rgba(230,230,230,0.8)]
          `}
        >
          <div className="w-full pr-[7px]">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragMove={handleDragMove}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
              modifiers={[restrictRightBoundary]}
              measuring={{
                droppable: {
                  strategy: MeasuringStrategy.Always
                }
              }}
            >
              <SortableContext items={sortedTaskIds} strategy={verticalListSortingStrategy}>
                {sortedFilteredTasks.map((task) => {
                  const listName = getListName(task);
                  
                  return (
                    <SortableTaskItem
                      key={`task-${task.id}`}
                      task={task}
                      toggleMenu={toggleMenu}
                      openMenuId={openMenuId}
                      toggleListMenu={toggleListMenu}
                      openListId={openListId}
                      handleToggleTask={handleToggleTask}
                      handleDeleteTask={handleDeleteTask}
                      handleUpdateTitle={handleUpdateTitle}
                      availableLists={availableLists}
                      handleUpdateTaskListId={handleUpdateTaskListId}
                      listName={listName}
                      handleUpdateTaskDeadline={handleUpdateTaskDeadline}
                      handleUpdateTaskPriority={handleUpdateTaskPriority}
                      updateTaskInState={updateTaskInState}
                      handleAddSubtask={handleAddSubtask}
                      subtasks={subtasks && subtasks[task.id]}
                      loadSubtasks={loadSubtasks}
                      handleToggleSubtask={handleToggleSubtask}
                      isAnyItemDragging={isAnyItemDragging || isAnyItemMoving}
                      forceUpdateTrigger={forceUpdateTrigger}
                      registerDragHandleRef={(ref: any) => {
                        if (ref) {
                          dragHandleRefs.current.set(task.id, ref);
                        } else {
                          dragHandleRefs.current.delete(task.id);
                        }
                      }}
                    />
                  );
                })}
              </SortableContext>

              <DragOverlay dropAnimation={null} adjustScale={false} zIndex={1000}>
                {activeId
                  ? (() => {
                      const activeTask = tasks.find((t) => t.id === activeId);
                      const activeList = availableLists.find(
                        (l) => l.id === activeTask?.listId
                      );
                      if (!activeTask) return null;

                      return (
                        <div className="flex items-start justify-between p-4 bg-white border-2 border-gray-400 rounded-[15px] mb-2 shadow-lg opacity-90 pointer-events-none w-full max-w-[98%]">
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={activeTask.completed}
                                readOnly
                                className="w-5 h-5 text-black border-gray-300 rounded-full focus:ring-black"
                              />
                              <span className="text-sm">{activeTask.title}</span>
                            </div>

                            <div className="mt-2 text-sm text-gray-300">
                              {activeTask.fromName || "Me"} &nbsp;&nbsp;{" "}
                              {activeList?.title || "No list"}
                              {activeTask.deadline && <> &nbsp;&nbsp; {activeTask.deadline}</>}
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  : null}
              </DragOverlay>
            </DndContext>
          </div>
        </div>
      </div>
    </section>
  );
}

export default React.memo(TaskList);
