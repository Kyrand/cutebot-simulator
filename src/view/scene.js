// Three.js rendering: the Cutebot model, the worlds, lights, cameras and picking.
import * as THREE from 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.module.min.js';
import { BOT } from '../sim/physics.js';

const DEG = Math.PI / 180;

// ---------- procedural textures ----------
function canvasTexture(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  return t;
}

function woodTexture(base = '#9c6b3c', dark = '#6e4524', size = 1024) {
  return canvasTexture(size, size, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
      const y = Math.random() * h, amp = 2 + Math.random() * 6, th = 0.6 + Math.random() * 2.2;
      ctx.strokeStyle = `rgba(${40 + Math.random() * 40},${20 + Math.random() * 20},${8},${0.08 + Math.random() * 0.14})`;
      ctx.lineWidth = th; ctx.beginPath();
      for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin(x / 90 + i) * amp + Math.sin(x / 23) * 1.5);
      ctx.stroke();
    }
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = dark; ctx.globalAlpha = 0.15;
    for (let x = 0; x < w; x += 128) ctx.fillRect(x, 0, 1.5, h);
    ctx.globalAlpha = 1;
  }, { repeat: [1, 1] });
}

function floorTexture() {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#b89470'; ctx.fillRect(0, 0, w, h);
    const pw = 256, ph = 64;
    for (let y = 0; y < h; y += ph) {
      const off = (y / ph) % 2 ? pw / 2 : 0;
      for (let x = -pw; x < w; x += pw) {
        const l = 0.9 + Math.random() * 0.2;
        ctx.fillStyle = `rgb(${175 * l | 0},${135 * l | 0},${95 * l | 0})`;
        ctx.fillRect(x + off + 1, y + 1, pw - 2, ph - 2);
        ctx.strokeStyle = 'rgba(80,50,30,0.25)';
        for (let i = 0; i < 6; i++) { ctx.beginPath(); const yy = y + 4 + Math.random() * (ph - 8); ctx.moveTo(x + off + 2, yy); ctx.lineTo(x + off + pw - 2, yy + (Math.random() - 0.5) * 4); ctx.stroke(); }
      }
    }
  }, { repeat: [3, 3] });
}

function cardboardTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c69a62'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { ctx.fillStyle = `rgba(${60 + Math.random() * 60},${30 + Math.random() * 40},10,${Math.random() * 0.12})`; ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 2); }
    ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(6, 6, w - 12, h - 12);
  });
}

function pcbTopTexture() {
  // The Cutebot V3 board: royal-blue soldermask with white silkscreen wings and text.
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2, R = w / 2 - 2;
    ctx.fillStyle = '#1a4fa3'; ctx.fillRect(0, 0, w, h);
    // white "wing" silkscreen at the front sides and rear arc
    ctx.fillStyle = '#eef0f3';
    const wing = (sign) => {
      ctx.beginPath();
      ctx.moveTo(cx + sign * 130, cy - 330);
      ctx.quadraticCurveTo(cx + sign * 330, cy - 300, cx + sign * 470, cy - 80);
      ctx.lineTo(cx + sign * 470, cy + 60);
      ctx.quadraticCurveTo(cx + sign * 300, cy - 120, cx + sign * 120, cy - 180);
      ctx.closePath(); ctx.fill();
    };
    wing(1); wing(-1);
    ctx.beginPath(); ctx.arc(cx, cy, R - 10, 55 * DEG, 125 * DEG); ctx.arc(cx, cy, R - 150, 125 * DEG, 55 * DEG, true); ctx.closePath(); ctx.fill();
    // gold mounting holes
    for (const [x, y] of [[-300, -140], [300, -140], [-250, 250], [250, 250], [0, -400]]) {
      ctx.fillStyle = '#d6a93a'; ctx.beginPath(); ctx.arc(cx + x, cy + y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0d2a5c'; ctx.beginPath(); ctx.arc(cx + x, cy + y, 7, 0, Math.PI * 2); ctx.fill();
    }
    // traces
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(cx - 200 + i * 30, cy + 120); ctx.lineTo(cx - 200 + i * 30, cy + 300 + (i % 3) * 20); ctx.stroke(); }
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 86px sans-serif'; ctx.textAlign = 'center';
    ctx.save(); ctx.translate(cx, cy + 40); ctx.fillText('Cutebot', 0, 0); ctx.restore();
    ctx.font = '34px sans-serif'; ctx.fillText('elecfreaks.com', cx, cy + 90);
    ctx.font = '28px sans-serif'; ctx.fillText('V3.0', cx + 330, cy - 60);
    ctx.fillText('P13', cx - 95, cy - 318); ctx.fillText('P14', cx + 95, cy - 318);
  });
}

