import React from 'react';

export default function SkeletonCard({ count = 3 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="p-5 rounded-2xl bg-white border border-gray-200 animate-pulse flex flex-col justify-between gap-3 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div className="h-4 w-28 bg-gray-200 rounded-md" />
            <div className="h-5 w-16 bg-gray-200 rounded-full" />
          </div>
          <div className="h-5 w-3/4 bg-gray-200 rounded-md my-1" />
          <div className="h-3 w-1/2 bg-gray-100 rounded-md" />
          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <div className="h-4 w-24 bg-gray-100 rounded-md" />
            <div className="h-4 w-20 bg-gray-100 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}
