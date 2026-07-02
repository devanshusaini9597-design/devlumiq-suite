import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Us - Workflow.mk ATS | Get in Touch',
  description:
    'Contact Workflow.mk ATS for sales, support, or inquiries. We respond within 24 hours.'
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
