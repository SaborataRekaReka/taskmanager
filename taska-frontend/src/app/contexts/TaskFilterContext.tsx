"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';

interface TaskFilterContextType {
  filterListId: string | null;
  setFilterListId: (id: string | null) => void;
  resetFilters: () => void;
}

const TaskFilterContext = createContext<TaskFilterContextType | undefined>(undefined);

export function TaskFilterProvider({ children }: { children: React.ReactNode }) {
  const [filterListId, setFilterListId] = useState<string | null>(null);
  const pathname = usePathname();
  
  // Reset filters when navigating between different task pages
  useEffect(() => {
    if (pathname && pathname.startsWith('/tasks/')) {
      resetFilters();
    }
  }, [pathname]);
  
  const resetFilters = () => {
    setFilterListId(null);
  };
  
  return (
    <TaskFilterContext.Provider value={{ 
      filterListId, 
      setFilterListId, 
      resetFilters 
    }}>
      {children}
    </TaskFilterContext.Provider>
  );
}

export function useTaskFilter() {
  const context = useContext(TaskFilterContext);
  if (!context) {
    throw new Error('useTaskFilter must be used within a TaskFilterProvider');
  }
  return context;
}
