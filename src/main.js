import { FlatView } from './view/flat.js';
import { Sim } from './sim/physics.js';
import { WORLDS, getWorld, buildFloorMap } from './sim/worlds.js';
import { Scheduler, macroYield } from './runtime/scheduler.js';
import { Device } from './runtime/device.js';
import { RadioBus, Audio } from './runtime/bus.js';
import { Input } from './input.js';
import { PRESETS, getPreset } from './cases.js';
import { IR_KEY_NAMES } from './runtime/api.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- core objects ----------
const sim = new Sim();
const sched = new Scheduler();
const radio = new RadioBus();
const audio = new Audio();
const input = new Input();
// The 3D view is loaded on demand; if WebGL fails (or is lost) the 2D view takes over.
let view = null;
let viewKind = 'none';
async function make3DView() {
  const { View } = await import('./view/scene.js');
  const v = new View($('c3d'));
  v.onContextLost = () => {
    showToast('The graphics driver lost the WebGL context. Switched to the 2D view; press the "Try 3D again" button in the World tab to retry.', 'warn', 12000);
    use2DView();
  };
  return v;
}
function use2DView() {
  if (view?.dispose) view.dispose();
  const old = $('c3d');
  const fresh = old.cloneNode(false); old.replaceWith(fresh);   // a new canvas: the old one may hold a dead WebGL context
  bindCanvas(fresh);
  view = new FlatView(fresh); viewKind = '2d';
  if (sim.world) { view.setWorld(sim.world, sim.floorMap); view.setNight(sim.night); }
  view.resize();
  $('btnRetry3D').hidden = false; $('camLabel').textContent = view.cameraMode;
}
async function use3DView() {
  try {
    if (view?.dispose) view.dispose();
    const old = $('c3d');
    const fresh = old.cloneNode(false); old.replaceWith(fresh);
    bindCanvas(fresh);
    view = await make3DView(); viewKind = '3d';
    if (sim.world) { view.setWorld(sim.world, sim.floorMap); view.setNight(sim.night); view.orbit.target.set(sim.bot.x, 0.03, sim.bot.z); }
    if (state.quality === 'lite') view.setQuality('lite');
    view.resize();
    $('btnRetry3D').hidden = true;
    return true;
  } catch (e) {
    console.warn('3D view unavailable:', e);
    window.__cutebotDiag?.('3D view unavailable: ' + (e?.message || e) + '. Using the 2D view instead. If WebGL normally works in this browser, reload the page or check chrome://gpu for "Hardware accelerated".');
    use2DView();
    return false;
  }
}

const logLines = [];
function log(dev, text, level = 'info') {
  logLines.push({ t: sched.time, who: dev ? dev.name : 'sim', text, level });
  if (logLines.length > 300) logLines.shift();
  renderConsole();
}

const botAdapter = {
  setMotors: (l, r, dev) => sim.bot.setMotors(l, r, dev),
  setHeadlight: (i, r, g, b) => sim.bot.setHeadlight(i, r, g, b),
  setRainbow: (buf, br) => sim.bot.setRainbow(buf, br),
  setServo: (i, a) => { sim.bot.setServo(i, a); state.servoNote = `S${(i & 1) + 1} = ${Math.round(a)}°`; },
  detachProgram: (dev) => sim.bot.detachProgram(dev),
  lineLeft: () => sim.lineLeft(),
  lineRight: () => sim.lineRight(),
  sonarCm: (max) => { const v = sim.sonarCm(max); state.lastSonar = v; state.lastSonarT = sched.time; return v; },
};
const botDev = new Device('Cutebot', sched, {
  bot: botAdapter, radio, audio, log,
  accel: () => sim.bot.accel(),
  lightLevel: () => sim.lightLevel(),
  compass: () => ((-sim.bot.heading * 180 / Math.PI) % 360 + 360) % 360,
  joystick: () => ({ x: 512, y: 512, buttons: {} }),
  requestRestart: () => setTimeout(() => runPrograms(), 50),
});
const remoteDev = new Device('Remote', sched, {
  bot: null, radio, audio, log,
  accel: () => input.accel(),
  lightLevel: () => (sim.night ? 20 : 150),
  joystick: () => input.joystick(),
});
radio.add(botDev); radio.add(remoteDev);

const state = {
  presetId: 'case08', worldId: 'desk', spawn: 'track', timeScale: 1, paused: false, manual: false,
  showSonar: true, showTrail: true, remoteEnabled: false, lastSonar: 0, lastSonarT: -1, servoNote: '', fellToast: false,
  noRender: /[?&]nodraw/.test(location.search), quality: /[?&]lite/.test(location.search) ? 'lite' : 'high', fpsSamples: [], fpsChecked: false,
};

