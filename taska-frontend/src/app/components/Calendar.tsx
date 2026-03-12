import React, { useState, useMemo } from 'react';

interface CalendarProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (date: string | null) => void;
  selectedDate: string | null;
  position: { x: number; y: number };
}

export default function Calendar({
  isOpen,
  onClose,
  onSelect,
  selectedDate,
  position,
}: CalendarProps) {
  // Получаем язык браузера (если window не доступен, fallback "en-US")
  const locale =
    typeof window !== 'undefined' && navigator.language
      ? navigator.language
      : 'en-US';

  // Генерируем названия месяцев для текущего locale
  const localMonthNames = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const date = new Date(2021, i, 1); // год не важен, главное 12 месяцев
      return new Intl.DateTimeFormat(locale, { month: 'long' }).format(date);
    });
  }, [locale]);

  // Генерируем сокращённые названия дней недели, чтобы Понедельник был первым
  const localWeekdays = useMemo(() => {
    const days: string[] = [];
    for (let i = 0; i < 7; i++) {
      // 4 января 2021 - понедельник. Значит i + 4 сдвигает неделю так, что
      // 0 => Пн, 1 => Вт и т.д.
      const date = new Date(2021, 0, i + 4);
      const dayName = new Intl.DateTimeFormat(locale, {
        weekday: 'short',
      }).format(date);
      days.push(dayName);
    }
    return days;
  }, [locale]);

  // Начальная дата: либо выбранная, либо "сегодня"
  const initialDate = selectedDate ? new Date(selectedDate) : new Date();
  const [viewDate, setViewDate] = useState<Date>(initialDate);

  if (!isOpen) return null;

  const currentMonth = viewDate.getMonth();
  const currentYear = viewDate.getFullYear();

  // Дней в текущем месяце и смещение начала месяца
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  let firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  firstDayOfMonth = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const emptyDays = Array.from({ length: firstDayOfMonth }, (_, i) => i);

  // Обработчик клика вне календаря
  const handleOutsideClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).classList.contains('calendar-backdrop')) {
      onClose();
    }
  };

  // Переход к предыдущему/следующему месяцу
  const goToPrevMonth = () => {
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const goToNextMonth = () => {
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  // Выбор конкретного дня
  const handleDateSelect = (day: number) => {
    const date = new Date(currentYear, currentMonth, day);
    onSelect(date.toISOString());
    onClose();
  };

  // Удалить дедлайн (передать null)
  const handleRemoveDeadline = () => {
    onSelect(null);
    onClose();
  };

  // Проверка, является ли дата выбранной
  const isDateSelected = (day: number) => {
    if (!selectedDate) return false;
    const selectedDateTime = new Date(selectedDate);
    return (
      selectedDateTime.getDate() === day &&
      selectedDateTime.getMonth() === currentMonth &&
      selectedDateTime.getFullYear() === currentYear
    );
  };

  // Проверка, является ли дата сегодняшней
  const isToday = (day: number) => {
    const today = new Date();
    return (
      today.getDate() === day &&
      today.getMonth() === currentMonth &&
      today.getFullYear() === currentYear
    );
  };

  return (
    <div className="fixed inset-0 z-50 calendar-backdrop" onClick={handleOutsideClick}>
      <div
        className="absolute bg-white rounded-xl shadow-lg p-4 min-w-[280px]"
        style={{
          left: position.x,
          top: position.y,
        }}
      >
        {/* Шапка с переключением месяцев */}
        <div className="flex justify-between items-center mb-4">
          <button onClick={goToPrevMonth} className="p-1 hover:bg-gray-100 rounded-full">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <span className="text-sm font-medium">
            {localMonthNames[currentMonth]} {currentYear}
          </span>

          <button onClick={goToNextMonth} className="p-1 hover:bg-gray-100 rounded-full">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Шапка дней недели */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {localWeekdays.map((day, idx) => (
            <div key={`head-${idx}`} className="text-xs text-gray-400 text-center">
              {day}
            </div>
          ))}
        </div>

        {/* Сетка дней */}
        <div className="grid grid-cols-7 gap-1">
          {emptyDays.map((_, i) => (
            <div key={`empty-${i}`} className="h-8 w-8" />
          ))}
          {days.map((day) => (
            <button
              key={day}
              onClick={() => handleDateSelect(day)}
              className={`
                h-8 w-8 text-sm rounded-md flex items-center justify-center
                ${isToday(day) ? 'border border-blue-500' : ''}
                ${
                  isDateSelected(day)
                    ? 'bg-blue-500 text-white'
                    : 'hover:bg-gray-100'
                }
                transition-colors
              `}
            >
              {day}
            </button>
          ))}
        </div>

        {/* Кнопка "Удалить дедлайн" */}
        <div className="flex justify-end mt-4 pt-3 border-t border-gray-200">
          <button
            onClick={handleRemoveDeadline}
            className="px-4 py-1 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors"
          >
            Удалить дедлайн
          </button>
        </div>
      </div>
    </div>
  );
}
