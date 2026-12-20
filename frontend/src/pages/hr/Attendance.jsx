import { useCallback, useEffect, useState } from 'react';
import { Clock, CheckCircle2, Timer, AlertCircle } from 'lucide-react';
import { attendanceService } from '../../services/attendanceService.js';
import { employeeService } from '../../services/employeeService.js';
import {
  Badge,
  EmptyState,
  ErrorAlert,
  PageLoader,
  StatCard,
} from '../../components/common/UI.jsx';
import { STATUS_BADGE_MAP, formatTimeOnly } from '../../utils/formatters.js';

export default function HRAttendance() {
  const [data, setData] = useState({ records: [], summary: {}, timezone: '' });
  const [employees, setEmployees] = useState([]);
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [attRes, empRes] = await Promise.all([
        attendanceService.listAll({
          employee: employeeFilter || undefined,
          date: dateFilter || undefined,
        }),
        employeeService.list({ limit: 100 }),
      ]);
      setData(attRes || { records: [], summary: {}, timezone: '' });
      setEmployees(empRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [employeeFilter, dateFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const { summary = {}, records = [], timezone } = data;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Attendance Records</h2>
        <p className="text-sm text-slate-500">
          Monitor daily check-ins, check-outs, and working hours
          {timezone ? ` (Timezone: ${timezone})` : ''}.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Records" value={summary.totalRecords ?? 0} icon={Clock} tone="indigo" />
        <StatCard
          title="Present"
          value={summary.presentCount ?? 0}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Incomplete / Open"
          value={summary.incompleteCount ?? 0}
          icon={AlertCircle}
          tone="amber"
        />
        <StatCard
          title="Total Hours Logged"
          value={`${summary.totalHours ?? 0} hrs`}
          icon={Timer}
          tone="slate"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <select
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 sm:w-64"
        >
          <option value="">All Employees</option>
          {employees.map((emp) => (
            <option key={emp._id} value={emp._id}>
              {emp.fullName} ({emp.employeeCode})
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 sm:w-48"
        />

        {(employeeFilter || dateFilter) && (
          <button
            type="button"
            onClick={() => {
              setEmployeeFilter('');
              setDateFilter('');
            }}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Clear filters
          </button>
        )}
      </div>

      <ErrorAlert message={error} />

      {loading ? (
        <PageLoader label="Loading attendance records..." />
      ) : records.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No attendance records found"
          description="Employee check-ins and check-outs will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Check In</th>
                  <th className="px-5 py-3 font-medium">Check Out</th>
                  <th className="px-5 py-3 font-medium">Total Hours</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {rec.employee?.fullName || 'Unknown'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {rec.employee?.department?.name || '—'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-700">{rec.dateKey}</td>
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
