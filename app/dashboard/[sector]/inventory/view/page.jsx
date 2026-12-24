import { Suspense } from 'react';
import InventoryDetailClient from './InventoryDetailClient';
export function generateStaticParams() {
  return [{ sector: 'fashion' }, { sector: 'repairs' }, { sector: 'printing' }];
}
export default function InventoryViewPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><div className="w-8 h-8 border-4 border-[#081B3D] border-t-transparent rounded-full animate-spin"></div></div>}>
      <InventoryDetailClient />
    </Suspense>
  );
}
