import { useRef, useEffect, useMemo } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { DraggableAttributes } from '@dnd-kit/core';
import type { SyntheticListenerMap } from '@dnd-kit/core/dist/hooks/utilities';

interface UseListItemProps {
  id: number;
  isEditing: boolean;
  order?: number;
}

interface UseListItemReturn {
  // Оставляем правильный тип для интерфейса
  editableRef: React.RefObject<HTMLSpanElement>;
  setNodeRef: (node: HTMLElement | null) => void;
  style: {
    transform: string | undefined;
    transition: string | undefined;
    opacity: number;
  };
  attributes: DraggableAttributes;
  listeners: SyntheticListenerMap | undefined;
  isDragging: boolean;
}

export const useListItem = ({ id, isEditing, order }: UseListItemProps): UseListItemReturn => {
  // useRef всегда создает объект с типом React.RefObject<HTMLSpanElement | null>
  const editableRef = useRef<HTMLSpanElement>(null);
  
  const prevOrder = useRef(order);
  
  const sortableId = useMemo(() => id, [id]);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sortableId });
  
  useEffect(() => {
    if (prevOrder.current !== order) {
      console.log(`🔄 LIST ITEM ORDER CHANGED: ${id} - ${prevOrder.current} -> ${order}`);
      prevOrder.current = order;
    }
  }, [id, order]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  useEffect(() => {
    if (isEditing && editableRef.current) {
      editableRef.current.focus();
      const range = document.createRange();
      range.selectNodeContents(editableRef.current);
      range.collapse(false);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
  }, [isEditing]);

  // Используем приведение типов для решения проблемы
  return {
    editableRef: editableRef as React.RefObject<HTMLSpanElement>,
    setNodeRef,
    style,
    attributes,
    listeners,
    isDragging,
  };
};