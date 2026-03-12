import React from "react";

interface TaskMenuButtonProps {
  isOpen: boolean;
  onToggle: (e?: React.MouseEvent) => void;
  onDelete: () => void; // может быть не нужен, но оставим, если требуется
}

/**
 * Кнопка троеточия. При клике вызывает onToggle(e).
 * Никакой синею точки при открытом меню не рисуем.
 */
const TaskMenuButton: React.FC<TaskMenuButtonProps> = ({
  isOpen,
  onToggle,
  onDelete
}) => {
  return (
    <button
      onClick={onToggle}
      className="text-gray-500 hover:text-gray-700 px-2"
    >
      {/* Троеточие */}
      ⋮
    </button>
  );
};

export default TaskMenuButton;
