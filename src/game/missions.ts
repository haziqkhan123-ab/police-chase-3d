import { LANE_OFFSETS, ROAD_COORDS } from './data';
import {
  MissionMode,
  MissionSpec,
  MissionStartPos,
  TimeOfDay,
  TwistEffect,
  WeatherMode,
} from './types';

export interface ChapterMeta {
  id: number;
  name: string;
  tagline: string;
  startMission: number;
  endMission: number;
  baseTimeOfDay: TimeOfDay;
  baseWeather: WeatherMode;
  premiumOnly?: boolean;
}

export const CHAPTERS: ChapterMeta[] = [
  { id: 1, name: 'Highway Patrol', tagline: 'First calls along the metro beltway.', startMission: 1, endMission: 50, baseTimeOfDay: 'day', baseWeather: 'clear' },
  { id: 2, name: 'Downtown Vault', tagline: 'High-stakes bank runners weave through downtown.', startMission: 51, endMission: 100, baseTimeOfDay: 'day', baseWeather: 'clear' },
  { id: 3, name: 'Neon Rain', tagline: 'Wet midnight avenues and phantom coupes.', startMission: 101, endMission: 150, baseTimeOfDay: 'night', baseWeather: 'rain' },
  { id: 4, name: 'Golden Rush', tagline: 'Dense sunset traffic pushes every maneuver.', startMission: 151, endMission: 200, baseTimeOfDay: 'sunset', baseWeather: 'clear' },
  { id: 5, name: 'Ghost Convoy', tagline: 'Unmarked couriers carrying sealed evidence.', startMission: 201, endMission: 250, baseTimeOfDay: 'night', baseWeather: 'clear' },
  { id: 6, name: 'Stormfront', tagline: 'Zero-traction downpours across outer boulevards.', startMission: 251, endMission: 300, baseTimeOfDay: 'sunset', baseWeather: 'rain' },
  { id: 7, name: 'Blackout Protocol', tagline: 'Grid power flickers as syndicate scouts flee.', startMission: 301, endMission: 350, baseTimeOfDay: 'night', baseWeather: 'rain' },
  { id: 8, name: 'Harbor Cartel', tagline: 'Armored SUVs racing to the perimeter bridge.', startMission: 351, endMission: 400, baseTimeOfDay: 'sunset', baseWeather: 'clear' },
  { id: 9, name: 'Red Zone Lockdown', tagline: 'Every intersection sealed by tactical interceptors.', startMission: 401, endMission: 450, baseTimeOfDay: 'day', baseWeather: 'rain' },
  { id: 10, name: 'Syndicate Finale', tagline: 'Final manhunt for the city’s top wheelmen.', startMission: 451, endMission: 500, baseTimeOfDay: 'night', baseWeather: 'rain' },
  { id: 11, name: 'Black Ops (Premium)', tagline: '50 exclusive high-reward classified intercept operations.', startMission: 501, endMission: 550, baseTimeOfDay: 'night', baseWeather: 'rain', premiumOnly: true },
];

export const MISSION_MODE_LABELS: Record<MissionMode, string> = {
  takedown: 'Pursuit Takedown',
  ram_blitz: 'Ram Blitz',
  shadow_track: 'Close Tail',
  zero_damage: 'Clean Run',
  boss_hunt: 'Boss Hunt',
};

const TITLE_PREFIXES = [
  'Silent', 'Crimson', 'Midnight', 'Broken', 'Rogue',
  'Shattered', 'Iron', 'Obsidian', 'Velvet', 'Hollow',
  'Phantom', 'Crosswind', 'Static', 'Cold', 'Final',
  'Amber', 'Silver', 'Blind', 'Burning', 'Vanishing',
  'Deadly', 'Glass', 'Storm', 'Zero', 'Shadow',
];

const TITLE_CORES = [
  'Signal', 'Convoy', 'Alibi', 'Witness', 'Runway',
  'Vault', 'Manifest', 'Courier', 'Switchback', 'Corridor',
  'Blackout', 'Detour', 'Perimeter', 'Getaway', 'Crossfire',
  'Overpass', 'Junction', 'Syndicate', 'Horizon', 'Escort',
];

