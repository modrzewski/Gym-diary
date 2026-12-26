/* Gym Diary — logika aplikacji. Dane idą wyłącznie przez window.Store (storage.js). */
(function () {
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const setHTML = (id, h) => { const el = $(id); if (el.__h !== h) { el.innerHTML = h; el.__h = h; } };
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const hm = (d = new Date()) => pad(d.getHours()) + ':' + pad(d.getMinutes());
const pd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const fmt = s => pd(s).toLocaleDateString(I18N.loc(), { day: 'numeric', month: 'short' });
const num = v => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const fN = n => (+(+n).toFixed(2)).toLocaleString(I18N.loc());
const key = s => String(s || '').trim().toLowerCase();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const tr = (...a) => I18N.tr(...a);
const pl = (n, a, b, c) => I18N.lang === 'en' ? (I18N.PLEN[a] || [a, a])[n === 1 ? 0 : 1] : n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? b : c;
const e1 = (w, r) => r <= 1 ? w : w * (1 + r / 30);
const toMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const durMin = s => { if (!s.start || !s.end) return null; let m = toMin(s.end) - toMin(s.start); if (m < 0) m += 1440; return Math.max(0, m - (s.pause || 0)); };
const fDur = m => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
const clock = ms => { const t = Math.max(0, Math.floor(ms / 1000)); return Math.floor(t / 3600) + ':' + pad(Math.floor(t / 60) % 60) + ':' + pad(t % 60); };
// rodzaje ćwiczeń: 'w' = ciężar × powtórzenia, 'bw' = masa ciała (opcjonalnie + kg), 't' = na czas (r = sekundy)
const TYPES = ['w', 'bw', 't'];
const fSec = n => n >= 60 ? `${Math.floor(n / 60)}:${pad(n % 60)} min` : `${n} s`;
const setTxt = (x, t) => t === 't' ? (x.w ? `+${fN(x.w)} kg · ` : '') + fSec(x.r) : t === 'bw' ? (x.w ? `+${fN(x.w)} kg × ${x.r}` : `${x.r} ${tr('powt.')}`) : (x.w ? `${fN(x.w)}×${x.r}` : `${x.r} ${tr('powt.')}`);

let sessions = [], draft = null, view = 'list', sel = null, ro = null, incoming = null, flashT = 0;

/* ---------- dane ---------- */
const sorted = () => [...sessions].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.start || '').localeCompare(String(a.start || '')) || (b.created || 0) - (a.created || 0));
const persistDraft = () => Store.saveDraft(draft);
Store.subscribe(list => { sessions = list; render(); });

const before = (s, d) => s.id !== d.id && (s.date < d.date || (s.date === d.date && (s.created || 0) < (d.created || Infinity)));
function lastFor(name, d) {
  const k = key(name); if (!k) return null;
  for (const s of sorted()) { if (!before(s, d)) continue; const e = (s.exercises || []).find(e => key(e.name) === k); if (e && e.sets?.length) return { date: s.date, sets: e.sets }; }
  return null;
}
function lastType(name) {
  const k = key(name); if (!k) return '';
  for (const s of sorted()) { const e = (s.exercises || []).find(e => key(e.name) === k); if (e) return e.type || 'w'; }
  return '';
}
function lastTitled(d) {
  const k = key(d.title); if (!k) return null;
  return sorted().find(s => before(s, d) && key(s.title) === k && (s.exercises || []).length) || null;
}
function cmp(s, p, t) {
  const w = num(s.w), r = num(s.r); if (!p || r == null) return null;
  const pw = p.w || 0, pr = p.r || 0; if (w == null && pw > 0 && (t || 'w') === 'w') return null; const cw = w || 0;
  const parts = []; if (cw !== pw) parts.push((cw > pw ? '+' : '−') + fN(Math.abs(cw - pw)) + ' kg'); if (r !== pr) parts.push((r > pr ? '+' : '−') + Math.abs(r - pr) + (t === 't' ? ' s' : tr(' p.')));
  const sc = (a, b) => (t === 'w' || !t) && a > 0 ? e1(a, b) : b + a / 1000; const a = sc(cw, r), b = sc(pw, pr);
  const c = a > b + 1e-9 ? 'up' : a < b - 1e-9 ? 'down' : 'eq';
  return { c, t: (c === 'up' ? '↑ ' : c === 'down' ? '↓ ' : '') + (parts.join(' ') || tr('= tak samo')) };
}
const indHTML = (s, p, t) => { const r = cmp(s, p, t); return r ? `<span class="${r.c}">${esc(r.t)}</span>` : ''; };

/* ---------- widoki ---------- */
function show(v) {
  view = v; trackScreen(v);
  for (const x of ['list', 'edit', 'stats', 'set', 'lib', 'plan']) $('v-' + x).hidden = x !== v;
  const sv = v === 'set' || v === 'lib' || v === 'plan';
  $('tab-list').setAttribute('aria-current', v === 'list' || v === 'edit'); $('tab-stats').setAttribute('aria-current', v === 'stats'); $('tab-set').setAttribute('aria-current', sv);
  if (v === 'edit') renderEdit(); else if (v === 'set') { renderSetLinks(); renderSettings(); } else if (v === 'lib') renderLib(); else if (v === 'plan') renderPlanEd(); else render();
  window.scrollTo(0, 0);
}
function render() {
  const L = sorted(), n = L.length;
  $('sum').textContent = n ? `${n} ${pl(n, 'trening', 'treningi', 'treningów')} · ${tr('ostatni')} ${fmt(L[0].date)}${L[0].title ? ' — ' + L[0].title : ''}` : tr('Zapisuj treningi i patrz, czy idziesz do przodu');
  if (view === 'list') renderList(); else if (view === 'stats') renderStats();
}
function renderList() {
  renderIncoming();
  const live = draft && draft.live;
  $('resume').hidden = !live; $('new').hidden = !!live;
  if (live) $('resume-title').textContent = draft.title ? '· ' + draft.title : '';
  const L = sorted();
  if (!L.length) { $('list').innerHTML = tr('<div class="empty"><h2>Pierwszy trening?</h2><p>Kliknij „Nowy trening” i dodaj ćwiczenia. Gdy zaczynasz — „Start” (zapiszę godzinę). W trakcie możesz dać „Pauzę”, a na koniec „Zakończ”. Przy kolejnym razie zobaczysz na szaro, ile zrobiłeś poprzednio.</p></div>') + `<div class="guide"><b>${tr('Wolisz najpierw wpisać swoje ćwiczenia?')}</b><p class="last">${tr('Dodaj je do bazy i ułóż z nich plan. Potem zaczniesz trening jednym stuknięciem.')}</p><div class="row"><button class="sec" id="go-lib0">${tr('Moje ćwiczenia')}</button><button class="sec" id="pe-new0">${tr('+ Nowy plan')}</button></div></div>`; return; }
  const yr = new Date().getFullYear();
  $('list').innerHTML = L.map(s => {
    const d = pd(s.date), ex = s.exercises || [], sets = ex.reduce((a, e) => a + e.sets.length, 0), m = durMin(s);
    const time = s.start ? `${s.start}${s.end ? '–' + s.end : ''}${m != null ? ' · ' + fDur(m) : ''}` : '';
    return `<div class="srow"><button class="sess" data-id="${esc(s.id)}"><div class="day"><b>${d.getDate()}</b><span>${esc(d.toLocaleDateString(I18N.loc(), { month: 'short' }))}${d.getFullYear() !== yr ? ' ' + d.getFullYear() : ''}</span></div><div><h3>${esc(s.title || tr('Trening'))}</h3><p>${esc(time)}</p><p>${esc(ex.slice(0, 4).map(e => e.name).join(' · ') || tr('bez ćwiczeń'))}${ex.length > 4 ? ' …' : ''}</p></div><div class="meta last">${ex.length} ${tr('ćw.')}<br>${s.mode === 'circuit' ? (n => `${tr('obwód')}<br>${n} ${pl(n, 'runda', 'rundy', 'rund')}`)(Math.max(0, ...ex.map(e => e.sets.length))) : `${sets} ${pl(sets, 'seria', 'serie', 'serii')}`}</div></button><button class="trash" data-del="${esc(s.id)}" aria-label="${tr('Usuń trening')} ${esc(s.title || '')} ${esc(fmt(s.date))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg></button></div>`;
  }).join('');
}

/* ---------- edycja / trening w toku ---------- */
const blankSets = n => Array.from({ length: n }, () => ({ w: '', r: '' }));
function startLive() {
  const now = new Date();
  draft = { id: uid(), date: today(), title: '', start: '', end: '', created: Date.now(), startedAt: null, phase: 'ready', pausedMs: 0, pauseAt: null, mode: prefs.mode || 'classic', cfg: { ...prefs }, rest: null, live: true, isNew: true, dirty: true, exercises: [] };
  persistDraft(); track('workout_new'); show('edit');
}
function openPast() {
  draft = { id: uid(), date: today(), title: '', start: '', end: '', created: Date.now(), live: false, isNew: true, dirty: false, mode: 'classic', cfg: { ...prefs }, exercises: [{ name: '', note: '', sets: blankSets(1) }] };
  show('edit');
}
function openSession(s) {
  draft = { id: s.id, date: s.date, title: s.title || '', start: s.start || '', end: s.end || '', pause: s.pause || 0, created: s.created || Date.now(), live: false, isNew: false, dirty: false, mode: s.mode || 'classic', cfg: { ...prefs, ...(s.cfg || {}) },
    exercises: (s.exercises || []).map(e => ({ name: e.name, note: e.note || '', type: e.type || 'w', typeSet: true, sets: e.sets.map(x => ({ w: x.w ? String(x.w) : '', r: x.r == null ? '' : String(x.r), t: x.t, done: true })) })) };
  show('edit');
}
const phase = d => !d.live ? 'edit' : (d.phase || ((d.startedAt || d.start) ? 'run' : 'ready'));
const elapsed = d => (d.pauseAt || Date.now()) - startedMs(d) - (d.pausedMs || 0);
function startedMs(d) { if (d.startedAt) return d.startedAt; if (!d.start) return Date.now(); const x = pd(d.date); const [h, m] = d.start.split(':').map(Number); x.setHours(h, m, 0, 0); return +x; }
function lastSetTime(d) { let t = 0; d.exercises.forEach(e => e.sets.forEach(s => { if (s.t > t) t = s.t; })); return t; }

function renderLoad() {
  const t = lastTitled(draft);
  const have = new Set(draft.exercises.map(e => key(e.name)));
  const miss = t ? t.exercises.filter(e => !have.has(key(e.name))) : [];
  setHTML('loadbox', miss.length ? `<button class="load" id="loadlast">${tr('Wczytaj ćwiczenia z ostatniego treningu')} „${esc(t.title)}” (${esc(fmt(t.date))}): ${esc(miss.map(e => e.name).join(', '))}</button>` : '');
}
function renderForgot() {
  const lt = lastSetTime(draft);
  const show = phase(draft) === 'run' && lt && Date.now() - lt > 90 * 60000;
  setHTML('forgot', show ? `<div class="warn">${tr('Ostatnią serię wpisałeś o {0}. Zapomniałeś zakończyć trening?', esc(hm(new Date(lt))))}<br><button class="sec" id="endat">${tr('Zakończ o {0}', esc(hm(new Date(lt))))}</button></div>` : '');
}
function exHTML(e, i) {
  const L = lastFor(e.name, draft), circ = draft.mode === 'circuit', cur = circ ? curPos() : null, T = e.type || 'w';
  const hint = L ? `<p class="last">${tr('Ostatnio')} (${esc(fmt(L.date))}): <b>${L.sets.map(x => esc(setTxt(x, T))).join(' · ')}</b> <button class="chip" data-fill="${i}">${tr('Wpisz jak ostatnio')}</button></p>`
    : (e.name.trim() ? tr('<p class="last">Nowe ćwiczenie — brak poprzednich wyników.</p>') : '');
  const isCur = cur && cur.i === i;
  return `<div class="ex${isCur ? ' cur' : ''}" id="ex-${i}"><div class="exh"><span class="no">${i + 1}</span><input data-name="${i}" list="dl-ex" autocomplete="off" placeholder="${circ ? tr('Nazwa stacji, np. Wyciskanie na maszynie') : tr('Nazwa ćwiczenia, np. Wyciskanie hantli')}" value="${esc(e.name)}" aria-label="${tr('Nazwa ćwiczenia')} ${i + 1}">${(u => `<button class="ph${u ? ' has' : ''}" data-photo="${i}" aria-label="${tr('Zdjęcie maszyny')}">${u ? `<img src="${u}" alt="">` : '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'}</button>`)(photoUrl(e.name))}<button class="x" data-rmex="${i}" aria-label="${tr('Usuń ćwiczenie')}">×</button></div>
<input class="note" data-note="${i}" autocomplete="off" placeholder="${tr('Opis / ustawienie maszyny')}" value="${esc(e.note || '')}" aria-label="${tr('Opis / ustawienie maszyny')}">
<div class="types" role="group" aria-label="${tr('Rodzaj ćwiczenia')}">${[['w', tr('Ciężar × powt.')], ['bw', tr('Masa ciała')], ['t', tr('Na czas')]].map(([v, l]) => `<button class="chip" data-type="${i}.${v}" aria-pressed="${(e.type || 'w') === v}">${l}</button>`).join('')}</div>${hint}
<div class="colh"><span>${circ ? tr('R') : '#'}</span><span>${T === 'w' ? 'kg' : '+kg'}</span><span></span><span>${T === 't' ? tr('sek.') : tr('powt.')}</span><span>${tr('vs ostatnio')}</span><span></span></div>
${e.sets.map((s, j) => { const p = L?.sets[j] || null; const here = isCur && cur.j === j; return `<div class="set${here ? ' cur' : ''}${s.done ? ' isdone' : ''}"><button class="n${s.done ? ' done' : ''}" data-done="${i}.${j}" aria-label="${tr('Seria zrobiona')} ${j + 1}">${s.done ? '✓' : j + 1}</button><input class="${s.auto ? 'auto' : ''}" inputmode="decimal" data-w="${i}.${j}" value="${esc(s.w)}" placeholder="${p && p.w ? esc(fN(p.w)) : (T === 'w' ? (p ? '0' : 'kg') : '+kg')}" aria-label="${tr('Ciężar, seria')} ${j + 1}"><span class="eq">×</span><input class="${s.auto ? 'auto' : ''}" inputmode="numeric" data-r="${i}.${j}" value="${esc(s.r)}" placeholder="${p ? esc(p.r ?? '') : (T === 't' ? tr('sek.') : tr('powt.'))}" aria-label="${T === 't' ? tr('Czas w sekundach, seria') : tr('Powtórzenia, seria')} ${j + 1}"><span class="ind" id="ind-${i}-${j}">${indFull(e, s, p, T)}</span><button class="x" data-rmset="${i}.${j}" aria-label="${tr('Usuń serię')} ${j + 1}">×</button></div>`; }).join('')}
${circ ? '' : `<div class="row"><button class="sec" data-addset="${i}">${tr('+ Seria')}</button></div>`}</div>`;
}
function titlesAll() { return [...new Set(sorted().map(s => (s.title || '').trim()).filter(Boolean))]; }
function renderChips() { setHTML('chips', titlesAll().slice(0, 14).map(t => `<button class="chip" data-title="${esc(t)}" aria-pressed="${key(t) === key(draft.title)}">${esc(t)}</button>`).join('')); }
function renderEdit() {
  if (!draft) return show('list');
  PRC = new Map();
  $('f-date').value = draft.date; $('f-title').value = draft.title; $('f-start').value = draft.start; $('f-end').value = draft.end;
  $('livebar').hidden = !draft.live; $('back').textContent = tr('← Lista'); $('back').dataset.sure = '';
  const ph = phase(draft);
  $('l-end').textContent = draft.live ? tr('Koniec – auto') : tr('Koniec');
  $('l-start').textContent = ph === 'ready' ? tr('Start – auto') : tr('Start');
  $('livelabel').textContent = ph === 'ready' ? tr('Gotowy — dodaj ćwiczenia i kliknij Start') : ph === 'pause' ? tr('Pauza') : tr('Trening trwa');
  $('livedot').hidden = ph !== 'run';
  $('save').textContent = ph === 'ready' ? tr('▶ Start treningu') : ph === 'run' ? tr('⏸ Pauza') : ph === 'pause' ? tr('■ Zakończ') : tr('Zapisz trening');
  $('save').className = 'pri big' + (ph === 'run' ? ' pause' : '');
  $('addex2').hidden = ph === 'pause';
  $('resumebtn').hidden = ph !== 'pause'; $('resumebtn').textContent = tr('▶ Wznów');
  $('del').textContent = draft.isNew ? tr('Anuluj trening') : tr('Usuń trening'); $('del').dataset.sure = '';
  $('del').hidden = draft.isNew && !draft.live;
  $('share').hidden = draft.isNew; $('saveplan').hidden = draft.isNew;
  $('dl-titles').innerHTML = titlesAll().map(t => `<option value="${esc(t)}">`).join('');
  $('dl-ex').innerHTML = [...new Set(sessions.flatMap(s => (s.exercises || []).map(e => e.name)))].map(t => `<option value="${esc(t)}">`).join('');
  const hideT = draft.live && !draft.showTimes;
  $('timebox').hidden = hideT; $('addex').hidden = !draft.exercises.length;
  setHTML('timeline', hideT ? `<div class="tline"><span>${draft.date === today() ? tr('Dziś') : fmt(draft.date)}${draft.start ? ' · ' + tr('start {0}', draft.start) : ' · ' + tr('start zapisze się sam')}</span><button class="link" id="showtimes">${tr('Zmień')}</button></div>` : '');
  renderChips(); renderLoad(); renderForgot(); renderMode(); renderRunner(); renderRest(); tick();
  setHTML('exs', draft.exercises.map(exHTML).join('') || (draft.live
    ? `<div class="guide"><b>${tr('Jak zacząć')}</b><ol><li>${tr('Dodaj ćwiczenia przyciskiem „+ Ćwiczenie” na dole.')}</li><li>${tr('Gdy zaczynasz, stuknij „Start treningu”.')}</li><li>${tr('Na koniec „Pauza”, a potem „Zakończ” — trening się zapisze.')}</li></ol></div>`
    : tr('<p class="last">Dodaj pierwsze ćwiczenie poniżej albo wybierz tytuł, żeby wczytać ćwiczenia z poprzedniego razu.</p>')));
}
const FKEYS = ['data-w', 'data-r', 'data-name', 'data-note', 'data-cfg'];
const fq = a => { let q = ''; if (a) for (const k of FKEYS) if (a.hasAttribute?.(k)) q = `[${k}="${a.getAttribute(k)}"]`; return q; };
// pole właśnie dotknięte palcem: gdy odświeżenie (np. po wpisaniu nazwy) podmieni pola, fokus trafia tam, gdzie użytkownik stuknął
let tapQ = '', tapAt = 0;
document.addEventListener('pointerdown', e => { tapQ = fq(e.target); tapAt = Date.now(); }, true);
function rerender() {
  let q = fq(document.activeElement);
  if (Date.now() - tapAt < 700) { if (tapQ && tapQ !== q) q = tapQ; else if (!tapQ) q = ''; tapQ = ''; }   // stuknięcie poza pola chowa klawiaturę
  renderEdit();
  if (q) document.querySelector('#v-edit ' + q)?.focus();
  if (!isStepField(document.activeElement)) { stepEl = null; $('stepbar').hidden = true; }
}
const changed = () => { draft.dirty = true; persistDraft(); };
const ij = s => s.split('.').map(Number);
/* auto-uzupełnianie kolejnych serii tymi samymi wartościami */
const blankSet=s=>s.w===''&&s.r==='';
function autoFill(i,j){
  const e=draft.exercises[i],s=e.sets[j];
  if(!(num(s.r)>0))return false;
  let ch=false;
  for(let k=j+1;k<e.sets.length;k++){const t=e.sets[k];if(!(blankSet(t)||t.auto))break;if(t.w!==s.w||t.r!==s.r||!t.auto){t.w=s.w;t.r=s.r;t.auto=true;ch=true}}
  if(!e.autoDone){e.autoDone=true;while(e.sets.length<3){e.sets.push({w:s.w,r:s.r,auto:true});ch=true}}
  return ch;
}

