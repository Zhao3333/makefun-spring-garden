export const SEASONS = ['Spring', 'Summer', 'Autumn'];
export const DAYS_PER_SEASON = 12;

export const WEATHER_PROFILES = {
  sunny: {
    id: 'sunny',
    label: 'Sunny',
    evaporation: 34,
    rainGain: 0,
    note: 'Warm sun dries beds moderately (-34% moisture).',
  },
  dewy: {
    id: 'dewy',
    label: 'Dewy',
    evaporation: 18,
    rainGain: 0,
    note: 'Cool morning mist keeps beds moist (-18% moisture).',
  },
  breezy: {
    id: 'breezy',
    label: 'Breezy',
    evaporation: 44,
    rainGain: 0,
    note: 'Dry wind pulls moisture faster (-44%, Dewmint & Squash resist).',
  },
  rainy: {
    id: 'rainy',
    label: 'Rainy',
    evaporation: 0,
    rainGain: 60,
    note: 'Gentle rain soaks every bed (+60% moisture) and tops up the barrel.',
  },
};

const WEATHER_PATTERNS = [
  ['dewy', 'sunny', 'dewy', 'sunny', 'breezy', 'sunny', 'dewy', 'rainy', 'sunny', 'breezy', 'dewy', 'sunny'],
  ['sunny', 'breezy', 'sunny', 'rainy', 'dewy', 'sunny', 'breezy', 'sunny', 'rainy', 'sunny', 'dewy', 'sunny'],
  ['dewy', 'breezy', 'rainy', 'dewy', 'sunny', 'breezy', 'rainy', 'dewy', 'sunny', 'rainy', 'breezy', 'dewy'],
];

const FAIR_FEATURED_PAIRS = [
  ['radish', 'squash'],
  ['moonmelon', 'snappea'],
  ['marigold', 'moonmelon'],
];

const SEASONAL_ORDERS = [
  { id: 'spring-salad', title: 'Terrace Salad Basket', req: { radish: 2, dewmint: 1 }, bonusCoins: 38, bonusCompost: 1 },
  { id: 'golden-table', title: 'Sunlit Lantern Crate', req: { marigold: 1, squash: 1, snappea: 1 }, bonusCoins: 64, bonusCompost: 2 },
  { id: 'harvest-feast', title: 'Moonlit Harvest Box', req: { moonmelon: 1, snappea: 2 }, bonusCoins: 82, bonusCompost: 2 },
  { id: 'botanist-dew', title: 'Botanist Dew Bundle', req: { dewmint: 2, marigold: 2 }, bonusCoins: 60, bonusCompost: 2 },
];

export function buildSeasonSchedule(seasonIndex) {
  const pattern = WEATHER_PATTERNS[seasonIndex % WEATHER_PATTERNS.length];
  const fairPair = FAIR_FEATURED_PAIRS[seasonIndex % FAIR_FEATURED_PAIRS.length];
  const days = [];
  for (let i = 0; i < DAYS_PER_SEASON; i++) {
    const dayNum = i + 1;
    const isFair = dayNum === 6 || dayNum === 12;
    const weatherId = pattern[i];
    days.push({
      day: dayNum,
      weatherId,
      weather: WEATHER_PROFILES[weatherId],
      isFair,
      featuredCrops: isFair ? fairPair : [],
    });
  }
  return days;
}

export function getOrderForIndex(orderIndex) {
  return SEASONAL_ORDERS[orderIndex % SEASONAL_ORDERS.length];
}
