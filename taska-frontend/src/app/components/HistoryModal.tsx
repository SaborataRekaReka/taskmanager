"use client";

import React, { useState, useEffect } from "react";
import dayjs from "dayjs";
import Image from "next/image";
import Modal from "./Modal";
import useUser from "../services/hooks/useUser";

// Interfaces for history data
interface HistoryEntry {
  id: number;
  userId: number;
  actionType: string;
  entityType: string;
  entityId: number;
  field?: string;
  oldValue?: any;
  newValue?: any;
  timestamp: string;
  createdAt: string; // Добавляем поле createdAt для совместимости с новой функцией
  taskTitle?: string; // Added for MOVE actions
}

interface GroupedHistory {
  [date: string]: HistoryEntry[];
}

// Пропсы компонента могут быть переданы либо напрямую, либо через контекст
interface HistoryModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const HistoryModal: React.FC<HistoryModalProps> = (props) => {
  // Если пропсы не переданы, используем значения из контекста
  let isOpen: boolean = props.isOpen ?? false; // Default to false if undefined
  let onClose: () => void = props.onClose ?? (() => {}); // Default to no-op function if undefined

  // Если не указаны явно в пропсах, пробуем получить из контекста
  if (props.isOpen === undefined || props.onClose === undefined) {
    try {
      // Импортируем значения из контекста (например, TaskModalsContext)
      const { isHistoryModalOpen, closeHistoryModal } = require("../contexts/TaskModalsContext");
      isOpen = isHistoryModalOpen ?? isOpen;
      onClose = closeHistoryModal ?? onClose;
    } catch (e) {
      console.error("Could not import from TaskModalsContext:", e);
      // Значения по умолчанию уже установлены выше
    }
  }

