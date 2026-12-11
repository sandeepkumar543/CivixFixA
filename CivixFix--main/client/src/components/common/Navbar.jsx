import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Shield, PlusCircle, LogOut, LayoutDashboard, FileText, MapPin, Search, Building2, HelpCircle, Menu, X } from 'lucide-react';
import { NotificationBell } from '../notifications/NotificationBell';

export const Navbar = () => {
  const { user, logout, isAuthenticated, isAdmin, isWorker } = useAuth();
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const getDashboardLink = () => {
    if (isAdmin) return '/admin/dashboard';
    if (isWorker) return '/worker/dashboard';
    return '/citizen/dashboard';
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-12 h-12 rounded-lg bg-brand-700 flex items-center justify-center text-white shadow-md group-hover:bg-brand-800 transition-colors">
                <Shield className="w-6 h-6" />
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-bold tracking-tight text-brand-900 leading-none">
                  Civic<span className="text-brand-600">Fix</span>
                </span>
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest mt-1">
                  Public Service Portal
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-8 text-sm font-medium">
            <Link
              to="/"
              className={`transition-colors border-b-2 py-7 ${
                location.pathname === '/' ? 'border-brand-600 text-brand-700 font-semibold' : 'border-transparent text-gray-600 hover:text-brand-600 hover:border-gray-300'
              }`}
            >
              Home
            </Link>

            <Link
              to="/services"
              className={`flex items-center gap-1.5 transition-colors border-b-2 py-7 ${
                location.pathname === '/services' ? 'border-brand-600 text-brand-700 font-semibold' : 'border-transparent text-gray-600 hover:text-brand-600 hover:border-gray-300'
              }`}
            >
              Services Directory
            </Link>

            <Link
              to="/track"
              className={`flex items-center gap-1.5 transition-colors border-b-2 py-7 ${
                location.pathname === '/track' ? 'border-brand-600 text-brand-700 font-semibold' : 'border-transparent text-gray-600 hover:text-brand-600 hover:border-gray-300'
              }`}
            >
              Track Grievance
            </Link>

            <Link
              to="/about"
              className={`flex items-center gap-1.5 transition-colors border-b-2 py-7 ${
                location.pathname === '/about' ? 'border-brand-600 text-brand-700 font-semibold' : 'border-transparent text-gray-600 hover:text-brand-600 hover:border-gray-300'
              }`}
            >
              About & Help
            </Link>

            {isAuthenticated && (
              <Link
                to={getDashboardLink()}
                className={`flex items-center gap-1.5 transition-colors border-b-2 py-7 ${
                  location.pathname.includes('/dashboard') ? 'border-brand-600 text-brand-700 font-semibold' : 'border-transparent text-gray-600 hover:text-brand-600 hover:border-gray-300'
                }`}
              >
                Dashboard
              </Link>
            )}
          </div>

          {/* Right Action Buttons & User Menu */}
          <div className="hidden sm:flex items-center gap-4">
            <Link
              to="/citizen/create-complaint"
              className="flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              Report Issue
            </Link>

            {isAuthenticated ? (
              <div className="flex items-center gap-4 border-l border-gray-200 pl-4">
                <NotificationBell />

                <div className="relative">
                  <button
                    onClick={() => setShowUserDropdown(!showUserDropdown)}
                    className="flex items-center gap-2 p-1 rounded-md hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
                  >
                    <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-bold border border-brand-200">
                      {user?.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <span className="text-sm font-medium text-gray-700">
                      {user?.name?.split(' ')[0]}
                    </span>
                  </button>

                  {showUserDropdown && (
                    <div className="absolute right-0 mt-2 w-56 rounded-md bg-white border border-gray-200 shadow-lg py-1 z-50">
                      <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 rounded-t-md">
                        <p className="text-sm font-semibold text-gray-900 truncate">{user?.name}</p>
                        <p className="text-xs text-gray-500 font-medium mt-0.5 capitalize">{user?.role} Account</p>
                      </div>

                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
                          logout();
                          navigate('/login');
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 border-l border-gray-200 pl-4">
                <Link
                  to="/login"
                  className="text-sm font-medium text-brand-700 hover:text-brand-800 hover:bg-brand-50 px-4 py-2 rounded-md transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="text-sm font-medium px-4 py-2 rounded-md bg-gray-900 hover:bg-gray-800 text-white shadow-sm transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex sm:hidden items-center gap-4">
            {isAuthenticated && <NotificationBell />}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 focus:outline-none"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-gray-200 bg-white">
          <div className="px-2 pt-2 pb-3 space-y-1">
            <Link to="/" className="block px-3 py-2 rounded-md text-base font-medium text-gray-900 hover:bg-gray-50">Home</Link>
            <Link to="/services" className="block px-3 py-2 rounded-md text-base font-medium text-gray-900 hover:bg-gray-50">Services</Link>
            <Link to="/track" className="block px-3 py-2 rounded-md text-base font-medium text-gray-900 hover:bg-gray-50">Track Grievance</Link>
            <Link to="/about" className="block px-3 py-2 rounded-md text-base font-medium text-gray-900 hover:bg-gray-50">About</Link>
            {isAuthenticated && (
              <Link to={getDashboardLink()} className="block px-3 py-2 rounded-md text-base font-medium text-brand-700 hover:bg-brand-50">Dashboard</Link>
            )}
          </div>
          <div className="pt-4 pb-4 border-t border-gray-200">
            <div className="px-4 flex items-center gap-3">
              <Link to="/citizen/create-complaint" className="flex-1 flex justify-center items-center gap-2 px-4 py-2 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-brand-600 hover:bg-brand-700">
                Report Issue
              </Link>
            </div>
            {!isAuthenticated && (
              <div className="mt-4 px-4 flex gap-3">
                <Link to="/login" className="flex-1 text-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-base font-medium text-gray-700 bg-white hover:bg-gray-50">Log In</Link>
                <Link to="/register" className="flex-1 text-center px-4 py-2 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-gray-900 hover:bg-gray-800">Register</Link>
              </div>
            )}
            {isAuthenticated && (
              <div className="mt-4 px-2">
                <button
                  onClick={() => { logout(); navigate('/login'); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-base font-medium text-red-600 hover:bg-red-50"
                >
                  <LogOut className="w-5 h-5" />
                  Sign Out ({user?.name})
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
