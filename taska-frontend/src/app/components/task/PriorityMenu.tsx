import React from "react";
import DropdownMenu, { DropdownMenuItem } from "../UI/DropdownMenu";

interface PriorityMenuProps {
  isOpen: boolean;
  onClose: () => void;
  taskId: string;
  currentPriority: number | null | undefined;
  onSelect: (taskId: string, priority: number) => void;
  position: { x: number; y: number };
}

/**
 * Меню выбора приоритета, использует универсальный DropdownMenu.
 */
const PriorityMenu: React.FC<PriorityMenuProps> = ({
  isOpen,
  onClose,
  taskId,
  currentPriority,
  onSelect,
  position,
}) => {
  // Список доступных приоритетов
  const priorities = [
    { value: 1, label: "Low Priority" },
    { value: 2, label: "Medium Priority" },
    { value: 3, label: "High Priority" },
  ];

  // Формируем массив для DropdownMenu с правильной сигнатурой onClick
  const items: DropdownMenuItem[] = priorities.map((p) => {
    const isMediumByDefault =
      (currentPriority === null || currentPriority === undefined) &&
      p.value === 2;

    return {
      id: p.value.toString(),
      label: p.label,
      onClick: () => {
        // Вызываем onSelect без параметра события, т.к. мы находимся в обертке
        onSelect(taskId, p.value);
      },
    };
  });

  const dropdownStyle: React.CSSProperties = {
    position: "fixed",
    left: position.x,
    top: position.y,
    zIndex: 100, // Добавляем z-index для уверенности
  };

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <DropdownMenu
        isOpen={isOpen}
        onClose={onClose}
        items={items}
        style={dropdownStyle}
        positionClass=""
      />
    </div>
  );
};

export default PriorityMenu;
