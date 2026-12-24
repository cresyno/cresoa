import { Suspense } from 'react';
import OrderDetailClient from './OrderDetailClient';
export function generateStaticParams() {
  return [{ sector: 'fashion' }, { sector: 'repairs' }, { sector: 'printing' }];
}
export default function OrderDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><div className="w-8 h-8 border-4 border-[#081B3D] border-t-transparent rounded-full animate-spin"></div></div>}>
      <OrderDetailClient />
    </Suspense>
  );
}
