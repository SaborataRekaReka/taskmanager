import React, { useState, useRef, useEffect } from "react";
import { FullTask } from "../../../types/Task";
import TaskMenuButton from "../TaskMenuButton";
import EditableTitle from "../EditableTitle";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image"; // Добавляем импорт Image

// Импортируем необходимые компоненты из dnd-kit
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  MeasuringStrategy // Добавляем импорт MeasuringStrategy
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers"; // Добавляем модификатор для ограничения по вертикали
import SortableSubtaskItem from "./SortableSubtaskItem"; // Будем создавать этот файл на следующем шаге

interface SubtaskListProps {
  parentTaskId: string;
  subtasks: FullTask[];
  isLoading: boolean;
  openMenuId: string | null;
  toggleMenu: (id: string | null) => void;
  handleDeleteTask: (id: string) => void;
  handleUpdateTitle: (id: string, title: string) => void | Promise<void>;
  handleToggleTask: (id: string, completed: boolean) => void;
  handleAddSubtask: (parentTaskId: string, title: string) => Promise<any>;
  updateTaskInState: (taskId: string, updatedFields: Partial<FullTask>) => void;
  isAddingSubtask?: boolean; // Make this prop optional
  onCancel?: () => void; // Add a new callback prop for cancellation
  // Новый проп для обработки перетаскивания подзадач
  handleUpdateSubtasksOrder?: (
    parentId: string,
    subtasksOrder: { id: string; order: number }[]
  ) => Promise<void>;
  // Добавляем новый проп для управления отображением списка подзадач
  isExpanded?: boolean;
  onExpandChange?: (expanded: boolean) => void;
}

