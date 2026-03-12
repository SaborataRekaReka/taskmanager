import React, { useMemo, memo, useState } from 'react';
import { FullTask } from '../../types/Task';
import Image from 'next/image';
import { useTaskPopup } from '../../contexts/TaskPopupContext';

interface EisenhowerMatrixProps {
  tasks: FullTask[];
  onTaskClick?: (taskId: string) => void;
  onTasksDelete?: (taskIds: string[]) => void;
  className?: string;
}

const EisenhowerMatrix: React.FC<EisenhowerMatrixProps> = ({
  tasks,
  onTaskClick,
  onTasksDelete,
  className
}) => {
  const [removingTaskIds, setRemovingTaskIds] = useState<string[]>([]);
  const { openTaskDetails } = useTaskPopup(); // Используем контекст для управления попапом

  const taskCoordinates = useMemo(() => {
    // First, generate initial positions for all tasks
    let positions = tasks.map(task => {
      const priorityMap: Record<number, number> = {
        3: 0.25,
        2: 0.5,
        1: 0.75,
      };

      const priority = task.priority ?? 1;
      const importanceValue = priorityMap[priority] ?? 0.75;

      let urgencyValue = task.deadline ? 0.75 : 0.5; // задачи без дедлайна ставим в середину по срочности
      if (task.deadline) {
        const deadline = new Date(task.deadline);
        const now = new Date();
        const diffDays = (deadline.getTime() - now.getTime()) / (1000 * 3600 * 24);

        if (diffDays < 0) urgencyValue = 0.1;
        else if (diffDays < 1) urgencyValue = 0.2;
        else if (diffDays < 3) urgencyValue = 0.3;
        else if (diffDays < 7) urgencyValue = 0.4;
        else if (diffDays < 14) urgencyValue = 0.6;
        else urgencyValue = 0.8;
      }

      // Generate initial position with jitter
      const jitterX = (Math.random() - 0.5) * 0.15; // Increased from 0.05 to 0.15
      const jitterY = (Math.random() - 0.5) * 0.15; // Increased from 0.05 to 0.15
      
      // Ensure points stay within their quadrants by constraining the final position
      const finalX = Math.min(Math.max(urgencyValue + jitterX, 0.05), 0.95);
      const finalY = Math.min(Math.max(importanceValue + jitterY, 0.05), 0.95);

      return {
        id: task.id,
        title: task.title,
        x: finalX,
        y: finalY,
        completed: task.completed,
        deadline: task.deadline,
        priority: task.priority,
        // Store original quadrant info to avoid pushing dots into wrong quadrants
        quadrantX: urgencyValue <= 0.5 ? 'left' : 'right',
        quadrantY: importanceValue <= 0.5 ? 'top' : 'bottom',
      };
    });

    // Now apply collision avoidance algorithm
    // Define minimum distance between dots (as a percentage of the matrix)
    const minDistance = 0.05;
    
    // Run multiple iterations to let dots spread out
    for (let iteration = 0; iteration < 5; iteration++) {
      // For each dot, check collisions with all other dots
      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          const dot1 = positions[i];
          const dot2 = positions[j];
          
          // Calculate Euclidean distance between dots
          const dx = dot1.x - dot2.x;
          const dy = dot1.y - dot2.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          // If dots are too close, push them apart
          if (distance < minDistance) {
            // Calculate repulsion force (stronger when dots are closer)
            const repulsionForce = (minDistance - distance) * 0.5;
            
            // Calculate direction of repulsion
            const angle = Math.atan2(dy, dx);
            const forceX = Math.cos(angle) * repulsionForce;
            const forceY = Math.sin(angle) * repulsionForce;
            
            // Apply force to both dots in opposite directions
            positions[i] = {
              ...dot1,
              x: dot1.x + forceX,
              y: dot1.y + forceY,
            };
            
            positions[j] = {
              ...dot2,
              x: dot2.x - forceX, 
              y: dot2.y - forceY,
            };
          }
        }
      }
      
      // After applying all forces, ensure dots remain in their quadrants and within bounds
      positions = positions.map(dot => {
        const midX = dot.quadrantX === 'left' ? 0.25 : 0.75;
        const midY = dot.quadrantY === 'top' ? 0.25 : 0.75;
        
        // Calculate max distance from quadrant center (so dot stays in quadrant)
        const maxDistFromCenter = 0.2;
        
        // Pull dot back to quadrant if it's moved too far
        let finalX = dot.x;
        let finalY = dot.y;
        
        // If dot has moved too far from its quadrant center, pull it back
        const dxFromCenter = dot.x - midX;
        const dyFromCenter = dot.y - midY;
        const distFromCenter = Math.sqrt(dxFromCenter * dxFromCenter + dyFromCenter * dyFromCenter);
        
        if (distFromCenter > maxDistFromCenter) {
          const angle = Math.atan2(dyFromCenter, dxFromCenter);
          finalX = midX + Math.cos(angle) * maxDistFromCenter;
          finalY = midY + Math.sin(angle) * maxDistFromCenter;
        }
        
        // Final bounds checking
        finalX = Math.min(Math.max(finalX, 0.05), 0.95);
        finalY = Math.min(Math.max(finalY, 0.05), 0.95);
        
        return {
          ...dot,
          x: finalX,
          y: finalY
        };
      });
    }

    // Return final positions without the temporary quadrant properties
    return positions.map(({ quadrantX, quadrantY, ...rest }) => rest);
  }, [tasks]);

  // Исправленный фильтр для нижнего правого квадранта (низкий приоритет и далекий дедлайн)
  const lowPriorityNonUrgentTasks = useMemo(() => {
    return taskCoordinates
      .filter(task => task.priority === 1 && task.deadline) // теперь только задачи с дедлайном
      .filter(task => task.x > 0.5) // и явно с дальним дедлайном
      .map(task => task.id);
  }, [taskCoordinates]);

  const handleEliminateClick = () => {
    setRemovingTaskIds(lowPriorityNonUrgentTasks);

    setTimeout(() => {
      if (onTasksDelete && lowPriorityNonUrgentTasks.length) {
        onTasksDelete(lowPriorityNonUrgentTasks);
      }
      setRemovingTaskIds([]);
    }, 300);
  };

  const handleTaskClick = (taskId: string) => {
    console.log("EisenhowerMatrix: Клик по задаче", taskId);
    
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      // Сначала открываем попап
      openTaskDetails(task);
      console.log("EisenhowerMatrix: Попап открыт для задачи", taskId);
      
      // Вызываем onTaskClick без задержки, теперь он не приведёт к немедленной навигации
      if (onTaskClick) {
        onTaskClick(taskId);
      }
    }
  };

  return (
    <div className={`bg-white rounded-xl shadow-sm p-4 col-span-2 h-[300px] ${className || ''}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-xs text-gray-500">Eisenhower Matrix</h2>
        <button
          type="button"
          onClick={handleEliminateClick}
          className="flex items-center text-xs text-gray-900 hover:text-black transition-colors duration-200"
        >
          Eliminate
          <span className="inline-flex ml-2 w-5 h-5 items-center justify-center rounded-full bg-gray-900">
            <Image src="/clear.svg" alt="Eliminate" width={13} height={13} style={{ filter: "brightness(0) invert(1)" }} />
          </span>
        </button>
      </div>

      <div className="mt-2 relative h-[calc(100%-20px)]">
        <div className="absolute left-1/2 top-0 bottom-0 border-l border-dashed border-[#6E757C] opacity-30"></div>
        <div className="absolute top-1/2 left-0 right-0 border-t border-dashed border-[#6E757C] opacity-30"></div>

        {taskCoordinates.map((task) => {
          const isRemoving = removingTaskIds.includes(task.id);
          return (
            <div
              key={task.id}
              onClick={(e) => {
                e.stopPropagation();
                handleTaskClick(task.id);
              }}
              className="absolute group cursor-pointer"
              style={{
                left: `${task.x * 100}%`,
                top: `${task.y * 100}%`,
                transform: 'translate(-50%, -50%)',
                width: '12px',
                height: '12px',
              }}
              title={task.title}
            >
              {/* Pulsating green aura - with delayed appearance */}
              <div className="absolute w-6 h-6 -left-1.5 -top-1.5 rounded-full bg-green-500 opacity-0 
                group-hover:opacity-30 transition-opacity duration-300 ease-in-out delay-150
                group-hover:animate-pulse"></div>
              
              {/* The actual task dot - with quick color transition */}
              <div
                className={`absolute inset-0 w-3 h-3 rounded-full bg-black z-10
                  transition-colors duration-150 ease-in-out
                  ${isRemoving ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}
                  group-hover:bg-green-600
                `}
              ></div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default memo(EisenhowerMatrix);
