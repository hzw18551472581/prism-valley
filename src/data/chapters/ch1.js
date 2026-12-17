// ============================================================================
// 第 1 章：晨曦庭院（晨曦莫兰迪）— 精简蓝图库（每关 < 1KB）
// ============================================================================
import geoEng from '../../core/engine/geoEngine.js';

const ISO_PITCH = Math.atan(Math.SQRT1_2);

function buildMobiusLevel4() {
  const MOB_CFG = {
    cx: 0, cy: 2.36, cz: 0,
    R: 3.0, halfWidth: 0.52, thick: 0.28, twistPhase: 0,
    gatePivotId: 'pv_mb', gateHitId: 'm2', gateU: Math.PI * 0.5, gateHalfSpan: 0.36
  };
  const mobBlocks = [];
  const mobLinks = [];
  const N = 16;
  for (let k = 0; k < N; k++) {
    const u = (k * Math.PI * 4) / N;
    const sm = geoEng.sampleMobius(MOB_CFG, u);
    const blk = {
      id: 'm' + k,
      x: Math.round(sm.pos.x),
      y: Math.round(sm.pos.y),
      z: Math.round(sm.pos.z),
      mobiusU: u,
      color: k < 8 ? 'cream' : 'sage'
    };
    if (k === 2 || k === 10) { blk.role = 'pivot'; blk.pivotId = 'pv_mb'; blk.mobiusGate = true; }
    if (k === 13) { blk.role = 'switch'; blk.switchGroup = 'mobGate'; }
    if (k === 14) { blk.hiddenGroup = 'mobGate'; }
    mobBlocks.push(blk);
  }
  for (let k2 = 0; k2 < N; k2++) {
    const next = (k2 + 1) % N;
    const lk = { a: 'm' + k2, b: 'm' + next, kind: 'mobius' };
    if (k2 === 1 || k2 === 2 || k2 === 9 || k2 === 10) lk.needPivot = { id: 'pv_mb', rots: [0] };
    mobLinks.push(lk);
  }
  mobLinks.push({ a: 's', b: 'm0', kind: 'mobius' });

  return {
    id: 4,
    chapterId: 1,
    name: '莫比乌斯环殿',
    tip: '咬合扭转环踏向反面，借双枢双印登临环心圣亭',
    cameraMode: 'horizontal',
    initView: 0,
    initYaw: Math.PI / 4,
    initPitch: ISO_PITCH,
    parMoves: 12,
    mobius: MOB_CFG,
    links: mobLinks,
    sliders: [
      { id: 'sl_mb', axis: 'y', min: 0, max: 2, init: 0 }
    ],
    pivots: [
      { id: 'pv_mb', axis: 'x', cx: 0, cy: 2.36, cz: 3.0, init: 3, mobiusGate: true },
      { id: 'pv_sky', axis: 'y', cx: 2, cy: 6, cz: 5, init: 1 }
    ],
    winGroups: [
      { ids: ['m_hi', 'p2a'], delta: [-2, -1.5, 2] },
      { ids: ['g0', 'stg', 'g'], delta: [1, -1, 2], hasGoal: true }
    ],
    blocks: [
      { id: 's',    x: 4, y: 2, z: 0,  role: 'start', color: 'cream' },
      { id: 'dec1', x: 5, y: 2, z: 0,  color: 'sage', decorStyle: 'colonnade' },
      { id: 'sl1',  x: 4, y: 2, z: 1,  role: 'slider', sliderId: 'sl_mb', color: 'terra' },
      ...mobBlocks,
      { id: 'sp1',  x: 2, y: 6, z: 4,  role: 'pivot', pivotId: 'pv_sky', color: 'sage', noPillar: true },
      { id: 'sp2',  x: 2, y: 6, z: 5,  role: 'pivot', pivotId: 'pv_sky', color: 'sage', noPillar: true },
      { id: 'sp3',  x: 2, y: 6, z: 6,  role: 'pivot', pivotId: 'pv_sky', color: 'sage', noPillar: true },
      { id: 'sdec', x: 4, y: 6, z: 5,  color: 'cream', decorStyle: 'window', noPillar: true },
      { id: 'swB',  x: 2, y: 6, z: 7,  role: 'switch', switchGroup: 'crownGate', color: 'terra', pointedBase: true },
      { id: 'm_hi', x: 6, y: 6, z: -2, hiddenGroup: 'mobGate', color: 'sage', pointedBase: true },
      { id: 'p2a',  x: 6, y: 6, z: -3, role: 'portal', portalId: 'p2', portalLockGroup: 'mobGate', color: 'cream', pointedBase: true },
      { id: 'p2b',  x: -1, y: 6, z: 0, role: 'portal', portalId: 'p2', portalLockGroup: 'mobGate', color: 'cream', pointedBase: true },
      { id: 'h_fin',x: -1, y: 6, z: -1, hiddenGroup: 'crownGate', color: 'sage', noPillar: true },
      { id: 'g0',   x: -2, y: 7, z: -3, color: 'cream', pointedBase: true },
      { id: 'stg',  x: -1, y: 8, z: -3, stairDir: 'x+', escherStair: true, color: 'terra' },
      { id: 'g',    x: 0,  y: 8, z: -3, role: 'goal', color: 'cream', pointedBase: true }
    ]
  };
}

