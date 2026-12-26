// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAPA.JS (EDICIÓN UNIFICADA v8)
// PARTE 1 DE 6: ESCENA THREE.JS, ILUMINACIÓN DINÁMICA, 6 CLIMAS DE HERMOSILLO,
//               BIBLIOTECA DE TEXTURAS PBR UNIFICADAS, COLISIONES, RAMPAS,
//               FUEGO VOLUMÉTRICO Y FÁBRICA DE PROPS URBANOS E INTERIORES
// =================================================================================================
// Cambios clave en v8:
//  - Se eliminan applyAllMaleCastAndNewNPCs() y upgradePhoneV4() (ya no sobrescriben elenco ni Celular 011).
//  - Texturas PBR + bumpMap generadas una sola vez desde el arranque.
//  - JumpPad restaurado al techo de Dirección para llegar a pie a la Antena Parabólica.
//  - Proyectiles espirales del Señor Demonio reciclados con acquireProjectileMesh/releaseProjectileMesh.
// =================================================================================================

window.MAPA_V4_LOADED = true;
window.MAPA_V8_LOADED = true;

// ==================== 1. ESCENA THREE.JS, ILUMINACIÓN Y 6 CLIMAS DE HERMOSILLO ====================
const canvas = document.getElementById('three-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputEncoding = THREE.sRGBEncoding;

const maxAniso = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 880);

const hemiLight = new THREE.HemisphereLight(0xfff6e5, 0x8d7765, 0.84);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.32);
sunLight.position.set(85, 125, 75);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 420;
const sD = 185;
sunLight.shadow.camera.left = -sD;
sunLight.shadow.camera.right = sD;
sunLight.shadow.camera.top = sD;
sunLight.shadow.camera.bottom = -sD;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// El selector de calidad en Ajustes modifica carga real de GPU y sombras
window.applyGraphicsQuality = function (level = 'medium') {
  const pixelCap = level === 'high' ? 2 : (level === 'low' ? 1 : 1.5);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelCap));
  renderer.shadowMap.enabled = level !== 'low';
  sunLight.castShadow = level !== 'low';
  if (level === 'high') {
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
  } else if (level === 'medium') {
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
};

// Luz de relámpago global para tormentas eléctricas de Sonora
const stormFlashLight = new THREE.DirectionalLight(0xd8f3ff, 0);
stormFlashLight.position.set(-40, 140, 20);
scene.add(stormFlashLight);

// Disco Solar / Lunar visible en el cielo
const celestialOrb = new THREE.Group();
const orbCore = new THREE.Mesh(
  new THREE.SphereGeometry(14, 18, 16),
  new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
);
const orbHalo = new THREE.Mesh(
  new THREE.SphereGeometry(21, 18, 16),
  new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.28 })
);
celestialOrb.add(orbCore, orbHalo);
celestialOrb.position.set(170, 220, 140);
scene.add(celestialOrb);

const skyUniforms = {
  topColor: { value: new THREE.Color(0x2b7de9) },
  bottomColor: { value: new THREE.Color(0xc4e5ff) },
  aurora: { value: 0.0 },
  time: { value: 0.0 }
};

const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(560, 28, 18),
  new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor, bottomColor;
      uniform float aurora, time;
      varying vec3 vW;
      void main() {
        vec3 n = normalize(vW);
        float h = max(n.y, 0.0);
        vec3 col = mix(bottomColor, topColor, pow(h, 0.52));
        float horizonGlow = pow(1.0 - h, 6.0) * 0.16;
        col += bottomColor * horizonGlow;
        if (aurora > 0.01 && h > 0.05) {
          float w1 = sin(vW.x * 0.022 + time * 1.9) * cos(vW.z * 0.018 - time * 1.3);
          float w2 = sin(vW.x * 0.011 - time * 1.1 + vW.z * 0.015);
          vec3 aC = mix(vec3(0.04, 0.96, 0.68), vec3(0.76, 0.22, 0.98), 0.5 + 0.5 * w1);
          aC = mix(aC, vec3(0.10, 0.72, 1.0), 0.35 + 0.35 * w2);
          col = mix(col, aC, aurora * 0.68 * smoothstep(0.05, 0.48, h));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  })
);
scene.add(skyDome);

// Campo de 600 estrellas para el cielo nocturno y La Luna
const starPos = [];
for (let i = 0; i < 600; i++) {
  const th = Math.random() * Math.PI * 2;
  const ph = Math.acos(0.12 + Math.random() * 0.88);
  starPos.push(460 * Math.sin(ph) * Math.cos(th), 460 * Math.cos(ph), 460 * Math.sin(ph) * Math.sin(th));
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
const starsMesh = new THREE.Points(
  starGeo,
  new THREE.PointsMaterial({ color: 0xffffff, size: 2.5, transparent: true, opacity: 0 })
);
scene.add(starsMesh);

// Partículas climáticas (lluvia, tormenta, arena de Sonora)
const weatherGeo = new THREE.BufferGeometry();
const weatherCount = 1100;
const wPositions = new Float32Array(weatherCount * 3);
for (let i = 0; i < weatherCount; i++) {
  wPositions[i * 3] = (Math.random() - 0.5) * 210;
  wPositions[i * 3 + 1] = Math.random() * 48;
  wPositions[i * 3 + 2] = (Math.random() - 0.5) * 230 + 18;
}
weatherGeo.setAttribute('position', new THREE.BufferAttribute(wPositions, 3));
const weatherMat = new THREE.PointsMaterial({ color: 0x90e0ef, size: 0.36, transparent: true, opacity: 0 });
const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
scene.add(weatherPoints);

const warmLights = [];
const lampBulbs = [];
const puddles = [];
let weatherMode = 0;

const WEATHER_NAMES = [
  '☀️ Soleado 42°C',
  '🌇 Atardecer Hmo',
  '🌙 Noche Estrellada',
  '⛈️ Tormenta Eléctrica',
  '🌪️ Arena Sonora',
  '🔥 Calor Extremo 48°C'
];

function setWeather(mode) {
  weatherMode = ((mode % WEATHER_NAMES.length) + WEATHER_NAMES.length) % WEATHER_NAMES.length;
  const btn = document.getElementById('btn-weather');
  if (btn) btn.textContent = WEATHER_NAMES[weatherMode];
  if (typeof state !== 'undefined' && (state.inHell || state.inMoon || state.inMoleTunnel)) return;

  weatherMat.opacity = 0;
  puddles.forEach(p => { p.visible = false; });

  if (weatherMode === 0) {
    skyUniforms.topColor.value.setHex(0x2176ff);
    skyUniforms.bottomColor.value.setHex(0xc4e5ff);
    scene.fog = new THREE.FogExp2(0xb8dcf5, 0.00155);
    sunLight.color.setHex(0xfff2d6); sunLight.intensity = 1.32; sunLight.position.set(85, 125, 75);
    hemiLight.color.setHex(0xfff7e8); hemiLight.groundColor.setHex(0x8d7765); hemiLight.intensity = 0.84;
    starsMesh.material.opacity = 0;
    celestialOrb.position.set(170, 230, 140);
    orbCore.material.color.setHex(0xfff3b0); orbHalo.material.color.setHex(0xffd166);
  } else if (weatherMode === 1) {
    skyUniforms.topColor.value.setHex(0x3c1e5c);
    skyUniforms.bottomColor.value.setHex(0xff7b47);
    scene.fog = new THREE.FogExp2(0xd87c6e, 0.0022);
    sunLight.color.setHex(0xff8c42); sunLight.intensity = 1.15; sunLight.position.set(-125, 34, 42);
    hemiLight.color.setHex(0xffb5a7); hemiLight.groundColor.setHex(0x3f2e4f); hemiLight.intensity = 0.6;
    starsMesh.material.opacity = 0.35;
    celestialOrb.position.set(-240, 62, 82);
    orbCore.material.color.setHex(0xff7b00); orbHalo.material.color.setHex(0xff4d6d);
  } else if (weatherMode === 2) {
    skyUniforms.topColor.value.setHex(0x070b1e);
    skyUniforms.bottomColor.value.setHex(0x1b2447);
    scene.fog = new THREE.FogExp2(0x121833, 0.0027);
    sunLight.color.setHex(0x9ab3ff); sunLight.intensity = 0.48; sunLight.position.set(-70, 105, -55);
    hemiLight.color.setHex(0x5c72b8); hemiLight.groundColor.setHex(0x1b1829); hemiLight.intensity = 0.42;
    starsMesh.material.opacity = 0.96;
    celestialOrb.position.set(-140, 210, -110);
    orbCore.material.color.setHex(0xeef6ff); orbHalo.material.color.setHex(0x8ecae6);
  } else if (weatherMode === 3) {
    skyUniforms.topColor.value.setHex(0x1f2733);
    skyUniforms.bottomColor.value.setHex(0x465466);
    scene.fog = new THREE.FogExp2(0x3c4657, 0.0042);
    sunLight.color.setHex(0xa0aec0); sunLight.intensity = 0.55;
    hemiLight.color.setHex(0x718096); hemiLight.groundColor.setHex(0x2d3748); hemiLight.intensity = 0.50;
    starsMesh.material.opacity = 0;
    weatherMat.color.setHex(0x90e0ef); weatherMat.size = 0.40; weatherMat.opacity = 0.82;
    puddles.forEach(p => { p.visible = true; });
    celestialOrb.position.set(170, -120, 140);
  } else if (weatherMode === 4) {
    skyUniforms.topColor.value.setHex(0xb5651d);
    skyUniforms.bottomColor.value.setHex(0xe09f5a);
    scene.fog = new THREE.FogExp2(0xd48c46, 0.0056);
    sunLight.color.setHex(0xffb703); sunLight.intensity = 0.88;
    hemiLight.color.setHex(0xf4a261); hemiLight.groundColor.setHex(0x8d5b3e); hemiLight.intensity = 0.58;
    starsMesh.material.opacity = 0;
    weatherMat.color.setHex(0xf4a261); weatherMat.size = 0.56; weatherMat.opacity = 0.85;
    celestialOrb.position.set(150, 120, 90);
  } else {
    skyUniforms.topColor.value.setHex(0x1982c4);
    skyUniforms.bottomColor.value.setHex(0xffe5a8);
    scene.fog = new THREE.FogExp2(0xf5d6a1, 0.0024);
    sunLight.color.setHex(0xffe29a); sunLight.intensity = 1.48; sunLight.position.set(35, 155, 25);
    hemiLight.color.setHex(0xfff0c2); hemiLight.groundColor.setHex(0xb07d4f); hemiLight.intensity = 0.88;
    starsMesh.material.opacity = 0;
    celestialOrb.position.set(60, 260, 50);
    orbCore.material.color.setHex(0xffffff); orbHalo.material.color.setHex(0xff9f1c);
  }

  const nf = (weatherMode === 0 || weatherMode === 4 || weatherMode === 5) ? 0 : (weatherMode === 2 ? 1.95 : 1.25);
  warmLights.forEach(l => { l.intensity = nf; });
  lampBulbs.forEach(m => { m.color.setHex(nf > 0 ? 0xffe8a3 : 0xdde2e8); });
}

// ==================== 2. BIBLIOTECA DE TEXTURAS PROCEDURALES PBR UNIFICADAS ====================
function makeTex(w, h, fn, repX = 1, repY = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = Math.min(8, maxAniso);
  if (repX > 1 || repY > 1) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
  }
  return t;
}

const texConcrete = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#dad3c7'; ctx.fillRect(0, 0, w, h);
  const tiles = 2, sz = w / tiles;
  for (let gx = 0; gx < tiles; gx++) {
    for (let gy = 0; gy < tiles; gy++) {
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#ded8cd' : '#d1c9bc';
      ctx.fillRect(gx * sz + 3, gy * sz + 3, sz - 6, sz - 6);
      ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.lineWidth = 2;
      ctx.strokeRect(gx * sz + 5, gy * sz + 5, sz - 10, sz - 10);
      ctx.strokeStyle = 'rgba(84,74,62,0.5)'; ctx.lineWidth = 4;
      ctx.strokeRect(gx * sz + 1, gy * sz + 1, sz - 2, sz - 2);
    }
  }
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(65,58,50,0.08)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  ctx.strokeStyle = 'rgba(80,70,60,0.24)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(76, 118); ctx.lineTo(122, 155); ctx.lineTo(148, 144); ctx.lineTo(174, 178); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(320, 380); ctx.lineTo(356, 410); ctx.lineTo(395, 402); ctx.stroke();
}, 26, 28);

const texPlazaPave = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#c8bfb2'; ctx.fillRect(0, 0, w, h);
  const cols = ['#dbd4c8', '#d0c8ba', '#c3bab0', '#e0d9cc'];
  for (let y = 0; y < h; y += 64) {
    for (let x = (y % 128 === 0 ? 0 : -32); x < w; x += 64) {
      ctx.fillStyle = cols[Math.abs(x + y * 3) % cols.length];
      ctx.fillRect(x + 3, y + 3, 58, 58);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 4, y + 4, 56, 6);
      ctx.strokeStyle = 'rgba(75,68,58,0.38)'; ctx.lineWidth = 2;
      ctx.strokeRect(x + 3, y + 3, 58, 58);
    }
  }
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(60,50,40,0.06)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
}, 16, 7);

const texBrickGuinda = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#cbbba8'; ctx.fillRect(0, 0, w, h);
  const tones = ['#6a1426', '#7b1e32', '#8f263e', '#5e1120', '#771d31'];
  for (let y = 0; y < h; y += 26) {
    for (let x = ((y / 26) % 2 === 0 ? 0 : -30); x < w; x += 60) {
      ctx.fillStyle = tones[Math.abs(x * 7 + y * 13) % tones.length];
      ctx.fillRect(x + 2, y + 2, 56, 22);
      ctx.fillStyle = 'rgba(255,230,220,0.14)'; ctx.fillRect(x + 2, y + 2, 56, 4);
      ctx.fillStyle = 'rgba(15,0,4,0.28)'; ctx.fillRect(x + 2, y + 20, 56, 4);
    }
  }
}, 4, 2);

const texDesert = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#d9bf97'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = i % 4 === 0 ? '#bc9e72' : (i % 4 === 1 ? '#e8d5b5' : (i % 4 === 2 ? '#cca97e' : '#b28e62'));
    ctx.fillRect(Math.random() * w, Math.random() * h, 4 + Math.random() * 6, 3);
  }
  ctx.strokeStyle = 'rgba(150,115,75,0.14)'; ctx.lineWidth = 4;
  for (let y = 24; y < h; y += 48) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.03) * 8);
    ctx.stroke();
  }
}, 24, 24);

const texGrass = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#2d8246'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = i % 4 === 0 ? '#57cc77' : (i % 4 === 1 ? '#1f6433' : (i % 4 === 2 ? '#74c69d' : '#3a9b56'));
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 7 + Math.random() * 8);
  }
  const fCols = ['#ffd166', '#fff8ec', '#ff9f1c'];
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = fCols[i % fCols.length];
    ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}, 6, 4);

const texStucco = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#f5efe4'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2800; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(130,115,98,0.08)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
  ctx.fillStyle = '#7b1e32'; ctx.fillRect(0, h - 44, w, 44);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(0, h - 49, w, 5);
}, 3, 1);

const texFacadeWin = makeTex(1024, 512, (ctx, w, h) => {
  const gWall = ctx.createLinearGradient(0, 0, 0, h);
  gWall.addColorStop(0, '#f7f1e5'); gWall.addColorStop(0.82, '#ebe2d1'); gWall.addColorStop(1, '#d8ccb8');
  ctx.fillStyle = gWall; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(110,95,78,0.07)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  ctx.fillStyle = '#6d1629'; ctx.fillRect(0, 0, w, 22);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(0, 22, w, 6);
  ctx.fillStyle = '#7b1e32'; ctx.fillRect(0, h - 82, w, 82);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(0, h - 90, w, 8);
  ctx.strokeStyle = 'rgba(30,0,8,0.28)'; ctx.lineWidth = 2;
  for (let y = h - 82; y < h; y += 20) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  for (let x = 44; x < w - 80; x += 192) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x + 6, 72, 144, 212);
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(x - 6, 66, 148, 210);
    ctx.fillStyle = '#1e2433'; ctx.fillRect(x, 72, 136, 198);
    const wg = ctx.createLinearGradient(x, 72, x + 136, 270);
    wg.addColorStop(0, '#90f1ef'); wg.addColorStop(0.45, '#4cc9f0'); wg.addColorStop(1, '#1d3557');
    ctx.fillStyle = wg;
    ctx.fillRect(x + 8, 80, 56, 86); ctx.fillRect(x + 72, 80, 56, 86);
    ctx.fillRect(x + 8, 174, 56, 86); ctx.fillRect(x + 72, 174, 56, 86);
    ctx.fillStyle = 'rgba(15,23,42,0.18)';
    for (let by = 86; by < 160; by += 10) {
      ctx.fillRect(x + 8, by, 56, 3); ctx.fillRect(x + 72, by, 56, 3);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath(); ctx.moveTo(x + 8, 80); ctx.lineTo(x + 56, 80); ctx.lineTo(x + 8, 148); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 72, 174); ctx.lineTo(x + 116, 174); ctx.lineTo(x + 72, 232); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e5dfd2'; ctx.fillRect(x - 10, 274, 156, 12);
  }
}, 2, 1);

const texStone = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#5c4b3c'; ctx.fillRect(0, 0, w, h);
  const cols = ['#a3896e', '#866e56', '#b1977b', '#725d4a', '#967c62'];
  for (let y = 0; y < h; y += 48) {
    for (let x = (y % 96 === 0 ? 0 : -32); x < w; x += 84) {
      ctx.fillStyle = cols[Math.abs(x + y) % cols.length];
      ctx.fillRect(x + 3, y + 3, 78, 42);
      ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(x + 4, y + 4, 76, 5);
      ctx.strokeStyle = '#3f3126'; ctx.lineWidth = 4; ctx.strokeRect(x + 3, y + 3, 78, 42);
    }
  }
}, 4, 1);

const texCorr = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#cfd6de'; ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 20) {
    const g = ctx.createLinearGradient(x, 0, x + 20, 0);
    g.addColorStop(0, '#eef3f7'); g.addColorStop(0.5, '#adb7c2'); g.addColorStop(1, '#dce3ea');
    ctx.fillStyle = g; ctx.fillRect(x, 0, 20, h);
  }
}, 8, 4);

const texRoofRed = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#992e24'; ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 20) {
    const rg = ctx.createLinearGradient(x, 0, x + 20, 0);
    rg.addColorStop(0, '#c04438'); rg.addColorStop(0.5, '#7c2017'); rg.addColorStop(1, '#b53c30');
    ctx.fillStyle = rg; ctx.fillRect(x, 0, 20, h);
  }
}, 6, 4);

const texCourt = makeTex(512, 1024, (ctx, w, h) => {
  ctx.fillStyle = '#8b98a6'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 4, 4);
  }
  ctx.fillStyle = '#7b1e32';
  ctx.beginPath(); ctx.arc(256, 512, 88, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(168, 30, 176, 178); ctx.fillRect(168, 816, 176, 178);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.strokeRect(26, 30, 460, 964);
  ctx.beginPath(); ctx.moveTo(26, 512); ctx.lineTo(486, 512); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 512, 88, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 120, 175, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 904, 175, 1.1 * Math.PI, 1.9 * Math.PI); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.font = '900 44px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('CBTIS 11', 256, 512);
});

const texVolleyCourt = makeTex(512, 256, (ctx, w, h) => {
  ctx.fillStyle = '#e76f51'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2a9d8f'; ctx.fillRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.beginPath(); ctx.moveTo(w / 2, 18); ctx.lineTo(w / 2, h - 18); ctx.stroke();
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(w / 2 - 76, 18); ctx.lineTo(w / 2 - 76, h - 18);
  ctx.moveTo(w / 2 + 76, 18); ctx.lineTo(w / 2 + 76, h - 18); ctx.stroke();
});

const texMural = makeTex(512, 384, (ctx, w, h) => {
  ctx.fillStyle = '#f6c431'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#7b1e32'; ctx.lineWidth = 14; ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.fillStyle = '#f07167'; ctx.beginPath(); ctx.arc(105, 255, 76, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a9d8f'; ctx.beginPath(); ctx.moveTo(295, 355); ctx.lineTo(405, 165); ctx.lineTo(490, 355); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7b1e32'; ctx.font = '900 48px Fredoka, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CBTIS 011', 256, 88);
  ctx.fillStyle = '#1d3557'; ctx.font = '800 24px Nunito, sans-serif';
  ctx.fillText('HERMOSILLO, SONORA', 256, 132);
});

const texGraffiti = makeTex(512, 256, (ctx, w, h) => {
  ctx.fillStyle = '#252634'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = ['#ff0054', '#00f5d4', '#ffd166', '#9b5de5', '#3a86ff'][i % 5];
    ctx.globalAlpha = 0.25;
    ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 14 + Math.random() * 28, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#111'; ctx.lineWidth = 10; ctx.font = '900 58px Fredoka, sans-serif'; ctx.textAlign = 'center';
  ctx.strokeText('CBTIS 011 SKATE', w / 2, 118);
  ctx.fillStyle = '#ffd166'; ctx.fillText('CBTIS 011 SKATE', w / 2, 118);
  ctx.fillStyle = '#00f5d4'; ctx.font = '900 26px Fredoka, sans-serif';
  ctx.fillText('HERMOSILLO • SONORA • PRO PARK', w / 2, 182);
});

const texSkateRamp = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#a8adb5'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(20,20,30,0.08)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 4, 4);
  }
  ctx.fillStyle = '#7b1e32'; ctx.fillRect(0, 0, w, 26); ctx.fillRect(0, h - 26, w, 26);
  ctx.fillStyle = '#00f5d4'; ctx.fillRect(0, 26, w, 8); ctx.fillRect(0, h - 34, w, 8);
  ctx.strokeStyle = 'rgba(20,20,25,0.22)'; ctx.lineWidth = 4;
  for (let k = 0; k < 14; k++) {
    ctx.beginPath(); ctx.moveTo(40 + k * 32, 60); ctx.lineTo(65 + k * 32, h - 60); ctx.stroke();
  }
});

const texAsphalt = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#252a32'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 3600; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.16)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
  ctx.fillStyle = '#f4c430'; ctx.fillRect(0, h / 2 - 7, w * 0.48, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.68)'; ctx.fillRect(0, 14, w, 6); ctx.fillRect(0, h - 20, w, 6);
}, 14, 1);

const texTile = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#eef1f4'; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#f4f6f8' : '#e6ebef';
      ctx.fillRect(x + 1, y + 1, 62, 62);
    }
  }
  ctx.strokeStyle = '#c5cfd6'; ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke(); }
}, 4, 4);

const texCafeTile = makeTex(256, 256, (ctx, w, h) => {
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#fff5e4' : '#d66853';
      ctx.fillRect(x, y, 64, 64);
      ctx.strokeStyle = 'rgba(60,30,20,0.2)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, 64, 64);
    }
  }
}, 4, 3);

const texWoodPlank = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#6b4226'; ctx.fillRect(0, 0, w, h);
  const cols = ['#7a4b2a', '#633c22', '#865432', '#5c361e'];
  for (let y = 0; y < h; y += 32) {
    ctx.fillStyle = cols[(y / 32) % cols.length]; ctx.fillRect(0, y + 1, w, 30);
    ctx.strokeStyle = 'rgba(30,15,5,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    for (let k = 0; k < 24; k++) {
      ctx.fillStyle = 'rgba(255,220,180,0.06)';
      ctx.fillRect(Math.random() * w, y + Math.random() * 28, 45, 2);
    }
  }
}, 4, 4);

const texFeltGreen = makeTex(512, 256, (ctx, w, h) => {
  ctx.fillStyle = '#127347'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,40,20,0.07)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w * 0.25, 16); ctx.lineTo(w * 0.25, h - 16); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(w * 0.74, h / 2, 5, 0, Math.PI * 2); ctx.fill();
});

