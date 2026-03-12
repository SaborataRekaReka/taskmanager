import React from 'react';

export default function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-12 gap-6">
      {/* Completed Widget Skeleton */}
      <div className="bg-white rounded-xl shadow-sm p-4 col-span-2 h-[150px]">
        <div className="bg-gray-200 h-4 w-20 rounded mb-4"></div>
        <div className="flex items-center h-[calc(100%-20px)]">
          <div className="bg-gray-200 h-10 w-12 animate-pulse rounded"></div>
        </div>
      </div>

      {/* Total Tasks Widget Skeleton */}
      <div className="bg-white rounded-xl shadow-sm p-4 col-span-2 h-[150px]">
        <div className="bg-gray-200 h-4 w-20 rounded mb-4"></div>
        <div className="flex items-center h-[calc(100%-20px)]">
          <div className="bg-gray-200 h-10 w-12 animate-pulse rounded"></div>
        </div>
      </div>

      {/* Eisenhower Matrix Skeleton */}
      <div className="bg-white rounded-xl shadow-sm p-4 col-span-5 h-[300px] row-span-2">
        <div className="bg-gray-200 h-4 w-32 rounded mb-4"></div>
        <div className="mt-2 relative h-[calc(100%-20px)] bg-gray-100 rounded animate-pulse">
          <div className="absolute left-1/2 top-0 bottom-0 w-0 border-l border-dashed border-gray-300"></div>
          <div className="absolute top-1/2 left-0 right-0 h-0 border-t border-dashed border-gray-300"></div>
        </div>
      </div>

      {/* Deadlines Widget Skeleton */}
      <div className="bg-white rounded-xl shadow-sm p-4 col-span-3 h-[150px]">
        <div className="bg-gray-200 h-4 w-20 rounded mb-4"></div>
        <div className="mt-1 h-[calc(100%-20px)] bg-gray-100 rounded animate-pulse"></div>
      </div>
    </div>
  );
}
