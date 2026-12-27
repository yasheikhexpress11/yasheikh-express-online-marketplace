export type AppLang = 'en' | 'ha' | 'kr';

export const LANG_LABELS: Record<AppLang, string> = {
  en: 'English',
  ha: 'Hausa',
  kr: 'Kanuri',
};

export interface UiCopy {
  // Header & Navigation
  account: string;
  applyAgent: string;
  agentHub: string;
  adminRoom: string;
  getStarted: string;
  installApp: string;
  notifications: string;
  brandSubtitle: string;

  // Hero & Partner Card
  heroEyebrow: string;
  heroTitleStart: string;
  heroTitleCats: string;
  heroBodyStart: string;
  heroBodyAreas: string;
  heroBodyEnd: string;
  partnerEyebrow: string;
  partnerTitle: string;
  partnerDescStart: string;
  partnerDescEnd: string;
  exploreListings: string;
  invest: string;
  joinGoogle: string;
  becomeAgent: string;
  sellWithUs: string;

  // Trust Strip
  trust1Title: string;
  trust1Desc: string;
  trust2Title: string;
  trust2Desc: string;
  trust3Title: string;
  trust3Desc: string;
  trust4Title: string;
  trust4Desc: string;

  // Explorer & Filters
  explorerTitle: string;
  allCategories: string;
  searchPlaceholder: string;
  allAreas: string;
  minPrice: string;
  maxPrice: string;
  allStatuses: string;
  availableOnly: string;
  soldOnly: string;
  sortNewest: string;
  sortLowHigh: string;
  sortHighLow: string;
  sortNearest: string;
  clearFilters: string;
  useMyGps: string;
  featuredBadge: string;
  videoTour: string;
  pinFeatured: string;
  unpinFeatured: string;
  cleanLaunchTitle: string;
  cleanLaunchDesc: string;
  noMatches: string;
  viewChatBuy: string;
  shareQr: string;
  save: string;
  saved: string;
  edit: string;
  delete: string;
  bookInspection: string;
  reportListing: string;

  // Wallets, Installments, Checkout & Investment
  walletsTitle: string;
  walletsDesc: string;
  paymentTypeLabel: string;
  payerLabel: string;
  amountLabel: string;
  receiptFileLabel: string;
  submitPayment: string;
  onlineCheckout: string;
  onlineCheckoutReady: string;
  onlineCheckoutWait: string;
  investTitle: string;
  investDesc: string;
  investContact: string;
  investCta: string;
  agentCta: string;

  // Token Wallet & Rent Reminders
  tokenWalletTitle: string;
  tokenWalletSubtitle: string;
  rentRemindersTitle: string;
  noRentReminders: string;
  tokenBalanceLabel: string;

  // About, Map & Footer
  aboutTitle: string;
  aboutP1: string;
  aboutFounder: string;
  mapTitle: string;
  connectGps: string;
  stopGps: string;
  copyInvite: string;
  footerCredit: string;
  termsFaq: string;
  chatAdmin: string;
  receiptInvoice: string;
  liveVoice: string;

  // Modals (Common, Auth, Agent, Legal)
  close: string;
  cancel: string;
  confirm: string;
  authModalTitle: string;
  authModalSubtitle: string;
  agentModalTitle: string;
  agentModalSubtitle: string;
  agentNameLabel: string;
  agentPhoneLabel: string;
  agentAreaLabel: string;
  agentNotesLabel: string;
  agentPhotoLabel: string;
  agentIdTypeLabel: string;
  agentIdDocLabel: string;
  agentSubmitBtn: string;
  legalModalTitle: string;
  legalTermsTab: string;
  legalPrivacyTab: string;
  legalRefundTab: string;
  legalFaqTab: string;
  detailQuickInquiry: string;
  detailSaveInquiry: string;
  detailChatWhatsapp: string;
  detailChatAdmin: string;
  detailReviewsTitle: string;
  detailInspectionTitle: string;

