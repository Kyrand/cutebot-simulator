// MakeCode API surface available to user programs. Names and signatures follow
// pxt-microbit, pxt-cutebot (elecfreaks), pxt-neopixel and pxt-joystickbit so
// that code written here pastes straight into MakeCode's JavaScript tab.

export const ENUMS = {
  Button: { A: 1, B: 2, AB: 3 },
  Dimension: { X: 0, Y: 1, Z: 2, Strength: 3 },
  Rotation: { Pitch: 0, Roll: 1 },
  Gesture: { Shake: 11, TiltLeft: 3, TiltRight: 4, LogoUp: 1, LogoDown: 2, ScreenUp: 5, ScreenDown: 6, FreeFall: 7, ThreeG: 8, SixG: 9, EightG: 10 },
  TouchButtonEvent: { Pressed: 1, Released: 2, LongPressed: 3, Touched: 4 },
  IconNames: {},
  ArrowNames: { North: 0, NorthEast: 1, East: 2, SouthEast: 3, South: 4, SouthWest: 5, West: 6, NorthWest: 7 },
  DigitalPin: {}, AnalogPin: {},
  PinPullMode: { PullUp: 0, PullDown: 1, PullNone: 2 },
  PulseValue: { High: 1, Low: 0 },
  NeoPixelMode: { RGB: 1, RGBW: 2, RGB_RGB: 3 },
  NeoPixelColors: { Red: 0xFF0000, Orange: 0xFFA500, Yellow: 0xFFFF00, Green: 0x00FF00, Blue: 0x0000FF, Indigo: 0x4b0082, Violet: 0x8a2be2, Purple: 0xFF00FF, White: 0xFFFFFF, Black: 0x000000 },
  BeatFraction: { Whole: 1, Half: 2, Quarter: 4, Eighth: 8, Sixteenth: 16, Double: 32, Breve: 64 },
  Note: { C: 262, CSharp: 277, D: 294, Eb: 311, E: 330, F: 349, FSharp: 370, G: 392, GSharp: 415, A: 440, Bb: 466, B: 494, C3: 131, CSharp3: 139, D3: 147, Eb3: 156, E3: 165, F3: 175, FSharp3: 185, G3: 196, GSharp3: 208, A3: 220, Bb3: 233, B3: 247, C4: 262, CSharp4: 277, D4: 294, Eb4: 311, E4: 330, F4: 349, FSharp4: 370, G4: 392, GSharp4: 415, A4: 440, Bb4: 466, B4: 494, C5: 523, CSharp5: 554, D5: 587, Eb5: 622, E5: 659, F5: 698, FSharp5: 740, G5: 784, GSharp5: 831, A5: 880, Bb5: 932, B5: 988 },
  Melodies: { Dadadadum: 0, Entertainer: 1, Prelude: 2, Ode: 3, Nyan: 4, Ringtone: 5, Funk: 6, Blues: 7, Birthday: 8, Wedding: 9, Funereal: 10, Punchline: 11, Baddy: 12, Chase: 13, BaDing: 14, Wawawawaa: 15, JumpUp: 16, JumpDown: 17, PowerUp: 18, PowerDown: 19 },
  MelodyOptions: { Once: 1, Forever: 2, OnceInBackground: 4, ForeverInBackground: 8 },
  RadioPacketProperty: { SignalStrength: 2, Time: 0, SerialNumber: 1 },
  EventBusSource: { MICROBIT_ID_BUTTON_A: 1, MICROBIT_ID_BUTTON_B: 2 },
  // --- pxt-cutebot ---
  cuteBotEnums: {
    SonarUnit: { Centimeters: 0, Inches: 1 },
    MotorsList: { M1: 0, M2: 1 },
    ServoList: { S1: 0, S2: 1 },
    RGBLights: { RGB_L: 1, RGB_R: 0, ALL: 3 },  // as in the extension: RGB_L = "Right_RGB", RGB_R = "Left_RGB"
    TrackingState: { L_R_line: 0, L_unline_R_line: 1, L_line_R_unline: 2, L_R_unline: 3 },
    Direction: { forward: 0, backward: 1, left: 2, right: 3 },
    MbEvents: { FindLine: 3, LoseLine: 2 },
    MbPins: { Left: 113, Right: 114 },
    IRButtons: { Off: 1, Menu: 2, Up: 5, Left: 8, Right: 10, Down: 13, OK: 9, Plus: 4, Minus: 12, Back: 6, Zero: 14, One: 16, Two: 17, Three: 18, Four: 20, Five: 21, Six: 22, Seven: 24, Eight: 25, Nine: 26 },
  },
  joystickbitEnums: {
    rockerType: { X: 1, Y: 2 },
    JoystickBitPin: { P12: 12, P13: 13, P14: 14, P15: 15 },
    ButtonType: { down: 1, up: 2 },
  },
};
for (let i = 0; i <= 20; i++) { ENUMS.DigitalPin['P' + i] = 100 + i; ENUMS.AnalogPin['P' + i] = 100 + i; }
['Heart', 'SmallHeart', 'Yes', 'No', 'Happy', 'Sad', 'Confused', 'Angry', 'Asleep', 'Surprised', 'Silly', 'Fabulous', 'Meh', 'TShirt', 'Rollerskate', 'Duck', 'House', 'Tortoise', 'Butterfly', 'StickFigure', 'Ghost', 'Sword', 'Giraffe', 'Skull', 'Umbrella', 'Snake', 'Rabbit', 'Cow', 'QuarterNote', 'EigthNote', 'Pitchfork', 'Target', 'Triangle', 'LeftTriangle', 'Chessboard', 'Diamond', 'SmallDiamond', 'Square', 'SmallSquare', 'Scissors']
  .forEach((n, i) => { ENUMS.IconNames[n] = i; });

