import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Maximize2, Minimize2, Play, Shield, Smartphone } from 'lucide-react';
import {
  ENGINE_UPGRADE_COSTS,
  getSkinById,
  MAX_ENGINE_UPGRADE,
  RealMoneyProduct,
  SkinId,
} from '../../shared/catalog';
import { AdminDashboard } from '../components/AdminDashboard';
import { GameHud } from '../components/GameHud';
import {
  GarageOverlay,
  MainMenuOverlay,
  MissionBriefingOverlay,
  MissionSelectOverlay,
  PauseOverlay,
  ResultOverlay,
  SettingsOverlay,
} from '../components/GameMenus';
import { InterstitialAdModal } from '../components/InterstitialAdModal';
import { PageMeta } from '../components/PageMeta';
import { ShopOverlay } from '../components/ShopOverlay';
import { SiteLayout } from '../components/SiteLayout';
import { getVehicleById, loadSaveData, persistSaveData } from '../game/data';
import { ALL_MISSIONS, getMissionById, TOTAL_MISSIONS } from '../game/missions';
import { PoliceChaseEngine } from '../game/engine';
import {
  GameScreen,
  GameSettings,
  HudSnapshot,
  InputState,
  MissionResult,
  MissionSpec,
  SaveData,
  VehicleId,
} from '../game/types';
import {
  DEFAULT_CONFIG,
  fetchMonetizationConfig,
  MonetizationConfig,
  recordVisit,
  requestAndVerifyRewardedAd,
  shouldShowInterstitial,
  verifyCompletedCheckout,
} from '../services/monetization';

type ShopTab = 'vehicles' | 'skins' | 'upgrades' | 'packages' | 'premium';

const INITIAL_HUD: HudSnapshot = {
  speedKmh: 0,
  gear: 1,
  timeLeft: 120,
  pursuitProgress: 0,
  distanceToSuspect: 48,
  pursuitStatus: 'tracking',
  health: 100,
  sirenOn: true,
  cameraMode: 'chase',
  coins: 200,
  ramHits: 0,
  mode: 'takedown',
  targetRams: 0,
  minimap: [],
  suspectHeadingAngle: 0,
  damageFlash: 0,
  speedBoostFlash: 0,
  hitLabel: '',
  twistAlert: '',
};

const PC_CONTROLS = [
  { keys: 'W / Up Arrow', action: 'Accelerate' },
  { keys: 'S / Down Arrow', action: 'Brake / Reverse' },
  { keys: 'A / Left Arrow', action: 'Steer Left' },
  { keys: 'D / Right Arrow', action: 'Steer Right' },
  { keys: 'Space', action: 'Handbrake / Drift' },
  { keys: 'H', action: 'Toggle Police Siren' },
  { keys: 'C', action: 'Cycle Camera View' },
  { keys: 'Esc / P', action: 'Pause / Resume' },
];