function addExercise() {
  draft.exercises.push({ name: '', note: '', type: 'w', sets: blankSets(draft.mode === 'circuit' ? Math.max(1, roundsCount()) : 1) }); changed(); rerender();
  const ins = document.querySelectorAll('[data-name]'); const last = ins[ins.length - 1];
  last?.focus(); last?.scrollIntoView({ block: 'center' });
}

$('v-edit').addEventListener('input', ev => {
  const t = ev.target; if (!draft) return;
  if (t.id === 'f-title') { draft.title = t.value; changed(); renderChips(); renderLoad(); return; }
  if (t.id === 'f-date') { draft.date = t.value; changed(); return; }
  if (t.id === 'f-start') { draft.start = t.value; draft.startedAt = null; changed(); tick(); return; }
  if (t.id === 'f-end') { draft.end = t.value; draft.endManual = !!t.value; changed(); return; }
  if (t.dataset.name != null) { draft.exercises[+t.dataset.name].name = t.value; changed(); return; }
  if (t.dataset.note != null) { draft.exercises[+t.dataset.note].note = t.value; changed(); return; }
  const k = t.dataset.w ?? t.dataset.r; if (k == null) return;
  const [i, j] = ij(k); const s = draft.exercises[i].sets[j];
  if (t.dataset.w != null) s.w = t.value; else { s.r = t.value; if (t.value && !s.t) s.t = Date.now(); }
  s.auto = false;
  changed();
  const L = lastFor(draft.exercises[i].name, draft);
  $(`ind-${i}-${j}`).innerHTML = indFull(draft.exercises[i], s, L?.sets[j] || null, draft.exercises[i].type || 'w');
});
$('v-edit').addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.name != null) { const e = draft.exercises[+t.dataset.name]; if (!e.note) e.note = lastNote(e.name); if (!e.typeSet) { const lt = lastType(e.name); if (lt) e.type = lt; } return rerender(); }
  if (t.dataset.cfg) { const v = +t.value; draft.cfg[t.dataset.cfg] = v; prefs[t.dataset.cfg] = v; savePrefs(); changed(); return rerender(); }
  if (t.id === 'f-date' || t.id === 'f-title') return rerender();
  const k = t.dataset.w ?? t.dataset.r; if (k != null && draft.live) { const [i, j] = ij(k); prCheck(i, j); }
  if (k != null && draft.mode !== 'circuit') { const [i, j] = ij(k); if (autoFill(i, j)) { persistDraft(); rerender(); } }
});
$('v-edit').addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b || !draft) return; const d = b.dataset;
  if (d.title != null) { draft.title = d.title; changed(); rerender(); return; }
  if (d.fill != null) { const i = +d.fill, L = lastFor(draft.exercises[i].name, draft); if (L) { draft.exercises[i].sets = L.sets.map(x => ({ w: x.w ? String(x.w) : '', r: String(x.r ?? ''), t: Date.now() })); changed(); rerender(); } return; }
  if (d.addset != null) { const e = draft.exercises[+d.addset]; const prev = e.sets[e.sets.length - 1]; e.sets.push({ w: prev?.w || '', r: prev?.r || '', auto: !!prev }); changed(); rerender(); return; }
  if (d.rmset != null) { const [i, j] = ij(d.rmset); draft.exercises[i].sets.splice(j, 1); changed(); rerender(); return; }
  if (d.rmex != null) { draft.exercises.splice(+d.rmex, 1); changed(); rerender(); return; }
  if (b.id === 'loadlast') {
    const t = lastTitled(draft); if (!t) return; const have = new Set(draft.exercises.map(e => key(e.name)));
    draft.exercises = draft.exercises.filter(e => e.name.trim() || e.sets.some(s => s.w || s.r));
    t.exercises.filter(e => !have.has(key(e.name))).forEach(e => draft.exercises.push({ name: e.name, sets: blankSets(e.sets.length) }));
    changed(); rerender(); return;
  }
  if (b.id === 'addex' || b.id === 'addex2') return openExPicker();
  if (b.id === 'endat') { draft.end = hm(new Date(lastSetTime(draft))); draft.endManual = true; return save(); }
  if (b.id === 'saveplan') { const sv = sessions.find(x => x.id === draft.id); if (sv) openSavePlan(sv); return; }
  if (b.id === 'share') { const sv = sessions.find(x => x.id === draft.id); if (sv) openShareSheet(sv); return; }
  if (b.id === 'back') return goBack(b);
  if (b.id === 'del') {
    if (d.sure !== '1') { d.sure = '1'; b.textContent = tr('Na pewno? Kliknij jeszcze raz'); setTimeout(() => { if (draft) { d.sure = ''; b.textContent = draft.isNew ? tr('Anuluj trening') : tr('Usuń trening'); } }, 4000); return; }
    track(draft.isNew ? 'workout_cancel' : 'workout_delete'); const id = draft.isNew ? null : draft.id; draft = null; persistDraft(); show('list'); if (id) deleteSession(id);
    return;
  }
  if (d.type) { const [i, t] = d.type.split('.'); draft.exercises[+i].type = t; draft.exercises[+i].typeSet = true; changed(); rerender(); track('exercise_type', { type: t }); return; }
  if (d.photo != null) { const e = draft.exercises[+d.photo]; if (!e.name.trim()) { flash(tr('Najpierw wpisz nazwę ćwiczenia.')); return; } return openPhoto(e.name); }
  if (d.done != null) { const [i, j] = ij(d.done); return markDone(i, j); }
  if (d.mode) { setMode(d.mode); return; }
  if (b.id === 'go-set') { show('set'); return; }
  if (b.id === 'showtimes') { draft.showTimes = true; rerender(); $('f-date').focus(); return; }
  if (b.id === 'next') { const c = curPos(); if (c) markDone(c.i, c.j); return; }
  if (b.id === 'rnext') { const R = roundsCount(); addRound(R - 1); if (phase(draft) === 'run') startRest(draft.cfg.restRound, tr('Przerwa po rundzie {0}', R)); changed(); rerender(); const c = curPos(); if (c) $('ex-' + c.i)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  if (b.id === 'rfin') { save(); return; }
  if (b.id === 'rest-minus') { adjRest(-15); return; } if (b.id === 'rest-plus') { adjRest(15); return; } if (b.id === 'rest-skip') { draft.rest = null; changed(); renderRest(); return; }
  if (b.id === 'resumebtn') { draft.pausedMs = (draft.pausedMs || 0) + Date.now() - draft.pauseAt; draft.pauseAt = null; draft.phase = 'run'; changed(); rerender(); return; }
  if (b.id === 'save') {
    const ph = phase(draft);
    if (ph === 'ready') { track('workout_start', { mode: draft.mode || 'classic' }); Object.assign(draft, { phase: 'run', startedAt: Date.now(), start: hm(), pausedMs: 0, pauseAt: null }); if (!draft.date) draft.date = today(); changed(); rerender(); return; }
    if (ph === 'run') { track('workout_pause'); draft.phase = 'pause'; draft.pauseAt = Date.now(); changed(); rerender(); return; }
    save();
  }
});
function goBack(b) {
  if (draft.live) return show('list');               // trening w toku zostaje zapamiętany
  if (draft.dirty && b && b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = tr('Porzucić zmiany? Kliknij jeszcze raz'); setTimeout(() => { b.dataset.sure = ''; b.textContent = tr('← Lista'); }, 4000); return; }
  if (b) { b.dataset.sure = ''; b.textContent = tr('← Lista'); }
  draft = null; persistDraft(); show('list');
}
async function save() {
  const d = draft; if (!d.date) { $('msg').textContent = tr('Wybierz datę.'); return; }
  const exercises = d.exercises.map(e => ({ name: e.name.trim(), ...(e.type && e.type !== 'w' ? { type: e.type } : {}), ...(e.note && e.note.trim() ? { note: e.note.trim().slice(0, 200) } : {}), sets: e.sets.filter(x => !(d.mode === 'circuit' && x.auto && !x.done)).map(s => { const o = { w: num(s.w) ?? 0, r: Math.round(num(s.r) ?? 0) }; if (s.t) o.t = s.t; return o; }).filter(s => s.r > 0) })).filter(e => e.name && e.sets.length);
  const dropped = d.exercises.some(e => e.sets.some(s => num(s.w) != null && !(num(s.r) > 0)));
  const btn = $('save');
  if (dropped && btn.dataset.sure !== '1') { btn.dataset.sure = '1'; $('msg').textContent = tr('Część serii nie ma powtórzeń — nie zostaną zapisane. Kliknij jeszcze raz, żeby zapisać.'); return; }
  btn.dataset.sure = '';
  const end = d.live && !d.endManual ? hm(d.pauseAt ? new Date(d.pauseAt) : new Date()) : d.end;
  const s = { id: d.id, date: d.date, title: d.title.trim(), start: d.start || '', end: end || '', created: d.created, updated: Date.now(), exercises };
  if (d.mode === 'circuit') { s.mode = 'circuit'; s.cfg = { restRound: d.cfg.restRound, wDir: d.cfg.wDir, wPct: d.cfg.wPct, rDir: d.cfg.rDir, rPct: d.cfg.rPct }; }
  const pz = Math.round((d.pausedMs || 0) / 60000); if (d.live && pz > 0) s.pause = pz; else if (!d.live && d.pause) s.pause = d.pause;
  btn.disabled = true; $('msg').textContent = '';
  try { await Store.save(s);
    if (d.live) track('workout_finish', { mode: d.mode || 'classic', exercises: exercises.length, sets: exercises.reduce((a, e) => a + e.sets.length, 0), minutes: durMin(s) ?? 0 }); else track(d.isNew ? 'workout_add_past' : 'workout_edit');
    draft = null; persistDraft(); show('list'); }
  catch (e) { $('msg').textContent = tr('Nie udało się zapisać: ') + (e.message || tr('błąd')); }
  btn.disabled = false;
}
function tick() {
  wake(!!(draft && draft.live && phase(draft) === 'run'));
  if (draft && draft.rest) restTick();
  if (!draft || !draft.live) return;
  const t = phase(draft) === 'ready' ? '–:––' : clock(elapsed(draft));
  if (view === 'edit') $('timer').textContent = t; else $('resume-time').textContent = t;
}
setInterval(() => { tick(); if (view === 'edit' && draft?.live && Date.now() % 60000 < 1000) renderForgot(); }, 1000);

