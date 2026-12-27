import React from 'react';

interface State {
  hasError: boolean;
  message: string;
  isStaleChunk: boolean;
}

function detectStaleChunk(msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    lower.includes('loading chunk') ||
    lower.includes('failed to fetch dynamically imported module') ||
    lower.includes('importing a module script failed') ||
    lower.includes('error loading dynamically imported module')
  );
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isStaleChunk: false };
  }

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(message) as { error?: string; path?: string };
      if (parsed && parsed.error) {
        message = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
      }
    } catch {
      // plain text error
    }
    const isStaleChunk = detectStaleChunk(message);
    return {
      hasError: true,
      message: isStaleChunk
        ? 'A newer version of Yasheikh Express is ready. Reload the page to continue smoothly.'
        : message,
      isStaleChunk,
    };
  }

  componentDidCatch(error: Error) {
    console.error('Yasheikh Express ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            maxWidth: 520,
            margin: '4rem auto',
            padding: '1.75rem',
            background: 'var(--card, #FFFFFF)',
            border: '1.5px solid var(--border, #CBD5E1)',
            borderRadius: 16,
            boxShadow: '0 12px 30px rgba(10, 54, 120, 0.12)',
          }}
        >
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--orange, #F37A16)',
              marginBottom: '0.35rem',
            }}
          >
            Yasheikh Express
          </div>
          <h2
            style={{
              color: 'var(--heading, #0A3678)',
              fontWeight: 800,
              fontSize: '1.25rem',
              marginBottom: '0.5rem',
            }}
          >
            {this.state.isStaleChunk ? 'Update available' : 'Something went wrong'}
          </h2>
          <p
            style={{
              color: 'var(--muted, #475569)',
              fontSize: '0.9rem',
              lineHeight: 1.5,
              marginBottom: '1.25rem',
            }}
          >
            {this.state.message}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-orange btn-sm"
              onClick={() => window.location.reload()}
            >
              Reload App
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => this.setState({ hasError: false, message: '', isStaleChunk: false })}
            >
              Try Again
            </button>
            <a
              className="btn btn-outline btn-sm"
              href="/"
            >
              Go Home
            </a>
            <a
              className="btn btn-outline btn-sm"
              href="https://wa.me/2348107041096?text=Hello%20Yasheikh%20Express%2C%20I%20ran%20into%20an%20app%20error."
              target="_blank"
              rel="noopener noreferrer"
            >
              Support on WhatsApp
            </a>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
