#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const isDev = process.argv.includes('--dev');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function fmtKB(bytes) {
  return (bytes / 1024).toFixed(1) + ' KB';
}

function dirSize(dir) {
  let total = 0;
  for (const name of fs.readdirSync(dir)) {
    const fp = path.join(dir, name);
    const st = fs.statSync(fp);
    total += st.isDirectory() ? dirSize(fp) : st.size;
  }
  return total;
}

// 100% 无损 GLSL 着色器文本压缩（保留全部 # 指令换行，去除注释与冗余缩进）
function minifyGlslText(src) {
  let s = src.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  for (const rawLine of s.split('\n')) {
    const line = rawLine.replace(/\/\/.*$/, '').trim();
    if (!line) continue;
    if (line.startsWith('#')) {
      out.push(line);
    } else {
      out.push(line.replace(/\s+/g, ' '));
    }
  }
  return out.join('\n');
}

// 裁剪 Three.js 中本游戏完全不用的重型子系统（WebXR VR/AR、PMREM 环境贴图烘焙、未使用材质 Shader）
const UNUSED_SHADER_LIBS = new Set([
  'meshlambert.glsl.js',
  'meshmatcap.glsl.js',
  'meshnormal.glsl.js',
  'meshphong.glsl.js',
  'meshtoon.glsl.js',
  'points.glsl.js',
  'linedashed.glsl.js',
  'cube.glsl.js',
  'equirect.glsl.js',
  'backgroundCube.glsl.js',
  'distanceRGBA.glsl.js'
]);

// 仅替换由 #ifdef USE_* 严格保护、且本项目软黏土标准材质完全不启用的扩展着色器段
const UNUSED_SHADER_CHUNKS = new Set([
  'transmission_fragment.glsl.js',
  'transmission_pars_fragment.glsl.js',
  'iridescence_fragment.glsl.js',
  'iridescence_pars_fragment.glsl.js',
  'sheen_pars_fragment.glsl.js',
  'clearcoat_normal_fragment_begin.glsl.js',
  'clearcoat_normal_fragment_maps.glsl.js',
  'clearcoat_pars_fragment.glsl.js',
  'anisotropy_pars_fragment.glsl.js',
  'anisotropy_fragment.glsl.js',
  'cube_uv_reflection_fragment.glsl.js',
  'envmap_physical_pars_fragment.glsl.js',
  'envmap_pars_fragment.glsl.js',
  'envmap_fragment.glsl.js',
  'envmap_pars_vertex.glsl.js',
  'envmap_vertex.glsl.js',
  'morphtarget_pars_vertex.glsl.js',
  'morphtarget_vertex.glsl.js',
  'morphnormal_vertex.glsl.js',
  'morphcolor_vertex.glsl.js',
  'skinning_pars_vertex.glsl.js',
  'skinning_vertex.glsl.js',
  'skinbase_vertex.glsl.js',
  'skinnormal_vertex.glsl.js',
  'clipping_planes_pars_fragment.glsl.js',
  'clipping_planes_fragment.glsl.js',
  'clipping_planes_pars_vertex.glsl.js',
  'clipping_planes_vertex.glsl.js',
  'logdepthbuf_pars_fragment.glsl.js',
  'logdepthbuf_fragment.glsl.js',
  'logdepthbuf_pars_vertex.glsl.js',
  'logdepthbuf_vertex.glsl.js',
  'fog_pars_fragment.glsl.js',
  'fog_fragment.glsl.js',
  'fog_pars_vertex.glsl.js',
  'fog_vertex.glsl.js',
  'batching_pars_vertex.glsl.js',
  'batching_vertex.glsl.js',
  'displacementmap_pars_vertex.glsl.js',
  'displacementmap_vertex.glsl.js',
  'lightmap_pars_fragment.glsl.js',
  'aomap_pars_fragment.glsl.js',
  'aomap_fragment.glsl.js',
  'specularmap_pars_fragment.glsl.js',
  'specularmap_fragment.glsl.js',
  'normalmap_pars_fragment.glsl.js',
  'emissivemap_pars_fragment.glsl.js',
  'emissivemap_fragment.glsl.js',
  'alphamap_pars_fragment.glsl.js',
  'alphamap_fragment.glsl.js'
]);

