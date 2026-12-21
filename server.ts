import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import {
  getProductBySku,
  INTERSTITIAL_COOLDOWN_SEC,
  INTERSTITIAL_MIN_MISSIONS,
  REWARDED_AD_BONUS_COINS,
} from './shared/catalog';

dotenv.config();

interface VerifiedPurchase {
  id: string;
  sku: string;
  productName: string;
  amountCents: number;
  currency: string;
  createdAt: string;
  month: string; // YYYY-MM
}

interface AdminCredential {
  salt: string;
  hash: string;
}

interface MonetizationStore {
  totalVisits: number;
  dailyActive: Record<string, string[]>; // YYYY-MM-DD -> playerId[]
  adImpressions: number;
  rewardedCompletions: number;
  purchases: VerifiedPurchase[];
  claimedSessionIds: string[];
  adminCredential: AdminCredential | null;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'monetization.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DEFAULT_STORE: MonetizationStore = {
  totalVisits: 0,
  dailyActive: {},
  adImpressions: 0,
  rewardedCompletions: 0,
  purchases: [],
  claimedSessionIds: [],
  adminCredential: null,
};

function ensureStore(): MonetizationStore {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return structuredClone(DEFAULT_STORE);
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<MonetizationStore>;
    return {
      totalVisits: typeof parsed.totalVisits === 'number' ? parsed.totalVisits : 0,
      dailyActive: parsed.dailyActive && typeof parsed.dailyActive === 'object' ? parsed.dailyActive : {},
      adImpressions: typeof parsed.adImpressions === 'number' ? parsed.adImpressions : 0,
      rewardedCompletions: typeof parsed.rewardedCompletions === 'number' ? parsed.rewardedCompletions : 0,
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
      claimedSessionIds: Array.isArray(parsed.claimedSessionIds) ? parsed.claimedSessionIds : [],
      adminCredential: parsed.adminCredential ?? null,
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function saveStore(store: MonetizationStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

const store = ensureStore();

// Active single-use ad nonces held in server memory (expire in 10 min)
const adNonces = new Map<string, { kind: 'rewarded' | 'interstitial'; placement: string; createdAt: number }>();
// Issued admin bearer tokens held in server memory (expire in 12 hrs)
const adminSessions = new Map<string, number>();

function cleanExpiredMaps(): void {
  const now = Date.now();
  for (const [k, v] of adNonces.entries()) {
    if (now - v.createdAt > 10 * 60 * 1000) adNonces.delete(k);
  }
  for (const [token, exp] of adminSessions.entries()) {
    if (now > exp) adminSessions.delete(token);
  }
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function monthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

function isAdsConfigured(): boolean {
  return Boolean(
    process.env.AD_NETWORK_PUBLISHER_ID &&
      (process.env.AD_REWARDED_UNIT_ID ||
        process.env.AD_INTERSTITIAL_UNIT_ID ||
        process.env.AD_BANNER_UNIT_ID)
  );
}

function isPaymentsConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.trim().length > 10);
}

function hasAdVerificationSecret(): boolean {
  return Boolean(process.env.AD_VERIFICATION_SECRET && process.env.AD_VERIFICATION_SECRET.trim().length >= 8);
}

function timingSafeCompare(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function requireAdminAuth(req: Request): boolean {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return false;
  const token = header.slice(7).trim();
  if (!token) return false;

  // Support direct env token auth for automated dashboard integrations
  const envToken = process.env.ADMIN_API_TOKEN?.trim();
  if (envToken && timingSafeCompare(token, envToken)) {
    return true;
  }

  cleanExpiredMaps();
  const exp = adminSessions.get(token);
  return Boolean(exp && exp > Date.now());
}

function sanitizeBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
    return envUrl.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : req.protocol || 'http';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000').split(',')[0].trim();
  return `${proto}://${host}`;
}

function recordVerifiedPurchase(sessionId: string, sku: string, amountCents: number, currency: string): boolean {
  if (store.claimedSessionIds.includes(sessionId)) {
    return false;
  }
  const product = getProductBySku(sku);
  if (!product) return false;

  store.claimedSessionIds.push(sessionId);
  store.purchases.push({
    id: sessionId,
    sku: product.sku,
    productName: product.name,
    amountCents,
    currency: currency.toUpperCase(),
    createdAt: new Date().toISOString(),
    month: monthKey(),
  });
  saveStore(store);
  return true;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Stripe webhook requires raw body for HMAC signature verification
  app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), (req: Request, res: Response) => {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      res.status(503).json({ error: 'Webhook verification secret not configured.' });
      return;
    }

    const sigHeader = String(req.headers['stripe-signature'] || '');
    const parts = Object.fromEntries(
      sigHeader.split(',').map((item) => {
        const [k, v] = item.split('=');
        return [k?.trim(), v?.trim()];
      })
    );
    const timestamp = parts.t;
    const v1 = parts.v1;
    if (!timestamp || !v1) {
      res.status(400).json({ error: 'Missing Stripe signature components.' });
      return;
    }

    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(`${timestamp}.${rawBody}`, 'utf8')
      .digest('hex');

    if (!timingSafeCompare(expected, v1)) {
      res.status(400).json({ error: 'Invalid webhook signature.' });
      return;
    }

    try {
      const event = JSON.parse(rawBody) as {
        type?: string;
        data?: {
          object?: {
            id?: string;
            payment_status?: string;
            amount_total?: number;
            currency?: string;
            metadata?: { sku?: string };
          };
        };
      };
      if (event.type === 'checkout.session.completed' && event.data?.object?.payment_status === 'paid') {
        const obj = event.data.object;
        const sku = obj.metadata?.sku;
        if (obj.id && sku) {
          recordVerifiedPurchase(
            obj.id,
            sku,
            typeof obj.amount_total === 'number' ? obj.amount_total : getProductBySku(sku)?.priceCents ?? 0,
            obj.currency || 'usd'
          );
        }
      }
      res.json({ received: true });
    } catch {
      res.status(400).json({ error: 'Invalid webhook payload.' });
    }
  });

  app.use(express.json({ limit: '100kb' }));

  // Public non-secret configuration endpoint
  app.get('/api/monetization/config', (_req: Request, res: Response) => {
    const adsReady = isAdsConfigured();
    res.json({
      adsEnabled: adsReady,
      adNetworkName: adsReady ? process.env.AD_NETWORK_NAME || 'Configured Ad Network' : null,
      rewardedReady: adsReady && Boolean(process.env.AD_REWARDED_UNIT_ID) && hasAdVerificationSecret(),
      interstitialReady: adsReady && Boolean(process.env.AD_INTERSTITIAL_UNIT_ID),
      bannerReady: adsReady && Boolean(process.env.AD_BANNER_UNIT_ID),
      publisherId: adsReady ? process.env.AD_NETWORK_PUBLISHER_ID : null,
      bannerUnitId: adsReady ? process.env.AD_BANNER_UNIT_ID || null : null,
      paymentsEnabled: isPaymentsConfigured(),
      interstitialCooldownSec: INTERSTITIAL_COOLDOWN_SEC,
      interstitialMinMissions: INTERSTITIAL_MIN_MISSIONS,
      rewardedBonusCoins: REWARDED_AD_BONUS_COINS,
    });
  });

  // Real anonymous game visit & daily active player tracker
  app.post('/api/analytics/visit', (req: Request, res: Response) => {
    const rawId = typeof req.body?.playerId === 'string' ? req.body.playerId.trim() : '';
    const playerId = /^[a-zA-Z0-9_-]{8,64}$/.test(rawId) ? rawId : null;
    if (!playerId) {
      res.status(400).json({ error: 'Invalid player session ID.' });
      return;
    }
    const day = todayKey();
    store.totalVisits += 1;
    if (!store.dailyActive[day]) store.dailyActive[day] = [];
    if (!store.dailyActive[day].includes(playerId)) {
      store.dailyActive[day].push(playerId);
    }
    // Keep last 45 days of DAU sets
    const dayKeys = Object.keys(store.dailyActive).sort();
    while (dayKeys.length > 45) {
      const oldest = dayKeys.shift();
      if (oldest) delete store.dailyActive[oldest];
    }
    saveStore(store);
    res.json({ recorded: true });
  });

  // Contact form inquiry endpoint (validates fields and stores atomically on disk)
  const contactRateLimit = new Map<string, number>();
  app.post('/api/contact', (req: Request, res: Response) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    const now = Date.now();
    const lastSent = contactRateLimit.get(ip) ?? 0;
    if (now - lastSent < 15000) {
      res.status(429).json({
        sent: false,
        message: 'Please wait a few seconds before sending another message.',
      });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ sent: false, message: 'Please enter your name (2–80 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
      res.status(400).json({ sent: false, message: 'Please enter a valid email address.' });
      return;
    }
    if (message.length < 10 || message.length > 2000) {
      res.status(400).json({
        sent: false,
        message: 'Please enter a message between 10 and 2,000 characters.',
      });
      return;
    }

    try {
      const contactsFile = path.join(DATA_DIR, 'contacts.json');
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      let entries: Array<{ id: string; name: string; email: string; message: string; createdAt: string }> = [];
      if (fs.existsSync(contactsFile)) {
        try {
          const raw = fs.readFileSync(contactsFile, 'utf8');
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) entries = parsed;
        } catch {
          entries = [];
        }
      }
      entries.push({
        id: crypto.randomBytes(8).toString('hex'),
        name,
        email,
        message,
        createdAt: new Date().toISOString(),
      });
      const tmpFile = `${contactsFile}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(entries.slice(-500), null, 2), 'utf8');
      fs.renameSync(tmpFile, contactsFile);
      contactRateLimit.set(ip, now);
      res.status(201).json({
        sent: true,
        message: 'Thank you. Your message has been received and saved.',
      });
    } catch {
      res.status(500).json({
        sent: false,
        message: 'Could not save your message right now. Please try emailing directly.',
      });
    }
  });

  // Request a single-use nonce before initiating a real rewarded ad
  app.post('/api/ads/rewarded/request', (req: Request, res: Response) => {
    const placement = String(req.body?.placement || '');
    if (!['bonus_coins', 'revive', 'double_reward'].includes(placement)) {
      res.status(400).json({ error: 'Invalid rewarded ad placement.' });
      return;
    }
    if (!isAdsConfigured() || !process.env.AD_REWARDED_UNIT_ID || !hasAdVerificationSecret()) {
      res.status(503).json({
        enabled: false,
        reason: 'ads_not_configured',
        message: 'Advertising network credentials are not configured on the server yet.',
      });
      return;
    }

    cleanExpiredMaps();
    const nonce = crypto.randomBytes(18).toString('hex');
    adNonces.set(nonce, { kind: 'rewarded', placement, createdAt: Date.now() });
    res.json({
      enabled: true,
      nonce,
      unitId: process.env.AD_REWARDED_UNIT_ID,
      publisherId: process.env.AD_NETWORK_PUBLISHER_ID,
    });
  });

  // Verify rewarded ad completion strictly via server-side HMAC signature from ad network SSV
  app.post('/api/ads/rewarded/verify', (req: Request, res: Response) => {
    if (!isAdsConfigured() || !hasAdVerificationSecret()) {
      res.status(503).json({
        verified: false,
        reason: 'ads_not_configured',
        message: 'Reward verification unavailable because publisher credentials are unset.',
      });
      return;
    }

    const nonce = typeof req.body?.nonce === 'string' ? req.body.nonce : '';
    const signature = typeof req.body?.signature === 'string' ? req.body.signature : '';
    const record = adNonces.get(nonce);
    if (!record || record.kind !== 'rewarded' || !signature) {
      res.status(400).json({
        verified: false,
        reason: 'invalid_verification',
        message: 'Missing or expired ad verification token.',
      });
      return;
    }

    const secret = process.env.AD_VERIFICATION_SECRET!;
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${nonce}:${record.placement}`, 'utf8')
      .digest('hex');

    if (!timingSafeCompare(expected, signature)) {
      res.status(403).json({
        verified: false,
        reason: 'signature_mismatch',
        message: 'Ad completion signature could not be verified.',
      });
      return;
    }

    adNonces.delete(nonce);
    store.adImpressions += 1;
    store.rewardedCompletions += 1;
    saveStore(store);

    res.json({
      verified: true,
      placement: record.placement,
      bonusCoins: record.placement === 'bonus_coins' ? REWARDED_AD_BONUS_COINS : 0,
    });
  });

  // Record a real interstitial impression only when ads are configured
  app.post('/api/ads/interstitial/impression', (req: Request, res: Response) => {
    if (!isAdsConfigured() || !process.env.AD_INTERSTITIAL_UNIT_ID) {
      res.status(503).json({ recorded: false, reason: 'ads_not_configured' });
      return;
    }
    const placement = typeof req.body?.placement === 'string' ? req.body.placement : 'mission_complete';
    if (!['mission_complete', 'menu_banner', 'garage_banner'].includes(placement)) {
      res.status(400).json({ recorded: false, reason: 'invalid_placement' });
      return;
    }
    store.adImpressions += 1;
    saveStore(store);
    res.json({ recorded: true });
  });

  // Create real Stripe Checkout Session (strictly server-side pricing)
  app.post('/api/payments/create-checkout', async (req: Request, res: Response) => {
    const sku = typeof req.body?.sku === 'string' ? req.body.sku.trim() : '';
    const product = getProductBySku(sku);
    if (!product) {
      res.status(400).json({ error: 'Unknown product SKU.' });
      return;
    }

    if (!isPaymentsConfigured()) {
      res.status(503).json({
        configured: false,
        message: 'Real payments are disabled until Stripe credentials are configured on the server.',
      });
      return;
    }

    const baseUrl = sanitizeBaseUrl(req);
    const params = new URLSearchParams();
    params.append('mode', 'payment');
    params.append('success_url', `${baseUrl}/?checkout_session_id={CHECKOUT_SESSION_ID}`);
    params.append('cancel_url', `${baseUrl}/?checkout_cancelled=1`);
    params.append('line_items[0][quantity]', '1');
    params.append('line_items[0][price_data][currency]', 'usd');
    params.append('line_items[0][price_data][unit_amount]', String(product.priceCents));
    params.append('line_items[0][price_data][product_data][name]', product.name);
    params.append('line_items[0][price_data][product_data][description]', product.description);
    params.append('metadata[sku]', product.sku);

    try {
      const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY!.trim()}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const data = (await response.json()) as { id?: string; url?: string; error?: { message?: string } };
      if (!response.ok || !data.url) {
        res.status(502).json({
          configured: true,
          message: data.error?.message || 'Unable to start payment session.',
        });
        return;
      }
      res.json({ configured: true, sessionId: data.id, url: data.url });
    } catch {
      res.status(502).json({
        configured: true,
        message: 'Payment provider is currently unreachable.',
      });
    }
  });

  // Verify completed Stripe Checkout Session on the server before granting items
  app.post('/api/payments/verify', async (req: Request, res: Response) => {
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
    if (!/^cs_[a-zA-Z0-9_]{12,128}$/.test(sessionId)) {
      res.status(400).json({ verified: false, message: 'Invalid checkout session identifier.' });
      return;
    }

    if (!isPaymentsConfigured()) {
      res.status(503).json({
        verified: false,
        message: 'Payment verification unavailable because server payment credentials are not set.',
      });
      return;
    }

    if (store.claimedSessionIds.includes(sessionId)) {
      res.status(409).json({
        verified: false,
        alreadyClaimed: true,
        message: 'This purchase has already been verified and granted.',
      });
      return;
    }

    try {
      const response = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
        headers: {
          Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY!.trim()}`,
        },
      });
      const session = (await response.json()) as {
        id?: string;
        payment_status?: string;
        amount_total?: number;
        currency?: string;
        metadata?: { sku?: string };
      };
      if (!response.ok || session.payment_status !== 'paid') {
        res.status(402).json({
          verified: false,
          message: 'Payment has not been confirmed yet.',
        });
        return;
      }

      const sku = session.metadata?.sku;
      const product = sku ? getProductBySku(sku) : undefined;
      if (!product || !session.id) {
        res.status(400).json({ verified: false, message: 'Purchased item could not be matched.' });
        return;
      }

      const fresh = recordVerifiedPurchase(
        session.id,
        product.sku,
        typeof session.amount_total === 'number' ? session.amount_total : product.priceCents,
        session.currency || 'usd'
      );

      if (!fresh) {
        res.status(409).json({ verified: false, alreadyClaimed: true, message: 'Purchase already claimed.' });
        return;
      }

      res.json({
        verified: true,
        product,
      });
    } catch {
      res.status(502).json({ verified: false, message: 'Could not verify payment with provider.' });
    }
  });

  // Admin auth status (for first-run setup UI vs sign-in UI)
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envConfigured = Boolean(process.env.ADMIN_API_TOKEN?.trim());
    res.json({
      configured: envConfigured || Boolean(store.adminCredential),
      mode: envConfigured ? 'env_token' : store.adminCredential ? 'password' : 'unclaimed',
    });
  });

  // One-time first-run admin password setup (locked permanently once claimed or env token is set)
  app.post('/api/admin/claim', (req: Request, res: Response) => {
    if (process.env.ADMIN_API_TOKEN?.trim()) {
      res.status(403).json({ error: 'Admin access is already managed by server environment credentials.' });
      return;
    }
    if (store.adminCredential) {
      res.status(409).json({ error: 'Admin password has already been set up.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8) {
      res.status(400).json({ error: 'Choose a password of at least 8 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    store.adminCredential = { salt, hash: hashPassword(password, salt) };
    saveStore(store);

    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, Date.now() + 12 * 60 * 60 * 1000);
    res.json({ token });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const envToken = process.env.ADMIN_API_TOKEN?.trim();

    if (envToken) {
      if (timingSafeCompare(password, envToken)) {
        const token = crypto.randomBytes(32).toString('hex');
        adminSessions.set(token, Date.now() + 12 * 60 * 60 * 1000);
        res.json({ token });
        return;
      }
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    if (!store.adminCredential) {
      res.status(409).json({ error: 'Admin password has not been set up yet.' });
      return;
    }

    const candidateHash = hashPassword(password, store.adminCredential.salt);
    if (!timingSafeCompare(candidateHash, store.adminCredential.hash)) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, Date.now() + 12 * 60 * 60 * 1000);
    res.json({ token });
  });

  // Protected Admin Monetization Metrics (real persisted data only — zero fake numbers!)
  app.get('/api/admin/metrics', (req: Request, res: Response) => {
    if (!requireAdminAuth(req)) {
      res.status(401).json({ error: 'Admin sign-in required.' });
      return;
    }

    const today = todayKey();
    const dauToday = store.dailyActive[today]?.length ?? 0;
    const totalRevenueCents = store.purchases.reduce((sum, p) => sum + p.amountCents, 0);

    const monthlyMap = new Map<string, { month: string; purchases: number; revenueCents: number }>();
    for (const p of store.purchases) {
      const existing = monthlyMap.get(p.month) ?? { month: p.month, purchases: 0, revenueCents: 0 };
      existing.purchases += 1;
      existing.revenueCents += p.amountCents;
      monthlyMap.set(p.month, existing);
    }
    const monthlyReports = Array.from(monthlyMap.values()).sort((a, b) => b.month.localeCompare(a.month));

    const recentDays = Object.keys(store.dailyActive)
      .sort()
      .slice(-7)
      .map((date) => ({ date, players: store.dailyActive[date].length }));

    res.json({
      totalVisits: store.totalVisits,
      dailyActivePlayers: dauToday,
      adImpressions: store.adImpressions,
      rewardedAdCompletions: store.rewardedCompletions,
      totalPurchases: store.purchases.length,
      totalRevenueCents,
      monthlyReports,
      recentDays,
      recentPurchases: store.purchases.slice(-10).reverse(),
      integrations: {
        adsConfigured: isAdsConfigured(),
        rewardedVerificationReady: hasAdVerificationSecret(),
        paymentsConfigured: isPaymentsConfigured(),
        webhookSecretConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim()),
        envAdminTokenSet: Boolean(process.env.ADMIN_API_TOKEN?.trim()),
      },
    });
  });

  // Avoid unused warning for SESSION_SECRET reference
  void SESSION_SECRET;

  // Serve Google Search Console verification file directly before SPA fallback
  const serveStaticPublicFile = (filename: string, contentType: string) => (_req: Request, res: Response) => {
    const prodFile = path.resolve(process.cwd(), 'dist', filename);
    const devFile = path.resolve(process.cwd(), 'public', filename);
    const target = fs.existsSync(prodFile) ? prodFile : devFile;
    if (fs.existsSync(target)) {
      res.type(contentType).sendFile(target);
      return;
    }
    res.status(404).send(`${filename} not found`);
  };

  app.get('/googled76b598ca5c8891f.html', serveStaticPublicFile('googled76b598ca5c8891f.html', 'text/html'));
  app.get('/sitemap.xml', serveStaticPublicFile('sitemap.xml', 'application/xml'));
  app.get('/robots.txt', serveStaticPublicFile('robots.txt', 'text/plain'));

  // Mount Vite middleware in dev, static build in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Police Chase 3D server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
