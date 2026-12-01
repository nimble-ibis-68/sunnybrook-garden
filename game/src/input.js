// Keyboard and mouse input. Held keys are read every frame; one-shot presses (sleep,
// pause, mute, sell, refill, seed choice) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice. Mouse clicks
// are queued the same way, in garden coordinates, with the hover position kept live so the
// renderer can draw the watering can under the cursor.
import { CROPS } from './config.js';
import {
  muteButtonRect, pauseButtonRect, plotAtPoint, pointInRect, pondRect, seedBuyRect,
  seedCardRect, sellButtonRect, sleepButtonRect,
} from './layout.js';

export const ACTION_SLEEP = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_SELL = 8;
export const ACTION_REFILL = 16;
export const ACTION_CONFIRM = 32;

export function createInput(canvas, toGarden) {
  let actions = 0;
  let clicks = [];
  const mouse = { x: 0, y: 0, inside: false };

  function queueClick(clientX, clientY) {
    const point = toGarden(clientX, clientY);
    clicks.push(point);
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyN') { if (!event.repeat) actions |= ACTION_SLEEP; }
    else if (event.code === 'KeyP' || event.code === 'Escape') { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (event.code === 'KeyM') { if (!event.repeat) actions |= ACTION_MUTE; }
    else if (event.code === 'KeyS') { if (!event.repeat) actions |= ACTION_SELL; }
    else if (event.code === 'KeyR') { if (!event.repeat) actions |= ACTION_REFILL; }
    else if (event.code === 'Space' || event.code === 'Enter') { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3' || event.code === 'Digit4') {
      const crop = CROPS[Number(event.code.slice(-1)) - 1];
      if (crop) actions |= 64 << CROPS.indexOf(crop);
    } else return;
    event.preventDefault();
  });

  canvas.addEventListener('mousemove', (event) => {
    const point = toGarden(event.clientX, event.clientY);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    queueClick(event.clientX, event.clientY);
  });

  return {
    mouse,
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
    /** Classify one click into what it hit: a plot, a seed card, its buy button, the pond, or a HUD button. */
    classifyClick(point) {
      const plot = plotAtPoint(point.x, point.y);
      if (plot) return { kind: 'plot', ...plot };
      for (let i = 0; i < CROPS.length; i += 1) {
        if (pointInRect(point.x, point.y, seedBuyRect(i))) return { kind: 'buy', index: i };
        if (pointInRect(point.x, point.y, seedCardRect(i))) return { kind: 'seed', index: i };
      }
      if (pointInRect(point.x, point.y, pondRect())) return { kind: 'pond' };
      if (pointInRect(point.x, point.y, sleepButtonRect())) return { kind: 'sleep' };
      if (pointInRect(point.x, point.y, pauseButtonRect())) return { kind: 'pause' };
      if (pointInRect(point.x, point.y, muteButtonRect())) return { kind: 'mute' };
      if (pointInRect(point.x, point.y, sellButtonRect())) return { kind: 'sell' };
      return { kind: 'none' };
    },
  };
}