  const { user } = useUser();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log("HistoryModal useEffect: isOpen =", isOpen, "user.privateId =", user?.privateId);
    if (isOpen && user?.privateId) {
      console.log("Fetching history for user with privateId =", user.privateId);
      fetchHistory(user.privateId);
    }
  }, [isOpen, user?.privateId]);

  const fetchHistory = async (privateId: string) => {
    try {
      console.log("Sending GET request to /api/history/user/private/" + privateId);
      setLoading(true);
      // Используем относительный URL, который будет обработан Next.js и проксирован на бэкенд
      const response = await fetch(`/api/history/user/private/${privateId}`);
      
      console.log("Received response status =", response.status);
      if (!response.ok) {
        throw new Error("Failed to fetch history data: " + response.statusText);
      }
      
      const data = await response.json();
      console.log("History data received =", data);
      setHistory(data);
    } catch (err) {
      console.error("Error fetching history:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  // Исправленная функция для группировки истории по дате
  const groupHistoryByDate = (): GroupedHistory => {
    return history.reduce((groups, historyEntry) => {
      // Используем createdAt, если он доступен, иначе timestamp
      const date = historyEntry.createdAt 
        ? historyEntry.createdAt.slice(0, 10) 
        : dayjs(historyEntry.timestamp).format("YYYY-MM-DD");
        
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(historyEntry);
      return groups;
    }, {} as GroupedHistory);
  };

  // Format date display (Today, Yesterday, or actual date)
  const formatDateHeader = (dateStr: string): string => {
    const date = dayjs(dateStr);
    const today = dayjs().startOf('day');
    const yesterday = today.subtract(1, 'day');
    
    if (date.isSame(today, 'day')) {
      return "Today";
    } else if (date.isSame(yesterday, 'day')) {
      return "Yesterday";
    } else {
      return date.format("MMMM D, YYYY");
    }
  };

  // Get icon based on entity type - now returns JSX for SVG icons
  const getEntityIcon = (entityType: string): React.ReactNode => {
    switch (entityType.toLowerCase()) {
      case "list":
        return <Image src="/list.svg" alt="List" width={15} height={15} />;
      case "task":
        return <Image src="/task.svg" alt="Task" width={15} height={15} />;
      default:
        return "📄";
    }
  };

  // Helper function to format entity type with proper capitalization
  const formatEntityType = (entityType: string): string => {
    if (!entityType) return '';
    // Convert to lowercase first, then capitalize first letter
    return entityType.toLowerCase().charAt(0).toUpperCase() + entityType.toLowerCase().slice(1);
  };

  // Helper function to convert priority numbers to text with improved object handling
  const getPriorityText = (priority: any): string => {
    // Handle null/undefined case
    if (priority === undefined || priority === null) return "None";
    
    // Handle object case - extract priority value from object if possible
    if (typeof priority === 'object' && priority !== null) {
      // Try common property names for priority
      if ('priority' in priority) return getPriorityText(priority.priority);
      if ('value' in priority) return getPriorityText(priority.value);
      if ('id' in priority) return getPriorityText(priority.id);
      
      // If we can't find a recognizable property, convert to string
      return String(priority);
    }
    
    // If it's already a string and not a number, return it as is
    if (typeof priority === 'string' && isNaN(Number(priority))) {
      return priority;
    }
    
    // Convert to number to handle both numeric strings and actual numbers
    const priorityNum = Number(priority);
    
    // Map priority numbers to text values
    switch (priorityNum) {
      case 1: return "Low";
      case 2: return "Medium";
      case 3: return "High";
      case 4: return "Urgent";
      default: return String(priority);
    }
  };

  // Format action text - with improved human-readable descriptions
  const formatActionText = (entry: HistoryEntry): string => {
    const { actionType, entityType, field, newValue, oldValue, entityId } = entry;
    
    // Добавляем функцию для безопасного получения строкового значения
    const getDisplayValue = (value: any): string => {
      if (value === null || value === undefined) return '';
      if (typeof value === 'string') return value;
      if (typeof value === 'number') return String(value);
      if (typeof value === 'boolean') return value ? 'true' : 'false';
      if (typeof value === 'object') {
        // Если объект имеет поле title или name, используем его
        if ('title' in value && typeof value.title === 'string') return value.title;
        if ('name' in value && typeof value.name === 'string') return value.name;
        if ('listTitle' in value && typeof value.listTitle === 'string') return value.listTitle;
        
        // Для отладки
        console.log("Trying to convert object to string:", value);
      }
      return String(value);
    };
    
    // Get entity title from either newValue or oldValue
    const getEntityTitle = () => {
      // Check for enriched values with title property
      if (typeof newValue === 'object' && newValue !== null) {
        // Проверяем, содержит ли объект taskTitle
        if (newValue.taskTitle) return newValue.taskTitle;
        if (newValue.title && field !== "listId") return newValue.title;
        if (newValue.name && field !== "listId") return newValue.name;
      }
      if (typeof oldValue === 'object' && oldValue !== null) {
        // Проверяем, содержит ли объект taskTitle
        if (oldValue.taskTitle) return oldValue.taskTitle;
        if (oldValue.title && field !== "listId") return oldValue.title;
        if (oldValue.name && field !== "listId") return oldValue.name;
      }
      
      // Special handling for order updates or other special fields
      if (field === "order" || field === "position") {
        return `#${entityId}`;  // This is now a fallback that should rarely be shown
      }
      
      // If there's a title property directly in the entry
      if (entry.newValue?.title) return entry.newValue.title;
      if (entry.oldValue?.title) return entry.oldValue.title;
      
      return "";
    };
    
    // Debug log to help diagnose list name issues
    if (actionType.toLowerCase() === "move") {
      console.log("MOVE action debug:", {
        oldValue,
        newValue,
        entityType,
        title: getEntityTitle(),
        field
      });
    }
    
    const action = actionType.toLowerCase();
    const entityTitle = getEntityTitle();
    
    // Properly format entity type with correct capitalization
    const formattedEntityType = formatEntityType(entityType);

    // Special handling for RENAME action type
    if (action === "rename") {
      if (field === "title") {
        // Используем безопасное преобразование значений в строку
        return `Renamed ${formattedEntityType} from "${getDisplayValue(oldValue)}" to "${getDisplayValue(newValue)}"`;
      }
    }
    
    // Special handling for MOVE action type with improved list name extraction
    if (action === "move") {
      // Extract list names from oldValue and newValue objects
      let oldListName = "unknown list";
      let newListName = "another list";
      let taskTitle = entityTitle;
      
      // Извлекаем taskTitle, если он есть в объектах
      if (typeof oldValue === 'object' && oldValue !== null && oldValue.taskTitle) {
        taskTitle = oldValue.taskTitle;
      } else if (typeof newValue === 'object' && newValue !== null && newValue.taskTitle) {
        taskTitle = newValue.taskTitle;
      }
      
      // Enhance extraction of list names with more explicit properties
      if (typeof oldValue === 'object' && oldValue !== null) {
        // Теперь сначала проверяем listTitle, чтобы избежать конфликтов с title задачи
        if ('listTitle' in oldValue) {
          oldListName = oldValue.listTitle;
        } else if ('title' in oldValue && field === "listId") {
          oldListName = oldValue.title;
        } else if ('name' in oldValue) {
          oldListName = oldValue.name;
        } else if ('id' in oldValue) {
          oldListName = `List #${oldValue.id}`;
        }
      } else if (oldValue) {
        oldListName = String(oldValue);
      }
      
      if (typeof newValue === 'object' && newValue !== null) {
        // Теперь сначала проверяем listTitle, чтобы избежать конфликтов с title задачи
        if ('listTitle' in newValue) {
          newListName = newValue.listTitle;
        } else if ('title' in newValue && field === "listId") {
          newListName = newValue.title;
        } else if ('name' in newValue) {
          newListName = newValue.name;
        } else if ('id' in newValue) {
          newListName = `List #${newValue.id}`;
        }
      } else if (newValue) {
        newListName = String(newValue);
      }
      
      // Добавляем проверку для диагностики проблемы
      console.log("Move action values:", {
        taskTitle,
        oldListName,
        newListName,
        oldValue,
        newValue
      });
      
      return `Moved ${formattedEntityType} "${taskTitle}" from "${oldListName}" to "${newListName}"`;
    }
    
    // Direct handling of completion action types from backend
    if (action === "complete") {
      return `Marked ${formattedEntityType} "${entityTitle}" as completed`;
    }
    
    if (action === "incomplete") {
      return `Marked ${formattedEntityType} "${entityTitle}" as incomplete`;
    }
    
    // Special handling for task completion via update
    if ((action === "update" && 
         (field === "isCompleted" || field === "completed" || field === "completion" || field === "status") && 
         (newValue === true || newValue === "completed"))) {
      return `Marked ${formattedEntityType} "${entityTitle}" as completed`;
    }
    
    // Special handling for task incompletion via update
    if ((action === "update" && 
         (field === "isCompleted" || field === "completed" || field === "completion" || field === "status") && 
         (newValue === false || newValue === "incomplete" || newValue === "open"))) {
      return `Marked ${formattedEntityType} "${entityTitle}" as incomplete`;
    }
    
    // New special case for entire object comparisons
    if (action === "update" && !field) {
      // Check if the completion status changed in object properties
      const oldCompleted = typeof oldValue === 'object' && oldValue !== null && 'completed' in oldValue ? oldValue.completed : null;
      const newCompleted = typeof newValue === 'object' && newValue !== null && 'completed' in newValue ? newValue.completed : null;
      
      if (oldCompleted !== null && newCompleted !== null && oldCompleted !== newCompleted) {
        return newCompleted ? 
          `Marked ${formattedEntityType} "${entityTitle}" as completed` : 
          `Marked ${formattedEntityType} "${entityTitle}" as incomplete`;
      }
    }
    
    switch (action) {
      case "create":
        // Check if we have list info for task creation
        if (entityType.toLowerCase() === "task" && 
            typeof newValue === 'object' && 
            newValue?.listInfo?.title) {
          return `Created new ${formattedEntityType} "${entityTitle}" in ${newValue.listInfo.title}`;
        }
        return `Created new ${formattedEntityType} "${entityTitle}"`;
        
      case "update":
        // If field is null or undefined, try to extract information from the values
        if (!field && (typeof newValue === 'object' || typeof oldValue === 'object')) {
          // Try to determine what changed by comparing objects
          const newKeys = typeof newValue === 'object' && newValue ? Object.keys(newValue) : [];
          const oldKeys = typeof oldValue === 'object' && oldValue ? Object.keys(oldValue) : [];
          
          // Get keys that are in either object - using Array.from() instead of spread operator on Set
          const allKeys = Array.from(new Set([...newKeys, ...oldKeys]));
          
          // Special case for title updates - prioritize this check
          if (
            typeof oldValue === 'object' && 
            typeof newValue === 'object' && 
            oldValue?.title !== newValue?.title
          ) {
            // Используем безопасное преобразование в строку
            return `Renamed ${formattedEntityType} from "${getDisplayValue(oldValue?.title)}" to "${getDisplayValue(newValue?.title)}"`;
          }

          if (allKeys.includes('priority')) {
            const oldPriorityText = getPriorityText(oldValue?.priority);
            const newPriorityText = getPriorityText(newValue?.priority);
            return `Changed priority for ${formattedEntityType} "${entityTitle}" from ${oldPriorityText} to ${newPriorityText}`;
          }
          
          if (allKeys.includes('dueDate')) {
            const oldDate = oldValue?.dueDate ? dayjs(oldValue.dueDate).format("MMM D, YYYY") : "none";
            const newDate = newValue?.dueDate ? dayjs(newValue.dueDate).format("MMM D, YYYY") : "none";
            return `Changed due date for ${formattedEntityType} "${entityTitle}" from ${oldDate} to ${newDate}`;
          }
          
          if (allKeys.includes('listId') || allKeys.includes('parentId')) {
            const listKey = allKeys.includes('listId') ? 'listId' : 'parentId';
            let oldListName = oldValue?.[listKey] ? `List #${oldValue[listKey]}` : "none";
            let newListName = newValue?.[listKey] ? `List #${newValue[listKey]}` : "none";
            
            // Try to get list names if available
            if (typeof oldValue?.[listKey] === 'object') oldListName = oldValue[listKey].name || oldListName;
            if (typeof newValue?.[listKey] === 'object') newListName = newValue[listKey].name || newListName;
            
            return `Moved ${formattedEntityType} "${entityTitle}" from "${oldListName}" to "${newListName}"`;
          }
          
          if (allKeys.length > 0) {
            return `Updated ${allKeys.join(", ")} for ${formattedEntityType} "${entityTitle}"`;
          }
        }

        if (field === "title") {
          // Используем безопасное преобразование в строку
          return `Renamed ${formattedEntityType} from "${getDisplayValue(oldValue)}" to "${getDisplayValue(newValue)}"`;
        } else if (field === "canEdit") {
          const accessType = newValue === true ? "edit" : "read-only";
          return `Changed access for ${formattedEntityType} "${entityTitle}" to ${accessType}`;
        } else if (field === "order" || field === "position") {
          return `Updated order for ${formattedEntityType} "${entityTitle}"`;
        } else if (field === "description") {
          return `Updated description for ${formattedEntityType} "${entityTitle}"`;
        } else if (field === "dueDate") {
          const oldDateStr = oldValue ? dayjs(oldValue).format("MMM D, YYYY") : "none";
          const newDateStr = newValue ? dayjs(newValue).format("MMM D, YYYY") : "none";
          return `Changed due date for ${formattedEntityType} "${entityTitle}" from ${oldDateStr} to ${newDateStr}`;
        } else if (field === "priority") {
          const oldPriorityText = getPriorityText(oldValue);
          const newPriorityText = getPriorityText(newValue);
          return `Changed priority for ${formattedEntityType} "${entityTitle}" from ${oldPriorityText} to ${newPriorityText}`;
        } else if (field === "status" && (newValue !== "completed" && newValue !== "incomplete")) {
          // Only handle status changes that aren't completion/incompletion (handled above)
          return `Changed status of ${formattedEntityType} "${entityTitle}" from "${oldValue || 'none'}" to "${newValue || 'none'}"`;
        } else if (field === "listId" || field === "parentId" || field === "list") {
          // For list changes, try to extract list names when possible
          let oldListName, newListName;
          
          if (typeof oldValue === 'object' && oldValue !== null) {
            oldListName = oldValue.title || oldValue.name || `List #${oldValue.id || "?"}`;
          } else {
            oldListName = oldValue ? `List #${oldValue}` : "none";
          }
          
          if (typeof newValue === 'object' && newValue !== null) {
            newListName = newValue.title || newValue.name || `List #${newValue.id || "?"}`;
          } else {
            newListName = newValue ? `List #${newValue}` : "none";
          }
          
          return `Moved ${formattedEntityType} "${entityTitle}" from "${oldListName}" to "${newListName}"`;
        } else if (field === "assignedTo" || field === "assignedToId") {
          // For assignment changes
          const oldUsername = typeof oldValue === 'object' && oldValue?.name ? oldValue.name : (oldValue || "nobody");
          const newUsername = typeof newValue === 'object' && newValue?.name ? newValue.name : (newValue || "nobody");
          return `Reassigned ${formattedEntityType} "${entityTitle}" from ${oldUsername} to ${newUsername}`;
        } else if (field === "isCompleted" || field === "completed" || field === "completion") {
          // This should be caught by the special handling above, but just in case
          return newValue 
            ? `Marked ${formattedEntityType} "${entityTitle}" as completed` 
            : `Marked ${formattedEntityType} "${entityTitle}" as incomplete`;
        } else if (field === "tags") {
          return `Updated tags for ${formattedEntityType} "${entityTitle}"`;
        } else if (field === "color") {
          return `Changed color for ${formattedEntityType} "${entityTitle}" from ${oldValue || "default"} to ${newValue || "default"}`;
        } else if (field === "startDate") {
          const oldDateStr = oldValue ? dayjs(oldValue).format("MMM D, YYYY") : "none";
          const newDateStr = newValue ? dayjs(newValue).format("MMM D, YYYY") : "none";
          return `Changed start date for ${formattedEntityType} "${entityTitle}" from ${oldDateStr} to ${newDateStr}`;
        } else if (field === "reminder") {
          return `Updated reminder settings for ${formattedEntityType} "${entityTitle}"`;
        } else if (field === "repeat" || field === "recurrence") {
          return `Updated recurrence settings for ${formattedEntityType} "${entityTitle}"`;
        } else if (field === "notes" || field === "comment") {
          return `Updated notes for ${formattedEntityType} "${entityTitle}"`;
        }
        
        // More informative fallback - show the field name if available
        return field 
          ? `Updated ${field} for ${formattedEntityType} "${entityTitle}" from "${oldValue}" to "${newValue}"` 
          : `Updated properties for ${formattedEntityType} "${entityTitle}"`;
      
      case "delete":
        return `Deleted ${formattedEntityType} "${entityTitle}"`;
        
      case "import":
        return `Imported ${formattedEntityType} "${entityTitle}"`;
        
      case "share":
        return `Created sharing link for ${formattedEntityType} "${entityTitle}"`;
        
      case "access":
        return `Modified access settings for ${formattedEntityType} "${entityTitle}"`;
        
      case "move":
        // This case is now handled separately at the top of the function
        return `Moved ${formattedEntityType} "${entityTitle}" to another list`;
        
      case "reorder":
        return `Reorganized ${formattedEntityType}s`;
        
      default:
        return `Modified ${formattedEntityType} "${entityTitle}"`;
    }
  };

  const groupedHistory = groupHistoryByDate();
  const sortedDates = Object.keys(groupedHistory).sort().reverse();

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title="Activity History"
      className="max-w-2xl" // Make modal twice as wide - using Tailwind's max-w-4xl instead of default max-w-md
    >
      <div 
        className="max-h-[70vh] overflow-y-auto px-4 styled-scrollbar" 
        style={{
          // Стилизация скроллбара для WebKit-based браузеров (Chrome, Safari, новые версии Edge)
          scrollbarWidth: 'thin', // Для Firefox
          scrollbarColor: 'rgba(156, 163, 175, 0.5) transparent', // Для Firefox
        }}
      > 
        <style jsx>{`
          .styled-scrollbar::-webkit-scrollbar {
            width: 6px;
            height: 6px;
          }
          
          .styled-scrollbar::-webkit-scrollbar-track {
            background: transparent;
            border-radius: 10px;
            margin: 2px;
          }
          
          .styled-scrollbar::-webkit-scrollbar-thumb {
            background: rgba(156, 163, 175, 0.5);
            border-radius: 10px;
            transition: background 0.2s ease;
          }
          
          .styled-scrollbar::-webkit-scrollbar-thumb:hover {
            background: rgba(156, 163, 175, 0.7);
          }
          
          .styled-scrollbar::-webkit-scrollbar-corner {
            background: transparent;
          }
        `}</style>
        {loading ? (
          <div className="py-8 text-center">Loading history...</div>
        ) : error ? (
          <div className="py-8 text-center text-red-500">{error}</div>
        ) : history.length === 0 ? (
          <div className="py-8 text-center text-gray-500">No activity history found</div>
        ) : (
          sortedDates.map((date) => (
            <div key={date} className="mb-6">
              <h3 className="mb-3 text-gray-400">
                {formatDateHeader(date)}
              </h3>
              <div className="space-y-3">
                {groupedHistory[date].map((entry) => (
                  <div key={entry.id} className="border-b border-gray-200 pb-3">
                    <div className="flex items-start">
                      <div className="mr-3 w-6 h-6 flex items-center justify-center">
                        {getEntityIcon(entry.entityType)}
                      </div>
                      <div className="flex-1">
                        <p className="mb-1 text-sm">{formatActionText(entry)}</p> {/* Добавлен класс text-sm */}
                        <p className="text-xs text-gray-500"> {/* Changed from text-sm to text-xs */}
                          {dayjs(entry.timestamp).format("HH:mm")}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
};

export default HistoryModal;
