/* Escáner DataMatrix: cámara trasera en alta resolución, recorte de la mira, lector zxing-cpp en un Worker (lector.js)
   con varias pasadas por cuadro, y en paralelo el lector nativo del teléfono (BarcodeDetector) cuando existe.
   "Foto en alta" usa la cámara nativa (autoenfoque y resolución completa) y prueba todas las pasadas. */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PASADAS_VIVO = ['normal', 'puntos-600-2', 'global', 'puntos-900-2', 'ruido', 'puntos-450-1', 'puntos-600-2c'];
const v = $('v'), ov = $('ov'), octx = ov.getContext('2d');
const lienzo = document.createElement('canvas'), lctx = lienzo.getContext('2d', { willReadFrequently: true });

/* ---------- lector en segundo plano ---------- */
const lector = new Worker('lector.js');
let listo = false, ocupado = false, sigId = 1;
const pend = new Map();
lector.onmessage = ({data}) => {
  if(data.listo){ listo = true; return; }
  const cb = pend.get(data.id); pend.delete(data.id); cb && cb(data);
};
lector.onerror = e => estado('No se pudo cargar el lector: ' + (e.message || 'error'));
function leer(g, w, h, opt = {}){
  return new Promise(res => { const id = sigId++; pend.set(id, res); lector.postMessage({ id, g: g.buffer, w, h, ...opt }, [g.buffer]); });
}
function gris(img){ const d = img.data, g = new Uint8ClampedArray(img.width * img.height);
  for(let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j+1] * 150 + d[j+2] * 29) >> 8; return g; }

/* ---------- cámara ---------- */
let stream = null, track = null, camaras = [], camIdx = -1, nativo = null;
const estado = t => { $('est').textContent = t; };
async function iniciar(deviceId){
  if(!navigator.mediaDevices?.getUserMedia) return sinCamara();
  if(stream) stream.getTracks().forEach(t => t.stop());
  const video = deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: 'environment' } };
  try{
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...video, width: { ideal: 3840 }, height: { ideal: 2160 }, frameRate: { ideal: 30 } } });
  }catch(e){
    try{ stream = await navigator.mediaDevices.getUserMedia({ audio: false, video }); }
    catch(e2){ return sinCamara(e2); }
  }
  if(!abierto){ stream.getTracks().forEach(t => t.stop()); stream = null; return; }   // se cerró mientras pedía permiso
  v.srcObject = stream; await v.play().catch(() => {});
  track = stream.getVideoTracks()[0];
  const cap = track.getCapabilities ? track.getCapabilities() : {};
  const adv = [];
  if(cap.focusMode?.includes('continuous')) adv.push({ focusMode: 'continuous' });
  if(cap.exposureMode?.includes('continuous')) adv.push({ exposureMode: 'continuous' });
  if(adv.length) track.applyConstraints({ advanced: adv }).catch(() => {});
  $('luz').hidden = !cap.torch; $('luz').classList.remove('on');
  if(cap.zoom && cap.zoom.max > cap.zoom.min){ const z = $('zoom'); z.min = cap.zoom.min; z.max = Math.min(cap.zoom.max, 10); z.step = cap.zoom.step || 0.1; z.value = track.getSettings().zoom || cap.zoom.min; $('zv').textContent = (+z.value).toFixed(1) + '×'; $('zoomBox').hidden = false; }
  else $('zoomBox').hidden = true;
  if(!camaras.length){ try{ camaras = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); }catch{} }
  const s = track.getSettings(); estado(`Apunta al código · ${s.width || '?'}×${s.height || '?'}`);
  ajustarOverlay();
}
function sinCamara(e){
  $('cam').insertAdjacentHTML('beforeend', `<div class="aviso"><div><b>No se pudo abrir la cámara</b>${esc(e && e.name === 'NotAllowedError' ? 'Da permiso de cámara a esta página en la configuración del navegador.' : 'Usa "Foto en alta" o "Imagen" para leer desde una foto.')}<br><button onclick="this.closest('.aviso').remove(); document.getElementById('abrir').click()">Intentar otra vez</button></div></div>`);
  estado('Sin cámara');
}
async function prepararNativo(){
  if(!('BarcodeDetector' in window)) return;
  try{ const f = await BarcodeDetector.getSupportedFormats(); if(f.includes('data_matrix')) nativo = new BarcodeDetector({ formats: ['data_matrix'] }); }catch{}
}

