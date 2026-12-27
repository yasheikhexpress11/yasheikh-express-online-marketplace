export type BrowserPushStatus = 'unsupported' | 'default' | 'granted' | 'denied';

export function getBrowserPushStatus(): BrowserPushStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission as BrowserPushStatus;
}

export async function requestBrowserPushPermission(): Promise<BrowserPushStatus> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result as BrowserPushStatus;
  } catch {
    return getBrowserPushStatus();
  }
}

export function triggerBrowserPush(title: string, body: string, tag?: string): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    const notif = new Notification(title, {
      body,
      tag: tag || `ysx-${Date.now()}`,
      icon: '/pwa-192x192.png',
    });
    notif.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore focus errors
      }
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

export async function dispatchServerNotification(payload: {
  toEmail?: string;
  title: string;
  body: string;
  category: 'alert' | 'payment' | 'agent' | 'chat' | 'rent' | 'inspection' | 'token';
}): Promise<{ ok: boolean; emailSent: boolean; webhookSent: boolean }> {
  try {
    const res = await fetch('/api/notifications/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { ok: false, emailSent: false, webhookSent: false };
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      emailSent?: boolean;
      webhookSent?: boolean;
    };
    return {
      ok: Boolean(data.ok),
      emailSent: Boolean(data.emailSent),
      webhookSent: Boolean(data.webhookSent),
    };
  } catch {
    return { ok: false, emailSent: false, webhookSent: false };
  }
}
