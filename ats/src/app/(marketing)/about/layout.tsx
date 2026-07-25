import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About Us - DevLumiq Suite | Our Mission & Team',
  description:
    'Learn about DevLumiq Suite mission to simplify recruitment. Meet our team and discover our approach to modern hiring.'
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