const SUSPECT_FIRST = [
  'Viper', 'Kestrel', 'Jackal', 'Specter', 'Cipher',
  'Nomad', 'Wraith', 'Cobalt', 'Raven', 'Mantis',
  'Onyx', 'Vector', 'Banshee', 'Rook', 'Mirage',
  'Pulse', 'Saber', 'Drifter', 'Titan', 'Apex',
];

const SUSPECT_SECOND = [
  'GT', 'Coupe', 'Runner', 'Phantom', 'Interceptor',
  'Seven', 'Zero', 'Nine', 'Cross', 'Volt',
  'Racer', 'Ghost', 'Blade', 'Ridge', 'V8',
  'Prime', 'Striker', 'Delta', 'Echo', 'Nova',
];

const SUSPECT_COLORS = [
  0xc8282d, 0xe67e22, 0x3b82f6, 0x10b981, 0xfacc15,
  0xec4899, 0x8b5cf6, 0x06b6d4, 0xf43f5e, 0xe2e8f0,
];

const BRIEFING_HOOKS = [
  'Dispatch intercepted a frantic call — the driver just blew past two silent checkpoints.',
  'An armored drop went south minutes ago and the suspect stole the fastest car on the block.',
  'Witness cameras caught the plates flipping mid-lane right before the alarm sounded.',
  'A cartel courier bolted from the parking tower carrying encrypted route drives.',
  'Traffic cams went dark two blocks ahead — the driver knows every shortcut in the grid.',
  'An undercover beacon just pinged inside a stolen getaway vehicle heading straight for downtown.',
  'The getaway car rammed through a barricade and threw sparks across the main avenue.',
  'Backup units are delayed across the bridge. You are the only interceptor within striking range.',
  'A leaked police frequency tipped the suspect off — expect reckless lane-weaving immediately.',
  'Anonymous intelligence warns the cargo leaves the city perimeter if this driver reaches the highway.',
];

const BRIEFING_STAKES = [
  'Bring it down before the trail disappears into rush-hour shadows.',
  'Keep your headlights locked on the bumper and force a clean stop.',
  'One missed turn could hand the syndicate another getaway.',
  'Time is burning fast — close the gap and stay unpredictable.',
  'Wait for a clean opening at the intersection and shut down the escape.',
];

const TWIST_TEMPLATES: Array<{ text: string; effect: TwistEffect }> = [
  { text: 'Alert: Suspect hit nitro override — top speed surging!', effect: 'speed_surge' },
  { text: 'Alert: Dispatch warns suspect spotted backup — weaving aggressively!', effect: 'aggressive_weave' },
  { text: 'Alert: Sudden storm wall rolling in — roads losing traction!', effect: 'storm_break' },
  { text: 'Alert: Power grid dipped across downtown — visibility dropping!', effect: 'night_blackout' },
  { text: 'Alert: Suspect crossed the radar dead zone — surge detected!', effect: 'backup_rush' },
  { text: 'Alert: Stolen cruiser scanner active — suspect making erratic turns!', effect: 'aggressive_weave' },
  { text: 'Alert: Second getaway throttle unlocked — push past redline!', effect: 'speed_surge' },
  { text: 'Alert: Heavy downpour reported ahead — hold braking lines!', effect: 'storm_break' },
];

