import {backTap} from './back.js'
const buildings=new URLSearchParams(location.search).has('live')?import('./architecture.js'):null
const livePack=new URLSearchParams(location.search).has("live")?import("./live.js"):null
// Stadium 3D · BM®P Spaces seat viewer prototype
// Generic modern football stadium built in code: rounded-rectangle bowl, two tiers, VIP glass band,
// sky lighting with real shadows, AO and bloom.
// Every seat is a real instanced object with sector / row / number, ready for ticketing.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* ------------------------------------------------------------------ */
/* Dimensions (metres)                                                 */
/* ------------------------------------------------------------------ */
const PITCH = { hl: 52.5, hw: 34 };
// Inner edge of the bowl: a rounded rectangle around the pitch. Every row is an exact offset of it,
// so rows stay parallel to the touchlines and curve evenly in the corners.
const RX = 92, RZ = 61, RC = 49;
const CX = RX - RC, CZ = RZ - RC;
const SEAT_PITCH = 0.5;
const BLOCK_SEATS = 200;   // target size of the blocks a sector is cut into
const AISLE = 0.7;          // half width of the stairway between sectors

const T1 = { n: 1, name: 'المدرج السفلي', start: 0, front: 0, base: 1.3, rows: 24, depth: 0.82, rise: 0.4 };
const T2 = { n: 2, name: 'المدرج العلوي', start: 20.5, front: 14.6, base: 16.2, rows: 30, depth: 0.85, rise: 0.6 };
for (const t of [T1, T2]) { t.endD = t.start + t.rows * t.depth; t.endY = t.base + t.rows * t.rise; }
const VIP_D = 23.5;                  // glass front of the hospitality boxes between the tiers
const FACADE_D = 49;

/* ------------------------------------------------------------------ */
/* Bowl path                                                           */
/* ------------------------------------------------------------------ */
const segs = []; let PERIM = 0;
const addLine = (p0, dir, n, len) => { segs.push({ k: 'l', s0: PERIM, len, p0, dir, n }); PERIM += len; };
const addArc = (c, a0) => { const len = (RC * Math.PI) / 2; segs.push({ k: 'a', s0: PERIM, len, c, a0 }); PERIM += len; };
addLine([RX, -CZ], [0, 1], [1, 0], 2 * CZ);
addArc([CX, CZ], 0);
addLine([CX, RZ], [-1, 0], [0, 1], 2 * CX);
addArc([-CX, CZ], Math.PI / 2);
addLine([-RX, CZ], [0, -1], [-1, 0], 2 * CZ);
addArc([-CX, -CZ], Math.PI);
addLine([-CX, -RZ], [1, 0], [0, -1], 2 * CX);
addArc([CX, -CZ], Math.PI * 1.5);

// Position, outward normal and tangent at arc length s of the inner edge
function frame(s) {
  s = ((s % PERIM) + PERIM) % PERIM;
  let g = segs[segs.length - 1];
  for (const q of segs) if (s < q.s0 + q.len) { g = q; break; }
  const u = s - g.s0;
  if (g.k === 'l') return { x: g.p0[0] + g.dir[0] * u, z: g.p0[1] + g.dir[1] * u, nx: g.n[0], nz: g.n[1], tx: g.dir[0], tz: g.dir[1], arc: false };
  const a = g.a0 + u / RC, c = Math.cos(a), si = Math.sin(a);
  return { x: g.c[0] + RC * c, z: g.c[1] + RC * si, nx: c, nz: si, tx: -si, tz: c, arc: true };
}
const P = (s, d, y) => { const f = frame(s); return [f.x + f.nx * d, y, f.z + f.nz * d]; };

// Values of s spaced `step` metres apart along the ring at offset d (corners stretch with d)
function sAlong(s0, s1, d, step) {
  const out = []; let s = s0;
  while (s < s1) { out.push(s); const f = frame(s); s += f.arc ? (step * RC) / (RC + d) : step; }
  out.push(s1);
  return out;
}

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(2026);

/* ------------------------------------------------------------------ */
/* Renderer, scene, camera                                             */
/* ------------------------------------------------------------------ */
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth<700?1.5:2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.62;
const gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info')
const lite=!!(ext&&/swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)))||navigator.deviceMemory<=4
renderer.shadowMap.enabled = !lite;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
const MAX_ANISO = Math.min(lite?4:12,renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, innerHeight ? innerWidth / innerHeight : 1.6, 0.3, 12000);   // a tab opened in the background can start at 0 x 0
// First view: straight down and fixed. Pitch runs across the screen (along it on portrait screens).
const UP_SKY = new THREE.Vector3(0, 1, 0);
const portrait = () => innerWidth / innerHeight < 1;
const homeUp = () => (portrait() ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, -1));
const HOME = { target: new THREE.Vector3(0, 0, 0) };
function homePos() {
  const hx = RX + 50, hz = RZ + 50, tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const [vert, horiz] = portrait() ? [hx, hz] : [hz, hx];
  const dist = Math.max(vert / tanH, horiz / (tanH * camera.aspect)) * 1.15 + 45;
  return new THREE.Vector3(0, dist, 0);
}
camera.position.copy(homePos());

const controls = new OrbitControls(camera, canvas);
controls.target.copy(HOME.target);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.enabled = false;   // the zenith view is fixed; orbiting only at stand level
camera.up.copy(homeUp());
camera.lookAt(HOME.target);

