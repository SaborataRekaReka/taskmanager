import React, { useEffect, useRef, useState } from 'react';

import Image from 'next/image';
import HistoryModal from '../HistoryModal';

interface ProfileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const ProfileMenu: React.FC<ProfileMenuProps> = ({ isOpen, onClose }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [isHistoryOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    window.addEventListener('mousedown', handleClickOutside, true);
    return () => window.removeEventListener('mousedown', handleClickOutside, true);
  }, [isOpen, onClose]);

  const handleMenuItemClick = (id: string) => {
    if (id === 'history') {
      setHistoryOpen(true);
    } else {
      console.log(`${id} clicked`);
    }
    onClose(); // Закрываем меню после выбора
  };

  const menuItems = [
    { id: 'history', label: 'History' },
    { id: 'profile', label: 'Profile' },
    { id: 'settings', label: 'Settings' },
    { id: 'exit', label: 'Exit' },
  ];

  return (
    <>
      {isOpen && (
        <div 
          ref={menuRef}
          className="absolute left-full top-[-100px] ml-2 bg-white rounded-xl shadow-lg overflow-hidden min-w-[140px] z-[9999]"
        >
          {menuItems.map((item, index) => (
            <button
              key={item.id}
              className={`
                w-full flex items-center px-3 py-2 text-sm text-gray-700
                hover:bg-gray-100 hover:text-black
                transition-colors duration-200
                ${index === 0 && 'rounded-t-xl'}
                ${index === menuItems.length - 1 && 'rounded-b-xl'}
              `}
              onClick={() => handleMenuItemClick(item.id)}
            >
              <div className="flex items-center w-full">
                <Image
                  src={`/${item.id}.svg`}
                  alt={item.label}
                  width={16}
                  height={16}
                  className="w-4 h-4 mr-2 opacity-50"
                />
                <span>{item.label}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Модальное окно истории - теперь отдельно от условного рендеринга меню */}
      <HistoryModal 
        isOpen={isHistoryOpen} 
        onClose={() => setHistoryOpen(false)}
      />
    </>
  );
};

export default ProfileMenu;
