import {NOTION} from './data/notion.js';
import {LISTA, NOTAS} from './data/lista.js';

/* ================= configuración ================= */
const SEED_VER = '2026-11-04a';
const KEY = 'jd_agenda_v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const IC = {
  compras:'<path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L20.5 8H6.2"/><circle cx="10" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
  diseno:'<circle cx="12" cy="4.5" r="2"/><path d="M11 6.4 5.5 21M13 6.4 18.5 21M7.6 15.5h8.8"/>',
  impresion:'<rect x="3" y="3" width="18" height="18" rx="3.5"/><path d="M3 8h18M10 8v3h4V8M12 11v1.6M7.5 18h9M9 15.5h6"/>',
  implementacion:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3.5 17.5a2.1 2.1 0 0 0 3 3l5.8-5.8a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  vstudio:'<path d="M17 3.5 21 5.4v13.2l-4 1.9-9.3-8.4-3.4 2.6L3 14V10l1.3-.7 3.4 2.6zM17 8.3l-4.6 3.7L17 15.7z"/>',
  soporte:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.6"/><path d="m5.6 5.6 3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/>',
  docs:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  seguimiento:'<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 3.5v5h5M12 7.5V12l3 2"/>',
  correo:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
  desarrollo:'<rect x="6" y="6" width="12" height="12" rx="2.5"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9.5 2.5V6M14.5 2.5V6M9.5 18v3.5M14.5 18v3.5M2.5 9.5H6M2.5 14.5H6M18 9.5h3.5M18 14.5h3.5"/>',
  curso:'<path d="M2 9.5 12 4.5l10 5-10 5z"/><path d="M6 11.5v4.8c0 1.4 2.7 2.9 6 2.9s6-1.5 6-2.9v-4.8M22 9.5v5.5"/>',
  junta:'<path d="M14 7h5.5a1.5 1.5 0 0 1 1.5 1.5v6a3.5 3.5 0 0 1-3.5 3.5h-.5"/><rect x="3" y="5" width="12" height="13" rx="2.5"/><path d="M6.5 9h5M9 9v6"/>',
  libre:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', l:'<path d="m15 18-6-6 6-6"/>', r:'<path d="m9 18 6-6-6-6"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>',
  ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', more:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  grid:'<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M7.5 14h5M7.5 17h8"/>',
  note:'<path d="M5 4h14a1 1 0 0 1 1 1v9l-6 6H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M14 20v-5a1 1 0 0 1 1-1h5"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  dl:'<path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  ul:'<path d="M12 21V9m0 0-4.5 4.5M12 9l4.5 4.5M4 7V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2"/>',
  reset:'<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 3.5v5h5"/>',
  alert:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>', bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
};
const ico = (k, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24">${IC[k] || IC.docs}</svg>`;

/* Áreas de trabajo: color + ícono. mark = solo una línea pequeña en el día (cursos, juntas). */
const A = {
  diseno:{n:'Diseño', c:'#A35CFF'},
  impresion:{n:'Impresión 3D', c:'#F0A500', tx:'#2b1d00'},
  implementacion:{n:'Implementación', c:'#3A6DFF'},
  compras:{n:'Compras', c:'#2DB55D'},
  vstudio:{n:'Visual Studio', c:'#C23BE0'},
  desarrollo:{n:'Desarrollo', c:'#0FB3A3'},
  soporte:{n:'Soporte', c:'#FF6A3D'},
  docs:{n:'Documentación', c:'#6C7E98'},
  seguimiento:{n:'Seguimiento', c:'#E8458B'},
  correo:{n:'Correo', c:'#1AA3E6'},
  curso:{n:'Curso Workday', c:'#F38B00', mark:true},
  junta:{n:'Junta Teams', c:'#5B5FC7', mark:true},
  libre:{n:'Vacaciones', c:'#9A9AA0'},
};
const AREA_ORDER = ['diseno','impresion','implementacion','compras','vstudio','desarrollo','soporte','docs','seguimiento','correo','curso','junta'];
const LINES = {general:'General', gecko:'Gecko', moose:'Moose', scorpion:'Scorpion', infurrow:'Infurrow', elk:'ELK', kasalis:'Kasalis'};
const PR = {alta:{n:'Alta', c:'#FF3B30'}, media:{n:'Media', c:'#FFB300'}, baja:{n:'Baja', c:'#34C759'}};
const ST = {pendiente:'Pendiente', curso:'En curso', hecho:'Hecho', delegado:'Delegado', cancelado:'Cancelado'};
const ST_CYCLE = ['pendiente','curso','hecho','delegado','cancelado'];
const OPEN = s => s === 'pendiente' || s === 'curso';

/* ================= fechas (días enteros UTC, sin horario de verano) ================= */
const DAY = 864e5, pad = n => String(n).padStart(2, '0');
const dn = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
const ds = n => new Date(n * DAY).toISOString().slice(0, 10);
const dow = n => (new Date(n * DAY).getUTCDay() + 6) % 7;            // 0 = lunes
const dd = n => new Date(n * DAY).getUTCDate();
const mo = n => new Date(n * DAY).getUTCMonth();
const yr = n => new Date(n * DAY).getUTCFullYear();
const _n = new Date(); const TODAY = dn(`${_n.getFullYear()}-${pad(_n.getMonth() + 1)}-${pad(_n.getDate())}`);
const MES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIA = ['lun','mar','mié','jue','vie','sáb','dom'];
const DIAL = ['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
const fmt = n => `${dd(n)} ${MES[mo(n)].slice(0, 3)}`;
const fmtR = (a, b) => a === b ? fmt(a) : mo(a) === mo(b) ? `${dd(a)}–${dd(b)} ${MES[mo(a)].slice(0, 3)}` : `${fmt(a)} – ${fmt(b)}`;
const workAdd = (n, k) => { while (dow(n) > 4) n++; let c = 1; while (c < k) { n++; if (dow(n) < 5) c++; } return n; };   // k días hábiles desde n
const nextWork = n => { n++; while (dow(n) > 4) n++; return n; };

/* ================= datos ================= */
const clone = o => JSON.parse(JSON.stringify(o));
const seedItems = () => clone([...NOTION, ...LISTA]);
function load() {
  let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!d || !Array.isArray(d.items)) d = {items: seedItems(), notes: clone(NOTAS), del: [], seed: SEED_VER};
  else if (d.seed !== SEED_VER) {           // nuevas tareas del seed sin borrar lo que editaste
    const have = new Set(d.items.map(i => i.id)), del = new Set(d.del || []);
    seedItems().forEach(i => { if (!have.has(i.id) && !del.has(i.id)) d.items.push(i); });
    d.notes ||= []; const hn = new Set(d.notes.map(n => n.id));
    NOTAS.forEach(n => { if (!hn.has(n.id) && !del.has(n.id)) d.notes.push(clone(n)); });
    d.seed = SEED_VER;
  }
  d.del ||= []; d.notes ||= []; d.ui ||= {};
  return d;
}
let DB = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} };
const UI = DB.ui;
const narrow = () => innerWidth < 700;
UI.view ||= narrow() ? 'linea' : 'mes';
if (UI.weekends == null) UI.weekends = false;
if (UI.hideDone == null) UI.hideDone = false;

