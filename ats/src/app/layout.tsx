import type { Metadata, Viewport } from 'next';
import { validateEnv } from '@/lib/env';
validateEnv();
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { LocaleProvider } from '@/components/providers/LocaleProvider';
import { MotionProvider } from '@/components/providers/MotionProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { GlobalPreloaderWrapper } from '@/components/GlobalPreloaderWrapper';
import { GlobalRouteLoadingBar } from '@/components/GlobalRouteLoadingBar';
import ScrollToTop from '@/components/ScrollToTop';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});
const jetbrainsMono = JetBrains_Mono({ variable: '--font-mono', subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'DevLumiq ATS - Applicant Tracking System',
    template: '%s | DevLumiq ATS',
  },
  description: 'DevLumiq ATS - Modern applicant tracking system for HR teams. Candidate management, pipeline workflows, Kanban boards, analytics, and more. Start your free trial today.',
  keywords: ['ATS', 'applicant tracking', 'recruitment software', 'HR software', 'hiring software', 'candidate management', 'job posting', 'recruitment CRM'],
  authors: [{ name: 'DevLumiq ATS' }],
  creator: 'DevLumiq ATS',
  publisher: 'DevLumiq ATS',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://devlumiq-ats-suite.vercel.app'),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: process.env.NEXT_PUBLIC_APP_URL || 'https://devlumiq-ats-suite.vercel.app',
    siteName: 'DevLumiq ATS',
    title: 'DevLumiq ATS - Applicant Tracking System',
    description: 'Modern applicant tracking system for HR teams. Candidate management, pipeline workflows, Kanban boards, analytics, and more.',
    images: [
      {
        url: '/og-image.svg',
        width: 1200,
        height: 630,
        alt: 'DevLumiq ATS - Applicant Tracking System',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DevLumiq ATS - Applicant Tracking System',
    description: 'Modern applicant tracking system for HR teams. Start your free trial today.',
    images: ['/og-image.svg'],
    creator: '@workflow',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
  other: {
    'theme-color': '#fafaf9',
    'msapplication-TileColor': '#0d9488',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  userScalable: true,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <body className="min-h-screen font-sans bg-stone-50 text-stone-900 overflow-x-hidden touch-manipulation">
        <LocaleProvider>
          <MotionProvider>
          <ToastProvider>
            <GlobalPreloaderWrapper>
              <GlobalRouteLoadingBar />
              {children}
              <ScrollToTop />
            </GlobalPreloaderWrapper>
          </ToastProvider>
          </MotionProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