// Deterministic PRNG for consistent 500-mission catalog across sessions
function seededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildStartPos(idx: number): MissionStartPos {
  // Choose valid road avenues and directions away from perimeter walls so every chase opens smoothly
  const configs: Array<{ ix: number; iz: number; dir: 0 | 1 | 2 | 3 }> = [
    { ix: 2, iz: 3, dir: 2 }, // heading north on -60 avenue
    { ix: 3, iz: 3, dir: 2 }, // heading north on +60 avenue
    { ix: 1, iz: 2, dir: 1 }, // heading east on -60 street
    { ix: 4, iz: 2, dir: 3 }, // heading west on -60 street
    { ix: 2, iz: 1, dir: 0 }, // heading south on -60 avenue
    { ix: 3, iz: 1, dir: 0 }, // heading south on +60 avenue
    { ix: 1, iz: 3, dir: 1 }, // heading east on +60 street
    { ix: 4, iz: 3, dir: 3 }, // heading west on +60 street
    { ix: 1, iz: 4, dir: 2 }, // heading north on -180 avenue
    { ix: 4, iz: 1, dir: 0 }, // heading south on +180 avenue
  ];
  const cfg = configs[idx % configs.length];
  const dx = [0, 1, 0, -1][cfg.dir];
  const dz = [1, 0, -1, 0][cfg.dir];
  const yaw = [Math.PI, -Math.PI / 2, 0, Math.PI / 2][cfg.dir];
  const off = LANE_OFFSETS.inner;
  const ox = cfg.dir === 0 ? -off : cfg.dir === 2 ? off : 0;
  const oz = cfg.dir === 1 ? off : cfg.dir === 3 ? -off : 0;

  // Player spawns ~20m behind intersection, suspect ~32m ahead of player along the exact same avenue
  const px = ROAD_COORDS[cfg.ix] + ox - dx * 28;
  const pz = ROAD_COORDS[cfg.iz] + oz - dz * 28;
  const sx = px + dx * 38;
  const sz = pz + dz * 38;

  const nextIx = Math.max(0, Math.min(ROAD_COORDS.length - 1, cfg.ix + dx));
  const nextIz = Math.max(0, Math.min(ROAD_COORDS.length - 1, cfg.iz + dz));

  return {
    x: px,
    z: pz,
    yaw,
    suspectX: sx,
    suspectZ: sz,
    dir: cfg.dir,
    roadIdxX: cfg.ix,
    roadIdxZ: cfg.iz,
    nextIx,
    nextIz,
  };
}

function difficultyForIndex(id: number, isBoss: boolean): MissionSpec['difficulty'] {
  if (isBoss && id >= 250) return 'Extreme';
  if (id <= 60) return 'Standard';
  if (id <= 160) return 'Elevated';
  if (id <= 290) return 'Hard';
  if (id <= 420) return 'Severe';
  return 'Extreme';
}

