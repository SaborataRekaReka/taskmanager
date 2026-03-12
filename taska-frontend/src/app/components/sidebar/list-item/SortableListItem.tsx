"use client";

import React, { useState, useEffect, useRef, memo, useMemo, useCallback } from 'react';
import { useListItem } from '../../../hooks/useListItem';
import { List } from '../../../types/List';
import { IconPicker } from '../../IconPicker';
import { SharePopup } from '../SharePopup';
import useUser from '../../../services/hooks/useUser';
import { useRouter, usePathname } from 'next/navigation';
import { useListContext } from '../../../contexts/ListContext';
import { CollapsedListItem, ExpandedListItem } from '.';
import { slugify } from "../../../../utils/slugify";

interface SortableListItemProps {
  list: List;
  toggleTrash: (id: number) => void;
  openTrashId: number | null;
  onDelete: (id: number) => void;
  onClickList: (id: number) => void;
  isEditing: boolean;
  onUpdateList: (id: number, newTitle: string, icon?: string) => void;
  collapsed?: boolean;
  privateId: string;
  onListUpdated: (updatedList: List) => void;
  isDraggingLists: boolean;
  isSelected?: boolean;
  isNewlyCreated?: boolean; // Добавляем новый проп для недавно созданных списков
  isTemporary?: boolean; // Новый проп для временных списков
  onCancelCreation?: (id: number) => void; // Новый проп для отмены создания
  onRequestEdit?: (id: number) => void; // Добавляем обратно проп для запроса редактирования
}