/* ---------- mira → recorte en píxeles del video (object-fit: cover) ---------- */
function roiVideo(){
  const vw = v.videoWidth, vh = v.videoHeight; if(!vw) return null;
  const r = v.getBoundingClientRect(), m = $('mira').getBoundingClientRect();
  const k = Math.max(r.width / vw, r.height / vh), dx = (r.width - vw * k) / 2, dy = (r.height - vh * k) / 2;
  const pad = 0.12;   // un poco más que la mira, por si el código se sale
  let x = (m.left - r.left - dx) / k, y = (m.top - r.top - dy) / k, w = m.width / k, h = m.height / k;
  x -= w * pad; y -= h * pad; w *= 1 + 2 * pad; h *= 1 + 2 * pad;
  x = Math.max(0, x); y = Math.max(0, y); w = Math.min(vw - x, w); h = Math.min(vh - y, h);
  return { x, y, w, h, k, dx, dy, rl: r.left, rt: r.top };
}
function ajustarOverlay(){ ov.width = ov.clientWidth * devicePixelRatio; ov.height = ov.clientHeight * devicePixelRatio; }
addEventListener('resize', ajustarOverlay);
function dibujar(pos, roi, escala = 1){   // polígono del código encontrado sobre la vista
  octx.clearRect(0, 0, ov.width, ov.height); if(!pos || !roi) return;
  const p = pos.map(q => ({ x: ((roi.x + q.x * escala) * roi.k + roi.dx) * devicePixelRatio, y: ((roi.y + q.y * escala) * roi.k + roi.dy) * devicePixelRatio }));
  octx.lineWidth = 5 * devicePixelRatio; octx.strokeStyle = '#12A594'; octx.fillStyle = 'rgba(18,165,148,.25)';
  octx.beginPath(); p.forEach((q, i) => i ? octx.lineTo(q.x, q.y) : octx.moveTo(q.x, q.y)); octx.closePath(); octx.fill(); octx.stroke();
  setTimeout(() => octx.clearRect(0, 0, ov.width, ov.height), 1200);
}

/* ---------- ciclo en vivo ---------- */
let abierto = false, pausado = false, paso = 0, vueltas = 0, intentos = 0, ultimo = { t: '', at: 0 };
const MAX_LADO = 1400;
async function cuadro(){
  if(abierto && !pausado && listo && !ocupado && v.readyState >= 2){
    const mira = roiVideo();
    // 2 de cada 3 cuadros: solo la mira (más detalle); 1 de cada 3: toda la toma (por si el código quedó más grande que la mira)
    const roi = mira && (vueltas++ % 3 === 2) ? { ...mira, x: 0, y: 0, w: v.videoWidth, h: v.videoHeight } : mira;
    if(roi && roi.w > 20){
      ocupado = true;
      const f = Math.min(1, MAX_LADO / Math.max(roi.w, roi.h));
      lienzo.width = Math.round(roi.w * f); lienzo.height = Math.round(roi.h * f);
      lctx.drawImage(v, roi.x, roi.y, roi.w, roi.h, 0, 0, lienzo.width, lienzo.height);
      const g = gris(lctx.getImageData(0, 0, lienzo.width, lienzo.height));
      const pas = roi.w === v.videoWidth ? PASADAS_VIVO[(paso++ >> 1) % 4] : PASADAS_VIVO[paso++ % PASADAS_VIVO.length];
      const r = await leer(g, lienzo.width, lienzo.height, { pasadas: [pas] });
      ocupado = false; intentos++;
      if(intentos % 15 === 0 && !pausado) estado(intentos > 90 ? 'Acércate, usa la linterna o "Foto en alta"' : 'Buscando… mantén el código dentro del cuadro');
      if(r.res?.length) encontrado(r.res[0], roi, 1 / f, r.ms);
    }
  }
  requestAnimationFrame(cuadro);
}
let nativoOcupado = false;
setInterval(async () => {   // lector nativo (Android: muy bueno con DataMatrix)
  if(!abierto || !nativo || pausado || nativoOcupado || v.readyState < 2) return;
  nativoOcupado = true;
  try{ const r = await nativo.detect(v); if(r.length){ const c = r[0]; const roi = { x: 0, y: 0, k: roiVideo()?.k || 1, dx: roiVideo()?.dx || 0, dy: roiVideo()?.dy || 0 };
    encontrado({ text: c.rawValue, bytes: null, pos: c.cornerPoints, pasada: 'nativo', formato: 'DataMatrix' }, roi, 1, 0); } }catch{}
  nativoOcupado = false;
}, 180);

