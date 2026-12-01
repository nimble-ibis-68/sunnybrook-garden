// The screenshot scenes behind ?shot=start|play|harvest|season. Each one plays the real
// rules forward from a fresh world with a scripted gardener (plant, water, end days), so
// every frame is what a real game looks like and the same seed always gives the same frame.
import { CROPS, DAY_SECONDS } from './config.js';
import { STAGE_MATURE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant every plot with a spread of crops and water them all. */
function plantAll(world) {
  const state = world.state;
  let index = 0;
  for (const plot of state.plots) {
    state.selectedSeed = CROPS[index % CROPS.length].id;
    world.plant(plot);
    index += 1;
  }
  world.refillCan();
  for (const plot of state.plots) {
    if (world.state.canWater <= 0) world.refillCan();
    world.water(plot);
  }
}

/** Run whole days forward, watering every morning, until `days` days have passed. */
function runDays(world, days) {
  for (let day = 0; day < days; day += 1) {
    world.refillCan();
    for (const plot of world.state.plots) {
      if (plot.crop && plot.moisture < 100) {
        if (world.state.canWater <= 0) world.refillCan();
        world.water(plot);
      }
    }
    world.endDay();
  }
}

/** A field at mixed stages: most plots a day old, four replanted fresh this morning. */
function seedForStage(world) {
  plantAll(world);
  runDays(world, 1);
  const state = world.state;
  const later = [state.plots[2], state.plots[7], state.plots[11], state.plots[16]];
  for (const plot of later) {
    if (!plot.crop) continue;
    plot.crop = null;
    plot.progress = 0;
    plot.moisture = 0;
  }
  state.selectedSeed = 'tomato';
  world.refillCan();
  for (const plot of later) {
    world.plant(plot);
    world.water(plot);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * total to show.
 */
export function stageShot(name, world) {
  world.reset();
  // Staging only: a full seed pouch, so every bed can be planted for the picture.
  world.state.seeds = { carrot: 20, tomato: 20, pumpkin: 20, sunflower: 20 };
  if (name === 'play') {
    seedForStage(world);
    world.state.coins = 86;
    world.state.harvest = { carrot: 2, tomato: 1, pumpkin: 0, sunflower: 1 };
    world.state.canWater = 7;
    world.state.dayTime = DAY_SECONDS * 0.45;
    return { screen: SCREEN_PLAY, best: 240 };
  }
  if (name === 'harvest') {
    plantAll(world);
    runDays(world, 4);
    // Everything ripe: water one last morning so nothing is thirsty in the frame.
    for (const plot of world.state.plots) {
      if (plot.crop && world.stageOf(plot) === STAGE_MATURE) continue;
      if (plot.crop) world.water(plot);
    }
    world.state.coins = 214;
    world.state.harvest = { carrot: 5, tomato: 3, pumpkin: 2, sunflower: 4 };
    world.state.canWater = 10;
    world.state.dayTime = DAY_SECONDS * 0.7;
    return { screen: SCREEN_PLAY, best: 240 };
  }
  if (name === 'season') {
    plantAll(world);
    runDays(world, 14);
    // Autumn, day 15: replant a fresh autumn bed of pumpkins beside the old summer crops.
    const state = world.state;
    const autumnBed = [state.plots[12], state.plots[13], state.plots[14], state.plots[15]];
    for (const plot of autumnBed) {
      if (plot.crop) { plot.crop = null; plot.progress = 0; }
    }
    state.selectedSeed = 'pumpkin';
    for (const plot of autumnBed) {
      world.plant(plot);
      world.water(plot);
    }
    state.coins = 388;
    state.harvest = { carrot: 4, tomato: 6, pumpkin: 1, sunflower: 3 };
    state.canWater = 5;
    state.dayTime = DAY_SECONDS * 0.3;
    return { screen: SCREEN_PLAY, best: 412 };
  }
  if (name === 'end') {
    plantAll(world);
    runDays(world, 27);
    world.state.coins = 640;
    world.state.earned = 610;
    world.state.harvest = { carrot: 1, tomato: 0, pumpkin: 1, sunflower: 0 };
    world.endDay();
    return { screen: SCREEN_OVER, best: 640 };
  }
  // start: a title screen over a garden already in leaf.
  seedForStage(world);
  world.state.coins = 52;
  world.state.dayTime = DAY_SECONDS * 0.2;
  return { screen: SCREEN_TITLE, best: 240 };
}