export const CHAPTER_1 = {
  id: 1,
  key: 'dawn_courtyard',
  name: '晨曦庭院',
  styleId: 'dawn',
  desc: '彭罗斯回廊 · 悬臂转轴 · 垂直载梯 · 玫瑰传送门',
  levels: [
    {
      id: 1,
      chapterId: 1,
      name: '视界初启',
      tip: '辨虚实断桥，巧借视界跨层登星亭',
      cameraMode: 'horizontal',
      initView: 2,
      initYaw: 2 * Math.PI / 2 + Math.PI / 4,
      initPitch: ISO_PITCH,
      parMoves: 9,
      sliders: [
        { id: 'sl1_v', axis: 'y', min: 0, max: 2, init: 0 }
      ],
      pivots: [
        { id: 'pv1', axis: 'y', cx: -2, cy: 0, cz: 1, init: 3 }
      ],
      winGroups: [
        { ids: ['m1', 'p2a'], delta: [-1, -1.5, -2] },
        { ids: ['p2b', 'stg', 'g'], delta: [-1.5, -1, 1.5], hasGoal: true }
      ],
      blocks: [
        { id: 's',    x: 0,  y: 0, z: 1,  role: 'start', color: 'cream', noPillar: true },
        { id: 'a1',   x: -1, y: 0, z: 1,  role: 'pivot', pivotId: 'pv1', color: 'sage', noPillar: true },
        { id: 'a2',   x: -2, y: 0, z: 1,  role: 'pivot', pivotId: 'pv1', color: 'sage', noPillar: true },
        { id: 'a3',   x: -3, y: 0, z: 1,  role: 'pivot', pivotId: 'pv1', color: 'sage', noPillar: true },
        { id: 'a4',   x: -4, y: 0, z: 1,  color: 'cream', noPillar: true },
        { id: 'v1',   x: -5, y: 0, z: 1,  color: 'cream', noPillar: true },
        { id: 'dec1', x: -2, y: 0, z: -1, color: 'sage', decorStyle: 'colonnade', noPillar: true },
        { id: 'dec2', x: -2, y: 0, z: -2, color: 'cream', decorStyle: 'window', noPillar: true },
        { id: 'l2_1', x: -5, y: 1, z: 1,  walkable: false, color: 'cream', decorStyle: 'colonnade', noPillar: true },
        { id: 'l2_2', x: -5, y: 2, z: 1,  walkable: false, color: 'sage',  decorStyle: 'window', noPillar: true },
        { id: 'l2_3', x: -5, y: 3, z: 1,  walkable: false, color: 'cream', decorStyle: 'colonnade', noPillar: true },
        { id: 'v2',   x: -5, y: 4, z: 1,  role: 'switch', switchGroup: 'lv1Gate', color: 'terra', noPillar: true },
        { id: 'c1',   x: -5, y: 4, z: 0,  color: 'sage', noPillar: true },
        { id: 'c2',   x: -5, y: 4, z: -1, color: 'sage', noPillar: true },
        { id: 'c3',   x: -5, y: 4, z: -2, color: 'sage', noPillar: true },
        { id: 'c4',   x: -5, y: 4, z: -3, color: 'sage', noPillar: true },
        { id: 'sl1',  x: -5, y: 0, z: 2,  role: 'slider', sliderId: 'sl1_v', color: 'terra' },
        { id: 'm1',   x: -3, y: 4, z: 5,  hiddenGroup: 'lv1Gate', color: 'sage' },
        { id: 'p2a',  x: -3, y: 4, z: 6,  role: 'portal', portalId: 'p2', portalLockGroup: 'lv1Gate', color: 'cream' },
        { id: 'p2b',  x: 0,  y: 4, z: -3, role: 'portal', portalId: 'p2', portalLockGroup: 'lv1Gate', color: 'cream' },
        { id: 'stg',  x: 0,  y: 5, z: -4, stairDir: 'z-', escherStair: true, color: 'terra' },
        { id: 'g',    x: 0,  y: 5, z: -5, role: 'goal', color: 'cream' }
      ]
    },
    {
      id: 2,
      chapterId: 1,
      name: '折光双门',
      tip: '双门映虚实，借折桥与滑台跨镜登顶',
      cameraMode: 'horizontal',
      initView: 3,
      initYaw: 3 * Math.PI / 2 + Math.PI / 4,
      initPitch: ISO_PITCH,
      parMoves: 10,
      sliders: [
        { id: 'sl2_x', axis: 'x', min: 0, max: 2, init: 0 }
      ],
      pivots: [
        { id: 'pv2_fold', axis: 'x', cx: 0, cy: 0, cz: -1, init: 1, toggleRots: [1, 0], isOrigami: true }
      ],
      winGroups: [
        { ids: ['p1b', 'e1', 'st1', 'sw1', 'h1'], delta: [-2, -1, 0] },
        { ids: ['p2b', 'w1'], delta: [3, -1, 0] },
        { ids: ['g0', 'stg', 'g'], delta: [0, -2, -1], hasGoal: true }
      ],
      blocks: [
        { id: 's',    x: 0,  y: 0, z: 2,  role: 'start', color: 'cream' },
        { id: 'a0',   x: 0,  y: 0, z: 1,  color: 'cream' },
        { id: 'a1',   x: 0,  y: 0, z: 0,  color: 'cream' },
        { id: 'dec1', x: 1,  y: 0, z: 1,  color: 'sage', decorStyle: 'colonnade' },
        { id: 'dec2', x: 2,  y: 0, z: 1,  color: 'cream', decorStyle: 'window' },
        { id: 'pvh',  x: 0,  y: 0, z: -1, role: 'pivot', pivotId: 'pv2_fold', color: 'sage', isOrigami: true },
        { id: 'pva',  x: 0,  y: 0, z: -2, role: 'pivot', pivotId: 'pv2_fold', color: 'sage', isOrigami: true },
        { id: 'b1',   x: 0,  y: 0, z: -3, color: 'cream', decorStyle: 'colonnade' },
        { id: 'sl1',  x: -4, y: 2, z: -6, role: 'slider', sliderId: 'sl2_x', color: 'terra' },
        { id: 'p1a',  x: -5, y: 2, z: -6, role: 'portal', portalId: 'p1', color: 'sage' },
        { id: 'p1b',  x: 5,  y: 1, z: 0,  role: 'portal', portalId: 'p1', color: 'sage' },
        { id: 'e1',   x: 5,  y: 1, z: -1, color: 'cream', decorStyle: 'colonnade' },
        { id: 'st1',  x: 5,  y: 2, z: -2, stairDir: 'z-', color: 'terra' },
        { id: 'sw1',  x: 5,  y: 2, z: -3, role: 'switch', switchGroup: 'lv2Gate', color: 'terra' },
        { id: 'h1',   x: 4,  y: 2, z: -3, hiddenGroup: 'lv2Gate', color: 'sage' },
        { id: 'p2a',  x: 1,  y: 4, z: -1, role: 'portal', portalId: 'p2', portalLockGroup: 'lv2Gate', color: 'cream' },
        { id: 'p2b',  x: -6, y: 2, z: 0,  role: 'portal', portalId: 'p2', portalLockGroup: 'lv2Gate', color: 'cream' },
        { id: 'w1',   x: -5, y: 2, z: 0,  color: 'sage', decorStyle: 'window' },
        { id: 'g0',   x: -2, y: 4, z: 2,  color: 'cream' },
        { id: 'stg',  x: -1, y: 5, z: 2,  stairDir: 'x+', escherStair: true, color: 'terra' },
        { id: 'g',    x: 0,  y: 5, z: 2,  role: 'goal', color: 'cream' }
      ]
    },
    {
      id: 3,
      chapterId: 1,
      name: '镜影双界',
      tip: '入水寻倒影，借双界机关步步登星穹',
      cameraMode: 'horizontal',
      initView: 0,
      initYaw: 0 * Math.PI / 2 + Math.PI / 4,
      initPitch: ISO_PITCH,
      parMoves: 11,
      mirrorWaterY: 0.5,
      sliders: [
        { id: 'sl3_v', axis: 'y', min: 0, max: 2, init: 0 }
      ],
      pivots: [
        { id: 'pv3_mir', axis: 'y', cx: 0, cy: -1, cz: -1, init: 1 }
      ],
      winGroups: [
        { ids: ['p1a'], delta: [2, -2, -1] },
        { ids: ['u1', 'swB'], delta: [-1, -2, 2] },
        { ids: ['hu1', 'stg', 'g'], delta: [1, -3, 2], hasGoal: true }
      ],
      blocks: [
        { id: 's',    x: 0,  y: 2,  z: 2,  role: 'start', color: 'cream' },
        { id: 'a1',   x: 0,  y: 2,  z: 1,  color: 'cream', decorStyle: 'colonnade' },
        { id: 'dec1', x: -1, y: 2,  z: 2,  color: 'sage', decorStyle: 'window' },
        { id: 'dec2', x: -2, y: 2,  z: 2,  color: 'cream', decorStyle: 'colonnade' },
        { id: 'p1a',  x: -3, y: 4,  z: 3,  role: 'portal', portalId: 'p1', color: 'sage' },
        { id: 'p1b',  x: 0,  y: -1, z: 2,  walkFace: 'bottom', mirrorWalk: true, role: 'portal', portalId: 'p1', color: 'sage', noPillar: true },
        { id: 'm0',   x: 0,  y: -1, z: 1,  walkFace: 'bottom', mirrorWalk: true, color: 'sage', noPillar: true },
        { id: 'mp1',  x: 0,  y: -1, z: 0,  walkFace: 'bottom', mirrorWalk: true, role: 'pivot', pivotId: 'pv3_mir', color: 'sage', noPillar: true },
        { id: 'mp2',  x: 0,  y: -1, z: -1, walkFace: 'bottom', mirrorWalk: true, role: 'pivot', pivotId: 'pv3_mir', color: 'sage', noPillar: true },
        { id: 'mp3',  x: 0,  y: -1, z: -2, walkFace: 'bottom', mirrorWalk: true, role: 'pivot', pivotId: 'pv3_mir', color: 'sage', noPillar: true },
        { id: 'mdec', x: -2, y: -1, z: -1, walkFace: 'bottom', mirrorWalk: true, color: 'cream', noPillar: true },
        { id: 'swA',  x: 0,  y: -1, z: -3, walkFace: 'bottom', mirrorWalk: true, role: 'switch', switchGroup: 'mirGate', color: 'terra', noPillar: true },
        { id: 'hm1',  x: 1,  y: -1, z: -3, walkFace: 'bottom', mirrorWalk: true, hiddenGroup: 'mirGate', color: 'sage', noPillar: true },
        { id: 'p3a',  x: 2,  y: -1, z: -3, walkFace: 'bottom', mirrorWalk: true, role: 'portal', portalId: 'p3', portalLockGroup: 'mirGate', color: 'slate', noPillar: true },
        { id: 'p3b',  x: 4,  y: 2,  z: -1, role: 'portal', portalId: 'p3', portalLockGroup: 'mirGate', color: 'slate' },
        { id: 'sl1',  x: 4,  y: 2,  z: -2, role: 'slider', sliderId: 'sl3_v', color: 'terra' },
        { id: 'u1',   x: 5,  y: 4,  z: -4, color: 'cream', decorStyle: 'colonnade' },
        { id: 'swB',  x: 5,  y: 4,  z: -5, role: 'switch', switchGroup: 'skyCrown', color: 'terra' },
        { id: 'hu1',  x: 1,  y: 6,  z: -4, hiddenGroup: 'skyCrown', color: 'sage' },
        { id: 'stg',  x: 0,  y: 7,  z: -4, stairDir: 'x-', escherStair: true, color: 'terra' },
        { id: 'g',    x: -1, y: 7,  z: -4, role: 'goal', color: 'cream' }
      ]
    },
    buildMobiusLevel4()
  ]
};