$('v-list').addEventListener('click', ev => {
  if (ev.target.closest('#go-lib0')) return show('lib');
  if (ev.target.closest('#pe-new0')) return openPlanEd(null, 'list');
  const b = ev.target.closest('button'); if (!b) return;
  if (b.id === 'new') return openNewSheet();
  if (b.dataset.del) return deleteSession(b.dataset.del);
  if (b.id === 'inc-now') return useIncoming(true);
  if (b.id === 'inc-save') return useIncoming(false);
  if (b.id === 'inc-plan') { Store.savePlan(planFrom(incoming, incoming.title || tr('Trening od znajomego'))).then(() => { flash(tr('Dodano do bazy treningów.')); incoming = null; renderList(); track('plan_from_friend'); }); return; }
  if (b.id === 'inc-no') { incoming = null; return renderList(); }
  if (b.id === 'pastebtn') { $('pastebox').hidden = !$('pastebox').hidden; if (!$('pastebox').hidden) $('pastein').focus(); return; }
  if (b.id === 'zipbtn') { $('zipin').click(); return; }
  if (b.id === 'pastego') { if (!receive($('pastein').value)) $('pastemsg').textContent = tr('Nie znalazłem treningu — wklej całą wiadomość.'); return; }
  if (b.id === 'resume') return show('edit');
  if (b.id === 'addpast') { if (draft?.live) return show('edit'); return openPast(); }
  if (b.dataset.id) { if (draft?.live) { $('sum').textContent = tr('Najpierw zakończ trening w toku.'); return; } const s = sessions.find(x => x.id === b.dataset.id); if (s) openSession(s); }
});
$('tab-list').onclick = () => show(draft ? 'edit' : 'list');
$('tab-stats').onclick = () => show('stats');
$('tab-set').onclick = () => show('set');

/* ---------- statystyki ---------- */
const mon = d => { const x = new Date(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); x.setHours(0, 0, 0, 0); return x; };
function series(name) {
  const k = key(name), rows = [];
  [...sorted()].reverse().forEach(s => { const e = (s.exercises || []).find(e => key(e.name) === k); if (e && e.sets.length) rows.push({ date: s.date, sets: e.sets }); });
  const type = lastType(name) || 'w';
  const bw = type !== 'w' || rows.every(r => r.sets.every(x => !x.w));
  return { bw, type, pts: rows.map(r => { let best = r.sets[0], bv = -1; for (const x of r.sets) { const v = bw ? x.r + (x.w || 0) / 1000 : e1(x.w || 0, x.r); if (v > bv) { bv = v; best = x; } } return { date: r.date, v: bv, best }; }) };
}
function assess(sr) {
  const P = sr.pts, last = P[P.length - 1];
  const from = pd(last.date); from.setDate(from.getDate() - 56);
  const W = P.filter(p => pd(p.date) >= from);
  const total = P.length > 1 && P[0].v ? (last.v - P[0].v) / P[0].v * 100 : 0;
  if (W.length < 3) return { tag: tr('Za mało danych'), c: 'eq', lvl: -1, total, rate: null };
  const xs = W.map(p => (pd(p.date) - pd(W[0].date)) / 864e5), ys = W.map(p => p.v);
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  let sxy = 0, sxx = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; });
  const rate = sxx && my ? sxy / sxx * 7 / my * 100 : 0;
  if (rate >= 0.5) return { tag: tr('Dobry progres'), c: 'up', lvl: 3, total, rate };
  if (rate >= 0.15) return { tag: tr('Powolny progres'), c: 'up', lvl: 2, total, rate };
  if (rate > -0.3) return { tag: tr('Stagnacja'), c: 'eq', lvl: 1, total, rate };
  return { tag: tr('Spadek'), c: 'down', lvl: 0, total, rate };
}
function renderStats() {
  const L = sorted(), n = L.length, now = pd(today()), T = today();
  const ago = s => (now - pd(s.date)) / 864e5;
  const month = L.filter(s => String(s.date).slice(0, 7) === T.slice(0, 7)).length;
  const w0 = mon(now);
  const wk = Array.from({ length: 12 }, (_, i) => { const st = new Date(w0); st.setDate(st.getDate() - 7 * (11 - i)); return { st, c: 0 }; });
  L.forEach(s => { const i = 11 - Math.round((w0 - mon(pd(s.date))) / (7 * 864e5)); if (i >= 0 && i < 12) wk[i].c++; });
  const avg = wk.slice(3, 11).reduce((a, w) => a + w.c, 0) / 8;
  const ws = new Set(L.map(s => +mon(pd(s.date)))); const t = new Date(w0); if (!ws.has(+t)) t.setDate(t.getDate() - 7); let streak = 0; while (ws.has(+t)) { streak++; t.setDate(t.getDate() - 7); }
  const durs = L.map(durMin).filter(m => m != null && m > 0 && m < 600);
  const recent = durs.slice(0, 10);
  const avgDur = recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : null;
  const totalH = durs.reduce((a, b) => a + b, 0) / 60;
  $('tiles').innerHTML = [
    ['hi', n, tr('treningów łącznie')], ['', month, tr('w tym miesiącu')], ['', fN(avg.toFixed(1)), tr('średnio na tydzień (8 tyg.)')],
    ['', streak, pl(streak, 'tydzień', 'tygodnie', 'tygodni') + tr(' z rzędu z treningiem')],
    ['', avgDur != null ? fDur(avgDur) : '—', tr('średni czas treningu')], ['', fN(totalH.toFixed(1)) + ' h', tr('łącznie na siłowni')]
  ].map(([c, v, l]) => `<div class="tile ${c}"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
  const mx = Math.max(1, ...wk.map(w => w.c));
  $('weeks').innerHTML = wk.map(w => `<div class="wk${w.c ? '' : ' zero'}" style="height:${w.c ? Math.max(14, w.c / mx * 100) : 2}%">${w.c || ''}</div>`).join('');
  $('wkl').innerHTML = wk.map(w => `<span>${w.st.getDate()}.${w.st.getMonth() + 1}</span>`).join('');
  const tc = {}; L.forEach(s => { if (s.title) { const k = s.title.trim(); tc[k] = (tc[k] || 0) + 1; } });
  const tl = Object.entries(tc).sort((a, b) => b[1] - a[1]).slice(0, 6);
  $('titles').textContent = tl.length ? tr('Najczęściej: ') + tl.map(([k, v]) => `${k} ${v}×`).join(' · ') : '';

  const names = [...new Map(L.flatMap(s => (s.exercises || []).map(e => [key(e.name), e.name]))).values()];
  const items = names.map(nm => { const sr = series(nm); return { nm, sr, a: assess(sr) }; }).filter(x => x.sr.pts.length).sort((a, b) => b.sr.pts.length - a.sr.pts.length);
  const rated = items.filter(x => x.a.lvl >= 0);
  let ov;
  if (!n) ov = { c: '', h: tr('Brak danych'), p: tr('Zapisz pierwszy trening, a tu pojawią się statystyki.') };
  else if (!rated.length) ov = { c: '', h: tr('Jeszcze za wcześnie na ocenę'), p: tr('Potrzebuję co najmniej 3 treningów z tym samym ćwiczeniem w ciągu 8 tygodni, żeby ocenić progres.') };
  else {
    const g = rated.filter(x => x.a.lvl >= 2).length, sh = g / rated.length;
    ov = sh >= 0.6 ? { c: 'good', h: tr('Twój progres jest dobry') } : sh >= 0.3 ? { c: 'mid', h: tr('Progres jest mieszany') } : { c: 'bad', h: tr('Za mało progresu') };
    ov.p = tr('Do przodu idzie {0} z {1}.', g, rated.length + ' ' + pl(rated.length, 'ocenianego ćwiczenia', 'ocenianych ćwiczeń', 'ocenianych ćwiczeń'))
      + (avg < 2 ? tr(' Trenujesz średnio {0}× w tygodniu — 2–4 treningi tygodniowo zwykle dają szybszy progres.', fN(avg.toFixed(1))) : '')
      + (sh < 0.6 ? tr(' Przy stagnacji pomaga dokładanie powtórzeń przy tym samym ciężarze, a potem mały skok ciężaru (np. +2,5 kg).') : '');
  }
  $('overall').innerHTML = `<div class="verdict ${ov.c}"><h3>${esc(ov.h)}</h3><p>${esc(ov.p)}</p></div>`;
  if (sel && !items.some(x => key(x.nm) === key(sel))) sel = null;
  if (!sel && items.length) sel = items[0].nm;
  $('progs').innerHTML = items.map(x => {
    const a = x.a, P = x.sr.pts, lp = P[P.length - 1];
    const bits = [`${tr('ostatnio')} ${setTxt(lp.best, x.sr.type)} (${fmt(lp.date)})`];
    if (!x.sr.bw) bits.push(`${tr('szac. max')} ${fN(lp.v.toFixed(1))} kg`);
    if (P.length > 1) bits.push(`${tr('od początku')} ${a.total >= 0 ? '+' : ''}${fN(a.total.toFixed(1))}%`);
    if (a.rate != null) bits.push(`${tr('tempo')} ${a.rate >= 0 ? '+' : ''}${fN(a.rate.toFixed(2))}%/${tr('tydz.')}`);
    bits.push(`${P.length} ${pl(P.length, 'trening', 'treningi', 'treningów')}`);
    return `<button class="prog" data-ex="${esc(x.nm)}" aria-pressed="${key(x.nm) === key(sel)}"><h3>${esc(x.nm)}</h3><span class="tag ${a.c}">${esc(a.tag)}</span><p>${esc(bits.join(' · '))}</p></button>`;
  }).join('');
  renderPrsParts();
  $('chartbox').innerHTML = sel ? `<div class="chartc"><h3 id="ctitle"></h3><p class="last" id="csub"></p><svg id="chart" role="img" aria-label="${tr('Wykres progresu')}"></svg></div>` : '';
  if (sel) { ro?.disconnect(); ro = new ResizeObserver(() => drawChart()); ro.observe($('chart')); }
}
function drawChart() {
  const svg = $('chart'); if (!svg || !sel) return;
  const sr = series(sel), P = sr.pts; if (!P.length) return;
  $('ctitle').textContent = sel;
  $('csub').textContent = sr.type === 't' ? tr('Najdłuższy czas w serii (s)') : sr.bw ? tr('Najwięcej powtórzeń w serii') : tr('Szacowany ciężar maksymalny z najlepszej serii (kg)');
  const W = svg.clientWidth || 600, H = 220, l = 44, r = 16, tp = 16, bt = 26;
  const t0 = +pd(P[0].date), t1 = +pd(P[P.length - 1].date), span = t1 - t0;
  let lo = Math.min(...P.map(p => p.v)), hi = Math.max(...P.map(p => p.v)); if (hi - lo < 1) { lo -= 1; hi += 1; } const padv = (hi - lo) * .12; lo -= padv; hi += padv;
  const X = t => l + (span ? (t - t0) / span : .5) * (W - l - r), Y = v => tp + (1 - (v - lo) / (hi - lo)) * (H - tp - bt);
  const pts = P.map(p => [X(+pd(p.date)), Y(p.v)]);
  const grid = [0, .5, 1].map(f => { const v = lo + (hi - lo) * f, y = Y(v); return `<line x1="${l}" x2="${W - r}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${l - 6}" y="${y + 4}" text-anchor="end" font-size="12" fill="var(--mut)">${fN(Math.round(v))}</text>`; }).join('');
  const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const dots = pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 5 : 3.5}" fill="${i === pts.length - 1 ? 'var(--red)' : 'var(--blue)'}"><title>${esc(fmt(P[i].date))}: ${esc(setTxt(P[i].best, sr.type))}</title></circle>`).join('');
  const xl = `<text x="${l}" y="${H - 6}" font-size="12" fill="var(--mut)">${esc(fmt(P[0].date))}</text>` + (P.length > 1 ? `<text x="${W - r}" y="${H - 6}" text-anchor="end" font-size="12" fill="var(--mut)">${esc(fmt(P[P.length - 1].date))}</text>` : '');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = grid + `<path d="${path}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round"/>` + dots + xl;
}
$('v-stats').addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.ex != null) { sel = b.dataset.ex; renderStats(); $('chartbox').scrollIntoView({ block: 'nearest' }); return; }
  if (b.id === 'zipbackup') { exportZip(sorted(), 'backup'); return; }
  if (b.id === 'zipload') { $('zipin').click(); return; }
  if (b.id === 'copy') {
    const txt = JSON.stringify(sorted());
    try { await navigator.clipboard.writeText(txt); $('bkmsg').textContent = tr('Skopiowano. Wklej np. do notatki.'); }
    catch { $('imp').value = txt; $('imp').select(); $('bkmsg').textContent = tr('Zaznaczyłem tekst w polu — skopiuj go ręcznie.'); }
  }
  if (b.id === 'doimp') {
    try { const arr = JSON.parse($('imp').value); if (!Array.isArray(arr)) throw 0; const k = await Store.importMany(arr); $('bkmsg').textContent = `${tr('Wczytano')} ${k} ${pl(k, 'trening', 'treningi', 'treningów')}.`; $('imp').value = ''; }
    catch { $('bkmsg').textContent = tr('To nie wygląda na kopię z tej aplikacji.'); }
  }
});



