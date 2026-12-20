import { useState } from 'react';
import {
  ArrowLeft,
  Car,
  Check,
  Coins,
  Crown,
  Gauge,
  Lock,
  Package,
  Paintbrush,
  PlayCircle,
  ShieldCheck,
} from 'lucide-react';
import {
  ENGINE_UPGRADE_COSTS,
  formatUsd,
  MAX_ENGINE_UPGRADE,
  REAL_MONEY_PRODUCTS,
  REWARDED_AD_BONUS_COINS,
  SkinId,
  VEHICLE_SKINS,
} from '../../shared/catalog';
import { getVehicleById, VEHICLES } from '../game/data';
import { VehicleId } from '../game/types';
import { MonetizationConfig, startVerifiedCheckout } from '../services/monetization';

type ShopTab = 'vehicles' | 'skins' | 'upgrades' | 'packages' | 'premium';

interface ShopOverlayProps {
  initialTab?: ShopTab;
  coins: number;
  unlockedVehicles: VehicleId[];
  selectedVehicle: VehicleId;
  unlockedSkins: SkinId[];
  selectedSkin: SkinId;
  engineUpgradeLevel: number;
  isPremium: boolean;
  config: MonetizationConfig;
  onBuyVehicleCoins: (id: VehicleId) => void;
  onEquipVehicle: (id: VehicleId) => void;
  onBuySkinCoins: (id: SkinId) => void;
  onEquipSkin: (id: SkinId) => void;
  onBuyEngineUpgrade: () => void;
  onWatchAdCoins: () => Promise<string>;
  onBack: () => void;
}

