export type OrderState = 'UNPAID' | 'TO_SHIP' | 'TO_RECEIVE' | 'TO_REVIEW' | 'CLOSED';

export type RefundCaseStatus = 'REQUESTED' | 'PROCESSING' | 'DONE';

export type MyOrdersFilterKey =
  | 'all'
  | 'unpaid'
  | 'toShip'
  | 'shipped'
  | 'toReview'
  | 'refund';

export interface RefundCase {
  refundId: string;
  orderId: string;
  status: RefundCaseStatus;
  reason: string;
  details: string;
  createdAt: string;
}

export interface OrderEntity {
  orderId: string;
  userId: string;
  listingId?: string;
  title: string;
  amount: string;
  amountNgn: number;
  state: OrderState;
  bucket: Exclude<MyOrdersFilterKey, 'all' | 'refund'> | 'closed';
  statusLabel: string;
  subtitle: string;
  refundCase?: RefundCase;
}

export interface StateMachineSpecRow {
  state: OrderState | 'REFUND';
  filterKey: Exclude<MyOrdersFilterKey, 'all'>;
  entryTile: string;
  exitTile: string;
  dataObject: string;
  color: string;
}

export const STATE_MACHINE_SPEC: StateMachineSpecRow[] = [
  {
    state: 'UNPAID',
    filterKey: 'unpaid',
    entryTile: 'To pay',
    exitTile: 'To ship',
    dataObject: 'Order(substate=UNPAID)',
    color: '#F37A16',
  },
  {
    state: 'TO_SHIP',
    filterKey: 'toShip',
    entryTile: 'To ship',
    exitTile: 'To Receive',
    dataObject: 'Order(substate=TO_SHIP)',
    color: '#0A3678',
  },
  {
    state: 'TO_RECEIVE',
    filterKey: 'shipped',
    entryTile: 'To Receive',
    exitTile: 'To Review',
    dataObject: 'Order(substate=TO_RECEIVE)',
    color: '#0284C7',
  },
  {
    state: 'TO_REVIEW',
    filterKey: 'toReview',
    entryTile: 'To Review',
    exitTile: 'Closed (review submitted)',
    dataObject: 'Order(substate=TO_REVIEW)',
    color: '#15803D',
  },
  {
    state: 'REFUND',
    filterKey: 'refund',
    entryTile: 'Refund',
    exitTile: 'Closed (resolved)',
    dataObject: 'RefundCase(orderId)',
    color: '#B91C1C',
  },
];

export interface ServiceTileSpecRow {
  key: string;
  tile: string;
  module: string;
  trigger: 'tap';
  downstreamDependency: string;
  route:
    | 'overseas'
    | 'addresses'
    | 'stores'
    | 'favorites'
    | 'history'
    | 'help'
    | 'payLater'
    | 'plus'
    | 'coupons'
    | 'vip88';
}

export const SERVICE_TILE_LOGIC_MAP: ServiceTileSpecRow[] = [
  {
    key: 'overseas',
    tile: 'Overseas ship',
    module: 'International logistics',
    trigger: 'tap',
    downstreamDependency: 'reads default address + active orders',
    route: 'overseas',
  },
  {
    key: 'addresses',
    tile: 'Shipping address',
    module: 'Address CRUD',
    trigger: 'tap',
    downstreamDependency: 'feeds To ship / To Receive',
    route: 'addresses',
  },
  {
    key: 'stores',
    tile: 'Followed stores',
    module: 'Discovery / CRM',
    trigger: 'tap',
    downstreamDependency: 'store-follow list',
    route: 'stores',
  },
  {
    key: 'favorites',
    tile: 'Favorites',
    module: 'Wishlist',
    trigger: 'tap',
    downstreamDependency: 'item-wishlist table',
    route: 'favorites',
  },
  {
    key: 'history',
    tile: 'Browsing history',
    module: 'Discovery',
    trigger: 'tap',
    downstreamDependency: 'view-log history',
    route: 'history',
  },
  {
    key: 'help',
    tile: 'Help center',
    module: 'Support',
    trigger: 'tap',
    downstreamDependency: 'ticket / FAQ system',
    route: 'help',
  },
  {
    key: 'payLater',
    tile: 'Pay Later',
    module: 'Credit financing',
    trigger: 'tap',
    downstreamDependency: 'billing / installment module',
    route: 'payLater',
  },
  {
    key: 'plus',
    tile: 'PLUS',
    module: 'Membership (Tier 1)',
    trigger: 'tap',
    downstreamDependency: 'subscription module',
    route: 'plus',
  },
  {
    key: 'coupons',
    tile: 'Coupons',
    module: 'Promotion',
    trigger: 'tap',
    downstreamDependency: 'voucher table',
    route: 'coupons',
  },
  {
    key: 'vip88',
    tile: '88 Solution',
    module: 'Membership (Tier 2 VIP)',
    trigger: 'tap',
    downstreamDependency: 'subscription module (nested)',
    route: 'vip88',
  },
];

export function parseNgnAmount(raw: string | number | undefined): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  }
  const match = String(raw || '')
    .replace(/,/g, '')
    .match(/\d+(\.\d+)?/);
  if (!match) return 0;
  const parsed = Number.parseFloat(match[0]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function countByState(orders: OrderEntity[]) {
  const counts = {
    UNPAID: 0,
    TO_SHIP: 0,
    TO_RECEIVE: 0,
    TO_REVIEW: 0,
    CLOSED: 0,
    REFUND: 0,
  };
  for (const order of orders) {
    counts[order.state] += 1;
    if (order.refundCase && order.refundCase.status !== 'DONE') {
      counts.REFUND += 1;
    }
  }
  return counts;
}
