import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  Briefcase,
  ChevronRight,
  Coins,
  Compass,
  CreditCard,
  FileWarning,
  Heart,
  HelpCircle,
  LayoutGrid,
  LogOut,
  MessageSquare,
  Plane,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  Store,
  Ticket,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AppLang } from '../lib/i18n.ts';
import {
  MarketplaceHubDataProps,
  MarketplaceServicesHub,
} from './MarketplaceServicesHub.tsx';

export type MenuDrawerTab = 'hub' | 'travel' | 'shop' | 'account';

export interface AccountMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  initialTab?: MenuDrawerTab;
  signedIn: boolean;
  userEmail?: string | null;
  displayName?: string | null;
  cartCount: number;
  coinBalance: number;
  unreadMessages: number;
  openDisputesCount: number;
  lang: AppLang;
  onToggleLocale: () => void;
  onOpenCategories: () => void;
  onOpenAccount: (
    subView?: 'main' | 'orders' | 'coupons' | 'credit' | 'disputes' | 'settings' | 'help'
  ) => void;
  onOpenCart: () => void;
  onOpenAuth: (mode: 'signin' | 'register') => void;
  onSignOut: () => Promise<void>;
  onOpenMessages: () => void;
  onOpenPayment: () => void;
  onOpenBusiness: () => void;
  onOpenDsCenter: () => void;
  onOpenSellerLogin: () => void;
  onOpenLegal: (tab: 'terms' | 'privacy' | 'refund' | 'faq') => void;
  onReportIpr: () => void;
  hubData: MarketplaceHubDataProps;
}

