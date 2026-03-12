"use client";

import React, { forwardRef, ForwardedRef } from 'react';

interface ListItemTitleProps {
  title: string;
  isEditing: boolean;
  isTemporary?: boolean;
  onBlur: (e: React.FocusEvent<HTMLSpanElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLSpanElement>) => void;
}

export const ListItemTitle = forwardRef(function ListItemTitle(
  { title, isEditing, isTemporary = false, onBlur, onKeyDown }: ListItemTitleProps,
  ref: ForwardedRef<HTMLSpanElement>
) {
  return (
    <span
      ref={ref}
      contentEditable={isEditing}
      suppressContentEditableWarning
      data-placeholder="New List"
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      style={{
        maskImage: isEditing ? 'none' : 'linear-gradient(90deg, #000, #000 84%, transparent 95%, transparent)',
        WebkitMaskImage: isEditing ? 'none' : 'linear-gradient(90deg, #000, #000 84%, transparent 95%, transparent)',
        overflowX: isEditing ? 'auto' : 'hidden',
        overflowY: 'hidden',
        maxWidth: '100%'
      }}
      className={`
        outline-none text-sm text-gray-900 whitespace-nowrap block w-full
        empty:before:content-[attr(data-placeholder)]
        empty:before:text-gray-400
        empty:before:pointer-events-none
        relative
        ${isTemporary ? 'text-gray-600' : ''}
        scrollbar-none
      `}
    >
      {title}
    </span>
  );
});

export default ListItemTitle;
