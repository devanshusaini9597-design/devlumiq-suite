import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'FAQ - DevLumiq Suite | Frequently Asked Questions',
  description:
    'Find answers to common questions about DevLumiq Suite, pricing, features, security, and more.'
};

export default function FaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
