import type { Metadata } from 'next';
import { PRODUCT_NAME } from '@/lib/product';

export const metadata: Metadata = {
  title: `Privacy Policy - ${PRODUCT_NAME}`,
  description: `Privacy Policy for ${PRODUCT_NAME}`
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
