import { CROP_ORDER, CROPS, cropIconSvg, getCrop } from './crops.js';
import { MAX_CAN_WATER, UPGRADES } from './gardenState.js';

function weatherSvg(weatherId) {
  switch (weatherId) {
    case 'sunny':
      return `<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3.6" fill="#e59722"/><path d="M8 1.2v2M8 12.8v2M1.2 8h2M12.8 8h2M3.2 3.2l1.4 1.4M11.4 11.4l1.4 1.4M12.8 3.2l-1.4 1.4M4.6 11.4l-1.4 1.4" stroke="#c97410" stroke-width="1.4" stroke-linecap="round"/></svg>`;
    case 'rainy':
      return `<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 9.5h7.2a2.3 2.3 0 0 0 .3-4.6A3.4 3.4 0 0 0 5.4 4a2.7 2.7 0 0 0-.9 5.5Z" fill="#6392b3"/><path d="M5.5 11.5l-1 2.5M8.3 11.5l-1 2.5M11.1 11.5l-1 2.5" stroke="#22719c" stroke-width="1.4" stroke-linecap="round"/></svg>`;
    case 'breezy':
      return `<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h9a1.8 1.8 0 1 0-1.6-2.5M2 9.5h11a1.7 1.7 0 1 1-1.4 2.6M3 12.5h5.5" fill="none" stroke="#4d7b4b" stroke-width="1.5" stroke-linecap="round"/></svg>`;
    default:
      return `<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.2C8 2.2 4 7 4 9.8a4 4 0 1 0 8 0C12 7 8 2.2 8 2.2Z" fill="#4aa4cc" stroke="#256d8f" stroke-width="1"/></svg>`;
  }
}

