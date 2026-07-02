import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Features - Workflow.mk ATS | Complete Recruitment Platform',
  description:
    'Discover all features of Workflow.mk ATS: Kanban pipeline, candidate management, analytics, calendar scheduling, email integration, and more.'
};

export default function FeaturesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
