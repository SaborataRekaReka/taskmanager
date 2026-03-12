"use client";

import React, { createContext, useContext, useState, useCallback, ReactNode, useMemo, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { List } from '../types/List';
import { generateSlug, normalizeSlug } from '../utils/slugUtils';
import { slugify } from "../../utils/slugify";

// Генерируем уникальный slug без ID в URL
function createSlug(title: string, id: string | number) {
  // Преобразуем название в формат для URL
  const baseSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9а-я]+/g, '-') // Заменяем спецсимволы на дефисы, включая кириллицу
    .replace(/(^-|-$)/g, '') // Убираем дефисы в начале и конце
    || 'untitled'; // Если пустое название
  
  // Возвращаем только slug без ID
  return baseSlug;
}

// Мапа соответствия slug -> ID для быстрого поиска
let slugToIdMap = new Map<string, string>();

interface ListContextType {
  currentListId: string | null;
  setCurrentListId: (id: string | null) => void;
  selectList: (listId: string | number, updateUrl?: boolean) => void;
  lists: List[];
  setLists: React.Dispatch<React.SetStateAction<List[]>>;
  currentList: List | undefined;
  getListIdBySlug: (slug: string) => string | null;
}

const ListContext = createContext<ListContextType | undefined>(undefined);

export function ListProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [currentListId, setCurrentListId] = useState<string | null>(null);
  const [lists, setLists] = useState<List[]>([]);
  const [isNavigating, setIsNavigating] = useState(false);
  const navigationLock = useRef(false); // Добавляем блокировку навигации
  
  // Избегаем лишних обновлений, когда URL уже совпадает
  const lastUrlUpdateRef = useRef('');

  // Обновляем мапу при изменении списков
  useEffect(() => {
    slugToIdMap.clear();
    lists.forEach(list => {
      const slug = createSlug(list.title || '', list.id);
      slugToIdMap.set(slug, list.id.toString());
    });
  }, [lists]);
  
  // Улучшенная функция для поиска ID списка по slug
  const getListIdBySlug = useCallback((slug: string) => {
    if (!slug) return null;
    
    // Проверяем сначала точное соответствие
    const listWithExactSlug = lists.find(list => {
      const listSlug = slugify(list.title);
      return listSlug === slug;
    });
    
    if (listWithExactSlug) {
      return listWithExactSlug.id.toString();
    }
    
    return null;
  }, [lists]);

  // Get the current list object based on currentListId
  const currentList = useMemo(() => {
    return lists.find(list => list.id.toString() === currentListId);
  }, [lists, currentListId]);

  // Исправляем логику определения ID списка из URL при загрузке
  useEffect(() => {
    if (pathname && lists.length > 0) {
      const match = pathname.match(/\/lists\/([^\/]+)/);
      if (match && match[1]) {
        const slug = match[1];
        const listId = getListIdBySlug(slug);
        
        if (listId && listId !== currentListId) {
          console.log(`Setting currentListId from URL: ${listId} (slug: ${slug})`);
          setCurrentListId(listId);
        }
      }
    }
  }, [pathname, getListIdBySlug, lists, currentListId]);

  // Исправленная функция selectList с проверкой существования списка
  const selectList = useCallback((listId: string | number, updateUrl = true) => {
    const id = String(listId);
    
    // Проверка на валидный ID
    if (id === "-1" || id === "null" || id === "undefined") {
      setCurrentListId(null);
      return;
    }
    
    // Если уже выбран этот список или происходит навигация, ничего не делаем
    if (currentListId === id || isNavigating) {
      console.log(`[ListContext] Already selecting listId ${id} or navigation in progress`);
      return;
    }
    
    // Находим список по ID
    const list = lists.find(l => l.id.toString() === id);
    
    // Если список не найден, выводим предупреждение и прекращаем выполнение
    if (!list) {
      console.warn(`[ListContext] List with ID ${id} not found. Ignoring navigation.`);
      return;
    }
    
    // Устанавливаем новый ID списка только если список существует
    console.log(`[ListContext] Selecting list ID: ${id}`);
    setCurrentListId(id);
    setIsNavigating(true);
    
    if (updateUrl) {
      const slug = createSlug(list.title || '', list.id);
      const newUrl = `/lists/${slug}`;
      
      console.log(`[ListContext] Updating URL to: ${newUrl}`);
      
      // Принудительный переход на новый URL
      router.push(newUrl);
      
      // Сбрасываем флаг навигации через небольшое время
      setTimeout(() => {
        setIsNavigating(false);
      }, 200);
    } else {
      setIsNavigating(false);
    }
  }, [router, currentListId, isNavigating, lists]);

  // Обновляем URL при изменении названия текущего списка
  useEffect(() => {
    if (currentListId && currentList && !isNavigating && window.location.pathname.startsWith('/lists/')) {
      const newSlug = createSlug(currentList.title || '', currentList.id);
      const currentPath = window.location.pathname;
      const newPath = `/lists/${newSlug}`;
      
      // Обновляем URL только если он действительно изменился
      if (currentPath !== newPath && lastUrlUpdateRef.current !== newPath) {
        window.history.replaceState({}, '', newPath);
        lastUrlUpdateRef.current = newPath;
      }
    }
  }, [currentListId, currentList?.title, isNavigating]);

  // В useEffect контекста
  useEffect(() => {
    console.log(`🌍 [LISTS CONTEXT] LISTS UPDATED IN CONTEXT`, {
      listsCount: lists.length,
      lists: lists.map(l => ({ id: l.id, order: l.order }))
    });
    
    // Слушатель для синхронизации с другими компонентами
    const handleListsUpdated = (event: Event) => {
      const customEvent = event as CustomEvent;
      console.log(`🔄 [LISTS CONTEXT] RECEIVED CUSTOM EVENT`, {
        detail: customEvent.detail
      });
      
      if (customEvent.detail?.lists) {
        console.log(`✅ [LISTS CONTEXT] UPDATING LISTS FROM EVENT`);
        setLists(customEvent.detail.lists);
      }
    };
    
    window.addEventListener('lists-updated', handleListsUpdated);
    return () => {
      window.removeEventListener('lists-updated', handleListsUpdated);
    };
  }, [lists]);

  const value = useMemo(() => ({
    currentListId,
    setCurrentListId,
    selectList,
    lists,
    setLists,
    currentList,
    getListIdBySlug
  }), [currentListId, selectList, lists, currentList, getListIdBySlug]);

  return (
    <ListContext.Provider value={value}>
      {children}
    </ListContext.Provider>
  );
}

export function useListContext() {
  const context = useContext(ListContext);
  if (context === undefined) {
    throw new Error('useListContext must be used within a ListProvider');
  }
  return context;
}
