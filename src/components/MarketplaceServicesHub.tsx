import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  Car,
  ChevronDown,
  CreditCard,
  ExternalLink,
  Flower2,
  Gift,
  Globe,
  Hammer,
  HelpCircle,
  Home,
  KeyRound,
  LayoutGrid,
  LocateFixed,
  MapPin,
  Monitor,
  Package,
  Plane,
  Printer,
  Search,
  Share2,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Trophy,
  Tv,
  Users,
  UtensilsCrossed,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import { AppLang } from '../lib/i18n.ts';
import { ReferralRecord, TokenWallet } from '../types/marketplace.ts';

export type HubSectionMode = 'overview' | 'travel' | 'categories';

export interface MarketplaceHubDataProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onSearchSubmit: () => void;
  activeCategory: string;
  onSelectCategory: (category: string, searchTerm?: string) => void;
  onResetBrandFilter: () => void;
  onOpenMyOrders: () => void;
  onOpenWalletTab: (tab: 'tokens' | 'rent' | 'deals' | 'referrals') => void;
  onOpenPayment: () => void;
  onOpenRefundPolicy: () => void;
  onOpenMapMode: (mode: 'pins' | 'google' | 'social') => void;
  onToggleLiveGps: () => void;
  isLiveGps: boolean;
  gpsAccuracy: number | null;
  listingPinsCount: number;
  onOpenInvest: () => void;
  onOpenAgentApply: () => void;
  onOpenSellList: () => void;
  onOpenExploreDeals: () => void;
  onOpenAiAgent?: () => void;
  onOpenAbout: () => void;
  userUid?: string;
  tokenWallet?: TokenWallet;
  referrals: ReferralRecord[];
  rentReminderCount: number;
  offerCount: number;
  dealCount: number;
  lang: AppLang;
  onChangeLang: (lang: AppLang) => void;
  onAfterNavigate?: () => void;
}

interface ShopCategoryTile {
  id: string;
  label: string;
  mappedCategory: string;
  icon: React.ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean | 'true' }>;
  tileClass: string;
}

