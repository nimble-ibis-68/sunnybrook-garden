// Every tuning number, crop, season and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of real time in one garden day; N (or the Sleep button) ends the day early. */
export const DAY_SECONDS = 45;

/** The year is 28 days: four seasons of seven days. Reach the coin goal by day 28. */
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 600;
export const START_COINS = 40;

/** Water the can holds; one watering spends one unit. R (or the pond) refills it free. */
export const CAN_CAPACITY = 12;

/** Moisture a plot loses each day, and the days a thirsty crop survives before it withers. */
export const MOISTURE_PER_DAY = 35;
export const DRY_DAYS_TO_WITHER = 2;

/** Chance a weed sprouts on a planted plot at each day's end. */
export const WEED_CHANCE = 0.22;

/** Layout of the garden beds: 6 columns by 3 rows of plots. */
export const GARDEN = { x: 248, y: 72, cols: 6, rows: 3, plotW: 160, plotH: 148, gap: 8 };
/** The sidebar (seed shop) and the bottom panel (harvest + season calendar). */
export const SIDEBAR = { x: 8, y: 64, w: 232, h: 496 };
export const BOTTOM = { x: 8, y: 568, w: 1264, h: 144 };

/** The four crops: price to buy a seed, days of moist growth, sell price, favourite season. */
export const CROPS = [
  { id: 'carrot', name: 'Carrot', emoji: '🥕', seedPrice: 3, sellPrice: 8, growDays: 2, season: 'Spring', key: '1' },
  { id: 'tomato', name: 'Tomato', emoji: '🍅', seedPrice: 5, sellPrice: 14, growDays: 3, season: 'Summer', key: '2' },
  { id: 'pumpkin', name: 'Pumpkin', emoji: '🎃', seedPrice: 8, sellPrice: 22, growDays: 4, season: 'Autumn', key: '3' },
  { id: 'sunflower', name: 'Sunflower', emoji: '🌻', seedPrice: 6, sellPrice: 16, growDays: 3, season: 'Summer', key: '4' },
];

/** The year's seasons, in order, with their growth speed and palette. */
export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#bfe8a8', growth: 1.0 },
  { name: 'Summer', color: '#f2b234', sky: '#ffe9a8', growth: 1.25 },
  { name: 'Autumn', color: '#e07b39', sky: '#f6c89a', growth: 1.0 },
  { name: 'Winter', color: '#7fb2d9', sky: '#d8e8f2', growth: 0.6 },
];

/** A crop in its favourite season grows half a day faster and sells for a quarter more. */
export const FAVOURITE_GROWTH = 1.5;
export const FAVOURITE_SELL_BONUS = 0.25;

export const PALETTE = {
  backdrop: '#2e4a2f',
  hud: '#24402a',
  panel: '#f7f3e3',
  panelEdge: '#c9b98a',
  text: '#2b3a24',
  muted: '#6b7a5e',
  coin: '#f2c94c',
  soil: '#6b4a2f',
  soilDry: '#8a6a48',
  soilWet: '#4e3421',
  bedEdge: '#3d2c1c',
  leaf: '#3f9e4d',
  leafDark: '#2c7a38',
  water: '#4fc3f7',
  pond: '#5aa8d8',
  button: '#5b8c3e',
  buttonText: '#ffffff',
  danger: '#d94f3d',
  highlight: '#ffd94d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best coin total is kept between visits (this browser only). */
export const BEST_KEY = 'sunnybrook-garden.best-coins';