/* ---------- ustawienia, przerwy, tryb obwodowy ---------- */
const SET_KEY = 'gymlog.settings.v1';
const DEF_PREFS = { restSet: 90, restRound: 180, wDir: 1, wPct: 20, rDir: -1, rPct: 15, mode: 'classic' };
let prefs = { ...DEF_PREFS };
try { prefs = { ...DEF_PREFS, ...JSON.parse(localStorage.getItem(SET_KEY) || '{}') }; } catch {}
const savePrefs = () => { try { localStorage.setItem(SET_KEY, JSON.stringify(prefs)); } catch {} };
const mmss = sec => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + pad(sec % 60); };
const round05 = x => Math.round(x * 2) / 2;
const roundsCount = () => Math.max(0, ...draft.exercises.map(e => e.sets.length));
function lastNote(name) { const k = key(name); if (!k) return ''; for (const s of sorted()) { if (!before(s, draft)) continue; const e = (s.exercises || []).find(e => key(e.name) === k); if (e && e.note) return e.note; } return ''; }
function curPos() {
  const ex = draft.exercises; if (!ex.length) return null;
  const R = roundsCount();
  for (let j = 0; j < R; j++) for (let i = 0; i < ex.length; i++) if (!ex[i].sets[j]?.done) return { i, j };
  return null;
}
function setMode(m) {
  draft.mode = m; prefs.mode = m; savePrefs();
  if (m === 'circuit') { const R = Math.max(1, roundsCount()); draft.exercises.forEach(e => { while (e.sets.length < R) e.sets.push({ w: '', r: '' }); }); }
  changed(); if (view === 'edit') rerender();
}
const selBox = (k, opts) => `<select data-cfg="${k}" aria-label="${k}">${opts.map(([v, l]) => `<option value="${v}"${+draft.cfg[k] === +v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const restOpts = [30, 45, 60, 75, 90, 120, 150, 180, 240, 300].map(v => [v, mmss(v)]);
const dirOpts = () => [[1, tr('zwiększ')], [-1, tr('zmniejsz')], [0, tr('bez zmian')]];
const pctOpts = [5, 10, 15, 20, 25, 30, 40, 50].map(v => [v, v + '%']);
function renderMode() {
  const m = draft.mode || 'classic', c = draft.cfg || (draft.cfg = { ...prefs });
  for (const k in DEF_PREFS) if (c[k] == null) c[k] = DEF_PREFS[k];
  const pct = (d, p) => +d ? (+d > 0 ? '+' : '−') + p + '%' : tr('bez zmian');
  const info = m === 'circuit'
    ? `<b>${tr('Obwód')}</b> · ${tr('przerwa po rundzie')} ${mmss(c.restRound)} · ${tr('kolejna runda: ciężar {0}, powt. {1}', pct(c.wDir, c.wPct), pct(c.rDir, c.rPct))}`
    : `<b>${tr('Klasyczny')}</b> · ${tr('przerwa po serii')} ${mmss(c.restSet)}`;
  setHTML('modeinfo', `<div class="modeinfo"><span>${info}</span><button class="link" id="go-set">${tr('Ustawienia ›')}</button></div>`);
}
/* ---------- zakładka Ustawienia ---------- */
const prefSel = (k, opts, val) => `<select data-pref="${k}" aria-label="${k}">${opts.map(([v, l]) => `<option value="${v}"${+val === +v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
function renderSettings() {
  const P = prefs, m = P.mode === 'circuit' ? 'circuit' : 'classic';
  const live = draft && draft.live && !draft.exercises.some(e => e.sets.some(x => x.done));
  setHTML('setbox', `<div class="sgrp"><h3>${tr('Rodzaj treningu')}</h3><p class="last">${tr('Tak zacznie się każdy nowy trening.')}</p>
<div class="mbig"><button data-pmode="classic" aria-pressed="${m === 'classic'}">${tr('Klasyczny')}<small>${tr('Serie jednego ćwiczenia, przerwa po każdej serii.')}</small></button><button data-pmode="circuit" aria-pressed="${m === 'circuit'}">${tr('Obwód')}<small>${tr('Stacja po stacji bez przerw, przerwa po całej rundzie.')}</small></button></div></div>
<div class="sgrp"><h3>${tr('Klasyczny')}</h3><label>${tr('Przerwa po serii')} ${prefSel('restSet', restOpts, P.restSet)}</label></div>
<div class="sgrp"><h3>${tr('Obwód')}</h3>
<label>${tr('Przerwa po rundzie')} ${prefSel('restRound', restOpts, P.restRound)}</label>
<label>${tr('Ciężar w kolejnej rundzie')} <span class="pair">${prefSel('wDir', dirOpts(), P.wDir)}${+P.wDir ? prefSel('wPct', pctOpts, P.wPct) : ''}</span></label>
<label>${tr('Powtórzenia w kolejnej rundzie')} <span class="pair">${prefSel('rDir', dirOpts(), P.rDir)}${+P.rDir ? prefSel('rPct', pctOpts, P.rPct) : ''}</span></label>
<p class="last">${tr('To tylko propozycje — każdą wartość możesz zmienić w trakcie.')}</p></div>
${draft && draft.live ? `<p class="last">${live ? tr('Zmiany obejmą też trening, który masz otwarty.') : tr('Przerwy i propozycje obejmą też trwający trening. Rodzaj treningu zmieni się od następnego.')}</p>` : ''}`);
}
$('v-set').addEventListener('change', ev => {
  const t = ev.target; if (!t.dataset.pref) return;
  const k = t.dataset.pref, v = +t.value; prefs[k] = v; savePrefs();
  if (draft && draft.cfg) { draft.cfg[k] = v; changed(); }
  renderSettings();
});
$('v-set').addEventListener('click', ev => {
  const b = ev.target.closest('[data-pmode]'); if (!b) return;
  const m = b.dataset.pmode; prefs.mode = m; savePrefs();
  if (draft && draft.live && draft.mode !== m && !draft.exercises.some(e => e.sets.some(x => x.done))) setMode(m);
  renderSettings();
});
function renderRunner() {
  const ph = phase(draft), c = draft.mode === 'circuit' && draft.live && ph !== 'ready' ? curPos() : null;
  if (!c) {
    const R = roundsCount(), all = draft.mode === 'circuit' && draft.live && ph !== 'ready' && R > 0 && draft.exercises.every(x => x.sets.length >= R && x.sets.slice(0, R).every(z => z.done));
    setHTML('runner', all ? `<div class="runner rdone"><div class="rtxt"><b>${tr('Runda {0} ukończona', R)}</b><br>${tr('Jedziemy dalej czy kończymy?')}</div><div class="rbtns"><button class="pri" id="rnext">${tr('Kolejna runda ▶')}</button><button class="sec" id="rfin">${tr('Zakończ trening')}</button></div></div>` : '');
    return;
  }
  const e = draft.exercises[c.i], N = draft.exercises.length;
  setHTML('runner', `<div class="runner">${photoUrl(e.name) ? `<button class="rimg" data-photo="${c.i}" aria-label="${tr('Zdjęcie maszyny')}"><img src="${photoUrl(e.name)}" alt=""></button>` : ''}<div class="rtxt"><b>${tr('Runda {0}', c.j + 1)} · ${tr('Stacja {0}/{1}', c.i + 1, N)}</b><br>${esc(e.name || '—')}${e.note ? ` <span class="rn">${esc(e.note)}</span>` : ''}</div><button class="pri" id="next">${tr('Dalej ▶')}</button></div>`);
}
function addRound(j) {
  const c = draft.cfg, f = (dir, pct) => 1 + (+dir) * (+pct) / 100;
  draft.exercises.forEach(e => {
    if (e.sets[j + 1]) return;
    const b = e.sets[j] || {}, w = num(b.w) || 0, r = num(b.r) || 0;
    e.sets.push({ w: w ? String(round05(w * f(c.wDir, c.wPct))) : '', r: r ? String(Math.max(1, Math.round(r * f(c.rDir, c.rPct)))) : '', auto: true });
  });
}
function markDone(i, j) {
  const e = draft.exercises[i], s = e?.sets[j]; if (!s) return;
  if (s.done) { s.done = false; changed(); rerender(); return; }
  if (!(num(s.r) > 0)) {
    const p = lastFor(e.name, draft)?.sets[j];
    if (p && p.r) { s.r = String(p.r); if (s.w === '') s.w = p.w ? String(p.w) : ''; }
    else { flash(tr('Wpisz powtórzenia.')); document.querySelector(`[data-r="${i}.${j}"]`)?.focus(); return; }
  }
  s.done = true; s.auto = false; if (!s.t) s.t = Date.now();
  if (draft.live) prCheck(i, j);
  const running = draft.live && phase(draft) === 'run';
  if (draft.mode === 'circuit') {
    if (draft.exercises.every(x => x.sets[j]?.done)) { track('circuit_round', { round: j + 1, stations: draft.exercises.length }); if (j + 1 >= roundsCount()) { try { navigator.vibrate?.([120, 80, 120]); } catch {} } else if (running) startRest(draft.cfg.restRound, tr('Przerwa po rundzie {0}', j + 1)); }
  } else if (running) startRest(draft.cfg.restSet, tr('Przerwa'));
  changed(); rerender();
  if (draft.mode === 'circuit') { const c = curPos(); if (c) $('ex-' + c.i)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
}
/* minutnik przerwy */
let audioCtx = null;
function beep() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach(t => { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = 880; g.gain.value = 0.25; o.connect(g); g.connect(audioCtx.destination); o.start(audioCtx.currentTime + t); o.stop(audioCtx.currentTime + t + 0.2); });
  } catch {}
}
function startRest(sec, label) {
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume?.(); } catch {}
  draft.rest = { end: Date.now() + sec * 1000, total: sec, label, done: false }; renderRest(); track('rest_timer', { seconds: sec, mode: draft.mode || 'classic' });
}
function adjRest(d) { if (!draft.rest) return; draft.rest.end = Math.max(Date.now(), draft.rest.end + d * 1000); draft.rest.done = false; changed(); restTick(); }
function renderRest() {
  const r = draft && draft.rest;
  $('rest').hidden = !r || view !== 'edit';
  if (r) { $('rest-label').textContent = r.label; restTick(); }
}
function restTick() {
  const r = draft.rest; if (!r) return;
  const left = (r.end - Date.now()) / 1000;
  if (view === 'edit') { $('rest-time').textContent = left > 0 ? mmss(left) : tr('Koniec przerwy!'); $('rest').classList.toggle('over', left <= 0); $('rest-bar').style.width = Math.max(0, Math.min(100, left / r.total * 100)) + '%'; }
  if (left <= 0 && !r.done) {
    r.done = true; beep(); try { navigator.vibrate?.([400, 150, 400, 150, 400]); } catch {}
    persistDraft();
    setTimeout(() => { if (draft && draft.rest === r) { draft.rest = null; persistDraft(); renderRest(); } }, 5000);
  }
}
/* ekran nie gaśnie w trakcie treningu */
let wakeLock = null, wakeBusy = false;
async function wake(on) {
  if (wakeBusy) return;
  try {
    if (on && !wakeLock && navigator.wakeLock && document.visibilityState === 'visible') { wakeBusy = true; wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    else if (!on && wakeLock) { wakeBusy = true; await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; } finally { wakeBusy = false; }
}

/* ---------- udostępnianie treningu (bez kont) ---------- */
const Cap = window.Capacitor;
const native = !!Cap?.isNativePlatform?.();
const plug = n => (native && Cap.registerPlugin) ? Cap.registerPlugin(n) : null;
const SharePl = plug('Share'), ShareIn = plug('ShareIn');
/* ---------- statystyki użycia (Firebase Analytics, tylko za zgodą) ---------- */
// Włącz (true) dopiero po dodaniu android/app/google-services.json z projektu Firebase.
const ANALYTICS_CONFIGURED = true;
// Wersja webowa (iPhone): Firebase JS SDK ładowany dopiero po zgodzie, bez sygnałów reklamowych
const WEB_FB = { apiKey: 'AIzaSyAregbTAQ9Zi-C6ScLwOL_J58QNoYl202I', authDomain: 'gym-diary-6536f.firebaseapp.com', projectId: 'gym-diary-6536f', storageBucket: 'gym-diary-6536f.firebasestorage.app', messagingSenderId: '39795425056', appId: '1:39795425056:web:7a35d3fa699dace4db2145', measurementId: 'G-WXX8EHWWFD' };
function webFA() {
  if (native || location.protocol !== 'https:') return null;
  let p = null, on = false;
  const load = () => p || (p = (async () => {
    const V = 'https://www.gstatic.com/firebasejs/13.5.1/';
    const [A, N] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-analytics.js')]);
    const a = N.initializeAnalytics(A.initializeApp(WEB_FB), { config: { allow_google_signals: false, allow_ad_personalization_signals: false } });
    return { a, N };
  })().catch(e => { p = null; throw e; }));
  return {
    async setEnabled({ enabled }) { on = enabled; if (enabled || p) { const f = await load(); f.N.setAnalyticsCollectionEnabled(f.a, enabled); } },
    async logEvent({ name, params }) { if (!on) return; const f = await load(); f.N.logEvent(f.a, name, { ...params, platform_web: 1 }); },
    async setCurrentScreen({ screenName }) { if (!on) return; const f = await load(); f.N.logEvent(f.a, 'screen_view', { firebase_screen: screenName, screen_name: screenName }); }
  };
}
const FA = ANALYTICS_CONFIGURED ? (plug('FirebaseAnalytics') || webFA()) : null;
let consent = null; try { consent = localStorage.getItem('gymlog.analytics'); } catch {}
function setConsent(v) {
  consent = v ? 'yes' : 'no'; try { localStorage.setItem('gymlog.analytics', consent); } catch {}
  FA?.setEnabled({ enabled: !!v }).catch(() => {});
  if (v) track('analytics_on'); renderConsent(); if ($('anaon')) $('anaon').checked = !!v;
}
function track(name, params) { if (consent === 'yes' && FA) FA.logEvent({ name, params: params || {} }).catch(() => {}); }
function trackScreen(v) { if (consent === 'yes' && FA) FA.setCurrentScreen({ screenName: v }).catch(() => {}); }
function renderConsent() {
  $('consent').innerHTML = (FA && consent == null) ? `<div class="inc"><h3>${tr('Pomożesz ulepszyć aplikację?')}</h3><p>${tr('Czy Gym Diary może wysyłać anonimowe statystyki użycia? Tylko liczby: ile treningów, jak długie, z jakich funkcji korzystasz. Bez nazw ćwiczeń, ciężarów i danych osobowych.')}</p><div class="row"><button class="pri" id="ana-yes">${tr('Tak, zgadzam się')}</button><button class="sec" id="ana-no">${tr('Nie')}</button></div></div>` : '';
  $('privbox').hidden = !FA;
}
if (FA && consent) FA.setEnabled({ enabled: consent === 'yes' }).catch(() => {});
$('consent').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b?.id === 'ana-yes') setConsent(true); if (b?.id === 'ana-no') setConsent(false); });
$('anaon').addEventListener('change', e => setConsent(e.target.checked));

function flash(t, act, fn) {
  const f = $('flash'); f.textContent = t; f.hidden = false;
  if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { f.hidden = true; fn(); }; f.appendChild(b); }
  clearTimeout(flashT); flashT = setTimeout(() => f.hidden = true, act ? 6000 : 3500);
}
async function deleteSession(id) {
  const s = sessions.find(x => x.id === id); if (!s) return; track('workout_delete');
  try { await Store.remove(id); } catch { flash(tr('Nie udało się usunąć.')); return; }
  flash(`${tr('Usunięto trening')}${s.title ? ' „' + s.title + '”' : ''} (${fmt(s.date)}).`, tr('Cofnij'), () => Store.save(s).then(() => flash(tr('Przywrócono.'))));
}
const b64e = str => { let s = ''; new TextEncoder().encode(str).forEach(c => s += String.fromCharCode(c)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64d = str => { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; const s = atob(str); return new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0))); };
const packSession = s => 'DT1:' + b64e(JSON.stringify({ t: s.title || '', d: s.date, s: s.start || '', e: s.end || '', x: (s.exercises || []).map(e => e.type && e.type !== 'w' ? [e.name, e.sets.map(x => [x.w || 0, x.r]), e.type] : [e.name, e.sets.map(x => [x.w || 0, x.r])]) }));
function unpack(text) {
  const m = String(text || '').match(/DT1:([A-Za-z0-9_-]{8,})/); if (!m) return null;
  try {
    const o = JSON.parse(b64d(m[1])); if (!o || !Array.isArray(o.x)) return null;
    const tm = v => /^\d{2}:\d{2}$/.test(v) ? v : '';
    const ex = o.x.map(a => ({ name: String(a?.[0] || '').trim().slice(0, 80), ...(TYPES.includes(a?.[2]) && a[2] !== 'w' ? { type: a[2] } : {}), sets: (Array.isArray(a?.[1]) ? a[1] : []).map(p => ({ w: Math.max(0, +p?.[0] || 0), r: Math.round(+p?.[1] || 0) })).filter(x => x.r > 0 && x.r < 100000).slice(0, 30) })).filter(e => e.name && e.sets.length).slice(0, 40);
    if (!ex.length) return null;
    return { title: String(o.t || '').trim().slice(0, 60), date: /^\d{4}-\d{2}-\d{2}$/.test(o.d) ? o.d : today(), start: tm(o.s), end: tm(o.e), exercises: ex };
  } catch { return null; }
}
function shareText(s) {
  const head = `${tr('Trening: ')}${s.title || tr('bez tytułu')} — ${pd(s.date).toLocaleDateString(I18N.loc(), { day: 'numeric', month: 'long', year: 'numeric' })}${s.start ? `, ${s.start}${s.end ? '–' + s.end : ''}` : ''}`;
  return [head, ...(s.exercises || []).map((e, i) => `${i + 1}. ${e.name}: ${e.sets.map(x => setTxt(x, e.type)).join(', ')}`), '',
    tr('Masz aplikację Gym Diary? Przytrzymaj tę wiadomość → Udostępnij → Gym Diary (albo skopiuj ją i w aplikacji wybierz „Wklej trening od znajomego”).'),
    packSession(s)].join('\n');
}
async function shareSession(s) {
  const text = shareText(s); track('share_sent');
  try {
    if (SharePl) { await SharePl.share({ title: tr('Trening: ') + (s.title || ''), text, dialogTitle: tr('Udostępnij trening') }); return; }
    if (navigator.share) { await navigator.share({ text }); return; }
  } catch (e) { if (e?.name === 'AbortError' || /cancel/i.test(e?.message || e?.errorMessage || '')) return; }
  try { await navigator.clipboard.writeText(text); flash(tr('Skopiowano — wklej znajomemu w wiadomości.')); }
  catch { flash(tr('Nie udało się udostępnić.')); }
}
function receive(text) {
  const s = unpack(text); if (!s) { flash(tr('Nie znalazłem treningu w tym tekście.')); return false; }
  incoming = s; $('pastebox').hidden = true; $('pastein').value = '';
  if (view !== 'list') show('list'); else renderList();
  window.scrollTo(0, 0); return true;
}
function renderIncoming() {
  const s = incoming; if (!s) { $('incoming').innerHTML = ''; return; }
  const live = draft && draft.live;
  $('incoming').innerHTML = `<div class="inc"><h3>${tr('Otrzymany trening')}${s.title ? ': ' + esc(s.title) : ''}</h3><p class="last">${esc(fmt(s.date))}${s.start ? ' · ' + esc(s.start) + (s.end ? '–' + esc(s.end) : '') : ''} · ${s.exercises.length} ${tr('ćw.')}</p><ol>${s.exercises.map(e => `<li><b>${esc(e.name)}</b>: ${esc(e.sets.map(x => setTxt(x, e.type)).join(', '))}</li>`).join('')}</ol>
<div class="row"><button class="pri" id="inc-now">${live ? tr('+ Dodaj do treningu w toku') : tr('▶ Zrób ten trening teraz')}</button><button class="sec" id="inc-save">${tr('Zapisz w historii')}</button><button class="sec" id="inc-plan">${tr('Dodaj do bazy')}</button><button class="ghost" id="inc-no">${tr('Odrzuć')}</button></div>
<p class="last">${tr('„Zrób teraz” wpisze te ćwiczenia z ciężarami do edycji. „Zapisz w historii” doda trening z jego datą do Twojej listy i statystyk.')}</p></div>`;
}
function useIncoming(now) {
  const s = incoming; if (!s) return; track('share_received', { action: now ? 'do_now' : 'save' });
  if (now) {
    const ex = s.exercises.map(e => ({ name: e.name, note: e.note || '', type: e.type || 'w', typeSet: true, sets: e.sets.map(x => ({ w: x.w ? String(x.w) : '', r: String(x.r), auto: true })) }));
    if (!(draft && draft.live)) { startLive(); draft.title = s.title; if (s.mode === 'circuit') { draft.mode = 'circuit'; draft.cfg = { ...draft.cfg, ...(s.cfg || {}) }; } }
    draft.exercises = draft.exercises.filter(e => e.name.trim() || e.sets.some(x => x.w || x.r)).concat(ex);
    incoming = null; changed(); show('edit');
  } else {
    Store.save({ ...s, id: uid(), created: Date.now(), updated: Date.now(), shared: true })
      .then(() => { incoming = null; renderList(); flash(tr('Dodano trening do historii.')); })
      .catch(() => flash(tr('Nie udało się zapisać.')));
  }
}
async function takeShared() { try { const r = await ShareIn.take(); if (r?.file) importZip(r.file, true); else if (r?.text) receive(r.text); } catch {} }
if (ShareIn) { try { ShareIn.addListener('shared', takeShared); } catch {} takeShared(); }


