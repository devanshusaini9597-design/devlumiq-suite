import type { Metadata } from "next";
import "./globals.css";
import CursorSpotlight from "./components/CursorSpotlight";
import AbstractBackground from "./components/AbstractBackground";
import { LandingLocaleProvider } from "@/components/providers/LandingLocaleProvider";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: "DevLumiq Suite — Complete HR & Recruitment Suite",
  description:
    "Unified ATS + HRMS platform. One signup for linked hiring and people-ops workspaces — Kanban pipeline, AI screening, attendance, payroll, and more.",
  metadataBase: new URL("https://devlumiq-suite.vercel.app"),
  keywords: [
    "HRMS",
    "ATS",
    "applicant tracking system",
    "human resource management",
    "recruitment software",
    "HR suite",
    "Next.js HR",
    "SaaS template",
  ],
  authors: [{ name: "DevLumiq Suite" }],
  openGraph: {
    title: "DevLumiq Suite — Complete HR & Recruitment Suite",
    description:
      "Hire smarter, manage better. One signup for linked ATS + HRMS. Built with Next.js 15, React 19, Prisma & PostgreSQL.",
    type: "website",
    locale: "en_US",
    siteName: "DevLumiq Suite",
  },
  twitter: {
    card: "summary_large_image",
    title: "DevLumiq Suite — Complete HR & Recruitment Suite",
    description:
      "Hire smarter, manage better. One signup for linked ATS + HRMS. Built with Next.js 15, React 19, Prisma & PostgreSQL.",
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
          <CursorSpotlight>
            <div className="relative overflow-x-clip w-full min-w-0">
              <AbstractBackground />
              {children}
            </div>
          </CursorSpotlight>
        </LandingLocaleProvider>
      </body>
    </html>
  );
}
