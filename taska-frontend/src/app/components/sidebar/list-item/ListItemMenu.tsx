"use client";

import React, { memo, useCallback } from 'react';
import Image from 'next/image';
import DropdownMenu, { DropdownMenuItem } from '../../../components/UI/DropdownMenu';
import { List } from '../../../types/List';

interface ListItemMenuProps {
  isButtonVisible: boolean;
  isMenuOpen: boolean;
  isOwner: boolean;
  canEdit: boolean;
  list: List;
  menuPosition: { x: number; y: number };
  onMenuOpen: (e: React.MouseEvent) => void; 
  onMenuClose: () => void;
  onShareClick: () => void;
  onRenameClick: () => void;
  onDeleteClick: () => void;
}

export const ListItemMenu = memo(function ListItemMenu({
  isButtonVisible,
  isMenuOpen,
  isOwner,
  canEdit,
  list,
  menuPosition,
  onMenuOpen,
  onMenuClose,
  onShareClick,
  onRenameClick,
  onDeleteClick
}: ListItemMenuProps) {
  // Собираем пункты меню с учетом прав пользователя
  const menuItems = [
    // Share Settings только для владельца
    ...(isOwner ? [{
      id: 'share',
      label: 'Share Settings',
      icon: '/share.svg',
      onClick: () => {
        onShareClick();
        onMenuClose();
      }
    }] : []),
    
    // Rename только для тех, кто может редактировать
    ...(canEdit ? [{
      id: 'rename',
      label: 'Rename',
      icon: '/edit.svg',
      onClick: () => {
        onRenameClick();
        onMenuClose();
      }
    }] : []),
    
    // Delete только для владельца и если не дефолтный список
    ...(isOwner && !list.isDefault ? [{
      id: 'delete',
      label: 'Delete',
      icon: '/trash.svg',
      onClick: () => {
        onDeleteClick();
        onMenuClose();
      }
    }] : [])
  ];

  // Prevent menu button click from propagating to container
  const handleMenuButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onMenuOpen(e);
  };

  return (
    <>
      {isButtonVisible && (
        <button 
          onClick={handleMenuButtonClick} 
          className="p-1 share-button" // Add share-button class to help identify this element
        >
          <Image
            src="/three-dots.svg"
            alt="List menu"
            width={12}
            height={12}
            className="w-3 h-3"
          />
        </button>
      )}
      
      <DropdownMenu
        isOpen={isMenuOpen}
        onClose={onMenuClose}
        items={menuItems}
        style={{
          position: 'absolute',
          top: menuPosition.y,
          left: menuPosition.x,
          zIndex: 50,
        }}
        // Удаляем проп className, вызывающий ошибку
        // className="share-button" 
        data-element="list-menu" // Вместо этого используем data-атрибут, если он нужен
      />
    </>
  );
});

export default ListItemMenu;
