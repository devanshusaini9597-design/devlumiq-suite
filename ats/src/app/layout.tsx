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
import { PwaRegister } from '@/components/PwaRegister';
import { cleanHttpUrl, PRODUCTION_URLS } from '@/lib/platform-urls';
import { PRODUCT_NAME } from '@/lib/product';
import './globals.css';

const APP_ORIGIN =
  cleanHttpUrl(process.env.NEXT_PUBLIC_APP_URL, PRODUCTION_URLS.ats) || PRODUCTION_URLS.ats;

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});
const jetbrainsMono = JetBrains_Mono({ variable: '--font-mono', subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: `${PRODUCT_NAME} - Applicant Tracking System`,
    template: `%s | ${PRODUCT_NAME}`,
  },
  description: `${PRODUCT_NAME} - Modern applicant tracking system for HR teams. Candidate management, pipeline workflows, Kanban boards, analytics, and more. Start your free trial today.`,
  keywords: ['ATS', 'applicant tracking', 'recruitment software', 'HR software', 'hiring software', 'candidate management', 'job posting', 'recruitment CRM'],
  authors: [{ name: PRODUCT_NAME }],
  creator: PRODUCT_NAME,
  publisher: PRODUCT_NAME,
  metadataBase: new URL(APP_ORIGIN),
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: APP_ORIGIN,
    siteName: PRODUCT_NAME,
    title: `${PRODUCT_NAME} - Applicant Tracking System`,
    description: 'Modern applicant tracking system for HR teams. Candidate management, pipeline workflows, Kanban boards, analytics, and more.',
    images: [
      {
        url: '/og-image.svg',
        width: 1200,
        height: 630,
        alt: `${PRODUCT_NAME} - Applicant Tracking System`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${PRODUCT_NAME} - Applicant Tracking System`,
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
  themeColor: '#0d9488',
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
              <PwaRegister />
            </GlobalPreloaderWrapper>
          </ToastProvider>
          </MotionProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