// ---------- editors ----------
const cmOpts = { mode: { name: 'javascript', typescript: true }, theme: 'cutebot', lineNumbers: true, indentUnit: 4, tabSize: 4, lineWrapping: true, viewportMargin: 30, matchBrackets: true };
const editor = CodeMirror.fromTextArea($('editor'), cmOpts);
const remoteEditor = CodeMirror.fromTextArea($('remoteEditor'), cmOpts);
editor.on('change', () => { state.dirty = true; saveDraftSoon(); });
remoteEditor.on('change', () => { state.dirty = true; saveDraftSoon(); });

// ---------- world ----------
function loadWorld(id, spawn) {
  const world = getWorld(id);
  state.worldId = world.id;
  const fm = buildFloorMap(world);
  sim.setWorld(world, fm);
  view.setWorld(world, fm);
  $('selWorld').value = world.id;
  $('worldBlurb').textContent = world.blurb;
  const sel = $('selSpawn'); sel.innerHTML = '';
  for (const k of Object.keys(world.spawns)) { const o = document.createElement('option'); o.value = k; o.textContent = k; sel.appendChild(o); }
  state.spawn = spawn && world.spawns[spawn] ? spawn : 'default';
  sel.value = state.spawn;
  sim.spawn(world.spawns[state.spawn]);
  view.orbit.azimuth = 0.7; view.orbit.polar = 1.0;
  view.orbit.target.set(sim.bot.x, 0.03, sim.bot.z);
  applyLighting();
  renderObjectList();
}
function applyLighting() {
  view.setNight(sim.night);
  $('btnNight').classList.toggle('on', sim.night);
  $('btnLamp').classList.toggle('on', sim.lampOn);
  $('chkNight').checked = sim.night; $('chkLamp').checked = sim.lampOn;
}

// ---------- programs ----------
function currentCode() { return editor.getValue(); }
function runPrograms() {
  audio.resume();
  const preset = getPreset(state.presetId);
  sim.bot.manual = null;
  sim.bot.cmdL = sim.bot.cmdR = 0;
  sim.bot.headlights = [[0, 0, 0], [0, 0, 0]]; sim.bot.rainbow = [[0, 0, 0], [0, 0, 0]];
  botDev.start(currentCode());
  if (state.remoteEnabled) remoteDev.start(remoteEditor.getValue()); else remoteDev.stop();
  state.running = true;
  state.paused = false;
  if (preset?.manual) setManual(true);
  updateRunUi();
  log(null, `Started ${preset ? preset.title : 'program'}${state.remoteEnabled ? ' (with remote)' : ''}`);
}
function stopPrograms() {
  botDev.stop(); remoteDev.stop();
  sim.bot.cmdL = sim.bot.cmdR = 0;
  state.running = false;
  updateRunUi();
}
function resetAll() {
  stopPrograms();
  sim.resetObjects();
  sim.spawn(sim.world.spawns[state.spawn]);
  sim.events.length = 0; state.fellToast = false; hideToast();
  runPrograms();
}
function updateRunUi() {
  const r = state.running;
  $('btnRun').hidden = r; $('btnStop').hidden = !r;
  $('btnRunProg').textContent = r ? 'Restart' : 'Run';
  document.body.classList.toggle('running', r);
  $('btnPause').textContent = state.paused ? 'Resume' : 'Pause';
  $('btnPause').classList.toggle('on', state.paused);
  $('mbRemote').hidden = !state.remoteEnabled;
}
function setManual(on) {
  state.manual = on;
  $('btnDrive').classList.toggle('on', on);
  if (!on) sim.bot.manual = null;
}

function loadPreset(id, { run = true } = {}) {
  const p = getPreset(id); if (!p) return;
  state.presetId = id;
  editor.setValue(p.code);
  state.remoteEnabled = !!p.remote;
  remoteEditor.setValue(p.remote || '');
  $('remoteWrap').classList.toggle('disabled', !state.remoteEnabled);
  $('btnRemoteAdd').hidden = state.remoteEnabled; $('btnRemoteRemove').hidden = !state.remoteEnabled;
  $('mbRemoteName').textContent = p.remoteName || 'Remote micro:bit';
  $('progName').textContent = p.n ? `Case ${String(p.n).padStart(2, '0')}: ${p.title}` : p.title;
  $('progBlurb').textContent = p.blurb;
  $('progKeys').textContent = p.keys || '';
  loadWorld(p.world, p.spawn);
  if (p.place) for (const [id, pos] of Object.entries(p.place)) { const o = sim.world.objects.find(o => o.id === id); if (o) { o.x = o.x0 = pos.x; o.z = o.z0 = pos.z; if (pos.yaw !== undefined) o.yaw = o.yaw0 = pos.yaw; } }
  sim.night = !!p.night; sim.lampOn = p.lamp !== false; applyLighting();
  setManual(!!p.manual);
  for (const el of document.querySelectorAll('#caseList .case')) el.classList.toggle('active', el.dataset.id === id);
  state.dirty = false;
  stopPrograms();
  if (run) runPrograms();
  saveDraftSoon();
  setTimeout(() => editor.refresh(), 50);
}