function generate500Missions(): MissionSpec[] {
  const list: MissionSpec[] = [];
  const rand = seededRand(911500);

  // Hand-crafted opening 5 iconic missions (preserved with added suspense twists & modes)
  const signature: Array<Partial<MissionSpec> & { id: number; title: string; shortTitle: string }> = [
    {
      id: 1,
      title: 'Highway Pursuit',
      shortTitle: 'Highway',
      mode: 'takedown',
      targetRams: 0,
      objective: 'Stay close to the fleeing sedan and fill the pursuit gauge to force a takedown.',
      briefing: 'A stolen silver coupe was clocked speeding north on the main avenue. Intercept before it escapes the metro perimeter.',
      suspenseTwist: 'Alert: Suspect just jumped the red light and engaged overdrive!',
      twistEffect: 'speed_surge',
      timeOfDay: 'day',
      weather: 'clear',
      timeLimit: 120,
      rewardCoins: 300,
      trafficCount: 14,
      suspectName: 'Crimson GT',
      suspectColor: 0xc8282d,
      suspectStyle: 'sedan',
      suspectTopSpeed: 31,
      suspectDurability: 100,
      suspectAggression: 0.45,
      difficulty: 'Standard',
      startPos: buildStartPos(0),
    },
    {
      id: 2,
      title: 'Downtown Criminal Chase',
      shortTitle: 'Downtown',
      mode: 'ram_blitz',
      targetRams: 3,
      objective: 'Land 3 direct tactical rams on the vault getaway car before time runs out.',
      briefing: 'A getaway driver bolted from a downtown vault alarm. Cut across the avenues and slam the bumper to disable it.',
      suspenseTwist: 'Alert: Suspect spotted your cruiser — aggressive lane weaving ahead!',
      twistEffect: 'aggressive_weave',
      timeOfDay: 'day',
      weather: 'clear',
      timeLimit: 135,
      rewardCoins: 450,
      trafficCount: 18,
      suspectName: 'Amber Viper',
      suspectColor: 0xe67e22,
      suspectStyle: 'sports',
      suspectTopSpeed: 34,
      suspectDurability: 118,
      suspectAggression: 0.65,
      difficulty: 'Elevated',
      startPos: buildStartPos(1),
    },
    {
      id: 3,
      title: 'Nighttime Police Operation',
      shortTitle: 'Night Op',
      mode: 'shadow_track',
      targetRams: 0,
      objective: 'Hold close tracking range through wet midnight streets to lock down the suspect.',
      briefing: 'Midnight rain lowers traction across the financial district. Keep your siren tight and hold visual lock.',
      suspenseTwist: 'Alert: Downtown power dipped — headlights and reflections only!',
      twistEffect: 'night_blackout',
      timeOfDay: 'night',
      weather: 'rain',
      timeLimit: 150,
      rewardCoins: 650,
      trafficCount: 16,
      suspectName: 'Phantom Coupe',
      suspectColor: 0x3b82f6,
      suspectStyle: 'sports',
      suspectTopSpeed: 36,
      suspectDurability: 125,
      suspectAggression: 0.78,
      difficulty: 'Hard',
      startPos: buildStartPos(2),
    },
    {
      id: 4,
      title: 'High-Speed Traffic Pursuit',
      shortTitle: 'Rush Hour',
      mode: 'zero_damage',
      targetRams: 0,
      objective: 'Stop the armored runner cleanly without suffering fatal traffic damage.',
      briefing: 'Evening rush-hour traffic packs every lane. One bad wreck ends this fragile evidence interception.',
      suspenseTwist: 'Alert: Sudden storm front hitting the avenue — watch your grip!',
      twistEffect: 'storm_break',
      timeOfDay: 'sunset',
      weather: 'clear',
      timeLimit: 150,
      rewardCoins: 850,
      trafficCount: 22,
      suspectName: 'Iron Runner',
      suspectColor: 0x10b981,
      suspectStyle: 'suv',
      suspectTopSpeed: 38,
      suspectDurability: 145,
      suspectAggression: 0.85,
      difficulty: 'Severe',
      startPos: buildStartPos(3),
    },
    {
      id: 5,
      title: 'Final Criminal Boss Chase',
      shortTitle: 'Boss Chase',
      mode: 'boss_hunt',
      targetRams: 0,
      objective: 'Stop the Syndicate Boss hyper-interceptor during a violent midnight storm.',
      briefing: 'All units respond. The Syndicate leader is fleeing in a tuned interceptor. Ram hard and end this pursuit.',
      suspenseTwist: 'Alert: Boss override engaged — maximum escape speed detected!',
      twistEffect: 'speed_surge',
      timeOfDay: 'night',
      weather: 'rain',
      timeLimit: 180,
      rewardCoins: 1500,
      trafficCount: 20,
      suspectName: 'Syndicate Boss',
      suspectColor: 0xfacc15,
      suspectStyle: 'interceptor',
      suspectTopSpeed: 42,
      suspectDurability: 175,
      suspectAggression: 1.0,
      difficulty: 'Extreme',
      startPos: buildStartPos(4),
    },
  ];

  for (const sig of signature) {
    list.push({
      chapter: 1,
      chapterName: CHAPTERS[0].name,
      mode: 'takedown',
      targetRams: 0,
      objective: '',
      briefing: '',
      suspenseTwist: '',
      twistEffect: 'speed_surge',
      timeOfDay: 'day',
      weather: 'clear',
      timeLimit: 120,
      rewardCoins: 300,
      trafficCount: 14,
      suspectName: 'Suspect',
      suspectColor: 0xc8282d,
      suspectStyle: 'sedan',
      suspectTopSpeed: 32,
      suspectDurability: 100,
      suspectAggression: 0.5,
      difficulty: 'Standard',
      startPos: buildStartPos(0),
      ...sig,
    });
  }

  // Generate missions 6 through 500 with guaranteed unique titles, rich suspense, and playable modes
  for (let id = 6; id <= 500; id++) {
    const chapterIdx = Math.min(9, Math.floor((id - 1) / 50));
    const chapter = CHAPTERS[chapterIdx];
    const progress = (id - 1) / 499; // 0..1 across entire campaign
    const isBoss = id % 25 === 0 || id === 500;
    const isMiniBoss = id % 10 === 0 && !isBoss;

    // Pick unique evocative title (25 * 20 = 500 exact combinations!)
    const pIdx = (id - 1) % TITLE_PREFIXES.length;
    const cIdx = Math.floor((id - 1) / TITLE_PREFIXES.length) % TITLE_CORES.length;
    const title = isBoss
      ? `${TITLE_PREFIXES[pIdx]} Boss: ${TITLE_CORES[cIdx]}`
      : `${TITLE_PREFIXES[pIdx]} ${TITLE_CORES[cIdx]}`;
    const shortTitle = TITLE_CORES[cIdx];

    // Rotate distinct playable modes
    let mode: MissionMode;
    if (isBoss || isMiniBoss) {
      mode = 'boss_hunt';
    } else {
      const mRoll = (id + Math.floor(rand() * 2)) % 4;
      mode = mRoll === 0 ? 'takedown' : mRoll === 1 ? 'ram_blitz' : mRoll === 2 ? 'shadow_track' : 'zero_damage';
    }

    const targetRams = mode === 'ram_blitz' ? Math.min(6, 2 + Math.floor(progress * 4) + (id % 2)) : 0;

    // Time of day & weather variation leaning toward chapter mood
    const timeChoices: TimeOfDay[] = ['day', 'sunset', 'night'];
    const timeOfDay: TimeOfDay = rand() < 0.65 ? chapter.baseTimeOfDay : timeChoices[Math.floor(rand() * 3)];
    const weather: WeatherMode = rand() < 0.62 ? chapter.baseWeather : chapter.baseWeather === 'rain' ? 'clear' : 'rain';

    // Escalating gameplay stats
    const baseSpeed = 29 + progress * 14.5 + (isBoss ? 3.2 : isMiniBoss ? 1.5 : 0) + (rand() - 0.5) * 2.2;
    const suspectTopSpeed = Math.round(Math.min(47.5, baseSpeed) * 10) / 10;
    const suspectDurability = Math.round(
      95 + progress * 95 + (isBoss ? 48 : isMiniBoss ? 22 : 0) + (mode === 'shadow_track' ? -10 : 0)
    );
    const suspectAggression = Math.min(1.0, Number((0.4 + progress * 0.58 + (isBoss ? 0.12 : 0)).toFixed(2)));
    const trafficCount = Math.min(26, Math.round(12 + progress * 11 + (mode === 'zero_damage' ? 2 : 0)));
    const timeLimit = Math.round(
      115 + progress * 48 + (isBoss ? 35 : 0) + (mode === 'zero_damage' ? 12 : 0) - (mode === 'ram_blitz' ? 8 : 0)
    );
    const rewardCoins = Math.round(
      (220 + progress * 950 + (isBoss ? 650 : isMiniBoss ? 250 : 0) + (mode === 'zero_damage' ? 120 : 0)) / 10
    ) * 10;

    const styles: Array<'sedan' | 'sports' | 'suv' | 'interceptor'> =
      isBoss ? ['interceptor', 'suv'] : ['sedan', 'sports', 'suv', 'interceptor'];
    const suspectStyle = styles[Math.floor(rand() * styles.length)];
    const suspectColor = SUSPECT_COLORS[Math.floor(rand() * SUSPECT_COLORS.length)];
    const suspectName = `${SUSPECT_FIRST[id % SUSPECT_FIRST.length]} ${SUSPECT_SECOND[(id * 3 + chapterIdx) % SUSPECT_SECOND.length]}`;

    // Narrative suspense briefing & mid-pursuit twist
    const hook = BRIEFING_HOOKS[(id * 7 + chapterIdx) % BRIEFING_HOOKS.length];
    const stake = BRIEFING_STAKES[(id * 5 + Math.floor(rand() * 5)) % BRIEFING_STAKES.length];
    const twistPick = TWIST_TEMPLATES[(id * 3 + chapterIdx) % TWIST_TEMPLATES.length];

    let objective = 'Close in on the fleeing vehicle and fill the pursuit gauge to apprehend it.';
    if (mode === 'ram_blitz') {
      objective = `Execute ${targetRams} direct tactical rams on ${suspectName} before the clock hits zero.`;
    } else if (mode === 'shadow_track') {
      objective = `Keep ${suspectName} inside close lock-on range to fill the tracking meter quickly.`;
    } else if (mode === 'zero_damage') {
      objective = `Intercept ${suspectName} with heightened collision risk — avoid traffic and walls.`;
    } else if (mode === 'boss_hunt') {
      objective = `Take down the armored high-speed target ${suspectName} through heavy resistance.`;
    }

    list.push({
      id,
      chapter: chapter.id,
      chapterName: chapter.name,
      title,
      shortTitle,
      mode,
      targetRams,
      objective,
      briefing: `${hook} ${stake}`,
      suspenseTwist: twistPick.text,
      twistEffect: twistPick.effect,
      timeOfDay,
      weather,
      timeLimit,
      rewardCoins,
      trafficCount,
      suspectName,
      suspectColor,
      suspectStyle,
      suspectTopSpeed,
      suspectDurability,
      suspectAggression,
      difficulty: difficultyForIndex(id, isBoss),
      startPos: buildStartPos(id),
    });
  }

  // Generate 50 exclusive Premium Bonus Missions (#501–#550)
  const premiumChapter = CHAPTERS[10];
  for (let id = 501; id <= 550; id++) {
    const idx = id - 501;
    const isBoss = id % 10 === 0;
    const pIdx = idx % TITLE_PREFIXES.length;
    const cIdx = Math.floor(idx / 2) % TITLE_CORES.length;
    const title = isBoss
      ? `Black Ops Boss: ${TITLE_PREFIXES[pIdx]} ${TITLE_CORES[cIdx]}`
      : `Black Ops: ${TITLE_PREFIXES[pIdx]} ${TITLE_CORES[cIdx]}`;
    const mode: MissionMode = isBoss ? 'boss_hunt' : (['takedown', 'ram_blitz', 'shadow_track', 'zero_damage'][idx % 4] as MissionMode);
    const targetRams = mode === 'ram_blitz' ? 5 : 0;
    const twistPick = TWIST_TEMPLATES[idx % TWIST_TEMPLATES.length];
    const suspectName = `Ghost ${SUSPECT_FIRST[idx % SUSPECT_FIRST.length]} ${SUSPECT_SECOND[idx % SUSPECT_SECOND.length]}`;

    list.push({
      id,
      chapter: premiumChapter.id,
      chapterName: premiumChapter.name,
      title,
      shortTitle: TITLE_CORES[cIdx],
      mode,
      targetRams,
      objective:
        mode === 'ram_blitz'
          ? `Disable ${suspectName} with ${targetRams} heavy tactical rams.`
          : `Classified intercept: apprehend ${suspectName} before extraction.`,
      briefing: `Classified Black Ops alert: ${BRIEFING_HOOKS[idx % BRIEFING_HOOKS.length]} Premium bounty authorized.`,
      suspenseTwist: twistPick.text,
      twistEffect: twistPick.effect,
      timeOfDay: idx % 3 === 0 ? 'sunset' : 'night',
      weather: idx % 4 === 0 ? 'clear' : 'rain',
      timeLimit: isBoss ? 195 : 155,
      rewardCoins: isBoss ? 2200 : 1250 + (idx % 5) * 100,
      trafficCount: 22,
      suspectName,
      suspectColor: 0xfacc15,
      suspectStyle: isBoss ? 'interceptor' : idx % 2 === 0 ? 'sports' : 'suv',
      suspectTopSpeed: isBoss ? 48 : 44.5,
      suspectDurability: isBoss ? 210 : 165,
      suspectAggression: 0.96,
      difficulty: 'Extreme',
      premiumOnly: true,
      startPos: buildStartPos(id),
    });
  }

  return list;
}

export const ALL_MISSIONS: MissionSpec[] = generate500Missions();
export const TOTAL_STANDARD_MISSIONS = 500;
export const TOTAL_MISSIONS = ALL_MISSIONS.length;

export function getMissionById(id: number): MissionSpec {
  const idx = Math.max(0, Math.min(ALL_MISSIONS.length - 1, Math.floor(id) - 1));
  return ALL_MISSIONS[idx] ?? ALL_MISSIONS[0];
}
