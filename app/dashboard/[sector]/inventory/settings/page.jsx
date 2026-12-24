import InventorySettingsClient from './InventorySettingsClient';

export function generateStaticParams() {
  return [
    { sector: 'fashion' },
    { sector: 'repairs' },
    { sector: 'printing' },
  ];
}

export default function InventorySettingsPage() {
  return <InventorySettingsClient />;
}
