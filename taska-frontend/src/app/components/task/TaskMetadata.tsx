import React, { useEffect, useState } from 'react';
import { formatRelativeDate } from '../../utils/dateUtils';
import AddSubtaskButton from './AddSubtaskButton';
import Image from 'next/image';
import { motion } from "framer-motion";

interface TaskMetadataProps {
  fromName: string | undefined;
  createdDate: string | undefined;
  deadlineDate: string | null | undefined;
  priority: number | null | undefined;
  listName: string;
  onDeadlineClick: (e: React.MouseEvent) => void;
  onListMenuClick: (e: React.MouseEvent) => void;
  onPriorityClick: (e: React.MouseEvent) => void;
  onAddSubtask?: (e: React.MouseEvent) => void;
  subtasksCount?: number; // Добавляем новый prop для количества подзадач
  onToggleSubtasks?: (e: React.MouseEvent) => void; // Новый проп для управления раскрытием подзадач
  areSubtasksExpanded?: boolean; // Новый проп для отслеживания состояния раскрытия
  // Добавляем флаги для отслеживания открытия меню
  isListMenuOpen?: boolean;
  isCalendarOpen?: boolean;
  isPriorityMenuOpen?: boolean;
}

export const getPriorityText = (priority: number | null | undefined): string => {
  if (priority === null || priority === undefined) return "Normal";
  switch (priority) {
    case 1: return "Low";
    case 2: return "Medium";
    case 3: return "High";
    default: return "Normal";
  }
};

