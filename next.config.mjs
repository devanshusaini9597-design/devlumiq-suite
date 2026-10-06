import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  // CSP is set per-request in middleware with a script nonce (no 'unsafe-inline' for scripts).
];

const isLocalhostUrl = (value) =>
  typeof value === 'string' && /localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0/i.test(value);

const publicOrDefault = (value, fallback) => {
  if (process.env.NODE_ENV !== 'production') {
    return (value || fallback).replace(/\/$/, '');
  }
  return value && !isLocalhostUrl(value) ? value.replace(/\/$/, '') : fallback;
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname),
  outputFileTracingIncludes: {
    '/*': [
      './prisma/schema.mysql.prisma',
      './src/generated/prisma/**',
      './node_modules/.prisma/client/**',
      './node_modules/@prisma/client/**',
    ],
  },
  reactStrictMode: true,
  serverExternalPackages: ['isomorphic-dompurify', 'jsdom'],
  env: {
    NEXT_PUBLIC_ATS_URL: publicOrDefault(process.env.NEXT_PUBLIC_ATS_URL, 'https://ats.workflow.mk'),
    NEXT_PUBLIC_HRMS_URL: publicOrDefault(process.env.NEXT_PUBLIC_HRMS_URL, 'https://hr.workflow.mk'),
    NEXT_PUBLIC_LANDING_URL: publicOrDefault(process.env.NEXT_PUBLIC_LANDING_URL, 'https://workflow.mk'),
    NEXT_PUBLIC_SHOW_SOURCE_LANDING: 'false',
    NEXT_PUBLIC_SHOW_DEMO_LOGIN: 'false',
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
      { protocol: 'https', hostname: 'media.licdn.com' },
      { protocol: 'https', hostname: 'www.gravatar.com' },
      { protocol: 'https', hostname: 'ui-avatars.com' },
      { protocol: 'https', hostname: '*.amazonaws.com' },
      { protocol: 'https', hostname: '*.r2.cloudflarestorage.com' },
      { protocol: 'https', hostname: '*.supabase.co' },
    ],
  },
  compress: true,
  typescript: {
    ignoreBuildErrors: process.env.CI === 'true',
  },
  eslint: {
    ignoreDuringBuilds: process.env.CI === 'true',
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...(config.resolve.fallback || {}),
        fs: false,
        path: false,
        crypto: false,
      };
      config.resolve.alias = {
        ...(config.resolve.alias || {}),
        'node:fs': false,
        'node:path': false,
        'node:crypto': false,
      };
    }
    return config;
  },
  async redirects() {
    return [
      { source: '/demo', destination: '/register', permanent: false },
      { source: '/docs', destination: '/features', permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
