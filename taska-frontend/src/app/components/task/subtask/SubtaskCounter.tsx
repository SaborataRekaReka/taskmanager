import React from 'react';

interface SubtaskCounterProps {
  count: number;
  isExpanded?: boolean;
  onClick: () => void;
}

const SubtaskCounter: React.FC<SubtaskCounterProps> = ({ count, isExpanded = false, onClick }) => {
  if (count === 0) return null;
  
  return (
    <div 
      className={`ml-7 mt-1 text-xs flex items-center cursor-pointer transition-colors duration-150 ease-in-out ${
        isExpanded 
          ? "text-black hover:text-gray-700" 
          : "text-gray-500 hover:text-gray-700"
      }`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Subtask connection icon */}
      <svg 
        width="14" 
        height="14" 
        viewBox="0 0 17 17" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className="transition-all duration-150 ease-in-out mr-1"
      >
        <path 
          d="M11.6073 11.852L7.8343 11.809C6.1473 11.809 4.7793 10.483 4.7793 8.853L4.8243 1.875M14.1703 11.809C14.1703 12.449 13.6283 13.001 12.9213 13.001C12.2143 13.001 11.6723 12.45 11.6723 11.809C11.6723 11.168 12.2143 10.616 12.9213 10.616C13.6283 10.616 14.1703 11.168 14.1703 11.809Z" 
          stroke={isExpanded ? "currentColor" : "#CBCDD6"} 
          strokeWidth="1.2"
          className="transition-all duration-150 ease-in-out"
        />
        <path 
          d="M5.03516 5.41003L11.4412 5.42103" 
          stroke={isExpanded ? "currentColor" : "#CBCDD6"} 
          strokeWidth="1.2" 
          strokeLinecap="square"
          className="transition-all duration-150 ease-in-out"
        />
        <path 
          d="M14.1709 5.65697C14.1709 6.29797 13.6289 6.84897 12.9219 6.84897C12.2149 6.84897 11.6729 6.29897 11.6729 5.65697C11.6729 5.01597 12.2149 4.46497 12.9219 4.46497C13.6289 4.46497 14.1709 5.01597 14.1709 5.65697Z" 
          stroke={isExpanded ? "currentColor" : "#CBCDD6"} 
          strokeWidth="1.2"
          className="transition-all duration-150 ease-in-out"
        />
      </svg>
      
      <span className="transition-all duration-150 ease-in-out ml-1">
        {count} {count === 1 ? 'subtask' : 'subtasks'}
      </span>
    </div>
  );
};

export default SubtaskCounter;
