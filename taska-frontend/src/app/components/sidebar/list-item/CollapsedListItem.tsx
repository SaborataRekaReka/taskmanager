"use client";

import React, { memo } from 'react';
import { ListItemIconButton } from './ListItemIconButton';

interface CollapsedListItemProps {
  icon?: string;
  canEdit: boolean; // Этот тип остается как boolean (без undefined)
  onIconClick: (e: React.MouseEvent) => void;
}

export const CollapsedListItem = memo(function CollapsedListItem({
  icon,
  canEdit,
  onIconClick
}: CollapsedListItemProps) {
  return (
    <div className="flex-shrink-0 flex items-center justify-center w-full">
      <ListItemIconButton 
        icon={icon} 
        canEdit={canEdit} 
        onIconClick={onIconClick} 
      />
    </div>
  );
});

export default CollapsedListItem;
