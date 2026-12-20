import { useCallback, useEffect, useState } from 'react';
import { LogIn, LogOut, Clock, Loader2, CheckCircle2, Timer } from 'lucide-react';
import { attendanceService } from '../../services/attendanceService.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  Badge,
  EmptyState,
  ErrorAlert,
  PageLoader,
  StatCard,
} from '../../components/common/UI.jsx';
import { STATUS_BADGE_MAP, formatTimeOnly } from '../../utils/formatters.js';

export default function MyAttendance() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState('');

  const loadAttendance = useCallback(async () => {
    setError('');
    try {
      const res = await attendanceService.getMine();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const handleCheckIn = async () => {
    setActing(true);
    try {
      await attendanceService.checkIn();
      showToast('Checked in successfully!');
      await loadAttendance();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActing(false);
    }
  };

  const handleCheckOut = async () => {
    setActing(true);
    try {
      await attendanceService.checkOut();
      showToast('Checked out successfully!');
      await loadAttendance();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActing(false);
    }
  };

  if (loading) return <PageLoader label="Loading your attendance..." />;

  const today = data?.todayRecord;
  const summary = data?.summary || {};
  const history = data?.history || [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">My Attendance</h2>
        <p className="text-sm text-slate-500">
          Mark your daily check-in and check-out
          {data?.timezone ? ` (Timezone: ${data.timezone})` : ''}.
        </p>
      </div>

      <ErrorAlert message={error} />

      {/* Daily action panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Today &middot; {data?.todayKey}
            </p>
            <div className="mt-2 flex items-center gap-3">
              <h3 className="text-xl font-bold text-slate-900">
                {!today
                  ? 'Not Checked In'
                  : !today.checkOutTime
                    ? 'Currently Checked In'
                    : 'Day Complete'}
              </h3>
              {today && (
                <Badge tone={STATUS_BADGE_MAP[today.status] || 'neutral'}>{today.status}</Badge>
              )}
            </div>
            {today && (
              <p className="mt-1 text-sm text-slate-500">
                Check-in: <strong>{formatTimeOnly(today.checkInTime)}</strong>
                {today.checkOutTime && (
                  <>
                    {' '}&middot; Check-out: <strong>{formatTimeOnly(today.checkOutTime)}</strong>
                    {' '}&middot; Total: <strong>{today.totalHours} hrs</strong>
                  </>
                )}
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleCheckIn}
              disabled={acting || Boolean(today)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {acting && !today ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
              Check In
            </button>
            <button
              type="button"
              onClick={handleCheckOut}
              disabled={acting || !today || Boolean(today?.checkOutTime)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {acting && today && !today.checkOutTime ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              Check Out
            </button>
          </div>
        </div>
      </div>

      {/* Personal summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Present Days"
          value={summary.presentDays ?? 0}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Half Days"
          value={summary.halfDays ?? 0}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Total Hours Logged"
          value={`${summary.totalHours ?? 0} hrs`}
          icon={Timer}
          tone="indigo"
        />
      </div>

      {/* History */}
      {history.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No attendance history yet"
          description="Your daily check-in and check-out logs will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Check In</th>
                  <th className="px-5 py-3 font-medium">Check Out</th>
                  <th className="px-5 py-3 font-medium">Total Hours</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-medium text-slate-900">{rec.dateKey}</td>
                    <td className="px-5 py-3.5 text-slate-600">{formatTimeOnly(rec.checkInTime)}</td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {rec.checkOutTime ? formatTimeOnly(rec.checkOutTime) : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{rec.totalHours ?? 0} hrs</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={STATUS_BADGE_MAP[rec.status] || 'neutral'}>{rec.status}</Badge>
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
