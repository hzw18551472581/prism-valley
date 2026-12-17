// ============================================================================
// 《视界几何》V4 极简碑谷风 Canvas 2D 天空与 HUD（轻量 ~9KB，全端一致）
// ============================================================================
function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawSoftCloudPuff(ctx, cx, cy, rx, ry, topCol, midCol, shadowCol) {
  // 蓬松多层径向渐变云团（零硬圆轮廓，营造 OC 渲染体积云海与景深雾感！）
  const g = ctx.createRadialGradient(cx - rx * 0.14, cy - ry * 0.28, rx * 0.06, cx, cy + ry * 0.10, Math.max(rx, ry));
  g.addColorStop(0.0, topCol);
  g.addColorStop(0.46, midCol);
  g.addColorStop(0.78, shadowCol);
  g.addColorStop(1.0, 'rgba(255, 248, 240, 0)');
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSkyBackground(ctx, width, height, stylePreset, yaw, timeMs) {
  const sky = (stylePreset && stylePreset.sky) || ['#82c0ea', '#bfe2f6', '#f8e6d4', '#fff7ea'];
  const isDark = Boolean(stylePreset && stylePreset.stars);
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0.0, sky[0]);
  g.addColorStop(0.36, sky[1]);
  g.addColorStop(0.70, sky[2]);
  g.addColorStop(1.0, sky[3]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  const t = (timeMs || 0) * 0.00014;
  const parX = ((yaw || 0) / (Math.PI * 2)) * 84;

  // 暮光星海风格星点
  if (isDark) {
    ctx.fillStyle = 'rgba(255, 246, 224, 0.72)';
    for (let i = 0; i < 42; i++) {
      const sx = (((i * 97.3) % 1) * width + parX * 0.25 + width) % width;
      const sy = ((i * 53.7) % 1) * height * 0.50;
      const r = 0.8 + (i % 3) * 0.65;
      ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 9 + i));
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 左上清晨暖阳光晕（与 3D 左上主光源方位完全同源！）
  const sunX = width * 0.22;
  const sunY = height * 0.15;
  const sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, Math.min(width, height) * 0.52);
  sg.addColorStop(0, (stylePreset && stylePreset.sunTint) || 'rgba(255, 252, 236, 0.90)');
  sg.addColorStop(0.35, isDark ? 'rgba(235, 210, 255, 0.22)' : 'rgba(255, 242, 212, 0.34)');
  sg.addColorStop(1, 'rgba(255, 244, 218, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, width, height * 0.65);

  // 多层体积清晨云海（亮白受光云顶 + 暖杏桃云腹对比，立体翻涌包裹浮岛底岩！）
  const topC = isDark ? 'rgba(246, 232, 255, 0.52)' : 'rgba(255, 254, 250, 0.96)';
  const midC = isDark ? 'rgba(196, 166, 222, 0.40)' : 'rgba(248, 229, 210, 0.78)';
  const shdC = isDark ? 'rgba(116, 88, 164, 0.34)' : 'rgba(222, 186, 160, 0.56)';

  const spanW = width + 260;
  // 1. 高空丝絮薄云
  const highClouds = [
    { x: 0.16, y: 0.24, rx: 110, ry: 42, sp: 0.45 },
    { x: 0.78, y: 0.29, rx: 135, ry: 48, sp: 0.35 },
    { x: 0.48, y: 0.38, rx: 120, ry: 44, sp: 0.28 }
  ];
  ctx.save();
  ctx.globalAlpha = 0.48;
  for (let i = 0; i < highClouds.length; i++) {
    const c = highClouds[i];
    const cx = (((c.x * width + t * 28 * c.sp - parX * c.sp) % spanW) + spanW) % spanW - 130;
    drawSoftCloudPuff(ctx, cx, c.y * height, c.rx, c.ry, topC, midC, 'rgba(255,250,244,0)');
  }
  ctx.restore();

  // 2. 中低空翻涌云海（包裹浮岛底岩，还原概念图童话云海层次！）
  const seaBands = [
    { y: 0.56, count: 6, rx: 115, ry: 68, sp: 0.24, alpha: 0.52 },
    { y: 0.67, count: 7, rx: 130, ry: 82, sp: 0.42, alpha: 0.78 },
    { y: 0.79, count: 6, rx: 155, ry: 96, sp: 0.65, alpha: 0.92 },
    { y: 0.93, count: 6, rx: 175, ry: 110, sp: 0.85, alpha: 0.98 }
  ];
  for (let bi = 0; bi < seaBands.length; bi++) {
    const band = seaBands[bi];
    ctx.save();
    ctx.globalAlpha = band.alpha;
    for (let ci = 0; ci < band.count; ci++) {
      const frac = (ci + (bi % 2) * 0.45) / band.count;
      const jitterY = Math.sin(ci * 2.4 + bi * 1.7) * 18;
      const scaleJ = 0.84 + 0.34 * Math.abs(Math.sin(ci * 1.9 + bi));
      const cx = (((frac * spanW + t * 24 * band.sp - parX * band.sp) % spanW) + spanW) % spanW - 130;
      drawSoftCloudPuff(
        ctx,
        cx,
        band.y * height + jitterY,
        band.rx * scaleJ,
        band.ry * scaleJ,
        topC,
        midC,
        shdC
      );
    }
    ctx.restore();
  }

  // 底部柔焦地平雾（让云海自然衔接底部操作按钮，营造柔和景深）
  const fgMist = ctx.createLinearGradient(0, height * 0.66, 0, height);
  fgMist.addColorStop(0.0, 'rgba(255, 248, 238, 0)');
  fgMist.addColorStop(0.65, isDark ? 'rgba(170, 140, 198, 0.22)' : 'rgba(255, 245, 232, 0.38)');
  fgMist.addColorStop(1.0, isDark ? 'rgba(130, 102, 168, 0.46)' : 'rgba(255, 248, 238, 0.76)');
  ctx.fillStyle = fgMist;
  ctx.fillRect(0, height * 0.66, width, height * 0.34);
}

export function drawHudOverlay(ctx, state) {
  const { width, height, safeTop, safeBottom, world, stylePreset, camView, tapRipple, demoActive, maxMoves, parMoves, earnedStars, levelIdx, totalLevels, hasMirrorFlip } = state;
  const hasPrev = (levelIdx || 0) > 0;
  const hasNext = (levelIdx || 0) < (totalLevels || 1) - 1;
  const isUnderWater = Math.cos(world.targetPitch !== undefined ? world.targetPitch : world.pitch) < 0;
  ctx.clearRect(0, 0, width, height);
  const hitZones = [];
  const isDark = Boolean(stylePreset && stylePreset.stars);
  const pillFill = isDark ? 'rgba(42, 34, 68, 0.82)' : 'rgba(255, 252, 247, 0.88)';
  const pillStroke = isDark ? 'rgba(220, 206, 255, 0.28)' : 'rgba(255, 255, 255, 0.96)';
  const inkMain = isDark ? '#f8f2ff' : '#3a3238';
  const inkSub = isDark ? '#cbc0e6' : '#7a6c68';

  const topY = safeTop + 8;
  const btnD = 40;
  const sidePad = 14;

  // 1. 左上风格切换按钮
  const styleBtnX = sidePad;
  ctx.save();
  ctx.shadowColor = 'rgba(40, 32, 48, 0.12)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = pillFill;
  ctx.strokeStyle = pillStroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(styleBtnX + btnD / 2, topY + btnD / 2, btnD / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = inkMain;
  ctx.font = '700 17px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText('◐', styleBtnX + btnD / 2, topY + btnD / 2 + 0.5);
  hitZones.push({ id: 'cycle_style', x: styleBtnX, y: topY, w: btnD, h: btnD });

  // 2. 右上重置按钮
  const resetBtnX = width - sidePad - btnD;
  ctx.save();
  ctx.shadowColor = 'rgba(40, 32, 48, 0.12)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = pillFill;
  ctx.strokeStyle = pillStroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(resetBtnX + btnD / 2, topY + btnD / 2, btnD / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = inkMain;
  ctx.font = '700 17px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText('↻', resetBtnX + btnD / 2, topY + btnD / 2 + 0.5);
  hitZones.push({ id: 'reset', x: resetBtnX, y: topY, w: btnD, h: btnD });

  // 3. 顶部中央标题胶囊（连点 3 下触发隐藏自动演示）
  const pillX = styleBtnX + btnD + 10;
  const pillW = Math.max(180, resetBtnX - 10 - pillX);
  const pillH = 48;
  const pillY = topY - 4;
  ctx.save();
  ctx.shadowColor = 'rgba(40, 32, 48, 0.10)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;
  roundRect(ctx, pillX, pillY, pillW, pillH, 24);
  ctx.fillStyle = pillFill;
  ctx.fill();
  ctx.strokeStyle = pillStroke;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  // 俯瞰按钮（胶囊内右侧）
  const ovW = 48, ovH = 26;
  const ovX = pillX + pillW - ovW - 10;
  const ovY = pillY + (pillH - ovH) / 2;
  roundRect(ctx, ovX, ovY, ovW, ovH, 13);
  ctx.fillStyle = camView.overview ? '#e68262' : (isDark ? 'rgba(255,255,255,0.12)' : '#f2ebe3');
  ctx.fill();
  ctx.fillStyle = camView.overview ? '#ffffff' : inkMain;
  ctx.font = '700 11.5px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText(camView.overview ? '返回' : '俯瞰', ovX + ovW / 2, ovY + ovH / 2 + 0.5);
  hitZones.push({ id: 'toggle_overview', x: ovX, y: ovY, w: ovW, h: ovH });

  const titleCenterX = pillX + (pillW - ovW - 8) * 0.5;
  ctx.fillStyle = inkMain;
  ctx.font = '700 14.5px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText(`第 ${world.level.id} 关 · ${world.level.name}`, titleCenterX, pillY + 17);

  // 紧凑关卡左右切换箭头（位于标题胶囊左侧，方便多关直切试玩）
  if (totalLevels > 1) {
    const navY = pillY + pillH + 10;
    const navH = 26;
    const navW = 28;
    if (hasPrev) {
      roundRect(ctx, sidePad, navY, navW, navH, 13);
      ctx.fillStyle = pillFill; ctx.fill();
      ctx.strokeStyle = pillStroke; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = inkMain;
      ctx.font = '700 14px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText('‹', sidePad + navW / 2, navY + navH / 2 + 0.5);
      hitZones.push({ id: 'prev_level', x: sidePad, y: navY, w: navW, h: navH });
    }
    if (hasNext) {
      const nx = width - sidePad - navW;
      roundRect(ctx, nx, navY, navW, navH, 13);
      ctx.fillStyle = pillFill; ctx.fill();
      ctx.strokeStyle = pillStroke; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = inkMain;
      ctx.font = '700 14px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText('›', nx + navW / 2, navY + navH / 2 + 0.5);
      hitZones.push({ id: 'next_level', x: nx, y: navY, w: navW, h: navH });
    }
  }

  const deg = Math.round(((((world.viewIdx || 0) * 90 + 45) % 360) + 360) % 360);
  const curStars = world.moves <= parMoves + 1 ? '★★★' : (world.moves <= parMoves + 3 ? '★★☆' : '★☆☆');
  const styleTag = (stylePreset && stylePreset.name) || '晨曦莫兰迪';
  const viewTag = isUnderWater ? `${deg}° 镜界` : `${deg}°`;
  ctx.fillStyle = inkSub;
  ctx.font = '600 10.5px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText(
    demoActive ? `自动演示中 · ${viewTag}` : `步 ${world.moves}/${maxMoves} · ${curStars} · ${viewTag} · ${styleTag}`,
    titleCenterX,
    pillY + 35
  );
  hitZones.push({ id: 'secret_title', x: pillX, y: pillY, w: pillW - ovW - 12, h: pillH });

  // 4. 简洁无剧透副标题胶囊（自动测量宽度绝不溢出窄屏）
  if (world.level.tip && !world.won) {
    ctx.font = '600 11.5px -apple-system, "PingFang SC", sans-serif';
    const textW = ctx.measureText(world.level.tip).width;
    const maxTipW = totalLevels > 1 ? (width - 96) : (width - 28);
    const tipW = Math.min(maxTipW, Math.max(150, textW + 26));
    const tipH = 26;
    const tipX = (width - tipW) / 2;
    const tipY = pillY + pillH + 10;
    roundRect(ctx, tipX, tipY, tipW, tipH, 13);
    ctx.fillStyle = isDark ? 'rgba(30, 22, 52, 0.72)' : 'rgba(92, 82, 98, 0.78)';
    ctx.fill();
    ctx.fillStyle = '#fff9f2';
    ctx.fillText(world.level.tip, width / 2, tipY + tipH / 2 + 0.5);
  }

  // 5. 右下缩放悬浮条
  if (!world.won) {
    const zW = 44, zH = 112;
    const zX = width - sidePad - zW;
    const zY = height - safeBottom - 62 - zH - 14;
    ctx.save();
    ctx.shadowColor = 'rgba(40, 32, 48, 0.10)';
    ctx.shadowBlur = 12;
    roundRect(ctx, zX, zY, zW, zH, 22);
    ctx.fillStyle = pillFill;
    ctx.fill();
    ctx.strokeStyle = pillStroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = inkMain;
    ctx.font = '700 18px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('+', zX + zW / 2, zY + 21);
    ctx.font = '700 11px -apple-system, "PingFang SC", sans-serif';
    ctx.fillStyle = inkSub;
    ctx.fillText('复位', zX + zW / 2, zY + zH / 2 + 0.5);
    ctx.fillStyle = inkMain;
    ctx.font = '700 18px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('−', zX + zW / 2, zY + zH - 21);

    hitZones.push({ id: 'zoom_in', x: zX, y: zY, w: zW, h: 36 });
    hitZones.push({ id: 'zoom_reset', x: zX, y: zY + 36, w: zW, h: 40 });
    hitZones.push({ id: 'zoom_out', x: zX, y: zY + 76, w: zW, h: 36 });

    // 6. 底部视角旋转按钮（含水镜关卡专属「⇅ 水下倒影 / 返回上界」上下翻转按钮！）
    const rotH = 44;
    const rotY = height - safeBottom - rotH - 6;
    const btns = hasMirrorFlip
      ? (() => {
          const gap = 8;
          const midW = Math.min(116, Math.max(96, width * 0.30));
          const sideW = Math.min(108, Math.floor((width - 28 - midW - gap * 2) * 0.5));
          const totalW = sideW * 2 + midW + gap * 2;
          const x0 = (width - totalW) * 0.5;
          return [
            { id: 'rot_left', x: x0, w: sideW, label: '↺ 左转' },
            { id: 'flip_pitch', x: x0 + sideW + gap, w: midW, label: isUnderWater ? '⇅ 翻回上界' : '⇅ 翻转镜界', accent: true },
            { id: 'rot_right', x: x0 + sideW + midW + gap * 2, w: sideW, label: '右转 ↻' }
          ];
        })()
      : (() => {
          const rotW = Math.min(132, (width - 42) * 0.5);
          return [
            { id: 'rot_left', x: width / 2 - rotW - 7, w: rotW, label: '↺ 左转视角' },
            { id: 'rot_right', x: width / 2 + 7, w: rotW, label: '右转视角 ↻' }
          ];
        })();

    btns.forEach((b) => {
      ctx.save();
      ctx.shadowColor = 'rgba(40, 32, 48, 0.10)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 3;
      roundRect(ctx, b.x, rotY, b.w, rotH, 22);
      ctx.fillStyle = b.accent ? (isUnderWater ? '#4c9e94' : '#5aa6b8') : pillFill;
      ctx.fill();
      ctx.strokeStyle = b.accent ? 'rgba(255, 255, 255, 0.72)' : pillStroke;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = b.accent ? '#ffffff' : inkMain;
      ctx.font = '700 12.5px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(b.label, b.x + b.w / 2, rotY + rotH / 2 + 0.5);
      hitZones.push({ id: b.id, x: b.x, y: rotY, w: b.w, h: rotH });
    });
  }

  // 7. 点击波纹反馈
  if (tapRipple && tapRipple.t > 0) {
    const p = 1 - tapRipple.t;
    ctx.save();
    ctx.strokeStyle = tapRipple.ok ? `rgba(244, 196, 68, ${tapRipple.t * 0.9})` : `rgba(230, 96, 104, ${tapRipple.t * 0.85})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(tapRipple.x, tapRipple.y, 10 + p * 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 8. 通关城堡复原结算卡
  if (world.won && !(world.winModalDelay > 0)) {
    const cw = Math.min(width - 28, 340);
    const ch = 178;
    const cx = (width - cw) / 2;
    const cy = height - safeBottom - ch - 8;
    ctx.save();
    ctx.shadowColor = 'rgba(40, 32, 48, 0.18)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 6;
    roundRect(ctx, cx, cy, cw, ch, 24);
    ctx.fillStyle = isDark ? 'rgba(38, 30, 62, 0.94)' : 'rgba(255, 251, 245, 0.95)';
    ctx.fill();
    ctx.strokeStyle = '#f2d07e';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#d98a4a';
    ctx.font = '700 11.5px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('✦ 城堡已复原 · 拖动上方可 360° 欣赏 ✦', width / 2, cy + 24);

    const starsStr = '★'.repeat(Math.max(1, earnedStars || 3)) + '☆'.repeat(Math.max(0, 3 - Math.max(1, earnedStars || 3)));
    ctx.fillStyle = '#f4be44';
    ctx.font = '700 26px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(starsStr, width / 2, cy + 56);

    ctx.fillStyle = inkMain;
    ctx.font = '800 16px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(`第 ${world.level.id} 关 · ${world.level.name}`, width / 2, cy + 86);

    ctx.fillStyle = inkSub;
    ctx.font = '600 12px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(`操作 ${world.moves}/${maxMoves} 步（3★ ≤ ${parMoves + 1} 步）`, width / 2, cy + 109);

    const btnH = 40;
    const btnY = cy + 126;
    if (hasNext) {
      const gap = 12;
      const btnW = Math.floor((cw - 44 - gap) / 2);
      const b1X = cx + 22;
      const b2X = b1X + btnW + gap;
      roundRect(ctx, b1X, btnY, btnW, btnH, 20);
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.14)' : '#efe6dc';
      ctx.fill();
      ctx.fillStyle = inkMain;
      ctx.font = '700 13.5px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText('再玩一次', b1X + btnW / 2, btnY + btnH / 2 + 0.5);
      hitZones.push({ id: 'reset', x: b1X, y: btnY, w: btnW, h: btnH });

      roundRect(ctx, b2X, btnY, btnW, btnH, 20);
      ctx.fillStyle = '#3a3238';
      ctx.fill();
      ctx.fillStyle = '#fff9f2';
      ctx.fillText('下一关 →', b2X + btnW / 2, btnY + btnH / 2 + 0.5);
      hitZones.push({ id: 'next_level', x: b2X, y: btnY, w: btnW, h: btnH });
    } else {
      const btnW = Math.min(180, cw - 48);
      const btnX = (width - btnW) / 2;
      roundRect(ctx, btnX, btnY, btnW, btnH, 20);
      ctx.fillStyle = '#3a3238';
      ctx.fill();
      ctx.fillStyle = '#fff9f2';
      ctx.font = '700 13.5px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText('再玩一次', width / 2, btnY + btnH / 2 + 0.5);
      hitZones.push({ id: 'reset', x: btnX, y: btnY, w: btnW, h: btnH });
    }
  }

  return hitZones;
}