/* ---------- zdjęcia maszyn (IndexedDB, klucz = nazwa ćwiczenia) ---------- */
const PH = { db: null, urls: new Map(), name: '' };
function idb() {
  return PH.db || (PH.db = new Promise((res, rej) => { const r = indexedDB.open('gymdiary-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
}
async function phTx(mode, fn) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('photos', mode); const out = fn(tx.objectStore('photos')); tx.oncomplete = () => res(out?.result ?? out); tx.onerror = () => rej(tx.error); }); }
async function phAll() { const db = await idb(); return new Promise((res, rej) => { const out = []; const rq = db.transaction('photos').objectStore('photos').openCursor(); rq.onsuccess = () => { const c = rq.result; if (c) { out.push([c.key, c.value]); c.continue(); } else res(out); }; rq.onerror = () => rej(rq.error); }); }
function setUrl(k, blob) { const o = PH.urls.get(k); if (o) URL.revokeObjectURL(o); PH.urls.set(k, URL.createObjectURL(blob)); }
async function phPut(k, blob) { await phTx('readwrite', st => st.put(blob, k)); setUrl(k, blob); }
async function phDel(k) { await phTx('readwrite', st => st.delete(k)); const o = PH.urls.get(k); if (o) URL.revokeObjectURL(o); PH.urls.delete(k); }
const photoUrl = name => PH.urls.get(key(name)) || '';
async function phLoad() { try { for (const [k, b] of await phAll()) setUrl(k, b); if (view === 'edit') rerender(); } catch {} }
function loadImg(blob) { return new Promise((res, rej) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = rej; im.src = u; }); }
async function shrink(file) {
  let img = null; try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { img = await loadImg(file); }
  const w = img.width, h = img.height, k = Math.min(1, 1000 / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.78));
}
function openPhoto(name) {
  PH.name = name; const u = photoUrl(name);
  $('sheet-title').textContent = name;
  $('sheet-body').innerHTML = (u ? `<img class="big" src="${u}" alt="${esc(name)}">` : `<p class="last">${tr('Brak zdjęcia. Zrób zdjęcie maszyny, żeby łatwiej ją rozpoznać następnym razem.')}</p>`)
    + `<div class="row"><button class="pri" id="ph-cam-btn">${tr('Zrób zdjęcie')}</button><button class="sec" id="ph-gal-btn">${tr('Z galerii')}</button>${u ? `<button class="ghost" id="ph-del">${tr('Usuń zdjęcie')}</button>` : ''}</div>`;
  $('sheet').hidden = false;
}
const closeSheet = () => { $('sheet').hidden = true; $('sheet-body').innerHTML = ''; };
async function photoChosen(input) {
  const f = input.files && input.files[0]; input.value = ''; if (!f || !PH.name) return;
  try { const b = await shrink(f); await phPut(key(PH.name), b); track('photo_add'); closeSheet(); if (view === 'edit') rerender(); else if (view === 'lib') renderLib(); flash(tr('Zapisano zdjęcie.')); }
  catch { flash(tr('Nie udało się wczytać zdjęcia.')); }
}
$('ph-cam').addEventListener('change', e => photoChosen(e.target));
$('ph-gal').addEventListener('change', e => photoChosen(e.target));
$('sheet').addEventListener('click', async ev => {
  if (ev.target.id === 'sheet') return closeSheet();
  const b = ev.target.closest('button'); if (!b) return;
  if (b.id === 'sheet-close') return closeSheet();
  if (b.id === 'ph-cam-btn') return $('ph-cam').click();
  if (b.id === 'ph-gal-btn') return $('ph-gal').click();
  if (b.id === 'ph-del') { await phDel(key(PH.name)); closeSheet(); if (view === 'edit') rerender(); return; }
  if (b.id === 'nw-empty') { closeSheet(); return startLive(); }
  if (b.dataset.plan) { const pl = Store.listPlans().find(x => x.id === b.dataset.plan); if (pl) startFrom(pl, 'plan'); return; }
  if (b.dataset.from) { const sv = sessions.find(x => x.id === b.dataset.from); if (sv) startFrom(sv, 'recent'); return; }
  if (b.id === 'plan-edit') { planEdit = !planEdit; return renderNewSheet(); }
  if (b.id === 'pe-new2') return openPlanEd(null, 'list');
  if (b.dataset.peopen2) { const p = Store.listPlans().find(x => x.id === b.dataset.peopen2); if (p) return openPlanEd(p, 'list'); }
  if (b.dataset.planDel) { await Store.removePlan(b.dataset.planDel); track('plan_delete'); return renderNewSheet(); }
  if (b.id === 'sp-save') return savePlanFromSheet();
  if (b.id === 'sh-text') { closeSheet(); return shareSession(SHEET_S); }
  if (b.id === 'sh-zip') { closeSheet(); return exportZip([SHEET_S], 'workout'); }
});

/* ---------- pliki ZIP: trening ze zdjęciami / pełna kopia ---------- */
let SHEET_S = null;
function openShareSheet(s) {
  SHEET_S = s;
  const n = (s.exercises || []).filter(e => photoUrl(e.name)).length;
  $('sheet-title').textContent = tr('Udostępnij trening');
  $('sheet-body').innerHTML = `<div class="opts"><button class="sec" id="sh-text"><b>${tr('Jako wiadomość')}</b><span>${tr('Tekst do WhatsAppa, SMS-a, Messengera. Bez zdjęć.')}</span></button><button class="sec" id="sh-zip"><b>${tr('Jako plik ZIP ze zdjęciami')}</b><span>${tr('Do maila lub komunikatora. Zdjęcia maszyn: {0}.', n)}</span></button></div>`;
  $('sheet').hidden = false;
}
const slug = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
async function exportZip(list, kind) {
  if (!window.JSZip) { flash(tr('Nie udało się przygotować pliku.')); return; }
  flash(tr('Przygotowuję plik…'));
  try {
    const plans = kind === 'backup' ? Store.listPlans() : [];
    const exlib = kind === 'backup' ? Store.listExercises() : [];
    const zip = new JSZip(), photos = {}, names = new Set([...list, ...plans].flatMap(s => (s.exercises || []).map(e => key(e.name))).concat(exlib.map(x => x.k)));
    let n = 0;
    for (const [k, b] of await phAll()) { if (!names.has(k)) continue; const f = `photos/${++n}.jpg`; zip.file(f, b); photos[k] = f; }
    zip.file('gymdiary.json', JSON.stringify({ format: 'gymdiary', version: 1, kind, exported: new Date().toISOString(), workouts: list, ...(plans.length ? { plans } : {}), ...(exlib.length ? { exercises: exlib } : {}), photos }, null, 1));
    const b64 = await zip.generateAsync({ type: 'base64', compression: 'STORE' });
    const s0 = list[0];
    const fname = kind === 'workout' ? `Gym-Diary-${slug(s0.title || tr('Trening')) || 'trening'}-${s0.date}.zip` : `Gym-Diary-${slug(tr('kopia'))}-${today()}.zip`;
    await shareFile(b64, fname, kind === 'workout' ? tr('Udostępnij trening') : tr('Kopia zapasowa'));
    track(kind === 'workout' ? 'share_zip' : 'backup_zip', { photos: n });
  } catch (e) { if (!(e?.name === 'AbortError' || /cancel/i.test(e?.message || ''))) flash(tr('Nie udało się przygotować pliku.')); }
}
async function shareFile(b64, fname, title) {
  const FS = plug('Filesystem');
  if (FS && SharePl) {
    const r = await FS.writeFile({ path: fname, data: b64, directory: 'CACHE' });
    try { await SharePl.share({ title, files: [r.uri], dialogTitle: title }); } catch (e) { if (!/cancel/i.test(e?.message || e?.errorMessage || '')) throw e; }
    return;
  }
  try {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const f = new File([u], fname, { type: 'application/zip' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title }); } catch (e) { if (e?.name !== 'AbortError') throw e; } return; }
  } catch (e) { if (e?.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = 'data:application/zip;base64,' + b64; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
}
function cleanSession(o, keepId) {
  if (!o || !/^\d{4}-\d{2}-\d{2}$/.test(o.date) || !Array.isArray(o.exercises)) return null;
  const tm = v => /^\d{2}:\d{2}$/.test(v) ? v : '';
  const ex = o.exercises.map(e => ({ name: String(e?.name || '').trim().slice(0, 80), ...(TYPES.includes(e?.type) && e.type !== 'w' ? { type: e.type } : {}), ...(e?.note ? { note: String(e.note).slice(0, 200) } : {}), sets: (Array.isArray(e?.sets) ? e.sets : []).map(x => ({ w: Math.max(0, +x?.w || 0), r: Math.round(+x?.r || 0), ...(+x?.t ? { t: +x.t } : {}) })).filter(x => x.r > 0 && x.r < 100000).slice(0, 40) })).filter(e => e.name && e.sets.length).slice(0, 60);
  const s = { id: keepId && typeof o.id === 'string' ? o.id.slice(0, 40) : uid(), date: o.date, title: String(o.title || '').slice(0, 60), start: tm(o.start), end: tm(o.end), created: +o.created || Date.now(), updated: Date.now(), exercises: ex };
  if (o.mode === 'circuit') { s.mode = 'circuit'; if (o.cfg && typeof o.cfg === 'object') s.cfg = { restRound: +o.cfg.restRound || 180, wDir: +o.cfg.wDir || 0, wPct: +o.cfg.wPct || 0, rDir: +o.cfg.rDir || 0, rPct: +o.cfg.rPct || 0 }; }
  if (+o.pause > 0) s.pause = Math.round(+o.pause);
  return s;
}
async function importZip(data, isB64) {
  try {
    if (!window.JSZip) throw 0;
    const zip = await JSZip.loadAsync(data, isB64 ? { base64: true } : {});
    const mf = zip.file('gymdiary.json'); if (!mf) throw 0;
    const m = JSON.parse(await mf.async('string'));
    if (m.format !== 'gymdiary' || !Array.isArray(m.workouts)) throw 0;
    const backup = m.kind === 'backup';
    let pc = 0;
    for (const [k, f] of Object.entries(m.photos || {})) {
      const zf = zip.file(String(f)); if (!zf || typeof k !== 'string') continue;
      if (!backup && PH.urls.has(k)) continue;           // nie nadpisuj własnych zdjęć zdjęciami znajomego
      const blob = await zf.async('blob');
      if (blob.size > 5e6) continue;
      await phPut(k.slice(0, 80), new Blob([blob], { type: 'image/jpeg' })); pc++;
    }
    if (!backup && m.workouts.length === 1) {
      const s = cleanSession(m.workouts[0], false); if (!s) throw 0;
      incoming = { title: s.title, date: s.date, start: s.start, end: s.end, exercises: s.exercises, ...(s.mode ? { mode: s.mode, cfg: s.cfg } : {}) };
      if (view !== 'list') show('list'); else renderList();
      window.scrollTo(0, 0); flash(tr('Wczytano trening ze zdjęciami: {0}.', pc)); track('import_zip', { kind: 'workout', photos: pc });
    } else {
      const list = m.workouts.map(o => cleanSession(o, true)).filter(Boolean);
      const k = await Store.importMany(list);
      for (const pl of (Array.isArray(m.plans) ? m.plans : []).map(cleanPlan).filter(Boolean)) await Store.savePlan(pl);
      for (const x of (Array.isArray(m.exercises) ? m.exercises : [])) { const nm = String(x?.name || '').trim().slice(0, 80); if (!nm) continue; await Store.saveExercise({ k: key(nm), name: nm, type: TYPES.includes(x.type) ? x.type : 'w', note: String(x.note || '').slice(0, 200), parts: (Array.isArray(x.parts) ? x.parts : []).filter(p => PARTS.some(q => q[0] === p)), hidden: !!x.hidden, created: +x.created || Date.now(), updated: Date.now() }); }
      if (view === 'list') renderList();
      flash(tr('Wczytano treningi: {0}, zdjęcia: {1}.', k, pc)); track('import_zip', { kind: 'backup', photos: pc });
    }
    if (view === 'edit') rerender();
  } catch { flash(tr('To nie jest plik z Gym Diary.')); }
}
$('zipin').addEventListener('change', async e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) importZip(await f.arrayBuffer(), false); });
phLoad();


