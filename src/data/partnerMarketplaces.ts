export type MarketplaceCategoryId = 'global' | 'africa' | 'regional' | 'specialty';

export type PartnershipTrackId =
  | 'last_mile'
  | 'vendor_onboarding'
  | 'affiliate'
  | 'payments';

export interface MarketplaceStoreEntry {
  id: string;
  name: string;
  category: MarketplaceCategoryId;
  region: string;
  focus: string;
  websiteUrl: string;
  partnerPortalUrl?: string;
}

export const MARKETPLACE_CATEGORIES: Array<{
  id: MarketplaceCategoryId;
  label: string;
  shortLabel: string;
}> = [
  { id: 'global', label: 'Global General Marketplaces', shortLabel: 'Global' },
  { id: 'africa', label: 'Nigeria & Africa', shortLabel: 'Nigeria & Africa' },
  { id: 'regional', label: 'Major Regional Platforms', shortLabel: 'Regional' },
  { id: 'specialty', label: 'Fashion, Handmade, Tech & Home', shortLabel: 'Fashion, Tech & Home' },
];

export const PARTNERSHIP_TRACKS: Array<{
  id: PartnershipTrackId;
  label: string;
  summary: string;
}> = [
  {
    id: 'last_mile',
    label: 'Last-Mile Delivery (Maiduguri / Nigeria)',
    summary: 'Local parcel pickup, verification, and doorstep delivery across Maiduguri and Borno State.',
  },
  {
    id: 'vendor_onboarding',
    label: 'Vendor & Store Onboarding',
    summary: 'Co-listing verified sellers, electronics, fashion, and home goods for Borno State buyers.',
  },
  {
    id: 'affiliate',
    label: 'Affiliate Sales & Assisted Sourcing',
    summary: 'Cross-border product discovery, affiliate referrals, and assisted ordering for local customers.',
  },
  {
    id: 'payments',
    label: 'Payments & Installment Settlement',
    summary: 'Local NGN bank/wallet transfer reconciliation and structured installment support.',
  },
];

