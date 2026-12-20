export type VehicleId =
  | 'cruiser'
  | 'sports'
  | 'suv'
  | 'interceptor'
  | 'stealth'
  | 'command';

export type SkinId =
  | 'classic'
  | 'obsidian'
  | 'arctic'
  | 'cobalt'
  | 'crimson'
  | 'gold';

export interface VehicleSkinSpec {
  id: SkinId;
  name: string;
  description: string;
  bodyColor: number;
  accentColor: number;
  swatchHex: string;
  coinPrice: number;
  premiumOnly?: boolean;
}

export interface RealMoneyProduct {
  sku: string;
  name: string;
  category: 'coins' | 'bundle' | 'premium';
  description: string;
  priceCents: number; // USD cents, canonical server price
  grantsCoins?: number;
  grantsVehicles?: VehicleId[];
  grantsSkins?: SkinId[];
  grantsPremium?: boolean;
  grantsUpgradeLevel?: number;
}

export const VEHICLE_SKINS: VehicleSkinSpec[] = [
  {
    id: 'classic',
    name: 'Metro Classic',
    description: 'Standard black-and-white interceptor livery with high-visibility patrol doors.',
    bodyColor: 0x0f141c,
    accentColor: 0xf4f6f9,
    swatchHex: '#1e293b',
    coinPrice: 0,
  },
  {
    id: 'obsidian',
    name: 'Stealth Obsidian',
    description: 'Low-profile dark charcoal body engineered for nighttime surveillance operations.',
    bodyColor: 0x0a0d12,
    accentColor: 0x334155,
    swatchHex: '#0f172a',
    coinPrice: 350,
  },
  {
    id: 'arctic',
    name: 'Arctic Highway',
    description: 'Crisp glacier silver finish built for high-contrast daytime highway pursuits.',
    bodyColor: 0x94a3b8,
    accentColor: 0xf8fafc,
    swatchHex: '#cbd5e1',
    coinPrice: 450,
  },
  {
    id: 'cobalt',
    name: 'Cobalt Pursuit',
    description: 'Deep highway patrol blue metallic finish with bright silver accent trim.',
    bodyColor: 0x1d4ed8,
    accentColor: 0xe2e8f0,
    swatchHex: '#2563eb',
    coinPrice: 600,
  },
  {
    id: 'crimson',
    name: 'Crimson Command',
    description: 'Tactical red command finish reserved for rapid-response pursuit captains.',
    bodyColor: 0x991b1b,
    accentColor: 0xf1f5f9,
    swatchHex: '#dc2626',
    coinPrice: 750,
  },
  {
    id: 'gold',
    name: 'Syndicate Gold',
    description: 'Exclusive metallic gold and obsidian trim unlocked with the Premium Edition.',
    bodyColor: 0xb45309,
    accentColor: 0xfef3c7,
    swatchHex: '#eab308',
    coinPrice: 0,
    premiumOnly: true,
  },
];

export const ENGINE_UPGRADE_COSTS: Record<number, number> = {
  1: 250,
  2: 500,
  3: 900,
  4: 1500,
  5: 2400,
};

export const MAX_ENGINE_UPGRADE = 5;

export const REAL_MONEY_PRODUCTS: RealMoneyProduct[] = [
  {
    sku: 'coins_1000',
    name: '1,000 Patrol Coins',
    category: 'coins',
    description: 'Instant coin top-up for unlocking vehicles, skins, and engine upgrades.',
    priceCents: 199,
    grantsCoins: 1000,
  },
  {
    sku: 'coins_3500',
    name: '3,500 Patrol Coins',
    category: 'coins',
    description: 'Best value coin pack for building a complete high-speed pursuit garage.',
    priceCents: 499,
    grantsCoins: 3500,
  },
  {
    sku: 'bundle_tactical',
    name: 'Tactical Response Pack',
    category: 'bundle',
    description: 'Unlocks Tactical SUV, Pursuit Coupe, Cobalt & Crimson skins, plus 1,200 coins.',
    priceCents: 699,
    grantsCoins: 1200,
    grantsVehicles: ['suv', 'sports'],
    grantsSkins: ['cobalt', 'crimson'],
  },
  {
    sku: 'bundle_apex',
    name: 'Apex Fleet Pack',
    category: 'bundle',
    description: 'Unlocks Apex Interceptor, Stealth Obsidian skin, Stage 3 Engine Tune, and 2,000 coins.',
    priceCents: 999,
    grantsCoins: 2000,
    grantsVehicles: ['interceptor'],
    grantsSkins: ['obsidian'],
    grantsUpgradeLevel: 3,
  },
  {
    sku: 'premium_edition',
    name: 'Police Chase 3D Premium',
    category: 'premium',
    description: 'Removes all ads permanently, unlocks 2 exclusive police vehicles, Gold livery, and 50 Black Ops missions (#501–#550).',
    priceCents: 1299,
    grantsCoins: 2500,
    grantsVehicles: ['stealth', 'command'],
    grantsSkins: ['gold'],
    grantsPremium: true,
  },
];

export const REWARDED_AD_BONUS_COINS = 150;
export const INTERSTITIAL_COOLDOWN_SEC = 180;
export const INTERSTITIAL_MIN_MISSIONS = 2;

export function getSkinById(id: string): VehicleSkinSpec {
  return VEHICLE_SKINS.find((s) => s.id === id) ?? VEHICLE_SKINS[0];
}

export function getProductBySku(sku: string): RealMoneyProduct | undefined {
  return REAL_MONEY_PRODUCTS.find((p) => p.sku === sku);
}

export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
