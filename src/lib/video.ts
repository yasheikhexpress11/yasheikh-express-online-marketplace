/**
 * Safely validates and resolves video walkthrough URLs for listings.
 * Accepts only http/https URLs and converts YouTube/Vimeo links into embeddable URLs.
 */
export function isSafeHttpUrl(raw?: string | null): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export type ResolvedVideo =
  | { kind: 'iframe'; embedUrl: string }
  | { kind: 'video'; src: string }
  | { kind: 'link'; href: string }
  | null;

export function resolveListingVideo(raw?: string | null): ResolvedVideo {
  const trimmed = (raw || '').trim();
  if (!isSafeHttpUrl(trimmed)) return null;

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    // YouTube watch / short / shorts / embed URLs
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (url.pathname.startsWith('/embed/')) {
        return { kind: 'iframe', embedUrl: url.toString() };
      }
      if (url.pathname.startsWith('/shorts/')) {
        const id = url.pathname.split('/')[2];
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return { kind: 'iframe', embedUrl: `https://www.youtube.com/embed/${id}` };
        }
      }
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return { kind: 'iframe', embedUrl: `https://www.youtube.com/embed/${v}` };
      }
    }
    if (host === 'youtu.be') {
      const id = url.pathname.replace('/', '').trim();
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { kind: 'iframe', embedUrl: `https://www.youtube.com/embed/${id}` };
      }
    }

    // Vimeo
    if (host === 'vimeo.com') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d{4,15}$/.test(id)) {
        return { kind: 'iframe', embedUrl: `https://player.vimeo.com/video/${id}` };
      }
    }

    // Direct video files & Firebase Storage video uploads
    const lowerPath = url.pathname.toLowerCase();
    if (
      lowerPath.endsWith('.mp4') ||
      lowerPath.endsWith('.webm') ||
      lowerPath.endsWith('.mov') ||
      lowerPath.endsWith('.m4v') ||
      host.includes('firebasestorage.googleapis.com')
    ) {
      return { kind: 'video', src: url.toString() };
    }

    return { kind: 'link', href: url.toString() };
  } catch {
    return null;
  }
}
