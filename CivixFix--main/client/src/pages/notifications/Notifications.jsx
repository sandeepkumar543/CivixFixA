import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Filter, Wrench, ShieldCheck, Sparkles, AlertCircle, ArrowRight } from 'lucide-react';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { notificationService } from '../../services/api';

export const Notifications = () => {
  const { user } = useAuth();
  const { markAsRead, markAllAsRead, fetchUnreadCount } = useNotification();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const navigate = useNavigate();

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationService.getNotifications({
        page,
        limit: 15,
        unread: unreadOnly ? 'true' : undefined
      });
      setNotifications(res.data?.notifications || []);
      setTotalPages(res.data?.pagination?.pages || 1);
    } catch (err) {
      console.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [page, unreadOnly]);

  const handleMarkItemRead = async (id, e) => {
    e.stopPropagation();
    await markAsRead(id);
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    fetchUnreadCount();
  };

  const handleMarkAllRead = async () => {
    await markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleItemClick = async (notif) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
    }

    if (notif.complaint || notif.complaintId) {
      const cId = notif.complaint?._id || notif.complaint || notif.complaintId;
      const role = String(user?.role || '').toLowerCase();
      if (role === 'admin') {
        navigate('/admin/complaints');
      } else if (role === 'worker') {
        navigate('/worker/complaints');
      } else {
        navigate(`/citizen/complaints/${cId}`);
      }
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'complaint_assigned':
        return <Wrench className="w-5 h-5 text-blue-400" />;
      case 'complaint_resolved':
      case 'complaint_verified':
        return <ShieldCheck className="w-5 h-5 text-emerald-400" />;
      case 'ai_analysis_completed':
        return <Sparkles className="w-5 h-5 text-indigo-400" />;
      default:
        return <AlertCircle className="w-5 h-5 text-amber-400" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="p-6 rounded-3xl glass-panel border border-slate-700/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-indigo-400" /> Notifications Inbox
          </h1>
          <p className="text-xs text-slate-300 mt-1">Real-time alerts, complaint assignment notices, and status workflow updates.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setUnreadOnly(!unreadOnly)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 border ${
              unreadOnly
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <Filter className="w-3.5 h-3.5" /> {unreadOnly ? 'Showing Unread Only' : 'All Notifications'}
          </button>

          <button
            onClick={handleMarkAllRead}
            className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-colors flex items-center gap-1.5"
          >
            <CheckCheck className="w-3.5 h-3.5" /> Mark All as Read
          </button>
        </div>
      </div>

      {/* List */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center glass-panel border border-slate-800 rounded-3xl text-xs text-slate-400">
            No notifications found.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => handleItemClick(n)}
              className={`p-5 rounded-2xl glass-card border transition-all cursor-pointer flex items-start justify-between gap-4 ${
                !n.isRead ? 'border-indigo-500/40 bg-indigo-500/10' : 'border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="p-3 rounded-2xl bg-slate-800 border border-slate-700/80 shrink-0 mt-0.5">
                  {getTypeIcon(n.type)}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className={`text-sm font-bold ${!n.isRead ? 'text-white' : 'text-slate-200'}`}>{n.title}</h3>
                    {!n.isRead && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-500 text-white">
                        New
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{n.message}</p>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-1">
                    <span>{new Date(n.createdAt).toLocaleString()}</span>
                    {n.complaint && (
                      <span className="text-indigo-400 font-semibold hover:underline flex items-center gap-0.5">
                        View Related Ticket <ArrowRight className="w-3 h-3 inline" />
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {!n.isRead && (
                <button
                  onClick={(e) => handleMarkItemRead(n._id, e)}
                  title="Mark as read"
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs pt-4">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-50 font-bold"
          >
            ← Previous
          </button>
          <span className="text-slate-400 font-semibold">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-50 font-bold"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
};
