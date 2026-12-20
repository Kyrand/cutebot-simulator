// Keyboard and gamepad state. Produces continuous axes (tilt, joystick, drive)
// and discrete actions through callbacks.

const DRIVE_KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const IR_KEYS = { ArrowUp: 5, ArrowDown: 13, ArrowLeft: 8, ArrowRight: 10, Enter: 9, '+': 4, '=': 4, '-': 12, Backspace: 6, m: 2, M: 2, 0: 14, 1: 16, 2: 17, 3: 18, 4: 20, 5: 21, 6: 22, 7: 24, 8: 25, 9: 26 };
// standard gamepad: 0=A 1=B 2=X 3=Y 4=LB 5=RB 6=LT 7=RT 8=Back 9=Start 12-15 dpad
const PAD_IR = { 12: 5, 13: 13, 14: 8, 15: 10, 3: 9 };

export class Input {
  constructor() {
    this.keys = new Set();
    this.tilt = { x: 0, y: 0 };            // -1..1, smoothed, drives the remote accelerometer
    this.stick = { x: 0, y: 0 };           // raw -1..1 (keys or gamepad)
    this.padButtons = {};
    this.gamepadIndex = null;
    this.gamepadName = '';
    this.on = { button: () => {}, ir: () => {}, action: () => {}, joystickButton: () => {} };
    this.enabled = true;
    this.shiftRemote = false;
    window.addEventListener('keydown', (e) => this.keydown(e));
    window.addEventListener('keyup', (e) => this.keyup(e));
    window.addEventListener('blur', () => { this.keys.clear(); this.on.button('A', false, null); this.on.button('B', false, null); });
    window.addEventListener('gamepadconnected', (e) => { this.gamepadIndex = e.gamepad.index; this.gamepadName = e.gamepad.id; this.on.action('gamepad', true); });
    window.addEventListener('gamepaddisconnected', () => { this.gamepadIndex = null; this.gamepadName = ''; this.on.action('gamepad', false); });
  }
  isTyping(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable || t.closest?.('.CodeMirror'));
  }
  keydown(e) {
    if (this.isTyping(e)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (e.repeat) { if (k in DRIVE_KEYS || k in IR_KEYS) e.preventDefault(); return; }
    this.keys.add(k);
    const remote = e.shiftKey;
    if (k === 'a' || k === 'A') { this.on.button('A', true, remote); e.preventDefault(); return; }
    if (k === 'b' || k === 'B') { this.on.button('B', true, remote); e.preventDefault(); return; }
    if (k === 'n' || k === 'N') { this.on.button('AB', true, remote); e.preventDefault(); return; }
    if (k in IR_KEYS) { this.on.ir(IR_KEYS[k], true); }
    if (k in DRIVE_KEYS || k in IR_KEYS) e.preventDefault();
    const actions = { ' ': 'pause', r: 'reset', R: 'reset', c: 'camera', C: 'camera', l: 'lamp', L: 'lamp', t: 'night', T: 'night', h: 'shake', H: 'shake', Escape: 'stop', q: 'rotL', Q: 'rotL', e: 'rotR', E: 'rotR', g: 'drive', G: 'drive', F1: 'help', '?': 'help' };
    if (k in actions) { this.on.action(actions[k], true); if (k === ' ') e.preventDefault(); }
  }
  keyup(e) {
    const k = e.key;
    this.keys.delete(k);
    if (k === 'a' || k === 'A') this.on.button('A', false, e.shiftKey);
    if (k === 'b' || k === 'B') this.on.button('B', false, e.shiftKey);
    if (k === 'n' || k === 'N') this.on.button('AB', false, e.shiftKey);
    if (k in IR_KEYS) this.on.ir(IR_KEYS[k], false);
  }
  pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp = null;
    for (const p of pads) if (p && p.connected) { gp = p; break; }
    if (!gp) { this.gamepadIndex = null; return null; }
    this.gamepadIndex = gp.index; this.gamepadName = gp.id;
    const dz = (v) => Math.abs(v) < 0.12 ? 0 : (v - Math.sign(v) * 0.12) / 0.88;
    const axes = { x: dz(gp.axes[0] || 0), y: -dz(gp.axes[1] || 0) };
    gp.buttons.forEach((b, i) => {
      const down = b.pressed || b.value > 0.5;
      if (down !== !!this.padButtons[i]) {
        this.padButtons[i] = down;
        if (i === 0) this.on.button('A', down, null);
        else if (i === 1) this.on.button('B', down, null);
        else if (i === 2) this.on.button('AB', down, null);
        else if (i in PAD_IR) this.on.ir(PAD_IR[i], down);
        else if (i === 9 && down) this.on.action('runstop', true);
        else if (i === 8 && down) this.on.action('reset', true);
        else if (i === 4 && down) this.on.action('camera', true);
        else if (i === 5 && down) this.on.action('drive', true);
        if (i === 0) this.on.joystickButton(12, down);
        if (i === 1) this.on.joystickButton(13, down);
        if (i === 2) this.on.joystickButton(14, down);
        if (i === 3) this.on.joystickButton(15, down);
      }
    });
    return axes;
  }
  // dt in seconds. Returns the current stick (-1..1).
  poll(dt) {
    const pad = this.pollGamepad();
    let kx = 0, ky = 0;
    for (const k of this.keys) {
      const d = DRIVE_KEYS[k];
      if (d === 'up') ky += 1; if (d === 'down') ky -= 1; if (d === 'left') kx -= 1; if (d === 'right') kx += 1;
    }
    const tx = pad && (pad.x || pad.y) ? pad.x : Math.max(-1, Math.min(1, kx));
    const ty = pad && (pad.x || pad.y) ? pad.y : Math.max(-1, Math.min(1, ky));
    this.stick.x = tx; this.stick.y = ty;
    // keyboard tilt ramps up like a hand tilting a board
    const rate = (pad && (pad.x || pad.y)) ? 20 : 4;
    this.tilt.x += (tx - this.tilt.x) * Math.min(1, dt * rate);
    this.tilt.y += (ty - this.tilt.y) * Math.min(1, dt * rate);
    return this.stick;
  }
  // Remote micro:bit accelerometer (mg). Up on the stick = tilt the board forward.
  accel() { return { x: this.tilt.x * 1000, y: this.tilt.y * 1000, z: -1024 * Math.sqrt(Math.max(0, 1 - Math.min(1, this.tilt.x ** 2 + this.tilt.y ** 2))) }; }
  // Joystick:bit rocker values 0..1023, 512 at rest.
  joystick() {
    return { x: 512 + this.stick.x * 511, y: 512 + this.stick.y * 511, buttons: { 12: !!this.padButtons[0], 13: !!this.padButtons[1], 14: !!this.padButtons[2], 15: !!this.padButtons[3] } };
  }
}
