"use client";

import React, { memo } from 'react';
import { ListIcon } from './ListIcon';

interface ListItemIconButtonProps {
  icon?: string;
  canEdit: boolean;
  onIconClick: (e: React.MouseEvent) => void;
}

export const ListItemIconButton = memo(function ListItemIconButton({
  icon,
  canEdit,
  onIconClick
}: ListItemIconButtonProps) {
  if (canEdit) {
    return (
      <button
        onClick={onIconClick}
        className="p-2 flex items-center justify-center"
      >
        <ListIcon icon={icon} />
      </button>
    );
  }
  
  return (
    <div className="p-2 flex items-center justify-center">
      <ListIcon icon={icon} />
    </div>
  );
});

export default ListItemIconButton;
