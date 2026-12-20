import { useEffect, useRef } from 'react';
import { ArrowRight, Crown } from 'lucide-react';
import { MonetizationConfig, recordInterstitialImpression } from '../services/monetization';

interface InterstitialAdModalProps {
  config: MonetizationConfig;
  onContinue: () => void;
  onOpenPremium: () => void;
}

/**
 * Between-mission interstitial screen.
 * Only shown after completed missions when cooldown & frequency caps are met,
 * never during active driving, and never displaying fake advertisements.
 */
export function InterstitialAdModal({
  config,
  onContinue,
  onOpenPremium,
}: InterstitialAdModalProps) {
  const recordedRef = useRef(false);

  useEffect(() => {
    if (!config.interstitialReady || recordedRef.current) return;
    recordedRef.current = true;
    void recordInterstitialImpression('mission_complete');
  }, [config.interstitialReady]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-5 bg-[#070b12]/90">
      <div className="w-full max-w-lg rounded-2xl bg-[#0b111d] border border-white/15 p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="uppercase tracking-wider">Intermission</span>
          <span className="font-mono-num">{config.adNetworkName || 'Ad Network'}</span>
        </div>

        <div className="min-h-[180px] rounded-xl border border-white/10 bg-[#080d16] p-6 flex flex-col items-center justify-center text-center gap-2">
          <div className="text-xs uppercase tracking-wider text-slate-400">
            Interstitial Ad Placement
          </div>
          <div className="font-display text-lg font-semibold text-white">
            Connected Publisher Container
          </div>
          <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
            Real interstitial creative mounts here when your ad network SDK tag renders for this mission break.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={onContinue}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-display font-semibold text-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Continue Playing</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenPremium}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Crown className="w-4 h-4" />
            <span>Remove Ads</span>
          </button>
        </div>
      </div>
    </div>
  );
}