/* ------------------------------------------------------------------ */
/* Textures (all generated, no downloads)                              */
/* ------------------------------------------------------------------ */
function canvasTex(w, h, draw, { srgb = true, repeat = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = MAX_ANISO;
  return tex;
}
function speckle(g, w, h, n, colors, rMin, rMax, alpha) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.4 + rnd() * 0.6);
    g.fillStyle = colors[(rnd() * colors.length) | 0];
    const r = rMin + rnd() * (rMax - rMin);
    g.fillRect(rnd() * w, rnd() * h, r, r);
  }
  g.globalAlpha = 1;
}
function stains(g, w, h, n, dark, light, a) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 90;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${rnd() < 0.55 ? dark : light},${a})`); grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  }
}
// Height drawing → tiling normal map
function heightToNormal(drawHeight, w, strength, blur = 2, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  drawHeight(g,w,h); if(blur){g.filter="blur("+blur+"px)";g.drawImage(c,0,0);g.filter="none"}
  const src = g.getImageData(0, 0, w, h).data, out = g.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    out.data[i] = (-dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255;
    out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = MAX_ANISO;
  return tex;
}

// Cast concrete: 4 m tile with stains, grit and faint formwork joints
const concreteTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#9d9c98'; g.fillRect(0, 0, w, h);
  stains(g, w, h, 26, '70,70,68', '190,188,182', 0.16);
  speckle(g, w, h, 4000, ['#7f7e7a', '#b3b2ad', '#8e8d89', '#6a6965'], 1, 2, 0.45);
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 255, w, 2); g.fillRect(255, 0, 2, h);
  for (let i = 0; i < 6; i++) { // rain streaks
    const x = rnd() * w, len = 60 + rnd() * 200;
    const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, 'rgba(40,40,38,0.12)'); gr.addColorStop(1, 'rgba(40,40,38,0)');
    g.fillStyle = gr; g.fillRect(x, rnd() * h, 3 + rnd() * 6, len);
  }
}, { repeat: true });
const concreteRough = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 6000, ['#a0a0a0', '#ffffff'], 1, 3, 0.5);
}, { srgb: false, repeat: true });
const concreteNormal = heightToNormal((g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 9000, ['#5a5a5a', '#a8a8a8'], 1, 3, 0.8);
}, 256, 2.2, 0.6);

// Pitch: one lawn to the first row, mowing stripes, FIFA markings painted at up to 24 px/m
const GRASS = { W: RX * 2, H: RZ * 2 };
const PX = Math.min(lite?10:20, Math.floor(renderer.capabilities.maxTextureSize / GRASS.W));
const grassTex = canvasTex(Math.ceil(GRASS.W * PX), Math.ceil(GRASS.H * PX), (g, w, h) => {
  const cx = w / 2, cy = h / 2, m = (v) => v * PX, area = (w * h) / (m(1) * m(1));
  g.fillStyle = '#3d7a3a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    const x = rnd() * w, y = rnd() * h, r = m(3 + rnd() * 14), light = rnd() < 0.5;
    const blob = g.createRadialGradient(x, y, 0, x, y, r);
    blob.addColorStop(0, light ? 'rgba(130,180,90,0.10)' : 'rgba(20,55,25,0.12)'); blob.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = blob; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const band = m(105 / 18);
  g.filter = `blur(${Math.round(m(0.2))}px)`;
  for (let x = cx - band * 30, i = 0; x < w; x += band, i++) {
    g.fillStyle = i % 2 ? 'rgba(10,40,15,0.18)' : 'rgba(175,220,140,0.12)';
    g.fillRect(x, -10, band, h + 20);
  }
  g.filter = 'none';
  for (const [x, y, rx, ry, a] of [[cx, cy, 11, 8, 0.12], [cx - m(48.5), cy, 6, 4.5, 0.2], [cx + m(48.5), cy, 6, 4.5, 0.2]]) {
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const wear = g.createRadialGradient(0, 0, 0, 0, 0, m(rx));
    wear.addColorStop(0, `rgba(150,130,75,${a})`); wear.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = wear; g.fillRect(-m(rx), -m(rx), m(rx) * 2, m(rx) * 2); g.restore();
  }
  const blades = Math.round(area * (lite?1:5));
  for (const [col, alpha] of [['#244f29', 0.5], ['#2f6634', 0.45], ['#4a8a49', 0.4], ['#5d9c55', 0.3], ['#86b872', 0.16]]) {
    g.strokeStyle = col; g.globalAlpha = alpha; g.lineWidth = Math.max(1, m(0.025)); g.beginPath();
    for (let i = 0; i < blades / 5; i++) {
      const x = rnd() * w, y = rnd() * h, len = m(0.05 + rnd() * 0.09), ang = (rnd() - 0.5) * 0.9 + (rnd() < 0.5 ? 0 : Math.PI);
      g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  const layer = document.createElement('canvas'); layer.width = w; layer.height = h;
  const lg = layer.getContext('2d');
  g.save();g.translate(cx,cy);
 for(let lane=0;lane<8;lane++){
 const radius=m(41.5+lane*1.22),end=m(37)
 g.beginPath();g.arc(end,0,radius,-Math.PI/2,Math.PI/2);g.arc(-end,0,radius,Math.PI/2,1.5*Math.PI);g.closePath()
 g.strokeStyle=lane%2?'#215baa':'#1b53a4';g.lineWidth=m(1.27);g.stroke()
 g.lineWidth=m(.095);g.strokeStyle='#cadff8';g.stroke()
 }
 for(let i=0;i<8;i++){g.fillStyle='white';g.fillRect(m(32+i*.6),m(41+i*1.22),m(.15),m(1.2))}
 g.font='bold '+m(.85)+'px Arial';g.textAlign='center';g.textBaseline='middle'
 for(let side of [0,1]){
  g.rotate(Math.PI);g.fillStyle='#f6f9fa'
  g.fillRect(m(28),m(40.9),m(.1),m(9.75))
  for(let lane=0;lane<8;lane++){
   const y=m(41.5+lane*1.22)
   g.fillText(String(lane+1),m(29),y)
   g.fillRect(m(-21+lane*1.8),y-m(.55),m(.12),m(1.1))
  }
 }
 g.restore()
 drawMarkings(lg, w, h, m);
  lg.globalCompositeOperation = 'destination-out';
  speckle(lg, w, h, Math.round(area * 0.7), ['#000'], 1, Math.max(2, m(0.04)), 0.4);
  g.globalAlpha = 0.94; g.drawImage(layer, 0, 0); g.globalAlpha = 1;
});
function drawMarkings(g, w, h, m) {
  const cx = w / 2, cy = h / 2, L = m(105), Wd = m(68), ox = cx - L / 2, oy = cy - Wd / 2;
  g.strokeStyle = '#f4f6f2'; g.fillStyle = '#f4f6f2'; g.lineWidth = m(0.12); g.lineCap = 'round';
  g.strokeRect(ox, oy, L, Wd);
  g.beginPath(); g.moveTo(cx, oy); g.lineTo(cx, oy + Wd); g.stroke();
  g.beginPath(); g.arc(cx, cy, m(9.15), 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(cx, cy, m(0.2), 0, Math.PI * 2); g.fill();
  for (const dir of [1, -1]) {
    const gx = cx + (dir * L) / 2;
    g.strokeRect(dir > 0 ? gx - m(16.5) : gx, cy - m(20.16), m(16.5), m(40.32));
    g.strokeRect(dir > 0 ? gx - m(5.5) : gx, cy - m(9.16), m(5.5), m(18.32));
    const spot = gx - dir * m(11);
    g.beginPath(); g.arc(spot, cy, m(0.2), 0, Math.PI * 2); g.fill();
    const a = Math.acos(5.5 / 9.15);
    g.beginPath();
    if (dir > 0) g.arc(spot, cy, m(9.15), Math.PI - a, Math.PI + a); else g.arc(spot, cy, m(9.15), -a, a);
    g.stroke();
  }
  for (const [x, y, a0] of [[ox, oy, 0], [ox + L, oy, Math.PI / 2], [ox + L, oy + Wd, Math.PI], [ox, oy + Wd, Math.PI * 1.5]]) {
    g.beginPath(); g.arc(x, y, m(1), a0, a0 + Math.PI / 2); g.stroke();
  }
}
const grassNormal = heightToNormal((g) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * 512, y = rnd() * 512, len = 4 + rnd() * 9, ang = (rnd() - 0.5) * 1.2 - Math.PI / 2;
    g.strokeStyle = rnd() < 0.5 ? '#c8c8c8' : '#3a3a3a'; g.lineWidth = 1 + rnd() * 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke();
  }
}, 512, 3.2, 0.6);
grassNormal.repeat.set(GRASS.W / 2.3, GRASS.H / 2.3);

// Goal net: white mesh on transparent
const netTex = canvasTex(64, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke();
}, { repeat: true });

// LED ribbon content (no third-party brands)
const ledTex = canvasTex(1024, 64, (g, w, h) => {
  g.fillStyle = '#04060b'; g.fillRect(0, 0, w, h);
  const grad = g.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#0e3d8c'); grad.addColorStop(0.5, '#0a7d73'); grad.addColorStop(1, '#0e3d8c');
  g.fillStyle = grad; g.globalAlpha = 0.6; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
  g.fillStyle = '#ffffff'; g.font = 'bold 38px Helvetica, Arial, sans-serif'; g.textBaseline = 'middle';
  for (let x = 24; x < w; x += 340) g.fillText('CAIRO', x, h / 2 + 2);
  for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, y, w, 1); }
}, { repeat: true });

// Corner video screen
const screenTex = canvasTex(1024, 512, (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0a1530'); bg.addColorStop(1, '#03060f');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 54px Helvetica, Arial, sans-serif'; g.fillText('CAIRO', w / 2, 90);
  g.font = 'bold 150px Helvetica, Arial, sans-serif'; g.fillText('القاهرة', w / 2, 270);
  g.font = '40px Helvetica, Arial, sans-serif'; g.fillStyle = '#9fb4d9';
  g.fillText('INTERNATIONAL STADIUM',w/2,420);
  for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, w, 1); }
});

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */
const concreteMat = new THREE.MeshStandardMaterial({
  color: 0xc9c7c1, map: concreteTex, roughnessMap: concreteRough, normalMap: concreteNormal,
  normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.92,
});
const concreteDark = concreteMat.clone(); concreteDark.color.set(0x77756f);
const greyMetal = new THREE.MeshStandardMaterial({ color: 0x8d9197, roughness: 0.45, metalness: 0.7 });
const darkMetal = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.5, metalness: 0.6 });
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x9fb3c2, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false,
});
const vipGlass = new THREE.MeshPhysicalMaterial({ color: 0x1c2833, roughness: 0.05, metalness: 0.4, envMapIntensity: 1.4, side: THREE.DoubleSide });
const yellowMat = new THREE.MeshStandardMaterial({ color: 0xe8c33a, roughness: 0.6 });
const ledMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: ledTex, emissiveIntensity: 1.6, roughness: 0.4 });
const screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 1.5 });

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */
class Builder {
  constructor() { this.pos = []; this.uv = []; }
  // a→b runs along the ring, a→d across it. Normal = (b-a) × (d-a).
  quad(a, b, c, d, [u0, v0, u1, v1] = [0, 0, 1, 1]) {
    this.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
}
const dist = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2]);

// Full ring band between (d0, y0) and (d1, y1). flip = face the other way. UVs in metres / tile.
function ringBand(d0, y0, d1, y1, { flip = false, tile = 4, step = 2 } = {}) {
  const B = new Builder();
  const dRef = Math.max(d0, d1);
  const ss = sAlong(0, PERIM, dRef, step);
  const across = Math.hypot(d1 - d0, y1 - y0) / tile;
  let u = 0;
  for (let i = 0; i < ss.length - 1; i++) {
    const a = P(ss[i], d0, y0), b = P(ss[i + 1], d0, y0), c = P(ss[i + 1], d1, y1), d = P(ss[i], d1, y1);
    const u1 = u + dist(a, b) / tile;
    if (flip) B.quad(b, a, d, c, [u1, 0, u, across]); else B.quad(a, b, c, d, [u, 0, u1, across]);
    u = u1;
  }
  return B.geometry();
}
const wallRing = (d, y0, y1, opt) => ringBand(d, y0, d, y1, opt);   // vertical, faces the pitch
const add = (geo, mat, { cast = true, receive = true } = {}) => {
  const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; scene.add(m); return m;
};

/* ------------------------------------------------------------------ */
/* Sectors                                                             */
/* ------------------------------------------------------------------ */
// 18 sectors per tier: 3 behind each goal, 4 along each touchline, 1 in each corner
const ARC = (RC * Math.PI) / 2;
const LAYOUT = [];
{
  let s = 0;
  const push = (count, len, side, corner = false) => {
    for (let i = 0; i < count; i++) { LAYOUT.push({ s0: s + (len * i) / count, s1: s + (len * (i + 1)) / count, side, corner }); }
    s += len;
  };
  push(3, 2 * CZ, 'North End');
  push(4, ARC, 'Corner', true);
  push(4, 2 * CX, 'Main Stand');
  push(4, ARC, 'Corner', true);
  push(3, 2 * CZ, 'South End');
  push(4, ARC, 'Corner', true);
  push(4, 2 * CX, 'Opposite Stand');
  push(4, ARC, 'Corner', true);
}

function terraceGeometry(t, s0, s1) {
  const B = new Builder();
  const ss = sAlong(s0, s1, t.endD, 2.5);
  const rowU = new Float32Array(t.rows + 3);
  for (let k = 0; k < ss.length - 1; k++) {
    const sa = ss[k], sb = ss[k + 1];
    const run = (d) => dist(P(sa, d, 0), P(sb, d, 0)) / 4;
    // Front wall
    { const L = run(t.start); B.quad(P(sa, t.start, t.front), P(sb, t.start, t.front), P(sb, t.start, t.base), P(sa, t.start, t.base), [rowU[0], t.front / 4, rowU[0] + L, t.base / 4]); }
    for (let r = 0; r < t.rows; r++) {
      const d0 = t.start + r * t.depth, d1 = d0 + t.depth, y0 = t.base + r * t.rise, y1 = y0 + t.rise;
      const u0 = rowU[r + 1], u1 = u0 + run(d0);
      rowU[r + 1] = u1;
      B.quad(P(sa, d0, y0), P(sb, d0, y0), P(sb, d1, y0), P(sa, d1, y0), [u0, d0 / 4, u1, d1 / 4]);   // tread
      B.quad(P(sa, d1, y0), P(sb, d1, y0), P(sb, d1, y1), P(sa, d1, y1), [u0, y0 / 4, u1, y1 / 4]);   // riser
    }
    // Back: walkway in front of the VIP boxes (lower tier) / top concourse with parapet (upper tier)
    const backD = t.n === 1 ? VIP_D : t.endD + 1.6;
    B.quad(P(sa, t.endD, t.endY), P(sb, t.endD, t.endY), P(sb, backD, t.endY), P(sa, backD, t.endY), [0, 0, run(t.endD), (backD - t.endD) / 4]);
    if (t.n === 2) {
      const pH = t.endY + 1.15;
      B.quad(P(sa, backD, t.endY), P(sb, backD, t.endY), P(sb, backD, pH), P(sa, backD, pH));
      B.quad(P(sa, backD, pH), P(sb, backD, pH), P(sb, backD + 0.3, pH), P(sa, backD + 0.3, pH));
      B.quad(P(sb, backD + 0.3, t.endY), P(sa, backD + 0.3, t.endY), P(sa, backD + 0.3, pH), P(sb, backD + 0.3, pH));
      B.quad(P(sa, backD + 0.3, t.endY), P(sb, backD + 0.3, t.endY), P(sb, FACADE_D, t.endY), P(sa, FACADE_D, t.endY));
      // Soffit over the lower-tier walkway
      B.quad(P(sb, t.start, t.front), P(sa, t.start, t.front), P(sa, VIP_D, t.front), P(sb, VIP_D, t.front));
    }
  }
  return B.geometry();
}

const SIDE_PRICE = { 'Main Stand': 1.45, 'Opposite Stand': 1.25, Corner: 0.9, 'North End': 0.8, 'South End': 0.8 };
const sectors = [];
for (const t of [T1, T2]) {
  LAYOUT.forEach((L, i) => {
    const number = t.n * 100 + i + 1;
    const mesh = add(terraceGeometry(t, L.s0, L.s1), concreteMat);
    const sector = { number, tier: t, ...L,side:({'Main Stand':'الدرجة الأولى','Opposite Stand':'الدرجة الثانية','North End':'خلف المرمى الأيمن','South End':"خلف المرمى الأيسر",'Corner':'المنحنى'})[L.side], sMid: (L.s0 + L.s1) / 2, mesh, seats: [], low: null, high: null };
    // Example pricing: upper tier cheaper, touchlines dearer than corners and goal ends
    sector.price = Math.round((t.n === 1 ? 60 : 42) * SIDE_PRICE[L.side] / 5) * 5;
    mesh.userData.sector = sector;
    sectors.push(sector);
  });
}
const hitMeshes = sectors.map((s) => s.mesh);

/* Aisle stairs: half-height steps with yellow nosings between sectors */
{
  const box = new THREE.BoxGeometry(1, 1, 1);
  const steps = [], noses = [];
  const o = new THREE.Object3D();
  for (const t of [T1, T2]) for (const L of LAYOUT) {
    const f = frame(L.s0), yaw = Math.atan2(-f.tz, f.tx);
    for (let r = 0; r < t.rows; r++) {
      const d0 = t.start + r * t.depth, y0 = t.base + r * t.rise, dHalf = d0 + t.depth / 2;
      const at = (d) => P(L.s0, d, 0);
      // intermediate step on the back half of the tread
      const c = at((dHalf + d0 + t.depth) / 2);
      o.position.set(c[0], y0 + t.rise / 4, c[2]); o.rotation.set(0, yaw, 0); o.scale.set(AISLE * 2 - 0.1, t.rise / 2, t.depth / 2); o.updateMatrix();
      steps.push(o.matrix.clone());
      for (const [d, y] of [[d0, y0], [dHalf, y0 + t.rise / 2]]) {
        const n = at(d + 0.04);
        o.position.set(n[0], y + 0.006, n[2]); o.scale.set(AISLE * 2 - 0.1, 0.012, 0.08); o.updateMatrix();
        noses.push(o.matrix.clone());
      }
    }
  }
  const stepMesh = new THREE.InstancedMesh(box, concreteMat, steps.length);
  steps.forEach((m, i) => stepMesh.setMatrixAt(i, m));
  stepMesh.castShadow = stepMesh.receiveShadow = true; scene.add(stepMesh);
  const noseMesh = new THREE.InstancedMesh(box, yellowMat, noses.length);
  noses.forEach((m, i) => noseMesh.setMatrixAt(i, m));
  noseMesh.receiveShadow = true; scene.add(noseMesh);
}

/* ------------------------------------------------------------------ */
/* Seats                                                               */
/* ------------------------------------------------------------------ */
// Low detail (all 50k seats): pan + reclined back. High detail: moulded shell on a pedestal.
const pan=new THREE.PlaneGeometry(.45,.39).rotateX(-Math.PI/2).translate(0,.44,.02)
const back=new THREE.PlaneGeometry(.45,.45).rotateX(-.16).translate(0,.66,-.19)
const lowSeatGeo=mergeGeometries([pan,back])
const highSeatGeo = (() => {
  const s = new THREE.Shape();
  const Q = (f, y) => [-f, y];
  s.moveTo(...Q(0.22, 0.395));
  s.quadraticCurveTo(...Q(0.25, 0.4), ...Q(0.235, 0.435));
  s.quadraticCurveTo(...Q(0.08, 0.418), ...Q(-0.08, 0.428));
  s.quadraticCurveTo(...Q(-0.155, 0.43), ...Q(-0.17, 0.5));
  s.quadraticCurveTo(...Q(-0.19, 0.7), ...Q(-0.215, 0.865));
  s.quadraticCurveTo(...Q(-0.235, 0.9), ...Q(-0.252, 0.862));
  s.quadraticCurveTo(...Q(-0.226, 0.68), ...Q(-0.2, 0.48));
  s.quadraticCurveTo(...Q(-0.18, 0.395), ...Q(-0.1, 0.39));
  s.lineTo(...Q(0.22, 0.395));
  const shell = new THREE.ExtrudeGeometry(s, { depth: 0.42, steps:livePack?7:1, curveSegments: lite?3:8, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.013, bevelSegments: lite?1:2 });
  shell.translate(0, 0, -0.21); shell.rotateY(Math.PI / 2);
  const tint = (geo, v) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(v), 3));
    g.deleteAttribute('uv'); g.clearGroups(); return g;
  };
  const post = new THREE.BoxGeometry(0.05, 0.39, 0.06); post.translate(0, 0.195, -0.12);
  const arm = new THREE.BoxGeometry(0.03, 0.03, 0.2); arm.translate(0, 0.37, -0.05);
  const foot = new THREE.BoxGeometry(0.16, 0.02, 0.12); foot.translate(0, 0.01, -0.12);
  const g = mergeGeometries([tint(shell, 1), tint(post, 0.2), tint(arm, 0.2), tint(foot, 0.2)]);
  g.computeVertexNormals(); return g;
})();
const lowSeatMat = new THREE.MeshLambertMaterial({ side:THREE.DoubleSide,color: 0xffffff });
const highSeatMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 });

// Seat colours: a mosaic of blues, like modern bowls (reads as "busy" even when empty)
// Seat palettes: 5 close tones each so the stand reads as plastic, not flat paint. `taken` is how
// sold seats show in the sector view (must contrast with the free colour).
const PALETTES = {
  azul: { seats: ['#1f4f92', '#22549a', '#1c4a8a', '#2a5ea6', '#1a4580'], taken: '#3b4048', label: 'Azul' },
  antracita: { seats: ['#35383d', '#2f3236', '#3b3f45', '#2b2d31', '#44484e'], taken: '#9aa0a8', label: 'Antracita' },
  rojo: { seats: ['#9c1b23', '#a5212a', '#8f1820', '#ad2730', '#84151c'], taken: '#4a3b3d', label: 'Rojo' },
  marino: { seats: ['#17294a', '#192d50', '#152645', '#1c3156', '#132240'], taken: '#5d6470', label: 'Azul marino' },
  gris: { seats: ['#a9adb3', '#a1a5ab', '#b1b5ba', '#9a9ea5', '#b8bcc1'], taken: '#55595f', label: 'Gris claro' },
  blanco: { seats: ['#dcdee1', '#d4d6da', '#e3e5e8', '#ccced2', '#e8eaec'], taken: '#6f737a', label: 'Blanco' },
  terracota: { seats: ['#b0563d', '#a84f37', '#b85c42', '#9f4a33', '#bd6247'], taken: '#55433d', label: 'Terracota' },
  burdeos: { seats: ['#6e1f2b', '#762331', '#681c27', '#7d2835', '#5f1924'], taken: '#9a8f90', label: 'Burdeos' },
};
const SEAT_PALETTE = 'azul';   // chosen by the client (2026-12-01), with the sand backdrop below
const PALETTE = PALETTES[SEAT_PALETTE].seats.map((c) => new THREE.Color(c));
const PALETTE_W = [0.4, 0.25, 0.18, 0.1, 0.07];
const pickColor = (r) => { let a = 0; for (let i = 0; i < PALETTE.length; i++) { a += PALETTE_W[i]; if (r < a) return PALETTE[i]; } return PALETTE[0]; };
const HILITE = new THREE.Color('#ffffff');
// Sold seats show in grey at every level, the zenith view included, so availability reads at a glance
const C_TAKEN = new THREE.Color(PALETTES[SEAT_PALETTE].taken);
const seatColor = (s) => (s.taken ? C_TAKEN : s.color);

const dummy = new THREE.Object3D();
let seatTotal = 0;
for (const sec of sectors) {
  const t = sec.tier, rand = mulberry32(sec.number * 7919);
  const occ = 0.3 + rand() * 0.35 + (sec.side === 'Main Stand' || sec.side === 'Opposite Stand' ? 0.12 : 0);
  for (let r = 0; r < t.rows; r++) {
    const d = t.start + r * t.depth + t.depth - 0.27, y = t.base + r * t.rise;
    // cumulative length along this row
    const N = Math.max(8, Math.ceil((sec.s1 - sec.s0) * 3)), pts = [], cum = [0];
    for (let i = 0; i <= N; i++) pts.push(sec.s0 + ((sec.s1 - sec.s0) * i) / N);
    const xyz = pts.map((s) => P(s, d, y));
    for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + dist(xyz[i - 1], xyz[i]));
    const Lr = cum[N], usable = Lr - AISLE * 2, count = Math.floor(usable / SEAT_PITCH), gap = usable / count;
    let j = 0;
    for (let k = 0; k < count; k++) {
      const a = AISLE + gap * (k + 0.5);
      while (j < N - 1 && cum[j + 1] < a) j++;
      const s = pts[j] + ((pts[j + 1] - pts[j]) * (a - cum[j])) / (cum[j + 1] - cum[j]);
      const f = frame(s), p = P(s, d, y);
      sec.seats.push({ x: p[0], y, z: p[2], yaw: Math.atan2(-f.nx, -f.nz), row: r + 1, num: k + 1, u: a / Lr, color: r===8 || r===19 ? new THREE.Color('#c6d8e4') : pickColor(rand()),
        taken: false });
    }
  }
  seatTotal += sec.seats.length;
  makeBlocks(sec);
  sec.low = seatMesh(sec, lowSeatGeo, lowSeatMat);
}
// Blocks: each sector is cut into ~200-seat blocks so seats can be chosen from close up. Row bands
// (front / back, or three bands on tall stands) times slices along the row; bigger sectors get more.
function makeBlocks(sec) {
  const t = sec.tier;
  const bands = t.rows > 26 ? 3 : 2;
  const cols = Math.max(1, Math.round(sec.seats.length / BLOCK_SEATS / bands));
  const rowsPer = Math.ceil(t.rows / bands);
  sec.bands = bands; sec.cols = cols;
  sec.blocks = [];
  for (let b = 0; b < bands; b++) for (let c = 0; c < cols; c++) {
    sec.blocks.push({ id: sec.blocks.length, band: b, col: c, r0: b * rowsPer + 1, r1: Math.min(t.rows, (b + 1) * rowsPer), seats: [] });
  }
  sec.seats.forEach((s, i) => {
    const b = Math.min(bands - 1, Math.floor((s.row - 1) / rowsPer)), c = Math.min(cols - 1, Math.floor(s.u * cols));
    s.block = b * cols + c;
    sec.blocks[s.block].seats.push(i);
  });
  // letters left to right, front to back (A, B, C... as on a printed seat map)
  sec.blocks.forEach((bl) => {
    bl.name = String.fromCharCode(65 + bl.id);
    const c = new THREE.Vector3();
    for (const i of bl.seats) c.add(new THREE.Vector3(sec.seats[i].x, sec.seats[i].y + 0.5, sec.seats[i].z));
    bl.centre = c.divideScalar(Math.max(1, bl.seats.length));
    const mid = sec.seats[bl.seats[Math.floor(bl.seats.length / 2)]];
    bl.facing = mid ? mid.yaw : 0;
    bl.free = () => bl.seats.reduce((n, i) => n + (sec.seats[i].taken ? 0 : 1), 0);
  });
}
function seatMesh(sec, geo, mat) {
  const m = new THREE.InstancedMesh(geo, mat, sec.seats.length);
  sec.seats.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, s.yaw, 0); dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, seatColor(s));
  });
  m.receiveShadow = true; m.castShadow = false;
  m.userData.sector = sec;
  scene.add(m);
  return m;
}
const tmpC = new THREE.Color();
function tintSector(sec, amount) {
  for (const m of [sec.low, sec.high]) {
    if (!m) continue;
    sec.seats.forEach((s, i) => m.setColorAt(i, tmpC.copy(seatColor(s)).lerp(HILITE, amount)));
    m.instanceColor.needsUpdate = true;
  }
}

/* ------------------------------------------------------------------ */
/* Bowl structure                                                      */
/* ------------------------------------------------------------------ */
// VIP boxes: dark glass front with mullions, between the tiers
add(wallRing(VIP_D, T1.endY, T2.front, { tile: 3 }), vipGlass);
{
  const box = new THREE.BoxGeometry(1, 1, 1), ss = sAlong(0, PERIM, VIP_D, 3.2), mats = [];
  for (const s of ss.slice(0, -1)) {
    const f = frame(s), p = P(s, VIP_D - 0.06, (T1.endY + T2.front) / 2);
    dummy.position.set(...p); dummy.rotation.set(0, Math.atan2(-f.tz, f.tx), 0); dummy.scale.set(0.12, T2.front - T1.endY, 0.12); dummy.updateMatrix();
    mats.push(dummy.matrix.clone());
  }
  const mull = new THREE.InstancedMesh(box, darkMetal, mats.length); mats.forEach((m, i) => mull.setMatrixAt(i, m)); scene.add(mull);
  dummy.scale.set(1, 1, 1);
}
// Screens sit beyond the upper walkway. No seating coordinates are removed.
{
 const screenBody=new THREE.BoxGeometry(20.8,10.8,.68)
 const surface=new THREE.PlaneGeometry(20,10)
 const support=new THREE.BoxGeometry(.42,7,.46)
 for(const end of [-1,1]){
  const rig=new THREE.Group()
  rig.position.set(end*(RX+T2.endD+1),T2.endY+8.5,0)
  rig.rotation.y=-end*Math.PI/2
  const housing=new THREE.Mesh(screenBody,darkMetal)
  const display=new THREE.Mesh(surface,screenMat);display.position.z=.36
  rig.add(housing,display)
  for(let k=-8;k<=8;k+=4){const post=new THREE.Mesh(support,greyMetal);post.position.set(k,-7,0);rig.add(post)}
  scene.add(rig)
 }
 // Single batched draw for recessed lights in the hospitality level.
 const bulbs=new THREE.InstancedMesh(new THREE.BoxGeometry(1.72,.1,.12),new THREE.MeshBasicMaterial({color:0xffdfad}),160)
 const mount=new THREE.Object3D()
 for(let j=0;j<160;j++){
  let s=PERIM*(j+.5)/160,f=frame(s)
  mount.position.set(...P(s,VIP_D-.26,T2.front-.48));mount.rotation.y=Math.atan2(-f.tz,f.tx)
  mount.updateMatrix();bulbs.setMatrixAt(j,mount.matrix)
 }
 scene.add(bulbs)
 // Rail posts and handrails at the top of the bowl.
 const positions=sAlong(0,PERIM,T2.endD,2.1)
 const rails=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),greyMetal,(positions.length-1)*3)
 let index=0
 for(let j=1;j<positions.length;j++){
  const s=(positions[j-1]+positions[j])/2,f=frame(s)
  const length=new THREE.Vector3(...P(positions[j],T2.endD,0)).distanceTo(new THREE.Vector3(...P(positions[j-1],T2.endD,0)))
  mount.rotation.y=Math.atan2(-f.tz,f.tx)
  for(const y of [1.58,2.04,1.56]){
   const post=y===1.56
   mount.position.set(...P(post?positions[j]:s,T2.endD,T2.endY+y))
   mount.scale.set(post?.075:length,post?1.04:.065,.07)
   mount.updateMatrix();rails.setMatrixAt(index++,mount.matrix)
  }
 }
 scene.add(rails)
}

// Glass balustrade along the lower-tier walkway
add(wallRing(T1.endD + 0.05, T1.endY, T1.endY + 1.05, { tile: 4 }), glassMat, { cast: false });
add(wallRing(T1.endD + 0.05, T1.endY + 1.03, T1.endY + 1.09, { tile: 4 }), greyMetal);
// Upper tier fascia: LED ribbon + glass balustrade on the front edge
add(wallRing(T2.start - 0.06, T2.front + 0.15, T2.front + 1.25, { tile: 30 }), ledMat, { cast: false });
add(wallRing(T2.start - 0.04, T2.base - 0.01, T2.base + 1.05, { tile: 4 }), glassMat, { cast: false });
add(wallRing(T2.start - 0.04, T2.base + 1.03, T2.base + 1.09, { tile: 4 }), greyMetal);
add(ringBand(T2.start - 0.07, T2.base, T2.start + 0.25, T2.base, { tile: 4 }), concreteDark);


/* ------------------------------------------------------------------ */
/* Pitch                                                               */
/* ------------------------------------------------------------------ */
{
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(GRASS.W, GRASS.H), new THREE.MeshStandardMaterial({
    map: grassTex, normalMap: grassNormal, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.95,
  }));
  // World-space fibre detail and dry patches stay stable during camera motion.
  pitch.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 grainUV=vMapUv*vec2(184.,122.);
    float grit=fract(52.982*fract(dot(floor(grainUV*15.),vec2(.06711,.00584))))-.5;
    float mowing=sin(grainUV.x*.39+grainUV.y*.68)*sin(grainUV.x*.58-grainUV.y*.94);
    float turf=smoothstep(.04,.19,diffuseColor.g-diffuseColor.b);
    float soft=1.-smoothstep(.055,.2,length(fwidth(grainUV)));
    diffuseColor.rgb*=1.+grit*.18*soft+mowing*turf*.052;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.92,1.05,.87),turf);
    `)
  }
  pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; scene.add(pitch);
}
// Pitch-side LED boards (rounded rectangle, reads from the stands)
{
  const HX = PITCH.hl + 4.5, HZ = PITCH.hw + 4.5, R = 5, H = 0.9, pts = [];
  for (const [cx, cz, a0] of [[HX - R, HZ - R, 0], [-(HX - R), HZ - R, Math.PI / 2], [-(HX - R), -(HZ - R), Math.PI], [HX - R, -(HZ - R), Math.PI * 1.5]]) {
    for (let i = 0; i <= 8; i++) { const a = a0 + (i / 8) * (Math.PI / 2); pts.push([cx + R * Math.cos(a), cz + R * Math.sin(a)]); }
  }
  pts.push(pts[0]);
  const front = [], back = [], uvF = [];
  let u = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], u1 = u + Math.hypot(x1 - x0, z1 - z0) / 30;
    front.push(x1, 0, z1, x0, 0, z0, x0, H, z0, x1, 0, z1, x0, H, z0, x1, H, z1);
    uvF.push(-u1, 0, -u, 0, -u, 1, -u1, 0, -u, 1, -u1, 1);
    const k = 0.25 / Math.hypot(x0, z0) + 1, k1 = 0.25 / Math.hypot(x1, z1) + 1;
    back.push(x0 * k, 0, z0 * k, x1 * k1, 0, z1 * k1, x1 * k1, H, z1 * k1, x0 * k, 0, z0 * k, x1 * k1, H, z1 * k1, x0 * k, H, z0 * k);
    u = u1;
  }
  const gF = new THREE.BufferGeometry();
  gF.setAttribute('position', new THREE.Float32BufferAttribute(front, 3)); gF.setAttribute('uv', new THREE.Float32BufferAttribute(uvF, 2)); gF.computeVertexNormals();
  const gB = new THREE.BufferGeometry(); gB.setAttribute('position', new THREE.Float32BufferAttribute(back, 3)); gB.computeVertexNormals();
  add(gF, ledMat, { cast: true });
  add(gB, darkMetal);
}
// Goals with nets
{
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const netMat = new THREE.MeshStandardMaterial({ color: 0xffffff, alphaMap: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
  for (const dir of [1, -1]) {
    const goal = new THREE.Group();
    const post = new THREE.CylinderGeometry(0.06, 0.06, 2.44, 12);
    for (const z of [-3.66, 3.66]) { const p = new THREE.Mesh(post, white); p.position.set(0, 1.22, z); p.castShadow = true; goal.add(p); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.44, 12), white); bar.rotation.x = Math.PI / 2; bar.position.y = 2.44; bar.castShadow = true; goal.add(bar);
    // Net as one mesh. Side profile (x outward from the goal line, y up): crossbar A, flat top back to B,
    // sloping back panel down to the ground at C, goal line at D. UVs in metres so every panel has the
    // same 12 cm mesh.
    const CELL = 1 / 0.12, HW = 3.66;
    const A = [0, 2.44], B = [1.0, 2.44], C = [2.0, 0], D = [0, 0];
    const pos = [], uv = [];
    const v3 = ([x, y], z) => [dir * x, y, z];
    const tri = (p, q, r, tp, tq, tr) => { pos.push(...p, ...q, ...r); uv.push(...tp, ...tq, ...tr); };
    const panel = (p0, p1) => {   // strip between two profile points, across the goal width
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * CELL, W = HW * 2 * CELL;
      const a = v3(p0, -HW), b = v3(p1, -HW), c = v3(p1, HW), d = v3(p0, HW);
      tri(a, b, c, [0, 0], [L, 0], [L, W]); tri(a, c, d, [0, 0], [L, W], [0, W]);
    };
    panel(A, B); panel(B, C);
    for (const z of [-HW, HW]) {   // side walls: the quad D-A-B-C
      const t = (p) => [p[0] * CELL, p[1] * CELL];
      tri(v3(D, z), v3(A, z), v3(B, z), t(D), t(A), t(B));
      tri(v3(D, z), v3(B, z), v3(C, z), t(D), t(B), t(C));
    }
    const netGeo = new THREE.BufferGeometry();
    netGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    netGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    netGeo.computeVertexNormals();
    goal.add(new THREE.Mesh(netGeo, netMat));
    // Thin back frame holding the net: top rear bar and ground bar
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, roughness: 0.4, metalness: 0.5 });
    for (const [x, y] of [B, C]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, HW * 2, 8), frameMat);
      r.rotation.x = Math.PI / 2; r.position.set(dir * x, y + 0.025, 0); goal.add(r);
    }
    goal.position.x = dir * PITCH.hl;
    scene.add(goal);
  }
  // Corner flags
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xf2c230, side: THREE.DoubleSide });
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), white);
    pole.position.set(x * PITCH.hl, 0.75, z * PITCH.hw); pole.castShadow = true; scene.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.35), flagMat);
    flag.position.set(x * PITCH.hl + 0.23, 1.32, z * PITCH.hw); scene.add(flag);
  }
}
// Dugouts in front of the main stand
{
  const shell = new THREE.MeshPhysicalMaterial({ color: 0xcfd8e0, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const benchSeat = new THREE.MeshStandardMaterial({ color: 0x2064ac, roughness: 0.52, emissive: 0x072344 });
  for (const x of [-11, 11]) {
    const g = new THREE.Group(); g.position.set(x, 0, PITCH.hw + 2.6);
    const back = new THREE.Mesh(new THREE.BoxGeometry(11, 1.9, 0.1), darkMetal); back.position.set(0, 0.95, 0.9); back.castShadow = true; g.add(back);
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 11, 24, 1, true, Math.PI/2, Math.PI/2), shell);
    const frameGeo=new THREE.TorusGeometry(1.9,.044,5,16,Math.PI/2)
    for(const x0 of [-5.5,-2.75,0,2.75,5.5]){
      const rib=new THREE.Mesh(frameGeo,greyMetal);rib.rotation.y=Math.PI/2;rib.position.set(x0,0,.9);g.add(rib)
    }
    canopy.rotation.z = Math.PI / 2; canopy.position.set(0, 0, 0.9); g.add(canopy);
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Mesh(highSeatGeo, benchSeat); s.position.set(-5 + i * 0.9, 0, 0.3); s.rotation.y = Math.PI; s.scale.setScalar(1.15); g.add(s);
    }
    scene.add(g);
  }
}

