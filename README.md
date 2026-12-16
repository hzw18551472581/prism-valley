# 《视界几何》Prism Valley (V4)

原生 H5 模块化开发 · 一键打包多端小游戏（H5 / 微信 / 抖音 / 支付宝）· 0 外部 GLB · 参数化软黏土零穿模立体错位解谜游戏。

## 核心特性（阶段 1 已落地）
- **极致轻量多端打包**：`esbuild` + Three.js ESM 按需裁剪 + 无损 GLSL 压缩，整包仅 **~532 KB（Gzip 149 KB）**，相比老项目 5,045 KB 缩减 **89.4%**，单次 `npm run build` 同步输出 `dist/h5`、`dist/wechat`、`dist/douyin`、`dist/alipay`。
- **5 层 4D 防穿模体系**：静态 `0.994` / 滑块 `0.920` / 切角转桥 `0.900` + 自动化 4D 占用图、BFS 最优解与 8/8 消融防捷径验关（`npm run verify`）。
- **4 套实时美术风格**：晨曦莫兰迪、素白烫金馆、暮光星海紫、和风木艺馆，一键实时切换（3D 材质与 2D 天空/HUD 同步响应）。
- **纯净高难体验**：无剧透提示、无合并提醒；通关触发 `winGroups` 城堡合拢复原并支持 360° 拖动欣赏。

## 快速开始

```bash
npm install
npm run verify   # 运行 BFS 求解器 + 4D 零穿模 + 消融防捷径验证
npm run build    # 一键构建 dist/{h5,wechat,douyin,alipay} 并输出体积报告
npm run dev      # 本地预览 H5 (http://127.0.0.1:8770/)
```

完整架构与后续里程碑详见 [MASTER_PLAN.md](./MASTER_PLAN.md)。
