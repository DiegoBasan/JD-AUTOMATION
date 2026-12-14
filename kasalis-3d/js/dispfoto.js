/* Análisis de una foto del dispensado (clásico, sin IA, offline).
   1) Umbral de Otsu → componente conectada más grande = el cordón (como la VIS: 0.99 de coincidencia con la máquina).
   2) Desde el centro, mide cada ángulo: radio interior, exterior y ancho del cordón.
   3) Ajusta un círculo al borde exterior e interior.
   4) Detecta: huecos (no cierra), bolas (ancho muy grande en un tramo), grueso/delgado (contra una foto buena), descentrado.
   Devuelve grados en convención del dibujo: 0° = derecha, antihorario, arriba = atrás (Y+). */

const norm = a => ((a % 360) + 360) % 360;

export function cargar(file){
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0); URL.revokeObjectURL(url); ok({ c, w: c.width, h: c.height, data: g.getImageData(0,0,c.width,c.height).data }); };
    im.onerror = () => no(new Error('No se pudo abrir la foto (prueba con JPG o PNG).'));
    im.src = url;
  });
}

function gris(data, n){ const L = new Float32Array(n); for(let i=0;i<n;i++){ const j=i*4; L[i] = (0.299*data[j] + 0.587*data[j+1] + 0.114*data[j+2]) / 255; } return L; }

/* Otsu sobre 256 niveles */
function otsu(L){
  const h = new Uint32Array(256); for(const v of L) h[Math.min(255, v*255|0)]++;
  const N = L.length; let sum = 0; for(let i=0;i<256;i++) sum += i*h[i];
  let sB = 0, wB = 0, best = 0, th = 0.5;
  for(let t=0;t<256;t++){ wB += h[t]; if(!wB) continue; const wF = N - wB; if(!wF) break; sB += t*h[t];
    const mB = sB/wB, mF = (sum - sB)/wF, between = wB*wF*(mB-mF)*(mB-mF); if(between > best){ best = between; th = (t + 0.5)/255; } }
  return th;
}

/* Componente conectada más grande (8 vecinos). */
function mayorComponente(M, w, h){
  const lab = new Int32Array(w*h), st = new Int32Array(w*h); let best = 0, bestN = 0, nl = 0;
  for(let i=0;i<w*h;i++){
    if(!M[i] || lab[i]) continue; nl++; let sp = 0, cnt = 0; st[sp++] = i; lab[i] = nl;
    while(sp){ const j = st[--sp]; cnt++; const x = j % w, y = (j - x)/w;
      for(let dy=-1;dy<=1;dy++){ const yy=y+dy; if(yy<0||yy>=h) continue; for(let dx=-1;dx<=1;dx++){ const xx=x+dx; if(xx<0||xx>=w) continue; const k=yy*w+xx; if(M[k] && !lab[k]){ lab[k]=nl; st[sp++]=k; } } } }
    if(cnt > bestN){ bestN = cnt; best = nl; }
  }
  const out = new Uint8Array(w*h); for(let i=0;i<w*h;i++) if(lab[i]===best && best) out[i] = 1;
  return {mask: out, n: bestN};
}

/* Círculo por mínimos cuadrados (Kasa) */
function ajustarCirculo(pts){
  let sx=0,sy=0,sxx=0,syy=0,sxy=0,sx3=0,sy3=0,sxy2=0,syx2=0; const n = pts.length; if(n<3) return null;
  for(const [x,y] of pts){ sx+=x; sy+=y; sxx+=x*x; syy+=y*y; sxy+=x*y; sx3+=x*x*x; sy3+=y*y*y; sxy2+=x*y*y; syx2+=y*x*x; }
  const A = n*sxx - sx*sx, B = n*sxy - sx*sy, C = n*syy - sy*sy;
  const D = 0.5*(n*sx3 + n*sxy2 - (sxx+syy)*sx), E = 0.5*(n*syx2 + n*sy3 - (sxx+syy)*sy);
  const det = A*C - B*B; if(Math.abs(det) < 1e-9) return null;
  const cx = (D*C - B*E)/det, cy = (A*E - B*D)/det;
  let r = 0; for(const [x,y] of pts) r += Math.hypot(x-cx,y-cy); r /= n;
  return {cx, cy, r};
}

