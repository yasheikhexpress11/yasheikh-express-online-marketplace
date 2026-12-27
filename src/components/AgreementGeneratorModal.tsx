import { FileSignature, Printer, Save, Share2, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AgreementRecord, AgreementTemplateType, Listing } from '../types/marketplace.ts';

const TEMPLATES: AgreementTemplateType[] = [
  'Tenancy / Lease Agreement',
  'Land / Property Sale Agreement',
  'Payment Handover & 1% Fee Receipt',
];

function defaultTerms(type: AgreementTemplateType): string {
  if (type === 'Tenancy / Lease Agreement') {
    return [
      '1. The Tenant agrees to use the premises strictly for lawful residential or agreed commercial purposes.',
      '2. Rent is payable in advance for the agreed cycle; renewal notice shall be given at least 30 days before expiry.',
      '3. The Tenant shall maintain the property in good repair, ordinary wear and tear excepted, and settle utility bills promptly.',
      '4. The Landlord shall respect quiet enjoyment of the premises during the tenancy term.',
      '5. Any dispute shall first be mediated through Yasheikh Express Admin before legal action under Borno State law.',
    ].join('\n');
  }
  if (type === 'Land / Property Sale Agreement') {
    return [
      '1. The Seller warrants lawful ownership and full right to sell the property free of undisclosed encumbrances.',
      '2. Ownership and title documents (C of O / R of O / Deed of Assignment / Survey Plan) shall be handed over upon full payment.',
      '3. For installment plans, late or missed payments beyond 30 days will be reviewed with Yasheikh Express mediation.',
      '4. Both parties acknowledge Yasheikh Express Marketplace facilitation and the agreed 1% agency/commission fee.',
      '5. This agreement is executed in good faith in Maiduguri, Borno State, Nigeria.',
    ].join('\n');
  }
  return [
    '1. This document serves as official acknowledgment of payment received toward the referenced property or asset.',
    '2. Yasheikh Express facilitation fee (1%) is transparently recorded above alongside net balance remaining.',
    '3. Keep this printed receipt together with your bank/Opay/Moniepoint transfer reference for final handover.',
  ].join('\n');
}

interface AgreementGeneratorModalProps {
  open: boolean;
  initialListing?: Listing | null;
  savedAgreements: AgreementRecord[];
  isAdmin: boolean;
  onClose: () => void;
  onSaveAgreement: (record: Omit<AgreementRecord, 'id' | 'time'>) => Promise<void>;
  onDeleteAgreement: (id: string) => Promise<void>;
  currentUid: string;
  currentRole: 'Admin' | 'Agent';
}

