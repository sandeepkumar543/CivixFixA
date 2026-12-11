import React from 'react';

export const StatusBadge = ({ status }) => {
  switch (status) {
    case 'SUBMITTED':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">
          ● Submitted
        </span>
      );
    case 'IN_PROGRESS':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
          ● In Progress
        </span>
      );
    case 'RESOLVED_PENDING_VERIFICATION':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
          ✓ Resolved (Verification Pending)
        </span>
      );
    case 'CLOSED':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">
          ✓ Closed
        </span>
      );
    case 'REJECTED':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
          ✕ Rejected
        </span>
      );
    default:
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">{status}</span>;
  }
};

export const PriorityBadge = ({ priority }) => {
  switch (priority) {
    case 'URGENT':
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-red-600 text-white shadow-sm">
          Urgent
        </span>
      );
    case 'HIGH':
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-red-100 text-red-800 border border-red-200">
          High
        </span>
      );
    case 'MEDIUM':
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
          Medium
        </span>
      );
    case 'LOW':
    default:
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-gray-100 text-gray-800 border border-gray-200">
          Low
        </span>
      );
  }
};

export const CategoryBadge = ({ category }) => {
  const formatted = (category || 'OTHER').replace(/_/g, ' ');
  return (
    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-brand-50 text-brand-700 border border-brand-200">
      {formatted}
    </span>
  );
};
