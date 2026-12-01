# Sunnybrook Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/nimble-ibis-68/sunnybrook-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/nimble-ibis-68/sunnybrook-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200

A complete gardening game built for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200): plant seeds in 18 beds, keep the soil moist with the watering can in hand, harvest ripe crops, sell them from the harvest basket, and beat the 600-coin goal before the 28-day year ends.

Try make.fun with my referral link: https://make.fun/r/3cjmmjyw

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080).

- **Plant / water / harvest:** click a plot — an empty plot plants the selected seed, a thirsty crop gets watered, a ripe crop gets harvested. Weeds and withered crops clear with a click.
- **Seeds:** click a seed card (or press 1–4) to pick it; the Buy button buys one more seed.
- **Water:** the can holds 12 waterings. Click the pond (or press R) to refill it free.
- **Sell:** press S (or the Sell all button) to sell everything in the harvest basket.
- **Day:** a day lasts 45 seconds; press N (or Sleep) to end it early. Crops grow only in moist soil.
- **Pause:** P or Esc — **Mute:** M

## The garden

Four crops — carrot, tomato, pumpkin, sunflower — each with its own growth time, seed price and sell price, and each with a favourite season: in-season crops grow half a day faster and sell for a quarter more. Summer grows fastest, winter slowest. A crop left thirsty for two days withers. Weeds sprout on planted plots and must be cleared. The season calendar at the bottom shows all 28 days of the year, four seasons of seven days; reach 600 coins by Day 28 to win the Harvest Festival.

## Screenshots

| | |
| --- | --- |
| Title screen | Day 2 in Spring, beds at several stages |
| Day 5, a field of ripe crops | Day 15, Autumn replanting |

See `screenshots/` (the first by name is the cover).

## Layout

- `game/` — the playable game as static files, no network requests, no build step
- `game/src/` — the source, one job per file: `config.js` (tuning, crops, seasons), `random.js` (seeded RNG), `layout.js` (clickable rectangles), `input.js` (keyboard/mouse), `world.js` (rules: planting, watering, growth, seasons, economy), `render.js` (all drawing and HUD), `audio.js` (WebAudio bleeps), `shots.js` (screenshot staging), `main.js` (fixed 1/60 loop)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `shots.json` — the four screenshot scenes (`?shot=start|play|harvest|season&seed=N`)
- `shot.mjs` — the screenshot driver (Chrome DevTools Protocol)

## License

MIT — see `LICENSE`.