// ---------- draft persistence (per viewer) ----------
let draftTimer = null;
function saveDraftSoon() { clearTimeout(draftTimer); draftTimer = setTimeout(saveDraft, 600); }
function saveDraft() {
  try { localStorage.setItem('cutebot.draft', JSON.stringify({ presetId: state.presetId, code: editor.getValue(), remote: remoteEditor.getValue(), remoteEnabled: state.remoteEnabled, worldId: state.worldId, spawn: state.spawn, dirty: state.dirty })); } catch (e) {}
}
function loadDraft() { try { return JSON.parse(localStorage.getItem('cutebot.draft') || 'null'); } catch (e) { return null; } }

// ---------- share codes ----------
function encodeShare() {
  const obj = { v: 1, p: state.presetId, c: editor.getValue(), r: state.remoteEnabled ? remoteEditor.getValue() : null, w: state.worldId, s: state.spawn, n: sim.night, l: sim.lampOn };
  return LZString.compressToEncodedURIComponent(JSON.stringify(obj)).replace(/\+/g, '.').replace(/\$/g, '~');
}
function decodeShare(code) {
  try {
    const raw = LZString.decompressFromEncodedURIComponent(code.trim().replace(/^#?p/, '').replace(/\./g, '+').replace(/~/g, '$'));
    const obj = JSON.parse(raw);
    if (!obj || typeof obj.c !== 'string') return null;
    return obj;
  } catch (e) { return null; }
}
function applyShared(obj) {
  state.presetId = getPreset(obj.p) ? obj.p : 'blank';
  const p = getPreset(state.presetId);
  editor.setValue(obj.c);
  state.remoteEnabled = typeof obj.r === 'string';
  remoteEditor.setValue(obj.r || '');
  $('remoteWrap').classList.toggle('disabled', !state.remoteEnabled);
  $('btnRemoteAdd').hidden = state.remoteEnabled; $('btnRemoteRemove').hidden = !state.remoteEnabled;
  $('progName').textContent = obj.name || `Shared program (based on ${p.title})`;
  $('progBlurb').textContent = ''; $('progKeys').textContent = p.keys || '';
  loadWorld(obj.w, obj.s);
  sim.night = !!obj.n; sim.lampOn = obj.l !== false; applyLighting();
  setManual(false);
  stopPrograms(); runPrograms();
}

// ---------- console ----------
function renderConsole() {
  const el = $('console');
  el.innerHTML = '';
  for (const l of logLines.slice(-120)) {
    const d = document.createElement('div'); d.className = 'log ' + l.level;
    d.textContent = `${(l.t / 1000).toFixed(2)}s ${l.who}: ${l.text}`;
    el.appendChild(d);
  }
  el.scrollTop = el.scrollHeight;
}

// ---------- HUD ----------
const ledCtxBot = $('ledBot').getContext('2d'), ledCtxRemote = $('ledRemote').getContext('2d');
function drawLedPanel(ctx, pix) {
  const s = ctx.canvas.width, cell = s / 5;
  ctx.clearRect(0, 0, s, s);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
    const b = pix[y * 5 + x] / 255;
    ctx.fillStyle = b > 0 ? `rgba(255,${70 + 120 * b | 0},${30 * b | 0},${0.35 + 0.65 * b})` : 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.roundRect(x * cell + cell * 0.2, y * cell + cell * 0.12, cell * 0.6, cell * 0.76, 3); ctx.fill();
  }
}
botDev.display.onChange(d => { drawLedPanel(ledCtxBot, d.pix); view.ledTex.draw(d.pix); });
remoteDev.display.onChange(d => drawLedPanel(ledCtxRemote, d.pix));
drawLedPanel(ledCtxBot, botDev.display.pix); drawLedPanel(ledCtxRemote, remoteDev.display.pix);

const cssRgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
function updateHud() {
  const b = sim.bot;
  const sonarFresh = sched.time - state.lastSonarT < 400;
  const sonar = sonarFresh ? state.lastSonar : sim.sonarCm();
  $('sonarVal').textContent = sonar > 0 ? `${sonar.toFixed(0)} cm` : 'no echo';
  $('sonarBar').style.width = `${clamp(sonar / 100, 0, 1) * 100}%`;
  const L = sim.lineLeft(), R = sim.lineRight();
  $('lineL').classList.toggle('dark', L); $('lineR').classList.toggle('dark', R);
  $('lineState').textContent = `${L ? '●' : '◌'} ${R ? '●' : '◌'}`;
  const light = sim.lightLevel();
  $('lightVal').textContent = light.toFixed(0); $('lightBar').style.width = `${light / 255 * 100}%`;
  const cmd = b.manual || { l: b.cmdL, r: b.cmdR };
  $('wheelL').textContent = `${Math.round(cmd.l)}%`; $('wheelR').textContent = `${Math.round(cmd.r)}%`;
  for (const [id, v] of [['wheelLBar', cmd.l], ['wheelRBar', cmd.r]]) { const el = $(id); el.style.width = `${Math.abs(v) / 2}%`; el.style.left = v >= 0 ? '50%' : `${50 - Math.abs(v) / 2}%`; el.classList.toggle('neg', v < 0); }
  $('speedVal').textContent = `${Math.abs(b.v).toFixed(2)} m/s`;
  $('hlL').style.background = cssRgb(b.headlights[0]); $('hlR').style.background = cssRgb(b.headlights[1]);
  $('rbL').style.background = cssRgb(b.rainbow[1]); $('rbR').style.background = cssRgb(b.rainbow[0]);
  $('buzz').textContent = audio.freqNow > 0 ? `${Math.round(audio.freqNow)} Hz` : 'off';
  $('buzz').classList.toggle('on', audio.freqNow > 0);
  $('servoVal').textContent = state.servoNote || '—';
  $('irVal').textContent = botDev.irVal === 0xffff ? '—' : (IR_KEY_NAMES[botDev.irVal & 0xff] || botDev.irVal);
  $('timeVal').textContent = `${(sched.time / 1000).toFixed(1)} s`;
  $('posVal').textContent = `x ${(b.x * 100).toFixed(0)}  z ${(b.z * 100).toFixed(0)} cm  θ ${Math.round((b.heading * 180 / Math.PI) % 360)}°`;
  const errs = [botDev.error, state.remoteEnabled ? remoteDev.error : null].filter(Boolean);
  $('progStatus').textContent = errs.length ? errs.join(' | ') : (state.running ? (botDev.running ? 'running' : 'finished') : 'stopped');
  $('progStatus').classList.toggle('err', errs.length > 0);
  $('gamepadStatus').textContent = input.gamepadIndex !== null ? `🎮 ${input.gamepadName.slice(0, 28)}` : '';
  $('camLabel').textContent = view.cameraMode;
  if (sim.events.length) {
    const e = sim.events.shift();
    showToast(e.text + ' Press R to reset.', 'warn');
  }
}
let toastTimer;
function showToast(text, kind = 'info', ms = 6000) {
  const t = $('toast'); t.textContent = text; t.className = 'toast ' + kind; t.hidden = false;
  clearTimeout(toastTimer); if (ms) toastTimer = setTimeout(hideToast, ms);
}
function hideToast() { $('toast').hidden = true; }

// ---------- object list (World tab) ----------
function renderObjectList() {
  const el = $('objectList'); el.innerHTML = '';
  for (const o of sim.world.objects) {
    const row = document.createElement('div'); row.className = 'objrow';
    const name = document.createElement('span'); name.textContent = o.label || o.id; row.appendChild(name);
    const btn = document.createElement('button'); btn.className = 'mini'; btn.textContent = 'Put in front'; btn.title = 'Place this object 30 cm in front of the Cutebot';
    btn.onclick = () => { const f = sim.bot.forward(); o.x = sim.bot.x + f.x * 0.32; o.z = sim.bot.z + f.z * 0.32; o.fallen = false; o.falling = false; o.y = 0; o.vx = o.vz = 0; if (o.type === 'tunnel') o.yaw = sim.bot.heading; };
    row.appendChild(btn);
    el.appendChild(row);
  }
}

// ---------- input routing ----------
function targetDevice(forceRemote) {
  if (forceRemote === true) return remoteDev;
  if (forceRemote === false) return botDev;
  return (state.remoteEnabled && remoteDev.running) ? remoteDev : botDev;
}
input.on.button = (name, down, remote) => { targetDevice(remote).setButton(name, down); flashButton(targetDevice(remote) === remoteDev, name, down); };
input.on.ir = (code, down) => { if (down) botDev.irPress(code); else botDev.irRelease(); };
input.on.joystickButton = (pin, down) => { const h = remoteDev.handlers.pin[`js${pin}:${down ? 1 : 2}`]; if (h) for (const fn of h) remoteDev.fiber(() => fn(), 'joystick button'); };
input.on.action = (a, v) => {
  switch (a) {
    case 'pause': togglePause(); break;
    case 'reset': resetAll(); break;
    case 'stop': stopPrograms(); break;
    case 'runstop': state.running ? stopPrograms() : runPrograms(); break;
    case 'camera': view.cycleCamera(); break;
    case 'lamp': sim.lampOn = !sim.lampOn; applyLighting(); break;
    case 'night': sim.night = !sim.night; applyLighting(); break;
    case 'shake': botDev.gesture('Shake'); remoteDev.gesture('Shake'); showToast('Shake!', 'info', 800); break;
    case 'rotL': sim.bot.heading += 15 * Math.PI / 180; break;
    case 'rotR': sim.bot.heading -= 15 * Math.PI / 180; break;
    case 'drive': setManual(!state.manual); showToast(state.manual ? 'Manual drive on: arrow keys / gamepad stick' : 'Manual drive off', 'info', 1500); break;
    case 'help': selectTab('help'); break;
    case 'gamepad': showToast(v ? `Gamepad connected: ${input.gamepadName}` : 'Gamepad disconnected', 'info', 2500); break;
  }
};
function flashButton(remote, name, down) {
  const id = remote ? { A: 'btnRA', B: 'btnRB', AB: 'btnRAB' }[name] : { A: 'btnA', B: 'btnB', AB: 'btnAB' }[name];
  $(id)?.classList.toggle('pressed', down);
}
function togglePause() { state.paused = !state.paused; updateRunUi(); }
for (const [id, dev, name] of [['btnA', botDev, 'A'], ['btnB', botDev, 'B'], ['btnAB', botDev, 'AB'], ['btnRA', remoteDev, 'A'], ['btnRB', remoteDev, 'B'], ['btnRAB', remoteDev, 'AB']]) {
  const el = $(id);
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); dev.setButton(name, true); el.classList.add('pressed'); audio.resume(); });
  const up = () => { dev.setButton(name, false); el.classList.remove('pressed'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
}
// on-screen IR remote
for (const el of document.querySelectorAll('#irRemote button')) {
  const code = parseInt(el.dataset.ir, 10);
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); botDev.irPress(code); el.classList.add('pressed'); });
  const up = () => { botDev.irRelease(); el.classList.remove('pressed'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
}

// ---------- pointer: orbit and dragging ----------
let drag = null;
function bindCanvas(canvas) {
canvas.addEventListener('pointerdown', (e) => {
  if (!view) return;
  canvas.setPointerCapture(e.pointerId);
  audio.resume();
  if (e.button === 0) {
    const hit = view.pick(e.clientX, e.clientY);
    if (hit && (hit.kind === 'bot' || hit.obj?.movable)) {
      const p = view.planeHit(e.clientX, e.clientY);
      if (p) {
        const tx = hit.kind === 'bot' ? sim.bot.x : hit.obj.x, tz = hit.kind === 'bot' ? sim.bot.z : hit.obj.z;
        drag = { hit, dx: tx - p.x, dz: tz - p.z };
        canvas.style.cursor = 'grabbing';
        return;
      }
    }
  }
  view.orbit.onDown(e);
});
canvas.addEventListener('pointermove', (e) => {
  if (!view) return;
  if (drag) {
    const p = view.planeHit(e.clientX, e.clientY); if (!p) return;
    const nx = p.x + drag.dx, nz = p.z + drag.dz;
    if (drag.hit.kind === 'bot') { sim.bot.x = nx; sim.bot.z = nz; sim.bot.fall = null; sim.bot.v = sim.bot.lastV = 0; sim.bot.wL = sim.bot.wR = 0; hideToast(); }
    else { const o = drag.hit.obj; o.x = nx; o.z = nz; o.fallen = false; o.falling = false; o.y = 0; o.vx = o.vz = 0; }
    return;
  }
  if (!view.orbit.onMove(e)) {
    const hit = view.pick(e.clientX, e.clientY);
    canvas.style.cursor = hit && (hit.kind === 'bot' || hit.obj?.movable) ? 'grab' : 'default';
  }
});
const endDrag = (e) => { drag = null; view?.orbit.onUp(e); canvas.style.cursor = 'default'; };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); view?.orbit.onWheel(e); }, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---------- toolbar ----------
$('btnRun').onclick = () => runPrograms();
$('btnStop').onclick = () => stopPrograms();
$('btnReset').onclick = () => resetAll();
$('btnPause').onclick = () => togglePause();
$('btnRunProg').onclick = () => runPrograms();
$('btnStopProg').onclick = () => stopPrograms();
$('selSpeed').onchange = (e) => { state.timeScale = parseFloat(e.target.value); };
$('btnCamera').onclick = () => view.cycleCamera();
$('btnDrive').onclick = () => input.on.action('drive');
$('btnLamp').onclick = () => input.on.action('lamp');
$('btnNight').onclick = () => input.on.action('night');
$('selWorld').onchange = (e) => { loadWorld(e.target.value, 'default'); stopPrograms(); runPrograms(); };
$('selSpawn').onchange = (e) => { state.spawn = e.target.value; sim.spawn(sim.world.spawns[state.spawn]); };
$('chkNight').onchange = (e) => { sim.night = e.target.checked; applyLighting(); };
$('chkLamp').onchange = (e) => { sim.lampOn = e.target.checked; applyLighting(); };
$('chkNoise').onchange = (e) => { sim.sonarNoise = e.target.checked; };
$('chkSonarBeam').onchange = (e) => { state.showSonar = e.target.checked; };
$('chkTrail').onchange = (e) => { state.showTrail = e.target.checked; };
$('rngImbalance').oninput = (e) => { sim.bot.imbalance = 1 - parseFloat(e.target.value) / 100; $('imbalanceVal').textContent = `${e.target.value}%`; };
$('chkQuality').onchange = (e) => setQuality(e.target.checked ? 'high' : 'lite');
function setQuality(q) { state.quality = q; state.fpsChecked = true; view.setQuality(q); $('chkQuality').checked = q === 'high'; }
$('btnResetObjects').onclick = () => { sim.resetObjects(); sim.spawn(sim.world.spawns[state.spawn]); hideToast(); };
$('btnCopy').onclick = () => copyText(editor.getValue(), $('btnCopy'));
$('btnCopyRemote').onclick = () => copyText(remoteEditor.getValue(), $('btnCopyRemote'));
$('btnRemoteAdd').onclick = () => { state.remoteEnabled = true; $('remoteWrap').classList.remove('disabled'); $('btnRemoteAdd').hidden = true; $('btnRemoteRemove').hidden = false; if (!remoteEditor.getValue().trim()) remoteEditor.setValue('radio.setGroup(1)\ninput.onButtonPressed(Button.A, function () {\n    radio.sendNumber(1)\n})\n'); updateRunUi(); setTimeout(() => remoteEditor.refresh(), 50); };
$('btnRemoteRemove').onclick = () => { state.remoteEnabled = false; remoteDev.stop(); $('remoteWrap').classList.add('disabled'); $('btnRemoteAdd').hidden = false; $('btnRemoteRemove').hidden = true; updateRunUi(); };
$('btnShare').onclick = () => { selectTab('library'); $('shareCode').value = encodeShare(); $('shareCode').select(); };
$('btnMakeShare').onclick = () => { $('shareCode').value = encodeShare(); $('shareCode').select(); };
$('btnCopyShare').onclick = () => copyText($('shareCode').value || encodeShare(), $('btnCopyShare'));
$('btnLoadShare').onclick = () => { const o = decodeShare($('pasteCode').value); if (!o) { $('libStatus').textContent = 'That does not look like a Cutebot share code.'; return; } applyShared(o); $('libStatus').textContent = 'Loaded the shared program.'; selectTab('program'); };
$('btnHelp').onclick = () => selectTab('help');
$('btnFocus').onclick = () => { view.setCameraMode('follow'); view.orbit.dist = sim.world.surface.kind === 'desk' ? 0.55 : 1.0; };
$('btnRetry3D').onclick = () => { use3DView().then(ok => showToast(ok ? '3D view restored.' : 'WebGL is still unavailable.', ok ? 'info' : 'warn', 3000)); };

