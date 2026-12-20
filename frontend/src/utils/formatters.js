export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatTimeOnly = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDateInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

export const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const getScoreTone = (score = 0) => {
  if (score >= 75) {
    return { text: 'text-emerald-700', bg: 'bg-emerald-50', ring: '#059669', badge: 'success', label: 'Strong Alignment' };
  }
  if (score >= 50) {
    return { text: 'text-amber-700', bg: 'bg-amber-50', ring: '#d97706', badge: 'warning', label: 'Moderate Alignment' };
  }
  return { text: 'text-rose-700', bg: 'bg-rose-50', ring: '#e11d48', badge: 'danger', label: 'Limited Alignment' };
};

export const STATUS_BADGE_MAP = {
  Active: 'success',
  Present: 'success',
  Approved: 'success',
  Pending: 'warning',
  'On Leave': 'warning',
  'Half Day': 'warning',
  Incomplete: 'info',
  Inactive: 'neutral',
  Rejected: 'danger',
  Terminated: 'danger',
  Absent: 'danger',
};
