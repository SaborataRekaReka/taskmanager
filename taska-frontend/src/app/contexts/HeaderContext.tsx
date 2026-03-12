"use client";

import React, { createContext, useContext, useState } from "react";

/**
 * Тип данных для секции (breadcrumbs).
 * При желании можно ещё что-то добавить.
 */
interface Section {
  main: string;
  sub: string;
  showFilters?: boolean; // Опциональное свойство для управления видимостью фильтров
}

interface HeaderContextValue {
  section: Section;
  setSection: (s: Section) => void;
}

const HeaderContext = createContext<HeaderContextValue | undefined>(undefined);

export function HeaderProvider({ children }: { children: React.ReactNode }) {
  // По умолчанию, пусть будет "Loading..." и фильтры видимы
  const [section, setSection] = useState<Section>({ 
    main: "Loading...", 
    sub: "",
    showFilters: true // По умолчанию фильтры показываются
  });

  return (
    <HeaderContext.Provider value={{ section, setSection }}>
      {children}
    </HeaderContext.Provider>
  );
}

export function useHeaderSection() {
  const context = useContext(HeaderContext);
  if (!context) {
    throw new Error("useHeaderSection must be used within a HeaderProvider");
  }
  return context;
}