export function AgreementGeneratorModal({
  open,
  initialListing,
  savedAgreements,
  isAdmin,
  onClose,
  onSaveAgreement,
  onDeleteAgreement,
  currentUid,
  currentRole,
}: AgreementGeneratorModalProps) {
  const [templateType, setTemplateType] = useState<AgreementTemplateType>('Land / Property Sale Agreement');
  const [refCode, setRefCode] = useState(() => `YSX-AGR-${Date.now().toString().slice(-6)}`);
  const [propertyTitle, setPropertyTitle] = useState('');
  const [propertyLocation, setPropertyLocation] = useState('Maiduguri, Borno State');
  const [sellerName, setSellerName] = useState('Mustapha Bukar Galtimari / Yasheikh Express');
  const [sellerPhone, setSellerPhone] = useState('08107041096');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [grossAmount, setGrossAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [cautionFee, setCautionFee] = useState('0');
  const [commissionRatePct, setCommissionRatePct] = useState('1');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');
  const [rentCycle, setRentCycle] = useState<'Monthly' | 'Annual'>('Annual');
  const [titleRef, setTitleRef] = useState('');
  const [terms, setTerms] = useState(() => defaultTerms('Land / Property Sale Agreement'));
  const [activeView, setActiveView] = useState<'builder' | 'saved'>('builder');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !initialListing) return;
    setPropertyTitle(initialListing.title);
    setPropertyLocation(initialListing.location);
    const numeric = Number(String(initialListing.price || '').replace(/[^0-9.]/g, '')) || 0;
    setGrossAmount(numeric > 0 ? String(numeric) : '');
    setPaidAmount(numeric > 0 ? String(numeric) : '');
    setTitleRef(initialListing.titleDocSummary || '');
    const isRent = initialListing.category.toLowerCase().includes('rent');
    const nextType: AgreementTemplateType = isRent
      ? 'Tenancy / Lease Agreement'
      : 'Land / Property Sale Agreement';
    setTemplateType(nextType);
    setTerms(defaultTerms(nextType));
  }, [open, initialListing]);

  if (!open) return null;

  const grossNum = Math.max(0, Number(grossAmount) || 0);
  const paidNum = Math.max(0, Number(paidAmount) || 0);
  const cautionNum = Math.max(0, Number(cautionFee) || 0);
  const rateNum = Math.max(0, Math.min(25, Number(commissionRatePct) || 0));
  const commissionNum = Math.round((grossNum * rateNum) / 100);
  const balanceNum = Math.max(0, grossNum - paidNum);

  async function handleSave() {
    if (!propertyTitle.trim() || !buyerName.trim()) return;
    setSaving(true);
    try {
      await onSaveAgreement({
        templateType,
        refCode: refCode.trim() || `YSX-AGR-${Date.now().toString().slice(-6)}`,
        listingId: initialListing?.id,
        propertyTitle: propertyTitle.trim(),
        propertyLocation: propertyLocation.trim(),
        sellerName: sellerName.trim(),
        sellerPhone: sellerPhone.trim(),
        buyerName: buyerName.trim(),
        buyerPhone: buyerPhone.trim(),
        grossAmountNgn: grossNum,
        commissionRatePct: rateNum,
        commissionAmountNgn: commissionNum,
        paidAmountNgn: paidNum,
        cautionFeeNgn: cautionNum,
        startDate,
        endDate: endDate || undefined,
        rentCycle: templateType === 'Tenancy / Lease Agreement' ? rentCycle : undefined,
        titleRef: titleRef.trim() || undefined,
        terms: terms.trim(),
        createdByUid: currentUid,
        createdByRole: currentRole,
      });
      setRefCode(`YSX-AGR-${Date.now().toString().slice(-6)}`);
    } finally {
      setSaving(false);
    }
  }

  function loadSaved(rec: AgreementRecord) {
    setTemplateType(rec.templateType);
    setRefCode(rec.refCode);
    setPropertyTitle(rec.propertyTitle);
    setPropertyLocation(rec.propertyLocation);
    setSellerName(rec.sellerName);
    setSellerPhone(rec.sellerPhone);
    setBuyerName(rec.buyerName);
    setBuyerPhone(rec.buyerPhone);
    setGrossAmount(String(rec.grossAmountNgn));
    setPaidAmount(String(rec.paidAmountNgn));
    setCautionFee(String(rec.cautionFeeNgn || 0));
    setCommissionRatePct(String(rec.commissionRatePct));
    setStartDate(rec.startDate);
    setEndDate(rec.endDate || '');
    if (rec.rentCycle) setRentCycle(rec.rentCycle);
    setTitleRef(rec.titleRef || '');
    setTerms(rec.terms);
    setActiveView('builder');
  }

  const shareText = encodeURIComponent(
    `YASHEIKH EXPRESS — ${templateType}\nRef: ${refCode}\nProperty: ${propertyTitle} (${propertyLocation})\nBuyer/Tenant: ${buyerName}\nSeller/Landlord: ${sellerName}\nTotal: ₦${grossNum.toLocaleString('en-NG')}\nPaid: ₦${paidNum.toLocaleString('en-NG')}\nBalance: ₦${balanceNum.toLocaleString('en-NG')}\n${rateNum}% Fee: ₦${commissionNum.toLocaleString('en-NG')}`
  );

  return (
    <div
      className="modal-backdrop ysx-no-print-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Digital Tenancy and Sale Agreement Generator"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-panel" style={{ maxWidth: 880 }}>
        <div className="modal-head ysx-no-print">
          <div className="flex items-center gap-2">
            <FileSignature className="h-5 w-5 text-[var(--orange)]" aria-hidden="true" />
            <div>
              <h3>Digital Tenancy &amp; Sale Agreements</h3>
              <p className="text-xs text-[var(--muted)]">
                Auto-calculated 1% fee, printable contract &amp; handover receipt
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Close
          </button>
        </div>

        <div className="admin-tabs ysx-no-print">
          <button
            type="button"
            className={`tab-btn ${activeView === 'builder' ? 'active' : ''}`}
            onClick={() => setActiveView('builder')}
          >
            Agreement Builder &amp; Preview
          </button>
          <button
            type="button"
            className={`tab-btn ${activeView === 'saved' ? 'active' : ''}`}
            onClick={() => setActiveView('saved')}
          >
            Saved Agreements ({savedAgreements.length})
          </button>
        </div>

        {activeView === 'saved' ? (
          <div className="space-y-2.5 ysx-no-print">
            {savedAgreements.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--border)] p-5 text-center text-xs text-[var(--muted)]">
                No agreements saved yet. Build one and click <strong>Save to Records</strong>.
              </div>
            ) : (
              savedAgreements.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3 text-xs"
                >
                  <div>
                    <div className="font-extrabold text-[var(--heading)]">
                      {rec.templateType} — <code>{rec.refCode}</code>
                    </div>
                    <div className="text-[var(--muted)]">
                      {rec.propertyTitle} &bull; Buyer: {rec.buyerName} &bull; Total: ₦
                      {rec.grossAmountNgn.toLocaleString('en-NG')} ({rec.commissionRatePct}% Fee: ₦
                      {rec.commissionAmountNgn.toLocaleString('en-NG')})
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => loadSaved(rec)}>
                      Open &amp; Print
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => void onDeleteAgreement(rec.id)}
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
            <div className="ysx-no-print space-y-2">
              <div className="form-group">
                <label htmlFor="agrTemplate">Template Type</label>
                <select
                  id="agrTemplate"
                  value={templateType}
                  onChange={(e) => {
                    const next = e.target.value as AgreementTemplateType;
                    setTemplateType(next);
                    setTerms(defaultTerms(next));
                  }}
                >
                  {TEMPLATES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="agrRef">Reference Code</label>
                  <input id="agrRef" value={refCode} onChange={(e) => setRefCode(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="agrTitleRef">Title / C of O Ref (Opt.)</label>
                  <input
                    id="agrTitleRef"
                    value={titleRef}
                    onChange={(e) => setTitleRef(e.target.value)}
                    placeholder="BO/MAID/..."
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="agrProp">Property / Asset Title</label>
                <input
                  id="agrProp"
                  value={propertyTitle}
                  onChange={(e) => setPropertyTitle(e.target.value)}
                  placeholder="e.g. 2 Plots Land at Old GRA"
                />
              </div>
              <div className="form-group">
                <label htmlFor="agrLoc">Location / Address</label>
                <input
                  id="agrLoc"
                  value={propertyLocation}
                  onChange={(e) => setPropertyLocation(e.target.value)}
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="agrSeller">Seller / Landlord Name</label>
                  <input id="agrSeller" value={sellerName} onChange={(e) => setSellerName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="agrSellerPh">Seller Phone</label>
                  <input id="agrSellerPh" value={sellerPhone} onChange={(e) => setSellerPhone(e.target.value)} />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="agrBuyer">Buyer / Tenant Name</label>
                  <input
                    id="agrBuyer"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Full Legal Name"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="agrBuyerPh">Buyer Phone</label>
                  <input
                    id="agrBuyerPh"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="080..."
                  />
                </div>
              </div>
              <div className="grid-3">
                <div className="form-group">
                  <label htmlFor="agrGross">Total Price (₦)</label>
                  <input
                    id="agrGross"
                    type="number"
                    min={0}
                    value={grossAmount}
                    onChange={(e) => setGrossAmount(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="agrPaid">Amount Paid (₦)</label>
                  <input
                    id="agrPaid"
                    type="number"
                    min={0}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="agrFee">Fee (%)</label>
                  <input
                    id="agrFee"
                    type="number"
                    min={0}
                    max={25}
                    step={0.5}
                    value={commissionRatePct}
                    onChange={(e) => setCommissionRatePct(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="agrStart">Start / Date</label>
                  <input
                    id="agrStart"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="agrEnd">End / Renewal Date</label>
                  <input
                    id="agrEnd"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>
              {templateType === 'Tenancy / Lease Agreement' && (
                <div className="grid-2">
                  <div className="form-group">
                    <label htmlFor="agrCycle">Rent Cycle</label>
                    <select
                      id="agrCycle"
                      value={rentCycle}
                      onChange={(e) => setRentCycle(e.target.value as 'Monthly' | 'Annual')}
                    >
                      <option value="Annual">Annual</option>
                      <option value="Monthly">Monthly</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="agrCaution">Caution / Legal Fee (₦)</label>
                    <input
                      id="agrCaution"
                      type="number"
                      min={0}
                      value={cautionFee}
                      onChange={(e) => setCautionFee(e.target.value)}
                    />
                  </div>
                </div>
              )}
              <div className="form-group">
                <label htmlFor="agrTerms">Clauses &amp; Terms</label>
                <textarea
                  id="agrTerms"
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  style={{ minHeight: 92 }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  className="btn btn-orange btn-sm"
                  onClick={() => window.print()}
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  className="btn btn-navy btn-sm"
                  disabled={saving || !propertyTitle.trim() || !buyerName.trim()}
                  onClick={() => void handleSave()}
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  {saving ? 'Saving...' : 'Save to Records'}
                </button>
                <a
                  className="btn btn-outline btn-sm"
                  href={`https://wa.me/?text=${shareText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
              </div>
            </div>

            <div className="ysx-print-agreement text-xs leading-relaxed">
              <div className="flex items-start justify-between border-b-2 border-[#0A3678] pb-2.5">
                <div>
                  <div className="text-base font-black tracking-wide text-[#0A3678]">
                    YASHEIKH EXPRESS
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#D9680B]">
                    Maiduguri &amp; Borno State Online Marketplace
                  </div>
                </div>
                <div className="text-right text-[10px] text-slate-600">
                  <div>Ref: <strong>{refCode}</strong></div>
                  <div>Date: <strong>{startDate}</strong></div>
                </div>
              </div>

              <h4 className="my-2.5 text-center text-sm font-black uppercase tracking-wider text-[#0A3678]">
                {templateType}
              </h4>

              <div className="mb-2.5 grid grid-cols-2 gap-2 rounded border border-slate-300 bg-slate-50 p-2">
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    {templateType === 'Tenancy / Lease Agreement' ? 'Landlord / Owner' : 'Seller / Vendor'}
                  </div>
                  <div className="font-bold text-slate-900">{sellerName || '—'}</div>
                  <div className="text-slate-600">{sellerPhone || '—'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    {templateType === 'Tenancy / Lease Agreement' ? 'Tenant' : 'Buyer / Client'}
                  </div>
                  <div className="font-bold text-slate-900">{buyerName || '___________________'}</div>
                  <div className="text-slate-600">{buyerPhone || '—'}</div>
                </div>
              </div>

              <div className="mb-2.5 rounded border border-slate-300 p-2">
                <div><strong>Property / Asset:</strong> {propertyTitle || '—'}</div>
                <div><strong>Location:</strong> {propertyLocation || '—'}</div>
                {titleRef && <div><strong>Title / C of O Ref:</strong> {titleRef}</div>}
                {templateType === 'Tenancy / Lease Agreement' && (
                  <div>
                    <strong>Term:</strong> {rentCycle} ({startDate}
                    {endDate ? ` to ${endDate}` : ''})
                    {cautionNum > 0 && ` • Caution Fee: ₦${cautionNum.toLocaleString('en-NG')}`}
                  </div>
                )}
              </div>

              <table className="mb-2.5 w-full border-collapse text-[11px]">
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="py-1 font-semibold">Agreed Total Consideration</td>
                    <td className="py-1 text-right font-mono font-bold">
                      ₦{grossNum.toLocaleString('en-NG')}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1 font-semibold">Amount Paid / Acknowledged</td>
                    <td className="py-1 text-right font-mono font-bold text-emerald-700">
                      ₦{paidNum.toLocaleString('en-NG')}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1 font-semibold">Remaining Balance</td>
                    <td className="py-1 text-right font-mono font-bold text-[#D9680B]">
                      ₦{balanceNum.toLocaleString('en-NG')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">
                      Yasheikh Express Facilitation Fee ({rateNum}%)
                    </td>
                    <td className="py-1 text-right font-mono font-bold text-[#0A3678]">
                      ₦{commissionNum.toLocaleString('en-NG')}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="mb-4 whitespace-pre-wrap rounded bg-slate-50 p-2 text-[10.5px] text-slate-800">
                <div className="mb-1 font-bold uppercase text-[#0A3678]">Terms &amp; Conditions</div>
                {terms}
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 text-center text-[10px]">
                <div>
                  <div className="mb-1 h-7 border-b border-slate-600" />
                  <strong>{templateType === 'Tenancy / Lease Agreement' ? 'Landlord' : 'Seller'}</strong>
                </div>
                <div>
                  <div className="mb-1 h-7 border-b border-slate-600" />
                  <strong>{templateType === 'Tenancy / Lease Agreement' ? 'Tenant' : 'Buyer'}</strong>
                </div>
                <div>
                  <div className="mb-1 h-7 border-b border-slate-600" />
                  <strong>Witness / Admin</strong>
                </div>
              </div>
              <div className="mt-3 text-center text-[9.5px] text-slate-500">
                Yasheikh Express &bull; 08107041096, 09122772006 &bull; yasheikhexpress@gmail.com &bull; Opay: 8107041096 &bull; Moniepoint Business: 3007918111 (GALTIMARI MUSTAPHA BUKAR)
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
