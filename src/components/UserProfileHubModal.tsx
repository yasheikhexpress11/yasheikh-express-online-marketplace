import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CalendarClock,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Code2,
  Compass,
  Copy,
  CornerDownRight,
  CreditCard,
  Crown,
  ExternalLink,
  GitBranch,
  Globe,
  Headphones,
  Heart,
  History,
  Layers,
  Lightbulb,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Moon,
  Package,
  Plane,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  Ticket,
  Trash2,
  Truck,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  AgentApplication,
  DealMilestone,
  DisputeTicket,
  FavoriteRecord,
  Listing,
  ListingReview,
  PaymentNotice,
  PriceOffer,
  TokenWallet,
} from '../types/marketplace.ts';
import { AppLang } from '../lib/i18n.ts';
import {
  MarketplaceHubDataProps,
  MarketplaceServicesHub,
} from './MarketplaceServicesHub.tsx';
import {
  buildPartnershipEmailDraft,
  MARKETPLACE_CATEGORIES,
  MARKETPLACE_STORES_DIRECTORY,
  MarketplaceCategoryId,
  PARTNERSHIP_TRACKS,
  PartnershipTrackId,
} from '../data/partnerMarketplaces.ts';
import mascotCowAvatar from '../assets/images/mascot_cow_avatar_1798369715467.jpg';
import {
  countByState,
  MyOrdersFilterKey,
  OrderEntity,
  parseNgnAmount,
  RefundCase,
  RefundCaseStatus,
  SERVICE_TILE_LOGIC_MAP,
  STATE_MACHINE_SPEC,
} from '../types/orderLifecycle.ts';
import {
  ACCOUNT_DASHBOARD_OPENAPI_SPEC,
  DashboardCounts,
  OPENAPI_ENDPOINT_GROUPS,
  OpenApiEndpointItem,
} from '../api/accountOpenApiSpec.ts';
import { accountApiClient, ApiCallResult } from '../api/accountApiClient.ts';

export type OrderFilterKey = MyOrdersFilterKey;
export type AccountSubView =
  | 'main'
  | 'orders'
  | 'coupons'
  | 'credit'
  | 'disputes'
  | 'settings'
  | 'help'
  | 'suggestion'
  | 'overseas'
  | 'addresses'
  | 'stores'
  | 'history'
  | 'payLater'
  | 'plus'
  | 'vip88';

type AccountMainTab = 'account' | 'hub' | 'travelShop';

interface UserSuggestion {
  id: string;
  topic: string;
  message: string;
  time: string;
}

interface SavedShippingAddress {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  address: string;
  city: string;
  isDefault: boolean;
}

const AVATAR_KEY_PREFIX = 'ysx_avatar_v1_';
const NAME_KEY_PREFIX = 'ysx_displayname_v1_';
const ADDRESS_KEY_PREFIX = 'ysx_shipping_addr_v1_';
const FOLLOWED_STORES_PREFIX = 'ysx_followed_stores_v1_';
const SUGGESTIONS_KEY = 'ysx_suggestions_v1';

function buildTbHandle(email?: string | null, uid?: string): string {
  const source = email?.split('@')[0] || uid?.slice(0, 8) || 'member';
  const cleaned = source.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'member';
  return `tb${cleaned}`;
}