/* ---------- resultado ---------- */
let ctxAudio;
function pitido(){ try{ ctxAudio ||= new AudioContext(); const o = ctxAudio.createOscillator(), g = ctxAudio.createGain(); o.frequency.value = 1760; g.gain.value = .08; o.connect(g); g.connect(ctxAudio.destination); o.start(); o.stop(ctxAudio.currentTime + .09); }catch{} }
function encontrado(r, roi, escala, ms){
  if(r.text === ultimo.t && Date.now() - ultimo.at < 3000) return;
  ultimo = { t: r.text, at: Date.now() };
  dibujar(r.pos, roi, escala); navigator.vibrate?.(60); pitido();
  $('mira').classList.add('ok'); setTimeout(() => $('mira').classList.remove('ok'), 900);
  guardar(r.text);
  intentos = 0;
  if($('cont').checked){ toast('✓ ' + r.text.replace(/\x1d/g, '␝').slice(0, 40)); estado(`Leídos en esta sesión: ${++sesion}`); return; }
  mostrar(r, ms);
}
let sesion = 0;
const AI = { '00':['SSCC',18], '01':['GTIN',14], '02':['GTIN contenido',14], '10':['Lote',0], '11':['Fecha de producción',6], '13':['Fecha de empaque',6], '15':['Consumir antes de',6], '17':['Caducidad',6], '20':['Variante',2], '21':['Número de serie',0], '22':['Variante consumidor',0], '240':['ID adicional',0], '241':['Parte del cliente',0], '250':['Serie secundaria',0], '30':['Cantidad',0], '37':['Cantidad',0], '400':['Orden de compra',0], '90':['Interno',0], '91':['Interno',0], '92':['Interno',0], '93':['Interno',0], '94':['Interno',0], '95':['Interno',0], '96':['Interno',0], '97':['Interno',0], '98':['Interno',0], '99':['Interno',0] };
function gs1(t, id){
  const s = t.replace(/^\x1d/, '');
  if(!(id || '').startsWith(']d2') && !/^\x1d/.test(t)) return null;
  const out = []; let i = 0;
  while(i < s.length){
    const ai = ['4','3','2'].map(n => s.substr(i, +n)).find(k => AI[k]) || s.substr(i, 2);
    const def = AI[ai]; if(!def) return out.length ? out : null;
    i += ai.length; let val;
    if(def[1]){ val = s.substr(i, def[1]); i += def[1]; if(s[i] === '\x1d') i++; }
    else { const j = s.indexOf('\x1d', i); val = s.slice(i, j < 0 ? undefined : j); i = j < 0 ? s.length : j + 1; }
    out.push([ai, def[0], val]);
  }
  return out;
}
const fechaGS1 = v => /^\d{6}$/.test(v) ? `${v.slice(4,6) === '00' ? '' : v.slice(4,6) + '/'}${v.slice(2,4)}/20${v.slice(0,2)}` : v;
function mostrar(r, ms, deHist){
  pausado = true;
  const t = r.text, campos = gs1(t, r.id);
  const visible = esc(t).replace(/\x1d/g, '<span class="gs" title="Separador GS">␝</span>');
  const el = hoja(`<div class="k" style="margin-top:0">Código leído</div><div class="txt">${visible || '<i>vacío</i>'}</div>
    ${campos ? `<div class="k">GS1</div><div class="campos">${campos.map(([ai, n, val]) => `<div><b>(${ai})</b><span>${esc(/^1[1-7]$/.test(ai) ? fechaGS1(val) : val)}<small>${esc(n)}</small></span></div>`).join('')}</div>` : ''}
    <div class="meta">${esc(r.formato || 'DataMatrix')}${r.version ? ' · ' + esc(r.version) : ''} · ${t.length} caracteres · método: ${esc(NOMBRE[r.pasada] || r.pasada)}${ms ? ` · ${ms} ms` : ''}</div>
    <div class="bt"><button data-b="copiar">Copiar</button>${navigator.share ? '<button data-b="compartir">Compartir</button>' : ''}<button class="ok" data-b="otro">${deHist ? 'Escanear' : 'Escanear otro'}</button></div>`,
    e => { const b = e.target.closest('[data-b]')?.dataset.b; if(!b) return;
      if(b === 'copiar') copiar(t.replace(/\x1d/g, '<GS>'));
      if(b === 'compartir') navigator.share({ text: t.replace(/\x1d/g, ' ') }).catch(() => {});
      if(b === 'otro'){ cerrar(); if(!abierto) abrirVentana(); } });
  const cerrar = () => { el.remove(); pausado = false; ultimo.at = Date.now(); estado('Apunta al código'); };
  el.addEventListener('click', e => { if(e.target === el) cerrar(); });
}
const NOMBRE = { historial: 'historial', normal: 'normal', global: 'contraste', ruido: 'quitar ruido', grande: 'ampliado', nativo: 'lector del teléfono' };
Object.assign(NOMBRE, Object.fromEntries(['450-1','600-2','800-2','900-2','1000-1','1000-2','1000-3','1300-3','1400-1','1400-2','1400-3','1200-2'].flatMap(k => [[`puntos-${k}`, 'micropercusión'], [`puntos-${k}c`, 'micropercusión clara']])));
function hoja(html, onClick){ const el = document.createElement('div'); el.className = 'sh'; el.innerHTML = `<div class="pp">${html}</div>`; el.addEventListener('click', e => onClick && onClick(e, el)); document.body.appendChild(el); return el; }
function toast(t){ const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 1600); }
async function copiar(t){ try{ await navigator.clipboard.writeText(t); toast('Copiado'); }catch{ prompt('Copia el texto:', t); } }

