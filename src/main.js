// ============================================================================
// 《视界几何》Prism Valley V4 统一入口（原生 H5 / 微信 / 抖音 / 支付宝同构运行）
// ============================================================================
import geoEng from './core/engine/geoEngine.js';
import v4Scene, { STYLE_ORDER, STYLE_PRESETS } from './render/v4Scene.js';
import { createPlatform, getLaunchParams } from './platform/adapter.js';
import { SoundEngine } from './audio/sound.js';
import { drawSkyBackground, drawHudOverlay } from './ui/hud.js';
import { CHAPTER_1 } from './data/chapters/ch1.js';

const STORAGE_STYLE_KEY = 'pv4_style_v1';
const STORAGE_STARS_KEY = 'pv4_stars_v1';

export function startGame(canvasElement) {
  const platform = createPlatform(canvasElement);
  const sound = new SoundEngine();
  const params = getLaunchParams();

  const session = v4Scene.createSession(platform.glCanvas, {
    createOffscreenCanvas: platform.createOffscreenCanvas,
    uiCanvas: platform.uiCanvas,
    bgCanvas: platform.bgCanvas,
    lowEnd: platform.getSize().lowEnd
  });
  if (!session) {
    if (typeof console !== 'undefined' && console.error) console.error('[PrismValley] WebGL unavailable');
    return null;
  }

  let styleIdx = Math.max(0, STYLE_ORDER.indexOf(params.style || platform.getStorage(STORAGE_STYLE_KEY, 'dawn')));
  const allLevels = CHAPTER_1.levels;
  const starsMap = platform.getStorage(STORAGE_STARS_KEY, {}) || {};
  let levelIdx = 0;
  if (params.level >= 1 && params.level <= allLevels.length) levelIdx = params.level - 1;
  let currentLevel = allLevels[levelIdx];
  let world = null;
  let hitZones = [];

  const camView = {
    overview: false,
    userZoom: 1.0,
    zoom: 1.0,
    pitchOffset: 0,
    panX: 0,
    panY: 0,
    targetPanX: 0,
    targetPanY: 0
  };
  const tapRipple = { x: 0, y: 0, t: 0, ok: true };
  const titleTap = { count: 0, lastAt: 0 };
  const demo = { active: false, steps: [], idx: 0, wait: 0 };
  const drag = { active: false, mode: 'view', sliderId: null, sliderStartPos: 0, sliderAxis2D: { x: 1, y: 0 }, startX: 0, startY: 0, startYaw: 0, startPitch: geoEng.ISO_PITCH, moved: false };
  const pinch = { active: false, startDist: 1, startZoom: 1, startMidX: 0, startMidY: 0, startPanX: 0, startPanY: 0 };
  let lastPlayerFace = 'top';

  function isWorldFlipped(w) {
    if (!w) return false;
    const p = w.targetPitch !== undefined ? w.targetPitch : w.pitch;
    return Math.cos(p) < 0;
  }

  function animatePitchTo(w, targetP, dur = 0.72) {
    if (!w) return;
    w.targetPitch = targetP;
    w.pitchTween = { active: true, from: w.pitch, to: targetP, t: 0, dur };
  }

  function hasMirrorFlip(lv) {
    if (!lv) return false;
    return lv.mirrorWaterY !== undefined || lv.cameraMode === 'full360' || (lv.blocks || []).some((b) => b.walkFace === 'bottom');
  }

  function getParMoves() { return currentLevel.parMoves || 9; }
  function getMaxMoves() { return getParMoves() + 4; }

  function stopDemo() {
    demo.active = false;
    demo.steps = [];
    demo.idx = 0;
  }

  function startDemo() {
    const sol = geoEng.solveFromWorld(world);
    if (!sol || !sol.ok || !sol.steps.length) return;
    demo.active = true;
    demo.steps = sol.steps;
    demo.idx = 0;
    demo.wait = 0.25;
  }

  function loadLevelByIdx(idx, applyLaunchView) {
    levelIdx = Math.max(0, Math.min(allLevels.length - 1, idx));
    stopDemo();
    currentLevel = allLevels[levelIdx];
    world = geoEng.createWorld(currentLevel);
    lastPlayerFace = world.playerFace || 'top';
    if (applyLaunchView && params.view >= 0 && params.view <= 3) {
      geoEng.setCameraOrthoCode(world, params.view);
      world.yaw = world.targetYaw;
      world.pitch = world.targetPitch;
    }
    camView.overview = false;
    camView.userZoom = 1.0;
    camView.panX = camView.targetPanX = 0;
    camView.panY = camView.targetPanY = 0;
  }

  function clampPan() {
    const s = platform.getSize();
    const limX = Math.max(0, (camView.userZoom - 1) * s.width * 0.45);
    const limY = Math.max(0, (camView.userZoom - 1) * s.height * 0.35);
    camView.targetPanX = Math.max(-limX, Math.min(limX, camView.targetPanX));
    camView.targetPanY = Math.max(-limY, Math.min(limY, camView.targetPanY));
  }

  function setUserZoom(z) {
    camView.userZoom = Math.max(0.75, Math.min(2.2, z));
    clampPan();
  }

  function hitHud(x, y) {
    for (let i = hitZones.length - 1; i >= 0; i--) {
      const z = hitZones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
    }
    return null;
  }

  function stepDemo(dt) {
    if (!demo.active || !world || world.won) return;
    if (world.walkSeg) return;
    if (world.pitchTween && world.pitchTween.active) return;
    if (Math.abs(world.targetYaw - world.yaw) > 0.04) return;
    demo.wait -= dt;
    if (demo.wait > 0) return;
    if (demo.idx >= demo.steps.length) { stopDemo(); return; }
    const act = demo.steps[demo.idx++];
    if (act.type === 'cam') {
      geoEng.setCameraOrthoCode(world, act.camCode);
      sound.playRotate(false);
      demo.wait = 0.42;
    } else if (act.type === 'slider') {
      const sl = geoEng.getSliderById(world, act.sliderId);
      if (sl) {
        geoEng.setSliderVisualPos(world, act.sliderId, act.pos);
        geoEng.snapSliderPos(world, act.sliderId);
        sound.playSwitch();
      }
      demo.wait = 0.36;
    } else if (act.type === 'pivot') {
      geoEng.rotatePivot(world, act.pivotId);
      sound.playRotate(true);
      demo.wait = 0.42;
    } else if (act.type === 'walk') {
      geoEng.commandWalkTo(world, act.targetId);
      demo.wait = 0.25;
    }
  }

  platform.onPointerDown((pt) => {
    sound.unlock();
    if (pt.touches && pt.touches.length >= 2) {
      const [t0, t1] = pt.touches;
      pinch.active = true;
      pinch.startDist = Math.max(20, Math.hypot(t1.x - t0.x, t1.y - t0.y));
      pinch.startZoom = camView.userZoom;
      pinch.startMidX = (t0.x + t1.x) * 0.5;
      pinch.startMidY = (t0.y + t1.y) * 0.5;
      pinch.startPanX = camView.targetPanX;
      pinch.startPanY = camView.targetPanY;
      drag.active = false;
      return;
    }

    const hz = hitHud(pt.x, pt.y);
    if (hz) {
      if (hz.id === 'cycle_style') {
        styleIdx = (styleIdx + 1) % STYLE_ORDER.length;
        platform.setStorage(STORAGE_STYLE_KEY, STYLE_ORDER[styleIdx]);
        sound.playSwitch();
      } else if (hz.id === 'reset') {
        loadLevelByIdx(levelIdx, false);
        sound.playRotate(false);
      } else if (hz.id === 'prev_level') {
        if (levelIdx > 0) { loadLevelByIdx(levelIdx - 1, false); sound.playSwitch(); }
      } else if (hz.id === 'next_level') {
        if (levelIdx < allLevels.length - 1) { loadLevelByIdx(levelIdx + 1, false); sound.playSwitch(); }
      } else if (hz.id === 'toggle_overview') {
        camView.overview = !camView.overview;
        sound.playRotate(false);
      } else if (hz.id === 'rot_left') {
        stopDemo();
        const flipped = isWorldFlipped(world);
        geoEng.rotateView(world, flipped ? 1 : -1);
        sound.playRotate(false);
      } else if (hz.id === 'rot_right') {
        stopDemo();
        const flipped = isWorldFlipped(world);
        geoEng.rotateView(world, flipped ? -1 : 1);
        sound.playRotate(false);
      } else if (hz.id === 'flip_pitch') {
        stopDemo();
        const wantP = isWorldFlipped(world) ? geoEng.ISO_PITCH : geoEng.FLIP_PITCH;
        animatePitchTo(world, wantP, 0.72);
        geoEng.rotateView(world, 0);
        sound.playRotate(true);
        platform.vibrateShort('light');
      } else if (hz.id === 'zoom_in') {
        setUserZoom(camView.userZoom + 0.18);
      } else if (hz.id === 'zoom_out') {
        setUserZoom(camView.userZoom - 0.18);
      } else if (hz.id === 'zoom_reset') {
        camView.userZoom = 1.0;
        camView.targetPanX = 0;
        camView.targetPanY = 0;
      } else if (hz.id === 'secret_title') {
        if (demo.active) { stopDemo(); titleTap.count = 0; return; }
        const now = Date.now();
        titleTap.count = (now - titleTap.lastAt < 1200) ? titleTap.count + 1 : 1;
        titleTap.lastAt = now;
        if (titleTap.count >= 3) {
          titleTap.count = 0;
          startDemo();
        }
      }
      return;
    }

    if (demo.active) { stopDemo(); return; }
    if (world.walkSeg) return;

    if (!world.won) {
      const hitB = session.hitTestBlock(pt.x, pt.y, world);
      if (hitB && hitB.sliderId) {
        const sl = geoEng.getSliderById(world, hitB.sliderId);
        if (sl) {
          drag.active = true;
          drag.mode = 'slider';
          drag.sliderId = hitB.sliderId;
          drag.sliderStartPos = sl.pos;
          drag.sliderAxis2D = session.getSliderScreenAxis(world, hitB.sliderId, hitB);
          drag.startX = pt.x;
          drag.startY = pt.y;
          drag.moved = false;
          world._draggingSlider = hitB.sliderId;
          return;
        }
      }
    }

    drag.active = true;
    drag.mode = 'view';
    drag.sliderId = null;
    drag.startX = pt.x;
    drag.startY = pt.y;
    drag.startYaw = world.yaw;
    drag.startPitch = world.pitch;
    drag.moved = false;
    if (world.pitchTween) world.pitchTween.active = false;
  });

  platform.onPointerMove((pt) => {
    if (pt.touches && pt.touches.length >= 2 && pinch.active) {
      const [t0, t1] = pt.touches;
      const d = Math.max(20, Math.hypot(t1.x - t0.x, t1.y - t0.y));
      setUserZoom(pinch.startZoom * (d / pinch.startDist));
      camView.targetPanX = pinch.startPanX + ((t0.x + t1.x) * 0.5 - pinch.startMidX);
      camView.targetPanY = pinch.startPanY + ((t0.y + t1.y) * 0.5 - pinch.startMidY);
      clampPan();
      camView.panX = camView.targetPanX;
      camView.panY = camView.targetPanY;
      return;
    }
    if (!drag.active || world.walkSeg) return;
    const dx = pt.x - drag.startX;
    const dy = pt.y - drag.startY;
    if (Math.hypot(dx, dy) > 12) drag.moved = true;
    if (!drag.moved) return;

    if (drag.mode === 'slider' && drag.sliderId) {
      const { x: ax, y: ay } = drag.sliderAxis2D;
      const lenSq = Math.max(100, ax * ax + ay * ay);
      const deltaUnits = (dx * ax + dy * ay) / lenSq;
      geoEng.setSliderVisualPos(world, drag.sliderId, drag.sliderStartPos + deltaUnits);
      return;
    }

    const dragSign = Math.cos(drag.startPitch) < 0 ? -1 : 1;
    world.yaw = drag.startYaw + dx * 0.0085 * dragSign;
    world.targetYaw = world.yaw;
    if (hasMirrorFlip(currentLevel)) {
      // 纯垂直经线拖动：上拖平滑穿过水盘翻至水下正立（FLIP_PITCH），下拖平滑翻回上界（ISO_PITCH）
      const minP = geoEng.FLIP_PITCH - 0.18;
      const maxP = geoEng.ISO_PITCH + 0.18;
      world.pitch = Math.max(minP, Math.min(maxP, drag.startPitch + dy * 0.0095));
      world.targetPitch = world.pitch;
    }
  });

  platform.onPointerUp((pt) => {
    if (pinch.active) { pinch.active = false; return; }
    if (!drag.active) return;
    const wasMoved = drag.moved;
    const mode = drag.mode;
    const slId = drag.sliderId;
    drag.active = false;
    world._draggingSlider = null;

    if (mode === 'slider' && slId) {
      if (wasMoved) {
        geoEng.snapSliderPos(world, slId);
        sound.playSwitch();
        platform.vibrateShort('light');
        return;
      }
    } else if (wasMoved) {
      if (!world.won) {
        const snapped = Math.round((world.yaw - Math.PI / 4) / (Math.PI / 2));
        world.viewIdx = ((snapped % 4) + 4) % 4;
        world.targetYaw = snapped * (Math.PI / 2) + Math.PI / 4;
        if (hasMirrorFlip(currentLevel)) {
          const midP = (geoEng.ISO_PITCH + geoEng.FLIP_PITCH) * 0.5;
          const snapP = world.pitch < midP ? geoEng.FLIP_PITCH : geoEng.ISO_PITCH;
          const remain = Math.abs(snapP - world.pitch);
          animatePitchTo(world, snapP, Math.max(0.24, Math.min(0.55, remain * 0.32)));
        }
        geoEng.rotateView(world, 0);
        sound.playRotate(false);
      }
      return;
    }

    if (world.won) return;
    const hitB = session.hitTestBlock(pt.x, pt.y, world);
    if (!hitB) return;

    if (hitB.id === '__force_pivot__' && hitB.pivotId) {
      tapRipple.x = pt.x; tapRipple.y = pt.y; tapRipple.t = 1.0;
      tapRipple.ok = Boolean(geoEng.rotatePivot(world, hitB.pivotId));
      if (tapRipple.ok) { sound.playRotate(true); platform.vibrateShort('light'); }
      else sound.playLocked();
      return;
    }

    if (hitB.id === world.playerBlockId) {
      tapRipple.x = pt.x; tapRipple.y = pt.y; tapRipple.t = 1.0; tapRipple.ok = true;
      if (hitB.sliderId && geoEng.toggleSlider(world, hitB.sliderId)) {
        sound.playSwitch(); platform.vibrateShort('light');
      } else if (hitB.pivotId && geoEng.rotatePivot(world, hitB.pivotId)) {
        sound.playRotate(true); platform.vibrateShort('light');
      } else {
        geoEng.triggerPlayerJump(world, 18);
        sound.playHop();
      }
      return;
    }

    const walkRes = geoEng.commandWalkTo(world, hitB.id);
    if (walkRes.ok) {
      tapRipple.x = pt.x; tapRipple.y = pt.y; tapRipple.t = 1.0; tapRipple.ok = true;
      sound.playRotate(walkRes.usedIllusion);
      platform.vibrateShort('light');
      return;
    }

    if (hitB.sliderId && geoEng.toggleSlider(world, hitB.sliderId)) {
      tapRipple.x = pt.x; tapRipple.y = pt.y; tapRipple.t = 1.0; tapRipple.ok = true;
      sound.playSwitch(); platform.vibrateShort('light');
    } else if (hitB.pivotId && geoEng.rotatePivot(world, hitB.pivotId)) {
      tapRipple.x = pt.x; tapRipple.y = pt.y; tapRipple.t = 1.0; tapRipple.ok = true;
      sound.playRotate(true); platform.vibrateShort('light');
    } else {
      tapRipple.x = pt.x; tapRipple.y = pt.y; tapRipple.t = 1.0; tapRipple.ok = false;
      sound.playLocked();
    }
  });

  platform.onWheel((ev) => {
    if (!world || world.won) return;
    setUserZoom(camView.userZoom + (ev.deltaY < 0 ? 0.14 : -0.14));
  });

  loadLevelByIdx(levelIdx, true);

  let lastTs = 0;
  function frame(now) {
    platform.requestFrame(frame);
    const dt = lastTs ? Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000)) : 0.016;
    lastTs = now;

    stepDemo(dt);
    geoEng.updateWorld(world, dt, {
      onPortalStep: () => sound.playPortal(),
      onSwitch: () => { sound.playSwitch(); platform.vibrateShort('medium'); },
      onWin: () => {
        stopDemo();
        const wantView = world.level.initView !== undefined ? world.level.initView : 2;
        const wantYaw = wantView * (Math.PI / 2) + Math.PI / 4;
        let dYaw = wantYaw - world.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        world.viewIdx = wantView;
        world.targetYaw = world.yaw + dYaw;
        animatePitchTo(world, geoEng.ISO_PITCH, 0.65);
        camView.overview = false;
        camView.userZoom = 1.0;
        camView.targetPanX = 0;
        camView.targetPanY = 0;
        world.earnedStars = world.moves <= getParMoves() + 1 ? 3 : (world.moves <= getParMoves() + 3 ? 2 : 1);
        if ((starsMap[currentLevel.id] || 0) < world.earnedStars) {
          starsMap[currentLevel.id] = world.earnedStars;
          platform.setStorage(STORAGE_STARS_KEY, starsMap);
        }
        sound.playWin();
        platform.vibrateShort('medium');
      }
    });

    // 当小巫师经传送门潜入水下倒影面或重返上界时，相机以丝滑五次缓动纯垂直 180° 翻转跟随！
    const curFace = world.playerFace || 'top';
    if (curFace !== lastPlayerFace) {
      lastPlayerFace = curFace;
      if (hasMirrorFlip(currentLevel) && !world.won) {
        animatePitchTo(world, curFace === 'bottom' ? geoEng.FLIP_PITCH : geoEng.ISO_PITCH, 0.72);
      }
    }

    if (tapRipple.t > 0) tapRipple.t = Math.max(0, tapRipple.t - dt * 3.1);

    const s = platform.getSize();
    const targetPitchOff = camView.overview ? 0.30 : 0;
    const winLift = (world.won && !(world.winModalDelay > 0)) ? -Math.round(s.height * 0.115) : 0;
    const k = Math.min(1, dt * 8.5);
    camView.pitchOffset += (targetPitchOff - camView.pitchOffset) * k;
    camView.panX += ((camView.overview ? 0 : camView.targetPanX) - camView.panX) * k;
    camView.panY += ((camView.overview ? 0 : camView.targetPanY + winLift) - camView.panY) * k;

    const styleId = STYLE_ORDER[styleIdx];
    const stylePreset = STYLE_PRESETS[styleId] || STYLE_PRESETS.dawn;

    drawSkyBackground(platform.bgCtx, s.width, s.height, stylePreset, world.yaw, now);
    hitZones = drawHudOverlay(platform.uiCtx, {
      width: s.width,
      height: s.height,
      safeTop: s.safeTop,
      safeBottom: s.safeBottom,
      world,
      stylePreset,
      camView,
      tapRipple,
      demoActive: demo.active,
      parMoves: getParMoves(),
      maxMoves: getMaxMoves(),
      earnedStars: world.earnedStars || 3,
      levelIdx,
      totalLevels: allLevels.length,
      hasMirrorFlip: hasMirrorFlip(currentLevel)
    });

    session.render(world, { styleId, camView }, s.width, s.height, s.dpr, now);
  }

  platform.requestFrame(frame);
  return { platform, session, getWorld: () => world };
}

// 浏览器 H5 或小游戏自动启动
if (typeof document !== 'undefined' && document.getElementById && document.getElementById('gameCanvas')) {
  startGame(document.getElementById('gameCanvas'));
} else if (typeof wx !== 'undefined' || typeof tt !== 'undefined' || typeof my !== 'undefined') {
  startGame();
}
