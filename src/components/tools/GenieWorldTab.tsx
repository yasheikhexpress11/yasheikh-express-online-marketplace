import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI } from '@google/genai';

const PRESET_WORLDS = [
  {
    label: 'Old GRA Estate Drive',
    prompt:
      'Continuous first-person POV slow car cruise along a wide paved tree-lined residential avenue in Maiduguri Old GRA at golden hour, passing gated sandstone villas and palm trees, subtle gravel road tire sound.',
  },
  {
    label: 'Polo Commercial Corridor',
    prompt:
      'Continuous first-person POV walking tour along a bright sunlit commercial boulevard with modern two-story showroom buildings and clean landscaped setbacks, gentle footsteps on concrete.',
  },
  {
    label: 'Modern Duplex Courtyard',
    prompt:
      'Continuous first-person POV walking straight through an open courtyard of a modern white and terracotta duplex compound into a sunlit arched veranda, soft footsteps.',
  },
];

type GenieHandle = {
  sendKey: (
    action: 'key_down' | 'key_up',
    input:
      | 'key_w'
      | 'key_a'
      | 'key_s'
      | 'key_d'
      | 'arrow_up'
      | 'arrow_down'
      | 'arrow_left'
      | 'arrow_right'
  ) => Promise<void>;
  steerWorld: (text: string) => Promise<void>;
  stop: () => Promise<void>;
};

export function GenieWorldTab() {
  const [worldPrompt, setWorldPrompt] = useState(PRESET_WORLDS[0].prompt);
  const [steerInput, setSteerInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'starting' | 'running'>('idle');
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const handleRef = useRef<GenieHandle | null>(null);
  const timerRef = useRef<number | null>(null);

  async function stopWorld() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const h = handleRef.current;
    handleRef.current = null;
    if (h) {
      await h.stop();
    }
    setStatus('idle');
  }

  useEffect(() => {
    return () => {
      void stopWorld();
    };
  }, []);

  useEffect(() => {
    if (status !== 'running') return;
    const keyMap: Record<
      string,
      'key_w' | 'key_a' | 'key_s' | 'key_d' | 'arrow_up' | 'arrow_down' | 'arrow_left' | 'arrow_right'
    > = {
      KeyW: 'key_w',
      KeyA: 'key_a',
      KeyS: 'key_s',
      KeyD: 'key_d',
      ArrowUp: 'arrow_up',
      ArrowDown: 'arrow_down',
      ArrowLeft: 'arrow_left',
      ArrowRight: 'arrow_right',
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const mapped = keyMap[e.code];
      if (mapped && handleRef.current) {
        void handleRef.current.sendKey('key_down', mapped);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = keyMap[e.code];
      if (mapped && handleRef.current) {
        void handleRef.current.sendKey('key_up', mapped);
      }
    };
    const onBlur = () => {
      if (!handleRef.current) return;
      (['key_w', 'key_a', 'key_s', 'key_d'] as const).forEach((k) => {
        void handleRef.current?.sendKey('key_up', k);
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [status]);

  async function launchWorld() {
    if (status !== 'idle') return;
    setError(null);
    setStatus('starting');
    setSecondsLeft(120);

    try {
      const res = await fetch('/api/genie/session', { method: 'POST' });
      const data = (await res.json()) as {
        interactionId?: string;
        authToken?: string;
        error?: string;
      };
      if (!res.ok || !data.interactionId || !data.authToken) {
        throw new Error(
          data.error ||
            'Could not create Genie 4 session. Note: Genie 4 requires a billing-enabled API key in Settings > Secrets.'
        );
      }

      const clientAi = new GoogleGenAI({
        apiKey: data.authToken,
        apiVersion: 'v1beta',
      });

      const session = await clientAi.interactions.connect(data.interactionId, {
        transport: 'webrtc',
      });
      if (videoRef.current) {
        session.transport.setVideoElement(videoRef.current);
      }

      const ended = (async () => {
        try {
          for await (const event of session.receive()) {
            const ev = event as { event_type?: string; error?: { message?: string } };
            if (ev.event_type === 'error') {
              setError(ev.error?.message || 'Genie 4 session error.');
            } else if (ev.event_type === 'interaction.completed') {
              void stopWorld();
            }
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        }
      })();

      await session.send({
        event_type: 'world_setup',
        world_prompt: { text: worldPrompt.trim() },
      });

      let cooldownUntil = 0;
      handleRef.current = {
        sendKey: (action, input) =>
          session.send({ event_type: 'user_action', action, input }),
        steerWorld: async (text: string) => {
          if (Date.now() < cooldownUntil) return;
          cooldownUntil = Date.now() + 2000;
          for (let i = 0; i < 10; i++) {
            await session.send(text);
            await new Promise((r) => setTimeout(r, 150));
          }
        },
        stop: async () => {
          try {
            await session.complete();
            await ended;
          } catch {
            session.detach();
          }
        },
      };

      setStatus('running');
      timerRef.current = window.setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            void stopWorld();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus('idle');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div className="status-banner" style={{ marginTop: 0 }}>
        <strong>Genie 4 Interactive Virtual Property Tour:</strong> Streams real-time 720p @ 24 fps video + audio over WebRTC (120s max). Requires a paid Gemini API key in <strong>Settings &gt; Secrets</strong>.
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
        {PRESET_WORLDS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className="tab-btn"
            onClick={() => setWorldPrompt(preset.prompt)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="form-group" style={{ marginBottom: 0 }}>
        <label htmlFor="geniePrompt">First-Person Property World Scene Prompt</label>
        <textarea
          id="geniePrompt"
          value={worldPrompt}
          onChange={(e) => setWorldPrompt(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
        {status !== 'running' ? (
          <button
            type="button"
            className="btn btn-orange btn-sm"
            disabled={status === 'starting' || !worldPrompt.trim()}
            onClick={() => void launchWorld()}
          >
            {status === 'starting' ? 'Connecting WebRTC...' : 'Launch Interactive Tour'}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => void stopWorld()}
          >
            Stop &amp; End Billing
          </button>
        )}
        <span className="pill">Session Timer: {secondsLeft}s / 120s</span>
      </div>

      {error && (
        <div
          className="status-banner status-banner-danger"
          style={{ marginTop: 0 }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          background: '#06234F',
          borderRadius: 8,
          overflow: 'hidden',
          border: '1.5px solid #CBD5E1',
          aspectRatio: '16 / 9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>

      {status === 'running' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
            {(['key_w', 'key_a', 'key_s', 'key_d'] as const).map((k) => (
              <button
                key={k}
                type="button"
                className="btn btn-outline btn-sm"
                onMouseDown={() => void handleRef.current?.sendKey('key_down', k)}
                onMouseUp={() => void handleRef.current?.sendKey('key_up', k)}
                onMouseLeave={() => void handleRef.current?.sendKey('key_up', k)}
              >
                {k.replace('key_', '').toUpperCase()}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (steerInput.trim() && handleRef.current) {
                void handleRef.current.steerWorld(steerInput.trim());
                setSteerInput('');
              }
            }}
            style={{ display: 'flex', gap: '0.4rem' }}
          >
            <input
              type="text"
              value={steerInput}
              onChange={(e) => setSteerInput(e.target.value)}
              placeholder="Steer scene (e.g. walk inside the main gate)..."
              style={{
                flex: 1,
                padding: '0.45rem 0.6rem',
                border: '1.5px solid #CBD5E1',
                borderRadius: 6,
                fontSize: '0.84rem',
              }}
            />
            <button type="submit" className="btn btn-navy btn-sm">
              Steer
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
