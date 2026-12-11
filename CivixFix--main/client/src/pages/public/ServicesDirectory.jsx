import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Clock, Shield, PlusCircle, Wrench, Droplets, Zap, Trash2, ShieldAlert, ArrowRight } from 'lucide-react';
import api from '../../services/api';

export const ServicesDirectory = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/public/services')
      .then((res) => {
        setServices(res.data?.services || res.data?.data?.services || []);
      })
      .catch(() => {
        // Fallback default services directory
        setServices([
          {
            id: 'roads',
            name: 'Road Repair & Pothole Maintenance',
            category: 'road',
            departmentCode: 'ROADS',
            slaHours: 48,
            description: 'Report hazardous potholes, damaged street pavement, broken curbs, and missing road signage.',
            requiredInfo: 'Photo of defect, exact street address, and approximate width/depth of pothole.'
          },
          {
            id: 'water',
            name: 'Water Supply & Main Pipeline Leaks',
            category: 'water',
            departmentCode: 'WATER',
            slaHours: 24,
            description: 'Report pipe bursts, clean water leakage, low water pressure, or contaminated supply lines.',
            requiredInfo: 'Location of leak, duration of issue, and pipeline visibility.'
          },
          {
            id: 'electricity',
            name: 'Street Lighting & Power Lines',
            category: 'streetlight',
            departmentCode: 'ELEC',
            slaHours: 24,
            description: 'Report unlit street lamps, flickering lights, exposed electrical wires, and transformer sparks.',
            requiredInfo: 'Pole identification number (if visible), photo of pole, street location.'
          },
          {
            id: 'garbage',
            name: 'Solid Waste & Garbage Collection',
            category: 'garbage',
            departmentCode: 'SAN',
            slaHours: 24,
            description: 'Report overflowed public dumpsters, uncollected residential waste, and illegal dumping sites.',
            requiredInfo: 'Photo of waste accumulation, volume estimate, and landmark address.'
          },
          {
            id: 'drainage',
            name: 'Sewerage & Stormwater Drainage',
            category: 'drainage',
            departmentCode: 'DRAIN',
            slaHours: 48,
            description: 'Report clogged street gutters, overflowing sewage manholes, and monsoon waterlogging.',
            requiredInfo: 'Address of clogged drain, blockage severity, and flood level.'
          }
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  const getServiceIcon = (category) => {
    switch (category) {
      case 'road':
        return <Wrench className="w-6 h-6 text-amber-600" />;
      case 'water':
        return <Droplets className="w-6 h-6 text-cyan-600" />;
      case 'streetlight':
        return <Zap className="w-6 h-6 text-yellow-600" />;
      case 'garbage':
        return <Trash2 className="w-6 h-6 text-green-600" />;
      default:
        return <Building2 className="w-6 h-6 text-brand-600" />;
    }
  };

  const getServiceIconBg = (category) => {
    switch (category) {
      case 'road':
        return 'bg-amber-50 border-amber-200';
      case 'water':
        return 'bg-cyan-50 border-cyan-200';
      case 'streetlight':
        return 'bg-yellow-50 border-yellow-200';
      case 'garbage':
        return 'bg-green-50 border-green-200';
      default:
        return 'bg-brand-50 border-brand-200';
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16 pt-8 px-4 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="p-8 rounded-xl bg-white border border-gray-200 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <Building2 className="w-8 h-8 text-brand-600" />
          <h1 className="text-3xl font-bold text-gray-900">Municipal Services Directory</h1>
        </div>
        <p className="text-sm text-gray-600 max-w-3xl leading-relaxed">
          Official catalog of municipal civic services provided by local government departments. Review target Service Level Agreements (SLAs), required submission details, and report grievances directly to responsible department officers.
        </p>
      </div>

      {/* Services Cards Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {loading ? (
          <div className="col-span-full py-12 text-center text-sm text-gray-500">Loading municipal services catalog...</div>
        ) : (
          services.map((s) => (
            <div key={s.id || s.name} className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-lg border ${getServiceIconBg(s.category)}`}>
                    {getServiceIcon(s.category)}
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-brand-700 border border-brand-200 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-brand-600" /> SLA: {s.slaHours} Hours
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{s.name}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{s.description}</p>
                </div>

                <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 space-y-1.5">
                  <span className="text-xs font-bold text-gray-700 uppercase tracking-wider block">Required Information:</span>
                  <p className="text-sm text-gray-600 leading-relaxed">{s.requiredInfo}</p>
                </div>
              </div>

              <div className="pt-6 mt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs font-mono font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded">Dept Code: {s.departmentCode}</span>
                <Link
                  to={`/citizen/create-complaint?category=${s.category}`}
                  className="px-5 py-2.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors flex items-center gap-2"
                >
                  Report {s.category ? s.category.toUpperCase() : 'ISSUE'} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
