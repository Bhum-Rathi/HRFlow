import { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { employeeService } from '../../services/employeeService.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge, ErrorAlert, PageLoader } from '../../components/common/UI.jsx';
import { STATUS_BADGE_MAP, formatDate } from '../../utils/formatters.js';

export default function MyProfile() {
  const { setEmployee } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    phone: '',
    address: { street: '', city: '', state: '', postalCode: '', country: '' },
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    employeeService
      .getMyProfile()
      .then((data) => {
        setProfile(data);
        setForm({
          phone: data.phone || '',
          address: {
            street: data.address?.street || '',
            city: data.address?.city || '',
            state: data.address?.state || '',
            postalCode: data.address?.postalCode || '',
            country: data.address?.country || '',
          },
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await employeeService.updateMyProfile(form);
      setProfile(res.data);
      setEmployee(res.data);
      showToast('Your personal information has been updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Loading your profile..." />;
  if (!profile) return <ErrorAlert message={error || 'No employee profile linked yet.'} />;

  const updateAddress = (key, value) => {
    setForm((prev) => ({ ...prev, address: { ...prev.address, [key]: value } }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">My Profile</h2>
        <p className="text-sm text-slate-500">
          View your employment details and update your permitted contact information.
        </p>
      </div>

      <ErrorAlert message={error} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Read-only official record */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-lg font-bold text-indigo-700">
              {profile.fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">{profile.fullName}</h3>
              <p className="text-xs text-slate-500">{profile.employeeCode}</p>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 text-sm pt-2">
            <Row label="Email" value={profile.email} />
            <Row label="Department" value={profile.department?.name || '—'} />
            <Row label="Designation" value={profile.designation} />
            <Row label="Joining Date" value={formatDate(profile.joiningDate)} />
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-500">Status</dt>
              <dd>
                <Badge tone={STATUS_BADGE_MAP[profile.status] || 'neutral'}>{profile.status}</Badge>
              </dd>
            </div>
          </dl>
          <p className="text-xs text-slate-400">
            Contact HR if any official employment details need correction.
          </p>
        </div>

        {/* Editable personal contact fields */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
        >
          <h3 className="text-base font-semibold text-slate-900">Contact Information</h3>

          <div>
            <label className="block text-sm font-medium text-slate-700">Phone Number</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm sm:max-w-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700">Street Address</label>
              <input
                type="text"
                value={form.address.street}
                onChange={(e) => updateAddress('street', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">City</label>
              <input
                type="text"
                value={form.address.city}
                onChange={(e) => updateAddress('city', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">State</label>
              <input
                type="text"
                value={form.address.state}
                onChange={(e) => updateAddress('state', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Postal Code</label>
              <input
                type="text"
                value={form.address.postalCode}
                onChange={(e) => updateAddress('postalCode', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Country</label>
              <input
                type="text"
                value={form.address.country}
                onChange={(e) => updateAddress('country', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-2 py-2.5">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900 text-right">{value}</dd>
    </div>
  );
}