function microbitFrontTexture() {
  return canvasTexture(520, 420, (ctx, w, h) => {
    ctx.fillStyle = '#121214'; ctx.fillRect(0, 0, w, h);
    // edge connector gold fingers at the bottom
    for (let x = 14; x < w - 14; x += 10) { ctx.fillStyle = '#d4a83a'; ctx.fillRect(x, h - 46, 6, 46); }
    for (const [x, label] of [[60, '0'], [160, '1'], [260, '2'], [360, '3V'], [460, 'GND']]) {
      ctx.fillStyle = '#d4a83a'; ctx.beginPath(); ctx.roundRect(x - 22, h - 70, 44, 68, 10); ctx.fill();
      ctx.fillStyle = '#121214'; ctx.beginPath(); ctx.arc(x, h - 38, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(label, x, h - 78);
    }
    // button labels, logo, traces
    ctx.fillStyle = '#f0f0f0'; ctx.font = 'bold 26px sans-serif'; ctx.fillText('A', 70, 268); ctx.fillText('B', 450, 268);
    ctx.strokeStyle = '#3d7bd6'; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(226, 40, 68, 36, 18); ctx.stroke();
    ctx.fillStyle = '#3d7bd6'; ctx.beginPath(); ctx.arc(246, 58, 6, 0, Math.PI * 2); ctx.arc(274, 58, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3d7bd6';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(i * 36, 0); ctx.lineTo(i * 36 + 60, 0); ctx.lineTo(i * 36 + 30, 40); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 20; i++) ctx.fillRect(40 + i * 22, 300, 3, 60);
    ctx.fillStyle = '#9aa'; ctx.font = '14px sans-serif'; ctx.fillText('micro:bit', 258, 395);
  });
}

// ---------- LED matrix (5x5) drawn into a small canvas, used as emissive map ----------
class LedMatrixTexture {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = 160;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.draw(new Uint8Array(25));
  }
  draw(pix) {
    const ctx = this.ctx, s = 160, cell = s / 5;
    ctx.clearRect(0, 0, s, s);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      const b = pix[y * 5 + x] / 255;
      const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
      if (b > 0) {
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, cell * 0.75);
        g.addColorStop(0, `rgba(255,${90 + 120 * b | 0},${40 * b | 0},${Math.min(1, 0.4 + b)})`);
        g.addColorStop(0.35, `rgba(255,40,20,${0.8 * b})`);
        g.addColorStop(1, 'rgba(255,20,10,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, cell * 0.75, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = b > 0 ? `rgb(255,${120 + 100 * b | 0},${80 * b | 0})` : '#3a1616';
      ctx.fillRect(cx - 5, cy - 7, 10, 14);
    }
    this.tex.needsUpdate = true;
  }
}

// ---------- environment map (a small lit room, like three's RoomEnvironment) ----------
function makeEnvironment(renderer) {
  const scene = new THREE.Scene();
  const geo = new THREE.BoxGeometry();
  const room = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ side: THREE.BackSide, color: 0x9ea4ad, roughness: 1, metalness: 0 }));
  room.scale.set(10, 6, 10); room.position.set(0, 2.5, 0); scene.add(room);
  const panel = (w, h, x, y, z, ry, c = 0xffffff, i = 30) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) }));
    m.position.set(x, y, z); m.rotation.y = ry; m.lookAt(0, 2, 0); scene.add(m);
  };
  panel(3, 2, -4.9, 3, 0, 0, 0xfff4e0, 18);  // window
  panel(2, 1, 1, 5.9, 1, 0, 0xffffff, 12);     // ceiling light
  panel(2, 1, -1, 5.9, -2, 0, 0xffffff, 10);
  panel(1.5, 3, 4.9, 2, 2, 0, 0xdde8ff, 6);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(scene, 0.04).texture;
  pmrem.dispose();
  return env;
}

