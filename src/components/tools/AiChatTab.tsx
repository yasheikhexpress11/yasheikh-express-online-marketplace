import React, { useState } from 'react';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  sources?: Array<{ url: string; title?: string }>;
  places?: Array<{ name?: string; url: string; reviewSnippets?: unknown[] }>;
}

export function AiChatTab({
  userCoords,
  onRequestGps,
}: {
  userCoords: { lat: number; lng: number } | null;
  onRequestGps: () => void;
}) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [groundingMode, setGroundingMode] = useState<'none' | 'search' | 'maps'>('none');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendPrompt(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const nextHistory = turns.map((t) => ({ role: t.role, text: t.text }));
    setTurns((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          history: nextHistory,
          groundingMode,
          latitude: userCoords?.lat,
          longitude: userCoords?.lng,
        }),
      });
      const data = (await res.json()) as {
        text?: string;
        sources?: Array<{ url: string; title?: string }>;
        places?: Array<{ name?: string; url: string; reviewSnippets?: unknown[] }>;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.text || 'No response generated.',
          sources: data.sources,
          places: data.places,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-3">
        <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: '0.5rem' }}>
          Ask about Maiduguri neighborhoods (Old &amp; New GRA, Polo, Pompomari, Bulumkutu), installments, valuations, or toggle live Search / Maps grounding.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
          <button
            type="button"
            className={`tab-btn ${groundingMode === 'none' ? 'active' : ''}`}
            onClick={() => setGroundingMode('none')}
          >
            Standard AI Chat
          </button>
          <button
            type="button"
            className={`tab-btn ${groundingMode === 'search' ? 'active' : ''}`}
            onClick={() => setGroundingMode('search')}
          >
            Google Search Grounding
          </button>
          <button
            type="button"
            className={`tab-btn ${groundingMode === 'maps' ? 'active' : ''}`}
            onClick={() => setGroundingMode('maps')}
          >
            Google Maps Grounding
          </button>
          {groundingMode === 'maps' && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onRequestGps}
            >
              {userCoords
                ? `GPS: ${userCoords.lat.toFixed(3)}, ${userCoords.lng.toFixed(3)}`
                : 'Attach GPS Location'}
            </button>
          )}
        </div>
      </div>

      <div className="chat-box" style={{ height: 310 }}>
        {turns.length === 0 ? (
          <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
            Start a conversation with the Yasheikh Express Gemini Assistant. Try asking:
            <br />• &ldquo;Compare Old GRA vs Pompomari for family houses in Maiduguri.&rdquo;
            <br />• &ldquo;How do installment payments work with Opay 8107041096 or Moniepoint Business 3007918111?&rdquo;
            <br />• (Maps mode) &ldquo;Schools and hospitals near Polo, Maiduguri.&rdquo;
          </div>
        ) : (
          turns.map((turn, idx) => (
            <div
              key={idx}
              className={`chat-msg ${turn.role === 'assistant' ? 'admin-reply' : ''}`}
            >
              <div className="chat-meta">
                {turn.role === 'user' ? 'You' : 'Yasheikh Express AI'}
              </div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{turn.text}</div>

              {turn.sources && turn.sources.length > 0 && (
                <div style={{ marginTop: '0.5rem', borderTop: '1px solid var(--divider)', paddingTop: '0.4rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--heading)', marginBottom: '0.25rem' }}>
                    WEB SOURCES
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {turn.sources.map((s, sIdx) => (
                      <a
                        key={sIdx}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pill"
                        style={{ textDecoration: 'none' }}
                      >
                        {s.title || s.url}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {turn.places && turn.places.length > 0 && (
                <div style={{ marginTop: '0.5rem', borderTop: '1px solid var(--divider)', paddingTop: '0.4rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--heading)', marginBottom: '0.25rem' }}>
                    GOOGLE MAPS PLACES
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    {turn.places.map((p, pIdx) => (
                      <a
                        key={pIdx}
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: '0.82rem', color: 'var(--heading)', fontWeight: 700 }}
                      >
                        {p.name || 'View Place on Google Maps'} ↗
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
        {loading && (
          <div className="chat-msg admin-reply">
            <div className="chat-meta">Yasheikh Express AI</div>
            <div>Thinking...</div>
          </div>
        )}
      </div>

      {error && (
        <div
          className="status-banner status-banner-danger"
          style={{ marginBottom: '0.6rem' }}
        >
          {error}
        </div>
      )}

      <form onSubmit={sendPrompt} style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Yasheikh Express AI..."
          style={{
            flex: 1,
            padding: '0.5rem 0.7rem',
            border: '1.5px solid #CBD5E1',
            borderRadius: 6,
            fontSize: '0.88rem',
          }}
        />
        <button type="submit" className="btn btn-orange btn-sm" disabled={loading || !input.trim()}>
          {loading ? 'Sending...' : 'Send'}
        </button>
      </form>
    </div>
  );
}