function copyText(text, btn) {
  const done = () => { if (btn) { const t = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = t; }, 1200); } };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
  else fallbackCopy(text, done);
}
function fallbackCopy(text, done) {
  const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); done(); } catch (e) {} ta.remove();
}

// ---------- tabs ----------
function selectTab(name) {
  for (const b of document.querySelectorAll('.tabs button')) b.classList.toggle('active', b.dataset.tab === name);
  for (const s of document.querySelectorAll('.tabpane')) s.hidden = s.id !== 'tab-' + name;
  try { localStorage.setItem('cutebot.tab', name); } catch (e) {}
  if (name === 'program') setTimeout(() => editor.refresh(), 30);
  if (name === 'remote') setTimeout(() => remoteEditor.refresh(), 30);
  if (name === 'library') refreshLibrary();
}
for (const b of document.querySelectorAll('.tabs button')) b.onclick = () => selectTab(b.dataset.tab);
$('btnPanel').onclick = () => { document.body.classList.toggle('panel-collapsed'); setTimeout(() => view.resize(), 320); };

// ---------- case list ----------
function renderCases() {
  const el = $('caseList'); el.innerHTML = '';
  for (const p of PRESETS) {
    const d = document.createElement('div'); d.className = 'case'; d.dataset.id = p.id;
    d.innerHTML = `<div class="case-head"><span class="case-n">${p.n ? 'Case ' + String(p.n).padStart(2, '0') : 'Extra'}</span><span class="case-title"></span></div><div class="case-blurb"></div><div class="case-uses"></div>`;
    d.querySelector('.case-title').textContent = p.title;
    d.querySelector('.case-blurb').textContent = p.blurb;
    const uses = d.querySelector('.case-uses');
    for (const u of p.uses) { const s = document.createElement('span'); s.className = 'chip'; s.textContent = u; uses.appendChild(s); }
    if (p.remote) { const s = document.createElement('span'); s.className = 'chip remote'; s.textContent = '2 micro:bits'; uses.appendChild(s); }
    d.onclick = () => { loadPreset(p.id); if (window.innerWidth < 900) document.body.classList.add('panel-collapsed'); };
    el.appendChild(d);
  }
}

