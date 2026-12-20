import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, CalendarPlus } from 'lucide-react';
import { leaveService } from '../../services/leaveService.js';
import { Badge, EmptyState, ErrorAlert, PageLoader } from '../../components/common/UI.jsx';
import { STATUS_BADGE_MAP, formatDate } from '../../utils/formatters.js';

export default function MyLeaves() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    leaveService
      .getMine()
      .then((data) => setLeaves(data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">My Leave History</h2>
          <p className="text-sm text-slate-500">Track the status of your leave applications.</p>
        </div>
        <Link
          to="/employee/apply-leave"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <CalendarPlus className="h-4 w-4" />
          Apply for Leave
        </Link>
      </div>

      <ErrorAlert message={error} />

      {loading ? (
        <PageLoader label="Loading your leave history..." />
      ) : leaves.length === 0 ? (
        <EmptyState
          icon={History}
          title="No leave applications yet"
          description="Submit your first leave request to track its approval status here."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 font-medium">Dates</th>
                  <th className="px-5 py-3 font-medium">Days</th>
                  <th className="px-5 py-3 font-medium">Reason</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaves.map((leave) => (
                  <tr key={leave._id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-5 py-3.5 font-medium text-slate-900">{leave.leaveType}</td>
                    <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                      {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{leave.totalDays}</td>
                    <td className="px-5 py-3.5 max-w-md text-slate-600">
                      <p>{leave.reason}</p>
                      {leave.rejectionReason && (
                        <p className="mt-1 text-xs text-rose-600">
                          <strong>HR Note:</strong> {leave.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={STATUS_BADGE_MAP[leave.status] || 'neutral'}>
                        {leave.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
