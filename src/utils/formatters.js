export function formatDateTime(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTimeRange(startTime, endTime) {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const datePart = start.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const startStr = start.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const endStr = end.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} • ${startStr} – ${endStr}`;
}

export function formatRelativeTime(targetMs, nowMs) {
  const diff = targetMs - nowMs;
  const absMins = Math.round(Math.abs(diff) / 60000);
  const hours = Math.floor(absMins / 60);
  const mins = absMins % 60;

  const span =
    hours > 0
      ? mins > 0
        ? `${hours}h ${mins}m`
        : `${hours}h`
      : `${absMins}m`;

  if (diff > 60000) return `Starts in ${span}`;
  if (diff >= -60000 && diff <= 60000) return 'Starting now';
  return `Started ${span} ago`;
}

export function toLocalDateTimeInputValue(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
