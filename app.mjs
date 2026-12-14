import { canExportClips, exportClip } from './clip-export.mjs';
import { clipRange, tagCsv } from './model.mjs';
const el = id => document.getElementById(id);
const video = el('video');
let file, source, exportJob, previewEnd;
let tags = [];
const tell = value => { el('status').textContent = value; };
const ready = () => Number.isFinite(video.duration) && video.duration > 0 && !!file;
function controls() {
  for (const id of ['add','set-start','set-end','preview']) el(id).disabled = !ready();
  el('csv').disabled = !tags.length;
  el('export').disabled = !ready() || !canExportClips || !!exportJob;
  el('cancel').hidden = !exportJob;
}
function drawTags() {
  el('tags').replaceChildren();
  for (const tag of [...tags].sort((a,b) => a.time-b.time)) {
    const li = document.createElement('li');
    const seek = document.createElement('button');
    seek.textContent = tag.time.toFixed(2) + 's · ' + tag.label;
    seek.onclick = () => { previewEnd = undefined; video.currentTime = tag.time; };
    const del = document.createElement('button');
    del.textContent = 'Remove';
    del.setAttribute('aria-label', 'Remove ' + tag.label + ' at ' + tag.time.toFixed(2) + ' seconds');
    del.onclick = () => { tags = tags.filter(t => t !== tag); drawTags(); };
    li.append(seek, del);
    el('tags').append(li);
  }
  controls();
}
function addTag(label) {
  if (!ready()) return;
  tags.push({ time: video.currentTime, label });
  drawTags();
  tell('Added ' + label + ' at ' + video.currentTime.toFixed(2) + ' seconds.');
}
el('file').onchange = () => {
  const next = el('file').files[0];
  if (!next) return;
  if (tags.length && !window.confirm('Opening a new video clears these tags. Continue?')) {
    el('file').value = '';
    return;
  }
  exportJob?.abort();
  previewEnd = undefined;
  video.pause();
  if (source) URL.revokeObjectURL(source);
  file = next;
  tags = [];
  source = URL.createObjectURL(file);
  video.src = source;
  drawTags();
  tell('Loading video…');
};
video.addEventListener('loadedmetadata', () => {
  el('start').value = '0';
  el('end').value = String(Math.floor(video.duration * 100) / 100);
  controls();
  tell(ready() ? (canExportClips ? 'Video loaded.' : 'Video loaded. WebM clip export requires a compatible browser such as Chrome or Edge.') : 'A finite video duration is required.');
});
video.addEventListener('emptied', controls);
video.addEventListener('error', () => { controls(); tell('This browser could not read that video. Try another file or codec.'); });
video.addEventListener('timeupdate', () => {
  if (previewEnd !== undefined && video.currentTime >= previewEnd) {
    video.pause();
    previewEnd = undefined;
  }
});
el('tag-form').onsubmit = event => {
  event.preventDefault();
  addTag(el('tag').value.trim() || 'Marker');
  el('tag').value = '';
};
document.addEventListener('keydown', event => {
  if (!ready() || event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.target.closest?.('input, textarea, button, video, a, [contenteditable]')) return;
  if (event.code === 'Space') { event.preventDefault(); if (video.paused) void video.play().catch(() => tell('Playback could not start.')); else video.pause(); }
  else if (/^[1-9]$/.test(event.key)) addTag('Tag ' + event.key);
});
for (const field of ['start','end']) el('set-' + field).onclick = () => {
  el(field).value = (Math.floor(video.currentTime * 100) / 100).toFixed(2);
};
const range = () => clipRange(el('start').valueAsNumber, el('end').valueAsNumber, video.duration);
el('preview').onclick = async () => {
  try {
    const clip = range();
    previewEnd = clip.end;
    video.currentTime = clip.start;
    await video.play();
  } catch (error) { previewEnd = undefined; tell(error.message); }
};
function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
el('csv').onclick = () => download(new Blob([tagCsv([...tags].sort((a,b) => a.time-b.time))], {type:'text/csv;charset=utf-8'}), 'film-room-tags.csv');
el('export').onclick = async () => {
  if (exportJob) return;
  let clip;
  try { clip = range(); } catch (error) { tell(error.message); return; }
  exportJob = new AbortController();
  controls();
  tell('Recording the clip…');
  try {
    const blob = await exportClip(file, clip, exportJob.signal);
    download(blob, 'film-room-clip.webm');
    tell('Clip export finished.');
  } catch (error) {
    tell(exportJob.signal.aborted ? 'Export cancelled.' : 'Export failed: ' + error.message);
  } finally { exportJob = undefined; controls(); }
};
el('cancel').onclick = () => exportJob?.abort();
controls();
