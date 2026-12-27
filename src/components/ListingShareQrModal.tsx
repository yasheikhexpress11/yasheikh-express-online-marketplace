import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Printer, QrCode, Share2 } from 'lucide-react';
import { Listing } from '../types/marketplace.ts';
import { OfficialLogoSvg } from './OfficialLogoSvg.tsx';

export function buildListingShareUrl(listingId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  return `${origin}${path}?listing=${encodeURIComponent(listingId)}`;
}

export function ListingShareQrModal({
  listing,
  onClose,
  onToast,
}: {
  listing: Listing | null;
  onClose: () => void;
  onToast: (msg: string) => void;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const shareUrl = listing ? buildListingShareUrl(listing.id) : '';

  useEffect(() => {
    if (!listing || !shareUrl) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(shareUrl, {
      width: 320,
      margin: 2,
      color: { dark: '#0A3678', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [listing, shareUrl]);

  if (!listing) return null;

  const waText = encodeURIComponent(
    `Check out this listing on Yasheikh Express: ${listing.title} (${listing.price}) — ${listing.location}. View details: ${shareUrl}`
  );
  const fbShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(shareUrl).then(
      () => {
        setCopied(true);
        onToast('Direct listing link copied!');
        window.setTimeout(() => setCopied(false), 2200);
      },
      () => onToast(shareUrl)
    );
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    const slug = listing.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'listing';
    link.download = `yasheikh-qr-${slug}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onToast('QR code PNG downloaded.');
  };

  const handlePrintFlyer = () => {
    window.print();
  };

  return (
    <div
      className="modal-backdrop print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shareQrTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel print:max-w-none print:border-0 print:shadow-none" style={{ maxWidth: 500 }}>
        <div className="modal-head print:hidden">
          <div className="flex items-center gap-2">
            <QrCode size={18} aria-hidden="true" className="text-[var(--orange)]" />
            <h3 id="shareQrTitle">Share Link &amp; QR Code Flyer</h3>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        {/* Printable Flyer Card */}
        <div
          id="ysxQrFlyer"
          className="rounded-xl border-2 border-[#0A3678] bg-white p-4 text-center text-[#0F172A]"
        >
          <div className="mb-2 flex items-center justify-center gap-2 border-b-2 border-[#F37A16] pb-2">
            <OfficialLogoSvg size={34} />
            <div className="text-left">
              <div className="text-sm font-black tracking-wide text-[#0A3678]">
                YASHEIKH EXPRESS
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#F37A16]">
                Online Marketplace · Maiduguri &amp; Borno
              </div>
            </div>
          </div>

          <div className="mt-2 inline-block rounded bg-[#DBEAFE] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#0A3678]">
            {listing.category}
          </div>
          <h4 className="mt-1 text-base font-extrabold text-[#0A3678]">{listing.title}</h4>
          <div className="text-lg font-black text-[#F37A16]">{listing.price}</div>
          <div className="text-xs font-semibold text-slate-600">{listing.location}</div>

          <div className="my-3 flex justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${listing.title}`}
                className="h-44 w-44 rounded-lg border border-slate-200 p-1"
              />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-500">
                Generating QR...
              </div>
            )}
          </div>

          <div className="text-[11px] font-bold text-[#0A3678]">
            Scan to view full photos, price &amp; chat with Agent
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            WhatsApp / Call: 08107041096 · 09122772006 · yasheikhexpress@gmail.com
          </div>
        </div>

        {/* Share URL Box */}
        <div className="mt-3 print:hidden">
          <label
            htmlFor="directListingUrl"
            className="mb-1 block text-xs font-bold text-[var(--heading)]"
          >
            Direct Shareable Link
          </label>
          <div className="flex gap-2">
            <input
              id="directListingUrl"
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 rounded-md border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-1.5 text-xs font-mono text-[var(--ink)]"
            />
            <button type="button" className="btn btn-navy btn-sm" onClick={handleCopy}>
              {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-3 flex flex-wrap gap-2 print:hidden">
          <a
            href={`https://wa.me/?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-orange btn-sm"
            style={{ flex: '1 1 130px', justifyContent: 'center' }}
          >
            <Share2 size={13} aria-hidden="true" />
            WhatsApp Share
          </a>
          <a
            href={fbShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-sm"
            style={{ flex: '1 1 130px', justifyContent: 'center' }}
          >
            Facebook Share
          </a>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ flex: '1 1 130px', justifyContent: 'center' }}
            disabled={!qrDataUrl}
            onClick={handleDownloadQr}
          >
            <Download size={13} aria-hidden="true" />
            Download QR PNG
          </button>
          <button
            type="button"
            className="btn btn-navy btn-sm"
            style={{ flex: '1 1 130px', justifyContent: 'center' }}
            onClick={handlePrintFlyer}
          >
            <Printer size={13} aria-hidden="true" />
            Print QR Flyer
          </button>
        </div>
      </div>
    </div>
  );
}
