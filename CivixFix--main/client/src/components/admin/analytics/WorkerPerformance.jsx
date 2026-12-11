import React from 'react';
import { Wrench, Award, CheckCircle2, User, Clock } from 'lucide-react';

export default function WorkerPerformance({ workers = [] }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm mb-6">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
        <div className="p-2 bg-brand-50 rounded-lg border border-brand-100 text-brand-600">
          <Wrench className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">Worker Productivity Leaderboard</h3>
          <p className="text-xs text-gray-500">Top performing municipal field workers and resolution volume</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {workers.length === 0 ? (
          <div className="col-span-full py-8 text-center text-gray-500 text-xs">
            No active worker data found for current filters
          </div>
        ) : (
          workers.map((worker, index) => {
            const rank = index + 1;
            let rankBadge = 'bg-gray-100 text-gray-500';
            if (rank === 1) rankBadge = 'bg-amber-50 text-amber-600 border-amber-200';
            else if (rank === 2) rankBadge = 'bg-gray-100 text-gray-600 border-gray-200';
            else if (rank === 3) rankBadge = 'bg-orange-50 text-orange-600 border-orange-200';

            return (
              <div
                key={index}
                className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col justify-between hover:border-gray-300 transition-all"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-700 font-bold text-sm shadow-sm">
                      {worker.workerName ? worker.workerName.charAt(0).toUpperCase() : 'W'}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900 truncate max-w-[150px]">
                        {worker.workerName || 'Unknown Worker'}
                      </h4>
                      <p className="text-[11px] text-gray-500 truncate max-w-[150px]">
                        {worker.departmentName || worker.workerEmail || 'General Field Team'}
                      </p>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${rankBadge}`}>
                    #{rank}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-200 text-xs">
                  <div className="bg-white p-2 rounded-lg border border-gray-200 shadow-sm">
                    <span className="text-[10px] text-gray-500 block mb-0.5">Resolved</span>
                    <span className="text-sm font-bold text-green-600">
                      {worker.resolvedCount} <span className="text-[10px] font-normal text-gray-400">issues</span>
                    </span>
                  </div>

                  <div className="bg-white p-2 rounded-lg border border-gray-200 shadow-sm">
                    <span className="text-[10px] text-gray-500 block mb-0.5">Avg Time</span>
                    <span className="text-xs font-bold text-gray-700">
                      {worker.avgResolutionTimeFormatted}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