export const SortableListItem = memo(function SortableListItem({
  list,
  toggleTrash,
  openTrashId,
  onDelete,
  onClickList,
  isEditing,
  onUpdateList,
  collapsed = false,
  privateId,
  onListUpdated,
  isDraggingLists,
  isSelected = false,
  isNewlyCreated = false,
  isTemporary = false,
  onCancelCreation,
  onRequestEdit, // Добавляем параметр обратно
}: SortableListItemProps) {
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [iconPosition, setIconPosition] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [isSharePopupOpen, setIsSharePopupOpen] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  const { user } = useUser();
  const isOwner = user ? list.userId === user.id : false;
  
  // Исправляем определение canEdit, чтобы гарантировать boolean тип
  const canEdit = isOwner || !!list.canEdit; // Добавляем !! для преобразования undefined в false

  const router = useRouter();
  const pathname = usePathname();
  const { selectList } = useListContext();

  const forceUpdateKey = useMemo(() => `${list.id}-${list.order}`, [list.id, list.order]);

  const componentId = useRef(`list-item-${list.id}-${Math.random().toString(36).substr(2, 5)}`).current;
  const lastOrderRef = useRef(list.order);

  const { editableRef, setNodeRef, style, attributes, listeners, isDragging } =
    useListItem({
      id: list.id,
      isEditing,
      order: list.order,
    });

  useEffect(() => {
    if (lastOrderRef.current !== list.order) {
      console.log(`🔄 [${componentId}] LIST ORDER CHANGED`, { 
        id: list.id,
        title: list.title,
        oldOrder: lastOrderRef.current,
        newOrder: list.order,
      });
      lastOrderRef.current = list.order;
    }
  }, [list.order, list.id, list.title, componentId]);

  useEffect(() => {
    if (isEditing && editableRef.current && isNewlyCreated) {
      const editableElement = editableRef.current;
      editableElement.focus();
      
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(editableElement);
      selection?.removeAllRanges();
      selection?.addRange(range);
      
      return () => {
      };
    }
  }, [isEditing, isNewlyCreated]);

  // Add effect to handle text scrolling during editing
  useEffect(() => {
    if (isEditing && editableRef.current) {
      const handleSelectionChange = () => {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0 && document.activeElement === editableRef.current) {
          // Wait a tiny bit for the cursor to be properly positioned
          setTimeout(() => {
            const editableElement = editableRef.current;
            if (editableElement) {
              const range = selection.getRangeAt(0);
              const tempSpan = document.createElement('span');
              range.insertNode(tempSpan);
              
              // Scroll to make cursor visible (right align)
              const spanRect = tempSpan.getBoundingClientRect();
              editableElement.scrollLeft = Math.max(0, 
                spanRect.left - editableElement.getBoundingClientRect().left - editableElement.clientWidth + 20);
              
              // Remove the temporary span
              tempSpan.parentNode?.removeChild(tempSpan);
              
              // Restore selection
              selection.removeAllRanges();
              selection.addRange(range);
            }
          }, 0);
        }
      };

      document.addEventListener('selectionchange', handleSelectionChange);
      return () => {
        document.removeEventListener('selectionchange', handleSelectionChange);
      };
    }
  }, [isEditing]);

  const handleShareClick = useCallback(() => {
    setIsSharePopupOpen(true);
  }, []);

  const handleContainerClick = (e: React.MouseEvent) => {
    if (isDragging || isNavigating) return;
    
    // Check if the click was on the menu button or dropdown
    const target = e.target as HTMLElement;
    if (target.closest('.share-button') || isMenuOpen) {
      console.log('Menu interaction detected, skipping list click');
      return;
    }
    
    console.log('Container clicked, isEditing:', isEditing, 'list.id:', list.id);
    if (!isEditing) {
      e.preventDefault();
      e.stopPropagation();
      
      setIsNavigating(true);
      setTimeout(() => setIsNavigating(false), 500);
      
      handleClickList();
    }
  };

  const handleClickList = () => {
    if (!isEditing && !isDraggingLists) {
      // Используем slugify для создания консистентного slug
      const slug = slugify(list.title);
      router.push(`/lists/${slug}`);
      onClickList(list.id);
    }
  };

  // Добавляем локальное состояние для иконки
  const [currentIcon, setCurrentIcon] = useState(list.icon);
  
  // Синхронизируем локальное состояние с props при изменении props
  useEffect(() => {
    setCurrentIcon(list.icon);
  }, [list.icon]);

  const handleIconUpdate = async (icon: string) => {
    if (canEdit) {
      console.log('Updating icon for list:', { id: list.id, icon });
      
      // Немедленно обновляем локальное состояние для мгновенной реакции UI
      setCurrentIcon(icon);
      
      // Создаем обновленную копию списка с новой иконкой для оптимистичного обновления
      const updatedList = {
        ...list,
        icon: icon
      };
      
      // Информируем родительский компонент об изменении
      onListUpdated(updatedList);
      
      try {
        // Отправляем запрос на обновление иконки на сервере
        await onUpdateList(list.id, list.title || '', icon);
        console.log('Icon updated successfully');
      } catch (error) {
        console.error('Failed to update icon:', error);
        
        // В случае ошибки возвращаем предыдущую иконку
        setCurrentIcon(list.icon);
        
        // И информируем родительский компонент
        onListUpdated({
          ...list,
          icon: list.icon
        });
      }
    } else {
      console.log('Cannot edit list - no permissions');
    }
  };

  // Добавляем функцию для нормализации строк
  const normalizeString = (str: string): string => {
    // Нормализуем строку - убираем диакритические знаки и приводим к нижнему регистру
    return str.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-zа-яё0-9\u0080-\uFFFF]+/g, '-') // Расширенный диапазон для всех языков
      .replace(/(^-|-$)/g, '')
      || 'untitled';
  };

  const createSlug = (title: string) => {
    return normalizeString(title);
  };
  
  const isSelectedByUrl = useMemo(() => {
    if (!pathname || !pathname.startsWith('/lists/')) return false;
    
    // Декодируем URL перед сравнением
    const encodedUrlSlug = pathname.split('/lists/')[1];
    const urlSlug = decodeURIComponent(encodedUrlSlug);
    
    // Нормализуем оба слага для корректного сравнения
    const normalizedUrlSlug = normalizeString(urlSlug);
    const normalizedListSlug = normalizeString(list.title);
    
    return normalizedUrlSlug === normalizedListSlug;
  }, [pathname, list.title]);
  
  const isFinalSelected = isSelected || isSelectedByUrl;

  const handleBlur = (e: React.FocusEvent<HTMLSpanElement>) => {
    const newTitle = e.currentTarget.textContent?.trim() || '';
    
    const finalTitle = newTitle === '' ? 'New List' : newTitle;
    onUpdateList(list.id, finalTitle);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLSpanElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.blur();
    } else if (e.key === 'Escape' && isTemporary && onCancelCreation) {
      e.preventDefault();
      onCancelCreation(list.id);
    }
  };

  const handleRename = useCallback(() => {
    if (canEdit && onRequestEdit) {
      onRequestEdit(list.id);
    }
  }, [canEdit, list.id, onRequestEdit]);

  const handleDeleteClick = useCallback(() => {
    onDelete(list.id);
  }, [onDelete, list.id]);

  const handleIconClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setIconPosition({ x: rect.left, y: rect.bottom + 5 });
    setIconPickerOpen(true);
  };

  // Логика менеджмента меню
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  
  const handleMenuOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuPosition({ x: rect.left, y: rect.bottom + 5 });
    setIsMenuOpen(true);
  };

  const handleMenuClose = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  return (
    <>
      <div
        ref={setNodeRef}
        style={{
          ...style,
          opacity: isDragging ? 0.5 : 1,
          cursor: isDragging ? 'grabbing' : 'pointer',
        }}
        {...attributes}
        {...listeners}
        className={`
          w-full flex items-center py-0.5
          ${collapsed ? 'justify-center px-0 w-10 h-10 mx-auto' : 'px-2'}
          ${isFinalSelected ? 'bg-gray-100 rounded-md' : ''} 
          ${!isDragging && !isDraggingLists ? 'hover:bg-gray-100 hover:rounded-md' : ''}
          transition-colors duration-200 ease-in-out
        `}
        onMouseEnter={() => {
          if (!isDragging && !isDraggingLists && !isHovered) {
            setIsHovered(true);
          }
        }}
        onMouseLeave={() => {
          if (!isDragging && !isDraggingLists && isHovered) {
            setIsHovered(false);
          }
        }}
        onClick={handleContainerClick}
      >
        {collapsed ? (
          <CollapsedListItem 
            icon={currentIcon} // Используем локальное состояние вместо list.icon
            canEdit={canEdit} // Теперь canEdit - строго boolean
            onIconClick={handleIconClick}
          />
        ) : (
          <ExpandedListItem
            list={{...list, icon: currentIcon}} // Передаем обновленный список с локальной иконкой
            editableRef={editableRef}
            isEditing={isEditing}
            isTemporary={isTemporary}
            isOwner={isOwner}
            canEdit={canEdit} // Теперь canEdit - строго boolean
            isHovered={isHovered}
            isDragging={isDragging}
            isMenuOpen={isMenuOpen}
            menuPosition={menuPosition}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            onIconClick={handleIconClick}
            onMenuOpen={handleMenuOpen}
            onMenuClose={handleMenuClose}
            onShareClick={handleShareClick}
            onRenameClick={handleRename}
            onDeleteClick={handleDeleteClick}
          />
        )}
      </div>

      <SharePopup
        isOpen={isSharePopupOpen}
        onClose={() => setIsSharePopupOpen(false)}
        list={list}
        ownerPrivateId={privateId}
        isOwner={isOwner}
        onListUpdated={onListUpdated}
      />

      {canEdit && (
        <IconPicker
          isOpen={iconPickerOpen}
          onClose={() => setIconPickerOpen(false)}
          onSelect={(icon) => {
            handleIconUpdate(icon);
            setIconPickerOpen(false);
          }}
          position={iconPosition}
        />
      )}
    </>
  );
});

export default SortableListItem;
