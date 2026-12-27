import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  MessageSquare,
  PenTool,
  Send,
  Sparkles,
  X,
} from 'lucide-react';

export type AiAgentMode = 'sourcing' | 'reply' | 'writer';

interface GroundedSource {
  url: string;
  title?: string;
}

export interface AiAgentModalProps {
  open: boolean;
  initialMode?: AiAgentMode;
  initialCustomerMessage?: string;
  initialListingTitle?: string;
  initialListingPrice?: string;
  initialListingCategory?: string;
  adminPhotoUrl: string;
  isAdmin: boolean;
  onClose: () => void;
  onInsertReply?: (text: string) => void;
  onUseDescription?: (text: string) => void;
  onToast: (msg: string) => void;
}

const SOURCING_REGIONS = [
  'Worldwide',
  'China',
  'Dubai / UAE',
  'Turkey',
  'Europe / UK',
  'USA',
  'India',
  'Nigeria / West Africa',
] as const;

const SOURCING_PRESETS = [
  'Solar panels & inverters wholesale',
  'Toyota Corolla exporters Dubai',
  'Ankara & African fabric manufacturers',
  'Wholesale smartphones & accessories',
] as const;

const WRITER_CATEGORIES = [
  'Land',
  'Houses for Sale',
  'Houses for Rent',
  'Vehicles',
  'Electronics / Mobile',
  'Apparel & Accessories',
  'Food',
  'Home Appliances',
  'Computer & Office',
  'Home Improvement',
  'Home & Garden',
  'Sports & Entertainment',
  'Office & School Supplies',
] as const;

