import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  PlusCircle,
  FileText,
  Users,
  Building2,
  BarChart3,
  CheckSquare,
  Shield,
  Wrench,
  UserCheck,
  Bell,
  Settings,
  Map,
  ClipboardList
} from 'lucide-react';

export const Sidebar = () => {
  const { user, isAdmin, isWorker, isCitizen } = useAuth();
  const location = useLocation();

  const citizenNav = [
    { label: 'Overview', path: '/citizen/dashboard', icon: LayoutDashboard },
    { label: 'Report Issue', path: '/citizen/create-complaint', icon: PlusCircle },
    { label: 'My Complaints', path: '/citizen/my-complaints', icon: FileText }
  ];

  const workerNav = [
    { label: 'Worker Dashboard', path: '/worker/dashboard', icon: LayoutDashboard },
    { label: 'Assigned Tasks', path: '/worker/assigned', icon: CheckSquare }
  ];

  const adminNav = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Complaints', path: '/admin/complaints', icon: FileText },
    { label: 'Live Map', path: '/admin/map', icon: Map },
    { label: 'Workers', path: '/admin/workers', icon: Wrench },
    { label: 'Citizens', path: '/admin/users', icon: Users },
    { label: 'Departments', path: '/admin/departments', icon: Building2 },
    { label: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
    { label: 'Audit Trail', path: '/admin/audit-logs', icon: Shield },
    { label: 'Notifications', path: '/admin/notifications', icon: Bell },
    { label: 'Settings', path: '/admin/settings', icon: Settings }
  ];

  const navItems = isAdmin ? adminNav : isWorker ? workerNav : citizenNav;

  return (
    <aside className="w-64 bg-white border-r border-gray-200 shadow-sm hidden md:flex flex-col min-h-[calc(100vh-4rem)] p-4">
      {/* Role Profile Badge */}
      <div className="p-3 mb-6 rounded-lg bg-gray-50 border border-gray-200 flex items-center gap-3">
        <div className="w-10 h-10 rounded-md bg-brand-700 text-white flex items-center justify-center font-bold text-sm shadow-sm">
          {isAdmin ? <Shield className="w-5 h-5" /> : isWorker ? <Wrench className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
        </div>
        <div className="overflow-hidden">
          <h4 className="text-sm font-semibold text-gray-900 truncate">{user?.name}</h4>
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600">
            {user?.role} Account
          </span>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-50 text-brand-700 border-l-4 border-brand-600'
                  : 'text-gray-600 hover:text-brand-700 hover:bg-gray-50 border-l-4 border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-brand-600' : 'text-gray-400'}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* System Status Footnote */}
      <div className="pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between px-2 text-xs text-gray-500 font-medium">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
            System Live
          </span>
          <span className="text-gray-400">v1.0.0</span>
        </div>
      </div>
    </aside>
  );
};
