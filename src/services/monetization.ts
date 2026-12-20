import { RealMoneyProduct } from '../../shared/catalog';

export interface MonetizationConfig {
  adsEnabled: boolean;
  adNetworkName: string | null;
  rewardedReady: boolean;
  interstitialReady: boolean;
  bannerReady: boolean;
  publisherId: string | null;
  bannerUnitId: string | null;
  paymentsEnabled: boolean;
  interstitialCooldownSec: number;
  interstitialMinMissions: number;
  rewardedBonusCoins: number;
}

export interface RewardedAdOutcome {
  granted: boolean;
  bonusCoins: number;
  message: string;
}

export interface CheckoutOutcome {
  redirected: boolean;
  message: string;
}

export interface VerifyPaymentOutcome {
  verified: boolean;
  alreadyClaimed?: boolean;
  product?: RealMoneyProduct;
  message: string;
}

export const DEFAULT_CONFIG: MonetizationConfig = {
  adsEnabled: false,
  adNetworkName: null,
  rewardedReady: false,
  interstitialReady: false,
  bannerReady: false,
  publisherId: null,
  bannerUnitId: null,
  paymentsEnabled: false,
  interstitialCooldownSec: 180,
  interstitialMinMissions: 2,
  rewardedBonusCoins: 150,
};

export async function fetchMonetizationConfig(): Promise<MonetizationConfig> {
  try {
    const res = await fetch('/api/monetization/config');
    if (!res.ok) return DEFAULT_CONFIG;
    return (await res.json()) as MonetizationConfig;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export async function recordVisit(playerId: string): Promise<void> {
  try {
    await fetch('/api/analytics/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId }),
    });
  } catch {
    // Non-blocking telemetry
  }
}

/**
 * Rewarded ad adapter.
 * Strictly refuses to fake ad views or grant unearned rewards when publisher
 * credentials or server-side verification are not configured.
 */
export async function requestAndVerifyRewardedAd(
  placement: 'bonus_coins' | 'revive' | 'double_reward'
): Promise<RewardedAdOutcome> {
  try {
    const reqRes = await fetch('/api/ads/rewarded/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ placement }),
    });
    const reqData = (await reqRes.json()) as {
      enabled?: boolean;
      nonce?: string;
      message?: string;
    };

    if (!reqRes.ok || !reqData.enabled || !reqData.nonce) {
      return {
        granted: false,
        bonusCoins: 0,
        message:
          reqData.message ||
          'Rewarded ads are currently disabled until publisher credentials are connected on the server.',
      };
    }

    // Real ad SDK hook point:
    // When connecting Google AdMob / AdSense H5 Games Ads / IMA SDK, invoke the SDK here
    // with `reqData.nonce` as customData and pass the network-signed SSV callback signature
    // to `/api/ads/rewarded/verify`. Never return granted: true without server verification.
    return {
      granted: false,
      bonusCoins: 0,
      message: 'Ad network SDK callback is not yet connected. Complete publisher SDK integration to verify ad views.',
    };
  } catch {
    return {
      granted: false,
      bonusCoins: 0,
      message: 'Advertising service is temporarily unavailable. You can keep playing without ads.',
    };
  }
}

export async function recordInterstitialImpression(
  placement: 'mission_complete' | 'menu_banner' | 'garage_banner'
): Promise<void> {
  try {
    await fetch('/api/ads/interstitial/impression', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ placement }),
    });
  } catch {
    // Non-blocking
  }
}

export function shouldShowInterstitial(
  isPremium: boolean,
  config: MonetizationConfig,
  completedSinceLastAd: number,
  lastInterstitialAt: number
): boolean {
  if (isPremium) return false;
  if (!config.interstitialReady) return false;
  if (completedSinceLastAd < config.interstitialMinMissions) return false;
  const elapsedSec = (Date.now() - lastInterstitialAt) / 1000;
  return elapsedSec >= config.interstitialCooldownSec;
}

export async function startVerifiedCheckout(sku: string): Promise<CheckoutOutcome> {
  try {
    const res = await fetch('/api/payments/create-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku }),
    });
    const data = (await res.json()) as { configured?: boolean; url?: string; message?: string };
    if (!res.ok || !data.url) {
      return {
        redirected: false,
        message:
          data.message ||
          'Real payments are disabled until Stripe credentials are configured on the server.',
      };
    }

    // Validate Stripe-hosted checkout URL strictly before redirecting
    try {
      const parsed = new URL(data.url);
      if (parsed.protocol === 'https:' && parsed.hostname.endsWith('stripe.com')) {
        window.location.assign(parsed.toString());
        return { redirected: true, message: 'Redirecting to secure checkout...' };
      }
    } catch {
      // Invalid URL blocked
    }
    return { redirected: false, message: 'Checkout URL validation failed.' };
  } catch {
    return {
      redirected: false,
      message: 'Payment service is currently unreachable. Please try again later.',
    };
  }
}

export async function verifyCompletedCheckout(sessionId: string): Promise<VerifyPaymentOutcome> {
  try {
    const res = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    });
    const data = (await res.json()) as {
      verified?: boolean;
      alreadyClaimed?: boolean;
      product?: RealMoneyProduct;
      message?: string;
    };
    if (!res.ok || !data.verified || !data.product) {
      return {
        verified: false,
        alreadyClaimed: data.alreadyClaimed,
        message: data.message || 'Purchase could not be confirmed.',
      };
    }
    return {
      verified: true,
      product: data.product,
      message: `Verified purchase: ${data.product.name}`,
    };
  } catch {
    return {
      verified: false,
      message: 'Could not reach server to confirm purchase.',
    };
  }
}
