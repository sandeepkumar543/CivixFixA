import React, { useState } from 'react';
import { Bot, Sparkles, CheckCircle, RefreshCw, Edit3, ShieldAlert, Cpu, Layers } from 'lucide-react';
import { aiService } from '../../services/api';

export const AIPanel = ({ complaint, onUpdate }) => {
  const ai = complaint?.aiAnalysis || {};

  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form states for manual modification
  const [selectedCategory, setSelectedCategory] = useState(ai.category || complaint?.category || 'road');
  const [selectedPriority, setSelectedPriority] = useState(ai.priority || complaint?.priority || 'medium');
  const [selectedSeverity, setSelectedSeverity] = useState(ai.severity || 'moderate');
  const [selectedDepartmentId, setSelectedDepartmentId] = useState(
    ai.suggestedDepartment?._id || ai.suggestedDepartment || complaint?.department?._id || ''
  );

  const confidencePct = Math.round((ai.confidence || 0) * 100);

  const getConfidenceColor = (pct) => {
    if (pct >= 80) return 'from-emerald-500 to-teal-400 text-emerald-400';
    if (pct >= 60) return 'from-blue-500 to-cyan-400 text-cyan-400';
    return 'from-amber-500 to-orange-400 text-amber-400';
  };

  const getSeverityBadgeClass = (sev) => {
    switch (String(sev).toLowerCase()) {
      case 'critical':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'high':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'moderate':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-blue-50 text-blue-700 border-blue-200';
    }
  };

  const handleReanalyze = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await aiService.analyzeComplaint(complaint._id);
      setSuccess('AI re-analysis completed successfully!');
      if (onUpdate) onUpdate(res.data?.complaint || complaint);
    } catch (err) {
      setError(err.message || 'AI re-analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await aiService.reviewAIAnalysis(complaint._id, {
        category: ai.category || complaint.category,
        priority: ai.priority || complaint.priority,
        severity: ai.severity || 'moderate',
        departmentId: ai.suggestedDepartment?._id || ai.suggestedDepartment || null,
        applyToComplaint: true
      });
      setSuccess('AI suggestions approved and applied to complaint!');
      setEditing(false);
      if (onUpdate) onUpdate(res.data?.complaint || complaint);
    } catch (err) {
      setError(err.message || 'Approval failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveModification = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await aiService.reviewAIAnalysis(complaint._id, {
        category: selectedCategory,
        priority: selectedPriority,
        severity: selectedSeverity,
        departmentId: selectedDepartmentId || null,
        applyToComplaint: true
      });
      setSuccess('Modified recommendations saved successfully!');
      setEditing(false);
      if (onUpdate) onUpdate(res.data?.complaint || complaint);
    } catch (err) {
      setError(err.message || 'Modification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-white border border-brand-200 shadow-sm relative overflow-hidden">
      {/* Decorative Gradient Background Flare */}
      <div className="absolute -top-10 -right-10 w-36 h-36 bg-brand-50 rounded-full blur-2xl pointer-events-none" />

      {/* Header Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-brand-50 text-brand-600 border border-brand-100">
            <Cpu className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              Gemini AI Intelligence Panel
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-semibold border border-brand-100">
                Assistant
              </span>
            </h3>
            <p className="text-[11px] text-gray-500">Automated classification, severity assessment, and department routing.</p>
          </div>
        </div>

        {/* Status indicator */}
        <div className="flex items-center gap-2">
          {ai.status === 'reviewed' ? (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-green-50 text-green-700 border border-green-200 flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> Reviewed by Admin
            </span>
          ) : ai.status === 'completed' ? (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 border border-brand-200 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Analysis Completed
            </span>
          ) : ai.status === 'failed' ? (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200">
              Analysis Failed
            </span>
          ) : (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
              Analysis Pending
            </span>
          )}
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
      {success && <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-700">{success}</div>}

      {/* Main Content Area */}
      {!editing ? (
        <div className="space-y-4 pt-3">
          {/* Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[10px] text-gray-500 font-semibold uppercase">Category</span>
              <p className="text-xs font-bold text-gray-900 capitalize">{ai.category || complaint.category || 'N/A'}</p>
            </div>

            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[10px] text-gray-500 font-semibold uppercase">Priority</span>
              <p className="text-xs font-bold text-gray-900 capitalize">{ai.priority || complaint.priority || 'N/A'}</p>
            </div>

            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[10px] text-gray-500 font-semibold uppercase">Severity</span>
              <div>
                <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md border capitalize ${getSeverityBadgeClass(ai.severity)}`}>
                  {ai.severity || 'Moderate'}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[10px] text-gray-500 font-semibold uppercase">Suggested Dept</span>
              <p className="text-xs font-bold text-brand-700 truncate">
                {ai.suggestedDepartmentName || ai.suggestedDepartment?.name || 'General / Unassigned'}
              </p>
            </div>
          </div>

          {/* Confidence Score Bar */}
          <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-gray-700 flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-brand-500" /> AI Confidence Score
              </span>
              <span className={`font-extrabold text-xs ${getConfidenceColor(confidencePct).split(' ')[2]}`}>
                {confidencePct}% Confidence
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-gray-200 overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${getConfidenceColor(confidencePct).split(' ')[0]} ${getConfidenceColor(confidencePct).split(' ')[1]} transition-all duration-500`}
                style={{ width: `${Math.min(100, Math.max(0, confidencePct))}%` }}
              />
            </div>
          </div>

          {/* Summary & Reasoning Cards */}
          {ai.summary && (
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">AI Executive Summary</span>
              <p className="text-xs text-gray-800 leading-relaxed">{ai.summary}</p>
            </div>
          )}

          {ai.reasoning && (
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Classification Reasoning</span>
              <p className="text-xs text-gray-600 italic leading-relaxed">"{ai.reasoning}"</p>
            </div>
          )}

          {/* Admin Control Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
            <button
              onClick={handleApprove}
              disabled={loading}
              className="flex-1 py-2 px-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs shadow-sm transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <CheckCircle className="w-4 h-4" /> Approve AI Suggestions
            </button>

            <button
              onClick={() => setEditing(true)}
              disabled={loading}
              className="py-2 px-3 rounded-xl bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 font-semibold text-xs transition-colors flex items-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" /> Modify
            </button>

            <button
              onClick={handleReanalyze}
              disabled={loading}
              className="py-2 px-3 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 font-semibold text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Re-analyze
            </button>
          </div>
        </div>
      ) : (
        /* Edit Form for Admin Override */
        <form onSubmit={handleSaveModification} className="space-y-4 pt-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-gray-300 text-xs text-gray-900 outline-none"
              >
                <option value="road">Road / Potholes</option>
                <option value="streetlight">Streetlight</option>
                <option value="garbage">Garbage / Sanitation</option>
                <option value="water">Water Leakage</option>
                <option value="drainage">Drainage / Sewage</option>
                <option value="electricity">Electricity</option>
                <option value="public_safety">Public Safety</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Priority</label>
              <select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-gray-300 text-xs text-gray-900 outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Severity</label>
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-gray-300 text-xs text-gray-900 outline-none"
              >
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Department</label>
              <select
                value={selectedDepartmentId}
                onChange={(e) => setSelectedDepartmentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-gray-300 text-xs text-gray-900 outline-none"
              >
                <option value="">-- Keep Current Department --</option>
                {ai.suggestedDepartment && (
                  <option value={ai.suggestedDepartment._id || ai.suggestedDepartment}>
                    {ai.suggestedDepartmentName || 'Suggested Department'}
                  </option>
                )}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition-colors"
            >
              {loading ? 'Saving...' : 'Save & Apply Admin Override'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="py-2 px-4 rounded-xl bg-white hover:bg-gray-50 border border-gray-300 text-xs text-gray-700 font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
