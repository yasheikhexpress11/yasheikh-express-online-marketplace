export type HttpMethod = 'GET' | 'POST' | 'PATCH';

export interface OrderTileCounts {
  toPay: number;
  toShip: number;
  toReceive: number;
  toReview: number;
  refund: number;
  total: number;
}

export interface WalletEntry {
  provider: string;
  accountNumber: string;
  accountName?: string;
  currency: string;
}

export interface WalletAccount {
  provider: string;
  accountNumber: string;
  accountName: string;
  currency: string;
  wallets?: WalletEntry[];
}

export interface DashboardCounts {
  orders: OrderTileCounts;
  refunds: number;
  coupons: number;
  unreadNotifications: number;
  wallet?: WalletAccount;
  updatedAt: string;
}

export interface OpenApiEndpointItem {
  tag: 'Account' | 'Dashboard' | 'Orders' | 'Refund' | 'Services';
  method: HttpMethod;
  path: string;
  operationId: string;
  summary: string;
  schemaRef: string;
  liveCountKey?:
    | 'all'
    | 'unpaid'
    | 'toShip'
    | 'shipped'
    | 'toReview'
    | 'refund'
    | 'coupons'
    | 'addresses'
    | 'stores'
    | 'favorites'
    | 'history';
  routeTarget?:
    | 'settings'
    | 'orders_all'
    | 'orders_unpaid'
    | 'orders_toShip'
    | 'orders_shipped'
    | 'orders_toReview'
    | 'orders_refund'
    | 'disputes'
    | 'overseas'
    | 'addresses'
    | 'stores'
    | 'favorites'
    | 'history'
    | 'help'
    | 'payLater'
    | 'plus'
    | 'vip88'
    | 'coupons';
}

