import { useState, useEffect } from 'react';

export function useSidebarState() {
  const [collapsed, setCollapsed] = useState<boolean>(true);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebarCollapsed');
      setCollapsed(saved ? saved === 'true' : true);
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (isLoaded && typeof window !== 'undefined') {
      localStorage.setItem('sidebarCollapsed', String(collapsed));
    }
  }, [collapsed, isLoaded]);

  return [collapsed, setCollapsed] as const;
}
