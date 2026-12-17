// ============================================================================
// 《视界几何》V4 Tree-Shaken Three.js 软黏土零穿模渲染内核（纯 ESM，0 外部 GLB）
// ============================================================================
import {
  ACESFilmicToneMapping, AmbientLight, BackSide, Box3, BoxGeometry,
  BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry,
  CylinderGeometry, DataTexture, DirectionalLight, DoubleSide, Euler,
  ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight,
  LatheGeometry, LinearFilter, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NoColorSpace, OctahedronGeometry, OrthographicCamera,
  PCFShadowMap, PlaneGeometry, Quaternion, RGBAFormat, Raycaster, Scene,
  ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, Sprite,
  SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
  WebGLRenderer
} from 'three';
import geoEngine from '../core/engine/geoEngine.js';
import { buildV4BlockVisual, buildFacetedIsland } from '../core/parametric/synthesizer.js';

const THREE = {
  ACESFilmicToneMapping, AmbientLight, BackSide, Box3, BoxGeometry,
  BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry,
  CylinderGeometry, DataTexture, DirectionalLight, DoubleSide, Euler,
  ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight,
  LatheGeometry, LinearFilter, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NoColorSpace, OctahedronGeometry, OrthographicCamera,
  PCFShadowMap, PlaneGeometry, Quaternion, RGBAFormat, Raycaster, Scene,
  ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, Sprite,
  SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
  WebGLRenderer
};

