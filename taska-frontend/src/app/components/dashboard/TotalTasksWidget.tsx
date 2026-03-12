import React from 'react';

interface TotalTasksWidgetProps {
  totalCount: number | string;
}

export default function TotalTasksWidget({ totalCount }: TotalTasksWidgetProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-4 h-[138px] flex flex-col justify-between">
      <h2 className="text-xs text-gray-500">Total Tasks</h2>
      
      <div className="flex items-center">
        <span className="text-4xl font-bold text-gray-900">{totalCount}</span>
      </div>
    </div>
  );
}
