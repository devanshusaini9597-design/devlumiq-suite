import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About Us - Workflow.mk ATS | Our Mission & Team',
  description:
    'Learn about Workflow.mk ATS mission to simplify recruitment. Meet our team and discover our approach to modern hiring.'
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
