import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy - DevLumiq ATS',
  description: 'Privacy Policy for DevLumiq ATS'
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
