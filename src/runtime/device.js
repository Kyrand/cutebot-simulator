// A virtual micro:bit: runs one transformed program, owns a display, buttons,
// radio, IR receiver and (optionally) an attached Cutebot.
import { StopSignal } from './scheduler.js';
import { Display, ICONS, ARROWS } from './display.js';
import { transformProgram } from './transform.js';
import { makeApi } from './api.js';

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
let compileSeq = 0;

// Build an async function from source. Uses the Function constructor when the
// page's content security policy allows it, otherwise injects an inline script.
function compileProgram(names, code) {
  try {
    return new AsyncFunction(...names, '__yield', code);
  } catch (e) {
    if (!(e instanceof EvalError) && !/unsafe-eval|Content Security Policy|CSP/i.test(e.message || '')) throw e;
  }
  const key = '__cutebotProgram' + (++compileSeq);
  const el = document.createElement('script');
  el.textContent = `window[${JSON.stringify(key)}] = async function (${names.join(', ')}, __yield) {\n${code}\n};`;
  document.head.appendChild(el);
  const fn = window[key];
  delete window[key]; el.remove();
  if (typeof fn !== 'function') throw new Error('The program could not be compiled: scripts are blocked on this page.');
  return fn;
}

export class Device {
  /**
   * @param {string} name
   * @param {import('./scheduler.js').Scheduler} sched
   * @param {object} env  { bot, radio, audio, accel(), lightLevel(), joystick(), log(line, level), onDisplay }
   */
  constructor(name, sched, env) {
    this.name = name;
    this.sched = sched;
    this.env = env;
    this.display = new Display();
    this.gen = 0;
    this.running = false;
    this.buttons = { A: false, B: false, AB: false };
    this.handlers = { button: { A: [], B: [], AB: [] }, gesture: {}, radioNumber: [], radioValue: [], radioString: [], ir: [], line: [], logo: {}, pin: {} };
    this.radioGroup = 0;
    this.lastPacket = null;
    this.irVal = 0xffff;
    this.pollers = [];
    this.fibers = 0;
    this.tempo = 120;
    this.ledBrightness = 255;
    this.error = null;
    this.startTime = 0;
    this.lineState = null;
    this._irTimer = null;
  }

  get time() { return this.sched.time; }
  runningTime() { return Math.max(0, this.sched.time - this.startTime); }

  log(line, level = 'info') { this.env.log?.(this, String(line), level); }

  async pause(ms) {
    const g = this.gen;
    const ok = await this.sched.sleep(ms, this);
    if (!ok || g !== this.gen || !this.running) throw new StopSignal();
  }

  // Run fn as an independent fiber; StopSignal ends it silently.
  fiber(fn, label = 'fiber') {
    const g = this.gen;
    this.fibers++;
    Promise.resolve()
      .then(() => fn())
      .catch(e => { if (!(e instanceof StopSignal) && g === this.gen) this.reportError(e, label); })
      .finally(() => { this.fibers--; });
  }

  reportError(e, label) {
    let msg = e?.message || String(e);
    const m = /<anonymous>:(\d+):(\d+)/.exec(e?.stack || '');
    if (m) msg += ` (line ${Math.max(1, parseInt(m[1], 10) - 2)})`;
    this.error = msg;
    this.log(`${label}: ${msg}`, 'error');
  }

  stop() {
    this.gen++;
    this.running = false;
    this.sched.abort(this);
    this.pollers = [];
    for (const k of Object.keys(this.handlers)) this.handlers[k] = Array.isArray(this.handlers[k]) ? [] : (k === 'button' ? { A: [], B: [], AB: [] } : {});
    this.display.clear();
    this.env.audio?.stop(this);
    this.env.bot?.detachProgram?.(this);
  }

