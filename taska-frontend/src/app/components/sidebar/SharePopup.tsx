import React, { useState, useRef, useEffect, Fragment } from 'react';
import { List } from '../../types/List';
import { Popover, Transition } from '@headlessui/react';
import { useClipboard } from 'use-clipboard-copy';
import Image from 'next/image';

interface SharePopupProps {
    isOpen: boolean;
    onClose: () => void;
    list: List;
    ownerPrivateId: string;
    isOwner: boolean;
    onListUpdated: (updatedList: List) => void;
}

export const SharePopup: React.FC<SharePopupProps> = ({
    isOpen,
    onClose,
    list,
    ownerPrivateId,
    isOwner,
    onListUpdated,
}) => {
    const [canEdit, setCanEdit] = useState<boolean>(list.canEdit || false);
    const [shareLink, setShareLink] = useState<string | undefined>(
        list.shareableLink ? `http://localhost:3000/public-lists/${list.shareableLink}` : undefined
    );
    const { copy, copied } = useClipboard();
    const [isCopyMessageVisible, setIsCopyMessageVisible] = useState(false);
    const [buttonCopied, setButtonCopied] = useState(false);
    const [tooltipVisible, setTooltipVisible] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);

    // Add this line to define isToggleDisabled
    const isToggleDisabled = !isOwner;

    // Generate share link if it doesn't exist
    useEffect(() => {
        async function fetchShareLink() {
            if (!list.shareableLink) {
                try {
                    // Update API endpoint to match backend
                    const response = await fetch(`http://localhost:3001/lists/${list.id}/share`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ privateId: ownerPrivateId }),
                    });
                    if (response.ok) {
                        const data = await response.json();
                        if (data.shareLink) {
                            const fullLink = `http://localhost:3000/public-lists/${data.shareLink}`;
                            setShareLink(fullLink);
                            onListUpdated(data.list);
                        }
                    } else {
                        console.error('Failed to generate share link, status:', response.status);
                    }
                } catch (error) {
                    console.error('Error generating share link:', error);
                }
            }
        }
        if (isOpen) {
            fetchShareLink();
        }
    }, [isOpen, list.shareableLink, list.id, ownerPrivateId, onListUpdated]);

    useEffect(() => {
        if (list.shareableLink) {
            setShareLink(`http://localhost:3000/public-lists/${list.shareableLink}`); // TODO: заменить на актуальный URL
            setCanEdit(list.canEdit || false);
        }
    }, [list]);

    useEffect(() => {
        if (copied) {
            setIsCopyMessageVisible(true);
            const timer = setTimeout(() => {
                setIsCopyMessageVisible(false);
            }, 1500);
            return () => clearTimeout(timer);
        }
    }, [copied]);

    useEffect(() => {
        console.log('SharePopup rendered. isOpen:', isOpen);
    }, [isOpen]);

    // Add logging for isOpen changes
    useEffect(() => {
        console.log('SharePopup isOpen changed:', isOpen);
    }, [isOpen]);

    // Updated handler for canEdit toggle
    const handleCanEditToggle = async (value: boolean) => {
        if (!isOwner) return;
        setCanEdit(value);
        try {
            const updatedList = await updateListShareSettings(list.id, value, ownerPrivateId);
            if (updatedList) {
                onListUpdated(updatedList);
            }
        } catch (error) {
            console.error("Failed to update list share settings:", error);
        }
    };

    const handleIconCopy = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (shareLink) {
            copy(shareLink);
            setTooltipVisible(true);
            setTimeout(() => setTooltipVisible(false), 2000);
        }
    };

    const handleButtonCopy = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (shareLink) {
            copy(shareLink);
            setButtonCopied(true);
            setTimeout(() => setButtonCopied(false), 2000);
        }
    };

    // Simplify click outside handling
    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            
            // Check if click is outside popover and not on share button
            if (
                popoverRef.current && 
                !popoverRef.current.contains(target) && 
                !target.closest('.share-button')
            ) {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen, onClose]);

    // Restore Ctrl+C handler
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey && e.key === 'c' && shareLink) {
                copy(shareLink);
                setButtonCopied(true);
                setTimeout(() => setButtonCopied(false), 2000);
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
        }

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, shareLink, copy]);

    // Handle ESC key
    useEffect(() => {
        const handleEscKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscKey);
        }

        return () => {
            document.removeEventListener('keydown', handleEscKey);
        };
    }, [isOpen, onClose]);

    return (
        <div 
            className="absolute z-50" 
            style={{ top: 'calc(100% + 5px)', right: 0 }}
            onClick={(e) => {
                console.log("SharePopup container clicked");
                e.stopPropagation();
            }}
        >
            <Transition appear show={isOpen} as={Fragment}>
                <Popover className="relative">
                    <Transition.Child
                        as={Fragment}
                        enter="ease-out duration-200"
                        enterFrom="opacity-0"
                        enterTo="opacity-100"
                        leave="ease-in duration-150"
                        leaveFrom="opacity-100"
                        leaveTo="opacity-0"
                    >
                        {/* Add onClick to backdrop */}
                        <div 
                            className="fixed inset-0 bg-black bg-opacity-25" 
                            onClick={onClose}
                        />
                    </Transition.Child>

                    <div className="fixed inset-0 overflow-y-auto">
                        <div className="flex min-h-full items-center justify-center p-4 text-center">
                            <Transition.Child
                                as={Fragment}
                                enter="ease-out duration-200"
                                enterFrom="opacity-0 scale-95"
                                enterTo="opacity-100 scale-100"
                                leave="ease-in duration-150"
                                leaveFrom="opacity-100 scale-100"
                                leaveTo="opacity-0 scale-95"
                            >
                                <Popover.Panel 
                                    ref={popoverRef}
                                    className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all"
                                    onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside popup
                                >
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-lg font-medium leading-6 text-gray-900">Share List</h3>
                                        <button
                                            onClick={onClose}
                                            className="text-gray-500 hover:text-gray-700 focus:outline-none"
                                        >
                                            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                                <path
                                                    fillRule="evenodd"
                                                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                                                    clipRule="evenodd"
                                                />
                                            </svg>
                                        </button>
                                    </div>

                                    <div className="mt-2 relative group">
                                        <input
                                            ref={inputRef}
                                            type="text"
                                            value={shareLink}
                                            readOnly
                                            className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 pl-3 pr-20 py-2 text-sm"
                                        />
                                        <button
                                            onClick={handleIconCopy}
                                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-900 hover:text-black transition-colors duration-200"
                                        >
                                            <Image 
                                                src="/copy.svg" 
                                                alt="Copy" 
                                                width={20}
                                                height={20}
                                                className="h-5 w-5 text-gray-400"
                                            />
                                            {tooltipVisible && (
                                                <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded">
                                                    Copied!
                                                </span>
                                            )}
                                        </button>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between">
                                        <div className="flex flex-col">
                                            <label htmlFor="can-edit-toggle" className="block text-sm font-medium text-gray-900">
                                                Can Edit
                                            </label>
                                            <span className="text-gray-500 text-xs">Only owner can edit permissions</span>
                                        </div>
                                        <button
                                            disabled={isToggleDisabled}
                                            onClick={() => {
                                                if (!isToggleDisabled) handleCanEditToggle(!canEdit);
                                            }}
                                            className={`
                                                relative inline-flex h-6 w-11 flex-shrink-0
                                                ${isToggleDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                                                rounded-full border-2 border-transparent
                                                transition-colors duration-200 ease-in-out
                                                focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2
                                                ${canEdit ? 'bg-gray-100' : 'bg-gray-100'}
                                            `}
                                            role="checkbox"
                                            type="button"
                                            aria-checked={canEdit}
                                            aria-labelledby="can-edit-toggle"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className={`
                                                    ${canEdit ? 'translate-x-5 bg-gray-900' : 'translate-x-0 bg-gray-400'}
                                                    pointer-events-none inline-block h-5 w-5
                                                    transform rounded-full shadow-lg
                                                    ring-0 transition duration-200 ease-in-out
                                                `}
                                            />
                                        </button>
                                    </div>

                                    <div className="mt-4">
                                        <button
                                            type="button"
                                            onClick={handleButtonCopy}
                                            className={`
                                                inline-flex justify-center items-center
                                                rounded-md border border-transparent
                                                ${buttonCopied ? 'bg-gray-200' : 'bg-gray-900'}
                                                px-4 py-2 text-sm font-medium
                                                ${buttonCopied ? 'text-gray-900' : 'text-white'}
                                                hover:${buttonCopied ? 'bg-gray-300' : 'bg-black'}
                                                transition-colors duration-200
                                            `}
                                        >
                                            {buttonCopied ? 'Copied!' : 'Copy link'}
                                            {!buttonCopied && (
                                                <span className="
                                                    ml-2 text-[10px] 
                                                    bg-gray-100/10 
                                                    backdrop-blur-sm 
                                                    rounded px-1.5 py-0.5
                                                    text-gray-0
                                                ">
                                                    Ctrl + C
                                                </span>
                                            )}
                                        </button>
                                    </div>
                                    {isCopyMessageVisible && (
                                        <p className="mt-2 text-sm text-gray-500">Copied to clipboard!</p>
                                    )}
                                </Popover.Panel>
                            </Transition.Child>
                        </div>
                    </div>
                </Popover>
            </Transition>
        </div>
    );
};

// Updated API endpoint and method
async function updateListShareSettings(listId: number, canEdit: boolean, ownerPrivateId: string): Promise<List | null> {
    const apiUrl = `http://localhost:3001/lists/${listId}/share-settings`;
    try {
        const response = await fetch(apiUrl, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ canEdit, privateId: ownerPrivateId }),
        });
        if (!response.ok) {
            console.error(`HTTP error! status: ${response.status}`);
            return null;
        }
        const data = await response.json();
        return data as List;
    } catch (error) {
        console.error("Could not update share settings:", error);
        return null;
    }
}
