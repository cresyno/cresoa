'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import FashionDashboard from '../../../components/dashboards/FashionDashboard';

export default function SectorPage() {
  const params = useParams();
  const router = useRouter();
  const sector = params.sector;

  useEffect(() => {
    if (!sector) router.replace('/dashboard');
  }, [sector, router]);

  if (!sector) return null;

  switch (sector.toLowerCase()) {
    case 'fashion':
      return <FashionDashboard />;
    default:
      return (
        <div className="flex items-center justify-center h-full pt-20">
          <p className="text-gray-500 font-bold">Dashboard for {sector} is coming soon.</p>
        </div>
      );
  }
}
