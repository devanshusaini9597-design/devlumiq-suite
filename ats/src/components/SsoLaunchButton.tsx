'use client';
import { useState } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';

/**
 * SsoLaunchButton — add to ATS DashboardLayout sidebar.
 * One click opens HRMS in a new tab, logged in automatically.
 */
export default function SsoLaunchButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLaunch = async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/sso/generate', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'SSO unavailable'); return; }
      window.open(data.url, '_blank', 'noopener,noreferrer');
    } catch { setError('Network error — try again.'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <button onClick={handleLaunch} disabled={loading}
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl transition-colors disabled:opacity-60">
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
        Open HRMS
      </button>
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}
