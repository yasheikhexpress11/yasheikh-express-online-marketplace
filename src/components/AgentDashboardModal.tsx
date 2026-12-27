import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Calculator,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileSignature,
  FileText,
  Handshake,
  Lock,
  MapPin,
  MessageSquare,
  Pencil,
  PlusCircle,
  Printer,
  RefreshCw,
  Scale,
  Send,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  AgentActivityRecord,
  AgentApplication,
  AgentChatMessage,
  AgreementRecord,
  CommissionPayout,
  InquiryRecord,
  InspectionBooking,
  Listing,
  ListingDocument,
  PriceOffer,
} from '../types/marketplace.ts';

type AgentTab =
  | 'overview'
  | 'post'
  | 'listings'
  | 'chat'
  | 'inquiries'
  | 'inspections'
  | 'offers'
  | 'titleVault'
  | 'agreements'
  | 'commissions'
  | 'activity'
  | 'tools';

const AGENT_TAB_ORDER: Array<{ key: AgentTab; label: string }> = [
  { key: 'overview', label: 'Profile' },
  { key: 'post', label: 'Post Listing' },
  { key: 'listings', label: 'My Listings' },
  { key: 'chat', label: 'Client Chat' },
  { key: 'inquiries', label: 'Inquiries' },
  { key: 'inspections', label: 'Inspections' },
  { key: 'offers', label: 'Offers' },
  { key: 'titleVault', label: 'Title Vault' },
  { key: 'agreements', label: 'Agreements' },
  { key: 'commissions', label: 'Commissions' },
  { key: 'activity', label: 'Activity' },
  { key: 'tools', label: 'Agent Tools' },
];

