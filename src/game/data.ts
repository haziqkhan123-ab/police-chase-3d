import { SaveData, SkinId, VehicleId, VehicleSpec } from './types';

export const ROAD_COORDS = [-300, -180, -60, 60, 180, 300];
export const ROAD_WIDTH = 22;
export const SIDEWALK_WIDTH = 4.5;
export const CITY_HALF_EXTENT = 345;
export const BLOCK_SIZE = 120; // center-to-center distance between adjacent avenues

export const LANE_OFFSETS = {
  inner: 3.6,
  outer: 7.4,
};

export const VEHICLES: VehicleSpec[] = [
  {
    id: 'cruiser',
    name: 'Patrol Cruiser',
    classLabel: 'Standard Unit',
    description: 'Balanced American-style black-and-white sedan built for steady city pursuit and dependable ramming.',
    price: 0,
    maxSpeed: 42,
    acceleration: 20,
    braking: 30,
    handling: 1.0,
    armor: 100,
    mass: 1.0,
    stats: { speed: 68, accel: 66, handling: 72, armor: 74 },
    bodyStyle: 'sedan',
  },
  {
    id: 'sports',
    name: 'Pursuit Coupe',
    classLabel: 'Sports Unit',
    description: 'Lightweight wide-body coupe tuned for sharp cornering and rapid acceleration on crowded avenues.',
    price: 600,
    maxSpeed: 50,
    acceleration: 26,
    braking: 34,
    handling: 1.18,
    armor: 85,
    mass: 0.9,
    stats: { speed: 84, accel: 86, handling: 88, armor: 60 },
    bodyStyle: 'sports',
  },
  {
    id: 'suv',
    name: 'Tactical SUV',
    classLabel: 'Heavy Unit',
    description: 'Reinforced steel-bumper patrol SUV built to absorb heavy collisions and stop tough suspects fast.',
    price: 1000,
    maxSpeed: 44,
    acceleration: 19,
    braking: 32,
    handling: 0.9,
    armor: 145,
    mass: 1.45,
    stats: { speed: 70, accel: 68, handling: 64, armor: 96 },
    bodyStyle: 'suv',
  },
  {
    id: 'interceptor',
    name: 'Apex Interceptor',
    classLabel: 'High-Speed Unit',
    description: 'Aero-sculpted highway pursuit flagship engineered to outrun the fastest criminal syndicate vehicles.',
    price: 1800,
    maxSpeed: 57,
    acceleration: 30,
    braking: 39,
    handling: 1.24,
    armor: 115,
    mass: 1.1,
    stats: { speed: 97, accel: 95, handling: 93, armor: 82 },
    bodyStyle: 'interceptor',
  },
  {
    id: 'stealth',
    name: 'Stealth Phantom GT',
    classLabel: 'Premium Exclusive',
    description: 'Ultra-lightweight pursuit hyper-coupe reserved for Premium Edition officers.',
    price: 0,
    premiumOnly: true,
    maxSpeed: 60,
    acceleration: 32,
    braking: 42,
    handling: 1.28,
    armor: 120,
    mass: 1.05,
    stats: { speed: 99, accel: 98, handling: 96, armor: 84 },
    bodyStyle: 'interceptor',
  },
  {
    id: 'command',
    name: 'Command Tactical SUV',
    classLabel: 'Premium Exclusive',
    description: 'Armored command-grade pursuit SUV combining heavy ramming mass with tuned interceptor speed.',
    price: 0,
    premiumOnly: true,
    maxSpeed: 52,
    acceleration: 25,
    braking: 38,
    handling: 1.06,
    armor: 175,
    mass: 1.65,
    stats: { speed: 88, accel: 84, handling: 82, armor: 100 },
    bodyStyle: 'suv',
  },
];

function generatePlayerSessionId(): string {
  try {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return `pc_${Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')}`;
  } catch {
    return `pc_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  }
}

export const DEFAULT_SAVE_DATA: SaveData = {
  coins: 200,
  unlockedVehicles: ['cruiser'],
  selectedVehicle: 'cruiser',
  unlockedSkins: ['classic'],
  selectedSkin: 'classic',
  engineUpgradeLevel: 0,
  isPremium: false,
  playerSessionId: 'pc_default_session',
  completedMissionsSinceAd: 0,
  lastInterstitialAt: 0,
  missionRecords: {},
  settings: {
    timeOverride: 'mission',
    weatherOverride: 'mission',
    sfxVolume: 0.75,
    musicVolume: 0.35,
    muted: false,
    graphics: 'high',
    touchControls: 'auto',
  },
};

const STORAGE_KEY = 'police_chase_3d_save_v1';

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = structuredClone(DEFAULT_SAVE_DATA);
      fresh.playerSessionId = generatePlayerSessionId();
      persistSaveData(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const validVehicleIds = new Set<string>(VEHICLES.map((v) => v.id));
    const unlockedVehicles = Array.isArray(parsed.unlockedVehicles) && parsed.unlockedVehicles.length > 0
      ? (Array.from(new Set(['cruiser', ...parsed.unlockedVehicles.filter((id) => validVehicleIds.has(id))])) as VehicleId[])
      : (['cruiser'] as VehicleId[]);
    const unlockedSkins = Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
      ? (Array.from(new Set(['classic', ...parsed.unlockedSkins])) as SkinId[])
      : (['classic'] as SkinId[]);
    const playerSessionId =
      typeof parsed.playerSessionId === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(parsed.playerSessionId)
        ? parsed.playerSessionId
        : generatePlayerSessionId();

    return {
      coins: typeof parsed.coins === 'number' ? Math.max(0, Math.floor(parsed.coins)) : DEFAULT_SAVE_DATA.coins,
      unlockedVehicles,
      selectedVehicle:
        parsed.selectedVehicle && validVehicleIds.has(parsed.selectedVehicle) && unlockedVehicles.includes(parsed.selectedVehicle)
          ? parsed.selectedVehicle
          : 'cruiser',
      unlockedSkins,
      selectedSkin: parsed.selectedSkin && unlockedSkins.includes(parsed.selectedSkin) ? parsed.selectedSkin : 'classic',
      engineUpgradeLevel:
        typeof parsed.engineUpgradeLevel === 'number'
          ? Math.max(0, Math.min(5, Math.floor(parsed.engineUpgradeLevel)))
          : 0,
      isPremium: Boolean(parsed.isPremium),
      playerSessionId,
      completedMissionsSinceAd:
        typeof parsed.completedMissionsSinceAd === 'number' ? Math.max(0, parsed.completedMissionsSinceAd) : 0,
      lastInterstitialAt: typeof parsed.lastInterstitialAt === 'number' ? parsed.lastInterstitialAt : 0,
      missionRecords: parsed.missionRecords && typeof parsed.missionRecords === 'object' ? parsed.missionRecords : {},
      settings: {
        ...DEFAULT_SAVE_DATA.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    const fresh = structuredClone(DEFAULT_SAVE_DATA);
    fresh.playerSessionId = generatePlayerSessionId();
    return fresh;
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function getVehicleById(id: string): VehicleSpec {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];
}
