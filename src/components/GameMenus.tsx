import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Lock,
  Play,
  PlayCircle,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  MAX_ENGINE_UPGRADE,
  REWARDED_AD_BONUS_COINS,
  SkinId,
  VEHICLE_SKINS,
} from '../../shared/catalog';
import { getVehicleById, VEHICLES } from '../game/data';
import {
  ALL_MISSIONS,
  CHAPTERS,
  getMissionById,
  MISSION_MODE_LABELS,
  TOTAL_MISSIONS,
  TOTAL_STANDARD_MISSIONS,
} from '../game/missions';
import {
  GameSettings,
  MissionMode,
  MissionRecord,
  MissionResult,
  MissionSpec,
  TimeOfDay,
  VehicleId,
  WeatherMode,
} from '../game/types';
import { MonetizationConfig } from '../services/monetization';
import { BannerAdSlot } from './BannerAdSlot';

function formatBestTime(sec: number | null): string {
  if (sec === null) return '--:--';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MainMenuOverlay({
  coins,
  selectedVehicleName,
  isPremium,
  adConfig,
  onPlay,
  onOpenMissions,
  onOpenGarage,
  onOpenShop,
  onOpenPremium,
  onOpenSettings,
  onWatchAdCoins,
}: {
  coins: number;
  selectedVehicleName: string;
  isPremium: boolean;
  adConfig: MonetizationConfig;
  onPlay: () => void;
  onOpenMissions: () => void;
  onOpenGarage: () => void;
  onOpenShop: () => void;
  onOpenPremium: () => void;
  onOpenSettings: () => void;
  onWatchAdCoins: () => Promise<string>;
}) {
  const [adStatus, setAdStatus] = useState<string>('');
  const [busyAd, setBusyAd] = useState(false);

  const handleRewarded = async () => {
    setBusyAd(true);
    setAdStatus('');
    const msg = await onWatchAdCoins();
    setBusyAd(false);
    setAdStatus(msg);
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 pointer-events-none">
      {/* Top hairline bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-sm font-medium text-slate-200 flex items-center gap-2.5 bg-[#0a0f18]/85 px-3.5 py-2 rounded-lg border border-white/10">
          {isPremium ? (
            <Crown className="w-4 h-4 text-amber-400" />
          ) : (
            <Shield className="w-4 h-4 text-blue-400" />
          )}
          <span className="whitespace-nowrap">
            {selectedVehicleName}
            {isPremium ? ' · Premium' : ''}
          </span>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            disabled={busyAd}
            onClick={handleRewarded}
            className="hidden sm:flex items-center gap-1.5 bg-[#0a0f18]/85 hover:bg-[#132035] px-3 py-2 rounded-lg border border-blue-400/30 text-blue-200 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <PlayCircle className="w-3.5 h-3.5 text-blue-400" />
            <span>{busyAd ? 'Checking...' : `Ad: +${REWARDED_AD_BONUS_COINS}`}</span>
          </button>
          <div className="flex items-center gap-2 bg-[#0a0f18]/85 px-3.5 py-2 rounded-lg border border-white/10 text-amber-300 font-mono-num text-sm font-bold">
            <Coins className="w-4 h-4" />
            <span>{coins}</span>
          </div>
        </div>
      </div>

      {/* Bottom lockup keeping the 3D police interceptor center stage */}
      <div className="flex flex-col gap-3 items-start max-w-2xl">
        <div className="max-w-xl pointer-events-auto">
          <div className="bg-gradient-to-tr from-[#070b12]/92 via-[#070b12]/70 to-transparent p-5 sm:p-7 rounded-2xl">
            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-none">
              Police Chase 3D
            </h1>
            <p className="text-slate-300 text-sm sm:text-base mt-3 max-w-md leading-relaxed">
              High-speed metropolitan pursuits across {TOTAL_STANDARD_MISSIONS} missions
              {isPremium ? ' plus 50 Black Ops missions' : ' in 10 chapters'} with live twists, dynamic weather, traffic, and unlockable interceptors.
            </p>

            {adStatus && (
              <div className="mt-3 px-3 py-2 rounded-lg bg-amber-950/55 border border-amber-400/35 text-xs text-amber-100">
                {adStatus}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 mt-5">
              <button
                type="button"
                onClick={onPlay}
                className="flex items-center gap-2.5 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-display text-base font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play</span>
              </button>

              <button
                type="button"
                onClick={onOpenMissions}
                className="px-4 py-3 rounded-lg bg-[#0c1320]/90 hover:bg-[#162135] border border-white/15 text-slate-100 font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {TOTAL_STANDARD_MISSIONS} Missions
              </button>

              <button
                type="button"
                onClick={onOpenGarage}
                className="flex items-center gap-2 px-4 py-3 rounded-lg bg-[#0c1320]/90 hover:bg-[#162135] border border-white/15 text-slate-100 font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Car className="w-4 h-4" />
                <span>Garage</span>
              </button>

              <button
                type="button"
                onClick={onOpenShop}
                className="flex items-center gap-2 px-4 py-3 rounded-lg bg-[#0c1320]/90 hover:bg-[#162135] border border-amber-400/35 text-amber-200 font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Shop</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="flex items-center gap-2 px-3.5 py-3 rounded-lg bg-[#0c1320]/90 hover:bg-[#162135] border border-white/15 text-slate-200 font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </button>
            </div>
          </div>
        </div>

        <BannerAdSlot
          placement="menu_banner"
          config={adConfig}
          isPremium={isPremium}
          onUpgradePremium={onOpenPremium}
        />
      </div>
    </div>
  );
}

export function MissionSelectOverlay({
  coins,
  records,
  isPremium,
  onSelectMission,
  onHoverMission,
  onUpgradePremium,
  onBack,
}: {
  coins: number;
  records: Record<number, MissionRecord>;
  isPremium: boolean;
  onSelectMission: (mission: MissionSpec) => void;
  onHoverMission: (id: number) => void;
  onUpgradePremium: () => void;
  onBack: () => void;
}) {
  const PAGE_SIZE = 24;
  const [selectedChapter, setSelectedChapter] = useState<number | 'all'>('all');
  const [selectedMode, setSelectedMode] = useState<MissionMode | 'all'>('all');
  const [query, setQuery] = useState('');
  const [jumpValue, setJumpValue] = useState('');
  const [page, setPage] = useState(0);

  const totalCleared = useMemo(
    () => Object.values(records).filter((r) => r?.completed).length,
    [records]
  );

  const chapterClearedCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    for (const ch of CHAPTERS) counts[ch.id] = 0;
    for (const m of ALL_MISSIONS) {
      if (records[m.id]?.completed) counts[m.chapter]++;
    }
    return counts;
  }, [records]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    return ALL_MISSIONS.filter((m) => {
      if (selectedChapter !== 'all' && m.chapter !== selectedChapter) return false;
      if (selectedMode !== 'all' && m.mode !== selectedMode) return false;
      if (!q) return true;
      return (
        String(m.id) === q ||
        `#${m.id}`.includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.suspectName.toLowerCase().includes(q) ||
        m.chapterName.toLowerCase().includes(q)
      );
    });
  }, [selectedChapter, selectedMode, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const rangeStart = filtered.length === 0 ? 0 : safePage * PAGE_SIZE + 1;
  const rangeEnd = Math.min(filtered.length, (safePage + 1) * PAGE_SIZE);

  const activeChapterMeta =
    selectedChapter === 'all' ? null : CHAPTERS.find((c) => c.id === selectedChapter) ?? null;

  const handleJumpNextUnplayed = () => {
    const next =
      ALL_MISSIONS.find((m) => (!m.premiumOnly || isPremium) && !records[m.id]?.completed) ??
      ALL_MISSIONS[0];
    onSelectMission(next);
  };

  const handleJumpByNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(jumpValue.trim(), 10);
    if (!Number.isFinite(num)) return;
    const clamped = Math.max(1, Math.min(TOTAL_MISSIONS, num));
    const mission = getMissionById(clamped);
    if (mission.premiumOnly && !isPremium) {
      onUpgradePremium();
      return;
    }
    onSelectMission(mission);
  };

  const modes: Array<{ id: MissionMode | 'all'; label: string }> = [
    { id: 'all', label: 'All Modes' },
    { id: 'takedown', label: 'Takedown' },
    { id: 'ram_blitz', label: 'Ram Blitz' },
    { id: 'shadow_track', label: 'Close Tail' },
    { id: 'zero_damage', label: 'Clean Run' },
    { id: 'boss_hunt', label: 'Boss Hunt' },
  ];

  return (
    <div className="fixed inset-0 z-20 flex flex-col p-4 sm:p-6 bg-[#070b12]/88 overflow-y-auto">
      <div className="max-w-6xl w-full mx-auto flex flex-col gap-4 pb-8">
        {/* Header row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0e1524] hover:bg-[#172236] border border-white/12 text-slate-200 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                {TOTAL_MISSIONS} Missions
              </h2>
              <div className="text-xs text-slate-400 font-mono-num">
                {totalCleared} / {TOTAL_MISSIONS} Cleared · Showing {rangeStart}–{rangeEnd} of {filtered.length}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleJumpByNumber} className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={TOTAL_MISSIONS}
                value={jumpValue}
                onChange={(e) => setJumpValue(e.target.value)}
                placeholder={`#1–${TOTAL_MISSIONS}`}
                className="w-20 px-2.5 py-2 rounded-lg bg-[#0d1421] border border-white/12 text-xs font-mono-num text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-[#121c2e] hover:bg-[#1a2840] border border-white/12 text-xs font-medium text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Go
              </button>
            </form>
            <button
              type="button"
              onClick={handleJumpNextUnplayed}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-display font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Next Unplayed</span>
            </button>
            <div className="flex items-center gap-2 bg-[#0e1524] px-3.5 py-2 rounded-lg border border-white/12 text-amber-300 font-mono-num text-sm font-bold">
              <Coins className="w-4 h-4" />
              <span>{coins}</span>
            </div>
          </div>
        </div>

        {/* Chapter selector strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedChapter('all');
              setPage(0);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
              selectedChapter === 'all'
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-[#0e1524] border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            All {TOTAL_MISSIONS}
          </button>
          {CHAPTERS.map((ch) => {
            const active = selectedChapter === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setSelectedChapter(ch.id);
                  setPage(0);
                }}
                className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  active
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-[#0e1524] border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                Ch {ch.id}: {ch.name}{' '}
                <span className="font-mono-num opacity-75">
                  ({chapterClearedCounts[ch.id]}/50)
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Mode filter row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search #1-500, title, suspect..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0d1421] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto p-1 bg-[#0d1421] rounded-lg border border-white/10">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedMode(m.id);
                  setPage(0);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedMode === m.id ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {activeChapterMeta && !query && (
          <div className="text-xs text-slate-400 px-0.5">
            Chapter {activeChapterMeta.id} · {activeChapterMeta.name} — {activeChapterMeta.tagline}
          </div>
        )}

        {/* Paginated Grid */}
        {pageItems.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-400 rounded-xl border border-white/10 bg-[#0d1421]/70">
            No missions match your filter. Try clearing the search or choosing another chapter.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {pageItems.map((m) => {
              const rec = records[m.id];
              const completed = Boolean(rec?.completed);
              const lockedPremium = Boolean(m.premiumOnly && !isPremium);
              return (
                <button
                  key={m.id}
                  type="button"
                  onMouseEnter={() => onHoverMission(m.id)}
                  onClick={() => (lockedPremium ? onUpgradePremium() : onSelectMission(m))}
                  className={`text-left flex flex-col justify-between p-4 rounded-xl border transition-colors cursor-pointer group ${
                    lockedPremium
                      ? 'bg-[#120f1a]/95 hover:bg-[#1c1629] border-amber-500/35 hover:border-amber-400'
                      : m.mode === 'boss_hunt'
                      ? 'bg-[#15121d]/95 hover:bg-[#1f192d] border-amber-500/35 hover:border-amber-400'
                      : 'bg-[#0d1421]/95 hover:bg-[#141f33] border-white/12 hover:border-blue-500/60'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 gap-2">
                      <span className="truncate font-mono-num">
                        #{m.id} · {MISSION_MODE_LABELS[m.mode]}
                      </span>
                      {lockedPremium ? (
                        <span className="text-amber-300 font-medium flex items-center gap-0.5 shrink-0">
                          <Lock className="w-3 h-3" /> Premium
                        </span>
                      ) : completed ? (
                        <span className="text-emerald-400 font-medium flex items-center gap-0.5 shrink-0">
                          <Check className="w-3 h-3" /> Done
                        </span>
                      ) : null}
                    </div>
                    <h3 className="font-display text-base font-bold text-white mt-1.5 group-hover:text-blue-300 transition-colors leading-snug">
                      {m.title}
                    </h3>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed line-clamp-2">
                      {m.objective}
                    </p>
                  </div>

                  <div className="mt-4 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 capitalize truncate">
                      {m.timeOfDay} · {m.weather} · {m.timeLimit}s
                    </span>
                    <span className="font-mono-num font-bold text-amber-300 shrink-0 ml-2">
                      +{m.rewardCoins}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-4 pt-2">
            <button
              type="button"
              disabled={safePage <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="flex items-center gap-1 px-4 py-2 rounded-lg bg-[#0e1524] border border-white/12 text-xs text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </button>
            <span className="text-xs text-slate-300 font-mono-num">
              Page {safePage + 1} / {totalPages} ({filtered.length} missions)
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="flex items-center gap-1 px-4 py-2 rounded-lg bg-[#0e1524] border border-white/12 text-xs text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function MissionBriefingOverlay({
  mission,
  vehicleName,
  onStart,
  onBack,
}: {
  mission: MissionSpec;
  vehicleName: string;
  onStart: () => void;
  onBack: () => void;
}) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-5 bg-[#070b12]/72">
      <div className="w-full max-w-lg rounded-2xl bg-[#0b111d]/95 border border-white/15 p-6 sm:p-8 shadow-2xl">
        <div className="text-xs text-slate-400">
          Case #{mission.id} · Ch {mission.chapter}: {mission.chapterName} · {mission.difficulty}
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1.5 leading-tight">
          {mission.title}
        </h2>
        <div className="text-xs text-sky-300 font-medium mt-1">
          {MISSION_MODE_LABELS[mission.mode]} · {mission.timeOfDay} · {mission.weather}
        </div>

        <p className="text-sm text-slate-200 mt-3 leading-relaxed">{mission.briefing}</p>

        <div className="mt-4 px-3.5 py-2.5 rounded-lg bg-red-950/55 border border-red-400/30 flex items-start gap-2.5 text-xs text-red-100">
          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span>
            <strong className="text-amber-300 font-semibold">Live Dispatch Warning:</strong>{' '}
            Expect an unannounced mid-pursuit twist once you close in on {mission.suspectName}.
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-5 pt-4 border-t border-white/10 text-sm">
          <div>
            <div className="text-xs text-slate-400">Time Limit</div>
            <div className="font-mono-num font-bold text-white mt-0.5">{mission.timeLimit}s</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Suspect</div>
            <div className="font-medium text-white mt-0.5 truncate">{mission.suspectName}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Base Reward</div>
            <div className="font-mono-num font-bold text-amber-300 mt-0.5">{mission.rewardCoins}</div>
          </div>
        </div>

        <div className="text-xs text-slate-400 mt-4">
          Assigned unit: <span className="text-slate-100 font-medium">{vehicleName}</span>
        </div>

        <div className="flex items-center gap-3 mt-6">
          <button
            type="button"
            onClick={onStart}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-display font-semibold text-base transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Pursuit</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-3 rounded-lg bg-[#121c2e] hover:bg-[#1a2840] border border-white/12 text-slate-200 text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
}

export function GarageOverlay({
  coins,
  unlocked,
  equippedId,
  previewId,
  unlockedSkins,
  selectedSkin,
  engineUpgradeLevel,
  isPremium,
  adConfig,
  onPreview,
  onEquip,
  onBuy,
  onSelectSkin,
  onOpenShop,
  onOpenPremium,
  onBack,
}: {
  coins: number;
  unlocked: VehicleId[];
  equippedId: VehicleId;
  previewId: VehicleId;
  unlockedSkins: SkinId[];
  selectedSkin: SkinId;
  engineUpgradeLevel: number;
  isPremium: boolean;
  adConfig: MonetizationConfig;
  onPreview: (id: VehicleId) => void;
  onEquip: (id: VehicleId) => void;
  onBuy: (id: VehicleId) => void;
  onSelectSkin: (id: SkinId) => void;
  onOpenShop: (tab?: 'vehicles' | 'skins' | 'upgrades' | 'packages' | 'premium') => void;
  onOpenPremium: () => void;
  onBack: () => void;
}) {
  const spec = getVehicleById(previewId);
  const isUnlocked = unlocked.includes(previewId);
  const isEquipped = equippedId === previewId;
  const lockedPremium = Boolean(spec.premiumOnly && !isUnlocked && !isPremium);
  const canAfford = coins >= spec.price;

  const statRows: Array<{ label: string; value: number }> = [
    { label: 'Top Speed', value: Math.min(100, spec.stats.speed + engineUpgradeLevel * 2) },
    { label: 'Acceleration', value: Math.min(100, spec.stats.accel + engineUpgradeLevel * 2) },
    { label: 'Handling', value: Math.min(100, spec.stats.handling + engineUpgradeLevel) },
    { label: 'Armor', value: spec.stats.armor },
  ];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 pointer-events-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 pointer-events-auto">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0b111d]/90 hover:bg-[#152033] border border-white/12 text-slate-200 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <h2 className="font-display text-xl sm:text-2xl font-bold text-white drop-shadow">
          Vehicle Garage
        </h2>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenShop('upgrades')}
            className="hidden sm:flex items-center gap-1.5 bg-[#0b111d]/90 hover:bg-[#152033] px-3 py-2 rounded-lg border border-white/12 text-blue-200 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-amber-300" />
            <span>Shop &amp; Tunes</span>
          </button>
          <div className="flex items-center gap-2 bg-[#0b111d]/90 px-3.5 py-2 rounded-lg border border-white/12 text-amber-300 font-mono-num text-sm font-bold">
            <Coins className="w-4 h-4" />
            <span>{coins}</span>
          </div>
        </div>
      </div>

      {/* Bottom Dock leaving center 3D car showcase completely open */}
      <div className="max-w-4xl w-full mx-auto flex flex-col gap-2.5 items-center">
        <div className="w-full bg-[#0a0f18]/92 border border-white/12 rounded-2xl p-4 sm:p-5 pointer-events-auto">
          <div className="flex flex-col lg:flex-row gap-5 items-stretch justify-between">
            {/* Vehicle Selector Tabs */}
            <div className="flex flex-col gap-1.5 lg:w-64 max-h-56 overflow-y-auto pr-1">
              {VEHICLES.map((v) => {
                const active = v.id === previewId;
                const own = unlocked.includes(v.id);
                const premLocked = Boolean(v.premiumOnly && !own && !isPremium);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onPreview(v.id)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600/25 border-blue-500 text-white'
                        : 'bg-[#101827] border-white/10 text-slate-300 hover:bg-[#172338]'
                    }`}
                  >
                    <span className="font-display text-sm font-semibold truncate">{v.name}</span>
                    {own ? (
                      equippedId === v.id ? (
                        <span className="text-[11px] text-emerald-400 font-medium whitespace-nowrap">Equipped</span>
                      ) : (
                        <span className="text-[11px] text-slate-400 whitespace-nowrap">Owned</span>
                      )
                    ) : premLocked ? (
                      <span className="text-[11px] text-amber-300 flex items-center gap-1 whitespace-nowrap">
                        <Crown className="w-3 h-3" /> Pro
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono-num text-amber-300 flex items-center gap-1 whitespace-nowrap">
                        <Lock className="w-3 h-3" /> {v.price}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Vehicle Specs, Skin Swatches & Action */}
            <div className="flex-1 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span>{spec.classLabel}</span>
                  <span className="font-mono-num text-blue-300">
                    Engine Stage {engineUpgradeLevel}/{MAX_ENGINE_UPGRADE}
                  </span>
                </div>
                <div className="font-display text-2xl font-bold text-white">{spec.name}</div>
                <p className="text-xs text-slate-300 mt-0.5">{spec.description}</p>

                <div className="grid grid-cols-2 gap-x-5 gap-y-2 mt-3">
                  {statRows.map((row) => (
                    <div key={row.label}>
                      <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                        <span>{row.label}</span>
                        <span className="font-mono-num font-bold text-white">{row.value}</span>
                      </div>
                      <div className="h-1.5 bg-white/12 rounded-sm overflow-hidden">
                        <div className="h-full bg-blue-500" style={{ width: `${row.value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                {/* Owned Skin Quick Picker */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">Paint</span>
                  {VEHICLE_SKINS.map((skin) => {
                    const ownsSkin = unlockedSkins.includes(skin.id);
                    const active = selectedSkin === skin.id;
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        title={ownsSkin ? skin.name : `${skin.name} (Unlock in Shop)`}
                        onClick={() => (ownsSkin ? onSelectSkin(skin.id) : onOpenShop('skins'))}
                        className={`w-6 h-6 rounded-md border transition-transform cursor-pointer ${
                          active ? 'border-white scale-110' : 'border-white/25 opacity-75 hover:opacity-100'
                        } ${!ownsSkin ? 'opacity-40' : ''}`}
                        style={{ backgroundColor: skin.swatchHex }}
                      />
                    );
                  })}
                </div>

                {isEquipped ? (
                  <div className="px-5 py-2 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 font-display text-sm font-semibold">
                    Equipped
                  </div>
                ) : isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => onEquip(spec.id)}
                    className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-display text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Equip Vehicle
                  </button>
                ) : lockedPremium ? (
                  <button
                    type="button"
                    onClick={onOpenPremium}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-display text-sm font-semibold cursor-pointer"
                  >
                    <Crown className="w-4 h-4" />
                    <span>Upgrade to Premium</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuy(spec.id)}
                    className={`flex items-center gap-2 px-5 py-2 rounded-lg font-display text-sm font-semibold transition-colors ${
                      canAfford
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-4 h-4" />
                    <span>{canAfford ? `Unlock for ${spec.price}` : `Need ${spec.price} Coins`}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <BannerAdSlot
          placement="garage_banner"
          config={adConfig}
          isPremium={isPremium}
          onUpgradePremium={onOpenPremium}
        />
      </div>
    </div>
  );
}

export function SettingsOverlay({
  settings,
  onChange,
  onOpenAdmin,
  onBack,
}: {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onOpenAdmin: () => void;
  onBack: () => void;
}) {
  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const timeOptions: Array<{ id: 'mission' | TimeOfDay; label: string }> = [
    { id: 'mission', label: 'Mission' },
    { id: 'day', label: 'Day' },
    { id: 'sunset', label: 'Sunset' },
    { id: 'night', label: 'Night' },
  ];

  const weatherOptions: Array<{ id: 'mission' | WeatherMode; label: string }> = [
    { id: 'mission', label: 'Mission' },
    { id: 'clear', label: 'Clear' },
    { id: 'rain', label: 'Rain' },
  ];

  const graphicsOptions: Array<{ id: GameSettings['graphics']; label: string }> = [
    { id: 'high', label: 'High' },
    { id: 'balanced', label: 'Balanced' },
    { id: 'performance', label: 'Low' },
  ];

  const touchOptions: Array<{ id: GameSettings['touchControls']; label: string }> = [
    { id: 'auto', label: 'Auto' },
    { id: 'always', label: 'Always On' },
    { id: 'off', label: 'Off' },
  ];

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-5 bg-[#070b12]/80 overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl bg-[#0b111d]/95 border border-white/15 p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">Settings</h2>
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#121c2e] hover:bg-[#1a2840] border border-white/12 text-slate-200 text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Done</span>
          </button>
        </div>

        {/* Lighting */}
        <div>
          <div className="text-xs text-slate-400 mb-2">Time of Day</div>
          <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#101827] rounded-lg">
            {timeOptions.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => update('timeOverride', o.id)}
                className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  settings.timeOverride === o.id ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {/* Weather */}
        <div>
          <div className="text-xs text-slate-400 mb-2">Weather</div>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#101827] rounded-lg">
            {weatherOptions.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => update('weatherOverride', o.id)}
                className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  settings.weatherOverride === o.id ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {/* Graphics */}
        <div>
          <div className="text-xs text-slate-400 mb-2">Graphics Quality</div>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#101827] rounded-lg">
            {graphicsOptions.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => update('graphics', o.id)}
                className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  settings.graphics === o.id ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {/* Touch Controls */}
        <div>
          <div className="text-xs text-slate-400 mb-2">On-Screen Touch Controls</div>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#101827] rounded-lg">
            {touchOptions.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => update('touchControls', o.id)}
                className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  settings.touchControls === o.id ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {/* Audio sliders */}
        <div className="pt-2 border-t border-white/10 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-200">Audio</span>
            <button
              type="button"
              onClick={() => update('muted', !settings.muted)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#121c2e] border border-white/12 text-xs text-slate-200 cursor-pointer"
            >
              {settings.muted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
              <span>{settings.muted ? 'Muted' : 'Enabled'}</span>
            </button>
          </div>

          <label className="flex items-center justify-between gap-4 text-xs text-slate-300">
            <span className="w-24">Engine & SFX</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => update('sfxVolume', Number(e.target.value))}
              className="flex-1 accent-blue-500"
            />
            <span className="font-mono-num w-9 text-right">{Math.round(settings.sfxVolume * 100)}%</span>
          </label>

          <label className="flex items-center justify-between gap-4 text-xs text-slate-300">
            <span className="w-24">Menu Music</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => update('musicVolume', Number(e.target.value))}
              className="flex-1 accent-blue-500"
            />
            <span className="font-mono-num w-9 text-right">{Math.round(settings.musicVolume * 100)}%</span>
          </label>
        </div>

        {/* Admin Dashboard entry */}
        <div className="pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#101827] hover:bg-[#172338] border border-white/12 text-slate-200 text-xs font-medium cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Admin Monetization Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function PauseOverlay({
  missionTitle,
  onResume,
  onRestart,
  onGarage,
  onMenu,
}: {
  missionTitle: string;
  onResume: () => void;
  onRestart: () => void;
  onGarage: () => void;
  onMenu: () => void;
}) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-5 bg-[#070b12]/78">
      <div className="w-full max-w-sm rounded-2xl bg-[#0b111d]/95 border border-white/15 p-6 text-center flex flex-col gap-3">
        <div className="text-xs text-slate-400">{missionTitle}</div>
        <h2 className="font-display text-3xl font-bold text-white mb-2">Paused</h2>

        <button
          type="button"
          onClick={onResume}
          className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-display font-semibold cursor-pointer"
        >
          Resume
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-[#121c2e] hover:bg-[#1a2840] border border-white/12 text-slate-100 text-sm font-medium cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Restart Mission</span>
        </button>
        <button
          type="button"
          onClick={onGarage}
          className="w-full py-3 rounded-lg bg-[#121c2e] hover:bg-[#1a2840] border border-white/12 text-slate-100 text-sm font-medium cursor-pointer"
        >
          Garage
        </button>
        <button
          type="button"
          onClick={onMenu}
          className="w-full py-3 rounded-lg bg-transparent hover:bg-white/5 text-slate-300 text-sm font-medium cursor-pointer"
        >
          Main Menu
        </button>
      </div>
    </div>
  );
}

export function ResultOverlay({
  result,
  hasNextMission,
  canRevive,
  canDouble,
  onReviveWithAd,
  onDoubleRewardWithAd,
  onNextMission,
  onRetry,
  onGarage,
  onMenu,
}: {
  result: MissionResult;
  hasNextMission: boolean;
  canRevive: boolean;
  canDouble: boolean;
  onReviveWithAd: () => Promise<string>;
  onDoubleRewardWithAd: () => Promise<string>;
  onNextMission: () => void;
  onRetry: () => void;
  onGarage: () => void;
  onMenu: () => void;
}) {
  const [adFeedback, setAdFeedback] = useState('');
  const [busyAd, setBusyAd] = useState(false);
  const mission = getMissionById(result.missionId);
  const subtitle = result.victory
    ? `${mission.suspectName} apprehended in ${formatBestTime(result.timeTaken)}`
    : result.reason === 'wrecked'
    ? 'Patrol unit disabled due to heavy collision damage'
    : 'The suspect escaped before the pursuit timer expired';

  const handleRevive = async () => {
    setBusyAd(true);
    setAdFeedback('');
    const msg = await onReviveWithAd();
    setBusyAd(false);
    setAdFeedback(msg);
  };

  const handleDouble = async () => {
    setBusyAd(true);
    setAdFeedback('');
    const msg = await onDoubleRewardWithAd();
    setBusyAd(false);
    setAdFeedback(msg);
  };

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-5 bg-[#070b12]/80">
      <div className="w-full max-w-md rounded-2xl bg-[#0b111d]/95 border border-white/15 p-6 sm:p-8 flex flex-col gap-5">
        <div className="text-center">
          <div className={`text-xs font-medium ${result.victory ? 'text-emerald-400' : 'text-red-400'}`}>
            Mission {mission.id} · {mission.title}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            {result.victory ? 'Suspect Caught' : 'Pursuit Failed'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-2">{subtitle}</p>
        </div>

        <div className="border-t border-b border-white/10 py-4 flex flex-col gap-2 text-sm">
          <div className="flex justify-between text-slate-300">
            <span>Base Reward</span>
            <span className="font-mono-num text-white">+{result.baseReward}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Time Bonus</span>
            <span className="font-mono-num text-white">+{result.timeBonus}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Ramming Hits ({result.ramHits})</span>
            <span className="font-mono-num text-white">+{result.ramBonus}</span>
          </div>
          <div className="flex justify-between font-bold pt-2 border-t border-white/10 text-amber-300">
            <span>Total Coins Earned</span>
            <span className="font-mono-num">
              +{result.totalEarned}
              {result.doubled ? ' (2×)' : ''}
            </span>
          </div>
        </div>

        {adFeedback && (
          <div className="px-3.5 py-2.5 rounded-lg bg-amber-950/50 border border-amber-400/35 text-xs text-amber-100 leading-relaxed">
            {adFeedback}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {!result.victory && canRevive && (
            <button
              type="button"
              disabled={busyAd}
              onClick={handleRevive}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              <PlayCircle className="w-4 h-4" />
              <span>{busyAd ? 'Verifying...' : 'Watch Ad: Revive Once'}</span>
            </button>
          )}

          {result.victory && canDouble && result.totalEarned > 0 && (
            <button
              type="button"
              disabled={busyAd}
              onClick={handleDouble}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              <PlayCircle className="w-4 h-4" />
              <span>{busyAd ? 'Verifying...' : `Watch Ad: Double Reward (+${result.totalEarned})`}</span>
            </button>
          )}

          {result.victory && hasNextMission ? (
            <button
              type="button"
              onClick={onNextMission}
              className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-display font-semibold cursor-pointer"
            >
              Next Mission
            </button>
          ) : (
            <button
              type="button"
              onClick={onRetry}
              className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-display font-semibold cursor-pointer"
            >
              {result.victory ? 'Play Again' : 'Retry Mission'}
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onGarage}
              className="py-2.5 rounded-lg bg-[#121c2e] hover:bg-[#1a2840] border border-white/12 text-slate-100 text-sm font-medium cursor-pointer"
            >
              Garage
            </button>
            <button
              type="button"
              onClick={onMenu}
              className="py-2.5 rounded-lg bg-[#121c2e] hover:bg-[#1a2840] border border-white/12 text-slate-100 text-sm font-medium cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
