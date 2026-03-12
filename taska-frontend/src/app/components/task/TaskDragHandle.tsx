import React, { useRef, useEffect } from "react";
import Image from "next/image";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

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

type TaskDragHandleProps = {
  id: string;
  disabled: boolean;
  registerDragHandleRef?: (ref: any) => void;
  forceUpdateTrigger?: number; 
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
};

const TaskDragHandle = ({
  id,
  disabled,
  registerDragHandleRef,
  forceUpdateTrigger,
  children,
  className = "",
  style = {}
}: TaskDragHandleProps) => {
  // === DnD-kit логика для сортировки ===
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id,
    transition: {
      duration: 200,
      easing: "cubic-bezier(0.25, 1, 0.5, 1)",
    },
    disabled: disabled || window.checkboxDraggingActive === true
  });

  // Определяем, двигается ли задача сейчас
  const isMoving = Boolean(transform);

  // Объединяем переданные стили со стилями для перетаскивания
  const combinedStyle = {
    transform: transform ? CSS.Transform.toString(transform) : undefined,
    transition,
    opacity: isDragging ? 0.5 : 1,
    cursor: disabled ? "default" : "pointer",
    ...style
  };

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

  // Упрощаем управление видимостью иконки перетаскивания
  const shouldShowDragHandle = !disabled && !window.checkboxDraggingActive;

  return (
    <>
      {/* Иконка перетаскивания - делаем ее абсолютно позиционированной отдельно от контента */}
      {shouldShowDragHandle && (
        <div
          style={{ left: "-28px", top: "50%" }}
          className="absolute transform -translate-y-1/2 z-150 
                    opacity-0 group-hover:opacity-100 hover:opacity-100 
                    pointer-events-none"
        >
          <div className="text-gray-300">
            <Image 
              src="/drag.svg" 
              alt="Drag handle" 
              width={16} 
              height={16}
              className="opacity-70" 
              style={{ filter: "grayscale(100%)" }}
              draggable={false}
            />
          </div>
        </div>
      )}
      
      {/* Оборачиваем только контент, без лишних div */}
      <div
        ref={setNodeRef}
        style={combinedStyle}
        {...(!disabled ? attributes : {})}
        {...(!disabled ? listeners : {})}
        className={className}
      >
        {children}
      </div>
    </>
  );
};

export default TaskDragHandle;
