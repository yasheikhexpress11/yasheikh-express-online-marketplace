import React from 'react';
import { CreditCard, Home, LayoutGrid, Search, ShoppingBag, UserCircle } from 'lucide-react';

export type BottomNavTab = 'home' | 'category' | 'pay' | 'cart' | 'account' | 'menu';

export function BottomNavBar({
  activeTab,
  cartCount,
  hasAccountAlert,
  onSelect,
}: {
  activeTab: BottomNavTab;
  cartCount: number;
  hasAccountAlert: boolean;
  onSelect: (tab: BottomNavTab) => void;
}) {
  const items: Array<{
    key: BottomNavTab;
    label: string;
    Icon: React.ComponentType<{ size?: number; strokeWidth?: number; 'aria-hidden'?: boolean }>;
    featured?: boolean;
  }> = [
    { key: 'home', label: 'Home', Icon: Home },
    { key: 'category', label: 'Search', Icon: Search },
    { key: 'pay', label: 'Pay', Icon: CreditCard, featured: true },
    { key: 'cart', label: 'Saved', Icon: ShoppingBag },
    { key: 'account', label: 'Account', Icon: UserCircle },
    { key: 'menu', label: 'Menu', Icon: LayoutGrid },
  ];

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[55] flex justify-center px-2 pb-2 sm:px-4 sm:pb-2.5"
      style={{ paddingBottom: 'max(0.45rem, env(safe-area-inset-bottom, 0px))' }}
    >
      <nav
        aria-label="Bottom Menu"
        className="pointer-events-auto grid w-full max-w-[560px] grid-cols-6 items-center rounded-2xl border border-[var(--border)] bg-[var(--card)]/95 px-1 py-1 shadow-[0_10px_28px_rgba(4,23,53,0.18)] backdrop-blur-md"
      >
        {items.map(({ key, label, Icon, featured }) => {
          const isActive = activeTab === key;

          if (featured) {
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelect(key)}
                aria-label="Make a Payment"
                className="group -mt-4 flex flex-col items-center justify-center gap-0.5 border-none bg-transparent p-0 cursor-pointer focus-visible:outline-none"
              >
                <span className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl border-2 border-[var(--card)] bg-gradient-to-br from-[#FA8928] via-[#F37A16] to-[#D9680B] text-white shadow-[0_6px_16px_rgba(243,122,22,0.42)] transition-transform duration-150 group-hover:-translate-y-0.5 group-active:scale-95">
                  <Icon size={19} strokeWidth={2.2} aria-hidden={true} />
                </span>
                <span className="text-[10px] font-extrabold tracking-tight text-[var(--heading)] whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl border-none px-0.5 py-1 transition-colors duration-150 cursor-pointer ${
                isActive
                  ? 'bg-[#FFF3E6] text-[#D9680B] dark:bg-orange-950/55 dark:text-[#FDBA74]'
                  : 'bg-transparent text-[var(--muted)] hover:bg-[var(--surface-sub)] hover:text-[var(--heading)]'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon size={18} strokeWidth={isActive ? 2.4 : 1.9} aria-hidden={true} />
                {key === 'cart' && cartCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F37A16] px-1 text-[9px] font-extrabold text-white tabular-nums">
                    {cartCount}
                  </span>
                )}
                {key === 'account' && hasAccountAlert && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full border border-[var(--card)] bg-[#DC2626]"
                  />
                )}
              </span>
              <span
                className={`text-[10px] leading-none whitespace-nowrap ${
                  isActive ? 'font-extrabold' : 'font-semibold'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
