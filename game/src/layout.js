// The rectangles every clickable thing lives in, shared by the renderer (which draws them)
// and the input layer (which hit-tests them), so a button is never drawn somewhere else
// than where a click lands.
import { BOTTOM, FIELD, GARDEN, SIDEBAR } from './config.js';

export function seedCardRect(index) {
  return { x: SIDEBAR.x + 8, y: SIDEBAR.y + 36 + index * 86, w: SIDEBAR.w - 16, h: 78 };
}

export function seedBuyRect(index) {
  const card = seedCardRect(index);
  return { x: card.x + card.w - 72, y: card.y + card.h - 30, w: 64, h: 22 };
}

export function pondRect() {
  return { x: SIDEBAR.x + 8, y: SIDEBAR.y + SIDEBAR.h - 56, w: SIDEBAR.w - 16, h: 48 };
}

export function canBarRect() {
  return { x: SIDEBAR.x + 8, y: SIDEBAR.y + 400, w: SIDEBAR.w - 16, h: 18 };
}

export function sleepButtonRect() {
  return { x: FIELD.width - 268, y: 10, w: 92, h: 36 };
}

export function pauseButtonRect() {
  return { x: FIELD.width - 168, y: 10, w: 72, h: 36 };
}

export function muteButtonRect() {
  return { x: FIELD.width - 88, y: 10, w: 72, h: 36 };
}

export function sellButtonRect() {
  return { x: BOTTOM.x + 8, y: BOTTOM.y + 104, w: 150, h: 32 };
}

export function harvestChipRect(index) {
  return { x: BOTTOM.x + 8 + index * 132, y: BOTTOM.y + 34, w: 124, h: 62 };
}

export function calendarRect() {
  return { x: BOTTOM.x + 560, y: BOTTOM.y + 30, w: 696, h: 60 };
}

export function plotRect(row, col) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gap),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const rect = plotRect(row, col);
      if (x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h) return { row, col };
    }
  }
  return null;
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}