const SP = new Map();     // id → [inicio, fin]
const span = it => { let v = SP.get(it); if (!v) { let s = Infinity, e = -Infinity; for (const p of it.ph) { s = Math.min(s, dn(p.s)); e = Math.max(e, dn(p.e || p.s)); } v = [s, e]; SP.set(it, v); } return v; };
const stOf = it => { const s = it.ph.map(p => p.st || 'pendiente');
  if (s.every(x => !OPEN(x))) return s.some(x => x === 'hecho') ? 'hecho' : s.every(x => x === 'cancelado') ? 'cancelado' : 'delegado';
  return s.some(x => x === 'hecho' || x === 'curso') ? 'curso' : 'pendiente'; };
const isMark = it => it.ph.every(p => A[p.a]?.mark);
const doneFrac = it => it.ph.filter(p => !OPEN(p.st)).length / it.ph.length;
const curPhase = it => it.ph.find(p => OPEN(p.st) && dn(p.s) <= TODAY && TODAY <= dn(p.e)) || it.ph.find(p => OPEN(p.st)) || it.ph[it.ph.length - 1];
const byId = id => DB.items.find(i => i.id === id);

/* ================= filtros ================= */
const F = {areas: new Set(), prio: null, line: ''};
function pass(it) {
  const st = stOf(it);
  if (UI.hideDone && !OPEN(st)) return false;
  if (F.areas.size && !it.ph.some(p => F.areas.has(p.a))) return false;
  if (F.prio && (it.prio !== F.prio || !OPEN(st))) return false;
  if (F.line && it.line !== F.line) return false;
  return true;
}
const filtering = () => F.areas.size || F.prio || F.line;

/* ================= barras ================= */
function segsOf(it, cols, c0, c1) {
  const out = [];
  for (let c = c0; c <= c1; c++) {
    const d = cols[c]; let best = -1;
    it.ph.forEach((p, i) => { if (dn(p.s) <= d && d <= dn(p.e || p.s) && (best < 0 || dn(p.s) >= dn(it.ph[best].s))) best = i; });
    const last = out[out.length - 1];
    if (last && last.i === best) last.n++; else out.push({i: best, n: 1});
  }
  return out;
}
function barHTML(it, cols, c0, c1, ncols, top, out) {
  const st = stOf(it), [s, e] = span(it), sg = segsOf(it, cols, c0, c1);
  const first = sg.find(x => x.i >= 0) || {i: 0};
  const fp = it.ph[first.i] || it.ph[0], fa = A[fp.a] || A.docs;
  const inner = sg.map(x => {
    if (x.i < 0) return `<span class="seg gap" style="flex:${x.n}"></span>`;
    const p = it.ph[x.i], a = A[p.a] || A.docs;
    return `<span class="seg ${p.st || 'pendiente'}" style="flex:${x.n};--c:${a.c}"></span>`;
  }).join('');
  const tx = sg[0].i < 0 ? 'var(--ink2)' : OPEN(fp.st) ? (fa.tx || '#fff') : 'var(--ink2)';
  return `<div class="bar ${st}${out ? ' out' : ''}${s < cols[c0] ? ' cl' : ''}${e > cols[c1] ? ' cr' : ''}" data-id="${it.id}" style="left:calc(${c0 / ncols * 100}% + 2px);width:calc(${(c1 - c0 + 1) / ncols * 100}% - 4px);top:${top}px">`
    + `<div class="segs">${inner}</div><div class="lbl" style="--tx:${tx}">${ico(fp.a)}${out ? '' : `<span>${esc(it.t)}</span>`}`
    + (OPEN(st) ? `<i class="pd" style="--p:${PR[it.prio]?.c || PR.media.c}"></i>` : st === 'hecho' ? `<svg class="i ok" viewBox="0 0 24 24">${IC.ok}</svg>` : '') + `</div>${out ? `<span class="olbl">${esc(it.t)}</span>` : ''}</div>`;
}
function clipCols(cols, s, e) {
  let c0 = -1, c1 = -1;
  for (let c = 0; c < cols.length; c++) { if (c0 < 0 && cols[c] >= s) c0 = c; if (cols[c] <= e) c1 = c; }
  if (c0 < 0 || c1 < 0) return null;
  if (c1 < c0) { if (cols[c0] - e <= 2) c1 = c0; else return null; }      // tarea solo en fin de semana → viernes/lunes
  return [c0, c1];
}
function packLanes(list) {         // list: [{it,c0,c1}] → lane
  list.sort((a, b) => a.c0 - b.c0 || (b.c1 - b.c0) - (a.c1 - a.c0) || (OPEN(stOf(a.it)) ? -1 : 1));
  const ends = [];
  for (const x of list) { let l = ends.findIndex(e => e < x.c0); if (l < 0) { l = ends.length; ends.push(-1); } ends[l] = x.pc1 ?? x.c1; x.lane = l; }
  return ends.length;
}
const markHTML = (it, p, extra = '') => `<div class="${extra || 'mk'}${OPEN(p.st) ? '' : ' dn2'}" data-id="${it.id}" style="--c:${A[p.a].c}">${ico(p.a)}<i></i>${p.h ? `<b>${esc(p.h)}</b>` : ''}</div>`;

/* ================= vista mes ================= */
let cur = {y: yr(TODAY), m: mo(TODAY)};
let tlStart = TODAY - dow(TODAY) - 14;
function colsFor(a, b) { const c = []; for (let d = a; d <= b; d++) if (UI.weekends || dow(d) < 5) c.push(d); return c; }

