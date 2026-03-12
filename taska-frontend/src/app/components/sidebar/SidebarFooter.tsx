import React from 'react';
import Image from 'next/image';
import UserProfile from './UserProfile';

interface SidebarFooterProps {
  collapsed: boolean;
  email: string;
}

const SidebarFooter: React.FC<SidebarFooterProps> = ({ collapsed, email }) => {
  return (
    <div className={`p-4 flex flex-col gap-1 ${collapsed ? 'items-center' : ''}`}>
      {!collapsed && (
        <UserProfile 
          email={email} 
          collapsed={collapsed}
        />
      )}
      <button
        className={`
          bg-black text-white text-sm font-medium
          transition-all duration-500 ease-in-out
          hover:bg-gray-900 flex items-center justify-center
          ${collapsed 
            ? 'rounded-full w-10 h-10 min-w-[40px] p-0 mx-auto' 
            : 'rounded-xl w-full py-2.5'}
        `}
      >
        <div className={`
          absolute flex items-center justify-center
          transition-all duration-500 ease-in-out
          ${collapsed ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}
        `}>
          <Image
            src="/ai.svg"
            alt="AI upgrade"
            width={16}
            height={16}
            className="w-4 h-4 brightness-0 invert"
          />
        </div>
        <span className={`
          transition-all duration-500 ease-in-out
          ${collapsed ? 'opacity-0' : 'opacity-100'}
        `}>
          Upgrade
        </span>
      </button>
    </div>
  );
};

export default SidebarFooter;
