// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Canvas shapes and text throughout: no images, no fonts, no network.
import {
  BOTTOM, CAN_CAPACITY, CROPS, DAY_SECONDS, DAYS_PER_SEASON, FIELD, FONT, GARDEN, GOAL_COINS,
  PALETTE, SEASONS, SIDEBAR, TOTAL_DAYS,
} from './config.js';
import { cropById, seasonOf, sellPrice, stageOf, STAGE_GROWING, STAGE_MATURE, STAGE_SEED, STAGE_SPROUT } from './world.js';
import {
  calendarRect, canBarRect, harvestChipRect, muteButtonRect, pauseButtonRect, plotRect,
  pondRect, seedBuyRect, seedCardRect, sellButtonRect, sleepButtonRect,
} from './layout.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundedRect(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function leaf(context, x, y, size, angle, color) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(0, -size / 2, size / 2.4, size / 2, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = baseline || 'alphabetic';
    context.fillText(value, x, y);
  }

  function button(rect, label, fill, color) {
    context.fillStyle = fill;
    roundedRect(context, rect.x, rect.y, rect.w, rect.h, 6);
    context.fill();
    text(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 15, color || PALETTE.buttonText, 'center', 'middle');
  }

  // ---- crops, one recognisable silhouette per crop and stage ----

  function drawCrop(plot, rect) {
    const cx = rect.x + rect.w / 2;
    const base = rect.y + rect.h - 34;
    const crop = cropById(plot.crop);
    const stage = stageOf(plot);
    if (plot.withered) {
      context.strokeStyle = '#7a5a34';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx - 14, base);
      context.quadraticCurveTo(cx - 26, base - 18, cx - 34, base - 6);
      context.moveTo(cx + 10, base);
      context.quadraticCurveTo(cx + 22, base - 14, cx + 30, base - 2);
      context.stroke();
      text('🥀', cx, base - 8, 26, '#7a5a34', 'center', 'middle');
      return;
    }
    if (stage === STAGE_SEED) {
      context.fillStyle = '#e8dcc0';
      for (const [dx, dy] of [[-18, 0], [0, -6], [18, 2]]) {
        context.beginPath();
        context.arc(cx + dx, base + dy, 4, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    // Stem and leaves, taller with every stage.
    const height = stage === STAGE_SPROUT ? 26 : stage === STAGE_GROWING ? 44 : 58;
    context.strokeStyle = PALETTE.leafDark;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(cx, base);
    context.lineTo(cx, base - height);
    context.stroke();
    leaf(context, cx - 4, base - height * 0.45, 22, -0.7, PALETTE.leaf);
    leaf(context, cx + 4, base - height * 0.65, 22, 0.7, PALETTE.leafDark);
    if (stage === STAGE_SPROUT) return;
    if (crop.id === 'carrot') {
      if (stage === STAGE_GROWING) {
        leaf(context, cx, base - height - 6, 20, 0, PALETTE.leaf);
      } else {
        context.fillStyle = '#e8862e';
        context.beginPath();
        context.moveTo(cx - 12, base - 2);
        context.lineTo(cx + 12, base - 2);
        context.lineTo(cx, base - 34);
        context.closePath();
        context.fill();
        leaf(context, cx - 6, base - 34, 18, -0.5, PALETTE.leaf);
        leaf(context, cx + 6, base - 34, 18, 0.5, PALETTE.leafDark);
      }
    } else if (crop.id === 'tomato') {
      if (stage === STAGE_GROWING) {
        context.fillStyle = '#7fb069';
        context.beginPath();
        context.arc(cx - 10, base - height + 8, 6, 0, Math.PI * 2);
        context.arc(cx + 10, base - height + 12, 6, 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillStyle = '#d9382b';
        for (const [dx, dy] of [[-14, -height + 6], [12, -height + 14], [0, -height - 2]]) {
          context.beginPath();
          context.arc(cx + dx, base + dy, 11, 0, Math.PI * 2);
          context.fill();
        }
        context.fillStyle = '#8f1d12';
        for (const [dx, dy] of [[-14, -height + 6], [12, -height + 14], [0, -height - 2]]) {
          context.beginPath();
          context.arc(cx + dx - 3, base + dy - 3, 3, 0, Math.PI * 2);
          context.fill();
        }
      }
    } else if (crop.id === 'pumpkin') {
      if (stage === STAGE_GROWING) {
        context.fillStyle = '#f2a541';
        context.beginPath();
        context.arc(cx, base - 12, 12, 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillStyle = '#e8862e';
        context.beginPath();
        context.ellipse(cx, base - 16, 30, 22, 0, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#b45f16';
        context.lineWidth = 2;
        for (const dx of [-12, 0, 12]) {
          context.beginPath();
          context.ellipse(cx + dx, base - 16, 6, 20, 0, -Math.PI / 2, Math.PI / 2);
          context.stroke();
        }
        context.strokeStyle = PALETTE.leafDark;
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(cx, base - 36);
        context.quadraticCurveTo(cx + 8, base - 46, cx + 16, base - 40);
        context.stroke();
      }
    } else if (crop.id === 'sunflower') {
      if (stage === STAGE_GROWING) {
        leaf(context, cx, base - height - 4, 18, 0, PALETTE.leaf);
      } else {
        context.fillStyle = '#f2c94c';
        for (let petal = 0; petal < 10; petal += 1) {
          const angle = (petal / 10) * Math.PI * 2;
          const px = cx + Math.cos(angle) * 20;
          const py = base - height - 8 + Math.sin(angle) * 20;
          context.beginPath();
          context.arc(px, py, 8, 0, Math.PI * 2);
          context.fill();
        }
        context.fillStyle = '#6b4a2f';
        context.beginPath();
        context.arc(cx, base - height - 8, 13, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawPlot(plot) {
    const rect = plotRect(plot.row, plot.col);
    context.fillStyle = PALETTE.bedEdge;
    roundedRect(context, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 10);
    context.fill();
    const wet = plot.moisture / 100;
    context.fillStyle = wet > 0.4 ? PALETTE.soilWet : wet > 0 ? PALETTE.soil : PALETTE.soilDry;
    roundedRect(context, rect.x, rect.y, rect.w, rect.h, 8);
    context.fill();
    // Furrows.
    context.strokeStyle = 'rgba(0,0,0,0.18)';
    context.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      const y = rect.y + (rect.h / 4) * i;
      context.beginPath();
      context.moveTo(rect.x + 10, y);
      context.lineTo(rect.x + rect.w - 10, y);
      context.stroke();
    }
    if (plot.crop) drawCrop(plot, rect);
    if (plot.weed) {
      context.strokeStyle = '#5a7d2a';
      context.lineWidth = 3;
      const wx = rect.x + rect.w - 26;
      const wy = rect.y + 26;
      for (const [dx, len] of [[-8, 16], [0, 22], [8, 15]]) {
        context.beginPath();
        context.moveTo(wx, wy);
        context.lineTo(wx + dx, wy - len);
        context.stroke();
      }
    }
    // Moisture bar and growth pips along the plot's foot.
    context.fillStyle = 'rgba(0,0,0,0.35)';
    roundedRect(context, rect.x + 10, rect.y + rect.h - 16, rect.w - 20, 7, 3);
    context.fill();
    if (plot.moisture > 0) {
      context.fillStyle = PALETTE.water;
      roundedRect(context, rect.x + 10, rect.y + rect.h - 16, (rect.w - 20) * (plot.moisture / 100), 7, 3);
      context.fill();
    }
    if (plot.crop && !plot.withered) {
      const stage = stageOf(plot);
      for (let i = 0; i < 4; i += 1) {
        context.fillStyle = i <= stage ? '#ffd94d' : 'rgba(255,255,255,0.35)';
        context.beginPath();
        context.arc(rect.x + 18 + i * 14, rect.y + 14, 4, 0, Math.PI * 2);
        context.fill();
      }
      if (stage === STAGE_MATURE) text('✓ ripe', rect.x + rect.w - 8, rect.y + 18, 13, '#ffd94d', 'right', 'middle');
      else if (plot.moisture <= 0) text('💧 thirsty', rect.x + rect.w - 8, rect.y + 18, 13, '#ffb3a0', 'right', 'middle');
    }
    if (plot.withered) text('withered — click to clear', rect.x + rect.w / 2, rect.y + 22, 13, '#e8b48a', 'center', 'middle');
  }

  // ---- panels ----

  function drawHud(state, muted) {
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 0, FIELD.width, 56);
    text('🌻 Sunnybrook Garden', 16, 34, 24, '#f7f3e3', 'left', 'middle');
    const season = seasonOf(state.day);
    text(`🪙 ${state.coins}`, 300, 34, 22, PALETTE.coin, 'left', 'middle');
    text(`Day ${Math.min(state.day, TOTAL_DAYS)} / ${TOTAL_DAYS} · ${season.name}`, 470, 34, 20, '#f7f3e3', 'left', 'middle');
    // Day clock: how far through this day the sun has travelled.
    context.fillStyle = 'rgba(255,255,255,0.25)';
    roundedRect(context, 700, 22, 150, 10, 5);
    context.fill();
    context.fillStyle = PALETTE.highlight;
    roundedRect(context, 700, 22, 150 * Math.min(1, state.dayTime / DAY_SECONDS), 10, 5);
    context.fill();
    text(`Goal ${GOAL_COINS} 🪙`, 872, 34, 18, state.coins >= GOAL_COINS ? '#9be28a' : '#f7f3e3', 'left', 'middle');
    button(sleepButtonRect(), '😴 Sleep (N)', PALETTE.button);
    button(pauseButtonRect(), '⏸ Pause', '#4a6b8a');
    button(muteButtonRect(), muted ? '🔇 Muted' : '🔊 Sound', '#4a6b8a');
  }

  function drawSidebar(state) {
    context.fillStyle = PALETTE.panel;
    roundedRect(context, SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundedRect(context, SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 12);
    context.stroke();
    text('🌱 Seed Shop', SIDEBAR.x + 12, SIDEBAR.y + 24, 19, PALETTE.text, 'left', 'middle');
    CROPS.forEach((crop, index) => {
      const rect = seedCardRect(index);
      const selected = state.selectedSeed === crop.id;
      context.fillStyle = selected ? '#e6f2d8' : '#fffdf4';
      roundedRect(context, rect.x, rect.y, rect.w, rect.h, 8);
      context.fill();
      context.strokeStyle = selected ? PALETTE.button : PALETTE.panelEdge;
      context.lineWidth = selected ? 3 : 1;
      roundedRect(context, rect.x, rect.y, rect.w, rect.h, 8);
      context.stroke();
      text(crop.emoji, rect.x + 12, rect.y + 30, 28, PALETTE.text, 'left', 'middle');
      text(crop.name, rect.x + 48, rect.y + 22, 17, PALETTE.text, 'left', 'middle');
      const favourite = crop.season === seasonOf(state.day).name;
      text(`grows ${crop.growDays}d · sells ${sellPrice(crop, state.day)}🪙${favourite ? ' ★' : ''}`, rect.x + 48, rect.y + 42, 12, favourite ? '#2c7a38' : PALETTE.muted, 'left', 'middle');
      text(`seeds: ${state.seeds[crop.id] || 0}  [${crop.key}]`, rect.x + 48, rect.y + 60, 12, PALETTE.muted, 'left', 'middle');
      const buy = seedBuyRect(index);
      button(buy, `Buy ${crop.seedPrice}🪙`, state.coins >= crop.seedPrice ? PALETTE.button : '#9a9a8a');
    });
    // Watering can.
    const bar = canBarRect();
    text('🚰 Watering Can', SIDEBAR.x + 12, bar.y - 12, 15, PALETTE.text, 'left', 'middle');
    context.fillStyle = 'rgba(0,0,0,0.2)';
    roundedRect(context, bar.x, bar.y, bar.w, bar.h, 9);
    context.fill();
    context.fillStyle = PALETTE.water;
    roundedRect(context, bar.x, bar.y, bar.w * (state.canWater / CAN_CAPACITY), bar.h, 9);
    context.fill();
    text(`${state.canWater} / ${CAN_CAPACITY}`, bar.x + bar.w / 2, bar.y + bar.h / 2 + 1, 12, '#12303f', 'center', 'middle');
    // Pond.
    const pond = pondRect();
    context.fillStyle = PALETTE.pond;
    roundedRect(context, pond.x, pond.y, pond.w, pond.h, 10);
    context.fill();
    text('💧 Pond — click to refill (R)', pond.x + pond.w / 2, pond.y + pond.h / 2 + 1, 14, '#ffffff', 'center', 'middle');
  }

  function drawBottom(state) {
    context.fillStyle = PALETTE.panel;
    roundedRect(context, BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundedRect(context, BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h, 12);
    context.stroke();
    text('🧺 Harvest Basket', BOTTOM.x + 12, BOTTOM.y + 22, 17, PALETTE.text, 'left', 'middle');
    let value = 0;
    CROPS.forEach((crop, index) => {
      const rect = harvestChipRect(index);
      const count = state.harvest[crop.id] || 0;
      value += count * sellPrice(crop, state.day);
      context.fillStyle = '#fffdf4';
      roundedRect(context, rect.x, rect.y, rect.w, rect.h, 8);
      context.fill();
      context.strokeStyle = PALETTE.panelEdge;
      context.lineWidth = 1;
      roundedRect(context, rect.x, rect.y, rect.w, rect.h, 8);
      context.stroke();
      text(`${crop.emoji} ${crop.name}`, rect.x + 10, rect.y + 22, 15, PALETTE.text, 'left', 'middle');
      text(`× ${count}  ·  ${sellPrice(crop, state.day)}🪙 each`, rect.x + 10, rect.y + 46, 12, PALETTE.muted, 'left', 'middle');
    });
    const sell = sellButtonRect();
    button(sell, value > 0 ? `💰 Sell all (S) · ${value}🪙` : '💰 Sell all (S)', value > 0 ? PALETTE.button : '#9a9a8a');
    // Season calendar: 28 day cells in four season blocks.
    const cal = calendarRect();
    text('Season Calendar — Year 1', cal.x, BOTTOM.y + 22, 17, PALETTE.text, 'left', 'middle');
    const cellW = 24;
    for (let day = 1; day <= TOTAL_DAYS; day += 1) {
      const season = SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON)];
      const x = cal.x + (day - 1) * (cellW + 1);
      const y = cal.y;
      context.fillStyle = season.color;
      roundedRect(context, x, y, cellW, 34, 4);
      context.fill();
      if (day < state.day || state.over) {
        context.fillStyle = 'rgba(255,255,255,0.45)';
        roundedRect(context, x, y, cellW, 34, 4);
        context.fill();
      }
      if (day === state.day && !state.over) {
        context.strokeStyle = '#2b3a24';
        context.lineWidth = 3;
        roundedRect(context, x, y, cellW, 34, 4);
        context.stroke();
      }
      text(String(day), x + cellW / 2, y + 22, 13, '#2b3a24', 'center', 'middle');
    }
    SEASONS.forEach((season, index) => {
      const x = cal.x + index * DAYS_PER_SEASON * (cellW + 1);
      text(season.name, x + (DAYS_PER_SEASON * (cellW + 1)) / 2, cal.y + 52, 12, PALETTE.muted, 'center', 'middle');
    });
  }

  function drawWateringCan(mouse) {
    if (!mouse.inside) return;
    const x = mouse.x;
    const y = mouse.y;
    context.save();
    context.translate(x, y);
    context.rotate(-0.15);
    context.fillStyle = '#7a7f85';
    roundedRect(context, -16, -12, 30, 22, 5);
    context.fill();
    context.fillStyle = '#5b8c3e';
    roundedRect(context, -14, -16, 26, 8, 4);
    context.fill();
    context.strokeStyle = '#7a7f85';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(12, -4);
    context.lineTo(30, 4);
    context.stroke();
    context.fillStyle = '#4fc3f7';
    context.beginPath();
    context.arc(32, 6, 5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#5a5f65';
    context.lineWidth = 4;
    context.beginPath();
    context.arc(-20, -2, 9, Math.PI * 0.6, Math.PI * 1.6);
    context.stroke();
    context.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      context.globalAlpha = Math.max(0, 1 - p.age / p.life);
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x, p.y, 4, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMessage(state) {
    if (state.messageTime <= 0 || !state.message) return;
    context.globalAlpha = Math.min(1, state.messageTime);
    const w = 560;
    const x = (FIELD.width - w) / 2;
    const y = BOTTOM.y - 44;
    context.fillStyle = 'rgba(36,64,42,0.92)';
    roundedRect(context, x, y, w, 32, 8);
    context.fill();
    text(state.message, x + w / 2, y + 21, 15, '#f7f3e3', 'center', 'middle');
    context.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt) {
    context.fillStyle = 'rgba(20,32,20,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const width = 640;
    const height = 150 + lines.length * 32;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundedRect(context, x, y, width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundedRect(context, x, y, width, height, 14);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 64, 40, PALETTE.text, 'center');
    lines.forEach((line, index) => {
      text(line, FIELD.width / 2, y + 112 + index * 32, 19, PALETTE.muted, 'center');
    });
    text(prompt, FIELD.width / 2, y + height - 34, 20, '#2c7a38', 'center');
  }

  function draw(state, screen, best, mouse, muted) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const season = seasonOf(state.day);
    // Sky and grass behind the beds.
    context.fillStyle = season.sky;
    context.fillRect(0, 56, FIELD.width, FIELD.height - 56);
    context.fillStyle = '#7c9a5a';
    context.fillRect(GARDEN.x - 12, GARDEN.y - 12, 6 * 160 + 5 * 8 + 24, 3 * 148 + 2 * 8 + 24);
    for (const plot of state.plots) drawPlot(plot);
    drawSidebar(state);
    drawBottom(state);
    drawParticles(state);
    drawHud(state, muted);
    drawMessage(state);
    if (screen === SCREEN_PLAY) drawWateringCan(mouse);
    if (screen === SCREEN_TITLE) {
      drawPanel('🌻 Sunnybrook Garden', [
        'Plant seeds, water them, harvest ripe crops and sell them.',
        'Crops grow only in moist soil — keep the watering can full at the pond.',
        `Each season lasts 7 days. Earn ${GOAL_COINS} coins by Day ${TOTAL_DAYS} to win.`,
        'Click a plot to plant, water or harvest · 1–4 pick a seed · S sell · R refill · N sleep',
        best > 0 ? `Best harvest so far: ${best} coins.` : '',
      ].filter(Boolean), 'Click or press Space to start');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P or click Resume to keep gardening');
    } else if (screen === SCREEN_OVER) {
      if (state.won) {
        drawPanel('🏆 Harvest Festival Champion!', [
          `You earned ${state.coins} coins — past the ${GOAL_COINS}-coin goal!`,
          `Crops sold for ${state.earned} coins in all. Best: ${Math.max(best, state.coins)} coins.`,
        ], 'Press Space to plant a new year');
      } else {
        drawPanel('🌙 The year is over', [
          `You earned ${state.coins} coins — the goal was ${GOAL_COINS}.`,
          'Tip: plant in-season crops and never let a plot go thirsty for two days.',
          `Best: ${Math.max(best, state.coins)} coins.`,
        ], 'Press Space to try another year');
      }
    }
    resize._view = view;
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toGarden(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width,
      y: ((clientY - rect.top) / rect.height) * FIELD.height,
    };
  } };
}
