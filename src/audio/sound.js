// ============================================================================
// 零资产程序化音频引擎（原生 H5 / 微信 wx / 抖音 tt / 支付宝 my 多端兼容）
// ============================================================================
function getMiniGlobal() {
  if (typeof wx !== 'undefined' && wx) return wx;
  if (typeof tt !== 'undefined' && tt) return tt;
  if (typeof my !== 'undefined' && my) return my;
  return null;
}

export class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this._unlocked = false;
  }

  ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      try {
        const mg = getMiniGlobal();
        if (mg && typeof mg.createWebAudioContext === 'function') {
          this.ctx = mg.createWebAudioContext();
        } else if (typeof window !== 'undefined') {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) this.ctx = new AudioCtx();
        }
      } catch (_) {
        return null;
      }
    }
    if (!this.ctx) return null;
    try {
      if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
        this.ctx.resume();
      }
    } catch (_) {}
    return this.ctx;
  }

  unlock() {
    if (this._unlocked) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      if (typeof ctx.resume === 'function' && ctx.state === 'suspended') ctx.resume();
      if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        if (typeof src.start === 'function') src.start(0);
      }
      this._unlocked = true;
    } catch (_) {}
  }

  _tone(type, f0, f1, delay, dur, peak) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playRotate(isLinked) {
    this._tone('triangle', isLinked ? 310 : 240, isLinked ? 540 : 420, 0, 0.12, 0.14);
    if (isLinked) this._tone('sine', 660, 880, 0.03, 0.13, 0.08);
  }

  playSwitch() {
    [587.33, 880].forEach((f, i) => this._tone('sine', f, f, i * 0.06, 0.25, 0.12));
  }

  playPortal() {
    this._tone('sine', 740, 1174.66, 0, 0.20, 0.12);
  }

  playLocked() {
    this._tone('sine', 140, 110, 0, 0.08, 0.08);
  }

  playHop() {
    this._tone('sine', 587.33, 740, 0, 0.14, 0.10);
  }

  playWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this._tone('sine', f, f, i * 0.085, 0.45, 0.12));
  }
}
