import React from 'react';
import { Shield, Mail, Phone, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer = () => {
  return (
    <footer className="bg-brand-950 text-gray-300 py-12 mt-auto border-t-4 border-brand-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 md:gap-12 mb-8">
          {/* Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-brand-700 flex items-center justify-center text-white">
                <Shield className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold text-white">
                CivicFix
              </span>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed">
              The official municipal civic grievance & public service management portal. Designed to keep our city clean, safe, and efficient.
            </p>
            <div className="space-y-2 text-sm pt-2">
              <div className="flex items-center gap-2 text-gray-400">
                <Phone className="w-4 h-4 text-brand-400" />
                <span>Helpline: 1800-CIVIC-FIX</span>
              </div>
              <div className="flex items-center gap-2 text-gray-400">
                <Mail className="w-4 h-4 text-brand-400" />
                <span>support@civicfix.gov</span>
              </div>
              <div className="flex items-center gap-2 text-gray-400">
                <MapPin className="w-4 h-4 text-brand-400" />
                <span>Municipal Headquarters</span>
              </div>
            </div>
          </div>

          {/* Citizen Services */}
          <div>
            <h3 className="text-white font-semibold mb-4 uppercase text-sm tracking-wider">Citizen Services</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/citizen/create-complaint" className="hover:text-brand-400 transition-colors">Report an Issue</Link></li>
              <li><Link to="/track" className="hover:text-brand-400 transition-colors">Track Grievance</Link></li>
              <li><Link to="/services" className="hover:text-brand-400 transition-colors">Services Directory</Link></li>
              <li><Link to="/login" className="hover:text-brand-400 transition-colors">Citizen Login</Link></li>
              <li><Link to="/register" className="hover:text-brand-400 transition-colors">New Registration</Link></li>
            </ul>
          </div>

          {/* Departments */}
          <div>
            <h3 className="text-white font-semibold mb-4 uppercase text-sm tracking-wider">Departments</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/services" className="hover:text-brand-400 transition-colors">Roads & Traffic</Link></li>
              <li><Link to="/services" className="hover:text-brand-400 transition-colors">Water & Sanitation</Link></li>
              <li><Link to="/services" className="hover:text-brand-400 transition-colors">Electricity & Power</Link></li>
              <li><Link to="/services" className="hover:text-brand-400 transition-colors">Parks & Recreation</Link></li>
              <li><Link to="/services" className="hover:text-brand-400 transition-colors">Waste Management</Link></li>
            </ul>
          </div>

          {/* Legal & Help */}
          <div>
            <h3 className="text-white font-semibold mb-4 uppercase text-sm tracking-wider">Legal & Help</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-brand-400 transition-colors">About CivicFix</Link></li>
              <li><Link to="/contact" className="hover:text-brand-400 transition-colors">Contact Us</Link></li>
              <li><Link to="/privacy" className="hover:text-brand-400 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-brand-400 transition-colors">Terms of Service</Link></li>
              <li><Link to="/accessibility" className="hover:text-brand-400 transition-colors">Accessibility</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-brand-800 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <div>
            © {new Date().getFullYear()} CivicFix Platform. All rights reserved.
          </div>
          <div className="flex gap-4">
            <span>Last Updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
            <Link to="/sitemap" className="hover:text-white transition-colors">Sitemap</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