export const IR_KEY_NAMES = Object.fromEntries(Object.entries(ENUMS.cuteBotEnums.IRButtons).map(([k, v]) => [v, k]));

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const iconName = (v) => typeof v === 'string' ? v : Object.keys(ENUMS.IconNames)[v | 0];
const arrowName = (v) => typeof v === 'string' ? v : Object.keys(ENUMS.ArrowNames)[v | 0];
const gestureName = (v) => Object.keys(ENUMS.Gesture).find(k => ENUMS.Gesture[k] === v) || String(v);
const btnName = (b) => ({ 1: 'A', 2: 'B', 3: 'AB' })[b] || (typeof b === 'string' ? b : 'A');

const MELODIES = {
  0: 'D4:3 R:1 D4:1 R:1 D4:1 R:1 Bb3:8 R:4 C4:3 R:1 C4:1 R:1 C4:1 R:1 A3:8',   // Dadadadum
  3: 'E4:2 E4:2 F4:2 G4:2 G4:2 F4:2 E4:2 D4:2 C4:2 C4:2 D4:2 E4:2 E4:3 D4:1 D4:4', // Ode
  5: 'D5:1 E5:1 F5:1 A5:2 R:1 F5:1 E5:1 D5:1',                                     // Ringtone
  8: 'C4:3 C4:1 D4:4 C4:4 F4:4 E4:8 C4:3 C4:1 D4:4 C4:4 G4:4 F4:8',             // Birthday
  14: 'B5:1 E6:3', 15: 'E3:3 R:1 D#3:3 R:1 D3:4 R:1 C#3:8', 16: 'C5:1 D5:1 E5:1 F5:1 G5:1 A5:1 B5:1 C6:1', 17: 'C6:1 B5:1 A5:1 G5:1 F5:1 E5:1 D5:1 C5:1',
  18: 'G4:1 C5:1 E5:1 G5:2 E5:1 G5:3', 19: 'G5:1 D#5:1 C5:1 G4:2 B4:1 C5:3',
};
const NOTE_FREQ = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function noteToFreq(tok) {
  const m = /^([A-G][#b]?)(\d)?$/.exec(tok);
  if (!m) return 0;
  const oct = m[2] ? parseInt(m[2], 10) : 4;
  const semis = NOTE_FREQ[m[1]] + (oct - 4) * 12 - 9; // relative to A4
  return 440 * Math.pow(2, semis / 12);
}

export function makeApi(dev) {
  const env = dev.env;
  const bot = env.bot; // may be null for a remote micro:bit
  const noBot = (fn) => { dev.log(`cuteBot.${fn}(): this micro:bit is not plugged into a Cutebot`, 'warn'); };

  const basic = {
    forever(fn) {
      dev.fiber(async () => { for (;;) { await fn(); await dev.pause(20); } }, 'forever');
    },
    pause: (ms) => dev.pause(num(ms)),
    showIcon: (icon, interval) => { dev.showIcon(iconName(icon)); },
    showArrow: (a, interval) => { dev.showArrow(arrowName(a)); },
    showLeds: (s, interval) => { dev.display.showLedsString(String(s)); },
    showString: (s, interval = 150) => dev.showString(String(s), num(interval)),
    showNumber: (n, interval = 150) => dev.showNumber(num(n), num(interval)),
    clearScreen: () => dev.display.clear(),
    showAnimation: () => {},
    plotLeds: (s) => dev.display.showLedsString(String(s)),
    setLedColor: () => {}, turnRgbLedOff: () => {},
  };
  const loops = { pause: basic.pause, everyInterval(ms, fn) { dev.fiber(async () => { for (;;) { await dev.pause(num(ms)); await fn(); } }, 'everyInterval'); } };

  const input = {
    onButtonPressed(b, fn) { (dev.handlers.button[btnName(b)] ||= []).push(fn); },
    buttonIsPressed(b) { return !!dev.buttons[btnName(b)]; },
    onGesture(g, fn) { (dev.handlers.gesture[gestureName(g)] ||= []).push(fn); },
    isGesture() { return false; },
    acceleration(dim) {
      const a = env.accel ? env.accel() : { x: 0, y: 0, z: -1024 };
      switch (dim | 0) { case 0: return Math.round(a.x); case 1: return Math.round(a.y); case 2: return Math.round(a.z); default: return Math.round(Math.hypot(a.x, a.y, a.z)); }
    },
    rotation(kind) {
      const a = env.accel ? env.accel() : { x: 0, y: 0, z: -1024 };
      const pitch = Math.atan2(a.y, Math.hypot(a.x, a.z)) * 180 / Math.PI;
      const roll = Math.atan2(a.x, a.z) * 180 / Math.PI;
      return Math.round(kind === 1 ? roll : pitch);
    },
    lightLevel() { return env.lightLevel ? Math.round(clamp(env.lightLevel(), 0, 255)) : 128; },
    temperature() { return 23; },
    compassHeading() { return env.compass ? Math.round(env.compass()) : 0; },
    magneticForce() { return 0; },
    runningTime() { return Math.round(dev.runningTime()); },
    runningTimeMicros() { return Math.round(dev.runningTime() * 1000); },
    onPinPressed(pin, fn) { (dev.handlers.pin[pin] ||= []).push(fn); },
    onPinReleased() {}, pinIsPressed() { return false; },
    onLogoEvent(ev, fn) { (dev.handlers.logo[ev] ||= []).push(fn); },
    logoIsPressed() { return false; },
    soundLevel() { return 0; }, onSound() {},
    setAccelerometerRange() {}, calibrateCompass() {},
    onLogoPressed: (fn) => input.onLogoEvent(1, fn),
  };

  const led = {
    plot: (x, y) => dev.display.plot(num(x), num(y), dev.ledBrightness),
    unplot: (x, y) => dev.display.unplot(num(x), num(y)),
    toggle: (x, y) => dev.display.point(num(x), num(y)) ? dev.display.unplot(num(x), num(y)) : dev.display.plot(num(x), num(y), dev.ledBrightness),
    point: (x, y) => dev.display.point(num(x), num(y)),
    plotBrightness: (x, y, b) => dev.display.plot(num(x), num(y), num(b)),
    pointBrightness: (x, y) => dev.display.brightness(num(x), num(y)),
    brightness: () => dev.ledBrightness,
    setBrightness: (b) => { dev.ledBrightness = clamp(num(b), 0, 255); },
    plotBarGraph(value, high) {
      const v = Math.abs(num(value)); const h = Math.abs(num(high)) || v || 1;
      const n = Math.round(clamp(v / h, 0, 1) * 25);
      dev.display.clear();
      let k = 0;
      for (let y = 4; y >= 0 && k < n; y--) for (let x = 0; x < 5 && k < n; x++, k++) dev.display.pix[y * 5 + x] = 255;
      dev.display._emit();
    },
    enable() {}, stopAnimation() {}, setDisplayMode() {},
  };

  const music = {
    beat(f = 1) { const b = 60000 / dev.tempo; const fr = num(f) || 1; return fr >= 32 ? (fr === 32 ? b * 2 : b * 4) : b / fr; },
    tempo: () => dev.tempo,
    setTempo: (t) => { dev.tempo = clamp(num(t), 4, 400); },
    changeTempoBy: (d) => { dev.tempo = clamp(dev.tempo + num(d), 4, 400); },
    ringTone: (f) => env.audio?.tone(dev, num(f)),
    async playTone(f, ms) { env.audio?.tone(dev, num(f)); try { await dev.pause(num(ms)); } finally { env.audio?.tone(dev, 0); } },
    async rest(ms) { env.audio?.tone(dev, 0); await dev.pause(num(ms)); },
    stopAllSounds: () => env.audio?.tone(dev, 0),
    setVolume: (v) => env.audio?.volume(dev, clamp(num(v), 0, 255) / 255),
    volume: () => 128,
    async playMelody(melody, bpm) {
      const b = 60000 / (num(bpm) || dev.tempo);
      for (const tok of String(melody).trim().split(/\s+/)) {
        if (tok === '-' || tok === 'R') { await music.rest(b); continue; }
        await music.playTone(noteToFreq(tok), b);
      }
    },
    async startMelody(melody, options = 1) {
      const str = typeof melody === 'string' ? melody : (MELODIES[melody | 0] || MELODIES[0]);
      const run = async () => {
        do {
          for (const tok of str.split(/\s+/)) {
            const [n, l] = tok.split(':');
            const ms = music.beat() * (parseInt(l || '1', 10)) / 2;
            if (n === 'R') await music.rest(ms); else await music.playTone(noteToFreq(n), ms);
          }
        } while (options & (2 | 8));
      };
      if (options & (4 | 8)) dev.fiber(run, 'melody'); else await run();
    },
    builtInPlayableMelody: (m) => m,
    play: async (m, mode) => music.startMelody(m, mode === 1 ? 1 : 4),
    stopMelody: () => env.audio?.tone(dev, 0),
    setBuiltInSpeakerEnabled() {}, onEvent() {},
    playSoundEffect() {}, createSoundExpression: () => ({}),
  };

  const radio = {
    setGroup: (g) => { dev.radioGroup = num(g) | 0; },
    setTransmitPower() {}, setTransmitSerialNumber() {}, setFrequencyBand() {},
    sendNumber: (n) => env.radio?.send(dev, { kind: 'number', number: num(n) }),
    sendValue: (name, n) => env.radio?.send(dev, { kind: 'value', name: String(name), number: num(n) }),
    sendString: (s) => env.radio?.send(dev, { kind: 'string', string: String(s) }),
    sendBuffer() {},
    onReceivedNumber: (fn) => dev.handlers.radioNumber.push(fn),
    onReceivedValue: (fn) => dev.handlers.radioValue.push(fn),
    onReceivedString: (fn) => dev.handlers.radioString.push(fn),
    onReceivedBuffer() {},
    receivedPacket(prop) { const p = dev.lastPacket; if (!p) return 0; return prop === 2 ? -45 : prop === 0 ? Math.round(p.time) : 1234; },
    receivedNumber: () => dev.lastPacket?.number ?? 0,
    receivedString: () => dev.lastPacket?.string ?? '',
    receivedSignalStrength: () => -45,
    onDataPacketReceived(fn) { dev.handlers.radioNumber.push((n) => fn({ receivedNumber: n, receivedString: '', time: dev.time, serial: 0, signal: -45 })); },
  };

  const control = {
    millis: () => Math.round(dev.runningTime()),
    micros: () => Math.round(dev.runningTime() * 1000),
    inBackground: (fn) => dev.fiber(fn, 'inBackground'),
    runInBackground: (fn) => dev.fiber(fn, 'inBackground'),
    runInParallel: (fn) => dev.fiber(fn, 'inParallel'),
    waitMicros: () => {}, onEvent() {}, raiseEvent() {}, deviceName: () => dev.name, deviceSerialNumber: () => 1234,
    reset: () => { dev.log('control.reset() called', 'warn'); env.requestRestart?.(dev); },
    eventTimestamp: () => 0, eventValue: () => 0,
  };

  const pins = {
    digitalReadPin(p) {
      if (bot) { if (p === 113) return bot.lineLeft() ? 0 : 1; if (p === 114) return bot.lineRight() ? 0 : 1; }
      return 0;
    },
    digitalWritePin() {}, analogWritePin() {}, analogSetPeriod() {}, setPull() {}, setEvents() {}, onPulsed() {}, pulseDuration: () => 0,
    analogReadPin: () => 0, pulseIn: () => 0, i2cWriteBuffer() {}, i2cReadBuffer: () => ({}), i2cReadNumber: () => 0, i2cWriteNumber() {},
    servoWritePin(p, angle) { bot?.setServo(p === 101 ? 0 : 1, num(angle)); },
    servoSetPulse() {}, analogPitch() {}, analogSetPitchPin() {}, spiWrite: () => 0,
    map: (v, a, b, c, d) => mathx.map(v, a, b, c, d),
    createBuffer: (n) => new Uint8Array(n),
  };

  const serial = {
    writeLine: (s) => dev.log(String(s), 'serial'),
    writeString: (s) => dev.log(String(s), 'serial'),
    writeNumber: (n) => dev.log(String(n), 'serial'),
    writeValue: (k, v) => dev.log(`${k}:${v}`, 'serial'),
    writeNumbers: (a) => dev.log(String(a), 'serial'),
    readLine: () => '', readString: () => '', onDataReceived() {}, redirect() {}, setBaudRate() {}, redirectToUSB() {}, setWriteLinePadding() {}, delimiters: () => '\n',
  };
  const consoleApi = { log: (...a) => dev.log(a.join(' '), 'serial'), logValue: (k, v) => dev.log(`${k}: ${v}`, 'serial'), warn: (...a) => dev.log(a.join(' '), 'warn'), error: (...a) => dev.log(a.join(' '), 'error') };

  // ---------- cuteBot (pxt-cutebot) ----------
  const E = ENUMS.cuteBotEnums;
  const cuteBot = {
    ...E,
    motors(lspeed = 50, rspeed = 50) { if (!bot) return noBot('motors'); bot.setMotors(clamp(num(lspeed), -100, 100), clamp(num(rspeed), -100, 100), dev); },
    async moveTime(dir, speed, time) {
      if (!bot) return noBot('moveTime');
      const s = clamp(num(speed), -100, 100);
      const m = [[s, s], [-s, -s], [-s, s], [s, -s]][dir | 0] || [0, 0];
      bot.setMotors(m[0], m[1], dev);
      try { await dev.pause(num(time) * 1000); } finally { bot.setMotors(0, 0, dev); }
    },
    forward() { if (!bot) return noBot('forward'); bot.setMotors(80, 80, dev); },      // the extension sends 80% for "full speed"
    backforward() { if (!bot) return noBot('backforward'); bot.setMotors(-80, -80, dev); },
    turnleft() { if (!bot) return noBot('turnleft'); bot.setMotors(0, 80, dev); },
    turnright() { if (!bot) return noBot('turnright'); bot.setMotors(80, 0, dev); },
    stopcar() { if (!bot) return noBot('stopcar'); bot.setMotors(0, 0, dev); },
    colorLight(light, color) { const c = num(color) | 0; cuteBot.singleheadlights(light, (c >> 16) & 255, (c >> 8) & 255, c & 255); },
    singleheadlights(light, r, g, b) {
      if (!bot) return noBot('singleheadlights');
      r = clamp(num(r), 0, 255); g = clamp(num(g), 0, 255); b = clamp(num(b), 0, 255);
      const which = num(light) | 0;
      if (which === 3) { bot.setHeadlight(0, r, g * 0.38, b); bot.setHeadlight(1, r, g * 0.38, b); } // the extension dims green for ALL
      else if (which === 0) bot.setHeadlight(0, r, g, b); // RGB_R = "Left_RGB"
      else bot.setHeadlight(1, r, g, b);                   // RGB_L = "Right_RGB"
    },
    closeheadlights() { if (!bot) return noBot('closeheadlights'); bot.setHeadlight(0, 0, 0, 0); bot.setHeadlight(1, 0, 0, 0); },
    tracking(state) {
      if (!bot) { noBot('tracking'); return false; }
      const l = bot.lineLeft() ? 0 : 1, r = bot.lineRight() ? 0 : 1;
      const s = num(state) | 0;
      return (l === 0 && r === 0 && s === 0) || (l === 1 && r === 0 && s === 1) || (l === 0 && r === 1 && s === 2) || (l === 1 && r === 1 && s === 3);
    },
    trackSide(side, state) {
      if (!bot) { noBot('trackSide'); return false; }
      const pin = (num(side) | 0) === 113 ? (bot.lineLeft() ? 0 : 1) : (bot.lineRight() ? 0 : 1);
      return (state === 2 && pin === 1) || (state === 3 && pin === 0);
    },
    trackEvent(sensor, event, handler) {
      if (!bot) return noBot('trackEvent');
      const isLeft = (num(sensor) | 0) === 113;
      let last = isLeft ? bot.lineLeft() : bot.lineRight();
      dev.pollers.push(() => {
        const cur = isLeft ? bot.lineLeft() : bot.lineRight();
        if (cur !== last) {
          last = cur;
          if ((cur && event === 3) || (!cur && event === 2)) dev.fiber(() => handler(), 'line event');
        }
      });
    },
    ultrasonic(unit = 0, maxCmDistance = 500) {
      if (!bot) { noBot('ultrasonic'); return 0; }
      const cm = bot.sonarCm(maxCmDistance);
      return (num(unit) | 0) === 1 ? Math.floor(cm * 0.3937) : Math.floor(cm);
    },
    setServo(servo, angle = 180) { if (!bot) return noBot('setServo'); bot.setServo(num(servo) | 0, clamp(num(angle), 0, 180)); },
    IR_callback(handler) { dev.handlers.ir.push(handler); },
    IR_Button(button) { if (dev.irVal === 0xffff) return false; return (dev.irVal & 0xff) === (num(button) | 0); },
  };

  // ---------- neopixel (pxt-neopixel) ----------
  class Strip {
    constructor(pin, n, mode, parent = null, start = 0) {
      this.pin = pin; this.n = n; this.mode = mode; this.parent = parent; this.start = start;
      this.buf = parent ? parent.buf : new Array(n).fill(0);
      this.brightness = parent ? parent.brightness : 255;
    }
    _set(i, c) { const idx = this.start + i; if (i >= 0 && i < this.n) this.buf[idx] = num(c) | 0; }
    range(start, length) { const s = clamp(num(start) | 0, 0, this.n); return new Strip(this.pin, clamp(num(length) | 0, 0, this.n - s), this.mode, this, this.start + s); }
    showColor(c) { for (let i = 0; i < this.n; i++) this._set(i, c); this.show(); }
    setPixelColor(i, c) { this._set(num(i) | 0, c); }
    setPixelWhiteLED() {}
    show() { if (this.pin === 115) bot?.setRainbow(this.buf, this.brightness); }
    clear() { for (let i = 0; i < this.n; i++) this._set(i, 0); }
    length() { return this.n; }
    setBrightness(b) { this.brightness = clamp(num(b), 0, 255); if (this.parent) this.parent.brightness = this.brightness; }
    easeBrightness() {}
    shift(k = 1) { k = num(k) | 0; const s = this.buf.slice(this.start, this.start + this.n); for (let i = 0; i < this.n; i++) this.buf[this.start + i] = (i - k >= 0 && i - k < this.n) ? s[i - k] : 0; }
    rotate(k = 1) { k = ((num(k) | 0) % this.n + this.n) % this.n; const s = this.buf.slice(this.start, this.start + this.n); for (let i = 0; i < this.n; i++) this.buf[this.start + i] = s[(i - k + this.n) % this.n]; }
    showRainbow(startHue = 1, endHue = 360) {
      for (let i = 0; i < this.n; i++) { const h = num(startHue) + (num(endHue) - num(startHue)) * (this.n > 1 ? i / (this.n - 1) : 0); this._set(i, neopixel.hsl(h, 99, 50)); }
      this.show();
    }
    showBarGraph(value, high) { const n = Math.round(clamp(Math.abs(num(value)) / (Math.abs(num(high)) || 1), 0, 1) * this.n); for (let i = 0; i < this.n; i++) this._set(i, i < n ? 0x00ff00 : 0); this.show(); }
    setMatrixWidth() {} setMatrixColor() {} power() { return 0; } setPin() {}
  }
  const neopixel = {
    create: (pin, n, mode) => new Strip(num(pin) | 0, clamp(num(n) | 0, 1, 1024), mode),
    colors: (c) => num(c) | 0,
    rgb: (r, g, b) => ((clamp(num(r), 0, 255) & 255) << 16) | ((clamp(num(g), 0, 255) & 255) << 8) | (clamp(num(b), 0, 255) & 255),
    hsl(h, s, l) {
      h = ((num(h) % 360) + 360) % 360; s = clamp(num(s), 0, 99) / 100; l = clamp(num(l), 0, 99) / 100;
      const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
      const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
      return neopixel.rgb((r + m) * 255, (g + m) * 255, (b + m) * 255);
    },
    Strip,
  };

  // ---------- joystickbit (pxt-joystickbit, Joystick:bit V2) ----------
  const J = ENUMS.joystickbitEnums;
  const joystickbit = {
    ...J,
    initJoystickBit() {},
    getRockerValue(rocker) { const j = env.joystick ? env.joystick() : { x: 512, y: 512 }; return Math.round(clamp((num(rocker) | 0) === 2 ? j.y : j.x, 0, 1023)); },
    getButton(pin) { const j = env.joystick ? env.joystick() : { buttons: {} }; return !!j.buttons?.[num(pin) | 0]; },
    onButtonEvent(pin, event, handler) { (dev.handlers.pin[`js${num(pin) | 0}:${num(event) | 0}`] ||= []).push(handler); },
    vibrationMotor(ms) { dev.log(`joystick:bit vibrates for ${ms} ms`, 'info'); },
    setLed() {},
  };

  const mathx = Object.create(Math);
  Object.assign(mathx, {
    randomRange: (a, b) => { a = num(a); b = num(b); if (Number.isInteger(a) && Number.isInteger(b)) { const lo = Math.min(a, b), hi = Math.max(a, b); return lo + Math.floor(Math.random() * (hi - lo + 1)); } return Math.min(a, b) + Math.random() * Math.abs(b - a); },
    randomInt: (n) => Math.floor(Math.random() * num(n)),
    map: (v, a, b, c, d) => { v = num(v); a = num(a); b = num(b); c = num(c); d = num(d); return b === a ? c : (v - a) * (d - c) / (b - a) + c; },
    constrain: (v, lo, hi) => clamp(num(v), num(lo), num(hi)),
    idiv: (a, b) => { const r = Math.trunc(num(a) / num(b)); return Number.isFinite(r) ? r : 0; },
    imul: (a, b) => Math.imul(a, b),
    clamp: (lo, hi, v) => clamp(num(v), num(lo), num(hi)),
  });
  const randint = (a, b) => mathx.randomRange(a, b);

  return {
    basic, loops, input, led, music, radio, control, pins, serial, console: consoleApi,
    cuteBot, neopixel, joystickbit,
    Math: mathx, randint,
    Button: ENUMS.Button, Dimension: ENUMS.Dimension, Rotation: ENUMS.Rotation, Gesture: ENUMS.Gesture, TouchButtonEvent: ENUMS.TouchButtonEvent,
    IconNames: ENUMS.IconNames, ArrowNames: ENUMS.ArrowNames, DigitalPin: ENUMS.DigitalPin, AnalogPin: ENUMS.AnalogPin,
    PinPullMode: ENUMS.PinPullMode, PulseValue: ENUMS.PulseValue, NeoPixelMode: ENUMS.NeoPixelMode, NeoPixelColors: ENUMS.NeoPixelColors,
    BeatFraction: ENUMS.BeatFraction, Note: ENUMS.Note, Melodies: ENUMS.Melodies, MelodyOptions: ENUMS.MelodyOptions, RadioPacketProperty: ENUMS.RadioPacketProperty,
    EventBusSource: ENUMS.EventBusSource,
    images: { iconImage: (i) => i, arrowImage: (a) => a },
    game: { addScore() {}, score: () => 0, setScore() {}, startCountdown() {}, gameOver() {} },
  };
}
