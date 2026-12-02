import { buildSeasonSchedule, DAYS_PER_SEASON, getOrderForIndex, SEASONS } from './calendar.js';
import { CROP_ORDER, getCrop } from './crops.js';

export const GRID_COLS = 4;
export const GRID_ROWS = 3;
export const PLOT_COUNT = GRID_COLS * GRID_ROWS;
export const MAX_CAN_WATER = 8;

function createEmptyPlot(index) {
  return {
    index,
    row: Math.floor(index / GRID_COLS),
    col: index % GRID_COLS,
    cropId: null,
    growth: 0,
    stage: 0, // 0: seed, 1: sprout, 2: budding/vine, 3: mature
    moisture: 52,
    fertility: 66,
    wateredToday: false,
    marigoldBoost: false,
    fertilizedToday: false,
  };
}

function stageFromProgress(crop, growth) {
  if (!crop) return 0;
  const ratio = growth / crop.daysToMature;
  if (ratio >= 1) return 3;
  if (ratio >= 0.6) return 2;
  if (ratio >= 0.25) return 1;
  return 0;
}

function getNeighborIndices(index) {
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
    this.coins = 48;
    this.seasonScore = 0;
    this.canWater = MAX_CAN_WATER;
    this.compostCount = 2;
    this.selectedTool = 'water'; // 'water' | 'tend' | 'compost'
    this.selectedSeed = 'radish';
    this.selectedPlot = 5;
    this.hoveredPlot = -1;
    this.hoverBarrel = false;
    this.orderIndex = 0;
    this.muted = false;

    this.seeds = {
      radish: 4,
      snappea: 2,
      marigold: 2,
      squash: 1,
      moonmelon: 1,
    };

    this.harvest = {
      radish: 0,
      snappea: 0,
      marigold: 0,
      squash: 0,
      moonmelon: 0,
    };

    this.plots = Array.from({ length: PLOT_COUNT }, (_, idx) => createEmptyPlot(idx));
    this.seedStarterLayout();

    this.effects = []; // Floating text / water splashes / harvest pops
    this.banner = null; // Stage milestone card (Fair 1.5x sale, Order delivered, New Day)
    this.bannerPaused = false;
    this.canAnim = {
      active: false,
      plotIndex: 5,
      timer: 0,
      duration: 0.95,
    };
    this.dayTransition = {
      active: false,
      timer: 0,
      duration: 0.45,
    };
    this.chronicle = {
      badge: 'Spring Day 1',
      text: 'Soil is cool with morning dew. Water beds, sow seeds, and plan harvests for the Day 6 Market Fair.',
    };
    this.listeners = new Set();
    this.recomputeAuras();
  }

  seedStarterLayout() {
    // Give the garden an inviting lived-in opening while leaving plenty of beds open to sow.
    const starters = [
      { idx: 1, cropId: 'radish', growth: 1, moisture: 38, fertility: 72 },
      { idx: 2, cropId: 'snappea', growth: 1, moisture: 68, fertility: 68 },
      { idx: 5, cropId: 'marigold', growth: 1.4, moisture: 62, fertility: 70 },
      { idx: 8, cropId: 'squash', growth: 0.9, moisture: 34, fertility: 64 },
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
    this.plots[4].moisture = 28;
    this.plots[6].moisture = 74;
    this.plots[6].fertility = 82;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) fn(this);
  }

  getTodayInfo() {
    return this.schedule[this.day - 1];
  }

  getSeasonName() {
    return SEASONS[this.seasonIndex % SEASONS.length];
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
      duration: banner.duration ?? 3.0,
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

  getCropSellPrice(cropId, hasAuraBonus = false) {
    const crop = getCrop(cropId);
    if (!crop) return 0;
    let price = crop.sellPrice;
    if (this.isCropFeaturedToday(cropId)) {
      price = Math.round(price * 1.5);
    }
    if (hasAuraBonus) {
      price = Math.round(price * 1.25);
    }
    return price;
  }

  recomputeAuras() {
    for (const plot of this.plots) {
      plot.marigoldBoost = false;
    }
    for (const plot of this.plots) {
      if (plot.cropId === 'marigold' && plot.stage >= 2) {
        for (const nIdx of getNeighborIndices(plot.index)) {
          this.plots[nIdx].marigoldBoost = true;
        }
      }
    }
  }

  pushEffect(effect) {
    this.effects.push({
      id: Math.random(),
      age: 0,
      duration: effect.duration ?? 0.9,
      ...effect,
    });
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
      this.chronicle = {
        badge: 'Rain Barrel',
        text: 'Your copper watering can is already brimming full (8/8).',
      };
      this.notify();
      return { ok: false, kind: 'noop' };
    }
    this.canWater = MAX_CAN_WATER;
    this.pushEffect({ kind: 'barrel-splash', text: 'Can Refilled 8/8', color: '#2b7ba4' });
    this.chronicle = {
      badge: 'Rain Barrel',
      text: 'Dipped the watering can into the stone rain barrel. Water restored to 8/8.',
    };
    this.notify();
    return { ok: true, kind: 'refill' };
  }

  waterPlot(index) {
    const plot = this.plots[index];
    if (!plot) return { ok: false };
    this.selectedPlot = index;
    if (this.canWater <= 0) {
      this.chronicle = {
        badge: 'Can Empty',
        text: 'Your watering can is empty! Click the Rain Barrel or press R to refill.',
      };
      this.notify();
      return { ok: false, kind: 'empty-can' };
    }
    this.canWater -= 1;
    const before = plot.moisture;
    plot.moisture = Math.min(100, plot.moisture + 42);
    plot.wateredToday = true;
    this.canAnim = {
      active: true,
      plotIndex: index,
      timer: 0,
      duration: 0.95,
    };
    this.pushEffect({
      kind: 'water',
      plotIndex: index,
      text: plot.moisture - before >= 1 ? `+${Math.round(plot.moisture - before)}% Moisture` : 'Freshly Watered',
      color: '#1e6e96',
    });
    this.chronicle = {
      badge: 'Watered',
      text: `Bed #${index + 1} soaked to ${Math.round(plot.moisture)}% moisture (${this.canWater}/${MAX_CAN_WATER} left in can).`,
    };
    this.notify();
    return { ok: true, kind: 'water' };
  }

  plantSeed(index, cropId = this.selectedSeed) {
    const plot = this.plots[index];
    const crop = getCrop(cropId);
    if (!plot || !crop) return { ok: false };
    if (plot.cropId !== null) return { ok: false, kind: 'occupied' };
    if ((this.seeds[cropId] ?? 0) <= 0) {
      this.chronicle = {
        badge: 'Out of Seeds',
        text: `No ${crop.name} seeds left in pouch — buy another seed on the right.`,
      };
      this.notify();
      return { ok: false, kind: 'no-seed' };
    }
    this.seeds[cropId] -= 1;
    plot.cropId = cropId;
    plot.growth = 0;
    plot.stage = 0;
    this.recomputeAuras();
    this.pushEffect({
      kind: 'plant',
      plotIndex: index,
      text: `Planted ${crop.shortName}`,
      color: '#4e753d',
    });
    this.chronicle = {
      badge: 'Planted',
      text: `Sowed ${crop.name} in Bed #${index + 1}. Keep moisture above ${crop.minMoistureToGrow}% overnight.`,
    };
    this.notify();
    return { ok: true, kind: 'plant' };
  }

  applyCompost(index) {
    const plot = this.plots[index];
    if (!plot) return { ok: false };
    if (this.compostCount <= 0) {
      this.chronicle = {
        badge: 'No Compost',
        text: 'Out of organic compost. Complete Town Basket Orders to earn more compost.',
      };
      this.notify();
      return { ok: false, kind: 'no-compost' };
    }
    if (plot.fertility >= 98) {
      this.chronicle = {
        badge: 'Rich Soil',
        text: `Bed #${index + 1} is already peak fertility (${Math.round(plot.fertility)}%).`,
      };
      this.notify();
      return { ok: false, kind: 'noop' };
    }
    this.compostCount -= 1;
    plot.fertility = Math.min(100, plot.fertility + 35);
    plot.fertilizedToday = true;
    this.pushEffect({
      kind: 'compost',
      plotIndex: index,
      text: `+35% Fertility`,
      color: '#79522d',
    });
    this.chronicle = {
      badge: 'Composted',
      text: `Spread rich compost on Bed #${index + 1} (Fertility now ${Math.round(plot.fertility)}%).`,
    };
    this.notify();
    return { ok: true, kind: 'compost' };
  }

  harvestPlot(index) {
    const plot = this.plots[index];
    if (!plot || !plot.cropId || plot.stage < 3) return { ok: false };
    const crop = getCrop(plot.cropId);
    const hasAura = plot.marigoldBoost;
    const count = 1;
    this.harvest[plot.cropId] = (this.harvest[plot.cropId] ?? 0) + count;
    const estValue = this.getCropSellPrice(plot.cropId, hasAura);
    this.seasonScore += estValue;

    if (crop.regrowStage !== null) {
      plot.stage = crop.regrowStage;
      plot.growth = crop.daysToMature - 2;
      plot.fertility = Math.max(20, plot.fertility - 12);
    } else {
      plot.cropId = null;
      plot.growth = 0;
      plot.stage = 0;
      plot.fertility = Math.max(15, plot.fertility - 18);
    }

    this.recomputeAuras();
    this.pushEffect({
      kind: 'harvest',
      plotIndex: index,
      text: `+1 ${crop.shortName}${hasAura ? ' (Aura!)' : ''}`,
      color: '#b45a25',
    });
    this.chronicle = {
      badge: 'Harvested',
      text: `Picked ${crop.name} into your Harvest Basket (worth ${estValue}g${hasAura ? ' with Marigold Aura' : ''}).`,
    };
    this.notify();
    return { ok: true, kind: 'harvest' };
  }

  interactPlot(index) {
    const plot = this.plots[index];
    if (!plot) return { ok: false };
    this.selectedPlot = index;

    // Mature crops always harvest promptly on click regardless of tool.
    if (plot.cropId && plot.stage >= 3) {
      return this.harvestPlot(index);
    }

    if (this.selectedTool === 'water') {
      return this.waterPlot(index);
    }
    if (this.selectedTool === 'compost') {
      return this.applyCompost(index);
    }
    // 'tend' tool: plant empty bed, or water an existing growing crop if can has water
    if (plot.cropId === null) {
      return this.plantSeed(index, this.selectedSeed);
    }
    return this.waterPlot(index);
  }

  buySeed(cropId) {
    const crop = getCrop(cropId);
    if (!crop) return { ok: false };
    if (this.coins < crop.seedCost) {
      this.chronicle = {
        badge: 'Treasury Low',
        text: `Need ${crop.seedCost}g to buy a ${crop.name} seed. Harvest and sell crops first!`,
      };
      this.notify();
      return { ok: false };
    }
    this.coins -= crop.seedCost;
    this.seeds[cropId] = (this.seeds[cropId] ?? 0) + 1;
    this.selectedSeed = cropId;
    this.selectedTool = 'tend';
    this.chronicle = {
      badge: 'Seed Bought',
      text: `Purchased 1 ${crop.name} seed for ${crop.seedCost}g.`,
    };
    this.notify();
    return { ok: true };
  }

  sellHarvest(cropId) {
    const qty = this.harvest[cropId] ?? 0;
    if (qty <= 0) return { ok: false };
    const crop = getCrop(cropId);
    const isFair = this.isCropFeaturedToday(cropId);
    const unit = this.getCropSellPrice(cropId, false);
    const earned = unit * qty;
    this.harvest[cropId] = 0;
    this.coins += earned;
    this.setBanner({
      kind: isFair ? 'fair-sale' : 'sale',
      title: isFair ? 'MARKET FAIR SALE · 1.5×' : 'HARVEST SOLD',
      detail: `${qty}× ${crop.name} @ ${unit}g each`,
      reward: `+${earned}g`,
      duration: 3.6,
    });
    this.chronicle = {
      badge: isFair ? 'Fair 1.5× Sale' : 'Sold',
      text: `Sold ${qty}x ${crop.name} for ${earned}g${isFair ? ' (Market Fair 1.5x!)' : ''}.`,
    };
    this.notify();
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
        const unit = this.getCropSellPrice(cropId, false);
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
      duration: 3.6,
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
      duration: 4.0,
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

    // Apply overnight moisture evolution, growth, and soil restoration.
    for (const plot of this.plots) {
      const crop = getCrop(plot.cropId);
      const moistureBeforeDry = plot.moisture;

      if (crop) {
        if (moistureBeforeDry >= crop.minMoistureToGrow) {
          let step = 1;
          if (plot.fertility >= 70 && moistureBeforeDry >= 65) {
            step = 1.25;
          } else if (plot.fertility < 35) {
            step = 0.75;
          }
          const prevStage = plot.stage;
          plot.growth = Math.min(crop.daysToMature, plot.growth + step);
          plot.stage = stageFromProgress(crop, plot.growth);
          if (plot.stage > prevStage) {
            grewCount += 1;
            if (plot.stage === 3) maturedCount += 1;
          }
        } else {
          dryCount += 1;
        }
      } else {
        // Resting empty beds naturally regenerate fertility.
        plot.fertility = Math.min(100, plot.fertility + 10);
      }

      if (plot.marigoldBoost) {
        plot.fertility = Math.min(100, plot.fertility + 12);
      }

      // Moisture carryover into the new day
      let evap = prevWeather.evaporation;
      if (crop && crop.windResistant && prevWeather.id === 'breezy') {
        evap = Math.round(evap * 0.65);
      }
      if (!crop && evap > 0) {
        evap = Math.round(evap * 0.75);
      }

      plot.moisture = Math.max(8, Math.min(100, plot.moisture - evap + prevWeather.rainGain));
      plot.wateredToday = false;
      plot.fertilizedToday = false;
    }

    if (prevWeather.rainGain > 0) {
      this.canWater = Math.min(MAX_CAN_WATER, this.canWater + 3);
    }

    if (this.day >= DAYS_PER_SEASON) {
      this.seasonIndex += 1;
      this.day = 1;
      this.schedule = buildSeasonSchedule(this.seasonIndex);
    } else {
      this.day += 1;
    }

    this.recomputeAuras();
    this.dayTransition = { active: true, timer: 0, duration: 0.5 };

    const today = this.getTodayInfo();
    const parts = [];
    if (prevWeather.rainGain > 0) parts.push('Overnight rain soaked all beds');
    if (maturedCount > 0) parts.push(`${maturedCount} crop${maturedCount > 1 ? 's' : ''} ready to harvest`);
    else if (grewCount > 0) parts.push(`${grewCount} crop${grewCount > 1 ? 's' : ''} grew overnight`);
    if (dryCount > 0) parts.push(`${dryCount} thirsty bed${dryCount > 1 ? 's' : ''} paused growth`);
    if (today.isFair) {
      const fNames = today.featuredCrops.map((id) => getCrop(id).shortName).join(' & ');
      parts.push(`Market Fair today: 1.5x prices on ${fNames}!`);
    } else {
      parts.push(today.weather.note);
    }

    this.chronicle = {
      badge: `${this.getSeasonName()} Day ${this.day}`,
      text: parts.join(' · '),
    };
    const bannerDetails = [];
    if (maturedCount > 0) bannerDetails.push(`${maturedCount} ready`);
    if (grewCount > 0) bannerDetails.push(`${grewCount} grew`);
    if (dryCount > 0) bannerDetails.push(`${dryCount} dry-paused`);
    this.setBanner({
      kind: today.isFair ? 'fair-day' : 'new-day',
      title: today.isFair
        ? `${this.getSeasonName().toUpperCase()} DAY ${this.day} · MARKET FAIR ×1.5`
        : `${this.getSeasonName().toUpperCase()} DAY ${this.day} · ${today.weather.label.toUpperCase()}`,
      detail: bannerDetails.length ? bannerDetails.join(' · ') : today.weather.note,
      reward: today.isFair
        ? `1.5× ${today.featuredCrops.map((id) => getCrop(id).shortName).join(' & ')}`
        : `${today.weather.label} Weather`,
      duration: 2.8,
    });
    this.notify();
    return { grewCount, maturedCount, dryCount };
  }
}