export const MARKETPLACE_STORES_DIRECTORY: MarketplaceStoreEntry[] = [
  // Global General Marketplaces (10)
  {
    id: 'mkt_amazon',
    name: 'Amazon',
    category: 'global',
    region: 'Global',
    focus: 'General retail, electronics, books, home',
    websiteUrl: 'https://www.amazon.com',
    partnerPortalUrl: 'https://sell.amazon.com',
  },
  {
    id: 'mkt_temu',
    name: 'Temu',
    category: 'global',
    region: 'Global',
    focus: 'Value consumer goods, fashion, accessories',
    websiteUrl: 'https://www.temu.com',
    partnerPortalUrl: 'https://seller.temu.com',
  },
  {
    id: 'mkt_aliexpress',
    name: 'AliExpress',
    category: 'global',
    region: 'Global / China',
    focus: 'Direct-from-factory consumer imports',
    websiteUrl: 'https://www.aliexpress.com',
    partnerPortalUrl: 'https://portals.aliexpress.com',
  },
  {
    id: 'mkt_walmart',
    name: 'Walmart',
    category: 'global',
    region: 'North America / Global',
    focus: 'Everyday essentials, electronics, home',
    websiteUrl: 'https://www.walmart.com',
    partnerPortalUrl: 'https://marketplace.walmart.com',
  },
  {
    id: 'mkt_ebay',
    name: 'eBay',
    category: 'global',
    region: 'Global',
    focus: 'New & pre-owned goods, auto parts, tech',
    websiteUrl: 'https://www.ebay.com',
    partnerPortalUrl: 'https://partnernetwork.ebay.com',
  },
  {
    id: 'mkt_alibaba',
    name: 'Alibaba.com',
    category: 'global',
    region: 'Global / China',
    focus: 'Wholesale B2B sourcing & bulk trade',
    websiteUrl: 'https://www.alibaba.com',
    partnerPortalUrl: 'https://seller.alibaba.com',
  },
  {
    id: 'mkt_rakuten',
    name: 'Rakuten',
    category: 'global',
    region: 'Japan / Global',
    focus: 'General marketplace & cashback retail',
    websiteUrl: 'https://www.rakuten.com',
    partnerPortalUrl: 'https://rakutenadvertising.com',
  },
  {
    id: 'mkt_wish',
    name: 'Wish',
    category: 'global',
    region: 'Global',
    focus: 'Budget gadgets, home items, apparel',
    websiteUrl: 'https://www.wish.com',
    partnerPortalUrl: 'https://merchant.wish.com',
  },
  {
    id: 'mkt_dhgate',
    name: 'DHgate',
    category: 'global',
    region: 'Global / China',
    focus: 'Small-batch wholesale & electronics',
    websiteUrl: 'https://www.dhgate.com',
    partnerPortalUrl: 'https://seller.dhgate.com',
  },
  {
    id: 'mkt_fruugo',
    name: 'Fruugo',
    category: 'global',
    region: 'Global / UK',
    focus: 'Cross-border multi-category retail',
    websiteUrl: 'https://www.fruugo.com',
    partnerPortalUrl: 'https://sell.fruugo.com',
  },

  // Nigeria & Africa (5)
  {
    id: 'mkt_jumia_ng',
    name: 'Jumia Nigeria',
    category: 'africa',
    region: 'Nigeria',
    focus: 'Nationwide e-commerce, phones, appliances',
    websiteUrl: 'https://www.jumia.com.ng',
    partnerPortalUrl: 'https://vendorcenter.jumia.com.ng',
  },
  {
    id: 'mkt_konga_ng',
    name: 'Konga Nigeria',
    category: 'africa',
    region: 'Nigeria',
    focus: 'Computing, phones, fashion, home goods',
    websiteUrl: 'https://www.konga.com',
    partnerPortalUrl: 'https://sellerhq.konga.com',
  },
  {
    id: 'mkt_payporte',
    name: 'PayPorte',
    category: 'africa',
    region: 'Nigeria',
    focus: 'Fashion, lifestyle, accessories',
    websiteUrl: 'https://www.payporte.com',
  },
  {
    id: 'mkt_slot_ng',
    name: 'Slot.ng',
    category: 'africa',
    region: 'Nigeria',
    focus: 'Smartphones, laptops, consumer tech',
    websiteUrl: 'https://slot.ng',
  },
  {
    id: 'mkt_kara_ng',
    name: 'Kara Nigeria',
    category: 'africa',
    region: 'Nigeria',
    focus: 'Phones, electronics, solar & home gear',
    websiteUrl: 'https://kara.com.ng',
  },

  // Major Regional Platforms (11)
  {
    id: 'mkt_taobao',
    name: 'Taobao',
    category: 'regional',
    region: 'China',
    focus: 'Direct consumer marketplace & sourcing',
    websiteUrl: 'https://www.taobao.com',
  },
  {
    id: 'mkt_jd',
    name: 'JD.com',
    category: 'regional',
    region: 'China',
    focus: 'Electronics, appliances, fast fulfillment',
    websiteUrl: 'https://www.jd.com',
  },
  {
    id: 'mkt_tmall',
    name: 'Tmall',
    category: 'regional',
    region: 'China',
    focus: 'Flagship brand storefronts',
    websiteUrl: 'https://www.tmall.com',
  },
  {
    id: 'mkt_shopee',
    name: 'Shopee',
    category: 'regional',
    region: 'Southeast Asia',
    focus: 'Mobile-first general marketplace',
    websiteUrl: 'https://shopee.com',
    partnerPortalUrl: 'https://seller.shopee.com',
  },
  {
    id: 'mkt_lazada',
    name: 'Lazada',
    category: 'regional',
    region: 'Southeast Asia',
    focus: 'Regional retail & electronics',
    websiteUrl: 'https://www.lazada.com',
    partnerPortalUrl: 'https://sellercenter.lazada.com',
  },
  {
    id: 'mkt_flipkart',
    name: 'Flipkart',
    category: 'regional',
    region: 'India',
    focus: 'Smartphones, apparel, home essentials',
    websiteUrl: 'https://www.flipkart.com',
    partnerPortalUrl: 'https://seller.flipkart.com',
  },
  {
    id: 'mkt_mercado_livre',
    name: 'Mercado Livre',
    category: 'regional',
    region: 'Latin America',
    focus: 'Leading LatAm marketplace & logistics',
    websiteUrl: 'https://www.mercadolivre.com.br',
    partnerPortalUrl: 'https://vendedores.mercadolivre.com.br',
  },
  {
    id: 'mkt_ozon',
    name: 'Ozon',
    category: 'regional',
    region: 'Eastern Europe / Eurasia',
    focus: 'Multi-category online retail',
    websiteUrl: 'https://www.ozon.ru',
    partnerPortalUrl: 'https://seller.ozon.ru',
  },
  {
    id: 'mkt_allegro',
    name: 'Allegro',
    category: 'regional',
    region: 'Poland / Europe',
    focus: 'Central European marketplace leader',
    websiteUrl: 'https://allegro.pl',
    partnerPortalUrl: 'https://salescenter.allegro.com',
  },
  {
    id: 'mkt_trendyol',
    name: 'Trendyol',
    category: 'regional',
    region: 'Turkey / EMEA',
    focus: 'Apparel, lifestyle, general retail',
    websiteUrl: 'https://www.trendyol.com',
    partnerPortalUrl: 'https://partner.trendyol.com',
  },
  {
    id: 'mkt_hepsiburada',
    name: 'Hepsiburada',
    category: 'regional',
    region: 'Turkey',
    focus: 'Electronics, appliances, general goods',
    websiteUrl: 'https://www.hepsiburada.com',
    partnerPortalUrl: 'https://merchant.hepsiburada.com',
  },

  // Fashion, Handmade, Tech & Home (12)
  {
    id: 'mkt_shein',
    name: 'Shein',
    category: 'specialty',
    region: 'Global',
    focus: 'Fast fashion, apparel, accessories',
    websiteUrl: 'https://www.shein.com',
    partnerPortalUrl: 'https://www.shein.com/affiliate-program',
  },
  {
    id: 'mkt_asos',
    name: 'ASOS',
    category: 'specialty',
    region: 'UK / Global',
    focus: 'Contemporary fashion & footwear',
    websiteUrl: 'https://www.asos.com',
  },
  {
    id: 'mkt_zalando',
    name: 'Zalando',
    category: 'specialty',
    region: 'Europe',
    focus: 'Branded clothing, shoes, beauty',
    websiteUrl: 'https://www.zalando.com',
    partnerPortalUrl: 'https://partner.zalando.com',
  },
  {
    id: 'mkt_vinted',
    name: 'Vinted',
    category: 'specialty',
    region: 'Europe / North America',
    focus: 'Pre-owned fashion & peer resale',
    websiteUrl: 'https://www.vinted.com',
  },
  {
    id: 'mkt_zappos',
    name: 'Zappos',
    category: 'specialty',
    region: 'United States',
    focus: 'Footwear, bags, apparel',
    websiteUrl: 'https://www.zappos.com',
  },
  {
    id: 'mkt_etsy',
    name: 'Etsy',
    category: 'specialty',
    region: 'Global',
    focus: 'Handmade, vintage, custom goods',
    websiteUrl: 'https://www.etsy.com',
    partnerPortalUrl: 'https://www.etsy.com/sell',
  },
  {
    id: 'mkt_best_buy',
    name: 'Best Buy',
    category: 'specialty',
    region: 'North America',
    focus: 'Consumer electronics & appliances',
    websiteUrl: 'https://www.bestbuy.com',
    partnerPortalUrl: 'https://partners.bestbuy.com',
  },
  {
    id: 'mkt_newegg',
    name: 'Newegg',
    category: 'specialty',
    region: 'Global / US',
    focus: 'PC hardware, components, tech',
    websiteUrl: 'https://www.newegg.com',
    partnerPortalUrl: 'https://www.newegg.com/sellers',
  },
  {
    id: 'mkt_samsung',
    name: 'Samsung',
    category: 'specialty',
    region: 'Global / Nigeria',
    focus: 'Smartphones, TVs, home appliances',
    websiteUrl: 'https://www.samsung.com/ng/',
    partnerPortalUrl: 'https://www.samsung.com/us/business/',
  },
  {
    id: 'mkt_wayfair',
    name: 'Wayfair',
    category: 'specialty',
    region: 'North America / Europe',
    focus: 'Furniture, decor, home improvement',
    websiteUrl: 'https://www.wayfair.com',
    partnerPortalUrl: 'https://partners.wayfair.com',
  },
  {
    id: 'mkt_ikea',
    name: 'IKEA',
    category: 'specialty',
    region: 'Global',
    focus: 'Flat-pack furniture & home living',
    websiteUrl: 'https://www.ikea.com',
  },
  {
    id: 'mkt_tiktok_shop',
    name: 'TikTok Shop',
    category: 'specialty',
    region: 'Global',
    focus: 'Social commerce & creator storefronts',
    websiteUrl: 'https://shop.tiktok.com',
    partnerPortalUrl: 'https://seller.tiktok.com',
  },
];

