"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

interface SidebarContextType {
  collapsed: boolean;
  toggleCollapsed: () => void;
  isLoading: boolean;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebarCollapsed');
      setCollapsed(saved ? saved === 'true' : true);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoading && collapsed !== null && typeof window !== 'undefined') {
      localStorage.setItem('sidebarCollapsed', String(collapsed));
    }
  }, [collapsed, isLoading]);

  const toggleCollapsed = () => setCollapsed(prev => !prev);

  // Don't render children until we have loaded the initial state
  if (isLoading || collapsed === null) {
    return null; // Or a loading spinner if you prefer
  }

  return (
    <SidebarContext.Provider value={{ collapsed, toggleCollapsed, isLoading }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (context === undefined) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
}
