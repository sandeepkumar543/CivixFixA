import React from 'react';
import { Sparkles, AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';
import { PriorityBadge } from './Badge';

export const AIAnalysisPreview = ({ analysis, loading, duplicates }) => {
  if (loading) {
      <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-sm animate-pulse flex items-center gap-3">
        <Sparkles className="w-5 h-5 text-brand-500 animate-spin" />
        <span className="text-xs font-semibold text-brand-600">
          Gemini AI is analyzing image & detecting issue category...
        </span>
      </div>
  }

  if (!analysis) return null;

  return (
    <div className="space-y-4">
      {/* Duplicate Warning Box if near active issue */}
      {duplicates && duplicates.isDuplicate && (
        <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 flex items-start gap-3 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-orange-900">
              Potential Duplicate Issue Detected! ({duplicates.count} nearby active ticket)
            </h4>
            <p className="text-xs text-orange-800 mt-1">
              Another citizen has already reported a similar problem near this exact location. You can still submit if yours is distinct.
            </p>
          </div>
        </div>
      )}

      {/* Gemini AI Smart Inspection Card */}
      <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-600" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-700">
              Gemini AI Smart Inspection Engine
            </h4>
          </div>
          <span className="text-[11px] font-mono text-gray-600 bg-gray-50 px-2 py-0.5 rounded-full border border-gray-200">
            Confidence: {Math.round((analysis.confidenceScore || 0.9) * 100)}%
          </span>
        </div>

        <p className="text-xs text-gray-700 leading-relaxed italic">
          "{analysis.summary}"
        </p>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100 text-center">
          <div className="p-2 rounded-xl bg-gray-50 border border-gray-200">
            <span className="block text-[10px] text-gray-500 uppercase font-semibold">Category</span>
            <span className="text-xs font-bold text-brand-600">{analysis.detectedCategory}</span>
          </div>

          <div className="p-2 rounded-xl bg-gray-50 border border-gray-200">
            <span className="block text-[10px] text-gray-500 uppercase font-semibold">Severity</span>
            <span className="text-xs font-bold text-amber-600">{analysis.estimatedSeverity}</span>
          </div>

          <div className="p-2 rounded-xl bg-gray-50 border border-gray-200">
            <span className="block text-[10px] text-gray-500 uppercase font-semibold">Suggested Priority</span>
            <div className="mt-0.5 flex justify-center">
              <PriorityBadge priority={analysis.suggestedPriority} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
