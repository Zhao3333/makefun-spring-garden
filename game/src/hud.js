import { CROP_ORDER, CROPS, getCrop } from './crops.js';
import { MAX_CAN_WATER } from './gardenState.js';

function weatherSvg(weatherId) {
  switch (weatherId) {
    case 'sunny':
      return `<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3.6" fill="#e59722"/><path d="M8 1.2v2M8 12.8v2M1.2 8h2M12.8 8h2M3.2 3.2l1.4 1.4M11.4 11.4l1.4 1.4M12.8 3.2l-1.4 1.4M4.6 11.4l-1.4 1.4" stroke="#d88218" stroke-width="1.4" stroke-linecap="round"/></svg>`;
    case 'rainy':
      return `<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 9.5h7.2a2.3 2.3 0 0 0 .3-4.6A3.4 3.4 0 0 0 5.4 4a2.7 2.7 0 0 0-.9 5.5Z" fill="#6f9bb8"/><path d="M5.5 11.5l-1 2.4M8.3 11.5l-1 2.4M11.1 11.5l-1 2.4" stroke="#2d7ea8" stroke-width="1.4" stroke-linecap="round"/></svg>`;
    case 'breezy':
      return `<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h9a1.8 1.8 0 1 0-1.6-2.5M2 9.5h11a1.7 1.7 0 1 1-1.4 2.6M3 12.5h5.5" fill="none" stroke="#5b8459" stroke-width="1.5" stroke-linecap="round"/></svg>`;
    default: // dewy
      return `<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.2C8 2.2 4 7 4 9.8a4 4 0 1 0 8 0C12 7 8 2.2 8 2.2Z" fill="#54a7cc" stroke="#2f789a" stroke-width="1"/></svg>`;
  }
}

export class GardenHud {
  constructor(state, audio) {
    this.state = state;
    this.audio = audio;
    this.els = {
      seasonDayLabel: document.getElementById('season-day-label'),
      calendarStrip: document.getElementById('calendar-strip'),
      coinsValue: document.getElementById('coins-value'),
      scoreValue: document.getElementById('score-value'),
      canCounter: document.getElementById('can-counter'),
      canMeterFill: document.getElementById('can-meter-fill'),
      compostCount: document.getElementById('compost-count'),
      toolButtons: [...document.querySelectorAll('#tool-buttons .tool-btn')],
      seedList: document.getElementById('seed-list'),
      harvestList: document.getElementById('harvest-list'),
      marketBanner: document.getElementById('market-banner'),
      orderTitle: document.getElementById('order-title'),
      orderReward: document.getElementById('order-reward'),
      orderReqs: document.getElementById('order-reqs'),
      deliverOrderBtn: document.getElementById('deliver-order-btn'),
      sellAllBtn: document.getElementById('sell-all-btn'),
      refillBtn: document.getElementById('refill-btn'),
      endDayBtn: document.getElementById('end-day-btn'),
      muteBtn: document.getElementById('mute-btn'),
      chronicleBadge: document.getElementById('chronicle-badge'),
      chronicleText: document.getElementById('chronicle-text'),
      inspTitle: document.getElementById('insp-title'),
      inspBadge: document.getElementById('insp-badge'),
      inspMoisture: document.getElementById('insp-moisture'),
      inspFertility: document.getElementById('insp-fertility'),
      inspAction: document.getElementById('insp-action'),
      almanacBtn: document.getElementById('almanac-btn'),
      almanacDialog: document.getElementById('almanac-dialog'),
      almanacCrops: document.getElementById('almanac-crops'),
    };

    this.bindStaticControls();
    this.renderAlmanacCrops();
    this.sync();
  }

