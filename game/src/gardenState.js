import { buildSeasonSchedule, DAYS_PER_SEASON, getOrderForIndex, SEASONS } from './calendar.js';
import { CROP_ORDER, getCrop } from './crops.js';

export const GRID_COLS = 4;
export const GRID_ROWS = 3;
export const PLOT_COUNT = GRID_COLS * GRID_ROWS;
export const MAX_CAN_WATER = 8;
export const RICH_SOIL_THRESHOLD = 74;
export const UPGRADES = {
  beehive: { id: 'beehive', name: 'Cedar Beehive', cost: 75, short: 'Beehive' },
  drip: { id: 'drip', name: 'Copper Drip', cost: 95, short: 'Drip' },
};

function createEmptyPlot(index) {
  return {
    index,
    row: Math.floor(index / GRID_COLS),
    col: index % GRID_COLS,
    cropId: null,
    growth: 0,
    stage: 0, // 0: seed, 1: sprout, 2: budding/vine, 3: mature
    moisture: 54,
    fertility: 66,
    wateredToday: false,
    marigoldBoost: false,
    mintShield: false,
    fertilizedToday: false,
    justGrew: false,
  };
}

function stageFromProgress(crop, growth) {
  if (!crop) return 0;
  const ratio = growth / crop.daysToMature;
  if (ratio >= 1) return 3;
  if (ratio >= 0.58) return 2;
  if (ratio >= 0.24) return 1;
  return 0;
}

export function getNeighborIndices(index) {
  const row = Math.floor(index / GRID_COLS);
  const col = index % GRID_COLS;
  const list = [];
  if (row > 0) list.push((row - 1) * GRID_COLS + col);
  if (row < GRID_ROWS - 1) list.push((row + 1) * GRID_COLS + col);
  if (col > 0) list.push(row * GRID_COLS + (col - 1));
  if (col < GRID_COLS - 1) list.push(row * GRID_COLS + (col + 1));
  return list;
}

export class GardenState {
  constructor() {
    this.seasonIndex = 0;
    this.day = 1;
    this.schedule = buildSeasonSchedule(this.seasonIndex);
    this.coins = 54;
    this.seasonScore = 0;
    this.canWater = MAX_CAN_WATER;
    this.compostCount = 2;
    this.selectedTool = 'water'; // 'water' | 'tend' | 'compost'
    this.selectedSeed = 'radish';
    this.selectedPlot = 6;
    this.hoveredPlot = -1;
    this.hoverBarrel = false;
    this.orderIndex = 0;
    this.muted = false;
    this.totalHarvested = 0;
    this.upgrades = { beehive: false, drip: false };

    this.seeds = {
      radish: 4,
      dewmint: 2,
      snappea: 2,
      marigold: 2,
      squash: 2,
      moonmelon: 1,
    };

    this.harvest = {
      radish: 0,
      dewmint: 0,
      snappea: 0,
      marigold: 0,
      squash: 0,
      moonmelon: 0,
    };

    this.plots = Array.from({ length: PLOT_COUNT }, (_, idx) => createEmptyPlot(idx));
    this.seedStarterLayout();

    this.effects = []; // Floating labels and tactile feedback pops
    this.particles = []; // Soil crumbs, water droplets, petals, harvest sparks
    this.banner = null; // Non-intrusive milestone toast above the beds
    this.bannerPaused = false;
    this.canAnim = {
      active: false,
      plotIndex: 6,
      timer: 0,
      duration: 1.05,
    };
    this.dayTransition = {
      active: false,
      timer: 0,
      duration: 0.45,
    };
    this.chronicle = {
      badge: 'Spring Day 1',
      text: 'Morning dew softens the beds. Pair Marigold (+25% value) and Dewmint (-35% drying) while timing Day 6 Market Fair.',
    };
    this.listeners = new Set();
    this.recomputeCompanionAuras();
  }

