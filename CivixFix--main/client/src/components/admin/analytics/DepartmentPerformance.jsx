import React from 'react';
import { Building2, CheckCircle2, Clock, Award, ShieldAlert } from 'lucide-react';

export default function DepartmentPerformance({ departments = [] }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm mb-6">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
        <div className="p-2 bg-brand-50 rounded-lg border border-brand-100 text-brand-600">
          <Building2 className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">Department Resolution Performance</h3>
          <p className="text-xs text-gray-500">Workload, resolution efficiency, and response velocity by civic department</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-gray-500 font-medium">
              <th className="py-3 px-3">Department Name</th>
              <th className="py-3 px-3 text-center">Total Assigned</th>
              <th className="py-3 px-3 text-center">Resolved</th>
              <th className="py-3 px-3 text-center">In Progress</th>
              <th className="py-3 px-3 text-center">Resolution Rate</th>
              <th className="py-3 px-3 text-center">Avg. Time</th>
              <th className="py-3 px-3 text-right">Efficiency Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {departments.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-gray-500">
                  No department metrics found for current selection
                </td>
              </tr>
            ) : (
              departments.map((dept, index) => {
                const rate = dept.resolutionRatePct || 0;
                let badgeColor = 'bg-red-50 text-red-700 border-red-200';
                if (rate >= 80) badgeColor = 'bg-green-50 text-green-700 border-green-200';
                else if (rate >= 50) badgeColor = 'bg-amber-50 text-amber-700 border-amber-200';

                return (
                  <tr key={index} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-3 font-semibold text-gray-900 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-brand-500" />
                      {dept.departmentName}
                    </td>
                    <td className="py-3 px-3 text-center font-medium text-gray-700">
                      {dept.totalAssigned}
                    </td>
                    <td className="py-3 px-3 text-center text-green-600 font-semibold">
                      {dept.resolvedCount}
                    </td>
                    <td className="py-3 px-3 text-center text-amber-600 font-medium">
                      {dept.inProgressCount}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${badgeColor}`}>
                        {rate}%
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center text-gray-500">
                      {dept.avgResolutionTimeFormatted}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden max-w-[100px] ml-auto">
                        <div
                          className="bg-gradient-to-r from-brand-500 to-green-400 h-full rounded-full"
                          style={{ width: `${Math.min(rate, 100)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
