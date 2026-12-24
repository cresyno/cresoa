import SectorPageClient from './SectorPageClient';

export function generateStaticParams() {
  return [
    { sector: 'fashion' },
    { sector: 'repairs' },
    { sector: 'printing' },
  ];
}

export default function SectorPage() {
  return <SectorPageClient />;
}
