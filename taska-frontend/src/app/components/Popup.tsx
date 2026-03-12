"use client";

import React, { Fragment, useEffect, useState, useRef, MouseEvent } from "react";
import { Dialog, Transition } from "@headlessui/react";
import Image from "next/image";
import Calendar from "./Calendar"; // Убедимся, что путь импорта правильный

type PopupProps = {
  isOpen: boolean;
  onClose: () => void;
  taskText: string;
  recipientId: string; // только для показа
  setTaskText: (value: string) => void;
  handleSubmitTask: () => void;
  searchParams: URLSearchParams;
  fixedRecipient?: boolean;
};

export default function Popup({
  isOpen,
  onClose,
  taskText,
  recipientId,
  setTaskText,
  handleSubmitTask,
  searchParams,
  fixedRecipient = false,
}: PopupProps) {
  const [senderName, setSenderName] = useState("");
  const [deadline, setDeadline] = useState<string>("");

  // Позиция для календаря (чтобы появлялся над попапом, рядом с кнопкой)
  const [calendarPos, setCalendarPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [showCalendar, setShowCalendar] = useState(false);

  const deadlineButtonRef = useRef<HTMLButtonElement>(null);
  const calendarContainerRef = useRef<HTMLDivElement>(null);

  // Закрытие по ESC
  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    if (isOpen) {
      document.addEventListener("keydown", handleEsc);
    }
    return () => {
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen, onClose]);

  // Когда пользователь выбрал дату
  const handleSelectDate = (dateString: string | null) => {
    if (dateString) {
      // Форматируем дату для отображения
      const date = new Date(dateString);
      const formattedDate = new Intl.DateTimeFormat('ru-RU', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }).format(date);

      setDeadline(formattedDate);
    } else {
      setDeadline("");
    }

    setShowCalendar(false);
  };

  // Нажатие на кнопку Deadline => вычисляем позицию и показываем календарь
  const handleDeadlineClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (deadlineButtonRef.current) {
      const rect = deadlineButtonRef.current.getBoundingClientRect();

      // Определяем позицию календаря
      setCalendarPos({
        x: rect.left,
        y: rect.bottom + 8 // немного отступаем от кнопки
      });

      setShowCalendar(true);
    }
  };

  // Закрытие календаря при клике вне него
  useEffect(() => {
    if (!showCalendar) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        calendarContainerRef.current &&
        !calendarContainerRef.current.contains(e.target as Node) &&
        deadlineButtonRef.current &&
        !deadlineButtonRef.current.contains(e.target as Node)
      ) {
        setShowCalendar(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside as any);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside as any);
    };
  }, [showCalendar]);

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
                className="
                  w-full max-w-md transform overflow-hidden 
                  rounded-2xl bg-white p-6 text-left align-middle 
                  shadow-xl transition-all
                "
              >
                {/* Заголовок + Крестик */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-baseline gap-2">
                    <Dialog.Title as="h2" className="text-lg font-medium text-gray-900">
                      Send Task
                    </Dialog.Title>
                  </div>
                  {/* Крестик (именно тот, что в sharepopup) */}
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

                {/* Поле: Your Name (без label) */}
                <div className="mb-3">
                  <input
                    type="text"
                    placeholder="Name"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="
                      w-full p-2 border border-gray-300 rounded 
                      focus:outline-none focus:ring-1
                      focus:ring-gray-500 text-sm
                    "
                  />
                </div>

                {/* Текстовое поле (textarea) на 3 строки */}
                <div className="mb-3">
                  <textarea
                    rows={3}
                    placeholder="Task Description"
                    value={taskText}
                    onChange={(e) => setTaskText(e.target.value)}
                    className="
                      w-full p-2 border border-gray-300 rounded
                      focus:outline-none focus:ring-1
                      focus:ring-gray-500 text-sm
                    "
                  />
                </div>

                {/* Deadline */}
                <div className="mb-3 relative">
                  {/* Если уже выбран deadline */}
                  {deadline ? (
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-900 font-medium">
                        Deadline: {deadline}
                      </div>
                      <button
                        className="text-xs text-red-500 hover:text-red-700"
                        onClick={() => setDeadline("")}
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    // Иначе кнопка Deadline + (плюс иконка)
                    <button
                      ref={deadlineButtonRef}
                      type="button"
                      onClick={handleDeadlineClick}
                      className="flex items-center text-sm text-gray-800 
                                hover:text-black
                                transition-colors duration-200
                                focus:outline-none
                      "
                    >
                      Deadline
                      {/* Плюс на черном фоне */}
                      <span className="inline-flex ml-2 w-5 h-5 
                                     items-center justify-center 
                                     rounded-full bg-gray-800
                                     text-white
                                     ">
                        <Image
                          src="/plus.svg"
                          alt="Plus"
                          width={10}
                          height={10}
                          style={{ filter: "invert(1)" }} // Делаем плюс белым
                        />
                      </span>
                    </button>
                  )}
                </div>

                {/* Календарь - позиционируем вручную */}
                {showCalendar && (
                  <div
                    ref={calendarContainerRef}
                    className="absolute z-[60]"
                    style={{
                      position: 'absolute',
                      left: `${calendarPos.x}px`,
                      top: `${calendarPos.y}px`,
                      zIndex: 100,
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                    }}
                  >
                    <Calendar
                      isOpen={showCalendar}
                      onClose={() => setShowCalendar(false)}
                      onSelect={handleSelectDate}
                      selectedDate={deadline || null}
                      position={calendarPos}
                    />
                  </div>
                )}

                {/* Вместо размещения recipientId внутри кнопки, выносим его рядом */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleSubmitTask}
                    className="
                      inline-flex items-center
                      rounded-md border border-transparent
                      bg-gray-900 px-4 py-2 text-sm font-medium
                      text-white hover:bg-black
                      transition-colors duration-200
                    "
                  >
                    Send
                    <span
                      className="
                        ml-2 text-[10px] 
                        bg-gray-100/10 
                        backdrop-blur-sm 
                        rounded px-1.5 py-0.5
                        text-gray-0
                      "
                    >
                      Ctrl + Enter
                    </span>
                  </button>

                  {/* Выводим recipientId как простой текст справа */}
                  {recipientId && (
                    <span className="text-xs text-gray-300">
                      #{recipientId}
                    </span>
                  )}
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  );
}
