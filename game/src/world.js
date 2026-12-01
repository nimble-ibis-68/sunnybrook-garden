// The game's rules and state, with no drawing and no browser in it: the plots and their
// crops, the seed and harvest inventories, the watering can, the day and season calendar,
// weeds, and the coin economy. step() advances one fixed step and returns what happened as
// bit flags, so the caller can react (and play sounds) without the world knowing about them.
import {
  CAN_CAPACITY, CROPS, DAY_SECONDS, DAYS_PER_SEASON, DRY_DAYS_TO_WITHER, FAVOURITE_GROWTH,
  FAVOURITE_SELL_BONUS, GARDEN, GOAL_COINS, MOISTURE_PER_DAY, SEASONS, START_COINS,
  TOTAL_DAYS, WEED_CHANCE,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_BUY = 16;
export const EVENT_WEED = 32;
export const EVENT_ERROR = 64;
export const EVENT_DAY = 128;
export const EVENT_WITHER = 256;
export const EVENT_OVER = 512;

export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_MATURE = 3;

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id);
}

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function growthFactor(crop, day) {
  const season = seasonOf(day);
  let factor = season.growth;
  if (crop.season === season.name) factor *= FAVOURITE_GROWTH;
  return factor;
}

export function sellPrice(crop, day) {
  const season = seasonOf(day);
  const bonus = crop.season === season.name ? 1 + FAVOURITE_SELL_BONUS : 1;
  return Math.round(crop.sellPrice * bonus);
}

/** Which growth stage a plot shows: seed, sprout, growing or mature (-1 when empty/withered). */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.withered) return -1;
  if (plot.progress >= 1) return STAGE_MATURE;
  if (plot.progress >= 0.66) return STAGE_GROWING;
  if (plot.progress >= 0.33) return STAGE_SPROUT;
  return STAGE_SEED;
}

