import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';

interface IconPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (icon: string) => void;
  position: { x: number; y: number };
}

// Обновляем списки иконок с новыми путями
const MAIN_EMOJI_LIST = [
  '/list.svg',
  '/abstract/001-abstract shape.svg',
  '/abstract/002-abstract shape.svg',
  '/abstract/003-abstract shape.svg',
  '/abstract/004-abstract shape.svg',
  '/abstract/005-abstract shape.svg'
];

const EXTENDED_EMOJI_LIST = [
  '/abstract/006-abstract shape.svg',
  '/abstract/007-abstract shape.svg',
  '/abstract/008-abstract shape.svg',
  '/abstract/009-abstract shape.svg',
  '/abstract/010-abstract shape.svg',
  '/abstract/011-abstract shape.svg',
  '/abstract/012-abstract shape.svg',
  '/abstract/013-abstract shape.svg',
  '/abstract/014-abstract shape.svg',
  '/abstract/015-abstract shape.svg'
];

export const IconPicker: React.FC<IconPickerProps> = ({
  isOpen,
  onClose,
  onSelect,
  position
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        onClose();
        setIsExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed z-50" style={{ top: position.y, left: position.x }} ref={pickerRef}>
      <div className="bg-white rounded-3xl shadow-lg py-1 px-1.5 border border-gray-200">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-start gap-1">
            {MAIN_EMOJI_LIST.map((icon) => (
              <button
                key={icon}
                onClick={() => {
                  onSelect(icon);
                  onClose();
                  setIsExpanded(false);
                }}
                className="p-1.5 hover:bg-gray-100 rounded-full transition-colors w-7 h-7 flex items-center justify-center"
              >
                <Image 
                  src={icon} 
                  alt="List icon"
                  width={16}
                  height={16}
                  className="w-4 h-4"
                />
              </button>
            ))}
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 hover:bg-gray-100 rounded-full transition-colors w-7 h-7 flex items-center justify-center"
            >
              <Image 
                src="/chevron-down.svg" 
                alt="Expand"
                width={16}
                height={16}
                className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
          
          <div className={`
            grid grid-cols-6 gap-1 
            transition-all duration-300 ease-in-out 
            origin-top
            ${isExpanded ? 'opacity-100 scale-y-100 max-h-[500px]' : 'opacity-0 scale-y-0 max-h-0'}
            overflow-hidden
          `}>
            {EXTENDED_EMOJI_LIST.map((icon) => (
              <button
                key={icon}
                onClick={() => {
                  onSelect(icon);
                  onClose();
                  setIsExpanded(false);
                }}
                className="p-1.5 hover:bg-gray-100 rounded-full transition-colors w-7 h-7 flex items-center justify-center"
              >
                <Image 
                  src={icon} 
                  alt="List icon"
                  width={16}
                  height={16}
                  className="w-4 h-4"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};