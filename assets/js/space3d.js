/* 3B sahneler (three.js, yerel kopya). ui.js yalnız sahne görünmeye yaklaşınca yükler.
   mountPlanet: sayfa başlığındaki gezegen — mountBooks: anasayfada gezegenin çevresinde dönen kitaplar.
   WebGL yoksa hata fırlatır; CSS gezegeni yerinde kalır. */
import * as THREE from './three-0.180.0/three.module.min.js';

const still = window.matchMedia('(prefers-reduced-motion: reduce)');
const GREEN = new THREE.Color('#03a87c');
const LIGHT = new THREE.Color('#7fdcc0');
const PALE = new THREE.Color('#e9fbf5');

function noise(x, y, z) {
  return Math.sin(x * 2.1 + 1.3) * Math.cos(y * 2.7 - 0.6) + 0.55 * Math.sin(z * 3.9 + x * 2.2) + 0.3 * Math.cos(y * 6.1 + z * 4.7);
}

function makePlanet(radius) {
  const group = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(radius, 7);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  // Üçgen başına tek renk: kara yeşil ve kabarık, deniz açık nane
  for (let i = 0; i < pos.count; i += 3) {
    let cx = 0, cy = 0, cz = 0;
    for (let k = 0; k < 3; k++) { cx += pos.getX(i + k); cy += pos.getY(i + k); cz += pos.getZ(i + k); }
    const n = noise(cx / radius / 3, cy / radius / 3, cz / radius / 3);
    const c = n > 0.75 ? PALE : n > 0.15 ? GREEN : LIGHT;
    for (let k = 0; k < 3; k++) c.toArray(colors, (i + k) * 3);
  }
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = noise(x / radius, y / radius, z / radius);
    const s = 1 + Math.max(0, n - 0.1) * 0.055;
    pos.setXYZ(i, x * s, y * s, z * s);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ball = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.75 }));
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.16, 40, 28),
    new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.12, side: THREE.BackSide, depthWrite: false })
  );
  group.add(ball, air);
  group.userData.ball = ball;
  return group;
}

function makeRing(radius, tube, opacity) {
  return new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 120), new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity }));
}

function makeDust(count, spread) {
  const p = new Float32Array(count * 3);
  for (let i = 0; i < p.length; i += 3) {
    p[i] = (Math.random() - 0.5) * spread * 2;
    p[i + 1] = (Math.random() - 0.5) * spread;
    p[i + 2] = (Math.random() - 0.5) * spread;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: GREEN, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }));
}

function makeStage(el, cameraZ) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
  camera.position.set(0, 0, cameraZ);
  scene.add(new THREE.HemisphereLight('#ffffff', '#a8e6d2', 2.1));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.position.set(-3, 4, 5);
  scene.add(sun);

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  el.appendChild(canvas);

  const stage = { el, scene, camera, renderer, canvas, update() {}, resize() {} };
  let visible = false, frame = 0, last = 0, time = 0;

  function draw() { stage.update(time, 0); renderer.render(scene, camera); }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;
    stage.update(time, dt);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }
  function run() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!visible || document.hidden) return;
    if (still.matches) { draw(); return; }
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  stage.redraw = function () { if (!frame) draw(); };

  new ResizeObserver(function () {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    stage.resize(w, h);
    camera.updateProjectionMatrix();
    stage.redraw();
  }).observe(el);
  new IntersectionObserver(function (entries) { visible = entries[entries.length - 1].isIntersecting; run(); }).observe(el);
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', run);
  canvas.addEventListener('webglcontextlost', function () {
    visible = false;
    run();
    canvas.remove();
    (el.closest('.has-3d') || el).classList.remove('has-3d');
  });
  return stage;
}

export function mountPlanet(el) {
  const stage = makeStage(el, 7);
  const planet = makePlanet(1.05);
  const system = new THREE.Group();
  const ring = makeRing(1.72, 0.012, 0.6);
  const ring2 = makeRing(1.9, 0.006, 0.35);
  const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 1), new THREE.MeshStandardMaterial({ color: GREEN, flatShading: true }));
  ring.rotation.x = ring2.rotation.x = Math.PI / 2;
  system.add(ring, ring2, moon);
  system.rotation.set(0.35, 0, -0.32);
  stage.scene.add(planet, system);
  stage.update = function (t) {
    planet.userData.ball.rotation.y = t * 0.25;
    moon.position.set(Math.cos(t * 0.7 + 0.6) * 1.72, 0, Math.sin(t * 0.7 + 0.6) * 1.72);
    planet.position.y = system.position.y = Math.sin(t * 0.8) * 0.05;
  };
}

