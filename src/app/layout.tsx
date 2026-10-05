import type { Metadata } from "next";
import "./globals.css";
import ConditionalMarketingChrome from "@/components/ConditionalMarketingChrome";
import { LandingLocaleProvider } from "@/components/providers/LandingLocaleProvider";
import { LandingCmsProvider } from "@/components/providers/LandingCmsProvider";
import { PRODUCT_NAME } from "@/lib/product";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: `${PRODUCT_NAME} — ATS & HR for your company`,
  description:
    "Hire in ATS and manage people in HRMS from one workspace. Self-serve signup, Super Admin control plane, Macedonian and English.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_LANDING_URL &&
      !/localhost|127\.0\.0\.1/i.test(process.env.NEXT_PUBLIC_LANDING_URL)
      ? process.env.NEXT_PUBLIC_LANDING_URL
      : "https://workflow.mk",
  ),
  keywords: [
    "HRMS",
    "ATS",
    "applicant tracking system",
    "human resource management",
    "recruitment software",
    "HR suite",
    "Macedonia HR",
  ],
  authors: [{ name: PRODUCT_NAME }],
  openGraph: {
    title: `${PRODUCT_NAME} — ATS & HR for your company`,
    description:
      "Recruitment and people operations in one workspace. Create your company, then open ATS and HRMS.",
    type: "website",
    locale: "en_US",
    siteName: PRODUCT_NAME,
  },
  twitter: {
    card: "summary_large_image",
    title: `${PRODUCT_NAME} — ATS & HR for your company`,
    description:
      "Recruitment and people operations in one workspace. Create your company, then open ATS and HRMS.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans noise-overlay relative overflow-x-clip">
        <LandingLocaleProvider>
          <LandingCmsProvider>
          <ConditionalMarketingChrome>{children}</ConditionalMarketingChrome>
          </LandingCmsProvider>
        </LandingLocaleProvider>
      </body>
    </html>
  );
}
