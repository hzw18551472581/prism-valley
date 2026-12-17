#!/usr/bin/env node
import geoEng from '../src/core/engine/geoEngine.js';
import { ENVELOPE } from '../src/render/v4Scene.js';
import { CHAPTER_1 } from '../src/data/chapters/ch1.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

// 1. Check 5-layer zero-clipping ENVELOPE clearances
if (!(ENVELOPE.STATIC < 1.0 && ENVELOPE.SLIDER < ENVELOPE.STATIC && ENVELOPE.PIVOT_ARM <= ENVELOPE.SLIDER && ENVELOPE.PIVOT_CHAMFER >= 0.12)) {
  throw new Error('ENVELOPE clearance violation');
}
console.log('[PASS] ENVELOPE 5-layer zero-clipping clearances');

// 2. Verify every chapter level (solvability + 4D zero-overlap + mechanism & single-view ablations)
const chapters = [CHAPTER_1];
for (const ch of chapters) {
  for (const lv of ch.levels) {
    const w0 = geoEng.createWorld(lv);
    const sol = geoEng.solveFromWorld(w0);
    if (!sol || !sol.ok) throw new Error(`Level ${lv.id} (${lv.name}) UNSOLVABLE`);

    // 4D Overlap enumeration across all slider x pivot states
    const sliders = lv.sliders || [];
    const pivots = lv.pivots || [];
    const slDomains = sliders.map((s) => {
      const arr = [];
      for (let p = s.min; p <= s.max; p++) arr.push({ id: s.id, axis: s.axis, pos: p });
      return arr;
    });
    const pvDomains = pivots
      .filter((p) => !p.mobiusGate)
      .map((p) => (p.toggleRots && p.toggleRots.length ? p.toggleRots : [0, 1, 2, 3]).map((r) => ({ id: p.id, pv: p, rot: r })));
    const combos = (lists) => lists.reduce((acc, cur) => acc.flatMap((a) => cur.map((b) => [...a, b])), [[]]);

    const overlaps = [];
    for (const slState of combos(slDomains)) {
      const slMap = Object.fromEntries(slState.map((s) => [s.id, s]));
      for (const pvState of combos(pvDomains)) {
        const pvMap = Object.fromEntries(pvState.map((p) => [p.id, p]));
        const seen = new Map();
        for (const b of lv.blocks) {
          if (b.mobiusU !== undefined && b.mobiusU !== null) continue;
          let x = b.x, y = b.y, z = b.z;
          if (b.sliderId && slMap[b.sliderId]) {
            const s = slMap[b.sliderId];
            const ax = b.sliderAxis || s.axis;
            const dir = b.sliderDir !== undefined ? b.sliderDir : 1;
            if (ax === 'x') x += s.pos * dir;
            else if (ax === 'y') y += s.pos * dir;
            else z += s.pos * dir;
          }
          if (b.pivotId && pvMap[b.pivotId]) {
            const pm = pvMap[b.pivotId];
            const pv = pm.pv;
            const off = geoEng.rotateOffset3D(x - pv.cx, y - (pv.cy || 0), z - pv.cz, pv.axis || 'y', pm.rot);
            x = pv.cx + off.x;
            y = (pv.cy || 0) + off.y;
            z = pv.cz + off.z;
          }
          const k = `${Math.round(x)},${Math.round(y)},${Math.round(z)}`;
          if (seen.has(k)) overlaps.push(`${seen.get(k)} vs ${b.id} @ ${k}`);
          seen.set(k, b.id);
        }
      }
    }
    if (overlaps.length > 0) throw new Error(`Level ${lv.id} 4D overlaps: ${overlaps.slice(0, 5).join('; ')}`);

    // Mechanism + single-view ablations
    let ablations = 0;
    const assertBlocked = (label, mutator) => {
      const c = clone(lv);
      mutator(c);
      const s = geoEng.solveFromWorld(geoEng.createWorld(c));
      if (s && s.ok) throw new Error(`Level ${lv.id} ablation FAILED [${label}] (leaked in ${s.steps.length} steps)`);
      ablations++;
    };
    for (const pv of pivots) {
      assertBlocked(`no pivot ${pv.id}`, (c) => {
        c.pivots = (c.pivots || []).filter((p) => p.id !== pv.id);
        if (pv.mobiusGate) {
          c.links = (c.links || []).filter((l) => !(l.needPivot && l.needPivot.id === pv.id));
        } else {
          c.blocks = c.blocks.filter((b) => b.pivotId !== pv.id);
        }
      });
    }
    if (sliders.length) assertBlocked('no slider', (c) => { c.sliders = []; c.blocks = c.blocks.filter((b) => !b.sliderId); });
    const switchBlocks = lv.blocks.filter((b) => b.role === 'switch');
    for (const sw of switchBlocks) {
      assertBlocked(`no switch ${sw.id}`, (c) => {
        c.blocks.forEach((b) => { if (b.id === sw.id) { delete b.role; delete b.switchGroup; } });
      });
    }
    const portalIds = [...new Set(lv.blocks.filter((b) => b.role === 'portal' && b.portalId).map((b) => b.portalId))];
    for (const pid of portalIds) {
      assertBlocked(`no portal ${pid}`, (c) => {
        c.blocks.forEach((b) => { if (b.portalId === pid) { delete b.role; delete b.portalId; } });
      });
    }
    for (let v = 0; v < 4; v++) {
      assertBlocked(`fixed view ${v}`, (c) => { c.cameraMode = 'fixed'; c.initView = v; c.initYaw = v * Math.PI / 2 + Math.PI / 4; });
    }

    console.log(`[PASS] Ch.${ch.id} L${lv.id} (${lv.name}) — solve(${sol.steps.length}) + ablations(${ablations}/${ablations}) + 4D zero-overlap(0)`);
  }
}
console.log('ALL PRISM VALLEY PUZZLE AUDITS PASSED!');
