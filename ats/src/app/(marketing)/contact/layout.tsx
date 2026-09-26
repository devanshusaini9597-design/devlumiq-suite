import type { Metadata } from 'next';
import { PRODUCT_NAME } from '@/lib/product';

export const metadata: Metadata = {
  title: `Contact Us - ${PRODUCT_NAME} | Get in Touch`,
  description:
    `Contact ${PRODUCT_NAME} for sales, support, or inquiries. We respond within 24 hours.`
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