const TaskMetadata: React.FC<TaskMetadataProps> = ({
  fromName,
  createdDate,
  deadlineDate,
  priority,
  listName,
  onDeadlineClick,
  onListMenuClick,
  onPriorityClick,
  onAddSubtask,
  subtasksCount = 0, // По умолчанию 0
  onToggleSubtasks,
  areSubtasksExpanded = false,
  // Добавляем новые пропсы со значением по умолчанию
  isListMenuOpen = false,
  isCalendarOpen = false,
  isPriorityMenuOpen = false
}) => {
  // Добавляем локальные состояния для отслеживания изменений пропсов
  const [formattedDeadline, setFormattedDeadline] = useState<string>("No deadline");
  const [priorityText, setPriorityText] = useState<string>("Normal");
  
  // При изменении пропсов обновляем локальное состояние
  useEffect(() => {
    // Обрабатываем deadline
    let deadline = "No deadline";
    if (deadlineDate && deadlineDate.trim() !== "") {
      const formatted = formatRelativeDate(deadlineDate);
      deadline = formatted !== "" ? formatted : "No deadline";
    }
    setFormattedDeadline(deadline);
    
    // Обрабатываем приоритет
    setPriorityText(getPriorityText(priority));
  }, [deadlineDate, priority]);
  
  const author = typeof fromName === "string" && fromName.trim() !== "" ? fromName : "Me";
  const dateStr = formatRelativeDate(createdDate);

  return (
    <div className="mt-1 text-xs text-gray-300 flex items-center flex-wrap">
      {/* Temporarily hide Author and Date */}
      {/* 
      <span className="inline-flex items-center mr-3">
        {author}
      </span>
      
      <span className="inline-flex items-center mr-3">
        {dateStr}
      </span>
      */}
      
      {/* Subtasks count - ОБЪЕДИНЯЕМ ИКОНКУ И СЧЕТЧИК В ЕДИНЫЙ ЭЛЕМЕНТ с анимацией */}
      {onAddSubtask && subtasksCount > 0 && onToggleSubtasks && (
        <motion.span 
          onClick={(e) => {
            e.stopPropagation();
            console.log("🔍 TaskMetadata - Subtask count clicked", { subtasksCount, areSubtasksExpanded });
            onToggleSubtasks(e);
          }}
          className={`inline-flex items-center mr-3 cursor-pointer transition-colors duration-150 ease-in-out ${
            areSubtasksExpanded 
              ? "text-black hover:text-gray-700" 
              : "text-gray-300 hover:text-gray-400"
          }`}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <motion.div
            animate={{ rotate: areSubtasksExpanded ? 0 : 0 }}
            transition={{ duration: 0.3, type: "spring", stiffness: 260, damping: 20 }}
          >
            <svg 
              width="14" 
              height="14" 
              viewBox="0 0 17 17" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              className="mr-1"
            >
              <path 
                d="M11.6073 11.852L7.8343 11.809C6.1473 11.809 4.7793 10.483 4.7793 8.853L4.8243 1.875M14.1703 11.809C14.1703 12.449 13.6283 13.001 12.9213 13.001C12.2143 13.001 11.6723 12.45 11.6723 11.809C11.6723 11.168 12.2143 10.616 12.9213 10.616C13.6283 10.616 14.1703 11.168 14.1703 11.809Z" 
                stroke="currentColor" 
                strokeWidth="1.2"
              />
              <path 
                d="M5.03516 5.41003L11.4412 5.42103" 
                stroke="currentColor" 
                strokeWidth="1.2" 
                strokeLinecap="square"
              />
              <path 
                d="M14.1709 5.65697C14.1709 6.29797 13.6289 6.84897 12.9219 6.84897C12.2149 6.84897 11.6729 6.29897 11.6729 5.65697C11.6729 5.01597 12.2149 4.46497 12.9219 4.46497C13.6289 4.46497 14.1709 5.01597 14.1709 5.65697Z" 
                stroke="currentColor" 
                strokeWidth="1.2"
              />
            </svg>
          </motion.div>
          <motion.span
            animate={{ 
              color: areSubtasksExpanded ? "#000000" : "#CBCDD6" 
            }}
            transition={{ duration: 0.3 }}
          >
            {subtasksCount}
          </motion.span>
        </motion.span>
      )}
      
      {/* List - делаем стилизацию однозначной */}
      <motion.span
        onClick={onListMenuClick}
        style={{
          color: isListMenuOpen ? "#000000" : "#CBCDD6" // Явно заданный цвет
        }}
        className="inline-flex items-center mr-3 cursor-pointer transition-colors duration-150 ease-in-out hover:text-gray-700"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <svg 
          width="12" 
          height="12" 
          viewBox="0 0 14 14" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          className="mr-1"
          style={{ stroke: isListMenuOpen ? "#000000" : "currentColor" }}
        >
          <path 
            d="M1.75 7H12.25" 
            stroke="currentColor" 
            strokeWidth="1.2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          />
          <path 
            d="M1.75 3.5H12.25" 
            stroke="currentColor" 
            strokeWidth="1.2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          />
          <path 
            d="M1.75 10.5H12.25" 
            stroke="currentColor" 
            strokeWidth="1.2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          />
        </svg>
        <span>{listName}</span>
      </motion.span>
      
      {/* Deadline - также явно задаем стиль */}
      <motion.span
        onClick={onDeadlineClick}
        style={{
          color: isCalendarOpen ? "#000000" : "#CBCDD6"
        }}
        className="inline-flex items-center mr-3 cursor-pointer transition-colors duration-150 ease-in-out hover:text-gray-700"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <svg 
          width="13" 
          height="13" 
          viewBox="0 0 14 14" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          className="mr-1"
          style={{ stroke: isCalendarOpen ? "#000000" : "currentColor" }}
        >
          <circle 
            cx="7" 
            cy="7" 
            r="5.5" 
            stroke="currentColor" 
            strokeWidth="1.2"
          />
          <path 
            d="M7 4.2V7H9.8" 
            stroke="currentColor" 
            strokeWidth="1.2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          />
        </svg>
        <span>{formattedDeadline}</span>
      </motion.span>
      
      {/* Priority - также с явными стилями */}
      <motion.span
        onClick={onPriorityClick}
        style={{
          color: isPriorityMenuOpen ? "#000000" : "#CBCDD6"
        }}
        className="inline-flex items-center cursor-pointer transition-colors duration-150 ease-in-out hover:text-gray-700"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <svg 
          width="13" 
          height="13" 
          viewBox="0 0 16 16" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          className="mr-1"
          style={{ stroke: isPriorityMenuOpen ? "#000000" : "currentColor" }}
        >
          <path 
            d="M2 14V2C2 1.45 2.196 0.979 2.588 0.587C2.979 0.196 3.45 0 4 0H12C12.55 0 13.021 0.196 13.413 0.587C13.804 0.979 14 1.45 14 2V14L8 11L2 14Z" 
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
        <span>{priorityText}</span>
      </motion.span>
    </div>
  );
};

export default React.memo(TaskMetadata);
