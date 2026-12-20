// 2D rigid-ish simulation of the Cutebot on a plane (y = 0), plus sensors.
// Units: metres, seconds, radians. Heading theta: forward = (-sin t, -cos t) in (x, z),
// matching three.js Object3D.rotation.y = theta (local -Z is the bot's nose).

export const BOT = {
  wheelR: 0.0215,        // 43 mm wheels
  track: 0.094,          // wheel centre to wheel centre
  axleZ: 0.008,          // axle sits slightly behind the board centre (+Z = rear)
  casterZ: -0.034,
  boardR: 0.0428,        // 85.68 mm board
  bodyR: 0.050,          // collision circle
  sensors: [{ x: -0.009, z: -0.029 }, { x: 0.009, z: -0.029 }],   // line probes (left, right), under the board
  sonar: { z: -0.030, y: 0.035 },
  microbit: { z: -0.006, y: 0.036 },
  rpmMax: 260,           // loaded N20 300 RPM motor at 100 %
  deadband: 9,           // % below which the motor stalls
  tau: 0.13,             // motor/drive-train lag (s)
  mass: 0.165,
};

export const rand = (a, b) => a + Math.random() * (b - a);

export class Bot {
  constructor() {
    this.x = 0; this.z = 0; this.heading = 0;
    this.v = 0; this.w = 0; this.lastV = 0; this.accelF = 0; this.accelL = 0;
    this.wL = 0; this.wR = 0;           // wheel angular velocity (rad/s)
    this.cmdL = 0; this.cmdR = 0;       // commanded % (-100..100)
    this.angL = 0; this.angR = 0;       // wheel rotation for rendering
    this.pitch = 0; this.pitchV = 0;    // wheelie / nose dip
    this.casterYaw = 0;
    this.manual = null;                 // {l, r} overrides the program
    this.imbalance = 0.985;             // right motor slightly weaker, like a real bot
    this.headlights = [[0, 0, 0], [0, 0, 0]];   // 0 = left, 1 = right
    this.rainbow = [[0, 0, 0], [0, 0, 0]];      // 0 = right (P15 index 0 per the wiki), 1 = left
    this.servo = [90, 90];
    this.fall = null;                   // {vy, y, pitch, roll, t}
    this.programDevice = null;
    this.lastCmdTime = 0;
    this.trail = [];
    this.servoListeners = [];
  }
  setMotors(l, r, dev) {
    this.cmdL = l; this.cmdR = r; this.programDevice = dev || null;
  }
  setHeadlight(i, r, g, b) { this.headlights[i] = [r, g, b]; }
  setRainbow(buf, brightness = 255) {
    const k = brightness / 255;
    for (let i = 0; i < 2; i++) {
      const c = buf[i] | 0;
      this.rainbow[i] = [((c >> 16) & 255) * k, ((c >> 8) & 255) * k, (c & 255) * k];
    }
  }
  setServo(i, a) { this.servo[i & 1] = a; }
  detachProgram(dev) { if (this.programDevice === dev) { this.cmdL = this.cmdR = 0; } }

  forward() { return { x: -Math.sin(this.heading), z: -Math.cos(this.heading) }; }
  right() { return { x: Math.cos(this.heading), z: -Math.sin(this.heading) }; }
  local(lx, lz) { // local (x right, z back) -> world
    const c = Math.cos(this.heading), s = Math.sin(this.heading);
    return { x: this.x + lx * c + lz * s, z: this.z - lx * s + lz * c };
  }
  place(x, z, heading) {
    this.x = x; this.z = z; this.heading = heading;
    this.v = this.w = this.wL = this.wR = 0; this.pitch = this.pitchV = 0; this.fall = null; this.trail = [];
  }

  stepMotors(dt) {
    const wmax = BOT.rpmMax * 2 * Math.PI / 60;
    const cmd = this.manual ? this.manual : { l: this.cmdL, r: this.cmdR };
    const target = (pct, scale) => {
      const p = Math.max(-100, Math.min(100, pct));
      if (Math.abs(p) < BOT.deadband) return 0;
      // PWM to speed: roughly linear above the deadband
      return Math.sign(p) * wmax * scale * (Math.abs(p) - BOT.deadband * 0.5) / (100 - BOT.deadband * 0.5);
    };
    const tL = target(cmd.l, 1), tR = target(cmd.r, this.imbalance);
    const k = 1 - Math.exp(-dt / BOT.tau);
    this.wL += (tL - this.wL) * k;
    this.wR += (tR - this.wR) * k;
  }