/* ---------- baza treningów: plany + ostatnie treningi ---------- */
let planEdit = false, PLAN_SRC = null;
function planFrom(s, name) {
  return { id: uid(), name: String(name || s.title || tr('Trening')).trim().slice(0, 60), mode: s.mode === 'circuit' ? 'circuit' : 'classic', ...(s.mode === 'circuit' && s.cfg ? { cfg: s.cfg } : {}),
    exercises: (s.exercises || []).filter(e => (e.name || '').trim()).map(e => ({ name: e.name.trim(), ...(e.type && e.type !== 'w' ? { type: e.type } : {}), ...(e.note ? { note: e.note } : {}), sets: Math.max(1, Math.min(20, Array.isArray(e.sets) ? e.sets.length : (+e.sets || 1))) })),
    created: Date.now(), updated: Date.now() };
}
function recentUnique() {
  const seen = new Set(), out = [];
  for (const s of sorted()) { if (!s.title || !(s.exercises || []).length) continue; const k = key(s.title); if (seen.has(k)) continue; seen.add(k); out.push(s); if (out.length >= 12) break; }
  return out;
}
const modeTxt = m => m === 'circuit' ? ' · ' + tr('Obwód') : '';
function openNewSheet() { planEdit = false; renderNewSheet(); $('sheet').hidden = false; }
function renderNewSheet() {
  const P = Store.listPlans().sort((a, b) => a.name.localeCompare(b.name, I18N.loc()));
  const R = recentUnique().filter(s => !P.some(p => key(p.name) === key(s.title)));
  $('sheet-title').textContent = tr('Nowy trening');
  let h = `<button class="pri big" id="nw-empty" style="width:100%">${tr('+ Pusty trening')}</button>`;
  if (P.length) {
    h += `<h4>${tr('Moje plany')}<button class="ghost" id="plan-edit">${planEdit ? tr('Gotowe') : tr('Edytuj')}</button></h4>`;
    h += P.map(p => planEdit
      ? `<div class="prow"><input data-plan-name="${esc(p.id)}" value="${esc(p.name)}" aria-label="${tr('Nazwa planu')}"><button class="sec" data-peopen2="${esc(p.id)}">${tr('Ćwiczenia')}</button><button class="ghost" data-plan-del="${esc(p.id)}">${tr('Usuń')}</button></div>`
      : `<button class="pitem" data-plan="${esc(p.id)}"><b>${esc(p.name)}</b><span>${p.exercises.length} ${tr('ćw.')}${modeTxt(p.mode)} · ${esc(p.exercises.slice(0, 3).map(e => e.name).join(', '))}${p.exercises.length > 3 ? '…' : ''}</span></button>`).join('');
  }
  if (R.length) {
    h += `<h4>${tr('Ostatnie treningi')}</h4>` + R.map(s => `<button class="pitem" data-from="${esc(s.id)}"><b>${esc(s.title)}</b><span>${esc(fmt(s.date))} · ${s.exercises.length} ${tr('ćw.')}${modeTxt(s.mode)}</span></button>`).join('');
  }
  if (!P.length && !R.length) h += `<p class="last">${tr('Tu pojawią się Twoje treningi z tytułem i zapisane plany. Zapisany trening możesz dodać do bazy przyciskiem „+ Plan”.')}</p>`;
  h += `<button class="ghost" id="pe-new2" style="width:100%;margin-top:6px">${tr('+ Ułóż nowy plan z bazy ćwiczeń')}</button>`;
  $('sheet-body').innerHTML = h;
}
function startFrom(src, kind) {
  closeSheet(); startLive();
  draft.title = src.name ?? src.title ?? '';
  if (src.mode === 'circuit') { draft.mode = 'circuit'; draft.cfg = { ...draft.cfg, ...(src.cfg || {}) }; } else draft.mode = 'classic';
  const circ = draft.mode === 'circuit';
  draft.exercises = (src.exercises || []).map(e => { const n = Array.isArray(e.sets) ? e.sets.length : (+e.sets || 1); return { name: e.name, note: e.note || lastNote(e.name), type: e.type || lastType(e.name) || 'w', typeSet: true, sets: blankSets(circ ? 1 : Math.max(1, n)) }; });
  changed(); show('edit'); track('workout_from_base', { kind });
}
function openSavePlan(s) {
  PLAN_SRC = s;
  $('sheet-title').textContent = tr('Zapisz jako plan');
  $('sheet-body').innerHTML = `<label for="sp-name">${tr('Nazwa planu')}</label><input id="sp-name" value="${esc(s.title || '')}" placeholder="${tr('np. Obwód A')}"><p class="last">${tr('Plan zapamięta ćwiczenia, opisy, liczbę serii i tryb. Ciężary podpowie z ostatniego treningu.')}</p><div class="row"><button class="pri" id="sp-save">${tr('Zapisz plan')}</button></div>`;
  $('sheet').hidden = false; $('sp-name').focus();
}
async function savePlanFromSheet() {
  const name = ($('sp-name').value || '').trim(); if (!name) { $('sp-name').focus(); return; }
  const p = planFrom(PLAN_SRC, name), old = Store.listPlans().find(x => key(x.name) === key(name));
  if (old) { p.id = old.id; p.created = old.created; }
  try { await Store.savePlan(p); closeSheet(); flash(tr('Zapisano plan „{0}”.', name)); track('plan_save', { exercises: p.exercises.length }); }
  catch { flash(tr('Nie udało się zapisać.')); }
}
$('sheet').addEventListener('change', async ev => {
  const t = ev.target; if (!t.dataset.planName) return;
  const p = Store.listPlans().find(x => x.id === t.dataset.planName); const v = t.value.trim();
  if (p && v) { await Store.savePlan({ ...p, name: v.slice(0, 60), updated: Date.now() }); }
});
function cleanPlan(o) {
  if (!o || typeof o.id !== 'string' || !Array.isArray(o.exercises)) return null;
  const ex = o.exercises.map(e => ({ name: String(e?.name || '').trim().slice(0, 80), ...(TYPES.includes(e?.type) && e.type !== 'w' ? { type: e.type } : {}), ...(e?.note ? { note: String(e.note).slice(0, 200) } : {}), sets: Math.max(1, Math.min(20, Math.round(+e?.sets || 1))) })).filter(e => e.name).slice(0, 60);
  if (!ex.length) return null;
  return { id: o.id.slice(0, 40), name: String(o.name || tr('Trening')).slice(0, 60), mode: o.mode === 'circuit' ? 'circuit' : 'classic', ...(o.cfg && typeof o.cfg === 'object' ? { cfg: { restRound: +o.cfg.restRound || 180, wDir: +o.cfg.wDir || 0, wPct: +o.cfg.wPct || 0, rDir: +o.cfg.rDir || 0, rPct: +o.cfg.rPct || 0 } } : {}), exercises: ex, created: +o.created || Date.now(), updated: Date.now() };
}


