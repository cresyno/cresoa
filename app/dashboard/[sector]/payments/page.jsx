import PaymentsClient from './PaymentsClient';

export function generateStaticParams() {
  return [
    { sector: 'fashion' },
    { sector: 'repairs' },
    { sector: 'printing' },
  ];
}

export default function PaymentsPage() {
  return <PaymentsClient />;
}