// ---------- the Cutebot model ----------
function buildBot(ledTex) {
  const g = new THREE.Group();
  const body = new THREE.Group();            // pitches about the rear axle
  body.position.z = BOT.axleZ;
  g.add(body);
  const refs = { body, wheels: [], headlights: [], headLights: [], rainbow: [], rainbowLights: [], caster: null };
  const M = {
    pcbSide: new THREE.MeshStandardMaterial({ color: 0x163f80, roughness: 0.6 }),
    pcbBottom: new THREE.MeshStandardMaterial({ color: 0x1a4fa3, roughness: 0.6 }),
    black: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.55 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0f0f10, roughness: 0.95 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xd8dadd, roughness: 0.25, metalness: 0.95 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xbfc3c8, roughness: 0.3, metalness: 1 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a54a, roughness: 0.4, metalness: 0.9 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x1e63d6, roughness: 0.5 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.35 }),
    sonarPcb: new THREE.MeshStandardMaterial({ color: 0x1d5fb0, roughness: 0.6 }),
    red: new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1a1a, emissiveIntensity: 1.5 }),
    batt: new THREE.MeshStandardMaterial({ color: 0xc8294a, roughness: 0.4, metalness: 0.3 }),
    battTop: new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.3, metalness: 0.8 }),
  };
  const add = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const bz = -BOT.axleZ; // body-local offset so that body-local (0,0,0) is the axle

  // main board
  const boardTop = pcbTopTexture();
  const boardMat = [M.pcbSide, new THREE.MeshStandardMaterial({ map: boardTop, roughness: 0.55 }), M.pcbBottom];
  const board = add(body, new THREE.CylinderGeometry(BOT.boardR, BOT.boardR, 0.0016, 64), boardMat, 0, 0.0138, bz);
  board.rotation.y = Math.PI; // texture nose toward -Z
  const top = 0.0146;

  // wheels (outside the body group so they stay on the ground)
  for (const sx of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sx * BOT.track / 2, BOT.wheelR, BOT.axleZ);
    const tire = add(w, new THREE.CylinderGeometry(BOT.wheelR, BOT.wheelR, 0.019, 40), M.rubber, 0, 0, 0, 0, 0, Math.PI / 2);
    add(w, new THREE.TorusGeometry(BOT.wheelR - 0.0022, 0.0024, 10, 40), M.rubber, sx * 0.0095, 0, 0, 0, Math.PI / 2, 0);
    // tread grooves
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2;
      const gr = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.0014, 0.0022), M.black);
      gr.position.set(0, Math.cos(a) * BOT.wheelR, Math.sin(a) * BOT.wheelR); gr.rotation.x = -a; w.add(gr);
    }
    const hub = add(w, new THREE.CylinderGeometry(0.0135, 0.0135, 0.0196, 32), M.silver, 0, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.024, 0.0035), M.silver);
      sp.rotation.x = i / 5 * Math.PI * 2; sp.position.x = sx * 0.0105; w.add(sp);
    }
    add(w, new THREE.CylinderGeometry(0.0035, 0.0035, 0.022, 12), M.steel, sx * 0.001, 0, 0, 0, 0, Math.PI / 2);
    tire.castShadow = true;
    g.add(w); refs.wheels.push(w);
    // N20 motor + gearbox inboard of each wheel
    add(body, new THREE.BoxGeometry(0.009, 0.010, 0.012), M.brass, sx * 0.034, 0.0215, 0);
    add(body, new THREE.CylinderGeometry(0.006, 0.006, 0.014, 16), M.silver, sx * 0.023, 0.0215, 0, 0, 0, Math.PI / 2);
  }
  // caster (universal wheel) at the front
  const casterHousing = add(body, new THREE.CylinderGeometry(0.0085, 0.0075, 0.0065, 20), M.black, 0, 0.0098, BOT.casterZ + bz);
  const caster = new THREE.Group(); caster.position.set(0, 0.0055, BOT.casterZ + bz);
  add(caster, new THREE.SphereGeometry(0.0055, 20, 14), M.steel, 0, 0, 0);
  body.add(caster); refs.caster = caster;
  // line probes under the board
  for (const s of BOT.sensors) {
    add(body, new THREE.BoxGeometry(0.0045, 0.004, 0.006), M.black, s.x, 0.011, s.z + bz);
    const eye = add(body, new THREE.SphereGeometry(0.0012, 8, 8), new THREE.MeshStandardMaterial({ color: 0x331111, emissive: 0x550000 }), s.x, 0.0088, s.z + bz);
  }
  // rainbow LEDs (WS2812) under the board at the sides, with a small light each
  for (const [i, sx] of [[0, 1], [1, -1]]) {  // index 0 = right
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x000000, emissiveIntensity: 2, roughness: 0.3 });
    const m = add(body, new THREE.BoxGeometry(0.005, 0.0016, 0.005), mat, sx * 0.0365, 0.0122, -0.004 + bz);
    const light = new THREE.PointLight(0x000000, 0, 0.16, 2); light.position.set(sx * 0.0365, 0.006, -0.004 + bz); body.add(light);
    refs.rainbow[i] = m; refs.rainbowLights[i] = light;
  }
  // edge connector for the micro:bit
  add(body, new THREE.BoxGeometry(0.060, 0.009, 0.0085), M.blue, 0, top + 0.0045, -0.004 + bz);
  // micro:bit, vertical, LEDs facing forward
  const mb = new THREE.Group(); mb.position.set(0, top + 0.006 + 0.021, -0.004 + bz);
  const mbFront = new THREE.MeshStandardMaterial({ map: microbitFrontTexture(), roughness: 0.5 });
  const mbBack = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.5 });
  const mbBoard = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.042, 0.0016), [mbBack, mbBack, mbBack, mbBack, mbBack, mbFront]);
  mbBoard.castShadow = true; mb.add(mbBoard);
  // LED matrix plane on the front face (front = -Z)
  const ledMat = new THREE.MeshStandardMaterial({ map: ledTex.tex, emissiveMap: ledTex.tex, emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.4, transparent: false });
  const ledPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.0195, 0.0195), ledMat);
  ledPlane.position.set(0, 0.0015, -0.00085); ledPlane.rotation.y = Math.PI; mb.add(ledPlane);
  // buttons A and B
  for (const sx of [-1, 1]) {
    add(mb, new THREE.BoxGeometry(0.006, 0.006, 0.0035), M.silver, sx * 0.0195, 0.0005, -0.0025);
    add(mb, new THREE.CylinderGeometry(0.0016, 0.0016, 0.0016, 12), M.black, sx * 0.0195, 0.0005, -0.0045, Math.PI / 2);
  }
  // V2 speaker and USB/battery connectors on top
  add(mb, new THREE.BoxGeometry(0.009, 0.005, 0.004), M.silver, 0.004, 0.0215, 0.0005);
  add(mb, new THREE.BoxGeometry(0.008, 0.004, 0.007), M.white, -0.016, 0.021, 0.001);
  body.add(mb);
  // battery holder (3 x AAA) behind the micro:bit
  const holder = add(body, new THREE.BoxGeometry(0.053, 0.0135, 0.040), M.black, 0, top + 0.0068, 0.020 + bz);
  for (const [i, dz] of [[0, -0.012], [1, 0], [2, 0.012]]) {
    const cell = add(body, new THREE.CylinderGeometry(0.0052, 0.0052, 0.044, 20), i === 1 ? new THREE.MeshStandardMaterial({ color: 0x7a3fb5, roughness: 0.4, metalness: 0.3 }) : M.batt, 0, top + 0.0135, 0.020 + dz + bz, 0, 0, Math.PI / 2);
    add(body, new THREE.CylinderGeometry(0.0053, 0.0053, 0.006, 20), M.battTop, (i % 2 ? -1 : 1) * 0.022, top + 0.0135, 0.020 + dz + bz, 0, 0, Math.PI / 2);
  }
  // sonar HC-SR04 at the nose with its white acrylic goggle holder
  const sonar = new THREE.Group(); sonar.position.set(0, 0.034, BOT.sonar.z + bz);
  add(sonar, new THREE.BoxGeometry(0.045, 0.020, 0.0016), M.sonarPcb, 0, 0, 0.003);
  const goggle = add(sonar, new THREE.BoxGeometry(0.060, 0.030, 0.003), M.white, 0, -0.002, 0.0065);
  goggle.geometry = new THREE.CylinderGeometry(0.0155, 0.0155, 0.003, 32);
  goggle.rotation.x = Math.PI / 2; goggle.position.set(-0.0135, -0.001, 0.0065);
  const goggle2 = goggle.clone(); goggle2.position.x = 0.0135; sonar.add(goggle2);
  add(sonar, new THREE.BoxGeometry(0.028, 0.026, 0.003), M.white, 0, -0.003, 0.0065);
  for (const sx of [-1, 1]) {
    add(sonar, new THREE.CylinderGeometry(0.008, 0.008, 0.012, 32), M.silver, sx * 0.0125, 0, -0.004, Math.PI / 2);
    add(sonar, new THREE.CylinderGeometry(0.0062, 0.0062, 0.001, 32), new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.9 }), sx * 0.0125, 0, -0.0103, Math.PI / 2);
  }
  add(sonar, new THREE.CylinderGeometry(0.0045, 0.0045, 0.004, 16), M.silver, 0, 0.0055, -0.0005, Math.PI / 2); // crystal can
  body.add(sonar);
  // RGB headlights: 5 mm diffused domes at the front corners
  for (const [i, sx] of [[0, -1], [1, 1]]) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.45, emissive: 0x000000, emissiveIntensity: 2.5 });
    const dome = new THREE.Group(); dome.position.set(sx * 0.0305, top + 0.0045, -0.028 + bz); dome.rotation.x = -0.9;
    add(dome, new THREE.CylinderGeometry(0.0027, 0.0027, 0.0045, 20), mat, 0, 0, 0);
    add(dome, new THREE.SphereGeometry(0.0027, 20, 14), mat, 0, 0.00225, 0);
    add(dome, new THREE.CylinderGeometry(0.0031, 0.0031, 0.0008, 20), M.black, 0, -0.0022, 0);
    body.add(dome);
    const light = new THREE.PointLight(0x000000, 0, 0.45, 2); light.position.set(sx * 0.0305, top + 0.012, -0.040 + bz); body.add(light);
    refs.headlights[i] = { dome, mat }; refs.headLights[i] = light;
  }
  // rear: power switch, status LED, IR receiver, servo headers
  add(body, new THREE.BoxGeometry(0.008, 0.004, 0.004), M.black, 0.012, top + 0.002, 0.040 + bz);
  add(body, new THREE.BoxGeometry(0.003, 0.0045, 0.002), M.white, 0.0135, top + 0.002, 0.040 + bz);
  refs.powerLed = add(body, new THREE.SphereGeometry(0.0012, 8, 8), M.red, 0.004, top + 0.0012, 0.040 + bz);
  add(body, new THREE.BoxGeometry(0.006, 0.0045, 0.0035), M.black, -0.012, top + 0.0022, 0.040 + bz);
  add(body, new THREE.SphereGeometry(0.0022, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.2 }), -0.012, top + 0.0045, 0.040 + bz);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) add(body, new THREE.BoxGeometry(0.0006, 0.006, 0.0006), M.brass, sx * (0.020 + i * 0.0025), top + 0.003, 0.0325 + bz);
  return { group: g, refs };
}

