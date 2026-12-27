import { lazy, Suspense, useEffect } from 'react';
import { User } from 'firebase/auth';
import { Listing } from '../types/marketplace.ts';

const AiChatTab = lazy(() =>
  import('./tools/AiChatTab.tsx').then((m) => ({ default: m.AiChatTab }))
);
const VoiceAndTranscribeTab = lazy(() =>
  import('./tools/VoiceAndTranscribeTab.tsx').then((m) => ({
    default: m.VoiceAndTranscribeTab,
  }))
);
const VisionDocsMatchTab = lazy(() =>
  import('./tools/VisionDocsMatchTab.tsx').then((m) => ({
    default: m.VisionDocsMatchTab,
  }))
);
const GenieWorldTab = lazy(() =>
  import('./tools/GenieWorldTab.tsx').then((m) => ({
    default: m.GenieWorldTab,
  }))
);
const InteractiveMapTab = lazy(() =>
  import('./tools/InteractiveMapTab.tsx').then((m) => ({
    default: m.InteractiveMapTab,
  }))
);
const WorkspaceHubTab = lazy(() =>
  import('./tools/WorkspaceHubTab.tsx').then((m) => ({
    default: m.WorkspaceHubTab,
  }))
);

export type SmartToolTab =
  | 'chat'
  | 'voice'
  | 'vision'
  | 'genie'
  | 'maps'
  | 'workspace';

export function SmartToolsDrawer({
  open,
  activeTab,
  onSelectTab,
  onClose,
  listings,
  userCoords,
  onRequestGps,
  onSelectListing,
  user,
  accessToken,
  isCheckingAuth,
  onGoogleSignIn,
  onAuthExpired,
  onToast,
  allowedTabs,
}: {
  open: boolean;
  activeTab: SmartToolTab;
  onSelectTab: (tab: SmartToolTab) => void;
  onClose: () => void;
  listings: Listing[];
  userCoords: { lat: number; lng: number } | null;
  onRequestGps: () => void;
  onSelectListing: (id: string) => void;
  user: User | null;
  accessToken: string | null;
  isCheckingAuth: boolean;
  onGoogleSignIn: () => Promise<void>;
  onAuthExpired: () => void;
  onToast: (msg: string) => void;
  allowedTabs?: SmartToolTab[];
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const allTabs: Array<{ id: SmartToolTab; label: string }> = [
    { id: 'chat', label: 'AI Chat & Grounding' },
    { id: 'voice', label: 'Live Voice & Transcribe' },
    { id: 'vision', label: 'Vision, Docs & Match' },
    { id: 'genie', label: 'Genie 4 World Tour' },
    { id: 'maps', label: 'Interactive Maps' },
    { id: 'workspace', label: 'Google Workspace' },
  ];
  const tabs = allowedTabs ? allTabs.filter((t) => allowedTabs.includes(t.id)) : allTabs;
  const effectiveTab: SmartToolTab = tabs.some((t) => t.id === activeTab)
    ? activeTab
    : tabs[0]?.id || 'voice';
  const isVoiceOnly = tabs.length === 1 && tabs[0]?.id === 'voice';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(4, 23, 53, 0.58)',
        backdropFilter: 'blur(4px)',
        zIndex: 90,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Yasheikh Express Smart Tools"
        style={{
          width: 'min(760px, 100vw)',
          height: '100vh',
          background: 'var(--paper)',
          color: 'var(--ink)',
          borderLeft: '2.5px solid var(--orange)',
          boxShadow: '-18px 0 48px rgba(4, 23, 53, 0.34)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(110deg, #041735 0%, #0A3678 65%, #0F4696 100%)',
            color: '#FFFFFF',
            padding: '0.95rem 1.25rem',
            borderBottom: '3px solid #F37A16',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.08rem', letterSpacing: '0.02em' }}>
              {isVoiceOnly ? 'YASHEIKH EXPRESS LIVE VOICE' : 'YASHEIKH EXPRESS SMART TOOLS'}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#FDBA74', fontWeight: 600 }}>
              {isVoiceOnly
                ? 'Live Voice Assistant & Audio Transcription'
                : 'AI Assistant, Live Voice, Maps, Virtual Worlds & Google Workspace'}
            </div>
          </div>
          <button type="button" className="btn btn-orange btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div
          style={{
            background: 'var(--card)',
            padding: '0.7rem 1.1rem',
            borderBottom: '1px solid var(--border-soft)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.4rem',
          }}
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tab-btn ${effectiveTab === t.id ? 'active' : ''}`}
              onClick={() => onSelectTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
          <Suspense
            fallback={
              <div className="py-10 text-center text-xs font-semibold text-[var(--muted)]">
                Loading tool…
              </div>
            }
          >
            {effectiveTab === 'chat' && (
              <AiChatTab userCoords={userCoords} onRequestGps={onRequestGps} />
            )}
            {effectiveTab === 'voice' && <VoiceAndTranscribeTab />}
            {effectiveTab === 'vision' && (
              <VisionDocsMatchTab listings={listings} onSelectListing={onSelectListing} />
            )}
            {effectiveTab === 'genie' && <GenieWorldTab />}
            {effectiveTab === 'maps' && (
              <InteractiveMapTab listings={listings} userCoords={userCoords} />
            )}
            {effectiveTab === 'workspace' && (
              <WorkspaceHubTab
                user={user}
                accessToken={accessToken}
                isCheckingAuth={isCheckingAuth}
                onGoogleSignIn={onGoogleSignIn}
                onAuthExpired={onAuthExpired}
                onToast={onToast}
              />
            )}
          </Suspense>
        </div>
      </aside>
    </div>
  );
}
