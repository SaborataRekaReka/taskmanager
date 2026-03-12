"use client";

import React, { createContext, useContext, useEffect } from "react";
import { usePersistentTasks } from "../contexts/PersistentTasksContext";

/**
 * Типы фильтров. 
 * Оставим их на случай, если у вас в коде где-то используются эти enum-значения.
 */
export type FilterType = "BY_LIST" | "IMPORTANT" | "SCHEDULED" | "COMPLETED" | "ALL_TASKS" | null;

interface FilterContextValue {
  currentFilter: string; // Наше "selectedFilter" из PersistentTasksContext
  setFilter: (filterValue: string) => void; // "setSelectedFilter"
}

const FilterContext = createContext<FilterContextValue | undefined>(undefined);

export const FilterProvider = ({ children }: { children: React.ReactNode }) => {
  /**
   * Use PersistentTasksContext for filter state
   */
  const { selectedFilter, setSelectedFilter } = usePersistentTasks();

  // Debug log to verify filter changes
  useEffect(() => {
    console.log("Filter changed to:", selectedFilter);
  }, [selectedFilter]);

  const value: FilterContextValue = {
    currentFilter: selectedFilter,
    setFilter: setSelectedFilter,
  };

  return (
    <FilterContext.Provider value={value}>
      {children}
    </FilterContext.Provider>
  );
};

export function useFilterContext() {
  const context = useContext(FilterContext);
  if (!context) {
    throw new Error("useFilterContext must be used within a FilterProvider");
  }
  return context;
}
