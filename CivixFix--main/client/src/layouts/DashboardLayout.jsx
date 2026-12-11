import React from 'react';
import { Outlet } from 'react-router-dom';
import { TopBar } from '../components/common/TopBar';
import { Navbar } from '../components/common/Navbar';
import { Sidebar } from '../components/common/Sidebar';
import { Footer } from '../components/common/Footer';

export const DashboardLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50 text-gray-900 selection:bg-brand-600 selection:text-white">
      <TopBar />
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
      <Footer />
    </div>
  );
};
