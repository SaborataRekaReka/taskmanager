import React, { useState, useEffect, useRef } from "react";
import { FullTask } from "../../types/Task";
import { List } from "../../types/List";
import Calendar from "../Calendar";
import TaskMenuButton from "./TaskMenuButton";
import EditableTitle from "./EditableTitle";
import TaskMetadata from "./TaskMetadata";
import PriorityMenu from "./PriorityMenu";
import ListMenu from "./ListMenu";
import TaskMenu from "./TaskMenu";
import TaskDetailsPopup from "./TaskDetailsPopup";
import SubtaskList from "./subtask/SubtaskList";
import { safeTrim } from "../../utils/dateUtils";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { useGlobalDragState } from "./TaskList";
import TaskDragHandle from "./TaskDragHandle";

// Add this at the top of the file
declare global {
  interface Window {
    checkboxDraggingActive?: boolean;
  }
}

// Встроенный компонент иконки перетаскивания
const DragHandleIcon = () => (
  <svg 
    width="16" 
    height="16" 
    viewBox="0 0 16 16" 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
    className="text-gray-300"
  >
    <circle cx="4" cy="4" r="1.5" fill="currentColor"/>
    <circle cx="4" cy="8" r="1.5" fill="currentColor"/>
    <circle cx="4" cy="12" r="1.5" fill="currentColor"/>
    <circle cx="12" cy="4" r="1.5" fill="currentColor"/>
    <circle cx="12" cy="8" r="1.5" fill="currentColor"/>
    <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
  </svg>
);

type SortableTaskItemProps = {
  task: FullTask;
  toggleMenu: (id: string | null) => void;
  toggleListMenu: (id: string | null) => void;
  handleToggleTask: (id: string, completed: boolean) => void;
  handleDeleteTask: (id: string) => void;
  openMenuId: string | null;
  openListId: string | null;
  handleUpdateTitle: (id: string, newTitle: string) => Promise<void> | void;
  availableLists: List[];
  handleUpdateTaskListId: (taskId: string, newListId: string) => void;
  listName: string;
  handleUpdateTaskDeadline?: (taskId: string, newDeadline: string | null) => void;
  handleUpdateTaskPriority?: (taskId: string, newPriority: number | null) => void;
  updateTaskInState: (taskId: string, updatedFields: Partial<FullTask>) => void; 
  handleAddSubtask?: (parentTaskId: string, title: string) => Promise<any>;
  subtasks?: FullTask[];
  loadSubtasks?: (taskId: string) => Promise<FullTask[]>;
  handleToggleSubtask?: (
    subtaskId: string,
    parentTaskId: string,
    completed: boolean
  ) => Promise<void>;
  isSubtask?: boolean;
  indentLevel?: number;
  isAnyItemDragging?: boolean; // Новый проп для отслеживания глобального перетаскивания
  forceUpdateTrigger?: number; // Добавляем проп для вызова обновления позиции
  registerDragHandleRef?: (ref: any) => void; // Функция для регистрации рефа
};