const texIndustrialFloor = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#6c757d'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 4, 4);
  }
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16);
}, 3, 2);

const texObsidian = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#180d1d'; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) {
    for (let x = (y % 128 === 0 ? 0 : -32); x < w; x += 64) {
      ctx.fillStyle = (x + y) % 128 === 0 ? '#23132b' : '#190e20';
      ctx.fillRect(x + 2, y + 2, 60, 60);
      ctx.strokeStyle = '#ff4800'; ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.28; ctx.strokeRect(x + 2, y + 2, 60, 60); ctx.globalAlpha = 1;
    }
  }
  ctx.strokeStyle = '#ff5400'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(20, 90); ctx.lineTo(130, 145); ctx.lineTo(220, 110); ctx.lineTo(380, 210); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(480, 320); ctx.lineTo(340, 380); ctx.lineTo(190, 440); ctx.stroke();
}, 4, 4);

const texLava = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#b81d00'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    const rad = 18 + Math.random() * 52;
    const x = Math.random() * w, y = Math.random() * h;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(0.35, '#ff7b00'); g.addColorStop(0.75, '#d00000'); g.addColorStop(1, 'rgba(80,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(28,8,10,0.62)';
  for (let k = 0; k < 48; k++) {
    ctx.beginPath(); ctx.ellipse(Math.random() * w, Math.random() * h, 14 + Math.random() * 24, 8 + Math.random() * 14, Math.random() * Math.PI, 0, Math.PI * 2); ctx.fill();
  }
}, 5, 5);

const texSoccerTurf = makeTex(512, 512, (ctx, w, h) => {
  for (let y = 0; y < h; y += 64) {
    ctx.fillStyle = (y / 64) % 2 === 0 ? '#2b9348' : '#38a156';
    ctx.fillRect(0, y, w, 64);
  }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.beginPath(); ctx.moveTo(20, h / 2); ctx.lineTo(w - 20, h / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 68, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(w / 2 - 90, 20, 180, 74);
  ctx.strokeRect(w / 2 - 90, h - 94, 180, 74);
});

const texFlag = makeTex(300, 180, (ctx) => {
  ctx.fillStyle = '#006847'; ctx.fillRect(0, 0, 100, 180);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(100, 0, 100, 180);
  ctx.fillStyle = '#ce1126'; ctx.fillRect(200, 0, 100, 180);
  ctx.fillStyle = '#7f5539'; ctx.beginPath(); ctx.arc(150, 90, 22, 0, Math.PI * 2); ctx.fill();
});

function signTex(title, sub = '', bg = '#7b1e32', fg = '#ffffff', border = '#ffd166') {
  return makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(6, 6, w - 12, h - 12); }
    ctx.fillStyle = fg; ctx.font = 'bold 32px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, sub ? 58 : 82);
    if (sub) { ctx.font = '800 19px Nunito, sans-serif'; ctx.fillStyle = '#ffd166'; ctx.fillText(sub, w / 2, 114); }
  });
}

// ==================== 3. COLISIONES, SUPERFICIES CAMINABLES Y RAMPAS ====================
const colliders = [];
const walkables = [];
const mapFeatures = [];
const jumpPads = [];
const trafficCars = [];

function addCollider(cx, cz, w, d, maxY = 5, minY = 0) {
  colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, minY, maxY });
}

function addWalkable(minX, maxX, minZ, maxZ, heightFn) {
  walkables.push({ minX, maxX, minZ, maxZ, getHeight: heightFn });
}

function getFloorHeight(x, z, curY) {
  let best = (typeof state !== 'undefined' && state.inHell) ? -5.0 : 0;
  for (let i = 0; i < walkables.length; i++) {
    const s = walkables[i];
    if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
      const h = s.getHeight(x, z);
      if (h <= curY + 1.15 && h > best) best = h;
    }
  }
  return best;
}

function moveWithSlide(pos, dx, dz, r = 0.48) {
  if (typeof state !== 'undefined' && state.inHell) {
    pos.x = Math.max(178, Math.min(302, pos.x + dx));
    pos.z = Math.max(-76, Math.min(54, pos.z + dz));
    return;
  }
  pos.x = Math.max(-106, Math.min(106, pos.x + dx));
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (pos.y >= c.maxY - 0.15 || pos.y + 1.8 <= c.minY) continue;
    if (pos.z + r > c.minZ && pos.z - r < c.maxZ && pos.x + r > c.minX && pos.x - r < c.maxX) {
      if (dx > 0) pos.x = c.minX - r;
      else if (dx < 0) pos.x = c.maxX + r;
    }
  }
  pos.z = Math.max(-108, Math.min(156, pos.z + dz));
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (pos.y >= c.maxY - 0.15 || pos.y + 1.8 <= c.minY) continue;
    if (pos.x + r > c.minX && pos.x - r < c.maxX && pos.z + r > c.minZ && pos.z - r < c.maxZ) {
      if (dz > 0) pos.z = c.minZ - r;
      else if (dz < 0) pos.z = c.maxZ + r;
    }
  }
}

// ==================== 4. FUEGO VOLUMÉTRICO Y REGISTRO GLOBAL DE PROPS ====================
const volumetricFires = [];
function spawnVolumetricFire(x, y, z, scale = 1.0) {
  const g = new THREE.Group();
  const cOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.95 * scale, 2.3 * scale, 10),
    new THREE.MeshBasicMaterial({ color: 0xff5400, transparent: true, opacity: 0.74 })
  );
  cOuter.position.y = 1.15 * scale;
  const cMid = new THREE.Mesh(
    new THREE.ConeGeometry(0.65 * scale, 1.7 * scale, 9),
    new THREE.MeshBasicMaterial({ color: 0xff9f1c, transparent: true, opacity: 0.86 })
  );
  cMid.position.y = 0.85 * scale;
  const cCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.35 * scale, 1.15 * scale, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
  );
  cCore.position.y = 0.56 * scale;
  const light = new THREE.PointLight(0xff6b00, 1.5 * scale, 16 * scale);
  light.position.y = 1.6 * scale;
  g.add(cOuter, cMid, cCore, light);
  g.position.set(x, y, z);
  scene.add(g);
  volumetricFires.push({ group: g, cOuter, cMid, cCore, light, scale, phase: Math.random() * 10 });
  return g;
}

// Referencias globales compartidas entre todos los módulos
let flagMesh = null;
let cosmicCore = null;
let portalRing = null;
let roosterMesh = null;
let throneGroup = null;
let kaijuAxolotl = null;
let ufoBoss = null;
let ufoBeam = null;
let ufoShieldMesh = null;
let dishAntenna = null;
let clouds = [];
let objectiveBeacon = null;
let firulais = null;
let hellPortalCampus = null;
let hellPortalReturn = null;
let hellLavaMesh = null;
let hellTorches = [];
let hellSouls = [];
let hellImps = [];
let hellDemon = null;
let volleyState = null;
let backpackArchPos = new THREE.Vector3(0, 0, 72);

// Colecciones de props animados del Mapa v8
const mapAnimProps = [];
const ceilingFans = [];
const fountainDrops = [];
const neonMeshes = [];
const acFanBlades = [];
const trafficSignals = [];
const skyHawks = [];
const hellGeysers = [];
const hellLavaBubbles = [];
const boomboxSpeakers = [];
let cityBus = null;
let mapExtrasStarted = false;
let stormThunderTimer = 6.0;

function registerInteractiveProp(opts) {
  const propProfile = opts.profile || {
    bgTop: '#450b18', bgBot: '#13111c', skinColor: '#ffd166',
    hoodieColor: '#7b1e32', hasHoodie: true, isPapiGod: true
  };
  npcs.push({
    isSquadAI: false,
    name: opts.name,
    role: opts.role,
    profile: propProfile,
    mesh: null,
    tag: opts.tag,
    pos: opts.pos.clone(),
    getDialogue: opts.getDialogue
  });
}

function addInteriorEgg(id, title, place, x, y, z, colorHex, lore, rewardMoney = 100) {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.54, 0.65, 10),
    new THREE.MeshLambertMaterial({ color: 0x2b2d42 })
  );
  ped.position.y = 0.32; g.add(ped);

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 1),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  orb.position.y = 1.28; g.add(orb);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.055, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd166 })
  );
  ring.position.y = 1.28; g.add(ring);

  g.position.set(x, y, z);
  scene.add(g);

  const tag = makeTag(g, title, '🥚');
  tag.position.y = 2.3;
  mapAnimProps.push({ orb, ring, baseY: 1.28, phase: Math.random() * 10 });

  registerInteractiveProp({
    name: title,
    role: `Secreto • ${place}`,
    tag,
    pos: new THREE.Vector3(x, y, z),
    getDialogue: () => ({
      text: state.eggs.has(id)
        ? `Ya reclamaste este secreto en ${place}: ${lore}`
        : `¡SECRETO HALLADO en ${place}! ${lore}`,
      choices: state.eggs.has(id)
        ? [{ label: 'Seguir explorando', close: true }]
        : [
            {
              label: `🥚 ¡Reclamar Secreto! (+$${rewardMoney} y +45 XP)`,
              action: () => {
                if (unlockEgg(id, title, `Hallado en ${place} (+$${rewardMoney})`)) {
                  state.money += rewardMoney;
                  state.rep += 12;
                  gainXP(45);
                  spawnParticles(new THREE.Vector3(x, y + 1.2, z), 22, colorHex, 5, 4, 0.7, 0.2);
                  updateHUD();
                }
              }
            },
            { label: 'Dejarlo por ahora', close: true }
          ]
    })
  });
}

// ==================== 5. MATERIALES PBR Y FÁBRICA DE PROPS URBANOS ====================
function makeSurfaceMaterial(map, roughness = 0.86, bumpScale = 0.02, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    map,
    bumpMap: bumpScale > 0 ? map : null,
    bumpScale,
    roughness,
    metalness
  });
}

const MAP_MATS = {
  concrete: makeSurfaceMaterial(texConcrete, 0.96, 0.035),
  plazaPave: makeSurfaceMaterial(texPlazaPave, 0.88, 0.028),
  desert: makeSurfaceMaterial(texDesert, 0.98, 0.052),
  grass: makeSurfaceMaterial(texGrass, 0.96, 0.04),
  stucco: makeSurfaceMaterial(texStucco, 0.92, 0.022),
  facade: makeSurfaceMaterial(texFacadeWin, 0.78, 0.012),
  guinda: makeSurfaceMaterial(texBrickGuinda, 0.88, 0.03),
  roofRed: makeSurfaceMaterial(texRoofRed, 0.7, 0.02),
  corr: makeSurfaceMaterial(texCorr, 0.5, 0.018, 0.32),
  stone: makeSurfaceMaterial(texStone, 0.94, 0.035),
  tile: makeSurfaceMaterial(texTile, 0.62, 0.012),
  cafeTile: makeSurfaceMaterial(texCafeTile, 0.58, 0.012),
  wood: makeSurfaceMaterial(texWoodPlank, 0.84, 0.018),
  felt: makeSurfaceMaterial(texFeltGreen, 0.98, 0.006),
  indFloor: makeSurfaceMaterial(texIndustrialFloor, 0.7, 0.02, 0.12),
  obsidian: makeSurfaceMaterial(texObsidian, 0.34, 0.016, 0.18),
  lava: new THREE.MeshBasicMaterial({ map: texLava }),
  graffiti: makeSurfaceMaterial(texGraffiti, 0.86, 0.008),
  skateRamp: makeSurfaceMaterial(texSkateRamp, 0.78, 0.012),
  soccer: makeSurfaceMaterial(texSoccerTurf, 0.97, 0.03),
  yellow: new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.78 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x3a86ff, roughness: 0.76 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x9aa5b1, metalness: 0.55, roughness: 0.35 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x2b303a, metalness: 0.65, roughness: 0.35 }),
  darkWood: new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.86 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x90e0ef, transparent: true, opacity: 0.42, metalness: 0.18, roughness: 0.16 }),
  asphalt: makeSurfaceMaterial(texAsphalt, 0.95, 0.022),
  gold: new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.75, roughness: 0.25 }),
  bush: new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.95 }),
  bushLight: new THREE.MeshStandardMaterial({ color: 0x40916c, roughness: 0.95 }),
  cactus: new THREE.MeshStandardMaterial({ color: 0x3b7a57, roughness: 0.93 })
};

function buildTrafficLight(x, z, rotY = 0) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 8), MAP_MATS.darkSteel);
  pole.position.y = 3.1; pole.castShadow = true; g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.16), MAP_MATS.darkSteel);
  arm.position.set(1.8, 5.9, 0); g.add(arm);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.45, 0.45), new THREE.MeshLambertMaterial({ color: 0x16161d }));
  box.position.set(3.2, 5.4, 0); g.add(box);

  const mRed = new THREE.MeshBasicMaterial({ color: 0x40050a });
  const mYel = new THREE.MeshBasicMaterial({ color: 0x453506 });
  const mGrn = new THREE.MeshBasicMaterial({ color: 0x053d22 });
  const lRed = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mRed); lRed.position.set(3.2, 5.82, 0.22);
  const lYel = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mYel); lYel.position.set(3.2, 5.40, 0.22);
  const lGrn = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mGrn); lGrn.position.set(3.2, 4.98, 0.22);
  g.add(lRed, lYel, lGrn);

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  scene.add(g);
  addCollider(x, z, 0.5, 0.5, 6.0);
  trafficSignals.push({ mRed, mYel, mGrn, offset: trafficSignals.length * 4.5 });
}

function addMiniSplit(x, y, z, rotY = 0) {
  const g = new THREE.Group();
  const unit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.46), new THREE.MeshLambertMaterial({ color: 0xe9ecef }));
  unit.castShadow = true; g.add(unit);
  const grill = new THREE.Mesh(new THREE.CircleGeometry(0.26, 12), new THREE.MeshBasicMaterial({ color: 0x1b1d24 }));
  grill.position.set(-0.18, 0, 0.24); g.add(grill);

  const fan = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.03), MAP_MATS.steel);
    b.rotation.z = (i * Math.PI) / 3; fan.add(b);
  }
  fan.position.set(-0.18, 0, 0.25); g.add(fan);
  acFanBlades.push(fan);

  g.position.set(x, y, z);
  g.rotation.y = rotY;
  scene.add(g);
}

function addVendingMachine(x, y, z, rotY = 0, colorHex = 0xe63946, label = 'Soda Fría') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.2, 0.95), new THREE.MeshLambertMaterial({ color: colorHex }));
  body.position.y = 1.1; body.castShadow = true; g.add(body);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.45), new THREE.MeshBasicMaterial({ color: 0x90e0ef }));
  front.position.set(0, 1.25, 0.485); g.add(front);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.28, 0.1), new THREE.MeshBasicMaterial({ color: 0x111116 }));
  slot.position.set(0, 0.35, 0.47); g.add(slot);
  g.position.set(x, y, z); g.rotation.y = rotY; scene.add(g);
  addCollider(x, z, 1.3, 1.0, y + 2.2, y);

  const tag = makeTag(g, label, '🥤');
  tag.position.y = 2.65;
  registerInteractiveProp({
    name: `Máquina de ${label}`,
    role: 'Refrescos Helados • $25',
    tag,
    pos: new THREE.Vector3(x, y, z),
    getDialogue: () => ({
      text: `Máquina refrigerada de ${label} lista para el calor de 42°C de Hermosillo. Una soda bien fría te cura +45 HP y recarga tu Dash.`,
      choices: [
        {
          label: '🥤 Comprar Soda Helada ($25 • +45 HP y +100% Dash)',
          action: () => {
            if (state.money >= 25) {
              state.money -= 25;
              state.hp = Math.min(state.maxHp, state.hp + 45);
              player.dashEnergy = 100;
              audio.playMoney(); updateHUD();
              showToast('🥤 ¡Qué refrescante! +45 HP y Dash al 100%.', '#4cc9f0');
            } else showToast('❌ Te faltan $25.', '#ef476f');
          }
        },
        { label: 'Cerrar', close: true }
      ]
    })
  });
}

function addSonoraSaguaro(x, z, scale = 1.0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.6, 8), MAP_MATS.cactus);
  trunk.position.y = 2.3; trunk.castShadow = true; g.add(trunk);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), MAP_MATS.cactus);
  cap.position.y = 4.6; g.add(cap);
  [[-1, 2.2, 1.5], [1, 2.9, 1.2]].forEach(([s, h, len]) => {
    const hArm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.9, 7), MAP_MATS.cactus);
    hArm.rotation.z = Math.PI / 2; hArm.position.set(s * 0.55, h, 0); g.add(hArm);
    const vArm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, len, 7), MAP_MATS.cactus);
    vArm.position.set(s * 0.95, h + len / 2, 0); g.add(vArm);
  });
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  scene.add(g);
}

function addWaterFountain(x, z, rotY = 0) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.92, 0.72), MAP_MATS.stucco);
  base.position.y = 0.46; base.castShadow = true; g.add(base);
  const basin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.56), MAP_MATS.steel);
  basin.position.y = 0.95; g.add(basin);
  [-0.4, 0.4].forEach(ox => {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 6), MAP_MATS.steel);
    sp.position.set(ox, 1.1, -0.15); g.add(sp);
  });
  g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
  addCollider(x, z, 1.6, 0.75, 1.1);
}

function addPicnicTable(x, z, rotY = 0) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.15), MAP_MATS.wood);
  top.position.y = 0.84; top.castShadow = true; g.add(top);
  [-0.85, 0.85].forEach(sz => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.42), MAP_MATS.wood);
    seat.position.set(0, 0.48, sz); g.add(seat);
  });
  [-0.95, 0.95].forEach(lx => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 1.9), MAP_MATS.darkSteel);
    leg.position.set(lx, 0.41, 0); g.add(leg);
  });
  g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
  addCollider(x, z, 2.5, 2.0, 0.9);
}

function addSkateRamp(x, z, w, d, h, dir = 'N', boostPower = 13.5) {
  const steps = 8;
  const g = new THREE.Group();
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const sh = Math.max(0.14, t * h);
    let sx = 0, sz = 0, sw = w, sd = d;
    if (dir === 'N') { sz = d / 2 - t * d; sd = d / steps + 0.08; }
    else if (dir === 'S') { sz = -d / 2 + t * d; sd = d / steps + 0.08; }
    else if (dir === 'E') { sx = -w / 2 + t * w; sw = w / steps + 0.08; }
    else { sx = w / 2 - t * w; sw = w / steps + 0.08; }
    const slab = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), MAP_MATS.skateRamp);
    slab.position.set(sx, sh / 2, sz);
    slab.castShadow = true; slab.receiveShadow = true;
    g.add(slab);
  }
  const coping = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, (dir === 'N' || dir === 'S') ? w : d, 8),
    MAP_MATS.gold
  );
  if (dir === 'N') { coping.rotation.z = Math.PI / 2; coping.position.set(0, h + 0.05, -d / 2); }
  else if (dir === 'S') { coping.rotation.z = Math.PI / 2; coping.position.set(0, h + 0.05, d / 2); }
  else if (dir === 'E') { coping.rotation.x = Math.PI / 2; coping.position.set(w / 2, h + 0.05, 0); }
  else { coping.rotation.x = Math.PI / 2; coping.position.set(-w / 2, h + 0.05, 0); }
  g.add(coping);

  g.position.set(x, 0, z);
  scene.add(g);

  addWalkable(x - w / 2, x + w / 2, z - d / 2, z + d / 2, (px, pz) => {
    let frac = 0;
    if (dir === 'N') frac = (z + d / 2 - pz) / d;
    else if (dir === 'S') frac = (pz - (z - d / 2)) / d;
    else if (dir === 'E') frac = (px - (x - w / 2)) / w;
    else frac = (x + w / 2 - px) / w;
    return Math.max(0, Math.min(1, frac)) * h;
  });

  const jpX = dir === 'E' ? x + w / 2 - 0.5 : (dir === 'W' ? x - w / 2 + 0.5 : x);
  const jpZ = dir === 'N' ? z - d / 2 + 0.5 : (dir === 'S' ? z + d / 2 - 0.5 : z);
  jumpPads.push({ pos: new THREE.Vector3(jpX, h, jpZ), power: boostPower });
}

function buildInteriorBuilding(opts) {
  const {
    x, z, w, d, h, doorSide = 'S', doorW = 3.8,
    wallMat = MAP_MATS.facade, roofMat = MAP_MATS.roofRed, floorMat = MAP_MATS.tile,
    mapCol = '#a4382c', title = '', sub = '', signBg = '#7b1e32',
    populate = null, walkableRoof = false, withAC = true
  } = opts;

  mapFeatures.push({ x, z, w, d, color: mapCol });

  const fl = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.16, d - 0.2), floorMat);
  fl.position.set(x, 0.08, z); fl.receiveShadow = true; scene.add(fl);
  addWalkable(x - w / 2, x + w / 2, z - d / 2, z + d / 2, () => 0.16);

  const rf = new THREE.Mesh(new THREE.BoxGeometry(w + 1.3, 0.42, d + 1.3), roofMat);
  rf.position.set(x, h + 0.21, z); rf.castShadow = true; rf.receiveShadow = true; scene.add(rf);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.18, d + 1.4), MAP_MATS.guinda);
  trim.position.set(x, h + 0.45, z); scene.add(trim);
  if (walkableRoof) addWalkable(x - w / 2 - 0.65, x + w / 2 + 0.65, z - d / 2 - 0.65, z + d / 2 + 0.65, () => h + 0.5);

  const lampM = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
  const lStrip = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w * 0.55, 7), 0.1, 0.55), lampM);
  lStrip.position.set(x, h - 0.08, z); scene.add(lStrip);

  const t = 0.36;
  function solidWall(wx, wz, ww, wd) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ww, h, wd), wallMat);
    m.position.set(wx, h / 2, wz); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    addCollider(wx, wz, ww, wd, h);
  }
  function doorWall(isXAxis, fixedCoord, span, centerCoord) {
    const seg = (span - doorW) / 2;
    const dH = 3.1;
    if (seg > 0.25) {
      if (isXAxis) {
        solidWall(centerCoord - (doorW / 2 + seg / 2), fixedCoord, seg, t);
        solidWall(centerCoord + (doorW / 2 + seg / 2), fixedCoord, seg, t);
      } else {
        solidWall(fixedCoord, centerCoord - (doorW / 2 + seg / 2), t, seg);
        solidWall(fixedCoord, centerCoord + (doorW / 2 + seg / 2), t, seg);
      }
    }
    if (h > dH + 0.15) {
      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(isXAxis ? doorW + 0.25 : t, h - dH, isXAxis ? t : doorW + 0.25),
        MAP_MATS.guinda
      );
      lintel.position.set(isXAxis ? centerCoord : fixedCoord, dH + (h - dH) / 2, isXAxis ? fixedCoord : centerCoord);
      scene.add(lintel);
    }
    [-doorW / 2, doorW / 2].forEach(off => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.16, dH, 0.44), MAP_MATS.gold);
      jamb.position.set(isXAxis ? centerCoord + off : fixedCoord, dH / 2, isXAxis ? fixedCoord : centerCoord + off);
      scene.add(jamb);
    });
  }

  if (doorSide === 'N') doorWall(true, z - d / 2, w, x); else solidWall(x, z - d / 2, w, t);
  if (doorSide === 'S') doorWall(true, z + d / 2, w, x); else solidWall(x, z + d / 2, w, t);
  if (doorSide === 'W') doorWall(false, x - w / 2, d, z); else solidWall(x - w / 2, z, t, d);
  if (doorSide === 'E') doorWall(false, x + w / 2, d, z); else solidWall(x + w / 2, z, t, d);

  if (withAC && w >= 10) {
    if (doorSide === 'S' || doorSide === 'N') addMiniSplit(x + w / 2 + 0.35, h - 1.4, z, Math.PI / 2);
    else addMiniSplit(x, h - 1.4, z + d / 2 + 0.35, 0);
  }

  if (title) {
    const sW = Math.min(Math.max(doorW + 2.6, w * 0.56), 11.5);
    const sg = new THREE.Mesh(
      new THREE.PlaneGeometry(sW, 1.5),
      new THREE.MeshBasicMaterial({ map: signTex(title, sub, signBg) })
    );
    const sY = Math.min(h - 0.55, 3.9);
    if (doorSide === 'S') { sg.position.set(x, sY, z + d / 2 + 0.25); }
    else if (doorSide === 'N') { sg.position.set(x, sY, z - d / 2 - 0.25); sg.rotation.y = Math.PI; }
    else if (doorSide === 'E') { sg.position.set(x + w / 2 + 0.25, sY, z); sg.rotation.y = Math.PI / 2; }
    else { sg.position.set(x - w / 2 - 0.25, sY, z); sg.rotation.y = -Math.PI / 2; }
    scene.add(sg);
  }

  if (populate) populate(x, z, w, d, h);
}
// === FIN DE PARTE 1 DE 6 DE JS/MAPA.JS — PEGA LA PARTE 2 JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAPA.JS (EDICIÓN UNIFICADA v8)
// PARTE 2 DE 6: PROPS DE ILUMINACIÓN Y ÁREAS VERDES, CALLES Y TRÁFICO DE HERMOSILLO,
//               CAMIÓN LÍNEA 4, DOGOS EL CHINO, NATURALEZA DE SONORA, ENTRADA
//               MONUMENTAL, CASETA, PASILLOS GUINDAS Y GRAN DOMO CENTRAL
// =================================================================================================

