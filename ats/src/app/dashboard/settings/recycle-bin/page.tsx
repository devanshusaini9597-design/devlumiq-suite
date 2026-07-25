'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, RotateCcw, Trash2, Archive } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';

type SoftCandidate = { id: string; name: string; email: string; deletedAt: string | null };
type SoftJob = { id: string; title: string; department: string; deletedAt: string | null };

export default function RecycleBinPage() {
  const [candidates, setCandidates] = useState<SoftCandidate[]>([]);
  const [jobs, setJobs] = useState<SoftJob[]>([]);
  const [retentionDays, setRetentionDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/recycle-bin', { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      setCandidates(data.candidates || []);
      setJobs(data.jobs || []);
      setRetentionDays(data.retentionDays || 30);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (action: 'restore' | 'purge', type: 'candidate' | 'job', id: string) => {
    setBusy(`${action}-${id}`);
    await fetch('/api/recycle-bin', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, type, id }),
    });
    setBusy(null);
    await load();
  };

  return (
    <PageShell>
      <PageHeader
        icon={Archive}
        title="Recycle bin"
        subtitle={`Soft-deleted candidates and jobs. Items are permanently purged after ${retentionDays} days.`}
      />

      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-6 h-6 animate-spin text-stone-400" />
        </div>
      ) : (
        <>
          <section className="rounded-xl border border-stone-200 bg-white">
            <h2 className="px-4 py-3 border-b border-stone-100 text-sm font-semibold text-stone-800">
              Candidates ({candidates.length})
            </h2>
            {candidates.length === 0 ? (
              <p className="p-4 text-sm text-stone-500">Empty</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {candidates.map((c) => (
                  <li key={c.id} className="px-4 py-3 flex items-center justify-between gap-2 text-sm">
                    <div>
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-stone-500">
                        {c.email}
                        {c.deletedAt && ` · deleted ${new Date(c.deletedAt).toLocaleString()}`}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={busy === `restore-${c.id}`}
                        onClick={() => act('restore', 'candidate', c.id)}
                        className="p-1.5 text-teal-700 hover:bg-teal-50 rounded-lg"
                        title="Restore"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busy === `purge-${c.id}`}
                        onClick={() => act('purge', 'candidate', c.id)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Purge forever"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-stone-200 bg-white">
            <h2 className="px-4 py-3 border-b border-stone-100 text-sm font-semibold text-stone-800">
              Jobs ({jobs.length})
            </h2>
            {jobs.length === 0 ? (
              <p className="p-4 text-sm text-stone-500">Empty</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {jobs.map((j) => (
                  <li key={j.id} className="px-4 py-3 flex items-center justify-between gap-2 text-sm">
                    <div>
                      <div className="font-medium">{j.title}</div>
                      <div className="text-xs text-stone-500">
                        {j.department}
                        {j.deletedAt && ` · deleted ${new Date(j.deletedAt).toLocaleString()}`}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => act('restore', 'job', j.id)}
                        className="p-1.5 text-teal-700 hover:bg-teal-50 rounded-lg"
                        title="Restore"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => act('purge', 'job', j.id)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Purge forever"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </PageShell>
  );
}
