import React from 'react';
import {
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  Percent,
  Timer
} from 'lucide-react';

export default function KPIGrid({ summary = {} }) {
  const {
    totalComplaints = 0,
    resolvedComplaints = 0,
    activeComplaints = 0,
    inProgressComplaints = 0,
    resolutionRatePct = 0,
    avgResolutionHours = 0,
    avgResolutionTimeFormatted = 'N/A',
    criticalComplaints = 0
  } = summary;

    const cards = [
      {
        title: 'Total Complaints',
        value: totalComplaints.toLocaleString(),
        subtitle: 'Recorded in selected range',
        icon: FileText,
        iconBg: 'bg-brand-50 border-brand-100 text-brand-600',
        gradient: 'from-brand-50/50 to-transparent'
      },
      {
        title: 'Resolved Complaints',
        value: resolvedComplaints.toLocaleString(),
        subtitle: 'Successfully completed & closed',
        icon: CheckCircle2,
        iconBg: 'bg-green-50 border-green-100 text-green-600',
        gradient: 'from-green-50/50 to-transparent'
      },
      {
        title: 'Active / Pending',
        value: activeComplaints.toLocaleString(),
        subtitle: `${inProgressComplaints} currently in progress`,
        icon: Clock,
        iconBg: 'bg-amber-50 border-amber-100 text-amber-600',
        gradient: 'from-amber-50/50 to-transparent'
      },
      {
        title: 'Resolution Rate',
        value: `${resolutionRatePct}%`,
        subtitle: 'Percentage resolved of total',
        icon: Percent,
        iconBg: 'bg-indigo-50 border-indigo-100 text-indigo-600',
        gradient: 'from-indigo-50/50 to-transparent'
      },
      {
        title: 'Avg. Resolution Time',
        value: avgResolutionTimeFormatted,
        subtitle: avgResolutionHours ? `${avgResolutionHours} hours mean` : 'No resolved data',
        icon: Timer,
        iconBg: 'bg-cyan-50 border-cyan-100 text-cyan-600',
        gradient: 'from-cyan-50/50 to-transparent'
      },
      {
        title: 'Critical Complaints',
        value: criticalComplaints.toLocaleString(),
        subtitle: 'High / Critical priority issues',
        icon: AlertTriangle,
        iconBg: 'bg-red-50 border-red-100 text-red-600',
        gradient: 'from-red-50/50 to-transparent'
      }
    ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className={`relative overflow-hidden bg-white border border-gray-200 rounded-xl p-4 shadow-sm flex flex-col justify-between group hover:border-brand-300 hover:shadow-md transition-all`}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} opacity-50`} />

            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-gray-500">{card.title}</span>
                <div className={`p-2 rounded-lg border ${card.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="text-2xl font-bold text-gray-900 tracking-tight mb-1">
                {card.value}
              </div>
            </div>

            <div className="relative z-10 text-[11px] text-gray-500 mt-2 font-medium">
              {card.subtitle}
            </div>
          </div>
        );
      })}
    </div>
  );
}