function renderMonth() {
  const first = dn(`${cur.y}-${pad(cur.m + 1)}-01`);
  const last = dn(cur.m === 11 ? `${cur.y + 1}-01-01` : `${cur.y}-${pad(cur.m + 2)}-01`) - 1;
  $('#calT').innerHTML = `${MES[cur.m]} <span>${cur.y}</span>`;
  const nc = UI.weekends ? 7 : 5, sm = narrow();
  const BH = sm ? 17 : 22, GAP = 3, HEAD = sm ? 24 : 27, MKH = 13, ML = sm ? 4 : 7;
  const items = DB.items.filter(pass), marks = items.filter(isMark), bars = items.filter(it => !isMark(it));
  let html = `<div class="mh" style="--nc:${nc}">${DIA.slice(0, nc).map(d => `<span>${d}</span>`).join('')}</div><div class="month">`;
  for (let w = first - dow(first); w <= last; w += 7) {
    const cols = colsFor(w, w + 6);
    const col = new Map(cols.map((d, i) => [d, i]));
    const mk = cols.map(() => []);
    for (const it of marks) for (const p of it.ph) { const c = col.get(dn(p.s)); if (c != null) mk[c].push({it, p}); }
    mk.forEach(l => l.sort((a, b) => (a.p.h || '99').localeCompare(b.p.h || '99')));
    const mkMax = Math.max(0, ...mk.map(l => l.length));
    const list = [];
    for (const it of bars) { const [s, e] = span(it); if (e < w || s > w + 6) continue; const cc = clipCols(cols, s, e); if (cc) list.push({it, c0: cc[0], c1: cc[1]}); }
    const lanes = packLanes(list), shown = Math.min(lanes, ML);
    const hidden = cols.map(() => 0);
    list.forEach(x => { if (x.lane >= ML) for (let c = x.c0; c <= x.c1; c++) hidden[c]++; });
    const top0 = HEAD + (mkMax ? mkMax * MKH + 3 : 0);
    const h = Math.max(sm ? 62 : 96, top0 + shown * (BH + GAP) + (hidden.some(Boolean) ? 16 : 6));
    html += `<div class="wkr" style="height:${h}px;--bh:${BH}px"><div class="days" style="--nc:${nc}">`
      + cols.map((d, i) => `<div class="day${mo(d) !== cur.m ? ' off' : ''}${d === TODAY ? ' today' : ''}${d < TODAY ? ' past' : ''}${dow(d) > 4 ? ' wkend' : ''}" data-day="${d}">`
        + `<div class="dn"><b>${dd(d)}</b>${dd(d) === 1 ? `<i>${MES[mo(d)].slice(0, 3)}</i>` : ''}</div>`
        + (mk[i].length ? `<div class="mks">${mk[i].map(x => markHTML(x.it, x.p)).join('')}</div>` : '')
        + (hidden[i] ? `<span class="more">+${hidden[i]} más</span>` : '') + `</div>`).join('')
      + `</div><div class="layer">${list.filter(x => x.lane < ML).map(x => barHTML(x.it, cols, x.c0, x.c1, nc, top0 + x.lane * (BH + GAP))).join('')}</div></div>`;
  }
  $('#calBody').innerHTML = html + '</div>';
}

/* ================= vista línea de tiempo ================= */
const MCTX = document.createElement('canvas').getContext('2d');
function renderTimeline(scroll) {
  const a = tlStart, b = tlStart + 7 * 10 - 1, cols = colsFor(a, b), nc = cols.length;
  const sm = narrow(), DW = sm ? 46 : 60, BH = sm ? 20 : 24, GAP = 5;
  $('#calT').innerHTML = mo(a) === mo(b) ? `${MES[mo(a)]} <span>${yr(a)}</span>` : `${MES[mo(a)].slice(0, 3)} – ${MES[mo(b)].slice(0, 3)} <span>${yr(b)}</span>`;
  const items = DB.items.filter(pass), marks = items.filter(isMark), bars = items.filter(it => !isMark(it));
  const col = new Map(cols.map((d, i) => [d, i]));
  const mk = cols.map(() => []);
  for (const it of marks) for (const p of it.ph) { const c = col.get(dn(p.s)); if (c != null) mk[c].push({it, p}); }
  const mkMax = Math.max(0, ...mk.map(l => l.length));
  const list = [];
  for (const it of bars) { const [s, e] = span(it); if (e < a || s > b) continue; const cc = clipCols(cols, s, e); if (cc) list.push({it, c0: cc[0], c1: cc[1]}); }
  MCTX.font = `600 ${sm ? 11 : 12}px ${getComputedStyle(document.body).fontFamily}`;
  list.forEach(x => { const w = MCTX.measureText(x.it.t).width, n = x.c1 - x.c0 + 1;
    if (n * DW - 40 < w) { x.out = true; x.pc1 = x.c0 + Math.ceil((n * DW + 10 + w + 8) / DW) - 1; } });
  const lanes = packLanes(list);
  const top0 = 8 + (mkMax ? mkMax * 14 + 6 : 0), H = Math.max(260, top0 + lanes * (BH + GAP) + 16);
  // meses en el encabezado
  let months = '', i = 0;
  while (i < nc) { let j = i; while (j + 1 < nc && mo(cols[j + 1]) === mo(cols[i])) j++; months += `<span style="grid-column:span ${j - i + 1}">${MES[mo(cols[i])]}</span>`; i = j + 1; }
  const wkb = d => dow(d) === 0;
  const ti = col.get(TODAY);
  $('#calBody').innerHTML = `<div class="tlw" id="tlw"><div class="tli" style="width:${nc * DW}px;--nc:${nc};--dw:${DW}px">`
    + `<div class="tlh"><div class="tlm">${months}</div><div class="tld">${cols.map(d => `<span class="${d === TODAY ? 'today' : ''}${wkb(d) ? ' wkb' : ''}">${DIA[dow(d)]}<b>${dd(d)}</b></span>`).join('')}</div></div>`
    + `<div class="tlb" style="height:${H}px;--bh:${BH}px"><div class="tlg">${cols.map(d => `<i class="${wkb(d) ? 'wkb' : ''}${dow(d) > 4 ? ' wkend' : ''}${d < TODAY ? ' past' : ''}" data-day="${d}"></i>`).join('')}</div>`
    + (ti != null ? `<div class="nowl" style="left:${ti * DW + DW / 2 - 1}px"></div>` : '')
    + mk.map((l, c) => l.map((x, k) => markHTML(x.it, x.p, 'tmk').replace('style="', `style="left:${c * DW + 4}px;width:${DW - 8}px;top:${8 + k * 14}px;`)).join('')).join('')
    + `<div class="layer">${list.map(x => barHTML(x.it, cols, x.c0, x.c1, nc, top0 + x.lane * (BH + GAP), x.out)).join('')}</div>`
    + `</div></div></div>`;
  const w = $('#tlw');
  if (scroll !== false && ti != null) w.scrollLeft = Math.max(0, ti * DW - (sm ? 2 : 4) * DW);
  // clic en el fondo de un día
  w.querySelector('.tlb').addEventListener('click', ev => {
    if (ev.target.closest('[data-id]')) return;
    const r = w.querySelector('.tlb').getBoundingClientRect(); const c = Math.floor((ev.clientX - r.left) / DW);
    if (cols[c] != null) openDay(cols[c]);
  });
}

