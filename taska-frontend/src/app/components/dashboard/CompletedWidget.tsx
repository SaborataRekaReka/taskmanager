import React from 'react';

interface CompletedWidgetProps {
  completedCount: number | string;
  completedToday?: number; // New prop to track tasks completed today
}

export default function CompletedWidget({ completedCount, completedToday = 0 }: CompletedWidgetProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-4 h-[138px] flex flex-col justify-between">
      <h2 className="text-xs text-gray-500">Completed</h2>
      
      <div className="flex items-center">
        <span className="text-4xl font-bold text-gray-900">{completedCount}</span>
        {completedToday > 0 && (
          <span className="ml-2 text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">
            +{completedToday} today
          </span>
        )}
      </div>
    </div>
  );
}
