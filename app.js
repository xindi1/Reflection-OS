const STORAGE_KEY = 'reflectionOS.v1';
const pillars = {
  health: { title: 'Health', icon: '♡', prompt: 'What affected your body, energy, recovery, or mood?' },
  work: { title: 'Work', icon: '▣', prompt: 'What did you build, advance, test, pitch, or learn through work?' },
  experiences: { title: 'Experiences', icon: '◎', prompt: 'What event, encounter, trip, gathering, or episode mattered?' },
  ideas: { title: 'Ideas', icon: '✦', prompt: 'What insight, pattern, strategy, or question is worth preserving?' }
};

let state = loadState();
let selectedDate = toISODate(new Date());
let currentView = 'dashboard';
let editingId = null;

const main = document.getElementById('main');
const titleEl = document.getElementById('screenTitle');
const dateLabel = document.getElementById('dateLabel');

function loadState(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { entries: [] }; }
  catch { return { entries: [] }; }
}
function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function toISODate(d){ return d.toISOString().slice(0,10); }
function parseDate(str){ const [y,m,d]=str.split('-').map(Number); return new Date(y,m-1,d); }
function formatDate(str){
  const d = parseDate(str);
  return d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'});
}
function formatTime(ts){ return new Date(ts).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12:false}); }
function entriesFor(date=selectedDate, pillar=null){
  return state.entries.filter(e => e.date === date && (!pillar || e.pillar === pillar)).sort((a,b)=>b.createdAt-a.createdAt);
}
function setView(view){ currentView = view; editingId = null; document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view)); render(); }
function changeDate(delta){ const d=parseDate(selectedDate); d.setDate(d.getDate()+delta); selectedDate=toISODate(d); editingId=null; render(); }

function render(){
  dateLabel.textContent = formatDate(selectedDate);
  if(currentView === 'dashboard') renderDashboard(); else renderPillar(currentView);
}

function renderDashboard(){
  titleEl.textContent = 'Dashboard';
  const todays = entriesFor();
  const score = Math.round((Object.keys(pillars).filter(p=>entriesFor(selectedDate,p).length>0).length/4)*100);
  const latest = todays.slice(0,3);
  main.innerHTML = `
    <section class="hero-card">
      <div class="hero-top">
        <div>
          <p class="eyebrow">Daily signal</p>
          <h2>${todays.length ? 'Captured today' : 'Ready to capture'}</h2>
          <p class="muted">A lightweight executive summary of the day across health, work, experiences, and ideas.</p>
        </div>
        <div class="score">${score}<small>%</small></div>
      </div>
      <div class="pill-row">
        ${Object.entries(pillars).map(([key,p])=>`<button class="pill" data-jump="${key}">${p.icon} ${entriesFor(selectedDate,key).length}</button>`).join('')}
      </div>
    </section>
    <section class="pillar-grid">
      ${Object.entries(pillars).map(([key,p])=>`
        <article class="pillar-card"><button data-jump="${key}">
          <div class="pillar-icon">${p.icon}</div>
          <div class="pillar-title">${p.title}</div>
          <div class="pillar-count">${entriesFor(selectedDate,key).length} entr${entriesFor(selectedDate,key).length===1?'y':'ies'} today</div>
        </button></article>`).join('')}
    </section>
    <section class="summary-card">
      <h3>Today’s summary</h3>
      ${latest.length ? latest.map(renderEntryMini).join('') : '<div class="empty">No entries yet. Tap a pillar to capture the signal.</div>'}
    </section>
  `;
  main.querySelectorAll('[data-jump]').forEach(btn=>btn.addEventListener('click',()=>setView(btn.dataset.jump)));
}

