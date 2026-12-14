export function clipRange(start, end, duration) {
  if ([start, end, duration].some(v => !Number.isFinite(v)) ||
      start < 0 || start >= end || end > duration)
    throw new RangeError('Choose a start and end within the video, with the end after the start.');
  return { start, end };
}
export function tagCsv(tags) {
  const cell = value => {
    const s = String(value);
    const guarded = /^[\u0000-\u0020]*[=+\-@]|^[\t\r\n]/.test(s) ? "'" + s : s;
    return '"' + guarded.replaceAll('"', '""') + '"';
  };
  return 'seconds,label\r\n' + tags.map(t => t.time.toFixed(3) + ',' + cell(t.label)).join('\r\n') + '\r\n';
}
