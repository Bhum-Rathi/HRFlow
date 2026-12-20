import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, Building2, Calendar, MapPin, ShieldCheck } from 'lucide-react';
import { employeeService } from '../../services/employeeService.js';
import { Badge, ErrorAlert, PageLoader } from '../../components/common/UI.jsx';
import { STATUS_BADGE_MAP, formatDate, formatDateTime } from '../../utils/formatters.js';

export default function EmployeeDetail() {
  const { id } = useParams();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    employeeService
      .getById(id)
      .then(setEmployee)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageLoader label="Loading employee profile..." />;
  if (error) return <ErrorAlert message={error} />;
  if (!employee) return null;

  const formattedAddress = [
    employee.address?.street,
    employee.address?.city,
    employee.address?.state,
    employee.address?.postalCode,
    employee.address?.country,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="space-y-6">
      <Link
        to="/hr/employees"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Employees
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-2xl font-bold text-indigo-700">
              {employee.fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{employee.fullName}</h2>
              <p className="text-sm text-slate-500">
                {employee.designation} &middot; {employee.employeeCode}
              </p>
            </div>
          </div>
          <Badge tone={STATUS_BADGE_MAP[employee.status] || 'neutral'} className="self-start">
            {employee.status}
          </Badge>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <InfoItem icon={Mail} label="Email Address" value={employee.email} />
          <InfoItem icon={Phone} label="Phone Number" value={employee.phone || 'Not provided'} />
          <InfoItem icon={Building2} label="Department" value={employee.department?.name || '—'} />
          <InfoItem icon={Calendar} label="Joining Date" value={formatDate(employee.joiningDate)} />
          <InfoItem
            icon={MapPin}
            label="Address"
            value={formattedAddress || 'Not provided'}
          />
          <InfoItem
            icon={ShieldCheck}
            label="Portal Login Account"
            value={
              employee.user
                ? `${employee.user.email} (${employee.user.isActive ? 'Active' : 'Inactive'}${
                    employee.user.lastLoginAt
                      ? ` • Last login ${formatDateTime(employee.user.lastLoginAt)}`
                      : ''
                  })`
                : 'Not linked yet'
            }
          />
        </div>
      </div>
    </div>
  );
}

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
      <Icon className="mt-0.5 h-5 w-5 text-slate-400 shrink-0" />
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
        <p className="mt-1 text-sm font-medium text-slate-900 break-words">{value}</p>
      </div>
    </div>
  );
}
