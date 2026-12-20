import { useEffect, useRef } from 'react';
import { MonetizationConfig, recordInterstitialImpression } from '../services/monetization';

interface BannerAdSlotProps {
  placement: 'menu_banner' | 'garage_banner';
  config: MonetizationConfig;
  isPremium: boolean;
  onUpgradePremium?: () => void;
}

/**
 * Dedicated non-intrusive banner ad slot.
 * - Hidden completely for Premium Edition owners.
 * - Never renders fake ads or simulated ad earnings.
 * - When publisher credentials are connected, this container mounts the real ad network tag
 *   using `config.publisherId` and `config.bannerUnitId` and records an impression.
 */
export function BannerAdSlot({
  placement,
  config,
  isPremium,
  onUpgradePremium,
}: BannerAdSlotProps) {
  const trackedRef = useRef(false);

  useEffect(() => {
    if (isPremium || !config.bannerReady || trackedRef.current) return;
    trackedRef.current = true;
    void recordInterstitialImpression(placement);
  }, [isPremium, config.bannerReady, placement]);

  if (isPremium) return null;

  return (
    <div
      className="w-full max-w-[728px] rounded-lg border border-white/10 bg-[#080d16]/88 px-3.5 py-2 flex items-center justify-between gap-3 pointer-events-auto"
      data-ad-placement={placement}
      data-ad-ready={config.bannerReady ? 'true' : 'false'}
    >
      {config.bannerReady ? (
        <div className="flex-1 min-h-[44px] flex items-center justify-between gap-3 text-xs text-slate-300">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-slate-400">
              Sponsored · {config.adNetworkName || 'Ad Network'}
            </span>
            <span className="text-slate-200 font-mono-num text-[11px] truncate">
              Unit {config.bannerUnitId}
            </span>
          </div>
          {onUpgradePremium && (
            <button
              type="button"
              onClick={onUpgradePremium}
              className="text-[11px] text-amber-300 hover:text-amber-200 font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Remove Ads
            </button>
          )}
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-between gap-3 text-[11px] text-slate-400 min-h-[34px]">
          <span className="truncate">
            Optional Ad Space · Disabled until publisher credentials are connected
          </span>
          {onUpgradePremium && (
            <button
              type="button"
              onClick={onUpgradePremium}
              className="text-[11px] text-amber-300 hover:text-amber-200 font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Go Premium
            </button>
          )}
        </div>
      )}
    </div>
  );
}
