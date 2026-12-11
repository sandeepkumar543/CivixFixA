import React from 'react';
import { Link } from 'react-router-dom';
import { Globe, Phone, HelpCircle, Eye } from 'lucide-react';

export const TopBar = () => {
  return (
    <div className="bg-brand-900 text-brand-50 text-xs py-1.5 px-4 sm:px-6 lg:px-8 border-b border-brand-800">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
        <div className="flex items-center gap-4 opacity-90">
          <span className="font-semibold tracking-wide">Government Citizen Service Portal</span>
        </div>
        
        <div className="flex items-center gap-4 sm:gap-6 font-medium">
          <button className="flex items-center gap-1.5 hover:text-white transition-colors" title="Accessibility Options">
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Accessibility</span>
          </button>
          
          <button className="flex items-center gap-1.5 hover:text-white transition-colors" title="Change Language">
            <Globe className="w-3.5 h-3.5" />
            <span>English</span>
          </button>
          
          <Link to="/help" className="flex items-center gap-1.5 hover:text-white transition-colors">
            <HelpCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Help Center</span>
          </Link>
          
          <Link to="/contact" className="flex items-center gap-1.5 hover:text-white transition-colors">
            <Phone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Contact Us</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
