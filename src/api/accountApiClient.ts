import { OrderState } from '../types/orderLifecycle.ts';
import { DashboardCounts, WalletAccount } from './accountOpenApiSpec.ts';

export interface ListEnvelope<T = unknown> {
  count: number;
  items: T[];
  page?: number;
  pageSize?: number;
}

export interface ApiCallResult<T = unknown> {
  ok: boolean;
  status: number;
  xCount: string | null;
  path: string;
  method: 'GET' | 'POST' | 'PATCH';
  data: T;
}

// Keep bearer token strictly in JS memory (never persisted in localStorage/sessionStorage)
let inMemoryBearerToken: string | null = null;

function generateEphemeralToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ysx_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `ysx_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function setAccountApiToken(token: string | null) {
  inMemoryBearerToken = token && token.trim().length >= 8 ? token.trim() : null;
}

export function getAccountApiToken(): string {
  if (!inMemoryBearerToken) {
    inMemoryBearerToken = generateEphemeralToken();
  }
  return inMemoryBearerToken;
}

async function requestV1<T = unknown>(
  method: 'GET' | 'POST' | 'PATCH',
  path: string,
  body?: Record<string, unknown>
): Promise<ApiCallResult<T>> {
  const token = getAccountApiToken();
  const res = await fetch(`/api/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const xCount = res.headers.get('x-count');
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return {
    ok: res.ok,
    status: res.status,
    xCount,
    path,
    method,
    data: data as T,
  };
}

export const accountApiClient = {
  getAccount: () => requestV1('GET', '/account/me'),
  getWallet: () => requestV1<WalletAccount>('GET', '/account/wallet'),
  getDashboard: () => requestV1<DashboardCounts>('GET', '/account/dashboard'),
  updateSettings: (payload: {
    notificationOptIn?: boolean;
    locale?: string;
    displayName?: string;
    avatarUrl?: string;
  }) => requestV1('PATCH', '/account/settings', payload),
  listOrders: (state?: OrderState, page = 1, pageSize = 20) => {
    const params = new URLSearchParams();
    if (state) params.set('state', state);
    params.set('page', String(page));
    params.set('pageSize', String(pageSize));
    return requestV1<ListEnvelope>('GET', `/orders?${params.toString()}`);
  },
  listToPay: () => requestV1<ListEnvelope>('GET', '/orders/to-pay'),
  listToShip: () => requestV1<ListEnvelope>('GET', '/orders/to-ship'),
  listToReceive: () => requestV1<ListEnvelope>('GET', '/orders/to-receive'),
  listToReview: () => requestV1<ListEnvelope>('GET', '/orders/to-review'),
  listRefunds: () => requestV1<ListEnvelope>('GET', '/refunds'),
  createRefundCase: (orderId: string, payload: { reason?: string; amount?: number }) =>
    requestV1('POST', `/orders/${encodeURIComponent(orderId)}/refund`, payload),
  getOverseasShip: () => requestV1('GET', '/services/overseas-ship'),
  listAddresses: () => requestV1('GET', '/services/shipping-address'),
  createAddress: (payload: {
    recipient: string;
    line1: string;
    city?: string;
    country?: string;
  }) => requestV1('POST', '/services/shipping-address', payload),
  listFollowedStores: () => requestV1('GET', '/services/followed-stores'),
  listFavorites: () => requestV1('GET', '/services/favorites'),
  listBrowsingHistory: () => requestV1('GET', '/services/browsing-history'),
  getHelpCenter: () => requestV1('GET', '/services/help-center'),
  getPayLater: () => requestV1('GET', '/services/pay-later'),
  getPlusMembership: () => requestV1('GET', '/services/plus'),
  get88SolutionMembership: () => requestV1('GET', '/services/88-solution'),
  listCoupons: () => requestV1<ListEnvelope>('GET', '/services/coupons'),
  testGet: (path: string) => requestV1('GET', path),
};
