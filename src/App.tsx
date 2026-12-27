import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  clearAccessToken,
  db,
  googleSignIn,
  handleFirestoreError,
  initAuth,
  isAdminEmail,
  logout,
  OperationType,
  uploadAgentKycToStorage,
  uploadAgentPhotoToStorage,
  uploadListingDocToStorage,
  uploadListingVideoToStorage,
  uploadReceiptToStorage,
} from './lib/firebase.ts';
import {
  BrowserPushStatus,
  dispatchServerNotification,
  getBrowserPushStatus,
  requestBrowserPushPermission,
  triggerBrowserPush,
} from './lib/notifications.ts';
import { isSafeHttpUrl, resolveListingVideo } from './lib/video.ts';
import { downloadCsv } from './lib/csvExport.ts';
import { AppLang, I18N, LANG_LABELS } from './lib/i18n.ts';
import { OfficialLogoSvg } from './components/OfficialLogoSvg.tsx';
import type { SmartToolTab } from './components/SmartToolsDrawer.tsx';
import { SavedInquiriesDrawer } from './components/SavedInquiriesDrawer.tsx';
import type { ReceiptPrefill } from './components/ReceiptInvoiceModal.tsx';
import type { LegalTab } from './components/LegalFaqModal.tsx';
import type { BulkImportRow } from './components/BulkListingImportModal.tsx';
import { NotificationsModal } from './components/NotificationsModal.tsx';
import { ReferralRewardsCard } from './components/ReferralRewardsCard.tsx';

const InstallmentCalculatorModal = lazy(() =>
  import('./components/InstallmentCalculatorModal.tsx').then((m) => ({
    default: m.InstallmentCalculatorModal,
  }))
);
const ReceiptInvoiceModal = lazy(() =>
  import('./components/ReceiptInvoiceModal.tsx').then((m) => ({
    default: m.ReceiptInvoiceModal,
  }))
);
const CompareListingsModal = lazy(() =>
  import('./components/CompareListingsModal.tsx').then((m) => ({
    default: m.CompareListingsModal,
  }))
);
const EditListingModal = lazy(() =>
  import('./components/EditListingModal.tsx').then((m) => ({
    default: m.EditListingModal,
  }))
);
const LegalFaqModal = lazy(() =>
  import('./components/LegalFaqModal.tsx').then((m) => ({
    default: m.LegalFaqModal,
  }))
);
const ListingShareQrModal = lazy(() =>
  import('./components/ListingShareQrModal.tsx').then((m) => ({
    default: m.ListingShareQrModal,
  }))
);
const TitleVaultModal = lazy(() =>
  import('./components/TitleVaultModal.tsx').then((m) => ({
    default: m.TitleVaultModal,
  }))
);
const MakeOfferModal = lazy(() =>
  import('./components/MakeOfferModal.tsx').then((m) => ({
    default: m.MakeOfferModal,
  }))
);
const BulkListingImportModal = lazy(() =>
  import('./components/BulkListingImportModal.tsx').then((m) => ({
    default: m.BulkListingImportModal,
  }))
);
const OwnerSubmissionModal = lazy(() =>
  import('./components/OwnerSubmissionModal.tsx').then((m) => ({
    default: m.OwnerSubmissionModal,
  }))
);
import {
  ShopCategoriesStrip,
  type MarketplaceHubDataProps,
} from './components/MarketplaceServicesHub.tsx';
import { AccountMenuDrawer } from './components/AccountMenuDrawer.tsx';
import { SimplePaymentModal } from './components/SimplePaymentModal.tsx';
import { QuickBuyPanel } from './components/QuickBuyPanel.tsx';
import { BottomNavBar, BottomNavTab } from './components/BottomNavBar.tsx';
import {
  AdminAuthModal,
  AdminSecurityStatus,
  ChangeAdminPasswordModal,
} from './components/AdminAuthModal.tsx';
import {
  matchAlertListings,
  PriceAlertRule,
  PriceAlertsModal,
} from './components/PriceAlertsModal.tsx';
import { GoogleSignInButton } from './components/tools/WorkspaceHubTab.tsx';

import { AiAgentModal, type AiAgentMode } from './components/AiAgentModal.tsx';
const SmartToolsDrawer = lazy(() =>
  import('./components/SmartToolsDrawer.tsx').then((m) => ({ default: m.SmartToolsDrawer }))
);
const AgentDashboardModal = lazy(() =>
  import('./components/AgentDashboardModal.tsx').then((m) => ({ default: m.AgentDashboardModal }))
);
const AdminAnalyticsTab = lazy(() =>
  import('./components/AdminAnalyticsTab.tsx').then((m) => ({ default: m.AdminAnalyticsTab }))
);
const InteractiveListingsMap = lazy(() =>
  import('./components/InteractiveListingsMap.tsx').then((m) => ({ default: m.InteractiveListingsMap }))
);
const AgreementGeneratorModal = lazy(() =>
  import('./components/AgreementGeneratorModal.tsx').then((m) => ({ default: m.AgreementGeneratorModal }))
);
const AdminPayoutsTab = lazy(() =>
  import('./components/AdminPayoutsTab.tsx').then((m) => ({ default: m.AdminPayoutsTab }))
);
const DealMilestonesTab = lazy(() =>
  import('./components/DealMilestonesTab.tsx').then((m) => ({ default: m.DealMilestonesTab }))
);
const UserProfileHubModal = lazy(() =>
  import('./components/UserProfileHubModal.tsx').then((m) => ({ default: m.UserProfileHubModal }))
);
const InteractiveMapTab = lazy(() =>
  import('./components/tools/InteractiveMapTab.tsx').then((m) => ({ default: m.InteractiveMapTab }))
);
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall.ts';
import {
  Activity,
  BadgeCheck,
  Bell,
  Bookmark,
  Box,
  Briefcase,
  Calculator,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Cloud,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileSignature,
  FileSpreadsheet,
  Flag,
  FolderKanban,
  Globe,
  GraduationCap,
  Handshake,
  KeyRound,
  LayoutGrid,
  LocateFixed,
  Mail,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Clock,
  Gift,
  Home,
  Mic,
  Moon,
  Pencil,
  Phone,
  Pin,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  Scale,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Users,
  Video,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import {
  AgentActivityRecord,
  AgentApplication,
  AgentChatMessage,
  AgreementRecord,
  AppNotification,
  ChatMessage,
  CommissionPayout,
  DealMilestone,
  DealMilestoneStage,
  DisputeTicket,
  FavoriteRecord,
  InquiryRecord,
  InspectionBooking,
  Listing,
  ListingDocument,
  ListingReport,
  ListingReview,
  OwnerSubmission,
  PaymentNotice,
  PriceOffer,
  ReferralRecord,
  RentReminder,
  TitleDocType,
  TokenLedgerEntry,
  TokenLogItem,
  TokenWallet,
  UserRegistration,
} from './types/marketplace.ts';

const ADMIN_EMAIL = 'yasheikhexpress@gmail.com';
const ADMIN_PHOTO_URL = '/assets/aistudio/IMG_20261021_224035_da9b5810.jpg';
const SOCIAL_URLS: Record<string, string> = {
  whatsapp: 'https://chat.whatsapp.com/Ef6MbWn2aPWDXlWYk5xUEO?s=cl&p=a&iam=2',
  facebook: 'https://facebook.com/groups/1520648093364692/',
  tiktok: 'https://www.tiktok.com/@yasheikh.express?_r=1&_t=ZS-9C974Jryqdl',
};

const KEYS = {
  listings: 'ysx_listings_v2',
  users: 'ysx_users_v2',
  payments: 'ysx_payments_v2',
  agents: 'ysx_agents_v2',
  chat: 'ysx_chat_v2',
  token: 'ysx_token_v2',
  tokenLog: 'ysx_token_log_v2',
  favorites: 'ysx_favorites_v2',
  inquiries: 'ysx_inquiries_v2',
  theme: 'ysx_theme_v1',
  priceAlerts: 'ysx_price_alerts_v1',
  agentChats: 'ysx_agent_chats_v1',
  agentActivities: 'ysx_agent_activities_v1',
  reviews: 'ysx_reviews_v1',
  reports: 'ysx_reports_v1',
  inspections: 'ysx_inspections_v1',
  tokenWallets: 'ysx_token_wallets_v1',
  tokenLedger: 'ysx_token_ledger_v1',
  rentReminders: 'ysx_rent_reminders_v1',
  notifications: 'ysx_notifications_v1',
  listingDocuments: 'ysx_listing_docs_v1',
  offers: 'ysx_offers_v1',
  agreements: 'ysx_agreements_v1',
  commissionPayouts: 'ysx_commission_payouts_v1',
  ownerSubmissions: 'ysx_owner_submissions_v1',
  dealMilestones: 'ysx_deal_milestones_v1',
  disputes: 'ysx_disputes_v1',
  referrals: 'ysx_referrals_v1',
  recentlyViewed: 'ysx_recently_viewed_v1',
  pendingRef: 'ysx_pending_ref_v1',
  lang: 'ysx_lang_v1',
};

const CATEGORIES = [
  'All',
  'Land',
  'Houses for Sale',
  'Houses for Rent',
  'Vehicles',
  'Electronics / Mobile',
  'Clothes / Fashion',
  'Food',
  'Apparel & Accessories',
  'Home Appliances',
  'Computer & Office',
  'Home Improvement',
  'Home & Garden',
  'Sports & Entertainment',
  'Office & School Supplies',
];

const MAIDUGURI_AREA_PRESETS: Array<{ id: string; label: string; lat: number; lng: number }> = [
  { id: 'old-gra', label: 'Old GRA, Maiduguri', lat: 11.8367, lng: 13.1494 },
  { id: 'new-gra', label: 'New GRA, Maiduguri', lat: 11.8058, lng: 13.1642 },
  { id: 'polo', label: 'Polo District, Maiduguri', lat: 11.8256, lng: 13.1332 },
  { id: 'pompomari', label: 'Pompomari, Maiduguri', lat: 11.8492, lng: 13.1128 },
  { id: 'bulumkutu', label: 'Bulumkutu, Maiduguri', lat: 11.8414, lng: 13.0953 },
  { id: 'galtimari', label: 'Galtimari Lawanti, Maiduguri', lat: 11.862, lng: 13.138 },
];

function parseListingPrice(price: string): number {
  const digits = price.replace(/[^\d.]/g, '');
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : Number.MAX_SAFE_INTEGER;
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a.lat)) *
      Math.cos(toRad(b.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * r * Math.asin(Math.sqrt(h));
}

function loadState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveState(key: string, val: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (err) {
    console.error('Failed saving storage key:', key, err);
  }
}

function compressPhotoFile(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxW = 720;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src.slice(0, 110000));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let q = 0.72;
        let out = canvas.toDataURL('image/jpeg', q);
        while (out.length > 105000 && q > 0.3) {
          q -= 0.12;
          out = canvas.toDataURL('image/jpeg', q);
        }
        resolve(out);
      };
      img.onerror = () => resolve(null);
      img.src = src;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export default function App() {
  // Auth & Workspace token state (in-memory only for OAuth accessToken)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  // Google Maps Quota Banner (Case A Demo Key)
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Storefront & Explorer State
  const [listings, setListings] = useState<Listing[]>(() => loadState(KEYS.listings, []));
  const [users, setUsers] = useState<UserRegistration[]>(() => loadState(KEYS.users, []));
  const [payments, setPayments] = useState<PaymentNotice[]>(() => loadState(KEYS.payments, []));
  const [agents, setAgents] = useState<AgentApplication[]>(() => loadState(KEYS.agents, []));
  const [chatMsgs, setChatMsgs] = useState<ChatMessage[]>(() =>
    loadState(KEYS.chat, [
      {
        sender: 'Yasheikh Express',
        text: 'Welcome! Tap here anytime to chat directly with Admin.',
        time: 'System',
      },
    ])
  );
  const [tokenCardNumber, setTokenCardNumber] = useState<string>(() =>
    loadState(KEYS.token, 'YSX-TOKEN-0001-NG')
  );
  const [tokenLog, setTokenLog] = useState<TokenLogItem[]>(() =>
    loadState(KEYS.tokenLog, [])
  );


  // Theme state (persisted in localStorage, synced with documentElement.classList)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(KEYS.theme);
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  // Saved Favorites & Buyer Inquiry History
  const [favorites, setFavorites] = useState<FavoriteRecord[]>(() =>
    loadState(KEYS.favorites, [])
  );
  const [inquiries, setInquiries] = useState<InquiryRecord[]>(() =>
    loadState(KEYS.inquiries, [])
  );
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [agentDashOpen, setAgentDashOpen] = useState(false);
  const [viewingAgentUid, setViewingAgentUid] = useState<string | null>(null);
  const [agentChats, setAgentChats] = useState<AgentChatMessage[]>(() =>
    loadState(KEYS.agentChats, [])
  );
  const [agentActivities, setAgentActivities] = useState<AgentActivityRecord[]>(() =>
    loadState(KEYS.agentActivities, [])
  );
  const [clientAgentChatListing, setClientAgentChatListing] = useState<Listing | null>(null);
  const [clientAgentChatInput, setClientAgentChatInput] = useState('');
  const [receiptPreview, setReceiptPreview] = useState<PaymentNotice | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);
  const [calcInitial, setCalcInitial] = useState<{ price?: number; title?: string }>({});
  const [receiptGenOpen, setReceiptGenOpen] = useState(false);
  const [receiptPrefill, setReceiptPrefill] = useState<ReceiptPrefill | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlertRule[]>(() =>
    loadState(KEYS.priceAlerts, [])
  );
  const [alertsOpen, setAlertsOpen] = useState(false);

  // UI Filter & Modal State
  const [activeCategory, setActiveCategory] = useState('All');
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [areaFilter, setAreaFilter] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc' | 'nearest'>('newest');
  const [explorerViewMode, setExplorerViewMode] = useState<'grid' | 'map'>('grid');
  const [quickBuyOpen, setQuickBuyOpen] = useState(false);
  const [explorerFiltersOpen, setExplorerFiltersOpen] = useState(false);
  const [explorerCols, setExplorerCols] = useState<1 | 2 | 3>(() => {
    try {
      const saved = Number(localStorage.getItem('ysx_explorer_cols_v1'));
      if (saved === 1 || saved === 2 || saved === 3) return saved;
    } catch {
      // ignore storage errors
    }
    return 3;
  });
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [activeModal, setActiveModal] = useState<
    | null
    | 'authModal'
    | 'agentModal'
    | 'adminAuthModal'
    | 'adminRoomModal'
    | 'detailModal'
    | 'mapModal'
    | 'walletModal'
    | 'investModal'
    | 'aboutModal'
  >(null);
  const [detailItem, setDetailItem] = useState<Listing | null>(null);
  const [detailPhotoIdx, setDetailPhotoIdx] = useState(0);
  const [shareQrListing, setShareQrListing] = useState<Listing | null>(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [detailQty, setDetailQty] = useState(1);
  const [inquiryNote, setInquiryNote] = useState('');
  const [activeAdminTab, setActiveAdminTab] = useState<
    | 'panePost'
    | 'paneAnalytics'
    | 'paneTools'
    | 'paneChatBubble'
    | 'paneUsers'
    | 'panePayments'
    | 'paneOffers'
    | 'paneDocs'
    | 'panePayouts'
    | 'paneSubmissions'
    | 'paneDeals'
    | 'paneReferrals'
    | 'paneAgents'
    | 'paneInspections'
    | 'paneActivity'
    | 'paneReports'
    | 'paneTokens'
  >('panePost');
  const [adminExportsOpen, setAdminExportsOpen] = useState(false);
  const [adminAgentsStripOpen, setAdminAgentsStripOpen] = useState(false);
  const [adminAgentsFilter, setAdminAgentsFilter] = useState<'All' | 'Pending' | 'Accepted' | 'Rejected'>('All');
  const [adminActivityAgentFilter, setAdminActivityAgentFilter] = useState<string>('all');
  const [confirmDeleteAgentId, setConfirmDeleteAgentId] = useState<string | null>(null);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);
  const [confirmDeletePaymentId, setConfirmDeletePaymentId] = useState<string | null>(null);
  const [confirmDeleteActivityId, setConfirmDeleteActivityId] = useState<string | null>(null);
  const [confirmDeleteInspectionId, setConfirmDeleteInspectionId] = useState<string | null>(null);
  const [confirmClearActivities, setConfirmClearActivities] = useState(false);

  // Language, Edit Listing, Legal/FAQ, Reviews & Reports
  const [lang, setLang] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem(KEYS.lang);
      if (saved === 'ha' || saved === 'kr' || saved === 'en') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });
  const copy = I18N[lang];
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab>('terms');
  const [reviews, setReviews] = useState<ListingReview[]>(() => loadState(KEYS.reviews, []));
  const [reports, setReports] = useState<ListingReport[]>(() => loadState(KEYS.reports, []));
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState('Suspicious / Possible Scam');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);
  const [confirmDeleteReportId, setConfirmDeleteReportId] = useState<string | null>(null);
  const [inspections, setInspections] = useState<InspectionBooking[]>(() =>
    loadState(KEYS.inspections, [])
  );
  const [kycPreviewAgent, setKycPreviewAgent] = useState<AgentApplication | null>(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('11:00 AM');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingNote, setBookingNote] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [autoVerifyBusy, setAutoVerifyBusy] = useState(false);
  const [gatewayReturnBanner, setGatewayReturnBanner] = useState<string | null>(null);
  const deepLinkOpenedRef = useRef(false);

  // Token Wallet Ledger, Rent Reminders & Automated Notifications
  const [tokenWallets, setTokenWallets] = useState<TokenWallet[]>(() =>
    loadState(KEYS.tokenWallets, [])
  );
  const [tokenLedger, setTokenLedger] = useState<TokenLedgerEntry[]>(() =>
    loadState(KEYS.tokenLedger, [])
  );
  const [rentReminders, setRentReminders] = useState<RentReminder[]>(() =>
    loadState(KEYS.rentReminders, [])
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadState(KEYS.notifications, [])
  );
  const [notifOpen, setNotifOpen] = useState(false);
  const [pushStatus, setPushStatus] = useState<BrowserPushStatus>(() => getBrowserPushStatus());
  const [emailAlertsConfigured, setEmailAlertsConfigured] = useState(false);

  // Admin Token Ledger & Rent Reminder form state
  const [walletTargetUid, setWalletTargetUid] = useState('');
  const [walletTxType, setWalletTxType] = useState<'Issue' | 'Bonus' | 'Debit'>('Issue');
  const [walletTxAmount, setWalletTxAmount] = useState('1');
  const [walletTxNote, setWalletTxNote] = useState('');
  const [remTenantUid, setRemTenantUid] = useState('');
  const [remTenantName, setRemTenantName] = useState('');
  const [remTenantPhone, setRemTenantPhone] = useState('');
  const [remTenantEmail, setRemTenantEmail] = useState('');
  const [remPropertyTitle, setRemPropertyTitle] = useState('');
  const [remAmount, setRemAmount] = useState('');
  const [remCycle, setRemCycle] = useState<'Monthly' | 'Annual'>('Annual');
  const [remDueDate, setRemDueDate] = useState('');
  const [remNote, setRemNote] = useState('');

  // Title Vault, Price Offers, Agreements, Commission Payouts & Bulk CSV Import
  const [listingDocs, setListingDocs] = useState<ListingDocument[]>(() =>
    loadState(KEYS.listingDocuments, [])
  );
  const [offers, setOffers] = useState<PriceOffer[]>(() => loadState(KEYS.offers, []));
  const [agreements, setAgreements] = useState<AgreementRecord[]>(() =>
    loadState(KEYS.agreements, [])
  );
  const [commissionPayouts, setCommissionPayouts] = useState<CommissionPayout[]>(() =>
    loadState(KEYS.commissionPayouts, [])
  );
  const [vaultListing, setVaultListing] = useState<Listing | null>(null);
  const [offerListing, setOfferListing] = useState<Listing | null>(null);
  const [agreementModalOpen, setAgreementModalOpen] = useState(false);
  const [agreementListing, setAgreementListing] = useState<Listing | null>(null);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [counterDrafts, setCounterDrafts] = useState<Record<string, { amount: string; note: string }>>({});
  const [mapMode, setMapMode] = useState<'pins' | 'google' | 'social'>('pins');
  const [walletModalTab, setWalletModalTab] = useState<'tokens' | 'rent' | 'deals' | 'referrals'>('tokens');

  // Owner Submissions, Deal Milestones & Disputes, Referrals & Recently Viewed
  const [ownerSubmissions, setOwnerSubmissions] = useState<OwnerSubmission[]>(() =>
    loadState(KEYS.ownerSubmissions, [])
  );
  const [dealMilestones, setDealMilestones] = useState<DealMilestone[]>(() =>
    loadState(KEYS.dealMilestones, [])
  );
  const [disputes, setDisputes] = useState<DisputeTicket[]>(() =>
    loadState(KEYS.disputes, [])
  );
  const [referrals, setReferrals] = useState<ReferralRecord[]>(() =>
    loadState(KEYS.referrals, [])
  );
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    loadState(KEYS.recentlyViewed, [])
  );
  const [ownerSubmitOpen, setOwnerSubmitOpen] = useState(false);
  const [profileHubOpen, setProfileHubOpen] = useState(false);
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [simplePayOpen, setSimplePayOpen] = useState(false);
  const [profileHubInitialSubView, setProfileHubInitialSubView] = useState<
    'main' | 'orders' | 'coupons' | 'credit' | 'disputes' | 'settings' | 'help'
  >('main');
  const [activeBottomTab, setActiveBottomTab] = useState<BottomNavTab>('home');
  const [subAdminNotes, setSubAdminNotes] = useState<Record<string, string>>({});
  const refClaimAttemptedRef = useRef<string | null>(null);

  // Automated online checkout (Paystack / Flutterwave server status)
  const [payGatewayConfig, setPayGatewayConfig] = useState<{
    paystackEnabled: boolean;
    flutterwaveEnabled: boolean;
    paystackWebhookEnabled?: boolean;
    flutterwaveWebhookEnabled?: boolean;
  }>({ paystackEnabled: false, flutterwaveEnabled: false });
  const [checkoutProvider, setCheckoutProvider] = useState<'paystack' | 'flutterwave'>('paystack');
  const [checkoutEmail, setCheckoutEmail] = useState('');
  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutAmount, setCheckoutAmount] = useState('');
  const [checkoutPurpose, setCheckoutPurpose] = useState('Installment / Land / House Payment');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);

  // Payment installment balance inputs (manual notice + admin tracking edits)
  const [payTargetTotal, setPayTargetTotal] = useState('');
  const [payPaidAmount, setPayPaidAmount] = useState('');
  const [paymentDrafts, setPaymentDrafts] = useState<
    Record<string, { targetTotal: string; paidAmount: string }>
  >({});

  // Floating Chat Bubble State
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(1);
  const [chatInput, setChatInput] = useState('');
  const [adminReplyInput, setAdminReplyInput] = useState('');
  const [voiceStatus, setVoiceStatus] = useState('');
  const voiceStreamRef = useRef<MediaStream | null>(null);

  // Smart Tools Drawer State
  const [toolsOpen, setToolsOpen] = useState(false);
  const [activeToolTab, setActiveToolTab] = useState<SmartToolTab>('chat');

  // Dedicated AI Agent Modal State (Global Sourcing, Reply Assistant, Product Writer)
  const [aiAgentOpen, setAiAgentOpen] = useState(false);
  const [aiAgentMode, setAiAgentMode] = useState<AiAgentMode>('sourcing');
  const [aiAgentDraftMsg, setAiAgentDraftMsg] = useState('');
  const [aiAgentReplyTarget, setAiAgentReplyTarget] = useState<'bubble' | 'adminBubble' | null>(null);
  const [aiAgentListingCtx, setAiAgentListingCtx] = useState<{
    title: string;
    price: string;
    category: string;
  } | null>(null);

  // GPS & Toast
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLabel, setGpsLabel] = useState('GPS: Not enabled');
  const [isLiveGps, setIsLiveGps] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const gpsWatchIdRef = useRef<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (gpsWatchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!categoryMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
        setCategoryMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [categoryMenuOpen]);

  // Form states
  const [payType, setPayType] = useState('Pay in Parts (Land / House)');
  const [payPayer, setPayPayer] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payReceiptFile, setPayReceiptFile] = useState<File | null>(null);
  const [payUploading, setPayUploading] = useState(false);
  const [payNoticeHtml, setPayNoticeHtml] = useState<string | null>(null);

  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [authNoticeText, setAuthNoticeText] = useState<string | null>(null);

  const [agentName, setAgentName] = useState('');
  const [agentPhone, setAgentPhone] = useState('');
  const [agentArea, setAgentArea] = useState('');
  const [agentNotes, setAgentNotes] = useState('');
  const [agentPhotoFile, setAgentPhotoFile] = useState<File | null>(null);
  const [agentKycIdType, setAgentKycIdType] = useState('NIN Slip');
  const [agentKycFile, setAgentKycFile] = useState<File | null>(null);
  const [agentNoticeText, setAgentNoticeText] = useState<string | null>(null);

  // Hardened Admin session state (token held strictly in React memory, never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminExpiresAt, setAdminExpiresAt] = useState<number | null>(null);
  const [adminSecurityStatus, setAdminSecurityStatus] = useState<AdminSecurityStatus | null>(null);
  const [changeAdminPassOpen, setChangeAdminPassOpen] = useState(false);
  const [adminMinsLeft, setAdminMinsLeft] = useState<number | null>(null);

  // Admin Create Listing form state
  const [upCat, setUpCat] = useState('Land');
  const [upPrice, setUpPrice] = useState('');
  const [upTitle, setUpTitle] = useState('');
  const [upLoc, setUpLoc] = useState('');
  const [upMapArea, setUpMapArea] = useState('');
  const [upBrand, setUpBrand] = useState('');
  const [upSizes, setUpSizes] = useState('');
  const [upColors, setUpColors] = useState('');
  const [upAssignedAgentUid, setUpAssignedAgentUid] = useState('');
  const [upDesc, setUpDesc] = useState('');
  const [upSocialTarget, setUpSocialTarget] = useState('none');
  const [upPhotos, setUpPhotos] = useState<FileList | null>(null);
  const [upFeatured, setUpFeatured] = useState(false);
  const [upVideoUrl, setUpVideoUrl] = useState('');
  const [upVideoFile, setUpVideoFile] = useState<File | null>(null);
  const [aiDescLoading, setAiDescLoading] = useState(false);

  const [newTokenInput, setNewTokenInput] = useState('');


  const [showIOSInstallModal, setShowIOSInstallModal] = useState(false);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3600);
  }, []);

  const refreshAdminSecurityStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status', {
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined,
      });
      if (!res.ok) return;
      const data = (await res.json()) as AdminSecurityStatus;
      setAdminSecurityStatus(data);
    } catch {
      // Offline or server unavailable
    }
  }, [adminToken]);

  const handleLockAdmin = useCallback(
    async (reason?: string) => {
      const tok = adminToken;
      setIsAdminUnlocked(false);
      setAdminToken(null);
      setAdminExpiresAt(null);
      setAdminMinsLeft(null);
      setChangeAdminPassOpen(false);
      setActiveModal((prev) => (prev === 'adminRoomModal' ? null : prev));
      if (tok) {
        try {
          await fetch('/api/admin/logout', {
            method: 'POST',
            headers: { Authorization: `Bearer ${tok}` },
          });
        } catch {
          // ignore network error during lock
        }
      }
      showToast(reason || 'Admin Room locked.');
    },
    [adminToken, showToast]
  );

  const handleFullSignOut = useCallback(
    async (message?: string) => {
      clearAccessToken();
      setAccessToken(null);
      void handleLockAdmin('Signed out and locked Admin Room.');
      setAgentDashOpen(false);
      setViewingAgentUid(null);
      setAgents([]);
      setAgentChats([]);
      setAgentActivities([]);
      setUsers([]);
      setPayments([]);
      setInquiries([]);
      setFavorites([]);
      setReports([]);
      setInspections([]);
      setTokenWallets([]);
      setTokenLedger([]);
      setRentReminders([]);
      setNotifications([]);
      setListingDocs([]);
      setOffers([]);
      setAgreements([]);
      setCommissionPayouts([]);
      setOwnerSubmissions([]);
      setDealMilestones([]);
      setDisputes([]);
      setReferrals([]);
      try {
        [
          KEYS.agents,
          KEYS.agentChats,
          KEYS.agentActivities,
          KEYS.users,
          KEYS.payments,
          KEYS.inquiries,
          KEYS.favorites,
          KEYS.reports,
          KEYS.inspections,
          KEYS.tokenWallets,
          KEYS.tokenLedger,
          KEYS.rentReminders,
          KEYS.notifications,
          KEYS.listingDocuments,
          KEYS.offers,
          KEYS.agreements,
          KEYS.commissionPayouts,
          KEYS.ownerSubmissions,
          KEYS.dealMilestones,
          KEYS.disputes,
          KEYS.referrals,
        ].forEach((k) => localStorage.removeItem(k));
      } catch {
        // ignore storage errors
      }
      await logout();
      showToast(message || 'Signed out and cleared private session data.');
    },
    [handleLockAdmin, showToast]
  );

  // Auto-lock password-based Admin sessions when the 30-minute token expires
  useEffect(() => {
    if (!adminExpiresAt || !isAdminUnlocked) {
      setAdminMinsLeft(null);
      return;
    }
    const tick = () => {
      const diff = adminExpiresAt - Date.now();
      if (diff <= 0) {
        void handleLockAdmin('Admin session expired for security. Please unlock again.');
        return;
      }
      setAdminMinsLeft(Math.max(1, Math.ceil(diff / 60000)));
    };
    tick();
    const timer = window.setInterval(tick, 15000);
    return () => window.clearInterval(timer);
  }, [adminExpiresAt, isAdminUnlocked, handleLockAdmin]);

  const pwa = usePWAInstall(showToast);
  const isOnline = useOnlineStatus();

  // Sync Light/Dark theme class, persistence, and browser theme-color meta tag
  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(KEYS.theme, theme);
    } catch {
      // Ignore storage quota issues
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#061021' : '#0A3678');
    }
  }, [theme]);

  // Tier 1 & 2 Maps Quota Listener
  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = initAuth(
      (user, token) => {
        setFirebaseUser(user);
        setAccessToken(token);
        setIsCheckingAuth(false);
        if (isAdminEmail(user.email) && user.emailVerified) {
          setIsAdminUnlocked(true);
        }
      },
      () => {
        setFirebaseUser(null);
        setAccessToken(null);
        setIsCheckingAuth(false);
      }
    );
    return unsub;
  }, []);

  // Public Firestore Listeners: listings & tokens
  useEffect(() => {
    const listingsQ = query(
      collection(db, 'listings'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsubListings = onSnapshot(
      listingsQ,
      (snap) => {
        const docs: Listing[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            category: String(data.category || 'Land'),
            title: String(data.title || ''),
            price: String(data.price || ''),
            location: String(data.location || ''),
            description: String(data.description || ''),
            photos: Array.isArray(data.photos) ? (data.photos as string[]) : [],
            lat: typeof data.lat === 'number' ? data.lat : undefined,
            lng: typeof data.lng === 'number' ? data.lng : undefined,
            brand: typeof data.brand === 'string' && data.brand ? data.brand : undefined,
            sizes: Array.isArray(data.sizes) ? (data.sizes as string[]) : undefined,
            colors: Array.isArray(data.colors) ? (data.colors as string[]) : undefined,
            assignedAgentUid:
              typeof data.assignedAgentUid === 'string' && data.assignedAgentUid
                ? data.assignedAgentUid
                : undefined,
            assignedAgentName:
              typeof data.assignedAgentName === 'string' && data.assignedAgentName
                ? data.assignedAgentName
                : undefined,
            postedByRole:
              data.postedByRole === 'Agent'
                ? 'Agent'
                : data.postedByRole === 'Admin'
                ? 'Admin'
                : undefined,
            featured: Boolean(data.featured),
            videoUrl:
              typeof data.videoUrl === 'string' && data.videoUrl ? data.videoUrl : undefined,
            titleVerified: Boolean(data.titleVerified),
            titleDocSummary:
              typeof data.titleDocSummary === 'string' && data.titleDocSummary
                ? data.titleDocSummary
                : undefined,
            sold: Boolean(data.sold),
            renewedAt:
              typeof data.renewedAt === 'string' && data.renewedAt ? data.renewedAt : undefined,
            expiryDays:
              typeof data.expiryDays === 'number' && data.expiryDays > 0
                ? data.expiryDays
                : undefined,
            createdAt: ts || new Date().toLocaleString(),
            createdByUid: typeof data.createdByUid === 'string' ? data.createdByUid : undefined,
          };
        });
        setListings(docs);
        saveState(KEYS.listings, docs);
      },
      (err) => {
        console.warn('Firestore listings listener error:', err);
      }
    );

    const tokensQ = query(
      collection(db, 'tokens'),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const unsubTokens = onSnapshot(
      tokensQ,
      (snap) => {
        if (snap.docs.length > 0) {
          const tlist: TokenLogItem[] = snap.docs.map((d) => {
            const data = d.data();
            const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
            return {
              id: d.id,
              num: String(data.num || ''),
              time: ts || new Date().toLocaleString(),
            };
          });
          setTokenLog(tlist);
          if (tlist[0]?.num) {
            setTokenCardNumber(tlist[0].num);
            saveState(KEYS.token, tlist[0].num);
          }
          saveState(KEYS.tokenLog, tlist);
        }
      },
      (err) => {
        console.warn('Firestore tokens listener error:', err);
      }
    );

    const reviewsQ = query(collection(db, 'reviews'), limit(100));
    const unsubReviews = onSnapshot(
      reviewsQ,
      (snap) => {
        const listWithMs = snap.docs.map((d) => {
          const data = d.data();
          const rawTs = data.createdAt as { toDate?: () => Date; toMillis?: () => number } | undefined;
          const ms = rawTs?.toMillis ? rawTs.toMillis() : rawTs?.toDate ? rawTs.toDate().getTime() : 0;
          const ts = rawTs?.toDate ? rawTs.toDate().toLocaleString() : '';
          const rec: ListingReview = {
            id: d.id,
            listingId: String(data.listingId || ''),
            listingTitle: String(data.listingTitle || ''),
            agentUid: typeof data.agentUid === 'string' && data.agentUid ? data.agentUid : undefined,
            uid: String(data.uid || ''),
            authorName: String(data.authorName || 'Buyer'),
            rating: Math.max(1, Math.min(5, Number(data.rating) || 5)),
            comment: String(data.comment || ''),
            time: ts || new Date().toLocaleString(),
          };
          return { rec, ms };
        });
        listWithMs.sort((a, b) => b.ms - a.ms);
        const list = listWithMs.map((item) => item.rec);
        setReviews(list);
        saveState(KEYS.reviews, list);
      },
      (err) => {
        console.warn('Firestore reviews listener error:', err);
      }
    );

    return () => {
      unsubListings();
      unsubTokens();
      unsubReviews();
    };
  }, []);

  // Persist language choice & check server online checkout gateway availability
  useEffect(() => {
    try {
      localStorage.setItem(KEYS.lang, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    let active = true;
    fetch('/api/payments/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const paystackEnabled = Boolean(data.paystackEnabled);
        const flutterwaveEnabled = Boolean(data.flutterwaveEnabled);
        setPayGatewayConfig({
          paystackEnabled,
          flutterwaveEnabled,
          paystackWebhookEnabled: Boolean(data.paystackWebhookEnabled),
          flutterwaveWebhookEnabled: Boolean(data.flutterwaveWebhookEnabled),
        });
        if (!paystackEnabled && flutterwaveEnabled) {
          setCheckoutProvider('flutterwave');
        }
      })
      .catch(() => {
        // Offline or backend unavailable
      });
    fetch('/api/notifications/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setEmailAlertsConfigured(Boolean(data.emailEnabled));
      })
      .catch(() => {
        // Offline or backend unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  // Direct shareable listing deep link (?listing=<id>)
  useEffect(() => {
    if (deepLinkOpenedRef.current || listings.length === 0) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const targetId = params.get('listing')?.trim();
      if (!targetId) return;
      const found = listings.find((l) => l.id === targetId);
      if (found) {
        deepLinkOpenedRef.current = true;
        setDetailItem(found);
        setSelectedSize(found.sizes?.[0] || '');
        setSelectedColor(found.colors?.[0] || '');
        setInquiryNote('');
        setShowBookingForm(false);
        setActiveModal('detailModal');
      }
    } catch {
      // ignore invalid URL params
    }
  }, [listings]);

  // Verify gateway payment reference when returning from Paystack / Flutterwave checkout
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const paystackRef = params.get('reference') || params.get('trxref');
      const flwRef = params.get('tx_ref');
      const ref = (paystackRef || flwRef || '').trim();
      if (!ref) return;
      const provider = flwRef && !paystackRef ? 'flutterwave' : 'paystack';
      let active = true;
      fetch(
        `/api/payments/verify?provider=${encodeURIComponent(provider)}&reference=${encodeURIComponent(ref)}`
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!active || !data) return;
          if (data.verified) {
            setGatewayReturnBanner(
              `Online payment verified (${provider === 'flutterwave' ? 'Flutterwave' : 'Paystack'}, Ref: ${ref}). Admin records can now confirm and issue your receipt.`
            );
          } else {
            setGatewayReturnBanner(
              `Payment reference ${ref} is still pending confirmation. If you completed checkout, Admin can re-check it in Payments.`
            );
          }
        })
        .catch(() => {
          // Offline or backend unavailable
        });
      return () => {
        active = false;
      };
    } catch {
      return undefined;
    }
  }, []);

  // Scoped Authenticated Firestore Listeners for PII collections
  useEffect(() => {
    if (isCheckingAuth || !firebaseUser || !firebaseUser.emailVerified) return;
    const isVerifiedAdmin = isAdminEmail(firebaseUser.email);
    const uid = firebaseUser.uid;

    const usersQ = isVerifiedAdmin
      ? query(collection(db, 'users'), limit(50))
      : query(collection(db, 'users'), where('uid', '==', uid), limit(20));

    const unsubUsers = onSnapshot(
      usersQ,
      (snap) => {
        const list: UserRegistration[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            uid: String(data.uid || ''),
            provider: String(data.provider || 'Google'),
            name: String(data.name || ''),
            phone: String(data.phone || ''),
            email: String(data.email || ''),
            status: (data.status as 'Pending' | 'Accepted' | 'Rejected') || 'Pending',
            time: ts || new Date().toLocaleString(),
          };
        });
        setUsers(list);
        saveState(KEYS.users, list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const payQ = isVerifiedAdmin
      ? query(collection(db, 'payments'), limit(50))
      : query(collection(db, 'payments'), where('uid', '==', uid), limit(20));

    const unsubPay = onSnapshot(
      payQ,
      (snap) => {
        const list: PaymentNotice[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            uid: String(data.uid || ''),
            type: String(data.type || ''),
            payer: String(data.payer || ''),
            amount: String(data.amount || ''),
            receipt: String(data.receipt || 'None'),
            receiptUrl:
              typeof data.receiptUrl === 'string' && data.receiptUrl
                ? data.receiptUrl
                : undefined,
            receiptData:
              typeof data.receiptData === 'string' && data.receiptData
                ? data.receiptData
                : undefined,
            receiptMime:
              typeof data.receiptMime === 'string' && data.receiptMime
                ? data.receiptMime
                : undefined,
            status:
              data.status === 'Verified' || data.status === 'Rejected'
                ? data.status
                : 'Pending',
            targetTotal:
              typeof data.targetTotal === 'number' && Number.isFinite(data.targetTotal)
                ? data.targetTotal
                : undefined,
            paidAmount:
              typeof data.paidAmount === 'number' && Number.isFinite(data.paidAmount)
                ? data.paidAmount
                : undefined,
            gateway:
              data.gateway === 'Paystack' || data.gateway === 'Flutterwave'
                ? data.gateway
                : 'Manual',
            reference:
              typeof data.reference === 'string' && data.reference ? data.reference : undefined,
            time: ts || new Date().toLocaleString(),
          };
        });
        setPayments(list);
        saveState(KEYS.payments, list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
    );

    const agentQ = isVerifiedAdmin
      ? query(collection(db, 'agents'), limit(50))
      : query(collection(db, 'agents'), where('uid', '==', uid), limit(20));

    const unsubAgents = onSnapshot(
      agentQ,
      (snap) => {
        const list: AgentApplication[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            uid: String(data.uid || ''),
            name: String(data.name || ''),
            phone: String(data.phone || ''),
            area: String(data.area || ''),
            notes: String(data.notes || ''),
            photoUrl:
              typeof data.photoUrl === 'string' && data.photoUrl ? data.photoUrl : undefined,
            kycIdType:
              typeof data.kycIdType === 'string' && data.kycIdType ? data.kycIdType : undefined,
            kycDocName:
              typeof data.kycDocName === 'string' && data.kycDocName ? data.kycDocName : undefined,
            kycDocUrl:
              typeof data.kycDocUrl === 'string' && data.kycDocUrl ? data.kycDocUrl : undefined,
            kycDocData:
              typeof data.kycDocData === 'string' && data.kycDocData ? data.kycDocData : undefined,
            kycStatus:
              data.kycStatus === 'Verified' ||
              data.kycStatus === 'Rejected' ||
              data.kycStatus === 'Pending'
                ? data.kycStatus
                : 'Not Submitted',
            verifiedBadge: Boolean(data.verifiedBadge),
            status: (data.status as 'Pending' | 'Accepted' | 'Rejected') || 'Pending',
            time: ts || new Date().toLocaleString(),
          };
        });
        setAgents(list);
        saveState(KEYS.agents, list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'agents')
    );

    const chatQ = isVerifiedAdmin
      ? query(collection(db, 'chatMessages'), orderBy('createdAt', 'asc'), limit(60))
      : query(
          collection(db, 'chatMessages'),
          where('sessionUid', '==', uid),
          limit(50)
        );

    const unsubChat = onSnapshot(
      chatQ,
      (snap) => {
        const list: ChatMessage[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate
            ? data.createdAt.toDate().toLocaleTimeString()
            : '';
          return {
            id: d.id,
            sessionUid: String(data.sessionUid || ''),
            authorUid: String(data.authorUid || ''),
            sender: String(data.sender || 'User'),
            text: String(data.text || ''),
            time: ts || '',
          };
        });
        setChatMsgs(list);
        saveState(KEYS.chat, list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chatMessages')
    );

    const favQ = query(collection(db, 'favorites'), where('uid', '==', uid), limit(50));
    const unsubFavs = onSnapshot(
      favQ,
      (snap) => {
        const list: FavoriteRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            uid: String(data.uid || ''),
            listingId: String(data.listingId || ''),
            title: String(data.title || ''),
            price: String(data.price || ''),
            category: String(data.category || ''),
            location: String(data.location || ''),
            time: ts || new Date().toLocaleString(),
          };
        });
        setFavorites(list);
        saveState(KEYS.favorites, list);
      },
      (err) => console.warn('Firestore favorites listener error:', err)
    );

    const mapInquiry = (d: { id: string; data: () => Record<string, unknown> }): InquiryRecord => {
      const data = d.data();
      const rawTs = data.createdAt as { toDate?: () => Date } | undefined;
      const ts = rawTs?.toDate ? rawTs.toDate().toLocaleString() : '';
      return {
        id: d.id,
        uid: String(data.uid || ''),
        listingId: String(data.listingId || ''),
        listingTitle: String(data.listingTitle || ''),
        listingPrice: String(data.listingPrice || ''),
        selectedVariant:
          typeof data.selectedVariant === 'string' && data.selectedVariant
            ? data.selectedVariant
            : undefined,
        channel: (data.channel as 'WhatsApp' | 'Admin Chat' | 'Form') || 'Form',
        note: String(data.note || ''),
        assignedAgentUid:
          typeof data.assignedAgentUid === 'string' && data.assignedAgentUid
            ? data.assignedAgentUid
            : undefined,
        status: (data.status as 'Open' | 'Responded' | 'Closed') || 'Open',
        time: ts || new Date().toLocaleString(),
      };
    };

    let ownInquiries: InquiryRecord[] = [];
    let agentInquiries: InquiryRecord[] = [];
    const syncInquiries = () => {
      const merged = new Map<string, InquiryRecord>();
      for (const item of [...ownInquiries, ...agentInquiries]) {
        merged.set(item.id, item);
      }
      const next = Array.from(merged.values());
      setInquiries(next);
      saveState(KEYS.inquiries, next);
    };

    const inqQ = isVerifiedAdmin
      ? query(collection(db, 'inquiries'), limit(60))
      : query(collection(db, 'inquiries'), where('uid', '==', uid), limit(40));

    const unsubInq = onSnapshot(
      inqQ,
      (snap) => {
        ownInquiries = snap.docs.map(mapInquiry);
        syncInquiries();
      },
      (err) => console.warn('Firestore inquiries listener error:', err)
    );

    const unsubAgentInq = isVerifiedAdmin
      ? () => {}
      : onSnapshot(
          query(collection(db, 'inquiries'), where('assignedAgentUid', '==', uid), limit(40)),
          (snap) => {
            agentInquiries = snap.docs.map(mapInquiry);
            syncInquiries();
          },
          () => {
            // Non-agent users may have zero assigned inquiries
          }
        );

    const chatTimestamps = new Map<string, number>();
    const mapAgentChat = (d: { id: string; data: () => Record<string, unknown> }): AgentChatMessage => {
      const data = d.data();
      const rawTs = data.createdAt as { toDate?: () => Date; toMillis?: () => number } | undefined;
      const ms = rawTs?.toMillis ? rawTs.toMillis() : rawTs?.toDate ? rawTs.toDate().getTime() : 0;
      chatTimestamps.set(d.id, ms);
      const ts = rawTs?.toDate ? rawTs.toDate().toLocaleString() : '';
      return {
        id: d.id,
        agentUid: String(data.agentUid || ''),
        clientUid: String(data.clientUid || ''),
        listingId: String(data.listingId || ''),
        listingTitle: String(data.listingTitle || ''),
        senderRole:
          data.senderRole === 'Agent' || data.senderRole === 'Admin' ? data.senderRole : 'Client',
        senderName: String(data.senderName || 'User'),
        text: String(data.text || ''),
        time: ts || new Date().toLocaleString(),
      };
    };

    let ownAgentChats: AgentChatMessage[] = [];
    let clientAgentChats: AgentChatMessage[] = [];
    const syncAgentChats = () => {
      const merged = new Map<string, AgentChatMessage>();
      for (const item of [...ownAgentChats, ...clientAgentChats]) {
        merged.set(item.id, item);
      }
      const next = Array.from(merged.values()).sort(
        (a, b) => (chatTimestamps.get(a.id) ?? 0) - (chatTimestamps.get(b.id) ?? 0)
      );
      setAgentChats(next);
      saveState(KEYS.agentChats, next);
    };

    const unsubAgentChatsMain = onSnapshot(
      isVerifiedAdmin
        ? query(collection(db, 'agentChats'), limit(100))
        : query(collection(db, 'agentChats'), where('agentUid', '==', uid), limit(60)),
      (snap) => {
        ownAgentChats = snap.docs.map(mapAgentChat);
        syncAgentChats();
      },
      () => {
        // Non-agent users may have zero agent chats
      }
    );

    const unsubAgentChatsClient = isVerifiedAdmin
      ? () => {}
      : onSnapshot(
          query(collection(db, 'agentChats'), where('clientUid', '==', uid), limit(60)),
          (snap) => {
            clientAgentChats = snap.docs.map(mapAgentChat);
            syncAgentChats();
          },
          () => {
            // Users may have zero client-agent chats
          }
        );

    const unsubAgentActivities = onSnapshot(
      isVerifiedAdmin
        ? query(collection(db, 'agentActivities'), limit(100))
        : query(collection(db, 'agentActivities'), where('agentUid', '==', uid), limit(60)),
      (snap) => {
        const listWithMs = snap.docs.map((d) => {
          const data = d.data();
          const rawTs = data.createdAt as { toDate?: () => Date; toMillis?: () => number } | undefined;
          const ms = rawTs?.toMillis ? rawTs.toMillis() : rawTs?.toDate ? rawTs.toDate().getTime() : 0;
          const ts = rawTs?.toDate ? rawTs.toDate().toLocaleString() : '';
          const rec: AgentActivityRecord = {
            id: d.id,
            agentUid: String(data.agentUid || ''),
            agentName: String(data.agentName || 'Agent'),
            action: String(data.action || 'Activity'),
            summary: String(data.summary || ''),
            listingId: typeof data.listingId === 'string' && data.listingId ? data.listingId : undefined,
            time: ts || new Date().toLocaleString(),
          };
          return { rec, ms };
        });
        listWithMs.sort((a, b) => b.ms - a.ms);
        const list = listWithMs.map((item) => item.rec);
        setAgentActivities(list);
        saveState(KEYS.agentActivities, list);
      },
      () => {
        // Non-agent users may have zero agent activity records
      }
    );

    const reportsQ = isVerifiedAdmin
      ? query(collection(db, 'reports'), limit(80))
      : query(collection(db, 'reports'), where('uid', '==', uid), limit(30));

    const unsubReports = onSnapshot(
      reportsQ,
      (snap) => {
        const listWithMs = snap.docs.map((d) => {
          const data = d.data();
          const rawTs = data.createdAt as { toDate?: () => Date; toMillis?: () => number } | undefined;
          const ms = rawTs?.toMillis ? rawTs.toMillis() : rawTs?.toDate ? rawTs.toDate().getTime() : 0;
          const ts = rawTs?.toDate ? rawTs.toDate().toLocaleString() : '';
          const rec: ListingReport = {
            id: d.id,
            listingId: String(data.listingId || ''),
            listingTitle: String(data.listingTitle || ''),
            uid: String(data.uid || ''),
            reporterName: String(data.reporterName || 'Buyer'),
            reason: String(data.reason || 'Suspicious listing'),
            details: String(data.details || ''),
            status:
              data.status === 'Dismissed' || data.status === 'Resolved'
                ? data.status
                : 'Open',
            time: ts || new Date().toLocaleString(),
          };
          return { rec, ms };
        });
        listWithMs.sort((a, b) => b.ms - a.ms);
        const list = listWithMs.map((item) => item.rec);
        setReports(list);
        saveState(KEYS.reports, list);
      },
      () => {
        // Reports may be empty or restricted
      }
    );

    const mapInspection = (d: {
      id: string;
      data: () => Record<string, unknown>;
    }): InspectionBooking => {
      const data = d.data();
      const rawTs = data.createdAt as { toDate?: () => Date; toMillis?: () => number } | undefined;
      const ts = rawTs?.toDate ? rawTs.toDate().toLocaleString() : '';
      return {
        id: d.id,
        uid: String(data.uid || ''),
        listingId: String(data.listingId || ''),
        listingTitle: String(data.listingTitle || ''),
        listingLocation: String(data.listingLocation || ''),
        agentUid: typeof data.agentUid === 'string' && data.agentUid ? data.agentUid : undefined,
        agentName: typeof data.agentName === 'string' && data.agentName ? data.agentName : undefined,
        buyerName: String(data.buyerName || 'Buyer'),
        buyerPhone: String(data.buyerPhone || ''),
        preferredDate: String(data.preferredDate || ''),
        preferredTime: String(data.preferredTime || ''),
        note: String(data.note || ''),
        status:
          data.status === 'Confirmed' ||
          data.status === 'Completed' ||
          data.status === 'Cancelled'
            ? data.status
            : 'Pending',
        time: ts || new Date().toLocaleString(),
      };
    };

    const inspectionMap = new Map<string, InspectionBooking>();
    const flushInspections = () => {
      const merged = Array.from(inspectionMap.values()).sort((a, b) =>
        b.preferredDate.localeCompare(a.preferredDate)
      );
      setInspections(merged);
      saveState(KEYS.inspections, merged);
    };

    const inspQ = isVerifiedAdmin
      ? query(collection(db, 'inspections'), limit(80))
      : query(collection(db, 'inspections'), where('uid', '==', uid), limit(40));

    const unsubInspections = onSnapshot(
      inspQ,
      (snap) => {
        if (isVerifiedAdmin) {
          inspectionMap.clear();
          snap.docs.forEach((d) => inspectionMap.set(d.id, mapInspection(d)));
        } else {
          snap.docs.forEach((d) => inspectionMap.set(d.id, mapInspection(d)));
        }
        flushInspections();
      },
      () => {
        // Inspections may be empty
      }
    );

    const unsubAgentInspections = isVerifiedAdmin
      ? () => {}
      : onSnapshot(
          query(collection(db, 'inspections'), where('agentUid', '==', uid), limit(40)),
          (snap) => {
            snap.docs.forEach((d) => inspectionMap.set(d.id, mapInspection(d)));
            flushInspections();
          },
          () => {
            // Non-agent users simply have no assigned inspection bookings
          }
        );

    const walletsQ = isVerifiedAdmin
      ? query(collection(db, 'tokenWallets'), limit(60))
      : query(collection(db, 'tokenWallets'), where('uid', '==', uid), limit(10));
    const unsubWallets = onSnapshot(
      walletsQ,
      (snap) => {
        const list: TokenWallet[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.updatedAt?.toDate ? data.updatedAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            uid: String(data.uid || d.id),
            userName: String(data.userName || 'Member'),
            userEmail: String(data.userEmail || ''),
            balance: Number(data.balance || 0),
            totalIssued: Number(data.totalIssued || 0),
            totalSpent: Number(data.totalSpent || 0),
            time: ts || '',
          };
        });
        setTokenWallets(list);
        saveState(KEYS.tokenWallets, list);
      },
      () => {}
    );

    const ledgerQ = isVerifiedAdmin
      ? query(collection(db, 'tokenLedger'), limit(80))
      : query(collection(db, 'tokenLedger'), where('uid', '==', uid), limit(40));
    const unsubLedger = onSnapshot(
      ledgerQ,
      (snap) => {
        const list: TokenLedgerEntry[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            uid: String(data.uid || ''),
            userName: String(data.userName || 'Member'),
            userEmail: String(data.userEmail || ''),
            type:
              data.type === 'Bonus' || data.type === 'Debit' ? data.type : 'Issue',
            amount: Number(data.amount || 0),
            unitPriceNgn: Number(data.unitPriceNgn || 1000),
            note: String(data.note || ''),
            issuedByUid: String(data.issuedByUid || ''),
            time: ts || '',
          };
        });
        setTokenLedger(list);
        saveState(KEYS.tokenLedger, list);
      },
      () => {}
    );

    const remQ = isVerifiedAdmin
      ? query(collection(db, 'rentReminders'), limit(80))
      : query(collection(db, 'rentReminders'), where('uid', '==', uid), limit(30));
    const unsubReminders = onSnapshot(
      remQ,
      (snap) => {
        const list: RentReminder[] = snap.docs
          .map((d) => {
            const data = d.data();
            const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
            return {
              id: d.id,
              uid: String(data.uid || ''),
              tenantName: String(data.tenantName || ''),
              tenantPhone: String(data.tenantPhone || ''),
              tenantEmail:
                typeof data.tenantEmail === 'string' && data.tenantEmail
                  ? data.tenantEmail
                  : undefined,
              propertyTitle: String(data.propertyTitle || ''),
              amountNgn: Number(data.amountNgn || 0),
              cycle: (data.cycle === 'Monthly' ? 'Monthly' : 'Annual') as 'Monthly' | 'Annual',
              nextDueDate: String(data.nextDueDate || ''),
              paid: Boolean(data.paid),
              lastRemindedAt:
                typeof data.lastRemindedAt === 'string' && data.lastRemindedAt
                  ? data.lastRemindedAt
                  : undefined,
              note: String(data.note || ''),
              time: ts || '',
            };
          })
          .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
        setRentReminders(list);
        saveState(KEYS.rentReminders, list);
      },
      () => {}
    );

    const notifMap = new Map<string, AppNotification>();
    const flushNotifs = () => {
      const merged = Array.from(notifMap.values());
      setNotifications(merged);
      saveState(KEYS.notifications, merged);
    };
    const mapNotif = (d: { id: string; data: () => Record<string, unknown> }): AppNotification => {
      const data = d.data();
      const rawTs = data.createdAt as { toDate?: () => Date } | undefined;
      const ts = rawTs?.toDate ? rawTs.toDate().toLocaleString() : '';
      const cat = String(data.category || 'alert');
      return {
        id: d.id,
        targetUid: String(data.targetUid || ''),
        targetEmail: typeof data.targetEmail === 'string' ? data.targetEmail : undefined,
        targetRole:
          data.targetRole === 'Admin' || data.targetRole === 'Agent'
            ? data.targetRole
            : 'User',
        category: (
          ['alert', 'payment', 'agent', 'chat', 'rent', 'inspection', 'token'].includes(cat)
            ? cat
            : 'alert'
        ) as AppNotification['category'],
        title: String(data.title || ''),
        body: String(data.body || ''),
        read: Boolean(data.read),
        time: ts || new Date().toLocaleString(),
      };
    };

    const unsubNotifsUser = onSnapshot(
      query(collection(db, 'notifications'), where('targetUid', '==', uid), limit(50)),
      (snap) => {
        snap.docs.forEach((d) => notifMap.set(d.id, mapNotif(d)));
        flushNotifs();
      },
      () => {}
    );
    const unsubNotifsAdmin = isVerifiedAdmin
      ? onSnapshot(
          query(collection(db, 'notifications'), where('targetRole', '==', 'Admin'), limit(50)),
          (snap) => {
            snap.docs.forEach((d) => notifMap.set(d.id, mapNotif(d)));
            flushNotifs();
          },
          () => {}
        )
      : () => {};

    const docsQ = isVerifiedAdmin
      ? query(collection(db, 'listingDocuments'), limit(120))
      : query(collection(db, 'listingDocuments'), where('uploadedByUid', '==', uid), limit(60));
    const unsubDocs = onSnapshot(
      docsQ,
      (snap) => {
        const list: ListingDocument[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            listingId: String(data.listingId || ''),
            listingTitle: String(data.listingTitle || ''),
            docType: (String(data.docType || 'Other Legal Document') as TitleDocType),
            refNumber: String(data.refNumber || ''),
            issuingAuthority: String(data.issuingAuthority || ''),
            fileName: String(data.fileName || ''),
            fileUrl: typeof data.fileUrl === 'string' ? data.fileUrl : undefined,
            fileData: typeof data.fileData === 'string' ? data.fileData : undefined,
            fileMime: typeof data.fileMime === 'string' ? data.fileMime : undefined,
            uploadedByUid: String(data.uploadedByUid || ''),
            uploadedByRole: data.uploadedByRole === 'Agent' ? 'Agent' : 'Admin',
            status:
              data.status === 'Verified' || data.status === 'Rejected' ? data.status : 'Pending',
            reviewNote: String(data.reviewNote || ''),
            time: ts || new Date().toLocaleString(),
          };
        });
        setListingDocs(list);
        saveState(KEYS.listingDocuments, list);
      },
      () => {}
    );

    const offersQ = isVerifiedAdmin
      ? query(collection(db, 'offers'), limit(120))
      : query(collection(db, 'offers'), where('buyerUid', '==', uid), limit(60));
    const unsubOffers = onSnapshot(
      offersQ,
      (snap) => {
        const list: PriceOffer[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            listingId: String(data.listingId || ''),
            listingTitle: String(data.listingTitle || ''),
            listingPrice: String(data.listingPrice || ''),
            listingLocation: String(data.listingLocation || ''),
            agentUid: typeof data.agentUid === 'string' ? data.agentUid : undefined,
            agentName: typeof data.agentName === 'string' ? data.agentName : undefined,
            buyerUid: String(data.buyerUid || ''),
            buyerName: String(data.buyerName || ''),
            buyerPhone: String(data.buyerPhone || ''),
            offerAmountNgn: Number(data.offerAmountNgn || 0),
            counterAmountNgn:
              typeof data.counterAmountNgn === 'number' ? data.counterAmountNgn : undefined,
            paymentPlan:
              data.paymentPlan === 'Installment' || data.paymentPlan === 'Rent'
                ? data.paymentPlan
                : 'Outright',
            note: String(data.note || ''),
            responseNote: typeof data.responseNote === 'string' ? data.responseNote : undefined,
            status:
              data.status === 'Countered' ||
              data.status === 'Accepted' ||
              data.status === 'Rejected' ||
              data.status === 'Withdrawn'
                ? data.status
                : 'Pending',
            time: ts || new Date().toLocaleString(),
          };
        });
        setOffers((prev) => {
          const merged = new Map<string, PriceOffer>();
          for (const item of isVerifiedAdmin ? list : [...prev.filter((o) => o.agentUid === uid && o.buyerUid !== uid), ...list]) {
            merged.set(item.id, item);
          }
          const next = Array.from(merged.values());
          saveState(KEYS.offers, next);
          return next;
        });
      },
      () => {}
    );

    const unsubAgentOffers = !isVerifiedAdmin
      ? onSnapshot(
          query(collection(db, 'offers'), where('agentUid', '==', uid), limit(60)),
          (snap) => {
            const list: PriceOffer[] = snap.docs.map((d) => {
              const data = d.data();
              const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
              return {
                id: d.id,
                listingId: String(data.listingId || ''),
                listingTitle: String(data.listingTitle || ''),
                listingPrice: String(data.listingPrice || ''),
                listingLocation: String(data.listingLocation || ''),
                agentUid: typeof data.agentUid === 'string' ? data.agentUid : undefined,
                agentName: typeof data.agentName === 'string' ? data.agentName : undefined,
                buyerUid: String(data.buyerUid || ''),
                buyerName: String(data.buyerName || ''),
                buyerPhone: String(data.buyerPhone || ''),
                offerAmountNgn: Number(data.offerAmountNgn || 0),
                counterAmountNgn:
                  typeof data.counterAmountNgn === 'number' ? data.counterAmountNgn : undefined,
                paymentPlan:
                  data.paymentPlan === 'Installment' || data.paymentPlan === 'Rent'
                    ? data.paymentPlan
                    : 'Outright',
                note: String(data.note || ''),
                responseNote: typeof data.responseNote === 'string' ? data.responseNote : undefined,
                status:
                  data.status === 'Countered' ||
                  data.status === 'Accepted' ||
                  data.status === 'Rejected' ||
                  data.status === 'Withdrawn'
                    ? data.status
                    : 'Pending',
                time: ts || new Date().toLocaleString(),
              };
            });
            setOffers((prev) => {
              const merged = new Map<string, PriceOffer>();
              for (const item of [...prev.filter((o) => o.buyerUid === uid), ...list]) {
                merged.set(item.id, item);
              }
              const next = Array.from(merged.values());
              saveState(KEYS.offers, next);
              return next;
            });
          },
          () => {}
        )
      : () => {};

    const agreementsQ = isVerifiedAdmin
      ? query(collection(db, 'agreements'), limit(100))
      : query(collection(db, 'agreements'), where('createdByUid', '==', uid), limit(50));
    const unsubAgreements = onSnapshot(
      agreementsQ,
      (snap) => {
        const list: AgreementRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            templateType: data.templateType as AgreementRecord['templateType'],
            refCode: String(data.refCode || ''),
            listingId: typeof data.listingId === 'string' ? data.listingId : undefined,
            propertyTitle: String(data.propertyTitle || ''),
            propertyLocation: String(data.propertyLocation || ''),
            sellerName: String(data.sellerName || ''),
            sellerPhone: String(data.sellerPhone || ''),
            buyerName: String(data.buyerName || ''),
            buyerPhone: String(data.buyerPhone || ''),
            grossAmountNgn: Number(data.grossAmountNgn || 0),
            commissionRatePct: Number(data.commissionRatePct || 1),
            commissionAmountNgn: Number(data.commissionAmountNgn || 0),
            paidAmountNgn: Number(data.paidAmountNgn || 0),
            cautionFeeNgn: Number(data.cautionFeeNgn || 0),
            startDate: String(data.startDate || ''),
            endDate: typeof data.endDate === 'string' ? data.endDate : undefined,
            rentCycle:
              data.rentCycle === 'Monthly' || data.rentCycle === 'Annual'
                ? data.rentCycle
                : undefined,
            titleRef: typeof data.titleRef === 'string' ? data.titleRef : undefined,
            terms: String(data.terms || ''),
            createdByUid: String(data.createdByUid || ''),
            createdByRole: data.createdByRole === 'Agent' ? 'Agent' : 'Admin',
            time: ts || new Date().toLocaleString(),
          };
        });
        setAgreements(list);
        saveState(KEYS.agreements, list);
      },
      () => {}
    );

    const payoutsQ = isVerifiedAdmin
      ? query(collection(db, 'commissionPayouts'), limit(120))
      : query(collection(db, 'commissionPayouts'), where('agentUid', '==', uid), limit(60));
    const unsubPayouts = onSnapshot(
      payoutsQ,
      (snap) => {
        const list: CommissionPayout[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            agentUid: String(data.agentUid || ''),
            agentName: String(data.agentName || ''),
            amountNgn: Number(data.amountNgn || 0),
            method: String(data.method || ''),
            accountInfo: String(data.accountInfo || ''),
            reference: String(data.reference || ''),
            note: String(data.note || ''),
            status: data.status === 'Paid' ? 'Paid' : 'Pending',
            recordedByUid: String(data.recordedByUid || ''),
            time: ts || new Date().toLocaleString(),
          };
        });
        setCommissionPayouts(list);
        saveState(KEYS.commissionPayouts, list);
      },
      () => {}
    );

    const ownerSubQ = isVerifiedAdmin
      ? query(collection(db, 'ownerSubmissions'), limit(120))
      : query(collection(db, 'ownerSubmissions'), where('ownerUid', '==', uid), limit(60));
    const unsubOwnerSubs = onSnapshot(
      ownerSubQ,
      (snap) => {
        const list: OwnerSubmission[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            ownerUid: String(data.ownerUid || ''),
            ownerName: String(data.ownerName || ''),
            ownerPhone: String(data.ownerPhone || ''),
            category: String(data.category || ''),
            title: String(data.title || ''),
            price: String(data.price || ''),
            location: String(data.location || ''),
            description: String(data.description || ''),
            titleNote: String(data.titleNote || ''),
            photos: Array.isArray(data.photos) ? data.photos.map(String) : [],
            status:
              data.status === 'Approved'
                ? 'Approved'
                : data.status === 'Rejected'
                ? 'Rejected'
                : 'Pending',
            adminNote: String(data.adminNote || ''),
            time: ts || new Date().toLocaleString(),
          };
        });
        setOwnerSubmissions(list);
        saveState(KEYS.ownerSubmissions, list);
      },
      () => {}
    );

    const dealsQ = isVerifiedAdmin
      ? query(collection(db, 'dealMilestones'), limit(120))
      : query(collection(db, 'dealMilestones'), where('buyerUid', '==', uid), limit(60));
    const unsubDeals = onSnapshot(
      dealsQ,
      (snap) => {
        const list: DealMilestone[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          const stageVal: DealMilestoneStage =
            data.stage === 'Deposit Paid' ||
            data.stage === 'Title Verified' ||
            data.stage === 'Keys/Deed Handed Over' ||
            data.stage === 'Completed'
              ? data.stage
              : 'Offer Accepted';
          return {
            id: d.id,
            listingId: typeof data.listingId === 'string' ? data.listingId : undefined,
            listingTitle: String(data.listingTitle || ''),
            buyerUid: String(data.buyerUid || ''),
            buyerName: String(data.buyerName || ''),
            buyerPhone: String(data.buyerPhone || ''),
            agentUid: typeof data.agentUid === 'string' ? data.agentUid : undefined,
            agentName: typeof data.agentName === 'string' ? data.agentName : undefined,
            agreedAmountNgn: Number(data.agreedAmountNgn || 0),
            stage: stageVal,
            note: String(data.note || ''),
            time: ts || new Date().toLocaleString(),
          };
        });
        setDealMilestones(list);
        saveState(KEYS.dealMilestones, list);
      },
      () => {}
    );

    const disputesQ = isVerifiedAdmin
      ? query(collection(db, 'disputes'), limit(120))
      : query(collection(db, 'disputes'), where('openedByUid', '==', uid), limit(60));
    const unsubDisputes = onSnapshot(
      disputesQ,
      (snap) => {
        const list: DisputeTicket[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            dealId: typeof data.dealId === 'string' ? data.dealId : undefined,
            listingTitle: String(data.listingTitle || ''),
            openedByUid: String(data.openedByUid || ''),
            openedByName: String(data.openedByName || ''),
            openedByPhone: String(data.openedByPhone || ''),
            reason: String(data.reason || ''),
            details: String(data.details || ''),
            status:
              data.status === 'Resolved'
                ? 'Resolved'
                : data.status === 'Under Review'
                ? 'Under Review'
                : 'Open',
            resolutionNote: String(data.resolutionNote || ''),
            time: ts || new Date().toLocaleString(),
          };
        });
        setDisputes(list);
        saveState(KEYS.disputes, list);
      },
      () => {}
    );

    const referralsQ = isVerifiedAdmin
      ? query(collection(db, 'referrals'), limit(150))
      : query(collection(db, 'referrals'), where('referrerUid', '==', uid), limit(80));
    const unsubReferrals = onSnapshot(
      referralsQ,
      (snap) => {
        const list: ReferralRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : '';
          return {
            id: d.id,
            referralCode: String(data.referralCode || ''),
            referrerUid: String(data.referrerUid || ''),
            referrerName: String(data.referrerName || ''),
            referredUid: String(data.referredUid || ''),
            referredName: String(data.referredName || ''),
            status: data.status === 'Deal Closed' ? 'Deal Closed' : 'Joined',
            rewardTokens: Number(data.rewardTokens || 0),
            rewarded: Boolean(data.rewarded),
            time: ts || new Date().toLocaleString(),
          };
        });
        setReferrals(list);
        saveState(KEYS.referrals, list);
      },
      () => {}
    );

    return () => {
      unsubUsers();
      unsubPay();
      unsubAgents();
      unsubChat();
      unsubFavs();
      unsubInq();
      unsubAgentInq();
      unsubAgentChatsMain();
      unsubAgentChatsClient();
      unsubAgentActivities();
      unsubReports();
      unsubInspections();
      unsubAgentInspections();
      unsubWallets();
      unsubLedger();
      unsubReminders();
      unsubNotifsUser();
      unsubNotifsAdmin();
      unsubDocs();
      unsubOffers();
      unsubAgentOffers();
      unsubAgreements();
      unsubPayouts();
      unsubOwnerSubs();
      unsubDeals();
      unsubDisputes();
      unsubReferrals();
    };
  }, [isCheckingAuth, firebaseUser]);

  // Capture ?ref=YSX-... invite links on mount and persist pending referral code
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refCode = params.get('ref')?.trim().toUpperCase();
      if (refCode && refCode.startsWith('YSX-')) {
        localStorage.setItem(KEYS.pendingRef, refCode);
      }
    } catch {
      // ignore URL/storage errors
    }
  }, []);

  // Automatically log a referral record when a newly signed-in verified user has a pending ?ref= code
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    if (refClaimAttemptedRef.current === firebaseUser.uid) return;
    let pendingCode = '';
    try {
      pendingCode = (localStorage.getItem(KEYS.pendingRef) || '').trim().toUpperCase();
    } catch {
      return;
    }
    if (!pendingCode || !pendingCode.startsWith('YSX-')) return;
    const ownCode = `YSX-${firebaseUser.uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}`;
    if (pendingCode === ownCode) {
      try {
        localStorage.removeItem(KEYS.pendingRef);
      } catch {
        // ignore
      }
      return;
    }
    refClaimAttemptedRef.current = firebaseUser.uid;
    const codePrefix = pendingCode.replace(/^YSX-/, '');
    const matchedUser = users.find((u) =>
      (u.uid || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() === codePrefix
    );
    const referrerUid = matchedUser?.uid || `ref_${codePrefix}`;
    const referrerName = matchedUser?.name || `Inviter (${pendingCode})`;
    void (async () => {
      try {
        await addDoc(collection(db, 'referrals'), {
          referralCode: pendingCode,
          referrerUid,
          referrerName: referrerName.slice(0, 120),
          referredUid: firebaseUser.uid,
          referredName: (firebaseUser.displayName || firebaseUser.email || 'New User').slice(0, 120),
          status: 'Joined',
          rewardTokens: 0,
          rewarded: false,
          createdAt: serverTimestamp(),
        });
        localStorage.removeItem(KEYS.pendingRef);
        showToast(`Referral code ${pendingCode} linked! Admin can award bonus tokens.`);
      } catch {
        // silently ignore if duplicate/offline
      }
    })();
  }, [firebaseUser, users]);

  async function handleGoogleAuthFlow() {
    const res = await googleSignIn();
    setFirebaseUser(res.user);
    setAccessToken(res.accessToken);
    if (isAdminEmail(res.user.email) && res.user.emailVerified) {
      setIsAdminUnlocked(true);
    }

    const newUser: UserRegistration = {
      id: res.user.uid,
      uid: res.user.uid,
      provider: 'Google',
      name: res.user.displayName || 'Google User',
      phone: 'Verified via Google',
      email: res.user.email || '',
      status: 'Pending',
      time: new Date().toLocaleString(),
    };

    try {
      await setDoc(
        doc(db, 'users', res.user.uid),
        {
          uid: res.user.uid,
          provider: 'Google',
          name: newUser.name,
          phone: newUser.phone,
          email: newUser.email,
          status: 'Pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      // If user doc already exists with Accepted status, avoid failing on status rule
    }

    setUsers((prev) => {
      const filtered = prev.filter((u) => u.email !== newUser.email);
      const next = [newUser, ...filtered];
      saveState(KEYS.users, next);
      return next;
    });
    setAuthNoticeText(
      `Connected Google account ${res.user.email} and synced with Admin Room.`
    );
    showToast(`Signed in as ${res.user.email}`);
    return res.user;
  }

  function requestGpsLocation() {
    if (!navigator.geolocation) {
      showToast('GPS not supported on this device.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const coords = { lat: p.coords.latitude, lng: p.coords.longitude };
        setUserCoords(coords);
        setGpsAccuracy(typeof p.coords.accuracy === 'number' ? Math.round(p.coords.accuracy) : null);
        setGpsLabel(`GPS: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`);
        showToast('GPS coordinates updated.');
      },
      () => {
        setGpsLabel('GPS: Denied');
        showToast('Location permission denied.');
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }

  function stopLiveGps() {
    if (gpsWatchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
    }
    setIsLiveGps(false);
    setGpsLabel((prev) => (prev.startsWith('GPS: ') && userCoords ? prev : 'GPS: Not enabled'));
    showToast('Live GPS disconnected.');
  }

  function toggleLiveGps() {
    if (isLiveGps) {
      stopLiveGps();
      return;
    }
    if (!navigator.geolocation) {
      showToast('Live GPS is not supported on this device.');
      return;
    }
    setIsLiveGps(true);
    setGpsLabel('GPS: Connecting...');
    const watchId = navigator.geolocation.watchPosition(
      (p) => {
        const coords = { lat: p.coords.latitude, lng: p.coords.longitude };
        setUserCoords(coords);
        setGpsAccuracy(typeof p.coords.accuracy === 'number' ? Math.round(p.coords.accuracy) : null);
        setGpsLabel(`GPS: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`);
      },
      (err) => {
        if (gpsWatchIdRef.current !== null) {
          navigator.geolocation.clearWatch(gpsWatchIdRef.current);
          gpsWatchIdRef.current = null;
        }
        setIsLiveGps(false);
        setGpsAccuracy(null);
        setGpsLabel(err.code === err.PERMISSION_DENIED ? 'GPS: Denied' : 'GPS: Unavailable');
        showToast(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Enable location in browser settings.'
            : 'Unable to acquire live GPS signal.'
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
    gpsWatchIdRef.current = watchId;
    showToast('Connecting Live GPS...');
  }

  function copyInviteLink() {
    const url = `${window.location.origin}${window.location.pathname}?ref=yasheikh-admin`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    showToast('Invitation link copied: ' + url);
  }

  async function installPwa() {
    if (pwa.isInstallable) {
      const ok = await pwa.install();
      if (ok) {
        showToast('Yasheikh Express launcher installed!');
      }
      return;
    }
    if (pwa.isIOS) {
      setShowIOSInstallModal(true);
      return;
    }
    showToast(
      "Open your browser menu (Chrome, Edge, or Opera) and tap 'Install app' or 'Add to Home screen' to install Yasheikh Express."
    );
  }

  async function generateAiDescription() {
    setAiDescLoading(true);
    try {
      const res = await fetch('/api/ai/listing-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: upCat,
          title: upTitle.trim() || 'Verified Listing',
          price: upPrice.trim() || 'Negotiable',
          location: upLoc.trim() || 'Maiduguri, Borno State',
        }),
      });
      const data = (await res.json()) as { description?: string; error?: string };
      if (!res.ok || !data.description) {
        throw new Error(data.error || 'Could not reach AI generator.');
      }
      setUpDesc(data.description);
      showToast('AI listing description generated!');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'AI description generator is temporarily unavailable.';
      showToast(msg);
    } finally {
      setAiDescLoading(false);
    }
  }

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function recordRecentlyViewed(listingId: string) {
    setRecentlyViewedIds((prev) => {
      const next = [listingId, ...prev.filter((id) => id !== listingId)].slice(0, 6);
      saveState(KEYS.recentlyViewed, next);
      return next;
    });
  }

  function getListingExpiryMeta(item: Listing): {
    daysRemaining: number;
    expired: boolean;
    expiringSoon: boolean;
    expiryDays: number;
  } {
    const expiryDays = item.expiryDays && item.expiryDays > 0 ? item.expiryDays : 60;
    const baseStr = item.renewedAt || item.createdAt;
    const parsed = baseStr ? Date.parse(baseStr) : NaN;
    const baseMs = Number.isFinite(parsed) ? parsed : Date.now();
    const ageDays = Math.floor((Date.now() - baseMs) / (1000 * 60 * 60 * 24));
    const daysRemaining = expiryDays - ageDays;
    return {
      daysRemaining,
      expired: daysRemaining <= 0,
      expiringSoon: daysRemaining > 0 && daysRemaining <= 10,
      expiryDays,
    };
  }

  function openListingDetail(item: Listing) {
    recordRecentlyViewed(item.id);
    setDetailItem(item);
    setDetailPhotoIdx(0);
    setSelectedSize(item.sizes?.[0] || '');
    setSelectedColor(item.colors?.[0] || '');
    setDetailQty(1);
    setInquiryNote('');
    setShowBookingForm(false);
    setBookingDate('');
    setBookingNote('');
    setActiveModal('detailModal');
  }

  async function toggleFavorite(item: Listing) {
    const existing = favorites.find((f) => f.listingId === item.id);
    if (existing) {
      await removeFavorite(existing.id, item.id);
      return;
    }

    const fav: FavoriteRecord = {
      id: 'fav_' + Date.now(),
      uid: firebaseUser?.uid,
      listingId: item.id,
      title: item.title,
      price: item.price,
      category: item.category,
      location: item.location,
      time: new Date().toLocaleString(),
    };

    if (firebaseUser?.emailVerified) {
      try {
        await addDoc(collection(db, 'favorites'), {
          uid: firebaseUser.uid,
          listingId: fav.listingId,
          title: fav.title,
          price: fav.price,
          category: fav.category,
          location: fav.location,
          createdAt: serverTimestamp(),
        });
        showToast('Saved to Favorites.');
        return;
      } catch (err) {
        console.warn('Favorite sync fallback to local:', err);
      }
    }

    const next = [fav, ...favorites];
    setFavorites(next);
    saveState(KEYS.favorites, next);
    showToast('Saved to Favorites.');
  }

  async function removeFavorite(favoriteId: string, listingId: string) {
    if (firebaseUser?.emailVerified && !favoriteId.startsWith('fav_')) {
      try {
        await deleteDoc(doc(db, 'favorites', favoriteId));
        showToast('Removed from Favorites.');
        return;
      } catch (err) {
        console.warn('Favorite delete fallback to local:', err);
      }
    }
    const next = favorites.filter((f) => f.id !== favoriteId && f.listingId !== listingId);
    setFavorites(next);
    saveState(KEYS.favorites, next);
    showToast('Removed from Favorites.');
  }

  async function logInquiry(
    item: Listing,
    channel: 'WhatsApp' | 'Admin Chat' | 'Form',
    noteText: string,
    variantText?: string
  ) {
    const cleanNote = noteText.trim() || `Interested in ${item.title}`;
    const record: InquiryRecord = {
      id: 'inq_' + Date.now(),
      uid: firebaseUser?.uid,
      listingId: item.id,
      listingTitle: item.title,
      listingPrice: item.price,
      ...(variantText ? { selectedVariant: variantText } : {}),
      channel,
      note: cleanNote,
      ...(item.assignedAgentUid ? { assignedAgentUid: item.assignedAgentUid } : {}),
      status: 'Open',
      time: new Date().toLocaleString(),
    };

    if (firebaseUser?.emailVerified) {
      try {
        await addDoc(collection(db, 'inquiries'), {
          uid: firebaseUser.uid,
          listingId: record.listingId,
          listingTitle: record.listingTitle,
          listingPrice: record.listingPrice,
          ...(variantText ? { selectedVariant: variantText } : {}),
          channel: record.channel,
          note: record.note,
          ...(item.assignedAgentUid ? { assignedAgentUid: item.assignedAgentUid } : {}),
          status: 'Open',
          createdAt: serverTimestamp(),
        });
        showToast('Inquiry logged in Saved & Inquiries.');
        return;
      } catch (err) {
        console.warn('Inquiry sync fallback to local:', err);
      }
    }

    const next = [record, ...inquiries];
    setInquiries(next);
    saveState(KEYS.inquiries, next);
    showToast('Inquiry logged in Saved & Inquiries.');
  }

  async function updateInquiryStatus(id: string, status: 'Open' | 'Responded' | 'Closed') {
    if (firebaseUser?.emailVerified && !id.startsWith('inq_')) {
      try {
        await updateDoc(doc(db, 'inquiries', id), { status });
        showToast(`Inquiry marked ${status}.`);
        return;
      } catch (err) {
        console.warn('Inquiry status update fallback:', err);
      }
    }
    const next = inquiries.map((inq) => (inq.id === id ? { ...inq, status } : inq));
    setInquiries(next);
    saveState(KEYS.inquiries, next);
    showToast(`Inquiry marked ${status}.`);
  }

  async function assignListingAgent(listingId: string, agentUid: string) {
    if (!isAdminUnlocked) return;
    const accepted = agents.find((a) => a.status === 'Accepted' && (a.uid || a.id) === agentUid);
    const assignedAgentName = accepted ? accepted.name : '';
    const assignedAgentUid = accepted ? agentUid : '';

    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'listings', listingId), {
          assignedAgentUid,
          assignedAgentName,
          updatedAt: serverTimestamp(),
        });
        showToast(
          accepted ? `Assigned listing to ${accepted.name}.` : 'Agent assignment cleared.'
        );
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `listings/${listingId}`);
      }
    }

    const next = listings.map((l) =>
      l.id === listingId
        ? {
            ...l,
            assignedAgentUid: assignedAgentUid || undefined,
            assignedAgentName: assignedAgentName || undefined,
          }
        : l
    );
    setListings(next);
    saveState(KEYS.listings, next);
    showToast(accepted ? `Assigned listing to ${accepted.name}.` : 'Agent assignment cleared.');
  }

  async function handleAdminCreateListing(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdminUnlocked) return;
    const files = Array.from(upPhotos || []).slice(0, 24);
    const compressed = (await Promise.all(files.map(compressPhotoFile))).filter(
      (x): x is string => Boolean(x)
    );

    const preset = MAIDUGURI_AREA_PRESETS.find((p) => p.id === upMapArea);
    const parsedSizes = upSizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 16);
    const parsedColors = upColors
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .slice(0, 16);
    const brandClean = upBrand.trim().slice(0, 80);
    const assignedAgent = agents.find(
      (a) => a.status === 'Accepted' && (a.uid || a.id) === upAssignedAgentUid
    );

    let videoUrlClean = upVideoUrl.trim();
    if (upVideoFile) {
      if (upVideoFile.size > 25 * 1024 * 1024) {
        showToast('Video tour file must be under 25 MB.');
        return;
      }
      if (firebaseUser?.emailVerified) {
        try {
          videoUrlClean = await uploadListingVideoToStorage(upVideoFile, firebaseUser.uid);
        } catch (err) {
          console.warn('Video Storage upload failed:', err);
          showToast('Video upload failed; you can paste a YouTube or MP4 link instead.');
        }
      }
    }
    if (videoUrlClean && !isSafeHttpUrl(videoUrlClean)) {
      videoUrlClean = '';
    }

    const newItem: Listing = {
      id: 'lst_' + Date.now(),
      category: upCat,
      title: upTitle.trim(),
      price: upPrice.trim(),
      location: upLoc.trim(),
      description: upDesc.trim(),
      photos: compressed,
      featured: upFeatured,
      ...(videoUrlClean ? { videoUrl: videoUrlClean } : {}),
      ...(preset ? { lat: preset.lat, lng: preset.lng } : {}),
      ...(brandClean ? { brand: brandClean } : {}),
      ...(parsedSizes.length > 0 ? { sizes: parsedSizes } : {}),
      ...(parsedColors.length > 0 ? { colors: parsedColors } : {}),
      ...(assignedAgent
        ? { assignedAgentUid: upAssignedAgentUid, assignedAgentName: assignedAgent.name }
        : {}),
      sold: false,
      createdAt: new Date().toLocaleString(),
    };

    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await addDoc(collection(db, 'listings'), {
          category: newItem.category,
          title: newItem.title,
          price: newItem.price,
          location: newItem.location,
          description: newItem.description,
          photos: newItem.photos.slice(0, 6),
          featured: Boolean(upFeatured),
          ...(videoUrlClean ? { videoUrl: videoUrlClean } : {}),
          ...(preset ? { lat: preset.lat, lng: preset.lng } : {}),
          ...(brandClean ? { brand: brandClean } : {}),
          ...(parsedSizes.length > 0 ? { sizes: parsedSizes } : {}),
          ...(parsedColors.length > 0 ? { colors: parsedColors } : {}),
          ...(assignedAgent
            ? { assignedAgentUid: upAssignedAgentUid, assignedAgentName: assignedAgent.name }
            : {}),
          sold: false,
          createdByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'listings');
      }
    } else {
      const next = [newItem, ...listings];
      setListings(next);
      saveState(KEYS.listings, next);
    }

    // Notify saved Price Alerts if the new listing matches any active rule
    const matchedRules = priceAlerts.filter(
      (rule) => matchAlertListings(rule, [newItem], parseListingPrice).length > 0
    );
    if (matchedRules.length > 0) {
      void pushAppNotification({
        targetUid: firebaseUser?.uid || 'guest',
        targetEmail: firebaseUser?.email || undefined,
        targetRole: 'User',
        category: 'alert',
        title: `Price Alert Match: ${newItem.title}`,
        body: `${newItem.category} in ${newItem.location} listed at ${newItem.price}.`,
      });
    }

    setUpTitle('');
    setUpPrice('');
    setUpLoc('');
    setUpMapArea('');
    setUpBrand('');
    setUpSizes('');
    setUpColors('');
    setUpAssignedAgentUid('');
    setUpDesc('');
    setUpPhotos(null);
    setUpFeatured(false);
    setUpVideoUrl('');
    setUpVideoFile(null);

    if (SOCIAL_URLS[upSocialTarget]) {
      showToast(
        `Listing published! Open ${upSocialTarget.toUpperCase()} group link in the Map & Socials section to share.`
      );
    } else {
      showToast('Listing saved and published to the Explorer!');
    }
  }

  async function logAgentActivity(payload: {
    agentUid: string;
    agentName: string;
    action: string;
    summary: string;
    listingId?: string;
  }) {
    const cleanUid = payload.agentUid.trim().slice(0, 128);
    const cleanName = payload.agentName.trim().slice(0, 120) || 'Agent';
    const cleanAction = payload.action.trim().slice(0, 60) || 'Activity';
    const cleanSummary = payload.summary.trim().slice(0, 300) || cleanAction;
    if (!cleanUid) return;

    const isVerifiedAdmin = Boolean(
      firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified
    );
    const isVerifiedSelfAgent = Boolean(
      firebaseUser &&
        firebaseUser.emailVerified &&
        firebaseUser.uid === cleanUid &&
        agents.some((a) => a.status === 'Accepted' && a.uid === firebaseUser.uid)
    );

    if (isVerifiedAdmin || isVerifiedSelfAgent) {
      try {
        await addDoc(collection(db, 'agentActivities'), {
          agentUid: cleanUid,
          agentName: cleanName,
          action: cleanAction,
          summary: cleanSummary,
          ...(payload.listingId ? { listingId: payload.listingId.slice(0, 128) } : {}),
          createdAt: serverTimestamp(),
        });
        return;
      } catch (err) {
        console.warn('Firestore agentActivities write skipped:', err);
      }
    }

    const record: AgentActivityRecord = {
      id: 'act_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      agentUid: cleanUid,
      agentName: cleanName,
      action: cleanAction,
      summary: cleanSummary,
      ...(payload.listingId ? { listingId: payload.listingId } : {}),
      time: new Date().toLocaleString(),
    };
    setAgentActivities((prev) => {
      const next = [record, ...prev];
      saveState(KEYS.agentActivities, next);
      return next;
    });
  }

  async function handleCreateAgentListing(payload: {
    agentUid: string;
    agentName: string;
    category: string;
    title: string;
    price: string;
    location: string;
    mapAreaId: string;
    brand: string;
    sizes: string;
    colors: string;
    description: string;
    photos: FileList | null;
  }): Promise<boolean> {
    const cleanTitle = payload.title.trim();
    const cleanPrice = payload.price.trim();
    const cleanLocation = payload.location.trim();
    const cleanDesc = payload.description.trim();
    if (!cleanTitle || !cleanPrice || !cleanLocation || !cleanDesc) return false;

    const files = Array.from(payload.photos || []).slice(0, 24);
    const compressed = (await Promise.all(files.map(compressPhotoFile))).filter(
      (x): x is string => Boolean(x)
    );
    const preset = MAIDUGURI_AREA_PRESETS.find((p) => p.id === payload.mapAreaId);
    const parsedSizes = payload.sizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 16);
    const parsedColors = payload.colors
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .slice(0, 16);
    const brandClean = payload.brand.trim().slice(0, 80);

    const isVerifiedAdmin = Boolean(
      firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified
    );
    const isVerifiedAcceptedAgent = Boolean(
      firebaseUser &&
        firebaseUser.emailVerified &&
        firebaseUser.uid === payload.agentUid &&
        agents.some((a) => a.status === 'Accepted' && a.uid === firebaseUser.uid)
    );

    let createdId = 'lst_' + Date.now();
    if (isVerifiedAdmin || isVerifiedAcceptedAgent) {
      try {
        const ref = await addDoc(collection(db, 'listings'), {
          category: payload.category,
          title: cleanTitle,
          price: cleanPrice,
          location: cleanLocation,
          description: cleanDesc,
          photos: compressed.slice(0, 6),
          ...(preset ? { lat: preset.lat, lng: preset.lng } : {}),
          ...(brandClean ? { brand: brandClean } : {}),
          ...(parsedSizes.length > 0 ? { sizes: parsedSizes } : {}),
          ...(parsedColors.length > 0 ? { colors: parsedColors } : {}),
          assignedAgentUid: payload.agentUid,
          assignedAgentName: payload.agentName,
          postedByRole: 'Agent',
          sold: false,
          createdByUid: firebaseUser!.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        createdId = ref.id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'listings');
        return false;
      }
    } else {
      const newItem: Listing = {
        id: createdId,
        category: payload.category,
        title: cleanTitle,
        price: cleanPrice,
        location: cleanLocation,
        description: cleanDesc,
        photos: compressed,
        ...(preset ? { lat: preset.lat, lng: preset.lng } : {}),
        ...(brandClean ? { brand: brandClean } : {}),
        ...(parsedSizes.length > 0 ? { sizes: parsedSizes } : {}),
        ...(parsedColors.length > 0 ? { colors: parsedColors } : {}),
        assignedAgentUid: payload.agentUid,
        assignedAgentName: payload.agentName,
        postedByRole: 'Agent',
        sold: false,
        createdAt: new Date().toLocaleString(),
        createdByUid: payload.agentUid,
      };
      setListings((prev) => {
        const next = [newItem, ...prev];
        saveState(KEYS.listings, next);
        return next;
      });
    }

    await logAgentActivity({
      agentUid: payload.agentUid,
      agentName: payload.agentName,
      action: 'Posted Listing',
      summary: `Posted "${cleanTitle}" (${cleanPrice}) in ${cleanLocation}`,
      listingId: createdId,
    });
    showToast(`Agent listing published by ${payload.agentName}!`);
    return true;
  }

  async function handleSendAgentChat(payload: {
    agentUid: string;
    agentName: string;
    clientUid: string;
    listingId: string;
    listingTitle: string;
    senderRole: 'Client' | 'Agent' | 'Admin';
    senderName: string;
    text: string;
  }) {
    const cleanText = payload.text.trim().slice(0, 2000);
    if (!cleanText || !payload.agentUid) return;
    const cleanClientUid = payload.clientUid.trim() || 'guest_client';
    const cleanSenderName = payload.senderName.trim().slice(0, 120) || payload.senderRole;

    const isVerifiedAdmin = Boolean(
      firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified
    );
    const isVerifiedAgent = Boolean(
      firebaseUser &&
        firebaseUser.emailVerified &&
        firebaseUser.uid === payload.agentUid &&
        payload.senderRole === 'Agent' &&
        agents.some((a) => a.status === 'Accepted' && a.uid === firebaseUser.uid)
    );
    const isVerifiedClient = Boolean(
      firebaseUser &&
        firebaseUser.emailVerified &&
        firebaseUser.uid === cleanClientUid &&
        payload.senderRole === 'Client'
    );

    if (isVerifiedAdmin || isVerifiedAgent || isVerifiedClient) {
      try {
        await addDoc(collection(db, 'agentChats'), {
          agentUid: payload.agentUid,
          clientUid: cleanClientUid,
          listingId: payload.listingId.slice(0, 128),
          listingTitle: payload.listingTitle.slice(0, 160),
          senderRole: payload.senderRole,
          senderName: cleanSenderName,
          text: cleanText,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Firestore agentChats fallback to local state:', err);
        const msg: AgentChatMessage = {
          id: 'ach_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          agentUid: payload.agentUid,
          clientUid: cleanClientUid,
          listingId: payload.listingId,
          listingTitle: payload.listingTitle,
          senderRole: payload.senderRole,
          senderName: cleanSenderName,
          text: cleanText,
          time: new Date().toLocaleString(),
        };
        setAgentChats((prev) => {
          const next = [...prev, msg];
          saveState(KEYS.agentChats, next);
          return next;
        });
      }
    } else {
      const msg: AgentChatMessage = {
        id: 'ach_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        agentUid: payload.agentUid,
        clientUid: cleanClientUid,
        listingId: payload.listingId,
        listingTitle: payload.listingTitle,
        senderRole: payload.senderRole,
        senderName: cleanSenderName,
        text: cleanText,
        time: new Date().toLocaleString(),
      };
      setAgentChats((prev) => {
        const next = [...prev, msg];
        saveState(KEYS.agentChats, next);
        return next;
      });
    }

    if (payload.senderRole === 'Agent' || payload.senderRole === 'Admin') {
      await logAgentActivity({
        agentUid: payload.agentUid,
        agentName: payload.agentName,
        action: payload.senderRole === 'Admin' ? 'Admin Replied in Agent Chat' : 'Replied to Client',
        summary: `Message on "${payload.listingTitle}": ${cleanText.slice(0, 120)}`,
        listingId: payload.listingId,
      });
    }
    if (payload.senderRole === 'Client') {
      void pushAppNotification({
        targetUid: payload.agentUid,
        targetRole: 'Agent',
        category: 'chat',
        title: `New Client Message: ${payload.listingTitle.slice(0, 60)}`,
        body: `${cleanSenderName}: ${cleanText.slice(0, 160)}`,
      });
    } else if (payload.senderRole === 'Agent' || payload.senderRole === 'Admin') {
      void pushAppNotification({
        targetUid: cleanClientUid,
        targetRole: 'User',
        category: 'chat',
        title: `${payload.senderRole} Reply: ${payload.listingTitle.slice(0, 60)}`,
        body: `${cleanSenderName}: ${cleanText.slice(0, 160)}`,
      });
    }
    showToast(
      payload.senderRole === 'Client'
        ? `Message sent to ${payload.agentName}.`
        : 'Reply sent to client.'
    );
  }

  async function toggleSold(item: Listing, actorAgent?: { uid: string; name: string }) {
    const isVerifiedAdmin = Boolean(
      firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified
    );
    const isAgentOwner = Boolean(
      actorAgent &&
        ((firebaseUser && firebaseUser.uid === item.createdByUid) ||
          item.assignedAgentUid === actorAgent.uid)
    );
    if (!isAdminUnlocked && !isAgentOwner) return;

    if (
      isVerifiedAdmin ||
      (firebaseUser && firebaseUser.emailVerified && item.createdByUid === firebaseUser.uid)
    ) {
      try {
        await updateDoc(doc(db, 'listings', item.id), {
          sold: !item.sold,
          updatedAt: serverTimestamp(),
        });
        if (actorAgent) {
          await logAgentActivity({
            agentUid: actorAgent.uid,
            agentName: actorAgent.name,
            action: !item.sold ? 'Marked SOLD' : 'Reopened Listing',
            summary: `${!item.sold ? 'Marked SOLD' : 'Marked Available'}: "${item.title}"`,
            listingId: item.id,
          });
        }
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `listings/${item.id}`);
      }
    }
    const next = listings.map((x) => (x.id === item.id ? { ...x, sold: !x.sold } : x));
    setListings(next);
    saveState(KEYS.listings, next);
    if (actorAgent) {
      await logAgentActivity({
        agentUid: actorAgent.uid,
        agentName: actorAgent.name,
        action: !item.sold ? 'Marked SOLD' : 'Reopened Listing',
        summary: `${!item.sold ? 'Marked SOLD' : 'Marked Available'}: "${item.title}"`,
        listingId: item.id,
      });
    }
  }

  async function deleteAgentChatMessage(msg: AgentChatMessage) {
    if (firebaseUser?.emailVerified && msg.id && !msg.id.startsWith('ach_')) {
      try {
        await deleteDoc(doc(db, 'agentChats', msg.id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `agentChats/${msg.id}`);
        showToast('You can only delete your own chat messages.');
        return;
      }
    }
    setAgentChats((prev) => {
      const next = prev.filter((item) => item.id !== msg.id);
      saveState(KEYS.agentChats, next);
      return next;
    });
    showToast('Chat message deleted.');
  }

  async function deleteListing(id: string, actorAgent?: { uid: string; name: string }) {
    const target = listings.find((x) => x.id === id);
    const isVerifiedAdmin = Boolean(
      firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified
    );
    const isAgentOwner = Boolean(
      actorAgent &&
        target &&
        ((firebaseUser && firebaseUser.uid === target.createdByUid) ||
          target.assignedAgentUid === actorAgent.uid)
    );
    if (!isAdminUnlocked && !isAgentOwner) return;

    if (
      isVerifiedAdmin ||
      (target && firebaseUser && firebaseUser.emailVerified && target.createdByUid === firebaseUser.uid)
    ) {
      try {
        await deleteDoc(doc(db, 'listings', id));
        if (actorAgent && target) {
          await logAgentActivity({
            agentUid: actorAgent.uid,
            agentName: actorAgent.name,
            action: 'Deleted Listing',
            summary: `Deleted "${target.title}"`,
            listingId: id,
          });
        }
        showToast('Listing removed.');
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `listings/${id}`);
      }
    }
    const next = listings.filter((x) => x.id !== id);
    setListings(next);
    saveState(KEYS.listings, next);
    if (actorAgent && target) {
      await logAgentActivity({
        agentUid: actorAgent.uid,
        agentName: actorAgent.name,
        action: 'Deleted Listing',
        summary: `Deleted "${target.title}"`,
        listingId: id,
      });
    }
    showToast('Listing removed.');
  }

  function formatNgnAmount(value?: number): string {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '₦0';
    return `₦${Math.max(0, Math.round(value)).toLocaleString('en-NG')}`;
  }

  async function handleSaveEditedListing(
    id: string,
    updates: Partial<Listing>
  ): Promise<boolean> {
    const target = listings.find((x) => x.id === id);
    if (!target) return false;
    const isVerifiedAdmin = Boolean(
      firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified
    );
    const isAgentOwner = Boolean(
      firebaseUser &&
        (target.createdByUid === firebaseUser.uid ||
          target.assignedAgentUid === firebaseUser.uid)
    );
    if (!isAdminUnlocked && !isAgentOwner) {
      showToast('Only Admin or the listing owner can edit this listing.');
      return false;
    }

    const cleanUpdates: Record<string, unknown> = {
      category: updates.category ?? target.category,
      title: (updates.title ?? target.title).trim(),
      price: (updates.price ?? target.price).trim(),
      location: (updates.location ?? target.location).trim(),
      description: (updates.description ?? target.description).trim(),
      photos: Array.isArray(updates.photos) ? updates.photos.slice(0, 24) : target.photos,
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.lat === 'number' && typeof updates.lng === 'number') {
      cleanUpdates.lat = updates.lat;
      cleanUpdates.lng = updates.lng;
    }
    if (updates.brand !== undefined) cleanUpdates.brand = updates.brand;
    if (Array.isArray(updates.sizes)) cleanUpdates.sizes = updates.sizes;
    if (Array.isArray(updates.colors)) cleanUpdates.colors = updates.colors;
    if (isVerifiedAdmin && typeof updates.featured === 'boolean') {
      cleanUpdates.featured = updates.featured;
    }
    if (typeof updates.videoUrl === 'string') {
      cleanUpdates.videoUrl = isSafeHttpUrl(updates.videoUrl) ? updates.videoUrl.trim() : '';
    }

    if (isVerifiedAdmin || (firebaseUser && firebaseUser.emailVerified && target.createdByUid === firebaseUser.uid)) {
      try {
        await updateDoc(doc(db, 'listings', id), cleanUpdates);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `listings/${id}`);
        showToast('Could not save listing changes. Check permissions.');
        return false;
      }
    }

    const merged: Listing = {
      ...target,
      ...updates,
      photos: Array.isArray(updates.photos) ? updates.photos.slice(0, 24) : target.photos,
    };
    const next = listings.map((x) => (x.id === id ? merged : x));
    setListings(next);
    saveState(KEYS.listings, next);
    if (detailItem?.id === id) setDetailItem(merged);
    if (!isVerifiedAdmin && target.assignedAgentUid) {
      await logAgentActivity({
        agentUid: target.assignedAgentUid,
        agentName: target.assignedAgentName || 'Agent',
        action: 'Edited Listing',
        summary: `Updated "${merged.title}" (${merged.price})`,
        listingId: id,
      });
    }
    showToast('Listing updated successfully!');
    return true;
  }

  async function handleUpdateAgentPhoto(agent: AgentApplication, file: File): Promise<void> {
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file (JPG, PNG, or WebP).');
      return;
    }
    let photoUrl: string | undefined;
    if (firebaseUser?.emailVerified) {
      try {
        photoUrl = await uploadAgentPhotoToStorage(file, agent.uid || firebaseUser.uid);
      } catch (storageErr) {
        console.warn('Agent photo Storage fallback to compressed preview:', storageErr);
      }
    }
    if (!photoUrl) {
      const compressed = await compressPhotoFile(file);
      if (!compressed || compressed.length > 180000) {
        showToast('Could not process photo. Try a smaller image.');
        return;
      }
      photoUrl = compressed;
    }

    if (
      firebaseUser?.emailVerified &&
      (isAdminEmail(firebaseUser.email) || agent.uid === firebaseUser.uid)
    ) {
      try {
        await updateDoc(doc(db, 'agents', agent.id), {
          photoUrl,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `agents/${agent.id}`);
        showToast('Could not save agent photo.');
        return;
      }
    }

    const next = agents.map((a) => (a.id === agent.id ? { ...a, photoUrl } : a));
    setAgents(next);
    saveState(KEYS.agents, next);
    showToast(`Profile photo updated for ${agent.name}.`);
  }

  async function handleUploadAgentKyc(
    agent: AgentApplication,
    idType: string,
    file: File
  ): Promise<void> {
    if (file.size > 5 * 1024 * 1024) {
      showToast('ID document must be under 5 MB.');
      return;
    }
    let kycDocUrl: string | undefined;
    let kycDocData: string | undefined;
    if (firebaseUser?.emailVerified) {
      try {
        const uploaded = await uploadAgentKycToStorage(file, agent.uid || firebaseUser.uid);
        kycDocUrl = uploaded.url;
      } catch (storageErr) {
        console.warn('KYC Storage fallback to compressed preview:', storageErr);
      }
    }
    if (!kycDocUrl && file.type.startsWith('image/')) {
      const compressed = await compressPhotoFile(file);
      if (compressed && compressed.length <= 180000) {
        kycDocData = compressed;
      }
    }
    if (!kycDocUrl && !kycDocData) {
      showToast('Could not upload ID document. Try a smaller JPG/PNG image.');
      return;
    }
    const updates = {
      kycIdType: idType.slice(0, 40),
      kycDocName: file.name.slice(0, 140),
      ...(kycDocUrl ? { kycDocUrl } : {}),
      ...(kycDocData ? { kycDocData } : {}),
      kycStatus: 'Pending' as const,
      verifiedBadge: false,
    };
    if (
      firebaseUser?.emailVerified &&
      (isAdminEmail(firebaseUser.email) || agent.uid === firebaseUser.uid)
    ) {
      try {
        await updateDoc(doc(db, 'agents', agent.id), {
          ...updates,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `agents/${agent.id}`);
        showToast('Could not save ID document.');
        return;
      }
    }
    const next = agents.map((a) => (a.id === agent.id ? { ...a, ...updates } : a));
    setAgents(next);
    saveState(KEYS.agents, next);
    showToast(`ID document submitted for ${agent.name} — awaiting Admin verification.`);
  }

  async function updateAgentKycStatus(
    agent: AgentApplication,
    status: 'Verified' | 'Rejected'
  ): Promise<void> {
    const verifiedBadge = status === 'Verified';
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'agents', agent.id), {
          kycStatus: status,
          verifiedBadge,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `agents/${agent.id}`);
        showToast('Could not update KYC verification status.');
        return;
      }
    }
    const next = agents.map((a) =>
      a.id === agent.id ? { ...a, kycStatus: status, verifiedBadge } : a
    );
    setAgents(next);
    saveState(KEYS.agents, next);
    if (kycPreviewAgent?.id === agent.id) {
      setKycPreviewAgent({ ...agent, kycStatus: status, verifiedBadge });
    }
    showToast(
      verifiedBadge
        ? `${agent.name} is now a Verified Agent.`
        : `ID verification rejected for ${agent.name}.`
    );
  }

  async function handleBookInspection(e: React.FormEvent) {
    e.preventDefault();
    if (!detailItem) return;
    if (!bookingDate.trim() || !bookingPhone.trim()) {
      showToast('Please select a preferred date and enter your phone number.');
      return;
    }
    setBookingBusy(true);
    try {
      const buyerName = (firebaseUser?.displayName || 'Buyer').trim();
      const rec: InspectionBooking = {
        id: 'insp_' + Date.now(),
        uid: firebaseUser?.uid || 'guest',
        listingId: detailItem.id,
        listingTitle: detailItem.title,
        listingLocation: detailItem.location,
        ...(detailItem.assignedAgentUid ? { agentUid: detailItem.assignedAgentUid } : {}),
        ...(detailItem.assignedAgentName ? { agentName: detailItem.assignedAgentName } : {}),
        buyerName,
        buyerPhone: bookingPhone.trim(),
        preferredDate: bookingDate.trim(),
        preferredTime: bookingTime.trim() || '11:00 AM',
        note: bookingNote.trim(),
        status: 'Pending',
        time: new Date().toLocaleString(),
      };
      if (firebaseUser?.emailVerified) {
        try {
          await addDoc(collection(db, 'inspections'), {
            uid: firebaseUser.uid,
            listingId: rec.listingId,
            listingTitle: rec.listingTitle.slice(0, 160),
            listingLocation: rec.listingLocation.slice(0, 160),
            ...(rec.agentUid ? { agentUid: rec.agentUid } : {}),
            ...(rec.agentName ? { agentName: rec.agentName.slice(0, 120) } : {}),
            buyerName: rec.buyerName.slice(0, 120),
            buyerPhone: rec.buyerPhone.slice(0, 40),
            preferredDate: rec.preferredDate.slice(0, 20),
            preferredTime: rec.preferredTime.slice(0, 20),
            ...(rec.note ? { note: rec.note.slice(0, 400) } : {}),
            status: 'Pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'inspections');
        }
      } else {
        const next = [rec, ...inspections];
        setInspections(next);
        saveState(KEYS.inspections, next);
      }
      setShowBookingForm(false);
      setBookingDate('');
      setBookingPhone('');
      setBookingNote('');
      showToast(`Inspection requested for ${rec.preferredDate} at ${rec.preferredTime}.`);
    } finally {
      setBookingBusy(false);
    }
  }

  async function updateInspectionStatus(
    id: string,
    status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled'
  ) {
    if (firebaseUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'inspections', id), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `inspections/${id}`);
        showToast('Could not update inspection booking.');
        return;
      }
    }
    const next = inspections.map((b) => (b.id === id ? { ...b, status } : b));
    setInspections(next);
    saveState(KEYS.inspections, next);
    showToast(`Inspection booking marked ${status}.`);
  }

  async function deleteInspectionPermanently(id: string) {
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await deleteDoc(doc(db, 'inspections', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `inspections/${id}`);
        showToast('Could not delete inspection booking.');
        return;
      }
    }
    const next = inspections.filter((b) => b.id !== id);
    setInspections(next);
    saveState(KEYS.inspections, next);
    setConfirmDeleteInspectionId(null);
    showToast('Inspection booking deleted.');
  }

  async function verifySingleGatewayPayment(p: PaymentNotice): Promise<boolean> {
    if (!p.reference || (p.gateway !== 'Paystack' && p.gateway !== 'Flutterwave')) {
      showToast('No online gateway reference attached to this payment.');
      return false;
    }
    const provider = p.gateway === 'Flutterwave' ? 'flutterwave' : 'paystack';
    try {
      const res = await fetch(
        `/api/payments/verify?provider=${encodeURIComponent(provider)}&reference=${encodeURIComponent(p.reference)}`
      );
      const data = (await res.json().catch(() => ({}))) as {
        verified?: boolean;
        status?: string;
        amountNgn?: number;
        error?: string;
      };
      if (!res.ok) {
        showToast(data.error || 'Could not verify payment with gateway.');
        return false;
      }
      if (data.verified) {
        await updatePaymentTracking(p.id, {
          status: 'Verified',
          ...(typeof data.amountNgn === 'number' && data.amountNgn > 0 && !p.paidAmount
            ? { paidAmount: data.amountNgn }
            : {}),
        });
        return true;
      }
      showToast(`Gateway reports status: ${data.status || 'pending'}.`);
      return false;
    } catch {
      showToast('Network error while checking payment gateway.');
      return false;
    }
  }

  async function handleAutoVerifyPayments() {
    setAutoVerifyBusy(true);
    try {
      let verifiedCount = 0;
      const cacheRes = await fetch('/api/payments/verified-references', {
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined,
      }).catch(() => null);
      const cacheData = cacheRes && cacheRes.ok
        ? ((await cacheRes.json().catch(() => ({ references: [] }))) as {
            references?: Array<{ reference: string; amountNgn?: number }>;
          })
        : { references: [] };
      const cachedMap = new Map(
        (cacheData.references || []).map((r) => [r.reference, r.amountNgn])
      );
      const candidates = payments.filter(
        (p) =>
          p.status !== 'Verified' &&
          p.reference &&
          (p.gateway === 'Paystack' || p.gateway === 'Flutterwave')
      );
      for (const p of candidates) {
        if (p.reference && cachedMap.has(p.reference)) {
          const amt = cachedMap.get(p.reference);
          await updatePaymentTracking(p.id, {
            status: 'Verified',
            ...(typeof amt === 'number' && amt > 0 && !p.paidAmount ? { paidAmount: amt } : {}),
          });
          verifiedCount += 1;
        } else {
          const ok = await verifySingleGatewayPayment(p);
          if (ok) verifiedCount += 1;
        }
      }
      if (candidates.length === 0) {
        showToast('No pending Paystack or Flutterwave payments to verify.');
      } else {
        showToast(
          verifiedCount > 0
            ? `Auto-verified ${verifiedCount} online payment(s).`
            : 'No pending online payments are confirmed yet.'
        );
      }
    } finally {
      setAutoVerifyBusy(false);
    }
  }

  async function updatePaymentTracking(
    id: string,
    updates: {
      status?: 'Pending' | 'Verified' | 'Rejected';
      targetTotal?: number;
      paidAmount?: number;
    }
  ) {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.status) clean.status = updates.status;
    if (typeof updates.targetTotal === 'number' && Number.isFinite(updates.targetTotal)) {
      clean.targetTotal = Math.max(0, updates.targetTotal);
    }
    if (typeof updates.paidAmount === 'number' && Number.isFinite(updates.paidAmount)) {
      clean.paidAmount = Math.max(0, updates.paidAmount);
    }
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'payments', id), clean);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `payments/${id}`);
        showToast('Could not update payment status.');
        return;
      }
    }
    const next = payments.map((p) =>
      p.id === id
        ? {
            ...p,
            ...(updates.status ? { status: updates.status } : {}),
            ...(typeof updates.targetTotal === 'number' && Number.isFinite(updates.targetTotal)
              ? { targetTotal: Math.max(0, updates.targetTotal) }
              : {}),
            ...(typeof updates.paidAmount === 'number' && Number.isFinite(updates.paidAmount)
              ? { paidAmount: Math.max(0, updates.paidAmount) }
              : {}),
          }
        : p
    );
    setPayments(next);
    saveState(KEYS.payments, next);
    const targetPay = payments.find((p) => p.id === id);
    if (updates.status === 'Verified' || updates.status === 'Rejected') {
      const payerUser = users.find((u) => u.uid && u.uid === targetPay?.uid);
      void pushAppNotification({
        targetUid: targetPay?.uid || firebaseUser?.uid || 'guest',
        targetEmail: payerUser?.email,
        targetRole: 'User',
        category: 'payment',
        title: `Payment ${updates.status}`,
        body: `${targetPay?.type || 'Payment'} (${targetPay?.amount || ''}) has been marked ${updates.status} by Admin.`,
      });
    }
    showToast(
      updates.status
        ? `Payment marked as ${updates.status}.`
        : 'Installment balance updated.'
    );
  }

  async function pushAppNotification(payload: {
    targetUid: string;
    targetEmail?: string;
    targetRole: 'Admin' | 'Agent' | 'User';
    category: AppNotification['category'];
    title: string;
    body: string;
  }) {
    const localRec: AppNotification = {
      id: 'ntf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      targetUid: payload.targetUid,
      targetEmail: payload.targetEmail,
      targetRole: payload.targetRole,
      category: payload.category,
      title: payload.title.slice(0, 160),
      body: payload.body.slice(0, 800),
      read: false,
      time: new Date().toLocaleString(),
    };
    if (firebaseUser?.emailVerified) {
      try {
        await addDoc(collection(db, 'notifications'), {
          targetUid: localRec.targetUid,
          ...(localRec.targetEmail ? { targetEmail: localRec.targetEmail } : {}),
          targetRole: localRec.targetRole,
          category: localRec.category,
          title: localRec.title,
          body: localRec.body,
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Fallback to local inbox state if rules restrict cross-user creation
      }
    }
    setNotifications((prev) => {
      const next = [localRec, ...prev].slice(0, 80);
      saveState(KEYS.notifications, next);
      return next;
    });
    triggerBrowserPush(localRec.title, localRec.body, localRec.category);
    if (payload.targetEmail || emailAlertsConfigured) {
      void dispatchServerNotification({
        toEmail: payload.targetEmail,
        title: localRec.title,
        body: localRec.body,
        category: localRec.category,
      });
    }
  }

  async function toggleFeaturedListing(item: Listing) {
    if (!isAdminUnlocked) return;
    const nextFeatured = !item.featured;
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'listings', item.id), {
          featured: nextFeatured,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `listings/${item.id}`);
        showToast('Could not update featured pin.');
        return;
      }
    }
    const next = listings.map((l) => (l.id === item.id ? { ...l, featured: nextFeatured } : l));
    setListings(next);
    saveState(KEYS.listings, next);
    if (detailItem?.id === item.id) setDetailItem({ ...item, featured: nextFeatured });
    showToast(nextFeatured ? 'Pinned to top as Featured!' : 'Unpinned from Featured.');
  }

  async function handleMarkNotifRead(id: string) {
    if (firebaseUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'notifications', id), { read: true });
      } catch {
        // Local-only fallback notification
      }
    }
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      saveState(KEYS.notifications, next);
      return next;
    });
  }

  async function handleMarkAllNotifsRead() {
    const unread = notifications.filter((n) => !n.read);
    for (const n of unread) {
      if (firebaseUser?.emailVerified) {
        try {
          await updateDoc(doc(db, 'notifications', n.id), { read: true });
        } catch {
          // ignore local fallback ids
        }
      }
    }
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      saveState(KEYS.notifications, next);
      return next;
    });
    showToast('All alerts marked as read.');
  }

  async function handleDeleteNotif(id: string) {
    if (firebaseUser?.emailVerified) {
      try {
        await deleteDoc(doc(db, 'notifications', id));
      } catch {
        // ignore local fallback ids
      }
    }
    setNotifications((prev) => {
      const next = prev.filter((n) => n.id !== id);
      saveState(KEYS.notifications, next);
      return next;
    });
  }

  async function handleAdjustTokenWallet(e: React.FormEvent) {
    e.preventDefault();
    const targetUser = users.find((u) => (u.uid || u.id) === walletTargetUid);
    const amt = Math.max(1, Math.floor(Number(walletTxAmount) || 0));
    if (!targetUser) {
      showToast('Select a registered user wallet first.');
      return;
    }
    const uUid = targetUser.uid || targetUser.id;
    const existing = tokenWallets.find((w) => w.uid === uUid);
    const curBal = existing?.balance || 0;
    const curIssued = existing?.totalIssued || 0;
    const curSpent = existing?.totalSpent || 0;
    const nextBal = walletTxType === 'Debit' ? Math.max(0, curBal - amt) : curBal + amt;
    const nextIssued = walletTxType === 'Debit' ? curIssued : curIssued + amt;
    const nextSpent = walletTxType === 'Debit' ? curSpent + Math.min(curBal, amt) : curSpent;

    const updatedWallet: TokenWallet = {
      id: uUid,
      uid: uUid,
      userName: targetUser.name,
      userEmail: targetUser.email,
      balance: nextBal,
      totalIssued: nextIssued,
      totalSpent: nextSpent,
      time: new Date().toLocaleString(),
    };
    const entry: TokenLedgerEntry = {
      id: 'tld_' + Date.now(),
      uid: uUid,
      userName: targetUser.name,
      userEmail: targetUser.email,
      type: walletTxType,
      amount: amt,
      unitPriceNgn: walletTxType === 'Bonus' ? 0 : 1000,
      note: walletTxNote.trim() || `${walletTxType} by Admin`,
      issuedByUid: firebaseUser?.uid || 'admin',
      time: new Date().toLocaleString(),
    };

    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await setDoc(doc(db, 'tokenWallets', uUid), {
          uid: uUid,
          userName: targetUser.name.slice(0, 120),
          userEmail: targetUser.email.slice(0, 160),
          balance: nextBal,
          totalIssued: nextIssued,
          totalSpent: nextSpent,
          updatedAt: serverTimestamp(),
        });
        await addDoc(collection(db, 'tokenLedger'), {
          uid: uUid,
          userName: entry.userName.slice(0, 120),
          userEmail: entry.userEmail.slice(0, 160),
          type: entry.type,
          amount: entry.amount,
          unitPriceNgn: entry.unitPriceNgn,
          note: entry.note.slice(0, 300),
          issuedByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'tokenWallets');
        showToast('Could not update token wallet.');
        return;
      }
    }

    setTokenWallets((prev) => {
      const next = [updatedWallet, ...prev.filter((w) => w.uid !== uUid)];
      saveState(KEYS.tokenWallets, next);
      return next;
    });
    setTokenLedger((prev) => {
      const next = [entry, ...prev];
      saveState(KEYS.tokenLedger, next);
      return next;
    });
    void pushAppNotification({
      targetUid: uUid,
      targetEmail: targetUser.email,
      targetRole: 'User',
      category: 'token',
      title: `Token Wallet Updated (${walletTxType})`,
      body: `${amt} YasheikhExpress token(s) ${walletTxType === 'Debit' ? 'deducted from' : 'added to'} your wallet. New balance: ${nextBal}.`,
    });
    setWalletTxNote('');
    setWalletTxAmount('1');
    showToast(`Wallet updated for ${targetUser.name}: ${nextBal} tokens.`);
  }

  async function handleAddRentReminder(e: React.FormEvent) {
    e.preventDefault();
    if (!remTenantName.trim() || !remPropertyTitle.trim() || !remDueDate) {
      showToast('Enter tenant name, property, and next due date.');
      return;
    }
    const amtNum = Math.max(0, Number(remAmount.replace(/[^\d.]/g, '')) || 0);
    const chosenUid = remTenantUid || firebaseUser?.uid || 'tenant_' + Date.now();
    const rec: RentReminder = {
      id: 'rent_' + Date.now(),
      uid: chosenUid,
      tenantName: remTenantName.trim(),
      tenantPhone: remTenantPhone.trim() || '08000000000',
      ...(remTenantEmail.trim() ? { tenantEmail: remTenantEmail.trim() } : {}),
      propertyTitle: remPropertyTitle.trim(),
      amountNgn: amtNum,
      cycle: remCycle,
      nextDueDate: remDueDate,
      paid: false,
      note: remNote.trim(),
      time: new Date().toLocaleString(),
    };

    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await addDoc(collection(db, 'rentReminders'), {
          uid: chosenUid,
          tenantName: rec.tenantName.slice(0, 120),
          tenantPhone: rec.tenantPhone.slice(0, 40),
          ...(rec.tenantEmail ? { tenantEmail: rec.tenantEmail.slice(0, 160) } : {}),
          propertyTitle: rec.propertyTitle.slice(0, 160),
          amountNgn: rec.amountNgn,
          cycle: rec.cycle,
          nextDueDate: rec.nextDueDate,
          paid: false,
          note: rec.note.slice(0, 500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'rentReminders');
        showToast('Could not save rent reminder.');
        return;
      }
    } else {
      const next = [rec, ...rentReminders].sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
      setRentReminders(next);
      saveState(KEYS.rentReminders, next);
    }

    setRemTenantUid('');
    setRemTenantName('');
    setRemTenantPhone('');
    setRemTenantEmail('');
    setRemPropertyTitle('');
    setRemAmount('');
    setRemDueDate('');
    setRemNote('');
    showToast(`Rent reminder scheduled for ${rec.tenantName}.`);
  }

  async function handleSendRentReminder(rem: RentReminder) {
    const nowStr = new Date().toLocaleString();
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'rentReminders', rem.id), {
          lastRemindedAt: nowStr.slice(0, 60),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // ignore local id
      }
    }
    setRentReminders((prev) => {
      const next = prev.map((r) => (r.id === rem.id ? { ...r, lastRemindedAt: nowStr } : r));
      saveState(KEYS.rentReminders, next);
      return next;
    });
    void pushAppNotification({
      targetUid: rem.uid,
      targetEmail: rem.tenantEmail,
      targetRole: 'User',
      category: 'rent',
      title: `Rent Due Reminder: ${rem.propertyTitle}`,
      body: `Hello ${rem.tenantName}, your ${rem.cycle.toLowerCase()} rent of ₦${rem.amountNgn.toLocaleString('en-NG')} is due on ${rem.nextDueDate}.`,
    });
    showToast(`Reminder alert sent to ${rem.tenantName}.`);
  }

  async function handleMarkRentPaidAndRoll(rem: RentReminder) {
    const base = new Date(rem.nextDueDate);
    if (!Number.isNaN(base.getTime())) {
      if (rem.cycle === 'Monthly') {
        base.setMonth(base.getMonth() + 1);
      } else {
        base.setFullYear(base.getFullYear() + 1);
      }
    }
    const rolledDate = Number.isNaN(base.getTime())
      ? rem.nextDueDate
      : base.toISOString().slice(0, 10);
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'rentReminders', rem.id), {
          nextDueDate: rolledDate,
          paid: true,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `rentReminders/${rem.id}`);
        return;
      }
    }
    setRentReminders((prev) => {
      const next = prev.map((r) =>
        r.id === rem.id ? { ...r, nextDueDate: rolledDate, paid: true } : r
      );
      saveState(KEYS.rentReminders, next);
      return next;
    });
    showToast(`Marked paid! Next due date rolled to ${rolledDate}.`);
  }

  async function handleDeleteRentReminder(id: string) {
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await deleteDoc(doc(db, 'rentReminders', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `rentReminders/${id}`);
        return;
      }
    }
    setRentReminders((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveState(KEYS.rentReminders, next);
      return next;
    });
    showToast('Rent reminder removed.');
  }

  // ---- Property Document & Land Title Vault Handlers ----
  async function handleUploadTitleDoc(payload: {
    listing: Listing;
    docType: TitleDocType;
    refNumber: string;
    issuingAuthority: string;
    file: File | null;
  }) {
    const isVerifiedAdmin = Boolean(
      firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified
    );
    const uid = firebaseUser?.uid || 'local_admin';
    const role: 'Admin' | 'Agent' = isVerifiedAdmin ? 'Admin' : 'Agent';
    let fileUrl: string | undefined;
    let fileData: string | undefined;
    let fileMime: string | undefined;
    let fileName = payload.file?.name || `${payload.docType.replace(/\s+/g, '_')}.txt`;

    if (payload.file && firebaseUser?.emailVerified) {
      try {
        const uploaded = await uploadListingDocToStorage(payload.file, uid);
        fileUrl = uploaded.url;
        fileName = uploaded.name;
        fileMime = uploaded.mime;
      } catch {
        if (payload.file.type.startsWith('image/') && payload.file.size <= 800000) {
          fileData = (await compressPhotoFile(payload.file)) || undefined;
          fileMime = payload.file.type;
        }
      }
    } else if (payload.file && payload.file.type.startsWith('image/')) {
      fileData = (await compressPhotoFile(payload.file)) || undefined;
      fileMime = payload.file.type;
    }

    const initialStatus: ListingDocument['status'] = isVerifiedAdmin ? 'Verified' : 'Pending';
    const newDoc: ListingDocument = {
      id: 'doc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      listingId: payload.listing.id,
      listingTitle: payload.listing.title,
      docType: payload.docType,
      refNumber: payload.refNumber,
      issuingAuthority: payload.issuingAuthority,
      fileName,
      fileUrl,
      fileData,
      fileMime,
      uploadedByUid: uid,
      uploadedByRole: role,
      status: initialStatus,
      reviewNote: isVerifiedAdmin ? 'Added & verified by Admin.' : '',
      time: new Date().toLocaleString(),
    };

    if (firebaseUser?.emailVerified) {
      try {
        await addDoc(collection(db, 'listingDocuments'), {
          listingId: newDoc.listingId,
          listingTitle: newDoc.listingTitle,
          docType: newDoc.docType,
          refNumber: newDoc.refNumber,
          issuingAuthority: newDoc.issuingAuthority,
          fileName: newDoc.fileName,
          ...(fileUrl ? { fileUrl } : {}),
          ...(fileData ? { fileData: fileData.slice(0, 118000) } : {}),
          ...(fileMime ? { fileMime } : {}),
          uploadedByUid: uid,
          uploadedByRole: role,
          status: initialStatus,
          reviewNote: newDoc.reviewNote,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (isVerifiedAdmin) {
          await updateDoc(doc(db, 'listings', payload.listing.id), {
            titleVerified: true,
            titleDocSummary: `${payload.docType}${payload.refNumber ? ` • ${payload.refNumber}` : ''}`.slice(0, 190),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.warn('Title doc fallback to local state:', err);
      }
    }

    setListingDocs((prev) => {
      const next = [newDoc, ...prev];
      saveState(KEYS.listingDocuments, next);
      return next;
    });
    if (isVerifiedAdmin) {
      setListings((prev) => {
        const next = prev.map((l) =>
          l.id === payload.listing.id
            ? {
                ...l,
                titleVerified: true,
                titleDocSummary: `${payload.docType}${payload.refNumber ? ` • ${payload.refNumber}` : ''}`.slice(0, 190),
              }
            : l
        );
        saveState(KEYS.listings, next);
        return next;
      });
    }
    showToast(
      isVerifiedAdmin
        ? 'Title document saved & listing marked Verified Title!'
        : 'Title document submitted for Admin verification.'
    );
  }

  async function handleReviewTitleDoc(
    docItem: ListingDocument,
    status: 'Verified' | 'Rejected',
    reviewNote: string
  ) {
    if (!isAdminUnlocked) return;
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'listingDocuments', docItem.id), {
          status,
          reviewNote: reviewNote.slice(0, 500),
          updatedAt: serverTimestamp(),
        });
        const otherVerified = listingDocs.some(
          (d) => d.listingId === docItem.listingId && d.id !== docItem.id && d.status === 'Verified'
        );
        const nowVerified = status === 'Verified' || otherVerified;
        await updateDoc(doc(db, 'listings', docItem.listingId), {
          titleVerified: nowVerified,
          titleDocSummary: nowVerified
            ? `${docItem.docType}${docItem.refNumber ? ` • ${docItem.refNumber}` : ''}`.slice(0, 190)
            : '',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Title review local fallback:', err);
      }
    }
    setListingDocs((prev) => {
      const next = prev.map((d) =>
        d.id === docItem.id ? { ...d, status, reviewNote } : d
      );
      saveState(KEYS.listingDocuments, next);
      const nowVerified = next.some(
        (d) => d.listingId === docItem.listingId && d.status === 'Verified'
      );
      setListings((lPrev) => {
        const lNext = lPrev.map((l) =>
          l.id === docItem.listingId ? { ...l, titleVerified: nowVerified } : l
        );
        saveState(KEYS.listings, lNext);
        return lNext;
      });
      return next;
    });
    showToast(`Document marked ${status}.`);
  }

  async function handleDeleteTitleDoc(docItem: ListingDocument) {
    if (firebaseUser?.emailVerified) {
      try {
        await deleteDoc(doc(db, 'listingDocuments', docItem.id));
      } catch (err) {
        console.warn('Title doc delete fallback:', err);
      }
    }
    setListingDocs((prev) => {
      const next = prev.filter((d) => d.id !== docItem.id);
      saveState(KEYS.listingDocuments, next);
      const stillVerified = next.some(
        (d) => d.listingId === docItem.listingId && d.status === 'Verified'
      );
      if (!stillVerified && isAdminUnlocked && firebaseUser?.emailVerified) {
        void updateDoc(doc(db, 'listings', docItem.listingId), {
          titleVerified: false,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      setListings((lPrev) => {
        const lNext = lPrev.map((l) =>
          l.id === docItem.listingId ? { ...l, titleVerified: stillVerified } : l
        );
        saveState(KEYS.listings, lNext);
        return lNext;
      });
      return next;
    });
    showToast('Title document deleted.');
  }

  // ---- Make an Offer / Negotiation Handlers ----
  async function handleSubmitOffer(payload: {
    listing: Listing;
    buyerName: string;
    buyerPhone: string;
    offerAmountNgn: number;
    paymentPlan: 'Outright' | 'Installment' | 'Rent';
    note: string;
  }) {
    const buyerUid = firebaseUser?.uid || 'guest_buyer';
    const newOffer: PriceOffer = {
      id: 'off_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      listingId: payload.listing.id,
      listingTitle: payload.listing.title,
      listingPrice: payload.listing.price,
      listingLocation: payload.listing.location,
      agentUid: payload.listing.assignedAgentUid,
      agentName: payload.listing.assignedAgentName,
      buyerUid,
      buyerName: payload.buyerName,
      buyerPhone: payload.buyerPhone,
      offerAmountNgn: payload.offerAmountNgn,
      paymentPlan: payload.paymentPlan,
      note: payload.note,
      status: 'Pending',
      time: new Date().toLocaleString(),
    };
    if (firebaseUser?.emailVerified) {
      try {
        await addDoc(collection(db, 'offers'), {
          listingId: newOffer.listingId,
          listingTitle: newOffer.listingTitle,
          listingPrice: newOffer.listingPrice,
          listingLocation: newOffer.listingLocation,
          ...(newOffer.agentUid ? { agentUid: newOffer.agentUid } : {}),
          ...(newOffer.agentName ? { agentName: newOffer.agentName } : {}),
          buyerUid,
          buyerName: newOffer.buyerName,
          buyerPhone: newOffer.buyerPhone,
          offerAmountNgn: newOffer.offerAmountNgn,
          paymentPlan: newOffer.paymentPlan,
          note: newOffer.note,
          status: 'Pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Offer local fallback:', err);
      }
    }
    setOffers((prev) => {
      const next = [newOffer, ...prev];
      saveState(KEYS.offers, next);
      return next;
    });
    void pushAppNotification({
      targetUid: payload.listing.assignedAgentUid || 'admin',
      targetRole: payload.listing.assignedAgentUid ? 'Agent' : 'Admin',
      category: 'alert',
      title: `New Offer: ₦${payload.offerAmountNgn.toLocaleString('en-NG')}`,
      body: `${payload.buyerName} submitted a ${payload.paymentPlan} offer on "${payload.listing.title}".`,
    });
    showToast(`Formal offer of ₦${payload.offerAmountNgn.toLocaleString('en-NG')} submitted!`);
  }

  async function handleRenewListing(item: Listing, days = 60) {
    const iso = new Date().toISOString();
    if (firebaseUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'listings', item.id), {
          renewedAt: iso,
          expiryDays: days,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Renew listing local fallback:', err);
      }
    }
    setListings((prev) => {
      const next = prev.map((l) =>
        l.id === item.id ? { ...l, renewedAt: iso, expiryDays: days } : l
      );
      saveState(KEYS.listings, next);
      return next;
    });
    showToast(`"${item.title}" renewed for ${days} days.`);
  }

  async function handleSubmitOwnerListing(payload: {
    ownerName: string;
    ownerPhone: string;
    category: string;
    title: string;
    price: string;
    location: string;
    description: string;
    titleNote: string;
    photos: string[];
  }): Promise<boolean> {
    if (!firebaseUser) {
      showToast('Please sign in first to submit your property.');
      return false;
    }
    const localRec: OwnerSubmission = {
      id: 'sub_' + Date.now(),
      ownerUid: firebaseUser.uid,
      ownerName: payload.ownerName,
      ownerPhone: payload.ownerPhone,
      category: payload.category,
      title: payload.title,
      price: payload.price,
      location: payload.location,
      description: payload.description,
      titleNote: payload.titleNote,
      photos: payload.photos,
      status: 'Pending',
      adminNote: '',
      time: new Date().toLocaleString(),
    };
    if (firebaseUser.emailVerified) {
      try {
        const ref = await addDoc(collection(db, 'ownerSubmissions'), {
          ownerUid: firebaseUser.uid,
          ownerName: payload.ownerName.slice(0, 120),
          ownerPhone: payload.ownerPhone.slice(0, 40),
          category: payload.category.slice(0, 60),
          title: payload.title.slice(0, 160),
          price: payload.price.slice(0, 60),
          location: payload.location.slice(0, 160),
          description: payload.description.slice(0, 4000),
          titleNote: payload.titleNote.slice(0, 400),
          photos: payload.photos.slice(0, 6),
          status: 'Pending',
          adminNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        localRec.id = ref.id;
      } catch (err) {
        console.warn('Owner submission local fallback:', err);
      }
    }
    setOwnerSubmissions((prev) => {
      const next = [localRec, ...prev.filter((s) => s.id !== localRec.id)];
      saveState(KEYS.ownerSubmissions, next);
      return next;
    });
    void pushAppNotification({
      targetUid: 'admin',
      targetEmail: ADMIN_EMAIL,
      targetRole: 'Admin',
      category: 'alert',
      title: 'New Owner Property Submission',
      body: `${payload.ownerName} submitted "${payload.title}" (${payload.price}) for review.`,
    });
    showToast('Property submitted! Admin will review and publish it shortly.');
    return true;
  }

  async function handleApproveOwnerSubmission(sub: OwnerSubmission, adminNote: string) {
    const iso = new Date().toISOString();
    const newListing: Listing = {
      id: 'lst_' + Date.now(),
      category: sub.category,
      title: sub.title,
      price: sub.price,
      location: sub.location,
      description: `${sub.description}${sub.titleNote ? `\n\nTitle/Papers: ${sub.titleNote}` : ''}`,
      photos: sub.photos || [],
      sold: false,
      postedByRole: 'Admin',
      renewedAt: iso,
      expiryDays: 60,
      createdByUid: firebaseUser?.uid || 'admin',
      createdAt: new Date().toLocaleString(),
    };
    if (firebaseUser?.emailVerified) {
      try {
        const docRef = await addDoc(collection(db, 'listings'), {
          category: newListing.category.slice(0, 60),
          title: newListing.title.slice(0, 160),
          price: newListing.price.slice(0, 60),
          location: newListing.location.slice(0, 160),
          description: newListing.description.slice(0, 4000),
          photos: newListing.photos.slice(0, 6),
          sold: false,
          postedByRole: 'Admin',
          renewedAt: iso,
          expiryDays: 60,
          createdByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        newListing.id = docRef.id;
        await updateDoc(doc(db, 'ownerSubmissions', sub.id), {
          status: 'Approved',
          adminNote: (adminNote || 'Approved and published to Explorer.').slice(0, 500),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Approve submission local fallback:', err);
      }
    }
    setListings((prev) => {
      const next = [newListing, ...prev.filter((l) => l.id !== newListing.id)];
      saveState(KEYS.listings, next);
      return next;
    });
    setOwnerSubmissions((prev) => {
      const next = prev.map((s) =>
        s.id === sub.id
          ? {
              ...s,
              status: 'Approved' as const,
              adminNote: adminNote || 'Approved and published to Explorer.',
            }
          : s
      );
      saveState(KEYS.ownerSubmissions, next);
      return next;
    });
    void pushAppNotification({
      targetUid: sub.ownerUid,
      targetRole: 'User',
      category: 'alert',
      title: 'Your Property Was Approved!',
      body: `"${sub.title}" is now live on the Yasheikh Express Explorer.`,
    });
    showToast(`Approved and published "${sub.title}"!`);
  }

  async function handleRejectOwnerSubmission(sub: OwnerSubmission, adminNote: string) {
    if (firebaseUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'ownerSubmissions', sub.id), {
          status: 'Rejected',
          adminNote: (adminNote || 'Needs clearer photos or ownership details.').slice(0, 500),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Reject submission local fallback:', err);
      }
    }
    setOwnerSubmissions((prev) => {
      const next = prev.map((s) =>
        s.id === sub.id
          ? {
              ...s,
              status: 'Rejected' as const,
              adminNote: adminNote || 'Needs clearer photos or ownership details.',
            }
          : s
      );
      saveState(KEYS.ownerSubmissions, next);
      return next;
    });
    void pushAppNotification({
      targetUid: sub.ownerUid,
      targetRole: 'User',
      category: 'alert',
      title: 'Property Submission Update',
      body: `"${sub.title}" was not published yet. Check Admin note for details.`,
    });
    showToast(`Marked "${sub.title}" as Rejected.`);
  }

  async function handleDeleteOwnerSubmission(subId: string) {
    if (firebaseUser?.emailVerified) {
      try {
        await deleteDoc(doc(db, 'ownerSubmissions', subId));
      } catch (err) {
        console.warn('Delete submission local fallback:', err);
      }
    }
    setOwnerSubmissions((prev) => {
      const next = prev.filter((s) => s.id !== subId);
      saveState(KEYS.ownerSubmissions, next);
      return next;
    });
    showToast('Submission deleted.');
  }

  async function handleCreateDealMilestone(payload: {
    listingId?: string;
    listingTitle: string;
    buyerUid: string;
    buyerName: string;
    buyerPhone: string;
    agreedAmountNgn: number;
    note: string;
  }): Promise<boolean> {
    const rec: DealMilestone = {
      id: 'deal_' + Date.now(),
      listingId: payload.listingId,
      listingTitle: payload.listingTitle,
      buyerUid: payload.buyerUid,
      buyerName: payload.buyerName,
      buyerPhone: payload.buyerPhone,
      agreedAmountNgn: payload.agreedAmountNgn,
      stage: 'Offer Accepted',
      note: payload.note,
      time: new Date().toLocaleString(),
    };
    if (firebaseUser?.emailVerified) {
      try {
        const ref = await addDoc(collection(db, 'dealMilestones'), {
          ...(payload.listingId ? { listingId: payload.listingId } : {}),
          listingTitle: payload.listingTitle.slice(0, 160),
          buyerUid: payload.buyerUid.slice(0, 128),
          buyerName: payload.buyerName.slice(0, 120),
          buyerPhone: payload.buyerPhone.slice(0, 40),
          agreedAmountNgn: payload.agreedAmountNgn,
          stage: 'Offer Accepted',
          note: payload.note.slice(0, 1000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        rec.id = ref.id;
      } catch (err) {
        console.warn('Create deal local fallback:', err);
      }
    }
    setDealMilestones((prev) => {
      const next = [rec, ...prev.filter((d) => d.id !== rec.id)];
      saveState(KEYS.dealMilestones, next);
      return next;
    });
    showToast(`Deal milestone tracker started for "${payload.listingTitle}".`);
    return true;
  }

  async function handleUpdateDealStage(
    dealId: string,
    stage: DealMilestoneStage,
    note: string
  ) {
    if (firebaseUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'dealMilestones', dealId), {
          stage,
          note: note.slice(0, 1000),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Update deal stage local fallback:', err);
      }
    }
    const target = dealMilestones.find((d) => d.id === dealId);
    setDealMilestones((prev) => {
      const next = prev.map((d) => (d.id === dealId ? { ...d, stage, note } : d));
      saveState(KEYS.dealMilestones, next);
      return next;
    });
    if (target?.buyerUid) {
      void pushAppNotification({
        targetUid: target.buyerUid,
        targetRole: 'User',
        category: 'alert',
        title: `Deal Update: ${stage}`,
        body: `"${target.listingTitle}" moved to stage "${stage}".`,
      });
    }
    showToast(`Deal moved to "${stage}".`);
  }

  async function handleDeleteDealMilestone(dealId: string) {
    if (firebaseUser?.emailVerified) {
      try {
        await deleteDoc(doc(db, 'dealMilestones', dealId));
      } catch (err) {
        console.warn('Delete deal local fallback:', err);
      }
    }
    setDealMilestones((prev) => {
      const next = prev.filter((d) => d.id !== dealId);
      saveState(KEYS.dealMilestones, next);
      return next;
    });
    showToast('Deal tracker removed.');
  }

  async function handleOpenDispute(payload: {
    dealId?: string;
    listingTitle: string;
    openedByName: string;
    openedByPhone: string;
    reason: string;
    details: string;
  }): Promise<boolean> {
    if (!firebaseUser) {
      showToast('Please sign in first to submit a dispute ticket.');
      return false;
    }
    const rec: DisputeTicket = {
      id: 'disp_' + Date.now(),
      dealId: payload.dealId,
      listingTitle: payload.listingTitle,
      openedByUid: firebaseUser.uid,
      openedByName: payload.openedByName,
      openedByPhone: payload.openedByPhone,
      reason: payload.reason,
      details: payload.details,
      status: 'Open',
      resolutionNote: '',
      time: new Date().toLocaleString(),
    };
    if (firebaseUser.emailVerified) {
      try {
        const ref = await addDoc(collection(db, 'disputes'), {
          ...(payload.dealId ? { dealId: payload.dealId } : {}),
          listingTitle: payload.listingTitle.slice(0, 160),
          openedByUid: firebaseUser.uid,
          openedByName: payload.openedByName.slice(0, 120),
          openedByPhone: payload.openedByPhone.slice(0, 40),
          reason: payload.reason.slice(0, 160),
          details: payload.details.slice(0, 2000),
          status: 'Open',
          resolutionNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        rec.id = ref.id;
      } catch (err) {
        console.warn('Open dispute local fallback:', err);
      }
    }
    setDisputes((prev) => {
      const next = [rec, ...prev.filter((t) => t.id !== rec.id)];
      saveState(KEYS.disputes, next);
      return next;
    });
    void pushAppNotification({
      targetUid: 'admin',
      targetEmail: ADMIN_EMAIL,
      targetRole: 'Admin',
      category: 'alert',
      title: 'New Dispute Ticket Opened',
      body: `${payload.openedByName} opened a dispute on "${payload.listingTitle}" (${payload.reason}).`,
    });
    showToast('Dispute ticket submitted for Admin review.');
    return true;
  }

  async function handleUpdateDispute(
    disputeId: string,
    status: 'Open' | 'Under Review' | 'Resolved',
    resolutionNote: string
  ) {
    if (firebaseUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'disputes', disputeId), {
          status,
          resolutionNote: resolutionNote.slice(0, 1000),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Update dispute local fallback:', err);
      }
    }
    setDisputes((prev) => {
      const next = prev.map((t) =>
        t.id === disputeId ? { ...t, status, resolutionNote } : t
      );
      saveState(KEYS.disputes, next);
      return next;
    });
    showToast(`Dispute marked "${status}".`);
  }

  async function handleDeleteDispute(disputeId: string) {
    if (firebaseUser?.emailVerified) {
      try {
        await deleteDoc(doc(db, 'disputes', disputeId));
      } catch (err) {
        console.warn('Delete dispute local fallback:', err);
      }
    }
    setDisputes((prev) => {
      const next = prev.filter((t) => t.id !== disputeId);
      saveState(KEYS.disputes, next);
      return next;
    });
    showToast('Dispute ticket deleted.');
  }

  async function handleAwardReferralBonus(
    referral: ReferralRecord,
    tokens: number,
    nextStatus: 'Joined' | 'Deal Closed'
  ) {
    const existingWallet = tokenWallets.find((w) => w.uid === referral.referrerUid);
    const prevBal = existingWallet?.balance ?? 0;
    const prevIssued = existingWallet?.totalIssued ?? 0;
    const prevSpent = existingWallet?.totalSpent ?? 0;
    const refUser = users.find((u) => u.uid === referral.referrerUid);
    const targetName = refUser?.name || referral.referrerName || 'Referrer';
    const targetEmail = refUser?.email || '';

    const updatedWallet: TokenWallet = {
      id: referral.referrerUid,
      uid: referral.referrerUid,
      userName: targetName,
      userEmail: targetEmail,
      balance: prevBal + tokens,
      totalIssued: prevIssued + tokens,
      totalSpent: prevSpent,
      time: new Date().toLocaleString(),
    };
    const ledgerEntry: TokenLedgerEntry = {
      id: 'tl_' + Date.now(),
      uid: referral.referrerUid,
      userName: targetName,
      userEmail: targetEmail,
      type: 'Bonus',
      amount: tokens,
      unitPriceNgn: 0,
      note: `Referral reward (${referral.referredName} - ${nextStatus})`,
      issuedByUid: firebaseUser?.uid || 'admin',
      time: new Date().toLocaleString(),
    };

    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'referrals', referral.id), {
          status: nextStatus,
          rewardTokens: tokens,
          rewarded: true,
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'tokenWallets', referral.referrerUid), {
          uid: referral.referrerUid,
          userName: targetName.slice(0, 120),
          userEmail: targetEmail.slice(0, 160),
          balance: updatedWallet.balance,
          totalIssued: updatedWallet.totalIssued,
          totalSpent: updatedWallet.totalSpent,
          updatedAt: serverTimestamp(),
        });
        await addDoc(collection(db, 'tokenLedger'), {
          uid: referral.referrerUid,
          userName: targetName.slice(0, 120),
          userEmail: targetEmail.slice(0, 160),
          type: 'Bonus',
          amount: tokens,
          unitPriceNgn: 0,
          note: ledgerEntry.note.slice(0, 300),
          issuedByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Award referral bonus local fallback:', err);
      }
    }

    setReferrals((prev) => {
      const next = prev.map((r) =>
        r.id === referral.id
          ? { ...r, status: nextStatus, rewardTokens: tokens, rewarded: true }
          : r
      );
      saveState(KEYS.referrals, next);
      return next;
    });
    setTokenWallets((prev) => {
      const next = [updatedWallet, ...prev.filter((w) => w.uid !== referral.referrerUid)];
      saveState(KEYS.tokenWallets, next);
      return next;
    });
    setTokenLedger((prev) => {
      const next = [ledgerEntry, ...prev];
      saveState(KEYS.tokenLedger, next);
      return next;
    });
    void pushAppNotification({
      targetUid: referral.referrerUid,
      targetRole: 'User',
      category: 'alert',
      title: `Referral Bonus: +${tokens} Token(s)!`,
      body: `You earned ${tokens} YasheikhExpress Token(s) for referring ${referral.referredName} (${nextStatus}).`,
    });
    showToast(`Awarded +${tokens} token(s) to ${targetName}!`);
  }

  async function handleRespondOffer(
    offer: PriceOffer,
    status: 'Accepted' | 'Countered' | 'Rejected',
    counterAmountNgn?: number,
    responseNote?: string
  ) {
    if (firebaseUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'offers', offer.id), {
          status,
          ...(status === 'Countered' && counterAmountNgn ? { counterAmountNgn } : {}),
          ...(responseNote ? { responseNote: responseNote.slice(0, 500) } : {}),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Respond offer local fallback:', err);
      }
    }
    setOffers((prev) => {
      const next = prev.map((o) =>
        o.id === offer.id
          ? {
              ...o,
              status,
              counterAmountNgn: status === 'Countered' ? counterAmountNgn : o.counterAmountNgn,
              responseNote: responseNote ?? o.responseNote,
            }
          : o
      );
      saveState(KEYS.offers, next);
      return next;
    });
    void pushAppNotification({
      targetUid: offer.buyerUid,
      targetRole: 'User',
      category: 'alert',
      title: `Offer ${status}: ${offer.listingTitle.slice(0, 50)}`,
      body:
        status === 'Countered' && counterAmountNgn
          ? `Counter-offer received: ₦${counterAmountNgn.toLocaleString('en-NG')}. ${responseNote || ''}`
          : `Your offer of ₦${offer.offerAmountNgn.toLocaleString('en-NG')} was ${status.toLowerCase()}.`,
    });
    showToast(`Offer marked ${status}.`);
  }

  async function handleBuyerOfferAction(
    offer: PriceOffer,
    status: 'Accepted' | 'Withdrawn'
  ) {
    if (firebaseUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'offers', offer.id), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Buyer offer action fallback:', err);
      }
    }
    setOffers((prev) => {
      const next = prev.map((o) => (o.id === offer.id ? { ...o, status } : o));
      saveState(KEYS.offers, next);
      return next;
    });
    showToast(status === 'Accepted' ? 'Counter-offer accepted! Proceed to payment or chat.' : 'Offer withdrawn.');
  }

  // ---- Digital Agreements Handlers ----
  async function handleSaveAgreement(record: Omit<AgreementRecord, 'id' | 'time'>) {
    const fullRec: AgreementRecord = {
      ...record,
      id: 'agr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      time: new Date().toLocaleString(),
    };
    if (firebaseUser?.emailVerified) {
      try {
        await addDoc(collection(db, 'agreements'), {
          ...record,
          ...(record.listingId ? { listingId: record.listingId } : { listingId: '' }),
          ...(record.endDate ? { endDate: record.endDate } : {}),
          ...(record.rentCycle ? { rentCycle: record.rentCycle } : {}),
          ...(record.titleRef ? { titleRef: record.titleRef } : {}),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Agreement save local fallback:', err);
      }
    }
    setAgreements((prev) => {
      const next = [fullRec, ...prev];
      saveState(KEYS.agreements, next);
      return next;
    });
    showToast(`Agreement ${fullRec.refCode} saved to records.`);
  }

  async function handleDeleteAgreement(id: string) {
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await deleteDoc(doc(db, 'agreements', id));
      } catch (err) {
        console.warn('Agreement delete local fallback:', err);
      }
    }
    setAgreements((prev) => {
      const next = prev.filter((a) => a.id !== id);
      saveState(KEYS.agreements, next);
      return next;
    });
    showToast('Agreement deleted.');
  }

  // ---- Agent Commission Payouts Handlers ----
  async function handleCreatePayout(payload: {
    agentUid: string;
    agentName: string;
    amountNgn: number;
    method: string;
    accountInfo: string;
    reference: string;
    note: string;
    status: 'Pending' | 'Paid';
  }) {
    if (!isAdminUnlocked) return;
    const rec: CommissionPayout = {
      id: 'pay_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      ...payload,
      recordedByUid: firebaseUser?.uid || 'admin',
      time: new Date().toLocaleString(),
    };
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await addDoc(collection(db, 'commissionPayouts'), {
          ...payload,
          recordedByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Payout local fallback:', err);
      }
    }
    setCommissionPayouts((prev) => {
      const next = [rec, ...prev];
      saveState(KEYS.commissionPayouts, next);
      return next;
    });
    void pushAppNotification({
      targetUid: payload.agentUid,
      targetRole: 'Agent',
      category: 'payment',
      title: `Commission Payout ${payload.status}: ₦${payload.amountNgn.toLocaleString('en-NG')}`,
      body: `${payload.method}${payload.reference ? ` • Ref: ${payload.reference}` : ''}`,
    });
    showToast(`Payout of ₦${payload.amountNgn.toLocaleString('en-NG')} recorded for ${payload.agentName}.`);
  }

  async function handleMarkPayoutStatus(payout: CommissionPayout, status: 'Pending' | 'Paid') {
    if (!isAdminUnlocked) return;
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'commissionPayouts', payout.id), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Payout status local fallback:', err);
      }
    }
    setCommissionPayouts((prev) => {
      const next = prev.map((p) => (p.id === payout.id ? { ...p, status } : p));
      saveState(KEYS.commissionPayouts, next);
      return next;
    });
    showToast(`Payout marked ${status}.`);
  }

  async function handleDeletePayout(payout: CommissionPayout) {
    if (!isAdminUnlocked) return;
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await deleteDoc(doc(db, 'commissionPayouts', payout.id));
      } catch (err) {
        console.warn('Payout delete local fallback:', err);
      }
    }
    setCommissionPayouts((prev) => {
      const next = prev.filter((p) => p.id !== payout.id);
      saveState(KEYS.commissionPayouts, next);
      return next;
    });
    showToast('Payout record deleted.');
  }

  function exportPayoutsCsv() {
    downloadCsv(
      'yasheikh-agent-payouts.csv',
      ['Agent', 'Amount (NGN)', 'Status', 'Method', 'Account', 'Reference', 'Note', 'Date'],
      commissionPayouts.map((p) => [
        p.agentName,
        p.amountNgn,
        p.status,
        p.method,
        p.accountInfo,
        p.reference,
        p.note,
        p.time,
      ])
    );
    showToast('Exported agent payouts CSV.');
  }

  // ---- Bulk CSV Listing Import Handler ----
  async function handleBulkImportRows(rows: BulkImportRow[]) {
    if (!isAdminUnlocked || rows.length === 0) return;
    const isVerifiedAdmin = Boolean(
      firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified
    );
    const created: Listing[] = [];
    for (const row of rows) {
      const preset = MAIDUGURI_AREA_PRESETS.find((a) =>
        row.location.toLowerCase().includes(a.label.toLowerCase())
      );
      const videoUrlClean = row.videoUrl && isSafeHttpUrl(row.videoUrl) ? row.videoUrl : '';
      const newItem: Listing = {
        id: 'lst_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        category: row.category,
        title: row.title,
        price: row.price,
        location: row.location,
        description: row.description,
        photos: [],
        featured: Boolean(row.featured),
        ...(videoUrlClean ? { videoUrl: videoUrlClean } : {}),
        ...(preset ? { lat: preset.lat, lng: preset.lng } : {}),
        ...(row.brand ? { brand: row.brand } : {}),
        ...(row.sizes?.length ? { sizes: row.sizes } : {}),
        ...(row.colors?.length ? { colors: row.colors } : {}),
        sold: false,
        createdAt: new Date().toLocaleString(),
      };
      if (isVerifiedAdmin && firebaseUser) {
        try {
          await addDoc(collection(db, 'listings'), {
            category: newItem.category,
            title: newItem.title,
            price: newItem.price,
            location: newItem.location,
            description: newItem.description,
            photos: [],
            featured: Boolean(row.featured),
            ...(videoUrlClean ? { videoUrl: videoUrlClean } : {}),
            ...(preset ? { lat: preset.lat, lng: preset.lng } : {}),
            ...(row.brand ? { brand: row.brand } : {}),
            ...(row.sizes?.length ? { sizes: row.sizes } : {}),
            ...(row.colors?.length ? { colors: row.colors } : {}),
            sold: false,
            createdByUid: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Bulk import Firestore fallback:', err);
        }
      }
      created.push(newItem);
    }
    setListings((prev) => {
      const next = [...created, ...prev];
      saveState(KEYS.listings, next);
      return next;
    });
    showToast(`Imported ${created.length} listing${created.length === 1 ? '' : 's'} into the Explorer!`);
  }

  async function handleStartOnlineCheckout(e: React.FormEvent) {
    e.preventDefault();
    setCheckoutBusy(true);
    setCheckoutNotice(null);
    setCheckoutUrl(null);
    try {
      const amountNgn = Number(checkoutAmount.replace(/[^0-9.]/g, ''));
      const res = await fetch('/api/payments/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: checkoutProvider,
          email: checkoutEmail.trim() || firebaseUser?.email || '',
          amountNgn,
          payerName: checkoutName.trim() || firebaseUser?.displayName || 'Customer',
          purpose: checkoutPurpose,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        authorizationUrl?: string;
        reference?: string;
        error?: string;
      };
      if (!res.ok) {
        setCheckoutNotice(
          data.error ||
            'Online checkout is not configured yet. Please use Opay / Moniepoint transfer above.'
        );
        return;
      }
      const refCode = data.reference || `YSX-${Date.now()}`;
      const gwLabel: 'Paystack' | 'Flutterwave' =
        checkoutProvider === 'flutterwave' ? 'Flutterwave' : 'Paystack';
      const notice: PaymentNotice = {
        id: 'pay_' + Date.now(),
        uid: firebaseUser?.uid,
        type: checkoutPurpose,
        payer: `${checkoutName.trim() || 'Customer'} (${checkoutEmail.trim()})`,
        amount: `₦${Math.round(amountNgn).toLocaleString('en-NG')} via ${gwLabel}`,
        receipt: `${gwLabel} Ref: ${refCode}`,
        status: 'Pending',
        paidAmount: amountNgn,
        gateway: gwLabel,
        reference: refCode,
        time: new Date().toLocaleString(),
      };
      if (firebaseUser?.emailVerified) {
        try {
          await addDoc(collection(db, 'payments'), {
            uid: firebaseUser.uid,
            type: notice.type,
            payer: notice.payer,
            amount: notice.amount,
            receipt: notice.receipt,
            status: 'Pending',
            paidAmount: amountNgn,
            gateway: gwLabel,
            reference: refCode,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Could not log checkout reference:', err);
        }
      } else {
        const next = [notice, ...payments];
        setPayments(next);
        saveState(KEYS.payments, next);
      }
      if (data.authorizationUrl) {
        setCheckoutUrl(data.authorizationUrl);
        setCheckoutNotice(`Checkout session ready (Ref: ${refCode}). Click the link below to complete payment securely.`);
      } else {
        setCheckoutNotice(`Checkout initialized (Ref: ${refCode}).`);
      }
    } catch {
      setCheckoutNotice('Network error while connecting to payment gateway. Please try manual transfer above.');
    } finally {
      setCheckoutBusy(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!detailItem) return;
    if (!firebaseUser) {
      showToast('Please sign in with Google first to post a buyer review.');
      setActiveModal('authModal');
      return;
    }
    const cleanComment = reviewComment.trim();
    if (!cleanComment) {
      showToast('Please write a brief review comment.');
      return;
    }
    setReviewBusy(true);
    const authorName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Buyer';
    const rec: ListingReview = {
      id: 'rev_' + Date.now(),
      listingId: detailItem.id,
      listingTitle: detailItem.title,
      agentUid: detailItem.assignedAgentUid,
      uid: firebaseUser.uid,
      authorName,
      rating: Math.max(1, Math.min(5, reviewRating)),
      comment: cleanComment.slice(0, 600),
      time: new Date().toLocaleString(),
    };
    try {
      if (firebaseUser.emailVerified) {
        await addDoc(collection(db, 'reviews'), {
          listingId: rec.listingId,
          listingTitle: rec.listingTitle,
          ...(rec.agentUid ? { agentUid: rec.agentUid } : {}),
          uid: firebaseUser.uid,
          authorName: rec.authorName,
          rating: rec.rating,
          comment: rec.comment,
          createdAt: serverTimestamp(),
        });
      } else {
        const next = [rec, ...reviews];
        setReviews(next);
        saveState(KEYS.reviews, next);
      }
      setReviewComment('');
      setReviewRating(5);
      showToast('Review posted! Thank you for your feedback.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'reviews');
      showToast('Could not submit review.');
    } finally {
      setReviewBusy(false);
    }
  }

  async function deleteReview(id: string) {
    if (firebaseUser?.emailVerified) {
      try {
        await deleteDoc(doc(db, 'reviews', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `reviews/${id}`);
        showToast('Could not delete review.');
        return;
      }
    }
    const next = reviews.filter((r) => r.id !== id);
    setReviews(next);
    saveState(KEYS.reviews, next);
    setConfirmDeleteReviewId(null);
    showToast('Review deleted.');
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!detailItem) return;
    if (!firebaseUser) {
      showToast('Please sign in with Google first to report a listing.');
      setActiveModal('authModal');
      return;
    }
    setReportBusy(true);
    const reporterName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Buyer';
    const rec: ListingReport = {
      id: 'rep_' + Date.now(),
      listingId: detailItem.id,
      listingTitle: detailItem.title,
      uid: firebaseUser.uid,
      reporterName,
      reason: reportReason,
      details: reportDetails.trim().slice(0, 600),
      status: 'Open',
      time: new Date().toLocaleString(),
    };
    try {
      if (firebaseUser.emailVerified) {
        await addDoc(collection(db, 'reports'), {
          listingId: rec.listingId,
          listingTitle: rec.listingTitle,
          uid: firebaseUser.uid,
          reporterName: rec.reporterName,
          reason: rec.reason,
          details: rec.details,
          status: 'Open',
          createdAt: serverTimestamp(),
        });
      } else {
        const next = [rec, ...reports];
        setReports(next);
        saveState(KEYS.reports, next);
      }
      setReportDetails('');
      setShowReportForm(false);
      showToast('Report submitted to Admin Room for review.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'reports');
      showToast('Could not submit report.');
    } finally {
      setReportBusy(false);
    }
  }

  async function updateReportStatus(id: string, status: 'Open' | 'Dismissed' | 'Resolved') {
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'reports', id), { status, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `reports/${id}`);
        showToast('Could not update report status.');
        return;
      }
    }
    const next = reports.map((r) => (r.id === id ? { ...r, status } : r));
    setReports(next);
    saveState(KEYS.reports, next);
    showToast(`Report marked as ${status}.`);
  }

  async function deleteReport(id: string) {
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await deleteDoc(doc(db, 'reports', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `reports/${id}`);
        showToast('Could not delete report.');
        return;
      }
    }
    const next = reports.filter((r) => r.id !== id);
    setReports(next);
    saveState(KEYS.reports, next);
    setConfirmDeleteReportId(null);
    showToast('Report permanently deleted.');
  }

  function exportAdminCsv(kind: 'listings' | 'payments' | 'users' | 'agents' | 'activities') {
    const stamp = new Date().toISOString().slice(0, 10);
    if (kind === 'listings') {
      downloadCsv(
        `yasheikh-listings-${stamp}.csv`,
        ['ID', 'Category', 'Title', 'Price', 'Location', 'Status', 'Agent', 'Posted Role', 'Created At'],
        listings.map((l) => [
          l.id,
          l.category,
          l.title,
          l.price,
          l.location,
          l.sold ? 'SOLD' : 'Available',
          l.assignedAgentName || 'Admin',
          l.postedByRole || 'Admin',
          l.createdAt,
        ])
      );
    } else if (kind === 'payments') {
      downloadCsv(
        `yasheikh-payments-${stamp}.csv`,
        ['ID', 'Type', 'Payer', 'Amount Note', 'Status', 'Gateway', 'Target Total (NGN)', 'Paid Amount (NGN)', 'Remaining (NGN)', 'Receipt', 'Reference', 'Time'],
        payments.map((p) => {
          const target = typeof p.targetTotal === 'number' ? p.targetTotal : '';
          const paid = typeof p.paidAmount === 'number' ? p.paidAmount : '';
          const remaining =
            typeof p.targetTotal === 'number' && typeof p.paidAmount === 'number'
              ? Math.max(0, p.targetTotal - p.paidAmount)
              : '';
          return [
            p.id,
            p.type,
            p.payer,
            p.amount,
            p.status || 'Pending',
            p.gateway || 'Manual',
            target,
            paid,
            remaining,
            p.receipt,
            p.reference || '',
            p.time,
          ];
        })
      );
    } else if (kind === 'users') {
      downloadCsv(
        `yasheikh-users-${stamp}.csv`,
        ['ID', 'Name', 'Email', 'Phone', 'Provider', 'Status', 'Time'],
        users.map((u) => [u.id, u.name, u.email, u.phone, u.provider, u.status, u.time])
      );
    } else if (kind === 'agents') {
      downloadCsv(
        `yasheikh-agents-${stamp}.csv`,
        ['ID', 'Name', 'Phone', 'Area', 'Status', 'Notes', 'Time'],
        agents.map((a) => [a.id, a.name, a.phone, a.area, a.status, a.notes, a.time])
      );
    } else {
      downloadCsv(
        `yasheikh-activity-${stamp}.csv`,
        ['ID', 'Agent', 'Action', 'Summary', 'Listing ID', 'Time'],
        agentActivities.map((act) => [act.id, act.agentName, act.action, act.summary, act.listingId || '', act.time])
      );
    }
    showToast(`Exported ${kind} CSV for Excel / bookkeeping.`);
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    const user: UserRegistration = {
      id: 'usr_' + Date.now(),
      uid: firebaseUser?.uid,
      provider: 'Gmail / Form',
      name: regName.trim(),
      phone: regPhone.trim(),
      email: regEmail.trim(),
      status: 'Pending',
      time: new Date().toLocaleString(),
    };

    if (firebaseUser?.emailVerified) {
      try {
        await setDoc(doc(db, 'users', firebaseUser.uid), {
          uid: firebaseUser.uid,
          provider: user.provider,
          name: user.name,
          phone: user.phone,
          email: user.email,
          status: 'Pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
      }
    } else {
      const next = [user, ...users];
      setUsers(next);
      saveState(KEYS.users, next);
    }

    setAuthNoticeText(
      `Registration saved for ${user.email}! Pending Admin review (${ADMIN_EMAIL}).`
    );
    setRegName('');
    setRegPhone('');
    setRegEmail('');
  }

  function socialLoginFallback(provider: string) {
    if (provider === 'Google') {
      void handleGoogleAuthFlow().catch((err) => {
        setAuthNoticeText(err instanceof Error ? err.message : 'Google Sign-In failed.');
      });
      return;
    }
    const entry: UserRegistration = {
      id: 'usr_' + Date.now(),
      provider,
      name: `${provider} User`,
      phone: 'Pending',
      email: `connected-via-${provider.toLowerCase()}`,
      status: 'Pending',
      time: new Date().toLocaleString(),
    };
    const next = [entry, ...users];
    setUsers(next);
    saveState(KEYS.users, next);
    setAuthNoticeText(`${provider} connection saved and sent to Admin Room (${ADMIN_EMAIL}).`);
  }

  async function updateUserStatus(id: string, status: 'Accepted' | 'Rejected') {
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'users', id), {
          status,
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${id}`);
      }
    }
    const next = users.map((u) => (u.id === id ? { ...u, status } : u));
    setUsers(next);
    saveState(KEYS.users, next);
  }

  async function handlePaymentSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPayUploading(true);
    setPayNoticeHtml(null);

    let receiptUrl: string | undefined;
    let receiptData: string | undefined;
    let receiptMime: string | undefined;
    let uploadModeNote = '';

    try {
      if (payReceiptFile) {
        receiptMime = payReceiptFile.type || 'application/octet-stream';
        if (firebaseUser?.emailVerified) {
          try {
            const uploaded = await uploadReceiptToStorage(payReceiptFile, firebaseUser.uid);
            receiptUrl = uploaded.url;
            receiptMime = uploaded.mime;
            uploadModeNote = ' Receipt uploaded to cloud storage.';
          } catch (storageErr) {
            console.warn('Cloud Storage upload unavailable, using compressed preview fallback:', storageErr);
          }
        }
        if (!receiptUrl && payReceiptFile.type.startsWith('image/')) {
          const compressed = await compressPhotoFile(payReceiptFile);
          if (compressed && compressed.length <= 120000) {
            receiptData = compressed;
            receiptMime = 'image/jpeg';
            uploadModeNote = ' Receipt preview attached for Admin review.';
          }
        } else if (!receiptUrl) {
          uploadModeNote = ' Receipt filename logged (enable Cloud Storage rules for PDF file hosting).';
        }
      }

      const parsedTarget = Number(payTargetTotal.replace(/[^0-9.]/g, ''));
      const parsedPaid = Number(payPaidAmount.replace(/[^0-9.]/g, ''));
      const hasTarget = Number.isFinite(parsedTarget) && parsedTarget > 0;
      const hasPaid = Number.isFinite(parsedPaid) && parsedPaid > 0;

      const notice: PaymentNotice = {
        id: 'pay_' + Date.now(),
        uid: firebaseUser?.uid,
        type: payType,
        payer: payPayer.trim(),
        amount: payAmount.trim(),
        receipt: payReceiptFile ? payReceiptFile.name : 'None',
        status: 'Pending',
        gateway: 'Manual',
        ...(hasTarget ? { targetTotal: parsedTarget } : {}),
        ...(hasPaid ? { paidAmount: parsedPaid } : {}),
        ...(receiptUrl ? { receiptUrl } : {}),
        ...(receiptData ? { receiptData } : {}),
        ...(receiptMime ? { receiptMime } : {}),
        time: new Date().toLocaleString(),
      };

      if (firebaseUser?.emailVerified) {
        try {
          await addDoc(collection(db, 'payments'), {
            uid: firebaseUser.uid,
            type: notice.type,
            payer: notice.payer,
            amount: notice.amount,
            receipt: notice.receipt,
            status: 'Pending',
            gateway: 'Manual',
            ...(hasTarget ? { targetTotal: parsedTarget } : {}),
            ...(hasPaid ? { paidAmount: parsedPaid } : {}),
            ...(receiptUrl ? { receiptUrl } : {}),
            ...(receiptData ? { receiptData } : {}),
            ...(receiptMime ? { receiptMime } : {}),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'payments');
        }
      } else {
        const next = [notice, ...payments];
        setPayments(next);
        saveState(KEYS.payments, next);
      }

      setPayNoticeHtml(
        `Payment notice saved for Admin Room (${notice.payer} - ${notice.amount}).${uploadModeNote}`
      );
      setPayPayer('');
      setPayAmount('');
      setPayTargetTotal('');
      setPayPaidAmount('');
      setPayReceiptFile(null);
    } finally {
      setPayUploading(false);
    }
  }

  async function handleAgentApply(e: React.FormEvent) {
    e.preventDefault();
    let photoUrl: string | undefined;
    if (agentPhotoFile && agentPhotoFile.type.startsWith('image/')) {
      if (firebaseUser?.emailVerified) {
        try {
          photoUrl = await uploadAgentPhotoToStorage(agentPhotoFile, firebaseUser.uid);
        } catch (storageErr) {
          console.warn('Agent photo Storage fallback to compressed preview:', storageErr);
        }
      }
      if (!photoUrl) {
        const compressed = await compressPhotoFile(agentPhotoFile);
        if (compressed && compressed.length <= 180000) {
          photoUrl = compressed;
        }
      }
    }

    let kycDocUrl: string | undefined;
    let kycDocData: string | undefined;
    let kycDocName: string | undefined;
    if (agentKycFile) {
      kycDocName = agentKycFile.name.slice(0, 140);
      if (firebaseUser?.emailVerified) {
        try {
          const uploaded = await uploadAgentKycToStorage(agentKycFile, firebaseUser.uid);
          kycDocUrl = uploaded.url;
          kycDocName = uploaded.name.slice(0, 140);
        } catch (storageErr) {
          console.warn('Agent KYC Storage fallback:', storageErr);
        }
      }
      if (!kycDocUrl && agentKycFile.type.startsWith('image/')) {
        const compressed = await compressPhotoFile(agentKycFile);
        if (compressed && compressed.length <= 180000) {
          kycDocData = compressed;
        }
      }
    }
    const hasKycDoc = Boolean(kycDocUrl || kycDocData);

    const agent: AgentApplication = {
      id: 'agt_' + Date.now(),
      uid: firebaseUser?.uid,
      name: agentName.trim(),
      phone: agentPhone.trim(),
      area: agentArea.trim(),
      notes: agentNotes.trim(),
      ...(photoUrl ? { photoUrl } : {}),
      ...(hasKycDoc ? { kycIdType: agentKycIdType, kycDocName } : {}),
      ...(kycDocUrl ? { kycDocUrl } : {}),
      ...(kycDocData ? { kycDocData } : {}),
      kycStatus: hasKycDoc ? 'Pending' : 'Not Submitted',
      verifiedBadge: false,
      status: 'Pending',
      time: new Date().toLocaleString(),
    };

    if (firebaseUser?.emailVerified) {
      try {
        await addDoc(collection(db, 'agents'), {
          uid: firebaseUser.uid,
          name: agent.name,
          phone: agent.phone,
          area: agent.area,
          notes: agent.notes,
          ...(photoUrl ? { photoUrl } : {}),
          ...(hasKycDoc ? { kycIdType: agentKycIdType, kycDocName } : {}),
          ...(kycDocUrl ? { kycDocUrl } : {}),
          ...(kycDocData ? { kycDocData } : {}),
          kycStatus: hasKycDoc ? 'Pending' : 'Not Submitted',
          verifiedBadge: false,
          status: 'Pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'agents');
      }
    } else {
      const next = [agent, ...agents];
      setAgents(next);
      saveState(KEYS.agents, next);
    }

    setAgentNoticeText(`Application submitted for ${agent.name}! Sent to Admin Room.`);
    setAgentName('');
    setAgentPhone('');
    setAgentArea('');
    setAgentNotes('');
    setAgentPhotoFile(null);
    setAgentKycFile(null);
  }

  async function updateAgentStatus(id: string, status: 'Accepted' | 'Rejected') {
    const target = agents.find((a) => a.id === id);
    const targetUid = (target?.uid || id).trim();
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'agents', id), {
          status,
          updatedAt: serverTimestamp(),
        });
        if (target && targetUid) {
          if (status === 'Accepted') {
            await setDoc(doc(db, 'approvedAgents', targetUid), {
              uid: targetUid,
              name: target.name.slice(0, 120),
              phone: target.phone.slice(0, 40),
              area: target.area.slice(0, 160),
              approvedByUid: firebaseUser.uid,
              createdAt: serverTimestamp(),
            });
          } else {
            try {
              await deleteDoc(doc(db, 'approvedAgents', targetUid));
            } catch {
              // Doc may not exist if agent was never accepted
            }
          }
        }
        if (target && targetUid) {
          await logAgentActivity({
            agentUid: targetUid,
            agentName: target.name,
            action: status === 'Accepted' ? 'Agent Accepted' : 'Agent Rejected',
            summary:
              status === 'Accepted'
                ? `${target.name} was accepted by Admin and unlocked Agent Dashboard.`
                : `${target.name} application was rejected by Admin.`,
          });
        }
        showToast(
          status === 'Accepted'
            ? `${target?.name || 'Agent'} accepted — Agent Dashboard unlocked!`
            : `${target?.name || 'Agent'} rejected.`
        );
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `agents/${id}`);
      }
    }
    const next = agents.map((a) => (a.id === id ? { ...a, status } : a));
    setAgents(next);
    saveState(KEYS.agents, next);
    if (target && targetUid) {
      await logAgentActivity({
        agentUid: targetUid,
        agentName: target.name,
        action: status === 'Accepted' ? 'Agent Accepted' : 'Agent Rejected',
        summary:
          status === 'Accepted'
            ? `${target.name} was accepted by Admin and unlocked Agent Dashboard.`
            : `${target.name} application was rejected by Admin.`,
      });
      const agentUser = users.find((u) => u.uid === targetUid);
      void pushAppNotification({
        targetUid,
        targetEmail: agentUser?.email,
        targetRole: 'Agent',
        category: 'agent',
        title: status === 'Accepted' ? 'Agent Application Approved' : 'Agent Application Update',
        body:
          status === 'Accepted'
            ? `Congratulations ${target.name}! Your private Agent Dashboard is now unlocked.`
            : `Your agent application status was updated to ${status}.`,
      });
    }
    showToast(
      status === 'Accepted'
        ? `${target?.name || 'Agent'} accepted — Agent Dashboard unlocked!`
        : `${target?.name || 'Agent'} rejected.`
    );
  }

  async function deleteAgentPermanently(id: string) {
    const target = agents.find((a) => a.id === id);
    const targetUid = (target?.uid || id).trim();
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await deleteDoc(doc(db, 'agents', id));
        if (targetUid) {
          try {
            await deleteDoc(doc(db, 'approvedAgents', targetUid));
          } catch {
            // Approved doc may not exist if agent was never accepted
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `agents/${id}`);
        showToast('Could not delete agent from database. Check admin sign-in.');
        return;
      }
    }
    const next = agents.filter((a) => a.id !== id);
    setAgents(next);
    saveState(KEYS.agents, next);
    setConfirmDeleteAgentId(null);
    if (viewingAgentUid && (viewingAgentUid === targetUid || viewingAgentUid === id)) {
      const fallback = next.find((a) => a.status === 'Accepted') || next[0] || null;
      setViewingAgentUid(fallback ? fallback.uid || fallback.id : null);
    }
    if (adminActivityAgentFilter === targetUid || adminActivityAgentFilter === id) {
      setAdminActivityAgentFilter('all');
    }
    showToast(`${target?.name || 'Agent'} permanently deleted.`);
  }

  async function deleteUserPermanently(id: string) {
    const target = users.find((u) => u.id === id);
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await deleteDoc(doc(db, 'users', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${id}`);
        showToast('Could not delete user from database. Check admin sign-in.');
        return;
      }
    }
    const next = users.filter((u) => u.id !== id);
    setUsers(next);
    saveState(KEYS.users, next);
    setConfirmDeleteUserId(null);
    showToast(`${target?.name || 'User'} permanently deleted.`);
  }

  async function deletePaymentPermanently(id: string) {
    const target = payments.find((p) => p.id === id);
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await deleteDoc(doc(db, 'payments', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `payments/${id}`);
        showToast('Could not delete payment from database. Check admin sign-in.');
        return;
      }
    }
    const next = payments.filter((p) => p.id !== id);
    setPayments(next);
    saveState(KEYS.payments, next);
    if (receiptPreview?.id === id) {
      setReceiptPreview(null);
    }
    setConfirmDeletePaymentId(null);
    showToast(`Payment notice for ${target?.payer || 'payer'} permanently deleted.`);
  }

  async function deleteActivityPermanently(id: string) {
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await deleteDoc(doc(db, 'agentActivities', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `agentActivities/${id}`);
        showToast('Could not delete activity from database. Check admin sign-in.');
        return;
      }
    }
    const next = agentActivities.filter((act) => act.id !== id);
    setAgentActivities(next);
    saveState(KEYS.agentActivities, next);
    setConfirmDeleteActivityId(null);
    showToast('Activity record permanently deleted.');
  }

  async function clearActivitiesPermanently(ids: string[]) {
    if (ids.length === 0) return;
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await Promise.all(ids.map((id) => deleteDoc(doc(db, 'agentActivities', id))));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, 'agentActivities');
        showToast('Could not clear all activity records. Check admin sign-in.');
        return;
      }
    }
    const idSet = new Set(ids);
    const next = agentActivities.filter((act) => !idSet.has(act.id));
    setAgentActivities(next);
    saveState(KEYS.agentActivities, next);
    setConfirmClearActivities(false);
    setConfirmDeleteActivityId(null);
    showToast(`${ids.length} activity ${ids.length === 1 ? 'record' : 'records'} permanently deleted.`);
  }

  async function issueTokenNumber() {
    const val = newTokenInput.trim();
    if (!val) return;
    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        await addDoc(collection(db, 'tokens'), {
          num: val,
          issuedByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'tokens');
      }
    } else {
      const nextLog = [{ num: val, time: new Date().toLocaleString() }, ...tokenLog];
      setTokenLog(nextLog);
      saveState(KEYS.tokenLog, nextLog);
    }
    setTokenCardNumber(val);
    saveState(KEYS.token, val);
    setNewTokenInput('');
    showToast(`Token ${val} issued.`);
  }

  async function sendUserChatMessage(e: React.FormEvent) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');

    if (firebaseUser?.emailVerified) {
      try {
        await addDoc(collection(db, 'chatMessages'), {
          sessionUid: firebaseUser.uid,
          authorUid: firebaseUser.uid,
          sender: 'User',
          text,
          createdAt: serverTimestamp(),
        });
        void pushAppNotification({
          targetUid: firebaseUser.uid,
          targetEmail: ADMIN_EMAIL,
          targetRole: 'Admin',
          category: 'chat',
          title: 'New Buyer Chat Message',
          body: `${firebaseUser.displayName || 'Buyer'}: ${text.slice(0, 140)}`,
        });
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'chatMessages');
      }
    }

    const next: ChatMessage[] = [
      ...chatMsgs,
      {
        authorUid: firebaseUser?.uid,
        sender: 'User',
        text,
        time: new Date().toLocaleTimeString(),
      },
    ];
    setChatMsgs(next);
    saveState(KEYS.chat, next);
  }

  async function sendAdminBubbleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdminUnlocked) return;
    const text = adminReplyInput.trim();
    if (!text) return;
    setAdminReplyInput('');

    if (firebaseUser && isAdminEmail(firebaseUser.email) && firebaseUser.emailVerified) {
      try {
        const targetUid = chatMsgs.find((m) => m.sessionUid)?.sessionUid || firebaseUser.uid;
        await addDoc(collection(db, 'chatMessages'), {
          sessionUid: targetUid,
          authorUid: firebaseUser.uid,
          sender: 'Admin',
          text,
          createdAt: serverTimestamp(),
        });
        void pushAppNotification({
          targetUid,
          targetRole: 'User',
          category: 'chat',
          title: 'Admin Replied in Live Chat',
          body: text.slice(0, 180),
        });
        showToast('Reply sent to user chat bubble.');
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'chatMessages');
      }
    }

    const next: ChatMessage[] = [
      ...chatMsgs,
      {
        authorUid: firebaseUser?.uid,
        sender: 'Admin',
        text,
        time: new Date().toLocaleTimeString(),
      },
    ];
    setChatMsgs(next);
    saveState(KEYS.chat, next);
    if (!chatOpen) setUnreadCount((c) => c + 1);
    const localTargetUid = chatMsgs.find((m) => m.sessionUid)?.sessionUid || 'guest';
    void pushAppNotification({
      targetUid: localTargetUid,
      targetRole: 'User',
      category: 'chat',
      title: 'Admin Replied in Live Chat',
      body: text.slice(0, 180),
    });
    showToast('Reply sent to user chat bubble.');
  }

  async function deleteChatBubbleMessage(msg: ChatMessage, fallbackIdx: number) {
    if (firebaseUser?.emailVerified && msg.id) {
      try {
        await deleteDoc(doc(db, 'chatMessages', msg.id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `chatMessages/${msg.id}`);
        showToast('You can only delete your own chat messages.');
        return;
      }
    }
    setChatMsgs((prev) => {
      const next = msg.id
        ? prev.filter((item) => item.id !== msg.id)
        : prev.filter((_, i) => i !== fallbackIdx);
      saveState(KEYS.chat, next);
      return next;
    });
    showToast('Chat message deleted.');
  }

  async function startVoiceCall() {
    try {
      voiceStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      setVoiceStatus('Microphone connected (WebRTC).');
    } catch {
      setVoiceStatus('Allow microphone permission to use voice call.');
    }
  }

  function stopVoiceCall() {
    if (voiceStreamRef.current) {
      voiceStreamRef.current.getTracks().forEach((t) => t.stop());
      voiceStreamRef.current = null;
    }
    setVoiceStatus('Call ended.');
  }

  // Admin password verification is handled server-side in AdminAuthModal via /api/admin/*

  const filteredListings = listings
    .filter((item) => {
      const matchCat =
        activeCategory === 'All' ||
        (activeCategory === 'Land and House'
          ? item.category === 'Land' || item.category === 'Houses for Sale'
          : item.category === activeCategory);
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'SOLD' && item.sold) ||
        (statusFilter === 'available' && !item.sold);
      const areaKey = areaFilter.toLowerCase().trim();
      const matchArea =
        areaFilter === 'All' ||
        item.location.toLowerCase().includes(areaKey.split(',')[0].trim());
      const minNum = Number(minPrice.replace(/[^\d.]/g, ''));
      const maxNum = Number(maxPrice.replace(/[^\d.]/g, ''));
      const itemPrice = parseListingPrice(item.price);
      const hasMin = minPrice.trim() !== '' && Number.isFinite(minNum) && minNum > 0;
      const hasMax = maxPrice.trim() !== '' && Number.isFinite(maxNum) && maxNum > 0;
      const matchMin = !hasMin || (itemPrice !== Number.MAX_SAFE_INTEGER && itemPrice >= minNum);
      const matchMax = !hasMax || (itemPrice !== Number.MAX_SAFE_INTEGER && itemPrice <= maxNum);
      const q = searchQuery.toLowerCase().trim();
      const hay = `${item.title} ${item.location} ${item.category} ${item.description} ${item.brand || ''} ${(item.sizes || []).join(' ')} ${(item.colors || []).join(' ')}`.toLowerCase();
      return matchCat && matchStatus && matchArea && matchMin && matchMax && (!q || hay.includes(q));
    })
    .slice()
    .sort((a, b) => {
      const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      if (featDiff !== 0) return featDiff;
      if (sortBy === 'price-asc') {
        return parseListingPrice(a.price) - parseListingPrice(b.price);
      }
      if (sortBy === 'price-desc') {
        return parseListingPrice(b.price) - parseListingPrice(a.price);
      }
      if (sortBy === 'nearest' && userCoords) {
        const da =
          typeof a.lat === 'number' && typeof a.lng === 'number'
            ? haversineKm(userCoords, { lat: a.lat, lng: a.lng })
            : Number.MAX_SAFE_INTEGER;
        const dbDist =
          typeof b.lat === 'number' && typeof b.lng === 'number'
            ? haversineKm(userCoords, { lat: b.lat, lng: b.lng })
            : Number.MAX_SAFE_INTEGER;
        return da - dbDist;
      }
      return 0;
    });

  const marketplaceHubData: MarketplaceHubDataProps = {
    searchQuery,
    onSearchChange: setSearchQuery,
    onSearchSubmit: () => {
      document.getElementById('explorerSection')?.scrollIntoView({ behavior: 'smooth' });
    },
    activeCategory,
    onSelectCategory: (cat, term) => {
      setActiveCategory(cat);
      if (typeof term === 'string') {
        setSearchQuery(term);
      }
    },
    onResetBrandFilter: () => {
      setActiveCategory('All');
      setSearchQuery('');
      document.getElementById('explorerSection')?.scrollIntoView({ behavior: 'smooth' });
    },
    onOpenMyOrders: () => {
      setProfileHubInitialSubView('orders');
      setActiveBottomTab('account');
      setProfileHubOpen(true);
    },
    onOpenWalletTab: (tab) => {
      if (firebaseUser) {
        setWalletModalTab(tab);
        setActiveModal('walletModal');
      } else {
        setActiveModal('authModal');
      }
    },
    onOpenPayment: () => setSimplePayOpen(true),
    onOpenRefundPolicy: () => {
      setLegalTab('refund');
      setLegalOpen(true);
    },
    onOpenMapMode: (mode) => {
      setMapMode(mode);
      setActiveModal('mapModal');
    },
    onToggleLiveGps: toggleLiveGps,
    isLiveGps,
    gpsAccuracy,
    listingPinsCount: filteredListings.length,
    onOpenInvest: () => setActiveModal('investModal'),
    onOpenAgentApply: () => setActiveModal('agentModal'),
    onOpenSellList: () => setOwnerSubmitOpen(true),
    onOpenExploreDeals: () => {
      document.getElementById('explorerSection')?.scrollIntoView({ behavior: 'smooth' });
    },
    onOpenAiAgent: () => {
      setAiAgentReplyTarget(null);
      setAiAgentDraftMsg('');
      setAiAgentListingCtx(null);
      setAiAgentMode('sourcing');
      setAiAgentOpen(true);
    },
    onOpenAbout: () => setActiveModal('aboutModal'),
    userUid: firebaseUser?.uid,
    tokenWallet: tokenWallets.find((w) => w.uid === firebaseUser?.uid),
    referrals,
    rentReminderCount: firebaseUser
      ? rentReminders.filter((r) => r.uid === firebaseUser.uid).length
      : 0,
    offerCount: firebaseUser
      ? offers.filter((o) => o.buyerUid === firebaseUser.uid).length
      : 0,
    dealCount: firebaseUser
      ? dealMilestones.filter((d) => d.buyerUid === firebaseUser.uid).length
      : 0,
    lang,
    onChangeLang: setLang,
  };

  return (
    <>
      {/* TOP GOOGLE MAPS QUOTA BANNER (TWO-TIER DEMO KEY PROTECTION) */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <div className="ysx-frame-shell">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[120] focus:rounded-lg focus:bg-[#0A3678] focus:px-4 focus:py-2 focus:text-sm focus:font-extrabold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        {/* OFFICIAL HEADER */}
        <header className="ysx-header">
        <div className="header-inner">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="brand-box cursor-pointer border-none bg-transparent p-0 text-left shrink-0"
            aria-label="Yasheikh Express Home"
          >
            <div className="overflow-hidden rounded-lg border border-white/15 shrink-0">
              <OfficialLogoSvg size={32} showWordmark={false} />
            </div>
            <span className="brand-title">Yasheikh Express</span>
          </button>

          <nav className="ysx-nav" aria-label="Primary Navigation">
            <button
              type="button"
              className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0 cursor-pointer"
              onClick={() => {
                setProfileHubInitialSubView('main');
                setActiveBottomTab('account');
                setProfileHubOpen(true);
              }}
            >
              {firebaseUser ? `${firebaseUser.email?.split('@')[0]?.slice(0, 12)}` : 'Sign In'}
            </button>
            <button
              type="button"
              className="hidden md:inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0 cursor-pointer"
              onClick={() => {
                setViewingAgentUid(null);
                setAgentDashOpen(true);
              }}
            >
              <Briefcase size={13} aria-hidden="true" />
              <span>Agent</span>
            </button>
            <button
              type="button"
              className="btn btn-orange btn-sm whitespace-nowrap shrink-0"
              style={{ padding: '0.36rem 0.65rem' }}
              onClick={() =>
                setActiveModal(isAdminUnlocked ? 'adminRoomModal' : 'adminAuthModal')
              }
            >
              <ShieldCheck size={13} aria-hidden="true" />
              <span>
                Admin<span className="hidden sm:inline"> Room</span>
              </span>
              {isAdminUnlocked && agents.filter((a) => a.status === 'Pending').length > 0 && (
                <span className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-extrabold text-[#0A3678] tabular-nums">
                  {agents.filter((a) => a.status === 'Pending').length}
                </span>
              )}
            </button>
            <button
              type="button"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 shrink-0 relative cursor-pointer"
              onClick={() => setNotifOpen(true)}
              aria-label={copy.notifications}
              title={copy.notifications}
            >
              <Bell size={14} aria-hidden="true" />
              {notifications.filter((n) => !n.read).length > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F37A16] px-1 text-[9px] font-extrabold text-white tabular-nums">
                  {notifications.filter((n) => !n.read).length}
                </span>
              )}
            </button>
            <button
              type="button"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 shrink-0 cursor-pointer"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? (
                <Sun size={14} aria-hidden="true" />
              ) : (
                <Moon size={14} aria-hidden="true" />
              )}
            </button>
            {!pwa.isInstalled && (
              <button
                type="button"
                className="hidden lg:inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0 cursor-pointer"
                onClick={() => void installPwa()}
              >
                {pwa.isIOS ? 'Install iOS' : 'Install App'}
              </button>
            )}
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="ysx-main">
        {gatewayReturnBanner && (
          <div
            role="status"
            className="ysx-section flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            <span>{gatewayReturnBanner}</span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setGatewayReturnBanner(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* FULL-SPACE PRODUCT EXPLORER (All secondary services live inside Menu & Account hubs) */}
        <section id="explorerSection" className="ysx-card ysx-section" style={{ marginBottom: '0.75rem' }}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                document.getElementById('explorerSection')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="relative flex min-w-[200px] flex-1 items-center"
            >
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 text-[var(--muted)]"
              />
              <input
                id="explorerTopSearch"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search houses, land, cars, electronics, food, fashion…"
                className="min-h-[40px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] py-2 pl-9 pr-8 text-sm text-[var(--heading)] outline-none transition-colors placeholder:text-[var(--muted)] focus:border-[var(--orange)]"
              />
              {searchQuery.trim() && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-[var(--muted)] hover:text-[var(--heading)]"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </form>
            <button
              type="button"
              onClick={() => {
                setAiAgentReplyTarget(null);
                setAiAgentDraftMsg('');
                setAiAgentMode('sourcing');
                setAiAgentOpen(true);
              }}
              className="btn btn-orange btn-sm whitespace-nowrap shrink-0"
              style={{ minHeight: 40 }}
              title="Search products & companies worldwide, draft replies, or write descriptions"
            >
              <Sparkles size={14} aria-hidden="true" />
              AI Agent
            </button>
          </div>
          <ShopCategoriesStrip
            activeCategory={activeCategory}
            onSelectCategory={(cat) => setActiveCategory(cat)}
          />
          <div className="section-head" style={{ marginBottom: quickBuyOpen ? '0.85rem' : '1rem' }}>
            <div className="flex items-baseline gap-2.5 min-w-0">
              <h1 className="m-0 font-extrabold text-[var(--heading)]" style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.15rem, 1.8vw, 1.45rem)', letterSpacing: '-0.015em' }}>
                Explore Listings
              </h1>
              <span className="text-xs font-medium text-[var(--muted)] tabular-nums whitespace-nowrap">
                {filteredListings.length} {filteredListings.length === 1 ? 'listing' : 'listings'}
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
              <button
                type="button"
                className={`btn btn-sm ${quickBuyOpen ? 'btn-orange' : 'btn-outline'}`}
                aria-expanded={quickBuyOpen}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                onClick={() => setQuickBuyOpen((prev) => !prev)}
              >
                <ShoppingBag size={13} aria-hidden="true" />
                Quick Buy
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                title="Receipt / Invoice"
                aria-label="Receipt / Invoice"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                onClick={() => {
                  setReceiptPrefill({ mode: 'Receipt' });
                  setReceiptGenOpen(true);
                }}
              >
                <Printer size={13} aria-hidden="true" />
                <span className="hidden sm:inline">Receipt</span>
              </button>
              <div
                role="group"
                aria-label="View mode"
                className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={explorerViewMode === 'grid'}
                  title="List View"
                  aria-label="List View"
                  onClick={() => setExplorerViewMode('grid')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    explorerViewMode === 'grid'
                      ? 'bg-[var(--card)] text-[var(--heading)] shadow-sm'
                      : 'bg-transparent text-[var(--muted)] hover:text-[var(--heading)]'
                  }`}
                >
                  <LayoutGrid size={13} aria-hidden="true" />
                  <span className="hidden sm:inline">List</span>
                </button>
                <button
                  type="button"
                  aria-pressed={explorerViewMode === 'map'}
                  title="Map View"
                  aria-label="Map View"
                  onClick={() => setExplorerViewMode('map')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    explorerViewMode === 'map'
                      ? 'bg-[var(--card)] text-[var(--heading)] shadow-sm'
                      : 'bg-transparent text-[var(--muted)] hover:text-[var(--heading)]'
                  }`}
                >
                  <MapIcon size={13} aria-hidden="true" />
                  <span className="hidden sm:inline">Map</span>
                </button>
              </div>
              {explorerViewMode === 'grid' && (
                <div
                  role="group"
                  aria-label="Choose listings columns"
                  className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] p-0.5"
                >
                  {([1, 2, 3] as const).map((cols) => {
                    const active = explorerCols === cols;
                    return (
                      <button
                        key={cols}
                        type="button"
                        aria-pressed={active}
                        aria-label={`${cols} ${cols === 1 ? 'column' : 'columns'}`}
                        title={`Show ${cols} ${cols === 1 ? 'column' : 'columns'}`}
                        onClick={() => {
                          setExplorerCols(cols);
                          try {
                            localStorage.setItem('ysx_explorer_cols_v1', String(cols));
                          } catch {
                            // ignore storage errors
                          }
                        }}
                        className={`inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-md border-none px-1.5 py-0.5 text-xs font-extrabold transition-colors ${
                          active
                            ? 'bg-[#F37A16] text-white shadow-sm'
                            : 'bg-transparent text-[var(--heading)] hover:bg-[var(--card)]'
                        }`}
                      >
                        <span aria-hidden="true" className="inline-flex items-center gap-[2px]">
                          {Array.from({ length: cols }).map((_, idx) => (
                            <span
                              key={idx}
                              className={`inline-block h-2.5 w-[3.5px] rounded-[1px] ${
                                active ? 'bg-white' : 'bg-current opacity-70'
                              }`}
                            />
                          ))}
                        </span>
                        <span>{cols}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {quickBuyOpen && (
            <QuickBuyPanel
              listings={listings}
              onProceedToPayment={({ summary, totalNgn, category }) => {
                const formattedTotal = `₦${totalNgn.toLocaleString('en-NG')}`;
                setPayType(category || 'Order / Item Payment');
                setPayAmount(`${formattedTotal} (${summary})`);
                setCheckoutAmount(String(totalNgn));
                setCheckoutPurpose(summary || category || 'Order / Item Payment');
                if (firebaseUser?.displayName && !payPayer) {
                  setPayPayer(firebaseUser.displayName);
                }
                if (firebaseUser?.email && !checkoutEmail) {
                  setCheckoutEmail(firebaseUser.email);
                }
                setSimplePayOpen(true);
              }}
            />
          )}

          {/* Filters drawer removed from website screen; discovery uses Search + Shop Categories */}

          {explorerViewMode === 'map' ? (
            toolsOpen && activeToolTab === 'maps' ? (
              <div className="status-banner">
                Interactive Maps is open in the Smart Tools drawer.
              </div>
            ) : (
              <div style={{ marginTop: '0.35rem' }}>
                <Suspense fallback={<div className="py-10 text-center text-xs font-semibold text-[var(--muted)]">Loading interactive map…</div>}>
                  <InteractiveMapTab listings={filteredListings} userCoords={userCoords} />
                </Suspense>
              </div>
            )
          ) : listings.length === 0 ? (
            <div className="clean-launch-box">
              <div style={{ marginBottom: '0.75rem' }}>
                <OfficialLogoSvg size={92} />
              </div>
              <h3 style={{ color: 'var(--heading)', fontWeight: 800, marginBottom: '0.35rem' }}>
                No Listings Available Yet
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--muted)', maxWidth: 520, margin: '0 auto 0.9rem' }}>
                Verified listings from Admin, approved agents, and property owners will appear here once published.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn btn-orange btn-sm"
                  onClick={() => setOwnerSubmitOpen(true)}
                >
                  <Home size={13} aria-hidden="true" />
                  Sell / List My Property
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setExplorerViewMode('map')}
                >
                  Open Maiduguri Map View
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setActiveModal('agentModal')}
                >
                  Become an Agent
                </button>
                {isAdminUnlocked && (
                  <button
                    type="button"
                    className="btn btn-navy btn-sm"
                    onClick={() => {
                      setActiveAdminTab('panePost');
                      setActiveModal('adminRoomModal');
                    }}
                  >
                    Post First Listing (Admin)
                  </button>
                )}
              </div>
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="my-2 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-sub)] px-4 py-8 text-center">
              <div className="text-sm font-extrabold text-[var(--heading)]">
                No listings found{activeCategory !== 'All' ? ` in ${activeCategory}` : ''}
                {searchQuery.trim() ? ` for “${searchQuery.trim()}”` : ''}
              </div>
              <p className="m-0 max-w-md text-xs text-[var(--muted)]">
                Try clearing your filter to browse all available items, or submit your own item to sell on YasheikhExpress.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setActiveCategory('All');
                    setSearchQuery('');
                    setAreaFilter('All');
                    setStatusFilter('all');
                  }}
                >
                  Show All Categories
                </button>
                <button
                  type="button"
                  className="btn btn-orange btn-sm"
                  onClick={() => setOwnerSubmitOpen(true)}
                >
                  Sell an Item
                </button>
                <a
                  className="btn btn-navy btn-sm"
                  href={`https://wa.me/2348107041096?text=${encodeURIComponent(
                    `Hello YasheikhExpress, I am looking for${searchQuery.trim() ? ` "${searchQuery.trim()}"` : ''}${activeCategory !== 'All' ? ` in ${activeCategory}` : ' an item'}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Request on WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <div className={`listings-grid listings-grid-${explorerCols}`}>
              {filteredListings.map((item) => (
                <article
                  key={item.id}
                  className="listing-card cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onClick={() => openListingDetail(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openListingDetail(item);
                    }
                  }}
                >
                  <div className="listing-media">
                    {item.photos?.[0] ? (
                      <img
                        className="listing-thumb"
                        src={item.photos[0]}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#06234F] to-[#0A3678]">
                        <OfficialLogoSvg size={44} showWordmark={false} />
                      </div>
                    )}
                    {item.sold ? (
                      <span
                        className="badge badge-sold"
                        style={{ position: 'absolute', top: 8, right: 8, margin: 0 }}
                      >
                        SOLD
                      </span>
                    ) : item.featured ? (
                      <span
                        className="absolute left-2 top-2 rounded-md bg-[#0A3678]/85 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white backdrop-blur-xs"
                      >
                        Featured
                      </span>
                    ) : null}
                  </div>
                  <div className="listing-body">
                    <div className="flex items-center gap-1.5 truncate text-[11px] font-medium text-[var(--muted)]">
                      <span className="truncate">{item.category}</span>
                      {item.location && (
                        <>
                          <span aria-hidden="true">&middot;</span>
                          <span className="truncate">{item.location}</span>
                        </>
                      )}
                    </div>
                    <h3
                      className="m-0 line-clamp-2 font-bold leading-snug text-[var(--heading)]"
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: explorerCols === 1 ? '1.05rem' : explorerCols === 3 ? '0.9rem' : '0.96rem',
                        letterSpacing: '-0.01em',
                      }}
                    >
                      {item.title}
                    </h3>
                    {explorerCols === 1 && item.description && (
                      <p className="m-0 mt-0.5 line-clamp-2 text-xs leading-relaxed text-[var(--muted)]">
                        {item.description}
                      </p>
                    )}
                    <div
                      className="price-tag mt-auto pt-1.5"
                      style={{
                        marginBottom: 0,
                        fontSize: explorerCols === 1 ? '1.15rem' : '0.98rem',
                      }}
                    >
                      {item.price}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

      </main>

      <footer className="ysx-footer">
        <div className="footer-inner gap-6">
          <div className="grid grid-cols-1 gap-6 text-left sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <div className="font-extrabold tracking-wide text-white">
                YASHEIKH EXPRESS
              </div>
              <p className="m-0 text-xs leading-relaxed text-slate-300">
                Trusted online marketplace across Maiduguri &amp; Borno State for Houses, Land, Rentals, Vehicles, Electronics &amp; Fashion.
              </p>
              <div className="flex flex-col gap-1 pt-1 text-xs text-slate-200">
                <a
                  href="mailto:yasheikhexpress@gmail.com"
                  className="inline-flex items-center gap-1.5 text-slate-200 no-underline hover:text-[#FDBA74]"
                >
                  <Mail size={12} aria-hidden="true" />
                  yasheikhexpress@gmail.com
                </a>
                <a
                  href="tel:+2348107041096"
                  className="inline-flex items-center gap-1.5 text-slate-200 no-underline hover:text-[#FDBA74]"
                >
                  <Phone size={12} aria-hidden="true" />
                  08107041096 · 09122772006
                </a>
                <div className="flex items-start gap-1.5 pt-0.5 text-slate-300">
                  <MapPin size={12} className="mt-0.5 shrink-0 text-[#FDBA74]" aria-hidden="true" />
                  <span>Galtimari Village, Galtimari Lawanti, Maiduguri, Borno State</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 text-xs">
              <div className="mb-1 font-bold uppercase tracking-wider text-[#FDBA74]">
                Marketplace
              </div>
              <button
                type="button"
                onClick={() => document.getElementById('explorerSection')?.scrollIntoView({ behavior: 'smooth' })}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                Explore Listings
              </button>
              <button
                type="button"
                onClick={() => setSimplePayOpen(true)}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                Wallets &amp; Payments
              </button>
              <button
                type="button"
                onClick={() => {
                  setAiAgentReplyTarget(null);
                  setAiAgentDraftMsg('');
                  setAiAgentMode('sourcing');
                  setAiAgentOpen(true);
                }}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                AI Agent (Global Sourcing)
              </button>
              <button
                type="button"
                onClick={() => {
                  setReceiptPrefill({ mode: 'Receipt' });
                  setReceiptGenOpen(true);
                }}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                Receipt / Invoice
              </button>
              <button
                type="button"
                onClick={() => {
                  setMapMode('pins');
                  setActiveModal('mapModal');
                }}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                Map &amp; GPS
              </button>
              <button
                type="button"
                onClick={() => setOwnerSubmitOpen(true)}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                Sell With Us (1% Fee)
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('investModal')}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                Invest (40% Share)
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('aboutModal')}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                About &amp; Groups
              </button>
            </div>

            <div className="flex flex-col gap-1.5 text-xs">
              <div className="mb-1 font-bold uppercase tracking-wider text-[#FDBA74]">
                Admin &amp; Agent Access
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(isAdminUnlocked ? 'adminRoomModal' : 'adminAuthModal')}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                Admin Room
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewingAgentUid(null);
                  setAgentDashOpen(true);
                }}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                Agent Dashboard
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('agentModal')}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                Apply as Agent
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('authModal')}
                className="w-fit bg-transparent p-0 text-left text-slate-200 hover:text-white hover:underline"
              >
                Sign In / Register
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-white/15 pt-3 text-xs">
            {(
              [
                ['terms', 'Terms of Service'],
                ['privacy', 'Privacy Policy'],
                ['refund', 'Refund & 1% Fee Policy'],
                ['faq', 'FAQ & Safety Guide'],
              ] as const
            ).map(([tabKey, label]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => {
                  setLegalTab(tabKey);
                  setLegalOpen(true);
                }}
                className="bg-transparent p-0 font-semibold text-slate-200 hover:text-[#FDBA74] hover:underline"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="credit-line flex flex-wrap items-center justify-center gap-2.5 border-t border-white/15 pt-3 text-center">
            <img
              src={ADMIN_PHOTO_URL}
              alt="Founder Mustapha Bukar Galtimari"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full border border-[#F37A16] object-cover object-top"
            />
            <span>Website created &amp; powered by Mustapha Bukar Galtimari / Yasheikh Express</span>
          </div>
        </div>
        </footer>
      </div>

      {/* FLOATING CHAT BUBBLE (BOTTOM RIGHT) */}
      <button
        type="button"
        className="chat-bubble-btn"
        onClick={() => {
          setChatOpen((o) => {
            const next = !o;
            if (next) setUnreadCount(0);
            return next;
          });
        }}
        aria-label="Chat with Admin"
      >
        <MessageSquare size={16} aria-hidden="true" />
        <span>
          Chat<span className="hidden sm:inline"> Admin</span>
        </span>
        {unreadCount > 0 && (
          <span
            className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-extrabold text-[#0A3678] tabular-nums"
          >
            {unreadCount}
          </span>
        )}
      </button>

      {chatOpen && (
        <div className="chat-bubble-panel" role="dialog" aria-label="Live Chat with Admin">
          <div className="chat-bubble-head">
            <div className="flex items-center gap-2">
              <img
                src={ADMIN_PHOTO_URL}
                alt="Admin Mustapha Bukar"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-7 w-7 shrink-0 rounded-full border border-white/70 object-cover object-top"
              />
              <span>Chat Admin &middot; Mustapha Bukar</span>
            </div>
            <button
              type="button"
              aria-label="Close chat"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
              onClick={() => setChatOpen(false)}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
          <div style={{ padding: '0.65rem' }}>
            <div className="chat-box" style={{ height: 210 }}>
              {chatMsgs.map((m, idx) => {
                const canDeleteMsg =
                  isAdminUnlocked ||
                  (m.sender === 'User' &&
                    (!m.authorUid || !firebaseUser || m.authorUid === firebaseUser.uid));
                return (
                  <div
                    key={m.id || idx}
                    className={`chat-msg ${m.sender === 'Admin' ? 'admin-reply' : ''}`}
                  >
                    <div
                      className="chat-meta"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.4rem',
                      }}
                    >
                      <span>
                        {m.sender} &bull; {m.time}
                      </span>
                      {canDeleteMsg && (
                        <button
                          type="button"
                          onClick={() => void deleteChatBubbleMessage(m, idx)}
                          aria-label="Delete message"
                          title="Delete message"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#B91C1C',
                            cursor: 'pointer',
                            padding: '0.1rem 0.2rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.2rem',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                          }}
                        >
                          <Trash2 size={11} aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </div>
                    <div>{m.text}</div>
                  </div>
                );
              })}
            </div>
            <form
              onSubmit={(e) => void sendUserChatMessage(e)}
              style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.45rem' }}
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Message Admin..."
                required
                style={{
                  flex: 1,
                  padding: '0.4rem 0.55rem',
                  border: '1.5px solid var(--border)',
                  borderRadius: 6,
                  fontSize: '0.84rem',
                }}
              />
              <button type="submit" className="btn btn-navy btn-sm">
                Send
              </button>
            </form>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              <button
                type="button"
                className="btn btn-orange btn-sm"
                style={{ flex: '1 1 90px', justifyContent: 'center' }}
                onClick={() => void startVoiceCall()}
              >
                Voice Call
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={stopVoiceCall}
              >
                End
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                title="Draft a message reply with AI Agent"
                onClick={() => {
                  const lastIncoming = [...chatMsgs].reverse().find((m) => m.sender !== (isAdminUnlocked ? 'Admin' : 'User'));
                  setAiAgentDraftMsg(lastIncoming?.text || chatInput || '');
                  setAiAgentReplyTarget('bubble');
                  setAiAgentMode('reply');
                  setAiAgentOpen(true);
                }}
              >
                <Sparkles size={12} aria-hidden="true" />
                AI Draft
              </button>
              <button
                type="button"
                className="btn btn-navy btn-sm"
                onClick={() => {
                  setActiveToolTab('voice');
                  setToolsOpen(true);
                }}
              >
                Live Voice
              </button>
            </div>
            {voiceStatus && (
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '0.35rem' }}>
                {voiceStatus}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: EXECUTIVE REGISTRATION & SIGN-IN */}
      {activeModal === 'authModal' && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="authModalTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="modal-panel overflow-hidden" style={{ maxWidth: 460, padding: 0 }}>
            <div
              className="flex items-start justify-between gap-3 px-5 py-4 text-white"
              style={{
                background: 'linear-gradient(135deg, #06234F 0%, #0A3678 65%, #124899 100%)',
                borderBottom: '2.5px solid var(--orange)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="shrink-0 overflow-hidden rounded-xl border border-white/20 bg-white/5 p-0.5">
                  <OfficialLogoSvg size={38} showWordmark={false} />
                </div>
                <div className="min-w-0">
                  <h3
                    id="authModalTitle"
                    className="m-0 text-base font-extrabold leading-tight text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Welcome to Yasheikh Express
                  </h3>
                  <p className="m-0 mt-0.5 text-xs text-slate-200">
                    Sign in or register for verified marketplace access
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close registration modal"
                onClick={() => setActiveModal(null)}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            <div className="p-5">
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="ysx-auth-google flex-1 min-w-[200px]">
                    <GoogleSignInButton
                      label={firebaseUser ? `Signed in: ${firebaseUser.email}` : 'Continue with Google'}
                      onClick={() => void socialLoginFallback('Google')}
                    />
                  </div>
                  {firebaseUser && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => void handleFullSignOut('Signed out of Google and cleared private session data.')}
                    >
                      Sign Out
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-navy"
                  style={{ width: '100%', justifyContent: 'center', height: 40 }}
                  onClick={() => socialLoginFallback('Facebook')}
                >
                  Continue with Facebook
                </button>
              </div>

              <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-[var(--muted)]">
                <span className="h-px flex-1 bg-[var(--divider)]" />
                <span>or register with email</span>
                <span className="h-px flex-1 bg-[var(--divider)]" />
              </div>

              <form onSubmit={(e) => void handleRegister(e)}>
                <div className="form-group">
                  <label htmlFor="regName">Full Name</label>
                  <input
                    type="text"
                    id="regName"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Enter your full name"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="regPhone">Phone / WhatsApp Number</label>
                  <input
                    type="tel"
                    id="regPhone"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="e.g. 0810 000 0000"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="regEmail">Email Address</label>
                  <input
                    type="email"
                    id="regEmail"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-orange mt-1"
                  style={{ width: '100%', justifyContent: 'center', minHeight: 42 }}
                >
                  Create Account
                </button>
              </form>

              <p className="m-0 mt-3 text-center text-[11px] leading-relaxed text-[var(--muted)]">
                Protected access for orders, token wallet, receipts &amp; agent tools across Maiduguri &amp; Borno State.
              </p>
              {authNoticeText && <div className="status-banner">{authNoticeText}</div>}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: AGENT APPLICATION */}
      {activeModal === 'agentModal' && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agentModalTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="modal-panel overflow-hidden" style={{ padding: 0 }}>
            <div
              className="flex items-start justify-between gap-3 px-5 py-4 text-white"
              style={{
                background: 'linear-gradient(135deg, #06234F 0%, #0A3678 65%, #124899 100%)',
                borderBottom: '2.5px solid var(--orange)',
              }}
            >
              <div className="min-w-0">
                <h3
                  id="agentModalTitle"
                  className="m-0 text-base font-extrabold leading-tight text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Apply to Become an Agent
                </h3>
                <p className="m-0 mt-0.5 text-xs text-slate-200">
                  Partner with Yasheikh Express and list verified items across Borno State
                </p>
              </div>
              <button
                type="button"
                aria-label="Close agent application modal"
                onClick={() => setActiveModal(null)}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
            <div className="p-5">
            {!firebaseUser ? (
              <div
                className="status-banner"
                style={{
                  marginTop: 0,
                  marginBottom: '0.9rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <div style={{ fontSize: '0.82rem' }}>
                  <strong>Recommended:</strong> Sign in with Google first to link your private
                  Agent Dashboard automatically once Admin accepts your application.
                </div>
                <div className="ysx-auth-google">
                  <GoogleSignInButton
                    label="Sign in with Google"
                    onClick={() => {
                      void handleGoogleAuthFlow().catch((err) => {
                        setAgentNoticeText(
                          err instanceof Error ? err.message : 'Google Sign-In failed.'
                        );
                      });
                    }}
                  />
                </div>
              </div>
            ) : (
              <div
                className="mb-3.5 flex items-start gap-2 rounded-lg border border-emerald-500/35 bg-emerald-50 px-3.5 py-2.5 text-[0.83rem] leading-snug text-emerald-950 dark:border-emerald-400/35 dark:bg-emerald-950/70 dark:text-emerald-100"
              >
                <CheckCircle2
                  size={16}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <span>
                  <strong className="text-emerald-800 dark:text-emerald-300">
                    Google account linked:
                  </strong>{' '}
                  <span className="font-bold text-[#0A3678] dark:text-[#FDBA74]">
                    {firebaseUser.email || firebaseUser.uid}
                  </span>{' '}
                  <span className="text-emerald-900 dark:text-emerald-100">
                    — your private Agent Dashboard unlocks automatically when accepted.
                  </span>
                </span>
              </div>
            )}
            <form onSubmit={(e) => void handleAgentApply(e)}>
              <div className="form-group">
                <label htmlFor="agentName">Full Name</label>
                <input
                  type="text"
                  id="agentName"
                  required
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  placeholder="Your full name"
                />
              </div>
              <div className="form-group">
                <label htmlFor="agentPhone">Phone &amp; WhatsApp Number</label>
                <input
                  type="tel"
                  id="agentPhone"
                  required
                  value={agentPhone}
                  onChange={(e) => setAgentPhone(e.target.value)}
                  placeholder="0810... / 0912..."
                />
              </div>
              <div className="form-group">
                <label htmlFor="agentArea">Operating Area in Maiduguri / Borno State</label>
                <input
                  type="text"
                  id="agentArea"
                  required
                  value={agentArea}
                  onChange={(e) => setAgentArea(e.target.value)}
                  placeholder="e.g. New GRA, Polo, Pompomari, Bulumkutu"
                />
              </div>
              <div className="form-group">
                <label htmlFor="agentNotes">Experience &amp; Notes</label>
                <textarea
                  id="agentNotes"
                  value={agentNotes}
                  onChange={(e) => setAgentNotes(e.target.value)}
                  placeholder="Share real estate, vehicle, or sales experience..."
                />
              </div>
              <div className="form-group">
                <label htmlFor="agentPhotoFile" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Camera size={13} aria-hidden="true" />
                  Profile Photo (Optional)
                </label>
                <input
                  type="file"
                  id="agentPhotoFile"
                  accept="image/*"
                  onChange={(e) => setAgentPhotoFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="agentKycIdType" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <ShieldCheck size={13} aria-hidden="true" />
                    ID Type for Verified Badge (Optional)
                  </label>
                  <select
                    id="agentKycIdType"
                    value={agentKycIdType}
                    onChange={(e) => setAgentKycIdType(e.target.value)}
                  >
                    <option value="NIN Slip">NIN Slip</option>
                    <option value="Voter's Card">Voter&apos;s Card</option>
                    <option value="Driver's License">Driver&apos;s License</option>
                    <option value="International Passport">International Passport</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="agentKycFile">Upload ID Document (Optional)</label>
                  <input
                    type="file"
                    id="agentKycFile"
                    accept="image/*,.pdf"
                    onChange={(e) => setAgentKycFile(e.target.files?.[0] || null)}
                  />
                </div>
              </div>
              <button
                type="submit"
                className="btn btn-orange"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                Submit Agent Application
              </button>
            </form>
            {agentNoticeText && <div className="status-banner">{agentNoticeText}</div>}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: HARDENED SERVER-VERIFIED ADMIN AUTH */}
      <AdminAuthModal
        open={activeModal === 'adminAuthModal'}
        status={adminSecurityStatus}
        onRefreshStatus={refreshAdminSecurityStatus}
        onClose={() => setActiveModal(null)}
        onUnlocked={(token, expiresAt, source) => {
          setAdminToken(token);
          setAdminExpiresAt(expiresAt);
          setIsAdminUnlocked(true);
          setAdminSecurityStatus((prev) =>
            prev ? { ...prev, configured: true, source, sessionValid: true, expiresAt } : prev
          );
          setActiveModal('adminRoomModal');
          showToast(
            source === 'claimed'
              ? 'Strong Admin password saved. Admin Room unlocked (auto-locks in 30 min).'
              : 'Admin Room unlocked (auto-locks in 30 min).'
          );
        }}
        onGoogleAdminSignIn={async () => {
          const user = await handleGoogleAuthFlow();
          if (isAdminEmail(user.email) && user.emailVerified) {
            setIsAdminUnlocked(true);
            setActiveModal('adminRoomModal');
            showToast('Verified Admin Google account signed in.');
          } else {
            throw new Error(
              'This Google account is not authorized for the Admin Room. Sign in with the Admin email or use the Admin password.'
            );
          }
        }}
      />

      {/* MODAL 4: ADMIN ROOM DASHBOARD */}
      {activeModal === 'adminRoomModal' && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adminRoomTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div
            className="modal-panel flex flex-col overflow-hidden"
            style={{ maxWidth: 1120, width: '100%', maxHeight: '92vh', padding: 0 }}
          >
            {/* PINNED EXECUTIVE HEADER */}
            <div
              className="flex shrink-0 flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-white sm:px-5"
              style={{
                background: 'linear-gradient(135deg, #06234F 0%, #0A3678 65%, #124899 100%)',
                borderBottom: '2.5px solid var(--orange)',
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={ADMIN_PHOTO_URL}
                  alt="Admin Mustapha Bukar"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 shrink-0 rounded-xl border-2 border-[#F37A16] object-cover object-top shadow-sm"
                />
                <div className="min-w-0">
                  <h3
                    id="adminRoomTitle"
                    className="m-0 truncate text-base font-extrabold leading-tight text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Yasheikh Express Admin Room
                  </h3>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-200">
                    <span className="truncate">Mustapha Bukar</span>
                    {adminMinsLeft !== null && (
                      <>
                        <span aria-hidden="true" className="text-white/40">&middot;</span>
                        <span
                          className="tabular-nums text-[#FDBA74]"
                          title="Password session automatically locks after 30 minutes"
                        >
                          Auto-lock {adminMinsLeft}m
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    void refreshAdminSecurityStatus();
                    setChangeAdminPassOpen(true);
                  }}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 text-xs font-bold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
                >
                  <KeyRound size={13} aria-hidden="true" />
                  <span className="hidden sm:inline">Security</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleLockAdmin()}
                  className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-white/20 bg-white/10 px-2.5 text-xs font-bold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
                >
                  Lock
                </button>
                <button
                  type="button"
                  aria-label="Close Admin Room"
                  onClick={() => setActiveModal(null)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-red-600/85 text-white transition-colors hover:bg-red-600"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
            </div>

            {(() => {
              const newOffersCount = offers.filter((o) => o.status === 'Pending').length;
              const pendingDocsCount = listingDocs.filter((d) => d.status === 'Pending').length;
              const newSubCount = ownerSubmissions.filter((s) => s.status === 'Pending').length;
              const openDisputesCount = disputes.filter((t) => t.status === 'Open').length;
              const pendingAgentsCount = agents.filter((a) => a.status === 'Pending').length;
              const newInspCount = inspections.filter((b) => b.status === 'Pending').length;
              const openReportsCount = reports.filter((r) => r.status === 'Open').length;
              const acceptedAgentsList = agents.filter((a) => a.status === 'Accepted');

              type AdminTabKey = typeof activeAdminTab;
              interface AdminNavItem {
                key: AdminTabKey;
                label: string;
                count?: number;
                alert?: number;
              }
              const groups: Array<{
                id: string;
                label: string;
                pending: number;
                tabs: AdminNavItem[];
              }> = [
                {
                  id: 'core',
                  label: 'Core',
                  pending: 0,
                  tabs: [
                    { key: 'panePost', label: copy.tabPost },
                    { key: 'paneAnalytics', label: copy.tabAnalytics },
                    { key: 'paneTools', label: copy.tabTools },
                    { key: 'paneChatBubble', label: copy.tabChatBubble },
                  ],
                },
                {
                  id: 'sales',
                  label: 'Sales & Deals',
                  pending: newOffersCount + openDisputesCount + newInspCount,
                  tabs: [
                    { key: 'panePayments', label: copy.tabPayments, count: payments.length },
                    { key: 'paneOffers', label: 'Offers', count: offers.length, alert: newOffersCount },
                    { key: 'panePayouts', label: 'Payouts', count: commissionPayouts.length },
                    { key: 'paneDeals', label: 'Deals & Disputes', count: dealMilestones.length, alert: openDisputesCount },
                    { key: 'paneInspections', label: copy.tabInspections, count: inspections.length, alert: newInspCount },
                  ],
                },
                {
                  id: 'people',
                  label: 'People & Growth',
                  pending: pendingAgentsCount + newSubCount,
                  tabs: [
                    { key: 'paneUsers', label: copy.tabUsers, count: users.length },
                    { key: 'paneAgents', label: copy.tabAgents, count: agents.length, alert: pendingAgentsCount },
                    { key: 'paneSubmissions', label: 'Submissions', count: ownerSubmissions.length, alert: newSubCount },
                    { key: 'paneReferrals', label: 'Referrals', count: referrals.length },
                    { key: 'paneTokens', label: copy.tabTokens },
                  ],
                },
                {
                  id: 'trust',
                  label: 'Trust & Logs',
                  pending: pendingDocsCount + openReportsCount,
                  tabs: [
                    { key: 'paneDocs', label: 'Title Vault', count: listingDocs.length, alert: pendingDocsCount },
                    { key: 'paneActivity', label: copy.tabActivity, count: agentActivities.length },
                    { key: 'paneReports', label: copy.tabReports, count: reviews.length, alert: openReportsCount },
                  ],
                },
              ];

              const currentGroup =
                groups.find((g) => g.tabs.some((t) => t.key === activeAdminTab)) || groups[0];

              return (
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
                  {/* DESKTOP SIDEBAR MENU */}
                  <aside
                    aria-label="Admin Navigation Menu"
                    className="hidden min-h-0 flex-col overflow-y-auto border-r border-[var(--border-soft)] bg-[var(--surface-sub)] p-3 lg:flex"
                  >
                    <nav className="flex flex-col gap-3.5">
                      {groups.map((grp) => (
                        <div key={grp.id}>
                          <div className="mb-1 flex items-center justify-between px-2 text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                            <span>{grp.label}</span>
                            {grp.pending > 0 && (
                              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--orange)] px-1 text-[9px] font-extrabold text-white tabular-nums">
                                {grp.pending}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col gap-0.5">
                            {grp.tabs.map((tab) => {
                              const active = activeAdminTab === tab.key;
                              return (
                                <button
                                  key={tab.key}
                                  type="button"
                                  aria-current={active ? 'page' : undefined}
                                  onClick={() => setActiveAdminTab(tab.key)}
                                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border-none px-2.5 py-2 text-left text-xs transition-colors ${
                                    active
                                      ? 'bg-[#0A3678] font-bold text-white shadow-xs dark:bg-[#F37A16]'
                                      : 'bg-transparent font-semibold text-[var(--heading)] hover:bg-[var(--card)]'
                                  }`}
                                >
                                  <span className="truncate">{tab.label}</span>
                                  {tab.alert && tab.alert > 0 ? (
                                    <span
                                      className={`inline-flex h-4 min-w-[18px] shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-extrabold tabular-nums ${
                                        active
                                          ? 'bg-white text-[#0A3678] dark:text-[#C25A06]'
                                          : 'bg-[var(--orange)] text-white'
                                      }`}
                                    >
                                      {tab.alert}
                                    </span>
                                  ) : typeof tab.count === 'number' ? (
                                    <span
                                      className={`shrink-0 text-[11px] font-medium tabular-nums ${
                                        active ? 'text-white/80' : 'text-[var(--muted)]'
                                      }`}
                                    >
                                      {tab.count}
                                    </span>
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </nav>

                    <div className="mt-4 border-t border-[var(--border-soft)] pt-3">
                      <div className="mb-1.5 px-2 text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                        Quick Actions
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const firstAccepted = acceptedAgentsList[0];
                            setViewingAgentUid(
                              firstAccepted
                                ? firstAccepted.uid || firstAccepted.id
                                : agents[0]
                                ? agents[0].uid || agents[0].id
                                : null
                            );
                            setActiveModal(null);
                            setAgentDashOpen(true);
                          }}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] px-2.5 py-1.5 text-left text-xs font-bold text-[var(--heading)] transition-colors hover:border-[var(--orange)]"
                        >
                          <Briefcase size={13} className="shrink-0 text-[var(--orange)]" aria-hidden="true" />
                          <span className="truncate">Agent Dashboards</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAiAgentReplyTarget(null);
                            setAiAgentDraftMsg('');
                            setAiAgentMode('sourcing');
                            setActiveModal(null);
                            setAiAgentOpen(true);
                          }}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] px-2.5 py-1.5 text-left text-xs font-bold text-[var(--heading)] transition-colors hover:border-[var(--orange)]"
                        >
                          <Sparkles size={13} className="shrink-0 text-[var(--orange)]" aria-hidden="true" />
                          <span className="truncate">AI Agent &amp; Sourcing</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveModal(null);
                            setActiveToolTab('workspace');
                            setToolsOpen(true);
                          }}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] px-2.5 py-1.5 text-left text-xs font-bold text-[var(--heading)] transition-colors hover:border-[var(--orange)]"
                        >
                          <LayoutGrid size={13} className="shrink-0 text-[var(--orange)]" aria-hidden="true" />
                          <span className="truncate">Workspace Hub</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAgreementListing(null);
                            setAgreementModalOpen(true);
                          }}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] px-2.5 py-1.5 text-left text-xs font-bold text-[var(--heading)] transition-colors hover:border-[var(--orange)]"
                        >
                          <FileSignature size={13} className="shrink-0 text-[var(--orange)]" aria-hidden="true" />
                          <span className="truncate">Digital Agreements</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setBulkImportOpen(true)}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] px-2.5 py-1.5 text-left text-xs font-bold text-[var(--heading)] transition-colors hover:border-[var(--orange)]"
                        >
                          <FileSpreadsheet size={13} className="shrink-0 text-[var(--orange)]" aria-hidden="true" />
                          <span className="truncate">Bulk CSV Import</span>
                        </button>
                        <button
                          type="button"
                          aria-expanded={adminExportsOpen}
                          onClick={() => setAdminExportsOpen((v) => !v)}
                          className={`flex w-full cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition-colors ${
                            adminExportsOpen
                              ? 'border-[#0A3678] bg-[#0A3678] text-white dark:border-[#F37A16] dark:bg-[#F37A16]'
                              : 'border-[var(--border-soft)] bg-[var(--card)] text-[var(--heading)] hover:border-[var(--orange)]'
                          }`}
                        >
                          <Download size={13} className="shrink-0" aria-hidden="true" />
                          <span className="truncate">Exports &amp; CSV</span>
                        </button>
                        {acceptedAgentsList.length > 0 && (
                          <button
                            type="button"
                            aria-expanded={adminAgentsStripOpen}
                            onClick={() => setAdminAgentsStripOpen((v) => !v)}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition-colors ${
                              adminAgentsStripOpen
                                ? 'border-[#0A3678] bg-[#0A3678] text-white dark:border-[#F37A16] dark:bg-[#F37A16]'
                                : 'border-[var(--border-soft)] bg-[var(--card)] text-[var(--heading)] hover:border-[var(--orange)]'
                            }`}
                          >
                            <span className="truncate">Accepted Agents</span>
                            <span className="tabular-nums opacity-80">{acceptedAgentsList.length}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </aside>

                  {/* MAIN WORKSPACE PANE */}
                  <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--card)] p-3.5 sm:p-5">
                    {/* MOBILE/TABLET COMPACT NAV & QUICK ACTIONS */}
                    <div className="mb-3 flex flex-col gap-2 lg:hidden">
                      <div className="ysx-no-scrollbar flex gap-1 overflow-x-auto rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-1">
                        {groups.map((grp) => {
                          const active = grp.id === currentGroup.id;
                          return (
                            <button
                              key={grp.id}
                              type="button"
                              onClick={() => {
                                if (!active) setActiveAdminTab(grp.tabs[0].key);
                              }}
                              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border-none px-3 py-1.5 text-xs font-extrabold transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-[#0A3678] text-white shadow-xs dark:bg-[#F37A16]'
                                  : 'bg-transparent text-[var(--muted)] hover:text-[var(--heading)]'
                              }`}
                            >
                              <span>{grp.label}</span>
                              {grp.pending > 0 && (
                                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--orange)] px-1 text-[10px] font-extrabold text-white tabular-nums">
                                  {grp.pending}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <div
                        className="ysx-no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5"
                        role="tablist"
                        aria-label="Admin Room Sections"
                      >
                        {currentGroup.tabs.map((tab) => {
                          const active = activeAdminTab === tab.key;
                          const badgeText =
                            tab.alert && tab.alert > 0
                              ? ` (${tab.alert} new)`
                              : typeof tab.count === 'number'
                              ? ` (${tab.count})`
                              : '';
                          return (
                            <button
                              key={tab.key}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              className={`tab-btn whitespace-nowrap ${active ? 'active' : ''}`}
                              onClick={() => setActiveAdminTab(tab.key)}
                            >
                              {tab.label}
                              {badgeText}
                            </button>
                          );
                        })}
                      </div>
                      <div className="ysx-no-scrollbar flex gap-1.5 overflow-x-auto border-b border-[var(--divider)] pb-2.5">
                        <button
                          type="button"
                          className="btn btn-orange btn-sm whitespace-nowrap"
                          onClick={() => {
                            const firstAccepted = acceptedAgentsList[0];
                            setViewingAgentUid(
                              firstAccepted
                                ? firstAccepted.uid || firstAccepted.id
                                : agents[0]
                                ? agents[0].uid || agents[0].id
                                : null
                            );
                            setActiveModal(null);
                            setAgentDashOpen(true);
                          }}
                        >
                          <Briefcase size={12} aria-hidden="true" />
                          Agents
                        </button>
                        <button
                          type="button"
                          className="btn btn-navy btn-sm whitespace-nowrap"
                          onClick={() => {
                            setActiveModal(null);
                            setActiveToolTab('workspace');
                            setToolsOpen(true);
                          }}
                        >
                          Workspace
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm whitespace-nowrap"
                          onClick={() => {
                            setAgreementListing(null);
                            setAgreementModalOpen(true);
                          }}
                        >
                          <FileSignature size={12} aria-hidden="true" />
                          Agreements
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm whitespace-nowrap"
                          onClick={() => setBulkImportOpen(true)}
                        >
                          <FileSpreadsheet size={12} aria-hidden="true" />
                          Import
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm whitespace-nowrap ${adminExportsOpen ? 'btn-navy' : 'btn-outline'}`}
                          aria-expanded={adminExportsOpen}
                          onClick={() => setAdminExportsOpen((v) => !v)}
                        >
                          <Download size={12} aria-hidden="true" />
                          CSV
                        </button>
                      </div>
                    </div>

                    {/* QUICK COMMAND OVERVIEW STRIP */}
                    <div className="mb-3.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {(
                        [
                          { label: 'Listings', val: listings.length, tab: 'panePost' as const },
                          {
                            label: 'Pending Agents',
                            val: pendingAgentsCount,
                            tab: 'paneAgents' as const,
                            highlight: pendingAgentsCount > 0,
                          },
                          { label: 'Payments', val: payments.length, tab: 'panePayments' as const },
                          { label: 'Users', val: users.length, tab: 'paneUsers' as const },
                          { label: 'Agent Events', val: agentActivities.length, tab: 'paneActivity' as const },
                        ]
                      ).map((stat) => (
                        <button
                          key={stat.label}
                          type="button"
                          onClick={() => setActiveAdminTab(stat.tab)}
                          className={`flex cursor-pointer flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors ${
                            stat.highlight
                              ? 'border-[var(--orange)] bg-[var(--banner-bg)]'
                              : 'border-[var(--border-soft)] bg-[var(--surface-sub)] hover:border-[var(--orange)]'
                          }`}
                        >
                          <span className="text-[11px] font-medium text-[var(--muted)]">{stat.label}</span>
                          <span className="text-lg font-extrabold leading-tight text-[var(--heading)] tabular-nums">
                            {stat.val}
                          </span>
                        </button>
                      ))}
                    </div>

                    {adminExportsOpen && (
                      <div className="mb-3.5 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] px-3 py-2.5">
                        <span className="mr-1 text-[11px] font-bold text-[var(--muted)]">
                          Download CSV (Excel):
                        </span>
                        {(
                          [
                            ['listings', 'Listings'],
                            ['payments', 'Payments'],
                            ['users', 'Users'],
                            ['agents', 'Agents'],
                            ['activities', 'Activity Log'],
                          ] as const
                        ).map(([kind, label]) => (
                          <button
                            key={kind}
                            type="button"
                            className="btn btn-outline btn-sm whitespace-nowrap"
                            onClick={() => exportAdminCsv(kind)}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}

                    {adminAgentsStripOpen && acceptedAgentsList.length > 0 && (
                      <div className="mb-3.5 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] px-3 py-2.5">
                        {acceptedAgentsList.map((a) => {
                          const aUid = a.uid || a.id;
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => {
                                setViewingAgentUid(aUid);
                                setActiveModal(null);
                                setAgentDashOpen(true);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-xs font-bold text-[var(--heading)] transition-colors hover:border-[var(--orange)] hover:bg-[var(--banner-bg)]"
                            >
                              {a.photoUrl ? (
                                <img
                                  src={a.photoUrl}
                                  alt={a.name}
                                  loading="lazy"
                                  decoding="async"
                                  referrerPolicy="no-referrer"
                                  style={{
                                    width: 18,
                                    height: 18,
                                    borderRadius: '50%',
                                    objectFit: 'cover',
                                    border: '1px solid var(--orange)',
                                  }}
                                />
                              ) : (
                                <Briefcase size={12} aria-hidden="true" className="text-[var(--orange)]" />
                              )}
                              <span>{a.name}</span>
                              <span className="font-normal text-[var(--muted)]">&mdash; {a.area}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="min-w-0">

            {/* TAB: REVENUE & SALES ANALYTICS */}
            {activeAdminTab === 'paneAnalytics' && (
              <Suspense fallback={<div className="py-8 text-center text-xs font-semibold text-[var(--muted)]">Loading analytics…</div>}>
                <AdminAnalyticsTab
                  listings={listings}
                  payments={payments}
                  agents={agents}
                  agentActivities={agentActivities}
                />
              </Suspense>
            )}

            {/* TAB: FORMAL PRICE OFFERS & NEGOTIATIONS */}
            {activeAdminTab === 'paneOffers' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--heading)]">
                      <Handshake size={16} className="text-[var(--orange)]" aria-hidden="true" />
                      Buyer Price Offers &amp; Negotiations ({offers.length})
                    </h4>
                    <p className="text-xs text-[var(--muted)]">
                      Accept, counter, or reject formal buyer offers on land, houses, rentals, and vehicles.
                    </p>
                  </div>
                </div>
                {offers.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--muted)]">
                    No price offers submitted yet. Buyers can click <strong>Make Offer</strong> on any listing.
                  </div>
                ) : (
                  offers.map((off) => {
                    const draft = counterDrafts[off.id] || {
                      amount: String(off.counterAmountNgn || off.offerAmountNgn),
                      note: off.responseNote || '',
                    };
                    return (
                      <div
                        key={off.id}
                        className="rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <strong className="text-sm text-[var(--heading)]">{off.listingTitle}</strong>
                              <span
                                className={`badge ${
                                  off.status === 'Accepted'
                                    ? 'badge-ok'
                                    : off.status === 'Countered'
                                      ? 'badge-warn'
                                      : off.status === 'Rejected' || off.status === 'Withdrawn'
                                        ? 'badge-sold'
                                        : 'badge-cat'
                                }`}
                                style={{ margin: 0 }}
                              >
                                {off.status}
                              </span>
                            </div>
                            <div className="mt-1 text-[var(--muted)]">
                              Buyer: <strong>{off.buyerName}</strong> ({off.buyerPhone}) &bull; Plan:{' '}
                              <strong>{off.paymentPlan}</strong> &bull; {off.time}
                            </div>
                            <div className="mt-0.5">
                              Asking: <span className="font-mono">{off.listingPrice}</span> &bull; Offer:{' '}
                              <strong className="font-mono text-[var(--price-ink)]">
                                ₦{off.offerAmountNgn.toLocaleString('en-NG')}
                              </strong>
                              {off.counterAmountNgn && (
                                <>
                                  {' '}• Counter:{' '}
                                  <strong className="font-mono text-emerald-600">
                                    ₦{off.counterAmountNgn.toLocaleString('en-NG')}
                                  </strong>
                                </>
                              )}
                            </div>
                            {off.note && <div className="mt-1 text-[var(--ink)]">Buyer Note: {off.note}</div>}
                          </div>
                          <a
                            className="btn btn-outline btn-sm"
                            href={`https://wa.me/${off.buyerPhone.replace(/[^0-9]/g, '').replace(/^0/, '234')}?text=${encodeURIComponent(
                              `Hello ${off.buyerName}, regarding your offer of ₦${off.offerAmountNgn.toLocaleString('en-NG')} on ${off.listingTitle}.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            WhatsApp Buyer
                          </a>
                        </div>
                        {off.status !== 'Withdrawn' && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--divider)] pt-2">
                            <input
                              type="number"
                              min={1000}
                              placeholder="Counter ₦"
                              value={draft.amount}
                              onChange={(e) =>
                                setCounterDrafts((prev) => ({
                                  ...prev,
                                  [off.id]: { ...draft, amount: e.target.value },
                                }))
                              }
                              className="w-32 rounded border border-[var(--border)] bg-[var(--surface-sub)] px-2 py-1 text-xs"
                            />
                            <input
                              type="text"
                              placeholder="Response note..."
                              value={draft.note}
                              onChange={(e) =>
                                setCounterDrafts((prev) => ({
                                  ...prev,
                                  [off.id]: { ...draft, note: e.target.value },
                                }))
                              }
                              className="flex-1 rounded border border-[var(--border)] bg-[var(--surface-sub)] px-2 py-1 text-xs"
                            />
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => void handleRespondOffer(off, 'Accepted', undefined, draft.note)}
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              className="btn btn-orange btn-sm"
                              onClick={() =>
                                void handleRespondOffer(
                                  off,
                                  'Countered',
                                  Number(draft.amount) || off.offerAmountNgn,
                                  draft.note
                                )
                              }
                            >
                              Counter
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => void handleRespondOffer(off, 'Rejected', undefined, draft.note)}
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB: PROPERTY DOCUMENT & LAND TITLE VAULT */}
            {activeAdminTab === 'paneDocs' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--heading)]">
                      <ShieldCheck size={16} className="text-emerald-600" aria-hidden="true" />
                      Property Document &amp; Land Title Vault ({listingDocs.length})
                    </h4>
                    <p className="text-xs text-[var(--muted)]">
                      Verify C of O, R of O, Deeds, and Survey Plans to grant the <strong>Verified Title</strong> badge.
                    </p>
                  </div>
                </div>
                {listings.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {listings.slice(0, 8).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setVaultListing(l)}
                      >
                        <ShieldCheck size={12} aria-hidden="true" />
                        {l.title.slice(0, 26)}
                        {l.titleVerified ? ' ✓' : ''}
                      </button>
                    ))}
                  </div>
                )}
                {listingDocs.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--muted)]">
                    No title documents uploaded yet. Open any listing’s <strong>Title Vault</strong> button to attach a C of O, Deed, or Survey Plan.
                  </div>
                ) : (
                  listingDocs.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-3 text-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <strong className="text-[var(--heading)]">{d.docType}</strong>
                          <span
                            className={`badge ${
                              d.status === 'Verified'
                                ? 'badge-ok'
                                : d.status === 'Rejected'
                                  ? 'badge-sold'
                                  : 'badge-warn'
                            }`}
                            style={{ margin: 0 }}
                          >
                            {d.status}
                          </span>
                        </div>
                        <div className="text-[var(--muted)]">
                          {d.listingTitle} &bull; Ref: <code>{d.refNumber || '—'}</code> &bull; {d.fileName}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        {d.status !== 'Verified' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() =>
                              void handleReviewTitleDoc(d, 'Verified', 'Verified by Admin.')
                            }
                          >
                            Verify
                          </button>
                        )}
                        {d.status !== 'Rejected' && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              void handleReviewTitleDoc(d, 'Rejected', 'Rejected — please re-upload clear copy.')
                            }
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => void handleDeleteTitleDoc(d)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB: AGENT COMMISSION PAYOUTS */}
            {activeAdminTab === 'panePayouts' && (
              <Suspense fallback={<div className="py-8 text-center text-xs font-semibold text-[var(--muted)]">Loading payouts…</div>}>
                <AdminPayoutsTab
                  agents={agents}
                  listings={listings}
                  payouts={commissionPayouts}
                  onCreatePayout={handleCreatePayout}
                  onMarkPayoutStatus={handleMarkPayoutStatus}
                  onDeletePayout={handleDeletePayout}
                  onExportCsv={exportPayoutsCsv}
                />
              </Suspense>
            )}

            {/* TAB: OWNER PROPERTY SUBMISSIONS */}
            {activeAdminTab === 'paneSubmissions' && (
              <div>
                <h3 style={{ color: 'var(--heading)', fontSize: '0.98rem', fontWeight: 800, marginBottom: '0.6rem' }}>
                  Homeowner &amp; Seller Submissions ({ownerSubmissions.length})
                </h3>
                {ownerSubmissions.length === 0 ? (
                  <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    No owner submissions yet. Homeowners and landlords can use{' '}
                    <strong>Sell / List My Property</strong> on the homepage to send drafts here.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: '0.65rem' }}>
                    {ownerSubmissions.map((sub) => (
                      <div key={sub.id} className="chat-msg">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <strong style={{ color: 'var(--heading)' }}>
                            {sub.title} ({sub.price})
                          </strong>
                          <span
                            className={`badge ${
                              sub.status === 'Approved'
                                ? 'badge-ok'
                                : sub.status === 'Rejected'
                                ? 'badge-sold'
                                : 'badge-warn'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.18rem' }}>
                          {sub.category} &bull; {sub.location} &bull; Owner: {sub.ownerName} ({sub.ownerPhone})
                        </div>
                        <div style={{ fontSize: '0.82rem', marginTop: '0.25rem' }}>{sub.description}</div>
                        {sub.titleNote && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--price-ink)', fontWeight: 700, marginTop: '0.15rem' }}>
                            Title Note: {sub.titleNote}
                          </div>
                        )}
                        {sub.photos.length > 0 && (
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                            {sub.photos.map((src, i) => (
                              <img
                                key={i}
                                src={src}
                                alt={`${sub.title} ${i + 1}`}
                                style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }}
                              />
                            ))}
                          </div>
                        )}
                        <div style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                          <input
                            type="text"
                            placeholder="Admin review note..."
                            value={subAdminNotes[sub.id] ?? sub.adminNote ?? ''}
                            onChange={(e) =>
                              setSubAdminNotes((prev) => ({ ...prev, [sub.id]: e.target.value }))
                            }
                            style={{
                              flex: '1 1 180px',
                              padding: '0.32rem 0.55rem',
                              borderRadius: 6,
                              border: '1.5px solid var(--border)',
                              background: 'var(--card)',
                              color: 'var(--heading)',
                              fontSize: '0.78rem',
                            }}
                          />
                          {sub.status !== 'Approved' && (
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() =>
                                void handleApproveOwnerSubmission(sub, subAdminNotes[sub.id] ?? '')
                              }
                            >
                              Approve &amp; Publish
                            </button>
                          )}
                          {sub.status === 'Pending' && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() =>
                                void handleRejectOwnerSubmission(sub, subAdminNotes[sub.id] ?? '')
                              }
                            >
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => void handleDeleteOwnerSubmission(sub.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: DEAL MILESTONES & DISPUTES */}
            {activeAdminTab === 'paneDeals' && (
              <Suspense fallback={<div className="py-8 text-center text-xs font-semibold text-[var(--muted)]">Loading deals…</div>}>
                <DealMilestonesTab
                  isAdmin={true}
                  signedIn={Boolean(firebaseUser)}
                  deals={dealMilestones}
                  disputes={disputes}
                  listings={listings}
                  defaultName="Admin"
                onCreateDeal={handleCreateDealMilestone}
                onUpdateDealStage={handleUpdateDealStage}
                onDeleteDeal={(id) => void handleDeleteDealMilestone(id)}
                onOpenDispute={handleOpenDispute}
                onUpdateDispute={handleUpdateDispute}
                  onDeleteDispute={(id) => void handleDeleteDispute(id)}
                />
              </Suspense>
            )}

            {/* TAB: REFERRAL & TOKEN REWARDS */}
            {activeAdminTab === 'paneReferrals' && (
              <ReferralRewardsCard
                isAdmin={true}
                referrals={referrals}
                onCopyLink={(url) => {
                  navigator.clipboard?.writeText(url).catch(() => {});
                  showToast('Referral link copied!');
                }}
                onAwardBonus={handleAwardReferralBonus}
              />
            )}

            {/* TAB 1: POST LISTING */}
            {activeAdminTab === 'panePost' && (
              <form onSubmit={(e) => void handleAdminCreateListing(e)}>
                <div className="grid-2">
                  <div className="form-group">
                    <label htmlFor="upCat">Category</label>
                    <select
                      id="upCat"
                      value={upCat}
                      onChange={(e) => setUpCat(e.target.value)}
                    >
                      <option value="Land">Land</option>
                      <option value="Houses for Sale">Houses for Sale</option>
                      <option value="Houses for Rent">Houses for Rent</option>
                      <option value="Vehicles">Vehicles</option>
                      <option value="Electronics / Mobile">Electronics / Mobile</option>
                      <option value="Clothes / Fashion">Clothes / Fashion</option>
                      <option value="Food">Food</option>
                      <option value="Apparel & Accessories">Apparel &amp; Accessories</option>
                      <option value="Home Appliances">Home Appliances</option>
                      <option value="Computer & Office">Computer &amp; Office</option>
                      <option value="Home Improvement">Home Improvement</option>
                      <option value="Home & Garden">Home &amp; Garden</option>
                      <option value="Sports & Entertainment">Sports &amp; Entertainment</option>
                      <option value="Office & School Supplies">Office &amp; School Supplies</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="upPrice">Price (₦)</label>
                    <input
                      type="text"
                      id="upPrice"
                      required
                      value={upPrice}
                      onChange={(e) => setUpPrice(e.target.value)}
                      placeholder="e.g. ₦4,500,000"
                    />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label htmlFor="upTitle">Title</label>
                    <input
                      type="text"
                      id="upTitle"
                      required
                      value={upTitle}
                      onChange={(e) => setUpTitle(e.target.value)}
                      placeholder="e.g. 2 Plots at Old GRA Maiduguri"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="upLoc">Location</label>
                    <input
                      type="text"
                      id="upLoc"
                      required
                      value={upLoc}
                      onChange={(e) => setUpLoc(e.target.value)}
                      placeholder="e.g. Old GRA, Maiduguri"
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="upMapArea">Map Pin Area (Optional — Pins listing on Explorer Map View)</label>
                  <select
                    id="upMapArea"
                    value={upMapArea}
                    onChange={(e) => setUpMapArea(e.target.value)}
                  >
                    <option value="">No map pin selected</option>
                    {MAIDUGURI_AREA_PRESETS.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.label}
                      </option>
                    ))}
                  </select>
                </div>
                {upCat === 'Clothes / Fashion' && (
                  <div className="grid-3">
                    <div className="form-group">
                      <label htmlFor="upBrand">Brand (Optional)</label>
                      <input
                        type="text"
                        id="upBrand"
                        value={upBrand}
                        onChange={(e) => setUpBrand(e.target.value)}
                        placeholder="e.g. Nike, Zara, Local Couture"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="upSizes">Sizes (Comma-separated)</label>
                      <input
                        type="text"
                        id="upSizes"
                        value={upSizes}
                        onChange={(e) => setUpSizes(e.target.value)}
                        placeholder="e.g. S, M, L, XL, 42"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="upColors">Colors (Comma-separated)</label>
                      <input
                        type="text"
                        id="upColors"
                        value={upColors}
                        onChange={(e) => setUpColors(e.target.value)}
                        placeholder="e.g. Black, Navy, Gold"
                      />
                    </div>
                  </div>
                )}
                <div className="form-group">
                  <label htmlFor="upAssignedAgent">Assign to Accepted Agent (Optional)</label>
                  <select
                    id="upAssignedAgent"
                    value={upAssignedAgentUid}
                    onChange={(e) => setUpAssignedAgentUid(e.target.value)}
                  >
                    <option value="">Admin Direct (No agent assigned)</option>
                    {agents
                      .filter((a) => a.status === 'Accepted')
                      .map((a) => (
                        <option key={a.id} value={a.uid || a.id}>
                          {a.name} — {a.area}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="upPhotos">
                    Photos (Up to 24 high-resolution photos — Save &amp; display immediately)
                  </label>
                  <input
                    type="file"
                    id="upPhotos"
                    accept="image/*"
                    multiple
                    onChange={(e) => setUpPhotos(e.target.files)}
                  />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label htmlFor="upVideoUrl" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Video size={13} aria-hidden="true" />
                      Video Walkthrough Link (YouTube / Vimeo / MP4)
                    </label>
                    <input
                      type="url"
                      id="upVideoUrl"
                      value={upVideoUrl}
                      onChange={(e) => setUpVideoUrl(e.target.value)}
                      placeholder="https://youtube.com/... or https://.../tour.mp4"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="upVideoFile">Or Upload Video Tour File (Max 25 MB)</label>
                    <input
                      type="file"
                      id="upVideoFile"
                      accept="video/mp4,video/webm,video/quicktime"
                      onChange={(e) => setUpVideoFile(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={upFeatured}
                      onChange={(e) => setUpFeatured(e.target.checked)}
                      style={{ width: 'auto' }}
                    />
                    <Pin size={13} aria-hidden="true" style={{ color: 'var(--orange)' }} />
                    <span>Pin this listing to the top of the Explorer (Featured)</span>
                  </label>
                </div>
                <div className="form-group">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.25rem',
                    }}
                  >
                    <label htmlFor="upDesc" style={{ margin: 0 }}>
                      Description
                    </label>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={aiDescLoading}
                      onClick={() => void generateAiDescription()}
                    >
                      {aiDescLoading ? 'Generating...' : 'AI Description Generator'}
                    </button>
                  </div>
                  <textarea
                    id="upDesc"
                    required
                    value={upDesc}
                    onChange={(e) => setUpDesc(e.target.value)}
                    placeholder="Enter details or click AI Description Generator..."
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="upSocialTarget">Also Share To Social Media</label>
                  <select
                    id="upSocialTarget"
                    value={upSocialTarget}
                    onChange={(e) => setUpSocialTarget(e.target.value)}
                  >
                    <option value="none">Website Explorer Only</option>
                    <option value="whatsapp">WhatsApp Group</option>
                    <option value="facebook">Facebook Group</option>
                    <option value="tiktok">TikTok (@yasheikh.express)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="btn btn-orange"
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  Save &amp; Publish Listing to Website Top
                </button>
                {listings.length > 0 && (
                  <div style={{ marginTop: '1.1rem', paddingTop: '0.9rem', borderTop: '1px solid var(--divider)' }}>
                    <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--heading)', marginBottom: '0.5rem', fontSize: '0.92rem' }}>
                      Assign Existing Listings to Accepted Agents
                    </h4>
                    {listings.map((lst) => (
                      <div
                        key={lst.id}
                        className="chat-msg"
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}
                      >
                        <div>
                          <div className="chat-meta">{lst.category} &middot; {lst.location}</div>
                          <strong>{lst.title}</strong> ({lst.price})
                        </div>
                        <select
                          aria-label={`Assign agent for ${lst.title}`}
                          value={lst.assignedAgentUid || ''}
                          onChange={(e) => void assignListingAgent(lst.id, e.target.value)}
                          style={{
                            padding: '0.35rem 0.55rem',
                            border: '1px solid var(--border)',
                            borderRadius: 6,
                            background: 'var(--card)',
                            color: 'var(--ink)',
                            fontSize: '0.8rem',
                          }}
                        >
                          <option value="">Unassigned (Admin)</option>
                          {agents
                            .filter((a) => a.status === 'Accepted')
                            .map((a) => (
                              <option key={a.id} value={a.uid || a.id}>
                                {a.name}
                              </option>
                            ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            )}

            {/* TAB 2: ADMIN CHAT BUBBLE */}
            {activeAdminTab === 'paneChatBubble' && (
              <div>
                <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: '0.5rem' }}>
                  Connected directly to the website&apos;s bottom-right <strong>Chat Admin</strong> bubble. Replies appear immediately in the user&apos;s chat bubble.
                </p>
                <div className="chat-box" style={{ height: 210 }}>
                  {chatMsgs.length === 0 ? (
                    <p style={{ color: 'var(--muted)' }}>No chat bubble messages yet.</p>
                  ) : (
                    chatMsgs.map((m, i) => (
                      <div
                        key={m.id || i}
                        className={`chat-msg ${m.sender === 'Admin' ? 'admin-reply' : ''}`}
                      >
                        <div
                          className="chat-meta"
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '0.4rem',
                          }}
                        >
                          <span>
                            {m.sender} &bull; {m.time}
                          </span>
                          <button
                            type="button"
                            onClick={() => void deleteChatBubbleMessage(m, i)}
                            aria-label="Delete message"
                            title="Delete message"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#B91C1C',
                              cursor: 'pointer',
                              padding: '0.1rem 0.25rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.2rem',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                            }}
                          >
                            <Trash2 size={12} aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                        <div>{m.text}</div>
                      </div>
                    ))
                  )}
                </div>
                <form
                  onSubmit={(e) => void sendAdminBubbleReply(e)}
                  style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}
                >
                  <input
                    type="text"
                    value={adminReplyInput}
                    onChange={(e) => setAdminReplyInput(e.target.value)}
                    placeholder="Write a direct reply to the user's chat bubble..."
                    required
                    style={{
                      flex: '1 1 220px',
                      padding: '0.5rem 0.65rem',
                      border: '1.5px solid var(--border)',
                      borderRadius: 6,
                    }}
                  />
                  <button type="submit" className="btn btn-orange btn-sm">
                    Reply to Bubble
                  </button>
                  <button
                    type="button"
                    className="btn btn-navy btn-sm"
                    onClick={() => {
                      const lastUser = [...chatMsgs].reverse().find((m) => m.sender !== 'Admin');
                      setAiAgentDraftMsg(lastUser?.text || '');
                      setAiAgentReplyTarget('adminBubble');
                      setAiAgentMode('reply');
                      setAiAgentOpen(true);
                    }}
                  >
                    <Sparkles size={12} aria-hidden="true" />
                    AI Draft
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setChatOpen(true)}
                  >
                    Open Bubble
                  </button>
                </form>
              </div>
            )}

            {/* TAB 3: USER REGISTRATIONS */}
            {activeAdminTab === 'paneUsers' && (
              <div>
                {users.length === 0 ? (
                  <p style={{ color: 'var(--muted)' }}>No user registrations yet.</p>
                ) : (
                  users.map((u) => (
                    <div key={u.id} className="chat-msg">
                      <div className="chat-meta">
                        {u.provider} &bull; {u.time} &bull;{' '}
                        <span
                          className={`badge ${
                            u.status === 'Accepted'
                              ? 'badge-ok'
                              : u.status === 'Rejected'
                              ? 'badge-sold'
                              : 'badge-warn'
                          }`}
                        >
                          {u.status}
                        </span>
                      </div>
                      <div style={{ marginBottom: '0.35rem' }}>
                        <strong>{u.name}</strong> — {u.email} ({u.phone})
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => void updateUserStatus(u.id, 'Accepted')}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => void updateUserStatus(u.id, 'Rejected')}
                        >
                          Reject
                        </button>
                        {confirmDeleteUserId === u.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => void deleteUserPermanently(u.id)}
                            >
                              <Trash2 size={13} aria-hidden="true" />
                              Confirm Delete Forever
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setConfirmDeleteUserId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ borderColor: '#B91C1C', color: '#B91C1C' }}
                            onClick={() => setConfirmDeleteUserId(u.id)}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                            Delete User
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: PAYMENT NOTICES */}
            {activeAdminTab === 'panePayments' && (
              <div>
                <div
                  className="status-banner mb-3"
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    fontSize: '0.8rem',
                  }}
                >
                  <div>
                    <strong>Online Auto-Verification:</strong>{' '}
                    Paystack webhook {payGatewayConfig.paystackWebhookEnabled ? 'Ready' : 'Key Needed'} &bull;{' '}
                    Flutterwave webhook {payGatewayConfig.flutterwaveWebhookEnabled ? 'Ready' : 'Hash Needed'}
                  </div>
                  <button
                    type="button"
                    className="btn btn-navy btn-sm"
                    disabled={autoVerifyBusy}
                    onClick={() => void handleAutoVerifyPayments()}
                  >
                    <RefreshCw size={12} aria-hidden="true" />
                    {autoVerifyBusy ? 'Checking...' : 'Auto-Verify Online Payments'}
                  </button>
                </div>
                {payments.length === 0 ? (
                  <p style={{ color: 'var(--muted)' }}>No payment notices yet.</p>
                ) : (
                  payments.map((p) => {
                    const pStatus = p.status || 'Pending';
                    const draft = paymentDrafts[p.id] || {
                      targetTotal: typeof p.targetTotal === 'number' ? String(p.targetTotal) : '',
                      paidAmount: typeof p.paidAmount === 'number' ? String(p.paidAmount) : '',
                    };
                    const targetNum = typeof p.targetTotal === 'number' ? p.targetTotal : 0;
                    const paidNum = typeof p.paidAmount === 'number' ? p.paidAmount : 0;
                    const remaining = targetNum > 0 ? Math.max(0, targetNum - paidNum) : 0;
                    const progressPct =
                      targetNum > 0 ? Math.min(100, Math.round((paidNum / targetNum) * 100)) : 0;
                    return (
                      <div key={p.id} className="chat-msg">
                        <div className="chat-meta" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
                          <span>{p.type} &bull; {p.time}</span>
                          <span
                            className={`badge ${
                              pStatus === 'Verified'
                                ? 'badge-ok'
                                : pStatus === 'Rejected'
                                ? 'badge-sold'
                                : 'badge-warn'
                            }`}
                            style={{ margin: 0 }}
                          >
                            {pStatus}
                          </span>
                          {p.gateway && p.gateway !== 'Manual' && (
                            <span className="badge badge-cat" style={{ margin: 0 }}>
                              {p.gateway}
                            </span>
                          )}
                        </div>
                        <div style={{ marginBottom: '0.45rem' }}>
                          <strong>{p.payer}</strong> — {p.amount} (Receipt: {p.receipt})
                          {p.reference && (
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                              Ref: <code>{p.reference}</code>
                            </div>
                          )}
                        </div>

                        {targetNum > 0 && (
                          <div style={{ marginBottom: '0.55rem' }}>
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                color: 'var(--heading)',
                                marginBottom: '0.2rem',
                              }}
                            >
                              <span>Paid: {formatNgnAmount(paidNum)} / {formatNgnAmount(targetNum)}</span>
                              <span>Balance: {formatNgnAmount(remaining)} ({progressPct}%)</span>
                            </div>
                            <div
                              style={{
                                width: '100%',
                                height: 7,
                                borderRadius: 999,
                                background: 'var(--border)',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${progressPct}%`,
                                  height: '100%',
                                  background: progressPct >= 100 ? 'var(--success)' : 'var(--orange)',
                                }}
                              />
                            </div>
                          </div>
                        )}

                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '0.35rem',
                            alignItems: 'center',
                            marginBottom: '0.5rem',
                          }}
                        >
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="Target Total (₦)"
                            aria-label="Target Total"
                            value={draft.targetTotal}
                            onChange={(e) =>
                              setPaymentDrafts((prev) => ({
                                ...prev,
                                [p.id]: { ...draft, targetTotal: e.target.value },
                              }))
                            }
                            style={{ width: 130, padding: '0.25rem 0.45rem', fontSize: '0.75rem' }}
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="Paid So Far (₦)"
                            aria-label="Paid So Far"
                            value={draft.paidAmount}
                            onChange={(e) =>
                              setPaymentDrafts((prev) => ({
                                ...prev,
                                [p.id]: { ...draft, paidAmount: e.target.value },
                              }))
                            }
                            style={{ width: 130, padding: '0.25rem 0.45rem', fontSize: '0.75rem' }}
                          />
                          <button
                            type="button"
                            className="btn btn-navy btn-sm"
                            onClick={() => {
                              const t = Number(draft.targetTotal.replace(/[^0-9.]/g, ''));
                              const paid = Number(draft.paidAmount.replace(/[^0-9.]/g, ''));
                              void updatePaymentTracking(p.id, {
                                targetTotal: Number.isFinite(t) ? t : 0,
                                paidAmount: Number.isFinite(paid) ? paid : 0,
                              });
                            }}
                          >
                            Save Balance
                          </button>
                        </div>

                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => void updatePaymentTracking(p.id, { status: 'Verified' })}
                          >
                            <Check size={12} aria-hidden="true" />
                            Verify
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => void updatePaymentTracking(p.id, { status: 'Pending' })}
                          >
                            Set Pending
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => void updatePaymentTracking(p.id, { status: 'Rejected' })}
                          >
                            Reject
                          </button>
                          {(p.receiptUrl || p.receiptData) && (
                            <button
                              type="button"
                              className="btn btn-navy btn-sm"
                              onClick={() => setReceiptPreview(p)}
                            >
                              <Receipt size={13} aria-hidden="true" />
                              View Receipt
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setReceiptPrefill({
                                mode: 'Receipt',
                                payer: p.payer,
                                item: p.type,
                                amount: p.amount,
                                status: pStatus === 'Verified' ? 'PAID' : 'PENDING',
                              });
                              setReceiptGenOpen(true);
                            }}
                          >
                            <Printer size={13} aria-hidden="true" />
                            Print Receipt
                          </button>
                          {p.reference &&
                            (p.gateway === 'Paystack' || p.gateway === 'Flutterwave') &&
                            pStatus !== 'Verified' && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => void verifySingleGatewayPayment(p)}
                              >
                                <RefreshCw size={12} aria-hidden="true" />
                                Check Gateway
                              </button>
                            )}
                          {confirmDeletePaymentId === p.id ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => void deletePaymentPermanently(p.id)}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                                Confirm Delete Forever
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => setConfirmDeletePaymentId(null)}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ borderColor: '#B91C1C', color: '#B91C1C' }}
                              onClick={() => setConfirmDeletePaymentId(p.id)}
                            >
                              <Trash2 size={13} aria-hidden="true" />
                              Delete Payment
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB 5: AGENT APPLICATIONS */}
            {activeAdminTab === 'paneAgents' && (() => {
              const visibleAgents =
                adminAgentsFilter === 'All'
                  ? agents
                  : agents.filter((a) => a.status === adminAgentsFilter);
              return (
                <div>
                  <div className="status-banner mb-3" style={{ fontSize: '0.82rem' }}>
                    <strong>Strict Agent Privacy:</strong> Each agent&apos;s dashboard and records are private to that agent and Admin only. Admin can open any registered agent&apos;s dashboard below (Pending, Accepted, or Rejected).
                  </div>
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {(['All', 'Pending', 'Accepted', 'Rejected'] as const).map((statusKey) => (
                      <button
                        key={statusKey}
                        type="button"
                        className={`tab-btn ${adminAgentsFilter === statusKey ? 'active' : ''}`}
                        onClick={() => setAdminAgentsFilter(statusKey)}
                      >
                        {statusKey}{' '}
                        ({statusKey === 'All'
                          ? agents.length
                          : agents.filter((a) => a.status === statusKey).length})
                      </button>
                    ))}
                  </div>
                  {visibleAgents.length === 0 ? (
                    <p style={{ color: 'var(--muted)' }}>
                      {agents.length === 0
                        ? 'No agent applications yet.'
                        : `No ${adminAgentsFilter.toLowerCase()} agent applications.`}
                    </p>
                  ) : (
                    visibleAgents.map((a) => {
                      const aUid = a.uid || a.id;
                      const countListings = listings.filter(
                        (l) => l.assignedAgentUid === aUid || l.createdByUid === aUid
                      ).length;
                      const countChats = agentChats.filter((m) => m.agentUid === aUid).length;
                      const countActivities = agentActivities.filter(
                        (act) => act.agentUid === aUid
                      ).length;
                      return (
                        <div key={a.id} className="chat-msg">
                          <div className="chat-meta">
                            {a.time} &bull;{' '}
                            <span
                              className={`badge ${
                                a.status === 'Accepted'
                                  ? 'badge-ok'
                                  : a.status === 'Rejected'
                                  ? 'badge-sold'
                                  : 'badge-warn'
                              }`}
                            >
                              {a.status}
                            </span>{' '}
                            {a.verifiedBadge ? (
                              <span
                                className="badge"
                                style={{
                                  background: '#E0F2FE',
                                  color: '#0369A1',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.2rem',
                                }}
                              >
                                <BadgeCheck size={11} aria-hidden="true" />
                                Verified Agent
                              </span>
                            ) : (
                              <span
                                className={`badge ${
                                  a.kycStatus === 'Pending'
                                    ? 'badge-warn'
                                    : a.kycStatus === 'Rejected'
                                    ? 'badge-sold'
                                    : 'badge-cat'
                                }`}
                              >
                                ID: {a.kycStatus || 'Not Submitted'}
                                {a.kycIdType ? ` (${a.kycIdType})` : ''}
                              </span>
                            )}
                          </div>
                          <div style={{ marginBottom: '0.25rem', display: 'flex', alignItems: 'flex-start', gap: '0.55rem' }}>
                            {a.photoUrl ? (
                              <img
                                src={a.photoUrl}
                                alt={a.name}
                                style={{
                                  width: 36,
                                  height: 36,
                                  borderRadius: '50%',
                                  objectFit: 'cover',
                                  flexShrink: 0,
                                  border: '2px solid var(--orange)',
                                }}
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                style={{
                                  width: 36,
                                  height: 36,
                                  borderRadius: '50%',
                                  background: 'var(--navy)',
                                  color: '#FFFFFF',
                                  fontWeight: 800,
                                  fontSize: '0.9rem',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                {(a.name || 'A').charAt(0).toUpperCase()}
                              </span>
                            )}
                            <div>
                              <button
                                type="button"
                                onClick={() => {
                                  setViewingAgentUid(aUid);
                                  setActiveModal(null);
                                  setAgentDashOpen(true);
                                }}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  padding: 0,
                                  color: 'var(--navy)',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  textDecoration: 'underline',
                                  font: 'inherit',
                                }}
                              >
                                {a.name}
                              </button>{' '}
                              ({a.phone}) — Area: {a.area}
                              {a.notes && (
                                <>
                                  <br />
                                  {a.notes}
                                </>
                              )}
                            </div>
                          </div>
                          <div
                            style={{
                              fontSize: '0.78rem',
                              color: 'var(--muted)',
                              fontWeight: 600,
                              marginBottom: '0.45rem',
                            }}
                          >
                            {countListings} {countListings === 1 ? 'Listing' : 'Listings'} &bull;{' '}
                            {countChats} Client {countChats === 1 ? 'Chat' : 'Chats'} &bull;{' '}
                            {countActivities}{' '}
                            {countActivities === 1 ? 'Activity' : 'Activities'}
                            {!a.uid && (
                              <span style={{ color: '#92400E', marginLeft: '0.45rem' }}>
                                &bull; Not linked to Google yet
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => void updateAgentStatus(a.id, 'Accepted')}
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => void updateAgentStatus(a.id, 'Rejected')}
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              className="btn btn-navy btn-sm"
                              onClick={() => {
                                setViewingAgentUid(aUid);
                                setActiveModal(null);
                                setAgentDashOpen(true);
                              }}
                            >
                              <Briefcase size={13} aria-hidden="true" />
                              Open Dashboard / Profile
                            </button>
                            {(a.kycDocUrl || a.kycDocData) && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => setKycPreviewAgent(a)}
                              >
                                <ShieldCheck size={13} aria-hidden="true" />
                                View ID
                              </button>
                            )}
                            {!a.verifiedBadge ? (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ borderColor: '#0284C7', color: '#0369A1' }}
                                onClick={() => void updateAgentKycStatus(a, 'Verified')}
                              >
                                <BadgeCheck size={13} aria-hidden="true" />
                                Approve KYC
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => void updateAgentKycStatus(a, 'Rejected')}
                              >
                                Revoke Badge
                              </button>
                            )}
                            {confirmDeleteAgentId === a.id ? (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => void deleteAgentPermanently(a.id)}
                                >
                                  <Trash2 size={13} aria-hidden="true" />
                                  Confirm Delete Forever
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setConfirmDeleteAgentId(null)}
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{
                                  borderColor: '#B91C1C',
                                  color: '#B91C1C',
                                }}
                                onClick={() => setConfirmDeleteAgentId(a.id)}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                                Delete Agent
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })()}

            {/* TAB 6: TOKENS LEDGER & AUTOMATED RENT REMINDERS */}
            {activeAdminTab === 'paneTokens' && (
              <div className="space-y-4">
                <div className="status-banner">
                  <strong>Latest Issued Token Card:</strong>{' '}
                  <code className="font-mono font-bold">{tokenCardNumber}</code>
                </div>
                <div className="form-group">
                  <label htmlFor="newTokenInput">
                    Issue Token Card Number (Total Supply: 1,000,000,000 &bull; ₦1,000 each)
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="text"
                      id="newTokenInput"
                      value={newTokenInput}
                      onChange={(e) => setNewTokenInput(e.target.value)}
                      placeholder="e.g. YSX-TOKEN-0002-NG"
                    />
                    <button
                      type="button"
                      className="btn btn-orange btn-sm"
                      onClick={() => void issueTokenNumber()}
                    >
                      Issue Token
                    </button>
                  </div>
                </div>

                {/* PER-USER TOKEN WALLET LEDGER */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-extrabold text-[var(--heading)]">
                      Per-User Token Wallet Ledger ({tokenWallets.length})
                    </h4>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        downloadCsv(
                          'yasheikh-token-ledger.csv',
                          ['Time', 'User', 'Email', 'Type', 'Amount', 'Unit Price (NGN)', 'Note'],
                          tokenLedger.map((e) => [
                            e.time,
                            e.userName,
                            e.userEmail,
                            e.type,
                            e.amount,
                            e.unitPriceNgn,
                            e.note,
                          ])
                        )
                      }
                    >
                      <Download size={12} aria-hidden="true" />
                      Export Ledger CSV
                    </button>
                  </div>
                  <form onSubmit={(e) => void handleAdjustTokenWallet(e)} className="grid-3 mb-2">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="walletTargetUid">Select User</label>
                      <select
                        id="walletTargetUid"
                        value={walletTargetUid}
                        onChange={(e) => setWalletTargetUid(e.target.value)}
                        required
                      >
                        <option value="">Choose registered user...</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.uid || u.id}>
                            {u.name} ({u.email})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="walletTxType">Action &amp; Quantity</label>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <select
                          id="walletTxType"
                          value={walletTxType}
                          onChange={(e) => setWalletTxType(e.target.value as 'Issue' | 'Bonus' | 'Debit')}
                        >
                          <option value="Issue">Issue (+)</option>
                          <option value="Bonus">Bonus (+)</option>
                          <option value="Debit">Debit (-)</option>
                        </select>
                        <input
                          type="number"
                          min={1}
                          value={walletTxAmount}
                          onChange={(e) => setWalletTxAmount(e.target.value)}
                          style={{ width: 78 }}
                        />
                      </div>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="walletTxNote">Note &amp; Submit</label>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <input
                          type="text"
                          id="walletTxNote"
                          value={walletTxNote}
                          onChange={(e) => setWalletTxNote(e.target.value)}
                          placeholder="e.g. Opay paid"
                        />
                        <button type="submit" className="btn btn-navy btn-sm">
                          Update
                        </button>
                      </div>
                    </div>
                  </form>
                  {tokenWallets.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {tokenWallets.map((w) => (
                        <span key={w.id} className="pill">
                          {w.userName}: <strong>{w.balance}</strong> tok
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="chat-box" style={{ height: 110 }}>
                    {tokenLedger.length === 0 ? (
                      <p style={{ color: 'var(--muted)' }}>No wallet transactions yet.</p>
                    ) : (
                      tokenLedger.map((entry) => (
                        <div key={entry.id} className="chat-msg">
                          <div className="chat-meta">{entry.time} &bull; {entry.type}</div>
                          <div>
                            <strong>{entry.userName}</strong>: {entry.type === 'Debit' ? '-' : '+'}
                            {entry.amount} token(s) ({entry.note})
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* AUTOMATED MONTHLY / ANNUAL RENT DUE REMINDERS */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-3">
                  <h4 className="mb-2 text-sm font-extrabold text-[var(--heading)]">
                    Automated Rent Due Reminders ({rentReminders.length})
                  </h4>
                  <form onSubmit={(e) => void handleAddRentReminder(e)} className="space-y-2 mb-3">
                    <div className="grid-3">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label htmlFor="remTenantName">Tenant Name</label>
                        <input
                          id="remTenantName"
                          type="text"
                          required
                          value={remTenantName}
                          onChange={(e) => setRemTenantName(e.target.value)}
                          placeholder="e.g. Ibrahim Musa"
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label htmlFor="remTenantPhone">Tenant Phone / WhatsApp</label>
                        <input
                          id="remTenantPhone"
                          type="tel"
                          required
                          value={remTenantPhone}
                          onChange={(e) => setRemTenantPhone(e.target.value)}
                          placeholder="0803..."
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label htmlFor="remTenantUid">Link Registered User (Optional)</label>
                        <select
                          id="remTenantUid"
                          value={remTenantUid}
                          onChange={(e) => {
                            const uidVal = e.target.value;
                            setRemTenantUid(uidVal);
                            const matched = users.find((u) => (u.uid || u.id) === uidVal);
                            if (matched) {
                              if (!remTenantName) setRemTenantName(matched.name);
                              if (!remTenantEmail) setRemTenantEmail(matched.email);
                            }
                          }}
                        >
                          <option value="">Optional user link...</option>
                          {users.map((u) => (
                            <option key={u.id} value={u.uid || u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid-3">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label htmlFor="remPropertyTitle">Property</label>
                        <input
                          id="remPropertyTitle"
                          type="text"
                          required
                          value={remPropertyTitle}
                          onChange={(e) => setRemPropertyTitle(e.target.value)}
                          placeholder="e.g. 3-Bed Flat, Old GRA"
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label htmlFor="remAmount">Amount (₦) &amp; Cycle</label>
                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                          <input
                            id="remAmount"
                            type="text"
                            inputMode="numeric"
                            value={remAmount}
                            onChange={(e) => setRemAmount(e.target.value)}
                            placeholder="500000"
                          />
                          <select
                            value={remCycle}
                            onChange={(e) => setRemCycle(e.target.value as 'Monthly' | 'Annual')}
                          >
                            <option value="Monthly">Monthly</option>
                            <option value="Annual">Annual</option>
                          </select>
                        </div>
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label htmlFor="remDueDate">Next Due Date</label>
                        <input
                          id="remDueDate"
                          type="date"
                          required
                          value={remDueDate}
                          onChange={(e) => setRemDueDate(e.target.value)}
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <input
                        type="email"
                        value={remTenantEmail}
                        onChange={(e) => setRemTenantEmail(e.target.value)}
                        placeholder="Tenant email (optional, for email reminders)"
                        style={{ flex: '1 1 200px', padding: '0.45rem 0.6rem', border: '1.5px solid var(--border)', borderRadius: 6, fontSize: '0.84rem' }}
                      />
                      <button type="submit" className="btn btn-orange btn-sm">
                        Schedule Rent Reminder
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2">
                    {rentReminders.length === 0 ? (
                      <p className="text-xs text-[var(--muted)]">No rent reminders scheduled yet.</p>
                    ) : (
                      rentReminders.map((rem) => {
                        const todayStr = new Date().toISOString().slice(0, 10);
                        const diffDays = Math.ceil(
                          (new Date(rem.nextDueDate).getTime() - new Date(todayStr).getTime()) / 86400000
                        );
                        const isOverdue = !Number.isNaN(diffDays) && diffDays < 0;
                        const isDueSoon = !Number.isNaN(diffDays) && diffDays >= 0 && diffDays <= 7;
                        const waPhone = rem.tenantPhone.replace(/[^\d]/g, '').replace(/^0/, '234');
                        const waText = encodeURIComponent(
                          `Assalamu Alaikum ${rem.tenantName}, friendly reminder from Yasheikh Express: your ${rem.cycle.toLowerCase()} rent of ₦${rem.amountNgn.toLocaleString('en-NG')} for ${rem.propertyTitle} is due on ${rem.nextDueDate}.`
                        );
                        return (
                          <div key={rem.id} className="chat-msg">
                            <div className="chat-meta flex flex-wrap items-center gap-2">
                              <span>Due: {rem.nextDueDate} ({rem.cycle})</span>
                              <span className={`badge ${isOverdue ? 'badge-sold' : isDueSoon ? 'badge-warn' : 'badge-ok'}`} style={{ margin: 0 }}>
                                {isOverdue ? `OVERDUE (${Math.abs(diffDays)}d)` : isDueSoon ? `DUE IN ${diffDays}d` : 'UPCOMING'}
                              </span>
                            </div>
                            <div className="text-xs">
                              <strong>{rem.tenantName}</strong> ({rem.tenantPhone}) &mdash; {rem.propertyTitle} &bull;{' '}
                              <strong>₦{rem.amountNgn.toLocaleString('en-NG')}</strong>
                              {rem.lastRemindedAt && (
                                <span className="ml-2 text-[var(--muted)]">(Last reminded: {rem.lastRemindedAt})</span>
                              )}
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                className="btn btn-navy btn-sm"
                                onClick={() => void handleSendRentReminder(rem)}
                              >
                                <Bell size={11} aria-hidden="true" />
                                Send Alert
                              </button>
                              <a
                                href={`https://wa.me/${waPhone}?text=${waText}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-orange btn-sm"
                              >
                                WhatsApp Reminder
                              </a>
                              <button
                                type="button"
                                className="btn btn-success btn-sm"
                                onClick={() => void handleMarkRentPaidAndRoll(rem)}
                              >
                                Mark Paid &amp; Next Cycle
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ borderColor: '#B91C1C', color: '#B91C1C' }}
                                onClick={() => void handleDeleteRentReminder(rem.id)}
                              >
                                <Trash2 size={11} aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="chat-box" style={{ height: 100 }}>
                  {tokenLog.length === 0 ? (
                    <p style={{ color: 'var(--muted)' }}>No token card numbers issued yet.</p>
                  ) : (
                    tokenLog.map((t, idx) => (
                      <div key={t.id || idx} className="chat-msg">
                        <div className="chat-meta">{t.time}</div>
                        <div>Issued Card: <strong>{t.num}</strong></div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB: TOOLS & EXPLORER */}
            {activeAdminTab === 'paneTools' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div className="status-banner" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
                    <Wrench size={15} aria-hidden="true" />
                    Marketplace Smart Tools
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                    <span className="pill">
                      {filteredListings.length} Shown ({listings.length} Total)
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-navy btn-sm"
                    onClick={() => {
                      setActiveToolTab('vision');
                      setToolsOpen(true);
                    }}
                  >
                    <Sparkles size={13} aria-hidden="true" />
                    AI Smart Match
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setActiveToolTab('chat');
                      setToolsOpen(true);
                    }}
                  >
                    <MessageSquare size={13} aria-hidden="true" />
                    AI Chat &amp; Search
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setActiveToolTab('voice');
                      setToolsOpen(true);
                    }}
                  >
                    <Mic size={13} aria-hidden="true" />
                    Live Voice
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setActiveToolTab('genie');
                      setToolsOpen(true);
                    }}
                  >
                    <Box size={13} aria-hidden="true" />
                    Virtual Tours
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setActiveToolTab('workspace');
                      setToolsOpen(true);
                    }}
                  >
                    <FolderKanban size={13} aria-hidden="true" />
                    Workspace Hub
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setCalcInitial({});
                      setCalcOpen(true);
                    }}
                  >
                    <Calculator size={13} aria-hidden="true" />
                    Installment Calc
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setReceiptPrefill({ mode: 'Receipt' });
                      setReceiptGenOpen(true);
                    }}
                  >
                    <Printer size={13} aria-hidden="true" />
                    Receipt / Invoice
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setCompareOpen(true)}
                  >
                    <Scale size={13} aria-hidden="true" />
                    Compare ({compareIds.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setAlertsOpen(true)}
                  >
                    <Bell size={13} aria-hidden="true" />
                    Alerts ({priceAlerts.reduce(
                      (sum, a) => sum + matchAlertListings(a, listings, parseListingPrice).length,
                      0
                    )})
                  </button>
                  <button
                    type="button"
                    className="btn btn-orange btn-sm"
                    onClick={() => setSavedDrawerOpen(true)}
                  >
                    <Bookmark size={13} aria-hidden="true" />
                    Saved &amp; Inquiries ({favorites.length})
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setActiveToolTab('maps');
                      setToolsOpen(true);
                    }}
                  >
                    <MapIcon size={13} aria-hidden="true" />
                    Interactive Map Tools
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setActiveModal(null);
                      setExplorerViewMode('grid');
                      document.getElementById('explorerSection')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    <LayoutGrid size={13} aria-hidden="true" />
                    Jump to Public Listings
                  </button>
                </div>
              </div>
            )}

            {/* TAB: AGENT ACTIVITY LOG */}
            {activeAdminTab === 'paneActivity' && (() => {
              const filteredActivities =
                adminActivityAgentFilter === 'all'
                  ? agentActivities
                  : agentActivities.filter((act) => act.agentUid === adminActivityAgentFilter);
              return (
                <div>
                  <div className="grid-2" style={{ marginBottom: '0.85rem' }}>
                    <div className="chat-msg" style={{ margin: 0 }}>
                      <div className="chat-meta">Registered / Accepted Agents</div>
                      <div style={{ fontWeight: 800, color: 'var(--heading)', fontSize: '1.05rem' }}>
                        {agents.length} Registered ({agents.filter((a) => a.status === 'Accepted').length} Accepted)
                      </div>
                    </div>
                    <div className="chat-msg" style={{ margin: 0 }}>
                      <div className="chat-meta">Client Chats / Activity Events</div>
                      <div style={{ fontWeight: 800, color: 'var(--heading)', fontSize: '1.05rem' }}>
                        {agentChats.length} Chats &bull; {agentActivities.length} Events
                      </div>
                    </div>
                  </div>
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <label htmlFor="adminActFilter" className="text-xs font-bold text-[var(--heading)]">
                      Filter by Agent:
                    </label>
                    <select
                      id="adminActFilter"
                      value={adminActivityAgentFilter}
                      onChange={(e) => setAdminActivityAgentFilter(e.target.value)}
                      className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                    >
                      <option value="all">All Registered Agents</option>
                      {agents.map((a) => (
                        <option key={a.id} value={a.uid || a.id}>
                          {a.name} — {a.area} [{a.status}]
                        </option>
                      ))}
                    </select>
                    {adminActivityAgentFilter !== 'all' && (
                      <button
                        type="button"
                        className="btn btn-navy btn-sm"
                        onClick={() => {
                          setViewingAgentUid(adminActivityAgentFilter);
                          setActiveModal(null);
                          setAgentDashOpen(true);
                        }}
                      >
                        <Briefcase size={13} aria-hidden="true" />
                        Open Dashboard
                      </button>
                    )}
                    {filteredActivities.length > 0 && (
                      confirmClearActivities ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              void clearActivitiesPermanently(filteredActivities.map((act) => act.id))
                            }
                          >
                            <Trash2 size={13} aria-hidden="true" />
                            Confirm Delete All ({filteredActivities.length})
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setConfirmClearActivities(false)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ borderColor: '#B91C1C', color: '#B91C1C' }}
                          onClick={() => setConfirmClearActivities(true)}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          Clear Shown ({filteredActivities.length})
                        </button>
                      )
                    )}
                  </div>
                  {filteredActivities.length === 0 ? (
                    <p style={{ color: 'var(--muted)' }}>
                      No agent activities logged for this selection yet.
                    </p>
                  ) : (
                    filteredActivities.map((act) => (
                      <div key={act.id} className="chat-msg">
                        <div className="chat-meta" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <Activity size={12} aria-hidden="true" />
                          <span>{act.time}</span> &bull;{' '}
                          <span className="badge badge-cat">{act.action}</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (act.agentUid) {
                                setViewingAgentUid(act.agentUid);
                                setActiveModal(null);
                                setAgentDashOpen(true);
                              }
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              color: 'var(--navy)',
                              fontWeight: 800,
                              cursor: act.agentUid ? 'pointer' : 'default',
                              textDecoration: act.agentUid ? 'underline' : 'none',
                              font: 'inherit',
                            }}
                          >
                            {act.agentName}
                          </button>
                        </div>
                        <div style={{ fontSize: '0.86rem', marginBottom: '0.4rem' }}>{act.summary}</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                          {confirmDeleteActivityId === act.id ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => void deleteActivityPermanently(act.id)}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                                Confirm Delete Forever
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => setConfirmDeleteActivityId(null)}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ borderColor: '#B91C1C', color: '#B91C1C' }}
                              onClick={() => setConfirmDeleteActivityId(act.id)}
                            >
                              <Trash2 size={13} aria-hidden="true" />
                              Delete Activity
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })()}

            {/* TAB: REPORTS & REVIEWS MODERATION */}
            {activeAdminTab === 'paneReports' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--heading)', marginBottom: '0.45rem' }}>
                    Flagged Listing Reports ({reports.length})
                  </h4>
                  {reports.length === 0 ? (
                    <p style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>No listing reports submitted yet.</p>
                  ) : (
                    reports.map((rep) => (
                      <div key={rep.id} className="chat-msg">
                        <div className="chat-meta" style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                          <span>{rep.time} &bull; Reporter: {rep.reporterName}</span>
                          <span
                            className={`badge ${
                              rep.status === 'Resolved'
                                ? 'badge-ok'
                                : rep.status === 'Dismissed'
                                ? 'badge-cat'
                                : 'badge-sold'
                            }`}
                            style={{ margin: 0 }}
                          >
                            {rep.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.84rem', marginBottom: '0.4rem' }}>
                          <strong>{rep.listingTitle}</strong> — <em>{rep.reason}</em>
                          {rep.details && <div style={{ color: 'var(--muted)', marginTop: 2 }}>{rep.details}</div>}
                        </div>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => void updateReportStatus(rep.id, 'Resolved')}
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => void updateReportStatus(rep.id, 'Dismissed')}
                          >
                            Dismiss
                          </button>
                          {confirmDeleteReportId === rep.id ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => void deleteReport(rep.id)}
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => setConfirmDeleteReportId(null)}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ borderColor: '#B91C1C', color: '#B91C1C' }}
                              onClick={() => setConfirmDeleteReportId(rep.id)}
                            >
                              <Trash2 size={12} aria-hidden="true" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div>
                  <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--heading)', marginBottom: '0.45rem' }}>
                    Buyer Reviews ({reviews.length})
                  </h4>
                  {reviews.length === 0 ? (
                    <p style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>No buyer reviews yet.</p>
                  ) : (
                    reviews.map((rev) => (
                      <div key={rev.id} className="chat-msg">
                        <div className="chat-meta">
                          {rev.listingTitle} &bull; {rev.authorName} &bull; {rev.rating}/5 ★ &bull; {rev.time}
                        </div>
                        <div style={{ fontSize: '0.84rem', marginBottom: '0.4rem' }}>{rev.comment}</div>
                        {confirmDeleteReviewId === rev.id ? (
                          <div style={{ display: 'flex', gap: '0.35rem' }}>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => void deleteReview(rev.id)}
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setConfirmDeleteReviewId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ borderColor: '#B91C1C', color: '#B91C1C' }}
                            onClick={() => setConfirmDeleteReviewId(rev.id)}
                          >
                            <Trash2 size={12} aria-hidden="true" />
                            Delete Review
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB: PROPERTY INSPECTIONS */}
            {activeAdminTab === 'paneInspections' && (
              <div>
                <div className="status-banner mb-3" style={{ fontSize: '0.82rem' }}>
                  <strong>Property Inspection Bookings:</strong> Review and confirm site visits requested by buyers. Assigned accepted agents can also manage bookings from their private dashboard.
                </div>
                {inspections.length === 0 ? (
                  <p style={{ color: 'var(--muted)' }}>No property inspection bookings yet.</p>
                ) : (
                  inspections.map((b) => (
                    <div key={b.id} className="chat-msg">
                      <div className="chat-meta" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
                        <span>{b.preferredDate} at {b.preferredTime}</span>
                        <span
                          className={`badge ${
                            b.status === 'Confirmed'
                              ? 'badge-ok'
                              : b.status === 'Completed'
                              ? 'badge-cat'
                              : b.status === 'Cancelled'
                              ? 'badge-sold'
                              : 'badge-warn'
                          }`}
                          style={{ margin: 0 }}
                        >
                          {b.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--heading)' }}>
                        {b.listingTitle}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: '0.35rem' }}>
                        {b.listingLocation} &bull; Buyer: <strong>{b.buyerName}</strong> ({b.buyerPhone})
                        {b.agentName ? ` · Agent: ${b.agentName}` : ''}
                      </div>
                      {b.note && (
                        <p style={{ fontSize: '0.8rem', marginBottom: '0.4rem' }}>Note: {b.note}</p>
                      )}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {b.status === 'Pending' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => void updateInspectionStatus(b.id, 'Confirmed')}
                          >
                            Confirm Visit
                          </button>
                        )}
                        {b.status === 'Confirmed' && (
                          <button
                            type="button"
                            className="btn btn-navy btn-sm"
                            onClick={() => void updateInspectionStatus(b.id, 'Completed')}
                          >
                            Mark Completed
                          </button>
                        )}
                        {b.status !== 'Cancelled' && b.status !== 'Completed' && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => void updateInspectionStatus(b.id, 'Cancelled')}
                          >
                            Cancel
                          </button>
                        )}
                        {confirmDeleteInspectionId === b.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => void deleteInspectionPermanently(b.id)}
                            >
                              <Trash2 size={12} aria-hidden="true" />
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setConfirmDeleteInspectionId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ borderColor: '#B91C1C', color: '#B91C1C' }}
                            onClick={() => setConfirmDeleteInspectionId(b.id)}
                          >
                            <Trash2 size={12} aria-hidden="true" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL 5: LISTING DETAIL & 24-PHOTO GALLERY */}
      {activeModal === 'detailModal' && detailItem && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detailTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="modal-panel" style={{ maxWidth: 680 }}>
            <div className="modal-head">
              <h3
                id="detailTitle"
                className="m-0 pr-2 leading-snug"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {detailItem.title}
              </h3>
              <button
                type="button"
                aria-label="Close listing details"
                onClick={() => setActiveModal(null)}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] text-[var(--heading)] transition-colors hover:border-[var(--orange)]"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
            {detailItem.photos?.length > 0 ? (
              <div className="mb-3.5 flex flex-col gap-2">
                <div className="relative overflow-hidden rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)]">
                  <img
                    src={detailItem.photos[Math.min(detailPhotoIdx, detailItem.photos.length - 1)]}
                    alt={`${detailItem.title} photo ${Math.min(detailPhotoIdx, detailItem.photos.length - 1) + 1}`}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="aspect-[16/10] w-full object-cover block"
                  />
                  {detailItem.photos.length > 1 && (
                    <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums backdrop-blur-xs">
                      {Math.min(detailPhotoIdx, detailItem.photos.length - 1) + 1} / {detailItem.photos.length}
                    </span>
                  )}
                </div>
                {detailItem.photos.length > 1 && (
                  <div className="ysx-no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
                    {detailItem.photos.map((src, i) => {
                      const active = i === Math.min(detailPhotoIdx, detailItem.photos.length - 1);
                      return (
                        <button
                          key={i}
                          type="button"
                          aria-label={`View photo ${i + 1}`}
                          aria-pressed={active}
                          onClick={() => setDetailPhotoIdx(i)}
                          className={`shrink-0 overflow-hidden rounded-lg border-2 p-0 cursor-pointer transition-all ${
                            active
                              ? 'border-[var(--orange)] opacity-100'
                              : 'border-[var(--border-soft)] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={src}
                            alt={`${detailItem.title} thumbnail ${i + 1}`}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-14 w-20 object-cover block"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="mb-3.5 flex aspect-[16/9] w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#06234F] to-[#0A3678]">
                <OfficialLogoSvg size={56} showWordmark={false} />
              </div>
            )}
            {(() => {
              const resolved = resolveListingVideo(detailItem.videoUrl);
              if (!resolved) return null;
              return (
                <div className="mb-3 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] p-2">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[var(--heading)]">
                    <Video size={13} className="text-[var(--orange)]" aria-hidden="true" />
                    {copy.videoTour}
                  </div>
                  {resolved.kind === 'iframe' ? (
                    <iframe
                      title={`Video tour for ${detailItem.title}`}
                      src={resolved.embedUrl}
                      className="h-56 w-full rounded-md border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : resolved.kind === 'video' ? (
                    <video
                      src={resolved.src}
                      controls
                      preload="metadata"
                      className="max-h-64 w-full rounded-md bg-black"
                    />
                  ) : (
                    <a
                      href={resolved.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-navy btn-sm"
                    >
                      <Video size={13} aria-hidden="true" />
                      Open Video Walkthrough
                    </a>
                  )}
                </div>
              );
            })()}
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
              <div className="price-tag" style={{ fontSize: '1.35rem', margin: 0 }}>
                {detailItem.price}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                {detailItem.sold && (
                  <span className="text-[#B91C1C] dark:text-[#FCA5A5]">SOLD</span>
                )}
                {detailItem.featured && (
                  <span className="inline-flex items-center gap-1 text-[#92400E] dark:text-[#FDE68A]">
                    <Pin size={11} aria-hidden="true" />
                    {copy.featuredBadge}
                  </span>
                )}
                {detailItem.titleVerified && (
                  <span className="inline-flex items-center gap-1 text-[#15803D] dark:text-[#86EFAC]">
                    <ShieldCheck size={12} aria-hidden="true" />
                    Verified Title
                  </span>
                )}
              </div>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: '0.65rem' }}>
              {detailItem.category} &middot; {detailItem.location}
              {detailItem.brand ? ` · Brand: ${detailItem.brand}` : ''}
              {detailItem.assignedAgentName ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                  {' · '}Agent: {detailItem.assignedAgentName}
                  {agents.some(
                    (ag) =>
                      (ag.uid === detailItem.assignedAgentUid ||
                        ag.id === detailItem.assignedAgentUid) &&
                      ag.verifiedBadge
                  ) && (
                    <BadgeCheck
                      size={13}
                      style={{ color: '#0284C7' }}
                      aria-label="Verified Agent"
                    />
                  )}
                </span>
              ) : null}
            </p>
            {(detailItem.sizes?.length || detailItem.colors?.length) ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginBottom: '0.75rem' }}>
                {detailItem.sizes && detailItem.sizes.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--heading)', marginBottom: '0.25rem' }}>
                      Select Size
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {detailItem.sizes.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          className={`tab-btn ${selectedSize === sz ? 'active' : ''}`}
                          onClick={() => setSelectedSize(sz)}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {detailItem.colors && detailItem.colors.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--heading)', marginBottom: '0.25rem' }}>
                      Select Color
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {detailItem.colors.map((cl) => (
                        <button
                          key={cl}
                          type="button"
                          className={`tab-btn ${selectedColor === cl ? 'active' : ''}`}
                          onClick={() => setSelectedColor(cl)}
                        >
                          {cl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
            <p style={{ fontSize: '0.9rem', marginBottom: '0.85rem' }}>{detailItem.description}</p>
            <div className="form-group" style={{ marginBottom: '0.85rem' }}>
              <label htmlFor="detailInquiryNote">Quick Inquiry Note (Optional — Logged to Inquiry History)</label>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <input
                  id="detailInquiryNote"
                  type="text"
                  value={inquiryNote}
                  onChange={(e) => setInquiryNote(e.target.value)}
                  placeholder="Ask about availability, inspection, or delivery..."
                  style={{ flex: '1 1 220px' }}
                />
                <button
                  type="button"
                  className="btn btn-navy btn-sm"
                  onClick={() => {
                    const variant = [
                      selectedSize ? `Size: ${selectedSize}` : '',
                      selectedColor ? `Color: ${selectedColor}` : '',
                    ]
                      .filter(Boolean)
                      .join(', ');
                    void logInquiry(detailItem, 'Form', inquiryNote, variant || undefined);
                    setInquiryNote('');
                  }}
                >
                  Save Inquiry
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <a
                className="btn btn-orange btn-sm"
                href={`https://wa.me/2348107041096?text=${encodeURIComponent(
                  `Hello Yasheikh Express, I want to chat about: ${detailItem.title} (${detailItem.price})${
                    selectedSize ? ` | Size: ${selectedSize}` : ''
                  }${selectedColor ? ` | Color: ${selectedColor}` : ''}${
                    inquiryNote.trim() ? ` | Note: ${inquiryNote.trim()}` : ''
                  }`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  const variant = [
                    selectedSize ? `Size: ${selectedSize}` : '',
                    selectedColor ? `Color: ${selectedColor}` : '',
                  ]
                    .filter(Boolean)
                    .join(', ');
                  void logInquiry(detailItem, 'WhatsApp', inquiryNote, variant || undefined);
                }}
              >
                Chat on WhatsApp
              </a>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setAiAgentListingCtx({
                    title: detailItem.title,
                    price: detailItem.price,
                    category: detailItem.category,
                  });
                  setAiAgentDraftMsg(
                    inquiryNote.trim() ||
                      `Hello, is "${detailItem.title}" (${detailItem.price}) still available?`
                  );
                  setAiAgentReplyTarget('bubble');
                  setAiAgentMode('reply');
                  setAiAgentOpen(true);
                }}
              >
                <Sparkles size={13} aria-hidden="true" />
                AI Reply / Info
              </button>
              {!detailItem.sold && (() => {
                const unitPrice = Number(
                  String(detailItem.price || '').replace(/[^\d.]/g, '')
                );
                const hasUnit = Number.isFinite(unitPrice) && unitPrice > 0;
                const total = hasUnit ? unitPrice * detailQty : 0;
                return (
                  <>
                    <div
                      aria-label="Select quantity"
                      className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-sub)]"
                    >
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                        className="inline-flex h-8 w-7 cursor-pointer items-center justify-center border-none bg-transparent text-sm font-extrabold text-[var(--heading)]"
                      >
                        −
                      </button>
                      <span className="min-w-[24px] text-center text-xs font-extrabold tabular-nums text-[var(--heading)]">
                        {detailQty}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setDetailQty((q) => Math.min(999, q + 1))}
                        className="inline-flex h-8 w-7 cursor-pointer items-center justify-center border-none bg-transparent text-sm font-extrabold text-[var(--heading)]"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn btn-orange btn-sm"
                      onClick={() => {
                        const variantLabel = [selectedSize, selectedColor]
                          .filter(Boolean)
                          .join(', ');
                        const desc = `${detailQty}× ${detailItem.title}${variantLabel ? ` (${variantLabel})` : ''}`;
                        setPayType(detailItem.category || 'Order / Item Payment');
                        setPayAmount(
                          hasUnit
                            ? `₦${total.toLocaleString('en-NG')} (${desc})`
                            : `${detailItem.price} (${desc})`
                        );
                        if (hasUnit) {
                          setCheckoutAmount(String(total));
                        }
                        setCheckoutPurpose(desc);
                        if (firebaseUser?.displayName && !payPayer) {
                          setPayPayer(firebaseUser.displayName);
                        }
                        if (firebaseUser?.email && !checkoutEmail) {
                          setCheckoutEmail(firebaseUser.email);
                        }
                        setActiveModal(null);
                        setSimplePayOpen(true);
                      }}
                    >
                      <CreditCard size={13} aria-hidden="true" />
                      {hasUnit ? `Buy Now · ₦${total.toLocaleString('en-NG')}` : 'Buy Now'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setOfferListing(detailItem)}
                    >
                      <Handshake size={13} aria-hidden="true" />
                      Make Offer
                    </button>
                  </>
                );
              })()}
              {(isAdminUnlocked ||
                (firebaseUser &&
                  (detailItem.createdByUid === firebaseUser.uid ||
                    detailItem.assignedAgentUid === firebaseUser.uid))) && (
                <>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setVaultListing(detailItem)}
                  >
                    <ShieldCheck size={13} aria-hidden="true" />
                    Title Vault
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setAgreementListing(detailItem);
                      setAgreementModalOpen(true);
                    }}
                  >
                    <FileSignature size={13} aria-hidden="true" />
                    Agreement / Receipt
                  </button>
                </>
              )}
              <button
                type="button"
                className="btn btn-navy btn-sm"
                onClick={() => {
                  const variant = [
                    selectedSize ? `Size: ${selectedSize}` : '',
                    selectedColor ? `Color: ${selectedColor}` : '',
                  ]
                    .filter(Boolean)
                    .join(', ');
                  void logInquiry(detailItem, 'Admin Chat', inquiryNote, variant || undefined);
                  setActiveModal(null);
                  setChatOpen(true);
                }}
              >
                Chat Admin Now
              </button>
              {detailItem.assignedAgentUid && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    const target = detailItem;
                    setActiveModal(null);
                    setClientAgentChatListing(target);
                  }}
                >
                  <MessageSquare size={13} aria-hidden="true" />
                  Chat Agent ({detailItem.assignedAgentName || 'Agent'})
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => void toggleFavorite(detailItem)}
              >
                <Bookmark size={13} aria-hidden="true" />
                {favorites.some((f) => f.listingId === detailItem.id) ? 'Saved' : 'Save Listing'}
              </button>
              {isAdminUnlocked && (
                <>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setCompareIds((prev) => {
                        if (prev.includes(detailItem.id)) {
                          showToast('Removed from comparison.');
                          return prev.filter((id) => id !== detailItem.id);
                        }
                        if (prev.length >= 3) {
                          showToast('Compare up to 3 listings at a time.');
                          return prev;
                        }
                        showToast('Added to comparison tray.');
                        return [...prev, detailItem.id];
                      });
                    }}
                  >
                    <Scale size={13} aria-hidden="true" />
                    {compareIds.includes(detailItem.id) ? 'Comparing' : 'Compare'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setActiveModal(null);
                      setActiveToolTab('maps');
                      setToolsOpen(true);
                    }}
                  >
                    Map &amp; Route
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      const parsed = parseListingPrice(detailItem.price);
                      setCalcInitial({
                        price: parsed === Number.MAX_SAFE_INTEGER ? undefined : parsed,
                        title: detailItem.title,
                      });
                      setActiveModal(null);
                      setCalcOpen(true);
                    }}
                  >
                    <Calculator size={13} aria-hidden="true" />
                    Calculate Installments
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setActiveModal(null);
                      setActiveToolTab('vision');
                      setToolsOpen(true);
                    }}
                  >
                    AI Inspect Photo / Deed
                  </button>
                </>
              )}
              {(isAdminUnlocked ||
                (firebaseUser &&
                  (detailItem.createdByUid === firebaseUser.uid ||
                    detailItem.assignedAgentUid === firebaseUser.uid))) && (
                <button
                  type="button"
                  className="btn btn-navy btn-sm"
                  onClick={() => {
                    const target = detailItem;
                    setActiveModal(null);
                    setEditingListing(target);
                  }}
                >
                  <Pencil size={13} aria-hidden="true" />
                  Edit Listing
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setShareQrListing(detailItem)}
              >
                <Share2 size={13} aria-hidden="true" />
                Share / QR Flyer
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setShowBookingForm((v) => !v)}
              >
                <Calendar size={13} aria-hidden="true" />
                Book Inspection
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ borderColor: '#B91C1C', color: '#B91C1C' }}
                onClick={() => setShowReportForm((v) => !v)}
              >
                <Flag size={13} aria-hidden="true" />
                Report Listing
              </button>
            </div>

            {showBookingForm && (
              <form
                onSubmit={(e) => void handleBookInspection(e)}
                className="mt-3 rounded-lg border border-sky-300 bg-sky-50/70 p-3 dark:border-sky-800 dark:bg-sky-950/30"
              >
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0369A1', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Calendar size={14} aria-hidden="true" />
                  Schedule In-Person Property Inspection
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label htmlFor="bookingDate">Preferred Date</label>
                    <input
                      id="bookingDate"
                      type="date"
                      required
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="bookingTime">Preferred Time</label>
                    <select
                      id="bookingTime"
                      value={bookingTime}
                      onChange={(e) => setBookingTime(e.target.value)}
                    >
                      <option value="09:00 AM">09:00 AM</option>
                      <option value="11:00 AM">11:00 AM</option>
                      <option value="01:00 PM">01:00 PM</option>
                      <option value="03:00 PM">03:00 PM</option>
                      <option value="05:00 PM">05:00 PM</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="bookingPhone">Your Phone / WhatsApp Number</label>
                  <input
                    id="bookingPhone"
                    type="tel"
                    required
                    value={bookingPhone}
                    onChange={(e) => setBookingPhone(e.target.value)}
                    placeholder="e.g. 0803..."
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="bookingNote">Notes (Optional)</label>
                  <input
                    id="bookingNote"
                    type="text"
                    value={bookingNote}
                    onChange={(e) => setBookingNote(e.target.value)}
                    placeholder="Meeting point or specific questions..."
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button type="submit" className="btn btn-navy btn-sm" disabled={bookingBusy}>
                    {bookingBusy ? 'Requesting...' : 'Confirm Inspection Request'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setShowBookingForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {showReportForm && (
              <form
                onSubmit={(e) => void handleSubmitReport(e)}
                className="mt-3 rounded-lg border border-red-300 bg-red-50/70 p-3 dark:border-red-800 dark:bg-red-950/30"
              >
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#B91C1C', marginBottom: '0.4rem' }}>
                  Flag this listing for Admin safety review
                </div>
                <div className="form-group">
                  <label htmlFor="reportReason">Reason</label>
                  <select
                    id="reportReason"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                  >
                    <option value="Suspicious / Possible Scam">Suspicious / Possible Scam</option>
                    <option value="Wrong Price or Misleading Info">Wrong Price or Misleading Info</option>
                    <option value="Already Sold / Unavailable">Already Sold / Unavailable</option>
                    <option value="Duplicate Listing">Duplicate Listing</option>
                    <option value="Inappropriate Content">Inappropriate Content</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="reportDetails">Details (Optional)</label>
                  <textarea
                    id="reportDetails"
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Briefly explain what looks suspicious..."
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button type="submit" className="btn btn-danger btn-sm" disabled={reportBusy}>
                    {reportBusy ? 'Sending...' : 'Submit Report'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setShowReportForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* BUYER RATINGS & REVIEWS */}
            {(() => {
              const itemReviews = reviews.filter((r) => r.listingId === detailItem.id);
              const avg =
                itemReviews.length > 0
                  ? itemReviews.reduce((sum, r) => sum + r.rating, 0) / itemReviews.length
                  : 0;
              return (
                <div className="mt-4 border-t border-[var(--border-soft)] pt-3">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--heading)' }}>
                      Buyer Ratings &amp; Reviews ({itemReviews.length})
                    </h4>
                    {itemReviews.length > 0 && (
                      <span
                        className="badge"
                        style={{
                          margin: 0,
                          background: '#FEF3C7',
                          color: '#92400E',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.2rem',
                        }}
                      >
                        <Star size={11} fill="currentColor" aria-hidden="true" />
                        {avg.toFixed(1)} / 5
                      </span>
                    )}
                  </div>

                  <form onSubmit={(e) => void handleSubmitReview(e)} style={{ marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.4rem' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted)', marginRight: '0.25rem' }}>
                        Your Rating:
                      </span>
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          aria-label={`Rate ${starVal} star${starVal > 1 ? 's' : ''}`}
                          onClick={() => setReviewRating(starVal)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: '0.1rem',
                            cursor: 'pointer',
                            color: starVal <= reviewRating ? '#F59E0B' : '#94A3B8',
                          }}
                        >
                          <Star
                            size={16}
                            fill={starVal <= reviewRating ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share feedback on this listing or agent..."
                        style={{ flex: '1 1 220px' }}
                      />
                      <button type="submit" className="btn btn-navy btn-sm" disabled={reviewBusy}>
                        {reviewBusy ? 'Posting...' : 'Post Review'}
                      </button>
                    </div>
                  </form>

                  {itemReviews.length === 0 ? (
                    <p style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                      No reviews yet. Be the first buyer to leave feedback.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                      {itemReviews.map((rev) => {
                        const canDel = isAdminUnlocked || (firebaseUser && firebaseUser.uid === rev.uid);
                        return (
                          <div key={rev.id} className="chat-msg" style={{ marginBottom: 0 }}>
                            <div className="chat-meta" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span>
                                <strong>{rev.authorName}</strong> &bull; {rev.rating}/5 ★ &bull; {rev.time}
                              </span>
                              {canDel && (
                                <button
                                  type="button"
                                  onClick={() => void deleteReview(rev.id)}
                                  className="bg-transparent p-0 text-[11px] font-bold text-[#B91C1C] hover:underline"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                            <div style={{ fontSize: '0.83rem' }}>{rev.comment}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* SMART TOOLS SLIDE-OVER DRAWER */}
      {toolsOpen && (
        <Suspense fallback={null}>
          <SmartToolsDrawer
            open={toolsOpen}
            activeTab={activeToolTab}
            onSelectTab={setActiveToolTab}
            onClose={() => setToolsOpen(false)}
            listings={listings}
            userCoords={userCoords}
            onRequestGps={requestGpsLocation}
            allowedTabs={
              isAdminUnlocked
                ? undefined
                : activeToolTab === 'maps'
                ? ['voice', 'maps']
                : ['voice']
            }
            onSelectListing={(id) => {
              const found = listings.find((l) => l.id === id);
              if (found) {
                setToolsOpen(false);
                openListingDetail(found);
              }
            }}
            user={firebaseUser}
            accessToken={accessToken}
            isCheckingAuth={isCheckingAuth}
            onGoogleSignIn={async () => {
              await handleGoogleAuthFlow();
            }}
            onAuthExpired={() => {
              clearAccessToken();
              setAccessToken(null);
            }}
            onToast={showToast}
          />
        </Suspense>
      )}

      {/* DEDICATED AI AGENT MODAL (GLOBAL SOURCING, REPLY ASSISTANT, PRODUCT WRITER) */}
      {aiAgentOpen && (
        <AiAgentModal
          open={aiAgentOpen}
          initialMode={aiAgentMode}
          initialCustomerMessage={aiAgentDraftMsg}
          initialListingTitle={aiAgentListingCtx?.title || ''}
          initialListingPrice={aiAgentListingCtx?.price || ''}
          initialListingCategory={aiAgentListingCtx?.category || 'Houses for Sale'}
          adminPhotoUrl={ADMIN_PHOTO_URL}
          isAdmin={isAdminUnlocked}
          onClose={() => {
            setAiAgentOpen(false);
            setAiAgentListingCtx(null);
          }}
          onInsertReply={(replyText) => {
            if (aiAgentReplyTarget === 'adminBubble') {
              setAdminReplyInput(replyText);
            } else {
              setChatInput(replyText);
              setChatOpen(true);
            }
            showToast('AI reply inserted. Review and press Send.');
          }}
          onUseDescription={(descText) => {
            setUpDesc(descText);
            setActiveAdminTab('panePost');
            setActiveModal('adminRoomModal');
            showToast('Description inserted into Post Listing.');
          }}
          onToast={showToast}
        />
      )}

      {/* SAVED FAVORITES & INQUIRY HISTORY DRAWER */}
      <SavedInquiriesDrawer
        open={savedDrawerOpen}
        onClose={() => setSavedDrawerOpen(false)}
        favorites={favorites}
        inquiries={inquiries}
        onOpenListing={(listingId) => {
          const found = listings.find((l) => l.id === listingId);
          if (found) {
            setSavedDrawerOpen(false);
            openListingDetail(found);
          } else {
            showToast('Listing is no longer available.');
          }
        }}
        onRemoveFavorite={(favId, listingId) => void removeFavorite(favId, listingId)}
      />

      {/* INSTALLMENT & RENT PAYMENT PLAN CALCULATOR */}
      {calcOpen && (
        <Suspense fallback={null}>
          <InstallmentCalculatorModal
            open={calcOpen}
            onClose={() => setCalcOpen(false)}
            initialPrice={calcInitial.price}
            initialTitle={calcInitial.title}
            onPrefillPayment={({ type, amountText }) => {
              setPayType(type);
              setPayAmount(amountText);
              setSimplePayOpen(true);
              showToast('Payment plan loaded into the Payment window.');
            }}
          />
        </Suspense>
      )}

      {/* FULL MAP & COMMUNITY HUB PAGE MODAL */}
      {activeModal === 'mapModal' && (
        <div
          className="modal-backdrop open"
          role="dialog"
          aria-modal="true"
          aria-label={copy.mapTitle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div
            className="modal-panel"
            style={{ maxWidth: '920px', width: '100%' }}
          >
            <div className="modal-head flex-wrap gap-2">
              <div className="min-w-0">
                <h3 className="m-0 flex items-center gap-2">
                  <MapIcon size={18} aria-hidden="true" />
                  <span>{copy.mapTitle}</span>
                </h3>
                <div className="mt-0.5 text-xs text-[var(--muted)] tabular-nums">
                  {gpsLabel}
                  {gpsAccuracy !== null && isLiveGps ? ` (±${gpsAccuracy}m)` : ''}
                  <span aria-hidden="true"> &middot; </span>
                  {filteredListings.length} active {filteredListings.length === 1 ? 'pin' : 'pins'}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  className={`btn btn-sm whitespace-nowrap ${isLiveGps ? 'btn-danger' : 'btn-orange'}`}
                  onClick={toggleLiveGps}
                >
                  <LocateFixed size={13} aria-hidden="true" />
                  {isLiveGps ? copy.stopGps : copy.connectGps}
                </button>
                <button
                  type="button"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] text-[var(--heading)] hover:border-[var(--orange)] cursor-pointer"
                  aria-label="Close map window"
                  onClick={() => setActiveModal(null)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-lg bg-[var(--surface-sub)] p-1 border border-[var(--border-soft)]">
              <button
                type="button"
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mapMode === 'pins'
                    ? 'bg-[var(--card)] text-[var(--heading)] shadow-sm border border-[var(--border)]'
                    : 'text-[var(--muted)] hover:text-[var(--heading)] border border-transparent'
                }`}
                onClick={() => setMapMode('pins')}
              >
                Interactive Pins ({filteredListings.length})
              </button>
              <button
                type="button"
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mapMode === 'google'
                    ? 'bg-[var(--card)] text-[var(--heading)] shadow-sm border border-[var(--border)]'
                    : 'text-[var(--muted)] hover:text-[var(--heading)] border border-transparent'
                }`}
                onClick={() => setMapMode('google')}
              >
                Google Maps Overview
              </button>
              <button
                type="button"
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mapMode === 'social'
                    ? 'bg-[var(--card)] text-[var(--heading)] shadow-sm border border-[var(--border)]'
                    : 'text-[var(--muted)] hover:text-[var(--heading)] border border-transparent'
                }`}
                onClick={() => setMapMode('social')}
              >
                Groups &amp; Invite
              </button>
              {isAdminUnlocked && (
                <button
                  type="button"
                  className="ml-auto btn btn-orange btn-sm whitespace-nowrap shrink-0"
                  onClick={() => {
                    setActiveModal(null);
                    setActiveToolTab('maps');
                    setToolsOpen(true);
                  }}
                >
                  Interactive Maps &amp; Routes
                </button>
              )}
            </div>

            {mapMode === 'pins' && (
              <Suspense fallback={<div className="py-10 text-center text-xs font-semibold text-[var(--muted)]">Loading map pins…</div>}>
                <InteractiveListingsMap
                  listings={filteredListings}
                  userCoords={userCoords}
                  onRequestGps={toggleLiveGps}
                  onOpenListing={openListingDetail}
                />
              </Suspense>
            )}

            {mapMode === 'google' && (
              <iframe
                title="Maiduguri Borno State Google Map"
                width="100%"
                height="420"
                style={{ border: '1.5px solid var(--border)', borderRadius: 10 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={
                  isLiveGps && userCoords
                    ? `https://www.google.com/maps?q=${userCoords.lat},${userCoords.lng}&z=15&output=embed`
                    : 'https://www.google.com/maps?q=Maiduguri,Borno,Nigeria&output=embed'
                }
              />
            )}

            {mapMode === 'social' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={copyInviteLink}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-4 text-left transition-colors hover:border-[var(--orange)] cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-extrabold text-[var(--heading)]">
                      Copy Invitation Link
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--muted)]">
                      Share Yasheikh Express with friends and buyers
                    </div>
                  </div>
                  <Copy size={18} className="shrink-0 text-[var(--orange)]" aria-hidden="true" />
                </button>

                <a
                  href={SOCIAL_URLS.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-4 text-left no-underline transition-colors hover:border-[var(--orange)]"
                >
                  <div>
                    <div className="text-sm font-extrabold text-[var(--heading)]">
                      WhatsApp Group
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--muted)]">
                      Join daily deals and Maiduguri updates
                    </div>
                  </div>
                  <MessageSquare size={18} className="shrink-0 text-[#15803D]" aria-hidden="true" />
                </a>

                <a
                  href={SOCIAL_URLS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-4 text-left no-underline transition-colors hover:border-[var(--orange)]"
                >
                  <div>
                    <div className="text-sm font-extrabold text-[var(--heading)]">
                      Facebook Group
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--muted)]">
                      Connect with buyers, sellers, and agents
                    </div>
                  </div>
                  <Users size={18} className="shrink-0 text-[#1D4ED8]" aria-hidden="true" />
                </a>

                <a
                  href={SOCIAL_URLS.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-4 text-left no-underline transition-colors hover:border-[var(--orange)]"
                >
                  <div>
                    <div className="text-sm font-extrabold text-[var(--heading)]">
                      TikTok
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--muted)]">
                      Watch product and property video tours
                    </div>
                  </div>
                  <Video size={18} className="shrink-0 text-[var(--heading)]" aria-hidden="true" />
                </a>
              </div>
            )}

            {mapMode !== 'social' && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-soft)] pt-3">
                <button
                  type="button"
                  className="btn btn-outline btn-sm whitespace-nowrap"
                  onClick={copyInviteLink}
                >
                  <Copy size={13} aria-hidden="true" />
                  Copy Invitation Link
                </button>
                <a
                  className="btn btn-outline btn-sm whitespace-nowrap"
                  href={SOCIAL_URLS.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp Group
                </a>
                <a
                  className="btn btn-outline btn-sm whitespace-nowrap"
                  href={SOCIAL_URLS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Facebook Group
                </a>
                <a
                  className="btn btn-outline btn-sm whitespace-nowrap"
                  href={SOCIAL_URLS.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  TikTok
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* DEDICATED WALLET, RENT, OFFERS, DEALS & REFERRALS MODAL */}
      {activeModal === 'walletModal' && firebaseUser && (
        <div
          className="modal-backdrop open"
          role="dialog"
          aria-modal="true"
          aria-label={copy.tokenWalletTitle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="modal-panel overflow-hidden" style={{ maxWidth: '820px', width: '100%', padding: 0 }}>
            <div
              className="flex items-start justify-between gap-3 px-5 py-4 text-white"
              style={{
                background: 'linear-gradient(135deg, #06234F 0%, #0A3678 65%, #124899 100%)',
                borderBottom: '2.5px solid var(--orange)',
              }}
            >
              <div className="min-w-0">
                <h3
                  className="m-0 flex items-center gap-2 text-base font-extrabold leading-tight text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <Wallet size={17} className="text-[#FDBA74]" aria-hidden="true" />
                  <span>{copy.tokenWalletTitle}</span>
                </h3>
                <div className="mt-0.5 text-xs text-slate-200">{copy.tokenWalletSubtitle}</div>
              </div>
              <button
                type="button"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer"
                aria-label="Close wallet window"
                onClick={() => setActiveModal(null)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="p-5">

            <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-lg bg-[var(--surface-sub)] p-1 border border-[var(--border-soft)]">
              {(
                [
                  { id: 'tokens', label: 'Token Wallet' },
                  { id: 'rent', label: 'Rent & Offers' },
                  { id: 'deals', label: 'Deals & Disputes' },
                  { id: 'referrals', label: 'Referrals & Rewards' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    walletModalTab === tab.id
                      ? 'bg-[var(--card)] text-[var(--heading)] shadow-sm border border-[var(--border)]'
                      : 'text-[var(--muted)] hover:text-[var(--heading)] border border-transparent'
                  }`}
                  onClick={() => setWalletModalTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {walletModalTab === 'tokens' && (() => {
              const myWallet = tokenWallets.find((w) => w.uid === firebaseUser.uid);
              const myLedger = tokenLedger.filter((l) => l.uid === firebaseUser.uid).slice(0, 10);
              return (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-4">
                  <div className="text-xs font-bold tracking-wide text-[var(--muted)]">
                    YasheikhExpress Token Balance
                  </div>
                  <div className="mt-1 text-3xl font-black text-[var(--orange)] tabular-nums">
                    {myWallet?.balance ?? 0}{' '}
                    <span className="text-sm font-bold text-[var(--muted)]">Tokens</span>
                  </div>
                  <div className="mt-1 text-xs text-[var(--muted)] tabular-nums">
                    Total Issued: {myWallet?.totalIssued ?? 0} &middot; Used: {myWallet?.totalSpent ?? 0} &middot; ₦1,000 / token
                  </div>
                  {myLedger.length > 0 ? (
                    <div className="mt-4 space-y-1.5">
                      {myLedger.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs"
                        >
                          <span className="min-w-0 truncate">
                            <strong>{entry.type}</strong>: {entry.note}
                          </span>
                          <span
                            className={`tabular-nums font-bold shrink-0 ${
                              entry.type === 'Debit' ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {entry.type === 'Debit' ? '-' : '+'}
                            {entry.amount}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 mb-0 text-xs text-[var(--muted)]">
                      No token transactions yet. Ask Admin to issue or credit tokens anytime.
                    </p>
                  )}
                </div>
              );
            })()}

            {walletModalTab === 'rent' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-3.5">
                  <div className="mb-2 text-xs font-extrabold text-[var(--heading)]">
                    {copy.rentRemindersTitle}
                  </div>
                  {(() => {
                    const myRems = rentReminders.filter((r) => r.uid === firebaseUser.uid);
                    if (myRems.length === 0) {
                      return <p className="m-0 text-xs text-[var(--muted)]">{copy.noRentReminders}</p>;
                    }
                    const todayStr = new Date().toISOString().slice(0, 10);
                    return (
                      <div className="space-y-2">
                        {myRems.map((rem) => {
                          const diffDays = Math.ceil(
                            (new Date(rem.nextDueDate).getTime() - new Date(todayStr).getTime()) / 86400000
                          );
                          const isOverdue = !Number.isNaN(diffDays) && diffDays < 0;
                          const isDueSoon = !Number.isNaN(diffDays) && diffDays >= 0 && diffDays <= 7;
                          return (
                            <div
                              key={rem.id}
                              className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-2.5 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <strong>{rem.propertyTitle}</strong>
                                <span
                                  className={`badge ${isOverdue ? 'badge-sold' : isDueSoon ? 'badge-warn' : 'badge-ok'}`}
                                  style={{ margin: 0 }}
                                >
                                  {isOverdue ? 'OVERDUE' : isDueSoon ? 'DUE SOON' : rem.cycle}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[var(--muted)] tabular-nums">
                                ₦{rem.amountNgn.toLocaleString('en-NG')} &middot; Due: <strong>{rem.nextDueDate}</strong>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-3.5">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-[var(--heading)]">
                    <Handshake size={14} className="text-[var(--orange)]" aria-hidden="true" />
                    My Formal Price Offers
                  </div>
                  {(() => {
                    const myOffers = offers.filter((o) => o.buyerUid === firebaseUser.uid);
                    if (myOffers.length === 0) {
                      return <p className="m-0 text-xs text-[var(--muted)]">No formal offers submitted yet.</p>;
                    }
                    return (
                      <div className="space-y-2">
                        {myOffers.map((off) => (
                          <div
                            key={off.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] p-2.5 text-xs"
                          >
                            <div>
                              <strong className="text-[var(--heading)]">{off.listingTitle}</strong>{' '}
                              <span
                                className={`badge ${
                                  off.status === 'Accepted'
                                    ? 'badge-ok'
                                    : off.status === 'Countered'
                                      ? 'badge-warn'
                                      : off.status === 'Rejected' || off.status === 'Withdrawn'
                                        ? 'badge-sold'
                                        : 'badge-cat'
                                }`}
                                style={{ margin: 0 }}
                              >
                                {off.status}
                              </span>
                              <div className="text-[var(--muted)] tabular-nums">
                                Your offer: <strong>₦{off.offerAmountNgn.toLocaleString('en-NG')}</strong> ({off.paymentPlan})
                                {off.counterAmountNgn
                                  ? ` · Counter: ₦${off.counterAmountNgn.toLocaleString('en-NG')}`
                                  : ''}
                              </div>
                              {off.responseNote && (
                                <div className="text-[11px] text-[var(--ink)]">Reply: {off.responseNote}</div>
                              )}
                            </div>
                            <div className="flex gap-1">
                              {off.status === 'Countered' && (
                                <button
                                  type="button"
                                  className="btn btn-success btn-sm"
                                  onClick={() => void handleBuyerOfferAction(off, 'Accepted')}
                                >
                                  Accept Counter
                                </button>
                              )}
                              {(off.status === 'Pending' || off.status === 'Countered') && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => void handleBuyerOfferAction(off, 'Withdrawn')}
                                >
                                  Withdraw
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {walletModalTab === 'deals' && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-3.5">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-[var(--heading)]">
                  <ShieldCheck size={14} className="text-[var(--orange)]" aria-hidden="true" />
                  My Deal Milestones &amp; Disputes
                </div>
                <Suspense fallback={<div className="py-6 text-center text-xs font-semibold text-[var(--muted)]">Loading deals…</div>}>
                  <DealMilestonesTab
                    isAdmin={false}
                    signedIn={Boolean(firebaseUser)}
                    deals={dealMilestones.filter((d) => d.buyerUid === firebaseUser.uid)}
                    disputes={disputes.filter((t) => t.openedByUid === firebaseUser.uid)}
                    defaultName={firebaseUser.displayName || ''}
                    onOpenDispute={handleOpenDispute}
                  />
                </Suspense>
              </div>
            )}

            {walletModalTab === 'referrals' && (
              <div id="referralsSection" className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-3.5">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-[var(--heading)]">
                  <Gift size={14} className="text-[var(--orange)]" aria-hidden="true" />
                  Referral &amp; Token Rewards Program
                </div>
                <ReferralRewardsCard
                  isAdmin={false}
                  userUid={firebaseUser.uid}
                  referrals={referrals}
                  onCopyLink={(url) => {
                    navigator.clipboard?.writeText(url).catch(() => {});
                    showToast('Referral invite link copied!');
                  }}
                />
              </div>
            )}
            </div>
          </div>
        </div>
      )}

      {/* DEDICATED 40% INVESTMENT & AGENT MODAL */}
      {activeModal === 'investModal' && (
        <div
          className="modal-backdrop open"
          role="dialog"
          aria-modal="true"
          aria-label={copy.investTitle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="modal-panel overflow-hidden" style={{ maxWidth: '580px', width: '100%', padding: 0 }}>
            <div
              className="flex items-start justify-between gap-3 px-5 py-4 text-white"
              style={{
                background: 'linear-gradient(135deg, #06234F 0%, #0A3678 65%, #124899 100%)',
                borderBottom: '2.5px solid var(--orange)',
              }}
            >
              <div className="min-w-0">
                <h3
                  className="m-0 flex items-center gap-2 text-base font-extrabold leading-tight text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <Briefcase size={17} className="text-[#FDBA74]" aria-hidden="true" />
                  <span>{copy.investTitle}</span>
                </h3>
                <p className="m-0 mt-0.5 text-xs text-slate-200">
                  Strategic partnership &amp; equity opportunity
                </p>
              </div>
              <button
                type="button"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer"
                aria-label="Close invest window"
                onClick={() => setActiveModal(null)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="p-5">
            <div className="rounded-xl border border-[var(--border)] bg-gradient-to-br from-[#0A3678] to-[#06234F] p-4 text-white mb-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#FDBA74]">
                Partnership Opportunity
              </div>
              <div className="mt-1 text-xl font-black">Up to 40% Equity Share Open</div>
              <p className="mt-1.5 mb-0 text-xs leading-relaxed text-slate-200">
                Join Yasheikh Express as a strategic partner in Maiduguri &amp; Borno State&apos;s growing marketplace for real estate, land, vehicles, electronics, and everyday trade.
              </p>
            </div>
            <p className="text-sm leading-relaxed text-[var(--ink)] mb-4">
              Contact Admin <strong>Mustapha Bukar Galtimari</strong> directly for share terms, equity allocation, and profit-sharing details—or apply to list and earn commissions as an accepted agent.
            </p>
            <div className="flex flex-col gap-2">
              <a
                className="btn btn-orange min-h-[44px] w-full justify-center"
                href="https://wa.me/2348107041096?text=Assalamu%20Alaikum%20Mustapha%2C%20I%20want%20to%20invest%20in%20the%2040%25%20share%20of%20Yasheikh%20Express."
                target="_blank"
                rel="noopener noreferrer"
              >
                I Want To Invest (WhatsApp)
              </a>
              <button
                type="button"
                className="btn btn-outline min-h-[44px] w-full justify-center"
                onClick={() => setActiveModal('agentModal')}
              >
                Apply to Become an Agent
              </button>
            </div>
            </div>
          </div>
        </div>
      )}

      {/* DEDICATED ABOUT, FOUNDER & COMMUNITY MODAL */}
      {activeModal === 'aboutModal' && (
        <div
          className="modal-backdrop open"
          role="dialog"
          aria-modal="true"
          aria-label={copy.aboutTitle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="modal-panel overflow-hidden" style={{ maxWidth: '640px', width: '100%', padding: 0 }}>
            <div
              className="flex items-start justify-between gap-3 px-5 py-4 text-white"
              style={{
                background: 'linear-gradient(135deg, #06234F 0%, #0A3678 65%, #124899 100%)',
                borderBottom: '2.5px solid var(--orange)',
              }}
            >
              <div className="min-w-0">
                <h3
                  className="m-0 text-base font-extrabold leading-tight text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {copy.aboutTitle}
                </h3>
                <p className="m-0 mt-0.5 text-xs text-slate-200">
                  Founded in Maiduguri, serving Borno State &amp; beyond
                </p>
              </div>
              <button
                type="button"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer"
                aria-label="Close about window"
                onClick={() => setActiveModal(null)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="p-5">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-3.5">
              <img
                src={ADMIN_PHOTO_URL}
                alt="Mustapha Bukar — Founder and Admin of Yasheikh Express"
                loading="lazy"
                decoding="async"
                className="h-24 w-24 shrink-0 rounded-2xl border-2 border-[var(--orange)] object-cover object-top shadow-sm"
              />
              <div>
                <div className="text-base font-extrabold text-[var(--heading)]">
                  Mustapha Bukar
                  <span className="ml-1.5 text-xs font-semibold text-[var(--muted)]">
                    (Mustapha Bukar Galtimari)
                  </span>
                </div>
                <div className="text-xs font-semibold text-[var(--price-ink)]">
                  Founder &amp; Admin &middot; Yasheikh Express
                </div>
                <div className="mt-2 flex flex-col gap-1 text-xs text-[var(--ink)]">
                  <div className="flex items-start gap-1.5">
                    <GraduationCap size={13} className="mt-0.5 shrink-0 text-[var(--orange)]" aria-hidden="true" />
                    <span>
                      <strong>Qualification:</strong> BSc (Hons) in Accounting, University of Maiduguri
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <MapPin size={13} className="mt-0.5 shrink-0 text-[var(--orange)]" aria-hidden="true" />
                    <span>
                      <strong>Address:</strong> Galtimari Village, Galtimari Lawanti, Maiduguri, Borno State, Nigeria
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[var(--ink)] mb-2.5">{copy.aboutP1}</p>
            <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
              <a
                href="mailto:yasheikhexpress@gmail.com"
                className="inline-flex items-center gap-1 font-semibold text-[var(--heading)] no-underline hover:text-[var(--orange)]"
              >
                <Mail size={13} aria-hidden="true" />
                yasheikhexpress@gmail.com
              </a>
              <a
                href="tel:+2348107041096"
                className="inline-flex items-center gap-1 font-semibold text-[var(--heading)] no-underline hover:text-[var(--orange)] tabular-nums"
              >
                <Phone size={13} aria-hidden="true" />
                08107041096 &middot; 09122772006
              </a>
            </div>
            <div className="border-t border-[var(--border-soft)] pt-3">
              <div className="mb-2 text-xs font-extrabold text-[var(--heading)]">
                Community &amp; Share
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="btn btn-outline btn-sm justify-center whitespace-nowrap"
                  onClick={copyInviteLink}
                >
                  <Copy size={13} aria-hidden="true" />
                  Copy Invite Link
                </button>
                <a
                  className="btn btn-outline btn-sm justify-center whitespace-nowrap"
                  href={SOCIAL_URLS.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp Group
                </a>
                <a
                  className="btn btn-outline btn-sm justify-center whitespace-nowrap"
                  href={SOCIAL_URLS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Facebook Group
                </a>
                <a
                  className="btn btn-outline btn-sm justify-center whitespace-nowrap"
                  href={SOCIAL_URLS.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  TikTok
                </a>
              </div>
            </div>
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE RECEIPT & INVOICE GENERATOR */}
      {receiptGenOpen && (
        <Suspense fallback={null}>
          <ReceiptInvoiceModal
            open={receiptGenOpen}
            onClose={() => setReceiptGenOpen(false)}
            prefill={receiptPrefill}
          />
        </Suspense>
      )}

      {/* SIDE-BY-SIDE LISTING COMPARISON MODAL */}
      {compareOpen && (
        <Suspense fallback={null}>
          <CompareListingsModal
            open={compareOpen}
            onClose={() => setCompareOpen(false)}
            items={listings.filter((l) => compareIds.includes(l.id))}
            distanceFor={(item) =>
              userCoords && typeof item.lat === 'number' && typeof item.lng === 'number'
                ? `${haversineKm(userCoords, { lat: item.lat, lng: item.lng }).toFixed(1)} km away`
                : null
            }
            onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
            onClear={() => setCompareIds([])}
            onOpenDetail={openListingDetail}
          />
        </Suspense>
      )}

      {/* AREA & PRICE ALERTS MODAL */}
      <PriceAlertsModal
        open={alertsOpen}
        onClose={() => setAlertsOpen(false)}
        categories={CATEGORIES}
        alerts={priceAlerts}
        listings={listings}
        parsePrice={parseListingPrice}
        onAddAlert={(rule) => {
          const next = [rule, ...priceAlerts];
          setPriceAlerts(next);
          saveState(KEYS.priceAlerts, next);
          showToast('Price alert saved.');
        }}
        onDeleteAlert={(id) => {
          const next = priceAlerts.filter((a) => a.id !== id);
          setPriceAlerts(next);
          saveState(KEYS.priceAlerts, next);
          showToast('Price alert removed.');
        }}
        onOpenListing={openListingDetail}
      />

      {/* FLOATING COMPARISON TRAY */}
      {isAdminUnlocked && compareIds.length > 0 && !compareOpen && (
        <div className="ysx-compare-tray" role="region" aria-label="Comparison Tray">
          <Scale size={14} aria-hidden="true" style={{ color: 'var(--gold)' }} />
          <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>
            {compareIds.length}/3 Selected
          </span>
          <button
            type="button"
            className="btn btn-orange btn-sm"
            onClick={() => setCompareOpen(true)}
          >
            Compare
          </button>
          <button
            type="button"
            className="btn btn-navy btn-sm"
            onClick={() => setCompareIds([])}
          >
            Clear
          </button>
        </div>
      )}

      {/* AGENT DASHBOARD & ASSIGNED INQUIRIES MODAL */}
      {agentDashOpen && (
        <Suspense fallback={null}>
          <AgentDashboardModal
            open={agentDashOpen}
            onClose={() => {
              setAgentDashOpen(false);
              setViewingAgentUid(null);
            }}
            listings={listings}
            inquiries={inquiries}
            agents={agents}
            agentChats={agentChats}
            agentActivities={agentActivities}
            inspections={inspections}
            areaPresets={MAIDUGURI_AREA_PRESETS}
            currentUserUid={firebaseUser?.uid}
            isAdminUnlocked={isAdminUnlocked}
            initialAgentUid={viewingAgentUid}
            onSelectViewingAgent={(uid) => setViewingAgentUid(uid)}
            onBackToAdminRoom={() => {
              setAgentDashOpen(false);
              setActiveAdminTab('paneAgents');
              setActiveModal('adminRoomModal');
            }}
            onDeleteAgentPermanently={(id) => void deleteAgentPermanently(id)}
            onUpdateInquiryStatus={(id, status) => void updateInquiryStatus(id, status)}
            onUpdateInspectionStatus={(id, status) => void updateInspectionStatus(id, status)}
            onUploadAgentKyc={handleUploadAgentKyc}
            onOpenListing={(listing) => {
              setAgentDashOpen(false);
              openListingDetail(listing);
            }}
            onCreateAgentListing={handleCreateAgentListing}
            onToggleSold={(item, actorAgent) => void toggleSold(item, actorAgent)}
            onEditListing={(item) => {
              setAgentDashOpen(false);
              setEditingListing(item);
            }}
            onDeleteListing={(item, actorAgent) => void deleteListing(item.id, actorAgent)}
            onUpdateAgentPhoto={handleUpdateAgentPhoto}
            onSendAgentChat={handleSendAgentChat}
            onDeleteAgentChat={(msg) => void deleteAgentChatMessage(msg)}
            onOpenApplyModal={() => {
              setAgentDashOpen(false);
              setActiveModal('agentModal');
            }}
            onOpenCalc={() => {
              setCalcInitial({});
              setCalcOpen(true);
            }}
            onOpenReceipt={() => {
              setReceiptPrefill({ mode: 'Receipt' });
              setReceiptGenOpen(true);
            }}
            onOpenCompare={() => setCompareOpen(true)}
            onOpenMaps={() => {
              setActiveToolTab('maps');
              setToolsOpen(true);
            }}
            offers={offers}
            listingDocs={listingDocs}
            agreements={agreements}
            commissionPayouts={commissionPayouts}
            onRespondOffer={handleRespondOffer}
            onOpenTitleVault={(listing) => {
              setAgentDashOpen(false);
              setVaultListing(listing);
            }}
            onOpenAgreement={(listing) => {
              setAgentDashOpen(false);
              setAgreementListing(listing || null);
              setAgreementModalOpen(true);
            }}
            onRenewListing={(item) => void handleRenewListing(item, 60)}
          />
        </Suspense>
      )}

      {/* CLIENT -> AGENT DIRECT CHAT MODAL */}
      {clientAgentChatListing && clientAgentChatListing.assignedAgentUid && (() => {
        const activeClientUid = firebaseUser?.uid || 'guest_client';
        const threadMsgs = agentChats.filter(
          (m) =>
            m.agentUid === clientAgentChatListing.assignedAgentUid &&
            m.listingId === clientAgentChatListing.id &&
            m.clientUid === activeClientUid
        );
        return (
          <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="clientAgentChatTitle"
            onClick={(e) => {
              if (e.target === e.currentTarget) setClientAgentChatListing(null);
            }}
          >
            <div className="modal-panel" style={{ maxWidth: 500 }}>
              <div className="modal-head">
                <h3 id="clientAgentChatTitle">
                  Chat Agent — {clientAgentChatListing.assignedAgentName || 'Agent'}
                </h3>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setClientAgentChatListing(null)}
                >
                  Close
                </button>
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: '0.65rem' }}>
                Listing: <strong>{clientAgentChatListing.title}</strong> ({clientAgentChatListing.price})
              </p>
              <div className="chat-box" style={{ height: 240 }}>
                {threadMsgs.length === 0 ? (
                  <p style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>
                    Start a direct conversation with {clientAgentChatListing.assignedAgentName || 'this agent'} about inspection, price, or availability.
                  </p>
                ) : (
                  threadMsgs.map((m) => {
                    const canDeleteMsg =
                      isAdminUnlocked ||
                      (m.senderRole === 'Client' && m.clientUid === activeClientUid);
                    return (
                      <div
                        key={m.id}
                        className={`chat-msg ${m.senderRole !== 'Client' ? 'admin-reply' : ''}`}
                      >
                        <div
                          className="chat-meta"
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '0.4rem',
                          }}
                        >
                          <span>
                            {m.senderName} ({m.senderRole}) &bull; {m.time}
                          </span>
                          {canDeleteMsg && (
                            <button
                              type="button"
                              onClick={() => void deleteAgentChatMessage(m)}
                              aria-label="Delete message"
                              title="Delete message"
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#B91C1C',
                                cursor: 'pointer',
                                padding: '0.1rem 0.25rem',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.2rem',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                              }}
                            >
                              <Trash2 size={12} aria-hidden="true" />
                              Delete
                            </button>
                          )}
                        </div>
                        <div>{m.text}</div>
                      </div>
                    );
                  })
                )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const text = clientAgentChatInput.trim();
                  if (!text || !clientAgentChatListing.assignedAgentUid) return;
                  void handleSendAgentChat({
                    agentUid: clientAgentChatListing.assignedAgentUid,
                    agentName: clientAgentChatListing.assignedAgentName || 'Agent',
                    clientUid: activeClientUid,
                    listingId: clientAgentChatListing.id,
                    listingTitle: clientAgentChatListing.title,
                    senderRole: 'Client',
                    senderName: firebaseUser?.displayName || regName.trim() || 'Client',
                    text,
                  });
                  setClientAgentChatInput('');
                }}
                style={{ display: 'flex', gap: '0.45rem' }}
              >
                <input
                  type="text"
                  value={clientAgentChatInput}
                  onChange={(e) => setClientAgentChatInput(e.target.value)}
                  placeholder="Write your message to the agent..."
                  style={{ flex: 1 }}
                  required
                />
                <button type="submit" className="btn btn-orange btn-sm">
                  Send
                </button>
              </form>
            </div>
          </div>
        );
      })()}

      {/* PAYMENT RECEIPT PREVIEW MODAL */}
      {receiptPreview && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="receiptPreviewTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReceiptPreview(null);
          }}
        >
          <div className="modal-panel" style={{ maxWidth: 620 }}>
            <div className="modal-head">
              <h3 id="receiptPreviewTitle">Payment Receipt — {receiptPreview.payer}</h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setReceiptPreview(null)}
              >
                Close
              </button>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: '0.75rem' }}>
              {receiptPreview.type} &bull; {receiptPreview.amount} &bull; File: {receiptPreview.receipt}
            </p>
            {receiptPreview.receiptMime?.includes('pdf') && receiptPreview.receiptUrl ? (
              <iframe
                title={`Receipt for ${receiptPreview.payer}`}
                src={receiptPreview.receiptUrl}
                style={{
                  width: '100%',
                  height: 400,
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                }}
              />
            ) : (
              <img
                src={receiptPreview.receiptUrl || receiptPreview.receiptData}
                alt={`Payment receipt from ${receiptPreview.payer}`}
                style={{
                  width: '100%',
                  maxHeight: 460,
                  objectFit: 'contain',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-sub)',
                }}
              />
            )}
            {receiptPreview.receiptUrl && (
              <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
                <a
                  href={receiptPreview.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-orange btn-sm"
                >
                  Open Full File
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* iOS SAFARI INSTALL GUIDE MODAL */}
      {showIOSInstallModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="iosInstallTitle"
        >
          <div className="modal-panel" style={{ maxWidth: 420 }}>
            <div className="modal-head">
              <h3 id="iosInstallTitle">Install Yasheikh Express Launcher</h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setShowIOSInstallModal(false)}
              >
                Close
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', marginBottom: '0.75rem' }}>
              1. Tap the <strong>Share</strong> button in your Safari toolbar.
              <br />
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
              <br />
              3. Tap <strong>Add</strong> to launch Yasheikh Express full-screen with the new icon.
            </p>
            <button
              type="button"
              className="btn btn-orange"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={() => setShowIOSInstallModal(false)}
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* OFFLINE MODE BANNER */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            left: 18,
            bottom: toastMsg ? 78 : 18,
            zIndex: 115,
            background: '#92400E',
            color: '#FFFFFF',
            borderRadius: 8,
            padding: '0.48rem 0.85rem',
            fontSize: '0.8rem',
            fontWeight: 700,
            boxShadow: '0 8px 20px rgba(15,23,42,0.28)',
          }}
        >
          Offline Mode — {listings.length} cached listing{listings.length === 1 ? '' : 's'} &amp; map tiles available.
        </div>
      )}

      {/* PWA SERVICE WORKER UPDATE BANNER */}
      {pwa.updateAvailable && (
        <div
          role="status"
          style={{
            position: 'fixed',
            left: 18,
            bottom: !isOnline ? 62 : toastMsg ? 78 : 18,
            zIndex: 116,
            background: '#0A3678',
            color: '#FFFFFF',
            border: '1.5px solid #F37A16',
            borderRadius: 8,
            padding: '0.45rem 0.75rem',
            fontSize: '0.78rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            boxShadow: '0 8px 20px rgba(15,23,42,0.32)',
          }}
        >
          <span>New version ready</span>
          <button
            type="button"
            className="btn btn-orange btn-sm"
            onClick={() => void pwa.applyUpdate()}
          >
            Update Now
          </button>
        </div>
      )}

      {/* EDIT LISTING MODAL */}
      {editingListing && (
        <Suspense fallback={null}>
          <EditListingModal
            listing={editingListing}
            areaPresets={MAIDUGURI_AREA_PRESETS}
            onClose={() => setEditingListing(null)}
            onSave={handleSaveEditedListing}
          />
        </Suspense>
      )}

      {/* LEGAL, 1% FEE POLICY & FAQ MODAL */}
      {legalOpen && (
        <Suspense fallback={null}>
          <LegalFaqModal
            open={legalOpen}
            initialTab={legalTab}
            onClose={() => setLegalOpen(false)}
            labels={{
              title: copy.legalModalTitle,
              terms: copy.legalTermsTab,
              privacy: copy.legalPrivacyTab,
              refund: copy.legalRefundTab,
              faq: copy.legalFaqTab,
              close: copy.close,
            }}
          />
        </Suspense>
      )}

      {/* AUTOMATED NOTIFICATIONS & ALERTS INBOX */}
      <NotificationsModal
        open={notifOpen}
        notifications={notifications}
        pushStatus={pushStatus}
        emailConfigured={emailAlertsConfigured}
        onClose={() => setNotifOpen(false)}
        onEnablePush={() => {
          void requestBrowserPushPermission().then((status) => {
            setPushStatus(status);
            showToast(
              status === 'granted'
                ? 'Browser push alerts enabled!'
                : 'Push alerts were not enabled on this browser.'
            );
          });
        }}
        onMarkRead={(id) => void handleMarkNotifRead(id)}
        onMarkAllRead={() => void handleMarkAllNotifsRead()}
        onDelete={(id) => void handleDeleteNotif(id)}
      />

      {/* SHAREABLE LISTING LINK & PRINTABLE QR FLYER */}
      {shareQrListing && (
        <Suspense fallback={null}>
          <ListingShareQrModal
            listing={shareQrListing}
            onClose={() => setShareQrListing(null)}
            onToast={(msg) => showToast(msg)}
          />
        </Suspense>
      )}

      {/* PROPERTY DOCUMENT & LAND TITLE VAULT */}
      {vaultListing && (
        <Suspense fallback={null}>
          <TitleVaultModal
            open={Boolean(vaultListing)}
            listing={vaultListing}
            documents={listingDocs}
            isAdmin={isAdminUnlocked}
            canUpload={Boolean(
              isAdminUnlocked ||
                (firebaseUser &&
                  vaultListing &&
                  (vaultListing.createdByUid === firebaseUser.uid ||
                    vaultListing.assignedAgentUid === firebaseUser.uid))
            )}
            onClose={() => setVaultListing(null)}
            onUploadDoc={handleUploadTitleDoc}
            onReviewDoc={handleReviewTitleDoc}
            onDeleteDoc={handleDeleteTitleDoc}
          />
        </Suspense>
      )}

      {/* MAKE A FORMAL OFFER / NEGOTIATION MODAL */}
      {offerListing && (
        <Suspense fallback={null}>
          <MakeOfferModal
            open={Boolean(offerListing)}
            listing={offerListing}
            defaultName={firebaseUser?.displayName || ''}
            defaultPhone=""
            onClose={() => setOfferListing(null)}
            onSubmitOffer={handleSubmitOffer}
          />
        </Suspense>
      )}

      {/* DIGITAL TENANCY / SALE AGREEMENT & 1% FEE RECEIPT GENERATOR */}
      {agreementModalOpen && (
        <Suspense fallback={null}>
          <AgreementGeneratorModal
            open={agreementModalOpen}
            initialListing={agreementListing}
            savedAgreements={agreements}
            isAdmin={isAdminUnlocked}
            onClose={() => setAgreementModalOpen(false)}
            onSaveAgreement={handleSaveAgreement}
            onDeleteAgreement={handleDeleteAgreement}
            currentUid={firebaseUser?.uid || 'local_admin'}
            currentRole={isAdminUnlocked ? 'Admin' : 'Agent'}
          />
        </Suspense>
      )}

      {/* BULK CSV LISTING IMPORT */}
      {bulkImportOpen && (
        <Suspense fallback={null}>
          <BulkListingImportModal
            open={bulkImportOpen}
            onClose={() => setBulkImportOpen(false)}
            onImportRows={handleBulkImportRows}
          />
        </Suspense>
      )}

      {/* ADMIN KYC ID DOCUMENT PREVIEW MODAL */}
      {kycPreviewAgent && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kycPreviewTitle"
        >
          <div className="modal-panel" style={{ maxWidth: 600 }}>
            <div className="modal-head">
              <h3 id="kycPreviewTitle">ID Verification — {kycPreviewAgent.name}</h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setKycPreviewAgent(null)}
              >
                Close
              </button>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: '0.65rem' }}>
              ID Type: <strong>{kycPreviewAgent.kycIdType || 'ID Document'}</strong> &bull; File:{' '}
              {kycPreviewAgent.kycDocName || 'Uploaded ID'} &bull; Status:{' '}
              <strong>{kycPreviewAgent.kycStatus || 'Pending'}</strong>
            </p>
            {(kycPreviewAgent.kycDocName || '').toLowerCase().endsWith('.pdf') &&
            kycPreviewAgent.kycDocUrl ? (
              <iframe
                title={`ID document for ${kycPreviewAgent.name}`}
                src={kycPreviewAgent.kycDocUrl}
                style={{ width: '100%', height: 380, border: '1px solid var(--border)', borderRadius: 8 }}
              />
            ) : (
              <img
                src={kycPreviewAgent.kycDocUrl || kycPreviewAgent.kycDocData}
                alt={`ID verification document for ${kycPreviewAgent.name}`}
                style={{
                  width: '100%',
                  maxHeight: 380,
                  objectFit: 'contain',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: '#F8FAFC',
                }}
              />
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.85rem' }}>
              <button
                type="button"
                className="btn btn-success btn-sm"
                onClick={() => void updateAgentKycStatus(kycPreviewAgent, 'Verified')}
              >
                <BadgeCheck size={13} aria-hidden="true" />
                Approve &amp; Grant Verified Badge
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => void updateAgentKycStatus(kycPreviewAgent, 'Rejected')}
              >
                Reject ID
              </button>
              {kycPreviewAgent.kycDocUrl && (
                <a
                  href={kycPreviewAgent.kycDocUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  Open Full File
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CHANGE ADMIN PASSWORD MODAL */}
      <ChangeAdminPasswordModal
        open={changeAdminPassOpen}
        status={adminSecurityStatus}
        adminToken={adminToken}
        onClose={() => setChangeAdminPassOpen(false)}
        onPasswordChanged={(token, expiresAt) => {
          setAdminToken(token);
          setAdminExpiresAt(expiresAt);
          setAdminSecurityStatus((prev) =>
            prev ? { ...prev, configured: true, source: 'claimed', sessionValid: true, expiresAt } : prev
          );
          showToast('Strong Admin password updated.');
        }}
      />

      {/* SELL / LIST MY PROPERTY SUBMISSION MODAL */}
      {ownerSubmitOpen && (
        <Suspense fallback={null}>
          <OwnerSubmissionModal
            open={ownerSubmitOpen}
            onClose={() => setOwnerSubmitOpen(false)}
            signedIn={Boolean(firebaseUser)}
            defaultName={firebaseUser?.displayName || ''}
            mySubmissions={ownerSubmissions.filter((s) => s.ownerUid === firebaseUser?.uid)}
            compressPhotoFile={compressPhotoFile}
            onSubmit={handleSubmitOwnerListing}
            onOpenAuth={() => {
              setOwnerSubmitOpen(false);
              setActiveModal('authModal');
            }}
            onOpenAgentApply={() => {
              setOwnerSubmitOpen(false);
              setActiveModal('agentModal');
            }}
          />
        </Suspense>
      )}

      {/* USER PROFILE & ACCOUNT HUB MODAL */}
      {profileHubOpen && (
        <Suspense fallback={null}>
          <UserProfileHubModal
            open={profileHubOpen}
            initialSubView={profileHubInitialSubView}
            onClose={() => {
              setProfileHubOpen(false);
              setProfileHubInitialSubView('main');
            }}
            userUid={firebaseUser?.uid}
            userEmail={firebaseUser?.email}
            defaultName={firebaseUser?.displayName}
            signedIn={Boolean(firebaseUser)}
            favorites={favorites}
            payments={payments}
            offers={offers}
            deals={dealMilestones}
            disputes={disputes}
            reviews={reviews}
            tokenWallet={tokenWallets.find((w) => w.uid === firebaseUser?.uid)}
            recentlyViewedListings={recentlyViewedIds
              .map((id) => listings.find((l) => l.id === id))
              .filter((l): l is Listing => Boolean(l))}
            onClearRecentlyViewed={() => {
              setRecentlyViewedIds([]);
              saveState(KEYS.recentlyViewed, []);
            }}
            acceptedStores={agents.filter((a) => a.status === 'Accepted')}
            theme={theme}
            lang={lang}
            onToggleTheme={toggleTheme}
            onChangeLang={setLang}
            onOpenWishList={() => {
              setActiveBottomTab('cart');
              setSavedDrawerOpen(true);
            }}
            onOpenAuth={() => setActiveModal('authModal')}
            onSignOut={() => handleFullSignOut('Signed out of your account.')}
            onOpenChatAdmin={() => {
              setChatOpen(true);
              setUnreadCount(0);
            }}
            onOpenLegal={(tab) => {
              setLegalTab(tab);
              setLegalOpen(true);
            }}
            onOpenNotifications={() => setNotifOpen(true)}
            onOpenDispute={handleOpenDispute}
            onOpenListing={(listingId) => {
              const found = listings.find((l) => l.id === listingId);
              if (found) {
                openListingDetail(found);
              } else {
                showToast('This listing is no longer active.');
              }
            }}
            onOpenPaymentSection={() => {
              setSimplePayOpen(true);
            }}
            onSubmitSuggestion={async (topic, message) => {
              await pushAppNotification({
                targetUid: 'admin',
                targetEmail: ADMIN_EMAIL,
                targetRole: 'Admin',
                category: 'alert',
                title: `User Suggestion: ${topic}`,
                body: `${firebaseUser?.displayName || firebaseUser?.email || 'Guest'}: ${message}`,
              });
            }}
            compressPhotoFile={compressPhotoFile}
            onToast={showToast}
            hubData={marketplaceHubData}
          />
        </Suspense>
      )}

      {/* SLIDE-OUT ACCOUNT & BUSINESS MENU DRAWER */}
      <AccountMenuDrawer
        open={menuDrawerOpen}
        onClose={() => setMenuDrawerOpen(false)}
        signedIn={Boolean(firebaseUser)}
        userEmail={firebaseUser?.email}
        displayName={firebaseUser?.displayName}
        cartCount={favorites.length}
        coinBalance={tokenWallets.find((w) => w.uid === firebaseUser?.uid)?.balance ?? 0}
        unreadMessages={unreadCount}
        openDisputesCount={
          firebaseUser
            ? disputes.filter((d) => d.openedByUid === firebaseUser.uid && d.status !== 'Resolved').length
            : 0
        }
        lang={lang}
        onToggleLocale={() => {
          const order: AppLang[] = ['en', 'ha', 'kr'];
          const next = order[(order.indexOf(lang) + 1) % order.length];
          setLang(next);
          showToast(`Language switched to ${LANG_LABELS[next]}.`);
        }}
        onOpenCategories={() => {
          document.getElementById('explorerSection')?.scrollIntoView({ behavior: 'smooth' });
        }}
        onOpenAccount={(subView = 'main') => {
          setProfileHubInitialSubView(subView);
          setActiveBottomTab('account');
          setProfileHubOpen(true);
        }}
        onOpenCart={() => {
          setActiveBottomTab('cart');
          setSavedDrawerOpen(true);
        }}
        onOpenAuth={(mode) => {
          setActiveModal('authModal');
          if (mode === 'register') {
            window.setTimeout(() => {
              document.getElementById('regName')?.focus();
            }, 120);
          }
        }}
        onSignOut={() => handleFullSignOut('Signed out of your account.')}
        onOpenMessages={() => {
          setChatOpen(true);
          setUnreadCount(0);
        }}
        onOpenPayment={() => {
          setSimplePayOpen(true);
        }}
        onOpenBusiness={() => setOwnerSubmitOpen(true)}
        onOpenDsCenter={() => {
          setViewingAgentUid(null);
          setAgentDashOpen(true);
        }}
        onOpenSellerLogin={() =>
          setActiveModal(isAdminUnlocked ? 'adminRoomModal' : 'adminAuthModal')
        }
        onOpenLegal={(tab) => {
          setLegalTab(tab);
          setLegalOpen(true);
        }}
        onReportIpr={() => {
          setChatInput('IPR Infringement Report: ');
          setChatOpen(true);
          setUnreadCount(0);
        }}
        hubData={marketplaceHubData}
      />

      {/* SIMPLE PAYMENT MODAL */}
      <SimplePaymentModal
        open={simplePayOpen}
        onClose={() => setSimplePayOpen(false)}
        defaultName={firebaseUser?.displayName || ''}
        defaultEmail={firebaseUser?.email || ''}
        payType={payType}
        setPayType={setPayType}
        payPayer={payPayer}
        setPayPayer={setPayPayer}
        payAmount={payAmount}
        setPayAmount={setPayAmount}
        setPayReceiptFile={setPayReceiptFile}
        payUploading={payUploading}
        payNoticeHtml={payNoticeHtml}
        onSubmitManual={handlePaymentSubmit}
        payGatewayConfig={payGatewayConfig}
        checkoutProvider={checkoutProvider}
        setCheckoutProvider={setCheckoutProvider}
        checkoutEmail={checkoutEmail}
        setCheckoutEmail={setCheckoutEmail}
        checkoutAmount={checkoutAmount}
        setCheckoutAmount={setCheckoutAmount}
        checkoutPurpose={checkoutPurpose}
        setCheckoutPurpose={setCheckoutPurpose}
        setCheckoutName={setCheckoutName}
        checkoutBusy={checkoutBusy}
        checkoutNotice={checkoutNotice}
        checkoutUrl={checkoutUrl}
        onStartOnline={handleStartOnlineCheckout}
        onToast={showToast}
        onOpenReceipt={() => {
          setReceiptPrefill({ mode: 'Receipt' });
          setReceiptGenOpen(true);
        }}
      />

      {/* FIXED FLOATING BOTTOM MENU */}
      <BottomNavBar
        activeTab={
          menuDrawerOpen
            ? 'menu'
            : simplePayOpen
              ? 'pay'
              : profileHubOpen
                ? 'account'
                : savedDrawerOpen
                  ? 'cart'
                  : activeBottomTab
        }
        cartCount={favorites.length}
        hasAccountAlert={Boolean(
          firebaseUser &&
            disputes.some((d) => d.openedByUid === firebaseUser.uid && d.status !== 'Resolved')
        )}
        onSelect={(tab) => {
          setActiveBottomTab(tab);
          if (tab === 'home') {
            setMenuDrawerOpen(false);
            setProfileHubOpen(false);
            setSavedDrawerOpen(false);
            setActiveModal(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else if (tab === 'category') {
            setMenuDrawerOpen(false);
            setProfileHubOpen(false);
            setSavedDrawerOpen(false);
            setActiveModal(null);
            document
              .getElementById('explorerSection')
              ?.scrollIntoView({ behavior: 'smooth' });
            window.setTimeout(() => {
              document.getElementById('explorerTopSearch')?.focus({ preventScroll: true });
            }, 350);
          } else if (tab === 'pay') {
            setMenuDrawerOpen(false);
            setProfileHubOpen(false);
            setSavedDrawerOpen(false);
            setActiveModal(null);
            setSimplePayOpen(true);
          } else if (tab === 'cart') {
            setMenuDrawerOpen(false);
            setProfileHubOpen(false);
            setSavedDrawerOpen(true);
          } else if (tab === 'account') {
            setMenuDrawerOpen(false);
            setSavedDrawerOpen(false);
            setProfileHubInitialSubView('main');
            setProfileHubOpen(true);
          } else if (tab === 'menu') {
            setProfileHubOpen(false);
            setSavedDrawerOpen(false);
            setMenuDrawerOpen(true);
          }
        }}
      />

      {/* NON-BLOCKING TOAST / FEEDBACK BANNER */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            left: 18,
            bottom: 78,
            zIndex: 120,
            maxWidth: 340,
            background: '#06234F',
            color: '#FFFFFF',
            border: '2px solid #F37A16',
            borderRadius: 8,
            padding: '0.65rem 0.9rem',
            fontSize: '0.84rem',
            fontWeight: 700,
            boxShadow: '0 8px 20px rgba(15,23,42,0.28)',
          }}
        >
          {toastMsg}
        </div>
      )}
    </>
  );
}