const SortableTaskItem = React.memo(function SortableTaskItemComponent({
  task,
  toggleMenu,
  toggleListMenu,
  handleToggleTask,
  handleDeleteTask,
  openMenuId,
  openListId,
  handleUpdateTitle,
  availableLists,
  handleUpdateTaskListId,
  listName,
  handleUpdateTaskDeadline,
  handleUpdateTaskPriority,
  updateTaskInState,
  handleAddSubtask,
  subtasks,
  loadSubtasks,
  handleToggleSubtask,
  isSubtask = false, // This prop indicates if the task is a subtask
  indentLevel = 0,
  isAnyItemDragging = false, // Значение по умолчанию
  forceUpdateTrigger,
  registerDragHandleRef,
}: SortableTaskItemProps) {
  
  // Используем для локального кеширования useRef вместо useState для сохранения между рендерами
  const cachedListNameRef = useRef<string>(listName !== "Loading..." ? listName : "");

  // Обновляем кеш при получении валидного значения с улучшенной логикой
  useEffect(() => {
    // Всегда сохраняем последнее валидное значение, даже если это Loading...
    if (listName && listName !== "No list" && listName !== "Loading..." && task.listId) {
      console.log(`Caching list name for task ${task.id}: ${listName}`);
      cachedListNameRef.current = listName;
    }
  }, [listName, task.id, task.listId]);

  // Меняем логику выбора отображаемого имени - никогда не показываем Loading...
  const displayListName = (() => {
    // Use cached name if available
    if (cachedListNameRef.current && cachedListNameRef.current !== "Loading...") {
      return cachedListNameRef.current;
    }
    
    // Otherwise use incoming name unless it's "Loading..."
    if (listName && listName !== "Loading...") {
      return listName;
    }
    
    // Last resort fallbacks
    if (task.listId) {
      return `List #${task.listId}`;  // Show list ID as placeholder
    }
    
    return "No list";  // If no list ID at all
  })();

  // === Локальная копия задачи, Popup и т.д. ===
  const [localTask, setLocalTask] = useState({ ...task });
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const preventPopupRef = useRef<boolean>(false);
  
  // === Логика сабтасков - два независимых состояния ===
  const [areSubtasksExpanded, setAreSubtasksExpanded] = useState(false);
  const [isAddingSubtask, setIsAddingSubtask] = useState(false);
  const [loadedSubtasks, setLoadedSubtasks] = useState<FullTask[]>([]);
  const [isLoadingSubtasks, setIsLoadingSubtasks] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  
  // Добавляем локальный счетчик подзадач для актуализации UI без перезагрузки
  const [localSubtasksCount, setLocalSubtasksCount] = useState(task._count?.subTasks || 0);
  
  // Синхронизируем локальный счетчик с внешними данными при первой загрузке
  useEffect(() => {
    setLocalSubtasksCount(task._count?.subTasks || 0);
  }, [task._count?.subTasks]);
  
  // Обновляем локальный счетчик при изменении количества загруженных подзадач
  useEffect(() => {
    if (loadedSubtasks.length > 0) {
      setLocalSubtasksCount(loadedSubtasks.length);
    }
  }, [loadedSubtasks.length]);

  useEffect(() => {
    setLocalTask(task);
  }, [task]);

  // === Меню и календарь (позиции и флаги) ===
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarPosition, setCalendarPosition] = useState({ x: 0, y: 0 });

  const [isListMenuOpen, setIsListMenuOpen] = useState(false);
  const [isPriorityMenuOpen, setIsPriorityMenuOpen] = useState(false);
  
  // Add refs for menus
  const listMenuRef = useRef<HTMLDivElement | null>(null);
  const priorityMenuRef = useRef<HTMLDivElement | null>(null);
  // Add refs to track menu closing state
  const justClosedListMenu = useRef<boolean>(false);
  const justClosedPriorityMenu = useRef<boolean>(false);

  const [listMenuPosition, setListMenuPosition] = useState({ x: 0, y: 0 });  
  const [priorityMenuPosition, setPriorityMenuPosition] = useState({ x: 0, y: 0 });
  const [taskMenuPosition, setTaskMenuPosition] = useState({ x: 0, y: 0 });

  // === Обработчики изменения полей задачи ===
  const handleUpdateTaskTitle = (newTitle: string) => {
    if (task.title === newTitle) return;
    const originalTitle = task.title;

    setLocalTask((prev) => ({ ...prev, title: newTitle }));
    updateTaskInState(task.id, { title: newTitle });

    try {
      const result = handleUpdateTitle(task.id, newTitle);
      if (result instanceof Promise) {
        result.catch((error) => {
          console.error("Ошибка при обновлении заголовка", error);
          // Откат
          setLocalTask((prev) => ({ ...prev, title: originalTitle }));
          updateTaskInState(task.id, { title: originalTitle });
        });
      }
    } catch (error) {
      console.error("Ошибка при обновлении заголовка", error);
      // Откат
      setLocalTask((prev) => ({ ...prev, title: originalTitle }));
      updateTaskInState(task.id, { title: originalTitle });
    }
  };

  const handleListSelect = async (taskId: string, listId: string) => {
    try {
      await handleUpdateTaskListId(taskId, listId);
      toggleListMenu(null);
    } catch (error) {
      console.error("Ошибка при обновлении списка", error);
      alert("Не удалось сменить список");
    }
  };

  const handlePrioritySelect = (taskId: string, priority: number | null) => {
    if (handleUpdateTaskPriority) {
      setLocalTask((prev) => ({ ...prev, priority }));
      updateTaskInState(taskId, { priority });
      setIsPriorityMenuOpen(false);
      handleUpdateTaskPriority(taskId, priority);

      // Флаг для предотвращения случайного открытия попапа
      preventPopupRef.current = true;
      setTimeout(() => {
        preventPopupRef.current = false;
      }, 300);
    }
  };

  const handleDateSelect = (dateString: string | null) => {
    if (handleUpdateTaskDeadline) {
      setLocalTask((prev) => ({ ...prev, deadline: dateString }));
      updateTaskInState(task.id, { deadline: dateString });
      setIsCalendarOpen(false);
      handleUpdateTaskDeadline(task.id, dateString);
    }
  };

  // === Клики по меню и кнопкам ===
  const handleDeleteMenuClick = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const newOpenMenuId = openMenuId === task.id ? null : task.id;
    toggleMenu(newOpenMenuId);

    if (newOpenMenuId && e?.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect();
      const menuWidth = 150;
      let leftPos = rect.left;
      const topPos = rect.bottom + 5;

      if (leftPos + menuWidth > window.innerWidth) {
        leftPos = window.innerWidth - menuWidth - 10;
      }
      setTaskMenuPosition({ x: leftPos, y: topPos });
    }
  };

  const handleDeleteButtonClick = () => {
    handleDeleteTask(task.id);
    toggleMenu(null);
  };

  const handleDeadlineClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const menuWidth = 200;
    let leftPos = rect.left;
    const topPos = rect.bottom + 5;

    if (leftPos + menuWidth > window.innerWidth) {
      leftPos = window.innerWidth - menuWidth - 10;
    }
    setCalendarPosition({ x: leftPos, y: topPos });
    setIsCalendarOpen(true);
  };

  const handleListMenuClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    
    console.log("ListMenu click detected"); // Для отладки
    
    // Проверяем текущее состояние
    const newIsOpen = !isListMenuOpen;
    
    // Устанавливаем локальное состояние
    setIsListMenuOpen(newIsOpen);
    
    // ВАЖНО: Обновляем внешнее состояние
    toggleListMenu(newIsOpen ? task.id : null);
    
    // Рассчитываем позицию только если открываем меню
    if (newIsOpen) {
      const rect = e.currentTarget.getBoundingClientRect();
      const menuWidth = 150;
      let leftPos = rect.left;
      const topPos = rect.bottom + 5;

      if (leftPos + menuWidth > window.innerWidth) {
        leftPos = window.innerWidth - menuWidth - 10;
      }
      setListMenuPosition({ x: leftPos, y: topPos });
    }
  };

  const handlePriorityMenuClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    
    // Проверяем текущее состояние
    const newIsOpen = !isPriorityMenuOpen;
    
    // Устанавливаем новое состояние
    setIsPriorityMenuOpen(newIsOpen);
    
    // Рассчитываем позицию только если открываем меню
    if (newIsOpen) {
      const rect = e.currentTarget.getBoundingClientRect();
      const menuWidth = 150;
      let leftPos = rect.left;
      const topPos = rect.bottom + 5;

      if (leftPos + menuWidth > window.innerWidth) {
        leftPos = window.innerWidth - menuWidth - 10;
      }
      setPriorityMenuPosition({ x: leftPos, y: topPos });
    }
  };

  // === Чекбокс ===
  const handleToggleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const completed = e.target.checked;
    setLocalTask((prev) => ({ ...prev, completed }));
    updateTaskInState(task.id, { completed });
    handleToggleTask(task.id, completed);
  };

  // Modify this function to update the UI immediately for subtask toggle
  const handleSubtaskToggle = (subtaskId: string, completed: boolean) => {
    // First, update UI immediately
    setLoadedSubtasks(prevSubtasks => 
      prevSubtasks.map(subtask => 
        subtask.id === subtaskId ? { ...subtask, completed } : subtask
      )
    );
    
    // Then call the API
    handleToggleTask(subtaskId, completed);
  };

  // Add this function to handle subtask title updates properly
  const handleSubtaskTitleUpdate = (subtaskId: string, newTitle: string) => {
    // First, update UI immediately
    setLoadedSubtasks(prevSubtasks => 
      prevSubtasks.map(subtask => 
        subtask.id === subtaskId ? { ...subtask, title: newTitle } : subtask
      )
    );
    
    // Then call the API
    handleUpdateTitle(subtaskId, newTitle);
  };

  // Обработчик клика по счётчику в TaskMetadata:
  const handleToggleSubtasks = async () => {
    // Set animating state to true when toggling
    setIsAnimating(true);
    
    // Если уже раскрыто — сворачиваем
    if (areSubtasksExpanded) {
      setAreSubtasksExpanded(false);
      return;
    }
    
    // Если свернуто:
    // (1) Если уже есть загруженные подзадачи, просто раскрываем:
    if (loadedSubtasks.length > 0) {
      setAreSubtasksExpanded(true);
      return;
    }
    
    // (2) Если нет — подгружаем (если loadSubtasks есть):
    if (loadSubtasks) {
      setIsLoadingSubtasks(true);
      try {
        const tasks = await loadSubtasks(task.id);
        setLoadedSubtasks(tasks);
      } catch (err) {
        console.error("Ошибка загрузки подзадач:", err);
      } finally {
        setIsLoadingSubtasks(false);
      }
      setAreSubtasksExpanded(true);
    }
  };

  // Обработчик клика на плюс:
  const handleAddSubtaskClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Показываем только поле ввода, не раскрывая весь список
    setIsAddingSubtask(true);
  };

  // Reset animation state when expansion is complete
  useEffect(() => {
    if (isAnimating) {
      const timer = setTimeout(() => setIsAnimating(false), 300); // Match this with CSS transition duration
      return () => clearTimeout(timer);
    }
  }, [isAnimating]);

  // Функция для увеличения счетчика подзадач
  const incrementSubtasksCount = () => {
    setLocalSubtasksCount(prevCount => prevCount + 1);
  };

  // Функция для уменьшения счетчика подзадач
  const decrementSubtasksCount = () => {
    setLocalSubtasksCount(prevCount => Math.max(0, prevCount - 1));
  };

  const subtasksCount = localSubtasksCount;

  // В функциональном компоненте добавим новые варианты анимации
  const subtasksContainerVariants = {
    hidden: { 
      opacity: 0,
      height: 0,
      transition: {
        height: { duration: 0.3, ease: [0.04, 0.62, 0.23, 0.98] },
        opacity: { duration: 0.25 }
      }
    },
    visible: { 
      opacity: 1,
      height: "auto",
      transition: {
        height: { duration: 0.3, ease: [0.04, 0.62, 0.23, 0.98] },
        opacity: { duration: 0.25, delay: 0.1 }
      }
    }
  };

  // Упрощаем управление видимостью иконки перетаскивания - всегда true для неподзадач
  const shouldShowDragHandle = !isSubtask && !areSubtasksExpanded && !window.checkboxDraggingActive;

  // Используем глобальное состояние перетаскивания
  const isGlobalDragging = useGlobalDragState();
  
  // Реф для портала
  const dragHandleRef = useRef<any>(null);
  
  // Регистрируем реф
  useEffect(() => {
    if (registerDragHandleRef) {
      registerDragHandleRef(dragHandleRef.current);
    }
    return () => {
      if (registerDragHandleRef) {
        registerDragHandleRef(null);
      }
    };
  }, [registerDragHandleRef]);
  
  // Триггер для обновления позиции иконки
  useEffect(() => {
    if (dragHandleRef.current) {
      dragHandleRef.current.updatePosition();
    }
  }, [forceUpdateTrigger]);

  // Добавим лог для отслеживания состояния подзадач при рендере
  console.log("📋 SortableTaskItem render:", { 
    taskId: task.id,
    subtasksExpanded: areSubtasksExpanded, 
    subtasksCount,
    loadedSubtasksLength: loadedSubtasks.length,
    isAddingSubtask,
    isLoadingSubtasks
  });

  // === РЕНДЕР ===
  return (
    <>
      {/* Используем TaskDragHandle и передаем все необходимые классы и стили */}
      <TaskDragHandle
        id={task.id}
        disabled={isSubtask || areSubtasksExpanded}
        registerDragHandleRef={registerDragHandleRef}
        forceUpdateTrigger={forceUpdateTrigger}
        className="group flex flex-col bg-white rounded-[15px] mb-4 relative overflow-visible
                   after:content-[''] after:absolute after:top-0 after:bottom-0 after:-left-28 after:w-28 after:bg-transparent after:pointer-events-auto"
        style={{ 
          marginLeft: `${indentLevel * 16}px`, 
          cursor: isSubtask || areSubtasksExpanded ? "default" : "pointer"
        }}
      >
        <div
          id={`task-${task.id}`} 
          onClick={(e) => {
            if (window.checkboxDraggingActive) {
              e.stopPropagation();
              window.checkboxDraggingActive = false;
              return;
            }
            if (!preventPopupRef.current && !isAddingSubtask) {
              setIsPopupOpen(true);
            }
          }}
        >
          {/* Содержимое карточки задачи */}
          <div className="flex items-start justify-between p-4">
            <div className="flex-1 flex">
              {/* Чекбокс слева - увеличен до 20px */}
              <div className="mr-3 pt-[2px]">
                <input
                  type="checkbox"
                  checked={localTask.completed}
                  onChange={handleToggleChange}
                  onClick={(e) => e.stopPropagation()}
                  className="w-[20px] h-[20px] text-black border-gray-300 rounded-full focus:ring-black checkbox-custom"
                  style={{
                    appearance: "none",
                    WebkitAppearance: "none",
                    MozAppearance: "none",
                    backgroundColor: localTask.completed ? "black" : "white",
                    borderRadius: "9999px",
                    border: "1px solid #D1D5DB",
                    backgroundImage: localTask.completed
                      ? "url(\"data:image/svg+xml,%3csvg viewBox='0 0 16 16' fill='white' xmlns='http://www.w3.org/2000/svg'%3e%3cpath d='M12.207 4.793a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0l-2-2a1 1 0 011.414-1.414L6.5 9.086l4.293-4.293a1 1 0 011.414 0z'/%3e%3c/svg%3e\")"
                      : "none",
                    backgroundPosition: "center",
                    backgroundRepeat: "no-repeat",
                  }}
                />
              </div>

              {/* Заголовок и метаданные */}
              <div className="flex-1">
                {/* EditableTitle */}
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableTitle
                    title={task.title}
                    onUpdate={handleUpdateTaskTitle}
                    className="text-sm"
                  />
                </div>

                {/* Метаданные (лист, дедлайн и т.д.) - показываем только для основных задач */}
                {!isSubtask && (
                  <TaskMetadata
                    fromName={safeTrim(localTask.fromName, "Me")}
                    createdDate={localTask.createdAt}
                    deadlineDate={localTask.deadline}
                    priority={localTask.priority}
                    listName={displayListName}
                    onDeadlineClick={(e) => {
                      e.stopPropagation();
                      handleDeadlineClick(e);
                    }}
                    onListMenuClick={(e) => {
                      e.stopPropagation();
                      handleListMenuClick(e);
                    }}
                    onPriorityClick={(e) => {
                      e.stopPropagation();
                      handlePriorityMenuClick(e);
                    }}
                    onAddSubtask={handleAddSubtask ? handleAddSubtaskClick : undefined}
                    subtasksCount={subtasksCount}
                    onToggleSubtasks={
                      subtasksCount > 0 ? handleToggleSubtasks : undefined
                    }
                    areSubtasksExpanded={areSubtasksExpanded}
                    // Добавляем новые пропсы для отслеживания открытия меню
                    isListMenuOpen={isListMenuOpen}
                    isCalendarOpen={isCalendarOpen}
                    isPriorityMenuOpen={isPriorityMenuOpen}
                  />
                )}
              </div>
            </div>

            {/* Кнопка "..." (TaskMenuButton) */}
            <div onClick={(e) => e.stopPropagation()}>
              <TaskMenuButton
                isOpen={openMenuId === task.id}
                onToggle={handleDeleteMenuClick}
                onDelete={handleDeleteButtonClick}
              />
            </div>
          </div>

          {/* Floating add subtask button - appears on hover with animation */}
          {!isSubtask && !areSubtasksExpanded && (
            <div 
              className="absolute -bottom-2.5 left-1/2 transform -translate-x-1/2 z-10 transition-all duration-200 
                        opacity-0 scale-90 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto"
              onClick={(e) => {
                e.stopPropagation();
                // Показываем только поле ввода, не раскрывая весь список
                handleAddSubtaskClick(e);
              }}
            >
              <div className="w-5 h-5 rounded-full bg-white flex items-center justify-center cursor-pointer  hover:bg-gray-100">
                <Image 
                  src="/plus_grey.svg" 
                  alt="Add subtask" 
                  width={8} 
                  height={8} 
                  
                />
              </div>
            </div>
          )}

          {/* === Блок со списком загруженных подзадач внутри той же карточки === */}
          {!isSubtask && (
            <AnimatePresence>
              {(areSubtasksExpanded || isAddingSubtask) && (
                <motion.div 
                  className="border-t border-gray-100 overflow-hidden"
                  initial="hidden"
                  animate="visible"
                  exit="hidden"
                  variants={subtasksContainerVariants}
                >
                  <SubtaskList
                    parentTaskId={task.id}
                    subtasks={loadedSubtasks}
                    isLoading={isLoadingSubtasks}
                    openMenuId={openMenuId}
                    toggleMenu={toggleMenu}
                    handleDeleteTask={(id) => {
                      handleDeleteTask(id);
                      // Уменьшаем счетчик при удалении подзадачи
                      decrementSubtasksCount();
                    }}
                    handleUpdateTitle={handleUpdateTitle}
                    handleToggleTask={handleToggleTask}
                    handleAddSubtask={async (parentId, title) => {
                      if (handleAddSubtask) {
                        const result = await handleAddSubtask(parentId, title);
                        // Увеличиваем счетчик после успешного добавления
                        if (result) {
                          incrementSubtasksCount();
                        }
                        return result;
                      }
                      return Promise.resolve(null);
                    }}
                    updateTaskInState={updateTaskInState}
                    
                    // Вот ключевые пропсы:
                    isExpanded={areSubtasksExpanded}
                    isAddingSubtask={isAddingSubtask}
                    
                    // Добавляем обработчик onExpandChange для синхронизации состояний
                    onExpandChange={async (expanded) => {
                      console.log("📌 SortableTaskItem - onExpandChange called:", { 
                        expanded,
                        hasLoadedSubtasks: loadedSubtasks.length > 0,
                        subtasksCount
                      });
                      
                      setAreSubtasksExpanded(expanded);
                      
                      // Если раскрываем список, подзадачи не загружены и есть функция загрузки
                      if (expanded && loadedSubtasks.length === 0 && subtasksCount > 0 && loadSubtasks) {
                        console.log("📌 SortableTaskItem - loading subtasks on expand");
                        setIsLoadingSubtasks(true);
                        try {
                          const tasks = await loadSubtasks(task.id);
                          setLoadedSubtasks(tasks);
                        } catch (err) {
                          console.error("Ошибка загрузки подзадач при раскрытии:", err);
                        } finally {
                          setIsLoadingSubtasks(false);
                        }
                      }
                    }}
                    
                    onCancel={() => {
                      // Когда отменяем добавление:
                      setIsAddingSubtask(false);
                      // Если сабтасков так и нет, сворачиваем
                      if (loadedSubtasks.length === 0) {
                        setAreSubtasksExpanded(false);
                      }
                    }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </TaskDragHandle>

      {/* Меню удаления задачи (TaskMenu) */}
      {openMenuId === task.id && (
        <TaskMenu 
          isOpen={true}
          onClose={() => toggleMenu(null)}
          position={taskMenuPosition}
          onDelete={handleDeleteButtonClick}
        />
      )}

      {/* Priority Menu */}
      {isPriorityMenuOpen && (
        <PriorityMenu 
          isOpen={true}
          onClose={() => setIsPriorityMenuOpen(false)}
          position={priorityMenuPosition}
          taskId={task.id}
          currentPriority={localTask.priority}
          onSelect={handlePrioritySelect}
        />
      )}

      {/* List Menu */}
      {isListMenuOpen && (
        <ListMenu
          isOpen={true}
          onClose={() => setIsListMenuOpen(false)}
          position={listMenuPosition}
          taskId={task.id}
          lists={availableLists}
          currentListId={localTask.listId}
          onSelect={handleListSelect}
        />
      )}

      {/* Календарь */}
      <Calendar
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
        onSelect={handleDateSelect}
        selectedDate={task.deadline || null}
        position={calendarPosition}
      />

      {/* Popup с деталями задачи */}
      {isPopupOpen && (
        <TaskDetailsPopup
          task={task}
          onClose={() => setIsPopupOpen(false)}
        />
      )}
    </>
  );
},
(prev, next) => {
  // Оптимизация ререндеров
  if (prev.task.id !== next.task.id) return false;
  if (prev.task.title !== next.task.title) return false;
  if (prev.task.completed !== next.task.completed) return false;
  if (prev.openMenuId !== next.openMenuId) return false;
  if (prev.openListId !== next.openListId) return false;

  return true;
});

export default SortableTaskItem;
