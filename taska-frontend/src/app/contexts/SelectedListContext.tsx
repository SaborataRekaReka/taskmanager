"use client";

import React, { createContext, useContext, useState } from "react";

interface SelectedListContextType {
  selectedListId: string | null;
  setSelectedListId: (id: string | null) => void;
  isListsPage: boolean;
}

const SelectedListContext = createContext<SelectedListContextType | undefined>(undefined);

export function SelectedListProvider({ children }: { children: React.ReactNode }) {
  // No longer use localStorage for initialization
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  
  // Get current pathname for determining if we're on a lists page
  const pathname = typeof window !== "undefined" ? window.location.pathname : "";
  const isListsPage = pathname.startsWith("/lists/");

  return (
    <SelectedListContext.Provider
      value={{
        selectedListId,
        setSelectedListId,
        isListsPage,
      }}
    >
      {children}
    </SelectedListContext.Provider>
  );
}

export function useSelectedList() {
  const context = useContext(SelectedListContext);
  if (!context) {
    throw new Error("useSelectedList must be used within a SelectedListProvider");
  }
  return context;
}