// ---------- objects ----------
function buildObject(o, mats) {
  const grp = new THREE.Group();
  grp.userData.obj = o;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; m.userData.obj = o; grp.add(m); return m; };
  if (o.type === 'box' || o.type === 'wall') {
    const mat = o.hand ? new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.7 }) : new THREE.MeshStandardMaterial({ map: mats.cardboard, color: o.color || '#ffffff', roughness: 0.9 });
    add(new THREE.BoxGeometry(o.w, o.h, o.d), mat, 0, o.h / 2, 0);
    if (o.hand) { // a stylised hand: palm plus fingers
      for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 10), mat, -0.03 + i * 0.02, o.h + 0.03, 0);
      add(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 10), mat, -0.055, o.h * 0.5, 0, 0, 0, 0.7);
    } else if (o.type === 'box') { // tape strip
      add(new THREE.BoxGeometry(0.04, 0.0005, o.d + 0.001), new THREE.MeshStandardMaterial({ color: 0xb59a6a, roughness: 0.5 }), 0, o.h + 0.0003, 0);
    }
  } else if (o.type === 'cylinder') {
    const mat = new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.45, metalness: 0.05 });
    add(new THREE.CylinderGeometry(o.r, o.r * 0.9, o.h, 40), mat, 0, o.h / 2, 0);
    if (o.r < 0.06) add(new THREE.TorusGeometry(o.r * 0.42, o.r * 0.1, 10, 24), mat, o.r + o.r * 0.25, o.h * 0.5, 0, 0, 0, 0); // mug handle
  } else if (o.type === 'ball') {
    const mat = new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.35 });
    const m = add(new THREE.SphereGeometry(o.r, 32, 20), mat, 0, o.r, 0);
    grp.userData.ball = m;
  } else if (o.type === 'tunnel') {
    const mat = new THREE.MeshStandardMaterial({ map: mats.cardboard, roughness: 0.9, side: THREE.DoubleSide });
    const t = o.wallT || 0.012;
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(t, o.h, o.d), mat, s * (o.w / 2 + t / 2), o.h / 2, 0);
    add(new THREE.BoxGeometry(o.w + 2 * t, t, o.d), mat, 0, o.h + t / 2, 0);
  } else if (o.type === 'lamp') {
    const metal = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.35, metalness: 0.8 });
    const shade = new THREE.MeshStandardMaterial({ color: 0xf1e9d8, roughness: 0.6, side: THREE.DoubleSide });
    add(new THREE.CylinderGeometry(o.r, o.r, 0.012, 32), metal, 0, 0.006, 0);
    add(new THREE.CylinderGeometry(0.008, 0.008, o.h, 12), metal, 0, o.h / 2, 0);
    const head = new THREE.Group(); head.position.set(0, o.h, 0);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(o.r * 1.25, o.r * 1.2, 32, 1, true), shade); sh.rotation.x = Math.PI; sh.position.set(0, -0.02, 0); sh.castShadow = true; head.add(sh);
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffd080, emissiveIntensity: 3 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), bulbMat); bulb.position.set(0, -0.06, 0); head.add(bulb);
    const spot = new THREE.SpotLight(0xffe2b0, 0, 3.5, 42 * DEG, 0.5, 1.6);
    spot.position.set(0, -0.05, 0); spot.castShadow = true; spot.shadow.mapSize.set(512, 512); spot.shadow.bias = -0.0005;
    const target = new THREE.Object3D(); target.position.set(0.9, -o.h - 0.5, 0); head.add(target); spot.target = target;
    head.add(spot);
    const glow = new THREE.PointLight(0xffd9a0, 0, 1.2, 1.5); glow.position.set(0, -0.05, 0); head.add(glow);
    grp.add(head);
    grp.userData.lamp = { spot, glow, bulbMat, head };
    head.rotation.y = o.aim ?? 0;
  }
  return grp;
}

