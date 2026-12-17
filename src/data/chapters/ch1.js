// ============================================================================
// 《视界几何》V4 · 第 1 章：晨曦莫兰迪（100% 全新参数化合成关卡，0 外部 GLB）
// ============================================================================
const ISO_PITCH = Math.atan(Math.SQRT1_2);

export const CHAPTER_1 = {
  id: 1,
  key: 'dawn_courtyard',
  name: '晨曦莫兰迪',
  styleId: 'dawn',
  desc: '浮空岩岛 · 罗马拱廊 · 三点滑拱 · 四针转桥 · 八瓣星穹',
  levels: [
    {
      id: 1,
      chapterId: 1,
      name: '晨曦拱庭',
      tip: '推滑拱、转玉臂，借光影错落登星穹',
      cameraMode: 'horizontal',
      initView: 2,
      initYaw: 2 * Math.PI / 2 + Math.PI / 4,
      initPitch: ISO_PITCH,
      frustumScale: 0.84,
      parMoves: 8,
      sliders: [
        { id: 'sl_arch', axis: 'z', min: 0, max: 2, init: 1 }
      ],
      pivots: [
        { id: 'pv_crank', axis: 'y', cx: 1, cy: 2, cz: 4, init: 1 }
      ],
      winGroups: [
        // 右上观星台与切面岩岛向左下平滑合拢，无缝接驳青玉转桥末端 (0,2,4)
        { ids: ['obs0', 'st_obs1', 'st_obs2', 'sw1', 'p2a'], delta: [1, -1, -1] },
        // 左上玫瑰传送门浮岩向八瓣穹顶星亭无缝拼合，还原完整晨曦圣殿
        { ids: ['p2b', 'h_sky'], delta: [1, 1, 1] }
      ],
      blocks: [
        // === 1. 左下/正前起点庭院（暖光拱窗残垣 + 主浮空切面岩岛 + 中庭阶梯） ===
        {
          id: 's', x: 0, y: 0, z: 0, role: 'start', color: 'cream', noPillar: true,
          v4Style: 'startAlcove',
          v4Cfg: {
            island: {
              radiusX: 2.55, radiusZ: 2.35, depth: 3.15, sides: 10, seed: 17,
              offset: [1.35, -0.50, 1.25],
              outcrops: [
                { rx: 1.25, rz: 1.35, depth: 2.15, offset: [2.25, -0.45, 2.25] },
                { rx: 1.25, rz: 1.15, depth: 1.85, offset: [1.85, -0.42, -0.85] }
              ]
            }
          }
        },
        {
          id: 's_w', x: 0, y: 0, z: 1, color: 'cream', noPillar: true,
          v4Style: 'startAlcove',
          v4Cfg: { ruinWall: true, wallSide: '-x' }
        },
        { id: 'st_c',  x: 0, y: 1, z: 2, stairDir: 'z+', color: 'cream', noPillar: true },
        { id: 'dec_c', x: 0, y: 1, z: 3, color: 'cream', noPillar: true },

        // === 2. 左下罗马柱廊观景台（盆栽橄榄树 + 罗马双拱立面 + 暖光提灯拱门） ===
        { id: 'st_l1', x: 1, y: 1, z: 0, stairDir: 'x+', color: 'cream', noPillar: true },
        {
          id: 'bal1', x: 2, y: 1, z: 0, color: 'cream', noPillar: true,
          v4Style: 'colonnadeBalcony',
          v4Cfg: {
            underArch: true,
            underArchFace: '-z',
            balustrades: ['-z'],
            pottedTree: true,
            treePos: [-0.34, 0.50, 0.34]
          }
        },
        { id: 'st_l2', x: 3, y: 2, z: 0, stairDir: 'x+', color: 'cream', noPillar: true },
        {
          id: 'lan', x: 4, y: 2, z: 0, color: 'cream', noPillar: true,
          v4Style: 'colonnadeBalcony',
          v4Cfg: {
            underArch: true,
            underArchFace: '-z',
            balustrades: ['+x'],
            lanternArch: true,
            archAxis: 'z',
            archOffset: -0.26
          }
        },

        // === 3. 中左「三圆点蜜桃滑拱桥」（内嵌双黄铜滑轨，初始停于导轨中段 init:1） ===
        {
          id: 'sl1', x: 4, y: 2, z: 1, role: 'slider', sliderId: 'sl_arch', color: 'terra', noPillar: true,
          v4Style: 'slidingArch',
          v4Cfg: { axis: 'z' }
        },

        // === 4. 中央「双层罗马柱廊拱塔」（下层四向真镂空罗马拱 + 上层通透观景廊亭） ===
        { id: 'tw_b0', x: 4, y: 0, z: 4, walkable: false, color: 'cream', noPillar: true },
        {
          id: 'tw_lo', x: 4, y: 1, z: 4, walkable: false, color: 'cream', noPillar: true,
          v4Style: 'archTowerBay',
          v4Cfg: { tier: 'lower' }
        },
        {
          id: 'tw_hi', x: 4, y: 2, z: 4, color: 'cream', noPillar: true,
          v4Style: 'archTowerBay',
          v4Cfg: { tier: 'upper', balustrades: ['+x', '+z'] }
        },
        { id: 'tw_c',  x: 3, y: 2, z: 4, color: 'sage', noPillar: true },

        // === 5. 中右「青玉悬臂砌石转桥 + 鎏金四针手摇转轮」 ===
        {
          id: 'pv_a', x: 2, y: 2, z: 4, role: 'pivot', pivotId: 'pv_crank', color: 'sage', noPillar: true,
          v4Style: 'crankBridge',
          v4Cfg: { corbel: true }
        },
        {
          id: 'pv_h', x: 1, y: 2, z: 4, role: 'pivot', pivotId: 'pv_crank', color: 'sage', noPillar: true,
          v4Style: 'crankBridge',
          v4Cfg: { isHub: true, corbel: true }
        },
        {
          id: 'pv_b', x: 0, y: 2, z: 4, role: 'pivot', pivotId: 'pv_crank', color: 'sage', noPillar: true,
          v4Style: 'crankBridge',
          v4Cfg: { corbel: true, crankWheel: true, crankFace: '-x' }
        },

        // === 6. 右上「蜜桃双级大阶梯 + 栏杆日印观星台 + 休眠玫瑰菱形传送门 A」 ===
        {
          id: 'obs0', x: -2, y: 3, z: 5, color: 'terra', noPillar: true,
          v4Cfg: {
            island: { radiusX: 1.45, radiusZ: 1.55, depth: 2.35, sides: 8, seed: 42, offset: [0.35, -0.48, 1.45] }
          }
        },
        { id: 'st_obs1', x: -2, y: 4, z: 6, stairDir: 'z+', color: 'terra', noPillar: true },
        { id: 'st_obs2', x: -2, y: 5, z: 7, stairDir: 'z+', color: 'terra', noPillar: true },
        {
          id: 'sw1', x: -2, y: 5, z: 8, role: 'switch', switchGroup: 'sunGate', color: 'terra', noPillar: true,
          v4Style: 'sunObservatory',
          v4Cfg: { sunSeal: true, balustrades: ['-x', '+z'] }
        },
        {
          id: 'p2a', x: -1, y: 5, z: 8, role: 'portal', portalId: 'p2', portalLockGroup: 'sunGate', color: 'cream', noPillar: true,
          v4Style: 'rosePortal',
          v4Cfg: { portalDir: '+z', topColor: 'terra', balustrades: ['+x'] }
        },

        // === 7. 左上浮空孤岛「玫瑰传送门 B + 隐藏星桥 + 珊瑚阶梯 + 六柱八瓣薄荷玉穹顶星亭」 ===
        {
          id: 'p2b', x: 3, y: 6, z: -3, role: 'portal', portalId: 'p2', portalLockGroup: 'sunGate', color: 'cream', noPillar: true,
          v4Style: 'rosePortal',
          v4Cfg: {
            portalDir: '-z',
            island: { radiusX: 1.15, radiusZ: 1.25, depth: 1.80, sides: 8, seed: 73, offset: [0.0, -0.50, 0.35] }
          }
        },
        { id: 'h_sky', x: 3, y: 6, z: -2, hiddenGroup: 'sunGate', color: 'sage', noPillar: true },
        {
          id: 'g0', x: 4, y: 7, z: 0, color: 'cream', noPillar: true,
          v4Cfg: {
            island: { radiusX: 1.45, radiusZ: 1.65, depth: 2.25, sides: 9, seed: 91, offset: [0.0, -0.45, 1.15] }
          }
        },
        { id: 'st_g', x: 4, y: 8, z: 1, stairDir: 'z+', color: 'terra', noPillar: true },
        {
          id: 'g', x: 4, y: 8, z: 2, role: 'goal', color: 'cream', noPillar: true,
          v4Style: 'ribbedCupola',
          v4Cfg: { columns: 6, ribs: 8 }
        }
      ]
    }
  ]
};
