import React from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No Records Found',
  description = 'There are no items matching your request.',
  actionLabel,
  onAction
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center flex flex-col items-center justify-center my-6 shadow-sm">
      <div className="p-4 bg-gray-50 rounded-2xl text-gray-400 border border-gray-100 mb-3">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-base font-bold text-gray-900 mb-1">{title}</h3>
      <p className="text-xs text-gray-500 max-w-sm mb-4 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="px-4 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl transition-all shadow-sm"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
