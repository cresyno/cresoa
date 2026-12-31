import { Suspense } from 'react';
import GroupViewClient from './GroupViewClient';

export function generateStaticParams() {
  return [{ sector: 'fashion' }, { sector: 'repairs' }, { sector: 'printing' }];
}

export default function GroupViewPage() {
  return <Suspense fallback={null}><GroupViewClient /></Suspense>;
}
