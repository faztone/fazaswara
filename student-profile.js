export function normalizeInstrument(value) {
  const raw = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (raw === 'piano') return 'Piano';
  if (raw === 'gitar' || raw === 'guitar') return 'Gitar';
  if (raw === 'music technology' || raw === 'technology') return 'Music Technology';
  return null;
}
export function normalizeGrade(value) {
  const raw = typeof value === 'string' ? value.trim() : value;
  const grade = typeof raw === 'string' && /^(?:grade\s*)?[0-5]$/i.test(raw)
    ? Number(raw.replace(/^grade\s*/i,'')) : raw;
  return Number.isInteger(grade) && grade >= 0 && grade <= 5 ? grade : null;
}
// Accept common older profile values when displaying a student's dashboard.
export function normalizeStudentProfile(data) {
  if (!data || typeof data !== 'object') return null;
  const instrument = normalizeInstrument(data.instrument);
  const grade = normalizeGrade(data.grade);
  if (!instrument || grade === null) return null;
  return { ...data, instrument, grade, name:data.name || data.email || 'Murid',
    completed:Array.isArray(data.completed) ? data.completed : [] };
}