// ==================== 6. HELPERS DE FAROLAS, JUMP PADS, ÁREAS VERDES Y BICICLETERO ====================
function addLamp(x, z) {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.8, 8), MAP_MATS.darkSteel);
  p.position.set(x, 2.9, z);
  p.castShadow = true;
  scene.add(p);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.1), MAP_MATS.darkSteel);
  arm.position.set(x + 0.42, 5.72, z);
  scene.add(arm);

  const bm = new THREE.MeshBasicMaterial({ color: 0xdde2e8 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), bm);
  b.position.set(x + 0.78, 5.6, z);
  scene.add(b);
  lampBulbs.push(bm);

  if (warmLights.length < 16) {
    const pl = new THREE.PointLight(0xffb703, 0, 34);
    pl.position.set(x + 0.78, 5.3, z);
    scene.add(pl);
    warmLights.push(pl);
  }
}

function addJumpPad(x, y, z, power = 14.0) {
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.25, 0.25, 16),
    new THREE.MeshBasicMaterial({ color: 0xffd166 })
  );
  pad.position.set(x, y + 0.12, z);
  scene.add(pad);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.08, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0x06d6a0 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, y + 0.3, z);
  scene.add(ring);

  jumpPads.push({ pos: new THREE.Vector3(x, y, z), power, ring });
}

const flowerMats = [0xff4d8d, 0xffd166, 0x9b5de5, 0xf77f00, 0x00f5d4].map(c => new THREE.MeshBasicMaterial({ color: c }));

function addGreenArea(x, z, w, d, withFlowers = true, steppingStones = false) {
  mapFeatures.push({ x, z, w, d, color: '#3a9d56' });
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), MAP_MATS.grass);
  lawn.position.set(x, 0.07, z);
  lawn.receiveShadow = true;
  scene.add(lawn);

  const curbN = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.22, 0.25), MAP_MATS.stucco);
  curbN.position.set(x, 0.11, z - d / 2);
  const curbS = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.22, 0.25), MAP_MATS.stucco);
  curbS.position.set(x, 0.11, z + d / 2);
  const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, d), MAP_MATS.stucco);
  curbW.position.set(x - w / 2, 0.11, z);
  const curbE = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, d), MAP_MATS.stucco);
  curbE.position.set(x + w / 2, 0.11, z);
  scene.add(curbN, curbS, curbW, curbE);

  if (steppingStones) {
    for (let sx = -w / 2 + 2; sx <= w / 2 - 2; sx += 2.2) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 7), MAP_MATS.stone);
      st.position.set(x + sx, 0.16, z);
      scene.add(st);
    }
  }

  if (withFlowers) {
    const count = Math.min(20, Math.floor((w * d) / 20));
    for (let i = 0; i < count; i++) {
      const fx = x + (Math.random() - 0.5) * (w - 1.6);
      const fz = z + (Math.random() - 0.5) * (d - 1.6);
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.42 + Math.random() * 0.28, 0),
        i % 2 ? MAP_MATS.bush : MAP_MATS.bushLight
      );
      bush.position.set(fx, 0.36, fz);
      scene.add(bush);
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 6, 6),
        flowerMats[(i + Math.abs(Math.floor(x))) % flowerMats.length]
      );
      fl.position.set(fx, 0.68, fz);
      scene.add(fl);
    }
  }
}

function addBicycleRack(x, z, rotY = 0) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 1.1), MAP_MATS.darkSteel);
  base.position.y = 0.05;
  g.add(base);

  for (let i = -1.5; i <= 1.5; i += 0.75) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 6, 14, Math.PI), MAP_MATS.steel);
    hoop.position.set(i, 0.1, 0);
    g.add(hoop);
  }

  // 2 bicicletas estacionadas con cuadro colorido y ruedas
  [-1.1, 0.4].forEach((bx, idx) => {
    const bike = new THREE.Group();
    const frameM = new THREE.MeshLambertMaterial({ color: idx === 0 ? 0xe63946 : 0x00b4d8 });
    const wheelM = new THREE.MeshLambertMaterial({ color: 0x16161d });
    [-0.48, 0.48].forEach(wz => {
      const wh = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 6, 14), wheelM);
      wh.rotation.y = Math.PI / 2;
      wh.position.set(0, 0.34, wz);
      bike.add(wh);
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.96), frameM);
    bar.position.set(0, 0.56, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.52, 6), MAP_MATS.steel);
    stem.position.set(0, 0.72, 0.34);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.04), MAP_MATS.darkSteel);
    handle.position.set(0, 0.96, 0.34);
    bike.add(bar, stem, handle);
    bike.position.set(bx, 0, 0.1);
    g.add(bike);
  });

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  scene.add(g);
  addCollider(x, z, 3.8, 1.2, 1.1);
}

// ==================== 7. TERRENO, CALLES, SEMÁFOROS, LÍNEA 4, DOGOS Y QUIOSCO ====================
function buildRoadsAndExterior() {
  const desert = new THREE.Mesh(new THREE.PlaneGeometry(540, 540), MAP_MATS.desert);
  desert.rotation.x = -Math.PI / 2;
  desert.receiveShadow = true;
  scene.add(desert);

  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(200, 210), MAP_MATS.concrete);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.03, -2);
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Banqueta sur frente al CBTIS 011
  const southWalk = new THREE.Mesh(new THREE.BoxGeometry(202, 0.15, 4.4), MAP_MATS.concrete);
  southWalk.position.set(0, 0.075, 101.8);
  southWalk.receiveShadow = true;
  scene.add(southWalk);

  const curbLine = new THREE.Mesh(new THREE.BoxGeometry(202, 0.18, 0.3), MAP_MATS.yellow);
  curbLine.position.set(0, 0.09, 103.9);
  scene.add(curbLine);

  // Charcos reflejantes (visibles en Tormenta Eléctrica)
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x4cc9f0,
    roughness: 0.08,
    metalness: 0.85,
    transparent: true,
    opacity: 0.58
  });
  [
    [-10, 48], [14, 30], [-28, 12], [8, -10], [-20, -45],
    [0, 122], [35, 122], [-48, -18], [40, -52], [62, 18], [-64, 42]
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CircleGeometry(3.4, 16), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(px, 0.055, pz);
    p.visible = false;
    scene.add(p);
    puddles.push(p);
  });

  // Calles Alfredo Eguiarte (Sur) y Benito Juárez (Oeste)
  const sRoad = new THREE.Mesh(new THREE.PlaneGeometry(380, 15), MAP_MATS.asphalt);
  sRoad.rotation.x = -Math.PI / 2;
  sRoad.position.set(0, 0.02, 111.2);
  sRoad.receiveShadow = true;
  scene.add(sRoad);

  const wRoad = new THREE.Mesh(new THREE.PlaneGeometry(16, 400), MAP_MATS.asphalt);
  wRoad.rotation.x = -Math.PI / 2;
  wRoad.position.set(-109, 0.02, 10);
  wRoad.receiveShadow = true;
  scene.add(wRoad);

  // Semáforos reales en el crucero y frente a la entrada
  buildTrafficLight(-99, 103, 0);
  buildTrafficLight(-99, 119, Math.PI);
  buildTrafficLight(-16, 103.5, 0);
  buildTrafficLight(16, 118.8, Math.PI);

  // Pasos peatonales y señalamientos de "ZONA ESCOLAR 20 KM/H"
  const mWhiteLine = new THREE.MeshBasicMaterial({ color: 0xf8f9fa });
  [0, 26, -38].forEach(cx => {
    for (let s = -4.5; s <= 4.5; s += 1.5) {
      const st = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 12.0), mWhiteLine);
      st.rotation.x = -Math.PI / 2;
      st.position.set(cx + s, 0.04, 111.2);
      scene.add(st);
    }
  });
  [-24, 40].forEach(sx => {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6), MAP_MATS.steel);
    sp.position.set(sx, 1.6, 103.4);
    scene.add(sp);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: signTex('ZONA ESCOLAR', 'MAX 20 KM/H', '#ffd166', '#111111', '#111111') })
    );
    board.position.set(sx, 2.9, 103.52);
    scene.add(board);
  });

  // Tráfico variado: Sedanes, Pickups de Sonora, Taxi y Van Escolar
  const carSpecs = [
    { col: 0xe63946, isPickup: false, isSouth: true, dir: 1, lane: 107.6, spd: 13.5 },
    { col: 0x457b9d, isPickup: true, isSouth: true, dir: -1, lane: 114.8, spd: 14.5 },
    { col: 0xffd166, isPickup: false, isSouth: false, dir: 1, lane: -105.5, spd: 16.0 },
    { col: 0xf1faee, isPickup: true, isSouth: false, dir: -1, lane: -112.5, spd: 15.0 },
    { col: 0x2a9d8f, isPickup: false, isSouth: true, dir: 1, lane: 107.6, spd: 11.5 },
    { col: 0xf77f00, isPickup: true, isSouth: true, dir: -1, lane: 114.8, spd: 12.8 }
  ];
  carSpecs.forEach((cs, i) => {
    const cg = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: cs.col, metalness: 0.45, roughness: 0.35 });
    if (cs.isPickup) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 4.9), bMat);
      body.position.y = 0.65; body.castShadow = true; cg.add(body);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.75, 1.9), bMat);
      cab.position.set(0, 1.42, 0.55); cg.add(cab);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.25, 2.1), MAP_MATS.darkSteel);
      bed.position.set(0, 1.02, -1.25); cg.add(bed);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.3), bMat);
      body.position.y = 0.6; body.castShadow = true; cg.add(body);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.65, 2.2), new THREE.MeshLambertMaterial({ color: 0x262933 }));
      cab.position.set(0, 1.25, -0.2); cg.add(cab);
    }
    const hlM = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });
    [-0.7, 0.7].forEach(lx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.08), hlM);
      hl.position.set(lx, 0.68, cs.isPickup ? 2.46 : 2.16);
      cg.add(hl);
    });
    scene.add(cg);
    trafficCars.push({ mesh: cg, isSouth: cs.isSouth, dir: cs.dir, pos: -95 + i * 38, lane: cs.lane, spd: cs.spd });
  });

  // CAMIÓN URBANO LÍNEA 4 HERMOSILLO
  const busG = new THREE.Group();
  const busBody = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.5, 2.5), new THREE.MeshLambertMaterial({ color: 0xf8f9fa }));
  busBody.position.y = 1.7; busBody.castShadow = true; busG.add(busBody);
  const busStripe = new THREE.Mesh(new THREE.BoxGeometry(8.28, 0.72, 2.54), new THREE.MeshLambertMaterial({ color: 0x0077b6 }));
  busStripe.position.y = 1.15; busG.add(busStripe);
  const busWin = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.88, 2.56), new THREE.MeshLambertMaterial({ color: 0x1d3557 }));
  busWin.position.set(0.2, 2.2, 0); busG.add(busWin);
  const busLed = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.44),
    new THREE.MeshBasicMaterial({ map: signTex('LÍNEA 4 • CBTIS 011', '', '#111', '#ffd166', '#ff9f1c') })
  );
  busLed.position.set(4.12, 2.5, 0);
  busLed.rotation.y = Math.PI / 2;
  busG.add(busLed);
  [[-2.5, 1.24], [-2.5, -1.24], [2.5, 1.24], [2.5, -1.24]].forEach(([wx, wz]) => {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12), new THREE.MeshLambertMaterial({ color: 0x1b1d24 }));
    wh.rotation.x = Math.PI / 2;
    wh.position.set(wx, 0.5, wz);
    busG.add(wh);
  });
  busG.position.set(-60, 0, 107.2);
  scene.add(busG);
  cityBus = { group: busG, x: -60, spd: 11.5, stopTimer: 0, stoppedOnce: false };

  // PARADA DE AUTOBÚS (x=26, z=102)
  const bsX = 26, bsZ = 102;
  mapFeatures.push({ x: bsX, z: bsZ, w: 7, d: 3, color: '#0077b6' });
  const bsGroup = new THREE.Group();
  const bsPad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 3.1), MAP_MATS.concrete);
  bsPad.position.y = 0.08; bsGroup.add(bsPad);
  const bsYellow = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 0.35), MAP_MATS.yellow);
  bsYellow.position.set(0, 0.09, 1.48); bsGroup.add(bsYellow);
  [-2.9, 2.9].forEach(ox => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.0, 8), MAP_MATS.steel);
    post.position.set(ox, 1.5, -1.1);
    bsGroup.add(post);
  });
  const bsRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.18, 2.6), new THREE.MeshLambertMaterial({ color: 0x0077b6 }));
  bsRoof.position.set(0, 3.0, -0.1); bsRoof.rotation.x = -0.08; bsRoof.castShadow = true; bsGroup.add(bsRoof);
  const bsBack = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.1, 0.1), MAP_MATS.glass);
  bsBack.position.set(0, 1.5, -1.1); bsGroup.add(bsBack);
  const bsBench = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 0.65), MAP_MATS.steel);
  bsBench.position.set(0, 0.45, -0.55); bsGroup.add(bsBench);
  const bsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.9, 8), MAP_MATS.steel);
  bsPole.position.set(3.9, 1.95, 0.6); bsGroup.add(bsPole);
  const bsSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 1.0),
    new THREE.MeshBasicMaterial({ map: signTex('PARADA DE AUTOBÚS', 'LÍNEA 4 • RUTA 17 (E)', '#0077b6') })
  );
  bsSign.position.set(3.9, 3.5, 0.68); bsGroup.add(bsSign);
  const bsMap = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 1.3),
    new THREE.MeshBasicMaterial({ map: signTex('RUTAS HERMOSILLO', 'CBTIS 011 • SKATE • PLAZA DILA • CENTRO', '#1d3557') })
  );
  bsMap.position.set(0, 1.65, -1.02); bsGroup.add(bsMap);
  const bsBin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.85, 8), MAP_MATS.bush);
  bsBin.position.set(-3.8, 0.45, 0.2); bsGroup.add(bsBin);
  bsGroup.position.set(bsX, 0, bsZ);
  scene.add(bsGroup);
  addCollider(bsX, bsZ - 1.1, 6.4, 0.35, 3.0);

  const bsTag = makeTag(bsGroup, 'Parada Camión', '🚌');
  bsTag.position.y = 3.9;
  registerInteractiveProp({
    name: 'Parada de Autobús (Línea 4)',
    role: 'Transporte Urbano • Hermosillo',
    tag: bsTag,
    pos: new THREE.Vector3(bsX, 0, bsZ + 0.8),
    getDialogue: () => ({
      text: '¡Bienvenido a la Parada del Camión Línea 4 frente al CBTIS 011! Elige tu destino por Hermosillo:',
      choices: [
        {
          label: '🎱 Billar El 011 & Taquería ($10)',
          action: () => {
            if (state.money >= 10) {
              state.money -= 10;
              player.pos.set(52, 0, 124);
              audio.playMoney(); updateHUD();
              showToast('🚌 Bajaste en el Billar El 011!', '#4cc9f0');
            } else showToast('❌ Te faltan $10.', '#ef476f');
          }
        },
        {
          label: '🏛️ El Centro • Plaza Zaragoza y Catedral ($15)',
          action: () => {
            if (state.money >= 15) {
              state.money -= 15;
              player.pos.set(0, 0.22, 204);
              audio.playMoney(); updateHUD();
              showToast('🚌 ¡Llegaste al Centro Histórico de Hermosillo!', '#ffd166');
            } else showToast('❌ Te faltan $15.', '#ef476f');
          }
        },
        {
          label: '🛹 Skatepark 011 & Cancha Fut 7 ($10)',
          action: () => {
            if (state.money >= 10) {
              state.money -= 10;
              player.pos.set(-76, 0, -24);
              audio.playMoney(); updateHUD();
              showToast('🚌 ¡Llegaste al Skatepark del 011!', '#00f5d4');
            } else showToast('❌ Te faltan $10.', '#ef476f');
          }
        },
        {
          label: '🏟️ Regresar al Gran Domo (Gratis)',
          action: () => {
            player.pos.set(2, 0, 14);
            showToast('🚌 Regresaste al Gran Domo Central!', '#06d6a0');
          }
        }
      ]
    })
  });
  addInteriorEgg('egg_bus', 'Tarjeta UNE Dorada', 'Parada de Autobús', bsX - 2.4, 0.16, bsZ - 0.1, 0x00b4d8, '¡Alguien olvidó una Tarjeta UNE edición dorada con saldo estudiantil infinito!', 115);

  // PUESTO CALLEJERO DE DOGOS ESTILO HERMOSILLO ("DOGOS EL CHINO") en (-26, 102)
  const dgX = -26, dgZ = 101.6;
  mapFeatures.push({ x: dgX, z: dgZ, w: 6, d: 3.5, color: '#ff5400' });
  const dgG = new THREE.Group();
  const cart = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.5), MAP_MATS.steel);
  cart.position.y = 0.72; cart.castShadow = true; dgG.add(cart);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.6, 1.56), new THREE.MeshLambertMaterial({ color: 0xe63946 }));
  skirt.position.y = 0.45; dgG.add(skirt);
  const grill = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.1), new THREE.MeshBasicMaterial({ color: 0x1b1d24 }));
  grill.position.set(-0.6, 1.3, 0); dgG.add(grill);
  [0xe63946, 0xffd166, 0xf8f9fa, 0x52b788].forEach((c, idx) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.34, 6), new THREE.MeshBasicMaterial({ color: c }));
    b.position.set(0.45 + idx * 0.28, 1.44, 0.3);
    dgG.add(b);
  });
  [[-1.55, -0.7], [1.55, -0.7], [-1.55, 0.7], [1.55, 0.7]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 6), MAP_MATS.steel);
    p.position.set(px, 1.4, pz);
    dgG.add(p);
  });
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 2.2), new THREE.MeshLambertMaterial({ color: 0xff5400 }));
  canopy.position.set(0, 2.78, 0); canopy.castShadow = true; dgG.add(canopy);
  const dgSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 0.82),
    new THREE.MeshBasicMaterial({ map: signTex('DOGOS EL CHINO', 'TOCINO • GUACAMOLE • $45', '#ff5400', '#fff', '#ffd166') })
  );
  dgSign.position.set(0, 3.25, 0.9); dgG.add(dgSign);
  const dgBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
  dgBulb.position.set(0, 2.55, 0); dgG.add(dgBulb);
  dgG.position.set(dgX, 0, dgZ);
  scene.add(dgG);
  addCollider(dgX, dgZ, 3.3, 1.6, 2.8);

  const dgTag = makeTag(dgG, 'Dogos Hermosillo', '🌭');
  dgTag.position.y = 3.9;
  registerInteractiveProp({
    name: 'Dogos El Chino (Hermosillo)',
    role: 'Carreta Legendaria • Salida 011',
    tag: dgTag,
    pos: new THREE.Vector3(dgX, 0, dgZ + 1.4),
    getDialogue: () => ({
      text: '¡Qué onda campeón! Salchicha envuelta en tocino, pan suavecito, tomate, cebolla asada, guacamole y salsa picosa de Hermosillo. ¿Cuántos te preparo?',
      choices: [
        {
          label: '🌭 Dogo Especial con Todo ($45 • 100% Vida + 35 Escudo)',
          action: () => {
            if (state.money >= 45) {
              state.money -= 45;
              state.hp = state.maxHp;
              state.shield = Math.min(100, state.shield + 35);
              audio.playMoney(); updateHUD();
              showToast('🌭 ¡Qué delicia de Dogo Sonorense! Vida 100% y +35 Escudo.', '#ff9f1c');
            } else showToast('❌ Te faltan $45.', '#ef476f');
          }
        },
        {
          label: '🔥 Dogo Picante Extremo ($75 • Turbo 30s + 60 Escudo)',
          action: () => {
            if (state.money >= 75) {
              state.money -= 75;
              state.hp = state.maxHp;
              state.shield = Math.min(100, state.shield + 60);
              player.energyDrinkTimer = 30;
              audio.playFanfare(); updateHUD();
              showToast('🔥🌭 ¡PICÓ SABROSO! Velocidad x1.5 durante 30s y +60 Escudo.', '#ff5400');
            } else showToast('❌ Te faltan $75.', '#ef476f');
          }
        },
        { label: 'Ahorita paso', close: true }
      ]
    })
  });

  // Puesto de Revistas y Cómics de Banqueta (x=54, z=101.8)
  const nwG = new THREE.Group();
  const nwBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 1.4), MAP_MATS.darkWood);
  nwBase.position.y = 0.9; nwBase.castShadow = true; nwG.add(nwBase);
  const nwRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.8), MAP_MATS.guinda);
  nwRoof.position.set(0, 2.25, 0); nwRoof.rotation.x = 0.12; nwG.add(nwRoof);
  [[-1.3, 0.6], [1.3, 0.6], [-1.3, -0.6], [1.3, -0.6]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), MAP_MATS.steel);
    p.position.set(px, 1.1, pz);
    nwG.add(p);
  });
  const nwSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.56),
    new THREE.MeshBasicMaterial({ map: signTex('REVISTAS Y CÓMICS 011', '', '#1d3557', '#ffd166') })
  );
  nwSign.position.set(0, 2.48, 0.86);
  nwG.add(nwSign);
  nwG.position.set(54, 0, 101.8);
  scene.add(nwG);
  addCollider(54, 101.8, 2.9, 1.5, 2.2);
  addInteriorEgg('egg_comics', 'Edición #1 de Leyendas 011', 'Puesto de Banqueta', 56.4, 0.16, 101.8, 0x9b5de5, '¡Un cómic coleccionable dibujado por alumnos de 6to con todas las batallas del plantel!', 105);
}