  start(source) {
    this.stop();
    this.error = null;
    this.running = true;
    this.startTime = this.sched.time;
    this.radioGroup = 0;
    this.irVal = 0xffff;
    this.tempo = 120;
    this.ledBrightness = 255;
    let code;
    try {
      code = transformProgram(source);
    } catch (e) {
      this.running = false;
      const loc = e.loc ? ` (line ${e.loc.line})` : '';
      this.error = (e.message || String(e)).replace(/^unknown: /, '') + loc;
      this.log(`Syntax error: ${this.error}`, 'error');
      return false;
    }
    const api = makeApi(this);
    const names = Object.keys(api);
    let fn;
    try {
      fn = compileProgram(names, code);
    } catch (e) {
      this.running = false;
      this.error = e.message;
      this.log(`Compile error: ${e.message}`, 'error');
      return false;
    }
    let counter = 0;
    const self = this;
    const __yield = async () => { if ((++counter & 255) === 0) await self.pause(1); };
    this.fiber(() => fn(...names.map(n => api[n]), __yield), 'on start');
    return true;
  }

  // ---- events from the outside world ----
  setButton(name, down) {
    if (this.buttons[name] === down) return;
    this.buttons[name] = down;
    if (name !== 'AB' && this.buttons.A && this.buttons.B && down) {
      this.buttons.AB = true;
      this._fire(this.handlers.button.AB, 'button AB');
      return;
    }
    if (!down) {
      if (name === 'AB') { this.buttons.A = this.buttons.B = false; }
      if (!this.buttons.A && !this.buttons.B) this.buttons.AB = false;
      return;
    }
    if (name === 'AB') { this.buttons.A = this.buttons.B = true; }
    this._fire(this.handlers.button[name], `button ${name}`);
  }
  clickButton(name) {
    this.setButton(name, true);
    const g = this.gen;
    this.sched.sleep(60, this).then(() => { if (g === this.gen) this.setButton(name, false); });
  }
  gesture(name) { this._fire(this.handlers.gesture[name], `gesture ${name}`); }
  logoEvent(name) { this._fire(this.handlers.logo[name], `logo ${name}`); }
  _fire(list, label) {
    if (!list || !this.running) return;
    for (const h of list) this.fiber(() => h(), label);
  }

  irPress(code) {
    if (!this.running) return;
    this.irVal = code;
    this._fireIr();
    clearInterval(this._irTimer);
    this._irTimer = setInterval(() => { if (this.running && this.irVal === code) this._fireIr(); else clearInterval(this._irTimer); }, 110);
  }
  irRelease() {
    clearInterval(this._irTimer);
    const g = this.gen;
    this.sched.sleep(150, this).then(ok => { if (ok && g === this.gen) this.irVal = 0xffff; });
  }
  _fireIr() { for (const h of this.handlers.ir) this.fiber(() => h(this.irVal & 0xff), 'IR'); }

  receiveRadio(packet) {
    if (!this.running) return;
    this.lastPacket = packet;
    const g = this.gen;
    this.sched.sleep(3, this).then(ok => {
      if (!ok || g !== this.gen) return;
      if (packet.kind === 'number') for (const h of this.handlers.radioNumber) this.fiber(() => h(packet.number), 'radio');
      if (packet.kind === 'value') for (const h of this.handlers.radioValue) this.fiber(() => h(packet.name, packet.number), 'radio');
      if (packet.kind === 'string') for (const h of this.handlers.radioString) this.fiber(() => h(packet.string), 'radio');
    });
  }

  // Called by the simulator every physics step while running.
  poll() {
    if (!this.running) return;
    for (const p of this.pollers) p();
  }

  // ---- display helpers used by the API ----
  showIcon(name) { const rows = ICONS[name]; if (rows) this.display.showRows(rows); }
  showArrow(name) { const rows = ARROWS[name]; if (rows) this.display.showRows(rows); }
  async showString(text, interval = 150) {
    text = String(text);
    if (text.length === 0) { this.display.clear(); return; }
    if (text.length === 1) { this.display.showColumns(Display.charColumns(text)); return; }
    for (const frame of Display.scrollFrames(text)) {
      this.display.showColumns(frame);
      await this.pause(interval);
    }
  }
  async showNumber(n, interval = 150) {
    const v = Number(n);
    const s = Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
    await this.showString(s, interval);
  }
}
