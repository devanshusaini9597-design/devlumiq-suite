import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service - DevLumiq ATS',
  description: 'Terms of Service for DevLumiq ATS'
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
