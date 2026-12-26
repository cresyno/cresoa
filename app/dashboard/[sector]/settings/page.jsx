import SettingsClient from './SettingsClient';

export function generateStaticParams() {
  return [
    { sector: 'fashion' },
    { sector: 'repairs' },
    { sector: 'printing' },
  ];
}

export default function SettingsPage() {
  return <SettingsClient />;
}
