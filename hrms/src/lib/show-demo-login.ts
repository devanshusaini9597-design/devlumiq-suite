/** Public demo credentials on login. Always off in production SaaS. */
export const SHOW_DEMO_LOGIN =
  process.env.NODE_ENV !== 'production' &&
  process.env.NEXT_PUBLIC_SHOW_DEMO_LOGIN === 'true';
