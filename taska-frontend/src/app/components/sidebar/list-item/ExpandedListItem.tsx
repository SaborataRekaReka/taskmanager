"use client";

import React, { memo, ForwardedRef, RefObject } from 'react';
import { ListItemIconButton } from './ListItemIconButton';
import { ListItemTitle } from './ListItemTitle';
import { ListItemMenu } from './ListItemMenu';
import { List } from '../../../types/List';

interface ExpandedListItemProps {
  list: List;
  editableRef: RefObject<HTMLSpanElement>; // Исправляем тип
  isEditing: boolean;
  isTemporary?: boolean;
  isOwner: boolean;
  canEdit: boolean;
  isHovered: boolean;
  isDragging: boolean;
  isMenuOpen: boolean;
  menuPosition: { x: number; y: number };
  onBlur: (e: React.FocusEvent<HTMLSpanElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLSpanElement>) => void;
  onIconClick: (e: React.MouseEvent) => void;
  onMenuOpen: (e: React.MouseEvent) => void;
  onMenuClose: () => void;
  onShareClick: () => void;
  onRenameClick: () => void;
  onDeleteClick: () => void;
}

export const ExpandedListItem = memo(function ExpandedListItem({
  list,
  editableRef,
  isEditing,
  isTemporary = false,
  isOwner,
  canEdit,
  isHovered,
  isDragging,
  isMenuOpen,
  menuPosition,
  onBlur,
  onKeyDown,
  onIconClick,
  onMenuOpen,
  onMenuClose,
  onShareClick,
  onRenameClick,
  onDeleteClick
}: ExpandedListItemProps) {
  return (
    <>
      <div className="flex items-center flex-grow min-w-0">
        <div className="flex-shrink-0 flex items-center justify-center w-[36px]">
          <ListItemIconButton 
            icon={list.icon} 
            canEdit={canEdit} 
            onIconClick={onIconClick} 
          />
        </div>
        
        <ListItemTitle
          ref={editableRef as ForwardedRef<HTMLSpanElement>} // Используем приведение типов через as
          title={list.title}
          isEditing={isEditing}
          isTemporary={isTemporary}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
        />
      </div>
      <div className="flex-shrink-0 flex items-center gap-0">
        <ListItemMenu
          isButtonVisible={isHovered && !isDragging}
          isMenuOpen={isMenuOpen}
          isOwner={isOwner}
          canEdit={canEdit}
          list={list}
          menuPosition={menuPosition}
          onMenuOpen={onMenuOpen}
          onMenuClose={onMenuClose}
          onShareClick={onShareClick}
          onRenameClick={onRenameClick}
          onDeleteClick={onDeleteClick}
        />
      </div>
    </>
  );
});

export default ExpandedListItem;
