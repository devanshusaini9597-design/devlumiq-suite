import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Features - DevLumiq Suite | Complete Recruitment Platform',
  description:
    'Discover all features of DevLumiq Suite: Kanban pipeline, candidate management, analytics, calendar scheduling, email integration, and more.'
};

export default function FeaturesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