function threeSlimPlugin() {
  return {
    name: 'three-slim-plugin',
    setup(build) {
      // 1. Stub WebXRManager (VR/AR headset API — unused in H5 & Mini Games)
      build.onLoad({ filter: /three\/src\/renderers\/webxr\/WebXRManager\.js$/ }, () => ({
        contents: `
          export class WebXRManager {
            constructor() { this.enabled = false; this.isPresenting = false; this.cameraAutoUpdate = false; }
            addEventListener() {}
            removeEventListener() {}
            getCamera() { return null; }
            getFoveation() { return undefined; }
            setFoveation() {}
            setAnimationLoop() {}
            updateCamera() {}
            getEnvironmentBlendMode() { return 'opaque'; }
            hasDepthSensing() { return false; }
            getDepthSensingMesh() { return null; }
            dispose() {}
          }
        `,
        loader: 'js'
      }));

      // 2. Stub PMREMGenerator & CubeUVMaps (unused because we use direct OC soft-clay lighting)
      build.onLoad({ filter: /three\/src\/renderers\/webgl\/WebGLCubeUVMaps\.js$/ }, () => ({
        contents: `export function WebGLCubeUVMaps() { return { get(t) { return t; }, dispose() {} }; }`,
        loader: 'js'
      }));
      build.onLoad({ filter: /three\/src\/renderers\/webgl\/WebGLCubeMaps\.js$/ }, () => ({
        contents: `export function WebGLCubeMaps() { return { get(t) { return t; }, dispose() {} }; }`,
        loader: 'js'
      }));

      // 3. Stub unused ShaderLib glsl modules (keep meshbasic / meshphysical / depth / shadow / sprite / background)
      build.onLoad({ filter: /three\/src\/renderers\/shaders\/ShaderLib\/.*\.glsl\.js$/ }, (args) => {
        const base = path.basename(args.path);
        if (UNUSED_SHADER_LIBS.has(base)) {
          return { contents: `export const vertex = ''; export const fragment = '';`, loader: 'js' };
        }
        const raw = fs.readFileSync(args.path, 'utf8');
        const slim = raw.replace(/\/\* glsl \*\/`([\s\S]*?)`/g, (_, glsl) => '`' + minifyGlslText(glsl) + '`');
        return { contents: slim, loader: 'js' };
      });

      // 4. Stub unused #ifdef-guarded ShaderChunks & losslessly minify all remaining chunks
      build.onLoad({ filter: /three\/src\/renderers\/shaders\/ShaderChunk\/.*\.glsl\.js$/ }, (args) => {
        const base = path.basename(args.path);
        if (UNUSED_SHADER_CHUNKS.has(base)) {
          return { contents: `export default '';`, loader: 'js' };
        }
        const raw = fs.readFileSync(args.path, 'utf8');
        const slim = raw.replace(/\/\* glsl \*\/`([\s\S]*?)`/g, (_, glsl) => '`' + minifyGlslText(glsl) + '`');
        return { contents: slim, loader: 'js' };
      });
    }
  };
}

async function run() {
  fs.rmSync(DIST, { recursive: true, force: true });
  const h5Dir = path.join(DIST, 'h5');
  const wxDir = path.join(DIST, 'wechat');
  const dyDir = path.join(DIST, 'douyin');
  const aliDir = path.join(DIST, 'alipay');
  [h5Dir, wxDir, dyDir, aliDir].forEach(ensureDir);

  const bundleOut = path.join(h5Dir, 'game.bundle.js');
  const result = await esbuild.build({
    entryPoints: [path.join(ROOT, 'src/main.js')],
    outfile: bundleOut,
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2018'],
    treeShaking: true,
    minify: !isDev,
    legalComments: 'none',
    metafile: true,
    alias: {
      three: path.join(ROOT, 'node_modules/three/src/Three.js')
    },
    plugins: [threeSlimPlugin()],
    define: {
      'process.env.NODE_ENV': isDev ? '"development"' : '"production"'
    }
  });

  // H5
  fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(h5Dir, 'index.html'));
  // WeChat Mini Game
  fs.copyFileSync(bundleOut, path.join(wxDir, 'game.js'));
  fs.copyFileSync(path.join(ROOT, 'targets/wechat/game.json'), path.join(wxDir, 'game.json'));
  fs.copyFileSync(path.join(ROOT, 'targets/wechat/project.config.json'), path.join(wxDir, 'project.config.json'));
  // Douyin Mini Game
  fs.copyFileSync(bundleOut, path.join(dyDir, 'game.js'));
  fs.copyFileSync(path.join(ROOT, 'targets/douyin/game.json'), path.join(dyDir, 'game.json'));
  fs.copyFileSync(path.join(ROOT, 'targets/douyin/project.config.json'), path.join(dyDir, 'project.config.json'));
  // Alipay Mini Game
  fs.copyFileSync(bundleOut, path.join(aliDir, 'game.js'));
  fs.copyFileSync(path.join(ROOT, 'targets/alipay/game.json'), path.join(aliDir, 'game.json'));

  const rawBuf = fs.readFileSync(bundleOut);
  const gzBuf = zlib.gzipSync(rawBuf, { level: 9 });
  const inputs = result.metafile.inputs;
  let threeBytes = 0;
  let appBytes = 0;
  for (const [k, v] of Object.entries(inputs)) {
    if (k.includes('node_modules/three')) threeBytes += v.bytes;
    else appBytes += v.bytes;
  }

  console.log('\n=== 《视界几何》Prism Valley 多端构建体积报告 ===');
  console.log(`模式: ${isDev ? 'DEV' : 'PRODUCTION (Tree-Shaken + GLSL Minified + Slim Three.js)'}`);
  console.log(`压缩前源码: Three.js 裁剪子集 ${fmtKB(threeBytes)} | 自研代码 ${fmtKB(appBytes)}`);
  console.log(`核心 Bundle (game.bundle.js): ${fmtKB(rawBuf.length)} (Gzip: ${fmtKB(gzBuf.length)})`);
  console.log(`  - dist/h5/     总大小: ${fmtKB(dirSize(h5Dir))}`);
  console.log(`  - dist/wechat/ 总大小: ${fmtKB(dirSize(wxDir))} (微信主包 4096 KB 占比 ${((dirSize(wxDir) / (4096 * 1024)) * 100).toFixed(2)}%)`);
  console.log(`  - dist/douyin/ 总大小: ${fmtKB(dirSize(dyDir))}`);
  console.log(`  - dist/alipay/ 总大小: ${fmtKB(dirSize(aliDir))}`);
  if (!isDev && rawBuf.length <= 500 * 1024) {
    console.log(`[PASS] 包体突破 < 500 KB 目标！相比老项目 5,045 KB 狂减 ${((1 - rawBuf.length / (5045 * 1024)) * 100).toFixed(1)}%！`);
  } else if (!isDev) {
    console.log(`[INFO] 相比老项目 5,045 KB 已缩减 ${((1 - rawBuf.length / (5045 * 1024)) * 100).toFixed(1)}%。`);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
