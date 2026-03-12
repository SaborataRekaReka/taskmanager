import React, { useEffect, useRef } from 'react';
import { FullTask } from '../../types/Task';

interface TaskDetailsPopupProps {
  task: FullTask;
  onClose: () => void;
  isProcessingNavigation?: boolean;
}

const TaskDetailsPopup: React.FC<TaskDetailsPopupProps> = ({ 
  task, 
  onClose,
  isProcessingNavigation = false 
}) => {
  const popupRef = useRef<HTMLDivElement>(null);
  
  // Используем useEffect для логирования жизненного цикла попапа
  useEffect(() => {
    console.log("TaskDetailsPopup: Попап отрендерен для задачи", task.id);
    
    return () => {
      console.log("TaskDetailsPopup: Попап закрыт для задачи", task.id);
    };
  }, [task.id]);

  // Предотвращаем закрытие при нажатии Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={onClose}
      ref={popupRef}
    >
      <div 
        className="bg-white p-6 rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => {
          e.stopPropagation(); // Prevent clicks inside popup from closing it
          console.log("TaskDetailsPopup: Клик внутри попапа");
        }}
      >
        {/* Добавляем индикатор перенаправления для отладки */}
        {isProcessingNavigation && (
          <div className="absolute top-0 left-0 right-0 bg-yellow-400 text-xs text-center p-1">
            Перенаправление...
          </div>
        )}

        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">{task.title}</h2>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              console.log("TaskDetailsPopup: Нажата кнопка закрытия");
              onClose();
            }}
            className="text-gray-500 hover:text-gray-700"
          >
            Close
          </button>
        </div>
        
        {task.description && (
          <div className="mb-4">
            <h3 className="text-sm font-medium text-gray-700 mb-1">Description</h3>
            <p className="text-gray-600">{task.description}</p>
          </div>
        )}
        
        {task.deadline && (
          <div className="mb-4">
            <h3 className="text-sm font-medium text-gray-700 mb-1">Deadline</h3>
            <p className="text-gray-600">{new Date(task.deadline).toLocaleDateString()}</p>
          </div>
        )}
        
        <div className="mb-4">
          <h3 className="text-sm font-medium text-gray-700 mb-1">Priority</h3>
          <p className="text-gray-600">
            {task.priority === 3 ? 'High' : task.priority === 2 ? 'Medium' : 'Low'}
          </p>
        </div>
        
        <div className="mb-4">
          <h3 className="text-sm font-medium text-gray-700 mb-1">Status</h3>
          <p className="text-gray-600">{task.completed ? 'Completed' : 'In Progress'}</p>
        </div>
      </div>
    </div>
  );
};

export default TaskDetailsPopup;
