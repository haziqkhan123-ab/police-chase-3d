import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, RefreshCw, ShieldAlert, XCircle } from 'lucide-react';
import { formatUsd } from '../../shared/catalog';

interface AdminStatus {
  configured: boolean;
  mode: 'env_token' | 'password' | 'unclaimed';
}

interface AdminMetrics {
  totalVisits: number;
  dailyActivePlayers: number;
  adImpressions: number;
  rewardedAdCompletions: number;
  totalPurchases: number;
  totalRevenueCents: number;
  monthlyReports: Array<{ month: string; purchases: number; revenueCents: number }>;
  recentDays: Array<{ date: string; players: number }>;
  recentPurchases: Array<{
    id: string;
    sku: string;
    productName: string;
    amountCents: number;
    currency: string;
    createdAt: string;
  }>;
  integrations: {
    adsConfigured: boolean;
    rewardedVerificationReady: boolean;
    paymentsConfigured: boolean;
    webhookSecretConfigured: boolean;
    envAdminTokenSet: boolean;
  };
}

interface AdminDashboardProps {
  onBack: () => void;
}

/**
 * Admin Monetization Dashboard.
 * Admin Bearer token is kept strictly in React state memory (never localStorage/sessionStorage).
 * All figures come straight from real server-persisted records (0 when no activity yet).
 */
