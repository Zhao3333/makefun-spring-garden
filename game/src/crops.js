/**
 * Original botanical crop catalog for Terracotta & Dew.
 * Six distinct crops span fast cash-flow, moisture conservation, companion
 * value synergy, regrowing trellises, wind-hardy fair crops, and heirloom melons.
 */
export const CROP_ORDER = ['radish', 'dewmint', 'snappea', 'marigold', 'squash', 'moonmelon'];

export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Crimson Radish',
    shortName: 'Radish',
    seedCost: 6,
    sellPrice: 16,
    daysToMature: 2,
    regrowStage: null,
    minMoistureToGrow: 28,
    preferredFertility: 40,
    windResistant: false,
    companionAura: null,
    color: '#d83b42',
    accentColor: '#ff8e88',
    leafColor: '#3f8a42',
    badgeText: '2d fast',
    trait: '2d quick harvest · Reliable early cash-flow crop',
  },
  dewmint: {
    id: 'dewmint',
    name: 'Silver Dewmint',
    shortName: 'Dewmint',
    seedCost: 10,
    sellPrice: 19,
    daysToMature: 2,
    regrowStage: null,
    minMoistureToGrow: 26,
    preferredFertility: 45,
    windResistant: true,
    companionAura: 'moisture',
    color: '#4ea8a8',
    accentColor: '#b7f2ef',
    leafColor: '#4c998b',
    badgeText: '-35% dry',
    trait: '2d · Cool dew canopy cuts evaporation -35% on self & adjacent beds',
  },
  snappea: {
    id: 'snappea',
    name: 'Amber Snap-Pea',
    shortName: 'Snap-Pea',
    seedCost: 12,
    sellPrice: 22,
    daysToMature: 3,
    regrowStage: 2,
    minMoistureToGrow: 32,
    preferredFertility: 50,
    windResistant: false,
    companionAura: null,
    color: '#e5a928',
    accentColor: '#ffdf78',
    leafColor: '#569c44',
    badgeText: 'Regrows',
    trait: '3d · Climbs a bamboo trellis and regrows every 2d after first pick',
  },
  marigold: {
    id: 'marigold',
    name: 'Sunthread Marigold',
    shortName: 'Marigold',
    seedCost: 14,
    sellPrice: 26,
    daysToMature: 3,
    regrowStage: null,
    minMoistureToGrow: 28,
    preferredFertility: 45,
    windResistant: true,
    companionAura: 'value',
    color: '#f08b1d',
    accentColor: '#ffd257',
    leafColor: '#48853f',
    badgeText: '+25% adj',
    trait: '3d · Golden pollinator aura boosts adjacent beds +25% value & fertility',
  },
  squash: {
    id: 'squash',
    name: 'Lantern Squash',
    shortName: 'Squash',
    seedCost: 18,
    sellPrice: 48,
    daysToMature: 4,
    regrowStage: null,
    minMoistureToGrow: 34,
    preferredFertility: 60,
    windResistant: true,
    companionAura: null,
    color: '#de6522',
    accentColor: '#ffad5c',
    leafColor: '#377336',
    badgeText: 'Hardy',
    trait: '4d · Broad hardy leaves resist breezy drying · Market Fair favorite',
  },
  moonmelon: {
    id: 'moonmelon',
    name: 'Moonbell Melon',
    shortName: 'Moonmelon',
    seedCost: 24,
    sellPrice: 82,
    daysToMature: 5,
    regrowStage: null,
    minMoistureToGrow: 38,
    preferredFertility: 72,
    windResistant: false,
    companionAura: null,
    color: '#2f988d',
    accentColor: '#9df2e2',
    leafColor: '#357463',
    badgeText: 'Heirloom',
    trait: '5d heirloom prize · Surges in moist, compost-rich loam for top payouts',
  },
};

export function getCrop(cropId) {
  return CROPS[cropId] ?? null;
}

/**
 * Compact botanical inline SVG icons for seed pouch, harvest basket, and almanac.
 */
