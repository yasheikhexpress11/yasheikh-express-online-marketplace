import React, { useState } from 'react';
import { Bell, BellRing, CheckCheck, Trash2 } from 'lucide-react';
import { AppNotification } from '../types/marketplace.ts';
import { BrowserPushStatus } from '../lib/notifications.ts';

export function NotificationsModal({
  open,
  notifications,
  pushStatus,
  emailConfigured,
  onClose,
  onEnablePush,
  onMarkRead,
  onMarkAllRead,
  onDelete,
}: {
  open: boolean;
  notifications: AppNotification[];
  pushStatus: BrowserPushStatus;
  emailConfigured: boolean;
  onClose: () => void;
  onEnablePush: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDelete: (id: string) => void;
}) {
  const [filterCat, setFilterCat] = useState<string>('all');

  if (!open) return null;

  const filtered =
    filterCat === 'all'
      ? notifications
      : notifications.filter((n) => n.category === filterCat);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notificationsModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 600 }}>
        <div className="modal-head">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-[var(--orange)]" aria-hidden="true" />
            <h3 id="notificationsModalTitle">
              Notifications &amp; Alerts {unreadCount > 0 ? `(${unreadCount} unread)` : ''}
            </h3>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="status-banner mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <strong>Push Alerts:</strong>{' '}
            {pushStatus === 'granted'
              ? 'Enabled on this device'
              : pushStatus === 'denied'
              ? 'Blocked in browser settings'
              : pushStatus === 'unsupported'
              ? 'Not supported on this browser'
              : 'Off (click to enable)'}
            <br />
            <strong>Email Alerts:</strong>{' '}
            {emailConfigured
              ? 'Active (Resend connected)'
              : 'Ready — add RESEND_API_KEY in Settings → Secrets'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {pushStatus === 'default' && (
              <button
                type="button"
                className="btn btn-orange btn-sm"
                onClick={onEnablePush}
              >
                <BellRing size={12} aria-hidden="true" />
                Enable Push
              </button>
            )}
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-navy btn-sm"
                onClick={onMarkAllRead}
              >
                <CheckCheck size={12} aria-hidden="true" />
                Mark All Read
              </button>
            )}
          </div>
        </div>

        <div className="mb-3 flex flex-wrap gap-1.5">
          {[
            ['all', 'All'],
            ['alert', 'Listing Alerts'],
            ['payment', 'Payments'],
            ['agent', 'Agents'],
            ['chat', 'Chats'],
            ['rent', 'Rent'],
            ['token', 'Tokens'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`tab-btn ${filterCat === key ? 'active' : ''}`}
              onClick={() => setFilterCat(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--muted)]">
            No notifications yet. You will be alerted when listings match your alerts, payments are verified, agents are approved, rent is due, or new chats arrive.
          </p>
        ) : (
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {filtered.map((n) => (
              <div
                key={n.id}
                className={`rounded-lg border p-3 ${
                  n.read
                    ? 'border-[var(--border)] bg-[var(--card)]'
                    : 'border-[var(--orange)] bg-[var(--banner-bg)]'
                }`}
              >
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[0.72rem] text-[var(--muted)]">
                  <span className="font-bold uppercase tracking-wide">
                    {n.category} &bull; {n.time}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {!n.read && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ padding: '0.15rem 0.45rem', fontSize: '0.7rem' }}
                        onClick={() => onMarkRead(n.id)}
                      >
                        Mark Read
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{
                        padding: '0.15rem 0.4rem',
                        fontSize: '0.7rem',
                        borderColor: '#B91C1C',
                        color: '#B91C1C',
                      }}
                      aria-label="Delete notification"
                      onClick={() => onDelete(n.id)}
                    >
                      <Trash2 size={11} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="text-sm font-extrabold text-[var(--heading)]">
                  {n.title}
                </div>
                <p className="mt-0.5 text-xs text-[var(--ink)]">{n.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
