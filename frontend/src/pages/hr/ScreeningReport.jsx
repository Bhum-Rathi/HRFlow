import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  FileDown,
  Trash2,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import { screeningService } from '../../services/screeningService.js';
import { useToast } from '../../context/ToastContext.jsx';
import { ConfirmDialog, ErrorAlert, PageLoader } from '../../components/common/UI.jsx';
import { ScoreGauge, SkillChips } from '../../components/screening/ScoreGauge.jsx';
import { formatBytes, formatDateTime } from '../../utils/formatters.js';

export default function ScreeningReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    screeningService
      .getById(id)
      .then(setReport)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleOpenPdf = async () => {
    try {
      await screeningService.openPdfInNewTab(id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await screeningService.remove(id);
      showToast('Screening report deleted.');
      navigate('/hr/resume-screening', { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <PageLoader label="Loading screening report..." />;
  if (error) return <ErrorAlert message={error} />;
  if (!report) return null;

  const { analysis = {} } = report;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/hr/resume-screening"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to AI Resume Screening
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleOpenPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileDown className="h-4 w-4" />
            View PDF
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Responsible AI Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 text-indigo-600 shrink-0" />
        <p>
          This AI-generated analysis is an <strong>estimate for decision support only</strong>. Final
          hiring judgments belong solely to HR. Model: <code>{report.aiProvider}/{report.aiModel}</code>.
        </p>
      </div>

      {/* Top candidate summary + score gauge */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              {report.jobTitle}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">{report.candidateName}</h2>
            <p className="text-sm text-slate-500">{report.candidateEmail}</p>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
              <div className="rounded-lg bg-slate-50 p-3">
                <span className="text-xs text-slate-400 uppercase font-medium">Original File</span>
                <p className="mt-0.5 font-medium text-slate-800 truncate">
                  {report.originalFileName} ({formatBytes(report.fileSizeBytes)})
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <span className="text-xs text-slate-400 uppercase font-medium">Screened On</span>
                <p className="mt-0.5 font-medium text-slate-800">
                  {formatDateTime(report.screenedAt)}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Score Explanation
            </h3>
            <p className="mt-1 text-sm text-slate-700 leading-relaxed">
              {analysis.scoreExplanation || 'Not provided'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col items-center justify-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Estimated Match Score
          </p>
          <ScoreGauge score={report.matchScore} size={144} />
        </div>
      </div>

      {/* Transparent Weighted Breakdown */}
      {Array.isArray(analysis.scoreBreakdown) && analysis.scoreBreakdown.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h3 className="text-base font-semibold text-slate-900">Score Breakdown by Factor</h3>
          <div className="space-y-4">
            {analysis.scoreBreakdown.map((item) => (
              <div key={item.factor}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">
                    {item.factor}{' '}
                    <span className="text-xs text-slate-400">(weight {item.weight}%)</span>
                  </span>
                  <span className="font-semibold text-slate-900">{item.score} / 100</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${Math.max(0, Math.min(100, item.score))}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">{item.rationale}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Skills Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Matching Required Skills</h3>
          <SkillChips
            skills={analysis.matchingSkills}
            tone="match"
            emptyText="No matching required skills identified"
          />
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Missing Required Skills</h3>
          <SkillChips
            skills={analysis.missingSkills}
            tone="missing"
            emptyText="No missing required skills identified"
          />
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">All Skills Found in Resume</h3>
          <SkillChips
            skills={analysis.skillsFound}
            tone="neutral"
            emptyText="No skills extracted"
          />
        </section>
      </div>

      {/* Education & Experience */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-900">Education Details</h3>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {analysis.education || 'Not provided'}
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-900">Experience Summary</h3>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {analysis.experienceSummary || 'Not provided'}
          </p>
          {Array.isArray(analysis.relevantWorkExperience) &&
            analysis.relevantWorkExperience.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
                {analysis.relevantWorkExperience.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
        </section>
      </div>

      {/* Strengths & Improvement Areas */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <h3 className="text-base font-semibold text-slate-900">Candidate Strengths</h3>
          </div>
          {analysis.strengths?.length > 0 ? (
            <ul className="space-y-2 text-sm text-slate-700">
              {analysis.strengths.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400 italic">Not provided</p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <h3 className="text-base font-semibold text-slate-900">Areas for Additional Growth</h3>
          </div>
          {analysis.areasForImprovement?.length > 0 ? (
            <ul className="space-y-2 text-sm text-slate-700">
              {analysis.areasForImprovement.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400 italic">Not provided</p>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete Screening Record"
        message={`Delete the screening report and stored PDF file for "${report.candidateName}"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
