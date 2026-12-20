// 2D top-down fallback view, used when WebGL is unavailable. Same interface as View.
import { BOT } from '../sim/physics.js';

export class FlatView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = null; this.floorMap = null;
    this.orbit = { target: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; }, lerp() {}, copy() {}, clone() { return { ...this }; } }, dist: 1.0, azimuth: 0, polar: 0, panEnabled: false,
      dragging: false, onDown: (e) => { this.orbit.dragging = true; this.orbit.lx = e.clientX; this.orbit.ly = e.clientY; },
      onMove: (e) => { if (!this.orbit.dragging) return false; const s = this.scale(); this.pan.x -= (e.clientX - this.orbit.lx) / s; this.pan.z -= (e.clientY - this.orbit.ly) / s; this.orbit.lx = e.clientX; this.orbit.ly = e.clientY; this.cameraMode = 'free'; return true; },
      onUp: () => { this.orbit.dragging = false; }, onWheel: (e) => { this.orbit.dist = Math.max(0.15, Math.min(6, this.orbit.dist * Math.exp(e.deltaY * 0.0012))); } };
    this.pan = { x: 0, z: 0 };
    this.cameraMode = 'follow'; this.modes = ['follow', 'free'];
    this.ledTex = { draw() {} }; this.remoteLedTex = { draw() {} };
    this.objectMeshes = new Map();
    this.night = false; this.quality = 'lite';
    this.is2D = true;
  }
  resize() { const w = this.canvas.clientWidth || 800, h = this.canvas.clientHeight || 600; const r = Math.min(window.devicePixelRatio || 1, 2); this.canvas.width = w * r; this.canvas.height = h * r; this.dpr = r; }
  setWorld(world, floorMap) { this.world = world; this.floorMap = floorMap; this.orbit.dist = world.surface.kind === 'desk' ? 0.8 : 1.6; this.pan = { x: 0, z: 0 }; }
  setNight(n) { this.night = n; }
  setQuality() {}
  setCameraMode(m) { this.cameraMode = m; if (m === 'follow') this.pan = { x: 0, z: 0 }; }
  cycleCamera() { this.setCameraMode(this.cameraMode === 'follow' ? 'free' : 'follow'); return this.cameraMode; }
  scale() { return (this.canvas.height / this.dpr) / (this.orbit.dist * 1.2); }
  centre() { const b = this.simRef?.bot; const c = this.cameraMode === 'follow' && b ? { x: b.x, z: b.z } : (this.freeCentre || { x: 0, z: 0 }); return { x: c.x + this.pan.x, z: c.z + this.pan.z }; }
  toScreen(x, z) { const s = this.scale(), c = this.centre(); return { x: (this.canvas.width / this.dpr) / 2 + (x - c.x) * s, y: (this.canvas.height / this.dpr) / 2 + (z - c.z) * s }; }
  planeHit(px, py) { const r = this.canvas.getBoundingClientRect(); const s = this.scale(), c = this.centre(); return { x: c.x + (px - r.left - r.width / 2) / s, z: c.z + (py - r.top - r.height / 2) / s }; }
  pick(px, py) {
    const p = this.planeHit(px, py); const b = this.simRef?.bot;
    if (b && Math.hypot(p.x - b.x, p.z - b.z) < BOT.bodyR * 1.3) return { kind: 'bot' };
    for (const o of this.world.objects) { const r = o.r || Math.max(o.w, o.d) / 2 + 0.01; if (Math.hypot(p.x - o.x, p.z - o.z) < r) return { kind: 'obj', obj: o }; }
    return null;
  }
  update(sim, dt, opts = {}) {
    this.simRef = sim;
    if (this.cameraMode === 'follow') this.freeCentre = { x: sim.bot.x, z: sim.bot.z };
    const ctx = this.ctx, W = this.canvas.width / this.dpr, H = this.canvas.height / this.dpr;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = this.night ? '#15171c' : '#3a3d44'; ctx.fillRect(0, 0, W, H);
    const s = this.scale(), c = this.centre();
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-c.x, -c.z);
    const S = this.world.surface;
    ctx.fillStyle = S.kind === 'desk' ? '#a07447' : '#c9a57a'; ctx.fillRect(-S.w / 2, -S.d / 2, S.w, S.d);
    if (this.floorMap?.canvas) { const m = this.world.mat; ctx.drawImage(this.floorMap.canvas, m.x - m.w / 2, m.z - m.d / 2, m.w, m.d); }
    if (this.night) { ctx.fillStyle = 'rgba(0,0,20,0.55)'; ctx.fillRect(-S.w / 2, -S.d / 2, S.w, S.d); }
    ctx.lineWidth = 0.004;
    for (const o of this.world.objects) {
      if (o.fallen) continue;
      ctx.save(); ctx.translate(o.x, o.z); ctx.rotate(-(o.yaw || 0));
      if (o.type === 'box' || o.type === 'wall') { ctx.fillStyle = o.hand ? '#e6b89c' : (o.color || '#b98a53'); ctx.fillRect(-o.w / 2, -o.d / 2, o.w, o.d); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.strokeRect(-o.w / 2, -o.d / 2, o.w, o.d); }
      else if (o.type === 'tunnel') { const t = o.wallT || 0.012; ctx.fillStyle = 'rgba(198,154,98,0.85)'; ctx.fillRect(-o.w / 2 - t, -o.d / 2, o.w + 2 * t, o.d); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-o.w / 2, -o.d / 2, o.w, o.d); }
      else if (o.type === 'lamp') { ctx.fillStyle = sim.lampOn ? 'rgba(255,220,120,0.35)' : 'rgba(0,0,0,0.1)'; ctx.beginPath(); ctx.arc(0, 0, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2b2f36'; ctx.beginPath(); ctx.arc(0, 0, o.r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = sim.lampOn ? '#ffe9a8' : '#777'; ctx.beginPath(); ctx.arc(0, 0, o.r * 0.5, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillStyle = o.color || '#888'; ctx.beginPath(); ctx.arc(0, 0, o.r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke(); }
      ctx.restore();
    }
    const b = sim.bot;
    if (opts.showTrail && b.trail.length > 1) { ctx.strokeStyle = 'rgba(95,212,255,0.6)'; ctx.lineWidth = 0.003; ctx.beginPath(); b.trail.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.stroke(); }
    // sonar beam
    if (opts.showSonar && !b.fall) {
      const o = b.local(0, BOT.sonar.z); const d = (opts.sonarCm || 0) > 0 ? opts.sonarCm / 100 : 0.9;
      ctx.save(); ctx.translate(o.x, o.z); ctx.rotate(-b.heading);
      ctx.fillStyle = (opts.sonarCm || 0) > 0 ? 'rgba(95,212,255,0.25)' : 'rgba(95,212,255,0.1)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-Math.tan(7.5 * Math.PI / 180) * d, -d); ctx.lineTo(Math.tan(7.5 * Math.PI / 180) * d, -d); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    // bot
    ctx.save(); ctx.translate(b.x, b.z); ctx.rotate(-b.heading); if (b.fall) ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#1a4fa3'; ctx.beginPath(); ctx.arc(0, 0, BOT.boardR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111'; for (const sx of [-1, 1]) ctx.fillRect(sx * BOT.track / 2 - 0.0095, BOT.axleZ - BOT.wheelR, 0.019, BOT.wheelR * 2);
    ctx.fillStyle = '#222'; ctx.fillRect(-0.026, -0.006, 0.052, 0.004);
    ctx.fillStyle = '#eee'; ctx.fillRect(-0.02, -0.04, 0.04, 0.012);
    for (const [i, sx] of [[0, -1], [1, 1]]) { const h = b.headlights[i]; if (Math.max(...h) > 0) { ctx.fillStyle = `rgb(${h.map(v => v | 0).join(',')})`; ctx.beginPath(); ctx.arc(sx * 0.03, -0.03, 0.006, 0, Math.PI * 2); ctx.fill(); } }
    for (const [i, sx] of [[0, 1], [1, -1]]) { const h = b.rainbow[i]; if (Math.max(...h) > 0) { ctx.fillStyle = `rgb(${h.map(v => v | 0).join(',')})`; ctx.beginPath(); ctx.arc(sx * 0.0365, -0.004, 0.006, 0, Math.PI * 2); ctx.fill(); } }
    for (const [i, sp] of BOT.sensors.entries()) { ctx.fillStyle = (i === 0 ? sim.lineLeft() : sim.lineRight()) ? '#5fd4ff' : '#fff'; ctx.beginPath(); ctx.arc(sp.x, sp.z, 0.003, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '12px system-ui, sans-serif'; ctx.fillText('2D view (WebGL unavailable). Drag to pan, wheel to zoom, C to follow.', 12, 18);
  }
}
