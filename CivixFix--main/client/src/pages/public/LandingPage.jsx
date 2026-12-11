import React, { useState, useEffect } from 'react'; // Force HMR
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Search, MapPin, ArrowRight, Activity, FileText, CheckCircle, BarChart, Building2, Bell } from 'lucide-react';
import api from '../../services/api';
import { ASSETS } from '../../config/assets';
import { BackgroundVideo } from '../../components/common/BackgroundVideo';
import { StatusBadge, CategoryBadge } from '../../components/common/Badge';

export const LandingPage = () => {
  const [stats, setStats] = useState({ total: 0, resolved: 0, avgHours: 0, departments: 0 });
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [searchRef, setSearchRef] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const navigate = useNavigate();

  const slides = [
    {
      img: '/assets/images/civic-action-banner.jpg',
      title: 'A Smarter, Cleaner City',
      desc: 'Together we can build a modern, sustainable infrastructure.'
    },
    {
      img: '/assets/images/slide1.jpg',
      title: 'Keep Our Parks Green',
      desc: 'Responsible citizens recycle and keep public spaces beautiful.'
    },
    {
      img: '/assets/images/slide2.jpg',
      title: 'Dedicated Municipal Teams',
      desc: 'Our field workers are always on the ground to fix issues.'
    },
    {
      img: '/assets/images/slide3.jpg',
      title: 'Report Issues Instantly',
      desc: 'See a problem? Snap a picture and report it through CivicFix.'
    }
  ];

  useEffect(() => {
    const slideTimer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(slideTimer);
  }, [slides.length]);

  useEffect(() => {
    api.get('/public/overview').then((res) => {
      if (res.data) {
        setStats({
          total: res.data.total || 0,
          resolved: res.data.resolved || 0,
          avgHours: res.data.avgHours || 0,
          departments: res.data.departments || 0
        });
        if (res.data.recentComplaints) {
          setRecentComplaints(res.data.recentComplaints);
        }
      }
    }).catch((err) => console.log(err));
  }, []);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    if (searchRef.trim()) {
      navigate(`/track/${searchRef.trim()}`);
    }
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative bg-gray-900 rounded-2xl overflow-hidden shadow-xl border border-gray-800 h-[60vh] min-h-[500px] flex items-center justify-center">
        <div 
          className="absolute inset-0 bg-[url('/assets/images/hero-bg.jpg')] bg-cover bg-center opacity-40"
          style={{ animation: 'pan-image 60s linear infinite alternate' }}
        ></div>
        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center space-y-8">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-tight drop-shadow-lg">
            Your City. Your Voice. <br className="hidden sm:block" />
            <span className="text-brand-300">Better Civic Services.</span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-100 max-w-2xl mx-auto drop-shadow-md">
            The official portal to report civic issues, track complaints in real-time, and stay informed about public service resolutions in your neighborhood.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              to="/citizen/create-complaint"
              className="w-full sm:w-auto px-8 py-4 rounded-md bg-white hover:bg-gray-100 text-brand-900 font-bold text-lg shadow-lg transition-all flex items-center justify-center gap-2 transform hover:-translate-y-0.5"
            >
              Report a Civic Issue <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Track Complaint Bar */}
      <section className="max-w-4xl mx-auto -mt-24 relative z-20 px-4">
        <div className="relative bg-gray-900 rounded-xl shadow-lg border border-gray-800 p-6 sm:p-8 overflow-hidden">
          <div className="absolute inset-0 bg-[url('/assets/images/tracking-bg.jpg')] bg-cover bg-center opacity-60 mix-blend-screen pointer-events-none"></div>
          <div className="absolute inset-0 bg-gray-900/40"></div>
          <div className="relative z-10 text-center mb-6">
            <h2 className="text-xl font-bold text-white">Track Your Complaint</h2>
            <p className="text-sm text-gray-300 mt-1">Enter your reference number to check current status</p>
          </div>
          <form onSubmit={handleTrackSubmit} className="relative z-10 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="e.g. CF-2023-XXXX"
                value={searchRef}
                onChange={(e) => setSearchRef(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white/10 backdrop-blur-md border border-gray-600 rounded-md text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-brand-400 transition-shadow shadow-inner"
                required
              />
            </div>
            <button
              type="submit"
              className="px-8 py-3 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-md shadow-sm transition-colors whitespace-nowrap"
            >
              Track Status
            </button>
          </form>
        </div>
      </section>

      {/* Quick Citizen Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-gray-900">Civic Services</h2>
          <div className="w-16 h-1 bg-brand-600 mx-auto mt-4 rounded-full"></div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { title: 'Road Damage', img: ASSETS.images.categories.roads, link: '/citizen/create-complaint' },
            { title: 'Garbage & Sanitation', img: ASSETS.images.categories.sanitation, link: '/citizen/create-complaint' },
            { title: 'Street Lights', img: ASSETS.images.categories.streetlights, link: '/citizen/create-complaint' },
            { title: 'Water Supply', img: ASSETS.images.categories.water, link: '/citizen/create-complaint' },
            { title: 'Drainage', img: ASSETS.images.categories.drainage, link: '/citizen/create-complaint' },
            { title: 'Public Parks', img: ASSETS.images.categories.parks, link: '/citizen/create-complaint' },
            { title: 'Public Infrastructure', img: ASSETS.images.categories.infrastructure, link: '/citizen/create-complaint' },
            { title: 'Other Services', img: ASSETS.images.categories.other, link: '/citizen/create-complaint' }
          ].map((service, idx) => (
            <Link key={idx} to={service.link} className="relative rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all group h-40 border border-gray-200 bg-white block">
              <img src={service.img} alt={service.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-gray-900/90 via-gray-900/40 to-transparent"></div>
              <div className="absolute inset-x-0 bottom-0 p-4">
                <span className="text-sm font-bold text-white group-hover:text-brand-300 transition-colors flex items-center justify-between">
                  {service.title} <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="relative bg-gray-50 border-y border-gray-200 py-20 overflow-hidden">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">How CivicFix Works</h2>
            <p className="text-gray-500 mt-3 text-lg">A transparent four-step process to resolve civic issues</p>
          </div>
          <div className="grid md:grid-cols-4 gap-8 relative">
            <div className="hidden md:block absolute top-20 left-[10%] right-[10%] h-0.5 bg-gray-300 -z-10 border-t border-dashed border-gray-400"></div>
            {[
              { step: '1', title: 'Report', desc: 'Citizen reports an issue with photo and location.', img: '/assets/images/story-report.jpg' },
              { step: '2', title: 'Assign', desc: 'System automatically routes to the correct department.', img: '/assets/images/story-route.jpg' },
              { step: '3', title: 'Resolve', desc: 'Field workers fix the issue and upload proof.', img: '/assets/images/story-resolve.jpg' },
              { step: '4', title: 'Improve', desc: 'Citizen verifies the resolution and the city improves.', img: '/assets/images/hero-bg.jpg' }
            ].map((item, idx) => (
              <div key={idx} className="flex flex-col text-center bg-white rounded-2xl shadow-sm border border-gray-200 hover:shadow-xl transition-all group overflow-hidden transform hover:-translate-y-1">
                <div className="w-full h-40 relative overflow-hidden bg-gray-200">
                  <img src={item.img} alt={item.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 to-transparent"></div>
                  <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                    <div className="w-12 h-12 rounded-full bg-brand-600 border-2 border-white shadow-md flex items-center justify-center text-lg font-bold text-white transition-transform group-hover:scale-110">
                      {item.step}
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-gray-600">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* CivicFix In Action Video Section */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 rounded-2xl overflow-hidden border border-gray-200 shadow-sm mt-10 bg-white">
        <div className="absolute inset-0 bg-cover bg-center opacity-5 pointer-events-none" style={{ backgroundImage: `url(${ASSETS.images.citizenBanner})` }}></div>
        <div className="relative z-10 text-center mb-10">
          <h2 className="text-3xl font-bold text-gray-900">CivicFix in Action</h2>
          <p className="text-gray-500 mt-3 text-lg">From reporting a problem to getting it resolved.</p>
          <div className="w-16 h-1 bg-brand-600 mx-auto mt-4 rounded-full"></div>
        </div>
        <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-gray-200 bg-gray-900 aspect-video max-w-4xl mx-auto">
          {slides.map((slide, idx) => (
            <div 
              key={idx}
              className={`absolute inset-0 w-full h-full bg-cover bg-center transition-opacity duration-1000 ${activeSlide === idx ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
              style={{ 
                backgroundImage: `url('${slide.img}')`,
                animation: activeSlide === idx ? 'pan-image 20s linear infinite alternate' : 'none'
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-gray-900/90 via-transparent to-transparent"></div>
              <div className="absolute bottom-8 left-8 right-8 text-center sm:text-left">
                <h3 className="text-2xl sm:text-3xl font-bold text-white mb-2 drop-shadow-md">{slide.title}</h3>
                <p className="text-gray-200 text-lg sm:text-xl drop-shadow-md">{slide.desc}</p>
              </div>
            </div>
          ))}

          {/* Slider Indicators */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
            {slides.map((_, idx) => (
              <button 
                key={idx} 
                onClick={() => setActiveSlide(idx)}
                className={`w-3 h-3 rounded-full transition-all ${activeSlide === idx ? 'bg-brand-500 w-8' : 'bg-white/50 hover:bg-white/80'}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Recent Activity & Stats Container */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-3 gap-8">
          
          {/* Live Activity */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between border-b border-gray-200 pb-2">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Activity className="w-5 h-5 text-brand-600" /> Recent Civic Activity
              </h2>
              <Link to="/track" className="text-sm font-semibold text-brand-600 hover:text-brand-800">View All →</Link>
            </div>
            
            {recentComplaints.length > 0 ? (
              <div className="space-y-4">
                {recentComplaints.map((c) => (
                  <div key={c._id} className="bg-white border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">#{c.ticketId}</span>
                          <span className="text-xs text-gray-400">{new Date(c.createdAt).toLocaleDateString()}</span>
                        </div>
                        <h3 className="text-base font-bold text-gray-900 line-clamp-1">{c.title}</h3>
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 mt-3 pt-3 border-t border-gray-100">
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-gray-400" /> {c.location?.address || 'Location provided'}</span>
                      <CategoryBadge category={c.category} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-gray-500 text-sm">No recent complaints to display.</p>
              </div>
            )}
          </div>

          {/* Statistics Section */}
          <div className="space-y-6">
            <div className="border-b border-gray-200 pb-2">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <BarChart className="w-5 h-5 text-brand-600" /> Portal Statistics
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4">
              <div className="bg-white border border-gray-200 rounded-lg p-6 flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-md"><FileText className="w-6 h-6" /></div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Grievances</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total || 0}</p>
                </div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-6 flex items-center gap-4">
                <div className="p-3 bg-green-50 text-green-600 rounded-md"><CheckCircle className="w-6 h-6" /></div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Issues Resolved</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.resolved || 0}</p>
                </div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-6 flex items-center gap-4">
                <div className="p-3 bg-purple-50 text-purple-600 rounded-md"><Building2 className="w-6 h-6" /></div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Active Departments</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.departments || 5}</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>
    </div>
  );
};