  seedStarterLayout() {
    const starters = [
      { idx: 1, cropId: 'radish', growth: 1.0, moisture: 46, fertility: 72 },
      { idx: 2, cropId: 'snappea', growth: 1.1, moisture: 68, fertility: 70 },
      { idx: 5, cropId: 'marigold', growth: 1.8, moisture: 64, fertility: 74 },
      { idx: 8, cropId: 'squash', growth: 1.0, moisture: 42, fertility: 68 },
      { idx: 10, cropId: 'dewmint', growth: 1.2, moisture: 62, fertility: 66 },
    ];
    for (const s of starters) {
      const p = this.plots[s.idx];
      const crop = getCrop(s.cropId);
      p.cropId = s.cropId;
      p.growth = s.growth;
      p.stage = stageFromProgress(crop, p.growth);
      p.moisture = s.moisture;
      p.fertility = s.fertility;
    }
    this.plots[4].moisture = 32;
    this.plots[6].moisture = 70;
    this.plots[6].fertility = 82;
    this.plots[11].moisture = 30;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() { for (const fn of this.listeners) fn(this); }
  log(badge, text) { this.chronicle = { badge, text }; this.notify(); }

  getTodayInfo() {
    return this.schedule[this.day - 1];
  }

  getSeasonName() {
    return SEASONS[this.seasonIndex % SEASONS.length];
  }

  getGardenerRank() {
    if (this.seasonScore >= 900) return 'Master';
    if (this.seasonScore >= 450) return 'Botanist';
    if (this.seasonScore >= 150) return 'Grower';
    return 'Sprout';
  }

  getCurrentOrder() {
    return getOrderForIndex(this.orderIndex);
  }

  getNextFairInfo() {
    const today = this.getTodayInfo();
    if (today.isFair) {
      return {
        isToday: true,
        day: today.day,
        featuredCrops: today.featuredCrops,
        featuredNames: today.featuredCrops.map((id) => getCrop(id).shortName),
      };
    }
    const nextFairDay = this.day < 6 ? 6 : 12;
    const fairEntry = this.schedule[nextFairDay - 1];
    return {
      isToday: false,
      day: nextFairDay,
      featuredCrops: fairEntry.featuredCrops,
      featuredNames: fairEntry.featuredCrops.map((id) => getCrop(id).shortName),
    };
  }

  isPlotThirsty(plot) {
    if (!plot || !plot.cropId || plot.stage >= 3) return false;
    const crop = getCrop(plot.cropId);
    return Boolean(crop && plot.moisture < crop.minMoistureToGrow);
  }

  isPlotRichSoil(plot) {
    return Boolean(plot && plot.fertility >= RICH_SOIL_THRESHOLD);
  }

  getMarigoldSources() {
    const sources = [];
    for (const plot of this.plots) {
      if (plot.cropId === 'marigold' && plot.stage >= 2) {
        sources.push({
          sourceIndex: plot.index,
          targets: getNeighborIndices(plot.index),
        });
      }
    }
    return sources;
  }

  getMintSources() {
    const sources = [];
    for (const plot of this.plots) {
      if (plot.cropId === 'dewmint' && plot.stage >= 2) {
        sources.push({
          sourceIndex: plot.index,
          targets: getNeighborIndices(plot.index),
        });
      }
    }
    return sources;
  }

  getOrderNeedSet() {
    const order = this.getCurrentOrder();
    const allNeeded = new Set(Object.keys(order.req));
    const missing = new Set();
    for (const [cropId, need] of Object.entries(order.req)) {
      if ((this.harvest[cropId] ?? 0) < need) missing.add(cropId);
    }
    return { allNeeded, missing };
  }

  setBanner(banner) {
    this.banner = {
      id: Math.random(),
      age: 0,
      duration: banner.duration ?? 3.6,
      ...banner,
    };
  }

  dismissBanner() {
    if (!this.banner) return;
    this.banner = null;
    this.notify();
  }

  isCropFeaturedToday(cropId) {
    const today = this.getTodayInfo();
    return today.isFair && today.featuredCrops.includes(cropId);
  }

  getCropSellPrice(cropId, hasAuraBonus = false, hasRichSoil = false) {
    const crop = getCrop(cropId);
    if (!crop) return 0;
    let price = crop.sellPrice;
    if (this.isCropFeaturedToday(cropId)) {
      price = Math.round(price * 1.5);
    }
    if (this.upgrades.beehive) {
      price = Math.round(price * 1.15);
    }
    if (hasAuraBonus) {
      price = Math.round(price * 1.25);
    }
    if (hasRichSoil) {
      price = Math.round(price * 1.15);
    }
    return price;
  }

  buyUpgrade(id) {
    const up = UPGRADES[id];
    if (!up || this.upgrades[id]) return { ok: false };
    if (this.coins < up.cost) {
      this.log('Treasury Low', `Need ${up.cost}g to build ${up.name}. Harvest and sell crops first!`);
      return { ok: false };
    }
    this.coins -= up.cost;
    this.upgrades[id] = true;
    this.seasonScore += 45;
    for (const p of this.plots) {
      if (id === 'drip') p.moisture = Math.min(100, p.moisture + 18);
      else if (id === 'beehive') p.fertility = Math.min(100, p.fertility + 6);
    }
    const fx = id === 'beehive' ? '+15% Harvest Value · Bees Pollinating' : '+18% Dawn Moisture Across All Beds';
    this.setBanner({
      kind: 'order', title: `COURTYARD UPGRADE · ${up.name.toUpperCase()}`, detail: fx,
      reward: id === 'beehive' ? '🐝 +15% Value' : '💧 Auto-Drip', duration: 4.0,
    });
    this.log('Upgrade Built', `Installed ${up.name} in the courtyard (${fx}).`);
    return { ok: true, id };
  }

  recomputeCompanionAuras() {
    for (const plot of this.plots) {
      plot.marigoldBoost = false;
      plot.mintShield = false;
    }
    for (const plot of this.plots) {
      if (plot.cropId === 'marigold' && plot.stage >= 2) {
        for (const nIdx of getNeighborIndices(plot.index)) {
          this.plots[nIdx].marigoldBoost = true;
        }
      }
      if (plot.cropId === 'dewmint' && plot.stage >= 2) {
        plot.mintShield = true;
        for (const nIdx of getNeighborIndices(plot.index)) {
          this.plots[nIdx].mintShield = true;
        }
      }
    }
  }

  pushEffect(effect) {
    this.effects.push({
      id: Math.random(),
      age: 0,
      duration: effect.duration ?? 1.05,
      ...effect,
    });
  }

  spawnParticles(kind, plotIndex, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 28 + Math.random() * 54;
      this.particles.push({
        kind,
        plotIndex,
        ox: (Math.random() - 0.5) * 34,
        oy: (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 36,
        size: 2.4 + Math.random() * 2.6,
        age: 0,
        duration: 0.55 + Math.random() * 0.35,
      });
    }
  }

  setTool(tool) {
    if (!['water', 'tend', 'compost'].includes(tool)) return;
    this.selectedTool = tool;
    this.notify();
  }

  setSeed(cropId) {
    if (!CROP_ORDER.includes(cropId)) return;
    this.selectedSeed = cropId;
    this.selectedTool = 'tend';
    this.notify();
  }

  cycleSeed(delta) {
    const idx = CROP_ORDER.indexOf(this.selectedSeed);
    const next = (idx + delta + CROP_ORDER.length) % CROP_ORDER.length;
    this.setSeed(CROP_ORDER[next]);
  }

  selectPlot(index) {
    if (index < 0 || index >= PLOT_COUNT) return;
    this.selectedPlot = index;
    this.notify();
  }

  moveSelection(dCol, dRow) {
    const row = Math.floor(this.selectedPlot / GRID_COLS);
    const col = this.selectedPlot % GRID_COLS;
    const nextCol = Math.max(0, Math.min(GRID_COLS - 1, col + dCol));
    const nextRow = Math.max(0, Math.min(GRID_ROWS - 1, row + dRow));
    this.selectPlot(nextRow * GRID_COLS + nextCol);
  }

  refillCan() {
    if (this.canWater >= MAX_CAN_WATER) {
      this.log('Rain Barrel', 'Your copper watering can is already brimming full (8/8).');
      return { ok: false, kind: 'noop' };
    }
    this.canWater = MAX_CAN_WATER;
    this.pushEffect({ kind: 'barrel-splash', text: 'Refilled 8/8', color: '#1d6c92' });
    this.log('Rain Barrel', 'Dipped the copper can into the oak rain barrel. Water restored to 8/8.');
    return { ok: true, kind: 'refill' };
  }

  waterPlot(index) {
    const plot = this.plots[index];
    if (!plot) return { ok: false };
    this.selectedPlot = index;
    if (this.canWater <= 0) {
      this.log('Can Empty', 'Your watering can is empty! Click the Rain Barrel or press R to refill.');
      return { ok: false, kind: 'empty-can' };
    }
    this.canWater -= 1;
    const before = plot.moisture;
    plot.moisture = Math.min(100, plot.moisture + 44);
    plot.wateredToday = true;
    this.canAnim = { active: true, plotIndex: index, timer: 0, duration: 1.05 };
    this.spawnParticles('water', index, 14);
    const gained = Math.round(plot.moisture - before);
    this.pushEffect({ kind: 'water', plotIndex: index, text: gained >= 1 ? `+${gained}% Dew` : 'Soaked', color: '#1b6d94' });
    this.log('Watered', `Bed #${index + 1} soaked to ${Math.round(plot.moisture)}% moisture (${this.canWater}/${MAX_CAN_WATER} left in can).`);
    return { ok: true, kind: 'water' };
  }

  plantSeed(index, cropId = this.selectedSeed) {
    const plot = this.plots[index];
    const crop = getCrop(cropId);
    if (!plot || !crop) return { ok: false };
    if (plot.cropId !== null) return { ok: false, kind: 'occupied' };
    if ((this.seeds[cropId] ?? 0) <= 0) {
      this.log('Out of Seeds', `No ${crop.name} seeds left in pouch — buy another seed on the right.`);
      return { ok: false, kind: 'no-seed' };
    }
    this.seeds[cropId] -= 1;
    plot.cropId = cropId; plot.growth = 0; plot.stage = 0; plot.justGrew = false;
    this.recomputeCompanionAuras();
    this.spawnParticles('soil', index, 10);
    this.pushEffect({ kind: 'plant', plotIndex: index, text: `Sowed ${crop.shortName}`, color: '#3f6e34' });
    this.log('Planted', `Sowed ${crop.name} in Bed #${index + 1}. Keep moisture above ${crop.minMoistureToGrow}% overnight.`);
    return { ok: true, kind: 'plant' };
  }

  applyCompost(index) {
    const plot = this.plots[index];
    if (!plot) return { ok: false };
    if (this.compostCount <= 0) {
      this.log('No Compost', 'Out of organic compost. Complete Town Basket Orders to earn more compost.');
      return { ok: false, kind: 'no-compost' };
    }
    if (plot.fertility >= 98) {
      this.log('Rich Loam', `Bed #${index + 1} is already peak fertility (${Math.round(plot.fertility)}%).`);
      return { ok: false, kind: 'noop' };
    }
    this.compostCount -= 1;
    plot.fertility = Math.min(100, plot.fertility + 36);
    plot.fertilizedToday = true;
    this.spawnParticles('compost', index, 12);
    this.pushEffect({ kind: 'compost', plotIndex: index, text: '+36% Rich Loam', color: '#7a4d22' });
    this.log('Composted', `Spread organic compost on Bed #${index + 1} (Fertility ${Math.round(plot.fertility)}% — Rich Loam bonus active!).`);
    return { ok: true, kind: 'compost' };
  }

  harvestPlot(index) {
    const plot = this.plots[index];
    if (!plot || !plot.cropId || plot.stage < 3) return { ok: false };
    const crop = getCrop(plot.cropId);
    const hasAura = plot.marigoldBoost;
    const hasRich = this.isPlotRichSoil(plot);
    const baseFairPrice = this.getCropSellPrice(plot.cropId, false, false);
    const fullPrice = this.getCropSellPrice(plot.cropId, hasAura, hasRich);
    const qualityTip = Math.max(0, fullPrice - baseFairPrice);

    this.harvest[plot.cropId] = (this.harvest[plot.cropId] ?? 0) + 1;
    this.totalHarvested += 1;
    this.seasonScore += fullPrice;
    if (qualityTip > 0) {
      this.coins += qualityTip;
    }

    if (crop.regrowStage !== null) {
      plot.stage = crop.regrowStage;
      plot.growth = crop.daysToMature - 2;
      plot.fertility = Math.max(24, plot.fertility - 10);
      plot.justGrew = false;
    } else {
      plot.cropId = null;
      plot.growth = 0;
      plot.stage = 0;
      plot.fertility = Math.max(20, plot.fertility - 16);
      plot.justGrew = false;
    }

    this.recomputeCompanionAuras();
    this.spawnParticles('harvest', index, 16);
    const bonusNote = qualityTip > 0 ? ` (+${qualityTip}g bonus)` : '';
    this.pushEffect({
      kind: 'harvest',
      plotIndex: index,
      text: `+1 ${crop.shortName}${bonusNote}`,
      color: '#a84b18',
      duration: 1.35,
    });
    this.chronicle = {
      badge: 'Harvested',
      text: `Picked ${crop.name} into Harvest Basket (${fullPrice}g value${hasAura ? ' · Marigold Aura' : ''}${hasRich ? ' · Rich Loam' : ''}).`,
    };
    this.notify();
    return { ok: true, kind: 'harvest' };
  }

  interactPlot(index) {
    const plot = this.plots[index];
    if (!plot) return { ok: false };
    this.selectedPlot = index;

    // Mature crops always harvest immediately on click regardless of active tool.
    if (plot.cropId && plot.stage >= 3) {
      return this.harvestPlot(index);
    }

    if (this.selectedTool === 'water') {
      return this.waterPlot(index);
    }
    if (this.selectedTool === 'compost') {
      return this.applyCompost(index);
    }
    if (plot.cropId === null) {
      return this.plantSeed(index, this.selectedSeed);
    }
    return this.waterPlot(index);
  }

  buySeed(cropId) {
    const crop = getCrop(cropId);
    if (!crop) return { ok: false };
    if (this.coins < crop.seedCost) {
      this.log('Treasury Low', `Need ${crop.seedCost}g to buy ${crop.name} seeds. Harvest and sell crops first!`);
      return { ok: false };
    }
    this.coins -= crop.seedCost;
    this.seeds[cropId] = (this.seeds[cropId] ?? 0) + 1;
    this.selectedSeed = cropId;
    this.selectedTool = 'tend';
    this.log('Seed Bought', `Purchased 1 ${crop.name} seed packet for ${crop.seedCost}g.`);
    return { ok: true };
  }

  sellHarvest(cropId) {
    const qty = this.harvest[cropId] ?? 0;
    if (qty <= 0) return { ok: false };
    const crop = getCrop(cropId);
    const isFair = this.isCropFeaturedToday(cropId);
    const unit = this.getCropSellPrice(cropId, false, false);
    const earned = unit * qty;
    this.harvest[cropId] = 0;
    this.coins += earned;
    this.setBanner({
      kind: isFair ? 'fair-sale' : 'sale',
      title: isFair ? 'MARKET FAIR SALE · 1.5×' : 'HARVEST SOLD',
      detail: `${qty}× ${crop.name} @ ${unit}g`, reward: `+${earned}g`, duration: 3.8,
    });
    this.log(isFair ? 'Fair 1.5× Sale' : 'Sold', `Sold ${qty}× ${crop.name} for ${earned}g${isFair ? ' (Market Fair 1.5×!)' : ''}.`);
    return { ok: true, earned };
  }

  sellAllHarvest() {
    let totalEarned = 0;
    let totalItems = 0;
    let fairItems = 0;
    const soldParts = [];
    for (const cropId of CROP_ORDER) {
      const qty = this.harvest[cropId] ?? 0;
      if (qty > 0) {
        totalItems += qty;
        const crop = getCrop(cropId);
        const unit = this.getCropSellPrice(cropId, false, false);
        if (this.isCropFeaturedToday(cropId)) fairItems += qty;
        totalEarned += unit * qty;
        soldParts.push(`${qty}× ${crop.shortName}`);
        this.harvest[cropId] = 0;
      }
    }
    if (totalItems === 0) return { ok: false };
    this.coins += totalEarned;
    this.setBanner({
      kind: fairItems > 0 ? 'fair-sale' : 'sale',
      title: fairItems > 0 ? 'MARKET FAIR SALE · 1.5×' : 'BASKET SOLD',
      detail: soldParts.join(' · '),
      reward: `+${totalEarned}g`,
      duration: 3.8,
    });
    this.chronicle = {
      badge: fairItems > 0 ? 'Fair 1.5× Sale' : 'Market Sale',
      text: `Sold ${totalItems} harvested crops for ${totalEarned}g.`,
    };
    this.notify();
    return { ok: true, earned: totalEarned };
  }

  canFulfillOrder() {
    const order = this.getCurrentOrder();
    return Object.entries(order.req).every(([cropId, qty]) => (this.harvest[cropId] ?? 0) >= qty);
  }

  fulfillOrder() {
    if (!this.canFulfillOrder()) return { ok: false };
    const order = this.getCurrentOrder();
    for (const [cropId, qty] of Object.entries(order.req)) {
      this.harvest[cropId] -= qty;
    }
    this.coins += order.bonusCoins;
    this.compostCount += order.bonusCompost;
    this.seasonScore += order.bonusCoins;
    this.orderIndex += 1;
    const nextOrder = this.getCurrentOrder();
    this.setBanner({
      kind: 'order',
      title: 'ORDER DELIVERED',
      detail: `${order.title} · Next: ${nextOrder.title}`,
      reward: `+${order.bonusCoins}g · +${order.bonusCompost} Compost`,
      duration: 4.2,
    });
    this.chronicle = {
      badge: 'Order Complete',
      text: `Delivered "${order.title}"! Earned +${order.bonusCoins}g and +${order.bonusCompost} organic compost.`,
    };
    this.notify();
    return { ok: true };
  }

  advanceDay() {
    const prevWeather = this.getTodayInfo().weather;
    let grewCount = 0;
    let maturedCount = 0;
    let dryCount = 0;

    for (const plot of this.plots) {
      const crop = getCrop(plot.cropId);
      const moistureBeforeDry = plot.moisture;
      plot.justGrew = false;

      if (crop) {
        if (moistureBeforeDry >= crop.minMoistureToGrow) {
          let step = 1;
          if (plot.fertility >= RICH_SOIL_THRESHOLD && moistureBeforeDry >= 62) {
            step = 1.25;
          } else if (plot.fertility < 34) {
            step = 0.78;
          }
          const prevStage = plot.stage;
          plot.growth = Math.min(crop.daysToMature, plot.growth + step);
          plot.stage = stageFromProgress(crop, plot.growth);
          if (plot.stage > prevStage) {
            grewCount += 1;
            plot.justGrew = true;
            if (plot.stage === 3) maturedCount += 1;
          }
        } else {
          dryCount += 1;
        }
      } else {
        plot.fertility = Math.min(100, plot.fertility + 12);
      }

      if (plot.marigoldBoost) {
        plot.fertility = Math.min(100, plot.fertility + 10);
      }
      if (this.upgrades.beehive) {
        plot.fertility = Math.min(100, plot.fertility + 3);
      }

      // Moisture carryover into the next day with Dewmint, Copper Drip & hardy-leaf conservation
      let evap = prevWeather.evaporation;
      if (plot.mintShield && evap > 0) {
        evap = Math.round(evap * 0.65);
      }
      if (crop && crop.windResistant && prevWeather.id === 'breezy') {
        evap = Math.round(evap * 0.7);
      }
      if (!crop && evap > 0) {
        evap = Math.round(evap * 0.75);
      }
      const dripGain = this.upgrades.drip ? 18 : 0;
      plot.moisture = Math.max(10, Math.min(100, plot.moisture - evap + prevWeather.rainGain + dripGain));
      plot.wateredToday = false;
      plot.fertilizedToday = false;
    }

    if (prevWeather.rainGain > 0) {
      this.canWater = Math.min(MAX_CAN_WATER, this.canWater + 4);
    }

    let seasonRolled = false;
    if (this.day >= DAYS_PER_SEASON) {
      this.seasonIndex += 1;
      this.day = 1;
      this.schedule = buildSeasonSchedule(this.seasonIndex);
      seasonRolled = true;
    } else {
      this.day += 1;
    }

    this.recomputeCompanionAuras();
    this.dayTransition = { active: true, timer: 0, duration: 0.45 };

    const today = this.getTodayInfo();
    const parts = [];
    if (seasonRolled) {
      const nextFair = this.getNextFairInfo();
      parts.push(`Welcome to ${this.getSeasonName()}! Fair crops now ${nextFair.featuredNames.join(' & ')} (1.5×)`);
    }
    if (prevWeather.rainGain > 0) parts.push('Overnight rain soaked all beds');
    if (maturedCount > 0) parts.push(`${maturedCount} crop${maturedCount > 1 ? 's' : ''} ready to harvest`);
    if (grewCount > 0) parts.push(`${grewCount} bed${grewCount > 1 ? 's' : ''} advanced overnight`);
    if (dryCount > 0) parts.push(`${dryCount} bed${dryCount > 1 ? 's' : ''} need water`);
    if (today.isFair) {
      const fNames = today.featuredCrops.map((id) => getCrop(id).shortName).join(' & ');
      parts.push(`Market Fair today: 1.5× on ${fNames}`);
    } else {
      parts.push(today.weather.note);
    }

    this.chronicle = {
      badge: `${this.getSeasonName()} Day ${this.day}`,
      text: parts.join(' · '),
    };

    const summary = [];
    if (grewCount > 0) summary.push(`${grewCount} grew`);
    if (maturedCount > 0) summary.push(`${maturedCount} ready`);
    if (dryCount > 0) summary.push(`${dryCount} thirsty`);
    if (this.upgrades.drip) summary.push('Drip +18%');

    this.setBanner({
      kind: today.isFair ? 'fair-day' : seasonRolled ? 'order' : 'new-day',
      title: seasonRolled
        ? `${this.getSeasonName().toUpperCase()} ARRIVES · DAY 1`
        : today.isFair
        ? `${this.getSeasonName().toUpperCase()} DAY ${this.day} · MARKET FAIR ×1.5`
        : `${this.getSeasonName().toUpperCase()} DAY ${this.day} · ${today.weather.label.toUpperCase()}`,
      detail: summary.length ? summary.join(' · ') : today.weather.note,
      reward: seasonRolled
        ? `Fair: ${this.getNextFairInfo().featuredNames.join(' & ')}`
        : today.isFair
        ? `1.5× ${today.featuredCrops.map((id) => getCrop(id).shortName).join(' & ')}`
        : `${today.weather.label} Morning`,
      duration: 3.4,
    });
    this.notify();
    return { grewCount, maturedCount, dryCount };
  }
}
