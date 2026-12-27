import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Home,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Store,
  Upload,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { OwnerSubmission } from '../types/marketplace.ts';

const SUBMISSION_CATEGORIES = [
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

type SellTab = 'submit' | 'info';

export function OwnerSubmissionModal({
  open,
  onClose,
  signedIn,
  defaultName,
  defaultPhone,
  mySubmissions,
  compressPhotoFile,
  onSubmit,
  onOpenAuth,
  onOpenAgentApply,
}: {
  open: boolean;
  onClose: () => void;
  signedIn: boolean;
  defaultName?: string;
  defaultPhone?: string;
  mySubmissions: OwnerSubmission[];
  compressPhotoFile: (file: File) => Promise<string | null>;
  onSubmit: (payload: {
    ownerName: string;
    ownerPhone: string;
    category: string;
    title: string;
    price: string;
    location: string;
    description: string;
    titleNote: string;
    photos: string[];
  }) => Promise<boolean>;
  onOpenAuth: () => void;
  onOpenAgentApply?: () => void;
}) {
  const [activeTab, setActiveTab] = useState<SellTab>(signedIn ? 'submit' : 'info');
  const [ownerName, setOwnerName] = useState(defaultName || '');
  const [ownerPhone, setOwnerPhone] = useState(defaultPhone || '');
  const [category, setCategory] = useState('Houses for Sale');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [titleNote, setTitleNote] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setActiveTab(signedIn ? 'submit' : 'info');
  }, [open, signedIn]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handlePhotoPick = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setUploadingPhotos(true);
    try {
      const next: string[] = [...photos];
      for (const file of Array.from(files).slice(0, Math.max(0, 6 - next.length))) {
        const compressed = await compressPhotoFile(file);
        if (compressed) next.push(compressed);
      }
      setPhotos(next.slice(0, 6));
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleAiWrite = async () => {
    if (!title.trim() || aiBusy) return;
    setAiBusy(true);
    setAiErr(null);
    try {
      const res = await fetch('/api/ai/listing-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          title: title.trim(),
          price: price.trim() || 'Negotiable',
          location: location.trim() || 'Maiduguri, Borno State',
          extraNotes: titleNote.trim(),
        }),
      });
      const data = (await res.json()) as { description?: string; error?: string };
      if (!res.ok || !data.description) {
        throw new Error(data.error || `AI request failed (${res.status}).`);
      }
      setDescription(data.description.trim());
    } catch (err) {
      setAiErr(err instanceof Error ? err.message : String(err));
    } finally {
      setAiBusy(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signedIn) {
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    try {
      const ok = await onSubmit({
        ownerName: (ownerName || defaultName || '').trim(),
        ownerPhone: (ownerPhone || defaultPhone || '').trim(),
        category,
        title: title.trim(),
        price: price.trim(),
        location: location.trim(),
        description: description.trim(),
        titleNote: titleNote.trim(),
        photos,
      });
      if (ok) {
        setTitle('');
        setPrice('');
        setLocation('');
        setDescription('');
        setTitleNote('');
        setPhotos([]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sellWithUsTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-panel flex flex-col overflow-hidden"
        style={{ maxWidth: 700, width: '100%', maxHeight: '90vh', padding: 0 }}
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
            <span
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-[#F37A16] text-white"
              aria-hidden="true"
            >
              <Store size={19} />
            </span>
            <div className="min-w-0">
              <h3
                id="sellWithUsTitle"
                className="m-0 truncate text-base font-extrabold leading-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Sell With Us &middot; List on Yasheikh Express
              </h3>
              <p className="m-0 mt-0.5 truncate text-xs text-slate-200">
                1% company fee on sale &middot; Verified owners, sellers &amp; approved agents
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Sell With Us window"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* TABS */}
        <div className="flex shrink-0 gap-1.5 border-b border-[var(--border-soft)] bg-[var(--surface-sub)] px-4 py-2.5 sm:px-5">
          <button
            type="button"
            aria-pressed={activeTab === 'info'}
            onClick={() => setActiveTab('info')}
            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
              activeTab === 'info'
                ? 'border-[#0A3678] bg-[#0A3678] text-white dark:border-[#F37A16] dark:bg-[#F37A16]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--heading)] hover:border-[var(--orange)]'
            }`}
          >
            <FileCheck2 size={14} aria-hidden="true" />
            How It Works &amp; Requirements
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'submit'}
            onClick={() => setActiveTab('submit')}
            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
              activeTab === 'submit'
                ? 'border-[#0A3678] bg-[#0A3678] text-white dark:border-[#F37A16] dark:bg-[#F37A16]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--heading)] hover:border-[var(--orange)]'
            }`}
          >
            <Home size={14} aria-hidden="true" />
            Submit a Listing
          </button>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'info' && (
            <div className="flex flex-col gap-4">
              <p className="m-0 text-sm leading-relaxed text-[var(--ink)]">
                Partner with <strong>Yasheikh Express Online Marketplace</strong> to reach verified buyers and tenants across Old &amp; New GRA, Polo, Pompomari, Bulumkutu, and all of Borno State.
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--orange)]">
                    <Wallet size={13} aria-hidden="true" />
                    Company Fee
                  </div>
                  <div className="text-sm font-extrabold text-[var(--heading)]">1% of Sale Price</div>
                  <p className="m-0 mt-1 text-xs leading-relaxed text-[var(--muted)]">
                    No upfront listing fee. Fee applies only on completed sales.
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--orange)]">
                    <ShieldCheck size={13} aria-hidden="true" />
                    Admin Verified
                  </div>
                  <div className="text-sm font-extrabold text-[var(--heading)]">Safe Marketplace</div>
                  <p className="m-0 mt-1 text-xs leading-relaxed text-[var(--muted)]">
                    Every submission is checked by Admin before going live.
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--orange)]">
                    <CheckCircle2 size={13} aria-hidden="true" />
                    Official Wallets
                  </div>
                  <div className="space-y-0.5 text-xs font-extrabold text-[var(--heading)] tabular-nums">
                    <div>Moniepoint Business: 3007918111</div>
                    <div>Opay: 8107041096</div>
                  </div>
                  <p className="m-0 mt-1 text-[11px] leading-relaxed text-[var(--muted)]">
                    Account Name: GALTIMARI MUSTAPHA BUKAR (Moniepoint Business).
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
                <h4
                  className="m-0 mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--heading)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Information Needed to Submit Your Product or Property
                </h4>
                <ul className="m-0 grid list-none grid-cols-1 gap-1.5 p-0 text-xs text-[var(--ink)] sm:grid-cols-2">
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>Your full name &amp; active phone / WhatsApp number</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>Clear title, category &amp; honest asking price (&#8358;)</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>Exact area / location in Maiduguri or Borno State</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>Up to 6 clear photos (auto-compressed on upload)</span>
                  </li>
                  <li className="flex items-start gap-1.5 sm:col-span-2">
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>
                      Ownership / document note: C of O, R of O, Survey Plan, car customs papers, or purchase receipt
                    </span>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3.5 text-xs text-[var(--muted)]">
                <strong className="text-[var(--heading)]">Accepted Categories:</strong>{' '}
                Land, Houses for Sale, Houses for Rent, Vehicles, Electronics / Mobile, Clothes &amp; Fashion, Food, Home Appliances, Computer &amp; Office, Home Improvement, Home &amp; Garden, Sports &amp; Entertainment, Office &amp; School Supplies.
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-soft)] pt-3">
                <button
                  type="button"
                  className="btn btn-orange btn-sm flex-1 justify-center whitespace-nowrap"
                  onClick={() => (signedIn ? setActiveTab('submit') : onOpenAuth())}
                >
                  <Upload size={13} aria-hidden="true" />
                  {signedIn ? 'Start Listing Submission' : 'Sign In to Submit Listing'}
                </button>
                {onOpenAgentApply && (
                  <button
                    type="button"
                    className="btn btn-navy btn-sm flex-1 justify-center whitespace-nowrap"
                    onClick={() => {
                      onClose();
                      onOpenAgentApply();
                    }}
                  >
                    <Briefcase size={13} aria-hidden="true" />
                    Apply as Agent
                  </button>
                )}
                <a
                  href="https://wa.me/2348107041096?text=Hello%20Yasheikh%20Express%2C%20I%20want%20to%20sell%20my%20product%20or%20property%20with%20you."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm flex-1 justify-center whitespace-nowrap"
                >
                  <ExternalLink size={13} aria-hidden="true" />
                  WhatsApp Seller Desk
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--muted)]">
                <a
                  href="mailto:yasheikhexpress@gmail.com"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--heading)] no-underline hover:text-[var(--orange)]"
                >
                  <Mail size={12} className="text-[var(--orange)]" aria-hidden="true" />
                  yasheikhexpress@gmail.com
                </a>
                <a
                  href="tel:+2348107041096"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--heading)] no-underline hover:text-[var(--orange)] tabular-nums"
                >
                  <Phone size={12} className="text-[var(--orange)]" aria-hidden="true" />
                  08107041096 &middot; 09122772006
                </a>
              </div>
            </div>
          )}

          {activeTab === 'submit' && (
            <>
              <p className="m-0 mb-3 text-xs leading-relaxed text-[var(--muted)]">
                Submit your product or property details below for Admin review. Once approved, it goes live on the Yasheikh Express Explorer. Company fee is <strong>1%</strong> on completed sales.
              </p>

              {!signedIn ? (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-5 text-center">
                  <p className="m-0 mb-3 text-sm font-bold text-[var(--heading)]">
                    Sign in to submit your listing and track approval status.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button type="button" className="btn btn-orange btn-sm" onClick={onOpenAuth}>
                      Sign In / Join Now
                    </button>
                    <a
                      href="https://wa.me/2348107041096?text=Hello%20Yasheikh%20Express%2C%20I%20want%20to%20sell%20my%20product%20or%20property%20with%20you."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-sm"
                    >
                      <ExternalLink size={13} aria-hidden="true" />
                      Send via WhatsApp
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit}>
                  <div className="grid-2" style={{ gap: '0.65rem' }}>
                    <div className="form-group">
                      <label htmlFor="ownerSubName">Your Full Name</label>
                      <input
                        id="ownerSubName"
                        type="text"
                        required
                        value={ownerName || defaultName || ''}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="e.g. Ibrahim Alkali"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="ownerSubPhone">Phone / WhatsApp Number</label>
                      <input
                        id="ownerSubPhone"
                        type="tel"
                        required
                        value={ownerPhone || defaultPhone || ''}
                        onChange={(e) => setOwnerPhone(e.target.value)}
                        placeholder="e.g. 0803..."
                      />
                    </div>
                  </div>

                  <div className="grid-2" style={{ gap: '0.65rem' }}>
                    <div className="form-group">
                      <label htmlFor="ownerSubCat">Category</label>
                      <select
                        id="ownerSubCat"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                      >
                        {SUBMISSION_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="ownerSubPrice">Asking Price (&#8358;)</label>
                      <input
                        id="ownerSubPrice"
                        type="text"
                        required
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="e.g. ₦18,500,000 or ₦1,200,000/yr"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="ownerSubTitle">Listing Title</label>
                    <input
                      id="ownerSubTitle"
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. 4-Bedroom Bungalow with BQ in New GRA"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="ownerSubLoc">Area / Location (Maiduguri &amp; Borno)</label>
                    <input
                      id="ownerSubLoc"
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Old GRA, New GRA, Polo, Pompomari, Bulumkutu"
                    />
                  </div>

                  <div className="form-group">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label htmlFor="ownerSubDesc" className="m-0">
                        Description &amp; Key Features
                      </label>
                      <button
                        type="button"
                        disabled={aiBusy || !title.trim()}
                        onClick={() => void handleAiWrite()}
                        title={
                          title.trim()
                            ? 'Generate a clear listing description with AI'
                            : 'Enter a listing title first'
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-sub)] px-2 py-0.5 text-[11px] font-bold text-[var(--heading)] transition-colors hover:border-[var(--orange)] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {aiBusy ? (
                          <Loader2 size={11} className="animate-spin text-[var(--orange)]" aria-hidden="true" />
                        ) : (
                          <Sparkles size={11} className="text-[var(--orange)]" aria-hidden="true" />
                        )}
                        {aiBusy ? 'Writing...' : 'AI Write'}
                      </button>
                    </div>
                    <textarea
                      id="ownerSubDesc"
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Size, bedrooms, condition, fencing, road access, payment plan..."
                    />
                    {aiErr && (
                      <div className="mt-1 text-xs font-semibold text-[var(--danger)]">{aiErr}</div>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="ownerSubTitleNote">Title Document / Ownership Proof Note</label>
                    <input
                      id="ownerSubTitleNote"
                      type="text"
                      value={titleNote}
                      onChange={(e) => setTitleNote(e.target.value)}
                      placeholder="e.g. C of O available, R of O, Survey Plan, Car Customs Papers"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="ownerSubPhotos">
                      Photos (Up to 6 — automatically resized for fast loading)
                    </label>
                    <input
                      id="ownerSubPhotos"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handlePhotoPick(e.target.files)}
                    />
                    {uploadingPhotos && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--orange)', marginTop: '0.25rem' }}>
                        Processing photos...
                      </div>
                    )}
                    {photos.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.5rem' }}>
                        {photos.map((src, idx) => (
                          <div key={idx} style={{ position: 'relative' }}>
                            <img
                              src={src}
                              alt={`Draft preview ${idx + 1}`}
                              style={{
                                width: 68,
                                height: 68,
                                objectFit: 'cover',
                                borderRadius: 6,
                                border: '1.5px solid var(--border)',
                              }}
                            />
                            <button
                              type="button"
                              aria-label={`Remove photo ${idx + 1}`}
                              onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                              style={{
                                position: 'absolute',
                                top: -6,
                                right: -6,
                                width: 20,
                                height: 20,
                                borderRadius: '50%',
                                border: 'none',
                                background: 'var(--danger)',
                                color: '#FFFFFF',
                                fontSize: '0.72rem',
                                fontWeight: 900,
                                cursor: 'pointer',
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-orange"
                    disabled={submitting || uploadingPhotos}
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    <Upload size={15} aria-hidden="true" />
                    {submitting ? 'Submitting for Review...' : 'Submit Listing for Admin Approval'}
                  </button>
                </form>
              )}

              {signedIn && mySubmissions.length > 0 && (
                <div style={{ marginTop: '1.1rem', paddingTop: '0.85rem', borderTop: '1.5px solid var(--border-soft)' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--heading)', marginBottom: '0.55rem' }}>
                    My Submitted Listings ({mySubmissions.length})
                  </h4>
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    {mySubmissions.map((sub) => (
                      <div
                        key={sub.id}
                        style={{
                          padding: '0.65rem 0.75rem',
                          borderRadius: 8,
                          border: '1.5px solid var(--border)',
                          background: 'var(--surface-sub)',
                          fontSize: '0.82rem',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <strong style={{ color: 'var(--heading)' }}>{sub.title}</strong>
                          <span
                            className={`badge ${
                              sub.status === 'Approved'
                                ? 'badge-ok'
                                : sub.status === 'Rejected'
                                ? 'badge-sold'
                                : 'badge-warn'
                            }`}
                          >
                            {sub.status === 'Approved' && <CheckCircle2 size={11} style={{ display: 'inline', marginRight: 3 }} />}
                            {sub.status === 'Rejected' && <XCircle size={11} style={{ display: 'inline', marginRight: 3 }} />}
                            {sub.status === 'Pending' && <Clock size={11} style={{ display: 'inline', marginRight: 3 }} />}
                            {sub.status}
                          </span>
                        </div>
                        <div style={{ color: 'var(--muted)', marginTop: '0.18rem' }}>
                          {sub.category} &bull; {sub.price} &bull; {sub.location}
                        </div>
                        {sub.adminNote && (
                          <div style={{ color: 'var(--price-ink)', fontWeight: 700, marginTop: '0.2rem' }}>
                            Admin Note: {sub.adminNote}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
