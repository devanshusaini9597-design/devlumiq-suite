import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service - Workflow.mk ATS',
  description: 'Terms of Service for Workflow.mk ATS'
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
