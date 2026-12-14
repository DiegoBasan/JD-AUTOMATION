/* Lector DataMatrix en segundo plano (Web Worker) con zxing-cpp compilado a WebAssembly (vendor/, MIT / Apache-2.0).
   Recibe una imagen en grises y prueba varias "pasadas" de preprocesado; contesta con lo que encuentre.
   Pasadas:
     normal   – tal cual (binarizado local, rotado, invertido, reducido)
     global   – contraste estirado + binarizado global (fondos parejos, láser tenue)
     ruido    – quitar ruido (impresión con manchas, código gastado)
     puntos-* – micropercusión (dot-peen): "cierra" los puntos dilatando lo oscuro a varias escalas
     grande   – amplía 2x (códigos muy chicos en la toma) */
importScripts('vendor/zxing-reader.js');
const Z = self.ZXingWASM;
Z.prepareZXingModule({
  overrides: { locateFile: (p, pre) => p.endsWith('.wasm') ? new URL('vendor/zxing_reader.wasm', self.location.href).href : pre + p },
  fireImmediately: true,
});

const BASE = { formats: ['DataMatrix'], textMode: 'Plain', tryHarder: true, tryRotate: true, tryInvert: true, tryDownscale: true, maxNumberOfSymbols: 4 };

/* ---------- utilidades de imagen (gris: Uint8ClampedArray w*h) ---------- */
function escalar(g, w, h, f){
  const W = Math.max(1, Math.round(w*f)), H = Math.max(1, Math.round(h*f)), o = new Uint8ClampedArray(W*H);
  if(f < 1){   // promedio por bloque (sin aliasing)
    for(let y=0;y<H;y++){ const y0 = Math.floor(y/f), y1 = Math.min(h, Math.floor((y+1)/f));
      for(let x=0;x<W;x++){ const x0 = Math.floor(x/f), x1 = Math.min(w, Math.floor((x+1)/f)); let s=0, n=0;
        for(let yy=y0;yy<y1;yy++){ const r = yy*w; for(let xx=x0;xx<x1;xx++){ s += g[r+xx]; n++; } } o[y*W+x] = n ? s/n : 0; } }
  } else {
    for(let y=0;y<H;y++){ const sy = Math.min(h-1, y/f|0); for(let x=0;x<W;x++) o[y*W+x] = g[sy*w + Math.min(w-1, x/f|0)]; }
  }
  return {g:o, w:W, h:H};
}
function estirar(g){   // contraste: percentil 2 % → 0, 98 % → 255
  const hist = new Uint32Array(256); for(const v of g) hist[v]++;
  const n = g.length; let a=0, b=255, c=0;
  for(let i=0;i<256;i++){ c += hist[i]; if(c > n*0.02){ a = i; break; } }
  c = 0; for(let i=255;i>=0;i--){ c += hist[i]; if(c > n*0.02){ b = i; break; } }
  if(b - a < 8) return g;
  const o = new Uint8ClampedArray(n), k = 255/(b-a); for(let i=0;i<n;i++) o[i] = (g[i]-a)*k; return o;
}
function minimo(g, w, h, r, oscuro){   // dilata lo oscuro (o lo claro) con ventana cuadrada (2r+1), separable
  const t = new Uint8ClampedArray(g.length), o = new Uint8ClampedArray(g.length), op = oscuro ? Math.min : Math.max;
  for(let y=0;y<h;y++){ const row = y*w; for(let x=0;x<w;x++){ let m = g[row+x]; for(let d=-r; d<=r; d++){ const xx = x+d; if(xx>=0 && xx<w) m = op(m, g[row+xx]); } t[row+x] = m; } }
  for(let y=0;y<h;y++){ for(let x=0;x<w;x++){ let m = t[y*w+x]; for(let d=-r; d<=r; d++){ const yy = y+d; if(yy>=0 && yy<h) m = op(m, t[yy*w+x]); } o[y*w+x] = m; } }
  return o;
}
function aImagen(g, w, h){ const d = new Uint8ClampedArray(w*h*4); for(let i=0,j=0;i<g.length;i++,j+=4){ d[j]=d[j+1]=d[j+2]=g[i]; d[j+3]=255; } return new ImageData(d, w, h); }

/* cada pasada devuelve {img, opts, f} (f = factor para regresar coordenadas a la imagen original) */
function pasada(nombre, g, w, h){
  const lado = Math.max(w, h);
  if(nombre === 'normal') return { img: aImagen(g, w, h), opts: BASE, f: 1 };
  if(nombre === 'global') return { img: aImagen(estirar(g), w, h), opts: { ...BASE, binarizer: 'GlobalHistogram' }, f: 1 };
  if(nombre === 'ruido') return { img: aImagen(estirar(g), w, h), opts: { ...BASE, tryDenoise: true }, f: 1 };
  if(nombre === 'grande'){ if(lado > 1100) return null; const e = escalar(g, w, h, 2); return { img: aImagen(e.g, e.w, e.h), opts: BASE, f: 2 }; }
  const m = nombre.match(/^puntos-(\d+)-(\d)(c?)$/);   // puntos-<lado objetivo>-<radio>[c = puntos claros]
  if(m){ const f = Math.min(1, +m[1] / lado), e = f < 1 ? escalar(g, w, h, f) : {g, w, h};
    const c = minimo(estirar(e.g), e.w, e.h, +m[2], !m[3]); return { img: aImagen(c, e.w, e.h), opts: { ...BASE, tryDenoise: true }, f }; }
  return null;
}
const PASADAS_VIVO = ['normal', 'puntos-600-2', 'global', 'puntos-900-2', 'ruido', 'puntos-450-1', 'puntos-600-2c'];
const PASADAS_FOTO = ['normal', 'global', 'ruido', 'grande', 'puntos-450-1', 'puntos-600-2', 'puntos-800-2', 'puntos-1000-1', 'puntos-1000-2', 'puntos-1000-3', 'puntos-1400-1', 'puntos-1400-2', 'puntos-1400-3', 'puntos-600-2c', 'puntos-900-2c', 'puntos-1200-2c'];

async function leer(g, w, h, nombres){
  for(const n of nombres){
    const p = pasada(n, g, w, h); if(!p) continue;
    const r = (await Z.readBarcodes(p.img, p.opts)).filter(x => x.isValid);
    if(r.length) return r.map(x => ({ text: x.text, bytes: Array.from(x.bytes || []), formato: x.format, id: x.symbologyIdentifier, tipo: x.contentType,
      pos: ['topLeft','topRight','bottomRight','bottomLeft'].map(k => ({ x: x.position[k].x / p.f, y: x.position[k].y / p.f })), pasada: n, version: x.version, ec: x.ecLevel }));
  }
  return [];
}

self.onmessage = async ({data}) => {
  const {id, g, w, h, modo, pasadas} = data;
  try{
    const nombres = pasadas || (modo === 'foto' ? PASADAS_FOTO : PASADAS_VIVO);
    const t = performance.now();
    const res = await leer(new Uint8ClampedArray(g), w, h, nombres);
    self.postMessage({ id, res, ms: Math.round(performance.now() - t) });
  }catch(e){ self.postMessage({ id, res: [], error: String(e && e.message || e) }); }
};
self.postMessage({ listo: true });
