import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
} from 'lucide-react';
import { dashboardService } from '../../services/dashboardService.js';
import { Badge, ErrorAlert, PageLoader, StatCard } from '../../components/common/UI.jsx';
import { STATUS_BADGE_MAP, formatDate } from '../../utils/formatters.js';

export default function HRDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    dashboardService
      .getHrDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <PageLoader label="Loading HR analytics..." />;
  if (error) return <ErrorAlert message={error} />;

  const { stats, recentEmployees = [], recentLeaves = [], departmentStats = [] } = data || {};
  const maxDeptCount = Math.max(1, ...departmentStats.map((d) => d.employeeCount || 0));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">HR Overview</h2>
          <p className="text-sm text-slate-500">
            Real-time workforce metrics aggregated from MongoDB.
          </p>
        </div>
        <Link
          to="/hr/resume-screening"
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
        >
          Screen Resumes
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Employees"
          value={stats?.totalEmployees ?? 0}
          icon={Users}
          tone="indigo"
        />
        <StatCard
          title="Active Employees"
          value={stats?.activeEmployees ?? 0}
          icon={UserCheck}
          tone="emerald"
        />
        <StatCard
          title="Total Departments"
          value={stats?.totalDepartments ?? 0}
          icon={Building2}
          tone="slate"
        />
        <StatCard
          title="Pending Leave Requests"
          value={stats?.pendingLeaves ?? 0}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Approved Leave Requests"
          value={stats?.approvedLeaves ?? 0}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Rejected Leave Requests"
          value={stats?.rejectedLeaves ?? 0}
          icon={XCircle}
          tone="rose"
        />
      </div>

      {/* Department distribution */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Department-wise Employee Statistics
            </h3>
            <p className="text-xs text-slate-500">Headcount across active organization units</p>
          </div>
          <Link to="/hr/departments" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
            Manage Departments
          </Link>
        </div>

        {departmentStats.length === 0 ? (
          <p className="text-sm text-slate-500">No departments created yet.</p>
        ) : (
          <div className="space-y-4">
            {departmentStats.map((dept) => {
              const pct = Math.round(((dept.employeeCount || 0) / maxDeptCount) * 100);
              return (
                <div key={dept._id}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">{dept.name}</span>
                    <span className="text-slate-500">
                      <strong className="text-slate-900">{dept.employeeCount}</strong> total
                      {' '}&middot; {dept.activeCount} active
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                      style={{ width: `${dept.employeeCount > 0 ? Math.max(pct, 4) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent tables */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">Recent Employees</h3>
            <Link to="/hr/employees" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
              View all
            </Link>
          </div>
          {recentEmployees.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-500 text-center">No employee records yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Employee</th>
                    <th className="px-5 py-3 font-medium">Department</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentEmployees.map((emp) => (
                    <tr key={emp._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <Link
                          to={`/hr/employees/${emp._id}`}
                          className="font-medium text-slate-900 hover:text-indigo-600"
                        >
                          {emp.fullName}
                        </Link>
                        <p className="text-xs text-slate-500">{emp.designation}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{emp.department?.name || '—'}</td>
                      <td className="px-5 py-3">
                        <Badge tone={STATUS_BADGE_MAP[emp.status] || 'neutral'}>{emp.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">Recent Leave Applications</h3>
            <Link to="/hr/leaves" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
              View all
            </Link>
          </div>
          {recentLeaves.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-500 text-center">No leave requests yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Employee</th>
                    <th className="px-5 py-3 font-medium">Dates</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentLeaves.map((leave) => (
                    <tr key={leave._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">
                          {leave.employee?.fullName || 'Unknown'}
                        </p>
                        <p className="text-xs text-slate-500">{leave.leaveType}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone={STATUS_BADGE_MAP[leave.status] || 'neutral'}>
                          {leave.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