/* ------------------------------------------------------------------ */
/* Sky, sun, environment                                               */
/* ------------------------------------------------------------------ */
const sky = new Sky();
sky.scale.setScalar(3000); scene.add(sky);
const sunDir = new THREE.Vector3();
const sun = new THREE.DirectionalLight(0xffe7c8, 3.4);
sun.castShadow = true;
const mapSize=!lite && renderer.capabilities.maxTextureSize>=8192 && innerWidth>=1400 ? 4096 : 2048;sun.shadow.mapSize.set(mapSize,mapSize);
Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 700 });
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.06;
scene.add(sun, sun.target);
const fill = new THREE.HemisphereLight(0xcfe0ff, 0x6b6358, 0.0);
scene.add(fill);

// Sun direction for the day light (48° elevation). The generated sky draws its sun disc here too,
// so the shadows match the sky.
const DAY_SUN = (() => {
  const el = THREE.MathUtils.degToRad(48), az = (0.595 - 0.5) * Math.PI * 2;
  return new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
})();

function setDay() {
  sunDir.copy(DAY_SUN);
  Object.assign(sky.material.uniforms, {});
  const u = sky.material.uniforms;
  u.turbidity.value = 5.5; u.rayleigh.value = 1.6; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.86;
  u.sunPosition.value.copy(sunDir);
  fill.color.set(0xe6f4ff); fill.groundColor.set(0xaeb6c5);
  scene.fog = null;
  sun.color.set(0xffdcb4); sun.intensity = 4.6;
  sun.position.copy(sunDir).multiplyScalar(350);
  fill.intensity = 1.65;
  vipGlass.emissive.set(0x000000);
  ledMat.emissiveIntensity = 1.2; screenMat.emissiveIntensity = 1.1;
  renderer.toneMappingExposure = 0.6;
  bloom.strength = 0.12;
  applyBackground(); refreshShadows();
}
function setNight() {
  scene.fog = null;
  // Floodlights from the roof ring: a strong, nearly vertical key with the roof shading the stands
  sunDir.set(0.12, 1, 0.08).normalize();
  sun.color.set(0xf4f6ff); sun.intensity = 4.2;
  sun.position.copy(sunDir).multiplyScalar(350);
  fill.color.set(0x9fb2d6); fill.groundColor.set(0x1c2a1a); fill.intensity = .8;
  vipGlass.emissive.set(0x5a3c1e);   // lit hospitality boxes
  ledMat.emissiveIntensity = 2.2; screenMat.emissiveIntensity = 2;
  renderer.toneMappingExposure = 0.8;
  bloom.strength = 0.55;
  applyBackground(); refreshShadows();
}
// Sky only from stand level; from above, the plain site background
const BG_NIGHT = new THREE.Color(0x05070c);
// Day: the sky (from the environment map) fades in as the camera comes down to the stands and out as
// it climbs back to the zenith view, so the background never jumps from white to dark mid-flight.
function applyBackground() {
  sky.visible = !night; scene.background = night ? BG_NIGHT : new THREE.Color(0xa7d6ff);
  updateSkyFade();
  invalidate();
}
// Overview backdrop: a colour sphere around everything that fades out as the camera comes down to the
// stands (revealing the sky) and back in as it climbs to the zenith view. Its colour is a design choice.
const backdrop = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16),
  new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }));