function renderCal(scroll) {
  SP.clear();
  document.querySelectorAll('#viewSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === UI.view));
  if (UI.view === 'linea') renderTimeline(scroll); else renderMonth();
  renderChips();
}

/* ================= chips de filtro + leyenda ================= */
function renderChips() {
  $('#chips').innerHTML = (filtering() ? `<button class="chip x" data-clear>Quitar filtros</button>` : '')
    + (F.prio ? `<button class="chip on" data-prio="${F.prio}" style="--c:${PR[F.prio].c}"><i class="pd" style="--p:${PR[F.prio].c}"></i>Prioridad ${PR[F.prio].n.toLowerCase()} ✕</button>` : '')
    + `<label class="chip${F.line ? ' on' : ''}" style="--c:var(--ink2)">${ico('layers')}<select id="lineSel"><option value="">Todas las líneas</option>${Object.entries(LINES).map(([k, v]) => `<option value="${k}"${F.line === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`
    + AREA_ORDER.map(k => `<button class="chip${F.areas.has(k) ? ' on' : ''}" data-area="${k}" style="--c:${A[k].c}">${ico(k)}${A[k].n}</button>`).join('');
  $('#lineSel').onchange = e => { F.line = e.target.value; renderAll(); };
}
$('#legend').innerHTML = `<span><i class="p"></i>Pendiente</span><span><i class="c"></i>En curso</span><span><i class="h"></i>Hecho</span><span><i class="m"></i>Junta / curso (línea pequeña)</span><span><i class="pd" style="--p:${PR.alta.c};width:8px;height:8px"></i><i class="pd" style="--p:${PR.media.c};width:8px;height:8px"></i><i class="pd" style="--p:${PR.baja.c};width:8px;height:8px"></i>Prioridad</span>`;

/* ================= tablero ================= */
function openPhases() { const out = []; for (const it of DB.items) it.ph.forEach((p, i) => { if (OPEN(p.st)) out.push({it, p, i}); }); return out; }
function liHTML(x, opts = {}) {
  const a = A[x.p.a] || A.docs, done = !OPEN(x.p.st);
  const sub = opts.sub ?? `${a.n}${x.it.ph.length > 1 ? ' · ' + esc(x.p.t || '') : ''}${x.it.line !== 'general' ? ' · ' + LINES[x.it.line] : ''}`;
  return `<div class="li${done ? ' dn' : ''}" data-id="${x.it.id}" style="--c:${a.c}"><span class="ic">${ico(x.p.a)}</span>`
    + `<span class="t"><b>${esc(x.it.t)}</b><small>${sub}</small></span>`
    + (opts.late ? `<span class="late">${opts.late}</span>` : '')
    + (!done && !isMark(x.it) ? `<i class="pd" style="--p:${PR[x.it.prio]?.c || PR.media.c}"></i>` : '')
    + (opts.check && !done ? `<button class="ck" data-done="${x.it.id}:${x.i}" title="Marcar fase como hecha">${ico('ok')}</button>` : '') + `</div>`;
}
function renderDash() {
  const T = TODAY, op = openPhases();
  $('#sub').textContent = `${DIAL[dow(T)]} ${dd(T)} de ${MES[mo(T)]}`;
  // hoy
  const todays = [];
  for (const it of DB.items) it.ph.forEach((p, i) => { if (dn(p.s) <= T && T <= dn(p.e)) todays.push({it, p, i}); });
  todays.sort((a, b) => (OPEN(a.p.st) ? 0 : 1) - (OPEN(b.p.st) ? 0 : 1) || (isMark(a.it) ? 0 : 1) - (isMark(b.it) ? 0 : 1) || 'abc'.indexOf(a.it.prio[0]) - 'abc'.indexOf(b.it.prio[0]));
  const tom = nextWork(T), tomN = op.filter(x => dn(x.p.s) === tom).length;
  const wTodayList = todays.length ? todays.slice(0, 8).map(x => liHTML(x, {check: true, sub: isMark(x.it) ? `${A[x.p.a].n}${x.p.h ? ' · ' + x.p.h : ''}` : undefined})).join('') + (todays.length > 8 ? `<div class="empty">+${todays.length - 8} más · toca el día en el calendario</div>` : '') : `<div class="empty">Nada programado para hoy.</div>`;
  // semáforo
  const openItems = DB.items.filter(it => !isMark(it) && OPEN(stOf(it)));
  const cnt = k => openItems.filter(it => it.prio === k).length;
  // progreso semanal
  const wk0 = T - dow(T);
  const wkDone = k => DB.items.reduce((n, it) => n + it.ph.filter(p => p.st === 'hecho' && dn(p.e) >= wk0 - 7 * k && dn(p.e) < wk0 - 7 * k + 7).length, 0);
  const thisWeek = DB.items.flatMap(it => it.ph.filter(p => dn(p.e) >= wk0 && dn(p.s) <= wk0 + 6 && !A[p.a]?.mark));
  const pct = thisWeek.length ? Math.round(thisWeek.filter(p => p.st === 'hecho').length / thisWeek.length * 100) : 0;
  const hist = [7, 6, 5, 4, 3, 2, 1, 0].map(k => wkDone(k)), hmax = Math.max(1, ...hist);
  const R = 30, C = 2 * Math.PI * R;
  // atrasadas / próximos
  const late = op.filter(x => dn(x.p.e) < T && !A[x.p.a]?.mark).sort((a, b) => 'abc'.indexOf(a.it.prio[0]) - 'abc'.indexOf(b.it.prio[0]) || dn(b.p.e) - dn(a.p.e));
  const next = op.filter(x => dn(x.p.s) > T && dn(x.p.s) <= T + 7).sort((a, b) => dn(a.p.s) - dn(b.p.s));
  const areaCount = k => op.filter(x => x.p.a === k).length;

  $('#dash').innerHTML =
    `<div class="w glass today w2"><h3>${ico('sun')}Hoy<span class="n">${tomN ? `mañana: ${tomN}` : ''}</span></h3>`
      + `<div class="big"><b>${dd(T)}</b><span>${DIAL[dow(T)]}</span><em>${todays.filter(x => OPEN(x.p.st)).length} por hacer</em></div>${wTodayList}</div>`
    + `<div class="w glass wl"><h3>${ico('alert')}Prioridad</h3><div class="light"><div class="tl">`
      + ['alta', 'media', 'baja'].map(k => `<button class="${cnt(k) ? 'lit' : ''}${F.prio === k ? ' on' : ''}" data-prio="${k}" style="--p:${PR[k].c}" title="Ver prioridad ${PR[k].n.toLowerCase()}">${cnt(k)}</button>`).join('')
      + `</div><div class="lg">${['alta', 'media', 'baja'].map(k => `<div><b>${cnt(k)}</b>${PR[k].n}</div>`).join('')}</div></div></div>`
    + `<div class="w glass wp"><h3>${ico('bolt')}Esta semana</h3><div class="ring"><svg viewBox="0 0 76 76"><circle cx="38" cy="38" r="${R}" fill="none" stroke="var(--fill2)" stroke-width="9"/><circle cx="38" cy="38" r="${R}" fill="none" stroke="#34c759" stroke-width="9" stroke-linecap="round" stroke-dasharray="${C * pct / 100} ${C}" transform="rotate(-90 38 38)"/></svg>`
      + `<div><div class="pc">${pct}%</div><small>${thisWeek.filter(p => p.st === 'hecho').length} de ${thisWeek.length} fases</small></div></div>`
      + `<div class="wk8">${hist.map((v, k) => `<i class="${k === 7 ? 'cur' : ''}" style="height:${Math.max(6, v / hmax * 100)}%" title="${v} hechas"></i>`).join('')}</div><div class="wk8l">${hist.map((v, k) => `<span>${k === 7 ? 'hoy' : v}</span>`).join('')}</div></div>`
    + `<div class="w glass wa"><h3>${ico('grid')}Pendientes por área<span class="n">${op.length} fases abiertas</span></h3><div class="areas">`
      + AREA_ORDER.map(k => { const n = areaCount(k); return `<button class="ar${F.areas.has(k) ? ' on' : ''}${F.areas.size && !F.areas.has(k) ? ' off' : ''}" data-area="${k}" style="--c:${A[k].c}"><span class="ai">${ico(k)}</span><span>${A[k].n}</span><em class="${n ? '' : 'z'}">${n}</em></button>`; }).join('')
      + `</div></div>`
    + `<div class="w glass wo two"><h3>${ico('alert')}Atrasadas<span class="n">${late.length}</span></h3>${late.length ? late.slice(0, 5).map(x => liHTML(x, {check: true, late: `${T - dn(x.p.e)} d`})).join('') + (late.length > 5 ? `<button class="li" data-late style="justify-content:center;color:var(--ink2);font-weight:600;width:100%">Ver las ${late.length}</button>` : '') : '<div class="empty">Al día ✓</div>'}</div>`
    + `<div class="w glass wn two"><h3>${ico('cal')}Próximos 7 días<span class="n">${next.length}</span></h3>${next.length ? next.slice(0, 5).map(x => liHTML(x, {sub: `${DIA[dow(dn(x.p.s))]} ${dd(dn(x.p.s))} · ${A[x.p.a].n}${x.p.h ? ' · ' + x.p.h : ''}`})).join('') : '<div class="empty">Sin pendientes programados.</div>'}</div>`;
}

/* ================= post-its ================= */
function renderNotes() {
  const mon = MES[mo(TODAY)].slice(0, 3);
  $('#notesH').innerHTML = `${ico('note')}Post-its<span class="n">${DB.notes.length}</span>`;
  $('#notes').innerHTML = DB.notes.map(n => {
    let b = esc(n.b);
    if (n.rot) b = b.replace(new RegExp(`(${mon[0].toUpperCase() + mon.slice(1)} [A-Za-zÁÉÍÓÚáéíóú]+)`), '<mark>$1</mark>');
    return `<div class="pi" data-note="${n.id}" data-c="${n.c || 'yellow'}"><b>${esc(n.t)}</b><p>${b}</p></div>`;
  }).join('') + `<button class="pi add" data-note="+">${ico('plus')}</button>`;
}

/* ================= tooltip ================= */
const tip = $('#tip');
const hover = matchMedia('(hover:hover) and (pointer:fine)').matches;
function tipHTML(it) {
  const st = stOf(it), [s, e] = span(it);
  return `<h4>${esc(it.t)}</h4><div class="meta"><span class="mt">${fmtR(s, e)}</span>${it.line !== 'general' ? `<span class="mt">${LINES[it.line]}</span>` : ''}`
    + (!isMark(it) ? `<span class="mt"><i class="pd" style="--p:${PR[it.prio]?.c}"></i>${PR[it.prio]?.n}</span>` : '') + `<span class="mt">${ST[st]}</span>${it.src === 'notion' ? '<span class="mt">Notion</span>' : ''}</div>`
    + (it.ph.length > 1 ? `<div class="pbar"><i style="width:${doneFrac(it) * 100}%"></i></div>` : '')
    + `<div class="phs">${it.ph.map(p => { const a = A[p.a] || A.docs; return `<div class="phl ${p.st}" style="--c:${a.c}"><span class="ic">${ico(p.a)}</span><span class="tx">${esc(it.ph.length > 1 || !p.t || p.t === it.t ? (p.t && p.t !== it.t ? p.t : a.n) : p.t)}</span><span class="dt">${fmtR(dn(p.s), dn(p.e))}${p.h ? ' · ' + esc(p.h) : ''}</span><span class="sb">${ST[p.st] || ''}</span></div>`; }).join('')}</div>`
    + (it.note ? `<p class="nt">${esc(it.note)}</p>` : '');
}
if (hover) {
  document.addEventListener('mouseover', ev => {
    const el = ev.target.closest('.bar,.mk,.tmk,.li[data-id]'); if (!el) { tip.classList.remove('on'); return; }
    const it = byId(el.dataset.id); if (!it) return;
    tip.innerHTML = tipHTML(it); tip.classList.add('on');
  });
  document.addEventListener('mousemove', ev => {
    if (!tip.classList.contains('on')) return;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = ev.clientX + 16, y = ev.clientY + 18;
    if (x + w > innerWidth - 10) x = ev.clientX - w - 16;
    if (y + h > innerHeight - 10) y = ev.clientY - h - 14;
    tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
  });
}

/* ================= hoja (sheet) ================= */
const sw = $('#sw'), sh = $('#sh');
let EDIT = null, EDIT_NEW = false;
function showSheet(html) { tip.classList.remove('on'); sh.innerHTML = `<div class="grab"></div>` + html; sw.classList.add('on'); sh.scrollTop = 0; }
function closeSheet() { sw.classList.remove('on'); EDIT = null; }
sw.addEventListener('click', ev => { if (ev.target === sw) closeSheet(); });
addEventListener('keydown', ev => { if (ev.key === 'Escape') closeSheet(); });

function newItem(day, kind) {
  const d = ds(day ?? (dow(TODAY) > 4 ? nextWork(TODAY) : TODAY));
  if (kind === 'junta' || kind === 'curso') return {id: 'u' + Date.now().toString(36), t: kind === 'junta' ? 'Junta' : 'Curso Workday', line: 'general', prio: 'media', src: 'app', ph: [{a: kind, s: d, e: d, t: '', st: 'pendiente', h: kind === 'junta' ? '10:00' : ''}]};
  return {id: 'u' + Date.now().toString(36), t: '', line: 'general', prio: 'media', src: 'app', ph: [{a: 'diseno', s: d, e: d, t: '', st: 'pendiente'}]};
}
function openItem(id, preset) {
  const it = id ? byId(id) : preset;
  if (!it) return;
  EDIT = clone(it); EDIT_NEW = !id; renderForm();
}
function renderForm() {
  const it = EDIT, st = stOf(it);
  const opts = sel => AREA_ORDER.concat('libre').map(k => `<option value="${k}"${k === sel ? ' selected' : ''}>${A[k].n}</option>`).join('');
  showSheet(`<div class="shh"><h3>${EDIT_NEW ? 'Nueva tarea' : 'Tarea'}</h3>${!EDIT_NEW ? `<span class="mt">${ST[st]}${it.ph.length > 1 ? ` · ${Math.round(doneFrac(it) * 100)}%` : ''}</span>` : ''}<button class="cb" data-close style="background:var(--fill)">${ico('x')}</button></div>`
    + `<label class="fld"><input class="inp ttl" data-f="t" value="${esc(it.t)}" placeholder="¿Qué hay que hacer?" ${EDIT_NEW ? 'autofocus' : ''}></label>`
    + `<div class="row2"><label class="fld"><span>Línea</span><select class="inp" data-f="line">${Object.entries(LINES).map(([k, v]) => `<option value="${k}"${it.line === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`
    + `<div class="fld"><span>Prioridad</span><div class="pri">${['alta', 'media', 'baja'].map(k => `<button type="button" data-pr="${k}" class="${it.prio === k ? 'on' : ''}" style="--p:${PR[k].c}"><i class="pd" style="--p:${PR[k].c}"></i>${PR[k].n}</button>`).join('')}</div></div></div>`
    + `<div class="fld"><span>Fases · una sola línea en el calendario, dividida por fase</span><div class="phe">`
    + it.ph.map((p, i) => { const a = A[p.a] || A.docs; return `<div class="pr" style="--c:${a.c}"><label class="asel" title="${a.n}">${ico(p.a)}<select data-ph="${i}" data-k="a">${opts(p.a)}</select></label>`
      + `<input data-ph="${i}" data-k="t" value="${esc(p.t || '')}" placeholder="${a.n}">`
      + `<button type="button" class="stb ${p.st}" data-cyc="${i}">${ST[p.st] || 'Pendiente'}</button>`
      + `<button type="button" class="rm" data-rm="${i}" title="Quitar fase" ${it.ph.length < 2 ? 'hidden' : ''}>${ico('x')}</button>`
      + `<div class="dts"><input type="date" data-ph="${i}" data-k="s" value="${p.s}"><span>→</span><input type="date" data-ph="${i}" data-k="e" value="${p.e || p.s}">${a.mark ? `<input type="time" data-ph="${i}" data-k="h" value="${p.h || ''}">` : ''}</div></div>`; }).join('')
    + `</div><div class="qa"><button type="button" data-add="fase">${ico('plus')}Fase</button>`
    + `<button type="button" data-add="pieza" style="--c:${A.diseno.c}">${ico('diseno')}Pieza: diseño → impresión → implementación</button>`
    + `<button type="button" data-add="junta" style="--c:${A.junta.c}">${ico('junta')}Junta Teams</button>`
    + `<button type="button" data-add="curso" style="--c:${A.curso.c}">${ico('curso')}Curso Workday</button></div></div>`
    + `<label class="fld"><span>Notas</span><textarea class="inp" data-f="note" placeholder="Detalles, con quién, números de PO…">${esc(it.note || '')}</textarea></label>`
    + `<div class="ft">${!EDIT_NEW ? `<button type="button" class="btn del" data-delete>${ico('x')} Borrar</button>` : ''}<button type="button" class="btn" data-close>Cancelar</button><button type="button" class="btn pri2" data-save>Guardar</button></div>`);
  if (EDIT_NEW) setTimeout(() => sh.querySelector('.ttl')?.focus(), 250);
}
sh.addEventListener('input', ev => {
  const t = ev.target; if (!EDIT) return;
  if (t.dataset.f) EDIT[t.dataset.f] = t.value;
  if (t.dataset.ph != null) {
    const p = EDIT.ph[+t.dataset.ph], k = t.dataset.k;
    p[k] = t.value;
    if (k === 's' && (!p.e || p.e < p.s)) { p.e = p.s; const e = sh.querySelector(`[data-ph="${t.dataset.ph}"][data-k="e"]`); if (e) e.value = p.e; }
    if (k === 'a') { if (A[p.a]?.mark) p.e = p.s; renderForm(); }
  }
});
sh.addEventListener('click', ev => {
  const b = ev.target.closest('button,[data-id],[data-note]'); if (!b) return;
  if (b.hasAttribute('data-close')) return closeSheet();
  // hoja de día / lista → abrir tarea
  if (b.dataset.id && !EDIT) return openItem(b.dataset.id);
  if (b.dataset.newday) return openItem(null, newItem(+b.dataset.newday));
  if (b.dataset.opt) return optAction(b.dataset.opt);
  if (b.dataset.nc) { sh.querySelectorAll('.cols button').forEach(x => x.classList.toggle('on', x === b)); return; }
  if (b.hasAttribute('data-nsave')) return saveNote(b.dataset.nsave);
  if (b.hasAttribute('data-ndel')) { DB.notes = DB.notes.filter(n => n.id !== b.dataset.ndel); if (!DB.del.includes(b.dataset.ndel)) DB.del.push(b.dataset.ndel); save(); renderNotes(); return closeSheet(); }
  if (b.dataset.done) { markDone(b.dataset.done); const li = b.closest('.li'); li?.classList.add('dn'); b.remove(); return; }
  if (!EDIT) return;
  if (b.dataset.pr) { EDIT.prio = b.dataset.pr; sh.querySelectorAll('[data-pr]').forEach(x => x.classList.toggle('on', x === b)); return; }
  if (b.dataset.cyc != null) { const p = EDIT.ph[+b.dataset.cyc]; p.st = ST_CYCLE[(ST_CYCLE.indexOf(p.st) + 1) % ST_CYCLE.length]; delete p.ns; return renderForm(); }
  if (b.dataset.rm != null) { EDIT.ph.splice(+b.dataset.rm, 1); return renderForm(); }
  if (b.dataset.add) {
    const lastE = EDIT.ph.length ? Math.max(...EDIT.ph.map(p => dn(p.e || p.s))) : TODAY;
    const k = b.dataset.add;
    if (k === 'fase') { const s = nextWork(lastE); EDIT.ph.push({a: 'implementacion', s: ds(s), e: ds(s), t: '', st: 'pendiente'}); }
    if (k === 'pieza') {
      const base = EDIT.ph.length === 1 && !EDIT.ph[0].t ? dn(EDIT.ph[0].s) : nextWork(lastE);
      if (EDIT.ph.length === 1 && !EDIT.ph[0].t) EDIT.ph = [];
      const d1 = workAdd(base, 4), s2 = nextWork(d1), s3 = nextWork(s2), d3 = workAdd(s3, 2);
      EDIT.ph.push({a: 'diseno', s: ds(workAdd(base, 1)), e: ds(d1), t: 'Diseño', st: 'pendiente'}, {a: 'impresion', s: ds(s2), e: ds(s2), t: 'Impresión 3D', st: 'pendiente'}, {a: 'implementacion', s: ds(s3), e: ds(d3), t: 'Implementación', st: 'pendiente'});
    }
    if (k === 'junta' || k === 'curso') { const d = EDIT.ph.length ? EDIT.ph[0].s : ds(TODAY); EDIT.ph.push({a: k, s: d, e: d, t: k === 'junta' ? 'Junta Teams' : 'Curso Workday', st: 'pendiente', h: k === 'junta' ? '10:00' : ''}); }
    return renderForm();
  }
  if (b.hasAttribute('data-save')) {
    EDIT.t = EDIT.t.trim() || EDIT.ph[0]?.t || A[EDIT.ph[0]?.a]?.n || 'Sin título';
    EDIT.ph.forEach(p => { if (!p.e || p.e < p.s) p.e = p.s; if (!p.t) p.t = ''; });
    EDIT.ph.sort((a, b2) => a.s.localeCompare(b2.s));
    if (EDIT_NEW) DB.items.push(EDIT); else DB.items[DB.items.findIndex(i => i.id === EDIT.id)] = EDIT;
    save(); closeSheet(); renderAll(false); return;
  }
  if (b.hasAttribute('data-delete')) {
    if (!confirm(`¿Borrar "${EDIT.t}"?`)) return;
    DB.items = DB.items.filter(i => i.id !== EDIT.id); if (!DB.del.includes(EDIT.id)) DB.del.push(EDIT.id);
    save(); closeSheet(); renderAll(false);
  }
});

function markDone(key) {
  const [id, i] = key.split(':'), it = byId(id); if (!it) return;
  it.ph[+i].st = 'hecho'; delete it.ph[+i].ns; save(); renderAll(false);
}
function openDay(d) {
  const rows = [];
  for (const it of DB.items) { if (!pass(it)) continue; it.ph.forEach((p, i) => { if (dn(p.s) <= d && d <= dn(p.e)) rows.push({it, p, i}); }); }
  rows.sort((a, b) => (isMark(a.it) ? 0 : 1) - (isMark(b.it) ? 0 : 1) || (OPEN(a.p.st) ? 0 : 1) - (OPEN(b.p.st) ? 0 : 1));
  showSheet(`<div class="shh"><h3 style="text-transform:capitalize">${DIAL[dow(d)]} ${dd(d)} de ${MES[mo(d)]}</h3><button class="cb" data-close style="background:var(--fill)">${ico('x')}</button></div>`
    + (rows.length ? rows.map(x => liHTML(x, {sub: `${A[x.p.a].n}${x.it.ph.length > 1 ? ' · ' + esc(x.p.t || '') : ''}${x.p.h ? ' · ' + x.p.h : ''} · ${ST[x.p.st]}`})).join('') : '<div class="empty">Nada este día.</div>')
    + `<div class="ft" style="margin-top:14px"><button class="btn pri2" data-newday="${d}">${'+ Agregar en este día'}</button></div>`);
}
function openLate() {
  const late = openPhases().filter(x => dn(x.p.e) < TODAY && !A[x.p.a]?.mark).sort((a, b) => dn(a.p.e) - dn(b.p.e));
  showSheet(`<div class="shh"><h3>Atrasadas · ${late.length}</h3><button class="cb" data-close style="background:var(--fill)">${ico('x')}</button></div>`
    + `<p class="empty" style="margin-top:-6px">Marca ✓ lo que ya quedó, o abre la tarea para moverle la fecha.</p>`
    + (late.length ? late.map(x => liHTML(x, {check: true, late: fmt(dn(x.p.e))})).join('') : '<div class="empty">Al día ✓</div>'));
}

/* ---- post-its ---- */
const NCOL = ['yellow', 'blue', 'green', 'pink', 'purple', 'gray'];
function openNote(id) {
  const n = id === '+' ? {id: 'n' + Date.now().toString(36), t: '', b: '', c: 'yellow', _new: true} : DB.notes.find(x => x.id === id);
  if (!n) return;
  showSheet(`<div class="shh"><h3>${n._new ? 'Nuevo post-it' : 'Post-it'}</h3><button class="cb" data-close style="background:var(--fill)">${ico('x')}</button></div>`
    + `<div class="cols">${NCOL.map(c => `<button type="button" class="pi-c${c === n.c ? ' on' : ''}" data-nc="${c}" style="--pc:var(--pc-${c})"></button>`).join('')}</div>`
    + `<label class="fld"><input class="inp ttl" id="nT" value="${esc(n.t)}" placeholder="Título"></label>`
    + `<label class="fld"><textarea class="inp" id="nB" rows="8" placeholder="Escribe aquí…">${esc(n.b)}</textarea></label>`
    + `<div class="ft">${!n._new ? `<button type="button" class="btn del" data-ndel="${n.id}">${ico('x')} Borrar</button>` : ''}<button type="button" class="btn" data-close>Cancelar</button><button type="button" class="btn pri2" data-nsave="${n.id}">Guardar</button></div>`);
  sh.dataset.newNote = n._new ? '1' : '';
}
function saveNote(id) {
  const c = sh.querySelector('.cols .on')?.dataset.nc || 'yellow';
  const t = $('#nT').value.trim(), b = $('#nB').value;
  let n = DB.notes.find(x => x.id === id);
  if (!n) { n = {id}; DB.notes.push(n); }
  Object.assign(n, {t: t || 'Nota', b, c}); save(); renderNotes(); closeSheet();
}
document.documentElement.style.cssText += ';--pc-yellow:#fff2a6;--pc-blue:#dbe8ff;--pc-green:#d8f5df;--pc-pink:#ffdde9;--pc-purple:#ebe0ff;--pc-gray:#e2e2e6';

/* ---- ajustes ---- */
function openOpts() {
  showSheet(`<div class="shh"><h3>Ajustes</h3><button class="cb" data-close style="background:var(--fill)">${ico('x')}</button></div>`
    + `<button class="opt" data-opt="weekends" style="width:100%">${ico('cal')}<span>Mostrar fines de semana</span><i class="sw2${UI.weekends ? ' on' : ''}"></i></button>`
    + `<button class="opt" data-opt="hideDone" style="width:100%">${ico('eye')}<span>Ocultar lo terminado</span><i class="sw2${UI.hideDone ? ' on' : ''}"></i></button>`
    + `<button class="opt" data-opt="export" style="width:100%">${ico('dl')}<span>Exportar respaldo (.json)</span></button>`
    + `<button class="opt" data-opt="import" style="width:100%">${ico('ul')}<span>Importar respaldo</span></button>`
    + `<button class="opt" data-opt="reset" style="width:100%;color:#ff3b30">${ico('reset')}<span>Volver a cargar desde Notion (borra cambios)</span></button>`
    + `<p class="empty" style="margin-top:10px">Los cambios se guardan en este dispositivo. Para pasarlos del celular a la compu usa Exportar / Importar.</p>`);
}
function optAction(k) {
  if (k === 'weekends' || k === 'hideDone') { UI[k] = !UI[k]; save(); renderAll(false); return openOpts(); }
  if (k === 'export') {
    const blob = new Blob([JSON.stringify(DB, null, 1)], {type: 'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `agenda-jd-${ds(TODAY)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); return;
  }
  if (k === 'import') return $('#imp').click();
  if (k === 'reset') { if (!confirm('¿Borrar tus cambios y volver a los datos de Notion?')) return; localStorage.removeItem(KEY); DB = load(); Object.assign(DB.ui, UI); save(); location.reload(); }
}
$('#imp').addEventListener('change', async ev => {
  const f = ev.target.files[0]; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (!Array.isArray(d.items)) throw 0; localStorage.setItem(KEY, JSON.stringify(d)); location.reload(); }
  catch (e) { alert('Ese archivo no es un respaldo de la agenda.'); }
  ev.target.value = '';
});

/* ================= eventos globales ================= */
document.addEventListener('click', ev => {
  if (sh.contains(ev.target)) return;
  const t = ev.target;
  const ck = t.closest('[data-done]'); if (ck) { ev.stopPropagation(); return markDone(ck.dataset.done); }
  const ar = t.closest('[data-area]'); if (ar) { const k = ar.dataset.area; F.areas.has(k) ? F.areas.delete(k) : F.areas.add(k); if (ar.closest('#dash')) goCal(); return renderAll(false); }
  const pr = t.closest('[data-prio]'); if (pr) { F.prio = F.prio === pr.dataset.prio ? null : pr.dataset.prio; if (pr.closest('#dash') && F.prio) goCal(); return renderAll(false); }
  if (t.closest('[data-clear]')) { F.areas.clear(); F.prio = null; F.line = ''; return renderAll(false); }
  if (t.closest('[data-late]')) return openLate();
  const it = t.closest('[data-id]'); if (it && !it.closest('#sh')) return openItem(it.dataset.id);
  const nt = t.closest('[data-note]'); if (nt) return openNote(nt.dataset.note);
  const day = t.closest('.day[data-day]'); if (day) return openDay(+day.dataset.day);
});
$('#viewSeg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; UI.view = b.dataset.v; save(); renderCal(); });
$('#prev').innerHTML = ico('l'); $('#next').innerHTML = ico('r');
$('#prev').onclick = () => { if (UI.view === 'linea') { tlStart -= 28; renderCal(false); $('#tlw').scrollLeft = 0; } else { cur.m--; if (cur.m < 0) { cur.m = 11; cur.y--; } renderCal(); } };
$('#next').onclick = () => { if (UI.view === 'linea') { tlStart += 28; renderCal(false); $('#tlw').scrollLeft = 0; } else { cur.m++; if (cur.m > 11) { cur.m = 0; cur.y++; } renderCal(); } };
$('#hoy').onclick = () => { cur = {y: yr(TODAY), m: mo(TODAY)}; tlStart = TODAY - dow(TODAY) - 14; renderCal(); };
$('#optBtn').innerHTML = ico('more'); $('#optBtn').onclick = openOpts;
[$('#addBtn'), $('#addBtn2')].forEach(b => { b.innerHTML = ico('plus'); b.onclick = () => openItem(null, newItem()); });

const TABS = [['tablero', 'Tablero', 'grid'], ['calendario', 'Calendario', 'cal'], ['notas', 'Post-its', 'note']];
function setTab(k) { document.body.dataset.tab = k; UI.tab = k; save(); $('#tabs').innerHTML = TABS.map(([id, n, i]) => `<button data-tab="${id}" class="${id === k ? 'on' : ''}">${ico(i)}${n}</button>`).join(''); if (k === 'calendario') renderCal(); scrollTo(0, 0); }
$('#tabs').addEventListener('click', ev => { const b = ev.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });
function goCal() { if (innerWidth < 1000) setTab('calendario'); else $('#calSec').scrollIntoView({behavior: 'smooth', block: 'start'}); }

function renderAll(scroll) { renderDash(); renderCal(scroll); renderNotes(); }
let lastNarrow = narrow();
addEventListener('resize', () => { if (narrow() !== lastNarrow) { lastNarrow = narrow(); renderCal(); } });
addEventListener('jdtheme', () => {});
setTab(UI.tab || 'tablero');
renderAll();