export function UserProfileHubModal({
  open,
  onClose,
  initialSubView,
  userUid,
  userEmail,
  defaultName,
  signedIn,
  favorites,
  payments,
  offers,
  deals,
  disputes,
  reviews,
  tokenWallet,
  recentlyViewedListings = [],
  onClearRecentlyViewed,
  acceptedStores = [],
  theme,
  lang,
  onToggleTheme,
  onChangeLang,
  onOpenWishList,
  onOpenAuth,
  onSignOut,
  onOpenChatAdmin,
  onOpenLegal,
  onOpenNotifications,
  onOpenDispute,
  onOpenListing,
  onOpenPaymentSection,
  onSubmitSuggestion,
  compressPhotoFile,
  onToast,
  hubData,
}: {
  open: boolean;
  onClose: () => void;
  initialSubView?: 'main' | 'orders' | 'coupons' | 'credit' | 'disputes' | 'settings' | 'help';
  userUid?: string;
  userEmail?: string | null;
  defaultName?: string | null;
  signedIn: boolean;
  favorites: FavoriteRecord[];
  payments: PaymentNotice[];
  offers: PriceOffer[];
  deals: DealMilestone[];
  disputes: DisputeTicket[];
  reviews: ListingReview[];
  tokenWallet?: TokenWallet;
  recentlyViewedListings?: Listing[];
  onClearRecentlyViewed?: () => void;
  acceptedStores?: AgentApplication[];
  theme: 'light' | 'dark';
  lang: AppLang;
  onToggleTheme: () => void;
  onChangeLang: (l: AppLang) => void;
  onOpenWishList: () => void;
  onOpenAuth: () => void;
  onSignOut: () => Promise<void>;
  onOpenChatAdmin: () => void;
  onOpenLegal: (tab: 'terms' | 'privacy' | 'refund' | 'faq') => void;
  onOpenNotifications: () => void;
  onOpenDispute: (payload: {
    dealId?: string;
    listingTitle: string;
    openedByName: string;
    openedByPhone: string;
    reason: string;
    details: string;
  }) => Promise<boolean>;
  onOpenListing?: (listingId: string) => void;
  onOpenPaymentSection?: () => void;
  onSubmitSuggestion: (topic: string, message: string) => Promise<void>;
  compressPhotoFile: (file: File) => Promise<string | null>;
  onToast: (msg: string) => void;
  hubData?: MarketplaceHubDataProps;
}) {
  const storageId = userUid || 'guest';
  const [subView, setSubView] = useState<AccountSubView>('main');
  const [mainTab, setMainTab] = useState<AccountMainTab>('account');
  const [orderFilter, setOrderFilter] = useState<OrderFilterKey>('all');
  const [showSpecPanel, setShowSpecPanel] = useState(false);
  const [specTab, setSpecTab] = useState<'stateMachine' | 'openApi'>('stateMachine');
  const [apiTestResult, setApiTestResult] = useState<ApiCallResult | null>(null);
  const [apiTestBusy, setApiTestBusy] = useState<string | null>(null);
  const [dashboardSnapshot, setDashboardSnapshot] = useState<DashboardCounts | null>(null);
  const [dashboardBusy, setDashboardBusy] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(AVATAR_KEY_PREFIX + storageId) || '';
    } catch {
      return '';
    }
  });
  const [customName, setCustomName] = useState<string>(() => {
    try {
      return localStorage.getItem(NAME_KEY_PREFIX + storageId) || '';
    } catch {
      return '';
    }
  });
  const [nameDraft, setNameDraft] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Saved shipping addresses (persisted per user in localStorage)
  const [addresses, setAddresses] = useState<SavedShippingAddress[]>(() => {
    try {
      const raw = localStorage.getItem(ADDRESS_KEY_PREFIX + storageId);
      return raw ? (JSON.parse(raw) as SavedShippingAddress[]) : [];
    } catch {
      return [];
    }
  });
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('Maiduguri, Borno State');

  // Followed stores (persisted per user in localStorage)
  const [followedStoreIds, setFollowedStoreIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FOLLOWED_STORES_PREFIX + storageId);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Marketplace directory filter & partnership outreach drafter
  const [storeSearch, setStoreSearch] = useState('');
  const [storeCategoryFilter, setStoreCategoryFilter] = useState<'all' | 'following' | MarketplaceCategoryId>('all');
  const [outreachOpen, setOutreachOpen] = useState(false);
  const [outreachStoreId, setOutreachStoreId] = useState<string>('mkt_jumia_ng');
  const [outreachTrack, setOutreachTrack] = useState<PartnershipTrackId>('last_mile');

  // Overseas shipping calculator / request note
  const [shipOrigin, setShipOrigin] = useState('China (Guangzhou / Yiwu)');
  const [shipItem, setShipItem] = useState('');
  const [shipWeight, setShipWeight] = useState('');

  // Coupon code input (no fabricated fake discounts)
  const [couponCode, setCouponCode] = useState('');
  const [couponMsg, setCouponMsg] = useState('');

  // Suggestion state
  const [sugTopic, setSugTopic] = useState('Feature Suggestion');
  const [sugMessage, setSugMessage] = useState('');
  const [sugBusy, setSugBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<UserSuggestion[]>(() => {
    try {
      const raw = localStorage.getItem(SUGGESTIONS_KEY);
      return raw ? (JSON.parse(raw) as UserSuggestion[]) : [];
    } catch {
      return [];
    }
  });

  // Dispute / Refund form state
  const [dispTitle, setDispTitle] = useState('');
  const [dispPhone, setDispPhone] = useState('');
  const [dispReason, setDispReason] = useState('Refund Request');
  const [dispDetails, setDispDetails] = useState('');
  const [dispBusy, setDispBusy] = useState(false);

  useEffect(() => {
    try {
      setAvatarUrl(localStorage.getItem(AVATAR_KEY_PREFIX + storageId) || '');
      setCustomName(localStorage.getItem(NAME_KEY_PREFIX + storageId) || '');
      const rawAddr = localStorage.getItem(ADDRESS_KEY_PREFIX + storageId);
      setAddresses(rawAddr ? (JSON.parse(rawAddr) as SavedShippingAddress[]) : []);
      const rawFollow = localStorage.getItem(FOLLOWED_STORES_PREFIX + storageId);
      setFollowedStoreIds(rawFollow ? (JSON.parse(rawFollow) as string[]) : []);
    } catch {
      setAvatarUrl('');
      setCustomName('');
      setAddresses([]);
      setFollowedStoreIds([]);
    }
  }, [storageId]);

  const refreshDashboardSnapshot = () => {
    setDashboardBusy(true);
    void accountApiClient
      .getDashboard()
      .then((res) => {
        if (res.ok && res.data) {
          setDashboardSnapshot(res.data);
        }
      })
      .catch(() => {
        // ignore offline errors; local UI counts stay accurate
      })
      .finally(() => setDashboardBusy(false));
  };

  useEffect(() => {
    if (open) {
      setSubView(initialSubView || 'main');
      setMainTab('account');
      refreshDashboardSnapshot();
    }
  }, [open, initialSubView]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const tbHandle = useMemo(() => buildTbHandle(userEmail, userUid), [userEmail, userUid]);
  const effectiveName = customName.trim() || defaultName?.trim() || tbHandle;
  const activeAvatarSrc = avatarUrl || mascotCowAvatar;

  // Helper to map DisputeTicket status -> formal RefundCaseStatus
  const mapRefundStatus = (raw?: string): RefundCaseStatus => {
    const s = String(raw || '').toLowerCase();
    if (s.includes('resolved') || s.includes('closed') || s.includes('done')) return 'DONE';
    if (s.includes('review') || s.includes('progress') || s.includes('process')) return 'PROCESSING';
    return 'REQUESTED';
  };

  // Single unified read-model projection: Order entities + child RefundCase
  const orderItems = useMemo<OrderEntity[]>(() => {
    const uid = userUid || 'guest';
    const items: OrderEntity[] = [];
    const myPayments = userUid ? payments.filter((p) => p.uid === userUid) : [];
    const myOffers = userUid ? offers.filter((o) => o.buyerUid === userUid) : [];
    const myDeals = userUid ? deals.filter((d) => d.buyerUid === userUid) : [];
    const myDisputes = userUid ? disputes.filter((d) => d.openedByUid === userUid) : [];
    const myReviewListingIds = new Set(
      (userUid ? reviews.filter((r) => r.uid === userUid) : []).map((r) => r.listingId)
    );

    const matchedDisputeIds = new Set<string>();
    const findRefundCase = (orderId: string, title: string, dealId?: string): RefundCase | undefined => {
      const normalizedTitle = title.trim().toLowerCase();
      const hit = myDisputes.find(
        (d) =>
          (dealId && d.dealId && d.dealId === dealId) ||
          (normalizedTitle && d.listingTitle.trim().toLowerCase() === normalizedTitle)
      );
      if (!hit) return undefined;
      matchedDisputeIds.add(hit.id);
      return {
        refundId: hit.id,
        orderId,
        status: mapRefundStatus(hit.status),
        reason: hit.reason,
        details: hit.details,
        createdAt: hit.time,
      };
    };

    for (const p of myPayments) {
      if (p.status === 'Rejected') continue;
      const orderId = `pay_${p.id}`;
      const isVerified = p.status === 'Verified';
      items.push({
        orderId,
        userId: uid,
        title: p.type,
        amount: p.amount,
        amountNgn: parseNgnAmount(p.amount),
        state: isVerified ? 'TO_SHIP' : 'UNPAID',
        bucket: isVerified ? 'toShip' : 'unpaid',
        statusLabel: isVerified ? 'Paid / Awaiting Ship' : 'Awaiting Payment',
        subtitle: `${p.payer} • ${p.time}`,
        refundCase: findRefundCase(orderId, p.type),
      });
    }

    for (const o of myOffers) {
      if (o.status === 'Accepted') {
        const orderId = `off_${o.id}`;
        const amountNgn = parseNgnAmount(o.offerAmountNgn);
        items.push({
          orderId,
          userId: uid,
          listingId: o.listingId,
          title: o.listingTitle,
          amount: `₦${amountNgn.toLocaleString('en-NG')}`,
          amountNgn,
          state: 'UNPAID',
          bucket: 'unpaid',
          statusLabel: 'Accepted — To Pay',
          subtitle: `${o.paymentPlan} offer accepted • ${o.time}`,
          refundCase: findRefundCase(orderId, o.listingTitle),
        });
      }
    }

    for (const d of myDeals) {
      const orderId = `deal_${d.id}`;
      const amountNgn = parseNgnAmount(d.agreedAmountNgn);
      const refundCase = findRefundCase(orderId, d.listingTitle, d.id);
      if (d.stage === 'Completed') {
        const needsReview = !d.listingId || !myReviewListingIds.has(d.listingId);
        items.push({
          orderId,
          userId: uid,
          listingId: d.listingId,
          title: d.listingTitle,
          amount: `₦${amountNgn.toLocaleString('en-NG')}`,
          amountNgn,
          state: needsReview ? 'TO_REVIEW' : 'CLOSED',
          bucket: needsReview ? 'toReview' : 'closed',
          statusLabel: needsReview ? 'Delivered — To Review' : 'Closed (Reviewed)',
          subtitle: `${needsReview ? 'Handover completed' : 'Feedback submitted'} • ${d.time}`,
          refundCase,
        });
      } else if (d.stage === 'Keys/Deed Handed Over') {
        items.push({
          orderId,
          userId: uid,
          listingId: d.listingId,
          title: d.listingTitle,
          amount: `₦${amountNgn.toLocaleString('en-NG')}`,
          amountNgn,
          state: 'TO_RECEIVE',
          bucket: 'shipped',
          statusLabel: 'In Transit / To Receive',
          subtitle: `${d.note || 'Handover in progress'} • ${d.time}`,
          refundCase,
        });
      } else {
        items.push({
          orderId,
          userId: uid,
          listingId: d.listingId,
          title: d.listingTitle,
          amount: `₦${amountNgn.toLocaleString('en-NG')}`,
          amountNgn,
          state: 'TO_SHIP',
          bucket: 'toShip',
          statusLabel: d.stage,
          subtitle: `${d.note || 'Preparing for shipment'} • ${d.time}`,
          refundCase,
        });
      }
    }

    // Project standalone disputes/refund cases into the same collection so Refund filters one source
    for (const disp of myDisputes) {
      if (matchedDisputeIds.has(disp.id)) continue;
      const status = mapRefundStatus(disp.status);
      const orderId = disp.dealId ? `deal_${disp.dealId}` : `ref_${disp.id}`;
      items.push({
        orderId,
        userId: uid,
        title: disp.listingTitle || 'Refund / Dispute Request',
        amount: 'Refund Case',
        amountNgn: 0,
        state: status === 'DONE' ? 'CLOSED' : 'UNPAID',
        bucket: 'closed',
        statusLabel: status === 'DONE' ? 'Refund Resolved' : `Refund · ${status}`,
        subtitle: `${disp.reason} • ${disp.time}`,
        refundCase: {
          refundId: disp.id,
          orderId,
          status,
          reason: disp.reason,
          details: disp.details,
          createdAt: disp.time,
        },
      });
    }

    return items;
  }, [userUid, payments, offers, deals, reviews, disputes]);

  const activeDisputes = useMemo(
    () =>
      (userUid ? disputes.filter((d) => d.openedByUid === userUid) : []).filter(
        (d) => d.status !== 'Resolved'
      ),
    [disputes, userUid]
  );

  // Formal Order.countByState(state) + real spend analytics (zero fabricated data)
  const orderAnalytics = useMemo(() => {
    const byState = countByState(orderItems);
    const activeOrders = orderItems.filter((i) => !i.orderId.startsWith('ref_'));
    const totalOrders = activeOrders.length;
    const openOrdersCount =
      byState.UNPAID + byState.TO_SHIP + byState.TO_RECEIVE + byState.TO_REVIEW;
    const shippingQueueCount = byState.TO_SHIP + byState.TO_RECEIVE;
    const totalSpendNgn = activeOrders.reduce((acc, i) => acc + i.amountNgn, 0);
    const avgOrderNgn = totalOrders > 0 ? Math.round(totalSpendNgn / totalOrders) : 0;
    const totalActivity = Math.max(totalOrders, openOrdersCount) + byState.REFUND;
    const refundRatePct =
      totalOrders > 0
        ? Math.round((byState.REFUND / totalOrders) * 100)
        : byState.REFUND > 0
          ? 100
          : 0;

    const distribution = [
      { key: 'UNPAID', filterKey: 'unpaid' as const, label: 'To pay', count: byState.UNPAID, color: '#F37A16' },
      { key: 'TO_SHIP', filterKey: 'toShip' as const, label: 'To ship', count: byState.TO_SHIP, color: '#0A3678' },
      { key: 'TO_RECEIVE', filterKey: 'shipped' as const, label: 'To Receive', count: byState.TO_RECEIVE, color: '#0284C7' },
      { key: 'TO_REVIEW', filterKey: 'toReview' as const, label: 'To Review', count: byState.TO_REVIEW, color: '#15803D' },
      { key: 'REFUND', filterKey: 'refund' as const, label: 'Refund', count: byState.REFUND, color: '#B91C1C' },
      { key: 'CLOSED', filterKey: 'all' as const, label: 'Closed', count: byState.CLOSED, color: '#64748B' },
    ];
    const maxBucket = Math.max(1, ...distribution.map((d) => d.count));

    return {
      byState,
      counts: {
        unpaid: byState.UNPAID,
        toShip: byState.TO_SHIP,
        shipped: byState.TO_RECEIVE,
        toReview: byState.TO_REVIEW,
        refund: byState.REFUND,
        closed: byState.CLOSED,
      },
      totalOrders,
      openOrdersCount,
      shippingQueueCount,
      totalActivity,
      totalSpendNgn,
      avgOrderNgn,
      refundRatePct,
      distribution,
      maxBucket,
    };
  }, [orderItems]);

  const defaultAddress = useMemo(
    () => addresses.find((a) => a.isDefault) || addresses[0] || null,
    [addresses]
  );

  const creditTokens = tokenWallet?.balance ?? 0;
  const creditNgn = creditTokens * 1000;

  if (!open) return null;

  const persistAddresses = (next: SavedShippingAddress[]) => {
    setAddresses(next);
    try {
      localStorage.setItem(ADDRESS_KEY_PREFIX + storageId, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrRecipient.trim() || !addrPhone.trim() || !addrStreet.trim()) return;
    const newAddr: SavedShippingAddress = {
      id: `addr_${Date.now()}`,
      label: addrLabel.trim() || 'Home',
      recipient: addrRecipient.trim(),
      phone: addrPhone.trim(),
      address: addrStreet.trim(),
      city: addrCity.trim() || 'Maiduguri, Borno State',
      isDefault: addresses.length === 0,
    };
    persistAddresses([newAddr, ...addresses]);
    // Mirror to /api/v1/services/shipping-address in background (non-blocking)
    void accountApiClient
      .createAddress({
        recipient: newAddr.recipient,
        line1: newAddr.address,
        city: newAddr.city,
        country: 'NG',
      })
      .catch(() => {
        // keep instant local UX unaffected
      });
    setAddrRecipient('');
    setAddrPhone('');
    setAddrStreet('');
    onToast('Shipping address saved.');
  };

  const handleSetDefaultAddress = (id: string) => {
    persistAddresses(addresses.map((a) => ({ ...a, isDefault: a.id === id })));
    onToast('Default shipping address updated.');
  };

  const handleDeleteAddress = (id: string) => {
    const filtered = addresses.filter((a) => a.id !== id);
    if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
      filtered[0] = { ...filtered[0], isDefault: true };
    }
    persistAddresses(filtered);
    onToast('Address removed.');
  };

  const toggleFollowStore = (storeId: string) => {
    const next = followedStoreIds.includes(storeId)
      ? followedStoreIds.filter((id) => id !== storeId)
      : [...followedStoreIds, storeId];
    setFollowedStoreIds(next);
    try {
      localStorage.setItem(FOLLOWED_STORES_PREFIX + storageId, JSON.stringify(next));
    } catch {
      // ignore
    }
    onToast(followedStoreIds.includes(storeId) ? 'Store unfollowed.' : 'Store followed.');
  };

  const handleAvatarChange = async (file: File | undefined) => {
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const dataUrl = await compressPhotoFile(file);
      if (dataUrl) {
        setAvatarUrl(dataUrl);
        try {
          localStorage.setItem(AVATAR_KEY_PREFIX + storageId, dataUrl);
        } catch {
          // ignore storage quota errors
        }
        onToast('Profile avatar updated.');
      }
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleUseMascotAvatar = () => {
    setAvatarUrl('');
    try {
      localStorage.removeItem(AVATAR_KEY_PREFIX + storageId);
    } catch {
      // ignore
    }
    onToast('Switched to orange/cream mascot avatar.');
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim().slice(0, 60);
    setCustomName(cleaned);
    try {
      if (cleaned) {
        localStorage.setItem(NAME_KEY_PREFIX + storageId, cleaned);
      } else {
        localStorage.removeItem(NAME_KEY_PREFIX + storageId);
      }
    } catch {
      // ignore
    }
    void accountApiClient
      .updateSettings({ displayName: cleaned, locale: lang === 'ha' ? 'ha-NG' : 'en-NG' })
      .catch(() => {
        // ignore network errors
      });
    onToast('Username saved.');
  };

  const handleSendSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sugMessage.trim()) return;
    setSugBusy(true);
    try {
      await onSubmitSuggestion(sugTopic, sugMessage.trim());
      const item: UserSuggestion = {
        id: 'sug_' + Date.now(),
        topic: sugTopic,
        message: sugMessage.trim(),
        time: new Date().toLocaleString(),
      };
      const next = [item, ...suggestions].slice(0, 20);
      setSuggestions(next);
      try {
        localStorage.setItem(SUGGESTIONS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      setSugMessage('');
      onToast('Thank you! Your suggestion was sent to Admin.');
    } finally {
      setSugBusy(false);
    }
  };

  const handleOpenDisputeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signedIn) {
      onClose();
      onOpenAuth();
      return;
    }
    setDispBusy(true);
    try {
      const ok = await onOpenDispute({
        listingTitle: dispTitle.trim(),
        openedByName: effectiveName,
        openedByPhone: dispPhone.trim(),
        reason: dispReason,
        details: dispDetails.trim(),
      });
      if (ok) {
        const orderKey = (dispTitle.trim() || `order_${Date.now()}`)
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, '_')
          .slice(0, 60);
        void accountApiClient
          .createRefundCase(orderKey || `order_${Date.now()}`, { reason: dispReason })
          .catch(() => {
            // ignore network errors
          });
        setDispTitle('');
        setDispPhone('');
        setDispDetails('');
      }
    } finally {
      setDispBusy(false);
    }
  };

  // Unified single-collection filter projection: all 5 tiles filter orderItems
  const visibleOrders = useMemo(() => {
    if (orderFilter === 'all') return orderItems;
    if (orderFilter === 'refund') return orderItems.filter((i) => Boolean(i.refundCase));
    return orderItems.filter((i) => i.bucket === orderFilter);
  }, [orderItems, orderFilter]);

  const openOrdersView = (filter: OrderFilterKey) => {
    setOrderFilter(filter);
    setSubView('orders');
  };

  // Order tiles — all 5 are status filters over the unified Order + RefundCase collection
  const orderTiles: Array<{
    key: 'unpaid' | 'toShip' | 'shipped' | 'toReview' | 'refund';
    label: string;
    badgeCount: number;
    onClick: () => void;
    renderIcon: () => React.ReactNode;
  }> = [
    {
      key: 'unpaid',
      label: 'To pay',
      badgeCount: orderAnalytics.counts.unpaid,
      onClick: () => openOrdersView('unpaid'),
      renderIcon: () => <CreditCard size={20} className="text-[#F37A16]" aria-hidden="true" />,
    },
    {
      key: 'toShip',
      label: 'To ship',
      badgeCount: orderAnalytics.counts.toShip,
      onClick: () => openOrdersView('toShip'),
      renderIcon: () => <Package size={20} className="text-[#F37A16]" aria-hidden="true" />,
    },
    {
      key: 'shipped',
      label: 'To Receive',
      badgeCount: orderAnalytics.counts.shipped,
      onClick: () => openOrdersView('shipped'),
      renderIcon: () => <Truck size={20} className="text-[#F37A16]" aria-hidden="true" />,
    },
    {
      key: 'toReview',
      label: 'To Review',
      badgeCount: orderAnalytics.counts.toReview,
      onClick: () => openOrdersView('toReview'),
      renderIcon: () => <MessageCircle size={20} className="text-[#F37A16]" aria-hidden="true" />,
    },
    {
      key: 'refund',
      label: 'Refund',
      badgeCount: orderAnalytics.counts.refund,
      onClick: () => openOrdersView('refund'),
      renderIcon: () => (
        <span className="relative inline-flex items-center justify-center" aria-hidden="true">
          <RotateCcw size={20} className="text-[#F37A16]" />
          <span className="absolute text-[8.5px] font-black leading-none text-[#0A3678] dark:text-[#FDBA74]">
            ¥
          </span>
        </span>
      ),
    },
  ];

  // Separated Discovery & Saved group (3-column layout with optional real counts)
  const discoveryTiles: Array<{
    key: string;
    label: string;
    hint: string;
    count?: number;
    onClick: () => void;
    renderIcon: () => React.ReactNode;
  }> = [
    {
      key: 'stores',
      label: 'Followed stores',
      hint: 'Saved sellers',
      count: followedStoreIds.length,
      onClick: () => setSubView('stores'),
      renderIcon: () => <Store size={19} className="text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />,
    },
    {
      key: 'favorites',
      label: 'Favorites',
      hint: 'Wish list',
      count: favorites.length,
      onClick: () => {
        onClose();
        onOpenWishList();
      },
      renderIcon: () => <Heart size={19} className="text-[#F37A16]" aria-hidden="true" />,
    },
    {
      key: 'history',
      label: 'Browsing history',
      hint: 'Recently viewed',
      count: recentlyViewedListings.length,
      onClick: () => setSubView('history'),
      renderIcon: () => <History size={19} className="text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />,
    },
  ];

  // Consistent 3×2 Logistics, Support & Perks group (merges PLUS + 88 Solution into one clear entry)
  const supportPerkTiles: Array<{
    key: string;
    label: string;
    hint: string;
    onClick: () => void;
    renderIcon: () => React.ReactNode;
  }> = [
    {
      key: 'overseas',
      label: 'Overseas ship',
      hint: 'Cross-border',
      onClick: () => setSubView('overseas'),
      renderIcon: () => <Globe size={19} className="text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />,
    },
    {
      key: 'addresses',
      label: 'Shipping address',
      hint: 'Delivery book',
      onClick: () => setSubView('addresses'),
      renderIcon: () => <MapPin size={19} className="text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />,
    },
    {
      key: 'help',
      label: 'Help center',
      hint: 'Support & FAQ',
      onClick: () => setSubView('help'),
      renderIcon: () => <Headphones size={19} className="text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />,
    },
    {
      key: 'payLater',
      label: 'Pay Later',
      hint: 'Installments',
      onClick: () => setSubView('payLater'),
      renderIcon: () => <CalendarClock size={19} className="text-[#F37A16]" aria-hidden="true" />,
    },
    {
      key: 'coupons',
      label: 'Coupons',
      hint: 'Promo codes',
      onClick: () => setSubView('coupons'),
      renderIcon: () => <Ticket size={19} className="text-[#F37A16]" aria-hidden="true" />,
    },
    {
      key: 'memberships',
      label: 'PLUS · 88 VIP',
      hint: 'Memberships',
      onClick: () => setSubView('plus'),
      renderIcon: () => <Crown size={19} className="text-[#D97706] dark:text-[#FBBF24]" aria-hidden="true" />,
    },
  ];

  return (
    <div
      className="modal-backdrop open"
      role="dialog"
      aria-modal="true"
      aria-label="User Account & Profile"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-panel"
        style={{
          maxWidth: 560,
          padding: 0,
          background: 'var(--paper)',
          color: 'var(--ink)',
          borderRadius: 20,
          border: '1.5px solid var(--border)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Top Account Header with Customizable Mascot Avatar, tb-prefix Username & Settings Gear */}
        <div
          style={{
            background: 'linear-gradient(135deg, #06234F 0%, #0A3678 65%, #134E9E 100%)',
            borderBottom: '2.5px solid #F37A16',
            padding: '0.9rem 1rem',
            color: '#FFFFFF',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            {subView !== 'main' ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{
                  background: 'rgba(255,255,255,0.14)',
                  borderColor: 'rgba(255,255,255,0.3)',
                  color: '#FFFFFF',
                }}
                onClick={() => setSubView('main')}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                Account
              </button>
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {/* Customizable Mascot Cow Avatar */}
                <div className="relative shrink-0">
                  <img
                    src={activeAvatarSrc}
                    alt={`${effectiveName} avatar`}
                    className="h-14 w-14 rounded-full border-2 border-[#FDBA74] bg-[#FFF4E5] object-cover shadow-md"
                  />
                  <button
                    type="button"
                    aria-label="Customize avatar photo"
                    title="Customize avatar"
                    disabled={uploadingAvatar}
                    onClick={() => fileRef.current?.click()}
                    className="absolute -bottom-0.5 -right-0.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-[#0A3678] bg-[#F37A16] text-white"
                  >
                    <Camera size={11} aria-hidden="true" />
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      void handleAvatarChange(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div
                    className="truncate text-base font-extrabold leading-tight text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {effectiveName}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] font-medium text-[#FDBA74]">
                    {signedIn
                      ? `${tbHandle}${userEmail ? ` · ${userEmail}` : ''}`
                      : `${tbHandle} · Tap to sign in`}
                  </div>
                  {!signedIn && (
                    <button
                      type="button"
                      className="mt-1.5 inline-flex cursor-pointer items-center rounded-md border-none bg-[#F37A16] px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-[#D9680B]"
                      onClick={() => {
                        onClose();
                        onOpenAuth();
                      }}
                    >
                      Sign In / Register
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Top-Right Settings Gear + Close */}
            <div className="flex shrink-0 items-center gap-1.5 self-start">
              <button
                type="button"
                aria-label="Account Settings"
                title="Account Settings"
                onClick={() => {
                  setNameDraft(customName || defaultName || '');
                  setSubView('settings');
                }}
                className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-white/12 text-white transition-colors hover:bg-white/22"
              >
                <Settings size={16} aria-hidden="true" />
                {(dashboardSnapshot?.unreadNotifications ?? 0) > 0 && (
                  <span
                    aria-label={`${dashboardSnapshot!.unreadNotifications} unread notifications`}
                    className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B91C1C] px-1 text-[9px] font-extrabold leading-none text-white ring-2 ring-[#0A3678]"
                  >
                    {dashboardSnapshot!.unreadNotifications > 99
                      ? '99+'
                      : dashboardSnapshot!.unreadNotifications}
                  </span>
                )}
              </button>
              <button
                type="button"
                aria-label="Close Account"
                onClick={onClose}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-white/14 text-white transition-colors hover:bg-white/24"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          {subView === 'main' && hubData && (
            <div
              role="tablist"
              aria-label="Account Hub tabs"
              className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-black/25 p-1"
            >
              {(
                [
                  { id: 'account', label: 'Account', Icon: UserIcon },
                  { id: 'hub', label: 'Hub & Fees', Icon: Compass },
                  { id: 'travelShop', label: 'Travel & Shop', Icon: Plane },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = mainTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMainTab(id)}
                    className={`inline-flex min-h-[32px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border-none px-2 text-xs font-extrabold transition-all ${
                      active
                        ? 'bg-[#F37A16] text-white shadow-sm'
                        : 'bg-transparent text-slate-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon size={13} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4" style={{ maxHeight: '75vh' }}>
          {/* HUB & TRAVEL/SHOP TABS */}
          {subView === 'main' && hubData && mainTab === 'hub' && (
            <MarketplaceServicesHub
              mode="overview"
              data={{ ...hubData, onAfterNavigate: onClose }}
            />
          )}

          {subView === 'main' && hubData && mainTab === 'travelShop' && (
            <div className="flex flex-col gap-4">
              <MarketplaceServicesHub
                mode="travel"
                data={{ ...hubData, onAfterNavigate: onClose }}
              />
              <div className="border-t border-[var(--border-soft)] pt-3">
                <MarketplaceServicesHub
                  mode="categories"
                  data={{ ...hubData, onAfterNavigate: onClose }}
                />
              </div>
            </div>
          )}

          {/* MAIN ACCOUNT LAUNCHER — Orders + Consistent 3-Col Grouped Cards */}
          {subView === 'main' && (!hubData || mainTab === 'account') && (
            <div className="flex flex-col gap-3">
              {/* CARD 1: My Orders (5-tile row with warm orange glow wells & live badges) */}
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-3.5 shadow-sm">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div>
                    <div
                      className="text-sm font-extrabold text-[var(--heading)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      My Orders
                    </div>
                    <div className="text-[10.5px] font-medium text-[var(--muted)]">
                      Tap a stage to filter · All shows analytics &amp; full list
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openOrdersView('all')}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 border-none bg-transparent p-0 text-xs font-bold text-[var(--muted)] transition-colors hover:text-[var(--orange)]"
                  >
                    <span>
                      All{orderAnalytics.totalOrders > 0 ? ` (${orderAnalytics.totalOrders})` : ''}
                    </span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-1">
                  {orderTiles.map((tile) => (
                    <button
                      key={tile.key}
                      type="button"
                      onClick={tile.onClick}
                      className="flex cursor-pointer flex-col items-center justify-start gap-1.5 rounded-xl border-none bg-transparent px-0.5 py-1.5 text-center text-[var(--heading)] transition-colors hover:bg-[var(--surface-sub)]"
                    >
                      <span className="relative inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F37A16]/12 dark:bg-[#F37A16]/20">
                        {tile.renderIcon()}
                        {tile.badgeCount > 0 && (
                          <span
                            aria-label={`${tile.badgeCount} in ${tile.label}`}
                            className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B91C1C] px-1 text-[9.5px] font-extrabold leading-none text-white ring-2 ring-[var(--card)]"
                          >
                            {tile.badgeCount > 99 ? '99+' : tile.badgeCount}
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] font-semibold leading-tight text-[var(--heading)]">
                        {tile.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* CARD 2: Discovery & Saved (3-column group) */}
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-3.5 shadow-sm">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span
                    className="text-sm font-extrabold text-[var(--heading)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Discovery &amp; Saved
                  </span>
                  <span className="text-[10.5px] font-medium text-[var(--muted)]">
                    Re-engagement
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {discoveryTiles.map((tile) => (
                    <button
                      key={tile.key}
                      type="button"
                      onClick={tile.onClick}
                      className="flex cursor-pointer flex-col items-center justify-start gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)]/50 px-1.5 py-2.5 text-center text-[var(--heading)] transition-colors hover:border-[#F37A16]/50 hover:bg-[var(--surface-sub)]"
                    >
                      <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--card)] shadow-sm">
                        {tile.renderIcon()}
                        {(tile.count ?? 0) > 0 && (
                          <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0A3678] px-1 text-[9px] font-extrabold leading-none text-white ring-2 ring-[var(--card)]">
                            {tile.count! > 99 ? '99+' : tile.count}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 text-[11px] font-bold leading-tight text-[var(--heading)]">
                        {tile.label}
                      </span>
                      <span className="text-[10px] leading-tight text-[var(--muted)]">
                        {tile.hint}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* CARD 3: Logistics, Support & Perks (consistent 3×2 grid with hint text) */}
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-3.5 shadow-sm">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span
                    className="text-sm font-extrabold text-[var(--heading)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Logistics, Support &amp; Perks
                  </span>
                  <span className="text-[10.5px] font-medium text-[var(--muted)]">
                    Delivery &amp; tiers
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {supportPerkTiles.map((tile) => (
                    <button
                      key={tile.key}
                      type="button"
                      onClick={tile.onClick}
                      className="flex cursor-pointer flex-col items-center justify-start gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)]/50 px-1.5 py-2.5 text-center text-[var(--heading)] transition-colors hover:border-[#F37A16]/50 hover:bg-[var(--surface-sub)]"
                    >
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--card)] shadow-sm">
                        {tile.renderIcon()}
                      </span>
                      <span className="mt-0.5 text-[11px] font-bold leading-tight text-[var(--heading)]">
                        {tile.label}
                      </span>
                      <span className="text-[10px] leading-tight text-[var(--muted)]">
                        {tile.hint}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quiet Utility Links */}
              <div className="flex items-center justify-between gap-2 px-1 text-xs">
                <button
                  type="button"
                  onClick={() => setSubView('credit')}
                  className="inline-flex cursor-pointer items-center gap-1 border-none bg-transparent p-0 font-semibold text-[var(--muted)] hover:text-[var(--orange)]"
                >
                  <CreditCard size={13} aria-hidden="true" />
                  <span>Shopping Credit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubView('suggestion')}
                  className="inline-flex cursor-pointer items-center gap-1 border-none bg-transparent p-0 font-semibold text-[var(--muted)] hover:text-[var(--orange)]"
                >
                  <Lightbulb size={13} aria-hidden="true" />
                  <span>Send Feedback</span>
                </button>
              </div>
            </div>
          )}

          {/* SUBVIEW: MY ORDERS (Workflow Map + Real Analytics + Filterable List) */}
          {subView === 'orders' && (
            <div className="flex flex-col gap-3">
              {/* Interactive Order-Lifecycle Workflow Map */}
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-3 shadow-sm">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--heading)]">
                    Order Lifecycle Flow
                  </span>
                  <button
                    type="button"
                    onClick={() => setOrderFilter('all')}
                    className="cursor-pointer border-none bg-transparent p-0 text-[10.5px] font-bold text-[#F37A16] hover:underline"
                  >
                    Clear filter
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1 text-[10.5px] font-semibold">
                  <span className="text-[var(--muted)]">Placed</span>
                  <ArrowRight size={11} className="text-[var(--muted)]" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setOrderFilter('unpaid')}
                    className={`cursor-pointer rounded-md border px-1.5 py-0.5 text-[10.5px] font-bold transition-colors ${
                      orderFilter === 'unpaid'
                        ? 'border-[#F37A16] bg-[#F37A16] text-white'
                        : 'border-[#F37A16]/40 bg-[#F37A16]/10 text-[#C2410C] dark:text-[#FDBA74]'
                    }`}
                  >
                    To pay{orderAnalytics.counts.unpaid > 0 ? ` (${orderAnalytics.counts.unpaid})` : ''}
                  </button>
                  <ArrowRight size={11} className="text-[var(--muted)]" aria-hidden="true" />
                  <span className="text-[var(--muted)]">Paid</span>
                  <ArrowRight size={11} className="text-[var(--muted)]" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setOrderFilter('toShip')}
                    className={`cursor-pointer rounded-md border px-1.5 py-0.5 text-[10.5px] font-bold transition-colors ${
                      orderFilter === 'toShip'
                        ? 'border-[#0A3678] bg-[#0A3678] text-white'
                        : 'border-[#0A3678]/35 bg-[#0A3678]/10 text-[#0A3678] dark:text-[#93C5FD]'
                    }`}
                  >
                    To ship{orderAnalytics.counts.toShip > 0 ? ` (${orderAnalytics.counts.toShip})` : ''}
                  </button>
                  <ArrowRight size={11} className="text-[var(--muted)]" aria-hidden="true" />
                  <span className="text-[var(--muted)]">Shipped</span>
                  <ArrowRight size={11} className="text-[var(--muted)]" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setOrderFilter('shipped')}
                    className={`cursor-pointer rounded-md border px-1.5 py-0.5 text-[10.5px] font-bold transition-colors ${
                      orderFilter === 'shipped'
                        ? 'border-[#0284C7] bg-[#0284C7] text-white'
                        : 'border-[#0284C7]/35 bg-[#0284C7]/10 text-[#0369A1] dark:text-[#7DD3FC]'
                    }`}
                  >
                    To Receive{orderAnalytics.counts.shipped > 0 ? ` (${orderAnalytics.counts.shipped})` : ''}
                  </button>
                  <ArrowRight size={11} className="text-[var(--muted)]" aria-hidden="true" />
                  <span className="text-[var(--muted)]">Delivered</span>
                  <ArrowRight size={11} className="text-[var(--muted)]" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setOrderFilter('toReview')}
                    className={`cursor-pointer rounded-md border px-1.5 py-0.5 text-[10.5px] font-bold transition-colors ${
                      orderFilter === 'toReview'
                        ? 'border-[#15803D] bg-[#15803D] text-white'
                        : 'border-[#15803D]/35 bg-[#15803D]/10 text-[#15803D] dark:text-[#86EFAC]'
                    }`}
                  >
                    To Review{orderAnalytics.counts.toReview > 0 ? ` (${orderAnalytics.counts.toReview})` : ''}
                  </button>
                  <ArrowRight size={11} className="text-[var(--muted)]" aria-hidden="true" />
                  <span className="text-[var(--muted)]">Feedback</span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-[var(--muted)]">
                  <CornerDownRight size={12} className="text-[#B91C1C]" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setOrderFilter('refund')}
                    className={`cursor-pointer rounded-md border px-1.5 py-0.5 text-[10.5px] font-bold transition-colors ${
                      orderFilter === 'refund'
                        ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                        : 'border-[#B91C1C]/35 bg-[#B91C1C]/10 text-[#B91C1C] dark:text-[#FCA5A5]'
                    }`}
                  >
                    Refund{orderAnalytics.counts.refund > 0 ? ` (${orderAnalytics.counts.refund})` : ''}
                  </button>
                  <span>branch from any pre-CLOSED stage</span>
                </div>
              </div>

              {/* Real Order & Spend Analytics */}
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-3 shadow-sm">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--heading)]">
                    <BarChart3 size={13} className="text-[#F37A16]" aria-hidden="true" />
                    <span>Order &amp; Spend Summary</span>
                  </div>
                  <span className="text-[10px] font-semibold text-[var(--muted)]">
                    Closed: {orderAnalytics.counts.closed}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-xl bg-[var(--surface-sub)] p-2 text-center">
                    <div className="text-[10px] font-semibold text-[var(--muted)]">Orders</div>
                    <div className="mt-0.5 text-sm font-black text-[var(--heading)]">
                      {orderAnalytics.totalOrders}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--surface-sub)] p-2 text-center">
                    <div className="text-[10px] font-semibold text-[var(--muted)]">Total Value</div>
                    <div className="mt-0.5 truncate text-sm font-black text-[#F37A16]">
                      ₦{orderAnalytics.totalSpendNgn.toLocaleString('en-NG')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--surface-sub)] p-2 text-center">
                    <div className="text-[10px] font-semibold text-[var(--muted)]">Avg Order</div>
                    <div className="mt-0.5 truncate text-sm font-black text-[var(--heading)]">
                      ₦{orderAnalytics.avgOrderNgn.toLocaleString('en-NG')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--surface-sub)] p-2 text-center">
                    <div className="text-[10px] font-semibold text-[var(--muted)]">Refund Rate</div>
                    <div className="mt-0.5 text-sm font-black text-[var(--heading)]">
                      {orderAnalytics.refundRatePct}%
                    </div>
                  </div>
                </div>
                {orderAnalytics.totalActivity === 0 ? (
                  <p className="mb-0 mt-2 text-[11px] text-[var(--muted)]">
                    No transactions recorded yet — status counts, spend totals, average order value, and refund rates compute automatically once you submit a payment, offer, or refund request.
                  </p>
                ) : (
                  <div className="mt-2.5 flex flex-col gap-1.5">
                    {orderAnalytics.distribution.map((row) => {
                      const widthPct = Math.round((row.count / orderAnalytics.maxBucket) * 100);
                      return (
                        <button
                          key={row.key}
                          type="button"
                          onClick={() => setOrderFilter(row.filterKey)}
                          className="flex cursor-pointer items-center gap-2 border-none bg-transparent p-0 text-left text-[11px]"
                        >
                          <span className="w-20 shrink-0 font-semibold text-[var(--heading)]">
                            {row.label}
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-sub)]">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${row.count > 0 ? Math.max(8, widthPct) : 0}%`,
                                backgroundColor: row.color,
                              }}
                            />
                          </div>
                          <span className="w-6 shrink-0 text-right font-bold text-[var(--muted)]">
                            {row.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Collapsible State Machine, Service Map & OpenAPI 3.1 Explorer */}
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] shadow-sm">
                <button
                  type="button"
                  onClick={() => setShowSpecPanel((v) => !v)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 border-none bg-transparent px-3 py-2.5 text-left"
                >
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--heading)]">
                    <GitBranch size={13} className="text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />
                    <span>State Machine &amp; OpenAPI 3.1 Spec</span>
                  </span>
                  {showSpecPanel ? (
                    <ChevronUp size={15} className="text-[var(--muted)]" aria-hidden="true" />
                  ) : (
                    <ChevronDown size={15} className="text-[var(--muted)]" aria-hidden="true" />
                  )}
                </button>
                {showSpecPanel && (
                  <div className="flex flex-col gap-3 border-t border-[var(--border-soft)] p-3 text-[10.5px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSpecTab('stateMachine')}
                          className={`tab-btn ${specTab === 'stateMachine' ? 'active' : ''}`}
                        >
                          State Machine
                        </button>
                        <button
                          type="button"
                          onClick={() => setSpecTab('openApi')}
                          className={`tab-btn inline-flex items-center gap-1 ${specTab === 'openApi' ? 'active' : ''}`}
                        >
                          <Code2 size={12} aria-hidden="true" />
                          <span>OpenAPI 3.1</span>
                        </button>
                      </div>
                      {specTab === 'openApi' && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              try {
                                void navigator.clipboard.writeText(
                                  JSON.stringify(ACCOUNT_DASHBOARD_OPENAPI_SPEC, null, 2)
                                );
                                onToast('OpenAPI 3.1 JSON copied.');
                              } catch {
                                onToast('Open /api/v1/openapi.json to copy.');
                              }
                            }}
                          >
                            <Copy size={11} aria-hidden="true" />
                            <span>Copy JSON</span>
                          </button>
                          <a
                            href="/api/v1/openapi.json"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-navy btn-sm"
                          >
                            <ExternalLink size={11} aria-hidden="true" />
                            <span>JSON</span>
                          </a>
                        </div>
                      )}
                    </div>

                    {specTab === 'stateMachine' ? (
                      <>
                        <div>
                          <div className="mb-1.5 font-extrabold uppercase tracking-wide text-[var(--heading)]">
                            Order Lifecycle State Machine
                          </div>
                          <div className="overflow-x-auto rounded-lg border border-[var(--border-soft)]">
                            <table className="w-full border-collapse text-left text-[10.5px]">
                              <thead>
                                <tr className="bg-[var(--surface-sub)] text-[var(--muted)]">
                                  <th className="px-2 py-1.5 font-bold">State</th>
                                  <th className="px-2 py-1.5 font-bold">Entry</th>
                                  <th className="px-2 py-1.5 font-bold">Exit</th>
                                  <th className="px-2 py-1.5 font-bold">Count</th>
                                </tr>
                              </thead>
                              <tbody>
                                {STATE_MACHINE_SPEC.map((row) => (
                                  <tr
                                    key={row.state}
                                    onClick={() => setOrderFilter(row.filterKey)}
                                    className="cursor-pointer border-t border-[var(--border-soft)] transition-colors hover:bg-[var(--surface-sub)]/70"
                                  >
                                    <td className="px-2 py-1.5 font-bold" style={{ color: row.color }}>
                                      {row.state}
                                    </td>
                                    <td className="px-2 py-1.5 text-[var(--heading)]">{row.entryTile}</td>
                                    <td className="px-2 py-1.5 text-[var(--muted)]">{row.exitTile}</td>
                                    <td className="px-2 py-1.5 font-black text-[var(--heading)]">
                                      {orderAnalytics.byState[row.state]}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <div className="mt-1 font-mono text-[9.5px] text-[var(--muted)]">
                            Entity: Order &#123; orderId, userId, state, refundCase?: RefundCase &#125;
                          </div>
                        </div>

                        <div>
                          <div className="mb-1.5 flex items-center gap-1 font-extrabold uppercase tracking-wide text-[var(--heading)]">
                            <Layers size={12} className="text-[#F37A16]" aria-hidden="true" />
                            <span>Service-Tile Logic Map (tap to open)</span>
                          </div>
                          <div className="flex flex-col divide-y divide-[var(--border-soft)] rounded-lg border border-[var(--border-soft)]">
                            {SERVICE_TILE_LOGIC_MAP.map((svc) => (
                              <button
                                key={svc.key}
                                type="button"
                                onClick={() => {
                                  if (svc.route === 'favorites') {
                                    onClose();
                                    onOpenWishList();
                                  } else {
                                    setSubView(svc.route);
                                  }
                                }}
                                className="flex cursor-pointer items-center justify-between gap-2 border-none bg-transparent px-2 py-1.5 text-left transition-colors hover:bg-[var(--surface-sub)]"
                              >
                                <span className="min-w-0">
                                  <span className="font-bold text-[var(--heading)]">{svc.tile}</span>
                                  <span className="ml-1.5 text-[var(--muted)]">· {svc.module}</span>
                                </span>
                                <span className="shrink-0 text-[9.5px] text-[var(--muted)]">
                                  {svc.downstreamDependency}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col gap-2.5">
                        <div className="font-mono text-[9.5px] text-[var(--muted)]">
                          Base URL: /api/v1 · Auth: Bearer JWT · OpenAPI 3.1.0 · v1.1.0 (Badge Counts)
                        </div>
                        <div className="rounded-lg border border-[#F37A16]/35 bg-[#F37A16]/10 p-2 font-mono text-[9.5px] text-[var(--heading)]">
                          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-extrabold text-[#C2410C] dark:text-[#FDBA74]">
                              GET /account/dashboard → DashboardCounts (0 hides badge)
                            </span>
                            <button
                              type="button"
                              disabled={dashboardBusy}
                              onClick={refreshDashboardSnapshot}
                              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#F37A16]/40 bg-[var(--card)] px-1.5 py-0.5 text-[9px] font-bold text-[#C2410C] hover:bg-[#F37A16]/15 disabled:opacity-50 dark:text-[#FDBA74]"
                            >
                              <RefreshCw
                                size={9}
                                className={dashboardBusy ? 'animate-spin' : ''}
                                aria-hidden="true"
                              />
                              <span>{dashboardBusy ? 'Refreshing...' : 'Refresh'}</span>
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[var(--heading)]">
                            <span>toPay: <strong>{orderAnalytics.counts.unpaid}</strong></span>
                            <span>toShip: <strong>{orderAnalytics.counts.toShip}</strong></span>
                            <span>toReceive: <strong>{orderAnalytics.counts.shipped}</strong></span>
                            <span>toReview: <strong>{orderAnalytics.counts.toReview}</strong></span>
                            <span>refund: <strong>{orderAnalytics.counts.refund}</strong></span>
                            <span>total: <strong>{orderAnalytics.totalOrders}</strong></span>
                            <span>coupons: <strong>{dashboardSnapshot?.coupons ?? 0}</strong></span>
                            <span>unread: <strong>{dashboardSnapshot?.unreadNotifications ?? 0}</strong></span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-semibold text-[var(--heading)]">
                            <span>
                              wallet:{' '}
                              <strong>
                                {dashboardSnapshot?.wallet?.provider || 'Moniepoint Business'} ·{' '}
                                {dashboardSnapshot?.wallet?.accountNumber || '3007918111'}
                              </strong>{' '}
                              ({dashboardSnapshot?.wallet?.accountName || 'GALTIMARI MUSTAPHA BUKAR'})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const num = dashboardSnapshot?.wallet?.accountNumber || '3007918111';
                                try {
                                  void navigator.clipboard.writeText(num);
                                  onToast(`Copied Moniepoint Business wallet ${num}.`);
                                } catch {
                                  onToast(`Moniepoint Business wallet: ${num}`);
                                }
                              }}
                              className="inline-flex cursor-pointer items-center gap-0.5 rounded border border-[#F37A16]/40 bg-[var(--card)] px-1.5 py-0.5 text-[9px] font-bold text-[#C2410C] hover:bg-[#F37A16]/15 dark:text-[#FDBA74]"
                            >
                              <Copy size={9} aria-hidden="true" />
                              <span>Copy</span>
                            </button>
                          </div>
                          {dashboardSnapshot?.updatedAt && (
                            <div className="mt-1 text-[9px] text-[var(--muted)]">
                              updatedAt: {new Date(dashboardSnapshot.updatedAt).toLocaleString()}
                            </div>
                          )}
                        </div>
                        {OPENAPI_ENDPOINT_GROUPS.map((group) => (
                          <div key={group.tag} className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold uppercase tracking-wide text-[var(--heading)]">
                                {group.tag}
                              </span>
                              <span className="text-[9.5px] text-[var(--muted)]">
                                {group.description}
                              </span>
                            </div>
                            <div className="flex flex-col divide-y divide-[var(--border-soft)] rounded-lg border border-[var(--border-soft)]">
                              {group.endpoints.map((ep: OpenApiEndpointItem) => {
                                const liveCount =
                                  ep.liveCountKey === 'all'
                                    ? orderItems.length
                                    : ep.liveCountKey === 'unpaid'
                                      ? orderAnalytics.counts.unpaid
                                      : ep.liveCountKey === 'toShip'
                                        ? orderAnalytics.counts.toShip
                                        : ep.liveCountKey === 'shipped'
                                          ? orderAnalytics.counts.shipped
                                          : ep.liveCountKey === 'toReview'
                                            ? orderAnalytics.counts.toReview
                                            : ep.liveCountKey === 'refund'
                                              ? orderAnalytics.counts.refund
                                              : ep.liveCountKey === 'coupons'
                                                ? 0
                                                : ep.liveCountKey === 'addresses'
                                                  ? addresses.length
                                                  : ep.liveCountKey === 'stores'
                                                    ? followedStoreIds.length
                                                    : ep.liveCountKey === 'favorites'
                                                      ? favorites.length
                                                      : ep.liveCountKey === 'history'
                                                        ? recentlyViewedListings.length
                                                        : undefined;

                                const methodBg =
                                  ep.method === 'GET'
                                    ? '#0A3678'
                                    : ep.method === 'POST'
                                      ? '#15803D'
                                      : '#D97706';

                                const handleEndpointClick = () => {
                                  switch (ep.routeTarget) {
                                    case 'orders_all':
                                      setOrderFilter('all');
                                      break;
                                    case 'orders_unpaid':
                                      setOrderFilter('unpaid');
                                      break;
                                    case 'orders_toShip':
                                      setOrderFilter('toShip');
                                      break;
                                    case 'orders_shipped':
                                      setOrderFilter('shipped');
                                      break;
                                    case 'orders_toReview':
                                      setOrderFilter('toReview');
                                      break;
                                    case 'orders_refund':
                                      setOrderFilter('refund');
                                      break;
                                    case 'favorites':
                                      onClose();
                                      onOpenWishList();
                                      break;
                                    case 'settings':
                                    case 'disputes':
                                    case 'overseas':
                                    case 'addresses':
                                    case 'stores':
                                    case 'history':
                                    case 'help':
                                    case 'payLater':
                                    case 'plus':
                                    case 'vip88':
                                    case 'coupons':
                                      setSubView(ep.routeTarget);
                                      break;
                                    default:
                                      break;
                                  }
                                };

                                return (
                                  <div
                                    key={`${ep.method}_${ep.path}`}
                                    className="flex items-center justify-between gap-2 px-2 py-1.5 transition-colors hover:bg-[var(--surface-sub)]"
                                  >
                                    <button
                                      type="button"
                                      onClick={handleEndpointClick}
                                      className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 border-none bg-transparent p-0 text-left"
                                    >
                                      <span className="flex min-w-0 items-center gap-1.5">
                                        <span
                                          className="shrink-0 rounded px-1 py-0.5 font-mono text-[8.5px] font-extrabold text-white"
                                          style={{ backgroundColor: methodBg }}
                                        >
                                          {ep.method}
                                        </span>
                                        <span className="truncate font-mono text-[10px] font-bold text-[var(--heading)]">
                                          {ep.path}
                                        </span>
                                      </span>
                                      <span className="flex shrink-0 items-center gap-1.5">
                                        {typeof liveCount === 'number' && (
                                          <span className="rounded bg-[#F37A16]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#C2410C] dark:text-[#FDBA74]">
                                            x-count:{liveCount}
                                          </span>
                                        )}
                                        <span className="hidden font-mono text-[9px] text-[var(--muted)] sm:inline">
                                          {ep.schemaRef}
                                        </span>
                                      </span>
                                    </button>
                                    {ep.method === 'GET' && (
                                      <button
                                        type="button"
                                        disabled={apiTestBusy === ep.path}
                                        onClick={() => {
                                          setApiTestBusy(ep.path);
                                          void accountApiClient
                                            .testGet(ep.path)
                                            .then((res) => setApiTestResult(res))
                                            .catch(() =>
                                              setApiTestResult({
                                                ok: false,
                                                status: 0,
                                                xCount: null,
                                                path: ep.path,
                                                method: 'GET',
                                                data: { error: 'Network request failed.' },
                                              })
                                            )
                                            .finally(() => setApiTestBusy(null));
                                        }}
                                        className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded border border-[#0A3678]/35 bg-[#0A3678]/10 px-1.5 py-0.5 text-[9.5px] font-bold text-[#0A3678] hover:bg-[#0A3678]/20 disabled:opacity-50 dark:text-[#93C5FD]"
                                      >
                                        <Play size={8} aria-hidden="true" />
                                        <span>{apiTestBusy === ep.path ? '...' : 'Try'}</span>
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                        {apiTestResult && (
                          <div className="rounded-xl border border-[var(--border-soft)] bg-[#0F172A] p-2.5 text-[#E2E8F0]">
                            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                              <span className="flex items-center gap-1.5">
                                <span
                                  className="rounded px-1.5 py-0.5 font-extrabold text-white"
                                  style={{
                                    backgroundColor: apiTestResult.ok ? '#15803D' : '#B91C1C',
                                  }}
                                >
                                  {apiTestResult.status || 'ERR'}
                                </span>
                                <span className="font-bold">
                                  {apiTestResult.method} /api/v1{apiTestResult.path}
                                </span>
                                {apiTestResult.xCount !== null && (
                                  <span className="rounded bg-[#F37A16]/25 px-1.5 py-0.5 text-[#FDBA74]">
                                    x-count: {apiTestResult.xCount}
                                  </span>
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={() => setApiTestResult(null)}
                                className="cursor-pointer border-none bg-transparent p-0 text-[10px] font-bold text-[#94A3B8] hover:text-white"
                              >
                                Clear
                              </button>
                            </div>
                            <pre className="m-0 max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-[9.5px] leading-snug text-[#CBD5E1]">
                              {JSON.stringify(apiTestResult.data, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Filter Tabs with Live Counts (Unified Single-Collection Projection) */}
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', `All (${orderItems.length})`],
                    ['unpaid', `To pay (${orderAnalytics.counts.unpaid})`],
                    ['toShip', `To ship (${orderAnalytics.counts.toShip})`],
                    ['shipped', `To Receive (${orderAnalytics.counts.shipped})`],
                    ['toReview', `To Review (${orderAnalytics.counts.toReview})`],
                    ['refund', `Refund (${orderAnalytics.counts.refund})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`tab-btn ${orderFilter === key ? 'active' : ''}`}
                    onClick={() => setOrderFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {orderFilter === 'refund' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] px-3 py-2 text-xs dark:bg-[#B91C1C]/15">
                  <span className="font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                    Showing orders with linked RefundCase records.
                  </span>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setSubView('disputes')}
                  >
                    File / Manage Refunds
                  </button>
                </div>
              )}
              {visibleOrders.length === 0 ? (
                <div className="rounded-xl bg-[var(--card)] px-4 py-7 text-center text-xs text-[var(--muted)]">
                  <Package size={28} className="mx-auto mb-2 text-[#F37A16]" aria-hidden="true" />
                  <div className="text-sm font-bold text-[var(--heading)]">
                    {orderFilter === 'refund'
                      ? 'No active refund or return requests'
                      : 'No orders in this category yet'}
                  </div>
                  <div className="mt-1">
                    {orderFilter === 'refund'
                      ? 'RefundCase tickets linked to your orders appear here automatically.'
                      : 'Your payments, accepted offers, shipments, and delivery milestones appear here automatically.'}
                  </div>
                </div>
              ) : (
                visibleOrders.map((item) => (
                  <div key={item.orderId} className="chat-msg">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-sm text-[var(--heading)]">{item.title}</strong>
                      <div className="flex items-center gap-1">
                        <span className="badge badge-warn">{item.statusLabel}</span>
                        {item.refundCase && (
                          <span className="badge" style={{ background: '#FEE2E2', color: '#B91C1C' }}>
                            Refund: {item.refundCase.status}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mt-0.5 text-xs font-extrabold text-[var(--price-ink)]">
                      {item.amount}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">{item.subtitle}</div>
                    <div className="mt-0.5 font-mono text-[9.5px] text-[var(--muted)]">
                      {item.orderId} · state={item.state}
                    </div>
                    {item.refundCase && (
                      <div className="mt-1.5 rounded-lg bg-[#FEF2F2] px-2 py-1 text-[11px] text-[#991B1B] dark:bg-[#B91C1C]/15 dark:text-[#FCA5A5]">
                        <strong>{item.refundCase.reason}:</strong> {item.refundCase.details}
                      </div>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.bucket === 'unpaid' && !item.orderId.startsWith('ref_') && onOpenPaymentSection && (
                        <button
                          type="button"
                          className="btn btn-orange btn-sm"
                          onClick={() => {
                            onClose();
                            onOpenPaymentSection();
                          }}
                        >
                          Pay Now
                        </button>
                      )}
                      {item.bucket === 'toReview' && item.listingId && onOpenListing && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            const targetId = item.listingId;
                            if (!targetId) return;
                            onClose();
                            onOpenListing(targetId);
                          }}
                        >
                          Leave Review
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setDispTitle(item.title);
                          setSubView('disputes');
                        }}
                      >
                        {item.refundCase ? 'View Refund Case' : 'Request Refund'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* SUBVIEW: OVERSEAS SHIP */}
          {subView === 'overseas' && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
              <div className="flex items-center gap-2">
                <Globe size={19} className="text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />
                <h4 className="m-0 text-sm font-extrabold text-[var(--heading)]">
                  Overseas Ship · Cross-Border Logistics
                </h4>
              </div>
              <p className="m-0 text-xs leading-relaxed text-[var(--muted)]">
                Import products from China, Dubai, Turkey, UK, or the USA straight to Nigeria and Maiduguri, Borno State. Reads your default shipping address and active order queue automatically.
              </p>
              {/* Live Downstream Dependencies: Default Address + Active Shipping Orders */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] px-3 py-2 text-[11px]">
                <div className="min-w-0">
                  <div className="font-bold text-[var(--heading)]">
                    Destination:{' '}
                    {defaultAddress
                      ? `${defaultAddress.label} — ${defaultAddress.city}`
                      : 'No default address saved'}
                  </div>
                  <div className="text-[var(--muted)]">
                    Active TO_SHIP / TO_RECEIVE orders: {orderAnalytics.shippingQueueCount}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setSubView('addresses')}
                >
                  {defaultAddress ? 'Edit Address' : 'Add Address'}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <div className="form-group m-0">
                  <label htmlFor="overseasOrigin">Origin Hub</label>
                  <select
                    id="overseasOrigin"
                    value={shipOrigin}
                    onChange={(e) => setShipOrigin(e.target.value)}
                  >
                    <option>China (Guangzhou / Yiwu)</option>
                    <option>Dubai / UAE</option>
                    <option>Turkey (Istanbul)</option>
                    <option>United Kingdom</option>
                    <option>United States</option>
                  </select>
                </div>
                <div className="form-group m-0">
                  <label htmlFor="overseasItem">Item / Cargo Description</label>
                  <input
                    id="overseasItem"
                    type="text"
                    value={shipItem}
                    onChange={(e) => setShipItem(e.target.value)}
                    placeholder="e.g. Solar inverters, phones, textiles..."
                  />
                </div>
                <div className="form-group m-0">
                  <label htmlFor="overseasWeight">Estimated Weight / Quantity</label>
                  <input
                    id="overseasWeight"
                    type="text"
                    value={shipWeight}
                    onChange={(e) => setShipWeight(e.target.value)}
                    placeholder="e.g. 25 kg air cargo or 2 cartons"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/2348107041096?text=${encodeURIComponent(
                    `Overseas Shipping Request\nOrigin: ${shipOrigin}\nItem: ${shipItem || 'General cargo'}\nQty/Weight: ${shipWeight || 'TBD'}\nDestination: ${defaultAddress ? `${defaultAddress.address}, ${defaultAddress.city} (${defaultAddress.recipient})` : 'Maiduguri, Borno State, Nigeria'}\nActive Orders in Queue: ${orderAnalytics.shippingQueueCount}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-orange btn-sm flex-1 justify-center"
                >
                  <ExternalLink size={13} aria-hidden="true" />
                  Request Quote (WhatsApp)
                </a>
                {hubData?.onOpenAiAgent && (
                  <button
                    type="button"
                    className="btn btn-navy btn-sm flex-1 justify-center"
                    onClick={() => {
                      onClose();
                      hubData.onOpenAiAgent?.();
                    }}
                  >
                    <Sparkles size={13} aria-hidden="true" />
                    Search Global Suppliers
                  </button>
                )}
              </div>
            </div>
          )}

          {/* SUBVIEW: SHIPPING ADDRESS */}
          {subView === 'addresses' && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin size={18} className="text-[#F37A16]" aria-hidden="true" />
                  <h4 className="m-0 text-sm font-extrabold text-[var(--heading)]">
                    Shipping Addresses
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => openOrdersView(orderAnalytics.counts.toShip > 0 ? 'toShip' : 'shipped')}
                  className="cursor-pointer rounded-full border border-[#0A3678]/30 bg-[#0A3678]/10 px-2 py-0.5 text-[10px] font-bold text-[#0A3678] dark:text-[#93C5FD]"
                >
                  Feeds {orderAnalytics.shippingQueueCount} active shipment{orderAnalytics.shippingQueueCount === 1 ? '' : 's'}
                </button>
              </div>
              <form onSubmit={handleAddAddress} className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (Home / Office)"
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                  />
                  <input
                    type="text"
                    required
                    value={addrRecipient}
                    onChange={(e) => setAddrRecipient(e.target.value)}
                    placeholder="Recipient name"
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                  />
                </div>
                <input
                  type="tel"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  placeholder="Phone number"
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                />
                <input
                  type="text"
                  required
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder="Street / Landmark (e.g. Old GRA, near Polo)"
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                />
                <input
                  type="text"
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="City / State"
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                />
                <button type="submit" className="btn btn-orange btn-sm justify-center">
                  <Plus size={13} aria-hidden="true" />
                  Save Delivery Address
                </button>
              </form>

              {addresses.length === 0 ? (
                <div className="rounded-xl bg-[var(--surface-sub)] p-4 text-center text-xs text-[var(--muted)]">
                  No saved delivery addresses yet. Add one above for faster orders.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-[var(--heading)]">
                          {addr.label} · {addr.recipient}
                        </strong>
                        {addr.isDefault && (
                          <span className="badge badge-ok">Default</span>
                        )}
                      </div>
                      <div className="mt-1 text-[var(--ink)]">{addr.address}</div>
                      <div className="text-[var(--muted)]">
                        {addr.city} · {addr.phone}
                      </div>
                      <div className="mt-2 flex gap-2">
                        {!addr.isDefault && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleSetDefaultAddress(addr.id)}
                          >
                            Set Default
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-outline btn-sm text-red-600"
                          onClick={() => handleDeleteAddress(addr.id)}
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SUBVIEW: FOLLOWED STORES */}
          {subView === 'stores' && (() => {
            const q = storeSearch.trim().toLowerCase();
            const filteredStores = MARKETPLACE_STORES_DIRECTORY.filter((s) => {
              if (storeCategoryFilter === 'following' && !followedStoreIds.includes(s.id)) {
                return false;
              }
              if (
                storeCategoryFilter !== 'all' &&
                storeCategoryFilter !== 'following' &&
                s.category !== storeCategoryFilter
              ) {
                return false;
              }
              if (!q) return true;
              return (
                s.name.toLowerCase().includes(q) ||
                s.region.toLowerCase().includes(q) ||
                s.focus.toLowerCase().includes(q)
              );
            });
            const followedDirCount = MARKETPLACE_STORES_DIRECTORY.filter((s) =>
              followedStoreIds.includes(s.id)
            ).length;
            const selectedOutreachStore =
              MARKETPLACE_STORES_DIRECTORY.find((s) => s.id === outreachStoreId) ??
              MARKETPLACE_STORES_DIRECTORY[0];
            const outreachDraft = buildPartnershipEmailDraft(
              selectedOutreachStore.name,
              outreachTrack,
              selectedOutreachStore.partnerPortalUrl
            );

            const renderStoreRow = (entry: (typeof MARKETPLACE_STORES_DIRECTORY)[number]) => {
              const isFollowing = followedStoreIds.includes(entry.id);
              return (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-extrabold text-[var(--heading)]">
                        {entry.name}
                      </span>
                      <span className="text-[10.5px] font-semibold text-[var(--muted)]">
                        · {entry.region}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
                      {entry.focus}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <a
                      href={entry.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[10.5px] font-bold text-[var(--heading)] no-underline hover:bg-[var(--surface-sub)]"
                      aria-label={`Visit ${entry.name}`}
                    >
                      <span>Visit</span>
                      <ExternalLink size={10} aria-hidden="true" />
                    </a>
                    {entry.partnerPortalUrl && (
                      <a
                        href={entry.partnerPortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#0A3678]/25 bg-[#0A3678]/5 px-2 py-1 text-[10.5px] font-bold text-[#0A3678] no-underline hover:bg-[#0A3678]/10 dark:border-[#93C5FD]/30 dark:bg-[#93C5FD]/10 dark:text-[#93C5FD]"
                        aria-label={`${entry.name} partner portal`}
                      >
                        <span>Portal</span>
                        <ExternalLink size={10} aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      className={`btn btn-sm whitespace-nowrap ${
                        isFollowing ? 'btn-orange' : 'btn-outline'
                      }`}
                      onClick={() => toggleFollowStore(entry.id)}
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </button>
                  </div>
                </div>
              );
            };

            return (
              <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Store size={18} className="text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />
                    <div>
                      <h4 className="m-0 text-sm font-extrabold text-[var(--heading)]">
                        Followed Stores &amp; Verified Agents
                      </h4>
                      <div className="text-[11px] text-[var(--muted)]">
                        {acceptedStores.length} local verified agent{acceptedStores.length === 1 ? '' : 's'} · {MARKETPLACE_STORES_DIRECTORY.length} global &amp; regional marketplaces
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOutreachOpen((v) => !v)}
                    className={`btn btn-sm ${outreachOpen ? 'btn-navy' : 'btn-outline'}`}
                  >
                    <Mail size={12} aria-hidden="true" />
                    <span>{outreachOpen ? 'Hide Outreach' : 'Draft Partnership Email'}</span>
                  </button>
                </div>

                {/* Verified Yasheikh Express Local Agents */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)]/60 p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#0A3678] dark:text-[#93C5FD]">
                    <ShieldCheck size={13} aria-hidden="true" />
                    <span>Verified Yasheikh Express Agents</span>
                  </div>
                  {acceptedStores.length === 0 ? (
                    <div className="rounded-lg bg-[var(--card)] p-3 text-center text-xs text-[var(--muted)]">
                      No verified local partner stores are published yet. Accepted agents will appear here to follow.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {acceptedStores.map((store) => {
                        const isFollowing = followedStoreIds.includes(store.id);
                        return (
                          <div
                            key={store.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--card)] p-2.5"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-extrabold text-[var(--heading)]">
                                {store.name}
                              </div>
                              <div className="truncate text-[11px] text-[var(--muted)]">
                                {store.area || 'Maiduguri, Borno State'}
                              </div>
                            </div>
                            <button
                              type="button"
                              className={`btn btn-sm whitespace-nowrap ${
                                isFollowing ? 'btn-orange' : 'btn-outline'
                              }`}
                              onClick={() => toggleFollowStore(store.id)}
                            >
                              {isFollowing ? 'Following' : 'Follow'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Partnership Outreach Email Drafter */}
                {outreachOpen && (
                  <div className="rounded-xl border border-[#F37A16]/40 bg-[#FFF7ED]/70 p-3 dark:bg-[#F37A16]/10">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[var(--heading)]">
                        Partnership Outreach Email Builder
                      </span>
                      {selectedOutreachStore.partnerPortalUrl && (
                        <a
                          href={selectedOutreachStore.partnerPortalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0A3678] no-underline hover:underline dark:text-[#93C5FD]"
                        >
                          <span>Open {selectedOutreachStore.name} Portal</span>
                          <ExternalLink size={10} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <label className="block text-[11px] font-bold text-[var(--heading)]">
                        Target Marketplace
                        <select
                          value={outreachStoreId}
                          onChange={(e) => setOutreachStoreId(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs font-normal text-[var(--heading)]"
                        >
                          {MARKETPLACE_CATEGORIES.map((cat) => (
                            <optgroup key={cat.id} label={cat.label}>
                              {MARKETPLACE_STORES_DIRECTORY.filter((s) => s.category === cat.id).map(
                                (s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name} ({s.region})
                                  </option>
                                )
                              )}
                            </optgroup>
                          ))}
                        </select>
                      </label>
                      <label className="block text-[11px] font-bold text-[var(--heading)]">
                        Partnership Type
                        <select
                          value={outreachTrack}
                          onChange={(e) => setOutreachTrack(e.target.value as PartnershipTrackId)}
                          className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs font-normal text-[var(--heading)]"
                        >
                          {PARTNERSHIP_TRACKS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--card)] p-2.5 text-[11px] text-[var(--ink)]">
                      <div className="font-extrabold text-[var(--heading)]">
                        Subject: {outreachDraft.subject}
                      </div>
                      <pre className="mt-1.5 max-h-44 overflow-y-auto whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-[var(--ink)]">
                        {outreachDraft.body}
                      </pre>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-orange btn-sm"
                        onClick={() => {
                          const fullText = `Subject: ${outreachDraft.subject}\n\n${outreachDraft.body}`;
                          try {
                            void navigator.clipboard.writeText(fullText);
                            onToast(`Copied outreach draft for ${selectedOutreachStore.name}.`);
                          } catch {
                            onToast('Select and copy the email draft text above.');
                          }
                        }}
                      >
                        <Copy size={12} aria-hidden="true" />
                        <span>Copy Email Draft</span>
                      </button>
                      <a
                        href={`mailto:?subject=${encodeURIComponent(outreachDraft.subject)}&body=${encodeURIComponent(outreachDraft.body)}`}
                        className="btn btn-outline btn-sm no-underline"
                      >
                        <Mail size={12} aria-hidden="true" />
                        <span>Open Mail App</span>
                      </a>
                    </div>
                  </div>
                )}

                {/* Global & Regional Marketplaces Directory */}
                <div className="border-t border-[var(--border-soft)] pt-3">
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
                    <h5 className="m-0 text-xs font-extrabold uppercase tracking-wide text-[var(--heading)]">
                      Global &amp; Regional Marketplaces Directory
                    </h5>
                    <span className="text-[10.5px] text-[var(--muted)]">
                      External reference directory — follow to bookmark
                    </span>
                  </div>

                  {/* Search & Category Tabs */}
                  <div className="relative mb-2">
                    <Search
                      size={13}
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={storeSearch}
                      onChange={(e) => setStoreSearch(e.target.value)}
                      placeholder="Search marketplaces or regions (e.g. Amazon, Nigeria, China)..."
                      aria-label="Search marketplaces directory"
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] py-1.5 pl-8 pr-3 text-xs text-[var(--heading)]"
                    />
                  </div>
                  <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Marketplace categories">
                    {[
                      { id: 'all' as const, label: `All (${MARKETPLACE_STORES_DIRECTORY.length})` },
                      { id: 'following' as const, label: `Following (${followedDirCount})` },
                      ...MARKETPLACE_CATEGORIES.map((c) => ({
                        id: c.id,
                        label: c.shortLabel,
                      })),
                    ].map((tab) => {
                      const active = storeCategoryFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setStoreCategoryFilter(tab.id)}
                          className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                            active
                              ? 'border-[#0A3678] bg-[#0A3678] text-white dark:border-[#F37A16] dark:bg-[#F37A16]'
                              : 'border-[var(--border)] bg-[var(--surface-sub)] text-[var(--heading)] hover:bg-[var(--card)]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {filteredStores.length === 0 ? (
                    <div className="rounded-xl bg-[var(--surface-sub)] p-4 text-center text-xs text-[var(--muted)]">
                      {storeCategoryFilter === 'following'
                        ? 'You have not followed any directory marketplaces yet. Switch to All to follow stores.'
                        : 'No marketplaces match your search.'}
                    </div>
                  ) : storeCategoryFilter === 'all' && !q ? (
                    <div className="flex flex-col gap-3">
                      {MARKETPLACE_CATEGORIES.map((cat) => {
                        const group = filteredStores.filter((s) => s.category === cat.id);
                        return (
                          <div key={cat.id}>
                            <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold text-[#0A3678] dark:text-[#93C5FD]">
                              <span>{cat.label}</span>
                              <span className="font-semibold text-[var(--muted)]">
                                {group.length}
                              </span>
                            </div>
                            <div className="flex flex-col gap-1.5">
                              {group.map(renderStoreRow)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {filteredStores.map(renderStoreRow)}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* SUBVIEW: BROWSING HISTORY */}
          {subView === 'history' && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History size={18} className="text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />
                  <h4 className="m-0 text-sm font-extrabold text-[var(--heading)]">
                    Browsing History
                  </h4>
                </div>
                {recentlyViewedListings.length > 0 && onClearRecentlyViewed && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      onClearRecentlyViewed();
                      onToast('Browsing history cleared.');
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>
              {recentlyViewedListings.length === 0 ? (
                <div className="rounded-xl bg-[var(--surface-sub)] p-5 text-center text-xs text-[var(--muted)]">
                  Products and properties you view on Yasheikh Express will appear here for quick access.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {recentlyViewedListings.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (onOpenListing) {
                          onClose();
                          onOpenListing(item.id);
                        }
                      }}
                      className="flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] p-2.5 text-left transition-colors hover:border-[var(--orange)]"
                    >
                      {item.photos?.[0] ? (
                        <img
                          src={item.photos[0]}
                          alt={item.title}
                          loading="lazy"
                          className="h-12 w-12 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--border-soft)] text-[var(--muted)]">
                          <Package size={18} aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-extrabold text-[var(--heading)]">
                          {item.title}
                        </div>
                        <div className="truncate text-[11px] text-[var(--muted)]">
                          {item.category} · {item.location}
                        </div>
                        <div className="text-xs font-bold text-[var(--price-ink)]">
                          {item.price}
                        </div>
                      </div>
                      <ChevronRight size={15} className="shrink-0 text-[var(--muted)]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SUBVIEW: PAY LATER */}
          {subView === 'payLater' && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
              <div className="flex items-center gap-2">
                <CalendarClock size={19} className="text-[#F37A16]" aria-hidden="true" />
                <h4 className="m-0 text-sm font-extrabold text-[var(--heading)]">
                  Pay Later · Installment Plans
                </h4>
              </div>
              <p className="m-0 text-xs leading-relaxed text-[var(--muted)]">
                Spread payments on eligible land, houses, rentals, and vehicles across Maiduguri &amp; Borno State using our verified installment wallets.
              </p>
              <div className="divide-y divide-[var(--border-soft)] rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] text-xs">
                <div className="px-3 pt-2.5 pb-1.5 text-[11px] font-extrabold text-[var(--heading)]">
                  Official Installment Wallets
                </div>
                {(dashboardSnapshot?.wallet?.wallets?.length
                  ? dashboardSnapshot.wallet.wallets
                  : [
                      {
                        provider: dashboardSnapshot?.wallet?.provider || 'Moniepoint Business',
                        accountNumber: dashboardSnapshot?.wallet?.accountNumber || '3007918111',
                        accountName: dashboardSnapshot?.wallet?.accountName || 'GALTIMARI MUSTAPHA BUKAR',
                        currency: 'NGN',
                      },
                      {
                        provider: 'Opay',
                        accountNumber: '8107041096',
                        currency: 'NGN',
                      },
                    ]
                ).map((w) => (
                  <div
                    key={`${w.provider}-${w.accountNumber}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[var(--muted)]">{w.provider}</div>
                      <div className="font-mono text-sm font-black tabular-nums text-[var(--heading)]">
                        {w.accountNumber}
                      </div>
                      {w.accountName && (
                        <div className="mt-0.5 text-[10.5px] font-semibold text-[var(--muted)]">
                          Account Name: {w.accountName}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm shrink-0"
                      onClick={() => {
                        try {
                          void navigator.clipboard.writeText(w.accountNumber);
                          onToast(`Copied ${w.provider} wallet ${w.accountNumber}.`);
                        } catch {
                          onToast(`${w.provider} wallet: ${w.accountNumber}`);
                        }
                      }}
                    >
                      <Copy size={12} aria-hidden="true" />
                      <span>Copy</span>
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {onOpenPaymentSection && (
                  <button
                    type="button"
                    className="btn btn-orange btn-sm flex-1 justify-center"
                    onClick={() => {
                      onClose();
                      onOpenPaymentSection();
                    }}
                  >
                    Make Installment Payment
                  </button>
                )}
                <a
                  href="https://wa.me/2348107041096?text=Hello%20Yasheikh%20Express%2C%20I%20would%20like%20to%20arrange%20a%20Pay%20Later%20installment%20plan."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm flex-1 justify-center"
                >
                  Discuss Plan on WhatsApp
                </a>
              </div>
            </div>
          )}

          {/* UNIFIED SUBVIEW: MEMBERSHIPS (PLUS & 88 SOLUTION VIP) */}
          {(subView === 'plus' || subView === 'vip88') && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
                <div className="mb-1 flex items-center gap-2">
                  <Crown size={18} className="text-[#D97706]" aria-hidden="true" />
                  <h4 className="m-0 text-sm font-extrabold text-[var(--heading)]">
                    Memberships · PLUS &amp; 88 Solution VIP
                  </h4>
                </div>
                <p className="m-0 text-xs leading-relaxed text-[var(--muted)]">
                  Both tiers are combined here so you can compare everyday buyer/seller perks against high-volume global sourcing support.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Tier 1: PLUS */}
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#F37A16]/40 bg-[var(--card)] p-3.5 shadow-sm">
                  <div>
                    <div className="mb-1 flex items-center gap-1.5">
                      <Crown size={16} className="text-[#D97706]" aria-hidden="true" />
                      <span className="text-sm font-extrabold text-[var(--heading)]">
                        YasheikhExpress PLUS
                      </span>
                    </div>
                    <div className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-[#F37A16]">
                      Tier 1 · Base Membership
                    </div>
                    <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-xs text-[var(--ink)]">
                      <li className="flex items-start gap-1.5">
                        <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#F37A16]" aria-hidden="true" />
                        <span>Priority Admin review for property &amp; item listings</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#F37A16]" aria-hidden="true" />
                        <span>Direct WhatsApp &amp; phone concierge in Maiduguri</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#F37A16]" aria-hidden="true" />
                        <span>Early alerts on featured land, rentals &amp; vehicles</span>
                      </li>
                    </ul>
                  </div>
                  <a
                    href="https://wa.me/2348107041096?text=Hello%20Yasheikh%20Express%2C%20I%20would%20like%20details%20about%20joining%20YasheikhExpress%20PLUS."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-orange btn-sm justify-center"
                  >
                    <ExternalLink size={13} aria-hidden="true" />
                    Request PLUS
                  </a>
                </div>

                {/* Tier 2: 88 Solution VIP (nested premium tier) */}
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#0A3678]/35 bg-[var(--card)] p-3.5 shadow-sm">
                  <div>
                    <div className="mb-1 flex items-center gap-1.5">
                      <span
                        className="inline-flex h-5 items-center justify-center rounded px-1.5 text-[10px] font-black text-white"
                        style={{ background: 'linear-gradient(135deg, #0A3678 0%, #F37A16 100%)' }}
                      >
                        88
                      </span>
                      <span className="text-sm font-extrabold text-[var(--heading)]">
                        88 Solution VIP
                      </span>
                    </div>
                    <div className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-[#0A3678] dark:text-[#93C5FD]">
                      Tier 2 · Nested Premium (Includes PLUS)
                    </div>
                    <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-xs text-[var(--ink)]">
                      <li className="flex items-start gap-1.5">
                        <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />
                        <span>Guided global supplier &amp; overseas shipping support</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />
                        <span>Dedicated inspection &amp; documentation assistance</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#0A3678] dark:text-[#93C5FD]" aria-hidden="true" />
                        <span>Direct access to Founder / Admin Mustapha Bukar</span>
                      </li>
                    </ul>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <a
                      href="https://wa.me/2348107041096?text=Hello%20Yasheikh%20Express%2C%20I%20am%20interested%20in%20the%2088%20Solution%20VIP%20tier."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-navy btn-sm justify-center"
                    >
                      <ExternalLink size={13} aria-hidden="true" />
                      Enquire About 88 VIP
                    </a>
                    {hubData?.onOpenAiAgent && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm justify-center"
                        onClick={() => {
                          onClose();
                          hubData.onOpenAiAgent?.();
                        }}
                      >
                        <Sparkles size={13} aria-hidden="true" />
                        Open AI Sourcing Agent
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUBVIEW: COUPONS */}
          {subView === 'coupons' && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
              <h4 className="m-0 flex items-center gap-1.5 text-sm font-extrabold text-[var(--heading)]">
                <Ticket size={17} color="#F37A16" aria-hidden="true" />
                Coupons &amp; Vouchers
              </h4>
              <p className="m-0 text-xs text-[var(--muted)]">
                Enter an official Yasheikh Express promo or fee-discount code provided by Admin.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter promo code..."
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-3 py-2 text-xs text-[var(--heading)]"
                />
                <button
                  type="button"
                  className="btn btn-orange btn-sm"
                  onClick={() => {
                    if (!couponCode.trim()) return;
                    setCouponMsg('No active promotion matches that code right now.');
                  }}
                >
                  Apply
                </button>
              </div>
              {couponMsg && <div className="status-banner">{couponMsg}</div>}
              <div className="rounded-xl bg-[var(--surface-sub)] p-4 text-center text-xs text-[var(--muted)]">
                No active coupons in your account yet.
              </div>
            </div>
          )}

          {/* SUBVIEW: SHOPPING CREDIT */}
          {subView === 'credit' && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
              <h4 className="m-0 flex items-center gap-1.5 text-sm font-extrabold text-[var(--heading)]">
                <CreditCard size={17} color="#F37A16" aria-hidden="true" />
                Shopping Credit Balance
              </h4>
              <div
                className="rounded-xl border border-[#F37A16] p-4 text-white"
                style={{ background: 'linear-gradient(135deg, #0A3678 0%, #06234F 100%)' }}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
                  Available Credit Value
                </div>
                <div className="mt-1 text-2xl font-black tabular-nums">
                  ₦{creditNgn.toLocaleString('en-NG')}
                </div>
                <div className="mt-1 text-xs font-bold text-[#FDBA74]">
                  {creditTokens} YasheikhExpress Token{creditTokens === 1 ? '' : 's'} (₦1,000 each)
                </div>
              </div>
              <div className="divide-y divide-[var(--border-soft)] rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] text-xs">
                <div className="px-3 pt-2.5 pb-1.5 text-[11px] font-extrabold text-[var(--heading)]">
                  Official Top-Up Wallets
                </div>
                {(dashboardSnapshot?.wallet?.wallets?.length
                  ? dashboardSnapshot.wallet.wallets
                  : [
                      {
                        provider: dashboardSnapshot?.wallet?.provider || 'Moniepoint Business',
                        accountNumber: dashboardSnapshot?.wallet?.accountNumber || '3007918111',
                        accountName: dashboardSnapshot?.wallet?.accountName || 'GALTIMARI MUSTAPHA BUKAR',
                        currency: 'NGN',
                      },
                      {
                        provider: 'Opay',
                        accountNumber: '8107041096',
                        currency: 'NGN',
                      },
                    ]
                ).map((w) => (
                  <div
                    key={`${w.provider}-${w.accountNumber}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[var(--muted)]">{w.provider}</div>
                      <div className="font-mono text-sm font-black tabular-nums text-[var(--heading)]">
                        {w.accountNumber}
                      </div>
                      {w.accountName && (
                        <div className="mt-0.5 text-[10.5px] font-semibold text-[var(--muted)]">
                          {w.accountName}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm shrink-0"
                      onClick={() => {
                        try {
                          void navigator.clipboard.writeText(w.accountNumber);
                          onToast(`Copied ${w.provider} wallet ${w.accountNumber}.`);
                        } catch {
                          onToast(`${w.provider} wallet: ${w.accountNumber}`);
                        }
                      }}
                    >
                      <Copy size={12} aria-hidden="true" />
                      <span>Copy</span>
                    </button>
                  </div>
                ))}
              </div>
              <p className="m-0 text-xs text-[var(--muted)]">
                Earn bonus tokens through referrals or transfer and send your receipt via Admin Chat to credit tokens.
              </p>
            </div>
          )}

          {/* SUBVIEW: REFUND / IN DISPUTE */}
          {subView === 'disputes' && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
              <h4 className="m-0 flex items-center gap-1.5 text-sm font-extrabold text-[var(--heading)]">
                <AlertTriangle size={17} color={activeDisputes.length > 0 ? '#DC2626' : '#F37A16'} aria-hidden="true" />
                Refunds &amp; Return Claims
              </h4>
              {activeDisputes.length === 0 ? (
                <div className="rounded-xl bg-[var(--surface-sub)] p-3 text-xs text-[var(--muted)]">
                  You have no open refund or return requests right now.
                </div>
              ) : (
                activeDisputes.map((d) => (
                  <div key={d.id} className="chat-msg">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-xs text-[var(--heading)]">{d.listingTitle}</strong>
                      <span className="badge badge-sold">{d.status}</span>
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">{d.reason} • {d.time}</div>
                    <div className="mt-1 text-xs">{d.details}</div>
                    {d.resolutionNote && (
                      <div className="mt-1 text-[11px] font-bold text-[var(--price-ink)]">
                        Admin: {d.resolutionNote}
                      </div>
                    )}
                  </div>
                ))
              )}
              <form onSubmit={handleOpenDisputeSubmit} className="flex flex-col gap-2 border-t border-[var(--border-soft)] pt-3">
                <div className="text-xs font-extrabold text-[var(--heading)]">
                  Request Refund / Report Issue
                </div>
                <input
                  type="text"
                  required
                  placeholder="Order, property, or item title"
                  value={dispTitle}
                  onChange={(e) => setDispTitle(e.target.value)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                />
                <input
                  type="tel"
                  required
                  placeholder="Your phone number"
                  value={dispPhone}
                  onChange={(e) => setDispPhone(e.target.value)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                />
                <select
                  value={dispReason}
                  onChange={(e) => setDispReason(e.target.value)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                >
                  <option value="Refund Request">Refund Request</option>
                  <option value="Payment / Deposit Discrepancy">Payment / Deposit Discrepancy</option>
                  <option value="Title / Document Issue">Title / Document Issue</option>
                  <option value="Delayed Handover">Delayed Handover</option>
                </select>
                <textarea
                  required
                  placeholder="Describe the issue clearly..."
                  value={dispDetails}
                  onChange={(e) => setDispDetails(e.target.value)}
                  className="min-h-[72px] rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                />
                <button type="submit" className="btn btn-danger btn-sm justify-center" disabled={dispBusy}>
                  {dispBusy ? 'Submitting...' : 'Submit Refund / Dispute Claim'}
                </button>
              </form>
            </div>
          )}

          {/* SUBVIEW: SETTINGS */}
          {subView === 'settings' && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
              <h4 className="m-0 text-sm font-extrabold text-[var(--heading)]">
                Account Settings
              </h4>

              <div className="flex items-center gap-3 rounded-xl bg-[var(--surface-sub)] p-3">
                <img
                  src={activeAvatarSrc}
                  alt="Selected avatar preview"
                  className="h-12 w-12 shrink-0 rounded-full border-2 border-[#F37A16] bg-[#FFF4E5] object-cover"
                />
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()}>
                    <Camera size={13} aria-hidden="true" />
                    {avatarUrl ? 'Change Photo' : 'Upload Photo'}
                  </button>
                  {avatarUrl && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={handleUseMascotAvatar}>
                      Use Mascot Cow
                    </button>
                  )}
                </div>
              </div>

              <form onSubmit={handleSaveName} className="flex flex-col gap-1.5">
                <label htmlFor="profileDisplayName" className="text-xs font-bold text-[var(--heading)]">
                  Username / Display Name (default handle: {tbHandle})
                </label>
                <div className="flex gap-2">
                  <input
                    id="profileDisplayName"
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder={tbHandle}
                    className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                  />
                  <button type="submit" className="btn btn-orange btn-sm">
                    Save
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap gap-1.5">
                <button type="button" className="btn btn-outline btn-sm" onClick={onToggleTheme}>
                  {theme === 'dark' ? <Sun size={13} aria-hidden="true" /> : <Moon size={13} aria-hidden="true" />}
                  {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    onClose();
                    onOpenNotifications();
                  }}
                >
                  Notifications
                </button>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-[var(--heading)]">Language</div>
                <div className="flex gap-1.5">
                  {(
                    [
                      ['en', 'English'],
                      ['ha', 'Hausa'],
                      ['kr', 'Kanuri'],
                    ] as const
                  ).map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      className={`tab-btn ${lang === code ? 'active' : ''}`}
                      onClick={() => onChangeLang(code)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {signedIn && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm w-full justify-center"
                  onClick={() => {
                    void onSignOut();
                    onClose();
                  }}
                >
                  <LogOut size={14} aria-hidden="true" />
                  Sign Out
                </button>
              )}
            </div>
          )}

          {/* SUBVIEW: HELP CENTER */}
          {subView === 'help' && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
              <h4 className="m-0 text-sm font-extrabold text-[var(--heading)]">
                Help Center &amp; Support
              </h4>
              <button
                type="button"
                className="btn btn-orange btn-sm w-full justify-center"
                onClick={() => {
                  onClose();
                  onOpenChatAdmin();
                }}
              >
                <MessageSquare size={14} aria-hidden="true" />
                Chat with Support Admin
              </button>
              <a
                className="btn btn-outline btn-sm w-full justify-center"
                href="https://wa.me/2348107041096?text=Hello%20Yasheikh%20Express%20Support%2C%20I%20need%20help%20with%20my%20account."
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp Support (08107041096)
              </a>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {(
                  [
                    ['faq', 'FAQ'],
                    ['refund', 'Refund / 1% Fee'],
                    ['terms', 'Terms of Service'],
                    ['privacy', 'Privacy Policy'],
                  ] as const
                ).map(([t, label]) => (
                  <button
                    key={t}
                    type="button"
                    className="btn btn-outline btn-sm justify-center"
                    onClick={() => {
                      onClose();
                      onOpenLegal(t);
                    }}
                  >
                    <ShieldCheck size={13} aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* SUBVIEW: SUGGESTION */}
          {subView === 'suggestion' && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-4">
              <h4 className="m-0 flex items-center gap-1.5 text-sm font-extrabold text-[var(--heading)]">
                <Lightbulb size={17} color="#F37A16" aria-hidden="true" />
                Suggestions &amp; Feedback
              </h4>
              <form onSubmit={handleSendSuggestion} className="flex flex-col gap-2">
                <select
                  value={sugTopic}
                  onChange={(e) => setSugTopic(e.target.value)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                >
                  <option value="Feature Suggestion">Feature Suggestion</option>
                  <option value="User Experience Feedback">User Experience Feedback</option>
                  <option value="Report a Bug">Report a Bug</option>
                  <option value="Business Partnership">Business Partnership</option>
                </select>
                <textarea
                  required
                  placeholder="Tell us how we can improve Yasheikh Express..."
                  value={sugMessage}
                  onChange={(e) => setSugMessage(e.target.value)}
                  className="min-h-[84px] rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-2 text-xs text-[var(--heading)]"
                />
                <button type="submit" className="btn btn-orange btn-sm justify-center" disabled={sugBusy}>
                  {sugBusy ? 'Sending...' : 'Send Suggestion'}
                </button>
              </form>
              {suggestions.length > 0 && (
                <div className="flex flex-col gap-1.5 pt-2">
                  <div className="text-[11px] font-bold text-[var(--muted)]">
                    Recent Feedback
                  </div>
                  {suggestions.slice(0, 5).map((s) => (
                    <div key={s.id} className="chat-msg">
                      <div className="chat-meta">{s.topic} • {s.time}</div>
                      <div className="text-xs">{s.message}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
