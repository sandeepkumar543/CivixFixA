import React from 'react';
import { Shield, HelpCircle, Phone, Mail, FileText, CheckCircle2, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AboutPortal = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16 pt-8 px-4 sm:px-6">
      {/* Hero */}
      <div className="p-8 rounded-xl bg-white border border-gray-200 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <Shield className="w-8 h-8 text-brand-600" />
          <h1 className="text-3xl font-bold text-gray-900">About CivicFix Portal & Citizen Charter</h1>
        </div>
        <p className="text-sm text-gray-600 leading-relaxed max-w-3xl">
          CivicFix is a government-grade digital grievance redressal platform engineered to connect citizens directly with municipal departments, accelerate issue resolution, and enforce SLA transparency across public services.
        </p>
      </div>

      {/* Citizen Charter Principles */}
      <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm space-y-6">
        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
          <CheckCircle2 className="w-5 h-5 text-green-600" /> Key Citizen Service Commitments
        </h3>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-5 rounded-lg bg-gray-50 border border-gray-200 space-y-2">
            <span className="font-bold text-brand-700 block text-base">100% Digital Tracking</span>
            <p className="text-sm text-gray-600 leading-relaxed">Every reported grievance receives a unique reference number (CF-2026-XXXXXX) for transparent tracking.</p>
          </div>

          <div className="p-5 rounded-lg bg-gray-50 border border-gray-200 space-y-2">
            <span className="font-bold text-cyan-700 block text-base">Timebound SLA Fixes</span>
            <p className="text-sm text-gray-600 leading-relaxed">Municipal issues are bound by 24h to 72h resolution deadlines with automatic escalation triggers.</p>
          </div>

          <div className="p-5 rounded-lg bg-gray-50 border border-gray-200 space-y-2">
            <span className="font-bold text-green-700 block text-base">Photo Proof Evidence</span>
            <p className="text-sm text-gray-600 leading-relaxed">Field workers upload resolution photo proof before a complaint ticket can be verified and closed.</p>
          </div>
        </div>
      </div>

      {/* Emergency Contact & Helplines */}
      <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm space-y-6">
        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
          <Phone className="w-5 h-5 text-amber-500" /> Municipal Contact Directory & Support
        </h3>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="p-5 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 block mb-1">Civic Grievance Helpline</span>
              <span className="font-mono font-bold text-gray-900 text-lg">1800-CIVIC-FIX</span>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <Phone className="w-6 h-6 text-green-600" />
            </div>
          </div>

          <div className="p-5 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 block mb-1">Emergency Services</span>
              <span className="font-mono font-bold text-gray-900 text-lg">112 / 100</span>
            </div>
            <div className="p-3 bg-red-100 rounded-full">
              <Shield className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
