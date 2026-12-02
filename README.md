# makefun-spring-garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Zhao3333/makefun-spring-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Zhao3333/makefun-spring-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Terracotta & Dew** is an original offline browser gardening game built with vanilla HTML5 Canvas, CSS, ES Modules, and procedural Web Audio. Manage 12 raised cedar beds across rotating 12-day seasons (Spring, Summer, Autumn) with seasonal courtyard palettes, persistent soil moisture and fertility, 6 distinct crop lifecycles (Crimson Radish, moisture-saving Silver Dewmint, regrowing Amber Snap-Pea, companion Sunthread Marigold, wind-hardy Lantern Squash, and heirloom Moonbell Melon), a copper watering can with oak rain-barrel refills, buildable courtyard upgrades (Cedar Beehive and Copper Drip Lines), a live woven harvest basket, Market Fair 1.5x multipliers, gardener ranks, and town basket orders.

## Run it

```sh
node serve.ts
# Then open http://127.0.0.1:8080/ in a desktop browser
```

To generate `/output` and `dossier.json` locally:

```sh
MAKEFUN_OUTPUT_DIR=./out node main.ts
```

## Controls

- **Mouse**: Left-click or click-and-drag across beds to water, sow, compost, or harvest mature crops in one stroke; click the left-side Rain Barrel to refill the watering can; scroll wheel to cycle seeds.
- **Keyboard**: `WASD` / Arrow keys move bed focus, `Space` / `Enter` act, `1`–`3` switch tools, `4`–`9` or `Q` / `E` select seeds, `B` builds Cedar Beehive, `G` installs Copper Drip Lines, `R` refills water, `N` advances to the next day, `H` opens the Almanac, and `M` toggles audio.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