export function cropIconSvg(cropId) {
  switch (cropId) {
    case 'radish':
      return `<svg class="crop-svg" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 7C8 3.5 5 3.5 5.5 6.2c.3 1.4 2 2 4.5 1.8 2.5.2 4.2-.4 4.5-1.8C15 3.5 12 3.5 10 7Z" fill="#448e3f"/><circle cx="10" cy="11.5" r="4.8" fill="#d83b42" stroke="#7d1920" stroke-width="1.1"/><path d="M8.5 15.8L10 18.6l1.5-2.8Z" fill="#f7f1e6"/><circle cx="8.4" cy="10.2" r="1.2" fill="#ffa39e" opacity=".75"/></svg>`;
    case 'dewmint':
      return `<svg class="crop-svg" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17V5" stroke="#2d716a" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="6.5" cy="11.5" rx="3.8" ry="2.2" transform="rotate(-28 6.5 11.5)" fill="#5db9b3" stroke="#286660" stroke-width="1"/><ellipse cx="13.5" cy="11.5" rx="3.8" ry="2.2" transform="rotate(28 13.5 11.5)" fill="#5db9b3" stroke="#286660" stroke-width="1"/><ellipse cx="7.4" cy="7.2" rx="3.1" ry="1.8" transform="rotate(-30 7.4 7.2)" fill="#7fd3cc" stroke="#286660" stroke-width="1"/><ellipse cx="12.6" cy="7.2" rx="3.1" ry="1.8" transform="rotate(30 12.6 7.2)" fill="#7fd3cc" stroke="#286660" stroke-width="1"/><circle cx="10" cy="4.2" r="2" fill="#d5f9ff" stroke="#3687a4" stroke-width=".9"/></svg>`;
    case 'snappea':
      return `<svg class="crop-svg" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 17L9 3M15 17L11 3" stroke="#9e743f" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="7.5" cy="11" rx="2.4" ry="4.8" transform="rotate(14 7.5 11)" fill="#f2c43d" stroke="#855a08" stroke-width="1.1"/><ellipse cx="12.6" cy="10.4" rx="2.3" ry="4.6" transform="rotate(-14 12.6 10.4)" fill="#f6d156" stroke="#855a08" stroke-width="1.1"/><circle cx="10" cy="5.5" r="2" fill="#5da647"/></svg>`;
    case 'marigold':
      return `<svg class="crop-svg" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17.5V11" stroke="#3d7a36" stroke-width="1.8" stroke-linecap="round"/><circle cx="10" cy="5.6" r="2.7" fill="#ffa822"/><circle cx="13.4" cy="7.7" r="2.7" fill="#ee7b15"/><circle cx="12.3" cy="11.4" r="2.7" fill="#ffa822"/><circle cx="7.7" cy="11.4" r="2.7" fill="#ee7b15"/><circle cx="6.6" cy="7.7" r="2.7" fill="#ffa822"/><circle cx="10" cy="8.7" r="2.6" fill="#ffe770" stroke="#a65b08" stroke-width=".8"/></svg>`;
    case 'squash':
      return `<svg class="crop-svg" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 6.5c.4-2.2 2-3.4 3.5-3" fill="none" stroke="#477a32" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="10" cy="12" rx="6.6" ry="5" fill="#e26a22" stroke="#7a2f08" stroke-width="1.2"/><ellipse cx="10" cy="12" rx="3.2" ry="5" fill="none" stroke="#9b3d0d" stroke-width="1.1"/><ellipse cx="7.2" cy="10.4" rx="1.5" ry=".8" transform="rotate(-24 7.2 10.4)" fill="#ffd8a8" opacity=".65"/></svg>`;
    case 'moonmelon':
    default:
      return `<svg class="crop-svg" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="11.2" r="5.8" fill="#379b8e" stroke="#1b544c" stroke-width="1.2"/><path d="M8.5 7.2a4.4 4.4 0 0 0 0 8M11.6 7.2a4.4 4.4 0 0 1 0 8" fill="none" stroke="#c8fff4" stroke-width="1.1" stroke-linecap="round"/><path d="M10 5.4c.8-1.8 2.4-2.4 3.6-1.8" fill="none" stroke="#367a63" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  }
}
