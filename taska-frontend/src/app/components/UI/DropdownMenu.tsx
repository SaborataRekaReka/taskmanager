// C:\TASKA 0.1\taska\taska-frontend\src\app\components\UI\DropdownMenu.tsx
import React, { useEffect, useRef } from "react";
import Image from "next/image";

/**
 * Описание одного пункта меню
 */
export interface DropdownMenuItem {
  id: string;
  label: string;
  icon?: string;     // (необязательно) путь к иконке
  onClick?: () => void; // (необязательно) действие при клике
}

/**
 * Пропсы универсального DropdownMenu
 */
interface DropdownMenuProps {
  isOpen: boolean;                    // Показать / скрыть меню
  onClose: () => void;                // Вызывается при клике вне или на пункт
  items: DropdownMenuItem[];          // Пункты меню
  positionClass?: string;             // Доп. класс для позиционирования (если нужно)
  style?: React.CSSProperties;        // Inline-стиль (например { left, top, position } )
  iconPosition?: "left" | "right";    // Где показывать иконку (по умолчанию — слева)
}

/**
 * Универсальный выпадающий компонент. 
 */
const DropdownMenu: React.FC<DropdownMenuProps> = ({
  isOpen,
  onClose,
  items,
  positionClass = "left-full top-[-100px]",
  style,
  iconPosition = "left", // По умолчанию иконка слева
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  // Удаляем старый обработчик клика вне меню, так как теперь используем подложку
  useEffect(() => {
    // Ничего не делаем, если меню закрыто
    if (!isOpen) return;

    // Добавляем обработчик клавиши Escape для закрытия
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    
    window.addEventListener("keydown", handleEscapeKey);
    
    return () => {
      window.removeEventListener("keydown", handleEscapeKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Обработчик клика по подложке
  const handleBackdropClick = (e: React.MouseEvent) => {
    // Проверяем, что клик был именно по подложке, а не по меню
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9998]"
      onClick={handleBackdropClick}
    >
      <div
        ref={menuRef}
        style={style} // Inline-стиль для позиционирования
        className={`
          absolute ${positionClass} ml-2
          bg-white rounded-xl shadow-lg overflow-hidden
          min-w-[140px] z-[9999]
        `}
        onClick={(e) => e.stopPropagation()} // Предотвращаем закрытие при клике на меню
      >
        {items.map((item, index) => (
          <button
            key={item.id}
            className={`
              w-full flex items-center px-3 py-2 text-sm text-gray-700
              hover:bg-gray-100 hover:text-black
              transition-colors duration-200
              ${index === 0 ? "rounded-t-xl" : ""}
              ${index === items.length - 1 ? "rounded-b-xl" : ""}
            `}
            onClick={() => {
              item.onClick?.();
              onClose();
            }}
          >
            <div className="flex items-center w-full">
              {/* Если иконка слева */}
              {iconPosition === "left" && item.icon && (
                <Image
                  src={item.icon}
                  alt={item.label}
                  width={16}
                  height={16}
                  className="w-4 h-4 mr-2 opacity-50"
                />
              )}

              <span>{item.label}</span>

              {/* Если иконка справа */}
              {iconPosition === "right" && item.icon && (
                <Image
                  src={item.icon}
                  alt={item.label}
                  width={16}
                  height={16}
                  className="w-4 h-4 ml-auto opacity-50"
                />
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default DropdownMenu;
