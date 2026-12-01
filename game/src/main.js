// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and year over.
//
// ?seed=N fixes the garden's random events. ?shot=start|play|harvest|season|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUY, EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_SELL, EVENT_WATER, EVENT_WEED, EVENT_WITHER } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_REFILL, ACTION_SELL, ACTION_SLEEP, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best total then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  world.state.message = '';
  world.state.messageTime = 0;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { x: 640, y: 300, inside: true }, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toGarden(x, y));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest ripe crops and sell them.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    announce(world.state.won
      ? `Harvest Festival Champion! ${world.state.coins} coins. Best ${best}.`
      : `The year is over. ${world.state.coins} coins. Best ${best}.`);
  }

  /** Play the sound for what just happened in the world. */
  function soundFor(events) {
    if (events & EVENT_ERROR) audio.error();
    else if (events & EVENT_HARVEST) audio.harvest();
    else if (events & EVENT_SELL) audio.coin();
    else if (events & EVENT_BUY) audio.buy();
    else if (events & EVENT_PLANT) audio.plant();
    else if (events & EVENT_WATER) audio.water();
    else if (events & EVENT_WEED) audio.weed();
    if (events & EVENT_DAY) audio.dawn();
    if (events & EVENT_WITHER) world.say('A thirsty crop withered — water every day!');
  }

  function handleClicks() {
    for (const point of input.takeClicks()) {
      const hit = input.classifyClick(point);
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        if (hit.kind !== 'mute') startGame();
        continue;
      }
      if (screen === SCREEN_PAUSED) {
        if (hit.kind === 'pause') screen = SCREEN_PLAY;
        continue;
      }
      if (hit.kind === 'plot') soundFor(world.usePlot(world.plotAt(hit.row, hit.col)));
      else if (hit.kind === 'seed') {
        world.state.selectedSeed = CROPS[hit.index].id;
        audio.buy();
      } else if (hit.kind === 'buy') soundFor(world.buySeed(CROPS[hit.index].id));
      else if (hit.kind === 'pond') {
        if (world.refillCan()) { audio.water(); world.say('Can refilled at the pond.'); }
        else world.say('The can is already full.');
      } else if (hit.kind === 'sleep') soundFor(world.endDay());
      else if (hit.kind === 'pause') screen = SCREEN_PAUSED;
      else if (hit.kind === 'mute') { const muted = audio.toggleMute(); announce(muted ? 'Muted.' : 'Sound on.'); }
      else if (hit.kind === 'sell') soundFor(world.sellAll());
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_SLEEP) soundFor(world.endDay());
    if (actions & ACTION_SELL) soundFor(world.sellAll());
    if (actions & ACTION_REFILL) {
      if (world.refillCan()) { audio.water(); world.say('Can refilled at the pond.'); }
      else world.say('The can is already full.');
    }
    for (let index = 0; index < CROPS.length; index += 1) {
      if (actions & (64 << index)) {
        world.state.selectedSeed = CROPS[index].id;
        audio.buy();
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClicks();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const events = world.step(STEP);
        soundFor(events);
        if (events & EVENT_OVER) { endYear(); break; }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, input.mouse, audio.isMuted());
  }

  // Leaving the tab pauses a running game rather than letting the day run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunnybrook Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
