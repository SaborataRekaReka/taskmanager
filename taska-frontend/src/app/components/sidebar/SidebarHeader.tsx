import React from 'react';
import Image from 'next/image';

interface SidebarHeaderProps {
  collapsed: boolean;
  toggleCollapse: () => void;
}

const SidebarHeader: React.FC<SidebarHeaderProps> = ({ collapsed, toggleCollapse }) => {
  return (
    <div className="px-4 pt-4">
      <div className={`
        h-8 flex items-center mb-6
        ${collapsed ? 'justify-center' : 'justify-between'}
      `}>
        {!collapsed && (
          <div className="flex-1 pl-4">
            <Image 
              src="/WDUWTD.svg" 
              alt="Taska Logo" 
              width={32} 
              height={32} 
              className="w-20 h-8"
            />
          </div>
        )}
        <div className="w-8 h-8 flex items-center justify-center">
          <button
            onClick={toggleCollapse}
            className="w-8 h-8 flex items-center justify-center hover:opacity-60 transition-all duration-300"
          >
            <Image
              src="/collapse.svg"
              alt="Toggle sidebar"
              width={16}
              height={16}
              className={`w-4 h-4 transition-transform duration-300 ${collapsed ? 'scale-x-[-1]' : ''}`}
            />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SidebarHeader;