function createV4SceneKit() {

  function getGeoEngine(explicitEng) { return explicitEng || geoEngine; }
  function isSupported() { return typeof WebGLRenderer === 'function'; }

  // 严格网格包络常量（物理杜绝相邻块重叠、Z-Fighting 与旋转擦墙）
  var ENVELOPE = {
    STATIC: 0.994,
    SLIDER: 0.920,
    PIVOT_ARM: 0.900,
    PIVOT_CHAMFER: 0.140,
    PORTAL_W: 0.900,
    PORTAL_Z: -0.340,
    GOAL_W: 0.960,
    GOAL_CLEAR_H: 1.280,
    CAP_W: 0.860,
    SWITCH_H: 0.032
  };

  // 4 套实时可切换视觉风格配置（共用同一套 18 件几何体，零额外包体）
  var STYLE_PRESETS = {
    dawn: {
      id: 'dawn',
      name: '晨曦莫兰迪',
      sky: ['#82c0ea', '#bfe2f6', '#f8e6d4', '#fff7ea'],
      cloudTint: 'rgba(255, 250, 244, 0.86)',
      sunTint: 'rgba(255, 252, 236, 0.92)',
      stars: false,
      hemiSky: 0xe8f4ff,
      hemiGnd: 0xc69e94,
      hemiInt: 0.42,
      sunCol: 0xffe9c8,
      sunInt: 1.34,
      fillCol: 0xd0e2fa,
      fillInt: 0.16,
      rimCol: 0xfff0d4,
      rimInt: 0.34,
      exposure: 0.92,
      palette: {
        cream: ['#f2e4cc', '#e4ceb0', '#d3b893'],
        creamTop: ['#fbf1de', '#eddbb9'],
        sage: ['#bce3d2', '#9cd2bc', '#7fb9a1'],
        sageTop: ['#dcf4e8', '#bce2d1'],
        terra: ['#ea8c6d', '#da7657', '#c26043'],
        terraTop: ['#f5a284', '#e58667'],
        slate: ['#9890c2', '#827aae', '#6c6498'],
        gold: 0xf6c94c,
        brass: 0xd8a33a,
        winGlow: 0xffea96,
        winEmissive: 0xffb83c,
        woodGrain: false,
        goldTrim: false,
        mobiusGlow: 0x000000
      }
    },
    alabaster: {
      id: 'alabaster',
      name: '素白烫金馆',
      sky: ['#c8dceb', '#e0ecf4', '#eef3f7', '#f8fafc'],
      cloudTint: 'rgba(255, 255, 255, 0.78)',
      sunTint: 'rgba(255, 253, 244, 0.86)',
      stars: false,
      hemiSky: 0xffffff,
      hemiGnd: 0xc8ccd8,
      hemiInt: 0.58,
      sunCol: 0xfff6e8,
      sunInt: 1.06,
      fillCol: 0xdce6f2,
      fillInt: 0.26,
      rimCol: 0xc2d8ee,
      rimInt: 0.20,
      exposure: 0.86,
      palette: {
        cream: ['#f4f1ea', '#e8e3da', '#dbd5ca'],
        creamTop: ['#faf8f4', '#efeae2'],
        sage: ['#dce8e5', '#c4dad6', '#a8c8c2'],
        sageTop: ['#ecf4f2', '#d6e8e4'],
        terra: ['#e8c682', '#d8b26a', '#c29c54'],
        terraTop: ['#f2d698', '#e4c27c'],
        slate: ['#cfd5e0', '#b8c0cf', '#9fa8ba'],
        gold: 0xebbf50,
        brass: 0xd6aa3c,
        winGlow: 0x8ef2ee,
        winEmissive: 0x42c4c4,
        woodGrain: false,
        goldTrim: true,
        mobiusGlow: 0x000000
      }
    },
    twilight: {
      id: 'twilight',
      name: '暮光星海紫',
      sky: ['#4b488c', '#7a6cb4', '#c998c6', '#f2cad8'],
      cloudTint: 'rgba(236, 210, 240, 0.62)',
      sunTint: 'rgba(255, 244, 210, 0.82)',
      stars: true,
      hemiSky: 0xead8f8,
      hemiGnd: 0x6c5a92,
      hemiInt: 0.62,
      sunCol: 0xffe4c8,
      sunInt: 1.08,
      fillCol: 0x9ec8f8,
      fillInt: 0.28,
      rimCol: 0x70e8ff,
      rimInt: 0.24,
      exposure: 0.90,
      palette: {
        cream: ['#ece0ee', '#dccbe2', '#c8b2d2'],
        creamTop: ['#f6eef8', '#e6d8ec'],
        sage: ['#82e2f0', '#58c8e0', '#3ca8c6'],
        sageTop: ['#b4f4ff', '#7ce2f2'],
        terra: ['#b498dc', '#9a7cc8', '#8062b0'],
        terraTop: ['#c8b0ec', '#ac90d8'],
        slate: ['#7a72b4', '#645c9e', '#504886'],
        gold: 0xffd664,
        brass: 0xebb848,
        winGlow: 0xffe288,
        winEmissive: 0xffa838,
        woodGrain: false,
        goldTrim: false,
        mobiusGlow: 0x269eb8
      }
    },
    woodcraft: {
      id: 'woodcraft',
      name: '和风木艺馆',
      sky: ['#e8ddc8', '#f2ead8', '#f8f2e4', '#fcf8ee'],
      cloudTint: 'rgba(255, 252, 244, 0.72)',
      sunTint: 'rgba(255, 246, 216, 0.85)',
      stars: false,
      hemiSky: 0xfff8eb,
      hemiGnd: 0xb69474,
      hemiInt: 0.56,
      sunCol: 0xffe6be,
      sunInt: 1.12,
      fillCol: 0xf0cba4,
      fillInt: 0.24,
      rimCol: 0xd4e2c8,
      rimInt: 0.16,
      exposure: 0.88,
      palette: {
        cream: ['#e8c498', '#d8ae7e', '#c49664'],
        creamTop: ['#f2d4ac', '#e4be90'],
        sage: ['#b4cfa8', '#98ba8e', '#7ea274'],
        sageTop: ['#cce0c2', '#b0cca4'],
        terra: ['#de6e52', '#c85b40', '#b04930'],
        terraTop: ['#eb8266', '#d86a4e'],
        slate: ['#b2845e', '#986c48', '#805636'],
        gold: 0xe6b848,
        brass: 0xc89834,
        winGlow: 0xffe488,
        winEmissive: 0xffa830,
        woodGrain: true,
        goldTrim: false,
        mobiusGlow: 0x000000
      }
    }
  };

  var STYLE_ORDER = ['dawn', 'alabaster', 'twilight', 'woodcraft'];

  // 4 组传送门区分配色 + 拱顶几何徽章（色觉无障碍）
  var PORTAL_STYLES = {
    p1: { color: 0x42f0ff, inner: '#b8ffff', mid: '#32dce8', rim: '#169cb0', crest: 'moon',    frameTint: 0xaef0f4 },
    p2: { color: 0xffc6b8, inner: '#fffaf5', mid: '#ffd8d0', rim: '#e59c90', crest: 'diamond', frameTint: 0xebb1a6 },
    p3: { color: 0xffcf54, inner: '#fff5c8', mid: '#f5b838', rim: '#c48018', crest: 'sun',     frameTint: 0xf5dfa8 },
    p4: { color: 0xb48eff, inner: '#ece0ff', mid: '#9872f0', rim: '#6242b8', crest: 'ring',    frameTint: 0xd4c2f8 }
  };

  function getPortalStyle(portalId) {
    return PORTAL_STYLES[portalId] || PORTAL_STYLES.p1;
  }

  function srgbCol(hex) { return new THREE.Color(hex); }

  // 4D 防穿模占用表构建器：静态块 + 滑块全行程 + 转桥四向扫掠 + 角色法线净空
  function buildOccupancyMaps(world, eng) {
    var staticOcc = {};
    var sliderSweepOcc = {};
    var pivotSweepOcc = {};
    var headroomOcc = {};
    var sliderMap = {};
    var pivotMap = {};
    var i, k, r, p;
    for (i = 0; i < (world.sliders || []).length; i++) sliderMap[world.sliders[i].id] = world.sliders[i];
    for (i = 0; i < (world.pivots || []).length; i++) pivotMap[world.pivots[i].id] = world.pivots[i];

    var mark = function (map, x, y, z) {
      map[Math.round(x) + ',' + Math.round(y) + ',' + Math.round(z)] = true;
    };
    var markHead = function (x, y, z, face) {
      var f = face || 'top';
      var ox = f === 'right' ? 1 : (f === 'left' ? -1 : 0);
      var oy = f === 'top' ? 1 : (f === 'bottom' ? -1 : 0);
      var oz = f === 'front' ? 1 : (f === 'back' ? -1 : 0);
      mark(headroomOcc, x + ox, y + oy, z + oz);
    };

    for (i = 0; i < (world.blocks || []).length; i++) {
      var b = world.blocks[i];
      if (b.mobiusU !== null && b.mobiusU !== undefined) continue;
      if (!b.sliderId && !b.pivotId) {
        mark(staticOcc, b.baseX, b.baseY, b.baseZ);
        if (b.walkable !== false) markHead(b.baseX, b.baseY, b.baseZ, b.baseWalkFace || b.walkFace);
      }
      if (b.sliderId && sliderMap[b.sliderId]) {
        var sl = sliderMap[b.sliderId];
        var ax = b.sliderAxis || sl.axis;
        var dir = b.sliderDir !== undefined ? b.sliderDir : 1;
        for (p = sl.min; p <= sl.max; p++) {
          var sx = b.baseX + (ax === 'x' ? p * dir : 0);
          var sy = b.baseY + (ax === 'y' ? p * dir : 0);
          var sz = b.baseZ + (ax === 'z' ? p * dir : 0);
          mark(sliderSweepOcc, sx, sy, sz);
          if (b.walkable !== false) markHead(sx, sy, sz, b.baseWalkFace || b.walkFace);
        }
      }
      if (b.pivotId && pivotMap[b.pivotId]) {
        var pv = pivotMap[b.pivotId];
        var pvAx = pv.axis || 'y';
        for (r = 0; r < 4; r++) {
          var ro = eng && eng.rotateOffset3D
            ? eng.rotateOffset3D(b.baseX - pv.cx, b.baseY - pv.cy, b.baseZ - pv.cz, pvAx, r)
            : { x: b.baseX - pv.cx, y: b.baseY - pv.cy, z: b.baseZ - pv.cz };
          var px = pv.cx + ro.x;
          var py = pv.cy + ro.y;
          var pz = pv.cz + ro.z;
          mark(pivotSweepOcc, px, py, pz);
          var rf = eng && eng.rotateFace3D
            ? eng.rotateFace3D(b.baseWalkFace || b.walkFace, pvAx, r, b.mobiusDual)
            : (b.walkFace || 'top');
          if (b.walkable !== false) markHead(px, py, pz, rf);
        }
      }
    }

    function isAnyOccupied(x, y, z) {
      var key = Math.round(x) + ',' + Math.round(y) + ',' + Math.round(z);
      return Boolean(staticOcc[key] || sliderSweepOcc[key] || pivotSweepOcc[key] || headroomOcc[key]);
    }
    return {
      staticOcc: staticOcc,
      sliderSweepOcc: sliderSweepOcc,
      pivotSweepOcc: pivotSweepOcc,
      headroomOcc: headroomOcc,
      isAnyOccupied: isAnyOccupied
    };
  }

  function createSession(glCanvas, arg2, glContext, uiCanvas, bgCanvas) {
        if (!isSupported() || !glCanvas) return null;
    var opts = {};
    if (typeof arg2 === 'function') {
      opts = {
        createOffscreenCanvas: arg2,
        glContext: glContext,
        uiCanvas: uiCanvas,
        bgCanvas: bgCanvas
      };
    } else if (arg2 && typeof arg2 === 'object') {
      opts = arg2;
    }

    // 微信小游戏低端机分档 + 内存告警自动降档（shadowMap 512 / DPR<=1.5）
    var isLowEnd = Boolean(opts.lowEnd);
    if (!isLowEnd && typeof wx !== 'undefined' && typeof wx.getSystemInfoSync === 'function') {
      try {
        var sysInfo = wx.getSystemInfoSync();
        if (sysInfo && typeof sysInfo.benchmarkLevel === 'number' && sysInfo.benchmarkLevel > 0 && sysInfo.benchmarkLevel < 18) {
          isLowEnd = true;
        }
      } catch (eSys) {}
    }
    var maxDprCap = isLowEnd ? 1.5 : 2.0;
    var shadowMapRes = isLowEnd ? 512 : 1024;
    var hasOverlay = Boolean(opts.uiCanvas || opts.bgCanvas);

    var renderer;
    try {
      var rOpts = {
        canvas: glCanvas,
        antialias: !isLowEnd,
        alpha: !opts.uiCanvas,
        preserveDrawingBuffer: opts.preserveDrawingBuffer !== undefined ? Boolean(opts.preserveDrawingBuffer) : !hasOverlay,
        powerPreference: 'high-performance'
      };
      if (opts.glContext) rOpts.context = opts.glContext;
      renderer = new THREE.WebGLRenderer(rOpts);
    } catch (eGl) {
      if (typeof console !== 'undefined' && console.error) console.error('[v4Scene] WebGLRenderer init failed:', eGl);
      return null;
    }
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap; // 支持大半径柔边半影
    renderer.autoClear = false;
    if (hasOverlay) renderer.setClearColor(0x96c9f0, 1);

    // 正式微信单 WebGL 主屏双层 2D 合成层（bgCanvas 晨曦天空 + uiCanvas 顶部/底部 HUD）
    var quadCam = hasOverlay ? new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1) : null;
    var quadGeo = hasOverlay ? new THREE.PlaneGeometry(2, 2) : null;
    function makeOverlayLayer(srcCanvas, isTransparent) {
      if (!srcCanvas || !quadGeo) return null;
      var tex = new THREE.CanvasTexture(srcCanvas);
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.colorSpace = NoColorSpace;
      // 直通 ShaderMaterial（避免微信 wx.createCanvas() 跳过 sRGB 解码后被二次提亮发灰）
      var mat = new THREE.ShaderMaterial({
        uniforms: { uMap: { value: tex } },
        vertexShader: 'varying vec2 vUv;\nvoid main() {\n  vUv = uv;\n  gl_Position = vec4(position.xy, 0.0, 1.0);\n}',
        fragmentShader: 'uniform sampler2D uMap;\nvarying vec2 vUv;\nvoid main() {\n  gl_FragColor = texture2D(uMap, vUv);\n}',
        transparent: Boolean(isTransparent),
        depthTest: false,
        depthWrite: false,
        toneMapped: false
      });
      var sc = new THREE.Scene();
      sc.add(new THREE.Mesh(quadGeo, mat));
      var needsData = (typeof HTMLCanvasElement !== 'undefined' && !(srcCanvas instanceof HTMLCanvasElement));
      return { tex: tex, mat: mat, scene: sc, useDataFallback: needsData, texW: srcCanvas.width | 0, texH: srcCanvas.height | 0 };
    }
    var bgLayer = makeOverlayLayer(opts.bgCanvas, false);
    var hudLayer = makeOverlayLayer(opts.uiCanvas, true);
    var bgCtx2d = opts.bgCanvas ? opts.bgCanvas.getContext('2d') : null;
    var hudCtx2d = opts.uiCanvas ? opts.uiCanvas.getContext('2d') : null;

    function syncLayerDataTexture(layer, srcCanvas, srcCtx, isTransparent) {
      if (!layer || !srcCanvas || !srcCtx || typeof srcCtx.getImageData !== 'function') return;
      var w = srcCanvas.width | 0, h = srcCanvas.height | 0;
      if (w <= 0 || h <= 0) return;
      var imgData = srcCtx.getImageData(0, 0, w, h);
      if (!layer.dataTex || layer.dataW !== w || layer.dataH !== h) {
        if (layer.dataTex) { try { layer.dataTex.dispose(); } catch (eD) {} }
        var dt = new THREE.DataTexture(imgData.data, w, h, THREE.RGBAFormat);
        dt.flipY = true;
        dt.minFilter = THREE.LinearFilter;
        dt.magFilter = THREE.LinearFilter;
        dt.generateMipmaps = false;
        dt.colorSpace = NoColorSpace;
        layer.dataTex = dt;
        layer.dataW = w;
        layer.dataH = h;
        layer.mat.uniforms.uMap.value = dt;
      } else {
        layer.dataTex.image.data.set(imgData.data);
      }
      layer.dataTex.needsUpdate = true;
      if (isTransparent !== undefined) layer.mat.transparent = Boolean(isTransparent);
    }

    function renderOverlayQuad(layer, srcCanvas, srcCtx, skipUpload) {
      if (!layer || !quadCam) return;
      if (!skipUpload) {
        if (layer.useDataFallback) {
          syncLayerDataTexture(layer, srcCanvas, srcCtx);
        } else {
          try {
            var cw = srcCanvas ? (srcCanvas.width | 0) : 0;
            var ch = srcCanvas ? (srcCanvas.height | 0) : 0;
            // WebGL2 texStorage2D 是不可变显存：画布尺寸变化时重建 CanvasTexture 以免 texSubImage2D 静默失效
            if (cw > 0 && ch > 0 && (cw !== layer.texW || ch !== layer.texH)) {
              if (layer.tex) { try { layer.tex.dispose(); } catch (eOld) {} }
              var nt = new THREE.CanvasTexture(srcCanvas);
              nt.minFilter = THREE.LinearFilter;
              nt.magFilter = THREE.LinearFilter;
              nt.generateMipmaps = false;
              nt.colorSpace = NoColorSpace;
              layer.tex = nt;
              layer.texW = cw;
              layer.texH = ch;
              layer.mat.uniforms.uMap.value = nt;
              layer.mat.uniformsNeedUpdate = true;
            }
            layer.tex.needsUpdate = true;
          } catch (eTex) {
            layer.useDataFallback = true;
            syncLayerDataTexture(layer, srcCanvas, srcCtx);
          }
        }
      }
      renderer.render(layer.scene, quadCam);
    }

    var scene = new THREE.Scene();
    var camera = new THREE.OrthographicCamera(-6, 6, 6, -6, -48, 96);

    // 动态晨曦柔光布光（C4D / Octane 三色调明暗层次 + 柔和暖影，随视角平滑流转）
    var hemiLight = new THREE.HemisphereLight(0xe8f4ff, 0xc69e94, 1.07);
    scene.add(hemiLight);
    var ambLight = new THREE.AmbientLight(0xfff0df, 0.08);
    scene.add(ambLight);

    var sunLight = new THREE.DirectionalLight(0xffe9c8, 3.25);
    sunLight.castShadow = true;
    var hiShadowRes = isLowEnd ? 1024 : 2048;
    sunLight.shadow.mapSize.width = hiShadowRes;
    sunLight.shadow.mapSize.height = hiShadowRes;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 64;
    sunLight.shadow.camera.left = -11.5;
    sunLight.shadow.camera.right = 11.5;
    sunLight.shadow.camera.top = 11.5;
    sunLight.shadow.camera.bottom = -11.5;
    sunLight.shadow.bias = -0.00035;
    sunLight.shadow.normalBias = 0.022;
    sunLight.shadow.radius = isLowEnd ? 3.5 : 5.2;
    scene.add(sunLight);
    scene.add(sunLight.target);

    if (typeof wx !== 'undefined' && typeof wx.onMemoryWarning === 'function') {
      try {
        wx.onMemoryWarning(function () {
          maxDprCap = 1.25;
          if (sunLight.shadow && sunLight.shadow.mapSize.width > 512) {
            sunLight.shadow.mapSize.width = 512;
            sunLight.shadow.mapSize.height = 512;
            if (sunLight.shadow.map) { try { sunLight.shadow.map.dispose(); } catch (eSm) {} sunLight.shadow.map = null; }
          }
        });
      } catch (eMem) {}
    }

    var warmFill = new THREE.DirectionalLight(0xffd6b0, 0.58);
    scene.add(warmFill);
    var rimLight = new THREE.DirectionalLight(0xb6d4f8, 0.44);
    scene.add(rimLight);

    function syncSunToCameraFrame(c, rightV, upV, towardCamV) {
      if (!c) return;
      // 主键光锁定在屏幕左上方清晨天穹（雕刻出清晰三面明暗与柔和斜向暖影！）
      sunLight.target.position.copy(c);
      sunLight.position.copy(c)
        .addScaledVector(rightV, -10.5)
        .addScaledVector(upV, 14.8)
        .addScaledVector(towardCamV, 9.5);
      sunLight.target.updateMatrixWorld();
      // 右侧冷天光柔和补光（让受光面暖、背光面清透不发灰）
      warmFill.position.copy(c)
        .addScaledVector(rightV, 12.5)
        .addScaledVector(upV, 5.2)
        .addScaledVector(towardCamV, 7.5);
      // 背后高位柔金轮廓光（勾勒穹顶、罗马柱与小巫师的 OC 黏土边缘高光！）
      rimLight.position.copy(c)
        .addScaledVector(rightV, 5.5)
        .addScaledVector(upV, 11.0)
        .addScaledVector(towardCamV, -12.5);
    }

    // -----------------------------------------------------------------------
    // 贴图生成与 4 套风格材质实时刷新
    // -----------------------------------------------------------------------
    function makeCanvas(w, h) {
      var cw = w, ch = h || w;
      if (typeof opts.createOffscreenCanvas === 'function') return opts.createOffscreenCanvas(cw, ch);
      if (typeof wx !== 'undefined' && typeof wx.createCanvas === 'function') {
        var wc = wx.createCanvas();
        wc.width = cw; wc.height = ch;
        return wc;
      }
      var c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      return c;
    }

    function makeTexture(size, drawFn, isLinear) {
      var c = makeCanvas(size, size);
      var ctx = c.getContext('2d');
      if (ctx) drawFn(ctx, size);
      var tex = new THREE.CanvasTexture(c);
      tex.colorSpace = isLinear ? NoColorSpace : SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    }

    function paintSoftNoise(ctx, s, count, lightRgba, darkRgba) {
      for (var i = 0; i < count; i++) {
        var rx = ((i * 73.13) % 1) * s;
        var ry = ((i * 41.77 + 0.3) % 1) * s;
        var rad = 6 + (i % 7) * 2.2;
        ctx.fillStyle = (i % 2 === 0) ? lightRgba : darkRgba;
        ctx.beginPath(); ctx.arc(rx, ry, rad, 0, Math.PI * 2); ctx.fill();
      }
    }

    function paintClayTexture(stops, isWood, isMarble, goldBorder, surfaceKind) {
      return makeTexture(256, function (ctx, s) {
        var g = ctx.createLinearGradient(0, 0, s * 0.45, s);
        g.addColorStop(0, stops[0]);
        if (stops.length >= 3) {
          g.addColorStop(0.55, stops[1]);
          g.addColorStop(1, stops[2]);
        } else {
          g.addColorStop(1, stops[1]);
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);

        // 细腻瓷泥云斑与微矿物颗粒（柔和 OC 软黏土手作肌理）
        paintSoftNoise(ctx, s, 120, 'rgba(255,254,248,0.085)', 'rgba(116,84,64,0.048)');
        for (var sp = 0; sp < 420; sp++) {
          var sx = ((sp * 91.73 + 0.17) % 1) * s;
          var sy = ((sp * 57.31 + 0.41) % 1) * s;
          ctx.fillStyle = (sp % 3 === 0) ? 'rgba(255,255,250,0.12)' : 'rgba(128,96,76,0.065)';
          ctx.fillRect(sx, sy, 1.5, 1.5);
        }

        // 手工雕刻建筑石砌与庭院石板缝（按材质槽位精细区分质感！）
        if (surfaceKind === 'flagstone' && !isWood) {
          // 庭院 2x2 错缝奶油石板地砖（浅暖缝线 + 柔和内倒角亮边）
          ctx.strokeStyle = 'rgba(132, 98, 72, 0.17)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.5); ctx.lineTo(s, s * 0.5);
          ctx.moveTo(s * 0.5, 0); ctx.lineTo(s * 0.5, s * 0.5);
          ctx.moveTo(s * 0.25, s * 0.5); ctx.lineTo(s * 0.25, s);
          ctx.moveTo(s * 0.75, s * 0.5); ctx.lineTo(s * 0.75, s);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 252, 244, 0.28)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.5 + 2); ctx.lineTo(s, s * 0.5 + 2);
          ctx.moveTo(s * 0.5 + 2, 0); ctx.lineTo(s * 0.5 + 2, s * 0.5);
          ctx.stroke();
        } else if ((surfaceKind === 'ashlar' || surfaceKind === 'masonry') && !isWood) {
          // 经典柔和块石砌缝（立面砖石层次 + 顶部微高光棱边）
          var rows = surfaceKind === 'masonry' ? 3 : 2;
          var rowH = s / rows;
          for (var r = 0; r < rows; r++) {
            var yLine = r * rowH;
            if (r > 0) {
              ctx.strokeStyle = surfaceKind === 'masonry' ? 'rgba(66, 118, 98, 0.22)' : 'rgba(136, 102, 74, 0.14)';
              ctx.lineWidth = 2.0;
              ctx.beginPath(); ctx.moveTo(0, yLine); ctx.lineTo(s, yLine); ctx.stroke();
              ctx.strokeStyle = 'rgba(255, 255, 250, 0.24)';
              ctx.lineWidth = 1.2;
              ctx.beginPath(); ctx.moveTo(0, yLine + 2); ctx.lineTo(s, yLine + 2); ctx.stroke();
            }
            var jx = (r % 2 === 0) ? s * 0.5 : s * 0.28;
            ctx.strokeStyle = surfaceKind === 'masonry' ? 'rgba(66, 118, 98, 0.18)' : 'rgba(136, 102, 74, 0.12)';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(jx, yLine); ctx.lineTo(jx, yLine + rowH); ctx.stroke();
          }
        }

        if (isWood) {
          ctx.strokeStyle = 'rgba(128, 82, 46, 0.16)';
          ctx.lineWidth = 2;
          for (var wy = 14; wy < s; wy += 18) {
            ctx.beginPath();
            ctx.moveTo(0, wy);
            ctx.bezierCurveTo(s * 0.35, wy + 5, s * 0.65, wy - 5, s, wy + 2);
            ctx.stroke();
          }
        }
        if (isMarble) {
          ctx.lineCap = 'round';
          for (var mi = 0; mi < 6; mi++) {
            var y0 = (mi / 6) * s + 16;
            ctx.beginPath();
            ctx.moveTo(-12, y0);
            ctx.bezierCurveTo(s * 0.3, y0 + 24 * ((mi % 2) ? 1 : -1), s * 0.7, y0 - 20 * ((mi % 2) ? 1 : -1), s + 12, y0 + 8);
            ctx.strokeStyle = mi % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(62,126,108,0.12)';
            ctx.lineWidth = mi % 2 === 0 ? 5 : 2.5;
            ctx.stroke();
          }
        }

        // 模拟 C4D 烘焙曲率边缘柔光 + 接缝微暖环境遮蔽（让每块积木接缝立现立体厚度！）
        var edgeAo = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.28, s * 0.5, s * 0.5, s * 0.74);
        edgeAo.addColorStop(0, 'rgba(255, 252, 245, 0.05)');
        edgeAo.addColorStop(0.75, 'rgba(120, 86, 62, 0.0)');
        edgeAo.addColorStop(1, 'rgba(112, 78, 56, 0.14)');
        ctx.fillStyle = edgeAo;
        ctx.fillRect(0, 0, s, s);

        // 柔和边缘微高光线（倒角边缘受光感）
        ctx.strokeStyle = 'rgba(255, 253, 248, 0.22)';
        ctx.lineWidth = 3;
        ctx.strokeRect(4, 4, s - 8, s - 8);

        if (goldBorder) {
          ctx.strokeStyle = 'rgba(226, 184, 82, 0.68)';
          ctx.lineWidth = 5;
          ctx.strokeRect(12, 12, s - 24, s - 24);
        }
      });
    }

    var texBump = makeTexture(256, function (ctx, s) {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      paintSoftNoise(ctx, s, 180, 'rgba(205,205,205,0.09)', 'rgba(62,62,62,0.09)');
      for (var bi = 0; bi < 650; bi++) {
        var bx = ((bi * 67.19 + 0.11) % 1) * s;
        var by = ((bi * 39.47 + 0.29) % 1) * s;
        ctx.fillStyle = (bi % 2 === 0) ? 'rgba(224,224,224,0.14)' : 'rgba(54,54,54,0.14)';
        ctx.fillRect(bx, by, 2, 2);
      }
    }, true);

    // 轻量零包体 OC 软黏土瓷釉 / 缎面鎏金 Shader 增强器（在 ACES 色调映射前的线性 HDR 空间注入！）
    function enhanceOCMaterial(mat, mode) {
      mat.onBeforeCompile = function (shader) {
        if (mode === 'metal') {
          // 缎面鎏金 / 拉丝黄铜：解析晨曦摄影棚三段式柔光箱环境反射（无需重型 PMREM！）
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            'vec3 ocV = normalize( vViewPosition );\n' +
            'vec3 ocR = reflect( -ocV, normal );\n' +
            'float ocNdv = clamp( dot( normal, ocV ), 0.0, 1.0 );\n' +
            'float ocFres = mix( 0.30, 0.92, pow( 1.0 - ocNdv, 2.8 ) );\n' +
            'float ocSkyT = clamp( ocR.y * 0.5 + 0.5, 0.0, 1.0 );\n' +
            'vec3 ocEnv = mix( vec3( 0.42, 0.28, 0.18 ), vec3( 0.92, 0.95, 1.04 ), ocSkyT );\n' +
            'ocEnv += vec3( 1.15, 0.96, 0.72 ) * pow( 1.0 - abs( ocR.y ), 4.0 ) * 0.45;\n' +
            'float ocBox = smoothstep( 0.58, 0.95, dot( ocR, normalize( vec3( -0.45, 0.72, 0.52 ) ) ) );\n' +
            'ocEnv += vec3( 1.35, 1.22, 0.98 ) * ocBox * 0.75;\n' +
            'outgoingLight += diffuseColor.rgb * ocEnv * ocFres * 0.62;\n' +
            '#include <opaque_fragment>'
          );
        } else {
          // OC 软黏土瓷釉：柔和丝绒菲涅尔边光 + 暖杏阴影漫反射回弹（消除生硬塑料与发灰暗部！）
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            'vec3 ocV = normalize( vViewPosition );\n' +
            'float ocNdv = clamp( dot( normal, ocV ), 0.0, 1.0 );\n' +
            'float ocRim = pow( 1.0 - ocNdv, 2.5 );\n' +
            'float ocUp = clamp( normal.y * 0.5 + 0.5, 0.0, 1.0 );\n' +
            'outgoingLight += diffuseColor.rgb * vec3( 1.08, 0.97, 0.88 ) * ocRim * 0.22;\n' +
            'outgoingLight += diffuseColor.rgb * mix( vec3( 0.095, 0.052, 0.036 ), vec3( 0.018, 0.028, 0.042 ), ocUp );\n' +
            '#include <opaque_fragment>'
          );
        }
      };
      mat.customProgramCacheKey = function () { return 'pv4_oc_' + mode; };
      return mat;
    }

    var texRune = makeTexture(256, function (ctx, s) {
      var cx = s / 2, cy = s / 2;
      var rg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 116);
      rg.addColorStop(0, 'rgba(255, 234, 148, 0.45)');
      rg.addColorStop(0.75, 'rgba(255, 206, 94, 0.16)');
      rg.addColorStop(1, 'rgba(255, 206, 94, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#e8b642';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy, 98, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, 76, 0, Math.PI * 2); ctx.stroke();
      for (var t = 0; t < 2; t++) {
        ctx.beginPath();
        for (var k = 0; k < 3; k++) {
          var a = (t * Math.PI / 3) + (k * Math.PI * 2 / 3) - Math.PI / 2;
          var px = cx + Math.cos(a) * 74, py = cy + Math.sin(a) * 74;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.stroke();
      }
    });

    var texStarGlow = makeTexture(128, function (ctx, s) {
      var rg = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
      rg.addColorStop(0, 'rgba(255, 248, 204, 0.94)');
      rg.addColorStop(0.45, 'rgba(255, 214, 108, 0.42)');
      rg.addColorStop(1, 'rgba(255, 200, 70, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, s, s);
    });

    function makePortalSwirlTex(pStyle) {
      return makeTexture(256, function (ctx, s) {
        var cx = s * 0.5, cy = s * 0.52;
        var rg = ctx.createRadialGradient(cx, cy, 8, cx, cy, s * 0.52);
        rg.addColorStop(0.0, pStyle.inner);
        rg.addColorStop(0.55, pStyle.mid);
        rg.addColorStop(1.0, pStyle.rim);
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
        ctx.lineCap = 'round';
        ctx.lineWidth = 6;
        for (var a0 = 0; a0 < 3; a0++) {
          ctx.beginPath();
          for (var k = 0; k <= 20; k++) {
            var u = k / 20;
            var ang = (a0 * Math.PI * 2 / 3) + u * 3.6;
            var rad = 10 + u * 84;
            var sx = cx + Math.cos(ang) * rad * 0.80;
            var sy = cy + Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
      });
    }

    // 公用材质槽（OC 软黏土瓷釉 + 缎面鎏金反射，切换风格时直接更新属性，零重新建模！）
    var MAT = {
      cream:     enhanceOCMaterial(new THREE.MeshStandardMaterial({ bumpMap: texBump, bumpScale: 0.020, roughness: 0.78, metalness: 0.02 }), 'clay'),
      creamTop:  enhanceOCMaterial(new THREE.MeshStandardMaterial({ bumpMap: texBump, bumpScale: 0.015, roughness: 0.72, metalness: 0.02 }), 'clay'),
      sage:      enhanceOCMaterial(new THREE.MeshStandardMaterial({ bumpMap: texBump, bumpScale: 0.016, roughness: 0.52, metalness: 0.04 }), 'clay'),
      sageTop:   enhanceOCMaterial(new THREE.MeshStandardMaterial({ bumpMap: texBump, bumpScale: 0.012, roughness: 0.44, metalness: 0.05 }), 'clay'),
      terra:     enhanceOCMaterial(new THREE.MeshStandardMaterial({ bumpMap: texBump, bumpScale: 0.018, roughness: 0.58, metalness: 0.03 }), 'clay'),
      terraTop:  enhanceOCMaterial(new THREE.MeshStandardMaterial({ bumpMap: texBump, bumpScale: 0.014, roughness: 0.50, metalness: 0.03 }), 'clay'),
      slate:     enhanceOCMaterial(new THREE.MeshStandardMaterial({ bumpMap: texBump, bumpScale: 0.018, roughness: 0.76, metalness: 0.03 }), 'clay'),
      gold:      enhanceOCMaterial(new THREE.MeshStandardMaterial({ roughness: 0.24, metalness: 0.68, emissiveIntensity: 0.26 }), 'metal'),
      goldDone:  enhanceOCMaterial(new THREE.MeshStandardMaterial({ color: srgbCol(0x74eab8), emissive: srgbCol(0x2eb682), emissiveIntensity: 0.42, roughness: 0.26, metalness: 0.48 }), 'metal'),
      brass:     enhanceOCMaterial(new THREE.MeshStandardMaterial({ roughness: 0.30, metalness: 0.64 }), 'metal'),
      dot:       enhanceOCMaterial(new THREE.MeshStandardMaterial({ color: srgbCol(0xfffaf0), roughness: 0.32, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'clay'),
      winGlow:   new THREE.MeshStandardMaterial({ roughness: 0.22, emissiveIntensity: 1.35 }),
      winRecess: new THREE.MeshStandardMaterial({ color: srgbCol(0x6e5c70), roughness: 0.95 }),
      bush:      enhanceOCMaterial(new THREE.MeshStandardMaterial({ color: srgbCol(0x72b67c), bumpMap: texBump, bumpScale: 0.022, roughness: 0.80 }), 'clay'),
      pot:       enhanceOCMaterial(new THREE.MeshStandardMaterial({ color: srgbCol(0xd47d5d), bumpMap: texBump, bumpScale: 0.018, roughness: 0.72 }), 'clay'),
      goldRing:  new THREE.MeshBasicMaterial({ color: 0xffefaa, transparent: true, opacity: 0.88 }),
      portalOff: new THREE.MeshStandardMaterial({ color: srgbCol(0x888496), roughness: 0.88, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    };

    var portalMats = {};
    ['p1', 'p2', 'p3', 'p4'].forEach(function (pid) {
      var ps = PORTAL_STYLES[pid];
      portalMats[pid] = {
        core: new THREE.MeshBasicMaterial({ map: makePortalSwirlTex(ps), color: 0xffffff, transparent: true, opacity: 0.94, side: THREE.DoubleSide, toneMapped: false }),
        frame: enhanceOCMaterial(new THREE.MeshStandardMaterial({ color: srgbCol(ps.frameTint), bumpMap: texBump, bumpScale: 0.015, roughness: 0.56, metalness: 0.04 }), 'clay'),
        crest: enhanceOCMaterial(new THREE.MeshStandardMaterial({ color: srgbCol(ps.color), emissive: srgbCol(ps.color), emissiveIntensity: 0.55, roughness: 0.26, metalness: 0.55 }), 'metal')
      };
      portalMats[pid].core._v3Shared = true;
      portalMats[pid].frame._v3Shared = true;
      portalMats[pid].crest._v3Shared = true;
    });
    for (var mkShared in MAT) {
      if (MAT[mkShared]) MAT[mkShared]._v3Shared = true;
    }

    var currentStyleId = 'dawn';
    var styleHemiSky = new THREE.Color(0xfff5e6);
    var styleHemiGnd = new THREE.Color(0xbda0b4);
    function applyStyle(styleId) {
      var st = STYLE_PRESETS[styleId] || STYLE_PRESETS.dawn;
      currentStyleId = st.id;
      var p = st.palette;
      styleHemiSky.copy(srgbCol(st.hemiSky));
      styleHemiGnd.copy(srgbCol(st.hemiGnd));
      hemiLight.color.copy(styleHemiSky);
      hemiLight.groundColor.copy(styleHemiGnd);
      hemiLight.intensity = st.hemiInt * 2.55;
      sunLight.color.copy(srgbCol(st.sunCol));
      sunLight.intensity = st.sunInt * 2.45;
      warmFill.color.copy(srgbCol(st.fillCol));
      warmFill.intensity = st.fillInt * 2.40;
      rimLight.color.copy(srgbCol(st.rimCol));
      rimLight.intensity = st.rimInt * 2.40;
      renderer.toneMappingExposure = st.exposure;

      var swapTex = function (mat, nextTex) {
        if (mat.map) mat.map.dispose();
        mat.map = nextTex;
        mat.color.setHex(0xffffff);
        mat.needsUpdate = true;
      };
      swapTex(MAT.cream, paintClayTexture(p.cream, p.woodGrain, false, p.goldTrim, 'ashlar'));
      swapTex(MAT.creamTop, paintClayTexture(p.creamTop, p.woodGrain, false, p.goldTrim, 'flagstone'));
      swapTex(MAT.sage, paintClayTexture(p.sage, false, !p.woodGrain, p.goldTrim, 'masonry'));
      swapTex(MAT.sageTop, paintClayTexture(p.sageTop, false, !p.woodGrain, p.goldTrim, 'celadon'));
      swapTex(MAT.terra, paintClayTexture(p.terra, false, false, false, 'ashlar'));
      swapTex(MAT.terraTop, paintClayTexture(p.terraTop, false, false, false, 'flagstone'));
      swapTex(MAT.slate, paintClayTexture(p.slate, p.woodGrain, false, false, 'ashlar'));

      MAT.sage.emissive.copy(srgbCol(p.mobiusGlow || 0x000000));
      MAT.sage.emissiveIntensity = p.mobiusGlow ? 0.25 : 0;
      MAT.sageTop.emissive.copy(srgbCol(p.mobiusGlow || 0x000000));
      MAT.sageTop.emissiveIntensity = p.mobiusGlow ? 0.22 : 0;

      MAT.gold.color.copy(srgbCol(p.gold));
      MAT.gold.emissive.copy(srgbCol(p.gold));
      MAT.brass.color.copy(srgbCol(p.brass));
      MAT.winGlow.color.copy(srgbCol(p.winGlow));
      MAT.winGlow.emissive.copy(srgbCol(p.winEmissive));
      return st;
    }
    applyStyle('dawn');

    // -----------------------------------------------------------------------
    // 通用低面数柔圆微倒角几何缓存池（严格包络零穿模）
    // -----------------------------------------------------------------------
    var geoCache = {};
    function getBeveledBox(w, h, d, chamferCut) {
      var key = [Math.round(w * 1000), Math.round(h * 1000), Math.round(d * 1000), Math.round((chamferCut || 0) * 1000)].join('_');
      if (geoCache[key]) return geoCache[key];
      var minDim = Math.min(w, h, d);
      if (minDim < 0.04) {
        geoCache[key] = new THREE.BoxGeometry(w, h, d);
        return geoCache[key];
      }
      var r = Math.min(0.046, minDim * 0.20);
      var iw = Math.max(0.01, w - r * 2);
      var ih = Math.max(0.01, h - r * 2);
      var id = Math.max(0.01, d - r * 2);
      var hw = iw * 0.5, hh = ih * 0.5;
      var sh = new THREE.Shape();
      if (chamferCut && chamferCut > 0.01) {
        // 八角切角轮廓（用于 90° 旋转桥臂，彻底杜绝旋转时拐角插墙！）
        var c = Math.min(chamferCut, hw * 0.48, hh * 0.48);
        sh.moveTo(-hw + c, -hh);
        sh.lineTo(hw - c, -hh);
        sh.lineTo(hw, -hh + c);
        sh.lineTo(hw, hh - c);
        sh.lineTo(hw - c, hh);
        sh.lineTo(-hw + c, hh);
        sh.lineTo(-hw, hh - c);
        sh.lineTo(-hw, -hh + c);
        sh.closePath();
      } else {
        sh.moveTo(-hw, -hh);
        sh.lineTo(hw, -hh);
        sh.lineTo(hw, hh);
        sh.lineTo(-hw, hh);
        sh.closePath();
      }
      var geo = new THREE.ExtrudeGeometry(sh, {
        depth: id, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 2
      });
      geo.center();
      geo.computeVertexNormals();
      // 盒式 UV 映射，保证各面纹理清晰无拉伸
      var pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv;
      for (var i = 0; i < pos.count; i++) {
        var px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
        var nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i));
        var u, v;
        if (ny >= nx && ny >= nz) { u = px / w + 0.5; v = pz / d + 0.5; }
        else if (nx >= ny && nx >= nz) { u = pz / d + 0.5; v = py / h + 0.5; }
        else { u = px / w + 0.5; v = py / h + 0.5; }
        uv.setXY(i, Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)));
      }
      uv.needsUpdate = true;
      geo._v3Shared = true;
      geoCache[key] = geo;
      return geo;
    }

    function addBox(parent, w, h, d, x, y, z, mat, chamfer) {
      var m = new THREE.Mesh(getBeveledBox(w, h, d, chamfer), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    }

    function getColorMats(colorName) {
      if (colorName === 'sage') return { side: MAT.sage, top: MAT.sageTop };
      if (colorName === 'terra') return { side: MAT.terra, top: MAT.terraTop };
      if (colorName === 'slate') return { side: MAT.slate, top: MAT.creamTop };
      return { side: MAT.cream, top: MAT.creamTop };
    }

    // 模块 02：严格 0.994 单跨镂空拱廊块
    function buildArchPillar(matSide, matTop) {
      var g = new THREE.Group();
      var s = ENVELOPE.STATIC;
      // 顶部实体盖板（顶面严格平齐 +0.500）
      addBox(g, s, 0.22, s, 0, 0.39, 0, matTop);
      // 四根四角柔圆立柱（宽 0.24，内部形成四向真镂空拱洞）
      var off = s * 0.5 - 0.13;
      [[-off, -off], [off, -off], [-off, off], [off, off]].forEach(function (p) {
        addBox(g, 0.24, 0.78, 0.24, p[0], -0.10, p[1], matSide);
      });
      // 四侧小拱额连接梁
      addBox(g, s - 0.16, 0.16, 0.20, 0, 0.22,  off, matSide);
      addBox(g, s - 0.16, 0.16, 0.20, 0, 0.22, -off, matSide);
      addBox(g, 0.20, 0.16, s - 0.16,  off, 0.22, 0, matSide);
      addBox(g, 0.20, 0.16, s - 0.16, -off, 0.22, 0, matSide);
      return g;
    }

    // 模块 03：严格 0.994 内凹暖光窗块（窗户凹进墙面内部，绝不外凸穿模）
    function buildWindowBlock(matSide, matTop) {
      var g = new THREE.Group();
      var s = ENVELOPE.STATIC;
      addBox(g, s, 0.90, s, 0, -0.05, 0, matSide);
      addBox(g, s, 0.10, s, 0, 0.45, 0, matTop);
      // 两面嵌入式圆拱暖光窗（薄片紧贴表面并开启 polygonOffset 零闪面）
      var wSh = new THREE.Shape();
      wSh.moveTo(-0.14, 0); wSh.lineTo(-0.14, 0.22);
      wSh.absarc(0, 0.22, 0.14, Math.PI, 0, true);
      wSh.lineTo(0.14, 0); wSh.closePath();
      var wGeo = new THREE.ShapeGeometry(wSh, 12);
      var wMat = MAT.winGlow.clone();
      wMat.polygonOffset = true; wMat.polygonOffsetFactor = -2;
      [[0, -0.14, s * 0.5 + 0.002, 0], [-s * 0.5 - 0.002, -0.14, 0, -Math.PI / 2], [0, -0.14, -s * 0.5 - 0.002, Math.PI]].forEach(function (wp) {
        var wm = new THREE.Mesh(wGeo, wMat);
        wm.position.set(wp[0], wp[1], wp[2]);
        wm.rotation.y = wp[3];
        g.add(wm);
      });
      return g;
    }

    // 模块 04：严格 0.994 五级微倒角石阶（局部 +Z 为爬升方向，精确匹配 sampleWalkSurfaceY！）
    function buildStairBlock(matSide, matTop, dir) {
      var g = new THREE.Group();
      var s = ENVELOPE.STATIC;
      var steps = 5;
      var stepH = 1.0 / steps;
      var stepD = s / steps;
      for (var i = 0; i < steps; i++) {
        var hCur = stepH * (i + 1);
        var zPos = -s * 0.5 + stepD * (i + 0.5);
        addBox(g, s, hCur - 0.03, stepD + 0.004, 0, -0.50 + (hCur - 0.03) * 0.5, zPos, matSide);
        addBox(g, s, 0.04, stepD + 0.006, 0, -0.50 + hCur - 0.02, zPos, matTop);
      }
      if (dir === 'x+') g.rotation.y = Math.PI / 2;
      else if (dir === 'x-') g.rotation.y = -Math.PI / 2;
      else if (dir === 'z-') g.rotation.y = Math.PI;
      return g;
    }

    // 模块 08：高净空四柱星冠亭（底座 0.96，拱高净空 1.28，小巫师步入绝不顶帽穿模）
    function buildGoalPavilion() {
      var g = new THREE.Group();
      var s = ENVELOPE.GOAL_W;
      addBox(g, s, 0.90, s, 0, -0.05, 0, MAT.cream);
      addBox(g, s, 0.10, s, 0, 0.45, 0, MAT.creamTop);
      // 四角纤细小柱（高 1.28，确保中心拱洞宽敞通透）
      var off = 0.36;
      [[-off, -off], [off, -off], [-off, off], [off, off]].forEach(function (p) {
        var col = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, ENVELOPE.GOAL_CLEAR_H, 12), MAT.cream);
        col.position.set(p[0], 0.50 + ENVELOPE.GOAL_CLEAR_H * 0.5, p[1]);
        col.castShadow = true; col.receiveShadow = true; g.add(col);
        var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.080, 0.08, 12), MAT.sageTop);
        cap.position.set(p[0], 0.50 + ENVELOPE.GOAL_CLEAR_H - 0.04, p[1]);
        g.add(cap);
      });
      var roofY = 0.50 + ENVELOPE.GOAL_CLEAR_H;
      addBox(g, 0.92, 0.12, 0.92, 0, roofY + 0.06, 0, MAT.creamTop);
      // 柔和薄荷玉小穹顶
      var dome = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), MAT.sageTop);
      dome.position.y = roofY + 0.10; dome.castShadow = true; g.add(dome);
      // 悬浮旋转五角星 + 细金光环
      var starRig = new THREE.Group();
      var starBaseY = roofY + 0.84;
      starRig.position.y = starBaseY;
      g.add(starRig);
      var stSh = new THREE.Shape();
      for (var k = 0; k < 10; k++) {
        var sr = k % 2 === 0 ? 0.30 : 0.135;
        var sa = (k * Math.PI) / 5 + Math.PI / 2;
        if (k === 0) stSh.moveTo(Math.cos(sa) * sr, Math.sin(sa) * sr);
        else stSh.lineTo(Math.cos(sa) * sr, Math.sin(sa) * sr);
      }
      stSh.closePath();
      var stGeo = new THREE.ExtrudeGeometry(stSh, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 });
      stGeo.center();
      var starMesh = new THREE.Mesh(stGeo, MAT.gold);
      starRig.add(starMesh);
      var halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.028, 10, 28), MAT.goldRing);
      starRig.add(halo);
      if (texStarGlow) {
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texStarGlow, transparent: true, opacity: 0.72, depthWrite: false }));
        sp.scale.set(1.6, 1.6, 1); starRig.add(sp);
      }
      g.userData.starRig = starRig;
      g.userData.starBaseY = starBaseY;
      g.userData.starMesh = starMesh;
      g.userData.halo = halo;
      return g;
    }

    // 模块 09：严格 0.92 珊瑚三点滑块（支持全 6 面法线自动贴合，零陷脚、零擦墙！）
    function buildSliderBlock(slAxis, walkFace) {
      var g = new THREE.Group();
      var wf = walkFace || 'top';
      var faceGrp = new THREE.Group();
      if (wf === 'bottom') faceGrp.rotation.x = Math.PI;
      else if (wf === 'right') faceGrp.rotation.z = -Math.PI / 2;
      else if (wf === 'left') faceGrp.rotation.z = Math.PI / 2;
      else if (wf === 'front') faceGrp.rotation.x = Math.PI / 2;
      else if (wf === 'back') faceGrp.rotation.x = -Math.PI / 2;
      g.add(faceGrp);
      var s = ENVELOPE.SLIDER;
      addBox(faceGrp, s, 0.88, s, 0, -0.06, 0, MAT.terra);
      addBox(faceGrp, s, 0.12, s, 0, 0.44, 0, MAT.terraTop);
      var isZ = slAxis === 'z';
      [-0.22, 0, 0.22].forEach(function (off) {
        var dot = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.012, 12), MAT.dot);
        dot.position.set(isZ ? 0 : off, 0.502, isZ ? off : 0);
        faceGrp.add(dot);
      });
      var strip = new THREE.Mesh(new THREE.BoxGeometry(s * 0.56, 0.05, 0.02), MAT.brass);
      strip.position.set(0, 0.18, s * 0.5 + 0.004); faceGrp.add(strip);
      var strip2 = strip.clone(); strip2.position.set(0, 0.18, -s * 0.5 - 0.004); faceGrp.add(strip2);
      var strip3 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, s * 0.56), MAT.brass);
      strip3.position.set(s * 0.5 + 0.004, 0.18, 0); faceGrp.add(strip3);
      var strip4 = strip3.clone(); strip4.position.set(-s * 0.5 - 0.004, 0.18, 0); faceGrp.add(strip4);
      return g;
    }

    // 模块 10：严格 0.90 八角切角转桥 / 折纸铰链翻板（支持折纸斜折纹 + 铜柱铰链 + 垂直墙平嵌转轮零穿脚！）
    function buildPivotBlock(isHub, pvAxis, mobiusDual, isOrigami, walkFace) {
      var isInverted = walkFace === 'bottom';
      var isSideWall = walkFace === 'right' || walkFace === 'left' || walkFace === 'front' || walkFace === 'back';
      var g = new THREE.Group();
      var s = ENVELOPE.PIVOT_ARM;
      var ch = ENVELOPE.PIVOT_CHAMFER;
      if (isOrigami) {
        // 纪念碑谷 2 风格折纸展开板：薄脆折纸板身 + 对角鎏金折痕 + 枢纽黄铜铰链滚轴
        var leaf = new THREE.Mesh(getBeveledBox(s, 0.42, s, 0.08), MAT.sage);
        leaf.position.y = 0.28; leaf.castShadow = true; leaf.receiveShadow = true; g.add(leaf);
        addBox(g, s * 0.86, 0.05, s * 0.86, 0, 0.485, 0, MAT.creamTop);
        // 对角折纸折痕压线
        var diag1 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.04, 0.014, 0.04), MAT.gold);
        diag1.position.set(0, 0.512, 0); diag1.rotation.y = Math.PI / 4; g.add(diag1);
        var diag2 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.04, 0.014, 0.04), MAT.gold);
        diag2.position.set(0, 0.512, 0); diag2.rotation.y = -Math.PI / 4; g.add(diag2);
        // 背侧薄荷玉加强折肋
        addBox(g, s * 0.78, 0.14, s * 0.78, 0, 0.02, 0, MAT.sageTop);
        if (isHub) {
          // 醒目黄铜铰链轴 + 两侧圆形端帽（一眼识别折纸铰链翻折轴！）
          var hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.12, 16), MAT.brass);
          if (pvAxis === 'z') hinge.rotation.x = Math.PI / 2;
          else hinge.rotation.z = Math.PI / 2;
          hinge.position.y = 0.12;
          hinge.castShadow = true;
          g.add(hinge);
          [-0.58, 0.58].forEach(function (off) {
            var cap = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), MAT.gold);
            cap.position.set(pvAxis === 'x' ? off : 0, 0.12, pvAxis === 'z' ? off : 0);
            g.add(cap);
          });
        }
        return g;
      }
      // 八角切角甲板（绕轴旋转 90° 时外角扫掠严格收敛，绝不刮擦邻墙！）
      if (pvAxis === 'z' || pvAxis === 'x') {
        // 立式莫比乌斯翻转梁：正反双面铺薄荷玉与奶油米双色走道，带细鎏金腰线！
        var beam = new THREE.Mesh(getBeveledBox(s, s, s, ch), MAT.sage);
        beam.castShadow = true; beam.receiveShadow = true;
        g.add(beam);
        // 顶/底双面平嵌奶油走道条（mobiusDual 时 180° 翻转两面皆可走！）
        var padTop = addBox(g, s * 0.72, 0.04, s * 0.72, 0, s * 0.5 - 0.015, 0, MAT.creamTop);
        if (mobiusDual) {
          addBox(g, s * 0.72, 0.04, s * 0.72, 0, -s * 0.5 + 0.015, 0, MAT.creamTop);
        }
        // 环绕细鎏金莫比乌斯中线
        var band = new THREE.Mesh(new THREE.BoxGeometry(s + 0.006, 0.045, s + 0.006), MAT.brass);
        g.add(band);
        // 枢轴中心装配精致黄铜转轮（若该面为垂直墙行走面，则行走侧改用平嵌细金环零穿脚，背面保留立体四针手轮！）
        if (isHub) {
          var wheelGrp = new THREE.Group();
          var wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.036, 10, 24), MAT.brass);
          wheelGrp.add(wheelRim);
          for (var spk = 0; spk < 4; spk++) {
            var spMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.58, 8), MAT.gold);
            spMesh.rotation.z = (spk * Math.PI) / 4;
            wheelGrp.add(spMesh);
          }
          var hubBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14), MAT.gold);
          hubBoss.rotation.x = Math.PI / 2;
          wheelGrp.add(hubBoss);
          if (pvAxis === 'z') {
            var wFront = wheelGrp; wFront.position.z = s * 0.5 + 0.02; g.add(wFront);
            var wBack = wheelGrp.clone(); wBack.position.z = -s * 0.5 - 0.02; g.add(wBack);
          } else if (isSideWall) {
            // 垂直墙行走面（+X / -X）：行走侧平嵌细金环（厚度仅 0.014，绝不顶脚穿模！），内侧装黄铜手轮
            var flushRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 8, 24), MAT.gold);
            flushRing.rotation.y = Math.PI / 2;
            flushRing.position.x = (walkFace === 'left' ? -1 : 1) * (s * 0.5 + 0.005);
            g.add(flushRing);
            wheelGrp.rotation.y = Math.PI / 2;
            wheelGrp.position.x = (walkFace === 'left' ? 1 : -1) * (s * 0.5 + 0.025);
            g.add(wheelGrp);
          } else {
            wheelGrp.rotation.y = Math.PI / 2;
            var wR = wheelGrp; wR.position.x = s * 0.5 + 0.025; g.add(wR);
            var wL = wheelGrp.clone(); wL.position.x = -s * 0.5 - 0.025; g.add(wL);
          }
        }
      } else {
        // 水平 Y 轴转桥：八角切角甲板 + 顶面/倒影底面平嵌金轮
        var arm = new THREE.Mesh(getBeveledBox(s, 0.90, s, ch), isInverted ? MAT.sage : MAT.cream);
        arm.position.y = isInverted ? 0.05 : -0.05; arm.castShadow = true; arm.receiveShadow = true; g.add(arm);
        var topCap = new THREE.Mesh(getBeveledBox(s, 0.10, s, ch), MAT.sageTop);
        topCap.position.y = isInverted ? -0.45 : 0.45; topCap.castShadow = true; topCap.receiveShadow = true; g.add(topCap);
        if (isHub) {
          var ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 22), MAT.brass);
          ring.rotation.x = Math.PI / 2; ring.position.y = isInverted ? -0.502 : 0.502; g.add(ring);
        }
      }
      return g;
    }

    // 模块 11：4 组颜色+徽章区分的后缘发光传送拱门（中前部全留空，小巫师绝不穿拱柱！）
    function buildPortalBlock(b) {
      var g = new THREE.Group();
      var s = ENVELOPE.STATIC;
      var mats = getColorMats(b.color);
      addBox(g, s, 0.90, s, 0, -0.05, 0, mats.side);
      addBox(g, s, 0.10, s, 0, 0.45, 0, mats.top);

      var pid = b.portalId || 'p1';
      var pStyle = getPortalStyle(pid);
      var pMat = portalMats[pid] || portalMats.p1;

      var wfP = b.walkFace || 'top';
      var faceMount = new THREE.Group();
      if (wfP === 'bottom') faceMount.rotation.x = Math.PI;
      else if (wfP === 'right') faceMount.rotation.z = -Math.PI / 2;
      else if (wfP === 'left') faceMount.rotation.z = Math.PI / 2;
      else if (wfP === 'front') faceMount.rotation.x = Math.PI / 2;
      else if (wfP === 'back') faceMount.rotation.x = -Math.PI / 2;
      g.add(faceMount);

      var archGrp = new THREE.Group();
      // 统一靠后缘摆放（z = -0.34），自动随 walkFace 贴合顶面/倒影底面/垂直侧壁！
      archGrp.position.set(0, 0.50, wfP === 'top' || wfP === 'bottom' ? ENVELOPE.PORTAL_Z : 0);
      faceMount.add(archGrp);

      // 纤细光滑拱门框架（宽 0.88，厚仅 0.14）
      var fSh = new THREE.Shape();
      fSh.moveTo(-0.42, 0); fSh.lineTo(-0.42, 0.62);
      fSh.absarc(0, 0.62, 0.42, Math.PI, 0, true);
      fSh.lineTo(0.42, 0); fSh.lineTo(0.30, 0);
      fSh.lineTo(0.30, 0.60);
      fSh.absarc(0, 0.60, 0.30, 0, Math.PI, false);
      fSh.lineTo(-0.30, 0); fSh.closePath();
      var fGeo = new THREE.ExtrudeGeometry(fSh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.014, bevelSegments: 2, curveSegments: 16 });
      fGeo.translate(0, 0, -0.06);
      var fMesh = new THREE.Mesh(fGeo, pMat.frame);
      fMesh.castShadow = true; fMesh.receiveShadow = true;
      archGrp.add(fMesh);

      // 旋涡光幕核心
      var cSh = new THREE.Shape();
      cSh.moveTo(-0.30, 0.01); cSh.lineTo(-0.30, 0.60);
      cSh.absarc(0, 0.60, 0.30, Math.PI, 0, true);
      cSh.lineTo(0.30, 0.01); cSh.closePath();
      var cGeo = new THREE.ShapeGeometry(cSh, 16);
      var cPos = cGeo.attributes.position, cUv = cGeo.attributes.uv;
      for (var i = 0; i < cPos.count; i++) cUv.setXY(i, (cPos.getX(i) + 0.30) / 0.60, cPos.getY(i) / 0.90);
      cUv.needsUpdate = true;
      var coreMesh = new THREE.Mesh(cGeo, pMat.core);
      archGrp.add(coreMesh);

      // 拱顶几何徽章（圆月 / 菱星 / 三角日 / 双环，一眼识别配对组！）
      var crest;
      if (pStyle.crest === 'diamond') {
        crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), pMat.crest);
      } else if (pStyle.crest === 'sun') {
        crest = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.20, 3), pMat.crest);
      } else if (pStyle.crest === 'ring') {
        crest = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.028, 8, 18), pMat.crest);
      } else {
        crest = new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 12), pMat.crest);
      }
      crest.position.set(0, 1.14, 0);
      archGrp.add(crest);

      var glowSp = null;
      if (texStarGlow) {
        glowSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texStarGlow, color: pStyle.color, transparent: true, opacity: 0.62, depthWrite: false }));
        glowSp.scale.set(1.5, 1.5, 1);
        glowSp.position.set(0, 0.56, 0);
        archGrp.add(glowSp);
      }

      g.userData.portalCore = coreMesh;
      g.userData.portalActiveMat = pMat.core;
      g.userData.portalCrest = crest;
      g.userData.portalGlow = glowSp;
      return g;
    }

    // 模块 15：埃舍尔双面倒置阶梯块（严格 0.994 立方体内：顶面奶油升阶 + 侧底薄荷玉倒置阶梯浮雕）
    function buildEscherDualStair(matSide, matTop, dir) {
      var g = buildStairBlock(matSide, matTop, dir);
      // 侧面与底缘嵌入反向薄荷玉倒挂阶梯浮雕（严格收敛在 0.994 内，零穿模！）
      var s = ENVELOPE.STATIC;
      for (var i = 0; i < 4; i++) {
        var invH = (i + 1) * 0.14;
        var zPos = s * 0.42 - i * 0.21;
        addBox(g, 0.08, invH, 0.19, s * 0.455, -0.50 + invH * 0.5, zPos, MAT.sage);
        addBox(g, 0.08, invH, 0.19, -s * 0.455, -0.50 + invH * 0.5, zPos, MAT.sage);
      }
      return g;
    }

    // 模块 17：反重力倒置尖锥浮墩（置于悬空孤岛底面，优雅融入云海）
    function buildInvertedSpire() {
      var g = new THREE.Group();
      addBox(g, 0.88, 0.24, 0.88, 0, -0.62, 0, MAT.slate);
      addBox(g, 0.64, 0.26, 0.64, 0, -0.88, 0, MAT.slate);
      var tip = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.64, 4), MAT.slate);
      tip.rotation.x = Math.PI;
      tip.rotation.y = Math.PI / 4;
      tip.position.y = -1.32;
      tip.castShadow = true;
      g.add(tip);
      return g;
    }

    // 模块 18A：真 3D 等距彭罗斯不可能三角雕塑
    // 三臂沿 (-X, +Y, -Z) 展开，首尾 (0,0,0) 与 (-L,+L,-L) 沿 225° 等轴视线 (-1,+1,-1) 像素级重合闭合！
    function buildPenroseTribar(scale) {
      var g = new THREE.Group();
      var sc = scale || 0.36;
      g.scale.setScalar(sc);
      var t = 0.72;
      var L = 2.80;
      addBox(g, L + t, t, t, -L * 0.5, 0, 0, MAT.cream);
      addBox(g, t, L + t, t, -L, L * 0.5, 0, MAT.sage);
      addBox(g, t, t, L + t, -L, L, -L * 0.5, MAT.creamTop);
      // 细鎏金中线，在 225° 严丝合缝闭合为完整彭罗斯三角
      var g1 = new THREE.Mesh(new THREE.BoxGeometry(L + t + 0.02, 0.08, 0.08), MAT.gold);
      g1.position.set(-L * 0.5, t * 0.5 + 0.004, 0); g.add(g1);
      var g2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, L + t + 0.02, 0.08), MAT.gold);
      g2.position.set(-L, L * 0.5, -t * 0.5 - 0.004); g.add(g2);
      var g3 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, L + t + 0.02), MAT.gold);
      g3.position.set(-L, L + t * 0.5 + 0.004, -L * 0.5); g.add(g3);
      g.children.forEach(function (ch) { ch.position.sub(new THREE.Vector3(-L * 0.5, L * 0.5, -L * 0.5)); });
      return g;
    }

    // 模块 18B：真 3D 等距彭罗斯不可能方环雕塑
    // 四臂 (0,0,0)->(+L,0,0)->(+L,+L,0)->(-L,+L,0)->(-L,+L,-L) 在 225° 等轴视线 (-1,+1,-1) 下首尾严丝合缝闭合！
    function buildImpossibleSquare(scale) {
      var g = new THREE.Group();
      var sc = scale || 0.30;
      g.scale.setScalar(sc);
      var t = 0.66;
      var L = 2.20;
      addBox(g, L + t, t, t, L * 0.5, 0, 0, MAT.cream);
      addBox(g, t, L + t, t, L, L * 0.5, 0, MAT.sage);
      addBox(g, L * 2 + t, t, t, 0, L, 0, MAT.creamTop);
      addBox(g, t, t, L + t, -L, L, -L * 0.5, MAT.sageTop);
      var rim1 = new THREE.Mesh(new THREE.BoxGeometry(L * 2 + t + 0.02, 0.07, 0.07), MAT.gold);
      rim1.position.set(0, L + t * 0.5 + 0.004, 0); g.add(rim1);
      var rim2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, L + t + 0.02), MAT.gold);
      rim2.position.set(-L, L + t * 0.5 + 0.004, -L * 0.5); g.add(rim2);
      g.children.forEach(function (ch) { ch.position.sub(new THREE.Vector3(0, L * 0.5, -L * 0.25)); });
      return g;
    }

    // 模块 19：真 3D 参数化可行走彩带弧段构建器（通用支持莫比乌斯带 + 3D 三叶结彩带！）
    function buildSweptRibbonTube(levelDef, eng, u0, u1, segs, profile, localFrame, closedLoop) {
      var ox = localFrame ? localFrame.origin.x : 0;
      var oy = localFrame ? localFrame.origin.y : 0;
      var oz = localFrame ? localFrame.origin.z : 0;
      var invQuat = localFrame ? localFrame.invQuat : null;
      var tmpV = new THREE.Vector3();
      var P = profile.length;
      var positions = [];
      var uvs = [];
      var indices = [];
      for (var i = 0; i <= segs; i++) {
        var frac = i / segs;
        var u = u0 + (u1 - u0) * frac;
        var sm = eng.sampleRibbon(levelDef, u);
        var cx = sm.center.x, cy = sm.center.y, cz = sm.center.z;
        var ewx = sm.widthDir.x, ewy = sm.widthDir.y, ewz = sm.widthDir.z;
        var enx = sm.normal.x, eny = sm.normal.y, enz = sm.normal.z;
        for (var j = 0; j < P; j++) {
          var pw = profile[j][0], pn = profile[j][1];
          tmpV.set(
            cx + pw * ewx + pn * enx - ox,
            cy + pw * ewy + pn * eny - oy,
            cz + pw * ewz + pn * enz - oz
          );
          if (invQuat) tmpV.applyQuaternion(invQuat);
          positions.push(tmpV.x, tmpV.y, tmpV.z);
          uvs.push(frac * 6.0, j / P);
        }
      }
      for (var i2 = 0; i2 < segs; i2++) {
        for (var j2 = 0; j2 < P; j2++) {
          var jNext = (j2 + 1) % P;
          var a = i2 * P + j2;
          var b = (i2 + 1) * P + j2;
          var c = (i2 + 1) * P + jNext;
          var d = i2 * P + jNext;
          indices.push(a, b, c, a, c, d);
        }
      }
      if (!closedLoop) {
        [0, segs].forEach(function (endIdx, isEnd) {
          var base = endIdx * P;
          var centerIdx = positions.length / 3;
          var smE = eng.sampleRibbon(levelDef, isEnd ? u1 : u0);
          tmpV.set(smE.center.x - ox, smE.center.y - oy, smE.center.z - oz);
          if (invQuat) tmpV.applyQuaternion(invQuat);
          positions.push(tmpV.x, tmpV.y, tmpV.z);
          uvs.push(0.5, 0.5);
          for (var k = 0; k < P; k++) {
            var kNext = (k + 1) % P;
            if (isEnd) indices.push(centerIdx, base + k, base + kNext);
            else indices.push(centerIdx, base + kNext, base + k);
          }
        });
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    function buildMobiusArcGroup(levelDef, cfg, eng, u0, u1, segs, localFrame, isGate) {
      var g = new THREE.Group();
      var W = cfg.halfWidth || 0.52;
      var H = (cfg.thick || 0.28) * 0.5;
      var ch = 0.036;
      var coreW = W - 0.07;
      var coreProf = [
        [-coreW + ch,  H], [ coreW - ch,  H],
        [ coreW,  H - ch], [ coreW, -H + ch],
        [ coreW - ch, -H], [-coreW + ch, -H],
        [-coreW, -H + ch], [-coreW,  H - ch]
      ];
      var coreMat = isGate ? MAT.sageTop : MAT.creamTop;
      var coreMesh = new THREE.Mesh(buildSweptRibbonTube(levelDef, eng, u0, u1, segs, coreProf, localFrame, false), coreMat);
      coreMesh.castShadow = true; coreMesh.receiveShadow = true;
      g.add(coreMesh);

      var railMat = isGate ? MAT.brass : MAT.sage;
      [-1, 1].forEach(function (side) {
        var rIn = side * (coreW - 0.01);
        var rOut = side * (W + 0.01);
        var rh = H + 0.016;
        var prof = side > 0
          ? [[rIn, rh], [rOut, rh - 0.02], [rOut, -rh + 0.02], [rIn, -rh]]
          : [[rOut, rh - 0.02], [rIn, rh], [rIn, -rh], [rOut, -rh + 0.02]];
        var rm = new THREE.Mesh(buildSweptRibbonTube(levelDef, eng, u0, u1, segs, prof, localFrame, false), railMat);
        rm.castShadow = true; rm.receiveShadow = true;
        g.add(rm);
      });

      var gw = 0.068, gh = H + 0.008;
      var goldProfA = [[-gw, gh], [gw, gh], [gw, H - 0.01], [-gw, H - 0.01]];
      var goldProfB = [[-gw, -H + 0.01], [gw, -H + 0.01], [gw, -gh], [-gw, -gh]];
      g.add(new THREE.Mesh(buildSweptRibbonTube(levelDef, eng, u0, u1, segs, goldProfA, localFrame, false), MAT.gold));
      g.add(new THREE.Mesh(buildSweptRibbonTube(levelDef, eng, u0, u1, segs, goldProfB, localFrame, false), MAT.gold));
      return g;
    }

    // 模块 20：水面倒影镜面水盘（半透明薄荷青镜湖 + 扩散鎏金水波纹，清晰透视水下倒影城堡！）
    function buildMirrorWaterPlane(waterY) {
      var g = new THREE.Group();
      g.position.set(1.0, waterY, 0.6);
      var waterMat = new THREE.MeshStandardMaterial({
        color: srgbCol(0x7be0e8),
        emissive: srgbCol(0x2898a8),
        emissiveIntensity: 0.18,
        roughness: 0.14,
        metalness: 0.16,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      var sheet = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.04, 48), waterMat);
      sheet.receiveShadow = true;
      g.add(sheet);
      var rim = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.045, 8, 64), MAT.goldRing);
      rim.rotation.x = Math.PI / 2;
      g.add(rim);
      var ripples = [];
      [1.3, 2.5, 3.8].forEach(function (rad, idx) {
        var r = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.022, 6, 48), new THREE.MeshBasicMaterial({ color: 0xe8ffff, transparent: true, opacity: 0.42 - idx * 0.08 }));
        r.rotation.x = Math.PI / 2;
        r.position.y = 0.026;
        g.add(r);
        ripples.push({ mesh: r, baseR: rad, phase: idx * 2.1 });
      });
      g.userData.ripples = ripples;
      return g;
    }

    // 模块 21：碑谷第八章「旋转神殿匣」四面同步绽放建筑（闭合为华丽立方神殿，点击四壁 90° 绽放成十字广场！）
    function buildShrineBoxAssembly(cfg) {
      var root = new THREE.Group();
      root.position.set(cfg.cx || 0, cfg.cy || 1, cfg.cz || 0);

      // 内部下沉庭院底座与鎏金日轮纹（展开后惊艳亮相！）
      addBox(root, 2.94, 0.92, 2.94, 0, -0.04, 0, MAT.cream);
      addBox(root, 2.86, 0.08, 2.86, 0, 0.46, 0, MAT.creamTop);
      var innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.042, 8, 36), MAT.gold);
      innerRing.rotation.x = Math.PI / 2;
      innerRing.position.y = 0.505;
      root.add(innerRing);

      // 制作四面带罗马拱窗与内侧走道的铰链神殿墙瓣（East / West / North / South）
      var wallPivots = [];
      function makeWallLeaf(dir) {
        var piv = new THREE.Group();
        var leaf = new THREE.Group();
        // 墙瓣长 2.0 格（宽 0.96，厚 0.34），闭合时竖立向上 (y: 0..2.0)，展开 90° 后平铺顶面正好齐平 y=+0.50！
        if (dir === 'east') {
          piv.position.set(1.50, 0.50, 0);
          addBox(leaf, 0.34, 2.00, 0.96, -0.17, 1.00, 0, MAT.sage);
          addBox(leaf, 0.08, 1.94, 0.84, -0.35, 1.00, 0, MAT.creamTop); // 展开后成为东侧走道顶面！
          addBox(leaf, 0.06, 1.72, 0.14,  0.02, 1.00, 0, MAT.gold);
        } else if (dir === 'west') {
          piv.position.set(-1.50, 0.50, 0);
          addBox(leaf, 0.34, 2.00, 0.96,  0.17, 1.00, 0, MAT.sage);
          addBox(leaf, 0.08, 1.94, 0.84,  0.35, 1.00, 0, MAT.creamTop);
          addBox(leaf, 0.06, 1.72, 0.14, -0.02, 1.00, 0, MAT.gold);
        } else if (dir === 'south') {
          piv.position.set(0, 0.50, 1.50);
          addBox(leaf, 0.96, 2.00, 0.34, 0, 1.00, -0.17, MAT.sage);
          addBox(leaf, 0.84, 1.94, 0.08, 0, 1.00, -0.35, MAT.creamTop);
          addBox(leaf, 0.14, 1.72, 0.06, 0, 1.00,  0.02, MAT.gold);
        } else {
          piv.position.set(0, 0.50, -1.50);
          addBox(leaf, 0.96, 2.00, 0.34, 0, 1.00,  0.17, MAT.sage);
          addBox(leaf, 0.84, 1.94, 0.08, 0, 1.00,  0.35, MAT.creamTop);
          addBox(leaf, 0.14, 1.72, 0.06, 0, 1.00, -0.02, MAT.gold);
        }
        // 黄铜铰链滚轴
        var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.12, 14), MAT.brass);
        if (dir === 'east' || dir === 'west') bar.rotation.x = Math.PI / 2;
        else bar.rotation.z = Math.PI / 2;
        piv.add(bar);
        piv.add(leaf);
        root.add(piv);
        wallPivots.push({ dir: dir, piv: piv });
        return piv;
      }
      ['east', 'west', 'south', 'north'].forEach(makeWallLeaf);

      // 四角精致立柱框（始终构成神殿四角，围出通透罗马拱廊感）
      [[-1.32, -1.32], [1.32, -1.32], [-1.32, 1.32], [1.32, 1.32]].forEach(function (cp) {
        addBox(root, 0.30, 1.98, 0.30, cp[0], 1.49, cp[1], MAT.cream);
        addBox(root, 0.38, 0.14, 0.38, cp[0], 2.52, cp[1], MAT.gold);
      });

      // 神殿匣外侧显眼「鎏金四针展开手轮」（点击随时展开/闭合整座神殿匣！）
      var crank = new THREE.Group();
      crank.position.set(1.62, 1.35, 1.62);
      var cRim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.052, 10, 24), MAT.brass);
      crank.add(cRim);
      for (var k = 0; k < 4; k++) {
        var sp = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 8), MAT.gold);
        sp.rotation.z = (k * Math.PI) / 4;
        crank.add(sp);
      }
      crank.rotation.y = Math.PI / 4;
      root.add(crank);

      root.userData = { wallPivots: wallPivots, crank: crank, openMix: 0, pivotId: cfg.pivotId };
      return root;
    }

    // 模块 22：碑谷水之宫殿「埃舍尔不可能瀑布」（动态流动碧青水渠 + 4 层倾泻瀑布 + 持续旋转鎏金水车！）
    function buildEscherWaterfallAssembly(cfg) {
      var root = new THREE.Group();
      var waterMat = new THREE.MeshStandardMaterial({
        color: srgbCol(0x3adcf0),
        emissive: srgbCol(0x168ca8),
        emissiveIntensity: 0.32,
        roughness: 0.18,
        metalness: 0.12,
        transparent: true,
        opacity: 0.86
      });
      var foamMat = new THREE.MeshBasicMaterial({ color: 0xe8ffff, transparent: true, opacity: 0.88 });

      // 1. 下层水渠碧青水面 (-5..0, y=0.506, z=1) + 上层高空水渠 (-5, y=4.506, z=-3..1)
      var lowCanal = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.024, 0.36), waterMat);
      lowCanal.position.set(-2.5, 0.508, 1.0);
      root.add(lowCanal);
      var hiCanal = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.024, 4.85), waterMat);
      hiCanal.position.set(-5.0, 4.508, -1.0);
      root.add(hiCanal);

      // 2. 4 层高垂落瀑布水幕（贴于垂直拱廊列 (-5, 0..4, 1) 外侧，225° 清晰可见倾泻直击水车！）
      var fallSheet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.05, 0.42), waterMat);
      fallSheet.position.set(-5.52, 2.50, 1.0);
      root.add(fallSheet);
      var fallLip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.42), waterMat);
      fallLip.position.set(-5.36, 4.46, 1.0);
      root.add(fallLip);

      // 3. 持续旋转的木金水车（装在底池 (-5.78, 0.35, 1.0)，被倾泻瀑布冲刷旋转！）
      var wheel = new THREE.Group();
      wheel.position.set(-5.78, 0.45, 1.0);
      var rim1 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 10, 28), MAT.brass);
      rim1.rotation.y = Math.PI / 2; rim1.position.x = -0.14; wheel.add(rim1);
      var rim2 = rim1.clone(); rim2.position.x = 0.14; wheel.add(rim2);
      for (var p = 0; p < 8; p++) {
        var ang = (p * Math.PI * 2) / 8;
        var spoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 1.36), MAT.gold);
        spoke.rotation.x = ang;
        wheel.add(spoke);
        var paddle = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), MAT.terra);
        paddle.position.set(0, Math.sin(ang) * 0.68, Math.cos(ang) * 0.68);
        paddle.rotation.x = -ang;
        wheel.add(paddle);
      }
      var axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.56, 12), MAT.brass);
      axle.rotation.z = Math.PI / 2; wheel.add(axle);
      root.add(wheel);

      // 4. 水花激荡雾环 + 沿整条埃舍尔不可能水道循环奔流的浪花粒子！
      var splashRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 8, 24), foamMat);
      splashRing.rotation.x = Math.PI / 2;
      splashRing.position.set(-5.55, 0.06, 1.0);
      root.add(splashRing);

      var beads = [];
      for (var b = 0; b < 24; b++) {
        var bm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.16), foamMat);
        root.add(bm);
        beads.push({ mesh: bm, phase: b / 24 });
      }
      root.userData = { wheel: wheel, splashRing: splashRing, beads: beads };
      return root;
    }

    // 工具：根据莫比乌斯采样点构造精准贴面四元数（局部 +Y 沿法线，+Z 沿切线，+X 沿带身宽度）
    function makeMobiusQuat(sm) {
      var up = new THREE.Vector3(sm.normal.x, sm.normal.y, sm.normal.z).normalize();
      var fwd = new THREE.Vector3(sm.tangent.x, sm.tangent.y, sm.tangent.z).normalize();
      var right = new THREE.Vector3().crossVectors(up, fwd).normalize();
      var m = new THREE.Matrix4().makeBasis(right, up, fwd);
      return new THREE.Quaternion().setFromRotationMatrix(m);
    }

    // 彭罗斯三角平嵌鎏金引导线（零发光剧透，225° 等距视角下将整座建筑锐利串联成不可能三角！）
    function addPenroseInlayLines(holder, lineCode) {
      if (!lineCode) return;
      var s = ENVELOPE.STATIC;
      var mat = MAT.gold.clone();
      mat.polygonOffset = true; mat.polygonOffsetFactor = -2;
      if (lineCode.indexOf('x') >= 0) {
        var gx = new THREE.Mesh(new THREE.BoxGeometry(s + 0.004, 0.016, 0.10), mat);
        gx.position.set(0, 0.502, 0); holder.add(gx);
      }
      if (lineCode.indexOf('z') >= 0) {
        var gz = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.016, s + 0.004), mat);
        gz.position.set(0, 0.502, 0); holder.add(gz);
      }
      if (lineCode.indexOf('y') >= 0) {
        // 垂直立柱朝向 225° 视角的 -X 与 -Z 侧壁平嵌竖直鎏金中线
        var gy1 = new THREE.Mesh(new THREE.BoxGeometry(0.016, s + 0.004, 0.10), mat);
        gy1.position.set(-s * 0.5 - 0.002, 0, 0); holder.add(gy1);
        var gy2 = new THREE.Mesh(new THREE.BoxGeometry(0.10, s + 0.004, 0.016), mat);
        gy2.position.set(0, 0, -s * 0.5 - 0.002); holder.add(gy2);
      }
    }

    // -----------------------------------------------------------------------
    // 模块 12：高还原 OC 软黏土小巫师（严格参考设计渲染图：宽檐翘边蓝帽+大黄绒球+飘逸双段红围巾+白斗篷宽袖+棕短靴）
    // -----------------------------------------------------------------------
    // 平行输运（Bishop Frame）防扭曲变径弯曲锥体，杜绝普通 Frenet 框架在拐点拧麻花
    function createSmoothCurvedCone(points, radii, radialSegs, tubularSegs) {
      var curve = new THREE.CatmullRomCurve3(points);
      var tangents = [];
      for (var ti = 0; ti <= tubularSegs; ti++) tangents.push(curve.getTangentAt(ti / tubularSegs).normalize());
      var normals = [new THREE.Vector3(1, 0, 0)];
      if (Math.abs(normals[0].dot(tangents[0])) > 0.9) normals[0].set(0, 0, 1);
      normals[0].addScaledVector(tangents[0], -normals[0].dot(tangents[0])).normalize();
      var binormals = [new THREE.Vector3().crossVectors(tangents[0], normals[0]).normalize()];
      for (var fi = 1; fi <= tubularSegs; fi++) {
        var q = new THREE.Quaternion().setFromUnitVectors(tangents[fi - 1], tangents[fi]);
        var nn = normals[fi - 1].clone().applyQuaternion(q).normalize();
        var bn = new THREE.Vector3().crossVectors(tangents[fi], nn).normalize();
        normals.push(nn);
        binormals.push(bn);
      }

      var positions = [], uvs = [], indices = [];
      var p = new THREE.Vector3();
      for (var i = 0; i <= tubularSegs; i++) {
        var t = i / tubularSegs;
        curve.getPointAt(t, p);
        var rad;
        if (typeof radii === 'function') {
          rad = radii(t);
        } else {
          var fIdx = t * (radii.length - 1);
          var i0 = Math.floor(fIdx), i1 = Math.min(radii.length - 1, i0 + 1);
          var frac = fIdx - i0;
          var smFrac = frac * frac * (3 - 2 * frac);
          rad = radii[i0] + (radii[i1] - radii[i0]) * smFrac;
        }
        var n = normals[i], b = binormals[i];
        for (var j = 0; j <= radialSegs; j++) {
          var a = (j / radialSegs) * Math.PI * 2;
          var ca = Math.cos(a), sa = Math.sin(a);
          positions.push(p.x + rad * (ca * n.x + sa * b.x), p.y + rad * (ca * n.y + sa * b.y), p.z + rad * (ca * n.z + sa * b.z));
          uvs.push(j / radialSegs, t);
        }
      }
      var stride = radialSegs + 1;
      for (var i2 = 0; i2 < tubularSegs; i2++) {
        for (var j2 = 0; j2 < radialSegs; j2++) {
          var a0 = i2 * stride + j2, b0 = (i2 + 1) * stride + j2, c0 = (i2 + 1) * stride + j2 + 1, d0 = i2 * stride + j2 + 1;
          indices.push(a0, d0, b0, b0, d0, c0);
        }
      }
      var tipCenter = positions.length / 3;
      var pEnd = curve.getPointAt(1);
      positions.push(pEnd.x, pEnd.y, pEnd.z);
      uvs.push(0.5, 1);
      var lastRing = tubularSegs * stride;
      for (var k = 0; k < radialSegs; k++) indices.push(tipCenter, lastRing + k + 1, lastRing + k);

      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      // 缝合 j=0 与 j=radialSegs 接缝法线，消除纵向接缝棱线，达到 C4D/OC 丝滑黏土高光！
      var nAttr = geo.attributes.normal;
      for (var sr = 0; sr <= tubularSegs; sr++) {
        var idx0 = sr * stride;
        var idx1 = sr * stride + radialSegs;
        var nx = nAttr.getX(idx0) + nAttr.getX(idx1);
        var ny = nAttr.getY(idx0) + nAttr.getY(idx1);
        var nz = nAttr.getZ(idx0) + nAttr.getZ(idx1);
        var nl = Math.hypot(nx, ny, nz) || 1;
        nAttr.setXYZ(idx0, nx / nl, ny / nl, nz / nl);
        nAttr.setXYZ(idx1, nx / nl, ny / nl, nz / nl);
      }
      nAttr.needsUpdate = true;
      return geo;
    }

    // 3D 实时动态波浪厚围巾丝带（带每帧行波顶点动画 + 转弯甩尾 + 奔跑迎风平展！）
    var SCARF_PROF = [
      [-0.50,  0.44], [ 0.50,  0.44],
      [ 0.58,  0.00], [ 0.50, -0.44],
      [-0.50, -0.44], [-0.58,  0.00]
    ];
    function createFlowingScarfRibbon(segs) {
      var N = segs || 22;
      var P = SCARF_PROF.length;
      var positions = new Float32Array(((N + 1) * P + 1) * 3);
      var uvs = new Float32Array(((N + 1) * P + 1) * 2);
      var indices = [];
      for (var i = 0; i <= N; i++) {
        var t = i / N;
        for (var j = 0; j < P; j++) {
          var vIdx = i * P + j;
          uvs[vIdx * 2] = t;
          uvs[vIdx * 2 + 1] = j / P;
        }
      }
      var tipIdx = (N + 1) * P;
      uvs[tipIdx * 2] = 1; uvs[tipIdx * 2 + 1] = 0.5;
      for (var i2 = 0; i2 < N; i2++) {
        for (var j2 = 0; j2 < P; j2++) {
          var jN = (j2 + 1) % P;
          var a = i2 * P + j2, b = (i2 + 1) * P + j2, c = (i2 + 1) * P + jN, d = i2 * P + jN;
          indices.push(a, b, c, a, c, d);
        }
      }
      var endBase = N * P;
      for (var k = 0; k < P; k++) indices.push(tipIdx, endBase + ((k + 1) % P), endBase + k);

      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.userData.scarfSegs = N;
      updateFlowingScarfRibbon(geo, 0, 0, 0);
      return geo;
    }

    function updateFlowingScarfRibbon(geo, wavePhase, runBlend, turnWhip) {
      var N = geo.userData.scarfSegs || 22;
      var P = SCARF_PROF.length;
      var posArr = geo.attributes.position.array;
      var len = 0.86 + 0.16 * runBlend;
      var ampY = 0.055 + 0.075 * runBlend;
      var ampX = 0.075 + 0.095 * runBlend;
      var lastCx = 0, lastCy = 0, lastCz = 0;
      for (var i = 0; i <= N; i++) {
        var t = i / N;
        var env = Math.pow(t, 1.15);
        var wave1 = Math.sin(t * 5.6 - wavePhase);
        var wave2 = Math.cos(t * 4.2 - wavePhase * 0.85);
        var cx = -t * (0.14 * (1 - 0.55 * runBlend)) + wave1 * ampX * env + (turnWhip || 0) * env * 0.36;
        var cy = (0.04 * runBlend - 0.06 * (1 - runBlend)) * t + wave2 * ampY * env;
        var cz = -t * len;
        var w = 0.145 + 0.115 * Math.pow(t, 0.80);
        var h = 0.042 * (1 - 0.18 * t);
        var roll = -0.26 + wave1 * (0.34 + 0.28 * runBlend) * env;
        var cr = Math.cos(roll), sr = Math.sin(roll);
        for (var j = 0; j < P; j++) {
          var lx = SCARF_PROF[j][0] * w;
          var ly = SCARF_PROF[j][1] * h;
          var rx = lx * cr - ly * sr;
          var ry = lx * sr + ly * cr;
          var idx3 = (i * P + j) * 3;
          posArr[idx3] = cx + rx;
          posArr[idx3 + 1] = cy + ry;
          posArr[idx3 + 2] = cz;
        }
        lastCx = cx; lastCy = cy; lastCz = cz;
      }
      var tip3 = ((N + 1) * P) * 3;
      posArr[tip3] = lastCx;
      posArr[tip3 + 1] = lastCy;
      posArr[tip3 + 2] = lastCz - 0.03;
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    }

    function createWizard() {
      var root = new THREE.Group();
      var normalRig = new THREE.Group();
      root.add(normalRig);
      var yawRig = new THREE.Group();
      normalRig.add(yawRig);
      var bodyGrp = new THREE.Group();
      bodyGrp.scale.setScalar(1.22);
      yawRig.add(bodyGrp);

      // 高识别度 OC 软黏土瓷釉材质（明快钴蓝帽 + 鲜明樱桃红围巾 + 奶白金边斗篷 + 鹅黄大绒球！）
      var texHatGrad = makeTexture(128, function (ctx, s) {
        var g = ctx.createLinearGradient(0, s, 0, 0);
        g.addColorStop(0.0, '#3a6ed8');
        g.addColorStop(0.50, '#558ef2');
        g.addColorStop(1.0, '#7eb4ff');
        ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
      });
      var texScarfGrad = makeTexture(128, function (ctx, s) {
        var g = ctx.createLinearGradient(0, 0, s, 0);
        g.addColorStop(0.0, '#c82636');
        g.addColorStop(0.55, '#e83e4c');
        g.addColorStop(1.0, '#ff626a');
        ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
      });
      var texRobeGrad = makeTexture(128, function (ctx, s) {
        var g = ctx.createLinearGradient(0, s, 0, 0);
        g.addColorStop(0.0, '#ece4df');
        g.addColorStop(0.14, '#f8f4f0');
        g.addColorStop(1.0, '#ffffff');
        ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
      });

      var bootMat = enhanceOCMaterial(new THREE.MeshStandardMaterial({ color: srgbCol(0x4b2e24), roughness: 0.68, metalness: 0.04 }), 'clay');
      var robeMat = enhanceOCMaterial(new THREE.MeshStandardMaterial({ map: texRobeGrad, roughness: 0.66, metalness: 0.02, side: THREE.DoubleSide }), 'clay');
      var robeInnerMat = new THREE.MeshStandardMaterial({ color: srgbCol(0xd4c4c2), roughness: 0.88, side: THREE.BackSide });
      var skinMat = enhanceOCMaterial(new THREE.MeshStandardMaterial({ color: srgbCol(0xf9c49c), roughness: 0.62, metalness: 0.0 }), 'clay');
      var blushMat = new THREE.MeshStandardMaterial({ color: srgbCol(0xf68a84), roughness: 0.72, transparent: true, opacity: 0.74 });
      var scarfMat = enhanceOCMaterial(new THREE.MeshStandardMaterial({ map: texScarfGrad, roughness: 0.62, metalness: 0.02, side: THREE.DoubleSide }), 'clay');
      var scarfCollarMat = enhanceOCMaterial(new THREE.MeshStandardMaterial({ color: srgbCol(0xd62e3c), roughness: 0.64, metalness: 0.02 }), 'clay');
      var hatMat = enhanceOCMaterial(new THREE.MeshStandardMaterial({ map: texHatGrad, roughness: 0.58, metalness: 0.03, side: THREE.DoubleSide }), 'clay');
      var bandMat = enhanceOCMaterial(new THREE.MeshStandardMaterial({ color: srgbCol(0xfbe054), emissive: srgbCol(0xf0b824), emissiveIntensity: 0.16, roughness: 0.42, metalness: 0.18 }), 'metal');
      var pomMat = enhanceOCMaterial(new THREE.MeshStandardMaterial({ color: srgbCol(0xffe666), emissive: srgbCol(0xf5b828), emissiveIntensity: 0.24, roughness: 0.55 }), 'clay');

      // 1. 圆润巧克力棕短靴（双脚间距与鞋头更饱满清晰，奔跑迈步一目了然！）
      var legs = [];
      [-0.088, 0.088].forEach(function (bx) {
        var lp = new THREE.Group(); lp.position.set(bx, 0.225, 0);
        var calf = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.19, 18), bootMat);
        calf.position.y = -0.095; calf.castShadow = true; lp.add(calf);
        var toe = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 12), bootMat);
        toe.scale.set(1.0, 0.70, 1.48); toe.position.set(0, -0.180, 0.038); toe.castShadow = true; lp.add(toe);
        bodyGrp.add(lp); legs.push(lp);
      });

      // 2. 饱满瓷白 A 字钟形斗篷长袍 + 精致细金滚边（清晰露出灵动小棕靴！）
      var robePts = [
        new THREE.Vector2(0.005, 0.190),
        new THREE.Vector2(0.255, 0.184),
        new THREE.Vector2(0.305, 0.200),
        new THREE.Vector2(0.312, 0.232),
        new THREE.Vector2(0.286, 0.300),
        new THREE.Vector2(0.238, 0.395),
        new THREE.Vector2(0.188, 0.482),
        new THREE.Vector2(0.145, 0.560),
        new THREE.Vector2(0.118, 0.580)
      ];
      var robe = new THREE.Mesh(new THREE.LatheGeometry(robePts, 36), robeMat);
      robe.castShadow = true; robe.receiveShadow = true; bodyGrp.add(robe);
      var robeInner = new THREE.Mesh(new THREE.LatheGeometry(robePts.slice(1), 28), robeInnerMat);
      robeInner.scale.set(0.97, 0.99, 0.97); bodyGrp.add(robeInner);
      var robeTrim = new THREE.Mesh(new THREE.TorusGeometry(0.302, 0.015, 8, 32), bandMat);
      robeTrim.rotation.x = Math.PI / 2; robeTrim.position.y = 0.202; bodyGrp.add(robeTrim);

      // 3. 宽大软萌钟形白袖 + 圆润蜜桃色小手（摆臂幅度大，灵动活泼！）
      var arms = [];
      [-1, 1].forEach(function (side) {
        var ap = new THREE.Group(); ap.position.set(side * 0.162, 0.502, 0.015);
        ap.rotation.z = side * 0.56; ap.rotation.x = 0.08;
        var slvPts = [
          new THREE.Vector2(0.058, 0.015),
          new THREE.Vector2(0.078, -0.058),
          new THREE.Vector2(0.102, -0.150),
          new THREE.Vector2(0.114, -0.215),
          new THREE.Vector2(0.098, -0.232),
          new THREE.Vector2(0.052, -0.220)
        ];
        var slv = new THREE.Mesh(new THREE.LatheGeometry(slvPts, 20), robeMat);
        slv.castShadow = true; slv.receiveShadow = true; ap.add(slv);
        var hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), skinMat);
        hand.scale.set(1.0, 1.08, 0.96);
        hand.position.set(0, -0.252, 0.014); hand.castShadow = true; ap.add(hand);
        bodyGrp.add(ap); arms.push(ap);
      });

      // 4. 独立可张望头部枢纽（大黑亮豆眼 + 白色高光点 + 软萌粉腮红！）
      var headGrp = new THREE.Group();
      headGrp.position.set(0, 0.605, 0);
      bodyGrp.add(headGrp);

      var head = new THREE.Mesh(new THREE.SphereGeometry(0.195, 24, 18), skinMat);
      head.position.y = 0.052; head.castShadow = true; head.receiveShadow = true; headGrp.add(head);
      var eyeMat = new THREE.MeshBasicMaterial({ color: 0x221614 });
      var glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      [-0.068, 0.068].forEach(function (ex) {
        var eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), eyeMat);
        eye.position.set(ex, 0.036, 0.178); headGrp.add(eye);
        var glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), glintMat);
        glint.position.set(ex + 0.009, 0.045, 0.200); headGrp.add(glint);
        var cheek = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), blushMat);
        cheek.scale.set(1.22, 0.72, 0.45);
        cheek.position.set(ex * 1.48, 0.002, 0.164); headGrp.add(cheek);
      });

      // 5. 双圈厚实暖红围巾领 + 实时波浪物理飘扬红围巾尾！
      var scarfMain = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.064, 16, 32), scarfCollarMat);
      scarfMain.rotation.x = Math.PI / 2 + 0.06;
      scarfMain.position.set(0, 0.550, 0);
      scarfMain.castShadow = true; scarfMain.receiveShadow = true;
      bodyGrp.add(scarfMain);

      var scarfWrap = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.054, 14, 28), scarfCollarMat);
      scarfWrap.rotation.x = Math.PI / 2 - 0.10;
      scarfWrap.rotation.y = 0.12;
      scarfWrap.position.set(0, 0.596, 0.006);
      scarfWrap.castShadow = true;
      bodyGrp.add(scarfWrap);

      var tailPivot = new THREE.Group();
      tailPivot.position.set(-0.10, 0.545, -0.09);
      tailPivot.rotation.y = 1.05;
      bodyGrp.add(tailPivot);
      var tailGeo = createFlowingScarfRibbon(22);
      var tailMesh = new THREE.Mesh(tailGeo, scarfMat);
      tailMesh.castShadow = true; tailMesh.receiveShadow = true;
      tailPivot.add(tailMesh);

      // 6. 高辨识度大轮廓弯尖蓝巫师帽 + 宽亮金黄帽带 + 弹性大号鹅黄绒球！
      var hatGrp = new THREE.Group();
      hatGrp.position.set(0, 0.110, -0.015);
      hatGrp.rotation.x = -0.14;
      headGrp.add(hatGrp);

      var brimPts = [
        new THREE.Vector2(0.15, 0.032),
        new THREE.Vector2(0.26, 0.012),
        new THREE.Vector2(0.38, 0.018),
        new THREE.Vector2(0.468, 0.048),
        new THREE.Vector2(0.486, 0.072),
        new THREE.Vector2(0.456, 0.094),
        new THREE.Vector2(0.355, 0.080),
        new THREE.Vector2(0.215, 0.084),
        new THREE.Vector2(0.15, 0.074)
      ];
      var brim = new THREE.Mesh(new THREE.LatheGeometry(brimPts, 44), hatMat);
      brim.castShadow = true; brim.receiveShadow = true;
      hatGrp.add(brim);

      var bandPts = [
        new THREE.Vector2(0.212, 0.058),
        new THREE.Vector2(0.252, 0.074),
        new THREE.Vector2(0.254, 0.136),
        new THREE.Vector2(0.226, 0.164),
        new THREE.Vector2(0.194, 0.156)
      ];
      var band = new THREE.Mesh(new THREE.LatheGeometry(bandPts, 36), bandMat);
      band.castShadow = true; band.receiveShadow = true;
      hatGrp.add(band);

      // 更高挑灵动的弯曲蓝帽筒 + 弹性晃动鹅黄绒球
      var conePts = [
        new THREE.Vector3( 0.00, 0.094,  0.00),
        new THREE.Vector3(-0.02, 0.255, -0.02),
        new THREE.Vector3(-0.09, 0.410, -0.10),
        new THREE.Vector3(-0.21, 0.452, -0.22),
        new THREE.Vector3(-0.33, 0.372, -0.34)
      ];
      var hatCone = new THREE.Mesh(
        createSmoothCurvedCone(conePts, function (t) { return 0.228 * Math.pow(1 - t, 0.76) + 0.026; }, 36, 28),
        hatMat
      );
      hatCone.castShadow = true; hatCone.receiveShadow = true;
      hatGrp.add(hatCone);

      var pom = new THREE.Mesh(new THREE.SphereGeometry(0.112, 22, 18), pomMat);
      pom.position.set(-0.352, 0.356, -0.366);
      pom.castShadow = true; pom.receiveShadow = true;
      hatGrp.add(pom);

      root.userData = {
        normalRig: normalRig, yawRig: yawRig, bodyGrp: bodyGrp,
        headGrp: headGrp, tail: tailPivot, tailGeo: tailGeo, hatGrp: hatGrp, pom: pom,
        leftLeg: legs[0], rightLeg: legs[1], leftArm: arms[0], rightArm: arms[1],
        hatBaseY: 0.110, pomBase: pom.position.clone()
      };
      return root;
    }

    var wizard = createWizard();
    scene.add(wizard);

    // 灵动奔跑脚步软烟尘与魔法金星微粒池（零 GC 复用，赋予小巫师轻快跳跃的真实运动感！）
    var dustGroup = new THREE.Group();
    scene.add(dustGroup);
    var dustPool = [];
    var dustMatA = new THREE.MeshBasicMaterial({ color: 0xfff8ea, transparent: true, opacity: 0.72 });
    var dustMatB = new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.85 });
    for (var di = 0; di < 10; di++) {
      var isSpark = (di % 3 === 0);
      var dm = new THREE.Mesh(
        isSpark ? new THREE.OctahedronGeometry(0.055, 0) : new THREE.SphereGeometry(0.075, 8, 6),
        (isSpark ? dustMatB : dustMatA).clone()
      );
      dm.visible = false;
      dustGroup.add(dm);
      dustPool.push({ mesh: dm, life: 0, maxLife: 0.48, vel: new THREE.Vector3(), isSpark: isSpark });
    }
    var dustCursor = 0;
    function spawnWizardDust(pos, upVec, moveVel, burstCount) {
      var cnt = burstCount || 1;
      for (var k = 0; k < cnt; k++) {
        var d = dustPool[dustCursor++ % dustPool.length];
        d.life = d.maxLife;
        d.mesh.visible = true;
        d.mesh.position.copy(pos)
          .addScaledVector(upVec, 0.06 + Math.random() * 0.06)
          .add(new THREE.Vector3((Math.random() - 0.5) * 0.18, 0, (Math.random() - 0.5) * 0.18));
        d.vel.set((Math.random() - 0.5) * 0.55, 0.42 + Math.random() * 0.35, (Math.random() - 0.5) * 0.55);
        if (moveVel) d.vel.addScaledVector(moveVel, -0.35);
      }
    }

    // 礼花粒子
    var confettiGroup = new THREE.Group();
    confettiGroup.visible = false;
    scene.add(confettiGroup);
    var confParticles = [];
    [0xffd94a, 0xff6b96, 0x5ae8d0, 0x78b2ff, 0xffb055, 0xc68cff].forEach(function (col, idx) {
      for (var k = 0; k < 2; k++) {
        var pm = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial({ color: col }));
        confParticles.push({ mesh: pm, angle: ((idx * 2 + k) / 12) * Math.PI * 2, speed: 1.15 + (k * 0.45) });
        confettiGroup.add(pm);
      }
    });

    // -----------------------------------------------------------------------
    // 关卡装配器（100% 通用数据驱动 + 4D 占用图防穿模 + 平滑 3D 莫比乌斯转轴）
    // -----------------------------------------------------------------------
    var activeRoot = null;
    var activeHits = [];
    var activeNodes = null;
    var activeWorldRef = null;
    var center3D = new THREE.Vector3(2, 4, 2);
    var frustumSize = 18.0;
    var lastW = 0, lastH = 0, lastDpr = 0;
    var raycaster = new THREE.Raycaster();

    function tagHits(obj, meta) {
      obj.traverse(function (ch) {
        if (ch.isMesh) {
          ch.userData.geoMeta = meta;
          activeHits.push(ch);
        }
      });
    }

    function computeAutoFraming(rootObj) {
      rootObj.updateMatrixWorld(true);
      var box = new THREE.Box3().setFromObject(rootObj);
      var ctr = new THREE.Vector3();
      var sz = new THREE.Vector3();
      box.getCenter(ctr);
      box.getSize(sz);
      var diagXZ = Math.hypot(sz.x, sz.z);
      var span = Math.max(sz.y * 1.22, diagXZ * 1.02, 8.2);
      return {
        center3D: ctr,
        frustumCfg: { slim: span * 2.16, mid: span * 1.56, wide: span * 1.22 }
      };
    }

    function disposeTransientScene(rootObj) {
      if (!rootObj) return;
      rootObj.traverse(function (obj) {
        if (obj.geometry && !obj.geometry._v3Shared) {
          try { obj.geometry.dispose(); } catch (eG) {}
        }
        if (obj.material) {
          var mList = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (var mi = 0; mi < mList.length; mi++) {
            var m = mList[mi];
            if (m && !m._v3Shared) {
              try {
                if (m.map && m.map !== texRune && m.map !== texStarGlow && m.map !== texBump) m.map.dispose();
                m.dispose();
              } catch (eM) {}
            }
          }
        }
      });
      scene.remove(rootObj);
    }

    function buildSceneForWorld(world, eng) {
      if (activeRoot) {
        if (activeNodes && activeNodes.model && activeNodes.model.dispose) activeNodes.model.dispose();
        disposeTransientScene(activeRoot);
      }
      activeRoot = new THREE.Group();
      scene.add(activeRoot);
      activeHits = [];
      var occ = buildOccupancyMaps(world, eng);

      var pivotGroups = {};
      var pivotMeta = {};
      for (var pi = 0; pi < (world.pivots || []).length; pi++) {
        var pv = world.pivots[pi];
        var pg = new THREE.Group();
        pg.position.set(pv.cx, pv.cy || 0, pv.cz);
        activeRoot.add(pg);
        pivotGroups[pv.id] = pg;
        pivotMeta[pv.id] = { pv: pv, grp: pg, smoothRot: pv.rot || 0 };
      }

      // 为每个滑块绘制精致的内嵌黄铜滑槽导轨（绝不凸起穿模）
      var sliderMap = {};
      for (var si = 0; si < (world.sliders || []).length; si++) {
        sliderMap[world.sliders[si].id] = world.sliders[si];
      }

      var blockHolders = {};
      var portalNodes = [];
      var switchNodes = [];
      var goalNodes = [];
      var runeMeshes = [];
      var mobiusBarriers = [];
      var mirrorWater = null;
      var shrineBoxNode = null;
      var waterfallNode = null;
      var sliderRailDrawn = {};

      // 外部试玩模型只接管建筑，沿用同一套角色、光照、相机、拾取与枢轴动画。
      if (opts.buildModel) {
        var model = opts.buildModel({
          world: world, root: activeRoot, pivots: pivotGroups, materials: MAT,
          tagHits: tagHits
        });
        if (model) {
          center3D.copy(model.center);
          activeNodes = {
            model: model, pivotMeta: pivotMeta, blockHolders: blockHolders,
            portalNodes: portalNodes, switchNodes: switchNodes, goalNodes: goalNodes,
            runeMeshes: runeMeshes, mobiusBarriers: mobiusBarriers
          };
          return activeNodes;
        }
      }

      // 可选：V4 参数化静态悬浮切面岩岛（自动置于建筑底部云海，零阻挡点击热区！）
      var v4Ctx = {
        ENVELOPE: ENVELOPE,
        MAT: MAT,
        portalMats: portalMats,
        texStarGlow: texStarGlow,
        texBump: texBump,
        enhanceOCMaterial: enhanceOCMaterial,
        getBeveledBox: getBeveledBox,
        addBox: addBox,
        getColorMats: getColorMats,
        getPortalStyle: getPortalStyle
      };
      var levelIslands = (world.level && world.level.islands) || [];
      for (var ili = 0; ili < levelIslands.length; ili++) {
        var islDef = levelIslands[ili];
        var islMesh = buildFacetedIsland(v4Ctx, islDef);
        islMesh.position.set(islDef.x || 0, islDef.y || 0, islDef.z || 0);
        activeRoot.add(islMesh);
      }

      // 可选：水面倒影镜面水盘
      if (world.level && world.level.mirrorWaterY !== undefined && world.level.mirrorWaterY !== null) {
        mirrorWater = buildMirrorWaterPlane(world.level.mirrorWaterY);
        activeRoot.add(mirrorWater);
      }
      // 可选：碑谷第八章「旋转神殿匣」四面同步绽放建筑
      if (world.level && world.level.shrineBox) {
        shrineBoxNode = buildShrineBoxAssembly(world.level.shrineBox);
        activeRoot.add(shrineBoxNode);
        tagHits(shrineBoxNode.userData.crank, { id: '__force_pivot__', pivotId: world.level.shrineBox.pivotId, forcePivotId: world.level.shrineBox.pivotId });
        shrineBoxNode.userData.wallPivots.forEach(function (wp) {
          if (wp.dir !== 'east') {
            tagHits(wp.piv, { id: '__force_pivot__', pivotId: world.level.shrineBox.pivotId, forcePivotId: world.level.shrineBox.pivotId });
          }
        });
      }
      // 可选：碑谷水之宫殿「埃舍尔不可能瀑布」
      if (world.level && world.level.waterfall) {
        waterfallNode = buildEscherWaterfallAssembly(world.level.waterfall);
        activeRoot.add(waterfallNode);
      }

      // 若关卡定义了真 3D 参数化可行走莫比乌斯环或三叶结彩带，构建完整雕塑级曲面 + 切线旋转闸门段！
      var mobCfg = world.level && (world.level.trefoil || world.level.mobius);
      var isTrefoil = Boolean(world.level && world.level.trefoil);
      if (mobCfg && eng && eng.sampleRibbon) {
        var gateCenterU = mobCfg.gateU !== undefined ? mobCfg.gateU : (Math.PI * 0.5);
        var gateHalfSpan = mobCfg.gateHalfSpan || 0.36;
        var gStart = gateCenterU - gateHalfSpan;
        var gEnd = gateCenterU + gateHalfSpan;
        // 1. 主静态 3D 曲面彩带（覆盖 gEnd -> gStart + 2π，无缝闭合！）
        var mainRibbon = buildMobiusArcGroup(world.level, mobCfg, eng, gEnd, gStart + Math.PI * 2, isTrefoil ? 112 : 84, null, false);
        activeRoot.add(mainRibbon);

        // 2. 底部轻盈鎏金莫比乌斯托环底座
        if (!isTrefoil) {
          var ringHalo = new THREE.Mesh(new THREE.TorusGeometry((mobCfg.R || 3.0) * 0.54, 0.036, 10, 48), MAT.brass);
          ringHalo.rotation.x = Math.PI / 2;
          ringHalo.position.set(mobCfg.cx || 0, (mobCfg.cy || 2.36) - 1.35, mobCfg.cz || 0);
          activeRoot.add(ringHalo);
        }

        // 3. 可旋转曲面闸门段（装配在精确切线基底锚点内，无论莫比乌斯还是三叶结均绕精确 3D 切线旋转 90° 严丝合缝咬合！）
        if (mobCfg.gatePivotId && pivotGroups[mobCfg.gatePivotId]) {
          var gateSm = eng.sampleRibbon(world.level, gateCenterU);
          var gateQuat = makeMobiusQuat(gateSm);
          var gateInvQuat = gateQuat.clone().invert();
          var gateAnchor = new THREE.Group();
          gateAnchor.position.set(gateSm.center.x, gateSm.center.y, gateSm.center.z);
          gateAnchor.quaternion.copy(gateQuat);
          activeRoot.add(gateAnchor);

          var gateSpin = pivotGroups[mobCfg.gatePivotId];
          activeRoot.remove(gateSpin);
          gateSpin.position.set(0, 0, 0);
          gateAnchor.add(gateSpin);
          pivotMeta[mobCfg.gatePivotId].isTangentGate = true;

          var gateArc = buildMobiusArcGroup(world.level, mobCfg, eng, gStart, gEnd, 14, { origin: gateSm.center, invQuat: gateInvQuat }, true);
          gateSpin.add(gateArc);

          // 闸门段两端装配精致黄铜四针手轮（绕局部 +Z 切线轴装配！）
          var wheel = new THREE.Group();
          var wRim = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.050, 10, 26), MAT.brass);
          wheel.add(wRim);
          for (var sw = 0; sw < 4; sw++) {
            var spk = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.76, 8), MAT.gold);
            spk.rotation.z = (sw * Math.PI) / 4;
            wheel.add(spk);
          }
          var boss = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.12, 14), MAT.gold);
          boss.rotation.x = Math.PI / 2;
          wheel.add(boss);
          wheel.position.set(0, 0, 0.62);
          gateSpin.add(wheel);
          var wheelB = wheel.clone();
          wheelB.position.set(0, 0, -0.62);
          gateSpin.add(wheelB);
          tagHits(gateSpin, { id: mobCfg.gateHitId || 'm2', pivotId: mobCfg.gatePivotId });
        }
      }

      for (var i = 0; i < (world.blocks || []).length; i++) {
        var b = world.blocks[i];
        var holder = new THREE.Group();
        var meta = { id: b.id, sliderId: b.sliderId || null, pivotId: b.pivotId || null };

        // 莫比乌斯带 / 三叶结表面可行走节点（贴合参数化曲面放置点击热区、表面太阳开关与可开启金色能量拱闸！）
        if (b.mobiusU !== null && b.mobiusU !== undefined && mobCfg && eng && eng.sampleRibbon) {
          var smN = eng.sampleRibbon(world.level, b.mobiusU);
          holder.position.set(smN.pos.x, smN.pos.y, smN.pos.z);
          holder.quaternion.copy(makeMobiusQuat(smN));
          activeRoot.add(holder);

          // 极薄平嵌石板点击块（供玩家直接点击莫比乌斯环任意位置行走！）
          var hitPad = new THREE.Mesh(
            new THREE.BoxGeometry((mobCfg.halfWidth || 0.52) * 1.75, 0.06, 0.96),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.001, depthWrite: false })
          );
          hitPad.position.y = 0.02;
          holder.add(hitPad);

          // 莫比乌斯带表面的细黄铜刻度横纹（提示可踩踏步格）
          if (!b.mobiusGate) {
            var tick = new THREE.Mesh(new THREE.BoxGeometry((mobCfg.halfWidth || 0.52) * 1.55, 0.012, 0.045), MAT.brass);
            tick.position.y = 0.006;
            holder.add(tick);
          }

          // 莫比乌斯带反面/外侧壁上的金色太阳压力开关
          if (b.role === 'switch') {
            addBox(holder, 0.66, 0.024, 0.66, 0, 0.012, 0, MAT.brass);
            var swPlateM = addBox(holder, 0.48, ENVELOPE.SWITCH_H, 0.48, 0, 0.028, 0, MAT.gold);
            switchNodes.push({ block: b, plate: swPlateM, isMobius: true });
          }

          // 莫比乌斯带反面锁闭能量拱闸（踩亮开关前阻挡抄近路，踩亮后优雅收起！）
          if (b.hiddenGroup) {
            var barGrp = new THREE.Group();
            addBox(barGrp, 0.10, 0.86, 0.10, -0.36, 0.43, 0, MAT.gold);
            addBox(barGrp, 0.10, 0.86, 0.10,  0.36, 0.43, 0, MAT.gold);
            addBox(barGrp, 0.82, 0.10, 0.10,  0.00, 0.86, 0, MAT.gold);
            var barField = new THREE.Mesh(
              new THREE.PlaneGeometry(0.64, 0.78),
              new THREE.MeshBasicMaterial({ color: 0xffd86b, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
            );
            barField.position.set(0, 0.42, 0);
            barGrp.add(barField);
            holder.add(barGrp);
            mobiusBarriers.push({ block: b, mesh: barGrp, openMix: b.visible ? 1 : 0 });
          }

          tagHits(holder, meta);
          blockHolders[b.id] = { block: b, holder: holder, hiddenMix: 1, isMobius: true };
          continue;
        }

        if (b.pivotId && pivotGroups[b.pivotId]) {
          var pv0 = pivotMeta[b.pivotId].pv;
          holder.position.set(b.baseX - pv0.cx, b.baseY - (pv0.cy || 0), b.baseZ - pv0.cz);
          pivotGroups[b.pivotId].add(holder);
        } else {
          holder.position.set(b.vx, b.vy, b.vz);
          activeRoot.add(holder);
        }

        // 绘制滑块细黄铜导轨（仅绘制一次，居中穿过滑块行程，宽 0.14 绝不与邻居碰撞）
        if (b.sliderId && sliderMap[b.sliderId] && !sliderRailDrawn[b.id]) {
          sliderRailDrawn[b.id] = true;
          var sl = sliderMap[b.sliderId];
          var ax = b.sliderAxis || sl.axis;
          var dir = b.sliderDir !== undefined ? b.sliderDir : 1;
          var spanLen = Math.abs(sl.max - sl.min) + 1.05;
          var midStep = (sl.min + sl.max) * 0.5 * dir;
          if (b.v4Style === 'slidingArch' && (ax === 'x' || ax === 'z')) {
            // V4 概念图同款：精致圆柱双黄铜横梁滑轨，居中穿过拱桥半圆腹洞！
            var railGrp = new THREE.Group();
            [-0.14, 0.14].forEach(function (rOff) {
              var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, spanLen, 12), MAT.brass);
              if (ax === 'x') { bar.rotation.z = Math.PI / 2; bar.position.set(0, -0.32, rOff); }
              else { bar.rotation.x = Math.PI / 2; bar.position.set(rOff, -0.32, 0); }
              bar.castShadow = true;
              railGrp.add(bar);
            });
            railGrp.position.set(
              b.baseX + (ax === 'x' ? midStep : 0),
              b.baseY,
              b.baseZ + (ax === 'z' ? midStep : 0)
            );
            activeRoot.add(railGrp);
          } else {
            var railGeo = ax === 'y'
              ? new THREE.BoxGeometry(0.14, spanLen, 0.14)
              : (ax === 'x' ? new THREE.BoxGeometry(spanLen, 0.12, 0.14) : new THREE.BoxGeometry(0.14, 0.12, spanLen));
            var rail = new THREE.Mesh(railGeo, MAT.brass);
            var wfRail = b.walkFace || 'top';
            var railOffX = wfRail === 'right' ? -0.42 : (wfRail === 'left' ? 0.42 : 0);
            var railOffY = (ax === 'y' || wfRail === 'right' || wfRail === 'left' || wfRail === 'front' || wfRail === 'back') ? 0 : (wfRail === 'bottom' ? 0.42 : -0.42);
            var railOffZ = wfRail === 'front' ? -0.42 : (wfRail === 'back' ? 0.42 : 0);
            rail.position.set(
              b.baseX + (ax === 'x' ? midStep : railOffX),
              b.baseY + (ax === 'y' ? midStep : railOffY),
              b.baseZ + (ax === 'z' ? midStep : railOffZ)
            );
            activeRoot.add(rail);
          }
        }

        var cm = getColorMats(b.color);
        var visual = null;
        var hasCustomSwitch = false;

        if (b.v4Style) {
          visual = buildV4BlockVisual(b, v4Ctx);
          if (visual) {
            holder.add(visual);
            if (b.role === 'goal') goalNodes.push(visual);
            if (b.role === 'portal') portalNodes.push({ block: b, mesh: visual });
            if (visual.userData && visual.userData.customSwitchPlate) {
              switchNodes.push({ block: b, plate: visual.userData.customSwitchPlate, isCustomSun: true });
              hasCustomSwitch = true;
            }
          }
        }

        if (!visual && b.role === 'goal') {
          visual = buildGoalPavilion();
          holder.add(visual);
          goalNodes.push(visual);
        } else if (!visual && b.role === 'portal') {
          visual = buildPortalBlock(b);
          holder.add(visual);
          portalNodes.push({ block: b, mesh: visual });
        } else if (!visual && (b.role === 'slider' || b.sliderId)) {
          var slAxis = b.sliderAxis || (sliderMap[b.sliderId] && sliderMap[b.sliderId].axis) || 'y';
          visual = buildSliderBlock(slAxis, b.walkFace || 'top');
          holder.add(visual);
        } else if (!visual && (b.role === 'pivot' || b.pivotId)) {
          var pvDef = pivotMeta[b.pivotId] && pivotMeta[b.pivotId].pv;
          var isHub = pvDef && (b.baseX === pvDef.cx && b.baseY === (pvDef.cy || 0) && b.baseZ === pvDef.cz);
          visual = buildPivotBlock(isHub, pvDef ? pvDef.axis : 'y', b.mobiusDual, Boolean(b.origami || (pvDef && pvDef.origami)), b.walkFace || 'top');
          holder.add(visual);
        } else if (!visual && b.stairDir) {
          visual = b.escherStair ? buildEscherDualStair(cm.side, cm.top, b.stairDir) : buildStairBlock(cm.side, cm.top, b.stairDir);
          holder.add(visual);
        } else if (!visual && b.decorStyle === 'colonnade') {
          visual = buildArchPillar(cm.side, cm.top);
          holder.add(visual);
        } else if (!visual && b.decorStyle === 'window') {
          visual = buildWindowBlock(cm.side, cm.top);
          holder.add(visual);
        } else if (!visual) {
          // 模块 01：严格 0.994 柔圆基础方块
          addBox(holder, ENVELOPE.STATIC, 0.90, ENVELOPE.STATIC, 0, -0.05, 0, cm.side);
          addBox(holder, ENVELOPE.STATIC, 0.10, ENVELOPE.STATIC, 0, 0.45, 0, cm.top);
        }

        // 模块 07：平嵌起点金色魔法阵（polygonOffset 零闪面）
        if (b.role === 'start') {
          var rMat = new THREE.MeshBasicMaterial({ map: texRune, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
          var rMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.86), rMat);
          rMesh.rotation.x = -Math.PI / 2;
          rMesh.position.y = 0.503;
          holder.add(rMesh);
          runeMeshes.push(rMesh);
        }

        // 可选：彭罗斯不可能三角平嵌鎏金引导线（不阻挡任何走道，225° 严丝合缝闭合！）
        if (b.penroseLine) {
          addPenroseInlayLines(holder, b.penroseLine);
        }

        // 模块 12：平嵌太阳压力开关（高 0.032，自动适配全 6 面重力墙与倒影底面！）
        if (b.role === 'switch' && !hasCustomSwitch) {
          var swWf = b.walkFace || 'top';
          var swMount = new THREE.Group();
          if (swWf === 'bottom') swMount.rotation.x = Math.PI;
          else if (swWf === 'right') swMount.rotation.z = -Math.PI / 2;
          else if (swWf === 'left') swMount.rotation.z = Math.PI / 2;
          else if (swWf === 'front') swMount.rotation.x = Math.PI / 2;
          else if (swWf === 'back') swMount.rotation.x = -Math.PI / 2;
          holder.add(swMount);
          addBox(swMount, 0.64, 0.020, 0.64, 0, 0.506, 0, MAT.brass);
          var swPlate = addBox(swMount, 0.48, ENVELOPE.SWITCH_H, 0.48, 0, 0.520, 0, MAT.gold);
          switchNodes.push({ block: b, plate: swPlate, isMounted: true });
        }

        // 模块 17：反重力倒置浮墩（受 4D 占用图严格检验：下方 1~2 格完全净空才生成，零穿模！）
        if (b.pointedBase && !b.sliderId && !b.pivotId) {
          if (!occ.isAnyOccupied(b.baseX, b.baseY - 1, b.baseZ) && !occ.isAnyOccupied(b.baseX, b.baseY - 2, b.baseZ)) {
            holder.add(buildInvertedSpire());
          }
        }

        // 模块 16：极薄 2D/3D 折叠鎏金框（装饰在非阻挡非移动的关键平台后缘，且确认上方净空）
        if (b.id === 'm0' && !occ.isAnyOccupied(b.baseX, b.baseY + 1, b.baseZ)) {
          var gFrame = new THREE.Group();
          gFrame.position.set(0, 0.50, -0.40);
          addBox(gFrame, 0.06, 0.92, 0.06, -0.34, 0.46, 0, MAT.gold);
          addBox(gFrame, 0.06, 0.92, 0.06,  0.34, 0.46, 0, MAT.gold);
          addBox(gFrame, 0.74, 0.06, 0.06,  0.00, 0.92, 0, MAT.gold);
          addBox(gFrame, 0.58, 0.04, 0.04,  0.00, 0.80, 0, MAT.brass);
          holder.add(gFrame);
        }

        // 模块 01 补全地面支撑墩（仅非浮空且非悬空不可能几何体横梁时补 1 格短承柱，杜绝填堵彭罗斯三角中空窗！）
        if (!b.noPillar && !b.pointedBase && !b.sliderId && !b.pivotId && !b.hiddenGroup && !b.stairDir && b.role !== 'goal') {
          if (!occ.isAnyOccupied(b.baseX, b.baseY - 1, b.baseZ)) {
            addBox(holder, 0.86, 0.94, 0.86, 0, -0.97, 0, cm.side);
          }
        }

        tagHits(holder, meta);

        // V4 参数化附挂悬浮切面岩岛（加在 tagHits 之后，绝不抢占点击热区，且自动随 winGroups 合拢复原！）
        if (b.v4Cfg && b.v4Cfg.island) {
          holder.add(buildFacetedIsland(v4Ctx, b.v4Cfg.island));
        }

        blockHolders[b.id] = { block: b, holder: holder, hiddenMix: b.visible ? 1 : 0 };
      }

      var framing = computeAutoFraming(activeRoot);
      if (world.level && world.level.frustumScale) {
        framing.frustumCfg.slim *= world.level.frustumScale;
        framing.frustumCfg.mid *= world.level.frustumScale;
        framing.frustumCfg.wide *= world.level.frustumScale;
      }
      // 可选：在净空坐标放置真 3D 等距不可能几何体雕塑（彭罗斯三角 / 埃舍尔不可能方环），自动校验 4D 占用表绝不穿模！
      var paradoxSculpts = [];
      var pDecos = (world.level && world.level.paradoxDecos) || [];
      for (var pdi = 0; pdi < pDecos.length; pdi++) {
        var pd = pDecos[pdi];
        if (occ.isAnyOccupied(pd.x, pd.y, pd.z)) continue;
        var pObj = pd.kind === 'tribar' ? buildPenroseTribar(pd.scale || 0.36) : buildImpossibleSquare(pd.scale || 0.34);
        pObj.position.set(pd.x, pd.y, pd.z);
        if (pd.rotY) pObj.rotation.y = pd.rotY;
        activeRoot.add(pObj);
        paradoxSculpts.push({ mesh: pObj, baseY: pd.y, bob: pd.bob !== false, phase: pdi * 1.7 });
      }

      center3D.copy(framing.center3D);
      activeNodes = {
        framing: framing,
        pivotMeta: pivotMeta,
        blockHolders: blockHolders,
        portalNodes: portalNodes,
        switchNodes: switchNodes,
        goalNodes: goalNodes,
        runeMeshes: runeMeshes,
        mobiusBarriers: mobiusBarriers,
        mirrorWater: mirrorWater,
        shrineBoxNode: shrineBoxNode,
        waterfallNode: waterfallNode,
        paradoxSculpts: paradoxSculpts,
        occ: occ
      };
      applyFrustum(lastW, lastH);
      return activeNodes;
    }

    function applyFrustum(w, h) {
      if (!activeNodes || activeNodes.model) return;
      var aspect = w / Math.max(1, h);
      var cfg = activeNodes.framing.frustumCfg;
      frustumSize = aspect < 0.65 ? cfg.slim : (aspect < 0.9 ? cfg.mid : cfg.wide);
    }

    // -----------------------------------------------------------------------
    // 表面法线平滑四元数（支持 90° 侧壁行走与莫比乌斯翻面零穿墙）
    // -----------------------------------------------------------------------
    var FACE_QUATS = {
      top:    new THREE.Quaternion(),
      right:  new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)),
      left:   new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0,  Math.PI / 2)),
      front:  new THREE.Quaternion().setFromEuler(new THREE.Euler( Math.PI / 2, 0, 0)),
      back:   new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
      bottom: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0))
    };

    var wizAnim = {
      lastT: null, runBlend: 0, phase: 0, yaw: -Math.PI * 0.72, hasYaw: false,
      scarfPhase: 0, turnBank: 0, stopSquash: 0, stopSquashVel: 0,
      wasRunning: false, lastStepIdx: -1, lastPos: new THREE.Vector3()
    };

    function resize(width, height, dpr) {
      if (!width || !height) return;
      var effDpr = Math.min(maxDprCap, dpr || 2);
      if (width !== lastW || height !== lastH || effDpr !== lastDpr) {
        lastW = width; lastH = height; lastDpr = effDpr;
        renderer.setPixelRatio(effDpr);
        renderer.setSize(width, height, false);
        applyFrustum(width, height);
      }
    }

    function syncWorld(world, eng, width, height, dpr, time, camExtra) {
      if (!world) return false;
      eng = getGeoEngine(eng);
      if (activeWorldRef !== world) {
        activeWorldRef = world;
        wizAnim.runBlend = 0; wizAnim.hasYaw = false; wizAnim.yaw = -Math.PI * 0.72;
        wizAnim.turnBank = 0; wizAnim.stopSquash = 0; wizAnim.stopSquashVel = 0;
        wizAnim.wasRunning = false; wizAnim.lastStepIdx = -1;
        buildSceneForWorld(world, eng);
      }
      resize(width, height, dpr);

      var tSec = (time || 0) * 0.001;
      var dt = wizAnim.lastT !== null ? Math.max(0.001, Math.min(0.05, tSec - wizAnim.lastT)) : 0.016;
      wizAnim.lastT = tSec;

      // 1. 同步 3D X/Y/Z 轴转轮 / 折纸翻板 / 参数化曲面切线闸门平滑旋转
      var pk;
      for (pk in activeNodes.pivotMeta) {
        var pm = activeNodes.pivotMeta[pk];
        var targetRot = pm.pv.rot || 0;
        var diff = targetRot - pm.smoothRot;
        while (diff < -2) diff += 4;
        while (diff > 2) diff -= 4;
        if (!pm.pv.toggleRots && diff < 0 && targetRot === 0) diff += 4;
        pm.smoothRot += diff * Math.min(1, dt * 11.0);
        var rad = pm.smoothRot * (Math.PI * 0.5);
        if (pm.isTangentGate) {
          pm.grp.rotation.set(0, 0, rad);
        } else {
          var ax = pm.pv.axis || 'y';
          if (ax === 'x') pm.grp.rotation.set(rad, 0, 0);
          else if (ax === 'z') pm.grp.rotation.set(0, 0, -rad);
          else pm.grp.rotation.set(0, -rad, 0);
        }
      }

      // 2. 同步滑块、显隐桥与通关合拢复原偏移
      var winMix = 0;
      if (world.won) {
        var wEl = world.winElapsed !== undefined ? world.winElapsed : (2.65 - (world.celebrateTimer || 0));
        var wu = Math.max(0, Math.min(1, (wEl - 0.22) / 1.45));
        winMix = wu < 0.5 ? (4 * wu * wu * wu) : (1 - Math.pow(-2 * wu + 2, 3) * 0.5);
      }
      var winOffById = {};
      var goalWinOff = { x: 0, y: 0, z: 0 };
      var wGrps = (world.level && world.level.winGroups) || [];
      if (winMix > 0 && wGrps.length) {
        var wLift = Math.sin(winMix * Math.PI) * 0.16;
        for (var wgi = 0; wgi < wGrps.length; wgi++) {
          var wg = wGrps[wgi];
          var ox = wg.delta[0] * winMix, oy = wg.delta[1] * winMix + wLift, oz = wg.delta[2] * winMix;
          for (var wbi = 0; wbi < wg.ids.length; wbi++) winOffById[wg.ids[wbi]] = { x: ox, y: oy, z: oz };
          if (wg.hasGoal) { goalWinOff.x = ox; goalWinOff.y = oy; goalWinOff.z = oz; }
        }
      }

      var blockById = {};
      for (var bi = 0; bi < world.blocks.length; bi++) {
        var blk = world.blocks[bi];
        blockById[blk.id] = blk;
        var bh = activeNodes.blockHolders[blk.id];
        if (!bh || bh.isMobius) continue;
        if (!blk.pivotId) {
          var wo = winOffById[blk.id];
          bh.holder.position.set(blk.vx + (wo ? wo.x : 0), blk.vy + (wo ? wo.y : 0), blk.vz + (wo ? wo.z : 0));
        }
        if (blk.hiddenGroup) {
          bh.hiddenMix += ((blk.visible ? 1 : 0) - bh.hiddenMix) * Math.min(1, dt * 10);
          bh.holder.visible = blk.visible || bh.hiddenMix > 0.02;
          bh.holder.scale.setScalar(0.65 + 0.35 * bh.hiddenMix);
        } else if (blk.needPivotRot && eng && eng.isBlockStateActive) {
          var stAct = eng.isBlockStateActive(world, blk);
          bh.hiddenMix += ((stAct ? 1 : 0) - bh.hiddenMix) * Math.min(1, dt * 10);
          bh.holder.visible = stAct || bh.hiddenMix > 0.02;
          bh.holder.scale.setScalar(0.35 + 0.65 * bh.hiddenMix);
        } else {
          bh.holder.visible = blk.visible !== false;
        }
      }

      // 2.5 同步莫比乌斯带表面能量拱闸（踩亮开关后优雅收缩消失！）
      for (var mbi = 0; mbi < (activeNodes.mobiusBarriers || []).length; mbi++) {
        var mb = activeNodes.mobiusBarriers[mbi];
        var isOpen = Boolean(mb.block.visible);
        mb.openMix += ((isOpen ? 1 : 0) - mb.openMix) * Math.min(1, dt * 8.0);
        mb.mesh.visible = mb.openMix < 0.98;
        mb.mesh.scale.set(1, Math.max(0.02, 1 - mb.openMix), 1);
      }

      // 2.6 同步碑谷「旋转神殿匣」四面墙瓣 90° 绽放动画
      if (activeNodes.shrineBoxNode) {
        var sbU = activeNodes.shrineBoxNode.userData;
        var pvBox = activeNodes.pivotMeta[sbU.pivotId] && activeNodes.pivotMeta[sbU.pivotId].pv;
        var wantOpen = pvBox && pvBox.rot === 1 ? 1 : 0;
        sbU.openMix += (wantOpen - sbU.openMix) * Math.min(1, dt * 7.5);
        var ang = sbU.openMix * (Math.PI * 0.5);
        sbU.wallPivots.forEach(function (wp) {
          if (wp.dir === 'east') wp.piv.rotation.z = -ang;
          else if (wp.dir === 'west') wp.piv.rotation.z = ang;
          else if (wp.dir === 'south') wp.piv.rotation.x = ang;
          else wp.piv.rotation.x = -ang;
        });
        sbU.crank.rotation.z = sbU.openMix * Math.PI;
      }

      // 2.7 同步碑谷「埃舍尔不可能瀑布」永动水流与旋转水车
      if (activeNodes.waterfallNode) {
        var wfU = activeNodes.waterfallNode.userData;
        wfU.wheel.rotation.x = tSec * 2.1;
        var spSc = 0.88 + Math.sin(tSec * 4.5) * 0.14;
        wfU.splashRing.scale.set(spSc, spSc, 1);
        for (var wbi = 0; wbi < wfU.beads.length; wbi++) {
          var bd = wfU.beads[wbi];
          var uLoop = (bd.phase + tSec * 0.22) % 1.0;
          if (uLoop < 0.38) {
            // 下层水渠：(-5, 0.53, 1) -> (0, 0.53, 1)
            var t1 = uLoop / 0.38;
            bd.mesh.position.set(-5.0 + t1 * 5.0, 0.53, 1.0);
          } else if (uLoop < 0.72) {
            // 225° 视错觉跃迁至上层水渠：(-5, 4.53, -3) -> (-5, 4.53, 1)
            var t2 = (uLoop - 0.38) / 0.34;
            bd.mesh.position.set(-5.0, 4.53, -3.0 + t2 * 4.0);
          } else {
            // 垂直倾泻瀑布：(-5.52, 4.46, 1) -> (-5.52, 0.45, 1)
            var t3 = (uLoop - 0.72) / 0.28;
            bd.mesh.position.set(-5.52, 4.46 - t3 * 4.0, 1.0);
          }
        }
      }

      // 3. 同步开关、水面波纹与多组传送门（含休眠门点亮动效）
      if (activeNodes.mirrorWater && activeNodes.mirrorWater.userData.ripples) {
        activeNodes.mirrorWater.userData.ripples.forEach(function (rp) {
          var sc = 1 + Math.sin(tSec * 1.4 + rp.phase) * 0.04;
          rp.mesh.scale.set(sc, sc, 1);
        });
      }
      for (var swi = 0; swi < activeNodes.switchNodes.length; swi++) {
        var sn = activeNodes.switchNodes[swi];
        var active = Boolean(world.triggeredGroups && world.triggeredGroups[sn.block.switchGroup || 'default']);
        if (sn.isMobius) {
          sn.plate.position.y = active ? 0.014 : 0.028;
        } else if (sn.isCustomSun) {
          sn.plate.position.y = active ? 0.514 : 0.528;
        } else {
          sn.plate.position.y = active ? 0.506 : 0.520;
        }
        sn.plate.material = active ? MAT.goldDone : MAT.gold;
      }
      for (var pti = 0; pti < activeNodes.portalNodes.length; pti++) {
        var pn = activeNodes.portalNodes[pti];
        var unlocked = eng && eng.isPortalUnlocked ? eng.isPortalUnlocked(world, pn.block) : true;
        pn.mesh.userData.portalCore.material = unlocked ? pn.mesh.userData.portalActiveMat : MAT.portalOff;
        if (pn.mesh.userData.portalCrest) {
          pn.mesh.userData.portalCrest.rotation.y = tSec * (unlocked ? 1.8 : 0.25);
          pn.mesh.userData.portalCrest.visible = true;
        }
        if (pn.mesh.userData.portalGlow) {
          pn.mesh.userData.portalGlow.visible = unlocked;
          pn.mesh.userData.portalGlow.material.opacity = 0.50 + Math.sin(tSec * 3.4 + pti) * 0.18;
        }
      }
      for (var gi = 0; gi < activeNodes.goalNodes.length; gi++) {
        var gn = activeNodes.goalNodes[gi];
        gn.userData.starRig.position.y = gn.userData.starBaseY + Math.sin(tSec * 2.2) * 0.07;
        gn.userData.starMesh.lookAt(camera.position);
        gn.userData.halo.lookAt(camera.position);
      }
      for (var ri = 0; ri < activeNodes.runeMeshes.length; ri++) {
        activeNodes.runeMeshes[ri].rotation.z = tSec * 0.28;
      }
      for (var psi = 0; psi < (activeNodes.paradoxSculpts || []).length; psi++) {
        var psObj = activeNodes.paradoxSculpts[psi];
        if (psObj.bob) psObj.mesh.position.y = psObj.baseY + Math.sin(tSec * 1.4 + psObj.phase) * 0.08;
      }

      // 4. 同步小巫师（含 3D 莫比乌斯转轮跟转、法线贴面、丝滑跑动四肢摆动）
      var p = world.playerPos || { x: 0, y: 1.5, z: 0 };
      var seg = world.walkSeg || null;
      var isPortal = Boolean(seg && seg.isPortal);
      var isRunning = Boolean(seg && !isPortal);

      // 若小巫师稳站在正在旋转的 X/Y/Z 转轴块上，实时读取该块在世界空间的精确锚点与朝向，零穿模跟转！
      var wizWorldPos = new THREE.Vector3(p.x, p.y, p.z);
      var wizUpVec = new THREE.Vector3(0, 1, 0);
      if (world.playerFace === 'bottom') wizUpVec.set(0, -1, 0);
      else if (world.playerFace === 'right') wizUpVec.set(1, 0, 0);
      else if (world.playerFace === 'left') wizUpVec.set(-1, 0, 0);
      else if (world.playerFace === 'front') wizUpVec.set(0, 0, 1);
      else if (world.playerFace === 'back') wizUpVec.set(0, 0, -1);
      var targetFaceQuat = (FACE_QUATS[world.playerFace || 'top'] || FACE_QUATS.top).clone();
      var usingFull3DBasis = Boolean(world.playerNormal || (world.level && (world.level.mobius || world.level.trefoil)));

      if (usingFull3DBasis) {
        if (world.playerNormal) {
          wizUpVec.set(world.playerNormal.x, world.playerNormal.y, world.playerNormal.z).normalize();
        }
        // 构造连续 3D Frenet 正交基底（零万向节奇异点，平地/侧壁/倒悬莫比乌斯带全程无缝丝滑！）
        var fwdVec = new THREE.Vector3(Math.sin(wizAnim.yaw), 0, Math.cos(wizAnim.yaw));
        if (world.playerMoveDir) {
          fwdVec.set(world.playerMoveDir.x, world.playerMoveDir.y, world.playerMoveDir.z);
        }
        fwdVec.addScaledVector(wizUpVec, -fwdVec.dot(wizUpVec));
        if (fwdVec.lengthSq() < 1e-4) {
          fwdVec.set(0, 0, 1);
          fwdVec.addScaledVector(wizUpVec, -fwdVec.dot(wizUpVec));
          if (fwdVec.lengthSq() < 1e-4) fwdVec.set(1, 0, 0);
        }
        fwdVec.normalize();
        if (Math.hypot(fwdVec.x, fwdVec.z) > 0.25) {
          wizAnim.yaw = Math.atan2(fwdVec.x, fwdVec.z);
        }
        var rightVec = new THREE.Vector3().crossVectors(wizUpVec, fwdVec).normalize();
        var basisM = new THREE.Matrix4().makeBasis(rightVec, wizUpVec, fwdVec);
        targetFaceQuat.setFromRotationMatrix(basisM);
      }

      if (!seg) {
        var standBlk = blockById[world.playerBlockId];
        if (standBlk && standBlk.pivotId && !standBlk.mobiusGate && activeNodes.blockHolders[standBlk.id]) {
          var sh = activeNodes.blockHolders[standBlk.id].holder;
          sh.updateMatrixWorld(true);
          var localAnchor = new THREE.Vector3(
            standBlk.walkFace === 'right' ? 0.50 : (standBlk.walkFace === 'left' ? -0.50 : 0),
            standBlk.walkFace === 'bottom' ? -0.50 : (standBlk.walkFace === 'top' ? 0.50 : 0),
            standBlk.walkFace === 'front' ? 0.50 : (standBlk.walkFace === 'back' ? -0.50 : 0)
          );
          if (standBlk.mobiusDual && standBlk.walkFace === 'top') {
            var pvM = activeNodes.pivotMeta[standBlk.pivotId];
            var curR = pvM ? ((pvM.pv.rot % 4) + 4) % 4 : 0;
            if (curR === 2) localAnchor.set(0, -0.50, 0);
          }
          sh.localToWorld(localAnchor);
          wizWorldPos.copy(localAnchor);
        }
      }

      var yawVel = 0;
      if (seg && !isPortal && !seg.isIllusion && !usingFull3DBasis) {
        var aB = blockById[seg.fromId], bB = blockById[seg.toId];
        if (aB && bB) {
          var wdx = bB.vx - aB.vx, wdz = bB.vz - aB.vz;
          if (Math.hypot(wdx, wdz) > 0.01) {
            var wantY = Math.atan2(wdx, wdz);
            if (!wizAnim.hasYaw) { wizAnim.yaw = wantY; wizAnim.hasYaw = true; }
            else {
              var dyaw = wantY - wizAnim.yaw;
              while (dyaw > Math.PI) dyaw -= Math.PI * 2;
              while (dyaw < -Math.PI) dyaw += Math.PI * 2;
              var stepYaw = dyaw * Math.min(1, dt * 15.5);
              wizAnim.yaw += stepYaw;
              yawVel = stepYaw / Math.max(0.008, dt);
            }
          }
        }
      }

      // 落地弹性压扁回弹弹簧（停步/跳落时 Q 弹生动，零木偶急停感！）
      if (wizAnim.wasRunning && !isRunning) {
        wizAnim.stopSquashVel = -2.8;
        spawnWizardDust(wizWorldPos, wizUpVec, null, 2);
      }
      wizAnim.wasRunning = isRunning;
      var kSpr = 95.0, cDamp = 12.5;
      wizAnim.stopSquashVel += (-kSpr * wizAnim.stopSquash - cDamp * wizAnim.stopSquashVel) * dt;
      wizAnim.stopSquash += wizAnim.stopSquashVel * dt;
      wizAnim.stopSquash = Math.max(-0.22, Math.min(0.22, wizAnim.stopSquash));

      // 转弯侧倾压弯惯性
      var targetBank = Math.max(-0.34, Math.min(0.34, -yawVel * 0.055));
      wizAnim.turnBank += (targetBank - wizAnim.turnBank) * Math.min(1, dt * 11.0);

      wizAnim.runBlend += ((isRunning ? 1 : 0) - wizAnim.runBlend) * Math.min(1, dt * 14.5);
      var rb = wizAnim.runBlend;
      if (isRunning) wizAnim.phase += dt * 17.5;
      else if (rb > 0.01) wizAnim.phase += dt * 8.5 * rb;

      // 每踏出一步自动喷出轻盈脚步尘团/星屑
      if (isRunning) {
        var curStepIdx = Math.floor(wizAnim.phase / Math.PI);
        if (curStepIdx !== wizAnim.lastStepIdx) {
          wizAnim.lastStepIdx = curStepIdx;
          var moveDirV = new THREE.Vector3(Math.sin(wizAnim.yaw), 0, Math.cos(wizAnim.yaw));
          spawnWizardDust(wizWorldPos, wizUpVec, moveDirV, 1);
        }
      }

      var stride = Math.sin(wizAnim.phase);
      var bounce = Math.abs(Math.sin(wizAnim.phase));
      // 轻快弹性小跳步（明显弹跳弧线 + 奔跑运动感！）
      var runHop = Math.pow(bounce, 0.82) * 0.19 * rb;
      var manualJump = 0, jumpAir = 0;
      if (world.playerJumpT > 0) {
        var jSin = Math.sin(world.playerJumpT * Math.PI);
        var pr = Math.max(0.18, Math.min(1.0, (world.playerJumpPeak || 12) / 36));
        manualJump = jSin * 0.46 * pr;
        jumpAir = jSin * pr;
      }
      var pScale = 1.0, pLift = 0;
      if (isPortal) {
        var wt = Math.max(0, Math.min(1, seg.t || 0));
        pScale = wt < 0.5 ? Math.max(0.06, 1 - (wt * 2) * (wt * 2)) : (0.06 + 0.94 * Math.sin(((wt - 0.5) * 2) * Math.PI * 0.5));
        pLift = Math.sin(wt * Math.PI) * 0.28;
        wizAnim.yaw += dt * 14.0;
      }

      wizard.position.copy(wizWorldPos);
      if (world.won) {
        wizard.position.x += goalWinOff.x;
        wizard.position.y += goalWinOff.y;
        wizard.position.z += goalWinOff.z;
      }
      var totalHop = Math.max(runHop, manualJump) + pLift;
      wizard.position.addScaledVector(wizUpVec, totalHop);
      wizard.userData.normalRig.quaternion.slerp(targetFaceQuat, Math.min(1, dt * 15.0));
      wizard.userData.yawRig.rotation.y = usingFull3DBasis ? 0 : wizAnim.yaw;

      // 呼吸待机 + 活泼 Q 弹奔跑挤压拉伸 + 前倾冲刺 + 弯道压弯
      var idleBreath = Math.sin(tSec * 2.8) * 0.036 * (1 - rb);
      var idleSway = Math.sin(tSec * 1.65) * 0.038 * (1 - rb);
      var bg = wizard.userData.bodyGrp;
      var baseS = 1.22 * pScale;
      var sy = 1 + idleBreath + (bounce - 0.36) * 0.18 * rb + jumpAir * 0.17 + wizAnim.stopSquash;
      var sxz = 1 / Math.sqrt(Math.max(0.78, sy));
      bg.scale.set(baseS * sxz, baseS * sy, baseS * sxz);
      bg.rotation.x = 0.26 * rb - jumpAir * 0.11 + Math.sin(tSec * 2.8) * 0.025 * (1 - rb);
      bg.rotation.z = stride * 0.135 * rb + wizAnim.turnBank + idleSway;

      // 灵动小短靴迈步 + 宽袖大摆臂（欢呼/跳跃时高举双臂！）
      wizard.userData.leftLeg.rotation.x = stride * 1.08 * rb;
      wizard.userData.rightLeg.rotation.x = -stride * 1.08 * rb;
      var cheer = (world.won ? 0.92 : 0) + jumpAir * 0.78;
      wizard.userData.leftArm.rotation.x = 0.10 - stride * 0.92 * rb + Math.sin(tSec * 2.2) * 0.08 * (1 - rb);
      wizard.userData.rightArm.rotation.x = 0.10 + stride * 0.92 * rb - Math.sin(tSec * 2.2) * 0.08 * (1 - rb);
      wizard.userData.leftArm.rotation.z = -0.52 - 0.16 * rb - cheer * 1.08 + Math.sin(tSec * 2.8) * 0.05 * (1 - rb);
      wizard.userData.rightArm.rotation.z = 0.52 + 0.16 * rb + cheer * 1.08 - Math.sin(tSec * 2.8) * 0.05 * (1 - rb);

      // 好奇四处张望的小脑袋 + 延迟回弹的蓝巫师帽与晃动鹅黄绒球！
      var lookIdle = Math.sin(tSec * 1.15) * 0.24 * (1 - rb);
      var nodIdle = Math.sin(tSec * 2.3) * 0.055 * (1 - rb);
      if (wizard.userData.headGrp) {
        wizard.userData.headGrp.rotation.y = lookIdle - wizAnim.turnBank * 0.6;
        wizard.userData.headGrp.rotation.x = nodIdle - 0.10 * rb;
        wizard.userData.headGrp.rotation.z = Math.sin(tSec * 0.85) * 0.06 * (1 - rb) - stride * 0.07 * rb;
      }
      var hatLag = Math.sin(wizAnim.phase - 0.85);
      wizard.userData.hatGrp.position.y = (wizard.userData.hatBaseY || 0.110) + Math.abs(hatLag) * 0.048 * rb + Math.max(0, -wizAnim.stopSquash) * 0.12;
      wizard.userData.hatGrp.rotation.x = -0.14 - 0.12 * rb + hatLag * 0.09 * rb + Math.sin(tSec * 2.2) * 0.03;
      wizard.userData.hatGrp.rotation.z = hatLag * 0.08 * rb + wizAnim.turnBank * 0.75;
      if (wizard.userData.pom && wizard.userData.pomBase) {
        var pb = wizard.userData.pomBase;
        wizard.userData.pom.position.set(
          pb.x + Math.sin(tSec * 3.8 + wizAnim.phase * 0.6) * (0.015 + 0.032 * rb),
          pb.y + Math.cos(tSec * 4.2 + wizAnim.phase) * (0.012 + 0.038 * rb),
          pb.z
        );
      }

      // 实时顶点行波物理红围巾（待机微风轻摆 -> 奔跑呼呼拉直翻飞 -> 拐弯帅气甩尾！）
      wizAnim.scarfPhase += dt * (4.6 + 11.5 * rb);
      wizard.userData.tail.rotation.y = 1.02 * (1 - 0.72 * rb) + Math.sin(wizAnim.scarfPhase * 0.5) * (0.08 + 0.10 * rb);
      wizard.userData.tail.rotation.x = 0.05 + 0.22 * rb;
      if (wizard.userData.tailGeo) {
        updateFlowingScarfRibbon(wizard.userData.tailGeo, wizAnim.scarfPhase, rb, wizAnim.turnBank * 2.2);
      }

      // 更新脚步轻盈尘团与魔法金星微粒
      for (var dpi = 0; dpi < dustPool.length; dpi++) {
        var dp = dustPool[dpi];
        if (dp.life <= 0) continue;
        dp.life -= dt;
        if (dp.life <= 0) {
          dp.mesh.visible = false;
        } else {
          var fracD = dp.life / dp.maxLife;
          dp.mesh.position.addScaledVector(dp.vel, dt);
          dp.vel.multiplyScalar(Math.pow(0.25, dt));
          var dSc = dp.isSpark ? (0.4 + 0.9 * Math.sin(fracD * Math.PI)) : (0.55 + (1 - fracD) * 0.95);
          dp.mesh.scale.setScalar(dSc);
          if (dp.isSpark) dp.mesh.rotation.y += dt * 8.0;
          dp.mesh.material.opacity = fracD * (dp.isSpark ? 0.88 : 0.62);
        }
      }

      if (world.celebrateTimer > 0) {
        confettiGroup.visible = true;
        var cProg = Math.min(1, Math.max(0, (2.65 - world.celebrateTimer) / 1.55));
        confettiGroup.position.set(wizWorldPos.x + goalWinOff.x, wizWorldPos.y + goalWinOff.y + 0.65, wizWorldPos.z + goalWinOff.z);
        for (var cpi = 0; cpi < confParticles.length; cpi++) {
          var cp = confParticles[cpi];
          var cr = 0.15 + cProg * cp.speed;
          cp.mesh.position.set(Math.cos(cp.angle + cProg) * cr, Math.sin(cProg * Math.PI) * 0.85, Math.sin(cp.angle + cProg) * cr);
          cp.mesh.scale.setScalar(Math.max(0.01, 1 - cProg * 0.72));
        }
      } else {
        confettiGroup.visible = false;
      }

      // 5. 更新正交相机与动态流转柔影（纯垂直经线 180° 翻转：水盘全程水平不侧倾、零奇点、零抖动！）
      var yaw = world.yaw !== undefined ? world.yaw : (Math.PI * 1.25);
      var rawPitch = world.pitch !== undefined ? world.pitch : Math.atan(Math.SQRT1_2);
      var isoP = Math.atan(Math.SQRT1_2);
      var flipMix = (1 - Math.cos(rawPitch - isoP)) * 0.5;
      var pitchOff = (camExtra && camExtra.pitchOffset) || 0;
      var pitch = rawPitch + pitchOff * (1 - 2 * flipMix);
      var zoom = (camExtra && camExtra.zoom) || 1.0;
      var panXpx = (camExtra && camExtra.panX) || 0;
      var panYpx = (camExtra && camExtra.panY) || 0;
      if (activeNodes.model) frustumSize = activeNodes.model.frameHeight(width, height);
      var halfH = (frustumSize / Math.max(0.55, zoom)) * 0.5;
      var aspect = width / Math.max(1, height);
      var halfW = halfH * aspect;
      var worldPerPx = (halfH * 2) / Math.max(1, height);
      var panX = -panXpx * worldPerPx;
      var panY = panYpx * worldPerPx;

      var dist = 34;
      var cp2 = Math.cos(pitch), sp2 = Math.sin(pitch), cy2 = Math.cos(yaw), sy2 = Math.sin(yaw);
      var towardCam = new THREE.Vector3(cp2 * cy2, sp2, cp2 * sy2);
      var upVec = new THREE.Vector3(-sp2 * cy2, cp2, -sp2 * sy2);
      var rightVec = new THREE.Vector3(-sy2, 0, cy2);
      camera.position.copy(center3D).addScaledVector(towardCam, dist);
      camera.up.copy(upVec);
      camera.lookAt(center3D);

      // 半球光与主光源完全绑定到同一条 pitch 曲线，零脱节丝滑过渡
      hemiLight.color.copy(styleHemiSky).lerp(styleHemiGnd, flipMix);
      hemiLight.groundColor.copy(styleHemiGnd).lerp(styleHemiSky, flipMix);
      syncSunToCameraFrame(center3D, rightVec, upVec, towardCam);
      camera.left = -halfW + panX; camera.right = halfW + panX;
      camera.top = halfH + panY; camera.bottom = -halfH + panY;
      camera.updateProjectionMatrix();

      if (activeNodes.model) activeNodes.model.update(tSec);
      return true;
    }

    function syncAndRender(world, eng, width, height, dpr, time, camExtra) {
      if (!syncWorld(world, eng, width, height, dpr, time, camExtra)) return;
      renderer.clear();
      renderer.render(scene, camera);
    }

    var lastBgUploadTime = -1;
    var lastBgYaw = null;
    var lastBgSceneId = null;
    var lastBgSizeKey = '';

    function render(world, state, width, height, dpr, time) {
      var cv = (state && state.camView) || null;
      var camExtra = cv ? {
        zoom: cv.userZoom !== undefined ? (cv.overview ? 0.84 : cv.userZoom) : (cv.zoom || 1.0),
        panX: cv.panX || 0,
        panY: cv.panY || 0,
        pitchOffset: cv.pitchOffset || 0
      } : null;
      var wantStyle = (state && state.styleId) || ((state && state.sceneId === 'anime') ? 'alabaster' : 'dawn');
      if (wantStyle !== currentStyleId) applyStyle(wantStyle);
      if (!syncWorld(world, null, width, height, dpr, time, camExtra)) return;
      renderer.clear();
      if (bgLayer) {
        var curYaw = world ? (world.yaw || 0) : 0;
        var curSceneId = state ? (state.styleId || state.sceneId || 'dawn') : 'dawn';
        var curSizeKey = width + 'x' + height + 'x' + lastDpr;
        var bgDirty = (
          lastBgUploadTime < 0 ||
          curSizeKey !== lastBgSizeKey ||
          curSceneId !== lastBgSceneId ||
          lastBgYaw === null ||
          Math.abs(curYaw - lastBgYaw) > 0.002 ||
          ((time || 0) - lastBgUploadTime) >= 80
        );
        if (bgDirty) {
          lastBgUploadTime = time || 0;
          lastBgYaw = curYaw;
          lastBgSceneId = curSceneId;
          lastBgSizeKey = curSizeKey;
        }
        renderOverlayQuad(bgLayer, opts.bgCanvas, bgCtx2d, !bgDirty);
        renderer.clearDepth();
      }
      renderer.render(scene, camera);
      if (hudLayer) {
        renderer.clearDepth();
        renderOverlayQuad(hudLayer, opts.uiCanvas, hudCtx2d, false);
      }
    }

    function present2DOnly(width, height, dpr) {
      if (!hudLayer) return;
      resize(width, height, dpr);
      renderer.clear();
      renderOverlayQuad(hudLayer, opts.uiCanvas, hudCtx2d, false);
    }

    function dispose() {
      if (activeRoot) {
        if (activeNodes && activeNodes.model && activeNodes.model.dispose) activeNodes.model.dispose();
        disposeTransientScene(activeRoot);
        activeRoot = null;
      }
      for (var gk in geoCache) { try { geoCache[gk].dispose(); } catch (eG) {} }
      for (var mk in MAT) {
        try {
          if (MAT[mk].map) MAT[mk].map.dispose();
          MAT[mk].dispose();
        } catch (eM) {}
      }
      if (texBump) { try { texBump.dispose(); } catch (eT) {} }
      if (texRune) { try { texRune.dispose(); } catch (eT) {} }
      if (texStarGlow) { try { texStarGlow.dispose(); } catch (eT) {} }
      if (bgLayer) { try { bgLayer.tex.dispose(); if (bgLayer.dataTex) bgLayer.dataTex.dispose(); bgLayer.mat.dispose(); } catch (eB) {} }
      if (hudLayer) { try { hudLayer.tex.dispose(); if (hudLayer.dataTex) hudLayer.dataTex.dispose(); hudLayer.mat.dispose(); } catch (eH) {} }
      if (quadGeo) { try { quadGeo.dispose(); } catch (eQ) {} }
      try { renderer.dispose(); } catch (eR) {}
    }

    function hitTestBlock(px, py, world) {
      if (!lastW || !lastH || !activeHits.length) return null;
      var ndc = new THREE.Vector2((px / lastW) * 2 - 1, -(py / lastH) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      var hits = raycaster.intersectObjects(activeHits, false);
      for (var i = 0; i < hits.length; i++) {
        var obj = hits[i].object;
        var vis = true, cur = obj;
        while (cur) { if (!cur.visible) { vis = false; break; } cur = cur.parent; }
        if (!vis) continue;
        var meta = obj.userData.geoMeta;
        if (!meta || !meta.id) continue;
        if (meta.forcePivotId) {
          return { id: '__force_pivot__', pivotId: meta.forcePivotId };
        }
        for (var j = 0; j < world.blocks.length; j++) {
          if (world.blocks[j].id === meta.id && world.blocks[j].visible) return world.blocks[j];
        }
      }
      return null;
    }

    function getSliderScreenAxis(world, sliderId, block) {
      if (!lastW || !lastH || !world) return { x: 1, y: 0 };
      var sl = getGeoEngine().getSliderById(world, sliderId);
      if (!sl) return { x: 1, y: 0 };
      var ax = (block && block.sliderAxis) || sl.axis || 'y';
      var dir = (block && block.sliderDir !== undefined) ? block.sliderDir : 1;
      var bx = block ? block.vx : center3D.x;
      var by = block ? block.vy : center3D.y;
      var bz = block ? block.vz : center3D.z;
      var p0 = new THREE.Vector3(bx, by, bz).project(camera);
      var p1 = new THREE.Vector3(
        bx + (ax === 'x' ? dir : 0),
        by + (ax === 'y' ? dir : 0),
        bz + (ax === 'z' ? dir : 0)
      ).project(camera);
      return {
        x: (p1.x - p0.x) * lastW * 0.5,
        y: -(p1.y - p0.y) * lastH * 0.5
      };
    }

    return {
      ENVELOPE: ENVELOPE,
      STYLE_PRESETS: STYLE_PRESETS,
      STYLE_ORDER: STYLE_ORDER,
      setStyle: applyStyle,
      getStyle: function () { return STYLE_PRESETS[currentStyleId]; },
      syncAndRender: syncAndRender,
      render: render,
      present2DOnly: present2DOnly,
      resize: resize,
      hitTestBlock: hitTestBlock,
      getSliderScreenAxis: getSliderScreenAxis,
      dispose: dispose
    };
  }

  return {
    ENVELOPE: ENVELOPE,
    STYLE_PRESETS: STYLE_PRESETS,
    STYLE_ORDER: STYLE_ORDER,
    PORTAL_STYLES: PORTAL_STYLES,
    isSupported: isSupported,
    buildOccupancyMaps: buildOccupancyMaps,
    createSession: createSession
  };
}
const v4Scene = createV4SceneKit();
export default v4Scene;
export const {
  ENVELOPE, STYLE_PRESETS, STYLE_ORDER, PORTAL_STYLES,
  isSupported, buildOccupancyMaps, createSession
} = v4Scene;
