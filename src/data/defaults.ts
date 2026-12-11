import type { DiamondPackage, PackageTier, PaymentSettings } from '../types';

export const HERO_IMAGE = '/src/assets/images/hero_ff_diamonds_1796974202042.jpg';

export const TIER_IMAGES: Record<PackageTier, string> = {
  starter: '/src/assets/images/tier_starter_diamonds_1796974201981.jpg',
  pro: '/src/assets/images/tier_pro_diamonds_1796974203907.jpg',
  elite: '/src/assets/images/tier_elite_diamonds_1796974206625.jpg',
  supreme: '/src/assets/images/tier_supreme_diamonds_1796974206994.jpg',
};

export function inferPackageTier(diamonds: number): PackageTier {
  if (diamonds <= 140) return 'starter';
  if (diamonds <= 710) return 'pro';
  if (diamonds <= 3640) return 'elite';
  return 'supreme';
}

export const DEFAULT_PACKAGES: DiamondPackage[] = [
  { id: 'pkg_13', diamonds: 13, pricePkr: 40, tier: 'starter', sortOrder: 1, active: true },
  { id: 'pkg_35', diamonds: 35, pricePkr: 110, tier: 'starter', sortOrder: 2, active: true },
  { id: 'pkg_70', diamonds: 70, pricePkr: 130, tier: 'starter', sortOrder: 3, active: true },
  { id: 'pkg_140', diamonds: 140, pricePkr: 240, tier: 'starter', sortOrder: 4, active: true },
  { id: 'pkg_280', diamonds: 280, pricePkr: 470, tier: 'pro', sortOrder: 5, active: true },
  { id: 'pkg_355', diamonds: 355, pricePkr: 590, tier: 'pro', sortOrder: 6, active: true },
  { id: 'pkg_500', diamonds: 500, pricePkr: 830, tier: 'pro', sortOrder: 7, active: true },
  { id: 'pkg_710', diamonds: 710, pricePkr: 1180, tier: 'pro', sortOrder: 8, active: true },
  { id: 'pkg_1080', diamonds: 1080, pricePkr: 1750, tier: 'elite', sortOrder: 9, active: true },
  { id: 'pkg_1450', diamonds: 1450, pricePkr: 2350, tier: 'elite', sortOrder: 10, active: true },
  { id: 'pkg_2180', diamonds: 2180, pricePkr: 3500, tier: 'elite', sortOrder: 11, active: true },
  { id: 'pkg_3640', diamonds: 3640, pricePkr: 5800, tier: 'elite', sortOrder: 12, active: true },
  { id: 'pkg_7290', diamonds: 7290, pricePkr: 11500, tier: 'supreme', sortOrder: 13, active: true },
  { id: 'pkg_14580', diamonds: 14580, pricePkr: 22900, tier: 'supreme', sortOrder: 14, active: true },
];

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  sadaPayTitle: 'Asia',
  sadaPayNumber: '03315568415',
  sadaPayInstructions:
    'Send the exact package amount via SadaPay to 03315568415 (Asia). Keep your transaction screenshot ready and upload it below.',
};
