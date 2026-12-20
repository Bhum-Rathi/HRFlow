import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BriefcaseBusiness, Loader2, ShieldCheck, Sparkles, Clock } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../context/ToastContext.jsx';
import { ErrorAlert } from '../../components/common/UI.jsx';

export default function Login() {
  const { login, isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={user.role === 'hr' ? '/hr/dashboard' : '/employee/dashboard'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await login({
        email: form.email.trim(),
        password: form.password,
      });
      showToast(`Welcome back, ${data.user.name}!`, 'success');
      navigate(data.user.role === 'hr' ? '/hr/dashboard' : '/employee/dashboard', {
        replace: true,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-slate-900 p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600">
            <BriefcaseBusiness className="h-6 w-6" />
          </div>
          <span className="text-xl font-bold tracking-tight">HRFlow</span>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            People operations, streamlined with responsible AI.
          </h1>
          <p className="text-slate-300 leading-relaxed">
            Manage employees, departments, leave approvals, and daily attendance in one workspace —
            paired with transparent, decision-support AI resume screening.
          </p>

          <div className="space-y-3 pt-2">
            {[
              { icon: ShieldCheck, text: 'Role-based access control for HR & Employees' },
              { icon: Clock, text: 'Timezone-consistent attendance tracking' },
              { icon: Sparkles, text: 'Structured, bias-aware AI resume analysis' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-sm text-slate-200">
                <Icon className="h-4 w-4 text-indigo-400 shrink-0" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-500">HRFlow &middot; MERN Stack HR Management System</p>
      </div>

      {/* Right login form */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div>
            <div className="mb-4 flex items-center gap-2 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <BriefcaseBusiness className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold text-slate-900">HRFlow</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to HRFlow</h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your work email and password to access your dashboard.
            </p>
          </div>

          <ErrorAlert message={error} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@company.com"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Enter your password"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500">
            New employee?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