/* ---------- historial (solo en este teléfono) ---------- */
const HK = 'jd_dm_hist';
const hist = () => { try{ return JSON.parse(localStorage.getItem(HK) || '[]'); }catch{ return []; } };
function guardar(t){ try{ const h = hist(); h.unshift({ t, f: new Date().toISOString() }); localStorage.setItem(HK, JSON.stringify(h.slice(0, 300))); }catch{} pintarLista(); }
function pintarLista(){
  const h = hist();
  $('lista').innerHTML = h.slice(0, 50).map((x, i) => `<div class="h" data-i="${i}"><span>${esc(x.t.replace(/\x1d/g, '␝'))}</span><small>${new Date(x.f).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></div>`).join('') || '<div class="vacio">Todavía no has leído códigos. Los que leas aparecen aquí (solo en este teléfono).</div>';
  $('csv').hidden = $('borrar').hidden = !h.length;
}
$('lista').onclick = e => { const i = e.target.closest('[data-i]'); if(i){ const x = hist()[+i.dataset.i]; mostrar({ text: x.t, pasada: 'historial' }, 0, true); } };
$('csv').onclick = () => { const h = hist(); const s = 'Fecha,Codigo\r\n' + h.map(x => `"${x.f}","${x.t.replace(/\x1d/g, '<GS>').replace(/"/g, '""')}"`).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + s], { type: 'text/csv' })); a.download = `datamatrix-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); };
$('borrar').onclick = () => { if(confirm('¿Borrar todo el historial de este teléfono?')){ localStorage.removeItem(HK); pintarLista(); } };

/* ---------- ventana de la cámara ---------- */
function abrirVentana(){ $('win').hidden = false; abierto = true; pausado = false; intentos = 0; ajustarOverlay(); iniciar(camaras[camIdx]?.deviceId); }
function cerrarVentana(){ $('win').hidden = true; abierto = false; stream?.getTracks().forEach(t => t.stop()); stream = null; $('cam').querySelector('.aviso')?.remove(); }
$('abrir').onclick = abrirVentana;
$('cerrar').onclick = cerrarVentana;
$('win').addEventListener('click', e => { if(e.target === $('win')) cerrarVentana(); });

/* ---------- foto / imagen: todas las pasadas sobre la imagen completa y recortes ---------- */
async function desdeArchivo(file){
  if(!file) return;
  pausado = true; estado('Leyendo foto… (probando todos los métodos)');
  try{
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file));
    const intentos = [[0, 0, 1, 1, 2600], [0.2, 0.2, 0.6, 0.6, 2000], [0.3, 0.3, 0.4, 0.4, 1600], [0, 0, 1, 1, 1200]];
    for(const [fx, fy, fw, fh, max] of intentos){
      const sx = bmp.width * fx, sy = bmp.height * fy, sw = bmp.width * fw, sh = bmp.height * fh, f = Math.min(1, max / Math.max(sw, sh));
      lienzo.width = Math.round(sw * f); lienzo.height = Math.round(sh * f);
      lctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, lienzo.width, lienzo.height);
      const r = await leer(gris(lctx.getImageData(0, 0, lienzo.width, lienzo.height)), lienzo.width, lienzo.height, { modo: 'foto' });
      if(r.res?.length){ pausado = false; ultimo.t = ''; encontrado(r.res[0], null, 1, r.ms); return; }
    }
    pausado = false; estado('No se encontró en la foto');
    hoja(`<div class="k" style="margin-top:0">No se pudo leer</div><div class="meta" style="font-size:15px;line-height:1.6;color:var(--ink)">Prueba otra foto:<br>• Más cerca (que el código llene un tercio de la foto) y enfocado.<br>• Con luz de lado (no de frente) si es metal o micropercusión, para que los puntos hagan sombra.<br>• Sin reflejo encima del código.<br>• Derecho, sin mucho ángulo.</div><div class="bt"><button class="ok" data-b="ok">Entendido</button></div>`, (e, el) => { if(e.target.closest('[data-b]') || e.target === el) el.remove(); });
  }catch(e){ pausado = false; estado('No se pudo abrir la imagen'); }
}
$('foto').onclick = () => $('inFoto').click();
$('gal').onclick = () => $('inGal').click();
$('inFoto').onchange = e => { desdeArchivo(e.target.files[0]); e.target.value = ''; };
$('inGal').onchange = e => { desdeArchivo(e.target.files[0]); e.target.value = ''; };

/* ---------- controles ---------- */
$('luz').onclick = async () => { const on = !$('luz').classList.contains('on'); try{ await track.applyConstraints({ advanced: [{ torch: on }] }); $('luz').classList.toggle('on', on); }catch{ toast('Esta cámara no deja prender la linterna'); } };
$('zoom').oninput = e => { const z = +e.target.value; $('zv').textContent = z.toFixed(1) + '×'; track?.applyConstraints({ advanced: [{ zoom: z }] }).catch(() => {}); };
$('tam').onclick = e => { const b = e.target.closest('[data-m]'); if(!b) return; $('mira').style.setProperty('--m', b.dataset.m + '%'); $('tam').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); try{ localStorage.setItem('jd_dm_m', b.dataset.m); }catch{} };
$('cambiar').onclick = async () => {
  if(camaras.length < 2){ toast('Solo hay una cámara disponible'); return; }
  camIdx = (camIdx + 1) % camaras.length; await iniciar(camaras[camIdx].deviceId);
  toast(camaras[camIdx].label || `Cámara ${camIdx + 1}`);
};
v.addEventListener('click', e => {   // tocar para enfocar (si la cámara lo permite)
  const cap = track?.getCapabilities?.() || {}; if(!cap.focusMode) return;
  const r = v.getBoundingClientRect();
  track.applyConstraints({ advanced: [{ focusMode: cap.focusMode.includes('single-shot') ? 'single-shot' : 'continuous', pointsOfInterest: [{ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }] }] }).catch(() => {});
});
try{ const m = localStorage.getItem('jd_dm_m'); if(m) $('tam').querySelector(`[data-m="${m}"]`)?.click(); }catch{}
document.addEventListener('visibilitychange', () => { if(document.hidden){ stream?.getTracks().forEach(t => t.stop()); stream = null; } else if(abierto && !stream) iniciar(camaras[camIdx]?.deviceId); });

prepararNativo();
pintarLista();
requestAnimationFrame(cuadro);
