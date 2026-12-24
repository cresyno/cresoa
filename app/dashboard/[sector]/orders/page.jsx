import OrdersListClient from './OrdersListClient';

export function generateStaticParams() {
  return [
    { sector: 'fashion' },
    { sector: 'repairs' },
    { sector: 'printing' },
  ];
}

export default function OrdersPage() {
  return <OrdersListClient />;
}
