import React from 'react';
import {
  CheckCircle2,
  Clock,
  Wrench,
  ShieldCheck,
  XCircle,
  FilePlus,
  UserCheck,
  AlertCircle
} from 'lucide-react';

const STATUS_ICONS = {
  submitted: FilePlus,
  under_review: Clock,
  assigned: UserCheck,
  in_progress: Wrench,
  resolved: CheckCircle2,
  closed: ShieldCheck,
  rejected: XCircle
};

const STATUS_COLORS = {
  submitted: 'text-gray-500 bg-gray-100 border-gray-200',
  under_review: 'text-blue-600 bg-blue-50 border-blue-200',
  assigned: 'text-purple-600 bg-purple-50 border-purple-200',
  in_progress: 'text-amber-600 bg-amber-50 border-amber-200',
  resolved: 'text-green-600 bg-green-50 border-green-200',
  closed: 'text-teal-600 bg-teal-50 border-teal-200',
  rejected: 'text-red-600 bg-red-50 border-red-200'
};

export default function ComplaintTimeline({ history = [], currentStatus = 'submitted' }) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
        <div className="p-2 bg-brand-50 rounded-lg border border-brand-100 text-brand-600">
          <Clock className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-gray-900">Status Resolution Timeline</h3>
          <p className="text-xs text-gray-500">Audit history of lifecycle events and staff actions</p>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="py-6 text-center text-xs text-gray-500">No status updates logged yet.</div>
      ) : (
        <div className="relative pl-6 space-y-6 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
          {history.map((item, idx) => {
            const statusKey = String(item.status || '').toLowerCase();
            const Icon = STATUS_ICONS[statusKey] || Clock;
            const badgeClass = STATUS_COLORS[statusKey] || 'text-gray-500 bg-gray-100 border-gray-200';

            const actorName = item.changedBy?.name || item.changedBy || 'System';
            const actorRole = item.changedBy?.role ? ` (${item.changedBy.role})` : '';

            return (
              <div key={item._id || idx} className="relative group">
                <div
                  className={`absolute -left-6 top-0 w-6 h-6 rounded-full border flex items-center justify-center -translate-x-1/2 ${badgeClass}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 hover:border-gray-300 transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                    <span className="text-xs font-bold text-gray-900 capitalize">
                      {statusKey.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] font-mono text-gray-500">
                      {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                    </span>
                  </div>

                  <div className="text-xs text-gray-700 font-medium">
                    {item.remarks || `Status set to ${statusKey}`}
                  </div>

                  <div className="text-[10px] text-gray-500 mt-1 flex items-center gap-1">
                    <span>Action by:</span>
                    <span className="text-gray-700 font-medium">{actorName}{actorRole}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