// ==================== 8. CERRO DE LA CAMPANA, SAGUAROS, HALCONES Y ÁREAS VERDES ====================
function buildSonoraNatureAndGardens() {
  const mtnMat = new THREE.MeshLambertMaterial({ color: 0xa68a6d });
  const mtnDark = new THREE.MeshLambertMaterial({ color: 0x8a6d52 });
  [
    [-195, -215, 72, 46, false],
    [-40, -245, 96, 62, true],   // Cerro de la Campana con antena parpadeante
    [115, -215, 76, 48, false],
    [225, -130, 68, 38, false],
    [-220, 52, 66, 36, false],
    [195, 155, 74, 42, false]
  ].forEach(([x, z, r, h, hasAnt], idx) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), idx % 2 ? mtnDark : mtnMat);
    m.position.set(x, h / 2 - 2, z);
    scene.add(m);
    if (hasAnt) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.1, 22, 6), MAP_MATS.steel);
      mast.position.set(x, h + 8, z);
      scene.add(mast);
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(1.6, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xff003c, transparent: true, opacity: 0.9 })
      );
      beacon.position.set(x, h + 19, z);
      scene.add(beacon);
      neonMeshes.push(beacon.material);
    }
  });

  // 20 Saguaros y rocas desérticas rodeando el perímetro de Hermosillo
  const rockM = new THREE.MeshLambertMaterial({ color: 0x8c735b });
  [
    [-132, -88, 1.4], [-138, -32, 1.2], [-135, 35, 1.5], [-132, 88, 1.1],
    [122, -92, 1.4], [128, -42, 1.2], [126, 22, 1.5], [124, 78, 1.3],
    [-75, -126, 1.4], [-22, -132, 1.3], [36, -128, 1.5], [88, -125, 1.2],
    [-130, 148, 1.3], [122, 145, 1.4], [-92, 158, 1.1], [95, 156, 1.2],
    [-142, -142, 1.5], [136, -140, 1.3], [-144, 185, 1.2], [138, 182, 1.4]
  ].forEach(([sx, sz, sc], idx) => {
    addSonoraSaguaro(sx, sz, sc);
    if (idx % 2 === 0) {
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 * sc, 0), rockM);
      boulder.position.set(sx + 2.4, 0.8 * sc, sz + 1.8);
      scene.add(boulder);
    }
  });

  // Halcones planeando en círculos sobre el campus
  const birdM = new THREE.MeshLambertMaterial({ color: 0x2b2d42 });
  for (let i = 0; i < 6; i++) {
    const bg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.95), birdM);
    const wL = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.42), birdM);
    wL.position.set(-0.7, 0, 0);
    const wR = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.42), birdM);
    wR.position.set(0.7, 0, 0);
    bg.add(body, wL, wR);
    scene.add(bg);
    skyHawks.push({ group: bg, wL, wR, radius: 28 + i * 9, height: 24 + (i % 3) * 6, spd: 0.28 + i * 0.04, phase: i * 1.1 });
  }

  // Farolas escolares y urbanas
  [
    [-18, 64], [18, 64], [-20, 16], [22, 16], [-34, 26], [6, -18], [26, -48], [-26, -48],
    [18, 103], [-62, 84], [62, 84], [-36, 122], [16, 122], [52, 122], [-76, -24], [82, 122],
    [-46, 103], [46, 103]
  ].forEach(([x, z]) => addLamp(x, z));

  // 11 Áreas verdes ampliadas por todo el campus
  addGreenArea(-68, 86, 48, 16, true, true);
  addGreenArea(68, 86, 48, 16, true, true);
  addGreenArea(6, -24, 36, 22, true, true);
  addGreenArea(-24, 4, 12, 26, true);
  addGreenArea(26, 8, 12, 24, true);
  addGreenArea(62, -38, 36, 15, true, true);
  addGreenArea(-86, 24, 14, 44, true, true);
  addGreenArea(-40, -64, 18, 16, true);
  addGreenArea(84, -4, 14, 46, true);
  addGreenArea(-54, 102, 42, 3.8, true);
  addGreenArea(64, 102, 44, 3.8, true);

  // Mesas de Picnic, Bebederos y 4 Máquinas Expendedoras Interactivas
  [[-60, 86], [60, 86], [14, -28], [-24, 10], [26, 14], [68, -36], [-64, 86], [64, 86]].forEach(([px, pz], idx) => {
    addPicnicTable(px, pz, (idx % 2) * Math.PI / 2);
  });
  addWaterFountain(-15, 68, 0);
  addWaterFountain(15, 68, 0);
  addWaterFountain(-32, 36, Math.PI / 2);
  addWaterFountain(44, 22, -Math.PI / 2);

  addVendingMachine(-29, 0, 68, 0, 0xe63946, 'Coca-Cola Fría');
  addVendingMachine(29, 0, 68, 0, 0x0077b6, 'Powerade Helado');
  addVendingMachine(-32.5, 0, -29, Math.PI / 2, 0xff9f1c, 'Sabritas & Snacks');
  addVendingMachine(44.5, 0, -6, -Math.PI / 2, 0x2b9348, 'Electrolit Sonora');

  // Fuente Ornamental Animada en el Jardín Central
  const fntG = new THREE.Group();
  const fRim = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.30, 10, 24), MAP_MATS.stone);
  fRim.rotation.x = Math.PI / 2; fRim.position.y = 0.44; fntG.add(fRim);
  const fWater = new THREE.Mesh(new THREE.CircleGeometry(2.18, 22), new THREE.MeshLambertMaterial({ color: 0x4cc9f0 }));
  fWater.rotation.x = -Math.PI / 2; fWater.position.y = 0.48; fntG.add(fWater);
  const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 1.35, 10), MAP_MATS.stone);
  fCol.position.y = 0.72; fntG.add(fCol);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xade8f4 });
  for (let i = 0; i < 10; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), dropMat);
    fntG.add(drop);
    fountainDrops.push(drop);
  }
  fntG.position.set(-2, 0.14, -24);
  scene.add(fntG);
  addCollider(-2, -24, 4.4, 4.4, 1.2);

  // Huerto Escolar con camas de cultivo y pérgola de sombra
  for (let hx = 50; hx <= 72; hx += 7) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 2.2), MAP_MATS.darkWood);
    bed.position.set(hx, 0.34, -38); scene.add(bed);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.48, 1.8), new THREE.MeshLambertMaterial({ color: 0x4a2c18 }));
    soil.position.set(hx, 0.35, -38); scene.add(soil);
    for (let px = -1.2; px <= 1.2; px += 0.8) {
      const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.52, 6), MAP_MATS.bushLight);
      sprout.position.set(hx + px, 0.76, -38);
      scene.add(sprout);
    }
  }
}

// ==================== 9. ENTRADA MONUMENTAL, CASETA, PASILLOS GUINDAS Y GRAN DOMO ====================
function buildCoreCampusArchitecture() {
  function wall(x, z, w, d) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.8, d), MAP_MATS.stucco);
    m.position.set(x, 1.4, z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.32, d + 0.14), MAP_MATS.guinda);
    cap.position.set(x, 2.88, z); scene.add(cap);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, 0.08), MAP_MATS.darkSteel);
    rail.position.set(x, 3.3, z); scene.add(rail);
    addCollider(x, z, w, d, 3.6);
  }
  wall(0, -104, 196, 0.8);
  wall(98, -2, 0.8, 204);
  wall(-98, -2, 0.8, 204);
  wall(-56, 100, 84, 0.8);
  wall(56, 100, 84, 0.8);

  // Arco Monumental de Entrada
  [-13.5, 13.5].forEach(px => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6.4, 2.6), MAP_MATS.guinda);
    p.position.set(px, 3.2, 100); p.castShadow = true; scene.add(p);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 2.8), MAP_MATS.gold);
    goldBand.position.set(px, 5.5, 100); scene.add(goldBand);
    addCollider(px, 100, 2.6, 2.6, 6.4);
  });
  const arch = new THREE.Mesh(new THREE.BoxGeometry(30, 2.3, 2.8), MAP_MATS.stucco);
  arch.position.set(0, 6.3, 100); arch.castShadow = true; scene.add(arch);
  const archS = new THREE.Mesh(
    new THREE.PlaneGeometry(23, 1.9),
    new THREE.MeshBasicMaterial({ map: signTex('CBTIS 011 - HERMOSILLO', 'CALLE ALFREDO EGUIARTE • DGETI SONORA') })
  );
  archS.position.set(0, 6.3, 101.44); scene.add(archS);
  const archSB = archS.clone();
  archSB.rotation.y = Math.PI;
  archSB.position.z = 98.56;
  scene.add(archSB);

  // 1. Caseta de Vigilancia (Don Chema)
  buildInteriorBuilding({
    x: -16.5, z: 94, w: 5.2, d: 5.0, h: 3.5, doorSide: 'E', doorW: 2.3,
    wallMat: MAP_MATS.stucco, roofMat: MAP_MATS.guinda, floorMat: MAP_MATS.tile, mapCol: '#1d3557',
    title: 'CASETA VIGILANCIA', sub: 'DON CHEMA • PÁSALE CHILL', signBg: '#1d3557', withAC: true,
    populate: (cx, cz) => {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.82, 2.6), MAP_MATS.wood);
      desk.position.set(cx - 1.35, 0.56, cz); scene.add(desk);
      [-0.6, 0.45].forEach((oz, i) => {
        const mon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.82), new THREE.MeshBasicMaterial({ color: i ? 0x4cc9f0 : 0x06d6a0 }));
        mon.position.set(cx - 1.35, 1.25, cz + oz); scene.add(mon);
      });
      const radio = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.42), MAP_MATS.darkSteel);
      radio.position.set(cx - 1.1, 1.1, cz - 1.0); scene.add(radio);
      addInteriorEgg('egg_chema', 'Gorra Dorada de Don Chema', 'Caseta de Vigilancia', cx - 0.1, 0.16, cz - 1.4, 0x06d6a0, 'La legendaria gorra del guardia más chill de Hermosillo. ¡Acceso VIP al plantel!', 95);
    }
  });

  // Estacionamiento de Maestros (Sureste) con 4 autos y bicicletero
  mapFeatures.push({ x: 68, z: 66, w: 36, d: 19, color: '#3b4252' });
  const parkLot = new THREE.Mesh(new THREE.PlaneGeometry(36, 19), MAP_MATS.asphalt);
  parkLot.rotation.x = -Math.PI / 2;
  parkLot.position.set(68, 0.04, 66);
  scene.add(parkLot);

  [55, 63, 71, 79].forEach((cx, idx) => {
    const pCar = new THREE.Group();
    const cb = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.85, 4.2),
      new THREE.MeshStandardMaterial({ color: [0x457b9d, 0xf1faee, 0x2a9d8f, 0x8d5b3e][idx], metalness: 0.4, roughness: 0.4 })
    );
    cb.position.y = 0.55; cb.castShadow = true; pCar.add(cb);
    const cc = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 2.05), new THREE.MeshLambertMaterial({ color: 0x2b2d42 }));
    cc.position.set(0, 1.2, -0.15); pCar.add(cc);
    pCar.position.set(cx, 0, 66);
    scene.add(pCar);
    addCollider(cx, 66, 2.2, 4.3, 1.6);
  });
  addBicycleRack(47, 74, Math.PI / 2);

  // Pasillos Guindas + Operación Mochila + Lockers
  const hallZ = 72;
  mapFeatures.push({ x: 0, z: hallZ, w: 102, d: 10, color: '#7b1e32' });
  const hRoof = new THREE.Mesh(new THREE.BoxGeometry(102, 0.5, 9.2), MAP_MATS.stucco);
  hRoof.position.set(0, 4.5, hallZ); hRoof.castShadow = true; scene.add(hRoof);
  const hTrim = new THREE.Mesh(new THREE.BoxGeometry(102.6, 0.48, 9.6), MAP_MATS.guinda);
  hTrim.position.set(0, 4.78, hallZ); scene.add(hTrim);
  for (let cx = -46; cx <= 46; cx += 8) {
    if (Math.abs(cx) < 6) continue;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.5, 0.68), MAP_MATS.guinda);
    col.position.set(cx, 2.25, hallZ - 4); col.castShadow = true; scene.add(col);
    const baseCol = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.9), MAP_MATS.stone);
    baseCol.position.set(cx, 0.17, hallZ - 4); scene.add(baseCol);
    addCollider(cx, hallZ - 4, 0.72, 0.72, 4.5);
  }
  const yStep = new THREE.Mesh(new THREE.BoxGeometry(78, 0.24, 1.3), MAP_MATS.yellow);
  yStep.position.set(0, 0.12, hallZ - 4.8); scene.add(yStep);
  addWalkable(-39, 39, hallZ - 5.5, hallZ - 4.1, () => 0.24);
  const bRamp = new THREE.Mesh(new THREE.BoxGeometry(78, 0.08, 0.9), MAP_MATS.blue);
  bRamp.position.set(0, 0.05, hallZ - 6.1); scene.add(bRamp);

  // Arco Detector de Operación Mochila
  const bpArch = new THREE.Group();
  [-1.8, 1.8].forEach(ox => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.2, 0.52), MAP_MATS.steel);
    post.position.set(ox, 1.6, 0);
    bpArch.add(post);
  });
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.56, 0.62), MAP_MATS.guinda);
  topBar.position.set(0, 3.3, 0); bpArch.add(topBar);
  const bpSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.7, 0.78),
    new THREE.MeshBasicMaterial({ map: signTex('OPERACIÓN MOCHILA', 'FILTRO PREVENTIVO (E)', '#1d3557') })
  );
  bpSign.position.set(0, 3.98, 0); bpArch.add(bpSign);
  bpArch.position.copy(backpackArchPos);
  scene.add(bpArch);

  const mLocker = new THREE.MeshLambertMaterial({ color: 0x457b9d });
  for (let lx = -38; lx <= 38; lx += 12) {
    if (Math.abs(lx) < 10) continue;
    const lk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.05, 0.72), mLocker);
    lk.position.set(lx, 1.02, hallZ + 3.6); lk.castShadow = true; scene.add(lk);
    addCollider(lx, hallZ + 3.6, 2.8, 0.75, 2.05);
  }

  // Bancas y botes de basura del patio central
  [[-14, 34], [18, 34], [-14, -4], [18, -4], [24, 52]].forEach(([bx, bz]) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.55, 0.9), MAP_MATS.wood);
    bench.position.set(bx, 0.45, bz); bench.castShadow = true; scene.add(bench);
    addCollider(bx, bz, 2.9, 0.9, 0.9);
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.85, 8), MAP_MATS.bush);
    bin.position.set(bx + 2.0, 0.42, bz); bin.castShadow = true; scene.add(bin);
  });

  // GRAN DOMO CENTRAL CON ARMADURAS METÁLICAS (TRUSSES), ESTRADO Y BANDERA
  const dX = 2, dZ = 14;
  mapFeatures.push({ x: dX, z: dZ, w: 38, d: 30, color: '#e9ecef' });
  [-17, -5.6, 5.6, 17].forEach(ox => {
    [-13, 13].forEach(oz => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 8.8, 0.62), MAP_MATS.steel);
      col.position.set(dX + ox, 4.4, dZ + oz); col.castShadow = true; scene.add(col);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.55, 1.05), MAP_MATS.guinda);
      foot.position.set(dX + ox, 0.28, dZ + oz); scene.add(foot);
      addCollider(dX + ox, dZ + oz, 0.8, 0.8, 8.8);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.45, 26), MAP_MATS.darkSteel);
    beam.position.set(dX + ox, 8.2, dZ);
    scene.add(beam);
  });
  [[-10, 8], [10, 8], [-10, 20], [10, 20]].forEach(([rx, rz]) => {
    const refMat = new THREE.MeshBasicMaterial({ color: 0xffe8a3 });
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.65), refMat);
    lamp.position.set(dX + rx, 8.0, rz);
    scene.add(lamp);
    lampBulbs.push(refMat);
  });
  const dRoofL = new THREE.Mesh(new THREE.BoxGeometry(38.4, 0.32, 15.8), MAP_MATS.corr);
  dRoofL.position.set(dX, 9.3, dZ - 7.3); dRoofL.rotation.x = 0.13; dRoofL.castShadow = true; scene.add(dRoofL);
  const dRoofR = new THREE.Mesh(new THREE.BoxGeometry(38.4, 0.32, 15.8), MAP_MATS.corr);
  dRoofR.position.set(dX, 9.3, dZ + 7.3); dRoofR.rotation.x = -0.13; dRoofR.castShadow = true; scene.add(dRoofR);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(38.6, 0.38, 0.9), MAP_MATS.guinda);
  ridge.position.set(dX, 10.35, dZ);
  scene.add(ridge);

  // Estrado de Piedra con Podio de Micrófono y Asta Bandera
  const stX = dX, stZ = dZ + 18;
  const stStone = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.78, 6.6), MAP_MATS.stone);
  stStone.position.set(stX, 0.39, stZ); stStone.castShadow = true; stStone.receiveShadow = true; scene.add(stStone);
  const stRim = new THREE.Mesh(new THREE.BoxGeometry(25.8, 0.16, 7.0), MAP_MATS.guinda);
  stRim.position.set(stX, 0.80, stZ); scene.add(stRim);
  addWalkable(stX - 12.9, stX + 12.9, stZ - 3.5, stZ + 3.5, () => 0.88);
  const stSteps = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, 1.5), MAP_MATS.yellow);
  stSteps.position.set(stX, 0.2, stZ - 4.0); scene.add(stSteps);
  addWalkable(stX - 2.9, stX + 2.9, stZ - 4.9, stZ - 3.2, () => 0.44);

  const podium = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, 0.65), MAP_MATS.darkWood);
  podium.position.set(stX, 1.48, stZ - 1.6); scene.add(podium);
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), MAP_MATS.steel);
  mic.position.set(stX, 2.25, stZ - 1.6); scene.add(mic);

  const pX = dX + 19, pZ = dZ + 22;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 15.5, 10), MAP_MATS.stucco);
  pole.position.set(pX, 7.75, pZ); scene.add(pole); addCollider(pX, pZ, 0.5, 0.5, 15.5);
  flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 2.2, 12, 4),
    new THREE.MeshLambertMaterial({ map: texFlag, side: THREE.DoubleSide })
  );
  flagMesh.position.set(pX + 1.8, 13.8, pZ);
  scene.add(flagMesh);

  // Tótem Escudo Institucional CBTIS 011 al poniente del Domo (-16, 28)
  const totM = new THREE.Group();
  const tPed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 1.4), MAP_MATS.stone);
  tPed.position.y = 0.32; totM.add(tPed);
  const tCol = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.2, 0.7), MAP_MATS.guinda);
  tCol.position.y = 2.2; tCol.castShadow = true; totM.add(tCol);
  const tPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 2.6),
    new THREE.MeshBasicMaterial({ map: signTex('CBTIS 011', 'ORGULLO SONORA', '#7b1e32', '#ffd166', '#ffd166') })
  );
  tPlaque.position.set(0, 2.2, 0.37); totM.add(tPlaque);
  totM.position.set(-16, 0, 28);
  scene.add(totM);
  addCollider(-16, 28, 2.4, 1.4, 3.8);
}
// === FIN DE PARTE 2 DE 6 DE JS/MAPA.JS — PEGA LA PARTE 3 JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAPA.JS (EDICIÓN UNIFICADA v8)
// PARTE 3 DE 6: EDIFICIO DE 2 PISOS + AZOTEA, AULA 101, LAB 102, CAFETERÍA,
//               CANCHAS DE BÁSQUETBOL, VOLEIBOL 2v2, SKATEPARK 011, FUT 7 Y KAIJU
// =================================================================================================

