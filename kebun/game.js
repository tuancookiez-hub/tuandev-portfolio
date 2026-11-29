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
    view.x = Math.max(-74, Math.min(74, view.x)); view.z = Math.max(-58, Math.min(46, view.z));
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
  const leg4 = (g, col, dx, dz, h, w) => { for (const sx of [-dx, dx]) for (const sz of [-dz, dz]) mk(g, G.box, col, [w, h, w], [sx, h / 2, sz]); };
  Object.assign(BUILD, {
    chicken(g) {
      const col = [0xf4eee0, 0x9a5a2a, 0x3a2a22, 0xc8843a][Math.floor(sr(0, 4))];
      mk(g, G.ico, col, [0.17, 0.17, 0.25], [0, 0.26, 0]);
      mk(g, G.box, col, [0.15, 0.18, 0.15], [0, 0.46, 0.19]);
      mk(g, G.box, 0xd8261c, [0.05, 0.08, 0.1], [0, 0.59, 0.19]);
      mk(g, G.box, 0xe0a030, [0.05, 0.05, 0.09], [0, 0.45, 0.31]);
      mk(g, G.box, col, [0.06, 0.2, 0.14], [0, 0.4, -0.24], [-0.6, 0, 0]);
    },
    goat(g) {
      const col = [0xf2ece0, 0xb07a48, 0x4a3a30][Math.floor(sr(0, 3))];
      leg4(g, 0x3a3028, 0.14, 0.3, 0.42, 0.09);
      mk(g, G.box, col, [0.38, 0.36, 0.86], [0, 0.6, 0]);
      mk(g, G.box, 0x9a5a34, [0.24, 0.3, 0.34], [0, 0.88, 0.5], [0.3, 0, 0]);
      for (const sx of [-0.09, 0.09]) mk(g, G.cone4, 0xd8d0b8, [0.04, 0.18, 0.04], [sx, 1.08, 0.42], [-0.5, 0, 0]);
      mk(g, G.box, col, [0.08, 0.16, 0.08], [0, 0.78, -0.46], [0.6, 0, 0]);
    },
    cattle(g) {
      const col = [0xc8a070, 0x8a5a34, 0xe8dcc8][Math.floor(sr(0, 3))];
      leg4(g, 0x4a3828, 0.26, 0.6, 0.7, 0.16);
      mk(g, G.box, col, [0.74, 0.66, 1.7], [0, 1.02, 0]);
      mk(g, G.box, col, [0.5, 0.26, 0.5], [0, 1.44, 0.45]);                       // the hump of a Brahman cross
      mk(g, G.box, col, [0.42, 0.44, 0.56], [0, 1.2, 1.05], [0.25, 0, 0]);
      for (const sx of [-0.22, 0.22]) mk(g, G.cone4, 0xe8e0c8, [0.06, 0.24, 0.06], [sx, 1.5, 0.92], [0, 0, sx > 0 ? -0.9 : 0.9]);
      mk(g, G.box, 0x4a3828, [0.07, 0.6, 0.07], [0, 0.95, -0.9]);
    }
  });
  const STEP = { goat: 2, cattle: 3, banana: 2, papaya: 2, coconut: 2, oilpalm: 2, rubber: 2, durian: 3 };   // tree crops: one tree every N squares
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
  Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 1, far: 230 });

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
  [[-76, 6], [-80, -8], [-77, 30], [77, -9], [80, 14], [76, 38], [-14, -57], [8, 48], [-40, -56], [43, -57], [10, -58], [-20, 49], [36, -56], [-50, 48], [50, 49], [-77, -40], [78, -36]].forEach(p => palmTree(p[0], p[1]));
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2 + 0.3, r = rand(170, 195), s = rand(14, 24);
    mk(scene, G.hill, 0x2f6a3a, [s, s * rand(0.4, 0.6), s], [Math.cos(a) * r * 1.1, 3, -4 + Math.sin(a) * r * 1.15], [0, rand(0, 3), 0]);
  }
  const HOME0 = new THREE.Vector3(-5, 0, -26), HOME = HOME0.clone();     // HOME moves if you move the house
  const homeYard = new THREE.Group(); scene.add(homeYard);
  // rumah kampung: timber house on stilts with a zinc roof
  function houseParts(h) {
    for (const sx of [-1.5, 1.5]) for (const sz of [-1.1, 1.1]) mk(h, G.box, 0x5a3816, [0.2, 1, 0.2], [sx, 0.5, sz]);
    mk(h, G.box, 0xffffff, [3.6, 1.7, 2.8], [0, 1.85, 0], null, T.wood);
    mk(h, G.prism, 0xffffff, [1.25, 4.2, 2.0], [0, 3.3, 0], [Math.PI / 2, 0, Math.PI / 2], T.zinc);
    mk(h, G.box, 0x3a2410, [0.7, 1.1, 0.06], [0.6, 1.6, 1.42]);
    mk(h, G.box, 0xcfe6f0, [0.6, 0.5, 0.06], [-0.9, 2.0, 1.42]);
    for (let s = 0; s < 3; s++) mk(h, G.box, 0x6a4420, [0.8, 0.1, 0.3], [0.6, 0.25 + s * 0.3, 2.2 - s * 0.3]);
  }
  { const h = new THREE.Group(); h.position.copy(HOME); h.rotation.y = 0.15; homeYard.add(h); houseParts(h); }

  // ── surroundings: shed, water tank, fence, paths, pond, jungle edge, undergrowth ──
  const POND = new THREE.Vector3(-84, 0, -30);
  (function yard() {
    const sh = new THREE.Group(); sh.position.set(HOME.x + 7.5, 0, HOME.z + 0.5); sh.rotation.y = -0.2; homeYard.add(sh);
    mk(sh, G.box, 0xd8c8a0, [2.6, 1.6, 2.2], [0, 0.8, 0], null, T.wood);
    mk(sh, G.prism, 0xffffff, [0.9, 3.0, 1.6], [0, 1.95, 0], [Math.PI / 2, 0, Math.PI / 2], T.zinc);
    mk(sh, G.box, 0x3a2410, [0.8, 1.1, 0.06], [0, 0.55, 1.12]);
    for (const sx of [-0.4, 0.4]) mk(homeYard, G.box, 0x5a3816, [0.12, 1.0, 0.12], [HOME.x - 3.6 + sx, 0.5, HOME.z - 0.4]);
    mk(homeYard, G.disc, 0x3a6ab0, [0.62, 1.1, 0.62], [HOME.x - 3.6, 1.55, HOME.z - 0.4]);
    for (let i = 0; i < 2; i++) mk(homeYard, G.box, 0xffffff, [2.6, 0.04, 2.4], [HOME.x + 0.6, 0.02, HOME.z + 3.2 + i * 1.6], null, T.path);
    for (let i = 0; i < 37; i++) mk(scene, G.box, 0xffffff, [3.9, 0.04, 1.9], [-72 + i * 3.9 + 1.6, 0.02, -20.95], null, T.path);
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

  const inFarm = (x, z, pad = 0) => Math.abs(x) < 72.5 + pad && z > -53.6 - pad && z < 45.6 + pad;
  const blocked = (x, z, pad = 0) => inFarm(x, z, pad) || Math.hypot(x - HOME.x, z - HOME.z) < 7 + pad || Math.hypot(x - POND.x, z - POND.z) < 5 + pad || (x > 0 && x < 6 && z < -22 && z > -29);
  const GREENS = [0x2f7a34, 0x3a8a3a, 0x2a6a2c, 0x4a9440, 0x35803a];
  for (let k = 0; k < 300; k++) {            // jungle trees
    const x = rand(-118, 118), z = rand(-98, 90);
    if (blocked(x, z, 4)) continue;
    const t = new THREE.Group(), h = rand(2.5, 5), w = rand(1.7, 3); t.position.set(x, 0, z); scene.add(t);
    mk(t, G.cyl, 0x5a4026, [0.24, h, 0.24], [0, h / 2, 0]);
    mk(t, G.leaf, GREENS[k % 5], [w, w * 0.8, w], [0, h + w * 0.4, 0], [rand(0, 3), rand(0, 3), 0]);
    mk(t, G.leaf, GREENS[(k + 2) % 5], [w * 0.65, w * 0.6, w * 0.65], [rand(-0.6, 0.6), h + w * 1.1, rand(-0.6, 0.6)], [rand(0, 3), 0, 0]);
  }
  for (let k = 0; k < 150; k++) {            // bushes and rocks
    const x = rand(-98, 98), z = rand(-78, 70);
    if (blocked(x, z, 0.5)) continue;
    if (k % 3) { const w = rand(0.5, 1.1); mk(scene, G.leaf, GREENS[k % 5], [w, w * 0.7, w], [x, w * 0.45, z], [0, rand(0, 3), 0]); }
    else { const w = rand(0.3, 0.7); mk(scene, G.rock, 0x8a8a84, [w, w * 0.6, w * 0.8], [x, w * 0.2, z], [rand(0, 3), rand(0, 3), 0]); }
  }
  function scatter(geo, mat, n, sx, sy, rMax) {   // instanced undergrowth
    const im = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D(); let c = 0;
    for (let i = 0; i < n * 4 && c < n; i++) {
      const x = rand(-1.3, 1.3) * rMax, z = -4 + rand(-0.98, 0.98) * rMax;
      if (blocked(x, z)) continue;
      const k = rand(0.7, 1.4); d.position.set(x, sy * k / 2, z); d.scale.set(sx * k, sy * k, sx * k); d.rotation.y = rand(0, 3);
      d.updateMatrix(); im.setMatrixAt(c++, d.matrix);
    }
    im.count = c; scene.add(im);
  }
  scatter(G.cone4, lam(0x3f8a30), 800, 0.16, 0.42, 85);
  scatter(G.cone4, lam(0x6cc058), 540, 0.13, 0.32, 85);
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
  // The world is six neighbouring areas of 48×32 squares, three across and two down. You start in the
  // top middle one, below the house; the others are different kinds of land, opened up one at a time.
  const AW = 48, AH = 32, ACOLS = 3, GW = AW * ACOLS, GH = AH * 3, NC = GW * GH, PW = 4, PCOLS = GW / PW, NPAR = PCOLS * (GH / PW), CELL_HA = F.PLOT_HA / 16;
  const OX = GW / 2, OZ = 20 + AH, HOME_I = 4;                   // world position of the grid's north-west corner; your area is the middle one
  const isPub = i => { const y = Math.floor(i / GW); return y === AH - 1 || y === AH - 2; };      // the public road: two rows nobody can farm or build on
  const START = [6, 7, 8, 9, 10, 11].flatMap(r => [14, 15, 16, 17, 18, 19, 20, 21].map(c => r * PCOLS + c));      // 12 lots, 4.8 ha, both sides of the road      // four lots, right up to the public road
  // Land comes in lots of 8×8 squares (0.4 ha), bought one at a time beside land you already hold.
  // Everything else lies under mist. Each lot has its own character, which is yours once you buy it.
  const LW = 8, LCOLS = GW / LW, LROWS = GH / LW, NLOT = LCOLS * LROWS;
  const TRAITS = {
    plain: ['Ordinary land', 'Nothing special about it.'],
    road: ['By the road', 'Buyers stop here: whatever is grown on this lot sells for 8% more.'],
    fertile: ['Rich topsoil', 'Deep dark soil: everything grown here yields 10% more.'],
    spring: ['Spring-fed', 'A spring keeps the ground moist: fields here never dry out.'],
    sweet: ['Sweet soil', 'Less acid than its neighbours: new fields here start 0.6 pH higher.'],
    clean: ['Clean ground', 'Never farmed before: pests and diseases are 30% rarer here.'],
    flat: ['Flat and open', 'Easy going: all field work here is 20% quicker.'],
    deep: ['Deep loam', 'Holds on to what you feed it: fertiliser costs 25% less here.'],
    stony: ['Stony ground', 'Shallow and full of rock: yields are 10% lower, and the price is half.']
  };
  const lotAt = (x, y) => Math.floor(x / LW) + Math.floor(y / LW) * LCOLS;
  const lotOfParcel = q => lotAt((q % PCOLS) * PW, Math.floor(q / PCOLS) * PW);
  const lotParcels = l => { const px = (l % LCOLS) * 2, py = Math.floor(l / LCOLS) * 2; return [py * PCOLS + px, py * PCOLS + px + 1, (py + 1) * PCOLS + px, (py + 1) * PCOLS + px + 1]; };
  function traitOfLot(l) {
    const lx = l % LCOLS, ly = Math.floor(l / LCOLS);
    if (lx >= 7 && lx <= 10 && ly >= 3 && ly <= 5) return 'plain';             // the land you start with
    if (ly === 3 || ly === 4) return 'road';                                   // lots on either side of the public road
    let h = Math.imul(l + 1, 2654435761) ^ Math.imul((S.seed | 0) + 7, 40503); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
    return ['plain', 'plain', 'plain', 'fertile', 'spring', 'sweet', 'clean', 'flat', 'deep', 'stony'][(h >>> 0) % 10];
  }
  const traitOf = f => traitOfLot(lotAt(f.x, f.y));
  const lotOwned = l => lotParcels(l).every(q => S.land.own[q]), lotTouched = l => lotParcels(l).some(q => S.land.own[q]);
  const lotNext = l => { const lx = l % LCOLS, ly = Math.floor(l / LCOLS); return (lx > 0 && lotTouched(l - 1)) || (lx < LCOLS - 1 && lotTouched(l + 1)) || (ly > 0 && lotTouched(l - LCOLS)) || (ly < LROWS - 1 && lotTouched(l + LCOLS)); };
  const wx = c => c - OX + 0.5, wz = r => r - OZ + 0.5;
  const AREAS = [
    { id: 'mine', name: 'Tanah bekas lombong', en: 'old mining land', soil: { ph: 4.5, name: 'sandy tin tailings' }, land: 0.4, need: 3, dry: 1.5, tint: 0xb0a878, dirt: 0xc8b890,
      bonus: { papaya: 1.15, kangkung: 1.1, watermelon: 1.1, corn: 0.9, banana: 0.9, padi: 0.5, durian: 0.6, rubber: 0.7, oilpalm: 0.8 }, best: ['papaya', 'kangkung', 'watermelon'],
      what: 'Sand and slime left behind by tin dredges, mostly in Perak and Selangor. It is the cheapest land there is because almost nothing grows on it untouched: no organic matter, no structure, and it bakes dry.',
      how: ['Market gardeners in the Kinta Valley turned exactly this land into some of the most productive vegetable farms in the country, by adding organic matter year after year.', 'Work in heavy dressings of chicken manure or compost before every crop. The sand holds nothing by itself.', 'Water daily. Irrigation pays for itself here faster than anywhere else.', 'Fast vegetables, papaya and melons respond well. Deep-rooted trees struggle on tailings.'] },
    { id: 'dusun', name: 'Dusun lama', en: 'old orchard land', soil: { ph: 5.2, name: 'kampung orchard loam' }, land: 1.1, need: 4, dry: 0.9, tint: 0x2f7a34, dirt: 0x7a5236,
      bonus: { durian: 1.15, banana: 1.15, coconut: 1.1, papaya: 1.1, rubber: 1.05, padi: 0.6, watermelon: 0.9 }, best: ['banana', 'durian', 'coconut', 'papaya'],
      what: 'Land that has been a village fruit garden for generations: leaf litter has built a dark, crumbly topsoil, and the old trees give shade. It is the best fruit land you will find.',
      how: ['A traditional dusun mixes durian, rambutan, banana and coconut on the same ground, so there is always something to sell.', 'Do not clear it bare. Keep some shade and mulch with the fallen leaves: the litter layer is what makes this soil good.', 'Plant bananas between young fruit trees. They pay the bills for the years it takes the trees to bear.', 'Old trees carry disease. Remove and burn any that are sick before planting beside them.'] },
    { id: 'sawah', name: 'Tanah sawah', en: 'padi land', soil: { ph: 5.0, name: 'heavy grey clay' }, land: 1.0, need: 5, dry: 0.6, tint: 0x6aa850, dirt: 0x7a7468,
      bonus: { padi: 1.3, kangkung: 1.1, corn: 0.85, chili: 0.85, pineapple: 0.8, rubber: 0.6, durian: 0.5 }, best: ['padi', 'kangkung'],
      what: 'Level fields of heavy clay inside low earth bunds, built to hold a sheet of water. It is hard to dig and useless for trees, and nothing grows rice better.',
      how: ['Rice is grown in standing water, so the first job is the bund and the levelling, not the planting.', 'Farmers in an irrigation scheme plant together on the scheme calendar. Planting out of step invites every rat and bird in the district.', 'Follow the Rice Check stages for fertiliser: the timing matters more than the amount.', 'Between rice seasons the wet clay suits kangkung and little else.'] },
    { id: 'peat', name: 'Tanah gambut', en: 'peat lowland', soil: { ph: 3.7, name: 'deep peat' }, land: 0.6, fee: 15000, need: 4, dry: 0.8, tint: 0x3a3020, dirt: 0x3a2a20, gate: [10, 2],
      bonus: { pineapple: 1.25, oilpalm: 1.1, kangkung: 1.05, corn: 0.9, coconut: 0.9, rubber: 0.75, durian: 0.6 }, best: ['pineapple', 'oilpalm'],
      what: 'Peat is the black, spongy remains of old swamp forest: very acid, soft underfoot and wet. Johor, Selangor and Sarawak have most of Malaysia\'s peat.',
      how: ['Drain it first, but not dry. Growers keep the water about half a metre below the surface; peat that dries out shrinks, sinks and can burn for weeks.', 'Test the soil and expect a pH under 4. Most crops need heavy liming here; pineapple is the exception and is the classic first crop on new peat.', 'Tall trees lean and fall as the ground settles. Oil palm copes with it; durian and rubber do not.', 'Never clear by burning. A peat fire goes underground.'] },
    { id: 'home', name: 'Home land', en: 'your first holding', land: 1, bonus: {}, best: [] },
    { id: 'river', name: 'Tanah lanar', en: 'river flat', soil: { ph: 5.4, name: 'river alluvium' }, land: 1.35, fee: 40000, need: 6, dry: 0.7, tint: 0x4a9a3a, dirt: 0x8a6a48, gate: [24, 2],
      bonus: { padi: 1.2, corn: 1.15, kangkung: 1.15, banana: 1.1, chili: 1.05, rubber: 0.8, durian: 0.7 }, best: ['padi', 'corn', 'kangkung', 'banana'],
      what: 'Silt laid down by the river over centuries: deep, dark and naturally fertile. It holds water well and needs the least correcting of any soil here, which is why it costs the most.',
      how: ['This is vegetable, corn and padi land. Short crops turn over fastest on it.', 'It sits low, so it floods. Farmers time short crops to be out of the ground before the monsoon and grow vegetables on raised beds.', 'Trees that hate wet roots, durian above all, sicken when water stands around them.', 'Fertile soil still runs down: keep rotating crops and return crop waste to the ground.'] },
    { id: 'bris', name: 'Tanah bris', en: 'sandy coast', soil: { ph: 5.0, name: 'BRIS sand' }, land: 0.5, fee: 12000, need: 3, dry: 1.6, tint: 0x9aa860, dirt: 0xd0c090, gate: [10, 8],
      bonus: { watermelon: 1.25, coconut: 1.25, pineapple: 1.05, corn: 0.9, oilpalm: 0.8, durian: 0.7, padi: 0.5 }, best: ['watermelon', 'coconut'],
      what: 'BRIS means beach ridges interspersed with swales: the sandy strip along the east coast of Kelantan, Terengganu and Pahang. It is nearly pure sand, cheap, and easy to work.',
      how: ['Water and fertiliser run straight through sand. Feed little and often rather than in big doses.', 'Work in chicken manure or compost before planting: organic matter is what holds water and nutrients here.', 'Irrigation is not optional. Growers on BRIS use drip lines; in the game, install irrigation or the field dries out fast.', 'Watermelon and coconut are the proven crops. Padi cannot hold its water.'] },
    { id: 'hill', name: 'Lereng bukit', en: 'hill slope', soil: { ph: 4.8, name: 'well-drained hill soil' }, land: 0.8, fee: 25000, need: 5, dry: 1.2, tint: 0x2a6a30, dirt: 0xa8583a, gate: [17, 8],
      bonus: { durian: 1.25, rubber: 1.15, papaya: 1.1, banana: 1.05, kangkung: 0.85, corn: 0.85, padi: 0.4 }, best: ['durian', 'rubber', 'papaya'],
      what: 'Red-yellow soil on rolling slopes, the kind Raub durian and most rubber grow on. Rain drains away quickly, which tree roots like and vegetables do not.',
      how: ['Plant along the contour on terraces or platforms, never straight up and down the slope.', 'Keep the ground covered with a legume cover crop or cut grass. Bare slopes lose their topsoil in one monsoon.', 'Land steeper than about 25 degrees should be left under forest.', 'This is long-term land: trees take years to bear, so pay for them with fast crops elsewhere.'] },
    { id: 'graze', name: 'Padang ragut', en: 'grazing land', soil: { ph: 5.0, name: 'old pasture' }, land: 0.7, fee: 20000, need: 4, dry: 1, tint: 0x8ab050, dirt: 0x9a6a40, gate: [24, 8], animals: true,
      bonus: { goat: 1.1, cattle: 1.1, chicken: 1.05 }, best: ['chicken', 'goat', 'cattle'],
      what: 'Open grassland that was never worth ploughing. This is where animals go: only livestock can be kept here, and livestock can be kept nowhere else on the farm.',
      how: ['Register with the Department of Veterinary Services before you buy an animal. They vaccinate, advise and must be told about any outbreak.', 'Start with the smallest, quickest animal. A batch of kampung chickens turns over in three months and teaches feeding, vaccination and selling at low risk.', 'Housing and fencing come before animals. In the wet tropics goats live on raised slatted floors and chickens on dry litter.', 'Feed is most of the cost of any animal, and animals need tending every single day. Work out who does it before you stock up.', 'Cattle need space. Three head to the hectare is a normal figure on good pasture, so a small paddock earns very little.'] }
  ];
  for (const a of AREAS) { a.tc = a.tint ? new THREE.Color(a.tint) : null; a.sc = a.dirt ? new THREE.Color(a.dirt) : null; a.i = AREAS.indexOf(a); a.gate = [(a.i % ACOLS) * (AW / PW) + 1, Math.floor(a.i / ACOLS) * (AH / PW) + 1]; }
  const areaAt = i => { const ax = Math.floor((i % GW) / AW), y = Math.floor(i / GW); return ax === 1 && y >= AH - 8 && y < AH ? AREAS[HOME_I] : AREAS[ax + Math.floor(y / AH) * ACOLS]; };
  const areaOfParcel = p => areaAt(Math.floor(p / PCOLS) * PW * GW + (p % PCOLS) * PW);
  const areaOf = f => areaAt(f.y * GW + f.x);
  const AS = id => S.areas[id] || (S.areas[id] = { open: id === 'home', inc: 0, last: 0, sold: {}, goals: {} });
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
  const BDEF = { store: { w: 2, h: 2 }, nursery: { w: 2, h: 2 }, packing: { w: 2, h: 2 }, quarters: { w: 3, h: 2 }, mill: { w: 3, h: 2 }, kitchen: { w: 2, h: 2 }, poultry: { w: 2, h: 2 }, stall: { w: 2, h: 2 }, house: { w: 4, h: 3 } }, PATH_COST = 15;
  // Processing: raw produce goes in, something worth more comes out. `x` is what a ringgit of raw crop
  // is worth once processed, after packaging, fuel and the extra hands; `cap` is how much raw produce
  // (by farm-gate value) the place gets through in a day. Typical small-enterprise figures, not verified.
  const PROC = {
    mill: { x: 1.35, cap: 400, makes: { padi: 'beras (milled rice)', corn: 'cracked corn feed' } },
    kitchen: { x: 1.7, cap: 250, makes: { banana: 'kerepek pisang', chili: 'cili boh', pineapple: 'jem nanas', coconut: 'santan', papaya: 'jeruk betik', durian: 'tempoyak and dodol', watermelon: 'cut fruit and juice' } },
    poultry: { x: 1.3, cap: 300, makes: { chicken: 'dressed chicken' } },
    stall: { x: 1.25, cap: 150, makes: {} }
  };
  for (const id in F.CROPS) if (F.CROPS[id].market === 'local' && !F.CROPS[id].animal) PROC.stall.makes[id] = 'retail sale';
  const stockOf = b => Object.values(b.stock || {}).reduce((a, v) => a + v, 0);
  const blockedAt = new Array(NC).fill(null), buildObjs = [];
  // A building may face any of four ways: rot 0 south, 1 east, 2 north, 3 west. Its door is on that side.
  const dimR = (type, rot) => rot & 1 ? { w: BDEF[type].h, h: BDEF[type].w } : BDEF[type];
  const dimOf = b => dimR(b.type, b.rot || 0);
  const FACE = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const isPath = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && (!!S.land.path[y * GW + x] || isPub(y * GW + x));
  function frontHasPath(type, x, y, rot) {                   // is there road along the side the door is on?
    const d = dimR(type, rot), r = rot & 3;
    if (r === 0 || r === 2) { const yy = r === 0 ? y + d.h : y - 1; for (let k = 0; k < d.w; k++) if (isPath(x + k, yy)) return true; }
    else { const xx = r === 1 ? x + d.w : x - 1; for (let k = 0; k < d.h; k++) if (isPath(xx, y + k)) return true; }
    return false;
  }
  function roadside(b) {
    const d = dimOf(b);
    for (let k = 0; k < d.w; k++) if (isPath(b.x + k, b.y - 1) || isPath(b.x + k, b.y + d.h)) return true;
    for (let k = 0; k < d.h; k++) if (isPath(b.x - 1, b.y + k) || isPath(b.x + d.w, b.y + k)) return true;
    return false;
  }
  const kerbs = new THREE.InstancedMesh(G.box, ps1(new THREE.MeshLambertMaterial({ color: 0x7a5630 })), 9000);
  kerbs.frustumCulled = false; kerbs.count = 0; scene.add(kerbs);
  const pathTiles = new THREE.InstancedMesh(G.box, ps1(new THREE.MeshLambertMaterial({ map: T.path })), NC);
  pathTiles.receiveShadow = true; pathTiles.frustumCulled = false; scene.add(pathTiles);
  function paintPaths() {
    for (let i = 0; i < NC; i++) {
      const on = S.land.path[i] ? 1 : 0;
      dummy.position.set(wx(i % GW), 0.05, wz(Math.floor(i / GW))); dummy.rotation.set(0, 0, 0); dummy.scale.set(on, on * 0.08, on); dummy.updateMatrix();
      pathTiles.setMatrixAt(i, dummy.matrix);
    }
    pathTiles.instanceMatrix.needsUpdate = true;
    let n = 0;
    for (let i = 0; i < NC && n < 8990; i++) {
      if (!S.land.path[i]) continue;
      const x = i % GW, y = Math.floor(i / GW);
      for (const [dx, dy] of FACE) {
        if (isPath(x + dx, y + dy)) continue;
        dummy.position.set(wx(x) + dx * 0.47, 0.07, wz(y) + dy * 0.47); dummy.rotation.set(0, 0, 0); dummy.scale.set(dx ? 0.07 : 1, 0.13, dy ? 0.07 : 1); dummy.updateMatrix();
        kerbs.setMatrixAt(n++, dummy.matrix);
      }
    }
    kerbs.count = n; kerbs.instanceMatrix.needsUpdate = true;
    linkBuilds();
  }
  function linkBuilds() { for (const g of buildObjs) g.userData.road = roadside(g.userData.b); }
  function buildModel(b) {
    const d = BDEF[b.type], g = new THREE.Group(), w = d.w, h = d.h, dd = dimOf(b);
    g.position.set(b.x - OX + dd.w / 2, 0, b.y - OZ + dd.h / 2); g.rotation.y = (b.rot || 0) * Math.PI / 2;
    mk(g, G.box, 0xffffff, [w - 0.1, 0.08, h - 0.1], [0, 0.05, 0], null, T.path);
    const posts = (y, col) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(g, G.box, col, [0.12, y, 0.12], [sx * (w / 2 - 0.2), y / 2, sz * (h / 2 - 0.2)]); };
    const roof = (y, map, col) => mk(g, G.prism, col || 0xffffff, [h * 0.23, w * 1.04, h * 0.64], [0, y - 0.06, 0], [Math.PI / 2, 0, Math.PI / 2], map);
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
    } else if (b.type === 'house') {
      const hh = new THREE.Group(); hh.scale.setScalar(0.9); hh.position.set(0, 0, -0.3); g.add(hh); houseParts(hh);
    } else if (b.type === 'stall') {
      posts(1.3, 0x6a4420);
      for (let k = 0; k < 5; k++) mk(g, G.box, k % 2 ? 0xf4f0e8 : 0xd8261c, [w * 0.19, 0.07, h * 0.98], [-w * 0.38 + k * w * 0.19, 1.36 - Math.abs(k - 2) * 0.05, 0]);
      mk(g, G.box, 0xffffff, [w * 0.8, 0.5, 0.5], [0, 0.32, 0.25], null, T.wood);
      for (let k = 0; k < 4; k++) mk(g, G.ico, [0xf2c030, 0x3f9a3a, 0xd8261c, 0xe0a030][k], [0.13, 0.13, 0.13], [-0.5 + k * 0.33, 0.66, 0.25]);
    } else if (b.type === 'mill') {
      mk(g, G.box, 0xd8cfb8, [w * 0.62, 1.7, h * 0.7], [-0.4, 0.9, -0.05]); roof(2.0, T.zinc);
      mk(g, G.cyl, 0xb8c0c4, [0.42, 2.3, 0.42], [w / 2 - 0.5, 1.2, -0.1]); mk(g, G.cone8, 0x9aa2a6, [0.46, 0.4, 0.46], [w / 2 - 0.5, 2.55, -0.1]);
      mk(g, G.box, 0x3a2410, [0.6, 0.9, 0.06], [-0.4, 0.5, h * 0.35 - 0.06]);
      for (let k = 0; k < 3; k++) mk(g, G.box, 0xeadfc0, [0.34, 0.2, 0.26], [-1.1 + k * 0.4, 0.2, h / 2 - 0.25]);
    } else if (b.type === 'kitchen') {
      mk(g, G.box, 0xf0d9a8, [w * 0.82, 1.15, h * 0.62], [0, 0.63, -0.15]); roof(1.45, T.zinc, 0xd86a4a);
      mk(g, G.box, 0x5a5a5a, [0.2, 1.0, 0.2], [w / 2 - 0.45, 1.7, -0.4]);
      mk(g, G.box, 0xffffff, [w * 0.86, 0.06, 0.5], [0, 1.0, h / 2 - 0.3], [0.35, 0, 0], T.zinc);
      for (let k = 0; k < 3; k++) mk(g, G.box, [0xf2c030, 0xd8261c, 0xe0a030][k], [0.24, 0.22, 0.22], [-0.45 + k * 0.45, 0.2, h / 2 - 0.28]);
    } else if (b.type === 'poultry') {
      mk(g, G.box, 0xe8eef0, [w * 0.84, 1.1, h * 0.66], [0, 0.6, -0.1]); roof(1.4, T.zinc, 0x9ab8d0);
      mk(g, G.box, 0x3a6ab0, [0.5, 0.8, 0.06], [-0.3, 0.46, h * 0.33 - 0.08]);
      mk(g, G.box, 0xd8dde0, [0.5, 0.5, 0.4], [0.5, 0.3, h / 2 - 0.3]);
    } else {
      posts(0.5, 0x5a3816); mk(g, G.box, 0xe8dcc0, [w * 0.9, 1.0, h * 0.62], [0, 0.98, -0.05]); roof(1.72, T.zinc, 0xd89a7a);
      for (const sx of [-0.7, 0.7]) mk(g, G.box, 0x3a2410, [0.42, 0.7, 0.06], [sx, 0.86, h * 0.31 - 0.04]);
      mk(g, G.box, 0x6a4420, [w * 0.9, 0.08, 0.3], [0, 0.48, h * 0.31 + 0.12]);
    }
    g.userData.b = b;
    if (PROC[b.type]) { const m = new THREE.Mesh(G.oct, markMat.ready); m.scale.set(0.3, 0.42, 0.3); m.position.set(0, 3.1, 0); m.visible = false; g.add(m); g.userData.busy = m; }
    { const m = new THREE.Mesh(G.oct, markMat.pest); m.scale.set(0.24, 0.34, 0.24); m.position.set(0.6, 2.6, 0); m.visible = false; g.add(m); g.userData.warn = m; }
    return g;
  }
  const thumbs = {};
  function thumb(key, make) {
    if (thumbs[key]) return thumbs[key];
    try {
      const N = 96, sc = new THREE.Scene(), g = make(), sunL = new THREE.DirectionalLight(0xffe6b4, 2.4);
      sc.add(new THREE.HemisphereLight(0xffffff, 0x8a9a6a, 2.3)); sunL.position.set(4, 7, 3); sc.add(sunL); sc.add(g);
      const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), r = Math.max(sz.x, sz.y, sz.z) * 0.68 + 0.08;
      const cm = new THREE.OrthographicCamera(-r, r, r, -r, 0.1, 200);
      cm.position.set(c.x + Math.sin(ISO_AZ) * Math.cos(ISO_EL) * 60, c.y + Math.sin(ISO_EL) * 60, c.z + Math.cos(ISO_AZ) * Math.cos(ISO_EL) * 60); cm.lookAt(c);
      const rtt = new THREE.WebGLRenderTarget(N, N), oldC = renderer.getClearColor(new THREE.Color()), oldA = renderer.getClearAlpha(), px = new Uint8Array(N * N * 4);
      renderer.setRenderTarget(rtt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cm);
      renderer.readRenderTargetPixels(rtt, 0, 0, N, N, px); renderer.setRenderTarget(null); renderer.setClearColor(oldC, oldA); rtt.dispose();
      const cv = document.createElement('canvas'); cv.width = cv.height = N;
      const ctx = cv.getContext('2d'), im = ctx.createImageData(N, N);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const a = ((N - 1 - y) * N + x) * 4, b = (y * N + x) * 4;
        for (let k = 0; k < 3; k++) im.data[b + k] = Math.min(255, Math.pow(px[a + k] / 255, 1 / 2.2) * 268);
        im.data[b + 3] = px[a + 3];
      }
      ctx.putImageData(im, 0, 0);
      return thumbs[key] = cv.toDataURL();
    } catch (e) { return thumbs[key] = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; }
  }
  const pic = (key, make) => `<img class="ic" alt="" src="${thumb(key, make)}">`;
  const buildPic = id => pic('b:' + id, () => { const g = buildModel({ type: id, x: 0, y: 0 }); if (g.userData.busy) g.remove(g.userData.busy); return g; });
  // a little diorama for each region: a patch of its signature crop on a raised square of earth
  const regionPic = (id, crop) => pic('r:' + id, () => {
    const g = new THREE.Group(), tree = STEP[crop] || 1, n = tree >= 3 ? 2 : tree === 2 ? 2 : 3, gap = tree >= 2 ? 1.9 : 1.05, half = (n - 1) * gap / 2;
    mk(g, G.box, 0x5f9a3a, [n * gap + 0.9, 0.35, n * gap + 0.9], [0, -0.17, 0]);
    mk(g, G.box, crop === 'padi' ? 0x5f8794 : 0x8a5a36, [n * gap + 0.4, 0.06, n * gap + 0.4], [0, 0.03, 0]);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const q = new THREE.Group(); seed = 11 + a * 7 + b; q.position.set(a * gap - half, 0.06, b * gap - half); q.rotation.y = a + b * 2; q.scale.setScalar(tree >= 3 ? 0.62 : tree === 2 ? 0.8 : 1); BUILD[crop](q); q.traverse(o => { if (o.userData.fruit) o.visible = true; }); g.add(q); }
    return g;
  });
  const cropPic = id => pic('c:' + id, () => { const g = new THREE.Group(); seed = 7; BUILD[id](g); return g; });
  const roadPic = () => pic('road', () => { const g = new THREE.Group(); for (let k = 0; k < 3; k++) mk(g, G.box, 0xffffff, [1, 0.08, 1], [k, 0, 0], null, T.path); return g; });
  const dozePic = () => pic('doze', () => { const g = new THREE.Group(); mk(g, G.box, 0xd8261c, [1.6, 0.3, 0.3], [0, 0.4, 0], [0, 0.785, 0]); mk(g, G.box, 0xd8261c, [1.6, 0.3, 0.3], [0, 0.4, 0], [0, -0.785, 0]); return g; });
  const movePic = () => pic('move', () => { const g = new THREE.Group(); for (const [x, z, sx, sz] of [[0, 0, 1.7, 0.28], [0, 0, 0.28, 1.7]]) mk(g, G.box, 0x2f8a3a, [sx, 0.3, sz], [x, 0.4, z]); for (const [x, z] of FACE) mk(g, G.cone4, 0x2f8a3a, [0.42, 0.5, 0.42], [x * 1.05, 0.4, z * 1.05], [z ? Math.PI / 2 * z : 0, 0, x ? -Math.PI / 2 * x : 0]); return g; });
  function syncBuilds() {
    for (const g of buildObjs) scene.remove(g); buildObjs.length = 0; blockedAt.fill(null);
    for (const b of S.builds) {
      const d = dimOf(b);
      for (let y = b.y; y < b.y + d.h; y++) for (let x = b.x; x < b.x + d.w; x++) blockedAt[y * GW + x] = b;
      const g = buildModel(b); scene.add(g); buildObjs.push(g);
    }
    // where "home" is: the door of your house if you have placed one, otherwise the old spot by the road
    const hb = S.builds.find(b => b.type === 'house');
    homeYard.visible = !hb && !S.noHouse;
    if (hb) { const d = doorOf(hb); HOME.set(d[0] - 1.5, 0, d[1] - 3.6); } else HOME.copy(HOME0);
    linkBuilds();
    paintPaths();
  }
  const builtOf = type => S.builds.find(b => b.type === type);
  const builtIn = (type, A) => S.builds.find(b => b.type === type && areaAt(b.y * GW + b.x) === A);
  // the nearest building of a kind to a point in the world
  function nearestBuilt(type, x, z) {
    let best = null, bd = 1e9;
    for (const b of S.builds) if (b.type === type) { const d = Math.abs(b.x - OX - x) + Math.abs(b.y - OZ - z); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  const doorOf = b => { const d = dimOf(b), f = FACE[(b.rot || 0) & 3], out = BDEF[b.type].h / 2 + 0.45; return [b.x + d.w / 2 - OX + f[0] * out, b.y + d.h / 2 - OZ + f[1] * out]; };       // just outside the front
  // ── getting around: workers follow the cheapest route, so paths you lay get used ──
  const cellIdx = (x, z) => clamp(Math.floor(z + OZ), 0, GH - 1) * GW + clamp(Math.floor(x + OX), 0, GW - 1);
  const moveCost = i => S.land.path[i] || isPub(i) ? 0.45 : blockedAt[i] ? 40 : (S.land.own[parcelOf(i)] ? S.land.grass[i] : 1) > 0.5 ? 1.8 : 1;
  const paceAt = (x, z) => x < -OX || x > OX || z < -OZ || z > GH - OZ ? 1 : 1 / Math.min(2.2, moveCost(cellIdx(x, z)));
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
  const C_TUFT = new THREE.Color(0x86ac3c), C_WILD = new THREE.Color(0x4a8c38), C_REGROW = new THREE.Color(0x6aa046);
  function paintCell(i) {
    const own = S.land.own[parcelOf(i)], pub = isPub(i), g = S.land.path[i] || pub ? 0 : own ? S.land.grass[i] : 1, till = own ? S.land.till[i] : 0, A = areaAt(i), shut = !AS(A.id).open;
    for (let j = 0; j < TUFTS; j++) {
      const b = tuftBase[i * TUFTS + j], k = clamp((g - j / TUFTS) * TUFTS, 0, 1);
      const w = k > 0 ? b.w : 0, h = k > 0 ? b.h * (0.3 + 0.7 * k) * (own ? 1 : 0.62) : 0;
      dummy.position.set(b.x, h / 2, b.z); dummy.scale.set(w, h, w); dummy.rotation.set(0, b.r, 0); dummy.updateMatrix();
      tufts.setMatrixAt(i * TUFTS + j, dummy.matrix);
      col.copy(own ? C_TUFT : C_WILD); if (A.tc) col.lerp(A.tc, own ? 0.35 : 0.8); tufts.setColorAt(i * TUFTS + j, col.multiplyScalar(shut ? b.c * 0.9 : b.c));
    }
    const show = own && !pub && (g < 0.97 || till > 0) ? 1 : 0, f = fieldAt[i];
    dummy.position.set(wx(i % GW), 0.03, wz(Math.floor(i / GW))); dummy.rotation.set(0, 0, 0); dummy.scale.set(show, show * 0.06, show); dummy.updateMatrix();
    tiles.setMatrixAt(i, dummy.matrix);
    col.copy(C_STUB).lerp(A.sc || C_SOIL, till);
    if (f && f.crop && C[f.crop].animal) col.set(0x7aa848);
    else if (f && till > 0.5) { if (f.crop === 'padi' && f.moisture >= 70) col.copy(C_WATER); else if (f.moisture > 55) col.lerp(C_WET, 0.8); }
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
    const x0 = x - OX, z0 = y - OZ, x1 = x0 + w, z1 = z0 + h;
    pts.push(x0, yy, z0, x1, yy, z0, x1, yy, z0, x1, yy, z1, x1, yy, z1, x0, yy, z1, x0, yy, z1, x0, yy, z0);
  }
  function drawLines() {
    const own = S.land.own, a = [], b = [], rows = NPAR / PCOLS;
    for (let p = 0; p < NPAR; p++) {
      if (!own[p]) continue;
      const px = p % PCOLS, pz = Math.floor(p / PCOLS), x0 = px * PW - OX, z0 = pz * PW - OZ, x1 = x0 + PW, z1 = z0 + PW, y = 0.12;
      if (px === 0 || !own[p - 1]) a.push(x0, y, z0, x0, y, z1);
      if (px === PCOLS - 1 || !own[p + 1]) a.push(x1, y, z0, x1, y, z1);
      if (pz === 0 || !own[p - PCOLS]) a.push(x0, y, z0, x1, y, z0);
      if (pz === rows - 1 || !own[p + PCOLS]) a.push(x0, y, z1, x1, y, z1);
    }
    for (const f of S.fields) rectSegs(b, f.x, f.y, f.w, f.h, 0.15);
    setSegs(ownLines, a); setSegs(fieldLines, b); paintFog();
  }
  { const pts = [], y = 0.1;
    for (let c = 1; c < ACOLS; c++) pts.push(c * AW - OX, y, -OZ, c * AW - OX, y, GH - OZ);
    pts.push(-OX, y, AH - OZ, AW - OX, y, AH - OZ, AW - OX, y, AH - 8 - OZ, 2 * AW - OX, y, AH - 8 - OZ, 2 * AW - OX, y, AH - OZ, GW - OX, y, AH - OZ, -OX, y, 2 * AH - OZ, GW - OX, y, 2 * AH - OZ);
    pts.push(AW - OX, y, AH - 8 - OZ, AW - OX, y, AH - OZ, 2 * AW - OX, y, AH - 8 - OZ, 2 * AW - OX, y, AH - OZ);
    const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe8d890, transparent: true, opacity: 0.45 }));
    l.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); l.frustumCulled = false; scene.add(l); }
  const tagBox = document.createElement('div'); tagBox.id = 'areaTags'; canvas.after(tagBox);
  const tagEls = AREAS.map(() => tagBox.appendChild(document.createElement('div')));
  let areaSig = '';
  function areaTags() {
    const show = started && view.size >= 17;
    for (const el of tagEls) el.style.opacity = show ? Math.min(1, (view.size - 17) / 6 + 0.35) : 0;
    if (!show) return;
    const sig = AREAS.map(a => +!!AS(a.id).open + '|' + Math.round(AS(a.id).inc) + '|' + S.rank).join();
    if (sig !== areaSig) {
      areaSig = sig;
      AREAS.forEach((a, k) => { const st = AS(a.id); tagEls[k].className = st.open ? 'open' : ''; tagEls[k].innerHTML = `<b>${a.name}</b><small>${a.closed ? 'not yet' : st.open ? (a.id === 'home' ? R().soil.name : a.en) + ' · ' + rm(st.inc) + ' sold this year' : a.en + ' · ' + (S.rank < a.need ? 'opens at ' + rankName(a.need) : 'buy a lot to open')}</small>`; });
    }
    AREAS.forEach((a, k) => {
      tmp.set((a.i % ACOLS + 0.5) * AW - OX, 0, (Math.floor(a.i / ACOLS) + 0.5) * AH - OZ).project(cam);
      tagEls[k].style.transform = `translate(-50%, -50%) translate(${((tmp.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - tmp.y) / 2 * innerHeight).toFixed(1)}px)`;
    });
  }
  // Fog: one soft sheet over the whole world, with the land you hold cut out of it. It lies on every
  // side, drifts slowly, and thins to a veil over the lots you could buy next.
  const FM = 3, FW = LCOLS + FM * 2, FH = LROWS + FM * 2, fogData = new Uint8Array(FW * FH);
  const fogTex = new THREE.DataTexture(fogData, FW, FH, THREE.RedFormat);
  fogTex.magFilter = fogTex.minFilter = THREE.LinearFilter; fogTex.wrapS = fogTex.wrapT = THREE.ClampToEdgeWrapping;
  const fogMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uMask: { value: fogTex }, uT: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) },
      uOrigin: { value: new THREE.Vector2(-OX - FM * LW, -OZ - FM * LW) }, uSize: { value: new THREE.Vector2(FW * LW, FH * LW) } },
    vertexShader: 'varying vec2 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      uniform sampler2D uMask; uniform float uT; uniform vec3 uTint; uniform vec2 uOrigin, uSize; varying vec2 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 1.7) * 0.15; }
      void main() {
        float n = fbm(vW * 0.09 + vec2(uT * 0.035, uT * 0.02)), n2 = fbm(vW * 0.035 - vec2(uT * 0.012, 0.0));
        vec2 uv = (vW - uOrigin) / uSize + (vec2(n, n2) - 0.5) * 0.012;
        float m = texture2D(uMask, uv).r;
        float a = smoothstep(0.22, 0.9, m + (n - 0.5) * 0.34) * 0.94;
        vec3 col = mix(vec3(0.50, 0.59, 0.65), vec3(0.94, 0.96, 0.96), smoothstep(0.28, 0.72, n * 0.5 + n2 * 0.5)) * uTint;
        gl_FragColor = vec4(col, a);
      }`
  });
  const fogSheet = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), fogMat);
  fogSheet.rotation.x = -Math.PI / 2; fogSheet.position.set(0, 2.1, -4); fogSheet.renderOrder = 5; fogSheet.frustumCulled = false; scene.add(fogSheet);
  let buyLots = [];
  function paintFog() {
    buyLots = [];
    for (let fy = 0; fy < FH; fy++) for (let fx = 0; fx < FW; fx++) {
      const lx = fx - FM, ly = fy - FM, inside = lx >= 0 && ly >= 0 && lx < LCOLS && ly < LROWS;
      const cx = clamp(lx, 0, LCOLS - 1), cy = clamp(ly, 0, LROWS - 1), l = cy * LCOLS + cx, out = Math.max(Math.abs(lx - cx), Math.abs(ly - cy));
      let v = lotTouched(l) ? 0 : lotNext(l) ? 84 : 255;
      if (!inside) v = out >= FM ? 255 : v === 0 ? (out === 1 ? 0 : 90) : 255;      // just past the edge of your own land stays clear: the road and the house
      else if (v === 84 && !lotOwned(l)) buyLots.push(l);
      if (inside && lotTouched(l) && !lotOwned(l)) buyLots.push(l);
      if (homeYard.visible && ly === 3 && (lx === 8 || lx === 9)) v = 0;
      fogData[fy * FW + fx] = v;
    }
    fogTex.needsUpdate = true; lotSig = '';
  }
  const FOG_WHITE = new THREE.Color(1, 1, 1);
  const lotEls = []; let lotSig = '';
  function lotTags() {
    const show = started && view.size <= 26, n = show ? buyLots.length : 0;
    while (lotEls.length < n) { const d = document.createElement('div'); d.className = 'lot'; tagBox.appendChild(d); lotEls.push(d); }
    const sig = n + '|' + S.rank + '|' + Math.floor(S.money / 500);
    if (sig !== lotSig) {
      lotSig = sig;
      lotEls.forEach((d, k) => {
        d.style.display = k < n ? '' : 'none'; if (k >= n) return;
        const l = buyLots[k], A = areaAt((Math.floor(l / LCOLS) * LW) * GW + (l % LCOLS) * LW), pr = lotPrice(l);
        d.className = 'lot' + (S.rank >= (A.need || 0) && S.money >= pr ? ' can' : '');
        d.innerHTML = `<b>${TRAITS[traitOfLot(l)][0]}</b><small>${S.rank < (A.need || 0) ? 'at ' + rankName(A.need) : rm(pr)}</small>`;
      });
    }
    const placed = [];
    for (let k = 0; k < n; k++) {
      const l = buyLots[k];
      tmp.set((l % LCOLS + 0.5) * LW - OX, 0.8, (Math.floor(l / LCOLS) + 0.5) * LW - OZ).project(cam);
      const sx = (tmp.x + 1) / 2 * innerWidth, sy = (1 - tmp.y) / 2 * innerHeight; let clash = false;
      for (const q of placed) if (Math.abs(q[0] - sx) < 92 && Math.abs(q[1] - sy) < 34) { clash = true; break; }
      lotEls[k].style.visibility = clash ? 'hidden' : '';
      if (!clash) { placed.push([sx, sy]); lotEls[k].style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`; }
    }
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
  const SAVE_KEY = 'kebun-save-v6', OLD_KEY = 'kebun-save-v5';
  const COARSE = matchMedia('(pointer: coarse)').matches;          // a touch screen: phone or tablet
  const HOW_MARK = COARSE ? 'Drag one finger across your land — the lighter green inside the white line — then confirm. Two fingers move and zoom the map.' : 'Drag with the left mouse button across your land — the lighter green inside the white line.';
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
    house: ['Your house', 0, 'Free. Move the rumah kampung on to your own land, wherever you like, and turn it any way. You and anyone without quarters start the day from its door. There is only ever one: building it again moves it.'],
    stall: ['Farm stall', 6000, 'Gerai tepi jalan. Sells your fruit and vegetables straight to passers-by for 25% more than the farm-gate price, about RM150 of produce a day. Anything a kitchen can use goes there first.'],
    mill: ['Rice mill', 18000, 'Kilang padi kecil. Mills your padi into beras and cracks corn for feed: worth 35% more than selling the grain. Handles about RM400 of crop a day.'],
    kitchen: ['Food kitchen', 14000, 'A small food enterprise (IKS): banana into kerepek, chilli into cili boh, pineapple into jam, coconut into santan, papaya, durian and watermelon too. Worth 70% more. Real ones need MeSTI food-safety certification before they may sell.'],
    poultry: ['Poultry shed', 10000, 'Slaughter, dress and chill your own chickens under halal rules instead of selling them live: worth 30% more.'],
    quarters: ['Workers\' quarters', 9000, 'Room for nine more workers. Hired hands sleep in the nearest one, so put it close to the fields.']
  };
  function freshState(region) {
    const mult = {}; for (const id in C) mult[id] = 1;
    const tools = {}; for (const id in F.TOOLS) tools[id] = 0;
    return {
      region, day: 0, hour: 7, money: E.startMoney, loan: 0, speed: 1, autoPause: true, muted: false,
      raining: false, rainStreak: 0, elnino: false, over: false, mult,
      ledger: {}, goals: {}, stage: 0, upg: {}, pick: {}, choose: null, stats: { sales: 0, treeSales: 0, durian: 0, machines: 0, tests: 0, planted: 0, limed: 0, courses: 0, clean: 0, earned: 0 },
      rank: 0, tech: {}, research: null, stash: [], tips: {}, seed: Math.floor(Math.random() * 1e9), areas: { home: { open: true, inc: 0, last: 0, sold: {}, goals: {} } }, learned: {},
      land: { own: Array.from({ length: NPAR }, (_, p) => START.includes(p)), grass: new Array(NC).fill(1), till: new Array(NC).fill(0), path: new Array(NC).fill(0) }, builds: [{ type: 'house', x: 64, y: AH, rot: 2 }], gridV: 3,
      fields: [], nextField: 1, crew: [newHand(0, 'You')], nextCrew: 1, tools
    };
  }
  function newField(x, y, w, h) {
    return {
      id: S.nextField++, x, y, w, h, crop: null, age: 0, health: 100, moisture: 60, irrigation: false, pest: null, ready: false,
      harvests: 0, over: 0, stock: 0, since: 0, thirsty: false, frac: 0,
      ph: +(soilAt(y * GW + x).ph + rand(-0.15, 0.15) + (traitOfLot(lotAt(x, y)) === 'sweet' ? 0.6 : 0)).toFixed(2), tested: false, limed: 0, care: 1, done: {}, told: {}, prev: null, repeat: 0,
      has: new Array(w * h).fill(0), jobs: [], auto: { water: true, harvest: true, fert: true, spray: true, replant: true }, alt: null
    };
  }
  function widen(s) {            // a farm saved on the old 64×40 map moves onto the wide one, 40 squares to the east
    const o = s.land, n = { own: new Array(NPAR).fill(false), grass: new Array(NC).fill(1), till: new Array(NC).fill(0), path: new Array(NC).fill(0) };
    for (let y = 0; y < 40; y++) for (let x = 0; x < 64; x++) { const a = y * 64 + x, b = y * GW + x + 40; n.grass[b] = o.grass[a]; n.till[b] = o.till[a]; n.path[b] = o.path ? o.path[a] : 0; }
    s.areas = {};
    for (let q = 0; q < 160; q++) if (o.own[q]) { const np = Math.floor(q / 16) * PCOLS + q % 16 + 10; n.own[np] = true; s.areas[areaOfParcel(np + PCOLS * AH / PW).id] = { open: true, inc: 0, last: 0, sold: {}, goals: {} }; }
    s.land = n; for (const f of s.fields) f.x += 40; for (const b of s.builds || []) b.x += 40; for (const m of s.crew) delete m.zone;
  }
  function north(s) {            // a farm saved before the land north of the road existed: everything moves 32 squares down the grid
    const o = s.land, n = { own: new Array(NPAR).fill(false), grass: new Array(NC).fill(1), till: new Array(NC).fill(0), path: new Array(NC).fill(0) }, rows = AH * 2;
    for (let i = 0; i < GW * rows; i++) { n.grass[i + AH * GW] = o.grass[i] === undefined ? 1 : o.grass[i]; n.till[i + AH * GW] = o.till[i] || 0; n.path[i + AH * GW] = o.path ? o.path[i] || 0 : 0; }
    for (let q = 0; q < PCOLS * rows / PW; q++) if (o.own[q]) n.own[q + PCOLS * AH / PW] = true;
    s.land = n; for (const f of s.fields) f.y += AH; for (const b of s.builds || []) b.y += AH; for (const b of s.stash || []) b.y += AH; for (const m of s.crew) delete m.zone;
    s.gridV = 3;
  }
  function readSave() {
    try {
      let raw = localStorage.getItem(SAVE_KEY), old = false;
      if (!raw) { raw = localStorage.getItem(OLD_KEY); old = true; }
      const s = JSON.parse(raw);
      if (old && s && s.land && Array.isArray(s.fields) && Array.isArray(s.crew)) widen(s);
      if (s && s.land && Array.isArray(s.fields) && Array.isArray(s.crew) && !s.gridV) north(s);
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
  const soilAt = i => areaAt(i).soil || R().soil;
  const soilOf = f => areaOf(f).soil || R().soil;
  const landPrice = p => Math.round(R().land * 0.25 * areaOfParcel(p).land / 100) * 100;      // rural farmland, well away from town
  const lotPrice = l => lotParcels(l).reduce((a, q) => a + (S.land.own[q] ? 0 : landPrice(q)), 0) * (traitOfLot(l) === 'stony' ? 0.5 : 1);
  const landValue = () => S.land.own.reduce((a, o, p) => a + (o ? landPrice(p) : 0), 0);
  const cropList = ids => ids.map(id => C[id].name).join(', ');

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
  // Improvements a real smallholding adopts as it grows. One is worked on at a time; each takes money and weeks.
  const TECH = {
    ipm: ['Integrated pest management', 4000, 30, 1, 'Pests and diseases strike 25% less often.', 'Scout the crop every week, trap and count before spraying, and spray only past a threshold. The agriculture office runs the training.'],
    mulch: ['Plastic mulch', 5000, 20, 2, 'Pests 15% rarer, and crop soil dries out 30% more slowly.', 'Silver-black plastic (sungkupan plastik) over raised beds keeps weeds down, holds water and confuses insects. Standard for chilli and melons.'],
    variety: ['Certified seed and better stock', 6000, 30, 3, 'Everything yields 8% more.', 'Buy certified seed, tissue-cultured plantlets and stock from registered sources instead of saving your own. Cheap seed is the dearest input.'],
    compost: ['Compost yard', 7000, 40, 3, 'Fertiliser, lime and sprays cost 12% less.', 'Crop waste, husks and manure composted on the farm replace part of the bought fertiliser and build the soil.'],
    fertigation: ['Drip fertigation', 15000, 45, 4, 'Irrigated fields yield 7% more.', 'Fertiliser dissolved in the irrigation water and dripped to each plant. It is how most Malaysian chilli and melon is now grown.'],
    cold: ['Cold room', 20000, 45, 5, 'Local-market crops sell for 6% more.', 'Chilled storage lets you hold produce for a few days and sell when the price is right instead of the day it is picked.']
  };
  const has = id => S.tech[id] === true;
  const rotates = id => C[id].model === 'flush' && C[id].days < 200 && id !== 'padi' && !C[id].animal;     // crops that suffer when grown twice running
  const pestX = f => (traitOf(f) === 'clean' ? 0.7 : 1) * (has('ipm') ? 0.75 : 1) * (has('mulch') ? 0.85 : 1) * (pk('soil', 'organic') ? 0.75 : 1) * (pk('focus', 'mixed') ? 0.8 : 1) * (1 + (f.repeat || 0));
  const inputX = () => (has('compost') ? 0.88 : 1) * (S.upg.store ? 0.85 : 1) * (pk('soil', 'chem') ? 0.8 : pk('soil', 'organic') ? 1.1 : 1) * (pk('market', 'coop') ? 0.9 : 1);
  const courseCost = () => COURSE * (pk('crew', 'people') ? 0.5 : 1);
  const toolPrice = id => F.TOOLS[id].price * (pk('crew', 'machines') ? 0.8 : 1);
  const sellX = () => 1 + (has('cold') ? 0.06 : 0) + (S.upg.packing ? 0.08 : 0) + (S.stage >= 4 ? 0.1 : 0) + (pk('market', 'stall') ? 0.12 : pk('market', 'whole') ? -0.04 : pk('market', 'coop') ? 0.04 : 0);
  const FESTS = [
    { id: 'cny', name: 'Chinese New Year', from: 33, to: 48, x: { kangkung: 1.12, corn: 1.12, chili: 1.15, pineapple: 1.25, banana: 1.12, papaya: 1.12, watermelon: 1.12, coconut: 1.1, chicken: 1.15 }, say: 'Fruit, vegetables and chicken sell for more for two weeks. Pineapple most of all: it is a lucky fruit.' },
    { id: 'raya', name: 'Ramadan and Hari Raya', from: 49, to: 80, x: { chicken: 1.2, watermelon: 1.2, coconut: 1.25, banana: 1.1, chili: 1.15, corn: 1.1 }, say: 'A month of bazaars and open houses: chicken, coconut for santan, watermelon and chilli all sell for more.' },
    { id: 'korban', name: 'Hari Raya Aidiladha', from: 132, to: 147, x: { goat: 1.35, cattle: 1.3 }, say: 'Korban season: goats and cattle sell for about a third more. Farmers time their animals for these two weeks.' }
  ];
  const doy = () => { const d = dateOf(S.day); return Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 864e5); };
  const festNow = () => { const n = doy(); return FESTS.find(f => n >= f.from && n <= f.to); };
  const festX = id => { const f = festNow(); return f && f.x[id] || 1; };
  const price = id => C[id].price * S.mult[id] * (C[id].market === 'local' ? sellX() : 1) * festX(id);
  const wageOf = m => m.id ? wage() + 40 * (Object.values(m.xp).reduce((a, x) => a + lvl(x), 0) - 5) : 0;       // skilled hands cost more
  const payroll = () => S.crew.reduce((a, m) => a + wageOf(m), 0);
  const crewCap = () => 4 + 9 * Math.max(S.upg.quarters ? 1 : 0, S.builds.filter(b => b.type === 'quarters').length);
  // Standing: an endless ladder climbed by everything the business has ever earned.
  const rankAt = i => [5e3, 1e4, 2.5e4][i % 3] * Math.pow(10, Math.floor(i / 3));
  const RANKS = ['Beginner', 'Backyard grower', 'Market gardener', 'Smallholder', 'Established grower', 'Commercial grower', 'Tauke kebun', 'Estate owner', 'Agri-business', 'Plantation group'];
  const rankName = i => i < RANKS.length ? RANKS[i] : 'Tycoon ' + (i - RANKS.length + 2);
  const loanCap = () => Math.max(S.stage >= 3 ? 60000 : S.stage >= 1 ? 20000 : 10000, S.rank ? Math.round(rankAt(S.rank - 1) * 0.25 / 5000) * 5000 : 0);
  const plantCost = (id, f) => C[id].cost * area(f) * (S.upg.nursery ? 0.8 : 1);
  const bonus = (id, f) => { const A = f ? areaOf(f) : AREAS[HOME_I]; return (R().bonus[id] || 1) * (A.bonus[id] || 1) * (S.learned[A.id] ? 1.05 : 1) * (has('variety') ? 1.08 : 1) * (f && f.irrigation && has('fertigation') ? 1.07 : 1) * (f ? ({ fertile: 1.1, stony: 0.9 })[traitOf(f)] || 1 : 1); };
  const ownedCount = () => S.land.own.filter(Boolean).length;
  const toolValue = () => Object.keys(S.tools).reduce((a, id) => a + S.tools[id] * F.TOOLS[id].price * 0.5, 0);
  const netWorth = () => S.money - S.loan + landValue() + toolValue();
  const fieldById = id => S.fields.find(f => f.id === id);

  function log(msg, cls = '') {
    logLines.unshift(`<div class="${cls}">${dateStr()} — ${msg}</div>`);
    logLines.length = Math.min(logLines.length, 6);
    $('log').innerHTML = logLines.join('');
    $('log').classList.add('fresh'); clearTimeout(log.t); log.t = setTimeout(() => $('log').classList.remove('fresh'), 6000);
  }
  // a number that floats up from a place in the world (or from the cash counter) and fades
  function popAt(sx, sy, text, cls) {
    const el = document.createElement('div'); el.className = 'pop ' + (cls || ''); el.textContent = text;
    el.style.left = sx + 'px'; el.style.top = sy + 'px'; $('pops').appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }
  function popWorld(x, y, z, text, cls) { tmp.set(x, y, z).project(cam); popAt((tmp.x + 1) / 2 * innerWidth, (1 - tmp.y) / 2 * innerHeight, text, cls); }
  const popField = (f, text, cls) => popWorld(f.x + f.w / 2 - OX, 1.2, f.y + f.h / 2 - OZ, text, cls);
  let shownMoney = null, moneyFlash = 0;
  let toastAt = 0;
  function toast(html) { const t = $('toast'); t.innerHTML = html; t.hidden = false; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); toastAt = performance.now(); }
  function alertEvent(msg) { log(msg, 'warn'); beep([220, 165], 0.09); if (S.autoPause && S.speed >= 2) setSpeed(0); }
  function setSpeed(n) {
    if (S.over) n = 0; S.speed = n; [...$('speeds').children].forEach((b, i) => b.classList.toggle('on', i === n));
    const b1 = $('speeds').children[1]; if (b1) { b1.textContent = innerWidth <= 700 ? SPEED_LABEL[Math.max(1, n)] : SPEED_LABEL[1]; b1.classList.toggle('on', n > 0 && innerWidth <= 700 || n === 1); }
  }
  function book(type, key, amt) {
    const y = yearNo(), L = S.ledger[y] || (S.ledger[y] = { inc: {}, exp: {} });
    L[type][key] = (L[type][key] || 0) + amt;
    if (type === 'inc' && key !== 'Grants') S.stats.earned += amt;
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
  const HAND = 1.5;      // hand work is slow: one person keeps about five small fields going, so a crew is what lets a farm grow
  const hcOf = j => (j.hc || F.WORK[j.type]) * HAND * (j.type === 'harvest' && pk('market', 'stall') ? 1.25 : 1);                                  // hours per square by hand
  const jname = j => j.label || (j.crop && C[j.crop].animal ? 'Fence and stock with' : JOBNAME[j.type]) + (j.crop ? ' ' + C[j.crop].name : '');
  const haOf = f => f.w * f.h * CELL_HA * (f.crop ? f.frac || 1 : 1);        // real hectares (planted part once there is a crop)
  const kg = v => v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + ' t' : v >= 10 ? Math.round(v) + ' kg' : v >= 1 ? v.toFixed(1) + ' kg' : Math.round(v * 1000) + ' g';
  const stepOf = (f, id) => f.crop ? C[f.crop].guide.steps.find(s => s.id === id) : null;
  const stepCost = (f, s) => (s.mat ? s.rate * F.MAT[s.mat].price * inputX() * (traitOf(f) === 'deep' ? 0.75 : 1) : s.cost || 0) * haOf(f);
  const limeCost = f => F.LIME.rate * 1000 * F.MAT.gml.price * haOf(f) * (S.upg.store ? 0.85 : 1) * (pk('market', 'coop') ? 0.9 : 1);
  // days since the next round of a step fell due (negative: not yet); null once it is finished for good
  function stepDue(f, s) {
    const n = f.done[s.id] || 0;
    if (n && !s.every) return null;
    const due = s.at + n * (s.every || 0);
    return s.until && due > s.until ? null : f.age - due;
  }
  const phFactor = (f, c) => { const [lo, hi] = c.guide.ph, off = f.ph < lo ? lo - f.ph : f.ph > hi ? f.ph - hi : 0; return Math.max(0.5, 1 - 0.22 * off); };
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
    u.home = g.position.clone(); u.hoff = [g.position.x - HOME.x, g.position.z - HOME.z]; u.task = null; u.anim = 'idle'; u.gear = null; u.ph = rand(0, 6);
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
  const supplyPoint = (type, f) => { const b = nearestBuilt(type, f.x + f.w / 2 - OX, f.y + f.h / 2 - OZ); return b ? doorOf(b) : [HOME.x + 1.5, HOME.z + 3.6]; };
  const homeOf = (m, u, fig) => { const q = m.id && nearestBuilt('quarters', fig.position.x, fig.position.z); return q ? doorOf(q) : u.hoff ? [HOME.x + u.hoff[0], HOME.z + u.hoff[1]] : [u.home.x, u.home.z]; };
  const inZone = (m, f) => !m.zone || !m.zone.length || m.zone.includes(parcelOf((f.y + (f.h >> 1)) * GW + f.x + (f.w >> 1)));
  // Wheels cannot push through tall grass. A tractor or power tiller reaches a field only over paths,
  // cleared ground or the open land outside your boundary, starting from the house.
  const WHEELS = { tractor: 1, tiller: 1 };
  let trackMap = null, trackAt = -1;
  function wheelOk(f) {
    const stamp = S.day * 24 + Math.floor(S.hour);
    if (!trackMap || trackAt !== stamp) {
      trackAt = stamp; trackMap = new Uint8Array(NC);
      const L = S.land, open = i => !blockedAt[i] && (isPub(i) || L.path[i] || !L.own[parcelOf(i)] || L.grass[i] <= 0.5), q = [];
      for (let x = 0; x < GW; x++) { const i0 = (AH - 1) * GW + x; trackMap[i0] = 1; q.push(i0); }      // machines come in off the public road
      while (q.length) {
        const i = q.pop(), x = i % GW;
        for (const j of [x > 0 ? i - 1 : -1, x < GW - 1 ? i + 1 : -1, i - GW, i + GW]) if (j >= 0 && j < NC && !trackMap[j] && open(j)) { trackMap[j] = 1; q.push(j); }
      }
    }
    for (let y = Math.max(0, f.y - 1); y <= Math.min(GH - 1, f.y + f.h); y++) for (let x = Math.max(0, f.x - 1); x <= Math.min(GW - 1, f.x + f.w); x++) if (trackMap[y * GW + x]) return true;
    return false;
  }
  const hasWheels = () => S.tools.tractor + S.tools.tiller > 0;
  function work(m, u, k, t, used) {
    const type = k.j.type, key = m.id + type;
    if (!(key in used)) {
      used[key] = null;
      for (const tl of JOBTOOL[type] || []) if ((used[tl] || 0) < S.tools[tl] && !(WHEELS[tl] && !wheelOk(k.f))) { used[tl] = (used[tl] || 0) + 1; used[key] = tl; break; }
    }
    u.gear = used[key];
    const sk = SKILL_OF[type], was = lvl(m.xp[sk]);
    const hc = hcOf(k.j) * (traitOf(k.f) === 'flat' ? 0.8 : 1) / (u.gear ? F.TOOLS[u.gear].x[type] * (pk('crew', 'machines') ? 1.25 : 1) : 1) / ((1 + 0.15 * (was - 1)) * (m.energy < 25 ? 0.6 : 1)), need = (1 - k.j.prog[k.k]) * hc, use = Math.min(t, need), i = cellOf(k.f, k.k);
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
      const hm = homeOf(m, u, fig);
      if (!working) { dropTask(u); u.gear = null; u.anim = walkTo(fig, hm[0], hm[1], t) > 0 ? 'idle' : 'walk'; continue; }
      u.anim = 'idle';
      while (t > 1e-5 && guard++ < 24) {
        let k = u.task;
        if (k && (k.f.jobs[0] !== k.j || k.j.prog[k.k] >= 1 || !S.fields.includes(k.f) || (m.pin && m.pin !== k.f.id) || !inZone(m, k.f))) { dropTask(u); k = null; }
        if (!k) k = u.task = findTask(m, fig);
        if (!k) { u.gear = null; u.anim = walkTo(fig, hm[0], hm[1], t) > 0 ? 'idle' : 'walk'; break; }
        const sup = SUPPLY[k.j.type];
        if (sup && u.loaded !== k.j) {
          const sp = supplyPoint(sup, k.f); t = walkTo(fig, sp[0], sp[1], t);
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
    return c.yield * size * bonus(p.crop, p) * (p.health / 100) * p.care * phFactor(p, c) * (pk('focus', 'veg') ? 1.12 : 1) * (1 - 0.1 * Math.min(3, p.repeat || 0));
  }
  function harvest(p) {
    const c = C[p.crop], id = p.crop, qty = Math.round(estQty(p)), full = qty * price(id) * (traitOf(p) === 'road' ? 1.08 : 1);
    // if a processor that takes this crop has room, the produce goes there instead of to the buyer
    let pb = null, sent = 0;
    for (const b of S.builds) if (PROC[b.type] && PROC[b.type].makes[id] && stockOf(b) < PROC[b.type].cap * 30 && (!pb || PROC[b.type].x > PROC[pb.type].x || (PROC[b.type].x === PROC[pb.type].x && stockOf(b) < stockOf(pb)))) pb = b;
    if (pb) { sent = Math.min(full, Math.max(0, PROC[pb.type].cap * 30 - stockOf(pb))); if (sent > 0) { pb.stock = pb.stock || {}; pb.stock[id] = (pb.stock[id] || 0) + sent; } }
    const income = full - sent, made = pb && sent > 0 ? PROC[pb.type].makes[id] : '';
    S.money += income; if (income > 0) book('inc', c.name, income);
    { const a = AS(areaOf(p).id); a.inc += full; a.sold[p.crop] = (a.sold[p.crop] || 0) + 1; }
    S.stats.sales++; if (p.care >= 0.9) S.stats.clean++; if (c.model === 'continuous') S.stats.treeSales++; if (id === 'durian') S.stats.durian++;
    if (c.market === 'local') S.mult[id] = Math.max(c.lo || 0.5, S.mult[id] * Math.pow(0.985, area(p) * p.frac * (pk('market', 'whole') ? 0 : pk('focus', 'mixed') ? 0.5 : 1)));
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
        else tail = next ? ' Not enough cash to replant.' : (c.animal ? ' The paddock is empty — restock it.' : ' The field is empty — pick the next crop.');
      }
    }
    log(made ? `${fname(p)}: ${qty.toLocaleString()} ${c.unit} of ${c.name} — ${rm(sent)} worth sent to the ${UPG[pb.type][0].toLowerCase()} for ${made}${income > 0 ? `, the other ${rm(income)} sold raw` : ''}.${tail}` : `${fname(p)}: sold ${qty.toLocaleString()} ${c.unit} of ${c.name} for ${rm(income)}.${tail}`, 'gain');
    beep([784, 988, 1175, 1568, 2093], 0.06, 0.05);
    popField(p, made ? '→ ' + UPG[pb.type][0] : '+' + rm(income), 'gain big');
    toast(made ? `<b>Harvested</b> ${qty.toLocaleString()} ${c.unit} of ${c.name}<small>Sent to the ${UPG[pb.type][0].toLowerCase()} for ${made}: about <b>${rm(sent * PROC[pb.type].x)}</b> once it is sold.</small>` : `<b>Sold</b> ${qty.toLocaleString()} ${c.unit} of ${c.name} <span class="plus">+${rm(income)}</span><small>${tail.trim() || 'The buyer collected it at the farm gate.'}</small>`);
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
    p.moisture += S.raining ? 32 : -10 * (areaOf(p).dry || 1) * (has('mulch') && p.crop && !C[p.crop].animal ? 0.7 : 1);
    if (p.irrigation || (R().canal && p.crop === 'padi')) p.moisture = Math.max(p.moisture, 80);
    p.moisture = clamp(p.moisture, traitOf(p) === 'spring' ? 65 : 0, 100);
    if (p.limed > 0) { const d = Math.min(p.limed, F.LIME.rise / F.LIME.wait); p.ph = Math.min(7.5, p.ph + d); p.limed -= d; }
    if (!p.crop) return;
    const c = C[p.crop], flush = c.model === 'flush';
    p.age++;
    p.care = Math.min(1, p.care + 0.002 * (pk('soil', 'organic') ? 2 : 1));
    p.ph = Math.max(soilOf(p).ph, p.ph - 0.0004 * (pk('soil', 'chem') ? 4 : pk('soil', 'organic') ? 0 : 1));      // fertiliser and rain slowly turn the soil acid again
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
      daily *= bonus(p.crop, p) * p.care * phFactor(p, c) * p.health / 100 * (pk('focus', 'trees') ? 1.12 : 1);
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
      if (!L.own[parcelOf(i)] || L.grass[i] >= 1 || L.path[i] || blockedAt[i] || isPub(i)) continue;
      const f = fieldAt[i];
      if (f && (f.crop || f.jobs.length)) continue;
      L.grass[i] = Math.min(1, L.grass[i] + (f ? 0.008 : 0.012));
      if (L.grass[i] > 0.5) L.till[i] = 0;
      dirty.add(i);
    }
    for (const f of S.fields) for (let k = 0; k < f.w * f.h; k++) dirty.add(cellOf(f, k));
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
    for (const a of AREAS) { const st = AS(a.id); st.last = st.inc; st.inc = 0; }
    S.elnino = Math.random() < 0.2;
    if (S.elnino) alertEvent('El Niño forecast: expect a hot, dry spell from February to August.');
  }
  function tick() {
    S.day++;
    const d = dateOf(S.day), month = d.getMonth();
    { const n = doy(), f = FESTS.find(x => x.from === n); if (f) { toast(`<b>${f.name}</b><small>${f.say}</small>`); log(`${f.name}: ${f.say}`, 'gain'); beep([523, 659, 784], 0.07); } }
    if (month === 0 && d.getDate() === 1) newYear();
    if (d.getTime() === WAGE_RISE.getTime()) alertEvent(`The national minimum wage rises to ${rm(E.wage2027)} a month.`);
    S.raining = Math.random() < R().rain[month] * (S.elnino && month >= 1 && month <= 7 ? 0.6 : 1);
    S.rainStreak = S.raining ? S.rainStreak + 1 : 0;
    const flood = S.rainStreak === 5 && R().flood.includes(month);
    if (flood) alertEvent('Banjir kilat! Days of rain have flooded the fields — dry-land crops are damaged.');
    for (const id in C) {
      const c = C[id], sw = c.swing || 0.02;
      if (c.market === 'world') S.mult[id] = clamp(S.mult[id] + rand(-0.015, 0.015), 0.7, 1.4);
      else if (c.market === 'local') S.mult[id] = clamp(S.mult[id] + (1 - S.mult[id]) * 0.04 + rand(-sw, sw), c.lo || 0.5, c.hi || 1.4);
    }
    for (const m of S.crew) m.energy = 100;          // a night's sleep
    for (const f of S.fields) tickField(f, month, flood);
    if (S.research && --S.research.left <= 0) {
      const id = S.research.id; S.tech[id] = true; S.research = null;
      toast(`<b>${TECH[id][0]} is in use</b><small>${TECH[id][4]}</small>`); log(`Research finished: ${TECH[id][0].toLowerCase()}. ${TECH[id][4]}`, 'gain'); beep([523, 659, 784, 1047], 0.09);
    }
    for (const b of S.builds) {
      const P = PROC[b.type]; if (!P || !b.stock) continue;
      let left = P.cap * (roadside(b) ? 1 : 0.5), got = 0, what = '';      // no road, no lorry: half the throughput
      for (const id of Object.keys(b.stock)) {
        const take = Math.min(left, b.stock[id]); if (take <= 0) continue;
        b.stock[id] -= take; left -= take; got += take * P.x; what = P.makes[id]; book('inc', P.makes[id][0].toUpperCase() + P.makes[id].slice(1), take * P.x);
        if (b.stock[id] < 0.5) { delete b.stock[id]; if (b.type !== 'stall') log(`${UPG[b.type][0]}: the batch of ${P.makes[id]} is finished and sold.`, 'gain'); }
      }
      if (got > 0) { S.money += got; const d = dimOf(b); popWorld(b.x + d.w / 2 - OX, 2.6, b.y + d.h / 2 - OZ, `+${rm(got)} ${what}`, 'gain'); }
    }
    regrow();
    if (d.getDate() === 1) monthEnd();
    // one-time pointers, each shown the first time it becomes useful
    const tip = (id, ok, html) => { if (ok && !S.tips[id]) { S.tips[id] = 1; toast(html); beep([523, 659], 0.07); } };
    tip('lot', S.stats.sales > 0 && buyLots.some(l => S.rank >= (areaAt((Math.floor(l / LCOLS) * LW) * GW + (l % LCOLS) * LW).need || 0) && S.money >= lotPrice(l) + 3000), '<b>You can afford more land</b><small>Click a lightly misted lot beside your own to see what it offers, then buy it.</small>');
    tip('build', S.stats.sales >= 2 && S.money >= 4000 && S.builds.length < 2, '<b>Time to build</b><small>Press Build: lay a road from the public road to your fields, then add a store or a stall beside it. R turns a building.</small>');
    tip('crew', S.crew.length > 1, '<b>Your first worker</b><small>Drag a worker to drop them on a field, or click one to paint the area they look after.</small>');
    tip('stock', AS('graze').open && !S.fields.some(f => f.crop && C[f.crop].animal), '<b>Grazing land</b><small>Mark a field on it and choose livestock. Start with a batch of kampung chickens.</small>');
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
        ['Own 8 ha of land', () => ownedCount() >= 80, 'Click the misty land beside yours to buy it, one 0.4 ha lot at a time.'],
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
  // Each new kind of land comes with a short guide and three things to try on it. The guide is shown
  // once per kind of land; finishing the three means you know that land, and it yields 5% more for good.
  const AREA_TASKS = [
    ['Mark out a field on this land', a => S.fields.some(f => areaOf(f) === a), 'Drag out a field inside the new land.'],
    ['Test its soil', a => S.fields.some(f => areaOf(f) === a && f.tested), 'Click the field and press “Test the soil”. Compare the pH with what you expected.'],
    ['Sell a harvest of a crop that suits it', a => a.best.some(id => AS(a.id).sold[id]), '']];
  const areaNeeds = a => a.id !== 'home' && !a.closed && AS(a.id).open && !S.learned[a.id];
  function areaGuideHTML(a) {
    const good = Object.keys(a.bonus).filter(id => a.bonus[id] > 1), poor = Object.keys(a.bonus).filter(id => a.bonus[id] < 1);
    return `<div class="wintop"><h2>${a.name} <span class="sub">${a.en}</span></h2><button data-m="close">Close</button></div><p>${a.what}</p>
      <div class="meters three"><div><span>Soil <b>${a.soil.name}</b></span><div class="sub">around pH ${a.soil.ph} before liming</div></div><div><span>Dries out <b>${a.dry > 1.1 ? 'fast' : a.dry < 0.9 ? 'slowly' : 'normally'}</b></span><div class="sub">${a.dry > 1.1 ? 'irrigate, or water often' : 'holds its water'}</div></div><div><span>Land <b>${rm(landPrice(a.gate[1] * PCOLS + a.gate[0]))}</b></span><div class="sub">for each 0.1 ha</div></div></div>
      <h3>${a.animals ? 'What you can keep here' : 'What grows here'}</h3><p><span class="tag good">Does well</span> ${cropList(good)}</p>${poor.length ? `<p><span class="tag bad">Struggles</span> ${cropList(poor)}</p>` : ''}
      <h3>How growers start on land like this</h3><ul>${a.how.map(t => `<li>${t}</li>`).join('')}</ul>
      <p class="sub">${S.learned[a.id] ? 'You know this land: everything grown on it yields 5% more.' : 'Three things to try are on your list, top left. Finish them and everything grown on this land yields 5% more for good.'} These notes are general guidance; real land needs its own soil test and a visit to the district agriculture office.</p>`;
  }
  function checkAreas() {
    for (const a of AREAS) {
      if (!areaNeeds(a)) continue;
      const st = AS(a.id); let all = true;
      AREA_TASKS.forEach((t, i) => { if (!st.goals[i] && t[1](a)) { st.goals[i] = true; log(`Done on ${a.name}: ${t[0].toLowerCase()}.`, 'gain'); beep([523, 659, 784], 0.07); } if (!st.goals[i]) all = false; });
      if (all) { S.learned[a.id] = true; toast(`<b>You know ${a.name}</b><small>Everything grown on it now yields 5% more.</small>`); log(`You have learned how ${a.name} (${a.en}) behaves. Yields there are up 5%.`, 'gain'); beep([523, 659, 784, 1047], 0.09); }
    }
  }
  function areaQuest() {
    const a = AREAS.find(areaNeeds); if (!a) return '';
    const st = AS(a.id), open = AREA_TASKS.findIndex((t, i) => !st.goals[i]);
    return `<div class="lab newland">New land: ${a.name}</div>` + AREA_TASKS.map((t, i) => `<div class="q${st.goals[i] ? ' done' : i === open ? ' cur' : ''}"><i></i><span>${i === 2 ? 'Sell a harvest of ' + cropList(a.best).replace(/, ([^,]*)$/, ' or $1') + ' from it' : t[0]}</span></div>`).join('') + `<button class="chip" data-act="areaguide" data-arg="${a.id}">Read the guide to this land</button>`;
  }
  const kindsOwned = () => AREAS.filter(a => a.id !== 'home' && AS(a.id).open).length;
  const ESTATE = [
    ['Hold three other kinds of land', () => kindsOwned() >= 3],
    ['Know five kinds of land', () => Object.keys(S.learned).length >= 5],
    ['Run a processing building', () => S.builds.some(b => PROC[b.type] && b.type !== 'stall')],
    ['Keep chickens, goats and cattle at once', () => ['chicken', 'goat', 'cattle'].every(c => S.fields.some(f => f.crop === c))],
    ['Put every research project into use', () => Object.keys(TECH).every(has)],
    ['House a crew of 20', () => S.crew.length >= 20],
    ['Own 20 hectares', () => ownedCount() >= 200],
    ['Earn RM1,000,000 in all', () => S.stats.earned >= 1e6],
    ['Earn RM10,000,000 in all', () => S.stats.earned >= 1e7]
  ];
  function checkEstate() {
    ESTATE.forEach((g, i) => { if (!S.goals['e:' + i] && g[1]()) { S.goals['e:' + i] = true; if (started) { toast(`<b>Estate goal reached</b><small>${g[0]}.</small>`); log(`Estate goal reached: ${g[0].toLowerCase()}.`, 'gain'); beep([523, 659, 784, 1047], 0.09); } } });
  }
  const estateHTML = n => { const open = ESTATE.map((g, i) => [g, i]).filter(([g, i]) => !S.goals['e:' + i]); return open.length ? open.slice(0, n).map(([g]) => `<div class="q cur"><i></i><span>${g[0]}</span></div>`).join('') + `<div class="hint">${ESTATE.length - open.length} of ${ESTATE.length} estate goals reached.</div>` : '<div class="hint">Every estate goal reached. The standing ladder goes on for ever.</div>'; };
  function checkGoals() {
    checkEstate();
    checkAreas();
    while (S.stats.earned >= rankAt(S.rank)) {
      S.rank++;
      if (started) { toast(`<b>${rankName(S.rank)}</b><small>The business has earned ${rm(rankAt(S.rank - 1))} in all. The bank will now lend up to ${rm(loanCap())}.</small>`); log(`New standing: ${rankName(S.rank)}.`, 'gain'); beep([523, 659, 784, 1047], 0.09); }
    }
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
        showModal(`<h1>TAUKE KEBUN</h1><p>Your farm in ${R().name} is worth over a million ringgit after ${yearNo()} years. Tahniah!</p><p>This is not the end: there is more land to open up around you, each kind with its own lessons.</p><button data-m="close">Keep farming</button>`);
      } else {
        alertEvent(`Stage complete — ${J.name}. ${J.reward}`); beep([523, 659, 784, 1047], 0.09);
        const ch = CHOICE_AFTER[S.stage - 1];
        if (ch && !S.pick[ch]) { S.choose = ch; setSpeed(0); showModal(choiceHTML()); return; }
      }
    }
  }
  function bankrupt() {
    S.over = true; setSpeed(0);
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(OLD_KEY); } catch (e) { /* storage unavailable */ }
    showModal(`<h1>BANKRUPT</h1><p>The cash ran out and the bank will not lend any more. After ${yearNo()} years the farm in ${R().name} has to be sold.</p><p>Farming a small holding is hard: start with a small field you can manage by hand, and do not hire before the harvests can pay the wages.</p><button data-m="menu">Back to menu</button>`);
  }

  // ───────────────────────── player actions ─────────────────────────
  const selField = () => sel && sel.t === 'field' ? fieldById(sel.id) : null;
  function rectOk(r) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      const i = y * GW + x;
      if (!S.land.own[parcelOf(i)]) return 'land'; if (fieldAt[i]) return 'field'; if (blockedAt[i] || S.land.path[i] || isPub(i)) return 'built';
    }
    return '';
  }
  let tool = null, buildOpen = false, zoneMode = null, barSig = '';
  const canBuild = i => S.land.own[parcelOf(i)] && !fieldAt[i] && !blockedAt[i] && !S.land.path[i] && !isPub(i);
  // A road may also cross land you do not own, inside any area you have opened: a right of way costs more.
  const canPath = i => !isPub(i) && !fieldAt[i] && !blockedAt[i] && !S.land.path[i] && (S.land.own[parcelOf(i)] || AS(areaAt(i).id).open);
  const pathCost = i => S.land.own[parcelOf(i)] ? PATH_COST : PATH_COST * 3;
  const doorMark = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: 0xffe030 })); doorMark.scale.set(0.55, 0.14, 0.55); doorMark.visible = false; scene.add(doorMark);
  function setTool(t) {
    doorMark.visible = false;
    if (moving && t !== moving.type) { if (movingStash) S.stash.push(moving); else S.builds.push(moving); moving = null; movingStash = false; syncBuilds(); allDirty = true; }      // cancelled: back where it came from
    tool = t; if (t) { buildOpen = true; zoneMode = null; sel = null; $('panel').classList.add('min'); }
    document.body.classList.toggle('building', !!t); toolBox.visible = false; refresh();
  }
  function footprint(c) {                                    // the squares a building would cover, and whether it fits
    const d = dimR(tool, toolRot); let ok = c.x + d.w <= GW && c.y + d.h <= GH;
    for (let y = c.y; ok && y < c.y + d.h; y++) for (let x = c.x; x < c.x + d.w; x++) if (!canBuild(y * GW + x)) ok = false;
    return { d, ok: ok && (moving || S.money >= UPG[tool][1]) };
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
      if (canPath(i) && S.money >= pathCost(i)) { spend(pathCost(i), 'Buildings'); L.path[i] = 1; L.grass[i] = 0; dirty.add(i); paintPaths(); beep([420], 0.03, 0.02); }
    } else if (tool === 'doze') {
      if (L.path[i]) { L.path[i] = 0; paintPaths(); dirty.add(i); }
      else if (blockedAt[i] && first) {
        const b = blockedAt[i];                              // taken down and kept: it goes into your inventory, contents and all
        S.builds = S.builds.filter(x => x !== b); S.upg[b.type] = S.builds.some(x => x.type === b.type); S.stash.push(b);
        if (b.type === 'house') S.noHouse = true;
        syncBuilds(); allDirty = true; log(`The ${UPG[b.type][0].toLowerCase()} is in your inventory. Put it back from Build → Inventory.`);
        toast(`<b>${UPG[b.type][0]} stored</b><small>It is in your inventory (Build → Inventory). Place it again for free, or sell it there.</small>`);
      }
    } else if (tool === 'move') {                            // pick a building up; the next click puts it down
      if (blockedAt[i] && first) {
        movingStash = false; moving = blockedAt[i]; S.builds = S.builds.filter(x => x !== moving); syncBuilds(); allDirty = true;
        toolRot = moving.rot || 0; setTool(moving.type);
        toast(`<b>Moving the ${UPG[moving.type][0].toLowerCase()}</b><small>Click where it should go. R turns it. Esc puts it back.</small>`);
      }
    } else if (tool && first) {
      const { d, ok } = footprint(c), type = tool;
      if (moving && ok) {
        let rot = toolRot; if (!frontHasPath(type, c.x, c.y, rot) && frontHasPath(type, c.x, c.y, rot + 2 & 3)) rot = rot + 2 & 3;
        const b = moving, wasStash = movingStash; moving = null; movingStash = false; b.x = c.x; b.y = c.y; b.rot = rot; if (type === 'house') { S.builds = S.builds.filter(x => x.type !== 'house'); S.noHouse = false; } S.builds.push(b); S.upg[type] = true;
        for (let y = c.y; y < c.y + d.h; y++) for (let x = c.x; x < c.x + d.w; x++) { L.grass[y * GW + x] = 0; L.till[y * GW + x] = 0; }
        syncBuilds(); allDirty = true; log(`Moved the ${UPG[type][0].toLowerCase()}.`); beep([440, 550]);
        if (!roadside(b)) toast(`<b>${UPG[type][0]} has no road</b><small>Lay a road beside it.</small>`);
        setTool(wasStash ? null : 'move'); return;
      }
      if (!ok) { beep([150], 0.1); toast(S.money < UPG[type][1] ? `<b>Not enough cash</b><small>${UPG[type][0]} costs ${rm(UPG[type][1])}.</small>` : '<b>Does not fit there</b><small>It needs clear land of your own, with no field or path in the way.</small>'); return; }
      let rot = toolRot;                                      // the door turns round to the road if the road is behind it
      if (!frontHasPath(type, c.x, c.y, rot) && frontHasPath(type, c.x, c.y, rot + 2 & 3)) rot = rot + 2 & 3;
      if (type === 'house') { S.builds = S.builds.filter(b => b.type !== 'house'); S.stash = S.stash.filter(b => b.type !== 'house'); S.noHouse = false; }
      const nb = { type, x: c.x, y: c.y, rot };
      spend(UPG[type][1], 'Buildings'); S.builds.push(nb); S.upg[type] = true;
      if (!roadside(nb)) toast(`<b>${UPG[type][0]} has no road</b><small>Lay a road beside it. Without one, workers walk through grass to reach it${PROC[type] ? ' and it handles half as much produce' : ''}.</small>`);
      for (let y = c.y; y < c.y + d.h; y++) for (let x = c.x; x < c.x + d.w; x++) { L.grass[y * GW + x] = 0; L.till[y * GW + x] = 0; }
      syncBuilds(); allDirty = true; popWorld(c.x + d.w / 2 - OX, 1.5, c.y + d.h / 2 - OZ, '−' + rm(UPG[type][1]), 'cost');
      log(`Built: ${UPG[type][0].toLowerCase()}.`, 'gain'); beep([440, 550, 660]); checkGoals(); setTool(null);
    }
  }
  function hoverTool(c) {
    if (!tool || tool === 'path' || tool === 'doze' || tool === 'move' || !inGrid(c)) { toolBox.visible = false; doorMark.visible = false; return; }
    lastHover = c;
    const { d, ok } = footprint(c);
    { const f = FACE[toolRot], out = BDEF[tool].h / 2 + 0.5; doorMark.visible = true; doorMark.position.set(c.x + d.w / 2 - OX + f[0] * out, 0.25, c.y + d.h / 2 - OZ + f[1] * out); }
    toolBox.visible = true; toolBox.position.set(c.x - OX, 0, c.y - OZ); toolBox.scale.set(d.w, 1, d.h); toolBox.material.color.set(ok ? 0x7dff7a : 0xff5040);
  }
  function act(a, arg) {
    if (S.over) return;
    if (a === 'barcat') { barCat = arg; refresh(); return; }
    if (a === 'unstash' && S.stash[+arg]) {
      setTool(null); const it = S.stash.splice(+arg, 1)[0]; moving = it; movingStash = true; toolRot = it.rot || 0; setTool(it.type);
      toast(`<b>Placing the ${UPG[it.type][0].toLowerCase()}</b><small>Click where it should go. R turns it. Esc puts it back in the inventory.</small>`); return;
    }
    if (a === 'sellstash' && S.stash[+arg] && UPG[S.stash[+arg].type][1] > 0) {
      const it = S.stash.splice(+arg, 1)[0], back = UPG[it.type][1] / 2; S.money += back; book('exp', 'Buildings', -back);
      log(`Sold the stored ${UPG[it.type][0].toLowerCase()} for ${rm(back)}.`); beep([550, 440]); refresh(); return;
    }
    if (a === 'nohouse') { S.noHouse = true; syncBuilds(); log('The old house by the road is gone. Build → Farm → Your house puts one on your land.'); refresh(); return; }
    if (a === 'rotate') { toolRot = toolRot + 1 & 3; if (lastHover) hoverTool(lastHover); refresh(); return; }
    if (a === 'buildmode') { buildOpen = !buildOpen; if (!buildOpen) setTool(null); else refresh(); return; }
    if (a === 'place') { setTool(arg === 'done' ? null : arg); if (arg === 'done') { buildOpen = false; refresh(); } return; }
    if (a === 'zone') { zoneMode = zoneMode === +arg ? null : +arg; tool = null; if (zoneMode !== null) toast('<b>Paint a work area</b><small>Tap blocks of your land to add or remove them, then press Done.</small>'); refresh(); return; }
    if (a !== 'remove') confirmRemove = false;
    if (a === 'decide' && S.choose) { showModal(choiceHTML()); return; }
    if (a === 'markmode') { setMark(true); return; }
    if (a === 'cancelrect') { sel = null; refresh(); return; }
    if (a === 'choose') {
      const [k, v] = String(arg).split(':');
      if (S.choose === k && CHOICES[k].opts[v]) { S.pick[k] = v; S.choose = null; log(`Decided: ${CHOICES[k].opts[v][0]}. ${CHOICES[k].opts[v][2]}`, 'gain'); beep([440, 550, 660]); checkGoals(); refresh(); }
      return;
    }
    if (a === 'areaguide') { const A = AREAS.find(x => x.id === arg); if (A && !A.closed) showModal(areaGuideHTML(A)); return; }
    if (a === 'openarea') {
      const A = AREAS.find(x => x.id === arg);
      if (!A || A.closed || AS(A.id).open) return;
      if (S.rank < A.need) { log(`${A.name} opens once your standing is ${rankName(A.need)}.`, 'warn'); return; }
      if (!pay(A.fee, 'open up this land', 'Land')) return;
      AS(A.id).open = true;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) S.land.own[(A.gate[1] + dy) * PCOLS + A.gate[0] + dx] = true;
      sel = null; drawLines(); allDirty = true; areaSig = '';
      log(`Opened up ${A.name} (${A.en}). The first 0.4 ha is yours; buy more beside it.`, 'gain'); beep([523, 659, 784, 1047], 0.09);
      const cx = wx(A.gate[0] * PW + 4), cz = wz(A.gate[1] * PW + 4); view.x = cx; view.z = cz; placeCam();
      if (!S.learned[A.id]) showModal(areaGuideHTML(A));
      checkGoals(); refresh(); save(); return;
    }
    if (a === 'research') {
      const t = TECH[arg];
      if (t && !S.research && !has(arg) && S.rank >= t[3] && pay(t[1], 'start this', 'Research')) { S.research = { id: arg, left: t[2] }; log(`Started on ${t[0].toLowerCase()}: ready in ${t[2]} days.`); beep([440, 550, 660]); }
      refresh(); return;
    }
    const f = selField();
    if (a === 'hire') {
      if (S.crew.length >= crewCap()) log(S.upg.quarters ? 'The quarters are full — build another set.' : 'No room for more workers — build workers\' quarters first.', 'warn');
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
    else if (a === 'buy' && sel && sel.t === 'parcel') {
      const l = lotOfParcel(sel.p), A = areaOfParcel(sel.p);
      if (!lotOwned(l) && lotNext(l) && S.rank >= (A.need || 0) && pay(lotPrice(l), 'buy this lot', 'Land')) {
        for (const q of lotParcels(l)) S.land.own[q] = true;
        const first = !AS(A.id).open; AS(A.id).open = true; areaSig = '';
        sel = null; drawLines(); allDirty = true; beep([440, 550, 660, 880], 0.08);
        log(`Bought a lot: ${TRAITS[traitOfLot(l)][0].toLowerCase()}${A.id === 'home' ? '' : ', ' + A.name}. ${TRAITS[traitOfLot(l)][1]}`, 'gain');
        popWorld((l % LCOLS + 0.5) * LW - OX, 1.5, (Math.floor(l / LCOLS) + 0.5) * LW - OZ, TRAITS[traitOfLot(l)][0], 'gain big');
        if (first && A.id !== 'home' && !S.learned[A.id]) showModal(areaGuideHTML(A));
        checkGoals();
      }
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
    const animal = C[f.crop].animal, herd = [];
    const root = new THREE.Group(), step = STEP[f.crop] || 1, s = 0.25 + 0.75 * stage / 5, off = (step - 1) / 2;
    for (let k = 0; k < f.has.length; k++) {
      const lx = k % f.w, lz = Math.floor(k / f.w);
      if (!f.has[k] || lx % step || lz % step) continue;
      seed = (f.id * 7919 + k * 104729 + 1) >>> 0;
      const pg = new THREE.Group();
      pg.position.set(wx(f.x + lx) + Math.min(off, (f.w - 1 - lx) / 2) + sr(-0.12, 0.12), 0.06, wz(f.y + lz) + Math.min(off, (f.h - 1 - lz) / 2) + sr(-0.12, 0.12));
      pg.rotation.y = sr(0, 6.28); pg.scale.setScalar(s * sr(0.9, 1.1));
      BUILD[f.crop](pg);
      if (animal) {                                           // each animal is its own small mesh, free to wander
        const at = pg.position.clone(), ry = pg.rotation.y; pg.position.set(0, 0, 0); pg.rotation.y = 0;
        const a = bake(pg); a.position.copy(at); a.rotation.y = ry; a.userData.wait = sr(0, 5); a.userData.tx = at.x; a.userData.tz = at.z; herd.push(a);
      } else root.add(pg);
    }
    if (C[f.crop].animal) {                                  // a post-and-rail fence round the paddock
      const x0 = f.x - OX + 0.06, z0 = f.y - OZ + 0.06, x1 = f.x + f.w - OX - 0.06, z1 = f.y + f.h - OZ - 0.06;
      for (let x = 0; x <= f.w; x++) for (const z of [z0, z1]) mk(root, G.box, 0x6a4420, [0.12, 0.7, 0.12], [x0 + (x1 - x0) * x / f.w, 0.35, z]);
      for (let z = 1; z < f.h; z++) for (const x of [x0, x1]) mk(root, G.box, 0x6a4420, [0.12, 0.7, 0.12], [x, 0.35, z0 + (z1 - z0) * z / f.h]);
      for (const y of [0.3, 0.56]) {
        for (const z of [z0, z1]) mk(root, G.box, 0x8a6030, [x1 - x0, 0.07, 0.06], [(x0 + x1) / 2, y, z]);
        for (const x of [x0, x1]) mk(root, G.box, 0x8a6030, [0.06, 0.07, z1 - z0], [x, y, (z0 + z1) / 2]);
      }
    }
    const out = bake(root);
    if (animal) {
      for (const a of herd) out.add(a);
      out.userData.herd = herd; out.userData.pace = { chicken: 0.5, goat: 0.32, cattle: 0.2 }[f.crop] || 0.3;
      out.userData.box = [f.x - OX + 0.55, f.y - OZ + 0.55, f.x + f.w - OX - 0.55, f.y + f.h - OZ - 0.55];
    }
    return out;
  }
  function dropObj(v) { if (v.obj) { scene.remove(v.obj); v.obj.traverse(o => { if (o.geometry) o.geometry.dispose(); }); v.obj = null; } }
  let herdAt = 0;
  function moveHerd(obj, dt) {
    const u = obj.userData, [x0, z0, x1, z1] = u.box;
    for (const a of u.herd) {
      const q = a.userData;
      if (q.wait > 0) { q.wait -= dt; a.rotation.x = q.peck ? Math.max(0, Math.sin(q.wait * 9)) * 0.35 : 0; continue; }
      const dx = q.tx - a.position.x, dz = q.tz - a.position.z, d = Math.hypot(dx, dz), stepLen = u.pace * dt;
      a.rotation.x = 0;
      if (d <= stepLen + 0.02) { q.tx = x0 + Math.random() * Math.max(0.01, x1 - x0); q.tz = z0 + Math.random() * Math.max(0.01, z1 - z0); q.wait = 1 + Math.random() * 6; q.peck = Math.random() < 0.6; continue; }
      a.position.x += dx / d * stepLen; a.position.z += dz / d * stepLen;
      a.position.y = 0.06 + Math.abs(Math.sin(performance.now() / 110 + q.tx)) * 0.03;
      let turn = Math.atan2(dx, dz) - a.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); a.rotation.y += turn * Math.min(1, dt * 6);
    }
  }
  function syncFields(now) {
    const hdt = Math.min(0.1, (now - herdAt) / 1000); herdAt = now;
    for (const [id, v] of FV) if (!S.fields.some(f => f.id === id)) { dropObj(v); scene.remove(v.mark); FV.delete(id); }
    for (const f of S.fields) {
      let v = FV.get(f.id);
      if (!v) {
        v = { obj: null, key: '', at: 0, mark: new THREE.Mesh(G.oct, markMat.ready) };
        v.mark.scale.set(0.35, 0.5, 0.35); v.mark.position.set(f.x + f.w / 2 - OX, 2.6, f.y + f.h / 2 - OZ); scene.add(v.mark); FV.set(f.id, v);
      }
      const c = f.crop && C[f.crop], g = c ? Math.min(1, f.age / c.days) : 0, stage = Math.round(g * 5), n = f.has.reduce((a, b) => a + b, 0);
      const key = c && n ? f.crop + '|' + stage + '|' + n : '';
      if (key !== v.key && now - v.at > 250) { v.at = now; v.key = key; dropObj(v); if (key) { v.obj = buildCrop(f, stage); scene.add(v.obj); } }
      if (v.obj && v.obj.userData.herd && started && S.speed > 0) moveHerd(v.obj, hdt);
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
    syncBuilds(); syncCrew(); indexFields();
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
    let h = `<h2>${fname(f)}</h2><div class="sub">${f.w}×${f.h} squares · ${ha(n)} · ${areaOf(f).id === 'home' ? '' : areaOf(f).name + ' · '}${soilOf(f).name}${f.irrigation ? ' · irrigated' : ''}</div>`;
    if (traitOf(f) !== 'plain') h += `<div class="note good"><b>${TRAITS[traitOf(f)][0]}</b>${TRAITS[traitOf(f)][1]}</div>`;
    if (hasWheels() && !wheelOk(f)) h += '<div class="note bad"><b>No track to this field</b>The tractor and power tiller cannot get through tall grass, so work here is done by hand. Lay a path from the house (Build → Path), or clear the ground in between.</div>';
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
      if (f.ready && !queued('harvest')) todo.push(['harvest', `${c.animal ? 'Round up and sell' : 'Harvest and sell'} <small>about ${rm(estQty(f) * price(f.crop))}</small>`, null, c.guide.how]);
      if (pe && !queued('spray')) todo.push(['spray', `Treat ${pe.name} <small>${rm(F.COST.spray * area(f) * (f.frac || 1))} · ${pe.fix}</small>`]);
      for (const s of dueSteps(f)) todo.push(['step', `${s.name} <small>${stepLine(f, s)}</small>`, s.id, s.why + (s.mat ? ` Rate: ${kg(s.rate)} per hectare${s.per ? ', ' + s.per : ''}.` : '')]);
      if (f.thirsty && !queued('water')) todo.push(['water', 'Water the field']);
    } else if (!queued('plant')) {
      if (!f.tested) todo.push(['test', `Test the soil <small>${rm(F.LIME.test)} · shows the pH, so you know whether to lime</small>`]);
      todo.push(['crops', areaOf(f).animals ? 'Choose livestock <small>Opens the list of animals and the guide to each</small>' : 'Choose a crop to plant <small>Opens the crop list and each grower\'s guide</small>']);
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
    const o = { bo: bonus(id, f), ph: f.tested ? phFactor(f, c) : 1, rot: rotates(id) && f.prev === id ? 1 - 0.1 * Math.min(3, (f.repeat || 0) + 1) : 1 };
    o.thirsty = !piped && (id === 'padi' ? rain < 0.6 : c.water >= 45 && rain < 0.42);
    o.flood = flood && !c.wet && c.model === 'flush';
    o.score = o.bo * o.ph * o.rot * (pk('focus', 'veg') && c.model === 'flush' ? 1.12 : pk('focus', 'trees') && c.model !== 'flush' ? 1.12 : 1);
    return o;
  }
  // crop picker: the plot's own figures first, then every crop ranked by how well it suits this plot
  function cropsHTML(f) {
    const n = f.w * f.h, L = S.land, a = area(f), m0 = dateOf(S.day).getMonth();
    let cl = 0, ti = 0; for (let k = 0; k < n; k++) { const q = cellOf(f, k); cl += 1 - L.grass[q]; ti += Math.min(1, L.till[q]); }
    const prep = ((n - cl) * F.WORK.clear + (n - ti) * F.WORK.till) * HAND, rain3 = (R().rain[m0] + R().rain[(m0 + 1) % 12] + R().rain[(m0 + 2) % 12]) / 3;
    const cell = (label, val, sub) => `<div><span>${label} <b>${val}</b></span>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
    let h = `<div class="wintop"><h2>Choose ${areaOf(f).animals ? 'livestock' : 'a crop'} for ${fname(f)}</h2><button data-m="close">Close</button></div>
      <div class="lab">This plot</div><div class="meters three">
      ${cell('Size', ha(n), `${f.w}×${f.h} squares`)}
      ${cell('Soil', soilOf(f).name, areaOf(f).id === 'home' ? '' : areaOf(f).name)}
      ${cell('Soil pH', f.tested ? f.ph.toFixed(1) + (f.limed > 0.01 ? ' ↑' : '') : 'not tested', f.tested ? (f.limed > 0.01 ? 'lime still working' : '') : 'fit is a guess until you test')}
      ${cell('Water', f.irrigation ? 'irrigated' : Math.round(f.moisture) + '% moist', f.irrigation ? 'never runs dry' : 'rain and watering only')}
      ${cell('Rain, next 3 months', Math.round(rain3 * 100) + '% of days', F.season(m0))}
      ${cell('Last crop here', f.prev ? C[f.prev].name : 'none', f.prev ? 'rotate to a different one' : 'new ground')}
      ${cell('Ready to plant', Math.round(ti / n * 100) + '% tilled', prep > 0.5 ? `about ${Math.ceil(prep)} h of clearing and tilling by hand first` : 'no preparation needed')}
      ${cell('Crew', S.crew.length + (S.crew.length === 1 ? ' person' : ' people'), `${Math.round(n / S.crew.length)} squares each`)}
      </div>`;
    if (!f.tested) h += `<p><button class="go" data-act="test" data-keep="1">Test the soil — ${rm(F.LIME.test)}</button> <span class="sub">Without a test the fit below ignores pH.</span></p>`;
    h += '<div class="lab">Crops, best fit for this plot first</div><div class="grid">';
    const list = Object.keys(C).filter(id => !!C[id].animal === !!areaOf(f).animals).map((id, k) => ({ id, k, fit: fitOf(f, id) })).sort((x, y) => y.fit.score - x.fit.score || x.k - y.k);
    for (const { id, fit } of list) {
      const c = C[id], flush = c.model === 'flush', pct = Math.round(fit.score * 100);
      const gross = (flush ? c.yield * c.harvests : c.annual) * price(id) * a * fit.score, months = flush ? (c.days + (c.regrow || 0) * (c.harvests - 1)) / 30.5 : 12;
      const time = c.days >= 365 ? (c.days / 365).toFixed(1) + ' years' : c.days + ' days';
      let quick = c.days <= 80 && !c.animal ? '<span class="tag good">Quick cash</span>' : c.days >= 365 ? '<span class="tag plain">Long wait</span>' : '';
      let tags = quick + (fit.bo > 1 ? `<span class="tag good">Suits this land +${Math.round((fit.bo - 1) * 100)}%</span>` : fit.bo < 1 ? `<span class="tag bad">Poor on this land ${Math.round((fit.bo - 1) * 100)}%</span>` : '');
      tags += !f.tested ? `<span class="tag plain">wants ${phText(c)}</span>` : fit.ph < 1 ? `<span class="tag bad">pH ${f.ph < c.guide.ph[0] ? 'too low' : 'too high'} −${Math.round((1 - fit.ph) * 100)}%</span>` : '<span class="tag good">pH right</span>';
      if (rotates(id) && f.prev) tags += fit.rot < 1 ? `<span class="tag bad">Same as last crop −${Math.round((1 - fit.rot) * 100)}%</span>` : '<span class="tag good">Good rotation</span>';
      if (fit.thirsty) tags += '<span class="tag bad">Dry spell: needs watering</span>';
      if (fit.flood) tags += '<span class="tag bad">Flood season ahead</span>';
      h += `<div class="item"><h4>${cropPic(id)}${c.name}</h4><span class="sub">${c.en}</span>
        <span class="row"><span>Fit for this plot</span><b class="${pct >= 100 ? 'good' : pct < 80 ? 'bad' : ''}">${pct}%${f.tested ? '' : ' ?'}</b></span>${bar(Math.min(100, pct / 1.2), pct < 80 ? 'red' : pct < 100 ? 'gold' : '')}<span>${tags}</span>
        <span class="row"><span>${c.animal ? 'First sale' : 'First harvest'}</span><b>${time}</b></span><span class="row"><span>${c.animal ? 'To stock' : 'To plant'}</span><b>${rm(plantCost(id, f))}</b></span>
        <span class="row"><span>${flush ? 'Expected sales' : 'Sales a year, mature'}</span><b>${rm(gross)}</b></span><span class="row"><span>${flush ? 'Per month of growing' : 'Per month, mature'}</span><b>${rm(gross / months)}</b></span>
        <div class="foot"><button class="chip" data-act="pick" data-arg="${id}">How to grow it</button><button class="go" data-act="plant" data-arg="${id}">Plant</button></div></div>`;
    }
    return h + '</div>';
  }
  // the grower's guide for one crop, with every quantity worked out for this field as well as per hectare
  function guideHTML(id, f, choosing) {
    const c = C[id], g = c.guide, hectares = f.w * f.h * CELL_HA, m2 = Math.round(hectares * 10000);
    const when = s => (s.at <= 0 ? 'At the start' : 'Day ' + s.at) + (s.every ? `, then every ${s.every} days` + (s.until ? ` until day ${s.until}` : '') : '');
    const amount = s => s.mat ? `<b>${kg(s.rate * hectares)}</b> ${F.MAT[s.mat].name}<br>${kg(s.rate)}/ha${s.per ? ' · ' + s.per : ''}` : s.per || '—';
    const pf = phFactor(f, c);
    let h = `<h3>${c.name} — ${c.en}</h3><p>${c.note}</p>
      <p><b>This field:</b> ${fname(f)}, ${hectares.toFixed(3)} ha (${m2.toLocaleString()} m²) — room for about <b>${Math.round(g.perHa * hectares).toLocaleString()}</b> ${g.unit}. One square in the game is about 8 m × 8 m.</p>
      <h3>1. ${c.animal ? 'Land and housing' : 'Soil'}</h3><p>Wants <b>${phText(c)}</b>. ${f.tested ? `This field tested at pH <b>${f.ph.toFixed(1)}</b>${pf < 1 ? ` — outside the range, which locks up nutrients and would cost about ${Math.round((1 - pf) * 100)}% of the yield. ${f.ph < g.ph[0] ? 'Lime it and wait two weeks before planting.' : 'Do not lime this field.'}` : ' — good.'}` : 'This field has not been tested yet — test it first.'}</p><p>${g.soil}</p>
      <h3>2. ${c.animal ? 'Buying stock' : 'Planting'}</h3><p>${g.plant}</p>
      <h3>3. ${c.animal ? 'Feeding and health' : 'Feeding and field work'}</h3><table><tr><th>When</th><th>What</th><th>How much</th><th>Why</th></tr>${g.steps.map(s => `<tr><td>${when(s)}</td><td><b>${s.name}</b></td><td>${amount(s)}</td><td>${s.why}</td></tr>`).join('')}</table>
      <h3>4. Water</h3><p>${g.water}</p>
      <h3>5. ${c.animal ? 'Diseases' : 'Pests and diseases'}</h3><table><tr><th>Problem</th><th>What you see</th><th>What to do</th></tr>${c.pests.map(p => `<tr><td><b>${p.name}</b></td><td>${p.sign}</td><td>${p.fix}</td></tr>`).join('')}</table>
      <h3>6. ${c.animal ? 'Selling' : 'Harvest'}</h3><p>${g.ripe} ${g.how}</p>
      <p><small>${g.source} Treat it as a starting point: check your own soil test, the product label and your local agriculture office before doing this for real.</small></p><p>`;
    if (choosing) h += `<button class="go" data-act="plant" data-arg="${id}">${c.animal ? 'Stock this paddock with' : 'Plant'} ${c.name}${c.animal ? '' : ' here'} — ${rm(plantCost(id, f))}</button> <button data-act="crops">Back to the crop list</button> `;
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
    const markBtn = '';
    if (!S.fields.length) return `<div class="note good"><b>Mark out your first field</b>${HOW_MARK} Start small: 4×4 squares is plenty for one person.</div>` + markBtn;
    let h = '<div class="lab">Needs attention</div>';
    h += items.length ? items.map(([f, dot, text]) => btn('go', `<span class="agenda"><em><i class="dot ${dot}"></i> ${fname(f)}</em><span>${text}</span></span>`, f.id)).join('') : '<div class="sub">All fields are in hand.</div>';
    return h + markBtn + '<div class="lab">Fields</div><div class="chips">' + S.fields.map(f => btn('go', `${fname(f)}${f.crop ? ' · ' + C[f.crop].name : ''}`, f.id, 'chip')).join('') + '</div>';
  }
  // farm office window: machines, crew, bank, accounts, goals
  let farmTab = 'path', barCat = 'Roads', toolRot = 0, lastHover = null, moving = null, movingStash = false;
  const TABS = [['path', 'Journey'], ['crew', 'Crew'], ['shop', 'Machines'], ['upg', 'Buildings'], ['tech', 'Research'], ['land', 'Land'], ['bank', 'Bank'], ['books', 'Accounts']];
  function areaCard(A) {
    if (A.closed) return `<h2>${A.name}</h2><div class="sub">${A.en}</div><div class="note">${A.closed}</div>`;
    const good = Object.keys(A.bonus).filter(id => A.bonus[id] > 1), poor = Object.keys(A.bonus).filter(id => A.bonus[id] < 1);
    return `<h2>${A.name}</h2><div class="sub">${A.en} · ${A.soil.name}, around pH ${A.soil.ph}</div><div class="note good"><b>Does well</b>${cropList(good)}</div>${poor.length ? `<div class="note bad"><b>Struggles</b>${cropList(poor)}</div>` : ''}`;
  }
  function areaButton(A, keep) {
    if (A.closed) return '';
    if (S.rank < A.need) return `<div class="sub">Opens when your standing is <b>${rankName(A.need)}</b> (${rm(rankAt(A.need - 1))} earned in all; you have ${rm(S.stats.earned)}).</div>`;
    return '<div class="sub">Buy a lot of it that touches your land to open it.</div>';
  }
  function farmHTML() {
    const act1 = (a, label, arg, cls) => `<button data-act="${a}" data-keep="1"${arg !== undefined ? ` data-arg="${arg}"` : ''}${cls ? ` class="${cls}"` : ''}>${label}</button>`;
    let h = `<div class="wintop"><h2>Farm office</h2><span><b>${rm(S.money)}</b> cash</span><button data-m="close">Close</button></div>
      <div class="tabs">${TABS.map(([id, l]) => `<button data-tab="${id}"${id === farmTab ? ' class="on"' : ''}>${l}</button>`).join('')}</div>`;
    if (farmTab === 'shop') {
      h += '<p class="sub">Each machine is used by one person at a time, and the crew picks it up by itself when a job suits it. The power tiller and tractor need a track: a path or cleared ground from the house to the field.</p><div class="grid">';
      for (const id in F.TOOLS) {
        const t = F.TOOLS[id], short = toolPrice(id) - S.money;
        h += `<div class="item"><h4>${t.name}</h4><span class="sub">${t.ms}${S.tools[id] ? ` · you own ${S.tools[id]}` : ''}</span><span>${t.note}</span>
          <div class="foot"><span class="price">${rm(toolPrice(id))}</span>${short > 0 ? `<span class="sub bad">${rm(short)} short</span>` : act1('tool', 'Buy', id, 'go')}</div></div>`;
      }
      h += '</div>';
    } else if (farmTab === 'upg') {
      h += '<p class="sub">Buildings stand on your land: choose one, then click where it goes. Workers fetch supplies from the nearest one, so put them near your fields and join them up with roads. Build as many as you like, anywhere on land you own, and turn each one before placing it. Each set of quarters houses nine more people, who sleep in whichever is closest to where they finished the day. Your own house can be moved on to your land or removed.</p><div class="grid">';
      for (const id in UPG) {
        const [name, cost, note] = UPG[id], short = cost - S.money;
        h += `<div class="item"><h4>${buildPic(id)}${name}</h4><span>${note}</span>${PROC[id] && S.upg[id] ? `<span class="sub">Waiting to be processed: <b>${rm(S.builds.filter(b => b.type === id).reduce((a, b) => a + stockOf(b), 0))}</b> of raw produce · takes ${cropList(Object.keys(PROC[id].makes))}</span>` : PROC[id] ? `<span class="sub">Takes ${cropList(Object.keys(PROC[id].makes))}</span>` : ''}<div class="foot"><span class="price">${rm(cost)}</span>${id === 'house' && !S.upg.house && !S.noHouse ? '<button class="chip risk" data-act="nohouse" data-keep="1">Remove the old one</button> ' : ''}${S.upg[id] ? `<span class="tag good">${Math.max(1, S.builds.filter(b => b.type === id).length)} built</span> ` : ''}${short > 0 ? `<span class="sub bad">${rm(short)} short</span>` : `<button class="go" data-act="place" data-arg="${id}">Place on the map</button>`}</div></div>`;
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
      h += '</div><p>' + (S.crew.length < crewCap() ? act1('hire', `Hire a worker — from ${rm(wage())} a month`, undefined, 'go') : `<span class="sub">${S.upg.quarters ? 'The quarters are full. Build another set.' : 'No room for more than 3 workers. Build workers\' quarters under Buildings.'}</span>`) + '</p>';
    } else if (farmTab === 'tech') {
      h += '<p class="sub">Better ways of farming, adopted one at a time. Each costs money up front and takes a few weeks to put into practice, then lasts for good.</p><div class="grid">';
      for (const id in TECH) {
        const [name, cost, days, need, effect, real] = TECH[id], on = S.research && S.research.id === id;
        h += `<div class="item"><h4>${name} ${has(id) ? '<span class="tag good">In use</span>' : on ? '<span class="tag bad">Under way</span>' : ''}</h4><span class="good">${effect}</span><span>${real}</span>`;
        if (on) h += bar(100 - S.research.left / days * 100, 'gold') + `<span class="sub">${S.research.left} days to go</span>`;
        else if (!has(id)) h += `<div class="foot"><span class="price">${rm(cost)} <span class="sub">· ${days} days</span></span>${S.rank < need ? `<span class="sub">At ${rankName(need)}</span>` : S.research ? '<span class="sub">One at a time</span>' : S.money < cost ? `<span class="sub bad">${rm(cost - S.money)} short</span>` : act1('research', 'Start', id, 'go')}</div>`;
        h += '</div>';
      }
      h += '</div>';
    } else if (farmTab === 'land') {
      h += '<p class="sub">Your holding sits among five other kinds of land. Each opens as your standing rises, behaves differently and comes with its own short guide. Zoom all the way out to see everything you have built.</p><div class="grid">';
      for (const A of AREAS) {
        const st = AS(A.id), owned = S.land.own.reduce((n, o, q) => n + (o && areaOfParcel(q) === A ? 1 : 0), 0), nf = S.fields.filter(f => areaOf(f) === A).length;
        if (A.id === 'home') h += `<div class="item"><h4>${A.name} <span class="tag good">Yours</span></h4><span class="sub">${R().name} · ${R().soil.name}, around pH ${R().soil.ph}</span>`;
        else if (A.closed) { h += `<div class="item"><h4>${A.name} <span class="tag plain">Not yet</span></h4><span class="sub">${A.en}</span><span>${A.closed}</span></div>`; continue; }
        else h += `<div class="item"><h4>${A.name} <span class="tag ${st.open ? 'good">Open' : 'plain">Locked'}</span>${S.learned[A.id] ? ' <span class="tag good">Known +5%</span>' : ''}</h4><span class="sub">${A.en} · ${A.soil.name}, around pH ${A.soil.ph}</span><span><b class="good">Does well:</b> ${cropList(Object.keys(A.bonus).filter(id => A.bonus[id] > 1))}</span>${A.animals ? '<span>Livestock only.</span>' : `<span><b class="bad">Struggles:</b> ${cropList(Object.keys(A.bonus).filter(id => A.bonus[id] < 1))}</span>`}`;
        if (st.open) h += row('Owned', `${ha(owned * 16)} · ${nf} field${nf === 1 ? '' : 's'}`) + row('Sales this year', `<b class="good">${rm(st.inc)}</b>`) + row('Sales last year', rm(st.last)) + (A.id === 'home' ? '' : `<div class="foot"><span class="price">${rm(landPrice(A.gate[1] * PCOLS + A.gate[0]))} <span class="sub">per 0.1 ha</span></span><button class="chip" data-act="areaguide" data-arg="${A.id}">Guide</button></div>`);
        else h += `<div class="foot">${areaButton(A)}</div>`;
        h += '</div>';
      }
      h += '</div>';
    } else if (farmTab === 'bank') {
      h += row('Loan outstanding', `<b>${rm(S.loan)}</b>`) + row('Borrowing limit', `${rm(loanCap())} <span class="sub">grows as your farm proves itself</span>`) + row('Interest', `${E.loanRate * 100}% a year · ${rm(S.loan * E.loanRate / 12)} this month`) + '<p></p><p>';
      h += (S.loan < loanCap() ? act1('borrow', `Borrow ${rm(E.loanStep)}`, undefined, 'go') : '<span class="sub">The bank will not lend any more yet.</span>') + ' ';
      if (S.loan > 0) h += S.money >= Math.min(E.loanStep, S.loan) ? act1('repay', `Repay ${rm(Math.min(E.loanStep, S.loan))}`) : '<span class="sub">Not enough cash to repay yet.</span>';
      h += '</p>';
    } else if (farmTab === 'books') {
      h += '<h3>What the farm is worth</h3>' + row('Cash', rm(S.money)) + row('Bank loan', rm(-S.loan)) + row(`Land (${ha(ownedCount() * 16)})`, rm(landValue())) + row('Machines (half price)', rm(toolValue())) + row('<b>Net worth</b>', `<b>${rm(netWorth())}</b>`);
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
      h += '<h3>Estate goals <span class="tag plain">the long game</span></h3>' + ESTATE.map((g, i) => row(g[0], S.goals['e:' + i] ? '<span class="tag good">Done</span>' : '<span class="tag plain">To do</span>')).join('') + '<p></p>';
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
    const standing = `<div class="standing"><span>★ ${rankName(S.rank)}</span><span class="sub">next at ${rm(rankAt(S.rank))} earned</span>${bar(S.stats.earned / rankAt(S.rank) * 100, 'gold')}</div>`;
    if (!J) return '<div class="lab">Journey complete</div><h4>Build the estate</h4>' + estateHTML(4) + areaQuest() + standing;
    const open = J.tasks.findIndex((t, i) => !taskDone(S.stage, i));
    let h = `<div class="lab">Stage ${S.stage + 1} of ${JOURNEY.length}</div><h4>${J.name}</h4>`;
    if (open >= 0) h += `<div class="qnext">Next: ${J.tasks[open][0]}</div>`;
    if (S.choose) h += `<button class="go" data-act="decide">Decide: ${CHOICES[S.choose].title}</button>`;
    h += J.tasks.map((t, i) => `<div class="q${taskDone(S.stage, i) ? ' done' : i === open ? ' cur' : ''}"><i></i><span>${t[0]}</span></div>`).join('');
    if (open >= 0) h += `<div class="hint">${J.tasks[open][2]}</div>`;
    return h + areaQuest() + standing;
  }
  function refresh() {
    const m = dateOf(S.day).getMonth(), hh = Math.floor(S.hour), mm = Math.floor((S.hour % 1) * 6) * 10;
    $('date').textContent = `${dateStr()}${S.speed < 3 ? ` · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}` : ''}`;
    $('weather').textContent = `${R().name} · ${S.raining ? 'Rain' : 'Sunny'} · ${F.season(m)}${S.elnino ? ' · El Niño' : ''}`;
    $('worth').textContent = `Net worth ${rm(netWorth())}` + (S.loan ? ` · loan ${rm(S.loan)}` : '');
    $('sound').textContent = innerWidth <= 700 ? '♪ ' + (S.muted ? 'off' : 'on') : 'Sound: ' + (S.muted ? 'off' : TRACKS[ambNow()][0]);
    const top = $('top').offsetHeight + 10 + 'px';
    const qs = S.stage + '|' + S.choose + '|' + Object.keys(S.goals).length + '|' + S.rank + '|' + Math.floor(S.stats.earned / rankAt(S.rank) * 40) + '|' + AREAS.map(a => +!!AS(a.id).open + Object.keys(AS(a.id).goals).length + (S.learned[a.id] ? 9 : 0)).join('');
    if (qs !== questSig) { questSig = qs; $('questBody').innerHTML = questHTML(); }
    $('quest').style.top = top; $('panel').style.top = top;
    { const dh = innerWidth <= 700 ? $('dock').offsetHeight : 0; $('panel').style.bottom = innerWidth <= 700 ? dh + 'px' : ''; $('buildbar').style.bottom = innerWidth <= 700 ? dh + 4 + 'px' : ''; $('panel').style.maxHeight = innerWidth <= 700 ? `calc(${innerHeight - dh}px - ${top} - 10px)` : ''; }
    $('market').style.top = $('quest').offsetTop + $('quest').offsetHeight + 8 + 'px';
    $('log').style.top = ''; $('log').style.bottom = innerWidth <= 700 ? innerHeight - $('panel').getBoundingClientRect().top + 6 + 'px' : '';      // on a phone, just above the panel
    const grown = [...new Set(S.fields.map(f => f.crop).filter(Boolean))];
    $('mktToggle').innerHTML = `<span>Prices</span><span class="sub">${allPrices ? 'show mine' : 'show all'}</span>`;
    $('mktRows').innerHTML = (allPrices ? Object.keys(C) : grown).map(id => {
      const t = C[id].market === 'fixed' ? '<span>fixed</span>' : festX(id) > 1 ? '<span class="up">festive +' + Math.round((festX(id) - 1) * 100) + '%</span>' : S.mult[id] > 1.05 ? '<span class="up">high</span>' : S.mult[id] < 0.95 ? '<span class="dn">low</span>' : '<span></span>';
      return `<div><span>${C[id].name}</span><span>RM${price(id).toFixed(2)}/${C[id].unit.replace(/s$/, '')} ${t}</span></div>`;
    }).join('') || '<span class="sub">Prices of what you grow show here.</span>';
    if (sel && sel.t === 'field' && !selField()) sel = null;
    if (sel && sel.t === 'crew' && !S.crew.some(m => m.id === sel.id)) sel = null;
    const f = selField(), r = f || (sel && sel.t === 'rect' ? sel : sel && sel.t === 'parcel' ? { x: lotOfParcel(sel.p) % LCOLS * LW, y: Math.floor(lotOfParcel(sel.p) / LCOLS) * LW, w: LW, h: LW } : dragRect);
    selBox.visible = !!r;
    if (r) { selBox.position.set(r.x - OX, 0, r.y - OZ); selBox.scale.set(r.w, 1, r.h); }
    // build bar
    const bs = [buildOpen, tool, Math.floor(S.money / 100), S.builds.length, barCat, toolRot, S.stash.length, !!moving].join('|');
    if (bs !== barSig) {
      barSig = bs; $('buildbar').hidden = !buildOpen; if (innerWidth <= 700) $('panel').style.display = buildOpen ? 'none' : ''; $('log').style.visibility = buildOpen ? 'hidden' : ''; $('buildBtn').classList.toggle('on', buildOpen);
      const tb = (id, label, sub) => `<button data-act="place" data-arg="${id}"${tool === id ? ' class="on"' : ''}>${id === 'path' ? roadPic() : id === 'doze' ? dozePic() : id === 'move' ? movePic() : buildPic(id)}<span>${label}<small>${sub}</small></span></button>`;
      const CATS = { Roads: ['path', 'move', 'doze'], Farm: ['house', 'store', 'nursery', 'packing', 'quarters', 'stall'], Processing: ['mill', 'kitchen', 'poultry'] };
      const card = id => id === 'path' ? tb('path', 'Road', rm(PATH_COST) + ' · ' + rm(PATH_COST * 3) + ' off your land') : id === 'doze' ? tb('doze', 'Remove', 'buildings go to inventory') : id === 'move' ? tb('move', 'Move', 'pick up a building') : tb(id, UPG[id][0], rm(UPG[id][1]) + (S.builds.some(b => b.type === id) ? ' · ' + S.builds.filter(b => b.type === id).length + ' built' : ''));
      $('buildbar').innerHTML = `<div class="cats">${Object.keys(CATS).map(k => `<button data-act="barcat" data-arg="${k}"${k === barCat ? ' class="on"' : ''}>${k}</button>`).join('')}<button data-act="barcat" data-arg="Inventory"${barCat === 'Inventory' ? ' class="on"' : ''}>Inventory${S.stash.length ? ' (' + S.stash.length + ')' : ''}</button>${moving ? `<button class="on" disabled>Moving the ${UPG[moving.type][0].toLowerCase()}</button>` : ''}${tool && BDEF[tool] ? `<button data-act="rotate" class="on">Rotate (R) · door faces ${['south', 'east', 'north', 'west'][toolRot]}</button>` : ''}<button class="go" data-act="place" data-arg="done">Done</button></div><div class="cards">${barCat === 'Inventory' ? (S.stash.length ? S.stash.map((it, k) => `<button data-act="unstash" data-arg="${k}">${buildPic(it.type)}<span>${UPG[it.type][0]}<small>place for free${stockOf(it) > 0 ? ' · holds ' + rm(stockOf(it)) : ''}</small></span></button>${UPG[it.type][1] ? `<button class="sell" data-act="sellstash" data-arg="${k}">Sell<small>${rm(UPG[it.type][1] / 2)}</small></button>` : ''}`).join('') : '<span class="empty">Nothing stored. Buildings you take down with Remove are kept here.</span>') : CATS[barCat].map(card).join('')}</div>`;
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
      stats = `<h2>New field</h2><div class="sub">${sel.w}×${sel.h} squares · ${ha(sel.w * sel.h)}</div>` + (bad === 'land' ? '<div class="note bad">Part of this is not your land.</div>' : bad === 'field' ? '<div class="note bad">This overlaps an existing field.</div>' : bad === 'built' ? '<div class="note bad">A path or building is in the way.</div>' : `<div class="note">By hand, one person clears and tills about 2 squares a day — this would take one person roughly ${Math.ceil(sel.w * sel.h * (F.WORK.clear + F.WORK.till) * HAND / 11)} days.</div>`);
      sig = 'r|' + [sel.x, sel.y, sel.w, sel.h, bad].join('|');
      actions = () => (bad ? '' : btn('mark', `Mark out this field <small>${ha(sel.w * sel.h)} · ${sel.w}×${sel.h} squares</small>`, null, 'go')) + btn('cancelrect', bad ? 'Clear' : 'Cancel', null, 'chip');
    } else if (sel && sel.t === 'parcel') {
      const A = areaOfParcel(sel.p), l = lotOfParcel(sel.p), lp = lotPrice(l), tr = TRAITS[traitOfLot(l)], near = lotNext(l), ranked = S.rank >= (A.need || 0);
      stats = `<h2>${tr[0]}</h2><div class="sub">A lot of 0.40 ha · ${A.id === 'home' ? R().soil.name : A.name + ', ' + A.soil.name}</div><div class="note good"><b>What it gives you</b>${tr[1]}</div>` + (A.id !== 'home' && !AS(A.id).open ? areaCard(A).replace(/<h2>.*?<\/h2>/, '<div class="lab">A new kind of land</div>') : '');
      sig = 'p|' + l + '|' + near + ranked + (S.money >= lp);
      actions = () => !ranked ? `<div class="sub">${A.name} opens when your standing is <b>${rankName(A.need)}</b>.</div>` : !near ? '<div class="sub">Still in the mist. You can only buy a lot that touches land you already hold.</div>' : S.money >= lp ? btn('buy', `Buy this lot <small>${rm(lp)}</small>`, null, 'go') : `<div class="sub bad">${rm(lp)} — you are ${rm(lp - S.money)} short.</div>`;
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
    else if ((e.key === 'r' || e.key === 'R') && tool && BDEF[tool]) act('rotate');
    else if (e.key === 'b' || e.key === 'B') openFarm();
    else if (e.key === 'h' || e.key === 'H') showModal(helpHTML());
  });
  function helpHTML() {
    const time = c => c.days >= 365 ? (c.days / 365).toFixed(1) + ' years' : c.days + ' days';
    const out = c => c.model === 'flush' ? `${c.yield.toLocaleString()} ${c.unit}` + (c.harvests > 1 ? ` × ${c.harvests}` : '') : `${c.annual.toLocaleString()} ${c.unit}/year`;
    return `<div class="wintop"><h2>How to play</h2><button data-m="close">Close</button></div>
      <p><kbd>Space</kbd> pause · <kbd>1</kbd>–<kbd>4</kbd> speed · <kbd>B</kbd> farm office · <kbd>Esc</kbd> back to the to-do list · hover any small button for what it does.</p>
      <p>Your land starts overgrown. <b>Drag with the left mouse button</b> across land inside the white boundary to mark out a field, then click the field and choose a crop. You and your workers walk out and do the work square by square: clear the grass, lime and till the soil, plant, water, feed, treat pests and harvest. <b>Right-drag</b> or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> moves the view, the wheel zooms.</p>
      <p><b>On a phone or tablet:</b> One finger marks and selects: drag across your land to outline a field, then press “Mark out this field” to confirm, or tap a field to open it. Two fingers move the map; pinch to zoom. The panels fold away with the small arrow buttons.</p>
      <p>Everyone works from 7 am to 6 pm; nights pass quickly. Free hands take the most urgent job on the farm (harvest first, clearing last). Use <b>Assign</b> on a field to keep someone working there only. <b>Standing orders</b> make the crew water, harvest, treat pests or follow the crop calendar without being asked.</p>
      <p>By hand the work is slow: about an hour to clear one square with a parang and three to till it with a cangkul, and a 0.1 ha field is 16 squares. Buy machines in the <b>farm office</b> to speed up — a brush cutter, a pump, a power tiller and one day a tractor. Each machine serves one person at a time. The power tiller and the tractor run on wheels and cannot push through tall grass: they reach a field only over a path or cleared ground from the house. Land left idle grows over again.</p>
      <p><b>Festive seasons.</b> Prices jump around Chinese New Year (early February), through Ramadan to Hari Raya (late February to March) and for korban at Hari Raya Aidiladha (May). Time a harvest or a batch of animals to land inside one. In real life these dates move every year.</p>
      <p><b>Research.</b> Farm office → Research holds six improvements real farms adopt, from pest scouting to drip fertigation and a cold room. Each costs money and a few weeks, one at a time, and then lasts for good.</p>
      <p><b>Processing.</b> Build → Processing adds a rice mill, a food kitchen or a poultry shed. Once one stands, harvests of the crops it takes go there instead of to the buyer, are worked through a little each day, and sell for 30 to 70% more as beras, kerepek, sambal, jam, santan or dressed chicken. A yellow marker turns above a building that has produce waiting.</p>
      <p><b>Inventory.</b> Remove does not destroy a building: it goes into your inventory with whatever was inside. Build → Inventory places it again for free, or sells it for half its price.</p>
      <p><b>Moving things.</b> Build → Roads → Move picks up any building: click it, then click where it should go. It costs nothing, keeps whatever was inside, and R still turns it. Your house moves the same way.</p>
      <p><b>Roads.</b> Buildings can be turned before you place them: press R (or the Rotate button) and the yellow square shows where the door will be. The door turns to face a road by itself if one runs behind it. A red marker over a building means no road touches it; a processing building or stall with no road handles half as much. Build → Road lays a farm track square by square. People walk more than twice as fast on it and machines need it to get through tall grass. You can run a road across land you do not own inside any area you have opened, at three times the price, to join a new area to the house.</p>
      <p><b>Buying land.</b> Your holding is in the middle of the map, with the public road along its north edge and land to buy on every side, across the road as well. Land you do not hold lies under mist. Click a lightly misted lot beside your own to see what it offers and buy it, 0.4 ha at a time. Every lot has a character of its own: rich topsoil, a spring, flat going, a spot by the road, or stony ground at half price. Thick mist clears only as you grow towards it.</p>
      <p><b>More land.</b> Your holding sits among other kinds of land: peat, river flat, sandy coast, hill slope and grazing land for chickens, goats and cattle. Each opens as your standing rises (Farm office → Land, or click the land itself), suits different crops, and comes with a short guide to how growers really start on it. Zoom right out to see the whole estate.</p>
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
    { const sv = readSave(); $('continue').hidden = !sv; $('exportSave').hidden = !sv; $('saveNote').textContent = ''; if (sv) $('continue').innerHTML = `Continue your farm <small>${F.REGIONS[sv.region].name} · ${dateOf(sv.day).getFullYear() - 2025 > 0 ? 'Year ' + (dateOf(sv.day).getFullYear() - 2025) : ''} · ${rm(sv.money)}</small>`; }
    $('title').hidden = false; document.body.classList.add('titleup');
  }
  function startGame(state, fresh) {
    S = state; shownMoney = null; started = true; sel = null; view.x = 0; view.z = -16; view.size = 15; placeCam(); setMark(false); confirmRemove = false; logLines = []; actionSig = ''; questSig = '';
    $('title').hidden = true; document.body.classList.remove('titleup'); $('autoPause').checked = S.autoPause;
    resetWorld(); setSpeed(fresh ? 1 : 0); refresh();
    if (fresh) {
      log(`Selamat datang ke ${R().name}! You own ${ha(ownedCount() * 16)} of overgrown land and have ${rm(S.money)}.`);
      log('Tip: drag out a small field (about 4×4 squares), then plant a fast crop like kangkung.');
      if (COARSE) toast('<b>One finger</b> marks a field and selects things<small><b>Two fingers</b> move the map · pinch to zoom</small>');
      save();
    } else log('Farm loaded. The game is paused.');
  }
  const REGION_CARD = { kedah: ['padi', 'Rice bowl', ['Cheapest land', 'Dry Jan–Mar']], johor: ['pineapple', 'Pineapple & palm', ['Rain all year', 'Peat soil']], pahang: ['durian', 'Durian hills', ['Fruit trees', 'Wet Nov–Jan']] };
  for (const id in F.REGIONS) {
    const r = F.REGIONS[id], b = document.createElement('button'), rc = REGION_CARD[id] || ['kangkung', r.name, []];
    b.className = 'region'; b.title = r.blurb;
    b.innerHTML = `${regionPic(id, rc[0]).replace('class="ic"', 'class="rpic"')}<b>${r.name}</b><span>${rc[1]}</span><em>${rc[2].map(t => `<i>${t}</i>`).join('')}</em>`;
    b.onclick = () => startGame(freshState(id), true);
    $('regions').appendChild(b);
  }
  $('continue').onclick = () => { const s = readSave(); if (s) startGame(s, false); };
  // a saved farm lives in this browser only; these let you keep a copy as a file and bring it back
  $('exportSave').onclick = () => {
    if (started && !S.over) save();
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_KEY); if (!raw) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' })); a.download = 'kebun-farm.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('importSave').onclick = () => $('importFile').click();
  $('importFile').onchange = e => {
    const file = e.target.files[0]; if (!file) return;
    file.text().then(txt => {
      let ok = false;
      try { const o = JSON.parse(txt); ok = !!(o && F.REGIONS[o.region] && o.land && Array.isArray(o.fields) && Array.isArray(o.crew)); } catch (err) { ok = false; }
      if (!ok) { $('saveNote').textContent = 'That file is not a Kebun farm.'; return; }
      try { localStorage.setItem(SAVE_KEY, txt); } catch (err) { $('saveNote').textContent = 'This browser would not store the farm.'; return; }
      const st = readSave(); if (st) startGame(st, false); else $('saveNote').textContent = 'That farm could not be loaded.';
    });
    e.target.value = '';
  };

  SPEED_LABEL.forEach((l, i) => { const b = document.createElement('button'); b.textContent = l; b.onclick = () => setSpeed(i === 1 && innerWidth <= 700 && S.speed > 0 ? S.speed % 4 + 1 : i); $('speeds').appendChild(b); });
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
    return { x: Math.floor(tmp2.x + OX), y: Math.floor(tmp2.z + OZ) };
  }
  const inGrid = c => c && c.x >= 0 && c.x < GW && c.y >= 0 && c.y < GH;
  // Mouse: left-drag marks a field, right-drag moves the view, wheel zooms.
  // Touch: one finger marks a field or selects, two fingers move the view and pinch to zoom.
  let drag = null, dragRect = null, markMode = false, pinch = null;
  const touches = new Map();
  function setMark(on) {
    markMode = on; document.body.classList.toggle('marking', on);
    const mb = $('markBtn'); mb.classList.toggle('on', on); mb.textContent = on ? 'Cancel' : '＋ Field';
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
        if (drag && drag.worker !== undefined) { const fg = figs.get(drag.worker); if (fg) fg.userData.held = false; $('ghost').hidden = true; }
        drag = null; dragRect = null; if (sel && sel.t === 'rect') sel = null; refresh(); return;
      }
    }
    if (started && (tool || zoneMode !== null) && (touch || e.button === 0)) {
      drag = { x: e.clientX, y: e.clientY, moved: false, tool: true, touch };
      drag.last = cellAt(e); toolAt(drag.last, true);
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
    const moving = touch ? false : e.button !== 0;             // on a touch screen one finger never moves the view: two fingers do
    drag = { x: e.clientX, y: e.clientY, moved: false, orbit: moving, touch, a: moving ? null : cellAt(e) };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
  });
  canvas.addEventListener('pointermove', e => {
    if (touches.has(e.pointerId)) {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && touches.size === 2) {
        const [a, b] = [...touches.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        view.size = clamp(pinch.size * pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), 6, 64);
        const u = 2 * view.size / innerHeight; pan(-(mx - pinch.mx) * u, -(my - pinch.my) * u);
        pinch.mx = mx; pinch.my = my; return;
      }
    }
    if (!drag) { if (tool) hoverTool(cellAt(e)); return; }
    if (drag.tool) { if (tool === 'path' || tool === 'doze') {              // fill in every square between the last pointer position and this one
        const c = cellAt(e), a = drag.last;
        if (c && a) { const n = Math.max(Math.abs(c.x - a.x), Math.abs(c.y - a.y)); let px = a.x, py = a.y; for (let k = 1; k <= n; k++) { const x = Math.round(a.x + (c.x - a.x) * k / n), y = Math.round(a.y + (c.y - a.y) * k / n); if (x !== px && y !== py) toolAt({ x, y: py }, false); toolAt({ x, y }, false); px = x; py = y; } }
        else if (c) toolAt(c, false);
        if (c) drag.last = c;
      } else hoverTool(cellAt(e)); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < (drag.touch ? 9 : 5)) return;
    drag.moved = true;
    if (drag.worker !== undefined) {
      const m = S.crew.find(m => m.id === drag.worker), c = cellAt(e), f = inGrid(c) ? fieldAt[c.y * GW + c.x] : null, gh = $('ghost');
      gh.hidden = false; gh.style.left = e.clientX + 14 + 'px'; gh.style.top = e.clientY + 10 + 'px';
      gh.textContent = m ? (f ? `${m.name} → ${fname(f)}` : `${m.name} → works anywhere`) : '';
      const fg = figs.get(drag.worker);                     // lifted off the ground and carried, like staff in a park sim
      if (fg && c) { fg.userData.held = true; fg.position.x = clamp(tmp2.x, -OX - 6, OX + 6); fg.position.z = clamp(tmp2.z, -OZ - 8, GH - OZ + 4); }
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
    if (d.moved) { sel = dragRect; dragRect = null; }       // the new field waits for you to confirm it
    else {
      const c = cellAt(e), i = inGrid(c) ? c.y * GW + c.x : -1;
      sel = i < 0 ? null : fieldAt[i] ? { t: 'field', id: fieldAt[i].id } : !S.land.own[parcelOf(i)] ? { t: 'parcel', p: parcelOf(i) } : null;
    }
    if (markMode) setMark(false);
    if (sel) $('panel').classList.remove('min'); else if (innerWidth <= 700 && !d.moved) $('panel').classList.add('min');
    beep([500], 0.04, 0.02);
    refresh();
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', e => { view.size = clamp(view.size * (e.deltaY > 0 ? 1.12 : 0.89), 6, 64); placeCam(); }, { passive: true });
  $('sheetToggle').onclick = () => $('panel').classList.toggle('min');
  $('markBtn').onclick = () => { if (!started) return; if (tool || buildOpen) act('place', 'done'); setMark(!markMode); };
  $('questToggle').onclick = () => $('quest').classList.toggle('min');
  $('questBody').onclick = e => { if (innerWidth <= 700 && $('quest').classList.contains('min') && !e.target.closest('button')) $('quest').classList.remove('min'); };
  $('stats').onclick = e => { if (innerWidth <= 700 && $('panel').classList.contains('min') && !e.target.closest('button')) $('panel').classList.remove('min'); };
  let phoneUI = null;
  function dockLayout() {             // on a narrow screen the big buttons move to a dock under your thumb
    const ph = innerWidth <= 700;
    if (ph === phoneUI) return; phoneUI = ph;
    document.body.classList.toggle('phone', ph);
    const ids = ['buildBtn', 'shop', 'helpBtn', 'sound', 'menu'];
    for (const id of ids) (ph ? $('dock') : $('top')).appendChild($(id));
    $('shop').innerHTML = ph ? '<i>🏠</i>Office' : 'Farm office';
    $('buildBtn').innerHTML = ph ? '<i>🔨</i>Build' : 'Build';
    $('helpBtn').innerHTML = ph ? '<i>📖</i>Help' : 'Help';
    $('menu').innerHTML = ph ? '<i>☰</i>Menu' : 'Menu';
    if (ph) { $('quest').classList.add('min'); if (!sel) $('panel').classList.add('min'); }
    if (S) { setSpeed(S.speed); refresh(); }
  }
  addEventListener('resize', dockLayout); dockLayout();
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
    if (!started) { view.x = Math.sin(now / 9000) * 9; view.z = -15 + Math.cos(now / 12000) * 4; view.size = innerWidth < 700 ? 20 : 12; placeCam(); }      // the camera drifts over the farm behind the start screen
    paintLand(); syncFields(now); areaTags(); lotTags();
    fogMat.uniforms.uT.value = now / 1000; fogMat.uniforms.uTint.value.copy(scene.fog.color).lerp(FOG_WHITE, 0.4);
    for (const g of buildObjs) { if (g.userData.warn) { g.userData.warn.visible = !g.userData.road; g.userData.warn.position.y = 2.6 + Math.sin(now / 280) * 0.12; } }
    for (const g of buildObjs) if (g.userData.busy) { const on = stockOf(g.userData.b) > 0; g.userData.busy.visible = on; if (on) { g.userData.busy.position.y = 3.1 + Math.sin(now / 330) * 0.15; g.userData.busy.rotation.y = now / 400; } }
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
    build(t, x, y, rot) { if (!(moving && moving.type === t)) setTool(t); if (rot !== undefined) toolRot = rot; toolAt({ x, y }, true); return S.builds.length; },
    bench(n = 30) { const t = performance.now(); for (let i = 0; i < n; i++) { renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(postScene, postCam); } renderer.getContext().finish(); return { ms: +((performance.now() - t) / n).toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
    crew: () => S.crew.map(m => m.name + ': ' + doingWhat(m))
  };
  requestAnimationFrame(frame);
})();