const SubtaskList: React.FC<SubtaskListProps> = ({
  parentTaskId,
  subtasks,
  isLoading,
  openMenuId,
  toggleMenu,
  handleDeleteTask,
  handleUpdateTitle,
  handleToggleTask,
  handleAddSubtask,
  updateTaskInState,
  isAddingSubtask: externalIsAddingSubtask = false,
  onCancel,
  handleUpdateSubtasksOrder,
  // Важно: используем внешний проп для управления видимостью
  isExpanded,
  onExpandChange
}) => {
  // ------------------ DRAG FEATURE (CHECK/UNCHECK) ------------------
  // Храним, происходит ли «протягивание» (isDragging) и в какую сторону (check или uncheck)
  const [isDragging, setIsDragging] = useState(false);
  const [dragMode, setDragMode] = useState<"check" | "uncheck" | null>(null);
  // Добавляем состояние для отслеживания начальной позиции для определения, был ли это клик или перетаскивание
  const startPositionRef = useRef<{ x: number, y: number } | null>(null);
  const mouseIsDownRef = useRef<boolean>(false);
  
  // Добавляем внутреннее состояние для управления развернутым/свернутым состоянием
  const [internalIsExpanded, setInternalIsExpanded] = useState(isExpanded ?? false);
  
  // Добавляем состояние для отслеживания загрузки подзадач
  const [isLoadingSubtasks, setIsLoadingSubtasks] = useState(false);
  
  // Синхронизируем внутреннее состояние с внешним, когда оно изменяется
  useEffect(() => {
    console.log("📌 SubtaskList - isExpanded prop changed:", { isExpanded, internalIsExpanded });
    if (isExpanded !== undefined) {
      setInternalIsExpanded(isExpanded);
    }
  }, [isExpanded]);
  
  // Функция для получения эффективного состояния развернутости
  const getEffectiveExpanded = (): boolean => {
    const effectiveValue = isExpanded !== undefined ? isExpanded : internalIsExpanded;
    console.log("📌 getEffectiveExpanded called:", { 
      isExpanded, 
      internalIsExpanded, 
      effectiveValue,
      subtasksLength: subtasks.length
    });
    return effectiveValue;
  };
  
  // Функция для обновления состояния развернутости
  const handleExpandChange = (newExpandedState: boolean) => {
    // Всегда обновляем внутреннее состояние
    setInternalIsExpanded(newExpandedState);
    
    // Если есть внешний обработчик, уведомляем родительский компонент
    if (onExpandChange) {
      onExpandChange(newExpandedState);
    }
  };

  useEffect(() => {
    // Когда пользователь отпускает кнопку мыши в любом месте, завершаем «протягивание»
    const handleGlobalMouseUp = () => {
      mouseIsDownRef.current = false;
      setIsDragging(false);
      setDragMode(null);
      window.checkboxDraggingActive = false;
    };
    
    // Добавляем проверку статуса мыши глобально
    const handleGlobalMouseMove = (e: MouseEvent) => {
      // Если кнопка мыши не зажата, сбрасываем состояние перетаскивания
      if (e.buttons === 0 && isDragging) {
        mouseIsDownRef.current = false;
        setIsDragging(false);
        setDragMode(null);
        window.checkboxDraggingActive = false;
      }
    };
    
    window.addEventListener("mouseup", handleGlobalMouseUp);
    window.addEventListener("mousemove", handleGlobalMouseMove);
    
    return () => {
      window.removeEventListener("mouseup", handleGlobalMouseUp);
      window.removeEventListener("mousemove", handleGlobalMouseMove);
    };
  }, [isDragging]);

  // Управление локальным/внешним состоянием добавления задач
  const [internalIsAddingSubtask, setInternalIsAddingSubtask] = useState(externalIsAddingSubtask);

  useEffect(() => {
    if (externalIsAddingSubtask) {
      setInternalIsAddingSubtask(true);
    }
  }, [externalIsAddingSubtask]);

  const isAddingSubtask = internalIsAddingSubtask || externalIsAddingSubtask;

  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const subtaskInputRef = useRef<HTMLInputElement>(null);
  const [loadedSubtasks, setLoadedSubtasks] = useState<FullTask[]>(subtasks);

  // Инициализируем состояние активного перетаскиваемого элемента
  const [activeId, setActiveId] = useState<string | null>(null);

  // Настраиваем сенсоры для dnd-kit
  const sensors = useSensors(
    useSensor(PointerSensor, {
      // Требуем минимального перемещения для начала перетаскивания
      activationConstraint: { distance: 5 }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    setLoadedSubtasks(subtasks);
  }, [subtasks]);

  useEffect(() => {
    if (isAddingSubtask && subtaskInputRef.current) {
      subtaskInputRef.current.focus();
    }
  }, [isAddingSubtask]);

  // Оптимистичное переключение чекбокса
  const handleSubtaskToggle = (subtaskId: string, completed: boolean) => {
    console.log("Toggling subtask:", subtaskId, "to", completed);
    setLoadedSubtasks((prevSubtasks) =>
      prevSubtasks.map((subtask) =>
        subtask.id === subtaskId ? { ...subtask, completed } : subtask
      )
    );
    handleToggleTask(subtaskId, completed);
  };

  // Изменение названия подзадачи
  const handleSubtaskTitleUpdate = (subtaskId: string, newTitle: string) => {
    setLoadedSubtasks((prevSubtasks) =>
      prevSubtasks.map((subtask) =>
        subtask.id === subtaskId ? { ...subtask, title: newTitle } : subtask
      )
    );
    handleUpdateTitle(subtaskId, newTitle);
  };

  // Сохранение новой подзадачи
  const saveNewSubtask = async () => {
    if (newSubtaskTitle.trim()) {
      try {
        const tempSubtask: FullTask = {
          id: `temp-${Date.now()}`,
          title: newSubtaskTitle.trim(),
          completed: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          order: 0,
          userId: 0,
          listId: loadedSubtasks[0]?.listId || null,
          parentId: Number(parentTaskId),
          subTasks: [],
          _count: { subTasks: 0 },
        };

        // Добавляем «временную» подзадачу в список
        setLoadedSubtasks((prev) => [...prev, tempSubtask]);

        // Вызываем handleAddSubtask
        const response = await handleAddSubtask(parentTaskId, newSubtaskTitle.trim());
        if (response) {
          // Заменяем временную подзадачу на реальную из ответа
          setLoadedSubtasks((prev) =>
            prev.map((st) => (st.id === tempSubtask.id ? response : st))
          );

          // ГАРАНТИРОВАННО раскрываем список, если он был свернут
          if (!getEffectiveExpanded()) {
            console.log("📌 SubtaskList: expanding after adding new subtask");
            // Локально ставим internalIsExpanded = true
            setInternalIsExpanded(true);
            // Уведомляем родителя, если есть onExpandChange
            if (onExpandChange) {
              onExpandChange(true);
            }
          }

          // Очищаем поле ввода, но не сворачиваем его — пользователь может добавлять ещё
          setNewSubtaskTitle("");
          if (subtaskInputRef.current) {
            setTimeout(() => subtaskInputRef.current?.focus(), 0);
          }
        }
      } catch (error) {
        console.error("Error creating subtask:", error);
      }
      return true;
    }

    // Если пользователь не ввёл текст
    if (!newSubtaskTitle.trim()) {
      setInternalIsAddingSubtask(false);
      if (onCancel && externalIsAddingSubtask) {
        onCancel();
      }
      return false;
    }
    return false;
  };

  const handleSubtaskKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      saveNewSubtask();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setInternalIsAddingSubtask(false);
      setNewSubtaskTitle("");
      if (onCancel && externalIsAddingSubtask) {
        onCancel();
      }
    }
  };

  const handleSubtaskBlur = () => {
    if (newSubtaskTitle.trim()) {
      saveNewSubtask();
    } else {
      setInternalIsAddingSubtask(false);
      if (onCancel && externalIsAddingSubtask) {
        onCancel();
      }
    }
  };

  // Define animation variants for subtasks
  const subtaskVariants = {
    hidden: { 
      opacity: 0,
      y: -10,
    },
    visible: (index: number) => ({ 
      opacity: 1,
      y: 0,
      transition: {
        delay: index * 0.05,
        duration: 0.3,
        ease: "easeOut"
      }
    }),
    exit: { 
      opacity: 0,
      y: -10,
      transition: { duration: 0.2 }
    }
  };

  // Улучшаем анимацию для более плавного перехода