export const OPENAPI_ENDPOINT_GROUPS: Array<{
  tag: 'Account' | 'Dashboard' | 'Orders' | 'Refund' | 'Services';
  description: string;
  endpoints: OpenApiEndpointItem[];
}> = [
  {
    tag: 'Dashboard',
    description: 'Aggregate tile counts (single round-trip)',
    endpoints: [
      {
        tag: 'Dashboard',
        method: 'GET',
        path: '/account/dashboard',
        operationId: 'getDashboard',
        summary: 'All tile counts & unread notifications',
        schemaRef: 'DashboardCounts',
        liveCountKey: 'all',
        routeTarget: 'orders_all',
      },
    ],
  },
  {
    tag: 'Account',
    description: 'Header — identity & global settings',
    endpoints: [
      {
        tag: 'Account',
        method: 'GET',
        path: '/account/me',
        operationId: 'getAccount',
        summary: 'Current user profile',
        schemaRef: 'AccountProfile',
        routeTarget: 'settings',
      },
      {
        tag: 'Account',
        method: 'GET',
        path: '/account/wallet',
        operationId: 'getWallet',
        summary: 'Official Moniepoint Business settlement wallet',
        schemaRef: 'WalletAccount',
        routeTarget: 'settings',
      },
      {
        tag: 'Account',
        method: 'PATCH',
        path: '/account/settings',
        operationId: 'updateSettings',
        summary: 'Update global account settings',
        schemaRef: 'AccountSettings',
        routeTarget: 'settings',
      },
    ],
  },
  {
    tag: 'Orders',
    description: 'Card 1 — My Orders envelopes ({ count, items, page, pageSize })',
    endpoints: [
      {
        tag: 'Orders',
        method: 'GET',
        path: '/orders',
        operationId: 'listOrders',
        summary: 'All orders (optional ?state= filter)',
        schemaRef: 'OrderListResponse',
        liveCountKey: 'all',
        routeTarget: 'orders_all',
      },
      {
        tag: 'Orders',
        method: 'GET',
        path: '/orders/to-pay',
        operationId: 'listToPay',
        summary: 'UNPAID orders with count',
        schemaRef: 'OrderListResponse',
        liveCountKey: 'unpaid',
        routeTarget: 'orders_unpaid',
      },
      {
        tag: 'Orders',
        method: 'GET',
        path: '/orders/to-ship',
        operationId: 'listToShip',
        summary: 'Paid orders awaiting shipment with count',
        schemaRef: 'OrderListResponse',
        liveCountKey: 'toShip',
        routeTarget: 'orders_toShip',
      },
      {
        tag: 'Orders',
        method: 'GET',
        path: '/orders/to-receive',
        operationId: 'listToReceive',
        summary: 'Shipped / in-transit orders with count',
        schemaRef: 'OrderListResponse',
        liveCountKey: 'shipped',
        routeTarget: 'orders_shipped',
      },
      {
        tag: 'Orders',
        method: 'GET',
        path: '/orders/to-review',
        operationId: 'listToReview',
        summary: 'Delivered orders awaiting feedback with count',
        schemaRef: 'OrderListResponse',
        liveCountKey: 'toReview',
        routeTarget: 'orders_toReview',
      },
    ],
  },
  {
    tag: 'Refund',
    description: 'Refund case (child entity of Order) with count envelope',
    endpoints: [
      {
        tag: 'Refund',
        method: 'GET',
        path: '/refunds',
        operationId: 'listRefunds',
        summary: 'Refund cases with count',
        schemaRef: 'RefundListResponse',
        liveCountKey: 'refund',
        routeTarget: 'orders_refund',
      },
      {
        tag: 'Refund',
        method: 'POST',
        path: '/orders/{orderId}/refund',
        operationId: 'createRefundCase',
        summary: 'Spawn a refund case for an order',
        schemaRef: 'RefundCase',
        routeTarget: 'disputes',
      },
    ],
  },
  {
    tag: 'Services',
    description: 'Card 2 — Logistics, discovery, support & perks',
    endpoints: [
      {
        tag: 'Services',
        method: 'GET',
        path: '/services/overseas-ship',
        operationId: 'getOverseasShip',
        summary: 'Cross-border shipment records',
        schemaRef: 'Shipment[]',
        routeTarget: 'overseas',
      },
      {
        tag: 'Services',
        method: 'GET',
        path: '/services/shipping-address',
        operationId: 'listAddresses',
        summary: 'Shipping address list',
        schemaRef: 'Address[]',
        liveCountKey: 'addresses',
        routeTarget: 'addresses',
      },
      {
        tag: 'Services',
        method: 'POST',
        path: '/services/shipping-address',
        operationId: 'createAddress',
        summary: 'Add shipping address',
        schemaRef: 'Address',
        routeTarget: 'addresses',
      },
      {
        tag: 'Services',
        method: 'GET',
        path: '/services/followed-stores',
        operationId: 'listFollowedStores',
        summary: 'Followed sellers & stores',
        schemaRef: 'Store[]',
        liveCountKey: 'stores',
        routeTarget: 'stores',
      },
      {
        tag: 'Services',
        method: 'GET',
        path: '/services/favorites',
        operationId: 'listFavorites',
        summary: 'Favorites / wishlist items',
        schemaRef: 'ItemRef[]',
        liveCountKey: 'favorites',
        routeTarget: 'favorites',
      },
      {
        tag: 'Services',
        method: 'GET',
        path: '/services/browsing-history',
        operationId: 'listBrowsingHistory',
        summary: 'View-log history entries',
        schemaRef: 'ViewLog[]',
        liveCountKey: 'history',
        routeTarget: 'history',
      },
      {
        tag: 'Services',
        method: 'GET',
        path: '/services/help-center',
        operationId: 'getHelpCenter',
        summary: 'FAQs & support landing',
        schemaRef: 'object',
        routeTarget: 'help',
      },
      {
        tag: 'Services',
        method: 'GET',
        path: '/services/pay-later',
        operationId: 'getPayLater',
        summary: 'Installment credit plan status',
        schemaRef: 'CreditPlan',
        routeTarget: 'payLater',
      },
      {
        tag: 'Services',
        method: 'GET',
        path: '/services/plus',
        operationId: 'getPlusMembership',
        summary: 'PLUS base membership tier (Tier 1)',
        schemaRef: 'Membership',
        routeTarget: 'plus',
      },
      {
        tag: 'Services',
        method: 'GET',
        path: '/services/88-solution',
        operationId: 'get88SolutionMembership',
        summary: '88 Solution VIP tier (Tier 2 nested)',
        schemaRef: 'Membership',
        routeTarget: 'vip88',
      },
      {
        tag: 'Services',
        method: 'GET',
        path: '/services/coupons',
        operationId: 'listCoupons',
        summary: 'Available coupons with count',
        schemaRef: 'CouponListResponse',
        liveCountKey: 'coupons',
        routeTarget: 'coupons',
      },
    ],
  },
];

