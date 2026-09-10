'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Create job is now a modal on the jobs list — redirect for bookmarks/links. */
export default function NewJobRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/jobs?create=1');
  }, [router]);
  return (
    <div className="flex items-center justify-center min-h-[40vh] text-stone-500 text-sm font-medium">
      Opening create job…
    </div>
  );
}