  // Admin Room
  adminRoomTitle: string;
  tabPost: string;
  tabAnalytics: string;
  tabTools: string;
  tabChatBubble: string;
  tabUsers: string;
  tabPayments: string;
  tabAgents: string;
  tabInspections: string;
  tabActivity: string;
  tabReports: string;
  tabTokens: string;
  adminLockBtn: string;
  adminSecurityBtn: string;
}

export const I18N: Record<AppLang, UiCopy> = {
  en: {
    account: 'Register / Google / Gmail',
    applyAgent: 'Apply as Agent',
    agentHub: 'Agent Hub',
    adminRoom: 'Admin Room',
    getStarted: 'Get Started',
    installApp: 'Install App',
    notifications: 'Alerts',
    brandSubtitle: 'ONLINE MARKETPLACE',

    heroEyebrow: 'MAIDUGURI & BORNO STATE',
    heroTitleStart: 'Welcome to',
    heroTitleCats: 'Houses, Land "House Rent" Cars, Electronics, Cloth & Fashion',
    heroBodyStart: 'Buy, sell, rent, pay in installments, or invest with',
    heroBodyAreas: 'Old & New GRA, Galtimari, Furi Polo, Pompomari, Bulumkutu',
    heroBodyEnd: ', and all of Borno State.',
    partnerEyebrow: 'Trusted Partners & Agents',
    partnerTitle: 'Yasheikhexpress Online Marketplace',
    partnerDescStart:
      'Yasheikhexpress Online Marketplace partners with trusted business owners and their agents. Come buy products, or let us sell your products online through Yasheikhexpress. Our company fee is',
    partnerDescEnd: 'of the product sale price.',
    exploreListings: 'Explore Listings',
    invest: 'I Want To Invest',
    joinGoogle: 'Join / Connect Google',
    becomeAgent: 'Become an Agent',
    sellWithUs: 'Sell With Us',

    trust1Title: 'Browse & Contact',
    trust1Desc: 'Search Land, Houses, Vehicles, Electronics & Fashion across Borno State.',
    trust2Title: 'Verified Partners',
    trust2Desc: 'Trusted business owners and accepted agents post & chat directly.',
    trust3Title: 'Transparent 1% Fee',
    trust3Desc: 'Flat 1% marketplace fee on product sales — zero hidden charges.',
    trust4Title: 'Safe Payments',
    trust4Desc: 'Opay, Moniepoint, Paystack/Flutterwave checkout & installment tracking.',

    explorerTitle: 'Marketplace Explorer & Listings',
    allCategories: 'All',
    searchPlaceholder: 'Search by location (Old GRA, Polo, Pompomari...) or title...',
    allAreas: 'All Areas / Neighborhoods',
    minPrice: 'Min Price (₦)',
    maxPrice: 'Max Price (₦)',
    allStatuses: 'All Statuses',
    availableOnly: 'Available Only',
    soldOnly: 'SOLD Only',
    sortNewest: 'Sort: Newest First',
    sortLowHigh: 'Price: Low to High',
    sortHighLow: 'Price: High to Low',
    sortNearest: 'Nearest (GPS)',
    clearFilters: 'Clear Filters',
    useMyGps: 'Use My GPS Location',
    featuredBadge: 'FEATURED',
    videoTour: 'Video Tour',
    pinFeatured: 'Pin Featured',
    unpinFeatured: 'Unpin',
    cleanLaunchTitle: 'No Listings Available Yet',
    cleanLaunchDesc:
      'No stock or placeholder listings. Only the official Yasheikh Express logo is shown until Admin or an accepted Agent posts a verified listing.',
    noMatches: 'No listings match your current filter.',
    viewChatBuy: 'View / Chat to Buy',
    shareQr: 'Share / QR',
    save: 'Save',
    saved: 'Saved',
    edit: 'Edit',
    delete: 'Delete',
    bookInspection: 'Book Inspection',
    reportListing: 'Report Listing',

    walletsTitle: 'Wallets & Rent / Installments',
    walletsDesc: 'Transfer to our official wallet accounts and attach your receipt for fast verification.',
    paymentTypeLabel: 'Payment Type',
    payerLabel: 'Payer Name & Phone',
    amountLabel: 'Amount (₦) & Wallet Used',
    receiptFileLabel: 'Attach Payment Receipt (Optional)',
    submitPayment: 'Submit Payment Notice',
    onlineCheckout: 'Online Checkout (Card / Transfer)',
    onlineCheckoutReady: 'Live online checkout is active. Choose Paystack or Flutterwave to pay securely.',
    onlineCheckoutWait:
      'Paystack & Flutterwave backend endpoints are ready. Add server secret keys to enable live card/transfer checkout; manual Opay/Moniepoint transfer above works immediately.',
    investTitle: '40% Investment Share',
    investDesc:
      'Up to 40% share in Yasheikh Express is open for investors interested in real estate and marketplace growth across Maiduguri and Borno State.',
    investContact:
      'Contact Admin Mustapha Bukar Galtimari directly for share terms, equity allocation, and profit-sharing details.',
    investCta: 'I Want To Invest (WhatsApp)',
    agentCta: 'Apply to Become an Agent',

    tokenWalletTitle: 'My Token Wallet & Rent Reminders',
    tokenWalletSubtitle: 'Track your YasheikhExpress token balance and upcoming rent due dates.',
    rentRemindersTitle: 'Rent Due Reminders',
    noRentReminders: 'No rent reminders assigned to your account yet.',
    tokenBalanceLabel: 'Token Balance',

    aboutTitle: 'About Yasheikh Express & Founder',
    aboutP1:
      'Serving individuals, families, landlords, tenants, and investors across Old & New GRA, Polo, Pompomari, Bulumkutu, and Borno State—property buying/selling, house rentals, land sales, vehicles, and mobile electronics.',
    aboutFounder:
      'Founder / Admin: Mustapha Bukar (Mustapha Bukar Galtimari), BSc (Hons) in Accounting, University of Maiduguri; resident of Galtimari Village, Galtimari Lawanti, Maiduguri, Borno State.',
    mapTitle: 'Maiduguri & Borno State Map',
    connectGps: 'Connect Live GPS',
    stopGps: 'Stop Live GPS',
    copyInvite: 'Copy Invitation Link',
    footerCredit: 'Website created & powered by Mustapha Bukar Galtimari / Yasheikh Express',
    termsFaq: 'Terms, Privacy & FAQ',
    chatAdmin: 'Chat Admin',
    receiptInvoice: 'Receipt / Invoice',
    liveVoice: 'Live Voice',

    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
    authModalTitle: 'Register or Sign In with Google',
    authModalSubtitle: 'Connect your Google account to save listings, book inspections, chat safely, and track tokens.',
    agentModalTitle: 'Apply to Become an Agent',
    agentModalSubtitle: 'Approved agents get a private dashboard to post listings, manage chats, and confirm inspections.',
    agentNameLabel: 'Full Name',
    agentPhoneLabel: 'Phone / WhatsApp Number',
    agentAreaLabel: 'Primary Area / Neighborhood',
    agentNotesLabel: 'Experience & Notes',
    agentPhotoLabel: 'Profile Photo (Optional)',
    agentIdTypeLabel: 'ID Type for Verified Badge (Optional)',
    agentIdDocLabel: 'Upload ID Document (Optional)',
    agentSubmitBtn: 'Submit Agent Application',
    legalModalTitle: 'Terms, Privacy, 1% Fee Policy & FAQ',
    legalTermsTab: 'Terms of Service',
    legalPrivacyTab: 'Privacy Policy',
    legalRefundTab: 'Refund & 1% Fee',
    legalFaqTab: 'FAQ & Safety',
    detailQuickInquiry: 'Quick Inquiry Note (Optional — Logged to Inquiry History)',
    detailSaveInquiry: 'Save Inquiry',
    detailChatWhatsapp: 'Chat on WhatsApp',
    detailChatAdmin: 'Chat Admin Now',
    detailReviewsTitle: 'Buyer Ratings & Reviews',
    detailInspectionTitle: 'Schedule In-Person Property Inspection',

    adminRoomTitle: 'Yasheikh Express — Admin Room',
    tabPost: 'Post Listing',
    tabAnalytics: 'Analytics',
    tabTools: 'Tools & Explorer',
    tabChatBubble: 'Admin Chat Bubble',
    tabUsers: 'Users',
    tabPayments: 'Payments',
    tabAgents: 'Agents',
    tabInspections: 'Inspections',
    tabActivity: 'Activity',
    tabReports: 'Reports & Reviews',
    tabTokens: 'Tokens & Rent',
    adminLockBtn: 'Lock',
    adminSecurityBtn: 'Security',
  },
  ha: {
    account: 'Yi Rajista / Google / Gmail',
    applyAgent: 'Nemi Zama Wakili',
    agentHub: 'Dakin Wakili',
    adminRoom: 'Dakin Admin',
    getStarted: 'Fara Yanzu',
    installApp: 'Sanya App',
    notifications: 'Sanarwa',
    brandSubtitle: 'KASUWAR YANAR GIZO',

    heroEyebrow: 'MAIDUGURI DA JIHAR BORNO',
    heroTitleStart: 'Barka da zuwa',
    heroTitleCats: 'Gidaje, Filaye, Hayar Gida, Motoci, Na’urorin Wuta da Tufafi',
    heroBodyStart: 'Sayi, sayar, yi haya, biya kashi-kashi, ko ka zuba jari tare da',
    heroBodyAreas: 'Old & New GRA, Galtimari, Furi Polo, Pompomari, Bulumkutu',
    heroBodyEnd: ', da duk fadin Jihar Borno.',
    partnerEyebrow: 'Amintattun Abokan Hulda da Wakilai',
    partnerTitle: 'Kasuwar Yanar Gizo ta Yasheikhexpress',
    partnerDescStart:
      'Kasuwar Yasheikhexpress tana hulda da amintattun ’yan kasuwa da wakilansu. Zo ka sayi kaya, ko ka ba mu mu sayar maka ta yanar gizo. Kudin hidimar kamfaninmu shine',
    partnerDescEnd: 'na farashin kayan da aka sayar.',
    exploreListings: 'Duba Kayayyaki',
    invest: 'Ina Son Zuba Jari',
    joinGoogle: 'Shiga da Google',
    becomeAgent: 'Zama Wakili',
    sellWithUs: 'Sayar Tare Da Mu',

    trust1Title: 'Bincika & Tuntuba',
    trust1Desc: 'Nemi filaye, gidaje, motoci, na’urorin wuta da tufafi a duk Jihar Borno.',
    trust2Title: 'Amintattun Wakilai',
    trust2Desc: 'Shugabannin kasuwa da wakilai da aka amince da su ne kadai ke sanya kaya.',
    trust3Title: 'Kudin Hidima 1%',
    trust3Desc: 'Kashi 1% kadai na farashin siyarwa — babu boyayyen caji.',
    trust4Title: 'Biyan Kudi Lafiya',
    trust4Desc: 'Opay, Moniepoint, Paystack/Flutterwave da bin diddigin biyan kashi-kashi.',

    explorerTitle: 'Wurin Bincike da Kayayyaki',
    allCategories: 'Duka',
    searchPlaceholder: 'Nema ta wuri (Old GRA, Polo, Pompomari...) ko suna...',
    allAreas: 'Duk Unguwanni',
    minPrice: 'Mafi Karanci (₦)',
    maxPrice: 'Mafi Yawa (₦)',
    allStatuses: 'Duk Matsayi',
    availableOnly: 'Akwai Kawai',
    soldOnly: 'An Sayar Kawai',
    sortNewest: 'Jera: Sabbi Da Farko',
    sortLowHigh: 'Farashi: Karami zuwa Babba',
    sortHighLow: 'Farashi: Babba zuwa Karami',
    sortNearest: 'Mafi Kusa (GPS)',
    clearFilters: 'Share Tacewa',
    useMyGps: 'Yi Amfani da GPS Dina',
    featuredBadge: 'FICE',
    videoTour: 'Bidiyon Wuri',
    pinFeatured: 'Dauka Sama',
    unpinFeatured: 'Cire Daga Sama',
    cleanLaunchTitle: 'Babu Tallace-tallace Tukuna',
    cleanLaunchDesc:
      'Babu kayan karya ko na gwaji. Tambarin Yasheikh Express ne kadai ke bayyana har sai Admin ko amintaccen Wakili ya sanya kaya na gaske.',
    noMatches: 'Babu kaya da ya dace da abin da kake nema.',
    viewChatBuy: 'Duba / Yi Magana Ka Saya',
    shareQr: 'Raba / QR',
    save: 'Ajiye',
    saved: 'An Ajiye',
    edit: 'Gyara',
    delete: 'Goge',
    bookInspection: 'Yi Alkawarin Dubawa',
    reportListing: 'Kai Kara',

    walletsTitle: 'Wallet da Biyan Haya / Kashi-kashi',
    walletsDesc: 'Tura kudi zuwa asusunmu na hukuma sannan ka dora shaidar rasiti don tabbatarwa da wuri.',
    paymentTypeLabel: 'Nau’in Biyan Kudi',
    payerLabel: 'Sunan Mai Biya da Lambar Waya',
    amountLabel: 'Adadin Kudi (₦) da Wallet',
    receiptFileLabel: 'Dora Shaidar Biya (Zabi)',
    submitPayment: 'Aika Shaidar Biya',
    onlineCheckout: 'Biya ta Yanar Gizo (Kati / Transfer)',
    onlineCheckoutReady: 'Biyan kudi ta yanar gizo yana aiki. Zabi Paystack ko Flutterwave don biya cikin tsaro.',
    onlineCheckoutWait:
      'Tsarin Paystack da Flutterwave a shirye yake. Saka maballan sirri na sabar don kunnawa; tura kudi ta Opay/Moniepoint yana aiki nan take.',
    investTitle: 'Kashi 40% na Zuba Jari',
    investDesc:
      'Har zuwa kashi 40% na hannun jarin Yasheikh Express yana bude ga masu son zuba jari a harkar gidaje da kasuwar yanar gizo a Maiduguri da Borno.',
    investContact:
      'Tuntubi Admin Mustapha Bukar Galtimari kai tsaye don karin bayani kan sharuddan hannun jari da raba riba.',
    investCta: 'Ina Son Zuba Jari (WhatsApp)',
    agentCta: 'Nemi Zama Wakili',

    tokenWalletTitle: 'Wallet din Token dina da Tunatarwar Haya',
    tokenWalletSubtitle: 'Duba adadin YasheikhExpress Token dinka da ranakun biyan haya masu zuwa.',
    rentRemindersTitle: 'Tunatarwar Biyan Haya',
    noRentReminders: 'Babu tunatarwar haya da aka hada da asusunka tukuna.',
    tokenBalanceLabel: 'Ragowar Token',

    aboutTitle: 'Game da Yasheikh Express da Mai Gida',
    aboutP1:
      'Muna yi wa daidaikun mutane, iyalai, masu gidaje, ’yan haya da masu zuba jari hidima a Old & New GRA, Polo, Pompomari, Bulumkutu, da duk Jihar Borno.',
    aboutFounder:
      'Wanda ya kafa / Admin: Mustapha Bukar (Mustapha Bukar Galtimari), BSc (Hons) Accounting, Jami’ar Maiduguri; mazaunin Galtimari Lawanti, Maiduguri, Jihar Borno.',
    mapTitle: 'Taswirar Maiduguri da Jihar Borno',
    connectGps: 'Hada Live GPS',
    stopGps: 'Kashe GPS',
    copyInvite: 'Kwafi Hanyar Gayyata',
    footerCredit: 'Mustapha Bukar Galtimari / Yasheikh Express ne ya kirkira kuma yake gudanarwa',
    termsFaq: 'Dokoki, Sirri da Tambayoyi',
    chatAdmin: 'Yi Magana da Admin',
    receiptInvoice: 'Rasiti / Invoice',
    liveVoice: 'Murya Kai Tsaye',

    close: 'Rufe',
    cancel: 'Soke',
    confirm: 'Tabbatar',
    authModalTitle: 'Yi Rajista ko Shiga da Google',
    authModalSubtitle: 'Hada asusunka na Google don ajiye kaya, yin alkawarin dubawa, tattaunawa cikin tsaro da bin diddigin token.',
    agentModalTitle: 'Nemi Zama Wakili',
    agentModalSubtitle: 'Wakilai da aka amince da su suna samun dakin aiki na sirri don sanya kaya da kula da abokan ciniki.',
    agentNameLabel: 'Cikakken Suna',
    agentPhoneLabel: 'Lambar Waya / WhatsApp',
    agentAreaLabel: 'Yankin Aiki / Unguwa',
    agentNotesLabel: 'Kwarewa da Bayani',
    agentPhotoLabel: 'Hoton Fuska (Zabi)',
    agentIdTypeLabel: 'Nau’in Katin Shaidar (Zabi)',
    agentIdDocLabel: 'Dora Katin Shaida (Zabi)',
    agentSubmitBtn: 'Aika Bukatar Zama Wakili',
    legalModalTitle: 'Dokoki, Sirri, Kudin Hidima 1% da Tambayoyi',
    legalTermsTab: 'Dokokin Amfani',
    legalPrivacyTab: 'Tsarin Sirri',
    legalRefundTab: 'Dawowar Kudi & 1%',
    legalFaqTab: 'Tambayoyi & Tsaro',
    detailQuickInquiry: 'Dan Bayani na Gaggawa (Zabi — Ana Ajiyewa)',
    detailSaveInquiry: 'Ajiye Tambaya',
    detailChatWhatsapp: 'Yi Magana ta WhatsApp',
    detailChatAdmin: 'Yi Magana da Admin Yanzu',
    detailReviewsTitle: 'Kima da Ra’ayoyin Masu Saye',
    detailInspectionTitle: 'Shirya Duban Wuri Kai Tsaye',

    adminRoomTitle: 'Yasheikh Express — Dakin Admin',
    tabPost: 'Sanya Kaya',
    tabAnalytics: 'Nazari & Kididdiga',
    tabTools: 'Kayan Aiki',
    tabChatBubble: 'Sakonnin Admin',
    tabUsers: 'Masu Amfani',
    tabPayments: 'Biyan Kudi',
    tabAgents: 'Wakilai',
    tabInspections: 'Duban Wuri',
    tabActivity: 'Ayyuka',
    tabReports: 'Kararraki & Ra’ayi',
    tabTokens: 'Token & Haya',
    adminLockBtn: 'Kulle',
    adminSecurityBtn: 'Tsaro',
  },
  kr: {
    account: 'Fərtə / Google / Gmail',
    applyAgent: 'Wakil ro Jəlǝm',
    agentHub: 'Wakil Lardə',
    adminRoom: 'Admin Lardə',
    getStarted: 'Badiyé',
    installApp: 'App Sǝkkǝ',
    notifications: 'Alama',
    brandSubtitle: 'KASUWA ONLINE YASHEIKH',

    heroEyebrow: 'MAIDUGURI KǝLA BORNO STATE',
    heroTitleStart: 'Kǝlǝm Barka',
    heroTitleCats: 'Fato-wa, Cidi, Kǝrǝn Fato, Moto-wa, Kǝmbal Electronics & Kǝrǝm',
    heroBodyStart: 'Yiwu, ladǝ, kǝrǝn, biya gǝm-gǝm, ko jari sǝkkǝ',
    heroBodyAreas: 'Old & New GRA, Galtimari, Furi Polo, Pompomari, Bulumkutu',
    heroBodyEnd: ', kǝla Borno State sammasó.',
    partnerEyebrow: 'Abokan Hulda kǝla Wakil-wa Amintattǝ',
    partnerTitle: 'Yasheikhexpress Online Marketplace',
    partnerDescStart:
      'Yasheikhexpress Online Marketplace dǝ abokan kasuwa kǝla wakil-wa amintattǝlan cidajin. Kǝlǝm kariya yiwu, ko andǝlan online ladǝ. Kudin kamfani andǝye',
    partnerDescEnd: 'kǝla farashin kariya ladǝnayen.',
    exploreListings: 'Kariya Kǝlǝm',
    invest: 'Zuba Jari Mǝtǝn',
    joinGoogle: 'Google lan Gǝmǝn',
    becomeAgent: 'Wakil ro Wallǝ',
    sellWithUs: 'Andǝlan Ladǝ',

    trust1Title: 'Fǝrǝm & Manarǝ',
    trust1Desc: 'Cidi, fato-wa, moto-wa, electronics kǝla tufafi Borno State sammasó lan fǝrǝm.',
    trust2Title: 'Wakil-wa Amintattǝ',
    trust2Desc: 'Business owners kǝla wakil-wa kǝlǝm yiwuna bas kariya sǝkkǝyin.',
    trust3Title: 'Kudin Hidima 1%',
    trust3Desc: '1% bas kǝla farashin ladǝ — caji gǝlǝtǝ ba.',
    trust4Title: 'Biya Kǝlǝm',
    trust4Desc: 'Opay, Moniepoint, Paystack/Flutterwave kǝla biya gǝm-gǝm tracking.',

    explorerTitle: 'Explorer kǝla Kariya-wa',
    allCategories: 'Sammasó',
    searchPlaceholder: 'Fǝrǝm kǝlǝm (Old GRA, Polo, Pompomari...) ko su...',
    allAreas: 'Unguwa Sammasó',
    minPrice: 'Min Price (₦)',
    maxPrice: 'Max Price (₦)',
    allStatuses: 'Səfər Sammasó',
    availableOnly: 'Mbeji Bas',
    soldOnly: 'Ladǝna Bas',
    sortNewest: 'Sort: Bǝrǝm Fǝrǝm',
    sortLowHigh: 'Price: Kǝmǝn ro Kura',
    sortHighLow: 'Price: Kura ro Kǝmǝn',
    sortNearest: 'Kǝlǝn (GPS)',
    clearFilters: 'Filter Tǝkkǝ',
    useMyGps: 'GPS Nyiye Amfani',
    featuredBadge: 'FICE',
    videoTour: 'Video Tour',
    pinFeatured: 'Pin Sama',
    unpinFeatured: 'Unpin',
    cleanLaunchTitle: 'No Listings Available Yet',
    cleanLaunchDesc:
      'Kariya kǝrya ba. Logo Yasheikh Express ye bas mbeji har Admin ko wakil amintattǝ kariya gaskiya sǝkkǝyin.',
    noMatches: 'Kariya filter nyiyelan dacejin ba.',
    viewChatBuy: 'Kǝlǝm / Manarǝ Yiwu',
    shareQr: 'Raba / QR',
    save: 'Ajiyé',
    saved: 'Ajiyéna',
    edit: 'Gyara',
    delete: 'Goge',
    bookInspection: 'Book Inspection',
    reportListing: 'Report Kariya',

    walletsTitle: 'Wallet-wa kǝla Kǝrǝn / Installment',
    walletsDesc: 'Kudi account andǝyero sǝkkǝ kǝla receipt attach yirǝ verification fast ro.',
    paymentTypeLabel: 'Nau’in Biya',
    payerLabel: 'Su Mai Biya kǝla Phone',
    amountLabel: 'Adadin Kudi (₦) kǝla Wallet',
    receiptFileLabel: 'Receipt Attach (Optional)',
    submitPayment: 'Biya Shada Yirǝ',
    onlineCheckout: 'Online Biya (Kati / Transfer)',
    onlineCheckoutReady: 'Online checkout live mbeji. Paystack ko Flutterwave zabi biya safe ro.',
    onlineCheckoutWait:
      'Paystack & Flutterwave backend ready mbeji. Server secret keys sǝkkǝ live checkout ro; Opay/Moniepoint transfer kǝma cidajin.',
    investTitle: '40% Jari Sǝkkǝ',
    investDesc:
      'Har 40% share Yasheikh Express ye investors ro bude mbeji real estate kǝla marketplace Maiduguri & Borno ro.',
    investContact:
      'Admin Mustapha Bukar Galtimari lan manarǝ terms, share kǝla profit-sharing bayani ro.',
    investCta: 'Zuba Jari Mǝtǝn (WhatsApp)',
    agentCta: 'Wakil ro Jəlǝm',

    tokenWalletTitle: 'Token Wallet Nyiye & Rent Reminders',
    tokenWalletSubtitle: 'YasheikhExpress token balance nyiye kǝla rent due dates fǝrǝm.',
    rentRemindersTitle: 'Rent Due Reminders',
    noRentReminders: 'Rent reminder account nyiyelan mbeji ba.',
    tokenBalanceLabel: 'Token Balance',

    aboutTitle: 'Yasheikh Express kǝla kǝrǝn',
    aboutP1:
      'Old & New GRA, Polo, Pompomari, Bulumkutu kǝla Borno State sammasó lan property, house rent, land, vehicles kǝla electronics services.',
    aboutFounder:
      'Founder / Admin: Mustapha Bukar (Mustapha Bukar Galtimari), BSc (Hons) Accounting, University of Maiduguri; Galtimari Lawanti, Maiduguri, Borno State.',
    mapTitle: 'Maiduguri kǝla Borno Map',
    connectGps: 'GPS Live Hada',
    stopGps: 'GPS Kashe',
    copyInvite: 'Invite Link Kwafi',
    footerCredit: 'Mustapha Bukar Galtimari / Yasheikh Express lan kǝrǝn kǝla gudanarwa',
    termsFaq: 'Dokoki, Sirri kǝla FAQ',
    chatAdmin: 'Admin lan Manarǝ',
    receiptInvoice: 'Rasiti / Invoice',
    liveVoice: 'Kǝlǝ Live',

    close: 'Rufe',
    cancel: 'Cancel',
    confirm: 'Confirm',
    authModalTitle: 'Fərtə ko Google lan Gǝmǝn',
    authModalSubtitle: 'Google account nyiye hada kariya ajiyé, inspection book, chat kǝla token tracking ro.',
    agentModalTitle: 'Wakil ro Jəlǝm',
    agentModalSubtitle: 'Wakil-wa kǝlǝm yiwuna private dashboard mbeji kariya sǝkkǝ kǝla client chat ro.',
    agentNameLabel: 'Su Cikakke',
    agentPhoneLabel: 'Phone / WhatsApp Number',
    agentAreaLabel: 'Area / Unguwa',
    agentNotesLabel: 'Experience & Notes',
    agentPhotoLabel: 'Profile Photo (Optional)',
    agentIdTypeLabel: 'ID Type Verified Badge ro (Optional)',
    agentIdDocLabel: 'ID Document Upload (Optional)',
    agentSubmitBtn: 'Wakil Application Yirǝ',
    legalModalTitle: 'Dokoki, Sirri, 1% Fee Policy kǝla FAQ',
    legalTermsTab: 'Terms of Service',
    legalPrivacyTab: 'Privacy Policy',
    legalRefundTab: 'Refund & 1% Fee',
    legalFaqTab: 'FAQ & Safety',
    detailQuickInquiry: 'Quick Inquiry Note (Optional)',
    detailSaveInquiry: 'Save Inquiry',
    detailChatWhatsapp: 'WhatsApp lan Manarǝ',
    detailChatAdmin: 'Admin lan Manarǝ Kǝma',
    detailReviewsTitle: 'Buyer Ratings & Reviews',
    detailInspectionTitle: 'Property Inspection Book',

    adminRoomTitle: 'Yasheikh Express — Admin Lardə',
    tabPost: 'Kariya Sǝkkǝ',
    tabAnalytics: 'Analytics Charts',
    tabTools: 'Tools & Explorer',
    tabChatBubble: 'Admin Chat Bubble',
    tabUsers: 'Users',
    tabPayments: 'Biya Kudi',
    tabAgents: 'Wakil-wa',
    tabInspections: 'Inspections',
    tabActivity: 'Activity',
    tabReports: 'Reports & Reviews',
    tabTokens: 'Tokens & Rent',
    adminLockBtn: 'Kulle',
    adminSecurityBtn: 'Tsaro',
  },
};
