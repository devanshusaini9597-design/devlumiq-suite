import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service - DevLumiq Suite',
  description: 'Terms of Service for DevLumiq Suite'
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
