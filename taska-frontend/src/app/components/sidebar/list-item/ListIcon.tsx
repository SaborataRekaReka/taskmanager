"use client";

import React, { memo } from 'react';
import Image from 'next/image';

interface ListIconProps {
  icon?: string;
}

export const ListIcon = memo(function ListIcon({ icon }: ListIconProps) {
  if (!icon) {
    return (
      <Image
        src="/list.svg"
        alt="List icon"
        width={15}
        height={15}
        className="w-[15px] h-[15px]"
      />
    );
  }

  return icon.endsWith('.svg') ? (
    <Image
      src={icon}
      alt="List icon"
      width={15}
      height={15}
      className="w-[15px] h-[15px]"
    />
  ) : (
    <span className="text-base leading-none">{icon}</span>
  );
});

export default ListIcon;