export function buildPartnershipEmailDraft(
  storeName: string,
  trackId: PartnershipTrackId,
  partnerPortalUrl?: string
): { subject: string; body: string } {
  const track = PARTNERSHIP_TRACKS.find((t) => t.id === trackId) ?? PARTNERSHIP_TRACKS[0];
  const subject = `Partnership Inquiry: ${storeName} x Yasheikh Express (${track.label})`;
  const portalLine = partnerPortalUrl ? `\nPartner / Seller Portal: ${partnerPortalUrl}` : '';
  const body = [
    `Hello ${storeName} Partnerships Team,`,
    '',
    `I am Mustapha Bukar Galtimari, Founder of Yasheikh Express Online Marketplace based in Maiduguri, Borno State, Nigeria.`,
    '',
    `We are reaching out to explore a ${track.label.toLowerCase()} collaboration with ${storeName}. ${track.summary}`,
    '',
    `What Yasheikh Express brings to Maiduguri & Borno State:`,
    `- Local presence covering Old & New GRA, Polo, Pompomari, Bulumkutu, and surrounding areas`,
    `- Verified customer onboarding, assisted sourcing, and structured local order tracking`,
    `- Local NGN payment reconciliation (Moniepoint Business: 3007918111 / Opay: 8107041096) with receipt verification`,
    portalLine,
    '',
    `Could you connect us with the right contact or confirm eligibility requirements to get started? We would be glad to share our onboarding documents and arrange a brief call.`,
    '',
    `Best regards,`,
    `Mustapha Bukar Galtimari`,
    `Founder, Yasheikh Express Online Marketplace`,
    `Maiduguri, Borno State, Nigeria`,
    `Email: yasheikhexpress@gmail.com`,
    `Phone / WhatsApp: +234 810 704 1096 | +234 912 277 2006`,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');

  return { subject, body };
}
