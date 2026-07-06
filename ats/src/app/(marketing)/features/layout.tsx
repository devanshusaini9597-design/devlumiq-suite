import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Features - DevLumiq ATS | Complete Recruitment Platform',
  description:
    'Discover all features of DevLumiq ATS: Kanban pipeline, candidate management, analytics, calendar scheduling, email integration, and more.'
};

export default function FeaturesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