// ---------- library: local + shared (db capability when available) ----------
let db = null, dbTried = false;
async function getDb() {
  if (dbTried) return db;
  dbTried = true;
  try { if (window.claude?.use) db = await window.claude.use('db'); } catch (e) { db = null; }
  return db;
}
function localPrograms() { try { return JSON.parse(localStorage.getItem('cutebot.programs') || '[]'); } catch (e) { return []; } }
function saveLocalPrograms(list) { try { localStorage.setItem('cutebot.programs', JSON.stringify(list)); } catch (e) {} }
function programRecord(name, author) {
  return { name, author: author || '', presetId: state.presetId, code: editor.getValue(), remote: state.remoteEnabled ? remoteEditor.getValue() : null, worldId: state.worldId, spawn: state.spawn, night: sim.night, lamp: sim.lampOn, createdAt: Date.now() };
}
function loadRecord(r) { applyShared({ p: r.presetId, c: r.code, r: r.remote, w: r.worldId, s: r.spawn, n: r.night, l: r.lamp, name: r.name }); selectTab('program'); }
$('btnSaveLocal').onclick = () => {
  const name = $('libName').value.trim() || getPreset(state.presetId)?.title || 'Untitled';
  const list = localPrograms().filter(r => r.name !== name);
  list.unshift(programRecord(name, $('libAuthor').value.trim()));
  saveLocalPrograms(list.slice(0, 50));
  $('libStatus').textContent = `Saved "${name}" in this browser.`;
  refreshLibrary();
};
$('btnSaveShared').onclick = async () => {
  const name = $('libName').value.trim();
  if (!name) { $('libStatus').textContent = 'Give the program a name first.'; return; }
  const d = await getDb();
  if (!d) { $('libStatus').textContent = 'The shared library is only available on the published claude.ai page when you are signed in.'; return; }
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'program';
  try {
    await d.collection('programs').doc(id + '-' + Math.random().toString(36).slice(2, 6)).set(programRecord(name, $('libAuthor').value.trim()));
    $('libStatus').textContent = `Shared "${name}" with everyone who can open this page.`;
    refreshLibrary();
  } catch (e) {
    $('libStatus').textContent = e?.code === 'invalid_argument' ? 'You can read the shared library but not write to it on this page.' : `Could not save: ${e?.message || e}`;
  }
};
function renderList(el, items, { onDelete } = {}) {
  el.innerHTML = '';
  if (!items.length) { el.innerHTML = '<div class="muted">Nothing here yet.</div>'; return; }
  for (const r of items) {
    const row = document.createElement('div'); row.className = 'librow';
    const info = document.createElement('div'); info.className = 'libinfo';
    const nm = document.createElement('div'); nm.className = 'libname'; nm.textContent = r.name || 'Untitled';
    const meta = document.createElement('div'); meta.className = 'libmeta'; meta.textContent = [r.author, r.worldId, r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''].filter(Boolean).join(' · ');
    info.append(nm, meta);
    const load = document.createElement('button'); load.className = 'mini'; load.textContent = 'Load'; load.onclick = () => loadRecord(r);
    row.append(info, load);
    if (onDelete) { const del = document.createElement('button'); del.className = 'mini danger'; del.textContent = 'Delete'; del.onclick = () => onDelete(r); row.append(del); }
    el.appendChild(row);
  }
}
async function refreshLibrary() {
  renderList($('localList'), localPrograms(), { onDelete: (r) => { saveLocalPrograms(localPrograms().filter(x => x !== r && x.name !== r.name)); refreshLibrary(); } });
  const d = await getDb();
  const shared = $('sharedList');
  if (!d) { shared.innerHTML = '<div class="muted">The shared library works on the published claude.ai page for signed-in viewers. Share codes work everywhere.</div>'; return; }
  shared.innerHTML = '<div class="muted">Loading…</div>';
  const timer = setTimeout(() => { if (shared.textContent.includes('Loading')) shared.innerHTML = '<div class="muted">The shared library did not answer.</div>'; }, 10000);
  try {
    const snap = await d.collection('programs').orderBy('createdAt', 'desc').limit(100).get();
    clearTimeout(timer);
    renderList(shared, snap.docs.map(s => ({ id: s.id, ...(s.data() || {}) })), {
      onDelete: async (r) => { try { await d.collection('programs').doc(r.id).delete(); refreshLibrary(); } catch (e) { $('libStatus').textContent = 'Could not delete that entry.'; } },
    });
  } catch (e) { clearTimeout(timer); shared.innerHTML = `<div class="muted">Could not read the shared library (${e?.code || 'error'}).</div>`; }
}

