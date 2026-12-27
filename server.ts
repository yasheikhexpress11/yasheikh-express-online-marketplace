import 'dotenv/config';
import express from 'express';
import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { ACCOUNT_DASHBOARD_OPENAPI_SPEC } from './src/api/accountOpenApiSpec.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return key;
}

const sharedHeaders = { 'User-Agent': 'aistudio-build' };

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: sharedHeaders },
});

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: sharedHeaders },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: sharedHeaders },
});

const genieAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: sharedHeaders },
});

function extractApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = raw.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;
  return { status, message: raw };
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// --- Hardened Server-Side Admin Password Protection ---
const ADMIN_SESSION_TTL_MS = 30 * 60 * 1000; // 30-minute auto-lock session
const ADMIN_MAX_ATTEMPTS = 5;
const ADMIN_LOCKOUT_MS = 15 * 60 * 1000; // 15-minute lockout after 5 wrong tries
const ADMIN_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface AdminRateEntry {
  count: number;
  lockUntil: number;
  lastAttempt: number;
}

let claimedAdminPasswordHash: string | null = null;
const adminFailedAttempts = new Map<string, AdminRateEntry>();
const revokedAdminNonces = new Map<string, number>(); // nonce -> expMs

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function hashAdminPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptHash(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, keyBuf.length);
    return keyBuf.length === derived.length && crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

function verifyTimingSafeString(input: string, secret: string): boolean {
  const a = crypto.createHash('sha256').update(input, 'utf8').digest();
  const b = crypto.createHash('sha256').update(secret, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function validatePasswordStrength(password: string): string | null {
  if (password.length < 10) return 'Password must be at least 10 characters long.';
  if (password.length > 128) return 'Password must be 128 characters or fewer.';
  if (!/[A-Z]/.test(password)) return 'Include at least one uppercase letter (A-Z).';
  if (!/[a-z]/.test(password)) return 'Include at least one lowercase letter (a-z).';
  if (!/[0-9]/.test(password)) return 'Include at least one number (0-9).';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Include at least one special character (e.g. !@#$%^&*).';
  return null;
}

function getAdminPasswordSource(): 'env' | 'claimed' | 'unset' {
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0) {
    return 'env';
  }
  if (claimedAdminPasswordHash) {
    return 'claimed';
  }
  return 'unset';
}

function verifyCurrentAdminPassword(candidate: string): boolean {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass && envPass.length > 0) {
    return verifyTimingSafeString(candidate, envPass);
  }
  if (claimedAdminPasswordHash) {
    return verifyScryptHash(candidate, claimedAdminPasswordHash);
  }
  return false;
}

function issueAdminSessionToken(): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + ADMIN_SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      iat: now,
      exp: expiresAt,
      nonce: crypto.randomBytes(16).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyAdminSessionToken(
  authHeader?: string
): { valid: boolean; expiresAt?: number; nonce?: string } {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return { valid: false };
  const token = authHeader.slice(7).trim();
  const dot = token.indexOf('.');
  if (dot <= 0) return { valid: false };
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
      nonce?: string;
    };
    const now = Date.now();
    // Prune expired revocations opportunistically
    for (const [n, exp] of revokedAdminNonces.entries()) {
      if (exp < now) revokedAdminNonces.delete(n);
    }
    if (
      parsed.role !== 'admin' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= now ||
      typeof parsed.nonce !== 'string' ||
      revokedAdminNonces.has(parsed.nonce)
    ) {
      return { valid: false };
    }
    return { valid: true, expiresAt: parsed.exp, nonce: parsed.nonce };
  } catch {
    return { valid: false };
  }
}

function getRateLimitState(ip: string): {
  lockedOut: boolean;
  retryAfterSec: number;
  remainingAttempts: number;
} {
  const now = Date.now();
  const entry = adminFailedAttempts.get(ip);
  if (!entry) {
    return { lockedOut: false, retryAfterSec: 0, remainingAttempts: ADMIN_MAX_ATTEMPTS };
  }
  if (entry.lockUntil > now) {
    return {
      lockedOut: true,
      retryAfterSec: Math.ceil((entry.lockUntil - now) / 1000),
      remainingAttempts: 0,
    };
  }
  if (entry.lockUntil > 0 && entry.lockUntil <= now) {
    adminFailedAttempts.delete(ip);
    return { lockedOut: false, retryAfterSec: 0, remainingAttempts: ADMIN_MAX_ATTEMPTS };
  }
  // Expire stale non-locked failures after 15 minutes
  if (now - entry.lastAttempt > ADMIN_LOCKOUT_MS) {
    adminFailedAttempts.delete(ip);
    return { lockedOut: false, retryAfterSec: 0, remainingAttempts: ADMIN_MAX_ATTEMPTS };
  }
  return {
    lockedOut: false,
    retryAfterSec: 0,
    remainingAttempts: Math.max(0, ADMIN_MAX_ATTEMPTS - entry.count),
  };
}

function recordFailedAttempt(ip: string): {
  lockedOut: boolean;
  retryAfterSec: number;
  remainingAttempts: number;
} {
  const now = Date.now();
  const current = adminFailedAttempts.get(ip);
  const count = (current && now - current.lastAttempt <= ADMIN_LOCKOUT_MS ? current.count : 0) + 1;
  const lockUntil = count >= ADMIN_MAX_ATTEMPTS ? now + ADMIN_LOCKOUT_MS : 0;
  adminFailedAttempts.set(ip, { count, lockUntil, lastAttempt: now });
  return {
    lockedOut: lockUntil > now,
    retryAfterSec: lockUntil > now ? Math.ceil((lockUntil - now) / 1000) : 0,
    remainingAttempts: Math.max(0, ADMIN_MAX_ATTEMPTS - count),
  };
}

interface VerifiedGatewayPayment {
  reference: string;
  provider: 'Paystack' | 'Flutterwave';
  amountNgn: number;
  email: string;
  verifiedAt: string;
}

const verifiedGatewayPayments = new Map<string, VerifiedGatewayPayment>();

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveSiteOrigin(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fall through to validated host header
    }
  }
  const forwardedProto = req.headers['x-forwarded-proto'];
  const rawProto = Array.isArray(forwardedProto)
    ? forwardedProto[0]
    : typeof forwardedProto === 'string'
      ? forwardedProto.split(',')[0].trim()
      : req.protocol;
  const proto = rawProto === 'https' ? 'https' : 'http';
  const rawHost = String(req.get('host') || `localhost:${PORT}`).trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost)
    ? rawHost
    : `localhost:${PORT}`;
  return `${proto}://${safeHost}`;
}