  stepKinematics(dt) {
    const r = BOT.wheelR;
    const v = r * (this.wL + this.wR) / 2;
    const w = r * (this.wR - this.wL) / BOT.track;
    // Wheel slip: a tiny bit of noise so straight lines are not perfectly straight.
    const slip = 1 + (Math.random() - 0.5) * 0.01;
    this.heading += w * dt * slip;
    const f = this.forward();
    this.x += f.x * v * dt;
    this.z += f.z * v * dt;
    this.accelF = (v - this.lastV) / Math.max(dt, 1e-4);
    this.accelL = v * w;
    this.lastV = v;
    this.v = v; this.w = w;
    this.angL += this.wL * dt; this.angR += this.wR * dt;
    // caster swivels toward the direction of travel at its mounting point
    const casterVel = { x: f.x * v + (-f.z) * w * BOT.casterZ * -1, z: f.z * v + f.x * w * BOT.casterZ * -1 };
    if (Math.hypot(casterVel.x, casterVel.z) > 0.01) {
      const target = Math.atan2(-casterVel.x, -casterVel.z) - this.heading;
      let d = target - this.casterYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.casterYaw += d * Math.min(1, dt * 12);
    }
    // Pitch: strong forward acceleration lifts the nose (the universal wheel leaves the ground),
    // braking dips it. Simple spring-damper about the rear axle.
    // only a hard launch (more than ~1.5 m/s²) lifts the nose; braking dips it slightly
    const aF = Math.max(-6, Math.min(6, this.accelF));
    const lift = aF > 0 ? Math.min(0.5, Math.max(0, aF - 1.2) * 0.25) : Math.max(-0.06, aF * 0.012);
    const spring = 60, damp = 9;
    const a = spring * (lift - this.pitch) - damp * this.pitchV;
    this.pitchV += a * dt;
    this.pitch += this.pitchV * dt;
    if (this.pitch < -0.06) { this.pitch = -0.06; this.pitchV = 0; }
    if (this.pitch > 0.45) { this.pitch = 0.45; this.pitchV = 0; }
  }

  stepFall(dt) {
    const f = this.fall;
    f.t += dt;
    f.vy -= 9.81 * dt;
    f.y += f.vy * dt;
    f.pitch += f.pitchV * dt;
    f.roll += f.rollV * dt;
    this.x += f.vx * dt; this.z += f.vz * dt;
    if (f.y <= f.floorY) { f.y = f.floorY; f.vy = 0; f.vx *= 0.7; f.vz *= 0.7; f.pitchV *= 0.4; f.rollV *= 0.4; f.landed = true; }
  }

  // micro:bit accelerometer, mg. Board is mounted vertically facing forward.
  accel() {
    const g = 1024;
    const pitch = this.pitch + (this.fall ? this.fall.pitch : 0);
    const roll = this.fall ? this.fall.roll : 0;
    const aF = this.accelF / 9.81 * g, aL = this.accelL / 9.81 * g;
    return {
      x: Math.round(aL + Math.sin(roll) * g),
      y: Math.round(-g * Math.cos(pitch) * Math.cos(roll) + aF * 0.3),
      z: Math.round(-g * Math.sin(pitch) - aF),
    };
  }
}

// ---------- collision shapes ----------
// Each world object yields zero or more colliders: {kind:'box', x, z, yaw, hw, hd, obj} or {kind:'circle', x, z, r, obj}
export function collidersOf(o) {
  if (o.type === 'box' || o.type === 'wall') return [{ kind: 'box', x: o.x, z: o.z, yaw: o.yaw || 0, hw: o.w / 2, hd: o.d / 2, obj: o }];
  if (o.type === 'cylinder' || o.type === 'ball') return [{ kind: 'circle', x: o.x, z: o.z, r: o.r, obj: o }];
  if (o.type === 'lamp') return [{ kind: 'circle', x: o.x, z: o.z, r: o.r || 0.07, obj: o }];
  if (o.type === 'tunnel') {
    const yaw = o.yaw || 0, c = Math.cos(yaw), s = Math.sin(yaw);
    const t = o.wallT || 0.012, off = o.w / 2 + t / 2;
    // side walls at local x = +-off (local x is along the tunnel's width, z along its length)
    return [-1, 1].map(sg => ({ kind: 'box', x: o.x + sg * off * c, z: o.z - sg * off * s, yaw, hw: t / 2, hd: o.d / 2, obj: o, isTunnelWall: true }));
  }
  return [];
}