export function AiAgentModal({
  open,
  initialMode = 'sourcing',
  initialCustomerMessage = '',
  initialListingTitle = '',
  initialListingPrice = '',
  initialListingCategory = 'Houses for Sale',
  adminPhotoUrl,
  isAdmin,
  onClose,
  onInsertReply,
  onUseDescription,
  onToast,
}: AiAgentModalProps) {
  const [mode, setMode] = useState<AiAgentMode>(initialMode);

  // Global Sourcing state
  const [sourceQuery, setSourceQuery] = useState('');
  const [sourceRegion, setSourceRegion] = useState<string>('Worldwide');
  const [sourceQty, setSourceQty] = useState('');
  const [sourceLoading, setSourceLoading] = useState(false);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [sourceResult, setSourceResult] = useState('');
  const [sourceLinks, setSourceLinks] = useState<GroundedSource[]>([]);

  // Reply Assistant state
  const [customerMessage, setCustomerMessage] = useState(initialCustomerMessage);
  const [replyListingTitle, setReplyListingTitle] = useState(initialListingTitle);
  const [replyListingPrice, setReplyListingPrice] = useState(initialListingPrice);
  const [replyTone, setReplyTone] = useState<'Friendly' | 'Formal' | 'Negotiation' | 'Follow-Up'>('Friendly');
  const [replyLanguage, setReplyLanguage] = useState<'English' | 'Hausa'>('English');
  const [replyExtra, setReplyExtra] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  // Product Writer state
  const [writerCat, setWriterCat] = useState<string>(initialListingCategory);
  const [writerTitle, setWriterTitle] = useState(initialListingTitle);
  const [writerPrice, setWriterPrice] = useState(initialListingPrice);
  const [writerLocation, setWriterLocation] = useState('Maiduguri, Borno State');
  const [writerNotes, setWriterNotes] = useState('');
  const [writerLoading, setWriterLoading] = useState(false);
  const [writerError, setWriterError] = useState<string | null>(null);
  const [writerOutput, setWriterOutput] = useState('');

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    if (initialCustomerMessage) setCustomerMessage(initialCustomerMessage);
    if (initialListingTitle) {
      setReplyListingTitle(initialListingTitle);
      setWriterTitle(initialListingTitle);
    }
    if (initialListingPrice) {
      setReplyListingPrice(initialListingPrice);
      setWriterPrice(initialListingPrice);
    }
    if (initialListingCategory) setWriterCat(initialListingCategory);
  }, [
    open,
    initialMode,
    initialCustomerMessage,
    initialListingTitle,
    initialListingPrice,
    initialListingCategory,
  ]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onToast('Copied to clipboard.');
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      onToast('Could not copy automatically. Select and copy manually.');
    }
  }

  async function handleGlobalSource(e: React.FormEvent, preset?: string) {
    e.preventDefault();
    const q = (preset ?? sourceQuery).trim();
    if (!q || sourceLoading) return;
    if (preset) setSourceQuery(preset);

    setSourceLoading(true);
    setSourceError(null);
    try {
      const res = await fetch('/api/ai/global-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          region: sourceRegion,
          quantity: sourceQty.trim(),
          destination: 'Maiduguri, Borno State, Nigeria',
        }),
      });
      const data = (await res.json()) as {
        text?: string;
        sources?: GroundedSource[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || `Search failed (${res.status}).`);
      }
      setSourceResult(data.text || '');
      setSourceLinks(Array.isArray(data.sources) ? data.sources : []);
    } catch (err) {
      setSourceError(err instanceof Error ? err.message : String(err));
    } finally {
      setSourceLoading(false);
    }
  }

  async function handleReplyDraft(e: React.FormEvent) {
    e.preventDefault();
    const msg = customerMessage.trim();
    if (!msg || replyLoading) return;

    setReplyLoading(true);
    setReplyError(null);
    try {
      const res = await fetch('/api/ai/reply-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerMessage: msg,
          listingTitle: replyListingTitle.trim(),
          listingPrice: replyListingPrice.trim(),
          tone: replyTone,
          language: replyLanguage,
          role: isAdmin ? 'admin' : 'agent',
          extraContext: replyExtra.trim(),
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Could not draft reply (${res.status}).`);
      }
      setReplyDraft((data.reply || '').trim());
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : String(err));
    } finally {
      setReplyLoading(false);
    }
  }

  async function handleWriteDescription(e: React.FormEvent) {
    e.preventDefault();
    if (!writerTitle.trim() || writerLoading) return;

    setWriterLoading(true);
    setWriterError(null);
    try {
      const res = await fetch('/api/ai/listing-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: writerCat,
          title: writerTitle.trim(),
          price: writerPrice.trim() || 'Negotiable',
          location: writerLocation.trim() || 'Maiduguri, Borno State',
          extraNotes: writerNotes.trim(),
        }),
      });
      const data = (await res.json()) as { description?: string; error?: string };
      if (!res.ok || !data.description) {
        throw new Error(data.error || `Could not generate description (${res.status}).`);
      }
      setWriterOutput(data.description.trim());
    } catch (err) {
      setWriterError(err instanceof Error ? err.message : String(err));
    } finally {
      setWriterLoading(false);
    }
  }

  const tabs: Array<{
    id: AiAgentMode;
    label: string;
    short: string;
    icon: React.ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean | 'true' }>;
  }> = [
    { id: 'sourcing', label: 'Global Sourcing', short: 'Global', icon: Globe },
    { id: 'reply', label: 'Reply Assistant', short: 'Replies', icon: MessageSquare },
    { id: 'writer', label: 'Product Writer', short: 'Writer', icon: PenTool },
  ];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="aiAgentModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-panel flex flex-col overflow-hidden"
        style={{ maxWidth: 820, width: '100%', maxHeight: '90vh', padding: 0 }}
      >
        {/* BRANDED EXECUTIVE HEADER */}
        <div
          className="flex shrink-0 items-center justify-between gap-3 px-4 py-3.5 text-white sm:px-5"
          style={{
            background: 'linear-gradient(135deg, #06234F 0%, #0A3678 65%, #124899 100%)',
            borderBottom: '2.5px solid var(--orange)',
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative shrink-0">
              <img
                src={adminPhotoUrl}
                alt="Founder Mustapha Bukar"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-xl border-2 border-[#F37A16] object-cover object-top"
              />
              <span
                className="absolute -bottom-1 -right-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#F37A16] text-white"
                aria-hidden="true"
              >
                <Sparkles size={10} />
              </span>
            </div>
            <div className="min-w-0">
              <h3
                id="aiAgentModalTitle"
                className="m-0 truncate text-base font-extrabold leading-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Yasheikh Express AI Agent
              </h3>
              <p className="m-0 mt-0.5 truncate text-xs text-slate-200">
                Global Supplier Search &middot; Message Replies &middot; Listing Descriptions
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close AI Agent"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* MODE TABS */}
        <div className="flex shrink-0 gap-1.5 border-b border-[var(--border-soft)] bg-[var(--surface-sub)] px-4 py-2.5 sm:px-5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = mode === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(t.id)}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                  active
                    ? 'border-[#0A3678] bg-[#0A3678] text-white dark:border-[#F37A16] dark:bg-[#F37A16]'
                    : 'border-[var(--border)] bg-[var(--card)] text-[var(--heading)] hover:border-[var(--orange)]'
                }`}
              >
                <Icon size={14} aria-hidden="true" />
                <span className="hidden sm:inline">{t.label}</span>
                <span className="sm:hidden">{t.short}</span>
              </button>
            );
          })}
        </div>

        {/* SCROLLABLE BODY */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {mode === 'sourcing' && (
            <div className="flex flex-col gap-4">
              <div>
                <h4
                  className="m-0 text-sm font-extrabold text-[var(--heading)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Find Real Products &amp; Companies Worldwide
                </h4>
                <p className="m-0 mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  Search manufacturers, exporters, and wholesalers around the world using live web search to help connect Yasheikh Express with trusted global suppliers.
                </p>
              </div>

              <form onSubmit={(e) => void handleGlobalSource(e)} className="flex flex-col gap-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_170px]">
                  <div className="form-group m-0">
                    <label htmlFor="aiSourceQuery">Product, Brand or Industry</label>
                    <input
                      id="aiSourceQuery"
                      type="text"
                      required
                      value={sourceQuery}
                      onChange={(e) => setSourceQuery(e.target.value)}
                      placeholder="e.g. Solar inverters, Toyota Hilux, wholesale clothing..."
                    />
                  </div>
                  <div className="form-group m-0">
                    <label htmlFor="aiSourceRegion">Region</label>
                    <select
                      id="aiSourceRegion"
                      value={sourceRegion}
                      onChange={(e) => setSourceRegion(e.target.value)}
                    >
                      {SOURCING_REGIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                  <div className="form-group m-0 flex-1">
                    <label htmlFor="aiSourceQty">Order Scale / Notes (Optional)</label>
                    <input
                      id="aiSourceQty"
                      type="text"
                      value={sourceQty}
                      onChange={(e) => setSourceQty(e.target.value)}
                      placeholder="e.g. 50 units, 1 container, sample order for Maiduguri"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sourceLoading || !sourceQuery.trim()}
                    className="btn btn-orange whitespace-nowrap sm:min-h-[42px]"
                  >
                    {sourceLoading ? (
                      <>
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                        Searching World...
                      </>
                    ) : (
                      <>
                        <Globe size={14} aria-hidden="true" />
                        Search Companies
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {SOURCING_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={(e) => void handleGlobalSource(e, preset)}
                    className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-1 text-[11px] font-semibold text-[var(--heading)] transition-colors hover:border-[var(--orange)]"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {sourceError && (
                <div className="status-banner status-banner-danger">{sourceError}</div>
              )}

              {sourceResult && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-4">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--heading)]">
                      Global Sourcing Report
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void copyText('source', sourceResult)}
                        className="btn btn-outline btn-sm"
                      >
                        {copiedKey === 'source' ? (
                          <Check size={12} aria-hidden="true" />
                        ) : (
                          <Copy size={12} aria-hidden="true" />
                        )}
                        {copiedKey === 'source' ? 'Copied' : 'Copy Brief'}
                      </button>
                      <a
                        className="btn btn-navy btn-sm"
                        href={`https://wa.me/2348107041096?text=${encodeURIComponent(
                          `Global Sourcing Brief (${sourceQuery}):\n\n${sourceResult.slice(0, 900)}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Send size={12} aria-hidden="true" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]">
                    {sourceResult}
                  </div>

                  {sourceLinks.length > 0 && (
                    <div className="mt-4 border-t border-[var(--border-soft)] pt-3">
                      <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                        Verified Web Sources ({sourceLinks.length})
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {sourceLinks.map((src, idx) => (
                          <a
                            key={`${src.url}-${idx}`}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-2 text-xs font-semibold text-[var(--heading)] no-underline transition-colors hover:border-[var(--orange)]"
                          >
                            <span className="truncate">{src.title || src.url}</span>
                            <ExternalLink size={12} className="shrink-0 text-[var(--orange)]" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {mode === 'reply' && (
            <div className="flex flex-col gap-4">
              <div>
                <h4
                  className="m-0 text-sm font-extrabold text-[var(--heading)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Customer Message &amp; Inquiry Reply Assistant
                </h4>
                <p className="m-0 mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  Paste any buyer question, offer, or chat message to generate a clear, polite reply in English or Hausa.
                </p>
              </div>

              <form onSubmit={(e) => void handleReplyDraft(e)} className="flex flex-col gap-3">
                <div className="form-group m-0">
                  <label htmlFor="aiReplyMsg">Message Received</label>
                  <textarea
                    id="aiReplyMsg"
                    required
                    value={customerMessage}
                    onChange={(e) => setCustomerMessage(e.target.value)}
                    placeholder="e.g. Salam, is the 3-bedroom house in Old GRA still available and can I pay in 2 installments?"
                    style={{ minHeight: 88 }}
                  />
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="form-group m-0">
                    <label htmlFor="aiReplyTone">Tone</label>
                    <select
                      id="aiReplyTone"
                      value={replyTone}
                      onChange={(e) =>
                        setReplyTone(
                          e.target.value as 'Friendly' | 'Formal' | 'Negotiation' | 'Follow-Up'
                        )
                      }
                    >
                      <option value="Friendly">Friendly</option>
                      <option value="Formal">Formal</option>
                      <option value="Negotiation">Negotiation</option>
                      <option value="Follow-Up">Follow-Up</option>
                    </select>
                  </div>
                  <div className="form-group m-0">
                    <label htmlFor="aiReplyLang">Language</label>
                    <select
                      id="aiReplyLang"
                      value={replyLanguage}
                      onChange={(e) => setReplyLanguage(e.target.value as 'English' | 'Hausa')}
                    >
                      <option value="English">English</option>
                      <option value="Hausa">Hausa</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="form-group m-0">
                    <label htmlFor="aiReplyTitle">Listing Title (Optional)</label>
                    <input
                      id="aiReplyTitle"
                      type="text"
                      value={replyListingTitle}
                      onChange={(e) => setReplyListingTitle(e.target.value)}
                      placeholder="e.g. 3-Bed Duplex Old GRA"
                    />
                  </div>
                  <div className="form-group m-0">
                    <label htmlFor="aiReplyPrice">Price (Optional)</label>
                    <input
                      id="aiReplyPrice"
                      type="text"
                      value={replyListingPrice}
                      onChange={(e) => setReplyListingPrice(e.target.value)}
                      placeholder="e.g. ₦35,000,000"
                    />
                  </div>
                </div>

                <div className="form-group m-0">
                  <label htmlFor="aiReplyExtra">Extra Guidance (Optional)</label>
                  <input
                    id="aiReplyExtra"
                    type="text"
                    value={replyExtra}
                    onChange={(e) => setReplyExtra(e.target.value)}
                    placeholder="e.g. Offer inspection tomorrow at 2pm, mention 1% company fee"
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={replyLoading || !customerMessage.trim()}
                    className="btn btn-orange w-full justify-center"
                  >
                    {replyLoading ? (
                      <>
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                        Drafting Reply...
                      </>
                    ) : (
                      <>
                        <Sparkles size={14} aria-hidden="true" />
                        Generate Reply Draft
                      </>
                    )}
                  </button>
                </div>
              </form>

              {replyError && (
                <div className="status-banner status-banner-danger">{replyError}</div>
              )}

              {replyDraft && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--heading)]">
                      Ready-to-Send Reply
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void copyText('reply', replyDraft)}
                        className="btn btn-outline btn-sm"
                      >
                        {copiedKey === 'reply' ? (
                          <Check size={12} aria-hidden="true" />
                        ) : (
                          <Copy size={12} aria-hidden="true" />
                        )}
                        {copiedKey === 'reply' ? 'Copied' : 'Copy Reply'}
                      </button>
                      {onInsertReply && (
                        <button
                          type="button"
                          onClick={() => {
                            onInsertReply(replyDraft);
                            onClose();
                          }}
                          className="btn btn-orange btn-sm"
                        >
                          <Send size={12} aria-hidden="true" />
                          Use in Chat
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]">
                    {replyDraft}
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'writer' && (
            <div className="flex flex-col gap-4">
              <div>
                <h4
                  className="m-0 text-sm font-extrabold text-[var(--heading)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Product &amp; Property Description Writer
                </h4>
                <p className="m-0 mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  Create clear, trustworthy listing descriptions tailored for Yasheikh Express buyers across Maiduguri and Borno State.
                </p>
              </div>

              <form onSubmit={(e) => void handleWriteDescription(e)} className="flex flex-col gap-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="form-group m-0">
                    <label htmlFor="aiWriterCat">Category</label>
                    <select
                      id="aiWriterCat"
                      value={writerCat}
                      onChange={(e) => setWriterCat(e.target.value)}
                    >
                      {WRITER_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group m-0">
                    <label htmlFor="aiWriterPrice">Price</label>
                    <input
                      id="aiWriterPrice"
                      type="text"
                      value={writerPrice}
                      onChange={(e) => setWriterPrice(e.target.value)}
                      placeholder="e.g. ₦4,500,000 or Negotiable"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="form-group m-0">
                    <label htmlFor="aiWriterTitle">Item / Property Title</label>
                    <input
                      id="aiWriterTitle"
                      type="text"
                      required
                      value={writerTitle}
                      onChange={(e) => setWriterTitle(e.target.value)}
                      placeholder="e.g. 50x100 Plot with C of O"
                    />
                  </div>
                  <div className="form-group m-0">
                    <label htmlFor="aiWriterLoc">Location</label>
                    <input
                      id="aiWriterLoc"
                      type="text"
                      value={writerLocation}
                      onChange={(e) => setWriterLocation(e.target.value)}
                      placeholder="e.g. Pompomari, Maiduguri"
                    />
                  </div>
                </div>

                <div className="form-group m-0">
                  <label htmlFor="aiWriterNotes">Key Highlights (Optional)</label>
                  <textarea
                    id="aiWriterNotes"
                    value={writerNotes}
                    onChange={(e) => setWriterNotes(e.target.value)}
                    placeholder="e.g. Fenced compound, borehole water, good road access, ready for inspection"
                    style={{ minHeight: 72 }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={writerLoading || !writerTitle.trim()}
                  className="btn btn-orange w-full justify-center"
                >
                  {writerLoading ? (
                    <>
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      Writing Description...
                    </>
                  ) : (
                    <>
                      <PenTool size={14} aria-hidden="true" />
                      Write Description
                    </>
                  )}
                </button>
              </form>

              {writerError && (
                <div className="status-banner status-banner-danger">{writerError}</div>
              )}

              {writerOutput && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--heading)]">
                      Listing Description
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void copyText('writer', writerOutput)}
                        className="btn btn-outline btn-sm"
                      >
                        {copiedKey === 'writer' ? (
                          <Check size={12} aria-hidden="true" />
                        ) : (
                          <Copy size={12} aria-hidden="true" />
                        )}
                        {copiedKey === 'writer' ? 'Copied' : 'Copy'}
                      </button>
                      {isAdmin && onUseDescription && (
                        <button
                          type="button"
                          onClick={() => {
                            onUseDescription(writerOutput);
                            onClose();
                          }}
                          className="btn btn-orange btn-sm"
                        >
                          Use in Post Listing
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]">
                    {writerOutput}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
