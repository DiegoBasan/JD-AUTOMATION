/* Paso 1 · Dispensado (ARC). Eliges cómo salió el cordón con tarjetas visuales; la app dibuja tu cordón,
   calcula qué cambiar en la línea ARC y dibuja cómo quedaría después. Sin tener que saber ARC.
   Convención del dibujo (confirmar con una pieza): arriba = +Y, derecha = +X (foto de referencia de ejes). Ángulos: 0° = derecha, antihorario. */
import {cargar, analizar, calibrar, superponer} from "./dispfoto.js";
const $ = id => document.getElementById(id);
const esc = s => String(s??'').replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const EJ = 'ARC X=0.0,Y=-2.2,XR=2.2,YR=2.2,SA=270,IA=370,VS=5,VA=25,LI=0,LO=10,DR=10,SR=10,ST=200';
const norm = a => ((a % 360) + 360) % 360;
const r3 = v => Math.round(v*1000)/1000;
const dist = (a, b) => { const d = Math.abs(norm(a - b)); return Math.min(d, 360 - d); };

export function leer(txt){
  const m = String(txt||'').trim().match(/^\s*#?\s*ARC\s+(.*)$/i); if(!m) return null;
  const o = {}; m[1].split(',').forEach(kv=>{ const k = kv.trim().match(/^([A-Z]+)\s*=\s*(-?[\d.]+)/i); if(k) o[k[1].toUpperCase()] = parseFloat(k[2]); });
  for(const k of ['X','Y','XR','YR','SA','IA']) if(o[k] === undefined) return null;
  return {o, orden: m[1].split(',').map(kv=>kv.trim().split('=')[0].toUpperCase()).filter(Boolean)};
}
export function escribir(o, orden){
  const keys = [...orden]; Object.keys(o).forEach(k=>{ if(!keys.includes(k)) keys.push(k); });
  return 'ARC ' + keys.map(k=>`${k}=${Number.isInteger(o[k]) ? o[k] : r3(o[k])}`).join(',');
}
const defaults = o => ({LI:0, LO:0, DR:10, ST:0, SR:0, ...o});

/* Un síntoma se convierte en una marca sobre el círculo: ángulo absoluto según dónde pasa. */
export function angulo(o, loc){   // loc: 'ini' | 'fin' | 'medio'
  if(loc === 'ini') return norm(o.SA + 10);
  if(loc === 'fin') return norm(o.SA + o.IA - 10);
  return norm(o.SA + o.IA/2);
}

/* ---------- reglas: síntomas → cambios en la línea ---------- */
export function diagnostico(line, sint){
  const ar = leer(line); if(!ar) return {error:'La línea no es ARC (le faltan X, Y, XR, YR, SA o IA).'};
  const o = defaults(ar.o), N = {...o}, cambios = [];
  const IA = o.IA, SA = o.SA;
  const add = (que, por, cambio) => { Object.assign(N, cambio); cambios.push({que, por, cambio}); };

  if(sint.hueco){
    const {loc} = sint.hueco;
    if(loc === 'fin'){
      if(N.LO > 0) add('El cordón se apaga antes del final', `Bajo LO (dónde se apaga) de ${N.LO}° a ${Math.max(0, N.LO-10)}°: así el DELO llega hasta el final del círculo.`, {LO: Math.max(0, N.LO-10)});
      else add('El cordón se apaga antes del final', `LO ya está en 0. Alargo el arco 10° (IA ${IA} → ${IA+10}).`, {IA: IA+10});
    } else if(loc === 'ini'){
      if(N.LI > 0) add('El cordón arranca tarde', `Bajo LI (cuánto espera antes de salir el DELO) de ${N.LI} a ${r3(Math.max(0, N.LI-0.5))} mm.`, {LI: r3(Math.max(0, N.LI-0.5))});
      else add('El cordón arranca tarde', `Empiezo el arco 10° antes (SA ${SA} → ${norm(SA-10)}) y lo alargo 10° para no mover el final.`, {SA: norm(SA-10), IA: IA+10});
    } else {
      add('Falta DELO en medio del círculo', `Subo DR (velocidad de salida) de ${N.DR}% a ${Math.min(100,N.DR+5)}%. Antes revisa que no haya burbuja (purga) y que esté centrado.`, {DR: Math.min(100, N.DR+5)});
    }
  }
  if(sint.bola){
    const {loc} = sint.bola;
    if(loc === 'ini') add('Bola al inicio', `Sale mucho DELO al arrancar: bajo DR de ${N.DR}% a ${Math.max(1,N.DR-5)}%.`, {DR: Math.max(1, N.DR-5)});
    else if(loc === 'fin') add('Bola al final', `Queda una gota al soltar: más jaloneo (suck back): ST ${N.ST} → ${N.ST+50} ms y SR ${N.SR} → ${Math.min(100,N.SR+10)}%.`, {ST: N.ST+50, SR: Math.min(100, N.SR+10)});
    else add('Bola en medio', `Sale mucho DELO en ese tramo: bajo DR de ${N.DR}% a ${Math.max(1,N.DR-5)}%.`, {DR: Math.max(1, N.DR-5)});
  }
  if(sint.delgado) add('Cordón delgado', `Subo DR de ${N.DR}% a ${Math.min(100,N.DR+10)}%: sale más DELO por cada grado.`, {DR: Math.min(100, N.DR+10)});
  if(sint.grueso)  add('Cordón grueso', `Bajo DR de ${N.DR}% a ${Math.max(1,N.DR-10)}%: sale menos DELO por cada grado.`, {DR: Math.max(1, N.DR-10)});
  if(sint.desc){
    const {dir, mm} = sint.desc;
    const v = {arriba:[0,mm], abajo:[0,-mm], izq:[-mm,0], der:[mm,0]}[dir];   // desplazamiento del cordón (mm)
    const nX = r3(o.X - v[0]), nY = r3(o.Y - v[1]);
    const txt = {arriba:'arriba (+Y)', abajo:'abajo (−Y)', izq:'la izquierda', der:'la derecha'}[dir];
    add('Cordón descentrado hacia ' + txt, `Muevo el inicio del arco en sentido contrario ${mm.toFixed(2)} mm: X ${o.X} → ${nX}, Y ${o.Y} → ${nY}.`, {X: nX, Y: nY});
  }
  const fin = escribir(N, ar.orden);
  if(!cambios.length) return {ok:true, cambios, nueva: line.trim(), N, o};
  return {ok:true, cambios, nueva: fin, N, o};
}

/* ---------- dibujo del cordón (SVG 300×300) ---------- */
const C = 150, RR = 108;
function puntos(o, a, rx, ry, cx, cy){ const t = a*Math.PI/180; return [cx + rx*Math.cos(t), cy - ry*Math.sin(t)]; }
export function cordonSVG(line, sint = {}, {titulo = '', mini = false} = {}){
  const ar = leer(line); if(!ar) return '<svg viewBox="0 0 300 300"></svg>';
  const o = defaults(ar.o); const k = RR / o.XR, rx = o.XR*k, ry = o.YR*k;
  let cx = C, cy = C;
  if(sint.desc){ const mm = sint.desc.mm, v = {arriba:[0,mm], abajo:[0,-mm], izq:[-mm,0], der:[mm,0]}[sint.desc.dir]; cx += v[0]*k; cy -= v[1]*k; }
  const anchoBase = (o.DR/100) * 9 + 5;
  const ancho = anchoBase + (sint.delgado ? -3.5 : 0) + (sint.grueso ? 4.5 : 0);
  // arco visible: desde SA+LI (mm → grados) hasta SA+IA−LO
  const gradoMM = 180/Math.PI / o.XR;
  const a0 = o.SA + o.LI*gradoMM, a1 = o.SA + o.IA - o.LO;
  const gaps = [];
  if(sint.hueco){ const c = angulo(o, sint.hueco.loc); gaps.push([c-(sint.hueco.loc==="medio"?30:26), c+(sint.hueco.loc==="medio"?30:26)]); }
  const visible = a => { if(a < a0 - 0.01 || a > a1 + 0.01 && o.IA < 360) return false; return !gaps.some(([g0,g1]) => { const d = norm(a - g0), w = norm(g1 - g0); return d <= w; }); };
  let trozos = [], cur = null;
  for(let a = a0; a <= a1 + 0.01; a += 2){ const ok = visible(a) && (o.IA >= 360 ? true : a <= a1); if(ok){ if(!cur) cur = []; cur.push(puntos(o,a,rx,ry,cx,cy)); } else if(cur){ trozos.push(cur); cur = null; } }
  if(cur) trozos.push(cur);
  const dib = trozos.map(t => `<path d="M${t.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L')}" fill="none" stroke="#FF7F66" stroke-width="${ancho.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const bolas = [];
  if(sint.bola){ const c = angulo(o, sint.bola.loc); const [x,y] = puntos(o,c,rx,ry,cx,cy); bolas.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(ancho/2+6).toFixed(1)}" fill="#F0A500" stroke="#fff" stroke-width="2"/>`); }
  const ref = `<circle cx="${C}" cy="${C}" r="${RR}" fill="none" stroke="#8A8F98" stroke-dasharray="3 5" stroke-width="1.2"/>`;
  const guia = sint.desc ? `<line x1="${C}" y1="${C}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="#E5484D" stroke-width="2" stroke-dasharray="4 4"/>` : '';
  const hueco = sint.hueco ? (() => { const c = angulo(o, sint.hueco.loc); const [x,y] = puntos(o,c,rx,ry,C,C); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(ancho/2+8).toFixed(1)}" fill="none" stroke="#E5484D" stroke-width="2.5" stroke-dasharray="3 3"/>`; })() : '';
  return `<svg viewBox="0 0 300 300" role="img" aria-label="${esc(titulo)}">
    <circle cx="${C}" cy="${C}" r="${RR+1}" fill="var(--svgbg,transparent)"/>${ref}${guia}${dib}${bolas.join('')}${hueco}
    ${mini?'':`<text x="${C}" y="16" text-anchor="middle" font-size="13" font-weight="700" fill="#8A8F98">+Y</text><text x="${C}" y="296" text-anchor="middle" font-size="13" font-weight="700" fill="#8A8F98">−Y</text><text x="6" y="${C+5}" font-size="13" font-weight="700" fill="#8A8F98">−X</text><text x="294" y="${C+5}" text-anchor="end" font-size="13" font-weight="700" fill="#8A8F98">+X</text>`}
  </svg>`;
}

/* ---------- interfaz ---------- */
const TARJETAS = [
  {k:'ok',     t:'Salió bien',         s:'Cierra el círculo, parejo y centrado'},
  {k:'hueco',  t:'No cierra el círculo', s:'Falta DELO en una parte'},
  {k:'bola_f', t:'Bola al final',      s:'Una gota al terminar'},
  {k:'bola_i', t:'Bola al inicio',     s:'Un montón al arrancar'},
  {k:'delg',   t:'Cordón delgado',     s:'Se ve flaco'},
  {k:'grue',   t:'Cordón grueso',      s:'Se ve gordo o encharcado'},
  {k:'desc',   t:'Descentrado',        s:'Está corrido hacia un lado'},
];
const UBIC = {ini:'Al inicio', medio:'En medio', fin:'Al final'};
const DIRS = {arriba:'↑ arriba (+Y)', abajo:'↓ abajo (−Y)', izq:'← izquierda', der:'→ derecha'};

export function montar(root, {onNext} = {}){
  let line = EJ, sel = {}, res = null, fotoIssues = null;
  const sintomas = () => {
    const s = {};
    if(sel.hueco) s.hueco = {loc: sel.hueco};
    if(sel.bola_f) s.bola = {loc:'fin'}; if(sel.bola_i) s.bola = {loc:'ini'};
    if(sel.delg) s.delgado = true; if(sel.grue) s.grueso = true;
    if(sel.desc) s.desc = {dir: sel.descDir || 'arriba', mm: sel.descMM || 0.3};
    return s;
  };
  const hayFalla = () => Object.keys(sel).some(k => sel[k] && !['descDir','descMM','hueco_loc'].includes(k));
  root.innerHTML = `
  <div id="arBanner" class="ar-banner"></div>
  <div class="ar-head">
    <div><span class="paso">Paso 1</span><h2>Dispensado (ARC)</h2><p>Primero que el cordón salga bien. Elige cómo salió y te digo qué mover.</p></div>
  </div>
  <div class="ar-grid">
    <div class="ar-col">
      <div class="ar-box">
        <div class="ar-lab">¿Cómo salió tu cordón?</div>
        <div class="ar-cards" id="arCards"></div>
        <div class="ar-sub" id="arSub"></div>
      </div>
      <div class="ar-box ar-foto">
        <div class="ar-lab">📷 ¿Tienes una foto del dispensado?</div>
        <p class="ar-p">Súbela y la app detecta sola qué le pasa: bola, hueco, cordón grueso o delgado, o descentrado. Funciona sin internet.</p>
        <div class="ar-row"><label class="ar-btn small up">Subir foto actual<input id="arFile" type="file" accept="image/*" hidden></label>
          <label class="ar-btn small ghost up">Subir foto buena (opcional)<input id="arBuena" type="file" accept="image/*" hidden></label></div>
        <div class="ar-hint">La <b>foto buena</b> es de un cordón que sí salió bien. Sirve para comparar el grosor.</div>
        <div id="arFotoOut"></div>
      </div>
      <div class="ar-box ar-fold" id="arFold">
        <button class="ar-link" id="arEditBtn">⚙ Ver / editar la línea ARC de la máquina</button>
        <div id="arEdit" hidden>
          <textarea id="arIn" class="ar-in" spellcheck="false">${esc(line)}</textarea>
          <div class="ar-hint">Es la línea que está en el archivo de dispensado. Si la cambias, el dibujo se actualiza.</div>
        </div>
      </div>
    </div>
    <div class="ar-col">
      <div class="ar-box">
        <div class="ar-lab">Así se ve tu cordón</div>
        <div class="ar-pair">
          <figure><figcaption>Ahora</figcaption><div id="arNow"></div></figure>
          <figure><figcaption id="arNewCap">Después del cambio</figcaption><div id="arNew"></div></figure>
        </div>
        <div class="ar-leg"><span><i style="background:#FF7F66"></i>DELO</span><span><i style="background:#F0A500"></i>bola</span><span><i class="dash"></i>círculo ideal</span><span><i class="dash red"></i>falla</span></div>
      </div>
      <div class="ar-box" id="arRes"></div>
    </div>
  </div>
  <div class="ar-foot"><button class="ar-btn ghost" id="arCalc">Calcular qué cambiar</button><button class="ar-btn" id="arNextBtn" disabled>Ya quedó bien → Paso 2: Visión →</button></div>`;

  function pintarTarjetas(){
    const t = $('arCards'); t.innerHTML = TARJETAS.map(x => {
      const on = x.k === 'ok' ? (!hayFalla()) : !!sel[x.k];
      return `<button class="ar-card${on?' on':''}" data-k="${x.k}"><span class="ar-ic">${icono(x.k)}</span><b>${x.t}</b><small>${x.s}</small></button>`; }).join('');
    let sub = '';
    if(sel.hueco) sub += `<div class="ar-opts"><span>¿Dónde falta?</span>${['ini','medio','fin'].map(l=>`<button data-loc="hueco:${l}" class="${sel.hueco===l?'on':''}">${UBIC[l]}</button>`).join('')}</div>`;
    if(sel.bola_f) sub += '';
    if(sel.desc) sub += `<div class="ar-opts"><span>¿Hacia dónde?</span>${Object.entries(DIRS).map(([k,v])=>`<button data-dir="${k}" class="${(sel.descDir||'arriba')===k?'on':''}">${v}</button>`).join('')}</div><div class="ar-opts"><span>¿Qué tanto?</span><button data-mm="0.2" class="${(sel.descMM||0.3)===0.2?'on':''}">Poco (0.2 mm)</button><button data-mm="0.3" class="${(sel.descMM||0.3)===0.3?'on':''}">Medio (0.3)</button><button data-mm="0.5" class="${(sel.descMM||0.3)===0.5?'on':''}">Mucho (0.5)</button></div>`;
    $('arSub').innerHTML = sub;
  }
  function pintarDibujo(){
    const s = sintomas();
    $('arNow').innerHTML = cordonSVG(line, s, {titulo:'Cordón actual'});
    if(res){ $('arNew').innerHTML = cordonSVG(res.nueva, {}, {titulo:'Cordón después'}); }
    else $('arNew').innerHTML = '<div class="ar-ph">Toca <b>Calcular qué cambiar</b></div>';
  }
  function icono(k){
    const c = '#141416', a = '#FF7F66';
    const base = `<svg viewBox="0 0 40 40" fill="none" stroke-linecap="round">`;
    const ring = (extra='') => `<circle cx="20" cy="20" r="13" stroke="#8A8F98" stroke-dasharray="2 3" stroke-width="1.2"/>${extra}`;
    const arc = (a0,a1,w=4,col=a) => { const p = (ang)=>[20+13*Math.cos(ang*Math.PI/180), 20-13*Math.sin(ang*Math.PI/180)]; const [x0,y0]=p(a0),[x1,y1]=p(a1); return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A13 13 0 ${a1-a0>180?1:0} 0 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${col}" stroke-width="${w}"/>`; };
    const m = {
      ok: base + ring() + arc(-30, 300, 4.5) + '</svg>',
      hueco: base + ring() + arc(-30, 120, 4.5) + arc(160, 290, 4.5,'#E5484D').replace('stroke-width','stroke-dasharray="2 3" stroke-width') + '</svg>',
      bola_f: base + ring() + arc(-30, 300, 4) + `<circle cx="${20+13*Math.cos(-30*Math.PI/180)}" cy="${20-13*Math.sin(-30*Math.PI/180)}" r="4.5" fill="#F0A500"/></svg>`,
      bola_i: base + ring() + arc(-30, 300, 4) + `<circle cx="${20+13*Math.cos(300*Math.PI/180)}" cy="${20-13*Math.sin(300*Math.PI/180)}" r="4.5" fill="#F0A500"/></svg>`,
      delg: base + ring() + arc(-30, 300, 1.8) + '</svg>',
      grue: base + ring() + arc(-30, 300, 8) + '</svg>',
      desc: base + ring() + `<circle cx="26" cy="16" r="10" stroke="#FF7F66" stroke-width="5"/><path d="M22 18 L12 8" stroke="#E5484D" stroke-width="2" stroke-dasharray="2 2"/></svg>`,
    };
    return m[k] || '';
  }
  function pintarRes(){
    if(!res){ $('arRes').innerHTML = `<div class="ar-ph">Aquí verás <b>qué cambiar</b> y por qué, en palabras simples.</div>`; return; }
    if(res.error){ $('arRes').innerHTML = `<div class="ar-err">${esc(res.error)}</div>`; return; }
    if(!res.cambios.length){ $('arRes').innerHTML = `<div class="ar-ok">✓ No hay nada que cambiar. Marca lo que ves en las tarjetas y vuelve a calcular.</div>`; $('arNextBtn').disabled = false; return; }
    $('arRes').innerHTML = `<div class="ar-lab">Qué cambiar</div>
      ${res.cambios.map((c,i)=>`<div class="ar-step"><span class="n">${i+1}</span><div><b>${esc(c.que)}</b><p>${esc(c.por)}</p></div></div>`).join('')}
      <div class="ar-new"><small>Línea nueva (copia y pega en la máquina)</small><code id="arCode">${esc(res.nueva)}</code>
        <div class="ar-row"><button class="ar-btn small" id="arApply">Aplicar a mi línea</button><button class="ar-btn small ghost" id="arCopy">Copiar</button></div></div>
      <div class="ar-note">Cambia un valor a la vez, pesa 3 dispensados con foto y revisa que cierre el círculo.</div>`;
    $('arApply').onclick = () => { line = res.nueva; $('arIn').value = line; res = null; sel = {}; pintarTodo(); $('arEdit').hidden = false; };
    $('arCopy').onclick = () => navigator.clipboard?.writeText(res.nueva).then(()=>{ $('arCopy').textContent = '¡Copiada!'; }).catch(()=>{});
    $('arNextBtn').disabled = false;
  }
  // Veredicto grande arriba: se ve de lejos y dice si se puede arrancar
  function pintarBanner(){
    const b = $('arBanner');
    if(fotoIssues !== null){
      if(!fotoIssues.length) b.innerHTML = `<div class="ar-bn ok"><span>✓</span><div><b>LISTO PARA ARRANCAR</b><small>La foto no muestra fallas del dispensado</small></div></div>`;
      else b.innerHTML = `<div class="ar-bn bad"><span>✗</span><div><b>NO ARRANCAR · ${fotoIssues.length} falla${fotoIssues.length>1?'s':''}</b><small>${esc(fotoIssues.join(' · ').replace(/✗ /g,''))}</small></div></div>`;
    } else if(hayFalla()) b.innerHTML = `<div class="ar-bn bad"><span>✗</span><div><b>NO ARRANCAR · falla marcada</b><small>Mira “Qué cambiar” abajo</small></div></div>`;
    else b.innerHTML = `<div class="ar-bn idle"><span>?</span><div><b>Revisa el cordón antes de arrancar</b><small>Sube una foto o elige cómo salió</small></div></div>`;
  }
  function pintarTodo(){ pintarTarjetas(); pintarDibujo(); pintarRes(); pintarBanner(); }

  $('arCards').onclick = e => { const b = e.target.closest('[data-k]'); if(!b) return; const k = b.dataset.k;
    if(k === 'ok'){ sel = {}; } else {
      const quien = k === 'bola_f' || k === 'bola_i' ? ['bola_f','bola_i'] : [k];
      const on = !sel[k]; quien.forEach(q=>delete sel[q]); if(on){ sel[k] = true; if(k==='hueco') sel.hueco = sel.hueco || 'fin'; if(k==='desc'){ sel.descDir = sel.descDir||'arriba'; sel.descMM = sel.descMM||0.3; } if(k==='bola_f'||k==='bola_i'){} }
      if(k==='hueco' && !on) delete sel.hueco;
    }
    res = null; pintarTodo(); };
  $('arSub').onclick = e => {
    const l = e.target.closest('[data-loc]'); if(l){ sel.hueco = l.dataset.loc.split(':')[1]; }
    const d = e.target.closest('[data-dir]'); if(d){ sel.descDir = d.dataset.dir; }
    const m = e.target.closest('[data-mm]'); if(m){ sel.descMM = +m.dataset.mm; }
    if(l||d||m){ res = null; pintarTodo(); }
  };
  // bolas: el lugar se elige con un segundo paso (inicio o final)
  $('arCards').addEventListener('click', e => {});
  $('arEditBtn').onclick = () => { $('arEdit').hidden = !$('arEdit').hidden; };
  $('arIn').addEventListener('input', () => { line = $('arIn').value; res = null; pintarTodo(); });
  let buena = null, fotoRes = null;
  const locOf = (ang, o) => { const rel = norm(ang - o.SA), fin = norm(o.IA), dI = dist(rel, 0), dF = dist(rel, fin);
    if(dI < 60 && dI <= dF) return 'ini'; if(dF < 60 && dF < dI) return 'fin'; return 'medio'; };
  $('arBuena').onchange = async e => { const f = e.target.files[0]; if(!f) return; try{ const img = await cargar(f); const ar = leer(line);
    const rb = analizar(img, {XR: ar?.o.XR}); if(rb.error) throw new Error(rb.error); buena = calibrar(rb); $('arFotoOut').innerHTML = `<div class="ar-ok">✓ Foto buena guardada: el cordón mide ${rb.anchoMed} px de ancho típico.</div>`; }catch(err){ $('arFotoOut').innerHTML = `<div class="ar-err">${esc(err.message)}</div>`; } e.target.value=''; };
  $('arFile').onchange = async e => { const f = e.target.files[0]; if(!f) return; const ar = leer(line);
    try{ const img = await cargar(f); fotoRes = analizar(img, {XR: ar?.o.XR, buena}); if(fotoRes.error) throw new Error(fotoRes.error);
      const R = fotoRes, out = []; fotoIssues = null;
      if(!R.huecos.length) out.push('✓ El cordón cierra el círculo'); else R.huecos.forEach(h=>out.push(`✗ No cierra: falta DELO ${locOf(h.ang,ar.o)==='ini'?'al inicio':locOf(h.ang,ar.o)==='fin'?'al final':'en medio'}`));
      R.bolas.forEach(b=>out.push(`✗ Bola ${locOf(b.ang,ar.o)==='ini'?'al inicio':locOf(b.ang,ar.o)==='fin'?'al final':'en medio'}`));
      if(R.grosor!=='normal') out.push(`✗ Cordón ${R.grosor}`); else if(R.ratio===null) out.push('· Grosor: sube una foto buena para compararlo');
      if(R.desc.mm!==null && R.desc.mm > 0.05) out.push(`✗ Descentrado ${R.desc.mm.toFixed(2)} mm hacia ${Math.abs(R.desc.dx)>=Math.abs(R.desc.dy)?(R.desc.dx>0?'la derecha':'la izquierda'):(R.desc.dy>0?'+Y':'−Y')}`);
      else if(R.desc.mm===null) out.push('· Descentrado: no sé la escala (falta XR)');
      fotoIssues = out.filter(x=>x.startsWith('✗')); pintarBanner();
      $('arFotoOut').innerHTML = `<canvas id="arFotoCv" class="ar-cv"></canvas><div class="ar-list">${out.map(x=>`<div class="${x.startsWith('✗')?'ar-bad':'ar-good'}">${esc(x)}</div>`).join('')}</div><div class="ar-row"><button class="ar-btn small" id="arUseFoto">Usar esto para calcular</button></div><div class="ar-hint">Verde = cordón detectado · rojo = bola o hueco. Si no coincide con tu foto, cambia la orientación abajo.</div>`;
      const cv = $('arFotoCv'); superponer(cv, img, R); cv.style.width='100%';
      $('arUseFoto').onclick = () => {
        sel = {};
        if(R.huecos.length){ sel.hueco = locOf(R.huecos[0].ang, ar.o); }
        if(R.bolas.length){ const l = locOf(R.bolas[0].ang, ar.o); if(l==='ini') sel.bola_i = true; else sel.bola_f = true; }
        if(R.grosor==='grueso') sel.grue = true; if(R.grosor==='delgado') sel.delg = true;
        if(R.desc.mm!==null && R.desc.mm > 0.05){ sel.desc = true; sel.descMM = Math.max(0.05, Math.round(R.desc.mm*100)/100);
          sel.descDir = Math.abs(R.desc.dx)>=Math.abs(R.desc.dy) ? (R.desc.dx>0?'der':'izq') : (R.desc.dy>0?'arriba':'abajo'); }
        res = null; pintarTodo(); $('arCalc').click(); window.scrollTo({top:0, behavior:'smooth'});
      };
    }catch(err){ $('arFotoOut').innerHTML = `<div class="ar-err">${esc(err.message)}</div>`; } e.target.value=''; };
  $('arCalc').onclick = () => {
    const s = sintomas();
    if(!leer(line)){ res = {error:'La línea no es ARC. Revísala en "Ver / editar la línea ARC".'}; pintarTodo(); return; }
    // bola: se pide ubicación si no está ni al inicio ni al final
    if(sel.bola_f) sel.bola_loc = 'fin';
    const sf = sintomas();
    if(!Object.keys(sf).length){ res = {cambios:[], nueva: line}; pintarTodo(); return; }
    res = diagnostico(line, sf); pintarTodo(); };
  $('arNextBtn').onclick = () => { if(onNext) onNext(); };
  pintarTodo();
}
