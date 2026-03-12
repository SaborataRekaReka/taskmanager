"use client";

import React, { createContext, useState, useContext, ReactNode, useEffect, useRef } from 'react';
import { FullTask } from '../types/Task';
import TaskDetailsPopup from '../components/task/TaskDetailsPopup';

// Тип для контекста
interface TaskPopupContextType {
  openTaskDetails: (task: FullTask) => void;
  closeTaskDetails: () => void;
  currentTask: FullTask | null;
  isProcessingNavigation: boolean;
  isPopupOpen: boolean;
}

// Создаем контекст с дефолтными значениями
const TaskPopupContext = createContext<TaskPopupContextType>({
  openTaskDetails: () => {},
  closeTaskDetails: () => {},
  currentTask: null,
  isProcessingNavigation: false,
  isPopupOpen: false
});

// Hook для доступа к контексту
export const useTaskPopup = () => useContext(TaskPopupContext);

// Props для провайдера
interface TaskPopupProviderProps {
  children: ReactNode;
}

// Компонент-провайдер
export const TaskPopupProvider: React.FC<TaskPopupProviderProps> = ({ children }) => {
  const [currentTask, setCurrentTask] = useState<FullTask | null>(null);
  const [isProcessingNavigation, setIsProcessingNavigation] = useState(false);
  const popupVisibleRef = useRef<boolean>(false);

  // Определяем, открыт ли попап
  const isPopupOpen = currentTask !== null;

  // Логирование изменений для отладки
  useEffect(() => {
    if (currentTask) {
      console.log("TaskPopup: Задача установлена", currentTask.id);
      popupVisibleRef.current = true;
    } else if (popupVisibleRef.current) {
      console.log("TaskPopup: Задача очищена");
      popupVisibleRef.current = false;
    }
  }, [currentTask]);

  // Предотвращаем потерю состояния при навигации
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isPopupOpen) {
        // Для современных браузеров
        e.preventDefault();
        // Для старых браузеров
        e.returnValue = '';
      }
    };

    // Блокируем закрытие окна/вкладки при открытом попапе
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isPopupOpen]);

  // Метод для открытия попапа с деталями задачи
  const openTaskDetails = (task: FullTask) => {
    console.log("TaskPopup: Открытие попапа для задачи", task.id);
    setCurrentTask(task);
  };

  // Метод для закрытия попапа
  const closeTaskDetails = () => {
    console.log("TaskPopup: Закрытие попапа");
    setCurrentTask(null);
  };

  return (
    <TaskPopupContext.Provider value={{ 
      openTaskDetails, 
      closeTaskDetails, 
      currentTask,
      isProcessingNavigation,
      isPopupOpen
    }}>
      {children}
      {currentTask && (
        <TaskDetailsPopup
          task={currentTask}
          onClose={closeTaskDetails}
          isProcessingNavigation={isProcessingNavigation}
        />
      )}
    </TaskPopupContext.Provider>
  );
};

export default TaskPopupProvider;
