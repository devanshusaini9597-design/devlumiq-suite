import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { pushConfigured } from '@/lib/push';
import { urlBase64ToUint8Array, pushSupported } from '@/lib/push-client';

describe('push helpers', () => {
  const prevPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const prevPrivate = process.env.VAPID_PRIVATE_KEY;

  afterEach(() => {
    if (prevPublic === undefined) delete process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    else process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = prevPublic;
    if (prevPrivate === undefined) delete process.env.VAPID_PRIVATE_KEY;
    else process.env.VAPID_PRIVATE_KEY = prevPrivate;
  });

  it('reports configured only when both VAPID keys exist', () => {
    delete process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
    expect(pushConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = 'pub';
    process.env.VAPID_PRIVATE_KEY = 'priv';
    expect(pushConfigured()).toBe(true);
  });

  it('decodes VAPID public key bytes', () => {
    // "Hi" in base64url
    const bytes = urlBase64ToUint8Array('SGk');
    expect(Array.from(bytes)).toEqual([72, 105]);
  });

  it('pushSupported is false in node test env', () => {
    expect(pushSupported()).toBe(false);
  });
});