/* ---------- baza ćwiczeń: wybór kilku naraz z tych, które już robiłeś ---------- */
let PK = { q: '', f: '', sel: new Set() };
function exLibrary(withHidden) {
  const m = new Map();
  for (const s of sorted()) for (const e of (s.exercises || [])) {
    const k = key(e.name); if (!k) continue;
    let x = m.get(k);
    if (!x) { x = { k, name: e.name, type: e.type || 'w', note: e.note || '', date: s.date, sets: e.sets, n: 0, titles: new Set() }; m.set(k, x); }
    if (!x.note && e.note) x.note = e.note;
    x.n++; if (s.title) x.titles.add(s.title.trim());
  }
  for (const p of Store.listPlans()) for (const e of p.exercises) {
    const k = key(e.name); if (!k) continue;
    let x = m.get(k); if (!x) { x = { k, name: e.name, type: e.type || 'w', note: e.note || '', date: '', sets: [], n: 0, titles: new Set() }; m.set(k, x); }
    x.titles.add(p.name);
  }
  for (const y of Store.listExercises()) {
    let x = m.get(y.k); if (!x) { x = { k: y.k, name: y.name, type: 'w', note: '', date: '', sets: [], n: 0, titles: new Set() }; m.set(y.k, x); }
    x.name = y.name || x.name; if (y.type) x.type = y.type; if (y.note) x.note = y.note; x.parts = y.parts || []; x.hidden = !!y.hidden; x.own = true;
  }
  const out = [...m.values()]; out.forEach(x => { x.parts = x.parts || []; });
  return withHidden ? out : out.filter(x => !x.hidden);
}
function openExPicker(target) {
  const lib = exLibrary(), t = target === 'plan' ? 'plan' : 'draft';
  if (!lib.length) return t === 'plan' ? openExEdit(null, 'plan') : addExercise();
  PK = { q: '', f: '', p: '', sel: new Set(), t };
  $('sheet-title').textContent = tr('Dodaj ćwiczenia');
  const titles = [...new Set(lib.flatMap(x => [...x.titles]))].sort((a, b) => a.localeCompare(b, I18N.loc()));
  $('sheet-body').innerHTML = `<button class="sec" id="ex-new" style="width:100%">${tr('+ Nowe ćwiczenie')}</button>
<input id="exq" type="search" autocomplete="off" placeholder="${tr('Szukaj ćwiczenia')}" aria-label="${tr('Szukaj ćwiczenia')}" style="margin-top:12px">
${(ps => ps.length ? `<div class="chips" id="exp"><button class="chip" data-exp="" aria-pressed="true">${tr('Wszystkie partie')}</button>${PARTS.filter(p => ps.includes(p[0])).map(p => `<button class="chip" data-exp="${p[0]}" aria-pressed="false">${esc(tr(p[1]))}</button>`).join('')}</div>` : '')([...new Set(lib.flatMap(x => x.parts || []))])}
${titles.length ? `<div class="chips" id="exf"><button class="chip" data-exf="" aria-pressed="true">${tr('Wszystkie')}</button>${titles.map(t => `<button class="chip" data-exf="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}</div>` : ''}
<div id="exl"></div>
<div class="pickfoot"><button class="pri big" id="ex-add" disabled>${tr('Dodaj zaznaczone')}</button></div>`;
  renderPickList(); $('sheet').hidden = false;
}
function renderPickList() {
  const inDraft = new Set((PK.t === 'plan' ? PE.exercises : draft.exercises).map(e => key(e.name)));
  const q = key(PK.q);
  const L = exLibrary().filter(x => (!q || x.k.includes(q) || key(x.note).includes(q)) && (!PK.f || x.titles.has(PK.f)) && (!PK.p || (x.parts || []).includes(PK.p)))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.name.localeCompare(b.name, I18N.loc()));
  const tl = { w: '', bw: tr('Masa ciała'), t: tr('Na czas') };
  $('exl').innerHTML = L.length ? L.map(x => {
    const used = inDraft.has(x.k), on = PK.sel.has(x.k), u = photoUrl(x.name);
    const last = x.sets && x.sets.length ? `${x.sets.map(z => setTxt(z, x.type)).slice(0, 3).join(' · ')} · ${fmt(x.date)}` : x.titles.size ? tr('z planu') : tr('z bazy');
    return `<button class="pick${on ? ' on' : ''}" data-exk="${esc(x.k)}" aria-pressed="${on}"${used ? ' disabled' : ''}>${u ? `<img src="${u}" alt="">` : '<span class="noimg"></span>'}<span class="pt"><b>${esc(x.name)}</b><span>${esc(used ? (PK.t === 'plan' ? tr('już w planie') : tr('już w treningu')) : last)}${(x.parts || []).length ? ' · ' + esc(x.parts.map(partName).join(', ')) : ''}${tl[x.type] ? ' · ' + esc(tl[x.type]) : ''}${x.note ? ' · ' + esc(x.note) : ''}</span></span><span class="tick">${on ? '✓' : ''}</span></button>`;
  }).join('') : `<p class="last">${tr('Nic nie pasuje. Dodaj je jako nowe ćwiczenie.')}</p>`;
  const n = PK.sel.size; $('ex-add').disabled = !n; $('ex-add').textContent = n ? tr('Dodaj zaznaczone ({0})', n) : tr('Dodaj zaznaczone');
}
function addPicked() {
  if (PK.t === 'plan') {
    const lb = new Map(exLibrary().map(x => [x.k, x]));
    for (const k of PK.sel) { const x = lb.get(k); if (x) PE.exercises.push({ name: x.name, type: x.type || 'w', note: x.note || '', sets: Math.max(1, Math.min(20, x.sets.length || 3)) }); }
    closeSheet(); return renderPlanEd();
  }
  const lib = new Map(exLibrary().map(x => [x.k, x])), circ = draft.mode === 'circuit', R = Math.max(1, roundsCount());
  draft.exercises = draft.exercises.filter(e => e.name.trim() || e.sets.some(x => x.w || x.r));
  let n = 0;
  for (const k of PK.sel) { const x = lib.get(k); if (!x) continue; n++;
    draft.exercises.push({ name: x.name, note: x.note || '', type: x.type || 'w', typeSet: true, sets: blankSets(circ ? R : Math.max(1, x.sets.length || 1)) }); }
  closeSheet(); changed(); rerender(); track('exercise_from_library', { count: n });
  const last = document.getElementById('ex-' + (draft.exercises.length - 1)); last?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
$('sheet').addEventListener('input', ev => { if (ev.target.id === 'exq') { PK.q = ev.target.value; renderPickList(); } });
$('sheet').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || !$('exl')) return;
  if (b.dataset.exk != null) { const k = b.dataset.exk; PK.sel.has(k) ? PK.sel.delete(k) : PK.sel.add(k); return renderPickList(); }
  if (b.dataset.exp != null) { PK.p = b.dataset.exp; document.querySelectorAll('#exp .chip').forEach(c => c.setAttribute('aria-pressed', c === b)); return renderPickList(); }
  if (b.dataset.exf != null) { PK.f = b.dataset.exf; document.querySelectorAll('#exf .chip').forEach(c => c.setAttribute('aria-pressed', c === b)); return renderPickList(); }
  if (b.id === 'ex-add') return addPicked();
  if (b.id === 'ex-new') { const t = PK.t; closeSheet(); return t === 'plan' ? openExEdit(null, 'plan') : addExercise(); }
});


/* ---------- partie ciała ---------- */
const PARTS = [['chest', 'Klatka'], ['back', 'Plecy'], ['legs', 'Nogi'], ['glutes', 'Pośladki'], ['shoulders', 'Barki'], ['biceps', 'Biceps'], ['triceps', 'Triceps'], ['abs', 'Brzuch'], ['cardio', 'Cardio'], ['full', 'Całe ciało']];
const partName = p => tr((PARTS.find(x => x[0] === p) || [, p])[1]);
const TYPE_TXT = () => ({ w: tr('Ciężar × powt.'), bw: tr('Masa ciała'), t: tr('Na czas') });
const libEntry = k => Store.listExercises().find(x => x.k === k) || null;

/* ---------- rekordy osobiste ---------- */
const prScore = (x, t) => (t === 'w' && (x.w || 0) > 0) ? (x.w || 0) * 1000 + x.r : x.r * 1000 + (x.w || 0);
let PRC = new Map();
function bestOf(name, t, excludeId) {
  const k = key(name), ck = k + '|' + t + '|' + (excludeId || ''); if (PRC.has(ck)) return PRC.get(ck);
  let best = null;
  for (const s of sessions) { if (s.id === excludeId) continue; const e = (s.exercises || []).find(e => key(e.name) === k); if (!e) continue;
    for (const x of e.sets) { if (!(x.r > 0)) continue; const v = prScore(x, t); if (!best || v > best.v) best = { v, set: x, date: s.date }; } }
  PRC.set(ck, best); return best;
}
function isPR(e, s) {
  const r = num(s.r); if (!(r > 0) || !e.name.trim()) return false;
  const T = e.type || 'w', B = bestOf(e.name, T, draft.id); if (!B) return false;
  return prScore({ w: num(s.w) || 0, r }, T) > B.v;
}
const indFull = (e, s, p, T) => indHTML(s, p, T) + (isPR(e, s) ? ` <span class="pr" title="${tr('Nowy rekord!')}">🏆</span>` : '');
function prCheck(i, j) {
  const e = draft.exercises[i], s = e?.sets[j]; if (!s || !isPR(e, s)) return;
  draft.prs = draft.prs || []; const k = key(e.name); if (draft.prs.includes(k)) return;
  draft.prs.push(k); changed(); try { navigator.vibrate?.([60, 40, 60, 40, 160]); } catch {}
  flash(tr('🏆 Nowy rekord: {0} — {1}', e.name, setTxt({ w: num(s.w) || 0, r: num(s.r) }, e.type || 'w'))); track('personal_record');
}

/* ---------- przyciski +/− nad klawiaturą ---------- */
let stepEl = null;
const isStepField = t => t && t.closest?.('#v-edit') && (t.dataset?.w != null || t.dataset?.r != null);
function renderStep() {
  const t = stepEl; if (!t || !draft) return;
  const i = +String(t.dataset.w ?? t.dataset.r).split('.')[0], T = draft.exercises[i]?.type || 'w', isW = t.dataset.w != null;
  const steps = isW ? [-2.5, -1, 1, 2.5] : T === 't' ? [-15, -5, 5, 15] : [-2, -1, 1, 2];
  $('stepbar').innerHTML = `<span class="su">${isW ? 'kg' : T === 't' ? tr('sek.') : tr('powt.')}</span>` + steps.map(v => `<button data-step="${v}" aria-label="${v > 0 ? '+' : '−'}${fN(Math.abs(v))}">${v > 0 ? '+' : '−'}${fN(Math.abs(v))}</button>`).join('') + `<button class="sok" data-step="ok">${tr('Gotowe')}</button>`;
  $('stepbar').hidden = false;
}
document.addEventListener('focusin', e => { if (isStepField(e.target)) { stepEl = e.target; renderStep(); } });
document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (isStepField(a)) { stepEl = a; renderStep(); } else { stepEl = null; $('stepbar').hidden = true; } }, 0));
$('stepbar').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
$('stepbar').addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
$('stepbar').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !stepEl) return;
  if (b.dataset.step === 'ok') { const k = stepEl.dataset.w ?? stepEl.dataset.r; const el = stepEl; stepEl = null; $('stepbar').hidden = true; el.blur(); if (k && draft?.live) { const [i, j] = ij(k); prCheck(i, j); } return; }
  const isW = stepEl.dataset.w != null;
  let v = (num(stepEl.value) ?? num(stepEl.placeholder) ?? 0) + +b.dataset.step;
  v = Math.max(0, isW ? Math.round(v * 4) / 4 : Math.round(v));
  stepEl.value = v ? String(v) : (isW ? '0' : '');
  stepEl.dispatchEvent(new Event('input', { bubbles: true }));
});

/* ---------- baza ćwiczeń ---------- */
let LB = { q: '', f: '' }, EXE = null;
function renderLib() {
  const all = exLibrary(true);
  const used = [...new Set(all.flatMap(x => x.parts || []))];
  setHTML('libf', used.length ? `<button class="chip" data-libf="" aria-pressed="${!LB.f}">${tr('Wszystkie')}</button>` + PARTS.filter(p => used.includes(p[0])).map(p => `<button class="chip" data-libf="${p[0]}" aria-pressed="${LB.f === p[0]}">${esc(tr(p[1]))}</button>`).join('') : '');
  const q = key(LB.q);
  const L = all.filter(x => (!q || x.k.includes(q) || key(x.note).includes(q)) && (!LB.f || (x.parts || []).includes(LB.f))).sort((a, b) => a.name.localeCompare(b.name, I18N.loc()));
  const TT = TYPE_TXT();
  setHTML('libl', L.length ? L.map(x => { const u = photoUrl(x.name);
    const info = [TT[x.type || 'w'], (x.parts || []).map(partName).join(', '), x.n ? `${x.n} ${pl(x.n, 'trening', 'treningi', 'treningów')}` : tr('jeszcze nie ćwiczone'), x.hidden ? tr('ukryte') : ''].filter(Boolean).join(' · ');
    return `<button class="pick" data-libk="${esc(x.k)}"${x.hidden ? ' style="opacity:.6"' : ''}>${u ? `<img src="${u}" alt="">` : '<span class="noimg"></span>'}<span class="pt"><b>${esc(x.name)}</b><span>${esc(info)}${x.note ? ' · ' + esc(x.note) : ''}</span></span><span class="tick">›</span></button>`; }).join('')
    : `<p class="last">${all.length ? tr('Nic nie pasuje.') : tr('Baza jest pusta. Dodaj pierwsze ćwiczenie przyciskiem powyżej.')}</p>`);
}
$('v-lib').addEventListener('input', e => { if (e.target.id === 'libq') { LB.q = e.target.value; renderLib(); } });
$('v-lib').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'lib-back') return show('set');
  if (b.id === 'lib-new') return openExEdit(null);
  if (b.dataset.libf != null) { LB.f = b.dataset.libf; return renderLib(); }
  if (b.dataset.libk != null) return openExEdit(b.dataset.libk);
});
function openExEdit(k, after) {
  const x = k ? exLibrary(true).find(y => y.k === k) : null;
  EXE = { k: x ? x.k : null, name: x ? x.name : '', type: x ? x.type || 'w' : 'w', note: x ? x.note || '' : '', parts: new Set(x ? x.parts || [] : []), hidden: !!x?.hidden, n: x ? x.n : 0, inPlans: x ? x.titles.size > 0 && !x.n : false, after: after || null };
  $('sheet-title').textContent = x ? tr('Edytuj ćwiczenie') : tr('Nowe ćwiczenie');
  renderExEdit(); $('sheet').hidden = false; if (!x) setTimeout(() => $('xe-name')?.focus(), 50);
}
function renderExEdit() {
  const E = EXE, u = E.k ? photoUrl(E.name) : '';
  $('sheet-body').innerHTML = `<label for="xe-name">${tr('Nazwa')}</label><input id="xe-name" autocomplete="off" value="${esc(E.name)}" placeholder="${tr('np. Wyciskanie hantli')}">
<label>${tr('Rodzaj ćwiczenia')}</label><div class="chips">${Object.entries(TYPE_TXT()).map(([v, l]) => `<button class="chip" data-xet="${v}" aria-pressed="${E.type === v}">${esc(l)}</button>`).join('')}</div>
<label for="xe-note">${tr('Opis / ustawienie maszyny')}</label><input id="xe-note" autocomplete="off" value="${esc(E.note)}" placeholder="${tr('np. siedzisko 4, oparcie 2')}">
<label>${tr('Partie ciała')}</label><div class="chips">${PARTS.map(([v, l]) => `<button class="chip" data-xep="${v}" aria-pressed="${E.parts.has(v)}">${esc(tr(l))}</button>`).join('')}</div>
${E.k ? `<div class="row"><button class="sec" id="xe-photo">${u ? `<img src="${u}" alt="" style="width:28px;height:28px;border-radius:6px;object-fit:cover;vertical-align:middle;margin-right:6px">` : ''}${u ? tr('Zmień zdjęcie maszyny') : tr('Dodaj zdjęcie maszyny')}</button></div>` : `<p class="last">${tr('Zdjęcie maszyny dodasz po zapisaniu.')}</p>`}
${E.k && E.n ? `<p class="last">${tr('Zmiana nazwy obejmie całą historię ({0}).', E.n + ' ' + pl(E.n, 'trening', 'treningi', 'treningów'))}</p>` : ''}
<p class="last" id="xe-msg" role="status"></p>
<div class="row"><button class="pri" id="xe-save">${tr('Zapisz')}</button>${E.k ? `<button class="sec" id="xe-hide">${E.hidden ? tr('Pokaż na liście wyboru') : tr('Ukryj na liście wyboru')}</button>` : ''}${E.k && !E.n ? `<button class="ghost" id="xe-del">${tr('Usuń')}</button>` : ''}</div>`;
}
async function saveExEdit(btn) {
  const E = EXE, name = ($('xe-name').value || '').trim().replace(/\s+/g, ' ').slice(0, 80), note = ($('xe-note').value || '').trim().slice(0, 200);
  if (!name) { $('xe-msg').textContent = tr('Wpisz nazwę ćwiczenia.'); $('xe-name').focus(); return; }
  const nk = key(name), all = exLibrary(true), target = all.find(y => y.k === nk);
  if (E.k && nk !== E.k && target && btn.dataset.sure !== '1') { btn.dataset.sure = '1'; $('xe-msg').textContent = tr('Ćwiczenie „{0}” już istnieje. Stuknij „Zapisz” jeszcze raz, żeby połączyć historię obu ćwiczeń.', target.name); return; }
  if (!E.k && target && btn.dataset.sure !== '1') { btn.dataset.sure = '1'; $('xe-msg').textContent = tr('Ćwiczenie „{0}” już jest w bazie. Stuknij „Zapisz” jeszcze raz, żeby je zaktualizować.', target.name); return; }
  try {
    const prev = libEntry(E.k || nk) || libEntry(nk);
    if (E.k && nk !== E.k) await renameExercise(E.name, name);
    else if (E.k && name !== E.name) await renameExercise(E.name, name);   // zmiana wielkości liter
    const tgtPrev = libEntry(nk);
    await Store.saveExercise({ k: nk, name, type: E.type, note, parts: [...E.parts], hidden: E.hidden, created: tgtPrev?.created || prev?.created || Date.now(), updated: Date.now() });
    closeSheet(); flash(tr('Zapisano ćwiczenie „{0}”.', name)); track(E.k ? 'exercise_edit' : 'exercise_create');
    if (E.after === 'plan' && PE && !PE.exercises.some(x => key(x.name) === nk)) PE.exercises.push({ name, type: E.type, note, sets: 3 });
    refreshViews();
  } catch (e) { $('xe-msg').textContent = tr('Nie udało się zapisać: ') + (e.message || tr('błąd')); }
}
function refreshViews() { if (view === 'lib') renderLib(); else if (view === 'plan') renderPlanEd(); else if (view === 'set') renderSettings(); else if (view === 'edit') rerender(); else render(); }
async function renameExercise(oldN, newN) {
  const ok = key(oldN), nk = key(newN); if (!ok || !nk) return;
  const ch = [];
  for (const s of sessions) {
    const ex = s.exercises || []; if (!ex.some(e => key(e.name) === ok)) continue;
    const out = [];
    for (const e of ex) {
      const isOld = key(e.name) === ok, nm = isOld ? newN : e.name, tgt = out.find(o => key(o.name) === key(nm));
      if (tgt && (isOld || key(e.name) === nk)) tgt.sets = tgt.sets.concat(e.sets); else out.push({ ...e, name: nm });
    }
    ch.push({ ...s, exercises: out, updated: Date.now() });
  }
  if (ch.length) await Store.importMany(ch);
  for (const p of Store.listPlans()) {
    if (!p.exercises.some(e => key(e.name) === ok)) continue;
    const out = []; for (const e of p.exercises) { const nm = key(e.name) === ok ? newN : e.name; if (out.some(o => key(o.name) === key(nm))) continue; out.push({ ...e, name: nm }); }
    await Store.savePlan({ ...p, exercises: out, updated: Date.now() });
  }
  if (ok !== nk) {
    const a = libEntry(ok); if (a) await Store.removeExercise(ok);
    if (PH.urls.has(ok)) { if (!PH.urls.has(nk)) { const bl = (await phAll()).find(([k]) => k === ok)?.[1]; if (bl) await phPut(nk, bl); } await phDel(ok); }
  }
  if (draft) { draft.exercises.forEach(e => { if (key(e.name) === ok) e.name = newN; }); persistDraft(); }
  if (PE) PE.exercises.forEach(e => { if (key(e.name) === ok) e.name = newN; });
  PRC = new Map();
}
$('sheet').addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b || !EXE || !$('xe-name')) return;
  EXE.name = EXE.k ? EXE.name : $('xe-name').value; const nmNow = $('xe-name').value, noteNow = $('xe-note').value;
  if (b.dataset.xet) { EXE.type = b.dataset.xet; renderExEdit(); $('xe-name').value = nmNow; $('xe-note').value = noteNow; return; }
  if (b.dataset.xep) { const p = b.dataset.xep; EXE.parts.has(p) ? EXE.parts.delete(p) : EXE.parts.add(p); b.setAttribute('aria-pressed', EXE.parts.has(p)); return; }
  if (b.id === 'xe-save') return saveExEdit(b);
  if (b.id === 'xe-photo') { const n = EXE.name; EXE = null; return openPhoto(n); }
  if (b.id === 'xe-hide') {
    const x = exLibrary(true).find(y => y.k === EXE.k); if (!x) return;
    const prev = libEntry(x.k);
    await Store.saveExercise({ k: x.k, name: x.name, type: x.type || 'w', note: x.note || '', parts: x.parts || [], ...(prev || {}), hidden: !EXE.hidden, updated: Date.now() });
    closeSheet(); EXE = null; flash(x.hidden ? tr('Ćwiczenie znów jest na liście wyboru.') : tr('Ukryto. Historia ćwiczenia zostaje.')); return refreshViews();
  }
  if (b.id === 'xe-del') {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = tr('Na pewno usunąć?'); return; }
    await Store.removeExercise(EXE.k); for (const p of Store.listPlans()) if (p.exercises.some(e => key(e.name) === EXE.k)) await Store.savePlan({ ...p, exercises: p.exercises.filter(e => key(e.name) !== EXE.k) });
    closeSheet(); EXE = null; flash(tr('Usunięto ćwiczenie.')); return refreshViews();
  }
});

/* ---------- edytor planu (plan od zera) ---------- */
let PE = null;
function openPlanEd(p, back) {
  PE = p ? { ...p, exercises: p.exercises.map(e => ({ ...e })), isNew: false, back: back || view } : { id: uid(), name: '', mode: prefs.mode === 'circuit' ? 'circuit' : 'classic', exercises: [], created: Date.now(), isNew: true, back: back || view };
  closeSheet(); show('plan');
}
function renderPlanEd() {
  if (!PE) return show('set');
  const c = PE.mode === 'circuit', TT = TYPE_TXT();
  $('pe-del').hidden = PE.isNew;
  const nm = document.activeElement?.id === 'pe-name' ? null : PE.name;
  setHTML('pebox', `<h2 class="s">${PE.isNew ? tr('Nowy plan') : tr('Edytuj plan')}</h2>
<label for="pe-name">${tr('Nazwa planu')}</label><input id="pe-name" autocomplete="off" placeholder="${tr('np. Obwód A')}">
<label>${tr('Rodzaj treningu')}</label><div class="chips"><button class="chip" data-pem="classic" aria-pressed="${!c}">${tr('Klasyczny')}</button><button class="chip" data-pem="circuit" aria-pressed="${c}">${tr('Obwód')}</button></div>
<label>${c ? tr('Stacje (w tej kolejności)') : tr('Ćwiczenia')}</label>
<div id="pe-list">${PE.exercises.length ? PE.exercises.map((e, i) => `<div class="prow2"><span class="no">${i + 1}</span><span class="nm"><b>${esc(e.name)}</b><span>${esc(TT[e.type || 'w'])}${e.note ? ' · ' + esc(e.note) : ''}</span></span><span class="ctl">${c ? '' : `<button data-pes="${i}.-1" aria-label="${tr('Mniej serii')}">−</button><b>${e.sets}</b><button data-pes="${i}.1" aria-label="${tr('Więcej serii')}">+</button>`}<button data-peu="${i}" aria-label="${tr('Wyżej')}"${i ? '' : ' disabled'}>↑</button><button data-per="${i}" aria-label="${tr('Usuń z planu')}">×</button></span></div>`).join('')
    : `<p class="last">${tr('Dodaj ćwiczenia z bazy — wybierzesz kilka naraz.')}</p>`}</div>
${c ? '' : `<p class="last">${PE.exercises.length ? tr('Liczby to serie każdego ćwiczenia. Ciężary podpowie ostatni trening.') : ''}</p>`}
<button class="addex" id="pe-add">${tr('+ Dodaj ćwiczenia z bazy')}</button>
<p class="last" id="pe-msg" role="status"></p>
<div class="row"><button class="pri big" id="pe-save">${tr('Zapisz plan')}</button><button class="sec big" id="pe-start">${tr('▶ Zapisz i zacznij')}</button></div>`);
  if (nm != null) $('pe-name').value = nm;
}
async function savePlanEd(start) {
  PE.name = ($('pe-name').value || '').trim().slice(0, 60);
  if (!PE.name) { $('pe-msg').textContent = tr('Wpisz nazwę planu.'); $('pe-name').focus(); return; }
  if (!PE.exercises.length) { $('pe-msg').textContent = tr('Dodaj co najmniej jedno ćwiczenie.'); return; }
  const dup = Store.listPlans().find(x => key(x.name) === key(PE.name) && x.id !== PE.id);
  if (dup) { $('pe-msg').textContent = tr('Plan o tej nazwie już istnieje.'); return; }
  const p = { id: PE.id, name: PE.name, mode: PE.mode, ...(PE.mode === 'circuit' ? { cfg: { restRound: prefs.restRound, wDir: prefs.wDir, wPct: prefs.wPct, rDir: prefs.rDir, rPct: prefs.rPct, ...(PE.cfg || {}) } } : {}),
    exercises: PE.exercises.map(e => ({ name: e.name, ...(e.type && e.type !== 'w' ? { type: e.type } : {}), ...(e.note ? { note: e.note } : {}), sets: Math.max(1, Math.min(20, +e.sets || 1)) })), created: PE.created || Date.now(), updated: Date.now() };
  try { await Store.savePlan(p); track(PE.isNew ? 'plan_create' : 'plan_edit', { exercises: p.exercises.length }); }
  catch (e) { $('pe-msg').textContent = tr('Nie udało się zapisać: ') + (e.message || tr('błąd')); return; }
  const back = PE.back; PE = null;
  if (start) { if (draft && draft.live) { flash(tr('Zapisano plan. Najpierw zakończ trening, który trwa.')); return show('edit'); } return startFrom(p, 'plan'); }
  flash(tr('Zapisano plan „{0}”.', p.name)); show(back === 'list' ? 'list' : 'set');
}
$('v-plan').addEventListener('input', e => { if (e.target.id === 'pe-name' && PE) PE.name = e.target.value; });
$('v-plan').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || !PE) return;
  if (b.id === 'pe-back') { const back = PE.back; PE = null; return show(back === 'list' ? 'list' : 'set'); }
  if (b.id === 'pe-del') {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = tr('Na pewno usunąć?'); setTimeout(() => { b.dataset.sure = ''; b.textContent = tr('Usuń plan'); }, 4000); return; }
    b.dataset.sure = ''; b.textContent = tr('Usuń plan'); await Store.removePlan(PE.id); track('plan_delete'); flash(tr('Usunięto plan.')); const back = PE.back; PE = null; return show(back === 'list' ? 'list' : 'set');
  }
  if (b.dataset.pem) { PE.mode = b.dataset.pem; return renderPlanEd(); }
  if (b.dataset.pes) { const [i, d] = b.dataset.pes.split('.').map(Number); const x = PE.exercises[i]; x.sets = Math.max(1, Math.min(20, (+x.sets || 1) + d)); return renderPlanEd(); }
  if (b.dataset.peu != null) { const i = +b.dataset.peu; if (i > 0) { const a = PE.exercises; [a[i - 1], a[i]] = [a[i], a[i - 1]]; } return renderPlanEd(); }
  if (b.dataset.per != null) { PE.exercises.splice(+b.dataset.per, 1); return renderPlanEd(); }
  if (b.id === 'pe-add') { PE.name = $('pe-name').value; return openExPicker('plan'); }
  if (b.id === 'pe-save') return savePlanEd(false);
  if (b.id === 'pe-start') return savePlanEd(true);
});

/* ---------- ustawienia: linki do bazy i planów ---------- */
function renderSetLinks() {
  const nEx = exLibrary(true).length, P = Store.listPlans().sort((a, b) => a.name.localeCompare(b.name, I18N.loc()));
  setHTML('setlinks', `<div class="sgrp"><h3>${tr('Moje ćwiczenia')}</h3><p class="last">${nEx ? `${nEx} ${pl(nEx, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} · ` : ''}${tr('Wpisz ćwiczenia z góry, dodaj zdjęcia i partie ciała.')}</p><button class="sec" id="go-lib" style="width:100%">${tr('Otwórz bazę ćwiczeń ›')}</button></div>
<div class="sgrp"><h3>${tr('Moje plany')}</h3>${P.length ? P.map(p => `<button class="pitem" data-peopen="${esc(p.id)}"><b>${esc(p.name)}</b><span>${p.exercises.length} ${tr('ćw.')}${modeTxt(p.mode)} · ${esc(p.exercises.slice(0, 3).map(e => e.name).join(', '))}${p.exercises.length > 3 ? '…' : ''}</span></button>`).join('') : `<p class="last">${tr('Ułóż plan z ćwiczeń z bazy, a potem zaczynaj z niego trening jednym stuknięciem.')}</p>`}<button class="sec" id="pe-new" style="width:100%">${tr('+ Nowy plan')}</button></div>`);
}
$('v-set').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'go-lib') return show('lib');
  if (b.id === 'pe-new') return openPlanEd(null, 'set');
  if (b.dataset.peopen) { const p = Store.listPlans().find(x => x.id === b.dataset.peopen); if (p) openPlanEd(p, 'set'); }
});

/* ---------- statystyki: rekordy i partie ciała ---------- */
function renderPrsParts() {
  const L = sorted(), byK = new Map();
  for (const s of L) for (const e of (s.exercises || [])) { const k = key(e.name); if (!k) continue; let x = byK.get(k); if (!x) { x = { name: e.name, type: e.type || 'w', n: 0 }; byK.set(k, x); } x.n++; }
  const rows = [...byK.values()].filter(x => x.n >= 2).map(x => ({ ...x, b: bestOf(x.name, x.type, null) })).filter(x => x.b).sort((a, b) => String(b.b.date).localeCompare(String(a.b.date)));
  setHTML('prs', rows.length ? `<h2 class="s">${tr('Rekordy osobiste')}</h2><div class="prl">${rows.slice(0, 15).map(x => `<div><b>${esc(x.name)}</b><span>🏆 ${esc(setTxt(x.b.set, x.type))} · ${esc(fmt(x.b.date))}</span></div>`).join('')}</div>` : '');
  if (!L.length) { setHTML('parts', ''); return; }
  const lib = new Map(Store.listExercises().map(x => [x.k, x.parts || []])), any = [...lib.values()].some(p => p.length);
  if (!any) { setHTML('parts', `<h2 class="s">${tr('Partie ciała')}</h2><p class="last">${tr('Przypisz partie ciała ćwiczeniom w Ustawienia → Moje ćwiczenia, a tu zobaczysz, które partie trenujesz najczęściej.')}</p>`); return; }
  const from = pd(today()); from.setDate(from.getDate() - 28); const cnt = {};
  for (const s of L) { if (pd(s.date) < from) continue; for (const e of (s.exercises || [])) for (const p of (lib.get(key(e.name)) || [])) cnt[p] = (cnt[p] || 0) + e.sets.length; }
  const usedParts = new Set([...lib.values()].flat()), mx = Math.max(1, ...Object.values(cnt));
  const on = PARTS.filter(p => cnt[p[0]]).sort((a, b) => cnt[b[0]] - cnt[a[0]]), off = PARTS.filter(p => usedParts.has(p[0]) && !cnt[p[0]]);
  setHTML('parts', `<h2 class="s">${tr('Partie ciała — ostatnie 4 tygodnie')}</h2><div class="parts">${on.map(p => `<div class="part"><span>${esc(tr(p[1]))}</span><i style="width:${Math.max(4, cnt[p[0]] / mx * 100)}%"></i><span>${cnt[p[0]]} ${pl(cnt[p[0]], 'seria', 'serie', 'serii')}</span></div>`).join('')}</div>${off.length ? `<p class="last">${tr('Bez treningu od 4 tygodni: {0}.', off.map(p => tr(p[1])).join(', '))}</p>` : ''}${!on.length ? `<p class="last">${tr('W ostatnich 4 tygodniach nie było ćwiczeń z przypisanymi partiami.')}</p>` : ''}`);
}

/* ---------- Android: przycisk wstecz ---------- */
const CapApp = plug('App');
CapApp?.addListener('backButton', () => {
  if (!$('sheet').hidden) { closeSheet(); return; }
  if (incoming && view === 'list') { incoming = null; renderList(); return; }
  if (view === 'edit') goBack($('back'));
  else if (view === 'lib') show('set');
  else if (view === 'plan') { const back = PE?.back; PE = null; show(back === 'list' ? 'list' : 'set'); }
  else if (view === 'stats' || view === 'set') show(draft ? 'edit' : 'list');
  else CapApp.exitApp();
});


/* ---------- nowa wersja ----------
 * Numer najnowszej wersji aplikacja bierze sama z publicznych wydań: github.com/modrzewski/Gym-diary/releases
 * (budowanie publikuje je automatycznie), więc przy nowej wersji nic nie trzeba zmieniać.
 * Opcjonalne parametry w konsoli Firebase → Remote Config:
 *   latest_version_code (liczba)  – nadpisuje numer z GitHuba, jeśli jest większy
 *   latest_version_name (tekst)   – np. „1.0.14”
 *   update_url (tekst, https://)  – skąd pobrać nową wersję
 *   update_message_pl / update_message_en (tekst, opcjonalnie) – co nowego
 *   min_version_code (liczba, opcjonalnie) – starsze wersje dostaną komunikat „wymagana aktualizacja”
 */
const RC = ANALYTICS_CONFIGURED ? plug('FirebaseRemoteConfig') : null;
let upd = null;
async function checkUpdate() {
  if (!CapApp || !native) return;
  try {
    const mine = +(await CapApp.getInfo()).build || 0;
    // 1) najnowsza wersja z publicznych wydań na GitHubie (aktualizuje się sama przy każdym budowaniu)
    let gh = 0, ghCache = null;
    try { ghCache = JSON.parse(localStorage.getItem('gymlog.ghrel') || 'null'); } catch {}
    if (ghCache && Date.now() - ghCache.t < 3600e3) gh = ghCache.v;
    else {
      try {
        const r = await fetch('https://api.github.com/repos/modrzewski/Gym-diary/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
        if (r.ok) { const j = await r.json(); gh = +String(j.tag_name || '').split('.').pop() || 0; try { localStorage.setItem('gymlog.ghrel', JSON.stringify({ t: Date.now(), v: gh })); } catch {} }
      } catch {}
    }
    // 2) Remote Config: link, opis nowości, wersja minimalna (opcjonalnie też numer wersji)
    let rcv = 0, num = async () => 0, str = async () => '';
    if (RC) { try { await RC.fetchConfig({ minimumFetchIntervalInSeconds: 3600 }); await RC.activate(); num = async k => +((await RC.getNumber({ key: k })).value) || 0; str = async k => String((await RC.getString({ key: k })).value || ''); rcv = await num('latest_version_code'); } catch {} }
    const latest = Math.max(gh, rcv);
    if (!latest || latest <= mine) { upd = null; return renderUpdate(); }
    const u = { latest, name: '1.0.' + latest, url: (await str('update_url')) || 'https://modrzewski.github.io/Gym-diary/',
      msg: rcv >= latest ? await str(I18N.lang === 'en' ? 'update_message_en' : 'update_message_pl') : '', force: (await num('min_version_code')) > mine };
    let skipped = null; try { skipped = localStorage.getItem('gymlog.skipver'); } catch {}
    if (!u.force && String(latest) === skipped) u.hidden = true;
    upd = u; renderUpdate(); track('update_available', { latest, mine });
  } catch {}
}
function renderUpdate() {
  const u = upd;
  $('update').innerHTML = (!u || u.hidden) ? '' : `<div class="upd"><b>${tr('Dostępna nowa wersja {0}', esc(u.name))}</b>${u.msg ? `<p>${esc(u.msg)}</p>` : ''}${u.force ? `<p>${tr('Ta wersja jest wymagana — zaktualizuj aplikację.')}</p>` : ''}
<div class="row">${/^https:\/\//.test(u.url) ? `<a class="btn pri" href="${esc(u.url)}" id="upd-go">${tr('Pobierz')}</a>` : `<span>${tr('Zapytaj osobę, od której masz aplikację.')}</span>`}${u.force ? '' : `<button class="ghost" id="upd-later">${tr('Później')}</button>`}</div>
<p>${tr('Nowa wersja zainstaluje się na obecną — treningi zostaną.')}</p></div>`;
}
$('update').addEventListener('click', ev => {
  if (ev.target.closest('#upd-later')) { try { localStorage.setItem('gymlog.skipver', String(upd.latest)); } catch {} upd.hidden = true; renderUpdate(); }
  if (ev.target.closest('#upd-go')) track('update_click', { latest: upd?.latest });
});
CapApp?.addListener('resume', () => checkUpdate());
(async () => {
  let v = window.GD_VERSION || 'web';
  try { if (CapApp && native) { const i = await CapApp.getInfo(); v = i.version || ('1.0.' + i.build); } } catch {}
  document.querySelectorAll('.appver').forEach(x => x.textContent = x.closest('.about') ? 'v' + v : 'Gym Diary v' + v);
})();

/* ---------- język ---------- */
const langBtn = () => document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === I18N.lang));
document.querySelector('.langsw').addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (!b || b.dataset.lang === I18N.lang) return; I18N.set(b.dataset.lang); langBtn(); track('lang_change', { lang: I18N.lang }); renderInstall(); show(view); });
if (!native && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js?v=' + (window.GD_VERSION || '0')).catch(() => {});
if (!native) try { navigator.storage?.persist?.(); } catch {}
const IOS_WEB = !native && /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
function renderInstall() {
  let off = false; try { off = localStorage.getItem('gymlog.iosinst') === '1'; } catch {}
  setHTML('install', IOS_WEB && !off ? `<div class="inc"><h3>${tr('Dodaj Gym Diary do ekranu początkowego')}</h3><p>${tr('W Safari stuknij „Udostępnij” (kwadrat ze strzałką), potem „Do ekranu początkowego”. Aplikacja otworzy się jak zwykła, bez paska przeglądarki, i będzie działać bez internetu. Treningi zostają w telefonie.')}</p><div class="row"><button class="sec" id="inst-ok">${tr('Rozumiem')}</button></div></div>` : '');
}
$('install').addEventListener('click', ev => { if (ev.target.closest('#inst-ok')) { try { localStorage.setItem('gymlog.iosinst', '1'); } catch {} renderInstall(); } });
renderInstall();
I18N.applyStatic(); langBtn(); renderConsent(); checkUpdate(); $('anaon').checked = consent === 'yes';

/* ---------- start: wznów trening w toku ---------- */
draft = Store.loadDraft();
if (draft && !draft.live) draft = null;
show(draft ? 'edit' : 'list');
})();