function injectSeoMeta(html: string, req: express.Request): string {
  const origin = resolveSiteOrigin(req);
  const rawPath = (req.originalUrl || '/').split('?')[0].split('#')[0];
  const safePath = rawPath.startsWith('/') ? rawPath : '/';
  const canonicalUrl = `${origin}${safePath}`;
  const ogImageUrl = `${origin}/pwa-512x512.png`;
  const escCanonical = escapeHtmlAttr(canonicalUrl);
  const escOgImage = escapeHtmlAttr(ogImageUrl);

  let output = html
    .replace(
      /(<meta\s+property="og:image"\s+content=")\/pwa-512x512\.png(")/i,
      `$1${escOgImage}$2`
    )
    .replace(
      /(<meta\s+name="twitter:image"\s+content=")\/pwa-512x512\.png(")/i,
      `$1${escOgImage}$2`
    );

  const injectedTags = [
    `<link rel="canonical" href="${escCanonical}" />`,
    `<meta property="og:url" content="${escCanonical}" />`,
  ].join('\n    ');

  if (!/rel=["']canonical["']/i.test(output)) {
    output = output.replace('</head>', `    ${injectedTags}\n  </head>`);
  }
  return output;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline production security headers (iframe-compatible for preview & OAuth popups)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self), payment=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    const isHttps =
      req.secure ||
      String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
    if (process.env.NODE_ENV === 'production' && isHttps) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(
    express.json({
      limit: '25mb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );

  // Lightweight per-IP sliding-window rate limiter (zero extra dependencies)
  function createRateLimiter(maxRequests: number, windowMs: number) {
    const hits = new Map<string, number[]>();
    let lastCleanup = Date.now();
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const now = Date.now();
      if (now - lastCleanup > windowMs * 2) {
        for (const [k, stamps] of hits.entries()) {
          const fresh = stamps.filter((t) => now - t < windowMs);
          if (fresh.length === 0) hits.delete(k);
          else hits.set(k, fresh);
        }
        lastCleanup = now;
      }
      const key = getClientIp(req);
      const stamps = (hits.get(key) || []).filter((t) => now - t < windowMs);
      if (stamps.length >= maxRequests) {
        const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - stamps[0])) / 1000));
        res.setHeader('Retry-After', String(retryAfterSec));
        return res.status(429).json({
          error: `Too many requests. Please wait ${retryAfterSec} seconds and try again.`,
        });
      }
      stamps.push(now);
      hits.set(key, stamps);
      return next();
    };
  }

  const paymentLimiter = createRateLimiter(20, 60 * 1000);
  const notificationLimiter = createRateLimiter(20, 60 * 1000);
  const aiLimiter = createRateLimiter(30, 60 * 1000);
  const apiV1Limiter = createRateLimiter(60, 60 * 1000);

  app.use('/api/payments/initialize', paymentLimiter);
  app.use('/api/payments/verify', paymentLimiter);
  app.use('/api/notifications/send', notificationLimiter);
  app.use('/api/ai', aiLimiter);
  app.use('/api/genie', aiLimiter);
  app.use('/api/v1', apiV1Limiter);

  // Dynamic crawler endpoints with valid absolute URLs
  app.get('/robots.txt', (req, res) => {
    const origin = resolveSiteOrigin(req);
    res
      .status(200)
      .type('text/plain; charset=utf-8')
      .set('Cache-Control', 'public, max-age=3600')
      .send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolveSiteOrigin(req);
    const escOrigin = escapeHtmlAttr(origin);
    const lastMod = new Date().toISOString().split('T')[0];
    res
      .status(200)
      .type('application/xml; charset=utf-8')
      .set('Cache-Control', 'public, max-age=3600')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${escOrigin}/</loc>\n    <lastmod>${lastMod}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`
      );
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      uptimeSec: Math.round(process.uptime()),
    });
  });

  // 0a. Hardened Admin Authentication Endpoints
  app.get('/api/admin/status', (req, res) => {
    const source = getAdminPasswordSource();
    const rate = getRateLimitState(getClientIp(req));
    const session = verifyAdminSessionToken(req.headers.authorization);
    res.json({
      configured: source !== 'unset',
      source,
      sessionValid: session.valid,
      expiresAt: session.expiresAt ?? null,
      lockedOut: rate.lockedOut,
      retryAfterSec: rate.retryAfterSec,
      remainingAttempts: rate.remainingAttempts,
      maxAttempts: ADMIN_MAX_ATTEMPTS,
      sessionTtlMinutes: Math.round(ADMIN_SESSION_TTL_MS / 60000),
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const source = getAdminPasswordSource();
    if (source !== 'unset') {
      return res.status(409).json({
        error:
          source === 'env'
            ? 'Admin password is already managed by the server ADMIN_PASSWORD secret.'
            : 'Admin password has already been claimed. Sign in with your password instead.',
      });
    }
    const { password } = req.body as { password?: string };
    const clean = typeof password === 'string' ? password : '';
    const strengthErr = validatePasswordStrength(clean);
    if (strengthErr) {
      return res.status(400).json({ error: strengthErr });
    }
    claimedAdminPasswordHash = hashAdminPassword(clean);
    adminFailedAttempts.delete(getClientIp(req));
    const { token, expiresAt } = issueAdminSessionToken();
    return res.json({
      ok: true,
      token,
      expiresAt,
      source: 'claimed',
    });
  });

  app.post('/api/admin/verify', (req, res) => {
    const ip = getClientIp(req);
    const rate = getRateLimitState(ip);
    if (rate.lockedOut) {
      return res.status(429).json({
        error: `Too many failed attempts. Try again in ${Math.ceil(rate.retryAfterSec / 60)} minute(s).`,
        lockedOut: true,
        retryAfterSec: rate.retryAfterSec,
        remainingAttempts: 0,
      });
    }
    const source = getAdminPasswordSource();
    if (source === 'unset') {
      return res.status(409).json({
        error: 'No Admin password is set yet. Create a strong Admin password first.',
        needsSetup: true,
      });
    }
    const { password } = req.body as { password?: string };
    const candidate = typeof password === 'string' ? password : '';
    if (!candidate) {
      return res.status(400).json({ error: 'Enter your Admin password.' });
    }
    const ok = verifyCurrentAdminPassword(candidate);
    if (!ok) {
      const updated = recordFailedAttempt(ip);
      return res.status(updated.lockedOut ? 429 : 401).json({
        error: updated.lockedOut
          ? `Too many failed attempts. Locked for ${Math.ceil(updated.retryAfterSec / 60)} minute(s).`
          : `Incorrect password. ${updated.remainingAttempts} attempt(s) remaining before temporary lockout.`,
        lockedOut: updated.lockedOut,
        retryAfterSec: updated.retryAfterSec,
        remainingAttempts: updated.remainingAttempts,
      });
    }
    adminFailedAttempts.delete(ip);
    const { token, expiresAt } = issueAdminSessionToken();
    return res.json({
      ok: true,
      token,
      expiresAt,
      source,
    });
  });

  app.post('/api/admin/change-password', (req, res) => {
    const ip = getClientIp(req);
    const rate = getRateLimitState(ip);
    if (rate.lockedOut) {
      return res.status(429).json({
        error: `Too many failed attempts. Try again in ${Math.ceil(rate.retryAfterSec / 60)} minute(s).`,
        lockedOut: true,
        retryAfterSec: rate.retryAfterSec,
      });
    }
    const source = getAdminPasswordSource();
    if (source === 'env') {
      return res.status(409).json({
        error:
          'Your password is stored in the server ADMIN_PASSWORD secret. Update ADMIN_PASSWORD in Settings → Secrets to change it.',
      });
    }
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };
    const nextPass = typeof newPassword === 'string' ? newPassword : '';
    const strengthErr = validatePasswordStrength(nextPass);
    if (strengthErr) {
      return res.status(400).json({ error: strengthErr });
    }
    const session = verifyAdminSessionToken(req.headers.authorization);
    if (source === 'claimed') {
      const cur = typeof currentPassword === 'string' ? currentPassword : '';
      if (!cur || !verifyCurrentAdminPassword(cur)) {
        const updated = recordFailedAttempt(ip);
        return res.status(updated.lockedOut ? 429 : 401).json({
          error: updated.lockedOut
            ? 'Too many incorrect attempts. Password changes are temporarily locked.'
            : `Current password is incorrect. ${updated.remainingAttempts} attempt(s) remaining.`,
          lockedOut: updated.lockedOut,
          retryAfterSec: updated.retryAfterSec,
          remainingAttempts: updated.remainingAttempts,
        });
      }
    } else if (!session.valid) {
      return res.status(401).json({ error: 'Verify your Admin session before setting a password.' });
    }
    // Revoke previous token nonce if present and rotate to a fresh token
    if (session.valid && session.nonce && session.expiresAt) {
      revokedAdminNonces.set(session.nonce, session.expiresAt);
    }
    claimedAdminPasswordHash = hashAdminPassword(nextPass);
    adminFailedAttempts.delete(ip);
    const { token, expiresAt } = issueAdminSessionToken();
    return res.json({
      ok: true,
      token,
      expiresAt,
      source: 'claimed',
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    const session = verifyAdminSessionToken(req.headers.authorization);
    if (session.valid && session.nonce && session.expiresAt) {
      revokedAdminNonces.set(session.nonce, session.expiresAt);
    }
    res.json({ ok: true });
  });

  // 0. Automated Online Checkout (Paystack & Flutterwave — server-side secret keys only)
  app.get('/api/payments/config', (_req, res) => {
    res.json({
      paystackEnabled: Boolean(process.env.PAYSTACK_SECRET_KEY),
      flutterwaveEnabled: Boolean(process.env.FLUTTERWAVE_SECRET_KEY),
      paystackWebhookEnabled: Boolean(process.env.PAYSTACK_SECRET_KEY),
      flutterwaveWebhookEnabled: Boolean(process.env.FLUTTERWAVE_WEBHOOK_HASH),
    });
  });

  app.post('/api/payments/initialize', async (req, res) => {
    try {
      const { provider, email, amountNgn, payerName, purpose } = req.body as {
        provider?: 'paystack' | 'flutterwave';
        email?: string;
        amountNgn?: number;
        payerName?: string;
        purpose?: string;
      };
      const cleanEmail = typeof email === 'string' ? email.trim() : '';
      const cleanName = typeof payerName === 'string' ? payerName.trim().slice(0, 120) : 'Customer';
      const cleanPurpose = typeof purpose === 'string' ? purpose.trim().slice(0, 120) : 'Marketplace Payment';
      const amt = Number(amountNgn);
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return res.status(400).json({ error: 'Valid email address is required.' });
      }
      if (!Number.isFinite(amt) || amt < 100 || amt > 500000000) {
        return res.status(400).json({ error: 'Enter a valid amount in NGN (minimum ₦100).' });
      }
      const reference = `YSX_${Date.now()}_${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const callbackUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;

      if (provider === 'flutterwave') {
        const flwKey = process.env.FLUTTERWAVE_SECRET_KEY;
        if (!flwKey) {
          return res.status(503).json({
            error: 'Flutterwave checkout is not configured yet. Add FLUTTERWAVE_SECRET_KEY in server secrets, or use Opay/Moniepoint transfer with receipt upload.',
          });
        }
        const fwResp = await fetch('https://api.flutterwave.com/v3/payments', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${flwKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            tx_ref: reference,
            amount: Math.round(amt),
            currency: 'NGN',
            redirect_url: callbackUrl,
            customer: { email: cleanEmail, name: cleanName },
            customizations: {
              title: 'Yasheikh Express Online Marketplace',
              description: cleanPurpose,
            },
          }),
        });
        const fwData = (await fwResp.json()) as {
          status?: string;
          message?: string;
          data?: { link?: string };
        };
        if (!fwResp.ok || !fwData?.data?.link) {
          return res.status(400).json({
            error: fwData?.message || 'Flutterwave could not initialize payment.',
          });
        }
        return res.json({
          provider: 'Flutterwave',
          reference,
          authorizationUrl: fwData.data.link,
        });
      }

      const psKey = process.env.PAYSTACK_SECRET_KEY;
      if (!psKey) {
        return res.status(503).json({
          error: 'Paystack checkout is not configured yet. Add PAYSTACK_SECRET_KEY in server secrets, or use Opay/Moniepoint transfer with receipt upload.',
        });
      }
      const psResp = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${psKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: cleanEmail,
          amount: Math.round(amt * 100), // Paystack expects kobo
          reference,
          callback_url: callbackUrl,
          metadata: {
            payerName: cleanName,
            purpose: cleanPurpose,
          },
        }),
      });
      const psData = (await psResp.json()) as {
        status?: boolean;
        message?: string;
        data?: { authorization_url?: string; reference?: string };
      };
      if (!psResp.ok || !psData?.data?.authorization_url) {
        return res.status(400).json({
          error: psData?.message || 'Paystack could not initialize payment.',
        });
      }
      return res.json({
        provider: 'Paystack',
        reference: psData.data.reference || reference,
        authorizationUrl: psData.data.authorization_url,
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 0b. Paystack Webhook (HMAC-SHA512 verified using PAYSTACK_SECRET_KEY)
  app.post('/api/payments/webhook/paystack', (req, res) => {
    const psKey = process.env.PAYSTACK_SECRET_KEY;
    if (!psKey) {
      return res.status(503).json({ error: 'Paystack webhook key not configured.' });
    }
    const sig = req.headers['x-paystack-signature'];
    const rawBody = (req as express.Request & { rawBody?: Buffer }).rawBody;
    if (typeof sig !== 'string' || !rawBody) {
      return res.status(401).json({ error: 'Missing webhook signature.' });
    }
    const expected = crypto.createHmac('sha512', psKey).update(rawBody).digest('hex');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(401).json({ error: 'Invalid Paystack signature.' });
    }
    const body = req.body as {
      event?: string;
      data?: { reference?: string; amount?: number; status?: string; customer?: { email?: string } };
    };
    if (body?.event === 'charge.success' && body?.data?.reference) {
      const ref = String(body.data.reference).slice(0, 120);
      verifiedGatewayPayments.set(ref, {
        reference: ref,
        provider: 'Paystack',
        amountNgn: Math.round((Number(body.data.amount) || 0) / 100),
        email: String(body.data.customer?.email || '').slice(0, 160),
        verifiedAt: new Date().toISOString(),
      });
    }
    return res.status(200).json({ received: true });
  });

  // 0c. Flutterwave Webhook (verif-hash timing-safe check using FLUTTERWAVE_WEBHOOK_HASH)
  app.post('/api/payments/webhook/flutterwave', (req, res) => {
    const secretHash = process.env.FLUTTERWAVE_WEBHOOK_HASH;
    if (!secretHash) {
      return res.status(503).json({ error: 'Flutterwave webhook hash not configured.' });
    }
    const incomingHash = req.headers['verif-hash'];
    if (typeof incomingHash !== 'string' || !verifyTimingSafeString(incomingHash, secretHash)) {
      return res.status(401).json({ error: 'Invalid Flutterwave webhook hash.' });
    }
    const body = req.body as {
      event?: string;
      data?: { tx_ref?: string; amount?: number; status?: string; customer?: { email?: string } };
    };
    if (
      (body?.event === 'charge.completed' || body?.data?.status === 'successful') &&
      body?.data?.tx_ref
    ) {
      const ref = String(body.data.tx_ref).slice(0, 120);
      verifiedGatewayPayments.set(ref, {
        reference: ref,
        provider: 'Flutterwave',
        amountNgn: Math.round(Number(body.data.amount) || 0),
        email: String(body.data.customer?.email || '').slice(0, 160),
        verifiedAt: new Date().toISOString(),
      });
    }
    return res.status(200).json({ received: true });
  });

  // 0d. Auto-Verify Payment Reference via Webhook Cache or Official Gateway Verify API
  app.get('/api/payments/verify', async (req, res) => {
    try {
      const reference = String(req.query.reference || '').trim().slice(0, 120);
      const providerRaw = String(req.query.provider || 'paystack').toLowerCase();
      if (!reference) {
        return res.status(400).json({ error: 'Payment reference is required.' });
      }
      const cached = verifiedGatewayPayments.get(reference);
      if (cached) {
        return res.json({ verified: true, source: 'webhook', ...cached });
      }

      if (providerRaw === 'flutterwave') {
        const flwKey = process.env.FLUTTERWAVE_SECRET_KEY;
        if (!flwKey) {
          return res.status(503).json({
            verified: false,
            error: 'FLUTTERWAVE_SECRET_KEY is not configured on the server yet.',
          });
        }
        const fwResp = await fetch(
          `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
          { headers: { Authorization: `Bearer ${flwKey}` } }
        );
        const fwData = (await fwResp.json()) as {
          status?: string;
          data?: { status?: string; amount?: number; tx_ref?: string; customer?: { email?: string } };
        };
        if (fwResp.ok && fwData?.data?.status === 'successful') {
          const rec: VerifiedGatewayPayment = {
            reference,
            provider: 'Flutterwave',
            amountNgn: Math.round(Number(fwData.data.amount) || 0),
            email: String(fwData.data.customer?.email || '').slice(0, 160),
            verifiedAt: new Date().toISOString(),
          };
          verifiedGatewayPayments.set(reference, rec);
          return res.json({ verified: true, source: 'gateway', ...rec });
        }
        return res.json({ verified: false, status: fwData?.data?.status || 'pending' });
      }

      const psKey = process.env.PAYSTACK_SECRET_KEY;
      if (!psKey) {
        return res.status(503).json({
          verified: false,
          error: 'PAYSTACK_SECRET_KEY is not configured on the server yet.',
        });
      }
      const psResp = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${psKey}` } }
      );
      const psData = (await psResp.json()) as {
        status?: boolean;
        data?: { status?: string; amount?: number; reference?: string; customer?: { email?: string } };
      };
      if (psResp.ok && psData?.data?.status === 'success') {
        const rec: VerifiedGatewayPayment = {
          reference,
          provider: 'Paystack',
          amountNgn: Math.round((Number(psData.data.amount) || 0) / 100),
          email: String(psData.data.customer?.email || '').slice(0, 160),
          verifiedAt: new Date().toISOString(),
        };
        verifiedGatewayPayments.set(reference, rec);
        return res.json({ verified: true, source: 'gateway', ...rec });
      }
      return res.json({ verified: false, status: psData?.data?.status || 'pending' });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ verified: false, error: message });
    }
  });

  app.get('/api/payments/verified-references', (req, res) => {
    const session = verifyAdminSessionToken(req.headers.authorization);
    if (!session.valid) {
      return res.status(401).json({ error: 'Admin session required.' });
    }
    const list = Array.from(verifiedGatewayPayments.values());
    return res.json({
      items: list,
      references: list,
    });
  });

  // Automated Email & Webhook Notification Endpoints (server-side keys only)
  app.get('/api/notifications/config', (_req, res) => {
    return res.json({
      emailEnabled: Boolean(process.env.RESEND_API_KEY?.trim()),
      webhookEnabled: Boolean(process.env.NOTIFICATION_WEBHOOK_URL?.trim()),
    });
  });

  app.post('/api/notifications/send', async (req, res) => {
    try {
      const { toEmail, title, body, category } = req.body as {
        toEmail?: string;
        title?: string;
        body?: string;
        category?: string;
      };
      const cleanTitle = String(title || '').trim().slice(0, 140);
      const cleanBody = String(body || '').trim().slice(0, 1000);
      const cleanEmail = String(toEmail || '').trim().slice(0, 160);
      const cleanCategory = String(category || 'alert').trim().slice(0, 32);

      if (!cleanTitle || !cleanBody) {
        return res.status(400).json({ ok: false, error: 'Title and message body are required.' });
      }

      let emailSent = false;
      let webhookSent = false;
      const resendKey = process.env.RESEND_API_KEY?.trim();
      const fromEmail =
        process.env.RESEND_FROM_EMAIL?.trim() ||
        'Yasheikh Express <notifications@yasheikhexpress.com>';
      const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);

      if (resendKey && validEmail) {
        const escapeHtml = (s: string) =>
          s
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
        try {
          const emailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: fromEmail,
              to: [cleanEmail],
              subject: `Yasheikh Express: ${cleanTitle}`,
              text: `${cleanTitle}\n\n${cleanBody}\n\n— Yasheikh Express Online Marketplace`,
              html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:20px;border:2px solid #0A3678;border-radius:10px;"><h2 style="color:#0A3678;margin:0 0 8px;">${escapeHtml(cleanTitle)}</h2><p style="color:#0F172A;font-size:14px;line-height:1.5;">${escapeHtml(cleanBody)}</p><hr style="border:none;border-top:1px solid #E2E8F0;margin:16px 0;"/><p style="color:#64748B;font-size:12px;margin:0;">Yasheikh Express Online Marketplace · Maiduguri &amp; Borno State</p></div>`,
            }),
          });
          emailSent = emailRes.ok;
        } catch {
          emailSent = false;
        }
      }

      const webhookUrl = process.env.NOTIFICATION_WEBHOOK_URL?.trim();
      if (webhookUrl && /^https:\/\//i.test(webhookUrl)) {
        try {
          const whRes = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              source: 'yasheikh-express',
              category: cleanCategory,
              title: cleanTitle,
              body: cleanBody,
              toEmail: validEmail ? cleanEmail : undefined,
              timestamp: new Date().toISOString(),
            }),
          });
          webhookSent = whRes.ok;
        } catch {
          webhookSent = false;
        }
      }

      return res.json({
        ok: true,
        emailSent,
        webhookSent,
        emailConfigured: Boolean(resendKey),
        webhookConfigured: Boolean(webhookUrl),
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ ok: false, error: message });
    }
  });

  // 1. Chatbot + Google Search & Google Maps Grounding (gemini-4-hydrogen)
  app.post('/api/ai/chat', async (req, res) => {
    try {
      getApiKey();
      const {
        prompt,
        history = [],
        groundingMode = 'none',
        latitude,
        longitude,
      } = req.body as {
        prompt?: string;
        history?: Array<{ role: 'user' | 'assistant'; text: string }>;
        groundingMode?: 'none' | 'search' | 'maps';
        latitude?: number;
        longitude?: number;
      };

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: 'Prompt is required.' });
      }

      const tools: Array<Record<string, unknown>> = [];
      if (groundingMode === 'search') {
        tools.push({ type: 'google_search' });
      } else if (groundingMode === 'maps') {
        const mapsTool: Record<string, unknown> = { type: 'google_maps' };
        if (typeof latitude === 'number' && typeof longitude === 'number' && Number.isFinite(latitude) && Number.isFinite(longitude)) {
          mapsTool.latitude = latitude;
          mapsTool.longitude = longitude;
        }
        tools.push(mapsTool);
      }

      const transcriptContext = history
        .slice(-10)
        .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
        .join('\n');

      const composedInput = transcriptContext
        ? `Previous conversation:\n${transcriptContext}\n\nUser: ${prompt.trim()}`
        : prompt.trim();

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: composedInput,
        system_instruction:
          'You are the Yasheikh Express Online Marketplace AI Assistant serving Maiduguri and Borno State, Nigeria (Old & New GRA, Polo, Pompomari, Bulumkutu, Galtimari). Help buyers, tenants, landlords, agents, and investors with land, houses for sale/rent, vehicles, electronics, clothes & fashion, installment wallets (Opay 8107041096 & Moniepoint Business 3007918111 — GALTIMARI MUSTAPHA BUKAR), YasheikhExpress Tokens (₦1,000 each), and local Borno insights. Keep answers clear, accurate, and concise.',
        ...(tools.length > 0 ? { tools: tools as never } : {}),
        store: false,
      });

      const sources: Array<{ url: string; title?: string }> = [];
      const seenSources = new Set<string>();
      const placesByUrl: Record<string, { name?: string; url: string; reviewSnippets?: unknown[] }> = {};

      for (const step of interaction.steps ?? []) {
        if (step.type === 'google_maps_result') {
          const stepAny = step as unknown as {
            result?: Array<{ places?: Array<{ name?: string; url?: string; review_snippets?: unknown[] }> }>;
          };
          for (const entry of stepAny.result ?? []) {
            for (const place of entry.places ?? []) {
              if (place.url && !placesByUrl[place.url]) {
                placesByUrl[place.url] = {
                  name: place.name,
                  url: place.url,
                  reviewSnippets: place.review_snippets,
                };
              }
            }
          }
        } else if (step.type === 'model_output') {
          const blocks = (step as unknown as { content?: Array<{ type: string; annotations?: Array<Record<string, unknown>> }> }).content ?? [];
          for (const block of blocks) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                const url = typeof ann.url === 'string' ? ann.url : '';
                if (!url) continue;
                if (ann.type === 'place_citation') {
                  if (!placesByUrl[url]) {
                    placesByUrl[url] = {
                      name: typeof ann.name === 'string' ? ann.name : undefined,
                      url,
                      reviewSnippets: Array.isArray(ann.review_snippets) ? ann.review_snippets : undefined,
                    };
                  }
                } else if (ann.type === 'url_citation') {
                  if (groundingMode === 'maps') {
                    if (!placesByUrl[url]) {
                      placesByUrl[url] = {
                        name: typeof ann.title === 'string' ? ann.title : undefined,
                        url,
                      };
                    }
                  } else if (!seenSources.has(url)) {
                    seenSources.add(url);
                    sources.push({
                      url,
                      title: typeof ann.title === 'string' ? ann.title : undefined,
                    });
                  }
                }
              }
            }
          }
        }
      }

      return res.json({
        text: interaction.output_text ?? '',
        sources,
        places: Object.values(placesByUrl),
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 2. Admin Listing AI Description Generator
  app.post('/api/ai/listing-description', async (req, res) => {
    try {
      getApiKey();
      const { category, title, price, location, extraNotes } = req.body as {
        category?: string;
        title?: string;
        price?: string;
        location?: string;
        extraNotes?: string;
      };
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Write a crisp, persuasive 2-3 sentence marketplace listing description for Yasheikh Express in Maiduguri/Borno State.\nCategory: ${category || 'General'}\nTitle: ${title || 'Verified Listing'}\nPrice: ${price || 'Negotiable'}\nLocation: ${location || 'Maiduguri, Borno State'}\nNotes: ${extraNotes || 'Direct inspection and buyer/admin chat available.'}`,
        system_instruction: 'Write concise, factual marketplace copy in plain text without markdown headings or emojis.',
        store: false,
      });
      return res.json({ description: interaction.output_text ?? '' });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 2b. AI Agent — Global Product & Company Sourcing (Google Search Grounding)
  app.post('/api/ai/global-source', async (req, res) => {
    try {
      getApiKey();
      const {
        query,
        region = 'Worldwide',
        quantity = '',
        destination = 'Maiduguri, Borno State, Nigeria',
      } = req.body as {
        query?: string;
        region?: string;
        quantity?: string;
        destination?: string;
      };

      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: 'Please enter a product or company to search.' });
      }
      if (query.trim().length > 400) {
        return res.status(400).json({ error: 'Search query is too long (max 400 characters).' });
      }

      const safeRegion = typeof region === 'string' && region.trim() ? region.trim().slice(0, 60) : 'Worldwide';
      const safeQty = typeof quantity === 'string' ? quantity.trim().slice(0, 80) : '';
      const safeDest =
        typeof destination === 'string' && destination.trim()
          ? destination.trim().slice(0, 120)
          : 'Maiduguri, Borno State, Nigeria';

      const prompt = [
        `Find real, established manufacturers, exporters, wholesalers, or verified companies for: "${query.trim()}".`,
        `Preferred sourcing region: ${safeRegion}.`,
        safeQty ? `Estimated order scale/quantity: ${safeQty}.` : '',
        `Destination market: ${safeDest}.`,
        'Structure your answer concisely in clean plain sections:',
        '1. Verified Companies & Suppliers (4 to 6 real companies/marketplaces with country, specialty, and official website or trade portal URL if found).',
        '2. How to Verify & Contact Safely (key checks before paying, e.g., trade assurance, sample orders, business registration, LC/escrow).',
        '3. Shipping & Import Tips to Nigeria / Maiduguri (best ports/corridors such as Apapa/Tin Can/air cargo to Kano/Abuja/Maiduguri, customs notes).',
        '4. Suggested Outreach Message (short 2-3 sentence inquiry ready to email or send on WhatsApp to a supplier).',
        'Only mention real companies returned by web search; never invent phone numbers, emails, or URLs.',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction:
          'You are the Yasheikh Express Global Sourcing AI Agent helping business owners in Maiduguri, Borno State, Nigeria find real suppliers, manufacturers, and partner companies worldwide. Always rely on live Google Search results, be accurate and practical, never fabricate contact details or URLs, and avoid emojis or raw markdown tables.',
        tools: [{ type: 'google_search' }] as never,
        store: false,
      });

      const sources: Array<{ url: string; title?: string }> = [];
      const seenSources = new Set<string>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          const blocks =
            (step as unknown as {
              content?: Array<{ type: string; annotations?: Array<Record<string, unknown>> }>;
            }).content ?? [];
          for (const block of blocks) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && typeof ann.url === 'string' && ann.url && !seenSources.has(ann.url)) {
                  seenSources.add(ann.url);
                  sources.push({
                    url: ann.url,
                    title: typeof ann.title === 'string' ? ann.title : undefined,
                  });
                }
              }
            }
          }
        }
      }

      return res.json({
        text: interaction.output_text ?? '',
        sources,
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 2c. AI Agent — Customer Message & Inquiry Reply Assistant
  app.post('/api/ai/reply-draft', async (req, res) => {
    try {
      getApiKey();
      const {
        customerMessage,
        listingTitle = '',
        listingPrice = '',
        tone = 'Friendly',
        language = 'English',
        role = 'admin',
        extraContext = '',
      } = req.body as {
        customerMessage?: string;
        listingTitle?: string;
        listingPrice?: string;
        tone?: 'Friendly' | 'Formal' | 'Negotiation' | 'Follow-Up';
        language?: 'English' | 'Hausa';
        role?: 'admin' | 'agent' | 'buyer';
        extraContext?: string;
      };

      if (!customerMessage || typeof customerMessage !== 'string' || !customerMessage.trim()) {
        return res.status(400).json({ error: 'Please paste or enter the message to reply to.' });
      }
      if (customerMessage.trim().length > 2000) {
        return res.status(400).json({ error: 'Message is too long (max 2,000 characters).' });
      }

      const roleLabel =
        role === 'agent'
          ? 'a verified Yasheikh Express agent'
          : role === 'buyer'
          ? 'a polite buyer messaging a seller/admin'
          : 'Mustapha Bukar / Admin of Yasheikh Express Online Marketplace';

      const prompt = [
        `Draft a ready-to-send reply as ${roleLabel}.`,
        `Tone: ${tone}. Language: ${language}.`,
        listingTitle ? `Listing/Product: ${listingTitle}` : '',
        listingPrice ? `Listed Price: ${listingPrice}` : '',
        extraContext ? `Extra instructions: ${extraContext}` : '',
        `Message received:\n"${customerMessage.trim()}"`,
        'Return only the reply message text itself in plain text, clear and concise (2 to 5 sentences), with no quotation marks, headings, or explanations.',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You write clear, trustworthy, culturally respectful replies for Yasheikh Express Online Marketplace in Maiduguri & Borno State, Nigeria. Company fee is 1% of product sale price; official installment wallets are Opay 8107041096 and Moniepoint Business 3007918111 (GALTIMARI MUSTAPHA BUKAR). Never invent unverified prices, promises, or personal details. Never include emojis unless the message clearly warrants one.',
        store: false,
      });

      return res.json({ reply: (interaction.output_text ?? '').trim() });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 3. Multimodal Image Analysis (using gemini-4-hydrogen so it works on free & paid keys)
  app.post('/api/ai/analyze-image', async (req, res) => {
    try {
      getApiKey();
      const { imageBase64, mimeType, prompt } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        prompt?: string;
      };
      if (!imageBase64 || !mimeType) {
        return res.status(400).json({ error: 'imageBase64 and mimeType are required.' });
      }
      const cleanData = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: cleanData,
          },
          {
            type: 'text',
            text:
              prompt?.trim() ||
              'Analyze this item or property for Yasheikh Express (Maiduguri, Borno State). Describe visible condition, key features, potential defects to inspect in person, and suggested listing details.',
          },
        ],
        store: false,
      });
      return res.json({ text: interaction.output_text ?? '' });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 4. Document Understanding (.pdf, .docx, .xlsx, .pptx, .txt)
  app.post('/api/ai/analyze-doc', async (req, res) => {
    try {
      getApiKey();
      const { docBase64, mimeType, fileName, prompt } = req.body as {
        docBase64?: string;
        mimeType?: string;
        fileName?: string;
        prompt?: string;
      };
      if (!docBase64 || !mimeType) {
        return res.status(400).json({ error: 'docBase64 and mimeType are required.' });
      }
      const cleanData = docBase64.includes(',') ? docBase64.split(',')[1] : docBase64;
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: [
          {
            type: 'document',
            mime_type: mimeType,
            data: cleanData,
          },
          {
            type: 'text',
            text:
              prompt?.trim() ||
              `Review this document (${fileName || 'uploaded file'}) for Yasheikh Express. Summarize key parties, amounts, property/vehicle details, payment terms, obligations, and any verification items to double-check.`,
          },
        ],
        store: false,
      });
      return res.json({ text: interaction.output_text ?? '' });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 5. Audio Transcription (gemini-3.5-transcribe on v1beta)
  app.post('/api/ai/transcribe', async (req, res) => {
    try {
      getApiKey();
      const { audioBase64, mimeType, prompt } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        prompt?: string;
      };
      if (!audioBase64 || !mimeType) {
        return res.status(400).json({ error: 'audioBase64 and mimeType are required.' });
      }
      const cleanData = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: cleanData,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: prompt?.trim() || 'Transcribe this audio accurately, preserving clear punctuation.',
          },
        ],
        store: false,
      });
      return res.json({ text: interaction.output_text ?? '' });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 6. Multimodal Semantic Search & Match (gemini-embedding-2)
  app.post('/api/ai/smart-match', async (req, res) => {
    try {
      getApiKey();
      const {
        queryText,
        imageBase64,
        imageMimeType,
        audioBase64,
        audioMimeType,
        listings = [],
      } = req.body as {
        queryText?: string;
        imageBase64?: string;
        imageMimeType?: string;
        audioBase64?: string;
        audioMimeType?: string;
        listings?: Array<{
          id: string;
          title: string;
          category: string;
          price: string;
          location: string;
          description: string;
        }>;
      };

      const queryParts: Array<string | { inlineData: { data: string; mimeType: string } }> = [];
      if (queryText && queryText.trim()) queryParts.push(queryText.trim());
      if (imageBase64 && imageMimeType) {
        const cleanImg = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        queryParts.push({ inlineData: { data: cleanImg, mimeType: imageMimeType } });
      }
      if (audioBase64 && audioMimeType) {
        const cleanAud = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
        queryParts.push({ inlineData: { data: cleanAud, mimeType: audioMimeType } });
      }

      if (queryParts.length === 0) {
        return res.status(400).json({ error: 'Provide a text query, image, or audio clip to match.' });
      }
      if (!listings.length) {
        return res.json({ matches: [] });
      }

      const queryRes = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: queryParts as never,
      });
      const queryVec = queryRes.embeddings?.[0]?.values;
      if (!queryVec || !queryVec.length) {
        throw new Error('Could not compute query embedding.');
      }

      const itemTexts = listings.map(
        (l) => `${l.title} | Category: ${l.category} | Location: ${l.location} | Price: ${l.price} | ${l.description}`
      );
      const itemRes = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: itemTexts,
      });

      const matches = listings
        .map((item, idx) => {
          const vec = itemRes.embeddings?.[idx]?.values ?? [];
          return {
            id: item.id,
            score: vec.length ? cosineSimilarity(queryVec, vec) : 0,
          };
        })
        .sort((a, b) => b.score - a.score);

      return res.json({ matches });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 7. Genie 4 Ephemeral Session Token Minting (models/genie-4, v1beta)
  app.post('/api/genie/session', async (_req, res) => {
    try {
      getApiKey();
      const interaction = await genieAi.interactions.create({
        model: 'models/genie-4',
        api_version: 'v1beta',
      });
      const tokenResp = await genieAi.interactions.authTokens.create(interaction.id, {
        api_version: 'v1beta',
      });
      return res.json({
        interactionId: interaction.id,
        authToken: tokenResp.auth_token,
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  const server = http.createServer(app);

  // 8. WebSocket Bridge for Gemini Live Voice (gemini-4-live) & Live Transcription (gemini-3.5-transcribe-live)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const pathname = (request.url || '').split('?')[0];
    if (pathname === '/ws/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', async (clientWs: WebSocket, req) => {
    const reqUrl = new URL(req.url || '/ws/live', `http://${req.headers.host || 'localhost'}`);
    const mode = reqUrl.searchParams.get('mode') === 'transcribe' ? 'transcribe' : 'voice';

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    try {
      getApiKey();
      if (mode === 'transcribe') {
        session = await liveAi.live.connect({
          model: 'gemini-3.5-transcribe-live',
          config: {
            responseModalities: [Modality.TEXT],
            inputAudioTranscription: {
              languageCodes: [],
            },
          },
          callbacks: {
            onmessage: (message: LiveServerMessage) => {
              if (clientWs.readyState !== WebSocket.OPEN) return;
              const content = message.serverContent as unknown as {
                interimInputTranscription?: { text?: string };
                inputTranscription?: { text?: string };
              };
              if (content?.interimInputTranscription?.text) {
                clientWs.send(
                  JSON.stringify({ type: 'interim', text: content.interimInputTranscription.text })
                );
              }
              if (content?.inputTranscription?.text) {
                clientWs.send(
                  JSON.stringify({ type: 'transcript', text: content.inputTranscription.text })
                );
              }
            },
            onerror: (e: unknown) => {
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(
                  JSON.stringify({ type: 'error', error: e instanceof Error ? e.message : String(e) })
                );
              }
            },
          },
        });
      } else {
        session = await liveAi.live.connect({
          model: 'gemini-4-live',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction:
              'You are the live voice assistant for Yasheikh Express Online Marketplace in Maiduguri & Borno State, Nigeria. Help callers inquire about Land, Houses for Sale or Rent, Vehicles, Electronics, Clothes / Fashion, installment wallets (Opay 8107041096 / Moniepoint Business 3007918111 — GALTIMARI MUSTAPHA BUKAR), and property inspections clearly and warmly.',
          },
          callbacks: {
            onmessage: (message: LiveServerMessage) => {
              if (clientWs.readyState !== WebSocket.OPEN) return;
              const content = message.serverContent;
              if (content?.inputTranscription?.text) {
                clientWs.send(
                  JSON.stringify({ type: 'inputTranscript', text: content.inputTranscription.text })
                );
              }
              if (content?.outputTranscription?.text) {
                clientWs.send(
                  JSON.stringify({ type: 'outputTranscript', text: content.outputTranscription.text })
                );
              }
              for (const part of content?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  clientWs.send(JSON.stringify({ type: 'audio', audio: part.inlineData.data }));
                }
              }
              if (content?.interrupted) {
                clientWs.send(JSON.stringify({ type: 'interrupted' }));
              }
            },
            onerror: (e: unknown) => {
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(
                  JSON.stringify({ type: 'error', error: e instanceof Error ? e.message : String(e) })
                );
              }
            },
          },
        });
      }

      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'ready', mode }));
      }
    } catch (err) {
      const { message } = extractApiError(err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'error', error: message }));
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const payload = JSON.parse(raw.toString()) as { audio?: string; text?: string };
        if (payload.audio) {
          session.sendRealtimeInput({
            audio: { data: payload.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (payload.text) {
          session.sendRealtimeInput({ text: payload.text });
        }
      } catch {
        // ignore malformed chunk
      }
    });

    clientWs.on('close', () => {
      if (session) {
        try {
          session.close();
        } catch {
          // ignore
        }
        session = null;
      }
    });
  });

  // --- Account Dashboard API (OpenAPI 3.1.0) under /api/v1 ---
  type V1OrderState = 'UNPAID' | 'TO_SHIP' | 'TO_RECEIVE' | 'TO_REVIEW' | 'CLOSED';
  interface V1RefundCase {
    refundId: string;
    orderId: string;
    status: 'REQUESTED' | 'PROCESSING' | 'DONE';
    reason: string;
    amount: number;
  }
  interface V1Order {
    orderId: string;
    state: V1OrderState;
    total: number;
    currency: string;
    createdAt: string;
    shippingAddressId?: string;
    refundCase?: V1RefundCase;
  }
  interface V1Address {
    addressId: string;
    recipient: string;
    line1: string;
    city: string;
    country: string;
  }
  interface V1AccountStore {
    profile: {
      userId: string;
      displayName: string;
      avatarUrl?: string;
      settings: { notificationOptIn: boolean; locale: string };
    };
    orders: V1Order[];
    refunds: V1RefundCase[];
    addresses: V1Address[];
  }

  const VALID_ORDER_STATES = new Set<V1OrderState>([
    'UNPAID',
    'TO_SHIP',
    'TO_RECEIVE',
    'TO_REVIEW',
    'CLOSED',
  ]);
  const v1Stores = new Map<string, V1AccountStore>();

  const MAX_V1_STORES = 500;
  function getOrCreateV1Store(sessionKey: string): V1AccountStore {
    let store = v1Stores.get(sessionKey);
    if (!store) {
      if (v1Stores.size >= MAX_V1_STORES) {
        const oldestKey = v1Stores.keys().next().value;
        if (oldestKey) v1Stores.delete(oldestKey);
      }
      store = {
        profile: {
          userId: `tb${sessionKey.slice(0, 12)}`,
          displayName: '',
          settings: { notificationOptIn: true, locale: 'en-NG' },
        },
        orders: [],
        refunds: [],
        addresses: [],
      };
      v1Stores.set(sessionKey, store);
    }
    return store;
  }

  function isSafeHttpUrl(raw: string): boolean {
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  function requireV1Bearer(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authorization Bearer token is required.' });
    }
    const token = auth.slice(7).trim();
    if (token.length < 8 || token.length > 4096 || /\s/.test(token)) {
      return res.status(401).json({ error: 'Invalid Bearer token format.' });
    }
    const sessionKey = crypto.createHash('sha256').update(token, 'utf8').digest('hex').slice(0, 24);
    (req as express.Request & { v1SessionKey?: string }).v1SessionKey = sessionKey;
    return next();
  }

  function getV1Store(req: express.Request): V1AccountStore {
    const key = (req as express.Request & { v1SessionKey?: string }).v1SessionKey || 'anon';
    return getOrCreateV1Store(key);
  }

  // Public OpenAPI 3.1.0 contract document
  app.get('/api/v1/openapi.json', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.json(ACCOUNT_DASHBOARD_OPENAPI_SPEC);
  });

  // Account
  app.get('/api/v1/account/me', requireV1Bearer, (req, res) => {
    const store = getV1Store(req);
    return res.json(store.profile);
  });

  app.patch('/api/v1/account/settings', requireV1Bearer, (req, res) => {
    const store = getV1Store(req);
    const body = (req.body || {}) as {
      notificationOptIn?: unknown;
      locale?: unknown;
      displayName?: unknown;
      avatarUrl?: unknown;
    };
    if (typeof body.notificationOptIn === 'boolean') {
      store.profile.settings.notificationOptIn = body.notificationOptIn;
    }
    if (typeof body.locale === 'string') {
      const cleanLocale = body.locale.trim().slice(0, 16);
      if (!/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,4})?$/.test(cleanLocale)) {
        return res.status(400).json({ error: 'Invalid locale format (e.g. en-NG).' });
      }
      store.profile.settings.locale = cleanLocale;
    }
    if (typeof body.displayName === 'string') {
      store.profile.displayName = body.displayName.trim().slice(0, 80);
    }
    if (typeof body.avatarUrl === 'string' && body.avatarUrl.trim()) {
      const cleanUrl = body.avatarUrl.trim().slice(0, 500);
      if (!isSafeHttpUrl(cleanUrl)) {
        return res.status(400).json({ error: 'avatarUrl must use http:// or https://.' });
      }
      store.profile.avatarUrl = cleanUrl;
    }
    return res.json(store.profile);
  });

  function parsePagination(req: express.Request): { page: number; pageSize: number } {
    const rawPage = Number.parseInt(String(req.query.page ?? '1'), 10);
    const rawSize = Number.parseInt(String(req.query.pageSize ?? '20'), 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(rawPage, 1000) : 1;
    const pageSize = Number.isFinite(rawSize) && rawSize >= 1 ? Math.min(rawSize, 100) : 20;
    return { page, pageSize };
  }

  function sendOrderEnvelope(req: express.Request, res: express.Response, rows: V1Order[]) {
    const { page, pageSize } = parsePagination(req);
    const start = (page - 1) * pageSize;
    const items = rows.slice(start, start + pageSize);
    res.setHeader('x-count', String(rows.length));
    return res.json({
      count: rows.length,
      items,
      page,
      pageSize,
    });
  }

  const OFFICIAL_MARKETPLACE_WALLETS = [
    {
      provider: 'Moniepoint Business',
      accountNumber: '3007918111',
      accountName: 'GALTIMARI MUSTAPHA BUKAR',
      currency: 'NGN',
    },
    {
      provider: 'Opay',
      accountNumber: '8107041096',
      currency: 'NGN',
    },
  ] as const;

  const OFFICIAL_MARKETPLACE_WALLET = {
    provider: 'Moniepoint Business',
    accountNumber: '3007918111',
    accountName: 'GALTIMARI MUSTAPHA BUKAR',
    currency: 'NGN',
    wallets: OFFICIAL_MARKETPLACE_WALLETS,
  } as const;

  app.get('/api/v1/account/wallet', requireV1Bearer, (_req, res) => {
    return res.json(OFFICIAL_MARKETPLACE_WALLET);
  });

  // Dashboard aggregate (single call returning all tile, wallet & notification counts)
  app.get('/api/v1/account/dashboard', requireV1Bearer, (req, res) => {
    const store = getV1Store(req);
    let toPay = 0;
    let toShip = 0;
    let toReceive = 0;
    let toReview = 0;
    for (const o of store.orders) {
      if (o.state === 'UNPAID') toPay += 1;
      else if (o.state === 'TO_SHIP') toShip += 1;
      else if (o.state === 'TO_RECEIVE') toReceive += 1;
      else if (o.state === 'TO_REVIEW') toReview += 1;
    }
    const activeRefunds = store.refunds.filter((r) => r.status !== 'DONE').length;
    const total = store.orders.length;
    return res.json({
      orders: {
        toPay,
        toShip,
        toReceive,
        toReview,
        refund: activeRefunds,
        total,
      },
      refunds: activeRefunds,
      coupons: 0,
      unreadNotifications: 0,
      wallet: OFFICIAL_MARKETPLACE_WALLET,
      updatedAt: new Date().toISOString(),
    });
  });

  // Orders (read-model filter projections with { count, items, page, pageSize } envelope)
  app.get('/api/v1/orders', requireV1Bearer, (req, res) => {
    const store = getV1Store(req);
    const stateParam = typeof req.query.state === 'string' ? req.query.state.trim().toUpperCase() : '';
    if (stateParam && !VALID_ORDER_STATES.has(stateParam as V1OrderState)) {
      return res.status(400).json({ error: 'Invalid state filter.' });
    }
    const rows = stateParam
      ? store.orders.filter((o) => o.state === stateParam)
      : store.orders;
    return sendOrderEnvelope(req, res, rows);
  });

  const orderProjectionRoute = (subPath: string, targetState: V1OrderState) => {
    app.get(`/api/v1/orders/${subPath}`, requireV1Bearer, (req, res) => {
      const rows = getV1Store(req).orders.filter((o) => o.state === targetState);
      return sendOrderEnvelope(req, res, rows);
    });
  };
  orderProjectionRoute('to-pay', 'UNPAID');
  orderProjectionRoute('to-ship', 'TO_SHIP');
  orderProjectionRoute('to-receive', 'TO_RECEIVE');
  orderProjectionRoute('to-review', 'TO_REVIEW');

  // Refunds (child entity of Order with { count, items } envelope)
  app.get('/api/v1/refunds', requireV1Bearer, (req, res) => {
    const rows = getV1Store(req).refunds;
    res.setHeader('x-count', String(rows.length));
    return res.json({ count: rows.length, items: rows });
  });

  app.post('/api/v1/orders/:orderId/refund', requireV1Bearer, (req, res) => {
    const orderId = String(req.params.orderId || '').trim();
    if (!orderId || orderId.length > 100 || !/^[a-zA-Z0-9_-]+$/.test(orderId)) {
      return res.status(400).json({ error: 'Invalid orderId.' });
    }
    const body = (req.body || {}) as { reason?: unknown; amount?: unknown };
    const reason =
      typeof body.reason === 'string' && body.reason.trim()
        ? body.reason.trim().slice(0, 200)
        : 'Refund Request';
    const rawAmt = Number(body.amount);
    const amount = Number.isFinite(rawAmt) && rawAmt >= 0 && rawAmt <= 500000000 ? rawAmt : 0;

    const store = getV1Store(req);
    const refundCase: V1RefundCase = {
      refundId: `ref_${crypto.randomBytes(6).toString('hex')}`,
      orderId,
      status: 'REQUESTED',
      reason,
      amount,
    };
    store.refunds.unshift(refundCase);
    const matched = store.orders.find((o) => o.orderId === orderId);
    if (matched) {
      matched.refundCase = refundCase;
    }
    return res.status(201).json(refundCase);
  });

  // Services
  app.get('/api/v1/services/overseas-ship', requireV1Bearer, (_req, res) => res.json([]));

  app.get('/api/v1/services/shipping-address', requireV1Bearer, (req, res) => {
    const rows = getV1Store(req).addresses;
    res.setHeader('x-count', String(rows.length));
    return res.json(rows);
  });

  app.post('/api/v1/services/shipping-address', requireV1Bearer, (req, res) => {
    const body = (req.body || {}) as {
      recipient?: unknown;
      line1?: unknown;
      city?: unknown;
      country?: unknown;
    };
    const recipient = typeof body.recipient === 'string' ? body.recipient.trim().slice(0, 100) : '';
    const line1 = typeof body.line1 === 'string' ? body.line1.trim().slice(0, 200) : '';
    const city =
      typeof body.city === 'string' && body.city.trim()
        ? body.city.trim().slice(0, 80)
        : 'Maiduguri, Borno State';
    const country =
      typeof body.country === 'string' && body.country.trim()
        ? body.country.trim().toUpperCase().slice(0, 8)
        : 'NG';

    if (!recipient || !line1) {
      return res.status(400).json({ error: 'recipient and line1 are required.' });
    }
    const created: V1Address = {
      addressId: `addr_${crypto.randomBytes(6).toString('hex')}`,
      recipient,
      line1,
      city,
      country,
    };
    getV1Store(req).addresses.unshift(created);
    return res.status(201).json(created);
  });

  app.get('/api/v1/services/followed-stores', requireV1Bearer, (_req, res) => res.json([]));
  app.get('/api/v1/services/favorites', requireV1Bearer, (_req, res) => res.json([]));
  app.get('/api/v1/services/browsing-history', requireV1Bearer, (_req, res) => res.json([]));
  app.get('/api/v1/services/help-center', requireV1Bearer, (_req, res) =>
    res.json({
      supportEmail: 'yasheikhexpress@gmail.com',
      phone: '08107041096',
      location: 'Galtimari Village, Maiduguri, Borno State, Nigeria',
    })
  );
  app.get('/api/v1/services/pay-later', requireV1Bearer, (_req, res) =>
    res.json({ availableLimit: 0, currency: 'NGN', nextDueDate: null })
  );
  app.get('/api/v1/services/plus', requireV1Bearer, (_req, res) =>
    res.json({ tier: 'PLUS', active: false, expiresAt: null })
  );
  app.get('/api/v1/services/88-solution', requireV1Bearer, (_req, res) =>
    res.json({ tier: 'SOLUTION_88', active: false, expiresAt: null })
  );
  app.get('/api/v1/services/coupons', requireV1Bearer, (_req, res) => {
    res.setHeader('x-count', '0');
    return res.json({ count: 0, items: [] });
  });

  // Return JSON 404 for unknown /api/* routes instead of falling through to SPA HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Return clean JSON errors for /api/* routes (e.g., malformed JSON payloads)
  app.use('/api', (err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) {
      return next(err);
    }
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message = status === 400 ? 'Invalid request payload.' : 'Unexpected server error.';
    return res.status(status).json({ error: message });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    const distIndexPath = path.join(distDir, 'index.html');
    const cachedIndexHtml = fs.existsSync(distIndexPath)
      ? fs.readFileSync(distIndexPath, 'utf-8')
      : null;

    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (filePath.endsWith('sw.js') || filePath.endsWith('registerSW.js') || filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (cachedIndexHtml) {
        const html = injectSeoMeta(cachedIndexHtml, req);
        res
          .status(200)
          .set({
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-cache',
          })
          .end(html);
      } else {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(distIndexPath);
      }
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.get('*', async (req, res, next) => {
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(indexPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        html = injectSeoMeta(html, req);
        res
          .status(200)
          .set({
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-cache',
          })
          .end(html);
      } catch (e) {
        next(e);
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Yasheikh Express server listening on http://localhost:${PORT}`);
  });

  // Clean shutdown on container restarts or deploys
  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}; shutting down gracefully...`);
    wss.clients.forEach((client) => {
      try {
        client.close();
      } catch {
        // ignore
      }
    });
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Yasheikh Express server:', err);
  process.exit(1);
});