// ---------- main loop ----------
let last = performance.now();
let frameBusy = false;
async function frame(now) {
  if (frameBusy) { requestAnimationFrame(frame); return; }
  frameBusy = true;
  const dtReal = Math.min(0.05, (now - last) / 1000); last = now;
  input.poll(dtReal);
  if (state.manual) {
    const s = input.stick;
    sim.bot.manual = { l: clamp((s.y + s.x) * 100, -100, 100), r: clamp((s.y - s.x) * 100, -100, 100) };
  } else sim.bot.manual = null;
  if (!state.paused) {
    let remaining = dtReal * state.timeScale;
    const h = 0.004;
    let steps = 0;
    while (remaining > 1e-6 && steps < 60) {
      const dt = Math.min(h, remaining); remaining -= dt; steps++;
      sim.step(dt);
      botDev.poll(); remoteDev.poll();
      sched.advance(sched.time + dt * 1000);
      await macroYield();
    }
  }
  if (!state.noRender) view.update(sim, dtReal, { showSonar: state.showSonar, sonarCm: (sched.time - state.lastSonarT < 400) ? state.lastSonar : sim.sonarCm(), showTrail: state.showTrail });
  if ((now | 0) % 3 === 0) updateHud();
  // automatic quality fallback: if the first seconds render slowly, drop shadows and pixel ratio
  if (!state.fpsChecked && !state.noRender) {
    state.fpsSamples.push(dtReal);
    if (state.fpsSamples.length >= 90) {
      state.fpsChecked = true;
      const avg = state.fpsSamples.reduce((a, b) => a + b, 0) / state.fpsSamples.length;
      if (avg > 1 / 24 && state.quality === 'high') { setQuality('lite'); showToast('Rendering was slow, so shadows were switched off. World tab > High quality rendering turns them back on.', 'info', 7000); }
    }
  }
  frameBusy = false;
  requestAnimationFrame(frame);
}

