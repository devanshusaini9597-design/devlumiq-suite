import type { Metadata } from 'next';
import { PRODUCT_NAME } from '@/lib/product';

export const metadata: Metadata = {
  title: `Terms of Service - ${PRODUCT_NAME}`,
  description: `Terms of Service for ${PRODUCT_NAME}`
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
