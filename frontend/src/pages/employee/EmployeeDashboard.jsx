import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  CalendarClock,
  CheckCircle2,
  XCircle,
  CalendarPlus,
  UserCircle,
  AlertTriangle,
} from 'lucide-react';
import { dashboardService } from '../../services/dashboardService.js';
import { Badge, ErrorAlert, PageLoader, StatCard } from '../../components/common/UI.jsx';
import { STATUS_BADGE_MAP, formatDate, formatTimeOnly } from '../../utils/formatters.js';

export default function EmployeeDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardService
      .getEmployeeDashboard()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading your dashboard..." />;
  if (error) return <ErrorAlert message={error} />;

  if (!data?.profileLinked) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-6 w-6 text-amber-600 shrink-0" />
          <div>
            <h2 className="text-lg font-semibold text-amber-900">
              Employee Profile Not Linked Yet
            </h2>
            <p className="mt-1 text-sm text-amber-800">
              Your login account is active, but HR has not created an employee profile with your
              email address yet. Once HR adds your employee record, your dashboard, attendance, and
              leave tools will unlock automatically.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const { employee, todayKey, todayAttendance, leaveSummary, recentLeaves, recentAttendance } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome, {employee?.fullName}
          </h2>
          <p className="text-sm text-slate-500">
            {employee?.designation} &middot; {employee?.department?.name} &middot;{' '}
            {employee?.employeeCode}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/employee/attendance"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Clock className="h-4 w-4" />
            Mark Attendance
          </Link>
          <Link
            to="/employee/apply-leave"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CalendarPlus className="h-4 w-4" />
            Apply for Leave
          </Link>
        </div>
      </div>

      {/* Today & Leave Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={`Today (${todayKey})`}
          value={todayAttendance ? todayAttendance.status : 'Not Checked In'}
          subtitle={
            todayAttendance
              ? `In: ${formatTimeOnly(todayAttendance.checkInTime)}${
                  todayAttendance.checkOutTime
                    ? ` · Out: ${formatTimeOnly(todayAttendance.checkOutTime)}`
                    : ''
                }`
              : 'Go to My Attendance to check in'
          }
          icon={Clock}
          tone="indigo"
        />
        <StatCard
          title="Pending Leaves"
          value={leaveSummary?.pending ?? 0}
          icon={CalendarClock}
          tone="amber"
        />
        <StatCard
          title="Approved Leaves"
          value={leaveSummary?.approved ?? 0}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Rejected Leaves"
          value={leaveSummary?.rejected ?? 0}
          icon={XCircle}
          tone="rose"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">Recent Leave Requests</h3>
            <Link to="/employee/leaves" className="text-sm font-medium text-indigo-600">
              View history
            </Link>
          </div>
          {recentLeaves.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">
              You have not submitted any leave requests yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentLeaves.map((leave) => (
                <div key={leave._id} className="flex items-center justify-between px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{leave.leaveType}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(leave.startDate)} – {formatDate(leave.endDate)} ({leave.totalDays}d)
                    </p>
                  </div>
                  <Badge tone={STATUS_BADGE_MAP[leave.status] || 'neutral'}>{leave.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">Recent Attendance</h3>
            <Link to="/employee/profile" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600">
              <UserCircle className="h-4 w-4" />
              My Profile
            </Link>
          </div>
          {recentAttendance.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">
              No attendance records logged yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentAttendance.map((rec) => (
                <div key={rec._id} className="flex items-center justify-between px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{rec.dateKey}</p>
                    <p className="text-xs text-slate-500">
                      {formatTimeOnly(rec.checkInTime)} –{' '}
                      {rec.checkOutTime ? formatTimeOnly(rec.checkOutTime) : 'Active'}
                      {rec.totalHours ? ` (${rec.totalHours} hrs)` : ''}
                    </p>
                  </div>
                  <Badge tone={STATUS_BADGE_MAP[rec.status] || 'neutral'}>{rec.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