export function GamePage() {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PoliceChaseEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<GameScreen>('loading');
  const [selectedMissionId, setSelectedMissionId] = useState<number>(1);
  const [garagePreviewId, setGaragePreviewId] = useState<VehicleId>(() => loadSaveData().selectedVehicle);
  const [hud, setHud] = useState<HudSnapshot>(() => ({ ...INITIAL_HUD, coins: loadSaveData().coins }));
  const [result, setResult] = useState<MissionResult | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [adConfig, setAdConfig] = useState<MonetizationConfig>(DEFAULT_CONFIG);
  const [shopInitialTab, setShopInitialTab] = useState<ShopTab>('vehicles');
  const [reviveUsedForAttempt, setReviveUsedForAttempt] = useState(false);
  const [pendingNextMissionId, setPendingNextMissionId] = useState<number | null>(null);
  const [purchaseNotice, setPurchaseNotice] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null);

  const screenRef = useRef<GameScreen>('loading');
  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    const el = frameRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      void el.requestFullscreen?.();
    }
  }, []);

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      return next;
    });
  }, []);

  const isTouchDevice = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }, []);

  const showTouchControls =
    save.settings.touchControls === 'always' ||
    (save.settings.touchControls === 'auto' && isTouchDevice);

  // Mount Three.js engine once inside isolated ref container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initial = loadSaveData();
    const engine = new PoliceChaseEngine(
      container,
      initial.selectedVehicle,
      1,
      initial.settings,
      initial.coins,
      {
        onReady: () => {
          setScreen('menu');
          engineRef.current?.setScreen('menu');
        },
        onContextLost: (lost) => {
          setContextLost(lost);
        },
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
        },
        onMissionEnd: (res) => {
          setSave((prev) => {
            const newCoins = prev.coins + res.totalEarned;
            const existing = prev.missionRecords[res.missionId];
            const isNewBest =
              res.victory && (existing?.bestTime == null || res.timeTaken < existing.bestTime);
            const nextRecords = {
              ...prev.missionRecords,
              [res.missionId]: {
                completed: Boolean(existing?.completed || res.victory),
                bestTime: res.victory
                  ? isNewBest
                    ? res.timeTaken
                    : existing?.bestTime ?? res.timeTaken
                  : existing?.bestTime ?? null,
              },
            };
            const next: SaveData = {
              ...prev,
              coins: newCoins,
              missionRecords: nextRecords,
              completedMissionsSinceAd: res.victory
                ? prev.completedMissionsSinceAd + 1
                : prev.completedMissionsSinceAd,
            };
            persistSaveData(next);
            engine.setCoins(newCoins);
            setResult({
              ...res,
              bestTime: nextRecords[res.missionId].bestTime,
              isNewBest,
            });
            return next;
          });
          setScreen(res.victory ? 'complete' : 'gameover');
        },
      },
      {
        onTogglePause: () => {
          if (screenRef.current === 'playing') {
            setScreen('paused');
            engine.setScreen('paused');
          } else if (screenRef.current === 'paused') {
            setScreen('playing');
            engine.setScreen('playing');
          }
        },
      }
    );

    engine.setSkin(initial.selectedSkin);
    engine.setEngineUpgradeLevel(initial.engineUpgradeLevel);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const applyVerifiedProduct = useCallback(
    (product: RealMoneyProduct) => {
      updateSave((prev) => {
        const coins = prev.coins + (product.grantsCoins ?? 0);
        const unlockedVehicles = product.grantsVehicles
          ? (Array.from(new Set([...prev.unlockedVehicles, ...product.grantsVehicles])) as VehicleId[])
          : prev.unlockedVehicles;
        const unlockedSkins = product.grantsSkins
          ? (Array.from(new Set([...prev.unlockedSkins, ...product.grantsSkins])) as SkinId[])
          : prev.unlockedSkins;
        const engineUpgradeLevel =
          typeof product.grantsUpgradeLevel === 'number'
            ? Math.max(prev.engineUpgradeLevel, Math.min(MAX_ENGINE_UPGRADE, product.grantsUpgradeLevel))
            : prev.engineUpgradeLevel;
        const isPremium = prev.isPremium || Boolean(product.grantsPremium);

        engineRef.current?.setCoins(coins);
        engineRef.current?.setEngineUpgradeLevel(engineUpgradeLevel);
        return {
          ...prev,
          coins,
          unlockedVehicles,
          unlockedSkins,
          engineUpgradeLevel,
          isPremium,
        };
      });
    },
    [updateSave]
  );

  // Load non-secret monetization config, log anonymous visit, and verify checkout return if present
  useEffect(() => {
    let active = true;
    const initial = loadSaveData();
    void fetchMonetizationConfig().then((cfg) => {
      if (active) setAdConfig(cfg);
    });
    void recordVisit(initial.playerSessionId);

    const params = new URLSearchParams(window.location.search);
    const checkoutSessionId = params.get('checkout_session_id');
    const cancelled = params.get('checkout_cancelled');

    if (checkoutSessionId) {
      window.history.replaceState({}, '', window.location.pathname);
      void verifyCompletedCheckout(checkoutSessionId).then((outcome) => {
        if (!active) return;
        if (outcome.verified && outcome.product) {
          applyVerifiedProduct(outcome.product);
          setPurchaseNotice({ text: outcome.message, tone: 'ok' });
        } else {
          setPurchaseNotice({ text: outcome.message, tone: 'warn' });
        }
      });
    } else if (cancelled) {
      window.history.replaceState({}, '', window.location.pathname);
      setPurchaseNotice({ text: 'Checkout cancelled. No charges were made.', tone: 'warn' });
    }

    return () => {
      active = false;
    };
  }, [applyVerifiedProduct]);

  const currentMission = getMissionById(selectedMissionId);
  const currentVehicle = getVehicleById(save.selectedVehicle);

  const navigate = useCallback((next: GameScreen) => {
    engineRef.current?.unlockAudio();
    setScreen(next);
    engineRef.current?.setScreen(next);
  }, []);

  const handlePlayNow = useCallback(() => {
    const firstIncomplete =
      ALL_MISSIONS.find((m) => (!m.premiumOnly || save.isPremium) && !save.missionRecords[m.id]?.completed) ??
      ALL_MISSIONS[0];
    setSelectedMissionId(firstIncomplete.id);
    engineRef.current?.previewMission(firstIncomplete.id);
    navigate('briefing');
    frameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [navigate, save.isPremium, save.missionRecords]);

  const handleOpenShop = useCallback(
    (tab: ShopTab = 'vehicles') => {
      setShopInitialTab(tab);
      navigate('shop');
    },
    [navigate]
  );

  const handleSelectMission = useCallback(
    (mission: MissionSpec) => {
      if (mission.premiumOnly && !save.isPremium) {
        handleOpenShop('premium');
        return;
      }
      setSelectedMissionId(mission.id);
      engineRef.current?.previewMission(mission.id);
      navigate('briefing');
    },
    [handleOpenShop, navigate, save.isPremium]
  );

  const handleStartMission = useCallback(() => {
    setResult(null);
    setReviveUsedForAttempt(false);
    engineRef.current?.setCoins(save.coins);
    engineRef.current?.selectVehicle(save.selectedVehicle);
    engineRef.current?.setSkin(save.selectedSkin);
    engineRef.current?.setEngineUpgradeLevel(save.engineUpgradeLevel);
    engineRef.current?.startMission(selectedMissionId);
    setScreen('playing');
  }, [save.coins, save.engineUpgradeLevel, save.selectedSkin, save.selectedVehicle, selectedMissionId]);

  const proceedToMission = useCallback(
    (nextId: number) => {
      const target = getMissionById(nextId);
      if (target.premiumOnly && !save.isPremium) {
        handleOpenShop('premium');
        return;
      }
      setSelectedMissionId(nextId);
      engineRef.current?.previewMission(nextId);
      navigate('briefing');
    },
    [handleOpenShop, navigate, save.isPremium]
  );

  const handleNextMission = useCallback(() => {
    const nextId = Math.min(TOTAL_MISSIONS, selectedMissionId + 1);
    const target = getMissionById(nextId);
    if (target.premiumOnly && !save.isPremium) {
      handleOpenShop('premium');
      return;
    }
    if (
      shouldShowInterstitial(
        save.isPremium,
        adConfig,
        save.completedMissionsSinceAd,
        save.lastInterstitialAt
      )
    ) {
      setPendingNextMissionId(nextId);
      updateSave((prev) => ({
        ...prev,
        completedMissionsSinceAd: 0,
        lastInterstitialAt: Date.now(),
      }));
      navigate('interstitial');
      return;
    }
    proceedToMission(nextId);
  }, [
    adConfig,
    handleOpenShop,
    navigate,
    proceedToMission,
    save.completedMissionsSinceAd,
    save.isPremium,
    save.lastInterstitialAt,
    selectedMissionId,
    updateSave,
  ]);

  const handleContinueFromInterstitial = useCallback(() => {
    const nextId = pendingNextMissionId ?? selectedMissionId;
    setPendingNextMissionId(null);
    proceedToMission(nextId);
  }, [pendingNextMissionId, proceedToMission, selectedMissionId]);

  const handleOpenGarage = useCallback(() => {
    setGaragePreviewId(save.selectedVehicle);
    engineRef.current?.selectVehicle(save.selectedVehicle);
    navigate('garage');
  }, [navigate, save.selectedVehicle]);

  const handleBackFromGarage = useCallback(() => {
    engineRef.current?.selectVehicle(save.selectedVehicle);
    navigate('menu');
  }, [navigate, save.selectedVehicle]);

  const handlePreviewVehicle = useCallback((id: VehicleId) => {
    setGaragePreviewId(id);
    engineRef.current?.selectVehicle(id);
  }, []);

  const handleEquipVehicle = useCallback(
    (id: VehicleId) => {
      updateSave((prev) => {
        if (!prev.unlockedVehicles.includes(id)) return prev;
        return { ...prev, selectedVehicle: id };
      });
      engineRef.current?.selectVehicle(id);
    },
    [updateSave]
  );

  const handleBuyVehicle = useCallback(
    (id: VehicleId) => {
      const spec = getVehicleById(id);
      if (spec.premiumOnly) return;
      updateSave((prev) => {
        if (prev.unlockedVehicles.includes(id) || prev.coins < spec.price) return prev;
        const coins = prev.coins - spec.price;
        engineRef.current?.setCoins(coins);
        engineRef.current?.selectVehicle(id);
        return {
          ...prev,
          coins,
          unlockedVehicles: [...prev.unlockedVehicles, id],
          selectedVehicle: id,
        };
      });
    },
    [updateSave]
  );

  const handleEquipSkin = useCallback(
    (id: SkinId) => {
      updateSave((prev) => {
        if (!prev.unlockedSkins.includes(id)) return prev;
        return { ...prev, selectedSkin: id };
      });
      engineRef.current?.setSkin(id);
    },
    [updateSave]
  );

  const handleBuySkin = useCallback(
    (id: SkinId) => {
      const skin = getSkinById(id);
      if (skin.premiumOnly) return;
      updateSave((prev) => {
        if (prev.unlockedSkins.includes(id) || prev.coins < skin.coinPrice) return prev;
        const coins = prev.coins - skin.coinPrice;
        engineRef.current?.setCoins(coins);
        engineRef.current?.setSkin(id);
        return {
          ...prev,
          coins,
          unlockedSkins: [...prev.unlockedSkins, id],
          selectedSkin: id,
        };
      });
    },
    [updateSave]
  );

  const handleBuyEngineUpgrade = useCallback(() => {
    updateSave((prev) => {
      if (prev.engineUpgradeLevel >= MAX_ENGINE_UPGRADE) return prev;
      const nextStage = prev.engineUpgradeLevel + 1;
      const cost = ENGINE_UPGRADE_COSTS[nextStage];
      if (!cost || prev.coins < cost) return prev;
      const coins = prev.coins - cost;
      engineRef.current?.setCoins(coins);
      engineRef.current?.setEngineUpgradeLevel(nextStage);
      return {
        ...prev,
        coins,
        engineUpgradeLevel: nextStage,
      };
    });
  }, [updateSave]);

  const handleWatchAdCoins = useCallback(async (): Promise<string> => {
    const outcome = await requestAndVerifyRewardedAd('bonus_coins');
    if (outcome.granted && outcome.bonusCoins > 0) {
      updateSave((prev) => {
        const coins = prev.coins + outcome.bonusCoins;
        engineRef.current?.setCoins(coins);
        return { ...prev, coins };
      });
    }
    return outcome.message;
  }, [updateSave]);

  const handleReviveWithAd = useCallback(async (): Promise<string> => {
    if (reviveUsedForAttempt) return 'Revive has already been used on this attempt.';
    const outcome = await requestAndVerifyRewardedAd('revive');
    if (outcome.granted) {
      setReviveUsedForAttempt(true);
      setResult(null);
      engineRef.current?.reviveMission();
      setScreen('playing');
    }
    return outcome.message;
  }, [reviveUsedForAttempt]);

  const handleDoubleRewardWithAd = useCallback(async (): Promise<string> => {
    if (!result || result.doubled || !result.victory) return 'Reward cannot be doubled.';
    const outcome = await requestAndVerifyRewardedAd('double_reward');
    if (outcome.granted) {
      const bonus = result.totalEarned;
      updateSave((prev) => {
        const coins = prev.coins + bonus;
        engineRef.current?.setCoins(coins);
        return { ...prev, coins };
      });
      setResult((prev) => (prev ? { ...prev, totalEarned: prev.totalEarned * 2, doubled: true } : prev));
    }
    return outcome.message;
  }, [result, updateSave]);

  const handleSettingsChange = useCallback(
    (next: GameSettings) => {
      updateSave((prev) => ({ ...prev, settings: next }));
      engineRef.current?.updateSettings(next);
    },
    [updateSave]
  );

  const handleToggleSiren = useCallback(() => {
    engineRef.current?.toggleSiren();
  }, []);

  const handleCycleCamera = useCallback(() => {
    engineRef.current?.cycleCamera();
  }, []);

  const handleTouchChange = useCallback((partial: Partial<InputState>) => {
    engineRef.current?.setTouchInput(partial);
  }, []);

  return (
    <SiteLayout>
      <PageMeta
        title="Play Police Chase 3D – Online 3D Pursuit Game"
        description="Play Police Chase 3D directly in your browser. View PC and Android driving controls, launch pursuits across 500 missions, and unlock patrol vehicles."
        canonicalPath="/play"
      />

      {/* Full-width playable 3D game frame; transform scopes fixed overlays strictly inside the frame */}
      <div
        ref={frameRef}
        style={{ transform: 'translateZ(0)' }}
        className={`relative w-full game-viewport bg-[#080c12] border-b border-white/10 ${
          isFullscreen ? 'h-screen' : 'h-[calc(100vh-56px)] min-h-[520px] max-h-[860px]'
        }`}
      >
        {/* Isolated WebGL canvas host outside React HUD re-renders */}
        <div ref={mountRef} className="w-full h-full" />

        {/* Context Lost fallback */}
        {contextLost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080c12]/95 p-6 text-center">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Graphics Context Interrupted</h2>
              <p className="text-sm text-slate-300 mt-2">
                Please wait a moment while WebGL restores rendering, or refresh the page.
              </p>
            </div>
          </div>
        )}

        {/* Loading screen */}
        {screen === 'loading' && (
          <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#080c12] gap-4">
            <div className="font-display text-4xl font-bold tracking-tight text-white">
              Police Chase 3D
            </div>
            <div className="w-48 h-1 bg-white/15 rounded-full overflow-hidden">
              <div className="h-full w-2/3 bg-blue-500 rounded-full" />
            </div>
            <div className="text-xs text-slate-400">Building city streets and patrol fleet...</div>
          </div>
        )}

        {/* Verified Checkout Return Banner */}
        {purchaseNotice && (
          <div
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center gap-3 shadow-xl ${
              purchaseNotice.tone === 'ok'
                ? 'bg-emerald-950/95 border-emerald-400/50 text-emerald-100'
                : 'bg-amber-950/95 border-amber-400/50 text-amber-100'
            }`}
          >
            <span>{purchaseNotice.text}</span>
            <button
              type="button"
              onClick={() => setPurchaseNotice(null)}
              className="underline opacity-80 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {screen === 'menu' && (
          <MainMenuOverlay
            coins={save.coins}
            selectedVehicleName={currentVehicle.name}
            isPremium={save.isPremium}
            adConfig={adConfig}
            onPlay={handlePlayNow}
            onOpenMissions={() => navigate('missions')}
            onOpenGarage={handleOpenGarage}
            onOpenShop={() => handleOpenShop('vehicles')}
            onOpenPremium={() => handleOpenShop('premium')}
            onOpenSettings={() => navigate('settings')}
            onWatchAdCoins={handleWatchAdCoins}
          />
        )}

        {screen === 'missions' && (
          <MissionSelectOverlay
            coins={save.coins}
            records={save.missionRecords}
            isPremium={save.isPremium}
            onSelectMission={handleSelectMission}
            onHoverMission={(id) => engineRef.current?.previewMission(id)}
            onUpgradePremium={() => handleOpenShop('premium')}
            onBack={() => navigate('menu')}
          />
        )}

        {screen === 'briefing' && (
          <MissionBriefingOverlay
            mission={currentMission}
            vehicleName={currentVehicle.name}
            onStart={handleStartMission}
            onBack={() => navigate('missions')}
          />
        )}

        {screen === 'garage' && (
          <GarageOverlay
            coins={save.coins}
            unlocked={save.unlockedVehicles}
            equippedId={save.selectedVehicle}
            previewId={garagePreviewId}
            unlockedSkins={save.unlockedSkins}
            selectedSkin={save.selectedSkin}
            engineUpgradeLevel={save.engineUpgradeLevel}
            isPremium={save.isPremium}
            adConfig={adConfig}
            onPreview={handlePreviewVehicle}
            onEquip={handleEquipVehicle}
            onBuy={handleBuyVehicle}
            onSelectSkin={handleEquipSkin}
            onOpenShop={handleOpenShop}
            onOpenPremium={() => handleOpenShop('premium')}
            onBack={handleBackFromGarage}
          />
        )}

        {screen === 'shop' && (
          <ShopOverlay
            initialTab={shopInitialTab}
            coins={save.coins}
            unlockedVehicles={save.unlockedVehicles}
            selectedVehicle={save.selectedVehicle}
            unlockedSkins={save.unlockedSkins}
            selectedSkin={save.selectedSkin}
            engineUpgradeLevel={save.engineUpgradeLevel}
            isPremium={save.isPremium}
            config={adConfig}
            onBuyVehicleCoins={handleBuyVehicle}
            onEquipVehicle={handleEquipVehicle}
            onBuySkinCoins={handleBuySkin}
            onEquipSkin={handleEquipSkin}
            onBuyEngineUpgrade={handleBuyEngineUpgrade}
            onWatchAdCoins={handleWatchAdCoins}
            onBack={() => navigate('menu')}
          />
        )}

        {screen === 'admin' && <AdminDashboard onBack={() => navigate('settings')} />}

        {screen === 'interstitial' && (
          <InterstitialAdModal
            config={adConfig}
            onContinue={handleContinueFromInterstitial}
            onOpenPremium={() => handleOpenShop('premium')}
          />
        )}

        {screen === 'settings' && (
          <SettingsOverlay
            settings={save.settings}
            onChange={handleSettingsChange}
            onOpenAdmin={() => navigate('admin')}
            onBack={() => navigate('menu')}
          />
        )}

        {screen === 'playing' && (
          <GameHud
            hud={hud}
            mission={currentMission}
            showTouchControls={showTouchControls}
            onToggleSiren={handleToggleSiren}
            onCycleCamera={handleCycleCamera}
            onPause={() => navigate('paused')}
            onTouchChange={handleTouchChange}
          />
        )}

        {screen === 'paused' && (
          <PauseOverlay
            missionTitle={currentMission.title}
            onResume={() => navigate('playing')}
            onRestart={handleStartMission}
            onGarage={handleOpenGarage}
            onMenu={() => navigate('menu')}
          />
        )}

        {(screen === 'complete' || screen === 'gameover') && result && (
          <ResultOverlay
            result={result}
            hasNextMission={result.missionId < TOTAL_MISSIONS}
            canRevive={!reviveUsedForAttempt}
            canDouble={!result.doubled}
            onReviveWithAd={handleReviveWithAd}
            onDoubleRewardWithAd={handleDoubleRewardWithAd}
            onNextMission={handleNextMission}
            onRetry={handleStartMission}
            onGarage={handleOpenGarage}
            onMenu={() => navigate('menu')}
          />
        )}
      </div>

      {/* Slim Action Strip beneath Game Frame */}
      <div className="bg-[#0a0f18] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-slate-300 flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-400 shrink-0" />
            <span>
              Police Chase 3D · Case #{currentMission.id}: {currentMission.title}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#121c2e] hover:bg-[#1a2840] border border-white/12 text-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
            </button>
            <button
              type="button"
              onClick={handlePlayNow}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-display text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Now</span>
            </button>
          </div>
        </div>
      </div>

      {/* Game Instructions & Controls Section */}
      <section
        id="controls"
        className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col gap-10"
      >
        <div className="max-w-2xl">
          <div className="text-xs font-medium text-blue-400 mb-2">How to Play</div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Game Instructions &amp; Controls
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-2 leading-relaxed">
            Stay close to the fleeing suspect vehicle to fill the pursuit bar or land clean ramming hits before the countdown expires. Keep an eye on your armor bar and react quickly when mid-pursuit twists trigger.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Desktop Keyboard Controls */}
          <div className="rounded-xl border border-white/10 bg-[#0c121e] p-6">
            <div className="flex items-center gap-2 text-blue-400 mb-4">
              <Keyboard className="w-5 h-5" />
              <h2 className="font-display text-xl font-bold text-white">PC &amp; Keyboard Controls</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs text-slate-400">
                    <th className="py-2 pr-4 font-medium">Key</th>
                    <th className="py-2 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {PC_CONTROLS.map((row) => (
                    <tr key={row.keys} className="border-b border-white/6 last:border-b-0">
                      <td className="py-2.5 pr-4 font-mono-num text-xs text-white whitespace-nowrap">
                        {row.keys}
                      </td>
                      <td className="py-2.5 text-slate-300">{row.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Touch Controls & Tips */}
          <div className="rounded-xl border border-white/10 bg-[#0c121e] p-6 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-red-400 mb-4">
                <Smartphone className="w-5 h-5" />
                <h2 className="font-display text-xl font-bold text-white">
                  Android &amp; Tablet Touch Controls
                </h2>
              </div>
              <ul className="space-y-3 text-sm text-slate-300 leading-relaxed">
                <li>
                  <strong className="text-white font-semibold">Left / Right Buttons:</strong> Bottom-left steering controls tuned for quick lane changes in city traffic.
                </li>
                <li>
                  <strong className="text-white font-semibold">Gas, Brake &amp; Handbrake:</strong> Bottom-right pedals let you modulate speed, reverse, and drift around sharp intersections.
                </li>
                <li>
                  <strong className="text-white font-semibold">Siren, Camera &amp; Pause:</strong> Accessible along the top edge of the HUD without obstructing your view of the road.
                </li>
              </ul>
            </div>

            <div className="pt-4 border-t border-white/10 text-xs text-slate-400 leading-relaxed">
              Tip: You can force on-screen touch controls on or off anytime inside the in-game Settings menu, and adjust graphics quality if playing on an older mobile device.
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
