(() => {
const focusLifts = ['Back squat', 'Competition bench press', 'Deadlift'];
// Each movement has its own set count, target, and independently logged alternatives.
const routines = {
 lowerSquat: [
  [4, '5 reps · RPE 7–8 · 2–3 reps in reserve', 'Back squat'],
  [3, '8 reps · RPE 7', 'Romanian deadlift (RDL)'],
  [3, '10 reps', 'Leg press', 'Bulgarian split squat'],
  [3, '12 reps', 'Lying leg curl', 'Seated leg curl'],
  [3, '12–15 reps for cable crunch · record hold time for plank', 'Plank', 'Cable crunch']
 ],
 upperBench: [
  [4, '5 reps · 60–65 kg · RPE 7–8 · 1-second pause on chest', 'Competition bench press'],
  [4, '8 reps', 'Barbell row', 'Chest-supported row'],
  [3, '8 reps', 'Barbell overhead press', 'Dumbbell overhead press'],
  [3, '10–12 reps', 'Lat pulldown'],
  [3, '12 reps · superset A1', 'Triceps pushdown'],
  [3, '12 reps · superset A2', 'Biceps curl']
 ],
 lowerDeadlift: [
  [3, '5 reps · RPE 7–8', 'Deadlift'],
  [3, '5 reps · about 75% of Day 1 squat · pause 2 seconds at the bottom for paused squat', 'Paused squat', 'Front squat'],
  [3, '10–12 reps', 'Hamstring curl', 'Back extension'],
  [3, '10–12 reps', 'Walking lunges', 'Leg extension'],
  [3, '10–12 reps', 'Hanging knee raises', 'Ab wheel']
 ],
 upperVolume: [
  [4, '8 reps · about 50–55 kg for close-grip bench · log the weight of one dumbbell', 'Close-grip bench press', 'Dumbbell bench press'],
  [4, '10 reps', 'Seated cable row', 'Single-arm dumbbell row'],
  [3, '10 reps', 'Incline dumbbell press'],
  [3, '15 reps', 'Face pulls', 'Rear delt flyes'],
  [3, '12 reps · superset A1', 'Overhead triceps extension'],
  [3, '12 reps · superset A2', 'Hammer curl']
 ]
};
const $ = id => document.getElementById(id), S = TrainingStore, esc = S.escape;
let history, drafts;
function status(text) { $('workoutStatus').textContent=text; }
try { history=S.read('workouts',[]); drafts=S.read('drafts',{}); }
catch { status('Saved workout data could not be read. Logging is disabled to protect it.'); $('workoutForm').hidden=true; return; }
const routineLabels = {
 lowerSquat: 'Day 1 · Squat', upperBench: 'Day 2 · Competition bench',
 lowerDeadlift: 'Day 3 · Deadlift', upperVolume: 'Day 4 · Bench volume'
};
function newestFirst(a, b) {
 return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
}
function loggedSets(exercise) {
 return exercise.sets.filter(set => (exercise.name === 'Plank' || set.weight !== '') && Number.isFinite(Number(set.weight)) && Number(set.reps) > 0);
}
function topSet(exercise) {
 return loggedSets(exercise).reduce((best, set) => {
  if (!best || Number(set.weight) > Number(best.weight) ||
      (Number(set.weight) === Number(best.weight) && Number(set.reps) > Number(best.reps))) return set;
  return best;
 }, null);
}
function setLabel(set) {
 return `${esc(set.weight)} kg × ${esc(set.reps)}`;
}
function renderProgress(sessions) {
 $('liftProgress').innerHTML = focusLifts.map(lift => {
  const results = sessions.flatMap(session => {
   const exercise = session.exercises.find(exercise => exercise.name === lift);
   const set = exercise && topSet(exercise);
   return set ? [{date: session.date, set}] : [];
  });
  if (!results.length) return `<p><strong>${lift}</strong><br><span class="muted">Log a set to establish your baseline.</span></p>`;

  const latest = results[0];
  const best = topSet({sets: results.map(result => result.set)});
  return `<details class="history-item">
   <summary>${lift} · ${setLabel(latest.set)}</summary>
   <p>Latest · ${esc(S.date(latest.date))}<br>Personal best · ${setLabel(best)}</p>
   <h3>Top set by session</h3>
   <ul>${results.map(result => `<li>${esc(S.date(result.date))} · ${setLabel(result.set)}</li>`).join('')}</ul>
  </details>`;
 }).join('');
}
function blankSets(count) {
 return Array.from({length:count}, () => ({weight:'', reps:''}));
}
function blank() {
 return {date:S.today(), notes:'', movement:routines[$('routine').value].map(([count, , name]) =>
  ({name, variants:{[name]:blankSets(count)}}))};
}
function collect() {
 const key = $('routine').value;
 const previous = drafts[key] || blank();
 return {date:$('workoutDate').value, notes:$('workoutNotes').value,
  movement:routines[key].map(([count], i) => {
   const {name, variants} = previous.movement[i];
   const sets = Array.from({length:count}, (_, j) => ({weight:$(`w-${i}-${j}`).value, reps:$(`r-${i}-${j}`).value}));
   return {name, variants:{...variants, [name]:sets}};
  })};
}
function describeSet(set, name) {
 return name === 'Plank' ? `${esc(set.reps)} sec` : setLabel(set);
}
function saveDraft() {
 drafts[$('routine').value]=collect();
 try { S.write('drafts',drafts); status('Draft saved on this device.'); return true; }
 catch { status('Unable to save. Device storage may be full or unavailable. Keep this page open.'); return false; }
}
function render() {
 const key=$('routine').value, draft=drafts[key] || blank();
 const sessions = [...history].sort(newestFirst);
 $('workoutDate').value=draft.date; $('workoutNotes').value=draft.notes;
 $('exercises').innerHTML=routines[key].map(([count, target, ...choices],i)=>{
  const {name,variants} = draft.movement[i];
  const sets = variants[name] || blankSets(count);
  const measure = name === 'Plank' ? 'Seconds' : 'Reps';
  const last = sessions.find(session => session.exercises.some(exercise => exercise.name === name && loggedSets(exercise).length));
  const previous = last?.exercises.find(exercise => exercise.name === name);
  return `<section class="card exercise">
   <h2>${esc(name)}</h2>
   <p class="muted helper">${count} sets × ${esc(target)}</p>
   ${choices.length > 1 ? `<label for="choice-${i}">Exercise option</label>
   <select id="choice-${i}" data-choice="${i}">${choices.map(choice => `<option${choice === name ? ' selected' : ''}>${esc(choice)}</option>`).join('')}</select>` : ''}
   ${last ? `<p class="muted helper">Previous (${esc(S.date(last.date))}) · ${loggedSets(previous).map(set => describeSet(set,name)).join(' · ')}</p>` : ''}
   <div class="set-grid"><span>Set</span><span>Weight (kg)</span><span>${measure}</span>
   ${sets.map((set,j)=>`<label for="r-${i}-${j}">${j+1}</label>
   <input aria-label="${esc(name)}, set ${j+1}, weight in kg" id="w-${i}-${j}" type="number" inputmode="decimal" min="0" step="0.01" placeholder="kg" value="${esc(set.weight)}" ${name === 'Plank' ? 'disabled' : ''}>
   <input aria-label="${esc(name)}, set ${j+1}, ${measure.toLowerCase()}" id="r-${i}-${j}" type="number" inputmode="numeric" min="1" step="1" placeholder="${measure.toLowerCase()}" value="${esc(set.reps)}">`).join('')}</div>
   </section>`;
 }).join('');
 status(drafts[key]?'Draft restored.':'Ready for a new session.');
}
function renderHistory() {
 const sessions = [...history].sort(newestFirst);
 renderProgress(sessions);
 $('workoutHistory').innerHTML=history.length ? sessions.map(x=>`<details class="history-item"><summary>${esc(S.date(x.date))} · ${esc(routineLabels[x.routine] ?? x.routine)} · ${x.exercises.reduce((n,e)=>n+e.sets.filter(s=>s.reps!=='').length,0)} sets</summary>${x.exercises.map(e=>`<p><b>${esc(e.name)}</b><br>${e.sets.map((s,j)=>'Set '+(j+1)+': '+(s.reps===''?'—':describeSet(s,e.name))).join(' · ')}</p>`).join('')}<p class="notes">${esc(x.notes)}</p><button type="button" class="secondary" data-delete="${esc(x.id)}">Delete session</button></details>`).join('') : '<p class="muted">Your completed workouts will appear here.</p>';
}
$('routine').addEventListener('change',render);
$('workoutForm').addEventListener('input',event => {
 if (event.target.dataset.choice === undefined) saveDraft();
});
$('exercises').addEventListener('change',event => {
 const index = event.target.dataset.choice;
 if (index === undefined) return;
 const draft = collect();
 draft.movement[index].name = event.target.value;
 drafts[$('routine').value] = draft;
 render();
 $('choice-' + index).focus();
 saveDraft();
});
$('workoutDate').addEventListener('input',saveDraft);
$('discardWorkout').addEventListener('click',()=>{
 if(!confirm('Discard this training day’s draft?'))return;
 const next={...drafts}; delete next[$('routine').value];
 try { S.write('drafts',next); drafts=next; render(); }catch {status('Draft could not be discarded.');}
});
$('workoutForm').addEventListener('submit',event=>{
 event.preventDefault(); if(!$('workoutDate').reportValidity())return;
 const draft=collect(); let count=0;
 const exercises = draft.movement.map(({name, variants}) => ({name, sets:variants[name]}));
 for(const {name,sets} of exercises) for(const set of sets) {
  if(set.weight==='' && set.reps==='') continue;
  if(set.reps==='' || (name!=='Plank' && set.weight==='')){
   status('Complete each started set or clear its fields. For a plank, enter seconds.'); return;
  }
  if(!Number.isFinite(+set.weight)||+set.weight<0||!Number.isInteger(+set.reps)||+set.reps<1){
   status('Use a non-negative weight and a positive whole number for reps or seconds.'); return;
  }
  count++;
 }
 if(!count){status('Record at least one set before finishing.');return;}
 const item={id:S.id(),createdAt:new Date().toISOString(),date:draft.date,routine:$('routine').value,notes:draft.notes,exercises};
 const next=[...history,item];
 try { S.write('workouts',next); history=next; }catch {status('Workout could not be saved. Your draft is still available.');return;}
 delete drafts[$('routine').value];
 try {S.write('drafts',drafts);}catch{renderHistory();status('Workout saved, but draft cleanup failed. Do not finish it again.');$('workoutForm').hidden=true;return;}
 render();renderHistory();status('Workout saved to history.');
});
$('workoutHistory').addEventListener('click',event=>{
 const id=event.target.dataset.delete; if(!id||!confirm('Delete this saved session?'))return;
 const next=history.filter(x=>x.id!==id);
 try {S.write('workouts',next);history=next;renderHistory();}catch{status('Session could not be deleted.');}
});
render();renderHistory();
})();
