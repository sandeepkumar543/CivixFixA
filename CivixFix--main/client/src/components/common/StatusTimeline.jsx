import React from 'react';
import { CheckCircle2, Clock, Wrench, ShieldCheck, XCircle } from 'lucide-react';

export const StatusTimeline = ({ history = [], currentStatus }) => {
  const steps = [
    { key: 'SUBMITTED', title: 'Submitted', icon: Clock },
    { key: 'IN_PROGRESS', title: 'In Progress', icon: Wrench },
    { key: 'RESOLVED_PENDING_VERIFICATION', title: 'Resolved (Pending Verification)', icon: CheckCircle2 },
    { key: 'CLOSED', title: 'Closed & Verified', icon: ShieldCheck }
  ];

  const getStepStatus = (stepKey) => {
    const statusOrder = ['SUBMITTED', 'IN_PROGRESS', 'RESOLVED_PENDING_VERIFICATION', 'CLOSED'];
    const currentIndex = statusOrder.indexOf(currentStatus);
    const stepIndex = statusOrder.indexOf(stepKey);

    if (currentStatus === 'REJECTED') {
      return stepKey === 'SUBMITTED' ? 'completed' : 'disabled';
    }

    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'active';
    return 'upcoming';
  };

  return (
    <div className="py-4">
      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-6">
        Complaint Lifecycle Stepper
      </h4>

      <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-0">
        {/* Connector line for desktop */}
        <div className="hidden md:block absolute top-5 left-8 right-8 h-0.5 bg-slate-800 -z-0" />

        {steps.map((step, idx) => {
          const Icon = step.icon;
          const status = getStepStatus(step.key);

          let circleStyle = 'bg-slate-800 text-slate-500 border-slate-700';
          if (status === 'completed') circleStyle = 'bg-emerald-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/30';
          if (status === 'active') circleStyle = 'bg-blue-600 text-white border-blue-400 shadow-lg shadow-blue-600/30 animate-pulse';

          const matchingAudit = history.find((h) => h.status === step.key);

          return (
            <div key={step.key} className="relative flex md:flex-col items-center gap-3 md:gap-2 z-10 text-left md:text-center flex-1">
              <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${circleStyle}`}>
                <Icon className="w-5 h-5" />
              </div>

              <div>
                <h5 className={`text-xs font-bold ${status === 'active' ? 'text-blue-400' : status === 'completed' ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {step.title}
                </h5>

                {matchingAudit && (
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {new Date(matchingAudit.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
