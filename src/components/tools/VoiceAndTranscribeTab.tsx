import React, { useEffect, useRef, useState } from 'react';

function floatTo16BitBase64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64PcmToFloat32(base64: string): Float32Array {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export function VoiceAndTranscribeTab() {
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'voice' | 'transcribe'>('idle');
  const [liveTranscripts, setLiveTranscripts] = useState<Array<{ who: string; text: string }>>([]);
  const [interimText, setInterimText] = useState('');
  const [liveError, setLiveError] = useState<string | null>(null);

  // Uploaded audio transcription state
  const [fileText, setFileText] = useState('');
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);

  function stopLiveSession() {
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    activeSourcesRef.current.forEach((s) => {
      try {
        s.stop();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    nextStartTimeRef.current = 0;
    setInterimText('');
    setLiveStatus('idle');
  }

  useEffect(() => {
    return () => {
      stopLiveSession();
    };
  }, []);

  function playPcm24k(base64Audio: string) {
    const ctx = outputCtxRef.current;
    if (!ctx) return;
    const samples = base64PcmToFloat32(base64Audio);
    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startAt = Math.max(ctx.currentTime, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;
    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((x) => x !== source);
    };
  }

  async function startLive(mode: 'voice' | 'transcribe') {
    stopLiveSession();
    setLiveError(null);
    setLiveTranscripts([]);
    setLiveStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      inputCtxRef.current = inputCtx;
      if (mode === 'voice') {
        outputCtxRef.current = new AudioContext({ sampleRate: 24000 });
        nextStartTimeRef.current = outputCtxRef.current.currentTime;
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/live?mode=${mode}`);
      wsRef.current = ws;

      ws.onmessage = (evt) => {
        const msg = JSON.parse(evt.data as string) as {
          type: string;
          audio?: string;
          text?: string;
          error?: string;
        };
        if (msg.type === 'ready') {
          setLiveStatus(mode);
        } else if (msg.type === 'audio' && msg.audio) {
          playPcm24k(msg.audio);
        } else if (msg.type === 'interrupted') {
          activeSourcesRef.current.forEach((s) => {
            try {
              s.stop();
            } catch {
              // ignore
            }
          });
          activeSourcesRef.current = [];
          if (outputCtxRef.current) {
            nextStartTimeRef.current = outputCtxRef.current.currentTime;
          }
        } else if (msg.type === 'inputTranscript' && msg.text) {
          setLiveTranscripts((prev) => [...prev, { who: 'You', text: msg.text! }]);
        } else if (msg.type === 'outputTranscript' && msg.text) {
          setLiveTranscripts((prev) => [...prev, { who: 'Gemini Live', text: msg.text! }]);
        } else if (msg.type === 'interim' && msg.text) {
          setInterimText(msg.text);
        } else if (msg.type === 'transcript' && msg.text) {
          setInterimText('');
          setLiveTranscripts((prev) => [...prev, { who: 'Transcript', text: msg.text! }]);
        } else if (msg.type === 'error') {
          setLiveError(msg.error || 'Live session error.');
          stopLiveSession();
        }
      };

      ws.onerror = () => {
        setLiveError('WebSocket connection error.');
        stopLiveSession();
      };

      ws.onopen = () => {
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;
        source.connect(processor);
        processor.connect(inputCtx.destination);
        processor.onaudioprocess = (e) => {
          const activeWs = wsRef.current;
          if (!activeWs || activeWs.readyState !== WebSocket.OPEN) return;
          const base64 = floatTo16BitBase64(e.inputBuffer.getChannelData(0));
          activeWs.send(JSON.stringify({ audio: base64 }));
        };
      };
    } catch (err) {
      setLiveError(
        err instanceof Error ? err.message : 'Microphone permission is required for Live Voice.'
      );
      stopLiveSession();
    }
  }

  async function handleAudioUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileLoading(true);
    setFileError(null);
    setFileText('');

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read audio file.'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/ai/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: file.type || 'audio/mp3',
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      setFileText(data.text || '');
    } catch (err) {
      setFileError(err instanceof Error ? err.message : String(err));
    } finally {
      setFileLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="ysx-card" style={{ padding: '1rem' }}>
        <h3 style={{ color: 'var(--heading)', fontWeight: 800, fontSize: '0.98rem', marginBottom: '0.35rem' }}>
          Real-Time Voice Assistant &amp; Live Dictation
        </h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: '0.65rem' }}>
          Talk naturally in real time with <strong>Gemini Live</strong> (16 kHz mic / 24 kHz audio) or stream live speech-to-text dictation.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-orange btn-sm"
            disabled={liveStatus !== 'idle'}
            onClick={() => void startLive('voice')}
          >
            Start Live Voice Call
          </button>
          <button
            type="button"
            className="btn btn-navy btn-sm"
            disabled={liveStatus !== 'idle'}
            onClick={() => void startLive('transcribe')}
          >
            Start Live Dictation
          </button>
          {liveStatus !== 'idle' && (
            <button type="button" className="btn btn-danger btn-sm" onClick={stopLiveSession}>
              Stop Session
            </button>
          )}
          <span className="pill">
            Status:{' '}
            {liveStatus === 'idle'
              ? 'Idle'
              : liveStatus === 'connecting'
              ? 'Connecting...'
              : liveStatus === 'voice'
              ? 'Live Voice Active'
              : 'Live Dictation Active'}
          </span>
        </div>

        {liveError && (
          <div
            className="status-banner status-banner-danger"
            style={{ marginBottom: '0.6rem' }}
          >
            {liveError}
          </div>
        )}

        <div className="chat-box" style={{ height: 170 }}>
          {liveTranscripts.length === 0 && !interimText ? (
            <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>
              Live voice responses and speech transcripts appear here once connected.
            </div>
          ) : (
            <>
              {liveTranscripts.map((item, i) => (
                <div
                  key={i}
                  className={`chat-msg ${item.who === 'Gemini Live' ? 'admin-reply' : ''}`}
                >
                  <div className="chat-meta">{item.who}</div>
                  <div>{item.text}</div>
                </div>
              ))}
              {interimText && (
                <div className="chat-msg" style={{ opacity: 0.7 }}>
                  <div className="chat-meta">Listening...</div>
                  <div>{interimText}</div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="ysx-card" style={{ padding: '1rem' }}>
        <h3 style={{ color: 'var(--heading)', fontWeight: 800, fontSize: '0.98rem', marginBottom: '0.35rem' }}>
          Audio File Transcription
        </h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: '0.6rem' }}>
          Upload voice notes, inspection recordings, or calls (.mp3, .wav, .webm, .m4a) for accurate transcription.
        </p>
        <input
          type="file"
          accept="audio/*"
          onChange={(e) => void handleAudioUpload(e)}
          style={{ marginBottom: '0.6rem', fontSize: '0.84rem' }}
        />
        {fileLoading && <div className="status-banner">Transcribing audio...</div>}
        {fileError && (
          <div className="status-banner status-banner-danger">
            {fileError}
          </div>
        )}
        {fileText && (
          <div className="chat-msg admin-reply" style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
            <div className="chat-meta">Transcription Result</div>
            <div>{fileText}</div>
          </div>
        )}
      </div>
    </div>
  );
}
