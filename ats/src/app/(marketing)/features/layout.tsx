import type { Metadata } from 'next';
import { PRODUCT_NAME } from '@/lib/product';

export const metadata: Metadata = {
  title: `Features - ${PRODUCT_NAME} | Complete Recruitment Platform`,
  description:
    `Discover all features of ${PRODUCT_NAME}: Kanban pipeline, candidate management, analytics, calendar scheduling, email integration, and more.`
};

export default function FeaturesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
