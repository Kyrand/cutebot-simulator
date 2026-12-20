// Radio bus between virtual micro:bits, and the buzzer audio.

export class RadioBus {
  constructor() { this.devices = new Set(); this.listeners = new Set(); }
  add(dev) { this.devices.add(dev); }
  send(from, packet) {
    const p = { ...packet, time: from.runningTime(), from: from.name };
    for (const d of this.devices) {
      if (d === from || d.radioGroup !== from.radioGroup || !d.running) continue;
      d.receiveRadio(p);
    }
    for (const fn of this.listeners) fn(p, from);
  }
  onSend(fn) { this.listeners.add(fn); }
}

export class Audio {
  constructor() { this.ctx = null; this.osc = null; this.gain = null; this.active = new Map(); this.muted = false; this.freqNow = 0; this.listeners = new Set(); }
  ensure() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.osc = this.ctx.createOscillator();
      this.osc.type = 'square';
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      this.gain = this.ctx.createGain(); this.gain.gain.value = 0;
      this.osc.connect(lp); lp.connect(this.gain); this.gain.connect(this.ctx.destination);
      this.osc.start();
    } catch (e) { this.ctx = null; }
  }
  resume() {
    if (!this.ctx && navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // wait for a real gesture
    this.ensure(); this.ctx?.resume?.();
  }
  tone(dev, freq) {
    if (freq > 0) this.ensure();
    if (freq > 0) this.active.set(dev, freq); else this.active.delete(dev);
    const f = this.active.size ? [...this.active.values()].pop() : 0;
    this.freqNow = f;
    for (const fn of this.listeners) fn(f);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (f > 0) { this.osc.frequency.setValueAtTime(f, t); this.gain.gain.setTargetAtTime(this.muted ? 0 : 0.08, t, 0.005); }
    else this.gain.gain.setTargetAtTime(0, t, 0.01);
  }
  volume() {}
  stop(dev) { this.tone(dev, 0); }
  onTone(fn) { this.listeners.add(fn); }
}
