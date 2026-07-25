import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy - DevLumiq Suite',
  description: 'Privacy Policy for DevLumiq Suite'
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
