"use client";

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface TaskModalsContextType {
  openCalendarTaskId: string | null;
  openPriorityMenuTaskId: string | null;
  openListMenuTaskId: string | null;
  openTaskMenuId: string | null;
  setCalendarOpen: (taskId: string | null, position?: {x: number, y: number}) => void;
  setPriorityMenuOpen: (taskId: string | null, position?: {x: number, y: number}) => void;
  setListMenuOpen: (taskId: string | null) => void;
  setTaskMenuOpen: (taskId: string | null) => void;
  calendarPosition: {x: number, y: number};
  priorityMenuPosition: {x: number, y: number};
}

const TaskModalsContext = createContext<TaskModalsContextType | undefined>(undefined);

export function TaskModalsProvider({ children }: { children: ReactNode }) {
  const [openCalendarTaskId, setOpenCalendarTaskId] = useState<string | null>(null);
  const [openPriorityMenuTaskId, setOpenPriorityMenuTaskId] = useState<string | null>(null);
  const [openListMenuTaskId, setOpenListMenuTaskId] = useState<string | null>(null);
  const [openTaskMenuId, setOpenTaskMenuId] = useState<string | null>(null);
  const [calendarPosition, setCalendarPosition] = useState({ x: 0, y: 0 });
  const [priorityMenuPosition, setPriorityMenuPosition] = useState({ x: 0, y: 0 });

  const setCalendarOpen = useCallback((taskId: string | null, position?: {x: number, y: number}) => {
    setOpenCalendarTaskId(taskId);
    if (position) setCalendarPosition(position);
  }, []);

  const setPriorityMenuOpen = useCallback((taskId: string | null, position?: {x: number, y: number}) => {
    setOpenPriorityMenuTaskId(taskId);
    if (position) setPriorityMenuPosition(position);
  }, []);

  const setListMenuOpen = useCallback((taskId: string | null) => {
    setOpenListMenuTaskId(taskId);
  }, []);

  const setTaskMenuOpen = useCallback((taskId: string | null) => {
    setOpenTaskMenuId(taskId);
  }, []);

  return (
    <TaskModalsContext.Provider value={{
      openCalendarTaskId,
      openPriorityMenuTaskId,
      openListMenuTaskId,
      openTaskMenuId,
      setCalendarOpen,
      setPriorityMenuOpen,
      setListMenuOpen,
      setTaskMenuOpen,
      calendarPosition,
      priorityMenuPosition,
    }}>
      {children}
    </TaskModalsContext.Provider>
  );
}

export function useTaskModals() {
  const context = useContext(TaskModalsContext);
  if (context === undefined) {
    throw new Error('useTaskModals must be used within a TaskModalsProvider');
  }
  return context;
}
