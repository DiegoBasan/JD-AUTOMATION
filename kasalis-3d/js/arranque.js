/* Modo "atender la falla": una sola pantalla para arrancar el equipo.
   Une dispensado (ARC, foto) y visión (VIS, foto): dice QUÉ falla, CUÁL de las dos es la culpable y QUÉ mover.
   Trae ejemplos sintéticos (malos y buenos) para ver de un vistazo cada caso sin subir tu foto. */
import {analizar, cargar} from './dispfoto.js';
import {diagnostico, leer, EJ} from './arcdiag.js';
import {analyze, luminance} from './visalgo.js';
import {renderDispCam, VIS_DEFAULTS} from './vision.js';

const $ = id => document.getElementById(id);
const esc = s => String(s??'').replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const REF = {centro:{cx:658.2, cy:506.5}, anchoMed:56};   // referencia fija de la cámara del dispensado
const XR = 2.2, RAD = 425.7, PXMM = RAD/XR, W = 1280, H = 1024, ANCHO = 56;
const norm = a => ((a%360)+360)%360;

/* ¿la falla está al inicio, al final o en medio del arco de la línea de ejemplo? */
function locOf(ang, o){ const rel = norm(ang - o.SA);
  if(rel < 60) return 'ini'; if(rel > o.IA - 60 && rel <= o.IA) return 'fin'; return 'medio'; }

/* ---------- ejemplos sintéticos del dispensado ---------- */
function renderDisp(cfg = {}){
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#141414'; g.fillRect(0,0,W,H);
  const cx = REF.centro.cx + (cfg.dx||0)*PXMM, cy = REF.centro.cy - (cfg.dy||0)*PXMM;
  const ancho = cfg.ancho || ANCHO, en = (a, gaps) => gaps.some(([a0,a1]) => a >= a0 && a <= a1);
  const trazo = (a0, a1, lw) => { g.lineWidth = lw; g.strokeStyle = '#b4b4b4'; g.lineCap = 'butt'; g.beginPath();
    for(let a=a0; a<=a1; a+=0.5){ const t = a*Math.PI/180, x = cx + RAD*Math.cos(t), y = cy - RAD*Math.sin(t); a===a0 ? g.moveTo(x,y) : g.lineTo(x,y); } g.stroke(); };
  // anillo en tramos, sin los huecos
  const gaps = (cfg.gaps||[]).map(([a,b])=>[norm(a),norm(b)]);
  let a = 0; while(a < 360){ if(en(a, gaps)){ a += 0.5; continue; } let b = a; while(b < 360 && !en(b, gaps)) b += 0.5; trazo(a, Math.min(360,b), ancho); a = b + 0.5; }
  (cfg.bolas||[]).forEach(([a0,a1]) => trazo(a0, a1, ancho*1.5));
  return c;
}
const DISP_EJ = {   // ángulos de la línea de ejemplo: SA 270, IA 370
  ini: 290, fin: 260, medio: 95 };
const SC = [
  {id:'bien',   nom:'Todo bien',                 disp:{}, vis:'ok'},
  {id:'ini',    nom:'Hueco al inicio',           disp:{gaps:[[DISP_EJ.ini-10, DISP_EJ.ini+10]]}, vis:'ok'},
  {id:'fin',    nom:'Hueco al final',            disp:{gaps:[[DISP_EJ.fin-10, DISP_EJ.fin+10]]}, vis:'ok'},
  {id:'medio',  nom:'Hueco en medio',            disp:{gaps:[[DISP_EJ.medio-10, DISP_EJ.medio+10]]}, vis:'ok'},
  {id:'bola',   nom:'Bola al final',             disp:{bolas:[[DISP_EJ.fin-12, DISP_EJ.fin+4]]}, vis:'ok'},
  {id:'del',    nom:'Cordón delgado',            disp:{ancho:36}, vis:'ok'},
  {id:'gru',    nom:'Cordón grueso',             disp:{ancho:78}, vis:'ok'},
  {id:'desc',   nom:'Descentrado 0.3 mm a la derecha', disp:{dx:0.3}, vis:'ok'},
  {id:'visgap', nom:'Dispensado bien · visión incompleta', disp:{}, vis:'gap'},
  {id:'visthin',nom:'Dispensado bien · visión poco DELO',  disp:{}, vis:'thin'},
];

