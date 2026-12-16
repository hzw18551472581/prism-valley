// ============================================================================
// 跨端统一平台适配层：原生 H5 / 微信小游戏 (wx) / 抖音小游戏 (tt) / 支付宝小游戏 (my)
// ============================================================================
function detectRuntime() {
  if (typeof wx !== 'undefined' && typeof wx.createCanvas === 'function') return { kind: 'wechat', api: wx };
  if (typeof tt !== 'undefined' && typeof tt.createCanvas === 'function') return { kind: 'douyin', api: tt };
  if (typeof my !== 'undefined' && typeof my.createCanvas === 'function') return { kind: 'alipay', api: my };
  return { kind: 'h5', api: null };
}

const RUNTIME = detectRuntime();
const MINI = RUNTIME.api;
const IS_MINI = Boolean(MINI);

// 小游戏无 DOM 环境的最小 document 垫片（仅服务 Three.js 纹理与 Canvas 创建）
if (IS_MINI) {
  const g = typeof globalThis !== 'undefined' ? globalThis : (typeof GameGlobal !== 'undefined' ? GameGlobal : null);
  if (g) {
    try { if (typeof g.window === 'undefined') g.window = g; } catch (_) {}
    try { if (typeof g.self === 'undefined') g.self = g; } catch (_) {}
    const patchNode = (c) => {
      if (!c) return c;
      try { if (!c.style) c.style = {}; } catch (_) {}
      try { if (typeof c.addEventListener !== 'function') c.addEventListener = () => {}; } catch (_) {}
      try { if (typeof c.removeEventListener !== 'function') c.removeEventListener = () => {}; } catch (_) {}
      return c;
    };
    if (typeof g.document === 'undefined') {
      try {
        g.document = {
          createElement(tag) {
            if (tag === 'canvas' && typeof MINI.createCanvas === 'function') return patchNode(MINI.createCanvas());
            if (tag === 'img' && typeof MINI.createImage === 'function') return patchNode(MINI.createImage());
            return { style: {}, addEventListener() {}, removeEventListener() {} };
          },
          createElementNS(_, tag) {
            return g.document.createElement(tag);
          }
        };
      } catch (_) {}
    }
  }
}

export function getRuntimeKind() {
  return RUNTIME.kind;
}

export function getLaunchParams() {
  const out = { level: 0, seed: '', style: '', view: -1 };
  if (IS_MINI && typeof MINI.getLaunchOptionsSync === 'function') {
    try {
      const opt = MINI.getLaunchOptionsSync();
      const q = (opt && opt.query) || {};
      if (q.level) out.level = parseInt(q.level, 10) || 0;
      if (q.seed) out.seed = String(q.seed);
      if (q.style) out.style = String(q.style);
      if (q.view !== undefined) out.view = parseInt(q.view, 10);
    } catch (_) {}
    return out;
  }
  if (typeof window !== 'undefined' && window.location && window.location.search) {
    const sp = new URLSearchParams(window.location.search);
    if (sp.has('level')) out.level = parseInt(sp.get('level'), 10) || 0;
    if (sp.has('seed')) out.seed = sp.get('seed') || '';
    if (sp.has('style')) out.style = sp.get('style') || '';
    if (sp.has('view')) out.view = parseInt(sp.get('view'), 10);
  }
  return out;
}