function renderPillar(key){
  const p = pillars[key];
  titleEl.textContent = p.title;
  const list = entriesFor(selectedDate,key);
  const editing = state.entries.find(e=>e.id===editingId);
  main.innerHTML = `
    <section class="hero-card">
      <p class="eyebrow">${p.icon} ${p.title}</p>
      <h2>${list.length} entr${list.length===1?'y':'ies'} on this date</h2>
      <p class="muted">${p.prompt}</p>
    </section>
    <section class="entry-card">
      <h3>${editing ? 'Edit entry' : 'Quick entry'}</h3>
      <textarea id="entryText" class="text-input" placeholder="Type the note. Keep it short if that lowers friction.">${editing ? escapeHTML(editing.text) : ''}</textarea>
      <div class="save-row">
        <button id="saveEntry" class="save-btn">${editing ? 'Update' : 'Save'}</button>
        ${editing ? '<button id="cancelEdit" class="secondary-btn">Cancel</button>' : '<button id="clearText" class="secondary-btn">Clear</button>'}
      </div>
    </section>
    <section class="summary-card">
      <h3>${p.title} log</h3>
      <div class="entry-list">${list.length ? list.map(renderEntry).join('') : '<div class="empty">Nothing logged here yet.</div>'}</div>
    </section>
  `;
  document.getElementById('saveEntry').addEventListener('click',()=>saveEntry(key));
  const clear = document.getElementById('clearText'); if(clear) clear.addEventListener('click',()=>document.getElementById('entryText').value='');
  const cancel = document.getElementById('cancelEdit'); if(cancel) cancel.addEventListener('click',()=>{editingId=null; render();});
  main.querySelectorAll('[data-delete]').forEach(btn=>btn.addEventListener('click',()=>deleteEntry(btn.dataset.delete)));
  main.querySelectorAll('[data-edit]').forEach(btn=>btn.addEventListener('click',()=>{editingId=btn.dataset.edit; render(); setTimeout(()=>document.getElementById('entryText')?.focus(),50);}));
}

function renderEntryMini(e){
  const p = pillars[e.pillar];
  return `<div class="entry-item"><div class="entry-meta"><span>${p.icon} ${p.title}</span><span>${formatTime(e.createdAt)}</span></div><div class="entry-text">${escapeHTML(e.text)}</div></div>`;
}
function renderEntry(e){
  return `<article class="entry-item"><div class="entry-meta"><span>${formatTime(e.createdAt)}</span><span>${new Date(e.updatedAt||e.createdAt).toLocaleDateString()}</span></div><div class="entry-text">${escapeHTML(e.text)}</div><div class="entry-actions"><button class="mini-btn" data-edit="${e.id}">Edit</button><button class="mini-btn" data-delete="${e.id}">Delete</button></div></article>`;
}
function escapeHTML(str=''){
  return str.replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
}
function saveEntry(pillar){
  const box = document.getElementById('entryText');
  const text = box.value.trim();
  if(!text) { box.focus(); return; }
  const now = Date.now();
  if(editingId){
    const e = state.entries.find(x=>x.id===editingId);
    if(e){ e.text=text; e.updatedAt=now; }
    editingId=null;
  } else {
    state.entries.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(now), pillar, text, date:selectedDate, createdAt:now, updatedAt:now });
  }
  saveState(); render();
}
function deleteEntry(id){
  if(!confirm('Delete this entry?')) return;
  state.entries = state.entries.filter(e=>e.id!==id);
  if(editingId===id) editingId=null;
  saveState(); render();
}

document.querySelectorAll('.nav-item').forEach(btn=>btn.addEventListener('click',()=>setView(btn.dataset.view)));
document.getElementById('prevDate').addEventListener('click',()=>changeDate(-1));
document.getElementById('nextDate').addEventListener('click',()=>changeDate(1));
document.getElementById('todayBtn').addEventListener('click',()=>{selectedDate=toISODate(new Date()); editingId=null; render();});

const dialog = document.getElementById('settingsDialog');
document.getElementById('settingsBtn').addEventListener('click',()=>dialog.showModal());
document.getElementById('exportBtn').addEventListener('click',()=>{
  const data = JSON.stringify(state,null,2);
  document.getElementById('exportBox').value = data;
  const blob = new Blob([data],{type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `reflection-os-export-${selectedDate}.json`; a.click(); URL.revokeObjectURL(a.href);
});
document.getElementById('importFile').addEventListener('change', async (ev)=>{
  const file = ev.target.files[0]; if(!file) return;
  try{
    const imported = JSON.parse(await file.text());
    if(!Array.isArray(imported.entries)) throw new Error('Invalid file');
    state = imported; saveState(); render(); dialog.close();
  } catch(err){ alert('Import failed. Please choose a valid Reflection OS export.'); }
});
document.getElementById('clearBtn').addEventListener('click',()=>{
  if(confirm('Clear all Reflection OS data on this device?')){ state={entries:[]}; saveState(); render(); document.getElementById('exportBox').value=''; }
});

if('serviceWorker' in navigator){ window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{})); }
render();