export const ACCOUNT_DASHBOARD_OPENAPI_SPEC = {
  openapi: '3.1.0',
  info: {
    title: 'Yasheikh Express Account Dashboard API',
    description:
      'OpenAPI 3.1.0 specification (v1.1.0) with badge-count support: each order, refund, and coupon endpoint returns a { count, items } envelope, and /account/dashboard aggregates all tile counts and unread notifications in a single call.',
    version: '1.1.0',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'Account Dashboard REST API',
    },
  ],
  tags: [
    { name: 'Account', description: 'Header — identity & global settings' },
    { name: 'Dashboard', description: 'Aggregate tile counts for the account home screen' },
    { name: 'Orders', description: 'Card 1 — My Orders filter projections with counts' },
    { name: 'Refund', description: 'Refund case (child entity of Order) with count' },
    {
      name: 'Services',
      description: 'Card 2 — Services grid (logistics, discovery, support, perks)',
    },
  ],
  paths: {
    '/account/me': {
      get: {
        tags: ['Account'],
        summary: 'Current user profile',
        operationId: 'getAccount',
        responses: {
          '200': {
            description: 'Account profile',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AccountProfile' },
              },
            },
          },
        },
      },
    },
    '/account/wallet': {
      get: {
        tags: ['Account'],
        summary: 'Official Moniepoint Business settlement wallet',
        operationId: 'getWallet',
        responses: {
          '200': {
            description: 'Wallet details',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/WalletAccount' },
              },
            },
          },
        },
      },
    },
    '/account/settings': {
      patch: {
        tags: ['Account'],
        summary: 'Update global account settings',
        operationId: 'updateSettings',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/AccountSettings' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Settings updated',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AccountProfile' },
              },
            },
          },
        },
      },
    },
    '/account/dashboard': {
      get: {
        tags: ['Dashboard'],
        summary: 'Aggregate tile counts for the account home screen',
        description:
          'Single call returning badge counts for all five order tiles, refunds, coupons, and unread notifications.',
        operationId: 'getDashboard',
        responses: {
          '200': {
            description: 'All tile counts',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/DashboardCounts' },
              },
            },
          },
        },
      },
    },
    '/orders': {
      get: {
        tags: ['Orders'],
        summary: 'All orders (optional state query filter)',
        operationId: 'listOrders',
        parameters: [
          { $ref: '#/components/parameters/OrderStateFilter' },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'pageSize', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          '200': {
            description: 'Filtered order list with count envelope',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrderListResponse' },
              },
            },
          },
        },
      },
    },
    '/orders/to-pay': {
      get: {
        tags: ['Orders'],
        summary: 'To pay tile (UNPAID orders with count)',
        operationId: 'listToPay',
        responses: {
          '200': {
            description: 'UNPAID orders with count',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrderListResponse' },
              },
            },
          },
        },
      },
    },
    '/orders/to-ship': {
      get: {
        tags: ['Orders'],
        summary: 'To ship tile (PAID / awaiting ship orders with count)',
        operationId: 'listToShip',
        responses: {
          '200': {
            description: 'TO_SHIP orders with count',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrderListResponse' },
              },
            },
          },
        },
      },
    },
    '/orders/to-receive': {
      get: {
        tags: ['Orders'],
        summary: 'To Receive tile (SHIPPED / IN_TRANSIT orders with count)',
        operationId: 'listToReceive',
        responses: {
          '200': {
            description: 'TO_RECEIVE orders with count',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrderListResponse' },
              },
            },
          },
        },
      },
    },
    '/orders/to-review': {
      get: {
        tags: ['Orders'],
        summary: 'To Review tile (DELIVERED / awaiting feedback orders with count)',
        operationId: 'listToReview',
        responses: {
          '200': {
            description: 'TO_REVIEW orders with count',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OrderListResponse' },
              },
            },
          },
        },
      },
    },
    '/refunds': {
      get: {
        tags: ['Refund'],
        summary: 'Refund tile with count',
        operationId: 'listRefunds',
        responses: {
          '200': {
            description: 'Refund cases with count',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RefundListResponse' },
              },
            },
          },
        },
      },
    },
    '/orders/{orderId}/refund': {
      post: {
        tags: ['Refund'],
        summary: 'Spawn a refund case for an order',
        operationId: 'createRefundCase',
        parameters: [
          {
            name: 'orderId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  reason: { type: 'string' },
                  amount: { type: 'number' },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'RefundCase created',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RefundCase' },
              },
            },
          },
        },
      },
    },
    '/services/overseas-ship': {
      get: {
        tags: ['Services'],
        summary: 'Overseas ship — international logistics tracking',
        operationId: 'getOverseasShip',
        responses: {
          '200': {
            description: 'Shipment records',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Shipment' },
                },
              },
            },
          },
        },
      },
    },
    '/services/shipping-address': {
      get: {
        tags: ['Services'],
        summary: 'Shipping address list',
        operationId: 'listAddresses',
        responses: {
          '200': {
            description: 'Address list',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Address' },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Services'],
        summary: 'Add shipping address',
        operationId: 'createAddress',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Address' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Address created',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Address' },
              },
            },
          },
        },
      },
    },
    '/services/followed-stores': {
      get: {
        tags: ['Services'],
        summary: 'Followed stores',
        operationId: 'listFollowedStores',
        responses: {
          '200': {
            description: 'Followed stores',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Store' },
                },
              },
            },
          },
        },
      },
    },
    '/services/favorites': {
      get: {
        tags: ['Services'],
        summary: 'Favorites / wishlist',
        operationId: 'listFavorites',
        responses: {
          '200': {
            description: 'Favorite items',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/ItemRef' },
                },
              },
            },
          },
        },
      },
    },
    '/services/browsing-history': {
      get: {
        tags: ['Services'],
        summary: 'Browsing history',
        operationId: 'listBrowsingHistory',
        responses: {
          '200': {
            description: 'View logs',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/ViewLog' },
                },
              },
            },
          },
        },
      },
    },
    '/services/help-center': {
      get: {
        tags: ['Services'],
        summary: 'Help center — FAQs & ticket submission',
        operationId: 'getHelpCenter',
        responses: {
          '200': { description: 'Help center landing' },
        },
      },
    },
    '/services/pay-later': {
      get: {
        tags: ['Services'],
        summary: 'Pay Later — installment credit',
        operationId: 'getPayLater',
        responses: {
          '200': {
            description: 'Credit plan',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CreditPlan' },
              },
            },
          },
        },
      },
    },
    '/services/plus': {
      get: {
        tags: ['Services'],
        summary: 'PLUS membership tier (Tier 1)',
        operationId: 'getPlusMembership',
        responses: {
          '200': {
            description: 'PLUS membership',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Membership' },
              },
            },
          },
        },
      },
    },
    '/services/88-solution': {
      get: {
        tags: ['Services'],
        summary: '88 Solution — premium membership tier (Tier 2 nested)',
        operationId: 'get88SolutionMembership',
        responses: {
          '200': {
            description: '88 Solution membership',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Membership' },
              },
            },
          },
        },
      },
    },
    '/services/coupons': {
      get: {
        tags: ['Services'],
        summary: 'Coupons / vouchers with count',
        operationId: 'listCoupons',
        responses: {
          '200': {
            description: 'Coupons with count',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CouponListResponse' },
              },
            },
          },
        },
      },
    },
  },
  components: {
    parameters: {
      OrderStateFilter: {
        name: 'state',
        in: 'query',
        schema: { $ref: '#/components/schemas/OrderState' },
      },
    },
    schemas: {
      DashboardCounts: {
        type: 'object',
        description: 'Aggregate counts for all tiles on the account screen',
        properties: {
          orders: { $ref: '#/components/schemas/OrderTileCounts' },
          refunds: { type: 'integer', description: 'Active refund cases' },
          coupons: { type: 'integer', description: 'Available coupons' },
          unreadNotifications: {
            type: 'integer',
            description: 'Global unread notification count (header badge)',
          },
          wallet: { $ref: '#/components/schemas/WalletAccount' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      WalletEntry: {
        type: 'object',
        properties: {
          provider: { type: 'string', example: 'Moniepoint Business' },
          accountNumber: { type: 'string', example: '3007918111' },
          accountName: { type: 'string', example: 'GALTIMARI MUSTAPHA BUKAR' },
          currency: { type: 'string', example: 'NGN' },
        },
      },
      WalletAccount: {
        type: 'object',
        description: 'Official marketplace payment/settlement wallet',
        properties: {
          provider: { type: 'string', example: 'Moniepoint Business' },
          accountNumber: { type: 'string', example: '3007918111' },
          accountName: { type: 'string', example: 'GALTIMARI MUSTAPHA BUKAR' },
          currency: { type: 'string', example: 'NGN' },
          wallets: {
            type: 'array',
            description: 'All verified official transfer wallets',
            items: { $ref: '#/components/schemas/WalletEntry' },
          },
        },
      },
      OrderTileCounts: {
        type: 'object',
        description: 'Per-tile counts for the My Orders card',
        properties: {
          toPay: { type: 'integer' },
          toShip: { type: 'integer' },
          toReceive: { type: 'integer' },
          toReview: { type: 'integer' },
          refund: { type: 'integer' },
          total: { type: 'integer', description: 'Sum across all order states' },
        },
      },
      OrderListResponse: {
        type: 'object',
        required: ['count', 'items'],
        properties: {
          count: { type: 'integer', description: 'Total matching orders (badge value)' },
          items: {
            type: 'array',
            items: { $ref: '#/components/schemas/Order' },
          },
          page: { type: 'integer', default: 1 },
          pageSize: { type: 'integer', default: 20 },
        },
      },
      RefundListResponse: {
        type: 'object',
        required: ['count', 'items'],
        properties: {
          count: { type: 'integer' },
          items: {
            type: 'array',
            items: { $ref: '#/components/schemas/RefundCase' },
          },
        },
      },
      CouponListResponse: {
        type: 'object',
        required: ['count', 'items'],
        properties: {
          count: { type: 'integer' },
          items: {
            type: 'array',
            items: { $ref: '#/components/schemas/Coupon' },
          },
        },
      },
      AccountProfile: {
        type: 'object',
        required: ['userId'],
        properties: {
          userId: { type: 'string', description: 'tb-prefixed account user id' },
          displayName: { type: 'string' },
          avatarUrl: { type: 'string', format: 'uri' },
          settings: { $ref: '#/components/schemas/AccountSettings' },
        },
      },
      AccountSettings: {
        type: 'object',
        properties: {
          notificationOptIn: { type: 'boolean' },
          locale: { type: 'string', example: 'en-NG' },
        },
      },
      OrderState: {
        type: 'string',
        enum: ['UNPAID', 'TO_SHIP', 'TO_RECEIVE', 'TO_REVIEW', 'CLOSED'],
      },
      Order: {
        type: 'object',
        required: ['orderId', 'state', 'total'],
        properties: {
          orderId: { type: 'string' },
          state: { $ref: '#/components/schemas/OrderState' },
          total: { type: 'number', format: 'decimal' },
          currency: { type: 'string', example: 'NGN' },
          createdAt: { type: 'string', format: 'date-time' },
          shippingAddressId: { type: 'string' },
          refundCase: { $ref: '#/components/schemas/RefundCase' },
        },
      },
      RefundCase: {
        type: 'object',
        required: ['refundId', 'orderId', 'status'],
        properties: {
          refundId: { type: 'string' },
          orderId: { type: 'string' },
          status: { type: 'string', enum: ['REQUESTED', 'PROCESSING', 'DONE'] },
          reason: { type: 'string' },
          amount: { type: 'number', format: 'decimal' },
        },
      },
      Shipment: {
        type: 'object',
        properties: {
          shipmentId: { type: 'string' },
          orderId: { type: 'string' },
          origin: { type: 'string' },
          destination: { type: 'string' },
          status: { type: 'string', enum: ['PENDING', 'IN_TRANSIT', 'DELIVERED'] },
        },
      },
      Address: {
        type: 'object',
        required: ['addressId', 'recipient', 'line1'],
        properties: {
          addressId: { type: 'string' },
          recipient: { type: 'string' },
          line1: { type: 'string' },
          city: { type: 'string' },
          country: { type: 'string', example: 'NG' },
        },
      },
      Store: {
        type: 'object',
        properties: {
          storeId: { type: 'string' },
          name: { type: 'string' },
          followedAt: { type: 'string', format: 'date-time' },
        },
      },
      ItemRef: {
        type: 'object',
        properties: {
          itemId: { type: 'string' },
          title: { type: 'string' },
          price: { type: 'number' },
        },
      },
      ViewLog: {
        type: 'object',
        properties: {
          itemId: { type: 'string' },
          viewedAt: { type: 'string', format: 'date-time' },
        },
      },
      CreditPlan: {
        type: 'object',
        properties: {
          availableLimit: { type: 'number', format: 'decimal' },
          currency: { type: 'string', example: 'NGN' },
          nextDueDate: { type: 'string', format: 'date' },
        },
      },
      Membership: {
        type: 'object',
        properties: {
          tier: { type: 'string', enum: ['PLUS', 'SOLUTION_88'] },
          active: { type: 'boolean' },
          expiresAt: { type: 'string', format: 'date' },
        },
      },
      Coupon: {
        type: 'object',
        properties: {
          couponId: { type: 'string' },
          discount: { type: 'number' },
          minSpend: { type: 'number' },
          expiresAt: { type: 'string', format: 'date' },
        },
      },
    },
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ bearerAuth: [] }],
} as const;
