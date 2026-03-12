"use client";

import React, { useState, ChangeEvent, FocusEvent, useEffect, useRef } from "react";
import Image from "next/image";
import { List as ListType } from "../types/List";
import DropdownMenu from "./UI/DropdownMenu";
import { usePathname } from "next/navigation";

interface FiltersProps {
  onSearch?: (query: string) => void;
  onFilterChange?: (listId: number) => void;
  onSortChange?: () => void;
  totalTasks: number;
  lists?: ListType[];
  hideListFilter?: boolean;
  activeListId?: number;
  searchValue?: string; // Add prop for controlled search value
}

export default function Filters({
  onSearch,
  onFilterChange,
  onSortChange,
  totalTasks,
  lists = [],
  hideListFilter = false,
  activeListId,
  searchValue = "", // Default to empty string
}: FiltersProps) {
  const [isSearching, setIsSearching] = useState<boolean>(!!searchValue);
  const [searchText, setSearchText] = useState<string>(searchValue);
  
  // Update internal state when searchValue prop changes
  useEffect(() => {
    setSearchText(searchValue);
    if (searchValue) {
      setIsSearching(true);
    }
  }, [searchValue]);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0 });
  const filterButtonRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const isListsPage = pathname?.startsWith('/lists/');

  const handleSearchClick = () => {
    setIsSearching(true);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchText(value);
    if (onSearch) {
      onSearch(value);
    }
  };

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    if (e.target.value.trim() === "") {
      setIsSearching(false);
      if (onSearch) {
        onSearch("");
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsSearching(false);
      setSearchText("");
      if (onSearch) {
        onSearch("");
      }
    }
  };

  const toggleDropdownMenu = () => {
    if (!isDropdownOpen && filterButtonRef.current) {
      const rect = filterButtonRef.current.getBoundingClientRect();
      setDropdownPosition({
        x: rect.left,
        y: rect.bottom + 5,
      });
    }
    setIsDropdownOpen(!isDropdownOpen);
  };

  const handleFilterClick = (listId: number) => {
    setIsDropdownOpen(false);

    if (onFilterChange) {
      onFilterChange(listId);
    }
  };

  const getActiveListTitle = () => {
    if (activeListId === undefined) {
      return "All Lists";
    }
    const activeList = lists.find((list) => list.id === activeListId);
    return activeList?.title || "All Lists";
  };

  const dropdownItems = [
    {
      id: "-1",
      label: "All Lists",
      onClick: () => handleFilterClick(-1),
    },
    ...lists.map((list) => ({
      id: list.id.toString(),
      label: list.title || "Untitled",
      onClick: () => handleFilterClick(list.id),
      icon: activeListId === list.id ? "/check.svg" : undefined,
    })),
  ];

  const handleSortClick = () => {
    if (onSortChange) {
      onSortChange();
    }
  };

  return (
    <div className="flex items-center justify-between text-xs mt-2 mb-1 text-[#3C3C3C]">
      <div className="flex items-center">
        <div className="flex items-center bg-white rounded-lg px-3 py-2 mr-6 w-28">
          <div className="flex-shrink-0 w-4 h-4 mr-2">
            <Image
              src="/search.svg"
              alt="Search icon"
              width={16}
              height={16}
              className="w-full h-full"
            />
          </div>
          <div className="flex-grow">
            {isSearching ? (
              <input
                type="text"
                autoFocus
                value={searchText}
                onChange={handleChange}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                placeholder="Search"
                className="bg-transparent text-xs outline-none border-none p-0 m-0 text-black focus:ring-0 focus:outline-none appearance-none w-full"
              />
            ) : (
              <span onClick={handleSearchClick} className="cursor-text">
                Search
              </span>
            )}
          </div>
        </div>

        {!hideListFilter && (
          <>
            <div
              ref={filterButtonRef}
              onClick={toggleDropdownMenu}
              className="flex items-center bg-white rounded-lg px-3 py-2 text-xs cursor-pointer"
            >
              <span
                className={activeListId ? "text-[#3C3C3C]" : "text-[#7F7F7F]"}
              >
                {getActiveListTitle()}
              </span>

              <Image
                src="/chevron-down.svg"
                alt="Dropdown"
                width={12}
                height={12}
                className="ml-2"
              />
            </div>

            <DropdownMenu
              isOpen={isDropdownOpen}
              onClose={() => setIsDropdownOpen(false)}
              items={dropdownItems}
              style={{ position: "fixed", left: dropdownPosition.x, top: dropdownPosition.y }}
              positionClass=""
              iconPosition="right"
            />
          </>
        )}
      </div>

      <div className="flex items-center text-xs cursor-pointer" onClick={handleSortClick}>
        <Image
          src="/sort.svg"
          alt="Sort icon"
          width={16}
          height={16}
          className="w-4 h-4 ml-2"
        />
        <span>Sort</span>
      </div>
    </div>
  );
}
