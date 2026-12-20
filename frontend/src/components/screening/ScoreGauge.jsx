import { getScoreTone } from '../../utils/formatters.js';

export function ScoreGauge({ score = 0, size = 128 }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const tone = getScoreTone(clamped);

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={tone.ring}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold tracking-tight ${tone.text}`}>{clamped}</span>
          <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            / 100
          </span>
        </div>
      </div>
      <span className={`mt-2 rounded-full px-3 py-0.5 text-xs font-semibold ${tone.bg} ${tone.text}`}>
        {tone.label}
      </span>
    </div>
  );
}

export function SkillChips({ skills = [], tone = 'neutral', emptyText = 'None identified' }) {
  const styles = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    match: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    missing: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  if (!skills || skills.length === 0) {
    return <p className="text-sm text-slate-400 italic">{emptyText}</p>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {skills.map((skill) => (
        <span
          key={skill}
          className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-medium ${styles[tone] || styles.neutral}`}
        >
          {skill}
        </span>
      ))}
    </div>
  );
}
