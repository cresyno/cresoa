import BillingClient from './BillingClient';

export function generateStaticParams() {
  return [
    { sector: 'fashion' },
    { sector: 'repairs' },
    { sector: 'printing' },
  ];
}

export default function BillingPage() {
  return <BillingClient />;
}
