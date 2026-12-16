// ============================================================================
// 第 1 章：晨曦庭院（晨曦莫兰迪）— 精简蓝图库（每关 < 1KB）
// ============================================================================
const ISO_PITCH = Math.atan(Math.SQRT1_2);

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
    }
  ]
};