function mediana(a){ const s = [...a].sort((x,y)=>x-y); return s.length ? s[s.length>>1] : 0; }

/* Rayos desde el centro: radio interior/exterior por cada grado. */
function perfil(M, w, h, cx, cy){
  const rin = [], rout = [];
  for(let a=0; a<360; a++){
    const t = a*Math.PI/180, ca = Math.cos(t), sa = Math.sin(t);
    let first = -1, last = -1;
    for(let r=0; r<Math.hypot(w,h)/2; r+=0.5){
      const x = Math.round(cx + r*ca), y = Math.round(cy - r*sa);   // y hacia arriba en el dibujo
      if(x<0||y<0||x>=w||y>=h) break;
      if(M[y*w+x]){ if(first<0) first = r; last = r; }
    }
    rin.push(first < 0 ? null : first); rout.push(last < 0 ? null : last);
  }
  return {rin, rout};
}

/* Analiza una foto. opts: {buena (resultado de analizar de una foto buena, para comparar ancho), flipX, flipY, rot (0|90|180|270), XR (mm, para escala)} */
export function analizar(img, opts = {}){
  const {w, h} = img; let data = img.data;
  // rotación / espejo simples para alinear la foto con el dibujo
  const rot = (opts.rot || 0) % 360;
  let L = gris(data, w*h);
  let W = w, H = h;
  if(rot === 90 || rot === 270){ const N = new Float32Array(w*h); for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const v = L[y*w+x]; if(rot===90) N[x*h + (h-1-y)] = v; else N[(w-1-x)*h + y] = v; } L = N; W = h; H = w; }
  else if(rot === 180){ L = L.reverse(); }
  if(opts.flipX){ const N = new Float32Array(W*H); for(let y=0;y<H;y++) for(let x=0;x<W;x++) N[y*W+x] = L[y*W + (W-1-x)]; L = N; }
  if(opts.flipY){ const N = new Float32Array(W*H); for(let y=0;y<H;y++) for(let x=0;x<W;x++) N[y*W+x] = L[(H-1-y)*W + x]; L = N; }

  const th = otsu(L);
  const M0 = new Uint8Array(W*H); for(let i=0;i<W*H;i++) M0[i] = L[i] > th ? 1 : 0;
  const {mask, n} = mayorComponente(M0, W, H);
  if(!n) return {error:'No encontré el cordón en la foto. Toma la foto de frente, con buena luz y que el cordón se vea claro.'};

  // centro aproximado = centroide del cordón; luego se refina con el círculo
  let sx=0, sy=0, cnt=0; for(let y=0;y<H;y++) for(let x=0;x<W;x++) if(mask[y*W+x]){ sx+=x; sy+=y; cnt++; }
  let cx = sx/cnt, cy = sy/cnt;
  const p = perfil(mask, W, H, cx, cy);
  // puntos del borde exterior e interior para el ajuste de círculo
  const exP = [], inP = [];
  for(let a=0;a<360;a++){ const t=a*Math.PI/180; if(p.rout[a]!==null) exP.push([cx+p.rout[a]*Math.cos(t), cy-p.rout[a]*Math.sin(t)]); if(p.rin[a]!==null) inP.push([cx+p.rin[a]*Math.cos(t), cy-p.rin[a]*Math.sin(t)]); }
  const ce = ajustarCirculo(exP), ci = ajustarCirculo(inP);
  const c = ce && ci ? {cx:(ce.cx+ci.cx)/2, cy:(ce.cy+ci.cy)/2, rOut: ce.r, rIn: ci.r} : {cx, cy, rOut: mediana(p.rout.filter(v=>v!==null)), rIn: mediana(p.rin.filter(v=>v!==null))};
  const rMed = (c.rOut + c.rIn)/2;

  // ancho por ángulo medido desde el centro refinado
  const q = perfil(mask, W, H, c.cx, c.cy);
  const ancho = [], hay = [];
  for(let a=0;a<360;a++){ const ok = q.rin[a]!==null && q.rout[a]!==null; hay.push(ok); ancho.push(ok ? q.rout[a]-q.rin[a] : 0); }
  const vals = ancho.filter((v,i)=>hay[i]);
  const anchoMed = mediana(vals);

  // huecos: tramos sin cordón (≥ 8°)
  const huecos = [], bolas = [];
  let runStart = null;
  for(let a=0; a<=360; a++){ const aa = a%360; const vac = !hay[aa];
    if(vac && runStart===null) runStart = a;
    if(!vac && runStart!==null){ if(a - runStart >= 8) huecos.push({ang: norm(((runStart + a)/2)), grados: a-runStart}); runStart=null; } }
  // bolas: ancho > 1.45× la mediana, tramo ≥ 5°
  let bs = null;
  for(let a=0; a<=360; a++){ const aa=a%360; const big = hay[aa] && ancho[aa] > 1.45*anchoMed;
    if(big && bs===null) bs = a; if(!big && bs!==null){ if(a-bs >= 5) bolas.push({ang: norm((bs+a)/2), grados: a-bs}); bs=null; } }

  // grueso / delgado: contra la foto buena si la hay, si no contra el ancho que el cordón debería tener (0.35·radio)
  const ref = opts.buena?.anchoMed ?? null;
  let grosor = 'normal', ratio = ref ? anchoMed / ref : null;
  if(ratio !== null){ if(ratio > 1.25) grosor = 'grueso'; else if(ratio < 0.8) grosor = 'delgado'; }

  // descentrado: centro del cordón vs centro de referencia (la foto buena, o el centro de la imagen)
  const refC = opts.buena?.centro ?? {cx: W/2, cy: H/2};
  const dxPx = c.cx - refC.cx, dyPx = -(c.cy - refC.cy);   // dy hacia arriba (atrás)
  const pxPorMM = opts.XR ? rMed / opts.XR : null;
  const desc = pxPorMM ? {dx: dxPx/pxPorMM, dy: dyPx/pxPorMM, mm: Math.hypot(dxPx,dyPx)/pxPorMM} : {dx: dxPx, dy: dyPx, mm: null};

  return {
    error: null, w: W, h: H, umbral: th,
    centro: {cx: c.cx, cy: c.cy}, radio: rMed, anchoMed, pxPorMM,
    huecos, bolas, grosor, ratio, desc,
    perfil: ancho.map((v,a)=>({a, v: hay[a]?v:null})),
    mascara: mask,
  };
}