/* ---------- evaluación del dispensado ---------- */
function aImg(c){ const g = c.getContext('2d'); return {w: c.width, h: c.height, data: g.getImageData(0,0,c.width,c.height).data}; }
function evalDisp(img, line = EJ){
  const R = analizar(img.getContext ? aImg(img) : img, {XR, buena: REF});
  if(R.error) return {error: R.error};
  const ar = leer(line), o = ar.o, problemas = [], sint = {};
  if(R.huecos.length){ const loc = locOf(R.huecos[0].ang, o); sint.hueco = {loc};
    problemas.push({que: `No cierra el círculo: falta DELO ${loc==='ini'?'al inicio':loc==='fin'?'al final':'en medio'}`}); }
  if(R.bolas.length){ const loc = locOf(R.bolas[0].ang, o); sint.bola = {loc};
    problemas.push({que: `Bola ${loc==='ini'?'al inicio':loc==='fin'?'al final':'en medio'}`}); }
  if(R.grosor==='delgado'){ sint.delgado = true; problemas.push({que:'Cordón delgado'}); }
  if(R.grosor==='grueso'){ sint.grueso = true; problemas.push({que:'Cordón grueso'}); }
  let mover = null;
  if(R.desc && R.desc.mm > 0.1){
    const dir = Math.abs(R.desc.dx) >= Math.abs(R.desc.dy) ? (R.desc.dx > 0 ? 'der' : 'izq') : (R.desc.dy > 0 ? 'arriba' : 'abajo');
    sint.desc = {dir, mm: Math.round(R.desc.mm*10)/10};
    const txt = {der:'la derecha', izq:'la izquierda', arriba:'arriba', abajo:'abajo'}[dir];
    problemas.push({que: `Cordón descentrado ${Math.round(R.desc.mm*10)/10} mm hacia ${txt}`});
    const opp = {der:'izquierda', izq:'derecha', arriba:'abajo', abajo:'arriba'}[dir];
    mover = `Mueve el arco ${Math.round(R.desc.mm*10)/10} mm hacia la ${opp}`;
  }
  const D = diagnostico(line, sint);
  const acciones = (D.cambios||[]).map(c => ({que:c.que, por:c.por}));
  return {R, problemas, acciones, mover, nueva: D.nueva};
}

/* ---------- evaluación de la visión ---------- */
// Parámetros VIS de ejemplo (los que dejó el auto-ajuste con la foto buena de prueba). Si guardaste los tuyos en el Laboratorio, se usan esos.
const VIS_EJ = {ST:31, AMN:11, AMX:16.5, BMN:56.5, BMX:84.5, PMN:4050, PMX:6050, EXP:80, BLUR:0};
function visParams(){ let saved = null; try{ saved = JSON.parse(localStorage.getItem('jd_vislab')||'null'); }catch(e){}
  return {...VIS_DEFAULTS, ...VIS_EJ, LD:0, ...(saved?.V||{})}; }
async function evalVis(src, ps){
  const lum = luminance(src, 1600, 1), V = visParams(), R = analyze(lum.L, lum.w, lum.h, V, ps ?? lum.ps);
  const fallas = R.checks.filter(c=>!c.ok).map(c => c.why || `${c.n} fuera de ${c.a}–${c.b}`);
  return {R, pass: R.pass, fallas, lum};
}
function renderVisCanvas(variant){
  const c = document.createElement('canvas'); renderDispCam(c, {bead:1, variant, pattern:true, grab:true}, {...VIS_DEFAULTS, LD:0}); return c;
}

/* ---------- veredicto y tarjetas ---------- */
function thumb(canvas, label){ const w = 150, k = w/canvas.width; const t = document.createElement('canvas'); t.width = w; t.height = Math.round(canvas.height*k);
  t.getContext('2d').drawImage(canvas, 0, 0, t.width, t.height); t.className = 'arr-th'; const d = document.createElement('div'); d.className='arr-thw'; d.innerHTML = `<small>${esc(label)}</small>`; d.prepend(t); return d; }
