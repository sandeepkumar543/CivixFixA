import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorState({
  title = 'Something Went Wrong',
  message = 'An unexpected error occurred while loading data.',
  onRetry
}) {
  return (
    <div className="bg-rose-950/20 border border-rose-900/50 rounded-2xl p-6 text-center flex flex-col items-center justify-center my-6">
      <div className="p-3 bg-rose-500/10 rounded-2xl text-rose-400 border border-rose-500/20 mb-3">
        <AlertCircle className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-bold text-rose-200 mb-1">{title}</h3>
      <p className="text-xs text-rose-400/80 max-w-sm mb-4">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-all shadow-md"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Try Again
        </button>
      )}
    </div>
  );
}
