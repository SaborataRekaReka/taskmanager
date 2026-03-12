import React, { useMemo } from "react";
import DropdownMenu, { DropdownMenuItem } from "../UI/DropdownMenu";
import { List } from "../../types/List";

interface ListMenuProps {
  isOpen: boolean;
  onClose: () => void;
  position: { x: number; y: number };
  taskId: string;
  lists: List[];
  currentListId: number | null | undefined;
  onSelect: (taskId: string, listId: string) => Promise<void>;
}

/**
 * Меню выбора списка (List) для задачи, используя универсальный DropdownMenu.
 * Если список выбран, показываем check.svg справа.
 */
const ListMenu: React.FC<ListMenuProps> = ({
  isOpen,
  onClose,
  position,
  taskId,
  lists,
  currentListId,
  onSelect,
}) => {
  // Формируем пункты на основе lists
  const items: DropdownMenuItem[] = useMemo(() => {
    return lists.map((list) => {
      const isSelected = list.id === currentListId;
      return {
        id: list.id.toString(),
        label: list.title,
        icon: isSelected ? "/check.svg" : undefined,
        onClick: async () => {
          await onSelect(taskId, list.id.toString());
        },
      };
    });
  }, [lists, currentListId, onSelect, taskId]);

  // Позиционирование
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
      iconPosition="right" // <-- КЛЮЧЕВОЙ МОМЕНТ: говорим, что иконка идёт справа
    />
  );
};

export default ListMenu;