export function ShopOverlay({
  initialTab = 'vehicles',
  coins,
  unlockedVehicles,
  selectedVehicle,
  unlockedSkins,
  selectedSkin,
  engineUpgradeLevel,
  isPremium,
  config,
  onBuyVehicleCoins,
  onEquipVehicle,
  onBuySkinCoins,
  onEquipSkin,
  onBuyEngineUpgrade,
  onWatchAdCoins,
  onBack,
}: ShopOverlayProps) {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [statusMessage, setStatusMessage] = useState<{ text: string; tone: 'info' | 'warn' } | null>(null);
  const [busySku, setBusySku] = useState<string | null>(null);
  const [busyAd, setBusyAd] = useState(false);

  const handleRealPurchase = async (sku: string) => {
    setBusySku(sku);
    setStatusMessage(null);
    const outcome = await startVerifiedCheckout(sku);
    setBusySku(null);
    if (!outcome.redirected) {
      setStatusMessage({ text: outcome.message, tone: 'warn' });
    }
  };

  const handleRewardedCoins = async () => {
    setBusyAd(true);
    setStatusMessage(null);
    const msg = await onWatchAdCoins();
    setBusyAd(false);
    setStatusMessage({ text: msg, tone: config.rewardedReady ? 'info' : 'warn' });
  };

  const nextUpgradeCost =
    engineUpgradeLevel < MAX_ENGINE_UPGRADE ? ENGINE_UPGRADE_COSTS[engineUpgradeLevel + 1] : null;
  const activeVehicle = getVehicleById(selectedVehicle);
  const premiumProduct = REAL_MONEY_PRODUCTS.find((p) => p.sku === 'premium_edition')!;
  const packProducts = REAL_MONEY_PRODUCTS.filter((p) => p.category !== 'premium');

  const tabs: Array<{ id: ShopTab; label: string; icon: typeof Car }> = [
    { id: 'vehicles', label: 'Vehicles', icon: Car },
    { id: 'skins', label: 'Paint & Skins', icon: Paintbrush },
    { id: 'upgrades', label: 'Upgrades', icon: Gauge },
    { id: 'packages', label: 'Packs & Coins', icon: Package },
    { id: 'premium', label: 'Premium', icon: Crown },
  ];

  return (
    <div className="fixed inset-0 z-20 flex flex-col p-4 sm:p-6 bg-[#070b12]/90 overflow-y-auto">
      <div className="max-w-5xl w-full mx-auto flex flex-col gap-4 pb-8">
        {/* Header */}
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
                Patrol Shop
              </h2>
              <div className="text-xs text-slate-400">
                Vehicles, liveries, performance tunes &amp; verified bundles
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={busyAd}
              onClick={handleRewardedCoins}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#101c30] hover:bg-[#182946] border border-blue-500/35 text-blue-200 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <PlayCircle className="w-3.5 h-3.5 text-blue-400" />
              <span>{busyAd ? 'Checking...' : `Ad: +${REWARDED_AD_BONUS_COINS} Coins`}</span>
            </button>
            <div className="flex items-center gap-2 bg-[#0e1524] px-3.5 py-2 rounded-lg border border-white/12 text-amber-300 font-mono-num text-sm font-bold">
              <Coins className="w-4 h-4" />
              <span>{coins}</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setStatusMessage(null);
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? item.id === 'premium'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-[#0e1524] border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Honest Inline Status Banner */}
        {statusMessage && (
          <div
            className={`px-4 py-3 rounded-lg border text-xs leading-relaxed ${
              statusMessage.tone === 'warn'
                ? 'bg-amber-950/45 border-amber-400/35 text-amber-100'
                : 'bg-blue-950/45 border-blue-400/35 text-blue-100'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* TAB: VEHICLES */}
        {tab === 'vehicles' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {VEHICLES.map((v) => {
              const owned = unlockedVehicles.includes(v.id);
              const equipped = selectedVehicle === v.id;
              const lockedPremium = Boolean(v.premiumOnly && !owned && !isPremium);
              const canAfford = coins >= v.price;

              return (
                <div
                  key={v.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${
                    v.premiumOnly
                      ? 'bg-[#14111c] border-amber-500/35'
                      : 'bg-[#0d1421] border-white/12'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={v.premiumOnly ? 'text-amber-300' : 'text-slate-400'}>
                        {v.classLabel}
                      </span>
                      {owned && (
                        <span className="text-emerald-400 flex items-center gap-1 font-medium">
                          <Check className="w-3 h-3" /> {equipped ? 'Equipped' : 'Owned'}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mt-1">{v.name}</h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{v.description}</p>

                    <div className="grid grid-cols-2 gap-x-3 gap-y-2 mt-3 text-[11px] text-slate-300">
                      <div className="flex justify-between">
                        <span>Speed</span>
                        <span className="font-mono-num text-white">{v.stats.speed}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Accel</span>
                        <span className="font-mono-num text-white">{v.stats.accel}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Handling</span>
                        <span className="font-mono-num text-white">{v.stats.handling}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Armor</span>
                        <span className="font-mono-num text-white">{v.stats.armor}</span>
                      </div>
                    </div>
                  </div>

                  {equipped ? (
                    <div className="w-full py-2.5 text-center rounded-lg bg-emerald-600/20 border border-emerald-500/35 text-emerald-300 text-xs font-semibold">
                      Equipped
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipVehicle(v.id)}
                      className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-display font-semibold cursor-pointer"
                    >
                      Equip Unit
                    </button>
                  ) : lockedPremium ? (
                    <button
                      type="button"
                      onClick={() => setTab('premium')}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-semibold cursor-pointer"
                    >
                      <Crown className="w-3.5 h-3.5" />
                      <span>Included in Premium</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyVehicleCoins(v.id)}
                      className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-display font-semibold ${
                        canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>{canAfford ? `Buy · ${v.price} Coins` : `Need ${v.price} Coins`}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB: PAINT & SKINS */}
        {tab === 'skins' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {VEHICLE_SKINS.map((skin) => {
              const owned = unlockedSkins.includes(skin.id);
              const equipped = selectedSkin === skin.id;
              const lockedPremium = Boolean(skin.premiumOnly && !owned && !isPremium);
              const canAfford = coins >= skin.coinPrice;

              return (
                <div
                  key={skin.id}
                  className="rounded-xl border border-white/12 bg-[#0d1421] p-4 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg border border-white/25 shrink-0"
                        style={{ backgroundColor: skin.swatchHex }}
                      />
                      <div>
                        <h3 className="font-display text-base font-bold text-white leading-tight">
                          {skin.name}
                        </h3>
                        <div className="text-[11px] text-slate-400">
                          {skin.premiumOnly ? 'Premium Exclusive' : skin.coinPrice === 0 ? 'Standard Finish' : 'Custom Livery'}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 mt-3 leading-relaxed">{skin.description}</p>
                  </div>

                  {equipped ? (
                    <div className="w-full py-2.5 text-center rounded-lg bg-emerald-600/20 border border-emerald-500/35 text-emerald-300 text-xs font-semibold">
                      Applied
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipSkin(skin.id)}
                      className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-display font-semibold cursor-pointer"
                    >
                      Apply Livery
                    </button>
                  ) : lockedPremium ? (
                    <button
                      type="button"
                      onClick={() => setTab('premium')}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-semibold cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Premium Exclusive</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuySkinCoins(skin.id)}
                      className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-display font-semibold ${
                        canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>{canAfford ? `Unlock · ${skin.coinPrice}` : `Need ${skin.coinPrice} Coins`}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB: ENGINE UPGRADES */}
        {tab === 'upgrades' && (
          <div className="rounded-xl border border-white/12 bg-[#0d1421] p-6 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-400">Fleet-Wide Drivetrain Tune</div>
                <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                  Engine Stage {engineUpgradeLevel} / {MAX_ENGINE_UPGRADE}
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Active on {activeVehicle.name} and every unlocked patrol vehicle. Each stage adds +5% top speed, +6% acceleration, and +3% steering response.
                </p>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Active Bonus</div>
                <div className="font-mono-num text-lg font-bold text-blue-300">
                  +{engineUpgradeLevel * 5}% SPD · +{engineUpgradeLevel * 6}% ACC
                </div>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((stage) => {
                const done = engineUpgradeLevel >= stage;
                const isNext = engineUpgradeLevel + 1 === stage;
                return (
                  <div
                    key={stage}
                    className={`rounded-lg border p-3 text-center ${
                      done
                        ? 'bg-emerald-600/20 border-emerald-500/45 text-emerald-300'
                        : isNext
                        ? 'bg-blue-600/15 border-blue-500/50 text-white'
                        : 'bg-[#080d16] border-white/10 text-slate-500'
                    }`}
                  >
                    <div className="text-[11px] font-medium">Stage {stage}</div>
                    <div className="font-mono-num text-xs font-bold mt-1">
                      {done ? 'Installed' : `${ENGINE_UPGRADE_COSTS[stage]}c`}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end">
              {nextUpgradeCost === null ? (
                <div className="px-5 py-2.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-sm font-semibold">
                  Max Stage Reached
                </div>
              ) : (
                <button
                  type="button"
                  disabled={coins < nextUpgradeCost}
                  onClick={onBuyEngineUpgrade}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-display text-sm font-semibold ${
                    coins >= nextUpgradeCost
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Coins className="w-4 h-4" />
                  <span>
                    {coins >= nextUpgradeCost
                      ? `Upgrade to Stage ${engineUpgradeLevel + 1} · ${nextUpgradeCost}`
                      : `Need ${nextUpgradeCost} Coins`}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB: SPECIAL PACKS & COIN BUNDLES (SERVER-VERIFIED PAYMENTS) */}
        {tab === 'packages' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-[#0d1421] border border-white/10 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                All real-money purchases are processed through server-verified checkout. Items are only granted after confirmed payment.
                {!config.paymentsEnabled && ' Real payments are currently disabled until server payment credentials are configured.'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {packProducts.map((product) => (
                <div
                  key={product.sku}
                  className="rounded-xl border border-white/12 bg-[#0d1421] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">
                      {product.category === 'bundle' ? 'Special Vehicle Package' : 'Coin Bundle'}
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mt-1">
                      {product.name}
                    </h3>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                    <span className="font-mono-num text-lg font-bold text-amber-300">
                      {formatUsd(product.priceCents)}
                    </span>
                    <button
                      type="button"
                      disabled={busySku === product.sku}
                      onClick={() => handleRealPurchase(product.sku)}
                      className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-display font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {busySku === product.sku ? 'Starting...' : config.paymentsEnabled ? 'Checkout' : 'Unavailable'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: PREMIUM EDITION */}
        {tab === 'premium' && (
          <div className="rounded-2xl border border-amber-400/35 bg-[#12101a] p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
                  <Crown className="w-4 h-4" />
                  <span>One-Time Upgrade</span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                  {premiumProduct.name}
                </h3>
                <p className="text-sm text-slate-300 mt-2 max-w-xl leading-relaxed">
                  {premiumProduct.description}
                </p>
              </div>
              {isPremium ? (
                <div className="px-4 py-2 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-sm font-semibold">
                  Active
                </div>
              ) : (
                <div className="font-mono-num text-2xl font-bold text-amber-300">
                  {formatUsd(premiumProduct.priceCents)}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-200">
              <div className="p-3.5 rounded-lg bg-[#0b111d] border border-white/10">
                Permanently removes banner and interstitial ads across the game
              </div>
              <div className="p-3.5 rounded-lg bg-[#0b111d] border border-white/10">
                Unlocks Stealth Phantom GT &amp; Command Tactical SUV
              </div>
              <div className="p-3.5 rounded-lg bg-[#0b111d] border border-white/10">
                Unlocks Chapter 11: 50 Black Ops bonus missions (#501–#550)
              </div>
              <div className="p-3.5 rounded-lg bg-[#0b111d] border border-white/10">
                Includes Syndicate Gold livery &amp; 2,500 Patrol Coins
              </div>
            </div>

            {!isPremium && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                <span className="text-xs text-slate-400">
                  {config.paymentsEnabled
                    ? 'Verified via server-side payment confirmation.'
                    : 'Checkout is disabled until Stripe credentials are supplied on the server.'}
                </span>
                <button
                  type="button"
                  disabled={busySku === premiumProduct.sku}
                  onClick={() => handleRealPurchase(premiumProduct.sku)}
                  className="px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {busySku === premiumProduct.sku
                    ? 'Connecting...'
                    : config.paymentsEnabled
                    ? `Upgrade · ${formatUsd(premiumProduct.priceCents)}`
                    : 'Payments Not Configured'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
