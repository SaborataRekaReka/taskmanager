import React from 'react';

interface AddSubtaskButtonProps {
  onClick: (e: React.MouseEvent) => void;
}

const AddSubtaskButton: React.FC<AddSubtaskButtonProps> = ({ onClick }) => {
  return (
    <span 
      className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-gray-200 mr-2 cursor-pointer hover:bg-gray-300"
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      title="Добавить подзадачу"
    >
      <svg 
        className="w-3 h-3 text-gray-500" 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24" 
        xmlns="http://www.w3.org/2000/svg"
      >
        <path 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          strokeWidth={2} 
          d="M12 6v6m0 0v6m0-6h6m-6 0H6"
        />
      </svg>
    </span>
  );
};

export default AddSubtaskButton;