export function AdminDashboard({ onBack }: AdminDashboardProps) {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [loading, setLoading] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status');
      if (res.ok) {
        setStatus((await res.json()) as AdminStatus);
      } else {
        setAuthError('Could not reach admin API.');
      }
    } catch {
      setAuthError('Server is unreachable.');
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const fetchMetrics = useCallback(async (authToken: string) => {
    setLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/admin/metrics', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setMetrics(null);
        setAuthError('Session expired or invalid credentials.');
        return;
      }
      if (!res.ok) {
        setAuthError('Unable to load monetization metrics.');
        return;
      }
      setMetrics((await res.json()) as AdminMetrics);
    } catch {
      setAuthError('Network error while loading metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.length < 8) {
      setAuthError('Choose a password with at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not configure admin password.');
        return;
      }
      setPassword('');
      setConfirmPassword('');
      setToken(data.token);
      setStatus({ configured: true, mode: 'password' });
      await fetchMetrics(data.token);
    } catch {
      setAuthError('Server unreachable.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Sign-in failed.');
        return;
      }
      setPassword('');
      setToken(data.token);
      await fetchMetrics(data.token);
    } catch {
      setAuthError('Server unreachable.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    setToken(null);
    setMetrics(null);
    setPassword('');
    setAuthError('');
  };

  const integrationRows = metrics
    ? [
        { label: 'Ad Network Credentials', ready: metrics.integrations.adsConfigured },
        { label: 'Rewarded SSV Verification Secret', ready: metrics.integrations.rewardedVerificationReady },
        { label: 'Payment Provider Key', ready: metrics.integrations.paymentsConfigured },
        { label: 'Payment Webhook Secret', ready: metrics.integrations.webhookSecretConfigured },
      ]
    : [];

  return (
    <div className="fixed inset-0 z-20 flex flex-col p-4 sm:p-6 bg-[#070b12]/94 overflow-y-auto">
      <div className="max-w-5xl w-full mx-auto flex flex-col gap-5 pb-10">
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
                Admin Monetization Dashboard
              </h2>
              <div className="text-xs text-slate-400">
                Real server-recorded analytics &amp; verified payment ledger
              </div>
            </div>
          </div>

          {token && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => void fetchMetrics(token)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0e1524] hover:bg-[#172236] border border-white/12 text-slate-200 text-xs font-medium cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3.5 py-2 rounded-lg bg-red-950/50 hover:bg-red-900/50 border border-red-400/30 text-red-200 text-xs font-medium cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>

        {/* Auth Gate */}
        {!token ? (
          <div className="max-w-md w-full mx-auto mt-6 rounded-2xl border border-white/12 bg-[#0d1421] p-6 sm:p-8 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-blue-300">
              <Lock className="w-4 h-4" />
              <span className="text-xs uppercase tracking-wider font-medium">
                {status?.mode === 'unclaimed' ? 'First-Time Admin Setup' : 'Protected Console'}
              </span>
            </div>

            {status?.mode === 'unclaimed' ? (
              <form onSubmit={handleClaim} className="flex flex-col gap-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Set an administrator password (minimum 8 characters) to lock and protect this dashboard. This setup closes permanently once saved.
                </p>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="New admin password"
                  className="px-3.5 py-2.5 rounded-lg bg-[#080d16] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  className="px-3.5 py-2.5 rounded-lg bg-[#080d16] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
                {authError && <div className="text-xs text-red-300">{authError}</div>}
                <button
                  type="submit"
                  disabled={loading}
                  className="py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-display text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Saving...' : 'Claim Admin Access'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="flex flex-col gap-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Enter your {status?.mode === 'env_token' ? 'configured admin access token' : 'admin password'} to view live revenue and ad metrics.
                </p>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={status?.mode === 'env_token' ? 'Admin access token' : 'Admin password'}
                  className="px-3.5 py-2.5 rounded-lg bg-[#080d16] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
                {authError && <div className="text-xs text-red-300">{authError}</div>}
                <button
                  type="submit"
                  disabled={loading}
                  className="py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-display text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Verifying...' : 'Sign In'}
                </button>
              </form>
            )}
          </div>
        ) : metrics ? (
          <>
            {/* KPI Row */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div className="rounded-xl border border-white/12 bg-[#0d1421] p-4">
                <div className="text-xs text-slate-400">Total Game Visits</div>
                <div className="font-mono-num text-2xl font-bold text-white mt-1">
                  {metrics.totalVisits.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-white/12 bg-[#0d1421] p-4">
                <div className="text-xs text-slate-400">Daily Active Players</div>
                <div className="font-mono-num text-2xl font-bold text-white mt-1">
                  {metrics.dailyActivePlayers.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-white/12 bg-[#0d1421] p-4">
                <div className="text-xs text-slate-400">Verified Ad Impressions</div>
                <div className="font-mono-num text-2xl font-bold text-white mt-1">
                  {metrics.adImpressions.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-white/12 bg-[#0d1421] p-4">
                <div className="text-xs text-slate-400">Rewarded Ad Completions</div>
                <div className="font-mono-num text-2xl font-bold text-white mt-1">
                  {metrics.rewardedAdCompletions.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-white/12 bg-[#0d1421] p-4">
                <div className="text-xs text-slate-400">Verified Purchases</div>
                <div className="font-mono-num text-2xl font-bold text-white mt-1">
                  {metrics.totalPurchases.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-amber-400/30 bg-[#12101a] p-4">
                <div className="text-xs text-amber-200/80">Total Verified Revenue</div>
                <div className="font-mono-num text-2xl font-bold text-amber-300 mt-1">
                  {formatUsd(metrics.totalRevenueCents)}
                </div>
              </div>
            </div>

            {/* Integration Readiness */}
            <div className="rounded-xl border border-white/12 bg-[#0d1421] p-5">
              <div className="flex items-center gap-2 text-sm font-display font-semibold text-white mb-3">
                <ShieldAlert className="w-4 h-4 text-blue-400" />
                <span>Integration Readiness</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {integrationRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#080d16] border border-white/8 text-xs"
                  >
                    <span className="text-slate-300">{row.label}</span>
                    {row.ready ? (
                      <span className="flex items-center gap-1 text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-slate-400">
                        <XCircle className="w-3.5 h-3.5" /> Not Set
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Monthly Revenue Reports */}
            <div className="rounded-xl border border-white/12 bg-[#0d1421] p-5">
              <h3 className="font-display text-base font-semibold text-white mb-3">
                Monthly Revenue Reports
              </h3>
              {metrics.monthlyReports.length === 0 ? (
                <div className="text-xs text-slate-400 py-6 text-center">
                  No verified purchases recorded yet. Revenue reports populate automatically once real payments clear.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400">
                        <th className="py-2 pr-4 font-medium">Month</th>
                        <th className="py-2 px-4 font-medium">Purchases</th>
                        <th className="py-2 pl-4 font-medium text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.monthlyReports.map((row) => (
                        <tr key={row.month} className="border-b border-white/6 text-slate-200">
                          <td className="py-2.5 pr-4 font-mono-num">{row.month}</td>
                          <td className="py-2.5 px-4 font-mono-num">{row.purchases}</td>
                          <td className="py-2.5 pl-4 font-mono-num text-right text-amber-300">
                            {formatUsd(row.revenueCents)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Recent Verified Purchases */}
            <div className="rounded-xl border border-white/12 bg-[#0d1421] p-5">
              <h3 className="font-display text-base font-semibold text-white mb-3">
                Recent Verified Purchases
              </h3>
              {metrics.recentPurchases.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">
                  No transactions yet.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {metrics.recentPurchases.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#080d16] border border-white/8 text-xs"
                    >
                      <span className="text-slate-200 font-medium">{p.productName}</span>
                      <div className="flex items-center gap-4 text-slate-400 font-mono-num">
                        <span>{new Date(p.createdAt).toLocaleDateString()}</span>
                        <span className="text-amber-300 font-bold">{formatUsd(p.amountCents)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="text-center text-sm text-slate-400 py-12">Loading metrics...</div>
        )}
      </div>
    </div>
  );
}