class MiniOrbit {
  constructor(el, cam) {
    this.el = el; this.cam = cam;
    this.target = new THREE.Vector3(); this.azimuth = 0.7; this.polar = 1.05; this.dist = 0.7;
    this.min = 0.08; this.max = 6;
    this.dragging = false; this.enabled = true;
  }
  onDown(e) { if (!this.enabled) return; this.dragging = e.button === 0 ? 'rot' : 'pan'; this.lx = e.clientX; this.ly = e.clientY; }
  onMove(e) {
    if (!this.dragging) return false;
    const dx = e.clientX - this.lx, dy = e.clientY - this.ly; this.lx = e.clientX; this.ly = e.clientY;
    if (this.dragging === 'rot') { this.azimuth -= dx * 0.006; this.polar = Math.max(0.08, Math.min(1.5, this.polar - dy * 0.005)); }
    else if (this.panEnabled) {
      const right = new THREE.Vector3(Math.cos(this.azimuth), 0, -Math.sin(this.azimuth));
      const fwd = new THREE.Vector3(-Math.sin(this.azimuth), 0, -Math.cos(this.azimuth));
      this.target.addScaledVector(right, -dx * this.dist * 0.0015).addScaledVector(fwd, dy * this.dist * 0.0015);
    }
    return true;
  }
  onUp() { this.dragging = false; }
  onWheel(e) { this.dist = Math.max(this.min, Math.min(this.max, this.dist * Math.exp(e.deltaY * 0.0012))); }
  apply() {
    const p = new THREE.Vector3(
      this.target.x + this.dist * Math.sin(this.polar) * Math.sin(this.azimuth),
      this.target.y + this.dist * Math.cos(this.polar),
      this.target.z + this.dist * Math.sin(this.polar) * Math.cos(this.azimuth));
    this.cam.position.copy(p); this.cam.lookAt(this.target);
  }
}

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    try {
      const gl = this.renderer.getContext();
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      console.info('WebGL:', gl.getParameter(gl.VERSION), '|', info ? gl.getParameter(info.UNMASKED_VENDOR_WEBGL) + ' / ' + gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'renderer info unavailable', '| max texture', gl.getParameter(gl.MAX_TEXTURE_SIZE));
    } catch (e) { console.warn('WebGL info unavailable', e); }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x2a2d33);
    this.scene.environment = makeEnvironment(this.renderer);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.008, 60);
    this.orbit = new MiniOrbit(canvas, this.camera);
    this.cameraMode = 'follow';
    this.modes = ['follow', 'chase', 'top', 'bot', 'free'];
    this.mats = { cardboard: cardboardTexture(), wood: woodTexture(), floor: floorTexture() };
    this.ledTex = new LedMatrixTexture();
    this.remoteLedTex = new LedMatrixTexture();
    const { group, refs } = buildBot(this.ledTex);
    this.bot = group; this.refs = refs; this.scene.add(group);
    this.worldGroup = new THREE.Group(); this.scene.add(this.worldGroup);
    this.objectMeshes = new Map();
    this.hemi = new THREE.HemisphereLight(0xdfe8ff, 0x6b5a48, 0.9); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
    this.sun.position.set(1.4, 2.6, 1.1); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.00025; this.sun.shadow.normalBias = 0.002;
    this.sun.shadow.camera.near = 0.5; this.sun.shadow.camera.far = 8;
    this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.fill = new THREE.DirectionalLight(0xcfd8ff, 0.5); this.fill.position.set(-2, 1.5, -1.5); this.scene.add(this.fill);
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.sonarBeam = this.makeSonarBeam(); this.scene.add(this.sonarBeam);
    this.trailLine = null;
    this.night = false;
    this.chasePos = new THREE.Vector3();
    this.onContextLost = null;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.onContextLost?.(); }, false);
    this.resize();
  }
  dispose() { try { this.renderer.dispose(); this.renderer.forceContextLoss?.(); } catch (e) {} }
  makeSonarBeam() {
    const geo = new THREE.ConeGeometry(1, 1, 24, 1, true);
    geo.translate(0, -0.5, 0); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0x5fd4ff, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false });
    const m = new THREE.Mesh(geo, mat); m.visible = false; return m;
  }
  setQuality(q) {
    this.quality = q;
    const lite = q === 'lite';
    this.renderer.setPixelRatio(lite ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = !lite;
    this.sun.castShadow = !lite;
    this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    for (const m of this.objectMeshes.values()) if (m.userData.lamp) m.userData.lamp.spot.castShadow = !lite;
  }
  resize() {
    const w = this.canvas.clientWidth || 800, h = this.canvas.clientHeight || 600;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  setWorld(world, floorMap) {
    this.worldGroup.clear(); this.objectMeshes.clear();
    this.world = world;
    const S = world.surface;
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = true; this.worldGroup.add(m); return m; };
    if (S.kind === 'desk') {
      const woodMat = new THREE.MeshStandardMaterial({ map: this.mats.wood, roughness: 0.55, metalness: 0.02 });
      const top = add(new THREE.BoxGeometry(S.w, 0.03, S.d), woodMat, 0, -0.015, 0);
      const legMat = new THREE.MeshStandardMaterial({ color: 0x2e2a26, roughness: 0.5, metalness: 0.4 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.02, 0.02, 0.71, 16), legMat, sx * (S.w / 2 - 0.06), -0.03 - 0.355, sz * (S.d / 2 - 0.06));
      const floorMat = new THREE.MeshStandardMaterial({ map: this.mats.floor, roughness: 0.8 });
      const fl = add(new THREE.PlaneGeometry(7, 7), floorMat, 0, S.floorY, 0); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
      this.addRoom(7, S.floorY);
    } else {
      const floorMat = new THREE.MeshStandardMaterial({ map: this.mats.floor, roughness: 0.8 });
      const fl = add(new THREE.PlaneGeometry(S.w, S.d), floorMat, 0, 0, 0); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
      const outer = add(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ color: 0x6f6660, roughness: 0.9 }), 0, -0.002, 0); outer.rotation.x = -Math.PI / 2; outer.castShadow = false;
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.85 });
      const t = 0.05, h = 0.22;
      add(new THREE.BoxGeometry(S.w + 2 * t, h, t), wallMat, 0, h / 2, -S.d / 2 - t / 2);
      add(new THREE.BoxGeometry(S.w + 2 * t, h, t), wallMat, 0, h / 2, S.d / 2 + t / 2);
      add(new THREE.BoxGeometry(t, h, S.d), wallMat, -S.w / 2 - t / 2, h / 2, 0);
      add(new THREE.BoxGeometry(t, h, S.d), wallMat, S.w / 2 + t / 2, h / 2, 0);
      this.addRoom(9, 0);
    }
    if (world.mat && floorMap?.canvas) {
      const tex = new THREE.CanvasTexture(floorMap.canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
      const m = add(new THREE.PlaneGeometry(world.mat.w, world.mat.d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }), world.mat.x, 0.0006, world.mat.z);
      m.rotation.x = -Math.PI / 2; m.castShadow = false;
    }
    for (const o of world.objects) {
      const mesh = buildObject(o, this.mats);
      this.worldGroup.add(mesh); this.objectMeshes.set(o.id, mesh);
    }
    this.applyEnvIntensity();
    const ext = Math.max(S.w, S.d);
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -ext * 0.7; sc.right = sc.top = ext * 0.7; sc.updateProjectionMatrix();
    this.orbit.dist = S.kind === 'desk' ? 0.55 : 1.0;
    this.orbit.max = S.kind === 'desk' ? 4 : 8;
    // trail
    if (this.trailLine) this.scene.remove(this.trailLine);
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(600 * 3), 3)); tg.setDrawRange(0, 0);
    this.trailLine = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0x5fd4ff, transparent: true, opacity: 0.5 })); this.trailLine.frustumCulled = false;
    this.scene.add(this.trailLine);
  }
  addRoom(size, floorY) {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, roughness: 0.95, side: THREE.BackSide });
    const room = new THREE.Mesh(new THREE.BoxGeometry(size, 3, size), wallMat); room.position.set(0, floorY + 1.5 - 0.001, 0); room.receiveShadow = true; this.worldGroup.add(room);
  }
  setNight(night) {
    this.night = night;
    const k = night ? 0.06 : 1;
    this.hemi.intensity = 0.9 * k + (night ? 0.08 : 0);
    this.sun.intensity = 2.6 * k; this.fill.intensity = 0.5 * k;
    this.scene.background = new THREE.Color(night ? 0x07080c : 0x2a2d33);
    this.renderer.toneMappingExposure = night ? 1.1 : 1.0;
    this.applyEnvIntensity();
  }
  applyEnvIntensity() {
    const k = this.night ? 0.05 : 1;
    this.scene.traverse(o => {
      const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
      for (const m of mats) if ('envMapIntensity' in m && m.envMapIntensity !== k) { m.envMapIntensity = k; m.needsUpdate = true; }
    });
  }
  // ---- picking ----
  pointerRay(x, y) {
    const r = this.canvas.getBoundingClientRect();
    const nd = new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(nd, this.camera);
    return this.raycaster;
  }
  pick(x, y) {
    const rc = this.pointerRay(x, y);
    const hits = rc.intersectObjects([this.bot, ...this.objectMeshes.values()], true);
    for (const h of hits) {
      let o = h.object;
      while (o) { if (o === this.bot) return { kind: 'bot' }; if (o.userData.obj) return { kind: 'obj', obj: o.userData.obj }; o = o.parent; }
    }
    return null;
  }
  planeHit(x, y) {
    const rc = this.pointerRay(x, y);
    const p = new THREE.Vector3();
    return rc.ray.intersectPlane(this.plane, p) ? { x: p.x, z: p.z } : null;
  }
  setCameraMode(m) { this.cameraMode = m; this.orbit.panEnabled = m === 'free'; if (m === 'free') this.orbit.target.copy(this.freeTarget || this.orbit.target); }
  cycleCamera() { const i = (this.modes.indexOf(this.cameraMode) + 1) % this.modes.length; this.setCameraMode(this.modes[i]); return this.cameraMode; }

  // ---- per frame ----
  update(sim, dt, opts = {}) {
    if (this.lost) return;
    const b = sim.bot, r = this.refs;
    this.bot.position.set(b.x, b.fall ? b.fall.y : 0, b.z);
    this.bot.rotation.set(b.fall ? b.fall.pitch : 0, b.heading, b.fall ? b.fall.roll : 0, 'YXZ');
    r.body.rotation.x = b.pitch;
    r.wheels[0].rotation.x = -b.angL; r.wheels[1].rotation.x = -b.angR;
    r.caster.rotation.y = b.casterYaw;
    // lights
    for (let i = 0; i < 2; i++) {
      const [cr, cg, cb] = b.headlights[i];
      const col = new THREE.Color(cr / 255, cg / 255, cb / 255);
      const inten = Math.max(cr, cg, cb) / 255;
      r.headlights[i].mat.emissive.copy(col); r.headlights[i].mat.emissiveIntensity = 2.2 * inten;
      r.headLights[i].color.copy(col); r.headLights[i].intensity = 0.18 * inten;
      const [rr, rg, rb] = b.rainbow[i];
      const rc = new THREE.Color(rr / 255, rg / 255, rb / 255), ri = Math.max(rr, rg, rb) / 255;
      r.rainbow[i].material.emissive.copy(rc); r.rainbow[i].material.emissiveIntensity = 2.5 * ri;
      r.rainbowLights[i].color.copy(rc); r.rainbowLights[i].intensity = 0.1 * ri;
    }
    // objects
    for (const o of sim.world.objects) {
      const m = this.objectMeshes.get(o.id); if (!m) continue;
      m.position.set(o.x, o.y || 0, o.z); m.rotation.y = o.yaw || 0;
      if (m.userData.ball) { m.userData.ball.rotation.x = o.roll || 0; }
      if (m.userData.lamp) {
        const on = sim.lampOn && !o.fallen;
        const L = m.userData.lamp;
        L.spot.intensity = on ? (this.night ? 5 : 3) : 0; L.glow.intensity = on ? (this.night ? 0.5 : 0.2) : 0;
        L.bulbMat.emissiveIntensity = on ? 3 : 0;
        // aim the lamp head toward the arena centre
        L.head.rotation.y = Math.atan2(o.z, -o.x);
      }
    }
    // sonar beam visual
    if (opts.showSonar && !b.fall) {
      const o = b.local(0, BOT.sonar.z);
      const d = Math.max(0.03, Math.min(1.2, (opts.sonarCm || 0) > 0 ? opts.sonarCm / 100 : 0.9));
      this.sonarBeam.visible = true;
      this.sonarBeam.position.set(o.x, BOT.sonar.y, o.z); this.sonarBeam.rotation.set(b.pitch, b.heading, 0, 'YXZ');
      this.sonarBeam.scale.set(d * Math.tan(7.5 * DEG), d * Math.tan(7.5 * DEG), d);
      this.sonarBeam.material.opacity = (opts.sonarCm || 0) > 0 ? 0.16 : 0.06;
    } else this.sonarBeam.visible = false;
    // trail
    if (this.trailLine) {
      const pos = this.trailLine.geometry.attributes.position;
      const n = Math.min(600, b.trail.length);
      for (let i = 0; i < n; i++) pos.setXYZ(i, b.trail[i].x, 0.003, b.trail[i].z);
      pos.needsUpdate = true; this.trailLine.geometry.setDrawRange(0, opts.showTrail ? n : 0);
    }
    // camera
    const target = new THREE.Vector3(b.x, (b.fall ? b.fall.y : 0) + 0.03, b.z);
    const lerp = 1 - Math.exp(-dt * 6);
    if (this.cameraMode === 'follow') { this.orbit.target.lerp(target, lerp); this.orbit.apply(); }
    else if (this.cameraMode === 'free') { this.orbit.apply(); this.freeTarget = this.orbit.target.clone(); }
    else if (this.cameraMode === 'top') {
      this.orbit.target.lerp(target, lerp);
      const d = this.orbit.dist;
      this.camera.position.lerp(new THREE.Vector3(b.x, d, b.z + 0.0001), lerp); this.camera.lookAt(this.orbit.target);
    } else if (this.cameraMode === 'chase') {
      const f = b.forward();
      const d = Math.max(0.3, this.orbit.dist);
      const want = new THREE.Vector3(b.x - f.x * d, 0.25 + d * 0.35, b.z - f.z * d);
      this.chasePos.lerp(want, 1 - Math.exp(-dt * 3)); this.camera.position.copy(this.chasePos);
      this.camera.lookAt(b.x + f.x * 0.1, 0.03, b.z + f.z * 0.1);
    } else if (this.cameraMode === 'bot') {
      const p = b.local(0, BOT.microbit.z - 0.02); const f = b.forward();
      this.camera.position.set(p.x, 0.052 + (b.fall ? b.fall.y : 0), p.z);
      this.camera.lookAt(p.x + f.x, 0.052 + (b.fall ? b.fall.y : 0) - 0.12 - b.pitch * 0.8, p.z + f.z);
    }
    this.sun.target.position.set(b.x, 0, b.z); this.sun.position.set(b.x + 1.4, 2.6, b.z + 1.1);
    this.renderer.render(this.scene, this.camera);
  }
}
