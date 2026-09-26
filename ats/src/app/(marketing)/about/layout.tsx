import type { Metadata } from 'next';
import { PRODUCT_NAME } from '@/lib/product';

export const metadata: Metadata = {
  title: `About Us - ${PRODUCT_NAME} | Our Mission & Team`,
  description:
    `Learn about ${PRODUCT_NAME} mission to simplify recruitment. Meet our team and discover our approach to modern hiring.`
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
