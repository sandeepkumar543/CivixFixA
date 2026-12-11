import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { complaintService, commentService, ratingService } from '../../services/api';
import { connectSocket } from '../../services/socket';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { MapPin, Clock, CheckCircle2, User, Building2, AlertCircle, Image as ImageIcon, Star, Hash, Shield, Camera, AlertTriangle, MessageSquare, Send } from 'lucide-react';
import { AIPanel } from '../../components/admin/AIPanel';
import { ComplaintMap } from '../../components/map/ComplaintMap';
import ComplaintTimeline from '../../components/complaints/ComplaintTimeline';
import PageLoader from '../../components/common/PageLoader';
import ErrorState from '../../components/common/ErrorState';

// Star Rating Component
function StarRating({ value, onChange, readonly = false }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type={readonly ? 'button' : 'button'}
          disabled={readonly}
          onClick={() => !readonly && onChange && onChange(star)}
          onMouseEnter={() => !readonly && setHovered(star)}
          onMouseLeave={() => !readonly && setHovered(0)}
          className={`transition-colors ${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110 transition-transform'}`}
        >
          <Star
            className={`w-6 h-6 ${
              (hovered || value) >= star
                ? 'text-yellow-400 fill-yellow-400'
                : 'text-gray-300'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export const ComplaintDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();

  const [complaint, setComplaint] = useState(null);
  const [statusHistory, setStatusHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Feedback state
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSatisfied, setFeedbackSatisfied] = useState(true);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState('');

  // Comments state
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState('');

  const fetchComplaintDetails = async () => {
    try {
      const res = await complaintService.getComplaintById(id);
      setComplaint(res.data?.complaint || res.complaint || null);
      setStatusHistory(res.data?.statusHistory || res.statusHistory || []);
    } catch (err) {
      setError(err.message || 'Failed to load complaint details');
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    try {
      const res = await commentService.getComments(id);
      setComments(res.data?.comments || []);
    } catch (err) {
      // Non-blocking if comments fail to load
    }
  };

  useEffect(() => {
    fetchComplaintDetails();
    fetchComments();

    const socket = connectSocket();
    if (socket && id) {
      socket.emit('join_complaint_room', id);

      const handleUpdate = (data) => {
        if (data.complaintId === id || data.id === id) {
          fetchComplaintDetails();
        }
      };

      const handleCommentAdded = (data) => {
        if (data?.comment) {
          setComments((prev) =>
            prev.some((c) => c._id === data.comment._id) ? prev : [...prev, data.comment]
          );
        }
      };

      socket.on('complaint:updated', handleUpdate);
      socket.on('comment:added', handleCommentAdded);

      return () => {
        socket.off('complaint:updated', handleUpdate);
        socket.off('comment:added', handleCommentAdded);
      };
    }
  }, [id]);

  const handleVerify = async (satisfied) => {
    setVerifying(true);
    try {
      await complaintService.verifyComplaint(id, { satisfied });
      fetchComplaintDetails();
    } catch (err) {
      setError(err.message || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!feedbackRating) {
      setFeedbackError('Please select a star rating before submitting.');
      return;
    }
    setSubmittingFeedback(true);
    setFeedbackError('');

    try {
      await complaintService.submitFeedback(id, {
        rating: feedbackRating,
        satisfied: feedbackSatisfied,
        comments: feedbackComment
      });
      await ratingService.createRating(id, {
        rating: feedbackRating,
        feedback: feedbackComment
      }).catch(() => {});
      setFeedbackSuccess(`Thank you for your ${feedbackRating}-star feedback! Your response helps improve municipal services.`);
      setShowFeedbackForm(false);
      fetchComplaintDetails();
    } catch (err) {
      setFeedbackError(err.message || 'Failed to submit feedback. Please try again.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setPostingComment(true);
    setCommentError('');
    try {
      const res = await commentService.addComment(id, { text: newComment.trim() });
      const created = res.data?.comment;
      if (created) {
        setComments((prev) =>
          prev.some((c) => c._id === created._id) ? prev : [...prev, created]
        );
      }
      setNewComment('');
    } catch (err) {
      setCommentError(err.message || 'Failed to post comment');
    } finally {
      setPostingComment(false);
    }
  };

  if (loading) {
    return <PageLoader label="Fetching Grievance Records..." />;
  }

  if (error || !complaint) {
    return (
      <div className="max-w-xl mx-auto py-12">
        <ErrorState
          title="Complaint Details Unavailable"
          message={error || 'Complaint not found or you are unauthorized to view it.'}
          onRetry={fetchComplaintDetails}
        />
        <div className="text-center mt-4">
          <Link to="/citizen/complaints" className="text-xs font-bold text-blue-400 hover:underline">
            ← Back to My Complaints
          </Link>
        </div>
      </div>
    );
  }

  const isResolved = String(complaint.status).toLowerCase() === 'resolved';
  const isClosed = String(complaint.status).toLowerCase() === 'closed';
  const currentUserId = user?._id || user?.id;
  const createdById = complaint.createdBy?._id || complaint.createdBy;
  const isCitizenOwner = Boolean(currentUserId && createdById && String(createdById) === String(currentUserId));
  const hasResolutionEvidence = complaint.resolutionEvidence?.description;
  const isOverdue = complaint.slaDueDate
    ? new Date() > new Date(complaint.slaDueDate) && !['resolved', 'closed'].includes(String(complaint.status).toLowerCase())
    : false;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
        {/* Reference Number Badge */}
        <div className="flex flex-wrap items-center gap-2">
          {complaint.referenceNumber && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 text-[11px] font-mono font-bold">
              <Hash className="w-3 h-3" />
              {complaint.referenceNumber}
            </div>
          )}
          {isOverdue && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-[10px] font-bold">
              <AlertTriangle className="w-3 h-3" /> SLA OVERDUE
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
            <CategoryBadge category={complaint.category} />
          </div>

          {isResolved && isCitizenOwner && !isClosed && (
            <button
              onClick={() => handleVerify(true)}
              disabled={verifying}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" /> {verifying ? 'Closing Ticket...' : 'Verify Resolution & Close Ticket'}
            </button>
          )}
        </div>

        <h1 className="text-2xl font-extrabold text-gray-900">{complaint.title}</h1>
        <p className="text-sm text-gray-600 leading-relaxed">{complaint.description}</p>

        {/* SLA Due Date */}
        {complaint.slaDueDate && (
          <div className={`inline-flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-lg border font-mono ${
            isOverdue
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-gray-100 border-gray-200 text-gray-600'
          }`}>
            <Clock className="w-3 h-3" />
            SLA Deadline: {new Date(complaint.slaDueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </div>
        )}

        {/* Visual Evidence (Before/After) */}
        {(complaint.image || complaint.resolutionEvidence?.image) && (
          <div className="pt-4 border-t border-gray-100">
            <h4 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-brand-600" /> Visual Evidence
            </h4>
            <div className={`grid gap-4 ${complaint.image && complaint.resolutionEvidence?.image ? 'md:grid-cols-2' : 'grid-cols-1'}`}>
              
              {complaint.image && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-500 uppercase">Before (Reported)</span>
                  </div>
                  <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50 max-h-80 flex items-center justify-center">
                    <img
                      src={complaint.image}
                      alt="Before"
                      className="w-full h-auto max-h-80 object-contain"
                    />
                  </div>
                </div>
              )}

              {complaint.resolutionEvidence?.image && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-green-600 uppercase">After (Resolved)</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-green-100 text-green-700 font-bold">Verified</span>
                  </div>
                  <div className="rounded-xl overflow-hidden border border-green-200 bg-green-50 max-h-80 flex items-center justify-center relative">
                    <img
                      src={complaint.resolutionEvidence.image}
                      alt="After"
                      className="w-full h-auto max-h-80 object-contain"
                    />
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 pt-3 border-t border-gray-100">
          <span className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-red-500" /> {complaint.location?.address || 'N/A'}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-gray-400" /> Reported on {new Date(complaint.createdAt).toLocaleString()}
          </span>
        </div>

        {/* Interactive Map */}
        {complaint.location && (complaint.location.latitude !== 0 || complaint.location.longitude !== 0) && (
          <div className="pt-3">
            <h4 className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-rose-400" /> Complaint Map Location
            </h4>
            <ComplaintMap complaints={[complaint]} height="280px" singleComplaint={true} />
          </div>
        )}
      </div>

      {/* Resolution Evidence Details (if any text/meta) */}
      {hasResolutionEvidence && !complaint.resolutionEvidence?.image && (
        <div className="p-6 rounded-2xl bg-green-50 border border-green-200 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <h2 className="text-base font-bold text-green-900">Resolution Details</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] text-green-700 mb-0.5">Work Completion Notes</p>
              <p className="text-xs text-green-900 leading-relaxed">{complaint.resolutionEvidence.description}</p>
            </div>
            {complaint.resolutionEvidence.resolvedAt && (
              <div>
                <p className="text-[10px] text-green-700 mb-0.5">Resolution Date & Time</p>
                <p className="text-xs text-green-900 font-mono">
                  {new Date(complaint.resolutionEvidence.resolvedAt).toLocaleString()}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Citizen & Assignment Info */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm space-y-1">
          <span className="text-[11px] font-semibold text-gray-500 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-brand-600" /> Citizen Reporter
          </span>
          <h4 className="text-sm font-bold text-gray-900">
            {complaint.createdBy?.name || 'Citizen'}
          </h4>
          {complaint.createdBy?.email && (
            <p className="text-[11px] text-gray-500 font-mono truncate">{complaint.createdBy.email}</p>
          )}
        </div>

        <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm space-y-1">
          <span className="text-[11px] font-semibold text-gray-500 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-brand-600" /> Assigned Department
          </span>
          <h4 className="text-sm font-bold text-gray-900">
            {complaint.department?.name || 'Pending Department Allocation'}
          </h4>
        </div>

        <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm space-y-1">
          <span className="text-[11px] font-semibold text-gray-500 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-brand-600" /> Assigned Field Worker
          </span>
          <h4 className="text-sm font-bold text-gray-900">
            {complaint.assignedTo?.name || 'Pending Staff Assignment'}
          </h4>
        </div>
      </div>

      {/* Citizen Feedback / Rating Section */}
      {(isResolved || isClosed) && isCitizenOwner && String(user?.role).toLowerCase() === 'citizen' && (
        <div className="p-6 rounded-2xl bg-yellow-50 border border-yellow-200 space-y-4">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-500" />
            <h2 className="text-base font-extrabold text-yellow-900">Rate Resolution Quality</h2>
          </div>

          {feedbackSuccess ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
              ✓ {feedbackSuccess}
            </div>
          ) : !showFeedbackForm ? (
            <div className="space-y-3">
              <p className="text-xs text-yellow-800">
                Your complaint has been resolved. Please rate the quality of service and resolution to help us improve.
              </p>
              <button
                onClick={() => setShowFeedbackForm(true)}
                className="px-5 py-2.5 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-white font-bold text-xs shadow-sm transition-colors flex items-center gap-2"
              >
                <Star className="w-4 h-4" /> Submit Your Feedback & Rating
              </button>
            </div>
          ) : (
            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-yellow-900 mb-2">Overall Satisfaction Rating *</label>
                <StarRating value={feedbackRating} onChange={setFeedbackRating} />
                <p className="text-[10px] text-yellow-700 mt-1">
                  {feedbackRating === 1 ? 'Poor — Issue not properly resolved' :
                   feedbackRating === 2 ? 'Below average — Significant issues remained' :
                   feedbackRating === 3 ? 'Satisfactory — Partially resolved' :
                   feedbackRating === 4 ? 'Good — Well resolved with minor issues' :
                   feedbackRating === 5 ? 'Excellent — Fully resolved, very satisfied' : 'Click to rate'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-yellow-900 mb-1">Are you satisfied with the resolution?</label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-yellow-800">
                    <input
                      type="radio"
                      name="satisfied"
                      value="true"
                      checked={feedbackSatisfied}
                      onChange={() => setFeedbackSatisfied(true)}
                      className="accent-emerald-600"
                    />
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Yes, Satisfied
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-yellow-800">
                    <input
                      type="radio"
                      name="satisfied"
                      value="false"
                      checked={!feedbackSatisfied}
                      onChange={() => setFeedbackSatisfied(false)}
                      className="accent-red-600"
                    />
                    <AlertCircle className="w-4 h-4 text-red-600" /> Not Satisfied
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-yellow-900 mb-1">Additional Comments (Optional)</label>
                <textarea
                  rows={3}
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder="Share your experience — quality of work, worker behaviour, response time..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-yellow-300 text-xs text-gray-900 outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500"
                />
              </div>

              {feedbackError && (
                <p className="text-xs text-red-600">{feedbackError}</p>
              )}

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={submittingFeedback || !feedbackRating}
                  className="flex-1 py-2.5 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-white font-bold text-xs shadow-sm transition-colors disabled:opacity-50"
                >
                  {submittingFeedback ? 'Submitting...' : `Submit ${feedbackRating ? feedbackRating + '-Star' : ''} Feedback`}
                </button>
                <button
                  type="button"
                  onClick={() => setShowFeedbackForm(false)}
                  className="px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Phase 4 AI Section */}
      {String(user?.role).toLowerCase() === 'admin' ? (
        <AIPanel complaint={complaint} onUpdate={(updated) => setComplaint(updated)} />
      ) : complaint.aiAnalysis && complaint.aiAnalysis.status !== 'pending' ? (
        <div className="p-5 rounded-xl bg-indigo-50 border border-indigo-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-700 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-indigo-600" /> AI Suggested Assessment
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-semibold border border-indigo-200">
              AI Recommendation
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-[10px] text-indigo-600 block">AI Category</span>
              <span className="font-bold text-gray-900 capitalize">{complaint.aiAnalysis.category || complaint.category}</span>
            </div>
            <div>
              <span className="text-[10px] text-indigo-600 block">AI Priority</span>
              <span className="font-bold text-gray-900 capitalize">{complaint.aiAnalysis.priority || complaint.priority}</span>
            </div>
            <div>
              <span className="text-[10px] text-indigo-600 block">AI Severity</span>
              <span className="font-bold text-indigo-800 capitalize">{complaint.aiAnalysis.severity || 'Moderate'}</span>
            </div>
          </div>

          {complaint.aiAnalysis.summary && (
            <p className="text-xs text-indigo-900 bg-white p-3 rounded-lg border border-indigo-100">
              <span className="font-bold text-indigo-700">AI Summary: </span>
              {complaint.aiAnalysis.summary}
            </p>
          )}
        </div>
      ) : null}

      {/* Status History Timeline */}
      <ComplaintTimeline history={statusHistory} currentStatus={complaint.status} />

      {/* Discussion & Comments */}
      {user && (
        <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-brand-600" />
            <h2 className="text-base font-extrabold text-gray-900">
              Updates & Comments ({comments.length})
            </h2>
          </div>

          {comments.length === 0 ? (
            <p className="text-xs text-gray-500">No comments yet. Start a conversation with the assigned team.</p>
          ) : (
            <div className="space-y-3">
              {comments.map((c) => (
                <div key={c._id} className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-900">
                      {c.author?.name || 'User'}{' '}
                      <span className="text-[10px] font-semibold uppercase text-brand-600">
                        ({c.author?.role || 'citizen'})
                      </span>
                    </span>
                    <span className="text-[11px] text-gray-400">
                      {c.createdAt ? new Date(c.createdAt).toLocaleString() : ''}
                    </span>
                  </div>
                  <p className="text-xs text-gray-700 leading-relaxed">{c.text}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment or follow-up note..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
            <button
              type="submit"
              disabled={postingComment || !newComment.trim()}
              className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> {postingComment ? 'Posting...' : 'Post'}
            </button>
          </form>
          {commentError && <p className="text-xs text-red-600">{commentError}</p>}
        </div>
      )}
    </div>
  );
};
