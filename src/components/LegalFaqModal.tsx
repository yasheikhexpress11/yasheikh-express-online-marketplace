import React, { useEffect, useState } from 'react';
import { HelpCircle, ShieldCheck } from 'lucide-react';

export type LegalTab = 'terms' | 'privacy' | 'refund' | 'faq';

export function LegalFaqModal({
  open,
  initialTab = 'terms',
  onClose,
  labels,
}: {
  open: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
  labels?: {
    title: string;
    terms: string;
    privacy: string;
    refund: string;
    faq: string;
    close: string;
  };
}) {
  const [tab, setTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legalFaqTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 740 }}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <ShieldCheck size={18} aria-hidden="true" style={{ color: 'var(--orange)' }} />
            <h3 id="legalFaqTitle">
              {labels?.title || 'Terms, Privacy, 1% Fee Policy & FAQ'}
            </h3>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            {labels?.close || 'Close'}
          </button>
        </div>

        <div className="admin-tabs" role="tablist" aria-label="Policies and FAQ">
          {(
            [
              ['terms', labels?.terms || 'Terms of Service'],
              ['privacy', labels?.privacy || 'Privacy Policy'],
              ['refund', labels?.refund || 'Refund & 1% Fee'],
              ['faq', labels?.faq || 'FAQ & Safety'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`tab-btn ${tab === key ? 'active' : ''}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-3 text-sm leading-relaxed text-[var(--ink)]">
          {tab === 'terms' && (
            <>
              <h4 className="font-bold text-[var(--heading)]">Yasheikh Express Terms of Service</h4>
              <p>
                Yasheikh Express Online Marketplace connects buyers, sellers, tenants, landlords,
                and approved agents across Maiduguri and Borno State, Nigeria (including Old &amp;
                New GRA, Polo, Pompomari, Bulumkutu, and Galtimari).
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Authentic Listings Only:</strong> Only Admin and accepted, verified
                  agents may publish listings. Misleading prices, fake documents, or stolen items
                  are strictly prohibited and subject to immediate permanent removal.
                </li>
                <li>
                  <strong>Physical Inspection Required:</strong> For land, houses, rentals, and
                  vehicles, buyers are strongly advised to conduct an in-person inspection and verify
                  original title deeds (C of O, R of O, Sale Agreement, or Allocation papers) before
                  completing full payment.
                </li>
                <li>
                  <strong>Agent Conduct:</strong> Approved agents operate within their private
                  dashboards under Yasheikh Express supervision and must maintain truthful
                  communication with every client.
                </li>
                <li>
                  <strong>Governing Contact:</strong> Questions regarding these terms may be sent
                  to <strong>yasheikhexpress@gmail.com</strong> or{' '}
                  <strong>08107041096 / 09122772006</strong>.
                </li>
              </ul>
            </>
          )}

          {tab === 'privacy' && (
            <>
              <h4 className="font-bold text-[var(--heading)]">Privacy &amp; Data Protection Policy</h4>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Account Information:</strong> When you register or sign in with Google,
                  only your name, email, phone number (if supplied), and linked user ID are used to
                  manage marketplace access, favorites, and inquiries.
                </li>
                <li>
                  <strong>Strict Agent Dashboard Privacy:</strong> Each registered agent&apos;s
                  dashboard, listings management, client chats, inquiries, and activity log are
                  private to that approved agent and Admin only. Other agents and visitors cannot
                  view another agent&apos;s private dashboard.
                </li>
                <li>
                  <strong>Payment Receipts &amp; Files:</strong> Receipts uploaded for manual
                  Opay/Moniepoint transfers are restricted to the payer and Admin Room verification.
                </li>
                <li>
                  <strong>Live GPS Location:</strong> GPS is completely optional and only activates
                  when you click <strong>Connect Live GPS</strong>. Coordinates are used strictly to
                  center the Maiduguri map and show distances to listings.
                </li>
                <li>
                  <strong>Data Deletion:</strong> Users may delete their own chat messages at any
                  time, and Admin can permanently delete users, agents, payment notices, and
                  activity records upon request.
                </li>
              </ul>
            </>
          )}

          {tab === 'refund' && (
            <>
              <h4 className="font-bold text-[var(--heading)]">1% Marketplace Fee &amp; Refund Policy</h4>
              <div className="status-banner">
                <strong>Company Fee:</strong> Yasheikh Express charges a simple{' '}
                <strong>1% commission fee</strong> of the agreed product or property sale price
                when selling through our platform and approved agents.
              </div>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Verified Wallets:</strong> Official manual transfer wallets are{' '}
                  <strong>Opay: 8107041096</strong> and <strong>Moniepoint Business: 3007918111</strong> (GALTIMARI MUSTAPHA BUKAR).
                  Always upload your receipt notice so Admin can mark it <strong>Verified</strong>{' '}
                  and update your installment balance.
                </li>
                <li>
                  <strong>Installments (Pay in Parts):</strong> Every verified installment payment
                  is recorded against your agreed total target price and remaining balance.
                </li>
                <li>
                  <strong>Refunds &amp; Disputes:</strong> Duplicate transfers or failed online
                  transactions are refunded after bank verification within 3–7 business days.
                  Disputes regarding property or vehicle sales should be reported to Admin within
                  48 hours with your receipt number.
                </li>
                <li>
                  <strong>40% Investment Share:</strong> Equity terms, profit sharing, and exit
                  provisions are governed separately by written agreement signed with Founder{' '}
                  <strong>Mustapha Bukar Galtimari</strong>.
                </li>
              </ul>
            </>
          )}

          {tab === 'faq' && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 font-bold text-[var(--heading)]">
                <HelpCircle size={15} aria-hidden="true" style={{ color: 'var(--orange)' }} />
                Frequently Asked Questions &amp; Buyer Safety Guide
              </div>
              {[
                [
                  'How do I avoid scams when buying land or a house in Maiduguri?',
                  'Deal only through verified listings on Yasheikh Express, inspect the property in person with a trusted witness, confirm ownership documents with the Borno State land registry or local traditional leaders, and always obtain a printed Yasheikh Express receipt.',
                ],
                [
                  'How do I become an approved agent?',
                  'Click Apply as Agent, sign in with Google first so your private dashboard links automatically, submit your details and operating area, and wait for Admin approval.',
                ],
                [
                  'Can other agents see my dashboard or client chats?',
                  'No. Every agent dashboard and client conversation is strictly private to that agent and Admin Room.',
                ],
                [
                  'What happens if I send a wrong chat message?',
                  'Click the Delete button on your message to remove it permanently from the chat window.',
                ],
                [
                  'Can I pay in parts (installments)?',
                  'Yes. Use the Wallets & Installments form to log each payment to Opay 8107041096 or Moniepoint Business 3007918111 (GALTIMARI MUSTAPHA BUKAR) and upload your receipt. Admin tracks your verified total paid and remaining balance.',
                ],
              ].map(([q, a]) => (
                <div key={q} className="chat-msg">
                  <div className="font-bold text-[var(--heading)]">{q}</div>
                  <div className="mt-0.5 text-xs text-[var(--muted)]">{a}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
