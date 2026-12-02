export const SEASONS = ['Spring', 'Summer', 'Autumn'];
export const DAYS_PER_SEASON = 12;

export const WEATHER_PROFILES = {
  sunny: {
    id: 'sunny',
    label: 'Sunny',
    icon: '\u2600',
    evaporation: 36,
    rainGain: 0,
    note: 'Warm sun dries soil at a steady pace (-36% moisture).',
  },
  dewy: {
    id: 'dewy',
    label: 'Dewy',
    icon: '\uD83D\uDCA7',
    evaporation: 20,
    rainGain: 0,
    note: 'Cool morning mist preserves moisture (-20% moisture).',
  },
  breezy: {
    id: 'breezy',
    label: 'Breezy',
    icon: '\uD83C\uDF43',
    evaporation: 46,
    rainGain: 0,
    note: 'Dry wind pulls moisture faster (-46%, hardy squash loses less).',
  },
  rainy: {
    id: 'rainy',
    label: 'Rainy',
    icon: '\uD83C\uDF27',
    evaporation: 0,
    rainGain: 62,
    note: 'Gentle showers soak every bed (+62% moisture) and top up the barrel.',
  },
};

const WEATHER_PATTERNS = [
  ['dewy', 'sunny', 'rainy', 'sunny', 'breezy', 'sunny', 'dewy', 'rainy', 'sunny', 'breezy', 'dewy', 'sunny'],
  ['sunny', 'breezy', 'sunny', 'rainy', 'dewy', 'sunny', 'breezy', 'sunny', 'rainy', 'sunny', 'dewy', 'sunny'],
  ['dewy', 'breezy', 'rainy', 'dewy', 'sunny', 'breezy', 'rainy', 'dewy', 'sunny', 'rainy', 'breezy', 'dewy'],
];

const FAIR_FEATURED_PAIRS = [
  ['radish', 'squash'],
  ['moonmelon', 'snappea'],
  ['marigold', 'moonmelon'],
];

const SEASONAL_ORDERS = [
  { id: 'spring-salad', title: 'Terrace Salad Basket', req: { radish: 2, snappea: 1 }, bonusCoins: 34, bonusCompost: 1 },
  { id: 'golden-table', title: 'Sunlit Lantern Crate', req: { marigold: 1, squash: 2 }, bonusCoins: 56, bonusCompost: 2 },
  { id: 'harvest-feast', title: 'Moonlit Harvest Box', req: { moonmelon: 1, snappea: 2 }, bonusCoins: 68, bonusCompost: 2 },
  { id: 'florist-bundle', title: 'Botanist Bouquet', req: { marigold: 2, radish: 2 }, bonusCoins: 48, bonusCompost: 2 },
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
