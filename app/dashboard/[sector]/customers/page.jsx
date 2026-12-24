import CustomersListClient from './CustomersListClient';

export function generateStaticParams() {
  return [
    { sector: 'fashion' },
    { sector: 'repairs' },
    { sector: 'printing' },
  ];
}

export default function CustomersPage() {
  return <CustomersListClient />;
}
