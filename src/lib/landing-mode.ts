/**
 * Homepage mode. Default is commercial SaaS (workflow.mk).
 * Set NEXT_PUBLIC_SHOW_SOURCE_LANDING=true to restore Codester/source-license sections.
 */
export const SHOW_SOURCE_LANDING =
  process.env.NEXT_PUBLIC_SHOW_SOURCE_LANDING === 'true';

/** Seeded demo logins / public "Try demo" CTAs. Off in production SaaS builds. */
export const SHOW_DEMO_LOGIN = process.env.NEXT_PUBLIC_SHOW_DEMO_LOGIN === 'true';