function toLocal(c, px, pz) {
  const dx = px - c.x, dz = pz - c.z;
  const co = Math.cos(c.yaw), si = Math.sin(c.yaw);
  // rotation.y = yaw maps local (lx, lz) to world (lx*co + lz*si, -lx*si + lz*co); invert:
  return { x: dx * co - dz * si, z: dx * si + dz * co };
}
function toWorldDir(c, lx, lz) {
  const co = Math.cos(c.yaw), si = Math.sin(c.yaw);
  return { x: lx * co + lz * si, z: -lx * si + lz * co };
}

// Push a circle (px,pz,r) out of a collider. Returns {x,z} correction or null.
export function circleVsCollider(px, pz, r, c) {
  if (c.kind === 'circle') {
    const dx = px - c.x, dz = pz - c.z, d = Math.hypot(dx, dz), min = r + c.r;
    if (d >= min) return null;
    if (d < 1e-6) return { x: min, z: 0 };
    return { x: dx / d * (min - d), z: dz / d * (min - d) };
  }
  const l = toLocal(c, px, pz);
  const qx = Math.max(-c.hw, Math.min(c.hw, l.x)), qz = Math.max(-c.hd, Math.min(c.hd, l.z));
  const dx = l.x - qx, dz = l.z - qz, d = Math.hypot(dx, dz);
  if (d >= r) return null;
  let n;
  if (d < 1e-6) {
    // centre inside the box: push out along the nearest face
    const px2 = c.hw - Math.abs(l.x), pz2 = c.hd - Math.abs(l.z);
    n = px2 < pz2 ? { x: Math.sign(l.x) || 1, z: 0, depth: px2 + r } : { x: 0, z: Math.sign(l.z) || 1, depth: pz2 + r };
  } else n = { x: dx / d, z: dz / d, depth: r - d };
  const wd = toWorldDir(c, n.x, n.z);
  return { x: wd.x * n.depth, z: wd.z * n.depth };
}

// Ray (ox,oz) dir (dx,dz) unit vs collider; returns distance or Infinity.
export function rayVsCollider(ox, oz, dx, dz, c) {
  if (c.kind === 'circle') {
    const fx = ox - c.x, fz = oz - c.z;
    const b = 2 * (fx * dx + fz * dz), cc = fx * fx + fz * fz - c.r * c.r;
    const disc = b * b - 4 * cc;
    if (disc < 0) return Infinity;
    const t = (-b - Math.sqrt(disc)) / 2;
    return t > 0 ? t : Infinity;
  }
  const lo = toLocal(c, ox, oz);
  const co = Math.cos(c.yaw), si = Math.sin(c.yaw);
  const ld = { x: dx * co - dz * si, z: dx * si + dz * co };
  let tmin = 0, tmax = Infinity;
  for (const [p, d, h] of [[lo.x, ld.x, c.hw], [lo.z, ld.z, c.hd]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) return Infinity; continue; }
    let t1 = (-h - p) / d, t2 = (h - p) / d;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return Infinity;
  }
  return tmin > 0 ? tmin : (tmax > 0 ? 0 : Infinity);
}