// ---------- boot ----------
async function boot() {
  await use3DView();
  renderCases();
  const sel = $('selWorld'); sel.innerHTML = '';
  for (const w of WORLDS) { const o = document.createElement('option'); o.value = w.id; o.textContent = w.name; sel.appendChild(o); }
  const hash = location.hash || '';
  const shared = /^#p[A-Za-z0-9._~-]+$/.test(hash) ? decodeShare(hash.slice(2)) : null;
  const draft = loadDraft();
  if (shared) { loadPreset(shared.p && getPreset(shared.p) ? shared.p : 'blank', { run: false }); applyShared(shared); }
  else if (draft && draft.dirty && getPreset(draft.presetId)) {
    loadPreset(draft.presetId, { run: false });
    editor.setValue(draft.code); if (draft.remoteEnabled) { remoteEditor.setValue(draft.remote || ''); }
    state.dirty = true; runPrograms();
  } else loadPreset(draft?.presetId && getPreset(draft.presetId) ? draft.presetId : 'case08');
  let tab = 'cases'; try { tab = localStorage.getItem('cutebot.tab') || 'cases'; } catch (e) {}
  selectTab(['cases', 'program', 'remote', 'world', 'library', 'help'].includes(tab) ? tab : 'cases');
  if (window.innerWidth < 900) document.body.classList.add('panel-collapsed');
  updateRunUi();
  if (state.quality === 'lite') setQuality('lite'); else $('chkQuality').checked = true;
  new ResizeObserver(() => view.resize()).observe($('viewport'));
  view.resize();
  requestAnimationFrame(frame);
}
boot();

// Debug handle (also used by the automated checks).
window.cutebot = { sim, sched, state, botDev, remoteDev, get view() { return view; }, get viewKind() { return viewKind; }, loadPreset, runPrograms, stopPrograms, resetAll, editor, remoteEditor, input, encodeShare, decodeShare, applyShared };
