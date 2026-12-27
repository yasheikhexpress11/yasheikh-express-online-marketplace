import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';

type ServiceTab =
  | 'drive'
  | 'gmail'
  | 'calendar'
  | 'docs'
  | 'contacts'
  | 'forms'
  | 'tasks'
  | 'slides'
  | 'workspace_enterprise';

interface PendingAction {
  title: string;
  description: string;
  confirmLabel: string;
  run: () => Promise<void>;
}

function encodeBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function GoogleSignInButton({
  onClick,
  disabled,
  label = 'Sign in with Google',
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      className="gsi-material-button"
      onClick={onClick}
      disabled={disabled}
    >
      <div className="gsi-material-button-state" />
      <div className="gsi-material-button-content-wrapper">
        <div className="gsi-material-button-icon">
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            style={{ display: 'block' }}
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
            <path fill="none" d="M0 0h48v48H0z" />
          </svg>
        </div>
        <span className="gsi-material-button-contents">{label}</span>
      </div>
    </button>
  );
}

export function WorkspaceHubTab({
  user,
  accessToken,
  isCheckingAuth,
  onGoogleSignIn,
  onAuthExpired,
  onToast,
}: {
  user: User | null;
  accessToken: string | null;
  isCheckingAuth: boolean;
  onGoogleSignIn: () => Promise<void>;
  onAuthExpired: () => void;
  onToast: (msg: string) => void;
}) {
  const [activeService, setActiveService] = useState<ServiceTab>('drive');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Live service states (never mocked)
  const [driveFiles, setDriveFiles] = useState<
    Array<{ id: string; name: string; mimeType: string; webViewLink?: string }>
  >([]);
  const [newDriveTitle, setNewDriveTitle] = useState('Yasheikh Express Listing Summary.txt');
  const [newDriveBody, setNewDriveBody] = useState(
    'Verified marketplace record exported from Yasheikh Express Admin Room.'
  );

  const [gmailList, setGmailList] = useState<
    Array<{ id: string; subject: string; from: string; snippet: string }>
  >([]);
  const [mailTo, setMailTo] = useState('');
  const [mailSubject, setMailSubject] = useState('Yasheikh Express Marketplace Update');
  const [mailBody, setMailBody] = useState('');

  const [events, setEvents] = useState<
    Array<{ id: string; summary: string; start: string; hangoutLink?: string; htmlLink?: string }>
  >([]);
  const [evSummary, setEvSummary] = useState('Property Inspection — Maiduguri');
  const [evDateTime, setEvDateTime] = useState('');
  const [evLocation, setEvLocation] = useState('Old GRA, Maiduguri, Borno State');
  const [meetLink, setMeetLink] = useState<string | null>(null);

  const [docTitle, setDocTitle] = useState('Yasheikh Express Sales Agreement');
  const [createdDoc, setCreatedDoc] = useState<{ id: string; title: string } | null>(null);
  const [lookupDocId, setLookupDocId] = useState('');
  const [loadedDocText, setLoadedDocText] = useState('');

  const [contacts, setContacts] = useState<
    Array<{ resourceName: string; name: string; email: string; phone: string }>
  >([]);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const [formTitle, setFormTitle] = useState('Yasheikh Express Buyer Inquiry Form');
  const [createdForm, setCreatedForm] = useState<{ id: string; uri: string } | null>(null);

  const [tasks, setTasks] = useState<Array<{ id: string; title: string; status: string }>>([]);
  const [taskTitle, setTaskTitle] = useState('');

  const [slideTitle, setSlideTitle] = useState('Yasheikh Express 40% Investment Deck');
  const [createdSlide, setCreatedSlide] = useState<{ id: string; title: string } | null>(null);

  async function wsFetch<T>(url: string, init?: RequestInit): Promise<T> {
    if (!accessToken) {
      throw new Error('Google Workspace sign-in is required.');
    }
    const res = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(init?.headers || {}),
      },
    });
    if (res.status === 401) {
      onAuthExpired();
      throw new Error('Your Google session expired. Please sign in with Google again.');
    }
    const data = (await res.json()) as T & { error?: { message?: string } };
    if (!res.ok) {
      throw new Error(data.error?.message || `Google API returned HTTP ${res.status}`);
    }
    return data;
  }

  async function loadServiceData(tab: ServiceTab) {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      if (tab === 'drive') {
        const res = await wsFetch<{
          files?: Array<{ id: string; name: string; mimeType: string; webViewLink?: string }>;
        }>(
          'https://www.googleapis.com/drive/v3/files?pageSize=12&fields=files(id,name,mimeType,webViewLink)&orderBy=modifiedTime%20desc'
        );
        setDriveFiles(res.files || []);
      } else if (tab === 'gmail') {
        const listRes = await wsFetch<{ messages?: Array<{ id: string }> }>(
          'https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=8'
        );
        const ids = listRes.messages || [];
        const details = await Promise.all(
          ids.map(async (m) => {
            const msg = await wsFetch<{
              id: string;
              snippet?: string;
              payload?: { headers?: Array<{ name: string; value: string }> };
            }>(
              `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(
                m.id
              )}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`
            );
            const headers = msg.payload?.headers || [];
            const subject =
              headers.find((h) => h.name === 'Subject')?.value || '(No Subject)';
            const from = headers.find((h) => h.name === 'From')?.value || 'Unknown';
            return { id: msg.id, subject, from, snippet: msg.snippet || '' };
          })
        );
        setGmailList(details);
      } else if (tab === 'calendar') {
        const nowIso = encodeURIComponent(new Date().toISOString());
        const res = await wsFetch<{
          items?: Array<{
            id: string;
            summary?: string;
            start?: { dateTime?: string; date?: string };
            hangoutLink?: string;
            htmlLink?: string;
          }>;
        }>(
          `https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=10&singleEvents=true&orderBy=startTime&timeMin=${nowIso}`
        );
        setEvents(
          (res.items || []).map((ev) => ({
            id: ev.id,
            summary: ev.summary || '(Untitled Event)',
            start: ev.start?.dateTime || ev.start?.date || '',
            hangoutLink: ev.hangoutLink,
            htmlLink: ev.htmlLink,
          }))
        );
      } else if (tab === 'contacts') {
        const res = await wsFetch<{
          connections?: Array<{
            resourceName: string;
            names?: Array<{ displayName?: string }>;
            emailAddresses?: Array<{ value?: string }>;
            phoneNumbers?: Array<{ value?: string }>;
          }>;
        }>(
          'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers&pageSize=15'
        );
        setContacts(
          (res.connections || []).map((c) => ({
            resourceName: c.resourceName,
            name: c.names?.[0]?.displayName || 'Unnamed Contact',
            email: c.emailAddresses?.[0]?.value || '',
            phone: c.phoneNumbers?.[0]?.value || '',
          }))
        );
      } else if (tab === 'tasks') {
        const res = await wsFetch<{
          items?: Array<{ id: string; title?: string; status?: string }>;
        }>('https://tasks.googleapis.com/tasks/v1/lists/@default/tasks?maxResults=15');
        setTasks(
          (res.items || []).map((t) => ({
            id: t.id,
            title: t.title || '(Untitled Task)',
            status: t.status || 'needsAction',
          }))
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (accessToken) {
      void loadServiceData(activeService);
    }
  }, [accessToken, activeService]);

  if (isCheckingAuth) {
    return <div className="status-banner">Checking Google account session...</div>;
  }

  if (!user || !accessToken) {
    return (
      <div className="clean-launch-box" style={{ textAlign: 'left', padding: '1.5rem' }}>
        <h3 style={{ color: 'var(--heading)', fontWeight: 800, marginBottom: '0.4rem' }}>
          Connect Google Workspace
        </h3>
        <p style={{ fontSize: '0.88rem', color: 'var(--muted)', marginBottom: '0.85rem' }}>
          Sign in with your Google account to access live <strong>Google Drive</strong>, <strong>Gmail</strong>, <strong>Google Calendar &amp; Meet</strong>, <strong>Google Docs</strong>, <strong>Contacts</strong>, <strong>Forms</strong>, <strong>Tasks</strong>, and <strong>Slides</strong> directly inside Yasheikh Express. Access tokens stay strictly in memory and clear on sign-out.
        </p>
        <GoogleSignInButton
          disabled={signingIn}
          onClick={async () => {
            setSigningIn(true);
            setError(null);
            try {
              await onGoogleSignIn();
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
            } finally {
              setSigningIn(false);
            }
          }}
        />
        {error && (
          <div className="status-banner status-banner-danger">
            {error}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.4rem',
          marginBottom: '0.65rem',
        }}
      >
        <span className="pill">Connected: {user.email}</span>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => void loadServiceData(activeService)}
        >
          Refresh
        </button>
      </div>

      <div className="admin-tabs">
        {(
          [
            ['drive', 'Drive'],
            ['gmail', 'Gmail'],
            ['calendar', 'Calendar & Meet'],
            ['docs', 'Docs'],
            ['contacts', 'Contacts'],
            ['forms', 'Forms'],
            ['tasks', 'Tasks'],
            ['slides', 'Slides'],
            ['workspace_enterprise', 'Keep & Chat'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`tab-btn ${activeService === key ? 'active' : ''}`}
            onClick={() => setActiveService(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div
          className="status-banner status-banner-danger"
          style={{ marginBottom: '0.7rem' }}
        >
          {error}
        </div>
      )}

      {loading && <div className="status-banner">Loading live Google Workspace data...</div>}

      {/* DRIVE */}
      {activeService === 'drive' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="ysx-card" style={{ padding: '0.9rem' }}>
            <div className="form-group">
              <label htmlFor="driveName">Create App File in Google Drive</label>
              <input
                id="driveName"
                value={newDriveTitle}
                onChange={(e) => setNewDriveTitle(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="driveContent">File Content</label>
              <textarea
                id="driveContent"
                value={newDriveBody}
                onChange={(e) => setNewDriveBody(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-orange btn-sm"
              onClick={() =>
                setPendingAction({
                  title: 'Save File to Google Drive',
                  description: `Create "${newDriveTitle}" inside your Google Drive?`,
                  confirmLabel: 'Create Drive File',
                  run: async () => {
                    const form = new FormData();
                    form.append(
                      'metadata',
                      new Blob(
                        [JSON.stringify({ name: newDriveTitle, mimeType: 'text/plain' })],
                        { type: 'application/json' }
                      )
                    );
                    form.append('file', new Blob([newDriveBody], { type: 'text/plain' }));
                    const res = await fetch(
                      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
                      {
                        method: 'POST',
                        headers: { Authorization: `Bearer ${accessToken}` },
                        body: form,
                      }
                    );
                    if (!res.ok) throw new Error(`Drive upload failed (${res.status})`);
                    onToast(`Saved "${newDriveTitle}" to Google Drive.`);
                    await loadServiceData('drive');
                  },
                })
              }
            >
              Save File to Drive
            </button>
          </div>

          <div className="chat-box" style={{ height: 220 }}>
            {driveFiles.length === 0 ? (
              <div style={{ color: 'var(--muted)' }}>No Drive files found in this account.</div>
            ) : (
              driveFiles.map((f) => (
                <div
                  key={f.id}
                  className="chat-msg"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}
                >
                  <div>
                    <strong>{f.name}</strong>
                    <div className="chat-meta">{f.mimeType}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    {f.webViewLink && (
                      <a
                        href={f.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline btn-sm"
                      >
                        Open
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() =>
                        setPendingAction({
                          title: 'Delete Google Drive File',
                          description: `Permanently delete "${f.name}" from Google Drive?`,
                          confirmLabel: 'Delete File',
                          run: async () => {
                            const res = await fetch(
                              `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(f.id)}`,
                              {
                                method: 'DELETE',
                                headers: { Authorization: `Bearer ${accessToken}` },
                              }
                            );
                            if (!res.ok) throw new Error(`Delete failed (${res.status})`);
                            onToast(`Deleted "${f.name}" from Drive.`);
                            await loadServiceData('drive');
                          },
                        })
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* GMAIL */}
      {activeService === 'gmail' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="ysx-card" style={{ padding: '0.9rem' }}>
            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="gmTo">Recipient Email</label>
                <input
                  id="gmTo"
                  type="email"
                  value={mailTo}
                  onChange={(e) => setMailTo(e.target.value)}
                  placeholder="buyer-or-agent@gmail.com"
                />
              </div>
              <div className="form-group">
                <label htmlFor="gmSub">Subject</label>
                <input
                  id="gmSub"
                  value={mailSubject}
                  onChange={(e) => setMailSubject(e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="gmBody">Message</label>
              <textarea
                id="gmBody"
                value={mailBody}
                onChange={(e) => setMailBody(e.target.value)}
                placeholder="Write a marketplace update, payment confirmation, or inspection schedule..."
              />
            </div>
            <button
              type="button"
              className="btn btn-orange btn-sm"
              disabled={!mailTo.trim() || !mailBody.trim()}
              onClick={() =>
                setPendingAction({
                  title: 'Send Email via Gmail',
                  description: `Send email "${mailSubject}" to ${mailTo}?`,
                  confirmLabel: 'Send Email',
                  run: async () => {
                    const mime = `To: ${mailTo.trim()}\r\nSubject: ${mailSubject.trim()}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${mailBody.trim()}`;
                    await wsFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ raw: encodeBase64Url(mime) }),
                    });
                    setMailBody('');
                    onToast(`Email sent to ${mailTo}.`);
                    await loadServiceData('gmail');
                  },
                })
              }
            >
              Send Gmail
            </button>
          </div>

          <div className="chat-box" style={{ height: 220 }}>
            {gmailList.length === 0 ? (
              <div style={{ color: 'var(--muted)' }}>No recent Gmail messages loaded.</div>
            ) : (
              gmailList.map((m) => (
                <div key={m.id} className="chat-msg">
                  <div className="chat-meta">{m.from}</div>
                  <strong>{m.subject}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{m.snippet}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CALENDAR & MEET */}
      {activeService === 'calendar' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="ysx-card" style={{ padding: '0.9rem' }}>
            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="calTitle">Inspection / Meeting Title</label>
                <input
                  id="calTitle"
                  value={evSummary}
                  onChange={(e) => setEvSummary(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="calStart">Start Date &amp; Time</label>
                <input
                  id="calStart"
                  type="datetime-local"
                  value={evDateTime}
                  onChange={(e) => setEvDateTime(e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="calLoc">Maiduguri / Borno Location</label>
              <input
                id="calLoc"
                value={evLocation}
                onChange={(e) => setEvLocation(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-orange btn-sm"
                disabled={!evSummary.trim() || !evDateTime}
                onClick={() =>
                  setPendingAction({
                    title: 'Schedule Inspection on Google Calendar',
                    description: `Create event "${evSummary}" at ${evLocation} on ${evDateTime}?`,
                    confirmLabel: 'Create Event',
                    run: async () => {
                      const startIso = new Date(evDateTime).toISOString();
                      const endIso = new Date(
                        new Date(evDateTime).getTime() + 60 * 60 * 1000
                      ).toISOString();
                      await wsFetch(
                        'https://www.googleapis.com/calendar/v3/calendars/primary/events',
                        {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            summary: evSummary,
                            location: evLocation,
                            start: { dateTime: startIso },
                            end: { dateTime: endIso },
                          }),
                        }
                      );
                      onToast('Inspection event scheduled on Google Calendar.');
                      await loadServiceData('calendar');
                    },
                  })
                }
              >
                Create Calendar Event
              </button>
              <button
                type="button"
                className="btn btn-navy btn-sm"
                onClick={() =>
                  setPendingAction({
                    title: 'Create Instant Google Meet Room',
                    description:
                      'Provision a new Google Meet conference space for a buyer/investor call?',
                    confirmLabel: 'Create Meet Space',
                    run: async () => {
                      const res = await wsFetch<{ meetingUri?: string }>(
                        'https://meet.googleapis.com/v2/spaces',
                        {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({}),
                        }
                      );
                      setMeetLink(res.meetingUri || null);
                      onToast('Google Meet link created.');
                    },
                  })
                }
              >
                Create Instant Google Meet
              </button>
            </div>
            {meetLink && (
              <div className="status-banner">
                <strong>Google Meet Link:</strong>{' '}
                <a href={meetLink} target="_blank" rel="noopener noreferrer">
                  {meetLink}
                </a>
              </div>
            )}
          </div>

          <div className="chat-box" style={{ height: 200 }}>
            {events.length === 0 ? (
              <div style={{ color: 'var(--muted)' }}>No upcoming Google Calendar events.</div>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="chat-msg">
                  <div className="chat-meta">{ev.start}</div>
                  <strong>{ev.summary}</strong>
                  {ev.htmlLink && (
                    <div>
                      <a href={ev.htmlLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.78rem' }}>
                        Open in Calendar ↗
                      </a>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* DOCS */}
      {activeService === 'docs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="ysx-card" style={{ padding: '0.9rem' }}>
            <div className="form-group">
              <label htmlFor="docNewTitle">New Google Doc Title</label>
              <input
                id="docNewTitle"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-orange btn-sm"
              onClick={() =>
                setPendingAction({
                  title: 'Create Google Doc',
                  description: `Create blank Google Doc titled "${docTitle}"?`,
                  confirmLabel: 'Create Doc',
                  run: async () => {
                    const res = await wsFetch<{ documentId: string; title: string }>(
                      'https://docs.googleapis.com/v1/documents',
                      {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ title: docTitle }),
                      }
                    );
                    setCreatedDoc({ id: res.documentId, title: res.title });
                    onToast(`Google Doc "${res.title}" created.`);
                  },
                })
              }
            >
              Create Google Doc
            </button>
            {createdDoc && (
              <div className="status-banner">
                Created: <strong>{createdDoc.title}</strong> (ID: <code>{createdDoc.id}</code>) &bull;{' '}
                <a
                  href={`https://docs.google.com/document/d/${encodeURIComponent(createdDoc.id)}/edit`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Google Docs ↗
                </a>
              </div>
            )}
          </div>

          <div className="ysx-card" style={{ padding: '0.9rem' }}>
            <div className="form-group">
              <label htmlFor="docReadId">Read Existing Google Doc by Document ID</label>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <input
                  id="docReadId"
                  value={lookupDocId}
                  onChange={(e) => setLookupDocId(e.target.value)}
                  placeholder="Paste Google Doc ID..."
                />
                <button
                  type="button"
                  className="btn btn-navy btn-sm"
                  disabled={!lookupDocId.trim()}
                  onClick={async () => {
                    setError(null);
                    try {
                      const docData = await wsFetch<{
                        title?: string;
                        body?: {
                          content?: Array<{
                            paragraph?: {
                              elements?: Array<{ textRun?: { content?: string } }>;
                            };
                          }>;
                        };
                      }>(
                        `https://docs.googleapis.com/v1/documents/${encodeURIComponent(
                          lookupDocId.trim()
                        )}`
                      );
                      const text = (docData.body?.content || [])
                        .map((c) =>
                          (c.paragraph?.elements || [])
                            .map((el) => el.textRun?.content || '')
                            .join('')
                        )
                        .join('');
                      setLoadedDocText(`${docData.title || 'Untitled'}\n\n${text}`);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : String(err));
                    }
                  }}
                >
                  Load Doc
                </button>
              </div>
            </div>
            {loadedDocText && (
              <pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.82rem', background: 'var(--surface-sub)', color: 'var(--ink)', border: '1px solid var(--border-soft)', padding: '0.65rem', borderRadius: 6 }}>
                {loadedDocText}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* CONTACTS */}
      {activeService === 'contacts' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="ysx-card" style={{ padding: '0.9rem' }}>
            <div className="grid-3">
              <div className="form-group">
                <label htmlFor="cName">Name</label>
                <input id="cName" value={contactName} onChange={(e) => setContactName(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="cEmail">Email</label>
                <input id="cEmail" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="cPhone">Phone</label>
                <input id="cPhone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
              </div>
            </div>
            <button
              type="button"
              className="btn btn-orange btn-sm"
              disabled={!contactName.trim()}
              onClick={() =>
                setPendingAction({
                  title: 'Add Google Contact',
                  description: `Save ${contactName} to your Google Contacts?`,
                  confirmLabel: 'Save Contact',
                  run: async () => {
                    await wsFetch('https://people.googleapis.com/v1/people:createContact', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        names: [{ givenName: contactName.trim() }],
                        emailAddresses: contactEmail.trim()
                          ? [{ value: contactEmail.trim() }]
                          : [],
                        phoneNumbers: contactPhone.trim()
                          ? [{ value: contactPhone.trim() }]
                          : [],
                      }),
                    });
                    setContactName('');
                    setContactEmail('');
                    setContactPhone('');
                    onToast('Contact saved to Google Contacts.');
                    await loadServiceData('contacts');
                  },
                })
              }
            >
              Add to Google Contacts
            </button>
          </div>
          <div className="chat-box" style={{ height: 200 }}>
            {contacts.length === 0 ? (
              <div style={{ color: 'var(--muted)' }}>No contacts returned for this account.</div>
            ) : (
              contacts.map((c) => (
                <div key={c.resourceName} className="chat-msg">
                  <strong>{c.name}</strong>
                  <div className="chat-meta">
                    {c.email || 'No email'} &bull; {c.phone || 'No phone'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* FORMS */}
      {activeService === 'forms' && (
        <div className="ysx-card" style={{ padding: '0.9rem' }}>
          <div className="form-group">
            <label htmlFor="fTitle">New Google Form Title</label>
            <input id="fTitle" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} />
          </div>
          <button
            type="button"
            className="btn btn-orange btn-sm"
            onClick={() =>
              setPendingAction({
                title: 'Create Google Form',
                description: `Create Google Form "${formTitle}"?`,
                confirmLabel: 'Create Form',
                run: async () => {
                  const res = await wsFetch<{ formId: string; responderUri: string }>(
                    'https://forms.googleapis.com/v1/forms',
                    {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ info: { title: formTitle } }),
                    }
                  );
                  setCreatedForm({ id: res.formId, uri: res.responderUri });
                  onToast('Google Form created.');
                },
              })
            }
          >
            Create Intake Form
          </button>
          {createdForm && (
            <div className="status-banner">
              Form ID: <code>{createdForm.id}</code> &bull;{' '}
              <a href={createdForm.uri} target="_blank" rel="noopener noreferrer">
                Open Responder Link ↗
              </a>
            </div>
          )}
        </div>
      )}

      {/* TASKS */}
      {activeService === 'tasks' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="New Yasheikh Express follow-up task..."
              style={{ flex: 1, padding: '0.5rem', border: '1.5px solid #CBD5E1', borderRadius: 6 }}
            />
            <button
              type="button"
              className="btn btn-orange btn-sm"
              disabled={!taskTitle.trim()}
              onClick={() =>
                setPendingAction({
                  title: 'Add Google Task',
                  description: `Add task "${taskTitle}" to your default Google Tasks list?`,
                  confirmLabel: 'Add Task',
                  run: async () => {
                    await wsFetch('https://tasks.googleapis.com/tasks/v1/lists/@default/tasks', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ title: taskTitle.trim() }),
                    });
                    setTaskTitle('');
                    onToast('Task added to Google Tasks.');
                    await loadServiceData('tasks');
                  },
                })
              }
            >
              Add Task
            </button>
          </div>
          <div className="chat-box" style={{ height: 210 }}>
            {tasks.length === 0 ? (
              <div style={{ color: 'var(--muted)' }}>No tasks found.</div>
            ) : (
              tasks.map((t) => (
                <div key={t.id} className="chat-msg">
                  <strong>{t.title}</strong>
                  <div className="chat-meta">{t.status}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SLIDES */}
      {activeService === 'slides' && (
        <div className="ysx-card" style={{ padding: '0.9rem' }}>
          <div className="form-group">
            <label htmlFor="sTitle">New Google Slides Presentation Title</label>
            <input id="sTitle" value={slideTitle} onChange={(e) => setSlideTitle(e.target.value)} />
          </div>
          <button
            type="button"
            className="btn btn-orange btn-sm"
            onClick={() =>
              setPendingAction({
                title: 'Create Google Slides Deck',
                description: `Create presentation "${slideTitle}" in your Google account?`,
                confirmLabel: 'Create Presentation',
                run: async () => {
                  const res = await wsFetch<{ presentationId: string; title: string }>(
                    'https://slides.googleapis.com/v1/presentations',
                    {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ title: slideTitle }),
                    }
                  );
                  setCreatedSlide({ id: res.presentationId, title: res.title });
                  onToast('Google Slides presentation created.');
                },
              })
            }
          >
            Create Presentation
          </button>
          {createdSlide && (
            <div className="status-banner">
              Deck: <strong>{createdSlide.title}</strong> &bull;{' '}
              <a
                href={`https://docs.google.com/presentation/d/${encodeURIComponent(createdSlide.id)}/edit`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Google Slides ↗
              </a>
            </div>
          )}
        </div>
      )}

      {/* KEEP & CHAT WORKSPACE PREREQUISITE */}
      {activeService === 'workspace_enterprise' && (
        <div className="ysx-card" style={{ padding: '1rem' }}>
          <h4 style={{ color: 'var(--heading)', fontWeight: 800, marginBottom: '0.4rem' }}>
            Google Keep &amp; Google Chat (Workspace Organization Accounts)
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: '0.5rem' }}>
            The official <strong>Google Keep API</strong> (<code>notes</code>) and <strong>Google Chat API</strong> (<code>chat.spaces</code>) are restricted by Google to Google Workspace Business / Enterprise organization accounts and are unsupported on consumer <code>@gmail.com</code> addresses.
          </p>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
            Use the built-in <strong>Chat Admin</strong> bubble on the main page for instant buyer/Admin messaging, or sign in with a Google Workspace Business domain once configured in Google Cloud Console.
          </p>
        </div>
      )}

      {/* EXPLICIT CONFIRMATION MODAL FOR ALL MUTATING WORKSPACE ACTIONS */}
      {pendingAction && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel" style={{ maxWidth: 440 }}>
            <div className="modal-head">
              <h3>{pendingAction.title}</h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setPendingAction(null)}
              >
                Cancel
              </button>
            </div>
            <p style={{ fontSize: '0.88rem', marginBottom: '1rem' }}>
              {pendingAction.description}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setPendingAction(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-orange btn-sm"
                onClick={async () => {
                  const act = pendingAction;
                  setPendingAction(null);
                  setError(null);
                  try {
                    await act.run();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : String(err));
                  }
                }}
              >
                {pendingAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