export function AccountMenuDrawer({
  open,
  onClose,
  initialTab = 'hub',
  signedIn,
  userEmail,
  displayName,
  cartCount,
  coinBalance,
  unreadMessages,
  openDisputesCount,
  lang,
  onToggleLocale,
  onOpenCategories,
  onOpenAccount,
  onOpenCart,
  onOpenAuth,
  onSignOut,
  onOpenMessages,
  onOpenPayment,
  onOpenBusiness,
  onOpenDsCenter,
  onOpenSellerLogin,
  onOpenLegal,
  onReportIpr,
  hubData,
}: AccountMenuDrawerProps) {
  const [activeTab, setActiveTab] = useState<MenuDrawerTab>(initialTab);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const userName = displayName?.trim() || userEmail?.split('@')[0] || 'Member';

  const userItems: Array<{
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean | 'true' }>;
    meta?: string;
    alert?: boolean;
    onClick: () => void;
  }> = [
    {
      label: 'My Coins',
      icon: Coins,
      meta: coinBalance > 0 ? coinBalance.toLocaleString('en-NG') : undefined,
      onClick: () => {
        onClose();
        onOpenAccount('credit');
      },
    },
    {
      label: 'Message Center',
      icon: MessageSquare,
      meta: unreadMessages > 0 ? String(unreadMessages) : undefined,
      alert: unreadMessages > 0,
      onClick: () => {
        onClose();
        onOpenMessages();
      },
    },
    {
      label: 'Payment',
      icon: CreditCard,
      onClick: () => {
        onClose();
        onOpenPayment();
      },
    },
    {
      label: 'Wish List',
      icon: Heart,
      meta: cartCount > 0 ? String(cartCount) : undefined,
      onClick: () => {
        onClose();
        onOpenCart();
      },
    },
    {
      label: 'My Coupons',
      icon: Ticket,
      onClick: () => {
        onClose();
        onOpenAccount('coupons');
      },
    },
  ];

  const businessAndPolicyItems: Array<{
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean | 'true' }>;
    meta?: string;
    alert?: boolean;
    onClick: () => void;
  }> = [
    {
      label: 'Settings',
      icon: Settings,
      onClick: () => {
        onClose();
        onOpenAccount('settings');
      },
    },
    {
      label: 'YasheikhExpress Business',
      icon: Briefcase,
      onClick: () => {
        onClose();
        onOpenBusiness();
      },
    },
    {
      label: 'DS Center',
      icon: Boxes,
      meta: 'Dropshipping',
      onClick: () => {
        onClose();
        onOpenDsCenter();
      },
    },
    {
      label: 'Seller Log In',
      icon: Store,
      onClick: () => {
        onClose();
        onOpenSellerLogin();
      },
    },
    {
      label: 'Return & refund policy',
      icon: RotateCcw,
      onClick: () => {
        onClose();
        onOpenLegal('refund');
      },
    },
    {
      label: 'Help Center',
      icon: HelpCircle,
      onClick: () => {
        onClose();
        onOpenLegal('faq');
      },
    },
    {
      label: 'Disputes & Reports',
      icon: AlertTriangle,
      meta: openDisputesCount > 0 ? String(openDisputesCount) : undefined,
      alert: openDisputesCount > 0,
      onClick: () => {
        onClose();
        onOpenAccount('disputes');
      },
    },
    {
      label: 'Report IPR infringement',
      icon: ShieldAlert,
      onClick: () => {
        onClose();
        onReportIpr();
      },
    },
    {
      label: 'Penalties information',
      icon: FileWarning,
      onClick: () => {
        onClose();
        onOpenLegal('terms');
      },
    },
  ];

  const scopedHubData: MarketplaceHubDataProps = {
    ...hubData,
    onAfterNavigate: onClose,
  };

  const navTabs: Array<{
    id: MenuDrawerTab;
    label: string;
    Icon: React.ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean | 'true' }>;
  }> = [
    { id: 'hub', label: 'Hub', Icon: Compass },
    { id: 'travel', label: 'Travel', Icon: Plane },
    { id: 'shop', label: 'Shop', Icon: ShoppingBag },
    { id: 'account', label: 'Account', Icon: UserIcon },
  ];

  return (
    <div
      className="fixed inset-0 z-[130] flex justify-end bg-slate-950/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="YasheikhExpress Menu & Services Hub"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-[440px] flex-col overflow-hidden border-l-2 border-[var(--orange)] bg-[var(--card)] text-[var(--heading)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. BRANDED STICKY HEADER + QUICK ICON STRIP */}
        <div
          className="shrink-0 px-3 pt-2.5 pb-2 text-white"
          style={{
            background: 'linear-gradient(125deg, #041735 0%, #0A3678 65%, #124899 100%)',
            borderBottom: '2px solid #F37A16',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Explore listings"
                title="Explore Listings"
                onClick={() => {
                  onClose();
                  onOpenCategories();
                }}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <LayoutGrid size={17} aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label={`Nigeria region (${lang.toUpperCase()})`}
                title={`Nigeria (${lang.toUpperCase()}) — tap to switch language`}
                onClick={onToggleLocale}
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2 text-xs font-extrabold text-white transition-colors hover:bg-white/20"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-3.5 w-5 overflow-hidden rounded-[2px] border border-white/30"
                >
                  <span className="h-full w-1/3 bg-[#008751]" />
                  <span className="h-full w-1/3 bg-white" />
                  <span className="h-full w-1/3 bg-[#008751]" />
                </span>
                <span>{lang.toUpperCase()}</span>
              </button>

              <button
                type="button"
                aria-label="Open Account"
                title="Account"
                onClick={() => {
                  onClose();
                  onOpenAccount('main');
                }}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <UserIcon size={17} aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label={`Wish list (${cartCount} items)`}
                title={`Saved (${cartCount})`}
                onClick={() => {
                  onClose();
                  onOpenCart();
                }}
                className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <ShoppingCart size={17} aria-hidden="true" />
                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F37A16] px-1 text-[10px] font-extrabold leading-none text-white">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              aria-label="Close menu"
              title="Close menu"
              onClick={onClose}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white transition-colors hover:bg-[#F37A16]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          {/* Segmented 4-Tab Bar */}
          <div
            role="tablist"
            aria-label="Menu sections"
            className="mt-2.5 grid grid-cols-4 gap-1 rounded-xl bg-black/25 p-1"
          >
            {navTabs.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-lg border-none px-1.5 text-[11px] font-extrabold transition-all ${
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
        </div>

        {/* 2. SCROLLABLE CONTENT AREA */}
        <div className="flex-1 overflow-y-auto p-3.5 pb-8">
          {/* Compact Auth Greeting Strip */}
          <div className="mb-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-sub)] px-3 py-2.5">
            {!signedIn ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[var(--heading)]">
                    YasheikhExpress Hub
                  </div>
                  <div className="text-[11px] text-[var(--muted)]">
                    Sign in to unlock wallet, rewards &amp; orders
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('signin');
                    }}
                    className="btn btn-orange btn-sm text-[11px]"
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('register');
                    }}
                    className="btn btn-outline btn-sm text-[11px]"
                  >
                    Register
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAccount('main');
                  }}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 border-none bg-transparent p-0 text-left"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0A3678] text-xs font-extrabold text-white">
                    {userName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <div className="truncate text-xs font-extrabold text-[var(--heading)]">
                      {userName}
                    </div>
                    <div className="truncate text-[11px] text-[var(--muted)]">
                      {userEmail || 'Verified Account'}
                    </div>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void onSignOut().then(() => onClose());
                  }}
                  className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-bold text-[var(--heading)] hover:border-red-500 hover:text-red-600"
                >
                  <LogOut size={12} aria-hidden="true" />
                  <span>Out</span>
                </button>
              </div>
            )}
          </div>

          {activeTab === 'hub' && <MarketplaceServicesHub mode="overview" data={scopedHubData} />}
          {activeTab === 'travel' && <MarketplaceServicesHub mode="travel" data={scopedHubData} />}
          {activeTab === 'shop' && <MarketplaceServicesHub mode="categories" data={scopedHubData} />}

          {activeTab === 'account' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-sub)] py-1.5">
                <div className="px-3.5 pb-1 pt-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                  My Marketplace
                </div>
                {userItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.onClick}
                      className="flex min-h-[42px] w-full cursor-pointer items-center justify-between gap-3 border-none bg-transparent px-3.5 py-1.5 text-left text-xs font-bold text-[var(--heading)] transition-colors hover:bg-[var(--card)]"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon size={16} className="shrink-0 text-[var(--orange)]" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        {item.meta && (
                          <span
                            className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                              item.alert
                                ? 'bg-red-600 text-white'
                                : 'bg-[var(--card)] text-[var(--muted)]'
                            }`}
                          >
                            {item.meta}
                          </span>
                        )}
                        <ChevronRight size={14} className="text-[var(--muted)]" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-sub)] py-1.5">
                <div className="px-3.5 pb-1 pt-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                  Business &amp; Policies
                </div>
                {businessAndPolicyItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.onClick}
                      className="flex min-h-[40px] w-full cursor-pointer items-center justify-between gap-3 border-none bg-transparent px-3.5 py-1.5 text-left text-xs font-semibold text-[var(--heading)] transition-colors hover:bg-[var(--card)]"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon size={15} className="shrink-0 text-[var(--muted)]" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        {item.meta && (
                          <span
                            className={`text-[10px] font-bold ${
                              item.alert ? 'text-red-600' : 'text-[var(--muted)]'
                            }`}
                          >
                            {item.meta}
                          </span>
                        )}
                        <ChevronRight size={13} className="text-[var(--muted)]" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