/* Foto buena: se guarda el centro y el ancho típico para comparar. */
export function calibrar(res){ return res.error ? null : {centro: res.centro, anchoMed: res.anchoMed}; }

/* Dibuja la detección sobre la foto (para que la veas). */
export function superponer(canvas, img, res){
  canvas.width = res.w; canvas.height = res.h; const g = canvas.getContext('2d');
  const im = g.createImageData(res.w, res.h), d = im.data;
  for(let i=0;i<res.w*res.h;i++){ const v = res.mascara[i] ? 0 : 0; const j=i*4; const lum = (img.data[j]*0.3+img.data[j+1]*0.6+img.data[j+2]*0.1)*0.5;
    if(res.mascara[i]){ d[j]=60; d[j+1]=220; d[j+2]=110; } else { d[j]=d[j+1]=d[j+2]=lum; } d[j+3]=255; }
  g.putImageData(im,0,0);
  const cx = res.centro.cx, cy = res.centro.cy, r = res.radio;
  g.lineWidth = Math.max(2, res.w/300); g.setLineDash([6,6]); g.strokeStyle = '#8A8F98';
  g.beginPath(); g.arc(res.w/2, res.h/2, r, 0, Math.PI*2); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#3A6DFF'; g.beginPath(); g.arc(cx, cy, 6, 0, Math.PI*2); g.stroke();
  g.fillStyle = '#E5484D'; g.strokeStyle = '#E5484D';
  for(const b of res.bolas){ const t=b.ang*Math.PI/180; g.beginPath(); g.arc(cx + r*Math.cos(t), cy - r*Math.sin(t), res.w/60, 0, Math.PI*2); g.fill(); }
  for(const hh of res.huecos){ const t=hh.ang*Math.PI/180; g.beginPath(); g.arc(cx + r*Math.cos(t), cy - r*Math.sin(t), res.w/50, 0, Math.PI*2); g.stroke(); }
}

