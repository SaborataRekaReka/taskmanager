import Image from 'next/image';
import React, { useState } from 'react';
import ProfileMenu from './ProfileMenu';

interface UserProfileProps {
  email: string;
  collapsed: boolean;
}

const UserProfile: React.FC<UserProfileProps> = ({ email, collapsed }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className={`
      w-full flex items-center py-0.5 px-2
      ${collapsed 
        ? 'justify-center w-10 h-10 mx-auto' 
        : 'justify-between'
      }
      hover:bg-gray-100 hover:rounded-md cursor-pointer
    `}>
      <div className="flex items-center gap-3">
        <div className="flex flex-col min-w-0">
          <span className="text-sm text-gray-900 truncate">{email}</span>
          <span className="text-xs text-gray-400 font-light">Free plan</span>
        </div>
      </div>
      
      <div className="flex-shrink-0 relative">
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="p-1 opacity-50 hover:opacity-100 transition-opacity"
        >
          <Image
            src="/profilemenu.svg"
            alt="Profile menu"
            width={12}
            height={12}
            className="w-3 h-3"
          />
        </button>
        <ProfileMenu 
          isOpen={isMenuOpen} 
          onClose={() => setIsMenuOpen(false)} 
        />
      </div>
    </div>
  );
};

export default UserProfile;
