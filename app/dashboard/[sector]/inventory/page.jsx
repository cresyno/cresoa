import InventoryListClient from './InventoryListClient';

export function generateStaticParams() {
  return [
    { sector: 'fashion' },
    { sector: 'repairs' },
    { sector: 'printing' },
  ];
}

export default function InventoryPage() {
  return <InventoryListClient />;
}