  bindStaticControls() {
    this.els.refillBtn.addEventListener('click', () => {
      const res = this.state.refillCan();
      if (res.ok) this.audio.playWater();
    });

    this.els.endDayBtn.addEventListener('click', () => {
      this.state.advanceDay();
      this.audio.playNextDay();
    });

    this.els.muteBtn.addEventListener('click', () => {
      this.state.muted = !this.state.muted;
      this.audio.setMuted(this.state.muted);
      this.sync();
    });

    this.els.sellAllBtn.addEventListener('click', () => {
      const res = this.state.sellAllHarvest();
      if (res.ok) this.audio.playCoin();
    });

    this.els.deliverOrderBtn.addEventListener('click', () => {
      const res = this.state.fulfillOrder();
      if (res.ok) this.audio.playHarvest();
    });

    for (const btn of this.els.toolButtons) {
      btn.addEventListener('click', () => {
        this.state.setTool(btn.dataset.tool);
      });
    }

    const dialog = this.els.almanacDialog;
    if (dialog) {
      dialog.addEventListener('close', () => {
        dialog.returnValue = '';
      });
      if (!('commandForElement' in HTMLButtonElement.prototype)) {
        this.els.almanacBtn.addEventListener('click', () => {
          if (!dialog.open) dialog.showModal();
        });
      }
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        const outside = (e) => {
          const r = dialog.getBoundingClientRect();
          return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => {
          pressedOutside = outside(e);
        });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e)) dialog.close();
        });
      }
    }
  }

  renderAlmanacCrops() {
    this.els.almanacCrops.innerHTML = CROP_ORDER.map((id) => {
      const c = CROPS[id];
      return `<li><strong>${c.name}</strong> — Seed: ${c.seedCost}g · Base Sell: ${c.sellPrice}g · ${c.trait}</li>`;
    }).join('');
  }

  sync() {
    const s = this.state;
    const today = s.getTodayInfo();
    this.els.seasonDayLabel.textContent = `${s.getSeasonName()} · Day ${s.day} of ${s.schedule.length} · ${today.weather.label}`;
    this.els.coinsValue.textContent = `${s.coins}g`;
    this.els.scoreValue.textContent = `${s.seasonScore} pts`;
    this.els.canCounter.textContent = `${s.canWater} / ${MAX_CAN_WATER}`;
    this.els.canMeterFill.style.width = `${Math.round((s.canWater / MAX_CAN_WATER) * 100)}%`;
    this.els.compostCount.textContent = String(s.compostCount);

    this.els.muteBtn.textContent = s.muted ? 'Muted' : 'Sound On';
    this.els.muteBtn.setAttribute('aria-pressed', String(s.muted));

    for (const btn of this.els.toolButtons) {
      btn.classList.toggle('is-active', btn.dataset.tool === s.selectedTool);
    }

    this.renderCalendarStrip();
    this.renderSeeds();
    this.renderHarvest();
    this.renderInspector();

    this.els.chronicleBadge.textContent = s.chronicle.badge;
    this.els.chronicleText.textContent = s.chronicle.text;
  }

  renderCalendarStrip() {
    const s = this.state;
    const html = s.schedule
      .map((entry) => {
        const classes = ['cal-day'];
        if (entry.day < s.day) classes.push('is-past');
        if (entry.day === s.day) classes.push('is-today');
        if (entry.isFair) classes.push('is-fair');
        const tag = entry.isFair ? 'FAIR ×1.5' : entry.weather.label;
        return `<div class="${classes.join(' ')}" title="Day ${entry.day}: ${entry.weather.label}${entry.isFair ? ' (Market Fair 1.5x)' : ''}">
          <span class="cal-num">D${entry.day}</span>
          <span class="cal-wx">${weatherSvg(entry.weatherId)}</span>
          <span class="cal-tag">${tag}</span>
        </div>`;
      })
      .join('');
    this.els.calendarStrip.innerHTML = html;
  }

  renderSeeds() {
    const s = this.state;
    this.els.seedList.innerHTML = '';
    CROP_ORDER.forEach((cropId, idx) => {
      const crop = CROPS[cropId];
      const count = s.seeds[cropId] ?? 0;
      const li = document.createElement('li');
      li.className = `seed-row${s.selectedSeed === cropId ? ' is-selected' : ''}`;
      li.dataset.cropId = cropId;
      li.innerHTML = `
        <span class="crop-dot" style="background:${crop.color}"></span>
        <div class="row-main">
          <span class="row-title">[${idx + 4}] ${crop.name}</span>
          <span class="row-meta">${crop.daysToMature}d · Seed ${crop.seedCost}g → ${crop.sellPrice}g</span>
        </div>
        <span class="row-qty">×${count}</span>
        <button type="button" class="buy-btn" ${s.coins < crop.seedCost ? 'disabled' : ''}>+${crop.seedCost}g</button>
      `;
      li.addEventListener('click', (e) => {
        if (e.target.closest('.buy-btn')) return;
        s.setSeed(cropId);
      });
      li.querySelector('.buy-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        const res = s.buySeed(cropId);
        if (res.ok) this.audio.playCoin();
      });
      this.els.seedList.appendChild(li);
    });
  }

  renderHarvest() {
    const s = this.state;
    const today = s.getTodayInfo();
    if (today.isFair) {
      const names = today.featuredCrops.map((id) => getCrop(id).shortName).join(' & ');
      this.els.marketBanner.className = 'market-banner is-fair';
      this.els.marketBanner.textContent = `Market Fair Today! ${names} pay 1.5x coins`;
    } else {
      const nextFairDay = s.day < 6 ? 6 : 12;
      const fairEntry = s.schedule[nextFairDay - 1];
      const names = fairEntry.featuredCrops.map((id) => getCrop(id).shortName).join(' & ');
      this.els.marketBanner.className = 'market-banner';
      this.els.marketBanner.textContent = `Next Fair: Day ${nextFairDay} (1.5x on ${names})`;
    }

    let totalStock = 0;
    this.els.harvestList.innerHTML = '';
    for (const cropId of CROP_ORDER) {
      const crop = CROPS[cropId];
      const qty = s.harvest[cropId] ?? 0;
      totalStock += qty;
      const price = s.getCropSellPrice(cropId, false);
      const isFeatured = s.isCropFeaturedToday(cropId);

      const li = document.createElement('li');
      li.className = 'harvest-row';
      li.innerHTML = `
        <span class="crop-dot" style="background:${crop.color}"></span>
        <div class="row-main">
          <span class="row-title">${crop.shortName}${isFeatured ? '<span class="fair-tag">1.5x</span>' : ''}</span>
          <span class="row-meta">${price}g each</span>
        </div>
        <span class="row-qty">×${qty}</span>
        <button type="button" class="sell-btn" ${qty <= 0 ? 'disabled' : ''}>Sell</button>
      `;
      li.querySelector('.sell-btn').addEventListener('click', () => {
        const res = s.sellHarvest(cropId);
        if (res.ok) this.audio.playCoin();
      });
      this.els.harvestList.appendChild(li);
    }
    this.els.sellAllBtn.disabled = totalStock === 0;

    const order = s.getCurrentOrder();
    this.els.orderTitle.textContent = order.title;
    this.els.orderReward.textContent = `+${order.bonusCoins}g · +${order.bonusCompost} Compost`;
    this.els.orderReqs.textContent = Object.entries(order.req)
      .map(([id, need]) => `${s.harvest[id] ?? 0}/${need} ${getCrop(id).shortName}`)
      .join(', ');
    this.els.deliverOrderBtn.disabled = !s.canFulfillOrder();
  }

  renderInspector() {
    const s = this.state;
    const activeIdx = s.hoveredPlot >= 0 ? s.hoveredPlot : s.selectedPlot;
    const plot = s.plots[activeIdx];
    const crop = getCrop(plot.cropId);

    if (crop) {
      const stageLabels = ['Seedling', 'Sprout', 'Budding', 'Harvest Ready'];
      this.els.inspTitle.textContent = `Bed #${plot.index + 1} · ${crop.name}`;
      this.els.inspBadge.textContent = stageLabels[plot.stage] + (plot.marigoldBoost ? ' · Aura +25%' : '');
      this.els.inspAction.textContent =
        plot.stage >= 3
          ? 'Click or Space to Harvest!'
          : plot.moisture < crop.minMoistureToGrow
          ? 'Thirsty! Water before night'
          : `${Math.max(1, Math.ceil(crop.daysToMature - plot.growth))}d to mature`;
    } else {
      this.els.inspTitle.textContent = `Bed #${plot.index + 1} · Open Loam Soil`;
      this.els.inspBadge.textContent = plot.marigoldBoost ? 'Marigold Aura +25%' : 'Empty Bed';
      this.els.inspAction.textContent =
        s.selectedTool === 'tend'
          ? `Click or Space to Sow ${getCrop(s.selectedSeed).shortName}`
          : s.selectedTool === 'compost'
          ? 'Click or Space to Add Compost'
          : 'Switch to [2] Plant or Water';
    }

    this.els.inspMoisture.textContent = `Moisture ${Math.round(plot.moisture)}%`;
    this.els.inspFertility.textContent = `Fertility ${Math.round(plot.fertility)}%`;
  }
}
