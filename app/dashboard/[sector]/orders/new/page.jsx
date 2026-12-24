import NewOrderClient from './NewOrderClient';

export function generateStaticParams() {
  return [
    { sector: 'fashion' },
    { sector: 'repairs' },
    { sector: 'printing' },
  ];
}

export default function NewOrderPage() {
  return <NewOrderClient />;
}
