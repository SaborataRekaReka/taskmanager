import React, { useRef, useEffect } from 'react';
import Image from 'next/image';

interface InputTaskProps {
  value: string;
  onValueChange: (value: string) => void;
  onAddTask: () => void;
  disabled?: boolean;
  listName?: string; // Добавляем опциональное имя списка для отображения
}

const InputTask: React.FC<InputTaskProps> = ({ 
  value, 
  onValueChange, 
  onAddTask, 
  disabled = false,
  listName // Новый параметр
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onAddTask();
    }
  };

  useEffect(() => {
    // Function to handle global keydown events
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Skip if the event already has a target that is an input-like element
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' || 
        target.tagName === 'TEXTAREA' || 
        target.isContentEditable || 
        disabled
      ) {
        return;
      }
      
      // Only handle printable characters
      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        // Focus the input and update its value
        if (inputRef.current) {
          e.preventDefault();
          inputRef.current.focus();
          onValueChange(value + e.key);
        }
      }
    };
    
    // Add the event listener
    document.addEventListener('keydown', handleGlobalKeyDown);
    
    // Clean up
    return () => {
      document.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [value, onValueChange, disabled]);

  return (
    <section className="relative mb-4">
      <input
        ref={inputRef}
        type="text"
        placeholder={listName ? `Add task to ${listName}...` : "What do you want to do?"}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={handleKeyDown}
        className="w-full placeholder-gray-300 font-light h-14 text-sm p-5 bg-white rounded-xl pr-24 hover:shadow-md transition-shadow duration-200 border-0 focus:ring-0"
        disabled={disabled}
      />
      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center">
        <span
          className="
            text-[10px] 
            bg-gray-900 
            backdrop-blur-sm 
            rounded px-1.5 py-0.5
            text-white
          "
        >
          Enter
        </span>
      </div>
    </section>
  );
};

export default InputTask;