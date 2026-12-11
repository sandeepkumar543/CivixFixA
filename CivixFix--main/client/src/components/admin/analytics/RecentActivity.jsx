import React from 'react';
import { Activity, Clock, MapPin, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function RecentActivity({ complaints = [] }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-brand-50 rounded-lg border border-brand-100 text-brand-600">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900">Recent Complaint Log</h3>
            <p className="text-xs text-gray-500">Latest issues submitted into the system</p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {complaints.length === 0 ? (
          <div className="py-6 text-center text-gray-500 text-xs">
            No recent complaints found for selected filters
          </div>
        ) : (
          complaints.map((item) => (
            <div
              key={item._id}
              className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-200 hover:border-gray-300 transition-all gap-2"
            >
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
                <div>
                  <h4 className="text-xs font-semibold text-gray-900 truncate max-w-[280px]">
                    {item.title}
                  </h4>
                  <div className="flex items-center gap-3 text-[11px] text-gray-500 mt-0.5">
                    <span className="truncate max-w-[140px] flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-gray-400" />
                      {item.location?.address || 'Location provided'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-gray-400" />
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
                <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-medium border border-gray-200">
                  {item.category}
                </span>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                    item.status === 'resolved'
                      ? 'bg-green-50 text-green-700 border border-green-200'
                      : item.status === 'in_progress'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-gray-100 text-gray-600 border border-gray-200'
                  }`}
                >
                  {item.status?.replace('_', ' ')}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
