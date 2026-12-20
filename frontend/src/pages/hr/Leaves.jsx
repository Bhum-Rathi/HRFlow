import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Check, X, Loader2 } from 'lucide-react';
import { leaveService } from '../../services/leaveService.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  Badge,
  EmptyState,
  ErrorAlert,
  Modal,
  PageLoader,
} from '../../components/common/UI.jsx';
import { STATUS_BADGE_MAP, formatDate } from '../../utils/formatters.js';

export default function HRLeaves() {
  const { showToast } = useToast();
  const [leaves, setLeaves] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reviewingId, setReviewingId] = useState(null);

  const loadLeaves = useCallback(async () => {
    setError('');
    try {
      const data = await leaveService.listAll({ status: statusFilter || undefined });
      setLeaves(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const handleApprove = async (leave) => {
    setReviewingId(leave._id);
    try {
      await leaveService.review(leave._id, { status: 'Approved' });
      showToast('Leave request approved.');
      await loadLeaves();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setReviewingId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setReviewingId(rejectTarget._id);
    try {
      await leaveService.review(rejectTarget._id, {
        status: 'Rejected',
        rejectionReason: rejectionReason.trim(),
      });
      showToast('Leave request rejected.');
      setRejectTarget(null);
      setRejectionReason('');
      await loadLeaves();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Leave Management</h2>
          <p className="text-sm text-slate-500">
            Review employee leave requests and track approval history.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 sm:w-48"
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      <ErrorAlert message={error} />

      {loading ? (
        <PageLoader label="Loading leave requests..." />
      ) : leaves.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No leave requests found"
          description="Submitted employee leave requests will appear here for review."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 font-medium">Dates</th>
                  <th className="px-5 py-3 font-medium">Reason</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaves.map((leave) => (
                  <tr key={leave._id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {leave.employee?.fullName || 'Unknown'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {leave.employee?.department?.name || '—'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{leave.leaveType}</td>
                    <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                      {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
                      <p className="text-xs text-slate-500">
                        {leave.totalDays} day{leave.totalDays === 1 ? '' : 's'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 max-w-xs text-slate-600">
                      <p>{leave.reason}</p>
                      {leave.rejectionReason && (
                        <p className="mt-1 text-xs text-rose-600">
                          <strong>Rejection:</strong> {leave.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={STATUS_BADGE_MAP[leave.status] || 'neutral'}>
                        {leave.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {leave.status === 'Pending' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={reviewingId === leave._id}
                            onClick={() => handleApprove(leave)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={reviewingId === leave._id}
                            onClick={() => {
                              setRejectTarget(leave);
                              setRejectionReason('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {leave.reviewedBy?.name ? `By ${leave.reviewedBy.name}` : 'Reviewed'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Leave Request"
        subtitle={
          rejectTarget
            ? `Provide a reason for rejecting ${rejectTarget.employee?.fullName}'s request.`
            : ''
        }
        size="md"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Rejection Reason *</label>
            <textarea
              rows={3}
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Explain why this request cannot be approved..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(reviewingId)}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {reviewingId && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
