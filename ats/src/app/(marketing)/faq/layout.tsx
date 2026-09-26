import type { Metadata } from 'next';
import { PRODUCT_NAME } from '@/lib/product';

export const metadata: Metadata = {
  title: `FAQ - ${PRODUCT_NAME} | Frequently Asked Questions`,
  description:
    `Find answers to common questions about ${PRODUCT_NAME}, pricing, features, security, and more.`
};

export default function FaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
