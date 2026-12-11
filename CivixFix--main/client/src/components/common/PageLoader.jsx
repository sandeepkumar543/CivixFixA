import React from 'react';
import { Shield } from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';

export default function PageLoader({ label = 'Loading CivicFix Platform...' }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 p-8">
      <div className="p-3 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 text-indigo-400 animate-pulse">
        <Shield className="w-10 h-10" />
      </div>
      <LoadingSpinner size="lg" />
      <span className="text-xs font-semibold tracking-wide text-slate-400 uppercase">{label}</span>
    </div>
  );
}
