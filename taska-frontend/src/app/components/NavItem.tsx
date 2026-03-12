import Image from 'next/image';
import { FC } from 'react';

interface NavItemProps {
  title: string;
  icon?: string;
  iconComponent?: React.ReactNode;
  collapsed: boolean;
  isSelected?: boolean;
  onClick?: () => void;
}

const NavItem: FC<NavItemProps> = ({ title, icon, iconComponent, collapsed, isSelected, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={`
        w-full flex items-center py-0.5
        ${collapsed 
          ? 'justify-center px-0 hover:bg-gray-100 hover:rounded-md w-10 h-10 mx-auto' 
          : 'px-2 hover:bg-gray-100 hover:rounded-md'
        }
        ${isSelected ? 'bg-gray-100 rounded-md' : ''} // Добавляем класс для выделения
      `}
    >
      {collapsed ? (
        <div className="flex-shrink-0 flex items-center justify-center w-full">
          <div className="p-2">
            {iconComponent ? (
              <div className="flex-shrink-0">{iconComponent}</div>
            ) : (
              <Image
                src={`/${icon}.svg`}
                alt={title}
                width={15}
                height={15}
                className={`w-[15px] h-[15px] ${isSelected ? 'opacity-100' : 'opacity-70'}`} // Добавляем стиль для иконки
              />
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center flex-grow">
          <div className="flex-shrink-0 flex items-center justify-center">
            <div className="p-2">
              {iconComponent ? (
                <div className="flex-shrink-0">{iconComponent}</div>
              ) : (
                <Image
                  src={`/${icon}.svg`}
                  alt={title}
                  width={15}
                  height={15}
                  className={`w-[15px] h-[15px] ${isSelected ? 'opacity-100' : 'opacity-70'}`}
                />
              )}
            </div>
          </div>
          <span className={`text-sm ml-1 whitespace-nowrap ${isSelected ? 'text-gray-900' : 'text-gray-700'}`}>
            {title}
          </span>
        </div>
      )}
    </button>
  );
};

export default NavItem;