backdrop.renderOrder = -1;
scene.add(backdrop);
// The whole frame goes through ACES tone mapping, which would darken the backdrop. Pre-compensate: find the
// linear colour that comes out of three.js' ACES curve as exactly the requested one (fixed-point per channel).
function acesOut(c) {
  const e = renderer.toneMappingExposure / 0.6, v = [c[0] * e, c[1] * e, c[2] * e];
  const i = [0.59719 * v[0] + 0.35458 * v[1] + 0.04823 * v[2], 0.07600 * v[0] + 0.90834 * v[1] + 0.01566 * v[2], 0.02840 * v[0] + 0.13383 * v[1] + 0.83777 * v[2]];
  const f = i.map((x) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081));
  return [1.60475 * f[0] - 0.53108 * f[1] - 0.07367 * f[2], -0.10208 * f[0] + 1.10813 * f[1] - 0.00605 * f[2], -0.00327 * f[0] - 0.07276 * f[1] + 1.07602 * f[2]];
}
let backdropHex = '#000000';
function setBackdrop(hex) {
  backdropHex = hex;
  const want = new THREE.Color(hex), t = [want.r, want.g, want.b];   // linear target
  let c = t.map((x) => Math.max(x, 1e-4));
  for (let k = 0; k < 40; k++) { const o = acesOut(c); c = c.map((x, j) => Math.max(0, x * (t[j] + 1e-4) / (Math.max(o[j], 0) + 1e-4))); }
  backdrop.material.color.setRGB(c[0], c[1], c[2]);
  document.documentElement.style.background = hex;
  invalidate();
}
function updateSkyFade() {
  scene.backgroundIntensity = 1;
  if (night||state.mode==='drone') { backdrop.visible = false; bloom.enabled = true; return; }
  const k = THREE.MathUtils.smoothstep(camera.position.y, 45, 170);
  backdrop.visible = k > 0.001;
  backdrop.material.opacity = k;
  // Daylight bloom (strength 0.12) was measured as invisible but cost ~15 ms a frame on an integrated GPU:
  // bloom now only runs at night, where the floodlights need it.
  bloom.enabled = false;
}
// Nothing in the scene moves, so the shadow map is drawn once per lighting change, not every frame
function refreshShadows() { renderer.shadowMap.needsUpdate = true; invalidate(); }

