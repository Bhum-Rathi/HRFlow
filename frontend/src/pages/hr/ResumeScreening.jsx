import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Upload,
  Search,
  Eye,
  Trash2,
  Loader2,
  ShieldAlert,
  FileText,
} from 'lucide-react';
import { screeningService } from '../../services/screeningService.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorAlert,
  PageLoader,
} from '../../components/common/UI.jsx';
import { formatDateTime, getScoreTone } from '../../utils/formatters.js';

const MAX_MB = 5;

export default function ResumeScreening() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    jobTitle: '',
    jobDescription: '',
    requiredSkills: '',
    minExperienceYears: '0',
  });
  const [resumeFile, setResumeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [records, setRecords] = useState([]);
  const [jobTitles, setJobTitles] = useState([]);
  const [search, setSearch] = useState('');
  const [jobTitleFilter, setJobTitleFilter] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadHistory = useCallback(async () => {
    setHistoryError('');
    try {
      const data = await screeningService.list({
        search: search.trim() || undefined,
        jobTitle: jobTitleFilter || undefined,
      });
      setRecords(data.records || []);
      setJobTitles(data.jobTitles || []);
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setLoadingHistory(false);
    }
  }, [search, jobTitleFilter]);

  useEffect(() => {
    const timer = setTimeout(loadHistory, 200);
    return () => clearTimeout(timer);
  }, [loadHistory]);

  const handleFileChange = (e) => {
    setFormError('');
    const file = e.target.files?.[0];
    if (!file) {
      setResumeFile(null);
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFormError('Only PDF (.pdf) resume files are allowed.');
      setResumeFile(null);
      e.target.value = '';
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setFormError(`File size exceeds ${MAX_MB} MB limit.`);
      setResumeFile(null);
      e.target.value = '';
      return;
    }
    setResumeFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!resumeFile) {
      setFormError('Please select a PDF resume to screen.');
      return;
    }

    const formData = new FormData();
    formData.append('resume', resumeFile);
    formData.append('jobTitle', form.jobTitle.trim());
    formData.append('jobDescription', form.jobDescription.trim());
    formData.append('requiredSkills', form.requiredSkills.trim());
    formData.append('minExperienceYears', form.minExperienceYears);

    setSubmitting(true);
    try {
      const res = await screeningService.screenResume(formData);
      showToast('Resume analyzed successfully!');
      navigate(`/hr/resume-screening/${res.data._id}`);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await screeningService.remove(deleteTarget._id);
      showToast('Screening record deleted.');
      setDeleteTarget(null);
      await loadHistory();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">AI Resume Screening</h2>
        <p className="text-sm text-slate-500">
          Upload a candidate PDF resume and job requirements for structured, decision-support
          analysis.
        </p>
      </div>

      {/* Responsible AI Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3.5 text-sm text-indigo-950">
        <ShieldAlert className="mt-0.5 h-5 w-5 text-indigo-600 shrink-0" />
        <p className="leading-relaxed">
          <strong>Responsible AI Notice:</strong> AI-generated match scores and summaries are{' '}
          <strong>estimates for decision support only</strong>, not definitive hiring verdicts. Final
          recruitment decisions must always be made by HR. Protected characteristics (age, gender,
          religion, ethnicity, disability, names, or photos) are explicitly excluded from scoring.
        </p>
      </div>

      {/* Upload & Screening Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Sparkles className="h-5 w-5 text-indigo-600" />
          <h3 className="text-base font-semibold text-slate-900">Screen a New Candidate Resume</h3>
        </div>

        <ErrorAlert message={formError} />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">Job Title *</label>
            <input
              type="text"
              required
              value={form.jobTitle}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
              placeholder="e.g., Full Stack MERN Developer Intern"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Minimum Experience (Years)
            </label>
            <input
              type="number"
              min="0"
              max="50"
              step="0.5"
              value={form.minExperienceYears}
              onChange={(e) => setForm({ ...form, minExperienceYears: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Required Skills (comma-separated)
          </label>
          <input
            type="text"
            value={form.requiredSkills}
            onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })}
            placeholder="React, Node.js, Express, MongoDB, REST APIs, Git"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Job Description *</label>
          <textarea
            rows={4}
            required
            minLength={20}
            value={form.jobDescription}
            onChange={(e) => setForm({ ...form, jobDescription: e.target.value })}
            placeholder="Paste key responsibilities, qualifications, and role expectations..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Candidate Resume (PDF, max {MAX_MB} MB) *
          </label>
          <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30">
            {resumeFile ? (
              <div className="flex items-center gap-2 text-sm font-semibold text-indigo-700">
                <FileText className="h-5 w-5" />
                <span>{resumeFile.name}</span>
              </div>
            ) : (
              <>
                <Upload className="h-7 w-7 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-700">
                  Click to choose a text-based PDF resume
                </p>
                <p className="mt-0.5 text-xs text-slate-400">PDF only &middot; up to {MAX_MB} MB</p>
              </>
            )}
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {submitting ? 'Extracting & Analyzing...' : 'Analyze Resume'}
          </button>
        </div>
      </form>

      {/* Screening History */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Screening History</h3>
            <p className="text-xs text-slate-500">
              Search previously screened candidates or filter by role.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search candidate..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm sm:w-52"
              />
            </div>
            <select
              value={jobTitleFilter}
              onChange={(e) => setJobTitleFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 sm:w-52"
            >
              <option value="">All Job Titles</option>
              {jobTitles.map((title) => (
                <option key={title} value={title}>
                  {title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <ErrorAlert message={historyError} />

        {loadingHistory ? (
          <PageLoader label="Loading screening history..." />
        ) : records.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No screening reports yet"
            description="Upload a candidate resume above to generate your first structured screening report."
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Candidate</th>
                    <th className="px-5 py-3 font-medium">Job Title</th>
                    <th className="px-5 py-3 font-medium">Estimated Score</th>
                    <th className="px-5 py-3 font-medium">Screened On</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((rec) => {
                    const tone = getScoreTone(rec.matchScore);
                    return (
                      <tr key={rec._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{rec.candidateName}</p>
                          <p className="text-xs text-slate-500">{rec.candidateEmail}</p>
                        </td>
                        <td className="px-5 py-3.5 text-slate-700">{rec.jobTitle}</td>
                        <td className="px-5 py-3.5">
                          <Badge tone={tone.badge}>{rec.matchScore} / 100</Badge>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">
                          {formatDateTime(rec.screenedAt)}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              to={`/hr/resume-screening/${rec._id}`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                              title="View Full Report"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(rec)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete Record"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Screening Record"
        message={`Delete the screening report and stored PDF file for "${deleteTarget?.candidateName}"? This cannot be undone.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
