"use client";
import React, { useMemo } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { useRouter } from "next/navigation";

interface Task {
  id: string | number;
  completed: boolean;
  priority?: number | null | undefined;  // Make priority optional with ?
  completedAt?: string;
  updatedAt?: string;
}

interface HighPriorityProgressWidgetProps {
  tasks: Task[];
  className?: string;
}

export default function HighPriorityProgressWidget({
  tasks,
  className = "",
}: HighPriorityProgressWidgetProps) {
  const router = useRouter();
  
  // Считаем нужные задачи и сегодняшний прогресс
  const { totalHigh, completedHigh, todayProgress } = useMemo(() => {
    const highPriority = tasks.filter((t) => typeof t.priority === 'number' && t.priority >= 3);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Находим задачи, которые были выполнены сегодня
    const completedToday = highPriority.filter(task => {
      if (!task.completed) return false;
      
      // Используем completedAt или updatedAt как дату завершения
      const completedDate = task.completedAt 
        ? new Date(task.completedAt) 
        : task.updatedAt 
          ? new Date(task.updatedAt) 
          : null;
      
      return completedDate && completedDate >= today;
    }).length;
    
    // Вычисляем процент от общего количества задач
    const todayProgressValue = highPriority.length > 0 
      ? Math.round((completedToday / highPriority.length) * 100) 
      : 0;
    
    return {
      totalHigh: highPriority.length,
      completedHigh: highPriority.filter((t) => t.completed).length,
      todayProgress: todayProgressValue
    };
  }, [tasks]);

  // Процент готовности
  const progress = useMemo(() => {
    if (totalHigh === 0) return 0;
    return (completedHigh / totalHigh) * 100;
  }, [totalHigh, completedHigh]);

  const handleViewImportantTasks = () => {
    router.push("/tasks/important");
  };

  return (
    <div className={`bg-white rounded-xl shadow-sm p-4 h-[138px] flex flex-col justify-between ${className}`}>
      {/* Заголовок с кнопкой просмотра важных задач */}
      <div className="flex items-center justify-between">
        <h2 className="text-xs text-gray-500">
          High priority tasks progress
        </h2>
        <button
          type="button"
          onClick={handleViewImportantTasks}
          className="flex items-center text-xs text-gray-900 hover:text-black transition-colors duration-200"
        >
          <span className="inline-flex ml-2 w-5 h-5 items-center justify-center rounded-full bg-gray-900">
            <Image src="/eye.svg" alt="View important" width={13} height={13} style={{ filter: "brightness(0) invert(1)" }} />
          </span>
        </button>
      </div>

      {/* Progress bar с диагональной штриховкой */}
      <div className="w-full">
        {/* Добавляем строку с сегодняшним прогрессом - теперь черным текстом без фона */}
        {todayProgress > 0 && (
          <div className="flex mb-1">
            <span className="text-xs text-gray-900">
              +{todayProgress}% 
            </span>
          </div>
        )}
        
        <div className="w-full h-[25px] rounded-md overflow-hidden relative">
          <svg width="100%" height="100%" style={{ position: 'absolute' }}>
            <defs>
              <pattern
                id="priorityProgressStripes"
                patternUnits="userSpaceOnUse"
                width="3"
                height="3"
                patternTransform="rotate(45)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="6"
                  stroke="#6E757C"
                  strokeWidth="0.4"
                  strokeOpacity="0.5"
                />
              </pattern>
            </defs>
            
            {/* Фон со штриховкой */}
            <rect x="0" y="0" width="100%" height="100%" fill="url(#priorityProgressStripes)" rx="6" ry="6" />
            
            {/* Прогресс-бар */}
            <motion.rect
              x="0"
              y="0"
              height="100%"
              rx="6"
              ry="6"
              fill="#000"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.6 }}
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