const PER_GENRE = 4;

// Sayfadaki kitap listesinden karışık sırada havuz; yeni eklenen kitap kendiliğinden katılır
function bookPool(genre) {
  const pool = Array.from(document.querySelectorAll('.listbooks-home-item[data-genre="' + genre + '"]'), function (item) {
    const link = item.querySelector('.book-card__link');
    const img = item.querySelector('img');
    const title = item.querySelector('.book-card__title');
    return link && img && title && { title: title.textContent.trim(), url: link.href, cover: img.src };
  }).filter(Boolean);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

// Kapağın kitabın ön yüzüne gelen bölümü [x, y, en, boy] (0–1, y alttan). Kutu, yelpaze ve küçük görsel: null
function coverCrop(img) {
  const ratio = img.width / img.height;
  if (img.width < 300) return null;
  if (ratio > 0.6 && ratio < 0.78) return [0, 0, 1, 1];
  // 400×452 şablonu: kitap hep aynı yerde (75,47 – 327,425), çevresi beyaz
  if (ratio > 0.875 && ratio < 0.89) return [76 / 400, 1 - 424 / 452, 250 / 400, 376 / 452];
  return null;
}

export function mountBooks(el) {
  const stage = makeStage(el, 9);
  const { scene, camera, canvas } = stage;
  camera.position.y = 0.35;
  const planet = makePlanet(0.9);
  const ring = makeRing(1, 0.004, 0.4);
  const dust = makeDust(90, 7);
  ring.rotation.x = Math.PI / 2;
  const orbit = new THREE.Group();
  orbit.rotation.x = 0.2;
  orbit.add(ring);
  scene.add(planet, orbit, dust);

  const loader = new THREE.TextureLoader();
  const paper = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  const spine = new THREE.MeshStandardMaterial({ color: GREEN, roughness: 0.6 });
  const shape = new THREE.BoxGeometry(0.98, 1.5, 0.13);
  // Yörüngede bir hikâye, bir eğitim kitabı sırayla durur
  const pools = { story: bookPool('story'), education: bookPool('education') };
  const items = [];
  for (let i = 0; i < PER_GENRE * 2; i++) {
    const face = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 });
    // BoxGeometry yüzleri: sağ (sayfa), sol (sırt), üst, alt, ön (kapak), arka
    const mesh = new THREE.Mesh(shape, [paper, spine, paper, paper, face, spine]);
    mesh.visible = false;
    mesh.userData = { book: null, angle: (i / (PER_GENRE * 2)) * Math.PI * 2, grow: 1 };
    orbit.add(mesh);
    items.push(mesh);
    fill(mesh, face, pools[i % 2 ? 'education' : 'story']);
  }
  // Havuzdan sıradaki kitabı dene; kapağı uygun değilse sonrakine geç
  function fill(mesh, face, pool) {
    const book = pool.pop();
    if (!book) return;
    loader.load(book.cover, function (tex) {
      const crop = coverCrop(tex.image);
      if (!crop) { tex.dispose(); fill(mesh, face, pool); return; }
      tex.offset.set(crop[0], crop[1]);
      tex.repeat.set(crop[2], crop[3]);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      face.map = tex;
      face.needsUpdate = true;
      mesh.userData.book = book;
      mesh.visible = true;
      stage.redraw();
    }, undefined, function () { fill(mesh, face, pool); });
  }

  let rx = 2.4, size = 1, spin = 0, speed = 0.16, velocity = 0, hover = null;
  let px = 0, py = 0;
  stage.resize = function (w, h) {
    // Dar ekranda yörünge daralır, kamera uzaklaşır: kitaplar kenarda kesilmez
    const wide = w / h;
    const tan = Math.tan((camera.fov * Math.PI) / 360) * wide;
    // Telefon: kamera yaklaşır, gezegen kitapların üstünden görünecek kadar yükselir
    const phone = wide < 1.7;
    rx = phone ? 1.6 : Math.min(2.6, wide * 1.36);
    camera.position.z = phone ? Math.max(4.7, (rx + 0.4) / tan + 0.3) : Math.max(6.1, (rx + 0.55) / tan + 0.9);
    planet.scale.setScalar(phone ? 0.95 : 1);
    planet.position.y = phone ? 0.42 : 0;
    orbit.position.y = phone ? -0.3 : 0;
    size = phone ? 0.74 : 1;
    ring.scale.set(rx, rx * 0.72, 1);
  };
  stage.update = function (t, dt) {
    if (!drag) {
      velocity *= Math.pow(0.05, dt);
      spin += (hover ? 0 : speed * dt) + velocity * dt;
    }
    planet.userData.ball.rotation.y = t * 0.2 + spin * 0.4;
    dust.rotation.y = t * 0.015;
    items.forEach(function (m, i) {
      const a = m.userData.angle + spin;
      m.position.set(Math.sin(a) * rx, Math.sin(t * 0.9 + i * 1.7) * 0.1, Math.cos(a) * rx * 0.72);
      m.rotation.set(-orbit.rotation.x, Math.sin(a) * 0.5 + Math.sin(t * 0.6 + i) * 0.08, Math.sin(t * 0.5 + i * 2) * 0.04);
      m.userData.grow += ((m === hover ? 1.14 : 1) - m.userData.grow) * Math.min(1, dt * 10);
      m.scale.setScalar(m.userData.grow * size);
    });
    camera.position.x += (px * 0.5 - camera.position.x) * Math.min(1, dt * 3);
    camera.position.y += (0.35 - py * 0.35 - camera.position.y) * Math.min(1, dt * 3);
    camera.lookAt(0, 0, 0);
  };

  /* Etkileşim: sürükle çevir, kitaba tıkla aç */
  const ray = new THREE.Raycaster();
  const point = new THREE.Vector2();
  const label = document.createElement('span');
  label.className = 'stage3d__label';
  label.hidden = true;
  el.appendChild(label);
  let drag = null;

  function pick(e) {
    const r = canvas.getBoundingClientRect();
    point.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(point, camera);
    const hit = ray.intersectObjects([planet.userData.ball].concat(items), false)[0];
    return hit && hit.object.userData.book ? hit.object : null;
  }
  function setHover(m) {
    hover = m;
    canvas.style.cursor = drag ? 'grabbing' : m ? 'pointer' : 'grab';
    label.hidden = !m;
    if (m) label.textContent = m.userData.book.title;
  }
  canvas.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    drag = { x: e.clientX, startX: e.clientX, startY: e.clientY, t: e.timeStamp, moved: false };
    velocity = 0;
  });
  window.addEventListener('pointermove', function (e) {
    if (drag) {
      const dx = e.clientX - drag.x;
      if (Math.abs(e.clientX - drag.startX) > 6) {
        if (!drag.moved && canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* işaretçi bırakılmış */ } }
        drag.moved = true;
        setHover(null);
      }
      const step = (dx / el.clientWidth) * 3.2;
      spin += step;
      velocity = step / Math.max(0.008, (e.timeStamp - drag.t) / 1000);
      velocity = Math.max(-4, Math.min(4, velocity));
      drag.x = e.clientX;
      drag.t = e.timeStamp;
      stage.redraw();
    } else if (e.target === canvas && e.pointerType === 'mouse') {
      const r = canvas.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width) * 2 - 1;
      py = ((e.clientY - r.top) / r.height) * 2 - 1;
      setHover(pick(e));
    }
  }, { passive: true });
  window.addEventListener('pointerup', function (e) {
    if (!drag) return;
    const click = !drag.moved && Math.abs(e.clientY - drag.startY) < 8;
    if (still.matches) velocity = 0;
    drag = null;
    const m = click && e.target === canvas ? pick(e) : null;
    if (m) window.location.href = m.userData.book.url;
    else setHover(null);
  });
  // Dikey kaydırma tarayıcıya geçince sürükleme biter
  window.addEventListener('pointercancel', function () { drag = null; velocity = 0; });
  canvas.addEventListener('pointerleave', function () { px = py = 0; if (!drag) setHover(null); });
  canvas.style.cursor = 'grab';
}