// ==================== 10. EDIFICIO 2 PISOS, AULA 101, LAB 102 Y CAFETERÍA ====================
function buildAcademicAndCafeBlock() {
  // EDIFICIO DE 2 PISOS (MURAL AMARILLO + PANELES SOLARES EN AZOTEA)
  const b2X = 38;
  const b2Z = 34;
  const b2W = 24;
  const b2D = 11;
  const b2H = 8.4;
  mapFeatures.push({ x: b2X, z: b2Z, w: b2W, d: b2D, color: '#f4c430' });

  const b2Floor = new THREE.Mesh(new THREE.BoxGeometry(b2W - 0.2, 0.16, 8.2), MAP_MATS.tile);
  b2Floor.position.set(b2X, 0.08, b2Z + 1.3);
  b2Floor.receiveShadow = true;
  scene.add(b2Floor);
  addWalkable(b2X - b2W / 2, b2X + b2W / 2, b2Z - 2.8, b2Z + 5.4, () => 0.16);

  const pbH = 4.15;
  const pbS = new THREE.Mesh(new THREE.BoxGeometry(b2W, pbH, 0.36), MAP_MATS.facade);
  pbS.position.set(b2X, pbH / 2, b2Z + 5.4);
  scene.add(pbS);
  addCollider(b2X, b2Z + 5.4, b2W, 0.4, pbH);

  const pbW = new THREE.Mesh(new THREE.BoxGeometry(0.36, pbH, 8.4), MAP_MATS.stucco);
  pbW.position.set(b2X - b2W / 2, pbH / 2, b2Z + 1.3);
  scene.add(pbW);
  addCollider(b2X - b2W / 2, b2Z + 1.3, 0.4, 8.4, pbH);

  const pbE = new THREE.Mesh(new THREE.BoxGeometry(0.36, pbH, 8.4), MAP_MATS.stucco);
  pbE.position.set(b2X + b2W / 2, pbH / 2, b2Z + 1.3);
  scene.add(pbE);
  addCollider(b2X + b2W / 2, b2Z + 1.3, 0.4, 8.4, pbH);

  const pbNL = new THREE.Mesh(new THREE.BoxGeometry(10.0, pbH, 0.36), MAP_MATS.facade);
  pbNL.position.set(b2X - 7.0, pbH / 2, b2Z - 2.8);
  scene.add(pbNL);
  addCollider(b2X - 7.0, b2Z - 2.8, 10.0, 0.4, pbH);

  const pbNR = new THREE.Mesh(new THREE.BoxGeometry(10.0, pbH, 0.36), MAP_MATS.facade);
  pbNR.position.set(b2X + 7.0, pbH / 2, b2Z - 2.8);
  scene.add(pbNR);
  addCollider(b2X + 7.0, b2Z - 2.8, 10.0, 0.4, pbH);

  const pbSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 1.05),
    new THREE.MeshBasicMaterial({ map: signTex('SALA DE TROFEOS Y PC', 'PLANTA BAJA • ENTRA', '#7b1e32') })
  );
  pbSign.position.set(b2X, 3.45, b2Z - 3.05);
  pbSign.rotation.y = Math.PI;
  scene.add(pbSign);

  for (let px = -8; px <= 8; px += 4) {
    if (Math.abs(px) < 2) continue;
    const dsk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.78, 1.0), MAP_MATS.wood);
    dsk.position.set(b2X + px, 0.55, b2Z + 3.6);
    scene.add(dsk);
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.1), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
    scr.position.set(b2X + px, 1.25, b2Z + 3.8);
    scene.add(scr);
  }
  addInteriorEgg(
    'egg_edif2', 'Trofeo Dorado del 011', 'Edificio 2 Pisos (Planta Baja)',
    b2X, 0.16, b2Z + 3.5, 0xffd166,
    '¡La copa invicta de campeonatos escolares escondida en la galería del Mural Amarillo!', 125
  );

  // Segundo piso y azotea caminable
  const b2Upper = new THREE.Mesh(new THREE.BoxGeometry(b2W, b2H - pbH, b2D - 2.6), MAP_MATS.facade);
  b2Upper.position.set(b2X, pbH + (b2H - pbH) / 2, b2Z + 1.3);
  b2Upper.castShadow = true;
  b2Upper.receiveShadow = true;
  scene.add(b2Upper);
  addCollider(b2X, b2Z + 1.3, b2W, b2D - 2.6, b2H, pbH);
  addMiniSplit(b2X + b2W / 2 + 0.35, 6.2, b2Z + 1.3, Math.PI / 2);

  const b2Roof = new THREE.Mesh(new THREE.BoxGeometry(b2W + 1.4, 0.45, b2D + 1.4), MAP_MATS.roofRed);
  b2Roof.position.set(b2X, b2H + 0.2, b2Z);
  b2Roof.castShadow = true;
  b2Roof.receiveShadow = true;
  scene.add(b2Roof);
  addWalkable(b2X - b2W / 2 - 0.7, b2X + b2W / 2 + 0.7, b2Z - b2D / 2 - 0.7, b2Z + b2D / 2 + 0.7, () => b2H + 0.44);

  // Paneles solares fotovoltaicos 3D en la azotea
  const solarMat = new THREE.MeshStandardMaterial({ color: 0x0b2545, metalness: 0.7, roughness: 0.2 });
  [-9, -5.5, 8.5].forEach(sx => {
    const pan = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 3.6), solarMat);
    pan.position.set(b2X + sx, b2H + 1.05, b2Z + 2.8);
    pan.rotation.x = 0.28;
    scene.add(pan);
  });

  // Balcón / corredor del 2do piso con barandal
  const f2Slab = new THREE.Mesh(new THREE.BoxGeometry(b2W, 0.35, 3.0), MAP_MATS.concrete);
  f2Slab.position.set(b2X, 4.15, b2Z - 4.0);
  f2Slab.castShadow = true;
  scene.add(f2Slab);
  addWalkable(b2X - b2W / 2, b2X + b2W / 2, b2Z - 5.5, b2Z - 2.5, () => 4.34);

  for (let cx = -11; cx <= 11; cx += 5.5) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, b2H, 0.45), MAP_MATS.guinda);
    col.position.set(b2X + cx, b2H / 2, b2Z - 5.2);
    scene.add(col);
    addCollider(b2X + cx, b2Z - 5.2, 0.5, 0.5, 4.0);
  }
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(b2W, 0.14, 0.12), MAP_MATS.steel);
  rail2.position.set(b2X, 5.25, b2Z - 5.4);
  scene.add(rail2);
  addCollider(b2X, b2Z - 5.45, b2W, 0.2, 5.6, 4.2);

  // Mural CBTIS 011 y Portal Dimensional
  const mural = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 6.2), new THREE.MeshLambertMaterial({ map: texMural }));
  mural.position.set(b2X - b2W / 2 - 0.18, 4.4, b2Z + 1.3);
  mural.rotation.y = -Math.PI / 2;
  scene.add(mural);

  portalRing = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.18, 12, 24), new THREE.MeshBasicMaterial({ color: 0x9b5de5 }));
  portalRing.position.set(b2X + b2W / 2 + 1.2, 1.8, b2Z + 1.3);
  portalRing.rotation.y = Math.PI / 2;
  scene.add(portalRing);

  // Escaleras laterales al 2do piso + JumpPad a la azotea
  const stSX = b2X - b2W / 2 - 2.0;
  const stSZ0 = b2Z - 14.0;
  const stSZ1 = b2Z - 4.2;
  for (let i = 0; i < 16; i++) {
    const t = (i + 0.5) / 16;
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 0.75), i % 2 === 0 ? MAP_MATS.concrete : MAP_MATS.yellow);
    step.position.set(stSX, t * 4.3, stSZ0 + t * (stSZ1 - stSZ0));
    step.castShadow = true;
    step.receiveShadow = true;
    scene.add(step);
  }
  const land2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 3.0), MAP_MATS.concrete);
  land2.position.set(stSX + 0.3, 4.15, b2Z - 4.0);
  scene.add(land2);
  addWalkable(stSX - 1.5, stSX + 1.8, b2Z - 5.5, b2Z - 2.5, () => 4.34);
  addWalkable(stSX - 1.4, stSX + 1.4, stSZ0 - 0.5, stSZ1 + 0.5, (x, z) => Math.max(0, Math.min(1, (z - stSZ0) / (stSZ1 - stSZ0))) * 4.34);
  addJumpPad(b2X + 9.5, 4.34, b2Z - 4.0, 13.8);

  // Sillón Reclinable Místico y Núcleo Cósmico en azotea
  throneGroup = new THREE.Group();
  const mRec = new THREE.MeshLambertMaterial({ color: 0x7b4b2a });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.65, 1.5), mRec);
  seat.position.y = 0.45;
  throneGroup.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.35, 0.45), mRec);
  back.position.set(0, 1.25, -0.58);
  throneGroup.add(back);
  throneGroup.position.set(b2X - 5, b2H + 0.45, b2Z);
  scene.add(throneGroup);

  cosmicCore = new THREE.Group();
  const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 1), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
  const coreHalo = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  cosmicCore.add(coreOrb, coreHalo);
  cosmicCore.position.set(b2X + 4, b2H + 1.8, b2Z);
  scene.add(cosmicCore);

  // AULA 101 Y LAB 102 CON PROYECTOR, CAMPANA DE GASES Y REGADERA DE EMERGENCIA
  function buildRoom(rx, rz, title, sub, isLab) {
    buildInteriorBuilding({
      x: rx, z: rz, w: 13, d: 11, h: 4.6, doorSide: 'E', doorW: 3.6,
      wallMat: MAP_MATS.facade, roofMat: MAP_MATS.stucco, floorMat: MAP_MATS.tile,
      mapCol: isLab ? '#4895ef' : '#4cc9f0', title, sub: 'ENTRA AQUÍ',
      populate: (cx, cz) => {
        const wb = new THREE.Mesh(
          new THREE.PlaneGeometry(6.6, 1.9),
          new THREE.MeshBasicMaterial({ map: signTex(title, sub, '#ffffff', '#1d3557', '#495057') })
        );
        wb.position.set(cx, 2.35, cz - 5.2);
        scene.add(wb);

        const projRod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), MAP_MATS.darkSteel);
        projRod.position.set(cx, 4.1, cz - 1.0);
        scene.add(projRod);
        const projBox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.55), MAP_MATS.stucco);
        projBox.position.set(cx, 3.65, cz - 1.0);
        scene.add(projBox);

        const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.65, 8), new THREE.MeshLambertMaterial({ color: 0xd62828 }));
        ext.position.set(cx + 6.0, 1.3, cz + 2.6);
        scene.add(ext);
        const clk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        clk.rotation.x = Math.PI / 2;
        clk.position.set(cx + 4.4, 3.15, cz - 5.2);
        scene.add(clk);

        const mDesk = new THREE.MeshLambertMaterial({ color: isLab ? 0x2b3038 : 0x2a9d8f });
        const flaskCols = [0x4cc9f0, 0x06d6a0, 0xff4d8d, 0xffd166];
        let fi = 0;
        for (let dx = -3.6; dx <= 3.6; dx += 3.6) {
          for (let dz = -1.8; dz <= 2.4; dz += 2.1) {
            const desk = new THREE.Mesh(new THREE.BoxGeometry(isLab ? 2.5 : 1.35, 0.78, 0.85), mDesk);
            desk.position.set(cx + dx, 0.55, cz + dz);
            desk.castShadow = true;
            scene.add(desk);
            if (isLab) {
              const flask = new THREE.Mesh(
                new THREE.ConeGeometry(0.14, 0.38, 6),
                new THREE.MeshBasicMaterial({ color: flaskCols[fi++ % flaskCols.length] })
              );
              flask.position.set(cx + dx + 0.5, 1.14, cz + dz);
              scene.add(flask);
            } else {
              const book = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.32), new THREE.MeshLambertMaterial({ color: 0xffd166 }));
              book.position.set(cx + dx, 0.98, cz + dz);
              scene.add(book);
            }
          }
        }
        if (isLab) {
          const pTable = new THREE.Mesh(
            new THREE.PlaneGeometry(4.0, 1.7),
            new THREE.MeshBasicMaterial({ map: signTex('TABLA PERIÓDICA', 'H • He • Li • Be • B • C • N • O • Γ', '#1d3557') })
          );
          pTable.position.set(cx - 6.2, 2.35, cz);
          pTable.rotation.y = Math.PI / 2;
          scene.add(pTable);
          const hood = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.4, 2.2), MAP_MATS.steel);
          hood.position.set(cx - 5.4, 1.35, cz + 3.4);
          scene.add(hood);
          const shower = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), MAP_MATS.yellow);
          shower.position.set(cx + 5.2, 1.5, cz - 4.2);
          scene.add(shower);
          addInteriorEgg(
            'egg_lab102', 'Matraz de Poción Guinda', 'Laboratorio 102',
            cx - 4.6, 0.16, cz - 3.6, 0xff4d8d,
            'Fórmula secreta que evita que repruebes Química aunque explote la caldera.', 115
          );
        } else {
          addInteriorEgg(
            'egg_aula101', 'Acordeón de Cálculo', 'Aula 101',
            cx - 4.6, 0.16, cz - 3.6, 0x4cc9f0,
            'El legendario acordeón con todas las integrales resueltas escondido detrás del pizarrón.', 105
          );
        }
      }
    });
  }
  buildRoom(-40, -22, 'AULA 101', 'CÁLCULO Y FÍSICA • CBTIS 011', false);
  buildRoom(-40, -38, 'LAB 102', 'QUÍMICA Y CALDERAS (¡CUIDADO!)', true);

  // GRAN CAFETERÍA ESCOLAR ("LA COOP DEL 011")
  buildInteriorBuilding({
    x: -22, z: 47, w: 15.5, d: 8.8, h: 4.4, doorSide: 'N', doorW: 4.4,
    wallMat: MAP_MATS.stucco, roofMat: MAP_MATS.corr, floorMat: MAP_MATS.cafeTile, mapCol: '#f77f00',
    title: 'CAFETERÍA CBTIS 011', sub: 'TORTAS • BURRITOS • CAFÉ • TIENDA (B)', signBg: '#e85d04',
    populate: (cx, cz) => {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(11.0, 1.05, 1.35), MAP_MATS.darkWood);
      counter.position.set(cx, 0.68, cz + 2.5);
      scene.add(counter);
      const vitrine = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.68, 0.92), MAP_MATS.glass);
      vitrine.position.set(cx - 1.5, 1.52, cz + 2.5);
      scene.add(vitrine);
      const menuSign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.6, 1.55),
        new THREE.MeshBasicMaterial({ map: signTex('MENÚ DE LA COOP', 'BURRITOS $25 • TORTAS $35 • CHILAQUILES $40', '#7b1e32') })
      );
      menuSign.position.set(cx, 2.85, cz + 4.1);
      menuSign.rotation.y = Math.PI;
      scene.add(menuSign);

      [-5.8, 5.8].forEach(ox => {
        const fr = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.35, 1.05), new THREE.MeshLambertMaterial({ color: 0xe63946 }));
        fr.position.set(cx + ox, 1.32, cz + 3.4);
        scene.add(fr);
        const frDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.65), new THREE.MeshBasicMaterial({ color: 0x90e0ef }));
        frDoor.position.set(cx + ox, 1.48, cz + 2.85);
        frDoor.rotation.y = Math.PI;
        scene.add(frDoor);
      });

      [[-4.4, -1.2], [0.4, -1.2], [4.8, -1.2]].forEach(([mx, mz]) => {
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 1.25), MAP_MATS.wood);
        tbl.position.set(cx + mx, 0.85, cz + mz);
        scene.add(tbl);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 0.72, 8), MAP_MATS.steel);
        leg.position.set(cx + mx, 0.45, cz + mz);
        scene.add(leg);
        [-0.85, 0.85].forEach(sz => {
          const ch = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 0.36), new THREE.MeshLambertMaterial({ color: 0xf4a261 }));
          ch.position.set(cx + mx, 0.38, cz + mz + sz);
          scene.add(ch);
        });
      });

      const fanG = new THREE.Group();
      fanG.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 8), MAP_MATS.steel));
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 0.22), MAP_MATS.darkWood);
        blade.rotation.y = (b * Math.PI) / 2;
        fanG.add(blade);
      }
      fanG.position.set(cx, 3.98, cz);
      scene.add(fanG);
      ceilingFans.push(fanG);

      addInteriorEgg(
        'egg_cafe', 'Burrito de Machaca Cósmico', 'Cafetería CBTIS 011',
        cx + 4.9, 0.16, cz + 1.3, 0xff9f1c,
        'El legendario burrito recién hecho con salsa de la abuela que restaura energías.', 110
      );
    }
  });
}

// ==================== 11. CANCHAS, VOLEIBOL 2v2, SKATEPARK 011, FUT 7 Y KAIJU ====================
function buildSportsAndSkatepark() {
  // CANCHAS DE BÁSQUETBOL CON MARCADOR ELECTRÓNICO LED
  const mCourt = new THREE.MeshLambertMaterial({ map: texCourt });
  const cZ = 24;
  [-60, -42].forEach(cx => {
    mapFeatures.push({ x: cx, z: cZ, w: 14, d: 28, color: '#7b1e32' });
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(14, 28), mCourt);
    cm.rotation.x = -Math.PI / 2;
    cm.position.set(cx, 0.05, cZ);
    cm.receiveShadow = true;
    scene.add(cm);
    [-13.0, 13.0].forEach(oz => {
      const dir = oz > 0 ? -1 : 1;
      const g = new THREE.Group();
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.0, 0.38), MAP_MATS.guinda);
      mast.position.set(0, 2.0, -dir * 0.3);
      g.add(mast);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.05, 0.1), MAP_MATS.stucco);
      board.position.set(0, 3.42, dir * 0.9);
      g.add(board);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 18), new THREE.MeshLambertMaterial({ color: 0xff5400 }));
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 3.1, dir * 1.54);
      g.add(rim);
      g.position.set(cx, 0, cZ + oz);
      scene.add(g);
      addCollider(cx, cZ + oz, 0.8, 0.8, 4.0);
    });
  });

  // Marcador Electrónico Digital entre las 2 canchas
  const sbG = new THREE.Group();
  [-1.6, 1.6].forEach(ox => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.8, 8), MAP_MATS.darkSteel);
    p.position.set(ox, 2.4, 0);
    sbG.add(p);
  });
  const sbBox = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.9, 0.45), new THREE.MeshLambertMaterial({ color: 0x111118 }));
  sbBox.position.y = 4.4;
  sbG.add(sbBox);
  const sbScr = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 1.65),
    new THREE.MeshBasicMaterial({ map: signTex('CBTIS 011  98 - 84  VISITA', 'PERIODO 4 • HERMOSILLO EN VIVO', '#0a0a12', '#ff4d8d', '#ffd166') })
  );
  sbScr.position.set(0, 4.4, 0.24);
  sbG.add(sbScr);
  sbG.position.set(-51, 0, 8.5);
  scene.add(sbG);

  // Gradas Techadas Oeste
  const grX = -73;
  const grZ = 24;
  for (let i = 0; i < 3; i++) {
    const tier = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.45 + i * 0.45, 22), MAP_MATS.concrete);
    tier.position.set(grX - i * 1.15, (0.45 + i * 0.45) / 2, grZ);
    tier.castShadow = true;
    scene.add(tier);
    addWalkable(grX - i * 1.15 - 0.65, grX - i * 1.15 + 0.65, grZ - 11, grZ + 11, () => 0.45 + i * 0.45);
  }
  const grRoof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 23.5), MAP_MATS.corr);
  grRoof.position.set(grX - 1.2, 4.5, grZ);
  grRoof.rotation.z = 0.14;
  scene.add(grRoof);

  // CANCHA DE VOLEIBOL 2v2 (BUSH, TAVO, SHIMUUR Y MATEO)
  const vX = -51;
  const vZ = 52;
  mapFeatures.push({ x: vX, z: vZ, w: 18, d: 10, color: '#e76f51' });
  const vFloor = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), new THREE.MeshLambertMaterial({ map: texVolleyCourt }));
  vFloor.rotation.x = -Math.PI / 2;
  vFloor.position.set(vX, 0.055, vZ);
  vFloor.receiveShadow = true;
  scene.add(vFloor);
  [-5.1, 5.1].forEach(oz => {
    const vPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 8), MAP_MATS.steel);
    vPost.position.set(vX, 1.3, vZ + oz);
    scene.add(vPost);
  });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 1.05), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }));
  net.rotation.y = Math.PI / 2;
  net.position.set(vX, 1.9, vZ);
  scene.add(net);
  const netBand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 10.2), MAP_MATS.guinda);
  netBand.position.set(vX, 2.42, vZ);
  scene.add(netBand);

  const kidsCfg = [
    { name: 'Bush', side: -1, baseX: -55.5, baseZ: 49.5, poloColor: '#1d3557', hasHoodie: false, hairStyle: 'messy', skinColor: '#d9a482' },
    { name: 'Tavo (Compa de Bush)', side: -1, baseX: -55.5, baseZ: 54.5, poloColor: '#ffd166', hasHoodie: false, hairStyle: 'curly', skinColor: '#d49a74' },
    { name: 'Shimuur', side: 1, baseX: -46.5, baseZ: 49.5, isBully: true, hoodieColor: '#2b2320', hasHoodie: true, skinColor: '#c98f66' },
    { name: 'Mateo', side: 1, baseX: -46.5, baseZ: 54.5, poloColor: '#2a9d8f', hasHoodie: false, hairStyle: 'curly', skinColor: '#dfab87' }
  ];
  const floatLayer = document.getElementById('floating-layer');
  const vPlayers = kidsCfg.map(kc => {
    const pm = buildCharMesh(kc);
    const pos = new THREE.Vector3(kc.baseX, 0, kc.baseZ);
    pm.root.position.copy(pos);
    pm.root.rotation.y = kc.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(pm.root);
    const bEl = document.createElement('div');
    bEl.className = 'npc-bubble';
    bEl.style.display = 'none';
    if (floatLayer) floatLayer.appendChild(bEl);
    return { name: kc.name, side: kc.side, baseZ: kc.baseZ, pos, velY: 0, bumpTimer: 0, mesh: pm, bubbleEl: bEl, bubbleTimer: 0 };
  });
  const vBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshLambertMaterial({ color: 0xfff8ec }));
  vBall.position.set(vX, 2.2, vZ);
  scene.add(vBall);
  volleyState = { center: new THREE.Vector3(vX, 0, vZ), ball: vBall, players: vPlayers, fromIdx: 0, toIdx: 2, t: 0, dur: 1.15, arcH: 3.1 };

  // SKATEPARK 011 (ZONA OESTE: x=-76, z=-20)
  const skX = -76;
  const skZ = -20;
  mapFeatures.push({ x: skX, z: skZ, w: 26, d: 28, color: '#00f5d4' });
  const skFloor = new THREE.Mesh(new THREE.BoxGeometry(26, 0.14, 28), MAP_MATS.concrete);
  skFloor.position.set(skX, 0.07, skZ);
  skFloor.receiveShadow = true;
  scene.add(skFloor);
  addWalkable(skX - 13, skX + 13, skZ - 14, skZ + 14, () => 0.14);

  addSkateRamp(skX, skZ - 11.2, 16, 4.4, 2.4, 'N', 15.2);
  addSkateRamp(skX, skZ + 11.2, 16, 4.4, 2.4, 'S', 15.2);
  addSkateRamp(skX - 10.4, skZ, 4.2, 12, 2.2, 'W', 14.5);

  const funPlat = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.35, 6.5), MAP_MATS.skateRamp);
  funPlat.position.set(skX + 1, 0.68, skZ);
  funPlat.castShadow = true;
  scene.add(funPlat);
  addWalkable(skX - 2.25, skX + 4.25, skZ - 3.25, skZ + 3.25, () => 1.36);
  addSkateRamp(skX + 1, skZ - 5.2, 6.2, 3.8, 1.36, 'S', 12.2);
  addSkateRamp(skX + 1, skZ + 5.2, 6.2, 3.8, 1.36, 'N', 12.2);

  // Riel metálico de Grind brillante
  const railBar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 7.5, 8), MAP_MATS.gold);
  railBar.rotation.x = Math.PI / 2;
  railBar.position.set(skX + 7.5, 0.85, skZ);
  scene.add(railBar);
  [-3.4, 3.4].forEach(rz => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 6), MAP_MATS.darkSteel);
    leg.position.set(skX + 7.5, 0.42, skZ + rz);
    scene.add(leg);
  });

  // Muro de Grafiti Urbano
  const grafWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.2, 18), MAP_MATS.darkSteel);
  grafWall.position.set(skX - 13.2, 2.1, skZ);
  scene.add(grafWall);
  const grafArt = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 3.7), MAP_MATS.graffiti);
  grafArt.position.set(skX - 12.9, 2.1, skZ);
  grafArt.rotation.y = Math.PI / 2;
  scene.add(grafArt);
  addCollider(skX - 13.2, skZ, 0.6, 18, 4.2);

  addInteriorEgg(
    'egg_skate', 'Tabla Dorada Pro-011', 'Skatepark CBTIS 011',
    skX + 1, 1.36, skZ, 0x00f5d4,
    '¡La legendaria patineta cromada de los campeones de Hermosillo! Presiona K para sacar combos.', 135
  );

  // CANCHA DE FUT 7 CON TANDA DE PENALES (NOROESTE: x=-74, z=-88)
  const fX = -74;
  const fZ = -88;
  mapFeatures.push({ x: fX, z: fZ, w: 26, d: 18, color: '#2b9348' });
  const futField = new THREE.Mesh(new THREE.PlaneGeometry(26, 18), MAP_MATS.soccer);
  futField.rotation.x = -Math.PI / 2;
  futField.position.set(fX, 0.06, fZ);
  futField.receiveShadow = true;
  scene.add(futField);

  [-12.2, 12.2].forEach(ox => {
    const gg = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8), MAP_MATS.stucco);
    p1.position.set(0, 1.25, -2.2);
    const p2 = p1.clone();
    p2.position.z = 2.2;
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.5, 8), MAP_MATS.stucco);
    cross.rotation.x = Math.PI / 2;
    cross.position.set(0, 2.5, 0);
    const gNet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 4.4), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }));
    gNet.position.set(ox < 0 ? -0.55 : 0.55, 1.25, 0);
    gg.add(p1, p2, cross, gNet);
    gg.position.set(fX + ox, 0, fZ);
    scene.add(gg);
  });

  const penBall = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  penBall.position.set(fX + 7.5, 0.32, fZ);
  penBall.castShadow = true;
  scene.add(penBall);
  const penTag = makeTag(penBall, 'Tirar Penal (E)', '⚽');
  penTag.position.y = 1.65;

  registerInteractiveProp({
    name: 'Cancha Fut 7 • Punto Penal',
    role: 'Minijuego de Penales • CBTIS 011',
    tag: penTag,
    pos: new THREE.Vector3(fX + 7.5, 0, fZ),
    getDialogue: () => ({
      text: '¡Tanda de Penales en la cancha nueva del 011! El portero se avienta a un lado. ¿A dónde le pegas?',
      choices: [
        {
          label: '⚽ Ángulo Superior Izquierdo (65% Gol • +$50)',
          action: () => {
            if (Math.random() < 0.65) {
              state.money += 50;
              state.rep += 7;
              gainXP(30);
              audio.playFanfare();
              updateHUD();
              spawnParticles(new THREE.Vector3(fX + 12, 2.0, fZ - 1.5), 18, 0x06d6a0, 6, 4, 0.65, 0.18);
              showToast('⚽ ¡GOLAZO AL ÁNGULO! +$50 y +7 Rep', '#06d6a0');
            } else {
              audio.playWrong();
              showToast('🧤 ¡La atajó el portero! Intenta otro tiro.', '#ef476f');
            }
          }
        },
        {
          label: '🔥 A lo Panenka al Centro (42% Golazo • +$115)',
          action: () => {
            if (Math.random() < 0.42) {
              state.money += 115;
              state.rep += 16;
              gainXP(55);
              audio.playFanfare();
              updateHUD();
              spawnParticles(new THREE.Vector3(fX + 12, 1.8, fZ), 26, 0xffd166, 7, 5, 0.75, 0.2);
              showToast('👑⚽ ¡PANENKA HUMILLANTE! Toda la cancha festeja (+$115 y +16 Rep)', '#ffd166');
            } else {
              audio.playWrong();
              showToast('😱 ¡Pegó en el travesaño!', '#ef476f');
            }
          }
        },
        { label: 'Salir de la cancha', close: true }
      ]
    })
  });

  // Kaiju Ajolote Gigante (Easter Egg)
  kaijuAxolotl = new THREE.Group();
  const kPink = new THREE.MeshLambertMaterial({ color: 0xff85b3 });
  const kGill = new THREE.MeshLambertMaterial({ color: 0xff3377 });
  const kb = new THREE.Mesh(new THREE.SphereGeometry(5.5, 16, 14), kPink);
  kb.scale.set(1, 1.3, 0.9);
  kb.position.y = 7.5;
  kaijuAxolotl.add(kb);
  const kh = new THREE.Mesh(new THREE.SphereGeometry(5.0, 16, 14), kPink);
  kh.position.y = 14.5;
  kaijuAxolotl.add(kh);
  [-1, 1].forEach(s => {
    for (let i = -1; i <= 1; i++) {
      const gl = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.6, 6), kGill);
      gl.position.set(s * 6.5, 14.5 + i * 1.4, 0);
      gl.rotation.z = -s * 1.3;
      kaijuAxolotl.add(gl);
    }
  });
  kaijuAxolotl.position.set(-51, 0, 24);
  kaijuAxolotl.visible = false;
  scene.add(kaijuAxolotl);
}
// === FIN DE PARTE 3 DE 6 DE JS/MAPA.JS — PEGA LA PARTE 4 JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAPA.JS (EDICIÓN UNIFICADA v8)
// PARTE 4 DE 6: JARDÍN CENTRAL, GALLITO SUPREMO, TARIMA URBANA, DIRECCIÓN
//               (CON JUMPPAD AL TECHO PARA LA ANTENA), BIBLIOTECA, TALLERES,
//               BLOQUE B, SALA DE MAESTROS Y AUDITORIO AUDIOVISUAL
// =================================================================================================

