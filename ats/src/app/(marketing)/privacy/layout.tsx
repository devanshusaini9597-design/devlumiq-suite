import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy - Workflow.mk ATS',
  description: 'Privacy Policy for Workflow.mk ATS'
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
