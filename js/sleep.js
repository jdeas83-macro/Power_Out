(() => {
 const $ = id => document.getElementById(id);
 const store = TrainingStore;
 const esc = store.escape;
 const form = $('sleepForm');
 const status = message => { $('sleepStatus').textContent = message; };
 let entries;
 let editingId;
 try { entries = store.read('sleep', []); }
 catch { status('Saved sleep data could not be read. Logging is disabled to protect it.'); form.querySelector('button').disabled = true; return; }

 function formatDuration(minutes) {
  const rounded = Math.round(minutes);
  return `${Math.floor(rounded / 60)}h ${rounded % 60}m`;
 }

 function resetForm() {
  const yesterday = new Date(store.today() + 'T12:00');
  yesterday.setDate(yesterday.getDate() - 1);
  const date = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  editingId = null;
  form.reset();
  $('bedtime').value = date + 'T22:00';
  $('wakeTime').value = store.today() + 'T06:00';
  $('sleepHeading').textContent = 'Log a night';
  $('cancelSleep').hidden = true;
 }

 function render() {
  const sorted = [...entries].sort((a, b) => b.wake.localeCompare(a.wake));
  const today = store.today();
  const cutoff = new Date(today + 'T12:00');
  cutoff.setDate(cutoff.getDate() - 6);
  const recent = sorted.filter(entry => {
   const wakeDate = entry.wake.slice(0, 10);
   return wakeDate <= today && new Date(wakeDate + 'T12:00') >= cutoff;
  });
  $('sleepAverage').textContent = recent.length
   ? formatDuration(recent.reduce((sum, entry) => sum + entry.minutes, 0) / recent.length)
   : '—';
  $('sleepCount').textContent = recent.length;
  $('sleepHistory').innerHTML = sorted.map(entry => `
   <details class="history-item">
    <summary>${esc(store.date(entry.wake.slice(0, 10)))} · ${formatDuration(entry.minutes)}</summary>
    <p>${esc(store.date(entry.bed.slice(0, 10)))} at ${esc(entry.bed.slice(11, 16))} → ${esc(store.date(entry.wake.slice(0, 10)))} at ${esc(entry.wake.slice(11, 16))}</p>
    ${entry.quality ? `<p>Sleep quality · ${esc(entry.quality)}/5</p>` : ''}
    ${entry.notes ? `<p class="notes">${esc(entry.notes)}</p>` : ''}
    <button type="button" class="secondary" data-edit="${esc(entry.id)}">Edit</button>
    <button type="button" class="secondary" data-delete="${esc(entry.id)}">Delete</button>
   </details>`).join('') || '<p class="muted">Your sleep entries will appear here.</p>';
 }

 function save(next) {
  try { store.write('sleep', next); }
  catch { status('Sleep log could not be saved.'); return false; }
  entries = next;
  render();
  return true;
 }

 form.addEventListener('submit', event => {
  event.preventDefault();
  const bed = $('bedtime').value;
  const wake = $('wakeTime').value;
  const minutes = (new Date(wake) - new Date(bed)) / 60000;
  if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 1440) {
   status('Choose a wake-up time after bedtime and within 24 hours.'); return;
  }
  const wakeDate = wake.slice(0, 10);
  if (entries.some(entry => entry.id !== editingId && entry.wake.slice(0, 10) === wakeDate)) {
   status('You already logged this night. Open it in sleep history to edit it.'); return;
  }
  const item = {id:editingId || store.id(), bed, wake, minutes, quality:$('sleepQuality').value, notes:$('sleepNotes').value};
  if (save([...entries.filter(entry => entry.id !== item.id), item])) {
   resetForm();
   status('Sleep saved.');
  }
 });

 $('cancelSleep').addEventListener('click', () => { resetForm(); status(''); });
 $('sleepHistory').addEventListener('click', event => {
  const {edit, delete: remove} = event.target.dataset;
  const entry = entries.find(item => item.id === (edit || remove));
  if (!entry) return;
  if (edit) {
   editingId = entry.id;
   $('bedtime').value = entry.bed;
   $('wakeTime').value = entry.wake;
   $('sleepQuality').value = entry.quality;
   $('sleepNotes').value = entry.notes;
   $('sleepHeading').textContent = 'Edit sleep';
   $('cancelSleep').hidden = false;
   $('bedtime').focus();
   status('');
  } else if (confirm('Delete this sleep entry?') && save(entries.filter(item => item.id !== remove))) {
   if (editingId === remove) resetForm();
   status('Sleep entry deleted.');
  }
 });
 resetForm();
 render();
})();