const AGENT_CATEGORIES = [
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

export function AgentDashboardModal({
  open,
  onClose,
  listings,
  inquiries,
  inspections = [],
  agents,
  agentChats,
  agentActivities,
  areaPresets,
  currentUserUid,
  isAdminUnlocked,
  initialAgentUid,
  onSelectViewingAgent,
  onBackToAdminRoom,
  onDeleteAgentPermanently,
  onUpdateInquiryStatus,
  onUpdateInspectionStatus,
  onOpenListing,
  onCreateAgentListing,
  onToggleSold,
  onEditListing,
  onDeleteListing,
  onUpdateAgentPhoto,
  onUploadAgentKyc,
  onSendAgentChat,
  onDeleteAgentChat,
  onOpenApplyModal,
  onOpenCalc,
  onOpenReceipt,
  onOpenCompare,
  onOpenMaps,
  offers = [],
  listingDocs = [],
  agreements = [],
  commissionPayouts = [],
  onRespondOffer,
  onOpenTitleVault,
  onOpenAgreement,
  onRenewListing,
}: {
  open: boolean;
  onClose: () => void;
  listings: Listing[];
  inquiries: InquiryRecord[];
  inspections?: InspectionBooking[];
  agents: AgentApplication[];
  agentChats: AgentChatMessage[];
  agentActivities: AgentActivityRecord[];
  areaPresets: Array<{ id: string; label: string; lat: number; lng: number }>;
  currentUserUid?: string;
  isAdminUnlocked: boolean;
  initialAgentUid?: string | null;
  onSelectViewingAgent?: (agentUid: string) => void;
  onBackToAdminRoom?: () => void;
  onDeleteAgentPermanently?: (agentId: string) => void;
  onUpdateInquiryStatus: (id: string, status: 'Open' | 'Responded' | 'Closed') => void;
  onUpdateInspectionStatus?: (
    id: string,
    status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled'
  ) => void;
  onOpenListing: (listing: Listing) => void;
  onCreateAgentListing: (payload: {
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
  }) => Promise<boolean>;
  onToggleSold: (item: Listing, actorAgent?: { uid: string; name: string }) => void;
  onEditListing?: (item: Listing) => void;
  onDeleteListing: (item: Listing, actorAgent?: { uid: string; name: string }) => void;
  onUpdateAgentPhoto?: (agent: AgentApplication, file: File) => Promise<void>;
  onUploadAgentKyc?: (
    agent: AgentApplication,
    idType: string,
    file: File
  ) => Promise<void>;
  onSendAgentChat: (payload: {
    agentUid: string;
    agentName: string;
    clientUid: string;
    listingId: string;
    listingTitle: string;
    senderRole: 'Agent' | 'Admin';
    senderName: string;
    text: string;
  }) => Promise<void>;
  onDeleteAgentChat?: (msg: AgentChatMessage) => void;
  onOpenApplyModal: () => void;
  onOpenCalc: () => void;
  onOpenReceipt: () => void;
  onOpenCompare: () => void;
  onOpenMaps: () => void;
  offers?: PriceOffer[];
  listingDocs?: ListingDocument[];
  agreements?: AgreementRecord[];
  commissionPayouts?: CommissionPayout[];
  onRespondOffer?: (
    offer: PriceOffer,
    status: 'Countered' | 'Accepted' | 'Rejected',
    counterAmountNgn?: number,
    responseNote?: string
  ) => Promise<void>;
  onOpenTitleVault?: (listing: Listing) => void;
  onOpenAgreement?: (listing?: Listing) => void;
  onRenewListing?: (item: Listing) => void;
}) {
  const [tab, setTab] = useState<AgentTab>('overview');
  const [posting, setPosting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [kycIdType, setKycIdType] = useState('NIN Slip');
  const [counterDrafts, setCounterDrafts] = useState<Record<string, string>>({});
  const [responseNotes, setResponseNotes] = useState<Record<string, string>>({});

  // Always show the agent's Profile page when opening or switching agents
  useEffect(() => {
    if (open) {
      setTab('overview');
      setConfirmDelete(false);
    }
  }, [open, initialAgentUid]);

  // Post listing form state
  const [cat, setCat] = useState('Land');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('');
  const [mapAreaId, setMapAreaId] = useState('');
  const [brand, setBrand] = useState('');
  const [sizes, setSizes] = useState('');
  const [colors, setColors] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<FileList | null>(null);

  // Client chat state
  const [selectedThreadKey, setSelectedThreadKey] = useState<string>('');
  const [replyText, setReplyText] = useState('');

  // Admin Supervision filter
  const [supervisionFilter, setSupervisionFilter] = useState<'All' | 'Accepted' | 'Pending' | 'Rejected'>('All');

  const allAgents = useMemo(() => {
    const rank = (status: AgentApplication['status']) =>
      status === 'Accepted' ? 0 : status === 'Pending' ? 1 : 2;
    return [...agents].sort((a, b) => rank(a.status) - rank(b.status));
  }, [agents]);

  const visibleSupervisionAgents = useMemo(() => {
    if (supervisionFilter === 'All') return allAgents;
    return allAgents.filter((a) => a.status === supervisionFilter);
  }, [allAgents, supervisionFilter]);

  const currentAgentProfile = useMemo(() => {
    if (isAdminUnlocked) {
      if (initialAgentUid) {
        return (
          allAgents.find((a) => (a.uid || a.id) === initialAgentUid) ||
          allAgents[0] ||
          null
        );
      }
      return allAgents[0] || null;
    }
    if (currentUserUid) {
      return allAgents.find((a) => a.uid === currentUserUid) || null;
    }
    return null;
  }, [isAdminUnlocked, initialAgentUid, currentUserUid, allAgents]);

  const activeAgentUid = currentAgentProfile
    ? currentAgentProfile.uid || currentAgentProfile.id
    : isAdminUnlocked
    ? currentUserUid || 'admin_supervision'
    : '';
  const activeAgentName =
    currentAgentProfile?.name || (isAdminUnlocked ? 'Admin Supervisor' : '');
  const isAcceptedSelfAgent = Boolean(
    !isAdminUnlocked &&
      currentUserUid &&
      currentAgentProfile &&
      currentAgentProfile.uid === currentUserUid &&
      currentAgentProfile.status === 'Accepted'
  );

  const myListings = useMemo(() => {
    if (!activeAgentUid) return [];
    if (isAdminUnlocked && !currentAgentProfile) {
      return listings.filter((l) => Boolean(l.assignedAgentUid));
    }
    return listings.filter(
      (l) => l.assignedAgentUid === activeAgentUid || l.createdByUid === activeAgentUid
    );
  }, [listings, activeAgentUid, isAdminUnlocked, currentAgentProfile]);

  const myInquiries = useMemo(() => {
    if (!activeAgentUid) return [];
    if (isAdminUnlocked && !currentAgentProfile) return inquiries;
    return inquiries.filter((i) => i.assignedAgentUid === activeAgentUid);
  }, [inquiries, activeAgentUid, isAdminUnlocked, currentAgentProfile]);

  const myActivities = useMemo(() => {
    if (!activeAgentUid) return [];
    if (isAdminUnlocked && !currentAgentProfile) return agentActivities;
    return agentActivities.filter((a) => a.agentUid === activeAgentUid);
  }, [agentActivities, activeAgentUid, isAdminUnlocked, currentAgentProfile]);

  const myInspections = useMemo(() => {
    if (!activeAgentUid) return [];
    if (isAdminUnlocked && !currentAgentProfile) return inspections;
    return inspections.filter((b) => b.agentUid === activeAgentUid);
  }, [inspections, activeAgentUid, isAdminUnlocked, currentAgentProfile]);

  const myOffers = useMemo(() => {
    if (!activeAgentUid) return [];
    const listingIds = new Set(myListings.map((l) => l.id));
    if (isAdminUnlocked && !currentAgentProfile) return offers;
    return offers.filter((o) => o.agentUid === activeAgentUid || listingIds.has(o.listingId));
  }, [offers, myListings, activeAgentUid, isAdminUnlocked, currentAgentProfile]);

  const myTitleDocs = useMemo(() => {
    if (!activeAgentUid) return [];
    const listingIds = new Set(myListings.map((l) => l.id));
    if (isAdminUnlocked && !currentAgentProfile) return listingDocs;
    return listingDocs.filter(
      (d) => d.uploadedByUid === activeAgentUid || listingIds.has(d.listingId)
    );
  }, [listingDocs, myListings, activeAgentUid, isAdminUnlocked, currentAgentProfile]);

  const myAgreements = useMemo(() => {
    if (!activeAgentUid) return [];
    const listingIds = new Set(myListings.map((l) => l.id));
    if (isAdminUnlocked && !currentAgentProfile) return agreements;
    return agreements.filter(
      (a) => a.createdByUid === activeAgentUid || (a.listingId && listingIds.has(a.listingId))
    );
  }, [agreements, myListings, activeAgentUid, isAdminUnlocked, currentAgentProfile]);

  const myPayouts = useMemo(() => {
    if (!activeAgentUid) return [];
    if (isAdminUnlocked && !currentAgentProfile) return commissionPayouts;
    return commissionPayouts.filter((p) => p.agentUid === activeAgentUid);
  }, [commissionPayouts, activeAgentUid, isAdminUnlocked, currentAgentProfile]);

  const commissionSummary = useMemo(() => {
    const parseNgn = (priceStr: string) => {
      const cleaned = String(priceStr || '').replace(/[^\d.]/g, '');
      const val = Number(cleaned);
      return Number.isFinite(val) ? val : 0;
    };
    const soldListings = myListings.filter((l) => l.sold);
    const totalVolume = soldListings.reduce((sum, l) => sum + parseNgn(l.price), 0);
    const earned = Math.round(totalVolume * 0.01);
    const paidOut = myPayouts
      .filter((p) => p.status === 'Paid')
      .reduce((sum, p) => sum + (Number(p.amountNgn) || 0), 0);
    return {
      soldCount: soldListings.length,
      totalVolume,
      earned,
      paidOut,
      balanceOwed: Math.max(0, earned - paidOut),
    };
  }, [myListings, myPayouts]);

  const chatThreads = useMemo(() => {
    const relevant =
      isAdminUnlocked && !currentAgentProfile
        ? agentChats
        : agentChats.filter((m) => m.agentUid === activeAgentUid);
    const map = new Map<
      string,
      {
        key: string;
        agentUid: string;
        clientUid: string;
        listingId: string;
        listingTitle: string;
        messages: AgentChatMessage[];
      }
    >();
    for (const msg of relevant) {
      const key = `${msg.agentUid}__${msg.clientUid}__${msg.listingId}`;
      const existing = map.get(key);
      if (existing) {
        existing.messages.push(msg);
      } else {
        map.set(key, {
          key,
          agentUid: msg.agentUid,
          clientUid: msg.clientUid,
          listingId: msg.listingId,
          listingTitle: msg.listingTitle || 'Marketplace Inquiry',
          messages: [msg],
        });
      }
    }
    return Array.from(map.values());
  }, [agentChats, activeAgentUid, isAdminUnlocked, currentAgentProfile]);

  const activeThread = useMemo(() => {
    if (chatThreads.length === 0) return null;
    return chatThreads.find((t) => t.key === selectedThreadKey) || chatThreads[0];
  }, [chatThreads, selectedThreadKey]);

  if (!open) return null;

  const canAccess = isAdminUnlocked || isAcceptedSelfAgent;
  const soldCount = myListings.filter((l) => l.sold).length;
  const openInqCount = myInquiries.filter((i) => i.status === 'Open').length;

  async function handlePostSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeAgentUid || !title.trim() || !price.trim()) return;
    setPosting(true);
    try {
      const ok = await onCreateAgentListing({
        agentUid: activeAgentUid,
        agentName: activeAgentName,
        category: cat,
        title: title.trim(),
        price: price.trim(),
        location: location.trim(),
        mapAreaId,
        brand: brand.trim(),
        sizes: sizes.trim(),
        colors: colors.trim(),
        description: description.trim(),
        photos,
      });
      if (ok) {
        setTitle('');
        setPrice('');
        setLocation('');
        setMapAreaId('');
        setBrand('');
        setSizes('');
        setColors('');
        setDescription('');
        setPhotos(null);
        setTab('listings');
      }
    } finally {
      setPosting(false);
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    const text = replyText.trim();
    setReplyText('');
    await onSendAgentChat({
      agentUid: activeThread.agentUid,
      agentName: activeAgentName,
      clientUid: activeThread.clientUid,
      listingId: activeThread.listingId,
      listingTitle: activeThread.listingTitle,
      senderRole: isAdminUnlocked && currentUserUid !== activeAgentUid ? 'Admin' : 'Agent',
      senderName: isAdminUnlocked && currentUserUid !== activeAgentUid ? 'Admin Supervisor' : activeAgentName,
      text,
    });
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="agentDashTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-panel flex flex-col overflow-hidden"
        style={{ maxWidth: 960, width: '100%', maxHeight: '92vh', padding: 0 }}
      >
        <div
          className="flex shrink-0 items-start justify-between gap-3 px-5 py-4 text-white"
          style={{
            background: 'linear-gradient(135deg, #06234F 0%, #0A3678 65%, #124899 100%)',
            borderBottom: '2.5px solid var(--orange)',
          }}
        >
          <div className="min-w-0">
            <h3
              id="agentDashTitle"
              className="m-0 flex items-center gap-2 text-base font-extrabold leading-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Briefcase size={17} aria-hidden="true" className="shrink-0 text-[#FDBA74]" />
              <span className="truncate">
                {currentAgentProfile
                  ? `${currentAgentProfile.name} — Agent Dashboard`
                  : 'Agent Dashboard & Supervision'}
              </span>
            </h3>
            <p className="m-0 mt-0.5 text-xs text-slate-200">
              Private listings, client messages, offers, and commissions
            </p>
          </div>
          <button
            type="button"
            aria-label="Close agent dashboard"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">

        {!canAccess ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="status-banner" style={{ display: 'flex', gap: '0.55rem', alignItems: 'flex-start' }}>
              <Lock size={16} aria-hidden="true" style={{ color: 'var(--orange)', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Private Agent Dashboard:</strong> Every agent dashboard and all of its records (listings, chats, inquiries, and activity log) are strictly private to that approved agent and Admin. Visitors and other agents cannot view another agent&apos;s dashboard.
              </div>
            </div>
            {currentAgentProfile?.status === 'Pending' ? (
              <div className="status-banner">
                <strong>Application Pending Review:</strong> Thank you,{' '}
                <strong>{currentAgentProfile.name}</strong> ({currentAgentProfile.area}). Once
                Admin accepts your registration inside the Admin Room, your private Agent Dashboard
                will unlock automatically so you can post listings and chat with clients.
              </div>
            ) : currentAgentProfile?.status === 'Rejected' ? (
              <div className="status-banner status-banner-danger">
                Your agent application was not approved. Please contact Admin on{' '}
                <strong>08107041096</strong> for details.
              </div>
            ) : (
              <div style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                Sign in with your approved Agent Google account to access your private workspace, or apply below to become an agent.
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-orange btn-sm"
                onClick={() => {
                  onClose();
                  onOpenApplyModal();
                }}
              >
                Apply as Agent
              </button>
            </div>
          </div>
        ) : (
          <div>
            {/* ADMIN SUPERVISION SWITCHER — PRESS ANY REGISTERED AGENT */}
            {isAdminUnlocked && allAgents.length > 0 && (
              <div
                className="chat-msg"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                  marginBottom: '0.85rem',
                  borderLeft: '3px solid var(--orange)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ fontSize: '0.8rem' }}>
                    <strong>Admin Supervision Mode:</strong> Press any registered agent below to open their private dashboard, profile, and activity log.
                  </div>
                  <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                    {(['All', 'Accepted', 'Pending', 'Rejected'] as const).map((statusKey) => {
                      const count =
                        statusKey === 'All'
                          ? allAgents.length
                          : allAgents.filter((a) => a.status === statusKey).length;
                      return (
                        <button
                          key={statusKey}
                          type="button"
                          className={`tab-btn ${supervisionFilter === statusKey ? 'active' : ''}`}
                          style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
                          onClick={() => setSupervisionFilter(statusKey)}
                        >
                          {statusKey} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>
                {visibleSupervisionAgents.length === 0 ? (
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    No {supervisionFilter.toLowerCase()} agents registered.
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))',
                      gap: '0.45rem',
                      maxHeight: 190,
                      overflowY: 'auto',
                    }}
                  >
                    {visibleSupervisionAgents.map((a) => {
                      const uid = a.uid || a.id;
                      const isActive = uid === activeAgentUid;
                      const aListings = listings.filter(
                        (l) => l.assignedAgentUid === uid || l.createdByUid === uid
                      ).length;
                      const aActivities = agentActivities.filter((act) => act.agentUid === uid).length;
                      return (
                        <button
                          key={a.id}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => {
                            setSelectedThreadKey('');
                            onSelectViewingAgent?.(uid);
                          }}
                          style={{
                            textAlign: 'left',
                            padding: '0.5rem 0.65rem',
                            borderRadius: 8,
                            border: isActive
                              ? '2px solid var(--orange)'
                              : '1px solid var(--border)',
                            background: isActive ? 'var(--banner-bg)' : 'var(--card)',
                            color: 'var(--ink)',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.2rem',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '0.35rem',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                minWidth: 0,
                              }}
                            >
                              {a.photoUrl ? (
                                <img
                                  src={a.photoUrl}
                                  alt={a.name}
                                  style={{
                                    width: 22,
                                    height: 22,
                                    borderRadius: '50%',
                                    objectFit: 'cover',
                                    flexShrink: 0,
                                    border: '1px solid var(--orange)',
                                  }}
                                />
                              ) : (
                                <span
                                  aria-hidden="true"
                                  style={{
                                    width: 22,
                                    height: 22,
                                    borderRadius: '50%',
                                    background: 'var(--navy)',
                                    color: '#FFFFFF',
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  {(a.name || 'A').charAt(0).toUpperCase()}
                                </span>
                              )}
                              <span
                                style={{
                                  fontSize: '0.8rem',
                                  fontWeight: 800,
                                  color: 'var(--heading)',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {a.name}
                              </span>
                              {a.verifiedBadge && (
                                <BadgeCheck
                                  size={14}
                                  style={{ color: '#0284C7', flexShrink: 0 }}
                                  aria-label="Verified Agent"
                                />
                              )}
                            </div>
                            <span
                              className={`badge ${
                                a.status === 'Accepted'
                                  ? 'badge-ok'
                                  : a.status === 'Rejected'
                                  ? 'badge-sold'
                                  : 'badge-warn'
                              }`}
                              style={{ margin: 0, flexShrink: 0 }}
                            >
                              {a.status}
                            </span>
                          </div>
                          <div
                            style={{
                              fontSize: '0.72rem',
                              color: 'var(--muted)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {a.area} &middot; {aListings} listings &middot; {aActivities} events
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {!isAdminUnlocked && isAcceptedSelfAgent && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] px-3 py-2 text-xs text-[var(--muted)]">
                <Lock size={13} aria-hidden="true" className="text-[var(--orange)] shrink-0" />
                <span>
                  <strong className="text-[var(--heading)]">Private Workspace:</strong> Only you ({currentAgentProfile?.name}) and Admin can view your dashboard, client chats, inquiries, and activity history.
                </span>
              </div>
            )}

            {/* KPI STRIP */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                gap: '0.6rem',
                marginBottom: '0.85rem',
              }}
            >
              {(
                [
                  { label: 'My & Assigned', val: myListings.length, target: 'listings' as AgentTab },
                  { label: 'Available', val: myListings.length - soldCount, target: 'listings' as AgentTab },
                  { label: 'Client Threads', val: chatThreads.length, target: 'chat' as AgentTab },
                  { label: 'Open Inquiries', val: openInqCount, target: 'inquiries' as AgentTab },
                ] as const
              ).map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => setTab(stat.target)}
                  className="flex flex-col items-start rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] px-3 py-2 text-left transition-colors hover:border-[var(--orange)] cursor-pointer"
                >
                  <div style={{ fontSize: '0.7rem', color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                    {stat.label}
                  </div>
                  <div
                    className="tabular-nums"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '1.18rem',
                      fontWeight: 800,
                      color: 'var(--heading)',
                    }}
                  >
                    {stat.val}
                  </div>
                </button>
              ))}
            </div>

            {/* ORGANIZED 2-TIER AGENT TAB NAVIGATOR (UNLOCKS ALL 12 SECTIONS) */}
            {(() => {
              const pendingOffers = myOffers.filter((o) => o.status === 'Pending').length;
              const pendingDocs = myTitleDocs.filter((d) => d.status === 'Pending').length;
              const pendingInsp = myInspections.filter((i) => i.status === 'Pending').length;

              const groups = [
                {
                  id: 'core',
                  label: 'Workspace',
                  alert: 0,
                  tabs: [
                    ['overview', 'Profile'],
                    ['post', 'Post Listing'],
                    ['listings', `My Listings (${myListings.length})`],
                    ['tools', 'Agent Tools'],
                  ] as const,
                },
                {
                  id: 'clients',
                  label: 'Clients & Deals',
                  alert: openInqCount + pendingOffers + pendingInsp,
                  tabs: [
                    ['chat', `Client Chat (${chatThreads.length})`],
                    ['inquiries', `Inquiries (${myInquiries.length})`],
                    ['offers', pendingOffers > 0 ? `Offers (${pendingOffers} new)` : `Offers (${myOffers.length})`],
                    ['inspections', pendingInsp > 0 ? `Inspections (${pendingInsp} new)` : `Inspections (${myInspections.length})`],
                  ] as const,
                },
                {
                  id: 'records',
                  label: 'Earnings & Docs',
                  alert: pendingDocs,
                  tabs: [
                    ['commissions', `Commissions (${myPayouts.length})`],
                    ['titleVault', pendingDocs > 0 ? `Title Vault (${pendingDocs} pending)` : `Title Vault (${myTitleDocs.length})`],
                    ['agreements', `Agreements (${myAgreements.length})`],
                    ['activity', `Activity (${myActivities.length})`],
                  ] as const,
                },
              ];

              const currentGroup =
                groups.find((g) => g.tabs.some(([k]) => k === tab)) || groups[0];

              return (
                <div className="mb-3 space-y-2 border-b border-[var(--border-soft)] pb-2.5">
                  <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-1">
                    {groups.map((grp) => {
                      const active = grp.id === currentGroup.id;
                      return (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => {
                            if (!active) setTab(grp.tabs[0][0]);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#0A3678] text-white shadow-sm dark:bg-[#F37A16]'
                              : 'bg-transparent text-[var(--muted)] hover:text-[var(--heading)]'
                          }`}
                        >
                          <span>{grp.label}</span>
                          {grp.alert > 0 && (
                            <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--orange)] px-1 text-[10px] font-extrabold text-white tabular-nums">
                              {grp.alert}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Agent Dashboard Sections">
                    {currentGroup.tabs.map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={tab === key}
                        className={`tab-btn whitespace-nowrap ${tab === key ? 'active' : ''}`}
                        onClick={() => setTab(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* TAB: OVERVIEW */}
            {tab === 'overview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {currentAgentProfile ? (
                  <div
                    className="chat-msg"
                    style={{
                      display: 'flex',
                      gap: '0.85rem',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      borderLeft: '4px solid var(--orange)',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
                      {currentAgentProfile.photoUrl ? (
                        <img
                          src={currentAgentProfile.photoUrl}
                          alt={currentAgentProfile.name}
                          style={{
                            width: 64,
                            height: 64,
                            borderRadius: 14,
                            objectFit: 'cover',
                            objectPosition: 'top',
                            border: '2px solid var(--orange)',
                          }}
                        />
                      ) : (
                        <div
                          aria-hidden="true"
                          style={{
                            width: 64,
                            height: 64,
                            borderRadius: 14,
                            background: 'var(--navy)',
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 900,
                            fontSize: '1.25rem',
                          }}
                        >
                          {currentAgentProfile.name
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((p) => p[0]?.toUpperCase() || '')
                            .join('') || 'AG'}
                        </div>
                      )}
                      {onUpdateAgentPhoto && (isAdminUnlocked || isAcceptedSelfAgent) && (
                        <label
                          className="btn btn-outline btn-sm"
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.68rem', cursor: 'pointer' }}
                        >
                          <Camera size={11} aria-hidden="true" />
                          {currentAgentProfile.photoUrl ? 'Change Photo' : 'Upload Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                void onUpdateAgentPhoto(currentAgentProfile, file);
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div className="chat-meta">
                        Agent Profile &middot;{' '}
                        <span
                          className={`badge ${
                            currentAgentProfile.status === 'Accepted'
                              ? 'badge-ok'
                              : currentAgentProfile.status === 'Rejected'
                              ? 'badge-sold'
                              : 'badge-warn'
                          }`}
                        >
                          {currentAgentProfile.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--heading)', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <span>{currentAgentProfile.name}</span>
                        {currentAgentProfile.verifiedBadge && (
                          <span
                            className="badge badge-ok"
                            style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}
                          >
                            <BadgeCheck size={12} aria-hidden="true" />
                            Verified Agent
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.78rem', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <ShieldCheck size={13} aria-hidden="true" style={{ color: currentAgentProfile.kycStatus === 'Verified' ? 'var(--success)' : 'var(--orange)' }} />
                        <span>KYC Status:</span>
                        <span
                          className={`badge ${
                            currentAgentProfile.kycStatus === 'Verified'
                              ? 'badge-ok'
                              : currentAgentProfile.kycStatus === 'Pending'
                              ? 'badge-warn'
                              : currentAgentProfile.kycStatus === 'Rejected'
                              ? 'badge-sold'
                              : 'badge-cat'
                          }`}
                          style={{ margin: 0 }}
                        >
                          {currentAgentProfile.kycStatus || 'Not Submitted'}
                        </span>
                        {currentAgentProfile.kycIdType && (
                          <span style={{ color: 'var(--muted)' }}>
                            ({currentAgentProfile.kycIdType})
                          </span>
                        )}
                      </div>
                      {onUploadAgentKyc && (isAdminUnlocked || isAcceptedSelfAgent) && (
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.35rem' }}>
                          <select
                            aria-label="KYC ID Type"
                            value={kycIdType}
                            onChange={(e) => setKycIdType(e.target.value)}
                            style={{ padding: '0.2rem 0.4rem', fontSize: '0.72rem', borderRadius: 5, border: '1px solid var(--border)' }}
                          >
                            <option value="NIN Slip">NIN Slip</option>
                            <option value="Voter's Card">Voter&apos;s Card</option>
                            <option value="Driver's License">Driver&apos;s License</option>
                            <option value="International Passport">International Passport</option>
                          </select>
                          <label
                            className="btn btn-outline btn-sm"
                            style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem', cursor: 'pointer' }}
                          >
                            Upload ID for Verification
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  void onUploadAgentKyc(currentAgentProfile, kycIdType, file);
                                }
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      )}
                      <div style={{ fontSize: '0.86rem', marginTop: '0.15rem' }}>
                        Operating Area: <strong>{currentAgentProfile.area}</strong> &middot; Phone:{' '}
                        <a
                          href={`tel:${currentAgentProfile.phone}`}
                          style={{ color: 'var(--navy)', fontWeight: 700, textDecoration: 'underline' }}
                        >
                          {currentAgentProfile.phone}
                        </a>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                        Registered: {currentAgentProfile.time || 'Recorded'} &middot;{' '}
                        {currentAgentProfile.uid ? (
                          <span style={{ color: 'var(--success)', fontWeight: 700 }}>
                            Google Account Linked
                          </span>
                        ) : (
                          <span style={{ color: '#92400E', fontWeight: 700 }}>
                            Not linked to Google yet
                          </span>
                        )}
                      </div>
                      {currentAgentProfile.notes && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
                          Notes: {currentAgentProfile.notes}
                        </div>
                      )}
                      {(currentAgentProfile.phone || (isAdminUnlocked && onDeleteAgentPermanently)) && (
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                          {currentAgentProfile.phone && (
                            <>
                              <a
                                className="btn btn-outline btn-sm"
                                href={`tel:${currentAgentProfile.phone}`}
                              >
                                Call Agent
                              </a>
                              <a
                                className="btn btn-success btn-sm"
                                href={`https://wa.me/${currentAgentProfile.phone.replace(/\D/g, '').replace(/^0/, '234')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                WhatsApp Agent
                              </a>
                            </>
                          )}
                          {isAdminUnlocked && onDeleteAgentPermanently && (
                            confirmDelete ? (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => {
                                    setConfirmDelete(false);
                                    onDeleteAgentPermanently(currentAgentProfile.id);
                                  }}
                                >
                                  <Trash2 size={13} aria-hidden="true" />
                                  Confirm Delete Forever
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setConfirmDelete(false)}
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
                                onClick={() => setConfirmDelete(true)}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                                Delete Agent
                              </button>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="status-banner">
                    No accepted agents registered yet. Accept an application in{' '}
                    <strong>Admin Room &rarr; Agent Applications</strong> to create their dedicated
                    agent dashboard.
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-orange btn-sm" onClick={() => setTab('post')}>
                    <PlusCircle size={13} aria-hidden="true" />
                    Post New Listing
                  </button>
                  <button type="button" className="btn btn-navy btn-sm" onClick={() => setTab('chat')}>
                    <MessageSquare size={13} aria-hidden="true" />
                    Open Client Chat
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setTab('inquiries')}
                  >
                    <ClipboardList size={13} aria-hidden="true" />
                    Manage Inquiries
                  </button>
                </div>

                <div>
                  <h4
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      color: 'var(--heading)',
                      fontSize: '0.92rem',
                      marginBottom: '0.45rem',
                    }}
                  >
                    <Activity size={14} aria-hidden="true" />
                    Recent Agent Activity ({myActivities.length})
                  </h4>
                  {myActivities.length === 0 ? (
                    <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                      No activity logged yet. Posting listings, updating statuses, and replying to
                      clients are tracked here and visible to Admin Room.
                    </p>
                  ) : (
                    myActivities.slice(0, 12).map((act) => (
                      <div key={act.id} className="chat-msg">
                        <div className="chat-meta">
                          <span className="badge badge-cat">{act.action}</span> &middot; {act.time}
                        </div>
                        <div style={{ fontSize: '0.84rem' }}>{act.summary}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB: POST LISTING */}
            {tab === 'post' && (
              <form onSubmit={(e) => void handlePostSubmit(e)}>
                <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: '0.7rem' }}>
                  Publish directly to the Yasheikh Express website Explorer. Admin Room tracks all
                  posted listings under <strong>{activeAgentName}</strong>.
                </p>
                <div className="grid-2">
                  <div className="form-group">
                    <label htmlFor="agtCat">Category</label>
                    <select id="agtCat" value={cat} onChange={(e) => setCat(e.target.value)}>
                      {AGENT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="agtPrice">Price (₦)</label>
                    <input
                      id="agtPrice"
                      type="text"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="e.g. ₦3,500,000"
                    />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label htmlFor="agtTitle">Title</label>
                    <input
                      id="agtTitle"
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. 3-Bedroom Flat at Pompomari"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="agtLoc">Location</label>
                    <input
                      id="agtLoc"
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Pompomari, Maiduguri"
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="agtMapArea">Map Pin Area (Optional)</label>
                  <select
                    id="agtMapArea"
                    value={mapAreaId}
                    onChange={(e) => setMapAreaId(e.target.value)}
                  >
                    <option value="">No map pin selected</option>
                    {areaPresets.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.label}
                      </option>
                    ))}
                  </select>
                </div>
                {cat === 'Clothes / Fashion' && (
                  <div className="grid-3">
                    <div className="form-group">
                      <label htmlFor="agtBrand">Brand</label>
                      <input
                        id="agtBrand"
                        type="text"
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        placeholder="e.g. Zara, Couture"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="agtSizes">Sizes (comma-separated)</label>
                      <input
                        id="agtSizes"
                        type="text"
                        value={sizes}
                        onChange={(e) => setSizes(e.target.value)}
                        placeholder="S, M, L, XL"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="agtColors">Colors (comma-separated)</label>
                      <input
                        id="agtColors"
                        type="text"
                        value={colors}
                        onChange={(e) => setColors(e.target.value)}
                        placeholder="Navy, Gold, Black"
                      />
                    </div>
                  </div>
                )}
                <div className="form-group">
                  <label htmlFor="agtPhotos">Photos (Up to 24 images)</label>
                  <input
                    id="agtPhotos"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => setPhotos(e.target.files)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="agtDesc">Description</label>
                  <textarea
                    id="agtDesc"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe condition, documents, features, and inspection terms..."
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-orange"
                  disabled={posting}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {posting ? 'Publishing Listing...' : 'Publish Listing to Website Explorer'}
                </button>
              </form>
            )}

            {/* TAB: MY LISTINGS */}
            {tab === 'listings' && (
              <div>
                {myListings.length === 0 ? (
                  <p style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                    No listings yet. Use <strong>Post Listing</strong> to publish your first item or
                    wait for Admin assignment.
                  </p>
                ) : (
                  myListings.map((item) => {
                    const canModify =
                      isAdminUnlocked || item.createdByUid === activeAgentUid;
                    return (
                      <div
                        key={item.id}
                        className="chat-msg"
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.65rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div>
                          <div className="chat-meta">
                            {item.category} &middot; {item.location} &middot;{' '}
                            {item.postedByRole === 'Agent' ? 'Posted by Agent' : 'Assigned by Admin'}{' '}
                            {item.sold ? (
                              <span className="badge badge-sold">SOLD</span>
                            ) : (
                              <span className="badge badge-ok">Available</span>
                            )}
                          </div>
                          <strong style={{ color: 'var(--heading)' }}>{item.title}</strong> (
                          {item.price})
                        </div>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-orange btn-sm"
                            onClick={() => onOpenListing(item)}
                          >
                            View
                          </button>
                          {canModify && (
                            <>
                              {onEditListing && (
                                <button
                                  type="button"
                                  className="btn btn-navy btn-sm"
                                  onClick={() => onEditListing(item)}
                                >
                                  <Pencil size={13} aria-hidden="true" />
                                  Edit
                                </button>
                              )}
                              {onRenewListing && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => onRenewListing(item)}
                                >
                                  <RefreshCw size={13} aria-hidden="true" />
                                  Renew (+60d)
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() =>
                                  onToggleSold(item, {
                                    uid: activeAgentUid,
                                    name: activeAgentName,
                                  })
                                }
                              >
                                {item.sold ? 'Mark Available' : 'Mark SOLD'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() =>
                                  onDeleteListing(item, {
                                    uid: activeAgentUid,
                                    name: activeAgentName,
                                  })
                                }
                              >
                                <Trash2 size={13} aria-hidden="true" />
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB: CLIENT CHAT */}
            {tab === 'chat' && (
              <div>
                {chatThreads.length === 0 ? (
                  <div className="status-banner">
                    No client chat threads yet. When a buyer clicks <strong>Chat Agent</strong> on
                    any of your listings, their conversation appears here in real time.
                  </div>
                ) : (
                  <div className="grid-2" style={{ alignItems: 'start' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {chatThreads.map((th) => {
                        const last = th.messages[th.messages.length - 1];
                        const isSel = activeThread?.key === th.key;
                        return (
                          <button
                            key={th.key}
                            type="button"
                            className="chat-msg"
                            onClick={() => setSelectedThreadKey(th.key)}
                            style={{
                              textAlign: 'left',
                              cursor: 'pointer',
                              borderColor: isSel ? 'var(--orange)' : undefined,
                              background: isSel ? 'var(--banner-bg)' : undefined,
                            }}
                          >
                            <div className="chat-meta">
                              {th.messages.length} msg(s) &middot; {last?.time}
                            </div>
                            <div style={{ fontWeight: 700, color: 'var(--heading)', fontSize: '0.84rem' }}>
                              {th.listingTitle}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                              {last?.senderName}: {last?.text.slice(0, 56)}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {activeThread && (
                      <div>
                        <div className="chat-box" style={{ height: 250 }}>
                          {activeThread.messages.map((m) => {
                            const canDeleteMsg = Boolean(
                              onDeleteAgentChat &&
                                (isAdminUnlocked ||
                                  (isAcceptedSelfAgent &&
                                    m.senderRole === 'Agent' &&
                                    m.agentUid === activeAgentUid))
                            );
                            return (
                              <div
                                key={m.id}
                                className={`chat-msg ${
                                  m.senderRole === 'Agent' || m.senderRole === 'Admin'
                                    ? 'admin-reply'
                                    : ''
                                }`}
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
                                    {m.senderName} ({m.senderRole}) &middot; {m.time}
                                  </span>
                                  {canDeleteMsg && (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteAgentChat?.(m)}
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
                          })}
                        </div>
                        <form
                          onSubmit={(e) => void handleSendReply(e)}
                          style={{ display: 'flex', gap: '0.4rem' }}
                        >
                          <input
                            type="text"
                            required
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Reply to client..."
                            style={{
                              flex: 1,
                              padding: '0.45rem 0.65rem',
                              border: '1px solid var(--border)',
                              borderRadius: 6,
                              background: 'var(--card)',
                              color: 'var(--ink)',
                              fontSize: '0.84rem',
                            }}
                          />
                          <button type="submit" className="btn btn-orange btn-sm">
                            <Send size={13} aria-hidden="true" />
                            Send
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB: INQUIRIES */}
            {tab === 'inquiries' && (
              <div>
                {myInquiries.length === 0 ? (
                  <p style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                    No buyer inquiries recorded for your listings yet.
                  </p>
                ) : (
                  myInquiries.map((inq) => (
                    <div key={inq.id} className="chat-msg">
                      <div className="chat-meta">
                        {inq.channel} &middot; {inq.time} &middot;{' '}
                        <span
                          className={`badge ${
                            inq.status === 'Closed'
                              ? 'badge-ok'
                              : inq.status === 'Responded'
                              ? 'badge-cat'
                              : 'badge-warn'
                          }`}
                        >
                          {inq.status}
                        </span>
                      </div>
                      <div style={{ marginBottom: '0.35rem' }}>
                        <strong>{inq.listingTitle}</strong> ({inq.listingPrice})
                        {inq.selectedVariant ? ` · Option: ${inq.selectedVariant}` : ''}
                        {inq.note ? (
                          <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: '0.15rem' }}>
                            {inq.note}
                          </div>
                        ) : null}
                      </div>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-navy btn-sm"
                          onClick={() => onUpdateInquiryStatus(inq.id, 'Responded')}
                        >
                          <CheckCircle2 size={13} aria-hidden="true" />
                          Mark Responded
                        </button>
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => onUpdateInquiryStatus(inq.id, 'Closed')}
                        >
                          Mark Closed
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB: PROPERTY INSPECTION BOOKINGS */}
            {tab === 'inspections' && (
              <div>
                <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: '0.65rem' }}>
                  Scheduled in-person site visits and property inspections for <strong>{activeAgentName}</strong>.
                </p>
                {myInspections.length === 0 ? (
                  <p style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                    No inspection bookings scheduled yet.
                  </p>
                ) : (
                  myInspections.map((bk) => (
                    <div key={bk.id} className="chat-msg">
                      <div className="chat-meta" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <Calendar size={12} aria-hidden="true" />
                        <span>{bk.preferredDate} at {bk.preferredTime}</span> &bull;{' '}
                        <span
                          className={`badge ${
                            bk.status === 'Confirmed' || bk.status === 'Completed'
                              ? 'badge-ok'
                              : bk.status === 'Cancelled'
                              ? 'badge-sold'
                              : 'badge-warn'
                          }`}
                          style={{ margin: 0 }}
                        >
                          {bk.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.86rem', marginBottom: '0.35rem' }}>
                        <strong>{bk.listingTitle}</strong> ({bk.listingLocation})
                        <br />
                        Buyer: <strong>{bk.buyerName}</strong> &middot; Phone:{' '}
                        <a href={`tel:${bk.buyerPhone}`} style={{ color: 'var(--navy)', fontWeight: 700, textDecoration: 'underline' }}>
                          {bk.buyerPhone}
                        </a>
                        {bk.note && <div style={{ color: 'var(--muted)', fontSize: '0.8rem', marginTop: 2 }}>Note: {bk.note}</div>}
                      </div>
                      {onUpdateInspectionStatus && (
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => onUpdateInspectionStatus(bk.id, 'Confirmed')}
                          >
                            Confirm Visit
                          </button>
                          <button
                            type="button"
                            className="btn btn-navy btn-sm"
                            onClick={() => onUpdateInspectionStatus(bk.id, 'Completed')}
                          >
                            Mark Completed
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => onUpdateInspectionStatus(bk.id, 'Cancelled')}
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB: PRIVATE ACTIVITY LOG */}
            {tab === 'activity' && (
              <div>
                <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: '0.65rem' }}>
                  Private chronological activity log for <strong>{activeAgentName}</strong> (visible only to this agent and Admin).
                </p>
                {myActivities.length === 0 ? (
                  <p style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                    No activities logged for this agent yet.
                  </p>
                ) : (
                  myActivities.map((act) => (
                    <div key={act.id} className="chat-msg">
                      <div className="chat-meta" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <Activity size={12} aria-hidden="true" />
                        <span>{act.time}</span> &bull;{' '}
                        <span className="badge badge-cat">{act.action}</span>
                      </div>
                      <div style={{ fontSize: '0.85rem' }}>{act.summary}</div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB: AGENT TOOLS */}
            {tab === 'tools' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.6rem' }}>
                <button
                  type="button"
                  className="btn btn-navy btn-sm"
                  style={{ justifyContent: 'center', padding: '0.65rem' }}
                  onClick={onOpenCalc}
                >
                  <Calculator size={14} aria-hidden="true" />
                  Installment &amp; Rent Calculator
                </button>
                <button
                  type="button"
                  className="btn btn-orange btn-sm"
                  style={{ justifyContent: 'center', padding: '0.65rem' }}
                  onClick={onOpenReceipt}
                >
                  <Printer size={14} aria-hidden="true" />
                  Receipt / Invoice Generator
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ justifyContent: 'center', padding: '0.65rem' }}
                  onClick={onOpenCompare}
                >
                  <Scale size={14} aria-hidden="true" />
                  Compare Listings
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ justifyContent: 'center', padding: '0.65rem' }}
                  onClick={onOpenMaps}
                >
                  <MapPin size={14} aria-hidden="true" />
                  Interactive Maiduguri Map
                </button>
              </div>
            )}

            {/* TAB: OFFERS (SYNCED) */}
            {tab === 'offers' && (
              <div>
                <h4
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.94rem',
                    fontWeight: 800,
                    color: 'var(--heading)',
                    marginBottom: '0.6rem',
                  }}
                >
                  <Handshake size={16} aria-hidden="true" />
                  Buyer Offers on My Listings ({myOffers.length})
                </h4>
                {myOffers.length === 0 ? (
                  <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    No formal price offers yet. Buyers can click <strong>Make Offer</strong> on any
                    of your listings to start a negotiation here.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: '0.6rem' }}>
                    {myOffers.map((o) => (
                      <div key={o.id} className="chat-msg">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <strong style={{ color: 'var(--heading)' }}>{o.listingTitle}</strong>
                          <span
                            className={`badge ${
                              o.status === 'Accepted'
                                ? 'badge-ok'
                                : o.status === 'Rejected' || o.status === 'Withdrawn'
                                ? 'badge-sold'
                                : 'badge-warn'
                            }`}
                          >
                            {o.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.81rem', color: 'var(--muted)', marginTop: '0.18rem' }}>
                          Buyer: {o.buyerName} ({o.buyerPhone}) &bull; Plan: {o.paymentPlan}
                        </div>
                        <div style={{ fontSize: '0.84rem', marginTop: '0.2rem' }}>
                          Asking: {o.listingPrice} &bull;{' '}
                          <strong style={{ color: 'var(--price-ink)' }}>
                            Offer: ₦{Number(o.offerAmountNgn || 0).toLocaleString()}
                          </strong>
                          {o.counterAmountNgn ? (
                            <> &bull; Counter: ₦{Number(o.counterAmountNgn).toLocaleString()}</>
                          ) : null}
                        </div>
                        {o.note && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--heading)', marginTop: '0.2rem' }}>
                            &ldquo;{o.note}&rdquo;
                          </div>
                        )}
                        {o.responseNote && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--price-ink)', fontWeight: 700, marginTop: '0.15rem' }}>
                            Response: {o.responseNote}
                          </div>
                        )}
                        {onRespondOffer && (o.status === 'Pending' || o.status === 'Countered') && (
                          <div style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
                            <input
                              type="number"
                              min={0}
                              placeholder="Counter ₦"
                              value={counterDrafts[o.id] ?? ''}
                              onChange={(e) =>
                                setCounterDrafts((prev) => ({ ...prev, [o.id]: e.target.value }))
                              }
                              style={{
                                width: 120,
                                padding: '0.3rem 0.45rem',
                                borderRadius: 6,
                                border: '1.5px solid var(--border)',
                                background: 'var(--card)',
                                color: 'var(--heading)',
                                fontSize: '0.78rem',
                              }}
                            />
                            <input
                              type="text"
                              placeholder="Reply note (optional)"
                              value={responseNotes[o.id] ?? ''}
                              onChange={(e) =>
                                setResponseNotes((prev) => ({ ...prev, [o.id]: e.target.value }))
                              }
                              style={{
                                flex: '1 1 150px',
                                padding: '0.3rem 0.45rem',
                                borderRadius: 6,
                                border: '1.5px solid var(--border)',
                                background: 'var(--card)',
                                color: 'var(--heading)',
                                fontSize: '0.78rem',
                              }}
                            />
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() =>
                                onRespondOffer(o, 'Accepted', undefined, responseNotes[o.id])
                              }
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              className="btn btn-orange btn-sm"
                              onClick={() =>
                                onRespondOffer(
                                  o,
                                  'Countered',
                                  Number(counterDrafts[o.id]) || undefined,
                                  responseNotes[o.id]
                                )
                              }
                            >
                              Counter
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() =>
                                onRespondOffer(o, 'Rejected', undefined, responseNotes[o.id])
                              }
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: TITLE VAULT (SYNCED) */}
            {tab === 'titleVault' && (
              <div>
                <h4
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.94rem',
                    fontWeight: 800,
                    color: 'var(--heading)',
                    marginBottom: '0.6rem',
                  }}
                >
                  <FileText size={16} aria-hidden="true" />
                  Property Document &amp; Title Vault ({myTitleDocs.length})
                </h4>
                {myListings.length > 0 && onOpenTitleVault && (
                  <div style={{ marginBottom: '0.75rem' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginBottom: '0.35rem', fontWeight: 700 }}>
                      Upload / Manage Titles for My Listings:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {myListings.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => onOpenTitleVault(l)}
                        >
                          <FileText size={12} aria-hidden="true" />
                          {l.title.slice(0, 26)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {myTitleDocs.length === 0 ? (
                  <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    No title deeds, C of O, R of O, or survey plans uploaded yet.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    {myTitleDocs.map((d) => (
                      <div key={d.id} className="chat-msg">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <strong style={{ color: 'var(--heading)' }}>
                            {d.docType} — {d.listingTitle}
                          </strong>
                          <span
                            className={`badge ${
                              d.status === 'Verified'
                                ? 'badge-ok'
                                : d.status === 'Rejected'
                                ? 'badge-sold'
                                : 'badge-warn'
                            }`}
                          >
                            {d.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.18rem' }}>
                          Ref: {d.refNumber || 'N/A'} &bull; Issuing Authority:{' '}
                          {d.issuingAuthority || 'N/A'} &bull; File: {d.fileName}
                        </div>
                        {d.reviewNote && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--price-ink)', fontWeight: 700, marginTop: '0.15rem' }}>
                            Admin Review: {d.reviewNote}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: AGREEMENTS (SYNCED) */}
            {tab === 'agreements' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
                  <h4
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontSize: '0.94rem',
                      fontWeight: 800,
                      color: 'var(--heading)',
                    }}
                  >
                    <FileSignature size={16} aria-hidden="true" />
                    My Tenancy &amp; Sale Agreements ({myAgreements.length})
                  </h4>
                  {onOpenAgreement && (
                    <button
                      type="button"
                      className="btn btn-orange btn-sm"
                      onClick={() => onOpenAgreement(myListings[0])}
                    >
                      <PlusCircle size={13} aria-hidden="true" />
                      Generate New Agreement
                    </button>
                  )}
                </div>
                {myAgreements.length === 0 ? (
                  <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    No tenancy agreements, sale contracts, or handover receipts generated yet.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    {myAgreements.map((ag) => (
                      <div key={ag.id} className="chat-msg">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <strong style={{ color: 'var(--heading)' }}>
                            {ag.templateType} — {ag.propertyTitle}
                          </strong>
                          <span className="badge badge-cat">{ag.refCode}</span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.18rem' }}>
                          Seller: {ag.sellerName} &bull; Buyer: {ag.buyerName} &bull; Amount: ₦
                          {Number(ag.grossAmountNgn || 0).toLocaleString()} &bull; 1% Fee: ₦
                          {Number(ag.commissionAmountNgn || 0).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: COMMISSIONS & PAYOUTS (SYNCED) */}
            {tab === 'commissions' && (
              <div>
                <h4
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.94rem',
                    fontWeight: 800,
                    color: 'var(--heading)',
                    marginBottom: '0.6rem',
                  }}
                >
                  <Wallet size={16} aria-hidden="true" />
                  My Commission Ledger &amp; Payouts
                </h4>
                <div className="grid-3" style={{ gap: '0.55rem', marginBottom: '0.85rem' }}>
                  <div
                    style={{
                      padding: '0.65rem',
                      borderRadius: 8,
                      border: '1.5px solid var(--border)',
                      background: 'var(--surface-sub)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: 'var(--heading)' }}>
                      ₦{commissionSummary.earned.toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--muted)' }}>
                      1% Earned ({commissionSummary.soldCount} SOLD)
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '0.65rem',
                      borderRadius: 8,
                      border: '1.5px solid var(--border)',
                      background: 'var(--surface-sub)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: 'var(--success)' }}>
                      ₦{commissionSummary.paidOut.toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--muted)' }}>
                      Paid Out by Admin
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '0.65rem',
                      borderRadius: 8,
                      border: '1.5px solid var(--border)',
                      background: 'var(--surface-sub)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: 'var(--price-ink)' }}>
                      ₦{commissionSummary.balanceOwed.toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--muted)' }}>
                      Balance Owed
                    </div>
                  </div>
                </div>
                {myPayouts.length === 0 ? (
                  <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    No payouts recorded yet. When Admin settles your 1% commission, receipts appear
                    here automatically.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    {myPayouts.map((p) => (
                      <div key={p.id} className="chat-msg">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <strong style={{ color: 'var(--heading)' }}>
                            ₦{Number(p.amountNgn || 0).toLocaleString()} via {p.method}
                          </strong>
                          <span className={`badge ${p.status === 'Paid' ? 'badge-ok' : 'badge-warn'}`}>
                            {p.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.18rem' }}>
                          Ref: {p.reference} &bull; Account: {p.accountInfo} &bull; {p.time}
                        </div>
                        {p.note && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--heading)', marginTop: '0.15rem' }}>
                            {p.note}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* BOTTOM BACK / NEXT PAGE & AGENT NAVIGATION BAR */}
            {(() => {
              const tabIdx = AGENT_TAB_ORDER.findIndex((t) => t.key === tab);
              const prevTab = tabIdx > 0 ? AGENT_TAB_ORDER[tabIdx - 1] : null;
              const nextTab =
                tabIdx >= 0 && tabIdx < AGENT_TAB_ORDER.length - 1
                  ? AGENT_TAB_ORDER[tabIdx + 1]
                  : null;
              const agentList = isAdminUnlocked ? allAgents : [];
              const agentIdx = agentList.findIndex((a) => (a.uid || a.id) === activeAgentUid);
              const prevAgent = agentIdx > 0 ? agentList[agentIdx - 1] : null;
              const nextAgent =
                agentIdx >= 0 && agentIdx < agentList.length - 1 ? agentList[agentIdx + 1] : null;

              return (
                <div
                  style={{
                    marginTop: '1rem',
                    paddingTop: '0.75rem',
                    borderTop: '1.5px solid var(--border-soft)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.55rem',
                  }}
                >
                  {/* Row 1: Dashboard Page Back / Next */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={!prevTab}
                      onClick={() => prevTab && setTab(prevTab.key)}
                      style={{ opacity: prevTab ? 1 : 0.45 }}
                    >
                      <ChevronLeft size={14} aria-hidden="true" />
                      {prevTab ? `Back: ${prevTab.label}` : 'Back'}
                    </button>
                    <span
                      style={{
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        color: 'var(--muted)',
                      }}
                    >
                      Page {tabIdx + 1} of {AGENT_TAB_ORDER.length} &middot;{' '}
                      {AGENT_TAB_ORDER[tabIdx]?.label}
                    </span>
                    <button
                      type="button"
                      className="btn btn-orange btn-sm"
                      disabled={!nextTab}
                      onClick={() => nextTab && setTab(nextTab.key)}
                      style={{ opacity: nextTab ? 1 : 0.45 }}
                    >
                      {nextTab ? `Next: ${nextTab.label}` : 'Next'}
                      <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  </div>

                  {/* Row 2: Admin Room Back & Prev/Next Agent Profile */}
                  {isAdminUnlocked && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem',
                        flexWrap: 'wrap',
                        paddingTop: '0.5rem',
                        borderTop: '1px dashed var(--border-soft)',
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-navy btn-sm"
                        onClick={() => {
                          if (onBackToAdminRoom) {
                            onBackToAdminRoom();
                          } else {
                            onClose();
                          }
                        }}
                      >
                        <ArrowLeft size={13} aria-hidden="true" />
                        Back to Admin Room
                      </button>

                      {agentList.length > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            flexWrap: 'wrap',
                          }}
                        >
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={!prevAgent}
                            onClick={() => {
                              if (prevAgent) {
                                setSelectedThreadKey('');
                                onSelectViewingAgent?.(prevAgent.uid || prevAgent.id);
                              }
                            }}
                            style={{ opacity: prevAgent ? 1 : 0.45 }}
                          >
                            <ChevronLeft size={13} aria-hidden="true" />
                            Prev Agent
                          </button>
                          <span
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              color: 'var(--heading)',
                            }}
                          >
                            Agent {agentIdx + 1} of {agentList.length}
                          </span>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={!nextAgent}
                            onClick={() => {
                              if (nextAgent) {
                                setSelectedThreadKey('');
                                onSelectViewingAgent?.(nextAgent.uid || nextAgent.id);
                              }
                            }}
                            style={{ opacity: nextAgent ? 1 : 0.45 }}
                          >
                            Next Agent
                            <ChevronRight size={13} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
