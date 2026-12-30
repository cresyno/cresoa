import AnalyticsClient from './AnalyticsClient';

export function generateStaticParams() {
  return [
    { sector: 'fashion' },
    { sector: 'repairs' },
    { sector: 'printing' },
  ];
}

export default function AnalyticsPage() {
  return <AnalyticsClient />;
}
