/** Normalize analytics trend day values to YYYY-MM-DD for chart matching. */
export function normalizeTrendDateKey(raw: unknown): string {
  if (raw == null) return '';

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const d = String(raw.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const text = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);

  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return text.slice(0, 10);
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildWeekTrendChart(
  trends: Array<{ date: string; downloads: number; shares: number }>,
  dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
) {
  const byDate = new Map(
    trends.map((row) => [normalizeTrendDateKey(row.date), row]),
  );

  const points: Array<{ name: string; date: string; downloads: number; shares: number }> = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date();
    day.setHours(12, 0, 0, 0);
    day.setDate(day.getDate() - offset);
    const key = formatLocalDateKey(day);
    const row = byDate.get(key);
    points.push({
      name: dayNames[day.getDay()],
      date: key,
      downloads: Number(row?.downloads ?? 0),
      shares: Number(row?.shares ?? 0),
    });
  }

  return points;
}
