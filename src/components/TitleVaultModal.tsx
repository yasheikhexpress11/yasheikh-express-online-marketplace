import { CheckCircle2, FileCheck2, ShieldCheck, Trash2, UploadCloud, X, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { Listing, ListingDocument, TitleDocType } from '../types/marketplace.ts';

const DOC_TYPES: TitleDocType[] = [
  'Certificate of Occupancy (C of O)',
  'Right of Occupancy (R of O)',
  'Deed of Assignment',
  'Survey Plan',
  'Allocation Letter',
  'Building Approval',
  'Vehicle Papers / Customs',
  'Other Legal Document',
];

interface TitleVaultModalProps {
  open: boolean;
  listing: Listing | null;
  documents: ListingDocument[];
  isAdmin: boolean;
  canUpload: boolean;
  onClose: () => void;
  onUploadDoc: (payload: {
    listing: Listing;
    docType: TitleDocType;
    refNumber: string;
    issuingAuthority: string;
    file: File | null;
  }) => Promise<void>;
  onReviewDoc: (
    docItem: ListingDocument,
    status: 'Verified' | 'Rejected',
    reviewNote: string
  ) => Promise<void>;
  onDeleteDoc: (docItem: ListingDocument) => Promise<void>;
}

export function TitleVaultModal({
  open,
  listing,
  documents,
  isAdmin,
  canUpload,
  onClose,
  onUploadDoc,
  onReviewDoc,
  onDeleteDoc,
}: TitleVaultModalProps) {
  const [docType, setDocType] = useState<TitleDocType>('Certificate of Occupancy (C of O)');
  const [refNumber, setRefNumber] = useState('');
  const [issuingAuthority, setIssuingAuthority] = useState('Borno State Ministry of Lands & Survey');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  if (!open || !listing) return null;

  const listingDocs = documents.filter((d) => d.listingId === listing.id);
  const verifiedCount = listingDocs.filter((d) => d.status === 'Verified').length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!listing) return;
    setSubmitting(true);
    try {
      await onUploadDoc({
        listing,
        docType,
        refNumber: refNumber.trim(),
        issuingAuthority: issuingAuthority.trim(),
        file,
      });
      setRefNumber('');
      setFile(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Property Document & Land Title Vault"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-panel" style={{ maxWidth: 680 }}>
        <div className="modal-head">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <div>
              <h3>Property Document &amp; Land Title Vault</h3>
              <p className="text-xs text-[var(--muted)]">{listing.title}</p>
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Close
          </button>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3 text-xs">
          <div>
            <strong className="text-[var(--heading)]">Buyer Safety Status:</strong>{' '}
            {listing.titleVerified || verifiedCount > 0 ? (
              <span className="badge badge-ok" style={{ marginBottom: 0 }}>
                Verified Title ({verifiedCount} Approved)
              </span>
            ) : (
              <span className="badge badge-warn" style={{ marginBottom: 0 }}>
                Awaiting Title Verification
              </span>
            )}
          </div>
          <span className="text-[var(--muted)]">
            Private document scans are restricted to Admin &amp; uploading Agent.
          </span>
        </div>

        {canUpload && (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="mb-4 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3.5"
          >
            <h4 className="mb-2.5 flex items-center gap-1.5 text-sm font-extrabold text-[var(--heading)]">
              <UploadCloud className="h-4 w-4 text-[var(--orange)]" aria-hidden="true" />
              Upload Title Document
            </h4>
            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="vaultDocType">Document Type</label>
                <select
                  id="vaultDocType"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as TitleDocType)}
                >
                  {DOC_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="vaultRef">Certificate / File Ref No.</label>
                <input
                  id="vaultRef"
                  type="text"
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder="e.g. BO/MAID/COFO/2024/118"
                />
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="vaultAuth">Issuing Authority</label>
                <input
                  id="vaultAuth"
                  type="text"
                  value={issuingAuthority}
                  onChange={(e) => setIssuingAuthority(e.target.value)}
                  placeholder="Borno State Ministry of Lands"
                />
              </div>
              <div className="form-group">
                <label htmlFor="vaultFile">Scan / PDF File (Image or PDF)</label>
                <input
                  id="vaultFile"
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-orange btn-sm" disabled={submitting}>
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              {submitting ? 'Uploading...' : isAdmin ? 'Add & Save Title Document' : 'Submit for Admin Verification'}
            </button>
          </form>
        )}

        <div className="space-y-2.5">
          <h4 className="text-sm font-extrabold text-[var(--heading)]">
            Vault Documents ({listingDocs.length})
          </h4>
          {listingDocs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--muted)]">
              No title documents uploaded for this listing yet.
            </div>
          ) : (
            listingDocs.map((docItem) => {
              const previewSrc = docItem.fileUrl || docItem.fileData;
              return (
                <div
                  key={docItem.id}
                  className="rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="text-sm text-[var(--heading)]">{docItem.docType}</strong>
                        <span
                          className={`badge ${
                            docItem.status === 'Verified'
                              ? 'badge-ok'
                              : docItem.status === 'Rejected'
                                ? 'badge-sold'
                                : 'badge-warn'
                          }`}
                          style={{ marginBottom: 0 }}
                        >
                          {docItem.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[var(--muted)]">
                        Ref: <code>{docItem.refNumber || 'Not provided'}</code> &bull; Authority:{' '}
                        {docItem.issuingAuthority || '—'}
                      </p>
                      <p className="text-[11px] text-[var(--muted)]">
                        File: {docItem.fileName} &bull; Uploaded by {docItem.uploadedByRole} ({docItem.time})
                      </p>
                      {docItem.reviewNote && (
                        <p className="mt-1 rounded bg-[var(--surface-sub)] px-2 py-1 text-[11px] text-[var(--ink)]">
                          <strong>Admin Note:</strong> {docItem.reviewNote}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {previewSrc && (
                        <a
                          href={previewSrc}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-outline btn-sm"
                        >
                          Open File
                        </a>
                      )}
                      {(isAdmin || docItem.status === 'Pending') && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => void onDeleteDoc(docItem)}
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--divider)] pt-2">
                      <input
                        type="text"
                        placeholder="Optional verification note..."
                        value={reviewNotes[docItem.id] ?? docItem.reviewNote ?? ''}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({ ...prev, [docItem.id]: e.target.value }))
                        }
                        className="flex-1 rounded-md border border-[var(--border)] bg-[var(--surface-sub)] px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        onClick={() =>
                          void onReviewDoc(
                            docItem,
                            'Verified',
                            reviewNotes[docItem.id] ?? 'Verified by Yasheikh Express Admin.'
                          )
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Verify Title
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() =>
                          void onReviewDoc(
                            docItem,
                            'Rejected',
                            reviewNotes[docItem.id] ?? 'Document requires resubmission.'
                          )
                        }
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
