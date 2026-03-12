"use client";

import React, { Fragment } from "react";
import { Dialog, Transition } from "@headlessui/react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string; // Add className prop
}

const Modal: React.FC<ModalProps> = ({ 
  isOpen, 
  onClose, 
  title, 
  children,
  className = "" // Default to empty string
}) => {
  return (
    <Transition.Root show={isOpen} as={Fragment}>
      <Dialog
        as="div"
        className="relative z-50"
        onClose={onClose}
      >
        {/* Затемнённый фон */}
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-50" />
        </Transition.Child>

        {/* Модалка */}
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel
                onClick={(e) => e.stopPropagation()}
                className={`
                  w-full transform overflow-hidden 
                  rounded-2xl bg-white p-6 text-left align-middle 
                  shadow-xl transition-all
                  ${className ? className : 'max-w-md'} 
                `}
              >
                {/* Заголовок + Крестик, показываем только если передан title */}
                {title && (
                  <div className="flex items-center justify-between mb-4">
                    <Dialog.Title as="h2" className="text-lg font-medium text-gray-900">
                      {title}
                    </Dialog.Title>
                    
                    {/* Крестик для закрытия */}
                    <button
                      onClick={onClose}
                      className="text-gray-500 hover:text-gray-700 focus:outline-none"
                    >
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M4.293 4.293a1 1 0
                             011.414 0L10 8.586l4.293-4.293a1 1
                             0 111.414 1.414L11.414 10l4.293
                             4.293a1 1 0 01-1.414 1.414L10
                             11.414l-4.293 4.293a1 1 0
                             01-1.414-1.414L8.586 10 4.293
                             5.707a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>
                  </div>
                )}

                {/* Содержимое модального окна */}
                {children}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  );
};

export default Modal;
