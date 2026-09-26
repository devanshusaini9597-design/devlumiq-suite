import type { Metadata } from 'next';
import { PRODUCT_NAME } from '@/lib/product';

export const metadata: Metadata = {
  title: `Pricing - ${PRODUCT_NAME} | License Options`,
  description:
    'Choose a license type that fits your team: Regular or Extended. Includes a 14-day trial.',
};

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
