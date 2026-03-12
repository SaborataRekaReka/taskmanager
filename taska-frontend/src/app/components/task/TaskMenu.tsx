import React, { useMemo } from "react";
import DropdownMenu, { DropdownMenuItem } from "../UI/DropdownMenu";

interface TaskMenuProps {
  isOpen: boolean;                      // Открыто ли меню
  onClose: () => void;                  // Функция закрытия (при клике вне / выбор пункта)
  position: { x: number; y: number };   // Координаты позиционирования
  onDelete: () => void;                 // Колбэк для удаления задачи
}

/**
 * Меню задачи с пунктом "Delete Task" (можно добавить ещё).
 * Использует универсальный DropdownMenu.
 */
const TaskMenu: React.FC<TaskMenuProps> = ({
  isOpen,
  onClose,
  position,
  onDelete,
}) => {
  // Формируем пункты. Сейчас это один пункт — "Delete".
  const items: DropdownMenuItem[] = useMemo(() => {
    return [
      {
        id: "delete-task",
        label: "Delete Task",
        // icon: "/trash.svg", // можно добавить иконку
        onClick: onDelete,
      },
    ];
  }, [onDelete]);

  // Позиционируем меню
  const dropdownStyle: React.CSSProperties = {
    position: "fixed",
    left: position.x,
    top: position.y,
  };

  return (
    <DropdownMenu
      isOpen={isOpen}
      onClose={onClose}
      items={items}
      style={dropdownStyle}
      positionClass=""
    />
  );
};

export default TaskMenu;
