// Kebun — Malaysian farm sim. Rendering (three.js, PS1 style) + simulation + UI.
(async function () {
  const $ = id => document.getElementById(id);
  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  } catch (e) {
    $('regions').textContent = 'Could not load three.js from the CDN — an internet connection is needed.';
    return;
  }
  const F = window.FARM, C = F.CROPS, E = F.ECON;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ───────────────────────── renderer: low-res target + dither pass ─────────────────────────
  const LOW_H = 480;
  const canvas = $('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
  const scene = new THREE.Scene();
  const SKY = new THREE.Color(0xc4e2f2);
  scene.background = SKY.clone();
  scene.fog = new THREE.Fog(scene.background.getHex(), 400, 900);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
  const ISO_AZ = Math.PI / 4, ISO_EL = 0.6155;                 // 45° round, 35.26° down: true isometric
  const view = { x: 0, z: -13, size: 12, aspect: 1 };           // what the camera looks at, and half the screen height in squares
  function placeCam() {
    view.x = Math.max(-34, Math.min(34, view.x)); view.z = Math.max(-26, Math.min(22, view.z));
    cam.position.set(view.x + Math.sin(ISO_AZ) * Math.cos(ISO_EL) * 200, Math.sin(ISO_EL) * 200, view.z + Math.cos(ISO_AZ) * Math.cos(ISO_EL) * 200);
    cam.lookAt(view.x, 0, view.z);
    cam.left = -view.size * view.aspect; cam.right = view.size * view.aspect; cam.top = view.size; cam.bottom = -view.size;
    cam.updateProjectionMatrix();
  }
  function pan(dx, dy) {                                       // move the view by a distance measured on screen, in squares
    const k = dy / Math.sin(ISO_EL);
    view.x += Math.cos(ISO_AZ) * dx + Math.sin(ISO_AZ) * k; view.z += -Math.sin(ISO_AZ) * dx + Math.cos(ISO_AZ) * k;
    placeCam();
  }
  const snap = { value: new THREE.Vector2(240, 135) };

  const postMat = new THREE.ShaderMaterial({
    uniforms: { tex: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tex; varying vec2 vUv;
      void main(){
        vec3 c = pow(texture2D(tex, vUv).rgb, vec3(1.0 / 2.2));
        c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 1.18);          // richer colour
        c = (c - 0.5) * 1.06 + 0.5;                                          // a touch of contrast
        c *= 1.0 - 0.28 * pow(length(vUv - 0.5) * 1.25, 2.6);                // soft vignette
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`,
    depthTest: false
  });
  const postScene = new THREE.Scene();
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
  const postCam = new THREE.Camera();
  let rt = null;
  function resize() {
    const a = innerWidth / innerHeight, w = Math.max(2, Math.round(LOW_H * a));
    renderer.setSize(w, LOW_H, false);
    if (rt) rt.dispose();
    rt = new THREE.WebGLRenderTarget(w, LOW_H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    postMat.uniforms.tex.value = rt.texture;
    snap.value.set(w / 2, LOW_H / 2);
    view.aspect = a; placeCam();
  }
  addEventListener('resize', resize);

  // ───────────────────────── materials & code-painted 64px textures ─────────────────────────
  function tex(paint) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    paint(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function speckle(g, base, cols, n, size = 2) {
    g.fillStyle = base; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[i % cols.length];
      g.fillRect(Math.floor(rand(0, 64)), Math.floor(rand(0, 64)), size, size);
    }
  }
  const T = {
    grass: tex(g => speckle(g, '#4f9a3a', ['#5fb04a', '#3f8530', '#6cc058', '#458f33'], 500)),
    scrub: tex(g => speckle(g, '#5d8f3a', ['#7aa64a', '#4a7a2e', '#8fb25a', '#6b7f3a'], 400, 3)),
    soil: tex(g => { speckle(g, '#8a5f38', ['#7a5230', '#9a6c42', '#6e4829'], 300); g.fillStyle = '#5e3d22'; for (let y = 4; y < 64; y += 8) g.fillRect(0, y, 64, 2); }),
    wet: tex(g => { speckle(g, '#5a3c24', ['#4c311c', '#684830', '#44291a'], 300); g.fillStyle = '#3a2414'; for (let y = 4; y < 64; y += 8) g.fillRect(0, y, 64, 2); }),
    water: tex(g => speckle(g, '#5f8794', ['#7fa6b0', '#547a86', '#9cc0c6', '#6a5a3c'], 260, 3)),
    wood: tex(g => { speckle(g, '#8a5a2b', ['#7a4d22', '#9a6833'], 200); g.fillStyle = '#5a3816'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 1); }),
    path: tex(g => speckle(g, '#c2a070', ['#b08e60', '#d0b080', '#a88458'], 260, 3)),
    zinc: tex(g => { speckle(g, '#9a6a5a', ['#8a5a4c', '#a87868', '#7c5044'], 200); g.fillStyle = '#6c4238'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 2, 64); })
  };
  T.grass.repeat.set(100, 100);
  T.dirt = tex(g => { speckle(g, '#e8e0d4', ['#d4cabc', '#f4eee4', '#c8bcae'], 300); g.fillStyle = '#b8ac9c'; for (let y = 4; y < 64; y += 8) g.fillRect(0, y, 64, 2); });

  const matCache = new Map();
  function ps1(m) {
    m.onBeforeCompile = s => {
      s.uniforms.uSnap = snap;
      s.vertexShader = 'uniform vec2 uSnap;\n' + s.vertexShader.replace('#include <project_vertex>',
        `#include <project_vertex>
        { vec4 sp = gl_Position; sp.xyz /= sp.w; sp.xy = floor(sp.xy * uSnap + 0.5) / uSnap; sp.xyz *= sp.w; gl_Position = sp; }`);
    };
    return m;
  }
  function lam(col, map) {
    const key = col + '|' + (map ? map.id : '');
    if (!matCache.has(key)) matCache.set(key, ps1(new THREE.MeshLambertMaterial({ color: col, map: map || null, flatShading: true })));
    return matCache.get(key);
  }
  // bumps a shape in and out so foliage, rocks and hills are not perfect spheres/cones
  function lumpy(geo, amt, f) {
    const a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
      const k = 1 + amt * (Math.sin(x * f * 1.7 + y * f * 2.3) * Math.cos(z * f * 1.9 + x * f * 1.1) + 0.5 * Math.sin(y * f * 2.9 + z * f * 1.3));
      a.setXYZ(i, x * k, y * k, z * k);
    }
    return geo;
  }
  // a leaf blade: runs from 0 to 1 along x, tapers to a point, folds along the midrib and droops
  function frondGeo() {
    const geo = new THREE.BoxGeometry(1, 1, 1, 5, 1, 2).translate(0.5, 0, 0), a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), z = a.getZ(i) * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * x)), 0.6);
      a.setXYZ(i, x, a.getY(i) + Math.abs(z) * 4 - 7 * x * x, z);
    }
    return geo;
  }
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1),
    ico: new THREE.IcosahedronGeometry(1, 1),
    leaf: lumpy(new THREE.IcosahedronGeometry(1, 2), 0.16, 2.2),
    rock: lumpy(new THREE.IcosahedronGeometry(1, 1), 0.22, 1.6),
    hill: lumpy(new THREE.ConeGeometry(1, 1, 14, 4), 0.12, 2.5),
    frond: frondGeo(),
    cone4: new THREE.ConeGeometry(1, 1, 4),
    cone6: new THREE.ConeGeometry(1, 1, 6, 2),
    cone8: new THREE.ConeGeometry(1, 1, 8),
    cone12: new THREE.ConeGeometry(1, 1, 12),
    cyl: new THREE.CylinderGeometry(0.82, 1, 1, 8, 2),
    prism: new THREE.CylinderGeometry(1, 1, 1, 3),
    disc: new THREE.CylinderGeometry(1, 1, 1, 16),
    oct: new THREE.OctahedronGeometry(1, 0)
  };

  function mk(parent, geo, col, s, p, r, map) {
    const m = new THREE.Mesh(geo, lam(col, map));
    m.scale.set(s[0], s[1], s[2]); m.position.set(p[0], p[1], p[2]);
    if (r) m.rotation.set(r[0], r[1], r[2]);
    m.castShadow = true;
    parent.add(m); return m;
  }
  // radiating leaves: tilt > 0 lifts the tip, tilt < 0 droops it
  function fronds(parent, n, y, len, w, col, tilt, alt = 0) {
    for (let k = 0; k < n; k++) {
      const piv = new THREE.Group();
      piv.position.y = y; piv.rotation.set(0, k / n * Math.PI * 2, tilt + (k % 2 ? alt : 0));
      mk(piv, G.frond, col, [len, 0.05, w], [0, 0, 0]);
      parent.add(piv);
    }
  }
  const fruit = m => { m.userData.fruit = true; return m; };

  // ───────────────────────── crop models (one plant each, built at the origin) ─────────────────────────
  let seed = 1;
  const sr = (a, b) => { seed = (seed * 1664525 + 1013904223) >>> 0; return a + seed / 4294967296 * (b - a); };
  const BUILD = {
    kangkung(g) { mk(g, G.leaf, 0x3fa03a, [0.42, 0.2, 0.42], [0, 0.2, 0]); },
    corn(g) {
      mk(g, G.cyl, 0x6aa83a, [0.05, 1.6, 0.05], [0, 0.8, 0]);
      for (let k = 0; k < 4; k++) mk(g, G.frond, 0x4f9a34, [0.6, 0.04, 0.16], [0, 0.55 + k * 0.28, 0], [0, k * 1.9, 0.55]);
      mk(g, G.cone4, 0xd8c46a, [0.06, 0.3, 0.06], [0, 1.75, 0]);
      fruit(mk(g, G.cyl, 0xf2d23c, [0.08, 0.32, 0.08], [0.12, 1.0, 0], [0, 0, -0.3]));
    },
    watermelon(g) {
      mk(g, G.leaf, 0x3f8f3a, [0.5, 0.07, 0.5], [0, 0.07, 0]);
      fruit(mk(g, G.ico, 0x1f5a2a, [0.2, 0.17, 0.27], [0.15, 0.17, -0.12]));
    },
    chili(g) {
      mk(g, G.cyl, 0x5a4a2a, [0.03, 0.4, 0.03], [0, 0.2, 0]);
      mk(g, G.leaf, 0x2f8a3a, [0.36, 0.3, 0.36], [0, 0.62, 0]);
      for (let k = 0; k < 3; k++) fruit(mk(g, G.cone4, 0xd8261c, [0.05, 0.22, 0.05], [Math.cos(k * 2.1) * 0.3, 0.45, Math.sin(k * 2.1) * 0.3], [Math.PI, 0, 0]));
    },
    padi(g) {
      for (const [x, z] of [[-0.24, -0.2], [0.22, 0.24]]) {
        const m = mk(g, G.cone6, 0x58b040, [0.2, 0.85, 0.2], [x, 0.42, z], [0, sr(0, 3), 0]);
        m.userData.ripe = lam(0xd9b94a);
      }
    },
    pineapple(g) {
      mk(g, G.cone8, 0x4d8a6a, [0.42, 0.5, 0.42], [0, 0.25, 0], [Math.PI, 0, 0]);
      fruit(mk(g, G.cyl, 0xe0a030, [0.12, 0.26, 0.12], [0, 0.6, 0]));
      fruit(mk(g, G.cone8, 0x3f8a4a, [0.11, 0.2, 0.11], [0, 0.83, 0]));
    },
    banana(g) {
      mk(g, G.cyl, 0x9ab85a, [0.14, 1.8, 0.14], [0, 0.9, 0]);
      fronds(g, 5, 1.8, 1.3, 0.42, 0x3f9a3a, 0.35, -0.7);
      fruit(mk(g, G.box, 0xf0d040, [0.22, 0.45, 0.22], [0.26, 1.35, 0]));
    },
    papaya(g) {
      mk(g, G.cyl, 0x8a8060, [0.09, 1.7, 0.09], [0, 0.85, 0]);
      fronds(g, 6, 1.75, 0.85, 0.36, 0x4a9a3a, 0.15, -0.5);
      for (let k = 0; k < 3; k++) fruit(mk(g, G.ico, 0xe09030, [0.11, 0.17, 0.11], [Math.cos(k * 2.1) * 0.16, 1.45, Math.sin(k * 2.1) * 0.16]));
    },
    coconut(g) {
      mk(g, G.cyl, 0x8a7a5a, [0.14, 3.2, 0.14], [0, 1.6, 0]);
      fronds(g, 7, 3.2, 1.5, 0.3, 0x3a8a34, -0.15, -0.5);
      for (let k = 0; k < 3; k++) fruit(mk(g, G.ico, 0x6a8a2a, [0.15, 0.15, 0.15], [Math.cos(k * 2.1) * 0.22, 3.0, Math.sin(k * 2.1) * 0.22]));
    },
    oilpalm(g) {
      mk(g, G.cyl, 0x5a4026, [0.22, 1.5, 0.22], [0, 0.75, 0]);
      fronds(g, 8, 1.5, 1.5, 0.3, 0x2f7a2e, 0.35, -0.75);
      for (let k = 0; k < 3; k++) fruit(mk(g, G.ico, 0xb0401c, [0.17, 0.17, 0.17], [Math.cos(k * 2.1) * 0.3, 1.35, Math.sin(k * 2.1) * 0.3]));
    },
    rubber(g) {
      mk(g, G.cyl, 0x9a9488, [0.11, 2.6, 0.11], [0, 1.3, 0]);
      mk(g, G.leaf, 0x3a8a3a, [0.85, 0.7, 0.85], [0, 3.0, 0]);
      mk(g, G.box, 0x4a3a2a, [0.03, 0.3, 0.12], [0.11, 1.0, 0], [0.5, 0, 0]);
      fruit(mk(g, G.box, 0xf4f0e0, [0.12, 0.1, 0.12], [0.16, 0.75, 0]));
    },
    durian(g) {
      mk(g, G.cyl, 0x6a4a2e, [0.25, 2.2, 0.25], [0, 1.1, 0]);
      mk(g, G.leaf, 0x2a6a2c, [1.6, 1.3, 1.6], [0, 2.9, 0], [0, 0.5, 0]);
      mk(g, G.leaf, 0x34782f, [1.05, 1.0, 1.05], [0.1, 4.0, 0], [0.4, 0, 0]);
      for (let k = 0; k < 5; k++) fruit(mk(g, G.ico, 0xa8a13a, [0.2, 0.24, 0.2], [Math.cos(k * 1.26) * 0.95, 1.95, Math.sin(k * 1.26) * 0.95]));
    }
  };
  const STEP = { banana: 2, papaya: 2, coconut: 2, oilpalm: 2, rubber: 2, durian: 3 };   // tree crops: one tree every N squares
  const TALL = { banana: 2.3, papaya: 2.2, coconut: 4, oilpalm: 2.5, rubber: 3.6, durian: 4.4 };

  // merges every mesh under `root` into one mesh per material, so a whole field is a handful of draw calls
  const flatGeo = new Map(), bv = new THREE.Vector3();
  function bake(root) {
    root.updateMatrixWorld(true);
    const buckets = new Map();
    root.traverse(o => {
      if (!o.isMesh) return;
      const key = o.material.uuid + (o.userData.fruit ? 'f' : '') + (o.userData.ripe ? 'r' : '');
      let b = buckets.get(key);
      if (!b) buckets.set(key, b = { mat: o.material, fruit: o.userData.fruit, ripe: o.userData.ripe, list: [], n: 0 });
      let g = o.geometry;
      if (g.index) { if (!flatGeo.has(g)) flatGeo.set(g, g.toNonIndexed()); g = flatGeo.get(g); }
      b.list.push([g.attributes.position, o.matrixWorld]); b.n += g.attributes.position.count;
    });
    const out = new THREE.Group();
    for (const b of buckets.values()) {
      const arr = new Float32Array(b.n * 3); let at = 0;
      for (const [p, mat] of b.list) for (let i = 0; i < p.count; i++) { bv.fromBufferAttribute(p, i).applyMatrix4(mat); arr[at++] = bv.x; arr[at++] = bv.y; arr[at++] = bv.z; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, b.mat); m.castShadow = true;
      if (b.fruit) m.userData.fruit = true;
      if (b.ripe) { m.userData.ripe = b.ripe; m.userData.green = b.mat; }
      out.add(m);
    }
    return out;
  }

  // ───────────────────────── static scenery ─────────────────────────
  const hemi = new THREE.HemisphereLight(0xd8ecff, 0x5a7a3a, 1.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe6b4, 2.6); sun.position.set(34, 58, 24); scene.add(sun);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.001;
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 170 });

  // sky dome: pale at the horizon, deeper blue overhead
  const skyGeo = new THREE.SphereGeometry(220, 16, 8), skyCol = [], TOPC = new THREE.Color(0x3f8fe0), tc = new THREE.Color();
  for (let i = 0; i < skyGeo.attributes.position.count; i++) {
    tc.copy(SKY).lerp(TOPC, clamp(skyGeo.attributes.position.getY(i) / 150, 0, 1)); skyCol.push(tc.r, tc.g, tc.b);
  }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(skyCol, 3));
  const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  scene.add(sky);
  const WHITE = new THREE.Color(1, 1, 1), OVERCAST = new THREE.Color(0.5, 0.55, 0.6);

  // clouds drift in a ring around the farm so they never block the view
  const cloudMat = ps1(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, fog: false }));
  const cloudRing = new THREE.Group(); scene.add(cloudRing); cloudRing.visible = false;   // clouds would sit between an overhead camera and the farm
  for (let k = 0; k < 11; k++) {
    const c = new THREE.Group(), a = k / 11 * Math.PI * 2 + rand(-0.2, 0.2), r = rand(80, 130);
    c.position.set(Math.cos(a) * r, rand(30, 46), Math.sin(a) * r); c.rotation.y = rand(0, 3);
    for (let j = 0; j < 3; j++) {
      const m = new THREE.Mesh(G.leaf, cloudMat);
      m.scale.set(rand(6, 10), rand(2.2, 3.4), rand(5, 8)); m.position.set(j * 6 - 6 + rand(-1, 1), rand(-0.8, 0.8), rand(-2, 2)); c.add(m);
    }
    cloudRing.add(c);
  }

  // meadow with patchy colour
  const gGeo = new THREE.PlaneGeometry(640, 640, 48, 48), gCol = [];
  for (let i = 0; i < gGeo.attributes.position.count; i++) { const v = rand(0.76, 1.08); gCol.push(v * rand(0.9, 1), v, v * rand(0.78, 1)); }
  gGeo.setAttribute('color', new THREE.Float32BufferAttribute(gCol, 3));
  const ground = new THREE.Mesh(gGeo, ps1(new THREE.MeshLambertMaterial({ map: T.grass, vertexColors: true })));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const swayers = [];

  function palmTree(x, z) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.set(0, rand(0, 6), rand(-0.12, 0.12)); scene.add(t);
    t.userData.sway = rand(0, 6); t.userData.baseZ = t.rotation.z; swayers.push(t);
    const h = rand(4, 5.5);
    mk(t, G.cyl, 0x8a7a5a, [0.16, h, 0.16], [0, h / 2, 0]);
    fronds(t, 7, h, 1.9, 0.36, 0x3a8a34, -0.15, -0.5);
    for (let k = 0; k < 3; k++) mk(t, G.ico, 0x6a8a2a, [0.16, 0.16, 0.16], [Math.cos(k * 2.1) * 0.22, h - 0.2, Math.sin(k * 2.1) * 0.22]);
  }
  [[-36, 6], [-45, 0], [-37, -23], [37, -9], [40, 4], [36, 23], [-14, -28], [8, 25], [-41, -17], [43, -3], [10, -29], [-20, 25], [26, -26]].forEach(p => palmTree(p[0], p[1]));
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2 + 0.3, r = rand(120, 140), s = rand(14, 24);
    mk(scene, G.hill, 0x2f6a3a, [s, s * rand(0.4, 0.6), s], [Math.cos(a) * r, 3, Math.sin(a) * r], [0, rand(0, 3), 0]);
  }
  const HOME = new THREE.Vector3(-5, 0, -26);
  // rumah kampung: timber house on stilts with a zinc roof
  (function house() {
    const h = new THREE.Group(); h.position.copy(HOME); h.rotation.y = 0.15; scene.add(h);
    for (const sx of [-1.5, 1.5]) for (const sz of [-1.1, 1.1]) mk(h, G.box, 0x5a3816, [0.2, 1, 0.2], [sx, 0.5, sz]);
    mk(h, G.box, 0xffffff, [3.6, 1.7, 2.8], [0, 1.85, 0], null, T.wood);
    mk(h, G.prism, 0xffffff, [1.25, 4.2, 2.0], [0, 3.3, 0], [Math.PI / 2, 0, Math.PI / 2], T.zinc);
    mk(h, G.box, 0x3a2410, [0.7, 1.1, 0.06], [0.6, 1.6, 1.42]);
    mk(h, G.box, 0xcfe6f0, [0.6, 0.5, 0.06], [-0.9, 2.0, 1.42]);
    for (let s = 0; s < 3; s++) mk(h, G.box, 0x6a4420, [0.8, 0.1, 0.3], [0.6, 0.25 + s * 0.3, 2.2 - s * 0.3]);
  })();

  // ── surroundings: shed, water tank, fence, paths, pond, jungle edge, undergrowth ──
  const POND = new THREE.Vector3(-42, 0, 9);
  (function yard() {
    const sh = new THREE.Group(); sh.position.set(HOME.x + 7.5, 0, HOME.z + 0.5); sh.rotation.y = -0.2; scene.add(sh);
    mk(sh, G.box, 0xd8c8a0, [2.6, 1.6, 2.2], [0, 0.8, 0], null, T.wood);
    mk(sh, G.prism, 0xffffff, [0.9, 3.0, 1.6], [0, 1.95, 0], [Math.PI / 2, 0, Math.PI / 2], T.zinc);
    mk(sh, G.box, 0x3a2410, [0.8, 1.1, 0.06], [0, 0.55, 1.12]);
    for (const sx of [-0.4, 0.4]) mk(scene, G.box, 0x5a3816, [0.12, 1.0, 0.12], [HOME.x - 3.6 + sx, 0.5, HOME.z - 0.4]);
    mk(scene, G.disc, 0x3a6ab0, [0.62, 1.1, 0.62], [HOME.x - 3.6, 1.55, HOME.z - 0.4]);
    for (let i = 0; i < 2; i++) mk(scene, G.box, 0xffffff, [2.6, 0.04, 2.4], [HOME.x + 0.6, 0.02, HOME.z + 3.2 + i * 1.6], null, T.path);
    for (let i = 0; i < 17; i++) mk(scene, G.box, 0xffffff, [3.9, 0.04, 1.3], [-32 + i * 3.9 + 1.6, 0.02, -20.8], null, T.path);
  })();
  function fence(x1, z1, x2, z2) {
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.round(len / 2.6), ang = Math.atan2(x2 - x1, z2 - z1);
    for (let i = 0; i <= n; i++) mk(scene, G.box, 0x6a4420, [0.16, 0.95, 0.16], [x1 + (x2 - x1) * i / n, 0.47, z1 + (z2 - z1) * i / n]);
    for (const y of [0.42, 0.78]) mk(scene, G.box, 0x8a6030, [0.07, 0.09, len], [(x1 + x2) / 2, y, (z1 + z2) / 2], [0, ang, 0]);
  }
  mk(scene, G.disc, 0x7a6848, [4.7, 0.06, 4.7], [POND.x, 0.03, POND.z]);
  mk(scene, G.disc, 0xffffff, [4.1, 0.08, 4.1], [POND.x, 0.05, POND.z], null, T.water);
  for (let k = 0; k < 9; k++) {
    const a = k * 0.7 + 0.3;
    mk(scene, G.cone4, 0x4a8a3a, [0.1, rand(0.8, 1.4), 0.1], [POND.x + Math.cos(a) * 4.2, 0.5, POND.z + Math.sin(a) * 4.2]);
    if (k < 4) mk(scene, G.disc, 0x3f9a4a, [0.45, 0.03, 0.45], [POND.x + Math.cos(a * 2.3) * 2.2, 0.11, POND.z + Math.sin(a * 2.3) * 2.2]);
  }

  const inFarm = (x, z, pad = 0) => Math.abs(x) < 32.5 + pad && Math.abs(z) < 21.6 + pad;
  const blocked = (x, z, pad = 0) => inFarm(x, z, pad) || Math.hypot(x - HOME.x, z - HOME.z) < 7 + pad || Math.hypot(x - POND.x, z - POND.z) < 5 + pad || (x > 0 && x < 6 && z < -22 && z > -29);
  const GREENS = [0x2f7a34, 0x3a8a3a, 0x2a6a2c, 0x4a9440, 0x35803a];
  for (let k = 0; k < 150; k++) {            // jungle trees
    const a = rand(0, Math.PI * 2), r = rand(30, 95), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z, 4)) continue;
    const t = new THREE.Group(), h = rand(2.5, 5), w = rand(1.7, 3); t.position.set(x, 0, z); scene.add(t);
    mk(t, G.cyl, 0x5a4026, [0.24, h, 0.24], [0, h / 2, 0]);
    mk(t, G.leaf, GREENS[k % 5], [w, w * 0.8, w], [0, h + w * 0.4, 0], [rand(0, 3), rand(0, 3), 0]);
    mk(t, G.leaf, GREENS[(k + 2) % 5], [w * 0.65, w * 0.6, w * 0.65], [rand(-0.6, 0.6), h + w * 1.1, rand(-0.6, 0.6)], [rand(0, 3), 0, 0]);
  }
  for (let k = 0; k < 90; k++) {            // bushes and rocks
    const a = rand(0, Math.PI * 2), r = rand(24, 60), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z, 0.5)) continue;
    if (k % 3) { const w = rand(0.5, 1.1); mk(scene, G.leaf, GREENS[k % 5], [w, w * 0.7, w], [x, w * 0.45, z], [0, rand(0, 3), 0]); }
    else { const w = rand(0.3, 0.7); mk(scene, G.rock, 0x8a8a84, [w, w * 0.6, w * 0.8], [x, w * 0.2, z], [rand(0, 3), rand(0, 3), 0]); }
  }
  function scatter(geo, mat, n, sx, sy, rMax) {   // instanced undergrowth
    const im = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D(); let c = 0;
    for (let i = 0; i < n * 4 && c < n; i++) {
      const a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * rMax, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (blocked(x, z)) continue;
      const k = rand(0.7, 1.4); d.position.set(x, sy * k / 2, z); d.scale.set(sx * k, sy * k, sx * k); d.rotation.y = rand(0, 3);
      d.updateMatrix(); im.setMatrixAt(c++, d.matrix);
    }
    im.count = c; scene.add(im);
  }
  scatter(G.cone4, lam(0x3f8a30), 500, 0.16, 0.42, 85);
  scatter(G.cone4, lam(0x6cc058), 340, 0.13, 0.32, 85);
  scatter(G.box, lam(0xf2e04a), 60, 0.1, 0.22, 70);
  scatter(G.box, lam(0xf07a9a), 45, 0.1, 0.22, 70);
  scatter(G.box, lam(0xf4f0e8), 45, 0.1, 0.2, 70);

  // free-range chickens (ayam kampung)
  const chickens = [];
  for (let k = 0; k < 6; k++) {
    const c = new THREE.Group(), u = c.userData, col = [0xf4eee0, 0x9a5a2a, 0x3a2a22][k % 3]; scene.add(c);
    mk(c, G.ico, col, [0.13, 0.13, 0.19], [0, 0.2, 0]);
    mk(c, G.box, col, [0.12, 0.14, 0.12], [0, 0.36, 0.15]);
    mk(c, G.box, 0xd8261c, [0.04, 0.06, 0.08], [0, 0.46, 0.15]);
    mk(c, G.box, 0xe0a030, [0.04, 0.04, 0.07], [0, 0.35, 0.24]);
    c.position.set(HOME.x + rand(-4, 8), 0, HOME.z + rand(2.5, 5)); u.goal = c.position.clone(); u.wait = rand(0, 4); u.ph = rand(0, 6);
    chickens.push(c);
  }

  // people: the farmer and hired workers
  // People are built the way a low-poly explainer character is: jointed limbs, a low-segment sphere
  // for the head, and every surface a 64-pixel texture painted in code — the face, hair, collar,
  // shoulder cloth and checks are all paint, not extra geometry. About 290 triangles each.
  const px = (g, c, pts) => { g.fillStyle = c; for (const [x, y] of pts) g.fillRect(x, y, 1, 1); };
  const dots = (g, cols, n, x0, y0, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(x0 + Math.floor(rand(0, w)), y0 + Math.floor(rand(0, h)), 1, 1); } };
  const shade = (hex, k) => '#' + [1, 3, 5].map(i => clamp(Math.round(parseInt(hex.substr(i, 2), 16) * k), 0, 255).toString(16).padStart(2, '0')).join('');
  const cloth = hex => tex(g => { g.fillStyle = hex; g.fillRect(0, 0, 64, 64); dots(g, [shade(hex, 0.9), shade(hex, 1.08), shade(hex, 0.95)], 420, 0, 0, 64, 64); });
  const checkCloth = (g, base, dark, line) => {
    g.fillStyle = base; g.fillRect(0, 0, 64, 64); dots(g, [shade(base, 0.92), shade(base, 1.07)], 300, 0, 0, 64, 64);
    g.fillStyle = dark; for (let k = 0; k < 64; k += 16) { g.fillRect(k, 0, 7, 64); g.fillRect(0, k + 3, 64, 7); }
    g.fillStyle = line; for (let k = 11; k < 64; k += 16) { g.fillRect(k, 0, 2, 64); g.fillRect(0, k + 3, 64, 2); }
  };
  const SKINS = ['#f3c79b', '#e2ad7e', '#c98f62', '#f0bf94'], HAIRS = ['#5a3a26', '#1f1a18', '#2c211c', '#3a2a22'];
  // head: the face is painted where the sphere faces forward (canvas column 16), hair everywhere else
  const headTex = (skin, hair, cute) => tex(g => {
    g.fillStyle = skin; g.fillRect(0, 0, 64, 64); dots(g, [shade(skin, 0.95), shade(skin, 1.05)], 260, 0, 0, 64, 64);
    const hairAt = (x, y, w, h) => { g.fillStyle = hair; g.fillRect(x, y, w, h); dots(g, [shade(hair, 0.8), shade(hair, 1.25), shade(hair, 1.1)], w * h / 5, x, y, w, h); };
    hairAt(0, 0, 64, 21); hairAt(28, 0, 36, 46); hairAt(0, 0, 5, 46);
    for (let x = 5; x < 28; x++) { g.fillStyle = hair; g.fillRect(x, 21, 1, x % 5 < 2 ? 4 : x % 5 < 4 ? 2 : 1); }      // ragged fringe
    for (const x of [10, 20]) {
      g.fillStyle = '#2a1c16'; g.fillRect(x, 29, 4, cute ? 6 : 5);
      px(g, '#ffffff', [[x, 30], [x + 1, 30]]);
    }
    g.fillStyle = '#f09a8a'; g.fillRect(6, 36, 4, 2); g.fillRect(24, 36, 4, 2);
    g.fillStyle = '#b8443e'; g.fillRect(14, 37, 6, 1); g.fillRect(15, 38, 4, cute ? 2 : 1);
  });
  // your shirt: cream, a collar, and the blue checked cloth painted over one shoulder
  const sashShirt = back => tex(g => {
    g.fillStyle = '#f6e8c8'; g.fillRect(0, 0, 64, 64); dots(g, ['#ecdcb8', '#fbf1d8'], 380, 0, 0, 64, 64);
    for (let y = 0; y < 64; y++) {
      const x = back ? 64 - 26 - y * 0.62 : y * 0.62;
      g.fillStyle = y % 16 < 7 ? '#2c539a' : '#4a7fd0'; g.fillRect(x, y, 26, 1);
      g.fillStyle = '#e8eef8'; if (y % 16 === 11 || y % 16 === 12) g.fillRect(x, y, 26, 1);
      g.fillStyle = '#2c539a'; g.fillRect(x + 6, y, 2, 1); g.fillRect(x + 18, y, 2, 1);
    }
    if (!back) { g.fillStyle = '#f3c79b'; for (let y = 0; y < 9; y++) g.fillRect(26 + y * 0.7, y, 12 - y * 1.4, 1); g.fillStyle = '#e2cfa6'; g.fillRect(31, 12, 2, 52); }
  });
  const shirtFront = hex => tex(g => {
    g.fillStyle = hex; g.fillRect(0, 0, 64, 64); dots(g, [shade(hex, 0.9), shade(hex, 1.08)], 380, 0, 0, 64, 64);
    g.fillStyle = '#f3c79b'; for (let y = 0; y < 8; y++) g.fillRect(27 + y * 0.6, y, 10 - y * 1.2, 1);
    g.fillStyle = shade(hex, 0.78); g.fillRect(31, 10, 2, 54); g.fillRect(0, 58, 64, 6);
  });
  const hatTex = hex => tex(g => {                       // woven straw: rings toward the brim, strands running to the tip
    g.fillStyle = hex; g.fillRect(0, 0, 64, 64); dots(g, [shade(hex, 0.88), shade(hex, 1.08), shade(hex, 0.95)], 500, 0, 0, 64, 64);
    g.fillStyle = shade(hex, 0.8); for (let y = 6; y < 64; y += 13) g.fillRect(0, y, 64, 2);
    g.fillStyle = shade(hex, 0.9); for (let x = 3; x < 64; x += 8) g.fillRect(x, 0, 1, 64);
    g.fillStyle = shade(hex, 0.7); g.fillRect(0, 0, 64, 3);
  });
  const texCache = {};
  const once = (key, make) => texCache[key] || (texCache[key] = make());
  const HEAD_GEO = new THREE.SphereGeometry(0.4, 8, 6), SARONG_GEO = new THREE.CylinderGeometry(0.235, 0.3, 0.44, 8, 1), HAT_GEO = new THREE.ConeGeometry(0.56, 0.3, 10);
  function part(parent, geo, mats, s, pos, rot) {
    const m = new THREE.Mesh(geo, mats);
    if (s) m.scale.set(s[0], s[1], s[2]); m.position.set(pos[0], pos[1], pos[2]); if (r3(rot)) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = true; parent.add(m); return m;
  }
  const r3 = r => Array.isArray(r);
  // o.me: the farmer from the game's icon. Otherwise a hired hand in a coloured shirt and shorts.
  function person(o) {
    const g = new THREE.Group(), u = g.userData; scene.add(g);
    const skinHex = o.me ? SKINS[0] : SKINS[o.n % SKINS.length], skin = lam(0xffffff, once('skin' + skinHex, () => cloth(skinHex)));
    const sandal = lam(0xffffff, once('sandal', () => cloth('#6a4428')));
    const leg = side => {
      const hip = new THREE.Group(); hip.position.set(0.12 * side, 0.5, 0); g.add(hip);
      part(hip, G.box, skin, [0.16, 0.34, 0.16], [0, -0.2, 0]);
      part(hip, G.box, sandal, [0.2, 0.09, 0.28], [0, -0.45, 0.04]);
      return hip;
    };
    u.legL = leg(-1); u.legR = leg(1);
    let front, back, side, sleeve;
    if (o.me) {
      part(g, SARONG_GEO, lam(0xffffff, once('sarong', () => tex(c => checkCloth(c, '#c25a4e', '#8a3230', '#f1dcb4')))), null, [0, 0.6, 0]);
      const knot = lam(0xffffff, once('knot', () => tex(c => checkCloth(c, '#c25a4e', '#8a3230', '#f1dcb4'))));
      part(g, G.box, knot, [0.2, 0.13, 0.1], [0, 0.8, 0.26]);
      front = lam(0xffffff, once('sashF', () => sashShirt(false))); back = lam(0xffffff, once('sashB', () => sashShirt(true)));
      side = sleeve = lam(0xffffff, once('cream', () => cloth('#f6e8c8')));
    } else {
      const hex = '#' + o.shirt.toString(16).padStart(6, '0'), shorts = lam(0xffffff, once('shorts', () => cloth('#33456b')));
      part(g, G.box, shorts, [0.46, 0.3, 0.28], [0, 0.62, 0]);
      front = lam(0xffffff, once('shirtF' + hex, () => shirtFront(hex))); back = side = sleeve = lam(0xffffff, once('shirt' + hex, () => cloth(hex)));
    }
    // box faces: +x, -x, +y, -y, +z (front), -z (back)
    part(g, G.box, [side, side, side, side, front, back], [0.5, 0.42, 0.3], [0, 0.98, 0]);
    const arm = sx => {
      const sh = new THREE.Group(); sh.position.set(0.33 * sx, 1.15, 0); g.add(sh);
      part(sh, G.box, sleeve, [0.15, 0.24, 0.16], [0, -0.1, 0]);
      part(sh, G.box, skin, [0.12, 0.22, 0.13], [0, -0.32, 0]);
      return sh;
    };
    u.armL = arm(-1); u.armR = arm(1);
    const hairHex = o.me ? HAIRS[0] : HAIRS[(o.n + 1) % HAIRS.length];
    const headMap = once('head' + skinHex + hairHex + !!o.me, () => headTex(skinHex, hairHex, o.me));
    // the head glows a little with its own colours, so the face stays readable in the shade of the hat
    const headMat = once('headMat' + headMap.id, () => ps1(new THREE.MeshLambertMaterial({ map: headMap, emissive: 0x666666, emissiveMap: headMap, flatShading: true })));
    const head = part(g, HEAD_GEO, headMat, [1.06, 0.95, 1], [0, 1.52, 0.01]);
    head.rotation.y = -Math.PI / 2 + Math.PI * 0.5;                // texture column 16 (u = 0.25) faces forward (+z)
    const hatHex = o.me ? '#eec25e' : '#e2d5ae';
    part(g, HAT_GEO, lam(0xffffff, once('hat' + hatHex, () => hatTex(hatHex))), null, [0, 1.99, -0.1], [-0.24, 0, 0]);
    if (o.me) g.scale.setScalar(1.1);
    g.position.set(HOME.x + rand(1, 3), 0, HOME.z + rand(3, 4.5));
    u.goal = g.position.clone(); u.walk = 0; u.wait = rand(0, 3);
    return g;
  }
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const SHIRTS = [0xc85a3a, 0x8a5ac8, 0xd0a030, 0x4a7ad0, 0x5aa85a, 0xd06a9a];
  const NAMES = ['Ali', 'Siti', 'Kumar', 'Mei Ling', 'Aiman', 'Farah', 'Raju', 'Ah Seng', 'Nurul', 'Hafiz', 'Devi', 'Zul'];

  // rain streaks
  const RAIN_N = 160, rainPos = new Float32Array(RAIN_N * 6);
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xdfeaf2 }));
  rain.frustumCulled = false; scene.add(rain);
  const drops = Array.from({ length: RAIN_N }, () => [rand(-30, 30), rand(0, 20), rand(-22, 22)]);

  // ───────────────────────── land: a grid of squares, 16 squares = 0.1 ha ─────────────────────────
  // Land is bought in 4×4 parcels (0.1 ha). Each square has its own grass cover and tilth.
  const GW = 64, GH = 40, NC = GW * GH, PW = 4, PCOLS = GW / PW, NPAR = PCOLS * (GH / PW), CELL_HA = F.PLOT_HA / 16;
  const START = [6, 7, 8, 9, 22, 23, 24, 25, 38, 39, 40, 41].map(p => p + 16);
  const wx = c => c - GW / 2 + 0.5, wz = r => r - GH / 2 + 0.5;
  const parcelOf = i => Math.floor((i % GW) / PW) + Math.floor(Math.floor(i / GW) / PW) * PCOLS;
  const cellOf = (f, k) => (f.y + Math.floor(k / f.w)) * GW + f.x + k % f.w;
  const area = f => f.w * f.h / 16;          // field size in 0.1 ha units (the unit all crop data uses)
  const fname = f => 'Field ' + f.id;

  const TUFTS = 3, tuftBase = [];
  const tufts = new THREE.InstancedMesh(G.cone4, ps1(new THREE.MeshLambertMaterial({ flatShading: true })), NC * TUFTS);
  const tiles = new THREE.InstancedMesh(G.box, ps1(new THREE.MeshLambertMaterial({ map: T.dirt })), NC);
  tiles.receiveShadow = true; tufts.frustumCulled = tiles.frustumCulled = false; scene.add(tufts, tiles);
  for (let i = 0; i < NC; i++) for (let j = 0; j < TUFTS; j++)
    tuftBase.push({ x: wx(i % GW) + rand(-0.42, 0.42), z: wz(Math.floor(i / GW)) + rand(-0.42, 0.42), w: rand(0.15, 0.26), h: rand(0.5, 0.95), r: rand(0, 3), c: rand(0.78, 1.1) });
  const fieldAt = new Array(NC).fill(null);
  // Things you place on your own land. Paths make walking fast; buildings are where work starts from.
  const BDEF = { store: { w: 2, h: 2 }, nursery: { w: 2, h: 2 }, packing: { w: 2, h: 2 }, quarters: { w: 3, h: 2 } }, PATH_COST = 15;
  const blockedAt = new Array(NC).fill(null), buildObjs = [];
  const pathTiles = new THREE.InstancedMesh(G.box, ps1(new THREE.MeshLambertMaterial({ map: T.path })), NC);
  pathTiles.receiveShadow = true; pathTiles.frustumCulled = false; scene.add(pathTiles);
  function paintPaths() {
    for (let i = 0; i < NC; i++) {
      const on = S.land.path[i] ? 1 : 0;
      dummy.position.set(wx(i % GW), 0.05, wz(Math.floor(i / GW))); dummy.rotation.set(0, 0, 0); dummy.scale.set(on, on * 0.08, on); dummy.updateMatrix();
      pathTiles.setMatrixAt(i, dummy.matrix);
    }
    pathTiles.instanceMatrix.needsUpdate = true;
  }
  function buildModel(b) {
    const d = BDEF[b.type], g = new THREE.Group(), w = d.w, h = d.h;
    g.position.set(b.x - GW / 2 + w / 2, 0, b.y - GH / 2 + h / 2);
    mk(g, G.box, 0xffffff, [w - 0.1, 0.08, h - 0.1], [0, 0.05, 0], null, T.path);
    const posts = (y, col) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(g, G.box, col, [0.12, y, 0.12], [sx * (w / 2 - 0.2), y / 2, sz * (h / 2 - 0.2)]); };
    const roof = (y, map, col) => mk(g, G.prism, col || 0xffffff, [h * 0.3, w * 0.98, h * 0.6], [0, y, 0], [Math.PI / 2, 0, Math.PI / 2], map);
    if (b.type === 'store') {
      mk(g, G.box, 0xffffff, [w * 0.8, 1.2, h * 0.66], [0, 0.66, -0.1], null, T.wood); roof(1.5, T.zinc);
      mk(g, G.box, 0x3a2410, [0.5, 0.8, 0.06], [0, 0.46, h * 0.33 - 0.08]);
      for (let k = 0; k < 3; k++) mk(g, G.box, 0xeadfc0, [0.34, 0.2, 0.26], [-0.5 + k * 0.4, 0.2 + (k === 1 ? 0.2 : 0), h / 2 - 0.3]);
    } else if (b.type === 'nursery') {
      posts(1.3, 0x6a4420); mk(g, G.box, 0x2f6a3a, [w * 0.95, 0.06, h * 0.95], [0, 1.33, 0]);
      for (let k = 0; k < 8; k++) { mk(g, G.box, 0x4a3a2a, [0.2, 0.16, 0.2], [-0.6 + (k % 4) * 0.4, 0.18, k < 4 ? -0.35 : 0.35]); mk(g, G.cone4, 0x5ad070, [0.1, 0.3, 0.1], [-0.6 + (k % 4) * 0.4, 0.4, k < 4 ? -0.35 : 0.35]); }
    } else if (b.type === 'packing') {
      posts(1.25, 0x6a4420); roof(1.5, T.zinc, 0xbfd6e6);
      mk(g, G.box, 0xffffff, [w * 0.6, 0.5, 0.5], [0, 0.34, -0.2], null, T.wood);
      for (let k = 0; k < 3; k++) mk(g, G.box, 0xc8923e, [0.36, 0.3, 0.36], [-0.5 + k * 0.5, 0.25 + (k === 2 ? 0.3 : 0), 0.45]);
    } else {
      posts(0.5, 0x5a3816); mk(g, G.box, 0xe8dcc0, [w * 0.9, 1.0, h * 0.62], [0, 0.98, -0.05]); roof(1.72, T.zinc, 0xd89a7a);
      for (const sx of [-0.7, 0.7]) mk(g, G.box, 0x3a2410, [0.42, 0.7, 0.06], [sx, 0.86, h * 0.31 - 0.04]);
      mk(g, G.box, 0x6a4420, [w * 0.9, 0.08, 0.3], [0, 0.48, h * 0.31 + 0.12]);
    }
    return g;
  }
  function syncBuilds() {
    for (const g of buildObjs) scene.remove(g); buildObjs.length = 0; blockedAt.fill(null);
    for (const b of S.builds) {
      const d = BDEF[b.type];
      for (let y = b.y; y < b.y + d.h; y++) for (let x = b.x; x < b.x + d.w; x++) blockedAt[y * GW + x] = b;
      const g = buildModel(b); scene.add(g); buildObjs.push(g);
    }
    paintPaths();
  }
  const builtOf = type => S.builds.find(b => b.type === type);
  const doorOf = b => [b.x + BDEF[b.type].w / 2 - GW / 2, b.y + BDEF[b.type].h - GH / 2 + 0.45];       // just outside the front
  // ── getting around: workers follow the cheapest route, so paths you lay get used ──
  const cellIdx = (x, z) => clamp(Math.floor(z + GH / 2), 0, GH - 1) * GW + clamp(Math.floor(x + GW / 2), 0, GW - 1);
  const moveCost = i => S.land.path[i] ? 0.45 : blockedAt[i] ? 40 : (S.land.own[parcelOf(i)] ? S.land.grass[i] : 1) > 0.5 ? 1.8 : 1;
  const paceAt = (x, z) => Math.abs(x) > GW / 2 || Math.abs(z) > GH / 2 ? 1 : 1 / Math.min(2.2, moveCost(cellIdx(x, z)));
  const gCost = new Float32Array(NC), cameFrom = new Int32Array(NC);
  function route(x0, z0, x1, z1) {
    const a = cellIdx(x0, z0), b = cellIdx(x1, z1);
    if (a === b || Math.abs(x1 - x0) + Math.abs(z1 - z0) < 3) return [[x1, z1]];
    gCost.fill(Infinity); gCost[a] = 0; cameFrom[a] = -1;
    const heap = [[0, a]], bx = b % GW, by = Math.floor(b / GW);
    const push = n => { heap.push(n); let i = heap.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
      return top;
    };
    while (heap.length) {
      const [, cur] = pop(); if (cur === b) break;
      const cx = cur % GW, cy = Math.floor(cur / GW);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const n = ny * GW + nx, g = gCost[cur] + (n === b ? 1 : moveCost(n)) * (dx && dy ? 1.414 : 1);
        if (g < gCost[n]) { gCost[n] = g; cameFrom[n] = cur; push([g + 0.45 * Math.max(Math.abs(nx - bx), Math.abs(ny - by)), n]); }
      }
    }
    const out = [[x1, z1]];
    for (let c = cameFrom[b]; c >= 0 && c !== a; c = cameFrom[c]) out.unshift([wx(c % GW), wz(Math.floor(c / GW))]);
    return out;
  }
  const dirty = new Set(); let allDirty = true;
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  const C_STUB = new THREE.Color(0xb4b070), C_SOIL = new THREE.Color(0x9a6a40), C_WET = new THREE.Color(0x60402a), C_WATER = new THREE.Color(0x5f8794);
  const C_TUFT = new THREE.Color(0x86ac3c), C_WILD = new THREE.Color(0x2c5a26), C_REGROW = new THREE.Color(0x6aa046);
  function paintCell(i) {
    const own = S.land.own[parcelOf(i)], g = own ? S.land.grass[i] : 1, till = own ? S.land.till[i] : 0;
    for (let j = 0; j < TUFTS; j++) {
      const b = tuftBase[i * TUFTS + j], k = clamp((g - j / TUFTS) * TUFTS, 0, 1);
      const w = k > 0 ? b.w : 0, h = k > 0 ? b.h * (0.3 + 0.7 * k) * (own ? 1 : 1.25) : 0;
      dummy.position.set(b.x, h / 2, b.z); dummy.scale.set(w, h, w); dummy.rotation.set(0, b.r, 0); dummy.updateMatrix();
      tufts.setMatrixAt(i * TUFTS + j, dummy.matrix);
      tufts.setColorAt(i * TUFTS + j, col.copy(own ? C_TUFT : C_WILD).multiplyScalar(b.c));
    }
    const show = own && (g < 0.97 || till > 0) ? 1 : 0, f = fieldAt[i];
    dummy.position.set(wx(i % GW), 0.03, wz(Math.floor(i / GW))); dummy.rotation.set(0, 0, 0); dummy.scale.set(show, show * 0.06, show); dummy.updateMatrix();
    tiles.setMatrixAt(i, dummy.matrix);
    col.copy(C_STUB).lerp(C_SOIL, till);
    if (f && till > 0.5) { if (f.crop === 'padi' && f.moisture >= 70) col.copy(C_WATER); else if (f.moisture > 55) col.lerp(C_WET, 0.8); }
    col.lerp(C_REGROW, g * 0.7);
    tiles.setColorAt(i, col);
  }
  function paintLand() {
    if (!allDirty && !dirty.size) return;
    if (allDirty) for (let i = 0; i < NC; i++) paintCell(i); else for (const i of dirty) paintCell(i);
    allDirty = false; dirty.clear();
    tufts.instanceMatrix.needsUpdate = tiles.instanceMatrix.needsUpdate = true;
    tufts.instanceColor.needsUpdate = tiles.instanceColor.needsUpdate = true;
  }

  // boundary of your land, outlines of fields, and the yellow selection box
  const lineOf = c => { const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: c })); l.frustumCulled = false; scene.add(l); return l; };
  const ownLines = lineOf(0xf4f0e0), fieldLines = lineOf(0x3a220c);
  function setSegs(line, pts) { line.geometry.dispose(); line.geometry = new THREE.BufferGeometry(); line.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); }
  function rectSegs(pts, x, y, w, h, yy) {
    const x0 = x - GW / 2, z0 = y - GH / 2, x1 = x0 + w, z1 = z0 + h;
    pts.push(x0, yy, z0, x1, yy, z0, x1, yy, z0, x1, yy, z1, x1, yy, z1, x0, yy, z1, x0, yy, z1, x0, yy, z0);
  }
  function drawLines() {
    const own = S.land.own, a = [], b = [], rows = NPAR / PCOLS;
    for (let p = 0; p < NPAR; p++) {
      if (!own[p]) continue;
      const px = p % PCOLS, pz = Math.floor(p / PCOLS), x0 = px * PW - GW / 2, z0 = pz * PW - GH / 2, x1 = x0 + PW, z1 = z0 + PW, y = 0.12;
      if (px === 0 || !own[p - 1]) a.push(x0, y, z0, x0, y, z1);
      if (px === PCOLS - 1 || !own[p + 1]) a.push(x1, y, z0, x1, y, z1);
      if (pz === 0 || !own[p - PCOLS]) a.push(x0, y, z0, x1, y, z0);
      if (pz === rows - 1 || !own[p + PCOLS]) a.push(x0, y, z1, x1, y, z1);
    }
    for (const f of S.fields) rectSegs(b, f.x, f.y, f.w, f.h, 0.15);
    setSegs(ownLines, a); setSegs(fieldLines, b);
  }
  function indexFields() {
    fieldAt.fill(null);
    for (const f of S.fields) for (let k = 0; k < f.w * f.h; k++) fieldAt[cellOf(f, k)] = f;
    drawLines(); allDirty = true;
  }
  const toolBox = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([[0, 0], [1, 0], [1, 1], [0, 1]].map(p => new THREE.Vector3(p[0], 0.3, p[1]))),
    new THREE.LineBasicMaterial({ color: 0x7dff7a }));
  toolBox.visible = false; toolBox.frustumCulled = false; scene.add(toolBox);
  const zoneLines = lineOf(0x58b8ff); let zoneKey = '';
  const selBox = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([[0, 0], [1, 0], [1, 1], [0, 1]].map(p => new THREE.Vector3(p[0], 0.22, p[1]))),
    new THREE.LineBasicMaterial({ color: 0xffe030 }));
  selBox.visible = false; selBox.frustumCulled = false; scene.add(selBox);
  const markMat = { ready: new THREE.MeshBasicMaterial({ color: 0xffe030 }), pest: new THREE.MeshBasicMaterial({ color: 0xff4030 }), dry: new THREE.MeshBasicMaterial({ color: 0x40b0ff }) };

  // ───────────────────────── game state ─────────────────────────
  const SAVE_KEY = 'kebun-save-v5';
  const COARSE = matchMedia('(pointer: coarse)').matches;          // a touch screen: phone or tablet
  const HOW_MARK = COARSE ? 'Tap “Mark out a new field”, then drag a finger across your land — the lighter green inside the white line.' : 'Drag with the left mouse button across your land — the lighter green inside the white line.';
  // Every crew member (you included) gets better at what they practise. Skill = hours of practice.
  const SKILLS = { land: 'Clearing', soil: 'Soil work', plant: 'Planting', care: 'Crop care', pick: 'Harvesting' };
  const SKILL_OF = { clear: 'land', remove: 'land', till: 'soil', lime: 'soil', plant: 'plant', water: 'care', fert: 'care', tend: 'care', spray: 'care', harvest: 'pick' };
  const LV = [0, 20, 60, 140, 300], LVNAME = ['', 'Novice', 'Capable', 'Skilled', 'Expert', 'Master'];
  const lvl = xp => LV.filter(v => xp >= v).length;                     // 1 to 5
  const DRAIN = { clear: 9, remove: 9, till: 11, lime: 6, plant: 6, harvest: 6 };   // energy per hour by hand; other jobs 4
  const COURSE = 350;
  function newHand(id, name) {
    const xp = { land: 0, soil: 0, plant: 0, care: 0, pick: 0 };
    if (id) { const k = Object.keys(xp); xp[k[Math.floor(Math.random() * 5)]] = 60; xp[k[Math.floor(Math.random() * 5)]] += 20; }   // hired hands arrive with some experience
    return { id, name, pin: 0, xp, energy: 100 };
  }
  const UPG = {
    store: ['Fertiliser store', 2500, 'Fertiliser, lime and sprays 15% cheaper, and the crew collects them here instead of walking back to the house.'],
    nursery: ['Seedling nursery', 3500, 'Planting costs 20% less, and the crew collects seedlings here instead of from the house.'],
    packing: ['Packing shed', 6000, 'Wash, grade and pack before selling. Buyers pay 8% more for local-market crops.'],
    quarters: ['Workers\' quarters', 9000, 'Room for 12 workers instead of 3. Hired hands sleep here, so put it close to the fields.']
  };
  function freshState(region) {
    const mult = {}; for (const id in C) mult[id] = 1;
    const tools = {}; for (const id in F.TOOLS) tools[id] = 0;
    return {
      region, day: 0, hour: 7, money: E.startMoney, loan: 0, speed: 1, autoPause: true, muted: false,
      raining: false, rainStreak: 0, elnino: false, over: false, mult,
      ledger: {}, goals: {}, stage: 0, upg: {}, pick: {}, choose: null, stats: { sales: 0, treeSales: 0, durian: 0, machines: 0, tests: 0, planted: 0, limed: 0, courses: 0, clean: 0 },
      land: { own: Array.from({ length: NPAR }, (_, p) => START.includes(p)), grass: new Array(NC).fill(1), till: new Array(NC).fill(0), path: new Array(NC).fill(0) }, builds: [],
      fields: [], nextField: 1, crew: [newHand(0, 'You')], nextCrew: 1, tools
    };
  }
  function newField(x, y, w, h) {
    return {
      id: S.nextField++, x, y, w, h, crop: null, age: 0, health: 100, moisture: 60, irrigation: false, pest: null, ready: false,
      harvests: 0, over: 0, stock: 0, since: 0, thirsty: false, frac: 0,
      ph: +(R().soil.ph + rand(-0.15, 0.15)).toFixed(2), tested: false, limed: 0, care: 1, done: {}, told: {}, prev: null, repeat: 0,
      has: new Array(w * h).fill(0), jobs: [], auto: { water: true, harvest: true, fert: true, spray: true, replant: true }, alt: null
    };
  }
  function readSave() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && F.REGIONS[s.region] && s.land && Array.isArray(s.fields) && Array.isArray(s.crew) && !s.over) {
        const base = freshState(s.region);
        for (const id in C) if (!s.mult[id]) s.mult[id] = 1;
        s.tools = Object.assign(base.tools, s.tools); s.stats = Object.assign(base.stats, s.stats);
        if (!s.land.path) s.land.path = new Array(NC).fill(0);
        if (!s.builds) s.builds = [];
        for (const f of s.fields) if (f.auto.replant === undefined) Object.assign(f.auto, { fert: true, spray: true, replant: true });
        for (const m of s.crew) if (!m.xp) Object.assign(m, newHand(0, m.name), { id: m.id, pin: m.pin });
        return Object.assign(base, s);
      }
    } catch (e) { /* no usable save */ }
    return null;
  }
  let S = freshState('johor'), started = false;
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } };
  const R = () => F.REGIONS[S.region];

  let sel = null, confirmRemove = false, logLines = [];
  const HPS = [0, 0.12, 0.8, 8, 240], SPEED_LABEL = ['❚❚', '▶', '▶▶', '▶▶▶', '▶▶▶▶'];   // game hours per second
  const DAY_START = 7, DAY_END = 18;
  const dateOf = d => new Date(2026, 0, 1 + d);
  const WAGE_RISE = new Date(2027, 5, 1);
  const wage = () => dateOf(S.day) >= WAGE_RISE ? E.wage2027 : E.wage;
  const yearNo = () => dateOf(S.day).getFullYear() - 2025;
  const dateStr = () => { const d = dateOf(S.day); return `${d.getDate()} ${F.MONTHS[d.getMonth()]} Y${yearNo()}`; };
  const rm = v => (v < 0 ? '-RM' : 'RM') + Math.round(Math.abs(v)).toLocaleString('en-MY');
  const ha = n => (n * CELL_HA).toFixed(2) + ' ha';
  // Permanent decisions, one offered each time a stage of the journey is finished. Each has a real cost.
  const CHOICES = {
    market: { title: 'How will you sell?', intro: 'You have produce and a first sale. Every smallholder has to settle how the crop reaches a buyer, and each route pays differently.', opts: {
      stall: ['Your own pasar tani stall', 'Sell direct to shoppers at the farmers\' market.', '+12% on local-market crops.', 'Someone has to man the stall: harvesting and selling takes 25% longer.'],
      whole: ['A wholesaler (pemborong)', 'One buyer takes everything at the farm gate.', 'No glut: selling a lot at once no longer pushes your price down.', '−4% on local-market crops.'],
      coop: ['Join the area farmers\' co-operative', 'Pool your sales and your buying with neighbours.', '+4% on local-market crops, and fertiliser and lime 10% cheaper.', 'Nothing dramatic either way.'] } },
    soil: { title: 'How will you treat your soil?', intro: 'You have limed a field and seen what the soil does to a crop. From here farmers go one of two ways.', opts: {
      chem: ['High-input farming', 'Buy compound fertiliser in bulk and push the crop.', 'Fertiliser 20% cheaper.', 'The soil turns acid four times faster, so you will be liming again and again.'],
      organic: ['Build the soil', 'Compost, manure and mulch alongside the fertiliser.', 'Soil pH holds, pests are 25% rarer, and a missed step costs half as much.', 'Feeding costs 10% more.'] } },
    crew: { title: 'People or machines?', intro: 'The farm is bigger than one pair of hands. Where does the next ringgit go?', opts: {
      people: ['Invest in people', 'Training, fair pay and keeping the same hands year after year.', 'Courses half price, and everyone learns 50% faster.', 'Machines stay at full price.'],
      machines: ['Mechanise', 'Buy horsepower and keep the crew small.', 'Machines 20% cheaper and 25% faster.', 'Courses stay at full price and skills grow at the normal rate.'] } },
    focus: { title: 'What kind of farm is this?', intro: 'Certified, with buyers and a crew. Time to decide what the farm is known for.', opts: {
      veg: ['Vegetable grower', 'Fast crops, many harvests a year.', 'Short-term crops yield 12% more.', 'Tree crops get no help.'],
      trees: ['Orchard and plantation', 'Long-lived trees and steady collections.', 'Tree crops yield 12% more.', 'Short-term crops get no help.'],
      mixed: ['Mixed farm', 'Many crops, so no single failure hurts.', 'Gluts bite half as hard and pests are 20% rarer.', 'No extra yield.'] } }
  };
  const CHOICE_AFTER = ['market', 'soil', 'crew', 'focus'];          // offered on finishing stages 1 to 4
  const pk = (k, v) => S.pick[k] === v;
  const rotates = id => C[id].model === 'flush' && C[id].days < 200 && id !== 'padi';     // crops that suffer when grown twice running
  const pestX = f => (pk('soil', 'organic') ? 0.75 : 1) * (pk('focus', 'mixed') ? 0.8 : 1) * (1 + (f.repeat || 0));
  const inputX = () => (S.upg.store ? 0.85 : 1) * (pk('soil', 'chem') ? 0.8 : pk('soil', 'organic') ? 1.1 : 1) * (pk('market', 'coop') ? 0.9 : 1);
  const courseCost = () => COURSE * (pk('crew', 'people') ? 0.5 : 1);
  const toolPrice = id => F.TOOLS[id].price * (pk('crew', 'machines') ? 0.8 : 1);
  const sellX = () => 1 + (S.upg.packing ? 0.08 : 0) + (S.stage >= 4 ? 0.1 : 0) + (pk('market', 'stall') ? 0.12 : pk('market', 'whole') ? -0.04 : pk('market', 'coop') ? 0.04 : 0);
  const price = id => C[id].price * S.mult[id] * (C[id].market === 'local' ? sellX() : 1);
  const wageOf = m => m.id ? wage() + 40 * (Object.values(m.xp).reduce((a, x) => a + lvl(x), 0) - 5) : 0;       // skilled hands cost more
  const payroll = () => S.crew.reduce((a, m) => a + wageOf(m), 0);
  const crewCap = () => S.upg.quarters ? 13 : 4;
  const loanCap = () => S.stage >= 3 ? 60000 : S.stage >= 1 ? 20000 : 10000;
  const plantCost = (id, f) => C[id].cost * area(f) * (S.upg.nursery ? 0.8 : 1);
  const bonus = id => R().bonus[id] || 1;
  const ownedCount = () => S.land.own.filter(Boolean).length;
  const toolValue = () => Object.keys(S.tools).reduce((a, id) => a + S.tools[id] * F.TOOLS[id].price * 0.5, 0);
  const netWorth = () => S.money - S.loan + ownedCount() * R().land + toolValue();
  const fieldById = id => S.fields.find(f => f.id === id);

  function log(msg, cls = '') {
    logLines.unshift(`<div class="${cls}">${dateStr()} — ${msg}</div>`);
    logLines.length = Math.min(logLines.length, 6);
    $('log').innerHTML = logLines.join('');
  }
  // a number that floats up from a place in the world (or from the cash counter) and fades
  function popAt(sx, sy, text, cls) {
    const el = document.createElement('div'); el.className = 'pop ' + (cls || ''); el.textContent = text;
    el.style.left = sx + 'px'; el.style.top = sy + 'px'; $('pops').appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }
  function popWorld(x, y, z, text, cls) { tmp.set(x, y, z).project(cam); popAt((tmp.x + 1) / 2 * innerWidth, (1 - tmp.y) / 2 * innerHeight, text, cls); }
  const popField = (f, text, cls) => popWorld(f.x + f.w / 2 - GW / 2, 1.2, f.y + f.h / 2 - GH / 2, text, cls);
  let shownMoney = null, moneyFlash = 0;
  let toastAt = 0;
  function toast(html) { const t = $('toast'); t.innerHTML = html; t.hidden = false; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); toastAt = performance.now(); }
  function alertEvent(msg) { log(msg, 'warn'); beep([220, 165], 0.09); if (S.autoPause && S.speed >= 2) setSpeed(0); }
  function setSpeed(n) { if (S.over) n = 0; S.speed = n; [...$('speeds').children].forEach((b, i) => b.classList.toggle('on', i === n)); }
  function book(type, key, amt) {
    const y = yearNo(), L = S.ledger[y] || (S.ledger[y] = { inc: {}, exp: {} });
    L[type][key] = (L[type][key] || 0) + amt;
  }
  function spend(amt, cat) { if (amt > 0) { S.money -= amt; book('exp', cat, amt); } }
  function pay(cost, what, cat) {
    if (S.money < cost) { log(`Not enough money to ${what} (${rm(cost)}).`, 'warn'); beep([150], 0.1); return false; }
    spend(cost, cat); return true;
  }

  // ───────────────────────── sound (tiny synth) ─────────────────────────
  let actx = null, rainGain = null, windGain = null, cricketGain = null, recGain = null, recNode = null, recWant = -1, lastBeep = 0;
  // Background sound. 0 is generated in code; the others are field recordings, levelled to the same loudness.
  const TRACKS = [
    ['generated birds', null, ''],
    ['dawn chorus', 'audio/dawn-chorus.ogg', '“Rainforest dawn chorus, Selaliparai” by DivyaCM, Wikimedia Commons, CC BY 4.0'],
    ['pond at dusk', 'audio/pond.ogg', '“Nature sounds ambience in a Dordogne pond” by Glaneur de sons, Wikimedia Commons / Freesound, CC BY 3.0']
  ];
  const recBufs = {};
  const ambNow = () => S.amb === undefined ? 1 : S.amb;
  function setTrack(i) {
    if (!actx || i === recWant) return;
    recWant = i;
    if (recNode) { try { recNode.stop(); } catch (e) { /* already stopped */ } recNode = null; }
    if (!TRACKS[i] || !TRACKS[i][1]) return;
    const play = b => { if (recWant !== i) return; recNode = actx.createBufferSource(); recNode.buffer = b; recNode.loop = true; recNode.connect(recGain); recNode.start(); };
    if (recBufs[i]) return play(recBufs[i]);
    fetch(TRACKS[i][1]).then(r => r.arrayBuffer()).then(b => actx.decodeAudioData(b)).then(rec => {
      // loop with a 2 s crossfade so the seam cannot be heard, and scale to a common loudness
      const fade = Math.floor(rec.sampleRate * 2), len = rec.length - fade, loop = actx.createBuffer(rec.numberOfChannels, len, rec.sampleRate);
      let sum = 0; const c0 = rec.getChannelData(0); for (let k = 0; k < c0.length; k += 40) sum += c0[k] * c0[k];
      const gain = Math.min(8, 0.05 / Math.max(0.002, Math.sqrt(sum / (c0.length / 40))));
      for (let c = 0; c < rec.numberOfChannels; c++) {
        const src = rec.getChannelData(c), out = loop.getChannelData(c);
        for (let k = 0; k < len; k++) out[k] = src[k] * gain;
        for (let k = 0; k < fade; k++) { const q = k / fade; out[k] = (src[k] * q + src[len + k] * (1 - q)) * gain; }
      }
      recBufs[i] = loop; play(loop);
    }).catch(() => { /* file missing or undecodable: the generated birds play instead */ });
  }
  function initAudio() {
    if (actx) return;
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const buf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = actx.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600;
      rainGain = actx.createGain(); rainGain.gain.value = 0;
      src.connect(lp); lp.connect(rainGain); rainGain.connect(actx.destination); src.start();
      // ambience, all synthesised: a soft wind bed, crickets after dark, bird calls by day
      const wl = actx.createBiquadFilter(); wl.type = 'lowpass'; wl.frequency.value = 380;
      windGain = actx.createGain(); windGain.gain.value = 0; src.connect(wl); wl.connect(windGain); windGain.connect(actx.destination);
      cricketGain = actx.createGain(); cricketGain.gain.value = 0; cricketGain.connect(actx.destination);
      recGain = actx.createGain(); recGain.gain.value = 0; recGain.connect(actx.destination);
    } catch (e) { actx = null; }
  }
  addEventListener('pointerdown', initAudio);
  function chirp() {              // one bird call: a few quick sliding whistles
    if (!actx || S.muted) return;
    const n = 2 + Math.floor(Math.random() * 4), base = rand(2100, 4300), vol = rand(0.006, 0.02), gap = rand(0.09, 0.17);
    for (let i = 0; i < n; i++) {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * gap, f = base * rand(0.92, 1.15);
      o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * rand(0.8, 1.3), t + 0.07);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.1);
    }
  }
  function beep(freqs, dur = 0.07, vol = 0.04) {
    if (!actx || S.muted) return;
    const now = performance.now(); if (now - lastBeep < 120) return; lastBeep = now;
    freqs.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * dur;
      o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur);
    });
  }

  // ───────────────────────── jobs: orders queued on a field, done square by square ─────────────────────────
  const JOBNAME = { clear: 'Clear grass', till: 'Till soil', lime: 'Spread lime', plant: 'Plant', water: 'Water', fert: 'Fertilise', tend: 'Field work', spray: 'Treat pest', harvest: 'Harvest', remove: 'Uproot' };
  const DOING = { clear: 'clearing grass', till: 'tilling', lime: 'spreading lime', plant: 'planting', water: 'watering', fert: 'fertilising', tend: 'tending the crop', spray: 'treating pests', harvest: 'harvesting', remove: 'uprooting' };
  const PRIORITY = ['harvest', 'water', 'spray', 'fert', 'tend', 'plant', 'lime', 'till', 'clear', 'remove'];
  const JOBTOOL = { clear: ['tractor', 'cutter'], till: ['tractor', 'tiller'], water: ['pump'], spray: ['sprayer'] };
  const needsClear = f => f.has.some((_, k) => S.land.grass[cellOf(f, k)] > 0);
  const needsTill = f => f.has.some((_, k) => S.land.till[cellOf(f, k)] < 1);
  const hcOf = j => (j.hc || F.WORK[j.type]) * (j.type === 'harvest' && pk('market', 'stall') ? 1.25 : 1);                                  // hours per square by hand
  const jname = j => j.label || JOBNAME[j.type] + (j.crop ? ' ' + C[j.crop].name : '');
  const haOf = f => f.w * f.h * CELL_HA * (f.crop ? f.frac || 1 : 1);        // real hectares (planted part once there is a crop)
  const kg = v => v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + ' t' : v >= 10 ? Math.round(v) + ' kg' : v >= 1 ? v.toFixed(1) + ' kg' : Math.round(v * 1000) + ' g';
  const stepOf = (f, id) => f.crop ? C[f.crop].guide.steps.find(s => s.id === id) : null;
  const stepCost = (f, s) => (s.mat ? s.rate * F.MAT[s.mat].price * inputX() : s.cost || 0) * haOf(f);
  const limeCost = f => F.LIME.rate * 1000 * F.MAT.gml.price * haOf(f) * (S.upg.store ? 0.85 : 1) * (pk('market', 'coop') ? 0.9 : 1);
  // days since the next round of a step fell due (negative: not yet); null once it is finished for good
  function stepDue(f, s) {
    const n = f.done[s.id] || 0;
    if (n && !s.every) return null;
    const due = s.at + n * (s.every || 0);
    return s.until && due > s.until ? null : f.age - due;
  }
  const phFactor = (f, c) => { const [lo, hi] = c.guide.ph, off = f.ph < lo ? lo - f.ph : f.ph > hi ? f.ph - hi : 0; return Math.max(0.5, 1 - 0.3 * off); };
  function addJob(f, type, extra) {
    const L = S.land, prog = f.has.map((has, k) => {
      const i = cellOf(f, k);
      if (type === 'clear') return 1 - L.grass[i];
      if (type === 'till') return Math.min(1, L.till[i]);
      if (type === 'lime') return 0;
      if (type === 'plant') return has ? 1 : 0;
      return has ? 0 : 1;                       // crop jobs only cover planted squares
    });
    const job = Object.assign({ type, prog, paid: 0, n: Math.max(1, prog.filter(p => p < 1).length) }, extra);
    f.jobs.push(job); return job;
  }
  // queue an order; `quiet` is for standing orders, which skip silently if they cannot be paid for.
  // `arg` is the crop for planting, or the step id for a fertiliser / field-work step from the crop guide.
  function order(f, type, quiet, arg) {
    const s = type === 'fert' || type === 'tend' ? stepOf(f, arg) : null;
    if ((type === 'fert' || type === 'tend') && !s) return false;
    if (f.jobs.some(j => j.type === type && (!s || j.step === s.id))) return false;
    let cost = 0, cat = '';
    if (s) { cost = stepCost(f, s); cat = s.mat ? 'Fertiliser' : 'Field work'; }
    if (type === 'lime') { cost = limeCost(f); cat = 'Lime'; }
    if (type === 'spray') { cost = F.COST.spray * area(f) * (f.frac || 1); cat = 'Pest control'; }
    if (type === 'plant') { cost = plantCost(arg, f); cat = 'Planting'; }
    if (cost) {
      if (S.money < cost) { if (!quiet) pay(cost, (s ? s.name : JOBNAME[type]).toLowerCase() + ' on ' + fname(f), cat); return false; }
      spend(cost, cat); if (started) popField(f, '−' + rm(cost), 'cost');
    }
    const queued = t => f.jobs.some(j => j.type === t);
    if (type === 'plant') { if (needsClear(f) && !queued('clear')) addJob(f, 'clear'); if (needsTill(f) && !queued('till')) addJob(f, 'till'); }
    if ((type === 'till' || type === 'lime') && needsClear(f) && !queued('clear')) addJob(f, 'clear');
    const job = addJob(f, type, s ? { step: s.id, label: s.name, hc: s.work, paid: cost, cat } : { crop: type === 'plant' ? arg : undefined, paid: cost, cat });
    if (type === 'lime') {          // lime goes on before the soil is tilled, so it gets worked in
      const at = f.jobs.findIndex(j => j.type === 'till' || j.type === 'plant');
      if (at >= 0 && at < f.jobs.length - 1) { f.jobs.pop(); f.jobs.splice(at, 0, job); }
    }
    return true;
  }
  function cancelJobs(f) {
    for (const j of f.jobs) {
      const left = j.prog.reduce((a, p) => a + (1 - p), 0) / j.n, back = j.paid * clamp(left, 0, 1);
      if (back > 0) { S.money += back; book('exp', j.cat, -back); }
    }
    f.jobs = [];
  }
  function clearCrop(p) {
    if (p.crop) p.prev = p.crop;
    Object.assign(p, { crop: null, age: 0, health: 100, pest: null, ready: false, harvests: 0, over: 0, stock: 0, since: 0, thirsty: false, frac: 0, care: 1, done: {}, told: {} });
    p.has.fill(0);
    for (let k = 0; k < p.has.length; k++) { const i = cellOf(p, k); S.land.till[i] = Math.min(S.land.till[i], 0.4); }   // needs a light re-till
    p.jobs = p.jobs.filter(j => j.type === 'clear' || j.type === 'till' || j.type === 'plant' || j.type === 'lime');
    allDirty = true;
  }
  function cellDone(f, j, k) {
    if (j.type === 'plant') {
      if (f.crop !== j.crop) { f.crop = j.crop; f.age = 0; f.health = 100; f.repeat = f.prev === j.crop && rotates(j.crop) ? (f.repeat || 0) + 1 : 0; }
      f.has[k] = 1; f.frac = f.has.reduce((a, b) => a + b, 0) / f.has.length;
    }
    else if (j.type === 'water') f.moisture = Math.min(100, f.moisture + 35 / j.n);
    else if (j.type === 'remove') f.has[k] = 0;
    else if (j.type === 'harvest') { const c = C[f.crop]; if (c && c.model === 'flush' && f.harvests + 1 >= c.harvests) f.has[k] = 0; }
  }
  function finishJob(f, j) {
    f.jobs.shift();
    if (j.type === 'till') log(`${fname(f)} is tilled.`);
    else if (j.type === 'lime') { S.stats.limed++; f.limed += F.LIME.rise; log(`${fname(f)}: lime spread. The soil pH rises over the next ${F.LIME.wait} days.`); }
    else if (j.step) { f.done[j.step] = (f.done[j.step] || 0) + 1; log(`${fname(f)}: done — ${j.label}.`); }
    else if (j.type === 'plant') { S.stats.planted++; log(`${fname(f)}: ${C[j.crop].name} planted.`); beep([392, 494]); checkGoals(); }
    else if (j.type === 'spray' && f.pest) { log(`${fname(f)}: treated for ${f.pest}.`); f.pest = null; }
    else if (j.type === 'harvest' && f.crop) harvest(f);
    else if (j.type === 'remove' && f.crop) { log(`${fname(f)}: ${C[f.crop].name} removed.`); clearCrop(f); }
  }
  function nextJob(f) {           // first job with work left; completed ones are closed off on the way
    while (f.jobs.length) { const j = f.jobs[0]; if (j.prog.some(p => p < 1)) return j; finishJob(f, j); }
    return null;
  }

  // ───────────────────────── crew: you and your workers ─────────────────────────
  const figs = new Map(), claims = new Map(), WALK = 40;   // WALK: squares per game hour
  function makeFig(m) {
    const g = person(m.id ? { shirt: SHIRTS[(m.id - 1) % SHIRTS.length], n: m.id } : { me: true }), u = g.userData;
    u.home = g.position.clone(); u.task = null; u.anim = 'idle'; u.gear = null; u.ph = rand(0, 6);
    const tp = new THREE.Group(); tp.position.set(0.36, 1.0, 0.1); g.add(tp); u.tool = tp; tp.visible = false;
    mk(tp, G.box, 0x6a4420, [0.05, 0.05, 0.9], [0, 0, 0.45]); mk(tp, G.box, 0xc0c0c0, [0.22, 0.05, 0.14], [0, -0.03, 0.9]);
    const tr = new THREE.Group(); scene.add(tr); u.tractor = tr; tr.visible = false;
    mk(tr, G.box, 0xc8402a, [0.8, 0.45, 1.7], [0, 0.7, 0.25]); mk(tr, G.box, 0x9a2a1c, [0.7, 0.3, 0.7], [0, 1.05, 0.7]);
    mk(tr, G.box, 0x555555, [1.5, 0.12, 0.5], [0, 0.2, -1.0]); mk(tr, G.cyl, 0x333333, [0.05, 0.6, 0.05], [0.25, 1.4, 0.9]);
    for (const sx of [-0.55, 0.55]) { mk(tr, G.disc, 0x222222, [0.5, 0.26, 0.5], [sx, 0.5, -0.35], [0, 0, Math.PI / 2]); mk(tr, G.disc, 0x222222, [0.3, 0.2, 0.3], [sx * 0.9, 0.3, 0.85], [0, 0, Math.PI / 2]); }
    figs.set(m.id, g); return g;
  }
  function dropTask(u) { if (u.task) { claims.delete(u.task.f.id + ':' + u.task.k); u.task = null; } }
  function syncCrew() {
    for (const m of S.crew) if (!figs.has(m.id)) makeFig(m);
    for (const [id, g] of figs) if (!S.crew.some(m => m.id === id)) { dropTask(g.userData); scene.remove(g, g.userData.tractor); figs.delete(id); }
  }
  function findTask(m, fig) {
    let best = null, bestScore = Infinity;
    for (const f of S.fields) {
      if ((m.pin && m.pin !== f.id) || !inZone(m, f)) continue;
      const j = nextJob(f); if (!j) continue;
      let bk = -1, bd = Infinity;
      for (let k = 0; k < j.prog.length; k++) {
        if (j.prog[k] >= 1 || claims.has(f.id + ':' + k)) continue;
        const d = Math.abs(wx(f.x + k % f.w) - fig.position.x) + Math.abs(wz(f.y + Math.floor(k / f.w)) - fig.position.z);
        if (d < bd) { bd = d; bk = k; }
      }
      if (bk < 0) continue;
      const score = PRIORITY.indexOf(j.type) * 1000 + bd;
      if (score < bestScore) { bestScore = score; best = { f, j, k: bk }; }
    }
    if (best) claims.set(best.f.id + ':' + best.k, m.id);
    return best;
  }
  function walkTo(fig, x, z, t) {      // follows a route over the land; returns the time left over on arrival
    const u = fig.userData, key = Math.round(x * 4) + ':' + Math.round(z * 4);
    if (u.destKey !== key || !u.route) { u.destKey = key; u.route = route(fig.position.x, fig.position.z, x, z); }
    while (t > 1e-6 && u.route.length) {
      const [px, pz] = u.route[0], dx = px - fig.position.x, dz = pz - fig.position.z, d = Math.hypot(dx, dz);
      if (d < 0.03) { u.route.shift(); continue; }
      const v = WALK * paceAt(fig.position.x, fig.position.z), step = Math.min(d, v * t);
      fig.position.x += dx / d * step; fig.position.z += dz / d * step; fig.rotation.y = Math.atan2(dx, dz); t -= step / v;
    }
    return u.route.length ? 0 : t;
  }
  // Materials are fetched before a job: fertiliser, lime and sprays from the store, seedlings from the
  // nursery — or all the way from the house if you have not built one.
  const SUPPLY = { fert: 'store', lime: 'store', spray: 'store', plant: 'nursery' };
  const supplyPoint = type => { const b = builtOf(type); return b ? doorOf(b) : [HOME.x + 1.5, HOME.z + 3.6]; };
  const homeOf = (m, u) => { const q = m.id && builtOf('quarters'); return q ? doorOf(q) : [u.home.x, u.home.z]; };
  const inZone = (m, f) => !m.zone || !m.zone.length || m.zone.includes(parcelOf((f.y + (f.h >> 1)) * GW + f.x + (f.w >> 1)));
  function work(m, u, k, t, used) {
    const type = k.j.type, key = m.id + type;
    if (!(key in used)) {
      used[key] = null;
      for (const tl of JOBTOOL[type] || []) if ((used[tl] || 0) < S.tools[tl]) { used[tl] = (used[tl] || 0) + 1; used[key] = tl; break; }
    }
    u.gear = used[key];
    const sk = SKILL_OF[type], was = lvl(m.xp[sk]);
    const hc = hcOf(k.j) / (u.gear ? F.TOOLS[u.gear].x[type] * (pk('crew', 'machines') ? 1.25 : 1) : 1) / ((1 + 0.15 * (was - 1)) * (m.energy < 25 ? 0.6 : 1)), need = (1 - k.j.prog[k.k]) * hc, use = Math.min(t, need), i = cellOf(k.f, k.k);
    k.j.prog[k.k] = use >= need - 1e-9 ? 1 : k.j.prog[k.k] + use / hc;
    m.xp[sk] += use * (pk('crew', 'people') ? 1.5 : 1); m.energy = Math.max(0, m.energy - use * (DRAIN[type] || 4) * (u.gear ? 0.5 : 1));
    if (lvl(m.xp[sk]) > was) { log(`${m.name} is now ${LVNAME[was + 1].toLowerCase()} at ${SKILLS[sk].toLowerCase()} — ${15 * was}% faster than a novice.`, 'gain'); { const fg = figs.get(m.id); if (fg) popWorld(fg.position.x, 2.4, fg.position.z, `${m.name}: ${SKILLS[sk]} ↑`, 'lvl'); } beep([523, 659, 784], 0.07); }
    if (type === 'clear') { S.land.grass[i] = 1 - k.j.prog[k.k]; dirty.add(i); }
    if (type === 'till') { S.land.till[i] = k.j.prog[k.k]; S.land.grass[i] = 0; dirty.add(i); }
    if (k.j.prog[k.k] >= 1) { cellDone(k.f, k.j, k.k); dropTask(u); nextJob(k.f); }
    return t - use;
  }
  function crewStep(dh, working) {
    const used = {};
    for (const m of S.crew) {
      const fig = figs.get(m.id); if (!fig) continue;
      const u = fig.userData; let t = dh, guard = 0;
      if (u.held) continue;                                  // dangling from your cursor
      const hm = homeOf(m, u);
      if (!working) { dropTask(u); u.gear = null; u.anim = walkTo(fig, hm[0], hm[1], t) > 0 ? 'idle' : 'walk'; continue; }
      u.anim = 'idle';
      while (t > 1e-5 && guard++ < 24) {
        let k = u.task;
        if (k && (k.f.jobs[0] !== k.j || k.j.prog[k.k] >= 1 || !S.fields.includes(k.f) || (m.pin && m.pin !== k.f.id) || !inZone(m, k.f))) { dropTask(u); k = null; }
        if (!k) k = u.task = findTask(m, fig);
        if (!k) { u.gear = null; u.anim = walkTo(fig, hm[0], hm[1], t) > 0 ? 'idle' : 'walk'; break; }
        const sup = SUPPLY[k.j.type];
        if (sup && u.loaded !== k.j) {
          const sp = supplyPoint(sup); t = walkTo(fig, sp[0], sp[1], t);
          if (t <= 0) { u.anim = 'walk'; u.fetching = true; break; }
          u.loaded = k.j;
        }
        u.fetching = false;
        t = walkTo(fig, wx(k.f.x + k.k % k.f.w), wz(k.f.y + Math.floor(k.k / k.f.w)), t);
        if (t <= 0) { u.anim = 'walk'; break; }
        u.anim = 'work'; u.job = k.j.type;
        t = work(m, u, k, t, used);
      }
    }
  }

  // ───────────────────────── simulation ─────────────────────────
  function bearingFactor(p, c) {
    const yrs = (p.age - c.days) / 365;
    let f = Math.min(1, 0.3 + 0.7 * yrs / c.ramp);
    if (yrs > c.life) f *= 0.5;
    return f;
  }
  function estQty(p) {
    const c = C[p.crop], size = area(p) * p.frac;
    if (c.model === 'continuous') return p.stock * size;
    return c.yield * size * bonus(p.crop) * (p.health / 100) * p.care * phFactor(p, c) * (pk('focus', 'veg') ? 1.12 : 1) * (1 - 0.1 * Math.min(3, p.repeat || 0));
  }
  function harvest(p) {
    const c = C[p.crop], id = p.crop, qty = Math.round(estQty(p)), income = qty * price(id);
    S.money += income; book('inc', c.name, income);
    S.stats.sales++; if (p.care >= 0.9) S.stats.clean++; if (c.model === 'continuous') S.stats.treeSales++; if (id === 'durian') S.stats.durian++;
    if (c.market === 'local') S.mult[id] = Math.max(c.lo || 0.5, S.mult[id] * Math.pow(0.92, area(p) * p.frac * (pk('market', 'whole') ? 0 : pk('focus', 'mixed') ? 0.5 : 1)));
    p.ready = false; p.over = 0;
    let tail = '';
    if (c.model === 'continuous') { p.stock = 0; p.since = 0; }
    else {
      p.harvests++;
      if (p.harvests >= c.harvests) {
        // Rotation runs itself: once a field has grown two different crops it alternates between them.
        const before = p.prev; clearCrop(p);
        if (before && before !== id) p.alt = before;
        const next = p.auto.replant ? (rotates(id) ? (p.alt && p.alt !== id ? p.alt : null) : id) : null;
        if (next && order(p, 'plant', true, next)) tail = ` Replanting with ${C[next].name}.`;
        else tail = next ? ' Not enough cash to replant.' : ' The field is empty — pick the next crop.';
      }
    }
    log(`${fname(p)}: sold ${qty.toLocaleString()} ${c.unit} of ${c.name} for ${rm(income)}.${tail}`, 'gain');
    beep([784, 988, 1175, 1568, 2093], 0.06, 0.05);
    popField(p, '+' + rm(income), 'gain big');
    toast(`<b>Sold</b> ${qty.toLocaleString()} ${c.unit} of ${c.name} <span class="plus">+${rm(income)}</span><small>${tail.trim() || 'The buyer collected it at the farm gate.'}</small>`);
    checkGoals();
  }
  function becameReady(p) {
    p.ready = true; p.over = 0;
    if (p.auto.harvest) { order(p, 'harvest', true); log(`${fname(p)}: ${C[p.crop].name} is ready — harvest ordered.`); }
    else alertEvent(`${fname(p)}: ${C[p.crop].name} is ready to harvest.`);
  }
  function standingOrders(p) {
    if (!p.crop) return;
    const c = C[p.crop];
    if (p.auto.water && !S.raining && (c.model === 'flush' || p.age < 365) && p.moisture < c.water + 10) order(p, 'water', true);
    if (p.auto.spray && p.pest) order(p, 'spray', true);
    if (p.auto.harvest && p.ready) order(p, 'harvest', true);
  }
  function tickField(p, month, flood) {
    p.moisture += S.raining ? 32 : -10;
    if (p.irrigation || (R().canal && p.crop === 'padi')) p.moisture = Math.max(p.moisture, 80);
    p.moisture = clamp(p.moisture, 0, 100);
    if (p.limed > 0) { const d = Math.min(p.limed, F.LIME.rise / F.LIME.wait); p.ph = Math.min(7.5, p.ph + d); p.limed -= d; }
    if (!p.crop) return;
    const c = C[p.crop], flush = c.model === 'flush';
    p.age++;
    p.care = Math.min(1, p.care + 0.002 * (pk('soil', 'organic') ? 2 : 1));
    p.ph = Math.max(R().soil.ph, p.ph - 0.0004 * (pk('soil', 'chem') ? 4 : pk('soil', 'organic') ? 0 : 1));      // fertiliser and rain slowly turn the soil acid again
    let stress = false;
    if ((flush || p.age < 365) && p.moisture < c.water) {
      stress = true; p.health -= 3;
      if (!p.thirsty) { p.thirsty = true; alertEvent(`${fname(p)}: ${c.name} is short of water.`); }
    } else p.thirsty = false;
    if (flood && !c.wet && (flush || p.age < 365)) p.health -= flush ? 30 : 15;
    if (p.pest) { stress = true; p.health -= flush ? 4 : 1.5; }
    else if (p.age > 10 && Math.random() < c.pestRate * pestX(p)) {
      const pe = c.pests[Math.floor(Math.random() * c.pests.length)];
      p.pest = pe.name;
      if (p.auto.spray) log(`${fname(p)}: ${pe.name} on the ${c.name}. ${pe.sign}`, 'warn');
      else alertEvent(`${fname(p)}: ${pe.name} on the ${c.name}. ${pe.sign}`);
    }
    if (!stress) p.health = Math.min(100, p.health + 0.5);
    if (p.health <= 0) { alertEvent(`${fname(p)}: the ${c.name} crop died.`); cancelJobs(p); clearCrop(p); return; }
    for (const s of c.guide.steps) {        // the crop calendar: each step falls due, and is lost if left too long
      const late = stepDue(p, s); if (late === null || late < 0 || p.jobs.some(j => j.step === s.id)) continue;
      const n = p.done[s.id] || 0, kind = s.mat ? 'fert' : 'tend';
      if (late > (s.win || 7)) {
        p.care *= 1 - s.miss * (pk('soil', 'organic') ? 0.5 : 1); p.done[s.id] = n + 1;
        log(`${fname(p)}: missed — ${s.name}. ${s.why}`, 'warn');
      } else if (p.auto.fert) order(p, kind, true, s.id);
      else if ((p.told[s.id] || 0) <= n) { p.told[s.id] = n + 1; alertEvent(`${fname(p)}: due now — ${s.name}.`); }
    }

    if (flush) {
      if (p.age >= c.days + p.harvests * (c.regrow || 0)) {
        if (!p.ready) becameReady(p);
        else if (++p.over > c.window) p.health -= 5;
      }
    } else if (p.age >= c.days) {
      const f = bearingFactor(p, c);
      let daily = c.season ? (c.season.includes(month) ? c.annual * f / (c.season.length * 30.5) : 0) : c.annual * f / 365;
      if (c.rainStops) daily = S.raining ? 0 : daily * 1.9;
      if (c.lowMonths && c.lowMonths.includes(month)) daily *= 0.5;
      daily *= bonus(p.crop) * p.care * phFactor(p, c) * p.health / 100 * (pk('focus', 'trees') ? 1.12 : 1);
      p.since++;
      if (daily > 0) p.stock = Math.min(p.stock + daily, daily * c.round * 2);
      else if (c.season) { p.stock *= 0.7; if (p.stock < 1) p.stock = 0; }
      const ready = p.stock >= 1 && p.since >= c.round;
      if (ready && !p.ready) becameReady(p);
      else if (!ready) p.ready = false;
    }
    standingOrders(p);
  }
  function regrow() {          // grass comes back on land nobody is working
    const L = S.land;
    for (let i = 0; i < NC; i++) {
      if (!L.own[parcelOf(i)] || L.grass[i] >= 1 || L.path[i] || blockedAt[i]) continue;
      const f = fieldAt[i];
      if (f && (f.crop || f.jobs.length)) continue;
      L.grass[i] = Math.min(1, L.grass[i] + (f ? 0.008 : 0.012));
      if (L.grass[i] > 0.5) L.till[i] = 0;
    }
    allDirty = true;
  }
  function monthEnd() {
    spend(payroll(), 'Wages');
    { const r = $('money').getBoundingClientRect(); popAt(r.left + r.width / 2, r.bottom + 6, '−' + rm(payroll() + E.living) + ' monthly bills', 'cost'); }
    spend(E.living, 'Living costs');
    spend(S.loan * E.loanRate / 12, 'Loan interest');
    if (S.money < 0) {
      const can = Math.min(Math.ceil(-S.money / 1000) * 1000, loanCap() - S.loan);
      if (can > 0) { S.loan += can; S.money += can; alertEvent(`Out of cash — the bank extended your loan by ${rm(can)}.`); }
      if (S.money < 0) bankrupt();
    }
    checkGoals();
  }
  function newYear() {
    const y = yearNo() - 1, L = S.ledger[y];
    if (L) {
      const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
      log(`Year ${y} closed: income ${rm(sum(L.inc))}, costs ${rm(sum(L.exp))}.`, 'gain');
    }
    delete S.ledger[y - 2];
    S.elnino = Math.random() < 0.2;
    if (S.elnino) alertEvent('El Niño forecast: expect a hot, dry spell from February to August.');
  }
  function tick() {
    S.day++;
    const d = dateOf(S.day), month = d.getMonth();
    if (month === 0 && d.getDate() === 1) newYear();
    if (d.getTime() === WAGE_RISE.getTime()) alertEvent(`The national minimum wage rises to ${rm(E.wage2027)} a month.`);
    S.raining = Math.random() < R().rain[month] * (S.elnino && month >= 1 && month <= 7 ? 0.6 : 1);
    S.rainStreak = S.raining ? S.rainStreak + 1 : 0;
    const flood = S.rainStreak === 5 && R().flood.includes(month);
    if (flood) alertEvent('Banjir kilat! Days of rain have flooded the fields — dry-land crops are damaged.');
    for (const id in C) {
      const c = C[id], sw = c.swing || 0.02;
      if (c.market === 'world') S.mult[id] = clamp(S.mult[id] + rand(-0.015, 0.015), 0.7, 1.4);
      else if (c.market === 'local') S.mult[id] = clamp(S.mult[id] + (1 - S.mult[id]) * 0.015 + rand(-sw, sw), c.lo || 0.5, c.hi || 1.4);
    }
    for (const m of S.crew) m.energy = 100;          // a night's sleep
    for (const f of S.fields) tickField(f, month, flood);
    regrow();
    if (d.getDate() === 1) monthEnd();
    if (S.day % 10 === 0 && !S.over) save();
  }
  function advance(dh) {       // move the clock on by a fraction of an hour
    crewStep(dh, S.hour >= DAY_START && S.hour < DAY_END);
    S.hour += dh;
    if (S.hour >= 24) { S.hour -= 24; tick(); }
  }

  // ───────────────────────── goals, win and lose ─────────────────────────
  const croppedCells = () => S.fields.reduce((a, f) => a + (f.crop ? f.has.reduce((x, y) => x + y, 0) : 0), 0);
  const JOURNEY = [
    { name: 'Learn your land', real: 'A new farmer does not start by buying things. They get the soil tested, talk to the district agriculture office, and try one small plot of a fast crop to learn on.',
      tasks: [
        ['Mark out a small field', () => S.fields.length > 0, HOW_MARK + ' 4×4 squares is plenty.'],
        ['Test the soil', () => S.stats.tests > 0, 'Click your field, then press “Test the soil”. It tells you the pH.'],
        ['Plant your first crop', () => S.stats.planted > 0, 'Click the field, “Choose a crop to plant”, and pick a fast one such as kangkung. You and the crew clear, till and plant it.'],
        ['Sell your first harvest', () => S.stats.sales > 0, 'Your crew waters, feeds and treats the crop by itself. When it is ready they harvest it and the buyer pays on the spot. Speed time up with 2 or 3.']],
      reward: 'You register as a farmer with the Department of Agriculture. With a first sale on record, the bank will lend up to RM20,000.' },
    { name: 'Find your market', real: 'Fast vegetables bring in cash every few weeks. The next problem is selling: a steady buyer matters more than a big harvest.',
      tasks: [
        ['Sell 4 harvests', () => S.stats.sales >= 4, 'There is no separate selling step: when a crop is ready, “Harvest and sell” picks it and the buyer pays on the spot (the Harvest standing order does it for you). Then replant — and rotate to a different short crop.'],
        ['Lime a field to correct its pH', () => S.stats.limed > 0, 'On a field whose pH is below what the crop wants, press “Lime” under Land, then wait two weeks before planting.'],
        ['Buy your first machine', () => S.stats.machines > 0, 'Farm office → Machines. A brush cutter is the cheapest and saves the most sweat.']],
      reward: 'Buyers know your name.' },
    { name: 'Grow the business', real: 'With steady sales, one pair of hands becomes the limit. Farmers take on help, train them, and put in irrigation so a dry month cannot wipe out a crop.',
      tasks: [
        ['Hire a worker', () => S.crew.length > 1, 'Farm office → Crew → Hire. Make sure harvests can cover the monthly wage first.'],
        ['Send someone on a training course', () => S.stats.courses > 0, 'Farm office → Crew, then “Course” beside a skill.'],
        ['Install irrigation on a field', () => S.fields.some(f => f.irrigation), 'Click a field and press “Irrigation” under Land.'],
        ['Have 0.5 ha under crop at once', () => croppedCells() >= 80, 'That is 80 squares planted at the same time, across any number of fields.']],
      reward: 'You qualify for a young-agropreneur grant of RM15,000, and the bank raises your limit to RM60,000.', cash: 15000 },
    { name: 'Farm to a standard', real: 'Supermarkets and exporters only buy from farms that keep records, store chemicals safely and handle produce cleanly. In Malaysia that is the myGAP certificate.',
      tasks: [
        ['Sell 12 harvests', () => S.stats.sales >= 12, 'Keep the fields turning over.'],
        ['Finish a crop with care at 90% or better', () => S.stats.clean > 0, 'Do every calendar step on time for one whole crop, or switch on the Calendar standing order.'],
        ['Build a fertiliser store', () => !!S.upg.store, 'Farm office → Buildings.'],
        ['Build a packing shed', () => !!S.upg.packing, 'Farm office → Buildings.']],
      reward: 'myGAP certified: a further 10% on local-market prices.' },
    { name: 'Plant for the long term', real: 'Cash crops pay for the trees. Fruit and plantation crops take years to bear, then pay for decades.',
      tasks: [
        ['Own 3 ha of land', () => ownedCount() >= 30, 'Click the darker land beside yours to buy it, 0.1 ha at a time.'],
        ['Own a tractor', () => S.tools.tractor > 0, 'Farm office → Machines.'],
        ['Sell a tree-crop harvest', () => S.stats.treeSales > 0, 'Papaya is the quickest tree crop, about nine months to first fruit.']],
      reward: 'You are a commercial grower, known in the district.' },
    { name: 'Tauke kebun', real: 'A farm that runs on its crew and its trees, with the owner managing rather than digging.',
      tasks: [['Net worth of RM1,000,000', () => netWorth() >= 1e6, 'Land, machines and cash all count. Long-lived tree crops on a lot of land get you there.']], reward: '' }
  ];
  function choiceHTML() {
    const k = S.choose, c = CHOICES[k];
    return `<div class="wintop"><h2>${c.title}</h2></div><p>${c.intro}</p><p class="sub">This decision is permanent and shapes the rest of the farm.</p><div class="grid">` +
      Object.entries(c.opts).map(([id, o]) => `<div class="item"><h4>${o[0]}</h4><span>${o[1]}</span><span class="good">${o[2]}</span><span class="bad">${o[3]}</span><div class="foot"><span></span><button class="go" data-act="choose" data-arg="${k}:${id}">Choose this</button></div></div>`).join('') + '</div>';
  }
  const taskDone = (st, i) => !!S.goals[st + ':' + i];
  function checkGoals() {
    while (S.stage < JOURNEY.length) {
      const J = JOURNEY[S.stage]; let all = true;
      J.tasks.forEach((t, i) => {
        if (!taskDone(S.stage, i) && t[1]()) { S.goals[S.stage + ':' + i] = true; log(`Done: ${t[0]}.`, 'gain'); beep([523, 659, 784], 0.07); }
        if (!taskDone(S.stage, i)) all = false;
      });
      if (!all) return;
      S.stage++;
      if (J.cash) { S.money += J.cash; book('inc', 'Grants', J.cash); }
      if (S.stage === JOURNEY.length) {
        setSpeed(0);
        showModal(`<h1>TAUKE KEBUN</h1><p>Your farm in ${R().name} is worth over a million ringgit after ${yearNo()} years. Tahniah!</p><p>You can keep farming for as long as you like.</p><button data-m="close">Keep farming</button>`);
      } else {
        alertEvent(`Stage complete — ${J.name}. ${J.reward}`); beep([523, 659, 784, 1047], 0.09);
        const ch = CHOICE_AFTER[S.stage - 1];
        if (ch && !S.pick[ch]) { S.choose = ch; setSpeed(0); showModal(choiceHTML()); return; }
      }
    }
  }
  function bankrupt() {
    S.over = true; setSpeed(0);
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* storage unavailable */ }
    showModal(`<h1>BANKRUPT</h1><p>The cash ran out and the bank will not lend any more. After ${yearNo()} years the farm in ${R().name} has to be sold.</p><p>Farming a small holding is hard: start with a small field you can manage by hand, and do not hire before the harvests can pay the wages.</p><button data-m="menu">Back to menu</button>`);
  }

  // ───────────────────────── player actions ─────────────────────────
  const selField = () => sel && sel.t === 'field' ? fieldById(sel.id) : null;
  function rectOk(r) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      const i = y * GW + x;
      if (!S.land.own[parcelOf(i)]) return 'land'; if (fieldAt[i]) return 'field'; if (blockedAt[i] || S.land.path[i]) return 'built';
    }
    return '';
  }
  let tool = null, buildOpen = false, zoneMode = null, barSig = '';
  const canBuild = i => S.land.own[parcelOf(i)] && !fieldAt[i] && !blockedAt[i] && !S.land.path[i];
  function setTool(t) {
    tool = t; if (t) { buildOpen = true; zoneMode = null; sel = null; $('panel').classList.add('min'); }
    document.body.classList.toggle('building', !!t); toolBox.visible = false; refresh();
  }
  function footprint(c) {                                    // the squares a building would cover, and whether it fits
    const d = BDEF[tool]; let ok = c.x + d.w <= GW && c.y + d.h <= GH;
    for (let y = c.y; ok && y < c.y + d.h; y++) for (let x = c.x; x < c.x + d.w; x++) if (!canBuild(y * GW + x)) ok = false;
    return { d, ok: ok && S.money >= UPG[tool][1] };
  }
  function toolAt(c, first) {
    if (!inGrid(c)) return;
    const i = c.y * GW + c.x, L = S.land;
    if (zoneMode !== null) {
      const m = S.crew.find(m => m.id === zoneMode); if (!m || !first || !L.own[parcelOf(i)]) return;
      m.zone = m.zone || []; const pz = parcelOf(i), at = m.zone.indexOf(pz);
      if (at >= 0) m.zone.splice(at, 1); else m.zone.push(pz);
      beep([500], 0.04, 0.02); refresh(); return;
    }
    if (tool === 'path') {
      if (canBuild(i) && S.money >= PATH_COST) { spend(PATH_COST, 'Buildings'); L.path[i] = 1; L.grass[i] = 0; dirty.add(i); paintPaths(); beep([420], 0.03, 0.02); }
    } else if (tool === 'doze') {
      if (L.path[i]) { L.path[i] = 0; paintPaths(); dirty.add(i); }
      else if (blockedAt[i] && first) {
        const b = blockedAt[i], back = UPG[b.type][1] / 2;
        S.builds = S.builds.filter(x => x !== b); S.upg[b.type] = false; S.money += back; book('exp', 'Buildings', -back);
        syncBuilds(); allDirty = true; log(`Removed the ${UPG[b.type][0].toLowerCase()} (${rm(back)} back).`);
      }
    } else if (tool && first) {
      const { d, ok } = footprint(c), type = tool;
      if (!ok) { beep([150], 0.1); toast(S.money < UPG[type][1] ? `<b>Not enough cash</b><small>${UPG[type][0]} costs ${rm(UPG[type][1])}.</small>` : '<b>Does not fit there</b><small>It needs clear land of your own, with no field or path in the way.</small>'); return; }
      spend(UPG[type][1], 'Buildings'); S.builds.push({ type, x: c.x, y: c.y }); S.upg[type] = true;
      for (let y = c.y; y < c.y + d.h; y++) for (let x = c.x; x < c.x + d.w; x++) { L.grass[y * GW + x] = 0; L.till[y * GW + x] = 0; }
      syncBuilds(); allDirty = true; popWorld(c.x + d.w / 2 - GW / 2, 1.5, c.y + d.h / 2 - GH / 2, '−' + rm(UPG[type][1]), 'cost');
      log(`Built: ${UPG[type][0].toLowerCase()}.`, 'gain'); beep([440, 550, 660]); checkGoals(); setTool(null);
    }
  }
  function hoverTool(c) {
    if (!tool || tool === 'path' || tool === 'doze' || !inGrid(c)) { toolBox.visible = false; return; }
    const { d, ok } = footprint(c);
    toolBox.visible = true; toolBox.position.set(c.x - GW / 2, 0, c.y - GH / 2); toolBox.scale.set(d.w, 1, d.h); toolBox.material.color.set(ok ? 0x7dff7a : 0xff5040);
  }
  function act(a, arg) {
    if (S.over) return;
    if (a === 'buildmode') { buildOpen = !buildOpen; if (!buildOpen) setTool(null); else refresh(); return; }
    if (a === 'place') { setTool(arg === 'done' ? null : arg); if (arg === 'done') { buildOpen = false; refresh(); } return; }
    if (a === 'zone') { zoneMode = zoneMode === +arg ? null : +arg; tool = null; if (zoneMode !== null) toast('<b>Paint a work area</b><small>Tap blocks of your land to add or remove them, then press Done.</small>'); refresh(); return; }
    if (a !== 'remove') confirmRemove = false;
    if (a === 'decide' && S.choose) { showModal(choiceHTML()); return; }
    if (a === 'markmode') { setMark(true); return; }
    if (a === 'choose') {
      const [k, v] = String(arg).split(':');
      if (S.choose === k && CHOICES[k].opts[v]) { S.pick[k] = v; S.choose = null; log(`Decided: ${CHOICES[k].opts[v][0]}. ${CHOICES[k].opts[v][2]}`, 'gain'); beep([440, 550, 660]); checkGoals(); refresh(); }
      return;
    }
    const f = selField();
    if (a === 'hire') {
      if (S.crew.length >= crewCap()) log(S.upg.quarters ? 'The farm cannot house any more workers.' : 'No room for more workers — build workers\' quarters first.', 'warn');
      else { const id = S.nextCrew++, m = newHand(id, NAMES[(id - 1) % NAMES.length]); S.crew.push(m); log(`Hired ${m.name} (${rm(wageOf(m))} a month).`); beep([440, 550]); checkGoals(); }
    }
    else if (a === 'fire' && +arg) { const m = S.crew.find(m => m.id === +arg); if (m) { S.crew = S.crew.filter(x => x !== m); log(`Let ${m.name} go.`); } }
    else if (a === 'train') {
      const [id, sk] = String(arg).split(':'), m = S.crew.find(m => m.id === +id), l = m && lvl(m.xp[sk]);
      if (m && l < 3 && pay(courseCost(), 'pay for the course', 'Training')) { m.xp[sk] = LV[l]; S.stats.courses++; log(`${m.name} took a short course in ${SKILLS[sk].toLowerCase()} and is now ${LVNAME[l + 1].toLowerCase()}.`, 'gain'); beep([440, 550, 660]); checkGoals(); }
    }
    else if (a === 'upg' && UPG[arg] && !S.upg[arg] && pay(UPG[arg][1], 'build the ' + UPG[arg][0].toLowerCase(), 'Buildings')) { S.upg[arg] = true; log(`Built: ${UPG[arg][0].toLowerCase()}.`, 'gain'); beep([440, 550, 660]); checkGoals(); }
    else if (a === 'borrow') {
      if (S.loan >= loanCap()) log('The bank will not lend any more yet.', 'warn');
      else { S.loan += E.loanStep; S.money += E.loanStep; log(`Borrowed ${rm(E.loanStep)} at ${E.loanRate * 100}% a year.`); beep([440, 550]); }
    }
    else if (a === 'repay' && S.loan > 0) {
      const amt = Math.min(E.loanStep, S.loan);
      if (S.money >= amt) { S.money -= amt; S.loan -= amt; log(`Repaid ${rm(amt)} of the loan.`); beep([550, 440]); }
      else log('Not enough cash to repay.', 'warn');
    }
    else if (a === 'tool' && pay(toolPrice(arg), 'buy a ' + F.TOOLS[arg].name.toLowerCase(), 'Machinery')) {
      S.tools[arg]++; S.stats.machines++; log(`Bought a ${F.TOOLS[arg].name.toLowerCase()}.`); beep([440, 550, 660]); checkGoals();
    }
    else if (a === 'free') { const m = S.crew.find(m => m.id === +arg); if (m) m.pin = 0; }
    else if (a === 'buy' && sel && sel.t === 'parcel' && !S.land.own[sel.p] && pay(R().land, 'buy this land', 'Land')) {
      S.land.own[sel.p] = true; sel = null; drawLines(); allDirty = true; log('Bought 0.1 ha of land. It is overgrown and needs clearing.'); beep([440, 550, 660]); checkGoals();
    }
    else if (a === 'mark' && sel && sel.t === 'rect' && !rectOk(sel)) {
      const nf = newField(sel.x, sel.y, sel.w, sel.h); S.fields.push(nf); indexFields(); checkGoals(); sel = { t: 'field', id: nf.id };
      log(`${fname(nf)} marked out: ${ha(nf.w * nf.h)}.`); beep([300, 360]);
    }
    else if (a === 'go') sel = { t: 'field', id: +arg };
    else if (f) {
      if (a === 'crops') { showModal(cropsHTML(f), () => { const g = selField(); return g ? cropsHTML(g) : ''; }); $('modalCard').scrollTop = 0; return; }
      if (a === 'clear') order(f, 'clear');
      else if (a === 'till') order(f, 'till');
      else if (a === 'plant' && !f.crop) order(f, 'plant', false, arg);
      else if (a === 'water' || a === 'harvest' || a === 'lime') order(f, a);
      else if (a === 'step') { const s = stepOf(f, arg); if (s) order(f, s.mat ? 'fert' : 'tend', false, arg); }
      else if (a === 'test' && !f.tested && pay(F.LIME.test, 'test the soil', 'Field work')) { f.tested = true; S.stats.tests++; checkGoals(); log(`${fname(f)}: soil test — pH ${f.ph.toFixed(1)}.`); }
      else if (a === 'pick' || a === 'guide') { showModal(guideHTML(a === 'pick' ? arg : f.crop, f, a === 'pick')); return; }
      else if (a === 'spray' && f.pest) order(f, 'spray');
      else if (a === 'remove' && f.crop) { if (!confirmRemove) confirmRemove = true; else { confirmRemove = false; cancelJobs(f); order(f, 'remove'); } }
      else if (a === 'irrigate' && !f.irrigation && pay(F.COST.irrigation * area(f), 'install irrigation', 'Irrigation')) { f.irrigation = true; checkGoals(); f.moisture = Math.max(f.moisture, 80); log(`${fname(f)}: irrigation installed.`); beep([440, 550]); }
      else if (a === 'cancel') { cancelJobs(f); log(`${fname(f)}: orders cancelled.`); }
      else if (a === 'auto') f.auto[arg] = !f.auto[arg];
      else if (a === 'pin') { const m = S.crew.find(m => m.id === +arg); if (m) m.pin = m.pin === f.id ? 0 : f.id; }
      else if (a === 'unmark' && !f.crop) {
        cancelJobs(f); S.fields = S.fields.filter(x => x !== f); for (const m of S.crew) if (m.pin === f.id) m.pin = 0;
        sel = null; indexFields(); log(`${fname(f)} is no longer a field.`);
      }
      if (a !== 'auto' && a !== 'pin' && a !== 'remove') beep([330, 392], 0.05, 0.03);
    }
    syncCrew(); refresh();
  }

  // ───────────────────────── visuals sync ─────────────────────────
  const FV = new Map();     // field id -> { obj, key, mark, at }
  function buildCrop(f, stage) {
    const root = new THREE.Group(), step = STEP[f.crop] || 1, s = 0.25 + 0.75 * stage / 5, off = (step - 1) / 2;
    for (let k = 0; k < f.has.length; k++) {
      const lx = k % f.w, lz = Math.floor(k / f.w);
      if (!f.has[k] || lx % step || lz % step) continue;
      seed = (f.id * 7919 + k * 104729 + 1) >>> 0;
      const pg = new THREE.Group();
      pg.position.set(wx(f.x + lx) + Math.min(off, (f.w - 1 - lx) / 2) + sr(-0.12, 0.12), 0.06, wz(f.y + lz) + Math.min(off, (f.h - 1 - lz) / 2) + sr(-0.12, 0.12));
      pg.rotation.y = sr(0, 6.28); pg.scale.setScalar(s * sr(0.9, 1.1));
      BUILD[f.crop](pg); root.add(pg);
    }
    return bake(root);
  }
  function dropObj(v) { if (v.obj) { scene.remove(v.obj); for (const o of v.obj.children) o.geometry.dispose(); v.obj = null; } }
  function syncFields(now) {
    for (const [id, v] of FV) if (!S.fields.some(f => f.id === id)) { dropObj(v); scene.remove(v.mark); FV.delete(id); }
    for (const f of S.fields) {
      let v = FV.get(f.id);
      if (!v) {
        v = { obj: null, key: '', at: 0, mark: new THREE.Mesh(G.oct, markMat.ready) };
        v.mark.scale.set(0.35, 0.5, 0.35); v.mark.position.set(f.x + f.w / 2 - GW / 2, 2.6, f.y + f.h / 2 - GH / 2); scene.add(v.mark); FV.set(f.id, v);
      }
      const c = f.crop && C[f.crop], g = c ? Math.min(1, f.age / c.days) : 0, stage = Math.round(g * 5), n = f.has.reduce((a, b) => a + b, 0);
      const key = c && n ? f.crop + '|' + stage + '|' + n : '';
      if (key !== v.key && now - v.at > 250) { v.at = now; v.key = key; dropObj(v); if (key) { v.obj = buildCrop(f, stage); scene.add(v.obj); } }
      if (v.obj) for (const o of v.obj.children) {
        if (o.userData.fruit) o.visible = f.ready;
        if (o.userData.ripe) o.material = g > 0.85 ? o.userData.ripe : o.userData.green;
      }
      const kind = !c ? null : f.pest ? 'pest' : f.ready ? 'ready' : f.thirsty ? 'dry' : null;
      v.mark.visible = !!kind;
      if (kind) {
        v.mark.material = markMat[kind];
        v.mark.position.y = (TALL[f.crop] ? 1.5 + TALL[f.crop] * g : 2.4) + Math.sin(now / 330) * 0.15; v.mark.rotation.y = now / 500;
      }
    }
  }
  function resetWorld() {
    for (const v of FV.values()) { dropObj(v); scene.remove(v.mark); } FV.clear();
    for (const g of figs.values()) scene.remove(g, g.userData.tractor); figs.clear(); claims.clear();
    syncCrew(); indexFields(); syncBuilds();
  }

  // ───────────────────────── UI ─────────────────────────
  let actionSig = '';
  const pct = v => `<b>${Math.round(v)}%</b>`;
  const row = (a, b) => `<div class="row"><span>${a}</span><span>${b}</span></div>`;
  const tipAttr = t => t ? ` data-tip="${String(t).replace(/"/g, '&quot;')}"` : '';
  const btn = (a, label, arg, cls, tip) => `<button data-act="${a}"${arg !== undefined && arg !== null ? ` data-arg="${arg}"` : ''}${cls ? ` class="${cls}"` : ''}${tipAttr(tip)}>${label}</button>`;
  const bar = (v, cls) => `<div class="bar ${cls || ''}"><b style="width:${clamp(v, 0, 100)}%"></b></div>`;
  const meter = (label, v, cls) => `<div><span>${label} <b>${Math.round(v)}%</b></span>${bar(v, cls)}</div>`;
  const jobPct = j => 100 - 100 * j.prog.reduce((a, p) => a + (1 - p), 0) / j.n;
  const handHours = j => j.prog.reduce((a, p) => a + (1 - p), 0) * hcOf(j);
  function doingWhat(m) {
    const fig = figs.get(m.id), u = fig && fig.userData;
    if (!(S.hour >= DAY_START && S.hour < DAY_END)) return 'resting';
    if (!u || !u.task) return m.pin ? 'waiting for orders' : 'idle';
    if (u.fetching) return `fetching ${SUPPLY[u.task.j.type] === 'nursery' ? 'seedlings' : 'supplies'} for ${fname(u.task.f)}`;
    return `${u.task.j.label ? u.task.j.label.toLowerCase() : DOING[u.task.j.type]} · ${fname(u.task.f)}` + (u.gear ? ` (${F.TOOLS[u.gear].name.toLowerCase()})` : '');
  }
  const dueSteps = f => f.crop ? C[f.crop].guide.steps.filter(s => { const l = stepDue(f, s); return l !== null && l >= 0 && !f.jobs.some(j => j.step === s.id); }) : [];
  const phText = c => `pH ${c.guide.ph[0]}–${c.guide.ph[1]}`;
  function fieldStats(f) {
    const n = f.w * f.h, L = S.land, c = f.crop && C[f.crop];
    let h = `<h2>${fname(f)}</h2><div class="sub">${f.w}×${f.h} squares · ${ha(n)} · ${R().soil.name}${f.irrigation ? ' · irrigated' : ''}</div>`;
    const phCell = `<div><span>Soil pH <b${c && f.tested ? ` class="${phFactor(f, c) < 1 ? 'bad' : 'good'}"` : ''}>${f.tested ? f.ph.toFixed(1) + (f.limed > 0.01 ? ' ↑' : '') : 'not tested'}</b></span><div class="sub">${c ? 'wants ' + phText(c).slice(3) : f.limed > 0.01 ? 'lime is working' : ''}</div></div>`;
    if (!c) {
      let cl = 0, ti = 0; for (let k = 0; k < n; k++) { const i = cellOf(f, k); cl += 1 - L.grass[i]; ti += L.till[i]; }
      h += `<div class="meters">${meter('Cleared', cl / n * 100)}${meter('Tilled', ti / n * 100, 'gold')}${meter('Moisture', f.moisture, 'blue')}${phCell}</div>`;
    } else {
      const flush = c.model === 'flush', pf = phFactor(f, c), due = c.days + f.harvests * (c.regrow || 0);
      h += `<div class="crop">${c.name} <i>${c.en}</i></div>`;
      if (flush) h += `<div class="sub">Day ${f.age} of ${due}` + (c.harvests > 1 ? ` · harvest ${f.harvests + 1} of ${c.harvests}` : '') + `</div>${bar(f.age / due * 100, 'gold')}`;
      else h += `<div class="sub">${(f.age / 365).toFixed(1)} years old · ` + (f.age < c.days ? `bears in ${c.days - f.age} days` : `bearing at ${Math.round(bearingFactor(f, c) * 100)}% of full yield`) + `</div>${bar(f.age / c.days * 100, 'gold')}`;
      h += `<div class="meters">${meter('Health', f.health, f.health < 50 ? 'red' : '')}${meter('Care', f.care * 100, f.care < 0.7 ? 'red' : '')}${meter('Moisture', f.moisture, 'blue')}${phCell}</div>`;
      const pe = f.pest && c.pests.find(p => p.name === f.pest);
      if (f.ready) h += `<div class="note good"><b>Ready: about ${Math.round(estQty(f)).toLocaleString()} ${c.unit}, ${rm(estQty(f) * price(f.crop))}</b>${c.guide.ripe}</div>`;
      if (pe) h += `<div class="note bad"><b>${pe.name}</b>${pe.sign}</div>`;
      if (f.thirsty) h += `<div class="note bad"><b>Short of water</b>Needs at least ${c.water}% soil moisture.</div>`;
      if (f.tested && pf < 1) h += `<div class="note bad"><b>Soil pH is off: yield −${Math.round((1 - pf) * 100)}%</b>${c.name} wants ${phText(c)}.</div>`;
      if (f.frac < 1) h += `<div class="note">${Math.round(f.frac * 100)}% of the field is planted.</div>`;
      if (!flush && (f.age - c.days) / 365 > c.life) h += '<div class="note bad"><b>Past its economic life</b>Uproot and replant.</div>';
      if (!flush && c.season && f.age >= c.days) h += `<div class="note">Fruits in ${c.season.map(m => F.MONTHS[m]).join(', ')}.</div>`;
      const next = c.guide.steps.map(s => [s, stepDue(f, s)]).filter(x => x[1] !== null && x[1] < 0).sort((a, b) => b[1] - a[1])[0];
      if (next) h += `<div class="lab">Coming up</div>${next[0].name} <span class="sub">in ${-next[1]} day${next[1] === -1 ? '' : 's'}</span>`;
    }
    if (f.jobs.length) {
      const j = f.jobs[0];
      h += `<div class="lab">Crew is working on</div><div class="row"><span>${jname(j)}</span><span class="sub">${Math.ceil(handHours(j))} h left by hand</span></div>${bar(jobPct(j))}`;
      if (f.jobs.length > 1) h += `<div class="sub">Then: ${f.jobs.slice(1).map(jname).join(' → ')}</div>`;
    }
    return h;
  }
  const stepLine = (f, s) => (s.mat ? `${kg(s.rate * haOf(f))} ${F.MAT[s.mat].name}` : s.per || 'labour only') + (stepCost(f, s) ? ` · ${rm(stepCost(f, s))}` : '');
  function fieldActions(f) {
    const queued = t => f.jobs.some(j => j.type === t), c = f.crop && C[f.crop], todo = [];
    if (c) {
      const pe = f.pest && c.pests.find(p => p.name === f.pest);
      if (f.ready && !queued('harvest')) todo.push(['harvest', `Harvest and sell <small>about ${rm(estQty(f) * price(f.crop))}</small>`, null, c.guide.how]);
      if (pe && !queued('spray')) todo.push(['spray', `Treat ${pe.name} <small>${rm(F.COST.spray * area(f) * (f.frac || 1))} · ${pe.fix}</small>`]);
      for (const s of dueSteps(f)) todo.push(['step', `${s.name} <small>${stepLine(f, s)}</small>`, s.id, s.why + (s.mat ? ` Rate: ${kg(s.rate)} per hectare${s.per ? ', ' + s.per : ''}.` : '')]);
      if (f.thirsty && !queued('water')) todo.push(['water', 'Water the field']);
    } else if (!queued('plant')) {
      if (!f.tested) todo.push(['test', `Test the soil <small>${rm(F.LIME.test)} · shows the pH, so you know whether to lime</small>`]);
      todo.push(['crops', 'Choose a crop to plant <small>Opens the crop list and each grower\'s guide</small>']);
    }
    let h = '<div class="lab">Do now</div>';
    h += todo.length ? todo.map((t, i) => btn(t[0], t[1], t[2], i ? '' : 'go', t[3])).join('') : `<div class="sub">${f.jobs.length ? 'Orders are in hand.' : 'Nothing needs doing here right now.'}</div>`;

    let land = '';
    if (c) land += btn('water', 'Water', null, 'chip', 'Send someone to water the whole field now.');
    if (!queued('lime') && f.ph < 7) land += btn('lime', `Lime · ${rm(limeCost(f))}`, null, 'chip', `Spread ${kg(F.LIME.rate * 1000 * haOf(f))} of GML (${F.LIME.rate} t/ha). Raises the pH by about ${F.LIME.rise} over ${F.LIME.wait} days. Do it before planting.`);
    if (c && !f.tested) land += btn('test', `Test pH · ${rm(F.LIME.test)}`, null, 'chip', 'Shows the soil pH so you know whether to lime.');
    if (!c && needsClear(f) && !queued('clear')) land += btn('clear', 'Clear grass', null, 'chip', 'Cut the grass without tilling yet.');
    if (!c && needsTill(f) && !queued('till')) land += btn('till', 'Clear and till', null, 'chip', 'Get the soil ready before choosing a crop.');
    if (!f.irrigation) land += btn('irrigate', `Irrigation · ${rm(F.COST.irrigation * area(f))}`, null, 'chip', 'Permanent drip lines: this field never runs dry again.');
    if (land) h += `<div class="lab">Land</div><div class="chips">${land}</div>`;

    if (c) {
      const so = (k, label, tip) => btn('auto', label, k, 'chip' + (f.auto[k] ? ' on' : ''), tip + (f.auto[k] ? ' On — click to turn off.' : ' Off — click to turn on.'));
      h += `<div class="lab">Standing orders</div><div class="chips">${so('fert', 'Calendar', 'The crew does each feeding and field-work step when it falls due.')}${so('water', 'Water', 'The crew waters when the soil gets dry.')}${so('harvest', 'Harvest', 'The crew harvests and sells as soon as the crop is ready.')}${so('spray', 'Pests', 'The crew treats pests and diseases as soon as they are found.')}${so('replant', 'Replant', 'After the last harvest the crew replants by itself, alternating between the last two different crops grown here.')}</div>`;
    }
    h += `<div class="lab">Crew kept on this field</div><div class="chips">${S.crew.map(m => btn('pin', m.name, m.id, 'chip' + (m.pin === f.id ? ' on' : ''), m.pin === f.id ? `${m.name} works only here. Click to release.` : `Keep ${m.name} working on this field only.`)).join('')}</div>`;

    let more = '';
    if (c) more += btn('guide', 'Field notebook', null, 'chip', `The full grower's guide for ${c.name}, with amounts for this field.`);
    if (f.jobs.length) more += btn('cancel', 'Cancel orders', null, 'chip', 'Stops all queued work. Unused materials are refunded.');
    if (c) more += btn('remove', confirmRemove ? 'Click again to uproot' : 'Uproot crop', null, 'chip risk', 'Pull out the whole crop. Cannot be undone.');
    else more += btn('unmark', 'Remove field', null, 'chip risk', 'Stop treating this land as a field. Grass will grow back.');
    return h + `<div class="lab">Field</div><div class="chips">${more}</div>`;
  }
  // crop picker: one card per crop, with what matters for choosing on this particular field
  // How well one crop suits one field as it stands today: every factor that will scale its yield.
  function fitOf(f, id) {
    const c = C[id], m0 = dateOf(S.day).getMonth(), span = Math.max(1, Math.min(12, Math.ceil(c.days / 30.5)));
    let rain = 0, flood = false;
    for (let k = 0; k < span; k++) { const m = (m0 + k) % 12; rain += R().rain[m] / span; if (R().flood.includes(m)) flood = true; }
    const piped = f.irrigation || (R().canal && id === 'padi');
    const o = { bo: bonus(id), ph: f.tested ? phFactor(f, c) : 1, rot: rotates(id) && f.prev === id ? 1 - 0.1 * Math.min(3, (f.repeat || 0) + 1) : 1 };
    o.thirsty = !piped && (id === 'padi' ? rain < 0.6 : c.water >= 45 && rain < 0.42);
    o.flood = flood && !c.wet && c.model === 'flush';
    o.score = o.bo * o.ph * o.rot * (pk('focus', 'veg') && c.model === 'flush' ? 1.12 : pk('focus', 'trees') && c.model !== 'flush' ? 1.12 : 1);
    return o;
  }
  // crop picker: the plot's own figures first, then every crop ranked by how well it suits this plot
  function cropsHTML(f) {
    const n = f.w * f.h, L = S.land, a = area(f), m0 = dateOf(S.day).getMonth();
    let cl = 0, ti = 0; for (let k = 0; k < n; k++) { const q = cellOf(f, k); cl += 1 - L.grass[q]; ti += Math.min(1, L.till[q]); }
    const prep = (n - cl) * F.WORK.clear + (n - ti) * F.WORK.till, rain3 = (R().rain[m0] + R().rain[(m0 + 1) % 12] + R().rain[(m0 + 2) % 12]) / 3;
    const cell = (label, val, sub) => `<div><span>${label} <b>${val}</b></span>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
    let h = `<div class="wintop"><h2>Choose a crop for ${fname(f)}</h2><button data-m="close">Close</button></div>
      <div class="lab">This plot</div><div class="meters three">
      ${cell('Size', ha(n), `${f.w}×${f.h} squares`)}
      ${cell('Soil', R().soil.name)}
      ${cell('Soil pH', f.tested ? f.ph.toFixed(1) + (f.limed > 0.01 ? ' ↑' : '') : 'not tested', f.tested ? (f.limed > 0.01 ? 'lime still working' : '') : 'fit is a guess until you test')}
      ${cell('Water', f.irrigation ? 'irrigated' : Math.round(f.moisture) + '% moist', f.irrigation ? 'never runs dry' : 'rain and watering only')}
      ${cell('Rain, next 3 months', Math.round(rain3 * 100) + '% of days', F.season(m0))}
      ${cell('Last crop here', f.prev ? C[f.prev].name : 'none', f.prev ? 'rotate to a different one' : 'new ground')}
      ${cell('Ready to plant', Math.round(ti / n * 100) + '% tilled', prep > 0.5 ? `about ${Math.ceil(prep)} h of clearing and tilling by hand first` : 'no preparation needed')}
      ${cell('Crew', S.crew.length + (S.crew.length === 1 ? ' person' : ' people'), `${Math.round(n / S.crew.length)} squares each`)}
      </div>`;
    if (!f.tested) h += `<p><button class="go" data-act="test" data-keep="1">Test the soil — ${rm(F.LIME.test)}</button> <span class="sub">Without a test the fit below ignores pH.</span></p>`;
    h += '<div class="lab">Crops, best fit for this plot first</div><div class="grid">';
    const list = Object.keys(C).map((id, k) => ({ id, k, fit: fitOf(f, id) })).sort((x, y) => y.fit.score - x.fit.score || x.k - y.k);
    for (const { id, fit } of list) {
      const c = C[id], flush = c.model === 'flush', pct = Math.round(fit.score * 100);
      const gross = (flush ? c.yield * c.harvests : c.annual) * price(id) * a * fit.score, months = flush ? (c.days + (c.regrow || 0) * (c.harvests - 1)) / 30.5 : 12;
      const time = c.days >= 365 ? (c.days / 365).toFixed(1) + ' years' : c.days + ' days';
      let tags = fit.bo > 1 ? `<span class="tag good">Suits ${R().name} +${Math.round((fit.bo - 1) * 100)}%</span>` : fit.bo < 1 ? `<span class="tag bad">Poor in ${R().name} ${Math.round((fit.bo - 1) * 100)}%</span>` : '';
      tags += !f.tested ? `<span class="tag plain">wants ${phText(c)}</span>` : fit.ph < 1 ? `<span class="tag bad">pH ${f.ph < c.guide.ph[0] ? 'too low' : 'too high'} −${Math.round((1 - fit.ph) * 100)}%</span>` : '<span class="tag good">pH right</span>';
      if (rotates(id) && f.prev) tags += fit.rot < 1 ? `<span class="tag bad">Same as last crop −${Math.round((1 - fit.rot) * 100)}%</span>` : '<span class="tag good">Good rotation</span>';
      if (fit.thirsty) tags += '<span class="tag bad">Dry spell: needs watering</span>';
      if (fit.flood) tags += '<span class="tag bad">Flood season ahead</span>';
      h += `<div class="item"><h4>${c.name}</h4><span class="sub">${c.en}</span>
        <span class="row"><span>Fit for this plot</span><b class="${pct >= 100 ? 'good' : pct < 80 ? 'bad' : ''}">${pct}%${f.tested ? '' : ' ?'}</b></span>${bar(Math.min(100, pct / 1.2), pct < 80 ? 'red' : pct < 100 ? 'gold' : '')}<span>${tags}</span>
        <span class="row"><span>First harvest</span><b>${time}</b></span><span class="row"><span>To plant</span><b>${rm(plantCost(id, f))}</b></span>
        <span class="row"><span>${flush ? 'Expected sales' : 'Sales a year, mature'}</span><b>${rm(gross)}</b></span><span class="row"><span>${flush ? 'Per month of growing' : 'Per month, mature'}</span><b>${rm(gross / months)}</b></span>
        <div class="foot"><button class="chip" data-act="pick" data-arg="${id}">How to grow it</button><button class="go" data-act="plant" data-arg="${id}">Plant</button></div></div>`;
    }
    return h + '</div>';
  }
  // the grower's guide for one crop, with every quantity worked out for this field as well as per hectare
  function guideHTML(id, f, choosing) {
    const c = C[id], g = c.guide, hectares = f.w * f.h * CELL_HA, m2 = Math.round(hectares * 10000);
    const when = s => (s.at <= 0 ? 'At planting' : 'Day ' + s.at) + (s.every ? `, then every ${s.every} days` + (s.until ? ` until day ${s.until}` : '') : '');
    const amount = s => s.mat ? `<b>${kg(s.rate * hectares)}</b> ${F.MAT[s.mat].name}<br>${kg(s.rate)}/ha${s.per ? ' · ' + s.per : ''}` : s.per || '—';
    const pf = phFactor(f, c);
    let h = `<h3>${c.name} — ${c.en}</h3><p>${c.note}</p>
      <p><b>This field:</b> ${fname(f)}, ${hectares.toFixed(3)} ha (${m2.toLocaleString()} m²) — room for about <b>${Math.round(g.perHa * hectares).toLocaleString()}</b> ${g.unit}. One square in the game is about 8 m × 8 m.</p>
      <h3>1. Soil</h3><p>Wants <b>${phText(c)}</b>. ${f.tested ? `This field tested at pH <b>${f.ph.toFixed(1)}</b>${pf < 1 ? ` — outside the range, which locks up nutrients and would cost about ${Math.round((1 - pf) * 100)}% of the yield. ${f.ph < g.ph[0] ? 'Lime it and wait two weeks before planting.' : 'Do not lime this field.'}` : ' — good.'}` : 'This field has not been tested yet — test it first.'}</p><p>${g.soil}</p>
      <h3>2. Planting</h3><p>${g.plant}</p>
      <h3>3. Feeding and field work</h3><table><tr><th>When</th><th>What</th><th>How much</th><th>Why</th></tr>${g.steps.map(s => `<tr><td>${when(s)}</td><td><b>${s.name}</b></td><td>${amount(s)}</td><td>${s.why}</td></tr>`).join('')}</table>
      <h3>4. Water</h3><p>${g.water}</p>
      <h3>5. Pests and diseases</h3><table><tr><th>Problem</th><th>What you see</th><th>What to do</th></tr>${c.pests.map(p => `<tr><td><b>${p.name}</b></td><td>${p.sign}</td><td>${p.fix}</td></tr>`).join('')}</table>
      <h3>6. Harvest</h3><p>${g.ripe} ${g.how}</p>
      <p><small>${g.source} Treat it as a starting point: check your own soil test, the product label and your local agriculture office before doing this for real.</small></p><p>`;
    if (choosing) h += `<button class="go" data-act="plant" data-arg="${id}">Plant ${c.name} here — ${rm(plantCost(id, f))}</button> <button data-act="crops">Back to the crop list</button> `;
    return h + `<button data-m="close">Close</button></p>`;
  }
  // nothing selected: what needs doing across the farm
  function agendaItems() {
    const out = [];
    for (const f of S.fields) {
      const c = f.crop && C[f.crop];
      if (c) {
        if (f.ready && !f.jobs.some(j => j.type === 'harvest')) out.push([f, 'green', 'Ready to harvest']);
        if (f.pest && !f.jobs.some(j => j.type === 'spray')) out.push([f, 'red', f.pest]);
        for (const s of dueSteps(f)) out.push([f, '', s.name]);
        if (f.thirsty && !f.jobs.some(j => j.type === 'water')) out.push([f, 'blue', 'Short of water']);
      } else if (!f.jobs.length) out.push([f, '', 'Empty — choose a crop']);
    }
    return out;
  }
  function homeStats() {
    const idle = S.crew.filter(m => { const g = figs.get(m.id); return !(g && g.userData.task); }).length;
    let h = `<h2>To do</h2><div class="sub">${R().name} · ${S.fields.length} field${S.fields.length === 1 ? '' : 's'} · ${ha(ownedCount() * 16)} owned</div>`;
    h += '<div class="lab">Crew</div>' + S.crew.map(m => row(m.name + (m.pin ? ` <span class="sub">Field ${m.pin} only</span>` : ''), `<span class="sub">${doingWhat(m)}${m.energy < 25 ? ' · <b class="bad">worn out</b>' : ''}</span>`)).join('');
    if (S.hour >= DAY_START && S.hour < DAY_END && idle === S.crew.length && S.fields.length) h += '<div class="note">Everyone is idle. Give a field some orders.</div>';
    return h;
  }
  function homeActions() {
    const items = agendaItems();
    const markBtn = COARSE ? btn('markmode', 'Mark out a new field <small>then drag a finger across your land</small>', null, S.fields.length ? '' : 'go') : '';
    if (!S.fields.length) return `<div class="note good"><b>Mark out your first field</b>${HOW_MARK} Start small: 4×4 squares is plenty for one person.</div>` + markBtn;
    let h = '<div class="lab">Needs attention</div>';
    h += items.length ? items.map(([f, dot, text]) => btn('go', `<span class="agenda"><em><i class="dot ${dot}"></i> ${fname(f)}</em><span>${text}</span></span>`, f.id)).join('') : '<div class="sub">All fields are in hand.</div>';
    return h + markBtn + '<div class="lab">Fields</div><div class="chips">' + S.fields.map(f => btn('go', `${fname(f)}${f.crop ? ' · ' + C[f.crop].name : ''}`, f.id, 'chip')).join('') + '</div>';
  }
  // farm office window: machines, crew, bank, accounts, goals
  let farmTab = 'path';
  const TABS = [['path', 'Journey'], ['crew', 'Crew'], ['shop', 'Machines'], ['upg', 'Buildings'], ['bank', 'Bank'], ['books', 'Accounts']];
  function farmHTML() {
    const act1 = (a, label, arg, cls) => `<button data-act="${a}" data-keep="1"${arg !== undefined ? ` data-arg="${arg}"` : ''}${cls ? ` class="${cls}"` : ''}>${label}</button>`;
    let h = `<div class="wintop"><h2>Farm office</h2><span><b>${rm(S.money)}</b> cash</span><button data-m="close">Close</button></div>
      <div class="tabs">${TABS.map(([id, l]) => `<button data-tab="${id}"${id === farmTab ? ' class="on"' : ''}>${l}</button>`).join('')}</div>`;
    if (farmTab === 'shop') {
      h += '<p class="sub">Each machine is used by one person at a time, and the crew picks it up by itself when a job suits it.</p><div class="grid">';
      for (const id in F.TOOLS) {
        const t = F.TOOLS[id], short = toolPrice(id) - S.money;
        h += `<div class="item"><h4>${t.name}</h4><span class="sub">${t.ms}${S.tools[id] ? ` · you own ${S.tools[id]}` : ''}</span><span>${t.note}</span>
          <div class="foot"><span class="price">${rm(toolPrice(id))}</span>${short > 0 ? `<span class="sub bad">${rm(short)} short</span>` : act1('tool', 'Buy', id, 'go')}</div></div>`;
      }
      h += '</div>';
    } else if (farmTab === 'upg') {
      h += '<p class="sub">Buildings stand on your land: choose one, then click where it goes. Workers fetch supplies from them, so put them near your fields and join them up with paths.</p><div class="grid">';
      for (const id in UPG) {
        const [name, cost, note] = UPG[id], short = cost - S.money;
        h += `<div class="item"><h4>${name}</h4><span>${note}</span><div class="foot"><span class="price">${rm(cost)}</span>${S.upg[id] ? '<span class="tag good">Built</span>' : short > 0 ? `<span class="sub bad">${rm(short)} short</span>` : `<button class="go" data-act="place" data-arg="${id}">Place on the map</button>`}</div></div>`;
      }
      h += '</div>';
    } else if (farmTab === 'crew') {
      h += `<p class="sub">People get faster at what they practise: each level is 15% quicker. Heavy hand work drains energy, and a worn-out worker slows to 60% until tomorrow — machines halve the strain. A short course (${rm(courseCost())}) lifts a skill one level, up to Skilled; beyond that only practice counts. Skilled hands earn more.</p><div class="grid">`;
      for (const m of S.crew) {
        h += `<div class="item"><h4>${m.name}</h4><span class="sub">${m.id ? rm(wageOf(m)) + ' a month' : 'the owner'} · ${doingWhat(m)}</span><span class="row"><span>Energy</span><b>${Math.round(m.energy)}%</b></span>${bar(m.energy, m.energy < 25 ? 'red' : 'blue')}`;
        for (const sk in SKILLS) {
          const l = lvl(m.xp[sk]), prog = l >= 5 ? 100 : (m.xp[sk] - LV[l - 1]) / (LV[l] - LV[l - 1]) * 100;
          h += `<span class="row"><span>${SKILLS[sk]} <span class="sub">${LVNAME[l]}</span></span>${l < 3 ? (S.money >= courseCost() ? act1('train', 'Course', m.id + ':' + sk, 'chip') : '') : `<span class="sub">+${15 * (l - 1)}%</span>`}</span>${bar(prog, 'gold')}`;
        }
        h += `<div class="foot"><span class="sub">${m.pin ? 'Kept on Field ' + m.pin : 'Works anywhere'}</span><span>${m.pin ? act1('free', 'Release', m.id, 'chip') : ''} ${m.id ? act1('fire', 'Let go', m.id, 'chip risk') : ''}</span></div></div>`;
      }
      h += '</div><p>' + (S.crew.length < crewCap() ? act1('hire', `Hire a worker — from ${rm(wage())} a month`, undefined, 'go') : `<span class="sub">${S.upg.quarters ? 'The farm cannot house any more workers.' : 'No room for more than 3 workers. Build workers\' quarters under Buildings.'}</span>`) + '</p>';
    } else if (farmTab === 'bank') {
      h += row('Loan outstanding', `<b>${rm(S.loan)}</b>`) + row('Borrowing limit', `${rm(loanCap())} <span class="sub">grows as your farm proves itself</span>`) + row('Interest', `${E.loanRate * 100}% a year · ${rm(S.loan * E.loanRate / 12)} this month`) + '<p></p><p>';
      h += (S.loan < loanCap() ? act1('borrow', `Borrow ${rm(E.loanStep)}`, undefined, 'go') : '<span class="sub">The bank will not lend any more yet.</span>') + ' ';
      if (S.loan > 0) h += S.money >= Math.min(E.loanStep, S.loan) ? act1('repay', `Repay ${rm(Math.min(E.loanStep, S.loan))}`) : '<span class="sub">Not enough cash to repay yet.</span>';
      h += '</p>';
    } else if (farmTab === 'books') {
      h += '<h3>What the farm is worth</h3>' + row('Cash', rm(S.money)) + row('Bank loan', rm(-S.loan)) + row(`Land (${ha(ownedCount() * 16)})`, rm(ownedCount() * R().land)) + row('Machines (half price)', rm(toolValue())) + row('<b>Net worth</b>', `<b>${rm(netWorth())}</b>`);
      h += '<h3>Bills each month</h3>' + row('Living costs', rm(E.living)) + row(`Wages (${S.crew.length - 1} workers)`, rm(payroll())) + row('Loan interest', rm(S.loan * E.loanRate / 12));
      const L = S.ledger[yearNo()];
      h += `<h3>Year ${yearNo()} so far</h3>`;
      if (L) {
        let ti = 0, te = 0;
        for (const k in L.inc) { h += row(k, `<span class="good">${rm(L.inc[k])}</span>`); ti += L.inc[k]; }
        for (const k in L.exp) { h += row(k, rm(-L.exp[k])); te += L.exp[k]; }
        h += row('<b>Profit so far</b>', `<b class="${ti - te < 0 ? 'bad' : 'good'}">${rm(ti - te)}</b>`);
      } else h += '<span class="sub">Nothing yet.</span>';
    } else {
      h += '<p class="sub">How a real smallholding grows: learn the land, find a buyer, take on help, meet a standard, then plant for the long term.</p>';
      JOURNEY.forEach((J, st) => {
        const state = st < S.stage ? '<span class="tag good">Done</span>' : st === S.stage ? '<span class="tag bad">Now</span>' : '<span class="tag plain">Later</span>';
        h += `<h3>${st + 1}. ${J.name} ${state}</h3>`;
        if (st === S.stage) h += `<p>${J.real}</p>` + J.tasks.map((t, i) => row(t[0], taskDone(st, i) ? '<span class="tag good">Done</span>' : '<span class="tag plain">To do</span>')).join('');
        if (J.reward) h += `<p class="sub">${st < S.stage ? 'Earned' : 'On completion'}: ${J.reward}</p>`;
        const ch = CHOICE_AFTER[st];
        if (ch) h += `<p class="sub">${S.pick[ch] ? `Your decision — ${CHOICES[ch].title} <b>${CHOICES[ch].opts[S.pick[ch]][0]}</b>: ${CHOICES[ch].opts[S.pick[ch]][2]}` : `Then a decision: ${CHOICES[ch].title}`}</p>`;
      });
    }
    return h;
  }
  const openFarm = tab => { if (tab) farmTab = tab; showModal(farmHTML(), farmHTML); };
  let allPrices = false, lastSpeed = 1, questSig = '';
  // objectives, top left: the current stage of the journey as a tick list, with how to do the next one
  function questHTML() {
    const J = JOURNEY[S.stage];
    if (!J) return '<div class="lab">Journey complete</div><h4>Tauke kebun</h4><div class="hint">The farm is yours to run as you like.</div>';
    const open = J.tasks.findIndex((t, i) => !taskDone(S.stage, i));
    let h = `<div class="lab">Stage ${S.stage + 1} of ${JOURNEY.length}</div><h4>${J.name}</h4>`;
    if (open >= 0) h += `<div class="qnext">Next: ${J.tasks[open][0]}</div>`;
    if (S.choose) h += `<button class="go" data-act="decide">Decide: ${CHOICES[S.choose].title}</button>`;
    h += J.tasks.map((t, i) => `<div class="q${taskDone(S.stage, i) ? ' done' : i === open ? ' cur' : ''}"><i></i><span>${t[0]}</span></div>`).join('');
    if (open >= 0) h += `<div class="hint">${J.tasks[open][2]}</div>`;
    return h;
  }
  function refresh() {
    const m = dateOf(S.day).getMonth(), hh = Math.floor(S.hour), mm = Math.floor((S.hour % 1) * 6) * 10;
    $('date').textContent = `${dateStr()}${S.speed < 3 ? ` · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}` : ''}`;
    $('weather').textContent = `${R().name} · ${S.raining ? 'Rain' : 'Sunny'} · ${F.season(m)}${S.elnino ? ' · El Niño' : ''}`;
    $('worth').textContent = `Net worth ${rm(netWorth())}` + (S.loan ? ` · loan ${rm(S.loan)}` : '');
    $('sound').textContent = 'Sound: ' + (S.muted ? 'off' : TRACKS[ambNow()][0]);
    const top = $('top').offsetHeight + 10 + 'px';
    const qs = S.stage + '|' + S.choose + '|' + Object.keys(S.goals).length;
    if (qs !== questSig) { questSig = qs; $('questBody').innerHTML = questHTML(); }
    $('quest').style.top = top; $('panel').style.top = top;
    $('market').style.top = $('quest').offsetTop + $('quest').offsetHeight + 8 + 'px';
    $('log').style.top = innerWidth <= 700 ? $('quest').offsetTop + $('quest').offsetHeight + 5 + 'px' : '';
    const grown = [...new Set(S.fields.map(f => f.crop).filter(Boolean))];
    $('mktToggle').innerHTML = `<span>Prices</span><span class="sub">${allPrices ? 'show mine' : 'show all'}</span>`;
    $('mktRows').innerHTML = (allPrices ? Object.keys(C) : grown).map(id => {
      const t = C[id].market === 'fixed' ? '<span>fixed</span>' : S.mult[id] > 1.05 ? '<span class="up">high</span>' : S.mult[id] < 0.95 ? '<span class="dn">low</span>' : '<span></span>';
      return `<div><span>${C[id].name}</span><span>RM${price(id).toFixed(2)}/${C[id].unit.replace(/s$/, '')} ${t}</span></div>`;
    }).join('') || '<span class="sub">Prices of what you grow show here.</span>';
    if (sel && sel.t === 'field' && !selField()) sel = null;
    if (sel && sel.t === 'crew' && !S.crew.some(m => m.id === sel.id)) sel = null;
    const f = selField(), r = f || (sel && sel.t === 'rect' ? sel : sel && sel.t === 'parcel' ? { x: sel.p % PCOLS * PW, y: Math.floor(sel.p / PCOLS) * PW, w: PW, h: PW } : dragRect);
    selBox.visible = !!r;
    if (r) { selBox.position.set(r.x - GW / 2, 0, r.y - GH / 2); selBox.scale.set(r.w, 1, r.h); }
    // build bar
    const bs = [buildOpen, tool, Math.floor(S.money / 100), S.builds.length].join('|');
    if (bs !== barSig) {
      barSig = bs; $('buildbar').hidden = !buildOpen; $('buildBtn').classList.toggle('on', buildOpen);
      const tb = (id, label, sub) => `<button data-act="place" data-arg="${id}"${tool === id ? ' class="on"' : ''}>${label}<small>${sub}</small></button>`;
      $('buildbar').innerHTML = tb('path', 'Path', rm(PATH_COST) + ' a square') + Object.keys(UPG).map(id => builtOf(id) ? `<button disabled>${UPG[id][0]}<small>built</small></button>` : tb(id, UPG[id][0], rm(UPG[id][1]))).join('') + tb('doze', 'Remove', 'paths, buildings') + '<button class="go" data-act="place" data-arg="done">Done</button>';
    }
    // the selected worker's work area, outlined in blue
    const zm = sel && sel.t === 'crew' ? S.crew.find(m => m.id === sel.id) : null, zk = zm ? zm.id + ':' + (zm.zone || []).join() : '';
    if (zk !== zoneKey) {
      zoneKey = zk; const pts = [];
      if (zm) for (const pz of zm.zone || []) rectSegs(pts, pz % PCOLS * PW, Math.floor(pz / PCOLS) * PW, PW, PW, 0.2);
      setSegs(zoneLines, pts);
    }
    let sig, stats, actions;
    if (f) {
      stats = fieldStats(f);
      sig = ['f', f.id, f.crop, f.ready, f.pest, f.tested, f.thirsty, dueSteps(f).map(s => s.id), f.jobs.map(j => j.step), f.irrigation, confirmRemove, f.jobs.map(j => j.type), Object.values(f.auto), S.crew.map(m => m.id + ':' + m.pin), needsClear(f), needsTill(f), Math.round(S.money / 50)].join('|');
      actions = () => fieldActions(f);
    } else if (sel && sel.t === 'crew') {
      const m = S.crew.find(m => m.id === sel.id);
      stats = `<h2>${m.name}</h2><div class="sub">${m.id ? rm(wageOf(m)) + ' a month' : 'the owner'} · ${doingWhat(m)}</div><div class="meters">${meter('Energy', m.energy, m.energy < 25 ? 'red' : 'blue')}<div><span>Kept on <b>${m.pin ? 'Field ' + m.pin : 'anywhere'}</b></span></div></div><div class="lab">Skills</div>` +
        Object.keys(SKILLS).map(sk => row(SKILLS[sk], `${LVNAME[lvl(m.xp[sk])]} <span class="sub">+${15 * (lvl(m.xp[sk]) - 1)}%</span>`)).join('') +
        '<div class="note">Drag this person onto a field to keep them working there. Drop them on open ground to let them work anywhere.</div>';
      sig = 'c|' + m.id + '|' + m.pin + '|' + S.crew.length;
      sig += '|' + zoneMode + '|' + (m.zone || []).length;
      actions = () => btn('zone', zoneMode === m.id ? 'Done painting the work area' : (m.zone && m.zone.length ? `Change work area (${m.zone.length} blocks)` : 'Set a work area'), m.id, zoneMode === m.id ? 'go' : 'chip', 'Like a patrol area: this person only takes work on fields inside the blocks you paint. Leave it empty to work everywhere.') + (m.pin ? btn('free', 'Let them work anywhere', m.id, 'chip') : '') + (m.id ? btn('fire', 'Let go', m.id, 'chip risk', 'End this worker\'s employment.') : '');
    } else if (sel && sel.t === 'rect') {
      const bad = rectOk(sel);
      stats = `<h2>New field</h2><div class="sub">${sel.w}×${sel.h} squares · ${ha(sel.w * sel.h)}</div>` + (bad === 'land' ? '<div class="note bad">Part of this is not your land.</div>' : bad === 'field' ? '<div class="note bad">This overlaps an existing field.</div>' : bad === 'built' ? '<div class="note bad">A path or building is in the way.</div>' : `<div class="note">By hand, one person clears and tills about 3 squares a day — this would take one person roughly ${Math.ceil(sel.w * sel.h * (F.WORK.clear + F.WORK.till) / 11)} days.</div>`);
      sig = 'r|' + [sel.x, sel.y, sel.w, sel.h, bad].join('|');
      actions = () => bad ? '' : btn('mark', `Mark out this field <small>${ha(sel.w * sel.h)}</small>`, null, 'go');
    } else if (sel && sel.t === 'parcel') {
      stats = `<h2>Land for sale</h2><div class="sub">0.10 ha · overgrown</div><div class="note">Buying it adds to your farm and to your net worth.</div>`;
      sig = 'p|' + sel.p + (S.money >= R().land); actions = () => S.money >= R().land ? btn('buy', `Buy this land <small>${rm(R().land)}</small>`, null, 'go') : `<div class="sub bad">${rm(R().land)} — you are ${rm(R().land - S.money)} short.</div>`;
    } else {
      stats = homeStats();
      sig = 'home|' + S.stage + '|' + S.fields.map(f => f.id + (f.crop || '')).join() + '|' + agendaItems().map(a => a[0].id + a[2]).join();
      actions = homeActions;
    }
    $('stats').innerHTML = stats;
    if (sig !== actionSig) { actionSig = sig; $('actions').innerHTML = actions(); }
  }

  // overlays: title, help, win/lose
  let winFn = null;
  function showModal(html, fn) { winFn = fn || null; $('modalCard').innerHTML = html; $('modal').hidden = false; if (!fn) $('modalCard').scrollTop = 0; hideTip(); }
  $('modal').onclick = e => {
    if (e.target === $('modal')) { if (started && !S.over) $('modal').hidden = true; return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) { farmTab = b.dataset.tab; $('modalCard').innerHTML = farmHTML(); return; }
    const fn = b.dataset.keep ? winFn : null;
    if (!fn) $('modal').hidden = true;
    if (b.dataset.m === 'menu') openMenu();
    if (b.dataset.act) act(b.dataset.act, b.dataset.arg);
    if (fn) $('modalCard').innerHTML = fn();
  };
  // tooltips: any element with data-tip
  function hideTip() { $('tip').hidden = true; }
  document.addEventListener('mouseover', e => {
    const el = e.target.closest && e.target.closest('[data-tip]'), tip = $('tip');
    if (!el) { tip.hidden = true; return; }
    tip.textContent = el.dataset.tip; tip.hidden = false;
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, hgt = tip.offsetHeight;
    tip.style.left = clamp(r.left - w - 8 > 0 && r.left > innerWidth / 2 ? r.left - w - 8 : r.left, 4, innerWidth - w - 4) + 'px';
    tip.style.top = clamp(r.left > innerWidth / 2 ? r.top : r.bottom + 6, 4, innerHeight - hgt - 4) + 'px';
  });
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || !started) return;
    if (e.key === 'Escape') { if (!$('modal').hidden) { if (!S.over) $('modal').hidden = true; } else if (tool || buildOpen || zoneMode !== null) { zoneMode = null; buildOpen = false; setTool(null); } else { sel = null; confirmRemove = false; refresh(); } }
    else if (!$('modal').hidden) return;
    else if (e.key === ' ') { e.preventDefault(); if (S.speed) { lastSpeed = S.speed; setSpeed(0); } else setSpeed(lastSpeed); }
    else if (e.key >= '1' && e.key <= '4') setSpeed(+e.key);
    else if ('wasdWASD'.includes(e.key) || e.key.startsWith('Arrow')) {
      const k = e.key.toLowerCase(), q = view.size * 0.2;
      pan(k === 'a' || k === 'arrowleft' ? -q : k === 'd' || k === 'arrowright' ? q : 0, k === 'w' || k === 'arrowup' ? -q : k === 's' || k === 'arrowdown' ? q : 0);
    }
    else if (e.key === 'b' || e.key === 'B') openFarm();
    else if (e.key === 'h' || e.key === 'H') showModal(helpHTML());
  });
  function helpHTML() {
    const time = c => c.days >= 365 ? (c.days / 365).toFixed(1) + ' years' : c.days + ' days';
    const out = c => c.model === 'flush' ? `${c.yield.toLocaleString()} ${c.unit}` + (c.harvests > 1 ? ` × ${c.harvests}` : '') : `${c.annual.toLocaleString()} ${c.unit}/year`;
    return `<div class="wintop"><h2>How to play</h2><button data-m="close">Close</button></div>
      <p><kbd>Space</kbd> pause · <kbd>1</kbd>–<kbd>4</kbd> speed · <kbd>B</kbd> farm office · <kbd>Esc</kbd> back to the to-do list · hover any small button for what it does.</p>
      <p>Your land starts overgrown. <b>Drag with the left mouse button</b> across land inside the white boundary to mark out a field, then click the field and choose a crop. You and your workers walk out and do the work square by square: clear the grass, lime and till the soil, plant, water, feed, treat pests and harvest. <b>Right-drag</b> or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> moves the view, the wheel zooms.</p>
      <p><b>On a phone or tablet:</b> drag with one finger to move the view, pinch to zoom, tap a field to select it. To mark a field, tap “Mark out a new field” in the To do panel, then drag across your land. The panels fold away with the small arrow buttons.</p>
      <p>Everyone works from 7 am to 6 pm; nights pass quickly. Free hands take the most urgent job on the farm (harvest first, clearing last). Use <b>Assign</b> on a field to keep someone working there only. <b>Standing orders</b> make the crew water, harvest, treat pests or follow the crop calendar without being asked.</p>
      <p>By hand the work is slow: about an hour to clear one square with a parang and two to till it with a cangkul, and a 0.1 ha field is 16 squares. Buy machines in the <b>farm office</b> to speed up — a brush cutter, a pump, a power tiller and one day a tractor. Each machine serves one person at a time. Land left idle grows over again.</p>
      <p><b>Grow it the real way.</b> Choosing a crop opens its grower's guide: the soil pH it wants, bed and spacing, what fertiliser to give and when, the pests to look for and how to tell it is ripe — with every amount worked out for the size of your field. Malaysian soils are acid, so <b>test the soil</b> and spread <b>lime</b> two weeks before planting if the pH is too low. After planting, each step in the crop calendar falls due on its real day; skip one and the crop's <b>care</b> score, and so its yield, drops. Open the <b>field notebook</b> on any planted field to read the guide again.</p>
      <p><b>Build your farm.</b> Press <b>Build</b> to lay paths and place buildings on your own land. Workers take the quickest route, walking more than twice as fast on a path and slowly through tall grass. Before feeding, liming, spraying or planting they fetch materials — from the store or nursery if you have built one, otherwise all the way from the house — so where you put things changes how much gets done in a day. <b>Pick a worker up</b> by dragging them and drop them where you want them; click one to paint a <b>work area</b> they stay inside.</p>
      <p><b>Decisions that last.</b> Each finished stage of the journey ends in a permanent choice — how you sell, how you treat the soil, people or machines, what the farm specialises in — and each has a cost as well as a gain. Smaller choices add up too: grow the same short crop twice running on a field and it loses 10% and draws more pests, so <b>rotate</b>; skip liming and the yield stays low; overwork people on heavy hand jobs and they slow down.</p>
      <p>Floating markers: <b>yellow</b> ready to harvest, <b>red</b> pest or disease, <b>blue</b> short of water. The <b>To do</b> list gathers everything that needs you. Crops left thirsty or infested lose health, and health is yield. Every month you pay living costs, wages and loan interest.</p>
      <h3>Crop almanac (per 0.1 ha = 16 squares)</h3>
      <table><tr><th>Crop</th><th>First harvest</th><th>Yield</th><th>Price</th><th>Planting</th></tr>${Object.values(C).map(c =>
      `<tr><td><b>${c.name}</b><br>${c.en}</td><td>${time(c)}</td><td>${out(c)}</td><td>RM${c.price.toFixed(2)}</td><td>${rm(c.cost)}</td></tr><tr><td colspan="5">${c.note} Soil ${phText(c)}. Watch for: ${c.pests.map(p => p.name).join(', ')}.</td></tr>`).join('')}</table>
      <p class="sub">Background recordings: ${TRACKS.filter(t => t[2]).map(t => t[2]).join('; ')}.</p>
      <p><button data-m="close">Close</button></p>`;
  }
  function openMenu() {
    if (started && !S.over) save();
    started = false;
    $('continue').hidden = !readSave();
    $('title').hidden = false;
  }
  function startGame(state, fresh) {
    S = state; shownMoney = null; started = true; sel = null; confirmRemove = false; logLines = []; actionSig = ''; questSig = '';
    $('title').hidden = true; $('autoPause').checked = S.autoPause;
    resetWorld(); setSpeed(fresh ? 1 : 0); refresh();
    if (fresh) {
      log(`Selamat datang ke ${R().name}! You own ${ha(ownedCount() * 16)} of overgrown land and have ${rm(S.money)}.`);
      log('Tip: drag out a small field (about 4×4 squares), then plant a fast crop like kangkung.');
      save();
    } else log('Farm loaded. The game is paused.');
  }
  for (const id in F.REGIONS) {
    const r = F.REGIONS[id], b = document.createElement('button');
    b.className = 'region'; b.innerHTML = `<b>${r.title}</b><small>${r.blurb} Soil: ${r.soil.name}, around pH ${r.soil.ph}.</small>`;
    b.onclick = () => startGame(freshState(id), true);
    $('regions').appendChild(b);
  }
  $('continue').onclick = () => { const s = readSave(); if (s) startGame(s, false); };

  SPEED_LABEL.forEach((l, i) => { const b = document.createElement('button'); b.textContent = l; b.onclick = () => setSpeed(i); $('speeds').appendChild(b); });
  $('actions').onclick = e => { const b = e.target.closest('button'); if (b) act(b.dataset.act, b.dataset.arg); };
  $('autoPause').onchange = e => { S.autoPause = e.target.checked; };
  $('office').onclick = () => { sel = null; confirmRemove = false; refresh(); };
  $('shop').onclick = () => openFarm();
  $('buildBtn').onclick = () => act('buildmode');
  $('buildbar').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.act) act(b.dataset.act, b.dataset.arg); };
  $('questBody').onclick = e => { const b = e.target.closest('button'); if (b) act(b.dataset.act); };
  $('mktToggle').onclick = () => { allPrices = !allPrices; refresh(); };
  $('helpBtn').onclick = () => showModal(helpHTML());
  $('sound').onclick = () => {          // cycles: each background track in turn, then off
    if (S.muted) { S.muted = false; S.amb = 0; } else if (ambNow() + 1 < TRACKS.length) S.amb = ambNow() + 1; else S.muted = true;
    refresh();
  };
  $('menu').onclick = openMenu;

  // ───────────────────────── camera, selecting and picking ─────────────────────────
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function cellAt(e) {
    ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    if (!ray.ray.intersectPlane(groundPlane, tmp2)) return null;
    return { x: Math.floor(tmp2.x + GW / 2), y: Math.floor(tmp2.z + GH / 2) };
  }
  const inGrid = c => c && c.x >= 0 && c.x < GW && c.y >= 0 && c.y < GH;
  // Mouse: left-drag marks a field, right-drag moves the view, wheel zooms.
  // Touch: one finger moves the view, two fingers pinch to zoom, a tap selects; marking a field is a mode you switch on.
  let drag = null, dragRect = null, markMode = false, pinch = null;
  const touches = new Map();
  function setMark(on) {
    markMode = on; document.body.classList.toggle('marking', on);
    if (on) { sel = null; $('panel').classList.add('min'); toast('<b>Mark a field</b><small>Drag a finger across your own land — the lighter green inside the white line.</small>'); refresh(); }
  }
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    const touch = e.pointerType === 'touch';
    if (touch) {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2) {
        const [a, b] = [...touches.values()];
        pinch = { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), size: view.size, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
        drag = null; dragRect = null; return;
      }
    }
    if (started && (tool || zoneMode !== null) && (touch || e.button === 0)) {
      drag = { x: e.clientX, y: e.clientY, moved: false, tool: true, touch };
      toolAt(cellAt(e), true);
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
      return;
    }
    if (started && !markMode && (touch || e.button === 0)) {          // did the press land on one of the crew?
      for (const [id, fg] of figs) {
        tmp.set(fg.position.x, 1, fg.position.z).project(cam);
        if (Math.hypot((tmp.x + 1) / 2 * innerWidth - e.clientX, (1 - tmp.y) / 2 * innerHeight - e.clientY) < (touch ? 30 : 22)) {
          drag = { x: e.clientX, y: e.clientY, moved: false, worker: id, touch };
          try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
          return;
        }
      }
    }
    const moving = touch ? !markMode : e.button !== 0;
    drag = { x: e.clientX, y: e.clientY, moved: false, orbit: moving, touch, a: moving ? null : cellAt(e) };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
  });
  canvas.addEventListener('pointermove', e => {
    if (touches.has(e.pointerId)) {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && touches.size === 2) {
        const [a, b] = [...touches.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        view.size = clamp(pinch.size * pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), 6, 30);
        const u = 2 * view.size / innerHeight; pan(-(mx - pinch.mx) * u, -(my - pinch.my) * u);
        pinch.mx = mx; pinch.my = my; return;
      }
    }
    if (!drag) { if (tool) hoverTool(cellAt(e)); return; }
    if (drag.tool) { if (tool === 'path' || tool === 'doze') toolAt(cellAt(e), false); else hoverTool(cellAt(e)); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < (drag.touch ? 9 : 5)) return;
    drag.moved = true;
    if (drag.worker !== undefined) {
      const m = S.crew.find(m => m.id === drag.worker), c = cellAt(e), f = inGrid(c) ? fieldAt[c.y * GW + c.x] : null, gh = $('ghost');
      gh.hidden = false; gh.style.left = e.clientX + 14 + 'px'; gh.style.top = e.clientY + 10 + 'px';
      gh.textContent = m ? (f ? `${m.name} → ${fname(f)}` : `${m.name} → works anywhere`) : '';
      const fg = figs.get(drag.worker);                     // lifted off the ground and carried, like staff in a park sim
      if (fg && c) { fg.userData.held = true; fg.position.x = clamp(tmp2.x, -GW / 2 - 6, GW / 2 + 6); fg.position.z = clamp(tmp2.z, -GH / 2 - 8, GH / 2 + 4); }
      return;
    }
    if (drag.orbit) { drag.x = e.clientX; drag.y = e.clientY; const u = 2 * view.size / innerHeight; pan(-dx * u, -dy * u); return; }
    const b = cellAt(e);
    if (!started || !drag.a || !b) return;
    const cl = (v, m) => clamp(v, 0, m - 1), ax = cl(drag.a.x, GW), ay = cl(drag.a.y, GH), bx = cl(b.x, GW), by = cl(b.y, GH);
    dragRect = { t: 'rect', x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(ax - bx) + 1, h: Math.abs(ay - by) + 1 };
    sel = null; refresh();
  });
  function release(e) {
    touches.delete(e.pointerId);
    if (pinch) { if (touches.size < 2) pinch = null; drag = null; return; }
    const d = drag; drag = null;
    $('ghost').hidden = true;
    if (!d || !started || e.type === 'pointercancel') { dragRect = null; return; }
    if (d.tool) return;
    if (d.worker !== undefined) {
      const m = S.crew.find(m => m.id === d.worker); if (!m) return;
      const fg = figs.get(d.worker); if (fg) { const u = fg.userData; u.held = false; u.route = null; u.destKey = ''; u.loaded = null; dropTask(u); fg.rotation.z = 0; }
      if (d.moved) {
        const c = cellAt(e), f = inGrid(c) ? fieldAt[c.y * GW + c.x] : null;
        m.pin = f ? f.id : 0; beep([440, 550], 0.05, 0.03);
        toast(f ? `<b>${m.name}</b> now works only on ${fname(f)}` : `<b>${m.name}</b> goes wherever there is work`);
      } else { sel = { t: 'crew', id: m.id }; $('panel').classList.remove('min'); beep([500], 0.04, 0.02); }
      refresh(); return;
    }
    if (d.orbit && (d.moved || !d.touch)) return;            // the view was moved; a still touch is a tap
    confirmRemove = false;
    if (d.moved) { sel = dragRect; dragRect = null; }
    else {
      const c = cellAt(e), i = inGrid(c) ? c.y * GW + c.x : -1;
      sel = i < 0 ? null : fieldAt[i] ? { t: 'field', id: fieldAt[i].id } : !S.land.own[parcelOf(i)] ? { t: 'parcel', p: parcelOf(i) } : null;
    }
    if (markMode) setMark(false);
    if (sel) $('panel').classList.remove('min');
    beep([500], 0.04, 0.02);
    refresh();
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', e => { view.size = clamp(view.size * (e.deltaY > 0 ? 1.12 : 0.89), 6, 30); placeCam(); }, { passive: true });
  $('sheetToggle').onclick = () => $('panel').classList.toggle('min');
  $('questToggle').onclick = () => $('quest').classList.toggle('min');
  if (COARSE) { document.body.classList.add('touch'); if (innerWidth < 700) $('quest').classList.add('min'); }

  // ───────────────────────── main loop ─────────────────────────
  let last = performance.now(), uiAt = 0;
  const skyTarget = new THREE.Color();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const running = started && !S.over && S.speed > 0;
    if (running) {
      const day0 = S.day;
      let rem = dt * (S.hour >= DAY_START && S.hour < DAY_END ? HPS[S.speed] : Math.max(HPS[S.speed], 3));
      while (rem > 0 && S.speed > 0 && !S.over) { const dh = Math.min(rem, 0.5); advance(dh); rem -= dh; }
      if (S.day !== day0 || now - uiAt > 400) { uiAt = now; refresh(); }
    }
    paintLand(); syncFields(now);
    if (started) {                                           // the cash counter rolls to its new value and flashes
      if (shownMoney === null || Math.abs(S.money - shownMoney) > 5e5) shownMoney = S.money;
      const gap = S.money - shownMoney;
      if (Math.abs(gap) > 0.5) {
        if (Math.abs(gap) > 20 && !moneyFlash) { $('money').className = gap > 0 ? 'up' : 'down'; moneyFlash = now; }
        shownMoney += Math.abs(gap) < 2 ? gap : gap * Math.min(1, dt * 5);
        $('money').textContent = rm(shownMoney);
      } else if ($('money').textContent !== rm(S.money)) $('money').textContent = rm(S.money);
      if (moneyFlash && now - moneyFlash > 700) { $('money').className = ''; moneyFlash = 0; }
    }
    if (toastAt && now - toastAt > 6000) { $('toast').hidden = true; toastAt = 0; }

    const t = now / 1000;
    for (const g of figs.values()) {
      const u = g.userData, riding = u.gear === 'tractor' && u.anim !== 'idle';
      if (running) {
        u.tool.visible = u.anim === 'work' && !riding;
        if (u.anim === 'walk') {
          u.walk += dt * 12; const sw = riding ? 0 : Math.sin(u.walk) * 0.6;
          u.legL.rotation.x = sw; u.legR.rotation.x = -sw; u.armL.rotation.x = -sw; u.armR.rotation.x = sw;
        } else if (u.anim === 'work') {
          const s = Math.sin(t * 9 + u.ph);
          u.legL.rotation.x = u.legR.rotation.x = 0; u.armR.rotation.x = -1 + s * 0.5; u.armL.rotation.x = -0.6 + s * 0.3; u.tool.rotation.x = 0.45 + s * 0.5;
        } else u.legL.rotation.x = u.legR.rotation.x = u.armL.rotation.x = u.armR.rotation.x = 0;
      }
      g.position.y = u.held ? 1.4 + Math.sin(t * 7) * 0.08 : riding ? 0.6 : 0;
      if (u.held) { g.rotation.z = Math.sin(t * 8) * 0.3; u.legL.rotation.x = Math.sin(t * 13) * 0.7; u.legR.rotation.x = -Math.sin(t * 13) * 0.7; }
      u.tractor.visible = riding;
      if (riding) { u.tractor.position.set(g.position.x, 0, g.position.z); u.tractor.rotation.y = g.rotation.y; }
    }

    // wind: palms sway, harder in the rain
    const amp = S.raining ? 0.09 : 0.035;
    for (const o of swayers) { const ph = o.userData.sway; o.rotation.z = (o.userData.baseZ || 0) + Math.sin(t * 1.4 + ph) * amp; o.rotation.x = Math.cos(t * 1.1 + ph) * amp * 0.7; }
    for (const c of chickens) {
      const u = c.userData; tmp.copy(u.goal).sub(c.position); tmp.y = 0;
      const d = tmp.length();
      if (d > 0.05) { c.rotation.y = Math.atan2(tmp.x, tmp.z); c.position.addScaledVector(tmp.normalize(), Math.min(d, 1.6 * dt)); c.position.y = Math.abs(Math.sin(t * 14 + u.ph)) * 0.05; }
      else if ((u.wait -= dt) < 0) { u.wait = rand(1, 5); u.goal.set(HOME.x + rand(-5, 9), 0, HOME.z + rand(2.5, 5.5)); }
    }
    cloudRing.rotation.y += dt * 0.006;
    T.water.offset.x = (t * 0.02) % 1; T.water.offset.y = Math.sin(t * 0.5) * 0.02;

    // daylight follows the clock (held at full when time is flying by)
    const dl = !started || S.speed >= 3 ? 1 : clamp(Math.sin((S.hour - 5.5) / 13.5 * Math.PI) * 2.2, 0.15, 1);
    skyTarget.copy(S.raining ? OVERCAST : WHITE).multiplyScalar(Math.max(dl, 0.2));
    sky.material.color.lerp(skyTarget, 0.06); cloudMat.color.copy(sky.material.color);
    scene.fog.color.copy(SKY).multiply(sky.material.color); scene.background.copy(scene.fog.color);
    sun.intensity += ((S.raining ? 0.9 : 2.6) * dl - sun.intensity) * 0.08;
    hemi.intensity += ((S.raining ? 1.7 : 1.9) * (0.3 + 0.7 * dl) - hemi.intensity) * 0.08;
    rain.visible = S.raining;
    if (rainGain) rainGain.gain.value += ((S.raining && started && !S.muted ? 0.05 : 0) - rainGain.gain.value) * 0.05;
    if (windGain) {
      const on = started && !S.muted, slow = S.speed < 3, night = S.hour < 6.5 || S.hour > 19;
      windGain.gain.value += ((on ? 0.02 + 0.012 * Math.sin(t * 0.3) : 0) - windGain.gain.value) * 0.05;
      cricketGain.gain.value += ((on && slow && night && !S.raining ? 0.005 : 0) - cricketGain.gain.value) * 0.03;
      setTrack(started ? ambNow() : -1);
      if (recNode) recGain.gain.value += ((!on ? 0 : S.raining ? 0.12 : night && slow ? 0.15 : 0.4) - recGain.gain.value) * 0.03;
      else if (on && slow && !night && !S.raining && Math.random() < dt * 0.3) chirp();
    }
    if (S.raining) {
      for (let i = 0; i < RAIN_N; i++) {
        const d = drops[i]; d[1] -= dt * 28;
        if (d[1] < 0) { const q = view.size * 1.6; d[0] = view.x + rand(-q, q); d[1] = rand(14, 22); d[2] = view.z + rand(-q, q); }
        rainPos.set([d[0], d[1], d[2], d[0] + 0.1, d[1] + 0.9, d[2]], i * 6);
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    renderer.setRenderTarget(rt); renderer.render(scene, cam);
    renderer.setRenderTarget(null); renderer.render(postScene, postCam);
    requestAnimationFrame(frame);
  }

  resize(); placeCam(); setSpeed(0); resetWorld(); refresh(); openMenu();
  window.__kebun = { view, placeCam, figs, cam,
    get S() { return S; }, tick, refresh, act, start: id => startGame(freshState(id), true),
    select: s => { sel = s; refresh(); },
    field(x, y, w, h) { sel = { t: 'rect', x, y, w, h }; act('mark'); return selField(); },
    run(hours) { for (let i = 0; i < hours * 2 && !S.over; i++) advance(0.5); refresh(); },
    crew: () => S.crew.map(m => m.name + ': ' + doingWhat(m))
  };
  requestAnimationFrame(frame);
})();
