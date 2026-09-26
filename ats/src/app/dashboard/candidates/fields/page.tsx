'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function FieldsRedirect() {
  const router = useRouter();
  const params = useSearchParams();
  useEffect(() => {
    const tab = params.get('tab') || 'sources';
    router.replace(`/dashboard/skills?section=lists&tab=${encodeURIComponent(tab)}`);
  }, [params, router]);
  return <div className="p-8 text-sm text-stone-500">Opening Skills & fields…</div>;
}

export default function CandidateFieldsRedirectPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-stone-500">Opening Skills & fields…</div>}>
      <FieldsRedirect />
    </Suspense>
  );
}
