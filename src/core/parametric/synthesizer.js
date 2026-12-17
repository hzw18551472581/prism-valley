// ============================================================================
// 《视界几何》V4 参数化乐高造型合成器（纯 ESM，0 外部 GLB，多关卡通用复用）
// 严格遵循低饱和马卡龙莫兰迪软黏土规范 + 5 层零穿模网格包络 + 360° 全向实体闭合
// ============================================================================
import {
  BoxGeometry,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector2
} from 'three';

function hashSeed(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// ---------------------------------------------------------------------------
// 1. 切面悬浮岩岛合成器（低多边形 C4D/OC 雕刻切面悬崖 + 倒锥底岩，自动随主块合拢复原）
// ---------------------------------------------------------------------------
export function buildFacetedIsland(ctx, cfg = {}) {
  const g = new Group();
  const rx = cfg.radiusX || 1.65;
  const rz = cfg.radiusZ || 1.65;
  const depth = cfg.depth || 2.4;
  const sides = cfg.sides || 10;
  const seed = cfg.seed || 17;
  const offset = cfg.offset || [0, -0.50, 0];

  // 4 层渐缩剖面（顶缘平齐托底 -> 宽肩岩带 -> 中段斜切 -> 底锥收尖），打造手雕低多边形切面感
  const rings = [
    { y: 0.00, s: 1.00, jit: 0.04 },
    { y: -depth * 0.24, s: 1.04, jit: 0.14 },
    { y: -depth * 0.56, s: 0.76, jit: 0.16 },
    { y: -depth * 0.84, s: 0.38, jit: 0.12 }
  ];

  const ringPts = [];
  for (let ri = 0; ri < rings.length; ri++) {
    const r = rings[ri];
    const pts = [];
    for (let si = 0; si < sides; si++) {
      const ang = (si / sides) * Math.PI * 2 + (ri % 2) * (Math.PI / sides) * 0.55;
      const n1 = (hashSeed(seed * 31 + ri * 17 + si * 7) - 0.5) * 2;
      const n2 = (hashSeed(seed * 53 + ri * 23 + si * 11) - 0.5) * 2;
      const radMul = r.s * (1 + n1 * r.jit);
      const yOff = ri === 0 ? 0 : n2 * depth * 0.05;
      pts.push([Math.cos(ang) * rx * radMul, r.y + yOff, Math.sin(ang) * rz * radMul]);
    }
    ringPts.push(pts);
  }
  const tip = [
    (hashSeed(seed * 71) - 0.5) * rx * 0.14,
    -depth,
    (hashSeed(seed * 89) - 0.5) * rz * 0.14
  ];

  // 非索引三角形集合 + 逐面暖岩层色阶与底部 AO 渐变（打造 C4D 手雕切面浮岩立体质感！）
  const pos = [];
  const uvs = [];
  const cols = [];
  let triIdx = 0;
  const pushTri = (a, b, c) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(a[0] * 0.35 + 0.5, a[1] * 0.35 + 0.5, b[0] * 0.35 + 0.5, b[1] * 0.35 + 0.5, c[0] * 0.35 + 0.5, c[1] * 0.35 + 0.5);
    const facetVar = (hashSeed(seed * 97 + triIdx * 13) - 0.5) * 0.085;
    triIdx++;
    const verts = [a, b, c];
    for (let vi = 0; vi < 3; vi++) {
      const t = Math.max(0, Math.min(1, -verts[vi][1] / Math.max(0.2, depth)));
      // Three.js 0.169 顶点色为线性空间：顶部暖饼干奶油 (#ebd4b4) -> 中段暖砂岩 -> 底部尖岩暖赭杏 (#b48864)
      const cr = Math.max(0.32, Math.min(0.92, (0.80 - t * 0.34) + facetVar));
      const cg = Math.max(0.20, Math.min(0.80, (0.63 - t * 0.34) + facetVar * 0.85));
      const cb = Math.max(0.11, Math.min(0.65, (0.44 - t * 0.28) + facetVar * 0.72));
      cols.push(cr, cg, cb);
    }
  };

  // 顶面封口（从上方俯视或侧视绝不露黑洞）
  const topCenter = [0, 0, 0];
  for (let si = 0; si < sides; si++) {
    const next = (si + 1) % sides;
    pushTri(topCenter, ringPts[0][next], ringPts[0][si]);
  }
  // 侧面切面带
  for (let ri = 0; ri < rings.length - 1; ri++) {
    const aRing = ringPts[ri];
    const bRing = ringPts[ri + 1];
    for (let si = 0; si < sides; si++) {
      const next = (si + 1) % sides;
      pushTri(aRing[si], aRing[next], bRing[si]);
      pushTri(aRing[next], bRing[next], bRing[si]);
    }
  }
  // 底部岩锥封尖
  const lastRing = ringPts[rings.length - 1];
  for (let si = 0; si < sides; si++) {
    const next = (si + 1) % sides;
    pushTri(lastRing[si], lastRing[next], tip);
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();

  // OC 软黏土砂岩切面材质（逐顶点暖层渐变 + 微粗糙浮雕 + 暖杏暗部回弹！）
  const rockMat = new MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    bumpMap: ctx.texBump || null,
    bumpScale: 0.024,
    roughness: 0.86,
    metalness: 0.02,
    flatShading: true
  });
  if (ctx.enhanceOCMaterial) ctx.enhanceOCMaterial(rockMat, 'clay');
  const mesh = new Mesh(geo, rockMat);
  mesh.position.set(offset[0], offset[1], offset[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  // 可选：附带 1–2 块边缘微凸浮岩肩块，强化层次感
  if (cfg.outcrops && cfg.outcrops.length) {
    for (let oi = 0; oi < cfg.outcrops.length; oi++) {
      const oc = cfg.outcrops[oi];
      const sub = buildFacetedIsland(ctx, {
        radiusX: oc.rx || rx * 0.45,
        radiusZ: oc.rz || rz * 0.45,
        depth: oc.depth || depth * 0.55,
        sides: 7,
        seed: seed + 19 * (oi + 1),
        offset: oc.offset || [rx * 0.55, -0.58, 0],
        tint: oc.tint || 0xe2c9a6
      });
      g.add(sub);
    }
  }

  return g;
}

// ---------------------------------------------------------------------------
// 工具：经典罗马栏杆排（支持指定任意边 '+x' | '-x' | '+z' | '-z'）
// ---------------------------------------------------------------------------
function addBalustradeEdge(parent, ctx, side, matPost, matRail, opts = {}) {
  const len = opts.len || 0.92;
  const h = opts.height || 0.34;
  const edgeOff = opts.edgeOff !== undefined ? opts.edgeOff : 0.43;
  const yBase = opts.yBase !== undefined ? opts.yBase : 0.50;
  const spindles = opts.spindles || 4;
  const grp = new Group();

  // 底缘基条 + 顶扶手
  ctx.addBox(grp, len, 0.055, 0.095, 0, yBase + 0.028, 0, matPost);
  ctx.addBox(grp, len + 0.04, 0.062, 0.115, 0, yBase + h, 0, matRail);

  // 两端新月柱头 + 中间车削细柱
  [-len * 0.46, len * 0.46].forEach((px) => {
    ctx.addBox(grp, 0.10, h, 0.10, px, yBase + h * 0.5, 0, matPost);
  });
  for (let i = 1; i <= spindles; i++) {
    const px = -len * 0.42 + (i / (spindles + 1)) * (len * 0.84);
    const sp = new Mesh(new CylinderGeometry(0.024, 0.032, h - 0.06, 8), matPost);
    sp.position.set(px, yBase + h * 0.5, 0);
    sp.castShadow = true;
    sp.receiveShadow = true;
    grp.add(sp);
  }

  if (side === '-z') {
    grp.position.set(0, 0, -edgeOff);
  } else if (side === '+z') {
    grp.position.set(0, 0, edgeOff);
  } else if (side === '-x') {
    grp.rotation.y = Math.PI / 2;
    grp.position.set(-edgeOff, 0, 0);
  } else if (side === '+x') {
    grp.rotation.y = Math.PI / 2;
    grp.position.set(edgeOff, 0, 0);
  }
  parent.add(grp);
  return grp;
}

// ---------------------------------------------------------------------------
// 工具：微型盆栽橄榄树（暖陶盆 + 团簇柔圆浅绿树冠，贴角落零遮挡走道）
// ---------------------------------------------------------------------------
function addPottedOliveTree(parent, ctx, x, y, z) {
  const g = new Group();
  g.position.set(x, y, z);
  const pot = new Mesh(new CylinderGeometry(0.115, 0.082, 0.16, 12), ctx.MAT.pot);
  pot.position.y = 0.08;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);
  const rim = new Mesh(new TorusGeometry(0.112, 0.018, 6, 16), ctx.MAT.pot);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.158;
  g.add(rim);

  const trunk = new Mesh(new CylinderGeometry(0.020, 0.026, 0.18, 8), ctx.MAT.slate);
  trunk.position.y = 0.22;
  trunk.castShadow = true;
  g.add(trunk);

  const foliagePts = [
    [0, 0.36, 0, 0.145],
    [0.075, 0.34, 0.05, 0.095],
    [-0.075, 0.33, -0.04, 0.092],
    [0.02, 0.43, -0.05, 0.098],
    [-0.03, 0.41, 0.06, 0.088]
  ];
  for (const [fx, fy, fz, fr] of foliagePts) {
    const puff = new Mesh(new SphereGeometry(fr, 10, 8), ctx.MAT.bush);
    puff.position.set(fx, fy, fz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }
  parent.add(g);
  return g;
}

// ---------------------------------------------------------------------------
// 2. 起点庭院残墙与暖光罗马拱窗合成器（阶梯式残垣墙体 + 暖金发光内嵌拱窗）
// ---------------------------------------------------------------------------
export function buildStartAlcove(ctx, cfg = {}) {
  const g = new Group();
  const s = ctx.ENVELOPE.STATIC;
  ctx.addBox(g, s, 0.90, s, 0, -0.05, 0, ctx.MAT.cream);
  ctx.addBox(g, s, 0.10, s, 0, 0.45, 0, ctx.MAT.creamTop);

  // 可选：在指定外缘砌筑阶梯状奶油古石残墙 + 暖光罗马拱窗（绝不遮挡小巫师站立区！）
  if (cfg.ruinWall) {
    const wall = new Group();
    // 默认贴于 -z 边缘（在 225° 视角下正好位于起点庭院右下侧壁，与概念图 1:1 呼应！）
    const side = cfg.wallSide || '-z';
    // 阶梯状残砖立面（宽 0.96，厚 0.20，高 1.05，中部镂空罗马发光拱窗！）
    const sh = new Shape();
    sh.moveTo(-0.48, 0);
    sh.lineTo(-0.48, 1.08);
    sh.lineTo(-0.18, 1.08);
    sh.lineTo(-0.18, 0.92);
    sh.lineTo(0.18, 0.92);
    sh.lineTo(0.18, 0.72);
    sh.lineTo(0.48, 0.72);
    sh.lineTo(0.48, 0);
    // 拱窗镂空内框
    const hole = new Shape();
    hole.moveTo(-0.17, 0.08);
    hole.lineTo(0.17, 0.08);
    hole.lineTo(0.17, 0.42);
    hole.absarc(0, 0.42, 0.17, 0, Math.PI, false);
    hole.lineTo(-0.17, 0.08);
    sh.holes.push(hole);

    const wGeo = new ExtrudeGeometry(sh, {
      depth: 0.18, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.015, bevelSegments: 2, curveSegments: 14
    });
    wGeo.translate(0, 0, -0.09);
    const wMesh = new Mesh(wGeo, ctx.MAT.cream);
    wMesh.castShadow = true;
    wMesh.receiveShadow = true;
    wall.add(wMesh);

    // 暖金发光拱窗玻璃芯（双面透亮，并带柔和暖橙光晕溢出至庭院石板！）
    const glowSh = new Shape();
    glowSh.moveTo(-0.16, 0.09);
    glowSh.lineTo(0.16, 0.09);
    glowSh.lineTo(0.16, 0.42);
    glowSh.absarc(0, 0.42, 0.16, 0, Math.PI, false);
    glowSh.lineTo(-0.16, 0.09);
    const glowGeo = new ExtrudeGeometry(glowSh, { depth: 0.05, bevelEnabled: false, curveSegments: 14 });
    glowGeo.translate(0, 0, -0.025);
    const glowMesh = new Mesh(glowGeo, ctx.MAT.winGlow);
    wall.add(glowMesh);

    if (ctx.texStarGlow) {
      const winAura = new Sprite(new SpriteMaterial({
        map: ctx.texStarGlow, color: 0xffd27a, transparent: true, opacity: 0.62, depthWrite: false
      }));
      winAura.scale.set(0.92, 0.92, 1);
      winAura.position.set(0, 0.34, 0.08);
      wall.add(winAura);
    }

    // 窗台石线脚与阶梯小石块纹理
    ctx.addBox(wall, 0.44, 0.06, 0.24, 0, 0.06, 0, ctx.MAT.creamTop);
    ctx.addBox(wall, 0.24, 0.12, 0.22, -0.33, 1.13, 0, ctx.MAT.creamTop);

    wall.position.y = 0.50;
    if (side === '-z') {
      wall.position.z = -0.39;
    } else if (side === '+z') {
      wall.position.z = 0.39;
    } else if (side === '+x') {
      wall.rotation.y = Math.PI / 2;
      wall.position.x = 0.39;
    } else if (side === '-x') {
      wall.rotation.y = Math.PI / 2;
      wall.position.x = -0.39;
    }
    g.add(wall);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 3. 罗马拱廊观景台与灯笼拱门合成器（薄荷檐线 + 罗马双拱立面 + 栏杆 + 盆栽 + 提灯拱门）
// ---------------------------------------------------------------------------
export function buildColonnadeBalcony(ctx, cfg = {}) {
  const g = new Group();
  const s = ctx.ENVELOPE.STATIC;

  // 实体基座 + 薄荷玉檐口腰线（严格匹配概念图左下拱廊的奶油+薄荷玉叠层！）
  ctx.addBox(g, s, 0.78, s, 0, -0.11, 0, ctx.MAT.cream);
  ctx.addBox(g, s + 0.004, 0.08, s + 0.004, 0, 0.32, 0, ctx.MAT.sage);
  ctx.addBox(g, s, 0.14, s, 0, 0.43, 0, ctx.MAT.creamTop);

  // 可选：下方悬空双罗马拱廊装饰立面（朝外展示经典双拱洞 + 纤细罗马柱 + 栏杆！）
  if (cfg.underArch) {
    const face = cfg.underArchFace || '-x';
    const facade = new Group();
    const archH = 0.92;
    const sh = new Shape();
    sh.moveTo(-0.49, -archH);
    sh.lineTo(-0.49, 0);
    sh.lineTo(0.49, 0);
    sh.lineTo(0.49, -archH);
    sh.lineTo(0.35, -archH);
    sh.lineTo(0.35, -0.44);
    sh.absarc(0, -0.44, 0.35, 0, Math.PI, false);
    sh.lineTo(-0.35, -archH);
    sh.closePath();

    const aGeo = new ExtrudeGeometry(sh, {
      depth: 0.24, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.014, bevelSegments: 2, curveSegments: 14
    });
    aGeo.translate(0, 0, -0.12);
    const aMesh = new Mesh(aGeo, ctx.MAT.cream);
    aMesh.castShadow = true;
    aMesh.receiveShadow = true;
    facade.add(aMesh);

    // 拱门内嵌薄荷玉拱线 + 底部小托檐
    const trim = new Mesh(new TorusGeometry(0.355, 0.024, 8, 18, Math.PI), ctx.MAT.sage);
    trim.position.set(0, -0.44, 0.125);
    facade.add(trim);
    ctx.addBox(facade, 0.98, 0.10, 0.34, 0, -archH - 0.04, 0, ctx.MAT.sage);

    // 左右圆柱墩
    [-0.41, 0.41].forEach((cx) => {
      const col = new Mesh(new CylinderGeometry(0.068, 0.075, archH - 0.08, 12), ctx.MAT.creamTop);
      col.position.set(cx, -archH * 0.5, 0.04);
      col.castShadow = true;
      facade.add(col);
    });

    // 底部栏杆条
    addBalustradeEdge(facade, ctx, '+z', ctx.MAT.creamTop, ctx.MAT.creamTop, {
      len: 0.68, height: 0.26, edgeOff: 0.06, yBase: -archH + 0.02, spindles: 3
    });

    facade.position.y = -0.48;
    if (face === '-x') {
      facade.rotation.y = -Math.PI / 2;
      facade.position.x = -0.34;
    } else if (face === '+x') {
      facade.rotation.y = Math.PI / 2;
      facade.position.x = 0.34;
    } else if (face === '-z') {
      facade.rotation.y = Math.PI;
      facade.position.z = -0.34;
    } else {
      facade.position.z = 0.34;
    }
    g.add(facade);
  }

  // 外缘经典栏杆
  if (cfg.balustrades && cfg.balustrades.length) {
    for (const side of cfg.balustrades) {
      addBalustradeEdge(g, ctx, side, ctx.MAT.creamTop, ctx.MAT.sageTop);
    }
  }

  // 内角微型盆栽橄榄树（放在角落偏外处，绝不挡小巫师行走！）
  if (cfg.pottedTree) {
    const pos = cfg.treePos || [0.34, 0.50, -0.34];
    addPottedOliveTree(g, ctx, pos[0], pos[1], pos[2]);
  }

  // 标志性「暖光提灯罗马拱门」（高净空 1.38，小巫师自由穿行零穿模！）
  if (cfg.lanternArch) {
    const archGrp = new Group();
    archGrp.position.y = 0.50;
    const face = cfg.archAxis || 'x'; // 'x' = 沿 X 轴通行（拱门立于 YZ 平面）| 'z' = 沿 Z 轴通行

    const fSh = new Shape();
    fSh.moveTo(-0.46, 0);
    fSh.lineTo(-0.46, 1.08);
    fSh.absarc(0, 1.08, 0.46, Math.PI, 0, true);
    fSh.lineTo(0.46, 0);
    fSh.lineTo(0.32, 0);
    fSh.lineTo(0.32, 1.06);
    fSh.absarc(0, 1.06, 0.32, 0, Math.PI, false);
    fSh.lineTo(-0.32, 0);
    fSh.closePath();

    const fGeo = new ExtrudeGeometry(fSh, {
      depth: 0.22, bevelEnabled: true, bevelThickness: 0.020, bevelSize: 0.016, bevelSegments: 2, curveSegments: 16
    });
    fGeo.translate(0, 0, -0.11);
    const fMesh = new Mesh(fGeo, ctx.MAT.cream);
    fMesh.castShadow = true;
    fMesh.receiveShadow = true;
    archGrp.add(fMesh);

    // 柱基 + 柱头线脚
    [-0.39, 0.39].forEach((px) => {
      ctx.addBox(archGrp, 0.20, 0.09, 0.28, px, 0.045, 0, ctx.MAT.creamTop);
      ctx.addBox(archGrp, 0.20, 0.07, 0.28, px, 1.05, 0, ctx.MAT.sageTop);
    });

    // 悬挂暖光小提灯（位于拱顶正中下方 y = 1.24，远离角色头顶！）
    const hook = new Mesh(new CylinderGeometry(0.012, 0.012, 0.14, 6), ctx.MAT.brass);
    hook.position.set(0, 1.32, 0);
    archGrp.add(hook);
    const cap = new Mesh(new ConeGeometry(0.09, 0.07, 4), ctx.MAT.brass);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(0, 1.24, 0);
    archGrp.add(cap);
    const lamp = new Mesh(new BoxGeometry(0.11, 0.13, 0.11), ctx.MAT.winGlow);
    lamp.position.set(0, 1.15, 0);
    archGrp.add(lamp);
    if (ctx.texStarGlow) {
      const lampAura = new Sprite(new SpriteMaterial({
        map: ctx.texStarGlow, color: 0xffd880, transparent: true, opacity: 0.68, depthWrite: false
      }));
      lampAura.scale.set(0.75, 0.75, 1);
      lampAura.position.set(0, 1.15, 0);
      archGrp.add(lampAura);
    }
    const lampBase = new Mesh(new BoxGeometry(0.13, 0.03, 0.13), ctx.MAT.brass);
    lampBase.position.set(0, 1.08, 0);
    archGrp.add(lampBase);

    if (face === 'x') {
      archGrp.rotation.y = Math.PI / 2;
      archGrp.position.x = cfg.archOffset !== undefined ? cfg.archOffset : -0.32;
    } else {
      archGrp.position.z = cfg.archOffset !== undefined ? cfg.archOffset : 0.32;
    }
    g.add(archGrp);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 4. 中央双层罗马柱廊拱塔合成器（下层真镂空四向罗马拱 + 上层通透观景廊亭）
// ---------------------------------------------------------------------------
export function buildArchTowerBay(ctx, cfg = {}) {
  const g = new Group();
  const s = ctx.ENVELOPE.STATIC;
  const tier = cfg.tier || 'lower';

  if (tier === 'lower') {
    // 四向真镂空罗马拱廊底层（360° 旋转完全实体闭合，中空透光！）
    ctx.addBox(g, s, 0.12, s, 0, -0.44, 0, ctx.MAT.cream);
    ctx.addBox(g, s, 0.14, s, 0, 0.43, 0, ctx.MAT.creamTop);
    ctx.addBox(g, s + 0.004, 0.06, s + 0.004, 0, 0.34, 0, ctx.MAT.sage);

    // 4 根罗马圆角立柱（带薄荷玉柱头）
    [[-0.37, -0.37], [0.37, -0.37], [-0.37, 0.37], [0.37, 0.37]].forEach(([cx, cz]) => {
      const col = new Mesh(new CylinderGeometry(0.088, 0.096, 0.72, 12), ctx.MAT.cream);
      col.position.set(cx, -0.04, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      g.add(col);
      ctx.addBox(g, 0.22, 0.06, 0.22, cx, 0.29, cz, ctx.MAT.sageTop);
      ctx.addBox(g, 0.22, 0.07, 0.22, cx, -0.36, cz, ctx.MAT.creamTop);
    });

    // 4 面半圆罗马拱券门额
    [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rotY) => {
      const aSh = new Shape();
      aSh.moveTo(-0.34, 0.04);
      aSh.lineTo(-0.34, 0.32);
      aSh.lineTo(0.34, 0.32);
      aSh.lineTo(0.34, 0.04);
      aSh.lineTo(0.24, 0.04);
      aSh.absarc(0, 0.04, 0.24, 0, Math.PI, false);
      aSh.closePath();
      const aGeo = new ExtrudeGeometry(aSh, { depth: 0.12, bevelEnabled: false, curveSegments: 12 });
      aGeo.translate(0, 0, -0.06);
      const am = new Mesh(aGeo, ctx.MAT.cream);
      am.position.set(Math.sin(rotY) * 0.38, 0.02, Math.cos(rotY) * 0.38);
      am.rotation.y = rotY;
      am.castShadow = true;
      g.add(am);
    });
    return g;
  }

  // 上层可行走双层罗马拱塔顶亭（高净空 1.38，小巫师优雅穿过拱塔！）
  ctx.addBox(g, s, 0.86, s, 0, -0.07, 0, ctx.MAT.cream);
  ctx.addBox(g, s + 0.004, 0.06, s + 0.004, 0, 0.36, 0, ctx.MAT.sage);
  ctx.addBox(g, s, 0.12, s, 0, 0.44, 0, ctx.MAT.creamTop);

  const hCol = 1.32;
  const roofY = 0.50 + hCol;
  // 4 根高挑罗马柱 + 柱基 + 薄荷玉柱头
  [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]].forEach(([cx, cz]) => {
    const col = new Mesh(new CylinderGeometry(0.072, 0.082, hCol, 12), ctx.MAT.cream);
    col.position.set(cx, 0.50 + hCol * 0.5, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    g.add(col);
    ctx.addBox(g, 0.19, 0.08, 0.19, cx, 0.54, cz, ctx.MAT.creamTop);
    ctx.addBox(g, 0.20, 0.06, 0.20, cx, roofY - 0.03, cz, ctx.MAT.sageTop);
  });

  // 4 面罗马拱券与平顶奶油+薄荷玉阁楼檐顶
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rotY) => {
    const aSh = new Shape();
    aSh.moveTo(-0.36, -0.24);
    aSh.lineTo(-0.36, 0.14);
    aSh.lineTo(0.36, 0.14);
    aSh.lineTo(0.36, -0.24);
    aSh.lineTo(0.28, -0.24);
    aSh.absarc(0, -0.24, 0.28, 0, Math.PI, false);
    aSh.closePath();
    const aGeo = new ExtrudeGeometry(aSh, { depth: 0.12, bevelEnabled: false, curveSegments: 14 });
    aGeo.translate(0, 0, -0.06);
    const am = new Mesh(aGeo, ctx.MAT.cream);
    am.position.set(Math.sin(rotY) * 0.39, roofY - 0.12, Math.cos(rotY) * 0.39);
    am.rotation.y = rotY;
    am.castShadow = true;
    g.add(am);

    const rim = new Mesh(new TorusGeometry(0.285, 0.020, 6, 16, Math.PI), ctx.MAT.sage);
    rim.position.set(Math.sin(rotY) * 0.44, roofY - 0.36, Math.cos(rotY) * 0.44);
    rim.rotation.y = rotY;
    g.add(rim);
  });

  // 顶部奶油框 + 薄荷玉平顶心（1:1 复刻概念图中央塔楼顶部！）
  ctx.addBox(g, 0.98, 0.12, 0.98, 0, roofY + 0.06, 0, ctx.MAT.creamTop);
  ctx.addBox(g, 0.80, 0.05, 0.80, 0, roofY + 0.13, 0, ctx.MAT.sageTop);

  // 非通行侧面点缀低矮栏杆（留出通行轴向净空）
  if (cfg.balustrades && cfg.balustrades.length) {
    for (const side of cfg.balustrades) {
      addBalustradeEdge(g, ctx, side, ctx.MAT.creamTop, ctx.MAT.creamTop, { len: 0.60, height: 0.28, spindles: 3 });
    }
  }
  return g;
}

// ---------------------------------------------------------------------------
// 5. 三圆点蜜桃滑拱桥合成器（严格 0.920 包络 + 真实半圆拱腹镂空 + 顶面三象牙圆点）
// ---------------------------------------------------------------------------
export function buildSlidingArchBridge(ctx, cfg = {}) {
  const g = new Group();
  const s = ctx.ENVELOPE.SLIDER; // 0.920 严格防擦墙！
  const axis = cfg.axis || 'x';

  // 蜜桃珊瑚拱桥主身（下部半圆拱洞真实镂空，黄铜双轨居中穿过拱腹！）
  const hw = s * 0.5;
  const archR = 0.29;
  const sh = new Shape();
  sh.moveTo(-hw, -0.48);
  sh.lineTo(-hw, 0.40);
  sh.lineTo(hw, 0.40);
  sh.lineTo(hw, -0.48);
  sh.lineTo(archR, -0.48);
  sh.lineTo(archR, -0.22);
  sh.absarc(0, -0.22, archR, 0, Math.PI, false);
  sh.lineTo(-archR, -0.48);
  sh.closePath();

  const bGeo = new ExtrudeGeometry(sh, {
    depth: s - 0.08,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.032,
    bevelSegments: 2,
    curveSegments: 16
  });
  bGeo.translate(0, 0, -(s - 0.08) * 0.5);

  const body = new Mesh(bGeo, ctx.MAT.terra);
  body.castShadow = true;
  body.receiveShadow = true;
  if (axis === 'z') body.rotation.y = Math.PI / 2;
  g.add(body);

  // 柔和倒角顶面甲板（齐平 y = +0.50）
  ctx.addBox(g, s, 0.12, s, 0, 0.44, 0, ctx.MAT.terraTop);

  // 顶面三枚标志性象牙白圆点机关徽章（微微浮凸 + 柔金凹圈，清晰提示可拖动！）
  const dotOffsets = [-0.26, 0, 0.26];
  for (const off of dotOffsets) {
    const px = axis === 'x' ? off : 0;
    const pz = axis === 'z' ? off : 0;
    const ring = new Mesh(new CylinderGeometry(0.088, 0.088, 0.014, 16), ctx.MAT.terra);
    ring.position.set(px, 0.504, pz);
    g.add(ring);
    const dot = new Mesh(new CylinderGeometry(0.068, 0.072, 0.024, 16), ctx.MAT.dot);
    dot.position.set(px, 0.510, pz);
    dot.castShadow = true;
    g.add(dot);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 6. 青玉砌石悬臂转桥与鎏金四针手轮合成器（0.900 切角包络 + 悬臂拱托 + 显眼鎏金手摇轮）
// ---------------------------------------------------------------------------
export function buildCrankCantilever(ctx, cfg = {}) {
  const g = new Group();
  const s = ctx.ENVELOPE.PIVOT_ARM;    // 0.900 旋转零擦墙
  const ch = ctx.ENVELOPE.PIVOT_CHAMFER; // 0.140 八角切角

  // 主甲板与薄荷青玉砌石墩
  const body = new Mesh(ctx.getBeveledBox(s, 0.72, s, ch), ctx.MAT.sage);
  body.position.y = 0.04;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const top = new Mesh(ctx.getBeveledBox(s, 0.12, s, ch), ctx.MAT.sageTop);
  top.position.y = 0.44;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // 底部古典砌石拱托（corbel bracket），复刻概念图青玉悬臂石桥下腹的拱形砖雕！
  if (cfg.corbel) {
    ctx.addBox(g, s * 0.74, 0.22, s * 0.74, 0, -0.34, 0, ctx.MAT.sage);
    ctx.addBox(g, s * 0.50, 0.16, s * 0.50, 0, -0.50, 0, ctx.MAT.sage);
  }

  // 细微石砖缝浮雕条（前后两侧低饱和装饰线）
  ctx.addBox(g, s * 0.86, 0.026, 0.02, 0, 0.10, s * 0.495, ctx.MAT.sageTop);
  ctx.addBox(g, s * 0.86, 0.026, 0.02, 0, 0.10, -s * 0.495, ctx.MAT.sageTop);

  // 枢轴中心顶部平嵌细鎏金定位环
  if (cfg.isHub) {
    const ring = new Mesh(new TorusGeometry(0.24, 0.026, 8, 22), ctx.MAT.brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.503;
    g.add(ring);
  }

  // 标志性「鎏金四针手摇转轮」（装在悬臂最外端面，带外凸摇柄，一目了然可点击旋转！）
  if (cfg.crankWheel) {
    const face = cfg.crankFace || '-z';
    const wheel = new Group();
    const rim = new Mesh(new TorusGeometry(0.35, 0.048, 12, 28), ctx.MAT.brass);
    rim.castShadow = true;
    wheel.add(rim);

    // 4 根交错金色辐条
    for (let k = 0; k < 4; k++) {
      const sp = new Mesh(new CylinderGeometry(0.026, 0.026, 0.66, 8), ctx.MAT.gold);
      sp.rotation.z = (k * Math.PI) / 4;
      sp.castShadow = true;
      wheel.add(sp);
    }

    // 中心黄铜轮毂 + 轴颈
    const axle = new Mesh(new CylinderGeometry(0.088, 0.095, 0.16, 14), ctx.MAT.brass);
    axle.rotation.x = Math.PI / 2;
    axle.position.z = -0.06;
    wheel.add(axle);
    const boss = new Mesh(new SphereGeometry(0.082, 12, 10), ctx.MAT.gold);
    boss.position.z = 0.04;
    wheel.add(boss);

    // 概念图同款外凸摇柄（位于轮缘一侧！）
    const knob = new Mesh(new CylinderGeometry(0.036, 0.042, 0.20, 10), ctx.MAT.gold);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.24, -0.24, 0.11);
    knob.castShadow = true;
    wheel.add(knob);
    const knobTip = new Mesh(new SphereGeometry(0.048, 10, 8), ctx.MAT.gold);
    knobTip.position.set(0.24, -0.24, 0.21);
    wheel.add(knobTip);

    if (face === '-z') {
      wheel.rotation.y = Math.PI;
      wheel.position.set(0, 0.04, -(s * 0.5 + 0.12));
    } else if (face === '+z') {
      wheel.position.set(0, 0.04, s * 0.5 + 0.12);
    } else if (face === '+x') {
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(s * 0.5 + 0.12, 0.04, 0);
    } else if (face === '-x') {
      wheel.rotation.y = -Math.PI / 2;
      wheel.position.set(-(s * 0.5 + 0.12), 0.04, 0);
    }
    g.add(wheel);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 7. 蜜桃观星台与圆形鎏金太阳印章开关合成器
// ---------------------------------------------------------------------------
export function buildSunObservatory(ctx, cfg = {}) {
  const g = new Group();
  const s = ctx.ENVELOPE.STATIC;
  ctx.addBox(g, s, 0.90, s, 0, -0.05, 0, ctx.MAT.cream);
  ctx.addBox(g, s, 0.10, s, 0, 0.45, 0, ctx.MAT.terraTop);

  // 蜜桃珊瑚色古典栏杆（护住观星台外侧，保持入口与门户畅通！）
  if (cfg.balustrades && cfg.balustrades.length) {
    for (const side of cfg.balustrades) {
      addBalustradeEdge(g, ctx, side, ctx.MAT.terra, ctx.MAT.terraTop, { height: 0.38, spindles: 4 });
    }
  }

  // 圆形金色太阳浮雕印章踏板（返回 switchPlate 供 syncWorld 实时动画压下并切换金/薄荷光！）
  if (cfg.sunSeal) {
    const baseRim = new Mesh(new CylinderGeometry(0.36, 0.39, 0.032, 24), ctx.MAT.brass);
    baseRim.position.y = 0.512;
    baseRim.castShadow = true;
    baseRim.receiveShadow = true;
    g.add(baseRim);

    const plate = new Mesh(new CylinderGeometry(0.30, 0.31, 0.038, 24), ctx.MAT.gold);
    plate.position.y = 0.528;
    plate.castShadow = true;
    g.add(plate);

    // 8 芒星日轮浮雕细节（挂在 plate 上随开关同步下压！）
    for (let r = 0; r < 8; r++) {
      const ang = (r * Math.PI * 2) / 8;
      const ray = new Mesh(new BoxGeometry(0.034, 0.016, 0.14), ctx.MAT.brass);
      ray.position.set(Math.sin(ang) * 0.18, 0.020, Math.cos(ang) * 0.18);
      ray.rotation.y = ang;
      plate.add(ray);
    }
    const sunCore = new Mesh(new CylinderGeometry(0.11, 0.11, 0.018, 16), ctx.MAT.brass);
    sunCore.position.y = 0.020;
    plate.add(sunCore);

    g.userData.customSwitchPlate = plate;
  }

  return g;
}

// ---------------------------------------------------------------------------
// 8. 玫瑰金菱徽罗马传送拱门合成器（概念图同款双柱+拱顶金菱徽章+可指定朝向）
// ---------------------------------------------------------------------------
export function buildRosePortalArch(ctx, cfg = {}) {
  const g = new Group();
  const s = ctx.ENVELOPE.STATIC;
  const cm = ctx.getColorMats(cfg.deckColor || 'cream');
  ctx.addBox(g, s, 0.90, s, 0, -0.05, 0, cm.side);
  ctx.addBox(g, s, 0.10, s, 0, 0.45, 0, cfg.topColor === 'terra' ? ctx.MAT.terraTop : cm.top);

  if (cfg.balustrades && cfg.balustrades.length) {
    for (const side of cfg.balustrades) {
      addBalustradeEdge(g, ctx, side, ctx.MAT.terra, ctx.MAT.terraTop, { height: 0.38, spindles: 4 });
    }
  }

  const pid = cfg.portalId || 'p2';
  const pStyle = ctx.getPortalStyle(pid);
  const pMat = ctx.portalMats[pid] || ctx.portalMats.p2;
  const dir = cfg.portalDir || '-z'; // 拱门紧贴格子外缘，中间走道全留空零穿模！

  const archGrp = new Group();
  archGrp.position.y = 0.50;
  if (dir === '-z') {
    archGrp.position.z = -0.34;
  } else if (dir === '+z') {
    archGrp.rotation.y = Math.PI;
    archGrp.position.z = 0.34;
  } else if (dir === '+x') {
    archGrp.rotation.y = -Math.PI / 2;
    archGrp.position.x = 0.34;
  } else if (dir === '-x') {
    archGrp.rotation.y = Math.PI / 2;
    archGrp.position.x = -0.34;
  }
  g.add(archGrp);

  // 典雅玫瑰桃红罗马拱门外框（高 1.24，宽 0.88，厚 0.16，拱顶带尖山花额头！）
  const fSh = new Shape();
  fSh.moveTo(-0.44, 0);
  fSh.lineTo(-0.44, 0.78);
  fSh.absarc(0, 0.78, 0.44, Math.PI, 0, true);
  fSh.lineTo(0.44, 0);
  fSh.lineTo(0.30, 0);
  fSh.lineTo(0.30, 0.76);
  fSh.absarc(0, 0.76, 0.30, 0, Math.PI, false);
  fSh.lineTo(-0.30, 0);
  fSh.closePath();

  const fGeo = new ExtrudeGeometry(fSh, {
    depth: 0.16, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.015, bevelSegments: 2, curveSegments: 16
  });
  fGeo.translate(0, 0, -0.08);
  const fMesh = new Mesh(fGeo, pMat.frame);
  fMesh.castShadow = true;
  fMesh.receiveShadow = true;
  archGrp.add(fMesh);

  // 柱脚基座 + 柱头线脚 + 拱顶三角山花饰额（1:1 呼应概念图！）
  [-0.37, 0.37].forEach((px) => {
    ctx.addBox(archGrp, 0.20, 0.09, 0.22, px, 0.045, 0, pMat.frame);
    ctx.addBox(archGrp, 0.20, 0.07, 0.22, px, 0.76, 0, pMat.frame);
  });
  const pediment = new Mesh(new ConeGeometry(0.18, 0.18, 4), pMat.frame);
  pediment.rotation.y = Math.PI / 4;
  pediment.scale.set(1.2, 1.0, 0.7);
  pediment.position.set(0, 1.26, 0);
  archGrp.add(pediment);

  // 拱顶鎏金菱形拱心石徽章（唤醒时柔和自转！）
  const crest = new Mesh(new OctahedronGeometry(0.085, 0), ctx.MAT.gold);
  crest.scale.set(0.85, 1.15, 0.55);
  crest.position.set(0, 1.18, 0.09);
  archGrp.add(crest);

  // 拱门内柔光光幕核心
  const cSh = new Shape();
  cSh.moveTo(-0.30, 0.01);
  cSh.lineTo(-0.30, 0.76);
  cSh.absarc(0, 0.76, 0.30, Math.PI, 0, true);
  cSh.lineTo(0.30, 0.01);
  cSh.closePath();
  const cGeo = new ShapeGeometry(cSh, 16);
  const cPos = cGeo.attributes.position;
  const cUv = cGeo.attributes.uv;
  for (let i = 0; i < cPos.count; i++) {
    cUv.setXY(i, (cPos.getX(i) + 0.30) / 0.60, cPos.getY(i) / 1.06);
  }
  cUv.needsUpdate = true;
  const coreMesh = new Mesh(cGeo, pMat.core);
  archGrp.add(coreMesh);

  let glowSp = null;
  if (ctx.texStarGlow) {
    glowSp = new Sprite(new SpriteMaterial({
      map: ctx.texStarGlow, color: pStyle.color, transparent: true, opacity: 0.55, depthWrite: false
    }));
    glowSp.scale.set(1.55, 1.65, 1);
    glowSp.position.set(0, 0.64, 0);
    archGrp.add(glowSp);
  }

  g.userData.portalCore = coreMesh;
  g.userData.portalActiveMat = pMat.core;
  g.userData.portalCrest = crest;
  g.userData.portalGlow = glowSp;
  return g;
}

// ---------------------------------------------------------------------------
// 9. 六柱八瓣薄荷玉肋骨穹顶星亭合成器（概念图高还原终点圣殿！）
// ---------------------------------------------------------------------------
export function buildRibbedCupola(ctx, cfg = {}) {
  const g = new Group();
  const cols = cfg.columns || 6;
  const ribs = cfg.ribs || 8;
  const colR = 0.44;
  const colH = 1.24; // 高净空，小巫师步入亭中零穿柱！

  // 八角/六角奶油石 + 薄荷玉踏面台基
  const baseLower = new Mesh(new CylinderGeometry(0.56, 0.58, 0.84, 8), ctx.MAT.cream);
  baseLower.position.y = -0.08;
  baseLower.rotation.y = Math.PI / 8;
  baseLower.castShadow = true;
  baseLower.receiveShadow = true;
  g.add(baseLower);

  const deck = new Mesh(new CylinderGeometry(0.57, 0.57, 0.14, 8), ctx.MAT.sageTop);
  deck.position.y = 0.43;
  deck.rotation.y = Math.PI / 8;
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // 亭心平嵌细金星环
  const floorRing = new Mesh(new TorusGeometry(0.28, 0.018, 6, 24), ctx.MAT.gold);
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = 0.504;
  g.add(floorRing);

  // 6 根优雅罗马立柱 + 柱基 + 柱头 + 6 跨半圆拱楣
  const topY = 0.50 + colH;
  for (let i = 0; i < cols; i++) {
    const a = (i / cols) * Math.PI * 2 + Math.PI / 6;
    const cx = Math.cos(a) * colR;
    const cz = Math.sin(a) * colR;

    const col = new Mesh(new CylinderGeometry(0.048, 0.058, colH - 0.14, 10), ctx.MAT.cream);
    col.position.set(cx, 0.50 + colH * 0.5, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    g.add(col);

    const plinth = new Mesh(new CylinderGeometry(0.082, 0.088, 0.08, 8), ctx.MAT.creamTop);
    plinth.position.set(cx, 0.54, cz);
    g.add(plinth);

    const cap = new Mesh(new CylinderGeometry(0.086, 0.062, 0.08, 8), ctx.MAT.creamTop);
    cap.position.set(cx, topY - 0.06, cz);
    g.add(cap);

    // 相邻柱之间的柔和拱顶连楣
    const aNext = ((i + 1) / cols) * Math.PI * 2 + Math.PI / 6;
    const mx = (cx + Math.cos(aNext) * colR) * 0.5;
    const mz = (cz + Math.sin(aNext) * colR) * 0.5;
    const span = Math.hypot(Math.cos(aNext) * colR - cx, Math.sin(aNext) * colR - cz);
    const archSpan = new Mesh(new TorusGeometry(span * 0.42, 0.036, 8, 12, Math.PI), ctx.MAT.creamTop);
    archSpan.position.set(mx, topY - 0.14, mz);
    archSpan.rotation.y = Math.atan2(Math.cos(aNext) * colR - cx, Math.sin(aNext) * colR - cz) + Math.PI / 2;
    archSpan.castShadow = true;
    g.add(archSpan);
  }

  // 圆柱檐口双环（奶油主檐 + 薄荷玉饰带）
  const cornice1 = new Mesh(new CylinderGeometry(0.55, 0.52, 0.10, 24), ctx.MAT.creamTop);
  cornice1.position.y = topY + 0.05;
  cornice1.castShadow = true;
  cornice1.receiveShadow = true;
  g.add(cornice1);

  const cornice2 = new Mesh(new CylinderGeometry(0.57, 0.57, 0.08, 24), ctx.MAT.sage);
  cornice2.position.y = topY + 0.13;
  cornice2.castShadow = true;
  g.add(cornice2);

  // 八瓣薄荷玉瓜棱穹顶（光滑旋转曲面 + 8 条凸起薄荷肋骨，1:1 复刻概念图！）
  const domeBaseY = topY + 0.17;
  const domePts = [];
  for (let di = 0; di <= 12; di++) {
    const t = di / 12;
    const ang = t * (Math.PI * 0.5);
    // 优雅饱满洋葱/瓜棱曲线
    const rad = Math.max(0.012, 0.52 * Math.pow(Math.cos(ang), 0.88));
    const yy = 0.62 * Math.sin(ang);
    domePts.push(new Vector2(rad, yy));
  }
  const domeMesh = new Mesh(new LatheGeometry(domePts, 32), ctx.MAT.sage);
  domeMesh.position.y = domeBaseY;
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  g.add(domeMesh);

  // 8 条立体子午肋骨线
  for (let ri = 0; ri < ribs; ri++) {
    const ang = (ri / ribs) * Math.PI * 2;
    const ribArc = new Mesh(new TorusGeometry(0.515, 0.024, 6, 16, Math.PI * 0.5), ctx.MAT.sageTop);
    ribArc.position.y = domeBaseY;
    ribArc.rotation.y = ang;
    ribArc.scale.set(1.0, 1.20, 1.0);
    ribArc.castShadow = true;
    g.add(ribArc);
  }

  // 穹顶薄荷玉+鎏金尖顶宝珠（finial）
  const finialY = domeBaseY + 0.62;
  const collar = new Mesh(new CylinderGeometry(0.11, 0.14, 0.06, 14), ctx.MAT.sageTop);
  collar.position.y = finialY;
  g.add(collar);
  const spire = new Mesh(new ConeGeometry(0.06, 0.18, 10), ctx.MAT.sageTop);
  spire.position.y = finialY + 0.11;
  g.add(spire);
  const tipOrb = new Mesh(new SphereGeometry(0.048, 10, 8), ctx.MAT.gold);
  tipOrb.position.y = finialY + 0.21;
  g.add(tipOrb);

  // 悬浮旋转 3D 五角金星 + 柔光光晕（兼容 syncWorld 的 goalNodes 动画契约！）
  const starRig = new Group();
  const starBaseY = finialY + 0.46;
  starRig.position.y = starBaseY;
  g.add(starRig);

  const stSh = new Shape();
  for (let si = 0; si < 10; si++) {
    const rad = si % 2 === 0 ? 0.24 : 0.105;
    const sa = (si * Math.PI) / 5 + Math.PI / 2;
    if (si === 0) stSh.moveTo(Math.cos(sa) * rad, Math.sin(sa) * rad);
    else stSh.lineTo(Math.cos(sa) * rad, Math.sin(sa) * rad);
  }
  stSh.closePath();
  const starGeo = new ExtrudeGeometry(stSh, {
    depth: 0.075, bevelEnabled: true, bevelThickness: 0.024, bevelSize: 0.018, bevelSegments: 2
  });
  starGeo.center();
  const starMesh = new Mesh(starGeo, ctx.MAT.gold);
  starMesh.castShadow = true;
  starRig.add(starMesh);

  let halo = null;
  if (ctx.texStarGlow) {
    halo = new Sprite(new SpriteMaterial({ map: ctx.texStarGlow, transparent: true, opacity: 0.85, depthWrite: false }));
    halo.scale.set(1.25, 1.25, 1);
    starRig.add(halo);
  } else {
    halo = new Mesh(new SphereGeometry(0.01, 4, 4), new MeshBasicMaterial({ visible: false }));
    starRig.add(halo);
  }

  g.userData = { starRig, starMesh, halo, starBaseY };
  return g;
}

// ---------------------------------------------------------------------------
// 统一 V4 参数化分发入口（供 v4Scene.js 按 block.v4Style 一键调用）
// ---------------------------------------------------------------------------
export function buildV4BlockVisual(b, ctx) {
  const cfg = b.v4Cfg || {};
  switch (b.v4Style) {
    case 'startAlcove':
      return buildStartAlcove(ctx, cfg);
    case 'colonnadeBalcony':
      return buildColonnadeBalcony(ctx, cfg);
    case 'archTowerBay':
      return buildArchTowerBay(ctx, cfg);
    case 'slidingArch':
      return buildSlidingArchBridge(ctx, cfg);
    case 'crankBridge':
      return buildCrankCantilever(ctx, cfg);
    case 'sunObservatory':
      return buildSunObservatory(ctx, cfg);
    case 'rosePortal':
      return buildRosePortalArch(ctx, { ...cfg, portalId: b.portalId || cfg.portalId });
    case 'ribbedCupola':
      return buildRibbedCupola(ctx, cfg);
    default:
      return null;
  }
}