export function createWorld(random) {
  const plots = [];
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      plots.push({ row, col, crop: null, progress: 0, moisture: 0, dryDays: 0, weed: false, withered: false });
    }
  }

  const state = {
    plots,
    coins: START_COINS,
    seeds: { carrot: 4, tomato: 2, pumpkin: 1, sunflower: 2 },
    harvest: { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 },
    earned: 0,
    canWater: CAN_CAPACITY,
    selectedSeed: 'carrot',
    day: 1,
    dayTime: 0,
    over: false,
    won: false,
    message: '',
    messageTime: 0,
    particles: [],
  };

  function plotAt(row, col) {
    return plots[row * GARDEN.cols + col];
  }

  function say(text) {
    state.message = text;
    state.messageTime = 3;
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: (random() - 0.5) * 160,
        vy: -40 - random() * 120,
        life: 0.5 + random() * 0.4,
        age: 0,
        color,
      });
    }
  }

  function plotCenter(plot) {
    return {
      x: GARDEN.x + plot.col * (GARDEN.plotW + GARDEN.gap) + GARDEN.plotW / 2,
      y: GARDEN.y + plot.row * (GARDEN.plotH + GARDEN.gap) + GARDEN.plotH / 2,
    };
  }

  /** Plant the selected seed on an empty plot. Returns an event flag. */
  function plant(plot) {
    const crop = cropById(state.selectedSeed);
    if (plot.crop || plot.withered) return EVENT_ERROR;
    if ((state.seeds[crop.id] || 0) <= 0) {
      say(`No ${crop.name} seeds left — buy more in the shop.`);
      return EVENT_ERROR;
    }
    state.seeds[crop.id] -= 1;
    plot.crop = crop.id;
    plot.progress = 0;
    plot.moisture = 60;
    plot.dryDays = 0;
    plot.weed = false;
    plot.withered = false;
    const at = plotCenter(plot);
    burst(at.x, at.y, '#7ec850', 8);
    return EVENT_PLANT;
  }

  /** Water a planted plot, or refill nothing: one unit of the can per watering. */
  function water(plot) {
    if (!plot.crop || plot.withered) return EVENT_ERROR;
    if (plot.moisture >= 100) {
      say('This plot is already soaked.');
      return EVENT_ERROR;
    }
    if (state.canWater <= 0) {
      say('The can is empty — press R or click the pond to refill.');
      return EVENT_ERROR;
    }
    state.canWater -= 1;
    plot.moisture = 100;
    plot.dryDays = 0;
    const at = plotCenter(plot);
    burst(at.x, at.y + 20, '#4fc3f7', 12);
    return EVENT_WATER;
  }

  /** Harvest a mature crop into the harvest inventory. */
  function harvest(plot) {
    if (!plot.crop || plot.withered) return EVENT_ERROR;
    if (stageOf(plot) !== STAGE_MATURE) {
      say('Not ripe yet — keep it watered and wait a day or two.');
      return EVENT_ERROR;
    }
    const crop = cropById(plot.crop);
    state.harvest[crop.id] += 1;
    plot.crop = null;
    plot.progress = 0;
    plot.moisture = 40;
    plot.dryDays = 0;
    const at = plotCenter(plot);
    burst(at.x, at.y, '#ffd94d', 14);
    say(`${crop.name} harvested! Sell it from the harvest basket.`);
    return EVENT_HARVEST;
  }

  /** Clear a weed, or a withered crop, from a plot. */
  function clearPlot(plot) {
    if (plot.weed) {
      plot.weed = false;
      const at = plotCenter(plot);
      burst(at.x, at.y, '#8a6a48', 8);
      return EVENT_WEED;
    }
    if (plot.withered) {
      plot.crop = null;
      plot.withered = false;
      plot.progress = 0;
      plot.moisture = 0;
      plot.dryDays = 0;
      return EVENT_WEED;
    }
    return EVENT_ERROR;
  }

  /** Click a plot: plant, water, harvest or clear, whichever the plot needs. */
  function usePlot(plot) {
    if (plot.weed || plot.withered) return clearPlot(plot);
    if (!plot.crop) return plant(plot);
    if (stageOf(plot) === STAGE_MATURE) return harvest(plot);
    if (plot.moisture < 100) return water(plot);
    say('This crop is watered — it will grow when the day ends.');
    return EVENT_ERROR;
  }

  /** Buy one seed of the named crop. */
  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (state.coins < crop.seedPrice) {
      say(`Not enough coins for ${crop.name} seeds (${crop.seedPrice} coins).`);
      return EVENT_ERROR;
    }
    state.coins -= crop.seedPrice;
    state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
    return EVENT_BUY;
  }

  /** Sell everything in the harvest basket at today's prices. */
  function sellAll() {
    let total = 0;
    let count = 0;
    for (const crop of CROPS) {
      const n = state.harvest[crop.id] || 0;
      if (n > 0) {
        total += n * sellPrice(crop, state.day);
        count += n;
        state.harvest[crop.id] = 0;
      }
    }
    if (count === 0) {
      say('Nothing to sell — harvest a ripe crop first.');
      return EVENT_ERROR;
    }
    state.coins += total;
    state.earned += total;
    say(`Sold ${count} crops for ${total} coins!`);
    return EVENT_SELL;
  }

  function refillCan() {
    if (state.canWater >= CAN_CAPACITY) return 0;
    state.canWater = CAN_CAPACITY;
    return EVENT_WATER;
  }

  /** End the day: crops grow where the soil is moist, soil dries, weeds may sprout. */
  function endDay() {
    let withered = false;
    for (const plot of plots) {
      if (!plot.crop || plot.withered) continue;
      const crop = cropById(plot.crop);
      if (plot.moisture > 0) {
        plot.progress += (growthFactor(crop, state.day) / crop.growDays);
        if (plot.progress > 1) plot.progress = 1;
        plot.dryDays = 0;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= DRY_DAYS_TO_WITHER) {
          plot.withered = true;
          withered = true;
        }
      }
      plot.moisture = Math.max(0, plot.moisture - MOISTURE_PER_DAY);
      if (!plot.weed && plot.crop && random() < WEED_CHANCE) plot.weed = true;
    }
    state.day += 1;
    state.dayTime = 0;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.won = state.coins >= GOAL_COINS;
      return EVENT_DAY | EVENT_OVER | (withered ? EVENT_WITHER : 0);
    }
    const season = seasonOf(state.day);
    if ((state.day - 1) % DAYS_PER_SEASON === 0) say(`${season.name} has arrived!`);
    return EVENT_DAY | (withered ? EVENT_WITHER : 0);
  }

  /**
   * One fixed step. The day clock runs; when it fills, the day ends on its own. Particles
   * age and messages fade. Returns event flags for the caller to react to.
   */
  function step(dt) {
    let events = 0;
    if (state.over) return events;
    state.dayTime += dt;
    if (state.dayTime >= DAY_SECONDS) events |= endDay();
    if (state.messageTime > 0) state.messageTime = Math.max(0, state.messageTime - dt);
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      if (p.age >= p.life) state.particles.splice(i, 1);
    }
    return events;
  }

  function reset() {
    for (const plot of plots) {
      plot.crop = null;
      plot.progress = 0;
      plot.moisture = 0;
      plot.dryDays = 0;
      plot.weed = false;
      plot.withered = false;
    }
    state.coins = START_COINS;
    state.seeds = { carrot: 4, tomato: 2, pumpkin: 1, sunflower: 2 };
    state.harvest = { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 };
    state.earned = 0;
    state.canWater = CAN_CAPACITY;
    state.selectedSeed = 'carrot';
    state.day = 1;
    state.dayTime = 0;
    state.over = false;
    state.won = false;
    state.message = '';
    state.messageTime = 0;
    state.particles = [];
  }

  function harvestValue() {
    let total = 0;
    for (const crop of CROPS) total += (state.harvest[crop.id] || 0) * sellPrice(crop, state.day);
    return total;
  }

  reset();
  return {
    state, plotAt, stageOf, plant, water, harvest, clearPlot, usePlot, buySeed, sellAll,
    refillCan, endDay, step, reset, say, harvestValue, seasonOf, growthFactor, sellPrice,
  };
}