export class GardenHud {
  constructor(state, audio) {
    this.state = state;
    this.audio = audio;
    this.lastAnnouncedBannerId = null;
    this.supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');
    this.priorFocusEl = null;

    this.els = {
      appShell: document.getElementById('app-shell'),
      seasonDayLabel: document.getElementById('season-day-label'),
      calendarStrip: document.getElementById('calendar-strip'),
      coinsValue: document.getElementById('coins-value'),
      scoreLabel: document.querySelector('.score-pill .stat-label'),
      scoreValue: document.getElementById('score-value'),
      strategyBar: document.getElementById('stage-strategy-bar'),
      strategyFairPill: document.getElementById('strategy-fair-pill'),
      strategyAuraHint: document.getElementById('strategy-aura-hint'),
      strategyOrderPill: document.getElementById('strategy-order-pill'),
      stageBanner: document.getElementById('stage-banner'),
      bannerTitle: document.getElementById('banner-title'),
      bannerDetail: document.getElementById('banner-detail'),
      bannerReward: document.getElementById('banner-reward'),
      bannerCloseBtn: document.getElementById('banner-close-btn'),
      srLiveRegion: document.getElementById('sr-live-region'),
      canCounter: document.getElementById('can-counter'),
      canMeterFill: document.getElementById('can-meter-fill'),
      compostCount: document.getElementById('compost-count'),
      buyBeehiveBtn: document.getElementById('buy-beehive-btn'),
      beehiveTag: document.getElementById('beehive-tag'),
      buyDripBtn: document.getElementById('buy-drip-btn'),
      dripTag: document.getElementById('drip-tag'),
      toolButtons: [...document.querySelectorAll('#tool-buttons .tool-btn')],
      seedList: document.getElementById('seed-list'),
      harvestList: document.getElementById('harvest-list'),
      orderCard: document.getElementById('order-card'),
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

    if (this.els.buyBeehiveBtn) {
      this.els.buyBeehiveBtn.addEventListener('click', () => {
        const res = this.state.buyUpgrade('beehive');
        if (res.ok) this.audio.playHarvest();
      });
    }
    if (this.els.buyDripBtn) {
      this.els.buyDripBtn.addEventListener('click', () => {
        const res = this.state.buyUpgrade('drip');
        if (res.ok) this.audio.playWater();
      });
    }

    const bannerEl = this.els.stageBanner;
    if (bannerEl) {
      bannerEl.addEventListener('pointerenter', () => {
        this.state.bannerPaused = true;
      });
      bannerEl.addEventListener('pointerleave', () => {
        this.state.bannerPaused = false;
      });
      bannerEl.addEventListener('focusin', () => {
        this.state.bannerPaused = true;
      });
      bannerEl.addEventListener('focusout', () => {
        this.state.bannerPaused = false;
      });
      bannerEl.addEventListener('toggle', (ev) => {
        if (ev.newState === 'closed' && this.state.banner) {
          this.state.bannerPaused = false;
          this.state.banner = null;
          this.restoreFocusAfterDismiss();
        }
      });
    }

    if (this.els.bannerCloseBtn) {
      this.els.bannerCloseBtn.addEventListener('click', () => {
        this.state.bannerPaused = false;
        this.state.dismissBanner();
        this.restoreFocusAfterDismiss();
      });
    }

    const dialog = this.els.almanacDialog;
    if (dialog) {
      dialog.addEventListener('close', () => {
        dialog.returnValue = '';
        this.syncBanner();
      });
      this.els.almanacBtn.addEventListener('click', () => {
        this.hideBannerEl();
        if (!('commandForElement' in HTMLButtonElement.prototype) && !dialog.open) {
          dialog.showModal();
        }
      });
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

    window.addEventListener('resize', () => this.positionBannerInHeaderSlot());
  }

  restoreFocusAfterDismiss() {
    const target =
      this.priorFocusEl && this.priorFocusEl.isConnected
        ? this.priorFocusEl
        : document.getElementById('garden-canvas');
    if (target) target.focus({ preventScroll: true });
  }

  positionBannerInHeaderSlot() {
    const bar = this.els.strategyBar;
    const el = this.els.stageBanner;
    if (!bar || !el) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width > 0) {
      el.style.setProperty('--slot-top', `${Math.round(rect.top - 1)}px`);
      el.style.setProperty('--slot-left', `${Math.round(rect.left)}px`);
      el.style.setProperty('--slot-width', `${Math.round(rect.width)}px`);
    }
  }

  hideBannerEl() {
    const el = this.els.stageBanner;
    if (!el) return;
    if (this.supportsPopover) {
      if (el.matches(':popover-open')) {
        try {
          el.hidePopover();
        } catch {}
      }
    }
    el.hidden = true;
    if (this.els.strategyBar) {
      this.els.strategyBar.classList.remove('is-occluded');
    }
  }

  renderAlmanacCrops() {
    this.els.almanacCrops.innerHTML = CROP_ORDER.map((id) => {
      const c = CROPS[id];
      return `<li><span class="almanac-icon">${cropIconSvg(id)}</span><div><strong>${c.name}</strong> — Seed: ${c.seedCost}g · Base Sell: ${c.sellPrice}g<div class="almanac-trait">${c.trait}</div></div></li>`;
    }).join('');
  }

  sync() {
    const s = this.state;
    const today = s.getTodayInfo();
    if (this.els.appShell) {
      this.els.appShell.dataset.season = s.getSeasonName().toLowerCase();
    }
    this.els.seasonDayLabel.textContent = `${s.getSeasonName()} · Day ${s.day} of ${s.schedule.length} · ${today.weather.label}`;
    this.els.coinsValue.textContent = `${s.coins}g`;
    if (this.els.scoreLabel) {
      this.els.scoreLabel.textContent = `Season · ${s.getGardenerRank()}`;
    }
    this.els.scoreValue.textContent = `${s.seasonScore} pts`;
    this.els.canCounter.textContent = `${s.canWater} / ${MAX_CAN_WATER}`;
    this.els.canMeterFill.style.width = `${Math.round((s.canWater / MAX_CAN_WATER) * 100)}%`;
    this.els.compostCount.textContent = String(s.compostCount);

    this.els.muteBtn.textContent = s.muted ? 'Muted' : 'Sound';
    this.els.muteBtn.setAttribute('aria-pressed', String(s.muted));

    for (const btn of this.els.toolButtons) {
      btn.classList.toggle('is-active', btn.dataset.tool === s.selectedTool);
    }

    if (this.els.buyBeehiveBtn) {
      const owned = s.upgrades.beehive;
      this.els.buyBeehiveBtn.classList.toggle('is-owned', owned);
      this.els.buyBeehiveBtn.disabled = owned || s.coins < UPGRADES.beehive.cost;
      this.els.beehiveTag.textContent = owned ? '+15% ✓' : `${UPGRADES.beehive.cost}g`;
    }
    if (this.els.buyDripBtn) {
      const owned = s.upgrades.drip;
      this.els.buyDripBtn.classList.toggle('is-owned', owned);
      this.els.buyDripBtn.disabled = owned || s.coins < UPGRADES.drip.cost;
      this.els.dripTag.textContent = owned ? '+18% ✓' : `${UPGRADES.drip.cost}g`;
    }

    this.renderCalendarStrip();
    this.renderStrategyBar();
    this.syncBanner();
    this.renderSeeds();
    this.renderHarvest();
    this.renderInspector();

    this.els.chronicleBadge.textContent = s.chronicle.badge;
    this.els.chronicleText.textContent = s.chronicle.text;
  }

  syncBanner() {
    const b = this.state.banner;
    const el = this.els.stageBanner;
    if (!el) return;

    // Suppress toast notifications while a modal dialog is open
    if (!b || (this.els.almanacDialog && this.els.almanacDialog.open)) {
      this.hideBannerEl();
      return;
    }

    this.positionBannerInHeaderSlot();
    el.dataset.kind = b.kind || 'sale';
    this.els.bannerTitle.textContent = b.title;
    this.els.bannerDetail.textContent = b.detail;
    this.els.bannerReward.textContent = b.reward;
    el.hidden = false;
    if (this.els.strategyBar) {
      this.els.strategyBar.classList.add('is-occluded');
    }

    if (this.supportsPopover && !el.matches(':popover-open')) {
      this.priorFocusEl = document.activeElement;
      try {
        el.showPopover();
      } catch {}
    }

    if (b.id !== this.lastAnnouncedBannerId) {
      this.lastAnnouncedBannerId = b.id;
      const announcement = `${b.title}: ${b.detail}, ${b.reward}`;
      if ('ariaNotify' in document && typeof document.ariaNotify === 'function') {
        document.ariaNotify(announcement);
      } else if (this.els.srLiveRegion) {
        this.els.srLiveRegion.textContent = announcement;
      }
    }
  }

  renderStrategyBar() {
    const s = this.state;
    const fair = s.getNextFairInfo();
    const names = fair.featuredNames.join(' & ');
    if (fair.isToday) {
      this.els.strategyFairPill.className = 'strategy-pill strategy-fair is-fair-today';
      this.els.strategyFairPill.textContent = `★ FAIR TODAY · 1.5× ${names}`;
    } else {
      this.els.strategyFairPill.className = 'strategy-pill strategy-fair';
      this.els.strategyFairPill.textContent = `Next Fair D${fair.day} · 1.5× ${names}`;
    }

    const marigoldBeds = s.plots.filter((p) => p.marigoldBoost).length;
    const mintBeds = s.plots.filter((p) => p.mintShield).length;
    const parts = [];
    if (marigoldBeds > 0) parts.push(`✿ +25% (${marigoldBeds})`);
    if (mintBeds > 0) parts.push(`💧 -35% (${mintBeds})`);
    if (s.upgrades.beehive) parts.push('🐝 +15%');
    if (s.upgrades.drip) parts.push('Drip');
    this.els.strategyAuraHint.textContent = parts.length
      ? `Synergy · ${parts.join(' · ')}`
      : 'Synergy · ✿ Marigold +25% · 💧 Dewmint -35%';

    const order = s.getCurrentOrder();
    const reqSummary = Object.entries(order.req)
      .map(([id, need]) => `${Math.min(need, s.harvest[id] ?? 0)}/${need} ${getCrop(id).shortName}`)
      .join(' · ');
    if (s.canFulfillOrder()) {
      this.els.strategyOrderPill.className = 'strategy-pill strategy-order is-ready';
      this.els.strategyOrderPill.textContent = `★ Order Ready · +${order.bonusCoins}g`;
    } else {
      this.els.strategyOrderPill.className = 'strategy-pill strategy-order';
      this.els.strategyOrderPill.textContent = `Order: ${reqSummary}`;
    }
  }

  renderCalendarStrip() {
    const s = this.state;
    this.els.calendarStrip.innerHTML = s.schedule
      .map((entry) => {
        const classes = ['cal-day'];
        if (entry.day < s.day) classes.push('is-past');
        if (entry.day === s.day) classes.push('is-today');
        if (entry.isFair) classes.push('is-fair');
        const tag = entry.isFair ? 'FAIR ×1.5' : entry.weather.label;
        return `<div class="${classes.join(' ')}" title="Day ${entry.day}: ${entry.weather.label}${entry.isFair ? ' (Market Fair 1.5×)' : ''}">
          <span class="cal-num">D${entry.day}</span>
          <span class="cal-wx">${weatherSvg(entry.weatherId)}</span>
          <span class="cal-tag">${tag}</span>
        </div>`;
      })
      .join('');
  }

  renderSeeds() {
    const s = this.state;
    const fair = s.getNextFairInfo();
    const { missing } = s.getOrderNeedSet();
    this.els.seedList.innerHTML = '';

    CROP_ORDER.forEach((cropId, idx) => {
      const crop = CROPS[cropId];
      const count = s.seeds[cropId] ?? 0;
      const isFairCrop = fair.featuredCrops.includes(cropId);
      const isOrderNeed = missing.has(cropId);
      const fairBadge = isFairCrop
        ? `<span class="mini-tag ${fair.isToday ? 'tag-fair-now' : 'tag-fair-next'}">${fair.isToday ? '1.5×' : `D${fair.day}`}</span>`
        : '';
      const orderBadge = isOrderNeed ? '<span class="mini-tag tag-order">ORD</span>' : '';

      const li = document.createElement('li');
      li.className = `seed-row${s.selectedSeed === cropId ? ' is-selected' : ''}`;
      li.dataset.cropId = cropId;
      li.innerHTML = `
        ${cropIconSvg(cropId)}
        <div class="row-main">
          <span class="row-title"><span class="row-key">${idx + 4}</span> ${crop.shortName}${fairBadge}${orderBadge}</span>
          <span class="row-meta">${crop.daysToMature}d · ${crop.sellPrice}g · ${crop.badgeText}</span>
        </div>
        <span class="row-qty">×${count}</span>
        <button type="button" class="buy-btn" title="Buy ${crop.name} seed" ${s.coins < crop.seedCost ? 'disabled' : ''}>+${crop.seedCost}g</button>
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
    const { missing } = s.getOrderNeedSet();

    let totalStock = 0;
    this.els.harvestList.innerHTML = '';
    for (const cropId of CROP_ORDER) {
      const crop = CROPS[cropId];
      const qty = s.harvest[cropId] ?? 0;
      totalStock += qty;
      const price = s.getCropSellPrice(cropId, false, false);
      const isFeatured = s.isCropFeaturedToday(cropId);
      const isOrderNeed = missing.has(cropId);

      const li = document.createElement('li');
      li.className = `harvest-row${isFeatured ? ' is-fair-row' : ''}${qty > 0 ? ' has-stock' : ''}`;
      li.innerHTML = `
        ${cropIconSvg(cropId)}
        <div class="row-main">
          <span class="row-title">${crop.shortName}${isFeatured ? '<span class="mini-tag tag-fair-now">1.5×</span>' : ''}${isOrderNeed ? '<span class="mini-tag tag-order">ORD</span>' : ''}</span>
          <span class="row-meta">${price}g</span>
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
    const canDeliver = s.canFulfillOrder();
    if (this.els.orderCard) {
      this.els.orderCard.classList.toggle('is-ready', canDeliver);
    }
    this.els.orderTitle.textContent = order.title;
    this.els.orderReward.textContent = `+${order.bonusCoins}g · +${order.bonusCompost} Compost`;
    this.els.orderReqs.textContent = Object.entries(order.req)
      .map(([id, need]) => `${s.harvest[id] ?? 0}/${need} ${getCrop(id).shortName}`)
      .join(' · ');
    this.els.deliverOrderBtn.disabled = !canDeliver;
  }

  renderInspector() {
    const s = this.state;
    const activeIdx = s.hoveredPlot >= 0 ? s.hoveredPlot : s.selectedPlot;
    const plot = s.plots[activeIdx];
    const crop = getCrop(plot.cropId);
    const thirsty = s.isPlotThirsty(plot);
    const rich = s.isPlotRichSoil(plot);

    this.els.inspBadge.className = 'insp-badge';
    const perkTags = [];
    if (plot.marigoldBoost) perkTags.push('✿+25%');
    if (plot.mintShield) perkTags.push('💧-35%');
    if (s.upgrades.beehive) perkTags.push('🐝+15%');
    if (rich) perkTags.push('Rich');
    const suffix = perkTags.length ? ` · ${perkTags.join(' ')}` : '';

    if (crop) {
      const stageLabels = ['Seed', 'Sprout', 'Budding', 'Harvest Ready'];
      this.els.inspTitle.textContent = `Bed #${plot.index + 1} · ${crop.name}`;
      if (thirsty) {
        this.els.inspBadge.classList.add('is-alert');
        this.els.inspBadge.textContent = `Needs Water (${crop.minMoistureToGrow}%+)`;
        this.els.inspAction.textContent = 'Water before nightfall';
      } else if (plot.stage >= 3) {
        const val = s.getCropSellPrice(plot.cropId, plot.marigoldBoost, rich);
        this.els.inspBadge.classList.add('is-ready');
        this.els.inspBadge.textContent = `Ready · ${val}g${suffix}`;
        this.els.inspAction.textContent = 'Click or Space to Harvest';
      } else {
        this.els.inspBadge.textContent = `${stageLabels[plot.stage]}${suffix}`;
        this.els.inspAction.textContent = `${Math.max(1, Math.ceil(crop.daysToMature - plot.growth))}d to mature`;
      }
    } else {
      this.els.inspTitle.textContent = `Bed #${plot.index + 1} · Open Loam`;
      this.els.inspBadge.textContent = perkTags.length ? perkTags.join(' · ') : 'Ready to Sow';
      this.els.inspAction.textContent =
        s.selectedTool === 'tend'
          ? `Click to Sow ${getCrop(s.selectedSeed).shortName}`
          : s.selectedTool === 'compost'
          ? 'Click to Spread Compost'
          : 'Press [2] to Sow or Click to Water';
    }

    this.els.inspMoisture.textContent = `Moisture ${Math.round(plot.moisture)}%`;
    this.els.inspFertility.textContent = `Fertility ${Math.round(plot.fertility)}%`;
  }
}
