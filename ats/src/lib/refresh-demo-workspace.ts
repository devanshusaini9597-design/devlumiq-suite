/**
 * Refresh the isolated devlumiq-demo workspace (jobs, candidates, etc.).
 * Safe on production — never touches other tenants.
 */
export async function refreshAtsDemoWorkspace(): Promise<void> {
  const { main } = (await import('../../prisma/seed.js')) as {
    main: (options?: { demoOnly?: boolean }) => Promise<void>;
  };
  await main({ demoOnly: true });
}