// ==================== 12. JARDÍN CENTRAL, GALLITO SUPREMO Y TARIMA URBANA ====================
function buildRapStageAndCentralGarden() {
  // Jardín Central y Gallito Supremo
  const gX = 6;
  const gZ = -24;
  const gSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.0, 1.55),
    new THREE.MeshBasicMaterial({ map: signTex('JARDÍN CENTRAL CBTIS 011', 'ÁREA VERDE • ZONA DE DESCANSO', '#2d6a4f') })
  );
  gSign.position.set(gX + 5.5, 2.55, gZ + 8.66);
  scene.add(gSign);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.68, 10), MAP_MATS.stone);
  ped.position.set(gX + 2, 0.34, gZ - 13);
  scene.add(ped);

  roosterMesh = new THREE.Group();
  const rB = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshLambertMaterial({ color: 0xb54426 }));
  rB.position.y = 0.42;
  roosterMesh.add(rB);
  const rC = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.28), new THREE.MeshLambertMaterial({ color: 0xd62828 }));
  rC.position.set(0, 0.94, 0.28);
  roosterMesh.add(rC);
  roosterMesh.position.set(gX + 2, 0.68, gZ - 13);
  scene.add(roosterMesh);

  // Tarima Cultural / Explanada de Eventos (sin NPCs conflictivos de legado)
  const rX = -18;
  const rZ = -32;
  mapFeatures.push({ x: rX, z: rZ, w: 12, d: 8, color: '#9b5de5' });
  const rStage = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.68, 6.4), MAP_MATS.darkSteel);
  rStage.position.set(rX, 0.34, rZ);
  rStage.castShadow = true;
  rStage.receiveShadow = true;
  scene.add(rStage);
  addWalkable(rX - 5.25, rX + 5.25, rZ - 3.2, rZ + 3.2, () => 0.68);

  const rStep = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.34, 1.1), MAP_MATS.yellow);
  rStep.position.set(rX, 0.17, rZ + 3.6);
  scene.add(rStep);
  addWalkable(rX - 1.9, rX + 1.9, rZ + 3.0, rZ + 4.2, () => 0.34);

  const backW = new THREE.Mesh(new THREE.BoxGeometry(10.2, 4.2, 0.38), MAP_MATS.darkSteel);
  backW.position.set(rX, 2.45, rZ - 3.0);
  scene.add(backW);
  const graf = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3.6), MAP_MATS.graffiti);
  graf.position.set(rX, 2.5, rZ - 2.78);
  scene.add(graf);
  addCollider(rX, rZ - 3.0, 10.2, 0.45, 4.5);

  const trussTop = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.25, 0.25), MAP_MATS.steel);
  trussTop.position.set(rX, 4.8, rZ + 1.6);
  scene.add(trussTop);
  [-5.1, 5.1].forEach(ox => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 8), MAP_MATS.steel);
    col.position.set(rX + ox, 2.6, rZ + 1.6);
    scene.add(col);
  });
  [-3.2, 0, 3.2].forEach((ox, idx) => {
    const mat = new THREE.MeshBasicMaterial({ color: [0xff0054, 0xffd166, 0x00f5d4][idx], transparent: true, opacity: 0.9 });
    neonMeshes.push(mat);
    const spot = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.48, 8), mat);
    spot.position.set(rX + ox, 4.55, rZ + 1.6);
    scene.add(spot);
  });

  // Bocinas laterales decorativas y mesa de sonido
  [-4.1, 4.1].forEach(ox => {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 1.3), new THREE.MeshLambertMaterial({ color: 0x161622 }));
    cab.position.set(rX + ox, 1.92, rZ - 1.5);
    cab.castShadow = true;
    scene.add(cab);
    [1.35, 2.45].forEach(wy => {
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.26, 0.16, 12), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      cone.rotation.x = Math.PI / 2;
      cone.position.set(rX + ox, wy, rZ - 0.82);
      scene.add(cone);
      boomboxSpeakers.push(cone);
    });
  });

  const djDesk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.0), MAP_MATS.darkSteel);
  djDesk.position.set(rX, 1.2, rZ - 1.5);
  scene.add(djDesk);
  [-0.65, 0.65].forEach(ox => {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 12), new THREE.MeshBasicMaterial({ color: 0x00f5d4 }));
    disc.position.set(rX + ox, 1.76, rZ - 1.5);
    scene.add(disc);
    ceilingFans.push(disc);
  });

  const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.45, 6), MAP_MATS.steel);
  micStand.position.set(rX, 1.4, rZ + 1.2);
  scene.add(micStand);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), MAP_MATS.gold);
  micHead.position.set(rX, 2.15, rZ + 1.2);
  scene.add(micHead);
}

// ==================== 13. SECTOR ESTE Y NORTE (6 EDIFICIOS CON INTERIORES) ====================
function buildEastAndNorthBuildings() {
  // 6. DIRECCIÓN Y SERVICIOS ESCOLARES (AZOTEA CAMINABLE + JUMPPAD A LA ANTENA)
  buildInteriorBuilding({
    x: 60, z: -18, w: 28, d: 12, h: 5.3, doorSide: 'W', doorW: 4.0,
    wallMat: MAP_MATS.facade, roofMat: MAP_MATS.roofRed, floorMat: MAP_MATS.tile, mapCol: '#a4382c',
    title: 'DIRECCIÓN Y SERVICIOS', sub: 'DGETI • ARCHIVO ESCOLAR (ENTRA)',
    walkableRoof: true,
    populate: (cx, cz) => {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 5.4), MAP_MATS.darkWood);
      desk.position.set(cx - 5, 0.6, cz);
      scene.add(desk);
      const dirDesk = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.9, 4.6), MAP_MATS.darkWood);
      dirDesk.position.set(cx + 6.5, 0.6, cz);
      scene.add(dirDesk);
      const chair = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 1.15), new THREE.MeshLambertMaterial({ color: 0x1b1d24 }));
      chair.position.set(cx + 9.2, 0.85, cz);
      scene.add(chair);
      [-3.4, -1.7, 1.7, 3.4].forEach(oz => {
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.05, 1.2), MAP_MATS.steel);
        cab.position.set(cx + 12.2, 1.18, cz + oz);
        scene.add(cab);
      });
      const wallSign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.8, 1.65),
        new THREE.MeshBasicMaterial({ map: signTex('DIRECCIÓN CBTIS 011', 'ARCHIVO DEL EXPEDIENTE GUINDA', '#7b1e32') })
      );
      wallSign.position.set(cx + 13.6, 3.25, cz);
      wallSign.rotation.y = -Math.PI / 2;
      scene.add(wallSign);

      addInteriorEgg(
        'egg_dir', 'Sello Maestro de 10 en Todo', 'Dirección Escolar',
        cx + 8.5, 0.16, cz - 3.8, 0xffd166,
        '¡El sello oficial de la Dirección que aprueba cualquier materia del semestre al instante!', 145
      );
    }
  });

  // JumpPad restaurado junto a Dirección para llegar a pie al techo y decodificar la Antena Parabólica
  addJumpPad(44.2, 0, -18, 16.5);

  // Antena parabólica giratoria sobre el techo de Dirección
  dishAntenna = new THREE.Group();
  const dBase = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.36, 1.9, 8), MAP_MATS.steel);
  dBase.position.y = 0.95;
  dishAntenna.add(dBase);
  const dBowl = new THREE.Mesh(new THREE.SphereGeometry(1.9, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), MAP_MATS.stucco);
  dBowl.position.set(0, 2.3, 0);
  dBowl.rotation.x = Math.PI * 0.72;
  dishAntenna.add(dBowl);
  const dTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
  dTip.position.set(0, 3.2, 0);
  dishAntenna.add(dTip);
  dishAntenna.position.set(60, 5.78, -18);
  scene.add(dishAntenna);

  // 7. BIBLIOTECA Y CÓMPUTO
  buildInteriorBuilding({
    x: 60, z: 6, w: 28, d: 12, h: 5.3, doorSide: 'W', doorW: 4.0,
    wallMat: MAP_MATS.facade, roofMat: MAP_MATS.roofRed, floorMat: MAP_MATS.wood, mapCol: '#a4382c',
    title: 'BIBLIOTECA Y CÓMPUTO', sub: 'SALA DIGITAL CBTIS 011 (ENTRA)',
    populate: (cx, cz) => {
      const bCols = [0xe63946, 0x457b9d, 0x2a9d8f, 0xf4a261, 0x9b5de5];
      [-7, 0, 7].forEach((ox, si) => {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.85, 7.2), MAP_MATS.darkWood);
        sh.position.set(cx + ox, 1.58, cz - 1.5);
        scene.add(sh);
        for (let row = 0; row < 3; row++) {
          const bk = new THREE.Mesh(
            new THREE.BoxGeometry(1.3, 0.45, 6.4),
            new THREE.MeshLambertMaterial({ color: bCols[(si + row) % bCols.length] })
          );
          bk.position.set(cx + ox, 0.92 + row * 0.72, cz - 1.5);
          scene.add(bk);
        }
      });
      [-6, 4].forEach(ox => {
        const rTbl = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.8, 1.8), MAP_MATS.wood);
        rTbl.position.set(cx + ox, 0.56, cz + 3.8);
        scene.add(rTbl);
        const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.35, 8), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
        lamp.position.set(cx + ox, 1.2, cz + 3.8);
        scene.add(lamp);
      });
      addInteriorEgg(
        'egg_biblio', 'Libro Prohibido de Código', 'Biblioteca y Cómputo',
        cx + 11.5, 0.16, cz - 3.8, 0x4cc9f0,
        'Un manual antiguo lleno de trucos secretos de programación y respuestas de exámenes.', 120
      );
    }
  });

  // 8. TALLERES DE ESPECIALIDAD (ELECTRÓNICA, PROGRAMACIÓN Y MECÁNICA)
  buildInteriorBuilding({
    x: 56, z: -60, w: 32, d: 18, h: 7.2, doorSide: 'W', doorW: 5.2,
    wallMat: MAP_MATS.facade, roofMat: MAP_MATS.corr, floorMat: MAP_MATS.indFloor, mapCol: '#dee2e6',
    title: 'TALLERES DE ESPECIALIDAD', sub: 'ELECTRÓNICA • MECATRÓNICA (ENTRA)', signBg: '#1d3557',
    populate: (cx, cz) => {
      for (let tx = -9; tx <= 9; tx += 9) {
        const wb = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.96, 2.05), MAP_MATS.steel);
        wb.position.set(cx + tx, 0.62, cz - 4.8);
        scene.add(wb);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.65, 1.0), new THREE.MeshLambertMaterial({ color: 0xd62828 }));
        cab.position.set(cx + tx + 2.8, 0.95, cz - 7.4);
        scene.add(cab);
        const osc = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 0.62), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
        osc.position.set(cx + tx, 1.42, cz - 4.8);
        scene.add(osc);
      }
      const crane = new THREE.Mesh(new THREE.BoxGeometry(30, 0.55, 0.65), MAP_MATS.yellow);
      crane.position.set(cx, 5.8, cz);
      scene.add(crane);
      const lathe = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.45, 2.2), new THREE.MeshLambertMaterial({ color: 0x3a86ff }));
      lathe.position.set(cx + 4, 0.88, cz + 3.5);
      scene.add(lathe);

      addInteriorEgg(
        'egg_taller', 'Robot Prototipo 011', 'Talleres de Especialidad',
        cx + 12.5, 0.16, cz + 5.5, 0x06d6a0,
        'Un mini robot mecatrónico construido por alumnos de 6to que hace la tarea solo.', 135
      );
    }
  });

  // 9. AULAS EDIFICIO NORTE (BLOQUE B)
  buildInteriorBuilding({
    x: 22, z: -88, w: 40, d: 14, h: 6.2, doorSide: 'S', doorW: 4.5,
    wallMat: MAP_MATS.facade, roofMat: MAP_MATS.roofRed, floorMat: MAP_MATS.tile, mapCol: '#a4382c',
    title: 'AULAS EDIFICIO NORTE', sub: 'BLOQUE B • SEMESTRES 4TO, 5TO Y 6TO',
    populate: (cx, cz) => {
      const pBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(10.5, 2.3),
        new THREE.MeshBasicMaterial({ map: signTex('BLOQUE B — DIBUJO Y FÍSICA', 'SEMESTRES 4TO, 5TO Y 6TO', '#1b4332') })
      );
      pBoard.position.set(cx, 2.85, cz - 6.6);
      scene.add(pBoard);
      for (let ax = -13; ax <= 13; ax += 6.5) {
        for (let az = -2.5; az <= 2.5; az += 3.5) {
          const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.3), MAP_MATS.wood);
          table.position.set(cx + ax, 0.58, cz + az);
          scene.add(table);
        }
      }
      addInteriorEgg(
        'egg_norte', 'Gis Dorado de la Sabiduría', 'Aulas Edificio Norte',
        cx + 16.5, 0.16, cz - 4.5, 0xffd166,
        'Dicen que si escribes una ecuación con este gis, el profe te exenta el parcial.', 115
      );
    }
  });

  // 10. SALA DE MAESTROS
  buildInteriorBuilding({
    x: -16, z: -62, w: 28, d: 11, h: 5.0, doorSide: 'S', doorW: 3.8,
    wallMat: MAP_MATS.facade, roofMat: MAP_MATS.roofRed, floorMat: MAP_MATS.wood, mapCol: '#a4382c',
    title: 'SALA DE MAESTROS', sub: 'ACADEMIAS Y ORIENTACIÓN (ENTRA)',
    populate: (cx, cz) => {
      const mTable = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.85, 2.8), MAP_MATS.darkWood);
      mTable.position.set(cx - 2, 0.58, cz);
      scene.add(mTable);
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.92, 1.5), new THREE.MeshLambertMaterial({ color: 0x7b1e32 }));
      sofa.position.set(cx + 8.5, 0.6, cz - 3.2);
      scene.add(sofa);
      const coffeeBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 1.1), MAP_MATS.stucco);
      coffeeBar.position.set(cx - 10, 0.62, cz - 4.2);
      scene.add(coffeeBar);
      addInteriorEgg(
        'egg_maestros', 'Taza Infinita de Café Docente', 'Sala de Maestros',
        cx - 10, 0.16, cz - 2.2, 0xf4a261,
        'El combustible secreto que mantiene despiertos a los profesores desde las 7:00 AM.', 120
      );
    }
  });

  // 11. AUDITORIO Y AUDIOVISUAL
  buildInteriorBuilding({
    x: -64, z: -66, w: 24, d: 12, h: 5.6, doorSide: 'S', doorW: 4.2,
    wallMat: MAP_MATS.facade, roofMat: MAP_MATS.corr, floorMat: MAP_MATS.wood, mapCol: '#ced4da',
    title: 'AUDITORIO Y AUDIOVISUAL', sub: 'EVENTOS CULTURALES (ENTRA)', signBg: '#3a0ca3',
    populate: (cx, cz) => {
      const stage = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.78, 3.6), MAP_MATS.darkWood);
      stage.position.set(cx, 0.52, cz - 3.8);
      scene.add(stage);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(11.5, 3.3),
        new THREE.MeshBasicMaterial({ map: signTex('AUDITORIO CBTIS 011', 'FESTIVAL DE TALENTOS • EN VIVO', '#13111c') })
      );
      screen.position.set(cx, 3.05, cz - 5.6);
      scene.add(screen);
      [-7.4, 7.4].forEach(ox => {
        const curt = new THREE.Mesh(new THREE.BoxGeometry(2.3, 4.5, 0.4), new THREE.MeshLambertMaterial({ color: 0x9d0208 }));
        curt.position.set(cx + ox, 2.55, cz - 5.3);
        scene.add(curt);
      });
      for (let rz = 0.6; rz <= 3.6; rz += 1.5) {
        const row = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.75, 0.75), new THREE.MeshLambertMaterial({ color: 0x7b1e32 }));
        row.position.set(cx, 0.52, cz + rz);
        scene.add(row);
      }
      addInteriorEgg(
        'egg_audit', 'Micrófono de Oro del 011', 'Auditorio Audiovisual',
        cx, 0.92, cz - 3.4, 0xffd166,
        'El micrófono mítico usado en el festival estudiantil del CBTIS 011.', 130
      );
    }
  });
}
// === FIN DE PARTE 4 DE 6 DE JS/MAPA.JS — PEGA LA PARTE 5 JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAPA.JS (EDICIÓN UNIFICADA v8)
// PARTE 5 DE 7: PLAZA DILA EXPANDIDA (7 LOCALES CON INTERIORES: OXXO, NIKE,
//               MANDADITO, RYOGA, PIZZA, BILLAR Y TAQUERÍA), ARBOLADO,
//               PALMERAS, NUBES, BALIZA DE OBJETIVO, OVNI JEFE Y FIRULAIS
// =================================================================================================

