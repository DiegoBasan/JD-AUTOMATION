/* Diagnóstico del dispensado (ARC): marcas en un dibujo cómo sale el cordón y te dice qué mover en la línea ARC.
   Convención del dibujo (confirmar en la máquina con una pieza): arriba = Y+ (atrás), derecha = X+. Ángulos en grados, 0° = derecha, antihorario.
   El arco va de SA a SA+IA. Su centro = inicio − (XR·cos SA, YR·sin SA). */
const $ = id => document.getElementById(id);
const esc = s => String(s??'').replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const EJ = 'ARC X=0.0,Y=-2.2,XR=2.2,YR=2.2,SA=270,IA=370,VS=5,VA=25,LI=0,LO=10,DR=10,SR=10,ST=200';
const norm = a => ((a % 360) + 360) % 360;
const r3 = v => Math.round(v*1000)/1000;

function leer(txt){
  const m = String(txt||'').trim().match(/^\s*#?\s*ARC\s+(.*)$/i); if(!m) return null;
  const o = {}; m[1].split(',').forEach(kv=>{ const k = kv.trim().match(/^([A-Z]+)\s*=\s*(-?[\d.]+)/i); if(k) o[k[1].toUpperCase()] = parseFloat(k[2]); });
  for(const k of ['X','Y','XR','YR','SA','IA']) if(o[k] === undefined) return null;
  return {o, orden: m[1].split(',').map(kv=>kv.trim().split('=')[0].toUpperCase()).filter(Boolean)};
}
function escribir(o, orden){
  const keys = [...orden]; Object.keys(o).forEach(k=>{ if(!keys.includes(k)) keys.push(k); });
  return 'ARC ' + keys.map(k=>`${k}=${Number.isInteger(o[k]) ? o[k] : r3(o[k])}`).join(',');
}

/* ---------- geometría ---------- */
function centro(o){ const a = o.SA*Math.PI/180; return { x: o.X - o.XR*Math.cos(a), y: o.Y - o.YR*Math.sin(a) }; }

/* Reglas. Cada marca: {tipo:'hueco'|'bola', ang} (ángulo absoluto del dibujo).
   Devuelve lista de {que, por, cambio:{K:valor}} y la línea nueva. */
export function diagnostico(line, marcas, centroMarcado){
  const ar = leer(line); if(!ar) return {error:'La línea no es ARC (debe traer X, Y, XR, YR, SA e IA).'};
  const o = {...ar.o}; if(o.LI===undefined) o.LI = 0; if(o.LO===undefined) o.LO = 0; if(o.DR===undefined) o.DR = 10; if(o.ST===undefined) o.ST = 0; if(o.SR===undefined) o.SR = 0;
  const N = {...o}, out = [];
  const IA = o.IA, SA = o.SA;
  const rel = a => norm(a - SA);   // 0 = inicio del arco, va hasta IA

  for(const m of marcas){
    const r = rel(m.ang);
    const cubre = IA >= 360 || r <= IA + 1;
    const dist = (a, b) => { const d = Math.abs(norm(a - b)); return Math.min(d, 360 - d); };   // distancia en círculo
    const fin = norm(IA);                       // dónde termina el arco (mod 360)
    const dI = dist(r, 0), dF = dist(r, fin);
    const cerca_ini = dI < 35 && dI <= dF, cerca_fin = dF < 35 && dF < dI;
    if(m.tipo === 'hueco'){
      if(!cubre){ out.push({que:`Hueco a ${Math.round(m.ang)}° (fuera del arco)`, por:`Tu arco solo va de ${SA}° a ${norm(SA+IA).toFixed(0)}°. Ese tramo no se dispensa: sube IA o mueve SA.`, cambio:{IA: IA + Math.ceil((r - IA + 10)/10)*10}}); }
      else if(cerca_fin){
        if(N.LO > 0){ N.LO = Math.max(0, N.LO - 10); out.push({que:'Hueco al final del arco', por:'El DELO se apaga antes de terminar: bajé LO (lead out) 10°.', cambio:{LO:N.LO}}); }
        else { N.IA = IA + 10; out.push({que:'Hueco al final del arco', por:'LO ya está en 0; subo IA 10° para que el arco termine más adelante.', cambio:{IA:N.IA}}); }
      }
      else if(cerca_ini){
        if(N.LI > 0){ N.LI = Math.max(0, r3(N.LI - 0.5)); out.push({que:'Hueco al inicio del arco', por:'El DELO arranca tarde: bajé LI (lead in) 0.5 mm.', cambio:{LI:N.LI}}); }
        else { N.SA = norm(SA - 10); N.IA = IA + 10; out.push({que:'Hueco al inicio del arco', por:'LI ya está en 0; empiezo el arco 10° antes (SA −10) y lo alargo 10° para no mover el final.', cambio:{SA:N.SA, IA:N.IA}}); }
      }
      else { N.DR = Math.min(100, N.DR + 5); out.push({que:`Hueco en medio (${Math.round(m.ang)}°)`, por:'Poco DELO en ese tramo: subí DR 5%. Antes revisa que el centro esté bien (abajo) y que no haya burbuja (purga).', cambio:{DR:N.DR}}); }
    }
    if(m.tipo === 'bola'){
      if(cerca_ini){ N.DR = Math.max(1, N.DR - 5); out.push({que:'Bola al inicio', por:'Sale mucho DELO al arrancar: bajé DR 5%.', cambio:{DR:N.DR}}); }
      else if(cerca_fin){ N.ST = N.ST + 50; N.SR = Math.min(100, N.SR + 10); out.push({que:'Bola al final', por:'Queda una gota al soltar: más suck back (ST +50 ms y SR +10%).', cambio:{ST:N.ST, SR:N.SR}}); }
      else { N.DR = Math.max(1, N.DR - 5); out.push({que:`Bola en medio (${Math.round(m.ang)}°)`, por:'Demasiado DELO en ese tramo: bajé DR 5%.', cambio:{DR:N.DR}}); }
    }
  }
  if(centroMarcado){
    const dx = centroMarcado.dx, dy = centroMarcado.dy;   // mm, relativos al centro que calcula el ARC
    if(Math.hypot(dx,dy) > 0.02){
      N.X = r3(o.X - dx); N.Y = r3(o.Y - dy);
      out.unshift({que:`Cordón corrido ${dx>0?'a la derecha':'a la izquierda'} ${Math.abs(dx).toFixed(2)} mm y ${dy>0?'atrás':'adelante'} ${Math.abs(dy).toFixed(2)} mm`, por:'Mueve el arco en sentido contrario para centrarlo: X y Y se restan el corrimiento. Primero centra; lo demás depende de esto.', cambio:{X:N.X, Y:N.Y}});
    }
  }
  if(!out.length) return {ok:true, out:[], nueva: line.trim(), nota:'No marcaste nada raro. Si la VIS sigue fallando, prueba la sección de visión (ST, PMN/PMX) en el laboratorio.'};
  const cambios = {}; out.forEach(x=>Object.assign(cambios, x.cambio));
  // aplica el resultado completo (las reglas se encadenan)
  const fin = {...ar.o, ...cambios};
  return {ok:true, out, nueva: escribir(fin, ar.orden), nota:'Cambia un bloque a la vez, valida con una pieza buena y pesa 3 dispensados con foto.'};
}

/* ---------- interfaz ---------- */
export function montar(root){
  let marcas = [], centroM = null, modo = 'hueco';
  const S = 300, C = S/2, R = 110;
  root.innerHTML = `
    <h2>0 · Cómo sale tu dispensado → qué mover <small>no necesitas saber ARC: marca en el dibujo</small></h2>
    <div class="ar-lay">
      <div>
        <label class="ar-lab">Tu línea ARC <small>(la del archivo de dispensado)</small></label>
        <textarea id="arIn" class="ar-in" spellcheck="false">${esc(EJ)}</textarea>
        <div class="ar-tools" id="arTools">
          <button data-m="hueco" class="on">Marcar hueco (falta DELO)</button>
          <button data-m="bola">Marcar bola (sobra)</button>
          <button data-m="centro">Marcar centro real del cordón</button>
          <button data-m="borrar">Borrar marcas</button>
        </div>
        <div class="ar-svg"><svg id="arSvg" viewBox="0 0 ${S} ${S}" aria-label="Dibujo del dispensado">
          <circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="#8A8F98" stroke-dasharray="4 5" stroke-width="1.5"/>
          <path id="arArc" fill="none" stroke="#FF7F66" stroke-width="14" stroke-linecap="round" opacity=".45"/>
          <g id="arMar"></g>
          <line x1="${C}" y1="10" x2="${C}" y2="${S-10}" stroke="#8A8F98" stroke-width=".5"/>
          <line x1="10" y1="${C}" x2="${S-10}" y2="${C}" stroke="#8A8F98" stroke-width=".5"/>
          <text x="${C}" y="18" text-anchor="middle" font-size="12" fill="#8A8F98">atrás (Y+)</text>
          <text x="${C}" y="${S-6}" text-anchor="middle" font-size="12" fill="#8A8F98">adelante</text>
          <text x="${S-8}" y="${C-6}" text-anchor="end" font-size="12" fill="#8A8F98">X+</text>
        </svg></div>
        <div class="ar-hint" id="arHint"></div>
        <div class="ar-btns"><button class="btn dark" id="arGo">¿Qué muevo?</button></div>
      </div>
      <div><div id="arOut" class="ar-out"><div class="ar-empty">Pega tu línea, marca en el dibujo cómo sale el cordón y toca <b>¿Qué muevo?</b>.</div></div></div>
    </div>`;
  const hint = {
    hueco:'Toca el dibujo donde <b>falta DELO</b> (puedes marcar varios).',
    bola:'Toca donde <b>sobra DELO</b> o hace bola.',
    centro:'Toca el <b>centro real</b> del cordón (solo una vez). Si está bien centrado, no lo marques.',
    borrar:'Borra todas las marcas y empieza de nuevo.'};
  function dibujar(){
    const ar = leer($('arIn').value);
    if(ar){ const a0 = ar.o.SA, a1 = a0 + ar.o.IA, rad = (a) => ({x: C + R*Math.cos(a*Math.PI/180), y: C - R*Math.sin(a*Math.PI/180)});
      if(ar.o.IA >= 360) $('arArc').setAttribute('d', `M${C-R} ${C} a${R} ${R} 0 1 0 ${2*R} 0 a${R} ${R} 0 1 0 ${-2*R} 0`);
      else { const p0 = rad(a0), p1 = rad(a1), large = ar.o.IA > 180 ? 1 : 0;
        $('arArc').setAttribute('d', `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)} A${R} ${R} 0 ${large} 0 ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`); } }
    else $('arArc').setAttribute('d','');
    $('arMar').innerHTML = marcas.map(m=>{ const a = m.ang*Math.PI/180; const x = C + R*Math.cos(a), y = C - R*Math.sin(a);
      return m.tipo==='hueco' ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="none" stroke="#E5484D" stroke-width="3"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="#F0A500" stroke="#fff" stroke-width="1.5"/>`; }).join('')
      + (centroM ? `<circle cx="${centroM.px}" cy="${centroM.py}" r="6" fill="#3A6DFF" stroke="#fff" stroke-width="2"/>` : '');
    $('arHint').innerHTML = hint[modo] + ` <span style="color:var(--ink2)">Marcas: ${marcas.length}${centroM?' + centro':''}</span>`;
  }
  $('arTools').onclick = e => { const b = e.target.closest('[data-m]'); if(!b) return; modo = b.dataset.m;
    if(modo==='borrar'){ marcas = []; centroM = null; modo = 'hueco'; }
    $('arTools').querySelectorAll('button').forEach(x=>x.classList.toggle('on', x.dataset.m===modo)); dibujar(); };
  $('arSvg').addEventListener('click', e => {
    const svg = $('arSvg'), pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse()), dx = p.x - C, dy = C - p.y;   // dy hacia arriba = Y+
    const ar = leer($('arIn').value); if(!ar){ alert('Primero pega una línea ARC válida.'); return; }
    if(modo === 'centro'){
      const c = centro(ar.o), k = ar.o.XR / R;   // mm por píxel
      const mmx = dx*k, mmy = dy*k;
      centroM = {px: p.x, py: p.y, dx: mmx - 0, dy: mmy - 0};
      // corrimiento respecto al centro que el ARC calcula (el dibujo está centrado en ese centro)
    } else {
      marcas.push({tipo: modo, ang: norm(Math.atan2(dy, dx)*180/Math.PI)});
    }
    dibujar();
  });
  $('arGo').onclick = () => {
    const c = centroM ? {dx: centroM.dx, dy: centroM.dy} : null;
    const res = diagnostico($('arIn').value, marcas, c);
    if(res.error){ $('arOut').innerHTML = `<div class="ar-empty bad">${esc(res.error)}</div>`; return; }
    $('arOut').innerHTML = (res.out.length ? res.out.map(x=>`<div class="ar-it"><b>${esc(x.que)}</b><span>${esc(x.por)}</span></div>`).join('') : `<div class="ar-empty">${esc(res.nota)}</div>`)
      + (res.out.length ? `<div class="ar-new"><small>Línea nueva (sin tocar el resto)</small><code id="arNew">${esc(res.nueva)}</code><button class="btn" id="arCopy">Copiar línea</button></div><div class="ar-note">${esc(res.nota)}</div>` : '');
    if($('arCopy')) $('arCopy').onclick = () => navigator.clipboard?.writeText(res.nueva).then(()=>{ $('arCopy').textContent = '¡Copiada!'; }).catch(()=>{});
  };
  $('arIn').addEventListener('input', dibujar);
  dibujar();
}