export function createPlatform(canvasElement) {
  function readScreen() {
    if (IS_MINI) {
      let info = {};
      try {
        info = typeof MINI.getWindowInfo === 'function' ? MINI.getWindowInfo() : MINI.getSystemInfoSync();
      } catch (_) {}
      const w = info.windowWidth || 390;
      const h = info.windowHeight || 844;
      const statusH = info.statusBarHeight || 24;
      let safeTop = statusH + 50;
      let safeBottom = 18;
      try {
        if (typeof MINI.getMenuButtonBoundingClientRect === 'function') {
          const rect = MINI.getMenuButtonBoundingClientRect();
          if (rect && rect.bottom) safeTop = Math.max(safeTop, Math.ceil(rect.bottom + 12));
        }
        if (info.safeArea && info.safeArea.bottom) {
          safeBottom = Math.max(18, Math.ceil(h - info.safeArea.bottom + 8));
        }
      } catch (_) {}
      const lowEnd = typeof info.benchmarkLevel === 'number' && info.benchmarkLevel > 0 && info.benchmarkLevel < 18;
      return {
        width: w,
        height: h,
        dpr: Math.min(info.pixelRatio || 2, lowEnd ? 1.5 : 2),
        safeTop,
        safeBottom,
        lowEnd
      };
    }
    return {
      width: window.innerWidth || 390,
      height: window.innerHeight || 844,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
      safeTop: 18,
      safeBottom: 16,
      lowEnd: false
    };
  }

  let size = readScreen();

  function createOffscreenCanvas(w, h) {
    const c = IS_MINI ? MINI.createCanvas() : document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  // 主屏幕 WebGL Canvas + 2D 背景/HUD 离屏层（保证 H5 与全部小游戏 100% 一致的单 WebGL 合成）
  const glCanvas = IS_MINI ? MINI.createCanvas() : (canvasElement || document.getElementById('gameCanvas'));
  const bgCanvas = createOffscreenCanvas(size.width * size.dpr, size.height * size.dpr);
  const uiCanvas = createOffscreenCanvas(size.width * size.dpr, size.height * size.dpr);
  const bgCtx = bgCanvas.getContext('2d');
  const uiCtx = uiCanvas.getContext('2d');

  function applyCanvasSizes() {
    size = readScreen();
    const pw = Math.max(1, Math.round(size.width * size.dpr));
    const ph = Math.max(1, Math.round(size.height * size.dpr));
    if (!IS_MINI && glCanvas.style) {
      glCanvas.style.width = size.width + 'px';
      glCanvas.style.height = size.height + 'px';
    }
    if (glCanvas.width !== pw || glCanvas.height !== ph) {
      glCanvas.width = pw;
      glCanvas.height = ph;
    }
    if (bgCanvas.width !== pw || bgCanvas.height !== ph) {
      bgCanvas.width = pw;
      bgCanvas.height = ph;
    }
    if (uiCanvas.width !== pw || uiCanvas.height !== ph) {
      uiCanvas.width = pw;
      uiCanvas.height = ph;
    }
    bgCtx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    uiCtx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
  }
  applyCanvasSizes();

  const listeners = { down: [], move: [], up: [], wheel: [], resize: [], memWarn: [] };

  function emit(arr, payload) {
    for (let i = 0; i < arr.length; i++) arr[i](payload);
  }

  function normTouchList(list) {
    const out = [];
    if (!list) return out;
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      out.push({ x: t.clientX !== undefined ? t.clientX : t.x, y: t.clientY !== undefined ? t.clientY : t.y });
    }
    return out;
  }

  if (IS_MINI) {
    MINI.onTouchStart((e) => {
      const ts = normTouchList(e.touches);
      if (!ts.length) return;
      emit(listeners.down, { x: ts[0].x, y: ts[0].y, touches: ts });
    });
    MINI.onTouchMove((e) => {
      const ts = normTouchList(e.touches);
      if (!ts.length) return;
      emit(listeners.move, { x: ts[0].x, y: ts[0].y, touches: ts });
    });
    MINI.onTouchEnd((e) => {
      const ch = normTouchList(e.changedTouches);
      const ts = normTouchList(e.touches);
      const p = ch[0] || ts[0] || { x: 0, y: 0 };
      emit(listeners.up, { x: p.x, y: p.y, touches: ts });
    });
    if (typeof MINI.onWindowResize === 'function') {
      MINI.onWindowResize(() => { applyCanvasSizes(); emit(listeners.resize, size); });
    }
    if (typeof MINI.onMemoryWarning === 'function') {
      MINI.onMemoryWarning((res) => emit(listeners.memWarn, res));
    }
  } else {
    let mouseDown = false;
    let lastTouchAt = 0;
    const toPt = (ev) => {
      const rect = glCanvas.getBoundingClientRect();
      return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    };
    glCanvas.addEventListener('mousedown', (e) => {
      if (Date.now() - lastTouchAt < 500) return;
      mouseDown = true; emit(listeners.down, toPt(e));
    });
    window.addEventListener('mousemove', (e) => { if (mouseDown) emit(listeners.move, toPt(e)); });
    window.addEventListener('mouseup', (e) => { if (!mouseDown) return; mouseDown = false; emit(listeners.up, toPt(e)); });
    glCanvas.addEventListener('touchstart', (e) => {
      lastTouchAt = Date.now();
      e.preventDefault();
      const rect = glCanvas.getBoundingClientRect();
      const ts = normTouchList(e.touches).map((t) => ({ x: t.x - rect.left, y: t.y - rect.top }));
      if (ts.length) emit(listeners.down, { x: ts[0].x, y: ts[0].y, touches: ts });
    }, { passive: false });
    glCanvas.addEventListener('touchmove', (e) => {
      lastTouchAt = Date.now();
      e.preventDefault();
      const rect = glCanvas.getBoundingClientRect();
      const ts = normTouchList(e.touches).map((t) => ({ x: t.x - rect.left, y: t.y - rect.top }));
      if (ts.length) emit(listeners.move, { x: ts[0].x, y: ts[0].y, touches: ts });
    }, { passive: false });
    glCanvas.addEventListener('touchend', (e) => {
      lastTouchAt = Date.now();
      e.preventDefault();
      const rect = glCanvas.getBoundingClientRect();
      const ch = normTouchList(e.changedTouches).map((t) => ({ x: t.x - rect.left, y: t.y - rect.top }));
      const ts = normTouchList(e.touches).map((t) => ({ x: t.x - rect.left, y: t.y - rect.top }));
      const p = ch[0] || ts[0] || { x: 0, y: 0 };
      emit(listeners.up, { x: p.x, y: p.y, touches: ts });
    }, { passive: false });
    glCanvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      emit(listeners.wheel, { deltaY: e.deltaY });
    }, { passive: false });
    window.addEventListener('resize', () => { applyCanvasSizes(); emit(listeners.resize, size); });
  }

  return {
    runtime: RUNTIME.kind,
    isMini: IS_MINI,
    glCanvas,
    bgCanvas,
    uiCanvas,
    bgCtx,
    uiCtx,
    createOffscreenCanvas,
    getSize: () => size,
    resize: applyCanvasSizes,
    requestFrame: (cb) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(cb) : setTimeout(() => cb(Date.now()), 16)),
    onPointerDown: (fn) => listeners.down.push(fn),
    onPointerMove: (fn) => listeners.move.push(fn),
    onPointerUp: (fn) => listeners.up.push(fn),
    onWheel: (fn) => listeners.wheel.push(fn),
    onResize: (fn) => listeners.resize.push(fn),
    onMemoryWarning: (fn) => listeners.memWarn.push(fn),
    vibrateShort(type = 'light') {
      if (IS_MINI && typeof MINI.vibrateShort === 'function') {
        try { MINI.vibrateShort({ type }); } catch (_) {}
      }
    },
    getStorage(key, fallback) {
      try {
        if (IS_MINI && typeof MINI.getStorageSync === 'function') {
          const v = MINI.getStorageSync(key);
          return v === '' || v === undefined || v === null ? fallback : v;
        }
        const raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (_) {
        return fallback;
      }
    },
    setStorage(key, val) {
      try {
        if (IS_MINI && typeof MINI.setStorageSync === 'function') MINI.setStorageSync(key, val);
        else window.localStorage.setItem(key, JSON.stringify(val));
      } catch (_) {}
    },
    share(payload) {
      if (IS_MINI && typeof MINI.shareAppMessage === 'function') {
        try { MINI.shareAppMessage(payload); return true; } catch (_) {}
      }
      return false;
    }
  };
}
