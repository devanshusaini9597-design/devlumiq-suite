import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { LocaleProvider } from '@/components/providers/LocaleProvider';
import { MotionProvider } from '@/components/providers/MotionProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { GlobalPreloaderWrapper } from '@/components/GlobalPreloaderWrapper';
import { GlobalRouteLoadingBar } from '@/components/GlobalRouteLoadingBar';
import ScrollToTop from '@/components/ScrollToTop';
import { validateEnv } from '@/lib/env';
import { cleanHttpUrl, PRODUCTION_URLS } from '@/lib/platform-urls';
import { PRODUCT_NAME } from '@/lib/product';
import './globals.css';

// Fail fast in production if required env vars are missing (no instrumentation.ts).
validateEnv();

const APP_ORIGIN =
  cleanHttpUrl(process.env.NEXT_PUBLIC_APP_URL, PRODUCTION_URLS.hrms) || PRODUCTION_URLS.hrms;

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});
const jetbrainsMono = JetBrains_Mono({ variable: '--font-mono', subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: `${PRODUCT_NAME} - Human Resource Management System`,
    template: `%s | ${PRODUCT_NAME}`,
  },
  description: `${PRODUCT_NAME} - Modern human resource management system for HR teams. Employee management, attendance tracking, payroll, analytics, and more. Start your free trial today.`,
  keywords: ['HRMS', 'human resource management', 'HR software', 'workforce management', 'employee management', 'payroll software', 'attendance tracking', 'people management'],
  authors: [{ name: PRODUCT_NAME }],
  creator: PRODUCT_NAME,
  publisher: PRODUCT_NAME,
  metadataBase: new URL(APP_ORIGIN),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: APP_ORIGIN,
    siteName: PRODUCT_NAME,
    title: `${PRODUCT_NAME} - Human Resource Management System`,
    description: 'Modern human resource management system for HR teams. Employee management, attendance tracking, payroll, analytics, and more.',
    images: [
      {
        url: '/og-image.svg',
        width: 1200,
        height: 630,
        alt: `${PRODUCT_NAME} - Human Resource Management System`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${PRODUCT_NAME} - Human Resource Management System`,
    description: 'Modern human resource management system for HR teams. Start your free trial today.',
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
    icon: '/workflow-hrms-icon.png',
    apple: '/workflow-hrms-icon.png',
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: PRODUCT_NAME,
  },
  other: {
    'theme-color': '#fafaf9',
    'msapplication-TileColor': '#0d9488',
    'mobile-web-app-capable': 'yes',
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
            </GlobalPreloaderWrapper>
          </ToastProvider>
          </MotionProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
