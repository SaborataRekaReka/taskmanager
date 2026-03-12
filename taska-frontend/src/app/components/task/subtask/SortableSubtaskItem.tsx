import React, { useRef } from "react";
import { motion } from "framer-motion";
import { FullTask } from "../../../types/Task";
import EditableTitle from "../EditableTitle";
import TaskMenuButton from "../TaskMenuButton";
import TaskDragHandle from "../TaskDragHandle";
import Image from "next/image";

interface SortableSubtaskItemProps {
  subtask: FullTask;
  index: number;
  onToggle: (completed: boolean) => void;
  onUpdateTitle: (title: string) => void;
  openMenuId: string | null;
  toggleMenu: (id: string | null) => void;
  onDelete: () => void;
}

const SortableSubtaskItem: React.FC<SortableSubtaskItemProps> = ({
  subtask,
  index,
  onToggle,
  onUpdateTitle,
  openMenuId,
  toggleMenu,
  onDelete,
}) => {
  // Состояния для перетаскивания чекбоксов
  const startPositionRef = useRef<{ x: number, y: number } | null>(null);
  const mouseIsDownRef = useRef<boolean>(false);

  // Define animation variants for subtasks
  const subtaskVariants = {
    hidden: { 
      opacity: 0,
      y: -10,
    },
    visible: { 
      opacity: 1,
      y: 0,
      transition: {
        delay: index * 0.05,
        duration: 0.2,
        ease: "easeOut"
      }
    },
    exit: { 
      opacity: 0,
      y: -10,
      transition: { duration: 0.2 }
    }
  };

  return (
    <div className="subtask-item-wrapper" style={{ height: "auto" }}>
      <motion.div
        variants={subtaskVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        layout={false} // Отключаем автоматическое управление layout
        style={{ height: "auto" }} // Гарантируем, что высота будет определяться содержимым
      >
        <TaskDragHandle
          id={subtask.id}
          disabled={false}
          className="border-b border-gray-100 last:border-b-0 group"
          style={{ 
            height: "52px", // Фиксированная высота вместо минимальной
            boxSizing: "border-box" 
          }}
        >
          <div
            className="px-4 pl-11 py-4 flex items-center hover:bg-gray-50 w-full h-full"
            // Сохраняем этот stopPropagation, но только для этого элемента
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div 
              className="ml-0 mr-3"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <input
                type="checkbox"
                data-subtask-id={subtask.id}
                checked={subtask.completed}
                // Перенесенная логика обработки mouseDown для поддержки как клика, так и перетаскивания
                onMouseDown={(e) => {
                  e.stopPropagation();
                  // Сохраняем начальную позицию для определения, был ли это клик
                  startPositionRef.current = { x: e.clientX, y: e.clientY };
                  mouseIsDownRef.current = true;
                }}
                onMouseMove={(e) => {
                  // Только если кнопка зажата и мы еще не начали перетаскивание
                  if (mouseIsDownRef.current && startPositionRef.current) {
                    // Проверяем, произошло ли движение мыши достаточно для начала перетаскивания
                    const moveX = Math.abs(e.clientX - startPositionRef.current.x);
                    const moveY = Math.abs(e.clientY - startPositionRef.current.y);
                    
                    // Если мышь передвинулась достаточно, начинаем перетаскивание
                    if (moveX > 3 || moveY > 3) {
                      e.preventDefault(); // Предотвращаем стандартное поведение
                      window.checkboxDraggingActive = true;
                      
                      // Устанавливаем режим перетаскивания на основе текущего состояния
                      if (subtask.completed) {
                        onToggle(false);
                      } else {
                        onToggle(true);
                      }
                    }
                  }
                }}
                // Обычный onChange для обработки одиночных кликов
                onChange={(e) => {
                  // Если не в режиме перетаскивания
                  if (!window.checkboxDraggingActive) {
                    onToggle(e.target.checked);
                  }
                }}
                onClick={(e) => e.stopPropagation()}
                className="w-[20px] h-[20px] text-black border-gray-300 rounded-full focus:ring-black checkbox-custom subtask-checkbox"
                style={{
                  appearance: "none",
                  WebkitAppearance: "none",
                  MozAppearance: "none",
                  backgroundColor: subtask.completed ? "black" : "white",
                  borderRadius: "9999px",
                  border: "1px solid #D1D5DB",
                  backgroundImage: subtask.completed
                    ? "url(\"data:image/svg+xml,%3csvg viewBox='0 0 16 16' fill='white' xmlns='http://www.w3.org/2000/svg'%3e%3cpath d='M12.207 4.793a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0l-2-2a1 1 0 011.414-1.414L6.5 9.086l4.293-4.293a1 1 0 011.414 0z'/%3e%3c/svg%3e\")"
                    : "none",
                  backgroundPosition: "center",
                  backgroundRepeat: "no-repeat",
                }}
              />
            </div>
            <div className="flex-1" onClick={(e) => e.stopPropagation()}>
              <EditableTitle
                title={subtask.title}
                onUpdate={onUpdateTitle}
                className="text-sm"
              />
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <TaskMenuButton
                isOpen={openMenuId === subtask.id}
                onToggle={(e) => {
                  e?.stopPropagation();
                  toggleMenu(openMenuId === subtask.id ? null : subtask.id);
                }}
                onDelete={onDelete}
              />
            </div>
          </div>
        </TaskDragHandle>
      </motion.div>
    </div>
  );
};

export default SortableSubtaskItem;
