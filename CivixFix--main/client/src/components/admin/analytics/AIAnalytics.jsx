import React from 'react';
import { Sparkles, Bot, CheckCircle2, Cpu, HelpCircle } from 'lucide-react';

export default function AIAnalytics({ aiStats = {} }) {
  const {
    totalAnalyzed = 0,
    autoCategorizedCount = 0,
    autoPriorityCount = 0,
    avgConfidencePct = 0
  } = aiStats;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm mb-6">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-purple-50 rounded-lg border border-purple-100 text-purple-600">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900">Gemini AI Intelligence Insights</h3>
            <p className="text-xs text-gray-500">AI auto-classification, priority suggestions & confidence metrics</p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-700 text-xs font-medium">
          <Bot className="w-3.5 h-3.5" /> Gemini Flash Active
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total AI Analyzed */}
        <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-500">Total Analyzed</span>
            <Cpu className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-bold text-gray-900 mb-1">{totalAnalyzed.toLocaleString()}</div>
          <p className="text-[10px] text-gray-500">Complaints processed by AI</p>
        </div>

        {/* Auto Categorized */}
        <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-500">Auto Categorized</span>
            <CheckCircle2 className="w-4 h-4 text-brand-600" />
          </div>
          <div className="text-xl font-bold text-brand-600 mb-1">{autoCategorizedCount.toLocaleString()}</div>
          <p className="text-[10px] text-gray-500">Category suggestions generated</p>
        </div>

        {/* Auto Priority */}
        <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-500">Auto Priority</span>
            <Sparkles className="w-4 h-4 text-green-600" />
          </div>
          <div className="text-xl font-bold text-green-600 mb-1">{autoPriorityCount.toLocaleString()}</div>
          <p className="text-[10px] text-gray-500">Priority score calculated</p>
        </div>

        {/* Fraud / Duplicate Detection Status */}
        <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-500">Image Fraud / Duplicates</span>
            <HelpCircle className="w-4 h-4 text-gray-400" />
          </div>
          <div className="text-xs font-bold text-gray-500 mb-1">Not currently available</div>
          <p className="text-[10px] text-gray-400">Planned for future vision model release</p>
        </div>
      </div>
    </div>
  );
}
