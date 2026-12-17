// ============================================================================
// 《视界几何 3D》核心引擎（CommonJS 与浏览器双兼容）
// 支持三阶段视角模式：
// 1. flat (1~30 关)：固定平面等轴视角，专注 3D 滑块、旋转悬臂、机关与初阶攀壁
// 2. horizontal (31~60 关)：水平 360° 旋转，引入 2D 正交视觉错位拼桥与多视角折返
// 3. full360 (61~100 关)：真 360° 全向球面旋转 + 四向垂直墙面重力（right/left/front/back）
// ============================================================================
function createGeoEngine() {
  var ISO_PITCH = Math.atan(Math.SQRT1_2); // 35.264° 标准正交等轴仰角
  var FLIP_PITCH = ISO_PITCH - Math.PI;   // -144.736° 纯垂直 180° 翻转水镜仰角（零侧倾、水下正立变水上！）

  var SIGHT_DIRS = [
    { x:  1, y: 1, z:  1 }, // view 0 (yaw=45°)
    { x: -1, y: 1, z:  1 }, // view 1 (yaw=135°)
    { x: -1, y: 1, z: -1 }, // view 2 (yaw=225°)
    { x:  1, y: 1, z: -1 }  // view 3 (yaw=315°)
  ];

  var STAIR_DIRS = {
    'x+': { x:  1, z:  0 },
    'x-': { x: -1, z:  0 },
    'z+': { x:  0, z:  1 },
    'z-': { x:  0, z: -1 }
  };
  var STAIR_ROT_ORDER = ['x+', 'z+', 'x-', 'z-']; // 每次顺时针旋转 90° (dx,dz -> -dz,dx)

  function rotateStairDir(dir, rot) {
    if (!dir || !STAIR_DIRS[dir]) return null;
    // 注意 pivot 公式 r=1: (dx,dz)->(-dz,dx)，所以 x+(1,0)->z+(0,1)->x-(-1,0)->z-(0,-1)
    var idx = STAIR_ROT_ORDER.indexOf(dir);
    if (idx < 0) return dir;
    return STAIR_ROT_ORDER[(idx + ((rot % 4) + 4) % 4) % 4];
  }

  // 绕 Y / X / Z 轴旋转 90° × r 后的新坐标偏移与表面朝向（与 Three.js 右手系严格一致）
  function rotateOffset3D(dx, dy, dz, axis, rot) {
    var r = ((rot % 4) + 4) % 4;
    var x = dx, y = dy, z = dz, t;
    for (var i = 0; i < r; i++) {
      if (axis === 'x') {
        // Three.js rotX(+PI/2): (y, z) -> (-z, y)
        t = y; y = -z; z = t;
      } else if (axis === 'z') {
        // Three.js rotZ(-PI/2): (x, y) -> (y, -x)
        t = x; x = y; y = -t;
      } else {
        // Three.js rotY(-PI/2): (x, z) -> (-z, x)
        t = x; x = -z; z = t;
      }
    }
    return { x: x, y: y, z: z };
  }

  function rotateFace3D(face, axis, rot, mobiusDual) {
    var f = face || 'top';
    var nx = f === 'right' ? 1 : (f === 'left' ? -1 : 0);
    var ny = f === 'top' ? 1 : (f === 'bottom' ? -1 : 0);
    var nz = f === 'front' ? 1 : (f === 'back' ? -1 : 0);
    var v = rotateOffset3D(nx, ny, nz, axis, rot);
    if (v.y > 0) return 'top';
    if (v.y < 0) return mobiusDual ? 'top' : 'bottom';
    if (v.x > 0) return 'right';
    if (v.x < 0) return 'left';
    if (v.z > 0) return 'front';
    if (v.z < 0) return 'back';
    return 'top';
  }

  // 带踏面规格的楼梯按实际五级模型取高度，并提前柔和抬脚跨过立面。
  // 旧关卡未声明 stairSteps 时保留原有锚点，避免改变其美术资源的落脚位置。
  function sampleWalkSurfaceY(b, x, z) {
    var dx = x - b.vx, dz = z - b.vz;
    if (Math.abs(dx) > 0.62 || Math.abs(dz) > 0.62) return null;
    var dir = STAIR_DIRS[b.effStairDir || b.stairDir];
    if (dir && b.stairSteps) {
      var progress = dx * dir.x + dz * dir.z + 0.5;
      var height = b.vy - 0.5 + b.surfaceOffset;
      for (var i = 0; i < b.stairSteps; i++) {
        var u = Math.max(0, Math.min(1, (progress - i / b.stairSteps + 0.12) / 0.12));
        height += u * u * (3 - 2 * u) / b.stairSteps;
      }
      return height;
    }
    return b.vy + 0.5 + b.surfaceOffset;
  }

  // 参数化 3D 莫比乌斯带采样（双覆盖参数 u ∈ [0, 4π)，u -> u+2π 精准抵达同一位置的反面！）
  function sampleMobius(cfg, u) {
    var cx = cfg.cx || 0;
    var cy = cfg.cy || 0;
    var cz = cfg.cz || 0;
    var R = cfg.R || 3.0;
    var thick = cfg.thick || 0.28;
    var phase = cfg.twistPhase || 0;
    var theta = u;
    var phi = (u - phase) * 0.5;
    var ct = Math.cos(theta), st = Math.sin(theta);
    var cp = Math.cos(phi), sp = Math.sin(phi);
    var erx = ct, erz = st;
    var etx = -st, etz = ct;
    var ewx = cp * erx, ewy = sp, ewz = cp * erz;
    var enx = -sp * erx, eny = cp, enz = -sp * erz;
    var baseX = cx + R * erx;
    var baseY = cy;
    var baseZ = cz + R * erz;
    var off = thick * 0.5;
    return {
      pos: { x: baseX + enx * off, y: baseY + eny * off, z: baseZ + enz * off },
      center: { x: baseX, y: baseY, z: baseZ },
      normal: { x: enx, y: eny, z: enz },
      tangent: { x: etx, y: 0, z: etz },
      widthDir: { x: ewx, y: ewy, z: ewz },
      theta: theta,
      phi: phi
    };
  }

  // 参数化 3D 三叶结彩带采样（u ∈ [0, 2π)，经典三叶结空间打结曲面，天然 3 处立体上穿/下穿！）
  function sampleTrefoil(cfg, u) {
    var cx = cfg.cx || 0;
    var cy = cfg.cy || 2.8;
    var cz = cfg.cz || 0;
    var sXZ = cfg.scaleXZ || 1.15;
    var sY = cfg.scaleY || 0.88;
    var thick = cfg.thick || 0.26;
    var twistAmp = cfg.twistAmp !== undefined ? cfg.twistAmp : 0.48;

    var su = Math.sin(u), cu = Math.cos(u);
    var s2 = Math.sin(2 * u), c2 = Math.cos(2 * u);
    var s3 = Math.sin(3 * u), c3 = Math.cos(3 * u);

    var bx = cx + sXZ * (su + 2 * s2);
    var by = cy + sY * (-s3);
    var bz = cz + sXZ * (cu - 2 * c2);

    // 精确解析切线 dP/du
    var tx = sXZ * (cu + 4 * c2);
    var ty = sY * (-3 * c3);
    var tz = sXZ * (-su + 4 * s2);
    var tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;

    // 右手正交基底：W0 = normalize(UP x T), N0 = normalize(T x W0) => T x W0 = +N0 (与莫比乌斯带绕序完全一致！)
    var w0x = tz, w0y = 0, w0z = -tx;
    var wl = Math.hypot(w0x, w0z) || 1;
    w0x /= wl; w0z /= wl;
    var n0x = ty * w0z - tz * w0y;
    var n0y = tz * w0x - tx * w0z;
    var n0z = tx * w0y - ty * w0x;
    var nl = Math.hypot(n0x, n0y, n0z) || 1;
    n0x /= nl; n0y /= nl; n0z /= nl;

    // 随三叶波峰平滑侧倾的雕塑带身
    var tw = twistAmp * s3;
    var ctw = Math.cos(tw), stw = Math.sin(tw);
    var ewx = ctw * w0x + stw * n0x;
    var ewy = ctw * w0y + stw * n0y;
    var ewz = ctw * w0z + stw * n0z;
    var enx = -stw * w0x + ctw * n0x;
    var eny = -stw * w0y + ctw * n0y;
    var enz = -stw * w0z + ctw * n0z;

    var off = thick * 0.5;
    return {
      pos: { x: bx + enx * off, y: by + eny * off, z: bz + enz * off },
      center: { x: bx, y: by, z: bz },
      normal: { x: enx, y: eny, z: enz },
      tangent: { x: tx, y: ty, z: tz },
      widthDir: { x: ewx, y: ewy, z: ewz },
      theta: u,
      phi: tw
    };
  }

  function hasRibbon(level) {
    return Boolean(level && (level.mobius || level.trefoil));
  }

  function sampleRibbon(level, u) {
    if (level && level.trefoil) return sampleTrefoil(level.trefoil, u);
    if (level && level.mobius) return sampleMobius(level.mobius, u);
    return null;
  }

  function getRibbonPeriod(level) {
    return (level && level.trefoil) ? (Math.PI * 2) : (Math.PI * 4);
  }

  // 计算旅人站在某块表面时的 3D 锚点位置。
  function getFaceSurfacePos(b, world) {
    if (b && b.mobiusU !== null && b.mobiusU !== undefined && world && hasRibbon(world.level)) {
      var sm = sampleRibbon(world.level, b.mobiusU);
      return { x: sm.pos.x, y: sm.pos.y, z: sm.pos.z, face: 'mobius', normal: sm.normal, tangent: sm.tangent };
    }
    if (b.effStairDir || b.stairDir) {
      return { x: b.vx, y: b.stairSteps ? sampleWalkSurfaceY(b, b.vx, b.vz) : b.vy + 0.15, z: b.vz, face: 'top' };
    }
    var face = b.walkFace || 'top';
    if (face === 'right') return { x: b.vx + 0.5, y: b.vy, z: b.vz, face: 'right' };
    if (face === 'left')  return { x: b.vx - 0.5, y: b.vy, z: b.vz, face: 'left' };
    if (face === 'front') return { x: b.vx, y: b.vy, z: b.vz + 0.5, face: 'front' };
    if (face === 'back')  return { x: b.vx, y: b.vy, z: b.vz - 0.5, face: 'back' };
    if (face === 'bottom') return { x: b.vx, y: b.vy - 0.5, z: b.vz, face: 'bottom' };
    return { x: b.vx, y: b.vy + 0.5 + b.surfaceOffset, z: b.vz, face: 'top' };
  }

  function createWorld(levelDef) {
    var blocks = levelDef.blocks.map(function (b, idx) {
      var hiddenGroup = b.hiddenGroup || (b.hiddenUntilSwitch ? 'default' : null);
      return {
        id: b.id || ('b_' + idx),
        x: b.x,
        y: b.y,
        z: b.z,
        baseX: b.x,
        baseY: b.y,
        baseZ: b.z,
        vx: b.x,
        vy: b.y,
        vz: b.z,
        walkable: b.walkable !== false,
        walkFace: b.walkFace || 'top', // 'top' | 'right' | 'left' | 'front' | 'back' | 'bottom'
        baseWalkFace: b.walkFace || 'top',
        mobiusDual: Boolean(b.mobiusDual),
        mobiusU: b.mobiusU !== undefined ? b.mobiusU : null,
        mobiusGate: Boolean(b.mobiusGate),
        mirrorWalk: Boolean(b.mirrorWalk),
        origami: Boolean(b.origami),
        needPivotRot: b.needPivotRot || null,
        shrineStatic: Boolean(b.shrineStatic),
        penroseLine: b.penroseLine || null,
        noPillar: Boolean(b.noPillar),
        stairDir: b.stairDir || null,  // 'x+' | 'x-' | 'z+' | 'z-'
        effStairDir: b.stairDir || null,
        stairSteps: b.stairSteps || 0,
        surfaceOffset: b.surfaceOffset || 0,
        decor: b.decor || null,        // 'arch' | 'spire' | null
        decorShape: b.decorShape || null,
        decorStyle: b.decorStyle || null,
        decorCap: b.decorCap || null,
        v4Style: b.v4Style || null,
        v4Cfg: b.v4Cfg || null,
        cylHeight: b.cylHeight || 1,
        pointedBase: Boolean(b.pointedBase),
        mistBase: Boolean(b.mistBase),
        color: b.color || 'cream',
        role: b.role || 'normal', // 'normal' | 'start' | 'goal' | 'switch' | 'slider' | 'pivot' | 'portal'
        sliderId: b.sliderId || null,
        sliderDir: b.sliderDir !== undefined ? b.sliderDir : 1,
        sliderAxis: b.sliderAxis || null,
        pivotId: b.pivotId || null,
        portalId: b.portalId || null,
        portalLockGroup: b.portalLockGroup || null,
        switchGroup: b.switchGroup || 'default',
        hiddenGroup: hiddenGroup,
        hiddenUntilSwitch: Boolean(hiddenGroup),
        visible: !hiddenGroup,
        roofY: b.roofY !== undefined ? b.roofY : null
      };
    });

    var sliders = (levelDef.sliders || []).map(function (s) {
      return {
        id: s.id,
        axis: s.axis || 'y',
        min: s.min !== undefined ? s.min : 0,
        max: s.max !== undefined ? s.max : 2,
        pos: s.init || 0,
        visualPos: s.init || 0,
        stepDir: 1
      };
    });

    var pivots = (levelDef.pivots || []).map(function (p) {
      return {
        id: p.id,
        axis: p.axis || 'y', // 'y' 水平转桥 | 'x'/'z' 立式莫比乌斯/折纸翻转轴
        cx: p.cx,
        cy: p.cy !== undefined ? p.cy : 0,
        cz: p.cz,
        rot: p.init || 0,
        lockWhileRiding: Boolean(p.lockWhileRiding),
        mobiusGate: Boolean(p.mobiusGate),
        origami: Boolean(p.origami),
        toggleRots: p.toggleRots ? p.toggleRots.slice() : null
      };
    });

    var startBlock = blocks[0];
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i].role === 'start') { startBlock = blocks[i]; break; }
    }

    var initView = levelDef.initView || 0;
    var initYaw = levelDef.initYaw !== undefined ? levelDef.initYaw : (initView * Math.PI / 2 + Math.PI / 4);
    var initPitch = levelDef.initPitch !== undefined ? levelDef.initPitch : ISO_PITCH;

    var world = {
      level: levelDef,
      cameraMode: levelDef.cameraMode || 'full360', // 'flat' | 'horizontal' | 'full360'
      blocks: blocks,
      sliders: sliders,
      pivots: pivots,
      viewIdx: initView,
      yaw: initYaw,
      targetYaw: initYaw,
      pitch: initPitch,
      targetPitch: initPitch,
      switchTriggered: false,
      triggeredGroups: {},
      playerBlockId: startBlock.id,
      playerPos: { x: 0, y: 0, z: 0 },
      playerNormal: null,
      playerMoveDir: null,
      playerFace: startBlock.walkFace || 'top',
      walkQueue: [],
      walkSeg: null,
      won: false,
      moves: 0,
      illusionPairs: []
    };

    var sp = getFaceSurfacePos(startBlock, world);
    world.playerPos.x = sp.x;
    world.playerPos.y = sp.y;
    world.playerPos.z = sp.z;
    world.playerNormal = sp.normal || null;

    syncMechanismPositions(world, true);
    world.illusionPairs = findIllusionSeams(world);
    return world;
  }

  function getBlockById(world, id) {
    for (var i = 0; i < world.blocks.length; i++) {
      if (world.blocks[i].id === id) return world.blocks[i];
    }
    return null;
  }

  function getSliderById(world, sliderId) {
    for (var i = 0; i < world.sliders.length; i++) {
      if (world.sliders[i].id === sliderId) return world.sliders[i];
    }
    return null;
  }

  function syncMechanismPositions(world, snapVisual) {
    var sliderMap = {};
    for (var si = 0; si < world.sliders.length; si++) sliderMap[world.sliders[si].id] = world.sliders[si];
    var pivotMap = {};
    for (var pi = 0; pi < world.pivots.length; pi++) pivotMap[world.pivots[pi].id] = world.pivots[pi];

    for (var i = 0; i < world.blocks.length; i++) {
      var b = world.blocks[i];
      var nx = b.baseX;
      var ny = b.baseY;
      var nz = b.baseZ;
      var vx = b.baseX;
      var vy = b.baseY;
      var vz = b.baseZ;

      if (b.sliderId && sliderMap[b.sliderId]) {
        var sl = sliderMap[b.sliderId];
        var ax = b.sliderAxis || sl.axis;
        var dir = b.sliderDir || 1;
        if (ax === 'x') { nx = b.baseX + sl.pos * dir; vx = b.baseX + sl.visualPos * dir; }
        if (ax === 'y') { ny = b.baseY + sl.pos * dir; vy = b.baseY + sl.visualPos * dir; }
        if (ax === 'z') { nz = b.baseZ + sl.pos * dir; vz = b.baseZ + sl.visualPos * dir; }
      }

      b.effStairDir = b.stairDir || null;
      b.walkFace = b.baseWalkFace || 'top';
      if (b.pivotId && pivotMap[b.pivotId] && !pivotMap[b.pivotId].mobiusGate) {
        var pv = pivotMap[b.pivotId];
        var pvAxis = pv.axis || 'y';
        var r = ((pv.rot % 4) + 4) % 4;
        var ro = rotateOffset3D(nx - pv.cx, ny - pv.cy, nz - pv.cz, pvAxis, r);
        nx = pv.cx + ro.x;
        ny = pv.cy + ro.y;
        nz = pv.cz + ro.z;
        b.walkFace = rotateFace3D(b.baseWalkFace || 'top', pvAxis, r, b.mobiusDual);
        if (b.stairDir && pvAxis === 'y') b.effStairDir = rotateStairDir(b.stairDir, r);
        if (snapVisual) { vx = nx; vy = ny; vz = nz; }
      }

      b.x = Math.round(nx);
      b.y = Math.round(ny);
      b.z = Math.round(nz);
      if (snapVisual) {
        b.vx = vx;
        b.vy = vy;
        b.vz = vz;
      }
    }

    if (snapVisual && !world.walkSeg) {
      var pb = getBlockById(world, world.playerBlockId);
      if (pb) {
        var sp = getFaceSurfacePos(pb, world);
        world.playerPos.x = sp.x;
        world.playerPos.y = sp.y;
        world.playerPos.z = sp.z;
        world.playerFace = sp.face;
        world.playerNormal = sp.normal || null;
      }
    }
  }

  function normAngleSigned(a) {
    var twoPi = Math.PI * 2;
    var d = ((a % twoPi) + twoPi) % twoPi;
    if (d > Math.PI) d -= twoPi;
    return d;
  }

  // 检测当前相机是否处于有效正交对齐态：
  // 1. iso (上等轴 +35.264°, yaw=45/135/225/315°)
  // 2. topdown (正顶视 +90°, 仅 full360)：高度 Y 坍缩，无遮挡顶面可跨高度直连
  // 3. side (正侧视 0°, yaw=0/90/180/270°, 仅 full360)：景深坍缩，同朝向无遮挡垂直墙面可跨深直连
  function getOrthoAlignment(world) {
    var yaw = world.targetYaw !== undefined ? world.targetYaw : (world.yaw || 0);
    var pitch = world.targetPitch !== undefined ? world.targetPitch : (world.pitch !== undefined ? world.pitch : ISO_PITCH);
    var pNorm = normAngleSigned(pitch);

    // 1. 正顶视 (+90°)
    if (world.cameraMode === 'full360' && Math.abs(pNorm - Math.PI / 2) < 0.22) {
      return { kind: 'topdown' };
    }

    // 2. 标准上等轴 (+35.264°)
    if (Math.abs(pNorm - ISO_PITCH) < 0.20) {
      var step = Math.round((yaw - Math.PI / 4) / (Math.PI / 2));
      var idealYaw = step * (Math.PI / 2) + Math.PI / 4;
      if (Math.abs(normAngleSigned(yaw - idealYaw)) < 0.20) {
        return { kind: 'iso', viewIdx: ((step % 4) + 4) % 4 };
      }
    }

    // 3. 正侧视 (0°, 四向正方位)
    if (world.cameraMode === 'full360' && Math.abs(pNorm) < 0.20) {
      var cStep = Math.round(yaw / (Math.PI / 2));
      var idealSideYaw = cStep * (Math.PI / 2);
      if (Math.abs(normAngleSigned(yaw - idealSideYaw)) < 0.20) {
        var dirIdx = ((cStep % 4) + 4) % 4; // 0:right(+X), 1:front(+Z), 2:left(-X), 3:back(-Z)
        var faceNames = ['right', 'front', 'left', 'back'];
        return { kind: 'side', dirIdx: dirIdx, face: faceNames[dirIdx] };
      }
    }

    return null;
  }

  function isIsoAligned(world) {
    var al = getOrthoAlignment(world);
    return Boolean(al && al.kind === 'iso');
  }

  function isFaceCovered(world, block) {
    if (block.mobiusU !== null && block.mobiusU !== undefined) return false;
    var face = block.walkFace || 'top';
    var ox = face === 'right' ? 1 : (face === 'left' ? -1 : 0);
    var oy = face === 'top' ? 1 : (face === 'bottom' ? -1 : 0);
    var oz = face === 'front' ? 1 : (face === 'back' ? -1 : 0);
    for (var i = 0; i < world.blocks.length; i++) {
      var o = world.blocks[i];
      if (!o.visible || o.id === block.id) continue;
      if (o.x === block.x + ox && o.y === block.y + oy && o.z === block.z + oz) return true;
    }
    return false;
  }

  function isPortalUnlocked(world, b) {
    if (!b || !b.portalLockGroup) return true;
    return Boolean(world && world.triggeredGroups && world.triggeredGroups[b.portalLockGroup]);
  }

  function isBlockStateActive(world, b) {
    if (!b || !b.needPivotRot) return true;
    var req = b.needPivotRot;
    for (var i = 0; i < (world.pivots || []).length; i++) {
      var pv = world.pivots[i];
      if (pv.id === req.id) {
        var curR = ((pv.rot % 4) + 4) % 4;
        var allow = req.rots || [req.rot];
        return allow.indexOf(curR) >= 0;
      }
    }
    return false;
  }

  // 判断两块之间是否连通（同面 3D 邻接 / 90° 重力翻墙转折 / 2D 视角错位拼接）
  function checkEdge(world, a, b, viewIdx) {
    if (!a.visible || !b.visible || !a.walkable || !b.walkable) return null;
    if (!isBlockStateActive(world, a) || !isBlockStateActive(world, b)) return null;
    if ((a.walkFace === 'bottom' && !a.mirrorWalk) || (b.walkFace === 'bottom' && !b.mirrorWalk)) return null;
    if (isFaceCovered(world, a) || isFaceCovered(world, b)) return null;

    var fa = a.walkFace || 'top';
    var fb = b.walkFace || 'top';
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var dz = b.z - a.z;

    // 0. 空间传送拱门（同 portalId 的两座可见且已解锁门户双向瞬移连通）
    if (a.role === 'portal' && b.role === 'portal' && a.portalId && a.portalId === b.portalId) {
      if (isPortalUnlocked(world, a) && isPortalUnlocked(world, b)) {
        return { type: 'portal', from: a.id, to: b.id };
      }
    }

    // 0.25 参数化莫比乌斯带与显式自定义连通边（支持旋转闸门 / 滑块 / 视角 / 开关门控）
    var customLinks = world.level && world.level.links;
    if (customLinks && customLinks.length) {
      for (var li = 0; li < customLinks.length; li++) {
        var lk = customLinks[li];
        if ((lk.a === a.id && lk.b === b.id) || (lk.a === b.id && lk.b === a.id)) {
          var okLink = true;
          if (lk.needPivot) {
            var pvNeed = null;
            for (var pvi = 0; pvi < world.pivots.length; pvi++) {
              if (world.pivots[pvi].id === lk.needPivot.id) { pvNeed = world.pivots[pvi]; break; }
            }
            var curR = pvNeed ? ((pvNeed.rot % 4) + 4) % 4 : -1;
            var allowRots = lk.needPivot.rots || [lk.needPivot.rot];
            if (allowRots.indexOf(curR) < 0) okLink = false;
          }
          if (okLink && lk.needSlider) {
            var slNeed = getSliderById(world, lk.needSlider.id);
            if (!slNeed || slNeed.pos !== lk.needSlider.pos) okLink = false;
          }
          if (okLink && lk.needSwitchGroup) {
            if (!world.triggeredGroups || !world.triggeredGroups[lk.needSwitchGroup]) okLink = false;
          }
          if (okLink && lk.needView !== undefined && lk.needView !== null) {
            var alLk = getOrthoAlignment(world);
            if (!alLk || alLk.kind !== 'iso' || alLk.viewIdx !== lk.needView) okLink = false;
          }
          if (okLink) {
            return { type: lk.kind || 'mobius', from: a.id, to: b.id };
          }
        }
      }
    }
    if ((a.mobiusU !== null && a.mobiusU !== undefined) || (b.mobiusU !== null && b.mobiusU !== undefined)) {
      return null;
    }

    // 0.5 纪念碑谷立体石阶梯连通（高端接同层平顶或高一级同向石阶，低端接低一层平顶或低一级同向石阶）
    var saDir = a.effStairDir;
    var sbDir = b.effStairDir;
    if (saDir || sbDir) {
      if (saDir && !sbDir && fb === 'top') {
        var va = STAIR_DIRS[saDir];
        if ((dx === va.x && dz === va.z && dy === 0) || (dx === -va.x && dz === -va.z && dy === -1)) {
          return { type: 'real', from: a.id, to: b.id };
        }
      } else if (!saDir && sbDir && fa === 'top') {
        var vb = STAIR_DIRS[sbDir];
        if ((dx === -vb.x && dz === -vb.z && dy === 0) || (dx === vb.x && dz === vb.z && dy === 1)) {
          return { type: 'real', from: a.id, to: b.id };
        }
      } else if (saDir && sbDir && saDir === sbDir) {
        var vs = STAIR_DIRS[saDir];
        if ((dx === vs.x && dz === vs.z && dy === 1) || (dx === -vs.x && dz === -vs.z && dy === -1)) {
          return { type: 'real', from: a.id, to: b.id };
        }
      }
      return null;
    }

    // 1. 同面真实 3D 邻接
    if (fa === fb) {
      if ((fa === 'top' || (fa === 'bottom' && a.mirrorWalk && b.mirrorWalk)) && dy === 0 && (Math.abs(dx) + Math.abs(dz) === 1)) {
        return { type: 'real', from: a.id, to: b.id };
      }
      if ((fa === 'right' || fa === 'left') && dx === 0 && (Math.abs(dy) + Math.abs(dz) === 1)) {
        return { type: 'real', from: a.id, to: b.id };
      }
      if ((fa === 'front' || fa === 'back') && dz === 0 && (Math.abs(dx) + Math.abs(dy) === 1)) {
        return { type: 'real', from: a.id, to: b.id };
      }
    }

    // 2. 90° 立体重力翻墙转折（顶面 <-> 四向垂直墙面，以及相邻墙面内角/外角）
    if (fa === 'top' && fb === 'right' && ((dx === -1 && dy === 1 && dz === 0) || (dx === 1 && dy === 0 && dz === 0))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'right' && fb === 'top' && ((dx === 1 && dy === -1 && dz === 0) || (dx === -1 && dy === 0 && dz === 0))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'top' && fb === 'left' && ((dx === 1 && dy === 1 && dz === 0) || (dx === -1 && dy === 0 && dz === 0))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'left' && fb === 'top' && ((dx === -1 && dy === -1 && dz === 0) || (dx === 1 && dy === 0 && dz === 0))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'top' && fb === 'front' && ((dx === 0 && dy === 1 && dz === -1) || (dx === 0 && dy === 0 && dz === 1))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'front' && fb === 'top' && ((dx === 0 && dy === -1 && dz === 1) || (dx === 0 && dy === 0 && dz === -1))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'top' && fb === 'back' && ((dx === 0 && dy === 1 && dz === 1) || (dx === 0 && dy === 0 && dz === -1))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'back' && fb === 'top' && ((dx === 0 && dy === -1 && dz === -1) || (dx === 0 && dy === 0 && dz === 1))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    // 相邻垂直墙面转角（内角与外角）
    if (fa === 'right' && fb === 'front' && ((dx === 1 && dy === 0 && dz === -1) || (dx === 0 && dy === 0 && dz === 0))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'front' && fb === 'right' && ((dx === -1 && dy === 0 && dz === 1) || (dx === 0 && dy === 0 && dz === 0))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'left' && fb === 'back' && ((dx === -1 && dy === 0 && dz === 1) || (dx === 0 && dy === 0 && dz === 0))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'back' && fb === 'left' && ((dx === 1 && dy === 0 && dz === -1) || (dx === 0 && dy === 0 && dz === 0))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'right' && fb === 'back' && ((dx === 1 && dy === 0 && dz === 1))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'back' && fb === 'right' && ((dx === -1 && dy === 0 && dz === -1))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'left' && fb === 'front' && ((dx === -1 && dy === 0 && dz === -1))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }
    if (fa === 'front' && fb === 'left' && ((dx === 1 && dy === 0 && dz === 1))) {
      return { type: 'gravity', from: a.id, to: b.id };
    }

    // 3. 正交视界错位拼接（等轴 +35.26° / 顶视 +90° / 侧视 0° — 所见即所达！）
    if (world.cameraMode !== 'flat') {
      var align = getOrthoAlignment(world);
      if (align && align.kind === 'iso' && fa === 'top' && fb === 'top') {
        var effV = align.viewIdx !== undefined ? align.viewIdx : (((viewIdx % 4) + 4) % 4);
        var sd = SIGHT_DIRS[effV];
        var steps = [
          { x: 1, z: 0 }, { x: -1, z: 0 },
          { x: 0, z: 1 }, { x: 0, z: -1 }
        ];
        for (var i = 0; i < steps.length; i++) {
          var dotStep = steps[i].x * sd.x + steps[i].z * sd.z;
          // 纪念碑谷核心光学定律：近处高块必须位于远处低块的屏幕下方（ry * dotStep > 0），
          // 否则近块的侧面墙体会向下覆盖远块顶面，视觉上会穿帮成两层！
          if (dy * dotStep <= 0) continue;
          var rx = dx - steps[i].x;
          var ry = dy;
          var rz = dz - steps[i].z;
          if (ry !== 0 && rx === ry * sd.x && rz === ry * sd.z) {
            if (isSightOccluded(world, a, b, sd, steps[i])) return null;
            return { type: 'illusion', mode: 'iso', viewIdx: effV, from: a.id, to: b.id };
          }
        }
      } else if (align && align.kind === 'topdown' && fa === 'top' && fb === 'top') {
        if (dy !== 0 && (Math.abs(dx) + Math.abs(dz) === 1)) {
          if (isTopDownOccluded(world, a) || isTopDownOccluded(world, b)) return null;
          return { type: 'illusion', mode: 'topdown', from: a.id, to: b.id };
        }
      } else if (align && align.kind === 'side' && fa === align.face && fb === align.face) {
        if (fa === 'right' || fa === 'left') {
          if (dx !== 0 && (Math.abs(dy) + Math.abs(dz) === 1)) {
            if (isSideOccluded(world, a, fa) || isSideOccluded(world, b, fa)) return null;
            return { type: 'illusion', mode: 'side', from: a.id, to: b.id };
          }
        } else if (fa === 'front' || fa === 'back') {
          if (dz !== 0 && (Math.abs(dx) + Math.abs(dy) === 1)) {
            if (isSideOccluded(world, a, fa) || isSideOccluded(world, b, fa)) return null;
            return { type: 'illusion', mode: 'side', from: a.id, to: b.id };
          }
        }
      }
    }

    return null;
  }

  function isTopDownOccluded(world, target) {
    for (var i = 0; i < world.blocks.length; i++) {
      var c = world.blocks[i];
      if (!c.visible || c.id === target.id) continue;
      if (c.x === target.x && c.z === target.z && c.y > target.y) return true;
    }
    return false;
  }

  function isSideOccluded(world, target, face) {
    for (var i = 0; i < world.blocks.length; i++) {
      var c = world.blocks[i];
      if (!c.visible || c.id === target.id) continue;
      if (face === 'right' && c.y === target.y && c.z === target.z && c.x > target.x) return true;
      if (face === 'left'  && c.y === target.y && c.z === target.z && c.x < target.x) return true;
      if (face === 'front' && c.x === target.x && c.y === target.y && c.z > target.z) return true;
      if (face === 'back'  && c.x === target.x && c.y === target.y && c.z < target.z) return true;
    }
    return false;
  }

  // 检测前景/接缝是否有可见方块或亭顶遮挡错位拼接（杜绝穿阶梯、穿枢轴、穿穹顶跳跃）
  function isSightOccluded(world, a, b, sd, step) {
    if (a.roofY !== null && b.y >= a.roofY) return true;
    if (b.roofY !== null && a.y >= b.roofY) return true;
    for (var i = 0; i < world.blocks.length; i++) {
      var c = world.blocks[i];
      if (!c.visible || c.id === a.id || c.id === b.id) continue;
      if (occludesTopInRay(a, c, sd) || occludesTopInRay(b, c, sd)) return true;
      if (step) {
        if (c.x === a.x + step.x && c.z === a.z + step.z) {
          if (c.y === a.y + 1 || (c.y === a.y && !c.walkable)) return true;
        }
        if (c.x === b.x - step.x && c.z === b.z - step.z) {
          if (c.y === b.y + 1 || (c.y === b.y && !c.walkable)) return true;
        }
      }
    }
    return false;
  }

  function occludesTopInRay(target, blocker, sd) {
    var dx = blocker.x - target.x;
    var dy = blocker.y - target.y;
    var dz = blocker.z - target.z;
    var m = dx * sd.x;
    if (m >= 1 && dx === m * sd.x && dz === m * sd.z && (dy === m || dy === m + 1)) {
      return true;
    }
    return false;
  }

  function findIllusionSeams(world) {
    var pairs = [];
    if (world.cameraMode === 'flat') return pairs;
    for (var i = 0; i < world.blocks.length; i++) {
      for (var j = i + 1; j < world.blocks.length; j++) {
        var edge = checkEdge(world, world.blocks[i], world.blocks[j], world.viewIdx);
        if (edge && edge.type === 'illusion') {
          pairs.push({ a: world.blocks[i], b: world.blocks[j] });
        }
      }
    }
    return pairs;
  }

  function findPath(world, targetBlockId) {
    var startId = world.playerBlockId;
    if (startId === targetBlockId) return [startId];

    // 加权最短路：实体路面/阶梯/传送门代价=1，视错觉跃迁代价=20，杜绝有实路时反抄错位捷径穿模型
    var dist = {};
    var prev = {};
    var visited = {};
    dist[startId] = 0;
    var open = [startId];

    while (open.length > 0) {
      var bestIdx = 0;
      var bestCost = dist[open[0]];
      for (var oi = 1; oi < open.length; oi++) {
        var oc = dist[open[oi]];
        if (oc < bestCost) { bestCost = oc; bestIdx = oi; }
      }
      var curId = open.splice(bestIdx, 1)[0];
      if (visited[curId]) continue;
      visited[curId] = true;
      if (curId === targetBlockId) {
        var res = [];
        var node = targetBlockId;
        while (node) {
          res.unshift(node);
          node = prev[node];
        }
        return res;
      }

      var curB = getBlockById(world, curId);
      if (!curB) continue;

      for (var i = 0; i < world.blocks.length; i++) {
        var nb = world.blocks[i];
        if (visited[nb.id]) continue;
        var edge = checkEdge(world, curB, nb, world.viewIdx);
        if (edge) {
          var stepCost = edge.type === 'illusion' ? 20 : 1;
          var nextCost = bestCost + stepCost;
          if (dist[nb.id] === undefined || nextCost < dist[nb.id]) {
            dist[nb.id] = nextCost;
            prev[nb.id] = curId;
            open.push(nb.id);
          }
        }
      }
    }
    return null;
  }

  function commandWalkTo(world, targetBlockId) {
    if (world.won || world.walkSeg) return { ok: false };
    var path = findPath(world, targetBlockId);
    if (!path || path.length <= 1) return { ok: false };

    world.walkQueue = [];
    var usedIllusion = false;
    for (var i = 0; i < path.length - 1; i++) {
      var a = getBlockById(world, path[i]);
      var b = getBlockById(world, path[i + 1]);
      var edge = checkEdge(world, a, b, world.viewIdx);
      if (edge && edge.type === 'illusion') usedIllusion = true;
      world.walkQueue.push({
        fromId: path[i],
        toId: path[i + 1],
        isIllusion: Boolean(edge && edge.type === 'illusion'),
        illusionMode: (edge && edge.mode) || 'iso',
        illusionViewIdx: edge && edge.viewIdx !== undefined ? edge.viewIdx : world.viewIdx,
        isGravity: Boolean(edge && edge.type === 'gravity'),
        isPortal: Boolean(edge && edge.type === 'portal'),
        isMobius: Boolean(edge && edge.type === 'mobius')
      });
    }
    world.moves += 1;
    return { ok: true, steps: path.length - 1, usedIllusion: usedIllusion };
  }

  function rotateView(world, delta) {
    if (world.walkSeg || world.cameraMode === 'flat') return false;
    world.viewIdx = ((world.viewIdx + delta) % 4 + 4) % 4;
    if (delta !== 0) {
      var baseSnapped = Math.round((world.yaw - Math.PI / 4) / (Math.PI / 2));
      world.targetYaw = (baseSnapped + delta) * (Math.PI / 2) + Math.PI / 4;
      var curTP = world.targetPitch !== undefined ? world.targetPitch : ISO_PITCH;
      world.targetPitch = (Math.cos(curTP) < 0 && world.level && world.level.mirrorWaterY !== undefined) ? FLIP_PITCH : ISO_PITCH;
    }
    world.illusionPairs = findIllusionSeams(world);
    return true;
  }

  function canSliderOccupy(world, slider, testPos) {
    for (var i = 0; i < world.blocks.length; i++) {
      var b = world.blocks[i];
      if (!b.visible || b.sliderId !== slider.id) continue;
      var ax = b.sliderAxis || slider.axis;
      var dir = b.sliderDir || 1;
      var tx = b.baseX + (ax === 'x' ? testPos * dir : 0);
      var ty = b.baseY + (ax === 'y' ? testPos * dir : 0);
      var tz = b.baseZ + (ax === 'z' ? testPos * dir : 0);
      for (var j = 0; j < world.blocks.length; j++) {
        var o = world.blocks[j];
        if (!o.visible || o.sliderId === slider.id) continue;
        if (o.x === tx && o.y === ty && o.z === tz) return false;
      }
    }
    return true;
  }

  function getSliderAllowedBounds(world, slider) {
    var effMin = slider.pos;
    var effMax = slider.pos;
    for (var p = slider.pos - 1; p >= slider.min; p--) {
      if (canSliderOccupy(world, slider, p)) effMin = p;
      else break;
    }
    for (var p2 = slider.pos + 1; p2 <= slider.max; p2++) {
      if (canSliderOccupy(world, slider, p2)) effMax = p2;
      else break;
    }
    return { min: effMin, max: effMax };
  }

  function canPivotOccupy(world, pv, nextRot) {
    if (pv.mobiusGate || pv.lockWhileRiding) {
      var curBlk = getBlockById(world, world.playerBlockId);
      if (curBlk && (curBlk.pivotId === pv.id || (curBlk.needPivotRot && curBlk.needPivotRot.id === pv.id))) return false;
      if (pv.mobiusGate) return true;
    }
    var r = ((nextRot % 4) + 4) % 4;
    var pvAxis = pv.axis || 'y';
    for (var i = 0; i < world.blocks.length; i++) {
      var b = world.blocks[i];
      if (!b.visible || b.pivotId !== pv.id) continue;
      var nx = b.baseX;
      var ny = b.baseY;
      var nz = b.baseZ;
      if (b.sliderId) {
        var sl = getSliderById(world, b.sliderId);
        if (sl) {
          var ax = b.sliderAxis || sl.axis;
          var dir = b.sliderDir || 1;
          if (ax === 'x') nx += sl.pos * dir;
          if (ax === 'y') ny += sl.pos * dir;
          if (ax === 'z') nz += sl.pos * dir;
        }
      }
      var ro = rotateOffset3D(nx - pv.cx, ny - pv.cy, nz - pv.cz, pvAxis, r);
      var tx = Math.round(pv.cx + ro.x);
      var ty = Math.round(pv.cy + ro.y);
      var tz = Math.round(pv.cz + ro.z);
      // 若主角正站在该块上，不允许把它翻到底面 'bottom' 掉入虚空
      if (b.id === world.playerBlockId) {
        var nextFace = rotateFace3D(b.baseWalkFace || 'top', pvAxis, r, b.mobiusDual);
        if (nextFace === 'bottom') return false;
      }
      for (var j = 0; j < world.blocks.length; j++) {
        var o = world.blocks[j];
        if (!o.visible || o.pivotId === pv.id) continue;
        if (o.x === tx && o.y === ty && o.z === tz) return false;
      }
    }
    return true;
  }

  function triggerSwitchGroup(world, groupName, animateDrop) {
    var grp = groupName || 'default';
    if (world.triggeredGroups[grp]) return false;
    world.triggeredGroups[grp] = true;
    world.switchTriggered = true;
    for (var k = 0; k < world.blocks.length; k++) {
      var blk = world.blocks[k];
      if (blk.hiddenGroup === grp && !blk.visible) {
        blk.visible = true;
        if (animateDrop) blk.vy = blk.y - 2.4;
        else blk.vy = blk.y;
      }
    }
    syncMechanismPositions(world, !animateDrop);
    world.illusionPairs = findIllusionSeams(world);
    return true;
  }

  function setSliderVisualPos(world, sliderId, val) {
    if (world.walkSeg || world.won) return false;
    var sl = getSliderById(world, sliderId);
    if (!sl) return false;
    var bounds = getSliderAllowedBounds(world, sl);
    sl.visualPos = Math.max(bounds.min, Math.min(bounds.max, val));
    syncMechanismPositions(world, true);
    return true;
  }

  function snapSliderPos(world, sliderId) {
    var sl = getSliderById(world, sliderId);
    if (!sl) return false;
    var bounds = getSliderAllowedBounds(world, sl);
    var nextPos = Math.max(bounds.min, Math.min(bounds.max, Math.round(sl.visualPos)));
    var changed = nextPos !== sl.pos;
    if (changed) sl.stepDir = nextPos > sl.pos ? 1 : -1;
    sl.pos = nextPos;
    sl.visualPos = nextPos;
    if (changed) world.moves += 1;
    syncMechanismPositions(world, false);
    world.illusionPairs = findIllusionSeams(world);
    return changed;
  }

  function toggleSlider(world, sliderId) {
    if (world.walkSeg || world.won) return false;
    var sl = getSliderById(world, sliderId);
    if (!sl) return false;
    var bounds = getSliderAllowedBounds(world, sl);
    if (bounds.min === bounds.max) return false;
    var dir = sl.stepDir || 1;
    var nextPos = sl.pos + dir;
    if (nextPos > bounds.max) { dir = -1; nextPos = sl.pos - 1; }
    else if (nextPos < bounds.min) { dir = 1; nextPos = sl.pos + 1; }
    nextPos = Math.max(bounds.min, Math.min(bounds.max, nextPos));
    if (nextPos === sl.pos) return false;
    sl.stepDir = dir;
    sl.pos = nextPos;
    sl.visualPos = sl.pos;
    world.moves += 1;
    syncMechanismPositions(world, false);
    world.illusionPairs = findIllusionSeams(world);
    return true;
  }

  function nextPivotRot(pv, curRot) {
    if (pv.toggleRots && pv.toggleRots.length >= 2) {
      var idx = pv.toggleRots.indexOf(curRot);
      return pv.toggleRots[(idx + 1) % pv.toggleRots.length];
    }
    return (curRot + 1) % 4;
  }

  function rotatePivot(world, pivotId) {
    if (world.walkSeg || world.won) return false;
    for (var i = 0; i < world.pivots.length; i++) {
      var pv = world.pivots[i];
      if (pv.id === pivotId) {
        var nextRot = nextPivotRot(pv, pv.rot);
        if (!canPivotOccupy(world, pv, nextRot)) return false;
        pv.rot = nextRot;
        world.moves += 1;
        syncMechanismPositions(world, false);
        world.illusionPairs = findIllusionSeams(world);
        return true;
      }
    }
    return false;
  }

  function updateWorld(world, dt, callbacks) {
    callbacks = callbacks || {};

    var yawDiff = world.targetYaw - world.yaw;
    if (Math.abs(yawDiff) > 0.002) {
      world.yaw += yawDiff * Math.min(1, dt * 10);
    } else {
      world.yaw = world.targetYaw;
    }
    if (world.pitchTween && world.pitchTween.active) {
      world.pitchTween.t += dt / Math.max(0.15, world.pitchTween.dur || 0.68);
      if (world.pitchTween.t >= 1) {
        world.pitch = world.pitchTween.to;
        world.targetPitch = world.pitchTween.to;
        world.pitchTween.active = false;
      } else {
        var uP = world.pitchTween.t;
        // 丝滑 S 型五次缓动 (smootherstep): 起步极轻柔、中段如丝滑过水面、落点零回弹抖动
        var easeP = uP * uP * uP * (uP * (uP * 6 - 15) + 10);
        world.pitch = world.pitchTween.from + (world.pitchTween.to - world.pitchTween.from) * easeP;
      }
    } else {
      var pitchDiff = world.targetPitch - world.pitch;
      if (Math.abs(pitchDiff) > 0.0015) {
        world.pitch += pitchDiff * Math.min(1, dt * 11);
      } else {
        world.pitch = world.targetPitch;
      }
    }

    for (var i = 0; i < world.blocks.length; i++) {
      var b = world.blocks[i];
      if (!world._draggingSlider || b.sliderId !== world._draggingSlider) {
        b.vx += (b.x - b.vx) * Math.min(1, dt * 13);
        b.vy += (b.y - b.vy) * Math.min(1, dt * 13);
        b.vz += (b.z - b.vz) * Math.min(1, dt * 13);
      }
    }

    function beginNextWalkSeg(isFirst, carryT) {
      if (world.walkQueue.length === 0) return false;
      var next = world.walkQueue.shift();
      world.walkSeg = {
        fromId: next.fromId,
        toId: next.toId,
        isIllusion: next.isIllusion,
        illusionMode: next.illusionMode || 'iso',
        illusionViewIdx: next.illusionViewIdx !== undefined ? next.illusionViewIdx : world.viewIdx,
        isGravity: next.isGravity,
        isPortal: next.isPortal,
        isMobius: Boolean(next.isMobius),
        isFirst: Boolean(isFirst),
        t: carryT || 0
      };
      if (next.isIllusion && callbacks.onIllusionStep) callbacks.onIllusionStep();
      if (next.isGravity && callbacks.onGravityStep) callbacks.onGravityStep();
      if (next.isPortal && callbacks.onPortalStep) callbacks.onPortalStep();
      return true;
    }

    if (!world.walkSeg && world.walkQueue.length > 0) {
      beginNextWalkSeg(true, 0);
    }

    if (world.walkSeg) {
      var seg = world.walkSeg;
      var a = getBlockById(world, seg.fromId);
      var b2 = getBlockById(world, seg.toId);
      var sa = getFaceSurfacePos(a, world);
      var sb = getFaceSurfacePos(b2, world);
      var isStairMove = Math.abs(sb.y - sa.y) > 0.25 && !seg.isPortal && !seg.isIllusion && !seg.isMobius;
      var isMobArc = Boolean(a.mobiusU !== null && a.mobiusU !== undefined && b2.mobiusU !== null && b2.mobiusU !== undefined && !seg.isPortal);
      var segSpeed = seg.isPortal ? 2.35 : (isMobArc ? 2.75 : (isStairMove ? 2.65 : 3.15));
      seg.t += dt * segSpeed;

      if (seg.t >= 1) {
        var overflowT = Math.min(0.35, seg.t - 1);
        world.playerBlockId = seg.toId;
        world.playerPos.x = sb.x;
        world.playerPos.y = sb.y;
        world.playerPos.z = sb.z;
        world.playerFace = sb.face;
        world.playerNormal = sb.normal || null;
        world.walkSeg = null;

        if (b2.role === 'switch' && triggerSwitchGroup(world, b2.switchGroup, true)) {
          world.playerJumpT = 1.0;
          world.playerJumpPeak = 18;
          if (callbacks.onSwitch) callbacks.onSwitch();
        }
        if (b2.role === 'goal' && !world.won) {
          world.won = true;
          world.walkQueue = [];
          world.playerJumpT = 1.0;
          world.playerJumpPeak = 36;
          world.celebrateTimer = 2.65;
          world.winModalDelay = 2.65;
          world.winElapsed = 0;
          if (callbacks.onWin) callbacks.onWin();
        } else if (world.walkQueue.length > 0) {
          // 连续行走无缝衔接下一格，消除格与格之间的 1 帧卡顿
          beginNextWalkSeg(false, overflowT);
        } else if (!(world.playerJumpT > 0)) {
          // 抵达终点格子时做轻柔落步回弹（不再突兀猛跳）
          world.playerJumpT = 0.55;
          world.playerJumpPeak = 7;
        }
      }

      if (world.walkSeg) {
        seg = world.walkSeg;
        a = getBlockById(world, seg.fromId);
        b2 = getBlockById(world, seg.toId);
        sa = getFaceSurfacePos(a, world);
        sb = getFaceSurfacePos(b2, world);
        var isLastSeg = world.walkQueue.length === 0;
        var rt = Math.max(0, Math.min(1, seg.t));
        var u = rt;
        if (!seg.isPortal) {
          if (seg.isFirst && isLastSeg) {
            u = rt * rt * (3 - 2 * rt);
          } else if (seg.isFirst) {
            u = 0.55 * rt + 0.45 * rt * rt;
          } else if (isLastSeg) {
            var invT = 1 - rt;
            u = 1 - (0.55 * invT + 0.45 * invT * invT);
          }
        }
        world.playerFace = u < 0.5 ? sa.face : sb.face;
        var bothMob = (a.mobiusU !== null && a.mobiusU !== undefined && b2.mobiusU !== null && b2.mobiusU !== undefined && hasRibbon(world.level));
        if (seg.isPortal) {
          var anchorP = rt < 0.5 ? sa : sb;
          world.playerPos.x = anchorP.x;
          world.playerPos.y = anchorP.y;
          world.playerPos.z = anchorP.z;
          world.playerNormal = anchorP.normal || null;
        } else if (bothMob) {
          // 沿真 3D 参数化曲面（莫比乌斯带 / 三叶结彩带）连续插值（零割弦穿模，小巫师全程贴带翻转！）
          var du = b2.mobiusU - a.mobiusU;
          var period = getRibbonPeriod(world.level);
          var halfP = period * 0.5;
          while (du > halfP) du -= period;
          while (du < -halfP) du += period;
          var curU = a.mobiusU + du * u;
          var smCur = sampleRibbon(world.level, curU);
          world.playerPos.x = smCur.pos.x;
          world.playerPos.y = smCur.pos.y;
          world.playerPos.z = smCur.pos.z;
          world.playerNormal = smCur.normal;
          var sgn = du >= 0 ? 1 : -1;
          world.playerMoveDir = { x: smCur.tangent.x * sgn, y: smCur.tangent.y * sgn, z: smCur.tangent.z * sgn };
        } else if (seg.isIllusion) {
          if (seg.illusionMode === 'topdown') {
            world.playerPos.x = sa.x + (sb.x - sa.x) * u;
            world.playerPos.z = sa.z + (sb.z - sa.z) * u;
            world.playerPos.y = u < 0.5 ? sa.y : sb.y;
          } else if (seg.illusionMode === 'side') {
            if (sa.face === 'right' || sa.face === 'left') {
              world.playerPos.x = u < 0.5 ? sa.x : sb.x;
              world.playerPos.y = sa.y + (sb.y - sa.y) * u;
              world.playerPos.z = sa.z + (sb.z - sa.z) * u;
            } else {
              world.playerPos.x = sa.x + (sb.x - sa.x) * u;
              world.playerPos.y = sa.y + (sb.y - sa.y) * u;
              world.playerPos.z = u < 0.5 ? sa.z : sb.z;
            }
          } else {
            var sd = SIGHT_DIRS[((seg.illusionViewIdx % 4) + 4) % 4];
            var kShift = b2.y - a.y;
            if (u < 0.5) {
              var bxF = sb.x - kShift * sd.x;
              var byF = sb.y - kShift * sd.y;
              var bzF = sb.z - kShift * sd.z;
              world.playerPos.x = sa.x + (bxF - sa.x) * u;
              world.playerPos.y = sa.y + (byF - sa.y) * u;
              world.playerPos.z = sa.z + (bzF - sa.z) * u;
            } else {
              var axF = sa.x + kShift * sd.x;
              var ayF = sa.y + kShift * sd.y;
              var azF = sa.z + kShift * sd.z;
              world.playerPos.x = axF + (sb.x - axF) * u;
              world.playerPos.y = ayF + (sb.y - ayF) * u;
              world.playerPos.z = azF + (sb.z - azF) * u;
            }
          }
        } else if (seg.isGravity && sa.face !== sb.face) {
          var naX = sa.face === 'right' ? 1 : (sa.face === 'left' ? -1 : 0);
          var naY = sa.face === 'top' ? 1 : 0;
          var naZ = sa.face === 'front' ? 1 : (sa.face === 'back' ? -1 : 0);
          var nbX = sb.face === 'right' ? 1 : (sb.face === 'left' ? -1 : 0);
          var nbY = sb.face === 'top' ? 1 : 0;
          var nbZ = sb.face === 'front' ? 1 : (sb.face === 'back' ? -1 : 0);
          var hx = naX !== 0 ? sa.x : (nbX !== 0 ? sb.x : (sa.x + sb.x) * 0.5);
          var hy = naY !== 0 ? sa.y : (nbY !== 0 ? sb.y : (sa.y + sb.y) * 0.5);
          var hz = naZ !== 0 ? sa.z : (nbZ !== 0 ? sb.z : (sa.z + sb.z) * 0.5);
          if (u < 0.5) {
            var u1 = u * 2;
            world.playerPos.x = sa.x + (hx - sa.x) * u1;
            world.playerPos.y = sa.y + (hy - sa.y) * u1;
            world.playerPos.z = sa.z + (hz - sa.z) * u1;
          } else {
            var u2 = (u - 0.5) * 2;
            world.playerPos.x = hx + (sb.x - hx) * u2;
            world.playerPos.y = hy + (sb.y - hy) * u2;
            world.playerPos.z = hz + (sb.z - hz) * u2;
          }
        } else {
          world.playerPos.x = sa.x + (sb.x - sa.x) * u;
          world.playerPos.y = sa.y + (sb.y - sa.y) * u;
          world.playerPos.z = sa.z + (sb.z - sa.z) * u;
          if (sa.normal || sb.normal) {
            var n0 = sa.normal || { x: 0, y: 1, z: 0 };
            var n1 = sb.normal || { x: 0, y: 1, z: 0 };
            var lnx = n0.x + (n1.x - n0.x) * u;
            var lny = n0.y + (n1.y - n0.y) * u;
            var lnz = n0.z + (n1.z - n0.z) * u;
            var lnl = Math.hypot(lnx, lny, lnz) || 1;
            world.playerNormal = { x: lnx / lnl, y: lny / lnl, z: lnz / lnl };
          } else {
            world.playerNormal = null;
          }
          var mdx = sb.x - sa.x, mdy = sb.y - sa.y, mdz = sb.z - sa.z;
          var mdl = Math.hypot(mdx, mdy, mdz);
          if (mdl > 0.01) world.playerMoveDir = { x: mdx / mdl, y: mdy / mdl, z: mdz / mdl };
          if (a.stairSteps || b2.stairSteps || a.surfaceOffset || b2.surfaceOffset) {
            var fromY = sampleWalkSurfaceY(a, world.playerPos.x, world.playerPos.z);
            var toY = sampleWalkSurfaceY(b2, world.playerPos.x, world.playerPos.z);
            if (fromY !== null || toY !== null) {
              world.playerPos.y = Math.max(fromY === null ? -Infinity : fromY, toY === null ? -Infinity : toY);
            }
          }
        }
      }
      if (world.walkSeg) {
        world.playerWalkPhase = (world.playerWalkPhase || 0) + dt * 13.0;
      }
      if (world.playerJumpT > 0) {
        var jSpeed = world.won ? 1.40 : ((world.playerJumpPeak || 18) > 10 ? 1.65 : 2.50);
        world.playerJumpT = Math.max(0, world.playerJumpT - dt * jSpeed);
      }
      if (world.celebrateTimer > 0) {
        world.celebrateTimer = Math.max(0, world.celebrateTimer - dt);
      }
      if (world.winModalDelay > 0) {
        world.winModalDelay = Math.max(0, world.winModalDelay - dt);
      }
      if (world.won) {
        world.winElapsed = (world.winElapsed || 0) + dt;
      }
    } else {
      if (world.playerJumpT > 0) {
        var jSpeed2 = world.won ? 1.40 : ((world.playerJumpPeak || 18) > 10 ? 1.65 : 2.50);
        world.playerJumpT = Math.max(0, world.playerJumpT - dt * jSpeed2);
      }
      if (world.celebrateTimer > 0) {
        world.celebrateTimer = Math.max(0, world.celebrateTimer - dt);
      }
      if (world.winModalDelay > 0) {
        world.winModalDelay = Math.max(0, world.winModalDelay - dt);
      }
      if (world.won) {
        world.winElapsed = (world.winElapsed || 0) + dt;
      }
      var stand = getBlockById(world, world.playerBlockId);
      if (stand) {
        var sp2 = getFaceSurfacePos(stand, world);
        world.playerPos.x = sp2.x;
        world.playerPos.y = sp2.y;
        world.playerPos.z = sp2.z;
        world.playerFace = sp2.face;
        world.playerNormal = sp2.normal || null;
      }
    }
  }

  // 将相机目标设置为 9 种正交编码之一（0..3: 等轴, 4: 正顶视+90°, 5..8: 正侧视0°）
  function setCameraOrthoCode(world, code) {
    if (world.pitchTween) world.pitchTween.active = false;
    if (code >= 0 && code <= 3) {
      world.viewIdx = code;
      world.targetYaw = code * (Math.PI / 2) + Math.PI / 4;
      world.targetPitch = ISO_PITCH;
    } else if (code === 4) {
      world.targetYaw = Math.PI / 4;
      world.targetPitch = Math.PI / 2;
    } else if (code >= 5 && code <= 8) {
      var dir = code - 5;
      world.targetYaw = dir * (Math.PI / 2);
      world.targetPitch = 0;
    }
    world.illusionPairs = findIllusionSeams(world);
  }

  function getOrthoCode(world) {
    var al = getOrthoAlignment(world);
    if (!al) return -1;
    if (al.kind === 'iso') return al.viewIdx;
    if (al.kind === 'topdown') return 4;
    if (al.kind === 'side') return 5 + al.dirIdx;
    return -1;
  }

  function describeCamCode(code) {
    if (code === 0) return '旋转视角至东北等轴 (45°)';
    if (code === 1) return '旋转视角至西北等轴 (135°)';
    if (code === 2) return '旋转视角至西南等轴 (225°)';
    if (code === 3) return '旋转视角至东南等轴 (315°)';
    if (code === 4) return '拉至正顶视 (+90°) 降维跨高差';
    if (code === 5) return '压平至正东侧视 (0°) 联接东壁';
    if (code === 6) return '压平至正南侧视 (0°) 联接南壁';
    if (code === 7) return '压平至正西侧视 (0°) 联接西壁';
    if (code === 8) return '压平至正北侧视 (0°) 联接北壁';
    return '调整立体视角';
  }

  // 内置实时九视角 BFS 求解器（供上帝模式自动演示任意关卡的通关步骤）
  function solveFromWorld(srcWorld, maxStates) {
    var limit = maxStates || 60000;
    var lv = srcWorld.level;
    var camMode = srcWorld.cameraMode;
    var allCamCodes = camMode === 'horizontal'
      ? [0, 1, 2, 3]
      : (camMode === 'full360'
        ? [0, 1, 2, 3, 4, 5, 6, 7, 8]
        : (camMode === 'fixed' ? [lv.initView || 0] : [0]));

    var initSw = [];
    for (var gk in srcWorld.triggeredGroups) {
      if (srcWorld.triggeredGroups[gk]) initSw.push(gk);
    }
    initSw.sort();

    var startSt = {
      p: srcWorld.playerBlockId,
      v: getOrthoCode(srcWorld),
      sw: initSw,
      sl: srcWorld.sliders.map(function (s) { return s.pos; }),
      pv: srcWorld.pivots.map(function (p) { return p.rot; })
    };

    var encode = function (st) {
      return st.p + '|' + st.v + '|' + st.sw.join(',') + '|' + st.sl.join(',') + '|' + st.pv.join(',');
    };

    var instantiate = function (st) {
      var w = createWorld(lv);
      for (var i = 0; i < st.sw.length; i++) triggerSwitchGroup(w, st.sw[i], false);
      for (var si = 0; si < w.sliders.length; si++) {
        w.sliders[si].pos = st.sl[si];
        w.sliders[si].visualPos = st.sl[si];
      }
      for (var pi = 0; pi < w.pivots.length; pi++) w.pivots[pi].rot = st.pv[pi];
      syncMechanismPositions(w, true);
      if (st.v === -1) {
        w.yaw = srcWorld.yaw; w.targetYaw = srcWorld.targetYaw;
        w.pitch = srcWorld.pitch; w.targetPitch = srcWorld.targetPitch;
        w.viewIdx = srcWorld.viewIdx;
      } else {
        setCameraOrthoCode(w, st.v);
        w.yaw = w.targetYaw;
        w.pitch = w.targetPitch;
      }
      w.playerBlockId = st.p;
      return w;
    };

    var queue = [{ st: startSt, steps: [] }];
    var visited = {};
    visited[encode(startSt)] = true;
    var head = 0;
    var expanded = 0;

    while (head < queue.length && expanded < limit) {
      var node = queue[head++];
      var st = node.st;
      expanded++;

      var w = instantiate(st);
      var curB = getBlockById(w, st.p);
      if (curB && curB.role === 'goal') {
        return { ok: true, steps: node.steps };
      }
      if (node.steps.length >= 26) continue;

      // 1. 单次 BFS 一次找出从 st.p 可达的全部落点与路径（替代对每个方块重复调用 findPath，提速百倍）
      var reachQueue = [[st.p]];
      var reachVisited = {};
      reachVisited[st.p] = true;
      var reachPaths = [];
      var rHead = 0;
      while (rHead < reachQueue.length) {
        var rPath = reachQueue[rHead++];
        var rCurId = rPath[rPath.length - 1];
        var rCurB = getBlockById(w, rCurId);
        if (!rCurB) continue;
        for (var rbi = 0; rbi < w.blocks.length; rbi++) {
          var rnb = w.blocks[rbi];
          if (!rnb.visible || !rnb.walkable || reachVisited[rnb.id]) continue;
          if (checkEdge(w, rCurB, rnb, w.viewIdx)) {
            var nextRPath = rPath.concat([rnb.id]);
            reachVisited[rnb.id] = true;
            reachQueue.push(nextRPath);
            reachPaths.push({ blk: rnb, path: nextRPath });
          }
        }
      }

      for (var bi = 0; bi < reachPaths.length; bi++) {
        var nb = reachPaths[bi].blk;
        var path = reachPaths[bi].path;

        var swMap = {};
        for (var si0 = 0; si0 < st.sw.length; si0++) swMap[st.sw[si0]] = true;
        var stopId = nb.id;
        for (var k = 1; k < path.length; k++) {
          var stepB = getBlockById(w, path[k]);
          if (stepB.role === 'switch') swMap[stepB.switchGroup || 'default'] = true;
          if (stepB.role === 'goal') { stopId = stepB.id; break; }
        }
        var nextSw = Object.keys(swMap).sort();
        var nst = { p: stopId, v: st.v, sw: nextSw, sl: st.sl, pv: st.pv };
        var key = encode(nst);
        if (!visited[key]) {
          visited[key] = true;
          var targetBlk = getBlockById(w, stopId);
          var wLbl = targetBlk.role === 'goal' ? '走向终点圣坛'
            : (targetBlk.role === 'switch' ? '踩亮机关踏板'
            : (targetBlk.role === 'portal' ? '穿过空间传送拱门'
            : (targetBlk.sliderId ? '踏上三圆点滑块'
            : (targetBlk.pivotId ? '走上旋转转桥' : '沿贯通路径前行'))));
          queue.push({ st: nst, steps: node.steps.concat([{ type: 'walk', targetId: stopId, label: wLbl }]) });
        }
      }

      // 2. 旋转视角
      if (camMode !== 'flat') {
        for (var ci = 0; ci < allCamCodes.length; ci++) {
          var nv = allCamCodes[ci];
          if (nv === st.v) continue;
          var nstC = { p: st.p, v: nv, sw: st.sw, sl: st.sl, pv: st.pv };
          var keyC = encode(nstC);
          if (!visited[keyC]) {
            visited[keyC] = true;
            queue.push({ st: nstC, steps: node.steps.concat([{ type: 'cam', camCode: nv, label: describeCamCode(nv) }]) });
          }
        }
      }

      // 3. 移动滑块
      for (var slI = 0; slI < w.sliders.length; slI++) {
        var bounds = getSliderAllowedBounds(w, w.sliders[slI]);
        for (var np = bounds.min; np <= bounds.max; np++) {
          if (np === st.sl[slI]) continue;
          var nsl = st.sl.slice();
          nsl[slI] = np;
          var nstS = { p: st.p, v: st.v, sw: st.sw, sl: nsl, pv: st.pv };
          var keyS = encode(nstS);
          if (!visited[keyS]) {
            visited[keyS] = true;
            queue.push({ st: nstS, steps: node.steps.concat([{ type: 'slider', sliderId: w.sliders[slI].id, pos: np, label: '拖动三圆点滑块至目标位' }]) });
          }
        }
      }

      // 4. 旋转悬臂 / 折纸翻板 / 莫比乌斯闸门
      for (var pvI = 0; pvI < w.pivots.length; pvI++) {
        var nextRot = nextPivotRot(w.pivots[pvI], st.pv[pvI]);
        if (!canPivotOccupy(w, w.pivots[pvI], nextRot)) continue;
        var npv = st.pv.slice();
        npv[pvI] = nextRot;
        var nstP = { p: st.p, v: st.v, sw: st.sw, sl: st.sl, pv: npv };
        var keyP = encode(nstP);
        if (!visited[keyP]) {
          visited[keyP] = true;
          queue.push({ st: nstP, steps: node.steps.concat([{ type: 'pivot', pivotId: w.pivots[pvI].id, label: '旋转 90° 四针手摇转轮' }]) });
        }
      }
    }

    return { ok: false, steps: [] };
  }

  function triggerPlayerJump(world, peak) {
    if (!world) return false;
    world.playerJumpT = 1.0;
    world.playerJumpPeak = peak || 18;
    return true;
  }

  return {
    ISO_PITCH: ISO_PITCH,
    FLIP_PITCH: FLIP_PITCH,
    SIGHT_DIRS: SIGHT_DIRS,
    getFaceSurfacePos: getFaceSurfacePos,
    createWorld: createWorld,
    getBlockById: getBlockById,
    getSliderById: getSliderById,
    checkEdge: checkEdge,
    findPath: findPath,
    commandWalkTo: commandWalkTo,
    rotateView: rotateView,
    setSliderVisualPos: setSliderVisualPos,
    snapSliderPos: snapSliderPos,
    toggleSlider: toggleSlider,
    rotatePivot: rotatePivot,
    triggerSwitchGroup: triggerSwitchGroup,
    triggerPlayerJump: triggerPlayerJump,
    getSliderAllowedBounds: getSliderAllowedBounds,
    canPivotOccupy: canPivotOccupy,
    syncMechanismPositions: syncMechanismPositions,
    getOrthoAlignment: getOrthoAlignment,
    setCameraOrthoCode: setCameraOrthoCode,
    solveFromWorld: solveFromWorld,
    updateWorld: updateWorld,
    rotateOffset3D: rotateOffset3D,
    rotateFace3D: rotateFace3D,
    isPortalUnlocked: isPortalUnlocked,
    isBlockStateActive: isBlockStateActive,
    sampleMobius: sampleMobius,
    sampleTrefoil: sampleTrefoil,
    sampleRibbon: sampleRibbon,
    hasRibbon: hasRibbon,
    getRibbonPeriod: getRibbonPeriod
  };
}
const geoEngine = createGeoEngine();
export default geoEngine;
export const {
  ISO_PITCH, FLIP_PITCH, ORTHO_VIEWS, SIGHT_DIRS,
  createWorld, updateWorld, commandWalkTo, rotateView, setCameraOrthoCode,
  toggleSlider, setSliderVisualPos, snapSliderPos, getSliderById,
  rotatePivot, triggerPlayerJump, solveFromWorld,
  rotateOffset3D, rotateFace3D, isPortalUnlocked, isBlockStateActive,
  sampleMobius, sampleRibbon, buildMobiusFrame
} = geoEngine;