function pintar({d, v, titulo, imgs}){
  const out = $('arrRes'); out.innerHTML = '';
  const culpa = d && d.problemas.length ? 'disp' : (v && !v.pass ? 'vis' : null);
  const banner = document.createElement('div'); banner.className = 'arr-bn ' + (culpa ? 'bad' : 'ok');
  banner.innerHTML = culpa === 'disp' ? `<span>✗</span><div><b>NO ARRANCAR · falla el DISPENSADO</b><small>${d.problemas.length} falla${d.problemas.length>1?'s':''} · corrige primero el cordón</small></div>`
    : culpa === 'vis' ? `<span>✗</span><div><b>NO ARRANCAR · falla la VISIÓN</b><small>El dispensado está bien: revisa la visión (Paso 2)</small></div>`
    : `<span>✓</span><div><b>LISTO PARA ARRANCAR</b><small>Dispensado y visión pasan</small></div>`;
  out.append(banner);
  if(titulo){ const t = document.createElement('div'); t.className='arr-tit'; t.textContent = titulo; out.append(t); }
  const row = document.createElement('div'); row.className = 'arr-throw'; imgs.forEach(([c,l]) => row.append(thumb(c,l))); out.append(row);
  if(d){ const card = document.createElement('div'); card.className = 'arr-card ' + (d.problemas.length?'bad':'ok');
    if(d.error) card.innerHTML = `<b>Dispensado</b><p>${esc(d.error)}</p>`;
    else if(!d.problemas.length) card.innerHTML = `<b>Dispensado · ✓ bien</b><p>Cierra el círculo, ancho normal, centrado.</p>`;
    else card.innerHTML = `<b>Dispensado · ✗ falla</b>` + d.problemas.map(p=>`<div class="arr-p">✗ ${esc(p.que)}</div>`).join('') +
      (d.mover ? `<div class="arr-mv">${esc(d.mover)}</div>` : '') +
      d.acciones.map(a=>`<div class="arr-act"><b>${esc(a.por)}</b></div>`).join('') +
      `<details class="arr-det"><summary>Línea nueva (copiar en la máquina)</summary><code>${esc(d.nueva)}</code></details>`;
    out.append(card); }
  if(v){ const card = document.createElement('div'); card.className = 'arr-card ' + (v.pass?'ok':'bad');
    card.innerHTML = v.pass ? `<b>Visión · ✓ pasa</b><p>Todas las medidas dentro de rango.</p>`
      : `<b>Visión · ✗ falla</b>` + v.fallas.map(f=>`<div class="arr-p">✗ ${esc(f)}</div>`).join('') +
        `<div class="arr-act"><b>Ajusta la visión (Paso 2):</b> con una foto buena usa <i>“Esta es buena: auto-ajustar”</i>.</div>`;
    out.append(card); }
}

/* ---------- montaje ---------- */
export function montarArranque(root){
  root.innerHTML = `
  <div class="arr-head"><div><span class="paso">Atender la falla</span><h2>¿Puedo arrancar?</h2>
    <p>Sube la foto del dispensado y, si tienes, la de la visión. Te digo <b>cuál</b> falla y <b>qué mover</b>.</p></div></div>
  <div class="arr-up">
    <label class="arr-btn up">📷 Foto del dispensado<input id="arrFD" type="file" accept="image/*" hidden></label>
    <label class="arr-btn up ghost">📷 Foto de la visión<input id="arrFV" type="file" accept="image/*" hidden></label>
  </div>
  <div id="arrRes" class="arr-res"><div class="arr-ph">Sube una foto o toca un ejemplo para ver qué pasa.</div></div>
  <div class="arr-ej-h">Ejemplos · malos y buenos (sin tu foto)</div>
  <div class="arr-ej" id="arrEj">${SC.map(s=>`<button data-sc="${s.id}">${esc(s.nom)}</button>`).join('')}</div>`;

  let lastDisp = null, lastVis = null;
  async function runSc(s){
    const dc = renderDisp(s.disp), d = evalDisp(dc);
    const vc = renderVisCanvas(s.vis), v = await evalVis(vc, 4);   // 4 = escala de perímetro de las imágenes de ejemplo (igual que el laboratorio)
    pintar({d, v, titulo: 'Ejemplo: ' + s.nom, imgs:[[dc,'Dispensado'],[vc,'Visión']]});
  }
  root.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => runSc(SC.find(x=>x.id===b.dataset.sc)));

  async function fileImg(f){ const url = URL.createObjectURL(f), im = new Image(); await new Promise((ok,no)=>{ im.onload=ok; im.onerror=no; im.src=url; }); return im; }
  $('arrFD').onchange = async e => { const f = e.target.files[0]; e.target.value=''; if(!f) return;
    const img = await cargar(f); const d = evalDisp(img); lastDisp = d;
    const canvas = document.createElement('canvas'); canvas.width = img.w; canvas.height = img.h; canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img.data), img.w, img.h), 0, 0);
    pintar({d, v: lastVis, titulo: 'Tu foto del dispensado', imgs:[[canvas,'Dispensado']]}); };
  $('arrFV').onchange = async e => { const f = e.target.files[0]; e.target.value=''; if(!f) return;
    const im = await fileImg(f), v = await evalVis(im); lastVis = v;
    const canvas = document.createElement('canvas'); canvas.width = v.lum.w; canvas.height = v.lum.h; canvas.getContext('2d').drawImage(im,0,0,v.lum.w,v.lum.h);
    pintar({d: lastDisp, v, titulo: 'Tu foto de la visión', imgs:[[canvas,'Visión']]}); };
}