// ---------- the simulation ----------
export class Sim {
  constructor() {
    this.bot = new Bot();
    this.world = null;
    this.floorMap = null;
    this.time = 0;           // seconds
    this.night = false;
    this.lampOn = true;
    this.ambientDay = 140;
    this.ambientNight = 12;
    this.sonarNoise = true;
    this.events = [];        // {type, text}
    this.balls = [];
  }
  setWorld(world, floorMap) {
    this.world = world; this.floorMap = floorMap;
    this.night = !!world.nightDefault;
    this.lampOn = world.objects.some(o => o.type === 'lamp' && o.on !== false);
    for (const o of world.objects) {
      // xd/zd/yawd are the world's pristine positions; x0/z0/yaw0 are where Reset puts things (a case may override them)
      o.xd ??= o.x; o.zd ??= o.z; o.yawd ??= (o.yaw || 0);
      o.x = o.x0 = o.xd; o.z = o.z0 = o.zd; o.yaw = o.yaw0 = o.yawd;
      o.vx = o.vz = 0; o.fallen = false; o.falling = false; o.y = 0;
    }
    this.spawn(world.spawns.default);
  }
  resetObjects() {
    for (const o of this.world.objects) { o.x = o.x0; o.z = o.z0; o.yaw = o.yaw0; o.vx = o.vz = 0; o.fallen = false; o.y = 0; }
  }
  spawn(sp) {
    const s = sp || this.world.spawns.default;
    this.bot.place(s.x, s.z, s.heading);
  }
  colliders() {
    const out = [];
    for (const o of this.world.objects) if (!o.fallen) out.push(...collidersOf(o));
    if (this.world.surface.walls) {
      const { w, d } = this.world.surface, t = 0.05;
      out.push({ kind: 'box', x: 0, z: -d / 2 - t / 2, yaw: 0, hw: w / 2 + t, hd: t / 2, obj: null });
      out.push({ kind: 'box', x: 0, z: d / 2 + t / 2, yaw: 0, hw: w / 2 + t, hd: t / 2, obj: null });
      out.push({ kind: 'box', x: -w / 2 - t / 2, z: 0, yaw: 0, hw: t / 2, hd: d / 2 + t, obj: null });
      out.push({ kind: 'box', x: w / 2 + t / 2, z: 0, yaw: 0, hw: t / 2, hd: d / 2 + t, obj: null });
    }
    return out;
  }
  onSurface(x, z, margin = 0) {
    const { w, d, edges } = this.world.surface;
    if (!edges) return true;
    return Math.abs(x) <= w / 2 - margin && Math.abs(z) <= d / 2 - margin;
  }
  floorDark(x, z) {
    if (!this.onSurface(x, z)) return true;         // nothing under the probe
    return this.floorMap ? this.floorMap.isDark(x, z) : false;
  }
  lineLeft() { return this.probeDark(0); }
  lineRight() { return this.probeDark(1); }
  probeDark(i) {
    const b = this.bot;
    if (b.fall) return true;
    if (b.pitch > 0.12) return true;                 // nose lifted: probes see nothing
    const p = b.local(BOT.sensors[i].x, BOT.sensors[i].z);
    return this.floorDark(p.x, p.z);
  }
  sonarCm(maxCm = 500) {
    const b = this.bot;
    if (b.fall) return 0;
    const o = b.local(0, BOT.sonar.z);
    const cols = this.colliders();
    let best = Infinity;
    const base = b.heading;
    for (let i = -4; i <= 4; i++) {
      const a = base + i * (7.5 * Math.PI / 180) / 4;
      const dx = -Math.sin(a), dz = -Math.cos(a);
      for (const c of cols) {
        if (c.obj && c.obj.type === 'ball' && c.obj.r < 0.02) continue; // too small/low to echo
        const t = rayVsCollider(o.x, o.z, dx, dz, c);
        if (t < best) best = t;
      }
    }
    if (!Number.isFinite(best)) return 0;
    let cm = best * 100;
    if (this.sonarNoise) cm += (Math.random() - 0.5) * 0.8;
    if (cm < 2 || cm > Math.min(400, maxCm)) return 0;
    return Math.max(0, cm);
  }
  // Light reaching the micro:bit's LED matrix (it doubles as the light sensor), 0..255.
  lightLevel() {
    const b = this.bot;
    const p = b.local(0, BOT.microbit.z);
    const f = b.forward();
    let ambient = this.night ? this.ambientNight : this.ambientDay;
    let inTunnel = false;
    for (const o of this.world.objects) {
      if (o.type !== 'tunnel') continue;
      const l = toLocal({ x: o.x, z: o.z, yaw: o.yaw || 0 }, p.x, p.z);
      if (Math.abs(l.x) < o.w / 2 && Math.abs(l.z) < o.d / 2) { inTunnel = true; ambient *= 0.03; }
    }
    let lamp = 0;
    if (this.lampOn) {
      for (const o of this.world.objects) {
        if (o.type !== 'lamp' || o.fallen) continue;
        const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz);
        if (d < 1e-3) continue;
        const cos = (dx * f.x + dz * f.z) / d;
        const facing = Math.max(0, cos);
        const falloff = 1 / (1 + Math.pow(d / 0.7, 2));
        lamp += 250 * Math.pow(facing, 1.6) * falloff * (inTunnel ? 0.15 : 1);
      }
    }
    return Math.max(0, Math.min(255, ambient + lamp + (Math.random() - 0.5) * 2));
  }

  step(dt) {
    const b = this.bot;
    this.time += dt;
    if (b.fall) { b.stepFall(dt); this.stepObjects(dt); return; }
    b.stepMotors(dt);
    b.stepKinematics(dt);
    // collisions with objects
    const cols = this.colliders();
    for (let iter = 0; iter < 2; iter++) {
      for (const c of cols) {
        const push = circleVsCollider(b.x, b.z, BOT.bodyR, c);
        if (!push) continue;
        const o = c.obj;
        if (o && o.type === 'ball') {
          // shove the ball
          const d = Math.hypot(push.x, push.z) || 1;
          o.vx -= push.x / d * Math.max(0.05, Math.abs(b.v)) * 1.1;
          o.vz -= push.z / d * Math.max(0.05, Math.abs(b.v)) * 1.1;
          o.x -= push.x * 0.6; o.z -= push.z * 0.6;
          b.x += push.x * 0.4; b.z += push.z * 0.4;
        } else if (o && o.movable && o.mass && o.mass < 0.2) {
          // light boxes get nudged
          o.x -= push.x * 0.5; o.z -= push.z * 0.5;
          b.x += push.x * 0.5; b.z += push.z * 0.5;
          b.wL *= 0.7; b.wR *= 0.7;
        } else {
          b.x += push.x; b.z += push.z;
          b.wL *= 0.4; b.wR *= 0.4;   // wheels stall against the obstacle
        }
      }
    }
    // table edge
    if (this.world.surface.edges) {
      const caster = b.local(0, BOT.casterZ);
      const com = b.local(0, 0.012);   // the battery pack puts the centre of mass just behind the axle
      if (!this.onSurface(com.x, com.z, -0.015)) {
        const f = b.forward();
        b.fall = { y: 0, vy: 0, vx: f.x * b.v, vz: f.z * b.v, pitch: 0, roll: 0, pitchV: -5 * Math.sign(b.v || 1), rollV: (Math.random() - 0.5) * 3, t: 0, floorY: this.world.surface.floorY ?? -0.74, landed: false };
        this.events.push({ type: 'fall', text: 'The Cutebot drove off the edge of the table.' });
      } else if (!this.onSurface(caster.x, caster.z)) {
        b.pitch = Math.min(b.pitch, -0.04); // nose dips over the edge
      }
    }
    this.stepObjects(dt);
    // trail for the HUD
    if (!this.trailTick || this.time - this.trailTick > 0.05) {
      this.trailTick = this.time;
      b.trail.push({ x: b.x, z: b.z });
      if (b.trail.length > 600) b.trail.shift();
    }
  }
  stepObjects(dt) {
    const cols = this.colliders();
    for (const o of this.world.objects) {
      if (o.type !== 'ball' || o.fallen) continue;
      if (o.falling) { o.vy = (o.vy || 0) - 9.81 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.z += o.vz * dt; if (o.y < (this.world.surface.floorY ?? -0.74) + o.r) { o.y = (this.world.surface.floorY ?? -0.74) + o.r; o.vy = 0; o.vx *= 0.9; o.vz *= 0.9; } continue; }
      const sp = Math.hypot(o.vx, o.vz);
      if (sp < 1e-3) { o.vx = o.vz = 0; continue; }
      o.x += o.vx * dt; o.z += o.vz * dt;
      o.roll = (o.roll || 0) + sp * dt / o.r;
      const dec = Math.max(0, sp - 0.25 * dt) / sp;
      o.vx *= dec; o.vz *= dec;
      for (const c of cols) {
        if (c.obj === o) continue;
        const push = circleVsCollider(o.x, o.z, o.r, c);
        if (!push) continue;
        o.x += push.x; o.z += push.z;
        const d = Math.hypot(push.x, push.z) || 1, nx = push.x / d, nz = push.z / d;
        const vn = o.vx * nx + o.vz * nz;
        if (vn < 0) { o.vx -= 1.6 * vn * nx; o.vz -= 1.6 * vn * nz; }
      }
      if (this.world.surface.edges && !this.onSurface(o.x, o.z, -o.r * 0.5)) { o.falling = true; o.vy = 0; o.y = o.r; }
    }
  }
}