/* ------------------------------------------------------------------ */
/* Post-processing                                                     */
/* ------------------------------------------------------------------ */
const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: lite?0:2 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
gtao.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.6, thickness: 1.5, scale: 1.0, samples: 8 });   // computed once per camera position (see the AO cache below)
gtao.blendIntensity = 0.9;
gtao.enabled = false;   // only at stand level: from above it costs a lot and adds nothing
composer.addPass(gtao);
// The AO only depends on the camera and the geometry, not on seat colours. While the camera stays put
// (hovering seats, buying, switching day/night) the last AO is reused and only blended again: the
// expensive part (normal/depth pass, GTAO, denoise) runs once per camera position.
let aoKey = '', aoVersion = 0;
const aoStale = () => { aoVersion++; };
{
  // scene × AO in one full-screen pass (the stock pass copies the frame, then multiplies it: two passes)
  const combine = new THREE.ShaderMaterial({
    uniforms: { tScene: { value: null }, tAO: { value: null }, intensity: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tScene, tAO; uniform float intensity; varying vec2 vUv;
      void main() { vec4 c = texture2D(tScene, vUv); gl_FragColor = vec4(c.rgb * mix(vec3(1.0), texture2D(tAO, vUv).rgb, intensity), c.a); }`,
    depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  });
  gtao.render = (renderer, writeBuffer, readBuffer) => {
    const key = `${aoVersion}|${camera.matrixWorld.elements.join()}|${camera.projectionMatrix.elements.join()}|${gtao.width}`;
    if (key !== aoKey) {
      aoKey = key;
      const v = blockAreas.visible; blockAreas.visible = false;
      gtao.overrideVisibility();
      gtao.renderOverride(renderer, gtao.normalMaterial, gtao.normalRenderTarget, 0x7777ff, 1.0);
      gtao.restoreVisibility();
      blockAreas.visible = v;
      const u = gtao.gtaoMaterial.uniforms;
      u.cameraNear.value = camera.near; u.cameraFar.value = camera.far;
      u.cameraProjectionMatrix.value.copy(camera.projectionMatrix);
      u.cameraProjectionMatrixInverse.value.copy(camera.projectionMatrixInverse);
      u.cameraWorldMatrix.value.copy(camera.matrixWorld);
      gtao.renderPass(renderer, gtao.gtaoMaterial, gtao.gtaoRenderTarget, 0xffffff, 1.0);
      gtao.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(camera.projectionMatrixInverse);
      gtao.renderPass(renderer, gtao.pdMaterial, gtao.pdRenderTarget, 0xffffff, 1.0);
    }
    combine.uniforms.tScene.value = readBuffer.texture;
    combine.uniforms.tAO.value = gtao.pdRenderTarget.texture;
    combine.uniforms.intensity.value = gtao.blendIntensity;
    gtao.renderPass(renderer, combine, gtao.renderToScreen ? null : writeBuffer);
  };
}
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.12, 0.5, 0.95);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const HQ_DELAY = 280;   // ms of stillness before the full-quality frame
let hqDue = 0;
const lastCam = new Float64Array(33);
function cameraMoved() {
  const a = camera.matrixWorld.elements, b = camera.projectionMatrix.elements;
  let moved = false;
  for (let i = 0; i < 16; i++) { if (lastCam[i] !== a[i]) moved = true; lastCam[i] = a[i]; }
  for (let i = 0; i < 16; i++) { if (lastCam[16 + i] !== b[i]) moved = true; lastCam[16 + i] = b[i]; }
  return moved;
}
function renderFast() {
  renderer.render(scene,camera);
}
function renderHQ() { hqDue = 0; if(!lite) composer.render(); }

/* ------------------------------------------------------------------ */
/* Interaction                                                         */
/* ------------------------------------------------------------------ */
const ui = {
  tooltip: document.getElementById('tooltip'),
  hint: document.getElementById('hint'),
  back: document.getElementById('btnBack'),
  light: document.getElementById('btnLight'),
  card: document.getElementById('sectorcard'),
  panel: document.getElementById('panel'),
  loading: document.getElementById('loading'),
};
// mode: overview (zenith) → sector (pick a block) → block (close up, pick a seat) → seat (sitting)
const state = { mode: 'overview', sector: null, hover: null, block: null, blockHover: -1, seatHover: -1, seat: -1, bought: false };
let night = false;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let down = null;
const eur = (n) => `€${n.toLocaleString('en-GB')}`;
const HINT = {
  overview: 'اختار قطاع • اسحب لتدوير الاستاد',
  sector: 'اختار مجموعة مقاعد أو اضغط على قطاع تاني',
  block: 'اختار كرسي لمعاينة الرؤية',
  seat: 'اسحب لاستكشاف المنظر',
};

function setRay(e) {
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
}
function pickSector(e) {
  setRay(e);
  const hit = raycaster.intersectObjects(hitMeshes, false).find((h) => h.object.userData.sector !== state.sector);
  return hit ? hit.object.userData.sector : null;
}
// Seats are picked as small spheres around their centre: much cheaper than testing every triangle
// of 1,000+ detailed seats, and easier to hit.
const seatC = new THREE.Vector3(), _rel = new THREE.Vector3();
function pickSeat(e, { touchPx = 22, mousePx = 8, block = -1 } = {}) {
  const sec = state.sector; if (!sec) return -1;
  setRay(e);
  const { ray } = raycaster;
  // tolerance: the seat's own size, or ~22 px around the finger (8 px for a mouse), whichever is bigger
  const pxAngle = THREE.MathUtils.degToRad(camera.getEffectiveFOV()) / innerHeight;
  const tol = (e.pointerType === 'touch' ? touchPx : mousePx) * pxAngle;
  let best = -1, bestScore = Infinity;
  sec.seats.forEach((s, i) => {
    if (block >= 0 && s.block !== block) return;
    seatC.set(s.x, s.y + 0.55, s.z);
    const t = _rel.subVectors(seatC, ray.origin).dot(ray.direction);
    if (t <= 0) return;
    const miss = Math.sqrt(ray.distanceSqToPoint(seatC));
    if (miss > Math.max(0.3, t * tol)) return;
    // closest to the tap first; among equals, the nearer seat (the one in front)
    const score = miss / t + t * 1e-5;
    if (score < bestScore) { bestScore = score; best = i; }
  });
  return best;
}

const C_MINE = new THREE.Color('#f2c230');
// Recolour every seat: seats hold references to the PALETTE colours, so updating those in place is enough
function setSeatPalette(name) {
  const pal = PALETTES[name]; if (!pal) return;
  pal.seats.forEach((c, i) => PALETTE[i].set(c));
  C_TAKEN.set(pal.taken);
  for (const sec of sectors) {
    if (sec.low) { sec.seats.forEach((s, i) => sec.low.setColorAt(i, seatColor(s))); sec.low.instanceColor.needsUpdate = true; }
    if (sec.high) paintSeats(sec);
  }
  document.documentElement.style.setProperty('--seat-free', pal.seats[3]);
  document.documentElement.style.setProperty('--seat-taken', pal.taken);
  invalidate();
}
const C_DIM = new THREE.Color('#0b0e14');
// In the block view the rest of the stadium steps back too, not only the other blocks of this sector
let othersDimmed = false;
function dimOtherSectors(on) {
  if (on === othersDimmed) return;
  othersDimmed = on;
  for (const sec of sectors) {
    if (sec === state.sector || !sec.low) continue;
    sec.seats.forEach((q, i) => sec.low.setColorAt(i, on ? tmpC.copy(seatColor(q)).lerp(C_DIM, 0.82) : seatColor(q)));
    sec.low.instanceColor.needsUpdate = true;
  }
  invalidate();
}
function paintSeats(sec) {
  const m = sec.high; if (!m) return;
  sec.seats.forEach((s, i) => {
    if (i === state.seat) tmpC.copy(C_MINE);
    else if (s.taken) tmpC.copy(C_TAKEN);
    else {
      tmpC.copy(s.color);
      if (i === state.seatHover) tmpC.lerp(HILITE, 0.55);
    }
    if (state.mode === 'block') {
      if (s.block === state.block.id) tmpC.multiplyScalar(s.taken ? 1.15 : 1.45);   // the chosen block stands out
      else tmpC.lerp(C_DIM, 0.82);                                                  // the rest steps back
    }
    m.setColorAt(i, tmpC);
  });
  m.instanceColor.needsUpdate = true;
  invalidate();
}

function showTip(e, html) {
  ui.tooltip.hidden = !html;
  if (!html) return;
  ui.tooltip.innerHTML = html;
  ui.tooltip.style.left = `${e.clientX}px`; ui.tooltip.style.top = `${e.clientY}px`;
}

function hoverSector(s) {
  if (s === state.hover) return;
  if (state.hover && state.hover !== state.sector) tintSector(state.hover, 0);
  state.hover = s;
  if (s && s !== state.sector) tintSector(s, 0.4);
  invalidate();
}

// Seat view look-around: radians per pixel dragged. A finger travels far on a small screen, so touch
// turns at half the mouse speed.
let showArchitecture=()=>{},tourAngle=0,tourTilt=.52,tourDistance=300,orbiting=false,lastFrame=0
const isTour=()=>state.mode==='drone'||state.mode==='pitch'
const dock=document.createElement('div')
dock.className='views';dock.hidden=true;document.body.append(dock)
const tourPos=new THREE.Vector3(),tourAim=new THREE.Vector3()
function viewpoint(){
 const pitch=state.mode==='pitch',c=Math.cos(tourAngle),s=Math.sin(tourAngle)
 if(pitch){
  tourPos.set(0,1.68,0);tourAim.set(30*s,1.68+30*Math.tan(tourTilt),30*c)
 }else{
  const d=tourDistance*Math.cos(tourTilt)
  tourPos.set(d*s,10+tourDistance*Math.sin(tourTilt),d*c);tourAim.set(0,10,0)
 }
}
function tourMenu(){
 dock.classList.toggle('onMap',state.mode==='overview');dock.hidden=!immersive||(!isTour()&&state.mode!=='overview')
 if(dock.hidden)return
 const entries=[['drone','جولة جوية'],['pitch','أرض الملعب']]
 if(isTour())entries.push(['auto',orbiting?'إيقاف الدوران':'دوران تلقائي'],['overview','خريطة المقاعد'])
 dock.replaceChildren()
 for(const [k,label] of entries){
  const b=document.createElement('button');b.className='chip';b.textContent=label;b.dataset.view=k
  b.setAttribute('aria-pressed',String(k===state.mode||k==='auto'&&orbiting))
  b.onclick=()=>{if(!tween)chooseView(k)}
  dock.append(b)
 }
}
function chooseView(mode){
 if(mode==='auto'){orbiting=!orbiting;lastFrame=0;tourMenu();return}
 orbiting=false;down=null;hoverSector(null);ui.tooltip.hidden=true
 const prev=state.mode
 state.mode=mode;camera.zoom=1;frameView()
 if(mode==='overview'){ui.hint.textContent=HINT.overview;flyTo(homePos(),HOME.target,homeUp(),2400,()=>tourMenu(),false)}
 else{
  const pitch=mode==='pitch'
  tourAngle=pitch?0:-2.38;tourTilt=pitch?.075:.76
  tourDistance=portrait()?440:375
  viewpoint()
  ui.hint.textContent=pitch?'اسحب لاستكشاف الملعب من نقطة المنتصف':'اسحب للدوران • استخدم العجلة للتقريب'
  flyTo(tourPos,tourAim,UP_SKY,prev==='overview'?2900:2550,()=>tourMenu(),false)
  tween.arc=pitch||prev==='pitch'?48:18
 }
 tourMenu();invalidate()
}
function updateTour(){
 viewpoint();camera.position.copy(tourPos);camera.up.copy(UP_SKY);controls.target.copy(tourAim);camera.lookAt(tourAim);invalidate()
}
canvas.addEventListener('wheel',e=>{
 if(!isTour()||tween)return
 e.preventDefault()
 if(state.mode==='pitch')magnify(-Math.sign(e.deltaY)*.1)
 else{tourDistance=THREE.MathUtils.clamp(tourDistance+Math.sign(e.deltaY)*14,168,530);updateTour()}
},{passive:false})

const lookSpeed = (e) => (e.pointerType === 'touch' ? 0.0022 : 0.0045);
canvas.addEventListener('pointermove', (e) => {
  if(isTour()){
    if(!down||tween)return
    tourAngle=down.angle+(e.clientX-down.x)*.006
    tourTilt=THREE.MathUtils.clamp(down.tilt+(e.clientY-down.y)*.004,state.mode==='pitch'?-.58:.24,state.mode==='pitch'?.84:1.37)
    updateTour();return
  }
  if (tween) return;
  if (state.mode === 'seat') {
    if (!down) return;
    look.yaw = THREE.MathUtils.clamp(look.yaw0 + (e.clientX - down.x) * lookSpeed(e)/camera.zoom, immersive?-Infinity:-1.5, immersive?Infinity:1.5);
    look.pitch = THREE.MathUtils.clamp(look.pitch0 + (e.clientY - down.y) * lookSpeed(e), -0.75, 0.45);
    applyLook();
    return;
  }
  if (down) return;
  let tip = '', pointerOn = false;
  if (state.mode === 'sector') {
    const b = pickBlock(e);
    setBlockHover(b);
    if (b >= 0) {
      const bl = state.sector.blocks[b];
      tip = `<strong>مجموعة ${bl.name}</strong> · الصفوف ${bl.r0}-${bl.r1}`;
      pointerOn = true;
      hoverSector(null);
    }
  } else if (state.mode === 'block') {
    const i = pickSeat(e);
    if (i !== state.seatHover) { state.seatHover = i; paintSeats(state.sector); }
    if (i >= 0) {
      const s = state.sector.seats[i];
      const other = s.block !== state.block.id;
      tip = other ? `<strong>مجموعة ${state.sector.blocks[s.block].name}</strong> · انتقل للمجموعة`
        : `<strong>صف ${s.row} · كرسي ${s.num}</strong>`;
      pointerOn = other || !s.taken;
    }
  }
  if (!tip && state.mode !== 'block') {
    const s = pickSector(e);
    hoverSector(s);
    if (s) { tip = `<strong>قطاع ${s.number}</strong> · ${s.tier.name} · ${s.side}`; pointerOn = true; }
  }
  canvas.classList.toggle('is-pointer', pointerOn);
  showTip(e, tip);
});
canvas.addEventListener('pointerleave', () => { ui.tooltip.hidden = true; });
// A finger lifted where the canvas doesn't hear it (iOS sometimes drops the pointerup) leaves OrbitControls
// believing two fingers are still down, so the next one-finger drag keeps zooming. When a new gesture
// starts (primary pointer) with leftovers, clear them before OrbitControls handles the event.
canvas.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary) return;
  if (controls._pointers.length) {
    for (const id of controls._pointers) { try { canvas.releasePointerCapture(id); } catch { /* already gone */ } }
    controls._pointers.length = 0;
    for (const k of Object.keys(controls._pointerPositions)) delete controls._pointerPositions[k];
    controls.state = -1;
  }
  touches.clear(); multiTouch = false;
}, { capture: true });
const touches = new Set();
let multiTouch = false;   // a pinch / two-finger slide happened during this gesture
canvas.addEventListener('pointerdown', (e) => {
  touches.add(e.pointerId);
  if (touches.size > 1) multiTouch = true;
  if (touches.size > 1) return;
  down = { x: e.clientX, y: e.clientY,angle:tourAngle,tilt:tourTilt };
  if(isTour()){if(tween){down=null;return}if(orbiting){orbiting=false;tourMenu()}canvas.setPointerCapture(e.pointerId);return}
  if (state.mode === 'seat') { look.yaw0 = look.yaw; look.pitch0 = look.pitch; try { canvas.setPointerCapture(e.pointerId); } catch { /* no active pointer */ } }
});
const endPointer = (e) => {
  touches.delete(e.pointerId);
  if (touches.size === 0) { const was = multiTouch; multiTouch = false; return was; }
  return true;   // other fingers still down: part of a gesture
};
canvas.addEventListener('pointercancel', (e) => { endPointer(e); down = null; });
canvas.addEventListener('pointerup', (e) => {
  const gesture = endPointer(e);
  const moved = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > (e.pointerType === 'touch' ? 12 : 6);
  down = null;
  if (isTour() || gesture || moved || tween || state.mode === 'seat') return;
  if (state.mode === 'sector') {
    const b = pickBlock(e);
    if (b >= 0) { openBlock(state.sector.blocks[b]); return; }
  } else if (state.mode === 'block') {
    const i = pickSeat(e);
    if (i >= 0) {
      const s = state.sector.seats[i];
      if (s.block !== state.block.id) openBlock(state.sector.blocks[s.block]);
      else if (!s.taken) sitAt(i);
    }
    return;
  }
  const s = pickSector(e);
  if (s) openSector(s);
});

let tween = null;
let dirty = true;
function invalidate() { dirty = true; }
controls.addEventListener('change', invalidate);
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
function flyTo(pos, target, up, duration = 1800, done, lift = true) {
  duration=matchMedia("(prefers-reduced-motion: reduce)").matches?1:Math.round(duration*.38);
  const endCam=camera.clone()
  endCam.position.copy(pos);endCam.up.copy(up);endCam.lookAt(target)
  tween = { q0:camera.quaternion.clone(),q1:endCam.quaternion.clone(), p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(),
    u0: camera.up.clone(), u1: up.clone(), start: performance.now(), duration, done, lift };
  controls.enabled = false;
}

function sectorView(sec) {
  const t = sec.tier;
  const dMid = t.start + (t.rows * t.depth) / 2, yMid = t.base + (t.rows * t.rise) / 2;
  const target = new THREE.Vector3(...P(sec.sMid, dMid, yMid));
  // In front of the sector over the pitch, a little to one side so the rows read in perspective
  const f = frame(sec.sMid);
  // whole sector in view (blocks are chosen here; seats are picked later from close up). Upright phones
  // see less width, so they step back a little.
  const near = portrait() ? 1.25 : 1;
  const pos = new THREE.Vector3(...P(sec.sMid, (t.n === 1 ? -28 : -36) * near, yMid + (t.n === 1 ? 6 : 4)));
  pos.x += f.tx * 14; pos.z += f.tz * 14;
  return { pos, target };
}
// Close-up of one block: in front of it, a little above, far enough to see the whole block
/* Block areas: equal rectangles laid over the stand (following its slope, just above the seat backs).
   Translucent fill + white outline; the one under the pointer lights up; tap one to go to that block. */
const blockAreas = new THREE.Group();
scene.add(blockAreas);
const AREA_FILL = 0.08, AREA_HOVER = 0.55;
const areaLine = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false });
function clearBlockAreas() {
  for (const o of blockAreas.children) { o.geometry.dispose(); if (o.material !== areaLine) o.material.dispose(); }
  blockAreas.clear();
}
function buildBlockAreas(sec) {
  clearBlockAreas();
  const t = sec.tier, lift = 1.05;   // seat backs reach ~0.9 m above the tread
  const yAt = (d) => t.base + ((d - t.start) / t.depth) * t.rise + lift;
  for (const bl of sec.blocks) {
    const d0 = t.start + (bl.r0 - 1) * t.depth + 0.15, d1 = t.start + bl.r1 * t.depth - 0.15;
    const g = 0.006;   // small gap so neighbouring rectangles read as separate
    const sa = sec.s0 + (sec.s1 - sec.s0) * (bl.col / sec.cols + g), sb = sec.s0 + (sec.s1 - sec.s0) * ((bl.col + 1) / sec.cols - g);
    const n = Math.max(2, Math.ceil(dist(P(sa, d1, 0), P(sb, d1, 0)) / 1.5));
    const pos = [], idx = [], edge = [];
    for (let k = 0; k <= n; k++) {
      const sk = sa + ((sb - sa) * k) / n;
      pos.push(...P(sk, d0, yAt(d0)), ...P(sk, d1, yAt(d1)));
      if (k < n) { const a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    for (let k = 0; k <= n; k++) edge.push(...pos.slice(k * 6, k * 6 + 3));             // front edge
    for (let k = n; k >= 0; k--) edge.push(...pos.slice(k * 6 + 3, k * 6 + 6));         // back edge
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx);
    const fill = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: AREA_FILL, depthWrite: false, side: THREE.DoubleSide }));
    fill.userData.block = bl.id; fill.renderOrder = 2;
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(edge, 3));
    const line = new THREE.LineLoop(lg, areaLine); line.renderOrder = 3;
    blockAreas.add(fill, line);
  }
  blockAreas.visible = true;
}
const areaFills = () => blockAreas.children.filter((o) => o.isMesh);
function pickBlock(e) {
  if (!blockAreas.visible) return -1;
  setRay(e);
  const hit = raycaster.intersectObjects(areaFills(), false)[0];
  return hit ? hit.object.userData.block : -1;
}
function setBlockHover(b) {
  if (b === state.blockHover) return;
  state.blockHover = b;
  for (const f of areaFills()) f.material.opacity = f.userData.block === b ? AREA_HOVER : AREA_FILL;
  invalidate();
}
// Fits every seat of the block between the header and the bottom card: finds the shortest distance at which
// all seats project inside that free area, then slides the view so the block sits in its middle.
const _fitCam = new THREE.PerspectiveCamera(), _fp = new THREE.Vector3();
function blockView(bl) {
  const sec = state.sector, w = innerWidth, h = innerHeight;
  let ext = 0;
  for (const i of bl.seats) { const q = sec.seats[i]; ext = Math.max(ext, Math.hypot(q.x - bl.centre.x, q.z - bl.centre.z)); }
  // free area in NDC: below the header row, above the sector card, a margin at the sides
  const top = 76, cardTop = ui.card.hidden ? h - 60 : ui.card.getBoundingClientRect().top - 10, side = 14;
  const yMax = 1 - (2 * top) / h, yMin = 1 - (2 * cardTop) / h, hx = 1 - (2 * side) / w;
  const hy = (yMax - yMin) / 2, yc = (yMax + yMin) / 2;
  const dir = new THREE.Vector3(Math.sin(bl.facing), 0.34, Math.cos(bl.facing)).normalize();
  _fitCam.fov = camera.fov; _fitCam.aspect = w / h; _fitCam.near = 0.1; _fitCam.far = 1000; _fitCam.updateProjectionMatrix();
  const fits = (d) => {
    _fitCam.position.copy(bl.centre).addScaledVector(dir, d); _fitCam.up.set(0, 1, 0); _fitCam.lookAt(bl.centre);
    _fitCam.updateMatrixWorld();
    for (const i of bl.seats) {
      const q = sec.seats[i];
      for (const dy of [0.05, 0.95]) {   // seat foot and backrest top
        _fp.set(q.x, q.y + dy, q.z).project(_fitCam);
        if (Math.abs(_fp.x) > hx || Math.abs(_fp.y) > hy) return false;
      }
    }
    return true;
  };
  let lo = 3, hi = 120;
  for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
  const dist = hi;
  // slide (pan) so the block is centred in the free area instead of the whole screen
  _fitCam.position.copy(bl.centre).addScaledVector(dir, dist); _fitCam.lookAt(bl.centre); _fitCam.updateMatrixWorld();
  const camUp = new THREE.Vector3().setFromMatrixColumn(_fitCam.matrixWorld, 1);
  const shift = camUp.multiplyScalar(-yc * dist * Math.tan(THREE.MathUtils.degToRad(_fitCam.fov / 2)));
  const target = bl.centre.clone().add(shift);
  const pos = target.clone().addScaledVector(dir, dist);
  return { pos, target, ext, dist };
}
function blockOrbit(bl, v) {
  controls.minDistance = 3.5; controls.maxDistance = v.dist * 1.6;
  controls.minPolarAngle = Math.PI * 0.18; controls.maxPolarAngle = Math.PI * 0.5 - 0.03;
  controls.minAzimuthAngle = bl.facing - 1.0; controls.maxAzimuthAngle = bl.facing + 1.0;
  controls.zoomToCursor = true; controls.enablePan = true;
  state.orbitArea = { c: v.target.clone(), r: v.ext + 3, y0: v.target.y - 8, y1: v.target.y + 8 };
  controls.enabled = true;
}
function sectorOrbit(sec) {
  // Orbit only in front of the sector: never below the horizon (no ground under the pitch edge)
  // and within ±65° of facing it, so the camera can't swing behind the stand
  const f = frame(sec.sMid), facing = Math.atan2(-f.nx, -f.nz);
  controls.minDistance = 5; controls.maxDistance = 70;
  controls.minPolarAngle = Math.PI * 0.18; controls.maxPolarAngle = Math.PI * 0.5 - 0.03;
  controls.minAzimuthAngle = facing - 1.13; controls.maxAzimuthAngle = facing + 1.13;
  // Zoom goes towards the cursor / between the fingers, and two fingers (or right drag) slide the view,
  // so seats at the ends of a sector can be reached. The target stays within the sector's area.
  controls.zoomToCursor = true;
  controls.enablePan = true;
  const t = sec.tier, dMid = t.start + (t.rows * t.depth) / 2;
  const a = P(sec.s0, dMid, 0), b = P(sec.s1, dMid, 0);
  state.orbitArea = { c: controls.target.clone(), r: Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 + 8, y0: t.base, y1: t.endY };
  controls.enabled = true;
}
function sectorCard(sec) {
  const free = sec.seats.filter((q) => !q.taken).length;
  const bl = state.mode === 'block' ? state.block : null;
  ui.card.hidden = false;
  ui.card.innerHTML = '<p class="eyebrow">'+sec.tier.name+' · '+sec.side+'</p><h2>قطاع '+sec.number+(bl?' · مجموعة '+bl.name:'')+'</h2><p>'+(bl?'الصفوف '+bl.r0+' – '+bl.r1:sec.blocks.length+' مجموعات')+'</p>'
  setBack();
}
// The back button climbs one level: seat → block → sector → overview
function setBack() {
  tourMenu();
  ui.back.title=state.mode==='seat'?'رجوع للمجموعة':state.mode==='block'?'رجوع للقطاع':'رجوع لخريطة الاستاد'

}


function openBlock(bl) {
  if (tween || !state.sector) return;
  state.mode = 'block'; state.block = bl; state.seatHover = -1;
  setBlockHover(-1);
  dimOtherSectors(true);
  blockAreas.visible = false;
  paintSeats(state.sector);
  ui.hint.textContent = HINT.block;
  ui.tooltip.hidden = true;
  sectorCard(state.sector);
  const v = blockView(bl);
  flyTo(v.pos, v.target, UP_SKY, 1400, () => blockOrbit(bl, v), false);
}
function closeBlock() {
  if (state.mode !== 'block') return;
  const sec = state.sector;
  state.mode = 'sector'; state.block = null; state.seatHover = -1;
  dimOtherSectors(false);
  paintSeats(sec);
  const { pos, target } = sectorView(sec);
  blockAreas.visible = true;
  flyTo(pos, target, UP_SKY, 1400, () => sectorOrbit(sec), false);
  ui.hint.textContent = HINT.sector;
  sectorCard(sec);
}

function openSector(sec) {
  if (state.sector) closeSector();
  state.sector = sec; state.mode = 'sector'; state.seatHover = -1; state.seat = -1; state.block = null; state.blockHover = -1;
  tintSector(sec, 0);
  sec.low.visible = false;
  sec.high = seatMesh(sec, highSeatGeo, highSeatMat);
  aoStale();
  paintSeats(sec);
  const { pos, target } = sectorView(sec);
  gtao.enabled = true;
  applyBackground();
  buildBlockAreas(sec);
  flyTo(pos, target, UP_SKY, 2000, () => sectorOrbit(sec));
  ui.hint.textContent = HINT.sector;
  sectorCard(sec);
}
function closeSector() {
  const sec = state.sector; if (!sec) return;
  dimOtherSectors(false);
  scene.remove(sec.high); sec.high.dispose(); sec.high = null;
  sec.low.visible = true;
  // refresh the overview colours (a seat bought here is now sold)
  sec.seats.forEach((q, i) => sec.low.setColorAt(i, seatColor(q))); sec.low.instanceColor.needsUpdate = true;
  state.sector = null; state.seat = -1; state.seatHover = -1; state.block = null; state.blockHover = -1;
  clearBlockAreas();
  aoStale();
}

/* Seat view: sit down, look at the pitch, drag to look around */
const look = { eye: new THREE.Vector3(), baseYaw: 0, basePitch: 0, yaw: 0, pitch: 0, yaw0: 0, pitch0: 0 };
const lookDir = () => {
  const y = look.baseYaw + look.yaw, p = THREE.MathUtils.clamp(look.basePitch + look.pitch, -1.2, 1.2);
  return new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
};
function applyLook() { camera.lookAt(look.eye.clone().add(lookDir())); invalidate(); }
function setNear(n) { camera.near = n; camera.updateProjectionMatrix(); }

let presenceLayer,focused=false,standing=false,riseFrame
function focusMode(on){
 focused=on
 document.body.classList.toggle('immersed',on)
 frameView()
}
function focusControls(sec,s){
 presenceLayer.near(sec,s)
 const b=document.createElement('button')
 b.id='focusView';b.textContent='⛶  من قلب المدرج';b.className='btn'
 b.onclick=()=>focusMode(true)
 ui.panel.querySelector('h2').after(b)
 let hud=document.getElementById('seatHud')
 if(!hud){hud=document.createElement('div');hud.id='seatHud';document.body.append(hud)}
 hud.innerHTML='<button aria-label="السابق">→</button><span>قطاع '+sec.number+' · صف '+s.row+' · كرسي '+s.num+'</span><button aria-label="التالي">←</button><button>وقوف</button><button>رجوع</button>'
 const [prev,next,rise,exit]=hud.querySelectorAll('button')
 ;[prev,next].forEach((btn,i)=>{
 const peer=ui.panel.querySelectorAll('.liveTools button')[i]
 btn.disabled=peer.disabled;btn.onclick=()=>peer.click()
 })
 exit.classList.add('s360back');exit.onclick=()=>backTap(exit,()=>focusMode(false))
 rise.onclick=()=>{
 if(tween||riseFrame)return
 standing=!standing;rise.textContent=standing?'جلوس':'وقوف'
 const start=performance.now(),from=look.eye.y,to=s.y+(standing?1.68:1.17)
 function step(t){
 const k=THREE.MathUtils.smoothstep(t-start,0,470)
 camera.position.y=look.eye.y=from+(to-from)*k;applyLook()
 riseFrame=k<1?requestAnimationFrame(step):0
 }
 riseFrame=requestAnimationFrame(step)
 }
}

function sitAt(i) {
  const sec = state.sector, s = sec?.seats[i];
  if (!s || s.taken || tween) return;
  cancelAnimationFrame(riseFrame);riseFrame=0;standing=false;
  const movingAcross=state.mode==='seat'
  state.mode = 'seat'; state.seat = i; state.seatHover = -1; state.bought = false;
  if(!movingAcross)dimOtherSectors(false);
  paintSeats(sec);
  const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
  look.eye.set(s.x + fx * 0.06, s.y + 1.17, s.z + fz * 0.06);   // seated eye height, over the seat pan
  const aim = new THREE.Vector3(0, 0, 0).sub(look.eye).normalize();  // centre spot
  look.baseYaw = Math.atan2(aim.x, aim.z); look.basePitch = Math.asin(aim.y); look.yaw = look.pitch = 0;
  controls.enabled = false;
  setNear(0.05);
  flyTo(look.eye, look.eye.clone().add(aim.multiplyScalar(30)), UP_SKY, movingAcross?620:1700, () => applyLook(), false);
  ui.tooltip.hidden = true; ui.card.hidden = true;
  ui.hint.textContent = HINT.seat;
  setBack();
  canvas.classList.remove('is-pointer');
  openPanel();
}
function leaveSeat() {
  if (state.mode !== 'seat') return;
  const sec = state.sector, bl = state.block;
  state.mode = 'block'; state.seat = -1;
  dimOtherSectors(true);
  paintSeats(sec);
  closePanel();
  controls.target.copy(look.eye.clone().add(lookDir().multiplyScalar(10)));
  ui.hint.textContent = HINT.block;
  sectorCard(sec);
  const v = blockView(bl);
  flyTo(v.pos, v.target, UP_SKY, 1500, () => { setNear(0.3); blockOrbit(bl, v); }, false);
}

/* Ticket panel */
function seatFacts(sec, s) {
  const toPitch = Math.hypot(Math.max(0, Math.abs(s.x) - PITCH.hl), Math.max(0, Math.abs(s.z) - PITCH.hw));
  const gate = `${sec.tier.n === 1 ? 'B' : 'A'}${String(LAYOUT.findIndex((L) => L.s0 === sec.s0) + 1).padStart(2, '0')}`;
  return { toPitch: Math.round(toPitch), gate };
}
const comparisonKey='cairo.compare.v1'
function readSelection(){
 try{return JSON.parse(localStorage.getItem(comparisonKey)||'[]').filter(x=>/^\d+-\d+-\d+$/.test(x.id)&&x.photo.startsWith('data:image/jpeg;base64,')).slice(0,3)}catch{return []}
}
function compareControls(id,sec,s,f){
 const dock=document.createElement('div')
 dock.className='compareDock'
 const add=document.createElement('button'),view=document.createElement('button')
 dock.append(add,view)
 const sync=()=>{
  const items=readSelection(),selected=items.some(it=>it.id===id)
  add.textContent=selected?'إزالة من المقارنة':'أضف للمقارنة'
  view.textContent='قارن ('+items.length+'/3)'
  view.disabled=!items.length
 }
 sync()
 ui.panel.querySelector('h2').after(dock)
 add.onclick=async()=>{
  if(capturing||tween)return
  let items=readSelection()
  if(items.some(it=>it.id===id)){
   localStorage.setItem(comparisonKey,JSON.stringify(items.filter(it=>it.id!==id)));sync();return
  }
  if(items.length>=3){view.click();return}
  capturing=true;add.textContent='جارٍ التصوير…';add.disabled=true
  try{
   await new Promise(r=>requestAnimationFrame(r))
   const cam=camera.clone()
   cam.clearViewOffset();cam.aspect=16/9;cam.fov=54;cam.zoom=1;cam.up.set(0,1,0);cam.position.copy(look.eye);cam.lookAt(0,0,0);cam.updateProjectionMatrix()
   const pic=document.createElement('canvas');pic.width=768;pic.height=432
   renderer.setDrawingBufferSize(768,432,1);renderer.render(scene,cam)
   pic.getContext('2d').drawImage(canvas,0,0)
   items.push({id,side:sec.side,photo:pic.toDataURL('image/jpeg',.88),night,immersive,range:f.toPitch,height:look.eye.y.toFixed(1)})
   localStorage.setItem(comparisonKey,JSON.stringify(items));sync()
  }catch{add.textContent='تعذّر الحفظ على الجهاز'}
  finally{capturing=false;add.disabled=false;resize();invalidate()}
 }
 view.onclick=()=>{
  const dialog=document.createElement('dialog');dialog.className='comparison';dialog.dir='rtl'
  dialog.innerHTML='<header><b>مقارنة المقاعد</b><button>إغلاق</button></header><p>نفس زاوية العدسة باتجاه منتصف الملعب. المسافات والارتفاعات تقديرية. تقدر تقارن لحد ٣ مقاعد.</p><div></div>'
  const grid=dialog.querySelector('div')
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.onclose=()=>{dialog.remove();sync()}
  for(const item of readSelection()){
   const [n,row,num]=item.id.split('-')
   const box=document.createElement('article');grid.append(box)
   box.innerHTML='<img alt="لقطة من المقعد"><h3></h3><p></p><p></p><footer><a>افتح الكرسي</a><button>إزالة</button></footer>'
   box.querySelector('img').src=item.photo
   box.querySelector('h3').textContent='قطاع '+n+' · صف '+row+' · كرسي '+num
   box.querySelector('p').textContent=item.side+' · '+(item.night?'ليل':'نهار')+(item.immersive?' · LIVE':'')
   box.querySelectorAll('p')[1].textContent='لخط الملعب '+item.range+' م · ارتفاع العين '+item.height+' م'
   box.querySelector('a').href='?seat='+item.id+(item.immersive?'&live=1':'')+(item.night?'#night':'')
   box.querySelector('button').onclick=()=>{
    localStorage.setItem(comparisonKey,JSON.stringify(readSelection().filter(x=>x.id!==item.id)))
    box.remove();if(!grid.children.length)dialog.close()
   }
  }
  document.body.append(dialog);dialog.showModal()
 }
}

function openPanel() {
  const sec = state.sector, s = sec.seats[state.seat], f = seatFacts(sec, s);
  document.body.classList.add('has-panel');
  ui.panel.hidden = false;
  ui.panel.classList.remove('is-open');
  const key=[sec.number,s.row,s.num].join('-')
  localStorage.lastSeat=key
  const stored=JSON.parse(localStorage.getItem('cairo.saved')||'[]').includes(key)
  ui.panel.innerHTML='<div class="panel__body"><p class="eyebrow">'+sec.side+' · قطاع '+sec.number+' · مجموعة '+state.block.name+'</p><h2>صف '+s.row+' · كرسي '+s.num+'</h2><button class="panel__toggle" data-act="more">عرض التفاصيل</button><div class="panel__more"><div class="stats"><div class="stat"><span>لخط الملعب تقريبًا</span><strong>'+f.toPitch+' م</strong></div><div class="stat"><span>المستوى</span><strong>'+sec.tier.name+'</strong></div></div><p class="note">اسحب لتغيير اتجاه الرؤية</p></div><p class="note">نموذج تقديري للقاهرة • الترقيم غير رسمي</p></div><div class="panel__foot"><button class="btn" data-act="buy">'+(stored?'إزالة من المحفوظات':'حفظ المقعد')+'</button><button class="btn btn--ghost" data-act="other">تغيير المقعد</button></div>'
  if(immersive){liveTools(sec,s);focusControls(sec,s)}
  compareControls(key,sec,s,f)
  addCapture()
  frameView();
}
// Off-axis tiles retain a single camera and perspective across the full image.
let capturing=false
function addCapture(){
 const button=document.createElement('button')
 button.className='ultra';button.textContent='تصدير صورة  9600 × 5400'
 button.onclick=()=>{if(!tween&&!capturing)captureSeat(button)}
 ui.panel.querySelector('.panel__more').append(button)
}
async function captureSeat(button){
 const width=9600,height=5400,cols=4,rows=4,w=width/cols,h=height/rows
 const out=document.createElement('canvas'),cam=camera.clone(),modal=document.createElement('dialog')
 let cancelled=false
 modal.className='exporting';modal.innerHTML='<div dir="rtl"><b>تجهيز لقطة المقعد</b><p></p><progress max="16" value="0"></progress><button>إلغاء</button></div>'
 document.body.append(modal);modal.showModal();modal.oncancel=e=>{e.preventDefault();cancelled=true};modal.querySelector('button').onclick=()=>cancelled=true
 const wait=()=>new Promise(ok=>requestAnimationFrame(ok))
 capturing=true
 try{
 await wait()
 out.width=width;out.height=height
 const ctx=out.getContext('2d',{alpha:false,willReadFrequently:true})
 if(!ctx)throw Error('Canvas unavailable')
 cam.clearViewOffset();cam.fov=54;cam.aspect=width/height;cam.updateProjectionMatrix()
 renderer.setDrawingBufferSize(w,h,1)
 for(let i=0;i<cols*rows;i++){
 if(cancelled)return
 const x=i%cols*w,y=Math.floor(i/cols)*h
 modal.querySelector('p').textContent='9600 × 5400  ·  '+Math.floor(100*i/16)+'%'
 await wait()
 cam.setViewOffset(width,height,x,y,w,h)
 renderer.render(scene,cam)
 ctx.drawImage(canvas,x,y)
 modal.querySelector('progress').value=i+1
 }
 modal.querySelector('p').textContent='حفظ الصورة…'
 const blob=await new Promise(done=>out.toBlob(done,'image/jpeg',.96))
 if(!blob||gl.isContextLost())throw Error('Capture unavailable')
 if(cancelled)return
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob);link.download='Cairo-'+localStorage.lastSeat+'-9600x5400.jpg';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }catch(e){button.textContent='تعذّر التصدير على الجهاز ده';console.warn(e)}
 finally{capturing=false;out.width=out.height=1;modal.close();modal.remove();resize();invalidate()}
}

function liveTools(sec,s){
 const deck=document.createElement('div');deck.className='liveTools'
 const make=(txt,fn,disabled=false)=>{
 const b=document.createElement('button');b.type='button';b.textContent=txt;b.disabled=disabled;b.onclick=()=>{if(!tween)fn()};deck.append(b)
 }
 for(const step of [-1,1]){
 const i=sec.seats.findIndex(q=>q.row===s.row&&q.num===s.num+step)
 make(step===1?'المقعد التالي':'المقعد السابق',()=>{
 state.block=sec.blocks.find(bl=>bl.seats.includes(i))
 sitAt(i)
 },i<0)
 }
 make('−',()=>magnify(-.25));make('توسيط',()=>{look.yaw=look.pitch=0;camera.zoom=1;camera.updateProjectionMatrix();applyLook()});make('+',()=>magnify(.25))
 ui.panel.querySelector('h2').after(deck)
}
function magnify(delta){camera.zoom=THREE.MathUtils.clamp(camera.zoom+delta,1,2.25);camera.updateProjectionMatrix();invalidate()}
canvas.addEventListener('wheel',e=>{
 if(immersive&&state.mode==='seat'&&!tween){e.preventDefault();magnify(-Math.sign(e.deltaY)*.12)}
},{passive:false})
function closePanel() { if(focused)focusMode(false);cancelAnimationFrame(riseFrame);riseFrame=0; camera.zoom=1;camera.updateProjectionMatrix(); ui.panel.hidden = true; document.body.classList.remove('has-panel'); frameView(); }
// With the panel open, shift the projection centre into the free part of the screen: to the left of the
// side panel on desktop, above the bottom sheet on phones. Portrait screens get a wider field of view
// (40° vertical is a narrow slit when the screen is tall).
const PANEL_W = 372;
const baseFov = () => (innerWidth / innerHeight < 1 ? 60 : 40);
function frameView() {
  const w = innerWidth, h = innerHeight;
  if (!w || !h) return;
  const fov = focused?(w>700?61:74):state.mode==="seat"?(w>700?54:68):baseFov();
  camera.fov = fov;
  if (!focused && !ui.panel.hidden && w > 700) camera.setViewOffset(w + PANEL_W, h, PANEL_W, 0, w, h);
  else if (!focused && !ui.panel.hidden) {
    // virtual canvas taller by the sheet height, window at its bottom: the centre lands mid free area.
    // Widen the fov so the visible part keeps the intended angle instead of zooming in.
    const ph = ui.panel.offsetHeight, H = h + ph;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * H / h));
    camera.setViewOffset(w, H, 0, ph, w, h);
  } else {
    // setViewOffset changes camera.aspect to the virtual (screen + panel) size and clearViewOffset
    // does not restore it: without this the overview comes back squashed sideways
    camera.clearViewOffset();
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  invalidate();
}
ui.panel.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'buy') {
    const q=state.sector.seats[state.seat],key=[state.sector.number,q.row,q.num].join('-'),list=JSON.parse(localStorage.getItem('cairo.saved')||'[]')
    localStorage.setItem('cairo.saved',JSON.stringify(list.includes(key)?list.filter(k=>k!==key):[key,...list]))
    openPanel();
  } else if (act === 'other') leaveSeat();
  else if (act === 'more') {
    const open = ui.panel.classList.toggle('is-open');
    e.target.textContent = open ? 'إخفاء التفاصيل' : 'عرض التفاصيل';
    e.target.setAttribute('aria-expanded', String(open));
    frameView();
  }
});

function backHome() {
  if (state.mode === 'seat') { closePanel(); setNear(0.3); }
  closeSector();
  state.mode = 'overview';
  flyTo(homePos(), HOME.target, homeUp(), 1800, () => { gtao.enabled = false; applyBackground(); });
  ui.back.title='رجوع للصفحة السابقة'; ui.card.hidden = true;
  ui.hint.textContent = HINT.overview; tourMenu();
}
function goUp() {
  if(isTour()&&!tween){chooseView('overview');return}
  if (tween) return;
  if (state.mode === 'seat') leaveSeat();
  else if (state.mode === 'block') closeBlock();
  else if (state.mode === 'sector') backHome();
}
ui.back.addEventListener('click',()=>backTap(ui.back,()=>{
 if(state.mode!=='overview')return goUp()
 const home=new URL('../',location.href)
 if(document.referrer && new URL(document.referrer).origin===home.origin && new URL(document.referrer).pathname===home.pathname && history.length>1)history.back()
 else location.assign(home.href)
}));
ui.light.addEventListener('click', () => {
  night = !night;
  ui.light.setAttribute('aria-pressed', String(night));
  ui.light.textContent = night ? 'نهار' : 'ليل';
  night ? setNight() : setDay();
});
addEventListener('keydown', (e) => {
  if (!capturing && !document.querySelector('dialog[open]') && e.key === 'Escape') focused?focusMode(false):goUp();
});

/* ------------------------------------------------------------------ */
/* Loop                                                                */
/* ------------------------------------------------------------------ */
function resize() {
  if(capturing)return
  const w = innerWidth, h = innerHeight;
  if (!w || !h) return;   // hidden tab: wait for a real size instead of producing NaN
  // follow zoom / moving the window to another screen: the pixel ratio can change after load
  const pr = Math.min(devicePixelRatio, lite?1.15:innerWidth<700?1.5:2, Math.sqrt((lite?1550000:4200000)/(w*h)));
  if (pr !== renderer.getPixelRatio()) { renderer.setPixelRatio(pr); composer.setPixelRatio(pr); }
  renderer.setSize(w, h, false);
  composer.setSize(w, h);

  camera.aspect = w / h; camera.updateProjectionMatrix();
  frameView();
  if (state.mode === 'overview' && !tween) { camera.position.copy(homePos()); camera.up.copy(homeUp()); camera.lookAt(HOME.target); }
  invalidate();
}
addEventListener('resize', resize);
resize();
setDay();
setBackdrop('#101b25');   // sand: the overview background chosen with the terracotta seats

const CAM_MAX_Y = 70;   // ceiling for the close-up orbit (no roof any more, just keep it near the stands)
const _off = new THREE.Vector3(), _probe = new THREE.Vector3();

// Collision with the stands. d = signed distance outwards from the inner edge of the bowl (negative over
// the pitch); standTop(d) = highest stand surface above that line, taken one step high for clearance.
function bowlD(x, z) {
  const qx = THREE.MathUtils.clamp(x, -CX, CX), qz = THREE.MathUtils.clamp(z, -CZ, CZ);
  const L = Math.hypot(x - qx, z - qz);
  return L > 0 ? L - RC : -Math.min(CX - Math.abs(x), CZ - Math.abs(z)) - RC;
}
const tierTop = (t, d) => t.base + ((d - t.start) / t.depth + 1) * t.rise;
function standTop(d) {
  if (d < T1.start) return 0;
  if (d >= T2.start) return d <= T2.endD ? tierTop(T2, d) : T2.endY + 1.2;   // includes the overhang over the walkway
  return d <= T1.endD ? tierTop(T1, d) : T1.endY;
}
const CAM_CLEAR = 0.8, D_MAX = T2.endD + 1;
const inFront = (p) => bowlD(p.x, p.z) <= D_MAX && p.y >= standTop(bowlD(p.x, p.z)) + CAM_CLEAR;
// If the camera ended up inside or behind a stand, slide it along its line of sight towards the target
// until it is in front again (a spring arm): the view direction doesn't change, so nothing jumps.
function keepInFrontOfStands() {
  const cam = camera.position, tgt = controls.target;
  if (inFront(cam)) return;
  for (let i = 39; i >= 0; i--) {
    _probe.lerpVectors(tgt, cam, i / 40);
    if (inFront(_probe)) { cam.copy(_probe); dirty = true; return; }
  }
  // whole line inside the stand: bring the camera back over the last row and lift it above the surface
  let d = bowlD(cam.x, cam.z);
  if (d > D_MAX) { const k = (d - D_MAX) / Math.max(1e-6, d + RC); cam.x -= cam.x * k; cam.z -= cam.z * k; d = bowlD(cam.x, cam.z); }
  cam.y = Math.max(cam.y, standTop(d) + CAM_CLEAR);
  camera.lookAt(controls.target);
  dirty = true;
}
function limitOrbit() {
  const A = state.orbitArea; if (!A) return;
  // pan: keep the target inside the sector's area (move camera along so the view doesn't jump)
  _off.set(controls.target.x - A.c.x, 0, controls.target.z - A.c.z);
  const d = _off.length();
  if (d > A.r) { _off.multiplyScalar((d - A.r) / d); controls.target.sub(_off); camera.position.sub(_off); }
  const ty = THREE.MathUtils.clamp(controls.target.y, A.y0, A.y1);
  if (ty !== controls.target.y) { camera.position.y += ty - controls.target.y; controls.target.y = ty; }
  // the target slides over the stand surface, never into it or past the back row
  const td = bowlD(controls.target.x, controls.target.z);
  if (td > T2.endD) {
    const k = (td - T2.endD) / Math.max(1e-6, td + RC);
    _off.set(controls.target.x, 0, controls.target.z).multiplyScalar(k);
    controls.target.sub(_off); camera.position.sub(_off);
  }
  const floor = standTop(bowlD(controls.target.x, controls.target.z)) - 1;
  if (controls.target.y < floor) { camera.position.y += floor - controls.target.y; controls.target.y = floor; }
  // height: limit the polar angle instead of moving the camera afterwards (that fought the controls)
  const r = camera.position.distanceTo(controls.target);
  const cosMax = THREE.MathUtils.clamp((CAM_MAX_Y - controls.target.y) / r, -1, 1);
  controls.minPolarAngle = Math.max(Math.PI * 0.18, Math.acos(cosMax));
}
const vA = new THREE.Vector3(), vB = new THREE.Vector3();
function tick(now) {
  if(capturing){requestAnimationFrame(tick);return}
  if (tween) {
    const k = Math.min(1, Math.max(0,now - tween.start) / tween.duration), e = ease(k);
    vA.lerpVectors(tween.p0, tween.p1, e);
    // lift the path in the middle when travelling between overview and sector
    const lift = tween.lift ? Math.sin(Math.PI * e) * Math.max(0, 60 - Math.max(tween.p0.y, tween.p1.y) * 0.3) : 0;
    vA.y += lift+(tween.arc||0)*Math.sin(Math.PI*e);
    camera.position.copy(vA);
    vB.lerpVectors(tween.t0, tween.t1, e);
    controls.target.copy(vB);
    camera.up.lerpVectors(tween.u0, tween.u1, e).normalize();
    camera.quaternion.slerpQuaternions(tween.q0,tween.q1,e);
    dirty = true;
    if (k >= 1) { const d = tween.done; tween = null; d?.(); }
  } else if (controls.enabled) {
    if (state.mode === 'sector' || state.mode === 'block') limitOrbit();
    controls.update();   // fires 'change' while damping
    if (state.mode === 'sector' || state.mode === 'block') keepInFrontOfStands();
  }
  if(orbiting&&isTour()&&!tween&&!document.hidden){
    tourAngle+=Math.min(80,now-(lastFrame||now))*.00022;lastFrame=now;updateTour()
  }
  if (dirty) {
    presenceLayer?.sync(state.mode);showArchitecture(state.mode)
    dirty = false; updateSkyFade();
    // camera still (hover, colours, light): straight to the full frame, AO is reused. Moving: light frame.
    if(lite){renderer.render(scene,camera);hqDue=0}
    else if (!tween && !cameraMoved()) renderHQ();
    else { renderFast(); hqDue = now + HQ_DELAY; }
  } else if (hqDue && now >= hqDue && !tween && !down) {
    cameraMoved(); renderHQ();
  }
  requestAnimationFrame(tick);
}
window.__stadium = { aoStale, composer, renderFast, renderHQ, gtao, bloom, setSeatPalette, setBackdrop, openBlock, goUp, camera, controls, scene, sectors, state, openSector, sitAt, leaveSeat, backHome, setDay, setNight, renderer };

if(location.hash==='#night')ui.light.click()

function reveal(){
 const delay=matchMedia('(prefers-reduced-motion:reduce)').matches?0:Math.max(0,1750-performance.now())
 setTimeout(()=>ui.loading.classList.add('is-done'),delay)
}
const params=new URLSearchParams(location.search)
const immersive=params.has('live')
if(immersive){
 const design=await buildings
 showArchitecture=design.architecture({scene,P,PERIM,T2,renderer,sky,invalidate,concreteMat,wallRing})
 tourMenu()
 document.querySelector('.eyebrow').textContent='LIVE • معاينة تقديرية'
 const module=await livePack
 presenceLayer=module.enhance({highSeatGeo,P,PERIM,T2,scene,renderer,sky,grassTex,concreteMat,highSeatMat,sun,lite,invalidate})
}
function restoreView(){
 const [number,row,num]=(params.get('seat')||'').split('-').map(Number)
 const area=params.get('area'),tier=params.get('tier')
 if(!number&&!area&&!tier)return
 const sect=sectors.find(s=>number?s.number===number:(!area||s.side===area)&&(!tier||s.tier.name===tier))
 if(!sect)return
 openSector(sect)
 const i=sect.seats.findIndex(q=>q.row===row&&q.num===num)
 if(i<0)return
 const group=sect.blocks.find(b=>b.seats.includes(i))
 if(!group)return
 tween=null
 openBlock(group)
 tween=null
 sitAt(i)
}
restoreView()
if(immersive&&state.mode==='overview'&&['drone','pitch'].includes(params.get('view')))chooseView(params.get('view'))
if(params.has('seat')&&state.mode==='seat'&&tween)tween.start-=tween.duration+100
if(immersive&&state.mode==='seat'&&params.has('focus'))focusMode(true)
requestAnimationFrame(t=>{tick(t);reveal()})
