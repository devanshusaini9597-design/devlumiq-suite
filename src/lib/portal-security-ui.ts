/** Shared helpers for portal Security center UI. */

export function deviceLabelFromUa(ua: string | null | undefined): string {
  if (!ua) return 'Unknown device';
  const s = ua.toLowerCase();
  let browser = 'Browser';
  if (s.includes('edg/')) browser = 'Edge';
  else if (s.includes('chrome/')) browser = 'Chrome';
  else if (s.includes('firefox/')) browser = 'Firefox';
  else if (s.includes('safari/') && !s.includes('chrome')) browser = 'Safari';

  let os = 'device';
  if (s.includes('windows')) os = 'Windows';
  else if (s.includes('mac os') || s.includes('macintosh')) os = 'macOS';
  else if (s.includes('android')) os = 'Android';
  else if (s.includes('iphone') || s.includes('ipad')) os = 'iOS';
  else if (s.includes('linux')) os = 'Linux';

  return `${browser} on ${os}`;
}

export function scimOverallLabel(overall: string | null): string {
  if (overall === 'active') return 'Active';
  if (overall === 'partial') return 'Partial';
  if (overall === 'inactive') return 'Off';
  return 'Unknown';
}

export function ssoStatusLabel(configured: boolean, enabled: boolean): string {
  if (configured && enabled) return 'Enabled';
  if (configured) return 'Ready';
  return 'Not set';
}
