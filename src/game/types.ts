import { SkinId, VehicleId } from '../../shared/catalog';

export type { SkinId, VehicleId };

export type GameScreen =
  | 'loading'
  | 'menu'
  | 'missions'
  | 'garage'
  | 'shop'
  | 'admin'
  | 'settings'
  | 'briefing'
  | 'playing'
  | 'paused'
  | 'interstitial'
  | 'complete'
  | 'gameover';

export type TimeOfDay = 'day' | 'sunset' | 'night';
export type WeatherMode = 'clear' | 'rain';
export type CameraMode = 'chase' | 'close' | 'hood';
export type GraphicsQuality = 'high' | 'balanced' | 'performance';

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  classLabel: string;
  description: string;
  price: number;
  premiumOnly?: boolean;
  maxSpeed: number; // m/s (1 m/s = 3.6 km/h)
  acceleration: number; // m/s^2
  braking: number; // m/s^2
  handling: number; // steering response multiplier
  armor: number; // max health
  mass: number;
  stats: {
    speed: number; // 0-100
    accel: number;
    handling: number;
    armor: number;
  };
  bodyStyle: 'sedan' | 'sports' | 'suv' | 'interceptor';
}

export type MissionMode =
  | 'takedown'
  | 'ram_blitz'
  | 'shadow_track'
  | 'zero_damage'
  | 'boss_hunt';

export type TwistEffect =
  | 'speed_surge'
  | 'storm_break'
  | 'aggressive_weave'
  | 'night_blackout'
  | 'backup_rush';

export interface MissionStartPos {
  x: number;
  z: number;
  yaw: number;
  suspectX: number;
  suspectZ: number;
  dir: 0 | 1 | 2 | 3;
  roadIdxX: number;
  roadIdxZ: number;
  nextIx: number;
  nextIz: number;
}

export interface MissionSpec {
  id: number;
  chapter: number;
  chapterName: string;
  title: string;
  shortTitle: string;
  mode: MissionMode;
  targetRams: number;
  objective: string;
  briefing: string;
  suspenseTwist: string;
  twistEffect: TwistEffect;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  timeLimit: number; // seconds
  rewardCoins: number;
  trafficCount: number;
  suspectName: string;
  suspectColor: number;
  suspectStyle: 'sedan' | 'sports' | 'suv' | 'interceptor';
  suspectTopSpeed: number; // m/s
  suspectDurability: number; // pursuit fill required (higher = harder)
  suspectAggression: number; // lane weave & evasion strength
  difficulty: 'Standard' | 'Elevated' | 'Hard' | 'Severe' | 'Extreme';
  premiumOnly?: boolean;
  startPos: MissionStartPos;
}

export interface GameSettings {
  timeOverride: 'mission' | TimeOfDay;
  weatherOverride: 'mission' | WeatherMode;
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
  muted: boolean;
  graphics: GraphicsQuality;
  touchControls: 'auto' | 'always' | 'off';
}

export interface MissionRecord {
  completed: boolean;
  bestTime: number | null; // seconds taken
}

export interface SaveData {
  coins: number;
  unlockedVehicles: VehicleId[];
  selectedVehicle: VehicleId;
  unlockedSkins: SkinId[];
  selectedSkin: SkinId;
  engineUpgradeLevel: number;
  isPremium: boolean;
  playerSessionId: string;
  completedMissionsSinceAd: number;
  lastInterstitialAt: number;
  missionRecords: Record<number, MissionRecord>;
  settings: GameSettings;
}

export interface MinimapEntity {
  x: number;
  z: number;
  yaw: number;
  type: 'player' | 'criminal' | 'traffic';
}

export interface HudSnapshot {
  speedKmh: number;
  gear: number;
  timeLeft: number;
  pursuitProgress: number; // 0..100
  distanceToSuspect: number; // meters
  pursuitStatus: 'ramming' | 'closing' | 'tracking' | 'losing';
  health: number; // 0..100
  sirenOn: boolean;
  cameraMode: CameraMode;
  coins: number;
  ramHits: number;
  mode: MissionMode;
  targetRams: number;
  minimap: MinimapEntity[];
  suspectHeadingAngle: number; // relative angle for edge arrow
  damageFlash: number; // 0..1
  speedBoostFlash: number;
  hitLabel: string;
  twistAlert: string;
}

export interface MissionResult {
  victory: boolean;
  reason: 'arrested' | 'timeout' | 'wrecked';
  missionId: number;
  timeTaken: number;
  timeLeft: number;
  baseReward: number;
  timeBonus: number;
  ramBonus: number;
  totalEarned: number;
  ramHits: number;
  bestTime: number | null;
  isNewBest: boolean;
  revivedUsed?: boolean;
  doubled?: boolean;
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
  steerAxis: number; // optional analog -1..1
}