// ==================== 14. PLAZA DILA EXPANDIDA (7 LOCALES CON INTERIORES) ====================
function buildPlazaDilaExpanded() {
  mapFeatures.push({ x: 8, z: 136, w: 192, d: 36, color: '#c8bfb2' });
  const dilaFloor = new THREE.Mesh(new THREE.PlaneGeometry(198, 38), MAP_MATS.plazaPave);
  dilaFloor.rotation.x = -Math.PI / 2;
  dilaFloor.position.set(8, 0.035, 137);
  dilaFloor.receiveShadow = true;
  scene.add(dilaFloor);

  // Estacionamiento amplio con cajones y autos estacionados
  for (let px = -82; px <= 92; px += 8) {
    if (Math.abs(px) < 12) continue;
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 4.8), MAP_MATS.yellow);
    line.rotation.x = -Math.PI / 2;
    line.position.set(px, 0.05, 123.5);
    scene.add(line);
  }
  [
    [-44, 123.5, 0x3a86ff],
    [-16, 123.5, 0xf1faee],
    [32, 123.5, 0xff5400],
    [74, 123.5, 0x2a9d8f]
  ].forEach(([ax, az, col]) => {
    const pCar = new THREE.Group();
    const cb = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.85, 4.1),
      new THREE.MeshStandardMaterial({ color: col, metalness: 0.45, roughness: 0.35 })
    );
    cb.position.y = 0.55;
    cb.castShadow = true;
    pCar.add(cb);
    const cc = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.6, 2.0),
      new THREE.MeshLambertMaterial({ color: 0x2b2d42 })
    );
    cc.position.set(0, 1.18, -0.15);
    pCar.add(cc);
    pCar.position.set(ax, 0, az);
    scene.add(pCar);
    addCollider(ax, az, 2.2, 4.2, 1.6);
  });

  // Tótem Gigante Iluminado "PLAZA DILA"
  const totG = new THREE.Group();
  const totBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 8.2, 0.95), new THREE.MeshLambertMaterial({ color: 0x1d3557 }));
  totBase.position.y = 4.1;
  totBase.castShadow = true;
  totG.add(totBase);
  const totSignF = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 7.2),
    new THREE.MeshBasicMaterial({ map: signTex('PLAZA DILA', 'OXXO • PIZZA • TACOS • BILLAR', '#ff5400') })
  );
  totSignF.position.set(0, 4.2, -0.5);
  totSignF.rotation.y = Math.PI;
  totG.add(totSignF);
  const totSignB = totSignF.clone();
  totSignB.rotation.y = 0;
  totSignB.position.z = 0.5;
  totG.add(totSignB);
  totG.position.set(-4, 0, 121.5);
  scene.add(totG);
  addCollider(-4, 121.5, 2.8, 1.0, 8.2);

  addGreenArea(-68, 123, 14, 4.5, true);
  addGreenArea(94, 123, 14, 4.5, true);

  // 12. OXXO 24H HERMOSILLO (x=-80, z=137)
  buildInteriorBuilding({
    x: -80, z: 137, w: 18, d: 13, h: 5.2, doorSide: 'N', doorW: 4.0,
    wallMat: new THREE.MeshLambertMaterial({ color: 0xf8f9fa }),
    roofMat: new THREE.MeshLambertMaterial({ color: 0xe63946 }),
    floorMat: MAP_MATS.tile, mapCol: '#e63946',
    title: 'OXXO • ABIERTO 24 HRS', sub: 'ANDATTI • 2DA CAJA CERRADA (E)', signBg: '#d62828',
    populate: (cx, cz) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.55, 0.25), MAP_MATS.yellow);
      stripe.position.set(cx, 4.65, cz - 6.6);
      scene.add(stripe);

      const cnt = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.05, 1.2), MAP_MATS.darkSteel);
      cnt.position.set(cx - 4.2, 0.68, cz - 2.6);
      scene.add(cnt);
      const cajaSign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 0.9),
        new THREE.MeshBasicMaterial({ map: signTex('CAJA 2: CERRADA', 'FAVOR DE PASAR A LA OTRA CAJA', '#ffd166', '#d62828', '#d62828') })
      );
      cajaSign.position.set(cx - 2.4, 2.2, cz - 2.6);
      cajaSign.rotation.y = Math.PI;
      scene.add(cajaSign);

      for (let rx = -6; rx <= 6; rx += 3) {
        const fr = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 1.1), new THREE.MeshBasicMaterial({ color: rx > 0 ? 0x90e0ef : 0xffd166 }));
        fr.position.set(cx + rx, 1.35, cz + 5.3);
        scene.add(fr);
      }
      const coffee = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 1.2), MAP_MATS.darkWood);
      coffee.position.set(cx + 6.2, 0.7, cz - 1.5);
      scene.add(coffee);

      const oxxoTag = makeTag(coffee, 'Café Andatti ($35)', '☕');
      oxxoTag.position.y = 2.1;
      registerInteractiveProp({
        name: 'Estación OXXO 24h',
        role: 'Plaza Dila • Café y Vikingos',
        tag: oxxoTag,
        pos: new THREE.Vector3(cx + 5.0, 0.16, cz - 1.5),
        getDialogue: () => ({
          text: "'Buenas tardes, la segunda caja está cerrada como siempre... ¿Se le ofrece un Café Andatti o un Vikingo con jalapeño? ¿Redondea sus centavos?'",
          choices: [
            {
              label: '☕ Café Andatti Doble ($35 • +65 HP y Turbo 25s)',
              action: () => {
                if (state.money >= 35) {
                  state.money -= 35;
                  state.hp = Math.min(state.maxHp, state.hp + 65);
                  player.energyDrinkTimer = 25;
                  audio.playMoney(); updateHUD();
                  showToast('☕ ¡Café Andatti recargado! +65 HP y Turbo 25s.', '#ffd166');
                } else showToast('❌ Te faltan $35.', '#ef476f');
              }
            },
            {
              label: '🌭 Vikingo Especial ($40 • +100% Vida + 40 Escudo)',
              action: () => {
                if (state.money >= 40) {
                  state.money -= 40;
                  state.hp = state.maxHp;
                  state.shield = Math.min(100, state.shield + 40);
                  audio.playMoney(); updateHUD();
                  showToast('🌭 ¡Vikingo con todo! Vida 100% y +40 Escudo.', '#06d6a0');
                } else showToast('❌ Te faltan $40.', '#ef476f');
              }
            },
            { label: 'No redondeo gracias', close: true }
          ]
        })
      });
      addInteriorEgg(
        'egg_oxxo', 'Gansito Congelado Dorado', 'OXXO 24h Plaza Dila',
        cx - 6.8, 0.16, cz + 4.4, 0xffd166,
        'El mítico Gansito congelado guardado detrás de la Caja 2 cerrada.', 125
      );
    }
  });

  // 13. NIKE FACTORY STORE (x=-54, z=137)
  buildInteriorBuilding({
    x: -54, z: 137, w: 18, d: 13, h: 5.2, doorSide: 'N', doorW: 4.0,
    wallMat: new THREE.MeshLambertMaterial({ color: 0x212529 }), roofMat: MAP_MATS.corr, floorMat: MAP_MATS.tile, mapCol: '#212529',
    title: 'NIKE FACTORY STORE', sub: 'PLAZA DILA • TENIS & MODA', signBg: '#111111',
    populate: (cx, cz) => {
      const boxM = new THREE.MeshLambertMaterial({ color: 0xff6b2b });
      for (let sx = -6; sx <= 6; sx += 3) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 0.8), MAP_MATS.steel);
        rack.position.set(cx + sx, 1.25, cz + 5.2);
        scene.add(rack);
        const shoeBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.55), boxM);
        shoeBox.position.set(cx + sx, 1.5, cz + 5.0);
        scene.add(shoeBox);
      }
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.6, 12), MAP_MATS.stucco);
      pod.position.set(cx, 0.45, cz);
      scene.add(pod);
      addInteriorEgg(
        'egg_nike', 'Jordan Guindas Ed. 011', 'Nike Factory Store',
        cx, 0.78, cz, 0xff5400,
        '¡Un par único de tenis edición CBTIS 011 que dan estilo supremo!', 130
      );
    }
  });

  // 14. EL MANDADITO (x=-28, z=137)
  buildInteriorBuilding({
    x: -28, z: 137, w: 18, d: 13, h: 5.2, doorSide: 'N', doorW: 4.0,
    wallMat: new THREE.MeshLambertMaterial({ color: 0xf4a261 }), roofMat: MAP_MATS.stucco, floorMat: MAP_MATS.tile, mapCol: '#f4a261',
    title: 'EL MANDADITO', sub: 'COMBO ENERGÍA + ESCUDO ($65)', signBg: '#1d3557',
    populate: (cx, cz) => {
      [-4.2, 1.2].forEach(ax => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.0, 6.2), MAP_MATS.steel);
        shelf.position.set(cx + ax, 1.15, cz + 0.5);
        scene.add(shelf);
        const snacks = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.6, 5.4),
          new THREE.MeshLambertMaterial({ color: ax < 0 ? 0xff4d8d : 0xffd166 })
        );
        snacks.position.set(cx + ax, 1.55, cz + 0.5);
        scene.add(snacks);
      });
      const reg = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 1.4), MAP_MATS.darkWood);
      reg.position.set(cx + 5.8, 0.65, cz - 2.5);
      scene.add(reg);
      addInteriorEgg(
        'egg_mandadito', 'Soda Dorada Retro 1998', 'El Mandadito',
        cx - 6.5, 0.16, cz + 4.4, 0xffd166,
        'Una botella de colección escondida en el fondo del refrigerador de El Mandadito.', 105
      );
    }
  });

  // 15. RYOGA SUSHI (x=-4, z=138)
  buildInteriorBuilding({
    x: -4, z: 138, w: 15, d: 12, h: 5.0, doorSide: 'N', doorW: 3.6,
    wallMat: new THREE.MeshLambertMaterial({ color: 0x2b1d24 }), roofMat: MAP_MATS.roofRed, floorMat: MAP_MATS.wood, mapCol: '#9d0208',
    title: 'RYOGA SUSHI', sub: 'ROLLOS ESTILO HERMOSILLO', signBg: '#9d0208',
    populate: (cx, cz) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.0, 1.4), MAP_MATS.darkWood);
      bar.position.set(cx, 0.65, cz + 3.2);
      scene.add(bar);
      [-3, 0, 3].forEach(lx => {
        const lant = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe63946 }));
        lant.position.set(cx + lx, 3.6, cz + 1.5);
        scene.add(lant);
      });
      addInteriorEgg(
        'egg_sushi', 'Rollo Legendario Sonora', 'Ryoga Sushi',
        cx + 4.8, 0.16, cz + 4.4, 0xe63946,
        'Un rollo empanizado con carne asada, aguacate y salsa tampico dorada.', 115
      );
    }
  });

  // 16. LITTLE CAESAR'S PIZZA (x=19, z=137)
  buildInteriorBuilding({
    x: 19, z: 137, w: 20, d: 13, h: 5.4, doorSide: 'N', doorW: 4.2,
    wallMat: new THREE.MeshLambertMaterial({ color: 0xff6b2b }), roofMat: MAP_MATS.stucco, floorMat: MAP_MATS.cafeTile, mapCol: '#ff5400',
    title: "Little Caesar's Pizza", sub: 'PLAZA DILA • HOT-N-READY ($70)', signBg: '#ff5400',
    populate: (cx, cz) => {
      const cnt = new THREE.Mesh(new THREE.BoxGeometry(11, 1.05, 1.4), new THREE.MeshLambertMaterial({ color: 0x212529 }));
      cnt.position.set(cx, 0.68, cz + 2.2);
      scene.add(cnt);
      for (let b = 0; b < 5; b++) {
        const pbox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.1), new THREE.MeshLambertMaterial({ color: 0xff9f1c }));
        pbox.position.set(cx - 3.2, 1.28 + b * 0.15, cz + 2.2);
        scene.add(pbox);
      }
      const oven = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 2.0), MAP_MATS.steel);
      oven.position.set(cx + 3.5, 1.25, cz + 4.8);
      scene.add(oven);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.75), new THREE.MeshBasicMaterial({ color: 0xff5400 }));
      glow.position.set(cx + 3.5, 1.4, cz + 3.75);
      glow.rotation.y = Math.PI;
      scene.add(glow);
      addInteriorEgg(
        'egg_pizza', 'Caja Hot-N-Ready Infinita', "Little Caesar's Pizza",
        cx - 6.8, 0.16, cz + 4.4, 0xff5400,
        '¡Siempre calientita! Nunca se le acaban las rebanadas de pepperoni.', 120
      );
    }
  });

  // 17. BILLAR EL 011 • POOL CLUB (x=52, z=137)
  buildInteriorBuilding({
    x: 52, z: 137, w: 26, d: 15, h: 5.6, doorSide: 'N', doorW: 4.4,
    wallMat: new THREE.MeshLambertMaterial({ color: 0x1b1727 }), roofMat: MAP_MATS.corr, floorMat: MAP_MATS.wood, mapCol: '#7209b7',
    title: 'BILLAR EL 011 • POOL CLUB', sub: 'BOLA 8 • MESAS PRO • ENTRA (E)', signBg: '#3a0ca3',
    populate: (cx, cz) => {
      const neonMat = new THREE.MeshBasicMaterial({ color: 0xff4d8d, transparent: true, opacity: 0.9 });
      neonMeshes.push(neonMat);
      const neonBar = new THREE.Mesh(new THREE.BoxGeometry(16, 0.18, 0.18), neonMat);
      neonBar.position.set(cx, 4.9, cz - 7.75);
      scene.add(neonBar);

      const neonWall = new THREE.Mesh(
        new THREE.PlaneGeometry(9.5, 2.0),
        new THREE.MeshBasicMaterial({ map: signTex('POOL CLUB EL 011', 'TORNEO BOLA 8 • HERMOSILLO', '#13111c', '#4cc9f0', '#ff4d8d') })
      );
      neonWall.position.set(cx, 3.2, cz + 7.1);
      neonWall.rotation.y = Math.PI;
      scene.add(neonWall);

      const ballCols = [0xffd166, 0x3a86ff, 0xe63946, 0x9b5de5, 0xf77f00, 0x06d6a0, 0x7b1e32, 0x111111];
      [-7.2, 0, 7.2].forEach((ox, idx) => {
        const tg = new THREE.Group();
        const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.34, 5.4), MAP_MATS.darkWood);
        frame.position.y = 0.92;
        frame.castShadow = true;
        tg.add(frame);
        const felt = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.38, 4.95), MAP_MATS.felt);
        felt.position.y = 0.92;
        tg.add(felt);
        [[-1.3, -2.3], [1.3, -2.3], [-1.3, 2.3], [1.3, 2.3]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.85, 8), MAP_MATS.darkWood);
          leg.position.set(lx, 0.42, lz);
          tg.add(leg);
        });
        [[-1.3, -2.35], [1.3, -2.35], [-1.35, 0], [1.35, 0], [-1.3, 2.35], [1.3, 2.35]].forEach(([px, pz]) => {
          const pk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.4, 8), new THREE.MeshBasicMaterial({ color: 0x050508 }));
          pk.position.set(px, 0.93, pz);
          tg.add(pk);
        });
        const cueBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        cueBall.position.set(0, 1.22, -1.35);
        tg.add(cueBall);
        let bi = 0;
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c <= r; c++) {
            const b = new THREE.Mesh(
              new THREE.SphereGeometry(0.11, 8, 8),
              new THREE.MeshLambertMaterial({ color: ballCols[bi++ % ballCols.length] })
            );
            b.position.set((c - r / 2) * 0.24, 1.22, 0.85 + r * 0.22);
            tg.add(b);
          }
        }
        const cue = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 2.6, 6), MAP_MATS.wood);
        cue.rotation.x = Math.PI / 2;
        cue.rotation.z = 0.15;
        cue.position.set(1.52, 1.15, -0.3);
        tg.add(cue);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 6), MAP_MATS.steel);
        cord.position.y = 4.2;
        tg.add(cord);
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.45, 10), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
        shade.position.y = 3.1;
        tg.add(shade);

        tg.position.set(cx + ox, 0.16, cz + 0.4);
        scene.add(tg);
        addCollider(cx + ox, cz + 0.4, 3.2, 5.4, 1.2);

        if (idx === 1) {
          const poolTag = makeTag(tg, 'Jugar Billar', '🎱');
          poolTag.position.y = 2.45;
          registerInteractiveProp({
            name: 'Mesa de Billar Pro',
            role: 'Billar El 011 • Minijuego Bola 8',
            tag: poolTag,
            pos: new THREE.Vector3(cx, 0.16, cz - 2.6),
            getDialogue: () => ({
              text: '¡Mesa lista en Billar El 011! Abre el minijuego de Bola 8 para ganar dinero y desbloquear el Final 4.',
              choices: [
                { label: '🎱 ¡Jugar Billar Bola 8 en Vivo!', action: () => { if (typeof openPoolMinigame === 'function') openPoolMinigame(); } },
                { label: 'Salir de la mesa', close: true }
              ]
            })
          });
        }
      });

      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.05, 8.5), MAP_MATS.darkWood);
      bar.position.set(cx - 11.4, 0.68, cz + 1.0);
      scene.add(bar);
      for (let bz = -2.2; bz <= 4.2; bz += 1.6) {
        const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.75, 8), new THREE.MeshLambertMaterial({ color: 0xe63946 }));
        stool.position.set(cx - 10.1, 0.52, cz + bz);
        scene.add(stool);
      }
      const juke = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.1, 1.4), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
      juke.position.set(cx + 11.5, 1.2, cz - 4.2);
      scene.add(juke);
      addInteriorEgg(
        'egg_billar', 'Bola 8 Mágica del 011', 'Billar El 011',
        cx + 11.0, 0.16, cz + 5.2, 0x9b5de5,
        'Le preguntas si vas a pasar Cálculo y siempre responde: "¡Simón compa, con 10!"', 150
      );
    }
  });

  // 18. TAQUERÍA SONORENSE "EL PARIENTE" (x=82, z=137)
  buildInteriorBuilding({
    x: 82, z: 137, w: 20, d: 13, h: 5.2, doorSide: 'N', doorW: 4.4,
    wallMat: new THREE.MeshLambertMaterial({ color: 0x8d5b3e }), roofMat: MAP_MATS.roofRed, floorMat: MAP_MATS.cafeTile, mapCol: '#bc4749',
    title: 'TAQUERÍA EL PARIENTE', sub: 'CARNE ASADA AL CARBÓN • HERMOSILLO', signBg: '#9d0208',
    populate: (cx, cz) => {
      const grillBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.6), MAP_MATS.stone);
      grillBase.position.set(cx - 5.2, 0.68, cz + 3.6);
      scene.add(grillBase);
      spawnVolumetricFire(cx - 5.2, 1.22, cz + 3.6, 0.45);

      const salsaBar = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.96, 1.3), MAP_MATS.wood);
      salsaBar.position.set(cx + 2.5, 0.64, cz + 3.6);
      scene.add(salsaBar);
      [0x2b9348, 0xe63946, 0xffd166, 0xf8f9fa].forEach((c, idx) => {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.22, 8), new THREE.MeshBasicMaterial({ color: c }));
        bowl.position.set(cx + 0.6 + idx * 1.2, 1.22, cz + 3.6);
        scene.add(bowl);
      });

      const tacoTag = makeTag(salsaBar, 'Pedir Carne Asada (E)', '🌮');
      tacoTag.position.y = 2.0;
      registerInteractiveProp({
        name: 'Taquería El Pariente',
        role: 'Carne Asada Sonorense • Plaza Dila',
        tag: tacoTag,
        pos: new THREE.Vector3(cx + 2.5, 0.16, cz + 1.8),
        getDialogue: () => ({
          text: '¡Qué tranza pariente! Acaba de salir la carne asada al mezquite con tortillas de harina sobaqueras recién hechas. ¿Qué te sirvo para aguantar a los jefes?',
          choices: [
            {
              label: '🌮 Orden de 3 Tacos + Caramelo ($60 • Vida 100% + Escudo 100%)',
              action: () => {
                if (state.money >= 60) {
                  state.money -= 60;
                  state.hp = state.maxHp;
                  state.shield = 100;
                  audio.playMoney(); updateHUD();
                  showToast('🌮🔥 ¡PURO SABOR HERMOSILLO! Vida y Escudo al 100%.', '#ffd166');
                } else showToast('❌ Te faltan $60.', '#ef476f');
              }
            },
            {
              label: '🔥 Caramelo Macho + Agua de Cebada ($85 • Todo 100% + Turbo 35s)',
              action: () => {
                if (state.money >= 85) {
                  state.money -= 85;
                  state.hp = state.maxHp;
                  state.shield = 100;
                  player.energyDrinkTimer = 35;
                  audio.playFanfare(); updateHUD();
                  showToast('⚡🌮 ¡MODO SONORA ACTIVADO! Vida 100%, Escudo 100% y Turbo 35s.', '#ff5400');
                } else showToast('❌ Te faltan $85.', '#ef476f');
              }
            },
            { label: 'Ahorita paso pariente', close: true }
          ]
        })
      });
      addInteriorEgg(
        'egg_taqueria', 'Salsa Macha del Infierno', 'Taquería El Pariente',
        cx + 7.4, 0.16, cz + 4.4, 0xff5400,
        '¡Una gota de esta salsa te da más fuego que el mismísimo Señor Demonio!', 130
      );
    }
  });
}

// ==================== 15. ARBOLADO, NUBES, BALIZA 3D, OVNI Y FIRULAIS ====================
function buildTreesSkyUfoAndFirulais() {
  // Nubes 3D desplazándose lentamente
  const mCloud = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.76 });
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(3.6 + j * 0.9, 1), mCloud);
      puff.position.set((j - 1) * 3.4, (j % 2) * 1.15, 0);
      puff.scale.set(1.35, 0.65, 1);
      cg.add(puff);
    }
    cg.position.set(-165 + i * 28, 48 + (i % 3) * 8, -120 + (i % 4) * 78);
    scene.add(cg);
    clouds.push(cg);
  }

  // Baliza vertical de luz para el objetivo activo
  objectiveBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.60, 30, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x06d6a0, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  objectiveBeacon.position.set(6, 15, 24);
  scene.add(objectiveBeacon);

  // Árboles frondosos y Jacarandas moradas de Hermosillo
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x7a543e });
  const leafCols = [0x2d6a4f, 0x40916c, 0x52b788, 0x9b5de5].map(c => new THREE.MeshLambertMaterial({ color: c }));
  [
    [-22, 10, 1.3, 0], [-22, -16, 1.2, 1], [24, -22, 1.2, 2], [24, -4, 1.15, 0],
    [-82, -10, 1.35, 1], [-82, 56, 1.3, 2], [-26, 56, 1.2, 0], [26, 56, 1.2, 1],
    [82, -38, 1.25, 2], [82, 30, 1.2, 0], [10, -42, 1.25, 2], [-48, -92, 1.3, 0],
    [62, -92, 1.25, 1], [-66, 86, 1.35, 3], [66, 86, 1.35, 3], [-46, 86, 1.2, 1],
    [46, 86, 1.2, 2], [0, -24, 1.3, 0], [14, -28, 1.2, 3], [-86, 10, 1.35, 3],
    [-86, 38, 1.3, 1], [-40, -64, 1.25, 3], [84, -16, 1.3, 1], [84, 12, 1.25, 2],
    [-68, 123, 1.15, 3], [94, 123, 1.2, 1]
  ].forEach(([tx, tz, sc, ci]) => {
    const g = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * sc, 0.48 * sc, 2.8 * sc, 7), trunkMat);
    tr.position.y = 1.4 * sc;
    tr.castShadow = true;
    g.add(tr);
    const c = new THREE.Mesh(new THREE.DodecahedronGeometry(2.25 * sc, 1), leafCols[ci % leafCols.length]);
    c.position.y = 3.85 * sc;
    c.castShadow = true;
    g.add(c);
    g.position.set(tx, 0, tz);
    scene.add(g);
    addCollider(tx, tz, 0.8 * sc, 0.8 * sc, 3.2);
  });

  // Palmeras altas de Hermosillo
  [
    [-20, 86], [20, 86], [-32, 86], [32, 86], [-10, -14], [20, -14],
    [-40, 102], [44, 102], [-64, 123], [68, 123], [6, 122], [92, 102]
  ].forEach(([px, pz]) => {
    const pg = new THREE.Group();
    const pTr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 7.4, 8), trunkMat);
    pTr.position.y = 3.7;
    pTr.castShadow = true;
    pg.add(pTr);
    for (let a = 0; a < 6; a++) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 2.9), leafCols[1]);
      frond.position.set(Math.sin(a * Math.PI / 3) * 1.25, 7.3, Math.cos(a * Math.PI / 3) * 1.25);
      frond.rotation.y = a * Math.PI / 3;
      frond.rotation.x = 0.36;
      pg.add(frond);
    }
    pg.position.set(px, 0, pz);
    scene.add(pg);
    addCollider(px, pz, 0.6, 0.6, 5.0);
  });

  // OVNI Jefe / Nave Nodriza
  ufoBoss = new THREE.Group();
  const saucer = new THREE.Mesh(
    new THREE.CylinderGeometry(6.8, 10.2, 2.4, 28),
    new THREE.MeshStandardMaterial({ color: 0xadb5bd, metalness: 0.78, roughness: 0.22 })
  );
  ufoBoss.add(saucer);
  const rimLightRing = new THREE.Mesh(
    new THREE.TorusGeometry(9.2, 0.35, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff })
  );
  rimLightRing.rotation.x = Math.PI / 2;
  rimLightRing.position.y = -0.35;
  ufoBoss.add(rimLightRing);
  const domeU = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ color: 0xff4d8d, transparent: true, opacity: 0.78 })
  );
  domeU.position.y = 1.05;
  ufoBoss.add(domeU);
  ufoShieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(11.4, 22, 16),
    new THREE.MeshBasicMaterial({ color: 0x4cc9f0, transparent: true, opacity: 0.28, wireframe: true })
  );
  ufoShieldMesh.visible = false;
  ufoBoss.add(ufoShieldMesh);
  ufoBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 6.6, 25, 22, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x06d6a0, transparent: true, opacity: 0.30, side: THREE.DoubleSide })
  );
  ufoBeam.position.y = -12.5;
  ufoBoss.add(ufoBeam);
  ufoBoss.position.set(2, 22, 14);
  ufoBoss.visible = false;
  scene.add(ufoBoss);

  // Firulais (perrito amigable)
  const fGroup = new THREE.Group();
  const mFur = new THREE.MeshLambertMaterial({ color: 0xd4a373 });
  const mEar = new THREE.MeshLambertMaterial({ color: 0x8d5b3e });
  const fBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.9), mFur);
  fBody.position.y = 0.45;
  fBody.castShadow = true;
  fGroup.add(fBody);
  const fHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.44), mFur);
  fHead.position.set(0, 0.72, 0.46);
  fGroup.add(fHead);
  [-0.18, 0.18].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.12), mEar);
    ear.position.set(ex, 0.82, 0.42);
    fGroup.add(ear);
  });
  [[-0.16, 0.3], [0.16, 0.3], [-0.16, -0.3], [0.16, -0.3]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), mEar);
    leg.position.set(lx, 0.15, lz);
    fGroup.add(leg);
  });
  const fTail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.1), mFur);
  fTail.position.set(0, 0.68, -0.48);
  fTail.rotation.x = -0.6;
  fGroup.add(fTail);
  fGroup.position.set(-6, 0, 26);
  scene.add(fGroup);
  firulais = {
    mesh: fGroup,
    tail: fTail,
    tag: makeTag(fGroup, 'Firulais', '🐶'),
    pos: new THREE.Vector3(-6, 0, 26),
    following: false,
    petCooldown: 0
  };
}
// === FIN DE PARTE 5 DE 7 DE JS/MAPA.JS — PEGA LA PARTE 6 JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAPA.JS (EDICIÓN UNIFICADA v8)
// PARTE 6 DE 7: FORTALEZA VOLCÁNICA DEL INFRAMUNDO, SEÑOR DEMONIO (1,850 HP),
//               RESPALDO DE EMERGENCIA Y CONSTRUCTOR MAESTRO buildCampus()
// =================================================================================================

