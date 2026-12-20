// Cooperative scheduler driven by simulated time (milliseconds).

export class StopSignal extends Error {
  constructor() { super('program stopped'); this.name = 'StopSignal'; }
}

const channel = new MessageChannel();
const macroQueue = [];
channel.port1.onmessage = () => { const fn = macroQueue.shift(); if (fn) fn(); };
channel.port1.start?.();
// Resolves on the next macrotask (fast, no 4ms clamp) so fiber continuations can run.
export function macroYield() {
  return new Promise(res => { macroQueue.push(res); channel.port2.postMessage(0); });
}

export class Scheduler {
  constructor() {
    this.time = 0;       // simulated ms
    this.timers = [];
    this._seq = 0;
  }
  // Resolve with true at sim time now+ms, or false if aborted.
  sleep(ms, owner) {
    return new Promise(res => {
      this.timers.push({ t: this.time + Math.max(0, ms || 0), seq: this._seq++, res, owner });
    });
  }
  advance(newTime) {
    this.time = newTime;
    if (!this.timers.length) return;
    const due = [];
    const keep = [];
    for (const tm of this.timers) (tm.t <= this.time ? due : keep).push(tm);
    if (!due.length) return;
    this.timers = keep;
    due.sort((a, b) => a.t - b.t || a.seq - b.seq);
    for (const tm of due) tm.res(true);
  }
  abort(owner) {
    const keep = [];
    for (const tm of this.timers) {
      if (!owner || tm.owner === owner) tm.res(false); else keep.push(tm);
    }
    this.timers = keep;
  }
  reset() { this.abort(null); this.time = 0; }
}