export const HUB_SHOP_CATEGORIES: ShopCategoryTile[] = [
  {
    id: 'food',
    label: 'Food',
    mappedCategory: 'Food',
    icon: UtensilsCrossed,
    tileClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
  {
    id: 'land-house',
    label: 'Land & House',
    mappedCategory: 'Land and House',
    icon: Home,
    tileClass: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  },
  {
    id: 'rent-house',
    label: 'Rent House',
    mappedCategory: 'Houses for Rent',
    icon: KeyRound,
    tileClass: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300',
  },
  {
    id: 'car',
    label: 'Car',
    mappedCategory: 'Vehicles',
    icon: Car,
    tileClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800/70 dark:text-slate-200',
  },
  {
    id: 'apparel',
    label: 'Apparel & Accessories',
    mappedCategory: 'Apparel & Accessories',
    icon: Shirt,
    tileClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  },
  {
    id: 'appliances',
    label: 'Home Appliances',
    mappedCategory: 'Home Appliances',
    icon: Tv,
    tileClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  },
  {
    id: 'computer',
    label: 'Computer & Office',
    mappedCategory: 'Computer & Office',
    icon: Monitor,
    tileClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
  },
  {
    id: 'improvement',
    label: 'Home Improvement',
    mappedCategory: 'Home Improvement',
    icon: Hammer,
    tileClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  },
  {
    id: 'garden',
    label: 'Home & Garden',
    mappedCategory: 'Home & Garden',
    icon: Flower2,
    tileClass: 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300',
  },
  {
    id: 'sports',
    label: 'Sports & Entertainment',
    mappedCategory: 'Sports & Entertainment',
    icon: Trophy,
    tileClass: 'bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300',
  },
  {
    id: 'office',
    label: 'Office & School Supplies',
    mappedCategory: 'Office & School Supplies',
    icon: BookOpen,
    tileClass: 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
  },
];

export const HUB_ALL_CATEGORIES = [
  'All',
  'Land and House',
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

export function ShopCategoriesStrip({
  activeCategory,
  onSelectCategory,
}: {
  activeCategory: string;
  onSelectCategory: (category: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="mb-3 border-b border-[var(--divider)] pb-3"
      aria-label="Shop Categories"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-bold tracking-wide text-[var(--muted)]">
            Shop Categories
          </span>
          {activeCategory !== 'All' && (
            <button
              type="button"
              onClick={() => onSelectCategory('All')}
              className="cursor-pointer border-none bg-transparent p-0 text-[11px] font-bold text-[var(--orange)] underline underline-offset-2 hover:opacity-80"
            >
              Reset ({activeCategory})
            </button>
          )}
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="cursor-pointer shrink-0 border-none bg-transparent px-1 py-0.5 text-xs font-bold text-[var(--heading)] underline-offset-2 transition-colors hover:text-[var(--orange)] hover:underline"
        >
          {expanded ? 'Show less' : 'View all'}
        </button>
      </div>

      <div
        className={
          expanded
            ? 'grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
            : 'ysx-no-scrollbar flex gap-2 overflow-x-auto pb-0.5'
        }
      >
        {HUB_SHOP_CATEGORIES.map((tile) => {
          const Icon = tile.icon;
          const isSelected = activeCategory === tile.mappedCategory;
          return (
            <button
              key={tile.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectCategory(isSelected ? 'All' : tile.mappedCategory)}
              className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                expanded ? 'w-full' : 'whitespace-nowrap'
              } ${
                isSelected
                  ? 'border-[var(--orange)] bg-[#FFF3E6] text-[#C25A06] dark:bg-orange-950/50 dark:text-[#FDBA74]'
                  : 'border-[var(--border-soft)] bg-[var(--surface-sub)] text-[var(--heading)] hover:border-[var(--orange)]'
              }`}
            >
              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tile.tileClass}`}
              >
                <Icon size={14} aria-hidden="true" />
              </span>
              <span className="leading-tight">{tile.label}</span>
            </button>
          );
        })}
      </div>

      {expanded && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--divider)] pt-2.5">
          {HUB_ALL_CATEGORIES.map((cat) => {
            const selected = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectCategory(cat)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  selected
                    ? 'border-[var(--orange)] bg-[var(--orange)] text-white'
                    : 'border-[var(--border-soft)] bg-transparent text-[var(--muted)] hover:border-[var(--orange)] hover:text-[var(--heading)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

type TravelVertical = 'flights' | 'hotels' | 'cars';
type MarketLocale = 'NG' | 'GLOBAL';

export function MarketplaceServicesHub({
  mode,
  data,
}: {
  mode: HubSectionMode;
  data: MarketplaceHubDataProps;
}) {
  const [vertical, setVertical] = useState<TravelVertical>('flights');
  const [locale, setLocale] = useState<MarketLocale>('NG');
  const [tripFrom, setTripFrom] = useState('Maiduguri');
  const [tripTo, setTripTo] = useState('');
  const [tripDate, setTripDate] = useState('');
  const [rewardsExpanded, setRewardsExpanded] = useState(false);
  const [rewardsHelpOpen, setRewardsHelpOpen] = useState(false);
  const [showAllCats, setShowAllCats] = useState(false);

  const myReferrals = useMemo(
    () => (data.userUid ? data.referrals.filter((r) => r.referrerUid === data.userUid) : []),
    [data.referrals, data.userUid]
  );

  const referralCommissionTokens = useMemo(
    () =>
      myReferrals.reduce(
        (sum, r) => sum + (Number.isFinite(r.rewardTokens) ? r.rewardTokens : 0),
        0
      ),
    [myReferrals]
  );

  const tokenBalance = data.tokenWallet ? Math.max(0, Number(data.tokenWallet.balance || 0)) : 0;
  const orderRewardNgn = tokenBalance * 1000;
  const referralCommissionNgn = Math.max(0, referralCommissionTokens) * 1000;

  const done = (fn: () => void) => {
    data.onAfterNavigate?.();
    fn();
  };

  const handleTravelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      vertical === 'flights'
        ? 'Flight Booking'
        : vertical === 'hotels'
          ? 'Hotel Stay'
          : 'Car Rental';
    const dest = tripTo.trim() || 'Abuja, Lagos';
    const dateStr = tripDate ? ` on ${tripDate}` : '';
    const text = `Hello YasheikhExpress, I need a ${label}: from ${tripFrom.trim() || 'Maiduguri'} to ${dest}${dateStr}. Market: ${locale}.`;
    const link = document.createElement('a');
    link.href = `https://wa.me/2348107041096?text=${encodeURIComponent(text)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  if (mode === 'travel') {
    return (
      <div className="flex flex-col gap-3">
        {/* Service Vertical Switcher + NG (EN) + Search deals worldwide */}
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-sub)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1" role="tablist" aria-label="Travel services">
              {(
                [
                  { id: 'flights', label: 'Flights', Icon: Plane },
                  { id: 'hotels', label: 'Hotels', Icon: Building2 },
                  { id: 'cars', label: 'Car rentals', Icon: Car },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = vertical === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setVertical(id)}
                    className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                      active
                        ? 'border-[var(--orange)] bg-[#FFF3E6] text-[#C25A06] dark:bg-orange-950/60 dark:text-[#FDBA74]'
                        : 'border-transparent bg-transparent text-[var(--muted)] hover:bg-[var(--card)] hover:text-[var(--heading)]'
                    }`}
                  >
                    <Icon size={13} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <label className="relative inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 text-[11px] font-bold text-[var(--heading)]">
              {locale === 'NG' ? (
                <span
                  aria-hidden="true"
                  className="inline-flex h-2.5 w-3.5 shrink-0 overflow-hidden rounded-[2px] border border-slate-300 dark:border-slate-600"
                >
                  <span className="h-full w-1/3 bg-[#008751]" />
                  <span className="h-full w-1/3 bg-white" />
                  <span className="h-full w-1/3 bg-[#008751]" />
                </span>
              ) : (
                <Globe size={12} className="text-[var(--orange)]" aria-hidden="true" />
              )}
              <select
                aria-label="Market locale and language"
                value={`${locale}:${data.lang}`}
                onChange={(e) => {
                  const [nextLoc, nextLang] = e.target.value.split(':') as [MarketLocale, AppLang];
                  setLocale(nextLoc);
                  if (nextLang !== data.lang) data.onChangeLang(nextLang);
                }}
                className="cursor-pointer appearance-none bg-transparent pr-3.5 text-[11px] font-bold text-[var(--heading)] outline-none"
              >
                <option value="NG:en">NG (EN)</option>
                <option value="NG:ha">NG (HA)</option>
                <option value="NG:kr">NG (KR)</option>
                <option value="GLOBAL:en">Global (EN)</option>
              </select>
              <ChevronDown
                size={11}
                aria-hidden="true"
                className="pointer-events-none absolute right-1 text-[var(--muted)]"
              />
            </label>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              done(() => data.onSearchSubmit());
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex flex-1 items-center">
              <Search
                size={14}
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 text-[var(--muted)]"
              />
              <input
                type="text"
                value={data.searchQuery}
                onChange={(e) => data.onSearchChange(e.target.value)}
                placeholder="Search deals worldwide"
                className="min-h-[38px] w-full rounded-xl border border-[var(--border)] bg-[var(--card)] py-1.5 pl-8 pr-7 text-xs font-medium text-[var(--heading)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--orange)]"
              />
              {data.searchQuery.trim() && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => data.onSearchChange('')}
                  className="absolute right-2 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-[var(--muted)] hover:text-[var(--heading)]"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="btn btn-orange btn-sm shrink-0 rounded-xl px-3.5 text-xs font-extrabold"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => done(() => data.onResetBrandFilter())}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#0A3678] bg-[#0A3678] px-2 py-0.5 text-[10px] font-extrabold text-white dark:border-[#F37A16] dark:bg-[#F37A16]"
              >
                <Sparkles size={10} aria-hidden="true" />
                <span>YasheikhExpress</span>
              </button>
              <span className="font-semibold text-[var(--muted)]">
                {locale === 'NG' ? 'Nigeria (NG)' : 'Worldwide'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => done(() => data.onOpenSellList())}
              className="cursor-pointer border-none bg-transparent text-[11px] font-bold text-[#D9680B] underline-offset-2 hover:underline dark:text-[#FDBA74]"
            >
              Sell on YasheikhExpress
            </button>
          </div>
        </div>

        {/* Flight / Hotel / Car Rental Booking Request Form */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3.5 shadow-sm">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h3 className="m-0 text-sm font-extrabold text-[var(--heading)]">
                {vertical === 'flights'
                  ? 'Flight Booking Request'
                  : vertical === 'hotels'
                    ? 'Hotel & Accommodation Inquiry'
                    : 'Car Rental Inquiry'}
              </h3>
              <p className="mt-0.5 mb-0 text-[11px] leading-snug text-[var(--muted)]">
                Send your itinerary directly to the YasheikhExpress desk on WhatsApp for verified local &amp; international rates.
              </p>
            </div>
          </div>
          <form onSubmit={handleTravelSubmit} className="grid grid-cols-1 gap-2">
            <input
              type="text"
              value={tripFrom}
              onChange={(e) => setTripFrom(e.target.value)}
              placeholder={vertical === 'hotels' ? 'City / Area (e.g. Maiduguri)' : 'From (e.g. Maiduguri)'}
              className="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] px-3 text-xs text-[var(--heading)] outline-none focus:border-[var(--orange)]"
            />
            <input
              type="text"
              value={tripTo}
              onChange={(e) => setTripTo(e.target.value)}
              placeholder={
                vertical === 'hotels'
                  ? 'Guests / Rooms needed'
                  : vertical === 'cars'
                    ? 'Vehicle type / Drop-off'
                    : 'Destination (e.g. Abuja, Lagos)'
              }
              className="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] px-3 text-xs text-[var(--heading)] outline-none focus:border-[var(--orange)]"
            />
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={tripDate}
                onChange={(e) => setTripDate(e.target.value)}
                aria-label="Preferred travel date"
                className="min-h-[38px] flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 text-xs text-[var(--heading)] outline-none focus:border-[var(--orange)]"
              />
              <button
                type="submit"
                className="btn btn-orange btn-sm shrink-0 rounded-xl px-4 text-xs font-extrabold"
              >
                Request Quote
              </button>
            </div>
          </form>
        </div>

        {/* Pending Rewards Card (exact live NGN · 0 SDA · 0 USDT + My orders + Details) */}
        <div
          className="rounded-2xl p-3.5 text-white shadow-sm"
          style={{
            background: 'linear-gradient(135deg, #0A3678 0%, #1F2E7A 54%, #4B2375 100%)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-white">Pending rewards</div>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 text-xs font-bold tabular-nums text-[#FDBA74]">
                <span>{(orderRewardNgn + referralCommissionNgn).toLocaleString('en-NG')} NGN</span>
                <span aria-hidden="true" className="text-white/40">&middot;</span>
                <span className="text-indigo-100">0 SDA</span>
                <span aria-hidden="true" className="text-white/40">&middot;</span>
                <span className="text-indigo-100">0 USDT</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => done(() => data.onOpenMyOrders())}
                className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-white/25 bg-white/15 px-2.5 text-[11px] font-bold text-white hover:bg-white/25"
              >
                <Package size={12} aria-hidden="true" />
                My orders
              </button>
              <button
                type="button"
                aria-expanded={rewardsExpanded}
                onClick={() => {
                  setRewardsExpanded((p) => !p);
                  if (rewardsExpanded) setRewardsHelpOpen(false);
                }}
                className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2.5 text-[11px] font-bold text-white hover:bg-white/20"
              >
                {rewardsExpanded ? 'Hide' : 'Details'}
                <ChevronDown
                  size={12}
                  aria-hidden="true"
                  className={`transition-transform ${rewardsExpanded ? 'rotate-180' : ''}`}
                />
              </button>
              <button
                type="button"
                aria-label="How rewards work"
                onClick={() => {
                  setRewardsExpanded(true);
                  setRewardsHelpOpen((p) => !p);
                }}
                className="inline-flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white/20"
              >
                <HelpCircle size={13} aria-hidden="true" />
              </button>
            </div>
          </div>

          {rewardsExpanded && (
            <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-white/15 pt-2.5 text-[11px]">
              <div>
                <div className="text-indigo-100/80">My order rewards</div>
                <div className="font-extrabold tabular-nums text-white">
                  {orderRewardNgn.toLocaleString('en-NG')} Naira &middot; 0 SDA &middot; 0 USDT
                </div>
              </div>
              <div>
                <div className="text-indigo-100/80">Referral commission</div>
                <div className="font-extrabold tabular-nums text-white">
                  {referralCommissionNgn.toLocaleString('en-NG')} Naira &middot; 0 SDA &middot; 0 USDT
                </div>
              </div>
              {rewardsHelpOpen && (
                <div className="col-span-2 mt-1 rounded-xl border border-white/20 bg-black/25 p-2.5 leading-relaxed text-indigo-50">
                  1. Buy or refer a friend &rarr; 2. 7-day protection period &rarr; 3. Unlocked in NGN, SDA (Sidra Chain), or USDT.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'categories') {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">
            Shop Categories
          </div>
          <button
            type="button"
            onClick={() => setShowAllCats((p) => !p)}
            className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-1 text-[11px] font-extrabold text-[#D9680B] hover:border-[var(--orange)] dark:text-[#FDBA74]"
          >
            {showAllCats ? 'Hide extra' : 'View all'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {HUB_SHOP_CATEGORIES.map((tile) => {
            const Icon = tile.icon;
            const isSelected = data.activeCategory === tile.mappedCategory;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() =>
                  done(() => {
                    data.onSelectCategory(tile.mappedCategory, '');
                    document.getElementById('explorerSection')?.scrollIntoView({ behavior: 'smooth' });
                  })
                }
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition-colors ${
                  isSelected
                    ? 'border-[var(--orange)] bg-[#FFF7ED] text-[#C25A06] dark:bg-orange-950/40 dark:text-[#FDBA74]'
                    : 'border-[var(--border-soft)] bg-[var(--surface-sub)] text-[var(--heading)] hover:border-[var(--orange)]'
                }`}
              >
                <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tile.tileClass}`}>
                  <Icon size={14} aria-hidden="true" />
                </span>
                <span className="leading-tight">{tile.label}</span>
              </button>
            );
          })}
        </div>

        {showAllCats && (
          <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
              <Utensils size={12} aria-hidden="true" className="text-[var(--orange)]" />
              All Marketplace Categories
            </div>
            <div className="flex flex-wrap gap-1.5">
              {HUB_ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    done(() => {
                      data.onSelectCategory(cat, '');
                      document.getElementById('explorerSection')?.scrollIntoView({ behavior: 'smooth' });
                    })
                  }
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    data.activeCategory === cat
                      ? 'border-[var(--orange)] bg-[var(--orange)] text-white'
                      : 'border-[var(--border)] bg-[var(--card)] text-[var(--heading)] hover:border-[var(--orange)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // mode === 'overview' — Welcome, 1% fee, 01–04 How It Works, Token Wallet & Rent Reminders, Payments, Map & GPS, Invest & Agent
  return (
    <div className="flex flex-col gap-3">
      {/* Welcome to YasheikhExpress Banner */}
      <div className="overflow-hidden rounded-2xl border border-[#14499A]/35 bg-gradient-to-br from-[#06234F] via-[#0A3678] to-[#0D4494] p-3.5 text-white shadow-sm">
        <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FDBA74]">
          MAIDUGURI &amp; BORNO STATE
        </div>
        <h3 className="m-0 mt-1 text-base font-black leading-snug text-white">
          Welcome to <span className="text-[#FDBA74]">YasheikhExpress</span>
        </h3>
        <div className="mt-0.5 text-xs font-bold text-slate-100">
          Houses, Land &ldquo;House Rent&rdquo; Cars, Electronics, Cloth &amp; Fashion
        </div>
        <p className="m-0 mt-1.5 text-[11px] leading-relaxed text-slate-200">
          Yasheikhexpress Online Marketplace partners with trusted business owners and their agents. Come buy products, or let us sell your products online through Yasheikhexpress. Our company fee is <strong className="text-[#FCD34D]">1%</strong> of the product sale price.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            className="btn btn-orange btn-sm text-[11px]"
            onClick={() => done(() => data.onOpenExploreDeals())}
          >
            <ShoppingBag size={12} aria-hidden="true" />
            Explore Deals
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm text-[11px]"
            style={{
              background: 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              borderColor: 'rgba(255,255,255,0.32)',
            }}
            onClick={() => done(() => data.onOpenSellList())}
          >
            <Home size={12} aria-hidden="true" />
            Sell With Us
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm text-[11px]"
            style={{
              background: 'rgba(255,255,255,0.08)',
              color: '#FFFFFF',
              borderColor: 'rgba(255,255,255,0.24)',
            }}
            onClick={() => done(() => data.onOpenAgentApply())}
          >
            <Briefcase size={12} aria-hidden="true" />
            Become an Agent
          </button>
          {data.onOpenAiAgent && (
            <button
              type="button"
              className="btn btn-outline btn-sm text-[11px]"
              style={{
                background: 'rgba(243,122,22,0.22)',
                color: '#FFFFFF',
                borderColor: 'rgba(253,186,116,0.55)',
              }}
              onClick={() => done(() => data.onOpenAiAgent?.())}
            >
              <Sparkles size={12} aria-hidden="true" />
              AI Agent
            </button>
          )}
        </div>
      </div>

      {/* 01–04 How It Works */}
      <div className="grid grid-cols-2 gap-2">
        {[
          {
            num: '01',
            Icon: LayoutGrid,
            title: 'Browse & Contact',
            desc: 'Land, Houses, Vehicles, Electronics & Fashion in Borno.',
          },
          {
            num: '02',
            Icon: ShieldCheck,
            title: 'Verified Partners',
            desc: 'Trusted owners & accepted agents chat directly.',
          },
          {
            num: '03',
            Icon: Users,
            title: 'Fair 1% Fee',
            desc: 'Simple 1% fee with verified Opay & Moniepoint Business wallets.',
          },
          {
            num: '04',
            Icon: Printer,
            title: 'Instant Receipts',
            desc: 'Generate & print clean receipts anytime, free.',
          },
        ].map(({ num, Icon, title, desc }) => (
          <div
            key={num}
            className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] p-2.5"
          >
            <div className="flex items-center gap-1 text-[11px] font-extrabold text-[var(--heading)]">
              <Icon size={13} className="shrink-0 text-[var(--orange)]" aria-hidden="true" />
              <span className="truncate">{num}. {title}</span>
            </div>
            <p className="m-0 mt-1 text-[10px] leading-snug text-[var(--muted)]">{desc}</p>
          </div>
        ))}
      </div>

      {/* My Token Wallet & Rent Reminders */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#0A3678] to-[#14499A] text-[#FDBA74]">
            <Wallet size={15} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold text-[var(--heading)]">
              My Token Wallet &amp; Rent Reminders
            </div>
            <div className="text-[11px] text-[var(--muted)] tabular-nums">
              <strong className="text-[var(--price-ink)]">{tokenBalance}</strong> Tokens &middot;{' '}
              {data.rentReminderCount} Rent &middot; {data.offerCount} Offers &middot;{' '}
              {data.dealCount} Deals
            </div>
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            className="btn btn-orange btn-sm justify-center text-[11px]"
            onClick={() => done(() => data.onOpenWalletTab('tokens'))}
          >
            Open Wallet
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm justify-center text-[11px]"
            onClick={() => done(() => data.onOpenWalletTab('rent'))}
          >
            Rent &amp; Offers
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm justify-center text-[11px]"
            onClick={() => done(() => data.onOpenWalletTab('deals'))}
          >
            Deals
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm justify-center text-[11px]"
            onClick={() => done(() => data.onOpenWalletTab('referrals'))}
          >
            <Gift size={12} aria-hidden="true" />
            Referrals
          </button>
        </div>
      </div>

      {/* Payments | Map & GPS | Invest & Agent */}
      <div className="grid grid-cols-1 gap-2.5">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-sub)] p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-[var(--heading)]">Payments</div>
              <p className="m-0 mt-0.5 text-[11px] text-[var(--muted)]">
                Orders, rent &amp; installments via Transfer or Online Checkout.
              </p>
            </div>
            <CreditCard size={16} className="shrink-0 text-[var(--orange)]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-orange btn-sm text-[11px]"
              onClick={() => done(() => data.onOpenPayment())}
            >
              Make a Payment
            </button>
            <button
              type="button"
              onClick={() => done(() => data.onOpenRefundPolicy())}
              className="cursor-pointer border-none bg-transparent p-0 text-[11px] font-bold text-[var(--muted)] underline underline-offset-2 hover:text-[var(--orange)]"
            >
              1% Fee &amp; Refund Policy
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#14499A]/40 bg-gradient-to-br from-[#0A3678] via-[#0D4494] to-[#06234F] p-3 text-white">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-white">Map &amp; GPS</div>
              <p className="m-0 mt-0.5 text-[11px] text-slate-200 tabular-nums">
                {data.listingPinsCount} Maiduguri pins &middot;{' '}
                {data.isLiveGps
                  ? `GPS live${data.gpsAccuracy !== null ? ` (±${data.gpsAccuracy}m)` : ''}`
                  : 'GPS off'}
              </p>
            </div>
            <MapPin size={16} className="shrink-0 text-[#FDBA74]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              className="btn btn-orange btn-sm text-[11px]"
              onClick={() => done(() => data.onOpenMapMode('pins'))}
            >
              <ExternalLink size={11} aria-hidden="true" />
              Open Map &amp; Pins
            </button>
            <button
              type="button"
              onClick={() => done(() => data.onOpenMapMode('google'))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/20"
            >
              <Globe size={11} aria-hidden="true" />
              Google Map
            </button>
            <button
              type="button"
              onClick={data.onToggleLiveGps}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                data.isLiveGps
                  ? 'border-red-300/60 bg-red-600 text-white'
                  : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <LocateFixed size={11} aria-hidden="true" />
              {data.isLiveGps ? 'Stop GPS' : 'Live GPS'}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-sub)] p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-[var(--heading)]">Invest &amp; Agent</div>
              <p className="m-0 mt-0.5 text-[11px] text-[var(--muted)]">
                40% equity share open or apply to sell as a verified agent.
              </p>
            </div>
            <Briefcase size={16} className="shrink-0 text-[var(--orange)]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              className="btn btn-navy btn-sm text-[11px]"
              onClick={() => done(() => data.onOpenInvest())}
            >
              Open Invest Page
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm text-[11px]"
              onClick={() => done(() => data.onOpenAgentApply())}
            >
              Apply as Agent
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm text-[11px]"
              onClick={() => done(() => data.onOpenAbout())}
            >
              <Share2 size={11} aria-hidden="true" />
              About &amp; Groups
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