// ==================== 16. FORTALEZA VOLCÁNICA DEL INFRAMUNDO Y SEÑOR DEMONIO ====================
function buildInfernalFortress() {
  const hX = 240;
  const hZ = 0;

  // Mar de lava texturizado
  hellLavaMesh = new THREE.Mesh(new THREE.PlaneGeometry(165, 165), MAP_MATS.lava);
  hellLavaMesh.rotation.x = -Math.PI / 2;
  hellLavaMesh.position.set(hX, -0.35, hZ);
  scene.add(hellLavaMesh);

  // Burbujas brillantes de magma y 6 géiseres eruptivos
  const bubMat = new THREE.MeshBasicMaterial({ color: 0xff9f1c });
  hellLavaBubbles.length = 0;
  for (let i = 0; i < 16; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.9 + Math.random() * 0.9, 8, 8), bubMat);
    b.position.set(hX + (Math.random() - 0.5) * 95, -0.25, hZ + (Math.random() - 0.5) * 95);
    scene.add(b);
    hellLavaBubbles.push({ mesh: b, phase: Math.random() * 6.28 });
  }

  hellGeysers.length = 0;
  [
    [hX - 18, hZ - 14], [hX + 18, hZ - 14],
    [hX - 24, hZ + 28], [hX + 24, hZ + 28],
    [hX - 22, hZ - 36], [hX + 22, hZ - 36]
  ].forEach(([gx, gz], idx) => {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 1.4, 12, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff5400, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    col.position.set(gx, 4, gz);
    scene.add(col);
    hellGeysers.push({ mesh: col, phase: idx * 1.15 });
  });

  // Plataformas sólidas de obsidiana con bordes rojos
  const mHellTrim = new THREE.MeshLambertMaterial({ color: 0x9d0208 });
  function addHellPlatform(px, pz, w, d) {
    const plat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.85, d), MAP_MATS.obsidian);
    plat.position.set(px, -0.1, pz);
    plat.receiveShadow = true;
    scene.add(plat);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.20, d + 0.35), mHellTrim);
    rim.position.set(px, 0.25, pz);
    scene.add(rim);
    addWalkable(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, () => 0.34);
  }
  addHellPlatform(hX, hZ + 12, 36, 36);
  addHellPlatform(hX, hZ - 15, 12, 24);
  addHellPlatform(hX, hZ - 35, 30, 24);
  addHellPlatform(hX - 24, hZ + 12, 18, 9);
  addHellPlatform(hX - 37, hZ + 12, 14, 14);
  addHellPlatform(hX + 24, hZ + 12, 18, 9);
  addHellPlatform(hX + 37, hZ + 12, 14, 14);

  // Pilares de obsidiana con fuego volumétrico
  hellTorches.length = 0;
  [
    [hX - 15, hZ + 26], [hX + 15, hZ + 26],
    [hX - 15, hZ - 3], [hX + 15, hZ - 3],
    [hX - 13, hZ - 44], [hX + 13, hZ - 44]
  ].forEach(([tx, tz]) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.8, 1.6), MAP_MATS.obsidian);
    pil.position.set(tx, 2.9, tz);
    scene.add(pil);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), new THREE.MeshLambertMaterial({ color: 0xe9ecef }));
    skull.position.set(tx, 5.4, tz);
    scene.add(skull);
    const fl = spawnVolumetricFire(tx, 5.9, tz, 0.95);
    hellTorches.push(fl);
  });

  // Trono monumental del Señor Demonio
  const throneG = new THREE.Group();
  const tBase = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.4, 4.5), MAP_MATS.obsidian);
  tBase.position.y = 0.7;
  throneG.add(tBase);
  const tBack = new THREE.Mesh(new THREE.BoxGeometry(5.2, 7.6, 1.2), MAP_MATS.obsidian);
  tBack.position.set(0, 4.4, -1.6);
  throneG.add(tBack);
  [-2.6, 2.6].forEach(ox => {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.4, 6), new THREE.MeshBasicMaterial({ color: 0xff4800 }));
    sp.position.set(ox, 8.6, -1.6);
    throneG.add(sp);
  });
  throneG.position.set(hX, 0.34, hZ - 44.5);
  scene.add(throneG);

  // Cadenas colosales tendidas hacia el trono
  const chainM = new THREE.MeshStandardMaterial({ color: 0x2b1d24, metalness: 0.75, roughness: 0.35 });
  [-1, 1].forEach(side => {
    for (let k = 0; k < 10; k++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.16, 6, 12), chainM);
      link.position.set(
        hX + side * (12 + k * 2.2),
        14 - Math.sin((k / 10) * Math.PI) * 5.2,
        hZ - 26 - k * 1.4
      );
      link.rotation.y = (k % 2) * Math.PI / 2;
      scene.add(link);
    }
  });

  // 3 Boletas Perdidas del Expediente Guinda
  hellSouls.length = 0;
  [[hX - 37, hZ + 12], [hX + 37, hZ + 12], [hX, hZ - 41]].forEach(([sx, sz], idx) => {
    const sg = new THREE.Group();
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 1.15, 10), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
    scroll.rotation.z = Math.PI / 4;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.80, 0.07, 8, 22), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    sg.add(scroll, halo);
    sg.position.set(sx, 1.55, sz);
    scene.add(sg);
    const tag = makeTag(sg, `Boleta Perdida #${idx + 1}`, '📜');
    hellSouls.push({ mesh: sg, tag, pos: new THREE.Vector3(sx, 0.34, sz), collected: false });
  });

  // Portales de entrada y regreso
  hellPortalReturn = new THREE.Group();
  const rRing = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.22, 12, 26), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
  const rCore = new THREE.Mesh(
    new THREE.CircleGeometry(1.35, 22),
    new THREE.MeshBasicMaterial({ color: 0x06d6a0, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  );
  hellPortalReturn.add(rRing, rCore);
  hellPortalReturn.position.set(hX, 2.0, hZ + 25);
  scene.add(hellPortalReturn);
  makeTag(hellPortalReturn, 'Volver al CBTIS 011', '🌀');

  hellPortalCampus = new THREE.Group();
  const cRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.22, 12, 24), new THREE.MeshBasicMaterial({ color: 0xff5400 }));
  const cCore = new THREE.Mesh(
    new THREE.CircleGeometry(1.28, 20),
    new THREE.MeshBasicMaterial({ color: 0xd00000, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
  );
  hellPortalCampus.add(cRing, cCore);
  hellPortalCampus.position.set(-28, 1.9, -45);
  scene.add(hellPortalCampus);
  makeTag(hellPortalCampus, 'Portal al Infierno', '🔥');

  // 3 Demonios Alados Menores (Guardias del Puente)
  hellImps.length = 0;
  [
    new THREE.Vector3(hX - 11, 0.34, hZ + 6),
    new THREE.Vector3(hX + 11, 0.34, hZ + 6),
    new THREE.Vector3(hX, 0.34, hZ - 14)
  ].forEach((ip, idx) => {
    const impProf = {
      name: `Demonio Guardia #${idx + 1}`,
      isBully: true, hasHoodie: false, poloColor: '#6a040f', skinColor: '#d00000', scale: 0.94
    };
    const im = buildCharMesh(impProf);
    const hornM = new THREE.MeshBasicMaterial({ color: 0xffbe0b });
    [-0.17, 0.17].forEach(hx => {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 6), hornM);
      h.position.set(hx, 0.44, 0.05);
      im.headG.add(h);
    });
    im.root.position.copy(ip);
    const tag = makeTag(im.root, `Demonio Guardia #${idx + 1}`, '👿');
    scene.add(im.root);
    hellImps.push({ mesh: im, tag, pos: ip.clone(), hp: 135, alive: true, atkCD: 0.95 + idx * 0.35 });
  });

  // SEÑOR DEMONIO DEL EXTRAORDINARIO (1,850 HP • 5 FASES unificado con main.js v8)
  const dProf = {
    name: 'Señor Demonio del Extraordinario',
    isBully: true, hasHoodie: true, hoodieColor: '#240008', skinColor: '#9d0208',
    buildW: 1.52, scale: 1.65
  };
  const dm = buildCharMesh(dProf);
  const obsidianArmM = new THREE.MeshStandardMaterial({ color: 0x160509, metalness: 0.72, roughness: 0.32 });
  const magmaGlowM = new THREE.MeshBasicMaterial({ color: 0xff6d00 });

  [-0.78, 0.78].forEach(sx => {
    const paul = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), obsidianArmM);
    paul.position.set(sx, 0.78, 0);
    dm.upper.add(paul);
    const spk = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 5), magmaGlowM);
    spk.position.set(sx * 1.15, 1.05, 0);
    spk.rotation.z = -Math.sign(sx) * 0.55;
    dm.upper.add(spk);
  });
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), magmaGlowM);
  chestCore.position.set(0, 0.45, 0.32);
  dm.upper.add(chestCore);

  [-1, 1].forEach(s => {
    const hBig = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.75, 7), obsidianArmM);
    hBig.position.set(s * 0.28, 0.52, 0.04);
    hBig.rotation.z = -s * 0.48;
    dm.headG.add(hBig);
    const hTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.46, 6), magmaGlowM);
    hTip.position.set(s * 0.48, 0.85, -0.06);
    hTip.rotation.z = -s * 0.15;
    dm.headG.add(hTip);
  });

  const dPos = new THREE.Vector3(hX, 0.34, hZ - 35);
  dm.root.position.copy(dPos);
  const dTag = makeTag(dm.root, 'Señor Demonio (5 Fases)', '👹');
  dTag.position.y = 3.55;
  scene.add(dm.root);
  hellDemon = { mesh: dm, tag: dTag, pos: dPos, hp: 1850, maxHp: 1850, alive: true, phase: 1, timer: 1.4, ringCD: 4.5 };
}

function buildEmergencyCampusBackdrop() {
  if (scene.userData.cbtisEmergencyBackdrop) return;
  scene.userData.cbtisEmergencyBackdrop = true;

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshLambertMaterial({ color: 0xc9ad83 })
  );
  ground.name = 'CBTIS emergency ground';
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.12;
  ground.receiveShadow = true;
  scene.add(ground);

  const buildings = [
    { x: -23, z: 47, w: 18, d: 12, h: 8, color: 0x7b1e32 },
    { x: 0, z: 32, w: 22, d: 14, h: 10, color: 0xe4d8bd },
    { x: 25, z: 48, w: 18, d: 12, h: 8, color: 0xd8b62e },
    { x: 0, z: 65, w: 44, d: 1.2, h: 5.5, color: 0xeee8d5 }
  ];
  buildings.forEach((spec, index) => {
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w, spec.h, spec.d),
      new THREE.MeshLambertMaterial({ color: spec.color })
    );
    building.name = `CBTIS emergency building ${index + 1}`;
    building.position.set(spec.x, spec.h / 2, spec.z);
    building.castShadow = true;
    building.receiveShadow = true;
    scene.add(building);
  });
}

function buildCampus() {
  const failures = [];
  const stages = [
    ['calles y exterior', buildRoadsAndExterior],
    ['jardines de Sonora', buildSonoraNatureAndGardens],
    ['entrada y Gran Domo', buildCoreCampusArchitecture],
    ['aulas y cafetería', buildAcademicAndCafeBlock],
    ['deportes y skatepark', buildSportsAndSkatepark],
    ['jardín central', buildRapStageAndCentralGarden],
    ['edificios norte y este', buildEastAndNorthBuildings],
    ['Plaza Dila', buildPlazaDilaExpanded],
    ['cielo y Firulais', buildTreesSkyUfoAndFirulais],
    ['Inframundo', buildInfernalFortress]
  ];

  stages.forEach(([label, build]) => {
    try {
      build();
    } catch (error) {
      failures.push({ label, error });
      console.error(`[CBTIS 011] Falló la zona "${label}"; continúo cargando las demás.`, error);
    }
  });

  if (failures.length) {
    buildEmergencyCampusBackdrop();
    window.CBTIS_MAP_BUILD_ERRORS = failures.map(entry => entry.label);
    console.error('[CBTIS 011] Zonas del mapa con errores:', window.CBTIS_MAP_BUILD_ERRORS);
  } else {
    window.CBTIS_MAP_BUILD_ERRORS = [];
  }

  mapExtrasStarted = true;
  return failures.length === 0;
}
// === FIN DE PARTE 6 DE 7 DE JS/MAPA.JS — PEGA LA PARTE 7 (FINAL) JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAPA.JS (EDICIÓN UNIFICADA v8)
// PARTE 7 DE 7 (FINAL): LUCES POR DISTANCIA, BUCLE AMBIENTAL updateMapExtras()
//                       Y FASES DEL SEÑOR DEMONIO CON POOL DE PROYECTILES
// =================================================================================================

// ==================== 17. OPTIMIZACIÓN DE LUCES POR DISTANCIA ====================
let distanceManagedLights = [];
let distanceLightScanTimer = 0;
let distanceLightUpdateTimer = 0;
const _distanceLightWorldPos = new THREE.Vector3();

function updateDistanceManagedLights(dt) {
  if (typeof state === 'undefined' || !state.started) return;

  distanceLightScanTimer -= dt;
  if (distanceLightScanTimer <= 0) {
    distanceLightScanTimer = 4.0;
    const knownLights = new Set(distanceManagedLights.map(entry => entry.light));
    scene.traverse(object => {
      if (object.isPointLight && object.distance > 0 && !object.userData.skipDistanceCull && !knownLights.has(object)) {
        distanceManagedLights.push({ light: object, wasCulled: false, restoreVisible: true });
      }
    });
    distanceManagedLights = distanceManagedLights.filter(entry => entry.light.parent);
  }

  distanceLightUpdateTimer -= dt;
  if (distanceLightUpdateTimer > 0) return;
  distanceLightUpdateTimer = 0.65;

  const focus = (typeof player !== 'undefined' && player.pos) ? player.pos : camera.position;
  const fx = focus.x;
  const fy = focus.y;
  const fz = focus.z;

  for (let i = 0; i < distanceManagedLights.length; i++) {
    const entry = distanceManagedLights[i];
    const light = entry.light;
    light.getWorldPosition(_distanceLightWorldPos);
    const dx = _distanceLightWorldPos.x - fx;
    const dy = _distanceLightWorldPos.y - fy;
    const dz = _distanceLightWorldPos.z - fz;
    const safeRange = light.distance + Math.max(8, light.distance * 0.05);
    const inRange = (dx * dx + dy * dy + dz * dz) <= safeRange * safeRange;

    if (!inRange && light.visible && !entry.wasCulled) {
      entry.restoreVisible = light.visible;
      entry.wasCulled = true;
      light.visible = false;
    } else if (inRange && entry.wasCulled) {
      light.visible = entry.restoreVisible;
      entry.wasCulled = false;
    }
  }
}

// ==================== 18. BUCLE AMBIENTAL DEL MAPA (updateMapExtras) ====================
function updateMapExtras(dt, t) {
  if (!Number.isFinite(dt) || !Number.isFinite(t)) return;
  updateDistanceManagedLights(dt);

  const inOtherDim = typeof state !== 'undefined' && !!(state.inHell || state.inMoon || state.inMoleTunnel);

  if (!inOtherDim) {
    // Orbes y anillos de Easter Eggs interiores
    for (let i = 0; i < mapAnimProps.length; i++) {
      const p = mapAnimProps[i];
      p.orb.rotation.y = t * 2.2 + p.phase;
      p.orb.rotation.x = Math.sin(t * 1.5 + p.phase) * 0.35;
      p.orb.position.y = p.baseY + Math.sin(t * 3.0 + p.phase) * 0.14;
      p.ring.rotation.x = t * 1.7 + p.phase;
      p.ring.rotation.y = t * 1.2;
      p.ring.position.y = p.orb.position.y;
    }

    // Ventiladores de techo, platos de DJ y hélices de Mini-Splits
    for (let i = 0; i < ceilingFans.length; i++) ceilingFans[i].rotation.y += dt * 4.8;
    for (let i = 0; i < acFanBlades.length; i++) acFanBlades[i].rotation.z -= dt * 13.5;

    // Chorros parabólicos de la fuente ornamental
    for (let i = 0; i < fountainDrops.length; i++) {
      const d = fountainDrops[i];
      const u = (t * 1.65 + i * 0.17) % 1;
      const ang = i * 0.85;
      d.position.set(
        Math.cos(ang) * u * 1.4,
        1.2 + Math.sin(u * Math.PI) * 1.42,
        Math.sin(ang) * u * 1.4
      );
    }

    // Neones y luces parpadeantes (Billar, Tarima, Cerro de la Campana)
    for (let i = 0; i < neonMeshes.length; i++) {
      neonMeshes[i].opacity = 0.68 + Math.sin(t * 5.5 + i * 1.3) * 0.28;
    }

    // Bocinas palpitando al ritmo (95 BPM)
    const beatPulse = 1.0 + Math.pow(Math.max(0, Math.sin(t * 9.8)), 4) * 0.22;
    for (let i = 0; i < boomboxSpeakers.length; i++) {
      boomboxSpeakers[i].scale.set(beatPulse, 1, beatPulse);
    }

    // Semáforos reales de Hermosillo (ciclo 12s: 5.5s verde, 1.5s amarillo, 5s rojo)
    for (let i = 0; i < trafficSignals.length; i++) {
      const sig = trafficSignals[i];
      const cyc = (t + sig.offset) % 12;
      sig.mGrn.color.setHex(cyc < 5.5 ? 0x06d6a0 : 0x053d22);
      sig.mYel.color.setHex(cyc >= 5.5 && cyc < 7.0 ? 0xffd166 : 0x453506);
      sig.mRed.color.setHex(cyc >= 7.0 ? 0xff003c : 0x40050a);
    }

    // Halcones planeando en círculos sobre el campus
    for (let i = 0; i < skyHawks.length; i++) {
      const h = skyHawks[i];
      const ang = t * h.spd + h.phase;
      h.group.position.set(
        Math.cos(ang) * h.radius,
        h.height + Math.sin(t * 1.4 + h.phase) * 1.6,
        Math.sin(ang) * h.radius
      );
      h.group.rotation.y = -ang;
      const flap = Math.sin(t * 6.5 + h.phase) * 0.42;
      h.wL.rotation.z = flap;
      h.wR.rotation.z = -flap;
    }

    // Relámpagos reales durante clima "Tormenta Eléctrica"
    if (weatherMode === 3) {
      stormThunderTimer -= dt;
      if (stormThunderTimer <= 0) {
        stormThunderTimer = 5.5 + Math.random() * 7.5;
        stormFlashLight.intensity = 3.8;
        if (typeof audio !== 'undefined' && audio.playHellThunder) audio.playHellThunder();
      } else if (stormFlashLight.intensity > 0) {
        stormFlashLight.intensity = Math.max(0, stormFlashLight.intensity - 12 * dt);
      }
    } else if (stormFlashLight.intensity > 0) {
      stormFlashLight.intensity = 0;
    }

    // Camión Urbano Línea 4
    if (cityBus) {
      if (cityBus.stopTimer > 0) {
        cityBus.stopTimer -= dt;
      } else {
        cityBus.x += cityBus.spd * dt;
        if (Math.abs(cityBus.x - 26) < 0.35 && !cityBus.stoppedOnce) {
          cityBus.stopTimer = 4.5;
          cityBus.stoppedOnce = true;
        }
        if (cityBus.x > 132) {
          cityBus.x = -132;
          cityBus.stoppedOnce = false;
        }
        cityBus.group.position.x = cityBus.x;
      }
    }
  } else if (stormFlashLight.intensity > 0) {
    stormFlashLight.intensity = 0;
  }

  // Lava viva, burbujas y géiseres del Inframundo
  if (typeof state !== 'undefined' && state.inHell) {
    if (typeof texLava !== 'undefined') {
      texLava.offset.x = (t * 0.03) % 1;
      texLava.offset.y = (t * 0.02) % 1;
    }
    for (let i = 0; i < hellLavaBubbles.length; i++) {
      const b = hellLavaBubbles[i];
      const s = 0.45 + Math.max(0, Math.sin(t * 2.8 + b.phase)) * 1.1;
      b.mesh.scale.set(s, s * 0.65, s);
    }
    for (let i = 0; i < hellGeysers.length; i++) {
      const g = hellGeysers[i];
      const erupt = Math.max(0.12, Math.pow(Math.max(0, Math.sin(t * 1.6 + g.phase)), 3));
      g.mesh.scale.set(0.6 + erupt * 0.8, erupt * 1.35, 0.6 + erupt * 0.8);
      g.mesh.position.y = erupt * 5.2;
    }
    updateDemonFourPhases(dt, t);
  } else if (demonBossState.auraMesh) {
    demonBossState.auraMesh.visible = false;
  }
}

// ==================== 19. ATAQUES ADICIONALES DE FASE DEL SEÑOR DEMONIO (CON POOL) ====================
const demonBossState = {
  novaCD: 5.0,
  meteorCD: 4.0,
  spiralCD: 3.5,
  summonedP3: false,
  auraMesh: null
};

function ensureDemonAuraMesh() {
  if (demonBossState.auraMesh || typeof scene === 'undefined') return;
  const aura = new THREE.Mesh(
    new THREE.RingGeometry(1.8, 3.0, 28),
    new THREE.MeshBasicMaterial({ color: 0xff4800, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.visible = false;
  scene.add(aura);
  demonBossState.auraMesh = aura;
}

function updateDemonFourPhases(dt, elapsed) {
  if (typeof state === 'undefined' || !state.inHell || typeof hellDemon === 'undefined' || !hellDemon || !hellDemon.alive) {
    if (demonBossState.auraMesh) demonBossState.auraMesh.visible = false;
    return;
  }
  if (typeof cine !== 'undefined' && cine.active) return;

  ensureDemonAuraMesh();

  const dist = player.pos.distanceTo(hellDemon.pos);
  const phase = hellDemon.phase || 1;
  if (demonBossState.auraMesh) {
    demonBossState.auraMesh.visible = true;
    demonBossState.auraMesh.position.set(hellDemon.pos.x, 0.42, hellDemon.pos.z);
    demonBossState.auraMesh.scale.setScalar(1.0 + Math.sin(elapsed * 7) * 0.14 + (phase - 1) * 0.2);
  }

  if (dist >= 26) return;

  const bh = document.getElementById('boss-hud');
  if (bh && !bh.classList.contains('active')) {
    bh.classList.add('active');
    const bt = document.getElementById('boss-title');
    if (bt) bt.textContent = `👹 SEÑOR DEMONIO (FASE ${phase}/5 • ${hellDemon.maxHp} HP)`;
    if (typeof updateBossBar === 'function') updateBossBar(hellDemon.hp, hellDemon.maxHp);
  }

  const eDt = (state.chronoTimer || 0) > 0 ? dt * 0.25 : dt;

  // Fase 3: revivir hasta 2 guardias una sola vez como refuerzos
  if (phase >= 3 && !demonBossState.summonedP3) {
    demonBossState.summonedP3 = true;
    let revived = 0;
    hellImps.forEach(imp => {
      if (!imp.alive && revived < 2) {
        imp.alive = true;
        imp.hp = 120;
        imp.mesh.root.visible = true;
        imp.pos.set(240 + (revived === 0 ? -7 : 7), 0.34, -30);
        imp.mesh.root.position.copy(imp.pos);
        revived++;
      }
    });
  }

  if (phase >= 2) {
    demonBossState.meteorCD -= eDt;
    if (demonBossState.meteorCD <= 0) {
      demonBossState.meteorCD = phase >= 4 ? 2.6 : 4.4;
      if (typeof hellSys !== 'undefined' && typeof hellSys.spawnMeteor === 'function') {
        hellSys.spawnMeteor(player.pos.clone());
      }
    }
  }

  if (phase >= 3) {
    demonBossState.novaCD -= eDt;
    if (demonBossState.novaCD <= 0) {
      demonBossState.novaCD = phase >= 4 ? 3.8 : 5.6;
      if (typeof spawnShockwave3D === 'function') spawnShockwave3D(hellDemon.pos, 0xff4800, 14, 0.52);
      if (typeof audio !== 'undefined' && audio.playShockwave) audio.playShockwave();
      if (dist < 11.5 && player.pos.y < 1.3 && player.dashTimer <= 0 && typeof damagePlayer === 'function') {
        damagePlayer(22, hellDemon.pos);
      }
    }
  }

  if (phase >= 4) {
    demonBossState.spiralCD -= eDt;
    if (demonBossState.spiralCD <= 0) {
      demonBossState.spiralCD = phase >= 5 ? 2.1 : 2.8;
      const originY = hellDemon.pos.y + 2.2;
      for (let k = 0; k < 6; k++) {
        const ang = elapsed * 2 + (k / 6) * Math.PI * 2;
        const m = (typeof acquireProjectileMesh === 'function')
          ? acquireProjectileMesh('demon-spiral:0xffd166', () => new THREE.Mesh(
              new THREE.SphereGeometry(0.4, 8, 8),
              new THREE.MeshBasicMaterial({ color: 0xffd166 })
            ))
          : new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
        m.position.set(hellDemon.pos.x, originY, hellDemon.pos.z);
        scene.add(m);
        if (typeof enemyProjectiles !== 'undefined') {
          enemyProjectiles.push({
            mesh: m,
            origin: hellDemon.pos.clone(),
            vel: new THREE.Vector3(Math.cos(ang) * 16, 0, Math.sin(ang) * 16),
            dmg: 18,
            life: 3.2,
            nearMissAwarded: false
          });
        }
      }
    }
  }
}
// =================================================================================================
// FIN DE JS/MAPA.JS — EDICIÓN UNIFICADA v8 (PARTES 1 A 7 COMPLETAS)
// =================================================================================================