import React from 'react';
import NavItem from '../NavItem';
import Link from 'next/link';

interface OverviewSectionProps {
  collapsed: boolean;
  selectedSection?: 'dashboard' | 'myday' | 'lists' | null;
  onDashboardSelect?: () => void;
  onMyDaySelect?: () => void;
}

const OverviewSection: React.FC<OverviewSectionProps> = ({ 
  collapsed,
  selectedSection,
  onDashboardSelect,
  onMyDaySelect
}) => {
  const handleDashboardClick = () => {
    if (onDashboardSelect) {
      onDashboardSelect();
    }
  };

  return (
    <div>
      <div className={`h-4 mb-0 flex items-center ${collapsed ? 'justify-center' : 'justify-between pl-4'}`}>
        {!collapsed && (
          <span className="text-xs text-gray-400 font-light">
            Overview
          </span>
        )}
      </div>
      <div className={`flex flex-col ${collapsed ? 'items-center' : ''}`}>
        <div 
          onClick={handleDashboardClick}
          className="w-full cursor-pointer"
        >
          <NavItem
            title="Dashboard"
            icon="dashboard"
            collapsed={collapsed}
          />
        </div>
        
        <div onClick={onMyDaySelect}>
          <NavItem
            title="My Day"
            icon="myday"
            collapsed={collapsed}
          />
        </div>
      </div>
    </div>
  );
};

export default OverviewSection;