/* Análisis con referencia FIJA (la cámara no se mueve): centro y radio salen de una foto buena,
   no del centroide del cordón (que se corre cuando el cordón está abierto o descentrado).
   opts: {ref:{cx,cy,r,ancho} (px), XR (mm)}.
   Un ángulo está cubierto si hay cordón dentro de la franja radial [r - mitad, r + mitad] alrededor de la referencia. */
export function analizarRef(img, opts = {}){
  const {w, h} = img;
  const ref = opts.ref; if(!ref) return {error:'Falta la foto buena de referencia.'};
  const L = gris(img.data, w*h);
  const th = otsu(L);
  const M0 = new Uint8Array(w*h); for(let i=0;i<w*h;i++) M0[i] = L[i] > th ? 1 : 0;
  const {mask, n} = mayorComponente(M0, w, h);
  if(!n) return {error:'No encontré el cordón en la foto.'};

  const mitad = Math.max(4, ref.ancho * 0.75);          // franja fina (ancho del cordón)
  const busca = Math.max(mitad, ref.r * 0.35);          // franja de búsqueda: el cordón puede correrse ~0.8 mm
  const pts = (a, r0, r1) => { const out = []; const t = a*Math.PI/180, ca = Math.cos(t), sa = Math.sin(t);
    for(let r=r0; r<=r1; r+=0.5){ const x = Math.round(ref.cx + r*ca), y = Math.round(ref.cy - r*sa);
      if(x<0||y<0||x>=w||y>=h) continue; if(mask[y*w+x]) out.push(r); } return out; };

  const cub = [], wid = [];
  for(let a=0;a<360;a++){
    const hits = pts(a, ref.r - busca, ref.r + busca);
    cub.push(hits.length >= 2);                          // umbral bajo: 2 muestras (≈1 px) bastan
    const todo = pts(a, ref.r - 2*mitad, ref.r + 2*mitad);
    wid.push(todo.length ? Math.max(...todo) - Math.min(...todo) : 0);
  }
  const huecos = [], bolas = [];
  // huecos: tramos descubiertos ≥ 8°
  let rs = null;
  for(let a=0;a<=360;a++){ const c = cub[a%360];
    if(!c && rs===null) rs = a;
    if(c && rs!==null){ if(a-rs >= 8) huecos.push({ang: norm((rs+a)/2), grados: a-rs}); rs = null; } }
  // ancho medio de los tramos cubiertos
  const anchos = wid.filter((v,i)=>cub[i] && v > 0);
  const anchoMed = mediana(anchos);
  // bolas: ancho > 1.45× la referencia, tramo ≥ 5°
  let bs = null;
  for(let a=0;a<=360;a++){ const big = cub[a%360] && wid[a%360] > 1.45*ref.ancho;
    if(big && bs===null) bs = a; if(!big && bs!==null){ if(a-bs >= 5) bolas.push({ang: norm((bs+a)/2), grados: a-bs}); bs = null; } }
  // grueso / delgado contra el ancho de la foto buena
  const ratio = anchos.length ? anchoMed / ref.ancho : null;
  const grosor = ratio === null ? 'normal' : ratio > 1.25 ? 'grueso' : ratio < 0.8 ? 'delgado' : 'normal';
  // descentrado: mismo ajuste de círculo que analizar(), con el centro de referencia fijo.
  // Con el anillo casi cerrado (≥ 300°) es confiable; con cordón abierto solo es orientativo.
  const cubiertos = cub.filter(Boolean).length;
  const f = analizar(img, {XR: opts.XR, buena: {centro: {cx: ref.cx, cy: ref.cy}, anchoMed: ref.ancho}});
  const desc = f.error ? null : f.desc, descFiable = cubiertos >= 300;
  return {error:null, w, h, umbral: th, cubiertos, huecos, bolas, grosor, ratio, anchoMed, desc, descFiable, cub, mascara: mask};
}