const inputVariants = {
  hidden: { opacity: 0, height: 0, overflow: 'hidden' },
  visible: { 
    opacity: 1, 
    height: 52, // Фиксированная высота для стабильности
    overflow: 'visible',
    transition: { 
      duration: 0.15,
      ease: "easeOut" 
    }
  },
  exit: { 
    opacity: 0, 
    height: 0,
    overflow: 'hidden',
    transition: { 
      duration: 0.15,
      ease: "easeIn"
    }
  }
};

const buttonVariants = {
  hidden: { opacity: 0, height: 0, overflow: 'hidden' },
  visible: { 
    opacity: 1, 
    height: 52, // Та же фиксированная высота
    overflow: 'visible',
    transition: { 
      duration: 0.15,
      ease: "easeOut"  
    }
  },
  exit: { 
    opacity: 0, 
    height: 0,
    overflow: 'hidden',
    transition: { 
      duration: 0.15,
      ease: "easeIn"
    }
  }
};

  // Обработчик начала перетаскивания
  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  // Обработчик завершения перетаскивания
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    // Если элемент не был перенесен на другой или нет активного элемента
    if (!over || active.id === over.id) {
      setActiveId(null);
      return;
    }

    // Найти индексы для перемещения в массиве
    const oldIndex = loadedSubtasks.findIndex((task) => task.id === active.id);
    const newIndex = loadedSubtasks.findIndex((task) => task.id === over.id);

    // Проверка на валидные индексы
    if (oldIndex === -1 || newIndex === -1) {
      setActiveId(null);
      return;
    }

    // Создаем новый массив с обновленным порядком
    const updatedSubtasks = arrayMove(loadedSubtasks, oldIndex, newIndex).map(
      (subtask, index) => ({
        ...subtask,
        order: index,
      })
    );

    // Обновляем локальный массив подзадач немедленно для более отзывчивого UI
    setLoadedSubtasks(updatedSubtasks);
    
    // Сбрасываем активный ID
    setActiveId(null);

    // Отправляем данные о новом порядке на сервер, если есть обработчик
    if (handleUpdateSubtasksOrder) {
      const subtasksOrder = updatedSubtasks.map((subtask, index) => ({
        id: subtask.id,
        order: index,
      }));
      handleUpdateSubtasksOrder(parentTaskId, subtasksOrder).catch((error) => {
        console.error("Ошибка при обновлении порядка подзадач:", error);
        // В случае ошибки возвращаем исходный порядок
        setLoadedSubtasks(subtasks);
      });
    }
  };

  // Обработчик отмены перетаскивания
  const handleDragCancel = () => {
    // Просто сбрасываем активный ID
    setActiveId(null);
  };

  if (isLoading) {
    return (
      <motion.div 
        className="px-4 py-5 text-sm text-gray-500"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        Loading subtasks...
      </motion.div>
    );
  }

  // Получаем список ID подзадач для SortableContext
  const subtaskIds = loadedSubtasks.map(subtask => subtask.id);

  // Используем эффективное состояние развернутости для рендеринга
  const effectiveIsExpanded = getEffectiveExpanded();
  
  console.log("📌 SubtaskList render:", { 
    effectiveIsExpanded, 
    subtasksLength: subtasks.length,
    isLoadingSubtasks
  });

  return (
    <motion.div 
      className="subtasks-list" 
      onMouseDown={(e) => e.stopPropagation()}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <style jsx>{`
        .subtask-items-container {
          position: relative;
        }
        .subtask-item-wrapper {
          height: 52px !important;
          overflow: visible;
          position: relative;
        }
        .subtask-footer {
          height: 52px;
          box-sizing: border-box;
          position: relative;
          width: 100%;
        }
      `}</style>
      
      {/* Используем эффективное значение из локального или внешнего состояния */}
      {effectiveIsExpanded && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
          modifiers={[restrictToVerticalAxis]}
          measuring={{
            droppable: {
              strategy: MeasuringStrategy.Always
            }
          }}
        >
          <SortableContext 
            items={subtaskIds}
            strategy={verticalListSortingStrategy}
          >
            <div className="subtask-items-container">
              {loadedSubtasks.map((subtask, index) => (
                <SortableSubtaskItem
                  key={`subtask-${subtask.id}`}
                  subtask={subtask}
                  index={index}
                  onToggle={(completed) => handleSubtaskToggle(subtask.id, completed)}
                  onUpdateTitle={(title) => handleSubtaskTitleUpdate(subtask.id, title)}
                  openMenuId={openMenuId}
                  toggleMenu={toggleMenu}
                  onDelete={() => handleDeleteTask(subtask.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Неанимированное переключение с фиксированной высотой */}
      <div className="subtask-footer border-gray-100">
        {isAddingSubtask ? (
          <div className="px-4 py-4 h-full">
            <div className="flex items-center h-full">
              <div
                className="ml-0 mr-3 flex items-center justify-center"
                style={{ width: "20px" }}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  className="text-gray-400"
                  fill="currentColor"
                >
                  <path d="M6 1.5a.5.5 0 0 1 .5.5v3.5H10a.5.5 0 0 1 0 1H6.5V10a.5.5 0 0 1-1 0V6.5H2a.5.5 0 0 1 0-1h3.5V2a.5.5 0 0 1 .5-.5z" />
                </svg>
              </div>
              <input
                ref={subtaskInputRef}
                type="text"
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                onKeyDown={handleSubtaskKeyPress}
                onBlur={handleSubtaskBlur}
                placeholder="Enter subtask..."
                className="flex-1 text-sm placeholder-gray-300 font-light pr-0 py-0 pl-0 bg-transparent rounded outline-none focus:outline-none border-0 focus:ring-0"
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  saveNewSubtask();
                }}
                className="mr-2"
              >
                <svg
                  className="w-4 h-4 text-gray-400 hover:text-gray-600 transition-colors"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div 
            className="px-4 py-4 text-sm text-gray-400 cursor-pointer hover:bg-gray-50 rounded-b-[15px] h-full"
            onClick={(e) => {
              e.stopPropagation();
              // Показываем ТОЛЬКО поле ввода, НЕ раскрываем всё сразу
              setInternalIsAddingSubtask(true);
            }}
          >
            <div className="flex items-center h-full">
              <div
                className="ml-0 mr-3 flex items-center justify-center"
                style={{ width: "20px" }}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  className="text-gray-400"
                  fill="currentColor"
                >
                  <path d="M6 1.5a.5.5 0 0 1 .5.5v3.5H10a.5.5 0 0 1 0 1H6.5V10a.5.5 0 0 1-1 0V6.5H2a.5.5 0 0 1 0-1h3.5V2a.5.5 0 0 1 .5-.5z" />
                </svg>
              </div>
              <div className="flex-1">
                <span className="text-gray-300 font-light text-sm">
                  Add subtask
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default SubtaskList;
